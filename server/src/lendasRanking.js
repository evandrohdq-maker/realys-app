// Realyz Lendas: tabela com todos os jogadores registrados (quem já criou herói). Uma linha por pessoa, por nível, por
// masmorras vencidas ou por habilidade. Quem tem vários heróis aparece com o melhor dele em cada tabela.
// Herói de presente, já criado em nível alto (semRk, lendasAjustes.js), fica fora da tabela.
// Usado pelo app (GET /jogos/lendas/ranking) e pelo próprio jogo (recado "rk" em lendasVivo.js).
import { herois } from './lendasJunta.js';

export const SKILLS = ['punho', 'espada', 'machado', 'clava', 'escudo', 'dist', 'magia'];
const POR = new Set(['nivel', 'masmorras', 'skills']);
const PAG = 100;
const num = (v, max) => (Number.isFinite(+v) ? Math.max(0, Math.min(max, Math.floor(+v))) : 0);

export function makeRanking(db, { agora = Date.now, vale = 20000 } = {}) {
  let guardado = null;
  const linhaDe = (h) => {
    const sk = {};
    for (const k of SKILLS) if (h.sk && Array.isArray(h.sk[k])) sk[k] = num(h.sk[k][0], 250);
    let melhor = '';
    for (const k of SKILLS) if (sk[k] > (melhor ? sk[melhor] : 0)) melhor = k;
    const venc = new Set((Array.isArray(h.venc) ? h.venc : []).filter((n) => Number.isInteger(n) && n > 0 && n < 900));
    return { heroi: String(h.nome || '').slice(0, 16), classe: String(h.classe || ''), raca: String(h.raca || 'humano'), sexo: h.cor && h.cor.sexo ? 1 : 0, nivel: num(h.nivel, 1000), xp: num(h.xpT, 1e10), masm: venc.size, torre: num(h.torre, 1e6), sk, melhor };
  };
  // Conta bloqueada não entra; conta de teste só aparece para ela mesma.
  const todos = () => {
    const t = agora();
    if (guardado && t - guardado.t < vale) return guardado.l;
    const l = [];
    for (const u of db.prepare("SELECT u.id, u.name, u.photo, u.privacy, u.teste, l.dados FROM jogos_lendas l JOIN users u ON u.id = l.user_id WHERE u.status = 'ativo'").iterate()) {
      try {
        const hs = herois(JSON.parse(u.dados)).filter((h) => h && h.nome && h.classe && !h.semRk).map(linhaDe);
        if (hs.length) l.push({ id: u.id, nome: u.name, foto: u.photo || null, oculto: u.privacy === 'ninguem', teste: !!u.teste, hs });
      } catch (e) {
        // herói que não abre não derruba a tabela dos outros
      }
    }
    guardado = { t, l };
    return l;
  };
  return {
    tabela(eu, { por = 'nivel', sk = '', de = 0 } = {}) {
      if (!POR.has(por)) por = 'nivel';
      if (!SKILLS.includes(sk)) sk = '';
      de = num(de, 1e6);
      const v = (h) => (por === 'nivel' ? [h.nivel, h.xp, h.masm] : por === 'masmorras' ? [h.masm, h.torre, h.nivel, h.xp] : [sk ? h.sk[sk] || 0 : h.melhor ? h.sk[h.melhor] : 0, h.nivel, h.xp]);
      const antes = (a, b) => { const x = v(a), y = v(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return y[i] - x[i]; return 0; };
      const l = todos().filter((p) => !p.teste || p.id === eu).map((p) => ({ p, h: p.hs.reduce((a, b) => (antes(a, b) > 0 ? b : a)) })).sort((a, b) => antes(a.h, b.h));
      const linha = ({ p, h }, i) => {
        const meu = p.id === eu, o = p.oculto && !meu, s = por === 'skills' && sk ? sk : h.melhor;
        return { pos: i + 1, eu: meu, heroi: h.heroi, conta: o ? '' : p.nome, foto: o ? null : p.foto, classe: h.classe, raca: h.raca, sexo: h.sexo, nivel: h.nivel, masm: h.masm, torre: h.torre, skill: s, valor: s ? h.sk[s] || 0 : 0 };
      };
      const minha = l.findIndex((x) => x.p.id === eu);
      return { por, sk, de, itens: l.slice(de, de + PAG).map((x, i) => linha(x, de + i)), eu: minha < 0 ? null : linha(l[minha], minha), jogadores: l.length, mais: l.length > de + PAG };
    },
  };
}
