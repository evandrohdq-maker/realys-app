// Perfil gamer: o cartão do gamer no perfil social (classe Gamer).
// Mostra os jogos (com nick e rank), as plataformas, o estilo/função, quando costuma jogar,
// se está procurando time e se aceita ser contratado (publi na live, coaching, partida, evento).
// O gamer edita em Perfil › Perfil gamer; amigos (e quem pode ver o social) veem no perfil dele.
// Fica salvo na conta junto com o perfil (src/profileSync.js › gamer).
import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Switch, Alert, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text, TextInput } from '../responsive';
import { useStore } from '../store';
import { colors } from '../theme';
import { Chip } from './ui';

export const PLATAFORMAS = ['Celular', 'PC', 'PlayStation', 'Xbox', 'Nintendo Switch'];
export const JOGOS_SUGERIDOS = ['Free Fire', 'Minecraft', 'Roblox', 'Fortnite', 'Valorant', 'League of Legends', 'Counter-Strike', 'EA FC', 'Call of Duty', 'PUBG', 'Clash Royale', 'GTA'];
export const ESTILOS = ['Casual', 'Competitivo', 'Streamer', 'Coach', 'Pro player', 'Narrador'];
export const GAMER_VAZIO = { jogos: [], plataformas: [], estilo: '', horarios: '', procuraTime: false, contratavel: false, cor: 'ouro', emoji: '', status: '', sobre: '' };
// Cores do cartão gamer (claras, nas cores do Realyz). [faixa de cima, destaque]
export const CORES_GAMER = {
  ouro: ['#F3D58A', '#A8843A'], verde: ['#BFE8CC', '#2F9E5B'], azul: ['#C9D9FF', '#3F6FD8'], rosa: ['#FBCAD8', '#D2456E'],
  roxo: ['#DCCBFF', '#7B55D6'], agua: ['#BFEAEE', '#1F8E99'], laranja: ['#FFD3A8', '#D9731A'], lima: ['#DDF0B8', '#5E9B2A'],
};
export const EMOJIS_GAMER = ['🎮', '🔥', '😎', '🏆', '💀', '😴', '🍕', '🎧', '⚡', '🤝', '🎯', '👑', '😂', '🧠', '💪', '🌙'];

// Limpa o que vai para a conta (e o que o servidor devolve para quem vê).
export function gamerLimpo(g) {
  if (!g) return null;
  const s = (x, n) => String(x || '').slice(0, n);
  return {
    jogos: (g.jogos || []).filter((j) => j && j.nome).slice(0, 12).map((j) => ({ nome: s(j.nome, 40), nick: s(j.nick, 30), rank: s(j.rank, 30) })),
    plataformas: (g.plataformas || []).filter((p) => PLATAFORMAS.includes(p)),
    estilo: ESTILOS.includes(g.estilo) ? g.estilo : '',
    horarios: s(g.horarios, 60),
    procuraTime: !!g.procuraTime,
    contratavel: !!g.contratavel,
    cor: CORES_GAMER[g.cor] ? g.cor : 'ouro',
    emoji: EMOJIS_GAMER.includes(g.emoji) ? g.emoji : '',
    status: s(g.status, 60),
    sobre: s(g.sobre, 190),
  };
}

