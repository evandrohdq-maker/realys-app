// Carregando em "esqueleto": blocos claros que pulsam no lugar do círculo girando. A tela já mostra o
// formato do que vem (foto, nome, linhas), então parece pronta antes de estar.
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View, StyleSheet } from 'react-native';

export function Bloco({ w = '100%', h = 12, r = 8, style }) {
  const a = useRef(new Animated.Value(0.45)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(a, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(a, { toValue: 0.45, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);
  return <Animated.View style={[{ width: w, height: h, borderRadius: r, backgroundColor: '#E9E3F8', opacity: a }, style]} />;
}

// Pessoa ou post: bolinha da foto + duas linhas (n = quantos).
export function EsqueletoLista({ n = 3, foto = true, style }) {
  return (
    <View style={style} accessibilityLabel="Carregando">
      {Array.from({ length: n }).map((_, i) => (
        <View key={i} style={st.linha}>
          {foto ? <Bloco w={44} h={44} r={22} /> : null}
          <View style={{ flex: 1, marginLeft: foto ? 12 : 0 }}>
            <Bloco w="55%" h={11} />
            <Bloco w="85%" h={11} style={{ marginTop: 8 }} />
          </View>
        </View>
      ))}
    </View>
  );
}

// Perfil: capa, foto e nome.
export function EsqueletoPerfil({ style }) {
  return (
    <View style={style} accessibilityLabel="Carregando">
      <Bloco h={120} r={18} />
      <View style={{ alignItems: 'center', marginTop: -36 }}>
        <Bloco w={76} h={76} r={38} style={{ borderWidth: 3, borderColor: '#fff' }} />
        <Bloco w={140} h={14} style={{ marginTop: 12 }} />
        <Bloco w={90} h={11} style={{ marginTop: 8 }} />
      </View>
      <EsqueletoLista n={2} style={{ marginTop: 22 }} />
    </View>
  );
}

const st = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
});
