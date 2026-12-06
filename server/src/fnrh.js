// FNRH Digital (Ficha Nacional de Registro de Hóspedes, Ministério do Turismo / Serpro), API v2.
// O hotel liga o Realyz uma vez: entra no módulo do meio de hospedagem com o gov.br, gera a chave da
// API e cola no Painel › Hospedagem. A partir daí, cada reserva feita pelo Realyz vai direto para a
// FNRH com os dados de todos os hóspedes, e o check-in e o check-out também.
//
// Documentação usada: "Documentação API v2.4" (gov.br/turismo › Ficha Nacional de Registro de Hóspedes ›
// Meios de hospedagem com PMS). Autenticação HTTP Basic (usuário e senha da chave da API) e o cabeçalho
// cpf_solicitante em Pessoas e Hospedagem. A própria documentação tem diferenças entre a referência e os
// exemplos (nomes de caminho, aninhamento de campos): por isso o hotel começa no ambiente de
// homologação e só passa para produção depois de um envio de teste aprovado.
//
// A responsabilidade legal pelo envio e pela veracidade dos dados continua sendo do meio de hospedagem;
// o Realyz é a ferramenta que entrega a ficha pronta.

export const FNRH_BASE = {
  producao: 'https://fnrh.turismo.serpro.gov.br/FNRH_API/rest/v2',
  homologacao: 'https://homlowcode.serpro.gov.br/FNRH_API/rest/v2',
};

// Domínios da FNRH (códigos aceitos pela API).
export const MOTIVOS_VIAGEM = {
  LAZER_FERIAS: 'Lazer e férias',
  NEGOCIOS: 'Negócios e trabalho',
  CONGRESSO_FEIRA: 'Congresso ou feira',
  ESTUDOS_CURSOS: 'Estudos e cursos',
  PARENTES_AMIGOS: 'Visitar parentes e amigos',
  SAUDE: 'Saúde',
  RELIGIAO: 'Religião',
  COMPRAS: 'Compras',
};
export const MEIOS_TRANSPORTE = {
  AUTOMOVEL: 'Carro',
  ONIBUS: 'Ônibus',
  AVIAO: 'Avião',
  MOTO: 'Moto',
  TREM: 'Trem',
  NAVIO_BARCO: 'Navio ou barco',
  BICICLETA: 'Bicicleta',
  PE: 'A pé',
};
export const GENEROS = { HOMEM: 'Homem', MULHER: 'Mulher', OUTRO: 'Outro', NAOINFORMADO: 'Prefiro não informar' };
export const TIPOS_DOCUMENTO = ['CPF', 'PASSAPORTE'];
export const RACAS = ['AMARELA', 'BRANCA', 'INDIGENA', 'PARDA', 'PRETA', 'NAOINFORMAR'];
export const DEFICIENCIA = ['SIM', 'NAO', 'NAOINFORMAR'];
export const TIPOS_DEFICIENCIA = ['FISICA', 'AUDITIVA_SURDEZ', 'VISUAL', 'INTELECTUAL', 'MULTIPLA'];

export class FnrhError extends Error {
  constructor(message, http = null) {
    super(message);
    this.http = http;
  }
}

const so = (v) => String(v || '').replace(/\D/g, '');
const vazio = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== ''));

// Um hóspede do Realyz → "dados_hospede" da FNRH.
// h = { principal, menor, dados: { nome, nomeSocial, documento: { tipo, numero }, nascimento, genero,
//       generoDescricao, nacionalidade, raca, deficiencia, tipoDeficiencia, email, telefone,
//       residencia: { pais, cep, logradouro, numero, complemento, bairro, cidadeIbge, uf } } }
export function hospedeFnrh(h, { responsavel, motivo, meio }) {
  const d = h.dados || {};
  const r = d.residencia || {};
  const doc = d.documento || {};
  const brasil = (r.pais || 'BR') === 'BR';
  const pessoais = vazio({
    nome: d.nome,
    nome_social: d.nomeSocial,
    PaisNacionalidade_id: d.nacionalidade || 'BR',
    genero_id: d.genero || 'NAOINFORMADO',
    GeneroDescricao: d.genero === 'OUTRO' ? d.generoDescricao : undefined,
    data_nascimento: d.nascimento,
    raca_id: d.raca || 'NAOINFORMAR',
    deficiencia_id: d.deficiencia || 'NAOINFORMAR',
    tipo_deficiencia_id: d.deficiencia === 'SIM' ? d.tipoDeficiencia : undefined,
    PaisResidencia_id: r.pais || 'BR',
    cep: brasil ? so(r.cep) : r.cep,
    logradouro: r.logradouro,
    numero: r.numero,
    complemento: r.complemento,
    bairro: r.bairro,
    cidade_id: brasil && r.cidadeIbge ? Number(so(r.cidadeIbge)) : undefined,
    estado_id: brasil ? r.uf : undefined,
  });
  pessoais.documento_id = { numero_documento: doc.tipo === 'CPF' ? so(doc.numero) : doc.numero, tipo_documento_id: doc.tipo };
  const contato = vazio({ email: d.email, telefone: so(d.telefone) });
  if (Object.keys(contato).length) pessoais.contato = contato;
  const out = {
    is_principal: !!h.principal,
    situacao_hospede: 'PRECHECKIN_REALIZADO',
    check_in_em: null,
    check_out_em: null,
    dados_pessoais: pessoais,
    dados_ficha: { motivo_viagem_id: motivo || 'LAZER_FERIAS', meio_transporte_id: meio || 'AUTOMOVEL' },
  };
  // Menor de idade: vai com o documento do responsável (o titular da reserva).
  if (h.menor && responsavel) out.responsavel = { numero_documento: responsavel.tipo === 'CPF' ? so(responsavel.numero) : responsavel.numero, tipo_documento_id: responsavel.tipo };
  return out;
}

