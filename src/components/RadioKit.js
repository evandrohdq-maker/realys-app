// Player das rádios: o RadioHost toca (um só no app inteiro), o RadioCard aparece na página
// da rádio e no diretório, e a barrinha embaixo mostra o que está tocando em qualquer tela.
import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Animated, ActivityIndicator, Image, Alert, Platform, ToastAndroid, useWindowDimensions } from 'react-native';
import { Text } from '../responsive';
import { Ionicons } from '@expo/vector-icons';
import Floating from './Floating';
import { radioNow, onRadioNow, setRadioNow, playRadio, stopRadio, resolveStream, loadRadios, radioOf, onRadios, radioEnded, allRadios, isFollowing, toggleFollow } from '../radio';
import { stationCat, openStation } from '../streamCats';
import { minimizeApp } from '../pip';
import { openArtist, trackById, artistGets, irParaMusicas, usePagePlayer } from '../music';
import { useStore } from '../store';
import { brl } from '../theme';
import { isVerified } from './BioGate';
import { FavHeart, PlaylistPlus } from './FavKit';
import { mostrarPlayer, esconderPlayer, onPlayerAcao, notifOk } from '../radioNotif';
import { favList, isFav, toggleFav, onFavs } from '../favorites';
import EstiloIcone from './EstiloIcone';

loadRadios(); // rádios indexadas guardadas no celular

let EV = null;
try {
  EV = require('expo-video');
} catch (e) {}

// Rádio indexada de uma empresa (atualiza quando ela muda a URL).
export function useRadioOf(storeId) {
  const [r, setR] = useState(radioOf(storeId));
  useEffect(() => {
    setR(radioOf(storeId));
    return onRadios(() => setR(radioOf(storeId)));
  }, [storeId]);
  return r;
}

export function useRadioNow() {
  const [n, setN] = useState(radioNow());
  useEffect(() => onRadioNow(setN), []);
  return n;
}

// Logo da estação: a imagem que a rádio/TV mandou ou, sem ela, o ícone na cor da categoria.
// logo pode ser um endereço (foto enviada) ou uma imagem do próprio app (require).
// Logo da estação: imagem do próprio app (no celular vira número; no site, um objeto com "uri"),
// ou endereço de internet (texto). Antes o site embrulhava o objeto de novo e a logo sumia.
export const logoSource = (logo) => (!logo ? null : typeof logo === 'number' ? logo : typeof logo === 'object' ? (logo.uri || logo.default ? { uri: logo.uri || logo.default } : null) : { uri: logo });
export const logoUri = (logo) => {
  if (!logo) return undefined;
  if (typeof logo === 'string') return logo;
  if (typeof logo === 'object' && (logo.uri || logo.default)) return logo.uri || logo.default;
  try {
    return Image.resolveAssetSource(logo).uri;
  } catch (e) {
    return undefined;
  }
};
export function StationLogo({ s, kind = 'radio', size = 58, radius = 16 }) {
  const cat = stationCat(kind, s);
  const src = logoSource(s && s.logo);
  return (
    <View style={{ width: size, height: size, borderRadius: radius, overflow: 'hidden', backgroundColor: cat.tint + '22', alignItems: 'center', justifyContent: 'center' }}>
      {src ? (
        <Image source={src} style={{ width: size, height: size }} resizeMode="cover" />
      ) : s && s.track ? (
        // Música sem capa: o símbolo do estilo (não a notinha igual para tudo).
        <EstiloIcone genero={s.genre} size={size} radius={radius} />
      ) : (
        <Text style={{ fontSize: size * 0.5 }}>{(s && s.emoji) || cat.emoji}</Text>
      )}
    </View>
  );
}

// Parar na hora, direto no player (fechar a janelinha com o app em segundo plano).
let livePlayer = null;
export function hardStopRadio() {
  try {
    if (livePlayer) {
      livePlayer.pause();
      livePlayer.showNowPlayingNotification = false;
      livePlayer.staysActiveInBackground = false;
    }
  } catch (e) {}
}

// Pausar e continuar (player da página de Músicas): o som para sem perder a música.
export function pauseRadio() {
  try {
    if (livePlayer) livePlayer.pause();
  } catch (e) {}
  setRadioNow({ status: 'pausado' });
}
export function resumeRadio() {
  const now = radioNow();
  if (!now.radio) return;
  try {
    if (livePlayer) {
      livePlayer.play();
      return setRadioNow({ status: 'carregando' });
    }
  } catch (e) {}
  playRadio(now.radio);
}

// Story com música: a rádio/música que estava tocando dá uma pausa enquanto o story toca
// e volta sozinha quando ele fecha (como nos outros apps, um som de cada vez).
let heldByStory = false;
export function holdRadio(on) {
  try {
    if (!livePlayer) return;
    if (on) {
      if (livePlayer.playing) {
        livePlayer.pause();
        heldByStory = true;
      }
    } else if (heldByStory) {
      heldByStory = false;
      if (radioNow().status !== 'parado') livePlayer.play();
    }
  } catch (e) {}
}

