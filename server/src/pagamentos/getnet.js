// GetNet (Santander): Pix online pela API de e-commerce da GetNet, conta de lojista do CNPJ do Realyz.
//
// As chaves ficam SÓ no .env do servidor (nunca no código: o repositório é público):
//   GETNET_CLIENT_ID=...       GETNET_CLIENT_SECRET=...       GETNET_SELLER_ID=...
//   GETNET_AMBIENTE=sandbox | homologacao | producao   (o botão "Testar chaves" do admin descobre qual é)
//   GETNET_PIX=true            liga o depósito por Pix pela GetNet (só depois do teste dar certo)
//
// Ligar a GetNet NÃO libera as compras: isso continua sendo COMPRAS_LIBERADAS=true, decidido à parte.
// O administrador pode testar um depósito de verdade antes (ele passa pela trava das compras).
import { request as httpsRequest } from 'node:https';
import { randomBytes } from 'node:crypto';

// Endereços da GetNet. A GetNet tem duas APIs: a "v1" do Brasil (developers.getnet.com.br) e a nova
// "SEP" (Single Entry Point, docs.globalgetnet.com). O teste de chaves tenta as duas.
export const GETNET_V1 = {
  sandbox: 'https://api-sandbox.getnet.com.br',
  homologacao: 'https://api-homologacao.getnet.com.br',
  producao: 'https://api.getnet.com.br',
};
export const GETNET_SEP = {
  sandbox: 'https://api-sbx.globalgetnet.com',
  homologacao: 'https://api.pre.globalgetnet.com',
  producao: 'https://api.globalgetnet.com',
};
const NOME_AMBIENTE = { sandbox: 'teste (sandbox)', homologacao: 'homologação (teste)', producao: 'produção (dinheiro de verdade)' };

function enviarHttps(method, url, headers, body) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const req = httpsRequest(
      { method, hostname: u.hostname, port: u.port || 443, path: u.pathname + u.search, headers, timeout: 20000 },
      (res) => {
        let data = '';
        res.on('data', (d) => (data += d));
        res.on('end', () => {
          let json = null;
          try {
            json = data ? JSON.parse(data) : {};
          } catch (e) {
            json = { raw: data.slice(0, 300) };
          }
          resolve({ status: res.statusCode, json });
        });
      }
    );
    req.on('timeout', () => req.destroy(new Error('A GetNet demorou para responder.')));
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

// Mensagem de erro da GetNet sem nunca repetir chave ou token.
const erroGetnet = (r) => {
  const j = (r && r.json) || {};
  const det = Array.isArray(j.details) && j.details[0] ? j.details[0].description_detail || j.details[0].description : '';
  return String(det || j.message || j.error_description || j.error || `GetNet respondeu ${r && r.status}.`).slice(0, 200);
};

// Procura numa resposta (qualquer profundidade) o primeiro valor que passa no teste.
function achar(obj, teste, prof = 0) {
  if (!obj || typeof obj !== 'object' || prof > 6) return null;
  for (const [k, v] of Object.entries(obj)) {
    if (teste(k, v)) return v;
    const f = achar(v, teste, prof + 1);
    if (f != null) return f;
  }
  return null;
}
// Código Pix copia e cola: sempre começa com 000201 (padrão do Banco Central).
const acharEmv = (j) => achar(j, (k, v) => typeof v === 'string' && /^000201/.test(v) && v.length > 50);
const acharId = (j) => achar(j, (k, v) => /^payment_?id$/i.test(k) && typeof v === 'string' && v.length > 0);
const acharStatus = (j) => String(achar(j, (k, v) => /^status$/i.test(k) && typeof v === 'string') || '').toUpperCase();

