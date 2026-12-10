// Listas das conversas (Favoritos, Família, Trabalho, Clientes... e as que a pessoa criar).
// - ClassifyModal: "Escolher lista", como no WhatsApp Business (Suas listas + Sugestões de venda).
// - FiltrosListas: faixa de filtros em cima das conversas.
// - TagLine: as classificações do contato, pequenininhas e coloridas, embaixo do nome.
// - listasDe / buscaPorLista: para a busca achar os contatos pela classificação ("família").
import React, { useState } from 'react';
import { View, TouchableOpacity, StyleSheet, Modal, Alert, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text, TextInput } from '../responsive';
import { useStore } from '../store';
import { colors } from '../theme';
import { moderateText } from '../moderation';

export const LISTAS_PADRAO = [
  { id: 'familia', name: 'Família', color: '#E5484D' },
  { id: 'trabalho', name: 'Trabalho', color: '#2F6FED' },
  { id: 'clientes', name: 'Clientes', color: '#1E9E63' },
];
// Favoritos: lista fixa (coração), sempre a primeira, como no WhatsApp Business.
export const FAVORITOS = { id: 'favoritos', name: 'Favoritos', color: '#E5484D', icon: 'heart', fixa: true };
// Sugestões de listas para quem vende (funil do pedido). Ficam em "Sugestões" até a pessoa usar:
// marcou uma conversa nela, ela vira lista sua.
export const SUGESTOES = [
  { id: 's-novo-cliente', name: 'Novo cliente', color: '#2F6FED' },
  { id: 's-novo-pedido', name: 'Novo pedido', color: '#F5B731' },
  { id: 's-pag-pendente', name: 'Pagamento pendente', color: '#F2643A' },
  { id: 's-pago', name: 'Pago', color: '#B65BDB' },
  { id: 's-finalizado', name: 'Pedido finalizado', color: '#B5CC4A' },
  { id: 's-importante', name: 'Importante', color: '#F59FBE' },
];
export const CORES = ['#E5484D', '#2F6FED', '#1E9E63', '#A8843A', '#8E44AD', '#E67E22', '#0E9AA7', '#D6336C'];
const MAX = 20;
// Cor de cada lista (as antigas, sem cor, ganham uma pela posição).
export const corDe = (l, i) => l.color || (LISTAS_PADRAO.find((p) => p.id === l.id) || {}).color || CORES[i % CORES.length];
// Todas as listas da pessoa: Favoritos primeiro, depois as dela (as padrão, se nunca mexeu).
export const useListas = () => {
  const { state } = useStore();
  const minhas = (state.chatLists || LISTAS_PADRAO).filter((l) => l.id !== FAVORITOS.id).map((l, i) => ({ ...l, color: corDe(l, i) }));
  return [FAVORITOS, ...minhas];
};
export const listasDe = (state, contactId) => ((state.chatMeta || {})[contactId] || {}).lists || [];
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
// A busca bate com o nome de alguma lista do contato? ("familia" acha quem está em Família)
export const buscaPorLista = (listas, ids, q) => {
  const t = norm(q);
  return !!t && listas.some((l) => ids.includes(l.id) && norm(l.name).startsWith(t));
};

export function TagLine({ contactId, style }) {
  const { state } = useStore();
  const listas = useListas();
  const ids = listasDe(state, contactId);
  const minhas = listas.filter((l) => ids.includes(l.id));
  if (!minhas.length) return null;
  return (
    <View style={[st.tags, style]}>
      {minhas.map((l) =>
        l.icon ? (
          <Ionicons key={l.id} name={l.icon} size={11} color={l.color} style={{ marginRight: 8, marginTop: 1 }} accessibilityLabel={l.name} />
        ) : (
          <Text key={l.id} numberOfLines={1} style={[st.tag, { color: l.color }]}>
            ● {l.name}
          </Text>
        )
      )}
    </View>
  );
}

