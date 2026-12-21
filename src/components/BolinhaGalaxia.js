// Bolinha de quem ainda não tem foto: uma galáxia preta com estrelinhas, a letra do nome no meio
// e, de tempos em tempos, um flash branco passando por dentro (no app e no site).
import React, { useEffect, useMemo, useRef } from 'react';
import { View, Animated, Easing, Text } from 'react-native';
import { colors } from '../theme';

// Estrelas sempre no mesmo lugar (a bolinha não fica "pulando" a cada vez que a tela abre).
function estrelas(qtd, semente) {
  let s = semente;
  const r = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  return Array.from({ length: qtd }, () => ({ x: r(), y: r(), t: 0.6 + r() * 1.6, o: 0.45 + r() * 0.55 }));
}

export default function BolinhaGalaxia({ size, letra = '?', fontSize }) {
  const flash = useRef(new Animated.Value(0)).current;
  const brilho = useRef(new Animated.Value(0)).current;
  const pontos = useMemo(() => estrelas(size > 120 ? 34 : 14, 7 + Math.round(size)), [size]);

  useEffect(() => {
    const a = Animated.loop(
      Animated.sequence([
        Animated.timing(flash, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.delay(1700),
        Animated.timing(flash, { toValue: 0, duration: 0, useNativeDriver: true }),
      ])
    );
    const b = Animated.loop(
      Animated.sequence([
        Animated.timing(brilho, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(brilho, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    a.start();
    b.start();
    return () => {
      a.stop();
      b.stop();
    };
  }, []);

  const R = size / 2;
  const faixa = size * 0.45;
  const anda = flash.interpolate({ inputRange: [0, 1], outputRange: [-size * 1.1, size * 1.1] });
  const piscar = brilho.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] });

  return (
    <View style={{ width: size, height: size, borderRadius: R, overflow: 'hidden', backgroundColor: '#05060B', alignItems: 'center', justifyContent: 'center' }}>
      {/* Nuvens da galáxia: manchas suaves de azul e roxo no preto. */}
      <View pointerEvents="none" style={{ position: 'absolute', width: size * 0.9, height: size * 0.5, left: -size * 0.1, top: size * 0.12, borderRadius: size, backgroundColor: '#2B3A8C', opacity: 0.35, transform: [{ rotate: '-28deg' }] }} />
      <View pointerEvents="none" style={{ position: 'absolute', width: size * 0.8, height: size * 0.42, right: -size * 0.12, bottom: size * 0.1, borderRadius: size, backgroundColor: '#6B2E8F', opacity: 0.28, transform: [{ rotate: '-28deg' }] }} />
      <View pointerEvents="none" style={{ position: 'absolute', width: size * 0.5, height: size * 0.5, borderRadius: size, backgroundColor: '#FFFFFF', opacity: 0.06 }} />

      {/* Estrelinhas piscando devagar. */}
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: size, height: size, opacity: piscar }}>
        {pontos.map((p, i) => (
          <View key={i} style={{ position: 'absolute', left: p.x * size, top: p.y * size, width: p.t * (size > 120 ? 2 : 1), height: p.t * (size > 120 ? 2 : 1), borderRadius: 2, backgroundColor: '#fff', opacity: p.o }} />
        ))}
      </Animated.View>

      {/* O flash branco atravessando a bolinha na diagonal. */}
      <Animated.View
        pointerEvents="none"
        style={{ position: 'absolute', top: -size * 0.5, width: faixa, height: size * 2, transform: [{ translateX: anda }, { rotate: '25deg' }] }}
      >
        <View style={{ flex: 1, flexDirection: 'row' }}>
          <View style={{ flex: 1, backgroundColor: '#fff', opacity: 0.08 }} />
          <View style={{ flex: 1, backgroundColor: '#fff', opacity: 0.22 }} />
          <View style={{ flex: 1, backgroundColor: '#fff', opacity: 0.55 }} />
          <View style={{ flex: 1, backgroundColor: '#fff', opacity: 0.22 }} />
          <View style={{ flex: 1, backgroundColor: '#fff', opacity: 0.08 }} />
        </View>
      </Animated.View>

      <Text
        numberOfLines={1}
        style={{ color: colors.gold, fontWeight: '800', fontSize: fontSize || Math.round(size * 0.4), textShadowColor: 'rgba(255,255,255,0.6)', textShadowRadius: 8, textShadowOffset: { width: 0, height: 0 } }}
      >
        {String(letra || '?').charAt(0).toUpperCase()}
      </Text>
    </View>
  );
}
