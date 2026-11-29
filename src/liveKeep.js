// Minha live na janelinha (só no computador): a aba onde a live foi aberta continua montada, escondida,
// enquanto a pessoa navega por outras abas. Assim a transmissão não para ao trocar de tela.
const subs = new Set();
let on = false;
export const setLiveKeep = (v) => {
  if (on === !!v) return;
  on = !!v;
  subs.forEach((fn) => fn(on));
};
export const onLiveKeep = (fn) => (subs.add(fn), () => subs.delete(fn));

// Minha live OCULTA: a tela da live fechou com "Ocultar", mas a câmera/tela continua transmitindo
// por trás. A faixa vermelha "Você está ao vivo" leva de volta (Voltar) ou encerra.
let oculta = false;
export const setLiveOculta = (v) => {
  oculta = !!v;
};
export const liveOcultaAgora = () => oculta;
