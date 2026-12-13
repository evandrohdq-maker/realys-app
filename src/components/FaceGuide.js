// Guia em formato de rosto (oval de ovo: testa mais larga, queixo mais fino) por cima da câmera.
// Fora do rosto a imagem fica um pouco escurecida. No celular desenha com o Skia; sem ele, cai num oval simples.
// A versão do navegador está em FaceGuide.web.js.
import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';

let SK = null;
try { SK = require('@shopify/react-native-skia'); } catch (e) { SK = null; }

export const ROSTO = 'M50,4 C78,4 94,27 94,58 C94,92 77,121 50,126 C23,121 6,92 6,58 C6,27 22,4 50,4 Z';

export default function FaceGuide({ cor = '#FFFFFF', longe = false, escala = 1 }) {
  const [box, setBox] = useState(null);
  const s0 = (longe ? 0.58 : 0.84) * escala;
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
        <Path path={fora} color="rgba(0,0,0,0.38)" />
        <Path path={rosto} color={cor} style="stroke" strokeWidth={4} />
      </>
    );
  }
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {box ? <Canvas style={{ flex: 1 }}>{corpo}</Canvas> : null}
    </View>
  );
}
