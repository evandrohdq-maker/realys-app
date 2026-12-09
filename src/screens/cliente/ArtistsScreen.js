import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Text } from '../../responsive';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../../store';
import { colors, soft, brl } from '../../theme';
import { Screen, Title, Photo, Badge, Row } from '../../components/ui';
import { artists, artMedia, ART_KINDS } from '../../extraData';
import { MediaList } from '../../components/CompanyProfile';
import { SearchBar, GlobalResults } from '../../components/Search';
import { useShows, allArtists, fromPrice, atendeText, cityName } from '../../artistShows';
import { openArtistShow } from '../../components/ArtistBooking';
import { carregarArtistas } from '../../serverShows';


// Artistas: músicas em MP3, vídeos e obras. Cada artista tem a sua página.
export default function ArtistsScreen({ explore, navigate }) {
  const { dispatch } = useStore();
  useShows();
  // Artistas com vitrine no servidor (quando o app está ligado a ele).
  useEffect(() => {
    carregarArtistas().catch(() => {});
  }, []);
  const [kind, setKind] = useState('todos');
  const [q, setQ] = useState('');
  const [searched, setSearched] = useState('');
  useEffect(() => {
    if (explore && explore.art) setKind(explore.art);
  }, [explore]);

  const term = q.trim().toLowerCase();
  const list = artists.filter(
    (a) => !term || (a.name + ' ' + a.genre + ' ' + a.city + ' ' + artMedia.filter((m) => m.ownerId === a.id).map((m) => m.title).join(' ')).toLowerCase().includes(term)
  );
  const media = artMedia
    .filter((m) => kind === 'todos' || m.kind === kind)
    .filter((m) => list.some((a) => a.id === m.ownerId))
    .sort((a, b) => b.plays - a.plays);

  return (
    <Screen>
      <Title sub="Dá o play e apoia quem faz arte de verdade">Artistas</Title>
      <SearchBar value={q} onChangeText={(t) => { setQ(t); if (!t) setSearched(''); }} onSubmit={setSearched} placeholder="Buscar artista, música, estilo ou cidade" voicePrompt="Que artista ou música você procura?" />
      {searched && !list.length ? <GlobalResults query={searched} navigate={navigate} /> : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 8, marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16 }}>
        {list.map((a) => (
          <TouchableOpacity key={a.id} style={styles.artist} onPress={() => dispatch({ type: 'OPEN_COMPANY', id: a.id })} activeOpacity={0.85}>
            <Photo uri={a.cover} style={styles.artistImg} fallback={a.logo} />
            <View style={{ padding: 8 }}>
              <Text style={styles.name} numberOfLines={1}>{a.logo} {a.name}</Text>
              <Text style={styles.sub} numberOfLines={1}>{a.genre} · {a.city.split(' - ')[0]}</Text>
              {a.verified ? <View style={{ marginTop: 4 }}><Badge label="Verificado" /></View> : null}
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Row style={{ marginBottom: 12, flexWrap: 'wrap' }}>
        {ART_KINDS.map((k) => {
          const on = k.key === kind;
          return (
            <TouchableOpacity key={k.key} onPress={() => setKind(k.key)} style={[styles.chip, on && styles.chipOn]}>
              <Ionicons name={k.icon} size={14} color={on ? colors.onPrimary : colors.primary} />
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.chipText, on && { color: colors.onPrimary }]}>{k.label}</Text>
            </TouchableOpacity>
          );
        })}
      </Row>

      {/* Contratar para evento: artistas com vitrine de shows (cachê, onde atende e agenda). */}
      <Text style={styles.h2}>🎤 Contrate para o seu evento</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14, marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16 }}>
        {allArtists()
          .filter((a) => a.ativo && (!term || (a.nome + ' ' + a.genero + ' ' + a.cidade).toLowerCase().includes(term)))
          .map((a) => (
            <TouchableOpacity key={a.id} style={styles.hire} onPress={() => openArtistShow(a.id)} activeOpacity={0.85} accessibilityLabel={`Contratar ${a.nome}`}>
              <Photo uri={a.foto} style={styles.artistImg} fallback={a.logo} />
              <View style={{ padding: 8 }}>
                <Text style={styles.name} numberOfLines={1}>{a.nome}</Text>
                <Text style={styles.sub} numberOfLines={1}>{a.genero} · {cityName(a.cidade)}</Text>
                <Text style={styles.sub} numberOfLines={1}>{atendeText(a).title}</Text>
                {fromPrice(a) ? <Text style={styles.price} numberOfLines={1}>a partir de {brl(fromPrice(a))}</Text> : null}
              </View>
            </TouchableOpacity>
          ))}
      </ScrollView>

      <Text style={styles.h2}>Em alta</Text>
      <MediaList items={media} showOwner />

      <View style={styles.cta}>
        <Ionicons name="cloud-upload-outline" size={20} color={colors.primary} />
        <Text style={[styles.sub, { flex: 1, marginLeft: 8, marginTop: 0 }]}>
          É artista? Monte sua vitrine de shows (cachês, agenda e onde atende) em Perfil › Shows e contratação. Faixas MP3, vídeos e obras sobem pelo Estúdio Realyz.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  artist: { width: 160, backgroundColor: '#FFFFFF', borderRadius: 16, marginRight: 10, overflow: 'hidden', ...soft },
  artistImg: { width: '100%', height: 90 },
  name: { fontWeight: '700', color: colors.text },
  sub: { color: colors.muted, fontSize: 12, marginTop: 2 },
  h2: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, minHeight: 34, borderRadius: 17, borderWidth: 1, borderColor: colors.border, backgroundColor: '#FFFFFF', marginRight: 6, marginBottom: 6 },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { marginLeft: 5, fontWeight: '700', color: colors.primaryDark, fontSize: 12 },
  hire: { width: 170, backgroundColor: '#FFFFFF', borderRadius: 16, marginRight: 10, overflow: 'hidden', ...soft },
  price: { color: colors.primaryDark, fontWeight: '800', fontSize: 12, marginTop: 3 },
  cta: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.cardAlt, borderRadius: 14, padding: 12, marginTop: 8 },
});
