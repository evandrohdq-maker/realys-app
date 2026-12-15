// Promoções da semana das lojas e mercados.
//
// A loja monta a programação dela uma vez (ex.: segunda das carnes, "Terça do Sol" no hortifrúti,
// quinta do happy hour das 18h às 21h) e ela se repete toda semana sozinha:
// - no dia e no horário, o preço da promoção entra na vitrine, na busca e no carrinho (o servidor cobra
//   o preço da promoção; o celular não decide preço);
// - passou o horário, a vitrine volta ao preço normal sem a loja mexer em nada;
// - no dia, os seguidores da loja recebem um aviso (uma vez por dia por loja, a partir das 8h);
// - as promoções do dia aparecem no setor de Promoções do Shop e do Food.
// Cada promoção pode ter preço especial por produto e/ou um desconto em % numa parte da loja
// (a loja toda, uma seção do mercado ou uma classe do cardápio). Vale sempre o menor preço.

export const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const TZ = 'America/Sao_Paulo';
const AVISO_A_PARTIR = '08:00';
const AVISO_ATE = '21:00';

// Dia da semana, data e hora em Passo Fundo (horário de Brasília), seja qual for o fuso do servidor.
const fmt = new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const SEMANA = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
export function agora(t = Date.now()) {
  const p = Object.fromEntries(fmt.formatToParts(new Date(t)).map((x) => [x.type, x.value]));
  return { dia: SEMANA[p.weekday], data: `${p.year}-${p.month}-${p.day}`, hora: `${p.hour}:${p.minute}` };
}

export const horaValida = (h) => typeof h === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(h);
const dentro = (hora, inicio, fim) => (inicio <= fim ? hora >= inicio && hora <= fim : hora >= inicio || hora <= fim);
const itensDe = (t) => {
  try {
    const v = JSON.parse(t || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};

// alvo: 'loja' (todos os produtos), 'secao:<seção do mercado>' ou 'classe:<classe do cardápio>'.
export const alvoPega = (alvo, p) => {
  if (!alvo) return false;
  if (alvo === 'loja') return true;
  const [tipo, valor] = alvo.split(':');
  if (tipo === 'secao') return p.secao === valor;
  if (tipo === 'classe') return p.classe === valor;
  return false;
};

export function makePromocoes(db, { hub } = {}) {
  // As promoções ativas do dia ficam guardadas por 1 minuto (a vitrine consulta muito).
  let cache = null;
  const doDia = (t) => {
    const a = agora(t);
    const chave = `${a.data} ${a.hora}`;
    if (!cache || cache.chave !== chave) {
      const porLoja = new Map();
      for (const row of db.prepare('SELECT * FROM promocoes_semanais WHERE ativa = 1 AND dia = ?').all(a.dia)) {
        const pr = { ...row, itens: itensDe(row.itens) };
        if (!porLoja.has(row.company_id)) porLoja.set(row.company_id, []);
        porLoja.get(row.company_id).push(pr);
      }
      cache = { chave, a, porLoja };
    }
    return cache;
  };
  const limpar = () => {
    cache = null;
  };

  // Preço do produto agora: { cents, promo } (promo = null quando não tem promoção valendo).
  const precoAgora = (p, t) => {
    const { a, porLoja } = doDia(t);
    let melhor = { cents: p.price, promo: null };
    for (const pr of porLoja.get(p.company_id) || []) {
      if (!dentro(a.hora, pr.inicio, pr.fim)) continue;
      const it = pr.itens.find((x) => x.productId === p.id);
      let c = null;
      if (it) c = it.precoCents;
      else if (pr.desconto_pct && alvoPega(pr.alvo, p)) c = Math.round((p.price * (100 - pr.desconto_pct)) / 100);
      if (c && c > 0 && c < melhor.cents) melhor = { cents: c, promo: { id: pr.id, nome: pr.nome, ate: pr.fim, pct: Math.round(((p.price - c) / p.price) * 100) } };
    }
    return melhor;
  };

  // Linha do produto com o preço da promoção no lugar (price) e o preço normal guardado (preco_normal).
  const aplicar = (p, t) => {
    if (!p) return p;
    const m = precoAgora(p, t);
    if (!m.promo) return p;
    return { ...p, price: m.cents, preco_normal: p.price, promo: m.promo };
  };

  // Promoções de hoje de todas as lojas (as que já estão valendo e as que ainda vão começar hoje).
  const hoje = (t) => {
    const { a, porLoja } = doDia(t);
    const out = [];
    for (const lista of porLoja.values()) {
      for (const pr of lista) {
        const passou = pr.inicio <= pr.fim && a.hora > pr.fim;
        if (passou) continue;
        out.push({ ...pr, valendo: dentro(a.hora, pr.inicio, pr.fim) });
      }
    }
    return out.sort((x, y) => (y.valendo - x.valendo) || x.inicio.localeCompare(y.inicio));
  };

  // Aviso do dia para quem segue a loja: uma vez por dia por loja, das 8h às 21h, quando a primeira
  // promoção do dia já começou (ou começa até o fim do período de avisos).
  const avisar = (t) => {
    if (!hub) return 0;
    const { a, porLoja } = doDia(t);
    if (a.hora < AVISO_A_PARTIR || a.hora > AVISO_ATE) return 0;
    let enviados = 0;
    for (const [companyId, lista] of porLoja) {
      const pendentes = lista.filter((pr) => pr.aviso_em !== a.data && (pr.inicio <= a.hora || pr.inicio <= AVISO_A_PARTIR) && !(pr.inicio <= pr.fim && a.hora > pr.fim));
      if (!pendentes.length) continue;
      const c = db.prepare('SELECT id, name, owner_id FROM companies WHERE id = ?').get(companyId);
      if (!c) continue;
      // Marca todas as do dia da loja como avisadas (um aviso só por loja por dia).
      db.prepare('UPDATE promocoes_semanais SET aviso_em = ? WHERE company_id = ? AND dia = ? AND ativa = 1').run(a.data, companyId, a.dia);
      limpar();
      const nomes = [...new Set(lista.map((pr) => pr.nome))];
      const quem = db.prepare('SELECT follower_id FROM follows WHERE target_id = ?').all(c.owner_id).map((x) => x.follower_id);
      for (const u of quem) {
        hub.send(u, 'promo-dia', { companyId: c.id, loja: c.name, nomes, hoje: DIAS[a.dia] });
        enviados++;
      }
    }
    return enviados;
  };

  return { agora, precoAgora, aplicar, hoje, avisar, limpar, itensDe };
}
