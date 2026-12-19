// Nota automática do prestador: o Realyz emite a NFS-e do prestador (MEI ou ME/EPP do Simples Nacional),
// sem ele sair do app.
//
// Como funciona (Sistema Nacional NFS-e, emissão por API):
// 1. O prestador dá, uma vez, a procuração eletrônica ao CNPJ do Realyz no e-CAC da Receita (entra com o
//    gov.br prata ou ouro), no serviço "NFS-e" (código 00233).
// 2. No app ele confirma o CNPJ do MEI e escolhe o código do serviço (código de tributação nacional).
// 3. No serviço concluído e pago pelo Realyz, toca em "Emitir nota": o servidor monta a DPS no CNPJ do
//    prestador (ele é o emitente legal), assina com o certificado A1 do Realyz (procurador) e envia.
//    A chave volta na hora e o bônus da nota (selo, boost, desconto) é dado sozinho.
//
// Ligar: certificado A1 do Realyz (FISCAL_CERT_PEM/FISCAL_KEY_PEM), FISCAL_CNPJ e NOTA_PRESTADOR_ATIVA=true.
// Testar ANTES na produção restrita (FISCAL_AMBIENTE=2) com um MEI de verdade.
import { existsSync, readFileSync } from 'node:fs';
import { fail, newId, now } from './http.js';
import { tx } from './db.js';
import { consultarCnpj } from './trabalho.js';
import { makeNfseNacional, linkConsulta } from './fiscal/nfseNacional.js';

// Sugestões de código de tributação nacional (item e subitem da LC 116 + desdobramento). O prestador escolhe
// o que bate com o que faz ou digita outro; o contador confere. Não é lista completa.
export const SERVICOS_SUGERIDOS = [
  { codigo: '070201', nome: 'Obra, reforma e construção (pedreiro, pintor, eletricista de obra)' },
  { codigo: '071001', nome: 'Limpeza de imóveis (diarista, faxina)' },
  { codigo: '071101', nome: 'Jardinagem e decoração' },
  { codigo: '140101', nome: 'Conserto e manutenção de máquinas, aparelhos e veículos' },
  { codigo: '140601', nome: 'Instalação e montagem de aparelhos (ar-condicionado, eletrodomésticos)' },
  { codigo: '060101', nome: 'Cabeleireiro, barbeiro, manicure e estética' },
  { codigo: '160201', nome: 'Transporte dentro do município (motorista, frete)' },
  { codigo: '260101', nome: 'Coleta e entrega de encomendas (motoboy)' },
];

const so = (v) => String(v || '').replace(/\D/g, '');
const ler = (f) => (f && existsSync(f) ? readFileSync(f, 'utf8') : '');

