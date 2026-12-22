// Trabalho na empresa: o painel do funcionário (vendedor, atendimento…) que a empresa liberou.
// A pessoa continua com a conta pessoal dela; aqui ela atende os clientes EM NOME da empresa:
//  - Clientes: as conversas da loja (a IA atende primeiro; cliente novo cai para quem está ativo).
//  - Fechar negócio: direto ou com aprovação, como a empresa definiu.
//  - Aprovações: para quem dá o último ok.
// Biometria obrigatória (o servidor confere em cada ação).
import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, ScrollView } from 'react-native';
import { Text, TextInput } from '../../responsive';
import { Ionicons } from '@expo/vector-icons';
import { colors, brl } from '../../theme';
import { useStore } from '../../store';
import { Screen, Photo } from '../../components/ui';
import { isVerified } from '../../components/BioGate';
import { connectEvents } from '../../api';
import { PedidosInternet, EnviarPlanos, CartaoPlanos } from '../../components/InternetKit';
import { IniciarAuditoria } from '../../components/AuditoriaVoz';
import { useEquipe, carregarEquipe, comoEmpresa, marcarAtivo, pedirFechar, aprovacoes, decidir, sairDaEmpresa } from '../../serverEquipe';
import Brilho from '../../components/Brilho';

const ETAPA = { novo: 'Novo', conversa: 'Conversando', proposta: 'Proposta', negociacao: 'Negociação', fechado: 'Fechado', perdido: 'Perdido' };

export default function TrabalhoEmpresaScreen({ explore }) {
  const { state, dispatch } = useStore();
  const eq = useEquipe();
  const [empId, setEmpId] = useState(null);
  const emp = eq.empresas.find((e) => e.companyId === empId) || eq.empresas[0] || null;
  useEffect(() => {
    if (explore && explore.empresa) setEmpId(explore.empresa);
  }, [explore]);
  useEffect(() => {
    carregarEquipe();
  }, []);
  // Ativo agora: enquanto esta tela está aberta, a IA pode mandar clientes novos para mim.
  useEffect(() => {
    if (!emp || !isVerified(state)) return undefined;
    marcarAtivo(emp.companyId, true);
    const t = setInterval(() => marcarAtivo(emp.companyId, true), 120000);
    return () => clearInterval(t);
  }, [emp && emp.companyId]);

  if (!eq.carregado) return <Screen><ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} /></Screen>;
  if (!emp) {
    return (
      <Screen>
        <Text style={st.titulo}>Trabalho na empresa</Text>
        <Text style={st.meta}>Quando uma empresa te convidar para trabalhar pelo Realyz (vendas, atendimento…), o convite aparece aqui e o painel dela abre nesta aba.</Text>
      </Screen>
    );
  }
  if (!isVerified(state)) {
    return (
      <Screen>
        <Text style={st.titulo}>{emp.setor} · {emp.company}</Text>
        <View style={st.aviso}>
          <Ionicons name="finger-print" size={22} color={colors.primary} />
          <Text style={[st.meta, { flex: 1, marginLeft: 10 }]}>Para trabalhar por uma empresa no Realyz, a sua biometria (rosto e documento) precisa estar aprovada. É obrigatória para todo funcionário.</Text>
        </View>
        <TouchableOpacity style={st.btn} onPress={() => dispatch({ type: 'BIO_GATE' })}><Brilho radius={999} />
          <Text style={st.btnT}>Fazer a biometria</Text>
        </TouchableOpacity>
      </Screen>
    );
  }
  return <Painel key={emp.companyId} emp={emp} outras={eq.empresas.filter((e) => e.companyId !== emp.companyId)} trocar={setEmpId} />;
}

