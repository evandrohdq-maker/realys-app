// Endereços de entrega do cliente (Casa, Trabalho, Casa da mãe…). Só o dono vê.
// - Perfil › Endereços de entrega: adicionar, editar, apagar e escolher o principal.
// - Tela do produto e carrinho: tocar num endereço salvo já preenche CEP e endereço e calcula o frete.
// O CEP busca rua, bairro e cidade sozinho (ViaCEP, serviço público e gratuito).
import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Modal, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, TextInput } from '../responsive';
import { KeyboardLift } from '../keyboard';
import { useStore } from '../store';
import { colors } from '../theme';
import Brilho from './Brilho';

const soDigitos = (t, n = 8) => String(t || '').replace(/\D/g, '').slice(0, n);
export const cepComHifen = (d) => (d && d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d || '');
const VAZIO = { apelido: '', cep: '', rua: '', numero: '', complemento: '', bairro: '', cidade: '', uf: '', telefone: '' };

export async function enderecoDoCep(d) {
  try {
    const r = await fetch(`https://viacep.com.br/ws/${d}/json/`);
    const j = await r.json();
    return j && !j.erro ? { rua: j.logradouro || '', bairro: j.bairro || '', cidade: j.localidade || '', uf: j.uf || '' } : null;
  } catch (e) {
    return null;
  }
}

// Linha curta para mostrar: "Rua X, 123 · Bairro · Cidade/UF".
export const resumo = (e) => [[e.rua, e.numero].filter(Boolean).join(', '), e.bairro, e.cidade && e.uf ? `${e.cidade}/${e.uf}` : e.cidade].filter(Boolean).join(' · ');
export const enderecoCompleto = (e) =>
  !!(e && e.rua && e.numero && e.bairro && e.cidade && /^[A-Za-z]{2}$/.test(e.uf || '') && soDigitos(e.cep).length === 8 && soDigitos(e.telefone, 11).length >= 10);
export const principal = (state) => {
  const l = state.enderecos || [];
  return l.find((e) => e.padrao) || l[0] || null;
};