function Marca({ l, on, onPress }) {
  return (
    <TouchableOpacity onPress={onPress} style={st.linhaW} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${on ? 'Tirar de' : 'Pôr em'} ${l.name}`}>
      <View style={st.marcaIcone}>
        {l.icon ? <Ionicons name={on ? l.icon : l.icon + '-outline'} size={24} color={l.icon ? (on ? l.color : colors.text) : l.color} /> : <View style={[st.bola, { backgroundColor: l.color }]} />}
      </View>
      <Text style={st.nomeW} numberOfLines={1}>{l.name}</Text>
      <Ionicons name={on ? 'checkbox' : 'square-outline'} size={26} color={on ? colors.text : colors.muted} />
    </TouchableOpacity>
  );
}

// Escolher lista (como no WhatsApp Business): "+ Nova lista", "Suas listas" (Favoritos e as da
// pessoa) e "Sugestões" para quem vende. Marca e desmarca na hora; o OK só fecha.
export default function ClassifyModal({ visible, contactId, name, onClose }) {
  const { state, dispatch } = useStore();
  const listas = useListas();
  const ids = listasDe(state, contactId);
  const [nova, setNova] = useState(null); // texto da lista nova (null = fechado)
  const [cor, setCor] = useState(CORES[listas.length % CORES.length]);
  const marcar = (lista) => dispatch({ type: 'CHAT_META', contactId, patch: { lists: lista } });
  const alternar = (id) => contactId && marcar(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
  const nomesUsados = listas.map((l) => norm(l.name));
  const sugestoes = SUGESTOES.filter((s) => !listas.some((l) => l.id === s.id) && !nomesUsados.includes(norm(s.name)));
  // Sugestão marcada: vira lista da pessoa e a conversa já entra nela.
  const usarSugestao = (s) => {
    if (listas.length > MAX) return Alert.alert('Limite', `Dá para ter até ${MAX} listas.`);
    dispatch({ type: 'CHAT_LIST_ADD', list: { id: s.id, name: s.name, color: s.color } });
    if (contactId) marcar([...ids, s.id]);
  };
  const apagar = (l) => {
    if (l.fixa) return;
    Alert.alert('Apagar lista', `Apagar a lista "${l.name}"? As conversas continuam, só saem dela.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Apagar', style: 'destructive', onPress: () => dispatch({ type: 'CHAT_LIST_REMOVE', id: l.id }) },
    ]);
  };
  const criar = () => {
    const n = (nova || '').trim();
    if (n.length < 2) return Alert.alert('Nova lista', 'Escreva o nome (ex.: Fornecedores, Amigos da escola).');
    if (listas.length > MAX) return Alert.alert('Limite', `Dá para ter até ${MAX} listas.`);
    if (nomesUsados.includes(norm(n))) return Alert.alert('Nova lista', 'Já existe uma com esse nome.');
    const m = moderateText(n);
    if (!m.ok) return Alert.alert('Nova lista', m.why);
    const id = 'l' + Date.now();
    dispatch({ type: 'CHAT_LIST_ADD', list: { id, name: n, color: cor } });
    if (contactId) marcar([...ids, id]);
    setNova(null);
  };
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={st.fundoW}>
        <TouchableOpacity activeOpacity={1} onPress={onClose} style={{ flex: 1 }} accessibilityLabel="Fechar" />
        <View style={st.folha}>
          <View style={st.alca} />
          <Text style={st.tituloW}>Escolher lista</Text>
          {name ? <Text style={st.paraQuem} numberOfLines={1}>{String(name)}</Text> : null}
          <ScrollView style={{ flexGrow: 0 }} keyboardShouldPersistTaps="handled">
            {nova === null ? (
              <TouchableOpacity onPress={() => setNova('')} style={st.linhaW} accessibilityLabel="Nova lista">
                <View style={st.marcaIcone}>
                  <Ionicons name="add" size={28} color={colors.success} />
                </View>
                <Text style={[st.nomeW, { color: colors.success }]}>Nova lista</Text>
              </TouchableOpacity>
            ) : (
              <View style={{ paddingVertical: 8 }}>
                <TextInput value={nova} onChangeText={setNova} autoFocus placeholder="Nome da lista (ex.: Fornecedores)" placeholderTextColor={colors.muted} style={st.input} maxLength={24} onSubmitEditing={criar} />
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>
                  {CORES.map((c) => (
                    <TouchableOpacity key={c} onPress={() => setCor(c)} style={[st.cor, { backgroundColor: c }, cor === c && st.corOn]} accessibilityLabel="Escolher cor" />
                  ))}
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 4 }}>
                  <TouchableOpacity onPress={() => setNova(null)} style={{ padding: 10 }}>
                    <Text style={{ color: colors.muted, fontWeight: '700' }}>Cancelar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={criar} style={[st.criar, { backgroundColor: cor }]}>
                    <Text style={{ color: '#fff', fontWeight: '800' }}>Criar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
            <Text style={st.secao}>Suas listas</Text>
            {listas.map((l) => (
              <TouchableOpacity key={l.id} activeOpacity={1} onLongPress={() => apagar(l)} delayLongPress={500}>
                <Marca l={l} on={ids.includes(l.id)} onPress={() => alternar(l.id)} />
              </TouchableOpacity>
            ))}
            {sugestoes.length ? <Text style={st.secao}>Sugestões</Text> : null}
            {sugestoes.map((s) => (
              <Marca key={s.id} l={s} on={false} onPress={() => usarSugestao(s)} />
            ))}
          </ScrollView>
          <Text style={st.rodape}>Toque para pôr ou tirar a conversa da lista. Segure uma lista para apagar.</Text>
          <TouchableOpacity onPress={onClose} style={st.ok} accessibilityLabel="OK">
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>OK</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

