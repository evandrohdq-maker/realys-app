// Compatibilidade entre currículo e vaga (0 a 100) e os motivos, em português, para a empresa ver
// por que o Realyz indicou a pessoa. Função é obrigatória: sem fazer a função, não é indicado.
import { FUNCOES } from './lerCurriculo.js';

export const NIVEL_N = { aprendiz: 0, 'ja-fiz': 1, experiente: 2 };
export const TIPOS_VAGA = ['clt', 'temporario', 'extra', 'freela', 'estagio'];
export const FUNCAO_LABEL = {
  garcom: 'Garçom', barman: 'Barman', cozinha: 'Cozinheiro(a)', 'aux-cozinha': 'Auxiliar de cozinha', copa: 'Copeiro(a)', recepcao: 'Recepcionista', caixa: 'Caixa',
  seguranca: 'Segurança / portaria', montagem: 'Montagem de evento', limpeza: 'Limpeza', promotor: 'Promotor(a)', entregador: 'Entregador(a)', vendedor: 'Vendedor(a)',
  estoque: 'Estoque', motorista: 'Motorista', administrativo: 'Administrativo',
};
const R = 6371;
const rad = (d) => (d * Math.PI) / 180;
export function distKm(a, b) {
  if (!a || !b || !Number.isFinite(a.lat) || !Number.isFinite(b.lat)) return null;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const inter = (a, b) => (a || []).filter((x) => (b || []).includes(x));

export function compatibilidade(cv, vaga, cvPonto) {
  const f = (cv.funcoes || []).find((x) => x.funcao === vaga.funcao);
  if (!f) return { pct: 0, porques: [], apto: false };
  const porques = [];
  let pts = 0;
  const precisa = NIVEL_N[vaga.nivel || 'aprendiz'] || 0;
  const tem = NIVEL_N[f.nivel] ?? 0;
  if (tem >= precisa) {
    pts += 45;
    porques.push(f.nivel === 'experiente' ? `experiente em ${FUNCAO_LABEL[vaga.funcao] || vaga.funcao}${f.anos ? ` (${f.anos} anos)` : ''}` : f.nivel === 'ja-fiz' ? `já trabalhou como ${FUNCAO_LABEL[vaga.funcao] || vaga.funcao}` : 'quer aprender a função');
  } else pts += 15;
  const tipos = cv.tipos || [];
  if (!tipos.length || tipos.includes(vaga.tipo)) pts += 10;
  const turnos = inter(cv.turnos, vaga.turnos);
  if (!(vaga.turnos || []).length || turnos.length) {
    pts += 12;
    if (turnos.length) porques.push(`disponível de ${turnos.join(' e ')}`);
  }
  if (!(vaga.dias || []).length || inter(cv.dias, vaga.dias).length) pts += 8;
  const d = distKm(cvPonto, vaga.lat != null ? { lat: vaga.lat, lng: vaga.lng } : null);
  const max = Number(cv.distanciaMax) || 15;
  if (d == null) pts += 8;
  else if (d <= max) {
    pts += d <= 3 ? 15 : d <= 8 ? 11 : 7;
    porques.push(`mora a ${d < 1 ? 'menos de 1' : Math.round(d)} km`);
  }
  if (!cv.salarioMin || !vaga.salario || Number(vaga.salario) >= Number(cv.salarioMin)) pts += 10;
  const itens = vaga.itens || [];
  if (itens.length && inter(cv.itens, itens).length === itens.length) porques.push('tem tudo o que a vaga pede');
  const apto = tem >= precisa && (d == null || d <= max) && inter(cv.itens, itens).length === itens.length;
  return { pct: Math.max(10, Math.min(99, pts)), porques, apto, distKm: d == null ? null : Math.round(d * 10) / 10 };
}

// Quem ainda não tem currículo: a profissão do perfil ("Gastronomia · Confeiteira") bate com a vaga?
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
export function perfilCombina(user, vaga) {
  const t = norm(`${user.social_class || ''} ${user.about || ''}`);
  return (FUNCOES[vaga.funcao] || []).some((p) => t.includes(p));
}

// ---------- Especificações da vaga ----------
export const BENEFICIOS = ['Vale-transporte', 'Vale-refeição', 'Vale-alimentação', 'Refeição no local', 'Plano de saúde', 'Plano odontológico', 'Cesta básica', 'Gorjeta', 'Comissão', 'Uniforme', 'Bônus por meta', 'Seguro de vida'];
export const TRANSPORTE = ['Ônibus perto', 'Transporte da empresa', 'Estacionamento', 'Precisa de moto ou carro', 'Ajuda de combustível'];
export const ESCALAS = ['5x2', '6x1', '12x36', 'Fins de semana', 'Folguista', 'Horário flexível'];
const BENEF_TXT = [
  ['Vale-transporte', /vale.?transporte|\bvt\b/], ['Vale-refeição', /vale.?refeicao|\bvr\b/], ['Vale-alimentação', /vale.?alimentacao|\bva\b/],
  ['Refeição no local', /refeicao no local|alimentacao no local|janta no local|almoco no local|refeicao inclusa/], ['Plano de saúde', /plano de saude/],
  ['Plano odontológico', /odontolog/], ['Cesta básica', /cesta basica/], ['Gorjeta', /gorjeta|10 ?%/], ['Comissão', /comissao/], ['Uniforme', /uniforme/],
  ['Bônus por meta', /bonus|premiacao/], ['Seguro de vida', /seguro de vida/],
];
const TRANSP_TXT = [['Ônibus perto', /onibus|perto da parada/], ['Transporte da empresa', /transporte da empresa|transporte fornecido|van da empresa/], ['Estacionamento', /estacionamento/], ['Precisa de moto ou carro', /moto propria|carro proprio|veiculo proprio|ter moto|ter carro/], ['Ajuda de combustível', /combustivel|gasolina/]];
const ESCALA_TXT = [['5x2', /\b5 ?[x\/] ?2\b/], ['6x1', /\b6 ?[x\/] ?1\b/], ['12x36', /\b12 ?[x\/] ?36\b/], ['Fins de semana', /fins? de semana|final de semana/], ['Folguista', /folguista/], ['Horário flexível', /horario flexivel/]];

// ---------- Colar a vaga do WhatsApp ----------
// A empresa cola o mesmo texto que manda no grupo; daqui sai a vaga preenchida para ela conferir.
// Ex.: "PRECISO DE GARÇOM EXTRA HOJE 18h às 00h, diária R$ 120, Bairro Centro. Chamar no privado."
const DIAS_TXT = [['seg', /segunda/], ['ter', /terca/], ['qua', /quarta/], ['qui', /quinta/], ['sex', /sexta/], ['sab', /sabado/], ['dom', /domingo/]];
const hhmm = (h, m) => `${String(Math.min(23, Number(h))).padStart(2, '0')}:${String(Math.min(59, Number(m || 0))).padStart(2, '0')}`;
export function lerVagaDoTexto(bruto, hoje = new Date()) {
  const original = String(bruto || '').slice(0, 3000);
  // Plurais comuns viram o singular ("2 garçons" → garçom).
  const t = norm(original).replace(/garcons/g, 'garcom').replace(/garconetes/g, 'garconete').replace(/cozinheiros/g, 'cozinheiro').replace(/entregadores/g, 'entregador').replace(/vendedores/g, 'vendedor').replace(/motoristas/g, 'motorista');
  const out = {};
  // Função: a primeira que aparecer no texto (pelas palavras de cada função).
  let melhor = null;
  for (const [k, palavras] of Object.entries(FUNCOES)) {
    for (const p of palavras) {
      const i = t.indexOf(p);
      if (i >= 0 && (!melhor || i < melhor.i)) melhor = { k, i };
    }
  }
  if (melhor) out.funcao = melhor.k;
  // Tipo: extra / freela / temporário / estágio / CLT.
  if (/\bextras?\b|diaria|so hoje|para hoje|pra hoje/.test(t)) out.tipo = 'extra';
  else if (/freela|free-?lance|bico/.test(t)) out.tipo = 'freela';
  else if (/temporari/.test(t)) out.tipo = 'temporario';
  else if (/estagi/.test(t)) out.tipo = 'estagio';
  else if (/clt|carteira assinada|efetiv/.test(t)) out.tipo = 'clt';
  // Valor: "R$ 120", "120 reais", "R$ 2.200,00" e a unidade (dia, hora, turno, mês).
  const v = /r\$\s*([\d.]+(?:,\d{1,2})?)|([\d.]+(?:,\d{1,2})?)\s*reais/.exec(t);
  if (v) {
    const n = Number(String(v[1] || v[2]).replace(/\.(?=\d{3}\b)/g, '').replace(',', '.'));
    if (n > 0 && n < 100000) out.salario = n;
    const depois = t.slice(v.index, v.index + 40);
    const antes = t.slice(Math.max(0, v.index - 25), v.index);
    const perto = antes + ' ' + depois;
    out.salarioUnidade = /hora/.test(perto) ? 'hora' : /turno|noite/.test(perto) ? 'turno' : /diaria|por dia|\bdia\b/.test(perto) || out.tipo === 'extra' ? 'dia' : 'mes';
  }
  // Quando: hoje / amanhã / data "dd/mm"; horário "18h", "18:30", "das 18 às 23".
  const iso = (d) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`; // `hoje` já chega no horário de Brasília; ler de novo no fuso do servidor dava o dia errado da meia-noite às 3h
  if (/\bhoje\b|hj\b/.test(t)) out.data = iso(hoje);
  else if (/amanha/.test(t)) out.data = iso(new Date(hoje.getTime() + 86400000));
  else {
    const d = /\b(\d{1,2})\/(\d{1,2})\b/.exec(t);
    if (d && Number(d[2]) >= 1 && Number(d[2]) <= 12 && Number(d[1]) >= 1 && Number(d[1]) <= 31) {
      let ano = hoje.getUTCFullYear();
      const cand = new Date(ano, Number(d[2]) - 1, Number(d[1]));
      if (cand.getTime() < hoje.getTime() - 86400000 * 2) ano += 1;
      out.data = iso(new Date(ano, Number(d[2]) - 1, Number(d[1])));
    }
  }
  const horas = [...t.matchAll(/\b([01]?\d|2[0-3])\s*(?:h|:)\s*([0-5]\d)?\b/g)].map((m) => hhmm(m[1], m[2]));
  if (horas[0]) out.horaInicio = horas[0];
  if (horas[1]) out.horaFim = horas[1];
  // Turnos e dias da semana.
  const turnos = [];
  if (/manha/.test(t)) turnos.push('manha');
  if (/tarde/.test(t)) turnos.push('tarde');
  if (/noite|noturn/.test(t) || (out.horaInicio && Number(out.horaInicio.slice(0, 2)) >= 18)) turnos.push('noite');
  if (/madrugada/.test(t)) turnos.push('madrugada');
  if (turnos.length) out.turnos = [...new Set(turnos)];
  let dias = DIAS_TXT.filter(([, re]) => re.test(t)).map(([k]) => k);
  // "segunda a sexta": todos os dias do intervalo.
  const ordem = DIAS_TXT.map(([k]) => k);
  const faixa = /(segunda|terca|quarta|quinta|sexta|sabado|domingo)(?:-feira)?\s*(?:a|ate|à)\s*(segunda|terca|quarta|quinta|sexta|sabado|domingo)/.exec(t);
  if (faixa) {
    const ini = DIAS_TXT.findIndex(([, re]) => re.test(faixa[1]));
    const fim = DIAS_TXT.findIndex(([, re]) => re.test(faixa[2]));
    if (ini >= 0 && fim >= ini) dias = [...new Set([...dias, ...ordem.slice(ini, fim + 1)])].sort((a, b) => ordem.indexOf(a) - ordem.indexOf(b));
  }
  if (dias.length) out.dias = dias;
  const beneficios = BENEF_TXT.filter(([, re]) => re.test(t)).map(([k]) => k);
  if (beneficios.length) out.beneficios = beneficios;
  const transporte = TRANSP_TXT.filter(([, re]) => re.test(t)).map(([k]) => k);
  if (transporte.length) out.transporte = transporte;
  const escala = ESCALA_TXT.find(([, re]) => re.test(t));
  if (escala) out.escala = escala[0];
  // Quantas pessoas: "2 garçons", "preciso de 3".
  const q = /(?:preciso de|precisa-se de|precisamos de|contrata(?:-se)?|vagas? para)\s*(\d{1,2})\b|\b(\d{1,2})\s*(?:garcons|garcom|pessoas|vagas|extras)\b/.exec(t);
  if (q) out.qtd = Math.max(1, Math.min(20, Number(q[1] || q[2])));
  // Título: a primeira linha (sem emoji), ou a função + extra.
  const primeira = original.split('\n').map((l) => l.replace(/[^\p{L}\p{N}\s.,:/$()-]/gu, '').replace(/\s+/g, ' ').trim()).find((l) => l.length >= 3) || '';
  out.titulo = (primeira.length <= 80 ? primeira : primeira.slice(0, 77) + '…') || (out.funcao ? `${FUNCAO_LABEL[out.funcao]}${out.tipo === 'extra' ? ' · extra' : ''}` : '');
  if (out.titulo && out.titulo === out.titulo.toUpperCase()) out.titulo = out.titulo.charAt(0) + out.titulo.slice(1).toLowerCase();
  out.descricao = original.trim().slice(0, 1500);
  // Com dia marcado e sem tipo dito: é um extra (trabalho de um dia).
  if (out.data && !out.tipo) out.tipo = 'extra';
  if (out.tipo === 'extra' && out.salario && out.salarioUnidade === 'mes') out.salarioUnidade = 'dia';
  out.urgente = out.tipo === 'extra' && !!out.data;
  return out;
}
