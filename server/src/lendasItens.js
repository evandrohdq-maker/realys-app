// Realyz Lendas: conferência de itens. Cada item que um herói ganha entra num livro com o dono dele; só passa de um
// jogador para outro o que está no livro, no nome de quem está passando. Assim não passam item inventado nem cópia.
// O item nasce no aparelho, então aqui se confere: se ele é possível (força, nível, raridade) e se a quantidade ganha
// num dia é possível. Item não conferido NUNCA é apagado: o jogador usa e vende na loja, só não passa para os outros,
// e a conferência é tentada de novo sempre que o jogo salva.
import { createHash } from 'node:crypto';
import { herois } from './lendasJunta.js';
import { limpaItem, ehEl } from './lendasTroca.js';

const HORA = 3600e3;
const DIA = 24 * HORA;
const RARO = [1, 1.35, 1.8, 2.4, 3.2]; // igual a RARO em jogos3d/src/classes.js
// Quanto cada peça pode dar no máximo, antes de raridade e nível (novoItem e COLARES em classes.js; o teste compara).
const BASE = { arma: { atq: 4 }, arm: { vida: 20, def: 1.6 }, anel: { atq: 1.6, crit: 1.5 }, elmo: { vida: 8, def: 0.8 }, calca: { vida: 10, def: 0.9 }, escudo: { def: 1.8 }, bota: { vida: 9 }, amuleto: {}, colar: { atq: 2.4, vida: 16, def: 1.4, crit: 1.2, mana: 5 } };
// a pedra das peças de vestir soma num atributo só (poePedra em jogos3d/src/nomes9.js)
const INFERNO = 1.4;
const PEDRA = { vida: 4, def: 0.4, atq: 0.4 };
const COM_PEDRA = new Set(['arm', 'elmo', 'calca', 'bota', 'escudo']);
const FIXO = { anel: { crit: 12 }, bota: { vel: 36 }, colar: { crit: 12, vel: 8, magia: 16, cura: 30, ouro9: 30, rmana: 28 } };
// livro de magia: vai no lugar do escudo do Mago, do Necromante e do Druida
const LIVRO = /^(mago|necro|druida)$/;
const BASE_LIVRO = { mana: 5 };
const FIXO_LIVRO = { magia: 12, rmana: 45 };
// o máximo de elemento por peça: [dano, proteção]
const ELEM = { anel: [10, 0], colar: [12, 8], arm: [0, 8], elmo: [0, 8], calca: [0, 8], bota: [0, 8] };
const POR_DIA = [Infinity, Infinity, 1500, 200, 30]; // itens novos por conta em 24 horas, por raridade
const TOTAL_DIA = 8000;
const FOLGA = 60; // em equipe com gente mais forte caem itens acima do nível do herói
// Nível: "criaturas do próprio nível" que dá para vencer por hora, com folga. Quem aparece com nível impossível só conta até onde dá.
const CACA_HORA = 25000;
const CACA_MAX = 3 * CACA_HORA;
const cacas = (n) => (n < 100 ? 3 + n * 0.7 : 73 + (n - 100) * 0.165); // igual a treino.js
const ouroHora = (nv) => 30000 * (1 + nv * 0.16);
const OURO_HORAS = 6;
const POTE = [15, 90, 240, 520];
const FEITO = { gazua: 300, mini: 300, mana9: 300, vida9: 300, bencao: 300, tempera: 300, leveza: 300, esquiva: 300, sumico: 300, almas: 300, mareb: 6000 }; // fabricados, todos com valor parecido; material solto vale 20

