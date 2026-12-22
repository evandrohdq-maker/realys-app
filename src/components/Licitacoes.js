// Licitações e orçamentos para órgãos públicos (abre por cima de qualquer tela: abrirLicitacoes('abertas')).
// Servidor: server/src/routes/licitacoes.js.
//  - Abertas: licitações do PNCP (governo) da cidade que o prestador acompanha. Grátis: 1 cidade e resumo
//    por dia. Plano Licitante (R$ 29,90/mês): até 30 cidades ou o estado, aviso na hora e checklist.
//  - Pedidos: órgãos públicos pedem orçamento pelo Realyz. Todo mundo da cidade recebe junto (sem vantagem
//    para quem paga). O orçamento leva a taxa da plataforma (5% até R$ 40 mil, 3% acima), escrito no próprio orçamento.
//  - Meus orçamentos: resultado, taxa e nota de serviço do escolhido.
//  - Órgão: a escola, a prefeitura ou o caixa escolar cadastra o CNPJ, publica o pedido, escolhe e baixa a
//    consolidação da pesquisa de preços em PDF.
import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, StyleSheet, Share, TouchableOpacity, Modal, ScrollView, Alert, Linking, ActivityIndicator, Platform, Image } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Print from 'expo-print';
import { Text, TextInput } from '../responsive';
import { KeyboardLift } from '../keyboard';
import { api, serverOn, uploadMedia, authToken, API_URL, respostaGuardada } from '../api';
import { abrirArquivoProtegido } from '../abrirArquivo';
import { qrSvg } from '../compartilhar';
import { colors, brl } from '../theme';
import { Button, Row, Chip } from './ui';
import { useStore } from '../store';
import { ConclusaoDoOrgao, ConclusaoDoPrestador } from './ConclusaoOrgao';
import { ResumoReputacao, AvaliarPrestador, AvaliacaoFeita, MinhasAvaliacoes, BotaoRanking } from './AvaliacoesOrgao';
import Brilho from './Brilho';

let abrir = null;
// Abre a tela de Licitações numa aba: 'abertas' | 'pedidos' | 'meus' | 'orgao' | 'plano'.
// Plano Combo no cartão "Plano da loja": plano da loja + Licitações num plano só, somando os dois e
// tirando R$ 5 de cada cobrança (mensal R$ 74,80; anual R$ 802,90). Sem plano da loja ainda: o
// plano Licitante sozinho (R$ 29,90/mês).
export function AdicionalLicitacoes() {
  const [c, setC] = useState(null);
  const [p, setP] = useState(null);
  const [busy, setBusy] = useState(false);
  const carregar = () => {
    api('GET', '/licitacoes/combo').then(setC).catch(() => setC(null));
    api('GET', '/licitacoes/plano').then(setP).catch(() => setP(null));
  };
  useEffect(() => { if (serverOn()) carregar(); }, []);
  if (!c || !p) return null;
  const fazer = (titulo, fn) =>
    Alert.alert(titulo, '', [
      { text: 'Voltar', style: 'cancel' },
      { text: 'Confirmar', onPress: () => { setBusy(true); fn().then(carregar).catch((e) => Alert.alert(titulo, e.message)).finally(() => setBusy(false)); } },
    ]);
  const anual = c.plano === 'anual';
  const valor = c.temPlanoLoja ? `${brl(anual ? c.totalAnual : c.totalMensal)}${anual ? '/ano' : '/mês'}` : `${brl(p.preco)}/mês`;
  return (
    <View style={[s.cadeado, { borderStyle: 'solid', marginTop: 12 }]}>
      <Row>
        <Ionicons name="business-outline" size={18} color={colors.primaryDark} />
        <Text style={[s.txt, { fontWeight: '800', marginLeft: 6, flex: 1 }]}>{c.temPlanoLoja ? 'Plano Combo · Loja + Licitações' : 'Licitações'}</Text>
        <Text style={[s.txt, { fontWeight: '800' }]}>{valor}</Text>
      </Row>
      {c.ativo || (!c.temPlanoLoja && p.ativo) ? (
        <Row style={{ gap: 8, marginTop: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <Text style={[s.txt, { color: colors.success }]}>✅ Ativo</Text>
          <Button small title="Ver os pedidos dos órgãos" onPress={() => abrirLicitacoes('pedidos')} />
          {c.ativo ? <Button small variant="light" title="Desligar" disabled={busy} onPress={() => fazer('Desligar o combo?', () => api('DELETE', '/licitacoes/combo'))} /> : null}
        </Row>
      ) : (
        <Button small title={c.temPlanoLoja ? 'Ativar o combo' : 'Assinar'} disabled={busy} style={{ marginTop: 8, alignSelf: 'flex-start' }}
          onPress={() => (c.temPlanoLoja ? fazer(`Ativar o Plano Combo por ${valor}?`, () => api('POST', '/licitacoes/combo')) : fazer(`Assinar Licitações por ${valor}?`, () => api('POST', '/licitacoes/plano')))} />
      )}
    </View>
  );
}

export function abrirLicitacoes(aba = 'abertas') {
  if (abrir) abrir(aba);
}
export function LicitacoesHost() {
  const [aba, setAba] = useState(null);
  useEffect(() => {
    abrir = setAba;
    return () => (abrir = null);
  }, []);
  if (!aba) return null;
  return <Licitacoes key={aba} inicial={aba} onClose={() => setAba(null)} />;
}

// Perfil público do órgão (abre por cima, de qualquer tela): abrirPerfilOrgao(id).
let abrirPerfil = null;
export const abrirPerfilOrgao = (id) => abrirPerfil && abrirPerfil(id);
export function PerfilOrgaoHost() {
  const [id, setId] = useState(null);
  useEffect(() => {
    abrirPerfil = setId;
    return () => (abrirPerfil = null);
  }, []);
  if (!id) return null;
  return <PerfilOrgaoPublico id={id} onClose={() => setId(null)} />;
}
function PerfilOrgaoPublico({ id, onClose }) {
  const insets = useSafeAreaInsets();
  const { dados, erro } = useCarregar(() => api('GET', `/orgaos/${id}`), [id]);
  return (
    <Modal visible animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
        <View style={s.topo}>
          <TouchableOpacity onPress={onClose} accessibilityLabel="Voltar" style={{ padding: 6 }}><Ionicons name="chevron-back" size={24} color={colors.text} /></TouchableOpacity>
          <Text style={s.titulo} numberOfLines={1}>Perfil do órgão</Text>
        </View>
        {erro ? <Aviso icon="alert-circle-outline" texto={erro.message} /> : !dados ? <ActivityIndicator color={colors.primaryDark} style={{ marginTop: 30 }} /> : <CartaoOrgao o={dados} />}
      </View>
    </Modal>
  );
}
// Cartão do perfil do órgão (usado no perfil público e na tela do próprio órgão).
export function CartaoOrgao({ o, rodape = null }) {
  const foto = (u) => (u && u.startsWith('/') ? API_URL + u : u);
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <View style={[s.card, { alignItems: 'center' }]}>
        {o.foto ? <Image source={{ uri: foto(o.foto) }} style={s.logo} /> : <View style={[s.logo, { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryLight }]}><Ionicons name="library-outline" size={34} color={colors.primaryDark} /></View>}
        <Text style={[s.h2, { textAlign: 'center', marginTop: 8 }]}>{o.nome}</Text>
        <SeloGov selo={o.selo} style={{ marginTop: 4 }} />
        <Text style={[s.mini, { textAlign: 'center' }]}>{[o.cidade, o.uf].filter(Boolean).join('/')}{o.cnpj ? ` · CNPJ ${o.cnpj}` : ''}</Text>
        {o.responsavel ? <Text style={[s.mini, { textAlign: 'center' }]}>{o.responsavel}{o.cargo ? ` · ${o.cargo}` : ''}</Text> : null}
        {o.abertos != null ? <Text style={[s.mini, { textAlign: 'center' }]}>{o.abertos} solicitação(ões) aberta(s) · {o.concluidos} serviço(s) concluído(s)</Text> : null}
      </View>
      {o.descricao ? <View style={s.card}><Text style={s.txt}>{o.descricao}</Text></View> : null}
      <View style={s.card}>
        {o.endereco ? <TouchableOpacity onPress={() => Linking.openURL(o.lat != null ? `https://www.google.com/maps/search/?api=1&query=${o.lat},${o.lng}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.endereco + ' ' + (o.cidade || ''))}`)} style={s.docLinha}><Ionicons name="location-outline" size={18} color={colors.primaryDark} /><Text style={[s.txt, { flex: 1, marginLeft: 8 }]}>{o.endereco}</Text><Text style={s.link}>Mapa</Text></TouchableOpacity> : null}
        {o.telefone ? <TouchableOpacity onPress={() => Linking.openURL(`tel:${so(o.telefone)}`)} style={s.docLinha}><Ionicons name="call-outline" size={18} color={colors.primaryDark} /><Text style={[s.txt, { flex: 1, marginLeft: 8 }]}>{o.telefone}</Text></TouchableOpacity> : null}
        {o.emailOficial ? <View style={s.docLinha}><Ionicons name="mail-outline" size={18} color={colors.primaryDark} /><Text style={[s.txt, { flex: 1, marginLeft: 8 }]}>{o.emailOficial}</Text></View> : null}
        {o.site ? <TouchableOpacity onPress={() => Linking.openURL(o.site)} style={s.docLinha}><Ionicons name="globe-outline" size={18} color={colors.primaryDark} /><Text style={[s.txt, { flex: 1, marginLeft: 8 }]} numberOfLines={1}>{o.site}</Text></TouchableOpacity> : null}
        {o.horario ? <View style={s.docLinha}><Ionicons name="time-outline" size={18} color={colors.primaryDark} /><Text style={[s.txt, { flex: 1, marginLeft: 8 }]}>{o.horario}</Text></View> : null}
      </View>
      {o.vitrine && o.vitrine.length ? (
        <View style={s.card}>
          <Text style={s.h2}>Vitrine</Text>
          <View style={s.vitrine}>
            {o.vitrine.map((v) => (
              <View key={v.id} style={s.vitrineItem}>
                <Image source={{ uri: foto(v.arquivo) }} style={s.vitrineImg} />
                {v.legenda ? <Text style={s.mini} numberOfLines={2}>{v.legenda}</Text> : null}
                {rodape ? rodape(v) : null}
              </View>
            ))}
          </View>
        </View>
      ) : null}
    </ScrollView>
  );
}

// Selo do órgão: Gov verificado (órgão público) ou Verba pública verificada (caixa escolar, CPM...).
export function SeloGov({ selo, style }) {
  if (!selo) return null;
  const gov = selo === 'gov';
  return (
    <View style={[s.selo, style]}>
      <Ionicons name={gov ? 'shield-checkmark' : 'ribbon-outline'} size={13} color={colors.primaryDark} />
      <Text style={s.seloTxt}>{gov ? 'Gov verificado' : 'Verba pública verificada'}</Text>
    </View>
  );
}

// Botão dos painéis do prestador e do fornecedor: abre Licitações e os pedidos dos órgãos.
export function BotaoLicitacoes({ style }) {
  return (
    <TouchableOpacity onPress={() => abrirLicitacoes('abertas')} activeOpacity={0.85} style={[s.botao, style]} accessibilityLabel="Participar de licitações">
      <Ionicons name="document-text-outline" size={22} color={colors.primaryDark} />
      <View style={{ flex: 1, marginLeft: 10 }}>
        <Text numberOfLines={1} style={s.botaoTit}>Licitações e orçamentos públicos</Text>
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={s.mini}>Prefeituras, escolas e órgãos da sua cidade</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.primaryDark} />
    </TouchableOpacity>
  );
}

