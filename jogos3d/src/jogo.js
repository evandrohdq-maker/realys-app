import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { criarHeroi, ESTILOS } from './heroi.js';
import { Mundo, ceu, ambiente, SOL, FAIXA, TETO } from './mundo.js';
import { som, musica, acorda, mudo, alternaSom, treme } from './som.js';
import CORPO from '../mod/corpo.glb'; import CARROS from '../mod/carros.glb';
const $ = (i) => document.getElementById(i), R = Math.random, ri = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = (a) => a[Math.floor(R() * a.length)], cl = (v, a, b) => Math.min(b, Math.max(a, v));
const guarda = { ler(k, d) { try { const v = localStorage.getItem('rz3_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, por(k, v) { try { localStorage.setItem('rz3_' + k, JSON.stringify(v)); } catch (e) {} } };
const DIRETO = window.JOGO || location.hash.startsWith('#app-'); const avisa = (m) => { try { window.ReactNativeWebView ? window.ReactNativeWebView.postMessage('rzjogo:' + m) : DIRETO && parent !== window && parent.postMessage('rzjogo:' + m, location.origin); } catch (e) {} };

const G = 36, VP = 13.2, ALT = 1.8;
let rend, comp, cena, cam, sol, bloom, mundo, heroi, dome, tel = 'menu', qual = 2, W = 0, H = 0;
const herois = {}; let esc = cl(guarda.ler('heroi', 0), 0, ESTILOS.length - 1);
const J = {};

async function carrega() {
  const cv = $('tela'); rend = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); rend.toneMapping = T.ACESFilmicToneMapping; rend.toneMappingExposure = 1.02; rend.shadowMap.enabled = true; rend.shadowMap.type = T.PCFSoftShadowMap;
  cena = new T.Scene; cena.fog = new T.Fog(0xe8906c, 70, 230); cena.environment = ambiente(rend); cena.environmentIntensity = .7; dome = ceu(); cena.add(dome);
  cam = new T.PerspectiveCamera(60, 1, .1, 400); cena.add(new T.HemisphereLight(0xb9c8ff, 0x6a3a44, .6));
  sol = new T.DirectionalLight(0xffc98f, 3.6); sol.castShadow = true; const s = sol.shadow; s.mapSize.set(1536, 1536); s.camera.left = -15; s.camera.right = 15; s.camera.top = 22; s.camera.bottom = -20; s.camera.near = 1; s.camera.far = 90; s.bias = -.0006; s.normalBias = .035; cena.add(sol, sol.target);
  const luzC = new T.DirectionalLight(0xffe9d6, .95); luzC.position.set(2, 4, 8); cena.add(luzC, luzC.target); J.luzC = luzC;
  try { window.createImageBitmap = undefined; } catch (e) {} // imagens embutidas, sem buscar nada fora
  const L = new GLTFLoader; const buf = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); J.le = () => L.parseAsync(buf(CORPO), '');
  prog(35); mundo = new Mundo(cena, await L.parseAsync(buf(CARROS), '')); prog(70);
  comp = new EffectComposer(rend, new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 })); comp.addPass(new RenderPass(cena, cam)); bloom = new UnrealBloomPass(new T.Vector2(256, 256), .42, .55, .92); comp.addPass(bloom); comp.addPass(new OutputPass);
  faiscas(); vento_(); await trocaHeroi(esc); prog(100); mede(); menu(); $('carga').hidden = true; avisa('pronto'); if (guarda.ler('rec', 0)) avisa('rec:corrida:' + guarda.ler('rec', 0)); requestAnimationFrame(quadro);
}
const prog = (n) => { $('barra').style.width = n + '%'; };
async function trocaHeroi(i) { esc = (i + ESTILOS.length) % ESTILOS.length; const e = ESTILOS[esc]; if (heroi) { cena.remove(heroi.raiz, heroi.cenaPanos); } if (!herois[e.id]) herois[e.id] = criarHeroi(await J.le(), e); heroi = herois[e.id]; cena.add(heroi.raiz, heroi.cenaPanos); heroi.raiz.rotation.set(0, 0, 0); guarda.por('heroi', esc); $('hnome').textContent = e.nome; $('hn').textContent = `${esc + 1} de ${ESTILOS.length}`; document.documentElement.style.setProperty('--h', '#' + new T.Color(e.brilho).getHexString()); heroi.novo = true; }
function mede() { const r = $('palco').getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); const p = Math.min(devicePixelRatio || 1, [.8, 1.15, 1.6][qual]); rend.setPixelRatio(p); rend.setSize(W, H, false); comp.setPixelRatio(p); comp.setSize(W, H); bloom.resolution.set(W / 2, H / 2); cam.aspect = W / H; cam.updateProjectionMatrix(); }
// se o celular não acompanhar, diminui os enfeites sozinho
let qt = 0, qn = 0; function vigia(d) { if (document.hidden || window.SEMVIGIA) return; qt += d; qn++; if (qt > 2.2) { const m = qt / qn; if (m > .027 && qual > 0) { qual--; bloom.enabled = qual > 0; sol.shadow.mapSize.set(qual ? 1024 : 512, qual ? 1024 : 512); if (sol.shadow.map) { sol.shadow.map.dispose(); sol.shadow.map = null; } mede(); } qt = qn = 0; } }

