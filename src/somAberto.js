// Vídeo com som aberto agora (vídeo de apresentação, vídeos das publicações...).
// Enquanto um vídeo com som está aberto, o "abrir Lotus" (microfone sempre ouvindo) fica desligado:
// o reconhecimento de voz do Android pega o áudio do celular e deixava o vídeo sem som.
import { useEffect, useState } from 'react';

let abertos = 0;
const subs = new Set();
const avisar = () => subs.forEach((fn) => fn(abertos > 0));

export function useSomAberto(ativo = true) {
  useEffect(() => {
    if (!ativo) return;
    abertos += 1;
    avisar();
    return () => {
      abertos = Math.max(0, abertos - 1);
      avisar();
    };
  }, [ativo]);
}

export function useTemSomAberto() {
  const [on, setOn] = useState(abertos > 0);
  useEffect(() => {
    subs.add(setOn);
    return () => subs.delete(setOn);
  }, []);
  return on;
}

// Fora de um componente (ex.: transcrever um áudio): para o ouvinte da Lotus e devolve a função que solta.
export function pausarOuvinte() {
  abertos += 1;
  avisar();
  let solto = false;
  return () => {
    if (solto) return;
    solto = true;
    abertos = Math.max(0, abertos - 1);
    avisar();
  };
}
