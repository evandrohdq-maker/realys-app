// Cartão de apresentação de uma música do Realyz: aparece nos Registros e no Início quando alguém
// compartilha uma música nossa. Capa (ou o símbolo do estilo), nome, artista e os botões
// "Ouça mais" (toca no player do Realyz) e "Planos e compra" (página das Músicas, com o Premium
// e o preço para comprar do artista).
// compartilharMusica(t, ...) abre as opções: Registros, Início ou outros apps (WhatsApp...),
// e para fora vai o link do Realyz com o cartão, não o do YouTube.
import React from 'react';
import { View, TouchableOpacity, StyleSheet, Alert, Share } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../responsive';
import { Photo } from './ui';
import EstiloIcone from './EstiloIcone';

const OURO = '#F5C331';

// O que vai guardado no post/registro (o servidor guarda em "musica").
export const musicaDoCartao = (t) => ({
  id: t.serverId ? 'srv_' + t.serverId : t.id,
  title: t.title,
  artist: t.artist,
  cover: t.albumCover || t.cover || null,
  url: t.url,
  genre: t.genre || null,
  cartao: true,
  start: 0,
  len: 15, // no Registro toca um trechinho; o "Ouça mais" toca inteira
});

export function compartilharMusica(t, { dispatch, state }) {
  if (!t || !t.url) return;
  const { linkMusica } = require('../compartilhar');
  const music = musicaDoCartao(t);
  const nome = state && state.user ? state.user.name : 'Você';
  const fora = () => {
    const link = linkMusica(t);
    Share.share({ message: `🎵 ${t.title} · ${t.artist || ''}\nOuça no Realyz: ${link}` }).catch(() => {});
  };
  Alert.alert('Compartilhar a música', 'Vai o cartão da música: quem tocar ouve no Realyz.', [
    {
      text: 'Nos meus Registros',
      onPress: () => (dispatch({ type: 'PUBLISH_STORY', item: { id: 'msc' + Date.now(), text: '', music, time: 'agora', views: 0, at: Date.now() } }), Alert.alert('Publicado nos Registros ✅', 'O cartão da música fica nos seus Registros por 24 horas.')),
    },
    {
      text: 'No Início (feed)',
      onPress: () => (dispatch({ type: 'POST_PUBLISH', post: { id: 'msc' + Date.now(), text: '', image: null, musica: music, music, likes: 0, comments: 0, time: 'agora', author: nome } }), Alert.alert('Publicado no Início ✅')),
    },
    { text: 'WhatsApp e outros apps', onPress: fora },
    { text: 'Cancelar', style: 'cancel' },
  ]);
}

// grande: no Registro (tela cheia); pequeno: no post do Início.
export default function MusicaCartao({ music, grande = false, dispatch, onAntes }) {
  if (!music) return null;
  const m = require('../music');
  const faixa = () => m.trackById(music.id) || m.trackById(String(music.id).replace(/^srv_/, '')) || { id: music.id, title: music.title, artist: music.artist, cover: music.cover, url: music.url, genre: music.genre };
  const ouvir = () => {
    onAntes && onAntes();
    m.playTrack(faixa());
  };
  const planos = () => {
    onAntes && onAntes();
    if (dispatch) m.irParaMusicas(dispatch);
  };
  const capa = grande ? 230 : 120;
  return (
    <View style={[st.card, grande && st.cardG]}>
      <Text style={st.selo}>MÚSICA NO REALYZ</Text>
      <View style={[st.capa, { width: capa, height: capa }]}>
        {music.cover ? <Photo uri={music.cover} style={{ width: capa, height: capa }} fallback="🎵" /> : <EstiloIcone genero={music.genre} size={capa} radius={14} />}
      </View>
      <Text style={[st.titulo, grande && { fontSize: 24 }]} numberOfLines={2}>{music.title}</Text>
      <Text style={st.artista} numberOfLines={1}>{[music.artist, music.genre].filter(Boolean).join(' · ')}</Text>
      <TouchableOpacity onPress={ouvir} style={st.ouvir} accessibilityLabel={`Ouça mais: tocar ${music.title} no Realyz`}>
        <Ionicons name="play" size={18} color="#0B1124" />
        <Text style={st.ouvirT}>Ouça mais</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={planos} style={st.planos} accessibilityLabel="Planos e compra da música">
        <Ionicons name="pricetags-outline" size={15} color={OURO} />
        <Text style={st.planosT}>Planos e compra</Text>
      </TouchableOpacity>
      <Text style={st.nota}>Premium: 3 meses grátis, sem propaganda · Compre do artista</Text>
    </View>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: '#0B1124', borderRadius: 18, borderWidth: 2, borderColor: OURO, padding: 14, alignItems: 'center', alignSelf: 'stretch' },
  cardG: { marginLeft: 20, marginRight: 64, paddingVertical: 20 },
  selo: { color: OURO, fontWeight: '800', fontSize: 11, letterSpacing: 2, marginBottom: 10 },
  capa: { borderRadius: 14, overflow: 'hidden', borderWidth: 2, borderColor: OURO },
  titulo: { color: '#fff', fontWeight: '800', fontSize: 18, textAlign: 'center', marginTop: 12 },
  artista: { color: OURO, fontWeight: '700', fontSize: 13, marginTop: 2 },
  ouvir: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: OURO, borderRadius: 999, paddingVertical: 11, alignSelf: 'stretch', marginTop: 14 },
  ouvirT: { color: '#0B1124', fontWeight: '800', fontSize: 15, marginLeft: 6 },
  planos: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: OURO, borderRadius: 999, paddingVertical: 9, alignSelf: 'stretch', marginTop: 8 },
  planosT: { color: OURO, fontWeight: '800', fontSize: 14, marginLeft: 6 },
  nota: { color: '#C9C2B0', fontSize: 11, marginTop: 8, textAlign: 'center' },
});
