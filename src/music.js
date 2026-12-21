// Músicas no Realyz (Stream › Músicas), no estilo dos apps de música:
// - Galeria: tudo que os artistas publicam fica disponível para ouvir de graça, com propaganda.
// - O artista põe as músicas à venda: ele diz quanto quer receber e o Realyz soma R$ 0,99 por download (src/taxas.js).
// - Baixar: só quem comprou a música do artista.
// - Playlists: o ouvinte monta e guarda as suas.
// - Plano Premium: sem propaganda; os 3 primeiros meses são gratuitos.
// Na demonstração tudo fica salvo no celular; as faixas de exemplo são áudios públicos de teste.
import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { aoRestaurar } from './backupConta';
import { TAXAS } from './taxas';
import { playRadio, stopRadio, setOnEnded, radioNow, onRadioNow } from './radio';
import { Platform } from 'react-native';
import { api, serverOn, API_URL } from './api';

export const MUSIC_FEE = TAXAS.musicaVenda.valor; // R$ 0,99 do Realyz por download, somado ao valor do artista
export const MUSIC_ARTIST_MIN = TAXAS.musicaVenda.artistaMinimo;
export const MUSIC_ARTIST_SUGGESTED = TAXAS.musicaVenda.artistaSugerido;
export const MUSIC_PLAN_PRICE = TAXAS.musicaPremium.valor;
export const MUSIC_PLAN_FREE_MONTHS = TAXAS.musicaPremium.gratisMeses;
export const ADS_EVERY = 3; // sem o plano: uma propaganda a cada 3 músicas
export const MUSIC_GENRES = ['Sertanejo', 'Funk', 'Pagode', 'Rap', 'Trap', 'Eletrônica', 'Remix', 'Pop', 'Rock', 'Country', 'Gospel', 'Black music', 'MPB', 'Forró', 'IA', 'Instrumental'];
const r2 = (n) => Math.round(n * 100) / 100;
// Preço da música = o que o artista quer receber + R$ 0,99 do Realyz.
export const priceFor = (artistValue) => r2(artistValue + MUSIC_FEE);
export const artistGets = (price) => r2(Math.max(0, price - MUSIC_FEE));

// Músicas livres (Acervo livre): ficam no servidor do Realyz, com os perfis dos artistas e as
// biografias. Nada disso vem dentro do aplicativo: o app busca quando abre (GET /acervo) e guarda
// só a lista (nome, artista, endereço), nunca os arquivos. São grátis para ouvir e nunca são vendidas.
const KEY = 'realys.music.v1';
let data = { mine: [], playlists: [], plan: null, sales: 0, earned: 0, heard: 0, server: [], acervo: [], acervoArtistas: [] };
let loaded = false;
const subs = new Set();
const emit = () => subs.forEach((fn) => fn());
// Guardar no celular fica para logo depois do toque (e junta vários toques seguidos numa gravação só):
// transformar as ~400 músicas em texto a cada play travava o botão por um instante.
let saveTimer = null;
const save = () => {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => AsyncStorage.setItem(KEY, JSON.stringify(data)).catch(() => {}), 1500);
};
const set = (patch) => {
  data = { ...data, ...patch };
  save();
  emit();
};

// Carrega o que está salvo (uma vez). Quem mexe nas playlists fora da aba Músicas
// (ex.: o "+" do playerzinho) espera isto antes, para não apagar as playlists salvas.
let loading = null;
export function loadMusic() {
  if (loading) return loading;
  loaded = true;
  loading = AsyncStorage.getItem(KEY)
    .then((raw) => {
      if (raw) {
        const old = JSON.parse(raw);
        // Playlist criada antes de terminar de carregar não se perde.
        const fresh = data.playlists.filter((p) => !(old.playlists || []).some((o) => o.id === p.id));
        data = { ...data, ...old, playlists: [...fresh, ...(old.playlists || [])] };
        emit();
      }
    })
    .catch(() => {});
  return loading;
}

export function useMusic() {
  const [, tick] = useState(0);
  useEffect(() => {
    const fn = () => tick((n) => n + 1);
    subs.add(fn);
    if (!loaded) loadMusic();
    return () => subs.delete(fn);
  }, []);
  return data;
}

export const allTracks = () => [...data.mine, ...(data.server || []), ...(data.acervo || [])];
// Crédito das músicas livres que aparecem (o que a licença pede), vindo do servidor.
// Lista (um crédito por item) — a tela mostra num link "Créditos e licenças", não tudo junto.
export const creditoLivre = () => [...new Set((data.acervoArtistas || []).map((a) => a.credito).filter(Boolean))];