const ABAS = [
  { key: 'abertas', label: 'Licitações', icon: 'document-text-outline' },
  { key: 'pedidos', label: 'Pedidos', icon: 'megaphone-outline' },
  { key: 'meus', label: 'Meus', icon: 'briefcase-outline' },
];
const dia = (ms) => (ms ? new Date(ms).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', timeZone: 'America/Sao_Paulo' }) : '');
const diaHora = (ms) => (ms ? new Date(ms).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' }) : '');
const falta = (ms) => {
  const d = Math.ceil((ms - Date.now()) / 86400000);
  return d <= 0 ? 'encerra hoje' : d === 1 ? 'encerra amanhã' : `faltam ${d} dias`;
};
const num = (t) => Number(String(t || '').replace(/\./g, '').replace(',', '.'));
const so = (v) => String(v || '').replace(/\D/g, '');

function Licitacoes({ inicial, onClose }) {
  const insets = useSafeAreaInsets();
  const [aba, setAba] = useState(inicial);
  const online = serverOn();
  const { dispatch } = useStore();
  // Leva para Serviços › Contador (contadores cadastrados no Realyz).
  const contador = () => {
    onClose();
    setTimeout(() => dispatch({ type: 'NAV_REQUEST', go: { tab: 'servicos', service: 'contador' } }), 250);
  };
  return (
    <Modal visible animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardLift style={{ flex: 1, backgroundColor: colors.bg }}>
        <View style={[s.topo, { paddingTop: insets.top + 8 }]}>
          <TouchableOpacity onPress={onClose} accessibilityLabel="Voltar" style={{ padding: 6 }}>
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={s.titulo} numberOfLines={1}>Licitações e orçamentos</Text>
          <TouchableOpacity onPress={() => setAba('plano')} accessibilityLabel="Plano Licitante" style={{ padding: 6, marginLeft: 'auto' }}>
            <Ionicons name="star-outline" size={22} color={colors.primaryDark} />
          </TouchableOpacity>
        </View>
        <View style={s.abas}>
          {ABAS.map((a) => (
            <TouchableOpacity key={a.key} onPress={() => setAba(a.key)} style={s.aba} accessibilityLabel={a.label}>
              <Ionicons name={a.icon} size={18} color={aba === a.key ? colors.primaryDark : colors.menu} />
              <Text numberOfLines={1} style={[s.abaTxt, aba === a.key && { color: colors.primaryDark, fontWeight: '800' }]}>{a.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {!online ? (
          <ScrollView contentContainerStyle={{ padding: 16 }}>
            <Aviso icon="cloud-offline-outline" texto="Licitações e orçamentos funcionam com a conta ligada ao servidor do Realyz. Entre com a sua conta para ver as licitações reais da sua cidade." />
          </ScrollView>
        ) : aba === 'abertas' ? (
          <Abertas irPlano={() => setAba('plano')} onContador={contador} />
        ) : aba === 'pedidos' ? (
          <Pedidos irPasta={() => setAba('meus')} irPlano={() => setAba('plano')} />
        ) : aba === 'meus' ? (
          <Meus irPlano={() => setAba('plano')} />
        ) : (
          <Plano />
        )}
        <View style={{ height: insets.bottom }} />
      </KeyboardLift>
    </Modal>
  );
}

function Aviso({ icon = 'information-circle-outline', texto, children }) {
  return (
    <View style={s.aviso}>
      <Ionicons name={icon} size={22} color={colors.primaryDark} />
      <View style={{ flex: 1, marginLeft: 10 }}>
        {texto ? <Text style={s.txt}>{texto}</Text> : null}
        {children}
      </View>
    </View>
  );
}
// caminho (opcional): a tela abre NA HORA com a última resposta guardada no aparelho e atualiza por
// trás. Se a atualização falhar, continua mostrando o que já tinha (em vez de trocar por um erro).
const useCarregar = (fn, deps = [], caminho = null) => {
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState(null);
  const [busy, setBusy] = useState(true);
  const chegou = useRef(false);
  const rodar = useCallback(() => {
    setBusy(true);
    chegou.current = false;
    return fn()
      .then((r) => ((chegou.current = true), setDados(r), setErro(null)))
      .catch((e) => setErro(e))
      .finally(() => setBusy(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => {
    let vivo = true;
    if (caminho) {
      respostaGuardada(caminho)
        // Trocou de cidade: mostra na hora a que já está guardada no aparelho (se ainda não chegou a nova).
        .then((g) => vivo && g && !chegou.current && setDados(g))
        .catch(() => {});
    }
    rodar();
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rodar]);
  return { dados, erro: dados ? null : erro, busy, rodar, setDados };
};

// Primeira vez (nada guardado no aparelho ainda): em vez da tela vazia com o pontinho girando, mostra
// exemplos de como as licitações e os pedidos aparecem, MARCADOS como exemplo e sem botões.
// Some sozinho quando chegam os de verdade da cidade.
const EXEMPLO_ABERTAS = [
  { id: 'ex1', modalidade: 'Pregão eletrônico', objeto: 'Contratação de serviço de pintura das escolas municipais', orgao: 'Prefeitura Municipal', cidade: 'Passo Fundo/RS', dias: 9, valor: 48000 },
  { id: 'ex2', modalidade: 'Dispensa', objeto: 'Manutenção elétrica preventiva em prédios públicos', orgao: 'Secretaria de Obras', cidade: 'Passo Fundo/RS', dias: 4, valor: 12500 },
  { id: 'ex3', modalidade: 'Pregão eletrônico', objeto: 'Aquisição de material de limpeza e higiene', orgao: 'Hospital público', cidade: 'Passo Fundo/RS', dias: 15, valor: 30000 },
];
const EXEMPLO_PEDIDOS = [
  { id: 'ex4', categoria: 'Manutenção', titulo: 'Conserto do telhado do ginásio', orgao: 'Escola estadual', cidade: 'Passo Fundo/RS', dias: 6, descricao: 'Troca de telhas quebradas e calhas.', itens: [{ quantidade: 40, unidade: 'm²', descricao: 'troca de telhas' }] },
  { id: 'ex5', categoria: 'Alimentação', titulo: 'Lanche para a festa junina', orgao: 'Caixa escolar', cidade: 'Passo Fundo/RS', dias: 3, descricao: 'Cachorro-quente e suco para 300 alunos.', itens: [{ quantidade: 300, unidade: 'un', descricao: 'cachorro-quente' }] },
];
function Exemplos({ tipo, erro, onTentar }) {
  const lista = tipo === 'pedidos' ? EXEMPLO_PEDIDOS : EXEMPLO_ABERTAS;
  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      {erro ? (
        <Aviso icon="alert-circle-outline" texto={erro.message}>
          <Button small title="Tentar de novo" onPress={onTentar} style={{ marginTop: 8, alignSelf: 'flex-start' }} />
        </Aviso>
      ) : (
        <Row style={{ marginBottom: 10 }}>
          <ActivityIndicator color={colors.primaryDark} />
          <Text style={[s.mini, { marginLeft: 8, flex: 1 }]}>Buscando as da sua cidade… Enquanto isso, veja como elas aparecem.</Text>
        </Row>
      )}
      {lista.map((x) => (
        <View key={x.id} style={[s.card, { opacity: 0.75 }]}>
          <Row>
            <Text style={s.tag}>EXEMPLO · {x.modalidade || x.categoria}</Text>
            <Text style={[s.mini, { marginLeft: 'auto', color: colors.primaryDark, fontWeight: '700' }]}>faltam {x.dias} dias</Text>
          </Row>
          <Text style={s.obj}>{x.objeto || x.titulo}</Text>
          <Text style={s.mini}>{x.orgao} · {x.cidade}{x.valor ? ` · estimado ${brl(x.valor)}` : ''}</Text>
          {x.descricao ? <Text style={s.txt}>{x.descricao}</Text> : null}
          {(x.itens || []).map((i, k) => <Text key={k} style={s.mini}>• {i.quantidade} {i.unidade} · {i.descricao}</Text>)}
        </View>
      ))}
    </ScrollView>
  );
}

// ── Cidades e palavras ──
function EscolherCidades({ prefs, plano, onSalvo }) {
  const [lista, setLista] = useState(null);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState((prefs && prefs.cidades) || []);
  const [palavras, setPalavras] = useState(((prefs && prefs.palavras) || []).join(', '));
  const max = (plano && plano.cidadesMax) || 1;
  useEffect(() => {
    api('GET', '/licitacoes/cidades?uf=RS').then(setLista).catch(() => setLista([]));
  }, []);
  const toggle = (c) => {
    const tem = sel.some((x) => x.ibge === c.ibge);
    if (tem) return setSel(sel.filter((x) => x.ibge !== c.ibge));
    if (max === 1) return setSel([{ ibge: c.ibge, nome: c.nome }]);
    if (sel.length >= max) return Alert.alert('Limite', `Até ${max} cidades.`);
    setSel([...sel.filter((x) => x.ibge !== '*'), { ibge: c.ibge, nome: c.nome }]);
  };
  const salvar = async (todoEstado) => {
    try {
      const r = await api('PUT', '/licitacoes/prefs', { cidades: sel, palavras, todoEstado: !!todoEstado });
      onSalvo(r);
    } catch (e) {
      Alert.alert('Não salvou', e.message);
    }
  };
  const filtradas = (lista || []).filter((c) => !q || c.nome.toLowerCase().includes(q.toLowerCase()));
  return (
    <View>
      <Text style={s.h2}>Que cidades você acompanha?</Text>
      <Text style={s.mini}>{max === 1 ? 'No grátis: 1 cidade. Com o plano Licitante: até 30 cidades ou o estado inteiro.' : `Plano Licitante: até ${max} cidades ou o estado inteiro.`}</Text>
      <TextInput value={q} onChangeText={setQ} placeholder="Buscar cidade (RS)" placeholderTextColor={colors.muted} style={s.input} />
      {!lista ? <ActivityIndicator color={colors.primaryDark} style={{ margin: 12 }} /> : null}
      <View style={s.chips}>
        {filtradas.slice(0, 40).map((c) => (
          <Chip key={c.ibge} label={`${c.nome} (${c.abertas})`} active={sel.some((x) => x.ibge === c.ibge)} onPress={() => toggle(c)} />
        ))}
      </View>
      {lista && !lista.length ? <Text style={s.mini}>Nenhuma licitação aberta lida ainda. O Realyz lê o portal do governo a cada 3 horas.</Text> : null}
      <Text style={s.label}>Palavras do seu ramo (separe por vírgula)</Text>
      <TextInput value={palavras} onChangeText={setPalavras} placeholder="Ex.: elétrica, manutenção, pintura" placeholderTextColor={colors.muted} style={s.input} />
      <Button title="Salvar" onPress={() => salvar(false)} style={{ marginTop: 10 }} />
      {max > 1 ? <Button variant="light" title="Acompanhar o estado inteiro" onPress={() => salvar(true)} style={{ marginTop: 8 }} /> : null}
    </View>
  );
}

// ── Aba Licitações (PNCP) ──
// Para o MEI, com os dados da cidade dele: quantas licitações abertas passam do teto anual do MEI
// (um contrato só já estoura) e quanto ele já usou. Indica um contador do Realyz para virar ME.
function CartaoMei({ mei, onContador }) {
  if (!mei || !mei.abertas) return null;
  return (
    <View style={[s.card, { borderColor: colors.primary, borderWidth: 1.5 }]}>
      <Text style={s.h2}>É MEI? Veja os números da sua região</Text>
      <Text style={s.txt}>
        <Text style={{ fontWeight: '800' }}>{mei.acimaDoTeto}</Text> de {mei.comValor} licitações abertas com valor informado ({mei.pctAcima}%) passam de {brl(mei.teto)}, o teto do MEI para o ano inteiro.
        {mei.acimaDoTeto ? ` Juntas somam ${brl(mei.somaAcima)}.` : ''}
      </Text>
      {mei.usadoPct != null ? <Text style={s.txt}>Você já usou <Text style={{ fontWeight: '800' }}>{Math.round(mei.usadoPct)}%</Text> do seu teto pelo Realyz este ano ({brl(mei.recebidoAno)}).</Text> : null}
      <Text style={[s.mini, { marginTop: 6 }]}>O MEI pode participar e tem as vantagens de pequena empresa. Mas cada contrato conta no teto: para pegar contratos maiores, ou vários no ano, o caminho mais seguro é virar ME.</Text>
      <Button small title="Falar com um contador do Realyz" style={{ marginTop: 10, alignSelf: 'flex-start' }} onPress={onContador} />
    </View>
  );
}

// Menu de cidades: abre por cima da tela com as cidades que têm licitação aberta e quantas são,
// com rolagem. Tocou numa cidade, ela fica marcada e aparece o botão Buscar, que mostra as licitações dela.
// Pré-salvas: as licitações das cidades com mais abertas (e de "Todas") ficam guardadas no aparelho,
// baixadas devagar por trás. Ao tocar numa cidade, a dela já começa a carregar antes do Buscar.
const caminhoCidade = (id) => `/licitacoes?cidade=${id}`;
const jaPedidas = new Set();
function preCarregar(id) {
  const c = caminhoCidade(id);
  if (jaPedidas.has(c)) return;
  jaPedidas.add(c);
  api('GET', c).catch(() => jaPedidas.delete(c));
}
function preSalvar(lista) {
  const top = [...(lista || [])].sort((a, b) => b.abertas - a.abertas).slice(0, 8).map((c) => c.ibge);
  ['todas', ...top].forEach((id, i) => setTimeout(() => preCarregar(id), 400 * i));
}

function MenuCidades({ visivel, atual, onEscolher, onClose }) {
  const insets = useSafeAreaInsets();
  const [lista, setLista] = useState(null);
  const [q, setQ] = useState('');
  const [marcada, setMarcada] = useState(null); // { id, nome }
  useEffect(() => {
    if (visivel) setMarcada(null);
  }, [visivel]);
  useEffect(() => {
    if (!visivel) return;
    if (!lista) respostaGuardada('/licitacoes/cidades?uf=RS').then((g) => g && setLista((l) => l || g)).catch(() => {});
    api('GET', '/licitacoes/cidades?uf=RS')
      .then((l) => {
        setLista(l);
        preSalvar(l);
      })
      .catch(() => setLista((x) => x || []));
  }, [visivel]);
  const total = (lista || []).reduce((n, c) => n + c.abertas, 0);
  const filtradas = (lista || []).filter((c) => !q || normalTxt(c.nome).includes(normalTxt(q)));
  const Linha = ({ id, nome, n }) => (
    <TouchableOpacity onPress={() => (setMarcada({ id, nome }), preCarregar(id))} style={[s.cidLinha, (marcada ? marcada.id : atual) === id && { backgroundColor: colors.primarySoft || '#F6EEDC' }]}>
      <Text style={[s.txt, { flex: 1 }, (marcada ? marcada.id : atual) === id && { fontWeight: '800' }]}>{nome}</Text>
      <Text style={s.cidQtd}>{n}</Text>
    </TouchableOpacity>
  );
  return (
    <Modal visible={!!visivel} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={s.fundo}>
        <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={onClose} />
        <View style={[s.folha, { paddingBottom: 12 + insets.bottom, maxHeight: '80%' }]}>
          <Row>
            <Text style={s.h2}>Escolha a cidade</Text>
            <TouchableOpacity onPress={onClose} style={{ marginLeft: 'auto', padding: 4 }} accessibilityLabel="Fechar"><Ionicons name="close" size={22} color={colors.muted} /></TouchableOpacity>
          </Row>
          <TextInput value={q} onChangeText={setQ} placeholder="Digite o nome da cidade" placeholderTextColor={colors.muted} style={s.input} />
          {!lista ? <ActivityIndicator color={colors.primaryDark} style={{ margin: 20 }} /> : (
            <ScrollView style={{ marginTop: 8 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator persistentScrollbar>
              {!q ? <Linha id="todas" nome="Todas as cidades do RS" n={total} /> : null}
              {filtradas.map((c) => <Linha key={c.ibge} id={c.ibge} nome={c.nome} n={c.abertas} />)}
              {!filtradas.length ? <Text style={[s.mini, { padding: 12 }]}>{lista.length ? 'Nenhuma cidade com esse nome tem licitação aberta agora.' : 'Nenhuma licitação aberta lida ainda. O Realyz lê o portal do governo a cada 3 horas.'}</Text> : null}
            </ScrollView>
          )}
          {marcada ? (
            <TouchableOpacity onPress={() => onEscolher(marcada.id, marcada.nome)} style={s.buscarCid} accessibilityLabel={`Buscar as licitações de ${marcada.nome}`}><Brilho radius={24} />
              <Ionicons name="search" size={18} color={colors.onPrimary} />
              <Text numberOfLines={1} style={s.buscarCidT}>Buscar em {marcada.nome}</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}
const normalTxt = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// Compartilhar a licitação (as informações são públicas: dá para indicar para um amigo).
const compartilharLicitacao = (l) =>
  Share.share({
    message: `📢 Licitação aberta · ${l.cidade}\n${l.objeto}\n${l.orgao}${l.valor ? `\nValor estimado: ${brl(l.valor)}` : ''}\nPropostas até ${diaHora(l.encerramento)}\n\nVeja no Realyz: realyz.com.br`,
  }).catch(() => {});

// "Participar" (começa pelo Realyz, com o plano) e "Tenho interesse" (salva na caixa de interesses e
// lembra 2 dias antes e no dia do fim das propostas).
function BotoesLicitacao({ l, assinante, irPlano, onMudou }) {
  const [salvo, setSalvo] = useState(l.interesse || null);
  const [roteiro, setRoteiro] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => setSalvo(l.interesse || null), [l.interesse]);
  const interesse = async () => {
    try {
      if (salvo) await api('DELETE', '/licitacoes/interesse?id=' + encodeURIComponent(l.id));
      else await api('POST', '/licitacoes/interesse', { id: l.id });
      setSalvo(salvo ? null : 'interesse');
      if (!salvo) Alert.alert('Salvo nos seus interesses ⭐', 'O Realyz lembra você 2 dias antes e no dia do fim das propostas. Veja em Meus › Interesses e lembretes.');
      onMudou && onMudou();
    } catch (e) {
      Alert.alert('Tenho interesse', e.message);
    }
  };
  const participar = async () => {
    if (!assinante) {
      Alert.alert('Participar pelo Realyz', 'Para participar, assine o plano Licitante. Se ainda não quiser, toque em "Tenho interesse" para salvar e lembrar depois.', [
        { text: 'Agora não', style: 'cancel' },
        { text: 'Ver o plano', onPress: irPlano },
      ]);
      return;
    }
    setBusy(true);
    try {
      setRoteiro(await api('POST', '/licitacoes/participar', { id: l.id }));
      setSalvo('participando');
      onMudou && onMudou();
    } catch (e) {
      Alert.alert('Participar', e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Row style={{ marginTop: 8, gap: 8, flexWrap: 'wrap' }}>
        <Button small title={salvo === 'participando' ? 'Participando ✓' : 'Participar'} disabled={busy} onPress={participar} />
        <Button small variant="light" title={salvo ? '⭐ Salvo' : '☆ Tenho interesse'} onPress={interesse} />
      </Row>
      <RoteiroParticipar r={roteiro} onClose={() => setRoteiro(null)} />
    </>
  );
}

function RoteiroParticipar({ r, onClose }) {
  const insets = useSafeAreaInsets();
  if (!r) return null;
  const l = r.licitacao;
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={[s.fundo, { justifyContent: 'flex-end' }]}>
        <View style={[s.folha, { paddingBottom: 12 + insets.bottom, maxHeight: '88%' }]}>
          <Row>
            <Text style={s.h2}>Participar pelo Realyz</Text>
            <TouchableOpacity onPress={onClose} style={{ marginLeft: 'auto', padding: 4 }} accessibilityLabel="Fechar"><Ionicons name="close" size={22} color={colors.muted} /></TouchableOpacity>
          </Row>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={[s.obj, { marginTop: 6 }]}>{l.objeto}</Text>
            <Text style={s.mini}>{l.orgao} · {l.cidade} · propostas até {diaHora(l.encerramento)}</Text>
            {l.pedidoRealyz ? <Button title="Este órgão está no Realyz: orçar aqui" style={{ marginTop: 10 }} onPress={() => (onClose(), abrirLicitacoes('pedidos'))} /> : null}
            <Text style={[s.h2, { marginTop: 12, fontSize: 15 }]}>Passo a passo</Text>
            {r.passos.map((p, i) => <Text key={i} style={[s.txt, { marginTop: 4 }]}>{i + 1}. {p}</Text>)}
            <Row style={{ gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
              {l.linkPncp ? <Button small title="Ler o edital" onPress={() => Linking.openURL(l.linkPncp)} /> : null}
              {l.link && l.link !== l.linkPncp ? <Button small variant="light" title="Onde mandar a proposta" onPress={() => Linking.openURL(l.link)} /> : null}
            </Row>
            <Text style={[s.h2, { marginTop: 12, fontSize: 15 }]}>Documentos que costumam pedir</Text>
            {r.documentos.map((d) => <Text key={d.id || d.nome || d} style={[s.mini, { marginTop: 2 }]}>• {d.nome || d}</Text>)}
            <Button small variant="light" title="Minha pasta de documentos" style={{ marginTop: 10, alignSelf: 'flex-start' }} onPress={() => (onClose(), abrirLicitacoes('meus'))} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// Caixa "Interesses e lembretes" (aba Meus).
function CaixaInteresses({ irPlano }) {
  const [d, setD] = useState(null);
  const [assinante, setAssinante] = useState(false);
  const carregar = () => {
    api('GET', '/licitacoes/interesses').then(setD).catch(() => setD({ itens: [] }));
    api('GET', '/licitacoes/plano').then((p) => setAssinante(!!p.ativo)).catch(() => {});
  };
  useEffect(() => { if (serverOn()) carregar(); }, []);
  if (!d) return null;
  return (
    <View style={[s.card, { marginBottom: 6 }]}>
      <Row>
        <Ionicons name="star" size={18} color={colors.primary} />
        <Text style={[s.h2, { marginLeft: 6, fontSize: 16 }]}>Interesses e lembretes</Text>
      </Row>
      {!d.itens.length ? <Text style={[s.mini, { marginTop: 4 }]}>Toque em "Tenho interesse" numa licitação para salvar aqui. O Realyz lembra você 2 dias antes e no dia do fim das propostas.</Text> : null}
      {d.itens.map((l) => (
        <View key={l.id} style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 8, marginTop: 8, opacity: l.encerrada ? 0.55 : 1 }}>
          <Row>
            {l.tipo === 'participando' ? <Text style={s.tag}>Participando</Text> : <Text style={s.tag}>Interesse</Text>}
            <Text style={[s.mini, { marginLeft: 'auto', marginTop: 0, color: colors.primaryDark, fontWeight: '700' }]}>{l.encerrada ? 'encerrada' : falta(l.encerramento)}</Text>
          </Row>
          <Text style={[s.txt, { fontWeight: '700', marginTop: 4 }]} numberOfLines={3}>{l.objeto}</Text>
          <Text style={s.mini}>{l.cidade} · propostas até {diaHora(l.encerramento)}</Text>
          {!l.encerrada ? <BotoesLicitacao l={{ ...l, interesse: l.tipo }} assinante={assinante} irPlano={irPlano} onMudou={carregar} /> : (
            <Text style={[s.link, { marginTop: 6 }]} onPress={() => api('DELETE', '/licitacoes/interesse?id=' + encodeURIComponent(l.id)).then(setD)}>Tirar da lista</Text>
          )}
        </View>
      ))}
    </View>
  );
}

function Abertas({ irPlano, onContador }) {
  const busca = ''; // a busca por palavra saiu: o filtro é só a cidade
  const [editando, setEditando] = useState(false);
  const [cidade, setCidade] = useState(null); // { id: ibge | 'todas', nome }
  const [menu, setMenu] = useState(false);
  const params = [cidade ? `cidade=${cidade.id}` : '', busca ? `q=${encodeURIComponent(busca)}` : ''].filter(Boolean).join('&');
  const caminho = `/licitacoes${params ? `?${params}` : ''}`;
  const { dados, erro, busy, rodar } = useCarregar(() => api('GET', caminho), [caminho], caminho);
  // Ao abrir Licitações, já deixa pré-salvas por trás as cidades com mais licitações abertas.
  useEffect(() => {
    const t = setTimeout(() => api('GET', '/licitacoes/cidades?uf=RS').then(preSalvar).catch(() => {}), 1500);
    return () => clearTimeout(t);
  }, []);
  if (!dados && (busy || erro)) return <Exemplos tipo="abertas" erro={busy ? null : erro} onTentar={rodar} />;
  if (!dados) return null;
  if (editando) {
    return (
      <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
        <Row style={{ marginBottom: 8 }}>
          <TouchableOpacity onPress={() => setEditando(false)} style={{ padding: 4 }} accessibilityLabel="Voltar"><Ionicons name="arrow-back" size={22} color={colors.text} /></TouchableOpacity>
          <Text style={[s.h2, { marginLeft: 6 }]}>Avisos de licitações</Text>
        </Row>
        <Aviso texto="Ver as licitações é grátis, de qualquer cidade. Aqui você escolhe de quais cidades quer receber AVISO quando sair licitação nova." />
        <EscolherCidades prefs={dados.prefs} plano={dados.plano} onSalvo={() => (setEditando(false), rodar())} />
      </ScrollView>
    );
  }
  const minhas = dados.prefs.cidades.map((c) => c.nome).join(', ');
  const nomeFiltro = cidade ? cidade.nome : dados.filtro === 'todas' ? 'Todas as cidades do RS' : minhas || 'Todas as cidades do RS';
  return (
    <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
      <TouchableOpacity onPress={() => setMenu(true)} style={s.seletor} accessibilityLabel="Escolher a cidade">
        <Ionicons name="location-outline" size={18} color={colors.primaryDark} />
        <View style={{ flex: 1, marginLeft: 8 }}>
          <Text style={s.mini}>Cidade</Text>
          <Text style={[s.txt, { fontWeight: '700' }]} numberOfLines={1}>{nomeFiltro} · {dados.total != null ? dados.total : dados.itens.length} aberta{(dados.total || dados.itens.length) === 1 ? '' : 's'}</Text>
        </View>
        <Ionicons name="chevron-down" size={20} color={colors.primaryDark} />
      </TouchableOpacity>
      <MenuCidades visivel={menu} atual={cidade ? cidade.id : null} onClose={() => setMenu(false)} onEscolher={(id, nome) => (setCidade({ id, nome }), setMenu(false))} />
      <TouchableOpacity onPress={() => setEditando(true)} style={[s.faixa, { marginTop: 8 }]}>
        <Ionicons name="notifications-outline" size={18} color={colors.primaryDark} />
        <Text style={[s.txt, { flex: 1, marginLeft: 8 }]}>{minhas ? `Avisos de: ${minhas}` : 'Receba aviso quando sair licitação na sua cidade'}</Text>
        <Ionicons name="chevron-forward" size={18} color={colors.primaryDark} />
      </TouchableOpacity>
      {!dados.plano.ativo ? (
        <TouchableOpacity onPress={irPlano} style={s.faixa}>
          <Ionicons name="flash-outline" size={18} color={colors.primaryDark} />
          <Text style={[s.txt, { flex: 1, marginLeft: 8 }]}>Plano Licitante: participe dos pedidos de orçamento dos órgãos do Realyz e receba aviso na hora.</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.primaryDark} />
        </TouchableOpacity>
      ) : null}
      <CartaoMei mei={dados.mei} onContador={onContador} />
      {!dados.itens.length ? <Aviso texto={busca ? `Nenhuma licitação aberta com "${busca}" em ${nomeFiltro}.` : `Nenhuma licitação aberta agora em ${nomeFiltro}. Toque em Cidade para ver outra.`} /> : null}
      {dados.itens.map((l) => (
        <View key={l.id} style={s.card}>
          <Row>
            <Text style={s.tag}>{l.modalidade}</Text>
            <Text style={[s.mini, { marginLeft: 'auto', color: colors.primaryDark, fontWeight: '700' }]}>{falta(l.encerramento)}</Text>
          </Row>
          <Text style={s.obj}>{l.objeto}</Text>
          <Text style={s.mini}>{l.orgao}{l.unidade ? ` · ${l.unidade}` : ''}</Text>
          <Text style={s.mini}>{l.cidade} · propostas até {diaHora(l.encerramento)}{l.valor ? ` · estimado ${brl(l.valor)}` : ''}</Text>
          {l.pedidoRealyz ? (
            <TouchableOpacity onPress={() => abrirLicitacoes('pedidos')} style={[s.faixa, { marginTop: 8 }]}>
              <Ionicons name="checkmark-circle" size={18} color={colors.success} />
              <Text style={[s.txt, { flex: 1, marginLeft: 8 }]}>Este órgão está no Realyz e pede orçamentos para esta licitação. Toque para orçar.</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.primaryDark} />
            </TouchableOpacity>
          ) : null}
          {/* Participar começa pelo Realyz (plano); "Tenho interesse" salva e lembra. */}
          <BotoesLicitacao l={l} assinante={!!dados.plano.ativo} irPlano={irPlano} />
          <TouchableOpacity onPress={() => compartilharLicitacao(l)} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }} accessibilityLabel="Indicar para um amigo">
            <Ionicons name="share-social-outline" size={18} color={colors.primaryDark} />
            <Text style={[s.link, { marginLeft: 6 }]}>Indicar para um amigo</Text>
          </TouchableOpacity>
        </View>
      ))}
      {dados.documentos ? (
        <View style={[s.card, { marginTop: 6 }]}>
          <Text style={s.h2}>Documentos para deixar prontos</Text>
          {dados.documentos.map((d) => (
            <Text key={d.id} style={s.txt}>• {d.nome} <Text style={s.mini}>({d.onde})</Text></Text>
          ))}
          <Text style={s.mini}>O edital sempre diz a lista exata. Estes são os que quase toda licitação pede.</Text>
        </View>
      ) : null}
      <Text style={[s.mini, { textAlign: 'center', marginTop: 10 }]}>Fonte: Portal Nacional de Contratações Públicas (pncp.gov.br). A proposta é enviada no sistema do órgão, pelo link do edital.</Text>
    </ScrollView>
  );
}

// ── Aba Pedidos (órgãos pedindo orçamento pelo Realyz) ──
// Antes de começar o orçamento: documentos que o órgão pede (em dia ou faltando) e a regra dos 5%.
function Preparar({ pedido, onClose, onComecar, onPasta }) {
  const insets = useSafeAreaInsets();
  const { dados } = useCarregar(() => api('GET', `/orcamentos-publicos/${pedido.id}/preparar`), [pedido.id]);
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={s.fundo}>
        <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={onClose} />
        <View style={[s.folha, { paddingBottom: 16 + insets.bottom }]}>
          <Row>
            <Text style={s.h2} numberOfLines={2}>Antes de começar · {pedido.titulo}</Text>
            <TouchableOpacity onPress={onClose} style={{ marginLeft: 'auto', padding: 4 }} accessibilityLabel="Fechar"><Ionicons name="close" size={22} color={colors.muted} /></TouchableOpacity>
          </Row>
          {!dados ? <ActivityIndicator color={colors.primaryDark} style={{ margin: 20 }} /> : (
            <ScrollView style={{ maxHeight: 520 }}>
              <Text style={s.label}>{dados.documentos.length ? 'Documentos que o órgão pede' : 'O órgão não pediu documentos.'}</Text>
              {dados.documentos.map((d) => (
                <View key={d.tipo} style={s.docLinha}>
                  <Ionicons name={d.valido ? 'checkmark-circle' : 'close-circle'} size={18} color={d.valido ? colors.success : colors.danger} />
                  <View style={{ flex: 1, marginLeft: 8 }}>
                    <Text style={s.txt}>{d.nome}</Text>
                    <Text style={s.mini}>{d.valido ? (d.validade ? `Em dia até ${dataBR(d.validade)}` : 'Na sua pasta') : d.enviado ? 'Vencida: envie uma nova' : `Falta · ${d.onde}`}</Text>
                  </View>
                </View>
              ))}
              {dados.portes && dados.portes.length < 4 ? <Text style={[s.txt, { marginTop: 8 }]}>👤 Este órgão aceita: {dados.portes.join(', ')}.</Text> : null}
              {dados.exigeFotos ? <Text style={[s.txt, { marginTop: 4 }]}>📷 Se for escolhido, no fim do serviço você manda o relatório com fotos do serviço pronto.</Text> : null}
              <View style={s.total}>
                <Text style={s.txt}>{dados.regra}</Text>
              </View>
              {dados.podeComecar ? (
                <Button title="Começar orçamento" onPress={onComecar} style={{ marginTop: 12 }} />
              ) : (
                <>
                  <Text style={[s.mini, { color: colors.danger, marginTop: 10 }]}>{dados.faltam ? `Faltam ${dados.faltam} documento(s) em dia para orçar.` : 'Crie o seu perfil de trabalho com CNPJ para orçar.'}</Text>
                  {dados.faltam ? <Button title="Ir para a pasta de documentos" onPress={onPasta} style={{ marginTop: 10 }} /> : null}
                </>
              )}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

function Pedidos({ irPasta, irPlano }) {
  const { dados, erro, busy, rodar } = useCarregar(() => api('GET', '/orcamentos-publicos'), [], '/orcamentos-publicos');
  const [orcando, setOrcando] = useState(null);
  const [preparando, setPreparando] = useState(null);
  if (!dados && (busy || erro)) return <Exemplos tipo="pedidos" erro={busy ? null : erro} onTentar={rodar} />;
  if (!dados) return null;
  return (
    <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
      <Aviso texto="Escolas, prefeituras e órgãos cadastrados no Realyz pedem orçamento aqui. O Realyz junta os 3 orçamentos e entrega ao órgão. Os valores ficam fechados até o prazo acabar." />
      {dados.podeOrcar && dados.assinante === false ? (
        <TouchableOpacity onPress={irPlano} style={[s.faixa, { borderColor: colors.primary, borderWidth: 1.5 }]}>
          <Ionicons name="star-outline" size={18} color={colors.primaryDark} />
          <Text style={[s.txt, { flex: 1, marginLeft: 8 }]}>Sem o plano, você vê uma prévia dos pedidos. Para ver completo e mandar orçamento, assine o plano Licitante ({brl(dados.precoPlano || 29.9)} por mês).</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.primaryDark} />
        </TouchableOpacity>
      ) : null}
      {!dados.podeOrcar ? <Aviso icon="lock-closed-outline" texto="Para orçar, crie o seu perfil de trabalho com CNPJ (MEI, ME ou EPP) no Perfil › Perfil de trabalho." /> : null}
      <BotaoRanking />
      {!dados.pedidos.length ? <Aviso texto="Nenhum pedido aberto nas cidades que você acompanha. Escolha as cidades na aba Licitações." /> : null}
      {dados.pedidos.map((p) => (
        <View key={p.id} style={s.card}>
          <Row>
            <Text style={s.tag}>{p.categoria}</Text>
            <Text style={[s.mini, { marginLeft: 'auto', color: colors.primaryDark, fontWeight: '700' }]}>{falta(p.prazo)}</Text>
          </Row>
          <Text style={s.obj}>{p.titulo}</Text>
          <Row style={{ flexWrap: 'wrap' }}>
            <TouchableOpacity onPress={() => p.orgao && abrirPerfilOrgao(p.orgao.id)}><Text style={[s.mini, { color: colors.primaryDark, fontWeight: '700' }]}>{p.orgao ? p.orgao.nome : ''}</Text></TouchableOpacity>
            <Text style={s.mini}> · {p.cidade}</Text>
            <SeloGov selo={p.orgao && p.orgao.selo} style={{ marginLeft: 6 }} />
          </Row>
          <LinhaLicitacao licitacao={p.licitacao} />
          <Text style={s.txt}>{p.descricao}</Text>
          {p.itens.map((i, k) => <Text key={k} style={s.mini}>• {i.quantidade} {i.unidade} · {i.descricao}</Text>)}
          {p.documentos && p.documentos.length ? <Text style={s.mini}>📁 Pede: {p.documentos.map((d) => d.nome).join(' · ')}</Text> : null}
          {p.portes && p.portes.length < 4 ? <Text style={s.mini}>👤 Aceita: {p.portes.map((x) => x.nome).join(', ')}</Text> : null}
          {p.exigeFotos ? <Text style={s.mini}>📷 Pede fotos do serviço pronto no relatório final</Text> : null}
          <Anexos anexos={p.anexos} />
          {p.meuOrcamento ? (
            <Text style={[s.txt, { color: colors.success, marginTop: 6 }]}>✅ Você orçou {brl(p.meuOrcamento.total)}. {p.meuOrcamento.avisoTaxa}.</Text>
          ) : p.previa ? (
            <TouchableOpacity onPress={irPlano} style={s.cadeado} accessibilityLabel="Assinar para ver o pedido completo">
              <Row>
                <Ionicons name="lock-closed" size={18} color={colors.primaryDark} />
                <Text style={[s.txt, { fontWeight: '800', marginLeft: 6, flex: 1 }]}>Prévia do pedido</Text>
              </Row>
              <Text style={[s.mini, { marginTop: 4 }]}>
                No pedido completo: {[p.resumo.itens ? `${p.resumo.itens} ite${p.resumo.itens > 1 ? 'ns' : 'm'} com quantidades` : 'a descrição inteira', p.resumo.anexos ? `${p.resumo.anexos} foto${p.resumo.anexos > 1 ? 's' : ''} ou arquivo${p.resumo.anexos > 1 ? 's' : ''}` : null, p.resumo.documentos ? 'os documentos que o órgão pede' : null, p.resumo.licitacao ? 'o número da licitação' : null].filter(Boolean).join(', ')}.
              </Text>
              <Text style={[s.link, { marginTop: 6 }]}>Assine o plano Licitante para ver completo e mandar orçamento ›</Text>
            </TouchableOpacity>
          ) : dados.podeOrcar ? (
            <Button small title="Mandar orçamento" style={{ marginTop: 8, alignSelf: 'flex-start' }} onPress={() => setPreparando(p)} />
          ) : null}
        </View>
      ))}
      {preparando ? <Preparar pedido={preparando} onClose={() => setPreparando(null)} onComecar={() => (setOrcando(preparando), setPreparando(null))} onPasta={() => (setPreparando(null), irPasta())} /> : null}
      {orcando ? <Orcar pedido={orcando} cnpjs={dados.cnpjs} onClose={() => setOrcando(null)} onEnviado={() => (setOrcando(null), rodar())} /> : null}
    </ScrollView>
  );
}

function Orcar({ pedido, cnpjs, onClose, onEnviado }) {
  const insets = useSafeAreaInsets();
  const [valor, setValor] = useState('');
  const [frete, setFrete] = useState('');
  const [prazo, setPrazo] = useState('');
  const [validade, setValidade] = useState('30');
  const [obs, setObs] = useState('');
  const [cnpj, setCnpj] = useState(cnpjs[0] ? cnpjs[0].cnpj : '');
  const [decl, setDecl] = useState(false);
  const [autorizo, setAutorizo] = useState(false);
  const [chavePix, setChavePix] = useState('');
  const docs = pedido.documentos || [];
  const [busy, setBusy] = useState(false);
  const base = num(valor) || 0;
  const fr = num(frete) || 0;
  // 5% até R$ 40 mil e 3% sobre o que passar (igual ao servidor).
  const sub = base + fr;
  const taxa = Math.round((Math.min(sub, 40000) * 5 + Math.max(0, sub - 40000) * 3)) / 100;
  const total = base + fr + taxa;
  const enviar = async () => {
    if (!(base >= 1)) return Alert.alert('Valor', 'Digite o valor do serviço ou dos produtos (sem a taxa do Realyz).');
    if (!prazo.trim()) return Alert.alert('Prazo', 'Diga em quanto tempo entrega ou executa (ex.: 5 dias úteis).');
    if (chavePix.trim().length < 5) return Alert.alert('Chave Pix', 'Digite a chave Pix da conta da sua empresa. É nela que o órgão vai pagar você.');
    if (!decl) return Alert.alert('Declaração', 'Marque a declaração antes de enviar.');
    if (docs.length && !autorizo) return Alert.alert('Documentos', 'Autorize o envio dos seus documentos a este órgão.');
    Alert.alert('Enviar orçamento?', `Total para o órgão: ${brl(total)} (inclui ${brl(taxa)} de taxa do Realyz). Depois de enviado, o orçamento não muda.`, [
      { text: 'Voltar', style: 'cancel' },
      {
        text: 'Enviar',
        onPress: async () => {
          setBusy(true);
          try {
            await api('POST', `/orcamentos-publicos/${pedido.id}/orcar`, { cnpj, valor: base, frete: fr, prazoEntrega: prazo, validadeDias: Number(validade) || 30, observacao: obs, chavePix: chavePix.trim(), declaracao: true, autorizoDocs: autorizo });
            Alert.alert('Orçamento enviado ✅', 'O órgão vê os orçamentos quando o prazo acabar. Você recebe o aviso do resultado.');
            onEnviado();
          } catch (e) {
            Alert.alert('Não foi enviado', e.message);
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardLift style={{ flex: 1 }}>
        <View style={s.fundo}>
          <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={onClose} />
          <View style={[s.folha, { paddingBottom: 16 + insets.bottom }]}>
            <Row>
              <Text style={s.h2} numberOfLines={2}>Orçamento · {pedido.titulo}</Text>
              <TouchableOpacity onPress={onClose} style={{ marginLeft: 'auto', padding: 4 }} accessibilityLabel="Fechar"><Ionicons name="close" size={22} color={colors.muted} /></TouchableOpacity>
            </Row>
            <ScrollView style={{ maxHeight: 520 }} keyboardShouldPersistTaps="handled">
              {cnpjs.length > 1 ? (
                <View style={s.chips}>{cnpjs.map((c) => <Chip key={c.cnpj} label={c.nome} active={cnpj === c.cnpj} onPress={() => setCnpj(c.cnpj)} />)}</View>
              ) : null}
              <Text style={s.label}>Valor do serviço ou dos produtos (R$)</Text>
              <TextInput value={valor} onChangeText={setValor} keyboardType="decimal-pad" placeholder="Sem a taxa do Realyz" placeholderTextColor={colors.muted} style={s.input} />
              <Text style={s.label}>Frete (R$, se tiver)</Text>
              <TextInput value={frete} onChangeText={setFrete} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={colors.muted} style={s.input} />
              <Text style={s.label}>Prazo de entrega ou execução</Text>
              <TextInput value={prazo} onChangeText={setPrazo} placeholder="Ex.: 5 dias úteis" placeholderTextColor={colors.muted} style={s.input} />
              <Text style={s.label}>Validade da proposta (dias)</Text>
              <TextInput value={validade} onChangeText={(t) => setValidade(so(t))} keyboardType="number-pad" maxLength={2} style={s.input} />
              <Text style={s.label}>Chave Pix da empresa (para o órgão pagar você)</Text>
              <TextInput value={chavePix} onChangeText={setChavePix} autoCapitalize="none" autoCorrect={false} placeholder="CNPJ, e-mail, celular ou chave aleatória" placeholderTextColor={colors.muted} style={s.input} />
              <Text style={s.mini}>Use a chave da conta no nome da empresa que está orçando. Se for escolhido, o órgão paga o total direto nela; o dinheiro não passa pelo Realyz.</Text>
              <Text style={s.label}>Observação (opcional)</Text>
              <TextInput value={obs} onChangeText={setObs} multiline placeholder="Garantia, marca equivalente, condições…" placeholderTextColor={colors.muted} style={[s.input, { minHeight: 60 }]} />
              <View style={s.total}>
                <Text style={s.mini}>Valor {brl(base)}{fr ? ` + frete ${brl(fr)}` : ''} + taxa Realyz {brl(taxa)}</Text>
                <Text style={s.totalTxt}>Total para o órgão: {brl(total)}</Text>
                {total > 81000 ? <Text style={[s.mini, { color: colors.danger }]}>Se você for MEI: esse valor sozinho passa do teto anual do MEI (R$ 81 mil em 2026). Fale com um contador antes de enviar.</Text> : null}
                <Text style={s.mini}>Taxa da plataforma Realyz: 5% até R$ 40 mil e 3% sobre o que passar disso. Ela aparece escrita no orçamento e só é cobrada se você for escolhido e o serviço for concluído.</Text>
              </View>
              <TouchableOpacity onPress={() => setDecl(!decl)} style={[s.opcao, decl && s.opcaoOn]}>
                <Ionicons name={decl ? 'checkbox' : 'square-outline'} size={18} color={colors.primaryDark} />
                <Text style={[s.txt, { flex: 1, marginLeft: 8 }]}>Declaro que este orçamento é da minha empresa, feito sem combinar preço com outras empresas.</Text>
              </TouchableOpacity>
              {docs.length ? (
                <TouchableOpacity onPress={() => setAutorizo(!autorizo)} style={[s.opcao, autorizo && s.opcaoOn]}>
                  <Ionicons name={autorizo ? 'checkbox' : 'square-outline'} size={18} color={colors.primaryDark} />
                  <Text style={[s.txt, { flex: 1, marginLeft: 8 }]}>Autorizo o Realyz a entregar a este órgão os documentos pedidos ({docs.map((d) => d.nome).join(', ')}).</Text>
                </TouchableOpacity>
              ) : null}
              <Button title={busy ? 'Enviando…' : 'Enviar orçamento'} disabled={busy} onPress={enviar} style={{ marginTop: 12 }} />
            </ScrollView>
          </View>
        </View>
      </KeyboardLift>
    </Modal>
  );
}

// Fotos e arquivos que o órgão anexou ao pedido (abrem com a conta, no app de fotos ou de PDF).
function Anexos({ anexos }) {
  if (!anexos || !anexos.length) return null;
  return (
    <View style={[s.chips, { marginTop: 6 }]}>
      {anexos.map((a, i) => (
        <TouchableOpacity key={i} style={s.anexo} onPress={() => abrirArquivoProtegido(a.arquivo, { mime: a.mime, nome: a.mime === 'application/pdf' ? 'anexo.pdf' : 'foto.jpg' })}>
          <Ionicons name={a.mime && a.mime.startsWith('image/') ? 'image-outline' : 'document-outline'} size={14} color={colors.primaryDark} />
          <Text style={s.anexoTxt} numberOfLines={1}>{a.nome}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

// Escolhe arquivos do celular e envia ao servidor (fotos e/ou PDF). Devolve [{ arquivo, nome, mime }].
async function escolherEEnviar(tipos) {
  const r = await DocumentPicker.getDocumentAsync({ type: tipos, multiple: true, copyToCacheDirectory: true });
  if (r.canceled || !r.assets) return [];
  const out = [];
  for (const a of r.assets.slice(0, 10)) {
    const mime = a.mimeType || (/\.pdf$/i.test(a.name || '') ? 'application/pdf' : 'image/jpeg');
    out.push({ arquivo: await uploadMedia(a.uri, mime, 'privado'), nome: (a.name || '').replace(/\.[^.]+$/, '').slice(0, 60), mime });
  }
  return out;
}

// Relatório final do vencedor: texto, fotos do serviço pronto e compras feitas pelo Realyz (com as notas).
function Relatorio({ orc, onClose, onEnviado }) {
  const insets = useSafeAreaInsets();
  const [texto, setTexto] = useState('');
  const [fotos, setFotos] = useState([]);
  const [compras, setCompras] = useState(null);
  const [sel, setSel] = useState([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api('GET', '/orcamentos-publicos/compras').then(setCompras).catch(() => setCompras([]));
  }, []);
  const addFotos = async () => {
    try {
      setBusy(true);
      setFotos([...fotos, ...(await escolherEEnviar(['image/jpeg', 'image/png']))].slice(0, 20));
    } catch (e) {
      Alert.alert('Fotos', e.message);
    } finally {
      setBusy(false);
    }
  };
  const enviar = async () => {
    if (texto.trim().length < 20) return Alert.alert('Relatório', 'Conte o que foi feito: materiais, etapas e data de término.');
    if (orc.exigeFotos && !fotos.length) return Alert.alert('Fotos', 'O órgão pediu fotos do serviço pronto.');
    setBusy(true);
    try {
      await api('POST', `/orcamentos-publicos/meus/${orc.id}/relatorio`, { texto, fotos: fotos.map((f) => f.arquivo), pedidos: sel });
      Alert.alert('Relatório enviado ✅', 'O órgão confere e marca o serviço como concluído.');
      onEnviado();
    } catch (e) {
      Alert.alert('Não foi enviado', e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardLift style={{ flex: 1 }}>
        <View style={s.fundo}>
          <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={onClose} />
          <View style={[s.folha, { paddingBottom: 16 + insets.bottom }]}>
            <Row>
              <Text style={s.h2} numberOfLines={2}>Relatório final · {orc.titulo}</Text>
              <TouchableOpacity onPress={onClose} style={{ marginLeft: 'auto', padding: 4 }} accessibilityLabel="Fechar"><Ionicons name="close" size={22} color={colors.muted} /></TouchableOpacity>
            </Row>
            <ScrollView style={{ maxHeight: 560 }} keyboardShouldPersistTaps="handled">
              <Text style={s.label}>O que foi feito</Text>
              <TextInput value={texto} onChangeText={setTexto} multiline placeholder="Materiais usados, etapas, data de término, garantia…" placeholderTextColor={colors.muted} style={[s.input, { minHeight: 90 }]} />
              <Text style={s.label}>Fotos do serviço pronto{orc.exigeFotos ? ' (o órgão pediu)' : ' (opcional)'}</Text>
              <Text style={s.mini}>{fotos.length} foto(s)</Text>
              <Button small variant="light" title={busy ? 'Enviando…' : '+ Fotos'} disabled={busy} onPress={addFotos} style={{ marginTop: 6, alignSelf: 'flex-start' }} />
              <Text style={s.label}>Compras de material pelo Realyz (as notas entram no relatório)</Text>
              {!compras ? <ActivityIndicator color={colors.primaryDark} /> : !compras.length ? <Text style={s.mini}>Nenhuma compra nos últimos 90 dias.</Text> : compras.map((c) => {
                const on = sel.includes(c.id);
                return (
                  <TouchableOpacity key={c.id} onPress={() => setSel(on ? sel.filter((x) => x !== c.id) : [...sel, c.id])} style={s.docLinha}>
                    <Ionicons name={on ? 'checkbox' : 'square-outline'} size={18} color={colors.primaryDark} />
                    <Text style={[s.txt, { flex: 1, marginLeft: 8 }]}>{c.loja} · {brl(c.total)} · {dia(c.data)}</Text>
                  </TouchableOpacity>
                );
              })}
              <Button title={busy ? 'Aguarde…' : 'Enviar relatório'} disabled={busy} onPress={enviar} style={{ marginTop: 12 }} />
            </ScrollView>
          </View>
        </View>
      </KeyboardLift>
    </Modal>
  );
}

// ── Pasta de documentos (certidões, cartão CNPJ...) ──
const dataBR = (iso) => (iso ? iso.split('-').reverse().join('/') : '');
const dataISO = (br) => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(br || '').trim());
  return m ? `${m[3]}-${m[2]}-${m[1]}` : '';
};
function PastaDocumentos() {
  const { dados, rodar } = useCarregar(() => api('GET', '/trabalho/documentos'));
  const [editando, setEditando] = useState(null);
  const [validade, setValidade] = useState('');
  const [codigo, setCodigo] = useState('');
  const [busy, setBusy] = useState(false);
  if (!dados) return <ActivityIndicator color={colors.primaryDark} style={{ margin: 12 }} />;
  const abrir = (d) => {
    setEditando(d);
    setValidade(dataBR(d.validade));
    setCodigo(d.codigo || '');
  };
  const enviar = async () => {
    const d = editando;
    if (d.pedeValidade && !dataISO(validade)) return Alert.alert('Validade', 'Digite a data de validade da certidão (dd/mm/aaaa).');
    const r = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/jpeg', 'image/png'], copyToCacheDirectory: true });
    if (r.canceled || !r.assets || !r.assets[0]) return;
    const a = r.assets[0];
    setBusy(true);
    try {
      const url = await uploadMedia(a.uri, a.mimeType || (/\.pdf$/i.test(a.name || '') ? 'application/pdf' : 'image/jpeg'), 'privado');
      await api('PUT', `/trabalho/documentos/${d.tipo}`, { arquivo: url, validade: d.pedeValidade ? dataISO(validade) : undefined, codigo });
      setEditando(null);
      rodar();
    } catch (e) {
      Alert.alert('Não foi possível', e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={s.card}>
      <Text style={s.h2}>📁 Pasta de documentos</Text>
      <Text style={s.mini}>Envie uma vez. Quando um órgão pedir, eles vão junto com o seu orçamento, só para aquele órgão. Avisamos antes de cada certidão vencer.</Text>
      {dados.map((d) => (
        <View key={d.tipo} style={s.docLinha}>
          <Ionicons name={d.valido ? 'checkmark-circle' : d.enviado ? 'alert-circle' : 'ellipse-outline'} size={18} color={d.valido ? colors.success : d.enviado ? colors.danger : colors.muted} />
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={s.txt}>{d.nome}</Text>
            <Text style={s.mini}>{d.enviado ? (d.valido ? (d.validade ? `Válida até ${dataBR(d.validade)}` : 'Enviado') : `Venceu em ${dataBR(d.validade)}: envie uma nova`) : d.onde}</Text>
          </View>
          {d.enviado ? <TouchableOpacity onPress={() => abrirArquivoProtegido(d.arquivo, { mime: d.mime, nome: d.mime === 'application/pdf' ? `${d.tipo}.pdf` : `${d.tipo}.jpg` })}><Text style={s.link}>Ver</Text></TouchableOpacity> : null}
          <TouchableOpacity onPress={() => abrir(d)}><Text style={s.link}>{d.enviado ? 'Trocar' : 'Enviar'}</Text></TouchableOpacity>
        </View>
      ))}
      {editando ? (
        <View style={s.total}>
          <Text style={s.h2}>{editando.nome}</Text>
          {editando.pedeValidade ? (
            <>
              <Text style={s.label}>Válida até (está escrito na certidão)</Text>
              <TextInput value={validade} onChangeText={setValidade} keyboardType="number-pad" maxLength={10} placeholder="dd/mm/aaaa" placeholderTextColor={colors.muted} style={s.input} />
            </>
          ) : null}
          <Text style={s.label}>Código de autenticidade (se tiver)</Text>
          <TextInput value={codigo} onChangeText={setCodigo} maxLength={80} placeholder="Para o órgão conferir no site oficial" placeholderTextColor={colors.muted} style={s.input} />
          <Row style={{ gap: 8, marginTop: 10 }}>
            <Button small title={busy ? 'Enviando…' : 'Escolher arquivo (PDF ou foto)'} disabled={busy} onPress={enviar} />
            <Button small variant="light" title="Cancelar" onPress={() => setEditando(null)} />
          </Row>
        </View>
      ) : null}
    </View>
  );
}

// ── Aba Meus orçamentos ──
function Meus({ irPlano }) {
  const { dados, erro, busy, rodar } = useCarregar(() => api('GET', '/orcamentos-publicos/meus'));
  const { dispatch } = useStore();
  const [relatando, setRelatando] = useState(null);
  const nota = async (o) => {
    try {
      const r = await api('POST', `/orcamentos-publicos/meus/${o.id}/nota`, {});
      Alert.alert('Nota emitida 🧾', `Nota de ${brl(r.valor)} emitida no seu CNPJ, no nome do órgão.`, [{ text: 'Ver a nota', onPress: () => Linking.openURL(r.link) }, { text: 'OK' }]);
      rodar();
    } catch (e) {
      Alert.alert('Nota não emitida', `${e.message}\n\nVocê também pode emitir no Emissor Nacional (nfse.gov.br).`);
    }
  };
  if (busy && !dados) return <ActivityIndicator color={colors.primaryDark} style={{ marginTop: 30 }} />;
  if (erro) return <ScrollView contentContainerStyle={{ padding: 16 }}><Aviso icon="alert-circle-outline" texto={erro.message} /></ScrollView>;
  if (!dados) return null;
  const rotulo = { enviado: 'Aguardando o órgão', vencedor: 'Escolhido 🎉', nao_escolhido: 'Não escolhido' };
  return (
    <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
      <CaixaInteresses irPlano={irPlano} />
      <PastaDocumentos />
      <MinhasAvaliacoes />
      <Text style={[s.h2, { marginTop: 6 }]}>Meus orçamentos</Text>
      {!dados.length ? <Aviso texto="Você ainda não mandou orçamento. Os pedidos dos órgãos aparecem na aba Pedidos." /> : null}
      {dados.map((o) => (
        <View key={o.id} style={s.card}>
          <Row>
            <Text style={s.tag}>{rotulo[o.status] || o.status}</Text>
            <Text style={[s.mini, { marginLeft: 'auto' }]}>{dia(o.enviadoEm)}</Text>
          </Row>
          <Text style={s.obj}>{o.titulo}</Text>
          <Text style={s.mini}>{o.orgao}</Text>
          <Text style={s.txt}>Total {brl(o.total)} · {o.avisoTaxa}</Text>
          {o.status === 'vencedor' ? (
            <>
              {o.pedidoStatus === 'escolhido' && !o.relatorio ? <Text style={s.mini}>Combine a execução com o órgão. No fim, mande o relatório, pague a taxa do Realyz e leia o QR Code do órgão para concluir.</Text> : null}
              {o.rede ? (
                <View style={[s.total, { marginTop: 8 }]}>
                  <Text style={s.txt}>🤝 {o.rede.dica}</Text>
                  <Button small variant="light" title="Comprar o material com desconto" style={{ marginTop: 6, alignSelf: 'flex-start' }} onPress={() => dispatch({ type: 'NAV_REQUEST', go: { tab: 'home' } })} />
                </View>
              ) : null}
              {o.pedidoStatus === 'escolhido' ? (
                o.relatorio ? null : <Button small title="Fazer o relatório final" style={{ marginTop: 8, alignSelf: 'flex-start' }} onPress={() => setRelatando(o)} />
              ) : null}
              <ConclusaoDoPrestador orc={o} onChange={rodar} />
              {o.notaChave ? <Text style={[s.txt, { color: colors.success }]}>🧾 Nota emitida</Text> : <Button small variant="light" title="Emitir nota pelo Realyz" style={{ marginTop: 8, alignSelf: 'flex-start' }} onPress={() => nota(o)} />}
            </>
          ) : null}
        </View>
      ))}
      {relatando ? <Relatorio orc={relatando} onClose={() => setRelatando(null)} onEnviado={() => (setRelatando(null), rodar())} /> : null}
    </ScrollView>
  );
}

// ── Aba Órgão ──
const PDF_CSS = '.pg{page-break-before:always}.doc{margin:10px 0}.doc img{max-width:100%;max-height:900px;margin-top:6px;border:1px solid #E6DAC0}body{font-family:Helvetica,Arial,sans-serif;color:#14120E;padding:24px}h1{font-size:18px;margin:0 0 4px}h2{font-size:14px;margin:18px 0 6px}table{width:100%;border-collapse:collapse;font-size:11px}td,th{border:1px solid #E6DAC0;padding:6px;text-align:left}th{background:#F7EEDA}.m{color:#5B564B;font-size:11px}';
const esc = (t) => String(t == null ? '' : t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
// Baixa um documento protegido e devolve em base64 (para pôr a foto da certidão dentro do PDF).
async function base64Protegido(path) {
  const token = await authToken();
  if (Platform.OS === 'web') {
    const r = await fetch(API_URL + path, { headers: { Authorization: `Bearer ${token}` } });
    if (!r.ok) return null;
    const blob = await r.blob();
    return await new Promise((res) => {
      const fr = new FileReader();
      fr.onload = () => res(String(fr.result).split(',')[1] || null);
      fr.onerror = () => res(null);
      fr.readAsDataURL(blob);
    });
  }
  const d = await FileSystem.downloadAsync(API_URL + path, `${FileSystem.cacheDirectory}doc-${Date.now()}`, { headers: { Authorization: `Bearer ${token}` } });
  if (d.status !== 200) return null;
  return FileSystem.readAsStringAsync(d.uri, { encoding: 'base64' });
}

// Relatório final dentro do PDF: texto, fotos do serviço pronto e compras com as notas.
async function relatorioHtml(o) {
  const r = o.relatorio;
  if (!r) return '';
  const fotos = [];
  for (const f of r.fotos || []) {
    const b64 = await base64Protegido(f.arquivo).catch(() => null);
    if (b64) fotos.push(`<img src="data:${f.mime};base64,${b64}">`);
  }
  const compras = (r.compras || []).map((c) => `<li>${esc(c.loja)} (CNPJ ${esc(c.cnpjLoja)}) · ${brl(c.total)} · ${diaHora(c.data)}${c.nota && c.nota.chave ? ` · NF-e ${esc(c.nota.chave)}` : ''}</li>`).join('');
  return `<h2>Relatório final do serviço</h2><div class="m">Enviado em ${diaHora(r.enviadoEm)}</div><div>${esc(r.texto)}</div>${compras ? `<div><b>Material comprado pelo Realyz</b><ul>${compras}</ul></div>` : ''}${fotos.length ? `<div class="doc">${fotos.join('<br>')}</div>` : ''}`;
}

// PDF completo para o órgão: consolidação, cada orçamento numa página, os documentos de cada empresa
// (fotos dentro do PDF; PDFs listados com o código para conferir) e o QR Code de conferência.
// Número da licitação do órgão ligada ao pedido (com o link do edital, se tiver).
function LinhaLicitacao({ licitacao }) {
  if (!licitacao) return null;
  return (
    <TouchableOpacity disabled={!licitacao.link} onPress={() => licitacao.link && Linking.openURL(licitacao.link)}>
      <Text style={[s.mini, { color: colors.primaryDark, fontWeight: '700' }]}>
        🏛️ Para a licitação {licitacao.numero || ''}{licitacao.processo ? `${licitacao.numero ? ' · ' : ''}processo ${licitacao.processo}` : ''}{licitacao.link ? ' · ver edital' : ''}
      </Text>
    </TouchableOpacity>
  );
}

async function pdfConsolidacao(c) {
  const linhas = c.orcamentos.map((o, i) => `<tr><td>${i + 1}</td><td>${esc(o.empresa)}<br><span class="m">CNPJ ${esc(o.cnpj)}${o.reputacao && o.reputacao.total ? `<br>Avaliação no Realyz: ${String(o.reputacao.media).replace('.', ',')} de 5 (${o.reputacao.total})` : ''}</span></td><td>${brl(o.valorBase)}</td><td>${brl(o.frete)}</td><td>${brl(o.taxa)}</td><td><b>${brl(o.total)}</b>${o.menor ? ' (menor)' : ''}</td><td>${esc(o.prazoEntrega)}</td><td>${o.validadeDias} dias</td><td>${diaHora(o.enviadoEm)}</td><td>${o.escolhido ? 'ESCOLHIDO' : ''}${o.alerta ? '<br>⚠ ' + esc(o.alerta) : ''}</td></tr>`).join('');
  const itens = (c.pedido.itens || []).map((i) => `<li>${esc(i.quantidade)} ${esc(i.unidade)} · ${esc(i.descricao)}</li>`).join('');
  const paginas = [];
  for (const [i, o] of c.orcamentos.entries()) {
    const docs = [];
    for (const d of o.documentos || []) {
      const info = `<b>${esc(d.nome)}</b>${d.validade ? ` · válida até ${dataBR(d.validade)}` : ''}${d.codigo ? ` · código de autenticidade ${esc(d.codigo)}` : ''}`;
      if (/^image\//.test(d.mime)) {
        const b64 = await base64Protegido(d.arquivo).catch(() => null);
        docs.push(`<div class="doc">${info}${b64 ? `<br><img src="data:${d.mime};base64,${b64}">` : '<br><span class="m">(abra no app para ver)</span>'}</div>`);
      } else {
        docs.push(`<div class="doc">${info}<br><span class="m">Arquivo PDF anexado no Realyz: abra no app, na tela do pedido, para ver e imprimir.</span></div>`);
      }
    }
    paginas.push(`<div class="pg"><h2>Orçamento ${i + 1} · ${esc(o.empresa)}</h2>
<div>CNPJ ${esc(o.cnpj)} · enviado em ${diaHora(o.enviadoEm)}${o.escolhido ? ' · <b>ESCOLHIDO</b>' : ''}</div>
<table><tr><th>Valor</th><th>Frete</th><th>Taxa da plataforma Realyz</th><th>Total</th></tr><tr><td>${brl(o.valorBase)}</td><td>${brl(o.frete)}</td><td>${brl(o.taxa)}</td><td><b>${brl(o.total)}</b></td></tr></table>
<div>Prazo de entrega ou execução: ${esc(o.prazoEntrega)} · validade da proposta: ${o.validadeDias} dias</div>
${o.observacao ? `<div>Observação: ${esc(o.observacao)}</div>` : ''}
<div class="m">Inclui a taxa da plataforma Realyz (5% até R$ 40 mil e 3% sobre o que passar). A empresa declarou que o orçamento é dela, sem combinação de preço com outras empresas.</div>
${docs.length ? `<h2>Documentos da empresa</h2>${docs.join('')}` : ''}${await relatorioHtml(o)}</div>`);
  }
  const qr = c.linkConferencia ? qrSvg(c.linkConferencia, 110) : '';
  const html = `<html><head><meta charset="utf-8"><style>${PDF_CSS}</style></head><body>
<div style="display:flex;justify-content:space-between;align-items:flex-start"><div><h1>${esc(c.titulo)}</h1><div class="m">${esc(c.orgao && c.orgao.nome)} · CNPJ ${esc(c.orgao && c.orgao.cnpj)}</div></div>
<div style="text-align:center">${qr}<div class="m">Conferir: ${esc(c.codigo || '')}</div></div></div>
<h2>Objeto</h2><div><b>${esc(c.pedido.titulo)}</b> (${esc(c.pedido.categoria)})</div>${c.pedido.licitacao ? `<div>Licitação ${esc(c.pedido.licitacao.numero || '')}${c.pedido.licitacao.processo ? ` · processo ${esc(c.pedido.licitacao.processo)}` : ''}</div>` : ''}<div>${esc(c.pedido.descricao)}</div>${itens ? `<ul>${itens}</ul>` : ''}
<div class="m">Pedido publicado em ${diaHora(c.pedido.publicadoEm)} · prazo para orçamentos até ${diaHora(c.pedido.prazo)}</div>
<h2>Orçamentos recebidos (${c.orcamentos.length})</h2>
<table><tr><th>#</th><th>Empresa</th><th>Valor</th><th>Frete</th><th>Taxa Realyz</th><th>Total</th><th>Prazo</th><th>Validade</th><th>Enviado em</th><th>Situação</th></tr>${linhas}</table>
${c.escolha ? `<h2>Justificativa da escolha</h2><div>${esc(c.escolha.motivo)}</div>` : ''}
<p class="m">${esc(c.observacao)}</p>
<p class="m">Para conferir que nada mudou depois do envio, aponte a câmera para o QR Code ou abra ${esc(c.linkConferencia || '')}.</p>
<p style="margin-top:40px">______________________________________<br>Responsável</p>
${paginas.join('')}
<p class="m">Gerado pelo Realyz em ${diaHora(c.geradoEm)}.</p></body></html>`;
  await Print.printAsync({ html });
}

// Solicitações do órgão público (tela Solicitações do perfil Órgão). O cadastro do órgão é feito no
// "Cadastre-se › Órgão público"; aqui ficam os pedidos de orçamento, a escolha e o relatório.
export function PedidosOrgao({ abrirNovo = 0 }) {
  const { dados, erro, busy, rodar } = useCarregar(() => Promise.all([api('GET', '/orgao'), api('GET', '/orgao/pedidos')]).then(([a, b]) => ({ ...a, pedidos: b.pedidos })));
  const [novo, setNovo] = useState(false);
  const [aberto, setAberto] = useState(null);
  useEffect(() => {
    if (abrirNovo) setNovo(true);
  }, [abrirNovo]);
  if (busy && !dados) return <ActivityIndicator color={colors.primaryDark} style={{ marginTop: 30 }} />;
  if (erro) return <ScrollView contentContainerStyle={{ padding: 16 }}><Aviso icon="alert-circle-outline" texto={erro.message} /></ScrollView>;
  if (!dados) return null;
  const o = dados.orgao;
  if (!o) return <ScrollView contentContainerStyle={{ padding: 16 }}><Aviso texto="Esta área é da conta de órgão público. Crie em Cadastre-se › Órgão público." /></ScrollView>;
  if (o.status === 'recusado') return <ScrollView contentContainerStyle={{ padding: 16 }}><Aviso icon="close-circle-outline" texto="O cadastro do órgão não foi aprovado. Fale com o suporte do Realyz." /></ScrollView>;
  if (o.status === 'pendente') return <ScrollView contentContainerStyle={{ padding: 16 }}><Aviso icon="time-outline" texto={`${o.nome}: cadastro em análise pelo Realyz. Você recebe o aviso quando for liberado.`} /></ScrollView>;
  return (
    <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
      <Row style={{ flexWrap: 'wrap' }}>
        <Text style={s.h2}>{o.nome}</Text>
        <SeloGov selo={o.selo} style={{ marginLeft: 6 }} />
      </Row>
      <Text style={s.mini}>{o.cidade} · {o.responsavel} ({o.cargo})</Text>
      <Button title="+ Nova solicitação" onPress={() => setNovo(true)} style={{ marginVertical: 12 }} />
      <BotaoRanking ibge={o.ibge} />
      {!dados.pedidos.length ? <Aviso texto="Nenhum pedido ainda. Descreva o que precisa (sem marca) e os prestadores da cidade mandam os orçamentos." /> : null}
      {dados.pedidos.map((p) => (
        <TouchableOpacity key={p.id} style={s.card} onPress={() => setAberto(p.id)}>
          <Row>
            <Text style={s.tag}>{{ aberto: p.prazoAcabou ? 'Prazo encerrado' : 'Recebendo orçamentos', escolhido: 'Escolhido', concluido: 'Concluído', cancelado: 'Cancelado' }[p.status]}</Text>
            <Text style={[s.mini, { marginLeft: 'auto' }]}>{p.recebidos} orçamento(s)</Text>
          </Row>
          <Text style={s.obj}>{p.titulo}</Text>
          <LinhaLicitacao licitacao={p.licitacao} />
          <Text style={s.mini}>Prazo {diaHora(p.prazo)}</Text>
        </TouchableOpacity>
      ))}
      {novo ? <NovoPedido categorias={dados.categorias} tiposDocumento={dados.tiposDocumento} portes={dados.portes} onClose={() => setNovo(false)} onCriado={() => (setNovo(false), rodar())} /> : null}
      {aberto ? <PedidoDono id={aberto} onClose={() => (setAberto(null), rodar())} /> : null}
    </ScrollView>
  );
}

function NovoPedido({ categorias, tiposDocumento = [], portes: portesLista = [], onClose, onCriado }) {
  const insets = useSafeAreaInsets();
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [categoria, setCategoria] = useState('Manutenção e reparos');
  const [itens, setItens] = useState([{ descricao: '', quantidade: '1', unidade: 'un' }]);
  const [dias, setDias] = useState('5');
  const [docsPedidos, setDocsPedidos] = useState([]);
  const [portes, setPortes] = useState(portesLista.map((x) => x.porte));
  const [anexos, setAnexos] = useState([]);
  const [exigeFotos, setExigeFotos] = useState(false);
  const [subindo, setSubindo] = useState(false);
  const [numeroLic, setNumeroLic] = useState('');
  const [processo, setProcesso] = useState('');
  const [lic, setLic] = useState(null);
  const [buscandoLic, setBuscandoLic] = useState(false);
  const buscarLic = async () => {
    if (!numeroLic.trim()) return;
    setBuscandoLic(true);
    try {
      const r = await api('GET', '/orgao/licitacao?numero=' + encodeURIComponent(numeroLic.trim()));
      setLic(r);
      if (r.objeto) {
        if (!titulo.trim()) setTitulo(r.objeto.slice(0, 120));
        if (!descricao.trim()) setDescricao(r.objeto);
      }
    } catch (e) {
      setLic(null);
      Alert.alert('Licitação', e.message);
    } finally {
      setBuscandoLic(false);
    }
  };
  const anexar = async () => {
    try {
      setSubindo(true);
      setAnexos([...anexos, ...(await escolherEEnviar(['image/jpeg', 'image/png', 'application/pdf']))].slice(0, 20));
    } catch (e) {
      Alert.alert('Anexos', e.message);
    } finally {
      setSubindo(false);
    }
  };
  const [busy, setBusy] = useState(false);
  const criar = async () => {
    setBusy(true);
    try {
      await api('POST', '/orgao/pedidos', { licitacao: numeroLic.trim() || undefined, processo: processo.trim() || undefined, titulo, descricao, categoria, prazoDias: Number(dias) || 5, documentos: docsPedidos, portes, exigeFotos, anexos: anexos.map((a) => ({ arquivo: a.arquivo, nome: a.nome })), itens: itens.filter((i) => i.descricao.trim()).map((i) => ({ ...i, quantidade: num(i.quantidade) || 1 })) });
      Alert.alert('Pedido publicado ✅', 'Os prestadores e fornecedores da cidade foram avisados ao mesmo tempo. Os orçamentos abrem quando o prazo acabar.');
      onCriado();
    } catch (e) {
      Alert.alert('Não publicou', e.message);
    } finally {
      setBusy(false);
    }
  };
  const mudar = (k, campo, v) => setItens(itens.map((i, j) => (j === k ? { ...i, [campo]: v } : i)));
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardLift style={{ flex: 1 }}>
        <View style={s.fundo}>
          <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={onClose} />
          <View style={[s.folha, { paddingBottom: 16 + insets.bottom }]}>
            <Row>
              <Text style={s.h2}>Novo pedido de orçamento</Text>
              <TouchableOpacity onPress={onClose} style={{ marginLeft: 'auto', padding: 4 }} accessibilityLabel="Fechar"><Ionicons name="close" size={22} color={colors.muted} /></TouchableOpacity>
            </Row>
            <ScrollView style={{ maxHeight: 540 }} keyboardShouldPersistTaps="handled">
              <Text style={s.label}>Número da licitação (se tiver)</Text>
              <Text style={s.mini}>O número que aparece no Portal Nacional de Contratações (PNCP), ou o link do edital. Assim os prestadores sabem que o pedido é para essa licitação do seu órgão.</Text>
              <Row style={{ gap: 6 }}>
                <TextInput value={numeroLic} onChangeText={(t) => { setNumeroLic(t); setLic(null); }} autoCapitalize="none" placeholder="Ex.: 87612826000190-1-000012/2026" placeholderTextColor={colors.muted} style={[s.input, { flex: 1 }]} />
                <Button small title={buscandoLic ? '…' : 'Buscar'} onPress={buscarLic} disabled={buscandoLic || !numeroLic.trim()} />
              </Row>
              {lic ? (
                <View style={s.total}>
                  {lic.encontrada ? (
                    <>
                      <Text style={s.mini}>✅ Licitação do seu órgão{lic.modalidade ? ` · ${lic.modalidade}` : ''}</Text>
                      <Text style={s.txt}>{lic.objeto}</Text>
                      {lic.encerramento ? <Text style={s.mini}>Propostas até {diaHora(lic.encerramento)}. O prazo dos orçamentos acaba antes disso.</Text> : null}
                    </>
                  ) : <Text style={s.mini}>✅ Número do seu órgão. Ainda não encontramos os detalhes no PNCP: preencha o pedido abaixo.</Text>}
                </View>
              ) : null}
              <Text style={s.label}>Número do processo (opcional)</Text>
              <TextInput value={processo} onChangeText={setProcesso} placeholder="Ex.: 123/2026" placeholderTextColor={colors.muted} style={s.input} />
              <Text style={s.label}>Título</Text>
              <TextInput value={titulo} onChangeText={setTitulo} placeholder="Ex.: Reforma da janela da biblioteca" placeholderTextColor={colors.muted} style={s.input} />
              <Text style={s.label}>O que precisa (com medidas, sem marca)</Text>
              <TextInput value={descricao} onChangeText={setDescricao} multiline placeholder="Descreva o serviço ou os produtos" placeholderTextColor={colors.muted} style={[s.input, { minHeight: 70 }]} />
              <Text style={s.label}>Categoria</Text>
              <View style={s.chips}>{categorias.map((c) => <Chip key={c} label={c} active={categoria === c} onPress={() => setCategoria(c)} />)}</View>
              <Text style={s.label}>Itens (opcional)</Text>
              {itens.map((i, k) => (
                <Row key={k} style={{ gap: 6 }}>
                  <TextInput value={i.quantidade} onChangeText={(t) => mudar(k, 'quantidade', t)} keyboardType="decimal-pad" style={[s.input, { width: 56 }]} />
                  <TextInput value={i.unidade} onChangeText={(t) => mudar(k, 'unidade', t)} style={[s.input, { width: 56 }]} />
                  <TextInput value={i.descricao} onChangeText={(t) => mudar(k, 'descricao', t)} placeholder="Ex.: resma de papel A4" placeholderTextColor={colors.muted} style={[s.input, { flex: 1 }]} />
                </Row>
              ))}
              <TouchableOpacity onPress={() => setItens([...itens, { descricao: '', quantidade: '1', unidade: 'un' }])}><Text style={s.link}>+ item</Text></TouchableOpacity>
              <Text style={s.label}>Fotos e arquivos do serviço (como está hoje, plantas, medidas)</Text>
              {anexos.map((a, i) => (
                <Row key={i} style={{ marginTop: 4 }}>
                  <Ionicons name={a.mime.startsWith('image/') ? 'image-outline' : 'document-outline'} size={16} color={colors.primaryDark} />
                  <Text style={[s.txt, { flex: 1, marginLeft: 6 }]} numberOfLines={1}>{a.nome || 'Anexo'}</Text>
                  <TouchableOpacity onPress={() => setAnexos(anexos.filter((_, j) => j !== i))}><Text style={s.link}>Tirar</Text></TouchableOpacity>
                </Row>
              ))}
              <Button small variant="light" title={subindo ? 'Enviando…' : '+ Fotos ou arquivos (PDF)'} disabled={subindo} onPress={anexar} style={{ marginTop: 6, alignSelf: 'flex-start' }} />
              <Text style={s.label}>Quem pode orçar</Text>
              <View style={s.chips}>
                {portesLista.map((x) => {
                  const on = portes.includes(x.porte);
                  return <Chip key={x.porte} label={x.nome} active={on} onPress={() => setPortes(on ? portes.filter((y) => y !== x.porte) : [...portes, x.porte])} />;
                })}
              </View>
              <TouchableOpacity onPress={() => setExigeFotos(!exigeFotos)} style={s.docLinha}>
                <Ionicons name={exigeFotos ? 'checkbox' : 'square-outline'} size={18} color={colors.primaryDark} />
                <Text style={[s.txt, { flex: 1, marginLeft: 8 }]}>Pedir fotos do serviço pronto no relatório final</Text>
              </TouchableOpacity>
              <Text style={s.label}>Documentos que as empresas devem mandar junto</Text>
              {tiposDocumento.map((t) => {
                const on = docsPedidos.includes(t.tipo);
                return (
                  <TouchableOpacity key={t.tipo} onPress={() => setDocsPedidos(on ? docsPedidos.filter((x) => x !== t.tipo) : [...docsPedidos, t.tipo])} style={s.docLinha}>
                    <Ionicons name={on ? 'checkbox' : 'square-outline'} size={18} color={colors.primaryDark} />
                    <Text style={[s.txt, { flex: 1, marginLeft: 8 }]}>{t.nome}</Text>
                  </TouchableOpacity>
                );
              })}
              <Text style={s.mini}>Só orça quem tiver esses documentos em dia. Eles chegam junto com os orçamentos e no PDF.</Text>
              <Text style={s.label}>Prazo para receber orçamentos (dias)</Text>
              <TextInput value={dias} onChangeText={(t) => setDias(so(t))} keyboardType="number-pad" maxLength={2} style={s.input} />
              <Text style={s.mini}>Os orçamentos ficam fechados até o prazo acabar. Cada orçamento mostra a taxa da plataforma Realyz (5% até R$ 40 mil e 3% acima), paga pela empresa escolhida.</Text>
              <Button title={busy ? 'Publicando…' : 'Publicar pedido'} disabled={busy} onPress={criar} style={{ marginTop: 12 }} />
            </ScrollView>
          </View>
        </View>
      </KeyboardLift>
    </Modal>
  );
}

function PedidoDono({ id, onClose }) {
  const insets = useSafeAreaInsets();
  const { dados, rodar } = useCarregar(() => api('GET', `/orgao/pedidos/${id}`), [id]);
  const [motivo, setMotivo] = useState('');
  const [sel, setSel] = useState(null);
  const acao = async (fn) => {
    try {
      await fn();
      rodar();
    } catch (e) {
      Alert.alert('Não foi possível', e.message);
    }
  };
  const escolher = () => acao(() => api('POST', `/orgao/pedidos/${id}/escolher`, { orcamentoId: sel, motivo }));
  const baixar = () => acao(async () => pdfConsolidacao(await api('GET', `/orgao/pedidos/${id}/consolidacao`)));
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardLift style={{ flex: 1 }}>
        <View style={s.fundo}>
          <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={onClose} />
          <View style={[s.folha, { paddingBottom: 16 + insets.bottom }]}>
            <Row>
              <Text style={s.h2} numberOfLines={2}>{dados ? dados.titulo : 'Pedido'}</Text>
              <TouchableOpacity onPress={onClose} style={{ marginLeft: 'auto', padding: 4 }} accessibilityLabel="Fechar"><Ionicons name="close" size={22} color={colors.muted} /></TouchableOpacity>
            </Row>
            {!dados ? <ActivityIndicator color={colors.primaryDark} style={{ margin: 20 }} /> : (
              <ScrollView style={{ maxHeight: 560 }} keyboardShouldPersistTaps="handled">
                <Text style={s.mini}>{dados.recebidos} orçamento(s) · prazo {diaHora(dados.prazo)}</Text>
                {!dados.orcamentos ? <Aviso icon="lock-closed-outline" texto="Os valores ficam fechados até o prazo acabar. Assim ninguém ajusta preço depois de ver o dos outros." /> : null}
                {(dados.orcamentos || []).map((o) => (
                  <TouchableOpacity key={o.id} disabled={!dados.podeEscolher} onPress={() => setSel(o.id)} style={[s.card, sel === o.id && { borderColor: colors.primary, borderWidth: 2 }]}>
                    <Row>
                      <Text style={s.obj}>{brl(o.total)}</Text>
                      {o.menor ? <Text style={[s.tag, { marginLeft: 8 }]}>Menor preço</Text> : null}
                      {o.status === 'vencedor' ? <Text style={[s.tag, { marginLeft: 8 }]}>Escolhido</Text> : null}
                    </Row>
                    <Text style={s.txt}>{o.empresa} · CNPJ {o.cnpj}</Text>
                    <ResumoReputacao r={o.reputacao} />
                    <Text style={s.mini}>{o.avisoTaxa} · prazo {o.prazoEntrega} · validade {o.validadeDias} dias</Text>
                    {o.observacao ? <Text style={s.mini}>{o.observacao}</Text> : null}
                    {o.alerta ? <Text style={[s.mini, { color: colors.danger }]}>⚠ {o.alerta}</Text> : null}
                    {o.relatorio ? (
                      <View style={[s.total, { marginTop: 8 }]}>
                        <Text style={s.h2}>📝 Relatório final</Text>
                        <Text style={s.txt}>{o.relatorio.texto}</Text>
                        <Anexos anexos={o.relatorio.fotos.map((f, i) => ({ ...f, nome: `Foto ${i + 1}` }))} />
                        {o.relatorio.compras.map((c) => (
                          <Row key={c.pedido} style={{ marginTop: 4 }}>
                            <Text style={[s.mini, { flex: 1, marginTop: 0 }]}>🧾 {c.loja} · {brl(c.total)} · {dia(c.data)}</Text>
                            {c.nota && c.nota.link ? <TouchableOpacity onPress={() => Linking.openURL(c.nota.link)}><Text style={s.link}>Nota</Text></TouchableOpacity> : <Text style={s.mini}>nota em emissão</Text>}
                          </Row>
                        ))}
                      </View>
                    ) : null}
                    {(o.documentos || []).map((d) => (
                      <Row key={d.tipo} style={{ marginTop: 4 }}>
                        <Ionicons name="document-attach-outline" size={15} color={colors.primaryDark} />
                        <Text style={[s.mini, { flex: 1, marginLeft: 6, marginTop: 0 }]}>{d.nome}{d.validade ? ` · válida até ${dataBR(d.validade)}` : ''}{d.codigo ? ` · código ${d.codigo}` : ''}</Text>
                        <TouchableOpacity onPress={() => abrirArquivoProtegido(d.arquivo, { mime: d.mime, nome: d.mime === 'application/pdf' ? `${d.tipo}.pdf` : `${d.tipo}.jpg` })}><Text style={s.link}>Abrir</Text></TouchableOpacity>
                      </Row>
                    ))}
                  </TouchableOpacity>
                ))}
                {dados.podeEscolher ? (
                  <>
                    <Text style={s.label}>Motivo da escolha (obrigatório se não for o menor preço ou se vieram menos de 3)</Text>
                    <TextInput value={motivo} onChangeText={setMotivo} multiline placeholder="Ex.: menor preço com prazo menor" placeholderTextColor={colors.muted} style={[s.input, { minHeight: 50 }]} />
                    <Button title="Escolher este orçamento" disabled={!sel} onPress={escolher} style={{ marginTop: 10 }} />
                  </>
                ) : null}
                {dados.status === 'escolhido' || dados.status === 'concluido' ? <ConclusaoDoOrgao pedidoId={id} conclusao={dados.conclusao} onChange={() => rodar()} /> : null}
                {dados.podeAvaliar ? <AvaliarPrestador pedidoId={id} empresa={((dados.orcamentos || []).find((o) => o.status === 'vencedor') || {}).empresa} onFeito={() => rodar()} /> : null}
                <AvaliacaoFeita a={dados.avaliacao} />
                {dados.orcamentos ? <Button title="Baixar PDF completo (pesquisa de preços, orçamentos e documentos)" onPress={baixar} style={{ marginTop: 10 }} /> : null}
                {dados.status === 'aberto' ? <Button variant="light" title="Cancelar pedido" onPress={() => acao(() => api('POST', `/orgao/pedidos/${id}/cancelar`))} style={{ marginTop: 10 }} /> : null}
              </ScrollView>
            )}
          </View>
        </View>
      </KeyboardLift>
    </Modal>
  );
}

// ── Plano Licitante ──
function Plano() {
  const { dados, rodar } = useCarregar(() => api('GET', '/licitacoes/plano'));
  if (!dados) return <ActivityIndicator color={colors.primaryDark} style={{ marginTop: 30 }} />;
  const assinar = () =>
    Alert.alert('Assinar o plano Licitante?', `${brl(dados.preco)} por mês, pagos com o saldo da carteira. Renova sozinho; cancele quando quiser.`, [
      { text: 'Voltar', style: 'cancel' },
      { text: 'Assinar', onPress: () => api('POST', '/licitacoes/plano').then(rodar).catch((e) => Alert.alert('Não assinou', e.message)) },
    ]);
  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <View style={s.card}>
        <Text style={s.h2}>⭐ Plano {dados.nome}</Text>
        <Text style={s.obj}>{brl(dados.preco)}/mês</Text>
        {dados.inclui.map((x) => <Text key={x} style={s.txt}>✓ {x}</Text>)}
        <Text style={[s.mini, { marginTop: 8 }]}>Sem o plano, você vê as licitações do governo e uma prévia dos pedidos dos órgãos, mas não participa.</Text>
        {dados.ativo ? (
          <>
            <Text style={[s.txt, { color: colors.success, marginTop: 10 }]}>{dados.combo ? 'Incluído no seu Plano Combo da loja' : dados.renova ? `Ativo até ${dia(dados.ate)}` : `Vale até ${dia(dados.ate)} (sem renovar)`}</Text>
            {dados.combo ? <Text style={s.mini}>Para mudar, vá no Painel da empresa › Plano da loja.</Text> : dados.renova ? <Button variant="light" small title="Cancelar renovação" style={{ marginTop: 8, alignSelf: 'flex-start' }} onPress={() => api('DELETE', '/licitacoes/plano').then(rodar).catch(() => {})} /> : <Button small title="Voltar a renovar" style={{ marginTop: 8, alignSelf: 'flex-start' }} onPress={assinar} />}
          </>
        ) : (
          <Button title="Assinar" onPress={assinar} style={{ marginTop: 12 }} />
        )}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  cadeado: { marginTop: 10, padding: 12, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.primary, backgroundColor: '#FBF6EA' },
  seletor: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 1.5, borderColor: colors.primary, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10 },
  cidLinha: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: colors.border, borderRadius: 8 },
  cidQtd: { minWidth: 30, textAlign: 'center', color: colors.primaryDark, fontWeight: '800', backgroundColor: '#F6EEDC', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2, overflow: 'hidden' },
  buscarCid: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 48, borderRadius: 24, backgroundColor: colors.primary, marginTop: 12 },
  buscarCidT: { color: colors.onPrimary, fontWeight: '800', fontSize: 15, marginLeft: 8 },
  botao: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 16, padding: 12, marginBottom: 12, borderWidth: 1.5, borderColor: colors.primary },
  botaoTit: { color: colors.text, fontWeight: '800', fontSize: 15 },
  selo: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primaryLight, borderRadius: 10, paddingHorizontal: 7, paddingVertical: 2 },
  seloTxt: { color: colors.primaryDark, fontSize: 11, fontWeight: '800', marginLeft: 3 },
  anexo: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primaryLight, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4, maxWidth: 200 },
  anexoTxt: { color: colors.primaryDark, fontSize: 12, marginLeft: 4, flexShrink: 1 },
  logo: { width: 84, height: 84, borderRadius: 42 },
  vitrine: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  vitrineItem: { width: '48%' },
  vitrineImg: { width: '100%', aspectRatio: 1, borderRadius: 12, backgroundColor: colors.primaryLight },
  docLinha: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
  topo: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingBottom: 6, backgroundColor: colors.card },
  titulo: { color: colors.text, fontSize: 18, fontWeight: '800', marginLeft: 4, flexShrink: 1 },
  abas: { flexDirection: 'row', backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.border },
  aba: { flex: 1, alignItems: 'center', paddingVertical: 8 },
  abaTxt: { color: colors.menu, fontSize: 12, marginTop: 2 },
  aviso: { flexDirection: 'row', backgroundColor: colors.primaryLight, borderRadius: 14, padding: 12, marginBottom: 12 },
  faixa: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primaryLight, borderRadius: 12, padding: 10, marginBottom: 10 },
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
  tag: { color: colors.primaryDark, fontSize: 11, fontWeight: '800', backgroundColor: colors.primaryLight, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' },
  obj: { color: colors.text, fontSize: 15, fontWeight: '700', marginTop: 6 },
  txt: { color: colors.text, fontSize: 13, lineHeight: 19 },
  mini: { color: colors.muted, fontSize: 12, marginTop: 2 },
  h2: { color: colors.text, fontSize: 16, fontWeight: '800', marginBottom: 4, flexShrink: 1 },
  label: { color: colors.text, fontWeight: '700', fontSize: 13, marginTop: 12, marginBottom: 4 },
  input: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, color: colors.text, marginTop: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  link: { color: colors.primaryDark, fontWeight: '800', padding: 6 },
  fundo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  folha: { backgroundColor: colors.bg, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 16 },
  total: { backgroundColor: colors.primaryLight, borderRadius: 12, padding: 12, marginTop: 12 },
  totalTxt: { color: colors.text, fontSize: 17, fontWeight: '800', marginTop: 4 },
  opcao: { flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: 12, backgroundColor: colors.card, marginTop: 12, borderWidth: 1, borderColor: colors.border },
  opcaoOn: { borderColor: colors.primary },
});
