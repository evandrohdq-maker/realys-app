// Promoções da semana (painel da empresa › Estoque).
// A loja monta a programação uma vez — segunda das carnes, "Terça do Sol" no hortifrúti, quinta do
// happy hour — e ela se repete toda semana sozinha: no dia e no horário o preço da promoção entra na
// vitrine, na busca e no carrinho, os seguidores da loja recebem o aviso e a promoção aparece no setor
// de Promoções do Shop e do Food. Passou o horário, a vitrine volta ao preço normal.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, TouchableOpacity, StyleSheet, Alert, TextInput, ScrollView, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../responsive';
import { colors, brl } from '../theme';
import { Card, Button } from './ui';
import { api, serverOn } from '../api';

const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const DIAS_LONGOS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
// Ideias de nome por dia (a loja escreve o que quiser).
const IDEIAS = [
  ['Domingo em família', 'Domingão do churrasco'],
  ['Segunda das carnes', 'Segunda econômica'],
  ['Terça do Sol', 'Terça da feira'],
  ['Quarta verde', 'Quarta do hortifrúti'],
  ['Quinta do happy hour', 'Quinta da pizza'],
  ['Sexta do churrasco', 'Sextou'],
  ['Sábado da limpeza', 'Sabadão de ofertas'],
];
const SECOES = [['mercearia', 'Mercearia'], ['hortifruti', 'Hortifrúti'], ['acougue', 'Açougue'], ['frios', 'Frios'], ['padaria', 'Padaria'], ['congelados', 'Congelados'], ['limpeza', 'Limpeza'], ['bebidas', 'Bebidas']];
const CLASSES = [['pizzaria', 'Pizzaria'], ['lanches', 'Lanches'], ['japonesa', 'Japonesa'], ['pratos', 'Pratos'], ['doces', 'Doces'], ['bar', 'Bar e drinks'], ['bebidas', 'Bebidas']];
const rotuloAlvo = (a) => {
  if (!a) return '';
  if (a === 'loja') return 'a loja toda';
  const [t, v] = a.split(':');
  const l = (t === 'secao' ? SECOES : CLASSES).find((x) => x[0] === v);
  return l ? l[1] : v;
};
const horaOk = (h) => /^([01]\d|2[0-3]):[0-5]\d$/.test(h);
const preco = (v) => Number(String(v || '').replace(/[^\d,.]/g, '').replace(',', '.'));

