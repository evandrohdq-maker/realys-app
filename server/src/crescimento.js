// Crescimento do Realyz e preço da publicidade (painel do administrador).
//
// 1. Atividade: cada pessoa que usa o app conta uma vez por dia, e o app guarda em que horas do dia
//    (horário de Brasília) ela usou. Contas de teste e do sistema não contam. Guarda 400 dias.
// 2. Gráfico mês a mês: pessoas ativas, cadastros novos, pedidos, valor vendido, serviços concluídos,
//    notas de serviço, receita do Realyz e o alcance/cliques dos anúncios (Turbinar).
// 3. Modelo de preço da publicidade (CPM = preço a cada 1.000 visualizações):
//    a) Faixa pelo público: pessoas ativas nos últimos 30 dias.
//    b) Ajustes: cliques nos anúncios (CTR) e crescimento do público contra os 30 dias anteriores.
//    c) Trava: no máximo 25% de mudança por vez sobre o preço atual, entre R$ 8 e o teto (R$ 16,
//       o administrador muda no painel). Referência 2026: Meta cobra R$ 8 a R$ 20 em Reels/Stories
//       e R$ 15 a R$ 35 no Feed. O público filtrado custa 25% a mais (teto R$ 18).
//    d) Clique (CPC) = 5% do CPM (R$ 8 → R$ 0,40).
//    e) Valor de cada horário: público médio da hora ÷ média do dia (de 0,6× a 1,6×).
//    Automático (ligado por padrão): no 1º uso de cada mês o servidor aplica a sugestão sozinho e
//    guarda no histórico. O administrador pode desligar e aplicar na mão.
import { fail, now } from './http.js';
import { TURBINAR_PADRAO } from './routes/turbinar.js';

const DIA = 86400000;
const BR = 3 * 3600000; // Brasília: UTC-3 (sem horário de verão desde 2019)
const diaBR = (t) => new Date(t - BR).toISOString().slice(0, 10);
const horaBR = (t) => new Date(t - BR).getUTCHours();
const inicioMesBR = (ano, mes) => Date.UTC(ano, mes, 1) + BR; // mes de 0 a 11 (pode passar de 11)

export const MODELO = {
  faixas: [
    { ate: 2000, cpm: 800, nome: 'Piloto' },
    { ate: 10000, cpm: 900, nome: 'Cidade' },
    { ate: 50000, cpm: 1100, nome: 'Região' },
    { ate: 200000, cpm: 1300, nome: 'Estado' },
    { ate: null, cpm: 1500, nome: 'Nacional' },
  ],
  ctr: [
    { min: 0.02, pct: 15, texto: 'Muitos cliques nos anúncios (2% ou mais)' },
    { min: 0.01, pct: 5, texto: 'Bons cliques nos anúncios (1% a 2%)' },
  ],
  ctrBaixo: { max: 0.003, pct: -10, texto: 'Poucos cliques nos anúncios (menos de 0,3%)' },
  minViewsCtr: 1000,
  crescimento: { min: 0.2, pct: 10, texto: 'Público cresceu 20% ou mais em 30 dias' },
  passoMax: 0.25,
  piso: 800,
  teto: 1600,
  filtradoPct: 25, // público filtrado: 25% a mais que o aberto, com teto 2 reais acima
  cpcPct: 0.05,
  horaFator: [0.6, 1.6],
  minDadosHora: 50,
};

