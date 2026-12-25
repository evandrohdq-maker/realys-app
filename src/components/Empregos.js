// Empregos com contas reais (Negócios › Empregos, Perfil › Meu currículo e o RH da empresa).
// - Currículo em 3 passos: anexar o arquivo (PDF, Word, ODT, texto ou foto) que o Realyz lê e
//   preenche; responder as perguntas em botões (funções e nível, dias, turnos, tipo de vaga,
//   distância, salário); e "aberto a propostas". Dá para juntar fotos da própria galeria do Realyz.
// - Vagas para você com a % de compatibilidade e o porquê; convites e candidaturas com o andamento.
// - Empresa: anunciar vaga, ver os indicados (sem nome) e convidar; candidatos com nome e currículo.
import React, { useCallback, useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Modal, ScrollView, Switch, Alert, ActivityIndicator, Share, Linking, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { Text, TextInput } from '../responsive';
import { useStore } from '../store';
import { colors, soft } from '../theme';
import { api, API_URL, uploadMedia } from '../api';
import { conectado } from '../serverShop';
import { getDevicePoint } from '../geo';
import { Photo } from './ui';
import { abrirArquivoProtegido } from '../abrirArquivo';
import { FUNCOES_EMPREGO, funcaoEmprego, TIPOS, ESCOLARIDADES, DISTANCIAS, STATUS_CAND, MIMES_CURRICULO, enviarArquivo } from '../empregosApp';
import { NIVEIS, DIAS, TURNOS, ITENS } from '../extras';
import { MeiGuia } from './ProfissaoBusca';
import Brilho from './Brilho';

const full = (u) => (u && u.startsWith('/') ? API_URL + u : u);
const brl = (v) => 'R$ ' + Number(v || 0).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const UNID = { mes: 'por mês', dia: 'por dia', hora: 'por hora', turno: 'por turno' };
// Especificações da vaga (as mesmas do servidor).
const BENEFICIOS = ['Vale-transporte', 'Vale-refeição', 'Vale-alimentação', 'Refeição no local', 'Plano de saúde', 'Plano odontológico', 'Cesta básica', 'Gorjeta', 'Comissão', 'Uniforme', 'Bônus por meta', 'Seguro de vida'];
const TRANSPORTE = ['Ônibus perto', 'Transporte da empresa', 'Estacionamento', 'Precisa de moto ou carro', 'Ajuda de combustível'];
const ESCALAS = [['5x2', '5x2 · 2 folgas'], ['6x1', '6x1 · 1 folga'], ['12x36', '12x36'], ['Fins de semana', 'Fins de semana'], ['Folguista', 'Folguista'], ['Horário flexível', 'Flexível']];
const hojeISO = (mais = 0) => {
  const d = new Date(Date.now() + mais * 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const dataBR = (iso) => (iso === hojeISO() ? 'hoje' : iso === hojeISO(1) ? 'amanhã' : iso ? iso.split('-').reverse().slice(0, 2).join('/') : '');
const horaOk = (h) => /^([01]\d|2[0-3]):[0-5]\d$/.test(h || '');
const mascaraHora = (v) => {
  const d = String(v || '').replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d;
};
// Texto pronto para o grupo do WhatsApp, com o link da vaga.
export function textoDaVaga(v) {
  const valor = v.salario ? `${brl(v.salario)} ${UNID[v.salarioUnidade] || ''}` : '';
  const quando = v.urgente ? `${dataBR(v.data)}${v.horaInicio ? `, das ${v.horaInicio}${v.horaFim ? ` às ${v.horaFim}` : ''}` : ''}` : v.horaInicio ? `das ${v.horaInicio}${v.horaFim ? ` às ${v.horaFim}` : ''}` : '';
  return [
    `${v.urgente ? '⚡ EXTRA ' : '💼 VAGA '}· ${v.titulo}`,
    v.empresa ? `🏢 ${v.empresa}` : '',
    valor ? `💰 ${valor}` : '',
    quando ? `🕐 ${quando}` : '',
    v.escala ? `📅 Escala ${v.escala}` : '',
    (v.beneficios || []).length ? `✅ ${v.beneficios.join(', ')}` : '',
    '',
    `Candidate-se grátis pelo Realyz: ${v.link}`,
  ].filter((x, i) => x || i === 6).join('\n');
}
export function mandarNoWhatsApp(v) {
  const t = textoDaVaga(v);
  const url = `https://wa.me/?text=${encodeURIComponent(t)}`;
  if (Platform.OS === 'web') return Linking.openURL(url).catch(() => {});
  return Linking.openURL(`whatsapp://send?text=${encodeURIComponent(t)}`).catch(() => Share.share({ message: t }).catch(() => {}));
}
// Nota dos extras: ★ 4,8 (12).
const notaTxt = (n) => (n && n.n ? `★ ${String(n.media).replace('.', ',')} (${n.n})` : '');
// Avaliar depois do extra: 1 a 5 estrelas e um comentário curto (opcional).
function AvaliarExtra({ alvo, onClose, onFeito }) {
  const [nota, setNota] = useState(0);
  const [txt, setTxt] = useState('');
  const [busy, setBusy] = useState(false);
  if (!alvo) return null;
  const enviar = async () => {
    if (!nota) return Alert.alert('Avaliação', 'Toque nas estrelas para dar a nota.');
    setBusy(true);
    try {
      await api('POST', `/vagas/${alvo.vagaId}/avaliar`, { nota, texto: txt.trim() || undefined, ...(alvo.para ? { para: alvo.para } : {}) });
      onFeito && onFeito();
      onClose();
      Alert.alert('Obrigado!', 'Sua avaliação ajuda os bons profissionais e as boas empresas a se destacarem no Realyz.');
    } catch (e) {
      Alert.alert('Avaliação', e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(11,17,36,0.55)', justifyContent: 'center', padding: 22 }}>
        <View style={[st.card, { padding: 18 }]}>
          <Text style={st.title}>{alvo.para ? `Como foi o trabalho de ${alvo.nome}?` : `Como foi trabalhar na ${alvo.nome}?`}</Text>
          <Text style={[st.muted, { marginTop: 2 }]}>{alvo.titulo}</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'center', marginVertical: 14 }}>
            {[1, 2, 3, 4, 5].map((n) => (
              <TouchableOpacity key={n} onPress={() => setNota(n)} style={{ padding: 4 }} accessibilityLabel={`${n} estrela${n > 1 ? 's' : ''}`}>
                <Ionicons name={n <= nota ? 'star' : 'star-outline'} size={34} color="#E0A800" />
              </TouchableOpacity>
            ))}
          </View>
          <TextInput value={txt} onChangeText={setTxt} placeholder="Comentário (opcional)" placeholderTextColor={colors.muted} maxLength={300} style={st.input} />
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 12 }}>
            <TouchableOpacity onPress={onClose} style={[st.btn, st.btnLight, { marginRight: 8 }]}><Brilho radius={12} /><Text style={[st.btnTxt, { color: colors.primary, marginLeft: 0 }]}>Agora não</Text></TouchableOpacity>
            <TouchableOpacity onPress={busy ? undefined : enviar} style={st.btn}><Brilho radius={12} />{busy ? <ActivityIndicator color="#1A1200" /> : <Text style={[st.btnTxt, { marginLeft: 0 }]}>Avaliar</Text>}</TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// Detalhes da vaga em linhas curtas (benefícios, como chegar, horário, escala).
function Especificacoes({ v }) {
  const linhas = [
    v.horaInicio ? ['time-outline', `Das ${v.horaInicio}${v.horaFim ? ` às ${v.horaFim}` : ''}`] : null,
    v.escala ? ['calendar-outline', `Escala ${v.escala}`] : null,
    (v.beneficios || []).length ? ['gift-outline', v.beneficios.join(' · ')] : null,
    (v.transporte || []).length ? ['bus-outline', v.transporte.join(' · ')] : null,
    v.endereco || v.cidade ? ['location-outline', [v.endereco, v.cidade].filter(Boolean).join(' · ')] : null,
  ].filter(Boolean);
  if (!linhas.length) return null;
  return (
    <View style={{ marginTop: 6 }}>
      {linhas.map(([ic, t]) => (
        <View key={ic} style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: 3 }}>
          <Ionicons name={ic} size={14} color={colors.primaryDark} style={{ marginTop: 2, marginRight: 6 }} />
          <Text style={[st.muted, { flex: 1, color: colors.text }]}>{t}</Text>
        </View>
      ))}
    </View>
  );
}

const Chip = ({ on, label, onPress, icon }) => (
  <TouchableOpacity onPress={onPress} style={[st.chip, on && st.chipOn]} accessibilityState={{ selected: !!on }}>
    {icon ? <Ionicons name={icon} size={13} color={on ? '#1A1200' : colors.primary} style={{ marginRight: 4 }} /> : null}
    <Text numberOfLines={1} style={[st.chipTxt, on && { color: '#1A1200' }]}>{label}</Text>
  </TouchableOpacity>
);
const Head = ({ title, onClose, action, onAction, busy }) => (
  <View style={st.head}>
    <TouchableOpacity onPress={onClose} style={{ padding: 6 }} accessibilityLabel="Fechar"><Ionicons name="close" size={24} color={colors.text} /></TouchableOpacity>
    <Text style={[st.title, { flex: 1, marginLeft: 6 }]} numberOfLines={1}>{title}</Text>
    {action ? (
      <TouchableOpacity onPress={busy ? undefined : onAction} style={st.save}>{busy ? <ActivityIndicator color="#1A1200" /> : <Text style={{ color: '#1A1200', fontWeight: '800' }}>{action}</Text>}</TouchableOpacity>
    ) : null}
  </View>
);

// ---------- Galeria: escolher fotos já postadas no Realyz (com busca) ----------
function GaleriaPicker({ escolhidas, onClose, onPronto }) {
  const { state } = useStore();
  const insets = useSafeAreaInsets();
  const [fotos, setFotos] = useState(null);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(escolhidas || []);
  const [subindo, setSubindo] = useState(false);
  useEffect(() => {
    const id = state.user && state.user.serverId;
    api('GET', `/users/${id}`)
      .then((u) => setFotos((u.posts || []).filter((p) => p.media && !/\.(mp4|mov|webm|m3u8)(\?|$)/i.test(p.media)).map((p) => ({ url: p.media, text: p.text || '', at: p.createdAt }))))
      .catch(() => setFotos([]));
  }, []);
  const tog = (u) => setSel((x) => (x.includes(u) ? x.filter((y) => y !== u) : x.length >= 8 ? x : [...x, u]));
  const doCelular = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (r.canceled || !r.assets || !r.assets[0]) return;
    setSubindo(true);
    try {
      const url = (await uploadMedia(r.assets[0].uri, r.assets[0].mimeType || 'image/jpeg')).replace(API_URL, '');
      setFotos((f) => [{ url, text: 'Enviada agora', at: Date.now() }, ...(f || [])]);
      tog(url);
    } catch (e) {
      Alert.alert('Foto não enviada', e.message);
    } finally {
      setSubindo(false);
    }
  };
  const lista = (fotos || []).filter((f) => !q.trim() || f.text.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
        <Head title={`Fotos para a empresa (${sel.length}/8)`} onClose={onClose} action="Pronto" onAction={() => onPronto(sel)} />
        <View style={{ padding: 12 }}>
          <View style={st.search}>
            <Ionicons name="search" size={17} color={colors.muted} />
            <TextInput value={q} onChangeText={setQ} placeholder="Buscar nas suas fotos (pelo texto do post)" placeholderTextColor={colors.muted} style={{ flex: 1, padding: 9, color: colors.text }} />
          </View>
          <TouchableOpacity onPress={doCelular} style={[st.chip, { alignSelf: 'flex-start' }]}>
            {subindo ? <ActivityIndicator color={colors.primary} /> : <Text style={st.chipTxt}>+ Foto do celular</Text>}
          </TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 8, paddingBottom: 30 + insets.bottom }}>
          {fotos == null ? <ActivityIndicator color={colors.primary} style={{ margin: 20 }} /> : null}
          {fotos && !lista.length ? <Text style={[st.muted, { margin: 12 }]}>{q ? 'Nenhuma foto com esse texto.' : 'Você ainda não postou fotos no Realyz. Mande uma do celular.'}</Text> : null}
          {lista.map((f) => {
            const on = sel.includes(f.url);
            return (
              <TouchableOpacity key={f.url} onPress={() => tog(f.url)} style={{ width: '33.33%', padding: 4 }}>
                <Photo uri={full(f.url)} style={{ width: '100%', aspectRatio: 1, borderRadius: 10 }} />
                {on ? <View style={st.check}><Ionicons name="checkmark" size={16} color="#1A1200" /></View> : null}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    </Modal>
  );
}

// ---------- Currículo ----------
const CV_VAZIO = { titulo: '', funcoes: [], dias: ['seg', 'ter', 'qua', 'qui', 'sex'], turnos: ['manha', 'tarde'], tipos: ['clt'], salarioMin: '', distanciaMax: 10, escolaridade: '', experiencia: '', cursos: [], itens: [], fotos: [], aberto: true };

export function CurriculoEditor({ onClose, onSalvo }) {
  const insets = useSafeAreaInsets();
  const { state } = useStore();
  const [cv, setCv] = useState(null);
  const [arquivo, setArquivo] = useState(null);
  const [lendo, setLendo] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [galeria, setGaleria] = useState(false);
  const [aviso, setAviso] = useState('');
  useEffect(() => {
    api('GET', '/curriculo')
      .then((r) => {
        const c = r.curriculo;
        // Sem currículo ainda: começa pela profissão do perfil, se tiver.
        setCv(c ? { ...CV_VAZIO, ...c, salarioMin: c.salarioMin || '' } : { ...CV_VAZIO, titulo: (state.myProfile && state.myProfile.profession) || '' });
        setArquivo(c && c.arquivo);
      })
      .catch(() => setCv({ ...CV_VAZIO }));
  }, []);
  if (!cv) return (
    <Modal visible onRequestClose={onClose}><View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={colors.primary} /></View></Modal>
  );
  const set = (k, v) => setCv((x) => ({ ...x, [k]: v }));
  const tog = (k, v) => setCv((x) => ({ ...x, [k]: (x[k] || []).includes(v) ? x[k].filter((y) => y !== v) : [...(x[k] || []), v] }));
  const nivelDe = (f) => ((cv.funcoes || []).find((x) => x.funcao === f) || {}).nivel;
  const setFuncao = (f, nivel) => setCv((x) => ({ ...x, funcoes: [...(x.funcoes || []).filter((y) => y.funcao !== f), ...(nivel ? [{ funcao: f, nivel }] : [])] }));
  const aplicar = (s) => {
    if (!s) return;
    setCv((x) => {
      const fs = [...(x.funcoes || [])];
      (s.funcoes || []).forEach((f) => !fs.some((y) => y.funcao === f.funcao) && fs.push(f));
      return { ...x, funcoes: fs, escolaridade: x.escolaridade || s.escolaridade || '', cursos: [...new Set([...(x.cursos || []), ...(s.cursos || [])])].slice(0, 10) };
    });
    const n = (s.funcoes || []).length;
    setAviso(s.temTexto ? (n ? `Li o seu currículo e marquei ${n} função(ões)${s.escolaridade ? ` e "${s.escolaridade}"` : ''}. Confira abaixo.` : 'Li o currículo, mas não achei as funções. Marque abaixo o que você faz.') : 'Foto do currículo guardada. Responda as perguntas abaixo para as empresas te acharem.');
  };
  const anexar = async (foto) => {
    try {
      let uri, nome, mime;
      if (foto) {
        const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
        if (r.canceled || !r.assets || !r.assets[0]) return;
        ({ uri } = r.assets[0]);
        mime = r.assets[0].mimeType || 'image/jpeg';
        nome = r.assets[0].fileName || 'curriculo.jpg';
      } else {
        const r = await DocumentPicker.getDocumentAsync({ type: [...MIMES_CURRICULO, 'image/*'], copyToCacheDirectory: true });
        if (r.canceled || !r.assets || !r.assets[0]) return;
        ({ uri, name: nome, mimeType: mime } = r.assets[0]);
        if (r.assets[0].size > 8 * 1024 * 1024) return Alert.alert('Arquivo grande', 'Currículo de até 8 MB.');
      }
      setLendo(true);
      const r = await enviarArquivo(uri, nome, mime);
      setArquivo(r.arquivo);
      aplicar(r.sugestao);
    } catch (e) {
      Alert.alert('Currículo não enviado', e.message);
    } finally {
      setLendo(false);
    }
  };
  const salvar = async () => {
    if (!(cv.funcoes || []).length) return Alert.alert('Falta uma coisa', 'Marque pelo menos uma função que você faz ou pode fazer.');
    setSalvando(true);
    try {
      const pt = await getDevicePoint().catch(() => null);
      const corpo = { ...cv, salarioMin: Number(String(cv.salarioMin).replace(/\D/g, '')) || null, cursos: (cv.cursos || []).filter(Boolean), ...(pt ? { lat: pt.lat, lng: pt.lon } : {}) };
      await api('PUT', '/curriculo', corpo);
      onSalvo && onSalvo();
      onClose();
    } catch (e) {
      Alert.alert('Não salvou', e.message);
    } finally {
      setSalvando(false);
    }
  };
  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
        <Head title="Meu currículo" onClose={onClose} action="Salvar" onAction={salvar} busy={salvando} />
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 + insets.bottom }} keyboardShouldPersistTaps="handled">
          <Text style={st.passo}>1 · Seu currículo (opcional)</Text>
          <Text style={st.hint}>PDF, Word, OpenDocument, texto ou foto. O Realyz lê e já preenche para você. Só a empresa que você escolher vê o arquivo.</Text>
          <View style={st.wrap}>
            <TouchableOpacity style={[st.btn, { marginRight: 8 }]} onPress={() => anexar(false)}><Brilho radius={12} /><Ionicons name="document-attach-outline" size={17} color="#1A1200" /><Text style={st.btnTxt}>Anexar arquivo</Text></TouchableOpacity>
            <TouchableOpacity style={[st.btn, st.btnLight]} onPress={() => anexar(true)}><Brilho radius={12} /><Ionicons name="camera-outline" size={17} color={colors.primary} /><Text style={[st.btnTxt, { color: colors.primaryDark }]}>Foto do currículo</Text></TouchableOpacity>
          </View>
          {lendo ? <Text style={[st.hint, { marginTop: 8 }]}>Lendo o currículo…</Text> : null}
          {arquivo ? <Text style={[st.hint, { marginTop: 8, color: colors.success }]}>📎 {arquivo.nome}</Text> : null}
          {aviso ? <Text style={[st.hint, { color: colors.text, fontWeight: '700' }]}>{aviso}</Text> : null}

          <Text style={st.passo}>2 · O que você faz</Text>
          <TextInput value={cv.titulo} onChangeText={(v) => set('titulo', v)} placeholder="Em uma frase: ex.: Garçom com 3 anos em churrascaria" placeholderTextColor={colors.muted} style={st.input} />
          {FUNCOES_EMPREGO.map((f) => {
            const n = nivelDe(f.key);
            return (
              <View key={f.key} style={[st.card, { paddingVertical: 10, marginTop: 8 }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Ionicons name={f.icon} size={18} color={n ? colors.primary : colors.muted} />
                  <Text style={{ color: colors.text, fontWeight: n ? '800' : '600', marginLeft: 8, flex: 1 }}>{f.label}</Text>
                  {n ? <TouchableOpacity onPress={() => setFuncao(f.key, null)}><Text style={{ color: colors.muted, fontSize: 12 }}>Tirar</Text></TouchableOpacity> : null}
                </View>
                <View style={st.wrap}>{NIVEIS.map((nv) => <Chip key={nv.key} on={n === nv.key} label={nv.label} onPress={() => setFuncao(f.key, nv.key)} />)}</View>
              </View>
            );
          })}
          <Text style={st.sec}>Tipo de vaga</Text>
          <View style={st.wrap}>{TIPOS.map((t) => <Chip key={t.key} on={(cv.tipos || []).includes(t.key)} label={t.label} onPress={() => tog('tipos', t.key)} />)}</View>
          <Text style={st.sec}>Dias</Text>
          <View style={st.wrap}>{DIAS.map((d) => <Chip key={d.key} on={(cv.dias || []).includes(d.key)} label={d.label} onPress={() => tog('dias', d.key)} />)}</View>
          <Text style={st.sec}>Turnos</Text>
          <View style={st.wrap}>{TURNOS.map((t) => <Chip key={t.key} on={(cv.turnos || []).includes(t.key)} label={t.label} onPress={() => tog('turnos', t.key)} />)}</View>
          <Text style={st.sec}>Até quantos km de casa</Text>
          <View style={st.wrap}>{DISTANCIAS.map((d) => <Chip key={d} on={Number(cv.distanciaMax) === d} label={`${d} km`} onPress={() => set('distanciaMax', d)} />)}</View>
          <Text style={st.sec}>Salário que você quer (opcional)</Text>
          <TextInput value={String(cv.salarioMin || '')} onChangeText={(v) => set('salarioMin', v)} placeholder="Ex.: 2000 por mês" placeholderTextColor={colors.muted} keyboardType="number-pad" style={st.input} />
          <Text style={st.sec}>Estudo</Text>
          <View style={st.wrap}>{ESCOLARIDADES.map((e) => <Chip key={e} on={cv.escolaridade === e} label={e} onPress={() => set('escolaridade', e)} />)}</View>
          <Text style={st.sec}>Experiência (do seu jeito)</Text>
          <TextInput value={cv.experiencia} onChangeText={(v) => set('experiencia', v)} placeholder="Onde trabalhou, quanto tempo e o que fazia" placeholderTextColor={colors.muted} multiline style={[st.input, { minHeight: 80, textAlignVertical: 'top' }]} />
          <Text style={st.sec}>Cursos (separe por vírgula)</Text>
          <TextInput value={(cv.cursos || []).join(', ')} onChangeText={(v) => set('cursos', v.split(',').map((x) => x.trimStart()))} placeholder="Ex.: Manipulação de alimentos, NR-35" placeholderTextColor={colors.muted} style={st.input} />
          <Text style={st.sec}>O que você tem</Text>
          <View style={st.wrap}>{ITENS.map((it) => <Chip key={it} on={(cv.itens || []).includes(it)} label={it} onPress={() => tog('itens', it)} />)}</View>
          <Text style={st.sec}>Fotos do seu trabalho</Text>
          <Text style={st.hint}>Escolha da sua galeria do Realyz (pratos, eventos, certificados). Vão junto quando você se candidatar.</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {(cv.fotos || []).map((u) => <Photo key={u} uri={full(u)} style={{ width: 70, height: 70, borderRadius: 10, marginRight: 6 }} />)}
            <TouchableOpacity onPress={() => setGaleria(true)} style={[st.addFoto]}><Ionicons name="images-outline" size={22} color={colors.primary} /><Text style={{ color: colors.primaryDark, fontSize: 11, fontWeight: '700' }}>Galeria</Text></TouchableOpacity>
          </ScrollView>

          <Text style={st.passo}>3 · Aberto a propostas</Text>
          <View style={[st.card, { flexDirection: 'row', alignItems: 'center' }]}>
            <Text style={{ flex: 1, color: colors.text }}>As empresas veem seu perfil <Text style={{ fontWeight: '800' }}>sem o nome</Text> ("Garçom experiente · 2 km") e podem te convidar. Nome e arquivo só depois que você aceitar.</Text>
            <Switch value={cv.aberto !== false} onValueChange={(v) => set('aberto', v)} />
          </View>
        </ScrollView>
        {galeria ? <GaleriaPicker escolhidas={cv.fotos} onClose={() => setGaleria(false)} onPronto={(f) => (set('fotos', f), setGaleria(false))} /> : null}
      </View>
    </Modal>
  );
}

// ---------- Vaga (empresa) ----------
function VagaForm({ onClose, onCriada }) {
  const insets = useSafeAreaInsets();
  const [f, setF] = useState({ titulo: '', funcao: 'garcom', nivel: 'ja-fiz', tipo: 'clt', salario: '', salarioUnidade: 'mes', dias: [], turnos: [], itens: [], descricao: '', beneficios: [], transporte: [], escala: '', horaInicio: '', horaFim: '', endereco: '', urgente: false, data: hojeISO(), qtd: 1 });
  const [busy, setBusy] = useState(false);
  const [colado, setColado] = useState('');
  const [lendo, setLendo] = useState(false);
  // Colar o texto do WhatsApp: o Realyz preenche a vaga e a empresa só confere.
  const preencher = async () => {
    if (colado.trim().length < 8) return Alert.alert('Colar a vaga', 'Cole aqui o mesmo texto que você manda no grupo do WhatsApp.');
    setLendo(true);
    try {
      const x = await api('POST', '/vagas/ler-texto', { texto: colado });
      setF((a) => ({
        ...a,
        ...Object.fromEntries(Object.entries(x).filter(([, v]) => v != null && v !== '' && !(Array.isArray(v) && !v.length))),
        salario: x.salario ? String(x.salario).replace('.', ',') : a.salario,
        qtd: x.qtd || a.qtd,
        data: x.data || a.data,
      }));
      Alert.alert('Vaga preenchida', x.funcao ? 'Confira os campos abaixo e publique.' : 'Preenchi o que deu. Escolha a função abaixo e confira o resto.');
    } catch (e) {
      Alert.alert('Colar a vaga', e.message);
    } finally {
      setLendo(false);
    }
  };
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const tog = (k, v) => setF((x) => ({ ...x, [k]: x[k].includes(v) ? x[k].filter((y) => y !== v) : [...x[k], v] }));
  const publicar = async () => {
    if (f.titulo.trim().length < 3) return Alert.alert('Título', 'Ex.: Garçom para o rodízio de sexta e sábado.');
    if ((f.horaInicio && !horaOk(f.horaInicio)) || (f.horaFim && !horaOk(f.horaFim))) return Alert.alert('Horário', 'Use o formato 18:00.');
    if (f.urgente && !f.horaInicio) return Alert.alert('Extra para hoje', 'Diga a hora de chegar.');
    setBusy(true);
    try {
      const pt = await getDevicePoint().catch(() => null);
      const v = await api('POST', '/vagas', { ...f, tipo: f.urgente ? 'extra' : f.tipo, salario: f.salario ? Number(String(f.salario).replace(/\./g, '').replace(',', '.')) : null, ...(pt ? { lat: pt.lat, lng: pt.lon } : {}) });
      Alert.alert(
        f.urgente ? 'Extra publicado ⚡' : 'Vaga publicada',
        `${f.urgente ? 'Quem faz a função e está perto já recebeu o aviso. O primeiro que aceitar fica com a vaga.' : v.indicados ? `O Realyz já achou ${v.indicados} pessoa(s) que combinam. Veja em Indicados e convide.` : 'Quando aparecer alguém que combina, você vê em Indicados.'}\n\nMande o link no grupo do WhatsApp: quem tocar já cai na vaga.`,
        [{ text: 'Depois' }, { text: 'Mandar no WhatsApp', onPress: () => mandarNoWhatsApp(v) }]
      );
      onCriada && onCriada();
      onClose();
    } catch (e) {
      Alert.alert('Vaga não publicada', e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
        <Head title="Anunciar vaga" onClose={onClose} action="Publicar" onAction={publicar} busy={busy} />
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 + insets.bottom }} keyboardShouldPersistTaps="handled">
          {/* Atalho: colar o mesmo texto do grupo do WhatsApp. */}
          <View style={st.colar}>
            <Text style={[st.title, { color: '#F5C331' }]}>Colar a vaga do WhatsApp</Text>
            <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 12.5, marginTop: 2 }}>Cole o texto que você manda no grupo. O Realyz preenche função, salário, horário, escala e benefícios.</Text>
            <TextInput value={colado} onChangeText={setColado} placeholder="Ex.: Preciso de garçom extra hoje das 18h às 00h, diária R$ 120 + gorjeta" placeholderTextColor="rgba(255,255,255,0.45)" multiline style={[st.input, { minHeight: 70, textAlignVertical: 'top', backgroundColor: 'rgba(255,255,255,0.08)', color: '#fff', borderColor: 'rgba(245,195,49,0.4)' }]} />
            <TouchableOpacity onPress={lendo ? undefined : preencher} style={[st.btn, { marginTop: 8, alignSelf: 'flex-start', backgroundColor: '#F5C331' }]} accessibilityLabel="Preencher a vaga com o texto colado"><Brilho radius={12} />
              {lendo ? <ActivityIndicator color="#0B1124" /> : <Ionicons name="sparkles" size={16} color="#0B1124" />}
              <Text style={[st.btnTxt, { color: '#0B1124' }]}>Preencher a vaga</Text>
            </TouchableOpacity>
          </View>
          {/* Extra para hoje: avisa na hora quem está perto; o primeiro que aceitar fica com a vaga. */}
          <View style={[st.card, { flexDirection: 'row', alignItems: 'center', marginTop: 12, borderWidth: 1.5, borderColor: f.urgente ? '#F5C331' : 'transparent' }]}>
            <Ionicons name="flash" size={22} color={f.urgente ? '#C9A227' : colors.muted} />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={st.title}>Extra para hoje</Text>
              <Text style={st.muted}>Precisa de gente para um dia só? Quem faz a função e está perto recebe o aviso na hora.</Text>
            </View>
            <Switch value={f.urgente} onValueChange={(on) => setF((x) => ({ ...x, urgente: on, tipo: on ? 'extra' : x.tipo === 'extra' ? 'clt' : x.tipo, salarioUnidade: on && x.salarioUnidade === 'mes' ? 'dia' : x.salarioUnidade }))} />
          </View>
          {f.urgente ? (
            <>
              <Text style={st.sec}>Dia</Text>
              <View style={st.wrap}>
                {[0, 1, 2].map((n) => <Chip key={n} on={f.data === hojeISO(n)} label={n === 0 ? 'Hoje' : n === 1 ? 'Amanhã' : dataBR(hojeISO(2))} onPress={() => set('data', hojeISO(n))} />)}
              </View>
              <Text style={st.sec}>Quantas pessoas</Text>
              <View style={st.wrap}>{[1, 2, 3, 4, 5, 8, 10].map((n) => <Chip key={n} on={f.qtd === n} label={String(n)} onPress={() => set('qtd', n)} />)}</View>
            </>
          ) : null}
          <Text style={st.sec}>Título</Text>
          <TextInput value={f.titulo} onChangeText={(v) => set('titulo', v)} placeholder="Ex.: Garçom para o rodízio" placeholderTextColor={colors.muted} style={st.input} />
          <Text style={st.sec}>Função</Text>
          <View style={st.wrap}>{FUNCOES_EMPREGO.map((x) => <Chip key={x.key} on={f.funcao === x.key} label={x.label} onPress={() => set('funcao', x.key)} />)}</View>
          <Text style={st.sec}>Experiência mínima</Text>
          <View style={st.wrap}>{NIVEIS.map((n) => <Chip key={n.key} on={f.nivel === n.key} label={n.label} onPress={() => set('nivel', n.key)} />)}</View>
          <Text style={st.sec}>Tipo</Text>
          <View style={st.wrap}>{TIPOS.map((t) => <Chip key={t.key} on={f.tipo === t.key} label={t.label} onPress={() => set('tipo', t.key)} />)}</View>
          <Text style={st.sec}>Salário</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <TextInput value={f.salario} onChangeText={(v) => set('salario', v)} placeholder="2200" placeholderTextColor={colors.muted} keyboardType="decimal-pad" style={[st.input, { flex: 1, marginRight: 8 }]} />
            {Object.entries(UNID).map(([k, l]) => <Chip key={k} on={f.salarioUnidade === k} label={l.replace('por ', '/')} onPress={() => set('salarioUnidade', k)} />)}
          </View>
          <Text style={st.sec}>Horário</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <TextInput value={f.horaInicio} onChangeText={(v) => set('horaInicio', mascaraHora(v))} placeholder="Entrada 18:00" placeholderTextColor={colors.muted} keyboardType="number-pad" style={[st.input, { flex: 1, marginRight: 8 }]} />
            <TextInput value={f.horaFim} onChangeText={(v) => set('horaFim', mascaraHora(v))} placeholder="Saída 00:00" placeholderTextColor={colors.muted} keyboardType="number-pad" style={[st.input, { flex: 1 }]} />
          </View>
          {!f.urgente ? (
            <>
              <Text style={st.sec}>Escala</Text>
              <View style={st.wrap}>{ESCALAS.map(([k, l]) => <Chip key={k} on={f.escala === k} label={l} onPress={() => set('escala', f.escala === k ? '' : k)} />)}</View>
            </>
          ) : null}
          <Text style={st.sec}>Turnos</Text>
          <View style={st.wrap}>{TURNOS.map((t) => <Chip key={t.key} on={f.turnos.includes(t.key)} label={t.label} onPress={() => tog('turnos', t.key)} />)}</View>
          <Text style={st.sec}>Benefícios</Text>
          <View style={st.wrap}>{BENEFICIOS.map((b) => <Chip key={b} on={f.beneficios.includes(b)} label={b} onPress={() => tog('beneficios', b)} />)}</View>
          <Text style={st.sec}>Como chegar</Text>
          <View style={st.wrap}>{TRANSPORTE.map((b) => <Chip key={b} on={f.transporte.includes(b)} label={b} onPress={() => tog('transporte', b)} />)}</View>
          <Text style={st.sec}>Endereço ou bairro</Text>
          <TextInput value={f.endereco} onChangeText={(v) => set('endereco', v)} placeholder="Ex.: Centro, perto da praça" placeholderTextColor={colors.muted} style={st.input} />
          <Text style={st.sec}>Dias</Text>
          <View style={st.wrap}>{DIAS.map((d) => <Chip key={d.key} on={f.dias.includes(d.key)} label={d.label} onPress={() => tog('dias', d.key)} />)}</View>
          <Text style={st.sec}>Precisa ter</Text>
          <View style={st.wrap}>{ITENS.map((it) => <Chip key={it} on={f.itens.includes(it)} label={it} onPress={() => tog('itens', it)} />)}</View>
          <Text style={st.sec}>Descrição</Text>
          <TextInput value={f.descricao} onChangeText={(v) => set('descricao', v)} placeholder="O que a pessoa vai fazer, benefícios, horário" placeholderTextColor={colors.muted} multiline style={[st.input, { minHeight: 90, textAlignVertical: 'top' }]} />
        </ScrollView>
      </View>
    </Modal>
  );
}

