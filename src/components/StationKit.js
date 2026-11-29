// Peças do Stream (rádios e TVs):
//  - CatChips: categorias de transmissão em fileira (Todas, Sertaneja, Gospel… / Notícias, Esportes…).
//  - StationFormExtras: no cadastro da rádio/TV, escolher a categoria e enviar a logo e a capa.
//  - FeaturedStation: destaque da rádio principal no topo do Stream.
import React from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, Image, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Text } from '../responsive';
import { Ionicons } from '@expo/vector-icons';
import { catsOf, stationCat, guessCat, openStation } from '../streamCats';
import { StationLogo, logoSource } from './RadioKit';
import { api, serverOn } from '../api';
import { usePublicarComo } from '../serverPaginas';

// Plano da rádio/TV (o servidor confere e cobra): 1º mês grátis, depois mensal ou anual.
export const PLANO_ESTACAO = { gratisDias: 30, mensal: 99.9, anual: 899.1 };
const reais = (v) => 'R$ ' + v.toFixed(2).replace('.', ',');
const dataBR = (ms) => (ms ? new Date(ms).toLocaleDateString('pt-BR') : '');

const C = { text: '#1B1B1F', muted: '#7A7468', gold: '#B8860B', line: '#EFE6CC', soft: '#FAF7EF' };

