import React, { useState } from 'react';
import { View, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { Text } from '../../responsive';
import { useStore, myProducts } from '../../store';
import { colors, brl } from '../../theme';
import { Screen, Title, Card, Row, Button, ProductThumb, Badge } from '../../components/ui';
import ProductForm from './ProductForm';
import { BoostButton } from '../../components/Boost';
import PromocoesSemana from '../../components/PromocoesSemana';
import BlingLoja from '../../components/BlingLoja';
import { SHOP_SECTORS } from '../../shopSectorsData';
import { MY_COMPANY_ID, isFoodStore } from '../../data';
import { rotuloClasse } from '../../foodClasses';
import { isFoodBusiness } from '../../companyBusiness';
import { publicarProduto, carregarCatalogo, conectado } from '../../serverShop';

// Publicar um produto novo (Estoque e vitrine da Página usam o mesmo caminho): vai para o servidor,
// para a página da loja e para a Loja/Comida, no setor que o Realyz classificou. Devolve o id do produto.
export function useSalvarProduto() {
  const { state, dispatch } = useStore();
  return async (product0) => {
    let product = { id: 'p' + Date.now(), ...product0 };
    if (conectado(state)) {
      try {
        const srv = await publicarProduto(state, product);
        if (srv) product = { ...product, serverId: srv.id };
        carregarCatalogo(dispatch).catch(() => {});
      } catch (e) {
        Alert.alert('Produto não publicado', e.message);
        return null;
      }
    }
    dispatch({ type: 'ADD_PRODUCT', product });
    if (product.classe) {
      const onde = rotuloClasse(product.classe, product.subclasse) || 'Cardápio';
      Alert.alert('Produto publicado ✅', `${product.name} já está no cardápio da sua loja, em ${onde}.`);
    } else {
      const sec = SHOP_SECTORS[product.sector];
      Alert.alert('Produto publicado ✅', `${product.name} já está na sua página e na Loja, em ${sec ? sec.title : 'Loja'}.`);
    }
    return product.id;
  };
}

export default function InventoryScreen() {
  const { state, dispatch } = useStore();
  const [adding, setAdding] = useState(false);
  const products = myProducts(state);
  // Só empresa do ramo de alimentação (Onde atua: Alimentação ou Mercado) cadastra pelas classes do Food.
  // As outras cadastram direto para o Shop, sem nada de cardápio.
  const minhaLoja = state.stores.find((s) => s.id === MY_COMPANY_ID);
  const food = isFoodBusiness(state);
  const totalValue = products.reduce((s, p) => s + p.cost * p.stock, 0);

  const salvar = useSalvarProduto();
  const save = async (product) => {
    if (await salvar(product)) setAdding(false);
  };

  return (
    <Screen>
      <Title sub={`${products.length} produtos · ${brl(totalValue)} em estoque (custo)`}>Estoque</Title>
      <BoostButton target="produto" label="Boost nos seus produtos" hint="Destaque na Loja e nas buscas, com pontos ou saldo. Anúncios de 30 s também." />

      <Card style={{ backgroundColor: '#FFFFFF', borderColor: colors.border }}>
        <Text style={{ color: colors.primaryDark, fontSize: 13 }}>
          🔗 Ligado à sua vitrine: cada venda no app baixa o estoque sozinha e emite a nota fiscal (NF-e). Produto zerado
          aparece como "Esgotado" para o cliente. Toque em "Lançar na Loja" para mostrar um produto novo no topo da loja.
        </Text>
      </Card>

      {/* Promoções da semana: programação por dia que entra sozinha na vitrine toda semana. */}
      <PromocoesSemana />

      {/* Catálogo do Bling (dropshipping, ex.: WeDrop): só aparece com o servidor ligado. */}
      <BlingLoja />

      {adding ? (
        <ProductForm onSave={save} onCancel={() => setAdding(false)} food={food} categoria={food && minhaLoja && isFoodStore(minhaLoja) ? minhaLoja.category : food ? 'Alimentação' : (minhaLoja && minhaLoja.category) || ''} />
      ) : (
        <Button title="+ Cadastrar produto" onPress={() => setAdding(true)} style={{ marginBottom: 12 }} />
      )}

      {products.map((p) => {
        const low = p.stock <= p.minStock;
        return (
          <Card key={p.id}>
            <Row>
              <ProductThumb product={p} size={52} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={{ color: colors.text, fontWeight: '700' }}>{p.name}</Text>
                <Text style={{ color: colors.muted, fontSize: 12 }}>
                  Venda {brl(p.price)} · Custo {brl(p.cost)}
                </Text>
                {p.sector && SHOP_SECTORS[p.sector] ? (
                  <Text style={{ color: colors.gold, fontSize: 11, fontWeight: '700' }}>
                    Na Loja: {SHOP_SECTORS[p.sector].title} › {(SHOP_SECTORS[p.sector].groups.find((g) => g.key === p.group) || {}).label}
                  </Text>
                ) : null}
                <View style={{ marginTop: 4, flexDirection: 'row', flexWrap: 'wrap' }}>
                  {p.launch ? <Badge label="Lançamento" color={colors.accent} /> : null}
                  {p.stock === 0 ? (
                    <Badge label="Esgotado" color={colors.danger} />
                  ) : low ? (
                    <Badge label={`Estoque baixo (mín. ${p.minStock})`} color={colors.accent} />
                  ) : (
                    <Badge label="Estoque ok" color={colors.success} />
                  )}
                </View>
              </View>
              <View style={{ alignItems: 'center' }}>
                <Row>
                  <TouchableOpacity style={styles.qtyBtn} onPress={() => dispatch({ type: 'UPDATE_STOCK', id: p.id, delta: -1 })}>
                    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.qtyTxt}>−</Text>
                  </TouchableOpacity>
                  <Text style={[styles.qty, { color: colors.text }]}>{p.stock}</Text>
                  <TouchableOpacity style={styles.qtyBtn} onPress={() => dispatch({ type: 'UPDATE_STOCK', id: p.id, delta: 1 })}>
                    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.qtyTxt}>+</Text>
                  </TouchableOpacity>
                </Row>
                <TouchableOpacity onPress={() => dispatch({ type: 'COUNTER_SALE', id: p.id })}>
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: colors.primaryDark, fontSize: 12, fontWeight: '700', marginTop: 6 }}>Venda no balcão</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    dispatch({ type: 'TOGGLE_LAUNCH', id: p.id });
                    if (!p.launch) Alert.alert('Lançamento publicado 🚀', `${p.name} agora aparece em Lançamentos, no topo da Loja dos clientes.`);
                  }}
                >
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: p.launch ? colors.danger : colors.accent, fontSize: 12, fontWeight: '700', marginTop: 6 }}>
                    {p.launch ? 'Tirar dos lançamentos' : '🚀 Lançar na Loja'}
                  </Text>
                </TouchableOpacity>
              </View>
            </Row>
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  qtyBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyTxt: { fontSize: 18, fontWeight: '700', color: colors.primaryDark },
  qty: { width: 36, textAlign: 'center', fontWeight: '700', fontSize: 16 },
});
