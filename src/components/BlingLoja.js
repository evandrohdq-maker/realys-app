// Bling na loja (Estoque): liga a conta Bling da loja e traz o catálogo para o Shop. Serve para dropshipping
// (ex.: WeDrop, que trabalha pelo Bling): o fornecedor despacha e o rastreio volta para o pedido no Realyz.
// Servidor: server/src/bling.js e server/src/routes/licitacoes.js (rotas /empresa/bling).
import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Alert, Linking, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text, TextInput } from '../responsive';
import { api, serverOn } from '../api';
import { colors } from '../theme';
import { Button, Row } from './ui';
import BlingCatalogo from './BlingCatalogo';

const quando = (ms) => (ms ? new Date(ms).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' }) : 'ainda não');

export default function BlingLoja() {
  const [st, setSt] = useState(null);
  const [aberto, setAberto] = useState(false);
  const [margem, setMargem] = useState('');
  const [busy, setBusy] = useState(false);
  const [escolhendo, setEscolhendo] = useState(false);
  const carregar = () => api('GET', '/empresa/bling').then((r) => (setSt(r), setMargem(String(r.margem || 0).replace('.', ',')))).catch(() => setSt(null));
  useEffect(() => {
    if (serverOn()) carregar();
  }, []);
  if (!st || !st.disponivel) return null;
  const faz = async (fn, ok) => {
    setBusy(true);
    try {
      const r = await fn();
      if (ok) Alert.alert('Pronto', ok(r));
      await carregar();
    } catch (e) {
      Alert.alert('Não deu certo', e.message);
    } finally {
      setBusy(false);
    }
  };
  const ligar = () => faz(async () => {
    const r = await api('POST', '/empresa/bling/ligar');
    await Linking.openURL(r.url);
  });
  return (
    <View style={s.card}>
      <TouchableOpacity onPress={() => setAberto(!aberto)} style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Ionicons name="cube-outline" size={20} color={colors.primaryDark} />
        <Text style={s.titulo}>Produtos do fornecedor (Bling)</Text>
        <Text style={[s.mini, { marginLeft: 'auto' }]}>{st.ligado ? `${st.naLoja ?? st.produtos} na Loja` : 'desligado'}</Text>
        <Ionicons name={aberto ? 'chevron-up' : 'chevron-down'} size={18} color={colors.muted} style={{ marginLeft: 6 }} />
      </TouchableOpacity>
      {aberto ? (
        <View style={{ marginTop: 8 }}>
          <Text style={s.txt}>Ligue o seu Bling para trazer os produtos do fornecedor (ex.: WeDrop) para a sua loja no Realyz. Quando o cliente compra, o pedido vai sozinho para o Bling, o fornecedor despacha e o rastreio volta para o cliente.</Text>
          {st.erro ? <Text style={[s.mini, { color: colors.danger, marginTop: 6 }]}>⚠ {st.erro}</Text> : null}
          {!st.ligado ? (
            <Button title={busy ? 'Abrindo…' : 'Ligar o Bling'} disabled={busy} onPress={ligar} style={{ marginTop: 10 }} />
          ) : (
            <>
              <Text style={s.mini}>Última leitura: {quando(st.ultimaLeitura)} · pedidos enviados ao Bling: {st.pedidosEnviados}{st.pedidosComErro ? ` (${st.pedidosComErro} com erro, o Realyz tenta de novo)` : ''}</Text>
              {st.escolher !== undefined ? (
                <>
                  <Button title="Escolher produtos" onPress={() => setEscolhendo(true)} style={{ marginTop: 10 }} />
                  <TouchableOpacity onPress={() => faz(() => api('PUT', '/empresa/bling/escolher', { escolher: !st.escolher }))} disabled={busy} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12, minHeight: 44 }} accessibilityRole="switch" accessibilityState={{ checked: st.escolher }}>
                    <Ionicons name={st.escolher ? 'checkbox' : 'square-outline'} size={24} color={st.escolher ? colors.accent : colors.muted} />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>Eu escolho o que aparece</Text>
                      <Text style={s.mini}>{st.escolher ? 'Produto novo do fornecedor chega escondido, até você mostrar.' : 'Agora, todo produto novo do fornecedor já aparece na Loja.'}</Text>
                    </View>
                  </TouchableOpacity>
                </>
              ) : null}
              <Text style={s.label}>Margem sobre o preço do Bling (%)</Text>
              <Row style={{ gap: 8 }}>
                <TextInput value={margem} onChangeText={(t) => setMargem(t.replace(/[^\d,.]/g, ''))} keyboardType="decimal-pad" style={[s.input, { flex: 1 }]} />
                <Button small title="Salvar" onPress={() => faz(() => api('PUT', '/empresa/bling/margem', { margem }), () => 'Margem salva. Vale na próxima importação.')} />
              </Row>
              <Button title={busy ? 'Importando…' : 'Importar produtos agora'} disabled={busy} onPress={() => faz(() => api('POST', '/empresa/bling/importar'), (r) => `${r.produtos} produtos lidos (${r.novos} novos, ${r.atualizados} atualizados, ${r.inativos} saíram). Toque em "Escolher produtos" para ver o que está na Loja.`)} style={{ marginTop: 10 }} />
              <Text style={s.mini}>O Realyz relê preço e estoque sozinho a cada 2 horas. A nota fiscal da venda é sua (loja); confira com o seu contador.</Text>
              <Button variant="light" small title="Desligar o Bling" style={{ marginTop: 10, alignSelf: 'flex-start' }} onPress={() => Alert.alert('Desligar o Bling?', 'Os produtos do Bling saem da sua loja no Realyz.', [{ text: 'Voltar', style: 'cancel' }, { text: 'Desligar', onPress: () => faz(() => api('DELETE', '/empresa/bling')) }])} />
            </>
          )}
        </View>
      ) : null}
      <BlingCatalogo visible={escolhendo} onClose={() => setEscolhendo(false)} onMudou={carregar} />
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  titulo: { color: colors.text, fontWeight: '800', fontSize: 14, marginLeft: 8, flexShrink: 1 },
  txt: { color: colors.text, fontSize: 13, lineHeight: 19 },
  mini: { color: colors.muted, fontSize: 12, marginTop: 4 },
  label: { color: colors.text, fontWeight: '700', fontSize: 13, marginTop: 10 },
  input: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, color: colors.text, marginTop: 6 },
});