function Painel({ emp, outras, trocar }) {
  const call = comoEmpresa(emp.companyId);
  const { state } = useStore();
  const meuId = state.user && state.user.serverId;
  // Empresa que vende internet pelo Realyz: aparece a aba "Internet" (pedidos, assumir, agendar, auditoria).
  const [internet, setInternet] = useState(false);
  const [auditoria, setAuditoria] = useState(false);
  useEffect(() => { call('GET', '/internet/vendedor').then((v) => (setInternet(!!(v && v.planos)), setAuditoria(!!(v && v.auditoria)))).catch(() => setInternet(false)); }, []);
  const [seg, setSeg] = useState('clientes');
  const [convs, setConvs] = useState(null);
  const [leads, setLeads] = useState([]);
  const [aberta, setAberta] = useState(null); // conversa aberta (cliente)
  const [erro, setErro] = useState(null);
  const podeAprovar = !!emp.perms.aprovar;
  const carregar = () =>
    Promise.all([call('GET', '/conversations'), call('GET', '/crm/leads').catch(() => [])])
      .then(([c, l]) => (setConvs(c || []), setLeads(l || []), setErro(null)))
      .catch((e) => setErro(e.message || 'Não deu para carregar agora.'));
  useEffect(() => {
    carregar();
    const off = connectEvents((e) => /^equipe-(cliente|venda|decisao)$/.test(e.type) && e.data && e.data.companyId === emp.companyId && carregar());
    return off;
  }, []);
  const sair = () =>
    Alert.alert('Sair da empresa', `Você deixa de atender pela ${emp.company}. A sua conta pessoal continua igual.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: () => sairDaEmpresa(emp.companyId).catch((e) => Alert.alert('Não deu certo', e.message)) },
    ]);

  if (aberta) return <Conversa emp={emp} call={call} internet={internet} auditoria={auditoria} cliente={aberta} lead={leads.find((l) => l.clientId === aberta.id)} onVoltar={() => (setAberta(null), carregar())} />;
  return (
    <Screen>
      <View style={st.topo}>
        <View style={{ flex: 1 }}>
          <Text style={st.tag}>TRABALHANDO PELA EMPRESA</Text>
          <Text style={st.titulo} numberOfLines={1}>{emp.setor} · {emp.company}</Text>
          <Text style={st.meta}>Ativo agora: clientes novos podem cair para você. {emp.fechar === 'direto' ? 'Você fecha negócio direto.' : 'Fechamentos passam pela aprovação da empresa.'}</Text>
        </View>
      </View>
      {outras.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
          {outras.map((o) => (
            <TouchableOpacity key={o.companyId} onPress={() => trocar(o.companyId)} style={st.chip}>
              <Text style={st.chipT}>Trocar para {o.company}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      ) : null}
      <View style={{ flexDirection: 'row', marginBottom: 10 }}>
        {[['clientes', 'Clientes'], ...(internet ? [['internet', 'Internet']] : []), ...(podeAprovar ? [['aprovar', 'Aprovações']] : [])].map(([k, l]) => (
          <TouchableOpacity key={k} onPress={() => setSeg(k)} style={[st.chip, seg === k && st.chipOn]}>
            <Text style={[st.chipT, seg === k && { color: '#fff' }]}>{l}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {seg === 'internet' ? (
        <PedidosInternet call={call} meuId={meuId} companyId={emp.companyId} />
      ) : seg === 'aprovar' ? (
        <Aprovacoes emp={emp} />
      ) : convs === null ? (
        erro ? <Text style={st.meta}>{erro}</Text> : <ActivityIndicator color={colors.primary} />
      ) : (
        <>
          {!convs.length ? <Text style={st.meta}>Nenhuma conversa de cliente ainda. Quando um cliente chamar a {emp.company}, aparece aqui e você recebe a notificação.</Text> : null}
          {convs.map((c) => {
            const lead = leads.find((l) => l.clientId === c.with.id);
            return (
              <TouchableOpacity key={c.with.id} style={st.conv} onPress={() => setAberta(c.with)} accessibilityLabel={`Conversa com ${c.with.name}`}>
                <Photo uri={c.with.photo} style={st.foto} fallback="🙂" />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={st.nome} numberOfLines={1}>{c.with.name}{lead ? `  · ${ETAPA[lead.stage] || lead.stage}` : ''}</Text>
                  <Text style={st.meta} numberOfLines={1}>{c.last.from === c.with.id ? '' : 'Loja: '}{c.last.text}</Text>
                </View>
                {c.unread ? <View style={st.badge}><Text style={st.badgeT}>{c.unread}</Text></View> : null}
              </TouchableOpacity>
            );
          })}
        </>
      )}
      <TouchableOpacity onPress={sair} style={{ marginTop: 18, alignSelf: 'center' }}>
        <Text style={{ color: colors.muted, fontSize: 12 }}>Sair da {emp.company}</Text>
      </TouchableOpacity>
    </Screen>
  );
}

function Conversa({ emp, call, cliente, lead, onVoltar, internet, auditoria }) {
  const [msgs, setMsgs] = useState(null);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const scroll = useRef(null);
  const carregar = () => call('GET', `/messages/${cliente.id}`).then((m) => setMsgs(m || [])).catch(() => setMsgs([]));
  useEffect(() => {
    carregar();
    const off = connectEvents((e) => e.type === 'equipe-cliente' && e.data && e.data.from === cliente.id && carregar());
    return off;
  }, []);
  const enviar = () => {
    const t = texto.trim();
    if (!t) return;
    setEnviando(true);
    call('POST', '/messages', { toId: cliente.id, text: t })
      .then(() => (setTexto(''), carregar()))
      .catch((e) => Alert.alert('Não enviou', e.message))
      .finally(() => setEnviando(false));
  };
  const fechar = () => {
    if (!lead) return Alert.alert('Fechar negócio', 'Esse cliente ainda não virou atendimento. Converse com ele primeiro.');
    if (!emp.perms.fechar) return Alert.alert('Fechar negócio', 'A empresa não liberou fechar negócio para o seu setor. Passe para o responsável.');
    Alert.alert(
      'Fechar negócio',
      emp.fechar === 'direto' ? `Fechar o negócio com ${cliente.name}${lead.value ? ` (${brl(lead.value)})` : ''}?` : `Mandar para a aprovação da ${emp.company}? Quando aprovarem, você recebe o aviso.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: emp.fechar === 'direto' ? 'Fechar' : 'Mandar para aprovação',
          onPress: () =>
            pedirFechar(emp.companyId, { leadId: lead.id, cliente: cliente.name, value: lead.value || 0 })
              .then((r) => Alert.alert(r.aguardando ? 'Enviado para aprovação ✅' : 'Negócio fechado ✅', r.aguardando ? 'Assim que derem o ok, você recebe a notificação.' : 'O cliente confirma a compra no app.'))
              .catch((e) => Alert.alert('Não deu certo', e.message)),
        },
      ]
    );
  };
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={st.chatTopo}>
        <TouchableOpacity onPress={onVoltar} style={{ padding: 6 }} accessibilityLabel="Voltar">
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 6 }}>
          <Text style={st.nome} numberOfLines={1}>{cliente.name}</Text>
          <Text style={st.meta} numberOfLines={1}>Você responde como {emp.company}</Text>
        </View>
        <TouchableOpacity onPress={fechar} style={[st.btn, { marginTop: 0, paddingHorizontal: 12, paddingVertical: 8 }]} accessibilityLabel="Fechar negócio"><Brilho radius={999} />
          <Text style={[st.btnT, { fontSize: 12 }]}>Fechar negócio</Text>
        </TouchableOpacity>
      </View>
      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ padding: 12 }} onContentSizeChange={() => scroll.current && scroll.current.scrollToEnd({ animated: false })}>
        {msgs === null ? <ActivityIndicator color={colors.primary} /> : null}
        {(msgs || []).map((m) => {
          const meu = m.from !== cliente.id;
          return (
            <View key={m.id} style={[st.bolha, meu ? st.bolhaEu : st.bolhaEle]}>
              {meu && m.ia ? <Text style={st.ia}>Atendente IA</Text> : null}
              <Text style={{ color: meu ? '#fff' : colors.text }}>{m.text || '📎'}</Text>
              {m.cartao ? <CartaoPlanos cartao={m.cartao} mine /> : null}
            </View>
          );
        })}
      </ScrollView>
      {internet ? (
        <View style={{ flexDirection: 'row', paddingHorizontal: 10, paddingTop: 6 }}>
          {emp.perms.catalogo !== false ? <View style={{ flex: 1, marginRight: 6 }}><EnviarPlanos call={call} toId={cliente.id} onSent={carregar} /></View> : null}
          {auditoria ? <View style={{ flex: 1, marginTop: 8 }}><IniciarAuditoria call={call} clienteId={cliente.id} onFim={carregar} /></View> : null}
        </View>
      ) : null}
      <View style={st.envio}>
        <TextInput value={texto} onChangeText={setTexto} placeholder={`Responder como ${emp.company}`} placeholderTextColor={colors.muted} style={st.campo} multiline />
        <TouchableOpacity onPress={enviar} disabled={enviando} style={st.enviar} accessibilityLabel="Enviar">
          {enviando ? <ActivityIndicator color="#fff" size="small" /> : <Ionicons name="send" size={18} color="#fff" />}
        </TouchableOpacity>
      </View>
    </View>
  );
}

