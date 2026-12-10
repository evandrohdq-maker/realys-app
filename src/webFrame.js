// Site no navegador. No computador (tela larga) o app ganha menu lateral e coluna da direita
// (src/web/DeskShell.js); as telas do app ficam numa coluna central e calculam a largura por ela.
// No celular (navegador estreito) e no APK nada muda.
import { Platform, Dimensions } from 'react-native';

export const DESK_MIN = 1000; // a partir daqui: menu lateral
export const RAIL_MIN = 1320; // a partir daqui: também a coluna da direita
export const CONTENT_MAX = 760; // largura máxima das telas do app no computador

export const realWidth = () => (Platform.OS === 'web' && typeof window !== 'undefined' ? window.innerWidth : Dimensions.get('window').width);

if (Platform.OS === 'web') {
  const get = Dimensions.get.bind(Dimensions);
  Dimensions.get = (dim) => {
    const d = get(dim);
    return d && d.width > CONTENT_MAX ? { ...d, width: CONTENT_MAX } : d;
  };
  if (typeof document !== 'undefined') {
    const s = document.createElement('style');
    // Rola com a roda do mouse e arrastando, mas sem mostrar a barra de rolagem.
    s.textContent = 'html,body{background:#F1EBDD;} body{overscroll-behavior:none;} *{scrollbar-width:none;-ms-overflow-style:none;} *::-webkit-scrollbar{display:none;width:0;height:0;}' +
      // Sem o quadrado preto do navegador em volta do que foi clicado. Quem navega pelo teclado (Tab)
      // vê um contorno dourado suave.
      ' body:not(.rz-kb) *{outline:none !important;} body.rz-kb *:focus{outline:2px solid rgba(226,182,73,.8) !important;outline-offset:2px;border-radius:12px;}';
    document.head.appendChild(s);
    window.addEventListener('keydown', (e) => e.key === 'Tab' && document.body.classList.add('rz-kb'));

    // Puxar para baixo para atualizar (site no celular). O navegador não faz isso sozinho aqui porque o
    // app ocupa a tela inteira e rola por dentro. Só vale com o dedo, quando tudo que está embaixo do
    // dedo já está no topo; uma setinha dourada desce junto e, passando do ponto, solta e recarrega.
    (() => {
      const PONTO = 90;
      let ini = null;
      let dist = 0;
      let seta = null;
      const noTopo = (el) => {
        while (el && el !== document.body) {
          if (el.nodeType === 1) {
            const cs = window.getComputedStyle(el);
            if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 2 && el.scrollTop > 0) return false;
          }
          el = el.parentNode;
        }
        return true;
      };
      const dentroDeJanela = (el) => {
        // Não puxa dentro de telas por cima (Reels, player, fotos), que têm seus próprios gestos.
        while (el && el !== document.body) {
          if (el.nodeType === 1 && (el.getAttribute('aria-modal') === 'true' || el.getAttribute('role') === 'dialog')) return true;
          el = el.parentNode;
        }
        return false;
      };
      const mostrar = (d) => {
        if (!seta) {
          seta = document.createElement('div');
          seta.style.cssText = 'position:fixed;left:50%;top:0;z-index:99999;width:40px;height:40px;margin-left:-20px;border-radius:20px;background:#fff;box-shadow:0 2px 10px rgba(0,0,0,.2);display:flex;align-items:center;justify-content:center;font:700 20px system-ui;color:#C9971C;pointer-events:none;transition:opacity .15s';
          seta.textContent = '↓';
          document.body.appendChild(seta);
        }
        const p = Math.min(1, d / PONTO);
        seta.style.opacity = String(p);
        seta.style.transform = `translateY(${Math.min(d, PONTO * 1.3) * 0.7}px) rotate(${p >= 1 ? 180 : p * 150}deg)`;
      };
      const esconder = () => {
        if (seta) seta.remove();
        seta = null;
      };
      window.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1 || dentroDeJanela(e.target) || !noTopo(e.target)) return (ini = null);
        ini = { y: e.touches[0].clientY, x: e.touches[0].clientX };
        dist = 0;
      }, { passive: true });
      window.addEventListener('touchmove', (e) => {
        if (!ini) return;
        const dy = e.touches[0].clientY - ini.y;
        const dx = Math.abs(e.touches[0].clientX - ini.x);
        if (dy <= 0 || dx > dy) return ((dist = 0), esconder());
        dist = dy;
        if (dist > 12) mostrar(dist - 12);
      }, { passive: true });
      window.addEventListener('touchend', () => {
        if (ini && dist - 12 >= PONTO) {
          if (seta) (seta.textContent = '⟳'), (seta.style.transform = `translateY(${PONTO * 0.7}px)`);
          setTimeout(() => window.location.reload(), 150);
        } else esconder();
        ini = null;
        dist = 0;
      }, { passive: true });
    })();
    window.addEventListener('mousedown', () => document.body.classList.remove('rz-kb'));
    // Faixas que rolam para o lado (stories, Reels, produtos, menus): no computador, a roda do mouse
    // em cima delas anda para o lado (o mouse não consegue "arrastar" como o dedo).
    window.addEventListener(
      'wheel',
      (e) => {
        if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        let el = e.target;
        while (el && el !== document.body) {
          const cs = el.nodeType === 1 ? window.getComputedStyle(el) : null;
          if (cs && /(auto|scroll)/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 2 && !/(auto|scroll)/.test(cs.overflowY)) {
            const before = el.scrollLeft;
            el.scrollLeft += e.deltaY;
            if (el.scrollLeft !== before) e.preventDefault();
            return;
          }
          el = el.parentNode;
        }
      },
      { passive: false },
    );

    // Arrastar com o mouse (segurar o botão e puxar para o lado), como o dedo no celular.
    // Se arrastou, o clique de soltar não conta (não abre o item sem querer).
    const hScroller = (el) => {
      while (el && el !== document.body) {
        const cs = el.nodeType === 1 ? window.getComputedStyle(el) : null;
        if (cs && /(auto|scroll)/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 2) return el;
        el = el.parentNode;
      }
      return null;
    };
    let drag = null;
    window.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      const el = hScroller(e.target);
      if (el) drag = { el, x: e.clientX, left: el.scrollLeft, moved: false };
    });
    window.addEventListener('mousemove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) < 6) return;
      drag.moved = true;
      drag.el.scrollLeft = drag.left - dx;
      document.body.style.cursor = 'grabbing';
      document.body.style.userSelect = 'none';
    });
    window.addEventListener('mouseup', () => {
      if (!drag) return;
      const moved = drag.moved;
      drag = null;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      if (moved) {
        const stop = (ev) => {
          ev.stopPropagation();
          ev.preventDefault();
        };
        window.addEventListener('click', stop, { capture: true, once: true });
        setTimeout(() => window.removeEventListener('click', stop, { capture: true }), 50);
      }
    });
  }
}
