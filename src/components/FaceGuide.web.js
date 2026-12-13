// Guia em formato de rosto (oval de ovo: testa mais larga, queixo mais fino) por cima da câmera.
// Fora do rosto a imagem fica um pouco escurecida, para a pessoa saber onde encaixar.
// Versão do navegador (SVG). No celular: FaceGuide.js.
import React from 'react';

// Contorno do rosto numa caixa de 100 × 130.
export const ROSTO = 'M50,4 C78,4 94,27 94,58 C94,92 77,121 50,126 C23,121 6,92 6,58 C6,27 22,4 50,4 Z';

export default function FaceGuide({ cor = '#FFFFFF', longe = false, escala = 1 }) {
  // perto: o rosto ocupa a maior parte da caixa; longe: um rosto menor no meio
  const s = (longe ? 0.58 : 0.84) * escala;
  const tx = 50 - 50 * s;
  const ty = 65 - 65 * s - (longe ? 4 : 2);
  return (
    <svg viewBox="0 0 100 130" preserveAspectRatio="xMidYMid meet" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} aria-hidden="true">
      <path fillRule="evenodd" fill="rgba(0,0,0,0.38)" d={`M-200,-200 H300 V330 H-200 Z ${ROSTO}`} transform={`translate(${tx} ${ty}) scale(${s})`} />
      <path d={ROSTO} fill="none" stroke={cor} strokeWidth={2.4 / s} transform={`translate(${tx} ${ty}) scale(${s})`} style={{ transition: 'stroke .25s' }} />
    </svg>
  );
}
