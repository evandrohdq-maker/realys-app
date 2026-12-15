// Internet (cliente): planos das operadoras parceiras, "Tem internet na minha casa?" pelo mapa de
// cobertura (KMZ) de cada operadora, contratar com o rosto e acompanhar os pedidos.
// Abre pelo menu ⋮ (Serviços) e pela Lotus. Servidor: server/src/routes/internet.js.
import React, { useEffect, useState } from 'react';
import { View, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { Text, TextInput } from '../../responsive';
import { colors } from '../../theme';
import { Screen, Title } from '../../components/ui';
import { api, serverOn, connectEvents } from '../../api';
import { PlanoLinha, ContratarSheet, STATUS, s } from '../../components/InternetKit';

const soDig = (v) => String(v || '').replace(/\D/g, '');
const cepFmt = (v) => { const d = soDig(v).slice(0, 8); return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d; };

export default function InternetScreen() {
  const [aba, setAba] = useState('planos');
  const [cidade, setCidade] = useState('');
  const [cep, setCep] = useState('');
  const [numero, setNumero] = useState('');
  const [lista, setLista] = useState(null);
  const [erro, setErro] = useState(null);
  const [escolhido, setEscolhido] = useState(null);
  const [pedidos, setPedidos] = useState(null);
  const buscar = () => {
    const q = new URLSearchParams();
    if (cidade.trim()) q.set('cidade', cidade.trim());
    if (soDig(cep).length === 8 && numero.trim()) { q.set('cep', soDig(cep)); q.set('numero', numero.trim()); }
    setLista(null);
    api('GET', `/internet/vitrine?${q.toString()}`, undefined, { 'Cache-Control': 'no-cache' }).then((l) => (setLista(l || []), setErro(null))).catch((e) => (setLista([]), setErro(e.message)));
  };
  const meus = () => api('GET', '/internet/meus-pedidos', undefined, { 'Cache-Control': 'no-cache' }).then((l) => setPedidos(l || [])).catch(() => setPedidos([]));
  useEffect(() => {
    if (!serverOn()) return;
    buscar();
    meus();
    const off = connectEvents((e) => e.type === 'internet' && meus());
    return off;
  }, []);
  const cancelar = (p) =>
    Alert.alert('Cancelar o pedido', `A ${p.operadora ? p.operadora.nome : 'operadora'} recebe o aviso.`, [
      { text: 'Voltar', style: 'cancel' },
      { text: 'Cancelar pedido', style: 'destructive', onPress: () => api('POST', `/internet/meus-pedidos/${p.id}/cancelar`).then(meus).catch((e) => Alert.alert('Não deu certo', e.message)) },
    ]);

  if (!serverOn()) return <Screen><Title>Internet</Title><Text style={s.meta}>Disponível com o servidor do Realyz.</Text></Screen>;
  return (
    <Screen>
      <Title sub="Planos das operadoras parceiras, com contrato assinado pelo app">Internet</Title>
      <View style={{ flexDirection: 'row', marginBottom: 6 }}>
        {[['planos', 'Planos'], ['pedidos', `Meus pedidos${pedidos && pedidos.length ? ` (${pedidos.length})` : ''}`]].map(([k, l]) => (
          <TouchableOpacity key={k} onPress={() => setAba(k)} style={[s.chip, aba === k && s.chipOn]}>
            <Text style={[s.chipT, aba === k && { color: colors.primaryDark, fontWeight: '800' }]}>{l}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {aba === 'planos' ? (
        <>
          <View style={[s.pedido, { marginTop: 4 }]}>
            <Text style={s.planoNome}>Tem internet na minha casa?</Text>
            <TextInput value={cidade} onChangeText={setCidade} placeholder="Cidade (ex.: Palmeira das Missões)" placeholderTextColor={colors.muted} style={s.input} />
            <View style={{ flexDirection: 'row' }}>
              <TextInput value={cep} onChangeText={(t) => setCep(cepFmt(t))} keyboardType="number-pad" placeholder="CEP" placeholderTextColor={colors.muted} style={[s.input, { flex: 1, marginRight: 8 }]} />
              <TextInput value={numero} onChangeText={setNumero} placeholder="Número da casa" placeholderTextColor={colors.muted} style={[s.input, { flex: 1 }]} />
            </View>
            <TouchableOpacity onPress={buscar} style={[s.btnP, { marginLeft: 0, marginTop: 10, alignItems: 'center' }]}><Text style={s.btnPT}>Ver planos</Text></TouchableOpacity>
          </View>
          {erro ? <Text style={s.meta}>{erro}</Text> : null}
          {lista === null ? <ActivityIndicator color={colors.primary} style={{ marginTop: 12 }} /> : !lista.length ? <Text style={[s.meta, { marginTop: 10 }]}>Ainda não há operadoras com planos para essa cidade no Realyz.</Text> : null}
          {(lista || []).map((o) => (
            <View key={o.operadora.id} style={{ marginTop: 12 }}>
              <Text style={s.planoNome}>{o.operadora.nome}</Text>
              {o.viabilidade ? (
                <Text style={[s.meta, { fontWeight: '700', color: o.viabilidade.viavel ? '#1E9E63' : colors.danger || '#C0392B' }]}>
                  {o.viabilidade.viavel ? 'Tem viabilidade no seu endereço ✓' : o.viabilidade.ruaAtendida ? 'A rede passa na sua rua, mas esse número ainda não está liberado.' : 'Ainda não tem rede no seu endereço.'}
                </Text>
              ) : o.consultaViabilidade ? <Text style={s.meta}>Informe o CEP e o número para conferir se tem rede na sua casa.</Text> : null}
              {o.planos.map((p) => (
                <PlanoLinha key={p.id} p={p} onPress={o.viabilidade && o.viabilidade.viavel === false ? null : () => setEscolhido({ plano: p, operadora: o.operadora })} />
              ))}
            </View>
          ))}
        </>
      ) : (
        <>
          {pedidos === null ? <ActivityIndicator color={colors.primary} /> : !pedidos.length ? <Text style={s.meta}>Você ainda não contratou internet pelo Realyz.</Text> : null}
          {(pedidos || []).map((p) => (
            <View key={p.id} style={s.pedido}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={[s.planoNome, { flex: 1 }]} numberOfLines={1}>{p.operadora ? p.operadora.nome : ''} · {p.plano.nome}</Text>
                <Text style={[s.status, { color: colors.primaryDark }]}>{STATUS[p.status]}</Text>
              </View>
              <Text style={s.meta} numberOfLines={2}>{p.endereco}</Text>
              {p.agendamento ? <Text style={[s.meta, { color: colors.text }]}>Instalação: {p.agendamento}</Text> : null}
              {(p.historico || []).slice(-3).map((h, i) => <Text key={i} style={s.meta}>• {h.texto}</Text>)}
              {['novo', 'em_analise', 'aprovado', 'agendado'].includes(p.status) ? (
                <TouchableOpacity onPress={() => cancelar(p)} style={{ marginTop: 6 }}><Text style={{ color: colors.muted, fontSize: 12 }}>Cancelar pedido</Text></TouchableOpacity>
              ) : null}
            </View>
          ))}
        </>
      )}
      {escolhido ? <ContratarSheet plano={escolhido.plano} operadora={escolhido.operadora} origem="vitrine" onClose={() => setEscolhido(null)} onDone={() => (meus(), setAba('pedidos'))} /> : null}
    </Screen>
  );
}
