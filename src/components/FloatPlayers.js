// Players flutuantes do Realyz (montados uma vez no App, por cima de qualquer tela):
//  - TvFloat: o canal de TV da aba Stream numa janelinha. Segure e arraste para mudar de canto.
//    O botão de janela (ou sair do app com o canal tocando) passa o vídeo para o
//    picture-in-picture do Android: ele continua num canto da tela, por cima dos outros apps.
//  - LiveFloat: a live que a pessoa minimizou, numa janelinha; um toque abre de novo.
// (A rádio tem a barrinha dela em RadioKit.js, que também é flutuante.)
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Alert, useWindowDimensions, Platform } from 'react-native';
import { Text } from '../responsive';
import { Ionicons } from '@expo/vector-icons';
import Floating, { AlcaMover } from './Floating';
import { Photo } from './ui';
import EstiloIcone from './EstiloIcone';
import { useStore } from '../store';
import { tvNow, onTvNow, stopTv, playTv, allTvs, tvDocked, onTvDock, onTvFullAsk } from '../tv';
import { onRadioNow, radioNow, stopRadio } from '../radio';
import { usePipState, minimizeApp, useVideoRotate } from '../pip';
import { useBack } from '../back';
import { LiveStage } from './LiveVideo';
import { FavHeart, StreamerFav } from './FavKit';
import { LiveModal } from '../screens/cliente/home/Social';
import Brilho from './Brilho';

// expo-video só existe no APK novo: sem ele, a janela avisa em vez de fechar o app.
let EV = null;
try {
  EV = require('expo-video');
} catch (e) {}

export const tvVideoOk = !!EV; // o player de vídeo existe neste app

// A página da TV online está aberta (o canal toca no player do meio dela).
export function useTvDocked() {
  const [d, setD] = useState(tvDocked());
  useEffect(() => onTvDock(setD), []);
  return d;
}

export function useTvNow() {
  const [n, setN] = useState(tvNow());
  useEffect(() => onTvNow(setN), []);
  return n;
}

// Parar o canal na hora, direto no player (fechar a janelinha com o app em segundo plano).
let tvPlayer = null;
export function hardStopTv() {
  try {
    if (tvPlayer) {
      tvPlayer.pause();
      tvPlayer.showNowPlayingNotification = false;
      tvPlayer.staysActiveInBackground = false;
    }
  } catch (e) {}
}

// Microfone ocupado (ditado, assistente, ligação): o canal pausa e volta quando liberar.
let tvHeldByMic = false;
export function micHoldTv(on) {
  try {
    if (!tvPlayer) return;
    if (on) {
      if (tvPlayer.playing) {
        tvPlayer.pause();
        tvHeldByMic = true;
      }
    } else if (tvHeldByMic) {
      tvHeldByMic = false;
      if (tvNow().channel) tvPlayer.play();
    }
  } catch (e) {}
}

// O vídeo do canal. Trocar de canal remonta o player (key = id do canal).
export function TvVideo({ channel, viewRef, ctl, onPlaying, onFail }) {
  const player = EV.useVideoPlayer({ uri: channel.url, metadata: { title: channel.name, artist: channel.kind === 'clipe' ? 'Clipe no Realyz' : 'TV no Realyz' } }, (p) => {
    p.staysActiveInBackground = true; // o som continua se a pessoa sair do app
    p.showNowPlayingNotification = true; // controle na barra de notificações
    p.play();
  });
  useEffect(() => {
    const a = player.addListener('statusChange', (e) => e && e.status === 'error' && onFail());
    const b = player.addListener('playingChange', (e) => onPlaying(!!(e && e.isPlaying)));
    return () => (a.remove(), b.remove());
  }, [player]);
  useEffect(() => {
    tvPlayer = player;
    return () => {
      if (tvPlayer === player) tvPlayer = null;
    };
  }, [player]);
  // Pausar e continuar pelo botão da janela.
  useEffect(() => {
    ctl.current = { toggle: () => (player.playing ? player.pause() : player.play()) };
    return () => {
      ctl.current = null;
    };
  }, [player]);
  return (
    <EV.VideoView
      ref={viewRef}
      player={player}
      style={StyleSheet.absoluteFill}
      contentFit="contain"
      nativeControls={false}
      allowsPictureInPicture={false}
      allowsFullscreen={false}
      // TextureView: o vídeo acompanha a janela quando ela é arrastada, aumentada ou vira a janelinha
      // por cima dos outros apps. Com o padrão (SurfaceView) a janelinha ficava preta.
      surfaceType="textureView"
    />
  );
}