export function itemPossivel(i) {
  if (!limpaItem(i)) return false;
  // item Infernal do Porto das Marés: 40% mais forte; só raro e épico, do nível 380 em diante (INFERNO em classes.js)
  if (i.inf && !(i.r >= 2 && i.r <= 3 && i.lv >= 380 && i.s !== 'escudo' && i.s !== 'amuleto')) return false;
  const f = RARO[i.r] * (1 + i.lv * 0.14) * 1.1 * (i.inf ? INFERNO : 1);
  const livro = i.s === 'escudo' && LIVRO.test(i.c || '');
  let pedra = COM_PEDRA.has(i.s) ? 1 : 0;
  let elem = 1;
  for (const [k, v] of Object.entries(i.b)) {
    if (ehEl(k)) {
      if (!elem-- || v > (livro ? [25, 0] : i.s === 'escudo' ? [0, 8] : ELEM[i.s] || [0, 0])[k[0] === 'd' ? 0 : 1]) return false; // um elemento por peça
      continue;
    }
    const extra = pedra ? (k === 'crit' ? 3 : PEDRA[k] ? Math.max(1, Math.round(PEDRA[k] * f)) : 0) : 0;
    const fixo = (livro ? FIXO_LIVRO : FIXO[i.s] || {})[k];
    const base = (livro ? BASE_LIVRO : BASE[i.s] || {})[k];
    if (fixo == null && base == null && !extra) return false;
    const teto = fixo == null && base == null ? 0 : Math.min(fixo ?? Infinity, base == null ? Infinity : Math.max(1, Math.round(base * f)) + (i.inf ? 1 : 0)); // o infernal arredonda duas vezes
    if (v > teto + extra) return false;
    if (v > teto) pedra = 0; // a pedra já foi usada neste atributo
  }
  return true;
}
export const chaveItem = (i) => {
  const l = limpaItem(i);
  return l && createHash('sha1').update(JSON.stringify([l.id, l.s, l.r, l.lv, l.n, l.a || '', l.c || '', l.t || '', ...(l.inf ? ['inf'] : []), Object.entries(l.b).sort((a, b) => (a[0] < b[0] ? -1 : 1))])).digest('base64url');
};
const itensDe = (h) => [...(Array.isArray(h.itens) ? h.itens : []), ...(Array.isArray(h.depo) ? h.depo : []), ...Object.values(h.eq && typeof h.eq === 'object' ? h.eq : {}), h.arm9].filter((i) => i && typeof i === 'object');
const nivelDe = (h) => Math.max(0, Math.min(1e6, Math.floor(Math.max(+h.nivel || 0, +h.nvP || 0)) || 0));
const valor = (c) => c.reduce((a, q) => a + (q[0] === 'o' ? q[1] : q[0] === 'p' ? POTE[q[2]] * q[3] : q[0] === 'm' ? (FEITO[q[1]] || 20) * q[2] : 0), 0);

