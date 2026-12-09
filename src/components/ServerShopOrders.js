// Painel da empresa: pedidos que chegaram pelo servidor do Realyz (clientes de verdade).
// A loja avança o status (Preparando → A caminho → Entregue) ou cancela, e o cliente vê na hora.
// Mudar um pedido pede a confirmação do rosto (quando o servidor exige).
import React, { useEffect, useState, useCallback } from 'react';
import { View, Alert, TouchableOpacity } from 'react-native';
import { Text, TextInput } from '../responsive';
import { useStore } from '../store';
import { api } from '../api';
import { colors, brl } from '../theme';
import { Card, Row, Button, Badge } from './ui';
import FaceCheck from './FaceCheck';
import { ChamarEntregador } from './Logistica';
import { conectado, carregarCarteira } from '../serverShop';
import { aCada } from '../ritmo';

// CEP de onde a loja despacha: sem ele, o cliente de outra cidade não consegue calcular o frete.
function CepDaLoja() {
  const [cep, setCep] = useState(null); // null = carregando
  const [edit, setEdit] = useState('');
  useEffect(() => {
    api('GET', '/companies/me').then((c) => { setCep((c && c.cep) || ''); setEdit((c && c.cep) || ''); }).catch(() => setCep(null));
  }, []);
  if (cep === null) return null;
  const salvar = async () => {
    try {
      const c = await api('PATCH', '/companies/me', { cep: edit.replace(/\D/g, '') });
      setCep(c.cep || '');
      Alert.alert('CEP salvo ✅', 'Clientes de outras cidades já conseguem calcular o frete dos seus produtos.');
    } catch (e) {
      Alert.alert('CEP não salvo', e.message);
    }
  };
  return (
    <View style={{ paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.border }}>
      <Text style={{ fontWeight: '700', color: colors.text }}>📦 Envio para todo o Brasil</Text>
      <Text style={{ color: colors.muted, fontSize: 12 }}>
        {cep ? `Você despacha do CEP ${cep}. O cliente escolhe a transportadora (Correios, Jadlog, Loggi…) e paga o frete no carrinho.` : 'Informe o CEP de onde você despacha para o cliente de outras cidades calcular o frete.'}
      </Text>
      <Row style={{ marginTop: 6 }}>
        <TextInput
          value={edit}
          onChangeText={(t) => setEdit(t.replace(/[^\d-]/g, '').slice(0, 9))}
          placeholder="CEP da loja"
          keyboardType="number-pad"
          style={{ flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7, color: colors.text }}
          accessibilityLabel="CEP de onde a loja despacha"
        />
        <Button small title="Salvar" onPress={salvar} style={{ marginLeft: 8 }} />
      </Row>
    </View>
  );
}