// Cartão gamer no estilo do Discord, em cores claras: faixa colorida, foto com bolinha de status,
// balãozinho com o emoji e a frase do dia, nome e @, selos (estilo, plataformas, procurando time),
// "Sobre mim", jogos e, se estiver numa sala de voz, o cartão "Na voz".
const ICONE_PLAT = { Celular: 'phone-portrait-outline', PC: 'desktop-outline', PlayStation: 'logo-playstation', Xbox: 'logo-xbox', 'Nintendo Switch': 'game-controller-outline' };
export function CartaoGamer({ g, nome, usuario, foto, online = true, naVoz, acoes, compacto }) {
  const x = gamerLimpo(g) || gamerLimpo(GAMER_VAZIO);
  const [faixa, forte] = CORES_GAMER[x.cor] || CORES_GAMER.ouro;
  const ini = String(nome || '?').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return (
    <View style={cg.card}>
      <View style={[cg.faixa, { backgroundColor: faixa }]} />
      <View style={cg.topo}>
        <View style={[cg.fotoBorda]}>
          {foto ? (
            <Image source={{ uri: foto }} style={cg.foto} />
          ) : (
            <View style={[cg.foto, { backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }]}>
              <Text style={{ color: forte, fontWeight: '900', fontSize: 30 }}>{ini}</Text>
            </View>
          )}
          <View style={[cg.bolinha, { backgroundColor: online ? '#2FB463' : '#B7B1A6' }]} />
        </View>
        {x.emoji || x.status ? (
          <View style={cg.balao}>
            <Text style={cg.balaoTxt} numberOfLines={2}>{x.emoji ? `${x.emoji} ` : ''}{x.status}</Text>
          </View>
        ) : null}
      </View>
      <View style={{ paddingHorizontal: 14, paddingBottom: 14 }}>
        <Text style={cg.nome} numberOfLines={1}>{nome}</Text>
        {usuario ? <Text style={cg.usuario} numberOfLines={1}>@{usuario}</Text> : null}
        <View style={cg.selos}>
          {x.estilo ? <Text style={[cg.selo, { color: forte, borderColor: forte }]}>{x.estilo}</Text> : null}
          {x.plataformas.map((p) => (
            <View key={p} style={[cg.seloIcone, { borderColor: faixa }]} accessibilityLabel={p}>
              <Ionicons name={ICONE_PLAT[p] || 'game-controller-outline'} size={14} color={forte} />
            </View>
          ))}
          {x.procuraTime ? <Text style={[cg.selo, { color: '#2F9E5B', borderColor: '#2F9E5B' }]}>Procurando time</Text> : null}
        </View>
        {x.sobre ? (
          <View style={cg.bloco}>
            <Text style={cg.blocoTit}>Sobre mim</Text>
            <Text style={cg.txt}>{x.sobre}</Text>
          </View>
        ) : null}
        {naVoz ? (
          <View style={cg.bloco}>
            <Text style={cg.blocoTit}>Na voz</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="volume-high" size={16} color="#2FB463" />
              <Text style={[cg.txt, { fontWeight: '800', marginLeft: 6 }]} numberOfLines={1}>{naVoz}</Text>
            </View>
          </View>
        ) : null}
        {!compacto && x.jogos.length ? (
          <View style={cg.bloco}>
            <Text style={cg.blocoTit}>Jogos</Text>
            {x.jogos.map((j) => (
              <Text key={j.nome} style={cg.txt} numberOfLines={1}>🎮 <Text style={{ fontWeight: '800' }}>{j.nome}</Text>{j.nick ? ` · ${j.nick}` : ''}{j.rank ? ` · ${j.rank}` : ''}</Text>
            ))}
          </View>
        ) : null}
        {acoes || null}
      </View>
    </View>
  );
}

