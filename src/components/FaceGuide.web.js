// Guia em formato de rosto (testa arredondada, bochechas, mandíbula afinando e queixo) por cima da câmera.
// Fora do rosto a imagem fica coberta por um véu claro (creme do Realyz), para a pessoa saber onde encaixar.
// Versão do navegador (SVG). No celular: FaceGuide.js.
import React from 'react';
import { ESCALA_MOLDURA } from '../rostoRegras';

// Contorno do rosto numa caixa de 100 × 130.
export const ROSTO = 'M50,3 C74,3 89,19 90,45 C91,63 88,80 82,93 C75,108 66,119 58,123 C53,125.5 47,125.5 42,123 C34,119 25,108 18,93 C12,80 9,63 10,45 C11,19 26,3 50,3 Z';

export default function FaceGuide({ cor = '#FFFFFF', longe = false, escala = 1, progresso = 0 }) {
  // perto: o rosto ocupa a maior parte da caixa; longe: um rosto menor no meio
  const s = ESCALA_MOLDURA[longe ? 'longe' : 'perto'] * escala;
  const tx = 50 - 50 * s;
  const ty = 65 - 65 * s - (longe ? 4 : 2);
  return (
    <svg viewBox="0 0 100 130" preserveAspectRatio="xMidYMid meet" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} aria-hidden="true">
      <path fillRule="evenodd" fill="rgba(251,248,241,0.55)" d={`M-200,-200 H300 V330 H-200 Z ${ROSTO}`} transform={`translate(${tx} ${ty}) scale(${s})`} />
      <path d={ROSTO} fill="none" stroke={cor} strokeWidth={2.4 / s} transform={`translate(${tx} ${ty}) scale(${s})`} style={{ transition: 'stroke .25s' }} />
      {progresso > 0 ? (
        <path d={ROSTO} fill="none" stroke="#22C55E" strokeWidth={5 / s} strokeLinecap="round" pathLength={1} strokeDasharray={`${Math.min(1, progresso)} 1`} transform={`translate(${tx} ${ty}) scale(${s})`} style={{ transition: 'stroke-dasharray .3s' }} />
      ) : null}
    </svg>
  );
}
