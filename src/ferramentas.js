// Páginas de trabalho do Realyz, que abrem por cima de qualquer tela: abrirFerramenta('estudio').
import { useEffect, useState } from 'react';

let aberta = null;
const subs = new Set();
const avisa = () => subs.forEach((f) => f());
export function abrirFerramenta(k) {
  aberta = k;
  avisa();
}
export function fecharFerramenta() {
  aberta = null;
  avisa();
}
export function useFerramenta() {
  const [, tick] = useState(0);
  useEffect(() => {
    const f = () => tick((n) => n + 1);
    subs.add(f);
    return () => subs.delete(f);
  }, []);
  return aberta;
}
