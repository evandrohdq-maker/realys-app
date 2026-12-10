// Vitrine de demonstração: as lojas, restaurantes e prestadores de exemplo (src/data.js) aparecem
// marcados como "Imagem ilustrativa" para apresentar o Realyz. O servidor conta quantas empresas de
// verdade existem em cada área (GET /vitrine/demonstracao) e cada uma toma o lugar de um exemplo da
// mesma área, um por um, até não sobrar nenhum. Se o administrador desligar, saem todos de uma vez.
// Sem servidor (ou antes da primeira resposta), os exemplos aparecem todos, marcados.
import * as D from './data';
import { api, serverOn } from './api';
import { isServerId } from './serverShop';

const DEMO_STORES = new Set(D.stores.map((s) => s.id));
const DEMO_PRODUCTS = new Set(D.products.map((p) => p.id));
const DEMO_PROVIDERS = new Set(D.providers.map((p) => p.id));

export const ehIlustrativa = (x) => !!x && !isServerId(x.id) && (DEMO_STORES.has(x.id) || DEMO_PRODUCTS.has(x.id) || DEMO_PROVIDERS.has(x.id));

// Quantos exemplos ainda ficam numa área: total de exemplos menos as empresas reais.
const sobra = (vit, area, total) => {
  if (!vit) return total;
  if (!vit.ligada) return 0;
  return Math.max(0, total - ((vit.reais && vit.reais[area]) || 0));
};

// Ainda há exemplos visíveis nessa área? (Usado para os anúncios e promoções de exemplo da vitrine.)
export function demoVisivel(state, area) {
  const vit = state.vitrine;
  if (area === 'comida') return sobra(vit, 'comida', D.stores.filter(D.isFoodStore).length) > 0;
  if (area === 'servicos') return sobra(vit, 'servicos', D.providers.length) > 0;
  return sobra(vit, 'loja', D.stores.filter((s) => !D.isFoodStore(s)).length) > 0;
}

// Refaz as listas do estado: o que é real fica sempre; dos exemplos, só os que ainda têm vaga.
export function aplicarVitrine(state) {
  const vit = state.vitrine;
  const mapas = new Map();
  const atual = (lista, id) => {
    if (!mapas.has(lista)) mapas.set(lista, new Map(lista.map((x) => [x.id, x])));
    return mapas.get(lista).get(id);
  };
  const demoFood = D.stores.filter(D.isFoodStore);
  const demoShop = D.stores.filter((s) => !D.isFoodStore(s));
  const ficam = new Set([
    ...demoShop.slice(0, sobra(vit, 'loja', demoShop.length)).map((s) => s.id),
    ...demoFood.slice(0, sobra(vit, 'comida', demoFood.length)).map((s) => s.id),
  ]);
  const marca = (x) => (x.ilustrativa ? x : { ...x, ilustrativa: true });
  const stores = [
    ...D.stores.filter((s) => ficam.has(s.id)).map((s) => marca(atual(state.stores, s.id) || s)),
    ...state.stores.filter((s) => !DEMO_STORES.has(s.id)),
  ];
  // Produto de exemplo só fica se a loja de exemplo dele ficou (produtos da própria empresa ficam sempre).
  const products = [
    // Nome, preço, fotos e ficha vêm sempre do arquivo (o aparelho pode ter guardado uma versão antiga).
    ...D.products.filter((p) => ficam.has(p.storeId)).map((p) => {
      const a = atual(state.products, p.id);
      return marca(a ? { ...a, name: p.name, price: p.price, photos: p.photos, description: p.description, specs: p.specs } : p);
    }),
    ...state.products.filter((p) => !DEMO_PRODUCTS.has(p.id)),
  ];
  const nProv = sobra(vit, 'servicos', D.providers.length);
  const providers = [
    ...D.providers.slice(0, nProv).map((p) => marca(atual(state.providers, p.id) || p)),
    ...state.providers.filter((p) => !DEMO_PROVIDERS.has(p.id)),
  ];
  const ids = new Set(products.map((p) => p.id));
  return { ...state, stores, products, providers, cart: state.cart.filter((c) => ids.has(c.productId)) };
}

export const VITRINE_ACOES = new Set(['VITRINE_DEMO', 'SERVER_CATALOG', 'SERVER_PROVIDERS', 'RESTORE_SESSION', 'LOGIN', 'HYDRATE']);

export async function carregarVitrine(dispatch) {
  if (!serverOn()) return;
  const v = await api('GET', '/vitrine/demonstracao');
  if (v && typeof v.ligada === 'boolean') dispatch({ type: 'VITRINE_DEMO', vitrine: { ligada: v.ligada, reais: v.reais || {} } });
}
