// Entrar com Google no celular (Android).
//
// Usa a janela oficial do Google (biblioteca @react-native-google-signin, que no Android usa o
// Credential Manager): a pessoa escolhe a conta que já está no celular e o Google devolve um ID token
// feito para o Realyz. O app manda esse token para o servidor, que confere com o Google
// (server/src/google.js). A senha do Google nunca passa pelo Realyz.
//
// O ID do Google (client ID "Aplicativo da Web") vem do servidor: GET /auth/google/config. Assim dá
// para ligar ou trocar sem gerar APK novo. O Android só precisa ter um client ID do tipo "Android" no
// mesmo projeto do Google Cloud, com o pacote com.realys.app e o SHA-1 da chave que assina o APK.
import { api, serverOn } from './api';

let config = null;
export async function googleConfig() {
  if (config && config.webClientId) return config;
  if (!serverOn()) return { webClientId: null, ligado: false };
  try {
    config = await api('GET', '/auth/google/config');
  } catch (e) {
    config = null;
    return { webClientId: null, ligado: false };
  }
  return config;
}

export const MSG_GOOGLE_DESLIGADO = 'O "Continuar com Google" ainda não foi ligado no servidor do Realyz. Por enquanto, crie a conta com e-mail.';

let modulo;
function biblioteca() {
  if (modulo !== undefined) return modulo;
  try {
    modulo = require('@react-native-google-signin/google-signin');
  } catch (e) {
    modulo = null;
  }
  return modulo;
}

// Abre a escolha de conta do Google. Devolve { idToken, email } ou null se a pessoa cancelou.
export async function pedirTokenGoogle() {
  const cfg = await googleConfig();
  if (!cfg || !cfg.webClientId) throw new Error(MSG_GOOGLE_DESLIGADO);
  const m = biblioteca();
  if (!m || !m.GoogleSignin) throw new Error('Atualize o Realyz para usar o "Continuar com Google".');
  const { GoogleSignin } = m;
  const codes = m.statusCodes || {};
  GoogleSignin.configure({ webClientId: cfg.webClientId, offlineAccess: false });
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  // Sempre mostra a escolha de conta (celular com mais de uma conta Google, ou trocou de conta).
  try {
    await GoogleSignin.signOut();
  } catch (e) {}
  let res;
  try {
    res = await GoogleSignin.signIn();
  } catch (e) {
    if (e && (e.code === codes.SIGN_IN_CANCELLED || e.code === '12501' || e.code === 'SIGN_IN_CANCELLED')) return null;
    if (e && e.code === codes.IN_PROGRESS) return null;
    if (e && e.code === codes.PLAY_SERVICES_NOT_AVAILABLE) throw new Error('Este celular precisa do Google Play Services atualizado para entrar com Google.');
    throw new Error('Não deu para entrar com Google agora. Tente de novo.');
  }
  if (res && res.type === 'cancelled') return null;
  const data = res && res.data ? res.data : res;
  const idToken = data && data.idToken;
  if (!idToken) throw new Error('O Google não devolveu o login. Tente de novo.');
  return { idToken, email: data.user && data.user.email ? String(data.user.email).toLowerCase() : null };
}

// No celular o botão é desenhado pelo próprio Realyz (BotaoGoogleWeb só existe no site).
export const BotaoGoogleWeb = null;
