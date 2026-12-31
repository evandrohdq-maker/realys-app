// Guarda e limpeza de dados, conforme a lei (LGPD e Marco Civil da Internet).
//
//  - Registros de acesso (data, hora e IP de quem usou o app): guardados por 6 meses, sob sigilo
//    (Marco Civil, art. 15). Depois saem sozinhos. Só saem do Realyz com ordem judicial.
//  - Conversa particular: guardada enquanto a conta existir. Limite de espaço de fotos e vídeos por
//    conversa (CONVERSA_LIMITE_MB, 500 MB): passou, as duas pessoas são avisadas e têm 7 dias para
//    salvar; depois saem as fotos e vídeos mais antigos até 80% do limite. O texto fica.
//    "Limpar conversa" some só para quem limpou; quando os dois limpam, sai do servidor.
//  - Canais da Arena Gamer e do Hub de Negócios: até 2.000 mensagens por canal; todo dia 1º
//    (horário de Brasília) saem as mensagens dos meses anteriores. Aviso a partir do dia 24.
//  - Exclusão de conta: o titular pede, tem 30 dias para desistir (é só entrar de novo) e depois a
//    conta é apagada: fotos, posts, biometria, amizades e dados pessoais. Fica só o que a lei obriga:
//    registros de acesso (6 meses) e, se houve compra, venda ou dinheiro na carteira, nome, CPF/CNPJ e
//    e-mail para a parte fiscal (5 anos). As mensagens enviadas continuam na conversa de quem
//    recebeu, com o nome "Conta excluída", sem fotos e vídeos.
//  - Preservação: ordem judicial, pedido de autoridade ou denúncia em apuração seguram a limpeza de
//    uma conta, conversa ou canal pelo prazo marcado pelo administrador.
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { fail, newId, now } from './http.js';
import { mediaIdOf } from './routes/media.js';

const DIA = 86400000;
const BR = 3 * 3600000; // Brasília: UTC-3 (sem horário de verão)
export const inicioDoMesBR = (t) => {
  const d = new Date(t - BR);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) + BR;
};
export const proximoMesBR = (t) => {
  const d = new Date(t - BR);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) + BR;
};
const diaBR = (t) => new Date(t - BR).getUTCDate();
export const par = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);

