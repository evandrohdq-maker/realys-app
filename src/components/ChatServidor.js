// Conversa de verdade (pelo servidor do Realyz) com uma loja, prestador ou pessoa.
// Perfil social com perfil social (amigos) é conversa livre entre eles; com loja ou prestador
// vale a regra de negócio (contato e pagamento sempre pelo Realyz).
// Abre de qualquer tela: dispatch({ type: 'OPEN_SERVER_CHAT', userId, name }).
// Mensagens da loja escritas pelo atendente IA aparecem marcadas como "Assistente virtual".
import React, { useEffect, useRef, useState } from 'react';
import { View, Modal, ScrollView, TouchableOpacity, StyleSheet, Alert, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, TextInput } from '../responsive';
import { KeyboardLift } from '../keyboard';
import { useStore } from '../store';
import { api, connectEvents, uploadMedia, mediaUrl } from '../api';
import { colors } from '../theme';
import * as ImagePicker from 'expo-image-picker';
import { Photo } from './ui';
import { openMedia } from './MediaViewer';
import EnviarSheet from './EnviarSheet';
import MenuAcoes from './MenuAcoes';
import { salvarConversa } from '../salvarConversa';
import { useGravador, podeGravarAudio } from '../audioRec';
import { usePrivateScreen } from '../privacyGuard';
import * as DocumentPicker from 'expo-document-picker';
import { abrirArquivoProtegido } from '../abrirArquivo';
import { transcreverAudio, podeTranscrever } from '../transcrever';

