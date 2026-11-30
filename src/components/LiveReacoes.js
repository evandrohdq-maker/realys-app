// Reações rápidas da live: emojis e figurinhas (GG, HYPE…) que sobem flutuando na tela de todos.
// A lista é a mesma do servidor (server/src/routes/lives.js, REACOES).
import React, { forwardRef, useImperativeHandle, useState, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, Easing, ScrollView } from 'react-native';

export const EMOJIS = ['😂', '🔥', '👏', '😮', '😍', '💯', '🙏', '🎉'];
export const FIGURINHAS = [
  { key: 'gg', label: 'GG', cor: '#2ECC71' },
  { key: 'hype', label: 'HYPE', cor: '#FF3B5C' },
  { key: 'clutch', label: 'CLUTCH!', cor: '#F5C331' },
  { key: 'lol', label: 'KKKK', cor: '#7C5CFF' },
  { key: 'f', label: 'F', cor: '#8A94A6' },
  { key: 'top', label: 'TOP!', cor: '#1DA1F2' },
];
const FIG = Object.fromEntries(FIGURINHAS.map((f) => [f.key, f]));
export const textoDaReacao = (v) => (FIG[v] ? FIG[v].label : v);

function Figurinha({ f, big }) {
  return (
    <View style={[st.fig, { backgroundColor: f.cor }, big && st.figBig]}>
      <Text style={[st.figTxt, big && { fontSize: 20 }]}>{f.label}</Text>
    </View>
  );
}

// Sobe da direita de baixo, balançando um pouco, e some.
function Flutuante({ valor, onFim }) {
  const a = useRef(new Animated.Value(0)).current;
  const lado = useRef((Math.random() - 0.5) * 60).current;
  React.useEffect(() => {
    Animated.timing(a, { toValue: 1, duration: 2600, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(onFim);
  }, []);
  const f = FIG[valor];
  return (
    <Animated.View
      style={{
        position: 'absolute',
        bottom: 0,
        right: 20,
        opacity: a.interpolate({ inputRange: [0, 0.1, 0.75, 1], outputRange: [0, 1, 1, 0] }),
        transform: [
          { translateY: a.interpolate({ inputRange: [0, 1], outputRange: [0, -260] }) },
          { translateX: a.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, lado, lado / 2] }) },
          { scale: a.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0.4, 1.2, 1] }) },
        ],
      }}
    >
      {f ? <Figurinha f={f} big /> : <Text style={{ fontSize: 34 }}>{valor}</Text>}
    </Animated.View>
  );
}

export const ReacoesFlutuantes = forwardRef(function ReacoesFlutuantes({ style }, ref) {
  const [itens, setItens] = useState([]);
  const n = useRef(0);
  useImperativeHandle(ref, () => ({
    soltar: (valor) => setItens((xs) => [...xs.slice(-14), { id: ++n.current, valor }]),
  }));
  return (
    <View pointerEvents="none" style={[st.area, style]}>
      {itens.map((it) => (
        <Flutuante key={it.id} valor={it.valor} onFim={() => setItens((xs) => xs.filter((x) => x.id !== it.id))} />
      ))}
    </View>
  );
});

// Bandeja de reações: emojis e figurinhas. Um toque manda.
export function PainelReacoes({ onPick }) {
  return (
    <View style={st.painel}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ alignItems: 'center' }}>
        {EMOJIS.map((e) => (
          <TouchableOpacity key={e} onPress={() => onPick(e)} style={st.emo} accessibilityLabel={`Reagir com ${e}`}>
            <Text style={{ fontSize: 26 }}>{e}</Text>
          </TouchableOpacity>
        ))}
        <View style={st.sep} />
        {FIGURINHAS.map((f) => (
          <TouchableOpacity key={f.key} onPress={() => onPick(f.key)} style={{ marginHorizontal: 4 }} accessibilityLabel={`Mandar a figurinha ${f.label}`}>
            <Figurinha f={f} />
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  area: { position: 'absolute', right: 0, bottom: 150, width: 140, height: 300 },
  painel: { backgroundColor: 'rgba(11,17,36,0.92)', borderRadius: 18, paddingVertical: 8, paddingHorizontal: 6, marginTop: 8, borderWidth: 1, borderColor: 'rgba(245,195,49,0.35)' },
  emo: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  sep: { width: 1, height: 28, backgroundColor: 'rgba(255,255,255,0.2)', marginHorizontal: 6 },
  fig: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, transform: [{ rotate: '-4deg' }], borderWidth: 2, borderColor: '#fff' },
  figBig: { paddingHorizontal: 14, paddingVertical: 8 },
  figTxt: { color: '#fff', fontWeight: '900', fontSize: 14, letterSpacing: 0.5 },
});
