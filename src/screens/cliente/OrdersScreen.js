import { EntregasCliente } from '../../components/Logistica';
import React, { useEffect, useState } from 'react';
import { GuaranteeButton } from '../../components/Guarantee';
import { orderCovered, protectionFee, PROTECTION_TEXT } from '../../guarantee';
import { ReversePost, Subscriptions, LotusNudges } from '../../components/Engage';
import { View, TouchableOpacity, StyleSheet, Alert, Linking } from 'react-native';
import { Text } from '../../responsive';
import { Ionicons } from '@expo/vector-icons';
import { useStore, cartTotal, storeOf } from '../../store';
import { finalizarCompra, aPagar, cancelarPedido, atualizarRastreio, carregarDescontoPrestador } from '../../serverShop';
import MusicCart from '../../components/MusicCart';
import FreteNacional from '../../components/FreteNacional';
import { MeusEnderecos, principal, resumo } from '../../components/Enderecos';
import { SegTabs } from '../../components/AdKit';
import { ProductThumb } from '../../components/ui';
import { promoDiscount } from '../../rewards';
import { isFoodStore } from '../../data';
import { teleDoCarrinho } from '../../teleGratis';
import { useBack } from '../../back';
import { askPix } from '../../components/PixPay';
import DeliveryTracker from '../../components/DeliveryTracker';
import { colors, brl } from '../../theme';
import { Screen, Title, Card, Row, Button, Badge, Empty, Photo } from '../../components/ui';
import { providerTarget } from '../../components/GiftSheet';
import { recentDone, TIP_DAYS } from '../../recentDone';
import { listings } from '../../homeData';
import { ChatModal } from './home/Social';
import { useShows } from '../../artistShows';
import { sincronizarPedidos } from '../../serverShows';
import { conectado } from '../../serverShop';
import { responderOutroDia } from '../../serverServices';
import { ShowPedidoCard } from '../../components/ArtistBooking';
import { lateContact, foodLateRefund, canCancel, cancelInfo, pedidoDeComida } from '../../orderContact';
import Brilho from '../../components/Brilho';

// Concluídos nos últimos 7 dias úteis: ainda dá para dar gorjeta e avaliar quem não avaliou na hora.
function RecentDone() {
  const { state, dispatch } = useStore();
  const rows = recentDone(state);
  if (!rows.length) return null;
  const until = (ts) => new Date(ts).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }).replace('.', '');
  const tip = (r) => {
    const prov = (state.providers || []).find((p) => p.id === r.tipTo.id) || { id: r.tipTo.id, name: r.tipTo.name, photo: r.tipTo.photo, service: '' };
    dispatch({ type: 'OPEN_GIFT', to: { ...providerTarget(prov), tip: true, orderId: r.refId } });
  };
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={styles.recentTitle}>Últimos {TIP_DAYS} dias úteis</Text>
      <Text style={styles.recentSub}>Ainda dá para dar gorjeta e avaliar. Depois do prazo, o pedido continua no histórico.</Text>
      {rows.map((r) => (
        <Card key={r.key} style={{ paddingVertical: 12 }}>
          <Row>
            <Text style={{ fontSize: 22, marginRight: 10 }}>{r.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontWeight: '700' }} numberOfLines={1}>{r.title}</Text>
              <Text style={{ color: colors.muted, fontSize: 12 }} numberOfLines={1}>{r.sub} · até {until(r.until)}</Text>
            </View>
          </Row>
          <Row style={{ marginTop: 10 }}>
            {r.tipTo ? (
              r.tipped ? (
                <Text style={styles.recentDoneTag}>🎁 Gorjeta enviada</Text>
              ) : (
                <TouchableOpacity style={styles.recentBtn} onPress={() => tip(r)}>
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.recentBtnText}>🎁 Dar gorjeta para {r.tipTo.name.split(' ')[0]}</Text>
                </TouchableOpacity>
              )
            ) : null}
            {r.rated ? (
              <Text style={styles.recentDoneTag}>⭐ Avaliado</Text>
            ) : (
              <TouchableOpacity style={[styles.recentBtn, styles.recentBtnMain]} onPress={() => dispatch({ type: 'OPEN_RATE', kind: r.kind, refId: r.refId })}><Brilho radius={12} />
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.recentBtnText, { color: '#1A1200' }]}>⭐ Avaliar</Text>
              </TouchableOpacity>
            )}
          </Row>
        </Card>
      ))}
    </View>
  );
}

const STEPS = ['Pagamento protegido', 'Preparando', 'A caminho', 'Entregue'];
// Como o cliente vê cada passo: primeiro a loja aceita, depois o motoboy/entregador leva.
const statusText = (o, food) =>
  ({
    'Pagamento protegido': food ? 'Aguardando o restaurante aceitar' : 'Aguardando a loja aceitar',
    Preparando: food ? 'Aceito · preparando' : 'Aceito · separando o pedido',
    'A caminho': food ? 'Com o motoboy · a caminho' : 'Com o entregador · a caminho',
    Entregue: 'Entregue',
    Reembolsado: 'Reembolsado pela Garantia Realyz',
  }[o.status] || o.status);

