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
import Floating from './Floating';
import { Photo } from './ui';
import { useStore } from '../store';
import { tvNow, onTvNow, stopTv, playTv, allTvs, tvDocked, onTvDock, onTvFullAsk } from '../tv';
import { onRadioNow } from '../radio';
import { usePipState, minimizeApp, useVideoRotate } from '../pip';
import { useBack } from '../back';
import { LiveStage } from './LiveVideo';
import { FavHeart, StreamerFav } from './FavKit';
import { LiveModal } from '../screens/cliente/home/Social';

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
        {full ? null : <Ionicons name="move" size={13} color="rgba(255,255,255,0.75)" />}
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
