import React, { useEffect, useMemo, useRef, useState } from 'react';
import { isServerUserId } from '../../../openPerson';
import { openServerProfile } from '../../../components/ServerProfile';
import { KeyboardLift } from '../../../keyboard';
import { moderateText, antiDesvio } from '../../../moderation';
import { usePrivateScreen } from '../../../privacyGuard';
import { registerLive, useVideoRotate } from '../../../pip';
import { giftPoints } from '../../../rewards';
import GiftIcon from '../../../components/GiftIcon';
import { View, StyleSheet, Modal, TouchableOpacity, ScrollView, Platform, Alert, Animated, Easing, PanResponder, Dimensions, AppState, ActivityIndicator } from 'react-native';
import { Text, TextInput } from '../../../responsive';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, brl, soft } from '../../../theme';
import { LIVE_GIFTS, LIVE_GIFT_QTY, liveGiftCost, liveGiftOf } from '../../../gifts';
import { Photo } from '../../../components/ui';
import { useStore } from '../../../store';
import { HostChip, useOpenHost } from '../../../components/HostChip';
import { sugerirSegmentos, LIVE_CATS, hostOptions, defaultHost, catOf, subOf, HOST_TYPES, missionId, LIVE_MISSION_SECS, LIVE_MISSION_POINTS, liveScore } from '../../../liveData';
import { members } from '../../../people';
import { artists } from '../../../extraData';
import { storeChat, storeOfContact } from '../../../storeTrust';
import { BLOCK_TEXT } from '../../../orderContact';
import { LiveStage, openRealLive, endRealLive, realLivesOf, LIVE_OFF_REASON } from '../../../components/LiveVideo';
import { useLiveFeed, makeLikeSender } from '../../../liveFeed';
import { overlayOk, overlayAllowed, openOverlayPermission, showOverlay, hideOverlay, overlayVisible, updateOverlay, onOverlayAction } from '../../../liveOverlay';
import { serverOn, api, connectEvents } from '../../../api';
import { setOpeningCurtain, onScreenPauseChange, setManualPause } from '../../../screenShare';
import { intervaloFundo, esperaFundo } from '../../../relogioFundo';
import { webrtcOk, openPip, closePip, stopAllBroadcasts, RTCView, openCamera } from '../../../video';
import { setLiveKeep, setLiveOculta } from '../../../liveKeep';
import { mudo as mutarVozSala } from '../../../vozGrupo';
import { useArena, arenaVoiceRooms, arenaRoom, arenaServerOf, joinArenaVoice, leaveArenaVoice, usarServidorArena } from '../../../arena';
import { aCada } from '../../../ritmo';
import { ReacoesFlutuantes, PainelReacoes } from '../../../components/LiveReacoes';
import EstudioPainel from '../../../components/EstudioPainel';
import ConsolePlayer from '../../../components/ConsolePlayer';
import Brilho from '../../../components/Brilho';

const now = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

// Conversa com histórico de mensagens.
export function ChatModal({ contact, messages, visible, onClose, onSend, onVideo, hideVoice, blocked, onBlocked }) {
  usePrivateScreen(!!visible, 'chat');
  const insets = useSafeAreaInsets();
  const { state, dispatch } = useStore();
  const [text, setText] = useState('');
  const [peek, setPeek] = useState(false); // prévia de quem não tem perfil no Realyz
  const [voice, setVoice] = useState(false); // chamada de voz
  const scroll = useRef(null);
  if (!contact) return null;

  // Tocar no nome ou na foto: abre o perfil da pessoa (publicações, depoimentos, adicionar amigo)
  // ou a página da empresa. A conversa continua aberta por baixo: voltar do perfil volta para cá.
  const openContact = () => {
    if (state.viewProfile === contact.id) return onClose(); // a conversa foi aberta pelo próprio perfil
    // Conta real: sempre o perfil social (galeria, mural, publicações), mesmo se for prestador.
    if (isServerUserId(contact.id)) return openServerProfile(contact.id);
    // Prestador de serviço: só a prévia do perfil de trabalho (sem adicionar).
    const pv = (state.providers || []).find((x) => x.id === contact.id || x.name === contact.name);
    if (pv) return dispatch({ type: 'PREVIEW_PROVIDER', id: pv.id });
    if (members.some((m) => m.id === contact.id)) return dispatch({ type: 'OPEN_PROFILE', id: contact.id });
    const co =
      artists.find((a) => a.id === contact.id || a.name === contact.name) ||
      (state.stores || []).find((x) => x.id === contact.id || x.name === contact.name);
    if (co) return dispatch({ type: 'OPEN_COMPANY', id: co.id });
    setPeek(true);
  };
  const friendSt = state.friends[contact.id];
  // Loja: o cliente só escreve dentro de um pedido em andamento (ou quando a loja chamou primeiro).
  // Ligação e vídeo com loja não existem para o cliente: tudo fica registrado no pedido.
  const store = storeOfContact(state, contact);
  const storeRule = store ? storeChat(state, store) : { open: true };

  const send = () => {
    const t = text.trim();
    if (!t) return;
    // Anti-desvio: com empresa, prestador ou quem ainda não aceitou o contato, nada de telefone,
    // Pix ou "por fora" (vale até entre amigos, se um dos dois vende). Entre amigos comuns, a conversa é livre.
    const business = (state.providers || []).some((x) => x.id === contact.id || x.name === contact.name) || (state.stores || []).some((x) => x.id === contact.id || x.name === contact.name) || contact.business;
    const iSell = !!state.myProvider || (state.user && (state.user.roles || []).some((r) => r === 'empresa' || r === 'prestador' || r === 'fornecedor'));
    // Conversa do pedido com a loja: telefone bloqueia a conversa inteira (vai para o suporte do Realyz).
    if (onBlocked) {
      const ad = antiDesvio(t);
      if (!ad.ok && ad.what === 'telefone') {
        setText('');
        onBlocked();
        return Alert.alert('Conversa bloqueada 🔒', BLOCK_TEXT);
      }
    }
    if (business || iSell || friendSt !== 'amigo') {
      const ad = antiDesvio(t);
      if (!ad.ok) return Alert.alert('Fica tudo no Realyz 🔒', ad.why);
    }
    onSend({ from: 'me', text: t, time: now() });
    setText('');
    // Resposta automática só para a demonstração parecer viva.
    setTimeout(() => onSend({ from: 'them', text: 'Recebi! Já te respondo 😉', time: now() }), 1500);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <KeyboardLift style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.chatHead, { paddingTop: insets.top + 10 }]}>
          <TouchableOpacity onPress={onClose} style={styles.iconBtn} accessibilityLabel="Voltar">
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }} onPress={openContact} activeOpacity={0.7} accessibilityLabel={`Ver o perfil de ${contact.name}`}>
            <Photo uri={contact.photo} style={styles.headAvatar} fallback="🙂" />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.headName}>{contact.name}</Text>
              <Text style={styles.headStatus}>{contact.status ? `${contact.status} · ` : ''}ver perfil</Text>
            </View>
          </TouchableOpacity>
          {hideVoice || store ? null : (
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={() => setVoice(true)}
              accessibilityLabel="Chamada de voz"
            >
              <Ionicons name="call-outline" size={19} color={colors.primary} />
            </TouchableOpacity>
          )}
          {/* Sem onVideo (ex.: no Date, com a pessoa offline) o botão de vídeo não aparece. */}
          {onVideo && !store ? (
            <TouchableOpacity style={[styles.iconBtn, { marginLeft: 8 }]} onPress={onVideo} accessibilityLabel="Chamar por vídeo">
              <Ionicons name="videocam-outline" size={20} color={colors.primary} />
            </TouchableOpacity>
          ) : null}
        </View>

        <ScrollView
          ref={scroll}
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16 }}
          onContentSizeChange={() => scroll.current && scroll.current.scrollToEnd({ animated: true })}
        >
          <Text style={styles.secure}>
            <Ionicons name="lock-closed" size={11} color={colors.muted} /> Conversa protegida · só pessoas verificadas
          </Text>
          {messages.map((m, i) => m.from === 'system' ? (
            <Text key={i} style={{ color: colors.muted, fontSize: 12, textAlign: 'center', marginVertical: 8, marginHorizontal: 16, lineHeight: 17 }}>{m.text}</Text>
          ) : (
            <View key={i} style={[styles.bubble, m.from === 'me' ? styles.mine : styles.theirs]}>
              <Text style={{ color: m.from === 'me' ? colors.onPrimary : colors.text, fontSize: 15 }}>{m.text}</Text>
              <Text style={[styles.time, m.from === 'me' && { color: 'rgba(255,255,255,0.8)' }]}>{m.time}</Text>
            </View>
          ))}
        </ScrollView>

        {/* Prévia de quem não tem perfil aberto no Realyz (ex.: anunciante): adicionar aos contatos. */}
        <Modal visible={peek} transparent animationType="fade" onRequestClose={() => setPeek(false)}><KeyboardLift style={{ flex: 1 }}>
          <TouchableOpacity style={styles.peekBack} activeOpacity={1} onPress={() => setPeek(false)}>
            <View style={styles.peekCard}>
              <Photo uri={contact.photo} style={styles.peekAvatar} fallback="🙂" />
              <Text style={styles.peekName}>{contact.name}</Text>
              {contact.status ? <Text style={styles.headStatus}>{contact.status}</Text> : null}
              <Text style={styles.peekNote}>Essa pessoa ainda não tem um perfil público no Realyz.</Text>
              <TouchableOpacity
                style={[styles.peekBtn, friendSt && { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.primary }]}
                onPress={() => dispatch({ type: 'FRIEND', id: contact.id, status: friendSt ? null : 'enviado' })}
                accessibilityLabel={friendSt ? 'Remover dos contatos' : 'Adicionar aos contatos'}
              ><Brilho radius={16} />
                <Ionicons name={friendSt ? 'checkmark' : 'person-add'} size={16} color={friendSt ? colors.primary : colors.onPrimary} />
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.peekBtnText, friendSt && { color: colors.primaryDark }]}>{friendSt ? 'Nos seus contatos' : 'Adicionar contato'}</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </KeyboardLift></Modal>

        {blocked ? (
          <View style={[styles.composer, { paddingBottom: 10 + insets.bottom, alignItems: 'center' }]}>
            <Ionicons name="lock-closed" size={16} color={colors.danger || '#C0392B'} />
            <Text style={{ color: colors.muted, fontSize: 12, marginLeft: 8, flex: 1, lineHeight: 17 }}>{BLOCK_TEXT}</Text>
          </View>
        ) : !storeRule.open ? (
          <View style={[styles.composer, { paddingBottom: 10 + insets.bottom, alignItems: 'center' }]}>
            <Ionicons name="lock-closed-outline" size={16} color={colors.muted} />
            <Text style={{ color: colors.muted, fontSize: 12, marginLeft: 8, flex: 1, lineHeight: 17 }}>{storeRule.why}</Text>
            <TouchableOpacity onPress={() => { onClose(); dispatch({ type: 'OPEN_COMPANY', id: store.id }); }} accessibilityLabel={`Abrir a página de ${store.name}`}>
              <Text numberOfLines={1} style={{ color: colors.primaryDark, fontWeight: '700', marginLeft: 8 }}>Ver loja</Text>
            </TouchableOpacity>
          </View>
        ) : (
        <View style={[styles.composer, { paddingBottom: 10 + insets.bottom }]}>
          <TextInput
            style={styles.composerInput}
            placeholder="Escreva uma mensagem"
            placeholderTextColor={colors.muted}
            value={text}
            onChangeText={setText}
            onSubmitEditing={send}
            returnKeyType="send"
          />
          <TouchableOpacity style={styles.sendBtn} onPress={send} accessibilityLabel="Enviar"><Brilho radius={23} />
            <Ionicons name="send" size={18} color={colors.onPrimary} />
          </TouchableOpacity>
        </View>
        )}
      </KeyboardLift>
      <VideoCallModal audio contact={contact} visible={voice} onClose={() => setVoice(false)} />
    </Modal>
  );
}

