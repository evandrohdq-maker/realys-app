// Acabamento "Luz" do Realyz, num lugar só.
// Todo estilo do app passa por StyleSheet.create; aqui cada um ganha o material certo:
//   • botão dourado        → ouro metálico, com luz em cima e brilho em volta
//   • botão escuro pequeno → violeta da noite (a cor da Lotus)
//   • cartão branco        → vidro claro com sombra violeta suave
//   • bege antigo          → branco pérola / ouro claro
// Assim qualquer tela nova já nasce com o visual novo, sem mexer tela por tela.
// O brilho é uma luz transparente por cima da cor: se a tela troca a cor do botão, ele continua certo.
// Precisa ser importado ANTES das telas (primeira linha do index.js).
import { StyleSheet, Platform } from 'react-native';
import { colors } from './theme';

const WEB = Platform.OS === 'web';
// Degradê: no site é o do navegador; no Android, o do próprio React Native.
export const degrade = (css) => (WEB ? { backgroundImage: css } : { experimental_backgroundImage: css });

const METAL = 'linear-gradient(170deg, rgba(255,255,255,0.72) 0%, rgba(255,255,255,0.18) 38%, rgba(190,110,0,0.10) 62%, rgba(255,240,180,0.35) 100%)';
const GLOSS = 'linear-gradient(170deg, rgba(255,255,255,0.26) 0%, rgba(255,255,255,0) 48%, rgba(120,80,255,0.38) 100%)';
const OURO_CLARO = 'linear-gradient(160deg, rgba(255,255,255,0.95) 0%, rgba(255,232,160,0.75) 100%)';

export const ouro = {
  backgroundColor: colors.primary,
  ...degrade(METAL),
  boxShadow: WEB
    ? 'inset 0 1px 0 rgba(255,255,255,0.9), inset 0 -1px 0 rgba(150,90,0,0.22), 0 8px 22px -8px rgba(226,160,20,0.75)'
    : '0 6px 14px -4px rgba(226,160,20,0.5)',
};
export const vidro = {
  backgroundColor: WEB ? 'rgba(255,255,255,0.78)' : 'rgba(255,255,255,0.9)',
  borderColor: 'rgba(255,255,255,0.95)',
  ...(WEB ? { backdropFilter: 'blur(18px) saturate(1.5)', WebkitBackdropFilter: 'blur(18px) saturate(1.5)' } : null),
};
export const sombra = WEB ? '0 1px 2px rgba(60,40,140,0.05), 0 14px 34px -16px rgba(80,50,190,0.30)' : '0 8px 20px -8px rgba(80,50,190,0.22)';
// Luzes paradas atrás das telas que abrem por cima (na tela principal elas se mexem: Aurora.js).
export const AURORA =
  'radial-gradient(circle at 0% 0%, rgba(178,140,255,0.30) 0%, rgba(178,140,255,0) 42%), radial-gradient(circle at 100% 12%, rgba(255,205,95,0.34) 0%, rgba(255,205,95,0) 40%), radial-gradient(circle at 80% 100%, rgba(110,200,255,0.26) 0%, rgba(110,200,255,0) 45%)';

// Fundo colorido e luminoso para o lugar de uma foto que ainda não existe (a cor vem do próprio nome).
const TONS = [['#FFE3A3', '#FFB86B'], ['#D9C8FF', '#9C7BFF'], ['#BDEBFF', '#6FB7FF'], ['#FFD0E8', '#FF8FC4'], ['#C4F5DF', '#5FD3B0'], ['#FFD5C2', '#FF9A7A']];
export const semFoto = (chave) => {
  let h = 0;
  for (const c of String(chave || '')) h = (h * 31 + (c.codePointAt(0) || 0)) >>> 0;
  const [a, b] = TONS[h % TONS.length];
  return { backgroundColor: a, ...degrade(`radial-gradient(circle at 28% 18%, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0) 52%), linear-gradient(145deg, ${a} 0%, ${b} 100%)`) };
};