// ───── partículas e linhas de vento ─────
let fx, fxP, fxV, fxI = 0, fxL, fxC, fxN = 420;
function faiscas() { const g = new T.BufferGeometry; fxP = new Float32Array(fxN * 3).fill(-999); fxC = new Float32Array(fxN * 4); fxV = Array.from({ length: fxN }, () => ({ x: 0, y: 0, z: 0, t: 0, m: 1, g: 0, c: [1, 1, 1] })); g.setAttribute('position', new T.BufferAttribute(fxP, 3)); g.setAttribute('cor', new T.BufferAttribute(fxC, 4)); fxL = g; fx = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { h: { value: 800 } }, vertexShader: 'attribute vec4 cor;varying vec4 c;uniform float h;void main(){c=cor;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(60.,h*.13*(.4+cor.a)/-p.z);}', fragmentShader: 'varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c.rgb*2.2,c.a*pow(max(0.,1.-d),2.));}' })); fx.frustumCulled = false; cena.add(fx); }
function solta(x, y, z, n, cor, f = 4, gr = 0, vz = 0) { const c = new T.Color(cor); for (let i = 0; i < n; i++) { const p = fxV[fxI], a = R() * 6.283, b = R() * 3.14; fxP.set([x + (R() - .5) * .3, y + (R() - .5) * .3, z + (R() - .5) * .3], fxI * 3); const v = f * (.3 + R() * .8); p.x = Math.cos(a) * Math.sin(b) * v; p.y = Math.cos(b) * v; p.z = Math.sin(a) * Math.sin(b) * v + vz; p.t = p.m = .3 + R() * .5; p.g = gr; p.c = [c.r, c.g, c.b]; fxI = (fxI + 1) % fxN; } }
function fxAnda(d) { for (let i = 0; i < fxN; i++) { const p = fxV[i]; if (p.t <= 0) { fxC[i * 4 + 3] = 0; continue; } p.t -= d; p.y -= p.g * d; fxP[i * 3] += p.x * d; fxP[i * 3 + 1] += p.y * d; fxP[i * 3 + 2] += p.z * d; fxC.set([...p.c, Math.max(0, p.t / p.m)], i * 4); } fxL.attributes.position.needsUpdate = fxL.attributes.cor.needsUpdate = true; }
let riscos; function vento_() { riscos = new T.InstancedMesh(new T.BoxGeometry(.012, .012, 1), new T.MeshBasicMaterial({ color: 0xffe6cc, transparent: true, opacity: .32, blending: T.AdditiveBlending, depthWrite: false }), 26); riscos.frustumCulled = false; riscos.userData.p = Array.from({ length: 26 }, () => [(R() - .5) * 12, R() * 6, -R() * 40, 2 + R() * 4]); cena.add(riscos); }

