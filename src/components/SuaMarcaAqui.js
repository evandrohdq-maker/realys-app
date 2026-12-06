// "Sua marca aqui": vai no lugar dos anúncios, lojas e perfis de exemplo. Espaço vazio no Realyz é
// vaga para uma empresa de verdade; o botão leva para "Anuncie no Realyz" (preços fechados).
import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Text } from '../responsive';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { useStore } from '../store';

const TEXTOS = {
  loja: ['Sua loja aqui', 'Este espaço de destaque da Loja está livre. Mostre seus produtos para clientes verificados por rosto.'],
  comida: ['Seu restaurante aqui', 'Este espaço da Comida está livre. Receba pedidos de clientes reais, sem perfil falso.'],
  mercado: ['Seu mercado aqui', 'Este espaço do Mercado está livre. Ofertas do dia para quem compra perto de você.'],
  servicos: ['Seu serviço aqui', 'Este espaço de Serviços está livre. Clientes reais chamando quem está perto.'],
  negocios: ['Seu anúncio aqui', 'Imóveis, veículos e máquinas: anuncie para compradores verificados.'],
  inicio: ['Sua marca aqui', 'No Realyz não tem perfil falso, nem para enfeitar o app. Cada espaço livre é uma vaga para uma empresa de verdade.'],
  eventos: ['Seu evento aqui', 'Festas, shows e espaços para eventos: venda ingressos para público verificado.'],
};

export default function SuaMarcaAqui({ area = 'inicio', compacto, style }) {
  const { dispatch } = useStore();
  const [titulo, texto] = TEXTOS[area] || TEXTOS.inicio;
  return (
    <View style={[st.vaga, compacto && st.compacto, style]}>
      <View style={st.selo}>
        <Ionicons name="sparkles-outline" size={11} color={colors.primaryDark} />
        <Text style={st.seloT}>Espaço disponível</Text>
      </View>
      <Text style={st.titulo}>{titulo}</Text>
      {!compacto ? <Text style={st.texto}>{texto}</Text> : null}
      <TouchableOpacity onPress={() => dispatch({ type: 'NAV_REQUEST', go: { tab: 'anuncie' } })} style={st.botao} accessibilityLabel="Quero anunciar no Realyz">
        <Text style={st.botaoT}>Quero anunciar</Text>
        <Ionicons name="arrow-forward" size={13} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const st = StyleSheet.create({
  vaga: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.primary, borderRadius: 16, padding: 16, alignItems: 'center', backgroundColor: colors.card, marginBottom: 14 },
  compacto: { padding: 12 },
  selo: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primaryLight, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  seloT: { color: colors.primaryDark, fontSize: 10.5, fontWeight: '800', marginLeft: 4 },
  titulo: { color: colors.text, fontWeight: '800', fontSize: 16, marginTop: 8 },
  texto: { color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 4, lineHeight: 17 },
  botao: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7, marginTop: 10 },
  botaoT: { color: '#fff', fontWeight: '800', fontSize: 12, marginRight: 4 },
});
