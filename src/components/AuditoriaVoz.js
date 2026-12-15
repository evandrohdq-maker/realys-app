// Ligação de auditoria gravada (venda de internet).
//  - IniciarAuditoria: botão na conversa com o cliente (e no pedido). O vendedor liga; a ligação passa
//    pelo servidor de vídeo do Realyz e é gravada. Ao desligar, o MP3 vai sozinho para o pedido.
//  - AuditoriaRecebida: fica no app inteiro; mostra ao cliente o chamado com o aviso de gravação.
// Servidor: server/src/auditoriaVoz.js e as rotas /internet/auditoria/* em server/src/routes/internet.js.
import React, { useEffect, useRef, useState } from 'react';
import { View, Modal, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../responsive';
import { api, connectEvents, serverOn } from '../api';
import { colors } from '../theme';
import { vozAuditoria } from '../video';

const MOTIVO = { recusada: 'O cliente recusou a ligação.', sem_resposta: 'O cliente não atendeu.', encerrada: 'A ligação terminou.' };

function useTempo(rodando) {
  const [seg, setSeg] = useState(0);
  useEffect(() => {
    if (!rodando) return undefined;
    const t = setInterval(() => setSeg((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [rodando]);
  return `${String(Math.floor(seg / 60)).padStart(2, '0')}:${String(seg % 60).padStart(2, '0')}`;
}

// Tela da ligação (os dois lados usam a mesma).
function TelaLigacao({ titulo, sub, status, conectado, onDesligar, onMudo, mudo }) {
  const tempo = useTempo(conectado);
  return (
    <Modal visible animationType="fade" onRequestClose={onDesligar} statusBarTranslucent>
      <View style={st.tela}>
        <View style={st.gravando}><View style={st.ponto} /><Text style={st.gravandoT}>Ligação gravada para auditoria</Text></View>
        <View style={st.avatar}><Ionicons name="call" size={40} color={colors.primaryDark} /></View>
        <Text style={st.nome}>{titulo}</Text>
        {sub ? <Text style={st.sub}>{sub}</Text> : null}
        <Text style={st.status}>{conectado ? tempo : status}</Text>
        <View style={{ flexDirection: 'row', marginTop: 40 }}>
          {onMudo ? (
            <TouchableOpacity onPress={onMudo} style={[st.redondo, { backgroundColor: mudo ? colors.text : '#fff' }]} accessibilityLabel={mudo ? 'Ligar o microfone' : 'Desligar o microfone'}>
              <Ionicons name={mudo ? 'mic-off' : 'mic'} size={26} color={mudo ? '#fff' : colors.text} />
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity onPress={onDesligar} style={[st.redondo, { backgroundColor: '#D64545', marginLeft: 28 }]} accessibilityLabel="Desligar">
            <Ionicons name="call" size={26} color="#fff" style={{ transform: [{ rotate: '135deg' }] }} />
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

// Vendedor: botão "Iniciar auditoria" (pela conversa: clienteId; pelo pedido: pedidoId).
export function IniciarAuditoria({ call = api, clienteId, pedidoId, compacto, onFim }) {
  const [lig, setLig] = useState(null); // { id, cliente, ... }
  const [conectado, setConectado] = useState(false);
  const [mudo, setMudo] = useState(false);
  const voz = useRef(null);
  const fim = useRef(false);
  const encerrarLocal = (msg) => {
    if (fim.current) return;
    fim.current = true;
    voz.current && voz.current.stop();
    voz.current = null;
    setLig(null);
    setConectado(false);
    if (msg) Alert.alert('Auditoria', msg);
    onFim && onFim();
  };
  useEffect(() => {
    if (!lig) return undefined;
    const off = connectEvents((e) => {
      if (!e.data || e.data.id !== lig.id) return;
      if (e.type === 'internet-auditoria-ok') setConectado(true);
      if (e.type === 'internet-auditoria-fim') encerrarLocal(e.data.motivo === 'encerrada' ? 'O cliente desligou. A gravação vai para o pedido em instantes.' : MOTIVO[e.data.motivo] || 'A ligação terminou.');
    });
    return off;
  }, [lig && lig.id]);
  const iniciar = () =>
    Alert.alert('Iniciar auditoria', 'O cliente recebe a ligação com o aviso de que ela é gravada. Ao desligar, a gravação vai para o pedido.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Ligar',
        onPress: async () => {
          try {
            const r = await call('POST', '/internet/auditoria/ligar', pedidoId ? { pedidoId } : { clienteId });
            fim.current = false;
            setLig(r);
            voz.current = await vozAuditoria({ ...r, onState: (s) => s === 'failed' && encerrarLocal('A ligação caiu.') });
          } catch (e) {
            encerrarLocal(null);
            Alert.alert('Não deu para ligar', e.message);
          }
        },
      },
    ]);
  const desligar = () => {
    if (lig) call('POST', `/internet/auditorias/${lig.id}/encerrar`).catch(() => {});
    encerrarLocal(conectado ? 'Ligação encerrada. A gravação vai para o pedido em instantes.' : null);
  };
  if (!serverOn()) return null;
  return (
    <>
      <TouchableOpacity onPress={iniciar} style={compacto ? st.icone : st.btn} accessibilityLabel="Iniciar auditoria">
        {compacto ? <Ionicons name="shield-checkmark-outline" size={20} color={colors.primaryDark} /> : <Text style={st.btnT}>🎙️ Iniciar auditoria</Text>}
      </TouchableOpacity>
      {lig ? (
        <TelaLigacao
          titulo={lig.cliente || 'Cliente'}
          sub={lig.plano ? `Pedido: ${lig.plano}` : null}
          status="Chamando o cliente…"
          conectado={conectado}
          mudo={mudo}
          onMudo={() => (voz.current && voz.current.mute(!mudo), setMudo(!mudo))}
          onDesligar={desligar}
        />
      ) : null}
    </>
  );
}

// Cliente: o chamado chega em qualquer tela do app.
export function AuditoriaRecebida() {
  const [chamado, setChamado] = useState(null);
  const [emLigacao, setEmLigacao] = useState(false);
  const [entrando, setEntrando] = useState(false);
  const [mudo, setMudo] = useState(false);
  const voz = useRef(null);
  const atual = useRef(null);
  const fechar = (msg) => {
    voz.current && voz.current.stop();
    voz.current = null;
    atual.current = null;
    setChamado(null);
    setEmLigacao(false);
    setEntrando(false);
    if (msg) Alert.alert('Auditoria', msg);
  };
  useEffect(() => {
    if (!serverOn()) return undefined;
    return connectEvents((e) => {
      if (e.type === 'internet-auditoria' && e.data) (atual.current = e.data), setChamado(e.data);
      if (e.type === 'internet-auditoria-fim' && e.data && atual.current && atual.current.id === e.data.id) fechar(e.data.motivo === 'encerrada' ? 'A ligação terminou.' : null);
    });
  }, []);
  if (!chamado) return null;
  const atender = async () => {
    setEntrando(true);
    try {
      const r = await api('POST', `/internet/auditorias/${chamado.id}/atender`);
      voz.current = await vozAuditoria({ ...r, onState: (s) => s === 'failed' && fechar('A ligação caiu.') });
      setEmLigacao(true);
    } catch (e) {
      fechar(null);
      Alert.alert('Não deu para atender', e.message);
    } finally {
      setEntrando(false);
    }
  };
  const recusar = () => {
    api('POST', `/internet/auditorias/${chamado.id}/recusar`).catch(() => {});
    fechar(null);
  };
  const desligar = () => {
    api('POST', `/internet/auditorias/${chamado.id}/encerrar`).catch(() => {});
    fechar(null);
  };
  if (emLigacao)
    return <TelaLigacao titulo={chamado.empresa} sub="Confirmação do seu pedido de internet" status="" conectado mudo={mudo} onMudo={() => (voz.current && voz.current.mute(!mudo), setMudo(!mudo))} onDesligar={desligar} />;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={recusar} statusBarTranslucent>
      <View style={st.fundo}>
        <View style={st.caixa}>
          <Ionicons name="call" size={34} color={colors.primaryDark} />
          <Text style={[st.nome, { color: colors.text, marginTop: 10 }]}>{chamado.empresa}</Text>
          <Text style={st.aviso}>{chamado.texto}</Text>
          <Text style={st.mini}>Ao atender, você concorda com a gravação. Ela fica com a {chamado.empresa} para a auditoria do seu pedido.</Text>
          <View style={{ flexDirection: 'row', marginTop: 18 }}>
            <TouchableOpacity onPress={recusar} style={[st.acao, { backgroundColor: '#fff', borderColor: colors.border }]}><Text style={[st.acaoT, { color: colors.text }]}>Recusar</Text></TouchableOpacity>
            <TouchableOpacity onPress={atender} disabled={entrando} style={[st.acao, { backgroundColor: '#1E9E63', borderColor: '#1E9E63', marginLeft: 10 }]}>
              {entrando ? <ActivityIndicator color="#fff" /> : <Text style={st.acaoT}>Atender</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#FBF8F1', alignItems: 'center', justifyContent: 'center', padding: 24 },
  gravando: { position: 'absolute', top: 56, flexDirection: 'row', alignItems: 'center', backgroundColor: '#FDECEC', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  ponto: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#D64545', marginRight: 8 },
  gravandoT: { color: '#9B2C2C', fontWeight: '700', fontSize: 12.5 },
  avatar: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#F3EDE0', alignItems: 'center', justifyContent: 'center' },
  nome: { color: colors.text, fontWeight: '800', fontSize: 22, marginTop: 16, textAlign: 'center' },
  sub: { color: colors.muted, fontSize: 14, marginTop: 4, textAlign: 'center' },
  status: { color: colors.muted, fontSize: 15, marginTop: 10 },
  redondo: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  fundo: { flex: 1, backgroundColor: 'rgba(15,20,35,0.45)', alignItems: 'center', justifyContent: 'center', padding: 22 },
  caixa: { width: '100%', maxWidth: 400, backgroundColor: '#FBF8F1', borderRadius: 22, padding: 20, alignItems: 'center' },
  aviso: { color: colors.text, fontSize: 14.5, textAlign: 'center', marginTop: 8, lineHeight: 20 },
  mini: { color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 8 },
  acao: { flex: 1, borderRadius: 14, borderWidth: 1, paddingVertical: 12, alignItems: 'center' },
  acaoT: { color: '#fff', fontWeight: '800' },
  btn: { borderWidth: 1, borderColor: colors.primary, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 12, alignItems: 'center' },
  btnT: { color: colors.primaryDark, fontWeight: '700', fontSize: 13 },
  icone: { padding: 6 },
});
