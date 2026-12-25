// Catálogo do fornecedor (Bling): a loja procura, vê custo, preço e lucro, e escolhe o que vai para a Loja.
// Servidor: GET /empresa/bling/produtos e POST /empresa/bling/mostrar.
import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Alert, Modal, TouchableOpacity, FlatList, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Text, TextInput } from '../responsive';
import { api } from '../api';
import { colors, brl } from '../theme';
import { SHOP_SECTORS } from '../shopSectorsData';
import { Photo } from './ui';
import Aurora from './Aurora';

const FILTROS = [['todos', 'Todos'], ['loja', 'Na Loja'], ['fora', 'Fora da Loja'], ['prejuizo', 'Sem lucro']];

export default function BlingCatalogo({ visible, onClose, onMudou }) {
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState('');
  const [filtro, setFiltro] = useState('todos');
  const [st, setSt] = useState({ itens: [], total: 0, carregando: true, erro: null });
  const [marcados, setMarcados] = useState({});
  const [salvando, setSalvando] = useState(false);
  const vez = useRef(0);
  const buscar = async (pular = 0) => {
    const n = ++vez.current;
    setSt((s) => ({ ...s, carregando: true, erro: null }));
    try {
      const r = await api('GET', `/empresa/bling/produtos?filtro=${filtro}&pular=${pular}&q=${encodeURIComponent(q.trim())}`);
      if (n === vez.current) setSt((s) => ({ itens: pular ? [...s.itens, ...r.itens.filter((x) => !s.itens.some((y) => y.id === x.id))] : r.itens, total: r.total, carregando: false, erro: null }));
    } catch (e) {
      if (n === vez.current) setSt((s) => ({ ...s, carregando: false, erro: e.message }));
    }
  };
  useEffect(() => {
    if (!visible) return undefined;
    setMarcados({});
    const t = setTimeout(() => buscar(0), q ? 350 : 0);
    return () => clearTimeout(t);
  }, [visible, filtro, q]);
  const ids = Object.keys(marcados).filter((k) => marcados[k]);
  const enviar = async (mostrar) => {
    setSalvando(true);
    try {
      const r = await api('POST', '/empresa/bling/mostrar', { ids, mostrar });
      const mudou = new Set(ids);
      setSt((s) => ({ ...s, itens: s.itens.map((x) => (mudou.has(x.id) ? { ...x, naLoja: mostrar } : x)) }));
      setMarcados({});
      onMudou && onMudou();
      Alert.alert(mostrar ? 'Na Loja ✅' : 'Fora da Loja', `${r.mudou} ${r.mudou === 1 ? 'produto' : 'produtos'} ${mostrar ? 'já aparecem' : 'saíram'}${mostrar ? ' para os clientes' : ' da Loja'}.`);
    } catch (e) {
      Alert.alert('Não deu certo', e.message);
    } finally {
      setSalvando(false);
    }
  };
  // Vender por menos do que custa quase sempre é engano: avisa antes.
  const mostrarMarcados = () => {
    const ruins = st.itens.filter((x) => marcados[x.id] && x.lucro !== null && x.lucro <= 0);
    if (!ruins.length) return enviar(true);
    Alert.alert('Atenção: sem lucro', `${ruins.length} dos escolhidos ${ruins.length === 1 ? 'está' : 'estão'} com o preço igual ou menor que o custo do fornecedor. Aumente a margem antes, ou mostre assim mesmo.`, [
      { text: 'Voltar', style: 'cancel' },
      { text: 'Mostrar assim mesmo', onPress: () => enviar(true) },
    ]);
  };
  const tela = st.itens.filter((x) => !marcados[x.id]);
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
        <Aurora />
        <View style={s.topo}>
          <TouchableOpacity onPress={onClose} style={s.fechar} accessibilityLabel="Fechar"><Ionicons name="chevron-back" size={24} color={colors.text} /></TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={s.titulo}>Escolher produtos</Text>
            <Text style={s.mini}>{st.total} no catálogo do fornecedor</Text>
          </View>
        </View>
        <View style={{ paddingHorizontal: 16 }}>
          <View style={s.busca}>
            <Ionicons name="search" size={19} color={colors.muted} />
            <TextInput value={q} onChangeText={setQ} placeholder="Buscar no catálogo" placeholderTextColor={colors.muted} style={s.input} autoCorrect={false} />
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
            {FILTROS.map(([k, t]) => (
              <TouchableOpacity key={k} onPress={() => setFiltro(k)} style={[s.chip, filtro === k && s.chipOn]} accessibilityState={{ selected: filtro === k }}>
                <Text style={[s.chipT, filtro === k && { color: '#FFFFFF' }]}>{t}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {st.itens.length ? (
            <TouchableOpacity onPress={() => setMarcados(tela.length ? Object.fromEntries(st.itens.map((x) => [x.id, true])) : {})} style={{ minHeight: 40, justifyContent: 'center' }}>
              <Text style={{ color: colors.accent, fontWeight: '800' }}>{tela.length ? `Marcar os ${st.itens.length} da tela` : 'Desmarcar todos'}</Text>
            </TouchableOpacity>
          ) : null}
        </View>
        <FlatList
          data={st.itens}
          keyExtractor={(x) => x.id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 130 + insets.bottom }}
          onEndReachedThreshold={0.4}
          onEndReached={() => !st.carregando && !st.erro && st.itens.length < st.total && buscar(st.itens.length)}
          renderItem={({ item: x }) => (
            <TouchableOpacity activeOpacity={0.85} onPress={() => setMarcados((m) => ({ ...m, [x.id]: !m[x.id] }))} style={[s.item, marcados[x.id] && s.itemOn]} accessibilityRole="checkbox" accessibilityState={{ checked: !!marcados[x.id] }} accessibilityLabel={x.nome}>
              <Ionicons name={marcados[x.id] ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={marcados[x.id] ? colors.accent : colors.borderStrong} />
              <Photo uri={x.foto} style={s.foto} fallback="📦" />
              <View style={{ flex: 1 }}>
                <Text numberOfLines={2} style={s.nome}>{x.nome}</Text>
                <Text numberOfLines={1} style={s.mini}>{(SHOP_SECTORS[x.setor] || { title: 'Vários' }).title} · {x.estoque > 0 ? `${x.estoque} em estoque` : 'sem estoque'}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginTop: 3 }}>
                  <Text style={s.preco}>{brl(x.preco)}</Text>
                  {x.lucro !== null ? <Text style={[s.lucro, x.lucro <= 0 && { color: colors.danger }]}>{x.lucro > 0 ? `sobra ${brl(x.lucro)}` : `sem lucro (custa ${brl(x.custo)})`}</Text> : <Text style={s.mini}>custo não informado</Text>}
                </View>
              </View>
              {x.naLoja ? <View style={s.selo}><Text style={s.seloT}>Na Loja</Text></View> : null}
            </TouchableOpacity>
          )}
          ListFooterComponent={st.carregando ? <ActivityIndicator color={colors.primary} style={{ margin: 18 }} /> : st.erro ? <TouchableOpacity onPress={() => buscar(st.itens.length)}><Text style={s.vazio}>{st.erro} Toque para tentar de novo.</Text></TouchableOpacity> : !st.itens.length ? <Text style={s.vazio}>Nenhum produto aqui.</Text> : null}
        />
        {ids.length ? (
          <View style={[s.barra, { paddingBottom: 14 + insets.bottom }]}>
            <TouchableOpacity disabled={salvando} onPress={() => enviar(false)} style={s.tirar}><Text style={{ color: colors.text, fontWeight: '800' }}>Tirar</Text></TouchableOpacity>
            <TouchableOpacity disabled={salvando} onPress={mostrarMarcados} style={s.por}><Text style={{ color: colors.onPrimary, fontWeight: '800', fontSize: 16 }}>{salvando ? 'Salvando…' : `Mostrar ${ids.length} na Loja`}</Text></TouchableOpacity>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  topo: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 10 },
  fechar: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  titulo: { color: colors.text, fontWeight: '800', fontSize: 22 },
  mini: { color: colors.muted, fontSize: 12.5, marginTop: 1 },
  busca: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 22, paddingHorizontal: 14, minHeight: 48, marginBottom: 10 },
  input: { flex: 1, color: colors.text, fontSize: 15, marginLeft: 8, paddingVertical: 8 },
  chip: { height: 36, paddingHorizontal: 14, borderRadius: 18, justifyContent: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  chipOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipT: { color: colors.text, fontWeight: '700', fontSize: 13 },
  item: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 20, padding: 10, marginBottom: 8, borderWidth: 1.5, borderColor: 'transparent', gap: 10 },
  itemOn: { borderColor: colors.accent },
  foto: { width: 58, height: 58, borderRadius: 14, overflow: 'hidden' },
  nome: { color: colors.text, fontWeight: '700', fontSize: 14 },
  preco: { color: colors.text, fontWeight: '800', fontSize: 15, marginRight: 8 },
  lucro: { color: colors.success, fontWeight: '700', fontSize: 12.5 },
  selo: { backgroundColor: '#DDF6E8', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 },
  seloT: { color: '#0B6B40', fontWeight: '800', fontSize: 11 },
  vazio: { color: colors.muted, textAlign: 'center', padding: 28 },
  barra: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 12, backgroundColor: 'rgba(255,255,255,0.94)' },
  tirar: { height: 54, paddingHorizontal: 22, borderRadius: 27, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.borderStrong },
  por: { flex: 1, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
});
