// Capa de música sem foto: em vez da notinha roxa igual para tudo, cada estilo tem o seu símbolo
// (limpo, em branco) sobre a cor do estilo. Vale no APK e no site.
import React from 'react';
import { View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

// estilo (sem acento, minúsculo) → [símbolo, cor de fundo]
const ESTILOS = {
  sertanejo: ['guitar-acoustic', '#B4682B'],
  country: ['hat-fedora', '#8C5A2B'],
  funk: ['speaker', '#E0306A'],
  pagode: ['instrument-triangle', '#E58A12'],
  samba: ['instrument-triangle', '#E58A12'],
  rap: ['microphone-variant', '#2B2B2B'],
  'hip hop': ['microphone-variant', '#2B2B2B'],
  trap: ['waveform', '#5B2BB5'],
  eletronica: ['equalizer', '#1478D4'],
  remix: ['record-player', '#0E9AA7'],
  pop: ['star-four-points', '#E94FA8'],
  rock: ['guitar-electric', '#C62828'],
  gospel: ['hands-pray', '#C9A227'],
  'black music': ['saxophone', '#6D3FA0'],
  mpb: ['music-clef-treble', '#2E8B57'],
  forro: ['music-accidental-sharp', '#D9731A'],
  ia: ['robot-happy', '#3949AB'],
  instrumental: ['piano', '#37474F'],
  classica: ['violin', '#7B5E3B'],
  jazz: ['trumpet', '#A0522D'],
  reggae: ['music-circle', '#2E9D47'],
  podcast: ['podcast', '#455A64'],
};
const PADRAO = ['music-note-eighth', '#A8843A'];

export const estiloDe = (genero) => {
  const g = norm(genero);
  if (!g) return PADRAO;
  if (ESTILOS[g]) return ESTILOS[g];
  const k = Object.keys(ESTILOS).find((x) => g.includes(x));
  return k ? ESTILOS[k] : PADRAO;
};

// size = tamanho do quadrado; raio igual ao das capas (12).
export default function EstiloIcone({ genero, size = 46, radius = 12, style }) {
  const [icone, cor] = estiloDe(genero);
  return (
    <View style={[{ width: size, height: size, borderRadius: radius, backgroundColor: cor, alignItems: 'center', justifyContent: 'center' }, style]} accessibilityLabel={genero ? `Estilo ${genero}` : 'Música'}>
      <MaterialCommunityIcons name={icone} size={Math.round(size * 0.52)} color="#fff" />
    </View>
  );
}
