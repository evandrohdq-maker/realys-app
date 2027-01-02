// As feras de cada classe são arquivos à parte (mod/m_gui*.bin): o jogo baixa só as que vão aparecer na tela.
import { carregaM, BINM9 } from './montarias9.js'; import { daFera9, temFera9 } from './feras.js'; import { GUIAS } from './guia9.js';
const vindo = {};
/** true quando a fera já pode aparecer; se não puder, começa a baixar */
export function pronta9(t) { const d = GUIAS[t]; if (!d) return false; if (temFera9(d.f)) return true; if (!vindo[t] || vindo[t] !== 1 && Date.now() - vindo[t] > 8000) { vindo[t] = 1; carregaM(d.f).then(() => daFera9(d.f, BINM9['m_' + d.f]), () => { vindo[t] = Date.now(); }); } return false; }
