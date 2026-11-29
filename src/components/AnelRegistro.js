// Anel do registro (story) novo: um círculo colorido girando em volta da foto, para chamar a
// atenção dos amigos de que tem registro novo. Já visto: anel fininho, parado e cinza.
// Gira com o Animated (nativo e no site); a foto fica parada por cima, só o anel roda.
import React, { useEffect, useRef } from 'react';
import { View, Animated, Easing, StyleSheet } from 'react-native';
import { colors } from '../theme';

export default function AnelRegistro({ size, novo = true, patrocinado = false, grosso = 3, children }) {
  const giro = useRef(new Animated.Value(0)).current;
  const pulso = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!novo) return undefined;
    const a = Animated.loop(Animated.timing(giro, { toValue: 1, duration: 2600, easing: Easing.linear, useNativeDriver: true }));
    const b = Animated.loop(
      Animated.sequence([
        Animated.timing(pulso, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulso, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    );
    a.start();
    b.start();
    return () => {
      a.stop();
      b.stop();
    };
  }, [novo]);
  const R = size / 2;
  if (!novo) {
    return (
      <View style={{ width: size, height: size, borderRadius: R, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}>
        {children}
      </View>
    );
  }
  // Quatro cores nas quatro bordas: girando, parece um arco-íris dourado correndo em volta.
  const cores = patrocinado ? [colors.sponsored, '#A29BFE', colors.sponsored, '#C8C2FF'] : [colors.gold, '#FF8A3D', '#E0245E', '#FFD66B'];
  const rot = giro.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const esc = pulso.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] });
  return (
    <Animated.View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', transform: [{ scale: esc }] }}>
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            borderRadius: R,
            borderWidth: grosso,
            borderTopColor: cores[0],
            borderRightColor: cores[1],
            borderBottomColor: cores[2],
            borderLeftColor: cores[3],
            transform: [{ rotate: rot }],
          },
        ]}
      />
      {children}
    </Animated.View>
  );
}
