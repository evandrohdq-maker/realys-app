// Conclusão de um serviço feito para órgão público.
//
// 1) O prestador manda o relatório final. 2) O órgão aprova o relatório. 3) O prestador paga a taxa do
// Realyz pela carteira (o órgão é avisado). 4) Só então o órgão gera o QR Code de conclusão (uso único,
// vale 24 h). 5) O prestador lê o QR na tela do órgão e o serviço é encerrado.
// Sem a taxa paga, não sai QR: o serviço fica em aberto e o prestador não aceita trabalhos novos no Realyz.
import React, { useEffect, useState } from 'react';
import { View, Modal, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Text } from '../responsive';
import { api } from '../api';
import { colors, brl } from '../theme';
import { Button, Row } from './ui';
import { QrServico } from './RelatorioServico';
import { useStore } from '../store';
import * as Clipboard from 'expo-clipboard';
import { askPix } from './PixPay';

const LINK = /realys:\/\/orgao-pedido\/([\w-]+)\/concluir\/(\w+)/;
const hora = (t) => (t ? new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '');

function Passo({ feito, texto }) {
  return (
    <Row style={{ marginTop: 4 }}>
      <Ionicons name={feito ? 'checkmark-circle' : 'ellipse-outline'} size={18} color={feito ? colors.success : colors.muted} />
      <Text style={[st.txt, { marginLeft: 6, flex: 1 }, !feito && { color: colors.muted }]}>{texto}</Text>
    </Row>
  );
}

// O órgão paga o total direto ao prestador, na chave Pix do CNPJ dele (o dinheiro não passa pelo Realyz).
function PagarPrestador({ pg }) {
  const copiar = async () => {
    try {
      await Clipboard.setStringAsync(String(pg.chavePix));
      Alert.alert('Copiado', 'Chave Pix copiada. Cole no app do banco do órgão.');
    } catch (e) {
      Alert.alert('Chave Pix', String(pg.chavePix));
    }
  };
  return (
    <View>
      <Text style={st.titulo}>💸 Pagamento ao prestador</Text>
      <Text style={[st.txt, { marginTop: 4 }]}>{pg.aviso}</Text>
      {pg.chavePix ? (
        <TouchableOpacity onPress={copiar} style={st.chave} accessibilityLabel="Copiar a chave Pix">
          <Text style={[st.txt, { flex: 1, fontWeight: '800' }]} selectable>{pg.chavePix}</Text>
          <Ionicons name="copy-outline" size={18} color={colors.primaryDark} />
        </TouchableOpacity>
      ) : null}
      <Text style={st.mini}>Favorecido: {pg.favorecido} · CNPJ {pg.cnpj} · Valor {brl(pg.valor)}</Text>
    </View>
  );
}

// Tela do órgão (dentro do pedido).
export function ConclusaoDoOrgao({ pedidoId, conclusao: c, onChange }) {
  const [busy, setBusy] = useState(false);
  if (!c) return null;
  const fazer = async (caminho) => {
    setBusy(true);
    try {
      onChange(await api('POST', `/orgao/pedidos/${pedidoId}/${caminho}`));
    } catch (e) {
      Alert.alert('Conclusão do serviço', e.message);
    } finally {
      setBusy(false);
    }
  };
  if (c.concluido) return <View style={st.caixa}><Text style={[st.titulo, { color: colors.success }]}>✅ Serviço concluído</Text></View>;
  return (
    <View style={st.caixa}>
      {c.pagamento ? <PagarPrestador pg={c.pagamento} /> : null}
      <Text style={[st.titulo, c.pagamento && { marginTop: 14 }]}>Conclusão do serviço</Text>
      <Passo feito={c.relatorioEnviado} texto="O prestador mandou o relatório final" />
      <Passo feito={c.relatorioAprovado} texto="Você aprovou o relatório" />
      <Passo feito={c.taxaPaga} texto={c.taxaPaga ? `O prestador pagou a taxa do Realyz${c.taxaPagaEm ? ` (${hora(c.taxaPagaEm)})` : ''}` : 'O prestador paga a taxa do Realyz'} />
      <Passo feito={!!c.qr} texto="Você mostra o QR Code e o prestador lê para encerrar" />
      {!c.relatorioEnviado ? <Text style={st.mini}>Aguardando o relatório final do prestador.</Text> : null}
      {c.relatorioEnviado && !c.relatorioAprovado ? <Button title="Conferi o relatório: aprovar" disabled={busy} onPress={() => fazer('aprovar-relatorio')} style={{ marginTop: 10 }} /> : null}
      {c.relatorioAprovado && !c.taxaPaga ? <Text style={st.mini}>Aguardando o prestador pagar a taxa do Realyz. Você recebe um aviso assim que ele pagar, e aí o QR Code é liberado.</Text> : null}
      {c.podeGerarQr && !c.qr ? <Button title="Gerar QR Code de conclusão" disabled={busy} onPress={() => fazer('qr')} style={{ marginTop: 10 }} /> : null}
      {c.qr ? (
        <View style={{ alignItems: 'center', marginTop: 12 }}>
          <QrServico valor={c.qr.link} tamanho={220} />
          <Text style={[st.mini, { textAlign: 'center', marginTop: 8 }]}>Mostre para o prestador ler com o Realyz. Vale até {hora(c.qr.expira)} e só uma vez.</Text>
        </View>
      ) : null}
    </View>
  );
}