// ───── corrida ─────
function comeca() {
  Object.assign(J, { x: 0, fx: 1, y: 0, vy: 0, z: 0, v: 13.5, chao: true, rola: 0, dist: 0, moedas: 0, obs: [], coins: [], pod: [], tetos: [], gz: -34, fila: 0, morto: 0, ima: 0, esc: 0, inv: 0, trem: 0, tempo: 0, tonto: 0, reviveu: false, coy: 0, quer: 0, queR: 0, ar: 0, voo: false, linhas: 0, rows: [], fases: 0 });
  mundo.zera(); tel = 'jogo'; heroi.raiz.scale.setScalar(1); heroi.raiz.rotation.set(0, 0, 0); heroi.raiz.position.set(0, 0, 0); heroi.novo = true; gera(); ui(); dica('Arraste para os lados, para cima e para baixo', 4.5); musica(true); cam.position.set(0, 3.4, 7); som.vai();
}
const O = (tp, l, z, o = {}) => { const d = { barreira: [.25, 1.02, 1.1], viga: [.3, 0, 1.15], muro: [.35, 3.5, 1.1], carro: [2.05, 1.62, .98], caminhao: [4.5, 3.0, 1.1], rampa: [3.5, 3.0, 1.1], salto: [1.7, .1, 4] }[tp]; const b = { tp, x: FAIXA[l], z, m: d[0], h: d[1], w: d[2], base: 0, c: ri(0, 4), v: 0, ...o }; J.obs.push(b); return b; };
const C = (l, z, y = 0, x = null) => J.coins.push({ x: x == null ? FAIXA[l] : x, y: y + 1, z, r: R() * 6 });
const linhaC = (l, z, n = 6, y = 0) => { for (let i = 0; i < n; i++) C(l, z - i * 1.7, y); };
const arcoC = (l, z, y = 0, h = 1.75) => { for (let i = -3; i < 4; i++) C(l, z - i * 1.35, y + h * (1 - (i / 3.6) ** 2)); };
// cada fila guarda uma saída certa (faixa e gesto), então sempre dá para passar
function fila(z, base) {
  const dif = cl(J.dist0 / 2600, 0, 1), k = R(), sf = ri(0, 2), o = { base }; let ac = null, comp = 0; const outras = [0, 1, 2].filter((i) => i !== sf);
  if (k < .24) { ac = 'pula'; O('barreira', sf, z, o); for (const l of outras) R() < .4 + dif * .3 ? O(pick(['muro', 'barreira']), l, z, o) : 0; arcoC(sf, z, base); }
  else if (k < .42) { ac = 'rola'; O('viga', sf, z, o); for (const l of outras) R() < .5 + dif * .3 ? O(pick(['muro', 'viga']), l, z, o) : 0; linhaC(sf, z + 3.4, 5, base - .45); }
  else if (k < .6 || base) { for (const l of outras) if (R() < .72 + dif * .28) O('muro', l, z, o); linhaC(sf, z + 4, 6, base); }
  else if (k < .82) { for (const l of outras) if (R() < .75) O('carro', l, z, { v: J.linhas > 5 && R() < .7 && J.rows.slice(-3).every((q) => q.sf !== l && !q.comp && q.sf != null) ? 5 + dif * 5 : 0 }); if (R() < .5) { linhaC(sf, z + 4, 6); } else { const l = pick(outras); const c = J.obs.find((q) => q.tp === 'carro' && q.z === z && q.x === FAIXA[l] && !q.v); if (c) arcoC(l, z, 1.300, 1.2); linhaC(sf, z + 3, 4); } }
  else { const l = pick(outras), l2 = outras.find((q) => q !== l); comp = 13.5; O('rampa', l, z); O('caminhao', l, z - 8); if (R() < .6) { O('caminhao', l, z - 17.2); comp = 22.5; } linhaC(l, z - 4.5, comp > 15 ? 10 : 5, 3); if (R() < .5 + dif * .4) { O('caminhao', l2, z - 9 - R() * 3); comp = Math.max(comp, 17); } if (R() < .4) { O('barreira', sf, z - 11); arcoC(sf, z - 11); J.rows.push({ z: z - 11, sf, ac: 'pula', base: 0 }); } }
  if (R() < .075 && !base) J.pod.push({ tp: pick(['ima', 'escudo']), x: FAIXA[sf], y: 1.2, z: z + J.v * .5 }); J.rows.push({ z, sf, ac, base, comp }); J.linhas++; return comp;
}
function gera() {
  while (J.gz > J.z - 150) { const v = J.v; J.dist0 = -J.gz; J.fila++;
    if (J.fila % 9 === 7) { // trecho pelos telhados
      const z0 = J.gz; J.obs.push({ tp: 'salto', x: 0, z: z0, m: 1.7, h: .1, w: 4, base: 0 }); const vy = Math.sqrt(2 * G * (TETO + 2.4)); let z = z0 - v * .56; const n = ri(3, 5); J.rows.push({ z: z0, sf: 1, ac: null }); for (let i = 0; i < 7; i++) C(1, z0 - 1.5 - i * v * .11, vy * i * .11 - G / 2 * (i * .11) ** 2 + .3);
      for (let i = 0; i < n; i++) { const L = v * (i ? 2.300 : 2.7) + R() * 8; const t = { z0: z, z1: z - L, m: mundo.telhado(z, z - L), fim: i === n - 1 }; J.tetos.push(t); if (i) fila(z - v * 1.28, TETO); else linhaC(ri(0, 2), z - v * 1.35, 6, TETO); z -= L; if (i < n - 1) { const vao = v * (.4 + .07 * R()); J.rows.push({ z: z - vao / 2, sf: null, ac: 'vao', borda: z, base: TETO }); arcoC(1, z - vao / 2, TETO, 1.9); z -= vao; } }
      J.fimT = z; J.gz = z - v * 1.75; continue; }
    const c = fila(J.gz, 0); J.gz -= c + v * (1.32 - .22 * cl(J.dist0 / 2600, 0, 1)) + R() * 5; }
}
function chaoEm(x, z, y) { let m = 0; const t = J.tetos.find((t) => z < t.z0 + .25 && z > t.z1 - .25); if (t && y > TETO - 1.1) return TETO; if (J.tetos.length) { const a = J.tetos[0], b = J.tetos[J.tetos.length - 1]; if (z < a.z0 && z > b.z1) m = -30; }
  for (const o of J.obs) { if (Math.abs(z - o.z) > o.m + .3 || Math.abs(x - o.x) > o.w + .1) continue; if (o.tp === 'rampa') { const h = cl((o.z + 3.5 - z) / 7, 0, 1) * 3; if (y > h - .9) m = Math.max(m, h); } else if ((o.tp === 'carro' || o.tp === 'caminhao') && y > o.h - .6) m = Math.max(m, o.h); } return m; }
