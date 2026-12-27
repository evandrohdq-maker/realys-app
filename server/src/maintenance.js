// Manutenção do Realyz: backup do banco, checagem de integridade, retenção (apagar o que venceu),
// troca de chave de criptografia, limpeza de arquivos soltos e saúde do serviço de IA.
// Roda sozinha todo dia (MAINTENANCE_HOURS) e também pode ser disparada pelo administrador.
import { mkdirSync, readdirSync, statSync, unlinkSync, existsSync, copyFileSync, readFileSync, linkSync, renameSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { fail, newId, now } from './http.js';

const DAY = 86400000;

export function makeMaintenance({ db, cfg, cipher, biometria, matcher }) {
  const mediaDir = join(cfg.dataDir, 'media');

  const jobs = {
    // Cópia do banco inteira (VACUUM INTO gera um arquivo novo e consistente, mesmo com o servidor no ar).
    // A chave de criptografia NÃO entra no backup: fica guardada à parte (BIOMETRIA_KEYS).
    backup() {
      mkdirSync(cfg.backupDir, { recursive: true });
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      const file = join(cfg.backupDir, `realys-${stamp}.db`);
      db.exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
      const files = readdirSync(cfg.backupDir).filter((f) => /^realys-.*\.db$/.test(f)).sort();
      const old = files.slice(0, Math.max(0, files.length - cfg.backupKeep));
      old.forEach((f) => unlinkSync(join(cfg.backupDir, f)));
      return { arquivo: file, mantidos: files.length - old.length, apagados: old.length };
    },

    // Cópia para FORA da VPS (BACKUP_REMOTE_DIR: pasta montada de outro serviço, ex. rclone/sshfs).
    // Copia o backup mais recente que ainda não está lá. Sem a pasta configurada, avisa.
    'copia-externa'() {
      if (!cfg.backupRemoteDir) return { ok: false, motivo: 'BACKUP_REMOTE_DIR não configurada: o backup fica só nesta VPS' };
      mkdirSync(cfg.backupRemoteDir, { recursive: true });
      const locais = existsSync(cfg.backupDir) ? readdirSync(cfg.backupDir).filter((f) => /^realys-.*\.db$/.test(f)).sort() : [];
      if (!locais.length) return { ok: false, motivo: 'nenhum backup local ainda' };
      const ultimo = locais[locais.length - 1];
      const destino = join(cfg.backupRemoteDir, ultimo);
      if (existsSync(destino)) return { copiado: false, arquivo: ultimo };
      copyFileSync(join(cfg.backupDir, ultimo), destino);
      const remotos = readdirSync(cfg.backupRemoteDir).filter((f) => /^realys-.*\.db$/.test(f)).sort();
      remotos.slice(0, Math.max(0, remotos.length - cfg.backupKeep)).forEach((f) => unlinkSync(join(cfg.backupRemoteDir, f)));
      return { copiado: true, arquivo: ultimo };
    },

    // Confere se o arquivo do banco não está corrompido e se as ligações entre tabelas estão certas.
    integridade() {
      const r = db.prepare('PRAGMA integrity_check').all().map((x) => x.integrity_check);
      const fk = db.prepare('PRAGMA foreign_key_check').all().length;
      return { ok: r.length === 1 && r[0] === 'ok' && fk === 0, resultado: r.slice(0, 5), ligacoesQuebradas: fk };
    },

    // Retenção: apaga o que o prazo venceu. Revisões paradas viram recusa e as fotos somem.
    retencao() {
      const t = now();
      const logs = db.prepare('DELETE FROM biometria_log WHERE created_at < ?').run(t - cfg.auditKeepDays * DAY).changes;
      const sessoes = db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(t).changes;
      const parados = db.prepare(`SELECT * FROM biometria WHERE status = 'em_analise' AND submitted_at < ?`).all(t - cfg.reviewMaxDays * DAY);
      for (const r of parados) {
        biometria.purgeImages(r);
        biometria.setStatus(r.id, 'recusado', { reason: 'A revisão passou do prazo. Envie as fotos de novo.', decided_at: t, decided_by: 'sistema' });
        biometria.log(r.user_id, 'decisao', 'recusado: prazo de revisão expirou');
      }
      return { logsApagados: logs, sessoesApagadas: sessoes, revisoesExpiradas: parados.length };
    },

    // Troca de chave: regrava os vetores guardados com chave antiga usando a chave atual.
    'rotacao-chaves'() {
      if (!cipher.hasKey) return { ok: false, motivo: 'BIOMETRIA_KEYS não configurada' };
      const rows = db.prepare('SELECT id, template FROM biometria WHERE template IS NOT NULL').all();
      let regravados = 0;
      for (const r of rows) {
        if (!cipher.needsRewrap(r.template)) continue;
        const novo = cipher.seal(cipher.open(r.template));
        db.prepare('UPDATE biometria SET template = ?, template_kid = ? WHERE id = ?').run(novo, cipher.currentKid, r.id);
        regravados++;
      }
      const bolso = db.prepare('UPDATE bolso_itens SET dados = ? WHERE user_id = ? AND id = ?');
      for (const r of db.prepare("SELECT user_id, id, dados FROM bolso_itens WHERE dados LIKE 'v1.%'").all()) {
        if (!cipher.needsRewrap(r.dados)) continue;
        bolso.run(cipher.seal(cipher.open(r.dados)), r.user_id, r.id);
        regravados++;
      }
      return { regravados, chaveAtual: cipher.currentKid };
    },

    // Fotos e vídeos repetidos que já estavam no servidor: calcula a impressão digital dos arquivos
    // antigos e junta os iguais num só arquivo no disco (cada endereço continua funcionando).
    'midias-repetidas'() {
      if (!existsSync(mediaDir)) return { juntados: 0 };
      let calculados = 0;
      for (const m of db.prepare('SELECT id FROM media WHERE hash IS NULL LIMIT 2000').all()) {
        const f = join(mediaDir, m.id);
        if (!existsSync(f)) continue;
        db.prepare('UPDATE media SET hash = ? WHERE id = ?').run(createHash('sha256').update(readFileSync(f)).digest('hex'), m.id);
        calculados++;
      }
      let juntados = 0;
      let liberado = 0;
      for (const g of db.prepare('SELECT hash, mime FROM media WHERE hash IS NOT NULL GROUP BY hash, mime HAVING COUNT(*) > 1').all()) {
        const iguais = db.prepare('SELECT id, size FROM media WHERE hash = ? AND mime = ? ORDER BY created_at').all(g.hash, g.mime).filter((m) => existsSync(join(mediaDir, m.id)));
        if (iguais.length < 2) continue;
        const base = join(mediaDir, iguais[0].id);
        const ino = statSync(base).ino;
        for (const m of iguais.slice(1)) {
          const f = join(mediaDir, m.id);
          if (statSync(f).ino === ino) continue; // já é o mesmo arquivo
          const tmp = f + '.link';
          try {
            linkSync(base, tmp);
            renameSync(tmp, f);
            juntados++;
            liberado += m.size || 0;
          } catch (e) {
            try { unlinkSync(tmp); } catch (e2) {}
          }
        }
      }
      return { calculados, juntados, liberadoMb: Math.round(liberado / 1048576) };
    },

    // Fotos soltas no disco, sem registro no banco, com mais de 1 dia: apaga.
    'arquivos-orfaos'() {
      if (!existsSync(mediaDir)) return { apagados: 0 };
      const ids = new Set(db.prepare('SELECT id FROM media').all().map((x) => x.id));
      let apagados = 0;
      const limite = now() - DAY;
      for (const f of readdirSync(mediaDir)) {
        if (ids.has(f)) continue;
        const p = join(mediaDir, f);
        if (statSync(p).mtimeMs < limite) {
          unlinkSync(p);
          apagados++;
        }
      }
      return { apagados };
    },

    // Serviço de IA (GPU): está respondendo?
    async 'servico-biometria'() {
      if (!matcher.ready) return { ok: false, motivo: 'BIOMETRIA_SERVICE_URL não configurada' };
      try {
        const h = await matcher.health();
        return { ok: !!h.ok, modelo: h.model, dispositivo: h.device };
      } catch (e) {
        return { ok: false, motivo: String(e.message || e).slice(0, 200) };
      }
    },
  };

  async function run(job) {
    const fn = jobs[job];
    if (!fn) fail(404, 'Rotina de manutenção não existe.');
    const t0 = now();
    let result;
    let ok = true;
    try {
      result = await fn();
      if (result && result.ok === false) ok = false;
    } catch (e) {
      ok = false;
      result = { erro: String(e.message || e).slice(0, 300) };
    }
    result = { ...result, ms: now() - t0 };
    db.prepare('INSERT INTO maintenance_runs (id, job, result, ok, created_at) VALUES (?,?,?,?,?)').run(newId('mr'), job, JSON.stringify(result), ok ? 1 : 0, now());
    return { job, ok, result };
  }

  async function runAll() {
    const out = {};
    for (const j of Object.keys(jobs)) out[j] = await run(j);
    return out;
  }

  function history() {
    return db
      .prepare('SELECT job, result, ok, created_at FROM maintenance_runs ORDER BY created_at DESC LIMIT 100')
      .all()
      .map((x) => ({ job: x.job, ok: !!x.ok, result: JSON.parse(x.result), at: x.created_at }));
  }

  let timer = null;
  function start() {
    if (!cfg.maintenanceEnabled || timer) return;
    timer = setInterval(() => runAll().catch(() => {}), cfg.maintenanceHours * 3600000);
    timer.unref();
  }
  function stop() {
    clearInterval(timer);
    timer = null;
  }

  return { jobs: Object.keys(jobs), run, runAll, history, start, stop };
}
