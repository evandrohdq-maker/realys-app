// Ícone do Realyz com luz própria: quadradinho arredondado com degradê, brilho por dentro e sombra da
// mesma cor. Cada área tem a sua cor, para achar de longe. apagado = versão clara (não escolhido).
// solto = só o ícone na cor da área, sem o quadrado atrás (menus de cima, de baixo e do computador).
import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { degrade } from '../luz';

export const LUZES = {
  inicio: ['#FFD968', '#E79A12'], perfil: ['#FFD968', '#E79A12'], ouro: ['#FFD968', '#E79A12'],
  noticias: ['#6CC6FF', '#2563EB'], loja: ['#B79BFF', '#6A3DF0'], negocios: ['#5EE0C4', '#0E8F8A'],
  comida: ['#FFB26B', '#F0522B'], servicos: ['#7FB6FF', '#3B5BEB'], eventos: ['#FF9ADB', '#C026D3'],
  viagens: ['#7DE3F4', '#0891B2'], play: ['#C6A2FF', '#7C3AED'], trends: ['#FFC26B', '#EA580C'],
  aovivo: ['#FF8E9E', '#E11D48'], promo: ['#FF8E9E', '#E11D48'], explorar: ['#A5B0CF', '#4B5578'], verde: ['#7BE8A8', '#0E9F5B'],
};
const APELIDO = { stories: 'inicio', comunidade: 'inicio', home: 'loja', food: 'comida', stream: 'play', musicas: 'play', lives: 'aovivo', hospedagem: 'viagens', bens: 'negocios', painel: 'ouro', prestar: 'ouro', propostas: 'ouro', clientes: 'noticias', agenda: 'servicos', estoque: 'trends', caixa: 'verde', ganhos: 'verde', negocio: 'negocios', rh: 'eventos', pagina: 'play', orgao: 'servicos', solicitacoes: 'negocios', geral: 'ouro', sistema: 'servicos', mercado: 'negocios', moderacao: 'aovivo', suporte: 'viagens', cadastros: 'verde' };
export const luzDe = (k) => LUZES[k] || LUZES[APELIDO[k]] || LUZES.ouro;

export default function IconeLuz({ nome, area, luz, size = 40, apagado, solto, style }) {
  const [a, b] = luz || luzDe(area);
  if (solto) return <Ionicons name={nome} size={size} color={b} style={style} />;
  const raio = Math.round(size * 0.34);
  return (
    <View
      style={[
        { width: size, height: size, borderRadius: raio, alignItems: 'center', justifyContent: 'center', overflow: 'visible' },
        apagado
          ? { backgroundColor: a + '2E', ...degrade(`linear-gradient(150deg, rgba(255,255,255,0.9) 0%, ${a}40 100%)`), boxShadow: `0 6px 14px -8px ${b}66` }
          : { backgroundColor: b, ...degrade(`linear-gradient(150deg, ${a} 0%, ${b} 100%)`), boxShadow: `0 8px 18px -7px ${b}B0` },
        style,
      ]}
    >
      <Ionicons name={nome} size={Math.round(size * 0.52)} color={apagado ? b : '#FFFFFF'} />
    </View>
  );
}
