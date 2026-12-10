// Player de clipes do YouTube com a cara do Realyz (Músicas › clipes de fora do Realyz).
// Regras do YouTube que seguimos: o vídeo toca SEMPRE no player oficial deles (embutido), sem tirar
// nem cobrir a propaganda deles, sem anúncio nosso por cima e sem tocar só o som em segundo plano.
// O que é nosso fica EM VOLTA do vídeo: nome e artista, anterior/próximo, fila "A seguir" (acabou um
// clipe, passa sozinho para o próximo), curtir, compartilhar, coleções de clipes (a sua seleção, só os
// links), o atalho do Bluetooth (som na caixa ou no carro) e Passar na TV (espelhar a tela do celular).
// Bluetooth leva só o som: para o vídeo aparecer na TV é o espelhamento (Smart View / Transmitir tela).
import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Modal, ScrollView, Platform, Linking, Share, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, TextInput } from '../responsive';
import { useStore } from '../store';
import { Photo } from './ui';

let WebView = null;
if (Platform.OS !== 'web') {
  try {
    WebView = require('react-native-webview').WebView;
  } catch (e) {}
}

const OURO = '#F5C542';
const SITE = 'realyz.com.br';

// Vídeo do YouTube pela API oficial do player (IFrame API): avisa quando o clipe acaba.
function VideoYoutube({ videoId, onFim }) {
  const fim = useRef(onFim);
  fim.current = onFim;
  const frame = useRef(null);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    // No site: o iframe do YouTube manda o estado do player por mensagem (0 = acabou).
    const ouvir = (ev) => {
      if (!/youtube(-nocookie)?\.com$/.test(String(ev.origin || '').replace(/^https?:\/\/(www\.)?/, ''))) return;
      try {
        const d = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data;
        const estado = d && (d.event === 'onStateChange' ? d.info : d.info && d.info.playerState);
        if (estado === 0) fim.current && fim.current();
      } catch (e) {}
    };
    window.addEventListener('message', ouvir);
    return () => window.removeEventListener('message', ouvir);
  }, []);
  if (Platform.OS === 'web') {
    const origem = typeof window !== 'undefined' ? window.location.origin : `https://${SITE}`;
    const src = `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?autoplay=1&playsinline=1&rel=0&modestbranding=1&enablejsapi=1&origin=${encodeURIComponent(origem)}`;
    return React.createElement('iframe', {
      key: videoId,
      ref: frame,
      src,
      allow: 'autoplay; fullscreen; encrypted-media; picture-in-picture',
      allowFullScreen: true,
      title: 'Clipe no YouTube',
      style: { border: 0, width: '100%', height: '100%' },
      onLoad: () => {
        try {
          frame.current.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*');
        } catch (e) {}
      },
    });
  }
  if (!WebView) return null;
  const html = `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;background:#000}#p{width:100%;height:100%}</style></head><body><div id="p"></div>
<script src="https://www.youtube.com/iframe_api"></script>
<script>
function onYouTubeIframeAPIReady(){new YT.Player('p',{videoId:${JSON.stringify(videoId)},width:'100%',height:'100%',playerVars:{autoplay:1,playsinline:1,rel:0,modestbranding:1},
events:{onStateChange:function(e){if(e.data===0&&window.ReactNativeWebView)window.ReactNativeWebView.postMessage('fim');}}});}
</script></body></html>`;
  return (
    <WebView
      key={videoId}
      source={{ html, baseUrl: `https://${SITE}` }}
      style={{ flex: 1, backgroundColor: '#000' }}
      allowsInlineMediaPlayback
      mediaPlaybackRequiresUserAction={false}
      allowsFullscreenVideo
      javaScriptEnabled
      onMessage={(e) => e.nativeEvent.data === 'fim' && fim.current && fim.current()}
    />
  );
}

// Atalho do Bluetooth: abre a tela do aparelho para ligar a caixa de som, o fone ou o som do carro.
export async function abrirBluetooth() {
  try {
    if (Platform.OS === 'android') return await Linking.sendIntent('android.settings.BLUETOOTH_SETTINGS');
    if (Platform.OS === 'ios') return await Linking.openURL('App-Prefs:Bluetooth').catch(() => Linking.openSettings());
  } catch (e) {
    try {
      await Linking.openSettings();
    } catch (e2) {}
  }
}

