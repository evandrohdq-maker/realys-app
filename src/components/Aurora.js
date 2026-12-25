// Aurora: as luzes coloridas atrás das telas (violeta, dourada, azul e rosa), bem devagar.
// Fica parada no fundo; o conteúdo rola por cima. No celular (APK) as luzes não se mexem, para não gastar bateria.
import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { degrade, AURORA } from '../luz';
import { colors } from '../theme';

const WEB = Platform.OS === 'web';
if (WEB && typeof document !== 'undefined' && !document.getElementById('rz-aurora')) {
  const s = document.createElement('style');
  s.id = 'rz-aurora';
  s.textContent = `
  .rz-au{position:absolute;inset:0;overflow:hidden;pointer-events:none;background:#FAF8FF}
  .rz-au i{position:absolute;border-radius:50%;will-change:transform}
  .rz-au i:nth-child(1){width:120%;padding-top:95%;left:-55%;top:-24%;background:radial-gradient(closest-side,rgba(170,130,255,.42),rgba(170,130,255,0));animation:rz-au1 26s ease-in-out infinite alternate}
  .rz-au i:nth-child(2){width:110%;padding-top:90%;right:-52%;top:-4%;background:radial-gradient(closest-side,rgba(255,204,84,.46),rgba(255,204,84,0));animation:rz-au2 31s ease-in-out infinite alternate}
  .rz-au i:nth-child(3){width:120%;padding-top:95%;left:-46%;bottom:-22%;background:radial-gradient(closest-side,rgba(96,200,255,.34),rgba(96,200,255,0));animation:rz-au2 37s ease-in-out infinite alternate}
  .rz-au i:nth-child(4){width:95%;padding-top:80%;right:-38%;bottom:-8%;background:radial-gradient(closest-side,rgba(255,130,200,.30),rgba(255,130,200,0));animation:rz-au1 33s ease-in-out infinite alternate}
  @keyframes rz-au1{to{transform:translate3d(16%,12%,0) scale(1.12)}}
  @keyframes rz-au2{to{transform:translate3d(-14%,10%,0) scale(1.1)}}
  @media (prefers-reduced-motion:reduce){.rz-au i{animation:none}}
  /* Mouse em cima: o que é clicável se levanta e acende (só no computador). */
  @media (hover:hover){[role=button],button,[tabindex="0"]{transition:transform .18s ease,filter .18s ease}
  [role=button]:hover,[tabindex="0"]:hover{filter:brightness(1.045) saturate(1.06)}
  .rz-sobe:hover{transform:translateY(-2px)}}
  `;
  document.head.appendChild(s);
}

export default function Aurora() {
  if (WEB) return React.createElement('div', { className: 'rz-au', 'aria-hidden': true }, [1, 2, 3, 4].map((k) => React.createElement('i', { key: k })));
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg }, degrade(AURORA)]} />;
}