export function TvFloat({ bottom = 150 }) {
  const n = useTvNow();
  const win = useWindowDimensions();
  const [ui, setUi] = useState(true); // controles à mostra (em tela cheia somem sozinhos)
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const view = useRef(null);
  const ctl = useRef(null);
  const ch = n.channel;
  useEffect(() => {
    setFailed(false);
    setPlaying(false);
  }, [ch && ch.id]);
  // Um som só por vez: se a rádio começar a tocar, a TV sai.
  useEffect(
    () =>
      onRadioNow((r) => {
        if (tvNow().channel && r.radio && (r.status === 'carregando' || r.status === 'tocando')) stopTv();
      }),
    [],
  );
  const inPip = usePipState();
  // Gira com o celular: deitou, tela cheia; levantou, volta para a janela. Botão de tela cheia deita na marra.
  const rot = useVideoRotate(!!ch);
  const full = rot.full;
  useBack(full, rot.exit); // voltar do celular sai da tela cheia
  // O player da página da TV pediu tela cheia: quem abre é esta janela (fica na raiz do app).
  const enterRef = useRef(rot.enter);
  enterRef.current = rot.enter;
  useEffect(() => onTvFullAsk(() => enterRef.current && enterRef.current()), []);
  // Na página da TV online o canal toca no player do meio; aqui só tela cheia e a janelinha do Android.
  const docked = useTvDocked() && !full && !inPip;
  useEffect(() => {
    setUi(true);
    if (!full) return undefined;
    const t = setTimeout(() => setUi(false), 3500);
    return () => clearTimeout(t);
  }, [full, ch && ch.id]);
  const ins = useSafeAreaInsets();
  if (!ch || docked) return null;
  const w = Math.round(Math.min(260, win.width * 0.62));
  const h = Math.round((w * 9) / 16);
  const showUi = !inPip && (!full || ui);
  // Tela cheia vai até o entalhe da câmera: os botões ficam fora dele, em qualquer celular.
  const side = full ? { paddingLeft: Math.max(18, ins.left), paddingRight: Math.max(18, ins.right) } : null;
  // Janelinha por cima dos outros apps: só o vídeo do canal (src/pip.js).
  // Minimizar: o Realyz sai da frente e o vídeo fica numa janelinha; o som continua.
  const pip = () => minimizeApp('tv');
  // Computador: pede a tela cheia do navegador já no clique (pedir depois, no efeito, o navegador pode recusar).
  const telaCheia = () => {
    if (Platform.OS === 'web' && typeof document !== 'undefined' && !full) {
      try {
        const el = document.documentElement;
        const pedir = el.requestFullscreen || el.webkitRequestFullscreen;
        if (pedir && !document.fullscreenElement) {
          const r = pedir.call(el);
          if (r && r.catch) r.catch(() => {});
        }
      } catch (e) {}
    }
    rot.toggle();
  };
  return (
    <Floating full={inPip || full} place={{ right: 12, bottom }} style={[st.tv, { width: w, height: h }]}>
      {EV ? (
        <TvVideo key={ch.id} channel={ch} viewRef={view} ctl={ctl} onPlaying={setPlaying} onFail={() => setFailed(true)} />
      ) : (
        <View style={st.center}>
          <Text style={st.msg}>Atualize o app para assistir TV online.</Text>
        </View>
      )}
      {failed ? (
        <View style={[st.center, { backgroundColor: 'rgba(0,0,0,0.75)' }]}>
          <Ionicons name="cloud-offline-outline" size={22} color="#fff" />
          <Text style={st.msg}>Não consegui abrir o sinal deste canal agora.</Text>
        </View>
      ) : null}
      {/* Tela cheia: um toque no vídeo mostra ou esconde os controles. */}
      {full && !inPip ? <TouchableOpacity activeOpacity={1} style={StyleSheet.absoluteFill} onPress={() => setUi((v) => !v)} accessibilityLabel="Mostrar os controles" /> : null}
      {/* Em cima: nome do canal e os botões da janela (na janelinha do Android, os botões são dele) */}
      {!showUi ? null : <View style={[st.top, full && st.topFull, side]}>
        {full ? null : (
          <AlcaMover style={{ padding: 4 }}>
            <Ionicons name="move" size={14} color="rgba(255,255,255,0.75)" />
          </AlcaMover>
        )}
        <Text style={[st.name, full && st.nameFull]} numberOfLines={1}>{ch.name}</Text>
        <FavHeart kind="tv" item={ch} size={15} color="#fff" style={st.btn} hitSlop={6} />
        {/* Próximo canal (do mesmo tipo, se houver; senão o próximo da lista). */}
        <TouchableOpacity
          onPress={() => {
            const list = allTvs();
            const same = list.filter((t) => t.cat && t.cat === ch.cat);
            const pool = same.length > 1 ? same : list;
            if (pool.length < 2) return;
            const i = Math.max(0, pool.findIndex((t) => t.id === ch.id));
            playTv(pool[(i + 1) % pool.length]);
          }}
          style={st.btn}
          hitSlop={6}
          accessibilityLabel="Próximo canal"
        >
          <Ionicons name="play-skip-forward" size={14} color="#fff" />
        </TouchableOpacity>
        <TouchableOpacity onPress={pip} style={st.btn} hitSlop={6} accessibilityLabel="Minimizar: continuar assistindo com a tela livre">
          <Ionicons name="remove" size={17} color="#fff" />
        </TouchableOpacity>
        <TouchableOpacity onPress={telaCheia} style={st.btn} hitSlop={6} accessibilityLabel={full ? 'Sair da tela cheia' : 'Tela cheia'}>
          <Ionicons name={full ? 'contract' : 'expand'} size={15} color="#fff" />
        </TouchableOpacity>
        <TouchableOpacity onPress={stopTv} style={st.btn} hitSlop={6} accessibilityLabel="Fechar o canal">
          <Ionicons name="close" size={16} color="#fff" />
        </TouchableOpacity>
      </View>}
      {EV && !failed && showUi ? (
        <TouchableOpacity onPress={() => ctl.current && ctl.current.toggle()} style={[st.play, full && st.playFull, full && { left: Math.max(18, ins.left) }]} hitSlop={8} accessibilityLabel={playing ? 'Pausar' : 'Continuar'}>
          <Ionicons name={playing ? 'pause' : 'play'} size={16} color="#fff" />
        </TouchableOpacity>
      ) : null}
    </Floating>
  );
}

