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

export function makeGetnet(cfg, { send } = {}) {
  const doSend = send || enviarHttps;
  const temChaves = !!(cfg.getnetClientId && cfg.getnetClientSecret);
  const base = GETNET_V1[cfg.getnetAmbiente] || '';
  const ready = !!(cfg.getnetPix && temChaves && cfg.getnetSellerId && base);

  const basic = () => Buffer.from(`${cfg.getnetClientId}:${cfg.getnetClientSecret}`).toString('base64');
  const formHeaders = (form) => ({ 'Content-Type': 'application/x-www-form-urlencoded', Authorization: `Basic ${basic()}`, 'Content-Length': Buffer.byteLength(form) });

  let token = null;
  let tokenExp = 0;
  async function auth() {
    if (token && Date.now() < tokenExp - 60000) return token;
    const form = 'scope=oob&grant_type=client_credentials';
    const r = await doSend('POST', `${base}/auth/oauth/v2/token`, formHeaders(form), form);
    if (r.status >= 300 || !r.json || !r.json.access_token) throw new Error(`GetNet recusou o acesso (${r.status}).`);
    token = r.json.access_token;
    tokenExp = Date.now() + (Number(r.json.expires_in) || 3600) * 1000;
    return token;
  }
  async function api(method, path, body, extra = {}) {
    const t = await auth();
    const payload = body ? JSON.stringify(body) : null;
    const headers = { Authorization: `Bearer ${t}`, seller_id: cfg.getnetSellerId, Accept: 'application/json', ...extra };
    if (payload) Object.assign(headers, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(payload) });
    const r = await doSend(method, `${base}${path}`, headers, payload);
    if (r.status >= 300) throw new Error(erroGetnet(r));
    return r.json || {};
  }

  // Lê o código Pix da resposta (a GetNet já mudou o nome dos campos entre versões).
  const lerPix = (j) => {
    const a = j.additional_data || j.additionalData || {};
    return {
      paymentId: j.payment_id || j.paymentId || a.payment_id || null,
      copia: a.qr_code || a.qrcode || a.emv || j.qr_code || j.qr_code_text || j.emv || null,
      status: String(j.status || a.status || '').toUpperCase(),
    };
  };

  return {
    provedor: 'getnet',
    ready,
    // Cria a cobrança Pix. Devolve { txid, copiaECola, imagem, expiraEm } (mesmo formato do Pix do banco).
    async cobrar(cents, descricao, { clienteId } = {}) {
      const exp = Math.max(60, cfg.getnetPixExpiraSeg || 900);
      const orderId = ('RZ' + randomBytes(12).toString('hex')).toUpperCase(); // até 36 letras
      const j = await api(
        'POST',
        '/v1/payments/qrcode/pix',
        { amount: cents, currency: 'BRL', order_id: orderId, customer_id: String(clienteId || 'realyz').slice(0, 100) },
        { 'x-qrcode-expiration-time': String(exp) }
      );
      const p = lerPix(j);
      if (!p.paymentId || !p.copia) throw new Error('A GetNet criou a cobrança, mas não devolveu o código Pix.');
      return { txid: p.paymentId, copiaECola: p.copia, imagem: null, expiraEm: Date.now() + exp * 1000, descricao };
    },
    // Consulta: 'pago' | 'aguardando' | 'expirado'
    async consultar(paymentId) {
      const j = await api('GET', `/v1/payments/qrcode/pix/${encodeURIComponent(paymentId)}`);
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
        pixLigado: ready,
        faltando: this.pendencias(),
      };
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
        resumo = `As chaves são de ${c.ambienteNome}, na API ${c.api === 'v1' ? 'v1 (Brasil)' : 'SEP (nova)'}.`;
        if (c.api === 'v1') resumo += ` Coloque GETNET_AMBIENTE=${c.ambiente} no .env.`;
        else resumo += ' O Pix do Realyz ainda está montado na API v1: avise o Claude que deu SEP para ele ajustar.';
      }
      return { ok: certos.length > 0, resultados, resumo };
    },
  };
}
