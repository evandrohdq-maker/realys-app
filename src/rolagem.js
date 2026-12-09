// Rolagem das telas: enquanto a pessoa rola a lista, a flor da Lotus sai da frente (para não tapar
// botões como "Grátis" ou "Comprar") e volta logo que a tela para.
import { useEffect, useState } from 'react';

const VOLTA_MS = 700; // quanto tempo depois de parar a flor volta
let rolando = false;
let timer = null;
const ouvintes = new Set();
const muda = (v) => {
  if (rolando === v) return;
  rolando = v;
  ouvintes.forEach((fn) => fn(v));
};

// Começou a rolar (dedo na tela ou embalo): esconde na hora.
export function comecouRolar() {
  clearTimeout(timer);
  muda(true);
}
// Soltou o dedo ou o embalo acabou: volta depois de um instante (se vier embalo, ele cancela).
export function parouRolar() {
  clearTimeout(timer);
  timer = setTimeout(() => muda(false), VOLTA_MS);
}
// Props para pôr em qualquer ScrollView/FlatList vertical.
export const avisosDeRolagem = {
  onScrollBeginDrag: comecouRolar,
  onMomentumScrollBegin: comecouRolar,
  onScrollEndDrag: parouRolar,
  onMomentumScrollEnd: parouRolar,
};

export function useRolando() {
  const [v, setV] = useState(rolando);
  useEffect(() => {
    ouvintes.add(setV);
    return () => ouvintes.delete(setV);
  }, []);
  return v;
}
