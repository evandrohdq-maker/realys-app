// Perfil do órgão público (conta criada no "Cadastre-se › Órgão público").
//  - Órgão: o perfil (foto, descrição, localização, contatos oficiais e vitrine), editável, com o botão
//    "Nova solicitação" para pedir orçamentos e serviços aos prestadores e fornecedores da cidade.
//  - Solicitações: os pedidos, os orçamentos, a escolha, o relatório final e o PDF da pesquisa de preços.
//  - Eventos: eventos da comunidade com ingresso e vendas (lanche, rifas, arrecadações), pela loja da conta.
import React, { useState } from 'react';
import { View, ScrollView, TouchableOpacity, Alert, ActivityIndicator, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { Text, TextInput } from '../../responsive';
import { useStore } from '../../store';
import { api, serverOn, uploadMedia } from '../../api';
import { colors } from '../../theme';
import { Button, Row } from '../../components/ui';
import { CartaoOrgao, PedidosOrgao } from '../../components/Licitacoes';
import ServerEventsPanel from '../../components/ServerEventsPanel';
import ServerShopOrders from '../../components/ServerShopOrders';

function useOrgao() {
  const [o, setO] = useState(null);
  const [erro, setErro] = useState(null);
  const carregar = React.useCallback(() => api('GET', '/orgao').then((r) => (setO(r.orgao), setErro(null))).catch(setErro), []);
  React.useEffect(() => {
    if (serverOn()) carregar();
  }, [carregar]);
  return { o, setO, erro, carregar };
}

export function OrgaoScreen() {
  const { dispatch } = useStore();
  const { o, setO, erro } = useOrgao();
  const [editando, setEditando] = useState(false);
  if (!serverOn()) return <View style={st.vazio}><Text style={st.txt}>O perfil do órgão funciona com a conta ligada ao servidor do Realyz.</Text></View>;
  if (erro) return <View style={st.vazio}><Text style={st.txt}>{erro.message}</Text></View>;
  if (!o) return <ActivityIndicator color={colors.primaryDark} style={{ marginTop: 40 }} />;
  if (editando) return <EditarOrgao o={o} onPronto={(n) => (setO(n), setEditando(false))} onCancelar={() => setEditando(false)} />;
  const tirar = (v) =>
    Alert.alert('Tirar da vitrine?', v.legenda || 'Esta foto sai do seu perfil.', [
      { text: 'Voltar', style: 'cancel' },
      { text: 'Tirar', style: 'destructive', onPress: () => api('DELETE', `/orgao/vitrine/${v.id}`).then(setO).catch((e) => Alert.alert('Vitrine', e.message)) },
    ]);
  const addVitrine = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (r.canceled || !r.assets || !r.assets[0]) return;
    try {
      const url = await uploadMedia(r.assets[0].uri, r.assets[0].mimeType || 'image/jpeg');
      Alert.prompt
        ? Alert.prompt('Legenda', 'Conte o que é (obra, evento, ação).', (legenda) => api('POST', '/orgao/vitrine', { arquivo: url, legenda }).then(setO).catch((e) => Alert.alert('Vitrine', e.message)))
        : setO(await api('POST', '/orgao/vitrine', { arquivo: url, legenda: '' }));
    } catch (e) {
      Alert.alert('Vitrine', e.message);
    }
  };
  return (
    <View style={{ flex: 1 }}>
      {o.status !== 'aprovado' ? (
        <View style={st.faixa}>
          <Ionicons name={o.status === 'pendente' ? 'time-outline' : 'close-circle-outline'} size={18} color={colors.primaryDark} />
          <Text style={[st.txt, { flex: 1, marginLeft: 8 }]}>{o.status === 'pendente' ? 'Cadastro em análise pelo Realyz. Enquanto isso, complete o perfil. As solicitações e o selo Gov liberam quando aprovado.' : 'O cadastro não foi aprovado. Fale com o suporte do Realyz.'}</Text>
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <CartaoOrgao o={o} rodape={(v) => <TouchableOpacity onPress={() => tirar(v)}><Text style={st.link}>Tirar</Text></TouchableOpacity>} />
      </View>
      <View style={st.barra}>
        <Button small variant="light" title="Editar perfil" onPress={() => setEditando(true)} style={{ flex: 1 }} />
        <Button small variant="light" title="+ Vitrine" onPress={addVitrine} style={{ flex: 1 }} />
        <Button small title="Nova solicitação" disabled={o.status !== 'aprovado'} onPress={() => dispatch({ type: 'NAV_REQUEST', go: { tab: 'solicitacoes', novo: Date.now() } })} style={{ flex: 1.3 }} />
      </View>
    </View>
  );
}

function EditarOrgao({ o, onPronto, onCancelar }) {
  const [f, setF] = useState({ descricao: o.descricao, endereco: o.endereco, telefone: o.telefone, emailOficial: o.emailOficial, site: o.site, horario: o.horario, lat: o.lat, lng: o.lng, foto: o.foto });
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setF({ ...f, [k]: v });
  const aqui = async () => {
    const p = await Location.requestForegroundPermissionsAsync();
    if (p.status !== 'granted') return Alert.alert('Localização', 'Libere a localização para marcar o órgão no mapa.');
    const l = await Location.getCurrentPositionAsync({});
    setF({ ...f, lat: l.coords.latitude, lng: l.coords.longitude });
    Alert.alert('Localização', 'Marcamos o local onde você está agora. Faça isso de dentro do órgão.');
  };
  const trocarFoto = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8, allowsEditing: true, aspect: [1, 1] });
    if (r.canceled || !r.assets || !r.assets[0]) return;
    try {
      setF({ ...f, foto: await uploadMedia(r.assets[0].uri, r.assets[0].mimeType || 'image/jpeg') });
    } catch (e) {
      Alert.alert('Foto', e.message);
    }
  };
  const salvar = async () => {
    setBusy(true);
    try {
      onPronto(await api('PUT', '/orgao/perfil', f));
    } catch (e) {
      Alert.alert('Não salvou', e.message);
    } finally {
      setBusy(false);
    }
  };
  const campo = (k, label, ph, extra = {}) => (
    <>
      <Text style={st.label}>{label}</Text>
      <TextInput value={f[k] || ''} onChangeText={set(k)} placeholder={ph} placeholderTextColor={colors.muted} style={[st.input, extra.multiline && { minHeight: 90 }]} {...extra} />
    </>
  );
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Text style={st.h}>Editar perfil do órgão</Text>
      <Button small variant="light" title={f.foto ? 'Trocar foto ou brasão' : 'Pôr foto ou brasão'} onPress={trocarFoto} style={{ alignSelf: 'flex-start', marginTop: 8 }} />
      {campo('descricao', 'Sobre o órgão', 'O que o órgão faz, quem atende, projetos', { multiline: true })}
      {campo('endereco', 'Endereço', 'Rua, número, bairro')}
      <Row style={{ marginTop: 8, gap: 8 }}>
        <Button small variant="light" title="Marcar no mapa (estou no local)" onPress={aqui} />
        {f.lat != null ? <Text style={st.mini}>📍 marcado</Text> : null}
      </Row>
      {campo('telefone', 'Telefone oficial', '(54) 0000-0000', { keyboardType: 'phone-pad' })}
      {campo('emailOficial', 'E-mail oficial', 'contato@orgao.gov.br', { keyboardType: 'email-address', autoCapitalize: 'none' })}
      {campo('site', 'Site', 'https://', { autoCapitalize: 'none' })}
      {campo('horario', 'Horário de atendimento', 'Seg a sex, 8h às 17h')}
      <Row style={{ gap: 8, marginTop: 16 }}>
        <Button title={busy ? 'Salvando…' : 'Salvar'} disabled={busy} onPress={salvar} style={{ flex: 1 }} />
        <Button variant="light" title="Cancelar" onPress={onCancelar} style={{ flex: 1 }} />
      </Row>
    </ScrollView>
  );
}

