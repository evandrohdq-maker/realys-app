// Fundo animado da apresentação do Realyz: campo de estrelas vindo na sua direção e uma galáxia
// girando. A cada troca de slide, um "salto": a galáxia atual cresce e some, as estrelas viram riscos
// de velocidade e a próxima galáxia (outra cor) surge lá do fundo.
// Só com Animated (sem biblioteca nova): no celular roda no motor nativo, leve.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Animated, Easing, Platform, StyleSheet } from 'react-native';

const NATIVO = Platform.OS !== 'web';

// Espaço de verdade: fundo preto (pedido do Evandro, por ser no espaço), nebulosas escuras e
// galáxia e estrelas brilhando por cima.
export const PALETAS = [
  { braco: '#F2C766', nucleo: '#FFFFFF', nebulosa: '#3A2A6E', fundo: '#04050A', estrela: '#FFFFFF' },
  { braco: '#4FE0D6', nucleo: '#FFFFFF', nebulosa: '#123E52', fundo: '#03070A', estrela: '#FFFFFF' },
  { braco: '#B48CFF', nucleo: '#FFFFFF', nebulosa: '#3B1E66', fundo: '#05040B', estrela: '#FFFFFF' },
  { braco: '#FF6FA8', nucleo: '#FFFFFF', nebulosa: '#1F2E6B', fundo: '#06040A', estrela: '#FFFFFF' },
];

// Números "aleatórios" fixos (as estrelas ficam no mesmo lugar a cada abertura).
const semente = (n) => {
  let s = n * 9301 + 49297;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
};

// Brilho em degradê: círculos um dentro do outro, cada um quase transparente (sem biblioteca de gradiente).
function Brilho({ cx, cy, r, cor, op = 0.5, passos = 8 }) {
  return Array.from({ length: passos }, (_, i) => {
    const rr = r * (1 - i / passos);
    return <View key={i} style={{ position: 'absolute', left: cx - rr, top: cy - rr, width: rr * 2, height: rr * 2, borderRadius: rr, backgroundColor: cor, opacity: op / passos }} />;
  });
}

function Estrela({ ang, dist, dur, atraso, tam, w, h, cor }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let loop;
    const t = setTimeout(() => {
      loop = Animated.loop(Animated.timing(v, { toValue: 1, duration: dur, easing: Easing.in(Easing.quad), useNativeDriver: NATIVO }));
      loop.start();
    }, atraso);
    return () => (clearTimeout(t), loop && loop.stop());
  }, []);
  const R = Math.max(w, h) * 0.75 * dist;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: w / 2 - tam / 2,
        top: h / 2 - tam / 2,
        width: tam,
        height: tam,
        borderRadius: tam,
        backgroundColor: cor,
        opacity: v.interpolate({ inputRange: [0, 0.12, 0.8, 1], outputRange: [0, 0.8, 0.8, 0] }),
        transform: [
          { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [Math.cos(ang) * 8, Math.cos(ang) * R] }) },
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [Math.sin(ang) * 8, Math.sin(ang) * R] }) },
          { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1.9] }) },
        ],
      }}
    />
  );
}

