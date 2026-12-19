// Guia em formato de rosto (testa arredondada, bochechas, mandíbula afinando e queixo) por cima da câmera.
// Fora do rosto a imagem fica coberta por um véu claro (creme do Realyz), sem escurecer. No celular desenha com o Skia; sem ele, cai num oval simples.
// A versão do navegador está em FaceGuide.web.js.
// progresso (0 a 1): um traço verde vai "fechando" em volta do rosto enquanto a pessoa segura parada.
import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { ESCALA_MOLDURA } from '../rostoRegras';

let SK = null;
try { SK = require('@shopify/react-native-skia'); } catch (e) { SK = null; }

export const ROSTO = 'M50,3 C74,3 89,19 90,45 C91,63 88,80 82,93 C75,108 66,119 58,123 C53,125.5 47,125.5 42,123 C34,119 25,108 18,93 C12,80 9,63 10,45 C11,19 26,3 50,3 Z';

export default function FaceGuide({ cor = '#FFFFFF', longe = false, escala = 1, progresso = 0 }) {
  const [box, setBox] = useState(null);
  const s0 = ESCALA_MOLDURA[longe ? 'longe' : 'perto'] * escala;
  if (!SK) {
    // Sem Skia: oval (largura 70% da altura), centralizado.
    return (
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <View style={{ position: 'absolute', alignSelf: 'center', top: `${50 - 46 * s0}%`, height: `${92 * s0}%`, aspectRatio: 0.72, borderRadius: 9999, borderWidth: 4, borderColor: cor }} />
      </View>
    );
  }
  const { Canvas, Path, Skia, FillType } = SK;
  let corpo = null;
  if (box) {
    // caixa 100 × 130 encaixada no meio da câmera, mantendo a proporção do rosto
    const k = Math.min(box.w / 100, box.h / 130) * s0;
    const ox = box.w / 2 - 50 * k;
    const oy = box.h / 2 - 65 * k - (longe ? 4 : 2) * k;
    const m = Skia.Matrix(); m.translate(ox, oy); m.scale(k, k);
    const rosto = Skia.Path.MakeFromSVGString(ROSTO); rosto.transform(m);
    const fora = Skia.Path.Make(); fora.addRect(Skia.XYWHRect(0, 0, box.w, box.h)); fora.addPath(rosto); fora.setFillType(FillType.EvenOdd);
    corpo = (
      <>
        <Path path={fora} color="rgba(251,248,241,0.55)" />
        <Path path={rosto} color={cor} style="stroke" strokeWidth={4} />
        {progresso > 0 ? <Path path={rosto} color="#22C55E" style="stroke" strokeWidth={8} strokeCap="round" start={0} end={Math.min(1, progresso)} /> : null}
      </>
    );
  }
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {box ? <Canvas style={{ flex: 1 }}>{corpo}</Canvas> : null}
    </View>
  );
}