// Live minimizada: janelinha com a live; um toque abre de novo em tela cheia.
export function LiveFloat({ bottom = 150 }) {
  const { state, dispatch } = useStore();
  const l = state.liveMini;
  const open = state.liveOpen;
  const inPip = usePipState();
  // Um player só no app: abrir ou minimizar uma live para a música/rádio, a TV e o clipe...
  const comLive = !!(l || open);
  useEffect(() => {
    if (!comLive) return;
    if (radioNow().status !== 'parado') stopRadio();
    stopTv();
    require('./ClipesPlayer').fecharClipes();
  }, [comLive]);
  // ...e tocar outra coisa (música, rádio, TV ou clipe) fecha a live minimizada.
  const miniRef = useRef(l);
  miniRef.current = l;
  useEffect(() => {
    const fechar = () => miniRef.current && dispatch({ type: 'LIVE_MINI_CLOSE' });
    const offR = onRadioNow((n) => n.status === 'carregando' && fechar());
    const offT = onTvNow((n) => n.channel && fechar());
    const offC = require('./ClipesPlayer').onClipesAbertos((c) => c.indice != null && fechar());
    return () => (offR(), offT(), offC());
  }, []);
  return (
    <>
      {l ? (
        <Floating full={inPip} place={{ left: 12, bottom }} style={st.live}>
          <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={0.9} onPress={() => dispatch({ type: 'LIVE_REOPEN' })} accessibilityLabel={`Abrir a transmissão de ${l.host}`}>
            <Photo uri={l.photo} style={StyleSheet.absoluteFill} fallback="🎥" />
            {/* Live de verdade (servidor de vídeo): o vídeo continua na janelinha. */}
            <LiveStage liveId={l.real ? l.id : null} mine={false} onAir viewScreen={l.source === 'tela'} />
            {inPip ? null : <View style={st.liveShade} />}
            <View style={st.liveTag}>
              <Text style={st.liveTagText}>AO VIVO</Text>
            </View>
            {inPip ? null : <Text style={st.liveHost} numberOfLines={2}>{l.host}</Text>}
          </TouchableOpacity>
          {inPip ? null : (
            <TouchableOpacity onPress={() => dispatch({ type: 'LIVE_MINI_CLOSE' })} style={[st.btn, st.liveClose]} hitSlop={8} accessibilityLabel="Fechar a transmissão">
              <Ionicons name="close" size={15} color="#fff" />
            </TouchableOpacity>
          )}
          {inPip ? null : (
            <View style={st.liveFav}>
              <StreamerFav live={l} size={14} color="#fff" />
            </View>
          )}
          {inPip ? null : (
            <TouchableOpacity onPress={() => minimizeApp('live')} style={[st.btn, st.liveClose, { top: 34 }]} hitSlop={8} accessibilityLabel="Minimizar: continuar vendo a transmissão com a tela livre">
              <Ionicons name="remove" size={15} color="#fff" />
            </TouchableOpacity>
          )}
        </Floating>
      ) : null}
      {open ? <LiveModal live={open} mine={false} visible onClose={() => dispatch({ type: 'LIVE_OPEN_CLOSE' })} userName={state.user ? state.user.name : 'Você'} /> : null}
    </>
  );
}