export function makeLendasItens(db, { agora = Date.now } = {}) {
  const pega = db.prepare('SELECT user_id FROM jogos_lendas_itens WHERE chave = ?');
  const poe = db.prepare('INSERT OR IGNORE INTO jogos_lendas_itens (chave, user_id, r, em, antes) VALUES (?,?,?,?,?)');
  const muda = db.prepare('UPDATE jogos_lendas_itens SET user_id = ? WHERE chave = ?');
  const quantos = db.prepare('SELECT r, COUNT(*) AS n FROM jogos_lendas_itens WHERE ganho = ? AND em > ? AND antes = 0 GROUP BY r');
  const marcaGanho = db.prepare('UPDATE jogos_lendas_itens SET ganho = ? WHERE chave = ?');
  const lerC = db.prepare('SELECT * FROM jogos_lendas_conta WHERE user_id = ?');
  const gravaC = db.prepare(`INSERT INTO jogos_lendas_conta (user_id, nivel, caca, ouro, em) VALUES (?,?,?,?,?)
    ON CONFLICT (user_id) DO UPDATE SET nivel = excluded.nivel, caca = excluded.caca, ouro = excluded.ouro, em = excluded.em`);

  // Situação da conta: nível em que se acredita, e quanto ouro ainda pode passar para os outros.
  function conta(id, nivel) {
    const t = agora();
    const c = lerC.get(id) || { nivel: 0, caca: 20000, ouro: 50000, em: t };
    const h = Math.max(0, t - c.em) / HORA;
    let caca = Math.min(CACA_MAX, c.caca + h * CACA_HORA);
    let nv = c.nivel;
    while (nv < nivel && caca >= cacas(nv)) caca -= cacas(nv++);
    const teto = ouroHora(nv) * OURO_HORAS;
    const ouro = c.ouro >= teto ? c.ouro : Math.min(teto, c.ouro + h * ouroHora(nv));
    gravaC.run(id, nv, caca, ouro, t);
    return { nivel: nv, ouro, caca, t };
  }
  const mudaOuro = (id, n) => {
    const c = conta(id, 0);
    gravaC.run(id, c.nivel, c.caca, Math.max(0, c.ouro + n), c.t);
  };
  // Põe no livro os itens novos que são possíveis. Devolve as chaves que estão no nome da pessoa.
  function registra(id, itens, nivel) {
    const meus = new Set();
    let c = null;
    let cota = null;
    for (const i of itens) {
      const k = chaveItem(i);
      if (!k) continue;
      const l = pega.get(k);
      if (l) {
        if (l.user_id === id) meus.add(k);
        continue; // no nome de outra pessoa: é uma cópia
      }
      if (!itemPossivel(i)) continue;
      c = c || conta(id, nivel);
      if (i.lv > c.nivel + FOLGA) continue;
      if (!cota) {
        cota = [0, 0, 0, 0, 0];
        quantos.all(id, c.t - DIA).forEach((q) => (cota[q.r] = q.n));
      }
      if (cota[i.r] >= POR_DIA[i.r] || cota.reduce((a, b) => a + b, 0) >= TOTAL_DIA) continue;
      cota[i.r]++;
      poe.run(k, id, i.r, c.t, 0);
      marcaGanho.run(id, k);
      meus.add(k);
    }
    return meus;
  }
  const junto = (f) => {
    db.exec('BEGIN');
    try {
      const r = f();
      db.exec('COMMIT');
      return r;
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  };

  const vistos = new Map(); // conta -> última conferência ao salvar
  return {
    /** o jogo salvou: põe no livro o que os heróis da conta ganharam (no máximo uma vez por minuto; ao passar um item, confere na hora) */
    salvou(id, dados) {
      if (agora() - (vistos.get(id) || -1e9) < 60000) return;
      vistos.set(id, agora());
      const l = herois(dados);
      junto(() => {
        const nv = Math.max(0, ...l.map(nivelDe));
        conta(id, nv);
        registra(id, l.flatMap(itensDe), nv);
      });
    },
    /** pode passar esta carga? devolve o motivo, ou '' */
    confere(id, carga, nivel) {
      const it = carga.filter((q) => q[0] === 'i').map((q) => q[1]);
      if (it.length) {
        const meus = junto(() => registra(id, it, nivel));
        const ruim = it.find((i) => !meus.has(chaveItem(i)));
        if (ruim) return pega.get(chaveItem(ruim)) ? `${ruim.n} já foi passado para outra pessoa.` : `${ruim.n} ainda não foi conferido pelo jogo e não pode ser passado agora.`;
      }
      const v = valor(carga);
      if (v && v > conta(id, nivel).ouro) return 'Isso é mais ouro ou poção do que você pode passar por agora. Tente um valor menor ou espere um pouco.';
      return '';
    },
    /** muda o dono no livro. de ou para vazio = está no chão */
    passa(de, para, carga) {
      junto(() => {
        for (const q of carga) if (q[0] === 'i') muda.run(para || '', chaveItem(q[1]));
        const v = valor(carga);
        if (v && de) mudaOuro(de, -v);
        if (v && para) mudaOuro(para, v);
      });
    },
    // Uma vez só, quando a conferência começou: tudo o que os jogadores já tinham na conta entra no livro.
    comeca() {
      if (db.prepare("SELECT 1 FROM jogos_lendas_conta WHERE user_id = '*inicio*'").get()) return 0;
      let n = 0;
      const t = agora();
      junto(() => {
        for (const l of db.prepare('SELECT user_id, dados FROM jogos_lendas ORDER BY updated_at DESC').all()) {
          let hs = [];
          try {
            hs = herois(JSON.parse(l.dados));
          } catch (e) {}
          for (const i of hs.flatMap(itensDe)) {
            const k = chaveItem(i);
            if (k) n += Number(poe.run(k, l.user_id, i.r, t, 1).changes);
          }
          const nv = Math.max(0, ...hs.map(nivelDe));
          const ouro = hs.reduce((a, h) => a + Math.max(0, Math.min(1e9, +h.ouro || 0)), 0);
          gravaC.run(l.user_id, nv, CACA_MAX, ouro + ouroHora(nv) * OURO_HORAS, t);
        }
        gravaC.run('*inicio*', 0, 0, 0, t);
      });
      return n;
    },
  };
}
