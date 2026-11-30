// Planos do Date (Date+): cartão compacto e tela de assinatura com comparação com os concorrentes.
import React, { useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Modal, ScrollView, Alert } from 'react-native';
import { Text } from '../responsive';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../store';
import { colors, brl } from '../theme';
import { api } from '../api';
import { conectado, carregarCarteira } from '../serverShop';
import { askPix } from './PixPay';
import { DATE_PLANS, DATE_PLAN_PERKS, DATE_COMPETITORS, dateSub, planPoints, perMonth } from '../datePlans';

const ROSE = '#E0567A';
const day = (t) => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });

// Conta de verdade: a assinatura vem do servidor (vale em qualquer aparelho e no site).
function useServerDateSub() {
  const { state, dispatch } = useStore();
  const on = conectado(state);
  useEffect(() => {
    if (on) api('GET', '/date/assinatura').then((r) => dispatch({ type: 'DATE_SUB_SERVER', sub: r.sub })).catch(() => {});
  }, [on]);
  return on;
}

// Cartão que aparece no Date: mostra a assinatura ou chama para assinar.
export function DatePlanCard({ onOpen }) {
  const { state } = useStore();
  useServerDateSub();
  const sub = dateSub(state);
  return (
    <TouchableOpacity style={[st.card, sub && { borderColor: ROSE }]} onPress={onOpen} activeOpacity={0.85} accessibilityLabel="Planos do Date">
      <Text style={{ fontSize: 22 }}>💎</Text>
      <View style={{ flex: 1, marginLeft: 10 }}>
        <Text style={st.cardTitle}>{sub ? `Date+ ${sub.title} ativo` : 'Date+ a partir de R$ 9,90'}</Text>
        <Text style={st.cardSub}>{sub ? `Vale até ${day(sub.until)}` : 'Chamada de vídeo com seus crushes e mais charmes'}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </TouchableOpacity>
  );
}

