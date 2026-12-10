// Galeria do artista (músicas): abre ao tocar no nome ou na foto do artista (lista de músicas,
// mini player e a faixa "Artistas" da Galeria). Página escura, com as capas grandes:
//   Topo: capa larga, foto, nome, cidade e desde quando canta; Tocar e Aleatório.
//   Números (músicas, plays, vendas) · Lançamento (o álbum mais novo, em destaque)
//   Mais tocadas (com o preço para comprar) · Álbuns e singles (capas grandes, rolando de lado)
//   Fotos (toque para ver grande) · História · Contratar para show · Perfil social.
// Tocar num álbum abre a página do álbum: capa grande no meio, Tocar/Aleatório, Comprar o álbum
// e as faixas numeradas. Comprar só põe no carrinho: a compra é confirmada lá.
import React, { useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Modal, ScrollView, Alert, useWindowDimensions, Image, Linking } from 'react-native';
import { Text } from '../responsive';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../store';
import { colors, brl } from '../theme';
import EstiloIcone from './EstiloIcone';
import { Photo } from './ui';
import { useMusic, useArtistOpen, closeArtist, artistTracks, playTrack, paginaDoArtista, irParaMusicas } from '../music';
import { serverOn } from '../api';
import { useRadioNow } from './RadioKit';
import { stopRadio } from '../radio';
import { memberByName } from '../people';
import { HireButton } from './ArtistBooking';
import { allArtists } from '../artistShows';
import { isVerified } from './BioGate';
import { tipoDeMusica } from '../artistaTipos';

const GOLD = colors.gold;
const FUNDO = '#0E0D0B';
const CARTAO = '#1B1915';
const short = (n) => (n >= 1000000 ? (n / 1000000).toFixed(1).replace('.0', '') + ' mi' : n >= 1000 ? (n / 1000).toFixed(1).replace('.0', '') + ' mil' : String(n || 0));
const embaralhar = (l) => [...l].sort(() => Math.random() - 0.5);

export function ArtistSheetHost() {
  const a = useArtistOpen();
  useMusic(); // atualiza se o artista publicar música nova
  if (!a) return null;
  return <ArtistSheet key={a.id || a.name} name={a.name} id={a.id} />;
}

// Sem servidor (ou artista das músicas livres): monta a galeria com as músicas do app.
function paginaLocal(name) {
  const tracks = artistTracks(name);
  const grupos = new Map();
  tracks.forEach((t) => {
    const k = t.album || '';
    if (!grupos.has(k)) grupos.set(k, { nome: t.album || 'Singles', single: !t.album, capa: t.albumCover || t.cover, ano: t.albumYear || null, musicas: [] });
    grupos.get(k).musicas.push(t);
  });
  return {
    nome: name,
    foto: null,
    capa: (tracks.find((t) => t.cover) || {}).cover || null,
    historia: null,
    fotos: [],
    albuns: [...grupos.values()],
    maisTocadas: [...tracks].sort((a, b) => (b.plays || 0) - (a.plays || 0)).slice(0, 5),
    numeros: { musicas: tracks.length, plays: tracks.reduce((n, t) => n + (t.plays || 0), 0), vendas: null },
  };
}

function useComprar() {
  const { state, dispatch } = useStore();
  const bought = state.boughtMedia || {};
  const noCarrinho = (t) => (state.musicCart || []).some((x) => x.id === t.id);
  const minha = (t) => !!bought[t.id] || t.mine;
  const por = (lista) => {
    if (!isVerified(state)) return dispatch({ type: 'BIO_GATE' });
    const novas = lista.filter((t) => !t.free && !minha(t) && !noCarrinho(t));
    novas.forEach((t) => dispatch({ type: 'ADD_MUSIC_CART', track: { id: t.id, price: t.price, title: t.title, artist: t.artist } }));
    if (!novas.length) return dispatch({ type: 'OPEN_CART' });
    Alert.alert('No carrinho 🛒', novas.length === 1 ? `"${novas[0].title}" foi para o carrinho. Confirme a compra lá.` : `${novas.length} músicas foram para o carrinho. Confirme a compra lá.`, [
      { text: 'Continuar ouvindo', style: 'cancel' },
      { text: 'Ver carrinho', onPress: () => dispatch({ type: 'OPEN_CART' }) },
    ]);
  };
  return { por, minha, noCarrinho };
}