// Visual do cartão (cor, emoji e frase do dia, sobre mim), com a prévia em cima.
export function VisualGamer({ nome, usuario, foto }) {
  const { state, dispatch } = useStore();
  const g = { ...GAMER_VAZIO, ...(state.gamer || {}) };
  const set = (patch) => dispatch({ type: 'SET_GAMER', gamer: patch });
  return (
    <View>
      <CartaoGamer g={g} nome={nome} usuario={usuario} foto={foto} compacto />
      <Text style={st.h}>Cor do cartão</Text>
      <View style={st.wrap}>
        {Object.entries(CORES_GAMER).map(([k, [f, forte]]) => (
          <TouchableOpacity key={k} onPress={() => set({ cor: k })} style={[cg.corBola, { backgroundColor: f, borderColor: g.cor === k ? forte : 'transparent' }]} accessibilityLabel={`Cor ${k}`}>
            {g.cor === k ? <Ionicons name="checkmark" size={16} color={forte} /> : null}
          </TouchableOpacity>
        ))}
      </View>
      <Text style={st.h}>Emoji e frase do dia</Text>
      <View style={st.wrap}>
        {EMOJIS_GAMER.map((e) => (
          <TouchableOpacity key={e} onPress={() => set({ emoji: g.emoji === e ? '' : e })} style={[cg.emojiBtn, g.emoji === e && { borderColor: colors.primary, backgroundColor: '#FBF6EA' }]}>
            <Text style={{ fontSize: 20 }}>{e}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <TextInput style={[st.input, { marginTop: 6 }]} value={g.status} onChangeText={(t) => set({ status: t.slice(0, 60) })} placeholder="Ex.: Subindo de elo hoje" placeholderTextColor={colors.muted} />
      <Text style={st.h}>Sobre mim</Text>
      <TextInput style={[st.input, { minHeight: 70, textAlignVertical: 'top' }]} multiline value={g.sobre} onChangeText={(t) => set({ sobre: t.slice(0, 190) })} placeholder="Conte quem você é como jogador" placeholderTextColor={colors.muted} />
      <Text style={st.small}>{(g.sobre || '').length}/190</Text>
    </View>
  );
}

// Editor (Perfil › Perfil gamer).
export function GamerPanel({ navigate }) {
  const { state, dispatch } = useStore();
  const g = { ...GAMER_VAZIO, ...(state.gamer || {}) };
  const [novo, setNovo] = useState('');
  const set = (patch) => dispatch({ type: 'SET_GAMER', gamer: patch });
  const temJogo = (n) => g.jogos.some((j) => j.nome.toLowerCase() === n.toLowerCase());
  const addJogo = (n) => {
    const nome = String(n || '').trim();
    if (!nome) return;
    if (temJogo(nome)) return;
    if (g.jogos.length >= 12) return Alert.alert('Jogos', 'Até 12 jogos no perfil.');
    set({ jogos: [...g.jogos, { nome, nick: '', rank: '' }] });
    setNovo('');
  };
  const upJogo = (i, patch) => set({ jogos: g.jogos.map((j, k) => (k === i ? { ...j, ...patch } : j)) });
  const tirar = (i) => set({ jogos: g.jogos.filter((_, k) => k !== i) });
  const toggleP = (p) => set({ plataformas: g.plataformas.includes(p) ? g.plataformas.filter((x) => x !== p) : [...g.plataformas, p] });

  const mp = state.myProfile || {};
  return (
    <View>
      <VisualGamer nome={(state.user && state.user.name) || 'Você'} usuario={(mp.handle || '').replace(/^@/, '')} foto={mp.photo || null} />
      <Text style={st.h}>Seus jogos</Text>
      {g.jogos.map((j, i) => (
        <View key={j.nome} style={st.jogo}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="game-controller-outline" size={16} color={colors.primary} />
            <Text style={st.jogoNome} numberOfLines={1}>{j.nome}</Text>
            <TouchableOpacity onPress={() => tirar(i)} accessibilityLabel={`Tirar ${j.nome}`}>
              <Ionicons name="close" size={18} color={colors.muted} />
            </TouchableOpacity>
          </View>
          <View style={{ flexDirection: 'row', marginTop: 6 }}>
            <TextInput style={[st.input, { flex: 1, marginRight: 6 }]} value={j.nick} onChangeText={(t) => upJogo(i, { nick: t })} placeholder="Nick no jogo" placeholderTextColor={colors.muted} />
            <TextInput style={[st.input, { flex: 1 }]} value={j.rank} onChangeText={(t) => upJogo(i, { rank: t })} placeholder="Rank / elo" placeholderTextColor={colors.muted} />
          </View>
        </View>
      ))}
      <View style={st.wrap}>
        {JOGOS_SUGERIDOS.filter((n) => !temJogo(n)).slice(0, 8).map((n) => (
          <View key={n} style={st.chipBox}>
            <Chip label={`+ ${n}`} onPress={() => addJogo(n)} />
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <TextInput style={[st.input, { flex: 1 }]} value={novo} onChangeText={setNovo} onSubmitEditing={() => addJogo(novo)} placeholder="Outro jogo" placeholderTextColor={colors.muted} />
        <TouchableOpacity onPress={() => addJogo(novo)} style={{ padding: 8 }} accessibilityLabel="Adicionar jogo">
          <Ionicons name="add-circle" size={26} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <Text style={st.h}>Onde você joga</Text>
      <View style={st.wrap}>
        {PLATAFORMAS.map((p) => (
          <View key={p} style={st.chipBox}>
            <Chip label={p} active={g.plataformas.includes(p)} onPress={() => toggleP(p)} />
          </View>
        ))}
      </View>

      <Text style={st.h}>Seu estilo</Text>
      <View style={st.wrap}>
        {ESTILOS.map((e) => (
          <View key={e} style={st.chipBox}>
            <Chip label={e} active={g.estilo === e} onPress={() => set({ estilo: g.estilo === e ? '' : e })} />
          </View>
        ))}
      </View>

      <Text style={st.h}>Quando costuma jogar</Text>
      <TextInput style={st.input} value={g.horarios} onChangeText={(t) => set({ horarios: t })} placeholder="Ex.: noites e fim de semana" placeholderTextColor={colors.muted} />

      <View style={st.row}>
        <Text style={st.rowText}>Procurando time</Text>
        <Switch value={g.procuraTime} onValueChange={(v) => set({ procuraTime: v })} />
      </View>
      <View style={st.row}>
        <Text style={st.rowText}>Aceito ser contratado (publi, coaching, partida, evento)</Text>
        <Switch value={g.contratavel} onValueChange={(v) => set({ contratavel: v })} />
      </View>
      {g.contratavel ? <Text style={st.small}>Para receber pedidos pelo Realyz, faça o cadastro de prestador no segmento Gamer, com os seus preços.</Text> : null}

      <View style={[st.wrap, { marginTop: 10 }]}>
        <TouchableOpacity style={st.link} onPress={() => navigate && navigate({ tab: 'arena' })} accessibilityLabel="Abrir a Arena Gamer">
          <Ionicons name="headset-outline" size={16} color={colors.primary} />
          <Text style={st.linkText}>Arena Gamer</Text>
        </TouchableOpacity>
        <TouchableOpacity style={st.link} onPress={() => navigate && navigate({ tab: 'home', top: 'lives', live: 'gamers' })} accessibilityLabel="Transmissões de gamers">
          <Ionicons name="videocam-outline" size={16} color={colors.primary} />
          <Text style={st.linkText}>Transmissões de gamers</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// Cartão que os outros veem no perfil.
export function GamerCard({ g }) {
  const x = gamerLimpo(g);
  if (!x || (!x.jogos.length && !x.plataformas.length && !x.estilo)) return null;
  return (
    <View style={st.card}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
        <Ionicons name="game-controller" size={18} color="#7B6CF6" />
        <Text style={[st.h, { marginTop: 0, marginLeft: 6, flex: 1 }]}>Gamer{x.estilo ? ` · ${x.estilo}` : ''}</Text>
        {x.procuraTime ? <Text style={st.tag}>Procurando time</Text> : null}
      </View>
      {x.jogos.map((j) => (
        <Text key={j.nome} style={st.linha} numberOfLines={1}>
          🎮 <Text style={{ fontWeight: '800', color: colors.text }}>{j.nome}</Text>{j.nick ? ` · ${j.nick}` : ''}{j.rank ? ` · ${j.rank}` : ''}
        </Text>
      ))}
      {x.plataformas.length ? <Text style={st.small}>Joga em: {x.plataformas.join(', ')}</Text> : null}
      {x.horarios ? <Text style={st.small}>Costuma jogar: {x.horarios}</Text> : null}
      {x.contratavel ? <Text style={[st.small, { color: '#7B6CF6', fontWeight: '700' }]}>Aceita publi, coaching e partidas pelo Realyz</Text> : null}
    </View>
  );
}

const st = StyleSheet.create({
  h: { color: colors.text, fontWeight: '800', fontSize: 15, marginTop: 12, marginBottom: 6 },
  jogo: { backgroundColor: '#fff', borderRadius: 12, padding: 10, marginBottom: 8, borderWidth: 1, borderColor: colors.border },
  jogoNome: { color: colors.text, fontWeight: '800', marginLeft: 6, flex: 1 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, color: colors.text, backgroundColor: '#fff' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  chipBox: { marginRight: 6, marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  rowText: { color: colors.text, flex: 1, marginRight: 8 },
  small: { color: colors.muted, fontSize: 12.5, marginTop: 4 },
  link: { flexDirection: 'row', alignItems: 'center', marginRight: 16, marginBottom: 6, paddingVertical: 4 },
  linkText: { color: colors.primaryDark, fontWeight: '700', marginLeft: 5 },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 12, marginTop: 14, borderWidth: 1, borderColor: '#E4E0FF' },
  tag: { color: '#2E8B57', fontWeight: '800', fontSize: 11.5 },
  linha: { color: colors.muted, marginBottom: 3 },
});

const cg = StyleSheet.create({
  card: { backgroundColor: '#FFFFFF', borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: '#EDE8DA' },
  faixa: { height: 78 },
  topo: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 14, marginTop: -44 },
  fotoBorda: { width: 88, height: 88, borderRadius: 44, backgroundColor: '#fff', padding: 4 },
  foto: { width: 80, height: 80, borderRadius: 40 },
  bolinha: { position: 'absolute', right: 4, bottom: 6, width: 20, height: 20, borderRadius: 10, borderWidth: 4, borderColor: '#fff' },
  balao: { flex: 1, marginLeft: 8, marginBottom: 30, backgroundColor: '#fff', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 7, borderWidth: 1, borderColor: '#EDE8DA', elevation: 2, shadowColor: '#8A6208', shadowOpacity: 0.12, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  balaoTxt: { color: '#1B1B1F', fontSize: 13 },
  nome: { color: '#1B1B1F', fontSize: 20, fontWeight: '900', marginTop: 6 },
  usuario: { color: '#7A7468', fontSize: 13 },
  selos: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginTop: 8 },
  selo: { fontSize: 11.5, fontWeight: '800', borderWidth: 1.5, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2, marginRight: 6, marginBottom: 6, overflow: 'hidden' },
  seloIcone: { width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginRight: 6, marginBottom: 6, backgroundColor: '#fff' },
  bloco: { backgroundColor: '#FAF8FF', borderRadius: 12, padding: 10, marginTop: 10 },
  blocoTit: { color: '#7A7468', fontSize: 11.5, fontWeight: '800', marginBottom: 4 },
  txt: { color: '#1B1B1F', fontSize: 13.5, marginBottom: 2 },
  corBola: { width: 36, height: 36, borderRadius: 18, borderWidth: 3, marginRight: 8, marginBottom: 8, alignItems: 'center', justifyContent: 'center' },
  emojiBtn: { width: 40, height: 40, borderRadius: 12, borderWidth: 1.5, borderColor: '#EDE8DA', alignItems: 'center', justifyContent: 'center', marginRight: 6, marginBottom: 6, backgroundColor: '#fff' },
});
