// Música no story (como no Instagram): quem publica escolhe uma música da galeria do Realyz
// e o trecho EXATO numa barrinha (arrasta a janela pela música toda e já ouve o trecho tocando);
// o story toca só aquele trecho, em repetição, junto com a foto ou o vídeo (o som do vídeo fica
// mudo) e mostra a figurinha com a capa, o nome e o artista. Foto com música fica no ar o tempo
// escolhido na roda de duração (até 30 s); no vídeo, o trecho vai até o tamanho do vídeo.
// A rádio/música que estava tocando pausa e volta depois.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, StyleSheet, Modal, TouchableOpacity, ScrollView, Image, PanResponder } from 'react-native';
import { Text, TextInput } from '../responsive';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';
import { allTracks, loadMusic, useMusic, estilosDoCliente, musicasSalvas, musicaSalva, alternarMusicaSalva } from '../music';
import { holdRadio } from './RadioKit';

let EV = null;
try {
  EV = require('expo-video');
} catch (e) {}

// Quanto tempo a foto (ou o story de texto) com música fica na tela.
export const PHOTO_MUSIC_SECS = [5, 10, 15, 30];
export const PHOTO_MUSIC_DEFAULT = 15;

// O que fica guardado no story: start = onde o trecho começa; len = quanto dura (segundos).
// somVideo: no vídeo, toca a música junto com o som original (sem isso, "Somente música").
export const storyMusicOf = (t, start = 0, len = 0, somVideo = false) => ({ id: t.id, title: t.title, artist: t.artist, cover: t.cover || null, emoji: t.emoji || '🎵', url: t.url, start: Math.max(0, Math.round(start * 10) / 10), len: len || 0, ...(somVideo ? { somVideo: true } : {}) });
// Duração máxima do trecho da música no registro (igual ao vídeo mais longo do registro).
export const MUSIC_MAX_SECS = 30;