// Microfone ocupado (ditado, assistente, ligação): a rádio/música pausa e volta quando liberar.
let heldByMic = false;
export function micHoldRadio(on) {
  try {
    if (!livePlayer) return;
    if (on) {
      if (livePlayer.playing) {
        livePlayer.pause();
        heldByMic = true;
      }
    } else if (heldByMic) {
      heldByMic = false;
      if (radioNow().status !== 'parado') livePlayer.play();
    }
  } catch (e) {}
}

function Host() {
  const n = useRadioNow();
  const player = EV.useVideoPlayer(null, (p) => {
    p.staysActiveInBackground = true; // continua tocando com a tela bloqueada
    // Controle na barra de notificações: o nosso (com favoritar, próxima e fechar) quando o APK tem;
    // senão, o do próprio player.
    p.showNowPlayingNotification = !notifOk();
  });
  const last = useRef(null);
  useEffect(() => {
    livePlayer = player;
    return () => {
      if (livePlayer === player) livePlayer = null;
    };
  }, [player]);
  useEffect(() => {
    const a = player.addListener('statusChange', (e) => {
      const s = e && e.status;
      if (s === 'error') setRadioNow({ status: 'erro', error: 'Não consegui tocar esta rádio. Confira a URL do streaming ou a internet.' });
      else if (s === 'loading' && radioNow().status !== 'parado') setRadioNow({ status: 'carregando' });
    });
    const b = player.addListener('playingChange', (e) => {
      if (e && e.isPlaying) setRadioNow({ status: 'tocando', error: null });
    });
    // A música chegou ao fim: passa para a próxima da fila (rádio ao vivo não termina).
    // Fechar a música (X) para tudo: o player avisa "terminou" ao ser esvaziado, e isso não pode
    // virar "passar para a próxima". Só passa sozinho quando a faixa termina de verdade, tocando.
    const c = player.addListener('playToEnd', () => {
      const now = radioNow();
      if (now.status !== 'tocando' || Date.now() - (now.req || 0) < 1500) return;
      if (now.radio && now.radio.track) radioEnded();
    });
    return () => (a.remove(), b.remove(), c.remove());
  }, [player]);
  useEffect(() => {
    if (!n.req || n.req === last.current) return;
    last.current = n.req;
    if (n.status === 'parado') {
      // Fechar de verdade: para o som, tira o controle da barra de notificações e libera o segundo plano.
      try {
        player.pause();
        player.showNowPlayingNotification = false;
        player.staysActiveInBackground = false;
        player.replace(null);
      } catch (e) {}
      return;
    }
    if (!n.radio) return;
    let alive = true;
    resolveStream(n.radio.url).then((uri) => {
      if (!alive) return;
      try {
        player.staysActiveInBackground = true;
        player.showNowPlayingNotification = !notifOk();
        player.replace({ uri, metadata: { title: n.radio.name, artist: n.radio.track || n.radio.anuncio ? n.radio.artist || 'Música no Realyz' : 'Rádio no Realyz', artwork: logoUri(n.radio.logo) } });
        // Trecho de anúncio: começa no segundo escolhido pelo artista.
        if (n.radio.start) player.currentTime = n.radio.start;
        player.play();
      } catch (e) {
        setRadioNow({ status: 'erro', error: 'Não consegui tocar esta rádio.' });
      }
    });
    return () => {
      alive = false;
    };
  }, [n.req]);

  // Player na barra de notificações: acompanha o que está tocando (e se está nos favoritos).
  const [, favTick] = useState(0);
  useEffect(() => onFavs(() => favTick((x) => x + 1)), []);
  const track = !!(n.radio && n.radio.track);
  const favNow = !!(n.radio && isFav(track ? 'music' : 'radio', n.radio.id));
  useEffect(() => {
    if (!n.radio || n.status === 'parado') return esconderPlayer();
    mostrarPlayer({
      title: n.radio.name,
      subtitle: track ? n.radio.artist || 'Música no Realyz' : n.status === 'carregando' ? 'Conectando…' : n.status === 'erro' ? 'Sem sinal agora' : 'Rádio no Realyz · ao vivo',
      playing: n.status !== 'pausado',
      fav: favNow,
      art: logoUri(n.radio.logo) || '',
    });
  }, [n.status, n.radio && n.radio.id, favNow]);
  // Toques no player da notificação.
  const acaoRef = useRef(null);
  acaoRef.current = (a) => {
    const now = radioNow();
    if (!now.radio) return a === 'close' ? esconderPlayer() : null;
    if (a === 'close') return stopRadio();
    if (a === 'pause') {
      try {
        player.pause();
      } catch (e) {}
      return setRadioNow({ status: 'pausado' });
    }
    if (a === 'play') {
      try {
        player.play();
      } catch (e) {}
      return setRadioNow({ status: 'carregando' });
    }
    if (a === 'fav') return toggleFav(now.radio.track ? 'music' : 'radio', now.radio);
    if (a === 'next') return proximaRadio();
  };
  useEffect(() => onPlayerAcao((a) => acaoRef.current && acaoRef.current(a)), []);
  useEffect(() => () => esconderPlayer(), []);
  return null;
}

