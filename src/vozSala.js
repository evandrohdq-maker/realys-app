// Sala de voz da equipe do Realyz Lendas fora do jogo: quem sai do jogo falando continua na mesma sala.
// A voz roda numa página pequena e escondida (public/voz.html); aqui fica só o estado, para a faixa e os botões.
import { Platform } from 'react-native';

let N = null;
try {
  N = Platform.OS === 'android' ? require('expo-modules-core').requireOptionalNativeModule('RealysUpdater') : null;
} catch (e) {
  N = null;
}
// Android: com o Realyz minimizado o microfone só continua se houver um aviso fixo na barra de notificações.
const avisoFixo = (on) => {
  try {
    if (N && typeof N.salaVoz === 'function') N.salaVoz(!!on);
  } catch (e) {}
};

let sala = null; // { n, on, mudo, minha, lider, com: [nomes], fala: [nomes] }
let vez = 0;
let aviso = '';
let enviar = null; // manda recado para a página escondida
const subs = new Set();
const emit = () => subs.forEach((f) => f());
export const onSala = (f) => (subs.add(f), () => subs.delete(f));
export const salaAgora = () => sala;
export const avisoSala = () => aviso;
export const ligarEnvio = (f) => {
  enviar = f;
};
export function abrirSala() {
  aviso = '';
  sala = { n: ++vez, on: false, mudo: false, minha: false, lider: '', com: [], fala: [] };
  avisoFixo(true);
  emit();
}
export function mudarSala(x) {
  if (!sala) return;
  sala = { ...sala, ...x };
  emit();
}
export function fecharSala(txt) {
  if (!sala) return;
  sala = null;
  enviar = null;
  aviso = txt || '';
  avisoFixo(false);
  emit();
}
export const microfoneSala = () => enviar && enviar('rzsala:mudo');
export function sairDaSala() {
  if (enviar) enviar('rzsala:sai');
  const n = sala && sala.n;
  setTimeout(() => sala && sala.n === n && fecharSala(), 1200); // se a página não responder, fecha assim mesmo
}