function MinhasVagas({ recarregar }) {
  const [vagas, setVagas] = useState(null);
  const [nova, setNova] = useState(false);
  const load = useCallback(() => api('GET', '/vagas/minhas').then(setVagas).catch(() => setVagas([])), []);
  useEffect(() => {
    load();
  }, [load, recarregar]);
  const convidar = (v, i) => api('POST', `/vagas/${v.id}/convidar`, { ref: i.ref }).then(() => (Alert.alert('Convite enviado', 'Quando a pessoa aceitar, você vê o nome e o currículo dela.'), load())).catch((e) => Alert.alert('Convite', e.message));
  const andamento = (k, status) => api('POST', `/candidaturas/${k.id}/status`, { status }).then(load).catch((e) => Alert.alert('Candidato', e.message));
  const { dispatch } = useStore();
  const [comoAberto, setComoAberto] = useState(false);
  const [avaliar, setAvaliar] = useState(null);
  return (
    <View>
      {/* Como divulgar: os passos (sempre à mão) e o atalho para o RH. */}
      <TouchableOpacity style={st.colar} onPress={() => setComoAberto((x) => !x)} activeOpacity={0.9} accessibilityLabel="Como divulgar sua vaga">
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Ionicons name="megaphone" size={18} color="#F5C331" />
          <Text style={[st.title, { color: '#F5C331', flex: 1, marginLeft: 8 }]}>Como divulgar sua vaga (grátis)</Text>
          <Ionicons name={comoAberto ? 'chevron-up' : 'chevron-down'} size={18} color="#F5C331" />
        </View>
        {comoAberto ? (
          <View style={{ marginTop: 8 }}>
            {[
              'Toque em Anunciar vaga e cole o texto que você manda no grupo. O Realyz preenche sozinho.',
              'Confira função, salário, horário, escala e benefícios, e publique.',
              'Precisa de gente hoje? Ligue Extra para hoje: quem está perto recebe o aviso na hora.',
              'Toque em Mandar no WhatsApp e poste no grupo, como sempre, agora com o link da vaga. Ou abra o Cartão de convite e poste a imagem no grupo ou no Status.',
              'Os candidatos chegam aqui com currículo e compatibilidade. Mude o andamento: entrevista, contratar.',
            ].map((t, i) => (
              <View key={i} style={{ flexDirection: 'row', marginTop: 6 }}>
                <Text style={{ color: '#F5C331', fontWeight: '900', width: 20 }}>{i + 1}</Text>
                <Text style={{ color: 'rgba(255,255,255,0.88)', flex: 1, fontSize: 13 }}>{t}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </TouchableOpacity>
      <TouchableOpacity style={[st.card, { flexDirection: 'row', alignItems: 'center', marginTop: 10 }]} onPress={() => dispatch({ type: 'NAV_REQUEST', go: { tab: 'rh' } })} accessibilityLabel="Abrir o RH da empresa">
        <Ionicons name="people-circle-outline" size={22} color={colors.primary} />
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={st.title}>RH da empresa</Text>
          <Text style={st.muted}>Equipe, funcionários, convites de trabalho e setores.</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.muted} />
      </TouchableOpacity>
      <TouchableOpacity style={[st.card, { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: colors.primary }]} onPress={() => setNova(true)}>
        <Ionicons name="add-circle" size={22} color={colors.primary} />
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={st.title}>Anunciar vaga</Text>
          <Text style={st.muted}>O Realyz indica na hora quem combina, e você convida.</Text>
        </View>
      </TouchableOpacity>
      {vagas == null ? <ActivityIndicator color={colors.primary} /> : null}
      {(vagas || []).map((v) => (
        <View key={v.id} style={st.card}>
          {v.urgente ? <Text style={st.raio}>⚡ EXTRA · {dataBR(v.data)}{v.horaInicio ? ` às ${v.horaInicio}` : ''} · {v.confirmados || 0} de {v.qtd || 1} confirmado(s)</Text> : null}
          <Text style={st.title}>{v.titulo}{v.status === 'fechada' ? (v.urgente ? ' · preenchida' : ' · fechada') : ''}</Text>
          <Text style={st.muted}>{funcaoEmprego(v.funcao)} · {(TIPOS.find((t) => t.key === v.tipo) || {}).label}{v.salario ? ` · ${brl(v.salario)} ${UNID[v.salarioUnidade] || ''}` : ''}</Text>
          <Especificacoes v={v} />
          {v.link ? (
            <View style={[st.wrap, { marginTop: 10 }]}>
              <TouchableOpacity onPress={() => mandarNoWhatsApp(v)} style={[st.btn, { backgroundColor: '#1FAF54', marginRight: 8, marginBottom: 6 }]} accessibilityLabel="Mandar a vaga no WhatsApp"><Brilho radius={12} />
                <Ionicons name="logo-whatsapp" size={16} color="#fff" />
                <Text style={[st.btnTxt, { color: '#fff' }]}>Mandar no WhatsApp</Text>
              </TouchableOpacity>
              {/* Cartão de convite: a imagem da vaga para postar no grupo ou no Status. */}
              <TouchableOpacity onPress={() => Linking.openURL(`${v.link}/cartao.png`).catch(() => {})} style={[st.btn, st.btnLight, { marginBottom: 6 }]} accessibilityLabel="Abrir o cartão de convite da vaga"><Brilho radius={12} />
                <Ionicons name="image-outline" size={16} color={colors.primary} />
                <Text style={[st.btnTxt, { color: colors.primary }]}>Cartão de convite</Text>
              </TouchableOpacity>
            </View>
          ) : null}
          <Text style={st.sec}>Candidatos ({v.candidatos.length})</Text>
          {v.candidatos.map((k) => (
            <View key={k.id} style={{ marginTop: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ flex: 1, color: colors.text, fontWeight: '700' }}>{k.nome} · {k.pct}%{k.nota ? `  ${notaTxt(k.nota)}` : ''}</Text>
                <Text style={st.muted}>{STATUS_CAND[k.status] || k.status}</Text>
              </View>
              {k.podeAvaliar ? <Chip on icon="star" label="Avaliar o trabalho" onPress={() => setAvaliar({ vagaId: v.id, para: k.userId, nome: k.nome, titulo: v.titulo })} /> : null}
              {k.porques && k.porques.length ? <Text style={st.muted}>{k.porques.join(' · ')}</Text> : null}
              {k.userId ? (
                <View style={st.wrap}>
                  {k.temArquivo ? <Chip label="Ver currículo" icon="document-text-outline" onPress={() => abrirArquivoProtegido(`/curriculo/${k.userId}/arquivo`)} /> : null}
                  {['entrevista', 'contratado', 'recusado'].map((s) => <Chip key={s} on={k.status === s} label={{ entrevista: 'Entrevista', contratado: 'Contratar', recusado: 'Não seguir' }[s]} onPress={() => andamento(k, s)} />)}
                </View>
              ) : null}
              {k.userId && k.curriculo && (k.curriculo.fotos || []).length ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 6 }}>
                  {k.curriculo.fotos.map((u) => <Photo key={u} uri={full(u)} style={{ width: 60, height: 60, borderRadius: 8, marginRight: 6 }} />)}
                </ScrollView>
              ) : null}
            </View>
          ))}
          {!v.candidatos.length ? <Text style={st.muted}>Ainda ninguém.</Text> : null}
          <Text style={st.sec}>Indicados pelo Realyz ({v.indicados.length})</Text>
          {v.indicados.map((i) => (
            <View key={i.ref} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontWeight: '700' }}>{i.resumo} · {i.pct}%</Text>
                <Text style={st.muted}>{[...(i.porques || []), i.escolaridade].filter(Boolean).join(' · ')}</Text>
              </View>
              <Chip on label="Convidar" onPress={() => convidar(v, i)} />
            </View>
          ))}
          {!v.indicados.length ? <Text style={st.muted}>Ninguém que combine ainda. Quando alguém ativar o currículo com essa função, aparece aqui.</Text> : null}
        </View>
      ))}
      {nova ? <VagaForm onClose={() => setNova(false)} onCriada={load} /> : null}
      <AvaliarExtra alvo={avaliar} onClose={() => setAvaliar(null)} onFeito={load} />
    </View>
  );
}

