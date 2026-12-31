// Reconhece a placa de vídeo e já começa no gráfico certo (Evandro, 31/12/2026, 16h12). O Acer dele é uma Intel HD Graphics 4000, de 2012, sem outra placa.
/** 'sem' = o navegador está desenhando sem placa; 'fraca'; 'media'; 'boa' (também quando não dá para saber: aí quem decide é o ajuste automático) */
export function classe9(n) {
  n = String(n || '');
  if (/swiftshader|basic render|llvmpipe|softpipe|software/i.test(n)) return 'sem';
  if (/arc\b|iris.*xe|nvidia|geforce|rtx|radeon.*\b(rx|pro)\b|apple/i.test(n) && !/geforce\s*(gt\s*)?[2-7]\d\dm?\b/i.test(n)) return 'boa';
  if (/intel/i.test(n)) { const m = n.match(/hd graphics\s*(?:p)?(\d+)?/i); return /uhd|iris/i.test(n) ? 'media' : m ? (+m[1] >= 510 && +m[1] < 1000 ? 'media' : 'fraca') : /gma|mobile intel|express/i.test(n) ? 'fraca' : 'media'; }
  if (/geforce\s*(gt\s*)?[2-7]\d\dm?\b|radeon.*\b(hd|r[2-5])\b/i.test(n)) return 'fraca';
  if (/radeon|vega/i.test(n)) return 'media';
  if (/mali-(4\d\d|t\d+|g31|g51|g52|g57)\b|adreno[^\d]*([345]\d\d|60\d|61\d)\b|powervr/i.test(n)) return 'fraca';
  return 'boa';
}
export function nomePlaca9(rend) { try { const g = rend.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER) || ''); } catch (e) { return ''; } }
/** onde o automático começa em cada classe: [nível, alisamento]. Só abaixa, nunca sobe o que já estava ajustado */
export const INIPL9 = { sem: [0, 0], fraca: [0, 0], media: [1, 0] };
