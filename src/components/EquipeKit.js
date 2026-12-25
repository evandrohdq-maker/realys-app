// Peças da equipe da empresa no Realyz (server/src/routes/equipe.js):
//  - ConviteEquipeHost (montado no App): o convite de trabalho chega, a pessoa lê o termo e aceita
//    (biometria obrigatória). Depois mostra onde fica o painel novo (a maleta no topo).
//  - MaletaTrabalho: o botão da maleta no topo, para trocar para o perfil "Setor · Empresa".
//  - EquipeEmpresa: na empresa (RH), convidar funcionários pelo *usuário, escolher setor, permissões e
//    como fecha negócio (direto ou com aprovação), tirar o acesso e ver o registro do que cada um fez.
import React, { useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Modal, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { Text, TextInput } from '../responsive';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { useStore } from '../store';
import { serverOn } from '../api';
import { isVerified } from './BioGate';
import { useEquipe, aceitarConvite, recusarConvite, minhaEquipe, convidar, mudarFuncionario, tirarAcesso, registroEquipe } from '../serverEquipe';
import Brilho from './Brilho';

// ── Funcionário ──
export function ConviteEquipeHost({ navigate }) {
  const { state, dispatch } = useStore();
  const eq = useEquipe();
  const [pronto, setPronto] = useState(null); // empresa que acabou de aceitar: mostra onde fica o painel
  const [fechado, setFechado] = useState({});
  const [enviando, setEnviando] = useState(false);
  if (!serverOn() || !state.user) return null;
  const c = eq.convites.find((x) => !fechado[x.id]);
  const aceitar = () => {
    if (!isVerified(state)) {
      return Alert.alert('Biometria obrigatória', 'Para trabalhar por uma empresa no Realyz, cadastre a sua biometria (rosto e documento). Depois volte aqui e aceite.', [
        { text: 'Depois', style: 'cancel' },
        { text: 'Fazer agora', onPress: () => dispatch({ type: 'BIO_GATE' }) },
      ]);
    }
    setEnviando(true);
    aceitarConvite(c.id)
      .then((v) => setPronto(v))
      .catch((e) => Alert.alert('Não deu certo', e.message))
      .finally(() => setEnviando(false));
  };
  if (pronto) {
    return (
      <Modal visible transparent animationType="fade" onRequestClose={() => setPronto(null)}>
        <View style={st.fundo}>
          <View style={st.caixa}>
            <Ionicons name="briefcase" size={30} color={colors.gold} />
            <Text style={st.titulo}>Seu painel da {pronto.company} está liberado</Text>
            <Text style={st.texto}>
              Para trabalhar, toque na <Text style={{ fontWeight: '800' }}>maleta 💼</Text> no topo da tela, ao lado da sua foto. Ali você atende os clientes da {pronto.company} como {pronto.setor}.
            </Text>
            <Text style={st.texto}>Quando entrar uma venda ou um cliente chamar a loja, você recebe a notificação. A sua conta pessoal (perfil, página, músicas…) continua igual.</Text>
            <TouchableOpacity style={st.btn} onPress={() => (setPronto(null), navigate && navigate({ tab: 'trabalho', empresa: pronto.companyId }))}><Brilho radius={999} />
              <Text style={st.btnT}>Abrir o painel agora</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setPronto(null)} style={{ padding: 10 }}>
              <Text style={{ color: colors.muted, fontWeight: '700' }}>Depois</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  }
  if (!c || !eq.termo) return null;
  return (
    <Modal visible transparent animationType="slide" onRequestClose={() => setFechado({ ...fechado, [c.id]: true })}>
      <View style={st.fundo}>
        <View style={st.caixa}>
          <Ionicons name="briefcase-outline" size={28} color={colors.primary} />
          <Text style={st.titulo}>{c.company} quer você na equipe</Text>
          <Text style={st.texto}>Setor: <Text style={{ fontWeight: '800' }}>{c.setor}</Text> · {c.fechar === 'direto' ? 'fecha negócio direto' : 'fechamentos com aprovação da empresa'}</Text>
          <Text style={[st.texto, { fontWeight: '800', marginTop: 10 }]}>Termo do funcionário</Text>
          <ScrollView style={{ maxHeight: 220, alignSelf: 'stretch' }}>
            {eq.termo.itens.map((t, i) => (
              <Text key={i} style={st.item}>• {t}</Text>
            ))}
          </ScrollView>
          {!isVerified(state) ? <Text style={[st.texto, { color: colors.danger }]}>A biometria é obrigatória para trabalhar por uma empresa.</Text> : null}
          <TouchableOpacity style={st.btn} onPress={aceitar} disabled={enviando} accessibilityLabel="Li e aceito o termo"><Brilho radius={999} />
            {enviando ? <ActivityIndicator color="#1A1200" /> : <Text style={st.btnT}>Li e aceito o termo</Text>}
          </TouchableOpacity>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignSelf: 'stretch' }}>
            <TouchableOpacity onPress={() => setFechado({ ...fechado, [c.id]: true })} style={{ padding: 10 }}>
              <Text style={{ color: colors.muted, fontWeight: '700' }}>Ver depois</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => recusarConvite(c.id).catch(() => {})} style={{ padding: 10 }}>
              <Text style={{ color: colors.danger, fontWeight: '700' }}>Recusar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// Botão da maleta no topo: aparece só para quem trabalha para alguma empresa.
