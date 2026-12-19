// Notícias de negócios na aba Negócios: uma faixa de UMA linha logo abaixo da busca, para não
// empurrar os anúncios para baixo. A manchete troca sozinha; tocar abre a lista completa.
// O tema (Startups e MEI, Economia, Inovação, Região) é escolhido num menu que abre — nada rola de lado.
import React, { useEffect, useMemo, useState } from 'react';
import { View, TouchableOpacity, ScrollView, Image, Modal, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../responsive';
import { NEWS } from '../newsData';
import { useLiveNews } from '../liveNews';
import { Article } from '../screens/cliente/home/NewsTab';
import { colors } from '../theme';

// Cada tema só aceita notícia que fale do assunto (o feed geral traz guerra, clima, política...).
const DE_NEGOCIO = /empres|invest|startup|inova|neg[oó]ci|com[eé]rcio|ind[uú]stri|obra|empreg|vaga|f[aá]brica|inaugur|expans|mercado|agroneg|cooperativ|exporta|tecnolog|\bmei\b|empreend/i;
const DE_STARTUP_MEI = /startup|\bmei\b|microempreend|empreend|pequen[ao]s? (e m[eé]dias )?empresa|\bpme|sebrae|franquia|neg[oó]cio|empres[aá]ri|investimento|aporte|rodada|varejo|faturamento|simples nacional|cnpj/i;
const DE_ECONOMIA = /econom|juros|selic|infla[cç]|ipca|d[oó]lar|c[aâ]mbio|\bpib\b|mercado|bolsa|ibovespa|imposto|tribut|reforma|banco|cr[eé]dito|emprego|desemprego|sal[aá]rio|pre[cç]o|combust|exporta|importa|agroneg|safra|receita federal/i;
const DE_INOVACAO = /inova|tecnolog|intelig[eê]ncia artificial|\bia\b|startup|digital|rob[oô]|software|aplicativo|\bapp\b|automa|energia solar|ve[ií]culo el[eé]tric|pix|fintech|5g/i;
// Mesmo que bata uma palavra acima, isso não é notícia de negócio.
const FORA = /ataque|militar|guerra|drone|morre|mata|mort[oe]s?\b|tempestade|chuva|temporal|ciclone|alerta.*inmet|inmet|gaza|israel|futebol|novela|como (mostrar|ativar|desativar|usar)/i;

const ABAS = [
  { key: 'negocios', label: 'Startups e MEI', icon: 'rocket-outline', filtro: (n, t) => (n.cat === 'negocios' || n.cat === 'economia') && DE_STARTUP_MEI.test(t) },
  { key: 'economia', label: 'Economia', icon: 'trending-up-outline', filtro: (n, t) => (n.cat === 'economia' || n.cat === 'negocios') && DE_ECONOMIA.test(t) },
  { key: 'tecnologia', label: 'Inovação', icon: 'bulb-outline', filtro: (n, t) => (n.cat === 'tecnologia' || n.cat === 'negocios') && DE_INOVACAO.test(t) },
  { key: 'regiao', label: 'Região', icon: 'location-outline', filtro: (n, t) => n.cat === 'cidade' && DE_NEGOCIO.test(t) },
];

const filtrar = (a) => NEWS.filter((n) => {
  const t = `${n.title} ${n.summary || ''}`;
  return !FORA.test(t) && a.filtro(n, t);
});

// abrirStartups: número que muda quando o botão Startups da aba Negócios é tocado (abre a lista de Startups e MEI).
export default function NoticiasNegocios({ abrirStartups } = {}) {
  useLiveNews();
  const [aba, setAba] = useState('negocios');
  const [menu, setMenu] = useState(false);
  const [lista, setLista] = useState(false);
  useEffect(() => {
    if (!abrirStartups) return;
    setAba('negocios');
    setLista(true);
  }, [abrirStartups]);
  const [aberta, setAberta] = useState(null);
  const [i, setI] = useState(0);
  const a = ABAS.find((x) => x.key === aba);
  const itens = useMemo(() => filtrar(a).slice(0, 12), [aba, NEWS.length]);

  // A manchete da faixa troca sozinha a cada 6 segundos.
  useEffect(() => {
    setI(0);
    if (itens.length < 2) return undefined;
    const t = setInterval(() => setI((x) => (x + 1) % Math.min(itens.length, 5)), 6000);
    return () => clearInterval(t);
  }, [itens]);

  const atual = itens[i] || itens[0];
  const escolher = (k) => { setAba(k); setMenu(false); };

  return (
    <View style={{ marginBottom: 12 }}>
      <View style={st.faixa}>
        <TouchableOpacity style={st.tema} onPress={() => setMenu((m) => !m)} activeOpacity={0.85} accessibilityLabel={`Tema das notícias: ${a.label}`}>
          <Text numberOfLines={1} style={st.temaT}>{a.label}</Text>
          <Ionicons name={menu ? 'chevron-up' : 'chevron-down'} size={13} color={colors.primaryDark} />
        </TouchableOpacity>
        <TouchableOpacity style={st.manchete} onPress={() => setLista(true)} activeOpacity={0.85} accessibilityLabel="Ver todas as notícias de negócios">
          <Text numberOfLines={1} style={st.mancheteT}>{atual ? atual.title : 'Carregando as notícias…'}</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.primaryDark} />
        </TouchableOpacity>
      </View>

      {menu ? (
        <View style={st.menu}>
          {ABAS.map((x) => (
            <TouchableOpacity key={x.key} style={[st.menuItem, aba === x.key && st.menuOn]} onPress={() => escolher(x.key)} activeOpacity={0.85}>
              <Ionicons name={x.icon} size={16} color={aba === x.key ? colors.primaryDark : colors.menu} />
              <Text style={[st.menuT, aba === x.key && { color: colors.primaryDark, fontWeight: '800' }]}>{x.label}</Text>
              {aba === x.key ? <Ionicons name="checkmark" size={16} color={colors.primaryDark} style={{ marginLeft: 'auto' }} /> : null}
            </TouchableOpacity>
          ))}
        </View>
      ) : null}

      <Modal visible={lista} animationType="slide" onRequestClose={() => setLista(false)}>
        <View style={st.tela}>
          <View style={st.topo}>
            <TouchableOpacity onPress={() => setLista(false)} accessibilityLabel="Voltar" style={{ padding: 4 }}>
              <Ionicons name="arrow-back" size={22} color={colors.text} />
            </TouchableOpacity>
            <Text style={st.h}>Notícias de negócios</Text>
          </View>
          <View style={st.temas}>
            {ABAS.map((x) => (
              <TouchableOpacity key={x.key} onPress={() => setAba(x.key)} style={[st.chip, aba === x.key && st.chipOn]} activeOpacity={0.85}>
                <Ionicons name={x.icon} size={14} color={aba === x.key ? colors.primaryDark : colors.menu} />
                <Text numberOfLines={1} style={[st.chipT, aba === x.key && { color: colors.primaryDark, fontWeight: '800' }]}>{x.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 30 }}>
            {!itens.length ? <Text style={st.vazio}>Nenhuma notícia deste tema agora. Tente outro tema.</Text> : null}
            {itens.map((n) => (
              <TouchableOpacity key={n.id} style={st.item} onPress={() => setAberta(n)} activeOpacity={0.85}>
                {n.photo ? <Image source={{ uri: n.photo }} style={st.foto} /> : <View style={[st.foto, st.semFoto]}><Ionicons name={a.icon} size={20} color={colors.primaryDark} /></View>}
                <View style={{ flex: 1 }}>
                  <Text style={st.titulo} numberOfLines={3}>{n.title}</Text>
                  <Text style={st.fonte} numberOfLines={1}>{n.source} · {n.time}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
        <Article n={aberta} onClose={() => setAberta(null)} />
      </Modal>
    </View>
  );
}

const st = StyleSheet.create({
  faixa: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.primary, paddingVertical: 7, paddingHorizontal: 8 },
  tema: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: colors.primaryLight, borderRadius: 9, paddingHorizontal: 8, paddingVertical: 4, maxWidth: '42%' },
  temaT: { color: colors.primaryDark, fontWeight: '800', fontSize: 12 },
  manchete: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4 },
  mancheteT: { flex: 1, color: colors.text, fontWeight: '600', fontSize: 13 },
  menu: { backgroundColor: colors.card, borderRadius: 12, borderWidth: 1, borderColor: colors.border, marginTop: 6, paddingVertical: 4 },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, paddingHorizontal: 12 },
  menuOn: { backgroundColor: colors.primaryLight },
  menuT: { color: colors.text, fontSize: 14, fontWeight: '600' },
  tela: { flex: 1, backgroundColor: colors.bg, paddingTop: 12 },
  topo: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, marginBottom: 10 },
  h: { color: colors.text, fontWeight: '800', fontSize: 17, flex: 1 },
  temas: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 14, marginBottom: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 11, paddingVertical: 7, borderRadius: 99, backgroundColor: colors.card },
  chipOn: { backgroundColor: colors.primaryLight },
  chipT: { color: colors.menu, fontSize: 13, fontWeight: '600' },
  item: { flexDirection: 'row', gap: 10, paddingVertical: 9, borderTopWidth: 1, borderTopColor: colors.border },
  foto: { width: 74, height: 56, borderRadius: 10, backgroundColor: colors.cardAlt },
  semFoto: { alignItems: 'center', justifyContent: 'center' },
  titulo: { color: colors.text, fontWeight: '700', fontSize: 13.5, lineHeight: 18 },
  fonte: { color: colors.muted, fontSize: 11.5, marginTop: 3 },
  vazio: { color: colors.muted, fontSize: 13, paddingVertical: 12 },
});
