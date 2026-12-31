// Aura de ki do Paladino (Evandro, 31/12/2026, no lugar das asas de luz): energia que sobe em volta do corpo, chão marcado, pedrinhas que levantam e estalos de luz. O herói fica sempre à vista.
import * as T from 'three';
const S = Math.sin, C = Math.cos, R = Math.random;
const RU = 'float h7(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n7(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h7(i),h7(i+vec2(1,0)),f.x),mix(h7(i+vec2(0,1)),h7(i+vec2(1,1)),f.x),f.y);}';
let gA = null, gC = null, gP = null, mP = null, gR = null;
const folha9 = () => gA || (gA = new T.PlaneGeometry(3.6, 4.1).translate(0, 1.85, 0));
// a folha gira só na vertical para ficar de frente para a câmera: a labareda contorna o corpo por qualquer lado
const VS = `uniform float zz;varying vec2 q9;void main(){q9=position.xy;vec3 o=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;vec3 f=cameraPosition-o;f.y=0.;f=normalize(f);vec3 r=vec3(f.z,0.,-f.x);float sx=length(modelMatrix[0].xyz),sy=length(modelMatrix[1].xyz);gl_Position=projectionMatrix*viewMatrix*vec4(o+r*position.x*sx+vec3(0.,position.y*sy,0.)+f*zz,1.);}`;
// sete línguas de energia juntas, cada uma subindo e descendo no seu tempo; acesas na beirada, quase nada na frente do herói
const FS = `uniform float t,j,f,d;uniform vec3 c1,c2;varying vec2 q9;${RU}
void main(){vec2 p=q9;float y=max(p.y,0.);p.x+=(n7(vec2(y*1.7-t*4.2,j))-.5)*.34*smoothstep(.2,2.6,y)+(n7(vec2(y*5.-t*9.,j+4.))-.5)*.1*smoothstep(.1,1.,y);float m=-9.;
for(int i=0;i<7;i++){float k=float(i)-3.;float h=(3.35-abs(k)*.46)*(.74+.46*n7(vec2(t*3.4+float(i)*7.3,j+float(i))));float c=k*.215*(.72+.28*smoothstep(0.,1.1,y))*(1.+.14*sin(t*2.+k));float w=.36*(1.-pow(min(1.,y/h),1.35));m=max(m,w-abs(p.x-c)-step(h,y)*(y-h));}
m-=max(0.,.16-p.y)*1.3;float de=smoothstep(-.015,.03,m);float be=de*exp(-max(m,0.)*7.5),fo=(1.-de)*exp(min(m,0.)*7.)*.5;float ri=n7(vec2(p.x*13.+j,y*1.5-t*6.5));ri=smoothstep(.52,.9,ri)*de*exp(-max(m,0.)*2.2);
float base=(.12+.88*smoothstep(0.,.55,q9.y))*smoothstep(-.12,.05,q9.y)*smoothstep(3.9,3.1,q9.y)*smoothstep(1.8,1.45,abs(q9.x));float o=(be*1.05+fo+ri*.6+de*.1)*base*f*d;vec3 c=mix(c1,c2,clamp(be*be*1.1+ri*.35,0.,1.));gl_FragColor=vec4(c*o*1.25,o);
#include <colorspace_fragment>
}`;
const FC = `uniform float t,f;uniform vec3 c1,c2;varying vec2 u9;${RU}
void main(){vec2 p=u9*2.-1.;float r=length(p),a=atan(p.y,p.x);if(r>1.)discard;float on=0.;for(int i=0;i<3;i++){float q=fract(t*.8+float(i)/3.);on+=smoothstep(.06,0.,abs(r-q*.96))*(1.-q);}float ra=smoothstep(.62,.95,n7(vec2(a*5.,r*2.-t*2.2)))*smoothstep(1.,.3,r)*smoothstep(.12,.3,r);
float ce=exp(-r*r*9.)*.5;float o=(on*.7+ra*.75+ce)*f;gl_FragColor=vec4(mix(c1,c2,on*.5)*o*1.2,o);
#include <colorspace_fragment>
}`;
const mist = (c1, c2, j, chao, zz = 0, d = 1) => new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { t: { value: j * 3 }, j: { value: j }, f: { value: 0 }, zz: { value: zz }, d: { value: d }, c1: { value: new T.Color(c1) }, c2: { value: new T.Color(c2) } }, vertexShader: chao ? 'varying vec2 u9;void main(){u9=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}' : VS, fragmentShader: chao ? FC : FS });
/** aura em volta de q por t segundos; forca 1 = o próprio Paladino, .6 = aliado abençoado; vale() diz se ainda está ativa */
export function ki9({ ef, solta, Y }, q, t, vale = () => true, forca = 1) {
  const gr = new T.Group, l = [mist(0xff8a10, 0xfff0b0, R() * 9, false, -.3, .88), mist(0xffb030, 0xffffff, R() * 9 + 3, false, .45, .17), mist(0xffa020, 0xfff2c0, 0, true)], a = new T.Mesh(folha9(), l[0]), b = new T.Mesh(folha9(), l[1]), c = new T.Mesh(gC = gC || new T.PlaneGeometry(2, 2).rotateX(-1.5708), l[2]);
  const n = forca > .8 ? 12 : 6; gP = gP || new T.DodecahedronGeometry(.04, 0); mP = mP || new T.MeshStandardMaterial({ color: 0x6a5a48, roughness: .9, emissive: 0xffa030, emissiveIntensity: .35, flatShading: true }); const pe = new T.InstancedMesh(gP, mP, n), m4 = new T.Matrix4, v = new T.Vector3, qt = new T.Quaternion, eu = new T.Euler, es = new T.Vector3;
  // estalos: risquinhos de luz que pulam em volta do corpo
  gR = gR || (() => { const p = [[0, 0, 0], [.07, .16, .02], [-.04, .27, -.02], [.06, .44, .03], [0, .6, 0]].map((z) => new T.Vector3(...z)); return new T.TubeGeometry(new T.CatmullRomCurve3(p, false, 'catmullrom', 0), 16, .011, 4); })(); const mr = new T.MeshBasicMaterial({ color: 0xfff6d8, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false }), ra = [0, 1, 2].map(() => new T.Mesh(gR, mr));
  b.scale.set(1.04, .9, 1); c.position.y = .07; c.scale.setScalar(1.75); gr.add(c, a, b, pe, ...ra); [a, b, c, pe, ...ra].forEach((o) => { o.userData.fica = true; o.frustumCulled = false; }); c.renderOrder = 1; a.renderOrder = 2; b.renderOrder = 3; let ult = -1, pas = 0;
  ef(gr, t, (o, k) => { const s = k * t, ok = vale(), en = Math.min(1, s / .22), sa = Math.min(1, (1 - k) * t / .5), f = en * sa * forca, bo = 1 + .55 * Math.max(0, 1 - s / .35); o.visible = ok; o.position.set(q.x, Y(q.x, q.z) + (q.alto || 0), q.z); for (const m of l) { m.uniforms.t.value += Math.max(0, s - pas); m.uniforms.f.value = f; } a.scale.set(bo, .55 + .45 * en + (bo - 1) * .5, bo); c.scale.setScalar(1.75 * bo);
    for (let i = 0; i < n; i++) { const p = (s * (.45 + (i % 4) * .1) + i * .37) % 1, g = i * 2.399 + s * .5, d = .75 + (i % 3) * .2; v.set(S(g) * d, p * 1.7, C(g) * d); qt.setFromEuler(eu.set(s * 3 + i, s * 2 + i, 0)); m4.compose(v, qt, es.setScalar((.5 + (i % 3) * .35) * S(p * 3.1416) * en * sa)); pe.setMatrixAt(i, m4); } pe.instanceMatrix.needsUpdate = true;
    const h = Math.floor(s * 11); if (h !== ult) { ult = h; ra.forEach((x, i) => { x.visible = R() < .5 * forca; const g = R() * 6.283, d = .42 + R() * .3; x.position.set(S(g) * d, .25 + R() * 1.3, C(g) * d); x.rotation.set(R() * 1.2 - .6, g, R() * 2 - 1); x.scale.setScalar(.6 + R() * .7); }); if (ok && h % 3 === 0) solta(q.x + (R() - .5) * .9, .2, q.z + (R() - .5) * .9, forca > .8 ? 3 : 1, 0xffd878, .8, -4); } mr.opacity = .95 * sa; pas = s;
    if (k >= 1) { l.forEach((m) => m.dispose()); mr.dispose(); pe.dispose(); } });
  return gr; }
