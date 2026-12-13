// Ferramentas do CRM (no estilo das ferramentas de empresa dos apps de mensagem, mas dentro do Realyz):
// desempenho dos últimos 7 dias, catálogo com coleções, transmissões para clientes, listas de clientes,
// mensagens automáticas (saudação, ausência e respostas rápidas), cobranças e o guia do negócio.
// Fica salvo no celular; com o servidor, as conversas e os envios já passam pelo servidor (crmSend).
import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { crmSend, setCrmAutoReply } from './crm';

const KEY = 'realys.crm.tools.v1';
const DAY = 86400000;

const BASE = {
  catalog: { hidden: [], collections: [], services: [], shares: 0 },
  lists: [], // { id, name, color, leads: [] }
  auto: {
    greeting: { on: false, text: 'Olá! Obrigado por chamar. Já vamos te atender por aqui no Realyz.' },
    away: { on: false, text: 'Oi! Estamos fora do horário agora. Respondemos assim que abrirmos.' },
    quick: [], // respostas rápidas: { id, short, text }
  },
  hours: { from: '08:00', to: '18:00', days: [1, 2, 3, 4, 5, 6] },
  guide: { category: '', address: '', about: '', site: '' },
  broadcasts: [], // { id, title, text, to, sent, at }
  charges: [], // { id, leadId, client, desc, value, at, paid, paidAt, board }
  optOut: [], // leads que pediram para não receber transmissões
};

let data = BASE;
let loaded = false;
const subs = new Set();
const emit = () => subs.forEach((fn) => fn());
const save = () => AsyncStorage.setItem(KEY, JSON.stringify(data)).catch(() => {});
const set = (fn) => {
  data = fn(data);
  save();
  emit();
};
const id = (p) => p + Date.now() + Math.round(Math.random() * 999);

function load() {
  if (loaded) return;
  loaded = true;
  AsyncStorage.getItem(KEY)
    .then((raw) => {
      if (!raw) return;
      const s = JSON.parse(raw);
      data = { ...BASE, ...s, catalog: { ...BASE.catalog, ...(s.catalog || {}) }, auto: { ...BASE.auto, ...(s.auto || {}) }, hours: { ...BASE.hours, ...(s.hours || {}) }, guide: { ...BASE.guide, ...(s.guide || {}) } };
      emit();
    })
    .catch(() => {});
}

export function useCrmTools() {
  const [, tick] = useState(0);
  useEffect(() => {
    const fn = () => tick((n) => n + 1);
    subs.add(fn);
    load();
    return () => subs.delete(fn);
  }, []);
  return data;
}
export const crmTools = () => data;

// ---------- Horário de atendimento ----------
const mins = (hhmm) => {
  const [h, m] = String(hhmm || '0:0').split(':').map((n) => parseInt(n, 10) || 0);
  return h * 60 + m;
};
export function isOpenNow(at = Date.now(), hours = data.hours) {
  const d = new Date(at);
  if (!(hours.days || []).includes(d.getDay())) return false;
  const m = d.getHours() * 60 + d.getMinutes();
  return m >= mins(hours.from) && m < mins(hours.to);
}
export const setHours = (h) => set((s) => ({ ...s, hours: { ...s.hours, ...h } }));
export const setGuide = (g) => set((s) => ({ ...s, guide: { ...s.guide, ...g } }));

// ---------- Mensagens automáticas ----------
export const setAuto = (key, v) => set((s) => ({ ...s, auto: { ...s.auto, [key]: { ...s.auto[key], ...v } } }));
export const addQuick = (short, text) => set((s) => ({ ...s, auto: { ...s.auto, quick: [...s.auto.quick, { id: id('q'), short: short.trim().slice(0, 24), text: text.trim() }] } }));
export const removeQuick = (qid) => set((s) => ({ ...s, auto: { ...s.auto, quick: s.auto.quick.filter((q) => q.id !== qid) } }));

// Cliente novo chamou: fora do horário vai a mensagem de ausência; dentro, a saudação.
// Uma resposta automática só, sem repetir (nada de robô em looping).
setCrmAutoReply((lead) => {
  const a = data.auto;
  const fora = !isOpenNow();
  const m = fora && a.away.on ? a.away.text : a.greeting.on ? a.greeting.text : null;
  return m && m.trim() ? m.trim() : null;
});

// ---------- Catálogo ----------
export const catalogToggle = (pid) => set((s) => {
  const h = s.catalog.hidden.includes(pid) ? s.catalog.hidden.filter((x) => x !== pid) : [...s.catalog.hidden, pid];
  return { ...s, catalog: { ...s.catalog, hidden: h } };
});
export const collectionAdd = (name) => set((s) => ({ ...s, catalog: { ...s.catalog, collections: [...s.catalog.collections, { id: id('c'), name: name.trim().slice(0, 40), items: [] }] } }));
export const collectionRemove = (cid) => set((s) => ({ ...s, catalog: { ...s.catalog, collections: s.catalog.collections.filter((c) => c.id !== cid) } }));
export const collectionToggleItem = (cid, pid) => set((s) => ({
  ...s,
  catalog: { ...s.catalog, collections: s.catalog.collections.map((c) => (c.id !== cid ? c : { ...c, items: c.items.includes(pid) ? c.items.filter((x) => x !== pid) : [...c.items, pid] })) },
}));
// Serviços do catálogo (prestador, aulas, online): nome, preço e descrição curta.
export const serviceAdd = ({ name, price, desc, unit }) => set((s) => ({ ...s, catalog: { ...s.catalog, services: [...s.catalog.services, { id: id('s'), name: name.trim().slice(0, 60), price: price || 0, desc: (desc || '').trim().slice(0, 140), unit: unit || 'serviço' }] } }));
export const serviceRemove = (sid) => set((s) => ({ ...s, catalog: { ...s.catalog, services: s.catalog.services.filter((x) => x.id !== sid) } }));
export const catalogShared = () => set((s) => ({ ...s, catalog: { ...s.catalog, shares: (s.catalog.shares || 0) + 1 } }));