// Motoboy cadastrado no Realyz que o restaurante chamou para a entrega. O cliente pode dar gorjeta
// em créditos de presente (sai do saldo só o valor; a taxa do Realyz sai de dentro da gorjeta).
function CourierCard({ order: o }) {
  const { state, dispatch } = useStore();
  const p = (state.providers || []).find((x) => x.id === o.courierId) || (state.providers || []).find((x) => x.name === o.courier);
  const tipped = state.gifts.some((g) => g.dir === 'enviado' && g.to.tip && g.to.orderId === o.id);
  return (
    <View style={styles.courier}>
      <Photo uri={p && p.photo} style={styles.courierPhoto} fallback="🛵" />
      <View style={{ flex: 1, marginLeft: 10 }}>
        <Text style={{ color: colors.text, fontWeight: '700' }}>🛵 {o.courier}{p ? ` · ★ ${String(p.rating).replace('.', ',')}` : ''}</Text>
        <Text style={{ color: colors.muted, fontSize: 12 }} numberOfLines={2}>
          {p ? `${p.vehicle} · ${p.plate}` : 'Motoboy do Realyz'}
          {o.requestedBy ? ` · chamado por ${o.requestedBy}` : ''}
        </Text>
        <Text style={{ color: colors.muted, fontSize: 11, marginTop: 2 }}>{o.status === 'Entregue' ? 'Entrega concluída' : o.status === 'A caminho' ? 'A caminho com o seu pedido · GPS ligado' : o.status === 'Preparando' ? 'Indo buscar o pedido no restaurante' : 'Aguardando o restaurante aceitar o pedido'}</Text>
      </View>
      {p ? (
        <TouchableOpacity
          style={[styles.tipBtn, tipped && { backgroundColor: colors.success, borderColor: colors.success }]}
          onPress={() => dispatch({ type: 'OPEN_GIFT', to: { ...providerTarget(p), tip: true, orderId: o.id } })}
          accessibilityLabel={`Dar gorjeta para ${o.courier}`}
        >
          <Ionicons name={tipped ? 'checkmark' : 'gift-outline'} size={14} color={tipped ? '#FFFFFF' : '#0B1124'} />
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.tipText, tipped && { color: '#FFFFFF' }]}>{tipped ? 'Gorjeta dada' : 'Gorjeta'}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

// Serviços contratados (motorista, motoboy, eletricista, diarista…): aparecem em Pedidos também.
function ServiceOrder({ r, onTrack }) {
  const { dispatch } = useStore();
  const p = r.provider;
  const status = r.done ? 'Concluído' : r.when ? `Agendado: ${r.when}` : r.status;
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between', marginBottom: 8 }}>
        <Text style={{ color: colors.text, fontWeight: '700', flex: 1 }}>{r.icon || '🧑‍🔧'} {r.serviceLabel}</Text>
        <Badge label={status} color={r.done ? colors.success : r.when ? colors.primary : colors.accent} />
      </Row>
      <Row>
        <Photo uri={p.photo} style={styles.courierPhoto} fallback="🧑" />
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={{ color: colors.text, fontWeight: '700' }}>{p.name} · <Text style={{ color: colors.accent }}>★ {String(p.rating).replace('.', ',')}</Text></Text>
          <Text style={{ color: colors.muted, fontSize: 12 }} numberOfLines={2}>
            {p.vehicle ? `${p.vehicle}${p.plate ? ` · ${p.plate}` : ''} · ` : ''}{r.from && r.from !== 'Sua localização atual' ? `saindo de ${r.from}` : 'no seu endereço'}
          </Text>
          {r.forOther ? (
            <Text style={{ color: colors.text, fontSize: 12, fontWeight: '700' }} numberOfLines={2}>
              👤 Para {r.forOther.name}{r.to && r.to !== '-' ? ` · até ${r.to}` : ''}
            </Text>
          ) : null}
          {!r.done && !r.when ? <Text style={{ color: colors.muted, fontSize: 12 }}>Chega em cerca de {r.eta} min</Text> : null}
        </View>
      </Row>
      <Row style={{ justifyContent: 'space-between', marginTop: 10 }}>
        <Text style={{ fontWeight: '700', color: colors.primaryDark }}>{r.price ? brl(r.price) : ''}</Text>
        <Row>
          {!r.done && !r.when ? <Button small variant="light" title="📍 Acompanhar no mapa" onPress={onTrack} /> : null}
          {r.done && !r.rated ? <Button small title="Avaliar" onPress={() => dispatch({ type: 'OPEN_RATE', kind: 'servico', refId: r.id })} /> : null}
          {r.done && r.rated ? <Badge label="Avaliado ⭐" color={colors.success} /> : null}
          <TouchableOpacity
            style={[styles.tipBtn, { marginLeft: 8 }]}
            onPress={() => dispatch({ type: 'OPEN_GIFT', to: { ...providerTarget(p), tip: true, orderId: r.id } })}
            accessibilityLabel={`Gorjeta para ${p.name}`}
          >
            <Ionicons name="gift-outline" size={14} color="#0B1124" />
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.tipText}>Gorjeta</Text>
          </TouchableOpacity>
        </Row>
      </Row>
    </Card>
  );
}