// Passar na TV: abre o espelhamento de tela do Android (Smart View, Transmitir tela). A TV mostra o
// celular inteiro, com o clipe em tela cheia. No site: abrir realyz.com.br no navegador da TV.
export async function passarNaTv() {
  if (Platform.OS === 'android') {
    try {
      return await Linking.sendIntent('android.settings.CAST_SETTINGS');
    } catch (e) {
      try {
        return await Linking.sendIntent('android.settings.WIFI_DISPLAY_SETTINGS');
      } catch (e2) {}
    }
    return Alert.alert('Passar na TV', 'Puxe a barra de cima do celular e toque em "Smart View" ou "Transmitir tela", e escolha a sua TV.');
  }
  if (Platform.OS === 'ios') return Alert.alert('Passar na TV', 'Abra a Central de Controle e toque em "Espelhar Tela", e escolha a sua TV.');
  Alert.alert('Passar na TV', 'Na TV, abra o navegador e entre em realyz.com.br com a sua conta: as suas coleções de clipes estão lá.');
}

const curtidos = new Set(); // clipes curtidos (nesta sessão do app)
const doClipe = (c) => ({ id: c.id, videoId: c.videoId, title: c.title, artist: c.artist, cover: c.cover || null, link: c.link });

// Tela por cima: pôr o clipe numa ou mais coleções, ou criar uma nova.
function PorNaColecao({ clipe, onFechar }) {
  const { state, dispatch } = useStore();
  const [nova, setNova] = useState('');
  if (!clipe) return null;
  const cols = state.clipesColecoes || [];
  const criar = () => {
    if (!nova.trim()) return;
    dispatch({ type: 'CLIPES_COLECAO_NOVA', nome: nova, clipe: doClipe(clipe) });
    setNova('');
  };
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onFechar}>
      <View style={st.fundo}>
        <View style={st.caixa}>
          <Text style={st.caixaT}>Pôr na coleção</Text>
          <Text style={st.caixaS} numberOfLines={1}>{clipe.title}</Text>
          <ScrollView style={{ maxHeight: 260, marginTop: 8 }}>
            {cols.map((c) => {
              const on = c.itens.some((x) => x.id === clipe.id);
              return (
                <TouchableOpacity key={c.id} style={st.linha} onPress={() => dispatch({ type: 'CLIPES_COLECAO_ITEM', colId: c.id, clipe: doClipe(clipe) })} accessibilityState={{ checked: on }}>
                  <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={22} color={on ? OURO : 'rgba(255,255,255,0.5)'} />
                  <Text style={st.linhaT} numberOfLines={1}>{c.nome}</Text>
                  <Text style={st.linhaS}>{c.itens.length}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
            <TextInput style={st.input} value={nova} onChangeText={setNova} placeholder="Nova coleção (ex.: Festa em casa)" placeholderTextColor="rgba(255,255,255,0.45)" maxLength={40} onSubmitEditing={criar} returnKeyType="done" />
            <TouchableOpacity onPress={criar} style={[st.criar, !nova.trim() && { opacity: 0.4 }]} disabled={!nova.trim()}>
              <Text style={{ color: '#0B0D1A', fontWeight: '800' }}>Criar</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity onPress={onFechar} style={st.pronto}>
            <Text style={{ color: '#fff', fontWeight: '800' }}>Pronto</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

// fila: [{ id, videoId, title, artist, cover, link }], indice: qual começa tocando.
export default function ClipesPlayer({ fila = [], indice = null, onFechar }) {
  const insets = useSafeAreaInsets();
  const [i, setI] = useState(indice);
  const [, mexeu] = useState(0);
  const [porNaColecao, setPorNaColecao] = useState(null);
  const { state } = useStore();
  useEffect(() => setI(indice), [indice]);
  // Abriu um clipe: para a prévia do Apple Music e pausa a rádio (um som de cada vez).
  useEffect(() => {
    if (indice == null) return;
    try {
      require('./MusicaExterna').pararPrevia();
      const { radioNow } = require('../radio');
      const n = radioNow();
      if (n.radio && n.status !== 'parado' && n.status !== 'pausado') require('./RadioKit').pauseRadio();
    } catch (e) {}
  }, [indice]);
  const aberto = i != null && fila[i];
  const c = aberto ? fila[i] : null;
  const temAnterior = i > 0;
  const temProximo = i != null && i < fila.length - 1;
  const proximo = () => (temProximo ? setI(i + 1) : null);
  const curtido = c && curtidos.has(c.id);
  const compartilhar = () => c && Share.share({ message: `${c.title} · ${c.artist}\n${c.link}` }).catch(() => {});
  return (
    <Modal visible={!!aberto} animationType="slide" onRequestClose={onFechar} statusBarTranslucent>
      <View style={[st.tela, { paddingTop: insets.top + 6, paddingBottom: insets.bottom + 8 }]}>
        <View style={st.topo}>
          <TouchableOpacity onPress={onFechar} style={st.icone} accessibilityLabel="Fechar os clipes">
            <Ionicons name="chevron-down" size={26} color="#fff" />
          </TouchableOpacity>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={st.topoT}>Clipes</Text>
            <Text style={st.topoS}>{fila.length > 1 && i != null ? `${i + 1} de ${fila.length}` : 'no YouTube'}</Text>
          </View>
          <TouchableOpacity onPress={passarNaTv} style={st.icone} accessibilityLabel="Passar na TV">
            <Ionicons name="tv-outline" size={22} color={OURO} />
          </TouchableOpacity>
          <TouchableOpacity onPress={abrirBluetooth} style={st.icone} accessibilityLabel="Ligar no Bluetooth (caixa de som, fone ou carro)">
            <Ionicons name="bluetooth" size={22} color={OURO} />
          </TouchableOpacity>
        </View>

        {/* O vídeo: player oficial do YouTube, sem nada nosso por cima. */}
        <View style={st.video}>{c ? <VideoYoutube videoId={c.videoId} onFim={proximo} /> : null}</View>

        {c ? (
          <View style={st.info}>
            <View style={{ flex: 1 }}>
              <Text style={st.titulo} numberOfLines={2}>{c.title}</Text>
              <Text style={st.artista} numberOfLines={1}>{c.artist}</Text>
            </View>
            <TouchableOpacity onPress={() => setPorNaColecao(c)} style={st.icone} accessibilityLabel="Pôr numa coleção de clipes">
              <Ionicons name={(state.clipesColecoes || []).some((k) => k.itens.some((x) => x.id === c.id)) ? 'albums' : 'albums-outline'} size={23} color={OURO} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => (curtido ? curtidos.delete(c.id) : curtidos.add(c.id), mexeu((x) => x + 1))}
              style={st.icone}
              accessibilityLabel={curtido ? 'Descurtir' : 'Curtir'}
            >
              <Ionicons name={curtido ? 'heart' : 'heart-outline'} size={24} color={curtido ? '#FF4D6D' : '#fff'} />
            </TouchableOpacity>
          </View>
        ) : null}

        <View style={st.controles}>
          <TouchableOpacity onPress={compartilhar} style={st.icone} accessibilityLabel="Compartilhar o clipe">
            <Ionicons name="share-social-outline" size={22} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => temAnterior && setI(i - 1)} disabled={!temAnterior} style={[st.pulo, !temAnterior && { opacity: 0.35 }]} accessibilityLabel="Clipe anterior">
            <Ionicons name="play-skip-back" size={26} color="#fff" />
          </TouchableOpacity>
          <View style={st.centro}>
            <Ionicons name="logo-youtube" size={30} color="#FF0000" />
          </View>
          <TouchableOpacity onPress={proximo} disabled={!temProximo} style={[st.pulo, !temProximo && { opacity: 0.35 }]} accessibilityLabel="Próximo clipe">
            <Ionicons name="play-skip-forward" size={26} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => c && Linking.openURL(c.link).catch(() => {})} style={st.icone} accessibilityLabel="Abrir no YouTube">
            <Ionicons name="open-outline" size={22} color="#fff" />
          </TouchableOpacity>
        </View>

        {fila.length > 1 ? (
          <View style={{ flex: 1, marginTop: 6 }}>
            <Text style={st.seguir}>A seguir</Text>
            <ScrollView contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 10 }}>
              {fila.map((x, k) => (
                <TouchableOpacity key={x.id} onPress={() => setI(k)} style={[st.item, k === i && st.itemOn]} accessibilityLabel={`Tocar ${x.title}`}>
                  <View style={st.mini}>{x.cover ? <Photo uri={x.cover} style={StyleSheet.absoluteFill} /> : null}</View>
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={[st.itemT, k === i && { color: OURO }]} numberOfLines={2}>{x.title}</Text>
                    <Text style={st.itemS} numberOfLines={1}>{x.artist}</Text>
                  </View>
                  {k === i ? <Ionicons name="musical-notes" size={18} color={OURO} /> : null}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        ) : null}
        <Text style={st.nota}>Clipe do YouTube, no player oficial. A propaganda que aparecer é do YouTube. Bluetooth leva só o som; para ver na TV, use Passar na TV.</Text>
        <PorNaColecao clipe={porNaColecao} onFechar={() => setPorNaColecao(null)} />
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#0B0D1A' },
  topo: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, marginBottom: 8 },
  topoT: { color: '#fff', fontWeight: '800', fontSize: 15 },
  topoS: { color: 'rgba(255,255,255,0.6)', fontSize: 11, marginTop: 1 },
  icone: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  video: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#000' },
  info: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 14 },
  titulo: { color: '#fff', fontWeight: '800', fontSize: 17 },
  artista: { color: OURO, fontSize: 13, marginTop: 3, fontWeight: '600' },
  controles: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 12 },
  pulo: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  centro: { width: 62, height: 62, borderRadius: 31, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1.5, borderColor: OURO, alignItems: 'center', justifyContent: 'center' },
  seguir: { color: '#fff', fontWeight: '800', fontSize: 14, paddingHorizontal: 16, marginBottom: 6 },
  item: { flexDirection: 'row', alignItems: 'center', padding: 8, borderRadius: 12, marginBottom: 6 },
  itemOn: { backgroundColor: 'rgba(245,197,66,0.12)' },
  mini: { width: 72, height: 40, borderRadius: 6, overflow: 'hidden', backgroundColor: '#222' },
  itemT: { color: '#fff', fontSize: 13, fontWeight: '700' },
  itemS: { color: 'rgba(255,255,255,0.6)', fontSize: 11, marginTop: 2 },
  fundo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 24 },
  caixa: { backgroundColor: '#161A2E', borderRadius: 20, padding: 18, borderWidth: 1, borderColor: 'rgba(245,197,66,0.35)' },
  caixaT: { color: '#fff', fontWeight: '800', fontSize: 16 },
  caixaS: { color: 'rgba(255,255,255,0.6)', fontSize: 12, marginTop: 2 },
  linha: { flexDirection: 'row', alignItems: 'center', paddingVertical: 9 },
  linhaT: { color: '#fff', fontWeight: '700', marginLeft: 10, flex: 1 },
  linhaS: { color: 'rgba(255,255,255,0.5)', fontSize: 12 },
  input: { flex: 1, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, color: '#fff' },
  criar: { marginLeft: 8, backgroundColor: OURO, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
  pronto: { alignSelf: 'flex-end', marginTop: 14, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  nota: { color: 'rgba(255,255,255,0.45)', fontSize: 10.5, textAlign: 'center', paddingHorizontal: 20, paddingTop: 6 },
});

