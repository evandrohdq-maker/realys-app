// Avaliações dos prestadores pelos órgãos públicos.
// O órgão dá de 1 a 5 estrelas depois que o serviço é concluído (uma vez por serviço). As notas ficam na
// empresa (CNPJ) e aparecem nos próximos orçamentos que ela mandar e no ranking da cidade.
import React, { useState } from 'react';
import { View, Modal, TouchableOpacity, Alert, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text, TextInput } from '../responsive';
import { api } from '../api';
import { colors } from '../theme';
import { Button, Row } from './ui';

const dia = (t) => (t ? new Date(t).toLocaleDateString('pt-BR') : '');
const virgula = (n) => (n == null ? '' : String(n).replace('.', ','));

// Estrelas para mostrar (ou escolher, com onChange).
export function Estrelas({ valor = 0, tamanho = 16, onChange }) {
  return (
    <Row>
      {[1, 2, 3, 4, 5].map((i) => {
        const cheia = valor >= i - 0.25;
        const meia = !cheia && valor >= i - 0.75;
        const icone = <Ionicons name={cheia ? 'star' : meia ? 'star-half' : 'star-outline'} size={tamanho} color={colors.primary} />;
        return onChange ? (
          <TouchableOpacity key={i} onPress={() => onChange(i)} style={{ padding: 3 }} accessibilityLabel={`${i} estrela${i > 1 ? 's' : ''}`}>{icone}</TouchableOpacity>
        ) : <View key={i}>{icone}</View>;
      })}
    </Row>
  );
}

// "4,8 ★ (12 avaliações) · 15 serviços para órgãos" ou "Ainda sem avaliação".
export function ResumoReputacao({ r, style }) {
  if (!r) return null;
  if (!r.total) return <Text style={[st.mini, style]}>Ainda sem avaliação de órgão público{r.servicosConcluidos ? ` · ${r.servicosConcluidos} serviço${r.servicosConcluidos > 1 ? 's' : ''} concluído${r.servicosConcluidos > 1 ? 's' : ''}` : ''}</Text>;
  return (
    <Row style={[{ flexWrap: 'wrap', marginTop: 2 }, style]}>
      <Estrelas valor={r.media} tamanho={14} />
      <Text style={[st.mini, { marginLeft: 6 }]}>{virgula(r.media)} ({r.total} avaliação{r.total > 1 ? 'ões' : ''}) · {r.servicosConcluidos} serviço{r.servicosConcluidos === 1 ? '' : 's'} para órgãos</Text>
      {r.faixa === 'recuperacao' ? <Text style={[st.selo, { backgroundColor: '#E3F0FB', color: '#1D5F99' }]}>Em recuperação</Text> : null}
      {r.faixa === 'amarelo' ? <Text style={[st.selo, { backgroundColor: '#FFF4D6', color: '#8A5A00' }]}>Atenção</Text> : null}
    </Row>
  );
}

// Formulário do órgão, depois do serviço concluído.
export function AvaliarPrestador({ pedidoId, empresa, onFeito }) {
  const [estrelas, setEstrelas] = useState(0);
  const [qualidade, setQualidade] = useState(0);
  const [prazo, setPrazo] = useState(0);
  const [atendimento, setAtendimento] = useState(0);
  const [comentario, setComentario] = useState('');
  const [busy, setBusy] = useState(false);
  const enviar = async () => {
    setBusy(true);
    try {
      onFeito(await api('POST', `/orgao/pedidos/${pedidoId}/avaliar`, { estrelas, qualidade: qualidade || undefined, prazo: prazo || undefined, atendimento: atendimento || undefined, comentario }));
      Alert.alert('Obrigado ⭐', 'Sua avaliação ajuda os outros órgãos a escolher.');
    } catch (e) {
      Alert.alert('Avaliação', e.message);
    } finally {
      setBusy(false);
    }
  };
  const Linha = ({ rotulo, valor, set }) => (
    <Row style={{ justifyContent: 'space-between', marginTop: 6 }}>
      <Text style={st.txt}>{rotulo}</Text>
      <Estrelas valor={valor} tamanho={20} onChange={set} />
    </Row>
  );
  return (
    <View style={st.caixa}>
      <Text style={st.titulo}>Avalie o serviço{empresa ? ` de ${empresa}` : ''}</Text>
      <Text style={st.mini}>A nota fica no perfil da empresa e aparece para os órgãos nos próximos orçamentos.</Text>
      <View style={{ alignItems: 'center', marginVertical: 8 }}><Estrelas valor={estrelas} tamanho={34} onChange={setEstrelas} /></View>
      <Linha rotulo="Qualidade do serviço" valor={qualidade} set={setQualidade} />
      <Linha rotulo="Cumpriu o prazo" valor={prazo} set={setPrazo} />
      <Linha rotulo="Atendimento" valor={atendimento} set={setAtendimento} />
      <TextInput value={comentario} onChangeText={setComentario} multiline maxLength={600} placeholder={estrelas && estrelas <= 2 ? 'Conte o que não ficou bom (obrigatório)' : 'Comentário (opcional)'} placeholderTextColor={colors.muted} style={st.input} />
      <Button title="Enviar avaliação" disabled={busy || !estrelas} onPress={enviar} style={{ marginTop: 10 }} />
    </View>
  );
}

