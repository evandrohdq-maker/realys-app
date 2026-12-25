// Página de abertura do site realyz.com.br, para quem chega sem conta.
// Só no navegador (o Metro usa este arquivo na versão web). Tudo numa tela só, sem precisar rolar:
// introdução curta (rede de pontos se ligando), logo com anel girando, a Lotus no centro trocando de cor
// (dourada, roxa, verde) e as áreas do app girando em volta. Botões: criar conta, entrar e baixar o app.
import React, { useEffect, useRef, useState } from 'react';
import { Asset } from 'expo-asset';
import FRAMES from '../components/lotus/frames';

const uri = (m) => Asset.fromModule(m).uri;
const CORES = ['padrao', 'roxo', 'agro']; // dourada, roxa e verde
const IDLE = Object.fromEntries([...CORES, 'sos'].map((c) => [c, FRAMES[c].idle.map(uri)]));
const CORES_INTRO = ['sos', 'roxo', 'padrao']; // na introdução a Lotus nasce vermelha, passa a roxa e fica dourada
const HALO = uri(require('../../assets/lotus/light_halo.webp'));
const MARCA = uri(require('../../assets/logo-leao.png')); // logo do Leão de Judá
const SOM = uri(require('../../assets/sons/intro-universo.m4a')); // brilho cósmico curto da introdução
// APK servido pelo próprio servidor do Realyz (funciona com o repositório privado).
const APK = 'https://api.realyz.com.br/baixar/realyz.apk';

const FRASES = [
  ['Compre ', 'sem sair de casa.'],
  ['Contrate ', 'quem está perto.'],
  ['Peça à Lotus, ', 'ela encontra.'],
  ['Ouça, assista, ', 'converse.'],
  ['Venda ', 'para a cidade inteira.'],
];

const ICONES = {
  Loja: '<path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6a3 3 0 016 0v2"/>',
  Comida: '<path d="M4 11h16a8 8 0 01-16 0z"/><path d="M8 7c0-2 2-2 2-4M13 7c0-2 2-2 2-4"/>',
  'Serviços': '<path d="M14.7 6.3a4 4 0 00-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 005.4-5.4l-2.5 2.5-2.5-2.5z"/>',
  'Músicas': '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  'Ao vivo': '<circle cx="12" cy="12" r="3"/><path d="M6.3 6.3a8 8 0 000 11.4M17.7 6.3a8 8 0 010 11.4"/>',
  Conversas: '<path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12z"/>',
};

