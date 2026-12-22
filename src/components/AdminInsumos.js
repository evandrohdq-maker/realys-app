// Administrador: valores dos insumos do agro (adubo, diesel, defensivos...) que aparecem no Agro e nas
// Notícias, sempre com a fonte e a data. Não há fonte aberta confiável para esses preços.
import React, { useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text, TextInput } from '../responsive';
import { api, serverOn } from '../api';
import { colors, soft } from '../theme';
import { carregarCotacoes, num, quandoFoi } from '../cotacoes';
import Brilho from './Brilho';

const GRUPOS = [['adubo', 'Adubo'], ['combustivel', 'Combustível'], ['defensivo', 'Defensivo'], ['semente', 'Semente'], ['racao', 'Ração'], ['outros', 'Outros']];
const VAZIO = { id: null, label: '', unidade: '', valor: '', fonte: '', grupo: 'adubo' };

export default function AdminInsumos() {
  const [lista, setLista] = useState([]);
  const [f, setF] = useState(VAZIO);
  const ler = () => api('GET', '/admin/cotacoes/insumos').then(setLista).catch(() => {});
  useEffect(() => {
    if (serverOn()) ler();
  }, []);
  if (!serverOn()) return null;
  const salvar = () =>
    api('PUT', '/admin/cotacoes/insumos', { ...f, valor: Number(String(f.valor).replace(/\./g, '').replace(',', '.')) })
      .then(() => (setF(VAZIO), ler(), carregarCotacoes(true)))
      .catch((e) => Alert.alert('Insumos', e.message));
  const apagar = (x) =>
    Alert.alert('Tirar insumo?', x.label, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Tirar', style: 'destructive', onPress: () => api('DELETE', `/admin/cotacoes/insumos/${x.key}`).then(() => (ler(), carregarCotacoes(true))).catch((e) => Alert.alert('Insumos', e.message)) },
    ]);
  const campo = (k, ph, extra) => <TextInput value={String(f[k])} onChangeText={(v) => setF((o) => ({ ...o, [k]: v }))} placeholder={ph} placeholderTextColor={colors.muted} style={st.input} {...extra} />;
  return (
    <View style={st.card}>
      <Text style={st.h}>Insumos do agro</Text>
      <Text style={st.meta}>Aparecem no Agro e na aba Agro das Notícias, com a fonte e a data.</Text>
      {lista.map((x) => (
        <TouchableOpacity key={x.key} style={st.linha} onPress={() => setF({ id: x.key, label: x.label, unidade: x.unidade, valor: String(x.valor).replace('.', ','), fonte: x.fonte, grupo: x.grupo })} onLongPress={() => apagar(x)} accessibilityLabel={`Editar ${x.label}. Segure para tirar`}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontWeight: '700' }}>{x.label} <Text style={st.meta}>· {x.unidade}</Text></Text>
            <Text style={st.meta}>{x.fonte} · {quandoFoi(x.em)}</Text>
          </View>
          <Text style={{ color: colors.text, fontWeight: '800' }}>R$ {num(x.valor)}</Text>
        </TouchableOpacity>
      ))}
      <View style={st.grupos}>
        {GRUPOS.map(([k, l]) => (
          <TouchableOpacity key={k} onPress={() => setF((o) => ({ ...o, grupo: k }))} style={[st.chip, f.grupo === k && st.chipOn]}>
            <Text style={st.chipT}>{l}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {campo('label', 'Insumo (ex.: Ureia)')}
      {campo('unidade', 'Unidade (ex.: tonelada, litro, saco 50 kg)')}
      {campo('valor', 'Valor em R$ (ex.: 3150,00)', { keyboardType: 'decimal-pad' })}
      {campo('fonte', 'Fonte (ex.: Cooperativa, revenda, ANP)')}
      <TouchableOpacity style={st.btn} onPress={salvar} accessibilityLabel="Salvar insumo"><Brilho radius={12} />
        <Ionicons name="save-outline" size={16} color={colors.onPrimary} />
        <Text style={st.btnT}>{f.id ? 'Salvar alteração' : 'Adicionar insumo'}</Text>
      </TouchableOpacity>
      {f.id ? (
        <TouchableOpacity onPress={() => setF(VAZIO)} style={{ alignItems: 'center', paddingVertical: 8 }}>
          <Text style={st.meta}>Cancelar edição</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 14, marginBottom: 14, ...soft },
  h: { color: colors.text, fontWeight: '800', fontSize: 16 },
  meta: { color: colors.muted, fontSize: 12 },
  linha: { flexDirection: 'row', alignItems: 'center', paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: colors.border },
  grupos: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 },
  chip: { paddingHorizontal: 12, minHeight: 32, justifyContent: 'center', borderRadius: 16, borderWidth: 1, borderColor: colors.borderStrong, marginRight: 6, marginBottom: 6 },
  chipOn: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  chipT: { color: colors.text, fontSize: 12.5, fontWeight: '700' },
  input: { backgroundColor: colors.bg, borderRadius: 10, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, paddingVertical: 10, color: colors.text, marginTop: 8 },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 12, marginTop: 12 },
  btnT: { color: colors.onPrimary, fontWeight: '800', marginLeft: 6 },
});