// Reserva inteira → corpo do POST /hospedagem/registrar.
export function montarHospedagem({ reserva, hospedes }) {
  const principal = hospedes.find((h) => h.principal) || hospedes[0];
  const responsavel = principal && principal.dados ? principal.dados.documento : null;
  return {
    reserva: {
      numero_reserva: reserva.id,
      numero_reserva_ota: reserva.id,
      data_entrada: reserva.entrada,
      data_saida: reserva.saida,
      quantidade_hospede_adulto: reserva.adultos,
      quantidade_hospede_menor: reserva.menores || 0,
      origem_reserva_id: 'OTA',
    },
    dados_hospede: hospedes.map((h) => hospedeFnrh(h, { responsavel, motivo: reserva.motivo_viagem, meio: reserva.meio_transporte })),
  };
}

// Cliente da API. cred = { ambiente, usuario, senha, cpfSolicitante }.
export function makeFnrh({ cfg = {}, fetchImpl } = {}) {
  const doFetch = fetchImpl || cfg.fnrhFetch || ((...a) => globalThis.fetch(...a));
  const timeout = cfg.fnrhTimeoutMs || 20000;

  async function chamar(cred, method, path, body, { texto = false } = {}) {
    const base = FNRH_BASE[cred.ambiente] || FNRH_BASE.homologacao;
    const headers = {
      Authorization: 'Basic ' + Buffer.from(`${cred.usuario}:${cred.senha}`).toString('base64'),
      Accept: 'application/json',
      cpf_solicitante: so(cred.cpfSolicitante),
    };
    if (body !== undefined) headers['Content-Type'] = texto ? 'text/plain' : 'application/json';
    let res;
    try {
      res = await doFetch(base + path, {
        method,
        headers,
        body: body === undefined ? undefined : texto ? String(body) : JSON.stringify(body),
        signal: AbortSignal.timeout(timeout),
      });
    } catch (e) {
      throw new FnrhError(e && e.name === 'TimeoutError' ? 'A FNRH demorou para responder. Tente de novo em alguns minutos.' : 'Não deu para falar com a FNRH agora (sem conexão).');
    }
    const raw = await res.text().catch(() => '');
    let data = null;
    try {
      data = raw ? JSON.parse(raw) : {};
    } catch (e) {
      data = { mensagem: raw.slice(0, 300) };
    }
    if (!res.ok) {
      const msg = (data && (data.mensagem || data.message || data.erro)) || `A FNRH recusou (código ${res.status}).`;
      if (res.status === 401) throw new FnrhError('A FNRH não aceitou o usuário e a senha da chave da API. Gere a chave de novo no módulo do meio de hospedagem e cole aqui.', 401);
      throw new FnrhError(String(msg).slice(0, 400), res.status);
    }
    return data;
  }

  const dataHora = (t) => new Date(t || Date.now()).toISOString();

  return {
    // Confere se a chave funciona (lê um domínio simples).
    async testar(cred) {
      await chamar(cred, 'GET', '/dominios/fnrh/motivos_viagem');
      return true;
    },
    // Registra a reserva com todos os hóspedes. Devolve os números que a FNRH deu.
    async registrar(cred, reserva, hospedes) {
      const d = await chamar(cred, 'POST', '/hospedagem/registrar', montarHospedagem({ reserva, hospedes }));
      const dados = (d && (d.dados || d)) || {};
      const res = dados.reserva || d.reserva || {};
      const lista = dados.dados_hospedes || dados.hospedes || [];
      const reservaId = res.reserva_id != null ? String(res.reserva_id) : null;
      if (!reservaId) throw new FnrhError('A FNRH respondeu sem o número da reserva. Confira no módulo do meio de hospedagem.');
      return { reservaId, hospedes: lista.map((x) => (x && x.hospede_id != null ? String(x.hospede_id) : null)), linkPrecheckin: res.link_precheckin || null };
    },
    checkin: (cred, reservaId, quando) => chamar(cred, 'POST', `/reservas/${encodeURIComponent(reservaId)}/checkin`, dataHora(quando), { texto: true }),
    checkout: (cred, reservaId, quando) => chamar(cred, 'POST', `/reservas/${encodeURIComponent(reservaId)}/checkout`, dataHora(quando), { texto: true }),
    noshow: (cred, reservaId, quando) => chamar(cred, 'POST', `/reservas/${encodeURIComponent(reservaId)}/noshow`, dataHora(quando), { texto: true }),
    cancelar: (cred, reservaId) => chamar(cred, 'POST', `/reservas/${encodeURIComponent(reservaId)}/cancelar`, ''),
  };
}
