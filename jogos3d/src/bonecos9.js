// BONECOS DE TREINO (Evandro, 31/12/2026, 05h10): montados ao lado da barraca. Palha, madeira viva, cavaleiro de ferro e pedra com runas (desenhos nossos, feitos no Meshy; predio9.py → mod/b_c_t*).
// O corpo é uma peça só: quem ginga, torce o tronco para bater com o braço e balança com a pancada é a conta no desenho (a base fica parada no chão).
import * as T from 'three'; import { carregaG9, dadosG9 } from './guerra9.js';
export const BON9 = [
  { n: 'Palha', a: 'c_tpalha', d: 'Saco de estopa e palha, com o alvo pintado no escudo.', cor: 0xe8c860, brilho: null, duro: 90 },
  { n: 'Madeira viva', a: 'c_tmadeira', d: 'Tronco com folhas e cogumelos, do jeito dos druidas.', cor: 0x7fc04a, brilho: [0, 1, 0], duro: 120 },
  { n: 'Cavaleiro de ferro', a: 'c_tferro', d: 'Armadura com escudo do sol e pluma vermelha.', cor: 0xffe0a0, brilho: null, duro: 170 },
  { n: 'Pedra com runas', a: 'c_tpedra', d: 'Golem com runas que brilham, para treinar magia.', cor: 0x7ad8ff, brilho: [0, 0, 1], duro: 210 }];
const S = Math.sin, C = Math.cos;
/** boneco na origem de g. bate() = golpe de volta; leva(dx, dz, f) = pancada vinda dessa direção (mundo); anda(d) devolve true quando terminou de ser guardado */
export function boneco9(k, alt = 2.15) { const B9 = BON9[k], g = new T.Group, u = { tw: { value: 0 }, inc: { value: new T.Vector2 }, luz: { value: 0 } }; let m = null, o = null, t = Math.random() * 9, vx = 0, vz = 0, x = 0, z = 0, gt = 9, ab = 0, sai = 0, fl = 0, lado = 1, fora = false;
  carregaG9(B9.a).then((ok) => { if (!ok || fora) return; const D = dadosG9(B9.a), GL = /* glsl */`uniform float tw9;uniform vec2 in9;float h9;mat2 r9;`; m = new T.MeshStandardMaterial({ map: D.c, roughnessMap: D.r, metalnessMap: D.r, roughness: 1, metalness: .7, envMapIntensity: 1.1, side: T.DoubleSide, emissive: 0xffffff }); const b = B9.brilho; m.customProgramCacheKey = () => 'boneco9' + (b ? b.join('') : '');
    m.onBeforeCompile = (s) => { s.uniforms.tw9 = u.tw; s.uniforms.in9 = u.inc; s.uniforms.lz9 = u.luz; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + GL).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nh9=smoothstep(.14,.7,position.y);float a9=tw9*h9;r9=mat2(cos(a9),-sin(a9),sin(a9),cos(a9));objectNormal.xz=r9*objectNormal.xz;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.xz=r9*transformed.xz+in9*h9*h9;transformed.y-=dot(in9,in9)*h9*.4;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float lz9;').replace('#include <emissivemap_fragment>', `float br9=${b ? b[2] ? 'smoothstep(.12,.34,diffuseColor.b-diffuseColor.r)*(1.1+lz9*2.5)' : 'smoothstep(.5,.75,diffuseColor.g)*smoothstep(.2,.4,diffuseColor.g-diffuseColor.b)*(.25+lz9)' : '0.'};totalEmissiveRadiance*=diffuseColor.rgb*(.06+br9)+vec3(lz9*.1);`); };
    o = new T.Mesh(D.g, m); o.scale.setScalar(alt); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.userData.fica = true; g.add(o); });
  g.scale.setScalar(.001);
  return { g, k, alt, bate() { gt = 0; lado = -lado; }, some() { sai ||= .001; }, solta() { fora = true; g.removeFromParent(); if (m) m.dispose(); },
    leva(dx, dz, f = 1) { const a = g.rotation.y, q = f * 3.4; vx += (dx * C(a) - dz * S(a)) * q; vz += (dx * S(a) + dz * C(a)) * q; fl = Math.min(1, fl + .5 * f); },
    anda(d) { d = Math.min(d, .04); t += d; gt += d; if (!sai) ab = Math.min(1, ab + d * 1.7); else sai += d * 2.4; const e = ab * (1 - Math.min(1, sai)), mo = e < 1 ? e + S(e * 3.1416) * .2 : 1; g.scale.set(.4 + .6 * mo, Math.max(.001, mo), .4 + .6 * mo); g.visible = e > .01;
      vx += (-x * B9.duro - vx * 5.5) * d; vz += (-z * B9.duro - vz * 5.5) * d; x += vx * d; z += vz * d; const L = Math.hypot(x, z); if (L > .3) { x *= .3 / L; z *= .3 / L; }
      u.inc.value.set(x + S(t * 1.7) * .014, z + S(t * 1.25 + 1) * .01); let w = S(t * 1.1) * .07; if (gt < .8) { const q = gt / .8; w += lado * (q < .35 ? -S(q / .35 * 1.571) * .75 : q < .55 ? -.75 + (q - .35) / .2 * 2.15 : 1.4 * (1 + C((q - .55) / .45 * 3.1416)) / 2); } u.tw.value = w; fl = Math.max(0, fl - d * 3); u.luz.value = fl; return sai >= 1; } }; }