let EA = null;
let EV = null;
if (Platform.OS !== 'web') {
  try {
    EA = require('expo-audio');
  } catch (e) {}
  try {
    EV = require('expo-video');
  } catch (e) {}
}
import ClassifyModal, { TagLine, LISTAS_PADRAO } from './ClassifyModal';
import EmojiBar, { EmojiButton } from './EmojiBar';
import { aCada } from '../ritmo';
import { CartaoPlanos, EnviarPlanos } from './InternetKit';
import { IniciarAuditoria } from './AuditoriaVoz';
import Petalas from './Petalas';
import { ConcluirNaMensagem } from './RelatorioServico';
import { lerLinkConcluir } from '../relatorioServico';
import { enviarMensagem, pendentesCom, onPendentes, tirarRecusadas } from '../mensagensPendentes';
import Brilho from './Brilho';
const hora = (t) => {
  const d = new Date(t);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
const mmss = (n) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
// Horário entre os blocos de mensagens (como "09:08" e "17:36"): aparece quando passou mais de 30 min.
const BLOCO_MIN = 30 * 60 * 1000;
const quando = (t) => {
  const d = new Date(t);
  const hoje = new Date();
  const ontem = new Date(Date.now() - 86400000);
  const mesmoDia = (a, b) => a.toDateString() === b.toDateString();
  if (mesmoDia(d, hoje)) return hora(t);
  if (mesmoDia(d, ontem)) return `Ontem ${hora(t)}`;
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')} ${hora(t)}`;
};
// Arquivos que dá para anexar (o servidor aceita os mesmos, só na conversa).
const TIPOS_ARQUIVO = [
  'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain', 'text/csv', 'application/zip',
];
const MIME_POR_EXT = { pdf: 'application/pdf', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', txt: 'text/plain', csv: 'text/csv', zip: 'application/zip' };
const extDe = (nome) => String(nome || '').split('.').pop().toLowerCase();

// Como a foto, o vídeo ou o áudio pode ser visto por quem recebe. Com limite, o arquivo é apagado do
// servidor quando acabam as vezes (servidor: POST /messages/:id/abrir e /fechar).
const MODOS = [
  { id: 'unica', icon: 'eye-off-outline', titulo: 'Visualização única', sub: 'Abre 1 vez e depois é apagada' },
  { id: 'duas', icon: 'repeat-outline', titulo: 'Visualização em dois tempos', sub: 'Abre 2 vezes e depois é apagada' },
  { id: 'livre', icon: 'infinite-outline', titulo: 'Sem limite', sub: 'Fica na conversa, como sempre' },
];
let ultimoModo = 'livre'; // a última escolha já vem marcada no próximo envio
const NOME = { foto: 'Foto', video: 'Vídeo', audio: 'Áudio', arquivo: 'Arquivo' };
const ICONE = { foto: '📷', video: '🎬', audio: '🎤', arquivo: '📎' };

export default function ChatServidor() {
  const { state, dispatch } = useStore();
  const insets = useSafeAreaInsets();
  const open = state.serverChat;
  const [msgs, setMsgs] = useState([]);
  const [txt, setTxt] = useState('');
  const [busy, setBusy] = useState(false);
  const scroll = useRef(null);
  const me = state.user && state.user.serverId;
  // null = ainda sabendo; true = loja/prestador; false = pessoa (perfil social).
  const [negocio, setNegocio] = useState(null);
  // Quem está do outro lado: foto, nome, *usuário e se está online agora (para o topo da conversa).
  const [perfil, setPerfil] = useState(null);
  useEffect(() => {
    setNegocio(null);
    setPerfil(null);
    if (!open) return;
    api('GET', `/users/${open.userId}`)
      .then((u) => {
        setNegocio(!!(u && (u.negocio || u.kind === 'empresa')));
        setPerfil(u || null);
      })
      .catch(() => setNegocio(null));
  }, [open && open.userId]);

  const load = () => open && api('GET', `/messages/${open.userId}`).then(setMsgs).catch(() => {});
  // Operadora de internet: botões de mandar planos e de auditoria (só se ela vende internet pelo Realyz).
  const [internetOp, setInternetOp] = useState(null);
  useEffect(() => {
    if (open && state.user && (state.user.roles || []).includes('empresa') && internetOp === null) api('GET', '/internet/vendedor').then(setInternetOp).catch(() => setInternetOp(false));
  }, [open && open.userId]);
  // Espaço da conversa (fotos e vídeos): passou do limite, aparece o aviso com a data da limpeza.
  const [espaco, setEspaco] = useState(null);
  const verEspaco = () => open && api('GET', `/conversations/${open.userId}/espaco`).then(setEspaco).catch(() => {});
  useEffect(() => {
    setEspaco(null);
    verEspaco();
  }, [open && open.userId]);
  useEffect(() => {
    if (!open) return setMsgs([]);
    load();
    const stop = connectEvents((e) => {
      if (e.type === 'message' && (e.from === open.userId || (e.data && e.data.from === open.userId))) load();
      // A pessoa abriu a foto/áudio de visualização limitada que eu mandei.
      if (e.type === 'message_vista' && e.data && e.data.with === open.userId) load();
      // A pessoa recebeu ou leu: as pétalas mudam na hora, sem buscar a conversa de novo.
      if (e.type === 'message_status' && e.data && e.data.with === open.userId && Array.isArray(e.data.ids)) {
        const ids = new Set(e.data.ids);
        const campo = e.data.status === 'lida' ? 'readAt' : 'deliveredAt';
        setMsgs((l) => l.map((m) => (ids.has(m.id) ? { ...m, [campo]: m[campo] || e.data.at, deliveredAt: m.deliveredAt || e.data.at } : m)));
      }
    });
    const t = aCada(load, 15000);
    return () => {
      stop();
      t.parar();
    };
  }, [open && open.userId]);
  // Mensagens escritas sem internet (reloginho): aparecem na hora e somem daqui quando chegam no servidor.
  const [, setPendTick] = useState(0);
  useEffect(
    () =>
      onPendentes(() => {
        setPendTick((n) => n + 1);
        if (!open) return;
        const rec = tirarRecusadas(open.userId);
        if (rec.length) Alert.alert('Mensagem não enviada', `${rec[0].erro || 'O Realyz não aceitou a mensagem.'}\n\n"${String(rec[0].text).slice(0, 80)}"`);
        load();
      }),
    [open && open.userId]
  );
  const pend = open ? pendentesCom(open.userId).filter((p) => !msgs.some((m) => m.clientId === p.clientId)) : [];
  const todas = [...msgs, ...pend.map((p) => ({ id: p.clientId, clientId: p.clientId, from: me, text: p.text, at: p.at, pendente: true }))];
  useEffect(() => {
    setTimeout(() => scroll.current && scroll.current.scrollToEnd({ animated: true }), 60);
  }, [todas.length]);

  const grav = useGravador();
  const [enviando, setEnviando] = useState(null); // 'foto' | 'video' | 'audio' enquanto sobe
  const [classificar, setClassificar] = useState(false);
  const [emojis, setEmojis] = useState(false);
  const [escolha, setEscolha] = useState(null); // mídia pronta, esperando escolher como vai: { uri, mime, tipo }
  const [vendo, setVendo] = useState(null); // mídia de visualização limitada aberta agora: { id, url, tipo }
  // Encaminhar uma foto/vídeo/texto para amigos; posição de cada mensagem (para "Mostrar na conversa").
  const [encaminhar, setEncaminhar] = useState(null);
  const posicoes = useRef({});
  const [destaque, setDestaque] = useState(null);
  const [menuMsg, setMenuMsg] = useState(null);
  if (!open) return null;
  const close = () => {
    if (grav.gravando) grav.cancelar();
    dispatch({ type: 'CLOSE_SERVER_CHAT' });
  };
  const amigos = negocio === false;

  // ---------- Ações nas mensagens (modelo do WhatsApp): estrela, encaminhar, apagar, denunciar ----------
  const trocar = (id, patch) => setMsgs((l) => l.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const estrela = (m) => {
    const on = !m.estrela;
    trocar(m.id, { estrela: on });
    api('POST', `/messages/${m.id}/estrela`, { on }).catch(() => trocar(m.id, { estrela: !on }));
    return on;
  };
  const apagar = (m, depois) => {
    const vai = (todos) =>
      api('POST', `/messages/${m.id}/apagar`, { todos })
        .then(() => (todos ? trocar(m.id, { apagada: true, text: '', media: null }) : setMsgs((l) => l.filter((x) => x.id !== m.id)), depois && depois()))
        .catch((e) => Alert.alert('Não foi apagada', e.message || 'Tente de novo.'));
    const itens = [{ label: 'Apagar para mim', icon: 'trash-outline', onPress: () => vai(false) }];
    if (m.from === me && !m.apagada && Date.now() - (m.at || 0) < 2 * 24 * 3600 * 1000) itens.push({ label: 'Apagar para todos', icon: 'trash', perigo: true, onPress: () => vai(true) });
    setMenuMsg({ titulo: 'Apagar mensagem?', texto: m.from === me ? 'Para todos: some para as duas pessoas (até 2 dias depois de enviar).' : 'Ela some só da sua conversa.', itens });
  };
  const denunciar = (m) =>
    Alert.alert('Denunciar mensagem?', `A mensagem vai para a equipe do Realyz analisar junto com o perfil de ${open.name}.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Denunciar',
        style: 'destructive',
        onPress: () => api('POST', `/messages/${m.id}/denunciar`, { reason: 'denúncia na conversa' }).then(() => Alert.alert('Denúncia enviada', 'Obrigado. A equipe do Realyz vai analisar.')).catch((e) => Alert.alert('Não foi enviada', e.message || 'Tente de novo.')),
      },
    ]);
  const mostrarNaConversa = (m) => {
    const y = posicoes.current[m.id];
    if (scroll.current && y != null) scroll.current.scrollTo({ y: Math.max(0, y - 120), animated: true });
    setDestaque(m.id);
    setTimeout(() => setDestaque((d) => (d === m.id ? null : d)), 2200);
  };
  // Fotos e vídeos da conversa (sem os de visualização limitada), para o visualizador e "Todas as mídias".
  const midias = todas.filter((m) => m.media && !m.efemera && !m.apagada && (m.mediaType === 'foto' || m.mediaType === 'video'));
  const abrirMidia = (m) => {
    const items = midias.map((x) => ({ [x.mediaType === 'video' ? 'video' : 'photo']: mediaUrl(x.media), msg: x, estrela: x.estrela, sub: x.text || undefined }));
    const idx = Math.max(0, midias.findIndex((x) => x.id === m.id));
    openMedia(items, idx, {
      todas: true,
      topo: (it) => [
        { label: it.estrela ? 'Tirar a estrela' : 'Marcar com estrela', icon: it.estrela ? 'star' : 'star-outline', cor: it.estrela ? '#F5C331' : '#fff', onPress: (c) => ((it.estrela = estrela({ ...it.msg, estrela: it.estrela })), c.atualizar()) },
        { label: 'Encaminhar', icon: 'arrow-redo-outline', onPress: (c) => (c.fechar(), setEncaminhar({ media: it.msg.media, mediaType: it.msg.mediaType })) },
      ],
      acoes: (it) => [
        { label: 'Mostrar na conversa', icon: 'chatbubble-ellipses-outline', onPress: (c) => (c.fechar(), setTimeout(() => mostrarNaConversa(it.msg), 250)) },
        ...(it.photo ? [{ label: 'Usar como foto do perfil', icon: 'person-circle-outline', onPress: () => Alert.alert('Foto do perfil', 'Usar esta foto no seu perfil?', [{ text: 'Cancelar', style: 'cancel' }, { text: 'Usar', onPress: () => (dispatch({ type: 'SET_MY_PROFILE', profile: { photo: it.photo } }), Alert.alert('Pronto', 'A foto do seu perfil foi trocada.')) }]) }] : []),
        { label: 'Apagar', icon: 'trash-outline', perigo: true, onPress: (c) => (c.fechar(), setTimeout(() => apagar(it.msg), 250)) },
        ...(it.msg.from !== me ? [{ label: `Denunciar ${String(open.name || '').split(' ')[0]}`, icon: 'flag-outline', perigo: true, onPress: () => denunciar(it.msg) }] : []),
      ],
    });
  };
  // ⋮ da conversa: Salvar conversa (arquivo para o celular ou e-mail) e Limpar conversa (só para mim).
  const opcoesConversa = () => {
    const primeiro = String(open.name || '').split(' ')[0] || 'A outra pessoa';
    setMenuMsg({
      titulo: open.name,
      itens: [
        { label: 'Salvar conversa', icon: 'download-outline', onPress: () => salvarConversa(open.userId, open.name) },
        {
          label: 'Limpar conversa',
          icon: 'trash-outline',
          perigo: true,
          onPress: () =>
            Alert.alert('Limpar conversa?', `As mensagens somem só para você. ${primeiro} continua vendo. Quando os dois limpam, a conversa sai do servidor de vez.`, [
              { text: 'Cancelar', style: 'cancel' },
              { text: 'Limpar', style: 'destructive', onPress: () => api('POST', `/conversations/${open.userId}/limpar`).then(() => (load(), verEspaco())).catch((e) => Alert.alert('Não deu para limpar', e.message || 'Tente de novo.')) },
            ]),
        },
      ],
    });
  };
  // Segurar a mensagem: o mesmo menu, para texto, áudio e arquivo também.
  const opcoesMsg = (m) => {
    if (m.pendente || m.apagada) return m.apagada ? apagar(m) : null;
    const itens = [
      { label: m.estrela ? 'Tirar a estrela' : 'Marcar com estrela', icon: m.estrela ? 'star' : 'star-outline', onPress: () => estrela(m) },
      ...(m.media && !m.efemera ? [{ label: 'Encaminhar', icon: 'arrow-redo-outline', onPress: () => setEncaminhar({ media: m.media, mediaType: m.mediaType }) }] : m.text ? [{ label: 'Encaminhar', icon: 'arrow-redo-outline', onPress: () => setEncaminhar({ texto: m.text }) }] : []),
      ...(m.media && !m.efemera && (m.mediaType === 'foto' || m.mediaType === 'video') ? [{ label: 'Abrir com as opções (salvar, compartilhar…)', icon: 'expand-outline', onPress: () => abrirMidia(m) }] : []),
      { label: 'Apagar', icon: 'trash-outline', perigo: true, onPress: () => apagar(m) },
      ...(m.from !== me ? [{ label: 'Denunciar', icon: 'flag-outline', perigo: true, onPress: () => denunciar(m) }] : []),
    ];
    setMenuMsg({ titulo: 'Mensagem', texto: String(m.text || NOME[m.mediaType] || '').slice(0, 120), itens });
  };
  // Foto, vídeo ou áudio: sobe como arquivo privado (só as duas pessoas veem) e vai na mensagem.
  const mandarMidia = async (uri, mime, tipo, modo = 'livre', fileName) => {
    setEnviando(tipo);
    try {
      const url = await uploadMedia(uri, mime, 'privado');
      await api('POST', '/messages', { toId: open.userId, media: url.replace(/^https?:\/\/[^/]+/, ''), mediaType: tipo, text: '', visualizacao: modo, fileName });
      await load();
      verEspaco();
    } catch (e) {
      Alert.alert('Não foi enviado', e.message || 'Tente de novo.');
    } finally {
      setEnviando(null);
    }
  };
  const anexar = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return Alert.alert('Permissão', 'Permita o acesso às fotos e vídeos para enviar.');
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images', 'videos'], quality: 0.85, videoMaxDuration: 120 });
      if (r.canceled || !r.assets || !r.assets[0]) return;
      const a = r.assets[0];
      const video = a.type === 'video';
      const mime = a.mimeType || (video ? 'video/mp4' : /\.png$/i.test(a.uri) ? 'image/png' : 'image/jpeg');
      setEscolha({ uri: a.uri, mime, tipo: video ? 'video' : 'foto' });
    } catch (e) {
      Alert.alert('Enviar foto ou vídeo', 'Não deu para abrir a galeria.');
    }
  };
  // Anexar arquivo (PDF, Word, Excel, PowerPoint, texto, ZIP), até 50 MB.
  const anexarArquivo = async () => {
    try {
      const r = await DocumentPicker.getDocumentAsync({ type: TIPOS_ARQUIVO, copyToCacheDirectory: true, multiple: false });
      if (r.canceled || !r.assets || !r.assets[0]) return;
      const a = r.assets[0];
      const mime = MIME_POR_EXT[extDe(a.name)] || a.mimeType;
      if (!TIPOS_ARQUIVO.includes(mime)) return Alert.alert('Anexar arquivo', 'Envie PDF, Word, Excel, PowerPoint, texto ou ZIP.');
      if (a.size && a.size > 50 * 1024 * 1024) return Alert.alert('Anexar arquivo', 'O arquivo pode ter até 50 MB.');
      mandarMidia(a.uri, mime, 'arquivo', 'livre', a.name);
    } catch (e) {
      Alert.alert('Anexar arquivo', 'Não deu para abrir os arquivos do aparelho.');
    }
  };
  // Botão "+": mais opções de envio.
  const mais = () =>
    Alert.alert('Enviar', undefined, [
      { text: 'Anexar arquivo (PDF, Word…)', onPress: anexarArquivo },
      { text: 'Foto ou vídeo da galeria', onPress: anexar },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  const fotoDoOutro = mediaUrl((perfil && (perfil.photo || perfil.avatar)) || open.photo || null);
  const verPerfil = () => {
    const id = open.userId;
    close();
    setTimeout(() => dispatch({ type: 'OPEN_PROFILE', id }), 250);
  };
  const fotografar = async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return Alert.alert('Permissão', 'Permita a câmera para tirar a foto.');
      const r = await ImagePicker.launchCameraAsync({ quality: 0.85 });
      if (r.canceled || !r.assets || !r.assets[0]) return;
      setEscolha({ uri: r.assets[0].uri, mime: r.assets[0].mimeType || 'image/jpeg', tipo: 'foto' });
    } catch (e) {
      Alert.alert('Câmera', 'Não deu para abrir a câmera.');
    }
  };
  // Áudio: toca uma vez para gravar, de novo para enviar (o X cancela).
  const audio = async () => {
    try {
      if (!grav.gravando) return await grav.iniciar();
      const r = await grav.parar();
      if (r) setEscolha({ uri: r.uri, mime: r.mime, tipo: 'audio' });
    } catch (e) {
      Alert.alert('Áudio', e.message || 'Não deu para usar o microfone.');
    }
  };
  // Ligação (voz) ou chamada de vídeo de verdade, direto entre os aparelhos (src/components/LiveVideo.js).
  // A conversa fecha para a tela da chamada ficar por cima.
  // Quem recebeu abre a mídia de visualização limitada: conta uma vez no servidor.
  const abrirLimitada = async (m) => {
    try {
      const r = await api('POST', `/messages/${m.id}/abrir`);
      setVendo({ id: m.id, url: mediaUrl(r.media), tipo: r.mediaType });
      load();
    } catch (e) {
      Alert.alert('Não abriu', e.message || 'Essa mídia não está mais disponível.');
      load();
    }
  };
  const fecharLimitada = () => {
    const v = vendo;
    setVendo(null);
    if (v) api('POST', `/messages/${v.id}/fechar`).catch(() => {}).then(load);
  };
  const ligar = (kind) => {
    const alvo = { to: open.userId, name: open.name };
    close();
    dispatch({ type: 'START_VIDEO_CALL', ...alvo, kind });
  };
  const meta = (state.chatMeta || {})[open.userId] || {};
  const minhasListas = meta.lists || [];
  const listas = state.chatLists || LISTAS_PADRAO;
  const alternarLista = (id) =>
    dispatch({ type: 'CHAT_META', contactId: open.userId, patch: { lists: minhasListas.includes(id) ? minhasListas.filter((x) => x !== id) : [...minhasListas, id] } });
  const enviar = async () => {
    const t = txt.trim();
    if (!t || busy) return;
    // Como no WhatsApp: a mensagem sai da caixa na hora e aparece na conversa com o reloginho.
    setTxt('');
    setEmojis(false);
    try {
      const r = await enviarMensagem(open.userId, t);
      if (r && r.pendente) return;
      await load();
      // O atendente IA responde em seguida: busca de novo daqui a pouco.
      setTimeout(load, 2500);
      setTimeout(load, 8000);
    } catch (e) {
      setTxt((atual) => atual || t);
      Alert.alert('Mensagem não enviada', e.message);
    }
  };

  return (
    <Modal visible animationType="slide" onRequestClose={close} statusBarTranslucent>
      <KeyboardLift behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.bg }}>
        <View style={[st.head, { paddingTop: insets.top + 10 }]}>
          <TouchableOpacity onPress={close} accessibilityLabel="Voltar" style={{ padding: 4 }}>
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity onPress={verPerfil} style={st.headFoto} accessibilityLabel={`Ver o perfil de ${open.name}`}>
            {/* A foto vem do servidor como /media/...: sem o endereço completo ela não carregava e aparecia o 🙂. */}
            {fotoDoOutro ? <Photo uri={fotoDoOutro} style={st.headFotoImg} fallback={String(open.name || '?').charAt(0).toUpperCase()} /> : <Text style={st.inicial}>{String(open.name || '?').charAt(0).toUpperCase()}</Text>}
            {perfil && perfil.online ? <View style={st.onlineDot} /> : null}
          </TouchableOpacity>
          {/* Tocar no nome (ou na foto) abre o perfil da pessoa. */}
          <TouchableOpacity onPress={verPerfil} activeOpacity={0.7} style={{ flex: 1, marginLeft: 8 }} accessibilityLabel={`Ver o perfil de ${open.name}`}>
            <Text style={st.title} numberOfLines={1}>{open.name}</Text>
            {/* Classificação pequenininha e colorida embaixo do nome; sem classificação, o aviso de sempre. */}
            {perfil && perfil.online ? (
              <Text style={[st.sub, { color: '#1F9D55', fontWeight: '700' }]} numberOfLines={1}>Online agora</Text>
            ) : amigos && minhasListas.length ? (
              <TagLine contactId={open.userId} />
            ) : (
              <Text style={st.sub} numberOfLines={1}>{amigos ? 'Conversa entre amigos · só pessoas verificadas' : 'Conversa protegida pelo Realyz: contato e pagamento sempre por aqui'}</Text>
            )}
          </TouchableOpacity>
          {amigos ? (
            <>
              <TouchableOpacity onPress={() => ligar('audio')} style={st.headBtn} accessibilityLabel={`Ligar para ${open.name}`}>
                <Ionicons name="call-outline" size={20} color={colors.primary} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => ligar('video')} style={st.headBtn} accessibilityLabel={`Chamada de vídeo com ${open.name}`}>
                <Ionicons name="videocam-outline" size={21} color={colors.primary} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setClassificar(true)} style={st.headBtn} accessibilityLabel={`Pôr ${open.name} numa lista`}>
                <Ionicons name={minhasListas.length ? 'pricetag' : 'pricetag-outline'} size={19} color={colors.primary} />
              </TouchableOpacity>
            </>
          ) : null}
          <TouchableOpacity onPress={opcoesConversa} style={st.headBtn} accessibilityLabel="Opções da conversa">
            <Ionicons name="ellipsis-vertical" size={19} color={colors.primary} />
          </TouchableOpacity>
        </View>
        {espaco && espaco.passou ? (
          <TouchableOpacity style={st.avisoEspaco} onPress={() => salvarConversa(open.userId, open.name)} accessibilityLabel="Salvar conversa">
            <Ionicons name="cloud-download-outline" size={18} color={colors.primaryDark} />
            <Text style={st.avisoEspacoT}>
              Esta conversa passou de {espaco.limiteMb} MB de fotos e vídeos.{espaco.limparEm ? ` Em ${new Date(espaco.limparEm).toLocaleDateString('pt-BR')} saem os mais antigos (o texto fica).` : ''} Toque para salvar.
            </Text>
          </TouchableOpacity>
        ) : null}
        <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ padding: 14 }}>
          {/* Topo da conversa: foto grande, nome, *usuário e Ver perfil. */}
          {negocio !== null ? (
            <View style={st.intro}>
              {perfil && perfil.photo ? <Photo uri={perfil.photo} style={st.introFoto} fallback="🙂" /> : <View style={[st.introFoto, { alignItems: 'center', justifyContent: 'center', backgroundColor: '#F6EDD6' }]}><Text style={{ fontSize: 40, fontWeight: '800', color: colors.primaryDark }}>{String(open.name || '?').charAt(0).toUpperCase()}</Text></View>}
              <Text style={st.introNome} numberOfLines={1}>{open.name}</Text>
              {perfil && perfil.username ? <Text style={st.introUser} numberOfLines={1}>*{perfil.username}</Text> : null}
              <TouchableOpacity onPress={verPerfil} style={st.introBtn} accessibilityLabel={`Ver o perfil de ${open.name}`}>
                <Text style={st.introBtnT}>Ver perfil</Text>
              </TouchableOpacity>
            </View>
          ) : null}
          {!todas.length && negocio !== null ? <Text style={st.empty}>{negocio ? 'Mande sua dúvida. A loja responde por aqui.' : `Diga oi para ${String(open.name || '').split(' ')[0]}! 👋`}</Text> : null}
          {todas.map((m, i) => {
            const mine = m.from === me;
            const antes = i > 0 ? todas[i - 1] : null;
            const separa = m.at && (!antes || !antes.at || m.at - antes.at > BLOCO_MIN);
            return (
              <React.Fragment key={m.id}>
              {separa ? <Text style={st.bloco}>{quando(m.at)}</Text> : null}
              <TouchableOpacity
                activeOpacity={0.9}
                delayLongPress={350}
                onLongPress={() => opcoesMsg(m)}
                onLayout={(e) => (posicoes.current[m.id] = e.nativeEvent.layout.y)}
                style={[st.bubble, mine ? st.mine : st.theirs, m.media && m.mediaType !== 'audio' && m.mediaType !== 'arquivo' && { padding: 4 }, destaque === m.id && st.destaque]}
                accessibilityHint="Segure para ver as opções da mensagem"
              >
                {!mine && m.ia ? <Text style={st.ia}>Assistente virtual</Text> : null}
                {m.apagada ? (
                  <Text style={[st.text, { fontStyle: 'italic', opacity: 0.7 }, mine && { color: '#FAF8FF' }]}>🚫 Mensagem apagada</Text>
                ) : m.efemera ? <LimitadaMsg m={m} mine={mine} onAbrir={() => abrirLimitada(m)} /> : m.media ? <MidiaMsg m={m} mine={mine} onTranscrito={load} onAbrir={() => abrirMidia(m)} /> : m.cartao ? <CartaoPlanos cartao={m.cartao} mine={mine} /> : null}
                {/* QR Code do serviço mandado a distância: no lugar do link, o botão Concluir serviço. */}
                {m.text && !m.apagada && lerLinkConcluir(m.text) ? (
                  <>
                    <Text style={[st.text, mine && { color: '#FAF8FF' }]}>{lerLinkConcluir(m.text).texto}</Text>
                    <ConcluirNaMensagem callId={lerLinkConcluir(m.text).callId} token={lerLinkConcluir(m.text).token} mine={mine} />
                  </>
                ) : m.text && !m.apagada ? <Text style={[st.text, mine && { color: '#FAF8FF' }, m.media && { paddingHorizontal: 8, paddingTop: 4 }]}>{m.text}</Text> : null}
                {/* Hora e, nas minhas, as pétalas: enviada, entregue, lida (douradas). */}
                <View style={[st.rodape, m.media && { paddingHorizontal: 8, paddingBottom: 2 }]}>
                  {m.estrela ? <Ionicons name="star" size={11} color={mine ? '#F5C331' : '#C9A227'} style={{ marginRight: 4 }} /> : null}
                  {m.at ? <Text style={[st.hora, mine && { color: 'rgba(251,248,241,0.62)' }]}>{hora(m.at)}</Text> : null}
                  {mine ? <Petalas m={m} style={{ marginLeft: 5 }} /> : null}
                </View>
              </TouchableOpacity>
              </React.Fragment>
            );
          })}
        </ScrollView>
        {emojis ? <EmojiBar onPick={(e) => setTxt((t) => t + e)} style={{ marginHorizontal: 10, marginBottom: 4 }} /> : null}
        {enviando ? <Text style={st.subindo}>Enviando {enviando === 'foto' ? 'a foto' : enviando === 'video' ? 'o vídeo' : enviando === 'arquivo' ? 'o arquivo' : 'o áudio'}…</Text> : null}
        {/* Barra de escrever (modelo das redes): câmera redonda à esquerda; dentro da caixa, microfone,
            galeria, emoji e "+" (anexar arquivo). Com texto escrito, aparece o enviar. */}
        <View style={[st.bar, { paddingBottom: 10 + insets.bottom }]}>
          {grav.gravando ? (
            <View style={[st.caixa2, st.gravando]}>
              <TouchableOpacity onPress={grav.cancelar} accessibilityLabel="Cancelar o áudio" style={{ padding: 4 }}>
                <Ionicons name="close" size={20} color={colors.danger || '#D64545'} />
              </TouchableOpacity>
              <View style={st.recDot} />
              <Text style={{ color: colors.text, fontWeight: '700', flex: 1 }}>Gravando {mmss(grav.segundos)}</Text>
              <TouchableOpacity onPress={audio} disabled={!!enviando} style={[st.send, { backgroundColor: '#D64545', marginLeft: 4 }]} accessibilityLabel="Enviar o áudio">
                <Ionicons name="send" size={18} color="#1A1200" />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={st.caixa2}>
              {amigos ? (
                <TouchableOpacity onPress={Platform.OS === 'web' ? anexar : fotografar} style={st.camBtn} accessibilityLabel={Platform.OS === 'web' ? 'Enviar foto ou vídeo' : 'Tirar foto e enviar'}><Brilho radius={20} />
                  <Ionicons name="camera" size={20} color={colors.onPrimary} />
                </TouchableOpacity>
              ) : null}
              <TextInput value={txt} onChangeText={setTxt} placeholder="Mensagem…" placeholderTextColor={colors.muted} style={st.input2} multiline onSubmitEditing={enviar} />
              {txt.trim() ? (
                <TouchableOpacity onPress={enviar} disabled={busy} style={[st.send, busy && { opacity: 0.5 }]} accessibilityLabel="Enviar">
                  <Ionicons name="send" size={18} color={colors.onPrimary} />
                </TouchableOpacity>
              ) : (
                <>
                  {amigos && podeGravarAudio() ? (
                    <TouchableOpacity onPress={audio} disabled={!!enviando} style={st.tool} accessibilityLabel="Gravar áudio">
                      <Ionicons name="mic-outline" size={23} color={colors.text} />
                    </TouchableOpacity>
                  ) : null}
                  {amigos ? (
                    <TouchableOpacity onPress={anexar} style={st.tool} accessibilityLabel="Enviar foto ou vídeo da galeria">
                      <Ionicons name="image-outline" size={22} color={colors.text} />
                    </TouchableOpacity>
                  ) : null}
                  {internetOp && internetOp.planos && !amigos ? <><EnviarPlanos toId={open.userId} compacto onSent={load} />{internetOp.auditoria ? <IniciarAuditoria clienteId={open.userId} compacto onFim={load} /> : null}</> : null}
                  <EmojiButton open={emojis} onPress={() => setEmojis((v) => !v)} />
                  {amigos ? (
                    <TouchableOpacity onPress={mais} style={st.tool} accessibilityLabel="Mais: anexar arquivo">
                      <Ionicons name="add-circle-outline" size={24} color={colors.text} />
                    </TouchableOpacity>
                  ) : null}
                </>
              )}
            </View>
          )}
        </View>
        <ClassifyModal visible={classificar} contactId={open.userId} name={open.name} onClose={() => setClassificar(false)} />
        <EscolherEnvio
          item={escolha}
          onCancel={() => setEscolha(null)}
          onSend={(modo) => {
            const it = escolha;
            ultimoModo = modo;
            setEscolha(null);
            if (it) mandarMidia(it.uri, it.mime, it.tipo, modo);
          }}
        />
        {vendo ? <VerLimitada item={vendo} onClose={fecharLimitada} /> : null}
        <MenuAcoes menu={menuMsg} onClose={() => setMenuMsg(null)} />
        <EnviarSheet visible={!!encaminhar} onClose={() => setEncaminhar(null)} titulo="Encaminhar" texto={encaminhar && encaminhar.texto} midia={encaminhar && encaminhar.media ? encaminhar : null} />
      </KeyboardLift>
    </Modal>
  );
}

// Antes de enviar a foto, o vídeo ou o áudio: escolher se quem recebe vê 1 vez, 2 vezes ou sem limite.
function EscolherEnvio({ item, onCancel, onSend }) {
  const [modo, setModo] = useState(ultimoModo);
  useEffect(() => {
    if (item) setModo(ultimoModo);
  }, [item]);
  if (!item) return null;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onCancel}>
      <View style={st.fundo}>
        <View style={st.caixa}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
            {item.tipo === 'foto' ? (
              <Photo uri={item.uri} style={{ width: 54, height: 54, borderRadius: 10 }} fallback="📷" />
            ) : (
              <View style={st.previa}>
                <Text style={{ fontSize: 26 }}>{ICONE[item.tipo]}</Text>
              </View>
            )}
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={st.title}>Enviar {item.tipo === 'audio' ? 'o áudio' : item.tipo === 'video' ? 'o vídeo' : 'a foto'}</Text>
              <Text style={st.sub}>Como a pessoa vai poder ver?</Text>
            </View>
          </View>
          {MODOS.map((o) => {
            const on = modo === o.id;
            return (
              <TouchableOpacity key={o.id} onPress={() => setModo(o.id)} style={[st.modo, on && st.modoOn]} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${o.titulo}: ${o.sub}`}>
                <Ionicons name={o.icon} size={22} color={on ? colors.primary : colors.muted} />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14.5 }}>{o.titulo}</Text>
                  <Text style={{ color: colors.muted, fontSize: 12 }}>{o.sub}</Text>
                </View>
                <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={20} color={on ? colors.primary : colors.muted} />
              </TouchableOpacity>
            );
          })}
          <View style={{ flexDirection: 'row', marginTop: 12 }}>
            <TouchableOpacity onPress={onCancel} style={[st.botao, { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.border, marginRight: 8 }]} accessibilityLabel="Cancelar o envio">
              <Text style={{ color: colors.text, fontWeight: '700' }}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => onSend(modo)} style={st.botao} accessibilityLabel="Enviar">
              <Ionicons name="send" size={16} color={colors.onPrimary} />
              <Text style={{ color: colors.onPrimary, fontWeight: '800', marginLeft: 6 }}>Enviar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// Bolha da mídia com limite: o arquivo não vem na conversa. Quem recebe toca para abrir;
