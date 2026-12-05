// Relógio que continua andando com o Realyz em segundo plano (Android).
//
// Por quê: no Android, o setInterval/setTimeout do React Native anda junto com o desenho da tela. Quando
// o streamer sai do Realyz e abre o jogo, eles CONGELAM. Resultado antigo: o sinal de vida da live
// (a cada 30 s) parava, e o servidor encerrava a live uns 30 s a 1 min depois de abrir o jogo; a cortina
// "abrindo o jogo" também nunca saía, e a telinha por cima do jogo parava de atualizar.
//
// Como: o APK novo tem um relógio nativo (RealysUpdater.bgTickStart) que manda um "tique" por segundo.
// Aqui cada tarefa confere no tique se já passou o tempo dela. Com o app na frente, no site, ou no APK
// antigo (sem o relógio nativo), usa o setInterval normal. Nunca roda a mesma tarefa duas vezes.
import { Platform } from 'react-native';

let N = null;
try {
  N = Platform.OS === 'android' ? require('expo-modules-core').requireOptionalNativeModule('RealysUpdater') : null;
} catch (e) {
  N = null;
}
const nativo = () => !!(N && typeof N.bgTickStart === 'function' && N.addListener);

const tarefas = new Set(); // { fn, ms, prox, uma }
let sub = null;

const bater = () => {
  const t = Date.now();
  [...tarefas].forEach((k) => {
    if (t < k.prox) return;
    if (k.uma) tarefas.delete(k);
    else k.prox = t + k.ms;
    try {
      const p = k.fn();
      if (p && p.catch) p.catch(() => {});
    } catch (e) {}
  });
  if (!tarefas.size) desligar();
};
const ligar = () => {
  if (sub) return;
  try {
    sub = N.addListener('onBgTick', bater);
    N.bgTickStart();
  } catch (e) {
    sub = null;
  }
};
const desligar = () => {
  if (!sub) return;
  try {
    sub.remove();
  } catch (e) {}
  sub = null;
  try {
    N.bgTickStop();
  } catch (e) {}
};

// Igual ao setInterval, mas não para com o app em segundo plano. Devolve a função para parar.
export function intervaloFundo(fn, ms) {
  if (!nativo()) {
    const t = setInterval(fn, ms);
    return () => clearInterval(t);
  }
  const k = { fn, ms, prox: Date.now() + ms, uma: false };
  tarefas.add(k);
  ligar();
  // O tique é de 1 em 1 s: para intervalos curtos (relógio da live) o setInterval cuida com o app na
  // frente e o tique cobre o segundo plano. A conferência de "prox" evita rodar duas vezes.
  const t = ms < 2000 ? setInterval(() => {
    const agora = Date.now();
    if (agora < k.prox) return;
    k.prox = agora + ms;
    try {
      fn();
    } catch (e) {}
  }, ms) : null;
  return () => {
    if (t) clearInterval(t);
    tarefas.delete(k);
    if (!tarefas.size) desligar();
  };
}

// Igual ao setTimeout, mas não para com o app em segundo plano. Devolve a função para cancelar.
export function esperaFundo(fn, ms) {
  if (!nativo()) {
    const t = setTimeout(fn, ms);
    return () => clearTimeout(t);
  }
  const k = { fn, ms, prox: Date.now() + ms, uma: true };
  tarefas.add(k);
  ligar();
  return () => {
    tarefas.delete(k);
    if (!tarefas.size) desligar();
  };
}
