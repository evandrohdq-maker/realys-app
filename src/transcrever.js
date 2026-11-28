// "Ver transcrição" do áudio da conversa: o servidor entrega o áudio em WAV 16 kHz mono
// (GET /media/:id/fala) e o reconhecimento de voz do próprio celular transcreve (Android 13 ou mais novo).
// O texto fica guardado no servidor (POST /messages/:id/transcricao): as duas pessoas leem depois sem
// transcrever de novo. Enquanto transcreve, o "abrir Lotus" para de ouvir (é o mesmo reconhecimento de voz).
import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';
import { API_URL } from './api';
import { pausarOuvinte } from './somAberto';

let SR = null;
try {
  SR = require('expo-speech-recognition');
} catch (e) {
  SR = null;
}

export const podeTranscrever = () =>
  Platform.OS === 'android' && Number(Platform.Version) >= 33 && !!(SR && SR.ExpoSpeechRecognitionModule);

export async function transcreverAudio(media) {
  if (!podeTranscrever()) throw new Error('A transcrição funciona no app, em celulares Android 13 ou mais novos.');
  const M = SR.ExpoSpeechRecognitionModule;
  const perm = await M.requestPermissionsAsync().catch(() => ({ granted: false }));
  if (!perm || !perm.granted) throw new Error('Permita o reconhecimento de voz para transcrever.');
  const path = String(media).replace(/^https?:\/\/[^/]+/, '');
  const dest = `${FileSystem.cacheDirectory}fala-${Date.now()}.wav`;
  const d = await FileSystem.downloadAsync(`${API_URL}${path}/fala`, dest);
  if (d.status !== 200) throw new Error('Não deu para preparar o áudio. Tente de novo.');
  const soltar = pausarOuvinte();
  await new Promise((r) => setTimeout(r, 700)); // a Lotus para de ouvir antes
  try {
    return await new Promise((resolve, reject) => {
      const partes = [];
      let feito = false;
      const subs = [];
      const fim = (fn, v) => {
        if (feito) return;
        feito = true;
        subs.forEach((s) => s && s.remove && s.remove());
        clearTimeout(limite);
        fn(v);
      };
      subs.push(M.addListener('result', (e) => {
        const t = e && e.results && e.results[0] && e.results[0].transcript;
        if (t && e.isFinal) partes.push(t.trim());
      }));
      subs.push(M.addListener('end', () => fim(resolve, partes.join(' ').trim())));
      subs.push(M.addListener('error', (e) => (partes.length ? fim(resolve, partes.join(' ').trim()) : fim(reject, new Error(e && e.error === 'no-speech' ? 'Não deu para entender a fala do áudio.' : 'Não deu para transcrever neste celular.')))));
      const limite = setTimeout(() => {
        try {
          M.stop();
        } catch (e) {}
        fim(resolve, partes.join(' ').trim());
      }, 120000);
      M.start({
        lang: 'pt-BR',
        interimResults: false,
        continuous: true,
        audioSource: { uri: d.uri, audioChannels: 1, audioEncoding: (SR.AudioEncodingAndroid && SR.AudioEncodingAndroid.ENCODING_PCM_16BIT) || 2, sampleRate: 16000 },
      });
    });
  } finally {
    FileSystem.deleteAsync(dest, { idempotent: true }).catch(() => {});
    setTimeout(soltar, 400);
  }
}