// quem mandou vê se já foi aberta.
function LimitadaMsg({ m, mine, onAbrir }) {
  const e = m.efemera;
  const cor = mine ? '#FAF8FF' : colors.text;
  const fraco = mine ? 'rgba(251,248,241,0.7)' : colors.muted;
  const nome = NOME[m.mediaType] || 'Mídia';
  const limite = e.max === 1 ? 'visualização única' : '2 visualizações';
  const acabou = e.restam <= 0;
  const status = mine ? (acabou ? 'Aberta' : e.vistas ? `Aberta ${e.vistas} de ${e.max}` : 'Ainda não aberta') : acabou ? 'Aberta' : e.restam === 1 && e.max === 2 ? 'Toque para ver · última vez' : 'Toque para ver';
  const conteudo = (
    <View style={{ flexDirection: 'row', alignItems: 'center', minWidth: 190 }}>
      <View style={[st.selo, { borderColor: cor }, acabou && { borderStyle: 'dashed', opacity: 0.6 }]}>
        <Text style={{ color: cor, fontWeight: '900', fontSize: 13 }}>{e.max === 1 ? '1' : '2'}</Text>
      </View>
      <View style={{ marginLeft: 10, flexShrink: 1 }}>
        <Text style={{ color: cor, fontWeight: '700', fontSize: 14.5 }}>{ICONE[m.mediaType] || '📎'} {nome} · {limite}</Text>
        <Text style={{ color: fraco, fontSize: 12 }}>{status}</Text>
      </View>
    </View>
  );
  if (mine || acabou) return conteudo;
  return (
    <TouchableOpacity onPress={onAbrir} activeOpacity={0.8} accessibilityLabel={`Ver ${nome.toLowerCase()} de ${limite}`}>
      {conteudo}
    </TouchableOpacity>
  );
}

