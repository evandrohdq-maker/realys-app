// Frete nacional pelo Melhor Envio: o cliente digita o CEP e vê as opções das transportadoras
// (Correios, Jadlog, Loggi, J&T...) com preço e prazo; escolhe uma e ela vai no pedido.
//
//   - Cotação: POST /api/v2/me/shipment/calculate (Bearer token + User-Agent com e-mail de contato).
//     Usamos custom_price e custom_delivery_time (já com os descontos da conta do Realyz).
//   - O preço nunca vem do celular: na hora do pedido o servidor cota de novo (a cotação fica 15 min
//     guardada, então é a mesma que a pessoa viu) e cobra o valor daqui.
//   - Produto sem peso/medidas: usa um pacote pequeno padrão (e avisa que é estimado).
//   - Comida não usa frete nacional: é entrega local, de motoboy.
//   - Etiqueta: a loja toca em "Gerar etiqueta" → o Realyz põe o envio no carrinho do Melhor Envio,
//     paga com o saldo da conta do Realyz (o frete que o cliente já pagou), gera e devolve o link do
//     PDF para imprimir. Depois o rastreio é conferido de tempos em tempos.
//   - LATAM Cargo, Azul Cargo e Buslog pedem a agência de postagem: a loja escolhe a dela uma vez no
//     painel; sem agência escolhida, essas transportadoras não aparecem para os clientes daquela loja.
import { buscarJson as buscarJsonPadrao } from './acervoFontes.js';

const MIN = 60000;
const VALIDADE = 15 * MIN;
const ESPERA_MAX = 8000; // o cliente está esperando no carrinho
// Pacote padrão (produto sem medidas): caixa pequena dos Correios, 300 g.
export const PACOTE_PADRAO = { peso_g: 300, alt_cm: 6, larg_cm: 11, comp_cm: 16 };

export const soDigitos = (v) => String(v == null ? '' : v).replace(/\D/g, '');
export const cepValido = (v) => /^\d{8}$/.test(soDigitos(v));
export const formatarCep = (v) => {
  const d = soDigitos(v);
  return d.length === 8 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
};

// Linha do carrinho → produto no formato do Melhor Envio (medidas em cm, peso em kg, valor em reais).
export function produtoParaCotacao(p, qty) {
  const tem = p.peso_g > 0 && p.alt_cm > 0 && p.larg_cm > 0 && p.comp_cm > 0;
  const m = tem ? p : PACOTE_PADRAO;
  return {
    estimado: !tem,
    item: {
      id: String(p.id),
      width: Math.max(1, m.larg_cm),
      height: Math.max(1, m.alt_cm),
      length: Math.max(1, m.comp_cm),
      weight: Math.max(0.01, m.peso_g / 1000),
      insurance_value: Math.round(p.price) / 100,
      quantity: qty,
    },
  };
}

// Uma opção da resposta do Melhor Envio no formato do Realyz (ou null se veio com erro/sem preço).
// Transportadoras que exigem a agência de postagem na compra da etiqueta.
const PEDE_AGENCIA = /latam|azul|buslog/i;
export const pedeAgencia = (nomeEmpresa) => PEDE_AGENCIA.test(String(nomeEmpresa || ''));

export function daOpcao(x) {
  if (!x || x.error || x.id == null) return null;
  const preco = Number(x.custom_price != null ? x.custom_price : x.price);
  if (!Number.isFinite(preco) || preco <= 0) return null;
  const prazo = Number(x.custom_delivery_time != null ? x.custom_delivery_time : x.delivery_time);
  const empresa = (x.company && x.company.name) || '';
  return {
    id: String(x.id),
    nome: [empresa, x.name].filter(Boolean).join(' '),
    empresa,
    logo: (x.company && x.company.picture) || null,
    precoCents: Math.round(preco * 100),
    prazoDias: Number.isFinite(prazo) && prazo > 0 ? prazo : null,
    empresaId: x.company && x.company.id != null ? String(x.company.id) : null,
    pedeAgencia: pedeAgencia(empresa),
    // Como o Melhor Envio embalou (caixas, medidas e peso): é o que vai na etiqueta.
    pacotes: (Array.isArray(x.packages) ? x.packages : []).map((k) => ({
      alt: Number((k.dimensions || {}).height) || 0,
      larg: Number((k.dimensions || {}).width) || 0,
      comp: Number((k.dimensions || {}).length) || 0,
      peso: Number(k.weight) || 0,
    })).filter((k) => k.alt && k.larg && k.comp && k.peso),
  };
}

// Chamada à API do Melhor Envio que devolve o status e o JSON (para mostrar o motivo dos erros).
async function chamarPadrao(url, { method = 'GET', headers = {}, body, timeoutMs = 20000 } = {}) {
  const res = await fetch(url, { method, headers, body, signal: AbortSignal.timeout(timeoutMs) });
  const txt = await res.text();
  let json = null;
  try {
    json = txt ? JSON.parse(txt) : null;
  } catch (e) {
    json = null;
  }
  return { status: res.status, json };
}

