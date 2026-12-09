// Painel da empresa: pedidos que chegaram pelo servidor do Realyz (clientes de verdade).
// A loja avança o status (Preparando → A caminho → Entregue) ou cancela, e o cliente vê na hora.
// Mudar um pedido pede a confirmação do rosto (quando o servidor exige).
import React, { useEffect, useState, useCallback } from 'react';
import { View, Alert, TouchableOpacity, Linking, StyleSheet } from 'react-native';
import { Text, TextInput } from '../responsive';
import { useStore } from '../store';
import { api } from '../api';
import { colors, brl } from '../theme';
import { Card, Row, Button, Badge } from './ui';
import FaceCheck from './FaceCheck';
import { ChamarEntregador } from './Logistica';
import { conectado, carregarCarteira } from '../serverShop';
import { aCada } from '../ritmo';

// Endereço de onde a loja despacha (CEP, rua, número, bairro, cidade, UF e telefone): o cliente de
// outra cidade calcula o frete pelo CEP, e o endereço completo vai como remetente na etiqueta.
const VAZIO = { cep: '', rua: '', numero: '', complemento: '', bairro: '', cidade: '', uf: '', telefone: '' };
function EnvioDaLoja() {
  const [salvo, setSalvo] = useState(null); // null = carregando
  const [f, setF] = useState(VAZIO);
  const [abrir, setAbrir] = useState(false);
  useEffect(() => {
    api('GET', '/companies/me')
      .then((c) => {
        const e = { ...VAZIO, ...((c && c.envio) || {}), cep: (c && c.cep) || '' };
        setSalvo(e);
        setF(e);
      })
      .catch(() => setSalvo(null));
  }, []);
  if (salvo === null) return null;
  const completo = !!(salvo.cep && salvo.rua && salvo.numero && salvo.cidade && salvo.telefone);
  const set = (k) => (t) => setF((x) => ({ ...x, [k]: t }));
  // CEP completo: busca rua, bairro, cidade e UF (ViaCEP, público e gratuito).
  const mudarCep = async (t) => {
    const d = t.replace(/\D/g, '').slice(0, 8);
    setF((x) => ({ ...x, cep: d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d }));
    if (d.length !== 8) return;
    try {
      const j = await (await fetch(`https://viacep.com.br/ws/${d}/json/`)).json();
      if (j && !j.erro) setF((x) => ({ ...x, rua: j.logradouro || x.rua, bairro: j.bairro || x.bairro, cidade: j.localidade || x.cidade, uf: j.uf || x.uf }));
    } catch (e) {}
  };
  const salvar = async () => {
    try {
      const { cep, ...envio } = f;
      const c = await api('PATCH', '/companies/me', { cep: cep.replace(/\D/g, ''), envio });
      const e = { ...VAZIO, ...(c.envio || {}), cep: c.cep || '' };
      setSalvo(e);
      setF(e);
      setAbrir(false);
      Alert.alert('Endereço salvo ✅', 'Clientes de outras cidades já calculam o frete, e as etiquetas saem com este endereço.');
    } catch (e) {
      Alert.alert('Endereço não salvo', e.message);
    }
  };
  const campo = (k, ph, extra = {}) => (
    <TextInput value={f[k]} onChangeText={k === 'cep' ? mudarCep : set(k)} placeholder={ph} placeholderTextColor={colors.muted} accessibilityLabel={ph} style={[styles.in, extra.style]} {...extra.props} />
  );
  return (
    <View style={{ paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.border }}>
      <TouchableOpacity onPress={() => setAbrir(!abrir)} accessibilityLabel="Endereço de despacho para o frete">
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={{ fontWeight: '700', color: colors.text, flex: 1 }}>📦 Envio para todo o Brasil</Text>
          <Badge label={completo ? 'Pronto' : 'Falta o endereço'} color={completo ? colors.success : colors.danger} />
        </Row>
        <Text style={{ color: colors.muted, fontSize: 12 }}>
          {completo
            ? `Despacha de ${salvo.rua}, ${salvo.numero} · ${salvo.cidade}/${salvo.uf} (CEP ${salvo.cep}). ${abrir ? '' : 'Toque para mudar.'}`
            : 'Informe de onde você despacha: o cliente de outra cidade calcula o frete e você gera a etiqueta aqui no pedido.'}
        </Text>
      </TouchableOpacity>
      {abrir || !completo ? (
        <View style={{ marginTop: 6 }}>
          {campo('cep', 'CEP da loja', { props: { keyboardType: 'number-pad', maxLength: 9 } })}
          {campo('rua', 'Rua / avenida')}
          <Row>
            {campo('numero', 'Número', { style: { flex: 0.5, marginRight: 6 } })}
            {campo('complemento', 'Complemento (opcional)', { style: { flex: 1 } })}
          </Row>
          {campo('bairro', 'Bairro')}
          <Row>
            {campo('cidade', 'Cidade', { style: { flex: 1, marginRight: 6 } })}
            {campo('uf', 'UF', { style: { flex: 0.3 }, props: { maxLength: 2, autoCapitalize: 'characters' } })}
          </Row>
          {campo('telefone', 'Telefone com DDD', { props: { keyboardType: 'phone-pad' } })}
          <Button small title="Salvar endereço" onPress={salvar} style={{ marginTop: 4 }} />
        </View>
      ) : null}
    </View>
  );
}