// Músicas: "Minhas coleções de clipes". Toca a coleção inteira, um clipe atrás do outro.
export function MinhasColecoesClipes() {
  const { state, dispatch } = useStore();
  const [tocar, setTocar] = useState(null); // coleção aberta
  const cols = (state.clipesColecoes || []).filter((c) => c.itens.length);
  if (!cols.length) return null;
  return (
    <View style={{ marginTop: 8, marginBottom: 4 }}>
      <Text style={st2.h}>Minhas coleções de clipes</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 6 }}>
        {cols.map((c) => (
          <TouchableOpacity
            key={c.id}
            style={st2.card}
            onPress={() => setTocar(c)}
            onLongPress={() =>
              Alert.alert('Apagar coleção?', `"${c.nome}" (${c.itens.length} clipes). Os clipes continuam no YouTube.`, [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Apagar', style: 'destructive', onPress: () => dispatch({ type: 'CLIPES_COLECAO_APAGAR', colId: c.id }) },
              ])
            }
            delayLongPress={400}
            accessibilityLabel={`Tocar a coleção ${c.nome}, ${c.itens.length} clipes. Segure para apagar`}
          >
            <View style={st2.capa}>
              {c.itens[0].cover ? <Photo uri={c.itens[0].cover} style={StyleSheet.absoluteFill} /> : null}
              <View style={st2.play}>
                <Ionicons name="play" size={18} color="#0B0D1A" />
              </View>
            </View>
            <Text style={st2.nome} numberOfLines={1}>{c.nome}</Text>
            <Text style={st2.qt}>{c.itens.length} clipe{c.itens.length === 1 ? '' : 's'}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <ClipesPlayer fila={tocar ? tocar.itens : []} indice={tocar ? 0 : null} onFechar={() => setTocar(null)} />
    </View>
  );
}
const st2 = StyleSheet.create({
  h: { fontSize: 16, fontWeight: '800', color: '#1A1A1A' },
  card: { width: 170, marginRight: 10 },
  capa: { width: 170, height: 96, borderRadius: 12, overflow: 'hidden', backgroundColor: '#14120E', alignItems: 'center', justifyContent: 'center' },
  play: { width: 36, height: 36, borderRadius: 18, backgroundColor: OURO, alignItems: 'center', justifyContent: 'center' },
  nome: { fontWeight: '800', marginTop: 6, color: '#1A1A1A' },
  qt: { fontSize: 11, color: '#777' },
});
