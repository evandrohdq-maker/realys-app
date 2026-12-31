// Mecânica dos chefes (31/12/2026, pedidos do Evandro): soco girando o braço, giro de corpo inteiro, puxão com corrente, rabada dos dragões, terremoto (pule!) e o eclipse do Hati (corra para perto dele).
// Todo golpe acerta quem está COLADO na frente. Cor 1 e 2 em avisaChao = pancada do corpo (sem bola caindo, sem magia); a 2 também empurra.
import * as T from 'three';
export const CORPO9 = 1, JOGA9 = 2, S = Math.sin, C = Math.cos;
/** golpes novos → o mais parecido nos corpos antigos que não têm pose própria */
export const VELHO9 = { soco: 'forte', soco2: 'forte', giroc: 'gira', puxa: 'ataca', uivo: 'ri', terremoto: 'forte', investe: 'corre', rabada: 'forte' };
export const GIGANTE = /^(hrungir|hati|dovre|skade|gorzag|golem|golemmagma|troll|trollgelo|trollrei|ciclope|minotauro|gigante|reigigante|yeti|demonegro|zumbigordo|orcg|orcfera|epedra|eterra)$/, DRAGAO = /^dragao|^jade$/;
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
/** quanto o corpo inteiro gira agora, somado à direção para onde ele olha */
export function giro9(e) { if (e.est !== 'mira' || e.morto) return 0; const p = e.t / Math.max(.1, e.dm || 1), q = e.q || .55;
  if (e.an9 === 'rabada') return -.55 * sm(0, q - .16, p) * (1 - sm(q - .16, q - .1, p)) + 6.283 * sm(q - .16, q + .3, p);
  if (e.an9 === 'giroc') return -.6 * sm(0, .2, p) * (1 - sm(.2, .26, p)) + 12.566 * sm(.2, .88, p); return 0; }
// ── poses dos corpos de duas pernas ── ângulo do braço: 0 = caído, -1,57 = para a frente, -3,14 = para cima
const ex = new T.Euler, qa = new T.Quaternion, H = 1.25;
const BR = { // [braço, cotovelo, o quanto abre para o lado]
  soco(p) { const a = 1.1 * sm(0, .1, p) - 15.2 * sm(.06, .55, p); return { R: [a, p < .5 ? .25 : 0, .1], L: [-.7 + .9 * sm(.45, .58, p), 1.5, .25], t: [.22 * sm(.45, .57, p) - .1, (p < .5 ? .55 * sm(0, .4, p) : .55 - 1.35 * sm(.5, .57, p))] }; },
  soco2(p) { const r = sm(.24, .34, p) * (1 - sm(.44, .54, p)), l = sm(.6, .69, p), v = 1 - sm(.88, 1, p); return { R: [-.3 - 1.35 * r, 1.7 * (1 - r), .22], L: [-.3 - 1.45 * l, 1.7 * (1 - l), .22], t: [.15, .5 * (1 - sm(.2, .34, p)) - .75 * r + .95 * l * v] }; },
  giroc(p) { const o = sm(0, .2, p) * (1 - sm(.9, 1, p)); return { R: [0, .1, H * o], L: [0, .1, H * o], t: [.12, 0] }; },
  puxa(p) { const v = sm(.12, .4, p), t = sm(.5, .68, p); return { R: [.5 - 2.1 * v + 1.75 * t, .2 + 1.7 * t, .1], L: [-.3, 1.2, .3], t: [.18 * v - .3 * t, .4 - 1 * v + 1.3 * t] }; },
  investe(p) { const v = sm(0, .16, p); return { R: [-.9 * v, 1.5 * v, .15], L: [-1.3 * v, 1.9 * v, .2], t: [.55 * v, -.5 * v] }; },
  uivo(p) { const o = sm(0, .28, p) * (1 - sm(.85, 1, p)); return { R: [.45 * o, .5, .15 + .75 * o], L: [.45 * o, .5, .15 + .75 * o], t: [-.42 * o, 0], c: -.75 * o }; },
  terremoto(p) { const v = sm(0, .36, p), d = sm(.42, .52, p); return { R: [-3 * v + 2.3 * d, .3, .12], L: [-3 * v + 2.3 * d, .3, .12], t: [-.3 * v + .85 * d, 0] }; } };
