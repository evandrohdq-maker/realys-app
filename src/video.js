// Vídeo do Realyz no celular (WebRTC):
//   - Live: o streamer envia UM vídeo para o servidor de vídeo do Realyz (WHIP) e quem assiste recebe
//     de lá (WHEP). Só usuário logado assiste: o servidor do app dá um passe para cada pessoa.
//   - Chamada 1 para 1 (consulta online, amigos, prestador): o vídeo vai direto de um celular para o
//     outro; o servidor do app só faz a apresentação (sinalização) e dá o retransmissor (TURN) se precisar.
// Sem servidor contratado (ou sem o componente de vídeo no aparelho), tudo cai no modo demonstração.
import { serverOn, api, connectEvents } from './api';
import { intervaloFundo } from './relogioFundo';

let RTC = null;
try {
  RTC = require('react-native-webrtc');
} catch (e) {
  RTC = null;
}
export const webrtcOk = () => !!(RTC && RTC.RTCPeerConnection);
export const RTCView = RTC ? RTC.RTCView : null;
// Só no site: janelinha do navegador (Picture-in-Picture) para a própria câmera durante a live.
export const openPip = RTC && RTC.openPip ? RTC.openPip : null;
export const closePip = RTC && RTC.closePip ? RTC.closePip : () => {};

let statusCache = null;
// O vídeo de verdade está ligado? (servidor do app + servidor de vídeo contratado + componente no app)
export async function videoStatus(force = false) {
  if (!serverOn() || !webrtcOk()) return { on: false, calls: false, reason: !serverOn() ? 'sem_servidor' : 'sem_componente' };
  if (statusCache && !force && Date.now() - statusCache.at < 60000) return statusCache;
  try {
    const s = await api('GET', '/video/status');
    statusCache = { ...s, at: Date.now() };
  } catch (e) {
    statusCache = { on: false, calls: false, reason: 'offline', at: Date.now() };
  }
  return statusCache;
}

const VIDEO_QUALITY = {
  '480p': { width: 854, height: 480, frameRate: 24 },
  '720p': { width: 1280, height: 720, frameRate: 30 },
};

// Câmera + microfone (frontal por padrão).
export async function openCamera({ front = true, quality = '720p', audioOnly = false } = {}) {
  const q = VIDEO_QUALITY[quality] || VIDEO_QUALITY['720p'];
  return RTC.mediaDevices.getUserMedia({
    audio: true,
    video: audioOnly ? false : { facingMode: front ? 'user' : 'environment', width: q.width, height: q.height, frameRate: q.frameRate },
  });
}

// Tela do celular + microfone (lives de jogos). O Android pede a permissão "Iniciar gravação ou
// transmissão?" e mostra o aviso fixo na barra de notificações enquanto a tela está sendo transmitida.
// O som do jogo não é capturado direto: vai pelo microfone (a voz do streamer e o que sai do alto-falante).
export const screenOk = () => !!(RTC && RTC.mediaDevices && RTC.mediaDevices.getDisplayMedia);

