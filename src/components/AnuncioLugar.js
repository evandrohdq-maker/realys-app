// Anúncio (Turbinar) num lugar do app: <AnuncioLugar lugar="inicio" />.
// O servidor escolhe pela regra dos lugares (server/src/anuncios.js): nos lugares de passeio (feed do
// Início, Lives, painel do prestador) entra qualquer classe, variando os assuntos; nos de procura
// (Hospedagem, Comida, Loja, Serviços...) só a classe daquele assunto; Notícias, carrinho, pagamento
// e conversas não têm anúncio.
// Mostra um cartão discreto com a marca "Patrocinado"; tocar abre o Reel. Campanha comunitária de
// órgão público (evento da comunidade ou solicitação aos prestadores) aparece como "Comunitário · Gov",
// grátis, só no espaço que sobra depois dos anúncios pagos. A visualização é contada
// uma vez por pessoa (cobra o anunciante só pelo entregue).
import React, { useEffect, useState } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text } from '../responsive';
import { Ionicons } from '@expo/vector-icons';
import { api, serverOn, mediaUrl } from '../api';
import { areaQuery } from '../geo';
import { colors } from '../theme';
import { Photo } from './ui';
import { reelLocal, eventoAnuncio } from '../serverReels';
import { ReelsViewer } from './Reels';
import { useStore } from '../store';
import { abrirLicitacoes } from './Licitacoes';

export default function AnuncioLugar({ lugar, style }) {
  const [ad, setAd] = useState(null);
  const [aberto, setAberto] = useState(false);
  const { dispatch } = useStore();
  useEffect(() => {
    if (!serverOn() || !lugar) return undefined;
    let vivo = true;
    areaQuery()
      .catch(() => '')
      .then((q) => api('GET', `/turbinados?lugar=${lugar}&limite=1${q}`))
      .then((l) => {
        const a = (l || []).find((x) => x.reel || x.evento || x.pedido);
        if (vivo && a) setAd(a);
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [lugar]);
  useEffect(() => {
    if (ad) eventoAnuncio(ad.id, 'view');
  }, [ad]);
  if (!ad) return null;
  if (!ad.reel) {
    // Campanha comunitária do órgão: evento da comunidade ou solicitação aos prestadores.
    const ev = ad.evento;
    const pd = ad.pedido;
    const abrir = () => {
      eventoAnuncio(ad.id, 'clique');
      if (pd) return abrirLicitacoes('pedidos');
      dispatch({ type: 'NAV_REQUEST', go: { top: 'eventos' } });
    };
    return (
      <View style={style}>
        <TouchableOpacity onPress={abrir} accessibilityRole="button" accessibilityLabel={`Comunitário: ${ev ? ev.titulo : pd ? pd.titulo : ''}`} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.primary, padding: 8, marginVertical: 6 }}>
          <View style={{ width: 64, height: 64, borderRadius: 10, overflow: 'hidden', backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' }}>
            {ev && ev.capa ? <Photo uri={mediaUrl(ev.capa)} style={{ width: 64, height: 64 }} /> : <Ionicons name={pd ? 'document-text-outline' : 'calendar-outline'} size={24} color={colors.primaryDark} />}
          </View>
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text numberOfLines={1} style={{ color: colors.primaryDark, fontSize: 11, fontWeight: '800' }}>Comunitário · Gov · {ad.autor.name}</Text>
            <Text numberOfLines={2} style={{ color: colors.text, fontWeight: '700', marginTop: 2 }}>{ev ? ev.titulo : pd ? `Pedido de orçamento: ${pd.titulo}` : ''}</Text>
            {ev ? <Text numberOfLines={1} style={{ color: colors.muted, fontSize: 12 }}>{[ev.quando, ev.local].filter(Boolean).join(' · ')}</Text> : pd ? <Text numberOfLines={1} style={{ color: colors.muted, fontSize: 12 }}>{pd.cidade} · toque para orçar</Text> : null}
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </TouchableOpacity>
      </View>
    );
  }
  const reel = { ...reelLocal({ ...ad.reel, autor: { id: ad.autor.id, nome: ad.autor.name }, area: 'comunidade', turbinado: true, turbinadoId: ad.id }), ad: true };
  return (
    <View style={style}>
      <TouchableOpacity
        onPress={() => (eventoAnuncio(ad.id, 'clique'), setAberto(true))}
        accessibilityRole="button"
        accessibilityLabel={`Patrocinado: ${ad.reel.titulo || ad.autor.name}`}
        style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: 8, marginVertical: 6 }}
      >
        <View style={{ width: 64, height: 64, borderRadius: 10, overflow: 'hidden', backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center' }}>
          {ad.reel.poster ? <Photo uri={mediaUrl(ad.reel.poster)} style={{ width: 64, height: 64 }} /> : <Ionicons name="play" size={22} color={colors.primary} />}
        </View>
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '700' }}>Patrocinado · {ad.autor.name}</Text>
          <Text numberOfLines={2} style={{ color: colors.text, fontWeight: '700', marginTop: 2 }}>{ad.reel.titulo || 'Veja o vídeo'}</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.muted} />
      </TouchableOpacity>
      {aberto ? <ReelsViewer reels={[reel]} index={0} onClose={() => setAberto(false)} /> : null}
    </View>
  );
}