// Chamada de vídeo entre usuários (demonstração visual; a real precisa do servidor).
// Chamada de voz: a mesma tela de chamada, sem câmera.
export function VoiceCallModal(props) {
  return <VideoCallModal {...props} audio />;
}

// audio: chamada só de voz (sem câmera). onEnd(segundos) avisa quanto durou.
export function VideoCallModal({ contact, visible, onClose, audio = false, onEnd }) {
  usePrivateScreen(!!visible, 'chamada');
  const insets = useSafeAreaInsets();
  const [secs, setSecs] = useState(0);
  const [connected, setConnected] = useState(false);
  const [mute, setMute] = useState(false);
  const [cam, setCam] = useState(true);
  const [speaker, setSpeaker] = useState(false);
  const hang = () => {
    if (onEnd && connected) onEnd(Math.max(0, secs - 2));
    onClose();
  };

  const { dispatch: callDispatch } = useStore();
  useEffect(() => {
    if (!visible) return;
    // Contato com conta no servidor: chamada de verdade (vídeo ou só voz), direto entre os celulares.
    if (contact && contact.serverId && serverOn() && webrtcOk()) {
      callDispatch({ type: 'START_VIDEO_CALL', to: contact.serverId, name: contact.name, kind: audio ? 'audio' : 'video', ctx: contact.ctx || null });
      onClose();
      return;
    }
    setSecs(0);
    setConnected(false);
    const c = setTimeout(() => setConnected(true), 1800);
    const t = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => {
      clearTimeout(c);
      clearInterval(t);
    };
  }, [visible]);

  if (!contact) return null;
  return (
    <Modal visible={visible} animationType="fade" onRequestClose={hang}><KeyboardLift style={{ flex: 1 }}>
      <View style={{ flex: 1, backgroundColor: '#03050A' }}>
        {audio ? null : <Photo uri={contact.photo ? contact.photo.replace('200/200', '800/1400') : null} style={StyleSheet.absoluteFill} fallback="🙂" />}
        <View style={[StyleSheet.absoluteFill, { backgroundColor: connected ? 'rgba(3,5,10,0.15)' : 'rgba(3,5,10,0.7)' }]} />

        <View style={{ paddingTop: insets.top + 24, alignItems: 'center' }}>
          <Text style={styles.callName}>{contact.name}</Text>
          <Text style={styles.callStatus}>{connected ? `${audio ? 'Chamada de voz' : 'Chamada de vídeo'} · ${mmss(Math.max(0, secs - 2))}` : contact.ctx === 'date' ? 'Convite enviado · esperando entrar…' : 'Chamando…'}</Text>
        </View>

        {audio ? (
          <View style={{ alignItems: 'center', marginTop: 50 }}>
            <Photo uri={contact.photo} style={{ width: 130, height: 130, borderRadius: 65 }} fallback="🙂" />
            <Ionicons name="call" size={22} color="rgba(255,255,255,0.7)" style={{ marginTop: 18 }} />
          </View>
        ) : null}
        <View style={[styles.selfTile, { top: insets.top + 100 }, audio && { display: 'none' }]}>
          {cam ? (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="person" size={34} color={colors.muted} />
              <Text style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>Você</Text>
            </View>
          ) : (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="videocam-off" size={26} color={colors.muted} />
            </View>
          )}
        </View>

        <View style={[styles.callBar, { bottom: 30 + insets.bottom }]}>
          <CallBtn icon={mute ? 'mic-off' : 'mic'} on={mute} onPress={() => setMute(!mute)} label={mute ? 'Ativar microfone' : 'Silenciar'} />
          {audio ? (
            <CallBtn icon={speaker ? 'volume-high' : 'volume-medium'} on={speaker} onPress={() => setSpeaker(!speaker)} label="Viva-voz" />
          ) : (
            <>
              <CallBtn icon={cam ? 'videocam' : 'videocam-off'} on={!cam} onPress={() => setCam(!cam)} label="Câmera" />
            </>
          )}
          <TouchableOpacity style={[styles.callBtn, { backgroundColor: '#FF5A5F' }]} onPress={hang} accessibilityLabel="Encerrar chamada">
            <Ionicons name="call" size={24} color="#fff" style={{ transform: [{ rotate: '135deg' }] }} />
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardLift></Modal>
  );
}

function CallBtn({ icon, on, onPress, label }) {
  return (
    <TouchableOpacity style={[styles.callBtn, on && { backgroundColor: "#FFFFFF" }]} onPress={onPress} accessibilityLabel={label}>
      <Ionicons name={icon} size={22} color={on ? colors.dark : "#FFFFFF"} />
    </TouchableOpacity>
  );
}

// Assistir uma live ou abrir a sua própria (mine = true).
// Ordem das lives ao puxar para cima: patrocinada primeiro, depois a mais assistida (igual à lista).
const liveRank = (a, b) => (b.sponsored ? 1 : 0) - (a.sponsored ? 1 : 0) || liveScore(b) - liveScore(a);

const liveReal = (l) => (l && !l.real && /^lv_[\w-]{12}$/.test(String(l.id || '')) ? { ...l, real: true } : l);

