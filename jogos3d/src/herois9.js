// HERÓIS NA CIDADE (Evandro, 31/12/2026, 03h00): guerreiros, magos e arqueiros de todas as raças entram pelo portão, conversam na praça contando vitórias e depois vão para a taverna ou saem pela estrada e somem. Mais tarde voltam.
import * as T from 'three';
const S = Math.sin, C = Math.cos, PI = Math.PI, H = (i) => { const s = S(i * 127.1 + 3.7) * 43758.5; return s - Math.floor(s); };
const ELENCO = [['guerreiro', 'orc', 0, 2], ['elfo', 'elfo', 1, 3], ['paladino', 'humano', 0, 1], ['mago', 'mestico', 1, 4], ['guerreiro', 'anao', 0, 5], ['ladrao', 'pequenino', 0, 6], ['necro', 'sombrio', 1, 7], ['druida', 'elfo', 0, 2]];
// cada conversa: falas alternadas entre os dois
const PAPO = [
  ['O Capitão Ossário gritou "formação". Eu gritei mais alto.', 'E ele?', 'Desmontou. Osso para todo lado.'],
  ['Fiquei de olho no teto a luta inteira. A Mãe das Teias adora cair em cima da gente.', 'E caiu?', 'Caiu. Eu já não estava embaixo.'],
  ['O Rei sem Coroa cobrou a minha dívida.', 'Pagou como?', 'Com três golpes no joelho dele.'],
  ['A Bruxa do Inverno congelou até a minha sopa.', 'Eu avisei: leve fogo.', 'Levei. A sopa era para depois.'],
  ['Trinta passos dentro da Forja e a minha bota derreteu.', 'E o Colosso?', 'Derrubei descalço.'],
  ['Quando a Rainha do Musgo solta os esporos, troque de lugar.', 'Eu prendi a respiração.', 'Também serve. Por uns dez segundos.'],
  ['O Cavaleiro do Trovão solta anéis pelo chão.', 'É só pular!', 'Diz isso para o meu joelho.'],
  ['O Oráculo disse que sabia para onde eu ia correr.', 'E você?', 'Fiquei parado. Ele não gostou.'],
  ['Hoje achei a chave no primeiro baú.', 'Mentira.', 'Está bem, foi no terceiro.'],
  ['O portão do chefe só abre com o grupo todo na frente.', 'Então cadê o ladrão?', 'Abrindo baú. Sempre abrindo baú.'],
  ['Vendi uma espada por quatrocentas de ouro!', 'Aquela enferrujada?', 'Eu disse que era antiga.'],
  ['Vai descer amanhã?', 'Depois de um banho e de um ensopado.', 'Nessa ordem, por favor.']];
