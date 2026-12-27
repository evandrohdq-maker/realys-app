// Moderação de conteúdo do Realyz (texto). Roda no celular antes de publicar ou enviar, e o servidor
// deve repetir a mesma checagem quando os posts e mensagens passarem por ele.
//
// Regras (estão no Termo de Adesão):
//  - Público (posts, comentários, stories, chat de live, perfis, Date): sem racismo e ódio, sem conteúdo
//    sexual explícito, sem nudez; biquíni e sunga podem. Nada envolvendo criança ou adolescente de forma sexual.
//  - Conversa privada (chat e chamada entre duas pessoas): o conteúdo é delas e fica só entre elas.
//    Mesmo assim, nunca passa conteúdo sexual com menores, racismo ou ódio (são crimes).
//  - Fotos: a checagem automática de nudez precisa de uma IA de imagem no servidor (ver PENDENCIAS.md).
//    Enquanto isso, quem publica confirma a regra e qualquer pessoa pode denunciar.

const norm = (t) =>
  String(t || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[@4]/g, 'a')
    .replace(/[3]/g, 'e')
    .replace(/[1!]/g, 'i')
    .replace(/[0]/g, 'o')
    .replace(/[$5]/g, 's')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

// Menção a criança ou adolescente.
const MINOR = /\b(crianca|criancas|menor de idade|menores de idade|menorzinh[ao]s?|infantil|pre ?adolescente|adolescente|novinh[ao]s? de (1[0-7]|[1-9]) anos|(1[0-7]|[1-9]) aninhos|(de|com|tem) (1[0-7]|[1-9]) anos|colegial|pedo\w*|lolit\w*)\b/;
// Conteúdo sexual.
const SEXUAL = /\b(sexo|sexual|transar|transa|nude|nudes|pelad[ao]s?|nua|nu|pornografi\w*|porno|putaria|safadeza|intim[ao]s?|excitad[ao]|gozar|tesao|foto sem roupa|sem roupa|erotic\w*)\b/;
// Racismo, discriminação e incitação ao ódio (padrões dirigidos a pessoas ou grupos).
const HATE = [
  /\b(odeio|odio a|morte aos?|exterminar|eliminar|fora) (os |as |todos os |todas as )?(negros?|pretos?|judeus?|nordestinos?|indios?|indigenas?|gays?|lesbicas?|trans|travestis?|imigrantes?|haitianos?|venezuelanos?|bolivianos?|muculmanos?|evangelicos?|catolicos?|macumbeiros?|deficientes?)\b/,
  /\b(negro|negra|preto|preta|neguinho|neguinha|macaco|macaca)s? (sujos?|sujas?|imundos?|imundas?|fedidos?|fedidas?|nojentos?|nojentas?)\b/,
  /\b(seu|sua|esse|essa|aquele|aquela) (macaco|macaca|crioulo|crioula|tiziu)\b/,
  /\b(volta|voltem|vai) (pra|para) (a )?senzala\b/,
  /\b(raca|gente) (inferior|ruim|maldita)\b/,
  /\bcabelo (ruim|de bombril|de palha de aco)\b/,
  /\b(viado|bicha|sapatao|traveco) (nojent[ao]|imund[ao]|tem que morrer|merece apanhar)\b/,
];
// Golpe e incentivo a trair/brigar não são bloqueados aqui (são conversa humana), mas a Lotus nunca incentiva.

export function moderateText(text, where = 'publico') {
  const t = norm(text);
  if (!t) return { ok: true };
  if (MINOR.test(t) && SEXUAL.test(t))
    return { ok: false, kind: 'menor', why: 'Conteúdo sexual envolvendo criança ou adolescente é crime e não é permitido no Realyz. A tentativa fica registrada.' };
  if (HATE.some((r) => r.test(t)))
    return { ok: false, kind: 'odio', why: 'Racismo, discriminação e discurso de ódio não são permitidos no Realyz (racismo e injúria racial são crimes). Reescreva a mensagem com respeito.' };
  if (where === 'publico' && /\b(nudes?|pelad[ao]s?|foto sem roupa|pornografi\w*|porno|putaria)\b/.test(t))
    return { ok: false, kind: 'nudez', why: 'Conteúdo sexual e nudez não são permitidos em publicações, comentários e transmissões. Biquíni e sunga pode.' };
  return { ok: true };
}

