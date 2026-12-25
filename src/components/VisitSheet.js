// Pedido de visita (cliente) e cartão de acompanhamento da visita.
// Regras em src/serviceVisits.js.
import React, { useEffect, useState } from 'react';
import { KeyboardLift } from '../keyboard';
import { GuaranteeButton } from './Guarantee';
import { visitCovered } from '../guarantee';
import { View, StyleSheet, Modal, ScrollView, TouchableOpacity, Alert, Platform } from 'react-native';
import { Text } from '../responsive';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore, serviceType } from '../store';
import { colors, brl, soft } from '../theme';
import { Photo, Input, Chip, Row } from './ui';
import { visitFee, visitDiscount, splitFee, REALYS_FEE_PCT, VISIT_STATUS } from '../serviceVisits';
import { pedirVisita, acaoVisita, carregarVisitas } from '../serverServices';
import { RelatorioCliente } from './RelatorioServico';
import Brilho from './Brilho';

const WHEN = ['Assim que possível', 'Hoje à tarde', 'Amanhã de manhã', 'Neste fim de semana'];

export function VisitRequestSheet({ provider: p, visible, onClose, address = '', onSent }) {
  const { state, dispatch } = useStore();
  const insets = useSafeAreaInsets();
  const [problem, setProblem] = useState('');
  const [addr, setAddr] = useState(address);
  const [when, setWhen] = useState(WHEN[0]);
  useEffect(() => {
    if (visible) {
      setProblem('');
      setAddr(address);
      setWhen(WHEN[0]);
    }
  }, [visible, p && p.id]);
  if (!p) return null;

  const fee = visitFee(p);
  const split = splitFee(fee, p.clienteFiel ? p.visitFeeCheia : null);
  const discount = visitDiscount(p);
  const type = serviceType(p.service) || { label: 'Serviço' };
  const first = p.name.split(' ')[0];

  const send = async () => {
    if (!problem.trim()) return Alert.alert('Conte o que precisa', `Escreva em poucas palavras o problema, para ${first} saber o que levar.`);
    if (state.wallet + (state.giftCredits || 0) < fee) return Alert.alert('Saldo insuficiente', `A taxa de visita é ${brl(fee)}. Adicione saldo em Carteira.`);
    // Prestador do servidor: o pedido vai para o celular dele e a taxa fica retida no Realyz.
    const r = await pedirVisita(state, dispatch, p, { serviceLabel: type.label, problem: problem.trim(), address: addr.trim(), when });
    if (!r.ok) return Alert.alert('Pedido não enviado', r.message);
    onClose();
    Alert.alert(
      'Pedido enviado ✅',
      `${brl(fee)} ficou retido no Realyz. Se ${first} recusar ou não aparecer, o valor volta para você. Acompanhe em Serviços › Minhas visitas.`
    );
    onSent && onSent();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardLift behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
        <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: 16 + insets.bottom }]}>
          <View style={styles.grip} />
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <Row style={{ marginBottom: 12 }}>
              <Photo uri={p.photo} style={styles.avatar} fallback="🧑" />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.title}>Pedir visita a {first}</Text>
                <Text style={styles.sub}>{type.label} · ID biométrico verificado</Text>
              </View>
              <TouchableOpacity onPress={onClose} style={styles.closeBtn} accessibilityLabel="Fechar">
                <Ionicons name="close" size={20} color={colors.text} />
              </TouchableOpacity>
            </Row>

            <Text style={styles.label}>O que você precisa?</Text>
            <Input placeholder="Ex.: chuveiro desarmando o disjuntor" value={problem} onChangeText={setProblem} multiline />
            <Text style={styles.label}>Endereço</Text>
            <Input placeholder="Rua, número e bairro" value={addr} onChangeText={setAddr} />
            <Text style={styles.label}>Quando</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 }}>
              {WHEN.map((w) => (
                <View key={w} style={{ marginBottom: 8 }}>
                  <Chip label={w} active={when === w} onPress={() => setWhen(w)} />
                </View>
              ))}
            </View>

            <View style={styles.feeBox}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={styles.feeLabel}>Taxa de visita</Text>
                <Text style={styles.feeValue}>{brl(fee)}</Text>
              </Row>
              <Line icon="lock-closed-outline" text="Fica retida no Realyz até você confirmar que a visita aconteceu." />
              <Line icon="return-down-back-outline" text={`Se ${first} recusar ou não aparecer, o valor volta na hora.`} />
              <Line icon="pie-chart-outline" text={`Depois da visita: ${brl(split.provider)} para ${first} e ${brl(split.realys)} (${REALYS_FEE_PCT}%) para o Realyz.`} />
              <Line icon="chatbubbles-outline" text="O valor do serviço vocês combinam direto. O Realyz não cobra nada sobre ele." />
              {discount ? <Line icon="pricetag-outline" color={colors.success} text={`${first} abate a taxa de visita no fechamento do serviço, se for contratado. O valor final é combinado entre vocês.`} /> : null}
            </View>

            <TouchableOpacity style={styles.sendBtn} onPress={send}><Brilho radius={14} />
              <Ionicons name="shield-checkmark" size={16} color={colors.onPrimary} />
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.sendText}>Pagar {brl(fee)} e pedir visita</Text>
            </TouchableOpacity>
            <Text style={styles.saldo}>Saldo Realyz: {brl(state.wallet)}</Text>
          </ScrollView>
        </View>
      </KeyboardLift>
    </Modal>
  );
}