// Solicitações: os pedidos de orçamento e serviço do órgão. "Nova solicitação" do perfil abre o formulário.
export function SolicitacoesOrgaoScreen({ explore }) {
  const novo = explore && explore.tab === 'solicitacoes' ? explore.novo || 0 : 0;
  if (!serverOn()) return <View style={st.vazio}><Text style={st.txt}>As solicitações funcionam com a conta ligada ao servidor do Realyz.</Text></View>;
  return <PedidosOrgao abrirNovo={novo} />;
}

// Eventos e vendas da comunidade (festa junina, rifas, lanche, arrecadações), com ingresso pelo Realyz.
export function EventosOrgaoScreen() {
  const { dispatch } = useStore();
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Text style={st.h}>Eventos e vendas da comunidade</Text>
      <Text style={st.mini}>Festa da escola, campanha, rifa, venda de lanche: publique o evento com ingresso e acompanhe as vendas. O dinheiro entra na carteira do órgão, sem taxa do Realyz: órgão público é isento nas vendas, nos ingressos e no plano da loja. Cada evento ganha divulgação grátis na cidade.</Text>
      <ServerEventsPanel />
      <Button variant="light" title="Produtos à venda (lanche, camisetas, rifas)" onPress={() => dispatch({ type: 'NAV_REQUEST', go: { tab: 'estoque' } })} style={{ marginTop: 10 }} />
      <ServerShopOrders />
    </ScrollView>
  );
}

const st = StyleSheet.create({
  vazio: { flex: 1, padding: 24, justifyContent: 'center' },
  txt: { color: colors.text, fontSize: 14, lineHeight: 20 },
  mini: { color: colors.muted, fontSize: 12, marginTop: 4 },
  h: { color: colors.text, fontSize: 18, fontWeight: '800' },
  link: { color: colors.primaryDark, fontWeight: '800', paddingVertical: 4 },
  label: { color: colors.text, fontWeight: '700', fontSize: 13, marginTop: 14 },
  input: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, color: colors.text, marginTop: 6 },
  faixa: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primaryLight, padding: 12, margin: 12, marginBottom: 0, borderRadius: 12 },
  barra: { flexDirection: 'row', gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.card },
});
