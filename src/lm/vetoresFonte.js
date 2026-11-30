// De onde vêm os vetores de sentido da Lotus. No celular (APK): de dentro do app (vectors.js),
// funcionam sem internet. No site: vetoresFonte.web.js (arquivo separado, para o site abrir rápido).
import * as V from './vectors';

export const DIM = V.DIM;
export const vetores = () => V;
export const carregarVetores = () => Promise.resolve(V);