export const temPose9 = (e) => Object.hasOwn(BR, e);
/** por cima da animação do corpo: osso = os ossos do jogo, e = golpe, p = de 0 a 1 */
export function pose9(osso, e, p) { const f = BR[e]; if (!f) return; const o = f(p), k = Math.min(1, p / .08) * (1 - sm(.88, 1, p)), poe = (n, x, y, z) => { const b = osso[n]; if (b) b.quaternion.slerp(qa.setFromEuler(ex.set(x, y, z)), k); }, soma = (n, x, y) => { const b = osso[n]; if (b) b.quaternion.multiply(qa.setFromEuler(ex.set(x * k, y * k, 0))); };
  for (const [l, s] of [['L', -1], ['R', 1]]) { const [a, c, ab] = o[l]; poe(l + '_UpperArm', a * SX, 0, s * SZ * (H + .2 - ab)); poe(l + '_LowerArm', 0, s * SY * c, 0); poe(l + '_Hand', 0, 0, 0); }
  soma('C_Spine', o.t[0] * .5 * TX, -o.t[1] * .5); soma('C_Chest', o.t[0] * .5 * TX, -o.t[1] * .5); if (o.c) soma('C_Head', o.c * TX, 0); }
export let SX = -1, SZ = -1, SY = 1, TX = -1; export const sinais9 = (a, b, c, d) => { SX = a; SZ = b; SY = c; TX = d; };
// ── golpes ── f = ferramentas do jogo (F9 e mais soca, some, agarra, eclipse, livre)
const gira = (e, A) => { e.rot = Math.atan2(A.x - e.x, A.z - e.z); };
const frente = (f, e, n, k, q = 1, jeito = CORPO9) => { const d = e.raio + .7; f.avisaChao(e, e.x + S(e.rot) * d, e.z + C(e.rot) * d, (e.raio + 1.7) * q, .03, n * k, e.nome, jeito); f.som.bate(); };
export const alcRabo = (e) => (e.chefe ? 2.2 : 1.6) + 2.7 * (e.esc || 1);
export function rabada(f, e, n) { e.rbT = f.tG() + 5 + f.R() * 2.5; f.som.voa(); f.mira(e, 'rabada', 1.3, .55, () => { f.avisaChao(e, e.x, e.z, alcRabo(e), .03, n * 1.15, e.nome, JOGA9); f.som.gancho(); f.som.bate(); }); e.cd = Math.max(e.cd || 0, .7); }
const G = {
  soco(f, e, n, A, r) { gira(e, A); f.som.voa(); f.mira(e, 'soco', 1.25 * r, .55, () => { frente(f, e, n, 1.35, 1, JOGA9); f.J.trem = Math.max(f.J.trem, .4); }, .9); },
  soco2(f, e, n, A, r) { gira(e, A); const d = 1.45 * r; f.mira(e, 'soco2', d, .33, () => { frente(f, e, n, .7); f.dep(e, d * 350, () => { frente(f, e, n, .95, 1.05, JOGA9); }); }, 1.1); },
  giroc(f, e, n, A, r) { gira(e, A); const d = 1.9 * r; f.som.voa(); f.mira(e, 'giroc', d, .8, () => {}, 1.5); for (const k of [.38, .56, .74]) f.dep(e, d * k * 1000, () => { f.avisaChao(e, e.x, e.z, e.raio + 2.2, .03, n * .62, e.nome, k > .7 ? JOGA9 : CORPO9); f.som.voa(); }); },
  esmaga(f, e, n, A, r) { gira(e, A); f.mira(e, 'terremoto', 1.15 * r, .5, () => { frente(f, e, n, 1.4, 1.15); f.som.quebra(); f.J.trem = Math.max(f.J.trem, .55); }); } };
