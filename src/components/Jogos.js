// Realyz Jogos: os mini jogos da aba Play › Jogos e o cartão "Jogo do dia" do Início.
// Os jogos de desenho ficam numa página (public/jogos.html) e os de 3D têm
// página própria (public/corrida.html e public/guardiao.html, feitas na pasta jogos3d): no site ela abre numa moldura e no celular vem
// guardada no app, então dá para jogar sem internet. O recorde fica no aparelho.
import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Image, Modal, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../responsive';
import { colors } from '../theme';
import Brilho from './Brilho';
import PAGINA from '../jogos/pagina';
import CORRIDA from '../jogos/corrida';
import GUARDIAO from '../jogos/guardiao';

let WebView = null;
if (Platform.OS !== 'web') {
  try {
    WebView = require('react-native-webview').WebView;
  } catch (e) {}
}

export const JOGOS = [
  { k: 'guardiao', nome: 'Realyz Guardião', d3: GUARDIAO, txt: 'Lance o gancho nos prédios dos dois lados, desvie dos espinhos e chute os vilões em 3D.', img: require('../../assets/jogos/guardiao.jpg') },
  { k: 'corrida', nome: 'Realyz Corrida', d3: CORRIDA, txt: 'Corra em 3D com o Zás: salte carros e telhados, junte moedas e use a super velocidade.', img: require('../../assets/jogos/corrida.jpg') },
  { k: 'blocos', nome: 'Realyz Blocos', txt: 'Encaixe as peças e complete linhas para limpar o tabuleiro.', img: require('../../assets/jogos/blocos.jpg') },
  { k: 'forte', nome: 'Realyz Fortaleza', txt: 'Monte torres no caminho e não deixe o inimigo chegar ao castelo.', img: require('../../assets/jogos/forte.jpg') },
];
// Jogos em 3D têm página própria (no site, d3 vem vazio: a página abre pelo endereço).
const em3d = (j) => 'd3' in j;
// Um jogo por dia, na ordem, trocando à meia-noite do aparelho.
export const jogoDoDia = (d = new Date()) => JOGOS[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) % JOGOS.length];

// Recordes: a página avisa e a lista mostra.
const CHAVE = 'realyz_jogos_recordes_2';
let recordes = {};
const ouvintes = new Set();
AsyncStorage.getItem(CHAVE).then((v) => {
  recordes = { ...(v ? JSON.parse(v) : {}), ...recordes };
  ouvintes.forEach((f) => f());
}).catch(() => {});
function guardarRecorde(k, n) {
  if (!JOGOS.some((j) => j.k === k) || !(n > (recordes[k] || 0))) return;
  recordes = { ...recordes, [k]: n };
  AsyncStorage.setItem(CHAVE, JSON.stringify(recordes)).catch(() => {});
  ouvintes.forEach((f) => f());
}
function useRecordes() {
  const [, set] = useState(0);
  useEffect(() => {
    const f = () => set((n) => n + 1);
    ouvintes.add(f);
    return () => ouvintes.delete(f);
  }, []);
  return recordes;
}

