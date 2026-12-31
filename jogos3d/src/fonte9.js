// ÁGUA DAS FONTES DOS PÁTIOS (Evandro, 31/12/2026, 13h24): cortina caindo, ondinhas na bacia e respingo. Um desenho só por fonte.
import * as T from 'three';
export const tFonte9 = { value: 0 };
const V = 'attribute float tp;varying vec2 u;varying float t9;varying vec3 vn;void main(){u=uv;t9=tp;vn=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const F = `varying vec2 u;varying float t9;varying vec3 vn;uniform float t,luz;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec3 fu=vec3(.02,.13,.2),cl=vec3(.16,.45,.58),br=vec3(.72,.9,.96);vec3 c;float a;
if(t9<.5){vec2 p=u*2.-1.;float r=length(p),o=sin(r*26.-t*7.)*.5+.5,m=n(p*7.+vec2(t*.5,-t*.3)),q=smoothstep(.62,.95,o*.55+m*.6)*(1.-abs(r-.57)*1.1);c=mix(fu,cl,.35+.4*m)+br*q*.5;a=.93;}
else if(t9<1.5){vec2 p=vec2(u.x*46.,(u.y*u.y)*3.2+t*2.6);float f=n(vec2(p.x,p.y*1.1)),g=n(vec2(p.x*2.3,p.y*2.7+9.));float fio=smoothstep(.36,.78,f*.65+g*.45);c=mix(cl,br,fio*.75);a=(.16+.62*fio)*smoothstep(0.,.05,u.y);}
else{vec2 p=u*2.-1.;float r=length(p),k=n(vec2(atan(p.y,p.x)*5.,r*9.-t*5.))*n(p*13.+t*2.);a=smoothstep(.16,.42,k)*smoothstep(1.,.55,r)*.75;c=br;}
gl_FragColor=vec4(c*luz,a);}`;
let mat = null; export const luzFonte9 = { value: 1 };
/** em medidas da casa: centro da fonte em (0,0) */
export function fonte9() { if (!mat) mat = new T.ShaderMaterial({ vertexShader: V, fragmentShader: F, uniforms: { t: tFonte9, luz: luzFonte9 }, transparent: true, depthWrite: false, side: T.DoubleSide }); const L = [], poe = (g, tp) => { g = g.toNonIndexed(); const q = new Float32Array(g.attributes.position.count).fill(tp); g.setAttribute('tp', new T.BufferAttribute(q, 1)); L.push(g); };
  poe(new T.CircleGeometry(.75, 40).rotateX(-Math.PI / 2).translate(0, .43, 0), 0); poe(new T.CircleGeometry(.37, 28).rotateX(-Math.PI / 2).translate(0, 1.3, 0), 0);
  const P = []; for (let i = 0; i <= 10; i++) { const k = i / 10; P.push(new T.Vector2(.405 + .1 * Math.sqrt(k), 1.27 - .84 * k * k)); } poe(new T.LatheGeometry(P, 40), 1);
  poe(new T.RingGeometry(.34, .68, 40, 1).rotateX(-Math.PI / 2).translate(0, .45, 0), 2); poe(new T.LatheGeometry([new T.Vector2(.02, 1.62), new T.Vector2(.07, 1.6), new T.Vector2(.13, 1.48), new T.Vector2(.16, 1.31)], 16), 1);
  const n = L.reduce((a, g) => a + g.attributes.position.count, 0), o = {}; for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2], ['tp', 1]]) { const A = new Float32Array(n * s); let i = 0; for (const g of L) { A.set(g.attributes[k].array, i); i += g.attributes[k].array.length; } o[k] = new T.BufferAttribute(A, s); } const g = new T.BufferGeometry; for (const k in o) g.setAttribute(k, o[k]); L.forEach((q) => q.dispose()); const m = new T.Mesh(g, mat); m.renderOrder = 3; return m; }