// Avaliação já feita (para o órgão ver no pedido).
export function AvaliacaoFeita({ a }) {
  if (!a) return null;
  return (
    <View style={st.caixa}>
      <Text style={st.titulo}>Sua avaliação</Text>
      <Estrelas valor={a.estrelas} tamanho={20} />
      {a.comentario ? <Text style={[st.txt, { marginTop: 6 }]}>"{a.comentario}"</Text> : null}
      {a.resposta ? <Text style={st.mini}>Resposta da empresa: {a.resposta}</Text> : null}
    </View>
  );
}

const CORES = { verde: ['#E6F4EA', '#1E7B3A', 'checkmark-circle'], amarelo: ['#FFF4D6', '#8A5A00', 'alert-circle'], vermelho: ['#FDE7E7', '#B3261E', 'hand-left'], azul: ['#E3F0FB', '#1D5F99', 'trending-up'] };

// Situação do prestador com os órgãos (verde, atenção, em análise, em recuperação) e a retratação.
function CartaoSituacao({ cnpj, sit, onMudou }) {
  const [aberto, setAberto] = useState(false);
  const [oQue, setOQue] = useState('');
  const [mudar, setMudar] = useState('');
  const [busy, setBusy] = useState(false);
  if (!sit || sit.faixa === 'verde') return null;
  const [fundo, cor, icone] = CORES[sit.cor] || CORES.amarelo;
  const enviar = async () => {
    setBusy(true);
    try {
      await api('POST', `/orcamentos-publicos/situacao/${cnpj}/retratacao`, { oQueAconteceu: oQue, oQueVaiMudar: mudar });
      setAberto(false);
      Alert.alert('Retratação enviada', 'O Realyz vai analisar e pode falar com o órgão. Você recebe a resposta por aviso.');
      onMudou();
    } catch (e) {
      Alert.alert('Retratação', e.message);
    } finally {
      setBusy(false);
    }
  };
  const r = sit.retratacao;
  return (
    <View style={[st.caixa, { backgroundColor: fundo, borderColor: cor }]}>
      <Row>
        <Ionicons name={icone} size={20} color={cor} />
        <Text style={[st.titulo, { color: cor, marginLeft: 6, flex: 1 }]}>{sit.nome}{sit.faixa === 'recuperacao' && sit.testeRestantes ? ` · faltam ${sit.testeRestantes} serviço${sit.testeRestantes > 1 ? 's' : ''}` : ''}</Text>
      </Row>
      <Text style={[st.txt, { marginTop: 4 }]}>{sit.texto}</Text>
      {sit.motivo ? <Text style={st.mini}>Motivo: {sit.motivo}</Text> : null}
      {r && r.status === 'enviada' ? <Text style={[st.txt, { marginTop: 6, fontWeight: '700' }]}>⏳ Sua retratação está com o Realyz. Aguarde a resposta.</Text> : null}
      {r && r.status === 'recusada' ? <Text style={st.mini}>Retratação não aprovada: {r.resposta}{sit.retratarDepoisDe ? ` Você pode mandar outra a partir de ${dia(sit.retratarDepoisDe)}.` : ''}</Text> : null}
      {sit.podeRetratar ? <Button title="Fazer a minha retratação" onPress={() => setAberto(true)} style={{ marginTop: 10 }} /> : null}
      <Modal visible={aberto} animationType="slide" onRequestClose={() => setAberto(false)}>
        <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: 44 }}>
          <Row style={{ paddingHorizontal: 16 }}>
            <Text style={[st.titulo, { flex: 1 }]}>Retratação com o Realyz</Text>
            <TouchableOpacity onPress={() => setAberto(false)} accessibilityLabel="Fechar"><Ionicons name="close" size={24} color={colors.text} /></TouchableOpacity>
          </Row>
          <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
            <Text style={st.txt}>Seja sincero. O Realyz lê, pode ligar para o órgão e decide se você volta a receber pedidos. Se aprovar, você volta "Em recuperação" nos próximos 3 serviços.</Text>
            <Text style={[st.titulo, { fontSize: 14, marginTop: 14 }]}>O que aconteceu no serviço?</Text>
            <TextInput value={oQue} onChangeText={setOQue} multiline maxLength={2000} placeholder="Conte o que deu errado e por quê" placeholderTextColor={colors.muted} style={[st.input, { minHeight: 110 }]} />
            <Text style={[st.titulo, { fontSize: 14, marginTop: 14 }]}>O que você vai fazer diferente?</Text>
            <TextInput value={mudar} onChangeText={setMudar} multiline maxLength={2000} placeholder="Ex.: comprar o material antes, limpar a obra todo dia, avisar o órgão se atrasar" placeholderTextColor={colors.muted} style={[st.input, { minHeight: 90 }]} />
            <Button title="Enviar para o Realyz" disabled={busy || oQue.trim().length < 30 || mudar.trim().length < 20} onPress={enviar} style={{ marginTop: 14 }} />
            <Text style={st.mini}>Escreva pelo menos algumas linhas em cada parte.</Text>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