// Faixa de filtros em cima das conversas (Todas, Não lidas, Favoritos, Grupos e as listas).
// valor: null = todas, '__naolidas', '__grupos' ou o id da lista.
export function FiltrosListas({ valor, onChange, temGrupos, onEditar }) {
  const listas = useListas();
  const itens = [
    { id: null, name: 'Todas' },
    { id: '__naolidas', name: 'Não lidas' },
    ...listas.filter((l) => l.fixa),
    ...(temGrupos ? [{ id: '__grupos', name: 'Grupos' }] : []),
    ...listas.filter((l) => !l.fixa),
  ];
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }} contentContainerStyle={{ alignItems: 'center' }}>
      {itens.map((l) => {
        const on = valor === l.id;
        return (
          <TouchableOpacity key={l.id || 'todas'} onPress={() => onChange(on && l.id ? null : l.id)} style={[st.chip, on && { backgroundColor: l.color ? l.color + '22' : '#E7F6EC', borderColor: l.color || colors.success }]} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`Ver ${l.name}`}>
            {l.icon ? <Ionicons name={l.icon} size={12} color={l.color} style={{ marginRight: 4 }} /> : l.color ? <View style={[st.bolinha, { backgroundColor: l.color, marginLeft: 0, marginRight: 5 }]} /> : null}
            <Text numberOfLines={1} style={[st.chipTxt, on && { color: colors.text, fontWeight: '800' }]}>{l.name}</Text>
          </TouchableOpacity>
        );
      })}
      {onEditar ? (
        <TouchableOpacity onPress={onEditar} style={[st.chip, { paddingHorizontal: 9 }]} accessibilityLabel="Listas: escolher o que ver e pôr contatos nas listas">
          <Ionicons name="add" size={16} color={colors.muted} />
        </TouchableOpacity>
      ) : null}
    </ScrollView>
  );
}