export function makeNotaPrestador({ db, cfg, clients = {} }) {
  let emissor = clients.emissor || null;
  const temCertificado = () => !!(clients.emissor || (ler(cfg.fiscalCertPem) && ler(cfg.fiscalKeyPem)));
  const disponivel = () => !!cfg.notaPrestadorAtiva && temCertificado() && !!so(cfg.fiscalCnpj);
  const getEmissor = () => {
    if (!emissor) emissor = makeNfseNacional({ ambiente: cfg.fiscalAmbiente, baseUrl: cfg.fiscalNfseUrl || undefined, keyPem: ler(cfg.fiscalKeyPem), certPem: ler(cfg.fiscalCertPem) });
    return emissor;
  };

  const getCfg = (userId) => db.prepare('SELECT * FROM nota_prestador_cfg WHERE owner_id = ?').get(userId);
  const view = (userId) => {
    const c = getCfg(userId);
    return {
      disponivel: disponivel(),
      ambiente: cfg.fiscalAmbiente === 1 ? 'producao' : 'testes',
      cnpjRealyz: so(cfg.fiscalCnpj),
      codigoProcuracao: '00233',
      sugestoes: SERVICOS_SUGERIDOS,
      config: c ? { cnpj: c.cnpj, razao: c.razao, cidade: c.cidade, municipio: c.municipio, cTribNac: c.ctribnac, descricao: c.descricao, procuracao: !!c.procuracao_at, regime: c.regime || 'mei', aliquotaSn: c.aliquota_sn, im: c.im } : null,
      pronta: !!(c && c.procuracao_at),
    };
  };

  // Salvar o CNPJ do MEI, o código do serviço e a confirmação da procuração.
  async function salvar(user, body) {
    const cnpj = so(body.cnpj);
    if (cnpj.length !== 14) fail(400, 'Digite o CNPJ da sua empresa (14 números).');
    const meus = db.prepare("SELECT cnpj FROM perfis_trabalho WHERE owner_id = ? AND status = 'ativo'").all(user.id).map((x) => so(x.cnpj));
    const empresa = db.prepare('SELECT cnpj FROM companies WHERE owner_id = ?').get(user.id);
    if (empresa) meus.push(so(empresa.cnpj));
    if (!meus.includes(cnpj)) fail(400, 'Use o CNPJ do seu perfil de trabalho no Realyz.');
    const cTribNac = so(body.cTribNac);
    if (cTribNac.length !== 6) fail(400, 'Escolha o código do serviço (6 números).');
    const descricao = String(body.descricao || '').trim().slice(0, 300);
    let municipio = so(body.municipio);
    let cidade = String(body.cidade || '').slice(0, 80);
    let razao = '';
    // Regime: MEI (opSimpNac 2) ou ME/EPP do Simples Nacional (opSimpNac 3, com a alíquota do Simples).
    let regime = body.regime === 'simples' ? 'simples' : 'mei';
    const dados = await consultarCnpj(cfg, cnpj);
    if (dados && dados.naoExiste) fail(400, 'Esse CNPJ não existe na Receita.');
    if (dados) {
      if (dados.opcao_pelo_mei === true) regime = 'mei';
      else if (dados.opcao_pelo_simples === true) regime = 'simples';
      else if (dados.opcao_pelo_mei === false && dados.opcao_pelo_simples === false) fail(400, 'A nota pelo Realyz é para MEI e para ME/EPP do Simples Nacional. Fale com o suporte.');
      if (dados.codigo_municipio_ibge) municipio = so(dados.codigo_municipio_ibge);
      if (dados.municipio) cidade = `${dados.municipio}${dados.uf ? '/' + dados.uf : ''}`;
      razao = String(dados.razao_social || '').slice(0, 150);
    }
    if (municipio.length !== 7) fail(400, 'Não achamos a cidade do seu CNPJ. Tente de novo em instantes.');
    let aliquotaSn = null;
    if (regime === 'simples') {
      aliquotaSn = Number(String(body.aliquotaSn ?? '').replace(',', '.'));
      if (!Number.isFinite(aliquotaSn) || aliquotaSn <= 0 || aliquotaSn > 33) fail(400, 'Informe a alíquota efetiva do Simples (ex.: 6 ou 15,5). O seu contador passa esse número.');
    }
    const im = so(body.im).slice(0, 15) || null;
    const procuracaoAt = body.procuracao ? (getCfg(user.id)?.procuracao_at || now()) : null;
    const t = now();
    db.prepare(`INSERT INTO nota_prestador_cfg (owner_id, cnpj, razao, municipio, cidade, ctribnac, descricao, procuracao_at, regime, aliquota_sn, im, created_at, updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(owner_id) DO UPDATE SET cnpj = excluded.cnpj, razao = excluded.razao, municipio = excluded.municipio, cidade = excluded.cidade,
        ctribnac = excluded.ctribnac, descricao = excluded.descricao, procuracao_at = excluded.procuracao_at, regime = excluded.regime,
        aliquota_sn = excluded.aliquota_sn, im = excluded.im, updated_at = excluded.updated_at`)
      .run(user.id, cnpj, razao, municipio, cidade, cTribNac, descricao, procuracaoAt, regime, aliquotaSn, im, t, t);
    return view(user.id);
  }

  // Quem emite: MEI (opSimpNac 2) ou ME/EPP do Simples (opSimpNac 3, apuração pelo Simples).
  const emitenteDe = (conf, cnpj) => ({ cnpj, im: conf.im || undefined, municipio: conf.municipio, opSimpNac: conf.regime === 'simples' ? 3 : 2, regEspTrib: 0 });
  const pTot = (conf) => (conf.regime === 'simples' && conf.aliquota_sn != null ? Number(conf.aliquota_sn) : undefined);

  // Nota fora de um serviço do app (ex.: orçamento público escolhido pelo órgão, pago direto ao prestador).
  async function emitirAvulsa(user, { cnpj, valorCents, descricao, tomador }) {
    if (!disponivel()) fail(503, 'A emissão pelo Realyz ainda não está ligada. Use o Emissor Nacional e registre a chave.');
    const conf = getCfg(user.id);
    if (!conf || !conf.procuracao_at) fail(409, 'Ative a nota automática primeiro (procuração ao Realyz e código do serviço).');
    if (so(cnpj) !== so(conf.cnpj)) fail(409, 'A nota sai no CNPJ configurado na nota automática. Use o mesmo CNPJ do orçamento.');
    if (!Number.isFinite(valorCents) || valorCents < 100) fail(400, 'Valor da nota inválido.');
    const numero = tx(db, () => {
      const n = getCfg(user.id).proximo_numero;
      db.prepare('UPDATE nota_prestador_cfg SET proximo_numero = proximo_numero + 1 WHERE owner_id = ?').run(user.id);
      return n;
    });
    let r;
    try {
      r = await getEmissor().emitir({
        emitente: emitenteDe(conf, conf.cnpj),
        nota: { serie: String(cfg.notaPrestadorSerie), numero, emitidaEm: now(), valorCents, descricao: String(descricao).slice(0, 2000), cTribNac: conf.ctribnac, pTotTribSN: pTot(conf), tomador },
      });
    } catch (e) {
      r = { ok: false, erro: e.message, temporario: true };
    }
    if (!r.ok) fail(r.temporario ? 503 : 422, `A Receita não aceitou a nota: ${r.erro}.`);
    return { chave: r.chave, link: linkConsulta(r.chave), numero, valor: valorCents / 100 };
  }

  // Quanto o cliente pagou por este serviço pelo Realyz (visita + serviço), em centavos.
  const valorPago = (c) => -db.prepare('SELECT COALESCE(SUM(amount),0) s FROM ledger WHERE user_id = ? AND ref = ? AND amount < 0').get(c.client_id, c.id).s;

  const emissaoDe = (callId) => db.prepare('SELECT * FROM nota_prestador_emissoes WHERE call_id = ?').get(callId);

  // Emite a nota do serviço concluído. Devolve { chave, link } ou lança o erro da Receita em português.
  async function emitir(c, user, body = {}) {
    if (!disponivel()) fail(503, 'A emissão pelo Realyz ainda não está ligada. Use o Emissor Nacional e registre a chave.');
    const conf = getCfg(user.id);
    if (!conf || !conf.procuracao_at) fail(409, 'Ative a nota automática primeiro (procuração ao Realyz e código do serviço).');
    const pago = valorPago(c);
    if (pago <= 0) fail(409, 'A nota pelo Realyz é para serviço pago pelo Realyz.');
    const valorCents = body.valor != null ? Math.round(Number(body.valor) * 100) : pago;
    if (!Number.isFinite(valorCents) || valorCents < 100) fail(400, 'Valor da nota inválido.');
    if (valorCents > pago) fail(400, `O valor da nota não pode passar do que o cliente pagou pelo Realyz (R$ ${(pago / 100).toFixed(2).replace('.', ',')}).`);
    const descricao = (String(body.descricao || '').trim() || conf.descricao || `${c.service}${c.problem ? ': ' + c.problem : ''}`).slice(0, 2000);
    const cliente = db.prepare('SELECT name, doc, email FROM users WHERE id = ?').get(c.client_id) || {};

    // Reserva o número (ou reaproveita o de uma tentativa que deu erro) e trava contra toque duplo.
    const t = now();
    const reg = tx(db, () => {
      const ant = emissaoDe(c.id);
      if (ant && ant.status === 'emitida') fail(409, 'Esse serviço já tem nota emitida.');
      if (ant && ant.status === 'enviando' && t - ant.updated_at < 120000) fail(409, 'A nota está sendo enviada. Aguarde um instante.');
      if (ant) {
        db.prepare("UPDATE nota_prestador_emissoes SET status = 'enviando', valor_cents = ?, descricao = ?, erro = NULL, updated_at = ? WHERE id = ?").run(valorCents, descricao, t, ant.id);
        return { ...ant, valor_cents: valorCents, descricao };
      }
      const numero = getCfg(user.id).proximo_numero;
      db.prepare('UPDATE nota_prestador_cfg SET proximo_numero = proximo_numero + 1 WHERE owner_id = ?').run(user.id);
      const novo = { id: newId('np'), call_id: c.id, provider_id: user.id, cnpj: conf.cnpj, serie: String(cfg.notaPrestadorSerie), numero, valor_cents: valorCents, descricao };
      db.prepare("INSERT INTO nota_prestador_emissoes (id, call_id, provider_id, cnpj, serie, numero, valor_cents, descricao, status, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,'enviando',?,?)")
        .run(novo.id, novo.call_id, novo.provider_id, novo.cnpj, novo.serie, novo.numero, novo.valor_cents, novo.descricao, t, t);
      return novo;
    });

    let r;
    try {
      r = await getEmissor().emitir({
        emitente: emitenteDe(conf, reg.cnpj),
        nota: { serie: reg.serie, numero: reg.numero, emitidaEm: t, valorCents: reg.valor_cents, descricao: reg.descricao, cTribNac: conf.ctribnac, pTotTribSN: pTot(conf), tomador: { doc: cliente.doc, nome: cliente.name, email: cliente.email } },
      });
    } catch (e) {
      r = { ok: false, erro: e.message, temporario: true };
    }
    if (!r.ok) {
      db.prepare("UPDATE nota_prestador_emissoes SET status = 'erro', erro = ?, updated_at = ? WHERE id = ?").run(String(r.erro || 'erro').slice(0, 500), now(), reg.id);
      const dica = /procura|autoriz|E0?7\d\d|permiss/i.test(r.erro || '')
        ? ' Confira se a procuração ao Realyz (código 00233) está ativa no e-CAC.'
        : r.temporario ? ' O sistema da Receita está instável. Tente de novo em alguns minutos.' : '';
      fail(r.temporario ? 503 : 422, `A Receita não aceitou a nota: ${r.erro}.${dica}`);
    }
    db.prepare("UPDATE nota_prestador_emissoes SET status = 'emitida', chave = ?, updated_at = ? WHERE id = ?").run(r.chave, now(), reg.id);
    return { chave: r.chave, link: linkConsulta(r.chave), numero: reg.numero, valor: reg.valor_cents / 100 };
  }

  return { disponivel, view, salvar, emitir, emitirAvulsa, valorPago, emissaoDe };
}
