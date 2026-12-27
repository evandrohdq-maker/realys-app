// Vídeo de verdade nas lives e nas chamadas (quando o servidor de vídeo estiver contratado).
// - LiveStage: fundo da tela da live. Quem transmite vê a própria câmera e envia; quem assiste recebe.
// - useRealLives: lives que estão no ar de verdade (servidor do Realyz), para a aba Lives.
// - VideoCallHost: toca quando alguém liga, atende/recusa e mostra a chamada (montado uma vez no App).
// Sem servidor contratado, nada disso aparece e o app segue no modo demonstração.
import React, { useEffect, useRef, useState } from 'react';
import { View, Modal, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, Platform } from 'react-native';
import { Text } from '../responsive';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api, serverOn, authToken, API_URL, connectEvents } from '../api';
import { useStore } from '../store';
import { colors } from '../theme';
import { isDateSubscriber } from '../datePlans';
import { usePrivateScreen } from '../privacyGuard';
import { useSomAberto } from '../somAberto';
import { RTCView, videoStatus, startBroadcast, watchLive, startCall, declineCall, onCallEvents, webrtcOk, openScreen, stopLocal, broadcastsOn, onBroadcasts, stopAllBroadcasts, vigiarTelaPreta } from '../video';
import { aCada, useTelaNaFrente } from '../ritmo';
import { liveOcultaAgora, setLiveOculta } from '../liveKeep';
import { intervaloFundo } from '../relogioFundo';

// Corretor da tela preta (Windows): arquivo do site, ajusta qual placa de vídeo o navegador usa.
const baixarCorretor = () => {
  if (typeof window === 'undefined') return;
  const a = document.createElement('a');
  a.href = `${window.location.origin}/estudio/CorrigirTelaPreta.cmd`;
  a.download = 'CorrigirTelaPreta.cmd';
  document.body.appendChild(a);
  a.click();
  a.remove();
};

// Realyz Estúdio (OBS configurado pelo nosso instalador): pega o jogo direto, mesmo em tela cheia exclusiva.
const baixarEstudio = () => {
  if (typeof window === 'undefined') return;
  const a = document.createElement('a');
  a.href = `${window.location.origin}/estudio/RealyzEstudio.cmd`;
  a.download = 'RealyzEstudio.cmd';
  document.body.appendChild(a);
  a.click();
  a.remove();
};

