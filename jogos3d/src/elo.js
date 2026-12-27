// Corrente que suga a vida: fitas de luz que ligam o herói aos inimigos, com a vida correndo de volta para ele. Usada no Lendas e no Ascensão.
import * as T from 'three';
const N = 18, VS = 'attribute vec2 q;varying vec2 u;void main(){u=q;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const FS = 'varying vec2 u;uniform vec3 c;uniform float t,a,L;void main(){float m=clamp(1.-abs(u.y),0.,1.),x=u.x*L;float g=fract(x*.9+t*2.6);float p=smoothstep(0.,.25,g)*smoothstep(1.,.45,g);float b=pow(m,3.)*(.55+p*1.6);vec3 k=mix(c,vec3(1.),pow(m,9.)*p*.45);gl_FragColor=vec4(k*b*.95,min(1.,b)*a);}';
const A = new T.Vector3, B = new T.Vector3, D = new T.Vector3, L = new T.Vector3, C = new T.Vector3, P = new T.Vector3, UP = new T.Vector3(0, 1, 0);
/** cria um elo; chame move(de, para, tempo, força de 0 a 1, câmera) a cada quadro. de e para = [x, y, z]; a vida corre de "para" até "de" */
export function criaElo(cor) {
  const g = new T.Group, fitas = [[.34, .5, 0], [.15, .75, 2.1], [.15, .75, 4.2]].map(([larg, onda, fase]) => {
    const b = new T.BufferGeometry, p = new Float32Array((N + 1) * 6), q = [], ix = []; for (let i = 0; i <= N; i++) { q.push(i / N, -1, i / N, 1); if (i < N) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    b.setAttribute('position', new T.BufferAttribute(p, 3)); b.setAttribute('q', new T.Float32BufferAttribute(q, 2)); b.setIndex(ix);
    const m = new T.Mesh(b, new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { c: { value: new T.Color(cor) }, t: { value: 0 }, a: { value: 1 }, L: { value: 1 } }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })); m.frustumCulled = false; m.renderOrder = 4; g.add(m); return { m, p, larg, onda, fase }; });
  g.move = (de, para, t, f, cam) => { A.set(...de); B.set(...para); D.subVectors(B, A); const comp = D.length() || .01; L.crossVectors(D, UP).normalize();
    for (const { m, p, larg, onda, fase } of fitas) { const u = m.material.uniforms; u.t.value = t; u.a.value = f; u.L.value = comp;
      for (let i = 0; i <= N; i++) { const k = i / N, s = Math.sin(k * Math.PI), w = k * comp * 1.5 + t * 7 + fase; P.lerpVectors(A, B, k).addScaledVector(L, Math.sin(w) * onda * .5 * s); P.y += Math.cos(w * .9) * onda * .35 * s + s * .25; C.subVectors(cam.position, P).cross(D).normalize().multiplyScalar(larg * (.55 + .45 * s) * f); p.set([P.x - C.x, P.y - C.y, P.z - C.z, P.x + C.x, P.y + C.y, P.z + C.z], i * 6); } m.geometry.attributes.position.needsUpdate = true; } };
  return g;
}