// ---------- Listas de clientes ----------
export const LIST_COLORS = ['#A8843A', '#1E9E63', '#7B6CF6', '#D9534F', '#1B2D52', '#E08A2E'];
export const listAdd = (name) => set((s) => ({ ...s, lists: [...s.lists, { id: id('li'), name: name.trim().slice(0, 30), color: LIST_COLORS[s.lists.length % LIST_COLORS.length], leads: [] }] }));
export const listRemove = (lid) => set((s) => ({ ...s, lists: s.lists.filter((l) => l.id !== lid) }));
export const listToggleLead = (lid, leadId) => set((s) => ({
  ...s,
  lists: s.lists.map((l) => (l.id !== lid ? l : { ...l, leads: l.leads.includes(leadId) ? l.leads.filter((x) => x !== leadId) : [...l.leads, leadId] })),
}));
export const listsOf = (leadId) => data.lists.filter((l) => l.leads.includes(leadId));
export const toggleOptOut = (leadId) => set((s) => ({ ...s, optOut: s.optOut.includes(leadId) ? s.optOut.filter((x) => x !== leadId) : [...s.optOut, leadId] }));

// ---------- Transmissões ----------
// Só para quem já conversou com a empresa (cliente que nunca chamou não recebe: nada de spam),
// no máximo 100 por envio e respeitando quem pediu para sair.
export const BROADCAST_MAX = 100;
export function broadcastTargets(leads, { audience = 'todos', listId = null } = {}) {
  let to = leads.filter((l) => (l.messages || []).some((m) => m.from === 'them') && !data.optOut.includes(l.id));
  if (audience === 'abertos') to = to.filter((l) => l.stage !== 'fechado' && l.stage !== 'perdido');
  if (audience === 'compraram') to = to.filter((l) => l.stage === 'fechado');
  if (audience === 'naoFecharam') to = to.filter((l) => l.stage === 'perdido');
  if (audience === 'lista' && listId) {
    const li = data.lists.find((x) => x.id === listId);
    to = to.filter((l) => li && li.leads.includes(l.id));
  }
  return to.slice(0, BROADCAST_MAX);
}
export function broadcastSend({ title, text, targets }) {
  const msgText = `${text.trim()}\n\nNão quer mais receber? Responda "sair".`;
  targets.forEach((l) => crmSend(l.id, msgText));
  set((s) => ({ ...s, broadcasts: [{ id: id('b'), title: title.trim() || 'Transmissão', text: text.trim(), to: targets.length, at: Date.now() }, ...s.broadcasts].slice(0, 50) }));
  return targets.length;
}

// ---------- Cobranças ----------
export function chargeAdd({ lead, desc, value }) {
  const c = { id: id('ch'), leadId: lead.id, client: lead.client, board: lead.board || 'empresa', desc: desc.trim() || 'Cobrança', value, at: Date.now(), paid: false };
  set((s) => ({ ...s, charges: [c, ...s.charges].slice(0, 300) }));
  return c;
}
export const chargePaid = (cid) => set((s) => ({ ...s, charges: s.charges.map((c) => (c.id === cid ? { ...c, paid: true, paidAt: Date.now() } : c)) }));
export const chargeCancel = (cid) => set((s) => ({ ...s, charges: s.charges.filter((c) => c.id !== cid) }));

// ---------- Desempenho dos últimos 7 dias (com a semana anterior para comparar) ----------
export function crmWeek(leads, board, at = Date.now()) {
  const win = (from, to) => {
    const inW = (t) => t >= from && t < to;
    const started = leads.filter((l) => inW(((l.history || [])[0] || {}).at || 0)).length;
    const catalogs = leads.reduce((n, l) => n + (l.messages || []).filter((m) => (m.kind === 'catalog' || m.kind === 'quote') && inW(m.at)).length, 0);
    const paid = data.charges.filter((c) => (c.board || 'empresa') === board && c.paid && inW(c.paidAt || 0));
    const closed = leads.filter((l) => l.closing && inW(l.closing.at || 0));
    return { started, catalogs, paidCount: paid.length, paidValue: paid.reduce((t, c) => t + c.value, 0), closed: closed.length };
  };
  const now = win(at - 7 * DAY, at + 1);
  const before = win(at - 14 * DAY, at - 7 * DAY);
  const trend = (a, b) => (a > b ? 'up' : a < b ? 'down' : 'same');
  return { ...now, trend: { started: trend(now.started, before.started), catalogs: trend(now.catalogs, before.catalogs), paid: trend(now.paidCount, before.paidCount) } };
}