// Uma captura de tela só para o app inteiro: a live ("transmitir como gamer") e a sala da equipe
// (Arena ou Hub de Negócios) usam a MESMA captura. O Android só pergunta uma vez e nada briga.
// Cada uso pega a captura e devolve quando termina; ela só para quando ninguém mais usa.
let shared = null; // { stream, users }
// Pedido de tela em andamento: um segundo pedido no meio espera o primeiro (antes abria DUAS janelas
// de "escolher a tela" no computador, e a segunda cobria a primeira).
let pedindo = null;
const displayOpts = () =>
  typeof window !== 'undefined' && typeof document !== 'undefined'
    ? // displaySurface 'window': a escolha já abre na aba "Janela", onde aparecem os jogos abertos (ex.: RubinOT).
      { video: { displaySurface: 'window', frameRate: { ideal: 60, max: 60 }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false, selfBrowserSurface: 'exclude', surfaceSwitching: 'include', monitorTypeSurfaces: 'include', preferCurrentTab: false }
    : { video: true };
export async function acquireScreen() {
  if (!screenOk()) throw new Error(typeof document !== 'undefined' ? 'Este navegador não permite transmitir a tela. Use o Chrome ou o Edge no computador.' : 'Este celular não permite transmitir a tela.');
  if (pedindo) {
    try {
      await pedindo;
    } catch (e) {}
  }
  const alive = shared && shared.stream.getVideoTracks().some((t) => t.readyState !== 'ended');
  if (!alive) {
    let soltar;
    pedindo = new Promise((r) => (soltar = r));
    let stream;
    try {
      // No computador (Chrome/Edge): deixa escolher tela inteira, janela (o jogo) ou aba, em 1080p/60,
      // e não oferece a própria aba do Realyz (evita o efeito de espelho infinito).
      stream = await RTC.mediaDevices.getDisplayMedia(displayOpts());
    } catch (e) {
      pedindo = null;
      soltar();
      throw new Error('Você não liberou a transmissão da tela.');
    }
    shared = { stream, users: 0, clones: [], paused: false };
    pedindo = null;
    soltar();
  }
  shared.users += 1;
  // Cada uso recebe uma cópia da trilha (live e sala andam separadas e uma pode parar sem derrubar a outra).
  const orig = shared.stream.getVideoTracks()[0];
  const track = orig.clone ? orig.clone() : orig;
  if (track !== orig) shared.clones.push(track);
  track.enabled = !shared.paused;
  return track;
}
// Pausa automática (senha, carteira, Pix...): vale para tudo que usa a tela, live e salas juntas.
export function setScreenPaused(paused) {
  if (!shared) return;
  shared.paused = paused;
  [shared.stream.getVideoTracks()[0], ...shared.clones].forEach((t) => {
    try {
      t.enabled = !paused;
    } catch (e) {}
  });
}
export function releaseScreen(track) {
  try {
    if (track && shared && track !== shared.stream.getVideoTracks()[0]) {
      track.stop();
      shared.clones = shared.clones.filter((t) => t !== track);
    }
  } catch (e) {}
  if (!shared) return;
  shared.users -= 1;
  if (shared.users <= 0) {
    try {
      shared.stream.getTracks().forEach((t) => t.stop());
    } catch (e) {}
    shared = null;
  }
}
export const screenInUse = () => !!(shared && shared.users > 0);

// Escolher de novo o que transmitir (outra janela, o jogo reaberto, a tela inteira) SEM encerrar a live.
// Precisa: o jogo foi minimizado ou mudou de tela cheia e a captura ficou preta, ou a janela fechou.
// A captura nova passa a ser a compartilhada (live e salas continuam contando igual); a velha é desligada.
export async function swapScreen(oldTrack) {
  let novo;
  try {
    novo = await RTC.mediaDevices.getDisplayMedia(displayOpts());
  } catch (e) {
    throw new Error('Nenhuma janela escolhida. A transmissão continua com a imagem de antes.');
  }
  const prev = shared;
  shared = { stream: novo, users: prev ? prev.users : 1, clones: prev ? prev.clones.filter((t) => t !== oldTrack) : [], paused: prev ? prev.paused : false };
  try {
    if (oldTrack) oldTrack.stop();
  } catch (e) {}
  try {
    if (prev) prev.stream.getTracks().forEach((t) => t.stop());
  } catch (e) {}
  const orig = novo.getVideoTracks()[0];
  const track = orig.clone ? orig.clone() : orig;
  if (track !== orig) shared.clones.push(track);
  track.enabled = !shared.paused;
  return track;
}

// Tela do celular + microfone (lives de jogos). O Android pede a permissão "Iniciar gravação ou
// transmissão?" e mostra o aviso fixo na barra de notificações enquanto a tela está sendo transmitida.
// Minimizar o Realyz não para a transmissão: o jogo (ou o que estiver na tela) continua indo.
// O som do jogo não é capturado direto: vai pelo microfone (a voz do streamer e o que sai do alto-falante).
export async function openScreen() {
  const video = await acquireScreen();
  let mic = null;
  try {
    mic = await RTC.mediaDevices.getUserMedia({ audio: true, video: false });
  } catch (e) {}
  const stream = new RTC.MediaStream([video, ...(mic ? mic.getAudioTracks() : [])]);
  stream._screenTrack = video;
  return stream;
}

// Para a captura local (tela + microfone) do jeito certo: devolve a tela compartilhada em vez de
// matar a trilha original (antes a sala/live seguinte precisava pedir a tela de novo).
export function stopLocal(stream) {
  try {
    if (stream && stream._screenTrack) {
      if (stream._stopCompose) stream._stopCompose();
      stream.getAudioTracks().forEach((t) => t.stop());
      releaseScreen(stream._screenTrack);
    } else stream && stream.getTracks().forEach((t) => t.stop());
  } catch (e) {}
}

// Transmissões saindo deste aparelho agora. Se a tela da live fechar e alguma ficar no ar, o App mostra
// a faixa "Você está ao vivo · Encerrar" (antes ficava rodando escondida, sem botão para parar).
const noAr = new Map(); // liveId → { stop, startedAt }
const noArSubs = new Set();
const noArEmit = () => noArSubs.forEach((fn) => fn(noAr.size));
export const broadcastsOn = () => [...noAr.keys()];
export const onBroadcasts = (fn) => (noArSubs.add(fn), () => noArSubs.delete(fn));
export function stopAllBroadcasts() {
  [...noAr.values()].forEach((b) => {
    try {
      b.stop();
    } catch (e) {}
  });
  noAr.clear();
  noArEmit();
}

const videoErr = (code, msg) => Object.assign(new Error(msg), { code });

// Só no computador: tela (o jogo) em tela cheia + a webcam de quem transmite num cantinho, juntas num
// vídeo só. Quem assiste vê o jogo e a pessoa jogando, como nas plataformas de stream.
// O desenho é feito num <canvas> e o relógio fica num Worker: assim continua a 30 quadros por segundo
// mesmo com a aba do Realyz escondida atrás do jogo (o navegador freia os relógios da aba escondida).
export const camOverScreenOk = () => typeof document !== 'undefined' && typeof Worker !== 'undefined' && !!(document.createElement('canvas').captureStream);
async function openScreenWithCam() {
  const screenTrack = await acquireScreen();
  let cam = null;
  try {
    // 4:3 (a imagem inteira da webcam). Pedir 16:9 fazia o navegador cortar o centro e o rosto ficava
    // com zoom demais. Se a webcam tiver zoom, usa o mais aberto.
    cam = await RTC.mediaDevices.getUserMedia({ audio: true, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, aspectRatio: { ideal: 4 / 3 }, frameRate: 30 } });
    try {
      const vt = cam.getVideoTracks()[0];
      const caps = vt && vt.getCapabilities ? vt.getCapabilities() : {};
      if (caps.zoom && caps.zoom.min != null) await vt.applyConstraints({ advanced: [{ zoom: caps.zoom.min }] });
    } catch (e) {}
  } catch (e) {
    cam = null;
  }
  let mic = cam && cam.getAudioTracks().length ? null : await RTC.mediaDevices.getUserMedia({ audio: true, video: false }).catch(() => null);
  const camTrack = cam && cam.getVideoTracks()[0];
  if (!camTrack) {
    // Sem webcam (ou não liberada): vai só a tela, como antes.
    const stream = new RTC.MediaStream([screenTrack, ...((cam || mic) ? (cam || mic).getAudioTracks() : [])]);
    stream._screenTrack = screenTrack;
    return stream;
  }
  const mkVideo = (tracks) => {
    const v = document.createElement('video');
    v.muted = true;
    v.playsInline = true;
    v.srcObject = new MediaStream(tracks);
    // Fica na página (invisível, 2 px): fora da página o Chrome pode parar de atualizar o vídeo quando a
    // aba do Realyz vai para trás do jogo, e o desenho saía preto.
    v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0.01;pointer-events:none;z-index:-1';
    try {
      document.body.appendChild(v);
    } catch (e) {}
    v.play().catch(() => {});
    return v;
  };
  const vScreen = mkVideo([screenTrack]);
  const vCam = mkVideo([camTrack]);
  const s = screenTrack.getSettings ? screenTrack.getSettings() : {};
  const W = Math.min(1920, s.width || 1280);
  const H = Math.min(1080, s.height || 720);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const draw = () => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    if (vScreen.videoWidth) {
      // Tela inteira, sem cortar (barras pretas se a proporção for diferente).
      const r = Math.min(W / vScreen.videoWidth, H / vScreen.videoHeight);
      const w = vScreen.videoWidth * r;
      const h = vScreen.videoHeight * r;
      ctx.drawImage(vScreen, (W - w) / 2, (H - h) / 2, w, h);
    }
    if (vCam.videoWidth && camTrack.enabled && camTrack.readyState === 'live') {
      // Webcam no canto de baixo à direita, com borda dourada (cantinho do streamer).
      const cw = Math.round(W * 0.24);
      const ch = Math.round((cw * vCam.videoHeight) / vCam.videoWidth);
      const x = W - cw - Math.round(W * 0.02);
      const y = H - ch - Math.round(H * 0.03);
      const rad = Math.round(cw * 0.06);
      ctx.save();
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, cw, ch, rad);
      else ctx.rect(x, y, cw, ch);
      ctx.clip();
      // Espelhado como num espelho, igual à prévia que a pessoa vê de si mesma.
      ctx.translate(x + cw, y);
      ctx.scale(-1, 1);
      ctx.drawImage(vCam, 0, 0, cw, ch);
      ctx.restore();
      ctx.lineWidth = Math.max(3, Math.round(W * 0.003));
      ctx.strokeStyle = '#F5C331';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, cw, ch, rad);
      else ctx.rect(x, y, cw, ch);
      ctx.stroke();
    }
  };
  const worker = new Worker(URL.createObjectURL(new Blob(['setInterval(function(){postMessage(0)},33)'], { type: 'text/javascript' })));
  worker.onmessage = draw;
  const out = canvas.captureStream(30);
  const audio = (cam && cam.getAudioTracks().length ? cam : mic) ? (cam && cam.getAudioTracks().length ? cam : mic).getAudioTracks() : [];
  const stream = new RTC.MediaStream([...out.getVideoTracks(), ...audio]);
  stream._screenTrack = screenTrack;
  // Só a webcam, para a prévia de quem transmite (e a janelinha Picture-in-Picture).
  stream._camPreview = new RTC.MediaStream([camTrack]);
  // Trocou a janela/jogo: o desenho passa a usar a captura nova (o vídeo que sai é o mesmo, a live não cai).
  stream._setScreen = (t) => {
    vScreen.srcObject = new MediaStream([t]);
    vScreen.play().catch(() => {});
  };
  stream._stopCompose = () => {
    try {
      worker.terminate();
    } catch (e) {}
    out.getTracks().forEach((t) => t.stop());
    camTrack.stop();
    vScreen.srcObject = null;
    vCam.srcObject = null;
    vScreen.remove();
    vCam.remove();
  };
  return stream;
}