export default function PromocoesSemana() {
  const [aberto, setAberto] = useState(false);
  const [dados, setDados] = useState(null);
  const [produtos, setProdutos] = useState([]);
  const [dia, setDia] = useState(null);
  const [editando, setEditando] = useState(null); // null | 'nova' | promoção
  const [erro, setErro] = useState('');

  const carregar = useCallback(async () => {
    try {
      setErro('');
      const [d, me] = await Promise.all([api('GET', '/companies/me/promocoes'), api('GET', '/companies/me')]);
      setDados(d);
      setDia((x) => (x === null ? d.hoje : x));
      const lista = await api('GET', '/products?companyId=' + encodeURIComponent(me.id));
      setProdutos(Array.isArray(lista) ? lista : []);
    } catch (e) {
      setErro(e.message || 'Não deu para carregar as promoções.');
    }
  }, []);
  useEffect(() => {
    if (aberto && !dados) carregar();
  }, [aberto, dados, carregar]);

  const doDia = useMemo(() => (dados ? dados.promocoes.filter((p) => p.dia === dia) : []), [dados, dia]);
  const porDia = (d) => (dados ? dados.promocoes.filter((p) => p.dia === d && p.ativa).length : 0);

  const alternar = async (p) => {
    try {
      await api('PATCH', `/companies/me/promocoes/${p.id}`, { ativa: !p.ativa });
      carregar();
    } catch (e) {
      Alert.alert('Promoção', e.message);
    }
  };
  const excluir = (p) =>
    Alert.alert('Excluir promoção', `Tirar "${p.nome}" das ${DIAS_LONGOS[p.dia].toLowerCase()}s?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => api('DELETE', `/companies/me/promocoes/${p.id}`).then(carregar).catch((e) => Alert.alert('Promoção', e.message)) },
    ]);

  return (
    <Card style={st.card}>
      <TouchableOpacity style={st.topo} onPress={() => setAberto((x) => !x)} accessibilityRole="button" accessibilityLabel="Promoções da semana">
        <Ionicons name="calendar-outline" size={22} color={colors.primaryDark} />
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={st.titulo}>Promoções da semana</Text>
          <Text style={st.sub}>Programe uma vez e ela entra sozinha toda semana na sua vitrine.</Text>
        </View>
        <Ionicons name={aberto ? 'chevron-up' : 'chevron-down'} size={20} color={colors.muted} />
      </TouchableOpacity>

      {!aberto ? null : !serverOn() ? (
        <Text style={st.aviso}>As promoções programadas funcionam com a conta ligada ao servidor do Realyz.</Text>
      ) : erro ? (
        <View>
          <Text style={st.erro}>{erro}</Text>
          <Button small title="Tentar de novo" onPress={carregar} />
        </View>
      ) : !dados ? (
        <ActivityIndicator color={colors.primary} style={{ marginVertical: 16 }} />
      ) : editando ? (
        <Formulario
          base={editando === 'nova' ? null : editando}
          dia={dia}
          produtos={produtos}
          onCancel={() => setEditando(null)}
          onSaved={() => {
            setEditando(null);
            carregar();
          }}
        />
      ) : (
        <View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 8 }}>
            {DIAS.map((d, i) => {
              const on = i === dia;
              const n = porDia(i);
              return (
                <TouchableOpacity key={d} style={[st.dia, on && st.diaOn]} onPress={() => setDia(i)} accessibilityLabel={DIAS_LONGOS[i]}>
                  <Text style={[st.diaT, on && st.diaTOn]}>{d}</Text>
                  <Text style={[st.diaN, on && st.diaTOn]}>{i === dados.hoje ? 'hoje' : n ? `${n} promo` : '—'}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {doDia.length ? (
            doDia.map((p) => (
              <View key={p.id} style={[st.item, !p.ativa && { opacity: 0.55 }]}>
                <Text style={st.itemNome}>{p.nome}</Text>
                <Text style={st.itemInfo}>
                  Toda {DIAS_LONGOS[p.dia].toLowerCase()} · {p.inicio === '00:00' && p.fim === '23:59' ? 'o dia todo' : `das ${p.inicio} às ${p.fim}`}
                </Text>
                {p.descontoPct ? <Text style={st.itemInfo}>{p.descontoPct}% em {rotuloAlvo(p.alvo)}</Text> : null}
                {p.itens.map((it) => (
                  <Text key={it.productId} style={st.itemProd} numberOfLines={1}>
                    {it.nome}: <Text style={st.riscado}>{brl(it.precoNormal)}</Text> por {brl(it.preco)}
                  </Text>
                ))}
                {p.descricao ? <Text style={st.itemDesc}>{p.descricao}</Text> : null}
                <View style={st.acoes}>
                  <TouchableOpacity onPress={() => setEditando(p)}><Text style={st.link}>Editar</Text></TouchableOpacity>
                  <TouchableOpacity onPress={() => alternar(p)}><Text style={st.link}>{p.ativa ? 'Pausar' : 'Ativar'}</Text></TouchableOpacity>
                  <TouchableOpacity onPress={() => excluir(p)}><Text style={[st.link, { color: colors.danger }]}>Excluir</Text></TouchableOpacity>
                </View>
              </View>
            ))
          ) : (
            <Text style={st.vazio}>Nenhuma promoção na {DIAS_LONGOS[dia].toLowerCase()}. Que tal uma "{IDEIAS[dia][0]}"?</Text>
          )}
          <Button title={`+ Promoção de ${DIAS_LONGOS[dia].toLowerCase()}`} onPress={() => setEditando('nova')} style={{ marginTop: 8 }} />
          <Text style={st.rodape}>No dia, quem segue a sua loja recebe o aviso e a promoção aparece em Promoções do Shop e do Food. Passou o horário, os preços voltam ao normal sozinhos.</Text>
        </View>
      )}
    </Card>
  );
}

function Formulario({ base, dia, produtos, onCancel, onSaved }) {
  const [nome, setNome] = useState(base ? base.nome : '');
  const [descricao, setDescricao] = useState(base ? base.descricao : '');
  const [diaTodo, setDiaTodo] = useState(base ? base.inicio === '00:00' && base.fim === '23:59' : true);
  const [inicio, setInicio] = useState(base && base.inicio !== '00:00' ? base.inicio : '08:00');
  const [fim, setFim] = useState(base && base.fim !== '23:59' ? base.fim : '20:00');
  const [pct, setPct] = useState(base && base.descontoPct ? String(base.descontoPct) : '');
  const [alvo, setAlvo] = useState(base ? base.alvo : null);
  const [itens, setItens] = useState(() => Object.fromEntries((base ? base.itens : []).map((i) => [i.productId, String(i.preco).replace('.', ',')])));
  const [repetir, setRepetir] = useState([]);
  const [busca, setBusca] = useState('');
  const [salvando, setSalvando] = useState(false);
  const d = base ? base.dia : dia;
  const food = produtos.some((p) => p.classe);
  const mercado = produtos.some((p) => p.secao);
  const lista = produtos.filter((p) => !busca || p.name.toLowerCase().includes(busca.toLowerCase())).slice(0, 40);
  const normal = (p) => (p.precoNormal != null ? p.precoNormal : p.price);

  const salvar = async () => {
    const its = Object.entries(itens)
      .filter(([, v]) => String(v).trim())
      .map(([productId, v]) => ({ productId, preco: preco(v) }));
    if (nome.trim().length < 3) return Alert.alert('Promoção', 'Dê um nome para a promoção (ex.: Terça do Sol).');
    if (!diaTodo && (!horaOk(inicio) || !horaOk(fim))) return Alert.alert('Promoção', 'Horário no formato HH:MM (ex.: 18:00).');
    const corpo = {
      nome: nome.trim(),
      descricao: descricao.trim(),
      inicio: diaTodo ? '00:00' : inicio,
      fim: diaTodo ? '23:59' : fim,
      descontoPct: pct && alvo ? Number(pct) : null,
      alvo: pct && alvo ? alvo : null,
      itens: its,
    };
    setSalvando(true);
    try {
      if (base) await api('PATCH', `/companies/me/promocoes/${base.id}`, corpo);
      else await api('POST', '/companies/me/promocoes', { ...corpo, dias: [d, ...repetir.filter((x) => x !== d)] });
      onSaved();
    } catch (e) {
      Alert.alert('Promoção não salva', e.message);
    } finally {
      setSalvando(false);
    }
  };

  const Chip = ({ on, label, onPress }) => (
    <TouchableOpacity style={[st.chip, on && st.chipOn]} onPress={onPress}>
      <Text style={[st.chipT, on && st.chipTOn]} numberOfLines={1}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={{ marginTop: 8 }}>
      <Text style={st.form}>{base ? 'Editar promoção' : `Nova promoção · toda ${DIAS_LONGOS[d].toLowerCase()}`}</Text>
      <Text style={st.label}>Nome</Text>
      <TextInput value={nome} onChangeText={setNome} placeholder={IDEIAS[d][0]} placeholderTextColor={colors.muted} style={st.input} maxLength={40} />
      <View style={st.linha}>
        {IDEIAS[d].map((x) => <Chip key={x} label={x} on={nome === x} onPress={() => setNome(x)} />)}
      </View>
      <Text style={st.label}>Descrição (opcional)</Text>
      <TextInput value={descricao} onChangeText={setDescricao} placeholder="Ex.: frutas e verduras com preço de feira" placeholderTextColor={colors.muted} style={st.input} maxLength={200} />

      <Text style={st.label}>Horário</Text>
      <View style={st.linha}>
        <Chip label="O dia todo" on={diaTodo} onPress={() => setDiaTodo(true)} />
        <Chip label="Horário marcado" on={!diaTodo} onPress={() => setDiaTodo(false)} />
      </View>
      {!diaTodo ? (
        <View style={st.linha}>
          <TextInput value={inicio} onChangeText={setInicio} placeholder="18:00" style={[st.input, st.hora]} maxLength={5} keyboardType="numbers-and-punctuation" />
          <Text style={{ color: colors.muted, marginHorizontal: 8 }}>até</Text>
          <TextInput value={fim} onChangeText={setFim} placeholder="21:00" style={[st.input, st.hora]} maxLength={5} keyboardType="numbers-and-punctuation" />
        </View>
      ) : null}

      <Text style={st.label}>Desconto em % (opcional)</Text>
      <View style={st.linha}>
        <TextInput value={pct} onChangeText={(v) => setPct(v.replace(/\D/g, '').slice(0, 2))} placeholder="20" placeholderTextColor={colors.muted} style={[st.input, st.hora]} keyboardType="number-pad" />
        <Text style={{ color: colors.muted, marginLeft: 8 }}>% em:</Text>
      </View>
      <View style={st.linha}>
        <Chip label="Loja toda" on={alvo === 'loja'} onPress={() => setAlvo(alvo === 'loja' ? null : 'loja')} />
        {(mercado || !food ? SECOES : []).map(([k, l]) => <Chip key={k} label={l} on={alvo === 'secao:' + k} onPress={() => setAlvo(alvo === 'secao:' + k ? null : 'secao:' + k)} />)}
        {(food ? CLASSES : []).map(([k, l]) => <Chip key={k} label={l} on={alvo === 'classe:' + k} onPress={() => setAlvo(alvo === 'classe:' + k ? null : 'classe:' + k)} />)}
      </View>

      <Text style={st.label}>Produtos com preço especial (opcional)</Text>
      {produtos.length > 8 ? <TextInput value={busca} onChangeText={setBusca} placeholder="Buscar produto" placeholderTextColor={colors.muted} style={st.input} /> : null}
      {produtos.length ? (
        lista.map((p) => (
          <View key={p.id} style={st.prod}>
            <View style={{ flex: 1 }}>
              <Text style={st.prodNome} numberOfLines={1}>{p.name}</Text>
              <Text style={st.prodPreco}>Normal {brl(normal(p))}</Text>
            </View>
            <TextInput value={itens[p.id] || ''} onChangeText={(v) => setItens((x) => ({ ...x, [p.id]: v.replace(/[^\d,]/g, '') }))} placeholder="R$ promo" placeholderTextColor={colors.muted} style={[st.input, st.precoIn]} keyboardType="decimal-pad" />
          </View>
        ))
      ) : (
        <Text style={st.vazio}>Cadastre produtos no Estoque para dar preço especial a eles.</Text>
      )}

      {!base ? (
        <>
          <Text style={st.label}>Repetir também em</Text>
          <View style={st.linha}>
            {DIAS.map((x, i) => (i === d ? null : <Chip key={x} label={x} on={repetir.includes(i)} onPress={() => setRepetir((r) => (r.includes(i) ? r.filter((y) => y !== i) : [...r, i]))} />))}
          </View>
        </>
      ) : null}

      <View style={[st.linha, { marginTop: 12 }]}>
        <Button small variant="light" title="Cancelar" onPress={onCancel} style={{ flex: 1, marginRight: 8 }} />
        <Button small title={salvando ? 'Salvando…' : 'Salvar promoção'} onPress={salvar} disabled={salvando} style={{ flex: 1 }} />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: colors.card, borderColor: colors.border },
  topo: { flexDirection: 'row', alignItems: 'center' },
  titulo: { color: colors.text, fontWeight: '800', fontSize: 15 },
  sub: { color: colors.muted, fontSize: 12, marginTop: 2 },
  aviso: { color: colors.muted, fontSize: 13, marginTop: 10 },
  erro: { color: colors.danger, fontSize: 13, marginVertical: 10 },
  dia: { alignItems: 'center', paddingVertical: 6, paddingHorizontal: 10, marginRight: 6, borderRadius: 12, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.card, minWidth: 52 },
  diaOn: { borderColor: colors.primaryDark, backgroundColor: colors.primaryLight },
  diaT: { color: colors.text, fontWeight: '800', fontSize: 13 },
  diaN: { color: colors.muted, fontSize: 10, marginTop: 2 },
  diaTOn: { color: colors.primaryDark },
  item: { borderTopWidth: 1, borderTopColor: colors.border, paddingVertical: 10 },
  itemNome: { color: colors.text, fontWeight: '800', fontSize: 15 },
  itemInfo: { color: colors.primaryDark, fontSize: 12, fontWeight: '700', marginTop: 2 },
  itemProd: { color: colors.text, fontSize: 12, marginTop: 2 },
  riscado: { textDecorationLine: 'line-through', color: colors.muted },
  itemDesc: { color: colors.muted, fontSize: 12, marginTop: 4 },
  acoes: { flexDirection: 'row', marginTop: 6 },
  link: { color: colors.primaryDark, fontWeight: '700', fontSize: 13, marginRight: 18, paddingVertical: 4 },
  vazio: { color: colors.muted, fontSize: 13, marginVertical: 10 },
  rodape: { color: colors.muted, fontSize: 11, marginTop: 10 },
  form: { color: colors.text, fontWeight: '800', fontSize: 15, marginBottom: 4 },
  label: { color: colors.text, fontWeight: '700', fontSize: 13, marginTop: 12, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, color: colors.text, backgroundColor: colors.card, fontSize: 14 },
  hora: { width: 80, textAlign: 'center' },
  linha: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginTop: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 99, borderWidth: 1, borderColor: colors.borderStrong, marginRight: 6, marginBottom: 6, backgroundColor: colors.card },
  chipOn: { borderColor: colors.primaryDark, backgroundColor: colors.primaryLight },
  chipT: { color: colors.text, fontSize: 12, fontWeight: '600' },
  chipTOn: { color: colors.primaryDark, fontWeight: '800' },
  prod: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.border },
  prodNome: { color: colors.text, fontWeight: '700', fontSize: 13 },
  prodPreco: { color: colors.muted, fontSize: 11 },
  precoIn: { width: 96, textAlign: 'center', marginLeft: 8 },
});
