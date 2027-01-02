// Herói: corpo com ossos + armadura de placas feita em cima do corpo + capa, saiote e cabelo com física.
import { vidaHeroi } from './movimento9.js'; import * as T from 'three';
import MOVS from './movs.json'; import GOLPES from './movs3.json'; // golpes capturados de gente de verdade (Universal Animation Library, CC0)
export const ABRE9 = [-.1, -.08];
const V = T.Vector3, Q = T.Quaternion;

export const ESTILOS = [
  { id: 'leao', nome: 'Guardião do Leão', aco: 0xf2c14e, aco2: 0xb7791f, base: 0x3a1418, pano: ['#c8202f', '#5d0a16'], borda: '#ffd36b', cabelo: 0xfff1d2, cabelo2: 0xe0a94a, brilho: 0xffb52e, olho: 0xffc04a },
  { id: 'trovao', nome: 'Lâmina do Trovão', aco: 0xcfdcf2, aco2: 0xd9a441, base: 0x14213f, pano: ['#2454d6', '#0b1748'], borda: '#cfe6ff', cabelo: 0x3a4a78, cabelo2: 0x6fc3ff, brilho: 0x37c8ff, olho: 0x59d6ff },
  { id: 'sombra', nome: 'Sombra da Noite', aco: 0x54486e, aco2: 0xc58cff, base: 0x17111f, pano: ['#6a21b8', '#1b0735'], borda: '#e3b5ff', cabelo: 0xd9d4ea, cabelo2: 0xb06cff, brilho: 0xb44cff, olho: 0xd08bff },
  { id: 'jade', nome: 'Dragão de Jade', aco: 0xe6efe9, aco2: 0xd8b04c, base: 0x0f2c28, pano: ['#0fa37f', '#053b35'], borda: '#ffe39a', cabelo: 0x15181c, cabelo2: 0x2f6f62, brilho: 0x2dffb3, olho: 0x5dffc4 },
];

export function telaPano(e) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, e.pano[0]); g.addColorStop(1, e.pano[1]); x.fillStyle = g; x.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 900; i++) { x.fillStyle = Math.random() < .5 ? '#ffffff08' : '#00000012'; x.fillRect(Math.random() * 256, 0, 1, 512); }
  x.strokeStyle = e.borda; x.lineWidth = 9; x.strokeRect(5, -12, 246, 519); x.lineWidth = 2.5; x.strokeRect(17, -12, 222, 507);
  x.lineWidth = 3; for (let i = 0; i < 9; i++) { const px = 28 + i * 25; x.beginPath(); x.arc(px, 484, 10, Math.PI, 0); x.stroke(); }
  x.save(); x.translate(128, 330); x.fillStyle = e.borda; x.globalAlpha = .92; // sol com juba
  const forma = (l) => { x.beginPath(); l.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); };
  if (e.simbolo === 1) { x.beginPath(); x.arc(0, 0, 66, .6, 5.68); x.arc(30, 0, 48, 5.2, 1.08, true); x.closePath(); x.fill(); } else if (e.simbolo === 2) forma(Array.from({ length: 10 }, (_, i) => { const q = i % 2 ? 30 : 74, a = i * Math.PI / 5 - Math.PI / 2; return [Math.cos(a) * q, Math.sin(a) * q]; })); else if (e.simbolo === 3) forma([[16, -80], [-42, 10], [-6, 10], [-18, 80], [44, -18], [6, -18]]); else if (e.simbolo === 4) { forma([[-62, 42], [-70, -34], [-32, 2], [0, -60], [32, 2], [70, -34], [62, 42]]); x.fillRect(-62, 52, 124, 14); } else if (e.simbolo === 5) { x.beginPath(); x.moveTo(0, -82); x.bezierCurveTo(14, -30, 60, -14, 48, 34); x.bezierCurveTo(40, 72, -40, 72, -48, 34); x.bezierCurveTo(-56, -4, -20, -10, -20, -44); x.bezierCurveTo(-4, -30, 2, -50, 0, -82); x.fill(); }
  if (e.simbolo) x.restore(); else { for (let i = 0; i < 16; i++) { x.rotate(Math.PI / 8); x.beginPath(); x.moveTo(-9, -36); x.quadraticCurveTo(6, -54, 0, -(i % 2 ? 62 : 74)); x.quadraticCurveTo(12, -50, 9, -36); x.fill(); }
  x.beginPath(); x.arc(0, 0, 31, 0, 7); x.lineWidth = 6; x.strokeStyle = e.borda; x.stroke(); x.beginPath(); x.moveTo(0, -18); x.lineTo(13, 0); x.lineTo(0, 18); x.lineTo(-13, 0); x.fill(); x.restore(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}

// Pega um pedaço da roupa/corpo, afasta da pele e vira placa de metal (acompanha os ossos).
export function placa(mesh, escolhe, fora, mat, borda) {
  const g = mesh.geometry, idx = g.index.array, pos = g.attributes.position, nor = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, bones = mesh.skeleton.bones;
  const n = pos.count, dom = new Array(n), p = new V, vp = [];
  for (let i = 0; i < n; i++) { let m = -1, b = 0; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > m) { m = w; b = si.getComponent(i, k); } } dom[i] = bones[b].name; { let mb = 0, mw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > mw) { mw = w; mb = si.getComponent(i, k); } } p.fromBufferAttribute(pos, i).applyMatrix4(mesh.skeleton.boneInverses[mb]).applyMatrix4(bones[mb].matrixWorld); } vp.push(p.clone()); }
  const fica = []; for (let i = 0; i < idx.length; i += 3) { const a = idx[i], b = idx[i + 1], c = idx[i + 2]; if (escolhe(dom[a], vp[a]) && escolhe(dom[b], vp[b]) && escolhe(dom[c], vp[c])) fica.push(a, b, c); }
  if (!fica.length) return null;
  // solda por posição para o metal ficar liso
  const mapa = new Map, novo = [], ix = [], N = []; const nn = new V;
  for (const v of fica) { const k = vp[v].toArray().map((q) => Math.round(q * 900)).join(); let j = mapa.get(k); if (j === undefined) { j = novo.length; mapa.set(k, j); novo.push(v); N.push(new V); } nn.fromBufferAttribute(nor, v); N[j].add(nn); ix.push(j); }
  const P = new Float32Array(novo.length * 3), NN = new Float32Array(novo.length * 3), SI = new Uint16Array(novo.length * 4), SW = new Float32Array(novo.length * 4), UV = new Float32Array(novo.length * 2), RP = new Float32Array(novo.length * 3);
  novo.forEach((v, j) => { N[j].normalize(); const q = vp[v].clone().addScaledVector(N[j], typeof fora === 'function' ? fora(vp[v]) : fora); q.toArray(P, j * 3); N[j].toArray(NN, j * 3); vp[v].toArray(RP, j * 3); UV[j * 2] = Math.atan2(q.x, q.z); UV[j * 2 + 1] = q.y * 3; for (let k = 0; k < 4; k++) { SI[j * 4 + k] = si.getComponent(v, k); SW[j * 4 + k] = sw.getComponent(v, k); } });
  const G = new T.BufferGeometry; G.setAttribute('position', new T.BufferAttribute(P, 3)); G.setAttribute('normal', new T.BufferAttribute(NN, 3)); G.setAttribute('uv', new T.BufferAttribute(UV, 2)); G.setAttribute('skinIndex', new T.BufferAttribute(SI, 4)); G.setAttribute('skinWeight', new T.BufferAttribute(SW, 4)); G.setAttribute('rp', new T.BufferAttribute(RP, 3)); G.setIndex(ix); G.computeVertexNormals();
  const s = new T.SkinnedMesh(G, mat); s.castShadow = true; s.frustumCulled = false; s.bind(mesh.skeleton.userData_rep || (mesh.skeleton.userData_rep = new T.Skeleton(bones)), new T.Matrix4); return s;
}

