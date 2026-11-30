// Ver foto ou vídeo em destaque, por cima de tudo: tocar numa foto ou num vídeo (feed, galerias do
// perfil) abre a mídia grande, com player de verdade no vídeo (play/pausa, barra de tempo, som e tela
// cheia), botões de fechar, anterior e próximo, e a contagem (2 de 9).
// No celular ocupa a tela inteira; no computador abre numa moldura grande no meio da tela, com o
// fundo escurecido e desfocado.
import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Modal, TouchableOpacity, Image, Platform, useWindowDimensions, ScrollView } from 'react-native';
import { salvarMidia } from '../midiaAcoes';
import { Text } from '../responsive';
import { useSomAberto } from '../somAberto';
import { realWidth } from '../webFrame';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

let EV = null;
try {
  EV = require('expo-video');
} catch (e) {}

const srcOf = (v) => (typeof v === 'string' ? { uri: v } : v); // url ou arquivo do app (require)

// items: [{ photo, video, poster, title, sub }] · index: qual abre primeiro
// opts (conversas): topo(it) = botões do topo (estrela, encaminhar); acoes(it, ctl) = itens do menu ⋮
// (Mostrar na conversa, Apagar, Denunciar…). O menu sempre tem Todas as mídias, Compartilhar, Salvar e Girar.
let openListener = null;
export const openMedia = (items, index = 0, opts = null) => openListener && openListener({ items: (items || []).filter((x) => x && (x.photo || x.video)), index, opts });

export function MediaViewerHost() {
  const [req, setReq] = useState(null);
  useEffect(() => {
    openListener = setReq;
    return () => (openListener = null);
  }, []);
  if (!req || !req.items.length) return null;
  return <MediaViewer items={req.items} start={req.index} opts={req.opts} onClose={() => setReq(null)} />;
}