// Mensagem de erro do Melhor Envio em português simples.
export function motivoDoErro(json, status) {
  const j = json || {};
  const errs = j.errors && typeof j.errors === 'object' ? Object.values(j.errors).flat().filter(Boolean) : [];
  const msg = [j.message, j.error, ...errs].filter((x) => typeof x === 'string' && x.trim()).join(' ');
  if (/saldo|balance|insufficient|insuficiente/i.test(msg)) return 'Sem saldo na conta do Realyz no Melhor Envio para comprar a etiqueta.';
  if (status === 401) return 'O token do Melhor Envio não vale mais (gere outro no painel deles).';
  return msg ? `Melhor Envio: ${msg.slice(0, 300)}` : `O Melhor Envio não aceitou (código ${status}).`;
}

export function makeFreteNacional({ cfg = {}, buscar = buscarJsonPadrao, chamar = chamarPadrao, agora = () => Date.now() } = {}) {
  const token = cfg.melhorEnvioToken || '';
  const base = cfg.melhorEnvioSandbox === false ? 'https://melhorenvio.com.br' : 'https://sandbox.melhorenvio.com.br';
  const cache = new Map(); // chave → { ate, valor }
  const ligado = () => !!token;

  // cepOrigem/cepDestino: só números; linhas: [{ p (produto do banco), qty }]
  async function cotar(cepOrigem, cepDestino, linhas) {
    if (!ligado()) return { ligado: false, opcoes: [], estimado: false };
    const de = soDigitos(cepOrigem);
    const para = soDigitos(cepDestino);
    const itens = linhas.map((l) => produtoParaCotacao(l.p, l.qty));
    const chave = `${de}>${para}|${itens.map((i) => `${i.item.id}x${i.item.quantity}@${i.item.insurance_value}:${i.item.weight}/${i.item.width}x${i.item.height}x${i.item.length}`).join(',')}`;
    const c = cache.get(chave);
    if (c && c.ate > agora()) return c.valor;
    const r = await buscar(`${base}/api/v2/me/shipment/calculate`, {
      timeoutMs: ESPERA_MAX,
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'User-Agent': `Realyz (${cfg.melhorEnvioEmail || 'contato@realyz.com.br'})`, Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: { postal_code: de }, to: { postal_code: para }, products: itens.map((i) => i.item) }),
    });
    const opcoes = (Array.isArray(r) ? r : [])
      .map(daOpcao)
      .filter(Boolean)
      .sort((a, b) => a.precoCents - b.precoCents);
    const valor = { ligado: true, opcoes, estimado: itens.some((i) => i.estimado) };
    if (cache.size > 2000) cache.delete(cache.keys().next().value);
    cache.set(chave, { ate: agora() + VALIDADE, valor });
    return valor;
  }

  const cabecalhos = () => ({ Authorization: `Bearer ${token}`, 'User-Agent': `Realyz (${cfg.melhorEnvioEmail || 'contato@realyz.com.br'})`, Accept: 'application/json', 'Content-Type': 'application/json' });
  async function api(caminho, method, corpo) {
    const r = await chamar(`${base}${caminho}`, { method, headers: cabecalhos(), body: corpo === undefined ? undefined : JSON.stringify(corpo) });
    if (r.status < 200 || r.status >= 300) {
      const e = new Error(motivoDoErro(r.json, r.status));
      e.status = r.status;
      throw e;
    }
    return r.json;
  }
  const pessoa = (x) => {
    const o = {
      name: x.nome,
      phone: soDigitos(x.telefone),
      email: x.email || undefined,
      document: x.cpf ? soDigitos(x.cpf) : undefined,
      company_document: x.cnpj ? soDigitos(x.cnpj) : undefined,
      address: x.rua,
      complement: x.complemento || undefined,
      number: x.numero,
      district: x.bairro,
      city: x.cidade,
      state_abbr: x.uf,
      postal_code: soDigitos(x.cep),
      country_id: 'BR',
    };
    if (x.cnpj) o.state_register = x.ie || 'ISENTO';
    return o;
  };

  // Compra e gera a etiqueta. envio = { servico, de, para, produtos: [{nome, qtd, valorCents}], pacotes,
  // seguroCents, nfeChave, pedidoId }. Devolve { ids: [...], url } (url = PDF para imprimir).
  async function gerarEtiqueta(envio) {
    if (!ligado()) throw new Error('O frete nacional não está ligado no servidor.');
    const pacotes = envio.pacotes && envio.pacotes.length ? envio.pacotes : [{ alt: PACOTE_PADRAO.alt_cm, larg: PACOTE_PADRAO.larg_cm, comp: PACOTE_PADRAO.comp_cm, peso: PACOTE_PADRAO.peso_g / 1000 }];
    const ids = [];
    try {
      // Correios, J&T e Loggi aceitam uma caixa por envio: uma entrada no carrinho para cada caixa.
      for (const k of pacotes) {
        const options = {
          insurance_value: Math.round(envio.seguroCents / pacotes.length) / 100,
          receipt: false,
          own_hand: false,
          reverse: false,
          platform: 'Realyz',
          reminder: envio.pedidoId ? `Pedido Realyz ${envio.pedidoId}` : undefined,
          tags: envio.pedidoId ? [{ tag: String(envio.pedidoId), url: null }] : undefined,
        };
        if (envio.nfeChave) options.invoice = { key: envio.nfeChave };
        const r = await api('/api/v2/me/cart', 'POST', {
          service: Number(envio.servico),
          ...(envio.agencia ? { agency: Number(envio.agencia) } : {}),
          from: pessoa(envio.de),
          to: pessoa(envio.para),
          products: envio.produtos.map((p) => ({ name: p.nome, quantity: p.qtd, unitary_value: (p.valorCents / 100).toFixed(2) })),
          volumes: [{ height: k.alt, width: k.larg, length: k.comp, weight: k.peso }],
          options,
        });
        if (!r || !r.id) throw new Error('O Melhor Envio não devolveu o número do envio.');
        ids.push(String(r.id));
      }
      await api('/api/v2/me/shipment/checkout', 'POST', { orders: ids });
    } catch (e) {
      // Não pagou: tira do carrinho para não ficar lá esquecido.
      for (const id of ids) await api(`/api/v2/me/cart/${id}`, 'DELETE').catch(() => {});
      throw e;
    }
    await api('/api/v2/me/shipment/generate', 'POST', { orders: ids });
    const imp = await api('/api/v2/me/shipment/print', 'POST', { mode: 'public', orders: ids });
    return { ids, url: (imp && imp.url) || null };
  }

  // Link novo do PDF da etiqueta (o link antigo pode expirar).
  async function imprimir(ids) {
    const imp = await api('/api/v2/me/shipment/print', 'POST', { mode: 'public', orders: ids });
    return (imp && imp.url) || null;
  }

  // Rastreio: { codigo, status } do primeiro volume (status do Melhor Envio: released, posted, delivered...).
  async function rastrear(ids) {
    const r = await api('/api/v2/me/shipment/tracking', 'POST', { orders: ids });
    const x = (r && (r[ids[0]] || Object.values(r)[0])) || {};
    return { codigo: x.tracking || x.melhorenvio_tracking || null, status: x.status || null };
  }

  // Cancela a etiqueta ainda não postada (o valor volta para o saldo do Realyz no Melhor Envio).
  async function cancelar(ids, motivo = 'Pedido cancelado no Realyz') {
    for (const id of ids) await api('/api/v2/me/shipment/cancel', 'POST', { order: { id, reason_id: '2', description: motivo.slice(0, 100) } });
  }

  // Transportadoras que pedem agência (LATAM, Azul, Buslog...): [{ id, nome, logo }].
  const lento = new Map(); // listas que quase não mudam: guardadas 1 dia
  const guardado = async (chave, fn) => {
    const c = lento.get(chave);
    if (c && c.ate > agora()) return c.valor;
    const valor = await fn();
    lento.set(chave, { ate: agora() + 24 * 60 * MIN, valor });
    return valor;
  };
  async function transportadorasComAgencia() {
    if (!ligado()) return [];
    return guardado('empresas', async () => {
      const r = await api('/api/v2/me/shipment/companies', 'GET');
      return (Array.isArray(r) ? r : []).filter((x) => pedeAgencia(x.name)).map((x) => ({ id: String(x.id), nome: x.name, logo: x.picture || null }));
    });
  }
  // Agências de uma transportadora numa cidade: [{ id, nome, endereco }].
  async function agencias(empresaId, uf, cidade) {
    if (!ligado()) return [];
    const q = `company=${encodeURIComponent(empresaId)}&country=BR&state=${encodeURIComponent(uf)}&city=${encodeURIComponent(cidade)}`;
    return guardado(`ag|${q}`, async () => {
      const r = await api(`/api/v2/me/shipment/agencies?${q}`, 'GET');
      return (Array.isArray(r) ? r : []).map((a) => {
        const e = a.address || {};
        const cid = (e.city && (e.city.city || e.city.name)) || '';
        return { id: String(a.id), nome: a.name || a.company_name || `Agência ${a.id}`, endereco: [[e.address, e.number].filter(Boolean).join(', '), e.district, cid].filter(Boolean).join(' - ') };
      });
    });
  }

  return { ligado, cotar, gerarEtiqueta, imprimir, rastrear, cancelar, transportadorasComAgencia, agencias, limparCache: () => (cache.clear(), lento.clear()) };
}