export function makePrivacidade({ db, cfg, biometria, hub, push }) {
  const mediaDir = join(cfg.dataDir, 'media');
  const limiteBytes = () => (cfg.conversaLimiteMb || 500) * 1048576;
  const CANAL_MAX = cfg.canalMaxMsgs || 2000;
  const EXCLUSAO_DIAS = cfg.exclusaoDias || 30;
  const ACESSO_DIAS = cfg.acessoGuardaDias || 183;
  const FISCAL_ANOS = cfg.fiscalGuardaAnos || 5;
  const AVISO_DIAS = 7;

  // ── Preservação (ordem judicial, autoridade, denúncia) ──
  const preservado = (tipo, alvo) => !!db.prepare('SELECT 1 FROM preservacoes WHERE tipo = ? AND alvo = ? AND (ate IS NULL OR ate > ?)').get(tipo, alvo, now());
  const usuarioPreservado = (id) => preservado('usuario', id);
  const conversaPreservada = (a, b) => preservado('conversa', par(a, b)) || usuarioPreservado(a) || usuarioPreservado(b);

  // ── Registros de acesso (Marco Civil, art. 15) ──
  // Um registro por pessoa, IP e hora (o app chama o servidor o tempo todo; não precisa de mais que isso).
  const vistos = new Map();
  function acesso(userId, ip, evento = 'uso') {
    if (!userId || !ip) return;
    const chave = `${userId}|${ip}|${evento}`;
    const t = now();
    if (evento === 'uso' && vistos.get(chave) > t - 3600000) return;
    vistos.set(chave, t);
    if (vistos.size > 50000) vistos.clear();
    db.prepare('INSERT INTO registros_acesso (id, user_id, ip, evento, at) VALUES (?,?,?,?,?)').run(newId('ra'), userId, String(ip).slice(0, 64), evento, t);
  }

  // ── Arquivos ──
  const apagarArquivo = (url) => {
    if (!url || !/^\/media\//.test(url)) return;
    const id = mediaIdOf(url);
    // Arquivo repetido (link para o mesmo arquivo): apagar este endereço não apaga o dos outros.
    rmSync(join(mediaDir, id), { force: true });
    db.prepare(`UPDATE media SET moderacao = 'removido' WHERE id = ?`).run(id);
  };
  const tamanho = (url) => {
    if (!url || !/^\/media\//.test(url)) return 0;
    const m = db.prepare('SELECT size, moderacao FROM media WHERE id = ?').get(mediaIdOf(url));
    return m && m.moderacao !== 'removido' ? m.size || 0 : 0;
  };

  // ── Espaço da conversa particular ──
  const midiasDoPar = (a, b) =>
    db.prepare('SELECT id, media, text, created_at FROM messages WHERE ((from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?)) AND media IS NOT NULL ORDER BY created_at ASC').all(a, b, b, a);
  const usoDoPar = (a, b) => midiasDoPar(a, b).reduce((s, m) => s + tamanho(m.media), 0);
  function espaco(a, b) {
    const usado = usoDoPar(a, b);
    const av = db.prepare('SELECT * FROM conversa_espaco WHERE par = ?').get(par(a, b));
    return { usadoMb: Math.round((usado / 1048576) * 10) / 10, limiteMb: cfg.conversaLimiteMb || 500, passou: usado > limiteBytes(), limparEm: av ? av.limpar_em : null };
  }
  // Depois de cada foto ou vídeo na conversa: passou do limite? Avisa os dois (uma vez) e marca a data.
  function conferirEspaco(a, b) {
    const p = par(a, b);
    const usado = usoDoPar(a, b);
    const av = db.prepare('SELECT * FROM conversa_espaco WHERE par = ?').get(p);
    if (usado <= limiteBytes()) {
      if (av) db.prepare('DELETE FROM conversa_espaco WHERE par = ?').run(p);
      return null;
    }
    if (av) return av.limpar_em;
    const t = now();
    const limparEm = t + AVISO_DIAS * DIA;
    db.prepare('INSERT INTO conversa_espaco (par, avisado_em, limpar_em) VALUES (?,?,?)').run(p, t, limparEm);
    for (const [eu, outro] of [[a, b], [b, a]]) {
      const nome = (db.prepare('SELECT name FROM users WHERE id = ?').get(outro) || {}).name || 'essa pessoa';
      const aviso = { com: outro, nome, limparEm, limiteMb: cfg.conversaLimiteMb || 500 };
      try {
        hub && hub.send(eu, 'conversa-espaco', aviso);
        push && push.aviso && push.aviso(eu, 'conversa-espaco', aviso);
      } catch (e) {}
    }
    return limparEm;
  }
  // Venceu o prazo: saem as fotos e vídeos mais antigos até 80% do limite. O texto fica.
  function liberarEspaco(p) {
    const [a, b] = p.split('|');
    if (conversaPreservada(a, b)) return 0;
    let usado = usoDoPar(a, b);
    const alvo = limiteBytes() * 0.8;
    let saiu = 0;
    for (const m of midiasDoPar(a, b)) {
      if (usado <= alvo) break;
      const t = tamanho(m.media);
      apagarArquivo(m.media);
      db.prepare(`UPDATE messages SET media = NULL, media_type = NULL, text = CASE WHEN text = '' THEN 'Foto ou vídeo apagado pelo limite de espaço da conversa.' ELSE text END WHERE id = ?`).run(m.id);
      usado -= t;
      saiu++;
    }
    db.prepare('DELETE FROM conversa_espaco WHERE par = ?').run(p);
    return saiu;
  }

  // "Limpar conversa": some só para mim. Quando os dois limparam, a mensagem sai do servidor.
  function limparConversa(eu, outro) {
    db.prepare('UPDATE messages SET oculta_de = 1 WHERE from_id = ? AND to_id = ?').run(eu, outro);
    db.prepare('UPDATE messages SET oculta_para = 1 WHERE from_id = ? AND to_id = ?').run(outro, eu);
    if (conversaPreservada(eu, outro)) return { apagadas: 0 };
    const dosDois = db.prepare('SELECT id, media FROM messages WHERE ((from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?)) AND oculta_de = 1 AND oculta_para = 1').all(eu, outro, outro, eu);
    for (const m of dosDois) apagarArquivo(m.media);
    const apagar = db.prepare('DELETE FROM messages WHERE id = ?');
    let apagadas = 0;
    for (const m of dosDois) {
      try {
        apagar.run(m.id);
        apagadas++;
      } catch (e) {
        db.prepare(`UPDATE messages SET text = '', media = NULL WHERE id = ?`).run(m.id);
      }
    }
    conferirEspaco(eu, outro);
    return { apagadas };
  }

  // Salvar conversa: tudo o que eu ainda vejo nela, do começo ao fim.
  function exportarConversa(eu, outro) {
    return db
      .prepare(`SELECT from_id, text, media, media_type, file_name, created_at FROM messages WHERE ((from_id = ? AND to_id = ? AND oculta_de = 0) OR (from_id = ? AND to_id = ? AND oculta_para = 0)) AND apagada = 0 ORDER BY created_at ASC LIMIT 20000`)
      .all(eu, outro, outro, eu)
      .map((m) => ({ eu: m.from_id === eu, text: m.text, media: m.media, mediaType: m.media_type, fileName: m.file_name, at: m.created_at }));
  }

  // ── Canais da Arena e do Hub ──
  const regraCanais = (t = now()) => ({ proxima: proximoMesBR(t), aviso: diaBR(t) >= 24, maxMsgs: CANAL_MAX });
  function cortarCanal(canalId) {
    db.prepare('DELETE FROM canal_msgs WHERE canal_id = ? AND id NOT IN (SELECT id FROM canal_msgs WHERE canal_id = ? ORDER BY created_at DESC LIMIT ?)').run(canalId, canalId, CANAL_MAX);
  }
  function limparCanais() {
    const corte = inicioDoMesBR(now());
    let apagadas = 0;
    for (const k of db.prepare('SELECT DISTINCT canal_id FROM canal_msgs WHERE created_at < ?').all(corte)) {
      if (preservado('canal', k.canal_id)) continue;
      apagadas += db.prepare('DELETE FROM canal_msgs WHERE canal_id = ? AND created_at < ?').run(k.canal_id, corte).changes;
    }
    return apagadas;
  }

  // ── Exclusão de conta ──
  const pendencias = (userId) => {
    const p = [];
    const w = db.prepare('SELECT balance, live_credits FROM wallets WHERE user_id = ?').get(userId);
    const u = db.prepare('SELECT saldo_retido FROM users WHERE id = ?').get(userId) || {};
    if ((w && (w.balance > 0 || w.live_credits > 0)) || u.saldo_retido > 0) p.push('Você ainda tem dinheiro na carteira. Faça o saque antes de excluir a conta.');
    const ABERTO = `status NOT IN ('Entregue','Cancelado')`;
    if (db.prepare(`SELECT 1 FROM orders WHERE buyer_id = ? AND ${ABERTO}`).get(userId)) p.push('Você tem pedido em andamento. Espere a entrega (ou o cancelamento) para excluir a conta.');
    const loja = db.prepare('SELECT id FROM companies WHERE owner_id = ?').get(userId);
    if (loja && db.prepare(`SELECT 1 FROM orders WHERE company_id = ? AND ${ABERTO}`).get(loja.id)) p.push('A sua loja tem pedido em andamento. Conclua os pedidos antes de excluir a conta.');
    return p;
  };
  function pedirExclusao(userId) {
    const p = pendencias(userId);
    if (p.length) fail(409, p.join(' '), 'exclusao_pendente');
    const em = now() + EXCLUSAO_DIAS * DIA;
    db.prepare('UPDATE users SET exclusao_em = ? WHERE id = ?').run(em, userId);
    // Sai de todos os aparelhos. Entrar de novo dentro do prazo cancela a exclusão.
    db.prepare('UPDATE sessions SET revoked = 1 WHERE user_id = ?').run(userId);
    acesso(userId, 'servidor', 'pedido_exclusao');
    return { exclusaoEm: em, dias: EXCLUSAO_DIAS };
  }
  function cancelarExclusao(userId) {
    const r = db.prepare('UPDATE users SET exclusao_em = NULL WHERE id = ? AND exclusao_em IS NOT NULL').run(userId).changes;
    return r > 0;
  }

  // Apaga, sem derrubar tudo se uma tabela não existir ou estiver ligada a outra.
  const tentar = (sql, ...args) => {
    db.exec('SAVEPOINT tentar');
    try {
      const r = db.prepare(sql).run(...args);
      db.exec('RELEASE tentar');
      return r.changes;
    } catch (e) {
      db.exec('ROLLBACK TO tentar');
      db.exec('RELEASE tentar');
      return 0;
    }
  };
  function excluirAgora(userId) {
    const u = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    if (!u || u.excluida_em || u.kind === 'sistema') return { ok: false, motivo: 'conta não encontrada' };
    if (usuarioPreservado(userId)) return { ok: false, motivo: 'preservada por ordem legal' };
    const t = now();
    db.exec('BEGIN IMMEDIATE');
    try {
      // Parte fiscal (compra, venda, dinheiro): nome, documento e e-mail guardados à parte por 5 anos.
      const fiscal =
        db.prepare('SELECT 1 FROM orders WHERE buyer_id = ? LIMIT 1').get(userId) ||
        db.prepare('SELECT 1 FROM companies WHERE owner_id = ? LIMIT 1').get(userId) ||
        db.prepare('SELECT 1 FROM ledger WHERE user_id = ? LIMIT 1').get(userId);
      if (fiscal) {
        db.prepare('INSERT OR REPLACE INTO retencao_legal (user_id, nome, doc, email, motivo, excluida_em, guardar_ate) VALUES (?,?,?,?,?,?,?)').run(
          userId, u.name, u.doc, u.email, 'Obrigação fiscal (compras, vendas e carteira)', t, t + FISCAL_ANOS * 365 * DIA
        );
      }
      // Biometria: fotos e código do rosto.
      const bio = db.prepare('SELECT * FROM biometria WHERE user_id = ?').get(userId);
      if (bio) {
        if (biometria && biometria.purgeImages) biometria.purgeImages(bio);
        if (!tentar('DELETE FROM biometria WHERE user_id = ?', userId)) tentar('UPDATE biometria SET template = NULL WHERE user_id = ?', userId);
      }
      tentar('DELETE FROM anuncio_toques WHERE user_id = ?', userId);
      // Posts e stories: fotos e vídeos apagados, o post sai de vez.
      for (const p of db.prepare('SELECT id, media FROM posts WHERE author_id = ?').all(userId)) apagarArquivo(p.media);
      db.prepare(`UPDATE posts SET removed = 1, text = '', media = NULL WHERE author_id = ?`).run(userId);
      // Mensagens: fotos e vídeos que a pessoa mandou saem; o texto fica na conversa de quem recebeu.
      for (const m of db.prepare('SELECT id, media FROM messages WHERE from_id = ? AND media IS NOT NULL').all(userId)) apagarArquivo(m.media);
      db.prepare('UPDATE messages SET media = NULL, media_type = NULL, file_name = NULL WHERE from_id = ?').run(userId);
      db.prepare('UPDATE messages SET oculta_para = 1 WHERE to_id = ?').run(userId);
      tentar('DELETE FROM messages WHERE (from_id = ? AND oculta_para = 1) OR (to_id = ? AND oculta_de = 1)', userId, userId);
      apagarArquivo(u.photo);
      // Ligações com outras pessoas e aparelhos.
      tentar('DELETE FROM sessions WHERE user_id = ?', userId);
      tentar('DELETE FROM user_backup WHERE user_id = ?', userId); // backup do que fica no aparelho
      tentar('DELETE FROM user_dados WHERE user_id = ?', userId);
      tentar('DELETE FROM bolso_itens WHERE user_id = ?', userId);
      tentar('DELETE FROM jogos_fases WHERE user_id = ?', userId);
      tentar('DELETE FROM jogos_lendas WHERE user_id = ?', userId);
      tentar('DELETE FROM jogos_lendas_copias WHERE user_id = ?', userId);
      tentar('DELETE FROM jogos_lendas_itens WHERE user_id = ?', userId);
      tentar("UPDATE jogos_lendas_itens SET ganho = '' WHERE ganho = ?", userId);
      tentar('DELETE FROM jogos_lendas_conta WHERE user_id = ?', userId);
      for (const t of ['mercado', 'caixa', 'pedido', 'casa', 'barco_gente']) tentar(`DELETE FROM jogos_lendas_${t} WHERE user_id = ?`, userId);
      tentar("UPDATE jogos_ajustes SET antes = '{}' WHERE user_id = ?", userId);
      tentar('DELETE FROM rpg_itens WHERE dono = ?', userId);
      tentar('DELETE FROM rpg_personagens WHERE user_id = ?', userId);
      tentar('DELETE FROM devices WHERE user_id = ?', userId);
      tentar('DELETE FROM push_tokens WHERE user_id = ?', userId);
      tentar('DELETE FROM friends WHERE a_id = ? OR b_id = ?', userId, userId);
      tentar('DELETE FROM follows WHERE follower_id = ? OR target_id = ?', userId, userId);
      tentar('DELETE FROM follows WHERE user_id = ? OR target_id = ?', userId, userId);
      tentar('DELETE FROM profile_likes WHERE user_id = ? OR target_id = ?', userId, userId);
      tentar('DELETE FROM profile_likes WHERE from_id = ? OR target_id = ?', userId, userId);
      tentar('DELETE FROM testimonials WHERE from_id = ? OR to_id = ?', userId, userId);
      tentar('DELETE FROM grupo_membros WHERE user_id = ?', userId);
      tentar('DELETE FROM espaco_membros WHERE user_id = ?', userId);
      tentar('UPDATE avaliacoes_extra SET texto = NULL WHERE de_id = ?', userId); // a nota fica (sem nome), o comentário sai
      // A conta fica só como "Conta excluída" (as compras, vendas e mensagens antigas apontam para ela).
      db.prepare(
        `UPDATE users SET name = 'Conta excluída', username = ?, doc = NULL, email = NULL, phone = NULL, pass_hash = NULL, photo = NULL, about = '', privacy = 'ninguem', status = 'bloqueado', bloqueio_motivo = 'Conta excluída a pedido do titular', exclusao_em = NULL, excluida_em = ? WHERE id = ?`
      ).run(`excluida_${userId.replace(/[^\w]/g, '').slice(-16)}`, t, userId);
      for (const col of ['nascimento', 'titular_nome', 'titular_cpf', 'totp_segredo', 'totp_novo', 'reset_hash', 'email_cod_hash']) tentar(`UPDATE users SET ${col} = NULL WHERE id = ?`, userId);
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
    return { ok: true, fiscal: !!db.prepare('SELECT 1 FROM retencao_legal WHERE user_id = ?').get(userId) };
  }

  // ── Rotina (a cada hora): prazos vencidos ──
  let ultima = 0;
  function varrer({ forcar = false } = {}) {
    const t = now();
    if (!forcar && t - ultima < 3600000) return null;
    ultima = t;
    const out = { contasExcluidas: 0, conversasLiberadas: 0, canaisMsgsApagadas: 0, acessosApagados: 0, retencaoFiscalApagada: 0 };
    for (const u of db.prepare('SELECT id FROM users WHERE exclusao_em IS NOT NULL AND exclusao_em <= ? AND excluida_em IS NULL').all(t)) {
      try {
        if (excluirAgora(u.id).ok) out.contasExcluidas++;
      } catch (e) {
        console.error('[privacidade] exclusão', u.id, e.message);
      }
    }
    for (const c of db.prepare('SELECT par FROM conversa_espaco WHERE limpar_em <= ?').all(t)) {
      liberarEspaco(c.par);
      out.conversasLiberadas++;
    }
    out.canaisMsgsApagadas = limparCanais();
    // Registros de acesso: 6 meses (menos de quem está preservado).
    out.acessosApagados = db.prepare(`DELETE FROM registros_acesso WHERE at < ? AND user_id NOT IN (SELECT alvo FROM preservacoes WHERE tipo = 'usuario' AND (ate IS NULL OR ate > ?))`).run(t - ACESSO_DIAS * DIA, t).changes;
    out.retencaoFiscalApagada = db.prepare('DELETE FROM retencao_legal WHERE guardar_ate < ?').run(t).changes;
    db.prepare('DELETE FROM preservacoes WHERE ate IS NOT NULL AND ate < ?').run(t);
    return out;
  }

  const regras = () => ({ limiteConversaMb: cfg.conversaLimiteMb || 500, avisoDias: AVISO_DIAS, canais: regraCanais(), exclusaoDias: EXCLUSAO_DIAS, acessoGuardaDias: ACESSO_DIAS });

  return { acesso, espaco, conferirEspaco, liberarEspaco, limparConversa, exportarConversa, cortarCanal, limparCanais, regraCanais, pedirExclusao, cancelarExclusao, excluirAgora, pendencias, varrer, regras, preservado, usuarioPreservado };
}
