// Preferências de conteúdo do Início: o que a pessoa quer ver mais, ver menos ou não ver.
// Só regras (sem tela), para testar no computador: node tools/feed-test/preferencias.test.mjs
// Ficam na conta (state.prefsFeed), iguais no celular e no site. Só o dono vê.

export const PREFS_PADRAO = {
  menosSensivel: false, // menos violência e acidentes
  menosPolitica: false, // menos política de quem a pessoa não segue
  palavras: [], // palavras e frases que não quer ver
  sim: {}, // "Tenho interesse": { idDoPost: { autor, nome, texto, at } }
  nao: {}, // "Não tenho interesse": idem (o post some do Início)
  semSugeridosAte: 0, // pausa dos posts sugeridos (30 dias)
  semNumeros: false, // esconder os números de curtidas e comentários
  registrosSoAmigos: false, // Registros só dos amigos
};
export const PAUSA_MS = 30 * 24 * 3600 * 1000;
const MAX = 150; // marcações guardadas de cada tipo

export const prefsDe = (p) => ({ ...PREFS_PADRAO, ...(p || {}) });
export const idDoPost = (p) => String(p.serverId || p.id);
export const autorDoPost = (p) => (p.pagina ? 'pg:' + p.pagina.id : p.station ? `st:${p.station.kind}:${p.station.id}` : p.authorId || 'nome:' + p.author);

