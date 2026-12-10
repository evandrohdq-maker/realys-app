// Segurar o botão do fone (com fio ou Bluetooth) chama a Lotus (Android).
// O lado nativo (VozFoneActivity) atende o pedido de assistente de voz do Android e traz o Realyz para
// a frente; aqui o app abre a Lotus já ouvindo. Na 1ª vez o Android pergunta qual app usar: escolha
// Realyz e "Sempre". Precisa do APK novo; sem ele, nada muda.
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';

let N = null;
try {
  N = require('expo-modules-core').requireOptionalNativeModule('RealysUpdater');
} catch (e) {
  N = null;
}

export function useLotusPeloFone(abrir) {
  useEffect(() => {
    if (Platform.OS !== 'android' || !N) return undefined;
    const conferir = () => {
      try {
        if (N.vozFonePendente && N.vozFonePendente()) abrir();
      } catch (e) {}
    };
    conferir(); // abriu o app pelo botão do fone
    const sub = N.addListener ? N.addListener('onVozFone', () => abrir()) : null;
    const app = AppState.addEventListener('change', (s) => s === 'active' && conferir());
    return () => {
      sub && sub.remove && sub.remove();
      app.remove();
    };
  }, [abrir]);
}