/** devolve true quando o chefe usou um golpe daqui */
export function golpeChefe(f, e, n, A, bravo) { const t = f.tG(), dj = Math.hypot(A.x - e.x, A.z - e.z), r = bravo ? .8 : 1, perto = dj < e.raio + 2.9, m = e.mec9 || (e.mec9 = { i: Math.floor(f.R() * 4), pu: t + 3, ec: t + 9, te: t + 6, ca: t + 5 });
  if (DRAGAO.test(e.mod)) { if ((e.rbT || 0) > t) return false; const lado = f.alvos(e).some((a) => { const d = Math.hypot(a.x - e.x, a.z - e.z), w = Math.abs(Math.atan2(S(Math.atan2(a.x - e.x, a.z - e.z) - e.rot), C(Math.atan2(a.x - e.x, a.z - e.z) - e.rot))); return d < alcRabo(e) - .3 && w > 1.2; }); if (lado || dj < alcRabo(e) - .4 && f.R() < .6) { rabada(f, e, n); return true; } return false; }
  if (!GIGANTE.test(e.mod)) return false; const hati = e.mod === 'hati', pedra = e.mod === 'hrungir', dov = e.mod === 'dovre', ska = e.mod === 'skade', gor = e.mod === 'gorzag';
  // Dovregubben: a festa puxa todo mundo para a mesa e a mesa explode. É o contrário do eclipse: aqui se corre para LONGE
  if (dov && m.ec < t) { m.ec = t + (bravo ? 15 : 22); f.fala(e, 'Sentem-se à mesa!'); f.mira(e, 'uivo', 3.3, .9, null); f.festa(e, e.raio + 4.4, 3.1, n * 1.6); e.cd = .5; return true; }
  // Mãe Skadegard: o frio pega quem fica parado
  if (ska && m.ec < t) { m.ec = t + (bravo ? 13 : 19); f.fala(e, 'Durma, netinho...'); f.mira(e, 'uivo', 2.9, .9, null); f.frio(e, 2.7, n * 1.1); e.cd = .4; return true; }
  if (ska && m.te < t) { m.te = t + 34; f.fala(e, 'Meus netos!'); f.mira(e, 'terremoto', 1.2, .5, () => { f.som.quebra(); f.chama(e, ['troll', 'troll'], bravo ? 3 : 2); }); return true; }
  // Gorzag: investida que atravessa a arena; se bater na parede fica tonto, e é a hora de bater nele
  if (gor && m.ca < t && dj > 3.2) { m.ca = t + (bravo ? 7 : 10); gira(e, A); f.fala(e, 'Saiam da frente!'); const x0 = e.x, z0 = e.z, a = e.rot, L = Math.min(13, dj + 4); f.mira(e, 'investe', 1.75, .98, null); f.dep(e, 520, () => { f.som.voa(); let ja = false; const n9 = 16; for (let i = 1; i <= n9; i++) f.dep(e, i * 42, () => { if (ja) return; const x = x0 + S(a) * L * i / n9, z = z0 + C(a) * L * i / n9; e.x = x; e.z = z; f.limita(e); if (i % 3 === 0) f.avisaChao(e, e.x + S(a) * .8, e.z + C(a) * .8, e.raio + 1.3, .02, n * .9, e.nome, JOGA9); if (Math.hypot(e.x - x, e.z - z) > .8) { ja = true; e.x = x0 + S(a) * L * Math.max(0, i - 1.4) / n9; e.z = z0 + C(a) * L * Math.max(0, i - 1.4) / n9; f.limita(e); f.fala(e, 'Tonto!'); f.som.quebra(); f.J.trem = Math.max(f.J.trem, .7); e.cd = 3; e.azT = Math.max(e.azT || 0, f.tG() + 3); } }); }); e.cd = .7; return true; }
  // eclipse: a lua sobe e só quem chega perto dele escapa. Acaba com a luta de longe o tempo todo
  if (hati && m.ec < t) { m.ec = t + (bravo ? 17 : 25); f.fala(e, 'Eclipse!'); f.mira(e, 'uivo', 3, .9, null); f.eclipse(e, e.raio + 4.2, 2.8, n * 1.5); e.cd = .4; return true; }
  // terremoto: três pancadas; só quem está no alto, pulando, escapa
  if ((pedra || bravo && /golem|troll|gigante|epedra/.test(e.mod)) && m.te < t && dj < 9) { m.te = t + (pedra ? 15 : 22); f.fala(e, 'Terremoto!'); f.dica('Pule na hora da pancada!'); const v = pedra ? 3 : 2, um = (i) => f.mira(e, 'terremoto', .95, .5, () => { f.avisaChao(e, e.x, e.z, 9.5, .03, n * .7, e.nome, CORPO9); f.som.quebra(); f.J.trem = Math.max(f.J.trem, .8); if (i + 1 < v) f.dep(e, 490, () => um(i + 1)); }); um(0); e.cd = .5; return true; }
  // puxão: a corrente busca quem luta de longe. Rolar na hora escapa
  if (dj > e.raio + 3 && dj < 13 && m.pu < t && !ska && (hati || pedra || dov || gor || f.R() < .6)) { m.pu = t + (hati || gor ? 8 : pedra || dov ? 10 : 14) * r; gira(e, A); f.fala(e, hati ? 'A lua te puxa!' : dov ? 'Volte para a festa!' : gor ? 'Grilhões!' : 'Vem cá!'); f.mira(e, 'puxa', 1.35, .5, () => f.agarra(e, A, n * .35)); e.cd = .12; m.i = 0; return true; }
  // caçada: some no luar e aparece nas costas
  if (hati && m.ca < t && dj > 2.5) { m.ca = t + (bravo ? 7 : 11); f.fala(e, 'Caçada!'); f.some(e, A, 420); f.mira(e, 'soco2', 1.75, .5, () => { frente(f, e, n, .8); f.dep(e, 420, () => frente(f, e, n, 1, 1.05, JOGA9)); }); e.cd = .5; return true; }
  if (!perto || (e.azT || 0) < t && f.R() < .4 || f.R() < .12) return false;
  const l = hati || gor ? ['soco2', 'giroc', 'soco2', 'soco'] : ska ? ['soco2', 'esmaga', 'giroc'] : ['soco', 'esmaga', 'giroc', 'soco2']; G[l[m.i++ % l.length]](f, e, n, A, r); return true; }