const calmo = () => typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Rede de pontos dourados se ligando, com luzinhas correndo pelas linhas.
function Rede({ max, dens, lig, pulso, surge, className, parar, estrelas = 0 }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    let W, H, nos = [], pulsos = [], ceu = [], raf, mouse = { x: -999, y: -999 };
    const TONS = ['255,214,120', '196,160,255', '255,170,210', '150,200,255', '255,236,180'];
    const tam = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(max, (W * H) / dens));
      ceu = Array.from({ length: Math.round((W * H) / 9000 * estrelas) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.3 + 0.4, f: Math.random() * 6.28, v: 0.6 + Math.random() * 1.6, c: TONS[(Math.random() * TONS.length) | 0], cruz: Math.random() < 0.06 }));
      nos = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35, r: Math.random() * 1.6 + 1.1, v: surge ? 0 : 1 }));
    };
    const mm = (e) => { mouse = { x: e.clientX, y: e.clientY }; };
    tam();
    window.addEventListener('resize', tam);
    window.addEventListener('mousemove', mm);
    const quadro = (t = 0) => {
      ctx.clearRect(0, 0, W, H);
      // céu de galáxia: estrelinhas coloridas piscando
      for (const e of ceu) {
        const a = 0.35 + 0.65 * Math.abs(Math.sin(e.f + (t / 1000) * e.v));
        ctx.fillStyle = `rgba(${e.c},${a})`;
        ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, 7); ctx.fill();
        if (e.cruz) {
          ctx.strokeStyle = `rgba(${e.c},${a * 0.7})`; ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.moveTo(e.x - 6 * a, e.y); ctx.lineTo(e.x + 6 * a, e.y); ctx.moveTo(e.x, e.y - 6 * a); ctx.lineTo(e.x, e.y + 6 * a); ctx.stroke();
        }
      }
      for (const p of nos) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;
        const dx = mouse.x - p.x, dy = mouse.y - p.y;
        if (Math.hypot(dx, dy) < 160) { p.x += dx * 0.004; p.y += dy * 0.004; }
        if (p.v < 1) p.v = Math.min(1, p.v + surge);
      }
      for (let i = 0; i < nos.length; i++) {
        const a = nos[i];
        for (let j = i + 1; j < nos.length; j++) {
          const b = nos[j], d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < lig) {
            ctx.strokeStyle = `rgba(190,148,60,${(1 - d / lig) * 0.36 * Math.min(a.v, b.v)})`;
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
            if (Math.random() < pulso) pulsos.push({ a, b, t: 0 });
          }
        }
      }
      pulsos = pulsos.filter((p) => p.t <= 1);
      for (const p of pulsos) {
        p.t += 0.025;
        const x = p.a.x + (p.b.x - p.a.x) * p.t, y = p.a.y + (p.b.y - p.a.y) * p.t;
        const g = ctx.createRadialGradient(x, y, 0, x, y, 7);
        g.addColorStop(0, 'rgba(255,236,170,1)'); g.addColorStop(1, 'rgba(232,196,99,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill();
      }
      for (const p of nos) {
        ctx.fillStyle = `rgba(176,134,48,${0.75 * p.v})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
      }
      if (!parar || !parar()) raf = requestAnimationFrame(quadro);
    };
    if (calmo()) { surge = 0; nos.forEach((p) => (p.v = 1)); }
    quadro();
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', tam); window.removeEventListener('mousemove', mm); };
  }, []);
  return <canvas ref={ref} className={className} aria-hidden="true" />;
}


// Universo da introdução: uma galáxia espiral só, girando devagar no meio, estrelas piscando,
// ligações entre estrelas acendendo e apagando (constelações) e nebulosas. Cada galáxia é desenhada uma vez numa tela pequena e depois só gira (leve para o computador).
function Universo({ parar }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return undefined;
    const ctx = cv.getContext('2d');
    let W, H, raf, galaxias = [], estrelas = [], nos = [], ligacoes = [];
    const CORES = [[255, 214, 140], [180, 150, 255], [255, 150, 210], [140, 200, 255], [255, 236, 200]];
    const galaxia = (r, cor, braços, inclina, semNucleo) => {
      const g = document.createElement('canvas');
      g.width = g.height = r * 2;
      const c = g.getContext('2d');
      const nucleo = c.createRadialGradient(r, r, 0, r, r, r * 0.35);
      nucleo.addColorStop(0, 'rgba(255,250,235,0.95)'); nucleo.addColorStop(0.4, `rgba(${cor},0.45)`); nucleo.addColorStop(1, `rgba(${cor},0)`);
      if (!semNucleo) { c.fillStyle = nucleo; c.beginPath(); c.arc(r, r, r * 0.35, 0, 7); c.fill(); }
      const n = Math.round(r * 24);
      for (let i = 0; i < n; i++) {
        const b = i % braços;
        const d = Math.pow(Math.random(), 0.7) * r * 0.95;
        const a = (b / braços) * Math.PI * 2 + (d / r) * 3.4 + (Math.random() - 0.5) * (1.1 - (d / r) * 0.5);
        const x = r + Math.cos(a) * d, y = r + Math.sin(a) * d * inclina;
        const alfa = Math.min(1, (1 - d / r) * 1.1 * (0.3 + Math.random()));
        const sorte = Math.random();
        c.fillStyle = sorte < 0.22 ? `rgba(255,255,255,${alfa})` : sorte < 0.5 ? `rgba(190,160,255,${alfa})` : `rgba(${cor},${alfa})`;
        c.fillRect(x, y, Math.random() < 0.1 ? 1.6 : 1, Math.random() < 0.1 ? 1.6 : 1);
      }
      return g;
    };
    const tam = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const area = W * H;
      estrelas = Array.from({ length: Math.round(area / 1400) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.1 + 0.2, f: Math.random() * 6.3, v: 0.5 + Math.random() * 2, c: CORES[(Math.random() * CORES.length) | 0] }));
      const r = Math.min(W, H) * 0.46;
      galaxias = [{
        // a Lotus é o centro da galáxia: os braços saem dela (sem o miolo de luz, que é a própria flor)
        img: galaxia(Math.round(r), '240,200,110', 2, 0.55, true), x: W * 0.5, y: H * 0.42, r, a: 0, va: 0.035, inc: -0.4,
      }];
      // estrelas que se ligam: cada uma com as 2 vizinhas mais perto; a ligação acende e apaga
      nos = Array.from({ length: Math.round(Math.min(70, area / 16000)) }, () => ({ x: Math.random() * W, y: Math.random() * H, f: Math.random() * 6.3, c: CORES[(Math.random() * CORES.length) | 0] }));
      ligacoes = [];
      nos.forEach((a, i) => {
        nos.map((b, j) => [j, Math.hypot(a.x - b.x, a.y - b.y)]).filter(([j]) => j !== i).sort((x, y) => x[1] - y[1]).slice(0, 2)
          .forEach(([j, d]) => { if (d < Math.min(W, H) * 0.28 && !ligacoes.some((l) => l.a === j && l.b === i)) ligacoes.push({ a: i, b: j, f: Math.random() * 6.3, v: 0.6 + Math.random() * 1.2 }); });
      });
    };
    tam();
    window.addEventListener('resize', tam);
    const quadro = (t = 0) => {
      const fundo = ctx.createRadialGradient(W * 0.6, H * 0.45, 0, W * 0.6, H * 0.45, Math.max(W, H) * 0.8);
      fundo.addColorStop(0, '#1A1440'); fundo.addColorStop(0.45, '#0C0B26'); fundo.addColorStop(1, '#04040D');
      ctx.fillStyle = fundo; ctx.fillRect(0, 0, W, H);
      // nebulosas
      [[0.18, 0.25, 'rgba(150,90,255,0.16)'], [0.82, 0.7, 'rgba(255,120,190,0.12)'], [0.45, 0.85, 'rgba(90,170,255,0.12)'], [0.7, 0.2, 'rgba(255,200,120,0.10)']].forEach(([x, y, c], i) => {
        const px = W * x + Math.sin(t / 9000 + i) * 30, py = H * y + Math.cos(t / 11000 + i) * 20, rr = Math.max(W, H) * 0.35;
        const g = ctx.createRadialGradient(px, py, 0, px, py, rr);
        g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      });
      for (const e of estrelas) {
        ctx.fillStyle = `rgba(${e.c},${0.3 + 0.7 * Math.abs(Math.sin(e.f + (t / 1000) * e.v))})`;
        ctx.fillRect(e.x, e.y, e.r * 2, e.r * 2);
      }
      // ligações entre estrelas, piscando
      const seg = t / 1000;
      ctx.lineWidth = 1;
      for (const l of ligacoes) {
        const a = nos[l.a], b = nos[l.b];
        const al = Math.pow(Math.max(0, Math.sin(l.f + seg * l.v)), 3) * 0.7;
        if (al < 0.02) continue;
        ctx.strokeStyle = `rgba(240,207,122,${al})`;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      for (const n of nos) {
        const al = 0.45 + 0.55 * Math.abs(Math.sin(n.f + seg * 1.3));
        const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, 6);
        g.addColorStop(0, `rgba(255,255,255,${al})`); g.addColorStop(0.3, `rgba(${n.c},${al * 0.8})`); g.addColorStop(1, `rgba(${n.c},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(n.x, n.y, 6, 0, 7); ctx.fill();
      }
      ctx.globalCompositeOperation = 'lighter';
      for (const g of galaxias) {
        ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(g.inc); ctx.rotate(g.a + (t / 1000) * g.va);
        ctx.drawImage(g.img, -g.r, -g.r);
        ctx.restore();
      }
      ctx.globalCompositeOperation = 'source-over';
      if (!parar || !parar()) raf = requestAnimationFrame(quadro);
    };
    raf = requestAnimationFrame(quadro);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', tam); };
  }, []);
  return <canvas ref={ref} aria-hidden="true" />;
}