export function LiveModal({ live: liveProp, mine, visible, onClose, userName }) {
  const insets = useSafeAreaInsets();
  // Assistindo: a live gira com o celular. Deitou (ou tocou em tela cheia), só o vídeo na tela inteira.
  const rot = useVideoRotate(!!visible && !mine);
  const full = rot.full;
  // Assistindo: puxar para cima passa para a próxima live do MESMO segmento (Gamers → próxima de Gamers);
  // puxar para baixo volta para a anterior. A tela acompanha o dedo, como nos Reels.
  // Live do servidor (número "lv_…") é sempre de verdade, venha de onde vier (aviso, perfil, link):
  // sem a marca "real", a tela assistia em modo demonstração (vídeo preto e comentários de exemplo).
  const [live, setCurLive0] = useState(() => liveReal(liveProp));
  const setCurLive = (l) => setCurLive0(typeof l === 'function' ? (x) => liveReal(l(x)) : liveReal(l));
  useEffect(() => {
    if (visible) setCurLive(liveProp);
  }, [visible, liveProp && liveProp.id]);
  // Com o servidor no ar, as lives transmitidas de verdade no segmento vêm primeiro (atualiza a cada 20 s);
  // Só lives de verdade (nada de exemplo).
  const { state: stQ } = useStore();
  const [realQ, setRealQ] = useState([]);
  const segCat = !mine && live ? live.cat : null;
  useEffect(() => {
    if (!visible || !segCat) return setRealQ([]);
    let alive = true;
    const load = () => realLivesOf(segCat).then((l) => alive && setRealQ(l));
    load();
    const t = aCada(load, 20000);
    return () => ((alive = false), t.parar());
  }, [visible, segCat]);
  const meusIdsQ = [stQ.user && stQ.user.serverId, stQ.user && stQ.user.id].filter(Boolean);
  const queue = segCat
    ? realQ.filter((l) => !meusIdsQ.includes(l.hostId)).sort(liveRank)
    : [];
  const [swipeHint, setSwipeHint] = useState(null);
  const slide = useRef(new Animated.Value(0)).current;
  const swipeRef = useRef(null);
  swipeRef.current = (dir) => {
    const H = Dimensions.get('window').height;
    if (queue.length < 2) {
      Animated.spring(slide, { toValue: 0, useNativeDriver: true }).start();
      setSwipeHint(`Só tem esta transmissão em ${catOf(live.cat).label} agora`);
      setTimeout(() => setSwipeHint(null), 1800);
      return;
    }
    const i = Math.max(0, queue.findIndex((l) => l.id === live.id));
    const nx = queue[(i + (dir > 0 ? 1 : queue.length - 1)) % queue.length];
    Animated.timing(slide, { toValue: dir > 0 ? -H : H, duration: 180, useNativeDriver: true }).start(() => {
      setCurLive(nx);
      slide.setValue(dir > 0 ? H : -H);
      Animated.timing(slide, { toValue: 0, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    });
  };
  const swipe = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (e, g) => Math.abs(g.dy) > 18 && Math.abs(g.dy) > Math.abs(g.dx) * 1.6,
      onPanResponderMove: (e, g) => slide.setValue(g.dy * 0.6),
      onPanResponderRelease: (e, g) => {
        if (g.dy < -90 || g.vy < -0.8) swipeRef.current(1);
        else if (g.dy > 90 || g.vy > 0.8) swipeRef.current(-1);
        else Animated.spring(slide, { toValue: 0, useNativeDriver: true }).start();
      },
      onPanResponderTerminate: () => Animated.spring(slide, { toValue: 0, useNativeDriver: true }).start(),
    })
  ).current;
  const [title, setTitle] = useState('');
  const [onAir, setOnAir] = useState(!mine);
  // Gravar a live para tirar cortes no editor de vídeo (a gravação fica 7 dias).
  const [gravar, setGravar] = useState(true);
  const [viewers, setViewers] = useState(live ? Math.max(0, live.viewers || 0) : 0);
  const [secs, setSecs] = useState(0);
  const secsRef = useRef(0);
  secsRef.current = secs;
  const [comments, setComments] = useState([]);
  // Reações (emojis e figurinhas que sobem na tela) e curtidas nos comentários.
  const [reacoesOn, setReacoesOn] = useState(false);
  const flutuaRef = useRef(null);
  const curtiMeus = useRef(new Set());
  const [text, setText] = useState('');
  const [liked, setLiked] = useState(0);
  // Presentes na live: bandeja para escolher, animação na tela e quanto eu ganhei nesta live.
  const [tray, setTray] = useState(false);
  const [pick, setPick] = useState('rosa');
  const [qty, setQty] = useState(1);
  const [earned, setEarned] = useState(0);
  const [burst, setBurst] = useState(null);
  const burstAnim = useRef(new Animated.Value(0)).current;
  const { state, dispatch } = useStore();
  // Live de outra pessoa aberta em tela cheia: ao sair do app, ela vira o player da janelinha
  // por cima dos outros apps (src/pip.js, PipManager), e volta em tela cheia ao tocar nela.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!visible || mine || !live) return;
    return registerLive({ minimize: () => (closeRef.current && closeRef.current(), dispatch({ type: 'LIVE_MINIMIZE', live })) });
  }, [visible, mine, live && live.id]);
  const showBurst = (g, q, who) => {
    setBurst({ gift: g, emoji: g.emoji, text: `${who} enviou ${g.name}${q > 1 ? ` x${q}` : ''}`, at: Date.now() });
    burstAnim.setValue(0);
    Animated.timing(burstAnim, { toValue: 1, duration: 1800, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(() => setBurst(null));
  };
  const openHost = useOpenHost();
  // Minha live: o assunto e o perfil com que eu transmito (usuário, empresa, prestador, fornecedor, artista).
  const [cat, setCat] = useState('comunidade');
  const [sub, setSub] = useState(null);
  const [segmento, setSegmento] = useState('');
  const sugestoes = useMemo(() => sugerirSegmentos(segmento), [segmento]);
  // Escrevendo: o assunto segue o que mais se encaixa (sem nada parecido, fica Comunidade).
  const escreverSegmento = (t) => {
    setSegmento(t);
    const s1 = sugerirSegmentos(t, 1)[0];
    setCat(s1 ? s1.cat : 'comunidade');
    setSub(s1 && s1.label.toLowerCase() === t.trim().toLowerCase() ? s1.sub : null);
  };
  const escolherSegmento = (x) => {
    setSegmento(x.label);
    setCat(x.cat);
    setSub(x.sub);
    if (x.cat === 'gamers') {
      setSource('tela');
      setHost(hosts.find((h) => h.type === 'gamer') || null);
    }
  };
  const [host, setHost] = useState(null);
  const hosts = hostOptions(state);
  const me = host || defaultHost(state);
  const type = cat === 'cursos' || cat === 'faculdades' ? 'aula' : cat === 'compras' ? 'venda' : 'papo';
  // Live de verdade (servidor de vídeo contratado): id da live no servidor.
  const [realId, setRealId] = useState(null);
  // Id da minha live no servidor (sempre o mais novo) e se a tela já foi fechada: se o servidor
  // responder depois de fechar, a live é encerrada na hora (antes ficava aberta, sem ninguém).
  const realIdRef = useRef(null);
  const fechouRef = useRef(false);
  // Minha live NÃO está saindo do aparelho (modo demonstração): o motivo, para avisar com clareza.
  const [demoReason, setDemoReason] = useState(null);
  // Como a minha imagem está chegando ao servidor de vídeo: { conn: 'ok'|'fraco'|'caiu', kbps }.
  const [link, setLink] = useState(null);
  const [muted, setMuted] = useState(false);
  const [manualPause, setManualPauseState] = useState(false);
  const [likesTotal, setLikesTotal] = useState(0);
  const [ended, setEnded] = useState(false);
  const bcast = useRef(null); // sessão de transmissão (para mutar o microfone pela telinha)
  const lastGift = useRef(null); // presente novo para piscar na telinha por cima do jogo
  // Só no computador: minha câmera numa janelinha do navegador (Picture-in-Picture). A tela da live some,
  // dá para navegar no Realyz e a transmissão continua. Fechar a janelinha volta para a live.
  const [mini, setMini] = useState(false);
  const abrirPip = async () => {
    const w = await openPip('minha-live', () => setMini(false));
    if (w) setMini(true), setLiveKeep(true);
    else Alert.alert('Janelinha', 'Este navegador não deixou abrir a janelinha. No Chrome ou no Edge funciona.');
  };
  // Fonte da live: câmera ou a tela do celular (lives de jogos).
  const [source, setSource] = useState('camera');
  // Console (PlayStation/Xbox): link da live no YouTube/Twitch e o player que volta do servidor.
  const [consoleLink, setConsoleLink] = useState('');
  const [meuEmbed, setMeuEmbed] = useState(null);
  // Live de tela no computador: a webcam vai num cantinho por cima do jogo (dá para desligar).
  const [camOver, setCamOver] = useState(true);
  const podePip = !!(mine && onAir && realId && (source === 'camera' || (source === 'tela' && camOver)) && openPip && Platform.OS === 'web' && Dimensions.get('window').width >= 1000);
  // Cortina ao abrir o jogo: tempo (s) que a tela fica escondida depois de sair do Realyz,
  // para a tela inicial e os aplicativos do celular não aparecerem na live.
  // O jogo pode levar de 30 s a 1 min para abrir: a live espera escondida (e NÃO cai) nesse tempo.
  const [curtainSecs, setCurtainSecs] = useState(30);
  const [myPause, setMyPause] = useState(null); // 'abrindo' | motivo de segurança | null
  const [remotePause, setRemotePause] = useState(null); // quem assiste: a tela do streamer está pausada
  // Jogar com o time: sala de voz da Arena Gamer em que entro ao abrir a live (sem precisar de outro app).
  const arena = useArena();
  // Conta real: os servidores da Arena (para a live com o time) vêm do servidor do Realyz.
  useEffect(() => {
    usarServidorArena(serverOn() && !!(state.user && state.user.serverId));
  }, [state.user && state.user.serverId]);
  const [team, setTeam] = useState(null); // { sid, cid }
  // Para onde vai a minha voz com a live no ar e a sala da Arena aberta: 'live', 'sala' ou 'ambos'.
  const [vozEm, setVozEmState] = useState('ambos');
  const vozEmRef = useRef('ambos');
  const aplicarVoz = (v) => {
    vozEmRef.current = v;
    setVozEmState(v);
    const liveMudo = v === 'sala';
    setMuted(liveMudo);
    if (bcast.current) bcast.current.mute(liveMudo);
    try {
      mutarVozSala(v === 'live');
    } catch (e) {}
  };
  const myName = (state.user && state.user.name) || 'Você';
  const teamRooms = mine && !onAir ? arenaVoiceRooms(myName).slice(0, 6) : [];
  const teamRoom = mine && onAir && team ? arenaRoom(arena.voice) : null;
  const close = () => {
    hideOverlay();
    setManualPause(false);
    if (mini) closePip();
    setMini(false);
    setLiveKeep(false);
    if (mine && onAir && team) leaveArenaVoice(myName);
    if (mine && onAir) dispatch({ type: 'LIVE_END' });
    if (mine) fechouRef.current = true;
    if (mine) setLiveOculta(false);
    const id = realId || realIdRef.current;
    if (id) endRealLive(id);
    realIdRef.current = null;
    setRealId(null);
    onClose();
  };
  // X com a minha live no ar: pergunta e encerra (câmera, tela e a live no servidor).
  const fecharMinha = () =>
    Alert.alert('Encerrar a transmissão?', 'Quem está assistindo vê que a live terminou. A câmera e a tela param de ser enviadas.', [
      { text: 'Continuar ao vivo', style: 'cancel' },
      { text: 'Encerrar', style: 'destructive', onPress: close },
    ]);
  // Abri a MINHA live pela lista (como quem assiste): também dá para encerrar daqui.
  const meusIds = [state.user && state.user.serverId, state.user && state.user.id].filter(Boolean);
  const liveDoDono = !!(!mine && live && live.real && meusIds.includes(live.hostId));
  const encerrarMinha = () =>
    Alert.alert('Encerrar a sua transmissão?', 'A live sai do ar para todo mundo e a sua câmera desliga.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Encerrar',
        style: 'destructive',
        onPress: () => {
          setLiveOculta(false);
          stopAllBroadcasts();
          endRealLive(live.id);
          onClose();
        },
      },
    ]);
  // Encerrar (e o voltar do celular): com a minha live no ar, tira do ar, mesmo abrindo pela lista.
  // Ocultar: a tela da live some e a transmissão continua por trás (filmando/gravando). Volta pela
  // faixa vermelha "Você está ao vivo · Voltar". Só o Encerrar (ou o voltar do celular) tira do ar.
  const podeOcultar = !!((mine && onAir && realId) || liveDoDono);
  const ocultar = () => {
    if (liveDoDono) return close();
    setLiveOculta(true);
    if (mini) closePip();
    setMini(false);
    setLiveKeep(false);
    onClose();
    Alert.alert('Sua live continua no ar', 'Para voltar aos comentários, toque em Voltar na faixa vermelha "Você está ao vivo". Para terminar, toque em Encerrar.');
  };
  // Assistindo a live de outra pessoa: próxima, tela cheia e janelinha. Na minha live (mesmo aberta
  // pela lista) ficam só Ocultar e Encerrar.
  const assistindo = !!(!mine && live && !liveDoDono);
  const fecharX = () => (mine && onAir ? fecharMinha() : liveDoDono ? encerrarMinha() : close());
  const start = () => {
    // Live de jogo no celular: a telinha por cima do jogo precisa da permissão "Sobrepor a outros apps".
    if (source === 'tela' && overlayOk() && !overlayAllowed()) {
      return Alert.alert(
        'Ver a transmissão por cima do jogo',
        'Para ver os comentários, os presentes e quantas pessoas estão assistindo enquanto joga, libere "Sobrepor a outros apps" para o Realyz. Depois volte e toque em Entrar ao vivo.',
        [
          { text: 'Agora não', style: 'cancel', onPress: () => startNow() },
          { text: 'Liberar', onPress: () => openOverlayPermission() },
        ]
      );
    }
    startNow();
  };
  const startNow = () => {
    if (source === 'console' && !/(youtu\.?be|twitch\.tv)/i.test(consoleLink)) {
      return Alert.alert('Link da live', 'Comece a transmitir no console (YouTube ou Twitch) e cole aqui o link da live.');
    }
    const sb = subOf(cat, sub);
    const seg = segmento.trim();
    const liveTitle = title.trim() || seg || (sb ? sb.label : catOf(cat).title);
    dispatch({ type: 'LIVE_START', live: { cat, sub: sb ? sb.key : null, hostType: me.type, hostId: me.id, host: me.name, title: liveTitle, viewers: 0, tag: seg || (sb ? sb.label : catOf(cat).label), photo: null, sponsored: false } });
    // Uma live por conta: se ainda havia outra minha saindo deste aparelho, para antes (o servidor
    // também encerra a anterior ao abrir a nova).
    setLiveOculta(false);
    stopAllBroadcasts();
    setOnAir(true);
    if (team) joinArenaVoice(team.sid, team.cid, myName);
    // Com o servidor de vídeo contratado, abre a live de verdade e a câmera passa a transmitir.
    setDemoReason(null);
    setMeuEmbed(null);
    openRealLive({ title: liveTitle, cat, hostType: me.type, source, segmento: seg || (sb ? sb.label : undefined), link: source === 'console' ? consoleLink.trim() : undefined })
      .then(({ id, reason, embed }) => {
        if (!id) return setDemoReason(reason || 'video_off');
        if (embed) setMeuEmbed(embed);
        // Fechou a tela antes de o servidor responder: encerra já, nada de live aberta sem ninguém.
        if (fechouRef.current) return endRealLive(id);
        realIdRef.current = id;
        setRealId(id);
        // A gravação começa alguns segundos depois, quando a imagem já está chegando no servidor de vídeo.
        if (gravar) setTimeout(() => api('POST', `/lives/${id}/gravar`, { on: true }).catch(() => {}), 8000);
      })
      .catch((e) => {
        setDemoReason('offline');
        Alert.alert('Transmissão', (e && e.message) || 'Não foi possível abrir a transmissão no servidor.');
      });
  };

  useEffect(() => {
    if (!visible) return;
    setOnAir(!mine);
    fechouRef.current = false;
    realIdRef.current = null;
    vozEmRef.current = 'ambos';
    setVozEmState('ambos');
    setRealId(null);
    setDemoReason(null);
    setLink(null);
    setMuted(false);
    setManualPauseState(false);
    setLikesTotal(0);
    setEnded(false);
    setSource('camera');
    setTeam(null);
    setViewers(liveProp ? Math.max(0, liveProp.viewers || 0) : 0);
    setSecs(0);
    setComments([]);
    setLiked(0);
    setTray(false);
    setQty(1);
    setEarned(0);
    setBurst(null);
    slide.setValue(0);
    // Dica rápida ao abrir a live de outra pessoa: puxar para cima passa para a próxima do segmento.
    if (!mine && liveProp && liveProp.cat) {
      setSwipeHint(`Puxe para cima: próxima transmissão de ${catOf(liveProp.cat).label}`);
      const t = setTimeout(() => setSwipeHint(null), 2600);
      return () => clearTimeout(t);
    }
  }, [visible]);

  // Trocou de live puxando para cima/baixo: plateia, comentários e presentes são os da live nova.
  const lastLiveId = useRef(null);
  useEffect(() => {
    if (!visible || mine || !live) return;
    if (lastLiveId.current && lastLiveId.current !== live.id) {
      setViewers(Math.max(0, live.viewers || 0));
      setComments([]);
      setLiked(0);
      setTray(false);
      setBurst(null);
    }
    lastLiveId.current = live.id;
  }, [visible, live && live.id]);

  // Missão do dia: 3 minutos assistindo lives da classe dão pontos Realyz (uma vez por dia e por classe).
  useEffect(() => {
    if (mine || !live || secs !== LIVE_MISSION_SECS) return;
    dispatch({ type: 'AD_REWARD', id: missionId(live.cat), points: LIVE_MISSION_POINTS, desc: `transmissões de ${catOf(live.cat).label}` });
  }, [secs]);

  // Plateia, comentários e presentes: só os de verdade, que chegam do servidor (nada simulado).

  // Saiu da tela da live (fechou ou desmontou): a aba não precisa mais ficar guardada.
  useEffect(() => () => setLiveKeep(false), []);
  useEffect(() => {
    if (!visible) setLiveKeep(false);
  }, [visible]);

  // Relógio da live: anda sempre que a live está no ar, inclusive nas de verdade (antes ficava em 00:00).
  useEffect(() => {
    if (!visible || !onAir) return;
    // Conta pelo horário de início (e com o relógio que não congela atrás do jogo): o tempo fica certo
    // mesmo depois de minutos com o Realyz em segundo plano.
    const t0 = Date.now() - secsRef.current * 1000;
    return intervaloFundo(() => setSecs(Math.floor((Date.now() - t0) / 1000)), 1000);
  }, [visible, onAir]);

  // Live de jogo (tela): com o Realyz aberto a tela fica escondida; ao sair, espera o tempo da cortina
  // (passar pela tela inicial e abrir o jogo) e só então libera. Voltou ao Realyz: esconde de novo.
  const screenLive = !!(visible && mine && onAir && source === 'tela');
  useEffect(() => {
    if (!screenLive) return;
    // esperaFundo: o setTimeout comum congela com o jogo aberto e a cortina nunca saía.
    let cancelar = () => {};
    setOpeningCurtain(AppState.currentState === 'active');
    const sub = AppState.addEventListener('change', (st) => {
      cancelar();
      if (st === 'active') setOpeningCurtain(true);
      else cancelar = esperaFundo(() => setOpeningCurtain(false), curtainSecs * 1000);
    });
    const off = onScreenPauseChange((by) => setMyPause(by));
    return () => {
      cancelar();
      sub.remove();
      off();
      setOpeningCurtain(false);
      setMyPause(null);
    };
  }, [screenLive, curtainSecs]);
  // Com o servidor no ar: avisa quem está assistindo (aparece "abrindo o jogo, já volta" no lugar da tela).
  useEffect(() => {
    if (!screenLive || !realId) return;
    api('POST', `/lives/${realId}/pause`, { paused: !!myPause, motivo: myPause === 'abrindo' ? 'abrindo' : 'seguranca' }).catch(() => {});
  }, [screenLive, realId, myPause]);
  // Quem assiste uma live de verdade: recebe a pausa na hora.
  useEffect(() => {
    if (!visible || mine || !live || !live.real) return setRemotePause(null);
    setRemotePause(live.paused || null);
    if (!serverOn()) return;
    return connectEvents((e) => {
      if (e && e.type === 'live-pausa' && e.data && e.data.liveId === live.id) setRemotePause(e.data.paused || null);
    });
  }, [visible, mine, live && live.id]);

  // ---------- Live de verdade: comentários, presentes, curtidas e plateia vêm do servidor ----------
  const feedId = onAir ? (mine ? realId : live && live.real ? live.id : null) : null;
  const myServerId = state.user && state.user.serverId;
  useLiveFeed(feedId, (f, first) => {
    setViewers(Math.max(0, f.viewers || 0));
    setLikesTotal(f.likes || 0);
    if (!mine) setRemotePause(f.paused || null);
    if (f.status && f.status !== 'ao_vivo') {
      if (!ended) {
        setEnded(true);
        if (mine) Alert.alert('Transmissão encerrada', 'A sua transmissão foi encerrada pelo servidor.');
      }
      return;
    }
    const novos = [];
    for (const it of f.items || []) {
      if (it.kind === 'comment') {
        // O meu comentário já apareceu na hora em que mandei.
        if (!first && it.uid && it.uid === myServerId) continue;
        novos.push({ who: it.host ? `${it.who} (streamer)` : it.who, what: it.text, seq: it.seq, curtidas: it.curtidas || 0, streamerCurtiu: !!it.streamerCurtiu });
      } else if (it.kind === 'reacao') {
        if (!first && !(it.uid && it.uid === myServerId) && flutuaRef.current) flutuaRef.current.soltar(it.valor);
      } else if (it.kind === 'curtida_coment') {
        setComments((cs) => cs.map((c) => (c.seq === it.alvo ? { ...c, curtidas: Math.max(c.curtidas || 0, it.curtidas || 0), streamerCurtiu: c.streamerCurtiu || !!it.streamer } : c)));
      } else if (it.kind === 'gift') {
        const g = liveGiftOf(it.gift);
        if (!g) continue;
        if (!first && it.uid && it.uid === myServerId) continue;
        const q = it.qty || 1;
        novos.push({ who: it.who, what: `enviou ${g.name}${q > 1 ? ` x${q}` : ''}`, gift: true, g });
        if (!first) {
          if (mine) setEarned((e) => +(e + liveGiftCost(g, q).net).toFixed(2));
          if (g.value >= 10) showBurst(g, q, it.who);
          lastGift.current = `${it.who} enviou ${g.name}${q > 1 ? ` x${q}` : ''}`;
        }
      }
    }
    if (novos.length) setComments((cs) => [...cs, ...novos].slice(-6));
  }, 3000, !!mine);
  const likeSend = useRef(null);
  useEffect(() => {
    likeSend.current = !mine && feedId ? makeLikeSender(feedId) : null;
  }, [feedId, mine]);

  // ---------- Telinha por cima do jogo (live de tela no celular) ----------
  const overlayOn = !!(screenLive && realId && overlayAllowed());
  useEffect(() => {
    if (!overlayOn) return;
    showOverlay();
    // Com o Realyz na frente, a própria tela da live já mostra tudo: a telinha some.
    overlayVisible(AppState.currentState !== 'active');
    const sub = AppState.addEventListener('change', (st2) => overlayVisible(st2 !== 'active'));
    return () => {
      sub.remove();
      hideOverlay();
    };
  }, [overlayOn]);
  const actRef = useRef(null);
  actRef.current = (a) => {
    if (a === 'mic') {
      const next = !muted;
      setMuted(next);
      if (bcast.current) bcast.current.mute(next);
    } else if (a === 'pause') {
      // Jogo já aberto antes de acabar a cortina: "▶ Voltar" mostra a tela na hora.
      if (myPause === 'abrindo' && !manualPause) return setOpeningCurtain(false);
      const next = !manualPause;
      setManualPauseState(next);
      setManualPause(next);
    } else if (a === 'end') close();
  };
  useEffect(() => (overlayOn ? onOverlayAction((a) => actRef.current && actRef.current(a)) : undefined), [overlayOn]);
  useEffect(() => {
    if (!overlayOn) return;
    const paused = !!myPause;
    const conn = paused ? 'pausado' : link ? link.conn : 'ok';
    const signalText = paused
      ? myPause === 'abrindo'
        ? 'Tela escondida (abrindo o jogo). Jogo aberto? Toque em ▶ Voltar'
        : manualPause
        ? 'Tela pausada por você'
        : 'Tela pausada por segurança'
      : !link || link.kbps == null
      ? 'Ligando a transmissão…'
      : link.conn === 'caiu'
      ? 'A transmissão parou. Volte ao Realyz e entre ao vivo de novo.'
      : link.conn === 'fraco'
      ? `Internet fraca · ${link.kbps} kbps`
      : `Transmitindo · ${(link.kbps / 1000).toFixed(1)} Mbps`;
    updateOverlay({
      time: mmss(secs),
      viewers,
      likes: likesTotal,
      conn,
      signalText,
      muted,
      paused: manualPause || myPause === 'abrindo',
      lines: comments.slice(-4).map((c) => `${c.who}: ${c.what}`),
      gift: lastGift.current || '',
    });
    lastGift.current = null;
  }, [overlayOn, secs, viewers, likesTotal, link, myPause, muted, manualPause, comments]);

  const gift = liveGiftOf(pick);
  const cost = liveGiftCost(gift, qty);
  const sendGift = () => {
    if (!live) return;
    if (cost.total > state.wallet)
      return Alert.alert('Saldo insuficiente', `Esse presente custa ${brl(cost.total)}. Deposite saldo na carteira. (Créditos de presente não servem para presentear.)`);
    // Live de verdade (servidor): o presente sai da carteira do servidor e chega ao streamer na hora.
    if (live.real && state.user && state.user.serverId) {
      api('POST', `/lives/${live.id}/gifts`, { gift: gift.key, qty })
        .then((r) => api('GET', '/wallet').then((w) => dispatch({ type: 'SERVER_WALLET', balance: w.balance, giftCredits: w.giftCredits })))
        .catch((e) => Alert.alert('Presente não enviado', e.message));
    } else dispatch({ type: 'SEND_LIVE_GIFT', live, gift: gift.key, qty });
    setComments((cs) => [...cs.slice(-5), { who: userName || 'Você', g: gift, what: `enviou ${gift.name}${qty > 1 ? ` x${qty}` : ''}`, gift: true }]);
    showBurst(gift, qty, 'Você');
    setTray(false);
  };

  // Site no computador: a live fica numa moldura com cantos arredondados e borda dourada suave
  // (no celular e em tela cheia, continua ocupando a tela toda).
  const deskLive = Platform.OS === 'web' && Dimensions.get('window').width >= 1000 && !full;

  const send = () => {
    if (!text.trim()) return;
    const m = moderateText(text, 'publico');
    if (!m.ok) return Alert.alert('Não foi enviado', m.why);
    const t = text.trim();
    if (feedId) {
      // Live de verdade: o comentário vai para o servidor e chega para todos (e para o streamer).
      const local = Date.now();
      api('POST', `/lives/${feedId}/comments`, { text: t })
        .then((r) => r && r.seq && setComments((cs) => cs.map((c) => (c.local === local ? { ...c, seq: r.seq } : c))))
        .catch((e) => Alert.alert('Comentário não enviado', (e && e.message) || 'Tente de novo.'));
      setComments((cs) => [...cs.slice(-5), { who: userName || 'Você', what: t, local, curtidas: 0 }]);
    } else setComments((cs) => [...cs.slice(-5), { who: userName || 'Você', what: t }]);
    setText('');
  };
  // Reação rápida: aparece na hora para mim e vai para todos pelo servidor.
  const reagir = (valor) => {
    if (flutuaRef.current) flutuaRef.current.soltar(valor);
    if (feedId) api('POST', `/lives/${feedId}/reacoes`, { valor }).catch(() => {});
  };
  // Curtir um comentário (uma vez por comentário). O streamer curtindo aparece em destaque.
  const curtirComentario = (c, i) => {
    const k = c.seq || `l${i}`;
    if (curtiMeus.current.has(k)) return;
    curtiMeus.current.add(k);
    setComments((cs) => cs.map((x, j) => (x === c || j === i ? { ...x, curtidas: (x.curtidas || 0) + 1, euCurti: true, streamerCurtiu: x.streamerCurtiu || !!mine } : x)));
    if (feedId && c.seq) api('POST', `/lives/${feedId}/comments/${c.seq}/curtir`).catch(() => {});
  };

  return (
    <Modal videoHost deskFull={full} deskHidden={mini} visible={visible} animationType="slide" supportedOrientations={['portrait', 'landscape']} onRequestClose={full ? rot.exit : fecharX}><KeyboardLift style={{ flex: 1, backgroundColor: deskLive ? '#F1EBDD' : '#03050A' }}>
      <Animated.View style={[{ flex: 1, backgroundColor: '#03050A', transform: [{ translateY: slide }] }, deskLive && styles.liveDesk]} {...(mine || full ? {} : swipe.panHandlers)}>
        {live ? <Photo uri={live.photo ? live.photo.replace('800/500', '800/1400') : null} style={StyleSheet.absoluteFill} fallback="🎥" /> : null}
        {mine ? (
          <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', backgroundColor: '#14120E' }]}>
            <Ionicons name="videocam-outline" size={64} color="rgba(168,121,10,0.35)" />
            <Text style={{ color: colors.muted, marginTop: 8 }}>Prévia da sua câmera</Text>
          </View>
        ) : null}
        {/* Vídeo de verdade: minha câmera transmitindo, ou a live que estou assistindo. */}
        {(mine && source === 'console' && meuEmbed) || (!mine && live && live.source === 'console' && live.embed) ? (
          <ConsolePlayer embed={mine ? meuEmbed : live.embed} mudo={mine} />
        ) : null}
        <LiveStage
          liveId={(mine && source === 'console') || (!mine && live && live.source === 'console') ? null : mine ? realId : live && live.real ? live.id : null}
          waitId={!!(mine && onAir && !realId && !demoReason)}
          // Realyz Estúdio: quem envia é o OBS; aqui o streamer só assiste a própria live (prévia, sem som).
          mine={mine && source !== 'estudio' && source !== 'console'}
          mudo={mine && source === 'estudio'}
          jogo={mine ? `${title} ${segmento}` : live ? `${live.title || ''} ${live.segmento || ''}` : ''}
          esperaTexto={mine && source === 'estudio' ? 'Abra o atalho "Realyz Estúdio" na área de trabalho. Quando o OBS começar a enviar, a sua live aparece aqui.' : null}
          onAir={onAir}
          screen={mine && source === 'tela'}
          withCam={Platform.OS === 'web' && camOver}
          viewScreen={(!mine && live && (live.source === 'tela' || live.source === 'estudio')) || (mine && source === 'estudio')} onError={(m) => Alert.alert('Vídeo da transmissão', m)} onLink={setLink} onSession={(se) => ((bcast.current = se), se && vozEmRef.current === 'sala' && se.mute(true))} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(3,5,10,0.25)' }]} pointerEvents="none" />
        {/* Tela cheia (celular deitado): só o vídeo, o AO VIVO e o botão de sair da tela cheia. */}
        {full ? (
          <View style={[StyleSheet.absoluteFill, { flexDirection: 'row', alignItems: 'flex-start', padding: 14 }]} pointerEvents="box-none">
            <View style={styles.liveBadge}>
              <Text style={styles.liveBadgeText}>AO VIVO</Text>
            </View>
            {live ? <Text numberOfLines={1} style={{ color: '#fff', fontWeight: '700', marginLeft: 10, flexShrink: 1, marginTop: 3 }}>{live.host}</Text> : null}
            <View style={{ flex: 1 }} />
            {!mine && live ? (
              <TouchableOpacity style={[styles.iconBtnDark, { marginRight: 8 }]} onPress={() => swipeRef.current && swipeRef.current(1)} accessibilityLabel="Próxima transmissão">
                <Ionicons name="play-skip-forward" size={18} color="#FFFFFF" />
              </TouchableOpacity>
            ) : null}
            {!mine && live ? (
              <TouchableOpacity
                style={[styles.iconBtnDark, { marginRight: 8 }]}
                accessibilityLabel="Minimizar a transmissão numa janelinha"
                onPress={() => {
                  rot.exit();
                  onClose();
                  dispatch({ type: 'LIVE_MINIMIZE', live });
                }}
              >
                <Ionicons name="remove" size={22} color="#FFFFFF" />
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity style={styles.iconBtnDark} onPress={rot.exit} accessibilityLabel="Sair da tela cheia (Esc)">
              <Ionicons name="contract" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        ) : null}
        <View style={[StyleSheet.absoluteFill, full && { display: 'none' }]} pointerEvents="box-none">

        <View style={[styles.liveTop, { paddingTop: insets.top + 12, zIndex: 5 }]}>
          {/* Esquerda (AO VIVO, plateia, tempo, presentes) quebra linha se faltar espaço; os botões
              da direita ficam sempre inteiros dentro da tela (antes o Encerrar saía para fora). */}
          <View style={styles.liveTopLeft}>
          {onAir ? (
            <View style={styles.liveBadge}>
              <Text style={styles.liveBadgeText}>AO VIVO</Text>
            </View>
          ) : null}
          {onAir ? (
            <View style={styles.viewers}>
              <Ionicons name="eye" size={13} color="#FFFFFF" />
              <Text style={{ color: "#FFFFFF", fontSize: 12, fontWeight: '700', marginLeft: 4 }}>{viewers.toLocaleString('pt-BR')}</Text>
            </View>
          ) : null}
          {onAir && mine ? <Text style={{ color: "#FFFFFF", fontWeight: '700', marginLeft: 8 }}>{mmss(secs)}</Text> : null}
          {onAir && mine ? (
            <View style={styles.earned} accessibilityLabel={`Presentes recebidos nesta transmissão: ${brl(earned)}`}>
              <Ionicons name="gift" size={13} color="#0B1124" />
              <Text style={styles.earnedText}>{brl(earned)}</Text>
            </View>
          ) : null}
          </View>
          <View style={styles.liveTopRight}>
          {/* Próxima live do mesmo segmento (o mesmo que puxar para cima). */}
          {assistindo ? (
            <TouchableOpacity style={[styles.iconBtnDark, { marginRight: 6 }]} onPress={() => swipeRef.current && swipeRef.current(1)} accessibilityLabel="Próxima transmissão">
              <Ionicons name="play-skip-forward" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          ) : null}
          {assistindo ? (
            <TouchableOpacity style={[styles.iconBtnDark, { marginRight: 6 }]} onPress={rot.enter} accessibilityLabel="Tela cheia">
              <Ionicons name="expand" size={19} color="#FFFFFF" />
            </TouchableOpacity>
          ) : null}
          {assistindo ? (
            <TouchableOpacity
              style={[styles.iconBtnDark, { marginRight: 6 }]}
              accessibilityLabel="Minimizar a transmissão numa janelinha"
              onPress={() => {
                // A live vira uma janelinha flutuante: dá para mexer no resto do app e voltar com um toque.
                onClose();
                dispatch({ type: 'LIVE_MINIMIZE', live });
              }}
            >
              <Ionicons name="remove" size={22} color="#FFFFFF" />
            </TouchableOpacity>
          ) : null}
          {podePip ? (
            <TouchableOpacity style={[styles.iconBtnDark, { marginRight: 6 }]} onPress={abrirPip} accessibilityLabel="Janelinha: continuar ao vivo e navegar no Realyz">
              <Ionicons name="albums-outline" size={19} color="#FFFFFF" />
            </TouchableOpacity>
          ) : null}
          {/* Minha live no ar: dois botões com nome, sem X (ninguém fecha achando que encerrou).
              Ocultar = continua transmitindo por trás; Encerrar = tira do ar (pergunta antes). */}
          {podeOcultar ? (
            <TouchableOpacity style={[styles.encerrarBtn, styles.ocultarBtn, { marginRight: 8 }]} onPress={ocultar} accessibilityLabel="Ocultar a tela da live: a transmissão continua">
              <Text style={styles.encerrarT}>Ocultar</Text>
            </TouchableOpacity>
          ) : null}
          {(mine && onAir) || liveDoDono ? (
            <TouchableOpacity style={styles.encerrarBtn} onPress={fecharX} accessibilityLabel="Encerrar a minha transmissão">
              <Text style={styles.encerrarT}>Encerrar</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.iconBtnDark} onPress={close} accessibilityLabel="Fechar">
              <Ionicons name="close" size={22} color="#FFFFFF" />
            </TouchableOpacity>
          )}
          </View>
        </View>

        {/* Minha live: está saindo de verdade? (antes parecia transmitir mesmo no modo demonstração) */}
        {mine && onAir ? (
          <View style={[styles.linkBar, demoReason ? styles.linkDemo : link && link.conn === 'caiu' ? styles.linkBad : link && link.conn === 'fraco' ? styles.linkWeak : null]}>
            <Ionicons name={demoReason ? 'alert-circle' : link && link.conn !== 'ok' ? 'cellular-outline' : 'radio'} size={14} color="#fff" />
            <Text style={styles.linkText} numberOfLines={3}>
              {demoReason
                ? `Sua transmissão NÃO está saindo para ninguém. ${LIVE_OFF_REASON[demoReason] || ''} Toque em Encerrar e tente de novo.`
                : !realId
                ? 'Abrindo a transmissão no servidor…'
                : !link || link.kbps == null
                ? 'Ligando a transmissão…'
                : link.conn === 'caiu'
                ? link.enviou
                  ? 'A ligação com o servidor de vídeo caiu. Toque em Encerrar e entre ao vivo de novo.'
                  : 'O servidor de vídeo não recebeu a sua imagem. Toque em Encerrar e entre ao vivo de novo.'
                : link.conn === 'fraco'
                ? `Internet fraca: a imagem pode travar (${link.kbps} kbps)`
                : `Transmitindo para o Realyz · ${(link.kbps / 1000).toFixed(1)} Mbps${muted ? ' · microfone mudo' : ''}`}
            </Text>
          </View>
        ) : null}
        {!mine && ended ? (
          <View style={[styles.linkBar, styles.linkDemo]}>
            <Ionicons name="stop-circle" size={14} color="#fff" />
            <Text style={styles.linkText}>Esta transmissão terminou.</Text>
          </View>
        ) : null}

        {teamRoom ? (
          <View style={styles.teamBar} accessibilityLabel={`Sala de voz ${teamRoom.room}, ${teamRoom.people.length} na sala`}>
            <Ionicons name="volume-high" size={16} color="#fff" />
            <View style={{ flex: 1, marginLeft: 8 }}>
              <Text style={styles.teamTitle} numberOfLines={1}>{teamRoom.room} · {teamRoom.server}</Text>
              <Text style={styles.teamSub} numberOfLines={1}>{teamRoom.people.length > 1 ? teamRoom.people.map((n) => (n === myName ? 'Você' : n.split(' ')[0])).join(', ') : 'Só você na sala por enquanto'}</Text>
            </View>
          </View>
        ) : null}
        {/* Microfone: escolher onde a minha voz vai (só a live, só a sala da Arena ou os dois). */}
        {teamRoom ? (
          <View style={styles.vozRow} accessibilityRole="radiogroup" accessibilityLabel="Onde a sua voz vai">
            <Ionicons name="mic" size={15} color="#fff" style={{ marginRight: 6 }} />
            {[
              ['live', 'Live'],
              ['sala', 'Arena'],
              ['ambos', 'Os dois'],
            ].map(([k, label]) => (
              <TouchableOpacity key={k} onPress={() => aplicarVoz(k)} style={[styles.vozOpt, vozEm === k && styles.vozOptOn]} accessibilityRole="radio" accessibilityState={{ selected: vozEm === k }} accessibilityLabel={k === 'live' ? 'Falar só na live' : k === 'sala' ? 'Falar só na sala da Arena' : 'Falar na live e na sala'}>
                <Text numberOfLines={1} style={[styles.vozOptT, vozEm === k && styles.vozOptTOn]}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : null}

        {!mine && live ? (
          <View style={styles.hostRow}>
            <Text style={styles.hostName}>{live.host}</Text>
            <Text style={styles.liveTitle}>{live.title}</Text>
            {live.cat === 'gamers' ? (
              <TouchableOpacity
                style={styles.serverBtn}
                activeOpacity={0.85}
                accessibilityLabel={`Entrar no servidor de ${live.host} na Arena Gamer`}
                onPress={() => {
                  const sv = arenaServerOf(live.host);
                  onClose();
                  setTimeout(() => dispatch({ type: 'NAV_REQUEST', go: { tab: 'arena', server: sv ? sv.id : undefined } }), 250);
                }}
              >
                <Ionicons name="game-controller" size={14} color="#fff" />
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.serverBtnText}>Entrar no servidor do streamer</Text>
              </TouchableOpacity>
            ) : null}
            {live.hostType ? (
              <HostChip
                live={live}
                dark
                onOpen={(l) => {
                  onClose();
                  setTimeout(() => openHost(l), 250);
                }}
              />
            ) : null}
          </View>
        ) : null}

        {mine && !onAir ? (
          <View style={[styles.goLive, { maxHeight: Dimensions.get('window').height - insets.top - 124 }]}>
            {/* Rola: no computador (e em tela baixa) o cartão é mais alto que a janela; sem rolar, o topo
                (segmento, categoria) ficava fora da tela e não dava para digitar. O cartão para abaixo da barra
                de cima, senão cobria o X de fechar. */}
            <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ padding: 18 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator>
            <Text style={styles.goLiveTitle}>Entrar ao vivo</Text>
            <Text style={{ color: colors.muted, marginBottom: 12 }}>Sua galera recebe o aviso na hora.</Text>
            {/* Segmento: a pessoa escreve (ex.: Radialista, Sertanejo, Futebol virtual) e, conforme
                escreve, aparecem os segmentos que se encaixam. Tocou, escolheu; ou fica o que escreveu. */}
            <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 6 }}>Qual o seu segmento?</Text>
            <TextInput
              value={segmento}
              onChangeText={escreverSegmento}
              placeholder="Escreva: radialista, sertanejo, culto, jogo…"
              placeholderTextColor={colors.muted}
              maxLength={40}
              style={styles.segInput}
              accessibilityLabel="Escreva o seu segmento"
            />
            {sugestoes.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginTop: 8 }}>
                {sugestoes.map((x) => {
                  const on = cat === x.cat && sub === x.sub;
                  return (
                    <TouchableOpacity key={x.cat + x.sub} style={[styles.segChip, on && styles.typeChipOn]} onPress={() => escolherSegmento(x)} accessibilityLabel={`${x.label}, em ${x.catLabel}`}>
                      <Ionicons name={x.icon} size={14} color={on ? colors.onPrimary : colors.primary} />
                      <View style={{ marginLeft: 5 }}>
                        <Text numberOfLines={1} style={{ color: on ? colors.onPrimary : colors.text, fontSize: 12.5, fontWeight: '800' }}>{x.label}</Text>
                        <Text numberOfLines={1} style={{ color: on ? colors.onPrimary : colors.muted, fontSize: 10.5 }}>{x.catLabel}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            ) : null}
            <Text style={{ color: colors.muted, fontSize: 11, marginTop: 6, marginBottom: 12 }}>
              {segmento.trim() ? `Aparece em ${catOf(cat).label}${subOf(cat, sub) ? ' · ' + subOf(cat, sub).label : ''}. Na sua live fica escrito "${segmento.trim()}".` : 'Quem procura o seu segmento acha a sua live.'}
            </Text>
            <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 6 }}>O que transmitir</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 4 }}>
              {[
                ['camera', 'Câmera', 'videocam-outline'],
                Platform.OS === 'web' ? ['tela', 'Tela do computador', 'desktop-outline'] : ['tela', 'Tela do celular (jogos)', 'phone-portrait-outline'],
                ...(Platform.OS === 'web' ? [['estudio', 'Realyz Estúdio (qualquer jogo)', 'game-controller-outline']] : []),
                ['console', 'Console (PlayStation/Xbox)', 'logo-playstation'],
              ].map(([k, label, icon]) => {
                const on = source === k;
                return (
                  <TouchableOpacity key={k} style={[styles.typeChip, on && styles.typeChipOn]} onPress={() => setSource(k)} accessibilityLabel={`Transmitir ${label}`}>
                    <Ionicons name={icon} size={14} color={on ? colors.onPrimary : colors.primary} />
                    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: on ? colors.onPrimary : colors.text, fontSize: 12, fontWeight: '700', marginLeft: 4 }}>{label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {source === 'estudio' ? <EstudioPainel /> : null}
            {source === 'console' ? (
              <View style={{ marginBottom: 10 }}>
                <Text style={{ color: colors.muted, fontSize: 11, lineHeight: 16, marginBottom: 6 }}>
                  1. No PS5/PS4: botão Criar › Transmitir. No Xbox: Guia › Capturar e compartilhar › Transmitir. Escolha o YouTube ou a Twitch.{'\n'}
                  2. Cole aqui o link da live (YouTube: Compartilhar › Copiar link · Twitch: twitch.tv/seu_canal).{'\n'}
                  3. Toque em Entrar ao vivo: o vídeo do console aparece no Realyz e os comentários, reações e presentes ficam aqui.
                </Text>
                <TextInput
                  value={consoleLink}
                  onChangeText={setConsoleLink}
                  placeholder="youtube.com/live/… ou twitch.tv/seu_canal"
                  placeholderTextColor={colors.muted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={styles.segInput}
                  accessibilityLabel="Link da live do console no YouTube ou na Twitch"
                />
              </View>
            ) : null}
            {source === 'tela' ? (
              <Text style={{ color: colors.muted, fontSize: 11, marginBottom: 10 }}>
                {Platform.OS === 'web'
                  ? /rubin/i.test(`${title} ${segmento}`)
                    ? 'RubinOT: o anti-cheat do jogo deixa a imagem preta em qualquer transmissão. Só funciona com a conta de criador de conteúdo aprovada no suporte do RubinOT.'
                    : 'O navegador vai perguntar o que mostrar: escolha "Janela" e o jogo, ou "Tela inteira". Se o jogo não aparecer na lista ou ficar preto, coloque o jogo em "Janela sem bordas" (nas opções de vídeo do jogo) ou use "Tela inteira".'
                  : 'O celular vai pedir para liberar a transmissão da tela. Depois é só abrir o jogo: quem assiste vê a sua tela e ouve você pelo microfone.'}
              </Text>
            ) : <View style={{ height: 6 }} />}
            {source === 'tela' && Platform.OS === 'web' ? (
              <TouchableOpacity style={[styles.typeChip, camOver && styles.typeChipOn, { alignSelf: 'flex-start', marginBottom: 10 }]} onPress={() => setCamOver((v) => !v)} accessibilityLabel={camOver ? 'Tirar minha câmera do canto do vídeo' : 'Mostrar minha câmera no canto do vídeo'}>
                <Ionicons name={camOver ? 'checkbox' : 'square-outline'} size={14} color={camOver ? colors.onPrimary : colors.primary} />
                <Text numberOfLines={1} style={{ color: camOver ? colors.onPrimary : colors.text, fontSize: 12, fontWeight: '700', marginLeft: 4 }}>Mostrar minha webcam no canto do jogo</Text>
              </TouchableOpacity>
            ) : null}
            {/* Prévia da webcam antes de entrar ao vivo: a câmera liga aqui (o navegador pede a câmera, não a
                tela). A tela do jogo só é pedida uma vez, ao tocar em Entrar ao vivo. */}
            {source === 'tela' && Platform.OS === 'web' && camOver && !onAir && visible ? <WebcamPrevia /> : null}
            {source === 'tela' && Platform.OS !== 'web' ? (
              <View style={{ marginBottom: 10 }}>
                <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 2 }}>Esconder a tela ao abrir o jogo</Text>
                <Text style={{ color: colors.muted, fontSize: 11, marginBottom: 6 }}>Quem assiste não vê seus aplicativos nem a tela inicial: só o jogo. Enquanto o Realyz estiver aberto, a tela também fica escondida.</Text>
                <View style={{ flexDirection: 'row' }}>
                  {[15, 30, 60].map((n) => (
                    <TouchableOpacity key={n} style={[styles.typeChip, curtainSecs === n && styles.typeChipOn]} onPress={() => setCurtainSecs(n)} accessibilityLabel={`Esconder por ${n} segundos`}>
                      <Text numberOfLines={1} style={{ color: curtainSecs === n ? colors.onPrimary : colors.text, fontSize: 12, fontWeight: '700' }}>{n} s</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ) : null}
            {cat === 'gamers' || source === 'tela' ? (
              <View style={{ marginBottom: 10 }}>
                <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 2 }}>Jogar com o time</Text>
                <Text style={{ color: colors.muted, fontSize: 11, marginBottom: 6 }}>Entre numa sala de voz da Arena Gamer ao abrir a transmissão e fale com o seu time sem sair do Realyz.</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <TouchableOpacity style={[styles.typeChip, !team && styles.typeChipOn]} onPress={() => setTeam(null)} accessibilityLabel="Sem sala de voz">
                    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: !team ? colors.onPrimary : colors.text, fontSize: 12, fontWeight: '700' }}>Sem sala</Text>
                  </TouchableOpacity>
                  {teamRooms.map((r) => {
                    const on = team && team.sid === r.sid && team.cid === r.cid;
                    return (
                      <TouchableOpacity key={r.sid + r.cid} style={[styles.typeChip, on && styles.typeChipOn]} onPress={() => setTeam({ sid: r.sid, cid: r.cid })} accessibilityLabel={`Sala ${r.room} do servidor ${r.server}`}>
                        <Ionicons name="volume-high-outline" size={14} color={on ? colors.onPrimary : colors.primary} />
                        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: on ? colors.onPrimary : colors.text, fontSize: 12, fontWeight: '700', marginLeft: 4 }}>
                          {r.room} · {r.server}{r.people.length ? ` (${r.people.length})` : ''}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            ) : null}
            <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 6 }}>Transmitir como</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 10 }}>
              {hosts.map((h) => {
                const on = me.type === h.type;
                const t = HOST_TYPES[h.type];
                return (
                  <TouchableOpacity key={h.type} style={[styles.typeChip, { marginBottom: 6 }, on && styles.typeChipOn]} onPress={() => setHost(h)}>
                    <Ionicons name={t.icon} size={14} color={on ? colors.onPrimary : colors.primary} />
                    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: on ? colors.onPrimary : colors.text, fontSize: 12, fontWeight: '700', marginLeft: 4 }}>{t.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {cat === 'noticias' ? <Text style={{ color: colors.muted, fontSize: 11, marginBottom: 8 }}>Noticiário ao vivo passa pela IA verificadora: notícia falsa derruba a transmissão.</Text> : null}
            <TextInput
              style={styles.goLiveInput}
              placeholder={type === 'aula' ? 'Tema da aula (ex.: Matemática para o Enem)' : type === 'venda' ? 'O que você vai vender (ex.: Coleção de verão)' : 'Título da transmissão (ex.: Bate-papo com a comunidade)'}
              placeholderTextColor={colors.muted}
              value={title}
              onChangeText={setTitle}
            />
            <TouchableOpacity onPress={() => setGravar(!gravar)} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }} accessibilityLabel={gravar ? 'Não gravar a transmissão' : 'Gravar a transmissão para fazer cortes'}>
              <Ionicons name={gravar ? 'checkbox' : 'square-outline'} size={20} color={gravar ? colors.primary : colors.muted} />
              <Text style={{ color: colors.text, fontSize: 13, marginLeft: 8, flex: 1 }}>Gravar para fazer cortes no editor de vídeo (fica 7 dias)</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.goLiveBtn} onPress={start}>
              <Ionicons name="radio-outline" size={20} color="#fff" />
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: '#fff', fontWeight: '700', fontSize: 16, marginLeft: 8 }}>Entrar ao vivo</Text>
            </TouchableOpacity>
            </ScrollView>
          </View>
        ) : null}

        {burst ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.burst,
              {
                opacity: burstAnim.interpolate({ inputRange: [0, 0.15, 0.75, 1], outputRange: [0, 1, 1, 0] }),
                transform: [
                  { translateY: burstAnim.interpolate({ inputRange: [0, 1], outputRange: [40, -60] }) },
                  { scale: burstAnim.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0.4, 1.15, 1] }) },
                ],
              },
            ]}
          >
            <GiftIcon gift={burst.gift} size={72} />
            <Text style={styles.burstText}>{burst.text}</Text>
          </Animated.View>
        ) : null}

        {onAir ? <ReacoesFlutuantes ref={flutuaRef} /> : null}
        {onAir ? (
          <View style={[styles.liveBottom, { paddingBottom: 14 + insets.bottom }]}>
            {mine ? (
              <Text style={styles.liveTitle}>
                {catOf(cat).label} · {me.name} · {title}
              </Text>
            ) : null}
            {comments.map((c, i) => (
              <View key={i} style={[styles.comment, c.gift && styles.giftComment]}>
                <Text style={{ color: c.gift ? '#F5C331' : colors.primary, fontWeight: '700', fontSize: 13 }}>{c.who} </Text>
                {c.g ? <View style={{ marginRight: 4 }}><GiftIcon gift={c.g} size={15} /></View> : null}
                <Text style={{ color: "#FFFFFF", fontSize: 13, flexShrink: 1, fontWeight: c.gift ? '800' : '400' }}>{c.what}</Text>
                {c.streamerCurtiu ? <Text style={{ color: '#F5C331', fontSize: 10.5, fontWeight: '800', marginLeft: 6 }}>♥ streamer</Text> : null}
                {c.gift ? null : (
                  <TouchableOpacity onPress={() => curtirComentario(c, i)} style={styles.curtirC} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} accessibilityLabel={`Curtir o comentário de ${c.who}`}>
                    <Ionicons name={c.euCurti ? 'heart' : 'heart-outline'} size={14} color={c.euCurti ? '#FF5A7A' : 'rgba(255,255,255,0.7)'} />
                    {c.curtidas ? <Text style={{ color: '#fff', fontSize: 10.5, marginLeft: 2 }}>{c.curtidas}</Text> : null}
                  </TouchableOpacity>
                )}
              </View>
            ))}
            {reacoesOn ? <PainelReacoes onPick={reagir} /> : null}
            {tray && !mine ? (
              <View style={styles.tray}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                  <Text style={styles.trayTitle}>Presentear {live ? live.host : ''}</Text>
                  <View style={{ flex: 1 }} />
                  <Text style={styles.trayBalance}>Saldo {brl(state.wallet)}</Text>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                  {LIVE_GIFTS.map((g) => {
                    const on = g.key === pick;
                    return (
                      <TouchableOpacity key={g.key} style={[styles.giftItem, on && styles.giftItemOn]} onPress={() => setPick(g.key)} accessibilityLabel={`${g.name}, ${brl(g.value)}`}>
                        <GiftIcon gift={g} size={28} />
                        <Text style={styles.giftName} numberOfLines={1}>{g.name}</Text>
                        <Text style={styles.giftValue}>{brl(g.value)}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
                  {LIVE_GIFT_QTY.map((q) => (
                    <TouchableOpacity key={q} style={[styles.qty, qty === q && styles.qtyOn]} onPress={() => setQty(q)}>
                      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: qty === q ? '#0B1124' : '#FFFFFF', fontWeight: '800', fontSize: 12 }}>x{q}</Text>
                    </TouchableOpacity>
                  ))}
                  <View style={{ flex: 1 }} />
                  <TouchableOpacity style={styles.giftSend} onPress={sendGift}>
                    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.giftSendText}>Enviar · {brl(cost.total)}</Text>
                  </TouchableOpacity>
                </View>
                <Text style={styles.trayNote}>
                  Quem transmite recebe {brl(cost.net)} em créditos de transmissão (a taxa de {brl(cost.fee)} do Realyz sai do presente). Você ganha +{giftPoints(cost.value, state.gifts.filter((x) => x.dir === 'enviado').length).total} pontos Realyz., que viram moeda Realyz.
                </Text>
              </View>
            ) : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
              <TextInput
                style={styles.liveInput}
                placeholder="Comentar…"
                placeholderTextColor="#B9C3D6"
                value={text}
                onChangeText={setText}
                onSubmitEditing={send}
                returnKeyType="send"
              />
              <TouchableOpacity style={[styles.heart, reacoesOn && { backgroundColor: '#F5C331' }]} onPress={() => setReacoesOn(!reacoesOn)} accessibilityLabel="Emojis e figurinhas">
                <Ionicons name="happy-outline" size={22} color={reacoesOn ? '#0B1124' : '#FFFFFF'} />
              </TouchableOpacity>
              {mine ? (
                <TouchableOpacity style={styles.endLive} onPress={close}>
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: '#fff', fontWeight: '700' }}>Encerrar</Text>
                </TouchableOpacity>
              ) : (
                <>
                  <TouchableOpacity style={[styles.heart, tray && { backgroundColor: '#F5C331' }]} onPress={() => setTray(!tray)} accessibilityLabel="Enviar presente">
                    <Ionicons name="gift" size={21} color={tray ? '#0B1124' : '#F5C331'} />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.heart} onPress={() => (setLiked(liked + 1), likeSend.current && likeSend.current(1))} accessibilityLabel="Curtir">
                    <Ionicons name="heart" size={22} color="#FF5A7A" />
                    {liked ? <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: "#FFFFFF", fontSize: 10, fontWeight: '700' }}>{liked}</Text> : null}
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>
        ) : null}
        {(mine && myPause) || (!mine && remotePause) ? (
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: '30%', alignItems: 'center', paddingHorizontal: 24 }}>
            <View style={{ alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 18, paddingHorizontal: 16, paddingVertical: 12 }}>
              <Ionicons name={(mine ? myPause : remotePause) === 'abrindo' ? 'game-controller' : 'lock-closed'} size={26} color="#F5C331" />
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 14, marginTop: 6, textAlign: 'center' }}>
                {mine
                  ? myPause === 'abrindo'
                    ? `Tela escondida para quem assiste. Abra o jogo: ela volta ${curtainSecs} s depois de você sair do Realyz (ou toque em ▶ Voltar na bolinha AO VIVO).`
                    : 'Tela pausada por segurança para quem assiste.'
                  : remotePause === 'abrindo'
                  ? 'Abrindo o jogo… já volta!'
                  : 'Tela pausada por segurança. Já volta!'}
              </Text>
            </View>
          </View>
        ) : null}
        {swipeHint ? (
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: '45%', alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8 }}>
              <Ionicons name="chevron-up" size={16} color="#F5C331" />
              <Text numberOfLines={1} style={{ color: '#fff', fontWeight: '700', fontSize: 13, marginLeft: 6 }}>{swipeHint}</Text>
            </View>
          </View>
        ) : null}
        </View>
      </Animated.View>
    </KeyboardLift></Modal>
  );
}

