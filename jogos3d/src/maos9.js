// Mãos de osso que saem do chão e tentam agarrar (Evandro, 29/12/2026). A terra racha, o braço sobe, o pulso balança, os dedos abrem e fecham; no golpe todas avançam para o meio e fecham o punho.
// Uma malha só, repetida: as juntas dobram na placa de vídeo. j9 = [junta 0 a 3, x da base do dedo, inclinação do dedo, número do dedo]; p9 = alturas das três juntas do dedo.
import * as T from 'three'; import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const YP = 1.02, osso = (r0, r1, h, n = 6) => { const g = new T.CylinderGeometry(r1, r0, h, n, 1).translate(0, h / 2, 0), a = new T.SphereGeometry(r0 * 1.35, 6, 5), b = new T.SphereGeometry(r1 * 1.35, 6, 5).translate(0, h, 0); return [g, a, b]; };
let geo = null, mat = null, gp = null, gt = null;
function monta() { const l = [], poe = (g, j, x, inc, d, p = [0, 0, 0]) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const n = g.attributes.position.count, a = new Float32Array(n * 4), b = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a.set([j, x, inc, d], i * 4); b.set(p, i * 3); } g.setAttribute('j9', new T.BufferAttribute(a, 4)); g.setAttribute('p9', new T.BufferAttribute(b, 3)); l.push(g); };
  for (const s of [-1, 1]) for (const g of osso(.05, .042, 1.35)) poe(g.rotateZ(s * .03).translate(s * .055, -.42, 0), 0, 0, 0, -1); /* os dois ossos do braço */
  poe(new T.SphereGeometry(.085, 7, 6).scale(1.35, .7, .8).translate(0, .95, 0), 0, 0, 0, -1); poe(new T.SphereGeometry(.1, 7, 6).scale(1.25, .75, .5).translate(0, YP + .04, 0), 0, 0, 0, -1);
  for (let f = 0; f < 4; f++) { const x = (f - 1.5) * .072, L = [.2, .235, .22, .17][f], y0 = YP + .25, inc = -(f - 1.5) * .11; for (const g of osso(.026, .024, .25, 5)) poe(g.rotateZ(-x * .9).translate(x * .55, YP, 0), 0, 0, 0, -1); /* palma */ let y = y0; const p = [y0, y0 + L, y0 + L * 1.72]; [[L, .025, .021], [L * .72, .021, .017], [L * .62, .017, .004]].forEach(([h, a, b], k) => { for (const g of osso(a, b, h, 5)) poe(g.translate(x, y, 0), k + 1, x, inc, f, p); y += h; }); }
  { const y0 = YP + .06, p = [y0, y0 + .15, y0 + .28]; let y = y0; [[.15, .027, .023], [.13, .023, .018], [.13, .018, .005]].forEach(([h, a, b], k) => { for (const g of osso(a, b, h, 5)) poe(g.translate(-.1, y, 0), k + 1, -.1, .95, 4, p); y += h; }); }
  geo = mergeGeometries(l); mat = new T.MeshStandardMaterial({ color: 0xd9cfae, emissive: 0x5a86c8, emissiveIntensity: .22, roughness: .7, side: T.DoubleSide });
  gp = new T.IcosahedronGeometry(1, 0); gt = new T.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 1, flatShading: true }); }