const st = StyleSheet.create({
  barra: { position: 'absolute', zIndex: 50, height: 60, flexDirection: 'row', alignItems: 'center', backgroundColor: '#0B0D1A', borderRadius: 16, paddingHorizontal: 7, borderWidth: 2, borderColor: '#F5C542', elevation: 10, shadowColor: '#F5C542', shadowOpacity: 0.45, shadowRadius: 10, shadowOffset: { width: 0, height: 3 } },
  letra: { backgroundColor: '#0B0D1A', borderTopLeftRadius: 22, borderTopRightRadius: 22, borderTopWidth: 2, borderColor: '#F5C542', padding: 16, maxHeight: '82%' },
  letraDesc: { color: 'rgba(255,255,255,0.7)', fontSize: 13, lineHeight: 19, marginBottom: 14 },
  letraTxt: { color: '#fff', fontSize: 17, lineHeight: 27, fontWeight: '600' },
  barraMarca: { color: '#F5C542', fontWeight: '900', fontSize: 8.5, letterSpacing: 1.5 },
  barraPlay: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#F5C542', alignItems: 'center', justifyContent: 'center', marginHorizontal: 2 },
  bolinha: { position: 'absolute', zIndex: 60, width: 46, height: 46, borderRadius: 23, overflow: 'hidden', backgroundColor: '#0B0D1A', borderWidth: 2, borderColor: '#F5C542', alignItems: 'center', justifyContent: 'center', elevation: 12, shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 6, shadowOffset: { width: -2, height: 2 } },
  bolinhaSel: { position: 'absolute', right: 2, bottom: 2, width: 15, height: 15, borderRadius: 8, backgroundColor: '#F5C542', alignItems: 'center', justifyContent: 'center' },
  music: { width: 270, flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(11,13,26,0.94)', borderRadius: 18, padding: 8, borderWidth: 1, borderColor: 'rgba(245,197,66,0.45)', elevation: 8, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  musicCapa: { width: 44, height: 44, borderRadius: 10, overflow: 'hidden', backgroundColor: '#222', alignItems: 'center', justifyContent: 'center' },
  musicNome: { color: '#fff', fontWeight: '800', fontSize: 13 },
  musicArt: { color: '#F5C542', fontSize: 11, fontWeight: '600' },
  musicBtns: { flexDirection: 'row', marginTop: 4 },
  musicBtn: { width: 29, height: 36, alignItems: 'center', justifyContent: 'center' },
  musicFechar: { position: 'absolute', top: 4, right: 4, width: 20, height: 20, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  tv: { backgroundColor: '#000', borderRadius: 14, overflow: 'hidden', elevation: 8, borderWidth: 1, borderColor: 'rgba(245,195,49,0.6)' },
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', padding: 10 },
  msg: { color: '#fff', fontSize: 12, textAlign: 'center', marginTop: 4 },
  top: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, paddingVertical: 4, backgroundColor: 'rgba(0,0,0,0.45)' },
  name: { flex: 1, color: '#fff', fontWeight: '700', fontSize: 11, marginLeft: 5 },
  topFull: { paddingHorizontal: 18, paddingVertical: 10 },
  nameFull: { fontSize: 15, marginLeft: 0 },
  playFull: { left: 18, bottom: 16, width: 44, height: 44, borderRadius: 22 },
  btn: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.5)', marginLeft: 4 },
  play: { position: 'absolute', left: 6, bottom: 6, width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.55)' },
  live: { width: 108, height: 160, borderRadius: 14, overflow: 'hidden', backgroundColor: '#000', elevation: 8, borderWidth: 1, borderColor: 'rgba(229,72,77,0.8)' },
  liveShade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 60, backgroundColor: 'rgba(0,0,0,0.45)' },
  liveTag: { position: 'absolute', left: 6, top: 6, backgroundColor: '#E5484D', borderRadius: 6, paddingHorizontal: 5, paddingVertical: 2 },
  liveTagText: { color: '#fff', fontSize: 8.5, fontWeight: '800', letterSpacing: 0.4 },
  liveHost: { position: 'absolute', left: 6, right: 6, bottom: 6, color: '#fff', fontWeight: '700', fontSize: 11 },
  liveClose: { position: 'absolute', right: 4, top: 4, marginLeft: 0 },
  liveFav: { position: 'absolute', right: 4, top: 64, paddingHorizontal: 6, height: 26, borderRadius: 13, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
});

