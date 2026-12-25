import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { comprasTravadas } from './compras';
// Compras de verdade pelo servidor do Realyz (api.realyz.com.br).
//
// - Lojas e produtos cadastrados no servidor aparecem no Shop e no Food junto com os de demonstração
//   (id começando com "srv_").
// - Conta ligada ao servidor: a carteira mostrada é a do servidor (depósitos vão para lá).
// - Finalizar compra: os itens de lojas do servidor são pagos lá, com a taxa de proteção Realyz
//   de R$ 0,99 por compra cobrada pelo servidor. Os itens de demonstração seguem no celular.
// Sem servidor configurado, nada disso roda.
import { serverOn, api, API_URL, respostaGuardada } from './api';
import { getDevicePoint } from './geo';

export const SRV = 'srv_';
export const isServerId = (id) => typeof id === 'string' && id.startsWith(SRV);
export const conectado = (state) => serverOn() && !!(state.user && state.user.serverId);

const FOOD_CLASSES = ['pizzaria', 'lanches', 'japonesa', 'pratos', 'padaria', 'doces', 'bar', 'bebidas', 'mercado'];
const fullUrl = (u) => (u && u.startsWith('/') ? API_URL + u : u || null);
const STATUS = { Recebido: 'Pagamento protegido', Preparando: 'Preparando', 'A caminho': 'A caminho', Entregue: 'Entregue', Cancelado: 'Cancelado' };

// Produto do servidor no formato do app.
export function productFromServer(p) {
  const food = !!p.classe;
  return {
    id: SRV + p.id,
    serverId: p.id,
    storeId: SRV + p.companyId,
    name: p.name,
    description: p.description || '',
    desc: p.description || '',
    // Setor e subgrupo da Loja (Eletrônicos › Celulares…): é o que põe o produto na página certa.
    sector: p.setor || undefined,
    group: p.grupo || undefined,
    createdAt: p.createdAt || undefined,
    price: p.price,
    // Promoção da semana valendo agora: o servidor já manda o preço da promoção; o normal vem à parte.
    precoNormal: p.precoNormal || undefined,
    promo: p.promo || undefined,
    stock: p.stock,
    minStock: 0,
    photo: fullUrl(p.photo),
    photos: p.photo ? [fullUrl(p.photo)] : undefined, // a vitrine e o carrinho mostram a primeira foto
    emoji: food ? '🍽️' : '📦',
    tint: '#EEF2F5',
    featured: !!p.sponsored,
    sponsored: !!p.sponsored,
    category: p.category,
    classe: p.classe || undefined,
    subclasse: p.subclasse || undefined,
    secao: p.secao || undefined,
    modos: p.modos || undefined,
    maioridade: !!p.maioridade,
    food,
  };
}

function storesFrom(list) {
  const map = new Map();
  for (const p of list) {
    const id = SRV + p.companyId;
    const cur = map.get(id) || { id, serverId: p.companyId, name: p.company || 'Loja', city: '', rating: 0, recommended: false, sponsored: false, shipsBrazil: false, cover: null, logo: '🏪', foodVotes: 0, shopVotes: 0, market: false };
    if (p.classe && FOOD_CLASSES.includes(p.classe)) cur.foodVotes++;
    else cur.shopVotes++;
    if (p.classe === 'mercado' || p.secao) cur.market = true;
    if (p.sponsored) cur.sponsored = true;
    if (p.descontoPrestador) cur.descontoPrestador = p.descontoPrestador;
    if (!cur.cover && p.photo) cur.cover = fullUrl(p.photo);
    map.set(id, cur);
  }
  return [...map.values()].map(({ foodVotes, shopVotes, market, ...s }) => ({
    ...s,
    // A categoria decide se a loja aparece no Food ou no Shop.
    category: market ? 'Mercado' : foodVotes > shopVotes ? 'Alimentação' : 'Vários',
    logo: market ? '🛒' : foodVotes > shopVotes ? '🍽️' : '🏪',
  }));
}

// Primeira vez: mostra na hora o catálogo guardado no aparelho e depois troca pelo novo.
let catalogoMostrado = false;
export async function carregarCatalogo(dispatch) {
  if (!serverOn()) return;
  if (!catalogoMostrado) {
    catalogoMostrado = true;
    const g = await respostaGuardada('/products').catch(() => null);
    if (Array.isArray(g) && g.length) dispatch({ type: 'SERVER_CATALOG', products: g.map(productFromServer), stores: storesFrom(g) });
  }
  const list = await api('GET', '/products');
  // Carrinho com produto que não está entre os primeiros do catálogo: confere preço e se ainda está à venda.
  const fora = noCarrinho.filter((id) => !list.some((p) => p.id === id));
  const extras = fora.length ? await api('GET', '/products?ids=' + fora.join(',')).catch(() => null) : [];
  const tudo = [...list, ...(extras || [])];
  // conferidos: os que o servidor respondeu agora (se algum não veio, saiu da venda e sai do carrinho).
  dispatch({ type: 'SERVER_CATALOG', products: tudo.map(productFromServer), stores: storesFrom(tudo), conferidos: extras ? fora.map((id) => SRV + id) : [] });
}

