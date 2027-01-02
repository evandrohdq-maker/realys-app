// Tela cheia no computador: um botão ao lado do som em todos os jogos, e a tecla V.
const d = document, pode = !matchMedia('(pointer:coarse)').matches && !window.ReactNativeWebView && (d.fullscreenEnabled || d.webkitFullscreenEnabled);
const cheia = () => d.fullscreenElement || d.webkitFullscreenElement;
export function telaCheia() { try { const p = cheia() ? (d.exitFullscreen || d.webkitExitFullscreen).call(d) : (d.documentElement.requestFullscreen || d.documentElement.webkitRequestFullscreen).call(d.documentElement); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
if (pode) {
  const B = [...d.querySelectorAll('button.som,#cvolta')].map((s) => { const b = d.createElement('button'); b.className = [...s.classList].filter((c) => c !== 'som' && c !== 'mudo').join(' '); b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path style="fill:none"/></svg>'; b.onclick = (e) => { e.stopPropagation(); telaCheia(); b.blur(); }; if (s.parentNode.classList.contains('topo')) b.style.marginLeft = 'auto'; s.before(b); return b; });
  const pinta = () => B.forEach((b) => { const c = !!cheia(); b.title = (c ? 'Sair da tela cheia' : 'Tela cheia') + (window.__semV9 ? '' : ' (V)'); b.setAttribute('aria-label', c ? 'Sair da tela cheia' : 'Tela cheia'); b.querySelector('path').setAttribute('d', c ? 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5' : 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'); });
  pinta(); for (const n of ['fullscreenchange', 'webkitfullscreenchange']) d.addEventListener(n, () => { pinta(); dispatchEvent(new Event('resize')); });
  addEventListener('keydown', (e) => { if (e.code === 'KeyV' && !window.__semV9 /* no Lendas o V é da aura */ && !e.repeat && !e.ctrlKey && !e.metaKey && !/INPUT|TEXTAREA/.test(e.target.tagName)) telaCheia(); });
}
