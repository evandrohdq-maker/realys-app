// Relatório do serviço e QR Code de finalização (regras em src/relatorioServico.js).
//
// - RelatorioPrestador: no chamado do prestador. "Finalizar serviço" abre o relatório (o que fez,
//   materiais, observações, garantia e fotos). Depois: aguardando, ajuste pedido (corrige e reenvia),
//   aprovado (lê o QR do cliente com a câmera ou conclui pelo botão, se o cliente mandou a distância).
// - RelatorioCliente: na visita do cliente. Lê o relatório e as fotos, aprova ou pede ajuste.
//   Aprovou: mostra o QR na tela (em casa) ou manda para o prestador pela conversa (longe).
// - ConcluirNaMensagem: o cartão que aparece na conversa no lugar do link realys://…/concluir.
import React, { useEffect, useMemo, useState } from 'react';
import { View, Modal, ScrollView, TouchableOpacity, Alert, StyleSheet, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Text } from '../responsive';
import { colors, soft } from '../theme';
import { Row, Button, Input } from './ui';
import FaceCheck from './FaceCheck';
import { mediaUrl } from '../api';
import { qrMatriz } from '../compartilhar';
import { STATUS_RELATORIO, MAX_FOTOS, lerQr, verRelatorio, enviarRelatorio, pedirAjuste, aprovarRelatorio, enviarQrAoPrestador, concluirServico } from '../relatorioServico';

const hora = (t) => (t ? new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '');

// QR Code limpo (sem nada no meio), com a margem branca que os leitores precisam.
export function QrServico({ valor, tamanho = 220 }) {
  const m = useMemo(() => {
    try {
      return qrMatriz(valor);
    } catch (e) {
      return null;
    }
  }, [valor]);
  if (!m) return null;
  const n = m.length;
  const borda = 4;
  const px = tamanho / (n + borda * 2);
  return (
    <View style={{ width: tamanho, height: tamanho, backgroundColor: '#fff', borderRadius: 12 }} accessible accessibilityLabel="QR Code para concluir o serviço">
      {m.map((linha, r) => {
        const trechos = [];
        let c = 0;
        while (c < n) {
          if (!linha[c]) {
            c++;
            continue;
          }
          const ini = c;
          while (c < n && linha[c]) c++;
          trechos.push([ini, c - ini]);
        }
        return trechos.map(([ini, len]) => <View key={`${r}-${ini}`} style={{ position: 'absolute', top: (r + borda) * px, left: (ini + borda) * px, width: len * px + 0.5, height: px + 0.5, backgroundColor: '#14120E' }} />);
      })}
    </View>
  );
}

function Fotos({ fotos, onRemover }) {
  if (!fotos || !fotos.length) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
      {fotos.map((f, i) => (
        <View key={f + i} style={{ marginRight: 8 }}>
          <Image source={{ uri: mediaUrl(f) }} style={st.foto} />
          {onRemover ? (
            <TouchableOpacity onPress={() => onRemover(i)} style={st.fotoX} accessibilityLabel="Tirar a foto">
              <Ionicons name="close" size={14} color="#fff" />
            </TouchableOpacity>
          ) : null}
        </View>
      ))}
    </ScrollView>
  );
}

function Campo({ rotulo, children }) {
  return (
    <View style={{ marginTop: 10 }}>
      <Text style={st.rotulo}>{rotulo}</Text>
      {children}
    </View>
  );
}

// O relatório como o cliente (e o prestador) leem.
function Leitura({ rel }) {
  return (
    <View>
      <Text style={st.rotulo}>O que foi feito</Text>
      <Text style={st.texto}>{rel.feito}</Text>
      {rel.materiais ? (
        <>
          <Text style={st.rotulo}>Materiais e peças</Text>
          <Text style={st.texto}>{rel.materiais}</Text>
        </>
      ) : null}
      {rel.observacoes ? (
        <>
          <Text style={st.rotulo}>Observações</Text>
          <Text style={st.texto}>{rel.observacoes}</Text>
        </>
      ) : null}
      {rel.garantia ? (
        <>
          <Text style={st.rotulo}>Garantia</Text>
          <Text style={st.texto}>{rel.garantia}</Text>
        </>
      ) : null}
      <Fotos fotos={rel.fotos} />
    </View>
  );
}

