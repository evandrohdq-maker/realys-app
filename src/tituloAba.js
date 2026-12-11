// Título da aba do navegador (site): com algo tocando no Realyz, a aba mostra "▶ Música · Artista",
// para achar o Realyz entre as abas abertas. Parou, volta o título normal. No app não faz nada.
import { Platform } from 'react-native';

const web = Platform.OS === 'web' && typeof document !== 'undefined';
const fontes = new Map(); // quem está tocando (música, clipe) → texto
let original = null;

function aplicar() {
  if (!web) return;
  if (original == null) original = document.title;
  const textos = [...fontes.values()];
  const t = textos[textos.length - 1];
  document.title = t ? `▶ ${t}` : original;
  if (!t) original = null;
}

// fonte: 'musica' | 'clipe'; texto null = parou.
export function tocandoNaAba(fonte, texto) {
  if (!web) return;
  if (texto) {
    fontes.delete(fonte);
    fontes.set(fonte, String(texto).slice(0, 80));
  } else fontes.delete(fonte);
  aplicar();
}