// Formulário (novo ou editar).
function FormEndereco({ inicial, onSalvar, onCancelar }) {
  const insets = useSafeAreaInsets();
  const [e, setE] = useState({ ...VAZIO, ...(inicial || {}) });
  const [buscando, setBuscando] = useState(false);
  const set = (k) => (t) => setE((x) => ({ ...x, [k]: t }));
  const onCep = async (t) => {
    const d = soDigitos(t);
    setE((x) => ({ ...x, cep: d }));
    if (d.length === 8) {
      setBuscando(true);
      const r = await enderecoDoCep(d);
      setBuscando(false);
      if (r) setE((x) => ({ ...x, ...r, rua: r.rua || x.rua, bairro: r.bairro || x.bairro }));
    }
  };
  const salvar = () => {
    const tel = soDigitos(e.telefone, 11);
    const faltam = [
      soDigitos(e.cep).length !== 8 && 'CEP',
      !e.rua.trim() && 'rua',
      !e.numero.trim() && 'número',
      !e.bairro.trim() && 'bairro',
      !e.cidade.trim() && 'cidade',
      !/^[A-Za-z]{2}$/.test(e.uf.trim()) && 'UF',
      (tel.length < 10 || tel.length > 11) && 'celular com DDD',
    ].filter(Boolean);
    if (faltam.length) return Alert.alert('Falta preencher', faltam.join(', '));
    onSalvar({ ...e, apelido: e.apelido.trim() || 'Endereço', cep: soDigitos(e.cep), uf: e.uf.trim().toUpperCase(), telefone: tel, rua: e.rua.trim(), numero: e.numero.trim(), complemento: e.complemento.trim(), bairro: e.bairro.trim(), cidade: e.cidade.trim() });
  };
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 + insets.bottom }} keyboardShouldPersistTaps="handled">
      <Text style={st.label}>Nome do endereço</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 }}>
        {['Casa', 'Trabalho', 'Outro'].map((a) => (
          <TouchableOpacity key={a} onPress={() => set('apelido')(a === 'Outro' ? '' : a)} style={[st.chip, e.apelido === a && st.chipOn]}>
            <Text style={[st.chipT, e.apelido === a && { color: colors.onPrimary }]}>{a}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <TextInput style={st.input} value={e.apelido} onChangeText={set('apelido')} placeholder="Ex.: Casa da mãe" placeholderTextColor={colors.muted} maxLength={30} />
      <Text style={st.label}>CEP</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <TextInput style={[st.input, { flex: 1 }]} value={cepComHifen(soDigitos(e.cep))} onChangeText={onCep} placeholder="00000-000" placeholderTextColor={colors.muted} keyboardType="number-pad" maxLength={9} accessibilityLabel="CEP" />
        {buscando ? <ActivityIndicator style={{ marginLeft: 10 }} color={colors.primary} /> : null}
      </View>
      <Text style={st.label}>Rua / avenida</Text>
      <TextInput style={st.input} value={e.rua} onChangeText={set('rua')} placeholder="Rua" placeholderTextColor={colors.muted} maxLength={100} />
      <View style={{ flexDirection: 'row' }}>
        <View style={{ flex: 0.6 }}>
          <Text style={st.label}>Número</Text>
          <TextInput style={st.input} value={e.numero} onChangeText={set('numero')} placeholder="Nº" placeholderTextColor={colors.muted} maxLength={10} />
        </View>
        <View style={{ flex: 1, marginLeft: 8 }}>
          <Text style={st.label}>Complemento</Text>
          <TextInput style={st.input} value={e.complemento} onChangeText={set('complemento')} placeholder="Apto, bloco (opcional)" placeholderTextColor={colors.muted} maxLength={40} />
        </View>
      </View>
      <Text style={st.label}>Bairro</Text>
      <TextInput style={st.input} value={e.bairro} onChangeText={set('bairro')} placeholder="Bairro" placeholderTextColor={colors.muted} maxLength={60} />
      <View style={{ flexDirection: 'row' }}>
        <View style={{ flex: 1 }}>
          <Text style={st.label}>Cidade</Text>
          <TextInput style={st.input} value={e.cidade} onChangeText={set('cidade')} placeholder="Cidade" placeholderTextColor={colors.muted} maxLength={60} />
        </View>
        <View style={{ flex: 0.35, marginLeft: 8 }}>
          <Text style={st.label}>UF</Text>
          <TextInput style={st.input} value={e.uf} onChangeText={(t) => set('uf')(t.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase())} placeholder="RS" placeholderTextColor={colors.muted} maxLength={2} autoCapitalize="characters" />
        </View>
      </View>
      <Text style={st.label}>Celular com DDD (para a transportadora)</Text>
      <TextInput style={st.input} value={e.telefone} onChangeText={(t) => set('telefone')(t.replace(/[^\d() -]/g, '').slice(0, 16))} placeholder="(54) 99999-9999" placeholderTextColor={colors.muted} keyboardType="phone-pad" />
      <View style={{ flexDirection: 'row', marginTop: 18 }}>
        <TouchableOpacity onPress={onCancelar} style={[st.btn, st.btnLine]}><Brilho radius={14} />
          <Text style={[st.btnT, { color: colors.text }]}>Cancelar</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={salvar} style={[st.btn, { marginLeft: 8, flex: 1.4 }]} accessibilityLabel="Salvar endereço"><Brilho radius={14} />
          <Text style={st.btnT}>Salvar endereço</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

// Perfil › Endereços de entrega.
export function MeusEnderecos({ visible, onClose, novoDireto }) {
  const { state, dispatch } = useStore();
  const insets = useSafeAreaInsets();
  const [editando, setEditando] = useState(null); // null | 'novo' | endereço
  const lista = state.enderecos || [];
  const fechar = () => (setEditando(null), onClose());
  // Aberto pelo carrinho sem nenhum endereço: já começa no formulário de endereço novo.
  React.useEffect(() => {
    if (visible && novoDireto && !lista.length) setEditando('novo');
  }, [visible]);
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={() => (editando ? setEditando(null) : fechar())}>
      <KeyboardLift style={{ flex: 1, backgroundColor: colors.bg }}>
        <View style={[st.head, { paddingTop: insets.top + 10 }]}>
          <TouchableOpacity onPress={() => (editando ? setEditando(null) : fechar())} style={st.back} accessibilityLabel="Voltar">
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </TouchableOpacity>
          <Text style={st.title}>{editando === 'novo' ? 'Novo endereço' : editando ? 'Editar endereço' : 'Endereços de entrega'}</Text>
        </View>
        {editando ? (
          <FormEndereco
            inicial={editando === 'novo' ? null : editando}
            onCancelar={() => setEditando(null)}
            onSalvar={(e) => {
              dispatch({ type: 'ENDERECO_SALVAR', endereco: editando === 'novo' ? e : { ...e, id: editando.id } });
              setEditando(null);
              if (novoDireto) onClose(); // veio do carrinho: volta direto para a compra
            }}
          />
        ) : (
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 + insets.bottom }}>
            <Text style={st.sub}>Salve onde você recebe as compras. No produto e no carrinho é só tocar no endereço que o frete já é calculado.</Text>
            {lista.map((e) => (
              <View key={e.id} style={[st.card, e.padrao && st.cardOn]}>
                <Ionicons name={/trabalho/i.test(e.apelido) ? 'briefcase-outline' : /casa/i.test(e.apelido) ? 'home-outline' : 'location-outline'} size={22} color={colors.primaryDark} />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={st.cardT} numberOfLines={1}>{e.apelido}{e.padrao ? <Text style={st.padraoT}>  · principal</Text> : null}</Text>
                  <Text style={st.cardS} numberOfLines={2}>{resumo(e)}</Text>
                  <Text style={st.cardS}>CEP {cepComHifen(e.cep)}{e.complemento ? ` · ${e.complemento}` : ''}</Text>
                  <View style={{ flexDirection: 'row', marginTop: 6 }}>
                    {!e.padrao ? (
                      <TouchableOpacity onPress={() => dispatch({ type: 'ENDERECO_PADRAO', id: e.id })} style={st.mini}>
                        <Text style={st.miniT}>Tornar principal</Text>
                      </TouchableOpacity>
                    ) : null}
                    <TouchableOpacity onPress={() => setEditando(e)} style={st.mini}>
                      <Text style={st.miniT}>Editar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() =>
                        Alert.alert('Apagar endereço?', e.apelido, [
                          { text: 'Cancelar', style: 'cancel' },
                          { text: 'Apagar', style: 'destructive', onPress: () => dispatch({ type: 'ENDERECO_APAGAR', id: e.id }) },
                        ])
                      }
                      style={st.mini}
                    >
                      <Text style={[st.miniT, { color: colors.danger }]}>Apagar</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ))}
            <TouchableOpacity onPress={() => setEditando('novo')} style={st.novo} accessibilityLabel="Adicionar endereço">
              <Ionicons name="add-circle-outline" size={20} color={colors.primaryDark} />
              <Text style={st.novoT}>Adicionar endereço</Text>
            </TouchableOpacity>
          </ScrollView>
        )}
      </KeyboardLift>
    </Modal>
  );
}