function Aprovacoes({ emp }) {
  const [lista, setLista] = useState(null);
  const carregar = () => aprovacoes(emp.companyId).then(setLista).catch(() => setLista([]));
  useEffect(() => {
    carregar();
  }, []);
  const recusar = (a) =>
    Alert.prompt
      ? Alert.prompt('Motivo', 'Por que não aprovar?', (m) => m && decidir(a.id, false, m).then(carregar).catch((e) => Alert.alert('Erro', e.message)))
      : decidir(a.id, false, 'Não aprovado pela empresa').then(carregar).catch((e) => Alert.alert('Erro', e.message));
  if (!lista) return <ActivityIndicator color={colors.primary} />;
  if (!lista.length) return <Text style={st.meta}>Nenhum fechamento esperando o seu ok.</Text>;
  return lista.map((a) => (
    <View key={a.id} style={st.conv}>
      <View style={{ flex: 1 }}>
        <Text style={st.nome}>{a.cliente || 'Cliente'}{a.dados.value ? ` · ${brl(a.dados.value)}` : ''}</Text>
        <Text style={st.meta}>Vendedor: {a.vendedor} · {a.status === 'aguardando' ? 'esperando' : a.status}{a.motivo ? ` · ${a.motivo}` : ''}</Text>
      </View>
      {a.status === 'aguardando' ? (
        <>
          <TouchableOpacity onPress={() => decidir(a.id, true).then(carregar).catch((e) => Alert.alert('Erro', e.message))} style={[st.mini, { backgroundColor: colors.success }]}>
            <Ionicons name="checkmark" size={16} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => recusar(a)} style={[st.mini, { backgroundColor: colors.danger }]}>
            <Ionicons name="close" size={16} color="#fff" />
          </TouchableOpacity>
        </>
      ) : null}
    </View>
  ));
}

