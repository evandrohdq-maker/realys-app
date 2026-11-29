// Busca simples dentro de uma página (Notícias, Ao vivo, Eventos, Negócios):
// sem acento e sem maiúscula, e todas as palavras digitadas precisam aparecer ("coritiba flamengo").
export const semAcento = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

export function bate(q, ...textos) {
  const ws = semAcento(q).split(/[^a-z0-9]+/).filter((w) => w.length > 1 || /\d/.test(w));
  if (!ws.length) return true;
  const hay = semAcento(textos.filter(Boolean).join(' '));
  return ws.every((w) => hay.includes(w));
}