// Tela da mídia com limite (sem print no Android). Ao fechar, o app avisa o servidor, que apaga o arquivo
// se era a última vez.
function VerLimitada({ item, onClose }) {
  usePrivateScreen(true, 'visualizacao-limitada');
  const insets = useSafeAreaInsets();
  let corpo;
  if (item.tipo === 'audio') corpo = <View style={st.audioVer}><AudioMsg url={item.url} mine /></View>;
  else if (item.tipo === 'video') {
    corpo = Platform.OS === 'web'
      ? React.createElement('video', { src: item.url, controls: true, autoPlay: true, controlsList: 'nodownload', style: { width: '100%', maxHeight: '80vh' } })
      : EV ? <VideoNativo url={item.url} grande /> : <Text style={{ color: '#fff' }}>Não deu para abrir o vídeo aqui.</Text>;
  } else corpo = <Photo uri={item.url} style={{ width: "100%", height: "80%" }} fit="contain" fallback="📷" />;
  return (
    <Modal visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' }}>
        <TouchableOpacity onPress={onClose} style={{ position: 'absolute', top: insets.top + 10, right: 14, padding: 8, zIndex: 2 }} accessibilityLabel="Fechar">
          <Ionicons name="close" size={28} color="#fff" />
        </TouchableOpacity>
        {corpo}
        <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12.5, position: 'absolute', bottom: insets.bottom + 18 }}>Ao fechar, essa visualização acaba.</Text>
      </View>
    </Modal>
  );
}