// ---------- Músicas de verdade (servidor do Realyz) ----------
// Faixas publicadas pelos artistas no servidor: entram na Galeria para todo mundo (id "srv_").
const full = (u) => (u && u.startsWith('/') ? API_URL + u : u);
// A mesma música (mesmo nome e mesmo artista) aparece uma vez só na lista.
const semRepetir = (lista) => {
  const visto = new Set();
  return lista.filter((t) => {
    const k = `${String(t.title || '').trim().toLowerCase()}|${String(t.artist || '').trim().toLowerCase()}`;
    if (visto.has(k)) return false;
    visto.add(k);
    return true;
  });
};
export async function loadAcervo() {
  if (!serverOn()) return;
  const r = await api('GET', '/acervo');
  data = {
    ...data,
    acervo: porEstilo(semRepetir((r.faixas || []).map((f) => ({ id: f.id, acervoId: f.id, title: f.title, artist: f.artist, artistId: f.artistId, genre: f.genre, emoji: '🎵', cover: full(f.cover), price: 0, free: true, license: f.license, source: f.source || null, plays: f.plays, url: full(f.url), album: f.album, albumYear: f.albumYear, acervo: true })))),
    acervoArtistas: (r.artistas || []).map((a) => ({ ...a, foto: full(a.foto), capa: full(a.capa) })),
  };
  save();
  emit();
}
export async function loadServerTracks() {
  if (!serverOn()) return;
  loadAcervo().catch(() => {});
  const list = await api('GET', '/tracks');
  data = { ...data, server: list.map((t) => ({ id: 'srv_' + t.id, serverId: t.id, title: t.title, artist: t.artist, artistId: t.artistId, genre: t.genre, emoji: '🎵', cover: full(t.cover), price: t.price, plays: t.plays, url: full(t.url), real: true, album: t.album || null, albumCover: full(t.albumCover), albumYear: t.albumYear || null, descricao: t.descricao || null, letra: t.letra || null })) };
  emit();
}
// Artista com a conta ligada: publica no servidor (o valor é o que ele quer receber).
const rel = (u) => (u && u.startsWith(API_URL) ? u.slice(API_URL.length) : u || undefined);
export async function publishServerTrack({ paginaId, title, genre, artistValue, url, cover, album, albumCover, albumYear, descricao, letra }) {
  const t = await api('POST', '/tracks', { paginaId, title, genre, artistValue, url: rel(url), cover: rel(cover), album: album || undefined, albumCover: rel(albumCover), albumYear: albumYear || undefined, descricao: descricao || undefined, letra: letra || undefined });
  await loadServerTracks().catch(() => {});
  return t;
}
export const serverArtistArea = () => api('GET', '/tracks/artista');

// ---------- Galeria dos artistas (servidor) ----------
// Lista dos artistas (para a faixa "Artistas" da Galeria) e a página de um artista:
// capa, foto, história, fotos, álbuns com as músicas, as mais tocadas e os números.
const faixaServidor = (t) => ({ id: 'srv_' + t.id, serverId: t.id, title: t.title, artist: t.artist, artistId: t.artistId, genre: t.genre, emoji: '🎵', cover: full(t.cover), price: t.price, plays: t.plays, url: full(t.url), real: true, album: t.album || null, albumCover: full(t.albumCover), albumYear: t.albumYear || null, descricao: t.descricao || null, letra: t.letra || null });
const pagina = (a) => ({ ...a, foto: full(a.foto), capa: full(a.capa), capaAlbum: full(a.capaAlbum), fotos: (a.fotos || []).map(full) });
const doAcervo = (id) => (data.acervoArtistas || []).some((a) => a.id === id);
export const artistasDaGaleria = () =>
  serverOn()
    ? api('GET', '/artistas').then((l) => [...(l || []).map(pagina), ...(data.acervoArtistas || []).map((a) => ({ ...a, capaAlbum: (data.acervo.find((t) => t.artistId === a.id && t.cover) || {}).cover }))])
    : Promise.resolve([]);
export async function paginaDoArtista(id) {
  const a = await api('GET', doAcervo(id) ? `/acervo/artistas/${id}` : `/artistas/${id}`);
  return {
    ...pagina(a),
    albuns: (a.albuns || []).map((g) => ({ ...g, capa: full(g.capa), musicas: g.musicas.map(faixaDoServidor) })),
    maisTocadas: (a.maisTocadas || []).map(faixaDoServidor),
  };
}
// Faixa do acervo vem com o id dela (o mesmo da lista); a do artista do Realyz ganha o "srv_".
function faixaDoServidor(t) {
  return t.free ? (data.acervo || []).find((x) => x.id === t.id) || { ...t, id: t.id, cover: full(t.cover), url: full(t.url), price: 0, free: true, emoji: '🎵', acervo: true } : faixaServidor(t);
}
export const salvarPaginaArtista = (p) => api('PUT', '/artistas/eu', { ...p, capa: rel(p.capa), foto: rel(p.foto), fotos: (p.fotos || []).map(rel) });
export const trackById = (id) => allTracks().find((t) => t.id === id) || null;