// Próxima: na música, a próxima da fila; na rádio, a próxima dos favoritos (ou da lista, sem favoritos).
export function proximaRadio() {
  const now = radioNow();
  if (!now.radio) return;
  if (now.radio.track) return radioEnded();
  const todas = allRadios();
  const favs = favList('radio')
    .map((f) => todas.find((r) => r.id === f.id))
    .filter(Boolean);
  const lista = favs.length ? favs : todas;
  if (!lista.length) return;
  const i = lista.findIndex((r) => r.id === now.radio.id);
  const prox = lista[(i + 1) % lista.length];
  if (prox && prox.id !== now.radio.id) playRadio(prox);
}

// Montado uma vez no App.
export function RadioHost() {
  if (Platform.OS === 'web') return <WebHost />;
  if (!EV) return null;
  return <Host />;
}

// No site: o player de áudio do próprio navegador. (O player de vídeo, sem uma tela de vídeo
// aberta, ficava só "carregando" no navegador.)
function WebHost() {
  const n = useRadioNow();
  const last = useRef(null);
  const audio = useRef(null);
  if (!audio.current && typeof window !== 'undefined' && window.Audio) audio.current = new window.Audio();
  useEffect(() => {
    const el = audio.current;
    if (!el) return;
    el.preload = 'none';
    // O que os outros pedem para este player (pausar no story, parar ao fechar) também vale aqui.
    livePlayer = {
      pause: () => el.pause(),
      play: () => el.play().catch(() => {}),
      get playing() {
        return !el.paused;
      },
    };
    const onPlaying = () => setRadioNow({ status: 'tocando', error: null });
    const onWaiting = () => radioNow().status !== 'parado' && setRadioNow({ status: 'carregando' });
    const onError = () => {
      if (radioNow().status === 'parado') return;
      const url = (radioNow().radio && radioNow().radio.url) || '';
      setRadioNow({
        status: 'erro',
        error: /^http:/i.test(url) && window.location.protocol === 'https:'
          ? 'Esta rádio só toca no app: o link dela não é seguro (sem https) e o navegador bloqueia.'
          : 'Não consegui tocar esta rádio. Confira a URL do streaming ou a internet.',
      });
    };
    const onEnded = () => {
      const now = radioNow();
      if (now.status !== 'tocando' || Date.now() - (now.req || 0) < 1500) return;
      if (now.radio && now.radio.track) radioEnded();
    };
    el.addEventListener('playing', onPlaying);
    el.addEventListener('waiting', onWaiting);
    el.addEventListener('error', onError);
    el.addEventListener('ended', onEnded);
    // Botão de mídia no topo do navegador (Chrome/Edge: o ícone de nota perto da barra de endereço;
    // também as teclas de mídia do teclado): tocar, pausar, próxima e anterior em qualquer aba.
    const ms = typeof navigator !== 'undefined' && navigator.mediaSession;
    const acao = (nome, fn) => {
      try {
        ms && ms.setActionHandler(nome, fn);
      } catch (e) {}
    };
    if (ms) {
      acao('play', () => resumeRadio());
      acao('pause', () => pauseRadio());
      acao('stop', () => stopRadio());
      acao('nexttrack', () => {
        const r = radioNow().radio;
        if (r && r.track) require('../music').nextTrack(r);
      });
      acao('previoustrack', () => {
        const r = radioNow().radio;
        if (r && r.track) require('../music').prevTrack(r);
      });
    }
    return () => {
      el.removeEventListener('playing', onPlaying);
      el.removeEventListener('waiting', onWaiting);
      el.removeEventListener('error', onError);
      el.removeEventListener('ended', onEnded);
      el.pause();
      livePlayer = null;
    };
  }, []);
  // Aba do navegador e botão de mídia do topo acompanham o que está tocando.
  useEffect(() => {
    const r = n.radio;
    const tocando = r && n.status !== 'parado' && n.status !== 'erro';
    require('../tituloAba').tocandoNaAba('musica', tocando ? `${r.name}${r.track && r.artist ? ` · ${r.artist}` : ''}` : null);
    try {
      if (navigator.mediaSession) navigator.mediaSession.playbackState = !tocando ? 'none' : n.status === 'pausado' ? 'paused' : 'playing';
    } catch (e) {}
  }, [n.status, n.radio && n.radio.id]);
  useEffect(() => {
    const el = audio.current;
    if (!el || !n.req || n.req === last.current) return;
    last.current = n.req;
    if (n.status === 'parado') {
      el.pause();
      el.removeAttribute('src');
      el.load();
      return;
    }
    if (!n.radio) return;
    let alive = true;
    resolveStream(n.radio.url).then((uri) => {
      if (!alive) return;
      el.src = uri;
      // Trecho de anúncio: começa no segundo escolhido pelo artista.
      if (n.radio.start) {
        const pular = () => { try { el.currentTime = n.radio.start; } catch (e) {} el.removeEventListener('loadedmetadata', pular); };
        el.addEventListener('loadedmetadata', pular);
      }
      try {
        if (navigator.mediaSession && window.MediaMetadata) {
          const art = logoUri(n.radio.logo);
          navigator.mediaSession.metadata = new window.MediaMetadata({
            title: n.radio.name,
            artist: n.radio.track ? n.radio.artist || 'Música no Realyz' : 'Rádio no Realyz',
            artwork: art ? [{ src: art }] : [],
          });
        }
      } catch (e) {}
      el.play().catch((e) => {
        if (!alive || radioNow().status === 'parado') return;
        if (e && e.name === 'NotAllowedError') setRadioNow({ status: 'erro', error: 'Toque no play de novo para o navegador liberar o som.' });
        else el.dispatchEvent(new Event('error'));
      });
    });
    return () => {
      alive = false;
    };
  }, [n.req]);
  return null;
}