function pula() { if (J.morto) return; if (J.chao || J.coy > 0) { J.vy = VP; J.chao = false; J.coy = 0; J.rola = 0; J.giro = 0; som.pulo(); solta(J.x, J.y + .1, J.z, 8, 0xffd9b0, 2.5); } else J.quer = .16; }
function rola() { if (J.morto) return; if (J.chao) { J.rola = .62; som.rola(); } else { J.vy = Math.min(J.vy, -19); J.queR = .3; } }
function lado(d) { if (J.morto) return; const n = cl(J.fx + d, 0, 2); if (n === J.fx) return; J.ant = J.fx; J.fx = n; J.troca = .22; som.lado(); }
function bate(txt, o) { if (J.inv > 0 || J.morto) return false; if (J.esc > 0) { J.esc = 0; J.inv = 1.4; J.trem = .4; som.quebra(); solta(J.x, J.y + 1, J.z, 40, 0x32d8ff, 8); if (o) o.quebrou = true; return false; } J.morto = 1.5; J.txt = txt; J.trem = .6; J.vy = 7; som.bate(); treme(160); musica(false); solta(J.x, J.y + 1, J.z - .4, 46, 0xffa040, 8, 9); return true; }
function passo(d) {
  J.tempo += d; J.v = Math.min(27, J.v + .11 * d); const z0 = J.z; J.z -= J.v * d; J.dist = -J.z; for (const k of ['inv', 'ima', 'coy', 'quer', 'queR', 'troca']) if (J[k] > 0) J[k] -= d;
  const ax = FAIXA[J.fx], px = J.x; J.x += (ax - J.x) * (1 - Math.exp(-d * 15)); J.incl = (J.incl || 0) + ((ax - J.x) * .16 - (J.incl || 0)) * Math.min(1, d * 14);
  const sl = J.obs.find((o) => o.tp === 'salto' && z0 > o.z && J.z <= o.z); if (sl) { J.vy = Math.sqrt(2 * G * (TETO + 2.4)); J.chao = false; J.voo = true; J.rola = 0; som.voa(); treme(40); solta(J.x, .4, J.z, 40, 0x2fd6ff, 9); J.trem = .2; }
  J.vy -= G * d; const y0 = J.y; J.y += J.vy * d; const c = chaoEm(J.x, J.z, y0); const era = J.chao;
  if (J.y <= c && J.vy <= 0 && y0 >= c - .95) { if (!era) { som.pisa(); solta(J.x, c + .1, J.z, J.voo ? 26 : 8, 0xffd9b0, J.voo ? 5 : 2.5); if (J.voo || J.vy < -20) J.trem = .16; J.voo = false; } J.y = c; J.vy = 0; J.chao = true; J.coy = .1; if (J.quer > 0) { J.quer = 0; pula(); } else if (J.queR > 0) { J.queR = 0; J.rola = .5; } } else { if (era && J.vy < 0 && c < J.y - .3) J.chao = false; else if (era && J.vy > 0) J.chao = false; else if (era) { J.y = Math.max(c, J.y); J.chao = J.y - c < .05; } }
  if (J.rola > 0) J.rola -= d;
  // telhados: cair no vão ou bater na parede do próximo
  if (J.y < TETO - 1.1 && J.tetos.length) { const t = J.tetos.find((t) => J.z <= t.z0 + .3 && J.z > t.z1); if (t) { if (J.inv > 0 || J.esc > 0) { J.esc = 0; J.inv = 1.6; J.y = TETO; J.vy = VP; J.trem = .3; som.quebra(); } else return bate('Caiu entre os prédios.'); } }
  if (J.y < -6) return bate('Caiu entre os prédios.');
  const topo = J.y + (J.rola > 0 ? .85 : ALT);
  for (const o of J.obs) { if (o.v && o.z < J.z + 6 && o.z > J.z - 75) o.z += o.v * d; if (o.tp === 'salto' || o.tp === 'rampa' || o.quebrou || J.z - o.z > 9 || J.z - o.z < -9) continue; if (Math.abs(J.z - o.z) > o.m + .22 || Math.abs(J.x - o.x) > o.w + .3) continue; const b = o.base;
    if (o.tp === 'viga') { if (topo < b + 1.55 || J.y > b + 3.1) continue; if (bate('Bateu na viga de espinhos.', o)) return; continue; }
    if (J.y > b + o.h - .62) continue; if (J.troca > 0 && Math.abs(z0 - o.z) < o.m + .1 && (o.tp === 'carro' || o.tp === 'caminhao') && J.ant != null) { J.fx = J.ant; J.troca = 0; J.trem = .25; som.raspa(); treme(40); solta(J.x, J.y + 1, J.z, 14, 0xffc060, 5); J.tonto = 1; continue; }
    if (o.tp === 'caminhao' && J.obs.some((r) => r.tp === 'rampa' && r.x === o.x && Math.abs(r.z - o.z) < 9) && J.y > .5) continue;
    if (bate(o.tp === 'muro' ? 'Bateu na parede de espinhos.' : o.tp === 'barreira' ? 'Tropeçou na barreira.' : 'Bateu de frente no trânsito.', o)) return; }
  for (const m of J.coins) { let dx = J.x - m.x, dy = J.y + 1 - m.y, dz = J.z - m.z; if (J.ima > 0 && Math.abs(dz) < 11) { const q = d * 11; m.x += dx * q; m.y += dy * q; m.z += dz * q * .9; } if (Math.abs(dz) < .9 && Math.abs(dx) < .95 && Math.abs(dy) < 1.25) { m.f = 1; J.moedas++; som.moeda(J.moedas); solta(m.x, m.y, m.z, 7, 0xffc23a, 3.5, 0, -J.v * .75); } }
  for (const m of J.pod) if (Math.abs(J.z - m.z) < 1 && Math.abs(J.x - m.x) < 1.2 && J.y < 2.4) { m.f = 1; som.poder(); solta(m.x, m.y, m.z, 30, m.tp === 'ima' ? 0xff3557 : 0x32d8ff, 6); if (m.tp === 'ima') { J.ima = 10; dica('Ímã: as moedas vêm até você'); } else { J.esc = 1; dica('Escudo: aguenta uma batida'); } }
}
function faxina() { const l = J.z + 9; J.obs = J.obs.filter((o) => o.z - o.m < l); J.coins = J.coins.filter((o) => !o.f && o.z < l); J.pod = J.pod.filter((o) => !o.f && o.z < l); J.rows = J.rows.filter((o) => o.z < l); for (const t of J.tetos) if (t.z1 > l + 4) t.m.visible = false; if (J.tetos.length && J.tetos.every((t) => !t.m.visible)) J.tetos = []; else { const at = J.tetos; if (at.length && at[0].z1 > l + 4 && at.some((t) => t.fim && t.z1 > l + 4)) J.tetos = at.filter((t) => t.m.visible); } }
const M = new T.Matrix4, Qt = new T.Quaternion, Eu = new T.Euler, P = new T.Vector3, S1 = new T.Vector3(1, 1, 1);
function desenha(t) { mundo.limpa(); const p = (k, x, y, z, ry = 0, s = 1) => { M.compose(P.set(x, y, z), Qt.setFromEuler(Eu.set(0, ry, 0)), S1.setScalar(s)); mundo.poe(k, M); };
  for (const o of J.obs) { if (o.quebrou || o.z < J.z - 165) continue; if (o.tp === 'carro') { p('carro' + o.c, o.x, 0, o.z); if (o.z > J.z - 60) p('farol', o.x, 0, o.z); } else p(o.tp, o.x, o.base, o.z); }
  for (const m of J.coins) if (m.z > J.z - 95) p('moeda', m.x, m.y + Math.sin(t * 3 + m.r) * .06, m.z, t * 3.4 + m.z * .3); for (const m of J.pod) p(m.tp === 'ima' ? 'ima' : 'escudo', m.x, m.y + Math.sin(t * 4) * .15, m.z, t * 2.5, 1.25); mundo.fecha(); }