// ---------- Artista ----------
export function publishTrack({ title, artist, genre, price, url, emoji, cover }) {
  const t = { id: 'my' + Date.now(), title, artist, genre, emoji: emoji || '🎵', cover: cover || null, price: r2(price), plays: 0, url: String(url).trim(), mine: true };
  set({ mine: [t, ...data.mine] });
  return t;
}
export const removeTrack = (id) => set({ mine: data.mine.filter((t) => t.id !== id), playlists: data.playlists.map((p) => ({ ...p, tracks: p.tracks.filter((x) => x !== id) })) });
// Na demonstração: registra uma venda de uma música minha (o artista recebe o valor menos a parte do Realyz).
export const registerSale = (price) => set({ sales: data.sales + 1, earned: r2(data.earned + artistGets(price)) });

// ---------- Playlists ----------
export function createPlaylist(name) {
  const p = { id: 'pl' + Date.now(), name, tracks: [] };
  set({ playlists: [p, ...data.playlists] });
  return p;
}
export const removePlaylist = (id) => set({ playlists: data.playlists.filter((p) => p.id !== id) });
export const togglePlaylistTrack = (pid, tid) =>
  set({ playlists: data.playlists.map((p) => (p.id !== pid ? p : { ...p, tracks: p.tracks.includes(tid) ? p.tracks.filter((x) => x !== tid) : [...p.tracks, tid] })) });

// ---------- Plano Premium (sem propaganda) ----------
// Com a conta ligada ao servidor, o plano vem de lá: "ate" é até quando está pago. O app guarda essa
// data no celular para bloquear as músicas guardadas mesmo sem internet. Sem servidor (demonstração),
// fica só no aparelho, como antes.
const MONTH = 30 * 86400000;
const HORA = 3600000;
function guardarPlano(v) {
  if (!v) return;
  set({
    plan: v.ativo || v.ate ? { since: (data.plan && data.plan.since) || Date.now(), ate: v.ate, gratisAte: v.gratisAte, renova: !!v.renova, ativo: !!v.ativo, status: v.status, servidor: true } : null,
    lastOnline: Date.now(),
    // Diferença entre o relógio do celular e o do servidor (para ninguém atrasar o relógio e ganhar dias).
    relogioDif: v.agora ? Date.now() - v.agora : 0,
    relogioMax: Math.max(data.relogioMax || 0, Date.now()),
  });
}
// Confere o plano no servidor (ao abrir as Músicas com internet). Sem internet: fica o que está guardado.
export async function syncPlan() {
  if (!serverOn()) return;
  const v = await api('GET', '/musicas/premium');
  guardarPlano(v);
  return v;
}
export async function subscribePlan() {
  if (serverOn()) return guardarPlano(await api('POST', '/musicas/premium/assinar'));
  set({ plan: { since: Date.now() } });
}
export async function cancelPlan() {
  if (serverOn() && data.plan && data.plan.servidor) return guardarPlano(await api('POST', '/musicas/premium/cancelar'));
  set({ plan: null });
}
export function planInfo(at = Date.now()) {
  const p = data.plan;
  if (!p) return { on: false };
  if (p.servidor) {
    const agoraServ = at - (data.relogioDif || 0);
    const on = p.status !== 'atrasado' && !!p.ate && agoraServ < p.ate;
    return { on, free: !!(p.gratisAte && agoraServ < p.gratisAte), freeUntil: p.gratisAte, ate: p.ate, renova: p.renova, status: p.status, vencido: !on };
  }
  const freeUntil = p.since + MUSIC_PLAN_FREE_MONTHS * MONTH;
  return { on: true, free: at < freeUntil, freeUntil };
}

