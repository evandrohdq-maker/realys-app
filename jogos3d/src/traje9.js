// O QUE O HERÓI VESTE APARECE NO CORPO NOVO (Evandro, 31/12/2026, 12h37 e 13h09: "tudo encaixar certinho, conforme o tamanho dos heróis, uma coisa bonita").
// A pintura do próprio corpo muda por parte: peito e braços = armadura, coxas e quadril = calça, canela e pé = botas, cabeça = elmo. Nada engrossa e nada sai do lugar em raça nenhuma.
// Metal escuro vira o metal da peça, o dourado vira o detalhe dela, o pano vermelho vira o pano dela. Quanto mais raro, mais polido; o lendário tem um brilho que percorre a borda.
import * as T from 'three'; import { nivel9 } from './nomes9.js';
const ZONA = (n, pano) => /Head|Neck|Ear|Eye/.test(n) ? 3 : /Foot|Toe/.test(n) ? 2 : /LowerLeg/.test(n) ? pano ? 0 : 2 : /UpperLeg|Hips/.test(n) ? pano ? 0 : 1 : 0;
const feitas = new WeakMap;
/** a que peça cada ponto do corpo pertence, com passagem macia entre elas */
export function zona9(g, ossos, pano) { const f = feitas.get(g) || {}; const kk = pano ? 'p' : 'n'; if (!f[kk]) { const si = g.attributes.skinIndex, sw = g.attributes.skinWeight, z = ossos.map((n) => ZONA(n, pano)), a = new Float32Array(si.count * 4); for (let i = 0; i < si.count; i++) for (let k = 0; k < 4; k++) a[i * 4 + z[si.getComponent(i, k)]] += sw.getComponent(i, k); f[kk] = new T.BufferAttribute(a, 4); feitas.set(g, f); } return f[kk]; }
/** cores das quatro peças. a = códigos de veste9; PALV = [pano, metal, detalhe, couro, pedra] */
export function cores9t(a, PALV, fam) { const l = [a[0], a[2], a[3], a[1]].map((c) => { if (!c) return null; const P = PALV[c - 1], n = nivel9(c); return { b: fam === 'metal' ? P[1] : fam === 'couro' ? P[3] : P[0], d: P[2], p: P[0], l: P[4], n }; }); return l.some(Boolean) ? l : null; }
/** põe a troca de cor na pintura. mk = marca de pele e cabelo (não pintar) */
export function veste9t(m, B, l, fam) { if (!l) return m; const V = (h, w) => { const c = new T.Color(h || 0); return new T.Vector4(c.r, c.g, c.b, w); }, u = { b9: { value: l.map((q) => V(q && q.b, q ? (fam === 'metal' ? .82 : .6) : 0)) }, d9: { value: l.map((q) => V(q && q.d, q ? q.n : 0)) }, p9: { value: l.map((q) => V(q && q.p, 0)) }, l9: { value: l.map((q) => V(q && q.l, q ? [0, 0, .1, .35, .8][q.n] : 0)) }, mk9: { value: B.k || null }, lm9: B.lm || (B.lm = { value: .06 }), t9: tempo9 };
  const antes = m.onBeforeCompile, ch = m.customProgramCacheKey, k0 = ch ? ch.call(m) : ''; m.customProgramCacheKey = () => k0 + 'tr9' + (B.k ? 1 : 0) + fam; m.onBeforeCompile = (s, r) => { antes && antes.call(m, s, r); Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 zn9;varying vec4 vz9;varying vec3 vo9;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvz9=zn9;vo9=position;');
    s.fragmentShader = s.fragmentShader.replace('totalEmissiveRadiance*=diffuseColor.rgb;', '#include <emissivemap_fragment>').replace('#include <common>', `#include <common>
uniform vec4 b9[4],d9[4],p9[4],l9[4];uniform sampler2D mk9;uniform float lm9,t9;varying vec4 vz9;varying vec3 vo9;float al9t=0.;vec3 br9t=vec3(0.);float po9t=0.;
vec3 traje9(vec3 o,vec2 u){vec3 r=vec3(0.);float mx=max(o.r,max(o.g,o.b)),mn=min(o.r,min(o.g,o.b)),l=dot(o,vec3(.2126,.7152,.0722)),st=(mx-mn)/max(mx,.004);
float ouro=smoothstep(.34,.6,st)*smoothstep(1.5,2.6,l/lm9)*step(o.b,o.g)*smoothstep(.45,.62,o.g/max(o.r,.001)),verm=smoothstep(.62,.8,st)*step(o.g*2.2,o.r)*smoothstep(.9,1.8,o.r/lm9);
float pele=${B.k ? 'max(texture2D(mk9,u).r,texture2D(mk9,u).g)' : '0.'};pele=smoothstep(.2,.6,pele);float q=l/lm9;q=q<1.?.16+.84*q:1.+(q-1.)*.42;q=min(q,2.6);
for(int i=0;i<4;i++){float w=i==0?vz9.x:i==1?vz9.y:i==2?vz9.z:vz9.w;if(w<=0.)continue;vec4 b=b9[i];vec3 c=o;if(b.a>0.){float n=d9[i].a;vec3 base=mix(b.rgb,p9[i].rgb,verm);base=mix(base,d9[i].rgb*1.15,ouro);float br=${fam === 'metal' ? '.34+n*.05' : '.42+n*.05'};vec3 nv=base*q*br;c=mix(o,nv,max(b.a,max(ouro,verm)*.9)*(1.-pele));br9t+=w*l9[i].rgb*l9[i].a*(1.-pele);po9t+=w*n*(1.-verm)*(1.-pele);}r+=w*c;}
float s=vz9.x+vz9.y+vz9.z+vz9.w;return s>.01?r/s:o;}`)
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb=traje9(diffuseColor.rgb,vMapUv);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor-po9t*.045,.12,1.);')
      .replace('#include <emissivemap_fragment>', ('totalEmissiveRadiance*=diffuseColor.rgb;\n') + '{float f9=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),3.),o9=.55+.45*sin(vo9.y*9.-t9*2.2);totalEmissiveRadiance+=br9t*f9*(.35+o9*.65);}'); }; m.needsUpdate = true; return m; }
export const tempo9 = { value: 0 };
/** claro médio da pintura do corpo: é por ele que o escuro continua escuro e o brilho continua brilho */
export function mede9(B, img) { try { const c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 48, 48); const d = x.getImageData(0, 0, 48, 48).data; let s = 0, n = 0; for (let i = 0; i < d.length; i += 4) { const l = (.2126 * (d[i] / 255) ** 2.2 + .7152 * (d[i + 1] / 255) ** 2.2 + .0722 * (d[i + 2] / 255) ** 2.2); if (l > .002) { s += l; n++; } } if (n) (B.lm || (B.lm = { value: .06 })).value = Math.max(.015, s / n); } catch (e) { /* fica o valor padrão */ } }
