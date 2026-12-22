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
import Floating, { AlcaMover } from './Floating';
import Brilho from './Brilho';

let WebView = null;
if (Platform.OS !== 'web') {
  try {
    WebView = require('react-native-webview').WebView;
  } catch (e) {}
}

const OURO = '#F5C542';
const SITE = 'realyz.com.br';

// Diário do clipe (para achar a pausa sozinha perto de 1 minuto na tela cheia): guarda os últimos
// acontecimentos do player e, quando o clipe para sem ninguém tocar, manda ao servidor
// (POST /app/erro, arquivo data/erros-app.log). No máximo 5 envios por abertura do app.
const diario = [];
const diarioT0 = Date.now();
export function anotarClipe(txt) {
  diario.push(`${((Date.now() - diarioT0) / 1000).toFixed(1)}s ${txt}`);
  if (diario.length > 80) diario.shift();
}
let diarioEnvios = 0;
function mandarDiario(motivo) {
  if (Platform.OS === 'web' || diarioEnvios >= 5) return;
  diarioEnvios += 1;
  try {
    const { API_URL } = require('../api');
    const { CURRENT_BUILD } = require('../updates');
    if (!API_URL) return;
    fetch(`${API_URL}/app/erro`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ build: CURRENT_BUILD, aparelho: `${Platform.constants && Platform.constants.Model} Android ${Platform.Version}`, texto: `clipe-diag ${motivo}\n${diario.join('\n')}` }),
    }).catch(() => {});
  } catch (e) {}
}