function Folha({ visible, titulo, onClose, children }) {
  return (
    <Modal visible={!!visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={st.fundo}>
        <View style={st.folha}>
          <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
            <Text style={st.titulo}>{titulo}</Text>
            <TouchableOpacity onPress={onClose} accessibilityLabel="Fechar" style={{ padding: 4 }}>
              <Ionicons name="close" size={22} color={colors.text} />
            </TouchableOpacity>
          </Row>
          <ScrollView keyboardShouldPersistTaps="handled">{children}</ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// Câmera que lê o QR do cliente.
function LerQr({ visible, callId, onLido, onClose }) {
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
          <Text style={st.titulo}>Leia o QR Code do cliente</Text>
          <TouchableOpacity onPress={onClose} accessibilityLabel="Fechar">
            <Ionicons name="close" size={24} color={colors.text} />
          </TouchableOpacity>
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
                      const q = lerQr(data);
                      if (!q) return;
                      setLido(true);
                      if (q.callId !== callId) {
                        Alert.alert('QR Code de outro serviço', 'Esse QR Code não é deste chamado.', [{ text: 'Ler de novo', onPress: () => setLido(false) }]);
                        return;
                      }
                      onLido(q.token);
                    }
              }
            />
          </View>
        ) : (
          <View style={{ padding: 24 }}>
            <Text style={st.texto}>Para ler o QR Code, o Realyz precisa da câmera.</Text>
            <Button title="Permitir a câmera" style={{ marginTop: 12 }} onPress={pedir} />
          </View>
        )}
        <Text style={[st.dica, { textAlign: 'center', padding: 16 }]}>O cliente mostra o QR Code depois de aprovar o seu relatório.</Text>
      </View>
    </Modal>
  );
}

// Concluir com o rosto: o servidor pede a verificação facial de finalização.
function useConcluir(callId, onFeito) {
  const [face, setFace] = useState(null);
  const concluir = async (token) => {
    try {
      await concluirServico(callId, token);
      Alert.alert('Serviço concluído ✅', 'O relatório ficou salvo no histórico seu e do cliente. Agora vocês podem se avaliar.');
      onFeito && onFeito();
    } catch (e) {
      if (e.code === 'verificacao_facial') return setFace({ then: () => concluir(token) });
      Alert.alert('Não deu para concluir', e.message);
    }
  };
  const faceCheck = (
    <FaceCheck
      visible={!!face}
      purpose="finalizacao"
      refId={callId}
      title="Confirme seu rosto para finalizar"
      onDone={(ok) => {
        const f = face;
        setFace(null);
        if (ok && f) f.then();
      }}
      onClose={() => setFace(null)}
    />
  );
  return { concluir, faceCheck };
}