// ---------- Músicas guardadas no celular (pacote especial do Premium) ----------
// Diferente da compra: a comprada é do cliente para sempre (pode baixar). A guardada fica num arquivo
// dentro do app (não vai para a galeria nem para os downloads), baixada UMA vez só: depois toca do
// próprio celular, sem baixar de novo. Só toca no app e só enquanto o Premium estiver pago.
// Bloqueia quando: o plano venceu (não pagou ou cancelou e o mês acabou), o app ficou mais de 30 dias
// sem entrar na internet para conferir o plano, ou o relógio do celular foi atrasado.
// Os arquivos continuam no celular bloqueados: assinou de novo, voltam a tocar sem baixar outra vez.
export const OFFLINE_CHECK_DAYS = 30;
// Só marca "conferido" quando o servidor respondeu (ver syncPlan); na demonstração, ao abrir.
export const markOnline = () => {
  if (serverOn()) syncPlan().catch(() => {});
  else set({ lastOnline: Date.now(), relogioMax: Math.max(data.relogioMax || 0, Date.now()) });
};
export function offlineInfo(at = Date.now()) {
  const saved = data.offline || {};
  const count = Object.keys(saved).filter((id) => trackById(id)).length;
  const plano = planInfo(at);
  if (!plano.on) return { allowed: false, reason: data.plan && data.plan.servidor ? 'vencido' : 'plano', count };
  if (data.relogioMax && at < data.relogioMax - 2 * HORA) return { allowed: false, reason: 'relogio', count };
  if (data.lastOnline && at - data.lastOnline > OFFLINE_CHECK_DAYS * 86400000) return { allowed: false, reason: 'internet', count };
  return { allowed: true, count };
}
export const isOffline = (id) => !!(data.offline || {})[id];
// Arquivo guardado da música (só no celular; no site fica só marcada e toca pela internet).
const guardadoDe = (id) => {
  const v = (data.offline || {})[id];
  return v && typeof v === 'object' ? v.uri || null : null;
};
const PASTA = () => {
  const FS = require('expo-file-system/legacy');
  return (FS.documentDirectory || '') + 'musicas-guardadas/';
};
const guardando = new Set();
async function guardarArquivo(t) {
  if (Platform.OS === 'web' || !t || !t.url || !/^https?:/.test(t.url) || guardadoDe(t.id) || guardando.has(t.id)) return;
  guardando.add(t.id);
  try {
    const FS = require('expo-file-system/legacy');
    await FS.makeDirectoryAsync(PASTA(), { intermediates: true }).catch(() => {});
    const destino = PASTA() + String(t.id).replace(/[^\w-]/g, '_') + '.audio';
    const pronto = await FS.getInfoAsync(destino).catch(() => null);
    const r = pronto && pronto.exists && pronto.size > 0 ? { status: 200, uri: destino } : await FS.downloadAsync(t.url, destino);
    if (r && r.status >= 200 && r.status < 300 && isOffline(t.id)) {
      set({ offline: { ...(data.offline || {}), [t.id]: { em: Date.now(), uri: r.uri } } });
    } else FS.deleteAsync(destino, { idempotent: true }).catch(() => {});
  } catch (e) {
    // Sem internet agora: fica marcada e baixa na próxima vez que abrir com internet.
  } finally {
    guardando.delete(t.id);
  }
}
function apagarArquivo(id) {
  const uri = guardadoDe(id);
  if (uri && Platform.OS !== 'web') require('expo-file-system/legacy').deleteAsync(uri, { idempotent: true }).catch(() => {});
}
// Marcadas que ainda não têm o arquivo (ex.: guardou sem internet): baixa agora, uma de cada vez.
export async function completarGuardadas() {
  if (Platform.OS === 'web' || !offlineInfo().allowed) return;
  for (const id of Object.keys(data.offline || {})) {
    const t = trackById(id);
    if (t && !guardadoDe(id)) await guardarArquivo(t);
  }
}
export function toggleOffline(id) {
  const saved = { ...(data.offline || {}) };
  if (saved[id]) {
    apagarArquivo(id);
    delete saved[id];
    set({ offline: saved });
    return;
  }
  if (!planInfo().on) return;
  saved[id] = { em: Date.now(), uri: null };
  set({ offline: saved });
  guardarArquivo(trackById(id));
}
// Guarda a playlist inteira no celular.
export function savePlaylistOffline(pl) {
  if (!planInfo().on) return;
  const saved = { ...(data.offline || {}) };
  pl.tracks.forEach((id) => (saved[id] = saved[id] || { em: Date.now(), uri: null }));
  set({ offline: saved });
  completarGuardadas();
}
export const offlineTracks = () => Object.keys(data.offline || {}).map(trackById).filter(Boolean);

// Músicas compradas tocam sem propaganda e não entram na conta (a tela de Músicas informa quais são).
let owned = {};
export const setOwnedTracks = (map) => (owned = map || {});
// Propaganda que ficou devendo (a vez dela chegou com a tela de Músicas fechada): entra na próxima chance.
let adDue = false;

// Conta as músicas ouvidas (Galeria, playlists do ouvinte, qualquer fila) e diz se agora é hora da
// propaganda: uma a cada 3 músicas, só para quem não tem o plano.
export function countPlay(t) {
  if (planInfo().on) return (adDue = false);
  if (t && (owned[t.id] || t.mine)) return false;
  const heard = data.heard + 1;
  set({ heard });
  if (heard % ADS_EVERY === 0) adDue = true;
  return adDue;
}

// ---------- Gosto do cliente (para as sugestões de músicas de fora) ----------
// Conta, no próprio celular, quantas vezes a pessoa ouviu cada estilo. As sugestões pedem os 3 mais ouvidos.
export function registrarGosto(estilo) {
  if (!estilo || !MUSIC_GENRES.includes(estilo)) return;
  const g = { ...(data.gostos || {}) };
  g[estilo] = (g[estilo] || 0) + 1;
  data = { ...data, gostos: g }; // sem emit: não precisa redesenhar a tela por isso
  save();
}
// Músicas salvas para usar nos Registros (o marcador da lista, como no Instagram). Fica no celular.
export const musicasSalvas = () => data.salvasRegistro || [];
export const musicaSalva = (id) => (data.salvasRegistro || []).includes(id);
export function alternarMusicaSalva(id) {
  const l = data.salvasRegistro || [];
  set({ salvasRegistro: l.includes(id) ? l.filter((x) => x !== id) : [id, ...l] });
}
export const estilosDoCliente = () =>
  Object.entries(data.gostos || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([e]) => e);