// Vídeo do YouTube pela API oficial do player (IFrame API): avisa quando o clipe acaba.
// Onde cada clipe parou (segundos): minimizou ou trocou de player, volta do mesmo ponto.
const parouEm = new Map();
function VideoYoutube({ videoId, onFim, suspenso = false }) {
  const fim = useRef(onFim);
  fim.current = onFim;
  const [inicio, setInicio] = useState(() => Math.max(0, Math.floor(parouEm.get(videoId) || 0)));
  // Celular: travou (imagem parada, carregando sem fim, erro do player, o Android matou o navegador
  // de dentro do app para liberar memória): recarrega o clipe do ponto onde parou. No máximo 3 vezes
  // em 2 min, para não ficar num vai e volta se a internet caiu de vez.
  const [geracao, setGeracao] = useState(0);
  const [semPagina, setSemPagina] = useState(false); // a página do clipe no site não abriu: usa o HTML solto
  const tocando = useRef(false);
  const recargas = useRef([]);
  const recarregar = () => {
    const agora = Date.now();
    recargas.current = recargas.current.filter((t) => agora - t < 120000);
    if (recargas.current.length >= 3) return;
    recargas.current.push(agora);
    setInicio(Math.max(0, Math.floor(parouEm.get(videoId) || 0)));
    setGeracao((g) => g + 1);
  };
  // Clipe tocando: o "abrir Lotus" (microfone sempre ouvindo) desliga. Sem isso ele ouvia o próprio
  // clipe, achava que chamaram a Lotus (abria a caixa com o teclado) e o microfone pausava o vídeo.
  require('../somAberto').useSomAberto(true);
  const frame = useRef(null);
  const web = useRef(null);
  // Pausa que não foi a pessoa: o Android tira o som do vídeo por um instante (notificação, outro app
  // tocando um som) e o player do YouTube pausa e não volta. Se ninguém tocou no vídeo pouco antes,
  // o Realyz dá play de novo (no máximo 4 vezes por minuto, para não brigar com ninguém).
  const ultimoToque = useRef(0);
  const voltas = useRef([]);
  const devoVoltar = () => {
    const agora = Date.now();
    if (agora - ultimoToque.current < 2500) return false; // foi a pessoa que pausou
    // No celular, app escondido não volta (lá o clipe para de propósito). No site, aba escondida ou
    // outra janela na frente VOLTA: o navegador/YouTube pausa sozinho ao trocar de aba.
    try {
      if (Platform.OS !== 'web' && require('react-native').AppState.currentState !== 'active') return false;
    } catch (e) {}
    voltas.current = voltas.current.filter((t) => agora - t < 60000);
    if (voltas.current.length >= 4) return false;
    voltas.current.push(agora);
    return true;
  };
  // Celular: pausou sem a pessoa tocar -> tenta dar play de novo com calma, por até ~2 min
  // (0,7 s, 2 s, 4 s, 8 s, 15 s e depois a cada 30 s). Antes eram 4 tentativas seguidas: se a
  // notificação ou o outro app ainda estava com o som, as 4 acabavam em segundos e o clipe ficava parado.
  // Para quando o clipe volta a tocar, quando a pessoa toca na tela ou quando o app sai da frente.
  const retomada = useRef(null);
  const pararRetomada = () => {
    if (retomada.current) clearTimeout(retomada.current);
    retomada.current = null;
  };
  const retomar = () => {
    if (retomada.current || Date.now() - ultimoToque.current < 2500) return;
    const esperas = [700, 2000, 4000, 8000, 15000, 30000, 30000, 30000];
    let k = 0;
    const passo = () => {
      retomada.current = null;
      try {
        if (require('react-native').AppState.currentState !== 'active') return;
      } catch (e) {}
      try {
        web.current && web.current.injectJavaScript('try{window.__p&&window.__p.playVideo()}catch(e){};true;');
      } catch (e) {}
      k += 1;
      if (k < esperas.length) retomada.current = setTimeout(passo, esperas[k]);
    };
    retomada.current = setTimeout(passo, esperas[0]);
  };
  useEffect(() => pararRetomada, []);
  useEffect(() => {
    anotarClipe(`player abriu ${videoId} (g${geracao}, início ${inicio}s)`);
    let sub = null;
    if (Platform.OS !== 'web') {
      try {
        sub = require('react-native').AppState.addEventListener('change', (st) => anotarClipe(`app ${st}`));
      } catch (e) {}
    }
    return () => {
      anotarClipe(`player fechou ${videoId}`);
      sub && sub.remove && sub.remove();
    };
  }, [videoId, geracao]);
  // Site: o MESMO player do YouTube toca a fila inteira (troca o clipe com loadVideoById). Criar um
  // player novo a cada clipe fazia o navegador segurar o próximo enquanto a aba do Realyz estava
  // escondida: a música só começava quando a pessoa voltava para a aba.
  const [srcInicial] = useState(() => ({ videoId, auto: suspenso ? 0 : 1 }));
  const noPlayer = useRef(videoId); // clipe que está carregado no player
  const suspensoRef = useRef(suspenso);
  suspensoRef.current = suspenso;
  const mandar = (func, args = []) => {
    try {
      frame.current && frame.current.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
    } catch (e) {}
  };
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    if (suspenso) return void mandar('pauseVideo'); // comercial do Realyz por cima: o clipe espera
    if (noPlayer.current !== videoId) {
      noPlayer.current = videoId;
      mandar('loadVideoById', [{ videoId, startSeconds: Math.max(0, Math.floor(parouEm.get(videoId) || 0)) }]);
    } else mandar('playVideo');
  }, [videoId, suspenso]);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    // No site: o iframe do YouTube manda o estado do player por mensagem (0 = acabou).
    const ouvir = (ev) => {
      if (!/youtube(-nocookie)?\.com$/.test(String(ev.origin || '').replace(/^https?:\/\/(www\.)?/, ''))) return;
      try {
        const d = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data;
        // Player pronto: se não tem comercial por cima, toca (o primeiro clipe pode ter vindo com o comercial).
        if (d && d.event === 'onReady' && !suspensoRef.current) mandar('playVideo');
        const estado = d && (d.event === 'onStateChange' ? d.info : d.info && d.info.playerState);
        if (d && d.info && typeof d.info.currentTime === 'number') parouEm.set(videoId, d.info.currentTime);
        if (estado === 0) (parouEm.delete(videoId), fim.current && fim.current());
        if (estado === 2 && !suspensoRef.current && devoVoltar())
          setTimeout(() => {
            try {
              frame.current.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'playVideo', args: [] }), '*');
            } catch (e) {}
          }, 700);
      } catch (e) {}
    };
    // Clique dentro do iframe não chega na página; o foco indo para o iframe avisa que a pessoa mexeu.
    // Trocar de aba ou de janela (Alt+Tab) também tira o foco da página: aí não foi a pessoa mexendo
    // no vídeo, então não conta como toque (senão a pausa automática que vem logo depois não voltava).
    const foco = () =>
      setTimeout(() => {
        if (document.visibilityState === 'hidden' || (typeof document.hasFocus === 'function' && !document.hasFocus())) return;
        if (frame.current && document.activeElement === frame.current) ultimoToque.current = Date.now();
      }, 0);
    // Voltou para a aba/janela e o clipe ficou pausado sem a pessoa pausar: toca de novo.
    let pausadoSozinho = false;
    const ouvirPausa = (ev) => {
      try {
        const d = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data;
        const estado = d && (d.event === 'onStateChange' ? d.info : d.info && d.info.playerState);
        if (estado === 2) pausadoSozinho = Date.now() - ultimoToque.current >= 2500;
        else if (estado === 1) pausadoSozinho = false;
      } catch (e) {}
    };
    const voltou = () => {
      if (document.visibilityState !== 'visible' || !pausadoSozinho) return;
      try {
        frame.current.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'playVideo', args: [] }), '*');
      } catch (e) {}
    };
    window.addEventListener('message', ouvir);
    window.addEventListener('message', ouvirPausa);
    window.addEventListener('blur', foco);
    document.addEventListener('visibilitychange', voltou);
    window.addEventListener('focus', voltou);
    return () => (
      window.removeEventListener('message', ouvir),
      window.removeEventListener('message', ouvirPausa),
      window.removeEventListener('blur', foco),
      document.removeEventListener('visibilitychange', voltou),
      window.removeEventListener('focus', voltou)
    );
  }, [videoId]);
  if (Platform.OS === 'web') {
    const origem = typeof window !== 'undefined' ? window.location.origin : `https://${SITE}`;
    const src = `https://www.youtube.com/embed/${encodeURIComponent(srcInicial.videoId)}?autoplay=${srcInicial.auto}&playsinline=1&rel=0&modestbranding=1&fs=0&enablejsapi=1${inicio ? `&start=${inicio}` : ''}&origin=${encodeURIComponent(origem)}`;
    return React.createElement('iframe', {
      ref: frame,
      src,
      // Sem a tela cheia do próprio YouTube (o botão dele confundia com o nosso): a tela cheia é a do Realyz.
      allow: 'autoplay; encrypted-media; picture-in-picture',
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
  // Celular: o player roda numa página de verdade do realyz.com.br (public/clipe-app.html). Com o HTML
  // solto (sem endereço), o YouTube parava de mandar o vídeo depois do primeiro pedaço (perto de 1 min)
  // e o clipe pausava sozinho. Se a página não abrir (sem internet no site), volta para o HTML solto.
  const pagina = `https://${SITE}/clipe-app.html?v=${encodeURIComponent(videoId)}&t=${inicio}`;
  // Vigia (a cada 2 s): manda o ponto do clipe; tocando com a imagem parada por 24 s (depois do
  // começo, onde pode estar a propaganda do YouTube) ou carregando por 20 s, avisa "travou".
  const html = `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;background:#000}#p{width:100%;height:100%}</style></head><body><div id="p"></div>
<script src="https://www.youtube.com/iframe_api"></script>
<script>
function rn(m){try{window.ReactNativeWebView&&window.ReactNativeWebView.postMessage(m);}catch(x){}}
function onYouTubeIframeAPIReady(){window.__p=new YT.Player('p',{videoId:${JSON.stringify(videoId)},width:'100%',height:'100%',playerVars:{autoplay:1,playsinline:1,rel:0,modestbranding:1,fs:0,start:${inicio}},
events:{onReady:function(e){var ult=-1,preso=0,carregando=0;setInterval(function(){try{var p=e.target,t=p.getCurrentTime(),s=p.getPlayerState();rn('t:'+t);
if(s===1&&t>1){preso=Math.abs(t-ult)<0.3?preso+2:0;}else preso=0;ult=t;
carregando=s===3?carregando+2:0;
if(preso>=24||carregando>=20){preso=0;carregando=0;rn('travou');}}catch(x){}},2000);},
onError:function(e){rn('erro:'+e.data);},
onStateChange:function(e){rn('estado:'+e.data);if(e.data===0)rn('fim');if(e.data===1)rn('tocando');if(e.data===2)rn('pausa');}}});}
document.addEventListener('visibilitychange',function(){rn('pagina:'+document.visibilityState);});
window.addEventListener('blur',function(){rn('pagina:sem-foco');});
window.addEventListener('pagehide',function(){rn('pagina:escondida');});
</script></body></html>`;
  return (
    <View style={{ flex: 1 }} onTouchStart={() => ((ultimoToque.current = Date.now()), pararRetomada())}>
    <WebView
      ref={web}
      key={`${videoId}-${geracao}`}
      onRenderProcessGone={() => (anotarClipe('navegador do clipe caiu'), mandarDiario('navegador caiu'), recarregar())}
      onContentProcessDidTerminate={() => (anotarClipe('navegador do clipe caiu (ios)'), recarregar())}
      source={semPagina ? { html, baseUrl: `https://${SITE}` } : { uri: pagina }}
      onHttpError={() => !semPagina && (anotarClipe('página do clipe não abriu'), setSemPagina(true))}
      onError={() => !semPagina && (anotarClipe('página do clipe com erro'), setSemPagina(true))}
      style={{ flex: 1, backgroundColor: '#000' }}
      allowsInlineMediaPlayback
      mediaPlaybackRequiresUserAction={false}
      allowsFullscreenVideo={false}
      javaScriptEnabled
      onMessage={(e) => {
        const m = String(e.nativeEvent.data || '');
        if (m.startsWith('t:')) return void parouEm.set(videoId, parseFloat(m.slice(2)) || 0);
        if (m !== 'tocando' && m !== 'pausa' && m !== 'fim') anotarClipe(`yt ${m} em ${Math.round(parouEm.get(videoId) || 0)}s`);
        if (m === 'pausa') {
          const toque = Date.now() - ultimoToque.current;
          anotarClipe(`pausa em ${Math.round(parouEm.get(videoId) || 0)}s (último toque há ${Math.round(toque / 1000)}s)`);
          // Pausou sem a pessoa tocar: manda o diário daqui a 10 s (já com o que a retomada fez).
          if (toque > 2500) setTimeout(() => mandarDiario('pausou sozinho'), 10000);
        }
        if (m === 'fim') (parouEm.delete(videoId), fim.current && fim.current());
        if (m === 'travou') return void recarregar();
        if (m.startsWith('erro:')) {
          // 100/101/150: o vídeo saiu do ar ou o dono não deixa tocar fora do YouTube: passa para o próximo.
          // Outros (5 = falha do player): recarrega do mesmo ponto.
          const cod = Number(m.slice(5));
          if (cod === 100 || cod === 101 || cod === 150) return void (fim.current && fim.current());
          return void setTimeout(recarregar, 1500);
        }
        if (m === 'tocando') return void ((tocando.current = true), pararRetomada());
        if (m === 'pausa') {
          tocando.current = false;
          // Pausou sozinho: tenta o play; se em 5 s não voltou, faz o "segundo play" de verdade
          // (recarrega o player do mesmo ponto, que pede o resto do vídeo ao YouTube de novo).
          if (Date.now() - ultimoToque.current > 2500) {
            const desde = Date.now();
            setTimeout(() => {
              if (!tocando.current && ultimoToque.current < desde) (anotarClipe('não voltou: recarrega do mesmo ponto'), recarregar());
            }, 5000);
          }
          return void retomar();
        }
      }}
    />
    </View>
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

// O que se guarda de um clipe (coleções e favoritos): só o link e a apresentação. Sem capa, a do YouTube.
const doClipe = (c) => ({
  id: c.id,
  videoId: c.videoId,
  title: c.title,
  artist: c.artist,
  cover: c.cover || (c.videoId ? `https://i.ytimg.com/vi/${c.videoId}/hqdefault.jpg` : null),
  link: c.link || (c.videoId ? `https://www.youtube.com/watch?v=${c.videoId}` : null),
});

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
            <TouchableOpacity onPress={criar} style={[st.criar, !nova.trim() && { opacity: 0.4 }]} disabled={!nova.trim()}><Brilho radius={12} />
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

// ---------- Clipes abertos (um player só para o app todo) ----------
// Qualquer tela abre os clipes com abrirClipes(fila, indice); quem mostra é o ClipesFloat (na raiz).
let aberto = { fila: [], indice: null, n: 0 };
const ouvintes = new Set();
const avisar = () => ouvintes.forEach((f) => f(aberto));
export function abrirClipes(fila, indice = 0) {
  if (!fila || !fila[indice]) return;
  // Um player só no app: o clipe entra no lugar da música/rádio e da TV ao vivo (as bolinhas saem do topo).
  try {
    const r = require('../radio');
    if (r.radioNow().status !== 'parado') r.stopRadio();
  } catch (e) {}
  try {
    require('../tv').stopTv();
  } catch (e) {}
  aberto = { fila, indice, n: aberto.n + 1 };
  avisar();
}
// Põe mais clipes no fim da fila aberta, sem mexer no que está tocando (a fila que não acaba).
function acrescentarClipes(novos) {
  if (!novos || !novos.length || aberto.indice == null) return;
  const ja = new Set(aberto.fila.map((c) => c.videoId));
  const add = novos.filter((c) => c && c.videoId && !ja.has(c.videoId));
  if (!add.length) return;
  aberto = { ...aberto, fila: [...aberto.fila, ...add] };
  avisar();
}
export function fecharClipes() {
  try {
    require('../web/janelaPorCima').fecharDestaque('clipe');
  } catch (e) {}
  if (!aberto.fila.length && aberto.indice == null) return; // nada aberto: não mexe
  aberto = { fila: [], indice: null, n: aberto.n + 1 };
  avisar();
}
// Avisa quando um clipe abre ou fecha (a live minimizada fecha quando um clipe entra).
export const onClipesAbertos = (fn) => (ouvintes.add(fn), () => ouvintes.delete(fn));
function useClipesAbertos() {
  const [c, setC] = useState(aberto);
  useEffect(() => {
    ouvintes.add(setC);
    return () => ouvintes.delete(setC);
  }, []);
  return c;
}

// Compatível com quem ainda usa <ClipesPlayer fila indice onFechar />: só abre no player do app.
export default function ClipesPlayer({ fila = [], indice = null }) {
  useEffect(() => {
    if (indice != null) abrirClipes(fila, indice);
  }, [indice, fila]);
  return null;
}

// ---------- Comercial nosso antes do clipe (quem não é Premium) ----------
// Fica ANTES do vídeo, no nosso espaço (o vídeo do YouTube ainda nem abriu): nunca por cima dele.
const COMERCIAIS = [
  { icone: 'musical-notes', titulo: 'Realyz Premium', texto: 'Música sem propaganda, em qualquer lugar. 3 meses grátis.', botao: 'Assine já', musicas: true },
  { icone: 'construct-outline', titulo: 'Precisou? Acha na hora.', texto: 'Eletricista, diarista, mecânico: o profissional certo perto de você, no Realyz.' },
  { icone: 'bag-handle-outline', titulo: 'Loja e Comida no Realyz', texto: 'Compre e peça sem sair do app. Frete na hora, pagamento seguro.' },
];
let comercialVez = 0;
let clipesDesdeComercial = 99; // o primeiro clipe já vem com o comercial
const COMERCIAL_S = 5;

function ComercialRealyz({ onFim, grande }) {
  const { dispatch } = useStore();
  const [c] = useState(() => COMERCIAIS[comercialVez++ % COMERCIAIS.length]);
  const [falta, setFalta] = useState(COMERCIAL_S);
  useEffect(() => {
    if (falta <= 0) return onFim();
    const t = setTimeout(() => setFalta((x) => x - 1), 1000);
    return () => clearTimeout(t);
  }, [falta]);
  return (
    <View style={st.com}>
      <Text style={st.comMarca}>REALYZ</Text>
      <Ionicons name={c.icone} size={grande ? 40 : 24} color={OURO} style={{ marginTop: grande ? 10 : 4 }} />
      <Text style={[st.comT, grande && { fontSize: 20 }]} numberOfLines={1}>{c.titulo}</Text>
      <Text style={[st.comS, grande && { fontSize: 14 }]} numberOfLines={2}>{c.texto}</Text>
      {c.musicas ? (
        <TouchableOpacity onPress={() => (fecharClipes(), require('../music').irParaMusicas(dispatch))} style={st.comBtn} accessibilityLabel={c.botao}><Brilho radius={14} />
          <Text style={st.comBtnT}>{c.botao}</Text>
        </TouchableOpacity>
      ) : null}
      {/* Sem pular: quem não é Premium assiste o comercial inteiro. */}
      <View style={st.comPular} accessibilityLabel={`O clipe começa em ${falta} segundos`}>
        <Text style={st.comPularT}>{`O clipe começa em ${falta}`}</Text>
      </View>
    </View>
  );
}

// ---------- O player de clipes: janelinha (como a TV ao vivo) ou tela grande ----------
// Janelinha: segure e arraste para qualquer canto; a moldura dourada e o nome Realyz ficam em volta.
// Tela grande: a fila "A seguir", coleções, curtir e compartilhar.
export function ClipesFloat({ bottom = 150 }) {
  const ab = useClipesAbertos();
  const insets = useSafeAreaInsets();
  const { useWindowDimensions } = require('react-native');
  const win = useWindowDimensions();
  const [i, setI] = useState(null);
  const [grande, setGrande] = useState(false);
  const [mini, setMini] = useState(false); // minimizado: bolinha dourada (o clipe pausa e volta do mesmo ponto)
  const [parado, setParado] = useState(false); // saiu do app: o clipe para; o play continua de onde estava
  useEffect(() => {
    const { AppState } = require('react-native');
    // Só quando o app sai da frente de verdade ('background'). O 'inactive' (aviso do sistema, a
    // tela quase apagando, a cortina de notificações) não para mais o clipe.
    // No computador (site) não para: trocar de aba ou de site deixa o clipe tocando em segundo plano.
    // Diário de 17 e 18/12 (Galaxy A31): o YouTube NUNCA pausou. Quem parou foi o próprio Realyz: o
    // Android avisou 'background' por um instante (com o celular quase sem memória) e o app desligava o
    // clipe na hora, sem a pessoa ter saído. Agora: só para se continuar fora por 2 s; e se o app voltar
    // para a frente em até 20 s, o clipe volta a tocar sozinho do mesmo ponto (sem precisar tocar).
    if (Platform.OS === 'web') return undefined;
    let espera = null;
    let paradoEm = 0;
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'background') {
        if (espera) return;
        espera = setTimeout(() => {
          espera = null;
          if (AppState.currentState === 'background') {
            paradoEm = Date.now();
            anotarClipe('app fora há 2 s: para o clipe');
            setParado(true);
          }
        }, 2000);
      } else if (st === 'active') {
        if (espera) {
          clearTimeout(espera);
          espera = null;
          anotarClipe('app voltou rápido: o clipe segue');
        }
        if (paradoEm && Date.now() - paradoEm < 20000) {
          anotarClipe('app voltou em menos de 20 s: o clipe volta a tocar');
          setParado(false);
        }
        paradoEm = 0;
      }
    });
    return () => (espera && clearTimeout(espera), sub.remove());
  }, []);
  const [comercial, setComercial] = useState(false);
  const [, mexeu] = useState(0);
  const [porNaColecao, setPorNaColecao] = useState(null);
  const [areaCheia, setAreaCheia] = useState(null); // tamanho real da tela cheia (sem as barras do Android)
  const { state, dispatch } = useStore();
  const fila = ab.fila;
  // A bolinha da música minimizada ocupa o lugar em cima da logo: o clipe minimizado fica ao lado.
  const FP = require('./FloatPlayers');
  const musicaNaBolinha = FP.useMusicBolinha();
  const desk = Platform.OS === 'web' && win.width >= 900;
  // Tela cheia do Realyz: deitar o celular ou o nosso botão (o do YouTube fica desligado: no Android
  // ele travava o app ao voltar para a janela). No app gira SÓ o player: a página fica em pé atrás.
  // No site pelo celular, deitar também abre a tela cheia (a página fica escondida atrás); levantou,
  // volta à janelinha. No computador, só pelo botão (tela cheia do navegador).
  const PIP = require('../pip');
  const clipeNaJanela = ab.indice != null && !!fila[ab.indice] && !mini && !grande;
  const rotSite = PIP.useVideoRotate(Platform.OS === 'web' && clipeNaJanela, { celularNoSite: true });
  const rotCel = PIP.useGiroSoDoClipe(Platform.OS !== 'web' && clipeNaJanela);
  const rot = Platform.OS === 'web' ? rotSite : rotCel;
  // Diário: o que muda na janela do clipe (tela cheia, minimizado, parado pelo app...).
  useEffect(() => {
    if (ab.indice == null) return;
    anotarClipe(`janela: cheia=${!!rot.full} mini=${mini} parado=${parado} grande=${grande} comercial=${comercial}`);
    if (parado) setTimeout(() => mandarDiario('o app parou o clipe'), 1500);
  }, [!!rot.full, mini, parado, grande, comercial]);
  useEffect(() => {
    setI(ab.indice);
    setGrande(false);
    setMini(false);
    setParado(false);
  }, [ab.n]);
  // Um som de cada vez: abriu um clipe, para a prévia, pausa a música e fecha a TV ao vivo.
  useEffect(() => {
    if (ab.indice == null) return;
    try {
      require('./MusicaExterna').pararPrevia();
      const { radioNow } = require('../radio');
      const n = radioNow();
      if (n.radio && n.status !== 'parado' && n.status !== 'pausado') require('./RadioKit').pauseRadio();
      const tv = require('../tv');
      if (tv.tvNow().channel) tv.stopTv();
    } catch (e) {}
  }, [ab.n]);
  // A cada clipe novo: o comercial nosso entra antes (o 1º e depois a cada 3 clipes), menos no Premium.
  useEffect(() => {
    if (i == null) return;
    let premium = false;
    try {
      premium = require('../music').planInfo().on;
    } catch (e) {}
    clipesDesdeComercial += 1;
    // Site com a aba escondida (a pessoa em outra aba): ninguém veria o comercial e o navegador atrasa
    // a contagem. Ele fica para o próximo clipe com a aba à vista.
    const abaEscondida = Platform.OS === 'web' && typeof document !== 'undefined' && document.visibilityState === 'hidden';
    if (!premium && clipesDesdeComercial >= 3 && !abaEscondida) {
      clipesDesdeComercial = 0;
      setComercial(true);
    } else setComercial(false);
  }, [i]);
  useEffect(() => setParado(false), [i]);
  // Clipe do YouTube tocando: a tela não apaga sozinha (com a tela apagada o Android pausa o clipe,
  // como no app do YouTube). Pausou, minimizou, fechou ou saiu do app: a tela volta a apagar normal.
  // Música, rádio e TV do Realyz não precisam: tocam com a tela apagada.
  const telaAcesa = i != null && !!fila[i] && !mini && !parado;
  useEffect(() => {
    if (!telaAcesa) return undefined;
    let KA = null;
    try {
      KA = require('expo-keep-awake');
      KA.activateKeepAwakeAsync('realyz-clipe').catch(() => {});
    } catch (e) {}
    return () => {
      try {
        KA && KA.deactivateKeepAwake('realyz-clipe');
      } catch (e) {}
    };
  }, [telaAcesa]);
  // Aba do navegador: "▶ nome do clipe" enquanto ele está aberto tocando.
  const tituloClipe = i != null && fila[i] && !mini && !parado ? `${fila[i].title}${fila[i].artist ? ` · ${fila[i].artist}` : ''}` : null;
  useEffect(() => {
    require('../tituloAba').tocandoNaAba('clipe', tituloClipe);
    return () => require('../tituloAba').tocandoNaAba('clipe', null);
  }, [tituloClipe]);
  // Fila que não acaba: começou a tocar o ÚLTIMO clipe, já busca os próximos (mesmo artista e estilo,
  // sem repetir), para quando ele acabar o seguinte já estar na fila e o player nunca parar.
  // O comercial do Realyz continua contando a cada 3 clipes, também nos que entram assim.
  // Sem internet ou sem resposta: usa as sugestões que já estão no aparelho.
  const buscandoMais = useRef(null);
  const [esperandoMais, setEsperandoMais] = useState(false);
  useEffect(() => {
    if (esperandoMais && i != null && i < fila.length - 1) (setEsperandoMais(false), setI(i + 1));
  }, [esperandoMais, fila.length]);
  useEffect(() => setEsperandoMais(false), [ab.n]);
  const tocados = useRef(new Set());
  useEffect(() => {
    if (i == null || !fila[i]) return;
    tocados.current.add(fila[i].videoId);
    if (i < fila.length - 1 || buscandoMais.current === fila.length) return;
    buscandoMais.current = fila.length;
    const atual = fila[i];
    const excluir = [...new Set([...tocados.current, ...fila.map((x) => x.videoId)])];
    const reserva = () => {
      try {
        const s = require('../music').sugestoesGuardadas();
        return ((s && s.youtube) || []).filter((x) => !excluir.includes(x.videoId));
      } catch (e) {
        return [];
      }
    };
    require('../music')
      .maisClipesExternos({ artista: atual.artist || '', estilo: atual.estilo || '', excluir })
      .then((r) => {
        const novos = ((r && r.youtube) || []).filter((x) => !excluir.includes(x.videoId));
        acrescentarClipes(novos.length ? novos : reserva());
      })
      .catch(() => acrescentarClipes(reserva()))
      .finally(() => {
        // Nada veio: deixa tentar de novo no próximo clipe que tocar.
        if (aberto.fila.length === fila.length) buscandoMais.current = null;
      });
  }, [i, fila.length]);
  useEffect(() => {
    tocados.current = new Set();
    buscandoMais.current = null;
  }, [ab.n]);
  const c = i != null ? fila[i] : null;
  if (!c) return null;
  const temAnterior = i > 0;
  const temProximo = i < fila.length - 1;
  // Último clipe acabou e os próximos ainda estão chegando: espera e segue sozinho quando chegarem.
  const proximo = () => (temProximo ? setI(i + 1) : setEsperandoMais(true));
  // Computador: o clipe vai para a janelinha por cima de tudo (outras abas, outros programas).
  // Aqui no site ele vira a bolinha; fechou a janelinha, volta para cá do mesmo ponto.
  const destacarClipe = () => {
    const J = require('../web/janelaPorCima');
    // A fila ao vivo: os clipes que entram no fim (fila sem fim) também tocam na janelinha.
    const lista = () => aberto.fila;
    let k = i;
    J.destacar({
      tipo: 'clipe',
      largura: 480,
      altura: 304,
      montar: (doc, w) => {
        const topo = J.el(doc, 'div', 'topo');
        const nome = J.el(doc, 'span', 'nome');
        const prox = J.el(doc, 'button', 'b', '⏭');
        const voltar = J.el(doc, 'button', 'b ouro', '⤓');
        prox.title = 'Próximo clipe';
        voltar.title = 'Voltar para o site';
        topo.append(J.el(doc, 'span', 'marca', 'Realyz'), nome, prox, voltar);
        const caixa = J.el(doc, 'div', 'video');
        const fr = doc.createElement('iframe');
        fr.allow = 'autoplay; encrypted-media';
        caixa.append(fr);
        doc.body.append(topo, caixa);
        const origem = window.location.origin;
        const carregar = () => {
          const c = lista()[k];
          nome.textContent = `${c.title}${c.artist ? ` · ${c.artist}` : ''}`;
          prox.style.visibility = k < lista().length - 1 ? 'visible' : 'hidden';
          const ini = Math.max(0, Math.floor(parouEm.get(c.videoId) || 0));
          // A janelinha é uma página sem endereço: o YouTube direto nela dava "Erro 153" (não sabia de
          // qual site vinha). O clipe toca na nossa página /clipe-janela.html, que se identifica.
          fr.src = `${origem}/clipe-janela.html?v=${encodeURIComponent(c.videoId)}${ini ? `&t=${ini}` : ''}`;
        };
        let esperando = null;
        const seguir = () => {
          if (k >= lista().length - 1) {
            // Último acabou e os próximos ainda estão chegando: espera (até 1 min) e segue sozinho.
            if (esperando) return;
            let n = 0;
            esperando = w.setInterval(() => {
              if (k < lista().length - 1 || ++n > 30) {
                w.clearInterval(esperando);
                esperando = null;
                if (k < lista().length - 1) seguir();
              }
            }, 2000);
            return;
          }
          k += 1;
          setI(k);
          carregar();
        };
        const ouvir = (ev) => {
          if (ev.origin !== origem || ev.source !== fr.contentWindow) return;
          const d = ev.data;
          if (!d || d.realyz !== 'clipe') return;
          const c = lista()[k];
          if (d.ev === 'tempo' && typeof d.t === 'number') parouEm.set(c.videoId, d.t);
          if (d.ev === 'fim') (parouEm.delete(c.videoId), seguir());
        };
        w.addEventListener('message', ouvir);
        prox.onclick = seguir;
        voltar.onclick = () => J.fecharDestaque('clipe');
        carregar();
        return () => w.removeEventListener('message', ouvir);
      },
      aoFechar: () => {
        setI(k);
        setMini(false);
      },
    }).then((ok) => ok && setMini(true));
  };
  const podeDestacar = require('../web/janelaPorCima').podeDestacar();
  // Favorito fica salvo na conta (coleção "Favoritos": link, capa, nome e artista; o vídeo não).
  const favs = (state.clipesColecoes || []).find((k) => k.id === 'fav');
  const curtido = !!favs && favs.itens.some((x) => x.id === c.id);
  const favoritar = () => dispatch({ type: 'CLIPES_FAVORITO', clipe: doClipe(c) });
  // Fora do Realyz (WhatsApp...): o link do Realyz, com o cartão do clipe e o nosso player.
  const compartilharFora = () => {
    const nosso = require('../compartilhar').linkClipe(c);
    Share.share({ message: `${c.title}${c.artist ? ` · ${c.artist}` : ''}\nAssista no Realyz: ${nosso || c.link}` }).catch(() => {});
  };
  // Compartilhar: o cartão do clipe nos Registros ou no feed (abre no player do Realyz; o som não sai
  // do clipe). Artista com músicas no Realyz ganha o botão "Ouvir no Realyz" no cartão.
  const compartilhar = () => {
    const link = { url: c.link, title: c.title, artist: c.artist, image: c.cover || null, site: 'youtube.com', clipe: true };
    const nome = state.user ? state.user.name : 'Você';
    Alert.alert('Compartilhar o clipe', 'Vai como um cartão: quem tocar assiste no Realyz.', [
      { text: 'Nos meus Registros', onPress: () => (dispatch({ type: 'PUBLISH_STORY', item: { id: 'clp' + Date.now(), text: '', link, time: 'agora', views: 0, at: Date.now() } }), Alert.alert('Publicado nos Registros ✅', 'O clipe fica nos seus Registros por 24 horas.')) },
      { text: 'No Início (feed)', onPress: () => (dispatch({ type: 'POST_PUBLISH', post: { id: 'clp' + Date.now(), text: '', image: null, link, likes: 0, comments: 0, time: 'agora', author: nome } }), Alert.alert('Publicado no Início ✅')) },
      { text: 'Outros apps', onPress: compartilharFora },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  };
  const naColecao = (state.clipesColecoes || []).some((k) => k.id !== 'fav' && k.itens.some((x) => x.id === c.id));
  const video =
    Platform.OS === 'web' && !parado ? (
      // Site: o player do YouTube fica sempre montado (o comercial entra por cima e o clipe espera).
      <View style={{ flex: 1 }}>
        <VideoYoutube videoId={c.videoId} onFim={proximo} suspenso={comercial} />
        {comercial ? (
          <View style={StyleSheet.absoluteFill}>
            <ComercialRealyz key={`c${i}-${ab.n}`} grande={grande} onFim={() => setComercial(false)} />
          </View>
        ) : null}
      </View>
    ) : comercial ? (
    <ComercialRealyz key={`c${i}-${ab.n}`} grande={grande} onFim={() => setComercial(false)} />
  ) : parado ? (
    <TouchableOpacity onPress={() => setParado(false)} activeOpacity={0.9} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#000' }} accessibilityLabel={`Tocar ${c.title}`}>
      {c.cover ? <Photo uri={c.cover} style={[StyleSheet.absoluteFill, { opacity: 0.7 }]} /> : null}
      <View style={st.bolaPlay2}>
        <Ionicons name="play" size={26} color="#0B0D1A" style={{ marginLeft: 3 }} />
      </View>
    </TouchableOpacity>
  ) : (
    <VideoYoutube videoId={c.videoId} onFim={proximo} />
  );

  if (rot.full && !mini && !grande) {
    // Celular: o app continua em pé; o player deitado ocupa a tela, girado para o lado do celular.
    const girado = Platform.OS !== 'web';
    const lado = Math.max(14, insets.top, insets.bottom); // entalhe da câmera fica num dos lados
    const W = (areaCheia && areaCheia.w) || win.width;
    const H = (areaCheia && areaCheia.h) || win.height;
    const caixa = girado
      ? {
          position: 'absolute',
          width: H,
          height: W,
          left: (W - H) / 2,
          top: (H - W) / 2,
          backgroundColor: '#000',
          transform: [{ rotate: `${rot.angulo}deg` }],
        }
      : { flex: 1, backgroundColor: '#000' };
    return (
      <Floating full place={{ right: 10, bottom }} style={{ backgroundColor: '#000' }}>
        <View
          style={{ flex: 1, backgroundColor: '#000', overflow: 'hidden' }}
          onLayout={(e) => {
            const { width: w, height: h } = e.nativeEvent.layout;
            if (w && h && (!areaCheia || areaCheia.w !== w || areaCheia.h !== h)) setAreaCheia({ w, h });
          }}
        >
        <View style={caixa}>
        <View style={[st.cheiaBarra, girado ? { paddingLeft: lado, paddingRight: lado } : { paddingLeft: Math.max(14, insets.left), paddingRight: Math.max(14, insets.right) }]}>
          <Text style={st.janMarca}>Realyz</Text>
          <Text style={[st.janNome, { fontSize: 14 }]} numberOfLines={1}>{comercial ? 'Comercial' : c.title}</Text>
          {/* Favoritar também na tela cheia (o mesmo coração do player grande). */}
          <TouchableOpacity
            onPress={favoritar}
            style={st.janBtn}
            hitSlop={8}
            accessibilityLabel={curtido ? 'Tirar dos favoritos' : 'Favoritar o clipe'}
          >
            <Ionicons name={curtido ? 'heart' : 'heart-outline'} size={20} color={curtido ? '#FF4D6D' : '#fff'} />
          </TouchableOpacity>
          <TouchableOpacity onPress={proximo} disabled={!temProximo} style={[st.janBtn, !temProximo && { opacity: 0.35 }]} accessibilityLabel="Próximo clipe">
            <Ionicons name="play-skip-forward" size={18} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity onPress={rot.exit} style={[st.janBtn, st.voltarJan]} hitSlop={8} accessibilityLabel="Sair da tela cheia e voltar à janelinha">
            <Ionicons name="contract" size={18} color="#fff" />
            <Text style={st.voltarJanT}>Janelinha</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={fecharClipes} style={st.janBtn} hitSlop={8} accessibilityLabel="Fechar os clipes">
            <Ionicons name="close" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
        {/* O vídeo fica embaixo da barra (não por baixo dela): os botões do YouTube (configurações,
            volume) não ficam mais embaixo dos nossos. */}
        <View style={{ flex: 1, backgroundColor: '#000' }}>{video}</View>
        </View>
        </View>
      </Floating>
    );
  }

  if (mini) {
    // O YouTube não deixa o clipe tocar escondido: minimizado, ele pausa; tocar na bolinha volta do mesmo ponto.
    return (
      <View style={[st.bola, { position: 'absolute', zIndex: 60 }, FP.lugarBolinha(insets, desk, musicaNaBolinha ? 1 : 0)]}>
        <TouchableOpacity onPress={() => (require('../web/janelaPorCima').destacada('clipe') ? require('../web/janelaPorCima').fecharDestaque('clipe') : setMini(false))} style={StyleSheet.absoluteFill} accessibilityLabel={`Voltar ao clipe: ${c.title}`}>
          {c.cover ? <Photo uri={c.cover} style={StyleSheet.absoluteFill} /> : null}
          <View style={st.bolaPlay}>
            <Ionicons name="play" size={13} color="#0B0D1A" style={{ marginLeft: 2 }} />
          </View>
        </TouchableOpacity>
        <TouchableOpacity onPress={fecharClipes} style={st.bolaX} hitSlop={8} accessibilityLabel="Fechar os clipes">
          <Ionicons name="close" size={11} color="#fff" />
        </TouchableOpacity>
      </View>
    );
  }

  if (!grande) {
    // Computador: a janelinha acompanha o site (dá para navegar) e se arrasta com o mouse.
    const w = Math.round(Math.min(320, win.width * 0.8));
    const lugar = { right: 10, bottom };
    // O YouTube pede o player com pelo menos 200 x 200: abaixo disso, a janelinha ganha faixas pretas.
    const h = Math.max(200, Math.round((w * 9) / 16));
    return (
      <Floating place={lugar} style={[st.jan, { width: w + 6 }]}>
        <View style={st.janTopo}>
          <AlcaMover style={{ padding: 4 }}>
            <Ionicons name="move" size={14} color="rgba(255,255,255,0.75)" />
          </AlcaMover>
          <Text style={st.janMarca}>Realyz</Text>
          <Text style={st.janNome} numberOfLines={1}>{comercial ? 'Comercial' : c.title}</Text>
          <TouchableOpacity onPress={() => setMini(true)} style={st.janBtn} hitSlop={6} accessibilityLabel="Minimizar o clipe (pausa e volta do mesmo ponto)">
            <Ionicons name="remove" size={18} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setGrande(true)} style={st.janBtn} hitSlop={6} accessibilityLabel="Abrir o player grande (fila e coleções)">
            <Ionicons name="list" size={16} color="#fff" />
          </TouchableOpacity>
          {podeDestacar ? (
            <TouchableOpacity onPress={destacarClipe} style={st.janBtn} hitSlop={6} accessibilityLabel="Destacar: o clipe flutua por cima de outras abas e programas">
              <Ionicons name="open-outline" size={15} color="#fff" />
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity onPress={rot.enter} style={st.janBtn} hitSlop={6} accessibilityLabel="Tela cheia">
            <Ionicons name="expand" size={15} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity onPress={fecharClipes} style={st.janBtn} hitSlop={6} accessibilityLabel="Fechar os clipes">
            <Ionicons name="close" size={17} color="#fff" />
          </TouchableOpacity>
        </View>
        <View style={{ width: w, height: h, backgroundColor: '#000', alignSelf: 'center' }}>{video}</View>
        <View style={st.janCtrl}>
          <TouchableOpacity onPress={() => temAnterior && setI(i - 1)} disabled={!temAnterior} style={[st.janBtn, !temAnterior && { opacity: 0.35 }]} accessibilityLabel="Clipe anterior">
            <Ionicons name="play-skip-back" size={16} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity onPress={proximo} disabled={!temProximo} style={[st.janBtn, !temProximo && { opacity: 0.35 }]} accessibilityLabel="Próximo clipe">
            <Ionicons name="play-skip-forward" size={16} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity onPress={abrirBluetooth} style={st.janBtn} accessibilityLabel="Ligar no Bluetooth (caixa de som, fone ou carro)">
            <Ionicons name="bluetooth" size={16} color={OURO} />
          </TouchableOpacity>
          <TouchableOpacity onPress={passarNaTv} style={st.janBtn} accessibilityLabel="Passar na TV">
            <Ionicons name="tv-outline" size={16} color={OURO} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setPorNaColecao(c)} style={st.janBtn} accessibilityLabel="Pôr numa coleção de clipes">
            <Ionicons name={naColecao ? 'albums' : 'albums-outline'} size={16} color={OURO} />
          </TouchableOpacity>
          <TouchableOpacity onPress={compartilhar} style={st.janBtn} accessibilityLabel="Compartilhar o clipe nos Registros ou no Início">
            <Ionicons name="paper-plane-outline" size={16} color={OURO} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={favoritar}
            style={st.janBtn}
            accessibilityLabel={curtido ? 'Tirar dos favoritos' : 'Favoritar o clipe'}
          >
            <Ionicons name={curtido ? 'heart' : 'heart-outline'} size={17} color={curtido ? '#FF4D6D' : OURO} />
          </TouchableOpacity>
          {fila.length > 1 ? <Text style={st.janQt}>{i + 1}/{fila.length}</Text> : null}
        </View>
        <PorNaColecao clipe={porNaColecao} onFechar={() => setPorNaColecao(null)} />
      </Floating>
    );
  }

  return (
    <Modal visible animationType="slide" onRequestClose={() => setGrande(false)} statusBarTranslucent>
      <View style={[st.tela, { paddingTop: insets.top + 6, paddingBottom: insets.bottom + 8 }]}>
        <View style={st.topo}>
          <TouchableOpacity onPress={() => setGrande(false)} style={st.icone} accessibilityLabel="Diminuir para a janelinha">
            <Ionicons name="chevron-down" size={26} color="#fff" />
          </TouchableOpacity>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={st.topoT}>Clipes · Realyz</Text>
            <Text style={st.topoS}>{fila.length > 1 ? `${i + 1} de ${fila.length}` : 'no YouTube'}</Text>
          </View>
          <TouchableOpacity onPress={passarNaTv} style={st.icone} accessibilityLabel="Passar na TV">
            <Ionicons name="tv-outline" size={22} color={OURO} />
          </TouchableOpacity>
          <TouchableOpacity onPress={abrirBluetooth} style={st.icone} accessibilityLabel="Ligar no Bluetooth (caixa de som, fone ou carro)">
            <Ionicons name="bluetooth" size={22} color={OURO} />
          </TouchableOpacity>
          <TouchableOpacity onPress={fecharClipes} style={st.icone} accessibilityLabel="Fechar os clipes">
            <Ionicons name="close" size={24} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* A moldura dourada é do Realyz; dentro, o player oficial do YouTube sem nada por cima. */}
        <View style={st.moldura}>
          <View style={st.video}>{video}</View>
        </View>

        <View style={st.info}>
          <View style={{ flex: 1 }}>
            <Text style={st.titulo} numberOfLines={2}>{c.title}</Text>
            <Text style={st.artista} numberOfLines={1}>{c.artist}</Text>
          </View>
          <TouchableOpacity onPress={() => setPorNaColecao(c)} style={st.icone} accessibilityLabel="Pôr numa coleção de clipes">
            <Ionicons name={naColecao ? 'albums' : 'albums-outline'} size={23} color={OURO} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={favoritar}
            style={st.icone}
            accessibilityLabel={curtido ? 'Descurtir' : 'Curtir'}
          >
            <Ionicons name={curtido ? 'heart' : 'heart-outline'} size={24} color={curtido ? '#FF4D6D' : '#fff'} />
          </TouchableOpacity>
        </View>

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
          <TouchableOpacity onPress={() => Linking.openURL(c.link).catch(() => {})} style={st.icone} accessibilityLabel="Abrir no YouTube">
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
        <Text style={st.nota}>Clipe do YouTube, no player oficial. A propaganda que aparecer dentro do vídeo é do YouTube. Bluetooth leva só o som; para ver na TV, use Passar na TV.</Text>
        <PorNaColecao clipe={porNaColecao} onFechar={() => setPorNaColecao(null)} />
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  voltarJan: { flexDirection: 'row', width: 'auto', paddingHorizontal: 10, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.14)' },
  voltarJanT: { color: '#fff', fontWeight: '800', fontSize: 12.5, marginLeft: 5 },
  cheiaBarra: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 46, backgroundColor: '#000' },
  cheiaTopo: { position: 'absolute', top: 8, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', gap: 4 },
  tela: { flex: 1, backgroundColor: '#0B0D1A' },
  topo: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, marginBottom: 8 },
  topoT: { color: '#fff', fontWeight: '800', fontSize: 15 },
  topoS: { color: 'rgba(255,255,255,0.6)', fontSize: 11, marginTop: 1 },
  icone: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  video: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#000' },
  moldura: { marginHorizontal: 8, borderWidth: 2, borderColor: OURO, borderRadius: 14, overflow: 'hidden', backgroundColor: '#000', shadowColor: OURO, shadowOpacity: 0.5, shadowRadius: 12, elevation: 6 },
  bolaPlay2: { width: 56, height: 56, borderRadius: 28, backgroundColor: OURO, alignItems: 'center', justifyContent: 'center' },
  bola: { width: 46, height: 46, borderRadius: 23, overflow: 'hidden', borderWidth: 2, borderColor: OURO, backgroundColor: '#0B0D1A', elevation: 13, shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 6, shadowOffset: { width: -2, height: 2 } },
  bolaPlay: { position: 'absolute', left: 11, top: 11, width: 20, height: 20, borderRadius: 10, backgroundColor: OURO, alignItems: 'center', justifyContent: 'center' },
  bolaX: { position: 'absolute', right: 0, top: 0, width: 16, height: 16, borderRadius: 8, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  jan: { backgroundColor: '#0B0D1A', borderRadius: 16, borderWidth: 2, borderColor: OURO, overflow: 'hidden', paddingBottom: 2, elevation: 10, shadowColor: OURO, shadowOpacity: 0.45, shadowRadius: 10, shadowOffset: { width: 0, height: 3 } },
  janTopo: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, height: 30 },
  janMarca: { color: OURO, fontWeight: '900', fontSize: 12, letterSpacing: 0.5, marginLeft: 6, marginRight: 6 },
  janNome: { flex: 1, color: 'rgba(255,255,255,0.85)', fontSize: 11.5, fontWeight: '600' },
  janBtn: { width: 32, height: 28, alignItems: 'center', justifyContent: 'center' },
  janCtrl: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, height: 34 },
  janQt: { marginLeft: 'auto', color: 'rgba(255,255,255,0.6)', fontSize: 11, paddingRight: 6 },
  com: { flex: 1, backgroundColor: '#0B0D1A', alignItems: 'center', justifyContent: 'center', padding: 10 },
  comMarca: { color: OURO, fontWeight: '900', letterSpacing: 3, fontSize: 12 },
  comT: { color: '#fff', fontWeight: '900', fontSize: 15, marginTop: 4, textAlign: 'center' },
  comS: { color: 'rgba(255,255,255,0.75)', fontSize: 11.5, textAlign: 'center', marginTop: 3, paddingHorizontal: 10 },
  comBtn: { marginTop: 8, backgroundColor: OURO, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 6 },
  comBtnT: { color: '#0B0D1A', fontWeight: '900', fontSize: 12 },
  comPular: { position: 'absolute', right: 8, bottom: 8, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 },
  comPularT: { color: '#fff', fontSize: 11, fontWeight: '700' },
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
            onPress={() => abrirClipes(c.itens, 0)}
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