function LiveDot() {
  const a = useRef(new Animated.Value(0.3)).current;
  useEffect(() => {
    const l = Animated.loop(Animated.sequence([
      Animated.timing(a, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(a, { toValue: 0.3, duration: 600, useNativeDriver: true }),
    ]));
    l.start();
    return () => l.stop();
  }, []);
  return <Animated.View style={[st.dot, { opacity: a }]} />;
}

// Ondinhas que mexem enquanto toca.
function Bars({ on }) {
  const v = [useRef(new Animated.Value(0.3)).current, useRef(new Animated.Value(0.6)).current, useRef(new Animated.Value(0.4)).current, useRef(new Animated.Value(0.8)).current];
  useEffect(() => {
    if (!on) return;
    const ls = v.map((x, i) => Animated.loop(Animated.sequence([
      Animated.timing(x, { toValue: 1, duration: 300 + i * 90, useNativeDriver: true }),
      Animated.timing(x, { toValue: 0.25, duration: 300 + i * 70, useNativeDriver: true }),
    ])));
    ls.forEach((l) => l.start());
    return () => ls.forEach((l) => l.stop());
  }, [on]);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 22 }}>
      {v.map((x, i) => <Animated.View key={i} style={[st.bar, { transform: [{ scaleY: on ? x : 0.25 }] }]} />)}
    </View>
  );
}