function Preco({ t, compra }) {
  if (t.free) return <Text style={st.gratis}>Grátis</Text>;
  if (compra.minha(t)) return <Ionicons name="checkmark-circle" size={20} color={GOLD} accessibilityLabel="Já é sua" />;
  return (
    <TouchableOpacity style={st.preco} onPress={() => compra.por([t])} accessibilityLabel={compra.noCarrinho(t) ? `${t.title} está no carrinho` : `Comprar ${t.title}, ${brl(t.price)}`}>
      <Ionicons name={compra.noCarrinho(t) ? 'cart' : 'cart-outline'} size={13} color={FUNDO} />
      <Text style={st.precoT}>{compra.noCarrinho(t) ? 'No carrinho' : brl(t.price)}</Text>
    </TouchableOpacity>
  );
}

function ArtistSheet({ name, id }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const W = Math.min(width, 720);
  const { dispatch } = useStore();
  const n = useRadioNow();
  const compra = useComprar();
  const [pag, setPag] = useState(() => paginaLocal(name));
  const [album, setAlbum] = useState(null);
  const [foto, setFoto] = useState(null);
  const [lerTudo, setLerTudo] = useState(false);
  useEffect(() => {
    if (!id || !serverOn()) return undefined;
    let vivo = true;
    paginaDoArtista(id)
      .then((p) => vivo && p && setPag(p))
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [id]);
  const nome = pag.nome || name;
  const todas = pag.albuns.flatMap((a) => a.musicas);
  const generos = [...new Set(todas.map((t) => t.genre).filter(Boolean))].slice(0, 3).join(' · ');
  const member = memberByName(name);
  const playingId = n.radio && n.radio.track && n.status !== 'parado' ? n.radio.id : null;
  const tocar = (t, lista) => (playingId === t.id ? stopRadio() : playTrack(t, lista));
  const tocarTudo = (lista) => lista[0] && playTrack(lista[0], lista);
  const aleatorio = (lista) => {
    const l = embaralhar(lista);
    if (l[0]) playTrack(l[0], l);
  };
  const capa = pag.capa || (pag.albuns[0] && pag.albuns[0].capa);
  const lancamento = pag.albuns.find((a) => !a.single) || null;
  // Comediante, ator, mágico…: sem músicas, a página fica com fotos, história e contratar.
  const musico = tipoDeMusica(pag.tipos || []) || todas.length > 0;
  const meta = [pag.cidade, pag.desde ? `desde ${pag.desde}` : null, generos].filter(Boolean).join(' · ');

  const Linha = ({ t, i, lista, sub }) => {
    const on = playingId === t.id;
    return (
      <TouchableOpacity style={st.linha} onPress={() => tocar(t, lista)} activeOpacity={0.8} accessibilityLabel={on ? `Parar ${t.title}` : `Ouvir ${t.title}`}>
        {i != null ? <Text style={[st.num, on && { color: GOLD }]}>{on ? '♪' : i + 1}</Text> : null}
        {sub !== false ? (
          <View style={st.mini}>
            {t.cover || t.albumCover ? <Photo uri={t.albumCover || t.cover} style={StyleSheet.absoluteFill} fallback={t.emoji} /> : <EstiloIcone genero={t.genre} style={StyleSheet.absoluteFill} />}
          </View>
        ) : null}
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={[st.faixa, on && { color: GOLD }]} numberOfLines={1}>{t.title}</Text>
          <Text style={st.faixaSub} numberOfLines={1}>{[sub === false ? null : t.album || 'Single', t.plays ? `${short(t.plays)} plays` : null].filter(Boolean).join(' · ')}</Text>
        </View>
        <Preco t={t} compra={compra} />
      </TouchableOpacity>
    );
  };

  // ---------- Página do álbum ----------
  if (album) {
    const lista = album.musicas;
    const faltam = lista.filter((t) => !t.free && !compra.minha(t));
    const total = faltam.reduce((s, t) => s + (t.price || 0), 0);
    const C = Math.min(W * 0.72, 320);
    return (
      <Modal visible animationType="slide" onRequestClose={() => setAlbum(null)}>
        <ScrollView style={{ flex: 1, backgroundColor: FUNDO }} contentContainerStyle={{ paddingBottom: 40 + insets.bottom, alignItems: 'center' }}>
          <View style={[st.topoAlbum, { paddingTop: insets.top + 8 }]}>
            <TouchableOpacity onPress={() => setAlbum(null)} style={st.voltar} accessibilityLabel="Voltar para o artista">
              <Ionicons name="chevron-back" size={22} color="#fff" />
            </TouchableOpacity>
          </View>
          <View style={[st.capaAlbum, { width: C, height: C }]}>
            {album.capa ? <Photo uri={album.capa} style={StyleSheet.absoluteFill} /> : <Ionicons name="disc" size={C * 0.4} color={GOLD} />}
          </View>
          <Text style={st.albumNome} numberOfLines={2}>{album.nome}</Text>
          <Text style={st.albumArtista} onPress={() => setAlbum(null)}>{nome}</Text>
          <Text style={st.albumMeta}>{[album.single ? 'Singles' : 'Álbum', lista[0] && lista[0].genre, album.ano].filter(Boolean).join(' · ')}</Text>
          <View style={st.botoes}>
            <TouchableOpacity style={st.tocar} onPress={() => tocarTudo(lista)} accessibilityLabel={`Tocar ${album.nome}`}>
              <Ionicons name="play" size={18} color={FUNDO} />
              <Text style={st.tocarT}>Tocar</Text>
            </TouchableOpacity>
            <TouchableOpacity style={st.aleat} onPress={() => aleatorio(lista)} accessibilityLabel={`Tocar ${album.nome} em ordem aleatória`}>
              <Ionicons name="shuffle" size={18} color={GOLD} />
              <Text style={st.aleatT}>Aleatório</Text>
            </TouchableOpacity>
          </View>
          {faltam.length > 1 ? (
            <TouchableOpacity style={st.comprarAlbum} onPress={() => compra.por(faltam)} accessibilityLabel={`Comprar o álbum, ${brl(total)}`}>
              <Ionicons name="cart-outline" size={16} color={GOLD} />
              <Text style={{ color: GOLD, fontWeight: '800', marginLeft: 6 }}>Comprar o álbum · {brl(total)}</Text>
            </TouchableOpacity>
          ) : null}
          <View style={{ alignSelf: 'stretch', marginTop: 10 }}>
            {lista.map((t, i) => <Linha key={t.id} t={t} i={i} lista={lista} sub={false} />)}
          </View>
          <Text style={st.rodape}>{lista.length} música{lista.length === 1 ? '' : 's'}{album.ano ? ` · lançado em ${album.ano}` : ''}</Text>
          <Text style={st.rodape}>Ouvir é livre, com propaganda. Comprando, a música é sua para baixar, e o artista recebe 100% do valor dele.</Text>
        </ScrollView>
      </Modal>
    );
  }

  // ---------- Página do artista ----------
  const capaW = Math.min(170, W * 0.42);
  return (
    <Modal visible animationType="slide" onRequestClose={closeArtist}>
      <ScrollView style={{ flex: 1, backgroundColor: FUNDO }} contentContainerStyle={{ paddingBottom: 40 + insets.bottom }}>
        <View style={[st.hero, { height: Math.min(W * 0.95, 420) }]}>
          {capa ? <Photo uri={capa} style={StyleSheet.absoluteFill} /> : null}
          {/* Escurece de baixo para cima, para o nome aparecer bem em cima da foto. */}
          <View style={[st.sombra, { top: '35%', opacity: 0.35 }]} />
          <View style={[st.sombra, { top: '55%', opacity: 0.6 }]} />
          <View style={[st.sombra, { top: '75%', opacity: 0.9 }]} />
          <TouchableOpacity onPress={closeArtist} style={[st.voltar, { position: 'absolute', left: 12, top: insets.top + 8 }]} accessibilityLabel="Fechar a galeria do artista">
            <Ionicons name="chevron-down" size={22} color="#fff" />
          </TouchableOpacity>
          {/* Um toque e volta para a página das Músicas (galeria, playlists…). */}
          <TouchableOpacity onPress={() => irParaMusicas(dispatch)} style={[st.voltar, st.irMusicas, { position: 'absolute', right: 12, top: insets.top + 8 }]} accessibilityLabel="Ir para a página das Músicas">
            <Ionicons name="musical-notes" size={16} color="#fff" />
            <Text style={st.irMusicasT}>Músicas</Text>
          </TouchableOpacity>
          <View style={st.heroTexto}>
            {pag.foto ? <Photo uri={pag.foto} style={st.foto} /> : null}
            <Text style={st.tipo}>{(pag.tipos && pag.tipos.length ? pag.tipos.join(' · ') : 'Artista').toUpperCase()}</Text>
            <Text style={st.nome} numberOfLines={2}>{nome}</Text>
            {meta ? <Text style={st.meta} numberOfLines={1}>{meta}</Text> : null}
          </View>
        </View>

        <View style={[st.botoes, { paddingHorizontal: 16 }]}>
          {todas.length ? (
          <>
          <TouchableOpacity style={st.tocar} onPress={() => tocarTudo(todas)} disabled={!todas.length} accessibilityLabel={`Tocar as músicas de ${nome}`}>
            <Ionicons name="play" size={18} color={FUNDO} />
            <Text style={st.tocarT}>Tocar</Text>
          </TouchableOpacity>
          <TouchableOpacity style={st.aleat} onPress={() => aleatorio(todas)} disabled={!todas.length} accessibilityLabel={`Tocar as músicas de ${nome} em ordem aleatória`}>
            <Ionicons name="shuffle" size={18} color={GOLD} />
            <Text style={st.aleatT}>Aleatório</Text>
          </TouchableOpacity>
          </>
          ) : null}
          {member ? (
            <TouchableOpacity
              style={st.redondo}
              onPress={() => {
                closeArtist();
                dispatch({ type: 'OPEN_PROFILE', id: member.id });
              }}
              accessibilityLabel={`Perfil social de ${nome}`}
            >
              <Ionicons name="person-outline" size={19} color="#fff" />
            </TouchableOpacity>
          ) : null}
        </View>

        {todas.length ? (
        <View style={st.numeros}>
          {[
            [pag.numeros.musicas, 'músicas'],
            [short(pag.numeros.plays), 'plays'],
            ...(pag.numeros.vendas != null ? [[short(pag.numeros.vendas), 'vendas']] : []),
            [pag.albuns.filter((a) => !a.single).length, 'álbuns'],
          ].map(([v, l]) => (
            <View key={l} style={{ alignItems: 'center', flex: 1 }}>
              <Text style={st.numV}>{v}</Text>
              <Text style={st.numL}>{l}</Text>
            </View>
          ))}
        </View>
        ) : null}

        {lancamento ? (
          <>
            <Text style={st.h}>Lançamento</Text>
            <TouchableOpacity style={st.destaque} onPress={() => setAlbum(lancamento)} activeOpacity={0.85} accessibilityLabel={`Abrir o álbum ${lancamento.nome}`}>
              <View style={st.destaqueCapa}>{lancamento.capa ? <Photo uri={lancamento.capa} style={StyleSheet.absoluteFill} /> : <Ionicons name="disc" size={48} color={GOLD} />}</View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={st.destaqueEt}>{lancamento.ano ? `ÁLBUM · ${lancamento.ano}` : 'ÁLBUM'}</Text>
                <Text style={st.destaqueNome} numberOfLines={2}>{lancamento.nome}</Text>
                <Text style={st.faixaSub}>{lancamento.musicas.length} música{lancamento.musicas.length === 1 ? '' : 's'}</Text>
                <TouchableOpacity style={[st.tocar, { alignSelf: 'flex-start', height: 36, marginTop: 10, paddingHorizontal: 14 }]} onPress={() => tocarTudo(lancamento.musicas)} accessibilityLabel={`Tocar ${lancamento.nome}`}>
                  <Ionicons name="play" size={15} color={FUNDO} />
                  <Text style={[st.tocarT, { fontSize: 13 }]}>Tocar</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </>
        ) : null}

        {pag.maisTocadas.length ? (
          <>
            <Text style={st.h}>Mais tocadas</Text>
            {pag.maisTocadas.map((t, i) => <Linha key={t.id} t={t} i={i} lista={pag.maisTocadas} />)}
          </>
        ) : null}

        {pag.albuns.length ? (
          <>
            <Text style={st.h}>Álbuns e singles</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16 }}>
              {pag.albuns.map((a) => (
                <TouchableOpacity key={a.nome + (a.single ? 's' : '')} style={{ width: capaW, marginRight: 14 }} onPress={() => setAlbum(a)} activeOpacity={0.85} accessibilityLabel={`Abrir ${a.nome}`}>
                  <View style={[st.capaGrade, { width: capaW, height: capaW }]}>{a.capa ? <Photo uri={a.capa} style={StyleSheet.absoluteFill} /> : <Ionicons name="disc" size={capaW * 0.4} color={GOLD} />}</View>
                  <Text style={st.faixa} numberOfLines={1}>{a.nome}</Text>
                  <Text style={st.faixaSub} numberOfLines={1}>{[a.single ? 'Singles' : 'Álbum', a.ano].filter(Boolean).join(' · ')}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </>
        ) : musico ? (
          <Text style={[st.rodape, { marginTop: 20 }]}>Este artista ainda não publicou músicas.</Text>
        ) : null}

        {pag.fotos.length ? (
          <>
            <Text style={st.h}>Fotos</Text>
            <View style={st.grade}>
              {pag.fotos.map((f, i) => {
                const lado = (Math.min(W, 720) - 32 - 8) / 3;
                return (
                  <TouchableOpacity key={f + i} onPress={() => setFoto(f)} style={{ width: lado, height: lado, marginRight: i % 3 === 2 ? 0 : 4, marginBottom: 4 }} accessibilityLabel={`Ver a foto ${i + 1}`}>
                    <Photo uri={f} style={{ width: '100%', height: '100%', borderRadius: 8 }} />
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        ) : null}

        {pag.historia ? (
          <>
            <Text style={st.h}>História</Text>
            <TouchableOpacity activeOpacity={0.85} onPress={() => setLerTudo(!lerTudo)} style={st.historia} accessibilityLabel={lerTudo ? 'Mostrar menos da história' : 'Ler a história inteira'}>
              <Text style={st.historiaT} numberOfLines={lerTudo ? undefined : 5}>{pag.historia}</Text>
              <Text style={{ color: GOLD, fontWeight: '800', marginTop: 6 }}>{lerTudo ? 'Mostrar menos' : 'Ler mais'}</Text>
            </TouchableOpacity>
          </>
        ) : null}

        {/* Acervo livre: crédito e licença (o que a licença pede) e o link de onde a música veio. */}
        {pag.acervo ? (
          <View style={st.licenca}>
            <Text style={st.licencaT}>Música livre · grátis para ouvir · não é vendida</Text>
            <Text style={st.licencaSub}>{pag.credito}</Text>
            {pag.site ? (
              <TouchableOpacity onPress={() => Linking.openURL(pag.site)} accessibilityLabel="Abrir a página de origem do artista">
                <Text style={{ color: GOLD, fontWeight: '800', marginTop: 6 }}>Ver a fonte</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}

        <View style={{ paddingHorizontal: 16, marginTop: 18 }}>
          <HireButton artist={allArtists().find((a) => a.nome === name || a.nome === nome)} before={closeArtist} />
        </View>
      </ScrollView>

      <Modal visible={!!foto} transparent animationType="fade" onRequestClose={() => setFoto(null)}>
        <TouchableOpacity activeOpacity={1} style={st.fotoFundo} onPress={() => setFoto(null)} accessibilityLabel="Fechar a foto">
          {foto ? <Image source={{ uri: foto }} style={{ width: '100%', height: '80%' }} resizeMode="contain" /> : null}
        </TouchableOpacity>
      </Modal>
    </Modal>
  );
}

const st = StyleSheet.create({
  hero: { justifyContent: 'flex-end', backgroundColor: '#1B1B1F', overflow: 'hidden' },
  sombra: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: FUNDO },
  irMusicas: { width: undefined, flexDirection: 'row', paddingHorizontal: 12 },
  irMusicasT: { color: '#fff', fontWeight: '800', fontSize: 13, marginLeft: 6 },
  voltar: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  heroTexto: { padding: 16, paddingBottom: 12 },
  foto: { width: 64, height: 64, borderRadius: 32, borderWidth: 2, borderColor: GOLD, marginBottom: 10 },
  tipo: { color: GOLD, fontSize: 11, fontWeight: '800', letterSpacing: 2 },
  nome: { color: '#fff', fontSize: 34, fontWeight: '900', marginTop: 2 },
  meta: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginTop: 4 },
  botoes: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  tocar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: GOLD, borderRadius: 24, paddingHorizontal: 22, height: 44 },
  tocarT: { color: FUNDO, fontWeight: '900', marginLeft: 6, fontSize: 15 },
  aleat: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderRadius: 24, paddingHorizontal: 18, height: 44, marginLeft: 10, backgroundColor: CARTAO },
  aleatT: { color: GOLD, fontWeight: '800', marginLeft: 6, fontSize: 15 },
  redondo: { width: 44, height: 44, borderRadius: 22, backgroundColor: CARTAO, alignItems: 'center', justifyContent: 'center', marginLeft: 10 },
  numeros: { flexDirection: 'row', marginHorizontal: 16, marginTop: 16, paddingVertical: 12, borderRadius: 14, backgroundColor: CARTAO },
  numV: { color: '#fff', fontWeight: '900', fontSize: 17 },
  numL: { color: 'rgba(255,255,255,0.55)', fontSize: 11.5, marginTop: 1 },
  h: { color: '#fff', fontWeight: '900', fontSize: 19, marginHorizontal: 16, marginTop: 22, marginBottom: 10 },
  destaque: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, padding: 12, borderRadius: 16, backgroundColor: CARTAO },
  destaqueCapa: { width: 120, height: 120, borderRadius: 10, overflow: 'hidden', backgroundColor: '#2A2721', alignItems: 'center', justifyContent: 'center' },
  destaqueEt: { color: GOLD, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  destaqueNome: { color: '#fff', fontSize: 18, fontWeight: '900', marginTop: 2 },
  linha: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8 },
  num: { width: 22, color: 'rgba(255,255,255,0.55)', fontWeight: '800', textAlign: 'center', marginRight: 6 },
  mini: { width: 48, height: 48, borderRadius: 8, overflow: 'hidden', backgroundColor: '#2A2721', alignItems: 'center', justifyContent: 'center' },
  faixa: { color: '#fff', fontWeight: '800', fontSize: 15, marginTop: 6 },
  faixaSub: { color: 'rgba(255,255,255,0.55)', fontSize: 12.5, marginTop: 1 },
  preco: { flexDirection: 'row', alignItems: 'center', backgroundColor: GOLD, borderRadius: 14, paddingHorizontal: 10, height: 28 },
  precoT: { color: FUNDO, fontWeight: '900', fontSize: 12, marginLeft: 3 },
  gratis: { color: 'rgba(255,255,255,0.55)', fontWeight: '700', fontSize: 12 },
  capaGrade: { borderRadius: 10, overflow: 'hidden', backgroundColor: '#2A2721', alignItems: 'center', justifyContent: 'center' },
  grade: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16 },
  historia: { marginHorizontal: 16, padding: 14, borderRadius: 14, backgroundColor: CARTAO },
  historiaT: { color: 'rgba(255,255,255,0.88)', fontSize: 14.5, lineHeight: 21 },
  fotoFundo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.95)', alignItems: 'center', justifyContent: 'center' },
  topoAlbum: { alignSelf: 'stretch', paddingHorizontal: 12, paddingBottom: 8 },
  capaAlbum: { borderRadius: 12, overflow: 'hidden', backgroundColor: '#2A2721', alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  albumNome: { color: '#fff', fontSize: 24, fontWeight: '900', textAlign: 'center', marginTop: 18, paddingHorizontal: 20 },
  albumArtista: { color: GOLD, fontSize: 18, fontWeight: '800', marginTop: 4 },
  albumMeta: { color: 'rgba(255,255,255,0.55)', fontSize: 13, marginTop: 4 },
  comprarAlbum: { flexDirection: 'row', alignItems: 'center', marginTop: 12, paddingHorizontal: 16, height: 38, borderRadius: 19, borderWidth: 1.5, borderColor: GOLD },
  licenca: { marginHorizontal: 16, marginTop: 18, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: '#2A2721' },
  licencaT: { color: '#fff', fontWeight: '800', fontSize: 13 },
  licencaSub: { color: 'rgba(255,255,255,0.6)', fontSize: 12, marginTop: 4 },
  rodape: { color: 'rgba(255,255,255,0.5)', fontSize: 12, textAlign: 'center', marginTop: 14, paddingHorizontal: 24 },
});