// Cartão de uma vaga (lista e vaga aberta pelo link): extra com "Aceitar", as especificações e o
// compartilhar (qualquer pessoa pode mandar a vaga para um amigo ou para o grupo).
function VagaCard({ v, onCandidatar, onAceitar, onDesistir, destaque }) {
  const confirmado = v.minha && v.minha.status === 'confirmado';
  return (
    <View style={[st.card, (destaque || v.urgente) && st.destaque]}>
      {v.urgente ? <Text style={st.raio}>⚡ EXTRA · {dataBR(v.data)}{v.horaInicio ? ` às ${v.horaInicio}` : ''}{v.restam != null ? ` · ${v.restam > 0 ? `${v.restam} vaga(s)` : 'preenchida'}` : ''}</Text> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Text style={st.title}>{v.titulo}</Text>
          <Text style={st.muted}>{v.empresa}{v.notaEmpresa ? ` ${notaTxt(v.notaEmpresa)}` : ''} · {(TIPOS.find((t) => t.key === v.tipo) || {}).label}{v.salario ? ` · ${brl(v.salario)} ${UNID[v.salarioUnidade] || ''}` : ''}</Text>
        </View>
        {v.pct != null ? <View style={[st.pct, { backgroundColor: v.pct >= 75 ? colors.success : v.pct >= 50 ? colors.primary : '#9A9384' }]}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>{v.pct}%</Text></View> : null}
      </View>
      {v.porques && v.porques.length ? <Text style={[st.muted, { marginTop: 4 }]}>Combina: {v.porques.join(' · ')}</Text> : null}
      <Especificacoes v={v} />
      {v.descricao ? <Text style={{ color: colors.text, marginTop: 6 }} numberOfLines={destaque ? 12 : 3}>{v.descricao}</Text> : null}
      <View style={[st.wrap, { marginTop: 8, alignItems: 'center' }]}>
        {v.minhaVaga ? (
          <Text style={[st.muted, { fontWeight: '700', marginRight: 10 }]}>Esta vaga é sua.</Text>
        ) : v.vencida || (v.status && v.status !== 'aberta' && !confirmado) ? (
          <Text style={[st.muted, { fontWeight: '700', marginRight: 10 }]}>{v.urgente ? 'Extra preenchido ou encerrado' : 'Vaga encerrada'}</Text>
        ) : confirmado ? (
          <>
            <Text style={[st.muted, { fontWeight: '800', color: colors.success, marginRight: 10 }]}>Você está confirmado ✅</Text>
            <Chip label="Não vou poder ir" onPress={() => onDesistir(v)} />
          </>
        ) : v.minha ? (
          <Text style={[st.muted, { fontWeight: '700', marginRight: 10 }]}>{STATUS_CAND[v.minha.status] || v.minha.status}</Text>
        ) : (
          <TouchableOpacity style={[st.btn, { marginRight: 8 }, v.urgente && { backgroundColor: '#C9A227' }]} onPress={() => (v.urgente ? onAceitar(v) : onCandidatar(v))} accessibilityLabel={v.urgente ? 'Aceitar o extra' : 'Candidatar-me'}><Brilho radius={12} />
            {v.urgente ? <Ionicons name="flash" size={15} color="#1A1200" /> : null}
            <Text style={st.btnTxt}>{v.urgente ? 'Aceitar o extra' : 'Candidatar-me'}</Text>
          </TouchableOpacity>
        )}
        {v.link ? (
          <TouchableOpacity onPress={() => mandarNoWhatsApp(v)} style={{ padding: 6 }} accessibilityLabel="Mandar esta vaga no WhatsApp">
            <Ionicons name="logo-whatsapp" size={22} color="#1FAF54" />
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

export default function EmpregosReal({ inicio = 'vagas', vagaId = null, pedido = 0 }) {
  const { state } = useStore();
  const [aba, setAba] = useState(inicio);
  useEffect(() => setAba(inicio), [inicio, pedido]);
  // Veio pelo link da vaga (grupo do WhatsApp) ou pelo aviso do extra: a vaga aparece no topo.
  const [aberta, setAberta] = useState(null);
  const [aplicarDepois, setAplicarDepois] = useState(null); // sem currículo: depois de salvar, candidata sozinho
  const [avaliarEmp, setAvaliarEmp] = useState(null);
  const [mei, setMei] = useState(false); // passo a passo para abrir o MEI
  const carregarAberta = useCallback(() => {
    if (!vagaId) return setAberta(null);
    api('GET', `/vagas/${vagaId}`).then(setAberta).catch(() => setAberta({ erro: true }));
  }, [vagaId]);
  useEffect(() => {
    if (conectado(state)) carregarAberta();
  }, [carregarAberta, pedido]);
  const [vagas, setVagas] = useState(null);
  const [minhas, setMinhas] = useState(null);
  const [temCv, setTemCv] = useState(null);
  const [editando, setEditando] = useState(false);
  // Só o perfil empresarial (o que está em uso agora) publica vagas; o perfil social só procura emprego.
  const empresa = !!state.user && state.activeRole === 'empresa';
  const load = useCallback(() => {
    api('GET', '/vagas').then(setVagas).catch(() => setVagas([]));
    api('GET', '/candidaturas').then(setMinhas).catch(() => setMinhas([]));
    api('GET', '/curriculo').then((r) => setTemCv(!!(r.curriculo && (r.curriculo.funcoes || []).length))).catch(() => setTemCv(false));
  }, []);
  useEffect(() => {
    if (conectado(state)) load();
  }, [load]);
  if (!conectado(state)) return null;
  const recarregar = () => (load(), carregarAberta());
  const candidatar = (v) =>
    api('POST', `/vagas/${v.id}/candidatar`)
      .then(() => (Alert.alert('Candidatura enviada', `${v.empresa} recebe seu currículo e as fotos que você escolheu. Com o mesmo currículo você se candidata a qualquer outra vaga do Realyz.`), recarregar()))
      .catch((e) => (e.code === 'sem_curriculo' ? (setAplicarDepois({ v, extra: false }), setEditando(true)) : Alert.alert('Candidatura', e.message)));
  const aceitar = (v) =>
    api('POST', `/vagas/${v.id}/aceitar-extra`)
      .then(() => (Alert.alert('Extra confirmado ✅', `${v.empresa} já sabe que você vai. ${v.horaInicio ? `Chegue às ${v.horaInicio}` : 'Combine o horário'}${v.endereco ? ` em ${v.endereco}` : ''}. Se não puder ir, avise pelo botão "Não vou poder ir" para a vaga voltar para outra pessoa.`), recarregar()))
      .catch((e) => (e.code === 'sem_curriculo' ? (setAplicarDepois({ v, extra: true }), setEditando(true)) : (Alert.alert('Extra', e.message), recarregar())));
  const desistir = (v) =>
    Alert.alert('Não vai poder ir?', 'A vaga volta a ficar aberta para outra pessoa, e a empresa é avisada.', [
      { text: 'Voltar' },
      { text: 'Não vou poder ir', style: 'destructive', onPress: () => api('POST', `/vagas/${v.id}/desistir-extra`).then(recarregar).catch((e) => Alert.alert('Extra', e.message)) },
    ]);
  const responder = (k, aceitar) => api('POST', `/candidaturas/${k.candidatura.id}/responder`, { aceitar }).then(load).catch((e) => Alert.alert('Convite', e.message));
  const convites = (minhas || []).filter((k) => k.candidatura.status === 'convidado');
  const abas = [
    { key: 'vagas', label: 'Vagas' },
    { key: 'minhas', label: `Convites e candidaturas${convites.length ? ` · ${convites.length}` : ''}` },
    ...(empresa ? [{ key: 'empresa', label: 'Minhas vagas' }] : []),
  ];
  return (
    <View>
      {/* Vaga aberta pelo link do WhatsApp ou pelo aviso: no topo, com o aviso do que o cadastro dá. */}
      {vagaId && aberta && !aberta.erro ? (
        <>
          <VagaCard v={aberta} destaque onCandidatar={candidatar} onAceitar={aceitar} onDesistir={desistir} />
          {!aberta.minha && !aberta.minhaVaga ? (
            <View style={[st.colar, { marginBottom: 10 }]}>
              <Text style={[st.title, { color: '#F5C331' }]}>Uma conta para todas as vagas</Text>
              <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 13, marginTop: 4, lineHeight: 18 }}>
                Seu currículo no Realyz vale para esta e para todas as outras vagas, e o Realyz te avisa quando abrir uma que combina com você. Aqui também tem rede social, compras e serviços. Quer trabalhar por conta? A gente te ajuda a abrir o seu MEI e prestar serviço pela plataforma.
              </Text>
            </View>
          ) : null}
        </>
      ) : null}
      {vagaId && aberta && aberta.erro ? <Text style={[st.muted, { marginBottom: 10 }]}>Essa vaga não está mais disponível. Veja as outras abaixo.</Text> : null}
      {/* Quem ainda não tem currículo: um convite de verdade para se cadastrar. */}
      {temCv === false ? (
        <View style={st.hero}>
          <Text style={st.heroKicker}>EMPREGOS NO REALYZ</Text>
          <Text style={st.heroTitle}>Seu próximo emprego começa aqui</Text>
          <Text style={st.heroSub}>Empresas verificadas da sua cidade procuram gente como você. Ative o currículo e o Realyz te indica para as vagas certas.</Text>
          <View style={st.heroPerks}>
            {[['gift-outline', 'Grátis para você'], ['shield-checkmark-outline', 'Só empresas verificadas'], ['notifications-outline', 'Aviso quando te chamam']].map(([ic, t]) => (
              <View key={t} style={st.perk}>
                <Ionicons name={ic} size={18} color="#F5C331" />
                <Text style={st.perkTxt}>{t}</Text>
              </View>
            ))}
          </View>
          <TouchableOpacity style={st.heroBtn} onPress={() => setEditando(true)} activeOpacity={0.9} accessibilityLabel="Criar meu currículo grátis">
            <Ionicons name="document-text" size={18} color="#0B1124" />
            <Text style={st.heroBtnTxt}>Criar meu currículo grátis</Text>
          </TouchableOpacity>
          <Text style={st.heroHint}>Anexe o arquivo (PDF, Word ou foto) ou responda 3 perguntas. Leva 2 minutos.</Text>
        </View>
      ) : null}
      {temCv === false ? (
        <View style={[st.card, { marginTop: 4 }]}>
          <Text style={st.sec}>Como funciona</Text>
          {[['1', 'Ative o currículo', 'Conte o que você sabe fazer e onde quer trabalhar.'], ['2', 'O Realyz te indica', 'Quando abre uma vaga que combina, a empresa vê você entre os indicados.'], ['3', 'A empresa te convida', 'Você recebe o convite aqui e decide se aceita a conversa.']].map(([n, t, d]) => (
            <View key={n} style={st.passo}>
              <View style={st.passoN}><Text style={{ color: '#F5C331', fontWeight: '900' }}>{n}</Text></View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={{ color: colors.text, fontWeight: '800' }}>{t}</Text>
                <Text style={st.muted}>{d}</Text>
              </View>
            </View>
          ))}
          <Text style={[st.sec, { marginTop: 12 }]}>Áreas que mais contratam</Text>
          <View style={st.wrap}>
            {['Vendas', 'Restaurantes', 'Motorista e entregas', 'Construção', 'Saúde', 'Tecnologia', 'Administrativo', 'Agro'].map((x) => (
              <View key={x} style={st.area}><Text style={{ color: colors.text, fontSize: 12.5, fontWeight: '600' }}>{x}</Text></View>
            ))}
          </View>
        </View>
      ) : null}
      {empresa ? (
        <TouchableOpacity style={[st.card, { flexDirection: 'row', alignItems: 'center' }]} onPress={() => setAba('empresa')} accessibilityLabel="Publicar vaga">
          <Ionicons name="megaphone-outline" size={22} color={colors.primary} />
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={{ color: colors.text, fontWeight: '800' }}>Sua empresa está contratando?</Text>
            <Text style={st.muted}>Publique a vaga e receba candidatos indicados pelo Realyz, todos verificados.</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </TouchableOpacity>
      ) : null}
      {temCv ? (
      <TouchableOpacity style={[st.card, { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary }]} onPress={() => setEditando(true)} accessibilityLabel="Meu currículo">
        <Ionicons name="document-text" size={22} color="#fff" />
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={{ color: '#fff', fontWeight: '800', fontSize: 15 }}>{temCv ? 'Meu currículo · aberto a propostas' : 'Ativar meu currículo'}</Text>
          <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12.5 }}>{temCv ? 'Toque para atualizar. O Realyz te indica para as vagas que combinam.' : 'Anexe o arquivo (PDF, Word, foto…) ou responda 3 perguntas. 2 minutos.'}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#fff" />
      </TouchableOpacity>
      ) : null}
      {/* Abas em um seletor só, centralizado (mesmo estilo de Comprar/Alugar e Eventos). */}
      <View style={st.seg}>
        {abas.map((a) => {
          const on = aba === a.key;
          return (
            <TouchableOpacity key={a.key} onPress={() => setAba(a.key)} style={[st.segItem, on && st.segOn]} accessibilityLabel={a.label} accessibilityState={{ selected: on }}>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[st.segTxt, on && { color: '#F5C331' }]}>{a.key === 'minhas' ? `Convites${convites.length ? ` · ${convites.length}` : ''}` : a.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {aba === 'vagas' ? (
        <>
          {vagas == null ? <ActivityIndicator color={colors.primary} /> : null}
          {vagas && !vagas.length ? <Text style={st.muted}>Ainda não tem vaga aberta de empresas da sua região. Ative o currículo: quando abrir uma vaga que combina com você, o Realyz te avisa.</Text> : null}
          {(vagas || []).filter((v) => !aberta || v.id !== aberta.id).map((v) => (
            <VagaCard key={v.id} v={v} onCandidatar={candidatar} onAceitar={aceitar} onDesistir={desistir} />
          ))}
        </>
      ) : null}

      {aba === 'minhas' ? (
        <>
          {(minhas || []).map((k) => (
            <View key={k.candidatura.id} style={st.card}>
              <Text style={st.title}>{k.titulo}</Text>
              <Text style={st.muted}>{k.empresa} · {STATUS_CAND[k.candidatura.status] || k.candidatura.status}</Text>
              {k.podeAvaliar ? <Chip on icon="star" label="Avaliar a empresa" onPress={() => setAvaliarEmp({ vagaId: k.id, nome: k.empresa, titulo: k.titulo })} /> : null}
              {k.candidatura.status === 'convidado' ? (
                <View style={st.wrap}>
                  <Chip on label="Aceitar o convite" onPress={() => responder(k, true)} />
                  <Chip label="Recusar" onPress={() => responder(k, false)} />
                </View>
              ) : null}
            </View>
          ))}
          {minhas && !minhas.length ? <Text style={st.muted}>Nenhum convite ou candidatura ainda.</Text> : null}
        </>
      ) : null}

      {aba === 'empresa' ? <MinhasVagas /> : null}
      <AvaliarExtra alvo={avaliarEmp} onClose={() => setAvaliarEmp(null)} onFeito={load} />
      {/* Quem procura trabalho também pode trabalhar por conta: o MEI é grátis e abre pelo celular. */}
      {aba !== 'empresa' ? (
        <TouchableOpacity style={[st.card, { flexDirection: 'row', alignItems: 'center', marginTop: 6 }]} onPress={() => setMei(true)} accessibilityLabel="Como abrir o MEI">
          <Ionicons name="ribbon-outline" size={22} color={colors.primary} />
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={st.title}>Quer trabalhar por conta?</Text>
            <Text style={st.muted}>Abra o seu MEI grátis pelo celular e preste serviço pelo Realyz. Veja o passo a passo.</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </TouchableOpacity>
      ) : null}
      <MeiGuia visible={mei} onClose={() => setMei(false)} profKey={null} />
      {editando ? (
        <CurriculoEditor
          onClose={() => (setEditando(false), setAplicarDepois(null))}
          onSalvo={() => {
            load();
            // Veio de "Candidatar-me" / "Aceitar o extra" sem currículo: termina o que a pessoa queria.
            const p = aplicarDepois;
            setAplicarDepois(null);
            if (p) setTimeout(() => (p.extra ? aceitar(p.v) : candidatar(p.v)), 400);
          }}
        />
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  hero: { backgroundColor: '#0B1124', borderRadius: 22, padding: 20, marginBottom: 10 },
  heroKicker: { color: '#F5C331', fontSize: 11, fontWeight: '900', letterSpacing: 1.2 },
  heroTitle: { color: '#fff', fontSize: 22, fontWeight: '900', marginTop: 6, lineHeight: 28 },
  heroSub: { color: 'rgba(255,255,255,0.78)', fontSize: 13.5, marginTop: 6, lineHeight: 19 },
  heroPerks: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 14 },
  perk: { flexDirection: 'row', alignItems: 'center', marginRight: 14, marginBottom: 8 },
  perkTxt: { color: '#fff', fontSize: 12.5, fontWeight: '700', marginLeft: 6 },
  heroBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5C331', borderRadius: 16, paddingVertical: 14, marginTop: 8 },
  heroBtnTxt: { color: '#0B1124', fontWeight: '900', fontSize: 15, marginLeft: 8 },
  heroHint: { color: 'rgba(255,255,255,0.6)', fontSize: 11.5, textAlign: 'center', marginTop: 8 },
  passo: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  passoN: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#0B1124', alignItems: 'center', justifyContent: 'center' },
  area: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 14, backgroundColor: colors.cardAlt, marginRight: 6, marginBottom: 6 },
  seg: { flexDirection: 'row', alignSelf: 'center', width: '100%', maxWidth: 460, backgroundColor: colors.cardAlt, borderRadius: 22, padding: 4, marginBottom: 12 },
  segItem: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 9, paddingHorizontal: 6, borderRadius: 18 },
  segOn: { backgroundColor: '#0B1124' },
  segTxt: { color: colors.muted, fontWeight: '700', fontSize: 13 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 14, marginBottom: 10, ...soft },
  title: { color: colors.text, fontWeight: '800', fontSize: 15 },
  muted: { color: colors.muted, fontSize: 12.5 },
  sec: { color: colors.text, fontWeight: '800', fontSize: 14, marginTop: 14, marginBottom: 4 },
  passo: { color: colors.primaryDark, fontWeight: '900', fontSize: 15, marginTop: 18, marginBottom: 4 },
  hint: { color: colors.muted, fontSize: 12.5, marginBottom: 6 },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#E6DFF7' },
  save: { backgroundColor: colors.primary, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 8, minWidth: 80, alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.primary, borderRadius: 16, paddingHorizontal: 10, paddingVertical: 6, marginRight: 6, marginTop: 6 },
  chipOn: { backgroundColor: colors.primary },
  chipTxt: { color: colors.text, fontSize: 12, fontWeight: '700' },
  input: { backgroundColor: '#fff', borderRadius: 10, borderWidth: 1, borderColor: '#E6DFF7', padding: 10, color: colors.text, marginTop: 6 },
  btn: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 14 },
  btnLight: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.primary },
  btnTxt: { color: colors.onPrimary, fontWeight: '800', marginLeft: 6 },
  search: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 10, borderWidth: 1, borderColor: '#E6DFF7', marginBottom: 8 },
  check: { position: 'absolute', top: 8, right: 8, backgroundColor: colors.primary, borderRadius: 12, width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  addFoto: { width: 70, height: 70, borderRadius: 10, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  pct: { borderRadius: 12, paddingHorizontal: 9, paddingVertical: 4 },
  colar: { backgroundColor: '#0B1124', borderRadius: 16, padding: 14 },
  raio: { color: '#9A7A12', fontWeight: '900', fontSize: 11.5, letterSpacing: 0.5, marginBottom: 2 },
  destaque: { borderWidth: 2, borderColor: '#F5C331' },
});
