// FOGO E LUZ DE DENTRO DAS CASAS (Evandro, 01/01/2027, 16h45: "faz um foguinho mais realista dentro dessas casas aí, nem tem fogo. As lâmpadas também").
// Labareda que se mexe de verdade, fagulhas que sobem, brasa que pulsa e chama de vela. Tudo num desenho só por andar, sempre virado para quem olha.
import * as T from 'three';
export const tFogo9 = { value: 0 };
/** tipos: 0 = labareda, 1 = fagulha, 2 = chama de vela, 3 = clarão em volta da luz, 4 = brasa deitada */
let mat = null; const material = () => mat ||= new T.ShaderMaterial({ uniforms: { t: tFogo9 }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
  vertexShader: `attribute vec3 ce;attribute vec4 fa;varying vec2 u;varying vec2 k;uniform float t;
void main(){u=uv;k=fa.xy;vec3 c=ce;float s=length(modelMatrix[1].xyz);vec2 p=position.xy*fa.zw*s;
 if(fa.x>.5&&fa.x<1.5){float v=fract(t*(.32+.3*fract(fa.y*7.3))+fa.y);c+=vec3(sin(t*2.1+fa.y*40.)*.10*v+(fract(fa.y*13.7)-.5)*.5,v*1.05,cos(t*1.7+fa.y*31.)*.05);p*=(1.-v)*1.1;u=uv;}
 if(fa.x>3.5){gl_Position=projectionMatrix*modelViewMatrix*vec4(c+vec3(position.x*fa.z,0.,-position.y*fa.w),1.);return;}
 vec4 o=modelViewMatrix*vec4(c,1.);vec3 c9=o.xyz;vec3 cima=fa.x<.5||fa.x>1.5&&fa.x<2.5?normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz):vec3(0.,1.,0.);o.xyz+=cima*p.y+vec3(p.x,0.,0.);if(fa.x>2.5)o.z+=.12;/* o que fica colado na câmera some, como a parede e o móvel que estão na frente dela */ o.xyz=mix(c9,o.xyz,smoothstep(2.4,3.8,-c9.z));gl_Position=projectionMatrix*o;}`,
  fragmentShader: `varying vec2 u;varying vec2 k;uniform float t;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n(p)*.53+n(p*2.03+7.)*.28+n(p*4.1+3.)*.19;}
void main(){float y=u.y,x=(u.x-.5)*2.;
 if(k.x<.5){ /* a base fica presa na lenha; para cima a labareda se solta em línguas */
  float q=k.y*19.;vec2 w=vec2(x*1.5+q,y*2.1-t*1.55);float a=fb(w+vec2(0.,fb(w*1.7+q)*.8)),b=fb(vec2(x*3.4-q,y*3.6-t*2.7));
  x+=(a-.5)*1.15*y+sin(t*1.9+q+y*3.)*.10*y;float lar=(.80-.62*y)*smoothstep(-.06,.16,y);float c=1.-abs(x)/max(lar,.001);
  float d=c*1.25+(a-.5)*1.5*(.35+y)+(b-.5)*.65*y-y*y*1.05;float al=smoothstep(.02,.34,d);if(al<.01)discard;
  float q2=clamp(d*.95+(1.-y)*.18,0.,1.);vec3 co=mix(vec3(.42,.035,.004),vec3(.98,.23,.018),smoothstep(.05,.38,q2));co=mix(co,vec3(1.10,.42,.030),smoothstep(.34,.72,q2));co=mix(co,vec3(1.18,.70,.16),smoothstep(.76,1.1,q2));
  al*=.94-.35*y;gl_FragColor=vec4(co*al*.92,al*.85);
 }else if(k.x<1.5){float r=length(vec2(x,y*2.-1.));float a=1.-smoothstep(.1,1.,r);gl_FragColor=vec4(vec3(1.15,.5,.12)*a,a*.3);}
 else if(k.x<2.5){ /* vela: gota comprida, azulada embaixo, que treme de leve */
  float q=k.y*31.;x+=(n(vec2(t*1.7+q,y*1.5))-.5)*.75*y*y;float a2=n(vec2(t*3.1,q));y*=1.06+.10*a2;float lar=.60*sqrt(max(y,0.))*pow(max(1.-y,0.),.72)*1.75;float c=1.-abs(x)/max(lar,.001);float al=smoothstep(0.,.45,c);if(al<.01||y>1.)discard;
  vec3 co=mix(vec3(1.02,.36,.04),vec3(1.18,.84,.38),smoothstep(.15,.85,c));co=mix(vec3(.16,.26,.75),co,smoothstep(.02,.24,y));co=mix(co,vec3(.62,.24,.05),smoothstep(.22,.04,length(vec2(x*.8,(y-.16)*1.4)))*.55);gl_FragColor=vec4(co*al,al*.8);
 }else if(k.x<3.5){float r=length(vec2(x,y*2.-1.));float a=pow(max(1.-r,0.),2.2)*(.9+.1*n(vec2(t*3.,k.y*17.)));gl_FragColor=vec4(vec3(1.,.50,.16)*a*.30,0.);}
 else{float a=fb(u*6.+k.y)*.6+n(u*17.)*.4,p=.72+.28*sin(t*1.3+n(u*5.)*9.);float v=smoothstep(.34,.68,a)*p;float e=smoothstep(1.,.55,length(vec2(x,y*2.-1.)));vec3 co=mix(vec3(.05,.018,.012),vec3(1.05,.25,.03),v)+vec3(.25,.22,.06)*smoothstep(.72,.95,a*p);gl_FragColor=vec4(co*e,e);}
}` });
/** junta os fogos num desenho só. l = [[tipo, x, y, z, largura, altura], ...] */
export function fogos9(l) { const P = [], U = [], C = [], F = [], I = []; l.forEach(([tp, x, y, z, w, a], i) => { const b = i * 4, sobe = tp === 0 || tp === 2, y0 = sobe ? 0 : -.5; for (const [p, q] of [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]]) { P.push(p, q + y0, 0); U.push(p + .5, q); C.push(x, y, z); F.push(tp, (i * .618 + x * .37 + z * .71 + 50) % 1, w, a); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); });
  const g = new T.BufferGeometry; g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('ce', new T.Float32BufferAttribute(C, 3)); g.setAttribute('fa', new T.Float32BufferAttribute(F, 4)); g.setIndex(I); const o = new T.Mesh(g, material()); o.frustumCulled = false; o.renderOrder = 4; o.userData.fogo9 = 1; return o; }
/** lareira acesa: três labaredas, brasa no chão e fagulhas. k = tamanho */
export const lareira9 = (x, y, z, k = 1) => [[3, x, y + .42 * k, z, 2.3 * k, 1.7 * k], [4, x, y + .02, z, 1 * k, .46 * k], [0, x - .2 * k, y, z - .05, .5 * k, .55 * k], [0, x + .21 * k, y, z - .03, .48 * k, .5 * k], [0, x, y, z + .02, .74 * k, .8 * k], ...Array.from({ length: 9 }, () => [1, x, y + .2, z + .05, .03 * k, .03 * k])];
/** chama de vela; br = 1 põe também o clarão em volta */
export const chama9 = (x, y, z, k = 1, br = 0) => [[2, x, y, z, .07 * k, .15 * k], ...br ? [[3, x, y + .07 * k, z, 1.1 * br, 1.1 * br]] : []];