function Line({ icon, text, color = colors.muted }) {
  return (
    <Row style={{ alignItems: 'flex-start', marginTop: 8 }}>
      <Ionicons name={icon} size={15} color={color === colors.muted ? colors.primary : color} style={{ marginTop: 1 }} />
      <Text style={{ color: color === colors.muted ? colors.text : color, fontSize: 13, marginLeft: 8, flex: 1, lineHeight: 18 }}>{text}</Text>
    </Row>
  );
}

// Cartão de uma visita pedida pelo cliente, com o próximo passo de cada etapa.
export function VisitCard({ visit: v }) {
  const { dispatch } = useStore();
  const st = VISIT_STATUS[v.status] || VISIT_STATUS.aguardando;
  const first = v.provider.name.split(' ')[0];
  // Visita com prestador do servidor: confirmar e "não veio" passam pelo servidor (o dinheiro está lá).
  const act = (type) => {
    if (v.serverId && (type === 'VISIT_CONFIRM' || type === 'VISIT_NO_SHOW')) {
      return acaoVisita(dispatch, v, type).catch((e) => Alert.alert('Não deu certo', e.message));
    }
    dispatch({ type, id: v.id });
  };

  const { state } = useStore();
  const showGuarantee = visitCovered(v) || (state.disputes || []).some((d) => d.refId === v.id);
  return (
    <View style={[styles.card, { borderColor: st.color }]}>
      <Row>
        <Ionicons name={st.icon} size={16} color={st.color} />
        <Text style={{ color: st.color, fontWeight: '700', marginLeft: 6, flex: 1 }}>{st.label}</Text>
        <Text style={{ color: colors.muted, fontSize: 12 }}>{brl(v.fee)}</Text>
      </Row>
      <Row style={{ marginTop: 8 }}>
        <Photo uri={v.provider.photo} style={styles.avatarSm} fallback="🧑" />
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={{ color: colors.text, fontWeight: '700' }}>
            {v.provider.name} · {v.serviceLabel}
          </Text>
          <Text style={{ color: colors.muted, fontSize: 12 }} numberOfLines={2}>
            {v.problem}
            {v.when ? ` · ${v.when}` : ''}
          </Text>
        </View>
      </Row>

      {v.status === 'aguardando' && v.serverId ? (
        <Text style={styles.hint}>A taxa está retida. {first} vai aceitar ou recusar, e você vê aqui na hora.</Text>
      ) : null}
      {v.status === 'aguardando' && !v.serverId ? (
        <>
          <Text style={styles.hint}>A taxa está retida. {first} vai aceitar ou recusar.</Text>
          <Text style={styles.demo}>Demonstração: simule a resposta do prestador</Text>
          <Row>
            <Small title="Prestador aceitou" onPress={() => dispatch({ type: 'VISIT_RESPOND', id: v.id, accept: true })} main />
            <Small title="Prestador recusou" onPress={() => dispatch({ type: 'VISIT_RESPOND', id: v.id, accept: false })} />
          </Row>
        </>
      ) : null}

      {v.status === 'aceita' ? (
        <>
          {/* Sem telefone do prestador para o cliente: contato e pagamento só pelo Realyz. */}
          <View style={styles.phone}>
            <Ionicons name="shield-checkmark-outline" size={15} color={colors.success} />
            <Text style={{ color: colors.text, marginLeft: 8, flex: 1, fontSize: 13 }}>
              {first} aceitou. Combinem tudo pelo chat do Realyz: é o que garante o seu dinheiro.
            </Text>
            <TouchableOpacity onPress={() => Alert.alert('Chat do Realyz', `Conversa com ${first} aberta.`)}>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: colors.primaryDark, fontWeight: '700' }}>Chat</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.hint}>Depois que {first} passar aí, confirme a visita. Só então o valor é liberado.</Text>
          <Row>
            <Small title="Confirmar visita" onPress={() => act('VISIT_CONFIRM')} main />
            <Small
              title="Não veio"
              danger
              onPress={() =>
                Alert.alert('Prestador não veio?', `A taxa de ${brl(v.fee)} volta para você e ${first} perde posição no ranking.`, [
                  { text: 'Cancelar', style: 'cancel' },
                  { text: 'Confirmar falta', style: 'destructive', onPress: () => act('VISIT_NO_SHOW') },
                ])
              }
            />
          </Row>
        </>
      ) : null}

      {/* Relatório do serviço: o prestador terminou e mandou; o cliente aprova e gera o QR Code. */}
      {v.serverId && v.relatorio ? <RelatorioCliente callId={v.serverId} resumo={v.relatorio} nome={first} onChange={() => carregarVisitas(state, dispatch).catch(() => {})} /> : null}

      {v.status === 'confirmada' ? (
        <>
          <Text style={styles.hint}>
            Taxa dividida: {brl(v.split.provider)} para {first} e {brl(v.split.realys)} para o Realyz. Agora combinem o valor do serviço direto
            {v.discount ? `. ${first} desconta a taxa de visita se for contratado.` : '.'}
          </Text>
          <Row>
            <Small title="Serviço concluído: avaliar" onPress={() => act('VISIT_DONE')} main />
          </Row>
        </>
      ) : null}

      {v.status === 'concluida' && !v.rated ? (
        <Row>
          <Small title={`Avaliar ${first}`} onPress={() => dispatch({ type: 'OPEN_RATE', kind: 'visita', refId: v.id })} main />
        </Row>
      ) : null}
      {v.status === 'concluida' && v.rated ? <Text style={styles.hint}>Avaliação enviada. Obrigado!</Text> : null}
      {v.status === 'recusada' ? <Text style={styles.hint}>Pedido recusado não recebe avaliação. Escolha outro prestador da lista.</Text> : null}
      {showGuarantee ? (
        <GuaranteeButton kind="visita" refId={v.id} title={`Visita: ${v.provider.name} · ${v.serviceLabel}`} amount={v.fee} giftPart={v.fromGift || 0} deliveredAt={v.confirmedAt || null} />
      ) : null}
    </View>
  );
}