// Carrinho dentro de Pedidos: o que ainda não foi pago, com quantidade, total e pagamento.
function CartTab({ onPaid }) {
  const { state, dispatch } = useStore();
  // Frete para todo o Brasil escolhido no carrinho: { cep, frete: { loja: serviço }, total }.
  const [freteSel, setFreteSel] = useState({ cep: '', frete: {}, total: 0 });
  const [addEndereco, setAddEndereco] = useState(false);
  const semEndereco = !(state.enderecos || []).length;
  const realConta = conectado(state);
  useEffect(() => {
    if (realConta) carregarDescontoPrestador(dispatch).catch(() => {});
  }, [realConta]);
  const lines = state.cart.map((c) => ({ ...c, p: state.products.find((x) => x.id === c.productId) })).filter((l) => l.p);
  const songs = (state.musicCart || []).length;
  if (!lines.length && !songs) return <Empty text="Seu carrinho está vazio. Adicione produtos na Loja, na Comida ou pela Lotus." />;
  // Só músicas no carrinho: confirma a compra delas (com a ouvida extra), sem taxa de produto.
  if (!lines.length) return <MusicCart onDone={() => onPaid(false)} />;
  const promo = promoDiscount(state, lines.map((l) => ({ ...l, product: l.p })));
  const protection = protectionFee(state);
  const foodStores = [...new Set(lines.map((l) => storeOf(state, l.p.storeId)).filter((s) => isFoodStore(s)))];
  const foodSubtotal = lines.filter((l) => foodStores.some((s) => s.id === l.p.storeId)).reduce((n, l) => n + l.p.price * l.qty, 0);
  const tele = teleDoCarrinho(state, foodStores, foodSubtotal);
  const total = +(cartTotal(state) - promo.off + protection + (tele ? tele.cliente : 0) + freteSel.total).toFixed(2);
  const fromGift = Math.min(state.giftCredits || 0, total);
  const hasFood = foodStores.length > 0;
  const pay = () => {
    // Primeira compra: precisa de pelo menos um endereço de entrega salvo.
    if (semEndereco)
      return Alert.alert('Endereço de entrega', 'Antes da primeira compra, cadastre pelo menos um endereço de entrega. Fica salvo para as próximas.', [
        { text: 'Agora não', style: 'cancel' },
        { text: 'Adicionar endereço', onPress: () => setAddEndereco(true) },
      ]);
    if (freteSel.total > 0 && !freteSel.enderecoOk) return Alert.alert('Falta o endereço', 'Preencha rua, número, bairro, cidade, UF e o celular com DDD para a transportadora entregar.');
    const avail = state.wallet + (state.giftCredits || 0);
    const due = aPagar(state, total, freteSel.total);
    if (due > avail) return askPix({ amount: due, available: avail, label: 'Carrinho', onPaid: finish });
    finish();
  };
  const finish = async () => {
    if (freteSel.total > 0 && !freteSel.enderecoOk) return Alert.alert('Falta o endereço', 'Preencha rua, número, bairro, cidade, UF e o celular com DDD para a transportadora entregar.');
    const r = await finalizarCompra(state, dispatch, { cep: freteSel.cep, frete: freteSel.frete, address: freteSel.total > 0 ? freteSel.address : undefined, endereco: freteSel.total > 0 ? freteSel.endereco : undefined });
    if (!r.ok) return Alert.alert('Compra não finalizada', r.message);
    onPaid(hasFood);
    Alert.alert('Pedido confirmado! ✅', 'Pagamento protegido: o valor fica retido pelo Realyz e só é liberado para a loja quando você confirmar a entrega.');
  };
  return (
    <View>
      <MusicCart />
      {lines.map(({ p, qty }) => (
        <Card key={p.id}>
          <Row>
            <TouchableOpacity style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }} onPress={() => dispatch({ type: 'OPEN_COMPANY', id: p.storeId, product: p.id })} activeOpacity={0.7} accessibilityLabel={`Ver ${p.name} na loja`}>
              <ProductThumb product={p} size={52} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={{ color: colors.text, fontWeight: '700' }} numberOfLines={1}>{p.name}</Text>
                <Text style={{ color: colors.muted, fontSize: 12 }} numberOfLines={1}>
                  {(storeOf(state, p.storeId) || {}).name} · <Text style={{ color: colors.gold, fontWeight: '700' }}>ver loja ›</Text>
                </Text>
                <Text style={{ color: colors.primaryDark, fontWeight: '800', marginTop: 2 }}>{brl(p.price * qty)}</Text>
              </View>
            </TouchableOpacity>
            <Row>
              <TouchableOpacity style={styles.qBtn} onPress={() => dispatch({ type: 'CART_QTY', productId: p.id, delta: -1 })} accessibilityLabel={`Tirar um ${p.name}`}>
                <Ionicons name={qty === 1 ? 'trash-outline' : 'remove'} size={15} color={qty === 1 ? colors.danger : colors.text} />
              </TouchableOpacity>
              <Text style={styles.qNum}>{qty}</Text>
              <TouchableOpacity style={styles.qBtn} onPress={() => dispatch({ type: 'CART_QTY', productId: p.id, delta: 1 })} accessibilityLabel={`Mais um ${p.name}`}>
                <Ionicons name="add" size={15} color={colors.text} />
              </TouchableOpacity>
            </Row>
          </Row>
        </Card>
      ))}
      {/* Sem endereço salvo: pede antes de pagar (a primeira compra exige um). */}
      {semEndereco ? (
        <TouchableOpacity onPress={() => setAddEndereco(true)} activeOpacity={0.85} accessibilityLabel="Adicionar endereço de entrega">
          <Card style={{ borderWidth: 1.5, borderColor: colors.primary }}>
            <Row>
              <Ionicons name="location-outline" size={22} color={colors.primaryDark} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={{ color: colors.text, fontWeight: '800' }}>Adicione seu endereço de entrega</Text>
                <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>Obrigatório na primeira compra. Fica salvo para as próximas.</Text>
              </View>
              <Ionicons name="add-circle" size={24} color={colors.primary} />
            </Row>
          </Card>
        </TouchableOpacity>
      ) : (
        <Card>
          <Row>
            <Ionicons name="location" size={18} color={colors.primaryDark} />
            <Text style={{ flex: 1, marginLeft: 8, color: colors.text, fontSize: 13 }} numberOfLines={2}>
              <Text style={{ fontWeight: '800' }}>{principal(state).apelido}: </Text>{resumo(principal(state))}
            </Text>
            <TouchableOpacity onPress={() => setAddEndereco(true)} accessibilityLabel="Trocar endereço">
              <Text style={{ color: colors.primaryDark, fontWeight: '700', fontSize: 12 }}>Trocar</Text>
            </TouchableOpacity>
          </Row>
        </Card>
      )}
      <MeusEnderecos visible={addEndereco} novoDireto onClose={() => setAddEndereco(false)} />
      <FreteNacional state={state} onChange={setFreteSel} />
      <Card>
        {/* Taxa de proteção Realyz: aparece desde o primeiro item, com a explicação ao tocar. */}
        <TouchableOpacity onPress={() => Alert.alert('Taxa de proteção Realyz', PROTECTION_TEXT)} accessibilityLabel="O que é a taxa de proteção Realyz">
          <Row style={styles.sumRow}>
            <Text style={styles.sumLabel}>🛡️ Taxa de proteção Realyz <Text style={{ color: colors.primaryDark, fontWeight: '700' }}>ⓘ</Text></Text>
            <Text style={styles.sumValue}>{protection ? brl(protection) : 'Grátis (Score Diamante)'}</Text>
          </Row>
        </TouchableOpacity>
        {/* Entrega do Food: a mesma conta do carrinho do topo. */}
        {tele ? (
          <Row style={styles.sumRow}>
            <Text style={[styles.sumLabel, { flex: 1 }]} numberOfLines={2}>🛵 {tele.texto}</Text>
            <Text style={[styles.sumValue, tele.cliente === 0 && { color: colors.success }]}>{tele.cliente === 0 ? 'Grátis' : brl(tele.cliente)}</Text>
          </Row>
        ) : null}
        {freteSel.total > 0 ? (
          <Row style={styles.sumRow}>
            <Text style={styles.sumLabel}>📦 Frete</Text>
            <Text style={styles.sumValue}>{brl(freteSel.total)}</Text>
          </Row>
        ) : null}
        {promo.prestador > 0 ? (
          <Row style={styles.sumRow}>
            <Text style={styles.sumLabel}>🧾 Desconto do prestador</Text>
            <Text style={[styles.sumValue, { color: colors.success }]}>− {brl(promo.prestador)}</Text>
          </Row>
        ) : null}
        {promo.off - (promo.prestador || 0) > 0.001 ? (
          <Row style={styles.sumRow}>
            <Text style={styles.sumLabel}>🏷️ Créditos de parceiros</Text>
            <Text style={[styles.sumValue, { color: colors.success }]}>− {brl(promo.off - (promo.prestador || 0))}</Text>
          </Row>
        ) : null}
        {fromGift > 0 ? (
          <Row style={styles.sumRow}>
            <Text style={styles.sumLabel}>🎁 Créditos de presente</Text>
            <Text style={[styles.sumValue, { color: colors.success }]}>− {brl(fromGift)}</Text>
          </Row>
        ) : null}
        <Row style={styles.sumRow}>
          <Text style={styles.sumLabel}>Do saldo Realyz ({brl(state.wallet)})</Text>
          <Text style={styles.sumValue}>{brl(total - fromGift)}</Text>
        </Row>
        <Row style={[styles.sumRow, { marginTop: 4 }]}>
          <Text style={[styles.sumLabel, { color: colors.text, fontWeight: '800' }]}>Total</Text>
          <Text style={[styles.sumValue, { color: colors.primaryDark, fontSize: 18 }]}>{brl(total)}</Text>
        </Row>
        <Button title="Pagar com saldo Realyz" onPress={pay} style={{ marginTop: 10 }} />
        <Text style={{ color: colors.muted, fontSize: 11, textAlign: 'center', marginTop: 6 }}>Pagamento protegido · NF-e emitida automaticamente</Text>
      </Card>
    </View>
  );
}

