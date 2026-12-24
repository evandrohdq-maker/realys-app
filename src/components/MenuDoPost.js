// Menu do post, aberto pelas duas barrinhas ao lado do Seguir (modelo aprovado em 23/12/2026):
// sobre o post, pergunta para a Lotus, por que apareceu, tenho/não tenho interesse, denunciar e
// preferências de conteúdo. As regras ficam em src/preferenciasFeed.js.
import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Modal, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, TextInput } from '../responsive';
import { KeyboardLift } from '../keyboard';
import { useStore } from '../store';
import { colors } from '../theme';
import { api } from '../api';
import { TEXTO_MOTIVO, idDoPost, marcarInteresse, prefsDe, resumoDoPost, responderSobrePost } from '../preferenciasFeed';
import PreferenciasConteudo from './PreferenciasConteudo';

export function BotaoMenuPost({ onPress, nome }) {
  return (
    <TouchableOpacity onPress={onPress} style={st.barras} hitSlop={6} accessibilityRole="button" accessibilityLabel={`Menu do post de ${nome}`}>
      <View style={[st.barra, { width: 20 }]} />
      <View style={[st.barra, { width: 13, marginTop: 6 }]} />
    </TouchableOpacity>
  );
}

const MOTIVOS = ['Notícia falsa', 'Golpe', 'Perfil falso', 'Ofensa ou preconceito', 'Nudez', 'Violência'];

export default function MenuDoPost({ post, motivo, onClose }) {
  const { state, dispatch } = useStore();
  const insets = useSafeAreaInsets();
  const [pergunta, setPergunta] = useState('');
  const [aviso, setAviso] = useState(null); // { texto, desfazer }
  const [denunciando, setDenunciando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [prefsAbertas, setPrefsAbertas] = useState(false);
  const atual = useRef(null);
  atual.current = post && post.id;
  useEffect(() => {
    setPergunta('');
    setAviso(null);
    setDenunciando(false);
    setEnviando(false);
  }, [post && post.id]);
  const telaPrefs = <PreferenciasConteudo visible={prefsAbertas} onClose={() => setPrefsAbertas(false)} />;
  if (!post) return telaPrefs;

  const prefs = prefsDe(state.prefsFeed);
  const id = idDoPost(post);
  const meu = motivo === 'meu';
  const votar = (voto) => dispatch({ type: 'PREFS_FEED', prefs: marcarInteresse(state.prefsFeed, post, voto) });
  const interesse = (voto) => {
    votar(voto);
    setDenunciando(false);
    setAviso({ texto: voto === 'sim' ? `Certo! Os posts de ${post.author} vão aparecer mais no alto.` : 'Entendido. Este post saiu do seu Início.', desfazer: true });
  };
  const perguntar = () => {
    const q = pergunta.trim();
    if (!q) return;
    const r = responderSobrePost(q, post, motivo);
    setPergunta('');
    if (r) return setAviso({ texto: r });
    // Não é sobre este post: a Lotus abre com a pergunta.
    onClose();
    setTimeout(() => dispatch({ type: 'LOTUS_PERGUNTA', text: q }), 350);
  };
  const denunciar = (m) => {
    if (!post.server) {
      setDenunciando(false);
      return setAviso({ texto: 'Este é um post de exemplo. Nos posts de verdade, a denúncia vai para a equipe do Realyz.' });
    }
    if (enviando) return;
    const deste = post.id;
    setEnviando(true);
    api('POST', '/reports', { targetKind: 'post', targetId: post.serverId, reason: m })
      .then(() => {
        votar('nao');
        if (atual.current !== deste) return;
        setDenunciando(false);
        setAviso({ texto: 'Denúncia enviada. A equipe do Realyz vai analisar, e o post saiu do seu Início.' });
      })
      .catch((e) => atual.current === deste && setAviso({ texto: `A denúncia não foi enviada. ${e.message}` }))
      .finally(() => atual.current === deste && setEnviando(false));
  };

  return (
    <>
      <Modal visible transparent animationType="slide" onRequestClose={() => (denunciando ? setDenunciando(false) : onClose())} statusBarTranslucent>
        <KeyboardLift style={{ flex: 1 }}>
          <View style={st.fundo}>
            <TouchableOpacity style={{ flex: 1, minHeight: 60 }} activeOpacity={1} onPress={onClose} accessibilityLabel="Fechar menu do post" />
            <View style={[st.folha, { paddingBottom: 14 + insets.bottom }]}>
              <View style={st.alca} />
              <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                {denunciando ? (
                  <>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: -10 }}>
                      <TouchableOpacity onPress={() => setDenunciando(false)} style={st.voltar} accessibilityLabel="Voltar">
                        <Ionicons name="arrow-back" size={22} color={colors.text} />
                      </TouchableOpacity>
                      <Text style={st.titulo}>O que há de errado?</Text>
                    </View>
                    <Text style={st.sub}>Quem publicou não fica sabendo que foi você.</Text>
                    {MOTIVOS.map((m) => (
                      <TouchableOpacity key={m} style={[st.linha, enviando && { opacity: 0.4 }]} disabled={enviando} onPress={() => denunciar(m)} accessibilityLabel={`Denunciar: ${m}`}>
                        <Text style={[st.linhaT, { marginLeft: 0, flex: 1 }]}>{m}</Text>
                        <Ionicons name="chevron-forward" size={18} color={colors.muted} />
                      </TouchableOpacity>
                    ))}
                  </>
                ) : (
                  <>
                    <Text style={st.titulo}>Sobre este post</Text>
                    <Text style={st.resumo}>{resumoDoPost(post)}</Text>
                    <View style={st.pergRow}>
                      <View style={st.pergBox}>
                        <Ionicons name="flower-outline" size={20} color={colors.primaryDark} />
                        <TextInput
                          value={pergunta}
                          onChangeText={setPergunta}
                          placeholder="Pergunte à Lotus…"
                          placeholderTextColor={colors.muted}
                          style={st.pergInput}
                          maxLength={200}
                          returnKeyType="send"
                          onSubmitEditing={perguntar}
                          accessibilityLabel="Pergunte à Lotus"
                        />
                      </View>
                      <TouchableOpacity onPress={perguntar} style={[st.pergBtn, !pergunta.trim() && { opacity: 0.45 }]} disabled={!pergunta.trim()} accessibilityLabel="Enviar pergunta">
                        <Ionicons name="arrow-up" size={20} color={colors.onPrimary} />
                      </TouchableOpacity>
                    </View>
                    {aviso ? (
                      <View style={st.aviso} accessibilityLiveRegion="polite">
                        <Text style={st.avisoT}>{aviso.texto}</Text>
                        {aviso.desfazer ? (
                          <TouchableOpacity onPress={() => (votar(null), setAviso(null))} hitSlop={10} accessibilityLabel="Desfazer">
                            <Text style={st.desfazer}>Desfazer</Text>
                          </TouchableOpacity>
                        ) : null}
                      </View>
                    ) : null}
                    <View style={st.risco} />
                    <Linha icon="information-circle-outline" label="Por que estou vendo isto" onPress={() => setAviso({ texto: TEXTO_MOTIVO[motivo] || TEXTO_MOTIVO.carregando })} />
                    {!meu ? (
                      <>
                        <Linha icon="checkmark-circle-outline" label="Tenho interesse" on={!!prefs.sim[id]} onPress={() => interesse('sim')} />
                        <Linha icon="close-circle-outline" label="Não tenho interesse" on={!!prefs.nao[id]} onPress={() => interesse('nao')} />
                        {!post.station ? <Linha icon="alert-circle-outline" label="Denunciar" cor="#C4152B" onPress={() => (setAviso(null), setDenunciando(true))} /> : null}
                      </>
                    ) : null}
                    <View style={st.risco} />
                    <Linha icon="options-outline" label="Preferências de conteúdo" onPress={() => (onClose(), setTimeout(() => setPrefsAbertas(true), 300))} />
                  </>
                )}
              </ScrollView>
            </View>
          </View>
        </KeyboardLift>
      </Modal>
      {telaPrefs}
    </>
  );
}