// Ações que levam texto: onde fica o texto e se é público ou privado.
const TEXT_OF = {
  POST_PUBLISH: (a) => [a.post && a.post.text, 'publico'],
  T_COMMENT: (a) => [a.text, 'publico'],
  PUBLIC_POST: (a) => [a.post && (a.post.text || a.post.title), 'publico'],
  ENC_MSG: (a) => [a.msg && a.msg.text, 'privado'],
  LIVE_COMMENT: (a) => [a.text, 'publico'],
  PUBLISH_STORY: (a) => [a.item && (a.item.text || a.item.caption), 'publico'],
  DESAPEGO_ADD: (a) => [a.item && `${a.item.title} ${a.item.desc || ''}`, 'publico'],
};

export function moderateAction(a) {
  const f = a && TEXT_OF[a.type];
  if (!f) return { ok: true };
  const [text, where] = f(a);
  return moderateText(text, where);
}

// Regra mostrada a quem publica foto ou vídeo.
export const PHOTO_RULE = 'Sem nudez e sem partes íntimas à mostra. Biquíni, maiô e sunga pode. Nada com criança em situação íntima. Publicações fora da regra são removidas e a conta pode ser suspensa.';

// ---------- Anti-desvio: o cliente não sai do Realyz pela caixa de conversa ----------
// Venda e contratação de serviço só pelo Realyz (com a Garantia e a taxa da plataforma).
// Vendedor, prestador, motorista e motoboy só conversam e mandam informações do produto ou serviço. Em conversa
// de negócio (empresa, prestador, rádio, sala de atendimento, CRM) e com quem ainda não aceitou o contato, não
// passam: telefone (nem por extenso ou espaçado), e-mail, @ de outra rede, link de fora do Realyz, chave Pix e
// combinados de pagar "por fora". Entre amigos que aceitaram o contato, a conversa é livre.
// Este trecho é igual em server/src/moderacaoTexto.js e src/moderation.js (o teste desvio.test.js confere).
const simples = (t) => String(t || '').toLowerCase().normalize('NFKC').normalize('NFD').replace(/[\u0300-\u036f\u200b-\u200f\u2060\ufeff]/g, '');
const POR_EXTENSO = { zero: 0, um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, meia: 6, sete: 7, oito: 8, nove: 9 };
const FALA_FONE = /\b(fone|telefone|celular|cel|tel|whats\w*|wpp|zap\w*|contato|me liga|liga pra|ligar|chama|numero|ddd)\b/;
const eEan = (d) => d.length === 13 && /^(78[90]|[^5])/.test(d) && [...d].reduce((s, c, i) => s + Number(c) * (i % 2 ? 3 : 1), 0) % 10 === 0; // código de barras do produto
const dddOk = (d) => /^[1-9][1-9]/.test(d);
function temTelefone(raw) {
  const s = simples(raw).replace(/\b(zero|uma?|dois|duas|tres|quatro|cinco|seis|meia|sete|oito|nove)\b/g, (p) => `~${POR_EXTENSO[p]}~`).replace(/(?<=\d)[ \t]*[o](?=[ \t]*\d)/g, '0');
  // Código de barras, CEP, CPF/CNPJ com pontos, datas, horas, valores e medidas não são telefone.
  const limpo = s
    .replace(/r\$\s*[\d.,]+/g, ' # ')
    .replace(/\b\d{5}-\d{3}\b(?!\d)/g, ' # ')
    .replace(/\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/g, ' # ')
    .replace(/\b\d{1,2}\/\d{1,2}(\/\d{2,4})?\b/g, ' # ')
    .replace(/\b\d{1,2}[:h]\d{2}\b/g, ' # ')
    .replace(/\b\d+[.,]\d{1,2}\b(?!\d)/g, ' # ')
    .replace(/\b\d+\s?(x|cm|mm|m|kg|g|ml|l|gb|tb|mb|w|v|hz|mah|pol|un|pcs|reais|%)\b/g, ' # ')
    .replace(/\b\d{13}\b/g, (d) => (eEan(d) ? ' # ' : d));
  const fala = FALA_FONE.test(s);
  for (const m of limpo.matchAll(/[+(]?[\d~][\d~\s().\-_/|*+•,;:]*/g)) {
    const extenso = (m[0].match(/~\d~/g) || []).length;
    const g = m[0].replace(/~(\d)~/g, ' $1 ').split(/\D+/).filter(Boolean);
    const d = g.join('');
    if (d.length < 8) continue;
    const um = g.filter((x) => x.length === 1).length;
    if (extenso >= 5 || (um >= 7 && um >= g.length * 0.7)) return true; // falado ou espaçado: 9 9 9 1 2...
    if (extenso && /^(55)?[1-9][1-9]9\d{8}$/.test(d)) return true; // metade falada, metade em número
    for (let i = 0; i < g.length; i++) {
      const a = g[i], b = g[i + 1] || '', c = g[i + 2] || '', e = g[i + 3] || '';
      if (/^(55)?[1-9][1-9]9?\d{8}$/.test(a) && a.length >= 10) return true; // 54999991234
      if (/^9\d{8}$/.test(a)) return true; // 999991234
      if (a.length === 2 && dddOk(a) && (/^9?\d{8}$/.test(b) || (/^9?\d{4}$/.test(b) && c.length === 4 && !(ano(b) && ano(c))) || (b === '9' && c.length === 4 && e.length === 4) || (/^9\d{2}$/.test(b) && c.length === 3 && e.length === 3))) return true; // (54) 9 9999-1234
      if (/^9\d{4}$/.test(a) && b.length === 4) return true; // 99999-1234
      if (/^9\d{2}$/.test(a) && b.length === 3 && c.length === 3) return true; // 999 991 234
      if (a.length === 4 && b.length === 4 && !(ano(a) && ano(b)) && (fala || /\d{4}-\d{4}/.test(m[0]))) return true; // 3311-2233
    }
    if (fala && d.length >= 9 && d.length <= 13 && !eEan(d)) return true; // "meu fone 54 99 99 12 34 5"
  }
  return false;
}
const ano = (x) => /^(19|20)\d\d$/.test(x);
// Endereço de site, inclusive disfarçado ("ponto com", "w w w", "site . com"). O do próprio Realyz pode.
const SITE_CERTO = /\b((?:[a-z0-9-]+\.)+(?:com|net|org|shop|store|xyz|biz|info|online|tech|ly|gg|br|pt|io|app|me|site|link|club|top|live|page|website|vip|co|tv|bio|gle))\b(\/\S*)?/g;
const DUVIDA = /\.(app|me|site|link|club|top|live|page|online|co|tv|info|bio|io|pt|vip)$/; // pode ser só falta de espaço depois do ponto
function temLinkDeFora(raw) {
  const s = simples(raw)
    .replace(/\bw[\s.]+w[\s.]+w\b/g, 'www')
    .replace(/\s*[([{]?\s*\b(ponto|dot)\b\s*[)\]}]?\s*(?=(com|net|org|br|shop|store|site|app|link|me|io)\b)/g, '.')
    .replace(/\s*\.\s*(?=(com|net|org)\b(?!\w))/g, '.')
    .replace(/\.com\s*\.\s*br\b/g, '.com.br')
    .replace(/\bbarra\b\s*(?=[a-z0-9])/g, '/')
    .replace(/h\s*t\s*t\s*p\s*s?\s*:\s*\/\s*\/\s*/g, 'https://');
  const nosso = (h) => /^(www\.|api\.)?realyz\.com\.br$/.test(h);
  for (const m of s.matchAll(/(?:https?:\/\/|\bwww\.)([^\s/?#]+)/g)) if (!nosso(m[1].replace(/^www\./, ''))) return true;
  for (const m of s.matchAll(SITE_CERTO)) {
    if (nosso(m[1]) || s[m.index - 1] === '@') continue;
    if (DUVIDA.test(m[1]) && !m[2]) continue;
    return true;
  }
  return false;
}
// "w h a t s", "z.a.p": junta letras soltas.
const juntaLetras = (t) => t.replace(/\b(?:[a-z][\s.\-_*]+){2,}[a-z]\b/g, (x) => x.replace(/[^a-z]/g, ''));
const DESVIO = [
  { kind: 'telefone', test: (raw) => temTelefone(raw) },
  { kind: 'email', test: (raw) => /[\w.+-]+@[\w-]+\.[\w.]{2,}/i.test(raw) || /\b[\w.+-]+\s*(\(?\s*arroba\s*\)?|@)\s*(gmail|hotmail|outlook|yahoo|icloud|live|bol|uol|terra)\b/.test(simples(raw)) },
  { kind: 'link', test: (raw) => /(wa\.me|whatsapp\.com|api\.whatsapp|t\.me\/|telegram\.me|chat\.whatsapp|instagram\.com|facebook\.com|m\.me\/|tiktok\.com|linktr\.ee)/i.test(raw) || temLinkDeFora(raw) },
  { kind: 'rede', test: (raw, t) => /(^|\s)@[a-z0-9_.]{3,}/i.test(raw) && /\b(insta|instagram|face|tiktok|me segue|segue la|perfil)\b/.test(t) },
  { kind: 'fora', test: (raw, t) => /\b(whats|whatsapp|wpp|zap|zapzap|telegram|telegran|insta|direct|dm)\b/.test(t) && /\b(me chama|chama no|manda no|fala no|me add|me adiciona|passa teu|passa seu|me passa|meu numero|teu numero|seu numero|contato|la no|pelo|no|meu|minha|teu|seu|tem|qual|passo|mando)\b/.test(t) },
  { kind: 'fora', test: (raw, t) => /\b(anota|salva|guarda|passa|manda|me da|me passa|te passo|vou passar)( ai| aqui)?( o| a)?( meu| teu| seu)? (fone|telefone|contato|numero do (celular|telefone|whats|zap))\b/.test(t) || /\bme liga (no|nesse|neste|direto|la)\b/.test(t) },
  { kind: 'pagamento', test: (raw, t) => /\b(por fora|fora do app|fora do aplicativo|fora da plataforma|sem a taxa|sem taxa do app|direto comigo|paga direto|pagar direto|deposita na minha conta|transfere pra mim|faz um pix|manda um pix|chave pix|minha chave|meu pix|pix pra mim|pix direto|dinheiro na mao|em especie)\b/.test(t) },
];
export const DESVIO_MSG = 'Para a sua segurança, contatos e pagamentos ficam dentro do Realyz: não dá para mandar telefone, e-mail nem link de fora. Assim vale a Garantia Realyz: se der problema, o dinheiro volta. Combine e pague pelo app (proposta, pedido ou chamado).';
export function antiDesvio(text) {
  const raw = String(text || '');
  const t = juntaLetras(norm(raw));
  const hit = DESVIO.find((d) => d.test(raw, t));
  return hit ? { ok: false, kind: 'desvio', what: hit.kind, why: DESVIO_MSG } : { ok: true };
}
// Telefone mandado aos pedaços, uma mensagem de cada vez ("54", "99999", "1234"): junta as últimas curtinhas.
// anteriores: textos da mesma pessoa nos últimos minutos, do mais antigo para o mais novo.
const emNumero = (t) => simples(t).replace(/\b(zero|uma?|dois|duas|tres|quatro|cinco|seis|meia|sete|oito|nove)\b/g, (p) => POR_EXTENSO[p]);
const soNumero = (t) => { const s = emNumero(t); return s.length <= 24 && /\d/.test(s) && s.replace(/[\d\s().\-+]/g, '').length <= 2; };
export function desvioAosPedacos(anteriores, text) {
  if (!soNumero(text)) return { ok: true };
  const l = [];
  for (const a of [...(anteriores || [])].reverse()) { if (!soNumero(a)) break; l.unshift(a); }
  const d = emNumero([...l, text].join(' ')).replace(/\D/g, '');
  return l.length && d.length >= 9 && d.length <= 13 && (antiDesvio([...l, text].join(' ')).ok === false || /^(55)?[1-9][1-9]9\d{8}$/.test(d) || /^9\d{8}$/.test(d)) ? { ok: false, kind: 'desvio', what: 'telefone', why: DESVIO_MSG } : { ok: true };
}