export function MaletaTrabalho({ style, onPress, active }) {
  const eq = useEquipe();
  if (!serverOn() || !eq.empresas.length) return null;
  return (
    <TouchableOpacity onPress={onPress} style={style} accessibilityLabel={`Trabalhar pela ${eq.empresas.map((e) => e.company).join(', ')}`}>
      <Ionicons name={active ? 'briefcase' : 'briefcase-outline'} size={21} color={active ? colors.primary : colors.text} />
    </TouchableOpacity>
  );
}

// ── Empresa ──
const VINCULOS = [['clt', 'CLT'], ['mei', 'Prestador MEI'], ['revenda', 'Revenda autorizada'], ['outro', 'Outro']];
const VINCULO_NOME = Object.fromEntries(VINCULOS);
const PERMS = [
  ['atender', 'Atender clientes'],
  ['catalogo', 'Mandar catálogo'],
  ['fechar', 'Fechar negócio'],
  ['aprovar', 'Dar o último ok (aprovar fechamentos)'],
];
export function EquipeEmpresa() {
  const [lista, setLista] = useState(null);
  const [form, setForm] = useState(null);
  const [reg, setReg] = useState(null);
  const carregar = () => minhaEquipe().then(setLista).catch(() => setLista([]));
  useEffect(() => {
    if (serverOn()) carregar();
  }, []);
  if (!serverOn()) return null;
  const salvar = () => {
    const dados = { username: form.username, setor: form.setor, fechar: form.fechar, perms: form.perms, vinculo: form.vinculo || '', vinculoCnpj: form.vinculoCnpj || '' };
    (form.id ? mudarFuncionario(form.id, dados) : convidar(dados))
      .then(() => (setForm(null), carregar(), !form.id && Alert.alert('Convite enviado ✅', 'A pessoa recebe a notificação, lê o termo e aceita. Precisa ter a biometria aprovada.')))
      .catch((e) => Alert.alert('Não deu certo', e.message));
  };
  const tirar = (f) =>
    Alert.alert('Tirar o acesso', `${f.name} deixa de ver os clientes e as conversas da empresa na hora. A conta pessoal dela continua.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Tirar', style: 'destructive', onPress: () => tirarAcesso(f.id).then(carregar).catch((e) => Alert.alert('Erro', e.message)) },
    ]);
  return (
    <View style={st.bloco}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={[st.titulo, { flex: 1, textAlign: 'left', marginTop: 0 }]}>Equipe no Realyz</Text>
        <TouchableOpacity onPress={() => setForm({ username: '', setor: 'Vendas', fechar: 'aprovacao', vinculo: 'clt', vinculoCnpj: '', perms: { atender: true, catalogo: true, fechar: true } })} style={st.add}>
          <Ionicons name="person-add" size={14} color="#1A1200" />
          <Text style={st.addT}>Convidar</Text>
        </TouchableOpacity>
      </View>
      <Text style={st.texto}>Convide quem você contratou pelo *usuário do Realyz. A pessoa atende os seus clientes pelo painel da empresa, sem pagar plano. Biometria obrigatória.</Text>
      {form ? (
        <View style={st.form}>
          {!form.id ? <TextInput value={form.username} onChangeText={(v) => setForm({ ...form, username: v })} placeholder="*usuário da pessoa" placeholderTextColor={colors.muted} autoCapitalize="none" style={st.campo} /> : <Text style={st.nome}>{form.name}</Text>}
          <TextInput value={form.setor} onChangeText={(v) => setForm({ ...form, setor: v })} placeholder="Setor (ex.: Vendas, Financeiro)" placeholderTextColor={colors.muted} style={st.campo} maxLength={30} />
          <Text style={[st.texto, { marginTop: 8 }]}>Vínculo com a empresa (nunca com o Realyz):</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 }}>
            {VINCULOS.map(([k, l]) => (
              <TouchableOpacity key={k} onPress={() => setForm({ ...form, vinculo: k })} style={[st.chip, form.vinculo === k && st.chipOn, { marginBottom: 6 }]}>
                <Text style={[st.chipT, form.vinculo === k && { color: '#1A1200' }]}>{l}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {form.vinculo === 'mei' || form.vinculo === 'revenda' ? (
            <TextInput value={form.vinculoCnpj || ''} onChangeText={(v) => setForm({ ...form, vinculoCnpj: v })} placeholder={form.vinculo === 'mei' ? 'CNPJ do MEI do vendedor' : 'CNPJ da revenda autorizada'} placeholderTextColor={colors.muted} keyboardType="number-pad" style={st.campo} />
          ) : null}
          {PERMS.map(([k, l]) => (
            <TouchableOpacity key={k} onPress={() => setForm({ ...form, perms: { ...form.perms, [k]: !form.perms[k] } })} style={st.linha}>
              <Ionicons name={form.perms[k] ? 'checkbox' : 'square-outline'} size={20} color={form.perms[k] ? colors.primary : colors.borderStrong} />
              <Text style={st.linhaT}>{l}</Text>
            </TouchableOpacity>
          ))}
          {form.perms.fechar ? (
            <View style={{ flexDirection: 'row', marginTop: 6 }}>
              {[['aprovacao', 'Com aprovação'], ['direto', 'Fecha direto']].map(([k, l]) => (
                <TouchableOpacity key={k} onPress={() => setForm({ ...form, fechar: k })} style={[st.chip, form.fechar === k && st.chipOn]}>
                  <Text style={[st.chipT, form.fechar === k && { color: '#1A1200' }]}>{l}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 8 }}>
            <TouchableOpacity onPress={() => setForm(null)} style={{ padding: 10 }}>
              <Text style={{ color: colors.muted, fontWeight: '700' }}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={salvar} style={st.add}>
              <Text style={st.addT}>{form.id ? 'Salvar' : 'Enviar convite'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}
      {lista === null ? <ActivityIndicator color={colors.primary} /> : null}
      {(lista || []).map((f) => (
        <View key={f.id} style={st.func}>
          <TouchableOpacity style={{ flex: 1 }} onPress={() => setForm({ ...f, perms: { ...f.perms } })}>
            <Text style={st.nome}>{f.name} <Text style={{ color: colors.muted, fontWeight: '600' }}>*{f.username}</Text></Text>
            <Text style={st.texto}>
              {f.setor}{f.vinculo ? ` · ${VINCULO_NOME[f.vinculo] || f.vinculo}` : ''} · {f.status === 'convidado' ? 'convite enviado' : f.status === 'recusado' ? 'recusou' : f.ativo ? '🟢 ativo agora' : 'fora do painel'}
              {f.biometria ? '' : ' · ⚠️ sem biometria'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => tirar(f)} style={{ padding: 6 }} accessibilityLabel={`Tirar o acesso de ${f.name}`}>
            <Ionicons name="person-remove-outline" size={18} color={colors.danger} />
          </TouchableOpacity>
        </View>
      ))}
      {lista && lista.length ? (
        <TouchableOpacity onPress={() => (reg ? setReg(null) : registroEquipe().then(setReg).catch(() => setReg([])))} style={{ marginTop: 6 }}>
          <Text style={{ color: colors.primaryDark, fontWeight: '700', fontSize: 13 }}>{reg ? 'Esconder o registro' : 'Ver o que cada um fez'}</Text>
        </TouchableOpacity>
      ) : null}
      {(reg || []).slice(0, 50).map((l, i) => (
        <Text key={i} style={st.texto}>{new Date(l.at).toLocaleString('pt-BR')} · {l.quem}: {l.acao}</Text>
      ))}
    </View>
  );
}

const st = StyleSheet.create({
  fundo: { flex: 1, backgroundColor: 'rgba(10,10,14,0.55)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  caixa: { width: '100%', maxWidth: 420, backgroundColor: colors.card, borderRadius: 20, padding: 18, alignItems: 'center' },
  titulo: { color: colors.text, fontWeight: '800', fontSize: 17, textAlign: 'center', marginTop: 8 },
  texto: { color: colors.muted, fontSize: 13, marginTop: 6, lineHeight: 18 },
  item: { color: colors.text, fontSize: 13, marginTop: 6, lineHeight: 18 },
  btn: { alignSelf: 'stretch', backgroundColor: colors.primary, borderRadius: 999, paddingVertical: 12, alignItems: 'center', marginTop: 14 },
  btnT: { color: colors.onPrimary, fontWeight: '800' },
  bloco: { backgroundColor: colors.card, borderRadius: 16, padding: 14, marginBottom: 14, borderWidth: 1, borderColor: colors.border },
  add: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  addT: { color: colors.onPrimary, fontWeight: '800', marginLeft: 4 },
  form: { marginTop: 10, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10 },
  campo: { borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, color: colors.text, marginBottom: 8 },
  linha: { flexDirection: 'row', alignItems: 'center', paddingVertical: 5 },
  linhaT: { color: colors.text, marginLeft: 8 },
  chip: { borderRadius: 999, borderWidth: 1, borderColor: colors.primary, paddingHorizontal: 12, paddingVertical: 7, marginRight: 6 },
  chipOn: { backgroundColor: colors.primary },
  chipT: { color: colors.text, fontWeight: '700', fontSize: 12.5 },
  func: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.border, marginTop: 6 },
  nome: { color: colors.text, fontWeight: '800' },
});
