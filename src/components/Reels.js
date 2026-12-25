// Reels do Realyz (estilo Instagram): vídeo vertical em tela cheia, arrasta para cima para o próximo.
// Toque pausa, toque duplo curte. Do lado: curtir, comentar, repostar, enviar (para amigos), salvar, mais e som.
// Embaixo: foto com anel dourado, nome verificado e Seguir.
// Embaixo: loja verificada, título e o produto com o botão Comprar (Shop) ou Pedir (Food).
// Assistiu até o fim, ganha pontos Realyz (uma vez por Reel).
import { addOrChoose, openProduct } from './ProductSheet';
import { KeyboardLift } from '../keyboard';
import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View, StyleSheet, TouchableOpacity, FlatList, Modal, Animated, Alert, Share, Image, Platform, Pressable, AppState,
} from 'react-native';
import { Text, TextInput } from '../responsive';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import StoryFrame, { storyDesk } from './StoryFrame';
import { useStore, storeOf, priceText } from '../store';
import { listings } from '../homeData';
import { colors, brl } from '../theme';
import { Photo, ProductThumb } from './ui';
import { CLIP_POINTS, shortNum } from '../adsData';
import { useOpenPerson } from '../openPerson';
import { memberById, memberByName } from '../people';
import EnviarSheet from './EnviarSheet';
import { SalvarEmColecao } from './Colecoes';
import TurbinarSheet from './Turbinar';
import { isServerUserId } from '../openPerson';
import { api } from '../api';
import { eventoAnuncio } from '../serverReels';
import Brilho from './Brilho';

// expo-video só existe no APK novo: sem ele, os Reels mostram a capa (não fecham o app).
let EV = null;
try {
  EV = require('expo-video');
} catch (e) {}

const WATCH_MS = 6000; // tempo assistido para ganhar os pontos

// Comentários de exemplo (o servidor guarda os de verdade).
const SEED_COMMENTS = [
  { who: 'Ana', text: 'Chegou rapidinho, recomendo! 😍' },
  { who: 'Diego', text: 'Tem em outra cor?' },
  { who: 'Carla', text: 'Comprei semana passada, muito bom.' },
];

function Heart({ show }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!show) return;
    a.setValue(0);
    Animated.sequence([
      Animated.spring(a, { toValue: 1, useNativeDriver: true, friction: 4 }),
      Animated.timing(a, { toValue: 0, duration: 350, delay: 250, useNativeDriver: true }),
    ]).start();
  }, [show]);
  return (
    <Animated.View pointerEvents="none" style={[styles.bigHeart, { opacity: a, transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.15] }) }] }]}>
      <Ionicons name="heart" size={110} color="#fff" />
    </Animated.View>
  );
}

function Video({ reel, active, muted, paused, onProgress }) {
  const player = EV.useVideoPlayer(reel.video, (p) => {
    p.loop = true;
    p.muted = muted;
    p.timeUpdateEventInterval = 0.2;
  });
  useEffect(() => {
    player.muted = muted;
  }, [muted]);
  useEffect(() => {
    if (active && !paused) player.play();
    else player.pause();
  }, [active, paused]);
  useEffect(() => {
    if (!active) {
      try {
        player.currentTime = 0;
      } catch (e) {}
    }
  }, [active]);
  useEffect(() => {
    const sub = player.addListener('timeUpdate', (e) => {
      const d = player.duration || 0;
      if (d > 0 && e && typeof e.currentTime === 'number') onProgress(e.currentTime / d);
    });
    return () => sub.remove();
  }, [player]);
  return <EV.VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} allowsFullscreen={false} allowsPictureInPicture={false} />;
}

