// Estúdio Leão (gravar música), Bolso Cheio (dinheiro da casa) e Estúdio Vitrine (propaganda da loja).
// Cada um é uma página do site (pasta public), aberta aqui dentro como os jogos: melhora sem precisar de aplicativo novo.
// Conversa com a página: ela manda "rzpag:<pedido>" e recebe "rzpag:<json>" com o acesso da conta.
import React, { useEffect, useRef, useState } from 'react';
import { View, ActivityIndicator, Modal, Platform, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '../responsive';
import { colors } from '../theme';
import { api, authToken, API_URL, serverOn } from '../api';
import { MUSIC_GENRES, MUSIC_ARTIST_MIN, MUSIC_ARTIST_SUGGESTED, loadServerTracks } from '../music';
import { salvarMidia } from '../midiaAcoes';
import { useFerramenta, fecharFerramenta } from '../ferramentas';

let WebView = null;
if (Platform.OS !== 'web') {
  try {
    WebView = require('react-native-webview').WebView;
  } catch (e) {}
}
const SITE = 'https://realyz.com.br';
const PAGINAS = {
  estudio: { nome: 'Estúdio Leão', url: '/estudio-leao.html' },
  bolso: { nome: 'Bolso Cheio', url: '/bolso-cheio.html' },
  vitrine: { nome: 'Estúdio Vitrine', url: '/estudio-vitrine.html' },
};

async function dadosPara(k) {
  if (!serverOn()) return { erro: 'Entre na sua conta do Realyz para usar esta área.' };
  try {
    const token = await authToken();
    if (!token) return { erro: 'Entre na sua conta do Realyz para usar esta área.' };
    const base = { token, api: API_URL };
    if (k === 'estudio') {
      const l = await api('GET', '/me/paginas');
      return { ...base, paginas: (l || []).map((p) => ({ id: p.id, nome: p.name || p.nome })), estilos: MUSIC_GENRES, minimo: MUSIC_ARTIST_MIN, sugerido: MUSIC_ARTIST_SUGGESTED };
    }
    const eu = await api('GET', '/me');
    const u = (eu && eu.user) || eu || {};
    return { ...base, conta: u.id, nome: u.name };
  } catch (e) {
    return { erro: (e && e.message) || 'Sem internet agora. Tente de novo.' };
  }
}

function Aberta({ k }) {
  const p = PAGINAS[k];
  const insets = useSafeAreaInsets();
  const [abrindo, setAbrindo] = useState(true);
  const [erro, setErro] = useState('');
  const [t] = useState(() => Math.floor(Date.now() / 3e5)); // pega sempre a página mais nova
  const frame = useRef(null);
  const web = useRef(null);
  const manda = (d) => {
    const s = 'rzpag:' + JSON.stringify(d);
    if (Platform.OS === 'web') frame.current && frame.current.contentWindow && frame.current.contentWindow.postMessage(s, window.location.origin);
    else web.current && web.current.injectJavaScript(`window.postMessage(${JSON.stringify(s)}, location.origin); true;`);
  };
  const recebe = (m) => {
    if (typeof m !== 'string' || !m.startsWith('rzpag:')) return;
    const c = m.slice(6);
    if (c === 'pronto') setAbrindo(false);
    else if (c === 'sair') fecharFerramenta();
    else if (c === 'info') dadosPara(k).then(manda);
    else if (c === 'publicou' && k === 'estudio') loadServerTracks().catch(() => {});
    else if (c.startsWith('baixar:')) {
      try {
        const d = JSON.parse(c.slice(7));
        if (/^\/media\/[\w.-]+$/.test(d.url)) salvarMidia(API_URL + d.url, { video: !!d.video });
      } catch (e) {}
    }
  };
  useEffect(() => {
    if (Platform.OS !== 'web') return undefined;
    const ouvir = (e) => frame.current && e.source === frame.current.contentWindow && recebe(e.data);
    window.addEventListener('message', ouvir);
    return () => window.removeEventListener('message', ouvir);
  }, []);
  // Voltar do celular: a página fecha primeiro a janela dela; sem nenhuma aberta, sai.
  return (
    <Modal visible animationType="fade" onRequestClose={() => manda({ voltar: true })}>
      <View style={{ flex: 1, backgroundColor: '#FFFFFF', paddingTop: insets.top, paddingBottom: insets.bottom }}>
        {Platform.OS === 'web' ? (
          React.createElement('iframe', { ref: frame, src: `${p.url}#app`, title: p.nome, allow: 'autoplay; fullscreen; microphone; camera', style: { border: 0, width: '100%', height: '100%' } })
        ) : WebView ? (
          <WebView
            ref={web}
            source={{ uri: `${SITE}${p.url}?t=${t}#app` }}
            originWhitelist={[SITE, 'about:blank']}
            style={{ flex: 1 }}
            javaScriptEnabled
            domStorageEnabled
            allowFileAccess
            cacheEnabled
            mediaPlaybackRequiresUserAction={false}
            allowsInlineMediaPlayback
            overScrollMode="never"
            bounces={false}
            textZoom={100}
            setSupportMultipleWindows={false}
            onLoadEnd={() => setTimeout(() => setAbrindo(false), 1200)}
            onError={() => setErro(`O ${p.nome} precisa de internet para abrir. Confira a conexão e tente de novo.`)}
            onMessage={(e) => recebe(e.nativeEvent.data)}
            onRenderProcessGone={fecharFerramenta}
          />
        ) : null}
        {abrindo || erro ? (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', padding: 30 }]}>
            {erro ? null : <ActivityIndicator color={colors.primaryDark} size="large" />}
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16, marginTop: 14, textAlign: 'center' }}>{erro || `Abrindo o ${p.nome}...`}</Text>
            <TouchableOpacity onPress={fecharFerramenta} style={{ marginTop: 18, paddingVertical: 12, paddingHorizontal: 22 }} accessibilityLabel="Fechar">
              <Text style={{ color: colors.primaryDark, fontWeight: '800' }}>Fechar</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

export default function Ferramentas() {
  const k = useFerramenta();
  return k && PAGINAS[k] ? <Aberta key={k} k={k} /> : null;
}
