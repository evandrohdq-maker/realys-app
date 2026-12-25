// Viagens › Inspire-se: destinos com fotos grandes, aventuras (trilha, bungee jump, rafting...),
// motivos para viajar e dicas. Tocar num cartão abre a página dele, com "Onde ficar" (a busca de
// hospedagem da cidade), "Guias e passeios" e "Compartilhar". Fotos com o crédito do autor.
import React, { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, Modal, Image, Linking, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '../responsive';
import { colors, soft } from '../theme';
import EnviarSheet from './EnviarSheet';
import { DESTINOS, AVENTURAS, MOTIVOS, DICAS, fotosViagens } from '../viagensConteudo';
import { mediaUrl } from '../api';

const OURO = '#F5C542';
const FILTROS = ['Todos', 'Sul', 'Serra', 'Praias', 'Trilhas', 'Cachoeiras', 'Aventura', 'Família'];

// A foto vem sempre do servidor do Realyz. Se falhar (o servidor ainda está baixando), tenta mais
// uma vez depois de 4 s antes de mostrar o ícone.
function Foto({ f, icone, style, children }) {
  const [erro, setErro] = useState(0);
  const uri = f && f.foto ? mediaUrl(f.foto) : null;
  useEffect(() => setErro(0), [uri]);
  useEffect(() => {
    if (erro !== 1) return undefined;
    const t = setTimeout(() => setErro(2), 4000);
    return () => clearTimeout(t);
  }, [erro]);
  const fonte = uri && erro === 2 ? `${uri}${uri.includes('?') ? '&' : '?'}r=1` : uri;
  return (
    <View style={[style, { backgroundColor: colors.cardAlt || '#F5EFE2', overflow: 'hidden' }]}>
      {uri && erro !== 1 && erro !== 3 ? (
        <Image key={fonte} source={{ uri: fonte }} style={StyleSheet.absoluteFill} resizeMode="cover" onError={() => setErro((e) => (e === 0 ? 1 : 3))} />
      ) : (
        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
          <Ionicons name={icone || 'image-outline'} size={40} color={colors.primary} style={{ opacity: 0.55 }} />
        </View>
      )}
      {children}
    </View>
  );
}

const Credito = ({ f, claro }) =>
  f && f.foto ? (
    <TouchableOpacity onPress={() => f.fonte && Linking.openURL(f.fonte).catch(() => {})} accessibilityLabel="Ver a foto e a licença no Wikimedia Commons">
      <Text style={[st.credito, claro && { color: 'rgba(255,255,255,0.8)' }]} numberOfLines={1}>
        Foto: {f.autor} · {f.licenca} · Wikimedia Commons
      </Text>
    </TouchableOpacity>
  ) : null;

// onSecao(nome, y): onde começa cada parte (destinos, aventuras), para a barra de abas de Viagens.
export default function ViagensInspiracao({ onOndeFicar, onPasseios, onSecao }) {
  const [fotos, setFotos] = useState({});
  const [filtro, setFiltro] = useState('Todos');
  const [aberto, setAberto] = useState(null); // { tipo: 'destino' | 'aventura', item }
  const win = useWindowDimensions();
  useEffect(() => {
    let vivo = true;
    fotosViagens().then((r) => vivo && setFotos(r || {}));
    return () => {
      vivo = false;
    };
  }, []);
  const destinos = useMemo(
    () => (filtro === 'Todos' ? DESTINOS : DESTINOS.filter((d) => d.regiao === filtro || d.tags.includes(filtro))),
    [filtro],
  );
  const largo = Math.min(300, Math.round(win.width * 0.72));

  return (
    <View style={{ marginBottom: 6 }}>
      <View style={st.capa}>
        <Text style={st.capaT}>Inspire-se</Text>
        <Text style={st.capaS}>Lugares lindos, aventuras e boas razões para fazer a mala. Escolha o destino, veja onde ficar e contrate guias de verdade, verificados pelo Realyz.</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
        {FILTROS.map((x) => (
          <TouchableOpacity key={x} onPress={() => setFiltro(x)} style={[st.chip, filtro === x && st.chipOn]} accessibilityState={{ selected: filtro === x }}>
            <Text style={[st.chipT, filtro === x && st.chipTOn]}>{x}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Text style={st.h} onLayout={(e) => onSecao && onSecao('destinos', e.nativeEvent.layout.y)}>Destinos para conhecer</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" snapToInterval={largo + 12}>
        {destinos.map((d) => (
          <TouchableOpacity key={d.id} activeOpacity={0.9} onPress={() => setAberto({ tipo: 'destino', item: d })} style={[st.destino, soft, { width: largo }]} accessibilityLabel={`${d.nome}, ${d.lugar}`}>
            <Foto f={fotos[d.id]} icone={d.icone} style={st.destinoFoto} />
            <View style={st.destinoInfo}>
              <Text style={st.destinoLugar}>{d.lugar}</Text>
              <Text style={st.destinoNome} numberOfLines={1}>{d.nome}</Text>
              <Text style={st.destinoChamada} numberOfLines={2}>{d.chamada}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 }}>
                {d.tags.slice(0, 3).map((t) => (
                  <Text key={t} style={st.tag}>{t}</Text>
                ))}
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Text style={st.h} onLayout={(e) => onSecao && onSecao('aventuras', e.nativeEvent.layout.y)}>Aventura</Text>
      <Text style={st.sub}>Trilha, bungee jump, rafting, parapente e mais: por que fazer, onde fazer e como fazer com segurança.</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {AVENTURAS.map((a) => (
          <TouchableOpacity key={a.id} activeOpacity={0.9} onPress={() => setAberto({ tipo: 'aventura', item: a })} style={[st.aventura, soft]} accessibilityLabel={a.nome}>
            <Foto f={fotos[a.id]} icone={a.icone} style={st.aventuraFoto} />
            <View style={st.aventuraInfo}>
              <Ionicons name={a.icone} size={15} color={colors.primary} />
              <Text style={st.aventuraNome} numberOfLines={1}>{a.nome}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Text style={st.h}>Por que viajar?</Text>
      <View style={st.motivos}>
        {MOTIVOS.map((m) => (
          <View key={m.titulo} style={[st.motivo, soft, win.width >= 700 && { width: '48.5%' }]}>
            <View style={st.motivoIcone}>
              <Ionicons name={m.icone} size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={st.motivoT}>{m.titulo}</Text>
              <Text style={st.motivoS}>{m.texto}</Text>
            </View>
          </View>
        ))}
      </View>

      <View style={[st.dicas, soft]}>
        <Text style={[st.h, { marginTop: 0 }]}>Para viajar bem</Text>
        {DICAS.map((d) => (
          <View key={d} style={st.item}>
            <Ionicons name="checkmark-circle" size={16} color={colors.success || '#1F9D55'} style={{ marginTop: 1 }} />
            <Text style={st.itemT}>{d}</Text>
          </View>
        ))}
      </View>

      <Pagina aberto={aberto} fotos={fotos} onFechar={() => setAberto(null)} onOndeFicar={onOndeFicar} onPasseios={onPasseios} />
    </View>
  );
}

function Lista({ titulo, itens, icone = 'ellipse', cor = colors.primary }) {
  if (!itens || !itens.length) return null;
  return (
    <View style={{ marginTop: 14 }}>
      <Text style={st.pH}>{titulo}</Text>
      {itens.map((x) => (
        <View key={x} style={st.item}>
          <Ionicons name={icone} size={icone === 'ellipse' ? 7 : 16} color={cor} style={{ marginTop: icone === 'ellipse' ? 7 : 1 }} />
          <Text style={st.itemT}>{x}</Text>
        </View>
      ))}
    </View>
  );
}

// Página do destino ou da aventura (barra com voltar no topo; a foto vem logo abaixo).
function Pagina({ aberto, fotos, onFechar, onOndeFicar, onPasseios }) {
  const insets = useSafeAreaInsets();
  const [enviar, setEnviar] = useState(false);
  const [sel, setSel] = useState(0);
  const id = aberto && aberto.item && aberto.item.id;
  useEffect(() => setSel(0), [id]);
  if (!aberto) return null;
  const { tipo, item } = aberto;
  // A capa e a galeria (fotos que o servidor pesquisou e guardou), sem repetir.
  const capa = fotos[item.id];
  const todasFotos = capa ? [capa, ...(capa.galeria || [])].filter((x, i, l) => x && x.foto && l.findIndex((y) => y.foto === x.foto) === i) : [];
  const f = todasFotos[sel] || capa;
  const destino = tipo === 'destino';
  const texto = destino
    ? `🧭 ${item.nome} (${item.lugar}): ${item.chamada}\nVeja no Realyz: o que fazer, melhor época e onde ficar.`
    : `🧗 ${item.nome}: ${item.chamada}\nVeja no Realyz por que fazer, onde e como fazer com segurança.`;
  return (
    <Modal visible animationType="slide" onRequestClose={onFechar}>
      <View style={[st.topo, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={onFechar} style={st.voltar} accessibilityLabel="Voltar">
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </TouchableOpacity>
        <Text style={st.topoT} numberOfLines={1}>{item.nome}</Text>
        <TouchableOpacity onPress={() => setEnviar(true)} style={st.voltar} accessibilityLabel="Compartilhar">
          <Ionicons name="paper-plane-outline" size={18} color={colors.text} />
        </TouchableOpacity>
      </View>
      <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingBottom: 40 + insets.bottom, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
        <View style={{ marginHorizontal: 12, marginTop: 4 }}>
          <Foto f={f} icone={item.icone} style={{ width: '100%', aspectRatio: 16 / 10, borderRadius: 16 }} />
          <Credito f={f} />
          {todasFotos.length > 1 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 6 }} contentContainerStyle={{ paddingRight: 8 }}>
              {todasFotos.map((x, i) => (
                <TouchableOpacity key={x.foto} onPress={() => setSel(i)} activeOpacity={0.8} accessibilityLabel={`Foto ${i + 1} de ${todasFotos.length}`} style={[st.miniFoto, i === sel && st.miniFotoOn]}>
                  <Foto f={x} icone={item.icone} style={{ width: '100%', height: '100%', borderRadius: 10 }} />
                </TouchableOpacity>
              ))}
            </ScrollView>
          ) : null}
        </View>
        <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
          {destino ? <Text style={st.pLugar}>{item.lugar}</Text> : null}
          <Text style={st.pNome}>{item.nome}</Text>
          <Text style={st.pChamada}>{item.chamada}</Text>
          {destino ? (
            <>
              <Text style={st.pTexto}>{item.resumo}</Text>
              {item.materia && item.materia.length ? (
                <View style={st.materia}>
                  <Text style={st.materiaSelo}>REPORTAGEM REALYZ</Text>
                  {item.materia.map((p, i) => (
                    <Text key={i} style={st.materiaT}>{p}</Text>
                  ))}
                </View>
              ) : null}
              <Lista titulo="O que fazer" itens={item.fazer} icone="star" cor={OURO} />
              <View style={[st.caixa, soft]}>
                <Ionicons name="calendar-outline" size={18} color={colors.primary} />
                <View style={{ flex: 1, marginLeft: 8 }}>
                  <Text style={st.caixaT}>Melhor época</Text>
                  <Text style={st.caixaS}>{item.epoca}</Text>
                </View>
              </View>
              <View style={[st.caixa, soft]}>
                <Ionicons name="bulb-outline" size={18} color={colors.primary} />
                <View style={{ flex: 1, marginLeft: 8 }}>
                  <Text style={st.caixaT}>Dica</Text>
                  <Text style={st.caixaS}>{item.dica}</Text>
                </View>
              </View>
              <TouchableOpacity style={st.botao} onPress={() => (onFechar(), onOndeFicar && onOndeFicar(item.cidade))} accessibilityLabel={`Onde ficar em ${item.cidade}`}>
                <Ionicons name="bed-outline" size={17} color="#1A1200" />
                <Text style={st.botaoT}>Onde ficar em {item.cidade}</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Lista titulo="Por que praticar" itens={item.porque} icone="heart" cor="#E0475B" />
              <Lista titulo="Onde praticar" itens={item.onde} icone="location" cor={colors.primary} />
              <View style={[st.seguro, soft]}>
                <Text style={st.seguroT}>Segurança em primeiro lugar</Text>
                {item.seguranca.map((x) => (
                  <View key={x} style={st.item}>
                    <Ionicons name="shield-checkmark" size={16} color="#1F9D55" style={{ marginTop: 1 }} />
                    <Text style={st.itemT}>{x}</Text>
                  </View>
                ))}
              </View>
            </>
          )}
          <TouchableOpacity style={[st.botao, st.botao2]} onPress={() => (onFechar(), onPasseios && onPasseios())} accessibilityLabel="Ver guias e passeios no Realyz">
            <Ionicons name="map-outline" size={17} color={colors.text} />
            <Text style={[st.botaoT, { color: colors.text }]}>Guias e passeios no Realyz</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
      <EnviarSheet visible={enviar} onClose={() => setEnviar(false)} titulo={item.nome} texto={texto} />
    </Modal>
  );
}

const st = StyleSheet.create({
  capa: { backgroundColor: colors.card, borderRadius: 18, padding: 16, marginTop: 18, marginBottom: 12, borderLeftWidth: 4, borderLeftColor: OURO },
  capaT: { color: colors.text, fontWeight: '900', fontSize: 22 },
  capaS: { color: colors.muted, fontSize: 13.5, lineHeight: 19, marginTop: 4 },
  chip: { borderRadius: 999, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, paddingVertical: 6, marginRight: 6, backgroundColor: colors.card },
  chipOn: { backgroundColor: colors.text, borderColor: colors.text },
  chipT: { color: colors.text, fontWeight: '700', fontSize: 12.5 },
  chipTOn: { color: '#fff' },
  h: { color: colors.text, fontWeight: '800', fontSize: 16, marginTop: 14, marginBottom: 8, flexShrink: 0 },
  sub: { color: colors.muted, fontSize: 12.5, marginTop: -4, marginBottom: 8 },
  destino: { backgroundColor: colors.card, borderRadius: 20, marginRight: 12, marginBottom: 6, overflow: 'hidden' },
  destinoFoto: { width: '100%', height: 190 },
  miniFoto: { width: 74, height: 54, borderRadius: 12, marginRight: 6, borderWidth: 2, borderColor: 'transparent' },
  miniFotoOn: { borderColor: OURO },
  destinoInfo: { padding: 12 },
  destinoLugar: { color: colors.primary, fontSize: 11.5, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.5 },
  destinoNome: { color: colors.text, fontWeight: '900', fontSize: 18, marginTop: 2 },
  destinoChamada: { color: colors.muted, fontSize: 13, lineHeight: 18, marginTop: 3, minHeight: 36 },
  tag: { color: colors.text, fontSize: 11, fontWeight: '700', backgroundColor: colors.cardAlt || '#F5EFE2', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3, marginRight: 5, marginTop: 4, overflow: 'hidden' },
  aventura: { width: 150, backgroundColor: colors.card, borderRadius: 16, marginRight: 10, marginBottom: 6, overflow: 'hidden' },
  aventuraFoto: { width: '100%', height: 110 },
  aventuraInfo: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 10 },
  aventuraNome: { color: colors.text, fontWeight: '800', fontSize: 13.5, marginLeft: 6, flex: 1 },
  motivos: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  motivo: { width: '100%', flexDirection: 'row', backgroundColor: colors.card, borderRadius: 16, padding: 12, marginBottom: 8 },
  motivoIcone: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.cardAlt || '#F5EFE2', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  motivoT: { color: colors.text, fontWeight: '800', fontSize: 14 },
  motivoS: { color: colors.muted, fontSize: 13, lineHeight: 18, marginTop: 2 },
  dicas: { backgroundColor: colors.card, borderRadius: 16, padding: 14, marginTop: 6 },
  item: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 6 },
  itemT: { flex: 1, color: colors.text, fontSize: 14, lineHeight: 20, marginLeft: 8 },
  credito: { color: colors.muted, fontSize: 10.5, marginTop: 4 },
  topo: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingBottom: 8, backgroundColor: colors.bg },
  topoT: { flex: 1, marginHorizontal: 10, color: colors.text, fontWeight: '800', fontSize: 16 },
  voltar: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.cardAlt || '#F5EFE2', alignItems: 'center', justifyContent: 'center' },
  pLugar: { color: colors.primary, fontWeight: '800', fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 6 },
  pNome: { color: colors.text, fontWeight: '900', fontSize: 24, marginTop: 2 },
  pChamada: { color: colors.text, fontSize: 15.5, lineHeight: 22, marginTop: 6, fontStyle: 'italic' },
  pTexto: { color: colors.text, fontSize: 15, lineHeight: 23, marginTop: 10 },
  materia: { marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border },
  materiaSelo: { color: colors.primary, fontWeight: '800', fontSize: 11, letterSpacing: 1 },
  materiaT: { color: colors.text, fontSize: 15, lineHeight: 23, marginTop: 8 },
  pH: { color: colors.text, fontWeight: '800', fontSize: 16 },
  caixa: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: colors.card, borderRadius: 14, padding: 12, marginTop: 12 },
  caixaT: { color: colors.text, fontWeight: '800', fontSize: 14 },
  caixaS: { color: colors.text, fontSize: 14, lineHeight: 20, marginTop: 2 },
  seguro: { backgroundColor: '#EEF7F1', borderRadius: 14, padding: 12, marginTop: 14 },
  seguroT: { color: '#1F6B3E', fontWeight: '800', fontSize: 15 },
  botao: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, borderRadius: 14, paddingVertical: 13, marginTop: 16 },
  botao2: { backgroundColor: colors.cardAlt || '#F5EFE2', marginTop: 10 },
  botaoT: { color: '#1A1200', fontWeight: '800', fontSize: 14.5, marginLeft: 8 },
});
