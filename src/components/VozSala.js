// Sala de voz da equipe fora do jogo: a página escondida que segura a voz e a faixa com os botões (src/vozSala.js).
import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../responsive';
import { api, API_URL } from '../api';
import { onSala, salaAgora, avisoSala, ligarEnvio, mudarSala, fecharSala, microfoneSala, sairDaSala } from '../vozSala';
import { JanelaJogo, JOGOS } from './Jogos';
import { softAlert } from './SoftAlert';

let WebView = null;
if (Platform.OS !== 'web') {
  try {
    WebView = require('react-native-webview').WebView;
  } catch (e) {}
}
function useSala() {
  const [, set] = useState(0);
  useEffect(() => onSala(() => set((n) => n + 1)), []);
  return salaAgora();
}

function Pagina() {
  const ref = useRef(null);
  const [t] = useState(() => Date.now());
  const manda = (m) => {
    if (!ref.current) return;
    if (Platform.OS === 'web') ref.current.contentWindow && ref.current.contentWindow.postMessage(m, window.location.origin);
    else ref.current.injectJavaScript(`window.dispatchEvent(new MessageEvent('message',{data:${JSON.stringify(m)}}));true;`);
  };
  const recebe = (m) => {
    m = String(m || '');
    if (m === 'rzjogo:lendas-rede') {
      // bilhete que vale uma vez só; a página nunca recebe o acesso da conta
      api('POST', '/jogos/lendas/entrar', {})
        .then((r) => manda('rzrede:' + JSON.stringify({ url: `${API_URL.replace(/^http/, 'ws')}${r.caminho}?bilhete=${encodeURIComponent(r.bilhete)}` })))
        .catch((e) => e && e.status === 401 && fecharSala());
    } else if (m.startsWith('rzjogo:sala-fim:')) {
      let txt = '';
      try {
        txt = JSON.parse(m.slice(16)).txt;
      } catch (e) {}
      fecharSala(txt);
    } else if (m.startsWith('rzjogo:sala:')) {
      try {
        mudarSala(JSON.parse(m.slice(12)));
      } catch (e) {}
    }
  };
  useEffect(() => {
    ligarEnvio(manda);
    if (Platform.OS !== 'web') return undefined;
    const ouvir = (e) => ref.current && e.source === ref.current.contentWindow && recebe(e.data);
    window.addEventListener('message', ouvir);
    return () => window.removeEventListener('message', ouvir);
  }, []);
  const fim = `/voz.html?t=${t}#app-sala`;
  return (
    <View style={styles.escondida} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Platform.OS === 'web' ? (
        React.createElement('iframe', { ref, src: fim, title: 'Sala de voz', allow: 'autoplay; microphone', tabIndex: -1, 'aria-hidden': true, style: { border: 0, width: 2, height: 2 } })
      ) : WebView ? (
        <WebView
          ref={ref}
          source={{ uri: `https://realyz.com.br${fim}` }}
          originWhitelist={['https://realyz.com.br', 'about:blank']}
          style={{ width: 2, height: 2 }}
          javaScriptEnabled
          domStorageEnabled
          mediaPlaybackRequiresUserAction={false}
          setSupportMultipleWindows={false}
          onMessage={(e) => recebe(e.nativeEvent.data)}
          onError={() => fecharSala('Sem internet para manter a sala de voz.')}
          onRenderProcessGone={() => fecharSala()}
        />
      ) : null}
    </View>
  );
}

// Fica sempre montado (App.js): trocar de tela não derruba a voz.
export function VozSalaHost() {
  const s = useSala();
  const [jogo, setJogo] = useState(null);
  useEffect(() => {
    abrirJogo = () => setJogo(JOGOS.find((j) => j.k === 'lendas'));
    const tira = onSala(() => {
      const a = avisoSala();
      if (!salaAgora() && a) softAlert('Sala de voz', a);
    });
    return () => {
      abrirJogo = null;
      tira();
    };
  }, []);
  return (
    <>
      {s ? <Pagina key={s.n} /> : null}
      <JanelaJogo jogo={jogo} onClose={() => setJogo(null)} />
    </>
  );
}
let abrirJogo = null;

// Faixa em qualquer tela: quem está na sala, microfone, voltar ao jogo e sair.
export function VozSalaBar() {
  const s = useSala();
  if (!s) return null;
  const nome = s.minha ? 'Sua sala de voz' : s.lider ? `Sala de ${s.lider}` : 'Sala de voz';
  const info = !s.on ? 'Ligando a voz...' : s.fala.length ? `Falando: ${s.fala.join(', ')}` : s.com.length ? `Com ${s.com.join(', ')}` : 'Esperando a equipe';
  return (
    <View style={styles.faixa} accessibilityLiveRegion="polite">
      <Ionicons name="headset" size={18} color="#0B6B4A" style={{ marginRight: 8 }} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={styles.nome}>{nome}</Text>
        <Text numberOfLines={1} style={styles.info}>{info}</Text>
      </View>
      <TouchableOpacity onPress={microfoneSala} disabled={!s.on} style={[styles.bola, s.mudo && styles.mudo]} accessibilityLabel={s.mudo ? 'Ligar meu microfone' : 'Desligar meu microfone'}>
        <Ionicons name={s.mudo ? 'mic-off' : 'mic'} size={18} color={s.mudo ? '#B3261E' : '#0B6B4A'} />
      </TouchableOpacity>
      <TouchableOpacity onPress={() => abrirJogo && abrirJogo()} style={styles.btn} accessibilityLabel="Voltar ao Realyz Lendas">
        <Text style={styles.btnT}>Jogar</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={sairDaSala} style={[styles.bola, { marginLeft: 6 }]} accessibilityLabel="Sair da sala de voz">
        <Ionicons name="call" size={17} color="#B3261E" style={{ transform: [{ rotate: '135deg' }] }} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  escondida: { position: 'absolute', left: 0, top: 0, width: 2, height: 2, opacity: 0.01, overflow: 'hidden' },
  faixa: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#DDF5EA', paddingHorizontal: 12, paddingVertical: 6 },
  nome: { fontSize: 14, fontWeight: '800', color: '#0B3B2A' },
  info: { fontSize: 12, color: '#2C5A48' },
  bola: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  mudo: { backgroundColor: '#FFE3E0' },
  btn: { backgroundColor: '#0B6B4A', borderRadius: 19, height: 38, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', marginLeft: 6 },
  btnT: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
});