// Ingresso de evento ou passagem comprada no Realyz.
function TicketOrder({ t }) {
  const { dispatch } = useStore();
  const ev = t.kind === 'evento' || !!t.eventId;
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
        <Text style={{ color: colors.text, fontWeight: '700', flex: 1 }} numberOfLines={1}>{ev ? '🎟️' : '🚌'} {t.title || t.name}</Text>
        <Badge label={t.used ? (ev ? 'Usado' : 'Viagem feita') : 'Válido'} color={t.used ? colors.success : colors.accent} />
      </Row>
      <Text style={{ color: colors.muted, fontSize: 12 }} numberOfLines={2}>
        {ev ? t.name : [t.name, t.when, t.seat ? `poltrona ${t.seat}` : null].filter(Boolean).join(' · ')}
        {t.table ? ` · Mesa ${t.table} reservada` : ''}
      </Text>
      {t.code ? <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>Código {t.code}</Text> : null}
      <Row style={{ justifyContent: 'space-between', marginTop: 10 }}>
        <Text style={{ fontWeight: '700', color: colors.primaryDark }}>{t.price ? brl(t.price) : 'Grátis'}</Text>
        <Button small variant="light" title={t.used ? 'Desfazer' : ev ? 'Já entrei no evento' : 'Já viajei'} onPress={() => dispatch({ type: 'TICKET_USED', id: t.id })} />
      </Row>
    </Card>
  );
}

// Pedido feito na mesa/balcão do lugar do evento (comanda).
function VenueOrder({ o }) {
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
        <Text style={{ color: colors.text, fontWeight: '700', flex: 1 }} numberOfLines={1}>🍹 {o.venue}{o.table ? ` · Mesa ${o.table}` : ' · Balcão'}</Text>
        <Badge label={o.status} color={o.status === 'Entregue' ? colors.success : colors.accent} />
      </Row>
      {o.items.map((i) => (
        <Text key={i.name} style={{ color: colors.muted }}>{i.qty}× {i.name}</Text>
      ))}
      <Text style={{ fontWeight: '700', color: colors.primaryDark, marginTop: 8 }}>{brl(o.total)}</Text>
    </Card>
  );
}

// Despesas: tudo o que saiu do bolso no Realyz, por setor, com o total.
function Expenses({ rows }) {
  const total = rows.reduce((n, r) => n + r.value, 0);
  const bySector = {};
  rows.forEach((r) => (bySector[r.sector] = (bySector[r.sector] || 0) + r.value));
  if (!rows.length) return <Empty text="Nenhuma despesa ainda. Tudo o que você comprar ou contratar aparece aqui." />;
  return (
    <View>
      <Card>
        <Text style={{ color: colors.muted, fontSize: 12 }}>Total gasto no Realyz</Text>
        <Text style={{ color: colors.primaryDark, fontWeight: '800', fontSize: 24, marginBottom: 6 }}>{brl(total)}</Text>
        {Object.keys(bySector).map((k) => (
          <Row key={k} style={styles.sumRow}>
            <Text style={styles.sumLabel}>{k}</Text>
            <Text style={styles.sumValue}>{brl(bySector[k])}</Text>
          </Row>
        ))}
      </Card>
      <Card>
        {rows.map((r, i) => (
          <Row key={r.id} style={[styles.sumRow, i ? { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 8, marginTop: 5 } : null]}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={{ color: colors.text, fontWeight: '600', fontSize: 13 }} numberOfLines={1}>{r.icon} {r.title}</Text>
              <Text style={{ color: colors.muted, fontSize: 11 }}>{r.sector}{r.done ? ' · concluído' : ' · em andamento'}</Text>
            </View>
            <Text style={[styles.sumValue, { color: colors.danger }]}>− {brl(r.value)}</Text>
          </Row>
        ))}
      </Card>
    </View>
  );
}