// ---------- Músicas de fora do Realyz (Apple Music e YouTube) ----------
// Não são nossas: nunca vendidas nem baixadas, não entram na Galeria, nas playlists nem no offline.
// Nada disso carrega ao abrir o app: a busca só roda quando a pessoa aperta "buscar", e as
// sugestões (poucas, pelo gosto dela) só quando abre a Galeria das Músicas.
let sugestoesCache = null; // { chave, ate, valor }
// Prévia salva no celular: umas poucas músicas e clipes (capa, nome e o endereço para tocar) das últimas
// sugestões. Abre na hora, mesmo antes do servidor responder; a lista nova chega por trás e troca.
const KEY_SUG = 'realyz.sugestoes.previa';
const ouvintesSug = new Set();
export const onSugestoes = (fn) => (ouvintesSug.add(fn), () => ouvintesSug.delete(fn));
const avisarSug = (v) => ouvintesSug.forEach((f) => f(v));
const enxuta = (v) => ({ estilos: v.estilos || [], apple: (v.apple || []).slice(0, 6), youtube: (v.youtube || []).slice(0, 4), youtubeLigado: v.youtubeLigado, salva: true });
AsyncStorage.getItem(KEY_SUG)
  .then((t) => {
    const v = t ? JSON.parse(t) : null;
    if (v && !sugestoesCache) {
      sugestoesCache = { chave: '', ate: 0, valor: v }; // vencida: aparece já, mas a próxima busca vai ao servidor
      avisarSug(v);
    }
  })
  .catch(() => {});
export async function sugestoesExternas() {
  if (!serverOn()) return null;
  const estilos = estilosDoCliente();
  const chave = estilos.join(',');
  if (sugestoesCache && sugestoesCache.chave === chave && sugestoesCache.ate > Date.now()) return sugestoesCache.valor;
  // headers {}: espera a resposta nova do servidor. Sem isso, se o servidor demorasse mais de 3,5 s
  // (a primeira busca na Apple e no YouTube demora), o app mostrava a cópia velha guardada, que podia
  // estar vazia, e as sugestões não apareciam.
  const valor = await api('GET', `/musica-externa/sugestoes?estilos=${encodeURIComponent(chave)}`, undefined, {});
  // Só guarda quando veio música (vazio = alguma fonte falhou: tenta de novo na próxima vez).
  if (valor && ((valor.apple || []).length || (valor.youtube || []).length)) {
    sugestoesCache = { chave, ate: Date.now() + 30 * 60000, valor };
    AsyncStorage.setItem(KEY_SUG, JSON.stringify(enxuta(valor))).catch(() => {});
    avisarSug(valor);
  }
  return valor;
}
// As últimas sugestões que vieram (para mostrar na hora, enquanto uma busca nova procura).
export const sugestoesGuardadas = () => (sugestoesCache ? sugestoesCache.valor : null);
// Mais clipes para a fila não acabar: do mesmo artista e estilo, sem os que já tocaram.
export const maisClipesExternos = ({ artista = '', estilo = '', excluir = [] } = {}) =>
  serverOn()
    ? api('GET', `/musica-externa/mais-clipes?artista=${encodeURIComponent(artista)}&estilo=${encodeURIComponent(estilo || '')}&excluir=${encodeURIComponent(excluir.slice(-300).join(','))}`, undefined, {})
    : Promise.resolve(null);
export const buscarExterna = (q, comYoutube = true) =>
  serverOn() ? api('GET', `/musica-externa/buscar?q=${encodeURIComponent(q)}${comYoutube ? '' : '&yt=0'}`, undefined, {}) : Promise.resolve(null);

// ---------- Tocar e passar para a próxima sozinho ----------
// A fila é a lista em que a pessoa tocou a música (Galeria, uma playlist, Compradas). Quando a faixa
// termina, entra a seguinte; no fim da lista, volta para a primeira.
let queue = []; // as músicas da lista (objetos, não só os ids: não se perdem se a lista mudar)
let adHook = null; // a tela de Músicas mostra a propaganda (quando está aberta)
export const setAdHook = (fn) => (adHook = fn);
// A capa do CD/da música vai junto: aparece no mini player, na janelinha e na barra de notificações.
// url: a cópia já baixada no aparelho (pré-carregamento), se tiver; se não, o endereço do servidor.
const toRadio = (t) => ({ id: t.id, name: t.title, url: jaBaixada(t) || t.url, emoji: t.emoji, logo: t.cover || null, track: true, artist: t.artist, genre: t.genre });

