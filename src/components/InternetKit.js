// Venda de planos de internet pelo Realyz (operadoras como Coprel e Claro). Peças usadas em várias telas:
//  - CartaoPlanos: o catálogo que o vendedor manda na conversa (o cliente toca e contrata dali mesmo).
//  - ContratarSheet: endereço, viabilidade, contrato da operadora já preenchido, anexos, aceite e rosto.
//  - PedidosInternet: os pedidos no painel da operadora e do vendedor (status, agendar, auditoria, pasta).
//  - EnviarPlanos: o vendedor escolhe os planos e manda para o cliente na conversa.
// Servidor: server/src/routes/internet.js.
import React, { useEffect, useState } from 'react';
import { View, Modal, ScrollView, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { Text, TextInput } from '../responsive';
import { KeyboardLift } from '../keyboard';
import { api, uploadMedia, mediaUrl, connectEvents } from '../api';
import { colors, brl } from '../theme';
import FaceCheck from './FaceCheck';
import { IniciarAuditoria } from './AuditoriaVoz';
import Brilho from './Brilho';

export const STATUS = { novo: 'Novo pedido', em_analise: 'Em análise', aprovado: 'Aprovado', agendado: 'Instalação agendada', instalado: 'Instalado', cancelado: 'Cancelado', recusado: 'Recusado' };
const COR = { novo: colors.primaryDark, em_analise: '#B7791F', aprovado: '#2B6CB0', agendado: '#2B6CB0', instalado: '#1E9E63', cancelado: colors.muted, recusado: colors.danger || '#C0392B' };
const soDig = (v) => String(v || '').replace(/\D/g, '');
const cepFmt = (v) => { const d = soDig(v).slice(0, 8); return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d; };
const abrir = (u) => { const url = mediaUrl(u); if (url) Linking.openURL(url).catch(() => Alert.alert('Não abriu', 'Tente de novo.')); };
const fidel = (m) => (m ? `${m} meses de fidelidade` : 'sem fidelidade');

export function PlanoLinha({ p, onPress, botao = 'Contratar' }) {
  return (
    <View style={s.plano}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={s.planoNome} numberOfLines={1}>{p.nome} · {p.velocidade}</Text>
        <Text style={s.planoPreco}>{brl(p.preco)}<Text style={s.meta}> /mês</Text></Text>
        <Text style={s.meta} numberOfLines={2}>Instalação {p.instalacao ? brl(p.instalacao) : 'grátis'} · {fidel(p.fidelidadeMeses)}{p.descricao ? ` · ${p.descricao}` : ''}</Text>
      </View>
      {onPress ? (
        <TouchableOpacity onPress={onPress} style={s.btnP} accessibilityLabel={`${botao} ${p.nome}`}><Brilho radius={12} />
          <Text style={s.btnPT}>{botao}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

// Catálogo recebido na conversa.
export function CartaoPlanos({ cartao, mine }) {
  const [escolhido, setEscolhido] = useState(null);
  if (!cartao || cartao.tipo !== 'planos_internet') return null;
  return (
    <View style={[s.cartao, mine && { backgroundColor: '#FFFDF8' }]}>
      <Text style={s.cartaoTit}>📶 Planos de internet · {cartao.operadora && cartao.operadora.nome}</Text>
      {(cartao.planos || []).map((p) => (
        <PlanoLinha key={p.id} p={p} onPress={mine ? null : () => setEscolhido(p)} />
      ))}
      {cartao.enviadoPor ? <Text style={[s.meta, { marginTop: 4 }]}>Enviado por {cartao.enviadoPor}</Text> : null}
      {escolhido ? <ContratarSheet plano={escolhido} operadora={cartao.operadora} origem="catalogo" onClose={() => setEscolhido(null)} /> : null}
    </View>
  );
}

// Contratar: confere o endereço, mostra o contrato da operadora preenchido, os anexos, pede os aceites e o rosto.
export function ContratarSheet({ plano, operadora, origem = 'vitrine', onClose, onDone }) {
  const insets = useSafeAreaInsets();
  const [prev, setPrev] = useState(null);
  const [erro, setErro] = useState(null);
  const [endereco, setEndereco] = useState('');
  const [numero, setNumero] = useState('');
  const [cep, setCep] = useState('');
  const [viab, setViab] = useState(null);
  const [ac, setAc] = useState({ dados: false, contrato: false, anexos: false });
  const [doc, setDoc] = useState(null);
  const [rosto, setRosto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const carregar = (end) =>
    api('GET', `/internet/planos/${plano.id}/contrato?endereco=${encodeURIComponent(end || '')}&cep=${soDig(cep)}`, undefined, { 'Cache-Control': 'no-cache' })
      .then((r) => (setPrev(r), setErro(null)))
      .catch((e) => setErro(e.message || 'Não deu para abrir o contrato.'));
  useEffect(() => { carregar(''); }, []);
  const enderecoCompleto = () => [endereco.trim(), numero.trim()].filter(Boolean).join(', ');
  const conferir = () => {
    if (soDig(cep).length !== 8 || !numero.trim()) return Alert.alert('Endereço', 'Informe o CEP e o número da casa.');
    api('POST', '/internet/viabilidade', { companyId: operadora.id, cep, numero, rua: endereco })
      .then((v) => (setViab(v), carregar(enderecoCompleto())))
      .catch((e) => Alert.alert('Viabilidade', e.message));
  };
  const fotografarDoc = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (perm.status !== 'granted') return Alert.alert('Câmera', 'Libere a câmera nas configurações do celular.');
    const r = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (r.canceled) return;
    try {
      const url = await uploadMedia(r.assets[0].uri, 'image/jpeg', 'privado');
      setDoc(url.replace(/^https?:\/\/[^/]+/, ''));
    } catch (e) { Alert.alert('Documento', e.message); }
  };
  const pronto = () => {
    if (!prev) return false;
    if (!endereco.trim() || !numero.trim() || soDig(cep).length !== 8) return 'Preencha o endereço de instalação, o número e o CEP.';
    if (viab && viab.viavel === false) return viab.mensagem || 'Ainda não tem rede nesse endereço.';
    if (!ac.dados || !ac.contrato || (prev.anexos.length && !ac.anexos)) return 'Marque as autorizações e o aceite do contrato.';
    if (prev.pedeDocumento && !doc) return 'A operadora pede a foto do documento.';
    if (!prev.biometria) return 'Cadastre a sua biometria no Perfil para contratar.';
    if (!prev.cadastroCompleto) return 'Termine o seu cadastro (CPF) no Perfil para contratar.';
    return true;
  };
  const assinar = () => {
    const ok = pronto();
    if (ok !== true) return Alert.alert('Falta pouco', ok || 'Aguarde o contrato carregar.');
    setRosto(true);
  };
  const enviar = (rostoOk) => {
    setRosto(false);
    if (!rostoOk) return;
    setEnviando(true);
    api('POST', `/internet/planos/${plano.id}/contratar`, {
      aceiteDados: true, aceiteContrato: true, aceiteAnexos: ac.anexos, endereco: enderecoCompleto(), numero, cep, rua: endereco, origem, documentoMedia: doc || undefined,
    })
      .then((p) => {
        Alert.alert('Pedido feito ✅', `A ${operadora.nome} recebeu o seu pedido e o contrato assinado. Acompanhe em Internet › Meus pedidos.`);
        onDone && onDone(p);
        onClose();
      })
      .catch((e) => Alert.alert('Não deu certo', e.message))
      .finally(() => setEnviando(false));
  };
  const Check = ({ k, children }) => (
    <TouchableOpacity onPress={() => setAc((a) => ({ ...a, [k]: !a[k] }))} style={s.check} accessibilityRole="checkbox" accessibilityState={{ checked: ac[k] }}>
      <Ionicons name={ac[k] ? 'checkbox' : 'square-outline'} size={20} color={colors.primaryDark} />
      <Text style={[s.txt, { flex: 1, marginLeft: 8 }]}>{children}</Text>
    </TouchableOpacity>
  );
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardLift style={{ flex: 1 }}>
        <View style={s.fundo}>
          <View style={[s.sheet, { paddingBottom: 14 + insets.bottom }]}>
            <View style={s.topo}>
              <Text style={s.tit} numberOfLines={1}>Contratar {plano.nome}</Text>
              <TouchableOpacity onPress={onClose} style={{ padding: 4 }} accessibilityLabel="Fechar"><Ionicons name="close" size={22} color={colors.muted} /></TouchableOpacity>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: '88%' }}>
              <PlanoLinha p={plano} />
              <Text style={s.label}>Endereço de instalação</Text>
              <TextInput value={endereco} onChangeText={setEndereco} placeholder="Rua ou avenida" placeholderTextColor={colors.muted} style={s.input} />
              <View style={{ flexDirection: 'row' }}>
                <TextInput value={numero} onChangeText={setNumero} placeholder="Número" placeholderTextColor={colors.muted} style={[s.input, { flex: 1, marginRight: 8 }]} />
                <TextInput value={cep} onChangeText={(t) => setCep(cepFmt(t))} keyboardType="number-pad" placeholder="CEP" placeholderTextColor={colors.muted} style={[s.input, { flex: 1 }]} />
              </View>
              <TouchableOpacity onPress={conferir} style={s.btnL}><Text style={s.btnLT}>Tem internet na minha casa?</Text></TouchableOpacity>
              {viab ? <Text style={[s.txt, { color: viab.viavel ? '#1E9E63' : viab.viavel === false ? (colors.danger || '#C0392B') : colors.muted, marginTop: 6, fontWeight: '700' }]}>{viab.mensagem}</Text> : null}

              <Text style={s.label}>Contrato da {operadora.nome}</Text>
              {erro ? <Text style={s.meta}>{erro}</Text> : !prev ? <ActivityIndicator color={colors.primary} /> : (
                <ScrollView style={s.contrato} nestedScrollEnabled>
                  <Text style={s.contratoT}>{prev.texto}</Text>
                </ScrollView>
              )}
              {prev && prev.anexos.length ? (
                <View style={{ marginTop: 8 }}>
                  {prev.anexos.map((a) => (
                    <TouchableOpacity key={a.url} onPress={() => abrir(a.url)} style={s.anexo} accessibilityLabel={`Abrir ${a.nome}`}>
                      <Ionicons name="document-text-outline" size={18} color={colors.primaryDark} />
                      <Text style={[s.txt, { marginLeft: 8, flex: 1 }]} numberOfLines={1}>{a.nome} (PDF)</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : null}
              <Check k="dados">Autorizo o Realyz a enviar meus dados (nome, CPF, nascimento, contato e endereço) para a {operadora.nome} fazer o cadastro e a instalação.</Check>
              <Check k="contrato">Li e aceito o contrato da {operadora.nome}.</Check>
              {prev && prev.anexos.length ? <Check k="anexos">Li e aceito os documentos anexos.</Check> : null}
              {prev && prev.pedeDocumento ? (
                <TouchableOpacity onPress={fotografarDoc} style={s.btnL}><Text style={s.btnLT}>{doc ? 'Documento fotografado ✓' : 'Fotografar o documento (a operadora pede)'}</Text></TouchableOpacity>
              ) : null}
              {prev && prev.auditoria ? <Text style={[s.meta, { marginTop: 6 }]}>Depois de assinar, a {operadora.nome} pode ligar para confirmar o pedido. Essa ligação é gravada.</Text> : null}
              <TouchableOpacity onPress={assinar} disabled={enviando} style={[s.btnP, { alignSelf: 'stretch', marginTop: 14, paddingVertical: 13 }]}><Brilho radius={12} />
                {enviando ? <ActivityIndicator color="#1A1200" /> : <Text style={[s.btnPT, { textAlign: 'center' }]}>Assinar com o rosto e contratar</Text>}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </KeyboardLift>
      {rosto ? <FaceCheck visible purpose="contrato" title="Assinar o contrato" onDone={enviar} onClose={() => setRosto(false)} /> : null}
    </Modal>
  );
}

// O vendedor (ou a operadora) escolhe planos e manda o catálogo na conversa com o cliente.
export function EnviarPlanos({ call = api, toId, onSent, compacto }) {
  const [aberto, setAberto] = useState(false);
  const [planos, setPlanos] = useState(null);
  const [sel, setSel] = useState({});
  const abrirLista = () => {
    setAberto(true);
    call('GET', '/internet/planos').then((l) => setPlanos((l || []).filter((p) => p.ativo))).catch((e) => (setAberto(false), Alert.alert('Planos', e.message)));
  };
  const mandar = () => {
    const ids = Object.keys(sel).filter((k) => sel[k]);
    if (!ids.length) return Alert.alert('Planos', 'Escolha pelo menos um plano.');
    call('POST', '/internet/catalogo', { toId, planoIds: ids })
      .then(() => (setAberto(false), setSel({}), onSent && onSent()))
      .catch((e) => Alert.alert('Não enviou', e.message));
  };
  return (
    <>
      <TouchableOpacity onPress={abrirLista} style={compacto ? s.icone : s.btnL} accessibilityLabel="Enviar planos de internet">
        {compacto ? <Ionicons name="wifi-outline" size={20} color={colors.primaryDark} /> : <Text style={s.btnLT}>📶 Enviar planos</Text>}
      </TouchableOpacity>
      {aberto ? (
        <Modal visible transparent animationType="fade" onRequestClose={() => setAberto(false)}>
          <View style={[s.fundo, { justifyContent: 'center', padding: 18 }]}>
            <View style={[s.sheet, { borderRadius: 20 }]}>
              <Text style={s.tit}>Mandar planos para o cliente</Text>
              {!planos ? <ActivityIndicator color={colors.primary} /> : !planos.length ? <Text style={s.meta}>Nenhum plano ativo. Cadastre os planos no painel da empresa.</Text> : null}
              <ScrollView style={{ maxHeight: 360 }}>
                {(planos || []).map((p) => (
                  <TouchableOpacity key={p.id} onPress={() => setSel((x) => ({ ...x, [p.id]: !x[p.id] }))} style={s.check}>
                    <Ionicons name={sel[p.id] ? 'checkbox' : 'square-outline'} size={20} color={colors.primaryDark} />
                    <Text style={[s.txt, { marginLeft: 8, flex: 1 }]}>{p.nome} · {p.velocidade} · {brl(p.preco)}/mês</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <View style={{ flexDirection: 'row', marginTop: 12 }}>
                <TouchableOpacity onPress={() => setAberto(false)} style={[s.btnL, { flex: 1, marginRight: 8, marginTop: 0 }]}><Text style={s.btnLT}>Cancelar</Text></TouchableOpacity>
                <TouchableOpacity onPress={mandar} style={[s.btnP, { flex: 1 }]}><Brilho radius={12} /><Text style={[s.btnPT, { textAlign: 'center' }]}>Mandar</Text></TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      ) : null}
    </>
  );
}

// Pedidos no painel (operadora ou vendedor). call = api da empresa ou comoEmpresa(companyId).
// meuId: id da conta pessoal do vendedor (para saber se o pedido é dele).
export function PedidosInternet({ call = api, meuId, companyId }) {
  const [lista, setLista] = useState(null);
  const [filtro, setFiltro] = useState('abertos');
  const [erro, setErro] = useState(null);
  const [agenda, setAgenda] = useState({});
  const carregar = () => call('GET', '/internet/pedidos').then((l) => (setLista(l || []), setErro(null))).catch((e) => setErro(e.message || 'Não deu para carregar.'));
  useEffect(() => {
    carregar();
    const off = connectEvents((e) => (e.type === 'internet' || (e.type === 'equipe-internet' && (!companyId || !e.data || !e.data.companyId || e.data.companyId === companyId))) && carregar());
    return off;
  }, []);
  const falha = (e) => Alert.alert('Não deu certo', (e && e.message) || 'Tente de novo.');
  const mudar = (p, status, extra = {}) => call('PATCH', `/internet/pedidos/${p.id}`, { status, ...extra }).then(carregar).catch(falha);
  const assumir = (p) => call('POST', `/internet/pedidos/${p.id}/assumir`).then(carregar).catch(falha);
  const pasta = (p) => call('POST', `/internet/pedidos/${p.id}/documentos`).then((r) => abrir(r.url)).catch(falha);
  const planilha = () => call('POST', '/internet/planilha').then((r) => abrir(r.url)).catch(falha);
  const auditoria = async (p) => {
    try {
      const r = await DocumentPicker.getDocumentAsync({ type: 'audio/*', copyToCacheDirectory: true });
      if (r.canceled || !r.assets || !r.assets[0]) return;
      const a = r.assets[0];
      const url = await uploadMedia(a.uri, a.mimeType || 'audio/mpeg', 'privado');
      await call('POST', `/internet/pedidos/${p.id}/auditoria`, { media: url.replace(/^https?:\/\/[^/]+/, '') });
      carregar();
      Alert.alert('Auditoria anexada ✅', 'A gravação ficou no pedido e na pasta do cliente.');
    } catch (e) { falha(e); }
  };
  const recusar = (p, status) =>
    Alert.alert(status === 'recusado' ? 'Recusar o pedido' : 'Cancelar o pedido', 'O cliente recebe o aviso.', [
      { text: 'Voltar', style: 'cancel' },
      { text: status === 'recusado' ? 'Recusar' : 'Cancelar pedido', style: 'destructive', onPress: () => mudar(p, status) },
    ]);
  const ABERTOS = ['novo', 'em_analise', 'aprovado', 'agendado'];
  const vis = (lista || []).filter((p) => (filtro === 'abertos' ? ABERTOS.includes(p.status) : filtro === 'meus' ? p.atendente && p.atendente.id === meuId : !ABERTOS.includes(p.status)));
  return (
    <View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginBottom: 8 }}>
        {[['abertos', 'Em andamento'], ...(meuId ? [['meus', 'Meus']] : []), ['fechados', 'Finalizados']].map(([k, l]) => (
          <TouchableOpacity key={k} onPress={() => setFiltro(k)} style={[s.chip, filtro === k && s.chipOn]}>
            <Text style={[s.chipT, filtro === k && { color: colors.primaryDark, fontWeight: '800' }]}>{l}</Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity onPress={planilha} style={[s.chip, { marginLeft: 'auto' }]} accessibilityLabel="Baixar a planilha de vendas">
          <Text style={s.chipT}>Planilha</Text>
        </TouchableOpacity>
      </View>
      {erro ? <Text style={s.meta}>{erro}</Text> : lista === null ? <ActivityIndicator color={colors.primary} /> : !vis.length ? <Text style={s.meta}>Nenhum pedido aqui.</Text> : null}
      {vis.map((p) => {
        const deOutro = meuId && p.atendente && p.atendente.id !== meuId;
        const semAud = p.auditoria.exigida && !p.auditoria.feita;
        return (
          <View key={p.id} style={s.pedido}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={[s.planoNome, { flex: 1 }]} numberOfLines={1}>{p.cliente.nome}</Text>
              <Text style={[s.status, { color: COR[p.status] || colors.text }]}>{STATUS[p.status]}</Text>
            </View>
            <Text style={s.meta}>{p.plano.nome} · {p.plano.velocidade} · {brl(p.plano.precoCents / 100)}/mês</Text>
            <Text style={s.meta} numberOfLines={2}>{p.endereco} · CEP {p.cep}</Text>
            <Text style={s.meta}>CPF {p.cliente.cpf} · {p.cliente.telefone || p.cliente.email || ''}</Text>
            {p.agendamento ? <Text style={[s.meta, { color: colors.text }]}>Instalação: {p.agendamento}</Text> : null}
            <Text style={s.meta}>{p.atendente ? `Com ${p.atendente.nome}` : 'Sem vendedor: qualquer um pode assumir'}{p.auditoria.exigida ? ` · Auditoria ${p.auditoria.feita ? 'gravada ✓' : 'pendente'}` : ''}</Text>
            <View style={s.acoes}>
              {deOutro || (meuId && !p.atendente) ? <Acao t="Assumir" on={() => assumir(p)} /> : null}
              {p.status === 'novo' ? <Acao t="Em análise" on={() => mudar(p, 'em_analise')} /> : null}
              {['novo', 'em_analise'].includes(p.status) && !semAud ? <Acao t="Aprovar" on={() => mudar(p, 'aprovado')} /> : null}
              {semAud && ABERTOS.includes(p.status) ? <View style={{ marginRight: 6, marginBottom: 6 }}><IniciarAuditoria call={call} pedidoId={p.id} onFim={carregar} /></View> : null}
              {semAud && ABERTOS.includes(p.status) ? <Acao t="Anexar MP3" on={() => auditoria(p)} fraco /> : null}
              {['aprovado', 'agendado'].includes(p.status) ? <Acao t="Instalado" on={() => mudar(p, 'instalado')} /> : null}
              {['novo', 'em_analise'].includes(p.status) ? <Acao t="Recusar" on={() => recusar(p, 'recusado')} fraco /> : null}
              {['aprovado', 'agendado'].includes(p.status) ? <Acao t="Cancelar" on={() => recusar(p, 'cancelado')} fraco /> : null}
              <Acao t="Pasta do cliente" on={() => pasta(p)} />
            </View>
            {['aprovado', 'agendado'].includes(p.status) ? (
              <View style={{ flexDirection: 'row', marginTop: 6 }}>
                <TextInput value={agenda[p.id] != null ? agenda[p.id] : p.agendamento || ''} onChangeText={(t) => setAgenda((a) => ({ ...a, [p.id]: t }))} placeholder="Data e período (ex.: 18/12, à tarde)" placeholderTextColor={colors.muted} style={[s.input, { flex: 1, marginTop: 0 }]} />
                <TouchableOpacity onPress={() => mudar(p, 'agendado', { agendamento: agenda[p.id] || '' })} style={[s.btnP, { marginLeft: 8 }]}><Brilho radius={12} /><Text style={s.btnPT}>Agendar</Text></TouchableOpacity>
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}
function Acao({ t, on, fraco }) {
  return (
    <TouchableOpacity onPress={on} style={[s.acao, fraco && { borderColor: colors.border }]}>
      <Text style={[s.acaoT, fraco && { color: colors.muted }]}>{t}</Text>
    </TouchableOpacity>
  );
}

export const s = StyleSheet.create({
  fundo: { flex: 1, backgroundColor: 'rgba(15,20,35,0.35)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.bg, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 16, maxHeight: '94%' },
  topo: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  tit: { color: colors.text, fontWeight: '800', fontSize: 16, flex: 1 },
  label: { color: colors.text, fontWeight: '700', marginTop: 14, marginBottom: 4 },
  txt: { color: colors.text, fontSize: 13.5, lineHeight: 19 },
  meta: { color: colors.muted, fontSize: 12.5, marginTop: 2 },
  input: { backgroundColor: '#fff', borderRadius: 10, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 10, paddingVertical: 9, color: colors.text, marginTop: 6 },
  plano: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 12, marginTop: 8 },
  planoNome: { color: colors.text, fontWeight: '800', fontSize: 14 },
  planoPreco: { color: colors.primaryDark, fontWeight: '800', fontSize: 16, marginTop: 2 },
  btnP: { backgroundColor: colors.primary, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, marginLeft: 8 },
  btnPT: { color: '#1A1200', fontWeight: '800', fontSize: 13 },
  btnL: { borderWidth: 1, borderColor: colors.primary, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12, marginTop: 8, alignItems: 'center' },
  btnLT: { color: colors.primaryDark, fontWeight: '700', fontSize: 13 },
  icone: { padding: 6 },
  contrato: { maxHeight: 220, backgroundColor: '#FAF8F2', borderRadius: 10, borderWidth: 1, borderColor: colors.border, padding: 10 },
  contratoT: { color: colors.text, fontSize: 12.5, lineHeight: 18 },
  anexo: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  check: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 8 },
  cartao: { backgroundColor: '#FBF8F1', borderRadius: 14, padding: 10, minWidth: 250 },
  cartaoTit: { color: colors.text, fontWeight: '800', fontSize: 13.5 },
  chip: { borderWidth: 1, borderColor: colors.border, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6, marginRight: 6, marginBottom: 6, backgroundColor: '#fff' },
  chipOn: { borderColor: colors.primary },
  chipT: { color: colors.text, fontSize: 12.5 },
  pedido: { backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: 12, marginBottom: 10 },
  status: { fontWeight: '800', fontSize: 12.5, marginLeft: 8 },
  acoes: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
  acao: { borderWidth: 1, borderColor: colors.primary, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 6, marginRight: 6, marginBottom: 6 },
  acaoT: { color: colors.primaryDark, fontWeight: '700', fontSize: 12 },
});