function ReelItem({ reel, active, height, muted, onMute, onClose }) {
  const { state, dispatch } = useStore();
  const insets = useSafeAreaInsets();
  const [paused, setPaused] = useState(false);
  const [liked, setLiked] = useState(false);
  const [burst, setBurst] = useState(0);
  const [earned, setEarned] = useState(false);
  const [comments, setComments] = useState(null); // null = fechado
  const [list, setList] = useState(SEED_COMMENTS);
  const [draft, setDraft] = useState('');
  const [enviar, setEnviar] = useState(false);
  const [seguindo, setSeguindo] = useState(false);
  const [turbinando, setTurbinando] = useState(false);
  const prog = useRef(new Animated.Value(0)).current;
  const lastTap = useRef(0);
  const tapTimer = useRef(null);
  const s = storeOf(state, reel.storeId) || {};
  const cta = reel.cta || null;
  const p = state.products.find((x) => x.id === (reel.productId || (cta && cta.tipo === 'comprar' && cta.produtoId)));
  // Botão escolhido por quem publicou: "Compre agora" (produto), "Ver loja" ou "Ver página".
  // Anúncio (turbinado): conta a visualização quando aparece na tela.
  useEffect(() => {
    if (active && reel.turbinadoId) eventoAnuncio(reel.turbinadoId, 'view');
  }, [active, reel.turbinadoId]);
  const abrirCta = () => {
    if (!cta) return;
    if (reel.turbinadoId) eventoAnuncio(reel.turbinadoId, 'clique');
    onClose && onClose();
    // Reel de artista: "Comprar a música" vai para o carrinho (a compra é confirmada lá).
    if (cta.tipo === 'musica') {
      if (state.user && state.user.verified === false) return dispatch({ type: 'BIO_GATE' });
      dispatch({ type: 'ADD_MUSIC_CART', track: { id: 'srv_' + cta.trackId, price: cta.preco, title: cta.nome, artist: cta.artista || reel.user } });
      return dispatch({ type: 'OPEN_CART' });
    }
    if (cta.tipo === 'pagina') {
      if (cta.srv) return require('../serverPaginas').abrirPagina(cta.paginaId);
      return dispatch({ type: 'OPEN_USER_PAGE', id: cta.paginaId });
    }
    if (cta.lojaId) dispatch({ type: 'OPEN_COMPANY', id: cta.lojaId, product: cta.produtoId || null });
  };
  const food = reel.kind === 'food';
  // Reel de Serviços (prestador) ou de Negócios (anúncio): quem aparece e para onde o toque leva.
  const prov = reel.providerId ? state.providers.find((x) => x.id === reel.providerId) : null;
  const ad = reel.listingId ? listings.find((l) => l.id === reel.listingId) : null;
  const owner = reel.user || (prov && prov.name) || (ad && ad.who) || s.name;
  const openPerson = useOpenPerson();
  // Reel de pessoa: foto e nome abrem a prévia do perfil (ou o perfil, se for amigo) por cima do Reel.
  const userM = reel.user ? (reel.userId && memberById(reel.userId)) || memberByName(reel.user) : null;
  const openUser = () => {
    setPaused(true);
    openPerson({ id: reel.userId, name: reel.user }, { onLeave: onClose });
  };
  const openOwner = () => {
    if (reel.user) return openUser();
    onClose && onClose();
    if (prov) return dispatch({ type: 'OPEN_PROVIDER', id: prov.id });
    if (ad) return dispatch({ type: 'NAV_REQUEST', go: { tab: 'bens', kind: ad.kind } });
    dispatch({ type: 'OPEN_COMPANY', id: reel.storeId });
  };
  // Botão do reel: prestador abre o chamado; anúncio manda o "tenho interesse" direto e o pedido
  // fica em Pedidos › Aguardando até o anunciante responder.
  const callOwner = () => {
    if (prov) return openOwner();
    if (!ad) return;
    const semBio = state.user && state.user.verified === false;
    const already = (state.negRequests || {})[ad.id];
    dispatch({ type: 'NEG_REQUEST', listingId: ad.id });
    if (semBio) return;
    Alert.alert(already ? 'Pedido já enviado' : 'Pedido enviado ✅', `${ad.who} recebeu seu interesse. Acompanhe a resposta em Pedidos, na aba Aguardando.`, [
      { text: 'Continuar vendo' },
      { text: 'Ver em Pedidos', onPress: () => { onClose && onClose(); dispatch({ type: 'NAV_REQUEST', go: { tab: 'pedidos', seg: 'aguardando' } }); } },
    ]);
  };

  // Saiu da tela: volta a tocar do começo quando voltar.
  useEffect(() => {
    if (!active) {
      setPaused(false);
      prog.setValue(0);
      return;
    }
    if (reel.user) return; // Reel de usuário não é anúncio: não conta visualização paga nem dá pontos
    dispatch({ type: 'AD_EVENT', id: reel.id, ev: 'views' });
    if (state.adRewards[reel.id]) return;
    const t = setTimeout(() => {
      dispatch({ type: 'AD_EVENT', id: reel.id, ev: 'watched' });
      dispatch({ type: 'AD_REWARD', id: reel.id, points: CLIP_POINTS, desc: reel.title });
      setEarned(true);
      setTimeout(() => setEarned(false), 2500);
    }, WATCH_MS);
    return () => clearTimeout(t);
  }, [active]);

  const like = () => {
    if (!liked && !reel.user) dispatch({ type: 'AD_EVENT', id: reel.id, ev: 'taps' });
    setLiked(!liked);
  };
  // Toque: pausa/continua. Toque duplo: curte (com o coração grande no meio).
  const onTap = () => {
    const now = Date.now();
    if (now - lastTap.current < 280) {
      clearTimeout(tapTimer.current);
      lastTap.current = 0;
      if (!liked) like();
      setBurst((n) => n + 1);
      return;
    }
    lastTap.current = now;
    tapTimer.current = setTimeout(() => setPaused((v) => !v), 280);
  };
  const add = () => {
    if (!p) return;
    dispatch({ type: 'AD_EVENT', id: reel.id, ev: 'taps' });
    if (!addOrChoose(dispatch, p)) return onClose && onClose();
    Alert.alert(food ? 'Pedido no carrinho 🍽️' : 'No carrinho 🛍️', `${p.name} · ${brl(p.price)}`, [
      { text: 'Continuar vendo' },
      { text: 'Ver carrinho', onPress: () => { onClose && onClose(); dispatch({ type: 'OPEN_CART' }); } },
    ]);
  };
  // Salvar, repostar e seguir (como no Instagram, com as cores do Realyz).
  const salvo = !!(state.savedReels || {})[reel.id];
  const repostado = !!(state.repostedReels || {})[reel.id];
  const dadosSalvo = { id: reel.id, title: reel.title, user: owner, poster: typeof reel.poster === 'string' ? reel.poster : null, video: typeof reel.video === 'string' ? reel.video : null };
  const salvar = () => dispatch({ type: 'SAVE_REEL', reel: dadosSalvo });
  // Toque no marcador: já salva e abre a escolha da coleção (como no Instagram).
  const [colecao, setColecao] = useState(false);
  const repostar = () => {
    if (repostado) return Alert.alert('Repost', 'Você já repostou este Reel no seu perfil.');
    dispatch({ type: 'REPOST_REEL', reel, author: (state.user && state.user.name) || 'Você' });
    Alert.alert('Repostado 🔁', 'Este Reel foi para o seu perfil e para o Início.');
  };
  const pessoaId = reel.userId || null;
  const jaSegue = reel.user ? seguindo || (pessoaId && ['amigo', 'enviado'].includes((state.friends || {})[pessoaId])) : !!(state.following || {})[reel.storeId];
  const seguir = () => {
    if (reel.user) {
      setSeguindo(true);
      if (isServerUserId(pessoaId)) return api('POST', `/friends/${pessoaId}`).catch(() => setSeguindo(false));
      return;
    }
    if (reel.storeId) dispatch({ type: 'FOLLOW', id: reel.storeId });
  };
  // Reel meu: posso turbinar (impulsionar) para ganhar seguidores ou cliques no produto.
  const meuReel = reel.kind === 'user-me' || (!!reel.user && reel.user === (state.user && state.user.name));
  const mais = () =>
    Alert.alert('Reel', reel.title, [
      ...(meuReel ? [{ text: '🚀 Turbinar', onPress: () => { setPaused(true); setTurbinando(true); } }] : []),
      { text: salvo ? 'Tirar dos salvos' : 'Salvar', onPress: salvar },
      { text: muted ? 'Ligar o som' : 'Tirar o som', onPress: onMute },
      { text: 'Não tenho interesse', onPress: () => Alert.alert('Entendido', 'Vamos mostrar menos Reels assim para você.') },
      { text: 'Denunciar', style: 'destructive', onPress: () => Alert.alert('Denúncia enviada', 'Obrigado. A equipe do Realyz vai analisar este Reel.') },
      { text: 'Fechar', style: 'cancel' },
    ]);
  const n = (base, extra) => shortNum((base || 0) + (extra ? 1 : 0));

  const send = () => {
    const t = draft.trim();
    if (!t) return;
    setList((l) => [...l, { who: (state.user && state.user.name && state.user.name.split(' ')[0]) || 'Você', text: t }]);
    setDraft('');
  };

  return (
    <View style={{ height, backgroundColor: '#000' }}>
      {EV && reel.video ? (
        <Video reel={reel} active={active} muted={muted} paused={paused} onProgress={(v) => prog.setValue(v)} />
      ) : (
        reel.poster ? <Image source={reel.poster} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null
      )}
      <View pointerEvents="none" style={styles.shadeTop} />
      <View pointerEvents="none" style={styles.shadeBottom} />
      <Pressable style={StyleSheet.absoluteFill} onPress={onTap} accessibilityLabel={paused ? 'Continuar o vídeo' : 'Pausar o vídeo'} />
      {paused ? (
        <View pointerEvents="none" style={styles.pauseIcon}>
          <Ionicons name="play" size={54} color="rgba(255,255,255,0.9)" />
        </View>
      ) : null}
      <Heart show={burst} />

      {earned ? (
        <View style={[styles.earned, { top: insets.top + 56 }]}>
          <Ionicons name="star" size={15} color="#0B1124" />
          <Text style={styles.earnedText}>+{CLIP_POINTS} pontos Realyz por assistir!</Text>
        </View>
      ) : null}

      {/* Lado direito (como no Instagram): curtir, comentar, repostar, enviar, salvar, mais e o som. */}
      <View style={[styles.side, { bottom: 120 + (p || prov || ad ? 60 : 0) }]}>
        <TouchableOpacity style={styles.sideBtn} onPress={like} accessibilityLabel="Curtir">
          <Ionicons name={liked ? 'heart' : 'heart-outline'} size={31} color={liked ? '#FF3B5C' : '#fff'} />
          <Text numberOfLines={1} style={styles.sideText}>{n(reel.likes, liked)}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.sideBtn} onPress={() => setComments(true)} accessibilityLabel="Comentários">
          <Ionicons name="chatbubble-outline" size={28} color="#fff" />
          <Text numberOfLines={1} style={styles.sideText}>{shortNum((reel.comments || 0) + list.length)}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.sideBtn} onPress={repostar} accessibilityLabel="Repostar">
          <Ionicons name="repeat" size={29} color={repostado ? '#F5C331' : '#fff'} />
          <Text numberOfLines={1} style={styles.sideText}>{n(reel.reposts, repostado)}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.sideBtn} onPress={() => (setPaused(true), setEnviar(true))} accessibilityLabel="Enviar para amigos">
          <Ionicons name="paper-plane-outline" size={27} color="#fff" />
          <Text numberOfLines={1} style={styles.sideText}>{shortNum(reel.shares || 0)}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.sideBtn} onPress={() => (setPaused(true), setColecao(true))} accessibilityLabel={salvo ? 'Salvo. Toque para mudar a coleção ou tirar dos salvos' : 'Salvar e escolher a coleção'}>
          <Ionicons name={salvo ? 'bookmark' : 'bookmark-outline'} size={27} color={salvo ? '#F5C331' : '#fff'} />
          <Text numberOfLines={1} style={styles.sideText}>{n(reel.saves, salvo)}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.sideBtn} onPress={mais} accessibilityLabel="Mais opções">
          <Ionicons name="ellipsis-vertical" size={22} color="#fff" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.som} onPress={onMute} accessibilityLabel={muted ? 'Ligar o som' : 'Tirar o som'}>
          {reel.poster ? <Image source={reel.poster} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
          <Ionicons name={muted ? 'volume-mute' : 'musical-notes'} size={15} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Embaixo: loja, título e produto. Fica acima da barra de botões do Android (não fica por baixo dela). */}
      <View style={[styles.bottom, { bottom: insets.bottom + 22 }]}>
        {/* Quem postou: foto com o anel dourado, nome, selo de verificado e Seguir. */}
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TouchableOpacity style={styles.ring} onPress={reel.user ? openUser : openOwner} accessibilityLabel={`Abrir ${owner}`}>
            {reel.user ? (
              userM && userM.photo ? <Photo uri={userM.photo} style={styles.ringImg} fallback="🙂" /> : <View style={[styles.ringImg, { backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }]}><Text style={{ fontWeight: '800', color: colors.primaryDark }}>{String(reel.user).charAt(0).toUpperCase()}</Text></View>
            ) : (
              <View style={[styles.ringImg, { backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }]}><Text style={{ fontSize: 18 }}>{prov ? '🛠️' : ad ? '🏷️' : s.logo || '🏪'}</Text></View>
            )}
          </TouchableOpacity>
          <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 1 }} onPress={reel.user ? openUser : openOwner}>
            <Text numberOfLines={1} style={styles.store}>{owner}</Text>
            <Ionicons name="shield-checkmark" size={14} color="#F5C331" style={{ marginLeft: 5 }} />
          </TouchableOpacity>
          {(reel.user || reel.storeId) && reel.kind !== 'user-me' && reel.user !== (state.user && state.user.name) ? (
            <TouchableOpacity style={[styles.seguir, jaSegue && { borderColor: 'rgba(255,255,255,0.4)' }]} onPress={jaSegue ? undefined : seguir} accessibilityLabel={jaSegue ? 'Seguindo' : `Seguir ${owner}`}>
              <Text style={styles.seguirText}>{jaSegue ? 'Seguindo' : 'Seguir'}</Text>
            </TouchableOpacity>
          ) : null}
        </View>
        <Text style={styles.sponsor}>{reel.user ? 'Pessoa verificada por biometria' : prov ? 'Patrocinado · prestador verificado' : ad ? 'Patrocinado · anunciante verificado' : 'Patrocinado · CNPJ verificado'}</Text>
        {reel.ia ? <Text style={{ color: '#C9C2FF', fontWeight: '800', fontSize: 12, marginTop: 2 }}>✦ Feito com IA</Text> : null}
        <Text style={styles.title} numberOfLines={2}>{reel.title}</Text>
        {p ? (
          <View style={styles.prodBox}>
            <ProductThumb product={p} size={42} />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text numberOfLines={1} style={{ color: colors.text, fontWeight: '700' }}>{p.name}</Text>
              <Text style={{ color: colors.primaryDark, fontWeight: '800', marginTop: 2 }}>{brl(p.price)}</Text>
            </View>
            <TouchableOpacity style={styles.buy} onPress={add} accessibilityLabel={`${food ? 'Pedir' : 'Comprar'} ${p.name}`}>
              <Ionicons name={food ? 'restaurant' : 'cart'} size={15} color="#1A1200" />
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: '#1A1200', fontWeight: '800', marginLeft: 5, fontSize: 13 }}>{food ? 'Pedir' : cta && cta.tipo === 'comprar' ? 'Compre agora' : 'Comprar'}</Text>
            </TouchableOpacity>
          </View>
        ) : null}
        {cta && !p && !prov && !ad ? (
          <View style={styles.prodBox}>
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={{ color: colors.text, fontWeight: '700' }}>{cta.nome || (cta.tipo === 'pagina' ? 'Página' : 'Loja')}</Text>
              {(cta.tipo === 'comprar' || cta.tipo === 'musica') && cta.preco != null ? <Text style={{ color: colors.primaryDark, fontWeight: '800', marginTop: 2 }}>{brl(cta.preco)}</Text> : null}
              {cta.tipo === 'musica' ? (
                <Text onPress={() => (onClose && onClose(), require('../music').openArtist(cta.artista || reel.user, cta.artistaId))} style={{ color: colors.primaryDark || colors.text, fontWeight: '700', fontSize: 12, marginTop: 2 }}>Ver o artista ›</Text>
              ) : null}
            </View>
            <TouchableOpacity style={styles.buy} onPress={abrirCta} accessibilityLabel={cta.tipo === 'pagina' ? 'Ver página' : cta.tipo === 'loja' ? 'Ver loja' : cta.tipo === 'musica' ? 'Comprar a música' : 'Compre agora'}>
              <Ionicons name={cta.tipo === 'pagina' ? 'albums' : cta.tipo === 'loja' ? 'storefront' : cta.tipo === 'musica' ? 'musical-notes' : 'cart'} size={15} color="#1A1200" />
              <Text numberOfLines={1} style={{ color: '#1A1200', fontWeight: '800', marginLeft: 5, fontSize: 13 }}>{cta.tipo === 'pagina' ? 'Ver página' : cta.tipo === 'loja' ? 'Ver loja' : cta.tipo === 'musica' ? 'Comprar a música' : 'Compre agora'}</Text>
            </TouchableOpacity>
          </View>
        ) : null}
        {prov || ad ? (
          // Serviço/anúncio: o botão fica embaixo do nome e do preço (lado a lado, um cobria o outro).
          <View style={[styles.prodBox, styles.prodBoxCol]}>
            <View>
              <Text numberOfLines={1} style={{ color: colors.text, fontWeight: '700' }}>{prov ? (prov.functions || [])[0] || 'Prestador de serviço' : ad.title}</Text>
              <Text numberOfLines={1} style={{ color: colors.primaryDark, fontWeight: '800', marginTop: 2 }}>{prov ? priceText(prov) : ad.price}</Text>
            </View>
            <TouchableOpacity style={[styles.buy, styles.buyFull]} onPress={callOwner} accessibilityLabel={prov ? `Chamar ${prov.name} pelo Realyz` : `Tenho interesse no anúncio de ${ad.who}`}>
              <Ionicons name={prov ? 'call' : 'pricetag'} size={15} color="#1A1200" />
              <Text numberOfLines={1} style={{ color: '#1A1200', fontWeight: '800', marginLeft: 5, fontSize: 13 }}>{prov ? 'Chamar pelo Realyz' : (state.negRequests || {})[ad.id] ? 'Aguardando' : 'Tenho interesse'}</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      {/* Barrinha de progresso do vídeo */}
      <View style={[styles.progBg, { bottom: insets.bottom }]}>
        <Animated.View style={[styles.progFill, { width: prog.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'], extrapolate: 'clamp' }) }]} />
      </View>

      <TurbinarSheet visible={turbinando} onClose={() => (setTurbinando(false), setPaused(false))} alvo={reel.id} alvoTipo="reel" titulo={reel.title} temProduto={!!reel.productId} />
      {colecao ? <SalvarEmColecao alvo={{ kind: 'reel', id: reel.id, data: dadosSalvo }} onClose={() => (setColecao(false), setPaused(false))} /> : null}
      <EnviarSheet visible={enviar} onClose={() => (setEnviar(false), setPaused(false))} titulo={reel.title} texto={`🎬 Reel de ${owner}: ${reel.title}`} />

      <Modal visible={!!comments} transparent animationType="slide" onRequestClose={() => setComments(null)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' }} onPress={() => setComments(null)} />
        <KeyboardLift behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.sheet}>
          <View style={styles.grab} />
          <Text style={styles.sheetTitle}>Comentários</Text>
          {list.map((c, i) => (
            <View key={i} style={styles.comment}>
              <View style={styles.cAvatar}><Text style={{ fontWeight: '800', color: colors.primaryDark }}>{c.who[0]}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', color: colors.text, fontSize: 13 }}>{c.who}</Text>
                <Text style={{ color: colors.text, marginTop: 1 }}>{c.text}</Text>
              </View>
            </View>
          ))}
          <View style={[styles.inputRow, { marginBottom: insets.bottom + 8 }]}>
            <TextInput value={draft} onChangeText={setDraft} placeholder="Escreva um comentário…" placeholderTextColor={colors.muted} style={styles.input} onSubmitEditing={send} returnKeyType="send" />
            <TouchableOpacity onPress={send} style={styles.sendBtn} accessibilityLabel="Publicar comentário"><Brilho radius={18} />
              <Ionicons name="arrow-up" size={18} color="#1A1200" />
            </TouchableOpacity>
          </View>
        </KeyboardLift>
      </Modal>
    </View>
  );
}

// Lista vertical de Reels. `height` = altura de cada Reel (a tela inteira ou o espaço da aba).
export function ReelsFeed({ reels, start = 0, onClose, visible = true }) {
  const [h, setH] = useState(0);
  const [index, setIndex] = useState(start);
  const [muted, setMuted] = useState(false);
  const [appOn, setAppOn] = useState(true);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => setAppOn(s === 'active'));
    return () => sub.remove();
  }, []);
  const onViewable = useRef(({ viewableItems }) => {
    const v = viewableItems.find((x) => x.isViewable);
    if (v && typeof v.index === 'number') setIndex(v.index);
  }).current;
  const render = useCallback(
    ({ item, index: i }) => <ReelItem reel={item} active={visible && appOn && i === index} height={h} muted={muted} onMute={() => setMuted((m) => !m)} onClose={onClose} />,
    [h, index, muted, visible, appOn],
  );
  // Cada Reel ocupa exatamente a altura da tela. Se a altura mudar depois de abrir (barra de status,
  // barra de navegação), a lista é refeita e volta para o Reel certo, encaixado no topo.
  const list = useRef(null);
  const cur = useRef(start);
  cur.current = index;
  const onLayout = (e) => {
    const nh = Math.round(e.nativeEvent.layout.height);
    if (nh && nh !== h) setH(nh);
  };
  useEffect(() => {
    if (!h || !list.current) return;
    const t = setTimeout(() => list.current && list.current.scrollToOffset({ offset: cur.current * h, animated: false }), 0);
    return () => clearTimeout(t);
  }, [h]);
  return (
    <View style={{ flex: 1, backgroundColor: '#000' }} onLayout={onLayout}>
      {h ? (
        <FlatList
          key={h}
          ref={list}
          data={reels}
          keyExtractor={(r) => r.id}
          renderItem={render}
          pagingEnabled
          snapToInterval={h}
          snapToAlignment="start"
          disableIntervalMomentum
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          initialScrollIndex={Math.min(cur.current, reels.length - 1)}
          getItemLayout={(_, i) => ({ length: h, offset: h * i, index: i })}
          onViewableItemsChanged={onViewable}
          viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
          windowSize={3}
          initialNumToRender={1}
          maxToRenderPerBatch={2}
          removeClippedSubviews
        />
      ) : null}
    </View>
  );
}

