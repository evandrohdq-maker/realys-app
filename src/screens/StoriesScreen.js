import React, { startTransition, useEffect, useRef, useState } from 'react';
import EmojiBar from '../components/EmojiBar';
import { KeyboardLift } from '../keyboard';
import { PHOTO_RULE } from '../moderation';
import { View, StyleSheet, TouchableOpacity, ScrollView, Modal, Pressable, Image, Alert, Platform, useWindowDimensions, Switch } from 'react-native';
import { Text, TextInput } from '../responsive';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useStore, Guardada } from '../store';
import { colors, soft } from '../theme';
import { Photo, PostPhoto } from '../components/ui';
import { checkText } from '../lm/factCheck';
import { stories, contacts } from '../homeData';
import { useServerFeed, storyGroups, myServerStories } from '../serverSocial';
import { useServerFriends } from '../serverFriends';
import { openServerProfile } from '../components/ServerProfile';
import { api } from '../api';
import LinkCard from '../components/LinkCard';
import BolinhaGalaxia from '../components/BolinhaGalaxia';
import { medirAncora } from '../ancora';
import { conectado } from '../serverShop';
import { StoryViewer, StoryComposer } from './cliente/home/Stories';
import { CommunityHub, CommunityExtras, TopTabs, COMMUNITY_TOP, COMMUNITY_TOP_KEYS } from './cliente/home/HomeScreen';
import { useBack } from '../back';
import { TestimonialComposer } from '../components/SocialProfile';
import { useOpenPerson, resolvePerson } from '../openPerson';
import { realWidth, DESK_MIN, RAIL_MIN } from '../webFrame';
import { DestaqueOpcoes, DESTAQUE_VAZIO, aplicarDestaque } from '../components/Destacar';
import { editPhoto } from '../components/PhotoEditor';
import ConhecaRealyz from '../components/ConhecaRealyz';
import { publicarReel, aoPublicarReel } from '../serverReels';
import TurbinarSheet from '../components/Turbinar';
import { myProducts, storeOf } from '../store';
import { MY_COMPANY_ID } from '../data';
import { myPages } from '../userPages';
import { minhasPaginas } from '../serverPaginas';
import { isVerified } from '../components/BioGate';
import ReelMidia from '../components/ReelCriar';
import AnelRegistro from '../components/AnelRegistro';
import Brilho from '../components/Brilho';