export function makeCrescimento(db) {
  const visto = new Map(); // user_id → 'dia:hora' já gravado (evita gravar a cada pedido)
  let limpoEm = '';
  const marcar = (u, t = now()) => {
    if (!u || u.teste || u.kind === 'sistema') return;
    const dia = diaBR(t);
    const h = horaBR(t);
    const k = `${dia}:${h}`;
    if (visto.get(u.id) === k) return;
    visto.set(u.id, k);
    if (visto.size > 50000) visto.clear();
    try {
      db.prepare('INSERT INTO atividade (dia, user_id, horas) VALUES (?,?,?) ON CONFLICT(dia, user_id) DO UPDATE SET horas = horas | excluded.horas').run(dia, u.id, 1 << h);
      if (limpoEm !== dia) {
        limpoEm = dia;
        db.prepare('DELETE FROM atividade WHERE dia < ?').run(diaBR(t - 400 * DIA));
      }
    } catch {
      /* a contagem nunca atrapalha o uso do app */
    }
  };

  const n = (sql, ...a) => db.prepare(sql).get(...a).n || 0;
  const ativos = (de, ate) => n('SELECT COUNT(DISTINCT user_id) AS n FROM atividade WHERE dia >= ? AND dia < ?', diaBR(de), diaBR(ate));

  // Configuração da publicidade: automático, teto e histórico das mudanças de preço.
  const config = () => {
    const row = db.prepare("SELECT valor FROM parametros WHERE chave = 'publicidade'").get();
    return { auto: true, teto: MODELO.teto, ultimaAuto: null, historico: [], ...(row ? JSON.parse(row.valor) : {}) };
  };
  const salvarConfig = (c) =>
    db.prepare("INSERT INTO parametros (chave, valor, updated_at) VALUES ('publicidade', ?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor, updated_at = excluded.updated_at").run(JSON.stringify(c), now());

  const precosAtuais = () => {
    const row = db.prepare("SELECT valor FROM parametros WHERE chave = 'turbinar'").get();
    return { ...TURBINAR_PADRAO, ...(row ? JSON.parse(row.valor) : {}) };
  };

  const mes = (ano, m) => {
    const de = inicioMesBR(ano, m);
    const ate = inicioMesBR(ano, m + 1);
    const ads = db.prepare('SELECT tipo, COUNT(*) AS n FROM turbinar_eventos WHERE created_at >= ? AND created_at < ? GROUP BY tipo').all(de, ate);
    const ad = (t) => (ads.find((x) => x.tipo === t) || {}).n || 0;
    return {
      mes: new Date(de - BR + DIA).toISOString().slice(0, 7),
      ativos: ativos(de, ate),
      novos: n(`SELECT COUNT(*) AS n FROM users WHERE kind = 'pessoa' AND teste = 0 AND created_at >= ? AND created_at < ?`, de, ate),
      pedidos: n(`SELECT COUNT(*) AS n FROM orders WHERE status != 'Cancelado' AND created_at >= ? AND created_at < ?`, de, ate),
      vendido: n(`SELECT COALESCE(SUM(total), 0) AS n FROM orders WHERE status != 'Cancelado' AND created_at >= ? AND created_at < ?`, de, ate) / 100,
      servicos: n(`SELECT COUNT(*) AS n FROM service_calls WHERE status = 'Concluído' AND updated_at >= ? AND updated_at < ?`, de, ate),
      notas: n('SELECT COUNT(*) AS n FROM service_notas WHERE created_at >= ? AND created_at < ?', de, ate),
      receita: n(`SELECT COALESCE(SUM(amount), 0) AS n FROM ledger WHERE user_id = 'realys' AND bucket = 'saldo' AND amount > 0 AND created_at >= ? AND created_at < ?`, de, ate) / 100,
      anuncioViews: ad('view'),
      anuncioCliques: ad('clique'),
    };
  };

  const horarios = (t) => {
    const de = diaBR(t - 30 * DIA);
    const somas = Array.from({ length: 24 }, (_, h) => `SUM((horas >> ${h}) & 1) AS h${h}`).join(', ');
    const row = db.prepare(`SELECT COUNT(DISTINCT dia) AS dias, ${somas} FROM atividade WHERE dia >= ?`).get(de) || {};
    const dias = Math.max(1, row.dias || 0);
    const aud = Array.from({ length: 24 }, (_, h) => (row[`h${h}`] || 0) / dias);
    const total = aud.reduce((a, b) => a + b, 0) * dias;
    const media = aud.reduce((a, b) => a + b, 0) / 24;
    const suficiente = total >= MODELO.minDadosHora && media > 0;
    const [lo, hi] = MODELO.horaFator;
    return {
      suficiente,
      horas: aud.map((a, h) => ({ hora: h, audiencia: Math.round(a * 10) / 10, fator: suficiente ? Math.round(Math.min(hi, Math.max(lo, a / media)) * 10) / 10 : 1 })),
    };
  };

  const sugerir = (t = now()) => {
    const atual = precosAtuais();
    const ativos30 = ativos(t - 30 * DIA, t + DIA);
    const ativosAntes = ativos(t - 60 * DIA, t - 30 * DIA);
    const faixa = MODELO.faixas.find((f) => f.ate == null || ativos30 < f.ate);
    const ev = db.prepare('SELECT tipo, COUNT(*) AS n FROM turbinar_eventos WHERE created_at >= ? GROUP BY tipo').all(t - 30 * DIA);
    const views = (ev.find((x) => x.tipo === 'view') || {}).n || 0;
    const cliques = (ev.find((x) => x.tipo === 'clique') || {}).n || 0;
    const ctr = views ? cliques / views : null;
    const ajustes = [];
    if (views >= MODELO.minViewsCtr) {
      const c = MODELO.ctr.find((x) => ctr >= x.min);
      if (c) ajustes.push({ texto: c.texto, pct: c.pct });
      else if (ctr < MODELO.ctrBaixo.max) ajustes.push({ texto: MODELO.ctrBaixo.texto, pct: MODELO.ctrBaixo.pct });
    }
    const cresc = ativosAntes ? (ativos30 - ativosAntes) / ativosAntes : null;
    if (cresc != null && cresc >= MODELO.crescimento.min) ajustes.push({ texto: MODELO.crescimento.texto, pct: MODELO.crescimento.pct });
    const bruto = faixa.cpm * (1 + ajustes.reduce((a, x) => a + x.pct, 0) / 100);
    const trava = [atual.cpm * (1 - MODELO.passoMax), atual.cpm * (1 + MODELO.passoMax)];
    let cpm = Math.min(trava[1], Math.max(trava[0], bruto));
    const teto = config().teto;
    cpm = Math.min(teto, Math.max(MODELO.piso, Math.round(cpm / 10) * 10));
    const travado = Math.abs(cpm - Math.round(bruto / 10) * 10) >= 10;
    const cpc = Math.max(10, Math.round(cpm * MODELO.cpcPct));
    const cpmF = Math.min(teto + 200, Math.round((cpm * (100 + MODELO.filtradoPct)) / 1000) * 10);
    const cpcF = Math.max(10, Math.round(cpmF * MODELO.cpcPct));
    const hs = horarios(t);
    return {
      atual: { cpm: atual.cpm / 100, cpc: atual.cpc / 100, cpmFiltrado: atual.cpmFiltrado / 100, cpcFiltrado: atual.cpcFiltrado / 100 },
      sugerido: { cpm: cpm / 100, cpc: cpc / 100, cpmFiltrado: cpmF / 100, cpcFiltrado: cpcF / 100 },
      faixa: { nome: faixa.nome, cpm: faixa.cpm / 100, ate: faixa.ate },
      ajustes,
      travado,
      alvo: Math.round(bruto) / 100,
      publico: { ativos30, ativosAntes, crescimento: cresc == null ? null : Math.round(cresc * 1000) / 10 },
      anuncios30: { views, cliques, ctr: ctr == null ? null : Math.round(ctr * 10000) / 100 },
      horarios: { suficiente: hs.suficiente, horas: hs.horas.map((x) => ({ ...x, cpm: Math.round((cpm / 100) * x.fator * 100) / 100 })) },
    };
  };

  const painel = (t = now()) => {
    const d = new Date(t - BR);
    const meses = [];
    for (let i = 11; i >= 0; i--) meses.push(mes(d.getUTCFullYear(), d.getUTCMonth() - i));
    const primeiro = meses.findIndex((m) => Object.entries(m).some(([k, v]) => k !== 'mes' && v));
    return {
      meses: primeiro < 0 ? meses.slice(-1) : meses.slice(primeiro),
      agora: {
        ativosHoje: n('SELECT COUNT(*) AS n FROM atividade WHERE dia = ?', diaBR(t)),
        ativos7: ativos(t - 7 * DIA, t + DIA),
        ativos30: ativos(t - 30 * DIA, t + DIA),
        pessoas: n(`SELECT COUNT(*) AS n FROM users WHERE kind = 'pessoa' AND teste = 0`),
        prestadoresRede: n('SELECT COUNT(*) AS n FROM providers WHERE rede_parceiros = 1'),
        empresasRede: n('SELECT COUNT(*) AS n FROM companies WHERE desconto_prestador_pct > 0'),
      },
      publicidade: sugerir(t),
      config: (({ auto, teto, ultimaAuto, historico }) => ({ auto, teto: teto / 100, ultimaAuto, historico }))(config()),
      modelo: { ...MODELO, faixas: MODELO.faixas.map((f) => ({ ...f, cpm: f.cpm / 100 })), piso: MODELO.piso / 100, teto: config().teto / 100 },
    };
  };

  const aplicar = (t = now(), { auto = false } = {}) => {
    const s = sugerir(t);
    const atual = precosAtuais();
    const novo = { cpm: atual.cpm, cpc: atual.cpc, cpmFiltrado: atual.cpmFiltrado, cpcFiltrado: atual.cpcFiltrado, minDia: atual.minDia, pacotes: atual.pacotes, dias: atual.dias, maxDias: atual.maxDias };
    novo.cpm = Math.round(s.sugerido.cpm * 100);
    novo.cpc = Math.round(s.sugerido.cpc * 100);
    novo.cpmFiltrado = Math.round(s.sugerido.cpmFiltrado * 100);
    novo.cpcFiltrado = Math.round(s.sugerido.cpcFiltrado * 100);
    db.prepare("INSERT INTO parametros (chave, valor, updated_at) VALUES ('turbinar', ?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor, updated_at = excluded.updated_at").run(JSON.stringify(novo), now());
    const c = config();
    c.historico = [{ em: t, de: s.atual, para: s.sugerido, auto, faixa: s.faixa.nome }, ...(c.historico || [])].slice(0, 24);
    if (auto) c.ultimaAuto = t;
    salvarConfig(c);
    return { antes: s.atual, agora: s.sugerido };
  };

  // Automático: uma vez por mês (horário de Brasília). Se o preço sugerido for o mesmo, só marca o mês.
  const automatico = (t = now()) => {
    const c = config();
    if (!c.auto) return null;
    const mesAgora = diaBR(t).slice(0, 7);
    if (c.ultimaAuto && diaBR(c.ultimaAuto).slice(0, 7) === mesAgora) return null;
    const s = sugerir(t);
    if (['cpm', 'cpc', 'cpmFiltrado', 'cpcFiltrado'].every((k) => s.atual[k] === s.sugerido[k])) {
      salvarConfig({ ...c, ultimaAuto: t });
      return null;
    }
    return aplicar(t, { auto: true });
  };

  const ajustar = ({ auto, teto }) => {
    const c = config();
    if (typeof auto === 'boolean') c.auto = auto;
    if (teto != null) {
      const v = Math.round(Number(teto) * 100);
      if (!(v >= MODELO.piso && v <= 10000)) throw Object.assign(new Error('O teto vai de R$ 8 a R$ 100 por mil.'), { status: 400 });
      c.teto = v;
    }
    salvarConfig(c);
    return painel();
  };

  return { marcar, painel, sugerir, aplicar, automatico, ajustar };
}

export default function crescimentoRoutes(r, { crescimento }) {
  r.get('/admin/crescimento', () => crescimento.painel(), { auth: 'admin' });
  // POST: o analista (só leitura) não chega aqui.
  r.post('/admin/crescimento/aplicar-preco', () => crescimento.aplicar(), { auth: 'admin' });
  r.put('/admin/crescimento/config', ({ body }) => {
    try {
      return crescimento.ajustar({ auto: body.auto, teto: body.teto });
    } catch (e) {
      if (e.status) fail(e.status, e.message);
      throw e;
    }
  }, { auth: 'admin' });
}
