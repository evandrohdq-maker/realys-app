// "Hoje tem": as promoções da semana que as lojas programaram para hoje (ex.: Terça do Sol no
// Mercado X), no topo do setor de Promoções do Shop e do Food. Vêm do servidor e mudam sozinhas
// a cada dia: a vitrine se atualiza sem a loja mexer em nada.
import React, { useEffect, useState } from 'react';
import { View, TouchableOpacity, StyleSheet, ScrollView, Alert, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../responsive';
import { colors, brl } from '../theme';
import { useStore } from '../store';
import { api, serverOn, mediaUrl } from '../api';
import { SRV } from '../serverShop';
import { addOrChoose, openProduct } from './ProductSheet';

export default function PromocoesDoDia({ food, onOpenStore }) {
  const { state, dispatch } = useStore();
  const [dados, setDados] = useState(null);
  useEffect(() => {
    if (!serverOn()) return;
    let vivo = true;
    const ler = () => api('GET', '/promocoes/hoje?tipo=' + (food ? 'food' : 'shop')).then((d) => vivo && setDados(d)).catch(() => {});
    ler();
    // Confere de novo a cada 5 minutos (promoção com horário entra e sai sozinha).
    const t = setInterval(ler, 300000);
    return () => {
      vivo = false;
      clearInterval(t);
    };
  }, [food]);
  if (!dados || !dados.promocoes || !dados.promocoes.length) return null;

  const pegar = (prod) => {
    const p = state.products.find((x) => x.id === SRV + prod.id);
    if (!p) return onOpenStore && onOpenStore(SRV + prod.companyId);
    if (!prod.promo) return openProduct(p); // ainda não começou: mostra o produto
    if (!addOrChoose(dispatch, p)) return;
    Alert.alert(food ? 'Pedido no carrinho 🍽️' : 'No carrinho 🛍️', `${p.name} entrou com o preço da promoção.`, [
      { text: 'Continuar' },
      { text: 'Ver carrinho', onPress: () => dispatch({ type: 'OPEN_CART' }) },
    ]);
  };

  return (
    <View style={{ marginBottom: 16 }}>
      <View style={st.head}>
        <Text style={st.headT}>🔥 Hoje tem · {dados.hoje}</Text>
        <Text style={st.headH}>promoções da semana das lojas</Text>
      </View>
      {dados.promocoes.map((pr) => (
        <View key={pr.id} style={st.card}>
          <TouchableOpacity style={st.topo} onPress={() => onOpenStore && onOpenStore(SRV + pr.companyId)} accessibilityLabel={`Abrir ${pr.loja}`}>
            <View style={{ flex: 1 }}>
              <Text style={st.nome} numberOfLines={1}>{pr.nome}</Text>
              <Text style={st.loja} numberOfLines={1}>{pr.loja}</Text>
            </View>
            <View style={[st.selo, !pr.valendo && st.seloDepois]}>
              <Text style={[st.seloT, !pr.valendo && { color: colors.primaryDark }]} numberOfLines={1}>
                {pr.valendo ? (pr.fim === '23:59' ? 'Só hoje' : `Até ${pr.fim}`) : `Começa ${pr.inicio}`}
              </Text>
            </View>
          </TouchableOpacity>
          {pr.descricao ? <Text style={st.desc} numberOfLines={2}>{pr.descricao}</Text> : null}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingTop: 8 }}>
            {pr.produtos.map((p) => {
              const off = Math.round((1 - p.precoPromo / p.precoNormal) * 100);
              return (
                <TouchableOpacity key={p.id} style={st.prod} onPress={() => pegar(p)} activeOpacity={0.85} accessibilityLabel={`${p.name} por ${brl(p.precoPromo)}`}>
                  <View style={st.foto}>
                    {p.photo ? <Image source={{ uri: mediaUrl(p.photo) }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : <Ionicons name={food ? 'restaurant-outline' : 'bag-handle-outline'} size={26} color={colors.primaryDark} />}
                    {off > 0 ? <View style={st.off}><Text style={st.offT}>-{off}%</Text></View> : null}
                  </View>
                  <Text style={st.pNome} numberOfLines={2}>{p.name}</Text>
                  <Text style={st.de}>de {brl(p.precoNormal)}</Text>
                  <Text style={st.por}>{brl(p.precoPromo)}</Text>
                </TouchableOpacity>
              );
            })}
            {pr.total > pr.produtos.length ? (
              <TouchableOpacity style={[st.prod, st.mais]} onPress={() => onOpenStore && onOpenStore(SRV + pr.companyId)}>
                <Text style={st.maisT}>+{pr.total - pr.produtos.length}{'\n'}na loja</Text>
              </TouchableOpacity>
            ) : null}
          </ScrollView>
        </View>
      ))}
    </View>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 },
  headT: { color: colors.text, fontWeight: '800', fontSize: 16 },
  headH: { color: colors.muted, fontSize: 11 },
  card: { backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 12, marginBottom: 10 },
  topo: { flexDirection: 'row', alignItems: 'center' },
  nome: { color: colors.text, fontWeight: '800', fontSize: 16 },
  loja: { color: colors.primaryDark, fontWeight: '700', fontSize: 12, marginTop: 1 },
  selo: { backgroundColor: '#FF3B5C', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4, marginLeft: 8 },
  seloDepois: { backgroundColor: colors.primaryLight },
  seloT: { color: '#fff', fontWeight: '800', fontSize: 11 },
  desc: { color: colors.muted, fontSize: 12, marginTop: 4 },
  prod: { width: 104, marginRight: 10 },
  foto: { width: 104, height: 92, borderRadius: 12, backgroundColor: colors.cardAlt, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  off: { position: 'absolute', top: 6, left: 6, backgroundColor: '#FF3B5C', borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 },
  offT: { color: '#fff', fontWeight: '800', fontSize: 11 },
  pNome: { color: colors.text, fontWeight: '700', fontSize: 12, marginTop: 6, minHeight: 30 },
  de: { color: colors.muted, fontSize: 11, textDecorationLine: 'line-through' },
  por: { color: colors.text, fontWeight: '800', fontSize: 15 },
  mais: { height: 92, borderRadius: 12, borderWidth: 1, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  maisT: { color: colors.primaryDark, fontWeight: '800', textAlign: 'center', fontSize: 13 },
});