const DOBRA = `
float ph=float(gl_InstanceID)*2.399;float fe=clamp(uF,0.,1.);
float cu=mix(.35+.32*sin(uT*7.+ph+j9.w*.75),1.5,fe);if(j9.w>3.5)cu*=.62;
#define GIRA(v,o,a) {float cc=cos(a),ss=sin(a);v.yz-=o;v.yz=vec2(v.y*cc-v.z*ss,v.y*ss+v.z*cc);v.yz+=o;}
#define VIRA(v,a) {float cc=cos(a),ss=sin(a);v.yz=vec2(v.y*cc-v.z*ss,v.y*ss+v.z*cc);}
if(j9.x>2.5){GIRA(P9,vec2(p9.z,0.),cu*.9)VIRA(N9,cu*.9)}
if(j9.x>1.5){GIRA(P9,vec2(p9.y,0.),cu*1.1)VIRA(N9,cu*1.1)}
if(j9.x>.5){GIRA(P9,vec2(p9.x,0.),cu*.8)VIRA(N9,cu*.8) float ci=cos(j9.z),si=sin(j9.z);vec2 d=P9.xy-vec2(j9.y,p9.x);P9.xy=vec2(d.x*ci-d.y*si,d.x*si+d.y*ci)+vec2(j9.y,p9.x);}
{float pu=mix(.25*sin(uT*4.3+ph),.55,fe);if(P9.y>.93||j9.w>-.5){GIRA(P9,vec2(.95,0.),pu)VIRA(N9,pu)}
float gi=.5*sin(uT*3.1+ph*1.7)*(1.-fe);float cg=cos(gi),sg=sin(gi);P9.xz=vec2(P9.x*cg+P9.z*sg,-P9.x*sg+P9.z*cg);
float le=mix(.12*sin(uT*2.6+ph),.62,fe);GIRA(P9,vec2(-.4,0.),le)VIRA(N9,le)
P9.x+=.1*sin(uT*3.7+ph)*(1.-fe)*max(0.,P9.y);
float so=clamp(uS*1.35-fract(ph)*.35,0.,1.);so=so*so*(3.-2.*so);P9.y-=(1.-so)*2.1;}`;
function material() { const m = mat.clone(), u = { uT: { value: 0 }, uF: { value: 0 }, uS: { value: 0 } }; m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 j9;attribute vec3 p9;uniform float uT,uF,uS;').replace('#include <beginnormal_vertex>', `vec3 P9=position,N9=normal;${DOBRA}\nvec3 objectNormal=N9;`).replace('#include <begin_vertex>', 'vec3 transformed=P9;'); }; m.customProgramCacheKey = () => 'maos9'; m.u9 = u; return m; }
/** cria = as mãos começam a subir (d = quanto falta para o golpe); bate = o golpe, quando elas agarram */
export function criaMaos({ ef, solta, Y, R }) { const vivas = [], O = new T.Object3D;
  function nasce(x, z, r, d) { if (!geo) monta(); const n = Math.max(4, Math.min(9, Math.round(2 + r * 1.9))), esc = Math.max(.95, Math.min(1.9, r * .55)), g = new T.Group, m = new T.InstancedMesh(geo, material(), n), t = new T.InstancedMesh(gp, gt, n * 6), pos = [], g0 = R() * 6.283; m.frustumCulled = t.frustumCulled = false; m.userData.fica = t.userData.fica = 1; const y0 = Y(x, z);
    for (let i = 0; i < n; i++) { const a = g0 + i / n * 6.283 + (R() - .5) * .35, q = i % 3 === 2 && n > 5 ? r * .38 : r * (.72 + R() * .18), px = Math.sin(a) * q, pz = Math.cos(a) * q, py = Y(x + px, z + pz) - y0; pos.push([px, py, pz]); O.position.set(px, py, pz); O.rotation.set(0, a + Math.PI + (R() - .5) * .5, 0); O.scale.setScalar(esc * (.85 + R() * .3)); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }
    g.add(m, t); g.position.set(x, y0, z); const h = { x, z, foi: 0, fim: 0 }, lado = pos.flatMap((p) => Array.from({ length: 6 }, (_, k) => [p, k / 6 * 6.283 + R(), .1 + R() * .11, R() * 6]));
    const u = m.material.u9, sobe = Math.max(.25, d * .8), T1 = d + .95; let tt = 0, ant = 0; vivas.push(h);
    ef(g, T1, (o, k) => { const w = k * T1, dt = Math.max(0, w - ant); ant = w; tt += dt; u.uT.value = tt; const some = Math.max(0, (w - d - .55) / .4); u.uS.value = Math.min(1, w / sobe) * (1 - some); u.uF.value += ((w > d - .06 ? 1 : 0) - u.uF.value) * Math.min(1, dt * 16); const ab = Math.min(1, w / (sobe * .6)) * (1 - some);
      lado.forEach(([p, a, s, gi], i) => { const q = (.16 + ab * .2) * esc; O.position.set(p[0] + Math.sin(a) * q, p[1] + s * .35 * ab + (w < sobe ? Math.abs(Math.sin(w * 26 + i)) * .07 : 0), p[2] + Math.cos(a) * q); O.rotation.set(Math.cos(a) * .7 * ab, gi, -Math.sin(a) * .7 * ab); O.scale.set(s * 1.25 * esc, s * .7 * esc, s * esc); O.scale.multiplyScalar(Math.max(.01, ab)); O.updateMatrix(); t.setMatrixAt(i, O.matrix); }); t.instanceMatrix.needsUpdate = true;
      if (w < sobe && R() < .5) { const p = pos[Math.floor(R() * n)]; solta(x + p[0], .15, z + p[2], 2, 0x8a7050, 2.2, 6); }
      if (k >= .995) { const i = vivas.indexOf(h); if (i >= 0) vivas.splice(i, 1); m.dispose(); t.dispose(); m.material.dispose(); } }); return h; }
  return { cria(x, z, r, d) { nasce(x, z, r, Math.max(.3, d)); }, bate(x, z, r) { const h = vivas.find((q) => !q.foi && Math.hypot(q.x - x, q.z - z) < .6); if (h) h.foi = 1; else nasce(x, z, r, .22).foi = 1; solta(x, .4, z, 16, 0xa9c8ff, 3.5, -1); } }; }