// ───── quadro ─────
let ult = 0; const ven = new T.Vector3, olho = new T.Vector3, alvo = new T.Vector3; let tG = 0, dT = 0; let camA = Math.PI + .35;
function quadro(t) { requestAnimationFrame(quadro); const d = ult ? Math.min((t - ult) / 1000, .05) : .016; ult = t; if (tel === 'pausa' || !W) return; ciclo(d); vigia(d); }
function ciclo(d, semDesenho) {
  tG += d; if (dT > 0 && (dT -= d) <= 0) $('dica').textContent = '';
  dome.material.uniforms.t.value = tG; const r = heroi.raiz;
  if (tel === 'menu') { heroi.anima('idle', d); r.position.set(0, 0, 0); r.rotation.y = camA; camA += d * .22 * (J.pega ? 0 : 1); ven.set(2.4 + Math.sin(tG * .8) * 1.4, .3, -2.2); if (heroi.novo) { r.updateMatrixWorld(true); } heroi.fisica(d, ven, 0); if (heroi.novo) { heroi.reinicia(); heroi.novo = false; } const lg = W / H > 1; olho.set(lg ? 1.2 : 0, 1.15, lg ? 4.6 : 5.6); cam.position.lerp(olho, Math.min(1, d * 6)); alvo.set(lg ? 1.2 : 0, lg ? 1.02 : .82, 0); cam.lookAt(alvo); fov(lg ? 36 : 40); sol.position.copy(SOL).multiplyScalar(40); sol.target.position.set(0, 0, 0); J.luzC.position.set(2.2, 3, 7); J.luzC.target.position.set(0, 1, 0); riscos.visible = false; mundo.anda(0); if (R() < d * 14) solta((R() - .5) * 2.4, R() * 2.2, (R() - .5) * 1.5, 1, ESTILOS[esc].brilho, .5, -.6); mundo.limpa(); mundo.fecha(); }
  else { const viv = !J.morto; if (tel === 'jogo') { if (viv) { const n = Math.ceil(d / .009); for (let i = 0; i < n && !J.morto; i++) passo(d / n); gera(); faxina(); } else { J.morto -= d; J.vy -= G * d; J.y = Math.max(chaoEm(J.x, J.z + 1, J.y) < -5 ? -12 : Math.min(J.y, chaoEm(J.x, J.z + 1.2, J.y + 1)), J.y + J.vy * d); J.z += Math.max(0, J.morto - .7) * 4 * d; if (J.morto <= .02) acabou(); } }
    let mo = 'run'; if (J.morto) mo = 'morto'; else if (J.rola > 0) mo = 'bola'; else if (!J.chao) mo = J.voo ? (J.vy > 4 ? 'salto' : 'queda') : J.vy > -3 ? 'salto' : 'queda'; heroi.anima(mo, d, J.v / 13 * .98);
    // giro: rolar no chão e mortal nos saltos grandes
    if (J.rola > 0) J.giro = (1 - J.rola / .62) * Math.PI * 2; else if (J.voo && J.vy > -6) J.giro = Math.min(Math.PI * 2, (J.giro || 0) + d * 7.5); else J.giro = 0; if (J.morto) J.giro = -Math.min(1.45, (1.5 - J.morto) * 4.5);
    const gi = J.giro || 0, cy = J.rola > 0 ? .5 : J.morto ? .2 : 1; r.rotation.set(0, 0, 0); r.rotation.order = 'YXZ'; r.rotation.y = -(J.incl || 0) * 1.1; r.rotation.z = -(J.incl || 0) * .5; r.rotation.x = -gi; r.position.set(J.x, J.y + (gi ? cy - Math.cos(gi) * cy : 0), J.z + (gi ? Math.sin(gi) * cy : 0)); r.visible = !(J.inv > 0 && !J.morto && Math.sin(tG * 34) > .5); heroi.cenaPanos.visible = r.visible;
    ven.set(-(J.incl || 0) * 14, viv ? 2.2 : 0, viv ? 3.2 + J.v * .24 : 0); if (heroi.novo) { r.updateMatrixWorld(true); heroi.fisica(d, ven, J.y); heroi.reinicia(); heroi.novo = false; } else heroi.fisica(d, ven, J.chao ? J.y : -99, qual < 2);
    const ret = W / H < 1; J.cy = J.cy == null ? 0 : J.cy + (J.y - J.cy) * Math.min(1, d * (J.y > J.cy ? 5 : 8)); const k = (J.v - 13) / 14; olho.set(J.x * .72, J.cy + (ret ? 3.15 : 2.8) + (J.voo ? .5 : 0), J.z + (ret ? 5.5 : 5) - k * .4); cam.position.x += (olho.x - cam.position.x) * Math.min(1, d * 9); cam.position.y = olho.y; cam.position.z = olho.z; alvo.set(J.x * .8, J.cy + 1.35, J.z - 7); cam.lookAt(alvo); if (J.trem > 0) { J.trem -= d; const q = J.trem * .5; cam.position.x += (R() - .5) * q; cam.position.y += (R() - .5) * q; } cam.rotation.z += -(J.incl || 0) * .05; fov((ret ? 66 : 54) + k * 9 + (J.voo ? 5 : 0));
    sol.position.copy(SOL).multiplyScalar(42).add(P.set(J.x * .3, J.cy, J.z - 9)); sol.target.position.set(J.x * .3, J.cy, J.z - 9); J.luzC.position.set(J.x + 2, J.cy + 5, J.z + 9); J.luzC.target.position.set(J.x, J.cy + 1, J.z); mundo.anda(J.z); desenha(tG);
    if (J.chao && viv && R() < d * J.v * 1.1) solta(J.x + (R() - .5) * .5, J.y + .06, J.z + .2, 1, 0xffc890, 1.3, 1, 2); if (J.esc && R() < d * 30) { const a = R() * 6.28; solta(J.x + Math.cos(a) * .8, J.y + 1 + Math.sin(a) * .95, J.z, 1, 0x32d8ff, .3, 0, -J.v); } if (J.ima > 0 && R() < d * 24) solta(J.x + (R() - .5) * 1.5, J.y + R() * 1.8, J.z, 1, 0xff4060, 1, 0, -J.v);
    riscos.visible = viv && J.v > 14; riscos.material.opacity = .1 + k * .32 + (J.voo ? .15 : 0); riscos.userData.p.forEach((q, i) => { q[2] += J.v * 1.5 * d; if (q[2] > 5) { q[2] = -38 - R() * 10; q[0] = (R() < .5 ? -1 : 1) * (1.8 + R() * 5); q[1] = R() * 6; } M.makeScale(1, 1, q[3]); M.setPosition(J.x + q[0], J.cy + q[1], J.z + q[2]); riscos.setMatrixAt(i, M); }); riscos.instanceMatrix.needsUpdate = true;
    if (viv && R() < d * 16) solta(J.x + (R() - .5) * 14, J.cy + 2 + R() * 4, J.z - 8 - R() * 18, 1, 0xff7aa8, .8, .5);
    if (viv) hud(); }
  J.luzC.target.updateMatrixWorld(); sol.target.updateMatrixWorld(); dome.position.copy(cam.position); fx.material.uniforms.h.value = H * rend.getPixelRatio(); fxAnda(d); if (!semDesenho) comp.render(d);
}
const fov = (v) => { cam.fov += (v - cam.fov) * .12; cam.updateProjectionMatrix(); };
let hA = ''; function hud() { const p = Math.floor(J.dist), h = `<div>Distância<b>${p} m</b></div><div>Moedas<b class="o">${J.moedas}</b></div><div>Pontos<b>${p + J.moedas * 10}</b></div>`; if (h !== hA) $('dados').innerHTML = hA = h; const q = (J.ima > 0 ? `<i style="--v:${J.ima * 10}%">Ímã</i>` : '') + (J.esc ? '<i class="e" style="--v:100%">Escudo</i>' : ''); if (q !== J.qA) $('pod').innerHTML = J.qA = q; }
function dica(t, s = 2.6) { $('dica').textContent = t; dT = s; }
function ui() { $('menu').hidden = tel !== 'menu'; $('hud').hidden = tel === 'menu'; $('fim').hidden = tel !== 'pausa' && tel !== 'fim'; }
function menu() { tel = 'menu'; musica(false); mundo.zera(); J.obs = []; J.coins = []; J.pod = []; heroi.novo = true; heroi.raiz.visible = heroi.cenaPanos.visible = true; $('rec').textContent = guarda.ler('rec', 0); cam.position.set(0, 1.6, 7); cam.fov = 40; ui(); }
function painel(tit, meio, bs, est) { const e = (o) => `<svg viewBox="0 0 48 48" class="${o ? 'on' : ''}"><path d="M24 3l6 14 15 1.300-11.500 10 3.600 15L24 35.200 10.900 43.300l3.600-15L3 18.300 18 17z"/></svg>`; $('fim').innerHTML = `<div class="cx">${est == null ? '' : `<div class="est">${[1, 2, 3].map((i) => e(est >= i)).join('')}</div>`}<h2>${tit}</h2>${meio}<div class="bs">${bs.map((b, i) => `<button class="b ${i ? 'az' : ''}" data-i="${i}">${b[0]}</button>`).join('')}</div></div>`; $('fim').querySelectorAll('button').forEach((q) => { q.onclick = () => { acorda(); bs[q.dataset.i][1](); }; }); ui(); }
function pausa() { if (tel !== 'jogo' || J.morto) return; tel = 'pausa'; musica(false); painel('Pausa', '<p>O herói está esperando.</p>', [['Continuar', () => { tel = 'jogo'; ult = 0; musica(true); ui(); }], ['Recomeçar', comeca], ['Trocar herói', menu]]); }
function acabou() { tel = 'fim'; const p = Math.floor(J.dist) + J.moedas * 10, rc = guarda.ler('rec', 0), nv = p > rc; if (nv) { guarda.por('rec', p); avisa('rec:corrida:' + p); } const bs = []; if (!J.reviveu) bs.push(['Reviver', () => { J.reviveu = true; J.morto = 0; J.inv = 3; J.vy = 0; J.v = Math.max(13.5, J.v * .85); const t = J.tetos.find((t) => J.z > t.z1 - 6 && J.z < t.z0 + 8); if (t) { J.z = Math.min(J.z, t.z0 - 1.5); if (J.z < t.z1 + 4) J.z = t.z1 + 6; J.y = TETO + .5; } else J.y = Math.max(0, J.y) + .5; J.obs = J.obs.filter((o) => o.tp === 'salto' || o.z < J.z - J.v * 1.3 || o.z > J.z + 9); heroi.novo = true; J.giro = 0; tel = 'jogo'; ult = 0; ui(); musica(true); }]); bs.push(['Jogar de novo', comeca], ['Trocar herói', menu]); painel(p >= 800 ? 'Que corrida!' : 'Quase!', `<div class="pts">${p}</div><p>${J.txt}<br>${nv ? 'Novo recorde seu!' : 'Seu recorde: ' + rc}</p>`, bs, p >= 4000 ? 3 : p >= 1800 ? 2 : p >= 600 ? 1 : 0); }