export function makeGetnet(cfg, { send } = {}) {
  const doSend = send || enviarHttps;
  const temChaves = !!(cfg.getnetClientId && cfg.getnetClientSecret);
  const sep = cfg.getnetApi === 'sep';
  const base = (sep ? GETNET_SEP : GETNET_V1)[cfg.getnetAmbiente] || '';
  const ready = !!(cfg.getnetPix && temChaves && cfg.getnetSellerId && base);

  const basic = () => Buffer.from(`${cfg.getnetClientId}:${cfg.getnetClientSecret}`).toString('base64');
  const formHeaders = (form) => ({ 'Content-Type': 'application/x-www-form-urlencoded', Authorization: `Basic ${basic()}`, 'Content-Length': Buffer.byteLength(form) });

  let token = null;
  let tokenExp = 0;
  async function auth() {
    if (token && Date.now() < tokenExp - 60000) return token;
    const form = sep ? 'grant_type=client_credentials' : 'scope=oob&grant_type=client_credentials';
    const r = await doSend('POST', sep ? `${base}/authentication/oauth2/access_token` : `${base}/auth/oauth/v2/token`, formHeaders(form), form);
    if (r.status >= 300 || !r.json || !r.json.access_token) throw new Error(`GetNet recusou o acesso (${r.status}).`);
    token = r.json.access_token;
    tokenExp = Date.now() + (Number(r.json.expires_in) || 3600) * 1000;
    return token;
  }
  const cabecalhos = (t) =>
    sep
      ? { Authorization: `Bearer ${t}`, 'x-seller-id': cfg.getnetSellerId, 'x-transaction-channel-entry': cfg.getnetCanal || 'XX', Accept: 'application/json' }
      : { Authorization: `Bearer ${t}`, seller_id: cfg.getnetSellerId, Accept: 'application/json' };
  async function api(method, path, body, extra = {}) {
    const t = await auth();
    const payload = body ? JSON.stringify(body) : null;
    const headers = { ...cabecalhos(t), ...extra };
    if (payload) Object.assign(headers, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(payload) });
    const r = await doSend(method, `${base}${path}`, headers, payload);
    if (r.status >= 300) throw new Error(erroGetnet(r));
    return r.json || {};
  }

  // Lê o código Pix da resposta. Os nomes dos campos mudam entre as APIs, então procura pelo
  // formato: o copia e cola sempre começa com 000201.
  const lerPix = (j) => ({ paymentId: acharId(j), copia: acharEmv(j), status: acharStatus(j) });

  // Monta o pedido de Pix de cada API. Na SEP há mais de um formato possível: o servidor tenta em
  // ordem e guarda o que a GetNet aceitou (um pedido recusado com 400 não cria cobrança).
  const novoId = () => [8, 4, 4, 4, 12].map((n) => randomBytes(n / 2).toString('hex')).join('-'); // formato UUID
  const FORMATOS_SEP = [
    (b) => ({ ...b.ids, amount: b.cents, currency: 'BRL', customer_id: b.cliente }),
    (b) => ({ ...b.ids, amount: b.cents, currency: 'BRL', customer_id: b.cliente, payment: { payment_method: 'PIX' } }),
    (b) => ({ ...b.ids, amount: b.cents, currency: 'BRL', customer_id: b.cliente, expiration_time: b.exp }),
  ];
  let formatoSep = 0;
  const pedidoPix = (cents, clienteId, exp, formato = formatoSep) => {
    const orderId = ('RZ' + randomBytes(12).toString('hex')).toUpperCase(); // até 36 letras
    const customerId = String(clienteId || 'realyz').slice(0, 100);
    if (!sep) return { path: '/v1/payments/qrcode/pix', body: { amount: cents, currency: 'BRL', order_id: orderId, customer_id: customerId }, extra: { 'x-qrcode-expiration-time': String(exp) } };
    const ids = { idempotency_key: novoId(), request_id: novoId(), order_id: orderId };
    return { path: '/dpm/payments-gwproxy/v2/payments/qrcode/pix', body: FORMATOS_SEP[formato]({ ids, cents, cliente: customerId, exp }), extra: {} };
  };
  // Erro de formato do pedido (campo faltando ou inválido): vale tentar o próximo formato.
  const erroDeFormato = (r) => r.status === 400 && /required|invalid|not allowed|must be/i.test(JSON.stringify(r.json || {}));

  const caminhoConsulta = (id) => (sep ? `/dpm/hub-payment-info/v1/payments/info/${encodeURIComponent(id)}` : `/v1/payments/qrcode/pix/${encodeURIComponent(id)}`);

  return {
    provedor: 'getnet',
    ready,
    // Cria a cobrança Pix. Devolve { txid, copiaECola, imagem, expiraEm } (mesmo formato do Pix do banco).
    async cobrar(cents, descricao, { clienteId } = {}) {
      const exp = Math.max(60, cfg.getnetPixExpiraSeg || 900);
      let j = null;
      let ultimoErro = null;
      for (let f = formatoSep; f < (sep ? FORMATOS_SEP.length : 1); f++) {
        const p0 = pedidoPix(cents, clienteId, exp, f);
        const t = await auth();
        const payload = JSON.stringify(p0.body);
        const r = await doSend('POST', `${base}${p0.path}`, { ...cabecalhos(t), ...p0.extra, 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(payload) }, payload);
        if (r.status < 300) {
          j = r.json || {};
          formatoSep = f;
          break;
        }
        ultimoErro = erroGetnet(r);
        if (!sep || !erroDeFormato(r)) break;
      }
      if (!j) throw new Error(ultimoErro || 'A GetNet recusou a cobrança.');
      const p = lerPix(j);
      if (!p.paymentId || !p.copia) throw new Error('A GetNet criou a cobrança, mas não devolveu o código Pix.');
      // Prazo real do QR Code (a GetNet pode usar um prazo menor que o pedido, ex.: 3 minutos).
      const expTxt = achar(j, (k, v) => /^expiration_date/i.test(k) && typeof v === 'string');
      const expReal = expTxt ? Date.parse(expTxt) : NaN;
      const expiraEm = Number.isFinite(expReal) && expReal > Date.now() ? Math.min(expReal, Date.now() + exp * 1000) : Date.now() + exp * 1000;
      return { txid: p.paymentId, copiaECola: p.copia, imagem: null, expiraEm, descricao };
    },
    // Consulta: 'pago' | 'aguardando' | 'expirado'
    async consultar(paymentId) {
      const j = await api('GET', caminhoConsulta(paymentId));
      const s = lerPix(j).status;
      if (s === 'APPROVED' || s === 'PAID' || s === 'CONFIRMED') return { status: 'pago', valor: Number.isFinite(Number(j.amount)) ? Number(j.amount) : null };
      if (['DENIED', 'CANCELED', 'CANCELLED', 'EXPIRED', 'ERROR'].includes(s)) return { status: 'expirado' };
      return { status: 'aguardando' };
    },
    pendencias() {
      const f = [];
      if (!temChaves) f.push('GETNET_CLIENT_ID e GETNET_CLIENT_SECRET');
      if (!cfg.getnetSellerId) f.push('GETNET_SELLER_ID');
      if (!base) f.push('GETNET_AMBIENTE (sandbox, homologacao ou producao: use o botão Testar chaves)');
      if (!['v1', 'sep'].includes(cfg.getnetApi)) f.push('GETNET_API (v1 ou sep: use o botão Testar chaves)');
      if (!cfg.getnetPix) f.push('GETNET_PIX=true (ligar o Pix pela GetNet)');
      return f;
    },
    // Situação para o painel (nunca mostra as chaves).
    situacao() {
      return {
        chaves: temChaves,
        sellerId: !!cfg.getnetSellerId,
        ambiente: cfg.getnetAmbiente || null,
        ambienteNome: NOME_AMBIENTE[cfg.getnetAmbiente] || null,
        api: cfg.getnetApi || null,
        pixLigado: ready,
        faltando: this.pendencias(),
      };
    },
    // Diagnóstico: cria UMA cobrança Pix (que ninguém paga e expira sozinha), consulta e devolve só o
    // formato das respostas (nomes dos campos e tipos), sem ids, códigos, chaves nem token.
    async diagnosticoPix(cents = 100) {
      const forma = (v, prof = 0) => {
        if (Array.isArray(v)) return v.length ? [forma(v[0], prof + 1)] : [];
        if (v && typeof v === 'object') return prof > 6 ? '{...}' : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, /status|code|message|description|reason|error|detail|payment_method|currency|country|rel$/i.test(k) && !/id$|key$|href/i.test(k) && typeof x === 'string' ? x.slice(0, 80) : forma(x, prof + 1)]));
        if (typeof v === 'string') return /^000201/.test(v) ? `<código Pix, ${v.length} letras>` : `<texto, ${v.length} letras>`;
        return typeof v === 'number' ? '<número>' : v;
      };
      const exp = 120;
      const t = await auth();
      const saida = { api: sep ? 'sep' : 'v1', ambiente: cfg.getnetAmbiente, tentativas: [] };
      let criado = null;
      for (let f = 0; f < (sep ? FORMATOS_SEP.length : 1); f++) {
        const p0 = pedidoPix(cents, 'diagnostico', exp, f);
        const payload = JSON.stringify(p0.body);
        const r1 = await doSend('POST', `${base}${p0.path}`, { ...cabecalhos(t), ...p0.extra, 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(payload) }, payload);
        const tent = { formato: f + 1, status: r1.status };
        if (r1.status < 300) tent.resposta = forma(r1.json);
        else tent.erro = erroGetnet(r1);
        saida.tentativas.push(tent);
        if (r1.status < 300) { criado = r1.json || {}; break; }
        if (!sep || !erroDeFormato(r1)) break;
      }
      const p = lerPix(criado || {});
      saida.achou = { paymentId: !!p.paymentId, codigoPix: !!p.copia, statusLido: p.status || null };
      if (p.paymentId) {
        const r2 = await doSend('GET', `${base}${caminhoConsulta(p.paymentId)}`, cabecalhos(t), null);
        saida.consultar = { status: r2.status, resposta: forma(r2.json), statusLido: lerPix(r2.json || {}).status || null };
      }
      return saida;
    },
    // Testa as chaves em cada ambiente das duas APIs só pedindo o "login" (token).
    // Não cria cobrança, não mexe em dinheiro e não devolve token nem chave.
    async testarChaves() {
      if (!temChaves) return { ok: false, resultados: [], resumo: 'Coloque GETNET_CLIENT_ID e GETNET_CLIENT_SECRET no .env do servidor e reinicie.' };
      const tentativas = [];
      for (const [amb, url] of Object.entries(GETNET_V1)) {
        const form = 'scope=oob&grant_type=client_credentials';
        tentativas.push({ api: 'v1', ambiente: amb, ir: () => doSend('POST', `${url}/auth/oauth/v2/token`, formHeaders(form), form) });
      }
      for (const [amb, url] of Object.entries(GETNET_SEP)) {
        const form = 'grant_type=client_credentials';
        tentativas.push({ api: 'sep', ambiente: amb, ir: () => doSend('POST', `${url}/authentication/oauth2/access_token`, formHeaders(form), form) });
      }
      const resultados = await Promise.all(
        tentativas.map(async (t) => {
          try {
            const r = await t.ir();
            const ok = r.status < 300 && !!(r.json && r.json.access_token);
            return { api: t.api, ambiente: t.ambiente, ambienteNome: NOME_AMBIENTE[t.ambiente], ok, status: r.status };
          } catch (e) {
            return { api: t.api, ambiente: t.ambiente, ambienteNome: NOME_AMBIENTE[t.ambiente], ok: false, status: 0, erro: 'sem resposta' };
          }
        })
      );
      const certos = resultados.filter((x) => x.ok);
      let resumo;
      if (!certos.length) resumo = 'Nenhum ambiente aceitou as chaves. Confira se copiou o client_id e o client_secret inteiros, sem espaços.';
      else {
        const c = certos[0];
        resumo = `As chaves são de ${c.ambienteNome}, na API ${c.api === 'v1' ? 'v1 (Brasil)' : 'SEP (nova)'}. Coloque GETNET_API=${c.api} e GETNET_AMBIENTE=${c.ambiente} no .env.`;
      }
      return { ok: certos.length > 0, resultados, resumo };
    },
  };
}
