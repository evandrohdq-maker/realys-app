import React, { useEffect, useRef, useState } from 'react';
import { ClipeCard, videoDoLink } from '../../../components/LinkCard';
import MusicaCartao from '../../../components/MusicaCartao';
import { KeyboardLift } from '../../../keyboard';
import { PHOTO_RULE } from '../../../moderation';
import { View, StyleSheet, Modal, TouchableOpacity, ScrollView, Pressable, Platform, Image, Alert } from 'react-native';
import { Text, TextInput } from '../../../responsive';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../../theme';
import { Photo, StoryPhoto } from '../../../components/ui';
import { STORY_BACKGROUNDS, STORY_SAMPLE_PHOTOS } from '../../../homeData';
import { useStore } from '../../../store';
import * as ImagePicker from 'expo-image-picker';
import { STORY_EFFECTS, effectStyle, STORY_VIDEO_MAX_S, smoothOf } from '../../../storyEffects';
import { StoryMusicPlayer, MusicSticker, MusicPicker } from '../../../components/StoryMusic';
import StoryCamera from '../../../components/StoryCamera';
import StoryEffectOverlay from '../../../components/StoryEffectOverlay';
import StoryFrame, { storyDesk } from '../../../components/StoryFrame';
import { ShowStoryCard } from '../../../components/ArtistBooking';
import { abrirDestacar } from '../../../components/Destacar';
import EnviarSheet from '../../../components/EnviarSheet';
import { api, mediaUrl } from '../../../api';
import { useServerProfileOpen } from '../../../profileOpen';
import { beautify } from '../../../beautify';
import Brilho from '../../../components/Brilho';