// Cartão grande do player (página da rádio e diretório).
export function RadioCard({ radio, dark, noOpen, extra }) {
  const n = useRadioNow();
  const mine = n.radio && n.radio.id === radio.id && n.status !== 'parado';
  const playing = mine && n.status === 'tocando';
  const loading = mine && n.status === 'carregando';
  const err = mine && n.status === 'erro';
  const toggle = () => (mine && !err ? stopRadio() : playRadio(radio));
  return (
    <View style={[st.card, dark && st.cardDark]}>
      {/* Logo e nome: tocar abre o perfil da rádio */}
      <TouchableOpacity disabled={noOpen} onPress={() => openStation('radio', radio.id)} activeOpacity={0.8} accessibilityLabel={`Abrir o perfil de ${radio.name}`}>
        <StationLogo s={radio} />
      </TouchableOpacity>
      <TouchableOpacity disabled={noOpen} onPress={() => openStation('radio', radio.id)} activeOpacity={0.8} style={{ flex: 1, marginLeft: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <LiveDot />
          <Text style={st.live}>AO VIVO</Text>
          {radio.featured ? <Text style={st.featured}>  ★ PRINCIPAL</Text> : null}
          {radio.example ? <Text style={st.example}>  · exemplo</Text> : null}
        </View>
        <Text style={[st.name, dark && { color: '#fff' }]} numberOfLines={1}>{radio.name}{radio.verified ? ' ✓' : ''}</Text>
        <Text style={[st.meta, dark && { color: 'rgba(255,255,255,0.7)' }]} numberOfLines={1}>{[stationCat('radio', radio).label, radio.city].filter(Boolean).join(' · ')}</Text>
        {err ? <Text style={st.err}>{n.error}</Text> : null}
      </TouchableOpacity>
      {playing ? <Bars on /> : null}
      <FavHeart kind="radio" item={radio} size={22} color={dark ? '#fff' : '#7A7468'} style={{ marginLeft: 8, padding: 4 }} />
      {extra || null}
      <TouchableOpacity onPress={toggle} style={st.play} accessibilityLabel={mine && !err ? `Parar ${radio.name}` : `Tocar ${radio.name}`}>
        {loading ? <ActivityIndicator color="#fff" /> : <Ionicons name={mine && !err ? 'stop' : 'play'} size={24} color="#fff" style={!(mine && !err) ? { marginLeft: 3 } : null} />}
      </TouchableOpacity>
    </View>
  );
}

// Mini player das MÚSICAS (playlist, galeria, artista) em qualquer tela. Rádio ao vivo não tem
// barrinha dentro do app: o play/parar fica na página das rádios e a capa aparece só ao minimizar.
// Mostra a capa do CD/da música; tocar na capa, no nome ou no botão do artista abre o perfil dele.
// É flutuante: segure e arraste para mudar de lugar.
export function RadioMiniBar({ bottom }) {
  const n = useRadioNow();
  if (!n.radio || n.status === 'parado' || !n.radio.track) return null;
  const artist = () => n.radio.artist && openArtist(n.radio.artist);
  const miniTrack = trackById(n.radio.id) || { id: n.radio.id, title: n.radio.name, artist: n.radio.artist };
  return (
    <Floating place={{ left: 12, right: 84, bottom }} style={st.mini}>
      <TouchableOpacity onPress={artist} activeOpacity={0.8} accessibilityLabel={`Abrir o perfil de ${n.radio.artist || 'artista'}`}>
        <StationLogo s={n.radio} size={40} radius={8} />
      </TouchableOpacity>
      <TouchableOpacity style={{ flex: 1, marginLeft: 8 }} onPress={artist} activeOpacity={0.8}>
        <Text style={st.miniName} numberOfLines={1}>{n.radio.name}</Text>
        <Text style={st.miniStatus} numberOfLines={1}>{n.status === 'carregando' ? 'Conectando…' : n.status === 'erro' ? 'Não foi possível tocar' : n.radio.artist || 'Tocando'}</Text>
      </TouchableOpacity>
      {n.radio.artist ? (
        <TouchableOpacity onPress={artist} style={st.miniBtn} hitSlop={6} accessibilityLabel="Perfil do artista">
          <Ionicons name="person-circle-outline" size={18} color="#1B1B1F" />
        </TouchableOpacity>
      ) : null}
      <FavHeart kind="music" item={miniTrack} size={16} color="#1B1B1F" style={st.miniBtn} hitSlop={6} />
      <PlaylistPlus track={miniTrack} size={18} color="#1B1B1F" style={st.miniBtn} hitSlop={6} />
      {/* Próxima: na música, a próxima da fila; na rádio, a próxima estação. */}
      <TouchableOpacity
        onPress={() => {
          if (n.radio.track) return radioEnded();
          const list = allRadios().filter((r) => r.url);
          if (list.length < 2) return;
          const i = Math.max(0, list.findIndex((r) => r.id === n.radio.id));
          playRadio(list[(i + 1) % list.length]);
        }}
        style={st.miniBtn}
        hitSlop={6}
        accessibilityLabel={n.radio.track ? 'Próxima música' : 'Próxima rádio'}
      >
        <Ionicons name="play-skip-forward" size={16} color="#1B1B1F" />
      </TouchableOpacity>
      {/* Minimizar: o Realyz sai da frente e a capa fica numa janelinha; a música continua. */}
      <TouchableOpacity onPress={() => minimizeApp('radio')} style={st.miniBtn} hitSlop={6} accessibilityLabel="Minimizar: continuar ouvindo com a tela livre">
        <Ionicons name="remove" size={18} color="#1B1B1F" />
      </TouchableOpacity>
      {/* Fechar: encerra a música. */}
      <TouchableOpacity onPress={stopRadio} style={[st.miniBtn, st.miniClose]} hitSlop={8} accessibilityLabel="Fechar a música">
        <Ionicons name="close" size={18} color="#fff" />
      </TouchableOpacity>
    </Floating>
  );
}

// Playerzinho bem pequeno logo abaixo do cabeçalho, centralizado na tela: pretinho com borda dourada
// e um pedacinho da logo da rádio ou da capa da música. Segure e arraste para levar a outro lugar.
//  - Rádio ao vivo: tocar na logo abre a rádio; X para o som.
//  - Música: tocar na capa abre o perfil do artista; ⏭ passa para a próxima; X fecha a música.
export function RadioHeadChip({ top, left }) {
  const n = useRadioNow();
  const { state, dispatch } = useStore();
  const win = useWindowDimensions();
  // Largura do playerzinho (muda entre rádio e música) para abrir sempre no meio da tela.
  const [w, setW] = useState(0);
  if (!n.radio || n.status === 'parado') return null;
  const track = !!n.radio.track;
  // Música à venda que a pessoa ainda não tem: o "+" pequenininho só põe no carrinho.
  // A compra é confirmada depois, no carrinho (lá dá para ouvir a música mais uma vez).
  const t = track ? trackById(n.radio.id) : null;
  const forSale = !!(t && t.price && !t.mine && !(state.boughtMedia || {})[t.id]);
  const inCart = !!(t && (state.musicCart || []).some((x) => x.id === t.id));
  const buy = () => {
    if (!isVerified(state)) return dispatch({ type: 'BIO_GATE' });
    if (inCart) return dispatch({ type: 'OPEN_CART' });
    dispatch({ type: 'ADD_MUSIC_CART', track: { id: t.id, price: t.price, title: t.title, artist: t.artist } });
    const msg = `"${t.title}" foi para o carrinho · confirme a compra lá`;
    if (Platform.OS === 'android') ToastAndroid.show(msg, ToastAndroid.SHORT);
  };
  const open = () => (track ? n.radio.artist && openArtist(n.radio.artist) : openStation('radio', n.radio.id));
  const favItem = track ? t || { id: n.radio.id, title: n.radio.name, artist: n.radio.artist, cover: typeof n.radio.logo === 'string' ? n.radio.logo : null } : n.radio;
  return (
    <Floating place={{ left: left != null ? left : Math.max(8, (win.width - (w || 150)) / 2), top }} style={st.chip}>
      <View onLayout={(e) => setW(Math.round(e.nativeEvent.layout.width) + CHIP_PAD)} style={{ flexDirection: 'row', alignItems: 'center' }}>
      <TouchableOpacity onPress={open} activeOpacity={0.8} style={{ flexDirection: 'row', alignItems: 'center' }} accessibilityLabel={track ? `${n.radio.name}, de ${n.radio.artist}. Ver o artista` : `${n.radio.name} tocando. Abrir a rádio`}>
        <View style={[st.chipLogo, track && { borderRadius: 6 }]}>
          <StationLogo s={n.radio} size={24} radius={track ? 6 : 12} />
        </View>
        {n.status === 'tocando' ? (
          <View style={{ transform: [{ scale: 0.55 }], marginHorizontal: -4 }}>
            <Bars on />
          </View>
        ) : n.status === 'carregando' ? (
          <ActivityIndicator size="small" color={GOLD} style={{ marginHorizontal: 4, transform: [{ scale: 0.7 }] }} />
        ) : (
          <Ionicons name={n.status === 'pausado' ? 'pause' : 'alert-circle'} size={14} color={n.status === 'pausado' ? GOLD : '#E5484D'} style={{ marginHorizontal: 4 }} />
        )}
      </TouchableOpacity>
      {forSale ? (
        <TouchableOpacity onPress={buy} hitSlop={8} style={st.chipBuy} accessibilityLabel={inCart ? `${t.title} já está no carrinho. Abrir carrinho` : `Pôr ${t.title} no carrinho, ${brl(t.price)}`}>
          <Ionicons name="cart" size={11} color="#0E0E10" />
          <Ionicons name={inCart ? 'checkmark' : 'add'} size={10} color="#0E0E10" style={{ marginLeft: -1 }} />
        </TouchableOpacity>
      ) : null}
      {/* Favoritar (coração) e, na música, o "+" para pôr numa playlist. */}
      <FavHeart kind={track ? 'music' : 'radio'} item={favItem} size={13} color={GOLD} style={st.chipX} hitSlop={6} />
      {track ? <PlaylistPlus track={favItem} size={15} color={GOLD} style={st.chipX} hitSlop={6} /> : null}
      {track ? (
        <TouchableOpacity onPress={radioEnded} hitSlop={8} style={st.chipX} accessibilityLabel="Próxima música">
          <Ionicons name="play-skip-forward" size={12} color={GOLD} />
        </TouchableOpacity>
      ) : null}
      <TouchableOpacity onPress={stopRadio} hitSlop={8} style={st.chipX} accessibilityLabel={track ? 'Fechar a música' : `Parar ${n.radio.name}`}>
        <Ionicons name="close" size={13} color={GOLD} />
      </TouchableOpacity>
      </View>
    </Floating>
  );
}

// Player no cabeçalho, ao lado da logo do Realyz, no espaço livre entre a logo e os botões (nunca por
// cima de nada: ocupa só o espaço que sobra e esconde os botões menos importantes se faltar lugar).
//   Rádio: logo (abre a rádio) · curtir (coração) · seguir · fechar.
//   Música: capa (abre o artista) · curtir · próxima · fechar.
export function RadioHeaderSlot() {
  const n = useRadioNow();
  const { dispatch } = useStore();
  const [livre, setLivre] = useState(0);
  const [, tick] = useState(0);
  const pp = usePagePlayer();
  // Música com o player da página de Músicas aberto: ela fica lá; aqui só aparece ao minimizar.
  const naPagina = !!(n.radio && n.radio.track && pp.on && !pp.min);
  // Música e rádio agora ficam na barrinha dourada de baixo (MusicFloat): o cabeçalho fica livre.
  const playing = false && !!(n.radio && n.status !== 'parado') && !naPagina;
  const track = playing && !!n.radio.track;
  const t = track ? trackById(n.radio.id) : null;
  const open = () => (track ? n.radio.artist && openArtist(n.radio.artist) : openStation('radio', n.radio.id));
  const favItem = !playing ? null : track ? t || { id: n.radio.id, title: n.radio.name, artist: n.radio.artist, cover: typeof n.radio.logo === 'string' ? n.radio.logo : null } : n.radio;
  const seguindo = playing && !track && isFollowing(n.radio.id);
  // Cabe o quê? logo + fechar sempre; depois seguir/próxima e curtir, se tiver lugar.
  const cabe = (px) => livre >= px;
  return (
    <View style={{ flex: 1, minWidth: 0, marginHorizontal: 6, alignItems: 'flex-start', justifyContent: 'center' }} onLayout={(e) => setLivre(Math.floor(e.nativeEvent.layout.width))}>
      {playing && livre >= 64 ? (
        <View style={[st.chip, { elevation: 0, maxWidth: livre }]}>
          <TouchableOpacity onPress={open} activeOpacity={0.8} style={{ flexDirection: 'row', alignItems: 'center' }} accessibilityLabel={track ? `${n.radio.name}, de ${n.radio.artist}. Ver o artista` : `${n.radio.name} tocando. Abrir a rádio`}>
            <View style={[st.chipLogo, track && { borderRadius: 6 }]}>
              <StationLogo s={n.radio} size={24} radius={track ? 6 : 12} />
            </View>
            {n.status === 'tocando' ? (
              <View style={{ transform: [{ scale: 0.55 }], marginHorizontal: -4 }}>
                <Bars on />
              </View>
            ) : n.status === 'carregando' ? (
              <ActivityIndicator size="small" color={GOLD} style={{ marginHorizontal: 2, transform: [{ scale: 0.6 }] }} />
            ) : (
              <Ionicons name={n.status === 'pausado' ? 'pause' : 'alert-circle'} size={14} color={n.status === 'pausado' ? GOLD : '#E5484D'} style={{ marginHorizontal: 3 }} />
            )}
          </TouchableOpacity>
          {cabe(110) ? <FavHeart kind={track ? 'music' : 'radio'} item={favItem} size={13} color={GOLD} style={st.chipX} hitSlop={6} /> : null}
          {!track && cabe(88) ? (
            <TouchableOpacity onPress={() => (toggleFollow(n.radio.id), tick((x) => x + 1))} hitSlop={6} style={[st.chipX, seguindo && { backgroundColor: GOLD }]} accessibilityLabel={seguindo ? `Deixar de seguir ${n.radio.name}` : `Seguir ${n.radio.name}`}>
              <Ionicons name={seguindo ? 'checkmark' : 'person-add'} size={11} color={seguindo ? '#0E0E10' : GOLD} />
            </TouchableOpacity>
          ) : null}
          {track && cabe(132) ? (
            <TouchableOpacity onPress={() => irParaMusicas(dispatch)} hitSlop={6} style={st.chipX} accessibilityLabel="Ir para a página das Músicas">
              <Ionicons name="musical-notes" size={12} color={GOLD} />
            </TouchableOpacity>
          ) : null}
          {track && cabe(88) ? (
            <TouchableOpacity onPress={radioEnded} hitSlop={8} style={st.chipX} accessibilityLabel="Próxima música">
              <Ionicons name="play-skip-forward" size={12} color={GOLD} />
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity onPress={stopRadio} hitSlop={8} style={st.chipX} accessibilityLabel={track ? 'Fechar a música' : `Parar ${n.radio.name}`}>
            <Ionicons name="close" size={13} color={GOLD} />
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}

// Computador (site): playerzinho fixo no menu da esquerda. A rádio continua tocando ao trocar de aba,
// e aqui dá para ver o que está tocando, curtir, seguir, parar e abrir a rádio. Não fica por cima de nada.
export function DeskRadioPlayer() {
  const n = useRadioNow();
  const { dispatch } = useStore();
  const [, tick] = useState(0);
  if (!n.radio || n.status === 'parado') return null;
  const track = !!n.radio.track;
  const t = track ? trackById(n.radio.id) : null;
  const open = () => (track ? n.radio.artist && openArtist(n.radio.artist) : openStation('radio', n.radio.id));
  const favItem = track ? t || { id: n.radio.id, title: n.radio.name, artist: n.radio.artist, cover: typeof n.radio.logo === 'string' ? n.radio.logo : null } : n.radio;
  const seguindo = !track && isFollowing(n.radio.id);
  return (
    <View style={st.desk}>
      <TouchableOpacity onPress={open} activeOpacity={0.85} style={{ flexDirection: 'row', alignItems: 'center' }} accessibilityLabel={track ? `${n.radio.name}, de ${n.radio.artist}. Ver o artista` : `${n.radio.name} tocando. Abrir a rádio`}>
        <View style={[st.deskLogo, track && { borderRadius: 10 }]}>
          <StationLogo s={n.radio} size={44} radius={track ? 10 : 22} />
        </View>
        <View style={{ flex: 1, marginLeft: 10, minWidth: 0 }}>
          <Text style={st.deskTag} numberOfLines={1}>{n.status === 'carregando' ? 'CONECTANDO…' : n.status === 'pausado' ? 'PAUSADO' : n.status === 'tocando' ? (track ? 'TOCANDO' : '🔴 AO VIVO') : 'SEM SINAL'}</Text>
          <Text style={st.deskName} numberOfLines={1}>{n.radio.name}</Text>
          {track && n.radio.artist ? <Text style={st.deskSub} numberOfLines={1}>{n.radio.artist}</Text> : null}
        </View>
        {n.status === 'tocando' ? (
          <View style={{ transform: [{ scale: 0.7 }] }}>
            <Bars on />
          </View>
        ) : n.status === 'carregando' ? (
          <ActivityIndicator size="small" color={GOLD} />
        ) : null}
      </TouchableOpacity>
      <View style={st.deskRow}>
        <FavHeart kind={track ? 'music' : 'radio'} item={favItem} size={16} color={GOLD} style={st.deskBtn} hitSlop={6} />
        {!track ? (
          <TouchableOpacity onPress={() => (toggleFollow(n.radio.id), tick((x) => x + 1))} style={[st.deskBtn, seguindo && { backgroundColor: GOLD }]} accessibilityLabel={seguindo ? `Deixar de seguir ${n.radio.name}` : `Seguir ${n.radio.name}`}>
            <Ionicons name={seguindo ? 'checkmark' : 'person-add'} size={14} color={seguindo ? '#0E0E10' : GOLD} />
          </TouchableOpacity>
        ) : (
          <>
            <TouchableOpacity onPress={() => irParaMusicas(dispatch)} style={st.deskBtn} accessibilityLabel="Ir para a página das Músicas">
              <Ionicons name="musical-notes" size={14} color={GOLD} />
            </TouchableOpacity>
            <TouchableOpacity onPress={radioEnded} style={st.deskBtn} accessibilityLabel="Próxima música">
              <Ionicons name="play-skip-forward" size={15} color={GOLD} />
            </TouchableOpacity>
          </>
        )}
        <TouchableOpacity onPress={stopRadio} style={[st.deskBtn, st.deskStop]} accessibilityLabel={track ? 'Parar a música' : `Parar ${n.radio.name}`}>
          <Ionicons name="stop" size={15} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

// Dentro da janelinha (app minimizado): só a logo grande, o nome e o AO VIVO, como no YouTube.
export function RadioPipView() {
  const n = useRadioNow();
  if (!n.radio || n.status === 'parado') return null;
  return (
    <View style={st.pip}>
      <StationLogo s={n.radio} size={92} radius={14} />
      <View style={{ flex: 1, marginLeft: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <LiveDot />
          <Text style={[st.live, { fontSize: 10 }]}>{n.radio.track ? 'TOCANDO' : 'AO VIVO'}</Text>
        </View>
        <Text style={st.pipName} numberOfLines={2}>{n.radio.name}</Text>
        {n.status === 'tocando' ? <Bars on /> : <Text style={[st.miniStatus, { color: 'rgba(255,255,255,0.7)' }]}>Conectando…</Text>}
      </View>
    </View>
  );
}

const GOLD = '#F5C331';
// Respiro do chip em volta do conteúdo: paddingLeft 3 + paddingRight 4 + borda 1,5 dos dois lados.
const CHIP_PAD = 10;
const st = StyleSheet.create({
  desk: { backgroundColor: '#0E0E10', borderRadius: 16, padding: 12, marginTop: 10, borderWidth: 1.5, borderColor: GOLD },
  deskLogo: { width: 44, height: 44, borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(245,195,49,0.6)' },
  deskTag: { color: GOLD, fontWeight: '800', fontSize: 10.5, letterSpacing: 0.5 },
  deskName: { color: '#fff', fontWeight: '800', fontSize: 14, marginTop: 1 },
  deskSub: { color: 'rgba(255,255,255,0.65)', fontSize: 12 },
  deskRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginTop: 10 },
  deskBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(245,195,49,0.5)', marginLeft: 8 },
  deskStop: { backgroundColor: '#E5484D', borderColor: '#E5484D' },
  chip: { flexDirection: 'row', alignItems: 'center', height: 32, paddingLeft: 3, paddingRight: 4, borderRadius: 16, backgroundColor: '#0E0E10', borderWidth: 1.5, borderColor: GOLD, elevation: 6 },
  chipLogo: { width: 24, height: 24, borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(245,195,49,0.6)' },
  chipBuy: { flexDirection: 'row', alignItems: 'center', height: 20, paddingHorizontal: 5, borderRadius: 10, backgroundColor: GOLD, marginLeft: 3 },
  chipX: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginLeft: 3 },
  featured: { color: '#A8843A', fontWeight: '800', fontSize: 11 },
  miniClose: { backgroundColor: 'rgba(229,72,77,0.9)', width: 32, height: 32, borderRadius: 16 },
  pip: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 9999, elevation: 99, backgroundColor: '#111114', flexDirection: 'row', alignItems: 'center', padding: 10 },
  pipName: { color: '#fff', fontWeight: '800', fontSize: 15, marginTop: 2, marginBottom: 4 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 18, padding: 12, borderWidth: 1, borderColor: '#EFE6CC', marginBottom: 10 },
  cardDark: { backgroundColor: 'rgba(255,255,255,0.08)', borderColor: 'rgba(226,182,73,0.35)' },
  logo: { width: 58, height: 58, borderRadius: 16, backgroundColor: '#F6EBCB', alignItems: 'center', justifyContent: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#E5484D', marginRight: 5 },
  live: { color: '#E5484D', fontWeight: '800', fontSize: 11, letterSpacing: 0.5 },
  example: { color: '#9A927F', fontSize: 11 },
  name: { fontWeight: '800', fontSize: 16, color: '#1B1B1F', marginTop: 2 },
  meta: { color: '#7A7468', fontSize: 12, marginTop: 1 },
  err: { color: '#E5484D', fontSize: 12, marginTop: 4 },
  play: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#A8843A', alignItems: 'center', justifyContent: 'center', marginLeft: 10 },
  bar: { width: 4, height: 22, borderRadius: 2, backgroundColor: '#A8843A', marginHorizontal: 1.5 },
  // Barrinha clara (sem fundo preto), com borda dourada.
  mini: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFDF7', borderWidth: 1, borderColor: '#EAD7A4', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8, elevation: 6, shadowColor: '#8A6208', shadowOpacity: 0.15, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  miniName: { color: '#1B1B1F', fontWeight: '800', fontSize: 13 },
  miniStatus: { color: '#7A7468', fontSize: 11 },
  miniBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#F6EDD6', alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
});