// Só no computador: confere se a captura da tela está vindo PRETA (o problema do Windows com duas placas
// de vídeo, jogo em tela cheia exclusiva ou programa que bloqueia a captura). Olha a imagem da própria
// captura (não a prévia) a cada 2,5 s; 4 vezes seguidas toda preta = avisa com onPreta(true).
// Quando volta a ter imagem, onPreta(false). Devolve a função para parar de conferir.
export function vigiarTelaPreta(track, onPreta) {
  if (typeof document === 'undefined' || !track) return () => {};
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 36;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  const ic = typeof ImageCapture !== 'undefined' ? (() => { try { return new ImageCapture(track); } catch (e) { return null; } })() : null;
  let v = null;
  if (!ic) {
    v = document.createElement('video');
    v.muted = true;
    v.playsInline = true;
    v.srcObject = new MediaStream([track]);
    v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0.01;pointer-events:none;z-index:-1';
    try {
      document.body.appendChild(v);
    } catch (e) {}
    v.play().catch(() => {});
  }
  let pretas = 0;
  let avisou = false;
  let parado = false;
  const conferir = async () => {
    if (parado || track.readyState !== 'live' || !track.enabled) return;
    try {
      let fonte = null;
      if (ic) fonte = await ic.grabFrame();
      else if (v && v.videoWidth) fonte = v;
      if (!fonte) return;
      ctx.drawImage(fonte, 0, 0, 64, 36);
      if (fonte.close) fonte.close();
      const d = ctx.getImageData(0, 0, 64, 36).data;
      // Quase toda preta: menos de 2% dos pontos com alguma luz. Antes exigia TODOS os pontos pretos, e o
      // cursor do mouse (que o Windows desenha por cima do jogo preto) fazia o aviso nunca aparecer.
      // Jogo escuro de verdade sempre tem mais luz que isso (menu, texto, barra de vida).
      let claros = 0;
      for (let i = 0; i < d.length; i += 4) if (Math.max(d[i], d[i + 1], d[i + 2]) > 24) claros += 1;
      if (claros < (d.length / 4) * 0.02) pretas += 1;
      else pretas = 0;
      if (pretas >= 4 && !avisou) {
        avisou = true;
        onPreta(true);
      } else if (pretas === 0 && avisou) {
        avisou = false;
        onPreta(false);
      }
    } catch (e) {}
  };
  const timer = setInterval(conferir, 2500);
  return () => {
    parado = true;
    clearInterval(timer);
    if (v) {
      v.srcObject = null;
      v.remove();
    }
  };
}

