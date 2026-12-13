// Entrar com Google: confere o "crachá" (ID token) que o app recebe do Google.
//
// O app (Android ou site) abre a janela do Google, a pessoa escolhe a conta e o Google devolve um
// ID token assinado. Aqui o servidor confere a assinatura com as chaves públicas do Google, se o token
// foi feito para o Realyz (aud = um dos nossos client IDs), se não venceu e se o e-mail está confirmado.
// Nenhum pacote extra: só node:crypto. As chaves do Google ficam guardadas pelo tempo que o Google manda.
import { createPublicKey, verify as verifySig } from 'node:crypto';
import { HttpError } from './http.js';

const CERTS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const EMISSORES = new Set(['accounts.google.com', 'https://accounts.google.com']);

let cache = { keys: null, ate: 0 };

async function chavesDoGoogle(fetchImpl) {
  if (cache.keys && cache.ate > Date.now()) return cache.keys;
  const r = await fetchImpl(CERTS_URL);
  if (!r.ok) throw new HttpError(503, 'Não conseguimos falar com o Google agora. Tente de novo em instantes.', 'google_indisponivel');
  const { keys } = await r.json();
  const m = /max-age=(\d+)/.exec(r.headers.get('cache-control') || '');
  cache = { keys: keys || [], ate: Date.now() + (m ? Number(m[1]) * 1000 : 3600000) };
  return cache.keys;
}

const parte = (s) => JSON.parse(Buffer.from(s, 'base64url').toString('utf8'));

// Devolve { sub, email, name, picture } ou lança HttpError 401.
export async function conferirTokenGoogle(idToken, clientIds, { fetchImpl = fetch, agora = Date.now() } = {}) {
  const invalido = (msg = 'Não deu para confirmar sua conta Google. Tente de novo.') => {
    throw new HttpError(401, msg, 'google_token');
  };
  if (!clientIds || !clientIds.length) throw new HttpError(503, 'O "Entrar com Google" ainda não foi ligado no servidor.', 'google_desligado');
  const partes = String(idToken || '').split('.');
  if (partes.length !== 3) invalido();
  let head, body;
  try {
    head = parte(partes[0]);
    body = parte(partes[1]);
  } catch (e) {
    invalido();
  }
  if (head.alg !== 'RS256' || !head.kid) invalido();
  const jwk = (await chavesDoGoogle(fetchImpl)).find((k) => k.kid === head.kid);
  if (!jwk) {
    cache.ate = 0; // o Google pode ter trocado as chaves: busca de novo na próxima
    invalido();
  }
  const ok = verifySig('RSA-SHA256', Buffer.from(`${partes[0]}.${partes[1]}`), createPublicKey({ key: jwk, format: 'jwk' }), Buffer.from(partes[2], 'base64url'));
  if (!ok) invalido();
  if (!EMISSORES.has(body.iss)) invalido();
  const auds = Array.isArray(body.aud) ? body.aud : [body.aud];
  if (!auds.some((a) => clientIds.includes(a))) invalido();
  if (!body.exp || body.exp * 1000 < agora - 60000) invalido('O login do Google venceu. Toque em "Continuar com Google" de novo.');
  if (!body.sub || !body.email) invalido();
  if (body.email_verified !== true && body.email_verified !== 'true') invalido('Esse e-mail ainda não foi confirmado no Google.');
  return { sub: String(body.sub), email: String(body.email).trim().toLowerCase(), name: String(body.name || body.given_name || '').trim(), picture: body.picture || null };
}

// Só para os testes: esquece as chaves guardadas.
export const _limparCacheGoogle = () => {
  cache = { keys: null, ate: 0 };
};
