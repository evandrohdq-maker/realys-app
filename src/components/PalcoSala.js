// Palco da sala de voz (Arena Gamer): todo mundo que está na chamada em quadros coloridos, como no
// Discord, mas com o fundo claro do Realyz. Quem fala ganha a borda verde; quem está mudo, o ícone
// vermelho. Sua câmera e sua tela aparecem no seu quadro; a tela dos outros tem o quadro "AO VIVO"
// (toque para assistir). Dá para abrir o palco grande, na tela inteira.
import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Animated, Modal, ScrollView, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../responsive';
import { useCamShare } from '../camShare';
import { useScreenShare } from '../screenShare';
import { RTCView } from '../video';

// Cores claras e alegres para os quadros (a mesma pessoa sempre com a mesma cor).
const CORES = [
  ['#FFE9C7', '#C98A1B'], ['#DFF3E6', '#2F9E5B'], ['#E3ECFF', '#3F6FD8'], ['#FDE3EA', '#D2456E'],
  ['#EDE4FF', '#7B55D6'], ['#DDF4F6', '#1F8E99'], ['#FFF1D6', '#B7791F'], ['#E9F5D9', '#5E9B2A'],
];
const corDe = (nome) => {
  let h = 0;
  for (const c of String(nome)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return CORES[h % CORES.length];
};
const iniciais = (n) => String(n).split(' ').map((x) => x[0]).slice(0, 2).join('').toUpperCase();

function Quadro({ nome, eu, falando, mudo, surdo, largura, cam, tela, aoVivo, onPress }) {
  const [fundo, forte] = corDe(nome);
  const pulso = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!falando) return;
    const l = Animated.loop(Animated.sequence([
      Animated.timing(pulso, { toValue: 1, duration: 450, useNativeDriver: false }),
      Animated.timing(pulso, { toValue: 0, duration: 450, useNativeDriver: false }),
    ]));
    l.start();
    return () => l.stop();
  }, [falando]);
  const borda = falando ? pulso.interpolate({ inputRange: [0, 1], outputRange: ['#7FD9A0', '#2FB463'] }) : 'rgba(0,0,0,0.06)';
  const avatar = Math.min(84, largura * 0.32);
  const video = tela || cam;
  return (
    <TouchableOpacity activeOpacity={0.85} onPress={onPress} style={{ width: largura, marginBottom: 10 }} accessibilityLabel={aoVivo ? `Assistir a tela de ${nome}` : nome}>
      <Animated.View style={[st.quadro, { backgroundColor: fundo, height: largura * 0.62, borderColor: borda }]}>
        {video && RTCView ? (
          <RTCView streamURL={video.stream.toURL()} style={StyleSheet.absoluteFill} objectFit={tela ? 'contain' : 'cover'} mirror={!tela && cam && cam.front} zOrder={1} />
        ) : aoVivo ? (
          <View style={st.centro}>
            <Ionicons name="desktop-outline" size={avatar * 0.6} color={forte} />
            <Text style={[st.verTela, { color: forte }]}>Toque para assistir</Text>
          </View>
        ) : (
          <View style={st.centro}>
            <View style={[st.avatar, { width: avatar, height: avatar, borderRadius: avatar / 2, backgroundColor: '#fff', borderColor: forte }]}>
              <Text style={{ color: forte, fontWeight: '900', fontSize: avatar * 0.36 }}>{iniciais(nome)}</Text>
            </View>
          </View>
        )}
        {aoVivo || tela ? <View style={st.aoVivo}><Text style={st.aoVivoTxt}>AO VIVO</Text></View> : null}
        <View style={st.nome}>
          {mudo ? <Ionicons name="mic-off" size={13} color="#E5484D" style={{ marginRight: 4 }} /> : null}
          {surdo ? <Ionicons name="volume-mute" size={13} color="#E5484D" style={{ marginRight: 4 }} /> : null}
          <Text style={st.nomeTxt} numberOfLines={1}>{eu ? `${nome} (você)` : nome}</Text>
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
}

