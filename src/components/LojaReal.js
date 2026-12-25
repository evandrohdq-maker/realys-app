// Produtos das lojas de verdade, direto do servidor, com "Ver mais" e ordem de preço.
// Usado nos setores da Loja, na busca e na Vitrine.
import React, { useState } from 'react';
import { View, TouchableOpacity, StyleSheet, ActivityIndicator, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../responsive';
import { useStore, storeOf } from '../store';
import { colors } from '../theme';
import { useLojaServidor } from '../serverShop';
import { ShopGrid, ShopProductCard } from './ShopKit';
import { addOrChoose, openProduct } from './ProductSheet';

const ORDENS = [['novos', 'Novidades'], ['menor', 'Menor preço'], ['maior', 'Maior preço']];

// titulo: texto acima; vazio: o que mostrar quando não há nenhum (padrão: nada).
// jaTem: ids que a tela já mostra (não repete). aoContar(n): avisa quantos vieram.
export default function LojaReal({ titulo, setor, grupo, q, vazio = null, ordenar = true, onlyIf = true }) {
  const { state, dispatch } = useStore();
  const [ordem, setOrdem] = useState('novos');
  const l = useLojaServidor({ setor, grupo, q, ordem, ativo: onlyIf }, dispatch);
  if (!l.itens.length && !l.carregando && !l.erro) return vazio;
  if (!l.itens.length && l.carregando && !q) return null; // chega em silêncio: não empurra a tela
  return (
    <View style={{ marginBottom: 14 }}>
      {titulo && l.itens.length ? <Text style={st.titulo}>{titulo}</Text> : null}
      {ordenar && (l.itens.length > 3 || ordem !== 'novos') ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
          {ORDENS.map(([k, t]) => (
            <TouchableOpacity key={k} onPress={() => setOrdem(k)} style={[st.ordem, ordem === k && st.ordemOn]} accessibilityRole="button" accessibilityState={{ selected: ordem === k }}>
              <Text numberOfLines={1} style={[st.ordemT, ordem === k && { color: '#FFFFFF' }]}>{t}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      ) : null}
      <ShopGrid>
        {l.itens.map((p) => (
          <ShopProductCard key={p.id} p={p} storeName={(storeOf(state, p.storeId) || {}).name} onPress={() => openProduct(p)} onAdd={() => addOrChoose(dispatch, p)} />
        ))}
      </ShopGrid>
      {l.carregando ? (
        <ActivityIndicator color={colors.primary} style={{ marginVertical: 12 }} />
      ) : l.erro ? (
        <TouchableOpacity onPress={l.verMais} style={st.mais} accessibilityRole="button">
          <Ionicons name="refresh" size={17} color={colors.primaryDark} />
          <Text style={st.maisT}>Não carregou. Tentar de novo</Text>
        </TouchableOpacity>
      ) : l.mais ? (
        <TouchableOpacity onPress={l.verMais} style={st.mais} accessibilityRole="button">
          <Text style={st.maisT}>Ver mais produtos</Text>
          <Ionicons name="chevron-down" size={17} color={colors.primaryDark} style={{ marginLeft: 4 }} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  titulo: { color: colors.text, fontSize: 20, fontWeight: '800', letterSpacing: -0.3, marginBottom: 10 },
  ordem: { height: 36, paddingHorizontal: 14, borderRadius: 18, justifyContent: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, marginRight: 8 },
  ordemOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  ordemT: { color: colors.text, fontWeight: '700', fontSize: 13 },
  mais: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minHeight: 48, borderRadius: 24, borderWidth: 1.5, borderColor: '#EBCB72', backgroundColor: colors.card },
  maisT: { color: colors.primaryDark, fontWeight: '800', fontSize: 14.5, marginLeft: 4 },
});
