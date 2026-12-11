// Arrastar a página inicial para os lados, como páginas vizinhas (igual ao Instagram):
//   arrastar para a DIREITA   → a próxima página (ex.: Reels) entra pela esquerda junto com o dedo;
//   arrastar para a ESQUERDA  → a próxima página (ex.: Trends) entra pela direita.
// A página que vai entrar já aparece colada na borda durante o arraste (leftInfo/rightInfo: nome,
// ícone e cor dela), e o fundo é fechado: nada do que está por baixo (Perfil e outras abas guardadas)
// aparece no meio do caminho. Soltou passando do ponto: a página nova cobre a tela e a troca é direta.
// Vale para qualquer perfil de acesso (usuário, empresa, prestador, fornecedor, admin).
// Faixas horizontais (stories, carrosséis) continuam rolando normalmente: elas têm prioridade.
import React, { useMemo, useRef } from 'react';
import { Animated, PanResponder, Dimensions, Easing, View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../responsive';
import { colors } from '../theme';

const W = Dimensions.get('window').width;

// A página vizinha durante o arraste: a cor e o nome dela, para a troca parecer uma página só.
function Vizinha({ info, lado }) {
  if (!info) return null;
  const escuro = !!info.escuro;
  const cor = escuro ? '#fff' : colors.text;
  return (
    <View pointerEvents="none" style={[st.vizinha, lado === 'esq' ? { left: -W } : { right: -W }, { backgroundColor: escuro ? '#000' : colors.bg }]}>
      {info.icone ? <Ionicons name={info.icone} size={42} color={cor} /> : null}
      {info.nome ? <Text style={[st.nome, { color: cor }]}>{info.nome}</Text> : null}
    </View>
  );
}

const comMouse = () => {
  try {
    return typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(pointer: fine)').matches;
  } catch (e) {
    return false;
  }
};

export default function SwipePages({ onLeft, onRight, leftInfo, rightInfo, style, children }) {
  const x = useRef(new Animated.Value(0)).current;
  // Guarda os callbacks atuais sem recriar o PanResponder a cada render.
  const cb = useRef({});
  cb.current = { onLeft, onRight };

  const responder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => {
          // Computador (mouse): arrastar não troca de página (Reels, Trends). Isso é gesto do dedo; com
          // o mouse ele pegava o arrasto do player ou de uma seleção e abria os Reels sem querer.
          if (comMouse()) return false;
          const { onLeft: l, onRight: r } = cb.current;
          if (Math.abs(g.dx) < 16 || Math.abs(g.dx) < Math.abs(g.dy) * 2.2) return false;
          return g.dx < 0 ? !!l : !!r;
        },
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_, g) => {
          const { onLeft: l, onRight: r } = cb.current;
          // Só deixa puxar para o lado que tem página; o outro lado resiste.
          let dx = g.dx;
          if ((dx < 0 && !l) || (dx > 0 && !r)) dx = dx * 0.15;
          x.setValue(Math.max(-W, Math.min(W, dx)));
        },
        onPanResponderRelease: (_, g) => {
          const { onLeft: l, onRight: r } = cb.current;
          const goLeft = l && (g.dx < -W * 0.25 || (g.dx < -40 && g.vx < -0.5));
          const goRight = r && (g.dx > W * 0.25 || (g.dx > 40 && g.vx > 0.5));
          if (!goLeft && !goRight) {
            Animated.spring(x, { toValue: 0, useNativeDriver: true, bounciness: 4 }).start();
            return;
          }
          const dir = goLeft ? -1 : 1;
          // Continua o movimento até a página nova cobrir a tela toda...
          Animated.timing(x, { toValue: dir * W, duration: 170, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(() => {
            // ...troca de tela por baixo e volta para o lugar já com a página nova (sem segunda animação).
            (goLeft ? l : r)();
            setTimeout(() => x.setValue(0), 60);
          });
        },
        onPanResponderTerminate: () => {
          Animated.spring(x, { toValue: 0, useNativeDriver: true }).start();
        },
      }),
    [x]
  );

  return (
    // Fundo fechado e cortado nas bordas: só a página atual e a vizinha aparecem.
    <View style={[{ flex: 1, overflow: 'hidden', backgroundColor: colors.bg }, style]}>
      <Animated.View style={{ flex: 1, backgroundColor: colors.bg, transform: [{ translateX: x }] }} {...responder.panHandlers}>
        {children}
        {/* Arrastar para a direita revela a da esquerda; para a esquerda, a da direita. */}
        <Vizinha info={onRight ? leftInfo : null} lado="esq" />
        <Vizinha info={onLeft ? rightInfo : null} lado="dir" />
      </Animated.View>
    </View>
  );
}

const st = StyleSheet.create({
  vizinha: { position: 'absolute', top: 0, bottom: 0, width: W, alignItems: 'center', justifyContent: 'center' },
  nome: { fontWeight: '800', fontSize: 20, marginTop: 8 },
});
