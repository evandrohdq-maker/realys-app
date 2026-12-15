// Ligação de auditoria gravada (venda de internet): o vendedor toca em "Iniciar auditoria" na conversa,
// o cliente recebe o chamado com o aviso "esta ligação é gravada" e aceita. Cada um manda a própria voz
// para o servidor de vídeo (WHIP, caminho aud/<id>/v e aud/<id>/c) e ouve a do outro (WHEP). O servidor
// do app grava as duas vozes pelo HLS do servidor de vídeo e, quando a ligação acaba, junta tudo num MP3
// que vai sozinho para o pedido (e para a pasta do cliente da operadora).
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { newId, now, fail } from './http.js';

const MAX_SEG = 60 * 60; // no máximo 1 hora de ligação
const TOCANDO_MS = 90 * 1000; // o cliente tem 90 s para atender

export function makeAuditoriaVoz({ db, cfg, hub, sign, base, iceFor, on }) {
  const sessoes = new Map(); // id -> { id, pedidoId, vend, cli, empresa, status, at, recs }
  const mediaDir = join(cfg.dataDir, 'media');
  const spawnFn = cfg.spawnGravador || spawn;
  const ffBin = cfg.ffmpegPath || 'ffmpeg';
  let aoTerminar = () => {};

  const passe = (act, path, uid, horas = 2) => sign(cfg.videoSecret, { act, path, uid, exp: now() + horas * 3600 * 1000 });
  const enderecos = (s, quem) => {
    const eu = quem === 'v' ? 'v' : 'c';
    const outro = eu === 'v' ? 'c' : 'v';
    const uid = eu === 'v' ? s.vend : s.cli;
    return {
      id: s.id, pedidoId: s.pedidoId, empresa: s.empresa,
      whip: `${base()}/aud/${s.id}/${eu}/whip`, tokenEnvio: passe('publish', `aud/${s.id}/${eu}`, uid),
      whep: `${base()}/aud/${s.id}/${outro}/whep`, tokenOuvir: passe('read', `aud/${s.id}/${outro}`, uid),
      iceServers: iceFor(uid),
    };
  };

  // Quem pode mandar ou ouvir em aud/<id>/<v|c> (o servidor de vídeo pergunta em /video/auth).
  function autorizar(path, uid, acao) {
    const m = /^aud\/([\w-]+)\/(v|c)$/.exec(path);
    const s = m && sessoes.get(m[1]);
    if (!s || s.status === 'encerrada') return false;
    const dono = m[2] === 'v' ? s.vend : s.cli;
    if (acao === 'publish') return uid === dono;
    return uid === 'gravador' || uid === (m[2] === 'v' ? s.cli : s.vend);
  }

  function abrir({ pedidoId, vendedorId, clienteId, empresa }) {
    if (!on()) fail(503, 'O servidor de vídeo ainda não está ligado. Grave a ligação por fora e anexe o MP3.', 'video_off');
    for (const s of sessoes.values()) if (s.pedidoId === pedidoId && s.status !== 'encerrada') encerrar(s.id, null);
    const s = { id: newId('aud'), pedidoId, vend: vendedorId, cli: clienteId, empresa, status: 'tocando', at: now(), recs: {} };
    sessoes.set(s.id, s);
    hub.send(clienteId, 'internet-auditoria', { id: s.id, pedidoId, empresa, texto: `A ${empresa} quer fazer a ligação de confirmação do seu pedido de internet. A ligação é gravada.` });
    setTimeout(() => {
      if (sessoes.get(s.id) && s.status === 'tocando') encerrar(s.id, null, 'sem_resposta');
    }, TOCANDO_MS).unref?.();
    return enderecos(s, 'v');
  }

  const sessao = (id, uid) => {
    const s = sessoes.get(String(id));
    if (!s || s.status === 'encerrada') fail(410, 'Essa ligação de auditoria já terminou.');
    if (uid && uid !== s.vend && uid !== s.cli) fail(403, 'Essa ligação não é sua.');
    return s;
  };

  // Grava uma das vozes (v ou c) pelo HLS do servidor de vídeo. A voz demora uns segundos para chegar
  // lá: tenta de novo a cada 3 s enquanto a ligação estiver ativa.
  function gravarVoz(s, lado, tentativa = 0) {
    if (s.status !== 'ativa' || s.recs[lado]) return;
    mkdirSync(mediaDir, { recursive: true });
    const file = join(mediaDir, `${s.id}-${lado}.mp3`);
    const url = `${base()}/hls/aud/${s.id}/${lado}/index.m3u8?token=${encodeURIComponent(passe('read', `aud/${s.id}/${lado}`, 'gravador'))}`;
    const inicio = now();
    const proc = spawnFn(ffBin, ['-y', '-v', 'error', '-i', url, '-vn', '-ac', '1', '-ar', '22050', '-b:a', '48k', '-t', String(MAX_SEG), '-f', 'mp3', file], { stdio: ['pipe', 'ignore', 'ignore'] });
    const rec = { proc, file, inicio, ok: false };
    s.recs[lado] = rec;
    proc.on('error', () => {});
    proc.on('close', () => {
      rec.fim = now();
      rec.ok = existsSync(file) && statSync(file).size > 0;
      // Caiu cedo sem gravar (a voz ainda não tinha chegado): tenta de novo.
      if (!rec.ok && s.status === 'ativa' && tentativa < 15) {
        delete s.recs[lado];
        setTimeout(() => gravarVoz(s, lado, tentativa + 1), 3000).unref?.();
        return;
      }
      if (s.status === 'encerrada') juntarSeProntas(s);
    });
  }

  function entrar(id, uid) {
    const s = sessao(id, uid);
    if (uid !== s.cli) fail(403, 'Só o cliente atende a ligação de auditoria.');
    s.status = 'ativa';
    s.ativaEm = now();
    hub.send(s.vend, 'internet-auditoria-ok', { id: s.id, pedidoId: s.pedidoId });
    setTimeout(() => (gravarVoz(s, 'v'), gravarVoz(s, 'c')), 2000).unref?.();
    return enderecos(s, 'c');
  }

  function recusar(id, uid) {
    const s = sessao(id, uid);
    if (uid !== s.cli) fail(403, 'Só o cliente recusa.');
    encerrar(s.id, uid, 'recusada');
    return { ok: true };
  }

  function encerrar(id, uid, motivo = 'encerrada') {
    const s = sessoes.get(String(id));
    if (!s || s.status === 'encerrada') return { ok: true };
    if (uid && uid !== s.vend && uid !== s.cli) fail(403, 'Essa ligação não é sua.');
    const tinhaConversa = s.status === 'ativa';
    s.status = 'encerrada';
    s.motivo = motivo;
    for (const u of [s.vend, s.cli]) if (u !== uid) hub.send(u, 'internet-auditoria-fim', { id: s.id, pedidoId: s.pedidoId, motivo });
    if (!tinhaConversa) {
      sessoes.delete(s.id);
      aoTerminar(s, null, motivo);
      return { ok: true, gravada: false };
    }
    for (const rec of Object.values(s.recs)) {
      try { rec.proc.stdin && rec.proc.stdin.write('q'); } catch (e) {}
      setTimeout(() => { try { rec.proc.kill('SIGINT'); } catch (e) {} }, 3000).unref?.();
    }
    if (!Object.keys(s.recs).length) juntarSeProntas(s);
    return { ok: true, gravada: true };
  }

  // As duas vozes terminaram de gravar: junta num MP3 só (a que começou depois entra com o atraso certo).
  function juntarSeProntas(s) {
    if (s.juntando) return;
    if (Object.values(s.recs).some((r) => r.fim == null)) return;
    s.juntando = true;
    const prontas = Object.entries(s.recs).filter(([, r]) => r.ok);
    const mid = newId('md');
    const out = join(mediaDir, mid);
    const limpar = () => prontas.forEach(([, r]) => rmSync(r.file, { force: true }));
    const concluir = () => {
      sessoes.delete(s.id);
      if (!existsSync(out) || !statSync(out).size) {
        limpar();
        return aoTerminar(s, null, 'sem_audio');
      }
      db.prepare(`INSERT INTO media (id, owner_id, mime, size, created_at, uso) VALUES (?,?,'audio/mpeg',?,?,'privado')`).run(mid, s.vend, statSync(out).size, now());
      limpar();
      aoTerminar(s, mid, 'gravada');
    };
    if (!prontas.length) return concluir();
    let args;
    if (prontas.length === 1) args = ['-y', '-v', 'error', '-i', prontas[0][1].file, '-c', 'copy', '-f', 'mp3', out];
    else {
      const [a, b] = prontas.map(([, r]) => r).sort((x, y) => x.inicio - y.inicio);
      const atraso = Math.max(0, b.inicio - a.inicio);
      args = ['-y', '-v', 'error', '-i', a.file, '-i', b.file, '-filter_complex', `[1:a]adelay=${atraso}|${atraso}[b];[0:a][b]amix=inputs=2:duration=longest:normalize=0`, '-ac', '1', '-b:a', '64k', '-f', 'mp3', out];
    }
    const p = spawnFn(ffBin, args, { stdio: ['ignore', 'ignore', 'ignore'] });
    p.on('error', () => concluir());
    p.on('close', concluir);
  }

  return {
    abrir, entrar, recusar, encerrar, autorizar,
    ligacaoDoPedido: (pedidoId) => [...sessoes.values()].find((s) => s.pedidoId === pedidoId && s.status !== 'encerrada') || null,
    aoTerminar: (fn) => (aoTerminar = fn),
    pararTudo: () => [...sessoes.keys()].forEach((id) => encerrar(id, null)),
  };
}
