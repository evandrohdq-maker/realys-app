// Viagens › Inspire-se: as fotos dos destinos e das aventuras (Wikipédia/Commons, com crédito).
import { makeViagens } from '../viagens.js';

export default function viagensRoutes(r, deps) {
  const v = deps.viagens || (deps.viagens = makeViagens({ cfg: deps.cfg }));
  // Aquece logo que o servidor liga: a primeira pessoa já recebe as fotos prontas.
  const aquecer = setTimeout(() => v.todas().catch(() => {}), 8000);
  if (aquecer && aquecer.unref) aquecer.unref();
  r.get('/viagens/fotos', () => v.todas());
}
