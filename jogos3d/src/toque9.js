// TOQUE DOS GOLPES (Evandro, 31/12/2026, 12h37): faíscas pequenas onde a arma encosta, crítico, fogo, gelo, morte, hemorragia e veneno no corpo da criatura,
// e a vida sendo sugada dela até o herói. Tudo em dois lotes só (dois desenhos por quadro), para não pesar no celular.
import { SELOS9, REAGE9 } from './selo9.js'; import * as T from 'three';
const S = Math.sin, C = Math.cos, R = Math.random, V = T.Vector3;
const lote = (g, n, op, soma) => { const m = new T.InstancedMesh(g, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: op, depthWrite: false, fog: false, toneMapped: false, ...(soma ? { blending: T.AdditiveBlending } : {}) }), n); m.frustumCulled = false; m.count = 0; m.renderOrder = 6; m.setColorAt(0, new T.Color(1, 1, 1)); m.userData.fica = true; return { m, l: [], n }; };
// pontos macios virados para a câmera: 0 brilho, 1 fumaça, 2 chama, 3 gota, 4 lasca de gelo, 5 bolha
const VP = 'attribute vec4 q;varying vec2 u;varying vec4 w;varying vec3 c;uniform float eixo;void main(){u=position.xy;w=q;c=instanceColor;vec4 p=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);vec2 s=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));p.xy+=position.xy*s;gl_Position=projectionMatrix*p;}';
const FP = `varying vec2 u;varying vec4 w;varying vec3 c;float h7(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n7(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h7(i),h7(i+vec2(1,0)),f.x),mix(h7(i+vec2(0,1)),h7(i+1.),f.x),f.y);}
void main(){float t=w.x,k=w.y,s=w.z,r=length(u);vec4 o=vec4(0.);
if(t<.5){float a=exp(-r*r*5.)*(1.-smoothstep(.7,1.,r));o=vec4(c*a*.95+c*exp(-r*r*30.)*.4,a*.3)*(1.-smoothstep(.75,1.,k));}
else if(t<1.5){float n=n7(u*2.2+s+vec2(0.,-k*1.6))*.6+n7(u*5.+s*2.+k)*.4,a=smoothstep(.95,.15,r+(n-.5)*.9)*n*1.3*(1.-k)*smoothstep(0.,.18,k);a=clamp(a,0.,.85);o=vec4(c*a,a*.9);}
else if(t<2.5){float y=u.y*.5+.5,n=n7(vec2(u.x*2.4+s,y*2.2-k*3.5+s))-.5,l=(1.-y)*.62*smoothstep(0.,.16,y)+.03,d=abs(u.x+n*.75*y)/l,a=smoothstep(1.,.25,d)*(1.-smoothstep(.55,1.,y+n*.35))*(1.-smoothstep(.55,1.,k));vec3 q=mix(c,vec3(1.,.55,.1),clamp(1.05-d-y*1.1,0.,1.));o=vec4(q*a*.95,a*.3);}
else if(t<3.5){float a=smoothstep(1.,.75,r),b=smoothstep(.35,.0,length(u-vec2(-.3,.35)));o=vec4((c*(.75+.35*u.y)+b*.55)*a,a);}
else if(t<4.5){float y=u.y*.5+.5,l=.42*(1.-abs(y-.3)*1.25),a=step(abs(u.x),l)*step(.0,y)*(1.-smoothstep(.7,1.,k)),f=u.x>0.?1.25:.7;o=vec4((c*f+smoothstep(.06,.0,abs(u.x+.02))*.5+pow(y,4.)*.5)*a*.95,a*.72);}
else{float a=smoothstep(1.,.88,r)*(.22+smoothstep(.55,.95,r)*.75),b=smoothstep(.28,.0,length(u-vec2(-.35,.4)));o=vec4(c*a+b*.8,a*.8)*(1.-smoothstep(.85,1.,k));}
if(o.a+o.r+o.g+o.b<.01)discard;gl_FragColor=o;}`;
const lotP = (n) => { const g = new T.PlaneGeometry(2, 2), m = new T.InstancedMesh(g, new T.ShaderMaterial({ vertexShader: VP.replace('attribute vec4 q;', 'attribute vec4 q;').replace('uniform float eixo;', ''), fragmentShader: FP, transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor }), n), q = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); q.setUsage(T.DynamicDrawUsage); g.setAttribute('q', q); m.frustumCulled = false; m.count = 0; m.renderOrder = 6; m.setColorAt(0, new T.Color(1, 1, 1)); m.userData.fica = true; return { m, l: [], n, q }; };
export function toque9({ cena, Y }) {
  const fa = lote(new T.BoxGeometry(.022, .022, 1), 260, 1, 1) /* riscos: faísca e brilho do crítico */, bo = lotP(640) /* tudo o que é macio */;
  const ob = new T.Object3D, cr = new T.Color, a = new V, b = new V, p0 = new V, ata = new Set;
  const poe = (L, o) => { if (L.l.length >= L.n) L.l.shift(); L.l.push(o); if (!L.m.parent) cena().add(L.m); };
  const risco = (x, y, z, vx, vy, vz, c, d, l, g = 11) => poe(fa, { x, y, z, vx, vy, vz, c, d, t: 0, l, g });
  const gota = (x, y, z, vx, vy, vz, c, d, r, g = 0, r1 = 0, tp = 3, alt = 1) => poe(bo, { x, y, z, vx, vy, vz, c, d, t: 0, r, g, r1, tp, alt, sd: R() * 40 });
  const corpo = (e) => { const h = Math.min(5, Math.max(.8, e.m.alt * e.esc)), r = Math.max(.42, (e.raio || .5) * 1.05), g = R() * 6.283, w = .85 + R() * .35; return [e.x + S(g) * r * w, Y(e.x, e.z) + h * (.12 + R() * .75), e.z + C(g) * r * w, h, r]; };
  const TQ = {
    /** onde a arma encostou: um punhado de faíscas curtas, sem luz atravessando a criatura */
    golpe(e, J, c, crit) { const g = Math.atan2(J.x - e.x, J.z - e.z), r = (e.raio || .5) * .75, h = Math.min(1.5, Math.max(.6, e.m.alt * e.esc * .55)), x = e.x + S(g) * r, z = e.z + C(g) * r, y = Y(e.x, e.z) + h + (R() - .5) * .3, n = crit ? 16 : 7;
      for (let i = 0; i < n; i++) { const q = g + (R() - .5) * 2.4, v = (crit ? 4.5 : 2.8) * (.5 + R()); risco(x, y, z, S(q) * v, 1 + R() * 3, C(q) * v, i % 3 ? 0xffd890 : c, .16 + R() * .2, .13 + R() * .13); }
      if (crit) { /* brilho em cruz, rápido, no ponto do golpe */ for (const [w, l] of [[0, 1.5], [1.571, 1.5], [.785, .8], [2.356, .8]]) poe(fa, { x, y, z, c: 0xfff0c0, d: .2, t: 0, l, cruz: w, g, gr: 2.6 }); for (let i = 0; i < 5; i++) gota(x, y, z, S(g + R() - .5) * 2.5, 2 + R() * 2, C(g + R() - .5) * 2.5, 0xffc030, .35, .035, 12); } },
    /** o que está agindo no corpo dela agora */
    estado(e, k, d) { const n = k + 'q9'; if (((e[n] = (e[n] || 0) - d)) > 0) return; const [x, y, z, h, r] = corpo(e);
      if (k === 'fogo') { e[n] = .035; const q = .2 + r * .32; gota(x, y, z, (R() - .5) * .2, .9 + R() * .6, (R() - .5) * .2, R() < .5 ? 0xff3a06 : 0xff6a12, .45 + R() * .2, q, 0, 0, 2, 1.7); if (R() < .4) risco(x, y, z, (R() - .5) * .6, 1.8 + R(), (R() - .5) * .6, 0xffb050, .5, .05, -1); if (R() < .15) gota(x, Y(e.x, e.z) + h * .9, z, 0, 1, 0, 0x2a2220, .8, .15, 0, .4, 1); }
      else if (k === 'gelo') { e[n] = .05; const g = R() * 6.283; gota(e.x + S(g) * r * 1.1, Y(e.x, e.z) + .14 + r * .1, e.z + C(g) * r * 1.1, 0, 0, 0, R() < .5 ? 0x4ab4f4 : 0x9fe0ff, .9, .1 + r * .12, 0, 0, 4, 1.8); if (R() < .5) gota(x, y, z, 0, -.25, 0, 0x8fd4ff, 1, .16, 0, .42, 1); if (R() < .6) gota(x, y, z, (R() - .5) * .3, -.4, (R() - .5) * .3, 0xd8f4ff, .7, .035, 0, 0, 0); }
      else if (k === 'veneno') { e[n] = .045; gota(x, y, z, (R() - .5) * .25, .45 + R() * .5, (R() - .5) * .25, R() < .5 ? 0x86d81e : 0xb6f03a, .8, .02, 0, .05 + R() * .07, 5); if (R() < .35) gota(x, y, z, 0, .3, 0, 0x4a8a14, .9, .12, 0, .38, 1); if (R() < .3) gota(x, y, z, 0, 0, 0, 0x5a9a10, .5, .035, 9); }
      else if (k === 'sangue') { e[n] = .04; gota(x, y, z, (R() - .5) * .9, .5, (R() - .5) * .9, R() < .5 ? 0x9a0410 : 0x6a020a, .6, .028 + R() * .03, 10); }
      else if (k === 'morte') { e[n] = .05; gota(x, y, z, (R() - .5) * .3, .75, (R() - .5) * .3, R() < .6 ? 0x1c0a2c : 0x44197a, 1, .16, 0, .45, 1); if (R() < .4) gota(x, y, z, (R() - .5) * .3, 1, (R() - .5) * .3, 0x9a4cff, .6, .07, 0, 0, 0); } },
    /** reação própria de cada magia (selo9.js) */
    magia(e, id, t) { const D = SELOS9[id], f = D && REAGE9[D[6]]; if (!f || bo.l.length > 520) return; if (Math.abs(t - (e.mg9 || -9)) < .16) return; e.mg9 = t; f(gota, risco, () => { const c = corpo(e); return [c[0], c[1], c[2]]; }, D); },
    /** corte que abre: jato curto de sangue para o lado do golpe */
    corte(e, J, n = 6) { const g = Math.atan2(e.x - J.x, e.z - J.z), h = Math.min(1.5, e.m.alt * e.esc * .55); for (let i = 0; i < n; i++) { const q = g + (R() - .5) * 1.6, v = 1.5 + R() * 2.5; gota(e.x, Y(e.x, e.z) + h, e.z, S(q) * v, 1 + R() * 2, C(q) * v, 0xa00a16, .45, .03 + R() * .03, 11); } },
    /** a vida saindo do corpo dela, em fios, até quem suga */
drena(e, para, c = 0xff1428, n = 16, dur = .75) { const lado = R() < .5 ? 1 : -1, F = n > 12 ? 3 : 2, N = Math.min(46, Math.round(n * 4.6 / F)); for (let f = 0; f < F; f++) { const [x, y, z] = corpo(e); for (let i = 0; i < N; i++) poe(bo, { fio: 1, x, y, z, para, c, d: dur, t: -i * .5 * dur / N, r: (.075 + R() * .03) * (1 - i / N * .45), s: lado * (f - (F - 1) / 2) * .6 + .12, u: .1 + f * .22, tp: 0, alt: 1, sd: R() * 40 }); } if (ata.size < 6) ata.add({ e, t: 0, d: dur * .9, c }); },
    anda(d) {
      for (const q of ata) { q.t += d; if (q.t > q.d || q.e.morto) { ata.delete(q); continue; } /* a criatura murcha: a pele perde a cor em riscos que sobem para o peito */ if (R() < d * 26) { const [x, y, z, h] = corpo(q.e), cx = q.e.x - x, cy = Y(q.e.x, q.e.z) + h * .6 - y, cz = q.e.z - z; risco(x, y, z, cx * 3, cy * 3, cz * 3, q.c, .26, .16, 0); } }
      for (const L of [fa, bo]) { let k = 0; const l = L.l; for (let i = l.length - 1; i >= 0; i--) { const o = l[i]; o.t += d; if (o.t >= o.d) l.splice(i, 1); } if (!l.length) { if (L.m.parent) { L.m.count = 0; L.m.removeFromParent(); } continue; }
        for (const o of l) { if (o.t < 0) continue; const f = o.t / o.d; ob.rotation.set(0, 0, 0);
          if (o.fio) { const q = f * f * (3 - 2 * f), p = o.para; a.set(o.x, o.y, o.z); b.set(p.x, Y(p.x, p.z) + 1.15, p.z); const w = S(q * Math.PI); p0.lerpVectors(a, b, q); const dx = b.z - a.z, dz = a.x - b.x, m = Math.hypot(dx, dz) || 1; ob.position.set(p0.x + dx / m * w * o.s, p0.y + w * o.u, p0.z + dz / m * w * o.s); const e9 = o.r * (f < .12 ? f / .12 : 1) * (1.15 - f * .4); ob.scale.set(e9, e9, 1); }
          else { if (o.vx !== undefined) { o.x += o.vx * d; o.z += o.vz * d; o.vy -= (o.g || 0) * d; } o.y += (o.vy || 0) * d;
            if (L === fa) { ob.position.set(o.x, o.y, o.z); if (o.cruz !== undefined) { ob.rotation.set(0, o.g, 0); ob.rotateZ(o.cruz); ob.rotateX(Math.PI / 2); ob.scale.set(o.gr * (1 - f), o.gr * (1 - f), o.l * (.4 + f * .6)); } else { a.set(o.x + o.vx, o.y + o.vy, o.z + o.vz); ob.lookAt(a); ob.scale.set(1 - f * .6, 1 - f * .6, o.l * (1 - f * .7)); } }
            else { ob.position.set(o.x, Math.max(Y(o.x, o.z) + .02, o.y), o.z); const q = Math.max(.001, o.r1 ? o.r + (o.r1 - o.r) * f : o.tp === 2 ? o.r * (f < .2 ? .4 + f * 3 : 1 - (f - .2) * .55) : o.tp === 4 ? o.r * Math.min(1, f * 6) : o.r * (1 - f * .5)); ob.scale.set(q, q * o.alt, 1); } }
          if (L.q) L.q.setXYZW(k, o.tp, f, o.sd, 0); ob.updateMatrix(); L.m.setMatrixAt(k, ob.matrix); L.m.setColorAt(k, cr.setHex(o.c).multiplyScalar(L === fa ? 1.9 * (1 - f * .5) : 1)); k++; }
        L.m.count = k; L.m.instanceMatrix.needsUpdate = true; L.m.instanceColor.needsUpdate = true; if (L.q) L.q.needsUpdate = true; } },
    n: () => [fa.l.length, bo.l.length] };
  return TQ; }
/** pela cor do dano aos poucos, o que está agindo */
export const tipoCor9 = (c) => { const r = c >> 16 & 255, g = c >> 8 & 255, b = c & 255; return g > r && g > b ? 'veneno' : r > g * 1.35 && r > b * 1.6 ? g < 70 ? 'sangue' : 'fogo' : b > r && g > 130 ? 'gelo' : 'morte'; };
