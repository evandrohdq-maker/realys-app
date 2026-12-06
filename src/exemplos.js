// Exemplos (perfis, posts, stories, anúncios, ONGs, vagas e lojas fictícias) só existem na versão de
// demonstração SEM servidor. O app de verdade (APK e site, ligados ao servidor) começa limpo: só
// aparece o que pessoas e empresas reais publicarem, e os espaços vazios mostram "Sua marca aqui".
import { serverOn } from './api';

export const EXEMPLOS = !serverOn();

// soExemplo(lista) → a lista na demonstração; vazia no app de verdade.
export const soExemplo = (x, vazio) => (EXEMPLOS ? x : vazio !== undefined ? vazio : Array.isArray(x) ? [] : {});