// Página Community (botão "Community" na barra de baixo): stories e comunidade.
// Em cima, a faixa de bolinhas como no Instagram; embaixo, a Comunidade: feed único de posts e
// depoimentos (curtir, comentar, compartilhar), mensagens, contatos e live.
export default function StoriesScreen({ navigate, explore, onTop }) {
  const { state, dispatch } = useStore();
  const openPerson = useOpenPerson();
  const [view, setView] = useState(null); // { groups, start, mine }
  const [composing, setComposing] = useState(false);
  const [adding, setAdding] = useState(false); // menu do +
  const [anchor, setAnchor] = useState(null); // onde fica o "+" na tela (o menu abre logo abaixo dele)
  const [fotoAberta, setFotoAberta] = useState(false); // ver a própria foto do perfil
  const plusRef = useRef(null);
  // O menu de publicar abre flutuando colado ao "+": no computador, do lado direito dele.
  const abrirMais = () =>
    medirAncora(plusRef, (anc) => {
      setAnchor(anc);
      setAdding(true);
    }, Platform.OS === 'web' ? { side: 'right' } : {});
  const [posting, setPosting] = useState(false);
  const [writingDep, setWritingDep] = useState(false);
  const [reeling, setReeling] = useState(false); // publicar um Reel (vídeo curto)
  // Barra do topo: Notícias, Eventos, Stream (rádios e TV online) e Lives.
  const [top, setTop] = useState('comunidade');
  const [kick, setKick] = useState(0);
  useBack(top !== 'comunidade', () => setTop('comunidade'));
  // Pedido de navegação novo (Início no rodapé, logo, Lotus, busca...): troca a sub-aba já neste
  // desenho, e não depois (com o efeito, a página antiga, ex.: o Play, aparecia antes do Início).
  const [exploreVisto, setExploreVisto] = useState(explore);
  if (explore !== exploreVisto) {
    setExploreVisto(explore);
    if (explore && explore.tab === 'stories') {
      const novo = explore.top && COMMUNITY_TOP_KEYS.includes(explore.top) ? explore.top : 'comunidade';
      if (novo !== top) setTop(novo);
    }
  }
  // Veio do "Seu story" do menu lateral (computador): ver/criar o story ou abrir o "+".
  useEffect(() => {
    if (!explore || explore.tab !== 'stories' || !explore.story) return;
    if (explore.story === 'add') { setAnchor(explore.anchor || null); setAdding(true); }
    if (explore.story === 'mine') openMine();
  }, [explore]);
  // Avisa o app qual sub-aba está aberta (para o arrastar para os lados saber onde está).
  useEffect(() => {
    if (onTop) onTop(top);
  }, [top]);
  useEffect(() => () => onTop && onTop('comunidade'), []);
  const userName = state.user ? state.user.name : 'Você';
  const seen = state.storySeen;
  // Conta real: stories dos amigos (servidor) antes dos de exemplo; os meus vêm do servidor também
  // (continuam aparecendo depois de fechar o app ou em outro aparelho, por 24 h).
  const srv = useServerFeed(conectado(state));
  const amizades = useServerFriends(conectado(state));
  const myId = state.user && state.user.serverId;
  const myItems = conectado(state) ? myServerStories(srv.stories, myId, state.myStories) : state.myStories;
  const mine = { id: 'mine', mine: true, name: userName, avatar: (state.myProfile && state.myProfile.photo) || null, items: myItems };
  // Foto do botão de postagem: a do perfil; sem ela, a imagem do último story publicado.
  const lastStory = myItems.length ? myItems[myItems.length - 1] : null;
  const myPhoto = (state.myProfile && state.myProfile.photo) || (lastStory && lastStory.image) || null;

  // Amigo com post novo na Community (que ainda não passou na sua tela): borda roxa por fora da dourada.
  const postSeen = state.postSeen || {};
  const newPostBy = {};
  (state.communityPosts || []).forEach((p) => {
    if (!p || p.mine || p.author === userName || postSeen[p.id]) return;
    newPostBy[p.author] = true;
  });
  // Faixa de stories: cabem 3 por vez na tela (o seu primeiro, em destaque); arrastando para o lado aparecem os outros.
  const { width: telaW } = useWindowDimensions();
  // No computador cabem 5 por vez, e os atalhos (News, Eventos, Stream, Lives) vão para a coluna da direita.
  const wideWeb = Platform.OS === 'web' && realWidth() >= DESK_MIN;
  const railWeb = Platform.OS === 'web' && realWidth() >= RAIL_MIN;
  const railFree = wideWeb; // computador: o seu story está no menu lateral
  const itemW = Math.floor((telaW - 24) / (wideWeb ? 5 : 3));
  const av = Math.min(Math.round(itemW * 0.66), 96);
  const avMeu = Math.min(Math.round(itemW * 0.74), 106);
  // Preferências de conteúdo: Registros só dos amigos (enquanto a lista de amigos não chega, mostra todos).
  const soAmigos = conectado(state) && amizades.loaded && state.prefsFeed && state.prefsFeed.registrosSoAmigos;
  const grupos = storyGroups(srv.stories, myId).filter((g) => !soAmigos || amizades.friends.some((u) => u.id === g.authorId));
  const todos = [...grupos, ...(conectado(state) ? [] : stories)];
  const fresh = todos.filter((g) => !seen[g.id]);
  const old = todos.filter((g) => seen[g.id]);
  const open = (g) => setView({ groups: todos, start: todos.indexOf(g), mine: false });
  const openMine = () => (mine.items.length ? setView({ groups: [mine], start: 0, mine: true }) : setComposing(true));

  // Resposta ao story vira mensagem em Comunidade › Mensagens.
  const reply = (g, text) => {
    // Story de conta real: a resposta vai como mensagem de verdade para a pessoa.
    if (g.server) {
      api('POST', '/messages', { toId: g.authorId, text: `Respondeu ao seu registro: ${text}` }).catch((e) => Alert.alert('Resposta não enviada', e.message));
      return;
    }
    const contact = contacts.find((c) => c.id === g.contactId) || {
      id: g.contactId,
      name: g.name,
      status: g.business ? 'empresa verificada' : 'pessoa verificada',
      photo: g.avatar,
    };
    const d = new Date();
    const time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    const msg = { from: 'me', text: `Respondeu ao seu registro: ${text}`, time };
    dispatch({
      type: 'UPDATE_CONVS',
      fn: (cs) =>
        cs.find((c) => c.contactId === contact.id)
          ? cs.map((c) => (c.contactId === contact.id ? { ...c, messages: [...c.messages, msg] } : c))
          : [{ id: 'm' + Date.now(), contactId: contact.id, unread: 0, messages: [msg], extra: contact }, ...cs],
    });
  };

  // O toque marca o botão na hora; a troca de tela vem logo em seguida, sem prender o toque.
  const [marcada, setMarcada] = useState(top);
  useEffect(() => setMarcada(top), [top]);
  const trocarTopo = (k) => {
    const item = COMMUNITY_TOP.find((t) => t.key === k);
    if (item && item.go) {
      // Viagens: área própria (outra aba). A Community por trás volta para o feed: assim o Início
      // (rodapé, logo ou o voltar do celular) não reabre o Play, Notícias ou Eventos que estava aberto.
      setMarcada('comunidade');
      setTop('comunidade');
      return navigate && navigate(item.go);
    }
    if (k === top) return setKick((n) => n + 1);
    setMarcada(k);
    startTransition(() => setTop(k));
  };
  const menuBar = railWeb ? null : <TopTabs items={COMMUNITY_TOP.filter((t) => t.key !== 'comunidade' && !t.hidden)} value={marcada} onChange={trocarTopo} />;

  const cta = (g) => {
    setView(null);
    if (g.ctaTo && navigate) navigate({ tab: 'home', ...g.ctaTo });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* No feed, as bolinhas dos stories vêm primeiro e o menu (News, Eventos, Stream, Lives) logo abaixo.
          Nas outras sub-abas, o menu fica no topo. */}
      {top === 'comunidade' ? null : menuBar}
      {/* Tocar de novo no mesmo botão volta ao topo da página (a tela é remontada no início). */}
      <CommunityExtras key={kick} top={top} explore={explore} navigate={navigate} />
      {/* O feed fica sempre montado: ir para o Play (ou Notícias, Eventos…) e voltar é na hora. */}
      <Guardada ativa={top === 'comunidade'}>
      <CommunityHub
        explore={explore}
        top={
          <View>
        {/* Faixa de bolinhas (no alto da Community) */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginHorizontal: -16 }}
          contentContainerStyle={styles.strip}
          snapToInterval={itemW}
          decelerationRate="fast"
        >
          {/* Primeiro da faixa, em destaque: o seu story (anel dourado mais grosso e um pouco maior).
              Tocar na foto vê o seu story (ou cria, se ainda não tem); o "+" abre publicação, Reel, story ou depoimento. */}
          {/* No computador o "Seu story" fica só no topo do menu lateral. */}
          {railFree ? null : (
          <View style={[styles.item, { width: itemW }]}>
            {/* Tocar na sua foto: abre a foto do perfil (e, de lá, o seu story, se tiver). */}
            <TouchableOpacity onPress={() => setFotoAberta(true)} activeOpacity={0.85} accessibilityLabel="Ver a sua foto do perfil">
              <View style={[styles.outer, { width: avMeu + 18, height: avMeu + 18, borderRadius: (avMeu + 18) / 2, borderColor: colors.gold, borderWidth: 2 }]}>
                <AnelRegistro size={avMeu + 8} novo={!!(myItems && myItems.length)} grosso={3}>
                  {myPhoto ? (
                    <Photo uri={myPhoto} style={{ width: avMeu, height: avMeu, borderRadius: avMeu / 2 }} fallback="🙂" />
                  ) : (
                    <BolinhaGalaxia size={avMeu} letra={userName} fontSize={22} />
                  )}
                </AnelRegistro>
              </View>
            </TouchableOpacity>
            <TouchableOpacity ref={plusRef} collapsable={false} onPress={abrirMais} style={[styles.mePlus, { width: 28, height: 28, borderRadius: 14, right: Math.max(4, (itemW - avMeu - 18) / 2 - 2), bottom: 22 }]} accessibilityLabel="Adicionar conteúdo">
              <Ionicons name="add" size={18} color="#fff" />
            </TouchableOpacity>
            <Text numberOfLines={1} style={[styles.name, { color: colors.primaryDark, fontWeight: '800', maxWidth: itemW - 8 }]}>Registros</Text>
          </View>
          )}
          {[...fresh, ...old].map((g) => {
            const isSeen = !!seen[g.id];
            return (
              <TouchableOpacity key={g.id} style={[styles.item, { width: itemW }]} onPress={() => open(g)} activeOpacity={0.85} accessibilityLabel={`Registro de ${g.name}`}>
                <View style={[styles.outer, { width: av + 16, height: av + 16, borderRadius: (av + 16) / 2 }, !g.sponsored && newPostBy[g.name] && styles.outerNew]}>
                  {/* Registro novo: anel colorido girando; já visto: anel cinza parado. */}
                  <AnelRegistro size={av + 8} novo={!isSeen} patrocinado={!!g.sponsored}>
                    <Photo uri={g.avatar} style={{ width: av, height: av, borderRadius: av / 2 }} fallback="🙂" />
                  </AnelRegistro>
                </View>
                <Text numberOfLines={1} style={[styles.name, { maxWidth: itemW - 8 }, isSeen && { color: colors.muted }]}>
                  {g.name.split(' ')[0]}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
        {menuBar ? <View style={{ marginHorizontal: -16 }}>{menuBar}</View> : null}
        {/* Primeiras vezes no app: vídeo de apresentação, o que é o Realyz em slides e a construção do app. */}
        <ConhecaRealyz />
          </View>
        }
      />
      </Guardada>

      <StoryViewer
        visible={!!view}
        groups={view ? view.groups : []}
        start={view ? view.start : 0}
        isMine={!!(view && view.mine)}
        onClose={() => setView(null)}
        onSeen={(id) => id !== 'mine' && dispatch({ type: 'STORY_SEEN', id })}
        onReply={reply}
        onCta={cta}
        onAdd={() => setComposing(true)}
        // Compartilhar como post: o registro vira uma publicação no Início (com a foto e o texto).
        onSharePost={(it) => {
          const texto = [it.text, it.caption].filter(Boolean).join('\n');
          if (!it.image && !texto) return Alert.alert('Compartilhar como post', 'Este registro é só vídeo. Use Reels para publicar o vídeo.');
          Alert.alert('Compartilhar como post?', 'O registro vira uma publicação no Início, para seus amigos verem depois das 24 h.', [
            { text: 'Cancelar', style: 'cancel' },
            {
              text: 'Publicar',
              onPress: () => {
                dispatch({ type: 'POST_PUBLISH', post: { id: 'n' + Date.now(), text: texto, image: it.image || null, likes: 0, comments: 0, time: 'agora', author: userName, ...(it.music ? { music: it.music } : {}) } });
                Alert.alert('Publicado ✅', 'O registro já aparece como post no Início.');
              },
            },
          ]);
        }}
        // Reels: o vídeo do registro vira um Reel (fica nos Reels, não some em 24 h).
        onShareReel={(it) => {
          const reel = { id: 'r' + Date.now(), title: it.text || it.caption || 'Meu Reel', video: it.video, likes: 0, views: 0, kind: 'user', user: userName };
          Alert.alert('Publicar nos Reels?', 'O vídeo deste registro vai para os Reels do Realyz.', [
            { text: 'Cancelar', style: 'cancel' },
            {
              text: 'Publicar',
              onPress: () => {
                dispatch({ type: 'PUBLISH_REEL', reel });
                publicarReel(reel, 'comunidade')
                  .then((r) => r && r.serverId && dispatch({ type: 'REEL_SYNC', id: reel.id, reel: { ...r, user: userName } }))
                  .catch((e) => Alert.alert('Reel', `Ficou só neste celular: ${e.message}`));
                Alert.alert('Reel publicado ✅', 'O vídeo já está nos Reels.');
              },
            },
          ]);
        }}
        // Tocar no nome de quem postou: pessoa abre por cima do story (prévia ou perfil, se for amigo);
        // empresa fecha o story e abre a página dela.
        onProfile={(g) => {
          // Conta do servidor: fecha o story (para tudo, inclusive a música) e abre o perfil sozinho na tela.
          // Abrir uma janela por cima da outra travava o perfil carregando no Android.
          if (g.server) {
            setView(null);
            return setTimeout(() => openServerProfile(g.authorId, { name: g.name, photo: g.avatar }), 350);
          }
          const who = { id: g.contactId, name: g.name };
          // Empresa sem página própria no app (ex.: evento): leva para a oferta do story.
          if (g.business && g.ctaTo && !resolvePerson(state, who).kind) return cta(g);
          openPerson(who, { onLeave: () => setView(null) });
        }}
      />
      <FotoPerfil
        visible={fotoAberta}
        photo={myPhoto}
        name={userName}
        temStory={mine.items.length > 0}
        onClose={() => setFotoAberta(false)}
        onStory={() => { setFotoAberta(false); openMine(); }}
        onAdd={() => { setFotoAberta(false); abrirMais(); }}
      />
      <AddSheet
        visible={adding}
        anchor={anchor}
        onClose={() => setAdding(false)}
        onPick={(k) => {
          setAdding(false);
          if (k === 'post') setPosting(true);
          if (k === 'link') setPosting('link');
          if (k === 'reel') setReeling(true);
          if (k === 'story') setComposing(true);
          if (k === 'dep') setWritingDep(true);
        }}
      />
      <PostComposer
        visible={!!posting}
        modoLink={posting === 'link'}
        onClose={() => setPosting(false)}
        onPublish={(post, destaque) => {
          dispatch({ type: 'POST_PUBLISH', post: { ...post, author: userName } });
          setPosting(false);
          // A IA verificadora confere antes de publicar (ver src/lm/factCheck.js).
          const check = checkText(post.text);
          // Destaque escolhido na hora: atalho para este post no mural, na vitrine e nas pastas.
          if (check.verdict !== 'falso') aplicarDestaque(dispatch, { kind: 'post', id: post.id, image: post.image, text: post.text }, destaque);
          if (check.verdict === 'falso')
            Alert.alert('Publicação não feita', `A IA do Realyz verificou este conteúdo como informação falsa (${check.reasons.join(', ')}). Ele não foi publicado.`);
          else if (check.verdict === 'suspeito')
            Alert.alert('Publicado em verificação', 'A IA achou alguns sinais de informação falsa. O post aparece com o aviso "em verificação" até a moderação conferir.');
        }}
      />
      <TestimonialComposer visible={writingDep} onClose={() => setWritingDep(false)} />
      <ReelComposer
        visible={reeling}
        onClose={() => setReeling(false)}
        onPublish={(reel, destaque) => {
          setReeling(false);
          // A IA verificadora confere a legenda antes de publicar, como nas publicações.
          const check = checkText(reel.title);
          if (check.verdict === 'falso')
            return Alert.alert('Reel não publicado', `A IA do Realyz verificou a legenda como informação falsa (${check.reasons.join(', ')}). O Reel não foi publicado.`);
          dispatch({ type: 'PUBLISH_REEL', reel: { ...reel, user: userName } });
          // No servidor: todo mundo vê (o vídeo sobe por trás e o Reel do aparelho vira o do servidor).
          publicarReel(reel, 'comunidade').then((r) => r && r.serverId && dispatch({ type: 'REEL_SYNC', id: reel.id, reel: { ...r, user: userName } })).catch((e) => Alert.alert('Reel', `Ficou só neste celular: ${e.message}`));
          aplicarDestaque(dispatch, { kind: 'reel', id: reel.id, video: reel.video, text: reel.title }, destaque);
          Alert.alert('Reel publicado ✅', 'Ele já aparece nos Reels. Para ver, puxe a página inicial para a direita.', [
            { text: 'Ok' },
            { text: 'Ver Reels', onPress: () => navigate && navigate({ tab: 'reels' }) },
          ]);
        }}
      />
      <StoryComposer
        visible={composing}
        onClose={() => setComposing(false)}
        onPublish={(item) => {
          dispatch({ type: 'PUBLISH_STORY', item });
          setComposing(false);
        }}
      />
    </View>
  );
}

// Menu do +: o que você quer publicar?
// Menu do "+": pequeno, abre logo abaixo do botão (não no rodapé da tela).
function AddSheet({ visible, onClose, onPick, anchor }) {
  const { width } = useWindowDimensions();
  const opts = [
    ['story', 'Registro', 'aperture-outline'],
    ['reel', 'Reel', 'play-circle-outline'],
    ['post', 'Foto ou texto', 'image-outline'],
    ['link', 'Link', 'link-outline'],
    ['dep', 'Depoimento', 'chatbox-ellipses-outline'],
  ];
  const W = 176;
  const { height } = useWindowDimensions();
  // "+" do menu lateral (computador): o menu abre ao lado direito do botão. Nos outros, logo abaixo.
  const right = anchor && anchor.side === 'right';
  const top = !anchor ? 120 : right ? Math.max(8, Math.min(height - 220, anchor.y - 8)) : anchor.y + anchor.h + 6;
  const left = !anchor ? 16 : right ? Math.min(width - W - 8, anchor.x + anchor.w + 10) : Math.max(8, Math.min(width - W - 8, anchor.x + anchor.w / 2 - 24));
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      {/* Sem o "+" na tela (ex.: botão Publicar do meio da Community no computador): o menu abre no centro. */}
      <Pressable style={[{ flex: 1 }, !anchor && { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.25)' }]} onPress={onClose}>
        <View style={[styles.miniMenu, anchor ? { top, left, width: W } : { position: 'relative', width: W + 40 }]}>
          {opts.map(([k, title, icon], i) => (
            <TouchableOpacity key={k} onPress={() => onPick(k)} activeOpacity={0.8} style={[styles.miniOpt, i > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]} accessibilityLabel={`Criar ${title}`}>
              <Ionicons name={icon} size={18} color={colors.primary} />
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14, marginLeft: 10 }}>{title}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </Pressable>
    </Modal>
  );
}

// Sua foto do perfil em tamanho grande (tocar na bolinha dos Stories).
function FotoPerfil({ visible, photo, name, temStory, onClose, onStory, onAdd }) {
  const { width } = useWindowDimensions();
  const S = Math.min(width - 48, 340);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.88)', alignItems: 'center', justifyContent: 'center' }} onPress={onClose}>
        {photo ? (
          <Photo uri={photo} style={{ width: S, height: S, borderRadius: S / 2, borderWidth: 3, borderColor: colors.gold }} fallback="🙂" />
        ) : (
          <View style={{ borderRadius: S / 2, borderWidth: 3, borderColor: colors.gold }}><BolinhaGalaxia size={S - 6} letra={name} fontSize={72} /></View>
        )}
        <Text style={{ color: '#fff', fontWeight: '800', fontSize: 18, marginTop: 14 }}>{name}</Text>
        <View style={{ flexDirection: 'row', marginTop: 16 }}>
          {temStory ? (
            <TouchableOpacity onPress={onStory} style={styles.fotoBtn} accessibilityLabel="Ver o seu registro">
              <Ionicons name="aperture-outline" size={16} color="#fff" />
              <Text style={{ color: '#fff', fontWeight: '700', marginLeft: 6 }}>Ver meu registro</Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity onPress={onAdd} style={[styles.fotoBtn, { backgroundColor: colors.accent }]} accessibilityLabel="Postar algo">
            <Ionicons name="add" size={16} color="#fff" />
            <Text style={{ color: '#fff', fontWeight: '700', marginLeft: 6 }}>Postar</Text>
          </TouchableOpacity>
        </View>
      </Pressable>
    </Modal>
  );
}

// Nova publicação no feed: texto e, se quiser, uma foto do celular.
// modoLink: abre já com o campo do link (vídeo de outra rede, foto do Facebook, post...).
function PostComposer({ visible, onClose, onPublish, modoLink }) {
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [image, setImage] = useState(null);
  const [comLink, setComLink] = useState(false);
  const [url, setUrl] = useState('');
  const [previa, setPrevia] = useState(null); // { url, site, title, desc, image }
  const [linkErro, setLinkErro] = useState('');
  const [buscando, setBuscando] = useState(false);
  // Colou o link: o servidor monta a prévia (título, imagem e site) e confere as regras.
  useEffect(() => {
    setPrevia(null);
    setLinkErro('');
    const u = url.trim();
    if (!comLink || !/\S+\.\S+/.test(u)) return undefined;
    const t = setTimeout(() => {
      setBuscando(true);
      api('GET', `/link/previa?url=${encodeURIComponent(u)}`)
        .then((p) => setPrevia(p))
        .catch((e) => setLinkErro((e && e.message) || 'Não deu para ler esse link.'))
        .finally(() => setBuscando(false));
    }, 700);
    return () => clearTimeout(t);
  }, [url, comLink]);
  const [destaque, setDestaque] = useState(DESTAQUE_VAZIO);
  const [ia, setIa] = useState(false);
  const [mais, setMais] = useState(false); // IA, destaque, botão e impulsionar ficam em "Mais opções"
  useEffect(() => {
    if (!visible) return;
    setIa(false);
    setText('');
    setImage(null);
    setDestaque(DESTAQUE_VAZIO);
    setComLink(!!modoLink);
    setUrl('');
    setPrevia(null);
    setLinkErro('');
  }, [visible, modoLink]);
  const pick = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return Alert.alert('Permissão necessária', 'Autorize o Realyz a ver suas fotos para anexar na publicação.');
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.95 });
      if (res.canceled || !res.assets || !res.assets[0]) return;
      const edited = await editPhoto(res.assets[0].uri, { title: 'Foto do post', confirm: 'Continuar' });
      if (edited) setImage(edited);
    } catch (e) {
      Alert.alert('Não deu para abrir a galeria', 'Tente de novo em instantes.');
    }
  };
  const linkPronto = comLink && previa && !linkErro;
  const ok = (text.trim() || image || linkPronto) && !(comLink && url.trim() && !linkPronto);
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <KeyboardLift style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.postHead, { paddingTop: insets.top + 10 }]}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn} accessibilityLabel="Cancelar">
            <Ionicons name="close" size={20} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.sheetTitle}>Nova publicação</Text>
          <TouchableOpacity
            disabled={!ok}
            onPress={() => onPublish({ id: 'n' + Date.now(), text: text.trim(), image, likes: 0, comments: 0, time: 'agora', ...(ia ? { ia: true } : {}), ...(linkPronto ? { link: previa } : {}) }, destaque)}
            style={[styles.publishBtn, !ok && { opacity: 0.4 }]}
          ><Brilho radius={19} />
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: colors.onPrimary, fontWeight: '800' }}>Publicar</Text>
          </TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={comLink ? 'Escreva algo sobre o link (opcional)…' : 'Compartilhe algo com a comunidade…'}
            placeholderTextColor={colors.muted}
            multiline
            autoFocus={!modoLink}
            style={styles.postInput}
          />
          {/* Emojis para pôr no texto da publicação */}
          <EmojiBar onPick={(e) => setText((t) => t + e)} />
          {image ? (
            <View style={{ marginTop: 12 }}>
              <PostPhoto uri={image} style={{ borderRadius: 14 }} />
              <TouchableOpacity onPress={() => setImage(null)} style={styles.removeImg} accessibilityLabel="Tirar foto">
                <Ionicons name="close" size={16} color="#fff" />
              </TouchableOpacity>
            </View>
          ) : null}
          <TouchableOpacity style={styles.photoBtn} onPress={pick}>
            <Ionicons name="image-outline" size={18} color={colors.primary} />
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: colors.primaryDark, fontWeight: '700', marginLeft: 8 }}>{image ? 'Trocar foto' : 'Adicionar foto'}</Text>
          </TouchableOpacity>
          {/* Link de fora: vídeo de comédia, foto do Facebook, post de outra rede... Venda de produto de fora não pode. */}
          {comLink ? (
            <View style={{ marginTop: 12 }}>
              <TextInput
                value={url}
                onChangeText={setUrl}
                placeholder="Cole o link (ex.: https://...)"
                placeholderTextColor={colors.muted}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                autoFocus={!!modoLink}
                style={styles.linkInput}
              />
              {buscando ? <Text style={styles.linkInfo}>Lendo o link…</Text> : null}
              {linkErro ? <Text style={[styles.linkInfo, { color: '#B42318' }]}>{linkErro}</Text> : null}
              {previa ? <LinkCard link={previa} onRemove={() => (setUrl(''), setPrevia(null))} /> : null}
              <Text style={[styles.linkInfo, { marginTop: 6 }]}>Pode: vídeos, fotos e posts de outras redes, notícias. Não pode: venda de produto de fora (para vender, cadastre o produto na sua loja do Realyz).</Text>
            </View>
          ) : (
            <TouchableOpacity style={styles.photoBtn} onPress={() => setComLink(true)}>
              <Ionicons name="link-outline" size={18} color={colors.primary} />
              <Text numberOfLines={1} style={{ color: colors.primaryDark, fontWeight: '700', marginLeft: 8 }}>Adicionar link</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={() => setMais(!mais)} style={styles.maisOpc} accessibilityLabel={mais ? 'Esconder mais opções' : 'Mais opções'}>
            <Ionicons name="options-outline" size={18} color={colors.text} />
            <View style={{ flex: 1, marginLeft: 8 }}>
              <Text style={{ color: colors.text, fontWeight: '800' }}>Mais opções</Text>
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 1 }} numberOfLines={1}>Feito com IA, destaque, botão de compra e impulsionar</Text>
            </View>
            <Ionicons name={mais ? 'chevron-up' : 'chevron-down'} size={18} color={colors.muted} />
          </TouchableOpacity>
          {mais ? (
            <>
          {/* Feito com IA: vídeos, animes e artes de inteligência artificial (aparece na aba IA do Trends). */}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14 }}>
            <Ionicons name="sparkles" size={18} color="#7B6CF6" />
            <Text style={{ color: colors.text, fontWeight: '700', flex: 1, marginLeft: 8 }}>Feito com IA (vídeo, anime ou arte)</Text>
            <Switch value={ia} onValueChange={setIa} />
          </View>
          <DestaqueOpcoes value={destaque} onChange={setDestaque} />
            </>
          ) : null}
          <Text style={{ color: colors.muted, fontSize: 11, marginTop: 10 }}>Todo mundo no Realyz pode ver e comentar. Para marcar um produto ou turbinar, precisa da biometria.</Text>
          <Text style={{ color: colors.muted, fontSize: 11, marginTop: 6 }}>{PHOTO_RULE}</Text>
        </ScrollView>
      </KeyboardLift>
    </Modal>
  );
}