// Faixa de endereços salvos (produto e carrinho): toca e usa. "+ Novo" abre o cadastro.
export function EscolherEndereco({ selecionado, onEscolher, style }) {
  const { state } = useStore();
  const [abrir, setAbrir] = useState(false);
  const lista = state.enderecos || [];
  return (
    <View style={style}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {lista.map((e) => {
          const on = selecionado === e.id;
          return (
            <TouchableOpacity key={e.id} onPress={() => onEscolher(e)} style={[st.pill, on && st.pillOn]} accessibilityLabel={`Entregar em ${e.apelido}`} accessibilityState={{ selected: on }}>
              <Ionicons name={/trabalho/i.test(e.apelido) ? 'briefcase-outline' : /casa/i.test(e.apelido) ? 'home-outline' : 'location-outline'} size={14} color={on ? colors.onPrimary : colors.primaryDark} />
              <Text style={[st.pillT, on && { color: colors.onPrimary }]} numberOfLines={1}>{e.apelido}</Text>
            </TouchableOpacity>
          );
        })}
        <TouchableOpacity onPress={() => setAbrir(true)} style={[st.pill, { borderStyle: 'dashed' }]} accessibilityLabel={lista.length ? 'Meus endereços' : 'Adicionar endereço de entrega'}>
          <Ionicons name={lista.length ? 'create-outline' : 'add'} size={14} color={colors.primaryDark} />
          <Text style={st.pillT}>{lista.length ? 'Endereços' : 'Salvar endereço'}</Text>
        </TouchableOpacity>
      </ScrollView>
      <MeusEnderecos visible={abrir} onClose={() => setAbrir(false)} />
    </View>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  back: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  title: { color: colors.text, fontWeight: '800', fontSize: 17, marginLeft: 6 },
  sub: { color: colors.muted, fontSize: 13, marginBottom: 12 },
  label: { color: colors.muted, fontSize: 12, fontWeight: '700', marginTop: 12, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, color: colors.text, backgroundColor: colors.card },
  chip: { borderWidth: 1, borderColor: colors.border, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6, marginRight: 6, marginBottom: 6 },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipT: { color: colors.text, fontWeight: '700', fontSize: 12 },
  btn: { flex: 1, backgroundColor: colors.primary, borderRadius: 14, paddingVertical: 13, alignItems: 'center' },
  btnLine: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.border },
  btnT: { color: colors.onPrimary, fontWeight: '800', fontSize: 14 },
  card: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: 14, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
  cardOn: { borderColor: colors.primary },
  cardT: { color: colors.text, fontWeight: '800', fontSize: 14 },
  padraoT: { color: colors.primaryDark, fontWeight: '700', fontSize: 12 },
  cardS: { color: colors.muted, fontSize: 12, marginTop: 2 },
  mini: { marginRight: 14, paddingVertical: 4 },
  miniT: { color: colors.primaryDark, fontWeight: '700', fontSize: 12 },
  novo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.primary, borderRadius: 14, paddingVertical: 14, marginTop: 4 },
  novoT: { color: colors.primaryDark, fontWeight: '800', marginLeft: 8 },
  pill: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.primary, borderRadius: 16, paddingHorizontal: 10, paddingVertical: 6, marginRight: 6, maxWidth: 160 },
  pillOn: { backgroundColor: colors.primary },
  pillT: { color: colors.primaryDark, fontWeight: '700', fontSize: 12, marginLeft: 4 },
});