// ---------- Perfil do artista ----------
// Tocar no nome do artista (mini player, lista de músicas) abre a página dele com as músicas.
export const artistTracks = (name) => allTracks().filter((t) => t.artist === name);
let artistOpen = null;
const asubs = new Set();
// Abre a galeria do artista. id (opcional): o artista no servidor; sem ele, acha pelas músicas.
export const openArtist = (name, id) => {
  artistOpen = name || id ? { name: name || '', id: id || (allTracks().find((t) => t.artist === name && t.artistId) || {}).artistId || null } : null;
  asubs.forEach((fn) => fn(artistOpen));
};
export const closeArtist = () => openArtist(null);
// "Ir para as Músicas" (do playerzinho e do perfil do artista): fecha o artista e abre Play › Músicas.
// dispatch vem de quem chama (useStore); o App faz a navegação (NAV_REQUEST).
export const irParaMusicas = (dispatch) => {
  closeArtist();
  dispatch({ type: 'NAV_REQUEST', go: { tab: 'stories', top: 'stream', stream: 'musicas' } });
};
export function useArtistOpen() {
  const [a, setA] = useState(artistOpen);
  useEffect(() => {
    asubs.add(setA);
    return () => asubs.delete(setA);
  }, []);
  return a;
}
export const startTrack = (t) => (t && (lastId = t.id), playRadio(toRadio(t)));
// Toca a faixa (com a propaganda antes, quando é a vez dela e a tela de Músicas está aberta).
// Conta o play no servidor (para as Mais tocadas da galeria do artista).
const contarNoServidor = (t) => {
  if (!serverOn() || !t) return;
  if (t.acervo) api('POST', `/acervo/faixas/${t.id}/play`).catch(() => {});
  else if (t.serverId) api('POST', `/tracks/${t.serverId}/play`).catch(() => {});
};
export function playTrack(t, list) {
  contarNoServidor(t);
  registrarGosto(t && t.genre);
  if (list && list.length) queue = list.filter(Boolean);
  if (t) lastId = t.id;
  if (countPlay(t) && adHook) {
    adDue = false;
    stopRadio();
    return adHook(t);
  }
  startTrack(t);
}

// ---------- Ordem: por estilo e, dentro do estilo, em ordem alfabética ----------
// Sem localeCompare('pt-BR'): no Android (Hermes) cada chamada vai ao Java e custa milissegundos;
// com as ~400 músicas do acervo eram milhares de chamadas e o app ficava ~30 s travado ao abrir.
// Aqui cada texto vira uma chave simples (minúsculas, sem acento) uma vez só, e a comparação é direta.
const ACENTOS = { á: 'a', à: 'a', â: 'a', ã: 'a', ä: 'a', é: 'e', è: 'e', ê: 'e', ë: 'e', í: 'i', ì: 'i', î: 'i', ï: 'i', ó: 'o', ò: 'o', ô: 'o', õ: 'o', ö: 'o', ú: 'u', ù: 'u', û: 'u', ü: 'u', ç: 'c', ñ: 'n' };
const chaveCache = new Map();
const chave = (s) => {
  const t = String(s || '');
  let k = chaveCache.get(t);
  if (k === undefined) {
    k = t.toLowerCase().replace(/[áàâãäéèêëíìîïóòôõöúùûüçñ]/g, (c) => ACENTOS[c]);
    if (chaveCache.size > 5000) chaveCache.clear();
    chaveCache.set(t, k);
  }
  return k;
};
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const az = (a, b) => cmp(chave(a), chave(b));
export const porEstilo = (list) =>
  list
    .map((t) => ({ t, g: chave(t.genre || 'Outros'), n: chave(t.title), a: chave(t.artist) }))
    .sort((x, y) => cmp(x.g, y.g) || cmp(x.n, y.n) || cmp(x.a, y.a))
    .map((x) => x.t);
// Todas as músicas já em ordem, calculada uma vez só: a tela de Músicas pede isto a cada atualização
// (entrar, sair, tocar) e só refaz a ordem quando a lista de músicas muda de verdade.
let ordem = { mine: null, server: null, acervo: null, list: [] };
export function galeriaOrdenada() {
  if (ordem.mine !== data.mine || ordem.server !== data.server || ordem.acervo !== data.acervo) {
    ordem = { mine: data.mine, server: data.server, acervo: data.acervo, list: porEstilo(allTracks()) };
  }
  return ordem.list;
}

