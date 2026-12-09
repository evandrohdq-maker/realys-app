// Cotações para a aba Economia das Notícias e para o Agro.
//  - Moedas (dólar, euro, peso argentino, libra, bitcoin): AwesomeAPI (gratuita, sem chave).
//  - Petróleo Brent e WTI e as bolsas agrícolas de Chicago (soja, milho, trigo, café, boi): gráfico
//    público do Yahoo Finanças. Os grãos são convertidos para R$ por saca de 60 kg pelo dólar do dia
//    (referência internacional, não é o preço da praça).
//  - Insumos (adubo, diesel, defensivos): não há fonte aberta confiável; o administrador informa os
//    valores com a fonte e a data, e eles aparecem marcados como "informado pelo Realyz".
// Tudo fica guardado por 15 minutos: o app inteiro consulta o servidor, não as fontes.
import { newId, now } from './http.js';

const VALIDADE = 15 * 60 * 1000;
const MOEDAS = [
  { par: 'USD-BRL', key: 'usd', label: 'Dólar', simbolo: 'US$' },
  { par: 'EUR-BRL', key: 'eur', label: 'Euro', simbolo: '€' },
  { par: 'ARS-BRL', key: 'ars', label: 'Peso argentino', simbolo: 'ARS' },
  { par: 'GBP-BRL', key: 'gbp', label: 'Libra', simbolo: '£' },
  { par: 'BTC-BRL', key: 'btc', label: 'Bitcoin', simbolo: '₿' },
];
// kg por bushel (unidade de Chicago) e libras por saca/arroba.
const BU_SOJA_TRIGO = 27.2155;
const BU_MILHO = 25.4012;
const LB = 0.45359237;
export const BOLSA = [
  { sym: 'BZ=F', key: 'brent', label: 'Petróleo Brent', grupo: 'energia', unidade: 'barril', moeda: 'USD' },
  { sym: 'CL=F', key: 'wti', label: 'Petróleo WTI', grupo: 'energia', unidade: 'barril', moeda: 'USD' },
  { sym: 'NG=F', key: 'gas', label: 'Gás natural', grupo: 'energia', unidade: 'MMBtu', moeda: 'USD' },
  { sym: 'GC=F', key: 'ouro', label: 'Ouro', grupo: 'metais', unidade: 'onça', moeda: 'USD' },
  // Grãos: centavos de dólar por bushel → R$ por saca de 60 kg.
  { sym: 'ZS=F', key: 'soja', label: 'Soja (Chicago)', grupo: 'agro', chain: 'graos', unidade: 'saca 60 kg', conv: (v, usd) => (v / 100) * (60 / BU_SOJA_TRIGO) * usd },
  { sym: 'ZC=F', key: 'milho', label: 'Milho (Chicago)', grupo: 'agro', chain: 'graos', unidade: 'saca 60 kg', conv: (v, usd) => (v / 100) * (60 / BU_MILHO) * usd },
  { sym: 'ZW=F', key: 'trigo', label: 'Trigo (Chicago)', grupo: 'agro', chain: 'graos', unidade: 'saca 60 kg', conv: (v, usd) => (v / 100) * (60 / BU_SOJA_TRIGO) * usd },
  // Café arábica (Nova York): centavos de dólar por libra → R$ por saca de 60 kg.
  { sym: 'KC=F', key: 'cafe', label: 'Café arábica (NY)', grupo: 'agro', chain: 'cafe', unidade: 'saca 60 kg', conv: (v, usd) => (v / 100) * (60 / LB) * usd },
  // Boi gordo (Chicago): centavos de dólar por libra → R$ por arroba (15 kg).
  { sym: 'LE=F', key: 'boi', label: 'Boi gordo (Chicago)', grupo: 'agro', chain: 'pecuaria', unidade: 'arroba', conv: (v, usd) => (v / 100) * (15 / LB) * usd },
];
const UA = 'Mozilla/5.0 (compatible; RealyzCotacoes/1.0; +https://realyz.com.br)';
const arred = (v, casas = 2) => (v == null || !isFinite(v) ? null : Math.round(v * 10 ** casas) / 10 ** casas);

