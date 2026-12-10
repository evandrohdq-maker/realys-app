// Janelinha por cima dos outros apps (picture-in-picture do Android), como no YouTube Premium.
// Dentro da janelinha aparece SÓ o player que a pessoa está usando, nunca o app inteiro:
//   - rádio: a logo, o nome e o AO VIVO;   - TV: o vídeo do canal;   - live: o vídeo da live.
// A janelinha abre sozinha ao sair do Realyz (Android 12+) ou pelo botão de janela do player.
// O próprio Android põe nela os botões de abrir em tela cheia e de fechar, e deixa arrastar.
// Precisa do APK novo (módulo nativo RealysUpdater); sem ele, nada muda.
import { useEffect, useRef, useState } from 'react';
import { useWindowDimensions, Platform, PixelRatio } from 'react-native';

let N = null;
try {
  N = require('expo-modules-core').requireOptionalNativeModule('RealysUpdater');
} catch (e) {
  N = null;
}
const call = (fn, ...a) => {
  try {
    return N && N[fn] ? N[fn](...a) : false;
  } catch (e) {
    return false;
  }
};

// Formato da janelinha: TV e rádio deitadas (16:9), live em pé (9:16).
export const PIP_SHAPE = { tv: [16, 9], radio: [16, 9], live: [9, 16] };
export const pipOk = () => !!call('canPip');
export const setAutoPip = (on, kind = 'radio') => call('setAutoPip', !!on, ...(PIP_SHAPE[kind] || PIP_SHAPE.radio));
export const enterPip = (kind = 'radio') => call('enterPip', ...(PIP_SHAPE[kind] || PIP_SHAPE.radio));
export const isInPipNow = () => !!call('isInPip');

// Lugar do player na tela: ao sair do app, o Android encolhe só esse pedaço para a janelinha
// (sem o app inteiro aparecer por um instante). Use: const marcar = usePipRect(ref, ativo);
// <View ref={ref} onLayout={marcar}>. Sai da tela ou desativa: o lugar é apagado.
let rectDono = null;
export function usePipRect(ref, active) {
  const dono = useRef({ ultimo: '' }).current;
  const marcar = () => {
    if (!active || !ref.current || !ref.current.measureInWindow) return;
    ref.current.measureInWindow((x, y, w, h) => {
      if (!w || !h) return;
      const k = PixelRatio.get();
      const r = [Math.round(x * k), Math.round(y * k), Math.round(w * k), Math.round(h * k)];
      // Só avisa o Android quando mudou (a página rolou, girou etc.).
      if (rectDono === dono && dono.ultimo === r.join()) return;
      rectDono = dono;
      dono.ultimo = r.join();
      call('setPipRect', ...r);
    });
  };
  useEffect(() => {
    if (!active) return undefined;
    // Confere de novo a cada segundo: a página pode rolar sem o player mudar de tamanho.
    const t = setTimeout(marcar, 300);
    const i = setInterval(marcar, 1000);
    return () => (clearTimeout(t), clearInterval(i));
  }, [active]);
  useEffect(
    () => () => {
      if (rectDono === dono) {
        rectDono = null;
        dono.ultimo = '';
        call('setPipRect', 0, 0, 0, 0);
      }
    },
    [],
  );
  useEffect(() => {
    if (!active && rectDono === dono) {
      rectDono = null;
      dono.ultimo = '';
      call('setPipRect', 0, 0, 0, 0);
    }
  }, [active]);
  return marcar;
}

// Microfone ou ligação ocupados (ditado, assistente, chamada): o Android avisa e o app pausa o som.
export const watchMic = (on) => call('watchMic', !!on);
export function onMicBusy(fn) {
  if (!N || !N.addListener) return () => {};
  const sub = N.addListener('onMicBusy', (e) => fn(!!(e && e.busy)));
  return () => sub && sub.remove && sub.remove();
}

// ---------- Estado único "estou na janelinha" ----------
let inPip = false;
const subs = new Set();
export const pipState = () => inPip;
export function setPipState(v) {
  if (v === inPip) return;
  inPip = v;
  subs.forEach((fn) => fn(v));
}
export function onPipState(fn) {
  subs.add(fn);
  return () => subs.delete(fn);
}
// A janela do app encolhida (as duas medidas pequenas) só acontece na janelinha. Isso vale
// mesmo se o aviso do Android se perder (ex.: segunda vez que minimiza pelo botão do meio):
// nas três formas de minimizar aparece só a capa/vídeo do que está tocando, nunca o app inteiro.
export const smallWindow = (w) => !!w && w.width < 500 && w.height < 500;
export function usePipState() {
  const [v, setV] = useState(inPip);
  const win = useWindowDimensions();
  useEffect(() => onPipState(setV), []);
  return v || smallWindow(win);
}

