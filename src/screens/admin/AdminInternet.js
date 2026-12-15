// Administrador › Cadastros › Operadoras de internet: carregar o contrato e os anexos em PDF que a
// operadora mandou (por e-mail, por exemplo), em nome dela. Também mostra o que já está pronto.
import React, { useEffect, useState } from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Text, TextInput } from '../../responsive';
import { api, serverOn } from '../../api';
import { colors, soft } from '../../theme';
import { ContratoForm } from '../empresa/InternetEmpresaScreen';

export default function AdminInternet() {
  const [lista, setLista] = useState(null);
  const [q, setQ] = useState('');
  const [achadas, setAchadas] = useState([]);
  const [sel, setSel] = useState(null);
  const carregar = () => api('GET', '/admin/internet/operadoras', undefined, { 'Cache-Control': 'no-cache' }).then(setLista).catch(() => setLista([]));
  useEffect(() => { if (serverOn()) carregar(); }, []);
  if (!serverOn() || !lista) return null;
  const buscar = (t) => {
    setQ(t);
    if (t.trim().length < 3) return setAchadas([]);
    api('GET', `/admin/internet/buscar-empresa?q=${encodeURIComponent(t.trim())}`).then(setAchadas).catch(() => setAchadas([]));
  };
  return (
    <View style={[st.card, soft]}>
      <Text style={st.h}>Operadoras de internet</Text>
      <Text style={st.mini}>Carregue aqui o contrato e os anexos que a operadora mandou. O Realyz preenche os dados de cada cliente sozinho.</Text>
      {lista.map((o) => (
        <TouchableOpacity key={o.companyId} onPress={() => setSel(sel === o.companyId ? null : o.companyId)} style={st.linha}>
          <Text style={st.nome}>{o.nome}</Text>
          <Text style={st.mini}>{o.cnpj} · {o.planos} planos · contrato {o.contrato ? `v${o.contratoVersao}` : 'pendente'} · {o.anexos} anexos{o.auditoria ? ' · com auditoria' : ''}</Text>
        </TouchableOpacity>
      ))}
      <TextInput value={q} onChangeText={buscar} placeholder="Outra empresa: nome ou CNPJ" placeholderTextColor={colors.muted} style={st.input} />
      {achadas.map((e) => (
        <TouchableOpacity key={e.companyId} onPress={() => (setSel(e.companyId), setAchadas([]), setQ(''))} style={st.linha}>
          <Text style={st.nome}>{e.nome}</Text>
          <Text style={st.mini}>{e.cnpj}</Text>
        </TouchableOpacity>
      ))}
      {sel ? <View style={{ marginTop: 10 }}><ContratoForm adminCompanyId={sel} /></View> : null}
    </View>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 14, marginBottom: 12 },
  h: { color: colors.text, fontWeight: '800', fontSize: 15 },
  mini: { color: colors.muted, fontSize: 12, marginTop: 2 },
  nome: { color: colors.text, fontWeight: '700' },
  linha: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
  input: { backgroundColor: '#fff', borderRadius: 10, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 10, paddingVertical: 8, color: colors.text, marginTop: 10 },
});
