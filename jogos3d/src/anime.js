// O jeito de desenhar dos jogos medievais: sombra em degraus e contorno de nanquim (anime de batalha), cor de filme e céu pesado.
import * as T from 'three'; import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
let feito = false;
export function traco() { if (feito) return; feito = true; const C = T.ShaderChunk;
  // luz direta em degraus: luz, meia sombra e sombra
  C.lights_physical_pars_fragment = C.lights_physical_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );\n', 'float nl0 = saturate( dot( geometryNormal, directLight.direction ) );\n\tfloat dotNL = mix( nl0, smoothstep(.03,.12,nl0)*.42+smoothstep(.42,.52,nl0)*.4+nl0*.18, .8 );\n');
  // luz fria na borda dos corpos (não no chão)
  C.lights_fragment_end += '\n{\n#ifdef FLAT_SHADED\nvec3 nB=geometryNormal;\n#else\nvec3 nB=normalize(vNormal);\n#endif\nvec3 cimaV=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);float bo=pow(1.-saturate(dot(geometryNormal,geometryViewDir)),3.5)*(1.-smoothstep(.55,.9,dot(nB,cimaV)));reflectedLight.indirectDiffuse+=(diffuseColor.rgb*.6+.05)*vec3(.62,.74,1.)*bo*.75;}\n'; }
// contorno + cor de filme
export class Nanquim extends Pass { constructor(cam) { super(); this.cam = cam; this.u = { tx: { value: null }, pr: { value: null }, px: { value: new T.Vector2 }, nf: { value: new T.Vector2 }, forca: { value: .85 }, esp: { value: 1 }, somb: { value: new T.Color(.86, .93, 1.12) }, luz: { value: new T.Color(1.06, 1, .92) }, sat: { value: .86 }, vin: { value: .45 }, longe: { value: 60 } };
    this.q = new FullScreenQuad(new T.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 v;uniform sampler2D tx;uniform highp sampler2D pr;uniform vec2 px,nf;uniform float forca,esp,sat,vin,longe;uniform vec3 somb,luz;
float iz(vec2 p){float d=texture2D(pr,p).x;return ((nf.y-nf.x)*(1.-d)+nf.x)/(nf.x*nf.y);} // 1/distância: um plano fica reto
void main(){vec4 c=texture2D(tx,v);if(!(dot(c.rgb,vec3(1.))<1e5))c=vec4(0.,0.,0.,1.);float z=iz(v);vec2 e=px*esp;float a=iz(v+vec2(e.x,0.)),b=iz(v-vec2(e.x,0.)),d=iz(v+vec2(0.,e.y)),f=iz(v-vec2(0.,e.y));float g=iz(v+e),h=iz(v-e);
float l=max(max(z*2.-a-b,z*2.-d-f),z*2.-g-h)/z;float dist=1./z;float k=smoothstep(.035,.11,l)*(1.-smoothstep(longe*.45,longe,dist))*forca;
c.rgb=mix(c.rgb,c.rgb*vec3(.09,.07,.12),k);float y=dot(c.rgb,vec3(.299,.587,.114));c.rgb=mix(vec3(y),c.rgb,sat);c.rgb*=mix(somb,luz,smoothstep(.02,.5,y));vec2 q=v-.5;c.rgb*=1.-vin*smoothstep(.12,.62,dot(q,q)*1.5);gl_FragColor=c;}` })); }
  render(r, w, rd) { this.u.tx.value = rd.texture; this.u.pr.value = rd.depthTexture; this.u.nf.value.set(this.cam.near, this.cam.far); this.u.px.value.set(1 / rd.width, 1 / rd.height); r.setRenderTarget(this.renderToScreen ? null : w); this.q.render(r); } }
export function poeNanquim(E, op = {}) { const { comp, cam } = E; for (const a of [comp.renderTarget1, comp.renderTarget2]) { a.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType); a.depthTexture.minFilter = a.depthTexture.magFilter = T.NearestFilter; a.dispose(); } const n = E.nanquim = new Nanquim(cam); for (const k in op) { const u = n.u[k]; if (u.value && u.value.set) u.value.set(...[].concat(op[k])); else u.value = op[k]; } comp.insertPass(n, 1); const mede = comp.setSize.bind(comp); comp.setSize = (w, h) => { mede(w, h); n.u.esp.value = Math.max(1, h * comp._pixelRatio / 760); }; return n; }
// céu carregado: nuvens grossas, um rasgo de luz e montanha de névoa no horizonte
export function ceuPesado(E) { if (E.dome) E.dome.removeFromParent(); const u = { t: { value: 0 }, alto: { value: new T.Color(0x2a3350) }, baixo: { value: new T.Color(0xc9a98a) }, nuv: { value: new T.Color(0x5b5a70) }, clar: { value: new T.Color(0xffd9a8) }, sol: { value: new T.Vector3(-.45, .3, -.84).normalize() }, lua: { value: 0 } };
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 v;void main(){v=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}', fragmentShader: `varying vec3 v;uniform vec3 alto,baixo,nuv,clar,sol;uniform float t,lua;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<${matchMedia('(pointer:coarse)').matches ? 3 : 5};i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.5;}return s;}
void main(){vec3 d=normalize(v);float y=max(d.y,0.);float s=max(dot(d,sol),0.);vec3 c=mix(baixo,alto,smoothstep(0.,.5,y));c+=clar*(pow(s,6.)*.35+pow(s,60.)*.6);
if(lua>0.){float r=acos(min(1.,s));float ds=smoothstep(.105,.1,r);float cr=.75+.35*fb(d.xy*14.);c=mix(c,clar*1.5*cr,ds*lua);c+=clar*.35*exp(-r*7.)*lua;}
if(d.y>.004){vec2 p=d.xz/(d.y+.16)*.9+vec2(t*.012,t*.004);float w=fb(p+fb(p*1.7)*.8);float f=smoothstep(.34,.66,w);float l=fb(p+sol.xz*.35+fb(p*1.7)*.8);vec3 q=mix(nuv*1.25+clar*.28,nuv*.42,smoothstep(.3,.72,l+(w-.5)*.6));q+=clar*pow(s,4.)*.55*(1.-smoothstep(.5,.75,w));c=mix(c,q,f*.93*smoothstep(.004,.12,d.y));c=mix(baixo,c,smoothstep(0.,.1,d.y));}else c=baixo;
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }); const o = new T.Mesh(new T.SphereGeometry(50, 40, 24), m); o.frustumCulled = false; o.renderOrder = -10; E.dome = o; E.cena.add(o); return u; }