const norm = (t) =>
  String(t || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
// Palavra ou frase inteira: "gol" não esconde "golpe".
export const temPalavra = (texto, palavras) => {
  const t = ` ${norm(texto)} `;
  return (palavras || []).some((w) => norm(w) && t.includes(` ${norm(w)} `));
};
const POLITICA = /\b(politic[ao]s?|eleic(ao|oes)|eleitora(l|is)|candidat[ao]s?|vereador(a|es|as)?|deputad[ao]s?|senador(a|es|as)?|prefeit[ao]s?|governador(a|es|as)?|president[ea] da republica|partidos? politicos?|congresso nacional|camara dos deputados|comicio|impeachment|bolsonar\w*|lula|petistas?)\b/;
const SENSIVEL = /\b(assassinat\w*|homicidi\w*|feminicidi\w*|esfaque\w*|balead[ao]s?|tiroteio|chacina|estupr\w*|tortur\w*|cadaver(es)?|corpo encontrado|acidente (fatal|grave)|mort[ao]s? (em|no|na) (acidente|batida|colisao)|sangue|violencia)\b/;
export const falaDePolitica = (texto) => POLITICA.test(norm(texto));
export const falaDeCoisaForte = (texto) => SENSIVEL.test(norm(texto));

// Por que o post apareceu. ctx = { meuId, meuNome, amigos: Set | null (ainda carregando) }
export function motivoDoPost(p, ctx = {}) {
  if (p.mine || p.minhaPagina || (p.authorId && p.authorId === ctx.meuId && !p.pagina) || (!p.server && ctx.meuNome && p.author === ctx.meuNome)) return 'meu';
  if (p.station) return 'estacao';
  if (p.pagina) return p.seguindo ? 'pagina' : 'sugerido';
  if (!p.server) return 'exemplo';
  if (!ctx.amigos) return 'carregando';
  return ctx.amigos.has(p.authorId) ? 'amigo' : 'sugerido';
}
export const TEXTO_MOTIVO = {
  meu: 'Este post é seu.',
  estacao: 'Você segue esta rádio ou canal.',
  pagina: 'Você segue esta página.',
  amigo: 'Vocês são amigos no Realyz.',
  exemplo: 'É um post de exemplo, para mostrar como o Início funciona.',
  carregando: 'Quem publicou deixou o post aberto para você ver.',
  sugerido: 'Você ainda não é amigo de quem publicou. É um post sugerido, porque o perfil é aberto para todos.',
};

// Tira do Início o que a pessoa não quer ver e sobe um pouco quem ela marcou com interesse.
export function aplicarPreferencias(posts, prefs, ctx = {}, agora = Date.now()) {
  const f = prefsDe(prefs);
  const conta = (lista) => Object.values(lista || {}).reduce((m, x) => ((m[x.autor] = (m[x.autor] || 0) + 1), m), {});
  const nao = conta(f.nao);
  const sim = conta(f.sim);
  const ficam = (posts || []).filter((p) => {
    const motivo = motivoDoPost(p, ctx);
    if (motivo === 'meu') return true;
    if (f.nao[idDoPost(p)]) return false;
    if (temPalavra(`${p.text || ''} ${p.author || ''}`, f.palavras)) return false;
    if (f.menosSensivel && falaDeCoisaForte(p.text)) return false;
    if (motivo !== 'sugerido') return true;
    if (f.semSugeridosAte > agora) return false;
    if (f.menosPolitica && falaDePolitica(p.text)) return false;
    return !((nao[autorDoPost(p)] || 0) >= 2); // dois "não" para a mesma pessoa: para de sugerir
  });
  if (!Object.keys(sim).length || ficam.some((p) => !p.at)) return ficam;
  // Cada "Tenho interesse" vale como se o post fosse 6 horas mais novo (até 18 horas).
  const peso = (p) => p.at + Math.min(3, sim[autorDoPost(p)] || 0) * 6 * 3600 * 1000;
  return ficam.map((p, i) => ({ p, i })).sort((a, b) => peso(b.p) - peso(a.p) || a.i - b.i).map((x) => x.p);
}

// Marcar interesse: voto 'sim', 'nao' ou null (desfazer). Um post nunca fica nos dois.
export function marcarInteresse(prefs, p, voto, agora = Date.now()) {
  const f = prefsDe(prefs);
  const id = idDoPost(p);
  const sem = (o) => {
    const r = { ...o };
    delete r[id];
    return r;
  };
  const novo = { ...f, sim: sem(f.sim), nao: sem(f.nao) };
  if (voto === 'sim' || voto === 'nao') {
    const l = { ...novo[voto], [id]: { autor: autorDoPost(p), nome: p.author || '', texto: String(p.text || '').slice(0, 80), at: agora } };
    novo[voto] = Object.fromEntries(Object.entries(l).sort((a, b) => b[1].at - a[1].at).slice(0, MAX));
  }
  return novo;
}

// Resumo do post para o menu: só o que o Realyz sabe de verdade (nada inventado).
export function resumoDoPost(p) {
  const oque = p.video ? 'um vídeo' : p.image ? 'uma foto' : p.link ? 'um link' : 'um texto';
  const partes = [`${p.author} publicou ${oque}${p.time ? ` (${p.time})` : ''}.`];
  if (p.musica) partes.push(`Música: ${[p.musica.title, p.musica.artist].filter(Boolean).join(', de ')}.`);
  const t = String(p.text || '').replace(/\s+/g, ' ').trim();
  if (t) partes.push(`Diz: “${t.length > 110 ? t.slice(0, 107).trimEnd() + '…' : t}”`);
  if (p.flagged) partes.push('Atenção: este post está em verificação, com sinais de informação falsa.');
  return partes.join(' ');
}

// Perguntas sobre o próprio post que dá para responder na hora. O resto vai para a Lotus (null).
export function responderSobrePost(pergunta, p, motivo) {
  const q = norm(pergunta);
  if (!q) return null;
  if (/\b(verdade|verdadeir[ao]|falso|falsa|fake|golpe|mentira|confiavel)\b/.test(q))
    return p.flagged ? 'Cuidado: este post está em verificação, com sinais de informação falsa.' : 'Até agora este post não está marcado como falso, mas isso não garante que seja verdade. Confira em outro lugar e, se desconfiar, toque em Denunciar.';
  if (/\b(music\w*|som|cancao)\b/.test(q)) return p.musica ? `A música é ${[p.musica.title, p.musica.artist].filter(Boolean).join(', de ')}.` : 'Este post não tem música marcada.';
  if (/\bpor ?que\b.*\b(vendo|aparece\w*|mostr\w*)\b/.test(q)) return TEXTO_MOTIVO[motivo] || null;
  if (/\bquem\b.*\b(public\w*|post\w*|escreveu|e (ele|ela|esse|essa)|fez)\b/.test(q)) return `Quem publicou foi ${p.author}. Toque no nome, no alto do post, para ver o perfil.`;
  if (/\b(quando|que horas|que dia)\b.*\b(public\w*|post\w*)\b/.test(q)) return p.time ? `Foi publicado ${/^(ha|agora)/.test(norm(p.time)) ? p.time : 'em ' + p.time}.` : null;
  return null;
}