// Espera o celular juntar os caminhos de rede (no máximo 2,5 s) antes de mandar a oferta.
const gathered = (pc) =>
  new Promise((resolve) => {
    if (pc.iceGatheringState === 'complete') return resolve();
    const t = setTimeout(resolve, 2500);
    pc.addEventListener('icegatheringstatechange', () => {
      if (pc.iceGatheringState === 'complete') {
        clearTimeout(t);
        resolve();
      }
    });
  });

// WHIP/WHEP: manda a oferta (SDP) com o passe e recebe a resposta do servidor de vídeo.
async function negotiate(pc, url, token) {
  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);
  await gathered(pc);
  const sep = url.includes('?') ? '&' : '?';
  // Sem resposta do servidor de vídeo em 15 s: para de esperar e avisa (antes ficava carregando para sempre).
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const limite = setTimeout(() => ctl && ctl.abort(), 15000);
  let res;
  try {
    res = await fetch(`${url}${sep}token=${encodeURIComponent(token)}`, {
      signal: ctl ? ctl.signal : undefined,
      method: 'POST',
      headers: { 'Content-Type': 'application/sdp', Authorization: `Bearer ${token}` },
      body: pc.localDescription.sdp,
    });
  } catch (e) {
    throw videoErr('sem_resposta', 'O servidor de vídeo do Realyz não respondeu.');
  } finally {
    clearTimeout(limite);
  }
  // 404: o servidor de vídeo está no ar, mas a imagem de quem transmite ainda não chegou nele.
  if (res.status === 404) throw videoErr('sem_sinal', 'A imagem de quem transmite ainda não chegou ao servidor de vídeo.');
  if (!res.ok) throw videoErr(res.status === 401 ? 'sem_permissao' : 'erro_video', res.status === 401 ? 'Sem permissão para essa transmissão.' : `O servidor de vídeo recusou (erro ${res.status}).`);
  const answer = await res.text();
  await pc.setRemoteDescription(new RTC.RTCSessionDescription({ type: 'answer', sdp: answer }));
  const loc = res.headers.get('location');
  return loc ? new URL(loc, url).toString() : null;
}

