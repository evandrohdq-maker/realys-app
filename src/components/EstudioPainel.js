// Realyz Estúdio (no Entrar ao vivo do computador): baixar o instalador para Windows e gerar o código
// que liga o OBS à conta. O instalador (tools/estudio/RealyzEstudio.cmd) pede a permissão do Windows,
// instala o OBS e deixa tudo configurado: jogo em tela cheia ou janela, webcam, som e envio para o Realyz.
import React, { useEffect, useState } from 'react';
import { View, TouchableOpacity, StyleSheet, Platform, Linking, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../responsive';
import { colors } from '../theme';
import { api } from '../api';
import Brilho from './Brilho';

const LINK = () => (Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.origin : 'https://realyz.com.br') + '/estudio/RealyzEstudio.cmd';

export default function EstudioPainel() {
  const [cod, setCod] = useState(null);
  const [agora, setAgora] = useState(Date.now());
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!cod) return undefined;
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, [cod]);
  const resta = cod ? Math.max(0, Math.round((cod.expira - agora) / 1000)) : 0;
  const gerar = async () => {
    setBusy(true);
    try {
      setCod(await api('POST', '/estudio/codigo'));
    } catch (e) {
      Alert.alert('Realyz Estúdio', e.message || 'Não deu para gerar o código agora.');
    } finally {
      setBusy(false);
    }
  };
  const desligar = () =>
    Alert.alert('Desligar o Realyz Estúdio?', 'O OBS deste e de outros computadores para de transmitir na sua conta. Para usar de novo, rode o instalador com um código novo.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Desligar', style: 'destructive', onPress: () => api('POST', '/estudio/desligar').then(() => Alert.alert('Pronto', 'O Realyz Estúdio foi desligado da sua conta.')).catch(() => {}) },
    ]);
  return (
    <View style={st.box}>
      <Text style={st.titulo}>Qualquer jogo, em tela cheia ou janela</Text>
      <Text style={st.txt}>
        O Realyz Estúdio é um instalador para Windows: ele pede a permissão do Windows, instala o OBS (grátis) e já deixa tudo configurado. Ele transmite o jogo, a webcam no canto e o som do computador. Funciona com RubinOT, CS, Valorant e jogos abertos como administrador.
      </Text>
      <View style={st.passo}>
        <Text style={st.n}>1</Text>
        <TouchableOpacity style={st.btn} onPress={() => Linking.openURL(LINK())} accessibilityLabel="Baixar o Realyz Estúdio para Windows"><Brilho radius={12} />
          <Ionicons name="download-outline" size={16} color={colors.onPrimary} />
          <Text style={st.btnT}>Baixar o Realyz Estúdio</Text>
        </TouchableOpacity>
      </View>
      <Text style={st.obs}>Abra o arquivo baixado. Se o Windows avisar "proteger o computador", clique em "Mais informações" › "Executar assim mesmo".</Text>
      <View style={st.passo}>
        <Text style={st.n}>2</Text>
        {cod && resta > 0 ? (
          <View style={{ flex: 1 }}>
            <Text style={st.codigo} selectable>{cod.codigo.replace(/(\d{3})(\d{3})/, '$1 $2')}</Text>
            <Text style={st.obs}>Digite esse código no instalador · vale por {Math.floor(resta / 60)}:{String(resta % 60).padStart(2, '0')}</Text>
          </View>
        ) : (
          <TouchableOpacity style={[st.btn, st.btn2]} onPress={gerar} disabled={busy} accessibilityLabel="Gerar o código de ligação"><Brilho radius={12} />
            <Ionicons name="key-outline" size={16} color={colors.primary} />
            <Text style={[st.btnT, { color: colors.primaryDark }]}>{busy ? 'Gerando…' : 'Gerar código de ligação'}</Text>
          </TouchableOpacity>
        )}
      </View>
      <View style={st.passo}>
        <Text style={st.n}>3</Text>
        <Text style={[st.txt, { flex: 1, marginBottom: 0 }]}>Toque em Entrar ao vivo aqui e abra o atalho "Realyz Estúdio" da área de trabalho. Já instalou antes? É só esse passo.</Text>
      </View>
      <TouchableOpacity onPress={desligar} accessibilityLabel="Desligar o Realyz Estúdio desta conta">
        <Text style={st.desl}>Desligar o Estúdio desta conta</Text>
      </TouchableOpacity>
    </View>
  );
}

const st = StyleSheet.create({
  box: { backgroundColor: 'rgba(148,108,0,0.07)', borderRadius: 14, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: 'rgba(148,108,0,0.2)' },
  titulo: { color: colors.text, fontWeight: '800', marginBottom: 4 },
  txt: { color: colors.muted, fontSize: 12, lineHeight: 17, marginBottom: 8 },
  passo: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  n: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.primary, color: colors.onPrimary, textAlign: 'center', fontWeight: '800', fontSize: 12, lineHeight: 22, marginRight: 8, overflow: 'hidden' },
  btn: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9 },
  btn2: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: colors.primary },
  btnT: { color: colors.onPrimary, fontWeight: '800', fontSize: 13, marginLeft: 6 },
  obs: { color: colors.muted, fontSize: 11, marginTop: 4, marginLeft: 30 },
  codigo: { fontSize: 28, fontWeight: '900', letterSpacing: 4, color: colors.text },
  desl: { color: colors.muted, fontSize: 11, textDecorationLine: 'underline', marginTop: 10, textAlign: 'right' },
});