// Cartão "Suas avaliações" do prestador (Licitações › Meus).
export function MinhasAvaliacoes() {
  const [dados, setDados] = useState(null);
  const [aberto, setAberto] = useState(false);
  const [respondendo, setRespondendo] = useState(null);
  const [texto, setTexto] = useState('');
  const carregar = () => api('GET', '/orcamentos-publicos/minhas-avaliacoes').then((r) => setDados(r.empresas)).catch(() => setDados([]));
  React.useEffect(() => { carregar(); }, []);
  if (!dados || !dados.some((e) => e.reputacao.total || (e.situacao && e.situacao.faixa !== 'verde'))) return null;
  const responder = async () => {
    try {
      const r = await api('POST', `/orcamentos-publicos/avaliacoes/${respondendo}/responder`, { resposta: texto });
      setDados(r.empresas);
      setRespondendo(null);
      setTexto('');
    } catch (e) {
      Alert.alert('Resposta', e.message);
    }
  };
  return (
    <>
      {dados.map((e) => <CartaoSituacao key={'s' + e.cnpj} cnpj={e.cnpj} sit={e.situacao} onMudou={carregar} />)}
      {dados.filter((e) => e.reputacao.total).map((e) => (
        <TouchableOpacity key={e.cnpj} onPress={() => setAberto(true)} style={st.caixa}>
          <Row>
            <Text style={[st.titulo, { flex: 1 }]}>Suas avaliações de órgãos</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.primaryDark} />
          </Row>
          <ResumoReputacao r={e.reputacao} />
          {e.posicao ? <Text style={[st.txt, { marginTop: 4, color: colors.primaryDark, fontWeight: '700' }]}>🏆 {e.posicao.posicao}º lugar no ranking da sua cidade</Text> : null}
        </TouchableOpacity>
      ))}
      <Modal visible={aberto} animationType="slide" onRequestClose={() => setAberto(false)}>
        <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: 44 }}>
          <Row style={{ paddingHorizontal: 16 }}>
            <Text style={[st.titulo, { flex: 1 }]}>Suas avaliações</Text>
            <TouchableOpacity onPress={() => setAberto(false)} accessibilityLabel="Fechar"><Ionicons name="close" size={24} color={colors.text} /></TouchableOpacity>
          </Row>
          <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
            {dados.map((e) => e.avaliacoes.map((a) => (
              <View key={a.id} style={st.caixa}>
                <Row><Estrelas valor={a.estrelas} /><Text style={[st.mini, { marginLeft: 'auto', marginTop: 0 }]}>{dia(a.data)}</Text></Row>
                <Text style={[st.txt, { fontWeight: '700', marginTop: 4 }]}>{a.orgao}</Text>
                <Text style={st.mini}>{a.servico}</Text>
                {a.comentario ? <Text style={[st.txt, { marginTop: 4 }]}>"{a.comentario}"</Text> : null}
                {a.resposta ? <Text style={st.mini}>Sua resposta: {a.resposta}</Text> : respondendo === a.id ? (
                  <>
                    <TextInput value={texto} onChangeText={setTexto} multiline maxLength={400} placeholder="Sua resposta (aparece para os órgãos)" placeholderTextColor={colors.muted} style={st.input} />
                    <Button small title="Enviar resposta" onPress={responder} style={{ marginTop: 6, alignSelf: 'flex-start' }} />
                  </>
                ) : <TouchableOpacity onPress={() => setRespondendo(a.id)}><Text style={st.link}>Responder</Text></TouchableOpacity>}
              </View>
            )))}
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}

