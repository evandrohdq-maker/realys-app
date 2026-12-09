// Cotações na aba Economia (moedas, petróleo e ouro) e na aba Agro (bolsas agrícolas e insumos).
// compact: uma linha só (dólar, euro e petróleo) para os Destaques.
import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../responsive';
import { colors, soft } from '../theme';
import { useCotacoes, carregarCotacoes, num, quandoFoi } from '../cotacoes';
import { Bloco } from './Esqueleto';

function Variacao({ v }) {
  if (v == null) return null;
  const sobe = v >= 0;
  return <Text style={[st.var, { color: sobe ? colors.success : colors.danger }]}>{sobe ? '▲' : '▼'} {num(Math.abs(v), 2)}%</Text>;
}

function Linha({ nome, sub, valor, v }) {
  return (
    <View style={st.linha}>
      <View style={{ flex: 1 }}>
        <Text style={st.nome} numberOfLines={1}>{nome}</Text>
        {sub ? <Text style={st.sub} numberOfLines={1}>{sub}</Text> : null}
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={st.valor}>{valor}</Text>
        <Variacao v={v} />
      </View>
    </View>
  );
}

const GRUPO = { adubo: 'Adubos', combustivel: 'Combustível', defensivo: 'Defensivos', semente: 'Sementes', racao: 'Ração', outros: 'Outros insumos' };

export default function CotacoesCard({ tipo = 'economia', compact, onOpen }) {
  const c = useCotacoes();
  if (c === null) {
    return compact ? null : (
      <View style={st.card}>
        <Bloco w="40%" h={13} />
        <Bloco h={11} style={{ marginTop: 12 }} />
        <Bloco h={11} style={{ marginTop: 8 }} />
        <Bloco w="70%" h={11} style={{ marginTop: 8 }} />
      </View>
    );
  }
  if (!c) return null;
  const usd = (c.moedas || []).find((m) => m.key === 'usd');
  const eur = (c.moedas || []).find((m) => m.key === 'eur');
  const brent = (c.energia || []).find((m) => m.key === 'brent');

  if (compact) {
    if (!usd) return null;
    return (
      <TouchableOpacity style={st.compacto} onPress={onOpen} activeOpacity={0.85} accessibilityLabel="Ver as cotações">
        <Ionicons name="trending-up-outline" size={18} color={colors.primary} />
        <Text style={st.compactoT} numberOfLines={1}>
          <Text style={st.bold}>Dólar</Text> R$ {num(usd.valor)}{eur ? <Text> · <Text style={st.bold}>Euro</Text> R$ {num(eur.valor)}</Text> : null}{brent ? <Text> · <Text style={st.bold}>Brent</Text> US$ {num(brent.valor)}</Text> : null}
        </Text>
        <Ionicons name="chevron-forward" size={14} color={colors.muted} />
      </TouchableOpacity>
    );
  }

  if (tipo === 'agro') {
    const agro = c.agro || [];
    const ins = c.insumos || [];
    if (!agro.length && !ins.length) return null;
    const grupos = [...new Set(ins.map((i) => i.grupo))];
    return (
      <View style={st.card}>
        {agro.length ? (
          <>
            <Text style={st.h}>Bolsas agrícolas</Text>
            {agro.map((x) => <Linha key={x.key} nome={x.label} sub={`R$ por ${x.unidade} · referência internacional`} valor={`R$ ${num(x.valor)}`} v={x.variacao} />)}
            <Text style={st.nota}>Preço da bolsa convertido pelo dólar do dia. Não é o preço pago na sua região.</Text>
          </>
        ) : null}
        {ins.length ? (
          <>
            <Text style={st.h}>Insumos</Text>
            {grupos.map((g) => (
              <View key={g}>
                <Text style={st.grupo}>{GRUPO[g] || 'Insumos'}</Text>
                {ins.filter((i) => i.grupo === g).map((x) => <Linha key={x.key} nome={x.label} sub={`por ${x.unidade} · ${x.fonte} · ${quandoFoi(x.em)}`} valor={`R$ ${num(x.valor)}`} />)}
              </View>
            ))}
            <Text style={st.nota}>Valores informados pelo Realyz, com a fonte e a data de cada um.</Text>
          </>
        ) : null}
      </View>
    );
  }

  return (
    <View style={st.card}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={[st.h, { flex: 1, marginTop: 0 }]}>Moedas</Text>
        <TouchableOpacity onPress={() => carregarCotacoes(true)} style={{ padding: 6 }} accessibilityLabel="Atualizar as cotações">
          <Ionicons name="refresh" size={18} color={colors.muted} />
        </TouchableOpacity>
      </View>
      {(c.moedas || []).map((m) => <Linha key={m.key} nome={m.label} sub={m.key === 'btc' ? 'R$ por 1 bitcoin' : `R$ por 1 ${m.simbolo}`} valor={`R$ ${num(m.valor, m.key === 'btc' ? 0 : m.key === 'ars' ? 4 : 2)}`} v={m.variacao} />)}
      {(c.energia || []).length ? <Text style={st.h}>Petróleo e energia</Text> : null}
      {(c.energia || []).map((x) => <Linha key={x.key} nome={x.label} sub={`por ${x.unidade}${x.emReais ? ` · R$ ${num(x.emReais)}` : ''}`} valor={`US$ ${num(x.valor)}`} v={x.variacao} />)}
      {(c.metais || []).length ? <Text style={st.h}>Metais</Text> : null}
      {(c.metais || []).map((x) => <Linha key={x.key} nome={x.label} sub={`por ${x.unidade}${x.emReais ? ` · R$ ${num(x.emReais)}` : ''}`} valor={`US$ ${num(x.valor)}`} v={x.variacao} />)}
      <Text style={st.nota}>Atualizado {quandoFoi(c.at)}. Fontes: AwesomeAPI e bolsas internacionais. Só para informação, não é recomendação de investimento.</Text>
    </View>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 14, marginBottom: 14, ...soft },
  h: { color: colors.text, fontWeight: '800', fontSize: 15, marginTop: 14, marginBottom: 4 },
  grupo: { color: colors.muted, fontWeight: '700', fontSize: 12, marginTop: 8 },
  linha: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
  nome: { color: colors.text, fontWeight: '700' },
  sub: { color: colors.muted, fontSize: 11.5, marginTop: 1 },
  valor: { color: colors.text, fontWeight: '800' },
  var: { fontSize: 11.5, fontWeight: '700', marginTop: 1 },
  nota: { color: colors.muted, fontSize: 11, marginTop: 10 },
  compacto: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12, marginBottom: 10, ...soft },
  compactoT: { flex: 1, color: colors.muted, marginLeft: 8 },
  bold: { fontWeight: '800', color: colors.text },
});
