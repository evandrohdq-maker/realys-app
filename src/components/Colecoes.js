// Salvos em coleções, como no Instagram. Só o dono vê.
// - O toque no marcador (post do Início ou Reel) já salva e abre "Guardar na coleção".
//   No post do Início, essa janela também tem "Expor no meu mural".
// - Perfil › Salvos: "Todos" e as coleções da pessoa (criar, renomear, apagar), com os itens em grade.
// Itens das coleções: 'reel:ID' ou 'post:ID'. Apagar uma coleção não tira os itens dos Salvos.
import React, { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Modal, ScrollView, Alert, Image as RNImage } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, TextInput } from '../responsive';
import { KeyboardLift } from '../keyboard';
import { useStore } from '../store';
import { colors } from '../theme';
import { openMedia } from './MediaViewer';
import Brilho from './Brilho';

const chave = (alvo) => `${alvo.kind}:${alvo.id}`;
const ehUrl = (x) => typeof x === 'string' && /^(https?:|\/media\/|file:|content:|data:|blob:)/.test(x) ? x : null;

// O que guardar de um post para mostrar nos Salvos (pouca coisa: o resto continua no post original).
export function postParaSalvar(p) {
  return { id: p.serverId || p.id, author: p.author || '', text: String(p.text || '').slice(0, 300), image: ehUrl(p.image), video: ehUrl(p.video) };
}

// alvo = { kind: 'post' | 'reel', id, data } — data é o que vai para savedPosts / savedReels.
export function salvarAlvo(dispatch, alvo, on) {
  if (alvo.kind === 'reel') dispatch({ type: 'SAVE_REEL', reel: { ...alvo.data, id: alvo.id }, on });
  else dispatch({ type: 'SAVE_POST', post: { ...alvo.data, id: alvo.id }, on });
}

export function estaSalvo(state, alvo) {
  if (!alvo) return false;
  return !!(alvo.kind === 'reel' ? state.savedReels || {} : state.savedPosts || {})[alvo.id];
}