// Beges e dourados foscos de antes → tons novos.
const TROCA = {
  '#F6EDD6': '#FFF1C9', '#EFE6CC': '#E6DFF7', '#F1EBDD': '#F3EFFC', '#FBF8F1': '#FAF8FF', '#F5EFE2': '#F3EFFC', '#FFF8E4': '#FFF8E2',
  '#EAD7A4': '#F0DCA0', '#F0E9DA': '#EAE5F7', '#FFFDF8': '#FFFFFF', '#A8843A': '#8F6200', '#D9BC72': '#EDBE45', '#E6DAC0': '#D9D0F0',
  '#0B1124': '#17122B', '#0B0D1A': '#17122B', '#FFFBEF': '#FFFCF2', '#F4F0E6': '#F3EFFC', '#FBF6E6': '#F7F3FF', '#F3F1EC': '#F3EFFC',
};
const OUROS = new Set([colors.primary, colors.gold, '#F5C331', '#F5C542', '#EDBE45', '#F5B800'].map((c) => c.toUpperCase()));
const ESCUROS = new Set([colors.text, colors.dark, '#14120E', '#17122B', '#1B1B1F', '#0E0E10'].map((c) => c.toUpperCase()));
const BRANCOS = new Set(['#FFFFFF', '#FFF', '#FFFEFB']);

const num = (v) => (typeof v === 'number' ? v : 0);
const temCaixa = (s) => s.padding || s.paddingVertical || s.paddingTop || s.minHeight || s.height;
const alto = (s) => num(s.height) || num(s.minHeight) || num(s.paddingVertical) * 2 + 18;

export function acabamento(s) {
  if (!s || typeof s !== 'object') return s;
  let o = s;
  for (const k in s) {
    const v = s[k];
    if (typeof v === 'string' && v[0] === '#' && TROCA[v.toUpperCase()]) {
      if (o === s) o = { ...s };
      o[k] = TROCA[v.toUpperCase()];
    }
  }
  // Letra em dourado vivo sobre fundo claro não dá para ler: usa o dourado de texto.
  if (typeof o.color === 'string' && o.color.toUpperCase() === colors.primary.toUpperCase()) o = { ...o, color: colors.primaryDark };
  const bg = typeof o.backgroundColor === 'string' ? o.backgroundColor.toUpperCase() : null;
  if (!bg) return o;
  if (o.backgroundImage || o.experimental_backgroundImage || o.boxShadow) return o;
  const semSombra = (x) => {
    const { elevation, shadowColor, shadowOpacity, shadowRadius, shadowOffset, ...r } = x;
    return r;
  };
  if (OUROS.has(bg)) {
    const a = alto(o);
    if (!temCaixa(o)) return Object.keys(o).length <= 3 ? { ...o, ...degrade(METAL) } : o; // "ligado" por cima de outro estilo
    if (a >= 28 && a <= 90) return { ...semSombra(o), ...degrade(METAL), boxShadow: ouro.boxShadow };
    return { ...o, ...degrade(METAL) };
  }
  if (ESCUROS.has(bg) && !temCaixa(o) && !num(o.width) && !o.flex && Object.keys(o).length <= 3) return { ...o, backgroundColor: '#3A249E', borderColor: '#3A249E', ...degrade(GLOSS), boxShadow: '0 8px 18px -8px rgba(70,40,200,0.65)' }; // "ligado"
  if (ESCUROS.has(bg) && num(o.borderRadius) >= 10 && temCaixa(o) && alto(o) <= 62 && !o.position) {
    return { ...semSombra(o), backgroundColor: '#24195F', ...degrade(GLOSS), boxShadow: WEB ? 'inset 0 1px 0 rgba(255,255,255,0.35), 0 8px 22px -8px rgba(70,40,200,0.7)' : '0 6px 14px -4px rgba(70,40,200,0.45)' };
  }
  if (bg === '#FFF1C9' ) return { ...o, ...degrade(OURO_CLARO), boxShadow: WEB ? 'inset 0 0 0 1px rgba(240,196,80,0.65), 0 6px 18px -8px rgba(226,160,20,0.55)' : '0 4px 10px -4px rgba(226,160,20,0.4)' };
  if (BRANCOS.has(bg) && num(o.borderRadius) >= 12 && temCaixa(o) && !o.position && alto(o) >= 30 && !(num(o.width) && num(o.width) < 46)) {
    return { ...semSombra(o), boxShadow: sombra };
  }
  if (bg === colors.bg.toUpperCase() && o.flex === 1) return { ...o, ...degrade(AURORA) };
  return o;
}

if (!StyleSheet.__luz) {
  const criar = StyleSheet.create;
  StyleSheet.create = (obj) => {
    const novo = {};
    for (const k in obj) novo[k] = acabamento(obj[k]);
    return criar(novo);
  };
  StyleSheet.__luz = true;
}