export function MediaViewer({ items, start = 0, onClose, opts }) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  // No site a largura das telas fica presa na coluna do meio (760, src/webFrame.js); o player abre na
  // janela toda, então mede a largura de verdade do navegador. Antes o vídeo abria numa moldura em pé,
  // do tamanho da coluna, como uma telinha de celular.
  const larg = Platform.OS === 'web' ? realWidth() : width;
  const desk = Platform.OS === 'web' && larg >= 1000;
  const [i, setI] = useState(Math.max(0, Math.min(start, items.length - 1)));
  const it = items[i];
  const go = (d) => setI((x) => (x + d + items.length) % items.length);
  const [menu, setMenu] = useState(false);
  const [grade, setGrade] = useState(false);
  const [giro, setGiro] = useState(0);
  const [, refaz] = useState(0);
  useEffect(() => setGiro(0), [i]);
  const ctl = { fechar: onClose, irPara: setI, atualizar: () => refaz((n) => n + 1) };
  const url = it ? (it.video ? (typeof it.video === 'string' ? it.video : null) : typeof it.photo === 'string' ? it.photo : null) : null;
  const itensMenu = it
    ? [
        ...(items.length > 1 || (opts && opts.todas) ? [{ label: 'Todas as mídias', icon: 'grid-outline', onPress: () => setGrade(true) }] : []),
        ...((opts && opts.acoes && opts.acoes(it, ctl).filter((x) => !x.perigo)) || []),
        ...(url ? [{ label: 'Compartilhar', icon: 'share-social-outline', onPress: () => salvarMidia(url, { video: !!it.video, compartilhar: true }) }] : []),
        ...(url ? [{ label: 'Salvar', icon: 'download-outline', onPress: () => salvarMidia(url, { video: !!it.video }) }] : []),
        ...(it.photo ? [{ label: 'Girar', icon: 'refresh-outline', onPress: () => setGiro((g) => (g + 90) % 360) }] : []),
        ...((opts && opts.acoes && opts.acoes(it, ctl).filter((x) => x.perigo)) || []),
      ]
    : [];
  const botoesTopo = (it && opts && opts.topo && opts.topo(it, ctl)) || [];
  // Teclado no computador: setas passam, Esc fecha.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
    const key = (e) => {
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [items.length]);
  if (!it) return null;
  const many = items.length > 1;
  // Computador: moldura deitada (16:9), grande, no meio da janela.
  const frameH = desk ? Math.round(Math.min(height * 0.82, (Math.min(larg * 0.8, 1400) * 9) / 16)) : height;
  const frameW = desk ? Math.round((frameH * 16) / 9) : width;

  return (
    <Modal visible transparent deskFull animationType="fade" onRequestClose={onClose} statusBarTranslucent supportedOrientations={['portrait', 'landscape']}>
      <View style={[st.backdrop, desk && st.backdropDesk]}>
        {desk ? <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={onClose} accessibilityLabel="Fechar" /> : null}
        <View style={[st.frame, { width: frameW, height: frameH }, desk && st.frameDesk]}>
          {it.video && EV ? (
            <VideoItem key={i} source={srcOf(it.video)} poster={it.poster} />
          ) : it.video ? (
            <View style={st.center}><Text style={{ color: '#fff' }}>Vídeo indisponível neste aparelho.</Text></View>
          ) : (
            <Image source={srcOf(it.photo)} style={[StyleSheet.absoluteFill, giro ? { transform: [{ rotate: `${giro}deg` }] } : null]} resizeMode="contain" />
          )}

          {/* Topo: contagem e fechar */}
          <View style={[st.top, { paddingTop: desk ? 14 : insets.top + 10 }]} pointerEvents="box-none">
            {many ? <Text style={st.count}>{i + 1} de {items.length}</Text> : <View />}
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              {botoesTopo.map((b) => (
                <TouchableOpacity key={b.label} style={[st.btn, { marginRight: 8 }]} onPress={() => b.onPress(ctl)} accessibilityLabel={b.label} hitSlop={6}>
                  <Ionicons name={b.icon} size={21} color={b.cor || '#fff'} />
                </TouchableOpacity>
              ))}
              {itensMenu.length ? (
                <TouchableOpacity style={[st.btn, { marginRight: 8 }]} onPress={() => setMenu(true)} accessibilityLabel="Mais opções" hitSlop={6}>
                  <Ionicons name="ellipsis-vertical" size={20} color="#fff" />
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity style={st.btn} onPress={onClose} accessibilityLabel="Fechar" hitSlop={10}>
                <Ionicons name="close" size={24} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
          {menu ? (
            <View style={StyleSheet.absoluteFill}>
              <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={() => setMenu(false)} accessibilityLabel="Fechar o menu" />
              <View style={[st.menu, { top: (desk ? 14 : insets.top + 10) + 46 }]}>
                {itensMenu.map((m) => (
                  <TouchableOpacity key={m.label} style={st.menuItem} onPress={() => (setMenu(false), m.onPress(ctl))} accessibilityLabel={m.label}>
                    <Ionicons name={m.icon} size={19} color={m.perigo ? '#D64545' : '#2B2925'} />
                    <Text style={[st.menuT, m.perigo && { color: '#D64545' }]}>{m.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ) : null}
          {grade ? (
            // Todas as mídias: grade de miniaturas; tocar abre aquela.
            <View style={[StyleSheet.absoluteFill, { backgroundColor: '#0B0D12' }]}>
              <View style={[st.top, { position: 'relative', paddingTop: desk ? 14 : insets.top + 10 }]}>
                <Text style={st.count}>Todas as mídias · {items.length}</Text>
                <TouchableOpacity style={st.btn} onPress={() => setGrade(false)} accessibilityLabel="Voltar" hitSlop={10}>
                  <Ionicons name="close" size={24} color="#fff" />
                </TouchableOpacity>
              </View>
              <ScrollView contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', padding: 4 }}>
                {items.map((x, k) => (
                  <TouchableOpacity key={k} onPress={() => (setI(k), setGrade(false))} style={{ width: `${100 / (desk ? 5 : 3)}%`, aspectRatio: 1, padding: 2 }} accessibilityLabel={`Abrir a mídia ${k + 1}`}>
                    {x.photo || x.poster ? (
                      <Image source={srcOf(x.photo || x.poster)} style={{ flex: 1, borderRadius: 6, backgroundColor: '#222' }} resizeMode="cover" />
                    ) : (
                      <View style={{ flex: 1, borderRadius: 6, backgroundColor: '#222', alignItems: 'center', justifyContent: 'center' }}>
                        <Ionicons name="play" size={26} color="#fff" />
                      </View>
                    )}
                    {x.estrela ? <Ionicons name="star" size={14} color="#F5C331" style={{ position: 'absolute', right: 6, bottom: 6 }} /> : null}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          ) : null}

          {/* Anterior e próximo */}
          {many ? (
            <>
              <TouchableOpacity style={[st.btn, st.prev]} onPress={() => go(-1)} accessibilityLabel="Anterior" hitSlop={10}>
                <Ionicons name="chevron-back" size={26} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity style={[st.btn, st.next]} onPress={() => go(1)} accessibilityLabel="Próximo" hitSlop={10}>
                <Ionicons name="chevron-forward" size={26} color="#fff" />
              </TouchableOpacity>
            </>
          ) : null}

          {it.title || it.sub ? (
            <View style={[st.caption, { paddingBottom: desk ? (it.video ? 64 : 16) : insets.bottom + (it.video ? 70 : 16) }]} pointerEvents="none">
              {it.title ? <Text style={st.title} numberOfLines={2}>{it.title}</Text> : null}
              {it.sub ? <Text style={st.sub} numberOfLines={2}>{it.sub}</Text> : null}
            </View>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

// Player de verdade: começa tocando com som, com os controles do aparelho (play/pausa, barra de
// tempo, volume e tela cheia).
function VideoItem({ source, poster }) {
  // Vídeo com som: o microfone da Lotus para de ouvir enquanto ele está aberto (senão o vídeo fica mudo).
  useSomAberto(true);
  if (Platform.OS === 'web') return <VideoWeb source={source} poster={poster} />;
  return <VideoNativo source={source} />;
}

// No site: o <video> do próprio navegador. O player do expo-video no navegador às vezes ficava parado no
// primeiro quadro, sem começar e sem controles para tocar. Aqui o navegador mostra os controles dele, e se
// ele bloquear começar com som (regra de autoplay do Chrome), o vídeo começa sem som e aparece o botão
// "Ativar o som".
function VideoWeb({ source, poster }) {
  const ref = React.useRef(null);
  const [semSom, setSemSom] = useState(false);
  const uri = source && source.uri ? source.uri : source;
  useEffect(() => {
    const v = ref.current;
    if (!v) return undefined;
    let vivo = true;
    const tentar = () => {
      const p = v.play();
      if (p && p.catch)
        p.catch((err) => {
          if (!vivo) return;
          // Só cai para "sem som" se o navegador bloqueou o som; outro erro (ainda carregando): tenta de novo.
          if (err && err.name && err.name !== 'NotAllowedError') return v.addEventListener('canplay', () => vivo && v.play().catch(() => {}), { once: true });
          v.muted = true;
          setSemSom(true);
          v.play().catch(() => {});
        });
    };
    // Toca na hora, ainda dentro do toque em "Assistir": assim o navegador deixa começar COM som
    // (esperar o vídeo carregar fazia o Chrome bloquear o som e o vídeo começava mudo).
    v.muted = false;
    v.volume = 1;
    tentar();
    return () => {
      vivo = false;
      try {
        v.pause();
      } catch (e) {}
    };
  }, [uri]);
  const ativarSom = () => {
    const v = ref.current;
    if (!v) return;
    v.muted = false;
    v.play().catch(() => {});
    setSemSom(false);
  };
  return (
    <View style={StyleSheet.absoluteFill}>
      {React.createElement('video', {
        ref,
        src: typeof uri === 'string' ? uri : undefined,
        poster: typeof poster === 'string' ? poster : undefined,
        controls: true,
        playsInline: true,
        preload: 'auto',
        controlsList: 'nodownload',
        style: { width: '100%', height: '100%', objectFit: 'contain', backgroundColor: '#000', display: 'block' },
      })}
      {semSom ? (
        <TouchableOpacity onPress={ativarSom} style={st.somBtn} accessibilityLabel="Ativar o som">
          <Ionicons name="volume-high" size={18} color="#fff" />
          <Text style={st.somT}>Ativar o som</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

function VideoNativo({ source }) {
  const player = EV.useVideoPlayer(source, (p) => {
    p.loop = false;
    p.muted = false;
    p.volume = 1;
    p.play();
  });
  // O microfone da Lotus desliga logo depois de o vídeo abrir; se o Android tirou o som ou pausou o
  // vídeo nesse instante, ele volta tocando com som.
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        player.muted = false;
        player.volume = 1;
        if (!player.playing) player.play();
      } catch (e) {}
    }, 900);
    return () => clearTimeout(t);
  }, [player]);
  return <EV.VideoView player={player} style={StyleSheet.absoluteFill} contentFit="contain" nativeControls allowsFullscreen allowsPictureInPicture={false} />;
}

const st = StyleSheet.create({
  menu: { position: 'absolute', right: 12, minWidth: 230, backgroundColor: '#fff', borderRadius: 16, paddingVertical: 6, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 16, elevation: 12 },
  menuItem: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  menuT: { color: '#2B2925', fontSize: 15.5, marginLeft: 12 },
  backdrop: { flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' },
  backdropDesk: { backgroundColor: 'rgba(20,18,14,0.78)', ...(Platform.OS === 'web' ? { backdropFilter: 'blur(10px)' } : null) },
  frame: { backgroundColor: '#000', overflow: 'hidden' },
  frameDesk: { borderRadius: 24, borderWidth: 2, borderColor: 'rgba(245,195,49,0.55)', shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 30, shadowOffset: { width: 0, height: 10 } },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  top: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14 },
  count: { color: '#fff', fontWeight: '700', backgroundColor: 'rgba(0,0,0,0.45)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, overflow: 'hidden' },
  btn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  prev: { position: 'absolute', left: 12, top: '50%', marginTop: -22 },
  next: { position: 'absolute', right: 12, top: '50%', marginTop: -22 },
  caption: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 18, paddingTop: 30, backgroundColor: 'rgba(0,0,0,0.35)' },
  title: { color: '#fff', fontWeight: '800', fontSize: 16 },
  sub: { color: 'rgba(255,255,255,0.8)', fontSize: 12.5, marginTop: 2 },
  somBtn: { position: 'absolute', top: 70, left: '50%', transform: [{ translateX: -75 }], width: 150, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.7)', borderRadius: 22, paddingVertical: 10, borderWidth: 1, borderColor: 'rgba(245,195,49,0.7)' },
  somT: { color: '#fff', fontWeight: '800', marginLeft: 6 },
});