// ── Prestador ──
export function RelatorioPrestador({ call: c, onChange }) {
  const [rel, setRel] = useState(null);
  const [aberto, setAberto] = useState(false);
  const [lendo, setLendo] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ feito: '', materiais: '', observacoes: '', garantia: '', fotos: [] });
  const status = c.relatorio && c.relatorio.status;
  const carregar = () => (c.relatorio ? verRelatorio(c.id).then(setRel).catch(() => {}) : null);
  useEffect(() => {
    carregar();
  }, [c.id, status, c.relatorio && c.relatorio.distancia]);
  const { concluir, faceCheck } = useConcluir(c.id, onChange);

  const abrir = () => {
    if (rel) setForm({ feito: rel.feito || '', materiais: rel.materiais || '', observacoes: rel.observacoes || '', garantia: rel.garantia || '', fotos: rel.fotos || [] });
    setAberto(true);
  };
  const addFoto = async (camera) => {
    if (form.fotos.length >= MAX_FOTOS) return Alert.alert('Fotos', `Até ${MAX_FOTOS} fotos no relatório.`);
    const fn = camera ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
    if (camera) {
      const p = await ImagePicker.requestCameraPermissionsAsync();
      if (!p.granted) return Alert.alert('Câmera', 'Permita a câmera para fotografar o serviço.');
    }
    const r = await fn({ mediaTypes: ['images'], quality: 0.7 });
    if (!r.canceled && r.assets && r.assets[0]) setForm((f) => ({ ...f, fotos: [...f.fotos, r.assets[0].uri] }));
  };
  const enviar = async () => {
    if (form.feito.trim().length < 10) return Alert.alert('O que foi feito', 'Conte o serviço que você fez (pelo menos uma frase).');
    setBusy(true);
    try {
      const r = await enviarRelatorio(c.id, form);
      setRel(r);
      setAberto(false);
      Alert.alert('Relatório enviado 📋', 'O cliente vai ler e aprovar. Quando ele aprovar, leia o QR Code dele para concluir. Sem resposta em 72 h, o serviço se conclui sozinho.');
      onChange && onChange();
    } catch (e) {
      Alert.alert('Relatório não enviado', e.message);
    } finally {
      setBusy(false);
    }
  };

  if (c.status === 'Concluído') {
    return rel ? <Text style={[st.dica, { color: colors.success }]}>📋 Relatório {rel.auto ? 'concluído sem resposta do cliente (72 h)' : 'aprovado pelo cliente'} · {hora(rel.concluidoEm)}</Text> : null;
  }
  return (
    <View style={st.caixa}>
      {!status ? (
        <>
          <Text style={st.dica}>Terminou? Mande o relatório para o cliente: o que fez, materiais e fotos do trabalho.</Text>
          <Button small title="Finalizar serviço · relatório" style={{ marginTop: 6 }} onPress={abrir} />
        </>
      ) : (
        <>
          <Row>
            <Ionicons name={STATUS_RELATORIO[status].icon} size={16} color={status === 'ajuste' ? colors.danger : colors.primaryDark} />
            <Text style={[st.status, status === 'ajuste' && { color: colors.danger }]}>{STATUS_RELATORIO[status].label}</Text>
          </Row>
          {status === 'enviado' && rel && rel.concluiSozinhoEm ? <Text style={st.dica}>Sem resposta, conclui sozinho em {hora(rel.concluiSozinhoEm)}.</Text> : null}
          {status === 'ajuste' && rel ? <Text style={[st.texto, { marginTop: 4 }]}>“{rel.ajuste}”</Text> : null}
          <Row style={{ marginTop: 6, flexWrap: 'wrap' }}>
            {status === 'aprovado' && rel && rel.token ? <Button small title="Concluir serviço" onPress={() => concluir(rel.token)} style={{ marginRight: 8 }} /> : null}
            {status === 'aprovado' ? <Button small variant={rel && rel.token ? 'light' : 'primary'} title="Ler QR do cliente" onPress={() => setLendo(true)} style={{ marginRight: 8 }} /> : null}
            {status === 'enviado' || status === 'ajuste' ? <Button small variant={status === 'ajuste' ? 'primary' : 'light'} title={status === 'ajuste' ? 'Corrigir e reenviar' : 'Editar relatório'} onPress={abrir} /> : null}
          </Row>
          {status === 'aprovado' && rel && rel.token ? <Text style={st.dica}>O cliente mandou o QR Code pela conversa: é só tocar em Concluir serviço.</Text> : null}
        </>
      )}

      <Folha visible={aberto} titulo="Relatório do serviço" onClose={() => setAberto(false)}>
        <Text style={st.dica}>Vai para {c.client}. Ele lê, vê as fotos e aprova. A aprovação gera o QR Code que você lê para concluir.</Text>
        <Campo rotulo="O que foi feito *">
          <Input value={form.feito} onChangeText={(feito) => setForm({ ...form, feito })} placeholder="Ex.: troquei o disjuntor do chuveiro e refiz a emenda do fio" multiline maxLength={2000} style={{ minHeight: 80, textAlignVertical: 'top' }} />
        </Campo>
        <Campo rotulo="Materiais e peças">
          <Input value={form.materiais} onChangeText={(materiais) => setForm({ ...form, materiais })} placeholder="Ex.: disjuntor 40 A, 2 m de fio 6 mm" multiline maxLength={1000} />
        </Campo>
        <Campo rotulo="Observações">
          <Input value={form.observacoes} onChangeText={(observacoes) => setForm({ ...form, observacoes })} placeholder="Ex.: recomendo revisar o quadro no ano que vem" multiline maxLength={1000} />
        </Campo>
        <Campo rotulo="Garantia">
          <Input value={form.garantia} onChangeText={(garantia) => setForm({ ...form, garantia })} placeholder="Ex.: 90 dias na mão de obra" maxLength={200} />
        </Campo>
        <Campo rotulo={`Fotos do trabalho (${form.fotos.length}/${MAX_FOTOS})`}>
          <Row>
            <Button small variant="light" title="📷 Tirar foto" onPress={() => addFoto(true)} />
            <View style={{ width: 8 }} />
            <Button small variant="light" title="Da galeria" onPress={() => addFoto(false)} />
          </Row>
          <Fotos fotos={form.fotos} onRemover={(i) => setForm((f) => ({ ...f, fotos: f.fotos.filter((_, j) => j !== i) }))} />
        </Campo>
        <Button title={busy ? 'Enviando…' : 'Enviar relatório ao cliente'} disabled={busy} onPress={enviar} style={{ marginTop: 16, marginBottom: 8 }} />
      </Folha>

      <LerQr
        visible={lendo}
        callId={c.id}
        onClose={() => setLendo(false)}
        onLido={(token) => {
          setLendo(false);
          concluir(token);
        }}
      />
      {faceCheck}
    </View>
  );
}