// Foto, vídeo ou áudio dentro da bolha.
function MidiaMsg({ m, mine, onTranscrito, onAbrir }) {
  const url = mediaUrl(m.media);
  if (m.mediaType === 'audio')
    return (
      <View>
        <AudioMsg url={url} mine={mine} />
        <Transcricao m={m} mine={mine} onTranscrito={onTranscrito} />
      </View>
    );
  if (m.mediaType === 'arquivo') return <ArquivoMsg m={m} mine={mine} />;
  if (m.mediaType === 'video') {
    const ampliar = onAbrir ? (
      <TouchableOpacity onPress={onAbrir} style={st.ampliar} accessibilityLabel="Abrir o vídeo em tela cheia, com as opções">
        <Ionicons name="expand" size={16} color="#fff" />
      </TouchableOpacity>
    ) : null;
    if (Platform.OS === 'web') return <View>{React.createElement('video', { src: url, controls: true, style: { width: 240, maxWidth: '100%', borderRadius: 14, display: 'block' } })}{ampliar}</View>;
    if (EV) return <View><VideoNativo url={url} />{ampliar}</View>;
  }
  return (
    <TouchableOpacity activeOpacity={0.9} onPress={onAbrir || (() => openMedia([{ photo: url }]))} accessibilityLabel="Ver a foto">
      <Photo uri={url} style={{ width: 230, height: 230, borderRadius: 14 }} fallback="📷" />
    </TouchableOpacity>
  );
}
// Arquivo anexado: ícone, nome e tocar para abrir (no celular abre no app de PDF/Word; no site baixa).
function ArquivoMsg({ m, mine }) {
  const nome = m.fileName || 'Arquivo';
  const ext = extDe(nome).toUpperCase().slice(0, 4) || 'ARQ';
  const cor = mine ? '#FAF8FF' : colors.text;
  const abrir = () => abrirArquivoProtegido(String(m.media).replace(/^https?:\/\/[^/]+/, ''), { mime: MIME_POR_EXT[extDe(nome)] || 'application/octet-stream', nome });
  return (
    <TouchableOpacity onPress={abrir} style={st.arquivo} accessibilityLabel={`Abrir o arquivo ${nome}`}>
      <View style={st.arquivoIcone}>
        <Ionicons name="document-text-outline" size={22} color={colors.primaryDark} />
      </View>
      <View style={{ flex: 1, marginLeft: 10, minWidth: 0 }}>
        <Text style={{ color: cor, fontWeight: '700' }} numberOfLines={2}>{nome}</Text>
        <Text style={{ color: mine ? 'rgba(251,248,241,0.7)' : colors.muted, fontSize: 12, marginTop: 1 }}>{ext} · tocar para abrir</Text>
      </View>
    </TouchableOpacity>
  );
}