// Bônus de indicação: a loja pode pagar +5% para quem indicar os produtos dela (além dos 2% que o
// Realyz já repassa da comissão). Só é pago quando o pedido é entregue.
function BonusIndicacao() {
  const [on, setOn] = useState(null);
  useEffect(() => {
    api('GET', '/companies/me').then((c) => setOn(!!(c && c.indicacaoExtra))).catch(() => setOn(null));
  }, []);
  if (on === null) return null;
  const trocar = async () => {
    try {
      const c = await api('PATCH', '/companies/me', { indicacaoExtra: !on });
      setOn(!!c.indicacaoExtra);
    } catch (e) {
      Alert.alert('Não foi possível mudar', e.message);
    }
  };
  return (
    <TouchableOpacity onPress={trocar} accessibilityRole="switch" accessibilityState={{ checked: on }} style={{ paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.border }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={{ fontWeight: '700', color: colors.text, flex: 1 }}>🤝 Dar +5% para quem indicar</Text>
        <Badge label={on ? 'Ligado' : 'Desligado'} color={on ? colors.success : colors.muted} />
      </Row>
      <Text style={{ color: colors.muted, fontSize: 12 }}>
        Quem divulgar seus produtos e trouxer a venda ganha 2% (pago pelo Realyz){on ? ' + 5% pagos pela sua loja' : ''}. Só conta quando o pedido é entregue.
      </Text>
    </TouchableOpacity>
  );
}

const NEXT = { Recebido: 'Preparando', Preparando: 'A caminho', 'A caminho': 'Entregue' };
const LABEL = { Preparando: 'Aceitar e preparar', 'A caminho': 'Saiu para entrega', Entregue: 'Marcar entregue' };

export default function ServerShopOrders() {
  const { state, dispatch } = useStore();
  const [list, setList] = useState(null);
  const [face, setFace] = useState(null); // { id, status }
  const on = conectado(state) && (state.user.roles || []).includes('empresa');

  const load = useCallback(() => {
    api('GET', '/companies/me/orders').then(setList).catch(() => setList([]));
  }, []);
  useEffect(() => {
    if (!on) return;
    load();
    const t = aCada(load, 30000);
    return () => t.parar();
  }, [on, state.orders.length]);

  if (!on) return null;

  const mudar = async (id, status) => {
    try {
      await api('PATCH', `/orders/${id}`, { status });
      load();
      carregarCarteira(dispatch).catch(() => {});
    } catch (e) {
      if (e.code === 'verificacao_facial') return setFace({ id, status });
      // Plano da loja (servidor): escolhe no primeiro pedido, ou paga quando venceu, e tenta de novo.
      const deNovo = (fn) => fn().then(() => mudar(id, status)).catch((er) => Alert.alert('Plano da loja', er.message));
      if (e.code === 'escolher_plano')
        return Alert.alert('Plano da loja', `${e.message}\n\nFora o plano, o Realyz fica com 10% de cada venda.`, [
          { text: 'Agora não', style: 'cancel' },
          { text: 'Mensal · R$ 49,90', onPress: () => deNovo(() => api('POST', '/companies/me/plano', { plan: 'mensal' })) },
          { text: 'Anual · R$ 449,10', onPress: () => deNovo(() => api('POST', '/companies/me/plano', { plan: 'anual' })) },
        ]);
      if (e.code === 'plano_atrasado')
        return Alert.alert('Plano da loja', e.message, [
          { text: 'Agora não', style: 'cancel' },
          { text: 'Pagar o plano', onPress: () => deNovo(() => api('POST', '/companies/me/plano/pagar').then((r) => (carregarCarteira(dispatch).catch(() => {}), r))) },
        ]);
      Alert.alert('Pedido não atualizado', e.message);
    }
  };
  const cancelar = (o) =>
    Alert.alert('Cancelar pedido?', `O cliente recebe de volta ${brl(o.total + (o.protection || 0))}, e o estoque volta.`, [
      { text: 'Voltar', style: 'cancel' },
      { text: 'Cancelar pedido', style: 'destructive', onPress: () => mudar(o.id, 'Cancelado') },
    ]);

  const abertos = (list || []).filter((o) => o.status !== 'Entregue' && o.status !== 'Cancelado');
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
        <Text style={{ fontWeight: '800', color: colors.text }}>🛍️ Pedidos do Realyz</Text>
        <TouchableOpacity onPress={load} accessibilityLabel="Atualizar pedidos">
          <Text style={{ color: colors.primaryDark, fontWeight: '700' }}>Atualizar</Text>
        </TouchableOpacity>
      </Row>
      <CepDaLoja />
      <BonusIndicacao />
      {list === null ? <Text style={{ color: colors.muted }}>Carregando…</Text> : null}
      {list && !list.length ? <Text style={{ color: colors.muted }}>Nenhum pedido ainda. Os produtos que você publica aparecem na Loja e na Comida para todos.</Text> : null}
      {(list || []).slice(0, 20).map((o) => (
        <View key={o.id} style={{ paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.border }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text numberOfLines={1} style={{ fontWeight: '700', color: colors.text, flex: 1 }}>{o.buyer}</Text>
            <Badge label={o.status} color={o.status === 'Cancelado' ? colors.danger : o.status === 'Entregue' ? colors.success : colors.primary} />
          </Row>
          <Text style={{ color: colors.muted, fontSize: 12 }} numberOfLines={2}>
            {o.items.map((i) => `${i.qty}× ${i.name}`).join(' · ')}{o.address ? ` · ${o.address}` : ''}
          </Text>
          <Text style={{ color: colors.text, fontWeight: '700', marginTop: 2 }}>{brl(o.total)}</Text>
          {/* Frete nacional: vai pela transportadora que o cliente escolheu (o Realyz gera a etiqueta). */}
          {o.frete ? (
            <Text style={{ color: colors.primaryDark, fontSize: 12, marginTop: 2 }}>
              📦 Enviar por {o.frete.nome}{o.frete.cep ? ` para o CEP ${o.frete.cep}` : ''}. Frete já pago pelo cliente.
            </Text>
          ) : null}
          {o.status !== 'Cancelado' && o.status !== 'Entregue' && !o.frete ? <ChamarEntregador order={o} /> : null}
          {NEXT[o.status] ? (
            <Row style={{ marginTop: 6 }}>
              <Button small title={LABEL[NEXT[o.status]]} onPress={() => mudar(o.id, NEXT[o.status])} />
              <View style={{ width: 8 }} />
              <Button small variant="light" title="Cancelar" onPress={() => cancelar(o)} />
            </Row>
          ) : null}
        </View>
      ))}
      {abertos.length ? <Text style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>{abertos.length} em andamento</Text> : null}
      <FaceCheck
        visible={!!face}
        purpose="venda"
        refId={face && face.id}
        title="Confirme seu rosto para mudar o pedido"
        onDone={(ok) => {
          const f = face;
          setFace(null);
          if (ok && f) mudar(f.id, f.status);
        }}
        onClose={() => setFace(null)}
      />
    </Card>
  );
}
