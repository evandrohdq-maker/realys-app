// Criar Reel do jeito prático: ao tocar no +, já aparecem as três formas de começar.
//   Gravar agora (câmera, até 60 s) · Vídeo da galeria · Fotos (até 10, viram vídeo com música).
// Escolheu, já vê a prévia tocando com som; dá para trocar a qualquer hora.
// Fotos: o servidor monta o vídeo em pé (cada foto de 2 a 5 s, passagem suave e a música
// escolhida da galeria do Realyz). Sem música, vai um som ambiente baixinho: Reel nunca fica mudo.
import React, { useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, Alert, Platform, ActivityIndicator, Image } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../responsive';
import { colors } from '../theme';
import { api, serverOn, uploadMedia, API_URL } from '../api';
import { MusicPicker, MusicSticker } from './StoryMusic';

let EV = null;
try {
  EV = require('expo-video');
} catch (e) {}

const MAX_SEG = 60;
const MAX_FOTOS = 10;
const caminho = (u) => (u && u.startsWith(API_URL) ? u.slice(API_URL.length) : u);

function Previa({ uri, poster }) {
  const [mudo, setMudo] = useState(false);
  const [parado, setParado] = useState(false);
  const player = EV
    ? EV.useVideoPlayer({ uri }, (p) => {
        p.loop = true;
        p.muted = false;
        p.play();
      })
    : null;
  useEffect(() => {
    if (player) player.muted = mudo;
  }, [mudo]);
  if (!player) return poster ? <Image source={{ uri: poster }} style={st.previa} /> : <View style={st.previa} />;
  const tocar = () => {
    if (parado) player.play();
    else player.pause();
    setParado(!parado);
  };
  return (
    <TouchableOpacity activeOpacity={1} onPress={tocar} style={st.previa} accessibilityLabel={parado ? 'Tocar a prévia' : 'Pausar a prévia'}>
      <EV.VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />
      {parado ? (
        <View style={st.playMeio} pointerEvents="none">
          <Ionicons name="play" size={44} color="#fff" />
        </View>
      ) : null}
      <TouchableOpacity onPress={() => setMudo(!mudo)} style={st.somBtn} accessibilityLabel={mudo ? 'Ligar o som' : 'Tirar o som'}>
        <Ionicons name={mudo ? 'volume-mute' : 'volume-high'} size={18} color="#fff" />
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

// video: { uri, secs, poster? } · onVideo(video | null)
export default function ReelMidia({ video, onVideo }) {
  const [fotos, setFotos] = useState(null); // [{ uri }] quando está montando com fotos
  const [seg, setSeg] = useState(3);
  const [musica, setMusica] = useState(null);
  const [musicas, setMusicas] = useState(false);
  const [montando, setMontando] = useState('');

  const doVideo = (a) => {
    if (!a) return;
    const secs = a.duration ? Math.round(a.duration / 1000) : 0;
    if (secs > MAX_SEG + 1) return Alert.alert('Vídeo longo demais', 'O Reel tem até 60 segundos. Escolha ou grave um vídeo mais curto.');
    setFotos(null);
    onVideo({ uri: a.uri, secs });
  };
  const gravar = async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return Alert.alert('Permissão necessária', 'Autorize a câmera para gravar o Reel.');
      const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['videos'], videoMaxDuration: MAX_SEG, quality: 0.8 });
      if (!res.canceled) doVideo(res.assets && res.assets[0]);
    } catch (e) {
      Alert.alert('Não deu para abrir a câmera', 'Tente de novo em instantes.');
    }
  };
  const galeria = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return Alert.alert('Permissão necessária', 'Autorize o Realyz a ver seus vídeos para publicar um Reel.');
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'], videoMaxDuration: MAX_SEG, quality: 0.8 });
      if (!res.canceled) doVideo(res.assets && res.assets[0]);
    } catch (e) {
      Alert.alert('Não deu para abrir a galeria', 'Tente de novo em instantes.');
    }
  };
  const pegarFotos = async () => {
    if (!serverOn()) return Alert.alert('Sem conexão', 'Para montar o Reel com fotos, entre na sua conta com internet.');
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return Alert.alert('Permissão necessária', 'Autorize o Realyz a ver suas fotos.');
      const ja = fotos || [];
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: MAX_FOTOS - ja.length, quality: 0.85 });
      if (res.canceled || !res.assets || !res.assets.length) return;
      setFotos([...ja, ...res.assets.map((a) => ({ uri: a.uri }))].slice(0, MAX_FOTOS));
      onVideo(null);
    } catch (e) {
      Alert.alert('Não deu para abrir a galeria', 'Tente de novo em instantes.');
    }
  };
  const tirarFoto = (i) => setFotos((l) => (l.length > 1 ? l.filter((_, j) => j !== i) : null));
  const montar = async () => {
    if (!fotos || !fotos.length || montando) return;
    try {
      const urls = [];
      for (let i = 0; i < fotos.length; i++) {
        setMontando(`Enviando foto ${i + 1} de ${fotos.length}…`);
        urls.push(caminho(await uploadMedia(fotos[i].uri, 'image/jpeg')));
      }
      setMontando('Montando o Reel…');
      const r = await api('POST', '/reels/fotos', { fotos: urls, segundos: seg, ...(musica ? { musica: { url: caminho(musica.url), start: musica.start || 0 } } : {}) });
      onVideo({ uri: API_URL + r.video, secs: r.duracao, poster: r.poster ? API_URL + r.poster : null, deFotos: true });
    } catch (e) {
      Alert.alert('Não deu para montar o Reel', e.message || 'Tente de novo.');
    } finally {
      setMontando('');
    }
  };

  // ---- Prévia do vídeo pronto ----
  if (video) {
    return (
      <View style={{ alignItems: 'center' }}>
        <Previa key={video.uri} uri={video.uri} poster={video.poster} />
        <View style={st.linhaBtns}>
          <TouchableOpacity style={st.trocar} onPress={() => (setFotos(null), onVideo(null))} accessibilityLabel="Trocar o vídeo">
            <Ionicons name="swap-horizontal" size={16} color={colors.text} />
            <Text style={st.trocarT}>Trocar</Text>
          </TouchableOpacity>
          {video.deFotos && fotos ? (
            <TouchableOpacity style={st.trocar} onPress={() => onVideo(null)} accessibilityLabel="Mudar as fotos ou a música">
              <Ionicons name="images-outline" size={16} color={colors.text} />
              <Text style={st.trocarT}>Mudar fotos/música</Text>
            </TouchableOpacity>
          ) : null}
        </View>
        {video.secs ? <Text style={st.sub}>{video.secs} s · toque no vídeo para pausar</Text> : null}
      </View>
    );
  }

  // ---- Montando com fotos ----
  if (fotos) {
    return (
      <View>
        <Text style={st.sec}>Suas fotos ({fotos.length}/{MAX_FOTOS})</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {fotos.map((f, i) => (
            <View key={f.uri + i} style={st.thumbBox}>
              <Image source={{ uri: f.uri }} style={st.thumb} />
              <Text style={st.thumbN}>{i + 1}</Text>
              <TouchableOpacity onPress={() => tirarFoto(i)} style={st.thumbX} accessibilityLabel={`Tirar a foto ${i + 1}`}>
                <Ionicons name="close" size={14} color="#fff" />
              </TouchableOpacity>
            </View>
          ))}
          {fotos.length < MAX_FOTOS ? (
            <TouchableOpacity onPress={pegarFotos} style={[st.thumb, st.thumbMais]} accessibilityLabel="Adicionar mais fotos">
              <Ionicons name="add" size={28} color={colors.primary} />
            </TouchableOpacity>
          ) : null}
        </ScrollView>
        <Text style={st.sec}>Tempo de cada foto</Text>
        <View style={{ flexDirection: 'row' }}>
          {[2, 3, 5].map((s) => (
            <TouchableOpacity key={s} onPress={() => setSeg(s)} style={[st.chip, seg === s && st.chipOn]} accessibilityLabel={`${s} segundos por foto`}>
              <Text style={[st.chipT, seg === s && { color: colors.primaryDark }]}>{s} s</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={st.sec}>Música</Text>
        {musica ? (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <MusicSticker music={musica} onPress={() => setMusicas(true)} />
            <TouchableOpacity onPress={() => setMusica(null)} style={{ marginLeft: 10 }} accessibilityLabel="Tirar a música">
              <Ionicons name="close-circle" size={22} color={colors.muted} />
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity onPress={() => setMusicas(true)} style={[st.chip, { alignSelf: 'flex-start' }]} accessibilityLabel="Escolher música">
            <Ionicons name="musical-notes-outline" size={15} color={colors.text} />
            <Text style={[st.chipT, { marginLeft: 6 }]}>Escolher música</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity onPress={montar} disabled={!!montando} style={[st.montar, montando && { opacity: 0.7 }]} accessibilityLabel="Montar o Reel com as fotos">
          {montando ? <ActivityIndicator color={colors.onPrimary} /> : <Ionicons name="film-outline" size={18} color={colors.onPrimary} />}
          <Text style={st.montarT}>{montando || `Montar o Reel (${Math.max(1, Math.round(fotos.length * seg - (fotos.length - 1) * 0.5))} s)`}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setFotos(null)} style={{ alignSelf: 'center', marginTop: 10 }} accessibilityLabel="Voltar e escolher vídeo">
          <Text style={{ color: colors.muted, fontWeight: '700' }}>Prefiro usar um vídeo</Text>
        </TouchableOpacity>
        <MusicPicker visible={musicas} current={musica} videoSecs={Math.round(fotos.length * seg)} onPick={(m) => (setMusica(m), setMusicas(false))} onRemove={() => (setMusica(null), setMusicas(false))} onClose={() => setMusicas(false)} />
      </View>
    );
  }

  // ---- Começo: as três formas ----
  const opcoes = [
    ...(Platform.OS === 'web' ? [] : [['gravar', 'Gravar agora', 'Câmera, até 60 s', 'videocam', gravar]]),
    ['galeria', 'Vídeo da galeria', 'Em pé, até 60 s', 'film', galeria],
    ['fotos', 'Fotos', 'Até 10, com música', 'images', pegarFotos],
  ];
  return (
    <View style={st.opcoes}>
      {opcoes.map(([k, t, s, ic, fn]) => (
        <TouchableOpacity key={k} onPress={fn} style={st.opcao} activeOpacity={0.85} accessibilityLabel={t}>
          <View style={st.opcaoIc}>
            <Ionicons name={ic} size={26} color={colors.primaryDark} />
          </View>
          <Text style={st.opcaoT} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{t}</Text>
          <Text style={st.opcaoS} numberOfLines={2}>{s}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const st = StyleSheet.create({
  opcoes: { flexDirection: 'row', justifyContent: 'space-between' },
  opcao: { flex: 1, marginHorizontal: 4, backgroundColor: colors.card, borderRadius: 18, borderWidth: 1.5, borderColor: colors.border, paddingVertical: 18, paddingHorizontal: 8, alignItems: 'center' },
  opcaoIc: { width: 54, height: 54, borderRadius: 27, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  opcaoT: { color: colors.text, fontWeight: '800', fontSize: 14, textAlign: 'center' },
  opcaoS: { color: colors.muted, fontSize: 11.5, marginTop: 3, textAlign: 'center' },
  previa: { width: 220, height: 391, borderRadius: 18, overflow: 'hidden', backgroundColor: '#000' },
  playMeio: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.25)' },
  somBtn: { position: 'absolute', right: 10, bottom: 10, width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
  linhaBtns: { flexDirection: 'row', marginTop: 10 },
  trocar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, height: 36, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, marginHorizontal: 4 },
  trocarT: { color: colors.text, fontWeight: '700', marginLeft: 6 },
  sub: { color: colors.muted, fontSize: 12, marginTop: 6 },
  sec: { color: colors.text, fontWeight: '800', fontSize: 14, marginTop: 14, marginBottom: 8 },
  thumbBox: { marginRight: 8 },
  thumb: { width: 72, height: 128, borderRadius: 10, backgroundColor: colors.card },
  thumbMais: { alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.borderStrong },
  thumbN: { position: 'absolute', left: 6, top: 4, color: '#fff', fontWeight: '800', textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 3 },
  thumbX: { position: 'absolute', right: 4, top: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, height: 36, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, marginRight: 8 },
  chipOn: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  chipT: { color: colors.text, fontWeight: '700' },
  montar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, borderRadius: 22, height: 46, marginTop: 18 },
  montarT: { color: colors.onPrimary, fontWeight: '800', marginLeft: 8 },
});