// Story só de texto sem cor escolhida: fundo claro (marfim) e letra escura. A cor de fundo é opção.
export const STORY_PLAIN = '#FAF8FF';
const isLightBg = (c) => {
  const m = String(c || STORY_PLAIN).replace('#', '');
  if (m.length !== 6) return false;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(m.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 186;
};

let EV = null;
try {
  EV = require('expo-video');
} catch (e) {}

// Foto do registro como cartão (estilo Facebook): a própria foto desfocada no fundo e, no meio, a foto
// inteira, com cantos arredondados, no tamanho certo dela (sem cortar).
function FotoCartao({ uri, effect }) {
  const [caixa, setCaixa] = useState(null);
  const [asp, setAsp] = useState(null);
  useEffect(() => {
    let vivo = true;
    setAsp(null);
    if (uri) Image.getSize(uri, (w, h) => vivo && w > 0 && h > 0 && setAsp(w / h), () => vivo && setAsp(0.8));
    return () => {
      vivo = false;
    };
  }, [uri]);
  let card = null;
  if (caixa && asp) {
    const maxW = caixa.w - 36;
    const maxH = caixa.h - 300; // espaço do topo (nome, música) e de baixo (botões)
    const w = Math.min(maxW, maxH * asp);
    card = { width: Math.round(w), height: Math.round(w / asp) };
  }
  return (
    <View style={StyleSheet.absoluteFill} onLayout={(e) => setCaixa({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      <Photo uri={uri} style={[StyleSheet.absoluteFill, { opacity: 0.6 }]} blur={30} fallback="🌅" />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.35)' }]} />
      {card ? (
        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
          <View style={[card, { borderRadius: 16, overflow: 'hidden', backgroundColor: '#000' }]}>
            <Photo uri={uri} style={[StyleSheet.absoluteFill, effectStyle(effect)]} fit="cover" fallback="🌅" />
            <StoryEffectOverlay effect={effect} onImage />
          </View>
        </View>
      ) : null}
    </View>
  );
}

// Vídeo do story: toca uma vez, com som, e para quando o story pausa.
// Com música escolhida, o som do vídeo fica mudo (toca só a música).
function StoryVideo({ uri, paused, style, loop, muted, onDuration, onEnd }) {
  const player = EV.useVideoPlayer({ uri }, (p) => {
    p.loop = !!loop;
    p.muted = !!muted;
    p.play();
  });
  // Duração de verdade (vídeo do servidor não traz) e fim do vídeo: o story passa para o próximo.
  useEffect(() => {
    const subs = [];
    try {
      subs.push(player.addListener('sourceLoad', (e) => {
        const d = e && e.duration ? e.duration : player.duration;
        if (d > 0 && onDuration) onDuration(d);
      }));
      subs.push(player.addListener('playToEnd', () => onEnd && onEnd()));
      subs.push(player.addListener('statusChange', (e) => {
        if (e && e.status === 'readyToPlay' && player.duration > 0 && onDuration) onDuration(player.duration);
      }));
    } catch (e) {}
    return () => subs.forEach((x) => x && x.remove && x.remove());
  }, [player]);
  useEffect(() => {
    try {
      player.muted = !!muted;
    } catch (e) {}
  }, [muted]);
  useEffect(() => {
    if (paused) player.pause();
    else player.play();
  }, [paused]);
  return <EV.VideoView player={player} style={style} contentFit="cover" nativeControls={false} surfaceType="textureView" allowsFullscreen={false} allowsPictureInPicture={false} />;
}

const STORY_MS = 5000; // tempo de cada story na tela
const TICK = 50;

// Tela cheia do story: barrinhas de progresso, toque à direita avança, à esquerda volta,
// segurar pausa. Dá para responder (vai para Mensagens) e, nos patrocinados, abrir a oferta.
// Estilo do Facebook: nome e tempo na mesma linha, a música embaixo do nome, botões na lateral direita
// (Reels, Destacar, Compartilhar, Enviar) e, no meu registro, quem viu + Adicionar novo e
// Compartilhar como post embaixo.
export function StoryViewer({ groups, start, visible, onClose, onSeen, onReply, onCta, isMine, onProfile, onAdd, onSharePost, onShareReel }) {
  const insets = useSafeAreaInsets();
  const { state, dispatch } = useStore();
  // Prévia ou perfil aberto por cima (tocou no nome): o story espera parado.
  const srvProfileOpen = useServerProfileOpen();
  const covered = !!onProfile && !!(state.viewProfile || state.viewCompany || srvProfileOpen);
  const [gi, setGi] = useState(0);
  const [ii, setIi] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [typing, setTyping] = useState(false);
  const [reply, setReply] = useState('');
  const [sent, setSent] = useState(false);
  const [enviar, setEnviar] = useState(false);
  const pos = useRef({ gi: 0, ii: 0 });
  // Voltou do perfil (a prévia fechou): o story continua de onde parou.
  const pausouPerfil = useRef(false);
  useEffect(() => {
    if (!covered && pausouPerfil.current) {
      const t = setTimeout(() => {
        pausouPerfil.current = false;
        setPaused(false);
      }, 250);
      return () => clearTimeout(t);
    }
  }, [covered]);

  useEffect(() => {
    if (!visible) return;
    setGi(start || 0);
    setIi(0);
    setProgress(0);
    setPaused(false);
    setTyping(false);
    setReply('');
  }, [visible, start]);

  pos.current = { gi, ii };
  const group = groups[gi];
  // Foto e texto ficam 5 s; vídeo fica o tempo dele (até 30 s).
  const cur = group ? group.items[Math.min(ii, group.items.length - 1)] : null;
  // Vídeo sem a duração salva (veio do servidor): usa a que o player descobre ao carregar.
  const [vidSecs, setVidSecs] = useState({});
  const secsOf = (it) => it.secs || vidSecs[it.id] || STORY_VIDEO_MAX_S;
  // Foto ou texto com música: fica o tempo do clipe escolhido na roda de duração (até 30 s).
  const dur = cur && cur.video ? Math.min(STORY_VIDEO_MAX_S, secsOf(cur)) * 1000 : cur && cur.music && cur.music.len ? Math.min(STORY_VIDEO_MAX_S, cur.music.len) * 1000 : STORY_MS;

  useEffect(() => {
    if (visible && group) onSeen && onSeen(group.id);
    setSent(false);
  }, [visible, gi]);
  // Registro do servidor: avisa que vi (o dono vê quem viu). No meu, busca quem viu (fotos e total).
  const [vistos, setVistos] = useState(null);
  const atual = cur && cur.serverId ? cur.serverId : null;
  useEffect(() => {
    setVistos(null);
    if (!visible || !atual || !group) return;
    let vivo = true;
    if (group.mine) api('GET', `/stories/${atual}/vistos`).then((r) => vivo && setVistos(r)).catch(() => {});
    else api('POST', `/stories/${atual}/visto`).catch(() => {});
    return () => {
      vivo = false;
    };
  }, [visible, atual, group && group.mine]);

  const next = () => {
    const { gi: g, ii: i } = pos.current;
    const grp = groups[g];
    if (!grp) return onClose();
    setProgress(0);
    if (i < grp.items.length - 1) setIi(i + 1);
    else if (g < groups.length - 1) {
      setGi(g + 1);
      setIi(0);
    } else onClose();
  };
  const prev = () => {
    const { gi: g, ii: i } = pos.current;
    setProgress(0);
    if (i > 0) setIi(i - 1);
    else if (g > 0) {
      setGi(g - 1);
      setIi(groups[g - 1].items.length - 1);
    }
  };

  useEffect(() => {
    if (!visible || paused || typing || covered || enviar) return;
    const t = setInterval(() => setProgress((p) => Math.min(1, p + TICK / dur)), TICK);
    return () => clearInterval(t);
  }, [visible, paused, typing, covered, enviar, gi, ii, dur]);

  // Terminou o tempo do story: passa para o próximo.
  useEffect(() => {
    if (visible && progress >= 1) next();
  }, [progress]);

  if (!group) return null;
  const item = group.items[Math.min(ii, group.items.length - 1)];
  // Story só de texto com fundo claro: barrinhas e nome escuros (brancos sumiam no fundo).
  const claro = !item.image && !item.video && !item.showCard && isLightBg(item.bg);
  const ink = claro ? colors.text : '#fff';

  const send = () => {
    const t = reply.trim();
    if (!t) return;
    onReply && onReply(group, t);
    setReply('');
    setTyping(false);
    setSent(true);
  };

  return (
    <Modal visible={visible} animationType="fade" transparent={storyDesk()} onRequestClose={onClose} statusBarTranslucent>
      <StoryFrame>
      <KeyboardLift style={{ flex: 1, backgroundColor: '#000' }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {item.video && EV ? (
          <View style={StyleSheet.absoluteFill}>
            <StoryVideo
              key={item.id}
              uri={item.video}
              muted={!!item.music && !item.music.somVideo}
              paused={paused || typing || covered}
              style={StyleSheet.absoluteFill}
              onDuration={(d) => !item.secs && setVidSecs((v) => (v[item.id] ? v : { ...v, [item.id]: Math.ceil(d) }))}
              onEnd={next}
            />
            <StoryEffectOverlay effect={item.effect} />
          </View>
        ) : item.link && videoDoLink(item.link.url) ? (
          // Registro com clipe do YouTube: fundo escuro; o cartão fica por cima das áreas de toque (lá embaixo).
          <View style={[StyleSheet.absoluteFill, { backgroundColor: '#0B0D1A' }]} />
        ) : item.showCard ? (
          <View style={[StyleSheet.absoluteFill, { justifyContent: 'center' }]}>
            <ShowStoryCard card={item.showCard} style={{ borderRadius: 0, width: '100%' }} />
          </View>
        ) : item.image ? (
          <FotoCartao uri={item.image} effect={item.effect} />
        ) : (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: item.bg || STORY_PLAIN, alignItems: 'center', justifyContent: 'center', padding: 30 }]}>
            <Text style={[styles.textStory, isLightBg(item.bg) && { color: colors.text }]}>{item.text}</Text>
          </View>
        )}
        {visible && item.music ? <StoryMusicPlayer key={item.id} music={item.music} paused={paused || typing || covered} /> : null}
        {(item.image || item.video) && item.text ? (
          <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', padding: 30 }]} pointerEvents="none">
            <Text style={[styles.textStory, styles.textOnPhoto]}>{item.text}</Text>
          </View>
        ) : null}

        {/* Áreas de toque: esquerda volta, direita avança, segurar pausa */}
        <View style={[StyleSheet.absoluteFill, { flexDirection: 'row' }]}>
          <Pressable style={{ flex: 3 }} onPress={prev} onLongPress={() => setPaused(true)} onPressOut={() => setPaused(false)} delayLongPress={180} />
          <Pressable style={{ flex: 7 }} onPress={next} onLongPress={() => setPaused(true)} onPressOut={() => setPaused(false)} delayLongPress={180} />
        </View>
        {item.link && videoDoLink(item.link.url) && !item.video && !item.image ? (
          <View style={[StyleSheet.absoluteFill, { justifyContent: 'center', paddingHorizontal: 18 }]} pointerEvents="box-none">
            {/* Tocar no cartão: o registro fecha e o clipe abre no player do Realyz. */}
            <ClipeCard link={item.link} escuro antes={onClose} />
          </View>
        ) : null}
        {item.music && item.music.cartao && !item.video && !item.image ? (
          <View style={[StyleSheet.absoluteFill, { justifyContent: 'center' }]} pointerEvents="box-none">
            {/* Cartão da música: "Ouça mais" fecha o registro e toca no player do Realyz. */}
            <MusicaCartao music={item.music} grande dispatch={dispatch} onAntes={onClose} />
          </View>
        ) : null}

        <View style={[styles.top, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
          <View style={styles.bars}>
            {group.items.map((it, k) => (
              <View key={it.id} style={[styles.barTrack, claro && { backgroundColor: 'rgba(0,0,0,0.15)' }]}>
                <View style={[styles.barFill, claro && { backgroundColor: colors.text }, { width: `${(k < ii ? 1 : k === ii ? progress : 0) * 100}%` }]} />
              </View>
            ))}
          </View>
          <View style={styles.header}>
            {/* Tocar na foto ou no nome: prévia do perfil (ou o perfil, se for amigo). */}
            <TouchableOpacity
              style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}
              activeOpacity={0.8}
              disabled={!onProfile || !!group.mine}
              onPress={() => {
                // Abriu o perfil de quem postou: o story (e a música) param na hora e ficam parados até voltar.
                setPaused(true);
                pausouPerfil.current = true;
                onProfile && onProfile(group);
              }}
              accessibilityLabel={`Ver perfil de ${group.name}`}
            >
              {isMine && gi === 0 && group.mine ? (
                <View style={[styles.headAvatar, { backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }]}>
                  <Text style={{ color: '#fff', fontWeight: '800' }}>{group.name[0]}</Text>
                </View>
              ) : (
                <Photo uri={group.avatar} style={styles.headAvatar} fallback="🙂" />
              )}
              <View style={{ flex: 1, marginLeft: 10 }}>
                {/* Nome e tempo na mesma linha; a música embaixo (como no Facebook). */}
                <Text style={[styles.headName, claro && { color: ink, textShadowRadius: 0 }]} numberOfLines={1}>
                  {group.name} <Ionicons name="shield-checkmark" size={13} color={colors.gold} />
                  <Text style={[styles.headTime, claro && { color: colors.muted }]}>{'  '}{group.sponsored ? 'Patrocinado' : item.time}</Text>
                </Text>
                {item.music ? (
                  <Text style={[styles.headMusic, claro && { color: colors.muted, textShadowRadius: 0 }]} numberOfLines={1}>
                    <Ionicons name="musical-notes" size={12} color={claro ? colors.muted : '#fff'} /> {[item.music.artist, item.music.title].filter(Boolean).join(' · ')}
                  </Text>
                ) : null}
              </View>
            </TouchableOpacity>
            {paused ? <Ionicons name="pause" size={18} color={ink} style={{ marginRight: 10 }} /> : null}
            <TouchableOpacity style={styles.close} onPress={onClose} accessibilityLabel="Fechar registro">
              <Ionicons name="close" size={24} color={ink} />
            </TouchableOpacity>
          </View>
          {item.music && !item.music.cartao ? <MusicSticker music={item.music} style={{ marginTop: 10, marginLeft: 4 }} /> : null}
        </View>

        {/* Lateral direita: Reels, Destacar, Compartilhar e Enviar. */}
        <View style={[styles.lateral, { top: insets.top + (item.music ? 132 : 92) }]} pointerEvents="box-none">
          {group.mine && item.video && onShareReel ? (
            <TouchableOpacity style={styles.latBtn} onPress={() => (setPaused(true), onShareReel(item, group))} accessibilityLabel="Publicar este registro nos Reels">
              <Ionicons name="film-outline" size={24} color={ink} />
            </TouchableOpacity>
          ) : null}
          {group.mine && item.time !== 'destaque' && !item.ref ? (
            <TouchableOpacity
              style={styles.latBtn}
              onPress={() => {
                setPaused(true);
                abrirDestacar({ kind: 'story', id: item.id, image: item.image || null, video: item.video || null, text: item.text || '' });
              }}
              accessibilityLabel="Destacar este registro"
            >
              <Ionicons name="star-outline" size={24} color={ink} />
            </TouchableOpacity>
          ) : null}
          {group.mine && onSharePost && !item.showCard ? (
            <TouchableOpacity style={styles.latBtn} onPress={() => (setPaused(true), onSharePost(item, group))} accessibilityLabel="Compartilhar como post">
              <Ionicons name="share-social-outline" size={24} color={ink} />
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity style={styles.latBtn} onPress={() => setEnviar(true)} accessibilityLabel="Enviar este registro para amigos">
            <Ionicons name="paper-plane-outline" size={24} color={ink} />
          </TouchableOpacity>
        </View>

        <View style={[styles.bottom, { paddingBottom: insets.bottom + 12 }]} pointerEvents="box-none">
          {item.caption ? <Text style={styles.caption}>{item.caption}</Text> : null}
          {group.cta ? (
            <TouchableOpacity style={styles.cta} onPress={() => onCta && onCta(group)}><Brilho radius={21} />
              <Ionicons name="chevron-up" size={16} color={colors.onPrimary} />
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: colors.onPrimary, fontWeight: '700', marginLeft: 6 }}>{group.cta}</Text>
            </TouchableOpacity>
          ) : null}
          {group.mine ? (
            <View style={styles.meuRodape}>
              {/* Quem viu, à esquerda; Adicionar novo e Compartilhar como post, à direita. */}
              {(() => {
                const total = vistos ? vistos.total : item.views || 0;
                const fotos = vistos ? vistos.pessoas.slice(0, 3) : [];
                return (
                  <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }} accessibilityLabel={`${total} visualizadores`}>
                    <Ionicons name="eye-outline" size={20} color="#fff" />
                    <Text style={styles.vistosN}>{total}</Text>
                    {fotos.map((u, k) => (
                      <Photo key={u.id} uri={u.photo ? mediaUrl(u.photo) : null} style={[styles.vistoFoto, { marginLeft: k ? -8 : 8 }]} fallback="🙂" />
                    ))}
                  </View>
                );
              })()}
              {onAdd ? (
                <TouchableOpacity style={styles.rodBtn} onPress={() => (onClose(), setTimeout(onAdd, 250))} accessibilityLabel="Adicionar novo registro">
                  <Ionicons name="add-circle-outline" size={28} color="#fff" />
                </TouchableOpacity>
              ) : null}
              {onSharePost && !item.showCard ? (
                <TouchableOpacity style={styles.rodBtn} onPress={() => (setPaused(true), onSharePost(item, group))} accessibilityLabel="Compartilhar este registro como post">
                  <Ionicons name="arrow-redo-outline" size={28} color="#fff" />
                </TouchableOpacity>
              ) : null}
            </View>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <TextInput
                style={styles.reply}
                placeholder={sent ? 'Resposta enviada ✓' : `Responder a ${group.name.split(' ')[0]}…`}
                placeholderTextColor="rgba(255,255,255,0.8)"
                value={reply}
                onChangeText={setReply}
                onFocus={() => setTyping(true)}
                onBlur={() => setTyping(false)}
                onSubmitEditing={send}
                returnKeyType="send"
              />
              <TouchableOpacity style={styles.sendBtn} onPress={send} accessibilityLabel="Enviar resposta">
                <Ionicons name={reply.trim() ? 'send' : 'heart-outline'} size={20} color="#fff" />
              </TouchableOpacity>
            </View>
          )}
        </View>
      </KeyboardLift>
      <EnviarSheet
        visible={enviar}
        onClose={() => setEnviar(false)}
        titulo={`Registro de ${group.name}`}
        texto={`Olha o registro de ${group.name} no Realyz${item.text ? `: "${String(item.text).slice(0, 80)}"` : ''}`}
      />
      </StoryFrame>
    </Modal>
  );
}

