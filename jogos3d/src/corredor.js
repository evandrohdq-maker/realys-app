// O corredor: corpo com roupa de velocista desenhada por cálculo, óculos, tênis, cachecol e cabelo ao vento.
import * as T from 'three';
import { criarBase, placa, recorta } from './heroi.js';
const V = T.Vector3;
export const CORREDORES = [
  { id: 'zas', nome: 'Zás', cor: [0xf4f1ff, 0x5a2fd0, 0x1a1238], luz: 0xffc22e, cabelo: 0xfff4dc, cabelo2: 0xffb21e, pano: ['#ffd45c', '#ff8a1e'], desenho: 0, visor: 0xffb020, olho: 0x9a6bff, rastro: [0xffc23a, 0x8a5bff] },
  { id: 'cometa', nome: 'Cometa', cor: [0x0f3a7a, 0x12c4c9, 0x081a3a], luz: 0x5dfcff, cabelo: 0x1d2f66, cabelo2: 0x39e6ff, pano: ['#eafcff', '#36c9ff'], desenho: 1, visor: 0x2fe6ff, olho: 0x45e0ff, rastro: [0x39e6ff, 0xffffff] },
  { id: 'faisca', nome: 'Faísca', cor: [0x24262e, 0xff5a1f, 0x101116], luz: 0xc8ff2e, cabelo: 0x3a1e14, cabelo2: 0xff6a2a, pano: ['#c8ff2e', '#3fb83a'], desenho: 2, visor: 0xc8ff2e, olho: 0x9be22e, rastro: [0xc8ff2e, 0xff6a2a] },
];
export function roupa(e) {
  const m = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: .62, metalness: .08, clearcoat: .16, clearcoatRoughness: .5, side: T.DoubleSide, envMapIntensity: .8 });
  const u = { a: { value: new T.Color(e.cor[0]) }, b: { value: new T.Color(e.cor[1]) }, c: { value: new T.Color(e.cor[2]) }, l: { value: new T.Color(e.luz) }, t: { value: 0 }, f: { value: 2.6 } };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { cA: u.a, cB: u.b, cC: u.c, cL: u.l, tt: u.t, fL: u.f }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 rp;varying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=rp;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 vR;uniform vec3 cA,cB,cC,cL;uniform float tt,fL;float gLin;
    float ris(float d,float w){float a=fwidth(d)+.0006;return 1.-smoothstep(w-a,w+a,abs(d));}float pas(float d){float a=fwidth(d)+.0006;return smoothstep(-a,a,d);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
    vec3 p=vR;float x=abs(p.x),k=0.;vec3 c=cA;float braco=pas(x-.185),perna=pas(1.02-p.y)*(1.-braco),frente=pas(-p.z);
    ${[ // Zás: branco e violeta, com V nas costas e raios de sol
    `float v1=p.y-1.24-x*.9,v2=p.y-1.13-x*.35;c=mix(c,cB,pas(-v1));c=mix(c,cC,pas(-v2));k=max(ris(v1,.0075),ris(v2,.005)*.7)*(1.-braco)*pas(p.y-1.1);
     float ld=x-.115-(.95-p.y)*.02;c=mix(c,cB,perna*pas(ld)*pas(p.y-.56));k=max(k,perna*ris(ld,.006)*pas(p.y-.56));c=mix(c,cA,perna*pas(.44-p.y));k=max(k,perna*ris(.44-p.y,.006));
     float s=x-.3;c=mix(c,cB,braco*pas(s-.03));c=mix(c,cC,braco*pas(x-.52));k=max(k,braco*max(ris(s-.03,.006),ris(x-.52,.006)));k=max(k,braco*ris(p.y-1.548,.004)*pas(x-.33)*pas(.52-x));`,
    // Cometa: faixas em curva que varrem o corpo
    `float q=p.y+sin(p.x*7.)*.05-p.x*.55;float f=fract(q*2.1);float fx=pas(f-.62)*(1.-braco);c=mix(c,cB,fx);k=max(ris(f-.62,.014),ris(f-.985,.012))*(1.-braco);c=mix(c,cC,perna*pas(.42-p.y));k*=1.-perna*pas(.42-p.y);k=max(k,perna*ris(p.y-.42,.006));
     float s=fract(x*4.2+p.y*1.5);c=mix(c,cB,braco*pas(s-.7));k=max(k,braco*ris(s-.7,.02));c=mix(c,cC,braco*pas(x-.6));`,
    // Faísca: grafite com blocos cortados
    `float d=p.x+p.y*.9;c=mix(c,cC,1.-braco);float bl=pas(d-1.3)*(1.-braco)*(1.-perna);c=mix(c,cB,bl);k=ris(d-1.3,.007)*(1.-braco)*(1.-perna);c=mix(c,cC,(1.-perna)*(1.-braco)*pas(1.14-p.y));k=max(k,(1.-braco)*(1.-perna)*ris(p.y-1.14,.005));
     float l=x-.12-(.95-p.y)*.03;c=mix(c,cB,perna*pas(l+.012)*pas(p.y-.52));k=max(k,perna*ris(l+.012,.005)*pas(p.y-.52));c=mix(c,cC,perna*pas(.52-p.y));k=max(k,perna*ris(p.y-.52,.006));c=mix(c,cB,braco*pas(x-.26)*pas(.4-x));c=mix(c,cC,braco*pas(x-.4));k=max(k,braco*max(ris(x-.26,.005),ris(x-.4,.005)));`,
    // Vigia: escuro, com placas e fios finos de ouro
    `float v=p.y-1.2-x*.7;c=mix(c,cB,pas(v)*(1.-braco));k=ris(v,.004)*(1.-braco)*.6;c=mix(c,cC,perna*pas(.5-p.y));c=mix(c,cC,braco*pas(x-.42));`,
    // Capanga: roxo escuro com listra vermelha
    `float d=x-.07;c=mix(c,cB,(1.-braco)*(1.-perna)*pas(-d));k=ris(d,.006)*(1.-braco)*(1.-perna);c=mix(c,cC,perna);k=max(k,perna*ris(x-.12,.005));c=mix(c,cB,braco*pas(x-.4));k=max(k,braco*ris(x-.4,.006));`][e.desenho]}
    diffuseColor.rgb=c;float tr=max(fwidth(p.y),.001);diffuseColor.rgb*=.94+.06*sin(p.y*900.)*sin((p.x+p.z)*900.)*(1.-smoothstep(.0008,.003,tr));gLin=k;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=cL*gLin*fL*(.8+.35*sin(vR.y*9.-tt*7.));'); };
  m.customProgramCacheKey = () => 'roupa' + e.desenho; m.userData.u = u; return m;
}
export function criarCorredor(gltf, e) {
  const mk = (g, m) => { const o = new T.Mesh(g, m); o.castShadow = true; return o; };
  const fio = roupa(e), luz = new T.MeshStandardMaterial({ color: 0, emissive: e.luz, emissiveIntensity: 3 });
  const f = (hex, r = .4, m = .1) => new T.MeshPhysicalMaterial({ color: hex, roughness: r, metalness: m, clearcoat: .6, clearcoatRoughness: .25 });
  const h = criarBase(gltf, e, { roupa: fio, prepara({ acha, poe, prende, pos, osso, corpo }) {
    const pele = acha(/Body_00_SKIN/), blusa = acha(/Tops/), calca = acha(/Bottoms/), sapato = acha(/Shoes/);
    blusa.visible = calca.visible = false; poe(placa(pele, (d, p) => p.y < pos.C_Neck.y + .012 && !/Head/.test(d), .0045, fio)); recorta(pele, (d, p) => p.y < pos.C_Neck.y - .02 && !/Head/.test(d));
    // jaqueta curta, aberta na frente, com barra de luz
    const jc = f(e.cor[1], .5, .05); jc.side = T.DoubleSide; const br = (d) => /Arm|Shoulder/.test(d); const jq = poe(placa(blusa, (d, p) => p.y > 1.275 && (p.z > -.02 || Math.abs(p.x) > .062), .006, jc)); if (jq) jq.material.polygonOffset = true;
    sapato.material = f(e.cor[0], .4); sapato.visible = false;
    for (const [s, l] of [['L', -1], ['R', 1]]) {
      const a = pos[s + '_Foot'], b = pos[s + '_ToeBase'];
      // tênis: solado alto com luz, corpo e cano
      const F = new T.Group, cx = a.x, z0 = a.z + .075, z1 = b.z - .115, L = z0 - z1; const forma = (k) => { const q = new T.Shape, w = .05 * k; q.moveTo(-w * .82, 0); q.bezierCurveTo(-w * 1.05, L * .35, -w * 1.2, L * .55, -w * 1.12, L * .78); q.bezierCurveTo(-w * .95, L * 1.04, w * .8, L * 1.05, w * 1.12, L * .74); q.bezierCurveTo(w * 1.1, L * .5, w * .8, L * .35, w * .82, 0); q.bezierCurveTo(w * .6, -L * .06, -w * .6, -L * .06, -w * .82, 0); return q; };
      const ext = (k, alt, bev, m, y) => { const g = new T.ExtrudeGeometry(forma(k), { depth: alt, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 3, curveSegments: 14 }); g.rotateX(-Math.PI / 2); const o = mk(g, m); o.position.set(cx, y, z0); return o; };
      F.add(ext(1.08, .02, .006, f(0xffffff, .5), .004), ext(1.13, .008, .003, luz, .03), ext(1.04, .018, .008, f(0xffffff, .5), .044));
      const up = mk(new T.SphereGeometry(1, 24, 16), f(e.cor[1], .35)); up.scale.set(.056, .062, L * .52); up.position.set(cx, .078, (z0 + z1) / 2); const cap = mk(new T.SphereGeometry(1, 20, 14), f(e.cor[0], .35)); cap.scale.set(.054, .046, L * .22); cap.position.set(cx, .076, z1 + L * .19);
      const cano = mk(new T.CylinderGeometry(.052, .058, .12, 20, 1, true), f(e.cor[0], .4)); cano.material.side = T.DoubleSide; cano.position.set(cx, .15, a.z + .012); const aro = mk(new T.TorusGeometry(.053, .008, 8, 24), luz); aro.rotation.x = Math.PI / 2; aro.position.set(cx, .208, a.z + .012);
      for (const d of [-1, 1]) { const asa = mk(new T.BoxGeometry(.006, .014, L * .5), luz); asa.position.set(cx + d * .0555, .088, (z0 + z1) / 2 + .015); asa.rotation.x = .28; F.add(asa); }
      F.add(up, cap, cano, aro); const g = new T.Group; g.add(F); F.position.set(-a.x, -a.y, -a.z); osso[s + '_Foot'].add(g);
      const m = pos[s + '_Hand'], c = pos[s + '_LowerArm']; const pul = mk(new T.CylinderGeometry(.043, .049, .1, 20), f(e.cor[2], .35, .3)); pul.rotation.z = Math.PI / 2; prende(s + '_LowerArm', pul, m.x - l * .062, m.y, m.z); for (const q of [.018, .108]) { const r = mk(new T.TorusGeometry(.0465, .005, 8, 24), luz); r.rotation.y = Math.PI / 2; prende(s + '_LowerArm', r, m.x - l * q, m.y, m.z); }
      const omb = mk(new T.SphereGeometry(.072, 20, 10, 0, 6.283, 0, 1.25), f(e.cor[1], .3, .2)); omb.scale.set(.86, .5, .98); omb.rotation.z = -l * .75; prende(s + '_UpperArm', omb, pos[s + '_UpperArm'].x + l * .03, pos[s + '_UpperArm'].y + .012, pos[s + '_UpperArm'].z);
    }
    // núcleo de energia nas costas
    const uc = pos.C_UpperChest, z = uc.z + .118; const nu = new T.Group; const base = mk(new T.CylinderGeometry(.062, .074, .03, 6), f(e.cor[2], .3, .5)); base.rotation.x = Math.PI / 2; const mi = mk(new T.CylinderGeometry(.036, .036, .036, 6), luz); mi.rotation.x = Math.PI / 2; const an = mk(new T.TorusGeometry(.058, .005, 8, 6), luz); an.position.z = .016; nu.add(base, mi, an); prende('C_UpperChest', nu, 0, uc.y + .035, z); nu.rotation.x = -.12;
    // óculos de corrida e fones
    const hd = pos.C_Head; const vi = mk(new T.CylinderGeometry(.106, .101, .052, 34, 1, true, Math.PI - 1.12, 2.24), new T.MeshPhysicalMaterial({ color: e.visor, metalness: .75, roughness: .08, emissive: e.visor, emissiveIntensity: .45, side: T.DoubleSide, transparent: true, opacity: .8, clearcoat: 1 })); vi.scale.set(.93, 1, 1.1); prende('C_Head', vi, 0, hd.y + .062, hd.z - .022);
    for (const y of [.036, .088]) { const r = mk(new T.TorusGeometry(.1045, .0042, 8, 40, 2.3), f(e.cor[2], .3, .4)); r.rotation.set(Math.PI / 2, 0, -Math.PI / 2 - 1.15); r.scale.set(.93, 1.1, 1); prende('C_Head', r, 0, hd.y + y, hd.z - .022); }
    for (const l of [-1, 1]) { const o = mk(new T.CylinderGeometry(.03, .034, .022, 20), f(e.cor[1], .3, .3)); o.rotation.z = Math.PI / 2; prende('C_Head', o, l * .096, hd.y + .075, hd.z + .004); const r = mk(new T.TorusGeometry(.022, .004, 8, 20), luz); r.rotation.y = Math.PI / 2; prende('C_Head', r, l * .108, hd.y + .075, hd.z + .004); }
    // gola do cachecol
    const go = mk(new T.TorusGeometry(.066, .024, 12, 28), new T.MeshStandardMaterial({ color: e.pano[0], roughness: .75 })); go.rotation.x = Math.PI / 2 - .16; go.scale.set(1, 1.02, 1.7); prende('C_Neck', go, 0, pos.C_Neck.y + .022, pos.C_Neck.z);
  }, panos({ pano, lin, pos, acha }) {
    const c = document.createElement('canvas'); c.width = 64; c.height = 512; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, e.pano[0]); g.addColorStop(1, e.pano[1]); x.fillStyle = g; x.fillRect(0, 0, 64, 512); for (let i = 0; i < 160; i++) { x.fillStyle = Math.random() < .5 ? '#ffffff14' : '#00000014'; x.fillRect(Math.random() * 64, 0, 1.500, 512); } x.fillStyle = '#fff'; for (let i = 0; i < 3; i++) x.fillRect(0, 420 + i * 28, 64, 11); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const m = new T.MeshStandardMaterial({ map: t, side: T.DoubleSide, roughness: .7, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .12 });
    const n = pos.C_Neck; pano('C_UpperChest', lin(3, (u) => new V(-.05 + u * .042, n.y + .012, n.z + .078)), 13, .98, .25, m, { tras: .2 }); pano('C_UpperChest', lin(3, (u) => new V(.05 + u * .042, n.y + .004, n.z + .078)), 11, .78, .25, m, { tras: .2 });
    const tx = acha(/Hair_00_HAIR/).material.map, hd = pos.C_Head, cm = [e.cabelo, e.cabelo2].map((k) => new T.MeshStandardMaterial({ map: tx, color: k, side: T.DoubleSide, roughness: .4 }));
    for (let i = 0; i < 15; i++) { const a = (i / 14 - .5) * 2.3, y = .13 + (i % 3) * .035 - .03 * Math.abs(a), w = .02 + (i % 2) * .008; const q = new V(Math.sin(a) * .092, hd.y + y, hd.z + .03 + Math.cos(a) * .072), dx = Math.cos(a) * w, dz = -Math.sin(a) * w; pano('C_Head', [new V(q.x - dx, q.y, q.z - dz), new V(q.x + dx, q.y, q.z + dz)], 6, .15 + (i * 7 % 5) * .028, .1, cm[i % 3 === 1 ? 1 : 0], { fio: 1, tras: .1, fina: 1 }); }
  } });
  h.fio = fio.userData.u; return h;
}