// ---------- Minimizar o Realyz ----------
// O que está tocando agora (o PipManager atualiza): 'radio' | 'tv' | 'live' | null.
let playing = null;
export const setPlayingKind = (k) => (playing = k);
export const playingKind = () => playing;
// Botão minimizar do player e voltar 2x: com algo tocando vira a janelinha do player (capa da
// rádio, vídeo da TV ou da live); sem nada tocando, o app só sai da frente. O som continua.
// Fechar o app (arrastar para fora dos apps abertos) é que encerra o som (TaskWatcherService).
export function minimizeApp(kind = playing) {
  const shape = PIP_SHAPE[kind] || PIP_SHAPE.radio;
  if (kind) setPipState(true); // já mostra só o player enquanto a janelinha abre
  return call('minimize', !!kind, ...shape);
}
export const watchTask = (on) => call('watchTask', !!on);

// O Android avisa na hora em que entra e sai da janelinha.
// closed = a pessoa fechou a janelinha no X (o Android confere e avisa).
export function onNativePip(fn) {
  if (!N || !N.addListener) return () => {};
  const sub = N.addListener('onPipChange', (e) => fn(!!(e && e.inPip), !!(e && e.closed)));
  return () => sub && sub.remove && sub.remove();
}

// ---------- Live aberta em tela cheia ----------
// A tela da live se registra aqui; ao sair do app, ela vira a janelinha da live (LiveFloat).
let liveHere = null; // { minimize }
export const registerLive = (h) => {
  liveHere = h;
  return () => {
    if (liveHere === h) liveHere = null;
  };
};
export const liveOpenNow = () => liveHere;

// ---------- Vídeo em tela cheia: TV, clipes e lives ----------
// Enquanto um vídeo está aberto, o Realyz gira junto com o celular: deitou, o vídeo ocupa a tela
// inteira (sem barras do Android); levantou, volta para a janela normal. O botão de tela cheia
// deita na marra, mesmo com a rotação do celular travada. Rádio e música só de áudio não giram.
export const setOrientation = (mode) => call('setOrientation', mode);
export const setImmersive = (on) => call('setImmersive', !!on);

let rotateUsers = 0; // quantos vídeos abertos pedem para girar
let forcedLand = false; // tela cheia pelo botão
let backToAuto = null;
const applyOrientation = () => setOrientation(forcedLand ? 'landscape' : rotateUsers > 0 ? 'auto' : 'portrait');

// Algum vídeo está em tela cheia agora? As páginas do app (Modal) se escondem por trás dele.
let videoFull = false;
const fullSubs = new Set();
export const videoFullNow = () => videoFull;
function setVideoFull(v) {
  if (v === videoFull) return;
  videoFull = v;
  fullSubs.forEach((fn) => fn(v));
}
export function useVideoFullState() {
  const [v, setV] = useState(videoFull);
  useEffect(() => {
    fullSubs.add(setV);
    return () => fullSubs.delete(setV);
  }, []);
  return v;
}

// active: o vídeo está aberto. Devolve { full, enter, exit, toggle }.
// Site aberto no navegador de um celular (tela de toque pequena): girar o celular deita a página.
export function celularNoSite() {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const toque = 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
  const sw = (window.screen && window.screen.width) || window.innerWidth;
  const sh = (window.screen && window.screen.height) || window.innerHeight;
  return toque && Math.min(sw, sh) < 700;
}

// opts.celularNoSite: no site aberto no celular, deitar o celular também abre a tela cheia
// (o navegador gira a página, mas ela fica escondida atrás do player); levantou, volta à janelinha.
export function useVideoRotate(active, opts = {}) {
  const win = useWindowDimensions();
  const inPipNow = usePipState();
  const [forced, setForced] = useState(false);
  useEffect(() => {
    if (!active) return undefined;
    rotateUsers += 1;
    applyOrientation();
    return () => {
      rotateUsers = Math.max(0, rotateUsers - 1);
      if (rotateUsers === 0) forcedLand = false;
      setForced(false);
      applyOrientation();
    };
  }, [active]);
  // No celular: deitou, tela cheia. No computador (site) a tela já é 'deitada': o player começa
  // normal e só vai para a tela cheia quando a pessoa clica em expandir.
  const land = (Platform.OS !== 'web' || (!!opts.celularNoSite && celularNoSite())) && win.width > win.height;
  // Saiu pelo botão com o celular deitado: fica na janelinha até levantar o celular.
  const [saiuDeitado, setSaiuDeitado] = useState(false);
  useEffect(() => {
    if (!land) setSaiuDeitado(false);
  }, [land]);
  const full = !!active && !inPipNow && ((land && !saiuDeitado) || forced);
  useEffect(() => {
    if (!active) return undefined;
    setImmersive(full);
    setVideoFull(full);
    return () => {
      setImmersive(false);
      setVideoFull(false);
    };
  }, [full, active]);
  const enter = () => {
    clearTimeout(backToAuto);
    setSaiuDeitado(false);
    forcedLand = true;
    setForced(true);
    applyOrientation();
  };
  const exit = () => {
    clearTimeout(backToAuto);
    forcedLand = false;
    setForced(false);
    if (land) setSaiuDeitado(true);
    // Volta em pé na hora; depois de um instante, volta a girar com o celular.
    setOrientation('portrait');
    backToAuto = setTimeout(applyOrientation, 2500);
  };
  // Site: tela cheia de verdade do navegador (some a barra do Chrome e a do Windows). Esc ou F11
  // saem dela e o player volta para a janela.
  useEffect(() => {
    if (Platform.OS !== 'web' || !full || typeof window === 'undefined' || typeof document === 'undefined') return undefined;
    const el = document.documentElement;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!document.fullscreenElement && req) {
      try {
        const r = req.call(el);
        if (r && r.catch) r.catch(() => {});
      } catch (e) {}
    }
    let entered = !!document.fullscreenElement;
    const change = () => {
      if (document.fullscreenElement) entered = true;
      else if (entered) exit();
    };
    const key = (e) => e.key === 'Escape' && exit();
    document.addEventListener('fullscreenchange', change);
    window.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('fullscreenchange', change);
      window.removeEventListener('keydown', key);
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    };
  }, [full]);
  return { full, enter, exit, toggle: () => (full ? exit() : enter()) };
}