// "Ver transcrição" embaixo do áudio: mostra o texto do que foi falado. Se ainda não tem, o celular
// transcreve (Android 13+) e guarda para as duas pessoas.
function Transcricao({ m, mine, onTranscrito }) {
  const [aberta, setAberta] = useState(false);
  const [texto, setTexto] = useState(m.transcricao || null);
  const [fazendo, setFazendo] = useState(false);
  useEffect(() => {
    if (m.transcricao) setTexto(m.transcricao);
  }, [m.transcricao]);
  if (m.pendente || String(m.id).startsWith('c_')) return null;
  const cor = mine ? 'rgba(251,248,241,0.85)' : colors.muted;
  const ver = async () => {
    if (aberta) return setAberta(false);
    if (texto) return setAberta(true);
    if (!podeTranscrever()) return Alert.alert('Transcrição', 'A transcrição é feita no app, em celulares Android 13 ou mais novos. Quando alguém transcrever, aparece aqui.');
    setFazendo(true);
    try {
      const t = await transcreverAudio(m.media);
      if (!t) throw new Error('Não deu para entender a fala do áudio.');
      setTexto(t);
      setAberta(true);
      api('POST', `/messages/${m.id}/transcricao`, { text: t }).then(() => onTranscrito && onTranscrito()).catch(() => {});
    } catch (e) {
      Alert.alert('Transcrição', e.message || 'Não deu para transcrever.');
    } finally {
      setFazendo(false);
    }
  };
  return (
    <View style={{ marginTop: 6 }}>
      <TouchableOpacity onPress={ver} disabled={fazendo} accessibilityLabel={aberta ? 'Esconder a transcrição' : 'Ver transcrição do áudio'}>
        <Text style={{ color: cor, fontSize: 13, fontWeight: '700' }}>{fazendo ? 'Transcrevendo…' : aberta ? 'Esconder transcrição' : 'Ver transcrição'}</Text>
      </TouchableOpacity>
      {aberta && texto ? <Text style={{ color: mine ? '#FAF8FF' : colors.text, fontSize: 14, lineHeight: 20, marginTop: 4 }}>{texto}</Text> : null}
    </View>
  );
}