// ── Cliente ──
export function RelatorioCliente({ callId, resumo, nome = 'O prestador', onChange }) {
  const [rel, setRel] = useState(null);
  const [aberto, setAberto] = useState(false);
  const [qr, setQr] = useState(false);
  const [ajuste, setAjuste] = useState(null);
  const status = resumo && resumo.status;
  useEffect(() => {
    if (status) verRelatorio(callId).then(setRel).catch(() => {});
  }, [callId, status]);
  if (!status || !rel) return null;

  const acao = async (fn, depois) => {
    try {
      const r = await fn();
      setRel(r);
      onChange && onChange();
      depois && depois(r);
    } catch (e) {
      Alert.alert('Não deu certo', e.message);
    }
  };
  const aprovar = () => acao(() => aprovarRelatorio(callId), () => (setAberto(false), setQr(true)));
  const mandarQr = () =>
    Alert.alert('Mandar o QR Code?', `${nome} recebe o QR pela conversa e conclui o serviço com um toque, na conta dele. Use quando você não está em casa.`, [
      { text: 'Voltar', style: 'cancel' },
      { text: 'Mandar', onPress: () => acao(() => enviarQrAoPrestador(callId), () => (setQr(false), Alert.alert('QR Code enviado', `${nome} já pode concluir o serviço pela conversa.`))) },
    ]);

  return (
    <View style={st.caixa}>
      <Row>
        <Ionicons name="document-text-outline" size={16} color={colors.primaryDark} />
        <Text style={st.status}>{status === 'enviado' ? 'Relatório do serviço chegou' : STATUS_RELATORIO[status].label}</Text>
      </Row>
      {status === 'enviado' ? <Text style={st.dica}>Confira o que foi feito e as fotos. Sem resposta, o serviço se conclui sozinho em {hora(rel.concluiSozinhoEm)}.</Text> : null}
      {status === 'ajuste' ? <Text style={st.dica}>Você pediu: “{rel.ajuste}”. Aguarde o relatório corrigido.</Text> : null}
      {status === 'aprovado' && rel.distancia ? <Text style={st.dica}>QR Code enviado para {nome} pela conversa.</Text> : null}
      <Row style={{ marginTop: 6, flexWrap: 'wrap' }}>
        <Button small variant={status === 'enviado' ? 'primary' : 'light'} title={status === 'enviado' ? 'Ver relatório' : 'Relatório'} onPress={() => setAberto(true)} style={{ marginRight: 8 }} />
        {status === 'aprovado' ? <Button small title="Mostrar QR Code" onPress={() => acao(() => aprovarRelatorio(callId), () => setQr(true))} /> : null}
      </Row>

      <Folha visible={aberto} titulo="Relatório do serviço" onClose={() => setAberto(false)}>
        <Leitura rel={rel} />
        {status === 'enviado' ? (
          ajuste == null ? (
            <>
              <Button title="Aprovar e gerar QR Code" onPress={aprovar} style={{ marginTop: 16 }} />
              <Button variant="light" title="Pedir ajuste" onPress={() => setAjuste('')} style={{ marginTop: 8, marginBottom: 8 }} />
            </>
          ) : (
            <Campo rotulo="O que faltou?">
              <Input value={ajuste} onChangeText={setAjuste} placeholder="Ex.: faltou fechar o quadro de luz" multiline maxLength={500} />
              <Row style={{ marginTop: 8, marginBottom: 8 }}>
                <Button small title="Mandar pedido de ajuste" onPress={() => (ajuste.trim().length < 5 ? Alert.alert('Ajuste', 'Conte o que faltou.') : acao(() => pedirAjuste(callId, ajuste.trim()), () => (setAjuste(null), setAberto(false))))} />
                <View style={{ width: 8 }} />
                <Button small variant="light" title="Cancelar" onPress={() => setAjuste(null)} />
              </Row>
            </Campo>
          )
        ) : null}
      </Folha>

      <Folha visible={qr} titulo="QR Code do serviço" onClose={() => setQr(false)}>
        <Text style={st.dica}>Em casa: mostre para {nome} ler com o celular dele. Vale só para este serviço, uma vez, por 24 h.</Text>
        <View style={{ alignItems: 'center', marginVertical: 16 }}>{rel.link ? <QrServico valor={rel.link} /> : null}</View>
        <Text style={[st.dica, { fontWeight: '700' }]}>Não está em casa? Deixou alguém recebendo o prestador?</Text>
        <Button variant="light" title="Mandar o QR Code pela conversa" onPress={mandarQr} style={{ marginTop: 8, marginBottom: 8 }} />
      </Folha>
    </View>
  );
}