// Fundo de vídeo da live: transmite (mine) ou assiste. onError avisa a tela (ex.: sem permissão).
// screen: live de jogo, transmite a TELA do celular em vez da câmera.
// mudo + esperaTexto: o streamer pelo Realyz Estúdio assiste a própria live como prévia (sem som, para
// não ouvir o jogo duas vezes) e vê o que fazer enquanto o OBS ainda não começou a enviar.
export function LiveStage({ liveId, mine, onAir, onError, screen, viewScreen, withCam, onLink, onSession, waitId, mudo, esperaTexto, jogo }) {
  // RubinOT: o anti-cheat deixa a imagem preta de propósito; o aviso dele só aparece quando a live é desse jogo.
  const ehRubinot = /rubin/i.test(jogo || '');
  // Transmitindo: o "abrir Lotus" para de ouvir, senão ele prende o microfone e a live vai sem som.
  useSomAberto(!!(mine && onAir));
  // Quem transmite: como a imagem está saindo (para a telinha por cima do jogo e o aviso na tela).
  const linkCb = useRef(onLink);
  linkCb.current = onLink;
  const sessCb = useRef(onSession);
  sessCb.current = onSession;
  const [stream, setStream] = useState(null);
  const [loading, setLoading] = useState(false);
  const [screenOn, setScreenOn] = useState(false);
  // Live de tela no computador: a webcam de quem transmite (vai no cantinho do vídeo e na prévia).
  const [camPrev, setCamPrev] = useState(null);
  // Prévia do que sai para quem assiste (tela + webcam no canto, como os seguidores veem).
  const [saida, setSaida] = useState(null);
  // Quem assiste: o que está acontecendo, em palavras (no lugar do "Conectando…" que não acabava).
  const [aviso, setAviso] = useState(null);
  const [tentativa, setTentativa] = useState(0);
  // Live de tela no computador: a captura está vindo toda preta (Windows com duas placas de vídeo etc.).
  const [preta, setPreta] = useState(false);
  // A janela transmitida sumiu (o jogo fechou, mudou de tela cheia ou a pessoa clicou "Parar de compartilhar").
  const [perdida, setPerdida] = useState(false);
  // Troca de janela: muda o número para vigiar a captura nova; trocando/trocaMsg para o botão.
  const [telaN, setTelaN] = useState(0);
  const [trocando, setTrocando] = useState(false);
  const [trocaMsg, setTrocaMsg] = useState(null);
  const sessRef = useRef(null);
  const flip = useRef(null);
  useEffect(() => {
    if (Platform.OS !== 'web' || !mine || !screen || !saida || !saida._screenTrack) return;
    const track = saida._screenTrack;
    const parar = vigiarTelaPreta(track, setPreta);
    const acabou = () => setPerdida(true);
    track.addEventListener('ended', acabou);
    if (track.readyState === 'ended') setPerdida(true);
    return () => {
      parar();
      track.removeEventListener('ended', acabou);
      setPreta(false);
      setPerdida(false);
    };
  }, [saida, mine, screen, telaN]);
  // Imagem preta ou janela perdida com a pessoa DENTRO do jogo: ela não está vendo o Realyz.
  // A aba pisca no título e, se as notificações estiverem liberadas, aparece um aviso do Windows;
  // clicar no aviso traz o Realyz para a frente, já com o botão "Escolher o jogo de novo".
  const problema = !!(mine && screen && (preta || perdida));
  useEffect(() => {
    if (Platform.OS !== 'web' || !problema || typeof document === 'undefined') return;
    const original = document.title;
    let pisca = false;
    const t = setInterval(() => {
      pisca = !pisca;
      document.title = pisca ? '⚠ Sua live está preta' : original;
    }, 1000);
    let n = null;
    try {
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && document.hidden) {
        n = new Notification('Realyz: sua live está sem imagem', { body: 'O jogo foi minimizado ou mudou de tela cheia. Clique aqui e toque em "Escolher o jogo de novo".', requireInteraction: true, tag: 'rz-live-preta' });
        n.onclick = () => {
          try {
            window.focus();
          } catch (e) {}
          n.close();
        };
      }
    } catch (e) {}
    return () => {
      clearInterval(t);
      document.title = original;
      try {
        n && n.close();
      } catch (e) {}
    };
  }, [problema]);
  // Live de tela no computador: já pede a permissão de notificação ao começar (para o aviso acima).
  useEffect(() => {
    if (Platform.OS !== 'web' || !mine || !screen || !onAir) return;
    try {
      if (typeof Notification !== 'undefined' && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
    } catch (e) {}
  }, [mine, screen, onAir]);
  // Escolhe outra janela (ou o jogo reaberto) sem encerrar a live. Tem que ser pelo clique da pessoa:
  // o navegador só abre a lista de janelas depois de um clique.
  const trocarJanela = async () => {
    const sess = sessRef.current;
    if (!sess || !sess.trocarTela || trocando) return;
    setTrocando(true);
    setTrocaMsg(null);
    try {
      await sess.trocarTela();
      setPreta(false);
      setPerdida(false);
      setTelaN((n) => n + 1);
    } catch (e) {
      setTrocaMsg(e.message || 'Não deu para trocar a janela.');
    } finally {
      setTrocando(false);
    }
  };
  useEffect(() => {
    if (!onAir || !RTCView) return;
    // Minha live com servidor: espera o número da live chegar antes de pedir a tela ou a câmera.
    // Antes pedia a tela já (modo demonstração) e, quando o número chegava, pedia DE NOVO.
    if (mine && !liveId && waitId) return;
    // Sem servidor (demonstração): a tela de jogo é capturada no celular, mas não sai dele.
    if (!liveId && !(mine && screen)) return;
    let alive = true;
    let session = null;
    let retry = null;
    setLoading(true);
    setAviso(null);
    // Quem assiste tenta de novo sozinho a cada 6 s enquanto a imagem não chega.
    const deNovo = (msg) => {
      if (!alive) return;
      setAviso(msg);
      retry = setTimeout(() => alive && setTentativa((n) => n + 1), 6000);
    };
    (async () => {
      try {
        const st = liveId ? await videoStatus(tentativa > 0) : { on: false };
        if (mine && screen && !st.on) {
          const s = await openScreen();
          session = { stop: () => stopLocal(s) };
          if (!alive) return session.stop();
          setScreenOn(true);
          setSaida(s);
          return;
        }
        if (!st.on) {
          if (!mine) deNovo(st.reason === 'offline' ? 'Sem ligação com o Realyz agora. Tentando de novo…' : 'O vídeo das transmissões não está ligado neste aparelho.');
          return;
        }
        if (mine) {
          session = await startBroadcast(liveId, {
            screen,
            withCam: !!(screen && withCam),
            onState: (c) => c === 'failed' && onError && onError('O servidor de vídeo não recebeu a sua imagem. Toque em Encerrar e entre ao vivo de novo.'),
          });
          // A tela fechou enquanto ligava: não deixa a transmissão rodando escondida.
          if (!alive) return session.stop();
          guardarTokenSaida();
          flip.current = session.flip;
          sessRef.current = session;
          if (sessCb.current) sessCb.current(session);
          // A cada 3 s confere quanto está saindo de verdade para o servidor de vídeo (kbps):
          // "ok" = chegando bem, "fraco" = pouco sinal, "caiu" = a ligação caiu ou nada está saindo.
          let lastBytes = null;
          let lastAt = 0;
          let enviou = false;
          const medir = async () => {
            const pc = session && session.pc;
            if (!pc || !alive) return;
            let bytes = 0;
            try {
              const stats = await pc.getStats();
              stats.forEach((r) => {
                if (r.type === 'outbound-rtp' && (r.kind === 'video' || r.mediaType === 'video')) bytes += r.bytesSent || 0;
              });
            } catch (e) {
              return;
            }
            const t = Date.now();
            const kbps = lastBytes == null ? null : Math.max(0, Math.round(((bytes - lastBytes) * 8) / Math.max(1, t - lastAt)));
            lastBytes = bytes;
            lastAt = t;
            const st = pc.connectionState;
            if (kbps) enviou = true;
            const conn = st === 'failed' || st === 'disconnected' || st === 'closed' ? 'caiu' : kbps == null ? 'ok' : kbps < 150 ? 'fraco' : 'ok';
            // enviou: a imagem chegou a sair do celular alguma vez (se não, o problema não é a internet).
            if (linkCb.current) linkCb.current({ conn, kbps, state: st, enviou });
          };
          // Relógio que não congela com o jogo aberto: a bolinha por cima do jogo continua mostrando o sinal.
          const pararMedir = intervaloFundo(medir, 3000);
          const stop0 = session.stop;
          // Ocultou a tela da live: solta só a medição desta tela; a transmissão continua.
          session.soltar = () => {
            pararMedir();
            if (sessCb.current) sessCb.current(null);
          };
          session.stop = () => {
            pararMedir();
            if (sessCb.current) sessCb.current(null);
            stop0();
          };
          if (alive) (screen ? (setScreenOn(true), setCamPrev(session.stream._camPreview || null), setSaida(session.stream)) : setStream(session.stream));
        } else {
          // Sem imagem em 20 s depois de ligar: avisa e tenta de novo.
          const espera = setTimeout(() => alive && !session?.got && (session && session.stop(), (session = null), deNovo('A imagem da transmissão não chegou. Tentando de novo…')), 20000);
          session = await watchLive(
            liveId,
            (s) => {
              if (!alive) return;
              clearTimeout(espera);
              if (session) session.got = true;
              setAviso(null);
              setStream(s);
            },
            (c) => {
              if (!alive) return;
              if (c === 'failed' || c === 'disconnected') {
                clearTimeout(espera);
                setStream(null);
                deNovo('A ligação com a transmissão caiu. Reconectando…');
              }
            }
          );
          if (!alive) session.stop();
        }
      } catch (e) {
        if (!mine) {
          deNovo(
            e.code === 'sem_sinal'
              ? 'A transmissão abriu, mas a imagem de quem transmite ainda não chegou. Esperando…'
              : e.code === 'sem_resposta'
              ? 'O servidor de vídeo do Realyz não respondeu. Tentando de novo…'
              : `${e.message || 'Não deu para ligar o vídeo.'} Tentando de novo…`
          );
        } else onError && onError(e.message || 'Não foi possível ligar o vídeo.');
      } finally {
        alive && setLoading(false);
      }
    })();
    return () => {
      alive = false;
      clearTimeout(retry);
      // Minha live oculta: a tela some, mas a câmera/tela continua saindo para quem assiste.
      if (session && mine && liveId && liveOcultaAgora()) session.soltar && session.soltar();
      else session && session.stop();
      setStream(null);
      setScreenOn(false);
      setCamPrev(null);
      setSaida(null);
      sessRef.current = null;
    };
  }, [liveId, mine, onAir, screen, withCam, tentativa, waitId]);
  // Quem transmite a tela não vê a própria tela aqui (seria um espelho infinito): vê um aviso.
  if (mine && screen && (screenOn || loading)) {
    return (
      <View style={[StyleSheet.absoluteFill, st.screenBox]}>
        {loading && !screenOn ? <ActivityIndicator color="#fff" /> : null}
        {screenOn && (saida || camPrev) ? (
          // Ao lado: a prévia do que sai para os seguidores (tela + webcam) e a webcam sozinha.
          <View style={st.prevRow}>
            {saida && Platform.OS === 'web' ? (
              <View style={st.prevBox}>
                <RTCView streamURL={saida.toURL()} muted style={StyleSheet.absoluteFill} objectFit="contain" />
                <View style={st.prevTag}><Text style={st.prevTagT}>O que seus seguidores veem</Text></View>
              </View>
            ) : (
              <Ionicons name={Platform.OS === 'web' ? 'desktop-outline' : 'phone-portrait-outline'} size={46} color="#FFD66B" />
            )}
            {camPrev ? (
              <View style={st.camPrev}>
                <RTCView streamURL={camPrev.toURL()} pipTag="minha-live" style={StyleSheet.absoluteFill} objectFit="contain" mirror />
                <View style={st.prevTag}><Text style={st.prevTagT}>Sua webcam</Text></View>
              </View>
            ) : null}
          </View>
        ) : !loading ? <Ionicons name={Platform.OS === 'web' ? 'desktop-outline' : 'phone-portrait-outline'} size={46} color="#FFD66B" /> : null}
        {preta || perdida ? (
          <View style={st.pretaBox}>
            <Text style={st.pretaTitle}>{perdida ? 'A janela do jogo saiu da transmissão' : 'Sua tela está chegando preta'}</Text>
            <Text style={st.pretaText}>
              {perdida
                ? 'O jogo fechou, mudou de tela cheia ou o compartilhamento foi parado. A live continua no ar: escolha o jogo de novo.'
                : (ehRubinot
                  ? 'O RubinOT deixa a imagem do jogo preta de propósito (anti-cheat) em qualquer programa de transmissão, inclusive no Realyz Estúdio. Ele só libera para contas de criador de conteúdo aprovadas: abra um ticket no suporte do RubinOT pedindo a permissão de criador. Nunca use programas que "removem a tela preta": o RubinOT bane a conta.'
                  : 'Jogo preto com o mouse aparecendo? 1) Na tela do jogo deixe só o jogo: qualquer janela por cima aparece na live (a do Claude e outras aparecem pretas). 2) Tela cheia: nas opções de vídeo do jogo, troque "Tela cheia" por "Janela sem bordas" (Borderless) e não minimize o jogo, ou use o Realyz Estúdio (botão abaixo), que pega o jogo até em tela cheia. 3) Se nada disso resolver, o jogo pode bloquear transmissões de propósito (anti-cheat): veja no suporte do jogo como liberar. Nunca use programas que "removem a tela preta": o jogo pode banir a conta.')}
            </Text>
            {sessRef.current && sessRef.current.trocarTela ? (
              <TouchableOpacity onPress={trocarJanela} style={st.pretaBtn} accessibilityLabel="Escolher o jogo de novo">
                <Text style={{ color: '#0E0E10', fontWeight: '800' }}>{trocando ? 'Abrindo a lista…' : 'Escolher o jogo de novo'}</Text>
              </TouchableOpacity>
            ) : null}
            {preta && !perdida && !ehRubinot ? (
              <TouchableOpacity onPress={baixarEstudio} style={st.pretaLink} accessibilityLabel="Baixar o Realyz Estúdio">
                <Text style={st.pretaLinkT}>Baixar o Realyz Estúdio (transmite qualquer jogo, inclusive em tela cheia; se o jogo abre como administrador, abra o Estúdio assim também). Depois encerre e entre ao vivo escolhendo "Realyz Estúdio".</Text>
              </TouchableOpacity>
            ) : null}
            {preta && !perdida && !ehRubinot ? (
              <TouchableOpacity onPress={baixarCorretor} style={st.pretaLink} accessibilityLabel="Baixar o corretor de tela preta">
                <Text style={st.pretaLinkT}>Continua preta com o jogo em janela? Baixar o corretor (placa de vídeo e MPO do Windows)</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}
        <Text style={st.screenTitle}>{screenOn ? (camPrev ? 'Sua tela e sua câmera estão ao vivo' : 'Sua tela está ao vivo') : 'Ligando a transmissão da tela…'}</Text>
        {screenOn ? (
          <Text style={st.screenText}>
            {Platform.OS === 'web' ? 'Pode ir para o jogo: a transmissão continua. Seus seguidores veem o que você escolheu mostrar e ouvem você pelo microfone.' : 'Pode abrir o jogo: a transmissão continua. Seus seguidores veem a tela do seu celular e ouvem você pelo microfone.'}
            {liveId ? '' : '\n\n(Demonstração: com o servidor de vídeo contratado, a tela chega para quem assiste.)'}
            {'\n\n'}Volte ao Realyz para ler os comentários e ver os presentes.
          </Text>
        ) : null}
        {screenOn && Platform.OS === 'web' && sessRef.current && sessRef.current.trocarTela && !preta && !perdida ? (
          <TouchableOpacity onPress={trocarJanela} style={st.trocarBtn} accessibilityLabel="Trocar a janela transmitida">
            <Ionicons name="swap-horizontal" size={16} color="#FFD66B" />
            <Text style={st.trocarT}>{trocando ? 'Abrindo a lista…' : 'Trocar janela / jogo'}</Text>
          </TouchableOpacity>
        ) : null}
        {trocaMsg ? <Text style={st.trocaMsg}>{trocaMsg}</Text> : null}
        {screenOn && Platform.OS === 'web' ? <Text style={st.trocaDica}>O jogo não aparece na lista? Tire ele da tela cheia e não deixe minimizado, ou use a aba "Tela inteira".</Text> : null}
      </View>
    );
  }
  const esperando = !stream && (loading || (!mine && aviso));
  if (!RTCView || (!stream && !esperando)) return null;
  return (
    <View style={StyleSheet.absoluteFill}>
      {stream ? <RTCView streamURL={stream.toURL()} muted={!!mine || !!mudo} pipTag={mine && !screen ? 'minha-live' : undefined} style={[StyleSheet.absoluteFill, viewScreen && { backgroundColor: '#000' }]} objectFit={viewScreen ? 'contain' : 'cover'} mirror={!!mine && !screen} /> : null}
      {esperando ? (
        // Fundo escuro por inteiro: o aviso não fica por cima do ícone da live.
        <View style={[StyleSheet.absoluteFill, st.waitBox]}>
          <ActivityIndicator color="#fff" />
          <Text style={st.waitText}>{mine ? 'Ligando a transmissão…' : esperaTexto || aviso || 'Conectando à transmissão…'}</Text>
          {!mine && aviso ? (
            <TouchableOpacity onPress={() => setTentativa((n) => n + 1)} style={st.waitBtn} accessibilityLabel="Tentar agora">
              <Text style={{ color: '#fff', fontWeight: '800' }}>Tentar agora</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}
      {mine && stream && !screen && Platform.OS !== 'web' ? (
        <TouchableOpacity onPress={() => flip.current && flip.current()} style={st.flip} accessibilityLabel="Virar câmera">
          <Ionicons name="camera-reverse" size={22} color="#fff" />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

// Lives no ar de verdade (servidor). Atualiza a cada 20 segundos enquanto a aba está aberta.
export function useRealLives(active = true, cada = 20000) {
  const [lives, setLives] = useState([]);
  const naFrente = useTelaNaFrente();
  useEffect(() => {
    if (!active || !serverOn()) return;
    let alive = true;
    const load = () =>
      api('GET', '/lives', undefined, {}) // {}: sempre do servidor na hora, nunca a cópia guardada no aparelho (live nova não aparecia)
        .then((list) => alive && setLives((list || []).map((l) => ({ ...l, real: true, photo: null, tag: l.segmento || 'Ao vivo', viewers: l.viewers || 0 }))))
        .catch(() => {});
    load();
    const t = aCada(load, cada, naFrente);
    // Alguém entrou ou saiu do ar: o servidor avisa e a lista muda na hora.
    const off = connectEvents((e) => e.type === 'lives' && load());
    return () => {
      alive = false;
      t.parar();
      off();
    };
  }, [active]);
  return lives;
}

// Lives no ar de verdade de um segmento (para o "puxar para cima" ir para a próxima do mesmo segmento).
// Sem servidor (demonstração): lista vazia e o app usa só as lives de exemplo.
export async function realLivesOf(cat) {
  if (!serverOn() || !cat) return [];
  try {
    const list = await api('GET', `/lives?cat=${encodeURIComponent(cat)}`);
    return (list || []).map((l) => ({ ...l, real: true, photo: null, tag: l.segmento || 'Ao vivo', viewers: l.viewers || 0 }));
  } catch (e) {
    return [];
  }
}

// Abre a live no servidor (para transmitir de verdade).
// Devolve { id } ou { id: null, reason } (modo demonstração: a live NÃO sai do aparelho), para a tela
// avisar com clareza em vez de parecer que está transmitindo.
export const LIVE_OFF_REASON = {
  sem_servidor: 'Você está numa conta de demonstração (sem ligação com o servidor do Realyz).',
  sem_componente: 'Este app não tem o componente de vídeo. Instale o APK mais novo.',
  offline: 'Sem ligação com o servidor do Realyz agora. Confira a internet.',
  video_off: 'O servidor de vídeo do Realyz está desligado.',
};
export async function openRealLive({ title, cat, hostType, source, segmento, link }) {
  if (!serverOn()) return { id: null, reason: 'sem_servidor' };
  // Console: o vídeo vem do YouTube/Twitch; não precisa do servidor de vídeo nem da câmera.
  if (source === 'console') {
    const l = await api('POST', '/lives', { title, cat, hostType, source, segmento, link });
    return { id: l.id, embed: l.embed };
  }
  if (!webrtcOk()) return { id: null, reason: 'sem_componente' };
  const st = await videoStatus(true);
  if (!st.on) return { id: null, reason: st.reason || 'video_off' };
  const l = await api('POST', '/lives', { title, cat, hostType, source, segmento });
  return { id: l.id };
}
export const endRealLive = (id) => id && api('POST', `/lives/${id}/end`).catch(() => {});

// Fechou a aba ou o navegador com a live no ar (site): avisa o servidor na saída, senão a live ficava
// aparecendo "ao vivo" para os outros sem imagem nenhuma.
let tokenSaida = null;
export const guardarTokenSaida = () => authToken().then((t) => (tokenSaida = t)).catch(() => {});
if (Platform.OS === 'web' && typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => {
    broadcastsOn().forEach((id) => {
      try {
        fetch(`${API_URL}/lives/${id}/end`, { method: 'POST', keepalive: true, headers: tokenSaida ? { Authorization: `Bearer ${tokenSaida}` } : {} });
      } catch (e) {}
    });
  });
}

// Faixa "Você está ao vivo · Encerrar": aparece em qualquer tela quando uma transmissão minha continua
// saindo do aparelho com a tela da live fechada. Encerrar para o vídeo e tira a live do ar no servidor.
export function LiveOnAirBar({ hidden }) {
  const { dispatch } = useStore();
  const [ids, setIds] = useState(broadcastsOn());
  useEffect(() => onBroadcasts(() => setIds(broadcastsOn())), []);
  if (!ids.length || hidden) return null;
  const encerrarJa = () => {
    const lista = broadcastsOn();
    setLiveOculta(false);
    stopAllBroadcasts();
    lista.forEach((id) => endRealLive(id));
    dispatch({ type: 'LIVE_END' });
  };
  const encerrar = () =>
    Alert.alert('Encerrar a sua live?', 'A live sai do ar para todo mundo e a câmera desliga.', [
      { text: 'Continuar ao vivo', style: 'cancel' },
      { text: 'Encerrar', style: 'destructive', onPress: encerrarJa },
    ]);
  // Voltar: abre de novo a tela da live (comentários, presentes, quem está assistindo).
  const onOpen = () => {
    const id = broadcastsOn()[0];
    api('GET', '/lives')
      .then((list) => {
        const l = (list || []).find((x) => x.id === id);
        if (!l) return Alert.alert('Live', 'Essa live já terminou.');
        dispatch({ type: 'LIVE_OPEN', live: { ...l, real: true, photo: null, tag: l.segmento || 'Ao vivo', viewers: l.viewers || 0 } });
      })
      .catch(() => Alert.alert('Live', 'Sem ligação com o Realyz agora. Tente de novo.'));
  };
  return (
    <View style={st.noArBar} accessibilityLiveRegion="polite">
      <View style={st.noArDot} />
      <TouchableOpacity style={{ flex: 1 }} onPress={onOpen} accessibilityLabel="Você está ao vivo. Voltar para a live">
        <Text style={st.noArText} numberOfLines={1}>Você está ao vivo</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={onOpen} style={[st.noArBtn, { marginRight: 8 }]} accessibilityLabel="Voltar para a live">
        <Text style={st.noArBtnT}>Voltar</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={encerrar} style={st.noArBtn} accessibilityLabel="Encerrar a transmissão">
        <Text style={st.noArBtnT}>Encerrar</Text>
      </TouchableOpacity>
    </View>
  );
}

// ---------- Chamadas de vídeo ----------
const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export function VideoCallHost() {
  const { state, dispatch } = useStore();
  const insets = useSafeAreaInsets();
  const [ringing, setRinging] = useState(null); // { id, from, kind }
  const [call, setCall] = useState(null); // sessão ativa
  const [remote, setRemote] = useState(null);
  const [who, setWho] = useState('');
  const [secs, setSecs] = useState(0);
  const [mute, setMute] = useState(false);
  const [cam, setCam] = useState(true);
  const enabled = !!(state.user && serverOn() && webrtcOk());
  usePrivateScreen(!!call, 'chamada-real');

  // Chamada que chega.
  useEffect(() => {
    if (!enabled) return;
    return onCallEvents((e) => {
      if (e.type === 'call' && e.data && !call) setRinging({ id: e.data.id, from: e.data.from || {}, kind: e.data.kind, ctx: e.data.ctx || null });
      if ((e.type === 'call-end' || e.type === 'call-answer') && ringing && e.data && e.data.id === ringing.id) setRinging(null);
    });
  }, [enabled, call, ringing]);

  // Convite sem resposta some sozinho em 1 minuto.
  useEffect(() => {
    if (!ringing) return;
    const t = setTimeout(() => setRinging(null), 60000);
    return () => clearTimeout(t);
  }, [ringing && ringing.id]);

  // Ligar para alguém (dispatch({ type: 'START_VIDEO_CALL', to, name })).
  useEffect(() => {
    const out = state.videoCall;
    if (!out || !enabled) return;
    dispatch({ type: 'CLEAR_VIDEO_CALL' });
    begin({ role: 'caller', to: out.to, kind: out.kind || 'video', ctx: out.ctx || null }, out.name);
  }, [state.videoCall && state.videoCall.at]);

  useEffect(() => {
    if (!remote) return;
    const t = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [remote]);

  const reset = () => {
    setCall(null);
    setRemote(null);
    setSecs(0);
    setMute(false);
    setCam(true);
  };
  const [kind, setKind] = useState('video');
  const begin = async (opts, name) => {
    setWho(name || 'Chamada');
    setKind(opts.kind === 'audio' ? 'audio' : 'video');
    // A tela da chamada aparece na hora ("Chamando…"), enquanto o aparelho libera microfone/câmera.
    let cancelada = false;
    const nada = () => {};
    setCall({ pendente: true, local: null, mute: nada, camera: nada, flip: nada, end: () => ((cancelada = true), reset()) });
    try {
      const s = await startCall({ ...opts, onRemote: setRemote, onEnd: reset });
      if (cancelada) return s.end();
      setCall(s);
    } catch (e) {
      reset();
      if (cancelada) return;
      const negado = e && /NotAllowed|Permission|denied/i.test(`${e.name} ${e.message}`);
      Alert.alert(
        'Não deu para ligar',
        negado
          ? `Permita ${opts.kind === 'audio' ? 'o microfone' : 'a câmera e o microfone'} para o Realyz (no aviso do navegador ou nas configurações do celular) e tente de novo.`
          : (e && e.message) || 'Confira a internet e tente de novo.'
      );
    }
  };

  // Convite do Date: caixa discreta no topo, sem toque, sem bip e sem vibração. Entrar só com Date+.
  if (ringing && !call && ringing.ctx === 'date') {
    const no = () => (declineCall(ringing.id), setRinging(null));
    const join = () => {
      if (!isDateSubscriber(state)) {
        Alert.alert('Assine o Date+ para entrar', 'Entrar em chamada de vídeo no Date é para assinantes. Assine em Encontros › Ajustes e peça um novo convite.');
        return no();
      }
      const r = ringing;
      setRinging(null);
      begin({ role: 'callee', callId: r.id, kind: r.kind, ctx: 'date' }, r.from.name);
    };
    return (
      <Modal visible transparent animationType="fade" onRequestClose={no}>
      <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { zIndex: 50 }]}>
        <View style={[st.invite, { top: insets.top + 8 }]}>
          <Text style={st.inviteTitle}>💘 {ringing.from.name || 'Seu crush'} chamou você para uma chamada de vídeo</Text>
          <Text style={st.inviteSub}>Convite do Date · só vocês dois</Text>
          <View style={{ flexDirection: 'row', marginTop: 10 }}>
            <TouchableOpacity style={[st.inviteBtn, { backgroundColor: '#F1F1F4' }]} onPress={no} accessibilityLabel="Recusar">
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: colors.text, fontWeight: '800' }}>Recusar</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[st.inviteBtn, { backgroundColor: '#E0567A', marginLeft: 10 }]} onPress={join} accessibilityLabel="Entrar agora">
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: '#fff', fontWeight: '800' }}>Entrar agora</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
      </Modal>
    );
  }
  if (ringing && !call) {
    return (
      <Modal visible transparent animationType="fade" onRequestClose={() => (declineCall(ringing.id), setRinging(null))}>
        <View style={st.ringBack}>
          <View style={st.ringCard}>
            <Ionicons name={ringing.kind === 'audio' ? 'call' : 'videocam'} size={34} color={colors.primary} />
            <Text style={st.ringName}>{ringing.from.name || 'Alguém do Realyz'}</Text>
            <Text style={st.ringSub}>{ringing.kind === 'audio' ? 'Chamada de voz' : 'Chamada de vídeo'} pelo Realyz</Text>
            <View style={{ flexDirection: 'row', marginTop: 18 }}>
              <TouchableOpacity style={[st.round, { backgroundColor: '#FF5A5F' }]} onPress={() => (declineCall(ringing.id), setRinging(null))} accessibilityLabel="Recusar">
                <Ionicons name="call" size={24} color="#fff" style={{ transform: [{ rotate: '135deg' }] }} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[st.round, { backgroundColor: '#1E9E63', marginLeft: 40 }]}
                onPress={() => {
                  const r = ringing;
                  setRinging(null);
                  begin({ role: 'callee', callId: r.id, kind: r.kind }, r.from.name);
                }}
                accessibilityLabel="Atender"
              >
                <Ionicons name="call" size={24} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  }
  if (!call) return null;
  return (
    <Modal visible animationType="fade" onRequestClose={() => call.end()}>
      <View style={{ flex: 1, backgroundColor: '#03050A' }}>
        {remote && kind !== 'audio' ? <RTCView streamURL={remote.toURL()} muted={false} style={StyleSheet.absoluteFill} objectFit="cover" /> : null}
        {/* Ligação de voz: o som do outro lado toca pelo player escondido (sem imagem). */}
        {remote && kind === 'audio' ? <RTCView streamURL={remote.toURL()} muted={false} style={{ width: 1, height: 1, opacity: 0 }} /> : null}
        <View style={{ paddingTop: insets.top + 24, alignItems: 'center' }}>
          <Text style={st.callName}>{who}</Text>
          <Text style={st.callStatus}>{remote ? `${kind === 'audio' ? 'Chamada de voz' : 'Chamada de vídeo'} · ${mmss(secs)}` : call.pendente ? `Liberando ${kind === 'audio' ? 'o microfone' : 'a câmera e o microfone'}…` : 'Chamando…'}</Text>
        </View>
        {call.local && cam && kind !== 'audio' ? (
          <View style={[st.self, { top: insets.top + 90 }]}>
            <RTCView streamURL={call.local.toURL()} style={{ flex: 1 }} objectFit="cover" mirror zOrder={1} />
          </View>
        ) : null}
        <View style={[st.bar, { bottom: 30 + insets.bottom }]}>
          <Btn icon={mute ? 'mic-off' : 'mic'} on={mute} onPress={() => (call.mute(!mute), setMute(!mute))} />
          {kind === 'audio' ? null : (
            <>
              <Btn icon={cam ? 'videocam' : 'videocam-off'} on={!cam} onPress={() => (call.camera(!cam), setCam(!cam))} />
              <Btn icon="camera-reverse" onPress={() => call.flip()} />
            </>
          )}
          <TouchableOpacity style={[st.round, { backgroundColor: '#FF5A5F' }]} onPress={() => call.end()} accessibilityLabel="Encerrar">
            <Ionicons name="call" size={24} color="#fff" style={{ transform: [{ rotate: '135deg' }] }} />
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
const Btn = ({ icon, on, onPress }) => (
  <TouchableOpacity style={[st.round, { backgroundColor: on ? '#fff' : 'rgba(255,255,255,0.18)' }]} onPress={onPress}>
    <Ionicons name={icon} size={22} color={on ? colors.dark : '#fff'} />
  </TouchableOpacity>
);

const st = StyleSheet.create({
  noArBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E5484D', paddingHorizontal: 12, paddingVertical: 7 },
  noArDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#fff', marginRight: 8 },
  noArText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  noArBtn: { backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  noArBtnT: { color: '#E5484D', fontWeight: '800', fontSize: 12 },
  // Webcam em 4:3 (telinha de computador), não deitada como celular.
  camPrev: { width: 200, height: 150, borderRadius: 12, overflow: 'hidden', borderWidth: 2, borderColor: '#F5C331', margin: 6, backgroundColor: '#000' },
  prevRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'center', marginBottom: 6 },
  prevBox: { width: 480, maxWidth: '100%', aspectRatio: 16 / 9, borderRadius: 12, overflow: 'hidden', borderWidth: 2, borderColor: 'rgba(255,255,255,0.35)', margin: 6, backgroundColor: '#000' },
  prevTag: { position: 'absolute', left: 6, bottom: 6, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  prevTagT: { color: '#fff', fontSize: 10.5, fontWeight: '700' },
  waitBox: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#0B0D12', paddingHorizontal: 28 },
  waitText: { color: '#fff', marginTop: 10, textAlign: 'center', lineHeight: 20 },
  waitBtn: { marginTop: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 8 },
  screenBox: { backgroundColor: '#0B1124', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  screenTitle: { color: '#fff', fontWeight: '800', fontSize: 18, marginTop: 12, textAlign: 'center' },
  pretaBox: { backgroundColor: 'rgba(229,72,77,0.16)', borderColor: '#E5484D', borderWidth: 1, borderRadius: 12, padding: 14, marginTop: 14, maxWidth: 520, alignItems: 'center' },
  pretaTitle: { color: '#fff', fontWeight: '800', fontSize: 15, textAlign: 'center' },
  pretaText: { color: 'rgba(255,255,255,0.85)', fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: 6 },
  pretaLink: { marginTop: 10, paddingVertical: 4 },
  pretaLinkT: { color: 'rgba(255,255,255,0.75)', fontSize: 12, textDecorationLine: 'underline', textAlign: 'center' },
  trocarBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14, borderWidth: 1, borderColor: '#FFD66B', borderRadius: 22, paddingHorizontal: 16, paddingVertical: 8 },
  trocarT: { color: '#FFD66B', fontWeight: '800', fontSize: 13.5 },
  trocaMsg: { color: '#FFB4B4', fontSize: 12.5, marginTop: 8, textAlign: 'center' },
  trocaDica: { color: 'rgba(255,255,255,0.55)', fontSize: 11.5, marginTop: 8, textAlign: 'center', maxWidth: 520 },
  pretaBtn: { backgroundColor: '#F5C331', paddingVertical: 10, paddingHorizontal: 18, borderRadius: 22, marginTop: 10 },
  screenText: { color: 'rgba(255,255,255,0.8)', fontSize: 14, marginTop: 8, textAlign: 'center', lineHeight: 20 },
  flip: { position: 'absolute', right: 16, top: 120, width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center' },
  invite: { position: 'absolute', left: 12, right: 12, backgroundColor: '#fff', borderRadius: 18, padding: 14, elevation: 8, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  inviteTitle: { color: colors.text, fontWeight: '800' },
  inviteSub: { color: colors.muted, fontSize: 12, marginTop: 2 },
  inviteBtn: { flex: 1, borderRadius: 12, paddingVertical: 11, alignItems: 'center' },
  ringBack: { flex: 1, backgroundColor: 'rgba(3,5,10,0.6)', alignItems: 'center', justifyContent: 'center', padding: 30 },
  ringCard: { width: '100%', backgroundColor: '#fff', borderRadius: 24, padding: 24, alignItems: 'center' },
  ringName: { fontSize: 20, fontWeight: '800', color: colors.text, marginTop: 10 },
  ringSub: { fontSize: 13, color: colors.muted, marginTop: 4 },
  round: { width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center' },
  callName: { color: '#fff', fontSize: 22, fontWeight: '800' },
  callStatus: { color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  self: { position: 'absolute', right: 16, width: 110, height: 160, borderRadius: 16, overflow: 'hidden', backgroundColor: '#14120E' },
  bar: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-evenly' },
});