function VideoNativo({ url, grande }) {
  const player = EV.useVideoPlayer({ uri: url }, (p) => {
    p.loop = false;
    if (grande) p.play();
  });
  return <EV.VideoView player={player} style={grande ? { width: '100%', height: '80%' } : { width: 230, height: 300, borderRadius: 14 }} nativeControls contentFit={grande ? 'contain' : 'cover'} />;
}
// Áudio: o mesmo visual no site e no celular (tocar/pausar, barrinha e tempo, nas cores do Realyz).
// No site antes era o player branco do navegador, com o menu de baixar: destoava da conversa.
function AudioMsg({ url, mine }) {
  if (Platform.OS === 'web') return <AudioWeb url={url} mine={mine} />;
  if (!EA) return <Text style={[st.text, mine && { color: '#FAF8FF' }]}>🎤 Áudio</Text>;
  return <AudioNativo url={url} mine={mine} />;
}
// Um áudio de cada vez no site: tocar outro pausa o que estava tocando.
let audioWebAtual = null;
function AudioWeb({ url, mine }) {
  const el = React.useRef(null);
  const [tocando, setTocando] = useState(false);
  const [pos, setPos] = useState(0);
  const [dur, setDur] = useState(0);
  const [largura, setLargura] = useState(1);
  useEffect(() => {
    if (typeof Audio === 'undefined') return undefined;
    const a = new Audio();
    a.preload = 'metadata';
    a.src = url;
    el.current = a;
    const tempo = () => setPos(a.currentTime || 0);
    // Áudio gravado no navegador às vezes vem sem duração (Infinity) até tocar inteiro.
    const duracao = () => isFinite(a.duration) && setDur(a.duration);
    const fim = () => (setTocando(false), setPos(0));
    const play = () => setTocando(true);
    const pause = () => setTocando(false);
    a.addEventListener('timeupdate', tempo);
    a.addEventListener('loadedmetadata', duracao);
    a.addEventListener('durationchange', duracao);
    a.addEventListener('ended', fim);
    a.addEventListener('play', play);
    a.addEventListener('pause', pause);
    return () => {
      a.pause();
      if (audioWebAtual === a) audioWebAtual = null;
      a.removeEventListener('timeupdate', tempo);
      a.removeEventListener('loadedmetadata', duracao);
      a.removeEventListener('durationchange', duracao);
      a.removeEventListener('ended', fim);
      a.removeEventListener('play', play);
      a.removeEventListener('pause', pause);
      a.src = '';
    };
  }, [url]);
  const cor = mine ? '#FAF8FF' : colors.text;
  const toggle = () => {
    const a = el.current;
    if (!a) return;
    if (!a.paused) return a.pause();
    if (audioWebAtual && audioWebAtual !== a) audioWebAtual.pause();
    audioWebAtual = a;
    a.play().catch(() => {});
  };
  const pular = (e) => {
    const a = el.current;
    const x = e && e.nativeEvent && e.nativeEvent.locationX;
    if (!a || !dur || typeof x !== 'number') return;
    a.currentTime = Math.max(0, Math.min(dur, (x / largura) * dur));
    setPos(a.currentTime);
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', minWidth: 190 }}>
      <TouchableOpacity onPress={toggle} accessibilityLabel={tocando ? 'Pausar o áudio' : 'Ouvir o áudio'}>
        <Ionicons name={tocando ? 'pause-circle' : 'play-circle'} size={34} color={cor} />
      </TouchableOpacity>
      <TouchableOpacity activeOpacity={1} onPress={pular} onLayout={(e) => setLargura(e.nativeEvent.layout.width || 1)} style={{ flex: 1, height: 20, justifyContent: 'center', marginHorizontal: 8 }} accessibilityLabel="Pular para um ponto do áudio">
        <View style={{ height: 3, borderRadius: 2, backgroundColor: mine ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.12)' }}>
          <View style={{ width: `${dur ? Math.min(100, (pos / dur) * 100) : 0}%`, height: 3, borderRadius: 2, backgroundColor: cor }} />
        </View>
      </TouchableOpacity>
      <Text style={{ color: cor, fontSize: 12 }}>{mmss(Math.round(tocando || pos ? pos : dur))}</Text>
    </View>
  );
}
function AudioNativo({ url, mine }) {
  const player = EA.useAudioPlayer({ uri: url });
  const status = EA.useAudioPlayerStatus ? EA.useAudioPlayerStatus(player) : null;
  const tocando = !!(status && status.playing);
  const cor = mine ? '#FAF8FF' : colors.text;
  const toggle = () => {
    if (tocando) return player.pause();
    if (status && status.didJustFinish) player.seekTo(0);
    player.play();
  };
  const dur = status && status.duration ? Math.round(status.duration) : 0;
  const pos = status && status.currentTime ? Math.round(status.currentTime) : 0;
  return (
    <TouchableOpacity onPress={toggle} style={{ flexDirection: 'row', alignItems: 'center', minWidth: 160 }} accessibilityLabel={tocando ? 'Pausar o áudio' : 'Ouvir o áudio'}>
      <Ionicons name={tocando ? 'pause-circle' : 'play-circle'} size={34} color={cor} />
      <View style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: mine ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.12)', marginHorizontal: 8 }}>
        <View style={{ width: `${dur ? Math.min(100, (pos / dur) * 100) : 0}%`, height: 3, borderRadius: 2, backgroundColor: cor }} />
      </View>
      <Text style={{ color: cor, fontSize: 12 }}>{mmss(tocando ? pos : dur)}</Text>
    </TouchableOpacity>
  );
}

