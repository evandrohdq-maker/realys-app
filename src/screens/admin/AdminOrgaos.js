// Órgãos públicos esperando liberação (pedidos de orçamento): o administrador confere se a pessoa
// representa mesmo o órgão (ligação para o telefone oficial, e-mail institucional ou ofício) e libera.
import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { Text } from '../../responsive';
import { api, serverOn } from '../../api';
import { colors, soft } from '../../theme';
import { Button, Row } from '../../components/ui';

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
  mini: { color: colors.muted, fontSize: 12, marginTop: 2 },
});