export const repouso = 0;
// tira do corpo o que a roupa já cobre (menos coisa para desenhar)
export function recorta(mesh, some) { const g = mesh.geometry, ix = g.index.array, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, pos = g.attributes.position, b = mesh.skeleton.bones, inv = mesh.skeleton.boneInverses, c = [], p = new V; for (let i = 0; i < pos.count; i++) { let m = -1, d = 0; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > m) { m = w; d = si.getComponent(i, k); } } p.fromBufferAttribute(pos, i).applyMatrix4(inv[d]).applyMatrix4(b[d].matrixWorld); c.push(some(b[d].name, p)); } const n = []; for (let i = 0; i < ix.length; i += 3) if (!(c[ix[i]] && c[ix[i + 1]] && c[ix[i + 2]])) n.push(ix[i], ix[i + 1], ix[i + 2]); g.setIndex(n); }
// ex = peças de outro tipo de personagem (ver corredor.js); sem ex, sai o herói de armadura
export const criarHeroi = (gltf, estilo) => criarBase(gltf, estilo, null);
export function criarBase(gltf, estilo, ex) {
  const e = estilo, raiz = new T.Group, corpo = gltf.scene; raiz.add(corpo); corpo.updateMatrixWorld(true);
  const osso = {}; corpo.traverse((o) => { if (/^J_Bip_/.test(o.name)) osso[o.name.slice(6)] = o; });
  const met = (cor, r = .26, m = 1) => new T.MeshStandardMaterial({ color: cor, metalness: m, roughness: r, envMapIntensity: 1.25, side: T.DoubleSide });
  const M = ex ? {} : { aco: met(e.aco, .24), ouro: met(e.aco2, .2), couro: new T.MeshStandardMaterial({ color: e.base, roughness: .62, metalness: .15 }), luz: new T.MeshStandardMaterial({ color: 0, emissive: e.brilho, emissiveIntensity: 3.2 }), lamina: met(0xeaf4ff, .12) };
  const malha = {}; const novos = [];
  corpo.traverse((o) => { if (o.isSkinnedMesh) { o.frustumCulled = false; o.castShadow = true; const m = o.material, n = m.name; malha[n.replace(/^.*?_00_|_00_.*$/g, '')] = o; malha[n] = o;
    const std = new T.MeshStandardMaterial({ map: m.map, normalMap: m.normalMap || null, transparent: m.transparent, alphaTest: m.alphaTest || (/HAIR|CLOTH|SKIN/.test(n) ? .4 : 0), side: T.DoubleSide, roughness: .72, metalness: 0, envMapIntensity: .55, name: n });
    if (/SKIN|EYE|FACE/.test(n)) { std.emissive.set(0xffffff); std.emissiveMap = m.map; std.emissiveIntensity = .16; if (/EYE|FACE/.test(n)) { std.depthWrite = !m.transparent; o.castShadow = false; } }
    if (/EyeIris/.test(n)) { std.color.set(e.olho); std.emissive.set(e.olho); std.emissiveIntensity = .8; }
    if (e.pele && /SKIN|FACE/.test(n) && !/Brow|Eye/i.test(n)) { std.color.set(e.pele); std.emissive.set(e.pele); }
    if (/HAIR/.test(n)) { std.color.set(e.cabelo); std.roughness = .42; std.envMapIntensity = .8; std.transparent = false; std.alphaTest = .35; }
    if (!ex && /Tops|Bottoms/.test(n)) { std.map = null; std.color.set(e.base); std.metalness = .25; std.roughness = .55; }
    if (!ex && /Shoes/.test(n)) { std.map = null; std.color.set(e.aco2); std.metalness = 1; std.roughness = .3; }
    if (/FaceBrow|Eyelash|Eyeline/.test(n)) std.color.set(0x6b4a3a);
    o.material = std; } });
  const acha = (r) => { let x; corpo.traverse((o) => { if (o.isSkinnedMesh && r.test(o.material.name)) x = o; }); return x; };
  const pele = acha(/Body_00_SKIN/), blusa = acha(/Tops/), calca = acha(/Bottoms/);
  const pos = {}; for (const k in osso) pos[k] = osso[k].getWorldPosition(new V);
  const poe = (m) => { if (m) { corpo.add(m); novos.push(m); } return m; };
  const prende = (b, m, x, y, z) => { const o = osso[b]; m.position.set(x, y, z).sub(pos[b]); m.castShadow = true; o.add(m); return m; };
  if (ex) ex.prepara({ acha, poe, prende, pos, osso, corpo });
  const br = (d) => /_(UpperArm|LowerArm)$/.test(d);
  const peitoY = pos.C_UpperChest.y, cinY = pos.C_Spine.y;
  if (!ex) {
  poe(placa(pele, (d) => br(d) || /Hand|Index|Middle|Ring|Little|Thumb/.test(d), .004, M.couro));
    poe(placa(blusa, (d, p) => p.y > cinY + .035 && p.y < peitoY + .16 && Math.abs(p.x) < .175 && !br(d), (p) => .014 + .012 * Math.max(0, 1 - Math.abs(p.y - peitoY - .02) / .16), M.aco));
  poe(placa(blusa, (d, p) => p.y > cinY - .02 && p.y < cinY + .045 && !br(d), .02, M.ouro));
  for (const s of ['L', 'R']) {
    const a = pos[s + '_LowerArm'], h = pos[s + '_Hand'], c = Math.abs(h.x - a.x);
    poe(placa(pele, (d, p) => { const t = Math.abs(p.x - a.x) / c; return d === `J_Bip_${s}_LowerArm` && t > .1 && t < .9; }, (p) => .016 + .014 * (1 - Math.abs(p.x - a.x) / c), M.aco));
    const k = pos[s + '_LowerLeg'], f = pos[s + '_Foot'], ll = k.y - f.y;
    poe(placa(calca, (d, p) => { const t = (k.y - p.y) / ll; return d === `J_Bip_${s}_LowerLeg` && t > .1 && t < .98; }, .006, M.aco));
    poe(placa(calca, (d, p) => { const t = (pos[s + '_UpperLeg'].y - p.y) / (pos[s + '_UpperLeg'].y - k.y); return d === `J_Bip_${s}_UpperLeg` && t > .42 && t < .86 && p.z < k.z + .02; }, .013, M.aco));
  }
  // peças rígidas presas nos ossos (coordenadas do modelo)
  const mk = (g, m) => { const o = new T.Mesh(g, m); o.castShadow = true; return o; };
  for (const [s, l] of [['L', -1], ['R', 1]]) {
    const u = pos[s + '_UpperArm'], G = new T.Group;
    if (e.ombro !== 3) (e.ombro === 2 ? [[.128, 0, 0]] : [[.128, 0, 0], [.112, .052, -.028], [.096, .098, -.058]]).forEach(([r, x, y], i) => {
      const cup = mk(new T.SphereGeometry(r, 22, 10, 0, Math.PI * 2, 0, Math.PI * .47), i === 1 ? M.ouro : M.aco); cup.scale.set(1.04, .82, 1.12); cup.position.set(l * (x - .02), y - .012, 0); cup.rotation.z = -l * (.42 + i * .22); G.add(cup);
      const aro = mk(new T.TorusGeometry(r * 1.0, .0085, 8, 30), i === 1 ? M.aco : M.ouro); aro.rotation.x = Math.PI / 2; aro.position.y = r * .1; aro.scale.set(1, 1, 1); cup.add(aro);
    });
    if (e.ombro === 2) for (let i = 0; i < 4; i++) { const p = mk(new T.ConeGeometry(.034, .34 - i * .055, 4), i % 2 ? M.ouro : M.aco); p.scale.z = .3; p.position.set(l * (.06 + i * .035), .13 - i * .035, .03 + i * .02); p.rotation.set(.35, 0, -l * (.5 + i * .3)); G.add(p); }
    if (!e.ombro) for (let i = 0; i < 3; i++) { const p = mk(new T.ConeGeometry(.026 - i * .004, .15 - i * .025, 5), M.ouro); p.position.set(l * (.012 + i * .042), .118 - i * .012, .018 - i * .01); p.rotation.set(.25, 0, -l * (.42 + i * .3)); G.add(p); }
    const gema = mk(new T.OctahedronGeometry(.03), M.luz); gema.scale.set(.8, 1.3, .8); gema.position.set(l * .03, .055, -.128); if (e.ombro !== 3) G.add(gema);
    prende(s + '_UpperArm', G, u.x + l * .012, u.y + .012, u.z);
    // ombreira segue metade do braço, para não girar demais
    G.userData.ombro = s; raiz.userData[s] = G;
    const k = pos[s + '_LowerLeg'], jo = mk(new T.SphereGeometry(.066, 16, 10, 0, Math.PI * 2, 0, Math.PI * .5), M.ouro); jo.rotation.x = -Math.PI / 2; jo.scale.set(1, .62, 1.25); prende(s + '_LowerLeg', jo, k.x, k.y - .01, k.z - .062);
    const jg = mk(new T.OctahedronGeometry(.018), M.luz); prende(s + '_LowerLeg', jg, k.x, k.y, k.z - .108);
    const el = pos[s + '_LowerArm'], h = pos[s + '_Hand']; for (const [bx, r] of [[el.x + l * .03, .066], [h.x - l * .022, .046]]) { const a = mk(new T.TorusGeometry(r, .009, 8, 24), M.ouro); a.rotation.y = Math.PI / 2; prende(s + '_LowerArm', a, bx, el.y - .002, el.z + .004); }
    const asa = mk(new T.ConeGeometry(.03, .17, 4), M.ouro); asa.scale.z = .35; asa.rotation.z = l * Math.PI / 2 * -1; prende(s + '_LowerArm', asa, el.x + l * .05, el.y + .062, el.z);
  }
  const uc = pos.C_UpperChest, hd = pos.C_Head; const joia = mk(new T.OctahedronGeometry(.036), M.luz); joia.scale.set(1, 1.35, .5); prende('C_UpperChest', joia, 0, uc.y + .04, uc.z - .148);
  const moldura = mk(new T.TorusGeometry(.053, .01, 8, 6), M.ouro); moldura.scale.y = 1.25; prende('C_UpperChest', moldura, 0, uc.y + .04, uc.z - .14);
  for (const l of [-1, 1]) for (let i = 0; i < 3; i++) { const a = mk(new T.ConeGeometry(.013, .13 - i * .02, 4), M.ouro); a.scale.z = .5; a.rotation.z = -l * (1.15 + i * .35); prende('C_UpperChest', a, l * (.094 + i * .002), uc.y + .07 - i * .03, uc.z - .132); }
  const gola = mk(new T.CylinderGeometry(.128, .098, .1, 26, 1, true, Math.PI * -.62, Math.PI * 1.24), M.aco); prende('C_UpperChest', gola, 0, pos.C_Neck.y + .035, pos.C_Neck.z + .018);
  const fiv = mk(new T.OctahedronGeometry(.045), M.ouro); fiv.scale.set(1.2, 1, .45); prende('C_Hips', fiv, 0, cinY + .005, pos.C_Spine.z - .15);
  // tiara
  const cab = e.cabeca || 0; if (cab === 1) { const a = mk(new T.CylinderGeometry(.118, .112, .045, 24, 1, true), M.ouro); a.scale.z = 1.12; prende('C_Head', a, 0, hd.y + .19, hd.z - .004); for (let i = 0; i < 9; i++) { const g = i / 9 * 6.283, c = mk(new T.ConeGeometry(.02, .08 + (i % 3 ? 0 : .035), 4), M.ouro); prende('C_Head', c, Math.sin(g) * .118, hd.y + .245, hd.z - .004 - Math.cos(g) * .13); if (i % 3 === 0) { const j = mk(new T.OctahedronGeometry(.015), M.luz); prende('C_Head', j, Math.sin(g) * .125, hd.y + .195, hd.z - .004 - Math.cos(g) * .138); } } }
  if (cab === 2) { const c = mk(new T.SphereGeometry(.15, 28, 16, 0, 6.283, 0, 1.5), M.aco); c.scale.set(.98, 1.02, 1.12); prende('C_Head', c, 0, hd.y + .125, hd.z + .008); const b = mk(new T.TorusGeometry(.149, .011, 8, 32), M.ouro); b.rotation.x = Math.PI / 2; b.scale.set(.98, 1.13, 1); prende('C_Head', b, 0, hd.y + .135, hd.z + .008); const n = mk(new T.BoxGeometry(.022, .12, .014), M.ouro); prende('C_Head', n, 0, hd.y + .1, hd.z - .162); for (const l of [-1, 1]) { const f = mk(new T.BoxGeometry(.012, .15, .1), M.aco); f.rotation.z = l * .08; prende('C_Head', f, l * .135, hd.y + .06, hd.z - .03); } for (let i = 0; i < 7; i++) { const p = mk(new T.ConeGeometry(.022, .17, 4), M.luz); p.scale.x = .4; const a = -.5 + i * .32; p.rotation.x = a; prende('C_Head', p, 0, hd.y + .13 + Math.cos(a) * .2, hd.z + .008 + Math.sin(a) * .22); } }
  if (cab === 3) for (const l of [-1, 1]) for (let i = 0; i < 6; i++) { const p = mk(new T.CylinderGeometry(.03 - i * .005, .035 - i * .005, .075, 7), i % 2 ? M.ouro : M.couro); const a = i * .28; p.rotation.z = -l * (1.1 - a); prende('C_Head', p, l * (.1 + Math.sin(1.2 - a) * .04 * i + i * .022), hd.y + .19 + i * .045, hd.z - .01); }
  if (cab === 4) for (const l of [-1, 1]) for (let i = 0; i < 5; i++) { const p = mk(new T.ConeGeometry(.026, .24 - i * .03, 4), i % 2 ? M.ouro : M.aco); p.scale.x = .35; p.rotation.set(.85 + i * .22, 0, -l * .35); prende('C_Head', p, l * .135, hd.y + .17 - i * .022, hd.z + .06 + i * .02); }
  const ti = mk(new T.TorusGeometry(.106, .0075, 8, 40, Math.PI * 1.25), M.ouro); ti.rotation.set(Math.PI / 2, 0, -Math.PI * .125 + Math.PI); ti.scale.set(.98, 1.12, 1); if (!cab || cab === 3 || cab === 4) prende('C_Head', ti, 0, hd.y + .152, hd.z - .012);
  const tj = mk(new T.OctahedronGeometry(.021), M.luz); tj.scale.y = 1.5; if (!cab || cab === 3 || cab === 4) prende('C_Head', tj, 0, hd.y + .163, hd.z - .134);
  // espada nas costas
  const esp = new T.Group; const lam = mk(new T.CylinderGeometry(.036, .036, .92, 4), M.lamina); lam.scale.set(1, 1, .24); lam.rotation.y = 0; const pt = mk(new T.ConeGeometry(.036, .12, 4), M.lamina); pt.scale.z = .24; pt.position.y = -.52; pt.rotation.x = Math.PI; const fio = mk(new T.BoxGeometry(.012, .84, .021), M.luz); const gd = mk(new T.BoxGeometry(.24, .04, .05), M.ouro); gd.position.y = .47; const cb = mk(new T.CylinderGeometry(.017, .017, .22, 10), M.couro); cb.position.y = .59; const pm = mk(new T.OctahedronGeometry(.036), M.luz); pm.position.y = .72; esp.add(lam, pt, fio, gd, cb, pm); esp.rotation.set(.06, 0, -.62); if (!e.semEspada) prende('C_UpperChest', esp, .02, uc.y + .02, uc.z + .2);
  }

  // ───── panos e cabelo (pontos ligados por fios, com vento) ─────
  const uc = pos.C_UpperChest, hd = pos.C_Head;
  const panoMat = ex ? null : new T.MeshStandardMaterial({ map: telaPano(e), side: T.DoubleSide, roughness: .7, metalness: .05, envMapIntensity: .6 });
  const panos = [];
  function pano(b, ancs, nl, comp, abre, mat, opt = {}) {
    const nc = ancs.length, P = [], O = [], ini = ancs.map((a) => a.clone().sub(pos[b])), seg = comp / (nl - 1);
    for (let j = 0; j < nl; j++) for (let i = 0; i < nc; i++) { const u = i / (nc - 1) - .5, a = ancs[i]; const p = new V(a.x * (1 + abre * j / (nl - 1)), a.y - seg * j, a.z + (opt.tras || .03) * j / (nl - 1)); P.push(p); O.push(p.clone()); }
    const g = new T.PlaneGeometry(1, 1, nc - 1, nl - 1); const m = new T.Mesh(g, mat); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true;
    const L = []; const d = (a, c) => L.push([a, c, P[a].distanceTo(P[c])]); for (let j = 0; j < nl; j++) for (let i = 0; i < nc; i++) { const k = j * nc + i; if (i < nc - 1) d(k, k + 1); if (j < nl - 1) d(k, k + nc); if (i < nc - 1 && j < nl - 1 && !opt.fio) { d(k, k + nc + 1); d(k + 1, k + nc); } if (j < nl - 2) d(k, k + nc * 2); }
    if (opt.fina) { for (let j = 1; j < nl; j++) { const f = Math.max(.12, 1 - Math.pow(j / (nl - 1), 1.7)) * (j < 3 ? 1.15 : 1); const l = P[j * 2], q = P[j * 2 + 1], md = l.clone().add(q).multiplyScalar(.5); l.lerpVectors(md, l, f); q.lerpVectors(md, q, f); O[j * 2].copy(l); O[j * 2 + 1].copy(q); } L.forEach((q) => { q[2] = P[q[0]].distanceTo(P[q[1]]); }); }
    const o = { b: osso[b], ini, P, O, L, nc, nl, m, opt, w: P.map((_, k) => k < nc ? 0 : 1), seg }; panos.push(o); return o;
  }
  const lin = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1) * 2 - 1));
  if (ex) ex.panos({ pano, lin, pos, acha }); else {
  if (e.capa === 2) for (const l of [-1, 1]) pano('C_UpperChest', lin(5, (u) => { const w = l * .09 + u * .062; return new V(w, uc.y + .125 - .5 * w * w, uc.z + .115 - 2.4 * w * w); }), 12, 1.1, .5, panoMat, { peso: 1 }); else if (e.capa !== 3) pano('C_UpperChest', lin(9, (u) => new V(u * .155, uc.y + .125 - .012 * u * u, uc.z + .115 - .06 * u * u)), e.capa === 1 ? 7 : 12, e.capa === 1 ? .56 : 1.08, e.capa === 1 ? .5 : .75, panoMat, { peso: 1 });
  const pq = panoMat.clone(); for (const [cx, cz, w, c] of [[0, -.135, .075, .42], [-.135, -.02, .07, .5], [.135, -.02, .07, .5]]) pano('C_Hips', lin(4, (u) => cx ? new V(cx * 1.12, cinY - .03, cz + .05 + u * w * Math.sign(-cx)) : new V(u * w, cinY - .03, cz)), 7, c, .3, pq, { lado: Math.sign(cx), frente: !cx });
  const cabTx = acha(/Hair_00_HAIR/).material.map; const cabM = [e.cabelo, e.cabelo2].map((c) => new T.MeshStandardMaterial({ map: cabTx, color: c, side: T.DoubleSide, roughness: .4, envMapIntensity: .9, metalness: .05 }));
  if (e.corte === 2) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, c = new V(Math.cos(a) * .03, hd.y + .205 + Math.sin(a) * .022, hd.z + .135), w = .02; pano('C_Head', [new V(c.x - w, c.y, c.z), new V(c.x + w, c.y, c.z)], 9, .62 + (i % 3) * .06, .1, cabM[i % 3 === 1 ? 1 : 0], { fio: 1, tras: .16, fina: 1 }); }
  else if (e.corte !== 1) for (let i = 0; i < 17; i++) { const a = (i / 16 - .5) * 2.5, y = .13 - .05 * Math.abs(a) + (i % 3) * .022, w = .024 + (i % 2) * .008; const c = new V(Math.sin(a) * .098, hd.y + y, hd.z + .028 + Math.cos(a) * .085); const dx = Math.cos(a) * w, dz = -Math.sin(a) * w; pano('C_Head', [new V(c.x - dx, c.y, c.z - dz), new V(c.x + dx, c.y, c.z + dz)], 9, (.5 + (i * 7 % 5) * .055) * (e.corte === 3 ? 1.5 : 1), .1, cabM[i % 5 === 2 ? 1 : 0], { fio: 1, tras: .1, fina: 1 }); }
  }
  const cenaPanos = new T.Group; panos.forEach((p) => cenaPanos.add(p.m));

  // ───── movimento ─────
  const nomes = Object.keys(MOVS.run.q), tmp = new Q, tmp2 = new Q, eu = new T.Euler; const at = {}; nomes.forEach((n) => { at[n] = new Q; });
  const hipY = osso.C_Hips.position.y; let alt = 1;
  function amostra(mv, t, dest) { const m = MOVS[mv], f = ((t / m.d) % 1 + 1) % 1 * m.n, i = Math.floor(f), j = (i + 1) % m.n, k = f - i; for (const n of nomes) { const a = m.q[n]; dest[n].fromArray(a, i * 4); tmp.fromArray(a, j * 4); dest[n].slerp(tmp, k); } return m.h[i] * (1 - k) + m.h[j] * k; }
  const pq1 = {}; nomes.forEach((n) => { pq1[n] = new Q; });
  const POSES = {
    salto: { C_Spine: [-.12, 0, 0], C_Chest: [-.1, 0, 0], C_Head: [.18, 0, 0], L_UpperLeg: [1.45, 0, 0], L_LowerLeg: [-1.75, 0, 0], R_UpperLeg: [-.35, 0, 0], R_LowerLeg: [-1.05, 0, 0], L_Foot: [-.4, 0, 0], R_Foot: [-.6, 0, 0], L_UpperArm: [-.7, .2, .55], L_LowerArm: [0, .9, 0], R_UpperArm: [.9, .3, -.75], R_LowerArm: [0, -1.1, 0] },
    queda: { C_Spine: [-.2, 0, 0], C_Chest: [-.12, 0, 0], C_Head: [.25, 0, 0], L_UpperLeg: [.75, 0, 0], L_LowerLeg: [-.95, 0, 0], R_UpperLeg: [.1, 0, 0], R_LowerLeg: [-.75, 0, 0], L_UpperArm: [0, .35, .1], L_LowerArm: [0, .5, 0], R_UpperArm: [0, -.35, -.1], R_LowerArm: [0, -.5, 0] },
    bola: { C_Spine: [-.75, 0, 0], C_Chest: [-.55, 0, 0], C_UpperChest: [-.3, 0, 0], C_Neck: [-.4, 0, 0], C_Head: [-.3, 0, 0], L_UpperLeg: [2.15, 0, .1], L_LowerLeg: [-2.35, 0, 0], R_UpperLeg: [2.05, 0, -.1], R_LowerLeg: [-2.35, 0, 0], L_UpperArm: [0, -1.0, 1.0], L_LowerArm: [0, -1.5, 0], R_UpperArm: [0, 1.0, -1.0], R_LowerArm: [0, 1.5, 0] },
    morto: { C_Spine: [.35, .2, 0], C_Head: [.4, .3, 0], L_UpperLeg: [.5, 0, .3], L_LowerLeg: [-.9, 0, 0], R_UpperLeg: [.1, 0, -.35], R_LowerLeg: [-.3, 0, 0], L_UpperArm: [0, .4, -.35], L_LowerArm: [0, .7, 0], R_UpperArm: [0, -.5, .3], R_LowerArm: [0, -.6, 0] },
    cabo_L: { C_Spine: [-.1, 0, .12], C_Chest: [-.05, 0, .1], C_Head: [.2, 0, 0], L_UpperArm: [0, .15, -1.3], L_LowerArm: [0, .12, -.1], R_UpperArm: [.3, -.5, -.75], R_LowerArm: [0, -.8, 0], L_UpperLeg: [1.0, 0, .05], L_LowerLeg: [-1.35, 0, 0], R_UpperLeg: [.15, 0, -.05], R_LowerLeg: [-.75, 0, 0], L_Foot: [-.4, 0, 0], R_Foot: [-.6, 0, 0] },
    cabo_R: { C_Spine: [-.1, 0, -.12], C_Chest: [-.05, 0, -.1], C_Head: [.2, 0, 0], R_UpperArm: [0, -.15, 1.3], R_LowerArm: [0, -.12, .1], L_UpperArm: [.3, .5, .75], L_LowerArm: [0, .8, 0], R_UpperLeg: [1.0, 0, -.05], R_LowerLeg: [-1.35, 0, 0], L_UpperLeg: [.15, 0, .05], L_LowerLeg: [-.75, 0, 0], L_Foot: [-.6, 0, 0], R_Foot: [-.4, 0, 0] },
    voa: { C_Spine: [.12, 0, 0], C_Chest: [.1, 0, 0], C_Head: [.5, 0, 0], L_UpperArm: [.2, .55, .35], L_LowerArm: [0, .25, 0], R_UpperArm: [.2, -.55, -.35], R_LowerArm: [0, -.25, 0], L_UpperLeg: [-.1, 0, .06], L_LowerLeg: [-.35, 0, 0], R_UpperLeg: [.35, 0, -.06], R_LowerLeg: [-.9, 0, 0], L_Foot: [-.8, 0, 0], R_Foot: [-.7, 0, 0] },
    chute: { C_Spine: [.35, 0, 0], C_Chest: [.2, 0, 0], C_Head: [-.35, 0, 0], L_UpperArm: [0, .7, .2], L_LowerArm: [0, .4, 0], R_UpperArm: [0, -.7, -.2], R_LowerArm: [0, -.4, 0], L_UpperLeg: [1.5, 0, .05], L_LowerLeg: [-.05, 0, 0], R_UpperLeg: [1.42, 0, -.05], R_LowerLeg: [-.12, 0, 0], L_Foot: [.25, 0, 0], R_Foot: [.25, 0, 0] },
    garra: { L_Hand: [0, 0, .1] },
  };
  const dedos = Object.keys(osso).filter((k) => /_(Index|Middle|Ring|Little)[123]$/.test(k));
  dedos.forEach((k) => { osso[k].rotation.z = (k[0] === 'L' ? 1 : -1) * .75; });
  const est = { modo: 'idle', t: 0, mix: 1, sub: 0 }; const wind = new V(0, 0, 0); let tt = 0; const vA = new V, vB = new V, mm = new T.Matrix4;
  const vida9 = {};
  function anima(modo, d, vel = 1, prog = 0, sobre = null) { // sobre = golpe por cima do movimento: { p: pose, k: força }
    tt += d; est.t += d * vel; if (est.ult !== modo) { /* troca de passo: entra na mesma altura do ciclo, sem trocar de perna */ if (MOVS[modo] && MOVS[est.ult] && modo !== 'idle' && est.ult !== 'idle') est.t = est.t / MOVS[est.ult].d * MOVS[modo].d; est.ult = modo; est.tm = 0; } else est.tm += d; let h = 1; if (MOVS[modo]) h = amostra(modo, est.t, pq1); else { const p = POSES[modo]; for (const n of nomes) { const r = p[n]; r ? pq1[n].setFromEuler(eu.set(r[0], r[1], r[2])) : pq1[n].identity(); } }
    if (modo === 'run' && ex) { tmp.setFromEuler(eu.set(-.2, 0, 0)); pq1.C_Spine.multiply(tmp); tmp.setFromEuler(eu.set(.24, 0, 0)); pq1.C_Neck.multiply(tmp); }
    if (sobre && sobre.m) { const m = GOLPES[sobre.m], f = Math.max(0, Math.min(m.n - 1.001, sobre.t * (m.n - 1))), i = Math.floor(f), anda = modo === 'run' || modo === 'walk'; for (const n of nomes) { if (/Leg|Foot|Toe|Hips/.test(n) && anda || !m.q[n]) continue; tmp.fromArray(m.q[n], i * 4); tmp2.fromArray(m.q[n], i * 4 + 4); pq1[n].slerp(tmp.slerp(tmp2, f - i), sobre.k); } if (!anda) h += (m.h[i] - h) * sobre.k; }
    else if (sobre) for (const n in sobre.p) { const r = sobre.p[n]; if (pq1[n]) pq1[n].slerp(tmp.setFromEuler(eu.set(r[0], r[1], r[2])), sobre.k); }
    /* pernas afastadas ao andar e correr: a captura punha um pé na frente do outro, em linha (Evandro, 31/12/2026) */ if (modo === 'walk' || modo === 'run') { const a = modo === 'walk' ? ABRE9[0] : ABRE9[1]; for (const [l, s] of [['L', 1], ['R', -1]]) { pq1[l + '_UpperLeg'].premultiply(tmp.setFromEuler(eu.set(0, 0, a * s))); pq1[l + '_Foot'].multiply(tmp.setFromEuler(eu.set(0, 0, -a * s * .8))); } }
    h -= vidaHeroi(pq1, raiz, vida9, modo, d, sobre, modo === 'idle'); const k = 1 - Math.exp(-d * (sobre && !sobre.calmo ? 30 : modo === 'bola' ? 26 : modo === 'run' || modo === 'walk' ? (est.tm > .28 ? 42 : 15) : 15)); for (const n of nomes) { at[n].slerp(pq1[n], k); osso[n].quaternion.copy(at[n]); } alt += (h - alt) * k; osso.C_Hips.position.y = (osso.C_Hips.userData.y9 || hipY) * alt; const h9 = raiz.userData.h9; if (h9 && h9.arco9) h9.arco9(d, modo, sobre); /* arco na mão: arco9.js */
  }
  // passo da física: P no espaço do mundo
  let pronto = false, ulp = null; const col = [['C_Hips', .15], ['C_Spine', .135], ['C_UpperChest', .14], ['C_Head', .115], ['L_UpperLeg', .095], ['R_UpperLeg', .095], ['L_LowerLeg', .075], ['R_LowerLeg', .075]]; const cp = col.map(() => new V);
  const meio = [new V, new V, new V, new V];
  const vC9 = new V; const alc = [['L_UpperLeg', 'L_LowerLeg'], ['R_UpperLeg', 'R_LowerLeg'], ['L_LowerLeg', 'L_Foot'], ['R_LowerLeg', 'R_Foot']];
  function fisica(d, vento, chao = -99, leve = false) { d = Math.min(d, .05);
    raiz.updateMatrixWorld(true); if (!pronto) { for (const o of panos) { for (let k = 0; k < o.P.length; k++) { const b = k % o.nc; vA.copy(o.ini[b]); o.b.localToWorld(vA); o.P[k].x += 0; if (k < o.nc) { o.P[k].copy(vA); } else { const j = Math.floor(k / o.nc); vB.subVectors(o.O[k], o.O[b]).applyQuaternion(raiz.quaternion).multiplyScalar(raiz.scale.x); o.P[k].copy(o.P[b]).add(vB); } } o.O = o.P.map((p) => p.clone()); o.L.forEach((q) => { q[2] *= raiz.scale.x; }); } pronto = true; }
    // o pano acompanha o herói; só o vento e os movimentos do corpo o empurram
    const rp = raiz.position; if (ulp) { const dx = rp.x - ulp.x, dy = rp.y - ulp.y, dz = rp.z - ulp.z, k = .8; for (const o of panos) for (let i = o.nc; i < o.P.length; i++) { o.P[i].x += dx * k; o.O[i].x += dx * k; o.P[i].y += dy * .7; o.O[i].y += dy * .7; o.P[i].z += dz; o.O[i].z += dz; } ulp.copy(rp); } else ulp = rp.clone();
    d = Math.min(d, .033); col.forEach(([b], i) => osso[b].getWorldPosition(cp[i])); cp[3].y += .08; const f = d * d * 1;
    // pontos no meio das coxas e canelas
    alc.forEach(([a, b], i) => osso[a].getWorldPosition(meio[i]).lerp(osso[b].getWorldPosition(vB), .5));
    const rz = raiz.quaternion;
    for (const o of panos) {
      const fio = o.opt.fio; const am = fio ? .955 : .965;
      for (let k = 0; k < o.P.length; k++) {
        const p = o.P[k], a = o.O[k]; if (k < o.nc) { a.copy(p); vA.copy(o.ini[k]); p.copy(o.b.localToWorld(vA)); continue; }
        const j = Math.floor(k / o.nc) / (o.nl - 1), i = k % o.nc; const vx = (p.x - a.x) * am, vy = (p.y - a.y) * am, vz = (p.z - a.z) * am; a.copy(p);
        const tb = Math.sin(tt * 7.3 + i * .9 + j * 5 + o.seg * 40) * .55 + Math.sin(tt * 12.1 - j * 7 + i * 1.7) * .35; const fz = fio ? .8 : o.opt.frente ? .35 : 1;
        p.x += vx + (vento.x * fz + tb * (1.2 + Math.abs(vento.z) * .16)) * f; p.y += vy + (-9.8 * (fio ? .8 : .95) + vento.y + tb * Math.abs(vento.z) * .16) * f; p.z += vz + (vento.z * fz + tb * .9) * f;
      }
      for (let r = 0; r < (fio ? 3 : leve ? 3 : 5); r++) {
        for (const [a, b, l] of o.L) { const A = o.P[a], B = o.P[b]; vA.subVectors(B, A); const q = vA.length() || 1e-5, z = (q - l) / q; const wa = o.w[a], wb = o.w[b], s = wa + wb; if (!s) continue; A.addScaledVector(vA, z * wa / s); B.addScaledVector(vA, -z * wb / s); }
        for (let k = o.nc; k < o.P.length; k++) { const p = o.P[k]; for (let c = 0; c < cp.length; c++) { if (fio && c > 3) break; const R2 = col[c][1] + (fio ? .012 : .03); vA.subVectors(p, cp[c]); const q = vA.length(); if (q < R2 && q > 1e-4) p.addScaledVector(vA, (R2 - q) / q); } if (!fio) for (const c of meio) { vA.subVectors(p, c); const q = vA.length(); if (q < .115 && q > 1e-4) p.addScaledVector(vA, (.115 - q) / q); } if (p.y < chao + .02) p.y = chao + .02; }
      }
      if (!fio && !o.opt.frente && o.b === osso.C_UpperChest) { vB.set(0, 0, 1).applyQuaternion(rz); const m = .1 * raiz.scale.x; for (let k = o.nc; k < o.P.length; k++) { const q = vA.subVectors(o.P[k], cp[2]).dot(vB); if (q < m) o.P[k].addScaledVector(vB, m - q); }
        // nem se enrola: cada fileira fica sempre abaixo da de cima, e não foge para os lados (depois do golpe com giro ela ficava embolada)
        vC9.set(1, 0, 0).applyQuaternion(rz); const e9 = raiz.scale.x; for (let k = o.nc; k < o.P.length; k++) { const j = Math.floor(k / o.nc), P9 = o.P[k], t9 = o.P[k % o.nc], c9 = o.P[k - o.nc], lim = Math.min(t9.y - j * o.seg * .28, c9.y - o.seg * .06); if (P9.y > lim) { P9.y = lim; o.O[k].y = lim; } const x9 = vA.subVectors(P9, t9).dot(vC9), mx = .05 * e9 + j * o.seg * .42; if (Math.abs(x9) > mx) { P9.addScaledVector(vC9, Math.sign(x9) * mx - x9); o.O[k].addScaledVector(vC9, (Math.sign(x9) * mx - x9) * .9); } } }
      const g = o.m.geometry.attributes.position; for (let k = 0; k < o.P.length; k++) g.setXYZ(k, o.P[k].x, o.P[k].y, o.P[k].z); g.needsUpdate = true; o.m.geometry.computeVertexNormals();
    }
  }
  const reinicia = () => { ulp = null; for (const o of panos) { const b = o.ini.map((v) => o.b.localToWorld(v.clone())); for (let k = o.nc; k < o.P.length; k++) { const j = Math.floor(k / o.nc); o.P[k].copy(b[k % o.nc]); o.P[k].y -= j * o.seg * .7; o.P[k].addScaledVector(vB.set(0, 0, o.opt.frente ? -1 : 1).applyQuaternion(raiz.quaternion), j * o.seg * .5); } o.O = o.P.map((p) => p.clone()); } };
  return { raiz, cenaPanos, panos, osso, anima, fisica, reinicia, altura: 1.9, M, estilo: e, movs9: MOVS, /** põe ou lê a fase do passo, de 0 a 1 */ fase9(md, f) { const m = MOVS[md]; if (!m) return 0; if (f !== undefined) est.t = f * m.d; return ((est.t / m.d) % 1 + 1) % 1; } };
}