const mmss = (x) => {
  const v = Math.max(0, Math.floor(x || 0));
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`;
};

// Toca a música e, se tiver "len", repete só o trecho escolhido.
function Player({ url, start, len, paused, onTime, onDuration }) {
  const cb = useRef({});
  cb.current = { onTime, onDuration };
  const player = EV.useVideoPlayer({ uri: url }, (p) => {
    p.loop = true;
    p.muted = false;
    try {
      p.timeUpdateEventInterval = 0.2;
    } catch (e) {}
  });
  useEffect(() => {
    const seek = () => {
      try {
        player.currentTime = start || 0;
      } catch (er) {}
    };
    const s1 = player.addListener('statusChange', (e) => {
      if (e && e.status === 'readyToPlay') {
        if (player.duration > 0 && cb.current.onDuration) cb.current.onDuration(player.duration);
        if (start && Math.abs((player.currentTime || 0) - start) > 0.6) seek();
      }
    });
    const s2 = player.addListener('timeUpdate', (e) => {
      const t = e && typeof e.currentTime === 'number' ? e.currentTime : player.currentTime;
      // Passou do fim do trecho (ou a música voltou ao começo): volta para o início do trecho.
      if (len && (t >= start + len || t < start - 0.5)) seek();
      if (cb.current.onTime) cb.current.onTime(t);
    });
    return () => (s1.remove(), s2.remove());
  }, [player, start, len]);
  useEffect(() => {
    try {
      if (paused) player.pause();
      else player.play();
    } catch (e) {}
  }, [paused, player]);
  return null;
}

// Toca a música do story. Some (para) quando o componente sai da tela.
export function StoryMusicPlayer({ music, paused, onTime, onDuration }) {
  useEffect(() => {
    if (!music) return;
    holdRadio(true);
    return () => holdRadio(false);
  }, [music && music.id]);
  if (!EV || !music || !music.url) return null;
  return <Player key={`${music.id}-${music.start || 0}-${music.len || 0}`} url={music.url} start={music.start || 0} len={music.len || 0} paused={paused} onTime={onTime} onDuration={onDuration} />;
}

// Barrinha do trecho: a música inteira em ondas; a janela dourada é o pedaço que vai no story.
// Arrasta a janela para escolher; ao soltar, a prévia toca a partir dali.
const BARS = 64;
function waveOf(id) {
  let h = 0;
  for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const out = [];
  for (let i = 0; i < BARS; i++) {
    h = (h * 1103515245 + 12345) >>> 0;
    const base = 0.35 + 0.35 * Math.abs(Math.sin(i / 5 + (h % 7)));
    out.push(Math.min(1, base + ((h >>> 16) % 100) / 300));
  }
  return out;
}
// No computador: sem selecionar texto nem "arrastar imagem" enquanto move o trecho.
const NO_SELECT = { userSelect: 'none', touchAction: 'none', cursor: 'grab' };
function MusicTrimmer({ trackId, duration, start, len, pos, onMove, onSet }) {
  const [w, setW] = useState(0);
  const wave = useMemo(() => waveOf(trackId), [trackId]);
  const dur = Math.max(duration || 0, len + 1);
  const winW = Math.max(28, (len / dur) * w);
  const left = w ? (Math.min(start, dur - len) / Math.max(1, dur - len)) * (w - winW) : 0;
  const ref = useRef({});
  const box = useRef(null);
  ref.current = { ...ref.current, w, dur, len, start, winW, onMove, onSet };
  // Posição da barra na tela: o trecho segue o dedo (ou o mouse) pela posição absoluta, então
  // funciona arrastando a janela ou clicando em qualquer ponto da música (celular e computador).
  const medir = () => {
    const n = box.current;
    if (n && n.measureInWindow) n.measureInWindow((x) => (ref.current.x0 = x));
  };
  const valor = (pageX) => {
    const c = ref.current;
    const span = Math.max(1, c.w - c.winW);
    const px = pageX - (c.x0 || 0) - c.winW / 2;
    return Math.min(Math.max(0, (px / span) * Math.max(0, c.dur - c.len)), Math.max(0, c.dur - c.len));
  };
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => true,
        onMoveShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponderCapture: () => true,
        onPanResponderTerminationRequest: () => false,
        onShouldBlockNativeResponder: () => true,
        onPanResponderGrant: (e) => {
          const c = ref.current;
          if (!c.w) return;
          const v = valor(e.nativeEvent.pageX);
          c.last = v;
          c.onMove(v);
        },
        onPanResponderMove: (_, g) => {
          const c = ref.current;
          if (!c.w) return;
          const v = valor(g.moveX);
          c.last = v;
          c.onMove(v);
        },
        onPanResponderRelease: () => {
          const c = ref.current;
          c.onSet(c.last != null ? c.last : c.start);
          c.last = null;
        },
        onPanResponderTerminate: () => {
          const c = ref.current;
          if (c.last != null) c.onSet(c.last);
          c.last = null;
        },
      }),
    []
  );
  const passo = (d) => onSet(Math.min(Math.max(0, start + d), Math.max(0, dur - len)));
  const barW = w / BARS;
  const inWin = (i) => {
    const x = (i + 0.5) * barW;
    return x >= left && x <= left + winW;
  };
  const prog = pos != null && len ? Math.min(1, Math.max(0, (pos - start) / len)) : null;
  return (
    <View>
      <View style={st.trimHead}>
        <Text style={st.partLabel}>Trecho</Text>
        <Text style={st.trimTime}>{mmss(start)} – {mmss(start + len)}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <TouchableOpacity onPress={() => passo(-1)} style={st.nudge} hitSlop={6} accessibilityLabel="Voltar 1 segundo">
        <Ionicons name="chevron-back" size={18} color={colors.text} />
      </TouchableOpacity>
      <View ref={box} style={[st.trim, { flex: 1 }, NO_SELECT]} onLayout={(e) => (setW(e.nativeEvent.layout.width), medir())} onMouseEnter={medir} onTouchStart={medir} {...pan.panHandlers}>
        {w ? wave.map((h, i) => <View key={i} style={[st.bar, { left: i * barW + barW * 0.2, width: Math.max(1.5, barW * 0.6), height: 8 + h * 38, top: (56 - (8 + h * 38)) / 2, backgroundColor: inWin(i) ? colors.primaryDark : 'rgba(20,18,14,0.16)' }]} />) : null}
        {w ? (
          <View pointerEvents="none" style={[st.win, { left, width: winW }]}>
            {prog != null ? <View style={[st.playhead, { left: Math.max(0, prog * winW - 1) }]} /> : null}
          </View>
        ) : null}
      </View>
      <TouchableOpacity onPress={() => passo(1)} style={st.nudge} hitSlop={6} accessibilityLabel="Avançar 1 segundo">
        <Ionicons name="chevron-forward" size={18} color={colors.text} />
      </TouchableOpacity>
      </View>
      <Text style={st.trimHint}>Arraste a barrinha ou toque na música para escolher o trecho. As setas ajustam de 1 em 1 segundo.</Text>
    </View>
  );
}

// Figurinha da música em cima do story.
export function MusicSticker({ music, onPress, style }) {
  if (!music) return null;
  const body = (
    <View style={[st.sticker, style]}>
      {music.cover ? <Image source={{ uri: music.cover }} style={st.stickerCover} /> : <Text style={{ fontSize: 18 }}>{music.emoji || '🎵'}</Text>}
      <View style={{ flexShrink: 1, marginLeft: 8 }}>
        <Text numberOfLines={1} style={st.stickerTitle}>
          <Ionicons name="musical-notes" size={12} color={colors.gold} /> {music.title}
        </Text>
        <Text numberOfLines={1} style={st.stickerArtist}>{music.artist}</Text>
      </View>
    </View>
  );
  return onPress ? (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85} accessibilityLabel={`Música do registro: ${music.title}, de ${music.artist}`}>
      {body}
    </TouchableOpacity>
  ) : (
    body
  );
}

// Prévia do story por trás da escolha da música: a foto ou o vídeo (mudo, em repetição) aparece
// em cima, e o vídeo recomeça junto com o trecho, para encaixar a música no ponto certo.
function PreviaVideo({ uri, restart }) {
  const player = EV.useVideoPlayer({ uri }, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });
  useEffect(() => {
    try {
      player.currentTime = 0;
      player.play();
    } catch (e) {}
  }, [restart]);
  return <EV.VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />;
}
function Previa({ media, bg, restart, music }) {
  if (!media && !bg) return null;
  return (
    <View style={[st.previa, { backgroundColor: bg || '#000' }]} pointerEvents="none">
      {media && media.kind === 'video' && EV ? <PreviaVideo uri={media.uri} restart={restart} /> : null}
      {media && media.kind === 'image' ? <Image source={{ uri: media.uri }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
      {music ? <MusicSticker music={music} style={{ position: 'absolute', left: 12, bottom: 12 }} /> : null}
    </View>
  );
}


// Abas da lista, como nos stories do Instagram: Para você, Em alta e Salvos. A busca vale por cima das abas.
const ABAS = [
  { id: 'voce', nome: 'Para você' },
  { id: 'alta', nome: 'Em alta' },
  { id: 'salvos', nome: 'Salvos' },
];

// Mistura estável (a mesma enquanto a janela está aberta; muda a cada vez que abre), para o
// "Para você" não mostrar sempre as mesmas músicas na frente.
function misturar(lista, semente) {
  let h = semente >>> 0;
  const r = () => ((h = (h * 1103515245 + 12345) >>> 0), h / 4294967296);
  const out = [...lista];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// "Escolher a duração do clipe": roda de segundos (rola e trava no número), como no Instagram.
const ITEM_H = 48;
function DuracaoRoda({ max, valor, onConcluir, onFechar }) {
  const opcoes = useMemo(() => Array.from({ length: max }, (_, i) => i + 1), [max]);
  const [v, setV] = useState(Math.min(max, Math.max(1, valor)));
  const ref = useRef(null);
  useEffect(() => {
    const t = setTimeout(() => ref.current && ref.current.scrollTo({ y: (v - 1) * ITEM_H, animated: false }), 30);
    return () => clearTimeout(t);
  }, []);
  const parou = (e) => {
    const y = e.nativeEvent.contentOffset.y;
    setV(Math.min(max, Math.max(1, Math.round(y / ITEM_H) + 1)));
  };
  return (
    <View style={st.rodaFundo}>
      <TouchableOpacity style={{ flex: 1 }} onPress={onFechar} activeOpacity={1} accessibilityLabel="Fechar a duração" />
      <View style={st.rodaCaixa}>
        <View style={st.grip} />
        <Text style={st.rodaTitulo}>Escolher a duração do clipe</Text>
        <View style={{ height: ITEM_H * 5 }}>
          <View pointerEvents="none" style={st.rodaMarca} />
          <ScrollView
            ref={ref}
            showsVerticalScrollIndicator={false}
            snapToInterval={ITEM_H}
            decelerationRate="fast"
            contentContainerStyle={{ paddingVertical: ITEM_H * 2 }}
            onMomentumScrollEnd={parou}
            onScrollEndDrag={parou}
            scrollEventThrottle={16}
          >
            {opcoes.map((x) => (
              <TouchableOpacity key={x} style={st.rodaItem} onPress={() => (setV(x), ref.current && ref.current.scrollTo({ y: (x - 1) * ITEM_H, animated: true }))} accessibilityLabel={`${x} segundos`}>
                <Text style={[st.rodaTexto, x === v && st.rodaTextoOn]}>{x} SEGUNDOS</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
        <TouchableOpacity style={[st.main, { flex: 0, marginTop: 12 }]} onPress={() => onConcluir(v)}>
          <Text numberOfLines={1} style={st.mainText}>Concluir</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// Escolher a música do registro (como nos stories do Instagram): abas Para você / Em alta / Salvos,
// busca, prévia tocando ao tocar na música, marcador para salvar, a barrinha do trecho e a duração.
// videoSecs: duração do vídeo do registro (o trecho vai até esse tamanho; padrão: o vídeo inteiro).
// Sem vídeo (foto ou texto), o trecho é de até 30 s e o registro fica esse tempo no ar.
export function MusicPicker({ visible, current, onPick, onRemove, onClose, videoSecs, media, bg }) {
  const insets = useSafeAreaInsets();
  useMusic();
  const [q, setQ] = useState('');
  const [aba, setAba] = useState('voce');
  const [semente, setSemente] = useState(1);
  const [listen, setListen] = useState(null); // faixa que está tocando na prévia
  const [sel, setSel] = useState(null);
  const [part, setPart] = useState(0); // início do trecho (segundos), já valendo para a prévia
  const [drag, setDrag] = useState(null); // enquanto arrasta a barrinha
  const maxLen = videoSecs ? Math.max(1, Math.min(MUSIC_MAX_SECS, Math.round(videoSecs))) : MUSIC_MAX_SECS;
  const [lenEsc, setLenEsc] = useState(PHOTO_MUSIC_DEFAULT);
  const [somVideo, setSomVideo] = useState(false);
  const [roda, setRoda] = useState(false);
  const [durs, setDurs] = useState({}); // duração real de cada música (descoberta ao tocar)
  const [pos, setPos] = useState(null);
  useEffect(() => {
    if (!visible) return setListen(null);
    loadMusic();
    setQ('');
    setAba('voce');
    setSemente(Date.now() & 0xffffffff);
    setSel(current ? current.id : null);
    setPart(current ? current.start || 0 : 0);
    setLenEsc(current && current.len ? current.len : videoSecs ? maxLen : PHOTO_MUSIC_DEFAULT);
    setSomVideo(!!(current && current.somVideo));
    setRoda(false);
    setDrag(null);
    setPos(null);
  }, [visible]);
  const len = Math.max(1, Math.min(maxLen, lenEsc));
  const tracks = allTracks();
  const salvas = musicasSalvas();
  const list = useMemo(() => {
    const n = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const k = n(q.trim());
    if (k) return tracks.filter((t) => n(`${t.title} ${t.artist} ${t.genre}`).includes(k));
    if (aba === 'alta') return [...tracks].sort((a, b) => (b.plays || 0) - (a.plays || 0)).slice(0, 60);
    if (aba === 'salvos') return salvas.map((id) => tracks.find((t) => t.id === id)).filter(Boolean);
    // Para você: primeiro os estilos que a pessoa mais ouve, misturados; depois o resto, também misturado.
    const gosto = estilosDoCliente();
    const delas = tracks.filter((t) => gosto.includes(t.genre));
    const outras = tracks.filter((t) => !gosto.includes(t.genre));
    return [...misturar(delas, semente), ...misturar(outras, semente + 7)].slice(0, 80);
  }, [q, aba, tracks.length, salvas.length, semente]);
  const chosen = tracks.find((t) => t.id === sel) || null;
  const dur = chosen ? durs[chosen.id] || chosen.duration || 180 : 180;
  // Tocou na música: escolhe e a prévia já toca o trecho, em repetição (como no Instagram).
  const choose = (t) => {
    if (sel === t.id && listen && listen.id === t.id) return setListen(null); // tocar de novo pausa
    setSel(t.id);
    if (!chosen || chosen.id !== t.id) setPart(0);
    setPos(null);
    setListen(t);
  };
  const previewMusic = listen ? (chosen && listen.id === chosen.id ? storyMusicOf(listen, part, len) : storyMusicOf(listen, 0)) : null;
  const final = chosen ? storyMusicOf(chosen, Math.min(part, Math.max(0, dur - len)), len, !!videoSecs && somVideo) : null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={() => (roda ? setRoda(false) : onClose())} statusBarTranslucent>
      <View style={st.backdrop}>
        <TouchableOpacity style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 10 }} onPress={onClose} activeOpacity={1}>
          <Previa media={media} bg={bg} restart={`${sel}-${part}-${len}`} music={final} />
        </TouchableOpacity>
        <View style={[st.sheet, { paddingBottom: 14 + insets.bottom }]}>
          <View style={st.grip} />
          <View style={st.search}>
            <Ionicons name="search" size={16} color={colors.muted} />
            <TextInput
              value={q}
              onChangeText={setQ}
              placeholder="Pesquisar música, artista ou estilo"
              placeholderTextColor={colors.muted}
              style={st.searchInput}
              returnKeyType="search"
            />
            {q ? (
              <TouchableOpacity onPress={() => setQ('')} hitSlop={8} accessibilityLabel="Limpar a pesquisa">
                <Ionicons name="close-circle" size={18} color={colors.muted} />
              </TouchableOpacity>
            ) : null}
          </View>
          {!q ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginBottom: 6 }}>
              {ABAS.map((a) => (
                <TouchableOpacity key={a.id} onPress={() => setAba(a.id)} style={[st.aba, aba === a.id && st.abaOn]} accessibilityLabel={a.nome}>
                  <Text numberOfLines={1} style={[st.abaTexto, aba === a.id && st.abaTextoOn]}>{a.nome}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          ) : null}
          <ScrollView style={{ maxHeight: chosen ? (media || bg ? 170 : 240) : media || bg ? 260 : 360 }} keyboardShouldPersistTaps="handled">
            {list.map((t) => {
              const on = sel === t.id;
              const playing = listen && listen.id === t.id;
              const salva = musicaSalva(t.id);
              return (
                <TouchableOpacity key={t.id} style={[st.row, on && st.rowOn]} onPress={() => choose(t)} activeOpacity={0.85} accessibilityLabel={`Escolher ${t.title}, de ${t.artist}`}>
                  {t.cover ? <Image source={{ uri: t.cover }} style={st.cover} /> : <View style={st.cover}><Text>{t.emoji || '🎵'}</Text></View>}
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text numberOfLines={1} style={[st.rowTitle, playing && { color: colors.primaryDark }]}>
                      {playing ? <Ionicons name="stats-chart" size={13} color={colors.primaryDark} /> : null}
                      {playing ? ' ' : ''}
                      {t.title}
                    </Text>
                    <Text numberOfLines={1} style={st.rowSub}>{t.artist}{t.genre ? ` · ${t.genre}` : ''}</Text>
                  </View>
                  <TouchableOpacity onPress={() => alternarMusicaSalva(t.id)} hitSlop={10} style={st.saveBtn} accessibilityLabel={salva ? `Tirar ${t.title} dos salvos` : `Salvar ${t.title}`}>
                    <Ionicons name={salva ? 'bookmark' : 'bookmark-outline'} size={22} color={salva ? colors.primaryDark : colors.text} />
                  </TouchableOpacity>
                </TouchableOpacity>
              );
            })}
            {!list.length ? (
              <Text style={st.empty}>{aba === 'salvos' && !q ? 'Toque no marcador de uma música para salvá-la aqui.' : 'Nenhuma música encontrada.'}</Text>
            ) : null}
          </ScrollView>
          {chosen ? (
            <View style={st.trechoBox}>
              <MusicTrimmer
                trackId={chosen.id}
                duration={dur}
                start={drag != null ? drag : Math.min(part, Math.max(0, dur - len))}
                len={len}
                pos={drag != null ? null : pos}
                onMove={setDrag}
                onSet={(v) => (setDrag(null), setPos(null), setPart(v), setListen(chosen))}
              />
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
                <TouchableOpacity onPress={() => setRoda(true)} style={st.durBtn} accessibilityLabel={`Duração do clipe: ${len} segundos. Tocar para mudar`}>
                  <Text style={st.durNum}>{len}</Text>
                </TouchableOpacity>
                <Text style={[st.trimHint, { flex: 1, marginTop: 0, marginLeft: 10 }]}>
                  {videoSecs ? `Duração do clipe (até ${maxLen} s, o tamanho do seu vídeo)` : 'Duração do clipe: o registro fica esse tempo no ar'}
                </Text>
              </View>
              {videoSecs ? (
                <View style={st.somLinha}>
                  <TouchableOpacity onPress={() => setSomVideo(false)} style={[st.somOp, !somVideo && st.somOpOn]} accessibilityLabel="Somente música">
                    <Ionicons name="musical-notes" size={14} color={!somVideo ? colors.onPrimary : colors.text} />
                    <Text numberOfLines={1} style={[st.somTexto, !somVideo && { color: colors.onPrimary }]}>Somente música</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setSomVideo(true)} style={[st.somOp, somVideo && st.somOpOn]} accessibilityLabel="Música e som do vídeo">
                    <Ionicons name="volume-high" size={14} color={somVideo ? colors.onPrimary : colors.text} />
                    <Text numberOfLines={1} style={[st.somTexto, somVideo && { color: colors.onPrimary }]}>Música + som do vídeo</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', marginTop: 12 }}>
            {current ? (
              <TouchableOpacity style={st.ghost} onPress={() => (setListen(null), onRemove())}>
                <Text numberOfLines={1} style={st.ghostText}>Tirar música</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={st.ghost} onPress={() => (setListen(null), onClose())}>
                <Text numberOfLines={1} style={st.ghostText}>Cancelar</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={[st.main, !chosen && { opacity: 0.5 }]} disabled={!chosen} onPress={() => (setListen(null), onPick(final))}>
              <Text numberOfLines={1} style={st.mainText}>Usar esta música</Text>
            </TouchableOpacity>
          </View>
        </View>
        {roda ? <DuracaoRoda max={maxLen} valor={len} onFechar={() => setRoda(false)} onConcluir={(v) => (setLenEsc(v), setRoda(false), setPos(null), chosen && setListen(chosen))} /> : null}
        {visible ? (
          <StoryMusicPlayer
            music={previewMusic}
            paused={drag != null}
            onTime={(t) => chosen && listen && listen.id === chosen.id && setPos(t)}
            onDuration={(d) => listen && setDurs((x) => (x[listen.id] ? x : { ...x, [listen.id]: d }))}
          />
        ) : null}
      </View>
    </Modal>
  );
}

// Folha clara nas cores do Realyz (branco com dourado), nada de painel escuro.
const st = StyleSheet.create({
  sticker: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', maxWidth: 260, backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 14, paddingVertical: 6, paddingLeft: 6, paddingRight: 12, borderWidth: 1, borderColor: 'rgba(226,182,73,0.55)' },
  stickerCover: { width: 32, height: 32, borderRadius: 8 },
  stickerTitle: { color: '#fff', fontWeight: '800', fontSize: 13 },
  stickerArtist: { color: 'rgba(255,255,255,0.8)', fontSize: 11 },

  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 16, paddingTop: 8 },
  grip: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.borderStrong, marginBottom: 10 },
  search: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.cardAlt, borderRadius: 14, paddingHorizontal: 12, marginBottom: 10 },
  searchInput: { flex: 1, color: colors.text, paddingVertical: 10, paddingHorizontal: 8, fontSize: 14 },
  aba: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12, backgroundColor: colors.cardAlt, marginRight: 8 },
  abaOn: { backgroundColor: colors.dark },
  abaTexto: { color: colors.text, fontWeight: '700', fontSize: 13.5 },
  abaTextoOn: { color: '#fff' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 6, borderRadius: 12 },
  rowOn: { backgroundColor: colors.primaryLight },
  cover: { width: 48, height: 48, borderRadius: 8, backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { color: colors.text, fontWeight: '800', fontSize: 14.5 },
  rowSub: { color: colors.muted, fontSize: 12.5, marginTop: 1 },
  saveBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  empty: { color: colors.muted, textAlign: 'center', paddingVertical: 20, paddingHorizontal: 10 },
  trechoBox: { borderTopWidth: 1, borderTopColor: colors.border, marginTop: 6, paddingTop: 2 },
  trimHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  trimTime: { color: colors.primaryDark, fontWeight: '800', marginTop: 10, marginBottom: 6, fontVariant: ['tabular-nums'] },
  nudge: { width: 32, height: 56, alignItems: 'center', justifyContent: 'center' },
  previa: { width: 150, aspectRatio: 9 / 16, maxHeight: '100%', borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  trim: { height: 56, borderRadius: 12, backgroundColor: colors.cardAlt, justifyContent: 'center', overflow: 'hidden' },
  bar: { position: 'absolute', borderRadius: 2 },
  win: { position: 'absolute', top: 0, bottom: 0, borderRadius: 12, borderWidth: 2.5, borderColor: colors.gold, backgroundColor: 'rgba(227,194,111,0.16)' },
  playhead: { position: 'absolute', top: 4, bottom: 4, width: 2, backgroundColor: colors.text, borderRadius: 1 },
  trimHint: { color: colors.muted, fontSize: 12, marginTop: 6 },
  partLabel: { color: colors.text, fontWeight: '700', marginTop: 10, marginBottom: 6 },
  durBtn: { width: 42, height: 42, borderRadius: 21, borderWidth: 2, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  durNum: { color: colors.text, fontWeight: '800', fontSize: 15, fontVariant: ['tabular-nums'] },
  somLinha: { flexDirection: 'row', marginTop: 10 },
  somOp: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 8, marginHorizontal: 3, borderRadius: 12, borderWidth: 1, borderColor: colors.borderStrong },
  somOpOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  somTexto: { color: colors.text, fontWeight: '700', fontSize: 12.5, marginLeft: 6 },
  rodaFundo: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.35)' },
  rodaCaixa: { backgroundColor: colors.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 28 },
  rodaTitulo: { color: colors.text, fontWeight: '800', fontSize: 18, textAlign: 'center', marginBottom: 8 },
  rodaMarca: { position: 'absolute', left: '25%', right: '25%', top: ITEM_H * 2, height: ITEM_H, borderTopWidth: 2, borderBottomWidth: 2, borderColor: colors.gold },
  rodaItem: { height: ITEM_H, alignItems: 'center', justifyContent: 'center' },
  rodaTexto: { color: colors.muted, fontSize: 16, letterSpacing: 0.5, opacity: 0.6 },
  rodaTextoOn: { color: colors.text, fontWeight: '800', opacity: 1 },
  ghost: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.borderStrong, marginRight: 8 },
  ghostText: { color: colors.text, fontWeight: '700' },
  main: { flex: 2, alignItems: 'center', justifyContent: 'center', minHeight: 44, borderRadius: 22, backgroundColor: colors.gold },
  mainText: { color: colors.onPrimary, fontWeight: '800' },
});