// ---------- Busca na Galeria ----------
// O texto de busca de cada música (nome, artista, estilo, álbum, sem acento) é montado uma vez só,
// quando a lista muda; a cada letra digitada só se compara texto pronto (rápido mesmo com milhares).
let indice = { list: null, textos: [] };
function indiceDaGaleria() {
  const list = galeriaOrdenada();
  if (indice.list !== list) indice = { list, textos: list.map((t) => chave(`${t.title} ${t.artist} ${t.genre || ''} ${t.album || ''}`)) };
  return indice;
}
// "funk", "Eletronica", "forro"… → o estilo do Realyz com esse nome (ou null).
export const estiloDoTermo = (q) => {
  const k = chave(String(q || '').trim());
  return (k && MUSIC_GENRES.find((g) => chave(g) === k)) || null;
};
// Músicas da Galeria que batem com a busca (todas as palavras, em qualquer ordem, sem acento).
// Buscou o nome de um estilo: as músicas desse estilo vêm primeiro, depois as outras que citam a palavra.
let ultimaBusca = { list: null, q: null, out: [] };
export function buscarNaGaleria(q) {
  const { list, textos } = indiceDaGaleria();
  const termo = chave(String(q || '').trim());
  if (!termo) return list;
  if (ultimaBusca.list === list && ultimaBusca.q === termo) return ultimaBusca.out;
  const palavras = termo.split(/\s+/);
  const doEstilo = [];
  const outras = [];
  const g = estiloDoTermo(termo);
  for (let i = 0; i < list.length; i++) {
    const tx = textos[i];
    let ok = true;
    for (const p of palavras) if (!tx.includes(p)) { ok = false; break; }
    if (!ok) continue;
    (g && list[i].genre === g ? doEstilo : outras).push(list[i]);
  }
  const out = doEstilo.concat(outras);
  ultimaBusca = { list, q: termo, out };
  return out;
}
// A "pasta" do artista: as músicas dele em ordem alfabética.
const pastaDo = (artist, genre) => allTracks().filter((t) => t.artist === artist && (!genre || t.genre === genre)).sort((a, b) => az(a.title, b.title));
// Próximo artista do mesmo estilo (em ordem alfabética, volta ao primeiro no fim).
function proximoArtista(cur) {
  const g = cur.genre;
  if (!g) return null;
  const nomes = [...new Set(allTracks().filter((t) => t.genre === g && t.artist).map((t) => t.artist))].sort(az);
  if (nomes.length < 2) return null;
  const i = nomes.indexOf(cur.artist);
  const nome = nomes[(i + 1) % nomes.length];
  const lista = pastaDo(nome, g);
  return lista.length ? lista : null;
}