// Tela por cima: "Salvar em coleção". Ao abrir, o item já fica salvo (como no Instagram).
// mural (opcional) = { on, onToggle, meu } — mostra a opção "Expor no meu mural" (posts do Início).
export function SalvarEmColecao({ alvo, onClose, mural }) {
  const { state, dispatch } = useStore();
  const insets = useSafeAreaInsets();
  const [nova, setNova] = useState('');
  const [criando, setCriando] = useState(false);
  useEffect(() => {
    if (alvo && !estaSalvo(state, alvo)) salvarAlvo(dispatch, alvo, true);
    setNova('');
    setCriando(false);
  }, [alvo && chave(alvo)]);
  if (!alvo) return null;
  const k = chave(alvo);
  const salvo = estaSalvo(state, alvo);
  const cols = state.colecoes || [];
  const criar = () => {
    const nome = nova.trim();
    if (!nome) return;
    if (cols.some((c) => c.nome.toLowerCase() === nome.toLowerCase())) return Alert.alert('Coleção', 'Você já tem uma coleção com esse nome.');
    if (!salvo) salvarAlvo(dispatch, alvo, true);
    dispatch({ type: 'COLECAO_NOVA', nome, item: k });
    setNova('');
    setCriando(false);
  };
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardLift style={{ flex: 1 }}>
        <View style={st.back}>
          <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={onClose} />
          <View style={[st.sheet, { paddingBottom: 16 + insets.bottom, maxHeight: '85%', width: '100%', maxWidth: 520, alignSelf: 'center', backgroundColor: colors.card }]}>
            <View style={st.grip} />
            <View style={st.headRow}>
              <Text style={[st.title, { marginLeft: 0 }]} numberOfLines={1}>Guardar na coleção</Text>
              <TouchableOpacity onPress={() => setCriando(true)} style={st.novaBtn} accessibilityRole="button" accessibilityLabel="Nova coleção">
                <Text style={st.novaT}>Nova coleção</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={{ flexShrink: 1 }} keyboardShouldPersistTaps="handled">
              {/* Salvos: todo post guardado fica aqui. Tocar tira ou põe de volta. */}
              <TouchableOpacity style={st.row} onPress={() => salvarAlvo(dispatch, alvo, !salvo)} accessibilityLabel={salvo ? 'Tirar dos salvos' : 'Salvar'} accessibilityState={{ checked: salvo }}>
                <Capa itens={[k]} state={state} size={48} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={st.rowT}>Salvos</Text>
                  <Text style={st.rowS}>Só você vê</Text>
                </View>
                <Ionicons name={salvo ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={salvo ? colors.primary : colors.muted} />
              </TouchableOpacity>
              {cols.map((c) => {
                const on = c.itens.includes(k);
                return (
                  <TouchableOpacity
                    key={c.id}
                    style={st.row}
                    onPress={() => (salvo || salvarAlvo(dispatch, alvo, true), dispatch({ type: 'COLECAO_ITEM', colId: c.id, item: k }))}
                    accessibilityLabel={`${on ? 'Tirar de' : 'Pôr em'} ${c.nome}`}
                    accessibilityState={{ checked: on }}
                  >
                    <Capa itens={c.itens} state={state} size={44} />
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={st.rowT} numberOfLines={1}>{c.nome}</Text>
                      <Text style={st.rowS}>{c.itens.length} {c.itens.length === 1 ? 'item' : 'itens'}</Text>
                    </View>
                    <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={on ? colors.primary : colors.muted} />
                  </TouchableOpacity>
                );
              })}
              {criando ? (
                <View style={st.novaRow}>
                  <TextInput
                    value={nova}
                    onChangeText={setNova}
                    placeholder="Nome da coleção (ex.: Tatuagens)"
                    placeholderTextColor={colors.muted}
                    style={st.input}
                    maxLength={30}
                    autoFocus
                    returnKeyType="done"
                    onSubmitEditing={criar}
                  />
                  <TouchableOpacity onPress={criar} style={[st.okBtn, !nova.trim() && { opacity: 0.4 }]} disabled={!nova.trim()} accessibilityLabel="Criar coleção"><Brilho radius={12} />
                    <Text style={st.okT}>Criar</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
              {mural ? (
                <TouchableOpacity
                  style={[st.row, st.muralRow]}
                  onPress={mural.onToggle}
                  accessibilityLabel={mural.meu ? 'Expor no meu mural, na vitrine ou nos destaques' : mural.on ? 'Tirar do meu mural' : 'Expor no meu mural'}
                  accessibilityState={{ checked: !!mural.on }}
                >
                  <View style={[st.capa, { width: 44, height: 44 }, st.muralIco]}>
                    <Ionicons name="pin" size={20} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={st.rowT}>Expor no meu mural</Text>
                    <Text style={st.rowS}>{mural.meu ? 'Escolha: mural, vitrine ou destaques' : mural.on ? 'Aparece no seu perfil para os outros' : 'Mostra no seu perfil para os outros verem'}</Text>
                  </View>
                  {mural.meu ? <Ionicons name="chevron-forward" size={20} color={colors.muted} /> : <Ionicons name={mural.on ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={mural.on ? colors.primary : colors.muted} />}
                </TouchableOpacity>
              ) : null}
              {!cols.length && !criando ? (
                <View style={st.convite}>
                  <Ionicons name="bookmark-outline" size={44} color={colors.primaryDark} />
                  <Text style={st.conviteT}>Organize do seu jeito</Text>
                  <Text style={st.conviteS}>Junte posts parecidos numa coleção, como Receitas, Músicas ou Viagens.</Text>
                  <TouchableOpacity onPress={() => setCriando(true)} style={st.conviteBtn} accessibilityRole="button" accessibilityLabel="Começar uma coleção"><Brilho radius={14} />
                    <Text style={st.conviteBtnT}>Começar uma coleção</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
            </ScrollView>

            <View style={[st.footer, { justifyContent: 'flex-end' }]}>
              <TouchableOpacity onPress={onClose} style={st.pronto} accessibilityLabel="Pronto">
                <Text style={st.prontoT}>Pronto</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </KeyboardLift>
    </Modal>
  );
}

// Junta reels e posts salvos numa lista só (mais recentes primeiro).
function useSalvos() {
  const { state } = useStore();
  return useMemo(() => {
    const ads = require('../adsData');
    const todosReels = [...(state.myReels || []), ...ads.COMMUNITY_CLIPS, ...ads.SHOP_CLIPS, ...ads.FOOD_CLIPS, ...ads.MERCADO_CLIPS, ...ads.SERVICE_CLIPS, ...ads.NEGOCIO_CLIPS];
    const reels = Object.values(state.savedReels || {}).map((x) => {
      const r = todosReels.find((y) => y.id === x.id) || x;
      return { k: 'reel:' + x.id, kind: 'reel', at: x.at || 0, reel: r, poster: r.poster, title: r.title };
    }).filter((x) => x.reel.video || x.reel.poster);
    const posts = Object.values(state.savedPosts || {}).map((p) => ({ k: 'post:' + p.id, kind: 'post', at: p.at || 0, post: p, poster: p.image, title: p.text || p.author }));
    return [...reels, ...posts].sort((a, b) => b.at - a.at);
  }, [state.savedReels, state.savedPosts, state.myReels]);
}

// Capa da coleção: a imagem do item mais recente que tiver foto.
function Capa({ itens, state, size = 64, lista }) {
  let poster = null;
  for (const k of itens || []) {
    const [kind, ...rest] = k.split(':');
    const id = rest.join(':');
    if (lista) {
      const it = lista.find((x) => x.k === k);
      if (it && it.poster) { poster = it.poster; break; }
    } else {
      const x = kind === 'reel' ? (state.savedReels || {})[id] : (state.savedPosts || {})[id];
      if (x && (x.poster || x.image)) { poster = x.poster || x.image; break; }
    }
  }
  return (
    <View style={[st.capa, { width: size, height: size }]}>
      {poster ? (typeof poster === 'string' ? <RNImage source={{ uri: poster }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : <RNImage source={poster} style={StyleSheet.absoluteFill} resizeMode="cover" />) : <Ionicons name="bookmark-outline" size={size / 2.6} color={colors.primary} />}
    </View>
  );
}

// Perfil › Salvos: Todos + coleções, com a grade dos itens.
export function SalvosComColecoes() {
  const { state, dispatch } = useStore();
  const insets = useSafeAreaInsets();
  const { ReelsViewer } = require('./Reels');
  const lista = useSalvos();
  const cols = state.colecoes || [];
  const [aba, setAba] = useState('todos');
  const [abrirReel, setAbrirReel] = useState(null);
  const [alvo, setAlvo] = useState(null); // item para "Salvar em coleção"
  const [editar, setEditar] = useState(null); // { id, nome } renomear | { novo: true, nome }
  // Menu de opções próprio (o Alert do site só mostra OK/Cancelar e escolheria a última opção).
  const [menu, setMenu] = useState(null); // { titulo, acoes: [{ text, onPress, danger }] }
  const atual = cols.find((c) => c.id === aba);
  useEffect(() => {
    if (aba !== 'todos' && !atual) setAba('todos');
  }, [aba, atual]);
  const itens = atual ? atual.itens.map((k) => lista.find((x) => x.k === k)).filter(Boolean) : lista;
  const reelsDaGrade = itens.filter((x) => x.kind === 'reel').map((x) => x.reel);

  if (!lista.length && !cols.length) {
    return <Text style={st.small}>Toque no marcador de um post ou Reel para salvar e escolher a coleção. Ficam aqui, só para você.</Text>;
  }

  const abrir = (x) => {
    if (x.kind === 'reel') return setAbrirReel(reelsDaGrade.findIndex((r) => r.id === x.reel.id));
    const p = x.post;
    if (p.image || p.video) return openMedia([{ photo: p.video ? null : p.image, video: p.video || null, caption: [p.author, p.text].filter(Boolean).join(' · ') }], 0);
    Alert.alert(p.author || 'Post salvo', p.text || '');
  };
  const opcoes = (x) => {
    const alvoX = x.kind === 'reel' ? { kind: 'reel', id: x.reel.id, data: state.savedReels[x.reel.id] } : { kind: 'post', id: x.post.id, data: x.post };
    const acoes = [{ text: 'Salvar em coleção…', icon: 'albums-outline', onPress: () => setAlvo(alvoX) }];
    if (atual) acoes.push({ text: `Tirar de "${atual.nome}"`, icon: 'remove-circle-outline', onPress: () => dispatch({ type: 'COLECAO_ITEM', colId: atual.id, item: x.k, on: false }) });
    acoes.push({ text: 'Tirar dos salvos', icon: 'bookmark-outline', danger: true, onPress: () => salvarAlvo(dispatch, alvoX, false) });
    setMenu({ titulo: x.title ? String(x.title).slice(0, 60) : 'Salvo', acoes });
  };
  const opcoesColecao = (c) =>
    setMenu({
      titulo: c.nome,
      acoes: [
        { text: 'Renomear', icon: 'create-outline', onPress: () => setEditar({ id: c.id, nome: c.nome }) },
        {
          text: 'Apagar coleção',
          icon: 'trash-outline',
          danger: true,
          onPress: () =>
            Alert.alert('Apagar coleção?', `"${c.nome}" some, mas os itens continuam nos seus Salvos.`, [
              { text: 'Cancelar', style: 'cancel' },
              { text: 'Apagar', style: 'destructive', onPress: () => dispatch({ type: 'COLECAO_APAGAR', colId: c.id }) },
            ]),
        },
      ],
    });
  const confirmarEdicao = () => {
    const nome = String((editar && editar.nome) || '').trim();
    if (!nome) return;
    if (cols.some((c) => c.id !== editar.id && c.nome.toLowerCase() === nome.toLowerCase())) return Alert.alert('Coleção', 'Você já tem uma coleção com esse nome.');
    if (editar.novo) {
      const id = 'col' + Date.now();
      dispatch({ type: 'COLECAO_NOVA', id, nome });
      setAba(id);
    } else dispatch({ type: 'COLECAO_RENOMEAR', colId: editar.id, nome });
    setEditar(null);
  };

  return (
    <View>
      {/* Coleções: Todos primeiro; segurar uma coleção abre renomear e apagar. */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 10 }}>
        <TouchableOpacity style={st.col} onPress={() => setAba('todos')} accessibilityLabel="Todos os salvos" accessibilityState={{ selected: aba === 'todos' }}>
          <View style={aba === 'todos' && st.colOn}>
            <Capa itens={lista.map((x) => x.k)} lista={lista} size={64} />
          </View>
          <Text style={[st.colT, aba === 'todos' && st.colTOn]} numberOfLines={1}>Todos</Text>
          <Text style={st.colS}>{lista.length}</Text>
        </TouchableOpacity>
        {cols.map((c) => (
          <TouchableOpacity key={c.id} style={st.col} onPress={() => setAba(c.id)} onLongPress={() => opcoesColecao(c)} delayLongPress={350} accessibilityLabel={`Coleção ${c.nome}. Segure para renomear ou apagar`} accessibilityState={{ selected: aba === c.id }}>
            <View style={aba === c.id && st.colOn}>
              <Capa itens={c.itens} lista={lista} size={64} />
            </View>
            <Text style={[st.colT, aba === c.id && st.colTOn]} numberOfLines={1}>{c.nome}</Text>
            <Text style={st.colS}>{c.itens.length}</Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity style={st.col} onPress={() => setEditar({ novo: true, nome: '' })} accessibilityLabel="Nova coleção">
          <View style={[st.capa, { width: 64, height: 64 }, st.capaNova]}>
            <Ionicons name="add" size={26} color={colors.primary} />
          </View>
          <Text style={st.colT} numberOfLines={1}>Nova</Text>
          <Text style={st.colS}> </Text>
        </TouchableOpacity>
      </ScrollView>

      {atual ? (
        <View style={st.atualRow}>
          <Text style={st.atualT} numberOfLines={1}>{atual.nome}</Text>
          <TouchableOpacity onPress={() => opcoesColecao(atual)} hitSlop={8} accessibilityLabel={`Opções da coleção ${atual.nome}`}>
            <Ionicons name="ellipsis-horizontal" size={18} color={colors.muted} />
          </TouchableOpacity>
        </View>
      ) : null}

      {itens.length ? (
        <View style={st.wrap}>
          {itens.slice(0, 90).map((x) => (
            <TouchableOpacity key={x.k} style={st.cel} onPress={() => abrir(x)} onLongPress={() => opcoes(x)} delayLongPress={350} accessibilityLabel={`Abrir ${x.title || 'salvo'}. Segure para mais opções`}>
              <View style={[st.thumb, { backgroundColor: x.kind === 'reel' ? '#14120E' : colors.cardAlt }]}>
                {x.poster ? (typeof x.poster === 'string' ? <RNImage source={{ uri: x.poster }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : <RNImage source={x.poster} style={StyleSheet.absoluteFill} resizeMode="cover" />) : null}
                {x.kind === 'reel' ? <Ionicons name="play" size={22} color="#fff" /> : !x.poster ? <Text style={st.thumbText} numberOfLines={5}>{x.post.text || x.post.author}</Text> : null}
                <View style={st.tag}>
                  <Ionicons name={x.kind === 'reel' ? 'film-outline' : 'image-outline'} size={11} color="#fff" />
                </View>
              </View>
              <Text numberOfLines={1} style={[st.small, { marginTop: 3, marginBottom: 0 }]}>{x.kind === 'reel' ? x.title : x.post.author}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : (
        <Text style={st.small}>{atual ? 'Coleção vazia. Segure um item em "Todos" e escolha "Salvar em coleção".' : 'Nada salvo ainda.'}</Text>
      )}

      {abrirReel != null && abrirReel >= 0 ? <ReelsViewer reels={reelsDaGrade} index={abrirReel} onClose={() => setAbrirReel(null)} /> : null}
      <SalvarEmColecao alvo={alvo} onClose={() => setAlvo(null)} />

      <Modal visible={!!menu} transparent animationType="slide" onRequestClose={() => setMenu(null)} statusBarTranslucent>
        <View style={st.back}>
          <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={() => setMenu(null)} />
          <View style={[st.sheet, { paddingBottom: 16 + insets.bottom }]}>
            <View style={st.grip} />
            <Text style={[st.title, { marginLeft: 0, marginBottom: 6 }]} numberOfLines={1}>{menu && menu.titulo}</Text>
            {menu &&
              menu.acoes.map((a) => (
                <TouchableOpacity key={a.text} style={st.row} onPress={() => (setMenu(null), setTimeout(a.onPress, 0))} accessibilityLabel={a.text}>
                  <Ionicons name={a.icon} size={20} color={a.danger ? '#E5484D' : colors.text} />
                  <Text style={[st.rowT, { marginLeft: 12 }, a.danger && { color: '#E5484D' }]}>{a.text}</Text>
                </TouchableOpacity>
              ))}
          </View>
        </View>
      </Modal>

      <Modal visible={!!editar} transparent animationType="fade" onRequestClose={() => setEditar(null)} statusBarTranslucent>
        <KeyboardLift style={{ flex: 1 }}>
          <View style={st.dialogBack}>
            <View style={st.dialog}>
              <Text style={st.title}>{editar && editar.novo ? 'Nova coleção' : 'Renomear coleção'}</Text>
              <TextInput
                value={(editar && editar.nome) || ''}
                onChangeText={(t) => setEditar((e) => ({ ...e, nome: t }))}
                placeholder="Nome da coleção"
                placeholderTextColor={colors.muted}
                style={[st.input, { marginTop: 12 }]}
                maxLength={30}
                autoFocus
                returnKeyType="done"
                onSubmitEditing={confirmarEdicao}
              />
              <View style={[st.footer, { marginTop: 14 }]}>
                <TouchableOpacity onPress={() => setEditar(null)} style={st.tirar}>
                  <Text style={[st.tirarT, { color: colors.muted }]}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={confirmarEdicao} style={st.pronto}>
                  <Text style={st.prontoT}>{editar && editar.novo ? 'Criar' : 'Salvar'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </KeyboardLift>
      </Modal>
    </View>
  );
}

const st = StyleSheet.create({
  back: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { backgroundColor: colors.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 18, paddingTop: 8 },
  grip: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, marginBottom: 10 },
  headRow: { flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1, color: colors.text, fontSize: 17, fontWeight: '800', marginLeft: 8 },
  novaBtn: { minHeight: 44, justifyContent: 'center', paddingLeft: 12 },
  novaT: { color: '#7A5600', fontSize: 14, fontWeight: '700' },
  convite: { alignItems: 'center', paddingVertical: 24 },
  conviteT: { color: colors.text, fontSize: 20, fontWeight: '700', marginTop: 10 },
  conviteS: { color: colors.muted, fontSize: 14, lineHeight: 20, textAlign: 'center', maxWidth: 300, marginTop: 4 },
  conviteBtn: { backgroundColor: colors.primary, borderRadius: 14, paddingHorizontal: 24, minHeight: 46, justifyContent: 'center', marginTop: 16, overflow: 'hidden' },
  conviteBtnT: { color: colors.onPrimary, fontSize: 15, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  rowT: { color: colors.text, fontSize: 14, fontWeight: '700' },
  rowS: { color: colors.muted, fontSize: 11, marginTop: 1 },
  capa: { borderRadius: 12, overflow: 'hidden', backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center' },
  capaNova: { borderWidth: 1.5, borderColor: colors.primary, borderStyle: 'dashed', backgroundColor: 'transparent' },
  novaRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  input: { flex: 1, backgroundColor: colors.card, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, color: colors.text, fontSize: 14, borderWidth: 1, borderColor: colors.border },
  okBtn: { marginLeft: 8, backgroundColor: colors.primary, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
  okT: { color: colors.onPrimary, fontWeight: '800', fontSize: 13 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  tirar: { paddingVertical: 10, paddingHorizontal: 4 },
  tirarT: { color: '#E5484D', fontWeight: '700', fontSize: 13 },
  pronto: { backgroundColor: colors.primary, borderRadius: 14, paddingHorizontal: 22, paddingVertical: 10 },
  prontoT: { color: colors.onPrimary, fontWeight: '800', fontSize: 14 },
  muralRow: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12, marginTop: 6 },
  muralIco: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  small: { color: colors.muted, fontSize: 12, marginTop: 2, marginBottom: 8 },
  col: { width: 74, marginRight: 10, alignItems: 'center' },
  colOn: { borderRadius: 14, borderWidth: 2, borderColor: colors.primary, padding: 1 },
  colT: { color: colors.text, fontSize: 12, fontWeight: '600', marginTop: 4, maxWidth: 74 },
  colTOn: { fontWeight: '800', color: colors.primaryDark || colors.primary },
  colS: { color: colors.muted, fontSize: 10 },
  atualRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  atualT: { color: colors.text, fontSize: 15, fontWeight: '800', flex: 1 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  cel: { width: '31%', marginRight: '2%', marginBottom: 10 },
  thumb: { aspectRatio: 9 / 16, borderRadius: 10, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', padding: 6 },
  thumbText: { color: colors.text, fontSize: 11, fontWeight: '600', textAlign: 'center' },
  tag: { position: 'absolute', top: 5, right: 5, backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 8, padding: 3 },
  dialogBack: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'center', padding: 28 },
  dialog: { backgroundColor: colors.bg, borderRadius: 20, padding: 18 },
});
