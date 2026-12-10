// Cartão do link de fora no feed (vídeo de outra rede, foto do Facebook, post, notícia...).
// Mostra a imagem, o site e o título; tocar avisa que vai sair do Realyz e abre o link.
import React from 'react';
import { View, TouchableOpacity, StyleSheet, Alert, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../responsive';
import { colors } from '../theme';
import { Photo } from './ui';

export function abrirLinkDeFora(link) {
  if (!link || !/^https?:\/\//i.test(link.url || '')) return;
  Alert.alert('Abrir link de fora', `Você vai sair do Realyz para ${link.site || 'outro site'}.\n\n${link.url}`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Abrir', onPress: () => Linking.openURL(link.url).catch(() => {}) },
  ]);
}

// Clipe do YouTube: abre no player de clipes do Realyz (não sai do app).
export const videoDoLink = (url) => {
  const m = /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([\w-]{6,})/i.exec(String(url || ''));
  return m ? m[1] : null;
};
export function abrirClipeDoLink(link) {
  const v = videoDoLink(link && link.url);
  if (!v) return false;
  require('./ClipesPlayer').abrirClipes([{ id: 'yt_' + v, videoId: v, title: link.title || 'Clipe', artist: link.artist || link.desc || 'YouTube', cover: link.image || `https://i.ytimg.com/vi/${v}/hqdefault.jpg`, link: link.url }], 0);
  return true;
}

// Cartão do clipe (feed e registros): capa com moldura dourada e "Assistir no Realyz".
// Se o artista tem página de músicas no Realyz, aparece "Ouvir no Realyz" (é por aí que ele vende).
// antes: o que fazer antes de abrir (ex.: fechar o registro, que fica por cima do player).
export function ClipeCard({ link, onRemove, style, escuro, antes }) {
  const v = videoDoLink(link && link.url);
  if (!v) return null;
  const capa = link.image || `https://i.ytimg.com/vi/${v}/hqdefault.jpg`;
  let temNoRealyz = false;
  try {
    const art = String(link.artist || '').trim().toLowerCase();
    temNoRealyz = !!art && require('../music').allTracks().some((t) => String(t.artist || '').toLowerCase() === art);
  } catch (e) {}
  return (
    <View style={[st.clipe, style]}>
      <TouchableOpacity activeOpacity={0.9} onPress={() => (antes && antes(), abrirClipeDoLink(link))} accessibilityLabel={`Assistir o clipe: ${link.title || ''}`}>
        <View style={st.clipeCapa}>
          <Photo uri={capa} style={StyleSheet.absoluteFill} fallback="🎬" />
          <View style={st.clipePlay}>
            <Ionicons name="play" size={22} color="#0B0D1A" style={{ marginLeft: 3 }} />
          </View>
          <View style={st.clipeSelo}>
            <Text style={st.clipeSeloT}>CLIPE · REALYZ</Text>
          </View>
        </View>
        <View style={{ padding: 10 }}>
          <Text style={[st.title, { marginTop: 0 }, escuro && { color: '#fff' }]} numberOfLines={2}>{link.title || 'Clipe'}</Text>
          {link.artist ? <Text style={[st.site, { marginLeft: 0, marginTop: 2 }, escuro && { color: 'rgba(255,255,255,0.7)' }]} numberOfLines={1}>{link.artist}</Text> : null}
        </View>
      </TouchableOpacity>
      {temNoRealyz ? (
        <TouchableOpacity onPress={() => (antes && antes(), require('../music').openArtist(link.artist))} style={st.clipeOuvir} accessibilityLabel={`Ouvir ${link.artist} no Realyz`}>
          <Ionicons name="musical-notes" size={14} color="#0B0D1A" />
          <Text style={st.clipeOuvirT}>Ouvir no Realyz</Text>
        </TouchableOpacity>
      ) : null}
      {onRemove ? (
        <TouchableOpacity onPress={onRemove} style={st.x} accessibilityLabel="Tirar o clipe" hitSlop={8}>
          <Ionicons name="close" size={16} color="#fff" />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export default function LinkCard({ link, onRemove, style }) {
  if (!link || !link.url) return null;
  if (videoDoLink(link.url)) return <ClipeCard link={link} onRemove={onRemove} style={style} />;
  return (
    <TouchableOpacity activeOpacity={0.9} onPress={() => abrirLinkDeFora(link)} style={[st.card, style]} accessibilityLabel={`Abrir link: ${link.title || link.site}`}>
      {link.image ? <Photo uri={link.image} style={st.img} fallback="🔗" /> : null}
      <View style={st.info}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Ionicons name="link-outline" size={13} color={colors.muted} />
          <Text style={st.site} numberOfLines={1}>{link.site || 'link'}</Text>
        </View>
        <Text style={st.title} numberOfLines={2}>{link.title || link.url}</Text>
        {link.desc ? <Text style={st.desc} numberOfLines={2}>{link.desc}</Text> : null}
      </View>
      {onRemove ? (
        <TouchableOpacity onPress={onRemove} style={st.x} accessibilityLabel="Tirar o link" hitSlop={8}>
          <Ionicons name="close" size={16} color="#fff" />
        </TouchableOpacity>
      ) : null}
    </TouchableOpacity>
  );
}

const st = StyleSheet.create({
  card: { marginTop: 10, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff', overflow: 'hidden' },
  img: { width: '100%', height: 180 },
  clipe: { marginTop: 10, borderRadius: 14, borderWidth: 2, borderColor: '#F5C542', backgroundColor: '#0B0D1A', overflow: 'hidden', shadowColor: '#F5C542', shadowOpacity: 0.35, shadowRadius: 8, elevation: 4 },
  clipeCapa: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' },
  clipePlay: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#F5C542', alignItems: 'center', justifyContent: 'center' },
  clipeSelo: { position: 'absolute', left: 8, top: 8, backgroundColor: 'rgba(11,13,26,0.85)', borderRadius: 8, borderWidth: 1, borderColor: '#F5C542', paddingHorizontal: 7, paddingVertical: 2 },
  clipeSeloT: { color: '#F5C542', fontWeight: '900', fontSize: 10, letterSpacing: 1 },
  clipeOuvir: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', marginHorizontal: 10, marginBottom: 10, backgroundColor: '#F5C542', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6 },
  clipeOuvirT: { color: '#0B0D1A', fontWeight: '900', fontSize: 12, marginLeft: 5 },
  info: { padding: 10 },
  site: { color: colors.muted, fontSize: 12, marginLeft: 4, flex: 1 },
  title: { color: colors.text, fontWeight: '800', fontSize: 14.5, marginTop: 3 },
  desc: { color: colors.muted, fontSize: 12.5, marginTop: 2, lineHeight: 17 },
  x: { position: 'absolute', top: 8, right: 8, width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
});
