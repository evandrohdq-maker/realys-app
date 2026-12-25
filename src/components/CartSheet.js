// Carrinho em janela compacta: abre por cima de qualquer tela, sem ocupar espaço no visual do app.
// Abre pelo ícone discreto no topo (só aparece quando há itens), pela barra da loja ou pedindo
// à Lotus ("abre meu carrinho"). dispatch({ type: 'OPEN_CART' }).
import { optionsLabel } from '../productOptions';
import React, { useEffect } from 'react';
import { View, StyleSheet, Modal, ScrollView, TouchableOpacity, Alert, Platform } from 'react-native';
import { realWidth, DESK_MIN } from '../webFrame';
import { Text } from '../responsive';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore, cartTotal, storeOf } from '../store';
import { colors, brl, soft } from '../theme';
import { ProductThumb } from './ui';
import { promoDiscount } from '../rewards';
import { askPix } from './PixPay';
import { InstallSuggest } from './Engage';
import { GuaranteeSeal } from './Guarantee';
import { protectionFee, PROTECTION_TEXT } from '../guarantee';
import { teleDoCarrinho } from '../teleGratis';
import { isFoodStore } from '../data';
import MusicCart, { musicCartCount } from './MusicCart';
import { finalizarCompra, aPagar, conectado, carregarDescontoPrestador } from '../serverShop';
import { api } from '../api';
import Brilho from './Brilho';

const NIGHT = '#0B1124';

