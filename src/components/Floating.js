// Janela flutuante: fica por cima do app e pode ser levada para qualquer canto.
// Para arrastar: segure o dedo em cima dela (um instante) e arraste. Um toque rápido continua
// valendo para os botões de dentro. Ao soltar, ela para dentro da tela.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, useWindowDimensions, Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Portal from './portal';

const HOLD_MS = 300; // tempo segurando para "pegar" a janela
const EDGE = 8; // distância mínima das bordas da tela

// place: posição inicial ({ left | right, top | bottom }). O resto do estilo vem em `style`.
// full: ocupa a tela inteira (dentro da janelinha por cima dos outros apps), sem arrastar.
// Alça de mover (o ícone ✥): segurar nela já pega a janela na hora, sem esperar.
const AlcaCtx = React.createContext(null);
export function AlcaMover({ children, style }) {
  const pegar = React.useContext(AlcaCtx);
  return (
    <View style={[style, Platform.OS === 'web' && { cursor: 'grab' }]} dataSet={{ alca: '1' }} onTouchStart={() => pegar && pegar()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} accessibilityLabel="Segure e arraste para mover o player">
      {children}
    </View>
  );
}

export default function Floating({ place, style, children, bottomGap = 0, full = false }) {
  const win = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const pos = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const at = useRef({ x: 0, y: 0 }); // deslocamento atual a partir da posição inicial
  const home = useRef(null); // retângulo na posição inicial (sem deslocamento)
  const armed = useRef(false);
  const timer = useRef(null);
  const start = useRef({ x: 0, y: 0 });
  const [lifted, setLifted] = useState(false);
  // Limites guardados em ref para o PanResponder (criado uma vez) enxergar a tela atual.
  const lim = useRef({});
  lim.current = { w: win.width, h: win.height, top: insets.top, bottom: insets.bottom + bottomGap };

  const disarm = () => {
    clearTimeout(timer.current);
    armed.current = false;
    setLifted(false);
  };
  const clamp = (x, y) => {
    const r = home.current;
    if (!r) return { x, y };
    const L = lim.current;
    const minX = EDGE - r.x;
    const maxX = L.w - r.width - EDGE - r.x;
    const minY = L.top + EDGE - r.y;
    const maxY = L.h - L.bottom - r.height - EDGE - r.y;
    return { x: Math.max(minX, Math.min(maxX, x)), y: Math.max(minY, Math.min(Math.max(minY, maxY), y)) };
  };
  const settle = (g) => {
    pos.flattenOffset();
    const to = clamp(at.current.x + g.dx, at.current.y + g.dy);
    at.current = to;
    Animated.spring(pos, { toValue: to, useNativeDriver: false, bounciness: 4 }).start();
    disarm();
  };

  const pan = useMemo(
    () =>
      PanResponder.create({
        // Só assume o gesto depois de segurar; antes disso os botões de dentro funcionam normalmente.
        onMoveShouldSetPanResponderCapture: (_, g) => armed.current && (Math.abs(g.dx) > 3 || Math.abs(g.dy) > 3),
        onPanResponderGrant: () => {
          pos.setOffset({ x: at.current.x, y: at.current.y });
          pos.setValue({ x: 0, y: 0 });
        },
        onPanResponderMove: (_, g) => pos.setValue({ x: g.dx, y: g.dy }),
        onPanResponderRelease: (_, g) => settle(g),
        onPanResponderTerminate: (_, g) => settle(g),
        onPanResponderTerminationRequest: () => false,
      }),
    [],
  );

  // Computador (site): arrastar com o mouse. Clicou e soltou sem mexer: vale o clique nos botões;
  // segurou e mexeu: a janela vai junto (para qualquer lado da tela, por cima dos menus).
  const noWeb = useRef(null);
  useEffect(() => {
    if (Platform.OS !== 'web' || full) return undefined;
    const el = noWeb.current;
    if (!el || !el.addEventListener) return undefined;
    let ini = null;
    let arrastou = false;
    const limites = (dx, dy) => {
      const b = ini.rect;
      const W = window.innerWidth;
      const H = window.innerHeight;
      return {
        x: Math.max(EDGE - b.left, Math.min(W - EDGE - b.right, dx)),
        y: Math.max(EDGE - b.top, Math.min(H - EDGE - b.bottom, dy)),
      };
    };
    const mover = (e) => {
      if (!ini) return;
      const dx = e.clientX - ini.x;
      const dy = e.clientY - ini.y;
      if (!arrastou && Math.abs(dx) + Math.abs(dy) < 5) return;
      arrastou = true;
      const d = limites(dx, dy);
      pos.setValue({ x: ini.at.x + d.x, y: ini.at.y + d.y });
      e.preventDefault();
    };
    // Durante o arrasto o vídeo (iframe do YouTube) não engole o mouse: sem isso, passar o mouse por
    // cima dele perdia o "soltar" e a janela ficava grudada no mouse.
    const iframes = (on) => document.querySelectorAll('iframe').forEach((f) => (f.style.pointerEvents = on ? '' : 'none'));
    const soltar = (e) => {
      if (!ini) return;
      iframes(true);
      document.body.style.cursor = '';
      if (arrastou && typeof e.clientX === 'number') {
        const d = limites(e.clientX - ini.x, e.clientY - ini.y);
        at.current = { x: ini.at.x + d.x, y: ini.at.y + d.y };
        // O clique que vem logo depois de arrastar não aperta o botão embaixo do mouse.
        const engole = (c) => (c.stopPropagation(), c.preventDefault());
        window.addEventListener('click', engole, { capture: true, once: true });
        setTimeout(() => window.removeEventListener('click', engole, { capture: true }), 50);
      }
      ini = null;
      setLifted(false);
      window.removeEventListener('mousemove', mover);
      window.removeEventListener('mouseup', soltar);
      window.removeEventListener('blur', soltar);
    };
    const descer = (e) => {
      if (e.button !== 0) return;
      // Só pela alça (✥): o resto da janela é para clicar nos botões e no vídeo.
      if (!(e.target && e.target.closest && e.target.closest('[data-alca]'))) return;
      e.preventDefault();
      iframes(false);
      document.body.style.cursor = 'grabbing';
      ini = { x: e.clientX, y: e.clientY, at: { ...at.current }, rect: el.getBoundingClientRect() };
      arrastou = false;
      window.addEventListener('mousemove', mover);
      window.addEventListener('mouseup', soltar);
      window.addEventListener('blur', soltar);
    };
    el.addEventListener('mousedown', descer);
    return () => {
      el.removeEventListener('mousedown', descer);
      window.removeEventListener('mousemove', mover);
      window.removeEventListener('mouseup', soltar);
    };
  }, [full]);
  // Todos os ganchos (hooks) ficam ANTES desta volta: a mesma janela passa de normal para tela cheia
  // e volta; se a tela cheia saísse antes deles, o React quebrava e o app fechava.
  // Tela cheia: presa nas quatro bordas (não pela medida da janela, que no giro do celular chega
  // atrasada e deixava uma faixa vazia de um lado). No site, ocupa a janela inteira do navegador.
  // No site vai direto para o <body> (Portal): dentro da coluna do meio a coluna da direita ficava por cima.
  if (full)
    return (
      <Portal>
      <Animated.View
        style={[
          style,
          Platform.OS === 'web'
            ? { position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh' }
            : { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: undefined, height: undefined },
          { borderRadius: 0, borderWidth: 0, margin: 0, zIndex: 9999, elevation: 99 },
        ]}
      >
        {children}
      </Animated.View>
      </Portal>
    );
  const pegarNaHora = () => {
    clearTimeout(timer.current);
    armed.current = true;
    setLifted(true);
  };
  const janela = (
    <AlcaCtx.Provider value={pegarNaHora}>
    <Animated.View
      ref={noWeb}
      {...pan.panHandlers}
      onLayout={(e) => {
        home.current = e.nativeEvent.layout;
        // Mudou de tamanho (ex.: janela aumentada): garante que continua dentro da tela.
        const to = clamp(at.current.x, at.current.y);
        if (to.x !== at.current.x || to.y !== at.current.y) {
          at.current = to;
          pos.setValue(to);
        }
      }}
      onTouchStart={(e) => {
        start.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
        clearTimeout(timer.current);
        timer.current = setTimeout(() => {
          armed.current = true;
          setLifted(true);
        }, HOLD_MS);
      }}
      onTouchMove={(e) => {
        // Mexeu o dedo antes de completar o tempo: não era para pegar a janela.
        if (armed.current) return;
        if (Math.abs(e.nativeEvent.pageX - start.current.x) > 10 || Math.abs(e.nativeEvent.pageY - start.current.y) > 10) clearTimeout(timer.current);
      }}
      onTouchEnd={disarm}
      onTouchCancel={disarm}
      style={[{ position: Platform.OS === 'web' ? 'fixed' : 'absolute' }, place, style, Platform.OS === 'web' && { zIndex: 9000, userSelect: 'none' }, { transform: [{ translateX: pos.x }, { translateY: pos.y }, { scale: lifted ? 1.04 : 1 }], opacity: lifted ? 0.94 : 1 }]}
    >
      {children}
    </Animated.View>
    </AlcaCtx.Provider>
  );
  // No site a janelinha vai direto para o <body> (Portal), por cima de tudo (menus, coluna da direita):
  // dentro da coluna do meio, ao arrastar, ela passava por baixo de outros itens.
  return Platform.OS === 'web' ? <Portal>{janela}</Portal> : janela;
}
