// Anúncio do artista no feed do Início (pacote do artista): capa, música, "Ouvir trecho" (até 30 s)
// e os botões "Comprar esta música" e "Conferir a página". O servidor escolhe quem aparece e cuida
// para cada pessoa ver o mesmo artista só 1 vez a cada 3 dias.
import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { Text } from '../responsive';
import { Ionicons } from '@expo/vector-icons';
import { api, serverOn, API_URL } from '../api';
import { useStore } from '../store';
import { playRadio, stopRadio } from '../radio';
import { openArtist } from '../music';
import { isVerified } from './BioGate';
import { Photo } from './ui';
import { colors } from '../theme';

const cheio = (u) => (u && u.startsWith('/') ? API_URL + u : u);
const brl = (v) => 'R$ ' + Number(v || 0).toFixed(2).replace('.', ',');

export default function ArtistaPatrocinado() {
  const { state, dispatch } = useStore();
  const [an, setAn] = useState(null);
  const [tocando, setTocando] = useState(false);
  const timer = useRef(null);
  useEffect(() => {
    if (!serverOn()) return;
    const eu = state.user && state.user.serverId;
    api('GET', `/artistas/anuncio${eu ? `?eu=${eu}` : ''}`).then((r) => setAn(r && r.anuncio)).catch(() => {});
    return () => clearTimeout(timer.current);
  }, []);
  if (!an || !an.faixa) return null;
  const f = an.faixa;
  const capa = cheio(f.albumCover || f.cover || an.foto);
  const clique = () => api('POST', `/artistas/anuncio/${an.artistaId}/clique`).catch(() => {});
  const ouvir = () => {
    clearTimeout(timer.current);
    if (tocando) {
      stopRadio();
      return setTocando(false);
    }
    playRadio({ id: 'anuncio-' + f.id, name: f.title, url: cheio(f.url), logo: capa || null, artist: an.artista, start: an.inicio || 0, anuncio: true, emoji: '🎵' });
    setTocando(true);
    // Trecho de até 30 s.
    timer.current = setTimeout(() => (stopRadio(), setTocando(false)), (an.duracao || 30) * 1000);
  };
  const comprar = () => {
    clique();
    if (!isVerified(state)) return dispatch({ type: 'BIO_GATE' });
    dispatch({ type: 'ADD_MUSIC_CART', track: { id: 'srv_' + f.id, price: f.price, title: f.title, artist: an.artista } });
    Alert.alert('No carrinho 🛒', `"${f.title}" foi para o carrinho. Confirme a compra lá.`, [
      { text: 'Continuar', style: 'cancel' },
      { text: 'Ver carrinho', onPress: () => dispatch({ type: 'OPEN_CART' }) },
    ]);
  };
  const pagina = () => (clique(), openArtist(an.artista, an.artistaId));
  const botoes = an.cta === 'pagina' ? [['pagina', 'Conferir a página'], ['comprar', `Comprar · ${brl(f.price)}`]] : [['comprar', `Comprar · ${brl(f.price)}`], ['pagina', 'Conferir a página']];
  return (
    <View style={st.card}>
      <View style={st.topo}>
        <Ionicons name="musical-notes" size={14} color={colors.muted} />
        <Text style={st.tag}>Patrocinado · Artista em destaque</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <TouchableOpacity onPress={ouvir} style={st.capa} accessibilityLabel={tocando ? 'Parar o trecho' : 'Ouvir o trecho'}>
          {capa ? <Photo uri={capa} style={StyleSheet.absoluteFill} /> : null}
          <View style={st.play}>
            <Ionicons name={tocando ? 'pause' : 'play'} size={22} color="#fff" />
          </View>
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text numberOfLines={1} style={st.titulo}>{f.title}</Text>
          <Text numberOfLines={1} style={st.artista} onPress={pagina}>{an.artista}</Text>
          <Text style={st.dica}>{tocando ? 'Tocando o trecho…' : 'Toque na capa para ouvir um trecho'}</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', marginTop: 12 }}>
        {botoes.map(([k, l], i) => (
          <TouchableOpacity key={k} onPress={k === 'comprar' ? comprar : pagina} style={[st.btn, i === 0 ? st.btnPrinc : st.btnSec, i === 0 && { marginRight: 8 }]}>
            <Text numberOfLines={1} style={[st.btnTxt, i === 0 && { color: '#fff' }]}>{l}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  topo: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  tag: { color: colors.muted, fontSize: 11.5, fontWeight: '700', marginLeft: 6 },
  capa: { width: 78, height: 78, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center' },
  play: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  titulo: { color: colors.text, fontWeight: '800', fontSize: 15 },
  artista: { color: colors.primaryDark || colors.text, fontWeight: '700', fontSize: 13, marginTop: 2 },
  dica: { color: colors.muted, fontSize: 11.5, marginTop: 4 },
  btn: { flex: 1, minHeight: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  btnPrinc: { backgroundColor: colors.text },
  btnSec: { borderWidth: 1, borderColor: colors.border },
  btnTxt: { color: colors.text, fontWeight: '800', fontSize: 12.5 },
});
