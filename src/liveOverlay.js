// Telinha por cima do jogo durante a live de tela no celular (Android).
// O desenho fica no lado nativo (modules/realys-updater/.../LiveOverlay.kt): uma bolinha "AO VIVO"
// com o tempo e quantas pessoas assistem, que abre um painel transparente com os comentários
// correndo, presentes, curtidas e os botões microfone, pausar, abrir o Realyz e encerrar.
// Precisa do APK novo; sem ele (ou no site), nada acontece e a live segue normal.
import { Platform } from 'react-native';

let N = null;
try {
  N = Platform.OS === 'android' ? require('expo-modules-core').requireOptionalNativeModule('RealysUpdater') : null;
} catch (e) {
  N = null;
}
const has = (fn) => !!(N && typeof N[fn] === 'function');
const call = (fn, ...a) => {
  try {
    return has(fn) ? N[fn](...a) : false;
  } catch (e) {
    return false;
  }
};

// O APK instalado já tem a telinha?
export const overlayOk = () => has('liveOverlayShow');
// A permissão "Sobrepor a outros apps" está liberada?
export const overlayAllowed = () => overlayOk() && !!call('canDrawOverlays');
export const openOverlayPermission = () => call('openOverlayPermission');
export const showOverlay = () => call('liveOverlayShow');
export const hideOverlay = () => call('liveOverlayHide');
export const overlayVisible = (on) => call('liveOverlayVisible', !!on);
export const updateOverlay = (data) => call('liveOverlayUpdate', data);

// Botões da telinha: 'mic' | 'pause' | 'open' | 'end'.
export function onOverlayAction(fn) {
  if (!N || !N.addListener) return () => {};
  const sub = N.addListener('onLiveOverlay', (e) => e && e.action && fn(e.action));
  return () => sub && sub.remove && sub.remove();
}
