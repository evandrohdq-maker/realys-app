// Aurora: as luzes coloridas atrás das telas (azul escuro no canto de cima, verde escuro do outro lado).
// Ficam paradas de propósito: mexendo, elas deixavam a rolagem travada no computador.
import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { degrade, AURORA } from '../luz';
import { colors } from '../theme';

const WEB = Platform.OS === 'web';
if (WEB && typeof document !== 'undefined' && !document.getElementById('rz-aurora')) {
  const s = document.createElement('style');
  s.id = 'rz-aurora';
  s.textContent = `
  .rz-au{position:absolute;inset:0;overflow:hidden;pointer-events:none;background:${AURORA},#F7FAFC}
  @media (min-width:900px){.rz-au{background:radial-gradient(ellipse 34% 95% at 0% 0%,rgba(14,42,122,.80),rgba(14,42,122,0)),radial-gradient(ellipse 36% 110% at 100% 25%,rgba(3,84,58,.80),rgba(3,84,58,0)),radial-gradient(ellipse 30% 60% at 0% 100%,rgba(14,42,122,.34),rgba(14,42,122,0)),#F4F8FB}}
  /* Mouse em cima: o que é clicável se levanta e acende (só no computador). */
  @media (hover:hover){[role=button],button,[tabindex="0"]{transition:transform .18s ease,filter .18s ease}
  [role=button]:hover,[tabindex="0"]:hover{filter:brightness(1.045) saturate(1.06)}
  .rz-sobe:hover{transform:translateY(-2px)}}
  `;
  document.head.appendChild(s);
}

export default function Aurora() {
  if (WEB) return React.createElement('div', { className: 'rz-au', 'aria-hidden': true });
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg }, degrade(AURORA)]} />;
}