// Produtos de lojas reais que estão no carrinho agora (o ServerSync mantém em dia).
let noCarrinho = [];
export const lembrarCarrinho = (cart) => (noCarrinho = (cart || []).map((c) => c.productId).filter(isServerId).map((id) => id.slice(SRV.length)));

// Lista da Loja direto do servidor, de 30 em 30 ("Ver mais"), por setor, subgrupo, busca e ordem.
// Funciona com catálogo de qualquer tamanho. Devolve { itens, mais, carregando, erro, verMais }.
const POR_VEZ = 30;
export function useLojaServidor({ setor, grupo, q, ordem, ativo = true }, dispatch) {
  const [st, setSt] = useState({ itens: [], mais: false, carregando: false, erro: false });
  const vez = useRef(0); // resposta antiga (a pessoa já trocou a busca) é descartada
  const termo = String(q || '').trim();
  const ligado = ativo && serverOn();
  const buscar = async (pular) => {
    const n = ++vez.current;
    setSt((s) => ({ ...s, ...(pular ? null : { itens: [] }), carregando: true, erro: false }));
    try {
      const p = new URLSearchParams({ tipo: 'shop', limite: String(POR_VEZ + 1), pular: String(pular) });
      if (setor) p.set('setor', setor);
      if (grupo && grupo !== 'todos') p.set('grupo', grupo);
      if (termo) p.set('q', termo);
      if (ordem) p.set('ordem', ordem);
      const l = await api('GET', '/products?' + p.toString());
      if (n !== vez.current) return;
      // Servidor ainda na versão antiga não conhece "setor": só aceita o que é mesmo deste setor.
      const pagina = l.slice(0, POR_VEZ).filter((x) => !x.classe && !x.secao && (!setor || x.setor === setor));
      const itens = pagina.map(productFromServer);
      dispatch({ type: 'SERVER_CATALOG_MORE', products: itens, stores: storesFrom(pagina) });
      setSt((s) => ({ itens: pular ? [...s.itens, ...itens.filter((x) => !s.itens.some((y) => y.id === x.id))] : itens, mais: l.length === POR_VEZ + 1, carregando: false, erro: false, prox: pular + POR_VEZ }));
    } catch (e) {
      if (n === vez.current) setSt((s) => ({ ...s, carregando: false, erro: true }));
    }
  };
  useEffect(() => {
    if (!ligado) return undefined;
    const t = setTimeout(() => buscar(0), termo ? 350 : 0); // espera a pessoa parar de digitar
    return () => {
      clearTimeout(t);
      vez.current++;
    };
  }, [ligado, setor, grupo, termo, ordem]);
  return { ...st, verMais: () => !st.carregando && buscar(st.erro && !st.itens.length ? 0 : st.prox || 0) };
}

// Desconto do prestador nas lojas parceiras (nota de serviço): quanto ainda pode usar no mês.
export async function carregarDescontoPrestador(dispatch) {
  if (!serverOn()) return;
  const info = await api('GET', '/me/desconto-prestador').catch(() => null);
  if (info) dispatch({ type: 'DESCONTO_PRESTADOR_SRV', info });
}

export async function carregarCarteira(dispatch) {
  const w = await api('GET', '/wallet');
  dispatch({ type: 'SERVER_WALLET', balance: w.balance, giftCredits: w.giftCredits, liveCredits: w.liveCredits });
  // Extrato de verdade (saldo): o mesmo formato do extrato do app.
  api('GET', '/wallet/statement?bucket=saldo')
    .then((rows) =>
      dispatch({
        type: 'SERVER_WALLET_TX',
        tx: (rows || []).map((x) => ({
          id: 'srv_' + x.id,
          ts: x.at,
          kind: x.cat === 'Depósito' ? 'deposito' : x.cat === 'Saque' ? 'saque' : x.amount > 0 ? 'recebido' : 'gasto',
          cat: x.cat || (x.amount > 0 ? 'Entrada' : 'Pagamento'),
          desc: x.description || '',
          amount: Math.abs(x.amount),
        })),
      })
    )
    .catch(() => {});
  return w;
}

// Conta real: carrega a carteira do servidor ao abrir o app e quando ele volta para a tela.
export function useCarteiraReal(state, dispatch) {
  const on = conectado(state);
  useEffect(() => {
    if (!on) return undefined;
    const go = () => carregarCarteira(dispatch).catch(() => {});
    go();
    const sub = AppState.addEventListener('change', (st) => st === 'active' && go());
    return () => sub && sub.remove && sub.remove();
  }, [on]);
}