function Small({ title, onPress, main, danger }) {
  return (
    <TouchableOpacity onPress={onPress} style={[styles.small, main && styles.smallMain, danger && styles.smallDanger]}>
      <Text style={{ color: main ? colors.onPrimary : danger ? colors.danger : colors.text, fontWeight: '700', fontSize: 12 }} numberOfLines={1}>
        {title}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(16,22,40,0.45)' },
  sheet: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 16, paddingTop: 8, maxHeight: '92%' },
  grip: { alignSelf: 'center', width: 44, height: 4, borderRadius: 2, backgroundColor: colors.border, marginBottom: 10 },
  avatar: { width: 46, height: 46, borderRadius: 15 },
  avatarSm: { width: 40, height: 40, borderRadius: 13 },
  title: { fontSize: 17, fontWeight: '800', color: colors.text },
  sub: { color: colors.muted, fontSize: 12 },
  closeBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cardAlt },
  label: { color: colors.text, fontWeight: '700', marginBottom: 6 },
  feeBox: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 12, marginTop: 4, ...soft },
  feeLabel: { color: colors.text, fontWeight: '700', fontSize: 15 },
  feeValue: { color: colors.primaryDark, fontWeight: '800', fontSize: 18 },
  sendBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, borderRadius: 14, paddingVertical: 14, marginTop: 14 },
  sendText: { color: colors.onPrimary, fontWeight: '800', marginLeft: 8, fontSize: 15 },
  saldo: { color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 8, marginBottom: 4 },
  card: { backgroundColor: colors.card, borderRadius: 16, borderWidth: 1.5, padding: 12, marginBottom: 10 },
  hint: { color: colors.muted, fontSize: 12, marginTop: 8, lineHeight: 17 },
  demo: { color: colors.sponsored, fontSize: 11, fontWeight: '700', marginTop: 8 },
  phone: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(30,158,99,0.08)', borderRadius: 12, padding: 10, marginTop: 10 },
  small: { flex: 1, minHeight: 38, borderRadius: 12, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', marginTop: 8, marginRight: 8, paddingHorizontal: 6 },
  smallMain: { backgroundColor: colors.primary, borderColor: colors.primary },
  smallDanger: { borderColor: 'rgba(217,83,79,0.5)' },
});
