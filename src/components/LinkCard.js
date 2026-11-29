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

export default function LinkCard({ link, onRemove, style }) {
  if (!link || !link.url) return null;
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
  info: { padding: 10 },
  site: { color: colors.muted, fontSize: 12, marginLeft: 4, flex: 1 },
  title: { color: colors.text, fontWeight: '800', fontSize: 14.5, marginTop: 3 },
  desc: { color: colors.muted, fontSize: 12.5, marginTop: 2, lineHeight: 17 },
  x: { position: 'absolute', top: 8, right: 8, width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
});