function Linha({ icon, label, cor = colors.text, on, onPress }) {
  return (
    <TouchableOpacity style={st.linha} onPress={onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!on }}>
      <Ionicons name={icon} size={24} color={cor} />
      <Text style={[st.linhaT, { flex: 1, color: cor }]}>{label}</Text>
      {on ? <Ionicons name="checkmark" size={18} color={colors.primaryDark} /> : null}
    </TouchableOpacity>
  );
}

const st = StyleSheet.create({
  barras: { width: 36, height: 36, justifyContent: 'center', alignItems: 'flex-start', paddingLeft: 10, marginLeft: 4 },
  barra: { height: 2.2, borderRadius: 2, backgroundColor: colors.text },
  fundo: { flex: 1, backgroundColor: 'rgba(40,32,18,0.3)' },
  folha: { backgroundColor: colors.card, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 20, paddingTop: 10, width: '100%', maxWidth: 520, alignSelf: 'center', maxHeight: '88%' },
  alca: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: colors.borderStrong, marginBottom: 14 },
  titulo: { color: colors.text, fontSize: 18, fontWeight: '800' },
  sub: { color: colors.muted, fontSize: 13, marginTop: 4, marginBottom: 6 },
  voltar: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  resumo: { color: colors.text, fontSize: 14.5, lineHeight: 21, marginTop: 6 },
  pergRow: { flexDirection: 'row', alignItems: 'center', marginTop: 14 },
  pergBox: { flex: 1, height: 48, borderRadius: 24, backgroundColor: colors.cardAlt, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14 },
  pergInput: { flex: 1, minWidth: 0, height: 46, marginLeft: 8, color: colors.text, fontSize: 15 },
  pergBtn: { width: 44, height: 44, borderRadius: 22, marginLeft: 8, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  aviso: { backgroundColor: colors.primaryLight, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, marginTop: 12, flexDirection: 'row', alignItems: 'center' },
  avisoT: { flex: 1, color: colors.text, fontSize: 14, lineHeight: 20 },
  desfazer: { color: colors.text, fontWeight: '800', fontSize: 13.5, marginLeft: 12, textDecorationLine: 'underline' },
  risco: { height: 1, backgroundColor: colors.border, marginTop: 14, marginBottom: 4 },
  linha: { flexDirection: 'row', alignItems: 'center', minHeight: 50 },
  linhaT: { color: colors.text, fontSize: 15.5, marginLeft: 16 },
});