// Próxima música: a seguinte da lista em que a pessoa tocou (pasta do artista, playlist, Galeria).
// Acabou a lista: passa para o próximo artista do mesmo estilo. Sem outro artista no estilo, volta ao começo.
let lastId = null;
export const lastTrack = () => (lastId ? trackById(lastId) : null);
export function nextTrack(current) {
  if (radioNow().status === 'parado') return; // fechou a música: não passa para a próxima
  if (!current) return;
  const cur = trackById(current.id) || queue.find((x) => x.id === current.id) || null;
  if (!cur) return;
  // Tocou fora de uma lista (carrinho, story…): a lista é a pasta do artista.
  if (!queue.some((x) => x.id === cur.id)) queue = pastaDo(cur.artist);
  const i = queue.findIndex((x) => x.id === cur.id);
  if (i >= 0 && i < queue.length - 1) return playTrack(queue[i + 1]);
  const outro = proximoArtista(cur);
  if (outro) return playTrack(outro[0], outro);
  if (queue.length > 1) return playTrack(queue[0]);
  startTrack(cur); // só existe esta música: toca de novo
}
// ---------- Pré-carregamento: a próxima já está no aparelho quando a atual acaba ----------
// Quando a música que está tocando terminou de carregar (status "tocando"), o app já baixa as
// próximas da fila, uma de cada vez, para a troca ser na hora, sem ficar carregando: cerca de MEIA
// HORA de música à frente (Wi-Fi ou dados móveis: música gasta pouco, uns 3 a 5 MB cada).
// As cópias ficam no cache do app (não na galeria nem nos downloads), servem só para tocar e são
// apagadas quando saem da fila. Nada disso vale para as músicas de fora (Apple/YouTube): essas nunca
// são baixadas.
const baixadas = new Map(); // id → endereço local (arquivo no cache ou blob no site)
const baixando = new Set();
function jaBaixada(t) {
  if (!t) return null;
  // Guardada no celular e o Premium em dia: toca do próprio celular (sem baixar de novo).
  const g = guardadoDe(t.id);
  if (g && offlineInfo().allowed) return g;
  return baixadas.get(t.id) || null;
}
// As próximas n da fila, sem tocar nada (a mesma ordem do nextTrack).
function proximasDa(current, n) {
  const out = [];
  let cur = current && (trackById(current.id) || queue.find((x) => x.id === current.id));
  let fila = queue;
  for (let k = 0; cur && k < n; k++) {
    if (!fila.some((x) => x.id === cur.id)) fila = pastaDo(cur.artist);
    const i = fila.findIndex((x) => x.id === cur.id);
    let prox = null;
    if (i >= 0 && i < fila.length - 1) prox = fila[i + 1];
    else {
      const outro = proximoArtista(cur);
      if (outro) (fila = outro), (prox = outro[0]);
      else if (fila.length > 1) prox = fila[0];
    }
    if (!prox || prox.id === current.id || out.some((x) => x.id === prox.id)) break;
    out.push(prox);
    cur = prox;
  }
  return out;
}
const MEIA_HORA = 30 * 60; // segundos de música baixados à frente
const DURACAO_MEDIA = 210; // música sem duração informada: conta 3,5 min
const MAX_FAIXAS = 12; // e nunca mais que isso de uma vez
// As próximas até somar meia hora.
function meiaHoraDepois(atual) {
  const out = [];
  let soma = 0;
  for (const t of proximasDa(atual, MAX_FAIXAS)) {
    if (soma >= MEIA_HORA) break;
    out.push(t);
    soma += Number(t.duration || t.duracao) > 0 ? Number(t.duration || t.duracao) : DURACAO_MEDIA;
  }
  return out;
}
const nomeArquivo = (id) => 'proxima-' + String(id).replace(/[^\w-]/g, '_') + '.audio';
async function baixar(t) {
  if (!t || !t.url || !/^https?:/.test(t.url) || baixadas.has(t.id) || baixando.has(t.id)) return;
  if (guardadoDe(t.id) && offlineInfo().allowed) return; // já está guardada no celular
  baixando.add(t.id);
  try {
    if (Platform.OS === 'web') {
      const r = await fetch(t.url);
      if (!r.ok) throw new Error('falhou');
      baixadas.set(t.id, URL.createObjectURL(await r.blob()));
    } else {
      const FS = require('expo-file-system/legacy');
      const destino = (FS.cacheDirectory || '') + nomeArquivo(t.id);
      const r = await FS.downloadAsync(t.url, destino);
      if (r && r.status >= 200 && r.status < 300) baixadas.set(t.id, r.uri);
      else FS.deleteAsync(destino, { idempotent: true }).catch(() => {});
    }
  } catch (e) {
    // Não baixou: na hora toca direto do servidor, como antes.
  } finally {
    baixando.delete(t.id);
  }
}
// Tira do aparelho o que não está mais na frente da fila (nem tocando agora).
function limparBaixadas(manter) {
  for (const [id, uri] of baixadas) {
    if (manter.has(id)) continue;
    baixadas.delete(id);
    try {
      if (Platform.OS === 'web') URL.revokeObjectURL(uri);
      else require('expo-file-system/legacy').deleteAsync(uri, { idempotent: true }).catch(() => {});
    } catch (e) {}
  }
}
let preId = null;
async function preCarregar(atual) {
  if (!atual || preId === atual.id) return;
  preId = atual.id;
  const prox = meiaHoraDepois(atual); // faixas do Realyz e do acervo (as de fora nunca entram na fila)
  limparBaixadas(new Set([atual.id, ...prox.map((t) => t.id)]));
  for (const t of prox) {
    if (preId !== atual.id) return; // trocou de música no meio: recomeça pela nova
    await baixar(t);
  }
}
// A música atual terminou de carregar e começou a tocar: hora de buscar as próximas.
onRadioNow((s) => {
  if (!s || !s.radio || !s.radio.track) return;
  if (s.status === 'tocando') {
    const t = trackById(s.radio.id) || queue.find((x) => x.id === s.radio.id);
    if (t) setTimeout(() => preCarregar(t), 1500);
  }
  if (s.status === 'parado') preId = null;
});

// Anterior: a de antes na lista; na primeira, recomeça a mesma.
export function prevTrack(current) {
  if (!current) return;
  const cur = trackById(current.id) || queue.find((x) => x.id === current.id) || null;
  if (!cur) return;
  const i = queue.findIndex((x) => x.id === cur.id);
  if (i > 0) return playTrack(queue[i - 1]);
  startTrack(cur);
}

// ---------- Player da página de Músicas ----------
// Com a página de Músicas na frente e o player aberto, a música fica no player da página. Minimizou
// (ou saiu da página): ela vai para o playerzinho do cabeçalho, em qualquer tela.
let pp = { on: false, min: false };
const ppSubs = new Set();
const ppSet = (patch) => {
  pp = { ...pp, ...patch };
  ppSubs.forEach((fn) => fn(pp));
};
export const setPagePlayerOn = (on) => pp.on !== on && ppSet({ on });
export const setPagePlayerMin = (min) => ppSet({ min });
export function usePagePlayer() {
  const [v, setV] = useState(pp);
  useEffect(() => {
    ppSubs.add(setV);
    setV(pp);
    return () => ppSubs.delete(setV);
  }, []);
  return v;
}
setOnEnded(nextTrack);

// Backup da conta: outro aparelho mudou playlists, plano ou músicas → relê do aparelho.
aoRestaurar(KEY, () => {
  if (!loaded) return;
  AsyncStorage.getItem(KEY).then((raw) => raw && ((data = { ...data, ...JSON.parse(raw) }), emit())).catch(() => {});
});