export default function CartSheet({ onOrders }) {
  const { state, dispatch } = useStore();
  // Conta de verdade: o servidor diz se a pessoa ainda tem a primeira tele grátis (e se o orçamento do mês acabou).
  const real = conectado(state);
  useEffect(() => {
    if (real && state.cartOpen) api('GET', '/food/tele-gratis').then((st) => dispatch({ type: 'TELE_GRATIS_SERVER', status: st })).catch(() => {});
    if (real && state.cartOpen) carregarDescontoPrestador(dispatch).catch(() => {});
  }, [real, state.cartOpen]);
  const insets = useSafeAreaInsets();
  if (!state.cartOpen) return null;
  const close = () => dispatch({ type: 'CLOSE_CART' });
  const lines = state.cart.map((c) => ({ ...c, p: state.products.find((x) => x.id === c.productId) })).filter((l) => l.p);
  const promo = promoDiscount(state, lines.map((l) => ({ ...l, product: l.p })));
  const protection = lines.length ? protectionFee(state) : 0;
  const foodStores = [...new Set(lines.map((l) => storeOf(state, l.p.storeId)).filter((s) => isFoodStore(s)))];
  const foodSubtotal = lines.filter((l) => foodStores.some((s) => s.id === l.p.storeId)).reduce((n, l) => n + l.p.price * l.qty, 0);
  const tele = teleDoCarrinho(state, foodStores, foodSubtotal);
  const total = +(cartTotal(state) - promo.off + protection + (tele ? tele.cliente : 0)).toFixed(2);
  const fromGift = Math.min(state.giftCredits || 0, total);
  const fromWallet = total - fromGift;
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const songs = musicCartCount(state);
  const allCount = count + songs;

  const pay = () => {
    const avail = state.wallet + (state.giftCredits || 0);
    const due = aPagar(state, total);
    if (due > avail) {
      close();
      return askPix({ amount: due, available: avail, label: `Carrinho · ${count} ${count === 1 ? 'item' : 'itens'}`, onPaid: finish });
    }
    finish();
  };
  const finish = async () => {
    const r = await finalizarCompra(state, dispatch);
    if (!r.ok) return Alert.alert('Compra não finalizada', r.message);
    close();
    Alert.alert('Pedido confirmado! ✅', 'Pagamento protegido: o valor fica retido pelo Realyz e só é liberado para a loja quando você confirmar a entrega.', [
      { text: 'Ver pedidos', onPress: () => onOrders && onOrders(foodStores.length ? 'comida' : 'compras') },
      { text: 'OK' },
    ]);
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={close} statusBarTranslucent>
      <View style={[styles.backdrop, Platform.OS === 'web' && realWidth() >= DESK_MIN && { backgroundColor: 'rgba(241,235,221,0.6)' }]}>
        <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={close} accessibilityLabel="Fechar carrinho" />
        <View style={[styles.sheet, { paddingBottom: 14 + insets.bottom }]}>
          <View style={styles.grip} />
          <View style={styles.head}>
            <View style={styles.icon}>
              <Ionicons name="bag-handle" size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.title}>Seu carrinho</Text>
              <Text style={styles.sub}>{allCount ? `${allCount} ${allCount === 1 ? 'item' : 'itens'}` : 'Vazio'}</Text>
            </View>
            <TouchableOpacity onPress={close} style={styles.closeBtn} accessibilityLabel="Fechar">
              <Ionicons name="close" size={20} color={colors.text} />
            </TouchableOpacity>
          </View>

          {/* Músicas do player: confirma a compra aqui, e dá para ouvir cada uma mais uma vez. */}
          <MusicCart />
          {!lines.length ? (
            songs ? null : (
            <View style={{ alignItems: 'center', paddingVertical: 28 }}>
              <Ionicons name="bag-outline" size={34} color={colors.muted} />
              <Text style={[styles.sub, { marginTop: 8, textAlign: 'center' }]}>Nada no carrinho ainda.{'\n'}Adicione produtos na Loja, na Comida ou pela Lotus.</Text>
            </View>
            )
          ) : (
            <>
              <ScrollView style={{ maxHeight: 300 }} showsVerticalScrollIndicator={false}>
                {lines.map(({ p, qty, options }, li) => (
                  <View key={p.id + li} style={styles.line}>
                    {/* Tocar no produto leva à página da loja que vende, para ver mais produtos dela. */}
                    <TouchableOpacity
                      style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}
                      activeOpacity={0.7}
                      onPress={() => {
                        close();
                        dispatch({ type: 'OPEN_COMPANY', id: p.storeId, product: p.id });
                      }}
                      accessibilityLabel={`Ver ${p.name} na loja`}
                    >
                      <ProductThumb product={p} size={46} />
                      <View style={{ flex: 1, marginLeft: 10 }}>
                        <Text style={styles.name} numberOfLines={1}>{p.name}</Text>
                        {options ? <Text style={{ color: '#7A7468', fontSize: 11.5 }} numberOfLines={1}>{optionsLabel(options)}</Text> : null}
                        <Text style={styles.sub} numberOfLines={1}>
                          {(storeOf(state, p.storeId) || {}).name} · <Text style={{ color: colors.primaryDark, fontWeight: '700' }}>ver loja ›</Text>
                        </Text>
                        <Text style={styles.price}>{brl(p.price * qty)}</Text>
                      </View>
                    </TouchableOpacity>
                    <View style={styles.qty}>
                      <TouchableOpacity onPress={() => dispatch({ type: 'CART_QTY', productId: p.id, delta: -1 })} style={styles.qBtn} accessibilityLabel={`Tirar um ${p.name}`}>
                        <Ionicons name={qty === 1 ? 'trash-outline' : 'remove'} size={15} color={qty === 1 ? colors.danger : colors.text} />
                      </TouchableOpacity>
                      <Text style={styles.qNum}>{qty}</Text>
                      <TouchableOpacity onPress={() => dispatch({ type: 'CART_QTY', productId: p.id, delta: 1 })} style={styles.qBtn} accessibilityLabel={`Mais um ${p.name}`}>
                        <Ionicons name="add" size={15} color={colors.text} />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </ScrollView>
              {/* Produto + serviço: o que precisa instalar já sai com o prestador verificado. */}
              <InstallSuggest names={lines.map((l) => l.p.name)} onGo={close} />

              <View style={styles.sum}>
                {/* Taxa de proteção Realyz: aparece desde o primeiro item, com a explicação ao tocar. */}
                <TouchableOpacity onPress={() => Alert.alert('Taxa de proteção Realyz', PROTECTION_TEXT)} style={styles.sumRow} accessibilityLabel="O que é a taxa de proteção Realyz">
                  <Text style={styles.sumLabel}>🛡️ Taxa de proteção Realyz <Text style={{ color: colors.primaryDark, fontWeight: '700' }}>ⓘ</Text></Text>
                  <Text style={styles.sumValue}>{protection ? brl(protection) : 'Grátis (Score Diamante)'}</Text>
                </TouchableOpacity>
                {tele ? (
                  <View style={styles.sumRow}>
                    <Text style={[styles.sumLabel, { flex: 1 }]} numberOfLines={2}>🛵 {tele.texto}</Text>
                    <Text style={[styles.sumValue, tele.cliente === 0 && { color: '#7BE0B0' }]}>{tele.cliente === 0 ? 'Grátis' : brl(tele.cliente)}</Text>
                  </View>
                ) : null}
                {promo.prestador > 0 ? (
                  <View style={styles.sumRow}>
                    <Text style={styles.sumLabel}>🧾 Desconto do prestador</Text>
                    <Text style={[styles.sumValue, { color: '#7BE0B0' }]}>− {brl(promo.prestador)}</Text>
                  </View>
                ) : null}
                {promo.off - (promo.prestador || 0) > 0.001 ? (
                  <View style={styles.sumRow}>
                    <Text style={styles.sumLabel}>🏷️ Créditos de parceiros</Text>
                    <Text style={[styles.sumValue, { color: '#7BE0B0' }]}>− {brl(promo.off - (promo.prestador || 0))}</Text>
                  </View>
                ) : null}
                {fromGift > 0 ? (
                  <View style={styles.sumRow}>
                    <Text style={styles.sumLabel}>🎁 Créditos de presente</Text>
                    <Text style={[styles.sumValue, { color: '#7BE0B0' }]}>− {brl(fromGift)}</Text>
                  </View>
                ) : null}
                <View style={styles.sumRow}>
                  <Text style={styles.sumLabel}>Do saldo Realyz ({brl(state.wallet)})</Text>
                  <Text style={styles.sumValue}>{brl(fromWallet)}</Text>
                </View>
                <View style={[styles.sumRow, { marginTop: 4 }]}>
                  <Text style={[styles.sumLabel, { color: colors.text, fontWeight: '800' }]}>Total</Text>
                  <Text style={[styles.sumValue, { color: colors.primaryDark, fontSize: 17 }]}>{brl(total)}</Text>
                </View>
              </View>

              <TouchableOpacity style={styles.payBtn} onPress={pay}><Brilho radius={14} />
                <Ionicons name="shield-checkmark-outline" size={17} color={NIGHT} />
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.payText}>Pagar com saldo Realyz</Text>
              </TouchableOpacity>
              <Text style={[styles.sub, { textAlign: 'center', marginTop: 6 }]}>Pagamento protegido · NF-e emitida automaticamente</Text>
              <GuaranteeSeal text="Garantia Realyz: deu problema, seu dinheiro volta" style={{ alignSelf: 'center', marginTop: 6 }} />
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

// Pedidos no topo (ao lado de mensagens): o carrinho sempre à mão, com o número de itens.
// Tocar abre Pedidos, com o carrinho em destaque (a aba saiu da barra de baixo).
export function PedidosIcon({ style, onPress, active }) {
  const { state } = useStore();
  const count = state.cart.reduce((n, c) => n + c.qty, 0) + musicCartCount(state);
  return (
    <TouchableOpacity onPress={onPress} style={style} accessibilityLabel={count ? `Pedidos e carrinho, ${count} itens no carrinho` : 'Pedidos e carrinho'}>
      <Ionicons name={active ? 'bag-handle' : 'bag-handle-outline'} size={21} color={active ? colors.primary : colors.text} />
      {count ? (
        <View style={styles.badge}>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.badgeText}>{count > 9 ? '9+' : count}</Text>
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

// Ícone discreto do topo: só aparece quando há itens no carrinho.
export function CartIcon({ style }) {
  const { state, dispatch } = useStore();
  const count = state.cart.reduce((n, c) => n + c.qty, 0) + musicCartCount(state);
  if (!count) return null;
  return (
    <TouchableOpacity onPress={() => dispatch({ type: 'OPEN_CART' })} style={style} accessibilityLabel={`Abrir carrinho, ${count} itens`}>
      <Ionicons name="bag-handle-outline" size={21} color={colors.text} />
      <View style={styles.badge}>
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.badgeText}>{count > 9 ? '9+' : count}</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(16,22,40,0.4)' },
  sheet: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 16, paddingTop: 8 },
  grip: { alignSelf: 'center', width: 44, height: 4, borderRadius: 2, backgroundColor: colors.border, marginBottom: 10 },
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  icon: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 17, fontWeight: '800', color: colors.text },
  sub: { color: colors.muted, fontSize: 12 },
  closeBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cardAlt },
  line: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
  name: { fontWeight: '700', color: colors.text },
  price: { color: colors.primaryDark, fontWeight: '800', marginTop: 1 },
  qty: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, backgroundColor: '#FFFFFF', ...soft },
  qBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  qNum: { minWidth: 18, textAlign: 'center', fontWeight: '800', color: colors.text },
  sum: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 12, marginTop: 10, borderWidth: 1, borderColor: colors.border },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 2 },
  sumLabel: { color: colors.muted, fontWeight: '600', fontSize: 13 },
  sumValue: { color: colors.text, fontWeight: '800' },
  payBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.gold, borderRadius: 14, paddingVertical: 13, marginTop: 10 },
  payText: { color: NIGHT, fontWeight: '800', marginLeft: 6, fontSize: 15 },
  badge: { position: 'absolute', top: 4, right: 3, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3, borderWidth: 1.5, borderColor: '#FFFFFF' },
  badgeText: { color: NIGHT, fontSize: 9, fontWeight: '800' },
});
