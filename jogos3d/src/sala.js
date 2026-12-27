// Sala de voz da equipe fora do jogo (public/voz.html). Quem sai do Realyz Lendas falando continua na mesma sala, a da equipe:
// o Realyz abre esta página pequena, escondida, ela retoma o lugar da pessoa na equipe e religa a voz. Quando a pessoa volta ao
// jogo (ou abre em outro aparelho) o servidor avisa ('outro') e esta página se cala: quem fala passa a ser o jogo.
import { avisa, guarda } from './leve.js'; import { N, abre, liga_, manda } from './rede.js'; import { V, entraVoz, saiVoz, mudaMic, refazVoz, recadoVoz } from './voz.js';
let g = null, caiu = false, fim = false, ult = '', espera = 0;
const conta = () => { const eu = N.eu, m = g ? g.membros : [], lider = m.find((p) => p.id === g.lider), t = JSON.stringify({ on: V.on, mudo: V.mudo, minha: !!lider && lider.id === eu, lider: lider ? lider.nome : '', fala: m.filter((p) => V.falando.has(p.id)).map((p) => (p.id === eu ? 'Você' : p.nome)), com: m.filter((p) => p.id !== eu && V.gente.has(p.id)).map((p) => p.nome) }); if (t !== ult) { ult = t; avisa('sala:' + t); } };
function acaba(txt, fica) { if (fim) return; fim = true; N.quer = false; clearInterval(vivo); clearTimeout(espera); saiVoz(); if (!fica) guarda.por('voz_sala', 0); avisa('sala-fim:' + JSON.stringify({ txt: txt || '' })); }
V.mudou = conta;
N.ouvir = (m) => { if (fim) return; switch (m.t) {
  case 'voce': manda({ t: 'sala', gr: guarda.ler('voz_gr', null) || undefined, p: guarda.ler('voz_p', null) || undefined }); break;
  case 'grupo': { if (m.tarde) break; g = m.g; if (!g) return acaba('A sala fechou: a equipe terminou.'); clearTimeout(espera); if (!V.on && !V.indo) entraVoz(!!guarda.ler('voz_mudo', false)).then(() => { if (fim) saiVoz(); conta(); }, (e) => acaba(e.message)); else if (caiu) refazVoz(); caiu = false; conta(); break; }
  case 'voz': case 'vz': recadoVoz(m); break;
  case 'caiu': caiu = true; break;
  case 'outro': acaba('', true); break;
} };
const vivo = setInterval(() => { if (V.on) guarda.por('voz_sala', Date.now()); }, 3000);
addEventListener('message', (e) => { const m = e.data; if (typeof m !== 'string' || (e.origin && e.origin !== location.origin && e.origin !== 'null')) return; if (m.startsWith('rzrede:')) { try { abre(JSON.parse(m.slice(7)).url); } catch (x) {} } else if (m === 'rzsala:mudo') mudaMic(); else if (m === 'rzsala:sai') acaba(); });
addEventListener('pagehide', () => saiVoz()); espera = setTimeout(() => acaba('Não consegui ligar a sala de voz de novo.'), 90000); liga_();
window.__s = { V, N, get g() { return g; } };