// Câmera que lê o QR do órgão.
function LerQrOrgao({ visible, pedidoId, onLido, onClose }) {
  const [perm, pedir] = useCameraPermissions();
  const [lido, setLido] = useState(false);
  useEffect(() => {
    if (visible) setLido(false);
    if (visible && perm && !perm.granted && perm.canAskAgain) pedir();
  }, [visible]);
  return (
    <Modal visible={!!visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <Row style={{ justifyContent: 'space-between', padding: 16, paddingTop: 48 }}>
          <Text style={st.titulo}>Leia o QR Code do órgão</Text>
          <TouchableOpacity onPress={onClose} accessibilityLabel="Fechar"><Ionicons name="close" size={24} color={colors.text} /></TouchableOpacity>
        </Row>
        {perm && perm.granted ? (
          <View style={{ flex: 1, margin: 16, borderRadius: 18, overflow: 'hidden' }}>
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={
                lido
                  ? undefined
                  : ({ data }) => {
                      const m = LINK.exec(String(data || ''));
                      if (!m) return;
                      setLido(true);
                      if (m[1] !== pedidoId) {
                        Alert.alert('QR Code de outro serviço', 'Esse QR Code não é deste serviço.', [{ text: 'Ler de novo', onPress: () => setLido(false) }]);
                        return;
                      }
                      onLido(m[2]);
                    }
              }
            />
          </View>
        ) : (
          <View style={{ padding: 24 }}>
            <Text style={st.txt}>Para ler o QR Code, o Realyz precisa da câmera.</Text>
            <Button title="Permitir a câmera" style={{ marginTop: 12 }} onPress={pedir} />
          </View>
        )}
      </View>
    </Modal>
  );
}

// Cartão do prestador (Licitações › Meus), para o orçamento escolhido.
export function ConclusaoDoPrestador({ orc: o, onChange }) {
  const { state, dispatch } = useStore();
  const irCarteira = () => dispatch({ type: 'NAV_REQUEST', go: { tab: state.activeRole === 'prestador' ? 'ganhos' : 'caixa' } });
  const [busy, setBusy] = useState(false);
  const [lendo, setLendo] = useState(false);
  if (o.status !== 'vencedor' || o.pedidoStatus === 'cancelado') return null;
  if (o.pedidoStatus === 'concluido') return <Text style={[st.txt, { color: colors.success, marginTop: 6 }]}>✅ Serviço concluído. Taxa do Realyz paga.</Text>;
  const pagar = async () => {
    setBusy(true);
    try {
      await api('POST', `/orcamentos-publicos/meus/${o.id}/pagar-taxa`);
      Alert.alert('Taxa paga ✅', 'O órgão foi avisado. Quando ele gerar o QR Code de conclusão, é só ler com o Realyz.');
      onChange();
    } catch (e) {
      // Sem saldo: paga por Pix na hora (o Pix entra na carteira e a taxa é paga em seguida).
      Alert.alert('Pagar a taxa', e.message, e.code === 'saldo_insuficiente' || /Saldo/.test(e.message)
        ? [{ text: 'Pagar por Pix', onPress: () => askPix({ amount: o.taxa, available: Math.min(Number(state.wallet) || 0, o.taxa), label: `Taxa Realyz · ${o.titulo || 'serviço para órgão'}`, onPaid: pagar }) }, { text: 'Colocar saldo', onPress: irCarteira }, { text: 'Agora não' }]
        : undefined);
    } finally {
      setBusy(false);
    }
  };
  const concluir = async (token) => {
    setLendo(false);
    try {
      await api('POST', `/orcamentos-publicos/pedido/${o.pedidoId}/concluir`, { token });
      Alert.alert('Serviço concluído ✅', 'Pronto! O órgão também foi avisado.');
      onChange();
    } catch (e) {
      Alert.alert('Não concluiu', e.message);
    }
  };
  const paga = o.comissao === 'paga';
  return (
    <View style={st.caixa}>
      {o.chavePix ? <Text style={[st.mini, { marginTop: 0, marginBottom: 6 }]}>💸 O órgão paga o total ({brl(o.total)}) direto na sua chave Pix: {o.chavePix}</Text> : null}
      <Text style={st.titulo}>Para concluir o serviço</Text>
      <Passo feito={!!o.relatorio} texto="Mandar o relatório final" />
      <Passo feito={!!o.relatorioAprovado} texto="O órgão aprova o relatório" />
      <Passo feito={paga} texto={`Pagar a taxa do Realyz (${brl(o.taxa)})`} />
      <Passo feito={false} texto="Ler o QR Code que o órgão gera" />
      {!paga ? (
        <>
          <Text style={st.mini}>{o.relatorioAprovado ? 'Relatório aprovado. Sem a taxa paga, o órgão não consegue gerar o QR, o serviço fica em aberto e você não aceita trabalhos novos no Realyz.' : 'Você pode pagar a taxa agora ou quando o órgão aprovar o relatório.'}</Text>
          <Button title={`Pagar a taxa (${brl(o.taxa)})`} disabled={busy} onPress={pagar} style={{ marginTop: 10 }} />
        </>
      ) : (
        <Button title="Ler o QR Code do órgão" onPress={() => setLendo(true)} style={{ marginTop: 10 }} />
      )}
      <LerQrOrgao visible={lendo} pedidoId={o.pedidoId} onLido={concluir} onClose={() => setLendo(false)} />
    </View>
  );
}

const st = StyleSheet.create({
  caixa: { backgroundColor: colors.card || '#fff', borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: 12, marginTop: 10 },
  titulo: { fontSize: 16, fontWeight: '800', color: colors.text },
  txt: { fontSize: 14, color: colors.text },
  mini: { fontSize: 13, color: colors.muted, marginTop: 6 },
  chave: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF8EC', borderRadius: 10, padding: 10, marginTop: 8, borderWidth: 1, borderColor: colors.border },
});
