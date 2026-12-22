// Brilho: um flash de luz branca que passa por cima do botão de tempos em tempos (igual ao da bolinha
// dos Registros). Vai dentro do botão, por cima do fundo, sem atrapalhar o toque.
// Todos os botões usam o mesmo relógio (um só movimento rodando no app, leve para o celular).
import React, { useState } from 'react';
import { View, Animated, Easing, StyleSheet } from 'react-native';

const tempo = new Animated.Value(0);
let rodando = false;
function ligar() {
  if (rodando) return;
  rodando = true;
  Animated.loop(
    Animated.sequence([
      Animated.timing(tempo, { toValue: 1, duration: 3600, easing: Easing.linear, useNativeDriver: true }),
      Animated.timing(tempo, { toValue: 0, duration: 0, useNativeDriver: true }),
    ])
  ).start();
}

// cor: branco nos botões dourados; nos botões brancos (hall), um dourado claro para a luz aparecer.
export default function Brilho({ radius = 12, forte = 0.5, cor = '#fff' }) {
  const [larg, setLarg] = useState(0);
  ligar();
  const faixa = Math.max(24, Math.min(70, larg * 0.35));
  // A luz atravessa no primeiro terço do ciclo e depois descansa (um flash a cada ~3,6 s).
  const x = tempo.interpolate({ inputRange: [0, 0.3, 1], outputRange: [-faixa * 1.6, larg + faixa, larg + faixa] });
  return (
    <View pointerEvents="none" onLayout={(e) => setLarg(e.nativeEvent.layout.width)} style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]}>
      {larg > 0 ? (
        <Animated.View style={{ position: 'absolute', top: -20, bottom: -20, width: faixa, flexDirection: 'row', transform: [{ translateX: x }, { rotate: '20deg' }] }}>
          <View style={{ flex: 1, backgroundColor: cor, opacity: forte * 0.15 }} />
          <View style={{ flex: 1, backgroundColor: cor, opacity: forte * 0.45 }} />
          <View style={{ flex: 1, backgroundColor: cor, opacity: forte }} />
          <View style={{ flex: 1, backgroundColor: cor, opacity: forte * 0.45 }} />
          <View style={{ flex: 1, backgroundColor: cor, opacity: forte * 0.15 }} />
        </Animated.View>
      ) : null}
    </View>
  );
}
