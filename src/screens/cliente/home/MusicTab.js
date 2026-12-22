// Stream › Músicas: galeria dos artistas (ouvir grátis com propaganda), comprar para baixar,
// playlists do ouvinte, plano Premium sem propaganda (3 meses grátis) e a área do artista.
// Toca pelo mesmo player das rádios: a barrinha continua em qualquer tela e na notificação do celular.
import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { KeyboardLift } from '../../../keyboard';
import { View, StyleSheet, TouchableOpacity, Alert, Modal, ScrollView } from 'react-native';
import { Text, TextInput } from '../../../responsive';
import { Ionicons } from '@expo/vector-icons';
import Brilho from '../../../components/Brilho';
import { colors, soft, brl } from '../../../theme';
import { useStore } from '../../../store';
import * as DocumentPicker from 'expo-document-picker';
import { uploadMedia, api, API_URL } from '../../../api';
import { stopRadio, checkUrl, playRadio } from '../../../radio';
import { useRadioNow, pauseRadio, resumeRadio } from '../../../components/RadioKit';
import { useTelaAtiva } from '../../../ritmo';
import { moderateText } from '../../../moderation';
import { isVerified } from '../../../components/BioGate';
import { Photo } from '../../../components/ui';
import EstiloIcone from '../../../components/EstiloIcone';
import { FavHeart } from '../../../components/FavKit';
import { EtiquetaChips, EtiquetaBtn, temEtiqueta } from '../../../components/Etiquetas';
import * as ImagePicker from 'expo-image-picker';
import ArtistaPaginaEditor from '../../../components/ArtistaPaginaEditor';
import { usePublicarComo } from '../../../serverPaginas';
import ReelsStrip from '../../../components/ReelsStrip';
import { useServerReels, publicarReel } from '../../../serverReels';
import { useFavs, favList } from '../../../favorites';
import { SugestoesExternas, BuscaExterna, ClipeSugerido } from '../../../components/MusicaExterna';
import { MinhasColecoesClipes } from '../../../components/ClipesPlayer';
import { Asset } from 'expo-asset';

// Comercial do próprio Realyz (31 s: 3 s de abertura + voz do Evandro, com fundo musical e 1 s de
// suspense depois de "Tá curtindo o som?"): entra num
// intervalo sim, outro não, e sempre que não houver artista com pacote. Convida a assinar o Realyz
// Premium. É obrigatório: quem ouve grátis não pode pular, ouve até o fim.
const COMERCIAL_PREMIUM = require('../../../../assets/comercial-premium.mp3');
const COMERCIAL_SEG = 31;
let intervalos = 0;
async function urlDoComercial() {
  try {
    const a = Asset.fromModule(COMERCIAL_PREMIUM);
    if (!a.localUri && a.downloadAsync) await a.downloadAsync();
    return a.localUri || a.uri;
  } catch (e) {
    return null;
  }
}
import {
  useMusic, allTracks, trackById, publishTrack, publishServerTrack, removeTrack, registerSale, createPlaylist, removePlaylist, togglePlaylistTrack,
  subscribePlan, cancelPlan, planInfo, playTrack, startTrack, setAdHook, setOwnedTracks, offlineInfo, completarGuardadas, isOffline, toggleOffline, savePlaylistOffline, offlineTracks, markOnline, OFFLINE_CHECK_DAYS, openArtist, artistasDaGaleria, artistGets, priceFor, MUSIC_FEE, MUSIC_ARTIST_MIN, MUSIC_ARTIST_SUGGESTED, MUSIC_PLAN_PRICE, MUSIC_PLAN_FREE_MONTHS, MUSIC_GENRES, ADS_EVERY, creditoLivre,
  nextTrack, prevTrack, lastTrack, buscarNaGaleria, estiloDoTermo, setPagePlayerOn, setPagePlayerMin, usePagePlayer,
} from '../../../music';

const SEGS = [
  ['galeria', 'Galeria'],
  ['playlists', 'Playlists'],
  ['compradas', 'Compradas'],
  ['offline', 'Offline'],
];
// "Sou artista" saiu da fileira de abas: os músicos entram pelo convite "Palco aberto" (galeria).