// Criar o próprio story: texto sobre uma cor, ou foto/vídeo curto (até 30 s) da câmera ou da galeria,
// com efeitos de imagem (luz, contraste, cor) para melhorar a qualidade.
export function StoryComposer({ visible, onClose, onPublish }) {
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [bg, setBg] = useState(null); // sem fundo colorido: a cor é opção do cliente
  const [media, setMedia] = useState(null); // { kind: 'image' | 'video', uri, secs }
  const [effect, setEffect] = useState('original');
  // Pele suave de verdade: a foto alisada fica pronta enquanto a pessoa escolhe o efeito
  // (a prévia já mostra o resultado) e é ela que vai no story. A cor do efeito é aplicada na hora de mostrar.
  const [smoothed, setSmoothed] = useState(null); // { key: uri|efeito, uri }
  useEffect(() => {
    if (!media || media.kind !== 'image' || !smoothOf(effect)) return;
    const key = media.uri + '|' + effect;
    if (smoothed && smoothed.key === key) return;
    let vivo = true;
    beautify(media.uri, effect).then((u) => vivo && setSmoothed({ key, uri: u }));
    return () => (vivo = false);
  }, [media, effect]);
  const smoothUri = media && media.kind === 'image' && smoothOf(effect) && smoothed && smoothed.key === media.uri + '|' + effect ? smoothed.uri : null;
  const [writing, setWriting] = useState(false);
  const [music, setMusic] = useState(null); // música do story (galeria do Realyz)
  const [picking, setPicking] = useState(false);
  const [camera, setCamera] = useState(null); // 'foto' | 'video': câmera do Realyz aberta

  useEffect(() => {
    if (!visible) return;
    setText('');
    setBg(null);
    setMedia(null);
    setEffect('original');
    setWriting(false);
    setMusic(null);
    setPicking(false);
    setCamera(null);
  }, [visible]);

  const take = async (how) => {
    // Foto e vídeo pela câmera do Realyz (sai igual à prévia, sem inverter, e com efeitos na hora).
    if (how !== 'galeria') return setCamera(how);
    try {
      const camera = how !== 'galeria';
      const perm = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return Alert.alert('Permissão', camera ? 'Permita a câmera para fazer o registro.' : 'Permita o acesso às fotos e vídeos do celular.');
      const opts = {
        mediaTypes: how === 'foto' ? ['images'] : how === 'video' ? ['videos'] : ['images', 'videos'],
        quality: 0.9,
        videoMaxDuration: STORY_VIDEO_MAX_S,
      };
      const r = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
      if (r.canceled || !r.assets || !r.assets[0]) return;
      const a = r.assets[0];
      if (a.type === 'video') {
        const secs = a.duration ? Math.round(a.duration / 1000) : 0;
        if (secs > STORY_VIDEO_MAX_S) return Alert.alert('Vídeo longo', `O registro aceita vídeo de até ${STORY_VIDEO_MAX_S} segundos. Este tem ${secs} s.`);
        setMedia({ kind: 'video', uri: a.uri, secs: secs || STORY_VIDEO_MAX_S });
      } else setMedia({ kind: 'image', uri: a.uri });
      setEffect('auto'); // já abre com o ajuste automático; a pessoa troca se quiser
    } catch (e) {
      Alert.alert('Registro', 'Não deu para abrir a câmera ou a galeria.');
    }
  };

  const ready = !!(text.trim() || media);
  const publish = () => {
    if (!ready) return;
    const item = { id: 'me' + Date.now(), at: Date.now(), text: text.trim(), bg: bg || STORY_PLAIN, time: 'agora', views: 0 };
    // O trecho da música é o que a pessoa escolheu na duração; se trocou o vídeo depois por um mais
    // curto, o trecho não passa do tamanho do vídeo. Foto não usa o "som do vídeo".
    if (music) {
      const vid = media && media.kind === 'video' && media.secs ? Math.min(STORY_VIDEO_MAX_S, media.secs) : 0;
      item.music = vid ? { ...music, len: Math.min(music.len || vid, vid) } : { ...music, somVideo: undefined };
    }
    if (media && media.kind === 'image') Object.assign(item, { image: smoothUri || media.uri, effect });
    if (media && media.kind === 'video') Object.assign(item, { video: media.uri, secs: media.secs, effect });
    const go = async () => {
      // Efeito com pele suave e a foto alisada ainda não ficou pronta: alisa agora.
      if (media && media.kind === 'image' && smoothOf(effect) && !smoothUri) item.image = await beautify(media.uri, effect);
      onPublish(item);
    };
    if (!media) return go();
    Alert.alert('Antes de publicar', PHOTO_RULE, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Está dentro da regra', onPress: go },
    ]);
  };

  const fx = effectStyle(effect);
  // Sem foto e sem cor: tela clara, letras e botões escuros.
  const light = !media && isLightBg(bg);
  const ink = light ? colors.text : '#fff';
  // No computador: uma caixa em pé no meio da tela (menos de 1/3 da largura), não a tela inteira.
  const deskBox = storyDesk();
  return (
    <Modal visible={visible} animationType="slide" transparent={deskBox} onRequestClose={onClose}><StoryFrame bg={media ? '#000' : bg || STORY_PLAIN}><KeyboardLift style={{ flex: 1 }}>
      <View style={{ flex: 1, backgroundColor: media ? '#000' : bg || STORY_PLAIN }}>
        {media && media.kind === 'video' && EV ? <View style={StyleSheet.absoluteFill}><StoryVideo key={media.uri} uri={media.uri} loop muted={!!music && !music.somVideo} paused={false} style={StyleSheet.absoluteFill} /><StoryEffectOverlay effect={effect} /></View> : null}
        {visible && music && !picking ? <StoryMusicPlayer music={music} paused={false} /> : null}
        {media && media.kind === 'image' ? <View style={StyleSheet.absoluteFill}><StoryPhoto uri={smoothUri || media.uri} extra={fx} /><StoryEffectOverlay effect={effect} onImage /></View> : null}
        <View style={[styles.composerTop, { paddingTop: insets.top + 10 }]}>
          <TouchableOpacity style={styles.close} onPress={media ? () => setMedia(null) : onClose} accessibilityLabel={media ? 'Tirar a foto ou o vídeo' : 'Cancelar'}>
            <Ionicons name={media ? 'arrow-back' : 'close'} size={24} color={ink} />
          </TouchableOpacity>
          <Text style={{ color: ink, fontWeight: '700', fontSize: 16 }}>Novo registro</Text>
          <TouchableOpacity style={[styles.publish, light && { backgroundColor: colors.primary }, !ready && { opacity: 0.5 }]} onPress={publish}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: colors.primaryDark, fontWeight: '800' }}>Publicar</Text>
          </TouchableOpacity>
        </View>
        {/* Adicionar música: abre a galeria de músicas do Realyz. Com música, mostra a figurinha (tocar troca). */}
        <View style={{ paddingHorizontal: 14, marginTop: 12, flexDirection: 'row' }}>
          {music ? (
            <MusicSticker music={music} onPress={() => setPicking(true)} />
          ) : (
            <TouchableOpacity onPress={() => setPicking(true)} style={[styles.addText, light && styles.capBtnLight, light && { borderWidth: 1 }]} accessibilityLabel="Adicionar música ao registro">
              <Ionicons name="musical-notes-outline" size={16} color={light ? colors.primary : '#fff'} />
              <Text numberOfLines={1} style={{ color: ink, fontWeight: '700', marginLeft: 6 }}>Música</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
          {media && !writing && !text ? (
            <TouchableOpacity onPress={() => setWriting(true)} style={styles.addText} accessibilityLabel="Escrever no registro">
              <Ionicons name="text-outline" size={16} color="#fff" />
              <Text numberOfLines={1} style={{ color: '#fff', fontWeight: '700', marginLeft: 6 }}>Escrever</Text>
            </TouchableOpacity>
          ) : (
            <TextInput
              style={[styles.textStory, media && styles.textOnPhoto, light && { color: colors.text }, { minHeight: 120 }]}
              placeholder="Conte o que você está vivendo…"
              placeholderTextColor={light ? colors.muted : 'rgba(255,255,255,0.75)'}
              value={text}
              onChangeText={setText}
              multiline
              autoFocus={!media || writing}
            />
          )}
        </View>

        <View style={[styles.palette, light && { backgroundColor: 'transparent' }, { paddingBottom: insets.bottom + 16 }]}>
          {media ? (
            <>
              <Text style={{ color: '#fff', fontWeight: '700', marginBottom: 8 }}>Efeitos</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                {STORY_EFFECTS.map((e) => {
                  const on = effect === e.key;
                  return (
                    <TouchableOpacity key={e.key} onPress={() => setEffect(e.key)} style={styles.fxItem} accessibilityLabel={`Efeito ${e.label}`}>
                      <View style={[styles.fxThumb, on && styles.fxThumbOn]}>
                        {media.kind === 'image' ? (
                          <>
                            <Image source={{ uri: media.uri }} style={[styles.fxImg, effectStyle(e.key)]} />
                            <StoryEffectOverlay effect={e.key} onImage />
                          </>
                        ) : (
                          <Ionicons name={e.icon} size={20} color="#fff" />
                        )}
                      </View>
                      <Text numberOfLines={1} style={[styles.fxLabel, on && { color: colors.gold }]}>{e.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
              <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 11, marginTop: 8 }}>
                {media.kind === 'video' ? `Vídeo de ${media.secs} s · ` : ''}Fica no ar por 24 horas, todo mundo pode ver.
              </Text>
            </>
          ) : (
            <>
              <View style={{ flexDirection: 'row', marginBottom: 12 }}>
                {[
                  ['foto', 'camera-outline', 'Foto'],
                  ['video', 'videocam-outline', `Vídeo ${STORY_VIDEO_MAX_S}s`],
                  ['galeria', 'images-outline', 'Galeria'],
                ].map(([k, icon, label]) => (
                  <TouchableOpacity key={k} onPress={() => take(k)} style={[styles.capBtn, light && styles.capBtnLight]} accessibilityLabel={label}>
                    <Ionicons name={icon} size={22} color={light ? colors.primary : '#fff'} />
                    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: ink, fontWeight: '700', fontSize: 12, marginTop: 3 }}>{label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={{ color: ink, fontWeight: '700', marginBottom: 8 }}>Fundo (opcional)</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                {/* Sem fundo: o padrão, claro. */}
                <TouchableOpacity style={[styles.swatch, styles.swatchPlain, !bg && styles.swatchOnLight]} onPress={() => setBg(null)} accessibilityLabel="Sem cor de fundo">
                  <Ionicons name="ban-outline" size={18} color={colors.muted} />
                </TouchableOpacity>
                {STORY_BACKGROUNDS.map((c) => (
                  <TouchableOpacity key={c} style={[styles.swatch, { backgroundColor: c }, bg === c && styles.swatchOn]} onPress={() => setBg(c)} accessibilityLabel="Cor de fundo" />
                ))}
                {STORY_SAMPLE_PHOTOS.map((u) => (
                  <TouchableOpacity key={u} onPress={() => (setMedia({ kind: 'image', uri: u }), setEffect('original'))} accessibilityLabel="Foto de fundo">
                    <Image source={{ uri: u }} style={styles.swatch} />
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <Text style={{ color: light ? colors.muted : 'rgba(255,255,255,0.8)', fontSize: 11, marginTop: 8 }}>Fica no ar por 24 horas, todo mundo pode ver.</Text>
            </>
          )}
        </View>
      </View>
      <StoryCamera
        visible={!!camera}
        startMode={camera || 'foto'}
        initialEffect={effect === 'original' ? 'auto' : effect}
        onClose={() => setCamera(null)}
        onDone={(m) => {
          setCamera(null);
          setMedia(m.kind === 'video' ? { kind: 'video', uri: m.uri, secs: m.secs } : { kind: 'image', uri: m.uri });
          setEffect(m.effect || 'original');
        }}
      />
      <MusicPicker
        visible={picking}
        current={music}
        videoSecs={media && media.kind === 'video' ? media.secs : 0}
        media={media}
        bg={bg}
        onClose={() => setPicking(false)}
        onPick={(m) => (setMusic(m), setPicking(false))}
        onRemove={() => (setMusic(null), setPicking(false))}
      />
    </KeyboardLift></StoryFrame></Modal>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: 10 },
  bars: { flexDirection: 'row' },
  barTrack: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.35)', marginHorizontal: 2, overflow: 'hidden' },
  barFill: { height: 3, backgroundColor: '#fff' },
  header: { flexDirection: 'row', alignItems: 'center', marginTop: 10, paddingHorizontal: 4 },
  headAvatar: { width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, borderColor: '#fff' },
  headName: { color: '#fff', fontWeight: '700', fontSize: 15, textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 4 },
  headTime: { color: 'rgba(255,255,255,0.85)', fontSize: 13, fontWeight: '400' },
  headMusic: { color: '#fff', fontSize: 12.5, marginTop: 2, textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 4 },
  lateral: { position: 'absolute', right: 10, alignItems: 'center' },
  latBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.28)', marginBottom: 12 },
  latT: { color: '#fff', fontSize: 10.5, fontWeight: '600', marginTop: 3, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 4 },
  meuRodape: { flexDirection: 'row', alignItems: 'center' },
  vistosN: { color: '#fff', fontSize: 16, fontWeight: '800', marginLeft: 6 },
  vistoFoto: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: '#000' },
  rodBtn: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.3)', marginLeft: 10 },
  destacarBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18, backgroundColor: 'rgba(0,0,0,0.35)', marginLeft: 8 },
  close: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.25)' },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 14 },
  caption: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowRadius: 6,
    backgroundColor: 'rgba(0,0,0,0.28)',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    overflow: 'hidden',
  },
  cta: { flexDirection: 'row', alignSelf: 'center', alignItems: 'center', minHeight: 42, paddingHorizontal: 20, borderRadius: 21, backgroundColor: colors.primary, marginBottom: 12 },
  reply: { flex: 1, height: 46, borderRadius: 23, borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)', paddingHorizontal: 16, color: '#fff', backgroundColor: 'rgba(0,0,0,0.25)' },
  sendBtn: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center', marginLeft: 6 },
  seenBy: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', backgroundColor: 'rgba(0,0,0,0.35)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 18 },
  textStory: { color: '#fff', fontSize: 28, fontWeight: '800', textAlign: 'center', lineHeight: 36 },
  textOnPhoto: { textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 8 },

  composerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14 },
  publish: { minHeight: 38, paddingHorizontal: 16, borderRadius: 19, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  palette: { paddingHorizontal: 16, paddingTop: 12, backgroundColor: 'rgba(0,0,0,0.25)' },
  swatch: { width: 40, height: 40, borderRadius: 20, marginRight: 10, borderWidth: 2, borderColor: 'rgba(255,255,255,0.6)' },
  swatchOn: { borderColor: '#fff', borderWidth: 3, transform: [{ scale: 1.1 }] },
  capBtnLight: { borderColor: '#EAD7A4', backgroundColor: '#FFF8E4' },
  swatchPlain: { backgroundColor: '#fff', borderColor: '#E3DAC4', alignItems: 'center', justifyContent: 'center' },
  swatchOnLight: { borderColor: colors.primary, borderWidth: 3 },
  capBtn: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 58, marginHorizontal: 4, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.55)', backgroundColor: 'rgba(0,0,0,0.2)' },
  addText: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', paddingHorizontal: 14, minHeight: 38, borderRadius: 19, backgroundColor: 'rgba(0,0,0,0.35)' },
  fxItem: { alignItems: 'center', marginRight: 10, width: 62 },
  fxThumb: { width: 54, height: 54, borderRadius: 14, overflow: 'hidden', borderWidth: 2, borderColor: 'rgba(255,255,255,0.5)', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.3)' },
  fxThumbOn: { borderColor: colors.gold, borderWidth: 3 },
  fxImg: { width: '100%', height: '100%' },
  fxLabel: { color: '#fff', fontSize: 11, fontWeight: '700', marginTop: 4 },
});
