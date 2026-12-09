// Frete nacional pelo Melhor Envio: o cliente digita o CEP e vê as opções das transportadoras
// (Correios, Jadlog, Loggi, J&T...) com preço e prazo; escolhe uma e ela vai no pedido.
//
//   - Cotação: POST /api/v2/me/shipment/calculate (Bearer token + User-Agent com e-mail de contato).
//     Usamos custom_price e custom_delivery_time (já com os descontos da conta do Realyz).
//   - O preço nunca vem do celular: na hora do pedido o servidor cota de novo (a cotação fica 15 min
//     guardada, então é a mesma que a pessoa viu) e cobra o valor daqui.
//   - Produto sem peso/medidas: usa um pacote pequeno padrão (e avisa que é estimado).
//   - Comida não usa frete nacional: é entrega local, de motoboy.
// Próxima etapa (etiqueta): comprar e gerar a etiqueta pelo Realyz quando a loja marcar "pronto".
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
  };
}

export function makeFreteNacional({ cfg = {}, buscar = buscarJsonPadrao, agora = () => Date.now() } = {}) {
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

  return { ligado, cotar, limparCache: () => cache.clear() };
}
