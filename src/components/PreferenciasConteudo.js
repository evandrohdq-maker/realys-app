// Preferências de conteúdo (barrinhas do post › Preferências, ou Perfil › Preferências de conteúdo).
// Tudo fica na conta e vale no celular e no site. As regras estão em src/preferenciasFeed.js.
import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Modal, ScrollView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, TextInput } from '../responsive';
import { KeyboardLift } from '../keyboard';
import { useStore } from '../store';
import { colors } from '../theme';
import { PAUSA_MS, prefsDe, temPalavra } from '../preferenciasFeed';

const TITULOS = { sensivel: 'Conteúdo sensível', politica: 'Conteúdo político', sim: 'Tenho interesse', nao: 'Não tenho interesse', palavras: 'Palavras que não quero ver', recomecar: 'Recomeçar as sugestões' };

export default function PreferenciasConteudo({ visible, onClose }) {
  const { state, dispatch } = useStore();
  const insets = useSafeAreaInsets();
  const [tela, setTela] = useState(null);
  const [palavra, setPalavra] = useState('');
  const [feito, setFeito] = useState(false);
  useEffect(() => {
    if (visible) setTela(null);
  }, [visible]);
  useEffect(() => {
    setPalavra('');
    setFeito(false);
  }, [tela]);
  // Computador: navegar pelo menu lateral fecha a janela inteira, mesmo dentro de um item.
  const fechar = useRef(onClose);
  fechar.current = onClose;
  useEffect(() => {
    if (!visible || Platform.OS !== 'web') return undefined;
    const sair = () => fechar.current();
    window.addEventListener('rz-desk-nav', sair);
    return () => window.removeEventListener('rz-desk-nav', sair);
  }, [visible]);
  if (!visible) return null;
  const f = prefsDe(state.prefsFeed);
  const muda = (prefs) => dispatch({ type: 'PREFS_FEED', prefs });
  const voltar = () => (tela ? setTela(null) : onClose());
  const pausado = f.semSugeridosAte > Date.now();
  const incluir = () => {
    const p = palavra.trim().replace(/\s+/g, ' ');
    if (!temPalavra(p, [p])) return; // só símbolos não vale
    if (!f.palavras.some((x) => x.toLowerCase() === p.toLowerCase())) muda({ palavras: [p, ...f.palavras].slice(0, 50) });
    setPalavra('');
  };
  const tirar = (tipo, id) => {
    const l = { ...f[tipo] };
    delete l[id];
    muda({ [tipo]: l });
  };
  const lista = (tipo) => {
    const itens = Object.entries(f[tipo]).sort((a, b) => b[1].at - a[1].at);
    return (
      <>
        <Text style={st.texto}>{tipo === 'sim' ? 'As pessoas e páginas destes posts aparecem mais no alto do seu Início.' : 'Estes posts saíram do seu Início. Com dois da mesma pessoa, ela para de ser sugerida.'}</Text>
        {itens.length ? null : <Text style={st.vazio}>Nenhum post marcado ainda. Marque pelas barrinhas no alto do post.</Text>}
        {itens.map(([id, x]) => (
          <View key={id} style={st.item}>
            <View style={{ flex: 1 }}>
              <Text style={st.itemT} numberOfLines={1}>{x.nome || 'Post'}</Text>
              {x.texto ? <Text style={st.itemS} numberOfLines={1}>{x.texto}</Text> : null}
            </View>
            <TouchableOpacity onPress={() => tirar(tipo, id)} style={st.tirar} accessibilityLabel={`Tirar da lista: post de ${x.nome}`}>
              <Text style={st.tirarT}>Tirar</Text>
            </TouchableOpacity>
          </View>
        ))}
      </>
    );
  };

  return (
    <Modal visible animationType="slide" onRequestClose={voltar} statusBarTranslucent>
      <KeyboardLift style={{ flex: 1, backgroundColor: colors.card }}>
        <View style={[st.tela, { paddingTop: insets.top + 8 }]}>
          <View style={st.topo}>
            <TouchableOpacity onPress={voltar} style={st.voltar} accessibilityLabel="Voltar">
              <Ionicons name="arrow-back" size={24} color={colors.text} />
            </TouchableOpacity>
            <Text style={st.titulo} numberOfLines={1}>{tela ? TITULOS[tela] : 'Preferências de conteúdo'}</Text>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 24 + insets.bottom }}>
            {!tela ? (
              <>
                {Object.keys(TITULOS).map((k) => (
                  <TouchableOpacity key={k} style={st.linha} onPress={() => setTela(k)} accessibilityRole="button" accessibilityLabel={TITULOS[k]}>
                    <Text style={st.linhaT}>{TITULOS[k]}</Text>
                    <Ionicons name="chevron-forward" size={20} color={colors.muted} />
                  </TouchableOpacity>
                ))}
                <View style={st.risco} />
                <Chave nome="Pausar posts sugeridos" texto={pausado ? `Pausados até ${new Date(f.semSugeridosAte).toLocaleDateString('pt-BR')}.` : 'Por 30 dias, o Início mostra só seus amigos e quem você segue.'} on={pausado} onPress={() => muda({ semSugeridosAte: pausado ? 0 : Date.now() + PAUSA_MS })} />
                <Chave nome="Esconder curtidas e comentários" texto="Os números não aparecem nos posts do Início." on={f.semNumeros} onPress={() => muda({ semNumeros: !f.semNumeros })} />
                <Chave nome="Registros só dos amigos" texto="Os Registros de outras pessoas não aparecem para você." on={f.registrosSoAmigos} onPress={() => muda({ registrosSoAmigos: !f.registrosSoAmigos })} />
              </>
            ) : tela === 'sensivel' ? (
              <Chave nome="Ver menos conteúdo forte" texto="Tira do Início os posts que falam de violência, crimes ou acidentes graves. A escolha é feita pelas palavras do post, então algum ainda pode passar." on={f.menosSensivel} onPress={() => muda({ menosSensivel: !f.menosSensivel })} />
            ) : tela === 'politica' ? (
              <Chave nome="Ver menos política" texto="Tira do Início os posts sugeridos que falam de política. Os de amigos e de quem você segue continuam. A escolha é feita pelas palavras do post, então algum ainda pode passar." on={f.menosPolitica} onPress={() => muda({ menosPolitica: !f.menosPolitica })} />
            ) : tela === 'palavras' ? (
              <>
                <Text style={st.texto}>Posts com estas palavras ou frases não aparecem no seu Início.</Text>
                <View style={st.novaRow}>
                  <TextInput value={palavra} onChangeText={setPalavra} placeholder="Ex.: futebol" placeholderTextColor={colors.muted} style={st.input} maxLength={40} returnKeyType="done" onSubmitEditing={incluir} accessibilityLabel="Palavra ou frase" />
                  <TouchableOpacity onPress={incluir} disabled={!palavra.trim()} style={[st.botao, !palavra.trim() && { opacity: 0.45 }]} accessibilityLabel="Incluir palavra">
                    <Text style={st.botaoT}>Incluir</Text>
                  </TouchableOpacity>
                </View>
                {f.palavras.map((w) => (
                  <View key={w} style={st.item}>
                    <Text style={[st.itemT, { flex: 1 }]} numberOfLines={1}>{w}</Text>
                    <TouchableOpacity onPress={() => muda({ palavras: f.palavras.filter((x) => x !== w) })} style={st.tirar} accessibilityLabel={`Tirar ${w}`}>
                      <Text style={st.tirarT}>Tirar</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </>
            ) : tela === 'recomecar' ? (
              <>
                <Text style={st.texto}>{feito ? 'Pronto. As sugestões começaram do zero.' : 'Apaga tudo o que você marcou em “Tenho interesse” e “Não tenho interesse”. Os posts que você tirou voltam a aparecer. As palavras e as outras escolhas continuam.'}</Text>
                {feito ? null : (
                  <TouchableOpacity onPress={() => (muda({ sim: {}, nao: {} }), setFeito(true))} style={[st.botao, { marginTop: 18, alignSelf: 'flex-start', marginLeft: 0 }]} accessibilityLabel="Recomeçar agora">
                    <Text style={st.botaoT}>Recomeçar agora</Text>
                  </TouchableOpacity>
                )}
              </>
            ) : (
              lista(tela)
            )}
          </ScrollView>
        </View>
      </KeyboardLift>
    </Modal>
  );
}

function Chave({ nome, texto, on, onPress }) {
  return (
    <TouchableOpacity style={st.chave} onPress={onPress} activeOpacity={0.7} accessibilityRole="switch" accessibilityState={{ checked: !!on }} accessibilityLabel={nome}>
      <View style={{ flex: 1, marginRight: 16 }}>
        <Text style={st.linhaT}>{nome}</Text>
        <Text style={st.chaveS}>{texto}</Text>
      </View>
      <View style={[st.trilho, on && st.trilhoOn]}>
        <View style={[st.bola, on && st.bolaOn]} />
      </View>
    </TouchableOpacity>
  );
}

const st = StyleSheet.create({
  tela: { flex: 1, width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 20 },
  topo: { flexDirection: 'row', alignItems: 'center', marginLeft: -10, marginBottom: 6 },
  voltar: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  titulo: { flex: 1, color: colors.text, fontSize: 20, fontWeight: '800', marginLeft: 4 },
  linha: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 52 },
  linhaT: { color: colors.text, fontSize: 16 },
  risco: { height: 1, backgroundColor: colors.border, marginVertical: 8 },
  chave: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13 },
  chaveS: { color: colors.muted, fontSize: 13, lineHeight: 18, marginTop: 3 },
  trilho: { width: 48, height: 30, borderRadius: 15, borderWidth: 1.5, borderColor: '#8F8674', backgroundColor: colors.cardAlt, justifyContent: 'center', paddingHorizontal: 4 },
  trilhoOn: { backgroundColor: colors.primary, borderColor: colors.primaryDark, alignItems: 'flex-end' },
  bola: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#6B655A' },
  bolaOn: { backgroundColor: colors.onPrimary },
  texto: { color: colors.muted, fontSize: 14, lineHeight: 20, marginTop: 4, marginBottom: 8 },
  vazio: { color: colors.muted, fontSize: 14, textAlign: 'center', marginTop: 40, lineHeight: 20 },
  item: { flexDirection: 'row', alignItems: 'center', minHeight: 54, borderBottomWidth: 1, borderBottomColor: colors.border },
  itemT: { color: colors.text, fontSize: 15, fontWeight: '600' },
  itemS: { color: colors.muted, fontSize: 13, marginTop: 1 },
  tirar: { minHeight: 44, justifyContent: 'center', paddingLeft: 16 },
  tirarT: { color: colors.text, fontSize: 14, fontWeight: '700', textDecorationLine: 'underline' },
  novaRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 8 },
  input: { flex: 1, minWidth: 0, height: 48, borderRadius: 14, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.card, paddingHorizontal: 14, color: colors.text, fontSize: 15 },
  botao: { height: 48, borderRadius: 14, backgroundColor: colors.primary, paddingHorizontal: 20, justifyContent: 'center', marginLeft: 8 },
  botaoT: { color: colors.onPrimary, fontSize: 15, fontWeight: '800' },
});