// ───── controles ─────
let t0 = null; const pal = $('palco');
pal.addEventListener('pointerdown', (e) => { acorda(); if (e.target.closest('button')) return; t0 = [e.clientX, e.clientY, false, performance.now()]; if (tel === 'menu') J.pega = [e.clientX, camA]; });
addEventListener('pointermove', (e) => { if (!t0) return; const dx = e.clientX - t0[0], dy = e.clientY - t0[1]; if (tel === 'menu') { camA = J.pega[1] + (e.clientX - J.pega[0]) * .012; return; } if (tel !== 'jogo' || t0[2]) return; const l = 24; if (Math.abs(dx) > l && Math.abs(dx) > Math.abs(dy)) { lado(dx > 0 ? 1 : -1); t0[2] = true; } else if (dy < -l) { pula(); t0[2] = true; } else if (dy > l) { rola(); t0[2] = true; } if (t0[2]) { t0 = [e.clientX, e.clientY, true, 0]; setTimeout(() => { if (t0) t0[2] = false; }, 130); } });
addEventListener('pointerup', () => { if (t0 && !t0[2] && tel === 'jogo' && performance.now() - t0[3] < 230) pula(); t0 = null; J.pega = null; }); addEventListener('pointercancel', () => { t0 = null; J.pega = null; });
addEventListener('keydown', (e) => { if (e.repeat) return; const k = e.code; if (tel === 'jogo') { if (/ArrowLeft|KeyA/.test(k)) lado(-1); if (/ArrowRight|KeyD/.test(k)) lado(1); if (/ArrowUp|KeyW|Space/.test(k)) pula(); if (/ArrowDown|KeyS/.test(k)) rola(); if (/Escape|KeyP/.test(k)) pausa(); if (/Arrow|Space/.test(k)) e.preventDefault(); } else if (tel === 'menu') { if (k === 'ArrowLeft') trocaHeroi(esc - 1); if (k === 'ArrowRight') trocaHeroi(esc + 1); if (k === 'Enter') comeca(); } });
const ic = () => document.querySelectorAll('.som').forEach((b) => { b.classList.toggle('mudo', mudo()); }); document.querySelectorAll('.som').forEach((b) => { b.onclick = () => { alternaSom(); ic(); }; }); ic();
$('ant').onclick = () => { som.lado(); trocaHeroi(esc - 1); }; $('prox').onclick = () => { som.lado(); trocaHeroi(esc + 1); }; $('correr').onclick = () => { acorda(); comeca(); }; $('pausa').onclick = pausa; document.querySelectorAll('.volta').forEach((b) => { b.hidden = !DIRETO; b.onclick = () => avisa('sair'); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(); }); new ResizeObserver(() => { if (bloom) mede(); }).observe(pal);
window.__j = { J, comeca, passo, gera, faxina, ciclo, lado, pula, rola, trocaHeroi, set: (k, v) => { if (k === 'qual') { qual = v; mede(); } if (k === 'tel') { tel = v; ui(); } }, get tel() { return tel; } };
carrega().catch((e) => { console.error(e); avisa('pronto'); $('carga').innerHTML = '<p>Este aparelho não conseguiu abrir o jogo em 3D.</p>'; });
