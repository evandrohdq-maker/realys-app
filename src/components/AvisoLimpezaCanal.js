// Aviso da limpeza mensal dos canais da Arena Gamer e do Hub de Negócios: a partir do dia 24 aparece
// no topo do canal, com o botão Salvar (as mensagens dos meses anteriores saem todo dia 1º).
import React, { useEffect, useState } from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../responsive';
import { api } from '../api';
import { salvarCanal } from '../salvarConversa';

let regras = null;
let quando = 0;

export default function AvisoLimpezaCanal({ canalId, escuro }) {
  const [r, setR] = useState(regras);
  useEffect(() => {
    if (regras && Date.now() - quando < 3600000) return setR(regras);
    api('GET', '/privacidade/regras')
      .then((x) => {
        regras = x;
        quando = Date.now();
        setR(x);
      })
      .catch(() => {});
  }, []);
  if (!canalId || String(canalId).startsWith('sala_') || !r || !r.canais || !r.canais.aviso) return null;
  const dia = new Date(r.canais.proxima).toLocaleDateString('pt-BR');
  return (
    <View style={[st.box, escuro && st.boxEscuro]}>
      <Ionicons name="time-outline" size={17} color={escuro ? '#F5C331' : '#7A5806'} />
      <Text style={[st.t, escuro && { color: '#E6E8EE' }]}>Em {dia} as mensagens deste canal são apagadas (limpeza do mês).</Text>
      <TouchableOpacity onPress={() => salvarCanal(canalId)} style={st.btn} accessibilityLabel="Salvar canal">
        <Text style={[st.btnT, escuro && { color: '#F5C331' }]}>Salvar</Text>
      </TouchableOpacity>
    </View>
  );
}

const st = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FBF1D6', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 10 },
  boxEscuro: { backgroundColor: 'rgba(245,195,49,0.12)' },
  t: { flex: 1, marginLeft: 8, fontSize: 12.5, color: '#14120E', lineHeight: 17 },
  btn: { paddingHorizontal: 10, paddingVertical: 6, minHeight: 32, justifyContent: 'center' },
  btnT: { color: '#7A5806', fontWeight: '800', fontSize: 13 },
});
