// Site: os vetores de sentido da Lotus (~6 MB) não vão mais dentro do app do navegador. Ficam no
// arquivo /lm/vetores-<versão>.json (gerado por tools/site/vetores-lotus.mjs) e são baixados em
// segundo plano depois que o site abre (App.js chama loadModelAos). O navegador guarda o arquivo
// (tools/site/sw.js), então nas próximas vezes vem do computador.
// Se a Lotus precisar responder antes do download terminar, busca na hora (como antes, quando o
// app montava tudo de uma vez). Sem o arquivo, a Lotus continua funcionando só com as palavras-chave.
import versao from './vetoresVersao.json';

export const DIM = 128;
const URL_VETORES = `/lm/vetores-${(versao && versao.v) || 'dev'}.json`;
let V = null;
let baixando = null;
let falhou = false;

const valido = (d) => d && d.WORDS && d.WORD_ROWS && d.VECTORS && Array.isArray(d.SCALE) && d.SCALE.length === DIM;

export function carregarVetores() {
  if (V) return Promise.resolve(V);
  if (baixando) return baixando;
  baixando = fetch(URL_VETORES)
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      if (!valido(d)) throw new Error('vetores');
      V = d;
      return V;
    })
    .catch(() => {
      baixando = null;
      falhou = true;
      return null;
    });
  return baixando;
}

// Pedido na hora (a Lotus vai responder agora): espera o arquivo. Uma vez só, se já falhou não insiste.
export function vetores() {
  if (V || falhou || typeof XMLHttpRequest === 'undefined') return V;
  try {
    const x = new XMLHttpRequest();
    x.open('GET', URL_VETORES, false);
    x.send(null);
    if (x.status >= 200 && x.status < 300) {
      const d = JSON.parse(x.responseText);
      if (valido(d)) V = d;
    }
  } catch (e) {}
  if (!V) falhou = true;
  return V;
}