export function DatePlansModal({ visible, onClose, reason }) {
  const { state, dispatch } = useStore();
  const insets = useSafeAreaInsets();
  const [pick, setPick] = useState('mensal');
  const sub = dateSub(state);
  const plan = DATE_PLANS.find((p) => p.id === pick);
  const real = useServerDateSub();

  const buy = (pay) => {
    // Conta de verdade: paga com o saldo da carteira ou com Pix, pelo servidor. Não renova sozinho.
    if (real && pay === 'pontos') return Alert.alert('Date+', 'Na sua conta, o Date+ é pago com o saldo da carteira ou com Pix.');
    const cost = pay === 'pontos' ? `${planPoints(plan)} pontos` : brl(plan.price);
    if (pay === 'pontos' && state.points < planPoints(plan)) return Alert.alert('Pontos insuficientes', `Você tem ${state.points} pontos.`);
    // Pix (ou saldo que não dá): o Pix vira saldo e a assinatura sai na hora (askPix → onPaid).
    if (pay === 'pix' || (pay !== 'pontos' && state.wallet < plan.price))
      return askPix({ amount: plan.price, available: pay === 'pix' ? 0 : state.wallet, label: `Date+ ${plan.title}`, onPaid: () => assinar('saldo') });
    Alert.alert(`Date+ ${plan.title}`, `${plan.days} dias por ${cost}.${sub ? '\n\nOs dias somam no fim da assinatura atual.' : ''}\n\nNão renova sozinho: quando vencer, você renova aqui quando quiser.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Assinar',
        onPress: () => assinar(pay),
      },
    ]);
  };
  const assinar = (pay) => {
          if (real) {
            api('POST', '/date/assinatura', { planId: plan.id, pay })
              .then((r) => {
                dispatch({ type: 'DATE_SUB_SERVER', sub: r.sub });
                carregarCarteira(dispatch).catch(() => {});
                Alert.alert('Date+ ativo 💎', `Vale até ${day(r.sub.until)}.`);
                onClose();
              })
              .catch((e) => Alert.alert('Não deu certo', e.message));
            return;
          }
          dispatch({ type: 'DATE_SUBSCRIBE', planId: plan.id, pay });
          onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
        <View style={st.head}>
          <TouchableOpacity onPress={onClose} style={st.close} accessibilityLabel="Fechar">
            <Ionicons name="close" size={22} color={colors.text} />
          </TouchableOpacity>
          <Text style={st.title}>Date+</Text>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 + insets.bottom }}>
          {reason ? <Text style={st.reason}>{reason}</Text> : null}
          {DATE_PLAN_PERKS.map((t) => (
            <View key={t} style={st.perk}>
              <Ionicons name="checkmark-circle" size={18} color={ROSE} />
              <Text style={st.perkText}>{t}</Text>
            </View>
          ))}

          <View style={{ marginTop: 14 }}>
            {DATE_PLANS.map((p) => {
              const on = p.id === pick;
              return (
                <TouchableOpacity key={p.id} style={[st.plan, on && st.planOn]} onPress={() => setPick(p.id)} activeOpacity={0.85}>
                  <View style={[st.radio, on && { borderColor: ROSE }]}>{on ? <View style={st.radioDot} /> : null}</View>
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={st.planTitle}>
                      {p.title}
                      {p.best ? <Text style={{ color: ROSE }}>  · mais escolhido</Text> : null}
                    </Text>
                    <Text style={st.planHint}>{p.hint}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={st.price}>{brl(p.price)}</Text>
                    <Text style={st.planHint}>{p.days >= 30 ? `${brl(perMonth(p))}/mês` : `${p.days} dias`}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity style={st.buy} onPress={() => buy('saldo')}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={st.buyText}>Assinar com saldo · {brl(plan.price)}</Text>
          </TouchableOpacity>
          {real ? (
            <TouchableOpacity style={[st.buy, st.buyAlt]} onPress={() => buy('pix')}>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[st.buyText, { color: ROSE }]}>Pagar com Pix · {brl(plan.price)}</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={[st.buy, st.buyAlt]} onPress={() => buy('pontos')}>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[st.buyText, { color: ROSE }]}>Usar pontos · {planPoints(plan)} pontos</Text>
            </TouchableOpacity>
          )}
          {/* Sem renovação automática: quando vencer, renova aqui com o saldo ou com Pix. */}
          <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 12 }}>Não renova sozinho. Quando vencer, você renova aqui quando quiser.</Text>

          {/* Comparação sem nome de marca: só a faixa de preço dos outros apps (a lista com os nomes fica no painel do administrador). */}
          <Text style={st.h}>Compare com os outros apps (por mês)</Text>
          <View style={st.cmpRow}>
            <Text style={[st.cmpName, { color: ROSE, fontWeight: '800' }]}>Realyz Date+</Text>
            <Text style={[st.cmpVal, { color: ROSE, fontWeight: '800' }]}>{brl(14.9)}</Text>
          </View>
          <View style={st.cmpRow}>
            <Text style={st.cmpName}>Outros apps de relacionamento</Text>
            <Text style={st.cmpVal}>{`${brl(Math.min(...DATE_COMPETITORS.map((c) => c.mes)))} a ${brl(Math.max(...DATE_COMPETITORS.map((c) => c.mes)))}`}</Text>
          </View>
          <Text style={st.note}>Faixa de preço cheio de tabela nas lojas do Brasil em 2026; pode variar por idade e promoção.</Text>
          <Text style={st.note}>Chamada de vídeo só com quem já é crush e está online. A chamada não toca nem faz bip: chega como convite na tela.</Text>
        </ScrollView>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: colors.border, marginBottom: 12 },
  cardTitle: { color: colors.text, fontWeight: '800' },
  cardSub: { color: colors.muted, fontSize: 12, marginTop: 2 },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8 },
  close: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 20, fontWeight: '800', color: colors.text, marginLeft: 4 },
  reason: { backgroundColor: '#FDECF1', color: '#8A2340', padding: 12, borderRadius: 12, marginBottom: 12, fontWeight: '600' },
  perk: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  perkText: { color: colors.text, marginLeft: 8, flex: 1 },
  plan: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 14, padding: 14, borderWidth: 1.5, borderColor: colors.border, marginBottom: 10 },
  planOn: { borderColor: ROSE, backgroundColor: '#FFF6F8' },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: ROSE },
  planTitle: { color: colors.text, fontWeight: '800' },
  planHint: { color: colors.muted, fontSize: 12, marginTop: 2 },
  price: { color: colors.text, fontWeight: '800', fontSize: 16 },
  buy: { backgroundColor: ROSE, borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginTop: 6 },
  buyAlt: { backgroundColor: '#fff', borderWidth: 1.5, borderColor: ROSE, marginTop: 10 },
  buyText: { color: '#fff', fontWeight: '800' },
  h: { color: colors.text, fontWeight: '800', marginTop: 22, marginBottom: 8 },
  cmpRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  cmpName: { color: colors.text },
  cmpVal: { color: colors.text, fontWeight: '700' },
  note: { color: colors.muted, fontSize: 11, marginTop: 8 },
});
