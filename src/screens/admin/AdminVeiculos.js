// Administrador › Cadastros › Veículos: motoristas e motoboys que enviaram documento e fotos do veículo.
// Aprovar libera o modo de trabalho na hora (aviso no app dele); recusar pede o motivo, que ele vê para corrigir.
import React, { useEffect, useState } from 'react';
import { View, Image, ScrollView, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { Text, TextInput } from '../../responsive';
import { api, mediaUrl, serverOn } from '../../api';
import { colors, soft } from '../../theme';

const NOMES = { frente: 'Frente', traseira: 'Traseira', lado_esquerdo: 'Lado esq.', lado_direito: 'Lado dir.', interior: 'Interior', placa: 'Placa' };

export default function AdminVeiculos() {
  const [lista, setLista] = useState(null);
  const [motivo, setMotivo] = useState({});
  const [zoom, setZoom] = useState(null);
  const carregar = () => api('GET', '/admin/veiculos?status=em_analise').then((r) => setLista(r.lista)).catch(() => setLista([]));
  useEffect(() => { if (serverOn()) carregar(); }, []);
  if (!serverOn() || !lista) return null;

  const decidir = async (v, aprovar) => {
    try {
      await api('POST', `/admin/veiculos/${v.userId}/decidir`, { aprovar, motivo: motivo[v.userId] || '' });
      carregar();
    } catch (e) { Alert.alert('Veículos', e.message); }
  };

  return (
    <View style={[st.card, soft]}>
      <Text style={st.h}>Veículos para conferir ({lista.length})</Text>
      {!lista.length ? <Text style={st.mini}>Nenhum veículo esperando análise.</Text> : null}
      {lista.map((v) => (
        <View key={v.userId} style={st.item}>
          <Text style={st.nome}>{v.nome} · *{v.usuario}</Text>
          <Text style={st.mini}>{v.tipo === 'moto' ? 'Moto' : 'Carro'} · {v.modelo} · {v.cor} · {v.ano} · placa {v.placa}</Text>
          <ScrollView horizontal style={{ marginTop: 8 }}>
            {[['crlv', v.crlv], ...v.pedidas.map((k) => [k, v.fotos[k]])].map(([k, id]) => (
              <TouchableOpacity key={k} onPress={() => setZoom(zoom === id ? null : id)} style={{ marginRight: 8, alignItems: 'center' }}>
                <Image source={{ uri: mediaUrl('/media/' + id) }} style={st.mini2} />
                <Text style={st.leg}>{k === 'crlv' ? 'CRLV' : NOMES[k]}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          {zoom && [v.crlv, ...Object.values(v.fotos)].includes(zoom) ? <Image source={{ uri: mediaUrl('/media/' + zoom) }} style={st.zoom} resizeMode="contain" /> : null}
          <TextInput style={st.input} value={motivo[v.userId] || ''} onChangeText={(t) => setMotivo((m) => ({ ...m, [v.userId]: t }))} placeholder="Motivo, se for recusar (ex.: placa ilegível)" placeholderTextColor={colors.muted} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity style={[st.btn, { backgroundColor: colors.success }]} onPress={() => decidir(v, true)}><Text style={st.btnT}>Aprovar</Text></TouchableOpacity>
            <TouchableOpacity style={[st.btn, { backgroundColor: colors.danger }]} onPress={() => decidir(v, false)}><Text style={st.btnT}>Recusar</Text></TouchableOpacity>
          </View>
        </View>
      ))}
    </View>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 14, marginBottom: 12 },
  h: { fontSize: 16, fontWeight: '700', color: colors.text },
  item: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10, marginTop: 10 },
  nome: { fontWeight: '700', color: colors.text },
  mini: { color: colors.muted, fontSize: 12.5, marginTop: 2 },
  mini2: { width: 84, height: 84, borderRadius: 10, backgroundColor: colors.cardAlt },
  leg: { fontSize: 11, color: colors.muted, marginTop: 2 },
  zoom: { width: '100%', height: 320, marginTop: 8, borderRadius: 12, backgroundColor: '#000' },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, color: colors.text, marginTop: 8, marginBottom: 8 },
  btn: { flex: 1, borderRadius: 12, paddingVertical: 10, alignItems: 'center' },
  btnT: { color: '#fff', fontWeight: '800' },
});