const st = StyleSheet.create({
  avisoEspaco: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FBF1D6', paddingHorizontal: 14, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: '#F0E4C4' },
  avisoEspacoT: { flex: 1, marginLeft: 8, color: colors.text, fontSize: 12.5, lineHeight: 17 },
  destaque: { borderWidth: 2, borderColor: '#F5C331' },
  ampliar: { position: 'absolute', top: 6, right: 6, width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
  headFoto: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#F6EDD6', alignItems: 'center', justifyContent: 'center', marginLeft: 2 },
  headFotoImg: { width: 38, height: 38, borderRadius: 19 },
  inicial: { color: colors.primaryDark, fontWeight: '800', fontSize: 16 },
  onlineDot: { position: 'absolute', right: 0, bottom: 0, width: 11, height: 11, borderRadius: 6, backgroundColor: '#1F9D55', borderWidth: 2, borderColor: colors.bg },
  intro: { alignItems: 'center', paddingTop: 18, paddingBottom: 22 },
  introFoto: { width: 104, height: 104, borderRadius: 52 },
  introNome: { color: colors.text, fontWeight: '800', fontSize: 21, marginTop: 10 },
  introUser: { color: colors.muted, fontSize: 15, marginTop: 2 },
  introBtn: { marginTop: 12, backgroundColor: colors.cardAlt || '#F3EFFC', borderRadius: 12, paddingHorizontal: 18, paddingVertical: 8 },
  introBtnT: { color: colors.text, fontWeight: '800', fontSize: 14 },
  bloco: { alignSelf: 'center', color: colors.muted, fontSize: 12, fontWeight: '600', marginVertical: 10 },
  caixa2: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', backgroundColor: '#fff', borderRadius: 26, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 5, paddingVertical: 5, minHeight: 52 },
  camBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  input2: { flex: 1, minHeight: 40, maxHeight: 120, paddingHorizontal: 10, paddingVertical: 9, color: colors.text, fontSize: 15 },
  arquivo: { flexDirection: 'row', alignItems: 'center', minWidth: 200, maxWidth: 260 },
  arquivoIcone: { width: 40, height: 40, borderRadius: 10, backgroundColor: '#FFF8E4', borderWidth: 1, borderColor: '#EAD7A4', alignItems: 'center', justifyContent: 'center' },
  headBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', marginLeft: 2 },
  tool: { width: 36, height: 40, alignItems: 'center', justifyContent: 'center' },
  gravando: { flexDirection: 'row', alignItems: 'center' },
  recDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#D64545', marginHorizontal: 8 },
  subindo: { color: colors.muted, fontSize: 12, textAlign: 'center', paddingVertical: 4 },
  fundo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  caixa: { backgroundColor: colors.card, borderRadius: 18, padding: 18, width: '100%', maxWidth: 380 },
  previa: { width: 54, height: 54, borderRadius: 10, backgroundColor: colors.cardAlt || '#F3EEE4', alignItems: 'center', justifyContent: 'center' },
  modo: { flexDirection: 'row', alignItems: 'center', padding: 11, borderRadius: 12, borderWidth: 1, borderColor: colors.border, marginTop: 8 },
  modoOn: { borderColor: colors.primary, backgroundColor: 'rgba(0,0,0,0.03)' },
  botao: { flex: 1, height: 44, borderRadius: 22, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' },
  selo: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  audioVer: { backgroundColor: colors.text, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 12 },
  lista: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.border },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.bg },
  title: { color: colors.text, fontWeight: '800', fontSize: 17 },
  sub: { color: colors.muted, fontSize: 11.5 },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 30 },
  bubble: { maxWidth: '84%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9, marginBottom: 8 },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.text, borderBottomRightRadius: 6 },
  theirs: { alignSelf: 'flex-start', backgroundColor: '#F6EDD6', borderBottomLeftRadius: 6 },
  ia: { color: '#8A6208', fontSize: 11, fontWeight: '800', marginBottom: 2 },
  text: { color: colors.text, fontSize: 15, lineHeight: 21 },
  rodape: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', marginTop: 2 },
  hora: { color: colors.muted, fontSize: 10.5 },
  bar: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bg },
  input: { flex: 1, minHeight: 42, maxHeight: 120, borderRadius: 21, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, paddingVertical: 10, color: colors.text, fontSize: 15 },
  send: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginLeft: 4 },
});
