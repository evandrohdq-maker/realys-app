// Notícias de negócios na aba Negócios: startups, empreendedorismo e MEI, economia e mercado,
// inovação e tecnologia e os negócios da região (RS). Mesmas fontes verificadas da aba Notícias.
import React, { useMemo, useState } from 'react';
import { View, TouchableOpacity, ScrollView, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../responsive';
import { NEWS } from '../newsData';
import { useLiveNews } from '../liveNews';
import { Article } from '../screens/cliente/home/NewsTab';
import { colors, soft } from '../theme';

// Da região, só o que é de negócio (empresa, investimento, obra, emprego...).
const DE_NEGOCIO = /empres|invest|startup|inova|neg[oó]ci|com[eé]rcio|ind[uú]stri|obra|empreg|vaga|f[aá]brica|inaugur|expans|mercado|agroneg|cooperativ|exporta|tecnolog|mei\b|empreend/i;
const ABAS = [
  { key: 'negocios', label: 'Startups e MEI', icon: 'rocket-outline', filtro: (n) => n.cat === 'negocios' },
  { key: 'economia', label: 'Economia', icon: 'trending-up-outline', filtro: (n) => n.cat === 'economia' },
  { key: 'tecnologia', label: 'Inovação', icon: 'bulb-outline', filtro: (n) => n.cat === 'tecnologia' },
  { key: 'regiao', label: 'Região', icon: 'location-outline', filtro: (n) => n.cat === 'cidade' && DE_NEGOCIO.test(`${n.title} ${n.summary || ''}`) },
];

export default function NoticiasNegocios() {
  useLiveNews();
  const [aba, setAba] = useState('negocios');
  const [aberta, setAberta] = useState(null);
  const a = ABAS.find((x) => x.key === aba);
  const lista = useMemo(() => NEWS.filter(a.filtro).slice(0, 6), [aba, NEWS.length]);

  return (
    <View style={[st.card, soft]}>
      <View style={st.topo}>
        <Ionicons name="newspaper-outline" size={18} color={colors.primaryDark} />
        <Text style={st.h}>O que está mudando nos negócios</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
        {ABAS.map((x) => (
          <TouchableOpacity key={x.key} onPress={() => setAba(x.key)} style={[st.aba, aba === x.key && st.abaOn]}>
            <Ionicons name={x.icon} size={14} color={aba === x.key ? colors.primaryDark : colors.menu} />
            <Text numberOfLines={1} style={[st.abaT, aba === x.key && { color: colors.primaryDark, fontWeight: '800' }]}>{x.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      {!lista.length ? <Text style={st.vazio}>Carregando as notícias…</Text> : null}
      {lista.map((n) => (
        <TouchableOpacity key={n.id} style={st.item} onPress={() => setAberta(n)} activeOpacity={0.85}>
          {n.photo ? <Image source={{ uri: n.photo }} style={st.foto} /> : <View style={[st.foto, st.semFoto]}><Ionicons name={a.icon} size={20} color={colors.primaryDark} /></View>}
          <View style={{ flex: 1 }}>
            <Text style={st.titulo} numberOfLines={3}>{n.title}</Text>
            <Text style={st.fonte} numberOfLines={1}>{n.source} · {n.time}</Text>
          </View>
        </TouchableOpacity>
      ))}
      <Article n={aberta} onClose={() => setAberta(null)} />
    </View>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 14, marginBottom: 14 },
  topo: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  h: { color: colors.text, fontWeight: '800', fontSize: 15.5, flex: 1 },
  aba: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 11, paddingVertical: 7, marginRight: 6, borderRadius: 99 },
  abaOn: { backgroundColor: colors.primaryLight },
  abaT: { color: colors.menu, fontSize: 13, fontWeight: '600' },
  item: { flexDirection: 'row', gap: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.border },
  foto: { width: 74, height: 56, borderRadius: 10, backgroundColor: colors.cardAlt },
  semFoto: { alignItems: 'center', justifyContent: 'center' },
  titulo: { color: colors.text, fontWeight: '700', fontSize: 13.5, lineHeight: 18 },
  fonte: { color: colors.muted, fontSize: 11.5, marginTop: 3 },
  vazio: { color: colors.muted, fontSize: 13, paddingVertical: 8 },
});
