// Trends no feed do Início: de vez em quando entra uma faixa "Em alta" com os Reels mais vistos
// (cada faixa mostra um pedaço diferente do ranking) e o atalho para o Trends inteiro.
// E a dica, mostrada uma vez só, de que arrastar a tela do Início para os lados abre Trends e Reels
// (no app, o Trends saiu da barra de cima).
import React, { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Platform, Image } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../responsive';
import { useStore } from '../store';
import { colors, soft } from '../theme';
import { ClipStrip } from './AdKit';
import { ReelsViewer } from './Reels';
import { shortNum } from '../adsData';
import { SHOP_CLIPS, FOOD_CLIPS, MERCADO_CLIPS, SERVICE_CLIPS, NEGOCIO_CLIPS, COMMUNITY_CLIPS } from '../adsData';

const pontos = (r) => (r.likes || 0) * 3 + (r.views || 0) + (r.comments || 0) * 5; // o mesmo do Trends
const POR_FAIXA = 6;

export function useEmAlta() {
  const { state } = useStore();
  return useMemo(
    () =>
      [
        ...(state.myReels || []),
        ...COMMUNITY_CLIPS,
        ...SHOP_CLIPS.map((c) => ({ ...c, kind: 'shop' })),
        ...[...FOOD_CLIPS, ...MERCADO_CLIPS].map((c) => ({ ...c, kind: 'food' })),
        ...SERVICE_CLIPS,
        ...NEGOCIO_CLIPS,
      ]
        .filter((r) => r.video)
        .sort((a, b) => pontos(b) - pontos(a)),
    [state.myReels],
  );
}

// k: qual faixa do feed (0, 1, 2…): cada uma mostra o próximo pedaço do ranking.
export function TrendsNoFeed({ k = 0 }) {
  const { dispatch } = useStore();
  const todos = useEmAlta();
  if (todos.length < 3) return null;
  const ini = (k * POR_FAIXA) % todos.length;
  const faixa = [...todos, ...todos].slice(ini, ini + Math.min(POR_FAIXA, todos.length));
  return (
    <View style={st.box}>
      <ClipStrip title="🔥 Em alta" clips={faixa} />
      <TouchableOpacity style={st.ver} onPress={() => dispatch({ type: 'NAV_REQUEST', go: { tab: 'stories', top: 'trends' } })} accessibilityLabel="Ver o Trends">
        <Text style={st.verT}>Ver tudo o que está em alta</Text>
        <Ionicons name="chevron-forward" size={14} color={colors.primaryDark} />
      </TouchableOpacity>
    </View>
  );
}

// Busca (lupa do topo) sem nada digitado: grade "Em alta", como o Explorar do Instagram.
export function EmAltaGrade({ onVerTudo, max = 12 }) {
  const todos = useEmAlta();
  const [abrir, setAbrir] = useState(null);
  const lista = todos.slice(0, max);
  if (!lista.length) return null;
  return (
    <View style={{ marginTop: 6 }}>
      <View style={st.gradeHead}>
        <Text style={st.gradeT}>🔥 Em alta</Text>
        {onVerTudo ? (
          <TouchableOpacity onPress={onVerTudo} style={{ flexDirection: 'row', alignItems: 'center' }} accessibilityLabel="Ver o Trends">
            <Text style={st.verT}>Ver Trends</Text>
            <Ionicons name="chevron-forward" size={14} color={colors.primaryDark} />
          </TouchableOpacity>
        ) : null}
      </View>
      <View style={st.grade}>
        {lista.map((r, i) => (
          <TouchableOpacity key={r.id} style={st.cel} onPress={() => setAbrir(i)} activeOpacity={0.9} accessibilityLabel={`Ver ${r.title || 'Reel'}`}>
            {r.poster ? <Image source={typeof r.poster === 'string' ? { uri: r.poster } : r.poster} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
            <View style={st.celFoot}>
              <Ionicons name="play" size={11} color="#fff" />
              <Text style={st.celT}>{shortNum(r.views || 0)}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
      <ReelsViewer reels={lista} index={abrir} onClose={() => setAbrir(null)} />
    </View>
  );
}

const CHAVE_DICA = 'realyz_dica_arrastar_v1';

// Dica de uma vez só: some no "Entendi" (ou no X) e não volta mais neste aparelho.
export function DicaArrastar() {
  const [ver, setVer] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'web') return; // no site o Trends continua nos atalhos
    AsyncStorage.getItem(CHAVE_DICA)
      .then((v) => setVer(!v))
      .catch(() => {});
  }, []);
  if (!ver) return null;
  const fechar = () => {
    setVer(false);
    AsyncStorage.setItem(CHAVE_DICA, '1').catch(() => {});
  };
  return (
    <View style={[st.dica, soft]}>
      <View style={st.dicaIcon}>
        <Ionicons name="swap-horizontal" size={20} color={colors.primaryDark} />
      </View>
      <View style={{ flex: 1, marginLeft: 10 }}>
        <Text style={st.dicaT}>Arraste a tela para os lados</Text>
        <Text style={st.dicaS}>De um lado, o que está em alta (Trends). Do outro, os Reels.</Text>
      </View>
      <TouchableOpacity onPress={fechar} style={st.entendi} accessibilityLabel="Entendi">
        <Text style={st.entendiT}>Entendi</Text>
      </TouchableOpacity>
    </View>
  );
}

const st = StyleSheet.create({
  box: { marginTop: 4, marginBottom: 12 },
  ver: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', marginTop: -6, paddingVertical: 4 },
  verT: { color: colors.primaryDark, fontWeight: '700', fontSize: 13, marginRight: 2 },
  gradeHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, marginBottom: 8 },
  gradeT: { color: colors.text, fontSize: 15, fontWeight: '800' },
  grade: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -1 },
  cel: { width: '33.333%', aspectRatio: 9 / 14, padding: 1, backgroundColor: '#14120E', borderWidth: 1, borderColor: colors.bg, overflow: 'hidden' },
  celFoot: { position: 'absolute', left: 6, bottom: 5, flexDirection: 'row', alignItems: 'center' },
  celT: { color: '#fff', fontSize: 11, fontWeight: '700', marginLeft: 3, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 3 },
  dica: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 16, padding: 12, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  dicaIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center' },
  dicaT: { color: colors.text, fontWeight: '800', fontSize: 14 },
  dicaS: { color: colors.muted, fontSize: 12, marginTop: 2 },
  entendi: { marginLeft: 8, backgroundColor: colors.primary, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  entendiT: { color: colors.onPrimary || '#000', fontWeight: '800', fontSize: 12 },
});