function Grade({ pessoas, me, mic, deaf, falando, telaDe, onVerTela, onPessoa, largura, colunas }) {
  const cam = useCamShare();
  const share = useScreenShare();
  const gap = 10;
  const w = (largura - gap * (colunas - 1)) / colunas;
  const minhaTela = share && share.stream ? share : null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
      {pessoas.map((n) => {
        const eu = n === me;
        return (
          <Quadro
            key={n}
            nome={n}
            eu={eu}
            largura={w}
            falando={falando(n)}
            mudo={eu ? !mic : false}
            surdo={eu ? deaf : false}
            cam={eu && cam && cam.stream ? cam : null}
            tela={eu ? minhaTela : null}
            aoVivo={!eu && telaDe === n}
            onPress={() => (!eu && telaDe === n ? onVerTela(n) : onPessoa(n))}
          />
        );
      })}
      {pessoas.length % colunas ? <View style={{ width: w * (colunas - (pessoas.length % colunas)) + gap * (colunas - (pessoas.length % colunas) - 1) }} /> : null}
    </View>
  );
}

export default function PalcoSala(props) {
  const { pessoas, nomeSala } = props;
  const [grande, setGrande] = useState(false);
  const [larg, setLarg] = useState(0);
  const tela = useWindowDimensions();
  if (!pessoas || !pessoas.length) return null;
  const colunasGrande = tela.width > 1100 ? 3 : tela.width > 700 ? 2 : 1;
  return (
    <View style={st.caixa} onLayout={(e) => setLarg(e.nativeEvent.layout.width - 20)}>
      <View style={st.topo}>
        <Ionicons name="volume-high" size={15} color="#2FB463" />
        <Text style={st.titulo} numberOfLines={1}>{nomeSala} · {pessoas.length} na voz</Text>
        <TouchableOpacity onPress={() => setGrande(true)} style={st.expandir} accessibilityLabel="Abrir o palco grande">
          <Ionicons name="expand-outline" size={16} color="#A8843A" />
        </TouchableOpacity>
      </View>
      {larg > 0 ? <Grade {...props} largura={larg} colunas={pessoas.length === 1 ? 1 : 2} /> : null}
      <Modal visible={grande} animationType="fade" onRequestClose={() => setGrande(false)}>
        <View style={{ flex: 1, backgroundColor: '#F7F5EF', paddingTop: 40 }}>
          <View style={[st.topo, { paddingHorizontal: 16 }]}>
            <Ionicons name="volume-high" size={17} color="#2FB463" />
            <Text style={[st.titulo, { fontSize: 16 }]} numberOfLines={1}>{nomeSala} · {pessoas.length} na voz</Text>
            <TouchableOpacity onPress={() => setGrande(false)} style={st.expandir} accessibilityLabel="Fechar o palco">
              <Ionicons name="contract-outline" size={18} color="#A8843A" />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={{ padding: 16 }}>
            <Grade {...props} largura={tela.width - 32} colunas={Math.min(colunasGrande, pessoas.length)} />
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const st = StyleSheet.create({
  caixa: { marginHorizontal: 8, marginTop: 6, marginBottom: 8, padding: 10, borderRadius: 18, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EDE8DA' },
  topo: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  titulo: { flex: 1, marginLeft: 6, fontWeight: '800', color: '#1B1B1F', fontSize: 13 },
  expandir: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#FBF6EA', alignItems: 'center', justifyContent: 'center' },
  quadro: { borderRadius: 16, overflow: 'hidden', borderWidth: 3 },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  avatar: { alignItems: 'center', justifyContent: 'center', borderWidth: 3 },
  verTela: { fontWeight: '800', fontSize: 12, marginTop: 4 },
  aoVivo: { position: 'absolute', top: 8, right: 8, backgroundColor: '#E5484D', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2 },
  aoVivoTxt: { color: '#fff', fontSize: 10, fontWeight: '900' },
  nome: { position: 'absolute', left: 8, bottom: 8, maxWidth: '85%', flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  nomeTxt: { color: '#1B1B1F', fontSize: 12, fontWeight: '700' },
});