// ---------- Barrinha da música ----------
// A música tocando fica numa barrinha fixa logo acima dos botões de baixo do app: dá para acompanhar
// de qualquer tela. "Esconder" encolhe para uma bolinha no canto (um toque abre de novo).
let barraEscondida = false;
const barraOuv = new Set();
const setBarraEscondida = (v) => {
  barraEscondida = v;
  barraOuv.forEach((f) => f(v));
};
function useBarraEscondida() {
  const [v, setV] = useState(barraEscondida);
  useEffect(() => {
    barraOuv.add(setV);
    return () => barraOuv.delete(setV);
  }, []);
  return v;
}
function useMusicaAtiva() {
  const [n, setN] = useState(() => require('../radio').radioNow());
  useEffect(() => onRadioNow(setN), []);
  const ativa = !!(n.radio && n.status !== 'parado'); // música, propaganda ou rádio
  return { n, ativa };
}
// App.js: a barrinha aberta ocupa espaço (a flor da Lotus sobe para não ficar por cima).
export const MUSIC_BAR_H = 64;
// Minimizado (música, rádio ou clipe): a bolinha dourada fica sempre no mesmo lugar, num "duo" com a
// logo do cabeçalho: sobrepõe só o canto de baixo da logo (o resto dela continua livre para voltar ao
// Início), com sombra para uma não parecer grudada na outra. Duas bolinhas (música e clipe): a segunda
// sobrepõe a primeira do mesmo jeito. Tocar abre de volta. Música e rádio continuam tocando; o clipe pausa.
// A logo: 54 x 54, a 22 da esquerda e ~4 abaixo do topo do cabeçalho (App.js, styles.logoImg).
export const BOLINHA = 46;
export const lugarBolinha = (insets, desk, vez = 0) => (desk ? { right: 16 + vez * (BOLINHA - 14), bottom: 16 } : { left: 60 + vez * (BOLINHA - 16), top: (insets ? insets.top : 0) + 24 });
export function useMusicBolinha() {
  const { ativa } = useMusicaAtiva();
  const esc = useBarraEscondida();
  return ativa && esc;
}
export function useMusicBarAberta() {
  const { ativa } = useMusicaAtiva();
  const esc = useBarraEscondida();
  return ativa && !esc;
}