// Etiqueta do pedido por transportadora: gerar (o Realyz compra com o frete que o cliente pagou),
// imprimir de novo e ver o rastreio.
function EtiquetaDoPedido({ o, onMudou }) {
  const [ocupado, setOcupado] = useState(false);
  const abrirPdf = (url) => (url ? Linking.openURL(url) : Alert.alert('Etiqueta', 'O link da etiqueta ainda não ficou pronto. Tente imprimir de novo em instantes.'));
  const gerar = async () => {
    setOcupado(true);
    try {
      const r = await api('POST', `/orders/${o.id}/etiqueta`, {});
      onMudou && onMudou();
      Alert.alert('Etiqueta pronta ✅', 'Imprima, cole na caixa e leve o pacote a uma agência ou ponto da transportadora.', [
        { text: 'Depois' },
        { text: 'Imprimir agora', onPress: () => abrirPdf(r.url) },
      ]);
    } catch (e) {
      Alert.alert('Etiqueta não gerada', e.message);
    } finally {
      setOcupado(false);
    }
  };
  const imprimir = async () => {
    setOcupado(true);
    try {
      abrirPdf((await api('GET', `/orders/${o.id}/etiqueta`)).url);
    } catch (e) {
      Alert.alert('Não foi possível abrir a etiqueta', e.message);
    } finally {
      setOcupado(false);
    }
  };
  const ativo = o.status !== 'Cancelado' && o.status !== 'Entregue';
  return (
    <View style={{ marginTop: 4 }}>
      <Text style={{ color: colors.primaryDark, fontSize: 12 }}>
        📦 Enviar por {o.frete.nome}{o.frete.cep ? ` para o CEP ${o.frete.cep}` : ''}. Frete já pago pelo cliente.
        {o.frete.rastreio ? `\nRastreio: ${o.frete.rastreio}` : ''}
      </Text>
      {ativo && !o.frete.etiqueta ? <Button small title={ocupado ? 'Gerando…' : '🏷️ Gerar etiqueta'} onPress={gerar} disabled={ocupado} style={{ marginTop: 6 }} /> : null}
      {o.frete.etiqueta && o.frete.situacao !== 'cancelada' ? (
        <Button small variant="outline" title={ocupado ? 'Abrindo…' : '🖨️ Imprimir etiqueta'} onPress={imprimir} disabled={ocupado} style={{ marginTop: 6 }} />
      ) : null}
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
      <EnvioDaLoja />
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
          {o.frete ? <EtiquetaDoPedido o={o} onMudou={load} /> : null}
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

const styles = StyleSheet.create({
  in: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7, color: colors.text, marginBottom: 6 },
});