// Meus pedidos: registro de tudo o que foi comprado. Em andamento · Concluídos · Despesas,
// e por setor: Carrinho, Compras, Comida, Ingressos (eventos, passagens e comanda), Serviços, Propostas e Assinaturas.
export default function OrdersScreen({ navigate, explore }) {
  const { state, dispatch } = useStore();
  // Serviços que o cliente contratou (não os que ele recebe como prestador).
  const services = state.rides.filter((r) => r.provider && r.serviceKey);
  const isFood = (o) => pedidoDeComida(o, state.stores, isFoodStore);
  const food = state.orders.filter(isFood);
  const buys = state.orders.filter((o) => !isFood(o));
  const tickets = state.tickets || [];
  const venueOrders = state.venueOrders || [];
  const cartCount = state.cart.reduce((n, c) => n + c.qty, 0) + (state.musicCart || []).length;
  const cartSubtotal = +(cartTotal(state) + (state.musicCart || []).reduce((n, x) => n + x.price, 0)).toFixed(2);
  const [seg, setSeg] = useState(cartCount ? 'carrinho' : 'compras');
  // Shows de artistas que eu contratei, pedi orçamento ou com quem conversei (src/artistShows.js).
  const myShows = useShows().pedidos.filter((x) => x.lado === 'cliente');
  const showWaiting = myShows.filter((x) => ['aguardando', 'proposta', 'conversa'].includes(x.status));
  const showEnded = (x) => ['realizado', 'cancelado', 'recusado'].includes(x.status);
  useEffect(() => {
    if (conectado(state)) sincronizarPedidos().catch(() => {});
  }, []);
  // Aguardando retorno: chamados e pedidos que o cliente fez e ainda esperam a resposta do outro lado.
  const waiting = [
    ...(state.visits || []).filter((v) => v.status === 'aguardando').map((v) => ({ id: v.id, at: v.at || 0, icon: 'construct-outline', title: `${v.serviceLabel} · ${v.provider.name}`, text: v.outroDia ? `${v.provider.name.split(' ')[0]} está com a agenda cheia e sugeriu outro dia: ${v.outroDia}.` : `Chamado enviado para ${v.when ? v.when.toLowerCase() : 'assim que possível'}. Aguardando ${v.provider.name.split(' ')[0]} aceitar.`, note: `Taxa de visita de ${brl(v.fee)} reservada${v.descontoParceiro ? ` (com ${brl(v.descontoParceiro)} de desconto Parceiro Realyz)` : ''}. Se recusar, o valor volta na hora.`, outroDia: v.outroDia ? v : null })),
    ...Object.keys(state.negRequests || {}).filter((id) => state.negRequests[id] === 'aguardando').map((id) => { const l = listings.find((x) => x.id === id) || {}; return { id: 'neg' + id, at: 0, icon: 'pricetag-outline', title: l.title || 'Anúncio', text: `Interesse enviado. Aguardando ${l.who || 'o anunciante'} liberar a conversa.`, note: 'Você não paga nada por isso.' }; }),
    ...(state.onlineAppts || []).filter((x) => x.status === 'aguardando').map((x) => ({ id: x.id, at: x.at || 0, icon: 'videocam-outline', title: `${x.label || 'Atendimento online'} · ${x.p.name}`, text: `Agendamento pedido para ${x.when}. Aguardando ${x.p.name.split(' ')[0]} confirmar.`, note: 'Atendimento por chamada de vídeo aqui no Realyz. O valor só é repassado depois do atendimento.', online: x })),
    ...(state.reverseRequests || []).filter((r) => r.status === 'aberto' && !r.offers.length).map((r) => ({ id: r.id, at: r.at || 0, icon: 'megaphone-outline', title: r.title || r.text || 'Pedido publicado', text: 'Pedido publicado. Aguardando as primeiras propostas.', note: 'As propostas chegam na aba Propostas.' })),
  ];
  // Em andamento · Concluídos · Despesas (vale para Compras, Comida, Ingressos e Serviços).
  const [view, setView] = useState('andamento');
  useEffect(() => {
    if (explore && explore.tab === 'pedidos' && explore.seg) {
      setSeg(explore.seg);
      setView('andamento');
    }
  }, [explore]);
  useBack(view !== 'andamento' || seg !== 'compras', () => (view !== 'andamento' ? setView('andamento') : setSeg('compras')));
  const orderDone = (o) => o.status === 'Entregue' || o.status === 'Reembolsado' || o.status === 'Cancelado';
  const venueDone = (o) => o.status === 'Entregue';
  const showDone = view === 'concluidos';
  const pick = (arr, done) => arr.filter((x) => (showDone ? done(x) : !done(x)));
  const SEGS = [
    { key: 'carrinho', label: 'Carrinho', icon: 'bag-handle-outline', badge: cartCount || null },
    { key: 'aguardando', label: 'Aguardando', icon: 'hourglass-outline', badge: waiting.length + showWaiting.length || null },
    { key: 'compras', label: 'Compras', icon: 'cube-outline', badge: buys.filter((o) => !orderDone(o)).length || null },
    { key: 'comida', label: 'Comida', icon: 'restaurant-outline', badge: food.filter((o) => !orderDone(o)).length || null },
    { key: 'ingressos', label: 'Ingressos', icon: 'ticket-outline', badge: tickets.filter((t) => !t.used).length + venueOrders.filter((o) => !venueDone(o)).length || null },
    { key: 'shows', label: 'Shows', icon: 'mic-outline', badge: myShows.filter((x) => x.status === 'confirmado').length || null },
    { key: 'servicos', label: 'Serviços', icon: 'construct-outline', badge: services.filter((r) => !r.done).length + (state.onlineAppts || []).filter((x) => x.status === 'confirmado').length || null },
    { key: 'propostas', label: 'Propostas', icon: 'megaphone-outline', badge: state.reverseRequests.filter((r) => r.status === 'aberto' && r.offers.length).length || null },
    { key: 'assinaturas', label: 'Assinaturas', icon: 'repeat-outline', badge: state.subscriptions.filter((x) => x.status === 'ativa').length || null },
  ];
  const list = pick(seg === 'comida' ? food : buys, orderDone);
  const svcList = pick(services, (r) => !!r.done);
  const tkList = pick(tickets, (t) => !!t.used);
  const voList = pick(venueOrders, venueDone);
  // Despesas: tudo o que foi pago (pedidos, ingressos, comandas e serviços), do mais novo ao mais antigo.
  const expenses = [
    ...state.orders.filter((o) => o.total && o.status !== 'Reembolsado').map((o) => ({ id: o.id, at: o.at || 0, icon: isFood(o) ? '🍽️' : '📦', title: o.items.map((i) => i.name).join(', ') || o.store, sector: isFood(o) ? 'Comida' : 'Compras', value: o.total, done: orderDone(o) })),
    ...tickets.filter((t) => t.price).map((t) => ({ id: t.id, at: t.at || 0, icon: t.eventId ? '🎟️' : '🚌', title: t.title || t.name, sector: t.eventId ? 'Ingressos' : 'Passagens', value: t.price, done: !!t.used })),
    ...venueOrders.map((o) => ({ id: o.id, at: o.at || 0, icon: '🍹', title: `${o.venue} · ${o.items.map((i) => i.name).join(', ')}`, sector: 'No evento', value: o.total, done: venueDone(o) })),
    ...services.filter((r) => r.price).map((r) => ({ id: r.id, at: r.acceptedAt || 0, icon: r.icon || '🧑‍🔧', title: `${r.serviceLabel} · ${r.provider.name}`, sector: 'Serviços', value: r.price, done: !!r.done })),
    ...myShows.filter((x) => x.pago && ['aguardando', 'confirmado', 'realizado'].includes(x.status)).map((x) => ({ id: x.id, at: x.at || 0, icon: '🎤', title: `Show · ${x.artista.nome}`, sector: 'Shows', value: x.total, done: x.status === 'realizado' })),
  ].sort((a, b) => b.at - a.at);
  const statusSeg = ['compras', 'comida', 'ingressos', 'shows', 'servicos'].includes(seg);
  // Acompanhar ao vivo: { order } para entregas, { ride } para motorista e prestadores.
  const [track, setTrack] = useState(null);
  const [chatOrder, setChatOrder] = useState(null); // pedido atrasado: conversa com a loja
  const courierOf = (o) => (state.providers || []).find((x) => x.id === o.courierId) || (state.providers || []).find((x) => x.name === o.courier) || { name: o.courier || 'Entregador Realyz' };
  return (
    <Screen>
      <Title sub="Pagamento só é liberado para a loja ou o prestador quando você confirma a entrega">Meus pedidos</Title>
      <EntregasCliente />
      <View style={styles.viewRow}>
        {[['andamento', 'Em andamento'], ['concluidos', 'Concluídos'], ['despesas', 'Despesas']].map(([k, l]) => (
          <TouchableOpacity key={k} onPress={() => setView(k)} style={[styles.viewItem, view === k && styles.viewOn]} accessibilityLabel={l}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.viewText, view === k && styles.viewTextOn]}>{l}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {view === 'despesas' ? <Expenses rows={expenses} /> : null}
      {/* Carrinho em destaque: tudo que ainda não foi pago aparece aqui em cima, para revisar e confirmar. */}
      {view !== 'despesas' && cartCount ? (
        <TouchableOpacity
          onPress={() => { setView('andamento'); setSeg('carrinho'); }}
          activeOpacity={0.85}
          style={[styles.cartBar, seg === 'carrinho' && styles.cartBarOn]}
          accessibilityLabel={`Seu carrinho: ${cartCount} ${cartCount === 1 ? 'item' : 'itens'}, ${brl(cartSubtotal)}. Revisar e confirmar`}
        >
          <View style={styles.cartBarIcon}>
            <Ionicons name="bag-handle" size={20} color="#0B1124" />
            <View style={styles.cartBarBadge}>
              <Text numberOfLines={1} style={styles.cartBarBadgeText}>{cartCount > 9 ? '9+' : cartCount}</Text>
            </View>
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text numberOfLines={1} style={styles.cartBarTitle}>Seu carrinho · {brl(cartSubtotal)}</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.cartBarSub}>
              {seg === 'carrinho' ? 'Revise abaixo e confirme a compra' : `${cartCount} ${cartCount === 1 ? 'item esperando' : 'itens esperando'} você confirmar`}
            </Text>
          </View>
          <Ionicons name={seg === 'carrinho' ? 'chevron-down' : 'chevron-forward'} size={20} color="#0B1124" />
        </TouchableOpacity>
      ) : null}
      {view !== 'despesas' ? <SegTabs items={SEGS} value={seg} onChange={setSeg} rows={2} /> : null}
      {view === 'despesas' ? null : (
      <>
      {/* A Lotus avisa antes: uma oferta por vez, passando sozinha; "Ver todas" abre a lista. */}
      {view === 'andamento' && (seg === 'compras' || seg === 'servicos') ? <LotusNudges /> : null}
      {view === 'concluidos' ? <RecentDone /> : null}
      {!statusSeg && view === 'concluidos' ? <Text style={styles.hint}>Os concluídos ficam em Compras, Comida, Ingressos e Serviços.</Text> : null}

      {seg === 'ingressos' ? (
        tkList.length || voList.length ? (
          <>
            {tkList.map((t) => <TicketOrder key={t.id} t={t} />)}
            {voList.length ? <Text style={styles.h2}>Pedidos no local do evento</Text> : null}
            {voList.map((o) => <VenueOrder key={o.id} o={o} />)}
          </>
        ) : (
          <Empty text={showDone ? 'Nenhum ingresso usado ainda.' : 'Nenhum ingresso ou passagem ativa. Compre em Eventos, Transporte ou pela Lotus.'} />
        )
      ) : null}

      {seg === 'aguardando' ? showWaiting.map((x) => <ShowPedidoCard key={x.id} p={x} />) : null}
      {seg === 'shows' ? (
        pick(myShows, showEnded).length ? (
          pick(myShows, showEnded).map((x) => <ShowPedidoCard key={x.id} p={x} />)
        ) : (
          <Empty text={showDone ? 'Nenhum show concluído ainda.' : 'Nenhum show contratado. Ache artistas em Artistas (menu ⋮) e toque em Contratar.'} />
        )
      ) : null}
      {seg === 'aguardando' ? (
        waiting.length || showWaiting.length ? (
          waiting.map((w) => (
            <Card key={w.id}>
              <Row>
                <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={w.icon} size={18} color={colors.text} />
                </View>
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={{ color: colors.text, fontWeight: '800' }}>{w.title}</Text>
                  <Text style={{ color: colors.primaryDark, fontWeight: '700', fontSize: 12, marginTop: 2 }}>⏳ Aguardando retorno</Text>
                </View>
              </Row>
              <Text style={{ color: colors.text, fontSize: 13, marginTop: 8 }}>{w.text}</Text>
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 3 }}>{w.note}</Text>
              {w.outroDia ? (
                <Row style={{ marginTop: 10 }}>
                  <Button small title="Aceitar o novo dia" onPress={() => responderOutroDia(dispatch, w.outroDia, true).catch((e) => Alert.alert('Não deu para responder', e.message))} />
                  <View style={{ width: 8 }} />
                  <Button small variant="light" title="Não serve" onPress={() => responderOutroDia(dispatch, w.outroDia, false).catch((e) => Alert.alert('Não deu para responder', e.message))} />
                </Row>
              ) : null}
              {w.online ? (
                <Row style={{ marginTop: 10, justifyContent: 'space-between' }}>
                  <TouchableOpacity onPress={() => dispatch({ type: 'ONLINE_CANCEL', id: w.online.id })} accessibilityLabel="Cancelar agendamento">
                    <Text numberOfLines={1} style={{ color: colors.muted, fontWeight: '700', fontSize: 12 }}>Cancelar pedido</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => dispatch({ type: 'ONLINE_RESPOND', id: w.online.id, accept: true })} accessibilityLabel="Demonstração: simular confirmação do profissional">
                    <Text numberOfLines={1} style={{ color: colors.sponsored, fontWeight: '700', fontSize: 11 }}>Demonstração: simular confirmação</Text>
                  </TouchableOpacity>
                </Row>
              ) : null}
            </Card>
          ))
        ) : (
          <Empty text="Nada esperando resposta. Quando você chamar um prestador ou mandar interesse num anúncio, ele aparece aqui até ter retorno." />
        )
      ) : null}
      {seg === 'propostas' ? <ReversePost kinds={['servico', 'produto']} /> : null}
      {seg === 'assinaturas' ? <Subscriptions /> : null}
      {seg === 'carrinho' ? <CartTab onPaid={(hasFood) => setSeg(hasFood ? 'comida' : 'compras')} /> : null}

      {seg === 'servicos' && view === 'andamento'
        ? (state.onlineAppts || []).filter((x) => x.status === 'confirmado').map((x) => (
            <Card key={x.id}>
              <Row>
                <Ionicons name="videocam" size={18} color={colors.primary} />
                <Text numberOfLines={1} style={{ color: colors.text, fontWeight: '800', marginLeft: 8, flex: 1 }}>{x.label || 'Atendimento online'} · {x.p.name}</Text>
              </Row>
              <Text style={{ color: colors.success, fontWeight: '700', fontSize: 12, marginTop: 4 }}>✓ Confirmado · {x.when}</Text>
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 3 }}>No horário, entre na chamada em Serviços › Online.</Text>
            </Card>
          ))
        : null}
      {seg === 'servicos' ? (
        svcList.length || (view === 'andamento' && (state.onlineAppts || []).some((x) => x.status === 'confirmado')) ? (
          svcList.map((r) => <ServiceOrder key={r.id} r={r} onTrack={() => setTrack({ ride: r })} />)
        ) : (
          <Empty text={showDone ? 'Nenhum serviço concluído ainda.' : 'Nenhum serviço em andamento. Peça um eletricista, motorista ou outro prestador em Serviços ou pela Lotus.'} />
        )
      ) : null}

      {(seg === 'compras' || seg === 'comida') && !list.length ? (
        <Empty text={showDone ? `Nenhum pedido ${seg === 'comida' ? 'de comida ' : ''}concluído ainda.` : seg === 'comida' ? 'Nenhum pedido de comida em andamento. Peça na Comida ou pela Lotus.' : 'Nenhuma compra em andamento. Os produtos que você comprar na Loja aparecem aqui.'} />
      ) : null}
      {(seg === 'compras' || seg === 'comida' ? list : []).map((o) => {
        const idx = STEPS.indexOf(o.status);
        return (
          <Card key={o.id}>
            <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
              <Text style={{ color: colors.text, fontWeight: '700', flex: 1 }}>{o.store}</Text>
              <Badge label={statusText(o, isFood(o))} color={o.status === 'Entregue' ? colors.success : colors.accent} />
            </Row>
            {o.items.map((i) => {
              // Tocar no item leva ao produto dentro da loja de quem vendeu (para ver mais produtos dela).
              const prod = state.products.find((x) => x.name === i.name);
              const store = (state.stores || []).find((x) => (prod && x.id === prod.storeId) || x.name === o.store);
              return (
                <TouchableOpacity
                  key={i.name}
                  disabled={!store}
                  onPress={() => store && dispatch({ type: 'OPEN_COMPANY', id: store.id, product: prod ? prod.id : null })}
                  accessibilityLabel={`Ver ${i.name} na loja`}
                >
                  <Text style={{ color: colors.muted }}>
                    {i.qty}× {i.name}
                    {store ? <Text style={{ color: colors.gold, fontWeight: '700' }}>  ver na loja ›</Text> : null}
                  </Text>
                </TouchableOpacity>
              );
            })}
            {/* Frete nacional: vai pela transportadora (sem mapa do motoboy); mostra o serviço, o prazo e o rastreio. */}
            {o.frete ? (
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>
                📦 {o.frete.nome || 'Transportadora'}{o.frete.valor ? ` · ${brl(o.frete.valor)}` : ''}{o.frete.prazoDias ? ` · até ${o.frete.prazoDias} dias úteis depois de postado` : ''}
                {o.frete.rastreio ? '' : o.status !== 'Entregue' && o.status !== 'Cancelado' ? (o.frete.etiqueta ? '\nEtiqueta pronta: a loja vai postar o pacote. O rastreio aparece aqui.' : '\nO código de rastreio aparece aqui quando a loja postar.') : ''}
              </Text>
            ) : null}
            {o.frete && o.frete.rastreio ? (
              <TouchableOpacity onPress={() => Linking.openURL(`https://melhorrastreio.com.br/rastreio/${encodeURIComponent(o.frete.rastreio)}`)} accessibilityLabel={`Rastrear o pacote ${o.frete.rastreio}`}>
                <Text style={{ color: colors.primaryDark, fontWeight: '700', fontSize: 13, marginTop: 4 }}>🔎 Rastrear: {o.frete.rastreio} ›</Text>
              </TouchableOpacity>
            ) : null}
            {o.frete && o.frete.etiqueta && o.serverId && o.status !== 'Entregue' && o.status !== 'Cancelado' ? (
              <TouchableOpacity onPress={() => atualizarRastreio(o, dispatch).catch(() => {})} accessibilityLabel="Atualizar o rastreio">
                <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>↻ Atualizar rastreio</Text>
              </TouchableOpacity>
            ) : null}
            {o.status === 'A caminho' && !o.frete ? (
              <TouchableOpacity style={styles.trackBtn} onPress={() => setTrack({ order: o })} activeOpacity={0.85} accessibilityLabel="Acompanhar a entrega no mapa">
                <Ionicons name="navigate" size={16} color="#0B1124" />
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.trackText}>Acompanhar {isFood(o) ? 'o motoboy' : 'a entrega'} no mapa</Text>
                <View style={styles.trackLive} />
              </TouchableOpacity>
            ) : null}
            <Row style={{ marginTop: 10 }}>
              {STEPS.map((s, i) => (
                <View
                  key={s}
                  style={{
                    flex: 1,
                    height: 6,
                    borderRadius: 3,
                    marginRight: 4,
                    backgroundColor: i <= idx ? colors.primary : colors.border,
                  }}
                />
              ))}
            </Row>
            {o.nfe ? (
              <Text style={{ marginTop: 8, color: colors.success, fontSize: 12, fontWeight: '700' }}>🧾 NF-e nº {o.nfe} emitida automaticamente</Text>
            ) : null}
            {o.courier ? <CourierCard order={o} /> : null}
            {o.promoOff ? <Text style={{ marginTop: 6, color: colors.success, fontSize: 12, fontWeight: '700' }}>🏷️ Crédito de parceiro usado: − {brl(o.promoOff)}</Text> : null}
            <Row style={{ justifyContent: 'space-between', marginTop: 10 }}>
              <Text style={{ fontWeight: '700', color: colors.primaryDark }}>{brl(o.total)}</Text>
              {o.status === 'Entregue' ? (
                o.rated ? (
                  <Badge label="Avaliado ⭐" color={colors.success} />
                ) : (
                  <Button small title="Avaliar pedido" onPress={() => dispatch({ type: 'OPEN_RATE', kind: 'pedido', refId: o.id })} />
                )
              ) : null}
              {/* Pedido de loja do servidor: quem muda o status é a loja; aqui só acompanha. */}
              {!o.serverId && o.status !== 'Entregue' && o.status !== 'Reembolsado' && o.status !== 'Cancelado' ? (
                <Button
                  small
                  variant="light"
                  title={o.status === 'A caminho' ? 'Confirmar entrega' : o.status === 'Preparando' ? 'Simular: saiu para entrega' : 'Simular: loja aceitou'}
                  onPress={() => dispatch({ type: 'ADVANCE_ORDER', id: o.id })}
                />
              ) : null}
            </Row>
            {/* Antes do preparo o cliente pode cancelar. Quem cancela paga as taxas. */}
            {canCancel(o) ? (
              <TouchableOpacity
                style={[styles.lateBtn, { borderColor: colors.border }]}
                activeOpacity={0.85}
                accessibilityLabel="Cancelar pedido"
                onPress={() => {
                  const { fees, back } = cancelInfo(o);
                  Alert.alert(
                    'Cancelar pedido?',
                    `A loja ainda não começou a preparar. Voltam ${brl(back)} para a sua carteira. As taxas (${brl(fees)}) ficam retidas, porque quem cancela paga as taxas.`,
                    [
                      { text: 'Voltar', style: 'cancel' },
                      {
                        text: 'Cancelar pedido',
                        style: 'destructive',
                        onPress: () =>
                          o.serverId
                            ? cancelarPedido(o, dispatch).catch((e) => Alert.alert('Não deu para cancelar', e.message || 'Tente de novo.'))
                            : dispatch({ type: 'ORDER_CANCEL', id: o.id }),
                      },
                    ]
                  );
                }}
              >
                <Ionicons name="close-circle-outline" size={16} color={colors.muted} />
                <Text numberOfLines={1} style={[styles.lateText, { color: colors.muted }]}>Cancelar pedido</Text>
              </TouchableOpacity>
            ) : null}
            {/* Passou do prazo de entrega: contato com a loja por mensagens, dentro do pedido. */}
            {lateContact(o) ? (
              <TouchableOpacity style={styles.lateBtn} onPress={() => setChatOrder(o)} activeOpacity={0.85} accessibilityLabel={`Falar com ${o.store} sobre o atraso`}>
                <Ionicons name="chatbubble-ellipses-outline" size={16} color={colors.danger} />
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.lateText}>
                  {(state.orderChats || {})[o.id] && state.orderChats[o.id].blocked ? 'Conversa bloqueada · suporte Realyz' : 'Pedido atrasado · falar com a loja'}
                </Text>
              </TouchableOpacity>
            ) : null}
            {foodLateRefund(o) ? (
              <TouchableOpacity
                style={[styles.lateBtn, { backgroundColor: colors.danger, borderColor: colors.danger }]}
                activeOpacity={0.85}
                accessibilityLabel="Pedir o dinheiro de volta pelo atraso"
                onPress={() =>
                  Alert.alert(
                    'Dinheiro de volta',
                    `O pedido passou mais de 1 hora do prazo. ${brl(o.total)} voltam agora para a sua carteira e o valor é cobrado do restaurante.`,
                    [{ text: 'Cancelar', style: 'cancel' }, { text: 'Quero o reembolso', onPress: () => dispatch({ type: 'FOOD_LATE_REFUND', id: o.id }) }]
                  )
                }
              >
                <Ionicons name="cash-outline" size={16} color="#FFFFFF" />
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.lateText, { color: '#FFFFFF' }]}>Atrasou demais · quero meu dinheiro de volta</Text>
              </TouchableOpacity>
            ) : null}
            {/* Garantia Realyz: deu problema, abre um caso e o dinheiro volta. */}
            {orderCovered(o) || (state.disputes || []).some((d) => d.refId === o.id) ? (
              <GuaranteeButton kind="pedido" refId={o.id} title={`Pedido ${o.store}`} amount={o.total} deliveredAt={o.status === 'Entregue' ? o.deliveredAt : null} />
            ) : null}
          </Card>
        );
      })}
      </>
      )}
      {chatOrder ? (() => {
        const name = String(chatOrder.store || '').split(',')[0].trim();
        const st = (state.stores || []).find((x) => x.name === name);
        const chat = (state.orderChats || {})[chatOrder.id] || { messages: [] };
        return (
          <ChatModal
            visible
            hideVoice
            contact={{ id: st ? st.id : 'loja-' + chatOrder.id, name, photo: st ? st.cover : null, status: `Pedido atrasado · só mensagens` }}
            messages={[
              { from: 'system', text: 'Seu pedido passou do prazo. Explique o problema aqui: a loja responde por mensagem. Não é permitido passar telefone.', time: '' },
              ...chat.messages,
            ]}
            onSend={(m) => dispatch({ type: 'ORDER_CHAT_SEND', id: chatOrder.id, message: m })}
            blocked={chat.blocked}
            onBlocked={() => dispatch({ type: 'ORDER_CHAT_BLOCK', id: chatOrder.id, why: 'telefone' })}
            onClose={() => setChatOrder(null)}
          />
        );
      })() : null}
      {track && track.order ? (
        <DeliveryTracker
          visible
          onClose={() => setTrack(null)}
          trackId={track.order.id}
          kind={isFood(track.order) ? 'motoboy' : 'entregador'}
          who={courierOf(track.order)}
          from={track.order.store}
          to="Seu endereço"
          etaMin={isFood(track.order) ? 14 : 25}
          onArrived={() => {
            dispatch({ type: 'ADVANCE_ORDER', id: track.order.id });
            setTrack(null);
          }}
        />
      ) : null}
      {track && track.ride ? (
        <DeliveryTracker
          visible
          onClose={() => setTrack(null)}
          trackId={track.ride.id}
          kind={/motorista|carro|transporte|uber/i.test(`${track.ride.serviceKey} ${track.ride.serviceLabel}`) ? 'motorista' : /motoboy|entrega/i.test(`${track.ride.serviceKey} ${track.ride.serviceLabel}`) ? 'motoboy' : 'prestador'}
          who={track.ride.provider}
          from={track.ride.from && track.ride.from !== 'Sua localização atual' ? track.ride.from : `Saindo de perto de você`}
          to={track.ride.to || track.ride.address || 'Seu endereço'}
          etaMin={track.ride.eta || 10}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  cartBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F5C331', borderRadius: 18, paddingVertical: 12, paddingHorizontal: 14, marginBottom: 10, shadowColor: '#A8843A', shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 5 },
  cartBarOn: { borderWidth: 2, borderColor: '#0B1124' },
  cartBarIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.55)', alignItems: 'center', justifyContent: 'center' },
  cartBarBadge: { position: 'absolute', top: -3, right: -4, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: '#0B1124', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  cartBarBadgeText: { color: '#F5C331', fontSize: 10, fontWeight: '800' },
  cartBarTitle: { color: '#0B1124', fontWeight: '800', fontSize: 15.5 },
  cartBarSub: { color: '#3A3220', fontWeight: '600', fontSize: 12.5, marginTop: 1 },
  lateBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 10, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: colors.danger },
  lateText: { color: colors.danger, fontWeight: '700', marginLeft: 8, fontSize: 13 },
  trackBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5C331', borderRadius: 12, paddingVertical: 10, marginTop: 10 },
  trackText: { color: '#0B1124', fontWeight: '800', marginLeft: 6 },
  trackLive: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#16A34A', marginLeft: 8 },
  qBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center' },
  qNum: { width: 26, textAlign: 'center', fontWeight: '800', color: colors.text },
  sumRow: { justifyContent: 'space-between', paddingVertical: 3 },
  sumLabel: { color: colors.muted, fontSize: 13 },
  sumValue: { color: colors.text, fontWeight: '700', fontSize: 14 },
  viewRow: { flexDirection: 'row', marginTop: -8, marginBottom: 10 },
  viewItem: { paddingVertical: 6, paddingHorizontal: 10, marginRight: 4, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  viewOn: { borderBottomColor: colors.gold },
  viewText: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  viewTextOn: { color: colors.text, fontWeight: '800' },
  hint: { color: colors.muted, fontSize: 12, textAlign: 'center', marginBottom: 10 },
  recentTitle: { color: colors.text, fontWeight: '800', fontSize: 15, marginBottom: 2 },
  recentSub: { color: colors.muted, fontSize: 12, marginBottom: 8 },
  recentBtn: { borderWidth: 1, borderColor: colors.primary, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, marginRight: 8 },
  recentBtnMain: { backgroundColor: colors.primary },
  recentBtnText: { color: colors.primaryDark, fontWeight: '700', fontSize: 12.5 },
  recentDoneTag: { color: colors.muted, fontSize: 12.5, fontWeight: '700', marginRight: 14, paddingVertical: 8 },
  h2: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: 4, marginBottom: 8 },
  courier: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.cardAlt, borderRadius: 14, padding: 10, marginTop: 10 },
  courierPhoto: { width: 44, height: 44, borderRadius: 22 },
  tipBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F5C331', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 7, borderWidth: 1, borderColor: '#F5C331', marginLeft: 8 },
  tipText: { color: '#0B1124', fontWeight: '800', fontSize: 12, marginLeft: 4 },
});