export function CatChips({ kind, value, onChange, counts = {} }) {
  const cats = catsOf(kind);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginBottom: 12 }} contentContainerStyle={{ paddingRight: 8 }}>
      {[{ key: 'todas', label: 'Todas', icon: 'apps-outline' }, ...cats].map((c) => {
        const on = value === c.key;
        return (
          <TouchableOpacity key={c.key} onPress={() => onChange(c.key)} style={[st.chip, on && { borderColor: c.tint || C.gold, backgroundColor: (c.tint || C.gold) + '18' }]} accessibilityLabel={`Categoria ${c.label}`}>
            <Ionicons name={c.icon} size={14} color={on ? c.tint || C.gold : C.muted} />
            <Text numberOfLines={1} style={[st.chipText, on && { color: C.text }]}>{c.label}</Text>
            {c.key !== 'todas' && counts[c.key] ? <Text style={st.count}>{counts[c.key]}</Text> : null}
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

async function pick(aspect) {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    Alert.alert('Fotos', 'Libere o acesso às fotos para enviar a imagem.');
    return null;
  }
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect, quality: 0.8 });
  return r.canceled || !r.assets || !r.assets[0] ? null : r.assets[0].uri;
}

// form = { cat, logo, cover, genre, name }. Com o servidor, as imagens sobem junto ao salvar (uploadMedia).
// Página e plano: a rádio/TV fica numa página do dono (ex.: "Sky Radios"), não no perfil pessoal.
function StationPaginaPlano({ kind, form, setForm }) {
  const { paginas } = usePublicarComo(true);
  const [pagando, setPagando] = React.useState(false);
  const oQue = kind === 'tv' ? 'TV' : 'rádio';
  const paginaId = form.paginaId || (form.pagina && form.pagina.id) || null;
  React.useEffect(() => {
    // Sem página escolhida: já marca a primeira (ou a que tem o mesmo nome da rádio).
    if (!paginaId && paginas.length) {
      const igual = paginas.find((p) => String(p.name || p.nome || '').toLowerCase() === String(form.name || '').trim().toLowerCase());
      setForm((f) => ({ ...f, paginaId: (igual || paginas[0]).id }));
    }
  }, [paginas.length]);
  const plano = form.plano || (form.planoInfo && form.planoInfo.plano) || 'mensal';
  const info = form.planoInfo;
  const pagar = () => {
    setPagando(true);
    api('POST', `/estacoes/${form.id}/pagar`)
      .then((e) => (setForm((f) => ({ ...f, planoInfo: e.plano })), Alert.alert('Pago ✅', `Sua ${oQue} voltou ao ar.`)))
      .catch((e) => Alert.alert('Não foi possível pagar', e.message))
      .finally(() => setPagando(false));
  };
  return (
    <View>
      <Text style={st.label}>Página da {oQue}</Text>
      {paginas.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 2 }}>
          {paginas.map((p) => {
            const on = p.id === paginaId;
            return (
              <TouchableOpacity key={p.id} onPress={() => setForm({ ...form, paginaId: p.id })} style={[st.chip, on && { borderColor: C.gold, backgroundColor: C.gold + '18' }]}>
                <Ionicons name="albums-outline" size={13} color={on ? C.text : C.muted} />
                <Text numberOfLines={1} style={[st.chipText, on && { color: C.text }]}>{p.name || p.nome}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      ) : (
        <Text style={st.hint}>Primeiro crie a página da sua {oQue} (Perfil › Páginas, ex.: "Rádio Sua Cidade"). A {oQue} fica na página, não no seu perfil pessoal.</Text>
      )}

      <Text style={st.label}>Plano</Text>
      <View style={{ flexDirection: 'row' }}>
        {[['mensal', `Mensal ${reais(PLANO_ESTACAO.mensal)}`], ['anual', `Anual ${reais(PLANO_ESTACAO.anual)}`]].map(([k, label]) => {
          const on = plano === k;
          return (
            <TouchableOpacity key={k} onPress={() => setForm({ ...form, plano: k })} style={[st.chip, on && { borderColor: C.gold, backgroundColor: C.gold + '18' }]}>
              <Text numberOfLines={1} style={[st.chipText, on && { color: C.text }]}>{label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      {info && info.status === 'atrasado' ? (
        <View style={{ marginTop: 6 }}>
          <Text style={[st.hint, { color: '#B42318' }]}>Sua {oQue} está fora do ar: o plano venceu e não havia saldo na carteira.</Text>
          <TouchableOpacity style={[st.chip, { alignSelf: 'flex-start', borderColor: C.gold }]} onPress={pagar} disabled={pagando}>
            <Text numberOfLines={1} style={[st.chipText, { color: C.text }]}>{pagando ? 'Pagando…' : `Pagar agora (${reais(info.valor)})`}</Text>
          </TouchableOpacity>
        </View>
      ) : info ? (
        <Text style={st.hint}>{info.emTeste ? `Grátis até ${dataBR(info.gratisAte)}.` : `Pago até ${dataBR(info.pagoAte)}.`} Depois, o plano é cobrado da sua carteira; sem saldo, a {oQue} sai do ar até pagar.</Text>
      ) : (
        <Text style={st.hint}>O 1º mês é grátis. Depois, o plano é cobrado da sua carteira; sem saldo, a {oQue} sai do ar até pagar. O anual sai por 75% de 12 meses.</Text>
      )}
    </View>
  );
}

export function StationFormExtras({ kind, form, setForm }) {
  const auto = guessCat(kind, `${form.genre} ${form.name}`);
  const current = form.cat || auto;
  const cover = logoSource(form.cover);
  return (
    <View>
      {serverOn() ? <StationPaginaPlano kind={kind} form={form} setForm={setForm} /> : null}
      <Text style={st.label}>Categoria</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {catsOf(kind).map((c) => {
          const on = current === c.key;
          return (
            <TouchableOpacity key={c.key} onPress={() => setForm({ ...form, cat: c.key })} style={[st.chip, { marginBottom: 6 }, on && { borderColor: c.tint, backgroundColor: c.tint + '18' }]}>
              <Text style={{ fontSize: 13 }}>{c.emoji}</Text>
              <Text numberOfLines={1} style={[st.chipText, on && { color: C.text }]}>{c.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      {!form.cat ? <Text style={st.hint}>Escolhida pelo estilo que você escreveu. Toque para trocar.</Text> : null}

      <Text style={st.label}>Logo e capa</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <TouchableOpacity onPress={async () => { const u = await pick([1, 1]); if (u) setForm({ ...form, logo: u }); }} accessibilityLabel="Enviar a logo">
          <StationLogo s={form} kind={kind} size={72} radius={18} />
          <View style={st.editBadge}><Ionicons name="camera" size={12} color="#fff" /></View>
        </TouchableOpacity>
        <TouchableOpacity style={[st.coverBox, { backgroundColor: stationCat(kind, form).tint + '22' }]} onPress={async () => { const u = await pick([16, 9]); if (u) setForm({ ...form, cover: u }); }} accessibilityLabel="Enviar a capa">
          {cover ? <Image source={cover} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
          <Ionicons name="image-outline" size={20} color={cover ? '#fff' : C.muted} />
          <Text numberOfLines={1} style={{ color: cover ? '#fff' : C.muted, fontSize: 12, fontWeight: '700', marginTop: 2 }}>{cover ? 'Trocar capa' : 'Capa do perfil'}</Text>
        </TouchableOpacity>
      </View>
      <Text style={st.hint}>A logo aparece no player, na janelinha por cima dos outros apps, na notificação e no perfil.</Text>
    </View>
  );
}

export function FeaturedStation({ s, kind = 'radio', onPlay, on, tag }) {
  if (!s) return null;
  const cat = stationCat(kind, s);
  const cover = logoSource(s.cover);
  return (
    <TouchableOpacity activeOpacity={0.9} onPress={() => openStation(kind, s.id)} style={st.hero} accessibilityLabel={`Abrir o perfil de ${s.name}`}>
      {cover ? <Image source={cover} style={[StyleSheet.absoluteFill, { opacity: 0.22 }]} resizeMode="cover" /> : null}
      <StationLogo s={s} kind={kind} size={78} radius={20} />
      <View style={{ flex: 1, marginLeft: 14 }}>
        <Text style={st.heroTag}>{tag || '★ RÁDIO PRINCIPAL'}</Text>
        <Text style={st.heroName} numberOfLines={1}>{s.name}</Text>
        <Text style={st.heroMeta} numberOfLines={1}>{cat.label} · ao vivo 24h</Text>
      </View>
      <TouchableOpacity onPress={onPlay} style={[st.heroPlay, on && { backgroundColor: '#E5484D' }]} accessibilityLabel={on ? `Parar ${s.name}` : `Ouvir ${s.name}`}>
        <Ionicons name={on ? 'stop' : 'play'} size={24} color="#fff" style={on ? null : { marginLeft: 3 }} />
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

const st = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: C.line, borderRadius: 18, paddingHorizontal: 11, paddingVertical: 7, marginRight: 7, backgroundColor: '#fff' },
  chipText: { color: C.muted, fontWeight: '700', fontSize: 12.5, marginLeft: 5 },
  count: { color: C.gold, fontWeight: '800', fontSize: 11, marginLeft: 5 },
  label: { color: C.muted, fontSize: 12, fontWeight: '700', marginTop: 12, marginBottom: 6 },
  hint: { color: C.muted, fontSize: 11, marginTop: 4 },
  editBadge: { position: 'absolute', right: -4, bottom: -4, width: 22, height: 22, borderRadius: 11, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  coverBox: { flex: 1, height: 72, marginLeft: 12, borderRadius: 14, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line, borderStyle: 'dashed' },
  // Claro e dourado (sem fundo preto).
  hero: { flexDirection: 'row', alignItems: 'center', borderRadius: 20, padding: 14, marginBottom: 14, overflow: 'hidden', backgroundColor: '#FFF8E4', borderWidth: 1, borderColor: '#EAD7A4' },
  heroTag: { color: '#B8860B', fontWeight: '800', fontSize: 11, letterSpacing: 0.6 },
  heroName: { color: C.text, fontWeight: '800', fontSize: 20, marginTop: 2 },
  heroMeta: { color: C.muted, fontSize: 12.5, marginTop: 2 },
  heroPlay: { width: 54, height: 54, borderRadius: 27, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center', marginLeft: 10 },
});