// Reels em tela cheia (aberto pelos cards do Shop e do Food).
export function ReelsViewer({ reels, index, onClose }) {
  const insets = useSafeAreaInsets();
  const visible = index !== null && index !== undefined;
  return (
    // No computador: os Reels numa moldura em pé (9:16) no meio, como no celular; não esticados na tela.
    <Modal visible={visible} animationType="slide" transparent={storyDesk()} onRequestClose={onClose} statusBarTranslucent><StoryFrame><KeyboardLift style={{ flex: 1 }}>
      {visible ? <ReelsFeed reels={reels} start={index} onClose={onClose} /> : null}
      <TouchableOpacity onPress={onClose} style={[styles.close, { top: insets.top + 10 }]} accessibilityLabel="Fechar Reels">
        <Ionicons name="chevron-down" size={28} color="#fff" />
      </TouchableOpacity>
      <Text style={[styles.brandTop, { top: insets.top + 14 }]}>Reels</Text>
    </KeyboardLift></StoryFrame></Modal>
  );
}

const styles = StyleSheet.create({
  shadeTop: { position: 'absolute', top: 0, left: 0, right: 0, height: 120, backgroundColor: 'rgba(0,0,0,0.18)' },
  shadeBottom: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 260, backgroundColor: 'rgba(0,0,0,0.28)' },
  pauseIcon: { position: 'absolute', top: '45%', alignSelf: 'center', width: 90, height: 90, borderRadius: 45, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center' },
  bigHeart: { position: 'absolute', top: '38%', alignSelf: 'center' },
  side: { position: 'absolute', right: 10, alignItems: 'center' },
  avatar: { width: 46, height: 46, borderRadius: 23, overflow: 'hidden', backgroundColor: '#fff', borderWidth: 2, borderColor: '#F5C331', alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  sideBtn: { alignItems: 'center', marginBottom: 18 },
  sideText: { color: '#fff', fontSize: 12, fontWeight: '700', marginTop: 2, textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 3 },
  som: { width: 34, height: 34, borderRadius: 8, borderWidth: 2, borderColor: '#fff', overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: '#14120E' },
  ring: { width: 44, height: 44, borderRadius: 22, borderWidth: 2.5, borderColor: '#F5C331', padding: 2, marginRight: 8 },
  ringImg: { width: '100%', height: '100%', borderRadius: 999, overflow: 'hidden' },
  seguir: { marginLeft: 10, borderWidth: 1.5, borderColor: '#fff', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 4 },
  seguirText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  bottom: { position: 'absolute', left: 14, right: 70, bottom: 22 },
  store: { color: '#fff', fontWeight: '800', fontSize: 15 },
  sponsor: { color: 'rgba(255,255,255,0.8)', fontSize: 11, marginTop: 1 },
  title: { color: '#fff', fontSize: 14, marginTop: 6, fontWeight: '600' },
  prodBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 14, padding: 8, marginTop: 10 },
  prodBoxCol: { flexDirection: 'column', alignItems: 'stretch', padding: 10 },
  buyFull: { justifyContent: 'center', marginTop: 8 },
  buy: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8 },
  progBg: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, backgroundColor: 'rgba(255,255,255,0.25)' },
  progFill: { height: 3, backgroundColor: '#fff' },
  earned: { position: 'absolute', alignSelf: 'center', flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFD66B', borderRadius: 18, paddingHorizontal: 12, paddingVertical: 7 },
  earnedText: { color: '#0B1124', fontWeight: '800', marginLeft: 6, fontSize: 13 },
  close: { position: 'absolute', left: 12, padding: 4 },
  brandTop: { position: 'absolute', alignSelf: 'center', color: '#fff', fontWeight: '800', fontSize: 17 },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingHorizontal: 16, paddingTop: 8, maxHeight: '70%' },
  grab: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: '#ddd', marginBottom: 8 },
  sheetTitle: { textAlign: 'center', fontWeight: '800', color: colors.text, marginBottom: 10 },
  comment: { flexDirection: 'row', marginBottom: 12 },
  cAvatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#F6EBCB', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  inputRow: { flexDirection: 'row', alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#e5e5e5', paddingTop: 8 },
  input: { flex: 1, backgroundColor: '#F4F4F6', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8, color: colors.text },
  sendBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
});