function JogoAberto({ jogo, onClose }) {
  const insets = useSafeAreaInsets();
  const frame = useRef(null);
  // Jogo em 3D no celular: se a página guardada não abrir em 20 s, usa a do site.
  const [doSite, setDoSite] = useState(false);
  const pronto = useRef(false);
  useEffect(() => {
    if (Platform.OS === 'web' || !em3d(jogo)) return undefined;
    const t = setTimeout(() => !pronto.current && setDoSite(true), 20000);
    return () => clearTimeout(t);
  }, []);
  const recebe = (m) => {
    const p = String(m || '').split(':');
    if (p[0] !== 'rzjogo') return;
    if (p[1] === 'pronto') pronto.current = true;
    if (p[1] === 'sair') onClose();
    if (p[1] === 'rec') guardarRecorde(p[2], Number(p[3]) || 0);
  };
  useEffect(() => {
    if (Platform.OS !== 'web') return undefined;
    const ouvir = (e) => frame.current && e.source === frame.current.contentWindow && recebe(e.data);
    window.addEventListener('message', ouvir);
    return () => window.removeEventListener('message', ouvir);
  }, []);
  return (
    <View style={[styles.tela, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      {Platform.OS === 'web' ? (
        React.createElement('iframe', { ref: frame, src: `/${em3d(jogo) ? jogo.k : 'jogos'}.html#app-${jogo.k}`, title: jogo.nome, allow: 'autoplay', style: { border: 0, width: '100%', height: '100%' }, onLoad: () => frame.current && frame.current.focus() })
      ) : WebView && PAGINA ? (
        <WebView
          source={doSite ? { uri: `https://realyz.com.br/${jogo.k}.html#app-${jogo.k}` } : { html: (jogo.d3 || PAGINA).replace('<head>', `<head><script>window.JOGO='${jogo.k}'</script>`), baseUrl: 'https://realyz.com.br/' }}
          originWhitelist={['https://realyz.com.br', 'about:blank']}
          style={{ flex: 1, backgroundColor: '#0A2036' }}
          javaScriptEnabled
          domStorageEnabled
          mediaPlaybackRequiresUserAction={false}
          overScrollMode="never"
          bounces={false}
          scrollEnabled={false}
          textZoom={100}
          setSupportMultipleWindows={false}
          onMessage={(e) => recebe(e.nativeEvent.data)}
          onRenderProcessGone={onClose}
        />
      ) : null}
    </View>
  );
}
function JanelaJogo({ jogo, onClose }) {
  return (
    <Modal visible={!!jogo} animationType="fade" onRequestClose={onClose}>
      {jogo ? <JogoAberto jogo={jogo} onClose={onClose} /> : null}
    </Modal>
  );
}

function Jogar({ onPress, nome }) {
  return (
    <TouchableOpacity style={styles.btn} onPress={onPress} activeOpacity={0.85} accessibilityLabel={`Jogar ${nome}`}>
      <Brilho radius={14} />
      <Ionicons name="play" size={15} color={colors.onPrimary} />
      <Text numberOfLines={1} style={styles.btnTxt}>Jogar</Text>
    </TouchableOpacity>
  );
}

export function JogosTab() {
  const [aberto, setAberto] = useState(null);
  const rec = useRecordes();
  const dia = jogoDoDia();
  return (
    <View>
      <View style={styles.lista}>
        {[dia, ...JOGOS.filter((j) => j.k !== dia.k)].map((j) => (
          <TouchableOpacity key={j.k} style={styles.card} activeOpacity={0.9} onPress={() => setAberto(j)} accessibilityLabel={`Abrir ${j.nome}`}>
            <View style={styles.capa}><Image source={j.img} style={styles.img} resizeMode="cover" /></View>
            {em3d(j) ? <View style={styles.selo3d}><Text style={styles.seloTxt}>3D</Text></View> : null}
            {j.k === dia.k ? <View style={styles.selo}><Text style={styles.seloTxt}>Jogo do dia</Text></View> : null}
            <View style={styles.corpo}>
              <Text style={styles.nome}>{j.nome}</Text>
              <Text style={styles.txt}>{j.txt}</Text>
              <View style={styles.pe}>
                <Text style={styles.rec}>{rec[j.k] ? `Seu recorde: ${rec[j.k]}` : 'Você ainda não jogou'}</Text>
                <Jogar nome={j.nome} onPress={() => setAberto(j)} />
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </View>
      <JanelaJogo jogo={aberto} onClose={() => setAberto(null)} />
    </View>
  );
}

// Cartão pequeno no alto do Início.
export function JogoDoDia({ onTodos }) {
  const [aberto, setAberto] = useState(null);
  const rec = useRecordes();
  const j = jogoDoDia();
  return (
    <View style={styles.dia}>
      <TouchableOpacity onPress={() => setAberto(j)} activeOpacity={0.9} accessibilityLabel={`Jogo do dia: ${j.nome}`}>
        <Image source={j.img} style={styles.diaImg} resizeMode="cover" />
      </TouchableOpacity>
      <View style={{ flex: 1, minWidth: 0, marginHorizontal: 10 }}>
        <Text numberOfLines={1} style={styles.diaRot}>Jogo do dia</Text>
        <Text numberOfLines={1} style={styles.diaNome}>{j.nome}</Text>
        <TouchableOpacity onPress={onTodos} hitSlop={8} accessibilityLabel="Ver todos os jogos">
          <Text numberOfLines={1} style={styles.diaTodos}>{rec[j.k] ? `Recorde ${rec[j.k]} · ` : ''}Ver todos</Text>
        </TouchableOpacity>
      </View>
      <Jogar nome={j.nome} onPress={() => setAberto(j)} />
      <JanelaJogo jogo={aberto} onClose={() => setAberto(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#0C2A46' },
  lista: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6 },
  card: { flexGrow: 1, flexBasis: 290, margin: 6, borderRadius: 20, backgroundColor: '#FFFFFF', overflow: 'hidden' },
  capa: { width: '100%', aspectRatio: 2 },
  img: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  selo: { position: 'absolute', top: 10, left: 10, backgroundColor: '#FFFFFF', borderRadius: 10, paddingHorizontal: 9, paddingVertical: 4 },
  selo3d: { position: 'absolute', top: 10, right: 10, backgroundColor: '#FFFFFF', borderRadius: 10, paddingHorizontal: 9, paddingVertical: 4 },
  seloTxt: { fontSize: 12, fontWeight: '700', color: colors.accent },
  corpo: { padding: 13 },
  nome: { fontSize: 17, fontWeight: '800', color: colors.text },
  txt: { fontSize: 13, lineHeight: 18, color: colors.muted, marginTop: 3 },
  pe: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 11 },
  rec: { flex: 1, fontSize: 13, color: colors.muted, marginRight: 8 },
  btn: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary, borderRadius: 14, paddingHorizontal: 15, paddingVertical: 10, overflow: 'hidden' },
  btnTxt: { fontSize: 14, fontWeight: '800', color: colors.onPrimary, marginLeft: 5 },
  dia: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 18, padding: 9, marginBottom: 12 },
  diaImg: { width: 92, height: 56, borderRadius: 12 },
  diaRot: { fontSize: 12, fontWeight: '700', color: colors.accent },
  diaNome: { fontSize: 15, fontWeight: '800', color: colors.text },
  diaTodos: { fontSize: 12, color: colors.muted, marginTop: 1 },
});
