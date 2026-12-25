// Selo "Imagem ilustrativa": vai nos exemplos da vitrine de demonstração (src/vitrineDemo.js), para
// ninguém confundir com loja, restaurante ou prestador de verdade.
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export function SeloIlustrativa({ style, small }) {
  return (
    <View style={[styles.selo, small && styles.small, style]} accessibilityLabel="Imagem ilustrativa: exemplo de demonstração">
      <Ionicons name="information-circle-outline" size={small ? 10 : 12} color="#5B5548" />
      <Text style={[styles.txt, small && { fontSize: 9.5 }]} numberOfLines={1}>Imagem ilustrativa</Text>
    </View>
  );
}

// Aviso no topo da Loja, Comida e Serviços enquanto ainda houver exemplos.
export function AvisoIlustrativas({ style }) {
  return (
    <View style={[styles.aviso, style]}>
      <Ionicons name="information-circle-outline" size={16} color="#6A3DF0" />
      <Text style={styles.avisoTxt}>
        Os itens com o selo <Text style={{ fontWeight: '800' }}>Imagem ilustrativa</Text> são exemplos de como o Realyz funciona. Eles saem sozinhos conforme as empresas reais entram.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  selo: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: 'rgba(107,101,90,0.12)', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  small: { paddingHorizontal: 4, paddingVertical: 1, borderRadius: 5 },
  txt: { color: '#5B5548', fontSize: 10.5, fontWeight: '700', marginLeft: 3 },
  aviso: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: 'rgba(255,255,255,0.62)', borderRadius: 12, padding: 10, marginBottom: 12 },
  avisoTxt: { flex: 1, marginLeft: 8, color: '#5B5548', fontSize: 12, lineHeight: 17 },
});