// Artista em destaque: quem marcou destaque (pacote) vem primeiro; sem isso, roda um por dia.
function ArtistaDestaque({ artistas, onAbrir }) {
  const reais = (artistas || []).filter((a) => a && a.id);
  if (!reais.length) return null;
  const pagos = reais.filter((a) => a.destaque);
  const lista = pagos.length ? pagos : reais;
  const a = lista[Math.floor(Date.now() / 86400000) % lista.length];
  const info = [(a.tipos || [])[0], a.musicas ? `${a.musicas} música${a.musicas === 1 ? '' : 's'}` : null].filter(Boolean).join(' · ');
  return (
    <TouchableOpacity activeOpacity={0.9} onPress={() => onAbrir(a)} style={st.destaque} accessibilityLabel={`Artista em destaque: ${a.nome}. Ouvir agora`}>
      <View style={st.destaqueFoto}>
        {a.foto || a.capaAlbum ? <Photo uri={a.foto || a.capaAlbum} style={StyleSheet.absoluteFill} /> : <Ionicons name="mic" size={40} color="#F5C331" />}
      </View>
      <View style={{ flex: 1, minWidth: 0, marginLeft: 14 }}>
        <Text style={st.destaqueSelo}>★ ARTISTA EM DESTAQUE</Text>
        <Text style={st.destaqueNome} numberOfLines={1}>{a.nome}</Text>
        {info ? <Text style={st.destaqueInfo} numberOfLines={1}>{info}</Text> : null}
        <View style={[st.destaqueBtn, { overflow: 'hidden' }]}><Brilho radius={999} />
          <Ionicons name="play" size={14} color="#0B1124" />
          <Text style={st.destaqueBtnT}>Ouvir agora</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

// Convite para os músicos: no lugar da aba "Sou artista". Leva para a área do artista (publicar,
// preço, Reels, shows) e dá para chamar outro músico pelo WhatsApp.
function PalcoAberto({ onPublicar }) {
  const convidar = () => {
    const { SHARE_BASE } = require('../../../compartilhar');
    require('react-native')
      .Share.share({ message: `🎤 Bora pro palco? No Realyz você publica suas músicas, define o preço de cada uma, posta Reels com o seu som e é contratado para shows. Cria a sua conta: ${SHARE_BASE}` })
      .catch(() => {});
  };
  return (
    <View style={st.palco}>
      <Text style={st.palcoSelo}>PALCO ABERTO</Text>
      <Text style={st.palcoT}>Seu som merece ser ouvido.</Text>
      <Text style={st.palcoS}>Publique suas músicas e venda direto para quem ouve: você define o preço, posta Reels com o seu som e é encontrado para shows.</Text>
      <View style={{ flexDirection: 'row', marginTop: 12 }}>
        <TouchableOpacity onPress={onPublicar} style={st.palcoBtn} accessibilityLabel="Sou músico: publicar minha música">
          <Ionicons name="mic" size={15} color="#0B1124" />
          <Text style={st.palcoBtnT}>Publicar minha música</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={convidar} style={st.palcoBtn2} accessibilityLabel="Convidar um músico pelo WhatsApp">
          <Ionicons name="person-add-outline" size={15} color="#F5C331" />
          <Text style={st.palcoBtn2T}>Convidar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
const short = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace('.0', '').replace('.', ',')} mil` : String(n));
const AD_SECS = 5;
const POR_VEZ = 30;

export default function MusicTab() {
  const { state, dispatch } = useStore();
  const m = useMusic();
  useFavs();
  const now = useRadioNow();
  const [seg, setSeg] = useState('galeria');
  const [q, setQ] = useState('');
  // Busca fora do Realyz (Apple Music): acompanha a digitação (espera a pessoa parar um instante).
  // Apertar buscar no teclado traz também os clipes do YouTube (que têm cota por dia).
  const [buscado, setBuscado] = useState({ termo: '', youtube: false });
  useEffect(() => {
    const t = q.trim();
    if (t.length < 2) return setBuscado({ termo: '', youtube: false });
    if (t === buscado.termo) return;
    if (t.length < 3) return; // 2 letras: só ao apertar buscar
    // Espera a pessoa parar de digitar (menos pedidos seguidos: a Apple bloqueia quem pede demais).
    const id = setTimeout(() => setBuscado((b) => (b.termo === t ? b : { termo: t, youtube: false })), 600);
    return () => clearTimeout(id);
  }, [q]);
  const [genre, setGenre] = useState(null);
  const [etq, setEtq] = useState(null); // etiqueta (pasta) escolhida: filtra a galeria
  // Mostra as músicas aos poucos (30 de cada vez): abrir e sair das Músicas fica rápido.
  const [mostrar, setMostrar] = useState(POR_VEZ);
  const [creditosOpen, setCreditosOpen] = useState(false);
  useEffect(() => setMostrar(POR_VEZ), [q, genre]);
  const [ad, setAd] = useState(null); // faixa esperando a propaganda terminar
  const [left, setLeft] = useState(AD_SECS);
  // Anúncio de artista (pacote do artista): trecho de até 30 s da música dele, com "Comprar" e "Ver página".
  const [adArt, setAdArt] = useState(null);
  const [adPassou, setAdPassou] = useState(0); // segundos já tocados (pular libera depois de 5 s)
  const [adCasa, setAdCasa] = useState(false); // comercial do Realyz Premium tocando
  const [pickFor, setPickFor] = useState(null); // faixa para escolher a playlist
  const [openPl, setOpenPl] = useState(null);
  const [newPl, setNewPl] = useState('');
  const [downloaded, setDownloaded] = useState({});
  // Galeria dos artistas: quem tem música no Realyz, com foto (ou a capa do último álbum).
  const [artistas, setArtistas] = useState([]);
  const reelsArtistas = useServerReels('musica');
  const [tipoArt, setTipoArt] = useState(null); // filtro da faixa Artistas (só os tipos que existem)
  useEffect(() => {
    artistasDaGaleria().then(setArtistas).catch(() => {});
  }, [m.server && m.server.length]);
  const plan = planInfo();
  const bought = state.boughtMedia || {};
  const tracks = allTracks();
  const playingId = now.radio && now.status !== 'parado' ? now.radio.id : null;

  // Propaganda antes da música (só sem o plano): conta os segundos e toca.
  const fimDoAnuncio = () => {
    const t = ad;
    setAd(null);
    setAdArt(null);
    setAdCasa(false);
    setAdPassou(0);
    if (t) start(t);
  };
  useEffect(() => {
    if (!ad) return;
    if (left <= 0) return fimDoAnuncio();
    const id = setTimeout(() => (setLeft((n) => n - 1), setAdPassou((n) => n + 1)), 1000);
    return () => clearTimeout(id);
  }, [ad, left]);
  const cheio = (u) => (u && u.startsWith('/') ? API_URL + u : u);

  const start = startTrack;
  // Compradas tocam sem propaganda (também nas playlists do ouvinte).
  useEffect(() => { setOwnedTracks(bought); }, [bought]);
  // Abriu as Músicas com internet: confere o plano (o offline vale por 30 dias sem conectar).
  useEffect(() => { markOnline(); setTimeout(() => completarGuardadas().catch(() => {}), 4000); }, []);
  // Assinar e cancelar vão para o servidor (sem saldo na carteira, avisa).
  const assinar = () => subscribePlan().catch((e) => Alert.alert('Premium', (e && e.message) || 'Não deu para assinar agora. Tente de novo.'));
  const cancelar = () => cancelPlan().catch((e) => Alert.alert('Premium', (e && e.message) || 'Não deu para cancelar agora. Tente de novo.'));
  const off = offlineInfo();
  const offList = offlineTracks();
  // Offline é do Premium: sem o plano, convida a assinar.
  const askPremium = () =>
    Alert.alert('Ouvir offline é do Premium', `Com o Premium você guarda músicas e playlists no app para ouvir sem internet. ${MUSIC_PLAN_FREE_MONTHS} meses grátis, depois ${brl(MUSIC_PLAN_PRICE)} por mês.`, [
      { text: 'Agora não', style: 'cancel' },
      { text: 'Começar grátis', onPress: assinar },
    ]);
  // Com esta tela aberta, a propaganda aparece aqui (também quando a música troca sozinha).
  useEffect(() => {
    setAdHook((t) => {
      setLeft(AD_SECS);
      setAdPassou(0);
      setAd(t);
      // Comercial do Realyz Premium: um intervalo sim, outro não (e quando não há artista).
      const casa = () =>
        urlDoComercial().then((url) => {
          if (!url) return;
          setAdCasa(true);
          setLeft(COMERCIAL_SEG);
          playRadio({ id: 'anuncio-realyz-premium', name: 'Realyz Premium', url, logo: null, artist: 'Realyz', anuncio: true, emoji: '⭐' });
        });
      if (intervalos++ % 2 === 0) return casa();
      // Tem artista com pacote? O intervalo vira o anúncio dele: toca o trecho da música (até 30 s).
      api('GET', `/artistas/anuncio${state.user && state.user.serverId ? `?eu=${state.user.serverId}` : ''}`)
        .then((r) => {
          const an = r && r.anuncio;
          if (!an || !an.faixa || !an.faixa.url) return casa();
          setAdArt(an);
          setLeft(Math.min(30, an.duracao || 30));
          playRadio({ id: 'anuncio-' + an.faixa.id, name: an.faixa.title, url: cheio(an.faixa.url), logo: cheio(an.faixa.albumCover || an.faixa.cover) || null, artist: an.artista, start: an.inicio || 0, anuncio: true, emoji: '🎵' });
        })
        .catch(() => casa());
    });
    return () => setAdHook(null);
  }, []);
  // list: a lista em que a música está (vira a fila: quando acaba, toca a próxima).
  const play = (t, list) => {
    if (playingId === t.id) return stopRadio();
    playTrack(t, list);
  };
  // Preço da música: só põe no carrinho (nada de compra num toque). A compra é confirmada no carrinho.
  const inCart = (t) => (state.musicCart || []).some((x) => x.id === t.id);
  const buy = (t) => {
    if (bought[t.id]) return;
    if (!isVerified(state)) return dispatch({ type: 'BIO_GATE' });
    if (inCart(t)) return dispatch({ type: 'OPEN_CART' });
    dispatch({ type: 'ADD_MUSIC_CART', track: { id: t.id, price: t.price, title: t.title, artist: t.artist } });
    Alert.alert('No carrinho 🛒', `"${t.title}" foi para o carrinho. Confirme a compra lá; antes dá para ouvir mais uma vez.`, [
      { text: 'Continuar ouvindo', style: 'cancel' },
      { text: 'Ver carrinho', onPress: () => dispatch({ type: 'OPEN_CART' }) },
    ]);
  };
  const download = (t) => {
    setDownloaded((d) => ({ ...d, [t.id]: true }));
    Alert.alert('Música baixada ✅', `"${t.title}" fica guardada no app para ouvir sem internet.`);
  };

  // Linha da música. É uma função (não um componente) para as linhas não serem recriadas do zero a
  // cada atualização da tela (com centenas de músicas isso travava os toques por vários segundos).
  const Row = ({ t, extra, list }) => {
    const on = playingId === t.id;
    const own = !!bought[t.id] || t.mine;
    return (
      <View style={st.row} key={t.id}>
        <TouchableOpacity style={[st.cover, { overflow: 'hidden' }, on && { backgroundColor: colors.text }]} onPress={() => play(t, list)} accessibilityLabel={on ? `Parar ${t.title}` : `Ouvir ${t.title}`}>
          {/* Capa do CD/da música */}
          {t.cover ? <Photo uri={t.cover} style={StyleSheet.absoluteFill} fallback={t.emoji} /> : null}
          {on ? (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' }]}>
              <Ionicons name="pause" size={20} color="#fff" />
            </View>
          ) : t.cover ? null : (
            <EstiloIcone genero={t.genre} />
          )}
        </TouchableOpacity>
        <TouchableOpacity style={{ flex: 1, marginLeft: 10 }} onPress={() => play(t, list)} onLongPress={() => require('../../../components/MusicaCartao').compartilharMusica(t, { dispatch, state })} delayLongPress={450} activeOpacity={0.8} accessibilityLabel={`${t.title}. Segure para compartilhar`}>
          <Text style={{ color: on ? colors.primary : colors.text, fontWeight: '800' }} numberOfLines={1}>{t.title}</Text>
          <Text style={{ color: colors.muted, fontSize: 12.5 }} numberOfLines={1}>
            {/* Tocar no nome do artista abre o perfil dele */}
            <Text onPress={() => openArtist(t.artist, t.artistId)} style={{ color: colors.primaryDark, fontWeight: '700' }}>{t.artist}</Text> · {t.genre}{t.plays ? ` · ${short(t.plays)} plays` : ''}
          </Text>
        </TouchableOpacity>
        {!own ? (
          <TouchableOpacity style={st.iconBtn} onPress={() => (plan.on ? toggleOffline(t.id) : askPremium())} accessibilityLabel={isOffline(t.id) ? `Tirar ${t.title} do offline` : `Guardar ${t.title} para ouvir offline`}>
            <Ionicons name={isOffline(t.id) ? 'cloud-done' : 'cloud-download-outline'} size={20} color={isOffline(t.id) && plan.on ? colors.primary : colors.menu} />
          </TouchableOpacity>
        ) : null}
        <FavHeart kind="music" item={t} size={20} style={st.iconBtn} />
        <EtiquetaBtn kind="music" item={t} size={18} style={st.iconBtn} />
        <TouchableOpacity style={st.iconBtn} onPress={() => setPickFor(t)} accessibilityLabel="Adicionar a uma playlist">
          <Ionicons name="add-circle-outline" size={22} color={colors.menu} />
        </TouchableOpacity>
        {extra ||
          (own ? (
            <TouchableOpacity style={[st.pill, downloaded[t.id] && { backgroundColor: colors.cardAlt, borderColor: colors.cardAlt }]} onPress={() => download(t)} accessibilityLabel={`Baixar ${t.title}`}>
              <Ionicons name={downloaded[t.id] ? 'checkmark' : 'download-outline'} size={14} color={colors.text} />
              <Text numberOfLines={1} style={st.pillText}>{downloaded[t.id] ? 'Baixada' : 'Baixar'}</Text>
            </TouchableOpacity>
          ) : t.free ? (
            <View style={[st.pill, { backgroundColor: colors.cardAlt, borderColor: colors.cardAlt }]} accessibilityLabel={`${t.title}: música livre, grátis`}>
              <Text numberOfLines={1} style={st.pillText}>Grátis</Text>
            </View>
          ) : (
            <TouchableOpacity style={st.pill} onPress={() => buy(t)} accessibilityLabel={inCart(t) ? `${t.title} está no carrinho. Abrir carrinho` : `Pôr ${t.title} no carrinho, ${brl(t.price)}`}>
              <Ionicons name={inCart(t) ? 'cart' : 'cart-outline'} size={13} color={colors.text} />
              <Text numberOfLines={1} style={st.pillText}>{inCart(t) ? 'No carrinho' : brl(t.price)}</Text>
            </TouchableOpacity>
          ))}
      </View>
    );
  };

  // A lista filtra com o texto "atrasado" um instante (useDeferredValue): a letra aparece na hora
  // no campo de busca, e a lista se atualiza logo depois, sem travar a digitação.
  const qLista = useDeferredValue(q);
  const term = qLista.trim().toLowerCase();
  // Digitou o nome de um estilo ("funk"): o botão do estilo acende e as músicas dele vêm primeiro.
  const estiloBuscado = genre ? null : estiloDoTermo(term);
  // Por estilo e, dentro de cada estilo, em ordem alfabética (busca sem acento, por todas as palavras).
  const gallery = useMemo(
    () => buscarNaGaleria(term).filter((t) => (!genre || t.genre === genre) && (!etq || temEtiqueta(state, 'music', t.id, etq))),
    [term, genre, etq, m.server, m.mine, m.acervo, etq ? state : null],
  );
  const mineBought = tracks.filter((t) => bought[t.id]);
  // "Curtidas": as músicas do coração, como uma playlist automática.
  const liked = favList('music').map((x) => x.id).filter((id) => trackById(id));
  const pl = openPl === 'curtidas' ? { id: 'curtidas', name: '❤️ Curtidas', tracks: liked, auto: true } : openPl ? m.playlists.find((p) => p.id === openPl) : null;

  return (
    <View>
      {/* Pesquisa no topo da página: pelo nome da música, do artista ou pelo estilo (abre a Galeria). */}
      <View style={st.search}>
        <Ionicons name="search-outline" size={17} color={colors.muted} />
        <TextInput value={q} onChangeText={(v) => (setQ(v), seg !== 'galeria' && v ? (setSeg('galeria'), setOpenPl(null)) : null)} onSubmitEditing={() => q.trim().length >= 2 && setBuscado({ termo: q.trim(), youtube: true })} placeholder="Pesquisar música pelo nome, artista ou estilo" placeholderTextColor={colors.muted} style={st.searchInput} returnKeyType="search" />
        {q ? (
          <TouchableOpacity onPress={() => setQ('')} accessibilityLabel="Limpar a pesquisa">
            <Ionicons name="close-circle" size={18} color={colors.muted} />
          </TouchableOpacity>
        ) : null}
      </View>
      {/* Um clipe que o Realyz indica: só uma linha com a fotinho (muda a cada vez). */}
      {!q.trim() ? <ClipeSugerido /> : null}
      {/* Plano: ouvir é grátis com propaganda; o Premium tira a propaganda (3 meses grátis). */}
      <View style={st.plan}>
        <Ionicons name={plan.on ? 'sparkles' : 'megaphone-outline'} size={18} color={colors.text} />
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={{ color: colors.text, fontWeight: '800', fontSize: 13.5 }}>{plan.on ? 'Premium ativo: sem propaganda' : 'Ouvindo grátis, com propaganda'}</Text>
          <Text style={{ color: colors.muted, fontSize: 12 }}>
            {plan.on
              ? plan.free
                ? `Grátis até ${new Date(plan.freeUntil).toLocaleDateString('pt-BR')}. Depois, ${brl(MUSIC_PLAN_PRICE)} por mês.`
                : `${brl(MUSIC_PLAN_PRICE)} por mês.`
              : `Uma propaganda a cada ${ADS_EVERY} músicas. Premium: ${MUSIC_PLAN_FREE_MONTHS} meses grátis, depois ${brl(MUSIC_PLAN_PRICE)} por mês.`}
          </Text>
        </View>
        <TouchableOpacity
          style={st.planBtn}
          onPress={() =>
            plan.on
              ? Alert.alert('Cancelar o Premium?', 'As propagandas voltam entre as músicas.', [{ text: 'Manter', style: 'cancel' }, { text: 'Cancelar plano', style: 'destructive', onPress: cancelar }])
              : Alert.alert('Premium sem propaganda', `Os ${MUSIC_PLAN_FREE_MONTHS} primeiros meses são gratuitos. Depois, ${brl(MUSIC_PLAN_PRICE)} por mês, e dá para cancelar quando quiser.`, [{ text: 'Agora não', style: 'cancel' }, { text: 'Começar grátis', onPress: assinar }])
          }
          accessibilityLabel={plan.on ? 'Cancelar o plano Premium' : 'Assinar o Premium com 3 meses grátis'}
        >
          <Text numberOfLines={1} style={{ color: colors.text, fontWeight: '800', fontSize: 12 }}>{plan.on ? 'Cancelar' : '3 meses grátis'}</Text>
        </TouchableOpacity>
      </View>

      <View style={{ flexDirection: 'row', marginBottom: 10 }}>
        {SEGS.map(([k, label]) => (
          <TouchableOpacity key={k} style={[st.seg, seg === k && st.segOn]} onPress={() => { setSeg(k); setOpenPl(null); }} accessibilityLabel={label}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[st.segText, seg === k && { color: colors.text, fontWeight: '800' }]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {seg === 'galeria' ? (
        <>
          {/* Enquanto digita: as músicas de fora (Apple) aparecem logo aqui embaixo, e as do Realyz depois. */}
          {buscado.termo && q.trim() ? <BuscaExterna termo={buscado.termo} youtube={buscado.youtube} /> : null}
          {/* Reels dos artistas: vídeos curtos com a música deles (quem tem pacote aparece mais). */}
          {!q.trim() ? <ReelsStrip title="Reels dos artistas" reels={reelsArtistas} /> : null}
          {/* As coleções de clipes da pessoa (tocar numa toca todos em sequência). */}
          {!q.trim() ? <MinhasColecoesClipes /> : null}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 8 }}>
            {[null, ...MUSIC_GENRES].map((g) => (
              <TouchableOpacity key={g || 'todos'} style={[st.chip, (genre || estiloBuscado) === g && st.chipOn]} onPress={() => (!g && estiloBuscado ? setQ('') : setGenre(g))}>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[st.chipText, (genre || estiloBuscado) === g && { color: '#fff' }]}>{g || 'Tudo'}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          {/* Pastas da pessoa (Treino, Carro, Para dormir…): favoritar já pergunta em qual guardar. */}
          <EtiquetaChips kind="music" value={etq} onChange={setEtq} />
          {!term && !genre && !etq ? (
            <>
              <ArtistaDestaque artistas={artistas} onAbrir={(a) => openArtist(a.nome, a.id)} />
              <Text style={st.h}>Artistas</Text>
              {/* Filtro pelo tipo de artista: só aparecem os tipos que os artistas escreveram. */}
              {[...new Set(artistas.flatMap((a) => a.tipos || []))].length > 1 ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 8 }}>
                  {[null, ...new Set(artistas.flatMap((a) => a.tipos || []))].map((t) => (
                    <TouchableOpacity key={t || 'todos'} style={[st.chip, tipoArt === t && st.chipOn]} onPress={() => setTipoArt(t)}>
                      <Text numberOfLines={1} style={[st.chipText, tipoArt === t && { color: '#fff' }]}>{t || 'Todos'}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              ) : null}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 6 }}>
                {[...artistas, ...[...new Set(tracks.filter((t) => !t.real).map((t) => t.artist))].filter((n) => !artistas.some((a) => a.nome === n)).map((n) => ({ id: null, nome: n, capaAlbum: (tracks.find((t) => t.artist === n && t.cover) || {}).cover }))].filter((a) => !tipoArt || (a.tipos || []).includes(tipoArt)).slice(0, 40).map((a) => (
                  <TouchableOpacity key={a.id || a.nome} style={st.artista} onPress={() => openArtist(a.nome, a.id)} accessibilityLabel={`Abrir a galeria de ${a.nome}`}>
                    <View style={st.artistaFoto}>
                      {a.foto || a.capaAlbum ? <Photo uri={a.foto || a.capaAlbum} style={StyleSheet.absoluteFill} /> : <Ionicons name="mic" size={28} color={colors.primary} />}
                    </View>
                    <Text style={st.artistaNome} numberOfLines={1}>{a.destaque ? '⭐ ' : ''}{a.nome}</Text>
                    {a.tipos && a.tipos.length ? <Text style={{ color: colors.muted, fontSize: 11 }} numberOfLines={1}>{a.tipos[0]}</Text> : a.musicas ? <Text style={{ color: colors.muted, fontSize: 11 }}>{a.musicas} música{a.musicas === 1 ? '' : 's'}</Text> : null}
                  </TouchableOpacity>
                ))}
              </ScrollView>
              {/* Convite para os músicos (no lugar da aba "Sou artista"). */}
              <PalcoAberto onPublicar={() => (setSeg('artista'), setOpenPl(null))} />
              {/* Poucas músicas de fora, pelos estilos que a pessoa mais ouve (o resto, só pela busca). */}
              <SugestoesExternas />
              <Text style={st.h}>Músicas</Text>
            </>
          ) : null}
          {gallery.slice(0, mostrar).map((t, i, l) =>
            !genre && (i === 0 || (l[i - 1].genre || 'Outros') !== (t.genre || 'Outros')) ? (
              <View key={'g-' + t.id}>
                <Text style={st.estilo}>{t.genre || 'Outros'}</Text>
                {Row({ t, list: gallery })}
              </View>
            ) : (
              Row({ t, list: gallery })
            ),
          )}
          {gallery.length > mostrar ? (
            <TouchableOpacity style={[st.chip, { alignSelf: 'center', marginVertical: 10 }]} onPress={() => setMostrar((n) => n + POR_VEZ)}>
              <Text style={st.chipText}>Mostrar mais músicas ({gallery.length - mostrar})</Text>
            </TouchableOpacity>
          ) : null}
          {!gallery.length ? <Text style={st.empty}>Nenhuma música encontrada no Realyz.</Text> : null}
          {gallery.some((t) => t.free) ? (
            // Créditos das músicas livres: em vez do paredão de nomes, um link que abre a lista (um artista por linha).
            <TouchableOpacity style={{ alignSelf: 'center', paddingVertical: 8 }} onPress={() => setCreditosOpen(true)} accessibilityLabel="Ver créditos e licenças das músicas livres">
              <Text style={{ color: colors.muted, fontSize: 12, textDecorationLine: 'underline' }}>Créditos e licenças{creditoLivre().length ? ` (${creditoLivre().length})` : ''}</Text>
            </TouchableOpacity>
          ) : null}
          <Modal visible={creditosOpen} animationType="slide" transparent onRequestClose={() => setCreditosOpen(false)}>
            <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }}>
              <View style={{ backgroundColor: colors.bg || '#fff', borderTopLeftRadius: 18, borderTopRightRadius: 18, maxHeight: '80%', padding: 16 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                  <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16, flex: 1 }}>Créditos e licenças</Text>
                  <TouchableOpacity onPress={() => setCreditosOpen(false)} accessibilityLabel="Fechar créditos">
                    <Ionicons name="close" size={24} color={colors.text} />
                  </TouchableOpacity>
                </View>
                <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 10 }}>Músicas livres do Acervo, com licença aberta (Creative Commons). Grátis para ouvir, não são vendidas.</Text>
                <ScrollView>
                  {creditoLivre().length ? creditoLivre().map((c) => (
                    <Text key={c} style={{ color: colors.text, fontSize: 13, paddingVertical: 6, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border || '#ddd' }}>{c}</Text>
                  )) : <Text style={{ color: colors.muted, fontSize: 13 }}>Músicas livres, com licença aberta.</Text>}
                </ScrollView>
              </View>
            </View>
          </Modal>
          <Text style={st.note}>Ouvir é livre. Quando uma música acaba, a próxima da lista começa sozinha. Para baixar, compre direto do artista.</Text>
        </>
      ) : null}

      {seg === 'playlists' ? (
        pl ? (
          <>
            <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }} onPress={() => setOpenPl(null)}>
              <Ionicons name="chevron-back" size={20} color={colors.text} />
              <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16, marginLeft: 4, flex: 1 }} numberOfLines={1}>{pl.name}</Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>{pl.tracks.length} músicas</Text>
            </TouchableOpacity>
            {pl.tracks.map(trackById).filter(Boolean).map((t) => (
              Row({ t, list: pl.tracks.map(trackById).filter(Boolean), extra: pl.auto ? null : (
                <TouchableOpacity style={st.iconBtn} onPress={() => togglePlaylistTrack(pl.id, t.id)} accessibilityLabel="Tirar da playlist">
                  <Ionicons name="remove-circle-outline" size={22} color={colors.muted} />
                </TouchableOpacity>
              ) })
            ))}
            {pl.tracks.length ? (
              <TouchableOpacity style={st.offBtn} onPress={() => (plan.on ? savePlaylistOffline(pl) : askPremium())} accessibilityLabel="Guardar a playlist para ouvir offline">
                <Ionicons name={plan.on && pl.tracks.every(isOffline) ? 'cloud-done' : 'cloud-download-outline'} size={16} color={colors.text} />
                <Text numberOfLines={1} style={st.pillText}>{plan.on && pl.tracks.every(isOffline) ? 'Playlist offline' : 'Ouvir offline'}</Text>
              </TouchableOpacity>
            ) : null}
            {!pl.tracks.length ? <Text style={st.empty}>{pl.auto ? 'Nenhuma música curtida ainda. Toque no coração de uma música (na Galeria ou no playerzinho) e ela aparece aqui.' : 'Playlist vazia. Na Galeria ou no playerzinho, toque no + de uma música para colocar aqui.'}</Text> : null}
            {pl.auto ? null : <TouchableOpacity style={{ paddingVertical: 14, alignItems: 'center' }} onPress={() => Alert.alert('Apagar a playlist?', pl.name, [{ text: 'Voltar', style: 'cancel' }, { text: 'Apagar', style: 'destructive', onPress: () => { removePlaylist(pl.id); setOpenPl(null); } }])}>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: colors.muted, fontWeight: '700' }}>Apagar playlist</Text>
            </TouchableOpacity>}
          </>
        ) : (
          <>
            <View style={{ flexDirection: 'row', marginBottom: 10 }}>
              <TextInput value={newPl} onChangeText={setNewPl} placeholder="Nome da nova playlist" placeholderTextColor={colors.muted} maxLength={30} style={[st.field, { flex: 1, marginTop: 0 }]} />
              <TouchableOpacity style={st.create} onPress={() => { const n = newPl.trim(); if (!n) return; createPlaylist(n); setNewPl(''); }} accessibilityLabel="Criar playlist">
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: '#fff', fontWeight: '800' }}>Criar</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={st.row} onPress={() => setOpenPl('curtidas')} accessibilityLabel="Abrir as músicas curtidas">
              <View style={[st.cover, { backgroundColor: '#FDE2E3' }]}><Ionicons name="heart" size={20} color="#E5484D" /></View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={{ color: colors.text, fontWeight: '800' }} numberOfLines={1}>Curtidas</Text>
                <Text style={{ color: colors.muted, fontSize: 12.5 }}>{liked.length} músicas</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </TouchableOpacity>
            {m.playlists.map((p) => (
              <TouchableOpacity key={p.id} style={st.row} onPress={() => setOpenPl(p.id)} accessibilityLabel={`Abrir a playlist ${p.name}`}>
                <View style={st.cover}><Ionicons name="musical-notes" size={20} color={colors.text} /></View>
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={{ color: colors.text, fontWeight: '800' }} numberOfLines={1}>{p.name}</Text>
                  <Text style={{ color: colors.muted, fontSize: 12.5 }}>{p.tracks.length} músicas</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.muted} />
              </TouchableOpacity>
            ))}
            {!m.playlists.length ? <Text style={st.empty}>Monte a sua playlist: crie uma acima e vá colocando músicas pelo + da Galeria. Ela fica guardada.</Text> : null}
          </>
        )
      ) : null}

      {seg === 'compradas' ? (
        <>
          {mineBought.map((t) => Row({ t, list: mineBought }))}
          {!mineBought.length ? <Text style={st.empty}>Você ainda não comprou músicas. As compradas ficam aqui para baixar e ouvir sem propaganda.</Text> : null}
        </>
      ) : null}

      {seg === 'offline' ? (
        <>
          {plan.on && off.allowed ? (
            <Text style={st.note}>Guardadas no seu celular: tocam sem internet e sem baixar de novo, enquanto o Premium estiver pago{plan.ate ? ` (até ${new Date(plan.ate).toLocaleDateString('pt-BR')})` : ''}. Abra o app com internet pelo menos 1 vez a cada {OFFLINE_CHECK_DAYS} dias para conferir o plano.</Text>
          ) : (
            <TouchableOpacity style={st.offLock} onPress={plan.on ? undefined : askPremium} activeOpacity={0.85}>
              <Ionicons name="lock-closed-outline" size={18} color={colors.text} />
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 13, flex: 1, marginLeft: 8 }}>
                {!plan.on
                  ? offList.length ? 'Suas músicas guardadas estão bloqueadas porque o Premium não está pago. Assine de novo e elas voltam a tocar, sem precisar baixar outra vez.' : 'Guardar músicas no celular é do Premium. Toque para começar grátis.'
                  : off.reason === 'relogio'
                  ? 'O relógio do celular está atrasado. Acerte a data e a hora para liberar as músicas guardadas.'
                  : `Conecte à internet para conferir o seu plano e liberar as músicas guardadas (o app confere pelo menos 1 vez a cada ${OFFLINE_CHECK_DAYS} dias).`}
              </Text>
            </TouchableOpacity>
          )}
          {offList.map((t) => Row({ t, list: offList }))}
          {!offList.length ? <Text style={st.empty}>Nenhuma música offline. Na Galeria ou numa playlist, toque na nuvem para guardar.</Text> : null}
        </>
      ) : null}

      {seg === 'artista' ? <ArtistArea /> : null}

      {/* Escolher a playlist da música */}
      <Modal visible={!!pickFor} transparent animationType="slide" onRequestClose={() => setPickFor(null)}><KeyboardLift style={{ flex: 1 }}>
        <TouchableOpacity style={{ flex: 1, backgroundColor: 'rgba(20,18,14,0.4)' }} activeOpacity={1} onPress={() => setPickFor(null)} />
        <View style={st.sheet}>
          <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16 }} numberOfLines={1}>Adicionar "{pickFor ? pickFor.title : ''}"</Text>
          {m.playlists.map((p) => {
            const inIt = pickFor && p.tracks.includes(pickFor.id);
            return (
              <TouchableOpacity key={p.id} style={st.sheetRow} onPress={() => togglePlaylistTrack(p.id, pickFor.id)}>
                <Ionicons name={inIt ? 'checkbox' : 'square-outline'} size={21} color={inIt ? colors.primary : colors.muted} />
                <Text style={{ color: colors.text, fontWeight: '700', marginLeft: 10, flex: 1 }} numberOfLines={1}>{p.name}</Text>
                <Text style={{ color: colors.muted, fontSize: 12 }}>{p.tracks.length}</Text>
              </TouchableOpacity>
            );
          })}
          <View style={{ flexDirection: 'row', marginTop: 12 }}>
            <TextInput value={newPl} onChangeText={setNewPl} placeholder="Nova playlist" placeholderTextColor={colors.muted} maxLength={30} style={[st.field, { flex: 1, marginTop: 0 }]} />
            <TouchableOpacity style={st.create} onPress={() => { const n = newPl.trim(); if (!n || !pickFor) return; const p = createPlaylist(n); togglePlaylistTrack(p.id, pickFor.id); setNewPl(''); }}>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: '#fff', fontWeight: '800' }}>Criar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardLift></Modal>

      {/* Propaganda entre as músicas (só para quem ouve grátis) */}
      <Modal visible={!!ad} transparent animationType="fade" onRequestClose={() => {}}><KeyboardLift style={{ flex: 1 }}>
        <View style={{ flex: 1, backgroundColor: 'rgba(20,18,14,0.75)', justifyContent: 'center', padding: 24 }}>
          {adArt ? (
            <View style={{ backgroundColor: colors.card, borderRadius: 22, padding: 20, alignItems: 'center' }}>
              <Text style={{ color: colors.muted, fontWeight: '800', fontSize: 11, letterSpacing: 1 }}>PUBLICIDADE · ARTISTA EM DESTAQUE</Text>
              <View style={{ width: 132, height: 132, borderRadius: 16, overflow: 'hidden', marginVertical: 12, backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center' }}>
                {adArt.faixa.albumCover || adArt.faixa.cover || adArt.foto ? <Photo uri={cheio(adArt.faixa.albumCover || adArt.faixa.cover || adArt.foto)} style={StyleSheet.absoluteFill} /> : <Ionicons name="musical-notes" size={44} color={colors.primary} />}
              </View>
              <Text style={{ color: colors.text, fontWeight: '800', fontSize: 17, textAlign: 'center' }} numberOfLines={1}>{adArt.faixa.title}</Text>
              <Text style={{ color: colors.muted, fontSize: 13.5, textAlign: 'center', marginTop: 2 }} numberOfLines={1}>{adArt.artista}</Text>
              {/* Botão principal: o que o artista escolheu (comprar ou ver a página). */}
              {[adArt.cta === 'pagina' ? 'pagina' : 'comprar', adArt.cta === 'pagina' ? 'comprar' : 'pagina'].map((k, i) => (
                <TouchableOpacity
                  key={k}
                  style={[i === 0 ? st.planBtn : st.chip, { marginTop: i === 0 ? 14 : 8, marginLeft: 0, marginRight: 0, alignSelf: 'stretch', alignItems: 'center' }]}
                  onPress={() => {
                    api('POST', `/artistas/anuncio/${adArt.artistaId}/clique`).catch(() => {});
                    const an = adArt;
                    fimDoAnuncio();
                    if (k === 'comprar') buy({ id: 'srv_' + an.faixa.id, price: an.faixa.price, title: an.faixa.title, artist: an.artista });
                    else openArtist(an.artista, an.artistaId);
                  }}>
                  <Text numberOfLines={1} style={{ color: colors.text, fontWeight: '800', fontSize: 13 }}>{k === 'comprar' ? `Comprar esta música · ${brl(adArt.faixa.price)}` : 'Conferir a página do artista'}</Text>
                </TouchableOpacity>
              ))}
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
                <Text style={{ color: colors.muted, fontSize: 12.5 }}>Sua música começa em {left} s</Text>
                {adPassou >= 5 ? (
                  <TouchableOpacity onPress={fimDoAnuncio} style={{ marginLeft: 12 }}>
                    <Text style={{ color: colors.text, fontWeight: '800', fontSize: 12.5 }}>Pular ›</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          ) : adCasa ? (
            <View style={{ backgroundColor: '#0B0D1A', borderRadius: 22, padding: 22, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(245,197,66,0.45)' }}>
              <Text style={{ color: 'rgba(255,255,255,0.6)', fontWeight: '800', fontSize: 11, letterSpacing: 1 }}>REALYZ</Text>
              <Ionicons name="star" size={46} color="#F5C542" style={{ marginVertical: 10 }} />
              <Text style={{ color: '#F5C542', fontWeight: '900', fontSize: 22, textAlign: 'center' }}>Realyz Premium</Text>
              <Text style={{ color: '#fff', fontSize: 14, textAlign: 'center', marginTop: 6 }}>Som sem corte. Offline, no carro, no paredão e na TV.</Text>
              <TouchableOpacity style={{ marginTop: 16, backgroundColor: '#F5C542', borderRadius: 14, paddingVertical: 12, alignSelf: 'stretch', alignItems: 'center' }} onPress={() => { assinar(); fimDoAnuncio(); }}>
                <Text numberOfLines={1} style={{ color: '#0B0D1A', fontWeight: '900', fontSize: 14 }}>Assine já</Text>
              </TouchableOpacity>
              {/* Sem botão de pular: o comercial do Premium é obrigatório para quem ouve grátis. */}
              <Text style={{ color: 'rgba(255,255,255,0.65)', fontSize: 12.5, marginTop: 12 }}>Sua música começa em {left} s</Text>
            </View>
          ) : (
          <View style={{ backgroundColor: colors.card, borderRadius: 22, padding: 20, alignItems: 'center' }}>
            <Text style={{ color: colors.muted, fontWeight: '800', fontSize: 11, letterSpacing: 1 }}>PROPAGANDA</Text>
            <Ionicons name="megaphone" size={40} color={colors.primary} style={{ marginVertical: 10 }} />
            <Text style={{ color: colors.text, fontWeight: '800', fontSize: 17, textAlign: 'center' }}>Sua marca toca aqui</Text>
            <Text style={{ color: colors.muted, fontSize: 13, textAlign: 'center', marginTop: 4 }}>Anuncie entre as músicas do Realyz e fale com quem está ouvindo agora.</Text>
            <Text style={{ color: colors.text, fontWeight: '800', marginTop: 14 }}>Sua música começa em {left} s</Text>
            <TouchableOpacity style={[st.planBtn, { marginTop: 12 }]} onPress={() => { assinar(); setLeft(0); }}>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: colors.text, fontWeight: '800', fontSize: 12.5 }}>Tirar as propagandas · {MUSIC_PLAN_FREE_MONTHS} meses grátis</Text>
            </TouchableOpacity>
          </View>
          )}
        </View>
      </KeyboardLift></Modal>
    </View>
  );
}

// Publicar um Reel de artista: vídeo curto (em pé) com o botão "Comprar a música".
function ReelDoArtista({ minhas = [] }) {
  const [video, setVideo] = useState(null);
  const [faixa, setFaixa] = useState(null);
  const [legenda, setLegenda] = useState('');
  const [enviando, setEnviando] = useState(false);
  if (!minhas.length) return null;
  const escolher = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return Alert.alert('Permissão necessária', 'Autorize o Realyz a ver seus vídeos.');
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'], videoMaxDuration: 90, quality: 1 });
      const a = !r.canceled && r.assets && r.assets[0];
      if (a) setVideo(a.uri);
    } catch (e) {
      Alert.alert('Vídeo', e.message || 'Não deu para abrir os vídeos.');
    }
  };
  const t = minhas.find((x) => x.id === faixa) || minhas[0];
  const publicar = () => {
    if (!video) return Alert.alert('Falta o vídeo', 'Escolha o vídeo do Reel (em pé, até 90 s).');
    setEnviando(true);
    publicarReel({ id: 'rl-' + Date.now(), video, title: legenda.trim(), cta: { tipo: 'musica', trackId: String(t.id).replace(/^srv_/, ''), nome: t.title, preco: t.price, artista: t.artist } }, 'musica')
      .then(() => (setVideo(null), setLegenda(''), Alert.alert('Reel publicado ✅', 'Ele já aparece em "Reels dos artistas", nas Músicas, com o botão para comprar a sua música.')))
      .catch((e) => Alert.alert('Reel não publicado', e.message))
      .finally(() => setEnviando(false));
  };
  return (
    <View style={[st.plan, { flexDirection: 'column', alignItems: 'stretch', marginTop: 10 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Ionicons name="film-outline" size={18} color={colors.text} />
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={{ color: colors.text, fontWeight: '800', fontSize: 13.5 }}>Reel do artista</Text>
          <Text style={{ color: colors.muted, fontSize: 12 }}>Vídeo curto nas Músicas, com o botão para comprar a sua música</Text>
        </View>
      </View>
      <TouchableOpacity style={[st.chip, { alignSelf: 'flex-start', marginTop: 8 }]} onPress={escolher} disabled={enviando}>
        <Text numberOfLines={1} style={st.chipText}>{video ? 'Vídeo escolhido ✓ (trocar)' : 'Escolher vídeo'}</Text>
      </TouchableOpacity>
      <Text style={{ color: colors.muted, fontSize: 12, marginTop: 6 }}>Música do botão</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 4 }}>
        {minhas.map((x) => (
          <TouchableOpacity key={x.id} style={[st.chip, t.id === x.id && st.chipOn]} onPress={() => setFaixa(x.id)}>
            <Text numberOfLines={1} style={[st.chipText, t.id === x.id && { color: '#fff' }]}>{x.title}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <TextInput value={legenda} onChangeText={setLegenda} placeholder="Legenda (ex.: Lançamento hoje! 🔥)" placeholderTextColor={colors.muted} maxLength={150} style={st.field} />
      <TouchableOpacity style={[st.planBtn, { marginTop: 10, marginLeft: 0, alignItems: 'center' }]} onPress={publicar} disabled={enviando}>
        <Text style={{ color: colors.text, fontWeight: '800' }}>{enviando ? 'Enviando o vídeo…' : 'Publicar Reel'}</Text>
      </TouchableOpacity>
    </View>
  );
}

// Pacote do artista (opcional): divulgação para ficar conhecido. Publicar e vender é grátis.
function PacoteArtista({ minhas = [] }) {
  const [tabela, setTabela] = useState([]);
  const [meu, setMeu] = useState(null);
  const [aberto, setAberto] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => {
    api('GET', '/artistas/pacotes').then((r) => setTabela(r.pacotes || [])).catch(() => {});
    api('GET', '/artistas/eu/pacote').then((r) => setMeu(r.pacote)).catch(() => {});
  }, []);
  const reais = (v) => 'R$ ' + Number(v).toFixed(2).replace('.', ',');
  const ativo = meu && meu.status !== 'vencido';
  const contratar = (p) =>
    Alert.alert(`Pacote ${p.nome}`, `${reais(p.valor)} por mês, pagos da sua carteira agora. Renova sozinho todo mês; dá para cancelar quando quiser.`, [
      { text: 'Agora não', style: 'cancel' },
      {
        text: 'Contratar',
        onPress: () => {
          setOcupado(true);
          api('POST', '/artistas/eu/pacote', { pacote: p.id })
            .then((r) => (setMeu(r.pacote), Alert.alert('Pacote ativo ✅', `Você já aparece em destaque nas Músicas.`)))
            .catch((e) => Alert.alert('Não foi possível contratar', /saldo/i.test(e.message) ? 'Saldo insuficiente na carteira. Coloque saldo pelo Pix e tente de novo.' : e.message))
            .finally(() => setOcupado(false));
        },
      },
    ]);
  const cancelar = () =>
    api('POST', '/artistas/eu/pacote/cancelar').then((r) => (setMeu(r.pacote), Alert.alert('Pacote cancelado', 'Ele vale até o fim do mês já pago e não renova mais.'))).catch((e) => Alert.alert('Erro', e.message));
  return (
    <View style={[st.plan, { flexDirection: 'column', alignItems: 'stretch', marginTop: 10 }]}>
      <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center' }} onPress={() => setAberto(!aberto)} accessibilityLabel="Pacote do artista">
        <Ionicons name="megaphone-outline" size={18} color={colors.text} />
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={{ color: colors.text, fontWeight: '800', fontSize: 13.5 }}>{ativo ? `Pacote ${meu.nome} ${meu.status === 'ativo' ? 'ativo' : 'até ' + new Date(meu.ate).toLocaleDateString('pt-BR')}` : 'Pacote do artista (opcional)'}</Text>
          <Text style={{ color: colors.muted, fontSize: 12 }}>{ativo ? `Renova em ${new Date(meu.ate).toLocaleDateString('pt-BR')}` : 'Apareça em destaque e fique conhecido pelo público'}</Text>
        </View>
        <Ionicons name={aberto ? 'chevron-up' : 'chevron-down'} size={18} color={colors.muted} />
      </TouchableOpacity>
      {aberto ? (
        <View style={{ marginTop: 10 }}>
          {tabela.map((p) => {
            const meuEsse = ativo && meu.pacote === p.id && meu.status === 'ativo';
            return (
              <View key={p.id} style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10, marginTop: 6 }}>
                <Text style={{ color: colors.text, fontWeight: '800' }}>{p.nome} · {reais(p.valor)}/mês</Text>
                {p.itens.map((i) => (
                  <Text key={i} style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>• {i}</Text>
                ))}
                <TouchableOpacity style={[st.chip, { alignSelf: 'flex-start', marginTop: 8 }, meuEsse && st.chipOn]} disabled={ocupado || meuEsse} onPress={() => contratar(p)}>
                  <Text numberOfLines={1} style={[st.chipText, meuEsse && { color: '#fff' }]}>{meuEsse ? 'Seu pacote' : ativo ? 'Trocar para este' : 'Contratar'}</Text>
                </TouchableOpacity>
              </View>
            );
          })}
          {ativo ? <BoostEAnuncio meu={meu} setMeu={setMeu} minhas={minhas} /> : null}
          {ativo && meu.status === 'ativo' ? (
            <TouchableOpacity onPress={cancelar} style={{ marginTop: 10 }}>
              <Text style={{ color: colors.muted, fontSize: 12, textDecorationLine: 'underline' }}>Cancelar a renovação</Text>
            </TouchableOpacity>
          ) : null}
          <Text style={{ color: colors.muted, fontSize: 11.5, marginTop: 10 }}>Publicar e vender músicas continua grátis: o Realyz só soma R$ 0,99 em cada venda.</Text>
        </View>
      ) : null}
    </View>
  );
}

// Com o pacote: horários de boost (pico) e o anúncio (música, trecho e botão), com os números.
function BoostEAnuncio({ meu, setMeu, minhas }) {
  const b = meu.boost || { horas: [], max: 0 };
  const an = meu.anuncio || {};
  const [horas, setHoras] = useState(b.horas || []);
  const [faixa, setFaixa] = useState(an.trackId || null);
  const [inicio, setInicio] = useState(an.inicio || 0);
  const [cta, setCta] = useState(an.cta || 'comprar');
  const [salvando, setSalvando] = useState(false);
  const alternar = (h) =>
    setHoras((l) => (l.includes(h) ? l.filter((x) => x !== h) : l.length >= b.max ? (Alert.alert('Limite do pacote', `O pacote ${meu.nome} tem ${b.max} horas de boost por dia.`), l) : [...l, h].sort((x, y) => x - y)));
  const salvar = async () => {
    setSalvando(true);
    try {
      await api('PUT', '/artistas/eu/pacote/horarios', { horas });
      const r = await api('PUT', '/artistas/eu/pacote/anuncio', { trackId: faixa ? String(faixa).replace(/^srv_/, '') : undefined, inicio, cta });
      setMeu(r.pacote);
      Alert.alert('Salvo ✅', horas.length ? `Boost às ${horas.map((h) => h + 'h').join(', ')} (horário de Brasília).` : 'Anúncio salvo. Escolha os horários de pico para o boost.');
    } catch (e) {
      Alert.alert('Não foi possível salvar', e.message);
    } finally {
      setSalvando(false);
    }
  };
  // Horários de pico sugeridos (quando mais gente ouve música).
  const PICO = [7, 8, 12, 13, 18, 19, 20, 21, 22];
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10, marginTop: 10 }}>
      <Text style={{ color: colors.text, fontWeight: '800' }}>🚀 Boost · {horas.length}/{b.max} horas por dia</Text>
      <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>Nessas horas você vem em 1º lugar nas Músicas e o seu anúncio toca antes dos outros. Os dourados são horários de pico.</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>
        {Array.from({ length: 24 }, (_, h) => {
          const on = horas.includes(h);
          return (
            <TouchableOpacity key={h} onPress={() => alternar(h)} style={{ width: '16.66%', padding: 2 }}>
              <View style={{ paddingVertical: 7, borderRadius: 8, alignItems: 'center', backgroundColor: on ? colors.text : PICO.includes(h) ? '#F5E6B8' : colors.cardAlt }}>
                <Text style={{ fontSize: 12, fontWeight: '800', color: on ? '#fff' : colors.text }}>{h}h</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={{ color: colors.text, fontWeight: '800', marginTop: 14 }}>📣 Seu anúncio nos intervalos</Text>
      <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>Um trecho de até 30 s da sua música toca entre as músicas de quem ouve grátis, com o botão que você escolher.</Text>
      {minhas.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 6 }}>
          {minhas.map((t) => {
            const id = String(t.id).replace(/^srv_/, '');
            const on = String(faixa || '').replace(/^srv_/, '') === id;
            return (
              <TouchableOpacity key={t.id} style={[st.chip, on && st.chipOn]} onPress={() => setFaixa(id)}>
                <Text numberOfLines={1} style={[st.chipText, on && { color: '#fff' }]}>{t.title}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      ) : (
        <Text style={{ color: colors.muted, fontSize: 12, marginTop: 6 }}>Publique uma música para ela virar o seu anúncio.</Text>
      )}
      <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>O trecho começa em</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 }}>
        {[0, 15, 30, 45, 60, 90].map((sg) => (
          <TouchableOpacity key={sg} style={[st.chip, inicio === sg && st.chipOn]} onPress={() => setInicio(sg)}>
            <Text style={[st.chipText, inicio === sg && { color: '#fff' }]}>{sg === 0 ? 'Início' : `${Math.floor(sg / 60)}:${String(sg % 60).padStart(2, '0')}`}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>Botão principal</Text>
      <View style={{ flexDirection: 'row', marginTop: 4 }}>
        {[['comprar', 'Compre aqui'], ['pagina', 'Confira minha página']].map(([k, l]) => (
          <TouchableOpacity key={k} style={[st.chip, cta === k && st.chipOn]} onPress={() => setCta(k)}>
            <Text numberOfLines={1} style={[st.chipText, cta === k && { color: '#fff' }]}>{l}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text style={{ color: colors.muted, fontSize: 12, marginTop: 8 }}>Seu anúncio: {an.vistos || 0} vezes tocado · {an.cliques || 0} cliques</Text>
      <TouchableOpacity style={[st.planBtn, { marginTop: 10, marginLeft: 0, alignItems: 'center' }]} onPress={salvar} disabled={salvando}>
        <Text style={{ color: colors.text, fontWeight: '800' }}>{salvando ? 'Salvando…' : 'Salvar boost e anúncio'}</Text>
      </TouchableOpacity>
    </View>
  );
}

// Área do artista: publicar música à venda e ver o que já vendeu.
function ArtistArea() {
  const { state } = useStore();
  const m = useMusic();
  const [f, setF] = useState({ title: '', genre: null, price: String(MUSIC_ARTIST_SUGGESTED.toFixed(2)).replace('.', ','), url: '', album: '', albumYear: '', albumCover: null, descricao: '', letra: '' });
  // Álbuns que eu já publiquei (para escolher em vez de digitar de novo).
  const meusAlbuns = [...new Set((m.server || []).filter((t) => state.user && t.artistId === state.user.serverId && t.album).map((t) => t.album))];
  const [capaSubindo, setCapaSubindo] = useState(false);
  const escolherCapa = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return Alert.alert('Permissão necessária', 'Autorize o Realyz a ver suas fotos.');
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.9 });
      const a = !res.canceled && res.assets && res.assets[0];
      if (!a) return;
      setCapaSubindo(true);
      const url = await uploadMedia(a.uri, 'image/jpeg');
      setF((x) => ({ ...x, albumCover: url }));
    } catch (e) {
      Alert.alert('Capa não enviada', e.message || 'Tente de novo.');
    } finally {
      setCapaSubindo(false);
    }
  };
  // O artista digita quanto quer receber; o cliente paga isso + R$ 0,99 do Realyz.
  const mine = Number(String(f.price).replace(',', '.')) || 0;
  // Enviar a música do celular (MP3, M4A ou WAV/FLAC/AIFF de estúdio) para o servidor do Realyz.
  const [enviando, setEnviando] = useState(false);
  // A música é publicada pela página do artista (como as rádios), não pelo perfil social.
  const { paginas } = usePublicarComo(!!(state.user && state.user.serverId));
  const [paginaId, setPaginaId] = useState(null);
  const paginaEscolhida = paginaId || (paginas[0] && paginas[0].id) || null;
  // Dois jeitos de pôr a música: importar o arquivo do celular/computador (padrão) ou colar um link.
  const [origem, setOrigem] = useState('arquivo');
  const [arquivoNome, setArquivoNome] = useState('');
  const escolherAudio = async () => {
    if (!(state.user && state.user.serverId)) return Alert.alert('Entre na sua conta', 'Para importar o arquivo da música, entre com a sua conta do Realyz.');
    try {
      const r = await DocumentPicker.getDocumentAsync({ type: ['audio/*', 'application/octet-stream'], copyToCacheDirectory: true });
      if (r.canceled || !r.assets || !r.assets[0]) return;
      // Qualquer formato de áudio: MP3 e M4A ficam como estão; WAV, FLAC, AIFF, OGG, OPUS, WMA e
      // outros o servidor converte para um formato leve, com qualidade alta, que toca em todo celular.
      const a = r.assets[0];
      const ext = String(a.name || a.uri || '').toLowerCase().split('.').pop();
      const porExt = { wav: 'audio/wav', wave: 'audio/wav', flac: 'audio/flac', aif: 'audio/aiff', aiff: 'audio/aiff', aifc: 'audio/aiff', m4a: 'audio/mp4', mp4: 'audio/mp4', mp3: 'audio/mpeg', aac: 'audio/aac', ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/opus', webm: 'audio/webm', wma: 'audio/x-ms-wma', amr: 'audio/amr', '3gp': 'audio/3gpp', caf: 'audio/x-caf' }[ext];
      const tipoOk = a.mimeType && /^audio\//.test(a.mimeType) && a.mimeType !== 'audio/*';
      const mime = porExt || (tipoOk ? a.mimeType : null);
      if (!mime) return Alert.alert('Formato não aceito', 'Escolha um arquivo de áudio (MP3, M4A, WAV, FLAC, AIFF, OGG, OPUS, WMA…).');
      setEnviando(true);
      setArquivoNome(a.name || 'música');
      const url = await uploadMedia(a.uri, mime, 'musica');
      setF((x) => ({ ...x, url }));
    } catch (e) {
      setArquivoNome('');
      Alert.alert('Áudio não enviado', e.message || 'Tente de novo.');
    } finally {
      setEnviando(false);
    }
  };
  const price = priceFor(mine);
  const publish = () => {
    if (!f.title.trim()) return Alert.alert('Falta o nome', 'Escreva o nome da música.');
    const mod = moderateText(f.title);
    if (mod && mod.ok === false) return Alert.alert('Nome não aceito', 'O nome da música não passou na moderação do Realyz.');
    if (enviando) return Alert.alert('Aguarde', 'O arquivo da música ainda está sendo enviado.');
    if (!f.genre) return Alert.alert('Escolha o estilo', 'Toque no estilo da música (Sertanejo, Funk, Rock…). É ele que coloca a sua música no lugar certo do acervo, para ela não se perder no meio das outras.');
    if (!f.url) return Alert.alert('Falta a música', origem === 'arquivo' ? 'Importe o arquivo de áudio da música.' : 'Cole o link do áudio.');
    const bad = /^https?:\/\/[^/]+\/media\//.test(f.url) ? null : checkUrl(f.url);
    if (bad) return Alert.alert('Confira o endereço do áudio', bad);
    if (mine < MUSIC_ARTIST_MIN) return Alert.alert('Valor', `O mínimo para você receber é ${brl(MUSIC_ARTIST_MIN)} por música.`);
    // Conta ligada ao servidor: a música vai para a Galeria de todo mundo e as vendas caem no saldo de verdade.
    if (state.user && state.user.serverId) {
      if (!paginaEscolhida) return Alert.alert('Crie a sua página de artista', 'A música é publicada pela sua página de artista, não pelo perfil pessoal. Crie a página em Perfil › Páginas (ex.: o seu nome artístico) e volte aqui.');
      return publishServerTrack({ paginaId: paginaEscolhida, title: f.title.trim(), genre: f.genre, artistValue: mine, url: f.url.trim(), cover: f.albumCover, album: f.album.trim(), albumCover: f.albumCover, albumYear: f.albumYear, descricao: f.descricao.trim(), letra: f.letra.trim() })
        .then(() => {
          // Continua no mesmo álbum, para publicar a próxima faixa dele.
          setF({ ...f, title: '', url: '', descricao: '', letra: '' });
          setArquivoNome('');
          Alert.alert('Música publicada ✅', `Ela já está na Galeria do Realyz. A cada venda, você recebe ${brl(mine)} e o cliente paga ${brl(price)}.`);
        })
        .catch((e) => Alert.alert('Música não publicada', e.message));
    }
    publishTrack({ title: f.title.trim(), artist: state.user.name, genre: f.genre, price, url: f.url });
    setF({ title: '', genre: f.genre, price: f.price, url: '' });
    Alert.alert('Música publicada ✅', `Ela já está na Galeria para todo mundo ouvir. A cada venda, você recebe ${brl(mine)} e o cliente paga ${brl(price)}.`);
  };
  return (
    <View>
      <View style={st.plan}>
        <Ionicons name="cash-outline" size={18} color={colors.text} />
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={{ color: colors.text, fontWeight: '800', fontSize: 13.5 }}>{m.sales} venda{m.sales === 1 ? '' : 's'} · {brl(m.earned)} para você</Text>
          <Text style={{ color: colors.muted, fontSize: 12 }}>Você recebe 100% do seu valor. O Realyz soma só {brl(MUSIC_FEE)} por download.</Text>
        </View>
      </View>
      {state.user && state.user.serverId ? <PacoteArtista minhas={(m.server || []).filter((t) => t.artistId === state.user.serverId)} /> : null}
      {state.user && state.user.serverId ? <ReelDoArtista minhas={(m.server || []).filter((t) => t.artistId === state.user.serverId)} /> : null}
      <Text style={st.h}>Publicar música</Text>
      {state.user && state.user.serverId ? (
        paginas.length ? (
          <View>
            <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>Publicar pela página</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 6 }}>
              {paginas.map((p) => (
                <TouchableOpacity key={p.id} style={[st.chip, paginaEscolhida === p.id && st.chipOn]} onPress={() => setPaginaId(p.id)}>
                  <Text numberOfLines={1} style={[st.chipText, paginaEscolhida === p.id && { color: '#fff' }]}>{p.name || p.nome}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        ) : (
          <Text style={{ color: colors.muted, fontSize: 12.5, marginTop: 4, marginBottom: 4 }}>Para publicar, crie a sua página de artista em Perfil › Páginas (ex.: o seu nome artístico). A música sai pela página, não pelo perfil pessoal.</Text>
        )
      ) : null}
      <TextInput value={f.title} onChangeText={(t) => setF({ ...f, title: t })} placeholder="Nome da música" placeholderTextColor={colors.muted} maxLength={50} style={st.field} />
      {/* Estilo obrigatório: classifica a música no acervo (Galeria por estilo). */}
      <Text style={{ color: f.genre ? colors.muted : '#A8843A', fontSize: 12, fontWeight: '700', marginTop: 10 }}>{f.genre ? `Estilo: ${f.genre}` : 'Estilo da música (obrigatório)'}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 8 }}>
        {MUSIC_GENRES.map((g) => (
          <TouchableOpacity key={g} style={[st.chip, f.genre === g && st.chipOn]} onPress={() => setF({ ...f, genre: g })}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[st.chipText, f.genre === g && { color: '#fff' }]}>{g}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      {/* Como pôr a música: importar o arquivo (padrão) ou colar um link. */}
      <View style={st.origemAbas}>
        {[['arquivo', 'Importar arquivo', 'cloud-upload-outline'], ['link', 'Colar link', 'link-outline']].map(([k, label, icon]) => (
          <TouchableOpacity key={k} style={[st.origemAba, origem === k && st.origemAbaOn]} onPress={() => { if (k !== origem) { setOrigem(k); setArquivoNome(''); setF((x) => ({ ...x, url: '' })); } }} accessibilityLabel={label}>
            <Ionicons name={icon} size={15} color={origem === k ? colors.text : colors.muted} />
            <Text numberOfLines={1} style={[st.origemAbaTxt, origem === k && { color: colors.text }]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {origem === 'arquivo' ? (
        <TouchableOpacity style={st.importar} onPress={escolherAudio} disabled={enviando} accessibilityLabel="Importar arquivo de áudio">
          <Ionicons name={enviando ? 'hourglass-outline' : f.url ? 'checkmark-circle' : 'musical-notes-outline'} size={26} color={f.url && !enviando ? '#16A34A' : colors.primary} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text numberOfLines={1} style={st.importarTit}>{enviando ? 'Enviando o arquivo…' : f.url ? arquivoNome || 'Arquivo enviado' : 'Escolher arquivo de áudio'}</Text>
            <Text numberOfLines={1} style={st.importarSub}>{f.url && !enviando ? 'Toque para trocar' : 'MP3, M4A, WAV, FLAC, AIFF, OGG, OPUS, WMA'}</Text>
          </View>
        </TouchableOpacity>
      ) : (
        <TextInput value={f.url} onChangeText={(t) => setF({ ...f, url: t })} placeholder="Link do áudio (ex.: https://…/musica.mp3)" placeholderTextColor={colors.muted} autoCapitalize="none" keyboardType="url" style={[st.field, { marginTop: 0 }]} />
      )}
      {state.user && state.user.serverId ? (
        <View style={{ marginTop: 4 }}>
          {/* Álbum (opcional): as faixas do mesmo álbum aparecem juntas, com a capa, na sua galeria. */}
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <TouchableOpacity style={st.capaAlbum} onPress={escolherCapa} accessibilityLabel="Escolher a capa do álbum ou da música">
              {f.albumCover ? <Photo uri={f.albumCover} style={StyleSheet.absoluteFill} /> : <Ionicons name={capaSubindo ? 'hourglass-outline' : 'image-outline'} size={22} color={colors.muted} />}
            </TouchableOpacity>
            <View style={{ flex: 1, marginLeft: 10 }}>
              <TextInput value={f.album} onChangeText={(t) => setF({ ...f, album: t })} placeholder="Álbum (deixe vazio para single)" placeholderTextColor={colors.muted} maxLength={80} style={[st.field, { marginTop: 0 }]} />
              <TextInput value={f.albumYear} onChangeText={(t) => setF({ ...f, albumYear: t.replace(/\D/g, '').slice(0, 4) })} placeholder="Ano" placeholderTextColor={colors.muted} keyboardType="number-pad" style={[st.field, { width: 90, marginTop: 6 }]} />
            </View>
          </View>
          {meusAlbuns.length ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 6 }}>
              {meusAlbuns.map((a) => (
                <TouchableOpacity key={a} style={[st.chip, f.album === a && st.chipOn]} onPress={() => setF({ ...f, album: f.album === a ? '' : a })}>
                  <Text numberOfLines={1} style={[st.chipText, f.album === a && { color: '#fff' }]}>{a}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          ) : null}
          <Text style={{ color: colors.muted, fontSize: 11.5, marginTop: 2 }}>Capa quadrada. Mesma capa e ano valem para todas as músicas do álbum.</Text>
          {/* Descrição e letra: aparecem no "Ver letra" do player para quem ouve. */}
          <TextInput value={f.descricao} onChangeText={(t) => setF({ ...f, descricao: t })} placeholder="Descrição (sobre a música, créditos, participações)" placeholderTextColor={colors.muted} multiline maxLength={1000} style={[st.field, { minHeight: 60, textAlignVertical: 'top' }]} />
          <TextInput value={f.letra} onChangeText={(t) => setF({ ...f, letra: t })} placeholder="Letra da música (opcional, só de música sua)" placeholderTextColor={colors.muted} multiline maxLength={8000} style={[st.field, { minHeight: 110, textAlignVertical: 'top' }]} />
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
        <Text style={{ color: colors.text, fontWeight: '700' }}>Você recebe R$</Text>
        <TextInput value={f.price} onChangeText={(t) => setF({ ...f, price: t })} keyboardType="decimal-pad" maxLength={6} style={[st.field, { width: 84, marginTop: 0, marginLeft: 8, textAlign: 'center' }]} />
        <Text style={{ color: colors.muted, fontSize: 12.5, marginLeft: 10, flex: 1 }}>O cliente paga {brl(price)}.</Text>
      </View>
      <TouchableOpacity style={[st.create, { marginLeft: 0, marginTop: 12, minHeight: 46 }]} onPress={publish} accessibilityLabel="Publicar música">
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: '#fff', fontWeight: '800' }}>Publicar e pôr à venda</Text>
      </TouchableOpacity>
      <Text style={st.note}>A música entra na Galeria para ouvir com propaganda. O download só é liberado para quem comprar.</Text>
      {state.user && state.user.serverId ? <ArtistaPaginaEditor userId={state.user.serverId} nome={state.user.name} /> : null}

      {m.mine.length ? <Text style={st.h}>Minhas músicas</Text> : null}
      {m.mine.map((t) => (
        <View key={t.id} style={st.row}>
          {t.cover ? <Photo uri={t.cover} style={st.cover} fallback={t.emoji} /> : <EstiloIcone genero={t.genre} />}
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={{ color: colors.text, fontWeight: '800' }} numberOfLines={1}>{t.title}</Text>
            <Text style={{ color: colors.muted, fontSize: 12.5 }} numberOfLines={1}>{t.genre} · {brl(t.price)}</Text>
          </View>
          <TouchableOpacity style={st.pill} onPress={() => registerSale(t.price)} accessibilityLabel="Simular uma venda desta música">
            <Text numberOfLines={1} style={st.pillText}>Simular venda</Text>
          </TouchableOpacity>
          <TouchableOpacity style={st.iconBtn} onPress={() => Alert.alert('Tirar a música?', t.title, [{ text: 'Voltar', style: 'cancel' }, { text: 'Tirar', style: 'destructive', onPress: () => removeTrack(t.id) }])} accessibilityLabel="Tirar a música">
            <Ionicons name="trash-outline" size={19} color={colors.muted} />
          </TouchableOpacity>
        </View>
      ))}
    </View>
  );
}

// Player fixo no topo das Músicas, como o da rádio: a música que a pessoa escolhe sobe para cá e troca
// junto quando passa para a próxima. Minimizar: ele sai daqui e vira o playerzinho do cabeçalho.
const st = StyleSheet.create({
  pp: { backgroundColor: '#FFF8E4', borderRadius: 20, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#EAD7A4' },
  ppCapa: { width: 72, height: 72, borderRadius: 14, overflow: 'hidden', backgroundColor: '#F6EBCB', alignItems: 'center', justifyContent: 'center' },
  ppTag: { color: '#A8843A', fontWeight: '800', fontSize: 11, letterSpacing: 0.6 },
  ppNome: { color: colors.text, fontWeight: '800', fontSize: 18, marginTop: 2 },
  ppArtista: { color: colors.primaryDark, fontWeight: '700', fontSize: 13, marginTop: 2 },
  ppMin: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#F6EDD6', alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  ppCtrl: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, paddingHorizontal: 6 },
  ppBtn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  ppPlay: { width: 58, height: 58, borderRadius: 29, backgroundColor: '#A8843A', alignItems: 'center', justifyContent: 'center' },
  ppExtra: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, backgroundColor: '#F6EDD6', marginHorizontal: 5 },
  ppExtraT: { color: '#A8843A', fontWeight: '800', fontSize: 12, marginLeft: 5 },
  ppVolta: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16, backgroundColor: '#FFF8E4', borderWidth: 1, borderColor: '#EAD7A4', marginBottom: 10 },
  estilo: { color: '#A8843A', fontWeight: '800', fontSize: 13, letterSpacing: 0.4, marginTop: 12, marginBottom: 4, textTransform: 'uppercase' },
  artista: { width: 92, marginRight: 12, alignItems: 'center' },
  destaque: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0B1124', borderRadius: 18, borderWidth: 2, borderColor: '#F5C331', padding: 14, marginTop: 10, marginBottom: 4 },
  destaqueFoto: { width: 96, height: 96, borderRadius: 48, overflow: 'hidden', borderWidth: 3, borderColor: '#F5C331', backgroundColor: '#1B2340', alignItems: 'center', justifyContent: 'center' },
  destaqueSelo: { color: '#F5C331', fontWeight: '900', fontSize: 10.5, letterSpacing: 1.5 },
  destaqueNome: { color: '#fff', fontWeight: '900', fontSize: 21, marginTop: 2 },
  destaqueInfo: { color: '#C9C2B0', fontSize: 12.5, marginTop: 1 },
  destaqueBtn: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: '#F5C331', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7, marginTop: 8 },
  destaqueBtnT: { color: '#0B1124', fontWeight: '800', fontSize: 13, marginLeft: 5 },
  palco: { backgroundColor: '#14120E', borderRadius: 18, padding: 16, marginTop: 14, marginBottom: 4, borderWidth: 1, borderColor: '#5A4A1E' },
  palcoSelo: { color: '#F5C331', fontWeight: '900', fontSize: 10.5, letterSpacing: 2 },
  palcoT: { color: '#fff', fontWeight: '900', fontSize: 19, marginTop: 4 },
  palcoS: { color: '#D9D2C0', fontSize: 13, lineHeight: 18, marginTop: 4 },
  palcoBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F5C331', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9 },
  palcoBtnT: { color: '#0B1124', fontWeight: '800', fontSize: 13.5, marginLeft: 6 },
  palcoBtn2: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: '#F5C331', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, marginLeft: 8 },
  palcoBtn2T: { color: '#F5C331', fontWeight: '800', fontSize: 13.5, marginLeft: 6 },
  artistaFoto: { width: 84, height: 84, borderRadius: 42, overflow: 'hidden', backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.gold },
  artistaNome: { color: colors.text, fontWeight: '800', fontSize: 12.5, marginTop: 6, textAlign: 'center' },
  origemAbas: { flexDirection: 'row', marginTop: 6, marginBottom: 8 },
  origemAba: { flexDirection: 'row', alignItems: 'center', paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, marginRight: 8, backgroundColor: colors.cardAlt },
  origemAbaOn: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.primary },
  origemAbaTxt: { marginLeft: 6, fontSize: 13, fontWeight: '700', color: colors.muted },
  importar: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.primary, backgroundColor: colors.card },
  importarTit: { color: colors.text, fontWeight: '800', fontSize: 14 },
  importarSub: { color: colors.muted, fontSize: 12, marginTop: 2 },
  capaAlbum: { width: 86, height: 86, borderRadius: 10, overflow: 'hidden', backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.borderStrong },
  plan: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 16, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
  planBtn: { minHeight: 32, paddingHorizontal: 12, borderRadius: 16, borderWidth: 1, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  seg: { flex: 1, minHeight: 36, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent', paddingHorizontal: 2 },
  segOn: { borderBottomColor: colors.primary },
  segText: { color: colors.menu, fontWeight: '700', fontSize: 13 },
  search: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 14, paddingHorizontal: 12, minHeight: 42, borderWidth: 1, borderColor: colors.border },
  searchInput: { flex: 1, marginLeft: 8, color: colors.text, paddingVertical: 8 },
  chip: { paddingHorizontal: 13, minHeight: 32, borderRadius: 16, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', marginRight: 6 },
  chipOn: { backgroundColor: colors.text, borderColor: colors.text },
  chipText: { color: colors.text, fontWeight: '700', fontSize: 12.5 },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 16, padding: 10, marginBottom: 8, ...soft },
  cover: { width: 46, height: 46, borderRadius: 12, backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center' },
  offBtn: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', minHeight: 32, paddingHorizontal: 12, borderRadius: 16, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.card, marginBottom: 8 },
  offLock: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12, backgroundColor: colors.cardAlt, marginBottom: 10 },
  iconBtn: { width: 34, height: 40, alignItems: 'center', justifyContent: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', minHeight: 32, paddingHorizontal: 10, borderRadius: 16, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.card, marginLeft: 2 },
  pillText: { color: colors.text, fontWeight: '800', fontSize: 12.5, marginLeft: 2 },
  empty: { color: colors.muted, textAlign: 'center', paddingVertical: 24, paddingHorizontal: 12 },
  note: { color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 8, marginBottom: 10 },
  h: { color: colors.text, fontWeight: '800', fontSize: 15, marginTop: 10, marginBottom: 6 },
  field: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, color: colors.text, marginTop: 8 },
  create: { minHeight: 44, paddingHorizontal: 16, borderRadius: 12, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 18, paddingBottom: 30 },
  sheetRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
});