export function vidaHerois({ K, ator, vai, vira, mostra, cena, PO, G, agora }) {
  if (!K.praca || !K.portoes.length || !K.heroi) return; const n = K.leve ? 4 : 8, lares = K.casas.filter((c) => !c[7]);
  // taverna: a casa mais perto da praça que não é loja; ganha uma placa de caneca
  const tv = [...lares].sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]))[0], gi = tv ? tv[8] ?? Math.atan2(-tv[0], -tv[1]) : 0, porta = (f, l = 0) => { const k = tv[3] / 2 + f; return [tv[0] + S(gi) * k + C(gi) * l, tv[1] + C(gi) * k - S(gi) * l]; };
  if (tv) { const m = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: .8, ...o }), g = new T.Group, p = (q, w, x, y, z) => { const o = new T.Mesh(q, w); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; }, mad = m(0x6a4428), fe = m(0x3a3a40, { metalness: .6 }); p(new T.CylinderGeometry(.035, .035, .95, 8).rotateX(PI / 2), fe, 0, 2.95, .42); p(new T.BoxGeometry(.07, .66, .74), mad, 0, 2.5, .5); for (const s of [-1, 1]) { p(new T.CylinderGeometry(.15, .13, .3, 16), m(0xd8a040, { emissive: 0x4a2a08 }), s * .045, 2.46, .46).scale.x = .35; p(new T.TorusGeometry(.09, .025, 7, 16).rotateY(PI / 2), m(0xd8a040), s * .05, 2.47, .66); p(new T.SphereGeometry(.15, 12, 8), m(0xfff4e0), s * .045, 2.62, .46).scale.set(.35, .45, 1); } const [x, z] = porta(.02, tv[2] * .3); g.position.set(x, K.alto(x, z), z); g.rotation.y = gi; K.g.add(g); }
  const fora = (i) => { const a = K.portoes[i % K.portoes.length]; return { a, em: [S(a) * (K.muro - 4), C(a) * (K.muro - 4)], sai: [S(a) * (K.muro + 9), C(a) * (K.muro + 9)] }; }, falas = [];
  // cada dupla tem um canto da praça
  for (let d9 = 0; d9 < n / 2; d9++) { const du = ELENCO.slice(d9 * 2, d9 * 2 + 2).map(([cl, ra, sx, pa], i) => ator(['@heroi', { classe: cl, raca: ra, cor: { sexo: sx, pele: 1 + (d9 + i) % 4, cabelo: (d9 + i * 2) % 4, pano: pa, metal: (d9 + i) % 4, olho: i, corte: (d9 + i) % 3, alt: 1 } }], 0, 0, 0, { i, vd: K.leve ? 34 : 50 })), w0 = .9 + d9 * 1.57, r0 = 12.2;
    let et = 0, vez = d9 * 7, esp = d9 * 9, t0 = 0, pp = null, por = null; const ponto = (i) => { const w = w0 + (i ? .075 : -.075); return [S(w) * r0, C(w) * r0]; }, some = () => { for (const a of du) { if (a.m) a.m.raiz.visible = a.m.panos.visible = false; a.q9 = null; } };
    falas.push(...du); cena(0, 0, du, (d, P) => {
      if (et === 0) { some(); if ((esp -= d) > 0) return; vez++; por = tv && H(vez * 3 + d9) < .4 ? null : fora(Math.floor(H(vez * 5 + d9) * 9)); du.forEach((a, i) => { const [x, z] = por ? por.sai : porta(1); a.x = x + i * .9; a.z = z + i * .4; a.k9 = por ? 0 : 1; a.at9 = i * 1.1; a.fim9 = 0; }); et = 1; }
      if (et === 1) { let ok = 0; for (const a of du) { if ((a.at9 -= d) > 0) { if (a.m) a.m.raiz.visible = a.m.panos.visible = false; continue; } const [x, z] = a.k9 === 0 ? por.em : ponto(a.i); if (vai(a, x, z, d, 1.75)) { if (a.k9 === 0) a.k9 = 1; else ok++; } mostra(a, d, P, null, 8); } if (ok === 2) { et = 2; t0 = 0; pp = PAPO[Math.floor(H(vez * 11 + d9 * 3) * PAPO.length)]; for (const a of du) a.f9 = -1; } return; }
      if (et === 2) { t0 += d; const b = Math.floor(t0 / 4.6), k = t0 % 4.6, fala = b < pp.length ? b % 2 : -1; for (const a of du) { const o = du[1 - a.i]; a.and = 0; vira(a, Math.atan2(o.x - a.x, o.z - a.z), d, 5); if (fala === a.i && a.f9 !== b) { a.f9 = b; a.q9 = { txt: pp[b], t: agora() + 4.3 }; } const g = b * 3 + a.i + vez; let po = null; if (fala === a.i) po = k < 3.6 ? [PO.aponta, G.ergue[0], G.magia[1], PO.maos][Math.floor(H(g) * 4) * (Math.floor(k / 1.8) % 2 ? 1 : 0) || Math.floor(H(g + 5) * 4)] : null; else if (b >= pp.length) po = t0 / 4.6 - pp.length < .6 ? PO.reverencia : null; mostra(a, d, P, po, 5); } if (t0 > pp.length * 4.6 + 3.5) { et = 3; por = tv && H(vez * 13 + d9) < .5 ? null : fora(Math.floor(H(vez * 17 + d9) * 9)); du.forEach((a, i) => { a.k9 = 0; a.at9 = i * .9; }); } return; }
      let foi = 0; for (const a of du) { if (a.fim9) { foi++; if (a.m) a.m.raiz.visible = a.m.panos.visible = false; continue; } if ((a.at9 -= d) > 0) { a.and = 0; mostra(a, d, P, null, 6); continue; } const [x, z] = por ? a.k9 ? por.sai : por.em : porta(a.k9 ? .7 : 1.8); if (vai(a, x, z, d, 1.75)) { if (a.k9) a.fim9 = 1; a.k9 = 1; } mostra(a, d, P, null, 8); } if (foi === 2) { et = 0; esp = 12 + H(vez + d9) * 25; } }); }
  K.falas9 = () => { const g = agora(); return falas.filter((a) => a.q9 && a.q9.t > g && a.m && a.m.raiz.visible); };
}