// Ranking da cidade (empresas avaliadas por órgãos públicos).
export function BotaoRanking({ ibge, style }) {
  const [aberto, setAberto] = useState(false);
  const [itens, setItens] = useState(null);
  const abrir = () => {
    setAberto(true);
    api('GET', `/orcamentos-publicos/ranking${ibge ? `?cidade=${ibge}` : ''}`).then((r) => setItens(r.itens)).catch(() => setItens([]));
  };
  return (
    <>
      <TouchableOpacity onPress={abrir} style={[st.botao, style]}>
        <Ionicons name="trophy-outline" size={18} color={colors.primaryDark} />
        <Text style={[st.txt, { flex: 1, marginLeft: 8, fontWeight: '700' }]}>Ranking dos prestadores avaliados por órgãos</Text>
        <Ionicons name="chevron-forward" size={18} color={colors.primaryDark} />
      </TouchableOpacity>
      <Modal visible={aberto} animationType="slide" onRequestClose={() => setAberto(false)}>
        <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: 44 }}>
          <Row style={{ paddingHorizontal: 16 }}>
            <Text style={[st.titulo, { flex: 1 }]}>🏆 Ranking da cidade</Text>
            <TouchableOpacity onPress={() => setAberto(false)} accessibilityLabel="Fechar"><Ionicons name="close" size={24} color={colors.text} /></TouchableOpacity>
          </Row>
          <Text style={[st.mini, { paddingHorizontal: 16 }]}>Quem tem mais avaliações boas fica na frente. Uma nota só não passa na frente de quem tem muitas.</Text>
          {!itens ? <ActivityIndicator color={colors.primaryDark} style={{ marginTop: 30 }} /> : (
            <ScrollView contentContainerStyle={{ padding: 16 }}>
              {!itens.length ? <Text style={st.txt}>Ainda não há empresas avaliadas nesta cidade.</Text> : null}
              {itens.map((x) => (
                <View key={x.cnpj} style={st.caixa}>
                  <Row>
                    <Text style={[st.titulo, { width: 40 }]}>{x.posicao}º</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={[st.txt, { fontWeight: '700' }]}>{x.empresa}</Text>
                      <ResumoReputacao r={{ media: x.media, total: x.total, servicosConcluidos: x.servicosConcluidos }} />
                    </View>
                  </Row>
                </View>
              ))}
            </ScrollView>
          )}
        </View>
      </Modal>
    </>
  );
}

const st = StyleSheet.create({
  caixa: { backgroundColor: colors.card || '#fff', borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: 12, marginTop: 10 },
  botao: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card || '#fff', borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: 12, marginBottom: 10 },
  titulo: { fontSize: 16, fontWeight: '800', color: colors.text },
  txt: { fontSize: 14, color: colors.text },
  mini: { fontSize: 13, color: colors.muted, marginTop: 4 },
  link: { color: colors.primaryDark, fontWeight: '700', marginTop: 6 },
  selo: { fontSize: 12, fontWeight: '800', borderRadius: 8, paddingHorizontal: 6, paddingVertical: 1, marginLeft: 6, overflow: 'hidden' },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 10, marginTop: 8, minHeight: 50, color: colors.text, backgroundColor: '#fff', textAlignVertical: 'top' },
});