// Ver letra: capa, nome, a descrição e a letra que o artista publicou com a música.
function LetraModal({ t, onClose }) {
  const { Modal, ScrollView } = require('react-native');
  if (!t) return null;
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' }}>
        <View style={st.letra}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={[st.musicCapa, { width: 52, height: 52 }]}>{t.cover ? <Photo uri={t.cover} style={StyleSheet.absoluteFill} fallback="🎵" /> : <Ionicons name="musical-notes" size={20} color="#F5C542" />}</View>
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={[st.musicNome, { fontSize: 16 }]} numberOfLines={2}>{t.title}</Text>
              <Text style={st.musicArt} numberOfLines={1}>{t.artist}</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={st.musicBtn} accessibilityLabel="Fechar a letra">
              <Ionicons name="close" size={22} color="#fff" />
            </TouchableOpacity>
          </View>
          <ScrollView style={{ marginTop: 12 }} contentContainerStyle={{ paddingBottom: 30 }}>
            {t.descricao ? <Text style={st.letraDesc}>{t.descricao}</Text> : null}
            {t.letra ? <Text style={st.letraTxt}>{t.letra}</Text> : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}


// Computador: a música vai para a janelinha por cima de tudo (outras abas, outros programas). O som
// continua no site; a janelinha só mostra e controla (tocar/pausar, próxima, anterior, fechar).
function destacarMusica() {
  const J = require('../web/janelaPorCima');
  const R = require('../radio');
  const M = require('../music');
  J.destacar({
    tipo: 'musica',
    largura: 380,
    altura: 170,
    montar: (doc) => {
      const topo = J.el(doc, 'div', 'topo');
      topo.append(J.el(doc, 'span', 'marca', 'Realyz'), J.el(doc, 'span', 'nome', 'Música'));
      const corpo = J.el(doc, 'div', 'musica');
      const capa = J.el(doc, 'img', 'capa');
      const info = J.el(doc, 'div', 'info');
      const t = J.el(doc, 'div', 't');
      const a = J.el(doc, 'div', 'a');
      const ctrl = J.el(doc, 'div', 'ctrl');
      const ant = J.el(doc, 'button', 'b', '⏮');
      const play = J.el(doc, 'button', 'b play', '⏸');
      const prox = J.el(doc, 'button', 'b', '⏭');
      const fechar = J.el(doc, 'button', 'b', '✕');
      ant.title = 'Anterior';
      prox.title = 'Próxima';
      fechar.title = 'Parar e fechar';
      ctrl.append(ant, play, prox, fechar);
      info.append(t, a, ctrl);
      corpo.append(capa, info);
      doc.body.append(topo, corpo);
      const atual = () => R.radioNow();
      ant.onclick = () => atual().radio && atual().radio.track && M.prevTrack(atual().radio);
      prox.onclick = () => atual().radio && atual().radio.track && M.nextTrack(atual().radio);
      const RK = require('./RadioKit');
      play.onclick = () => (atual().status === 'pausado' ? RK.resumeRadio() : RK.pauseRadio());
      fechar.onclick = () => (R.stopRadio(), J.fecharDestaque('musica'));
      const desenhar = (n) => {
        if (!n.radio || n.status === 'parado') return J.fecharDestaque('musica');
        const tr = n.radio.track ? M.trackById(n.radio.id) || {} : {};
        t.textContent = n.radio.name || '';
        a.textContent = n.status === 'carregando' ? 'Carregando…' : n.radio.track ? n.radio.artist || '' : 'Rádio ao vivo';
        const img = tr.cover || tr.albumCover || n.radio.logo;
        if (img && typeof img === 'string') capa.src = img;
        else capa.removeAttribute('src');
        play.textContent = n.status === 'pausado' ? '▶' : '⏸';
        ant.style.visibility = prox.style.visibility = n.radio.track ? 'visible' : 'hidden';
      };
      desenhar(atual());
      return R.onRadioNow(desenhar);
    },
  });
}

export function MusicFloat({ bottom = 70, desk = false, oculto = false }) {
  const { n, ativa } = useMusicaAtiva();
  const esc = useBarraEscondida();
  const ultima = useRef(null);
  const ins = useSafeAreaInsets();
  const [letraAberta, setLetraAberta] = useState(false);
  const { state, dispatch } = useStore();
  // Música ou rádio do Realyz tocando: o "abrir Lotus" também desliga (o microfone pausaria o som).
  require('../somAberto').useSomAberto(ativa && (n.status === 'tocando' || n.status === 'carregando'));
  if (!ativa || oculto || desk) return null; // no computador o player fica no menu da esquerda
  const { trackById, nextTrack, openArtist } = require('../music');
  const { pauseRadio, resumeRadio, StationLogo } = require('./RadioKit');
  const { openStation } = require('../streamCats');
  const radio = !n.radio.track && !n.radio.anuncio; // rádio ao vivo: sem "próxima"
  const { stopRadio } = require('../radio');
  const { abrirBluetooth, passarNaTv } = require('./ClipesPlayer');
  const anuncio = !!n.radio.anuncio;
  const t = anuncio
    ? { title: 'Propaganda', artist: 'A música volta já', cover: null }
    : radio
    ? { title: n.radio.name, artist: 'Rádio ao vivo', cover: null }
    : trackById(n.radio.id) || { id: n.radio.id, title: n.radio.name, artist: n.radio.artist, cover: typeof n.radio.logo === 'string' ? n.radio.logo : null };
  if (!anuncio) ultima.current = t;
  const tocando = n.status === 'tocando' || n.status === 'carregando';
  const tocarPausar = () => (tocando ? pauseRadio() : resumeRadio());
  const lugar = desk ? { right: 16, bottom: 16, width: 400 } : { left: 8, right: 8, bottom: bottom + 6 };

  if (esc) {
    // Minimizada: bolinha com a capa em cima da logo do cabeçalho (a música continua tocando).
    return (
      <TouchableOpacity
        onPress={() => setBarraEscondida(false)}
        onLongPress={tocarPausar}
        delayLongPress={350}
        style={[st.bolinha, lugarBolinha(ins, desk)]}
        accessibilityLabel={`Mostrar a música: ${t.title}. Segure para ${tocando ? 'pausar' : 'tocar'}`}
      >
        {radio ? <StationLogo s={n.radio} size={42} radius={21} /> : t.cover ? <Photo uri={t.cover} style={StyleSheet.absoluteFill} fallback="🎵" /> : <EstiloIcone genero={t.genre || n.radio.genre} size={42} radius={21} />}
        <View style={st.bolinhaSel}>
          <Ionicons name={tocando ? 'musical-note' : 'pause'} size={9} color="#0B0D1A" />
        </View>
      </TouchableOpacity>
    );
  }
  return (
    <>
    <LetraModal t={letraAberta ? t : null} onClose={() => setLetraAberta(false)} />
    <View style={[st.barra, lugar]}>
      <TouchableOpacity onPress={() => (radio ? openStation('radio', n.radio.id) : !anuncio && t.artist && openArtist(t.artist, t.artistId))} style={st.musicCapa} accessibilityLabel={radio ? `Abrir ${n.radio.name}` : `Ver ${t.artist || 'o artista'}`}>
        {radio ? <StationLogo s={n.radio} size={44} radius={10} /> : t.cover ? <Photo uri={t.cover} style={StyleSheet.absoluteFill} fallback="🎵" /> : anuncio ? <Ionicons name="megaphone" size={20} color="#F5C542" /> : <EstiloIcone genero={t.genre || n.radio.genre} size={44} radius={10} />}
      </TouchableOpacity>
      <View style={{ flex: 1, minWidth: 0, marginLeft: 8 }}>
        <Text style={st.barraMarca}>REALYZ</Text>
        <Text style={st.musicNome} numberOfLines={1}>{t.title}</Text>
        <Text style={st.musicArt} numberOfLines={1}>{n.status === 'carregando' ? 'Carregando…' : t.artist}</Text>
      </View>
      <TouchableOpacity onPress={tocarPausar} disabled={anuncio} style={[st.barraPlay, anuncio && { opacity: 0.4 }]} accessibilityLabel={tocando ? 'Pausar' : 'Tocar'}><Brilho radius={18} />
        <Ionicons name={tocando ? 'pause' : 'play'} size={18} color="#0B0D1A" style={tocando ? null : { marginLeft: 2 }} />
      </TouchableOpacity>
      {radio ? null : (
        <TouchableOpacity onPress={() => !anuncio && nextTrack(n.radio)} disabled={anuncio} style={[st.musicBtn, anuncio && { opacity: 0.35 }]} accessibilityLabel="Próxima música">
          <Ionicons name="play-skip-forward" size={17} color="#fff" />
        </TouchableOpacity>
      )}
      {/* Ver letra: só quando o artista publicou a letra ou a descrição. */}
      {!radio && !anuncio && (t.letra || t.descricao) ? (
        <TouchableOpacity onPress={() => setLetraAberta(true)} style={st.musicBtn} accessibilityLabel="Ver letra">
          <Ionicons name="document-text-outline" size={16} color="#F5C542" />
        </TouchableOpacity>
      ) : null}
      {!radio && !anuncio && t.url ? (
        <TouchableOpacity onPress={() => require('./MusicaCartao').compartilharMusica(t, { dispatch, state })} style={st.musicBtn} accessibilityLabel="Compartilhar a música (Registros, Início ou WhatsApp)">
          <Ionicons name="share-social-outline" size={16} color="#F5C542" />
        </TouchableOpacity>
      ) : null}
      {require('../web/janelaPorCima').podeDestacar() ? (
        <TouchableOpacity onPress={destacarMusica} style={st.musicBtn} accessibilityLabel="Destacar: o player flutua por cima de outras abas e programas">
          <Ionicons name="open-outline" size={16} color="#F5C542" />
        </TouchableOpacity>
      ) : null}
      <TouchableOpacity onPress={abrirBluetooth} style={st.musicBtn} accessibilityLabel="Ligar no Bluetooth (caixa de som, fone ou carro)">
        <Ionicons name="bluetooth" size={16} color="#F5C542" />
      </TouchableOpacity>
      <TouchableOpacity onPress={passarNaTv} style={st.musicBtn} accessibilityLabel="Passar na TV">
        <Ionicons name="tv-outline" size={16} color="#F5C542" />
      </TouchableOpacity>
      <TouchableOpacity onPress={() => setBarraEscondida(true)} style={st.musicBtn} accessibilityLabel="Minimizar o player (o som continua)">
        <Ionicons name="chevron-down" size={18} color="#fff" />
      </TouchableOpacity>
      {/* Fechar: para a música (ou a rádio) e o player some, também da notificação. */}
      <TouchableOpacity onPress={stopRadio} style={st.musicBtn} accessibilityLabel="Fechar o player">
        <Ionicons name="close" size={19} color="#fff" />
      </TouchableOpacity>
    </View>
    </>
  );
}