// Etiquetas (botão 🏷️ ao lado da busca): escolher qual classificação ver (ou todas) e etiquetar um
// contato ou cliente digitando o nome dele.
// pessoas = [{ id, name }] (amigos e conversas); filtro = id da classificação vista (null = todas).
export function EtiquetasModal({ visible, onClose, pessoas = [], filtro, setFiltro, grupos = 0 }) {
  const { state } = useStore();
  const listas = useListas();
  const [nome, setNome] = useState('');
  const [quem, setQuem] = useState(null);
  const t = norm(nome);
  const achados = t ? pessoas.filter((p) => norm(p.name).includes(t)).slice(0, 6) : [];
  const conta = (id) => pessoas.filter((p) => listasDe(state, p.id).includes(id)).length;
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity activeOpacity={1} onPress={onClose} style={st.fundo}>
        <TouchableOpacity activeOpacity={1} style={[st.caixa, { maxHeight: '85%' }]}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={st.title}>Listas</Text>
            <Text style={st.sub}>Escolha o que ver na lista de conversas.</Text>
            {[{ id: null, name: 'Todas as conversas', color: colors.text }, { id: '__grupos', name: 'Grupos', color: colors.primaryDark, grupos: true }, ...listas].map((l) => {
              const on = filtro === l.id;
              return (
                <TouchableOpacity key={l.id || 'todas'} onPress={() => (setFiltro(l.id), onClose())} style={st.linha} accessibilityLabel={`Ver ${l.name}`}>
                  <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={20} color={l.color} />
                  {l.id ? <View style={[st.bolinha, { backgroundColor: l.color }]} /> : null}
                  <Text style={[st.nome, { flex: 1 }]}>{l.name}</Text>
                  {l.id ? <Text style={{ color: colors.muted, fontSize: 12 }}>{l.grupos ? grupos : conta(l.id)}</Text> : null}
                </TouchableOpacity>
              );
            })}
            <Text style={[st.title, { fontSize: 15, marginTop: 16 }]}>Pôr contato ou cliente numa lista</Text>
            <Text style={st.sub}>Digite o nome e toque na pessoa para escolher a etiqueta.</Text>
            <TextInput value={nome} onChangeText={setNome} placeholder="Nome do contato ou cliente" placeholderTextColor={colors.muted} style={st.input} />
            {achados.map((p) => (
              <TouchableOpacity key={p.id} onPress={() => setQuem(p)} style={st.linha} accessibilityLabel={`Etiquetar ${p.name}`}>
                <Ionicons name="pricetag-outline" size={18} color={colors.primary} />
                <View style={{ flex: 1, marginLeft: 8 }}>
                  <Text style={{ color: colors.text, fontWeight: '700' }} numberOfLines={1}>{p.name}</Text>
                  <TagLine contactId={p.id} />
                </View>
              </TouchableOpacity>
            ))}
            {t && !achados.length ? <Text style={[st.sub, { marginTop: 8 }]}>Ninguém com esse nome nas suas conversas e amigos.</Text> : null}
            <TouchableOpacity onPress={onClose} style={st.pronto} accessibilityLabel="Fechar">
              <Text style={{ color: colors.onPrimary, fontWeight: '800' }}>Pronto</Text>
            </TouchableOpacity>
          </ScrollView>
        </TouchableOpacity>
      </TouchableOpacity>
      <ClassifyModal visible={!!quem} contactId={quem && quem.id} name={quem && quem.name} onClose={() => setQuem(null)} />
    </Modal>
  );
}

const st = StyleSheet.create({
  fundoW: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  folha: { backgroundColor: '#fff', borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 20, paddingBottom: 18, maxHeight: '88%', width: '100%', maxWidth: 560, alignSelf: 'center' },
  alca: { width: 42, height: 5, borderRadius: 3, backgroundColor: '#C9C9C9', alignSelf: 'center', marginTop: 10, marginBottom: 14 },
  tituloW: { color: colors.text, fontWeight: '800', fontSize: 22, textAlign: 'center' },
  paraQuem: { color: colors.muted, fontSize: 13, textAlign: 'center', marginTop: 2, marginBottom: 6 },
  secao: { color: colors.muted, fontWeight: '700', fontSize: 14, marginTop: 14, marginBottom: 2 },
  linhaW: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  marcaIcone: { width: 34, alignItems: 'center', marginRight: 14 },
  bola: { width: 18, height: 18, borderRadius: 9 },
  nomeW: { flex: 1, color: colors.text, fontSize: 17 },
  rodape: { color: colors.muted, fontSize: 12.5, marginTop: 10, lineHeight: 17 },
  ok: { backgroundColor: '#151515', borderRadius: 28, alignItems: 'center', paddingVertical: 14, marginTop: 12 },
  chip: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6, marginRight: 6 },
  chipTxt: { color: colors.muted, fontWeight: '700', fontSize: 13 },
  fundo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  caixa: { backgroundColor: colors.card, borderRadius: 18, padding: 18, width: '100%', maxWidth: 380 },
  title: { color: colors.text, fontWeight: '800', fontSize: 17 },
  sub: { color: colors.muted, fontSize: 12.5, marginTop: 3, marginBottom: 8, lineHeight: 17 },
  linha: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.border },
  bolinha: { width: 8, height: 8, borderRadius: 4, marginLeft: 10 },
  nome: { color: colors.text, fontWeight: '700', marginLeft: 8, fontSize: 15 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, color: colors.text, backgroundColor: '#fff' },
  cor: { width: 26, height: 26, borderRadius: 13, marginRight: 8, marginBottom: 6 },
  corOn: { borderWidth: 3, borderColor: '#fff', shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 3, elevation: 3 },
  criar: { borderRadius: 12, paddingHorizontal: 18, paddingVertical: 10 },
  pronto: { backgroundColor: colors.primary, borderRadius: 14, alignItems: 'center', paddingVertical: 12, marginTop: 14 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 1 },
  tag: { fontSize: 11, fontWeight: '800', marginRight: 8 },
});