const st = StyleSheet.create({
  topo: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#13203F', borderRadius: 16, padding: 14, marginBottom: 10 },
  tag: { color: colors.gold, fontWeight: '800', fontSize: 10.5, letterSpacing: 0.6 },
  titulo: { color: colors.text, fontWeight: '800', fontSize: 18 },
  meta: { color: colors.muted, fontSize: 12.5, marginTop: 2 },
  aviso: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 14, padding: 12, marginTop: 10, borderWidth: 1, borderColor: colors.border },
  btn: { backgroundColor: colors.primary, borderRadius: 999, paddingVertical: 12, alignItems: 'center', marginTop: 12 },
  btnT: { color: colors.onPrimary, fontWeight: '800' },
  chip: { borderRadius: 999, borderWidth: 1, borderColor: colors.primary, paddingHorizontal: 12, paddingVertical: 7, marginRight: 6 },
  chipOn: { backgroundColor: colors.primary },
  chipT: { color: colors.text, fontWeight: '700', fontSize: 12.5 },
  conv: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 14, padding: 10, marginBottom: 8, borderWidth: 1, borderColor: colors.border },
  foto: { width: 44, height: 44, borderRadius: 22 },
  nome: { color: colors.text, fontWeight: '800' },
  badge: { minWidth: 22, height: 22, borderRadius: 11, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  badgeT: { color: colors.onPrimary, fontWeight: '800', fontSize: 11 },
  chatTopo: { flexDirection: 'row', alignItems: 'center', padding: 10, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.card },
  bolha: { maxWidth: '80%', borderRadius: 14, padding: 10, marginBottom: 6 },
  bolhaEu: { alignSelf: 'flex-end', backgroundColor: colors.primary },
  bolhaEle: { alignSelf: 'flex-start', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  ia: { color: 'rgba(255,255,255,0.75)', fontSize: 10, fontWeight: '800', marginBottom: 2 },
  envio: { flexDirection: 'row', alignItems: 'flex-end', padding: 8, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.card },
  campo: { flex: 1, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8, color: colors.text, maxHeight: 110 },
  enviar: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  mini: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', marginLeft: 6 },
});
