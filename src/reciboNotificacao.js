// Recibo de entrega com o app fechado (2ª pétala, como no WhatsApp).
//
// Quando chega uma mensagem e o Realyz está fechado, o servidor manda pelo Google (Firebase) a
// notificação normal (o Android mostra sozinho) e um aviso silencioso { tipo: 'recibo', m, u, r }.
// O Android acorda o Realyz por um instante só para esta tarefa: ele responde ao servidor "chegou"
// (POST /messages/recibo, sem login: vale a assinatura r) e volta a dormir. Nada aparece na tela.
//
// Precisa ser carregado antes do app (index.js), porque com o app fechado só esta parte roda.
import { Platform } from 'react-native';

export const TAREFA_RECIBO = 'realyz-recibo-entrega';
// Notificação de mensagem montada pelo próprio app, com "Responder" (escreve ali mesmo) e "Marcar como lida".
export const CATEGORIA_MSG = 'realyz-mensagem';
let pronto = false;

// O formato do aviso muda conforme a versão do Android e da biblioteca: procura o recibo onde estiver.
function acharRecibo(x, fundo = 0) {
  if (!x || fundo > 5) return null;
  if (typeof x === 'string') {
    if (!x.includes('recibo')) return null;
    try {
      return acharRecibo(JSON.parse(x), fundo + 1);
    } catch (e) {
      return null;
    }
  }
  if (typeof x !== 'object') return null;
  if (x.tipo === 'recibo' && x.m && x.u && x.r) return { m: String(x.m), u: String(x.u), r: String(x.r) };
  for (const k of Object.keys(x)) {
    const achou = acharRecibo(x[k], fundo + 1);
    if (achou) return achou;
  }
  return null;
}
export const ehRecibo = (conteudo) => !!acharRecibo(conteudo);

// Mensagem que chegou só como dado { tipo: 'msg', m, u, de, nome, texto, r, rr }.
function acharMsg(x, fundo = 0) {
  if (!x || fundo > 5) return null;
  if (typeof x === 'string') {
    if (!x.includes('msg')) return null;
    try {
      return acharMsg(JSON.parse(x), fundo + 1);
    } catch (e) {
      return null;
    }
  }
  if (typeof x !== 'object') return null;
  if (x.tipo === 'msg' && x.m && x.u && x.r) return x;
  for (const k of Object.keys(x)) {
    const achou = acharMsg(x[k], fundo + 1);
    if (achou) return achou;
  }
  return null;
}
export const ehMsgDado = (conteudo) => !!acharMsg(conteudo);

async function postar(caminho, corpo) {
  const { API_URL } = require('./api');
  if (!API_URL) return false;
  for (let i = 0; i < 2; i++) {
    try {
      const res = await fetch(API_URL + caminho, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
      if (res.ok) return true;
      if (res.status === 403 || res.status === 404 || res.status === 400) return false;
    } catch (e) {}
    await new Promise((ok) => setTimeout(ok, 1500));
  }
  return false;
}

// Mostra a mensagem com os botões. Uma notificação por pessoa (a nova substitui a anterior).
async function mostrarMsg(d) {
  const Notifications = require('expo-notifications');
  await Notifications.scheduleNotificationAsync({
    identifier: `msg-${d.de || d.m}`,
    content: {
      title: d.nome || 'Nova mensagem',
      body: d.texto || 'Nova mensagem',
      categoryIdentifier: CATEGORIA_MSG,
      data: { go: JSON.stringify({ chat: { userId: d.de, name: d.nome || '' } }), resp: { m: d.m, u: d.u, r: d.r, de: d.de } },
      sound: 'default',
    },
    trigger: { channelId: 'realyz' },
  });
}

// Toque em "Responder" (com o texto escrito) ou "Marcar como lida". Funciona com o app fechado.
export async function tratarAcaoMsg(resp) {
  if (!resp) return false;
  const acao = resp.actionIdentifier;
  if (acao !== 'responder' && acao !== 'lida') return false;
  const req = resp.notification && resp.notification.request;
  const data = (req && req.content && req.content.data) || {};
  const alvo = data.resp;
  if (!alvo || !alvo.m) return false;
  const Notifications = require('expo-notifications');
  if (acao === 'responder') {
    const texto = String(resp.userText || '').trim();
    if (!texto) return true;
    const ok = await postar('/messages/notif/responder', { m: alvo.m, u: alvo.u, r: alvo.r, text: texto, clientId: `nt-${String(alvo.m).replace(/[^\w-]/g, '').slice(0, 60)}` });
    if (!ok) {
      await Notifications.scheduleNotificationAsync({ content: { title: 'Resposta não enviada', body: 'Abra o Realyz para responder.', data: { go: data.go } }, trigger: { channelId: 'realyz' } }).catch(() => {});
    }
  } else {
    await postar('/messages/notif/lida', { m: alvo.m, u: alvo.u, r: alvo.r });
  }
  if (req && req.identifier) await Notifications.dismissNotificationAsync(req.identifier).catch(() => {});
  return true;
}

// Os botões da notificação da mensagem (registrados ao ligar as notificações).
export async function ligarBotoesMsg() {
  if (Platform.OS !== 'android') return false;
  try {
    const Notifications = require('expo-notifications');
    await Notifications.setNotificationCategoryAsync(CATEGORIA_MSG, [
      { identifier: 'responder', buttonTitle: 'Responder', textInput: { submitButtonTitle: 'Enviar', placeholder: 'Mensagem…' }, options: { opensAppToForeground: false } },
      { identifier: 'lida', buttonTitle: 'Marcar como lida', options: { opensAppToForeground: false } },
    ]);
    return pronto;
  } catch (e) {
    return false;
  }
}

async function responder(rec) {
  const { API_URL } = require('./api');
  if (!API_URL) return;
  for (let i = 0; i < 2; i++) {
    try {
      const res = await fetch(API_URL + '/messages/recibo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(rec) });
      if (res.ok || res.status === 403 || res.status === 404) return;
    } catch (e) {}
    await new Promise((ok) => setTimeout(ok, 1500));
  }
}

if (Platform.OS === 'android') {
  try {
    const TaskManager = require('expo-task-manager');
    TaskManager.defineTask(TAREFA_RECIBO, async ({ data, error }) => {
      if (error) return;
      // Toque num botão da notificação (Responder / Marcar como lida) com o app fechado.
      if (data && data.actionIdentifier) {
        await tratarAcaoMsg(data).catch(() => {});
        return;
      }
      // Mensagem nova (só dado): avisa "chegou" e mostra a notificação com os botões.
      const msg = acharMsg(data);
      if (msg) {
        if (msg.rr) await responder({ m: String(msg.m), u: String(msg.u), r: String(msg.rr) });
        await mostrarMsg(msg).catch(() => {});
        return;
      }
      const rec = acharRecibo(data);
      if (rec) await responder(rec);
    });
    pronto = true;
  } catch (e) {
    pronto = false;
  }
}

// Liga a tarefa (chamado ao registrar as notificações). true = este aparelho já sabe mandar o recibo.
export async function ligarRecibo() {
  if (!pronto || Platform.OS !== 'android') return false;
  try {
    const Notifications = require('expo-notifications');
    await Notifications.registerTaskAsync(TAREFA_RECIBO);
    return true;
  } catch (e) {
    return false;
  }
}
