// A AURA NA TERRA (Evandro, 02/01/2027, 11h17 e 11h18): nada de bolha. Chamas de energia sobem do corpo, um facho vai até o céu e a energia que desce de lá entra no herói.
// No mar continua a que envolve o corpo (auraMar, em mar9.js). Uma só serve para a aura da tecla V, a da fusão com a fera (fusao9.js) e a dos companheiros.
import * as T from 'three';
const RU = 'float h7(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float n7(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h7(i),h7(i+vec2(1,0)),f.x),mix(h7(i+vec2(0,1)),h7(i+vec2(1,1)),f.x),f.y);}';
// folha que gira só na vertical, sempre de frente para a câmera
const VF = 'uniform float zz;varying vec2 q;void main(){q=position.xy;vec3 o=modelMatrix[3].xyz,f=cameraPosition-o;f.y=0.;f=normalize(f);vec3 r=vec3(f.z,0.,-f.x);float s=length(modelMatrix[0].xyz);gl_Position=projectionMatrix*viewMatrix*vec4(o+r*position.x*s+vec3(0.,position.y*s,0.)+f*zz,1.);}';
/** labareda: línguas que nascem nos pés, abrem nos ombros e se soltam em pontas lá em cima. Vazada na frente do corpo */
const FF = `uniform float t,a,j,den;uniform vec3 c1,c2;varying vec2 q;${RU}
void main(){vec2 p=q;float y=max(p.y,0.);p.x+=(n7(vec2(y*1.5-t*3.6,j))-.5)*.42*smoothstep(.2,2.6,y)+(n7(vec2(y*4.6-t*8.,j+4.))-.5)*.13*smoothstep(.1,1.,y);float m=-9.;
for(int i=0;i<9;i++){float k=float(i)-4.;float h=(4.1-abs(k)*.5)*(.66+.55*n7(vec2(t*2.7+float(i)*7.3,j+float(i))));float c=k*.2*(.62+.5*smoothstep(0.,1.2,y)-.22*smoothstep(1.6,3.6,y));float w=.34*(1.-pow(min(1.,y/h),1.2));m=max(m,w-abs(p.x-c)-step(h,y)*(y-h));}
m-=max(0.,.2-p.y)*1.2;float de=smoothstep(-.02,.05,m),be=de*exp(-max(m,0.)*6.),fo=(1.-de)*exp(min(m,0.)*6.)*.5;
float ri=n7(vec2(p.x*9.+j,y*1.1-t*5.6));ri=smoothstep(.5,.92,ri)*de;float solta=smoothstep(.72,.9,n7(vec2(p.x*5.+j,y*2.2-t*4.4)))*smoothstep(2.2,3.2,y)*smoothstep(4.9,3.6,y)*smoothstep(1.3,.3,abs(p.x));
float b=smoothstep(-.1,.25,q.y)*smoothstep(5.,4.,q.y)*smoothstep(2.1,1.5,abs(q.x));float o=(be*.95+fo+ri*.55+de*.13+solta*.7)*b*a*den;vec3 c=mix(c1,c2,clamp(be*be*1.1+ri*.4,0.,1.));gl_FragColor=vec4(c*o*1.3,o);
#include <colorspace_fragment>
}`;
/** facho: riscos que sobem por fora e riscos finos e claros que descem pelo meio, até o herói */
const VC = 'varying vec2 u;varying float e;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);e=abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));gl_Position=projectionMatrix*p;}';
const FC = `uniform float t,a,d;uniform vec3 c1,c2;varying vec2 u;varying float e;${RU}
void main(){float g=u.x*6.2832,y=u.y*26.;vec2 k=vec2(cos(g),sin(g));float s=d>0.?n7(vec2(u.x*26.,y*.22-t*2.6)):n7(vec2(u.x*16.,y*.16+t*3.6));s*=.55+.45*n7(k*3.+vec2(t*.3,y*.1));float r=smoothstep(d>0.?.42:.5,.86,s);float q=d>0.?smoothstep(0.,.05,u.y)*pow(1.-u.y,1.5):smoothstep(.055,.13,u.y)*pow(1.-u.y,.8);float o=(r*.85+(d>0.?.05:.1))*q*smoothstep(0.,.55,e)*a;gl_FragColor=vec4(mix(c1,c2,r*.6+(d>0.?0.:.3))*o*1.25,o);
#include <colorspace_fragment>
}`;
const FG = `uniform float t,a;uniform vec3 c1,c2;varying vec2 u;varying float e;${RU}
void main(){vec2 p=u*2.-1.;float r=length(p),g=atan(p.y,p.x);if(r>1.)discard;float on=0.;for(int i=0;i<3;i++){float q=fract(t*.7+float(i)/3.);on+=smoothstep(.05,0.,abs(r-q*.96))*(1.-q);}float ra=smoothstep(.6,.95,n7(vec2(g*5.,r*2.-t*2.)))*smoothstep(1.,.3,r)*smoothstep(.1,.3,r);float o=(on*.7+ra*.7+exp(-r*r*8.)*.45)*a;gl_FragColor=vec4(mix(c1,c2,on*.5)*o*1.2,o);
#include <colorspace_fragment>
}`;
let gF, gC1, gC2, gG; const tubo = (a, b) => new T.CylinderGeometry(b, a, 26, 28, 1, true).translate(0, 13, 0);
export function auraTerra(cor) { gF ||= new T.PlaneGeometry(4.4, 5.2).translate(0, 2.45, 0); gC1 ||= tubo(.95, 2.3); gC2 ||= tubo(.34, .95); gG ||= new T.PlaneGeometry(2, 2).rotateX(-1.5708);
  const t = { value: Math.random() * 20 }, a = { value: 0 }, af = { value: 0 }, c1 = { value: new T.Color(cor) }, c2 = { value: new T.Color(0xffffff) }, alvo = new T.Color(cor), br = new T.Color(0xffffff), m = (vs, fs, u) => new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { t, a, c1, c2, ...u }, vertexShader: vs, fragmentShader: fs });
  const g = new T.Group, l = [new T.Mesh(gF, m(VF, FF, { j: { value: 1.3 }, zz: { value: -.35 }, den: { value: .95 } })), new T.Mesh(gF, m(VF, FF, { j: { value: 7.7 }, zz: { value: .5 }, den: { value: .2 } })), new T.Mesh(gC1, m(VC, FC, { d: { value: 1 }, a: af })), new T.Mesh(gC2, m(VC, FC, { d: { value: -1 }, a: af })), new T.Mesh(gG, m(VC, FG, {}))]; l[1].scale.setScalar(.9); l[4].scale.setScalar(1.9); l[4].position.y = .08; l.forEach((o, i) => { o.frustumCulled = false; o.renderOrder = 6 + i % 4; o.userData.fica = true; g.add(o); }); g.visible = false; g.userData.fica = true; let v = 0, est = 0;
  /** d = tempo, on = acesa, lugar, k = tamanho do herói, perto = quanto o facho aparece (0 a 1) */
  g.vai = (d, on, x, y, z, k = 1, facho = 1) => { if (on && v < .02) est = 1; v += ((on ? 1 : 0) - v) * Math.min(1, d * (on ? 6 : 4)); est = Math.max(0, est - d * 1.1); g.visible = v > .02; if (!g.visible) return; t.value += d; a.value = v * (1 + est * .6); af.value = v * facho * (.5 + est * 1.1); c1.value.lerp(alvo, Math.min(1, d * 5)); c2.value.copy(c1.value).lerp(br, .72); g.position.set(x, y, z); g.scale.setScalar(k * (.7 + .3 * v) * (1 + est * .35)); l[2].scale.y = l[3].scale.y = 1 / g.scale.y; };
  g.cor9 = (c) => alvo.set(c); g.fim = () => { l.forEach((o) => o.material.dispose()); g.removeFromParent(); }; return g; }
