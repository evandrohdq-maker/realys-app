// Área do artista › Minha galeria: o artista monta a página que os fãs veem ao tocar no nome dele.
// Nome artístico, capa larga, foto, cidade, desde quando canta, a história e até 12 fotos.
// As fotos sobem para o servidor do Realyz (passam pela moderação) e a página já fica no ar.
import React, { useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Alert, ScrollView, ActivityIndicator } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { Text, TextInput } from '../responsive';
import { colors } from '../theme';
import { uploadMedia } from '../api';
import { Photo } from './ui';
import { paginaDoArtista, salvarPaginaArtista, openArtist } from '../music';
import { completarTipo } from '../artistaTipos';

const MAX_FOTOS = 12;

export default function ArtistaPaginaEditor({ userId, nome }) {
  const [p, setP] = useState({ nomeArtistico: '', cidade: '', desde: '', historia: '', capa: null, foto: null, fotos: [], tipos: [] });
  const [tipo, setTipo] = useState(''); // o que está escrevendo no campo Tipo de artista
  const [subindo, setSubindo] = useState('');
  const [salvando, setSalvando] = useState(false);
  useEffect(() => {
    if (!userId) return;
    paginaDoArtista(userId)
      .then((a) => setP({ nomeArtistico: a.nome && a.nome !== nome ? a.nome : '', cidade: a.cidade || '', desde: a.desde || '', historia: a.historia || '', capa: a.capa, foto: a.foto && a.foto.includes('/media/') ? a.foto : null, fotos: a.fotos || [], tipos: a.tipos || [] }))
      .catch(() => {});
  }, [userId]);
  const escolher = async (campo, varias) => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return Alert.alert('Permissão necessária', 'Autorize o Realyz a ver suas fotos.');
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: !!varias, selectionLimit: varias ? MAX_FOTOS - p.fotos.length : 1, quality: 0.85, ...(varias ? {} : { allowsEditing: true, aspect: campo === 'capa' ? [16, 10] : [1, 1] }) });
      if (res.canceled || !res.assets || !res.assets.length) return;
      const urls = [];
      for (let i = 0; i < res.assets.length; i++) {
        setSubindo(res.assets.length > 1 ? `Enviando foto ${i + 1} de ${res.assets.length}…` : 'Enviando a foto…');
        urls.push(await uploadMedia(res.assets[i].uri, 'image/jpeg'));
      }
      setP((x) => (varias ? { ...x, fotos: [...x.fotos, ...urls].slice(0, MAX_FOTOS) } : { ...x, [campo]: urls[0] }));
    } catch (e) {
      Alert.alert('Foto não enviada', e.message || 'Tente de novo.');
    } finally {
      setSubindo('');
    }
  };
  const salvar = () => {
    // Se deixou escrito sem escolher, conta como tipo.
    if (tipo.trim() && p.tipos.length < 3) p.tipos = [...p.tipos, tipo.trim().slice(0, 30)];
    if (p.desde && !/^(19|20)\d\d$/.test(p.desde)) return Alert.alert('Ano', 'Escreva o ano com 4 números, por exemplo 2015.');
    setSalvando(true);
    salvarPaginaArtista(p)
      .then(() =>
        Alert.alert('Galeria salva ✅', 'Os fãs já veem a sua página ao tocar no seu nome.', [
          { text: 'Ok', style: 'cancel' },
          { text: 'Ver como fã', onPress: () => openArtist(nome, userId) },
        ])
      )
      .catch((e) => Alert.alert('Não salvou', e.message))
      .finally(() => setSalvando(false));
  };
  const set = (k) => (v) => setP((x) => ({ ...x, [k]: v }));
  const sugestoes = completarTipo(tipo, p.tipos);
  const addTipo = (nome) => {
    const n = String(nome || '').trim().slice(0, 30);
    if (!n) return;
    if (p.tipos.length >= 3) return Alert.alert('Até 3 tipos', 'Tire um para colocar outro.');
    if (!p.tipos.some((t) => t.toLowerCase() === n.toLowerCase())) setP((x) => ({ ...x, tipos: [...x.tipos, n] }));
    setTipo('');
  };
  return (
    <View>
      <Text style={st.h}>Minha galeria de artista</Text>
      <Text style={st.nota}>É a página que abre quando alguém toca no seu nome: capa, história, fotos e os seus álbuns.</Text>
      <TouchableOpacity style={st.capa} onPress={() => escolher('capa')} accessibilityLabel="Escolher a capa da galeria">
        {p.capa ? <Photo uri={p.capa} style={StyleSheet.absoluteFill} /> : null}
        <View style={st.capaTag}>
          <Ionicons name="image-outline" size={16} color="#fff" />
          <Text style={{ color: '#fff', fontWeight: '800', marginLeft: 6 }}>{p.capa ? 'Trocar a capa' : 'Escolher a capa (foto larga)'}</Text>
        </View>
      </TouchableOpacity>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
        <TouchableOpacity style={st.foto} onPress={() => escolher('foto')} accessibilityLabel="Escolher a sua foto">
          {p.foto ? <Photo uri={p.foto} style={StyleSheet.absoluteFill} /> : <Ionicons name="person-outline" size={26} color={colors.muted} />}
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 10 }}>
          <TextInput value={p.nomeArtistico} onChangeText={set('nomeArtistico')} placeholder={`Nome artístico (se não for ${nome})`} placeholderTextColor={colors.muted} maxLength={60} style={st.campo} />
        </View>
      </View>
      {/* Tipo de artista: escreve e o Realyz completa (cantor, comediante, ator, mágico…). Até 3. */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginTop: 8 }}>
        {p.tipos.map((t) => (
          <TouchableOpacity key={t} style={st.tipo} onPress={() => setP((x) => ({ ...x, tipos: x.tipos.filter((y) => y !== t) }))} accessibilityLabel={`Tirar o tipo ${t}`}>
            <Text style={st.tipoT}>{t}</Text>
            <Ionicons name="close" size={13} color={colors.primaryDark} />
          </TouchableOpacity>
        ))}
      </View>
      {p.tipos.length < 3 ? (
        <TextInput
          value={tipo}
          onChangeText={setTipo}
          onSubmitEditing={() => addTipo(sugestoes[0] ? sugestoes[0].nome : tipo)}
          returnKeyType="done"
          placeholder={p.tipos.length ? 'Mais um tipo (opcional)' : 'Tipo de artista (ex.: cantor, comediante, ator)'}
          placeholderTextColor={colors.muted}
          maxLength={30}
          style={st.campo}
          accessibilityLabel="Tipo de artista"
        />
      ) : null}
      {tipo.trim().length >= 2 ? (
        <View style={st.completar}>
          {sugestoes.map((x) => (
            <TouchableOpacity key={x.nome} style={st.completarL} onPress={() => addTipo(x.nome)} accessibilityLabel={`Escolher ${x.nome}`}>
              <Ionicons name="sparkles-outline" size={14} color={colors.primary} />
              <Text style={{ color: colors.text, fontWeight: '700', marginLeft: 8 }}>{x.nome}</Text>
            </TouchableOpacity>
          ))}
          {!sugestoes.some((x) => x.nome.toLowerCase() === tipo.trim().toLowerCase()) ? (
            <TouchableOpacity style={st.completarL} onPress={() => addTipo(tipo)} accessibilityLabel={`Usar ${tipo.trim()}`}>
              <Ionicons name="add" size={14} color={colors.muted} />
              <Text style={{ color: colors.muted, marginLeft: 8 }}>Usar "{tipo.trim()}"</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}
      <View style={{ flexDirection: 'row' }}>
        <TextInput value={p.cidade} onChangeText={set('cidade')} placeholder="Cidade" placeholderTextColor={colors.muted} maxLength={60} style={[st.campo, { flex: 1 }]} />
        <TextInput value={p.desde} onChangeText={(t) => set('desde')(t.replace(/\D/g, '').slice(0, 4))} placeholder="Canta desde (ano)" placeholderTextColor={colors.muted} keyboardType="number-pad" style={[st.campo, { width: 150, marginLeft: 8 }]} />
      </View>
      <TextInput value={p.historia} onChangeText={set('historia')} placeholder="Sua história: como começou, conquistas, shows marcantes, o que você canta…" placeholderTextColor={colors.muted} multiline maxLength={3000} style={[st.campo, { minHeight: 120, textAlignVertical: 'top' }]} />
      <Text style={[st.nota, { marginTop: 10 }]}>Fotos da galeria ({p.fotos.length}/{MAX_FOTOS})</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {p.fotos.map((f, i) => (
          <View key={f + i} style={{ marginRight: 8 }}>
            <Photo uri={f} style={st.mini} />
            <TouchableOpacity style={st.x} onPress={() => setP((x) => ({ ...x, fotos: x.fotos.filter((_, j) => j !== i) }))} accessibilityLabel={`Tirar a foto ${i + 1}`}>
              <Ionicons name="close" size={13} color="#fff" />
            </TouchableOpacity>
          </View>
        ))}
        {p.fotos.length < MAX_FOTOS ? (
          <TouchableOpacity style={[st.mini, st.mais]} onPress={() => escolher('fotos', true)} accessibilityLabel="Adicionar fotos à galeria">
            <Ionicons name="add" size={26} color={colors.primary} />
          </TouchableOpacity>
        ) : null}
      </ScrollView>
      {subindo ? <Text style={[st.nota, { marginTop: 6 }]}>{subindo}</Text> : null}
      <TouchableOpacity style={[st.salvar, (salvando || subindo) && { opacity: 0.6 }]} onPress={salvar} disabled={!!(salvando || subindo)} accessibilityLabel="Salvar a galeria">
        {salvando ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontWeight: '800' }}>Salvar a galeria</Text>}
      </TouchableOpacity>
      <TouchableOpacity style={{ alignSelf: 'center', marginTop: 10 }} onPress={() => openArtist(nome, userId)} accessibilityLabel="Ver a minha galeria como os fãs veem">
        <Text style={{ color: colors.primaryDark, fontWeight: '800' }}>Ver como os fãs veem</Text>
      </TouchableOpacity>
    </View>
  );
}

const st = StyleSheet.create({
  h: { color: colors.text, fontWeight: '800', fontSize: 15, marginTop: 18, marginBottom: 4 },
  nota: { color: colors.muted, fontSize: 12.5, marginBottom: 6 },
  capa: { height: 150, borderRadius: 14, overflow: 'hidden', backgroundColor: '#2A2721', justifyContent: 'flex-end', marginTop: 6 },
  capaTag: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', margin: 10, paddingHorizontal: 12, height: 32, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.55)' },
  foto: { width: 64, height: 64, borderRadius: 32, overflow: 'hidden', backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center' },
  campo: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, color: colors.text, marginTop: 8 },
  mini: { width: 76, height: 76, borderRadius: 10 },
  mais: { alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.borderStrong },
  x: { position: 'absolute', right: 4, top: 4, width: 20, height: 20, borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  tipo: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, height: 30, borderRadius: 15, backgroundColor: colors.primaryLight, marginRight: 6, marginBottom: 4 },
  tipoT: { color: colors.primaryDark, fontWeight: '800', marginRight: 4 },
  completar: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 12, marginTop: 4 },
  completarL: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10 },
  salvar: { minHeight: 46, borderRadius: 12, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center', marginTop: 14 },
});
