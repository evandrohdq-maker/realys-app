// Órgãos públicos esperando liberação (pedidos de orçamento): o administrador confere se a pessoa
// representa mesmo o órgão (ligação para o telefone oficial, e-mail institucional ou ofício) e libera.
import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Alert, Linking } from 'react-native';
import { Text as T, TextInput } from '../../responsive';
import { api, serverOn } from '../../api';
import { colors, soft } from '../../theme';
import { Button, Row } from '../../components/ui';

const Text = T;
const dia = (t) => (t ? new Date(t).toLocaleDateString('pt-BR') : '');

// Retratações dos prestadores que estão "Em análise" (notas baixas de órgãos). O Realyz lê, pode ligar
// para o órgão e decide: aprovar (volta em recuperação, 3 serviços de teste) ou recusar (com o motivo).
// Também dá para tirar uma avaliação que for vingança, ofensa ou não tiver nada a ver com o serviço.
export function AdminRetratacoes() {
  const [lista, setLista] = useState(null);
  const [resp, setResp] = useState({});
  const carregar = () => api('GET', '/admin/retratacoes').then(setLista).catch(() => setLista([]));
  useEffect(() => { if (serverOn()) carregar(); }, []);
  if (!serverOn() || !lista) return null;
  const decidir = (r, aprovar) => api('POST', `/admin/retratacoes/${r.cnpj}/${aprovar ? 'aprovar' : 'recusar'}`, { motivo: resp[r.cnpj] || '' }).then(carregar).catch((e) => Alert.alert('Retratação', e.message));
  const tirar = (a) => Alert.alert('Tirar avaliação', 'Só tire se for vingança, ofensa ou não tiver nada a ver com o serviço. Escreva o motivo no campo de resposta antes.', [
    { text: 'Cancelar' },
    { text: 'Tirar', style: 'destructive', onPress: () => api('POST', `/admin/avaliacoes-orgao/${a.id}/remover`, { motivo: Object.values(resp).find(Boolean) || '' }).then(carregar).catch((e) => Alert.alert('Avaliação', e.message)) },
  ]);
  return (
    <View style={[st.card, soft]}>
      <Text style={st.h}>Retratações de prestadores ({lista.length})</Text>
      {!lista.length ? <Text style={st.mini}>Nenhuma retratação esperando.</Text> : null}
      {lista.map((r) => (
        <View key={r.cnpj} style={st.item}>
          <Text style={st.nome}>{r.empresa}</Text>
          <Text style={st.mini}>CNPJ {r.cnpj} · em análise desde {dia(r.desde)} · {r.motivo}</Text>
          <Text style={[st.mini, { marginTop: 6, fontWeight: '700' }]}>O que aconteceu:</Text>
          <Text style={st.txt}>{r.retratacao.oQueAconteceu}</Text>
          <Text style={[st.mini, { marginTop: 4, fontWeight: '700' }]}>O que vai mudar:</Text>
          <Text style={st.txt}>{r.retratacao.oQueVaiMudar}</Text>
          <Text style={[st.mini, { marginTop: 6, fontWeight: '700' }]}>Notas baixas:</Text>
          {r.avaliacoesRuins.map((a) => (
            <View key={a.id} style={{ marginTop: 4 }}>
              <Text style={st.txt}>{'⭐'.repeat(a.estrelas)} · {a.orgao} · {a.servico} · {dia(a.data)}</Text>
              {a.comentario ? <Text style={st.mini}>"{a.comentario}"</Text> : null}
              <Row style={{ gap: 12 }}>
                {a.telefoneOrgao ? <Text style={st.link} onPress={() => Linking.openURL('tel:' + a.telefoneOrgao.replace(/\D/g, ''))}>Ligar para o órgão</Text> : null}
                <Text style={[st.link, { color: colors.danger }]} onPress={() => tirar(a)}>Tirar avaliação</Text>
              </Row>
            </View>
          ))}
          <TextInput value={resp[r.cnpj] || ''} onChangeText={(t) => setResp({ ...resp, [r.cnpj]: t })} placeholder="Resposta ao prestador (obrigatória para recusar)" placeholderTextColor={colors.muted} multiline style={st.input} />
          <Row style={{ gap: 8, marginTop: 6 }}>
            <Button small title="Aprovar (volta em recuperação)" onPress={() => decidir(r, true)} />
            <Button small variant="light" title="Recusar" onPress={() => decidir(r, false)} />
          </Row>
        </View>
      ))}
    </View>
  );
}

export default function AdminOrgaos() {
  const [lista, setLista] = useState(null);
  const carregar = () => api('GET', '/admin/orgaos').then(setLista).catch(() => setLista([]));
  useEffect(() => { if (serverOn()) carregar(); }, []);
  if (!serverOn() || !lista) return null;
  const decidir = (o, aprovar) => api('POST', `/admin/orgaos/${o.id}/${aprovar ? 'aprovar' : 'recusar'}`).then(carregar).catch((e) => Alert.alert('Órgãos', e.message));
  return (
    <View style={[st.card, soft]}>
      <Text style={st.h}>Órgãos públicos para liberar ({lista.length})</Text>
      {!lista.length ? <Text style={st.mini}>Nenhum órgão esperando.</Text> : null}
      {lista.map((o) => (
        <View key={o.id} style={st.item}>
          <Text style={st.nome}>{o.nome}</Text>
          <Text style={st.mini}>CNPJ {o.cnpj} · {o.cidade} · {o.tipo === 'publico' ? 'órgão público' : 'entidade com verba pública'}{o.publicoPelaReceita ? ' · confirmado pela Receita' : ''}</Text>
          <Text style={st.mini}>{o.responsavel} ({o.cargo}) · {o.email}</Text>
          <Text style={st.mini}>Confira pelo telefone oficial do órgão antes de liberar.</Text>
          <Row style={{ gap: 8, marginTop: 6 }}>
            <Button small title="Liberar" onPress={() => decidir(o, true)} />
            <Button small variant="light" title="Recusar" onPress={() => decidir(o, false)} />
          </Row>
        </View>
      ))}
    </View>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 14, marginBottom: 12 },
  h: { color: colors.text, fontWeight: '800', fontSize: 15, marginBottom: 6 },
  item: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 8, marginTop: 8 },
  nome: { color: colors.text, fontWeight: '700' },
  txt: { color: colors.text, fontSize: 14 },
  link: { color: colors.primaryDark, fontWeight: '700', marginTop: 4 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 8, marginTop: 8, color: colors.text, backgroundColor: '#fff', minHeight: 44 },
  mini: { color: colors.muted, fontSize: 12, marginTop: 2 },
});