// A Lotus no centro da galáxia, na introdução (dourada, respirando, com luz em volta).
function LotusIntro() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (calmo()) return undefined;
    let j = 0, dir = 1;
    const t = setInterval(() => { j += dir; if (j === IDLE.padrao.length - 1 || j === 0) dir = -dir; setI(j); }, 170);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="rz-intro-lotus" aria-hidden="true">
      <img className="rz-halo" src={HALO} alt="" />
      {CORES_INTRO.map((c, k) => <img key={c} className={'rz-ic' + k} src={IDLE[c][i]} alt="" />)}
    </div>
  );
}

// A Lotus 3D respirando; a cor troca devagar: dourada → roxa → dourada → verde.
function Lotus() {
  const [i, setI] = useState(0);
  useEffect(() => {
    CORES.forEach((c) => IDLE[c].forEach((s) => { const im = new window.Image(); im.src = s; }));
    if (calmo()) return;
    let j = 0, dir = 1;
    const t = setInterval(() => {
      j += dir;
      if (j === IDLE.padrao.length - 1 || j === 0) dir = -dir;
      setI(j);
    }, 170);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="rz-flor">
      <img className="rz-halo" src={HALO} alt="" />
      {CORES.map((c) => <img key={c} className={'rz-cor rz-' + c} src={IDLE[c][i]} alt="" />)}
    </div>
  );
}

// Áreas do app girando em volta da Lotus (os chips ficam sempre de pé).
function Orbita() {
  const ref = useRef(null);
  useEffect(() => {
    const els = ref.current ? [...ref.current.children] : [];
    if (calmo()) return;
    let raf;
    const gira = (t) => {
      const d = (t / 60000) * Math.PI * 2;
      els.forEach((el, k) => {
        const a = (k / els.length) * Math.PI * 2 - Math.PI / 2 + d;
        el.style.left = 50 + Math.cos(a) * 43 + '%';
        el.style.top = 50 + Math.sin(a) * 43 + '%';
      });
      raf = requestAnimationFrame(gira);
    };
    raf = requestAnimationFrame(gira);
    return () => cancelAnimationFrame(raf);
  }, []);
  const nomes = Object.keys(ICONES);
  return (
    <div className="rz-orbita" ref={ref}>
      {nomes.map((n, k) => {
        const a = (k / nomes.length) * Math.PI * 2 - Math.PI / 2;
        return (
          <div className="rz-no" key={n} style={{ left: 50 + Math.cos(a) * 43 + '%', top: 50 + Math.sin(a) * 43 + '%' }}>
            <div className="rz-chip">
              <div className="rz-bola"><svg viewBox="0 0 24 24" dangerouslySetInnerHTML={{ __html: ICONES[n] }} /></div>
              <small>{n}</small>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// Frase que se escreve e se apaga sozinha.
function Gira({ inicio }) {
  const [txt, setTxt] = useState('');
  const [fi, setFi] = useState(0);
  useEffect(() => {
    let vivo = true, t;
    const total = FRASES[fi][0] + FRASES[fi][1];
    let k = 0;
    const escreve = () => {
      if (!vivo) return;
      k += 1; setTxt(total.slice(0, k));
      if (k < total.length) t = setTimeout(escreve, 45);
      else t = setTimeout(apaga, 1900);
    };
    const apaga = () => {
      if (!vivo) return;
      k -= 1; setTxt(total.slice(0, Math.max(k, 0)));
      if (k > 0) t = setTimeout(apaga, 22);
      else t = setTimeout(() => vivo && setFi((x) => (x + 1) % FRASES.length), 250);
    };
    t = setTimeout(escreve, fi === 0 ? inicio : 0);
    return () => { vivo = false; clearTimeout(t); };
  }, [fi]);
  const a = FRASES[fi][0];
  return (
    <div className="rz-gira">
      {txt.length <= a.length ? txt : <>{a}<b>{txt.slice(a.length)}</b></>}
      <span className="rz-cursor" />
    </div>
  );
}

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Unbounded:wght@500;700;800&family=Manrope:wght@400;500;700&display=swap');
.rz{--ouro:#C9A24A;--ouro-vivo:#E8C463;--ouro-escuro:#9A7424;--ouro-3d:linear-gradient(175deg,#FFF6D2 0%,#FBDD83 34%,#EDB836 66%,#FBE296 100%);--tinta:#14120E;--cinza:#5B564B;
  position:relative;height:100vh;height:100dvh;overflow:hidden;font-family:Manrope,system-ui,sans-serif;color:var(--tinta);-webkit-font-smoothing:antialiased;
  background:radial-gradient(1100px 700px at 75% 45%,#fff 0%,#FFFAF0 45%,#FBF1DA 100%);display:flex;flex-direction:column}
.rz *{box-sizing:border-box}
.rz{transition:opacity .42s ease,transform .42s ease}
.rz.sai{opacity:0;transform:scale(.985);pointer-events:none}
.rz a{color:inherit}
.rz-fundo{position:absolute;inset:0;width:100%;height:100%;z-index:0}
/* galáxia clara: nuvens de nebulosa lilás, dourada, rosa e azul-céu derivando devagar */
.rz-nebulosa{position:absolute;inset:0;overflow:hidden;z-index:0;pointer-events:none}
.rz-intro .rz-nebulosa{z-index:0}
.rz-nebulosa i{position:absolute;border-radius:50%;filter:blur(60px);opacity:.55;animation:rz-deriva 28s ease-in-out infinite alternate}
.rz-nebulosa i:nth-child(1){width:52vw;height:42vw;left:-12vw;top:-14vw;background:radial-gradient(circle,rgba(190,150,255,.55),rgba(190,150,255,0) 70%)}
.rz-nebulosa i:nth-child(2){width:46vw;height:40vw;right:-8vw;top:8vh;background:radial-gradient(circle,rgba(255,206,110,.6),rgba(255,206,110,0) 70%);animation-duration:34s}
.rz-nebulosa i:nth-child(3){width:40vw;height:34vw;left:22vw;bottom:-16vw;background:radial-gradient(circle,rgba(255,160,205,.45),rgba(255,160,205,0) 70%);animation-duration:40s}
.rz-nebulosa i:nth-child(4){width:30vw;height:26vw;right:18vw;bottom:-6vw;background:radial-gradient(circle,rgba(140,195,255,.4),rgba(140,195,255,0) 70%);animation-duration:31s}
@keyframes rz-deriva{0%{transform:translate(0,0) scale(1)}100%{transform:translate(4vw,3vh) scale(1.12)}}
.rz-wrap{position:relative;z-index:2;width:100%;max-width:1200px;margin:0 auto;padding:0 clamp(16px,3vw,28px)}

/* introdução */
.rz-intro{position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;color:#FFF8E8;background:#04040D!important;
  background:radial-gradient(900px 600px at 50% 50%,#fff 0%,#FFFAF0 60%,#FBF1DA 100%);transition:opacity 1s ease,visibility 1s}
.rz-intro.sai{opacity:0;visibility:hidden}
.rz-intro canvas{position:absolute;inset:0;width:100%;height:100%}
.rz-frase{position:absolute;font:700 clamp(22px,4vw,50px)/1.12 Unbounded,sans-serif;text-align:center;padding:0 24px;
  opacity:0;transform:translateY(14px) scale(.98);filter:blur(6px);transition:all .9s cubic-bezier(.2,.7,.2,1)}
.rz-frase.on{opacity:1;transform:none;filter:none}
.rz-frase.off{opacity:0;transform:translateY(-14px);filter:blur(6px)}
.rz-dourado{background:linear-gradient(90deg,var(--ouro-escuro),var(--ouro-vivo) 40%,var(--ouro-escuro) 80%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;background-size:200% 100%;animation:rz-brilho 4s linear infinite}
.rz-intro .rz-frase{text-shadow:0 0 30px rgba(255,220,150,.35);top:66%}
.rz-intro-lotus{--t:min(26vh,34vw);position:absolute;left:calc(50% - var(--t) / 2);top:calc(42% - var(--t) / 2);width:var(--t);height:var(--t);animation:rz-lotus-in 1.6s ease-out both,rz-respira 4.5s ease-in-out 1.6s infinite}
.rz-intro-lotus img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.rz-intro-lotus .rz-halo{transform:scale(1.55);opacity:.45;filter:sepia(.6) saturate(2)}
.rz-ic0{animation:rz-ic0 6s ease-in-out both}.rz-ic1{animation:rz-ic1 6s ease-in-out both}.rz-ic2{animation:rz-ic2 6s ease-in-out both}
@keyframes rz-ic0{0%,30%{opacity:1}42%,100%{opacity:0}}
@keyframes rz-ic1{0%,30%{opacity:0}42%,62%{opacity:1}74%,100%{opacity:0}}
@keyframes rz-ic2{0%,62%{opacity:0}74%,100%{opacity:1}}
@keyframes rz-lotus-in{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:scale(1)}}
.rz-intro .rz-dourado{background:linear-gradient(90deg,#E9C76A,#FFF1C4 40%,#E9C76A 80%);-webkit-background-clip:text;background-clip:text;background-size:200% 100%}
.rz-som{position:absolute;bottom:24px;left:24px;background:rgba(255,255,255,.08);border:1px solid rgba(233,199,106,.6);color:#FFF1C4;font:600 13px Manrope;padding:8px 14px;border-radius:99px;cursor:pointer}
.rz-pular{position:absolute;bottom:24px;right:24px;background:none;border:1px solid rgba(233,199,106,.7);color:#FFF1C4;font:500 13px Manrope;padding:8px 16px;border-radius:99px;cursor:pointer}

/* topo */
.rz-top{display:flex;align-items:center;justify-content:space-between;padding-top:clamp(8px,1.8vh,18px)}
.rz-logo{position:relative;display:inline-flex;padding:8px}
.rz-logo img{height:clamp(46px,8vh,66px);width:auto;display:block;filter:drop-shadow(0 4px 10px rgba(154,116,36,.3))}
.rz-logo::before,.rz-logo::after{content:"";position:absolute;inset:0;border-radius:50%}
.rz-logo::before{border:1.5px dashed rgba(201,162,74,.6);animation:rz-roda 14s linear infinite}
.rz-logo::after{inset:-4px;border:1.5px solid transparent;border-top-color:var(--ouro-vivo);border-right-color:rgba(232,196,99,.4);animation:rz-roda 3.5s linear infinite;filter:drop-shadow(0 0 4px rgba(232,196,99,.9))}
.rz-top nav{display:flex;gap:8px}
.rz-btn{font:700 15px/1 Manrope,sans-serif;border-radius:999px;padding:clamp(11px,1.6vh,14px) 22px;cursor:pointer;border:1.5px solid transparent;text-decoration:none;display:inline-block;white-space:nowrap;transition:transform .2s,box-shadow .2s}
.rz-btn:focus-visible{outline:3px solid var(--ouro-vivo);outline-offset:3px}
.rz-btn.ouro{background:var(--ouro-3d);color:#000;box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 6px 18px -8px rgba(150,110,40,.6)}
.rz-btn.ouro:hover{transform:translateY(-2px)}
.rz-btn.linha{border-color:#E2D3AD;color:var(--tinta);background:rgba(255,255,255,.7)}
.rz-btn.linha:hover{border-color:var(--ouro);transform:translateY(-2px)}
.rz-btn.pequeno{padding:9px 16px;font-size:13px}

/* centro da página */
.rz-meio{flex:1;min-height:0;display:flex;align-items:center}
.rz-meio .rz-wrap{display:grid;grid-template-columns:1.05fr 1fr;gap:clamp(12px,3vw,36px);align-items:center}
.rz-selo{display:inline-flex;align-items:center;gap:8px;font:700 11px Manrope;letter-spacing:.14em;text-transform:uppercase;color:var(--ouro-escuro);
  background:rgba(255,255,255,.75);border:1px solid #ECDCB4;padding:7px 12px;border-radius:99px}
.rz-ponto{width:7px;height:7px;border-radius:50%;background:var(--ouro-vivo);animation:rz-pulso 1.8s infinite}
.rz h1{font:800 clamp(28px,min(4vw,6.6vh),56px)/1.02 Unbounded,sans-serif;letter-spacing:-.02em;margin:clamp(10px,2vh,18px) 0 clamp(8px,1.6vh,14px)}
.rz h1 .rz-dourado{display:block}
.rz-gira{font:500 clamp(14px,min(1.6vw,2.4vh),19px) Unbounded,sans-serif;color:var(--cinza);min-height:1.5em;margin-bottom:clamp(8px,1.6vh,14px)}
.rz-gira b{color:var(--tinta);font-weight:700}
.rz-cursor{display:inline-block;width:2px;height:1em;background:var(--ouro);vertical-align:-3px;margin-left:3px;animation:rz-pisca 1s steps(1) infinite}
.rz-sub{font-size:clamp(14px,min(1.25vw,2.1vh),17px);line-height:1.55;color:var(--cinza);max-width:30em;margin:0}
.rz-acoes{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:clamp(14px,2.8vh,26px)}

/* botões da entrada */
.rz-cta{position:relative;border:0;padding:3px;border-radius:999px;cursor:pointer;overflow:hidden;background:#F6D36E;isolation:isolate;
  box-shadow:0 18px 40px -14px rgba(226,160,20,.85),0 4px 14px -4px rgba(150,100,255,.35);transition:transform .25s cubic-bezier(.2,.8,.2,1),box-shadow .25s}
.rz-cta-luz{position:absolute;left:50%;top:50%;width:150%;aspect-ratio:1;translate:-50% -50%;z-index:-1;
  background:conic-gradient(from 0deg,#FFE08A,#fff 8%,#B48CFF 16%,#FFE08A 30%,#F0B429 60%,#fff 72%,#7FD8FF 80%,#FFE08A);animation:rz-roda 4.5s linear infinite}
.rz-cta-corpo{position:relative;display:flex;align-items:center;gap:14px;padding:7px 7px 7px 26px;border-radius:999px;overflow:hidden;
  font:800 clamp(15px,2vh,17px)/1 Manrope,sans-serif;color:#1A1200;white-space:nowrap;
  background:linear-gradient(175deg,#FFF6D2 0%,#FBDD83 34%,#EDB836 66%,#FBE296 100%);box-shadow:inset 0 1px 0 #fff,inset 0 -2px 6px rgba(160,95,0,.25)}
.rz-cta-corpo::after{content:"";position:absolute;top:-40%;bottom:-40%;width:54px;left:-90px;transform:rotate(18deg);background:linear-gradient(90deg,transparent,rgba(255,255,255,.95),transparent);animation:rz-passa 3.8s ease-in-out infinite}
.rz-cta i{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;color:#FFE9A8;background:linear-gradient(150deg,#5B3FD6,#24195F);box-shadow:0 6px 14px -4px rgba(60,30,180,.7),inset 0 1px 0 rgba(255,255,255,.4);transition:transform .25s}
.rz-cta i svg{width:19px;height:19px}
.rz-cta:hover{transform:translateY(-3px);box-shadow:0 26px 50px -14px rgba(226,160,20,.95),0 6px 20px -4px rgba(150,100,255,.5)}
.rz-cta:hover i{transform:translateX(2px) rotate(-8deg)}
.rz-cta:active,.rz-vidro:active,.rz-atalho:active{transform:scale(.97)}
.rz-vidro{font:700 clamp(14px,2vh,16px)/1 Manrope,sans-serif;color:var(--tinta);cursor:pointer;padding:0 24px;height:62px;border-radius:999px;white-space:nowrap;
  border:1.5px solid rgba(255,255,255,.95);background:linear-gradient(160deg,rgba(255,255,255,.92),rgba(238,230,255,.62));backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);
  box-shadow:0 0 0 1px rgba(160,130,240,.28),0 14px 30px -16px rgba(90,60,200,.55);transition:transform .25s,box-shadow .25s}
.rz-vidro:hover{transform:translateY(-3px);box-shadow:0 0 0 1px rgba(130,95,240,.6),0 20px 36px -16px rgba(90,60,200,.7)}
.rz-atalhos{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:clamp(12px,2vh,18px);max-width:470px}
.rz-atalho{display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:20px;text-decoration:none;text-align:left;min-width:0;
  border:1px solid rgba(255,255,255,.95);background:rgba(255,255,255,.66);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);box-shadow:0 12px 28px -16px rgba(80,50,190,.5);transition:transform .25s,box-shadow .25s,background .25s}
.rz-atalho i{flex:none;width:36px;height:36px;border-radius:12px;display:grid;place-items:center;color:#fff}
.rz-atalho svg{width:19px;height:19px}
.rz-atalho span{min-width:0;display:block;line-height:1.15}
.rz-atalho b{display:block;font:800 14px/1.15 Manrope,sans-serif;color:var(--tinta)}
.rz-atalho small{display:block;font:600 11.5px/1.25 Manrope,sans-serif;color:var(--cinza);margin-top:2px;white-space:nowrap}
.rz-atalho.verde i{background:linear-gradient(150deg,#7BE8A8,#0E9F5B);box-shadow:0 8px 16px -6px rgba(14,159,91,.8)}
.rz-atalho.violeta i{background:linear-gradient(150deg,#B79BFF,#6A3DF0);box-shadow:0 8px 16px -6px rgba(106,61,240,.8)}
.rz-atalho.azul i{background:linear-gradient(150deg,#7FB6FF,#2F62EB);box-shadow:0 8px 16px -6px rgba(47,98,235,.8)}
.rz-atalho:hover{transform:translateY(-3px);background:#fff}
.rz-cta:focus-visible,.rz-vidro:focus-visible,.rz-atalho:focus-visible{outline:3px solid #7B5CF6;outline-offset:3px}
@keyframes rz-passa{0%,25%{left:-90px}70%,100%{left:115%}}

/* núcleo com a Lotus */
.rz-nucleo{position:relative;width:min(40vw,60vh,440px);aspect-ratio:1;justify-self:center}
.rz-anel{position:absolute;border-radius:50%;border:1.5px solid rgba(201,162,74,.4)}
.rz-a1{inset:27%;border-style:dashed;animation:rz-roda 26s linear infinite}
.rz-a2{inset:14%;border-color:rgba(201,162,74,.28);animation:rz-roda 40s linear infinite reverse}
.rz-a3{inset:3%;border-color:rgba(201,162,74,.16);border-width:1px}
.rz-a1::before,.rz-a2::before{content:"";position:absolute;top:-4px;left:50%;width:8px;height:8px;border-radius:50%;background:var(--ouro-vivo);box-shadow:0 0 12px 4px rgba(232,196,99,.8)}
.rz-flor{position:absolute;inset:31%;animation:rz-respira 4.5s ease-in-out infinite}
.rz-flor img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.rz-halo{transform:scale(1.7);opacity:.85}
.rz-cor{animation:12s infinite}
.rz-padrao{animation-name:rz-c-padrao}.rz-roxo{animation-name:rz-c-roxo;opacity:0}.rz-agro{animation-name:rz-c-agro;opacity:0}
.rz-lotus-nome{position:absolute;left:50%;bottom:19%;transform:translateX(-50%);display:flex;align-items:center;gap:7px;z-index:3;white-space:nowrap;
  background:rgba(255,255,255,.9);border:1px solid #ECD9A8;padding:5px 12px;border-radius:99px;box-shadow:0 8px 20px -10px rgba(154,116,36,.5)}
.rz-lotus-nome b{font:700 12px Unbounded;letter-spacing:.05em;animation:rz-nome 12s infinite}
.rz-lotus-nome span{font:700 9.5px Manrope;letter-spacing:.12em;text-transform:uppercase;color:var(--cinza)}
.rz-orbita{position:absolute;inset:0}
.rz-no{position:absolute;width:0;height:0}
.rz-chip{position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:4px}
.rz-bola{width:clamp(36px,6vh,46px);height:clamp(36px,6vh,46px);border-radius:50%;background:rgba(255,255,255,.92);border:1.5px solid #ECD9A8;
  box-shadow:0 8px 20px -10px rgba(154,116,36,.5);display:flex;align-items:center;justify-content:center}
.rz-bola svg{width:46%;height:46%;stroke:var(--ouro-escuro);fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.rz-chip small{font:700 9.5px Manrope;letter-spacing:.08em;text-transform:uppercase;color:var(--cinza);background:rgba(255,255,255,.8);padding:2px 7px;border-radius:99px}

/* rodapé numa linha */
.rz-pe{padding-bottom:clamp(8px,1.8vh,16px)}
.rz-pe .rz-wrap{display:flex;justify-content:space-between;align-items:center;gap:8px 18px;flex-wrap:wrap;font-size:13px;color:var(--cinza)}
.rz-pe a{text-decoration:none}
.rz-pe a:hover{color:var(--tinta)}
.rz-slogan{font:700 11px Manrope;letter-spacing:.2em;text-transform:uppercase;color:#A8987A}

@keyframes rz-roda{to{transform:rotate(360deg)}}
@keyframes rz-respira{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}
@keyframes rz-brilho{to{background-position:-200% 0}}
@keyframes rz-pulso{0%{box-shadow:0 0 0 0 rgba(232,196,99,.7)}70%{box-shadow:0 0 0 9px rgba(232,196,99,0)}100%{box-shadow:0 0 0 0 rgba(232,196,99,0)}}
@keyframes rz-pisca{50%{opacity:0}}
@keyframes rz-c-padrao{0%,18%,44%,56%,90%,100%{opacity:1}24%,38%,62%,84%{opacity:0}}
@keyframes rz-c-roxo{0%,18%,44%,100%{opacity:0}24%,38%{opacity:1}}
@keyframes rz-c-agro{0%,56%,90%,100%{opacity:0}62%,84%{opacity:1}}
@keyframes rz-nome{0%,18%,44%,56%,90%,100%{color:#9A7424}24%,38%{color:#7A3CC4}62%,84%{color:#23905A}}
.rz-entra{opacity:0;transform:translateY(14px);transition:all .9s cubic-bezier(.2,.7,.2,1)}
.rz.vis .rz-entra{opacity:1;transform:none}
.rz.vis .d2{transition-delay:.15s}.rz.vis .d3{transition-delay:.3s}.rz.vis .d4{transition-delay:.45s}

/* celular e janelas estreitas: tudo empilhado, ainda numa tela só */
@media (max-width:860px){
  .rz-meio .rz-wrap{grid-template-columns:1fr;text-align:center;gap:clamp(4px,1.2vh,12px)}
  .rz-nucleo{order:-1;width:min(70vw,34vh,300px)}
  .rz-sub{margin:0 auto}
  .rz-acoes{justify-content:center}
  .rz-acoes{flex-wrap:nowrap;gap:8px}
  .rz-cta-corpo{padding:6px 6px 6px 16px;gap:9px;font-size:14.5px}.rz-cta i{width:38px;height:38px}
  .rz-vidro{padding:0 14px;height:56px;font-size:14px}
  .rz-sub{font-size:14px;line-height:1.45}
  .rz h1{font-size:clamp(24px,min(8vw,4.6vh),40px)}
  .rz-top nav .rz-btn.linha{display:none}
  .rz-chip small{font-size:8px}
  .rz-lotus-nome{bottom:17%}
  .rz-pe .rz-wrap{justify-content:center;font-size:12px}
  .rz-slogan{display:none}
  /* No celular a página cresce e rola: o "Baixar o app" e o rodapé nunca ficam um por cima do outro. */
  .rz{height:auto;min-height:100vh;min-height:100dvh;overflow-x:hidden;overflow-y:auto}
  .rz-meio{flex:1 0 auto}
  .rz-atalhos{margin-left:auto;margin-right:auto;gap:8px}
  .rz-atalho{flex-direction:column;text-align:center;gap:7px;padding:11px 4px 10px}
  .rz-pe{position:relative;z-index:2;padding-top:14px}
}
@media (max-width:860px) and (max-height:740px){.rz-sub{display:none}.rz-pe .rz-wrap{font-size:11px;gap:4px 12px}}
@media (max-height:560px){.rz{height:auto;min-height:100vh;overflow:auto}}
@media (prefers-reduced-motion:reduce){.rz *{animation:none!important;transition:none!important}}
`;

// Ícone de traço dos botões.
const Icone = ({ d }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;

export default function Landing({ onEnter }) {
  const jaViu = (() => { try { return sessionStorage.getItem('realyzIntro') === '1' || calmo(); } catch (e) { return false; } })();
  const [intro, setIntro] = useState(!jaViu);
  const [frase, setFrase] = useState(-1);
  const fim = useRef(jaViu);
  const som = useRef(null);
  const [pedeSom, setPedeSom] = useState(false); // navegador bloqueou o som automático: mostra o botão

  // Som curto da introdução. O navegador só deixa tocar sozinho se a pessoa já mexeu no site;
  // se bloquear, toca no primeiro toque/clique/tecla (ou no botão "Ativar som").
  const tocar = () => {
    const a = som.current;
    if (!a || fim.current) return;
    a.play().then(() => setPedeSom(false)).catch(() => setPedeSom(true));
  };
  const calar = () => {
    const a = som.current;
    if (!a) return;
    const t = setInterval(() => { a.volume = Math.max(0, a.volume - 0.08); if (a.volume <= 0.01) { clearInterval(t); a.pause(); } }, 60);
  };

  useEffect(() => {
    if (typeof document !== 'undefined') document.title = 'Realyz: conecte-se ao que vem aí';
    if (jaViu) return;
    try { som.current = new window.Audio(SOM); som.current.volume = 0.55; } catch (e) { som.current = null; }
    tocar();
    const primeiro = () => tocar();
    window.addEventListener('pointerdown', primeiro, { once: true });
    window.addEventListener('keydown', primeiro, { once: true });
    const ts = [
      setTimeout(() => setFrase(0), 300), setTimeout(() => setFrase(0.5), 1500),
      setTimeout(() => setFrase(1), 1900), setTimeout(() => setFrase(1.5), 3500),
      setTimeout(() => setFrase(2), 3900), setTimeout(() => acabar(false), 6000),
    ];
    return () => { ts.forEach(clearTimeout); window.removeEventListener('pointerdown', primeiro); window.removeEventListener('keydown', primeiro); };
  }, []);
  const acabar = (pulou) => {
    if (fim.current) return;
    fim.current = true;
    setIntro(false); setPedeSom(false);
    if (pulou === true) calar(); // pulou: o som some rápido; senão termina sozinho (ele já acaba suave)
    try { sessionStorage.setItem('realyzIntro', '1'); } catch (e) {}
  };
  // Saída suave para Entrar/Cadastro: a página esmaece (e o som baixa) antes de trocar de tela,
  // sem o corte seco que aparecia ao tocar em Criar conta.
  const [saindo, setSaindo] = useState(false);
  const entrar = (modo) => {
    if (saindo) return;
    setSaindo(true);
    calar();
    fim.current = true;
    try { sessionStorage.setItem('realyzIntro', '1'); } catch (e) {}
    setTimeout(() => onEnter(modo), 420);
  };
  const cls = (n) => 'rz-frase' + (frase === n ? ' on' : frase === n + 0.5 || frase > n + 0.5 ? (n < 2 ? ' off' : ' on') : '');

  return (
    <div className={'rz' + (intro ? '' : ' vis') + (saindo ? ' sai' : '')}>
      <style>{CSS}</style>
      <div className="rz-nebulosa" aria-hidden="true"><i /><i /><i /><i /></div>
      <Rede className="rz-fundo" max={70} dens={22000} lig={130} pulso={0.0008} surge={0} estrelas={1} />

      {!jaViu ? (
        <div className={'rz-intro' + (intro ? '' : ' sai')} aria-hidden={!intro}>
          <Universo parar={() => fim.current} />
          <LotusIntro />
          <div className={cls(0)}>Conecte-se <span className="rz-dourado">conosco.</span></div>
          <div className={cls(1)}>Seu mundo nos <span className="rz-dourado">negócios</span></div>
          <div className={cls(2)}>começa <span className="rz-dourado">aqui.</span></div>
          {pedeSom ? <button className="rz-som" onClick={(e) => { e.stopPropagation(); tocar(); }}>🔊 Ativar som</button> : null}
          <button className="rz-pular" onClick={() => acabar(true)}>Pular</button>
        </div>
      ) : null}

      <header className="rz-wrap rz-top">
        <span className="rz-logo"><img src={MARCA} alt="Realyz" /></span>
        <nav>
          <button className="rz-btn linha pequeno" onClick={() => entrar('entrar')}>Entrar</button>
          <button className="rz-btn ouro pequeno" onClick={() => entrar('cadastro')}>Criar conta</button>
        </nav>
      </header>

      <main className="rz-meio">
        <div className="rz-wrap">
          <section>
            <div className="rz-selo rz-entra"><span className="rz-ponto" />Algo novo está chegando</div>
            <h1 className="rz-entra d2">Conecte-se ao que<span className="rz-dourado">vem aí.</span></h1>
            <div className="rz-entra d3"><Gira inicio={jaViu ? 600 : 6600} /></div>
            <p className="rz-sub rz-entra d3">Uma rede que junta quem compra, quem vende, quem cria e quem resolve, com a Lotus, nossa inteligência artificial, pronta para achar tudo para você. Quem entra agora descobre primeiro.</p>
            <div className="rz-acoes rz-entra d4">
              {/* Botão principal: ouro metálico com um fio de luz correndo na borda. */}
              <button className="rz-cta" onClick={() => entrar('cadastro')}>
                <span className="rz-cta-luz" aria-hidden="true" />
                <span className="rz-cta-corpo">
                  <span>Quero entrar primeiro</span>
                  <i aria-hidden="true"><Icone d="M5 12h14M13 6l6 6-6 6" /></i>
                </span>
              </button>
              <button className="rz-vidro" onClick={() => entrar('entrar')}>Já tenho conta</button>
            </div>
            {/* Três atalhos iguais: app, empresa (CNPJ) e entregas/corridas. */}
            <nav className="rz-atalhos rz-entra d4" aria-label="Outras formas de entrar no Realyz">
              <a className="rz-atalho verde" href={APK}>
                <i aria-hidden="true"><Icone d="M12 4v11M7 11l5 5 5-5M5 20h14" /></i>
                <span><b>Baixar</b><small>App Android</small></span>
              </a>
              <a className="rz-atalho violeta" href="/pioneiro.html">
                <i aria-hidden="true"><Icone d="M4 21V6l8-3v18M12 9l8 3v9M2 21h20M7 9h2M7 13h2M7 17h2M15 14h2M15 18h2" /></i>
                <span><b>CNPJ</b><small>Cadastre-se</small></span>
              </a>
              <a className="rz-atalho azul" href="/entregador.html">
                <i aria-hidden="true"><Icone d="M5 17a2 2 0 104 0 2 2 0 10-4 0M15 17a2 2 0 104 0 2 2 0 10-4 0M9 17h6M3 17V8l2-3h9l3 5 4 2v5h-2M5 17H3M4 10h13" /></i>
                <span><b>Motorista</b><small>e motoboy</small></span>
              </a>
            </nav>
          </section>

          <section className="rz-nucleo rz-entra d2" aria-hidden="true">
            <div className="rz-anel rz-a3" />
            <div className="rz-anel rz-a2" />
            <div className="rz-anel rz-a1" />
            <Lotus />
            <div className="rz-lotus-nome"><b>Lotus</b><span>IA integrada</span></div>
            <Orbita />
          </section>
        </div>
      </main>

      <footer className="rz-pe">
        <div className="rz-wrap">
          <span className="rz-slogan">Pessoas reais · Negócios reais</span>
          <span><a href="/termos.html">Termos</a>{'  ·  '}<a href="/privacidade.html">Privacidade</a></span>
        </div>
      </footer>
    </div>
  );
}