// ---------- Clipe em tela cheia: gira SÓ o player, nunca a página ----------
// O app fica sempre em pé. Deitou o celular com o clipe aberto: só o player abre em tela cheia,
// girado para o lado certo (sentido pelo sensor do celular); a página fica em pé, escondida atrás.
// Levantou o celular: volta para a janelinha. O nosso botão de tela cheia também deita o clipe na hora.
// Devolve { full, angulo (90 ou -90), enter, exit }.
let Sensor = null;
if (Platform.OS !== 'web') {
  try {
    Sensor = require('expo-sensors').Accelerometer;
  } catch (e) {
    Sensor = null;
  }
}
export function useGiroSoDoClipe(active) {
  const inPipNow = usePipState();
  const [lado, setLado] = useState(0); // 0 em pé; 90 ou -90 deitado
  const [forced, setForced] = useState(false);
  const [saiu, setSaiu] = useState(false); // saiu da tela cheia deitado: só volta depois de levantar
  const ultimoLado = useRef(90);
  const forcedRef = useRef(false);
  forcedRef.current = forced;
  const deitouForcado = useRef(false); // tela cheia pelo botão e o celular já deitou
  useEffect(() => {
    if (!active || !Sensor) return undefined;
    let sub = null;
    let candidato = null;
    let desde = 0;
    try {
      Sensor.setUpdateInterval(250);
      sub = Sensor.addListener((m) => {
        const x = (m && m.x) || 0;
        const y = (m && m.y) || 0;
        const z = (m && m.z) || 0;
        // Android: em pé, y ≈ +1; lado direito para baixo, x ≈ -1; lado esquerdo para baixo, x ≈ +1.
        if (Math.abs(z) > 0.85) return; // deitado na mesa: não decide nada
        let novo = null;
        if (Math.abs(x) > 0.7 && Math.abs(x) > Math.abs(y) + 0.25) novo = x < 0 ? -90 : 90;
        else if (y > 0.7 && y > Math.abs(x) + 0.25) novo = 0;
        if (novo == null) return;
        const agora = Date.now();
        if (novo !== candidato) {
          candidato = novo;
          desde = agora;
          return;
        }
        if (agora - desde >= 350) setLado((v) => (v === novo ? v : novo));
      });
    } catch (e) {}
    return () => {
      try {
        sub && sub.remove();
      } catch (e) {}
    };
  }, [active]);
  useEffect(() => {
    if (lado) ultimoLado.current = lado;
    if (lado === 0) {
      setSaiu(false);
      // Entrou pelo botão e o celular já tinha deitado: levantou, volta para a janelinha.
      if (forcedRef.current && deitouForcado.current) setForced(false);
      deitouForcado.current = false;
    } else if (forcedRef.current) deitouForcado.current = true;
  }, [lado]);
  useEffect(() => {
    if (!active) (setForced(false), setSaiu(false));
  }, [active]);
  const full = !!active && !inPipNow && (forced || (lado !== 0 && !saiu));
  useEffect(() => {
    if (!active) return undefined;
    setImmersive(full);
    setVideoFull(full);
    return () => {
      setImmersive(false);
      setVideoFull(false);
    };
  }, [full, active]);
  const enter = () => {
    deitouForcado.current = lado !== 0;
    setSaiu(false);
    setForced(true);
  };
  const exit = () => {
    setForced(false);
    if (lado !== 0) setSaiu(true);
  };
  return { full, angulo: lado || ultimoLado.current, enter, exit };
}
