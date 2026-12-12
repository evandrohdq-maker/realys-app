// Eventos e ingressos de verdade pelo servidor do Realyz.
// - Eventos publicados por empresas aparecem em Eventos, junto com os de demonstração.
// - Comprar ingresso: o valor sai da carteira do servidor; cada ingresso tem um código (QR na portaria).
// - Empresa: publica eventos, vê as vendas e confere os ingressos na entrada (ServerEventsPanel).
import { api, API_URL, respostaGuardada } from './api';
import { brl } from './theme';
import { SRV, conectado, carregarCarteira } from './serverShop';

export const eventFromServer = (e) => ({
  id: SRV + e.id,
  serverId: e.id,
  group: 'festa-promo',
  title: e.title,
  detail: e.detail || e.place,
  when: e.when,
  price: e.price ? brl(e.price) : 'Grátis',
  priceValue: e.price,
  deal: e.left <= 20 && e.left > 0 ? `Últimos ${e.left}` : 'Realyz',
  cta: e.status === 'esgotado' ? 'Esgotado' : 'Comprar ingresso',
  place: [e.place, e.city].filter(Boolean).join(', '),
  who: e.company,
  photo: e.cover ? (e.cover.startsWith('/') ? API_URL + e.cover : e.cover) : null,
  left: e.left,
  status: e.status,
  real: true,
});

// Festa que veio da Sympla (a casa ligou a conta dela no painel): vitrine, o ingresso é comprado lá.
const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const quando = (ms) => {
  const d = new Date(ms);
  const p = (n) => String(n).padStart(2, '0');
  return `${DIAS[d.getDay()]} ${p(d.getDate())}/${p(d.getMonth() + 1)} · ${p(d.getHours())}h${d.getMinutes() ? p(d.getMinutes()) : ''}`;
};
export const eventFromSympla = (e) => ({
  id: e.id,
  sympla: e.url,
  group: 'festa-promo',
  title: e.titulo,
  detail: e.detalhe || e.local,
  when: quando(e.inicio),
  startsAt: e.inicio,
  price: 'Na Sympla',
  deal: 'Sympla',
  cta: 'Ingresso na Sympla',
  place: [e.local, e.cidade && e.uf ? `${e.cidade} - ${e.uf}` : e.cidade].filter(Boolean).join(', '),
  who: e.empresa,
  photo: e.capa || null,
  real: true,
});

let eventosMostrados = false;
let ultimosReais = [];
let ultimosSympla = [];
const juntar = (dispatch) => dispatch({ type: 'SERVER_EVENTS', events: [...ultimosReais, ...ultimosSympla] });
export async function carregarEventos(dispatch) {
  if (!eventosMostrados) {
    eventosMostrados = true;
    const g = await respostaGuardada('/events').catch(() => null);
    if (Array.isArray(g) && g.length) (ultimosReais = g.map(eventFromServer)), juntar(dispatch);
  }
  // As festas da Sympla vêm à parte: se o servidor ainda não tiver essa parte, não atrapalha.
  api('GET', '/events/sympla')
    .then((l) => Array.isArray(l) && ((ultimosSympla = l.map(eventFromSympla)), juntar(dispatch)))
    .catch(() => {});
  const list = await api('GET', '/events');
  ultimosReais = list.map(eventFromServer);
  juntar(dispatch);
}

// Comprar ingressos de um evento do servidor. Devolve { ok, message, codes }.
export async function comprarIngresso(state, dispatch, e, qty = 1) {
  if (!conectado(state)) return { ok: false, message: 'Para comprar ingressos de verdade, entre com a sua conta (cadastro com senha e biometria).' };
  try {
    const r = await api('POST', `/events/${e.serverId}/tickets`, { qty });
    for (const code of r.codes) {
      dispatch({ type: 'BUY_TICKET', ticket: { id: SRV + code, code, eventId: e.id, title: e.title, name: e.who, price: 0, paid: e.priceValue, real: true } });
    }
    carregarCarteira(dispatch).catch(() => {});
    carregarEventos(dispatch).catch(() => {});
    return { ok: true, codes: r.codes };
  } catch (err) {
    return { ok: false, message: err.message };
  }
}