export default function Galaxia({ indice = 0, width, height, estrelas = 42 }) {
  const w = Math.max(1, width || 1);
  const h = Math.max(1, height || 1);
  const [pal, setPal] = useState(PALETAS[indice % PALETAS.length]);
  const giro = useRef(new Animated.Value(0)).current;
  const zoom = useRef(new Animated.Value(1)).current;
  const alfa = useRef(new Animated.Value(1)).current;
  const salto = useRef(new Animated.Value(0)).current;
  const primeiro = useRef(true);

  const lista = useMemo(() => {
    const r = semente(7);
    return Array.from({ length: estrelas }, (_, i) => ({
      k: i,
      ang: r() * Math.PI * 2,
      dist: 0.55 + r() * 0.6,
      dur: 2600 + r() * 3800,
      atraso: r() * 3500,
      tam: r() < 0.15 ? 3 : 2,
    }));
  }, [estrelas]);
  const riscos = useMemo(() => Array.from({ length: 22 }, (_, i) => ({ k: i, ang: (i / 22) * 360 + (i % 3) * 5 })), []);

  // A galáxia gira devagar o tempo todo.
  useEffect(() => {
    const l = Animated.loop(Animated.timing(giro, { toValue: 1, duration: 60000, easing: Easing.linear, useNativeDriver: NATIVO }));
    l.start();
    return () => l.stop();
  }, []);

  // Troca de slide: salto para a próxima galáxia.
  useEffect(() => {
    if (primeiro.current) {
      primeiro.current = false;
      return;
    }
    salto.setValue(0);
    Animated.parallel([
      Animated.timing(salto, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVO }),
      Animated.sequence([
        Animated.parallel([
          Animated.timing(zoom, { toValue: 3.2, duration: 420, easing: Easing.in(Easing.cubic), useNativeDriver: NATIVO }),
          Animated.timing(alfa, { toValue: 0, duration: 420, useNativeDriver: NATIVO }),
        ]),
      ]),
    ]).start(() => {
      setPal(PALETAS[indice % PALETAS.length]);
      zoom.setValue(0.25);
      Animated.parallel([
        Animated.timing(zoom, { toValue: 1, duration: 750, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVO }),
        Animated.timing(alfa, { toValue: 1, duration: 600, useNativeDriver: NATIVO }),
      ]).start();
    });
  }, [indice]);

  const G = Math.min(w * 0.9, h * 0.72);
  const cy = h * 0.3; // a galáxia fica no alto; o texto, embaixo
  const rot = giro.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  // Pontinhos dos braços em espiral.
  const bracos = useMemo(() => {
    const r = semente(3);
    const out = [];
    for (let b = 0; b < 3; b++)
      for (let i = 0; i < 48; i++) {
        const t = i / 48;
        const a = (b * 2 * Math.PI) / 3 + t * Math.PI * 2.4;
        const raio = (0.06 + t * 0.44) * G;
        const esp = (0.02 + t * 0.06) * G; // os braços abrem para fora
        out.push({ k: `${b}-${i}`, x: G / 2 + Math.cos(a) * raio + (r() - 0.5) * esp, y: G / 2 + Math.sin(a) * raio + (r() - 0.5) * esp, s: 1.2 + r() * (t < 0.3 ? 2.8 : 2), o: 0.3 + r() * 0.7 });
      }
    return out;
  }, [G]);

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: pal.fundo, overflow: 'hidden' }]}>
      {/* Nebulosas ao fundo, em degradê */}
      <Brilho cx={w * 0.12} cy={h * 0.12} r={Math.max(w, h) * 0.55} cor={pal.nebulosa} op={0.9} passos={10} />
      <Brilho cx={w * 0.95} cy={h * 0.95} r={Math.max(w, h) * 0.5} cor={pal.braco} op={0.12} passos={10} />
      {lista.map((s) => (
        <Estrela key={s.k} {...s} w={w} h={h} cor={pal.estrela} />
      ))}

      {/* Galáxia: disco inclinado girando */}
      <Animated.View style={{ position: 'absolute', width: G, height: G, left: w / 2 - G / 2, top: cy - G / 2, opacity: alfa, transform: [{ scale: zoom }] }}>
        <View style={{ width: G, height: G, transform: [{ scaleY: 0.5 }, { rotate: '-18deg' }] }}>
          <Animated.View style={{ width: G, height: G, transform: [{ rotate: rot }] }}>
            <Brilho cx={G / 2} cy={G / 2} r={G * 0.5} cor={pal.nebulosa} op={0.9} />
            <Brilho cx={G / 2} cy={G / 2} r={G * 0.34} cor={pal.braco} op={0.18} />
            {bracos.map((p) => (
              <View key={p.k} style={{ position: 'absolute', left: p.x, top: p.y, width: p.s, height: p.s, borderRadius: p.s, backgroundColor: pal.braco, opacity: p.o }} />
            ))}
            <Brilho cx={G / 2} cy={G / 2} r={G * 0.16} cor={pal.braco} op={0.9} passos={7} />
            <Brilho cx={G / 2} cy={G / 2} r={G * 0.07} cor={pal.nucleo} op={2.4} passos={6} />
          </Animated.View>
        </View>
      </Animated.View>

      {/* Riscos de velocidade no salto */}
      {riscos.map((r) => (
        <View key={r.k} style={{ position: 'absolute', left: w / 2, top: cy, width: 0, height: 0, transform: [{ rotate: `${r.ang}deg` }] }}>
          <Animated.View
            style={{
              position: 'absolute',
              left: -1,
              width: 2,
              height: 70,
              borderRadius: 1,
              backgroundColor: pal.braco,
              opacity: salto.interpolate({ inputRange: [0, 0.15, 0.7, 1], outputRange: [0, 0.9, 0.4, 0] }),
              transform: [{ translateY: salto.interpolate({ inputRange: [0, 1], outputRange: [-30, -Math.max(w, h)] }) }, { scaleY: salto.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0.2, 2.2, 0.6] }) }],
            }}
          />
        </View>
      ))}
    </View>
  );
}
