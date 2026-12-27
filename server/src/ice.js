// Servidores para a ligação direta entre aparelhos: STUN público e o TURN do Realyz (senha que vence em 6 h).
import { createHmac } from 'node:crypto';
export const iceDe = (cfg, userId) => {
  const ice = [{ urls: ['stun:stun.l.google.com:19302'] }];
  if (cfg.turnUrl && cfg.turnSecret) {
    // o nome não leva a conta da pessoa: a equipe só conhece o nome do personagem
    const username = `${Math.floor(Date.now() / 1000) + 6 * 3600}:jogo`;
    ice.push({ urls: cfg.turnUrl.split(',').map((x) => x.trim()), username, credential: createHmac('sha1', cfg.turnSecret).update(username).digest('base64') });
  }
  return ice;
};
