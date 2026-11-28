// Player da rádio/música na barra de notificações do Android (RadioNotifService.kt):
// ❤ favoritar · ⏯ pausar/tocar · ⏭ próxima rádio dos favoritos · ✕ fechar (ou arrastar, pausado).
import { Platform } from 'react-native';

let N = null;
try {
  N = Platform.OS === 'android' ? require('expo-modules-core').requireOptionalNativeModule('RealysUpdater') : null;
} catch (e) {
  N = null;
}
export const notifOk = () => !!(N && typeof N.radioNotifShow === 'function');
export function mostrarPlayer({ title, subtitle, playing, fav, art }) {
  try {
    if (notifOk()) N.radioNotifShow({ title: title || 'Rádio no Realyz', subtitle: subtitle || '', playing: !!playing, fav: !!fav, art: art || '' });
  } catch (e) {}
}
export function esconderPlayer() {
  try {
    if (notifOk()) N.radioNotifHide();
  } catch (e) {}
}
export function onPlayerAcao(fn) {
  if (!N || !N.addListener) return () => {};
  const s = N.addListener('onRadioNotif', (e) => e && e.action && fn(e.action));
  return () => s && s.remove && s.remove();
}
