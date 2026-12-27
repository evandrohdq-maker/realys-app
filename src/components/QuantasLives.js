// Bolinha vermelha com o número de lives no ar, em cima do botão "Ao vivo" (nada quando não há nenhuma).
// As lives não entram no Início (decisão do Evandro): a pessoa vê a bolinha e abre a parte "Ao vivo".
import React from 'react';
import { View } from 'react-native';
import { Text } from '../responsive';
import { useRealLives } from './LiveVideo';

export default function QuantasLives({ style }) {
  const n = useRealLives(true, 60000).length;
  if (!n) return null;
  return (
    <View pointerEvents="none" style={[{ minWidth: 19, height: 19, borderRadius: 10, backgroundColor: '#E5484D', borderWidth: 1.5, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }, style]} accessibilityLabel={`${n} ao vivo agora`}>
      <Text allowFontScaling={false} style={{ color: '#FFFFFF', fontSize: 11, lineHeight: 14, fontWeight: '800' }}>{n > 99 ? '99+' : n}</Text>
    </View>
  );
}