// Webcam pequena na preparação da live de tela (computador): mostra como a pessoa vai aparecer no canto.
function WebcamPrevia() {
  const [cam, setCam] = useState(null);
  const [erro, setErro] = useState(null);
  useEffect(() => {
    let alive = true;
    let s = null;
    if (!webrtcOk()) return undefined;
    openCamera({ quality: '480p' })
      .then((st) => {
        s = st;
        if (!alive) return st.getTracks().forEach((t) => t.stop());
        st.getAudioTracks().forEach((t) => t.stop()); // na prévia, só a imagem
        setCam(st);
      })
      .catch(() => alive && setErro('Não consegui abrir a webcam. A live vai só com a tela.'));
    return () => {
      alive = false;
      if (s) s.getTracks().forEach((t) => t.stop());
    };
  }, []);
  if (erro) return <Text style={{ color: colors.muted, fontSize: 11, marginBottom: 10 }}>{erro}</Text>;
  return (
    <View style={styles.camPrevia}>
      {cam && RTCView ? <RTCView streamURL={cam.toURL()} style={StyleSheet.absoluteFill} objectFit="cover" mirror /> : <ActivityIndicator color="#fff" />}
      <Text style={styles.camPreviaT}>Sua webcam</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  camPrevia: { width: 200, height: 112, borderRadius: 12, overflow: 'hidden', backgroundColor: '#000', borderWidth: 2, borderColor: '#F5C331', marginBottom: 10, alignItems: 'center', justifyContent: 'center' },
  camPreviaT: { position: 'absolute', left: 6, bottom: 4, color: '#fff', fontSize: 10, fontWeight: '800' },
  encerrarBtn: { backgroundColor: '#E5484D', borderRadius: 999, paddingHorizontal: 12, height: 36, alignItems: 'center', justifyContent: 'center' },
  encerrarT: { color: '#fff', fontWeight: '800', fontSize: 13 },
  ocultarBtn: { backgroundColor: 'rgba(255,255,255,0.22)' },
  linkBar: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', marginHorizontal: 14, marginTop: 6, backgroundColor: 'rgba(48,160,88,0.85)', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6, maxWidth: '92%' },
  linkWeak: { backgroundColor: 'rgba(200,150,0,0.9)' },
  linkBad: { backgroundColor: 'rgba(229,72,77,0.9)' },
  linkDemo: { backgroundColor: 'rgba(90,90,100,0.92)' },
  linkText: { color: '#fff', fontSize: 12, fontWeight: '700', marginLeft: 6, flexShrink: 1 },
  liveDesk: { margin: 18, borderRadius: 28, overflow: 'hidden', borderWidth: 2, borderColor: 'rgba(245,195,49,0.55)', shadowColor: '#8A6407', shadowOpacity: 0.22, shadowRadius: 24, shadowOffset: { width: 0, height: 8 } },
  peekBack: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center', padding: 28 },
  peekCard: { alignSelf: 'stretch', backgroundColor: colors.card, borderRadius: 24, padding: 22, alignItems: 'center', ...soft },
  peekAvatar: { width: 84, height: 84, borderRadius: 42, marginBottom: 10 },
  peekName: { fontSize: 19, fontWeight: '800', color: colors.text },
  peekNote: { fontSize: 13, color: colors.muted, textAlign: 'center', marginTop: 10, marginBottom: 16 },
  peekBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary, borderRadius: 16, paddingHorizontal: 18, paddingVertical: 11 },
  peekBtnText: { color: colors.onPrimary, fontWeight: '800', marginLeft: 6 },
  chatHead: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  iconBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  headAvatar: { width: 40, height: 40, borderRadius: 20, marginLeft: 10 },
  headName: { color: colors.text, fontWeight: '700', fontSize: 15 },
  headStatus: { color: colors.muted, fontSize: 12 },
  secure: { color: colors.muted, fontSize: 11, textAlign: 'center', marginBottom: 14 },
  bubble: { maxWidth: '80%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9, marginBottom: 8 },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.primary, borderBottomRightRadius: 6 },
  theirs: { alignSelf: 'flex-start', backgroundColor: colors.card, borderBottomLeftRadius: 6, ...soft },
  time: { color: colors.muted, fontSize: 10, marginTop: 3, alignSelf: 'flex-end' },
  composer: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border },
  composerInput: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 16,
    color: colors.text,
    fontSize: 15,
  },
  sendBtn: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  callName: { color: '#fff', fontSize: 24, fontWeight: '700' },
  callStatus: { color: '#DDE5F2', fontSize: 14, marginTop: 4 },
  selfTile: {
    position: 'absolute',
    right: 16,
    width: 104,
    height: 150,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(168,121,10,0.4)',
    overflow: 'hidden',
  },
  callBar: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-evenly' },
  callBtn: { width: 62, height: 62, borderRadius: 31, backgroundColor: 'rgba(15,21,34,0.85)', alignItems: 'center', justifyContent: 'center' },
  liveTop: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12 },
  liveTopLeft: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', rowGap: 6, marginRight: 6 },
  liveTopRight: { flexDirection: 'row', alignItems: 'center', flexShrink: 0 },
  liveBadge: { backgroundColor: '#FF3B5C', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  liveBadgeText: { color: '#fff', fontWeight: '700', fontSize: 12, letterSpacing: 1 },
  viewers: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(3,5,10,0.6)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginLeft: 8,
  },
  iconBtnDark: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(3,5,10,0.6)', alignItems: 'center', justifyContent: 'center' },
  hostRow: { paddingHorizontal: 16, marginTop: 12 },
  // Sala de voz do time (Arena Gamer) durante a minha live
  teamBar: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', maxWidth: '88%', marginHorizontal: 16, marginTop: 12, backgroundColor: 'rgba(88,101,242,0.9)', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8 },
  teamTitle: { color: '#fff', fontWeight: '800', fontSize: 13 },
  vozRow: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', marginHorizontal: 16, marginTop: 8, backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 999, padding: 4, paddingLeft: 10 },
  vozOpt: { paddingHorizontal: 12, height: 30, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  vozOptOn: { backgroundColor: '#F5C331' },
  vozOptT: { color: '#1A1200', fontWeight: '700', fontSize: 12.5 },
  vozOptTOn: { color: '#0B1124' },
  teamSub: { color: 'rgba(255,255,255,0.85)', fontSize: 11, marginTop: 1 },
  teamMic: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center', marginLeft: 10 },
  serverBtn: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: 'rgba(88,101,242,0.9)', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 7, marginTop: 8 },
  serverBtnText: { color: '#fff', fontWeight: '800', fontSize: 12, marginLeft: 6 },
  hostName: { color: '#fff', fontWeight: '700', fontSize: 16 },
  liveTitle: { color: '#E8EEF8', fontSize: 13, marginTop: 2, marginBottom: 8 },
  goLive: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 40,
    backgroundColor: 'rgba(255,255,255,0.97)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(168,121,10,0.3)',
    overflow: 'hidden',
  },
  goLiveTitle: { color: colors.text, fontSize: 20, fontWeight: '700', marginBottom: 4 },
  goLiveInput: {
    height: 50,
    borderRadius: 14,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    color: colors.text,
    marginBottom: 12,
  },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 34,
    paddingHorizontal: 10,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: 6,
  },
  segInput: { backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, paddingVertical: 10, color: colors.text, fontSize: 15 },
  segChip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, marginRight: 8 },
  typeChipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  goLiveBtn: { minHeight: 52, borderRadius: 16, backgroundColor: '#FF3B5C', flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  earned: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F5C331', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 4, marginLeft: 8 },
  earnedText: { color: '#0B1124', fontWeight: '800', fontSize: 12, marginLeft: 4 },
  giftComment: { backgroundColor: 'rgba(226,182,73,0.22)', borderWidth: 1, borderColor: 'rgba(226,182,73,0.6)' },
  tray: { backgroundColor: 'rgba(11,17,36,0.94)', borderRadius: 20, padding: 12, marginTop: 8, borderWidth: 1, borderColor: 'rgba(226,182,73,0.5)' },
  trayTitle: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  trayBalance: { color: '#F5C331', fontWeight: '700', fontSize: 12 },
  giftItem: { width: 76, alignItems: 'center', paddingVertical: 8, borderRadius: 16, marginRight: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  giftItemOn: { borderColor: '#F5C331', backgroundColor: 'rgba(226,182,73,0.18)' },
  giftName: { color: '#FFFFFF', fontSize: 11, fontWeight: '700', marginTop: 2 },
  giftValue: { color: '#F5C331', fontSize: 11, fontWeight: '800' },
  qty: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)', marginRight: 6 },
  qtyOn: { backgroundColor: '#F5C331', borderColor: '#F5C331' },
  giftSend: { backgroundColor: '#F5C331', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10 },
  giftSendText: { color: '#0B1124', fontWeight: '800', fontSize: 13 },
  trayNote: { color: 'rgba(255,255,255,0.6)', fontSize: 10, marginTop: 8, lineHeight: 14 },
  burst: { position: 'absolute', alignSelf: 'center', top: '30%', alignItems: 'center' },
  burstText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15, backgroundColor: 'rgba(11,17,36,0.7)', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 14, overflow: 'hidden', marginTop: 4 },
  liveBottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 14 },
  comment: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(3,5,10,0.55)',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginBottom: 5,
    maxWidth: '85%',
  },
  liveInput: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(3,5,10,0.6)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 16,
    color: '#fff',
  },
  curtirC: { flexDirection: 'row', alignItems: 'center', marginLeft: 8, paddingHorizontal: 4 },
  heart: { width: 48, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: 8, borderRadius: 22 },
  endLive: { minHeight: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: '#FF3B5C', alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
});