// Novo Reel: um vídeo curto da galeria (até 60 s) e uma legenda.
// escolherArea: empresa escolhe onde o Reel aparece (Shop, Food, Mercado, Serviços ou Negócios).
const AREAS_REEL = [['shop', 'Loja'], ['food', 'Comida'], ['mercado', 'Mercado'], ['servicos', 'Serviços'], ['negocios', 'Negócios']];
// Botão do Reel (opcional): Compre agora (um produto meu), Ver minha loja ou Ver minha página.
const CTA_OPCOES = [
  ['', 'Nenhum', 'remove-circle-outline'],
  ['comprar', 'Compre agora', 'cart-outline'],
  ['loja', 'Ver minha loja', 'storefront-outline'],
  ['pagina', 'Ver minha página', 'albums-outline'],
];
export function ReelComposer({ visible, onClose, onPublish, escolherArea = false }) {
  const insets = useSafeAreaInsets();
  const { state } = useStore();
  const verificado = isVerified(state);
  const [ctaTipo, setCtaTipo] = useState('');
  const [ctaAlvo, setCtaAlvo] = useState(null); // produto ou página escolhida
  const [impulsionar, setImpulsionar] = useState(false);
  const [turbo, setTurbo] = useState(null); // { alvo, titulo, temProduto } depois de publicar
  const esperando = useRef(null);
  const produtos = myProducts(state);
  const temLoja = !!(state.user && (state.user.roles || []).some((r) => r === 'empresa' || r === 'fornecedor'));
  const loja = storeOf(state, MY_COMPANY_ID);
  const paginas = [...minhasPaginas().map((p) => ({ id: p.id, name: p.name, srv: true })), ...myPages(state).map((p) => ({ id: p.id, name: p.name, srv: false }))];
  useEffect(
    () =>
      aoPublicarReel((localId, r) => {
        if (!esperando.current || esperando.current.id !== localId) return;
        const e = esperando.current;
        esperando.current = null;
        if (r) setTurbo({ alvo: r.serverId || r.id, titulo: r.title || e.title, temProduto: e.temProduto });
      }),
    []
  );
  const escolherCta = (k) => {
    if (k && !verificado) return Alert.alert('Precisa da biometria', 'Para colocar botão de compra, loja ou página no Reel, cadastre a biometria no seu Perfil.');
    if (k === 'comprar' && !produtos.length) return Alert.alert('Sem produtos', 'Cadastre seus produtos no Estoque para usar o "Compre agora".');
    if (k === 'loja' && !temLoja) return Alert.alert('Sem loja', 'O "Ver minha loja" é para quem tem perfil de empresa ou fornecedor.');
    if (k === 'pagina' && !paginas.length) return Alert.alert('Sem página', 'Crie uma página no seu Perfil para usar o "Ver minha página".');
    setCtaTipo(k);
    setCtaAlvo(k === 'comprar' ? produtos[0] : k === 'pagina' ? paginas[0] : null);
  };
  const montarCta = () => {
    if (ctaTipo === 'comprar' && ctaAlvo) return { tipo: 'comprar', produtoId: ctaAlvo.id, lojaId: ctaAlvo.storeId, nome: ctaAlvo.name, preco: ctaAlvo.price, foto: typeof ctaAlvo.photo === 'string' ? ctaAlvo.photo : null };
    if (ctaTipo === 'loja') return { tipo: 'loja', lojaId: MY_COMPANY_ID, nome: (loja && loja.name) || 'Minha loja' };
    if (ctaTipo === 'pagina' && ctaAlvo) return { tipo: 'pagina', paginaId: ctaAlvo.id, nome: ctaAlvo.name, srv: ctaAlvo.srv };
    return null;
  };
  const ligarImpulso = (on) => {
    if (on && !verificado) return Alert.alert('Precisa da biometria', 'Turbinar usa o saldo da carteira. Cadastre a biometria no seu Perfil para impulsionar.');
    setImpulsionar(on);
  };
  const [title, setTitle] = useState('');
  const [area, setArea] = useState('shop');
  const [video, setVideo] = useState(null); // { uri, secs }
  const [destaque, setDestaque] = useState(DESTAQUE_VAZIO);
  const [ia, setIa] = useState(false);
  const [mais, setMais] = useState(false); // IA, destaque, botão e impulsionar ficam em "Mais opções"
  useEffect(() => {
    if (!visible) return;
    setIa(false);
    setTitle('');
    setVideo(null);
    setDestaque(DESTAQUE_VAZIO);
    setCtaTipo('');
    setCtaAlvo(null);
    setImpulsionar(false);
    setMais(false);
  }, [visible]);
  const ok = !!video;
  const publicar = () => {
    const cta = montarCta();
    const reel = { id: 'r' + Date.now(), title: title.trim() || 'Meu Reel', video: video.uri, ...(video.poster ? { poster: video.poster } : {}), likes: 0, views: 0, kind: 'user', ...(ia ? { ia: true } : {}), ...(cta ? { cta } : {}), ...(cta && cta.tipo === 'comprar' ? { productId: cta.produtoId } : {}) };
    if (impulsionar) esperando.current = { id: reel.id, title: reel.title, temProduto: !!(cta && cta.tipo === 'comprar') };
    onPublish(reel, destaque, escolherArea ? area : 'comunidade');
  };
  return (
    <>
    <TurbinarSheet visible={!!turbo} onClose={() => setTurbo(null)} alvo={turbo && turbo.alvo} alvoTipo="reel" titulo={turbo && turbo.titulo} temProduto={!!(turbo && turbo.temProduto)} />
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <KeyboardLift style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.postHead, { paddingTop: insets.top + 10 }]}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn} accessibilityLabel="Cancelar">
            <Ionicons name="close" size={20} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.sheetTitle}>Novo Reel</Text>
          <TouchableOpacity
            disabled={!ok}
            onPress={publicar}
            style={[styles.publishBtn, !ok && { opacity: 0.4 }]}
          ><Brilho radius={19} />
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: colors.onPrimary, fontWeight: '800' }}>Publicar</Text>
          </TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
          {/* Começa já escolhendo: gravar, vídeo da galeria ou fotos. Depois, a prévia com som. */}
          <ReelMidia video={video} onVideo={setVideo} />
          {ok ? (
            <>
          {escolherArea ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 }}>
              <Text style={{ width: '100%', color: colors.muted, fontSize: 13, marginBottom: 6 }}>Onde o Reel aparece</Text>
              {AREAS_REEL.map(([k, l]) => (
                <TouchableOpacity key={k} onPress={() => setArea(k)} style={{ paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16, borderWidth: 1.5, borderColor: area === k ? colors.primary : colors.border, backgroundColor: area === k ? colors.primaryLight : colors.card, marginRight: 8, marginBottom: 8 }}>
                  <Text style={{ color: area === k ? colors.primaryDark : colors.text, fontWeight: '700' }}>{l}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : null}
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Escreva uma legenda…"
            placeholderTextColor={colors.muted}
            multiline
            maxLength={120}
            style={[styles.postInput, { marginTop: 14, minHeight: 70 }]}
          />
          <EmojiBar onPick={(e) => setTitle((t) => (t + e).slice(0, 120))} />
          {/* Feito com IA: vídeos, animes e artes de inteligência artificial (aparece na aba IA do Trends). */}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14 }}>
            <Ionicons name="sparkles" size={18} color="#7B6CF6" />
            <Text style={{ color: colors.text, fontWeight: '700', flex: 1, marginLeft: 8 }}>Feito com IA (vídeo, anime ou arte)</Text>
            <Switch value={ia} onValueChange={setIa} />
          </View>
          <DestaqueOpcoes value={destaque} onChange={setDestaque} />
          {/* Botão no Reel: quem assiste compra, abre a loja ou a página direto do vídeo. */}
          <Text style={styles.reelSec}>Botão no Reel</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {CTA_OPCOES.map(([k, l, ic]) => {
              const on = ctaTipo === k;
              return (
                <TouchableOpacity key={k || 'nada'} onPress={() => escolherCta(k)} style={[styles.reelChip, on && styles.reelChipOn, k && !verificado && { opacity: 0.55 }]} accessibilityLabel={l}>
                  <Ionicons name={ic} size={15} color={on ? colors.primaryDark : colors.text} />
                  <Text numberOfLines={1} style={[styles.reelChipT, on && { color: colors.primaryDark }]}>{l}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {ctaTipo === 'comprar' ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 4 }}>
              {produtos.map((p) => {
                const on = ctaAlvo && ctaAlvo.id === p.id;
                return (
                  <TouchableOpacity key={p.id} onPress={() => setCtaAlvo(p)} style={[styles.reelItem, on && styles.reelChipOn]} accessibilityLabel={`Produto ${p.name}`}>
                    <Text numberOfLines={1} style={{ color: colors.text, fontWeight: '700', fontSize: 13 }}>{p.name}</Text>
                    <Text style={{ color: colors.primaryDark, fontWeight: '800', fontSize: 12, marginTop: 2 }}>{'R$ ' + Number(p.price || 0).toFixed(2).replace('.', ',')}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          ) : null}
          {ctaTipo === 'pagina' && paginas.length > 1 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 4 }}>
              {paginas.map((p) => {
                const on = ctaAlvo && ctaAlvo.id === p.id;
                return (
                  <TouchableOpacity key={p.id} onPress={() => setCtaAlvo(p)} style={[styles.reelItem, on && styles.reelChipOn]} accessibilityLabel={`Página ${p.name}`}>
                    <Text numberOfLines={1} style={{ color: colors.text, fontWeight: '700', fontSize: 13 }}>{p.name}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          ) : null}
          {/* Impulsionar: depois de publicar, já abre o Turbinar (valores, dias e objetivo). */}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16 }}>
            <Ionicons name="rocket-outline" size={18} color={colors.primary} />
            <View style={{ flex: 1, marginLeft: 8 }}>
              <Text style={{ color: colors.text, fontWeight: '700' }}>Impulsionar depois de publicar</Text>
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>Aparece para mais gente. Você escolhe o valor e os dias.</Text>
            </View>
            <Switch value={impulsionar} onValueChange={ligarImpulso} />
          </View>
          <Text style={{ color: colors.muted, fontSize: 11, marginTop: 10 }}>Todo mundo no Realyz pode ver e comentar. Botão de compra, loja, página e impulsionar precisam da biometria.</Text>
          <Text style={{ color: colors.muted, fontSize: 11, marginTop: 6 }}>{PHOTO_RULE}</Text>
            </>
          ) : (
            <Text style={{ color: colors.muted, fontSize: 12.5, textAlign: 'center', marginTop: 16 }}>Escolha como começar. Depois você escreve a legenda e publica.</Text>
          )}
        </ScrollView>
        {ok ? (
          <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: insets.bottom + 10, borderTopWidth: 1, borderTopColor: colors.border }}>
            <TouchableOpacity onPress={publicar} style={styles.reelPublicar} accessibilityLabel="Publicar o Reel">
              <Ionicons name="paper-plane" size={18} color={colors.onPrimary} />
              <Text style={{ color: colors.onPrimary, fontWeight: '800', fontSize: 16, marginLeft: 8 }}>Publicar Reel</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </KeyboardLift>
    </Modal>
    </>
  );
}

function Grid({ title, groups, onOpen, seen }) {
  return (
    <View style={{ paddingHorizontal: 16, marginTop: 6 }}>
      <Text style={styles.section}>{title}</Text>
      <View style={styles.grid}>
        {groups.map((g) => {
          const first = g.items[0];
          return (
            <TouchableOpacity key={g.id} style={[styles.card, seen && { opacity: 0.75 }]} onPress={() => onOpen(g)} activeOpacity={0.9}>
              <Photo uri={first.image} style={StyleSheet.absoluteFill} fallback="🌅" />
              <View style={styles.cardShade} />
              <View style={[styles.cardRing, { borderColor: seen ? '#fff' : g.sponsored ? colors.sponsored : colors.gold }]}>
                <Photo uri={g.avatar} style={styles.cardAvatar} fallback="🙂" />
              </View>
              {g.sponsored ? (
                <View style={styles.sponsored}>
                  <Text style={{ color: '#fff', fontSize: 9, fontWeight: '700' }}>Patrocinado</Text>
                </View>
              ) : null}
              <View style={styles.cardFoot}>
                <Text numberOfLines={1} style={styles.cardName}>
                  {g.name}
                </Text>
                <Text numberOfLines={2} style={styles.cardCaption}>
                  {first.caption}
                </Text>
                <Text style={styles.cardMeta}>
                  {g.items.length > 1 ? `${g.items.length} registros · ` : ''}
                  {g.sponsored ? 'empresa' : first.time}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const AV = 62;
const styles = StyleSheet.create({
  linkInput: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, color: colors.text, fontSize: 15, backgroundColor: '#fff' },
  linkInfo: { color: colors.muted, fontSize: 11.5, marginTop: 4 },
  maisOpc: { flexDirection: 'row', alignItems: 'center', marginTop: 16, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  reelPublicar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 48, borderRadius: 24, backgroundColor: colors.primary },
  reelSec: { color: colors.text, fontWeight: '800', fontSize: 15, marginTop: 18, marginBottom: 8 },
  reelChip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, height: 36, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, marginRight: 8, marginBottom: 8 },
  reelChipOn: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  reelChipT: { color: colors.text, fontWeight: '600', fontSize: 13, marginLeft: 6 },
  reelItem: { width: 140, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, marginRight: 8 },
  reelPick: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card, borderRadius: 18, borderWidth: 1.5, borderColor: colors.borderStrong, borderStyle: 'dashed', paddingVertical: 28, paddingHorizontal: 16 },
  reelPickTitle: { color: colors.text, fontWeight: '800', fontSize: 15, marginTop: 8, textAlign: 'center' },
  reelPickSub: { color: colors.muted, fontSize: 12, marginTop: 3, textAlign: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 14 },
  plusBtn: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginLeft: 10, elevation: 3, shadowColor: colors.primary, shadowOpacity: 0.35, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  miniMenu: { position: 'absolute', backgroundColor: colors.card, borderRadius: 14, paddingVertical: 2, borderWidth: 1, borderColor: colors.border, ...soft, elevation: 8 },
  miniOpt: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 14 },
  fotoBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.16)', paddingVertical: 9, paddingHorizontal: 14, borderRadius: 20, marginHorizontal: 5 },
  backdrop: { flex: 1, backgroundColor: 'rgba(31,42,68,0.35)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.bg, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 16 },
  sheetTitle: { color: colors.text, fontWeight: '800', fontSize: 18, marginBottom: 6 },
  opt: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 16, padding: 14, marginTop: 8, ...soft },
  optIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  postHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  closeBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center' },
  publishBtn: { minHeight: 38, paddingHorizontal: 16, borderRadius: 19, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  postInput: { minHeight: 140, textAlignVertical: 'top', color: colors.text, fontSize: 17, lineHeight: 24 },
  photoBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minHeight: 46, borderRadius: 14, backgroundColor: colors.primaryLight, marginTop: 14 },
  removeImg: { position: 'absolute', top: 8, right: 8, width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
  title: { color: colors.text, fontSize: 26, fontWeight: '800' },
  postBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 28, paddingVertical: 6, paddingLeft: 6, paddingRight: 16, ...soft },
  meRing: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
  meImg: { width: 42, height: 42, borderRadius: 21 },
  mePlus: { position: 'absolute', right: -2, bottom: -2, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.text, borderWidth: 2, borderColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  postBarText: { flex: 1, color: colors.muted, fontSize: 14, marginLeft: 10 },
  sub: { color: colors.muted, fontSize: 12, marginTop: 2 },
  newBtn: { flexDirection: 'row', alignItems: 'center', height: 38, paddingHorizontal: 14, borderRadius: 19, backgroundColor: colors.primary, marginLeft: 10 },
  strip: { paddingHorizontal: 12, paddingVertical: 14 },
  item: { width: 82, alignItems: 'center' },
  ring: { width: AV + 8, height: AV + 8, borderRadius: (AV + 8) / 2, borderWidth: 2.5, alignItems: 'center', justifyContent: 'center' },
  // Borda de fora: transparente; fica roxa quando o amigo tem post novo (por fora da dourada do story).
  outer: { width: AV + 16, height: AV + 16, borderRadius: (AV + 16) / 2, borderWidth: 2.5, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  outerNew: { borderColor: colors.violet },
  avatar: { width: AV, height: AV, borderRadius: AV / 2 },
  meAvatar: { width: AV, height: AV, borderRadius: AV / 2, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  plus: {
    position: 'absolute',
    top: AV - 10,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.accent,
    borderWidth: 2,
    borderColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { color: colors.text, fontSize: 11, fontWeight: '600', marginTop: 5, maxWidth: 72 },
  section: { color: colors.text, fontSize: 17, fontWeight: '700', marginBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  card: { width: '48.5%', height: 250, borderRadius: 18, overflow: 'hidden', marginBottom: 12, backgroundColor: colors.cardAlt },
  cardShade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.18)' },
  cardRing: { position: 'absolute', top: 10, left: 10, width: 40, height: 40, borderRadius: 20, borderWidth: 2.5, alignItems: 'center', justifyContent: 'center' },
  cardAvatar: { width: 33, height: 33, borderRadius: 17 },
  sponsored: { position: 'absolute', top: 12, right: 10, backgroundColor: colors.sponsored, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  cardFoot: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 10, backgroundColor: 'rgba(0,0,0,0.38)' },
  cardName: { color: '#fff', fontWeight: '700', fontSize: 13 },
  cardCaption: { color: '#fff', fontSize: 12, marginTop: 2 },
  cardMeta: { color: 'rgba(255,255,255,0.8)', fontSize: 10, marginTop: 4 },
});