// ── desenhos ──
/** corrente esticada do chefe até o alvo, que volta com ele */
let ELO; export function corrente9(cor) { ELO ||= new T.TorusGeometry(.11, .032, 6, 10).scale(1, 1.5, 1).rotateX(1.571); const m = new T.InstancedMesh(ELO, new T.MeshStandardMaterial({ color: 0x8a94a8, metalness: .8, roughness: .35, emissive: cor, emissiveIntensity: .9 }), 60), o = new T.Object3D, v = new T.Vector3; m.frustumCulled = false; m.userData.liga = (a, b) => { const d = a.distanceTo(b), q = Math.min(60, Math.ceil(d / .26)); m.count = q; for (let i = 0; i < q; i++) { const k = (i + .5) / q; o.position.lerpVectors(a, b, k); o.position.y -= S(k * 3.14) * d * .04; v.copy(b); o.lookAt(v); o.rotateZ(i % 2 * 1.571); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; }; return m; }
/** círculo no chão: r = tamanho, cor, e o anel que fecha (dentro = perigo) ou só marca */
export function roda9(r, cor) { const g = new T.Group, ad = (k, a) => new T.MeshBasicMaterial({ color: new T.Color(cor).multiplyScalar(k), transparent: true, opacity: a, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }), anel = new T.Mesh(new T.RingGeometry(r - .16, r, 72).rotateX(-1.571), ad(2.2, .9)), piso = new T.Mesh(new T.CircleGeometry(r, 60).rotateX(-1.571), ad(.7, .3)), vem = [0, 1, 2].map(() => new T.Mesh(new T.RingGeometry(.96, 1, 64).rotateX(-1.571), ad(1.8, .8))); anel.position.y = .14; piso.position.y = .12; g.add(anel, piso, ...vem); g.userData.k = (k, raio) => { vem.forEach((o, i) => { const u = (k * 3 + i / 3) % 1; o.scale.setScalar(raio * (1 - u) + .3); o.position.y = .16; o.material.opacity = .7 * S(u * 3.14); }); piso.material.opacity = .16 + .3 * k; }; g.userData.solta = () => g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); return g; }
/** lua que sobe e é tapada, com o círculo seguro no chão */
export function lua9(r) { const g = new T.Group, ad = (c, k, a) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), transparent: true, opacity: a, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }), lua = new T.Mesh(new T.SphereGeometry(1.5, 28, 20), new T.MeshBasicMaterial({ color: 0xdcecff, fog: false })), noite = new T.Mesh(new T.SphereGeometry(1.56, 28, 20), new T.MeshBasicMaterial({ color: 0x05060e, fog: false })), halo = new T.Mesh(new T.RingGeometry(1.5, 2.9, 48), ad(0x7fb8ff, 1.6, .5)), anel = new T.Mesh(new T.RingGeometry(r - .16, r, 72).rotateX(-1.571), ad(0x8fd0ff, 2.4, .9)), piso = new T.Mesh(new T.CircleGeometry(r, 60).rotateX(-1.571), ad(0x4a90ff, .7, .28)); anel.position.y = .14; piso.position.y = .12; g.add(lua, noite, halo, anel, piso);
  g.userData.k = (k, cam, alto) => { const y = alto * .55 + (alto * .45 + 1.45) * sm(0, .35, k); lua.position.y = halo.position.y = y; halo.quaternion.copy(cam.quaternion); const s = .12 + .48 * sm(0, .3, k); lua.scale.setScalar(s); noite.scale.setScalar(s); halo.scale.setScalar(s * (1 + S(k * 40) * .03)); noite.position.set(0, y, 0); const d = 2.1 * (1 - sm(.15, .92, k)); noite.position.add(new T.Vector3(d, .12 * d, 0).applyQuaternion(cam.quaternion)).add(new T.Vector3(0, 0, .05).applyQuaternion(cam.quaternion)); halo.material.opacity = .1 + .5 * sm(.86, 1, k); piso.material.opacity = .2 + .14 * S(k * 30); }; g.userData.solta = () => g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); return g; }