// ── Conversa: o cartão no lugar do link de concluir (só funciona na conta do prestador do chamado) ──
export function ConcluirNaMensagem({ callId, token, mine }) {
  const [feito, setFeito] = useState(false);
  const { concluir, faceCheck } = useConcluir(callId, () => setFeito(true));
  return (
    <View style={[st.cartaoMsg, mine && { backgroundColor: 'rgba(255,255,255,0.15)' }]}>
      <Row>
        <Ionicons name="qr-code-outline" size={18} color={mine ? '#FBF8F1' : colors.primaryDark} />
        <Text style={[st.status, mine && { color: '#FBF8F1' }]}>QR Code do serviço</Text>
      </Row>
      {mine ? (
        <Text style={[st.dica, { color: '#FBF8F1' }]}>Você mandou o QR Code. O prestador conclui o serviço por aqui.</Text>
      ) : feito ? (
        <Text style={[st.dica, { color: colors.success, fontWeight: '700' }]}>Serviço concluído ✅</Text>
      ) : (
        <Button small title="Concluir serviço" onPress={() => concluir(token)} style={{ marginTop: 6 }} />
      )}
      {faceCheck}
    </View>
  );
}

const st = StyleSheet.create({
  caixa: { marginTop: 8, padding: 10, borderRadius: 12, backgroundColor: colors.primaryLight },
  status: { color: colors.text, fontWeight: '700', marginLeft: 6, flex: 1, fontSize: 13.5 },
  dica: { color: colors.muted, fontSize: 12.5, marginTop: 4, lineHeight: 17 },
  rotulo: { color: colors.muted, fontSize: 12, fontWeight: '700', marginTop: 10, marginBottom: 4 },
  texto: { color: colors.text, fontSize: 14, lineHeight: 20 },
  titulo: { color: colors.text, fontWeight: '800', fontSize: 17 },
  fundo: { flex: 1, backgroundColor: 'rgba(20,18,14,0.35)', justifyContent: 'flex-end' },
  folha: { backgroundColor: colors.bg, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 16, maxHeight: '90%', ...(soft || {}) },
  foto: { width: 92, height: 92, borderRadius: 12, backgroundColor: colors.cardAlt },
  fotoX: { position: 'absolute', top: 4, right: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(20,18,14,0.6)', alignItems: 'center', justifyContent: 'center' },
  cartaoMsg: { marginTop: 6, padding: 10, borderRadius: 12, backgroundColor: colors.primaryLight },
});