const orderFromServer = (o) => ({
  id: SRV + o.id,
  serverId: o.id,
  at: o.createdAt || Date.now(),
  items: (o.items || []).map((i) => ({ name: i.name, qty: i.qty, price: i.price })),
  total: +(o.total + (o.protection || 0) + (typeof o.frete === 'number' ? o.frete : (o.frete && o.frete.valor) || 0)).toFixed(2),
  protectionFee: o.protection || undefined,
  // Frete nacional (transportadora): nome, valor, prazo e rastreio quando tiver.
  frete: o.frete && typeof o.frete === 'object' ? o.frete : typeof o.frete === 'number' && o.frete > 0 ? { valor: o.frete, nome: o.freteNome || null } : undefined,
  status: STATUS[o.status] || o.status,
  store: o.company,
  food: false,
  nfe: null,
});

export async function carregarPedidos(dispatch) {
  const list = await api('GET', '/orders');
  dispatch({ type: 'SERVER_ORDERS_SYNC', orders: list.map(orderFromServer) });
}

// Cliente cancela antes do preparo: volta o valor menos as taxas (o servidor decide e devolve).
export async function cancelarPedido(order, dispatch) {
  const r = await api('POST', `/orders/${order.serverId}/cancelar`, {});
  await carregarPedidos(dispatch);
  await carregarCarteira(dispatch);
  return r;
}

// Rastreio do envio por transportadora: o servidor confere no Melhor Envio e a lista é recarregada.
export async function atualizarRastreio(order, dispatch) {
  await api('POST', `/orders/${order.serverId}/rastreio`, {});
  await carregarPedidos(dispatch);
}

// Aviso em tempo real "order" (a loja mudou o status): atualiza a lista.
export const statusDoAviso = (e) => ({ serverId: e.id, status: STATUS[e.status] || e.status });

// Itens do carrinho que são de lojas do servidor.
export const linhasDoServidor = (state) => state.cart.filter((c) => isServerId(c.productId));

// Total que o servidor vai cobrar: produtos + R$ 0,99 de proteção (uma vez por compra).
export const PROTECAO_SERVIDOR = 0.99;
export function totalServidor(state, frete = 0) {
  const lines = linhasDoServidor(state);
  if (!lines.length) return 0;
  const sum = lines.reduce((s, c) => {
    const p = state.products.find((x) => x.id === c.productId);
    return s + (p ? p.price * c.qty : 0);
  }, 0);
  return +(sum + PROTECAO_SERVIDOR + (frete || 0)).toFixed(2);
}

// Finaliza o carrinho: primeiro o que é do servidor (dinheiro de verdade), depois o de demonstração.
// Devolve { ok, message }. Não lança erro.
export async function finalizarCompra(state, dispatch, { address, cep, frete, endereco } = {}) {
  // Compras temporariamente bloqueadas: nada é cobrado e o carrinho fica guardado.
  if (comprasTravadas(state)) {
    return { ok: false, message: state.comprasAviso || 'Compras e pagamentos estão temporariamente bloqueados no Realyz. Seu carrinho fica guardado.' };
  }
  if (!conectado(state) && linhasDoServidor(state).length) {
    return { ok: false, message: 'Para comprar nas lojas do Realyz, entre com a sua conta (cadastro com senha e biometria).' };
  }
  const srvLines = conectado(state) ? linhasDoServidor(state) : [];
  const hasLocal = state.cart.some((c) => !isServerId(c.productId));
  if (srvLines.length) {
    try {
      // Ponto de entrega no mapa: a central de entregas usa para achar o entregador e a rota.
      const ponto = await getDevicePoint().catch(() => null);
      const r = await api('POST', '/orders', {
        items: srvLines.map((c) => ({ productId: c.productId.slice(SRV.length), qty: c.qty })),
        address: address || undefined,
        // Frete nacional escolhido por loja ({ id da loja no servidor: id do serviço }); o preço é do servidor.
        ...(frete && Object.keys(frete).length ? { cep, frete, endereco } : {}),
        // Indicação: quem divulgou o produto para este cliente (ganha 2% quando o pedido for entregue).
        ...(state.indicacao && state.indicacao.ref ? { ref: state.indicacao.ref } : {}),
        ...(ponto ? { destLat: ponto.lat, destLng: ponto.lon } : {}),
      });
      // A primeira tele grátis já foi usada (ou não): pergunta de novo ao servidor.
      api('GET', '/food/tele-gratis').then((st) => dispatch({ type: 'TELE_GRATIS_SERVER', status: st })).catch(() => {});
      dispatch({ type: 'SERVER_ORDERS_PLACED', productIds: srvLines.map((c) => c.productId), orders: r.orders.map((o) => orderFromServer({ ...o, items: itemsOf(state, srvLines, o.company) })) });
      carregarCarteira(dispatch).catch(() => {});
      carregarDescontoPrestador(dispatch).catch(() => {});
      carregarCatalogo(dispatch).catch(() => {}); // estoque novo
    } catch (e) {
      return { ok: false, message: e.message || 'Não foi possível finalizar a compra. Tente de novo.' };
    }
  }
  if (hasLocal) dispatch({ type: 'CHECKOUT' });
  return { ok: true };
}