const closeAll = (pc, stream, resource, token) => {
  try {
    if (resource) fetch(resource, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
  } catch (e) {}
  try {
    if (stream && stream._screenTrack) {
      if (stream._stopCompose) stream._stopCompose();
      stream.getAudioTracks().forEach((t) => t.stop());
      releaseScreen(stream._screenTrack);
    } else stream && stream.getTracks().forEach((t) => t.stop());
  } catch (e) {}
  try {
    pc && pc.close();
  } catch (e) {}
};

// Streamer: abre a câmera e transmite na live (que já foi aberta com POST /lives).
export async function startBroadcast(liveId, { front = true, screen = false, withCam = false, onState } = {}) {
  const s = await api('POST', `/lives/${liveId}/stream`);
  const stream = screen ? (withCam && camOverScreenOk() ? await openScreenWithCam() : await openScreen()) : await openCamera({ front, quality: s.quality });
  const pc = new RTC.RTCPeerConnection({ iceServers: s.iceServers });
  stream.getTracks().forEach((t) => pc.addTrack(t, stream));
  let resource = null;
  try {
    resource = await negotiate(pc, s.whip, s.token);
  } catch (e) {
    closeAll(pc, stream);
    throw e;
  }
  if (onState) pc.addEventListener('connectionstatechange', () => onState(pc.connectionState));
  let parado = false;
  // Sinal de vida para o servidor a cada 30 s. Se a live já foi encerrada lá (por outra tela, pelo
  // botão Encerrar ou por falta de sinal), a câmera/tela daqui desliga sozinha.
  const pingar = () =>
    api('POST', `/lives/${liveId}/ping`)
      .then((r) => r && r.status && r.status !== 'ao_vivo' && stop())
      .catch(() => {});
  // Relógio que não congela com o jogo aberto (antes o sinal parava e a live caía em ~1 min).
  const pararPing = intervaloFundo(pingar, 20000);
  pingar();
  const stop = () => {
    if (parado) return;
    parado = true;
    pararPing();
    noAr.delete(liveId);
    noArEmit();
    closeAll(pc, stream, resource, s.token);
  };
  // Uma transmissão por live: se já havia outra (ficou presa), ela para antes.
  const velha = noAr.get(liveId);
  if (velha) velha.stop();
  noAr.set(liveId, { stop, startedAt: Date.now() });
  noArEmit();
  return {
    stream,
    pc,
    flip: () => stream.getVideoTracks().forEach((t) => t._switchCamera && t._switchCamera()),
    mute: (on) => stream.getAudioTracks().forEach((t) => (t.enabled = !on)),
    // Live de tela: escolhe outra janela/jogo e continua no ar (tem que vir de um clique da pessoa).
    trocarTela: stream._screenTrack
      ? async () => {
          const velha = stream._screenTrack;
          const nova = await swapScreen(velha);
          if (stream._setScreen) stream._setScreen(nova);
          else {
            const sender = pc.getSenders().find((x) => x.track && x.track.kind === 'video');
            if (sender) await sender.replaceTrack(nova);
            try {
              stream.removeTrack(velha);
              stream.addTrack(nova);
            } catch (e) {}
          }
          stream._screenTrack = nova;
          return nova;
        }
      : null,
    stop,
  };
}

// Espectador: recebe o vídeo da live.
export async function watchLive(liveId, onStream, onState) {
  const w = await api('GET', `/lives/${liveId}/watch`);
  const pc = new RTC.RTCPeerConnection({ iceServers: w.iceServers });
  pc.addTransceiver('video', { direction: 'recvonly' });
  pc.addTransceiver('audio', { direction: 'recvonly' });
  pc.addEventListener('track', (e) => e.streams && e.streams[0] && onStream(e.streams[0]));
  if (onState) pc.addEventListener('connectionstatechange', () => onState(pc.connectionState));
  let resource;
  try {
    resource = await negotiate(pc, w.whep, w.token);
  } catch (e) {
    closeAll(pc);
    throw e;
  }
  return { pc, stop: () => closeAll(pc, null, resource, w.token) };
}

// ---------- Ligação de auditoria (venda de internet) ----------
// Só voz, passando pelo servidor de vídeo (para o Realyz gravar): manda a própria voz (WHIP) e ouve a do
// outro lado (WHEP). A voz do outro pode demorar uns segundos para chegar: tenta ouvir de novo até conseguir.
export async function vozAuditoria({ whip, whep, tokenEnvio, tokenOuvir, iceServers, onRemote, onState }) {
  if (!webrtcOk()) throw videoErr('sem_webrtc', 'Este aparelho não faz ligações pelo Realyz. Atualize o app.');
  const stream = await openCamera({ audioOnly: true });
  const pc = new RTC.RTCPeerConnection({ iceServers });
  stream.getTracks().forEach((t) => pc.addTrack(t, stream));
  let envio = null;
  try {
    envio = await negotiate(pc, whip, tokenEnvio);
  } catch (e) {
    closeAll(pc, stream);
    throw e;
  }
  if (onState) pc.addEventListener('connectionstatechange', () => onState(pc.connectionState));
  let parado = false;
  let pc2 = null;
  let ouvido = null;
  let audio = null;
  const tocar = (st) => {
    if (onRemote) onRemote(st);
    // No site o som do outro lado precisa de um elemento de áudio; no celular toca sozinho.
    if (typeof Audio !== 'undefined' && typeof document !== 'undefined') {
      try { audio = new Audio(); audio.srcObject = st; audio.play().catch(() => {}); } catch (e) {}
    }
  };
  const ouvir = async (tentativa = 0) => {
    if (parado) return;
    pc2 = new RTC.RTCPeerConnection({ iceServers });
    pc2.addTransceiver('audio', { direction: 'recvonly' });
    pc2.addEventListener('track', (e) => e.streams && e.streams[0] && tocar(e.streams[0]));
    try {
      ouvido = await negotiate(pc2, whep, tokenOuvir);
    } catch (e) {
      closeAll(pc2);
      pc2 = null;
      if (!parado && tentativa < 45) setTimeout(() => ouvir(tentativa + 1), 2000);
    }
  };
  ouvir();
  return {
    mute: (on) => stream.getAudioTracks().forEach((t) => (t.enabled = !on)),
    stop: () => {
      if (parado) return;
      parado = true;
      try { audio && audio.pause(); } catch (e) {}
      closeAll(pc, stream, envio, tokenEnvio);
      if (pc2) closeAll(pc2, null, ouvido, tokenOuvir);
    },
  };
}

// ---------- Chamada de vídeo 1 para 1 ----------
// Eventos que chegam pelo WebSocket: call (tocando), call-answer, call-signal, call-end.
const listeners = new Set();
let disconnect = null;
export function onCallEvents(fn) {
  listeners.add(fn);
  if (!disconnect && serverOn()) disconnect = connectEvents((e) => /^call/.test(e.type) && listeners.forEach((l) => l(e)));
  return () => {
    listeners.delete(fn);
    if (!listeners.size && disconnect) {
      disconnect();
      disconnect = null;
    }
  };
}

// Cria a ligação. role 'caller' (quem liga) ou 'callee' (quem atende). onRemote(stream) mostra o outro.
export async function startCall({ role, callId, to, kind = 'video', ctx = null, onRemote, onEnd }) {
  // Prepara tudo ANTES de tocar/atender: câmera, conexão e escuta dos sinais (nenhum sinal se perde).
  const { iceServers } = await api('GET', '/video-calls/ice');
  const local = await openCamera({ front: true, quality: '480p', audioOnly: kind === 'audio' });
  const pc = new RTC.RTCPeerConnection({ iceServers });
  local.getTracks().forEach((t) => pc.addTrack(t, local));
  pc.addEventListener('track', (e) => e.streams && e.streams[0] && onRemote && onRemote(e.streams[0]));
  let id = callId;
  const send = (data) => id && api('POST', `/video-calls/${id}/signal`, { data }).catch(() => {});
  pc.addEventListener('icecandidate', (e) => e.candidate && send({ candidate: e.candidate }));
  let ended = false;
  let off = () => {};
  const end = (notify = true) => {
    if (ended) return;
    ended = true;
    off();
    if (notify && id) api('POST', `/video-calls/${id}/end`).catch(() => {});
    closeAll(pc, local);
    onEnd && onEnd();
  };
  off = onCallEvents(async (e) => {
    if (!e.data || !id || e.data.id !== id) return;
    try {
      if (e.type === 'call-end' || (e.type === 'call-answer' && !e.data.accept)) return end(false);
      if (e.type === 'call-answer' && e.data.accept && role === 'caller') {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        send({ sdp: offer });
      }
      if (e.type === 'call-signal') {
        const d = e.data.data || {};
        if (d.sdp) {
          await pc.setRemoteDescription(new RTC.RTCSessionDescription(d.sdp));
          if (d.sdp.type === 'offer') {
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            send({ sdp: answer });
          }
        } else if (d.candidate) {
          await pc.addIceCandidate(new RTC.RTCIceCandidate(d.candidate)).catch(() => {});
        }
      }
    } catch (err) {}
  });
  try {
    if (role === 'caller') id = (await api('POST', '/video-calls', { to, kind, ctx })).id;
    else await api('POST', `/video-calls/${id}/answer`, { accept: true });
  } catch (err) {
    end(false);
    throw err;
  }
  return {
    id,
    local,
    pc,
    end,
    mute: (on) => local.getAudioTracks().forEach((t) => (t.enabled = !on)),
    camera: (on) => local.getVideoTracks().forEach((t) => (t.enabled = on)),
    flip: () => local.getVideoTracks().forEach((t) => t._switchCamera && t._switchCamera()),
  };
}

export const declineCall = (id) => api('POST', `/video-calls/${id}/answer`, { accept: false }).catch(() => {});
