// Excluir a conta (LGPD): o titular pede com a senha e tem 30 dias para desistir (é só entrar de novo).
// Antes, mostra o que ainda impede (saldo na carteira, pedido em andamento) e o que fica guardado por lei.
// Regras no servidor: server/src/privacidade.js.
import React, { useEffect, useState } from 'react';
import { View, Modal, ScrollView, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, TextInput } from '../responsive';
import { api } from '../api';
import { colors } from '../theme';

export default function ExcluirConta({ visible, onClose, onExcluida }) {
  const insets = useSafeAreaInsets();
  const [info, setInfo] = useState(null);
  const [senha, setSenha] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!visible) return;
    setInfo(null);
    setSenha('');
    api('GET', '/me/exclusao').then(setInfo).catch(() => setInfo({ pendencias: [], dias: 30 }));
  }, [visible]);

  const dias = (info && info.dias) || 30;
  const travado = !!(info && info.pendencias && info.pendencias.length);
  const confirmar = () => {
    if (!senha) return Alert.alert('Excluir conta', 'Digite a sua senha para confirmar.');
    Alert.alert('Excluir a sua conta?', `Você sai de todos os aparelhos agora. Se mudar de ideia, é só entrar de novo em até ${dias} dias. Depois disso, a conta é apagada e não dá para recuperar.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            const r = await api('POST', '/me/excluir', { senha });
            const data = new Date(r.exclusaoEm).toLocaleDateString('pt-BR');
            Alert.alert('Pedido registrado', `A sua conta será apagada em ${data}. Para desistir, é só entrar de novo até lá.`);
            onClose();
            onExcluida && onExcluida();
          } catch (e) {
            Alert.alert('Não deu para excluir', e.message || 'Tente de novo.');
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[st.tela, { paddingTop: insets.top + 6, paddingBottom: insets.bottom + 10 }]}>
        <View style={st.topo}>
          <TouchableOpacity onPress={onClose} style={st.voltar} accessibilityLabel="Voltar">
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={st.titulo}>Excluir minha conta</Text>
        </View>
        <ScrollView contentContainerStyle={{ padding: 18 }} keyboardShouldPersistTaps="handled">
          <Text style={st.p}>Ao excluir, saem do Realyz as suas fotos, posts, Registros, biometria, amizades e dados pessoais.</Text>
          <Text style={st.sub}>Como funciona</Text>
          <Text style={st.p}>• Você tem {dias} dias para desistir: é só entrar de novo na conta.</Text>
          <Text style={st.p}>• As mensagens que você mandou continuam na conversa de quem recebeu, com o nome "Conta excluída", sem fotos e vídeos.</Text>
          <Text style={st.p}>• Créditos de presente e pontos são perdidos.</Text>
          <Text style={st.sub}>O que a lei manda guardar</Text>
          <Text style={st.p}>• Registros de acesso (data, hora e IP) por 6 meses, sob sigilo, como exige o Marco Civil da Internet.</Text>
          <Text style={st.p}>• Se você comprou, vendeu ou usou a carteira: nome, CPF ou CNPJ e e-mail, separados e só para fins fiscais, por 5 anos.</Text>
          {!info ? (
            <ActivityIndicator color={colors.primary} style={{ marginTop: 20 }} />
          ) : travado ? (
            <View style={st.trava}>
              <Text style={[st.sub, { marginTop: 0 }]}>Antes de excluir</Text>
              {info.pendencias.map((p) => (
                <Text key={p} style={st.p}>• {p}</Text>
              ))}
            </View>
          ) : (
            <>
              <Text style={st.sub}>Confirme com a sua senha</Text>
              <TextInput value={senha} onChangeText={setSenha} secureTextEntry sensitive placeholder="Senha" placeholderTextColor={colors.muted} style={st.input} autoCapitalize="none" />
              <TouchableOpacity style={[st.btn, busy && { opacity: 0.6 }]} onPress={confirmar} disabled={busy} accessibilityLabel="Excluir minha conta">
                <Text style={st.btnT}>{busy ? 'Excluindo…' : 'Excluir minha conta'}</Text>
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  tela: { flex: 1, backgroundColor: colors.bg },
  topo: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  voltar: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  titulo: { fontSize: 18, fontWeight: '800', color: colors.text },
  sub: { fontSize: 14, fontWeight: '800', color: colors.text, marginTop: 18, marginBottom: 6 },
  p: { fontSize: 14, color: colors.text, lineHeight: 20, marginBottom: 4 },
  trava: { marginTop: 18, padding: 14, borderRadius: 14, backgroundColor: '#FBF1D6' },
  input: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: colors.borderStrong, paddingHorizontal: 14, paddingVertical: 12, color: colors.text },
  btn: { marginTop: 14, backgroundColor: colors.danger, borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  btnT: { color: '#fff', fontWeight: '800', fontSize: 15 },
});
