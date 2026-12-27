// Quem está ao vivo agora, no alto do Início. Antes as lives só apareciam dentro da parte "Ao vivo",
// e quem abria o Realyz não via que um amigo estava transmitindo.
import React from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../responsive';
import { colors } from '../theme';
import { useStore } from '../store';
import { catOf } from '../liveData';
import { useRealLives } from './LiveVideo';

export default function AoVivoAgora() {
  const { dispatch } = useStore();
  const lives = useRealLives(true);
  if (!lives.length) return null;
  return (
    <View style={{ marginBottom: 12 }}>
      <View style={st.topo}>
        <View style={st.bola} />
        <Text style={st.titulo}>Ao vivo agora</Text>
        <TouchableOpacity onPress={() => dispatch({ type: 'NAV_REQUEST', go: { tab: 'home', top: 'lives' } })} style={st.todas} accessibilityLabel="Ver todas as transmissões">
          <Text style={{ color: colors.accent, fontWeight: '700' }}>Ver todas</Text>
        </TouchableOpacity>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {lives.slice(0, 10).map((l) => {
          const c = catOf(l.cat);
          return (
            <TouchableOpacity key={l.id} style={st.cartao} activeOpacity={0.85} onPress={() => dispatch({ type: 'LIVE_OPEN', live: l })} accessibilityLabel={`Assistir ${l.title}, de ${l.host}`}>
              <View style={st.icone}><Ionicons name="play" size={18} color="#FFFFFF" /></View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text numberOfLines={1} style={{ color: colors.text, fontWeight: '800', fontSize: 14.5 }}>{l.title}</Text>
                <Text numberOfLines={1} style={{ color: colors.muted, fontSize: 12.5, marginTop: 1 }}>{[l.host, c && c.label, l.viewers ? `${l.viewers} assistindo` : ''].filter(Boolean).join(' · ')}</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}
const st = StyleSheet.create({
  topo: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  bola: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#E5484D', marginRight: 7 },
  titulo: { color: colors.text, fontWeight: '800', fontSize: 16, flex: 1 },
  todas: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 6 },
  cartao: { width: 250, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: '#F3C3C5', borderRadius: 16, padding: 11, marginRight: 9 },
  icone: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#E5484D', alignItems: 'center', justifyContent: 'center' },
});