function itemsOf(state, lines, company) {
  return lines
    .map((c) => ({ c, p: state.products.find((x) => x.id === c.productId) }))
    .filter(({ p }) => p && state.stores.find((s) => s.id === p.storeId && s.name === company))
    .map(({ c, p }) => ({ name: p.name, qty: c.qty, price: p.price }));
}

// Depósito na carteira: com a conta ligada, vai para o servidor.
// Devolve true se foi pelo servidor (o app não soma de novo no celular).
export async function depositar(state, dispatch, amount, method) {
  if (!conectado(state)) return false;
  const m = /cart/i.test(method || '') ? 'cartao' : /bolet/i.test(method || '') ? 'boleto' : 'pix';
  const r = await api('POST', '/wallet/deposit', { amount, method: m });
  if (r.wallet) dispatch({ type: 'SERVER_WALLET', balance: r.wallet.balance, giftCredits: r.wallet.giftCredits });
  if (r.status === 'pendente') throw Object.assign(new Error('Depósito registrado. O saldo entra assim que o pagamento for confirmado.'), { pendente: true });
  return true;
}

// Empresa cadastrando produto: com a conta ligada, o produto vai para o servidor e aparece para todos.
export async function publicarProduto(state, product) {
  if (!conectado(state)) return null;
  return api('POST', '/products', {
    name: product.name,
    description: product.description || product.detail || '',
    category: product.category || 'Vários',
    price: Number(product.price) || 0,
    stock: Number(product.stock) || 0,
    photo: product.photo && String(product.photo).startsWith(API_URL) ? product.photo.slice(API_URL.length) : undefined,
    classe: product.classe || undefined,
    subclasse: product.subclasse || undefined,
    setor: product.sector || undefined,
    grupo: product.group || undefined,
    // Embalagem para o frete nacional (opcional).
    pesoG: product.pesoG || undefined,
    altCm: product.altCm || undefined,
    largCm: product.largCm || undefined,
    compCm: product.compCm || undefined,
  });
}

// Quanto sai da carteira ao finalizar: conta ligada paga só o que é do servidor.
export const aPagar = (state, totalLocal, frete = 0) => (conectado(state) ? totalServidor(state, frete) : totalLocal);

// Frete nacional: quanto custa e quanto demora para chegar no CEP (uma lista de opções por loja).
// Devolve { ligado, cep, lojas: [{ companyId, company, opcoes: [{ id, nome, preco, prazoDias }], estimado, motivo }] }.
// Frete de um produto só, na tela do produto (antes de pôr no carrinho).
export async function cotarFreteProduto(productId, qty, cep) {
  if (!isServerId(productId)) return { ligado: false, lojas: [] };
  return api('POST', '/frete/cotar', { cep, items: [{ productId: productId.slice(SRV.length), qty: Math.max(1, qty || 1) }] });
}

// Último CEP usado (tela do produto e carrinho usam o mesmo, para a pessoa digitar uma vez só).
let cepGuardado = '';
const CHAVE_CEP = 'realyz_cep_frete';
try {
  require('@react-native-async-storage/async-storage').default.getItem(CHAVE_CEP).then((v) => { if (v && !cepGuardado) cepGuardado = v; }).catch(() => {});
} catch (e) {}
export const ultimoCep = () => cepGuardado;
// Transportadora escolhida na tela do produto (por loja): o carrinho já vem com ela marcada.
const preferidas = {};
export const preferirFrete = (companyId, nomeOpcao) => companyId && nomeOpcao && (preferidas[companyId] = nomeOpcao);
export const fretePreferido = (companyId) => preferidas[companyId] || null;
export function guardarCep(d) {
  if (!/^\d{8}$/.test(String(d || ''))) return;
  cepGuardado = d;
  try {
    require('@react-native-async-storage/async-storage').default.setItem(CHAVE_CEP, d).catch(() => {});
  } catch (e) {}
}

export async function cotarFrete(state, cep) {
  const linhas = linhasDoServidor(state);
  if (!conectado(state) || !linhas.length) return { ligado: false, lojas: [] };
  return api('POST', '/frete/cotar', { cep, items: linhas.map((c) => ({ productId: c.productId.slice(SRV.length), qty: c.qty })) });
}
