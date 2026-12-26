// Amigos dentro dos jogos (Realyz Lendas e Realyz Ascensão): quem está jogando agora, conversa escrita com cada amigo
// e pedido de amizade feito no jogo. A conversa passa pelo mesmo filtro do resto e não fica gravada.
import { moderateText, antiDesvio } from './moderacaoTexto.js';
import { pontuarGolpe } from './protecao.js';
import { now } from './http.js';

const par = (a, b) => (a < b ? [a, b] : [b, a]);

// Filtro das conversas dos jogos: ofensa, contato/link e golpe.
export function filtroJogo(bruto, moderar = moderateText) {
  const txt = String(bruto || '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, ' ').trim().slice(0, 140);
  if (!txt) return { ok: false, why: '' };
  const mod = moderar(txt);
  if (!mod.ok) return { ok: false, why: mod.why };
  if (!antiDesvio(txt).ok || /https?:|www\./i.test(txt)) return { ok: false, why: 'Para a sua segurança, não dá para passar telefone, link, Pix nem outra rede social no jogo.' };
  if (pontuarGolpe(txt).pontos >= 40) return { ok: false, why: 'Essa mensagem parece golpe e não foi enviada.' };
  return { ok: true, txt };
}
// Até 5 mensagens a cada 10 segundos por pessoa.
export function ritmo(agora = Date.now) {
  const falas = new Map();
  return (quem) => {
    const t = agora();
    const l = (falas.get(quem) || []).filter((x) => t - x < 10000);
    if (l.length < 5) l.push(t);
    else return false;
    falas.set(quem, l);
    if (falas.size > 5000) for (const [k, v] of falas) if (t - v.at(-1) > 10000) falas.delete(k);
    return true;
  };
}

export function makeAmigosJogo({ db, hub, agora = Date.now }) {
  const on = new Map(); // conta → { jogo, heroi(), envia(objeto) }
  const pode = ritmo(agora);
  const amizade = (a, b) => db.prepare('SELECT * FROM friends WHERE a_id = ? AND b_id = ?').get(...par(a, b));
  const pessoa = (id) => db.prepare("SELECT id, name, kind, photo FROM users WHERE id = ? AND status = 'ativo'").get(id);
  const doUsuario = (uid) => db.prepare(`SELECT u.id, u.name, u.photo, f.status, f.requested_by FROM friends f JOIN users u ON u.id = CASE WHEN f.a_id = ? THEN f.b_id ELSE f.a_id END
    WHERE (f.a_id = ? OR f.b_id = ?) AND u.status = 'ativo' ORDER BY u.name COLLATE NOCASE LIMIT 300`).all(uid, uid, uid);
  function lista(uid) {
    const l = doUsuario(uid);
    return {
      t: 'amigos',
      l: l.filter((x) => x.status === 'amigos').map((x) => { const o = on.get(x.id); return { id: x.id, nome: x.name, jogo: o ? o.jogo : null, heroi: o ? o.heroi() : null }; }).sort((a, b) => !!b.jogo - !!a.jogo),
      pedidos: l.filter((x) => x.status === 'pendente' && x.requested_by !== uid).map((x) => ({ id: x.id, nome: x.name })),
    };
  }
  const avisaAmigos = (uid) => { for (const x of doUsuario(uid)) if (x.status === 'amigos' && on.has(x.id)) on.get(x.id).envia(lista(x.id)); };
  function liga(uid, quem) { on.set(uid, quem); quem.envia(lista(uid)); avisaAmigos(uid); }
  function desliga(uid, envia) { const o = on.get(uid); if (!o || (envia && o.envia !== envia)) return; on.delete(uid); avisaAmigos(uid); }
  // conversa particular: só entre amigos, e só com quem está em algum dos jogos
  function dm(uid, para, bruto) {
    const eu = on.get(uid);
    if (!eu) return;
    const nao = (txt) => eu.envia({ t: 'chatnao', c: 'a:' + para, txt });
    para = String(para || '');
    if (amizade(uid, para)?.status !== 'amigos') return nao('Só dá para conversar assim com quem é seu amigo no Realyz.');
    const o = on.get(para);
    if (!o) return nao(`${pessoa(para)?.name || 'Seu amigo'} não está jogando agora. Mande mensagem pelas conversas do Realyz.`);
    const f = filtroJogo(bruto);
    if (!f.ok) return f.why ? nao(f.why) : undefined;
    if (!pode(uid)) return nao('Você está mandando mensagens rápido demais. Espere um pouquinho.');
    const nome = pessoa(uid)?.name || 'Amigo';
    o.envia({ t: 'dm', com: uid, nome, txt: f.txt });
    eu.envia({ t: 'dm', com: para, nome: 'Você', eu: true, txt: f.txt });
  }
  // pedido de amizade feito no jogo; se o outro já tinha pedido, vira amizade. Devolve 'enviado', 'amigos' ou ''.
  function pede(uid, alvo) {
    const a = pessoa(uid), b = pessoa(alvo);
    if (!a || !b || uid === alvo || a.kind === 'empresa' || b.kind === 'empresa') return '';
    const f = amizade(uid, alvo), [x, y] = par(uid, alvo);
    if (!f) {
      db.prepare('INSERT INTO friends (a_id, b_id, status, requested_by, created_at) VALUES (?,?,?,?,?)').run(x, y, 'pendente', uid, now());
      hub?.send?.(alvo, 'friend_request', { from: { id: a.id, name: a.name, photo: a.photo } });
    } else if (f.status === 'pendente' && f.requested_by !== uid) {
      db.prepare("UPDATE friends SET status = 'amigos' WHERE a_id = ? AND b_id = ?").run(x, y);
      hub?.send?.(alvo, 'friend_accepted', { by: { id: a.id, name: a.name, photo: a.photo } });
    } else return f.status === 'amigos' ? 'amigos' : 'enviado';
    for (const id of [uid, alvo]) if (on.has(id)) on.get(id).envia(lista(id));
    return f ? 'amigos' : 'enviado';
  }
  return { liga, desliga, lista, dm, pede, on };
}
