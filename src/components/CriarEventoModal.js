// "Criar evento" para qualquer pessoa: evento GRÁTIS (aniversário, encontro, rolê, pelada, culto...).
// Aparece em Eventos para todo mundo, com o "Eu vou". Venda de ingresso é só para conta de empresa
// (MEI/CNPJ): o aviso no fim explica e leva ao guia do MEI.
import React, { useState } from 'react';
import { View, Modal, ScrollView, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, TextInput } from '../responsive';
import { colors, soft } from '../theme';
import { useStore } from '../store';
import { criarEventoUsuario } from '../serverEvents';

// "20/12" + "21:30" → hora em ms (ano atual, ou o próximo se a data já passou).
export function lerQuando(dia, hora) {
  const d = String(dia || '').trim().match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/);
  const h = String(hora || '').trim().match(/^(\d{1,2})(?:[:h](\d{2}))?h?$/i);
  if (!d || !h) return null;
  const agora = new Date();
  let ano = d[3] ? Number(d[3].length === 2 ? '20' + d[3] : d[3]) : agora.getFullYear();
  const mes = Number(d[2]) - 1;
  const dia_ = Number(d[1]);
  const hh = Number(h[1]);
  const mm = Number(h[2] || 0);
  if (mes < 0 || mes > 11 || dia_ < 1 || dia_ > 31 || hh > 23 || mm > 59) return null;
  let t = new Date(ano, mes, dia_, hh, mm).getTime();
  if (!d[3] && t < Date.now() - 3600000) t = new Date(ano + 1, mes, dia_, hh, mm).getTime();
  return t;
}

const VAZIO = { titulo: '', dia: '', hora: '', local: '', cidade: 'Passo Fundo', detalhe: '' };