export function makeCotacoes({ db, cfg = {} }) {
  const doFetch = cfg.cotacoesFetch || ((...a) => globalThis.fetch(...a));
  let cache = null;
  let pendente = null;

  const json = async (url) => {
    const res = await doFetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  };

  async function moedas() {
    const j = await json(`https://economia.awesomeapi.com.br/json/last/${MOEDAS.map((m) => m.par).join(',')}`);
    return MOEDAS.map((m) => {
      const x = j && j[m.par.replace('-', '')];
      if (!x) return null;
      return { key: m.key, label: m.label, simbolo: m.simbolo, valor: arred(Number(x.bid), m.key === 'btc' ? 0 : m.key === 'ars' ? 4 : 2), variacao: arred(Number(x.pctChange)), em: Number(x.timestamp) * 1000 || now() };
    }).filter(Boolean);
  }

  async function bolsa(item) {
    const j = await json(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(item.sym)}?range=5d&interval=1d`);
    const m = j && j.chart && j.chart.result && j.chart.result[0] && j.chart.result[0].meta;
    if (!m || m.regularMarketPrice == null) return null;
    const ant = m.chartPreviousClose || m.previousClose;
    return { preco: m.regularMarketPrice, variacao: ant ? ((m.regularMarketPrice - ant) / ant) * 100 : null, em: (m.regularMarketTime || 0) * 1000 || now() };
  }

  const insumos = () =>
    db
      .prepare('SELECT * FROM cotacoes_manuais ORDER BY grupo, label')
      .all()
      .map((x) => ({ key: x.id, label: x.label, unidade: x.unidade, valor: x.valor / 100, fonte: x.fonte, grupo: x.grupo, em: x.atualizado_em, manual: true }));

  async function buscar() {
    const out = { moedas: [], energia: [], metais: [], agro: [], at: now() };
    try {
      out.moedas = await moedas();
    } catch (e) {}
    const usd = (out.moedas.find((m) => m.key === 'usd') || {}).valor || null;
    const r = await Promise.allSettled(BOLSA.map((b) => bolsa(b)));
    BOLSA.forEach((b, i) => {
      const v = r[i].status === 'fulfilled' ? r[i].value : null;
      if (!v) return;
      if (b.conv) {
        if (!usd) return;
        out[b.grupo].push({ key: b.key, label: b.label, unidade: b.unidade, chain: b.chain, valor: arred(b.conv(v.preco, usd)), moeda: 'BRL', variacao: arred(v.variacao), em: v.em, referencia: true });
      } else {
        out[b.grupo].push({ key: b.key, label: b.label, unidade: b.unidade, valor: arred(v.preco), moeda: b.moeda, emReais: usd ? arred(v.preco * usd) : null, variacao: arred(v.variacao), em: v.em });
      }
    });
    return out;
  }

  // Devolve o que está guardado (se ainda vale) ou busca de novo. Se as fontes falharem, fica o último.
  async function atuais() {
    if (cache && now() - cache.at < VALIDADE) return { ...cache, insumos: insumos() };
    if (!pendente) {
      pendente = buscar()
        .then((c) => {
          if (c.moedas.length || c.energia.length || c.agro.length) cache = c;
          return cache;
        })
        .catch(() => cache)
        .finally(() => (pendente = null));
    }
    const c = await pendente;
    return { ...(c || { moedas: [], energia: [], metais: [], agro: [], at: null }), insumos: insumos() };
  }

  function salvarInsumo({ id, label, unidade, valor, fonte, grupo }) {
    const t = now();
    const v = Math.round(Number(valor) * 100);
    if (id && db.prepare('SELECT 1 FROM cotacoes_manuais WHERE id = ?').get(id)) {
      db.prepare('UPDATE cotacoes_manuais SET label = ?, unidade = ?, valor = ?, fonte = ?, grupo = ?, atualizado_em = ? WHERE id = ?').run(label, unidade, v, fonte, grupo, t, id);
      return id;
    }
    const nid = newId('ct');
    db.prepare('INSERT INTO cotacoes_manuais (id, label, unidade, valor, fonte, grupo, atualizado_em) VALUES (?,?,?,?,?,?,?)').run(nid, label, unidade, v, fonte, grupo, t);
    return nid;
  }

  return { atuais, salvarInsumo, insumos };
}
