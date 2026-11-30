// Salvar e compartilhar uma foto ou vídeo (visualizador de mídia e conversas).
// Site: baixa o arquivo (ou abre o compartilhar do navegador). Celular: baixa e abre o compartilhar
// do aparelho, onde dá para salvar na galeria, mandar por outro app etc.
import { Platform, Alert } from 'react-native';
import { API_URL, authToken } from './api';

const nomeDe = (url, video) => {
  const ext = (String(url).split('?')[0].split('.').pop() || '').toLowerCase();
  const ok = /^(jpg|jpeg|png|webp|gif|mp4|webm|mov)$/.test(ext) ? ext : video ? 'mp4' : 'jpg';
  return `realyz-${Date.now()}.${ok}`;
};

export async function salvarMidia(url, { video = false, compartilhar = false } = {}) {
  if (!url || typeof url !== 'string') return;
  try {
    const token = String(url).startsWith(API_URL) ? await authToken().catch(() => null) : null;
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const nome = nomeDe(url, video);
    if (Platform.OS === 'web') {
      const r = await fetch(url, { headers });
      if (!r.ok) throw new Error('Não foi possível baixar.');
      const blob = await r.blob();
      const file = typeof File !== 'undefined' ? new File([blob], nome, { type: blob.type }) : null;
      if (compartilhar && file && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file] }).catch(() => {});
        return;
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = nome;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => (URL.revokeObjectURL(a.href), a.remove()), 1500);
      return;
    }
    const FileSystem = require('expo-file-system/legacy');
    const Sharing = require('expo-sharing');
    const d = await FileSystem.downloadAsync(url, `${FileSystem.cacheDirectory}${nome}`, { headers });
    if (d.status !== 200) throw new Error('Não foi possível baixar.');
    await Sharing.shareAsync(d.uri, { dialogTitle: compartilhar ? 'Compartilhar' : 'Salvar' });
  } catch (e) {
    Alert.alert(compartilhar ? 'Compartilhar' : 'Salvar', e.message || 'Não foi possível agora. Tente de novo.');
  }
}