export default function CriarEventoModal({ visible, onClose, onMei }) {
  const insets = useSafeAreaInsets();
  const { dispatch } = useStore();
  const [f, setF] = useState(VAZIO);
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));

  const criar = async () => {
    if (f.titulo.trim().length < 3) return Alert.alert('Nome do evento', 'Dê um nome para o evento (ex.: Aniversário da Ana).');
    const inicio = lerQuando(f.dia, f.hora);
    if (!inicio) return Alert.alert('Quando?', 'Escreva o dia como 20/12 e a hora como 21:30.');
    if (f.local.trim().length < 3) return Alert.alert('Onde?', 'Escreva o local (nome do lugar ou o endereço).');
    setBusy(true);
    try {
      await criarEventoUsuario(dispatch, { titulo: f.titulo.trim(), detalhe: f.detalhe.trim(), local: f.local.trim(), cidade: f.cidade.trim(), inicio });
      setF(VAZIO);
      onClose();
      Alert.alert('Evento criado 🎉', 'Ele já aparece em Eventos. Quem tocar em "Eu vou" entra na lista de presença.');
    } catch (e) {
      Alert.alert('Evento não criado', e.message);
    } finally {
      setBusy(false);
    }
  };

  const campo = (k, rotulo, ph, extra = {}) => (
    <View style={{ marginTop: 12 }}>
      <Text style={st.rotulo}>{rotulo}</Text>
      <TextInput value={f[k]} onChangeText={set(k)} placeholder={ph} placeholderTextColor={colors.muted} style={st.input} {...extra} />
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[st.topo, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={onClose} style={st.voltar} accessibilityLabel="Fechar">
          <Ionicons name="close" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={st.topoT}>Criar evento</Text>
      </View>
      <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, paddingBottom: 40 + insets.bottom, width: '100%', maxWidth: 620, alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        <View style={[st.aviso, soft]}>
          <Ionicons name="gift-outline" size={20} color={colors.primary} />
          <Text style={st.avisoT}>Evento grátis: aniversário, encontro, rolê, pelada, culto, show na praça. Ele aparece em Eventos e as pessoas confirmam presença com o "Eu vou".</Text>
        </View>
        {campo('titulo', 'Nome do evento', 'Ex.: Aniversário da Ana', { maxLength: 80 })}
        <View style={{ flexDirection: 'row' }}>
          <View style={{ flex: 1, marginRight: 10 }}>{campo('dia', 'Dia', '20/12', { keyboardType: 'numbers-and-punctuation', maxLength: 10 })}</View>
          <View style={{ flex: 1 }}>{campo('hora', 'Hora', '21:30', { keyboardType: 'numbers-and-punctuation', maxLength: 5 })}</View>
        </View>
        {campo('local', 'Local', 'Nome do lugar ou endereço', { maxLength: 140 })}
        {campo('cidade', 'Cidade', 'Cidade', { maxLength: 60 })}
        {campo('detalhe', 'Detalhes (opcional)', 'O que vai ter, o que levar, traje…', { multiline: true, maxLength: 500, style: [st.input, { minHeight: 90, textAlignVertical: 'top' }] })}
        <Text style={st.regra}>Sem telefone, Pix ou contato de fora no texto: quem quiser falar com você usa a conversa do Realyz.</Text>
        <TouchableOpacity onPress={criar} disabled={busy} style={[st.botao, busy && { opacity: 0.6 }]} accessibilityLabel="Criar evento">
          {busy ? <ActivityIndicator color="#1A1200" /> : <Ionicons name="add-circle-outline" size={18} color="#1A1200" />}
          <Text style={st.botaoT}>{busy ? 'Criando…' : 'Criar evento grátis'}</Text>
        </TouchableOpacity>

        <View style={[st.mei, soft]}>
          <Text style={st.meiT}>Quer vender ingresso?</Text>
          <Text style={st.meiS}>
            A venda de ingresso pelo Realyz é feita por conta de empresa (MEI ou CNPJ): o dinheiro cai na sua carteira, a portaria confere o ingresso pelo app e a entrada é só de gente verificada por rosto. Abrir um MEI é grátis e leva poucos minutos.
          </Text>
          {onMei ? (
            <TouchableOpacity onPress={() => (onClose(), onMei())} style={st.meiBotao} accessibilityLabel="Como abrir o MEI">
              <Text style={st.meiBotaoT}>Como abrir meu MEI</Text>
              <Ionicons name="chevron-forward" size={16} color={colors.primaryDark} />
            </TouchableOpacity>
          ) : null}
        </View>
      </ScrollView>
    </Modal>
  );
}

const st = StyleSheet.create({
  topo: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingBottom: 8, backgroundColor: colors.bg },
  topoT: { flex: 1, marginLeft: 10, color: colors.text, fontWeight: '800', fontSize: 17 },
  voltar: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.cardAlt || '#F3EFFC', alignItems: 'center', justifyContent: 'center' },
  aviso: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: colors.card, borderRadius: 14, padding: 12 },
  avisoT: { flex: 1, marginLeft: 8, color: colors.text, fontSize: 13.5, lineHeight: 19 },
  rotulo: { color: colors.text, fontWeight: '700', fontSize: 13, marginBottom: 4 },
  input: { backgroundColor: colors.card, borderRadius: 12, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, paddingVertical: 10, color: colors.text, fontSize: 15 },
  regra: { color: colors.muted, fontSize: 12, marginTop: 10, lineHeight: 17 },
  botao: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, borderRadius: 14, paddingVertical: 14, marginTop: 14 },
  botaoT: { color: '#1A1200', fontWeight: '800', fontSize: 15, marginLeft: 8 },
  mei: { backgroundColor: colors.card, borderRadius: 14, padding: 14, marginTop: 18 },
  meiT: { color: colors.text, fontWeight: '800', fontSize: 15 },
  meiS: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 4 },
  meiBotao: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  meiBotaoT: { color: colors.primaryDark, fontWeight: '800', fontSize: 14, marginRight: 2 },
});
