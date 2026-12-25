// Realyz Cursos (Serviços › Cursos): Livraria Realyz, cursos dos criadores, Meus cursos, Vender e,
// para o administrador, Aprovar. Tudo vem do servidor (server/src/routes/cursos.js); as taxas também
// (GET /cursos/taxas), então mudar valor de taxa não precisa de APK novo.
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, Alert, Modal, ActivityIndicator, Linking, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { Text, TextInput } from '../responsive';
import { useStore } from '../store';
import { api, respostaGuardada, serverOn, mediaUrl, uploadMedia, API_URL } from '../api';
import { colors, brl, soft } from '../theme';
import { Photo } from './ui';
import { LIVROS } from '../livrariaDados';
import { EsqueletoLista } from './Esqueleto';
import Brilho from './Brilho';

const ABAS = [
  { key: 'livraria', label: 'Livraria', icon: 'book-outline' },
  { key: 'cursos', label: 'Cursos', icon: 'library-outline' },
  { key: 'meus', label: 'Meus cursos', icon: 'bookmark-outline' },
  { key: 'vender', label: 'Vender', icon: 'cash-outline' },
];
const TIPOS = [['curso', 'Curso em vídeo'], ['apostila', 'Apostila'], ['ebook', 'E-book'], ['treino', 'Treino'], ['mentoria', 'Mentoria']];
const CATEGORIAS = ['Saúde e treino', 'Trabalho e carreira', 'Negócios e MEI', 'Culinária', 'Beleza', 'Idiomas', 'Tecnologia', 'Música e arte', 'Agro', 'Fé e família', 'Concursos e estudos', 'Outros'];
const TIPO_NOME = Object.fromEntries(TIPOS);
const caminho = (u) => String(u || '').replace(API_URL, '');
const erro = (e) => Alert.alert('Não deu certo', (e && e.message) || 'Tente de novo.');

// Mesma conta do servidor (server/src/cursosTaxas.js), só para o simulador.
export function simularTaxa(preco, t) {
  if (!t || !(preco > 0)) return 0;
  if (preco <= t.microAte) return Math.round(preco * t.microPct) / 100;
  return Math.round(preco * t.pct + t.fixa * 100) / 100;
}

// Capa desenhada (livros da Livraria e cursos sem foto).
export function Capa({ c, w = 96, h = 136 }) {
  if (c.capa) return <Photo uri={mediaUrl(c.capa)} style={{ width: w, height: h, borderRadius: 10 }} fallback="📘" />;
  return (
    <View style={[styles.capa, { width: w, height: h, backgroundColor: c.cor || colors.primaryDark }]}>
      <View style={styles.capaLinha} />
      <Text style={[styles.capaTitulo, { fontSize: w > 110 ? 15 : 12 }]} numberOfLines={4}>{c.titulo}</Text>
      <Text style={styles.capaAutor} numberOfLines={2}>{c.autor}</Text>
      <Text style={styles.capaMarca}>{c.livraria ? 'LIVRARIA REALYZ' : 'REALYZ CURSOS'}</Text>
    </View>
  );
}

export default function RealyzCursos({ navigate }) {
  const { state } = useStore();
  const admin = ((state.user && state.user.roles) || []).includes('admin');
  const [aba, setAba] = useState('livraria');
  const [taxas, setTaxas] = useState(null);
  const [aberto, setAberto] = useState(null); // detalhe
  const [lendo, setLendo] = useState(null); // livro aberto
  const [assistindo, setAssistindo] = useState(null); // conteúdo do curso
  const [versao, setVersao] = useState(0);
  const atualizar = () => setVersao((v) => v + 1);

  useEffect(() => {
    if (serverOn()) api('GET', '/cursos/taxas').then(setTaxas).catch(() => {});
  }, []);

  if (!serverOn()) return <Text style={styles.vazio}>A área de Cursos precisa da conexão com o servidor do Realyz.</Text>;
  const abas = admin ? [...ABAS, { key: 'aprovar', label: 'Aprovar', icon: 'shield-checkmark-outline' }] : ABAS;

  return (
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, marginBottom: 12 }} contentContainerStyle={{ paddingHorizontal: 16 }}>
        {abas.map((k) => {
          const on = k.key === aba;
          return (
            <TouchableOpacity key={k.key} onPress={() => setAba(k.key)} style={[styles.pill, on && styles.pillOn]} accessibilityLabel={k.label}>
              <Ionicons name={k.icon} size={14} color={on ? colors.primaryDark : colors.muted} />
              <Text numberOfLines={1} style={[styles.pillText, on && { color: colors.primaryDark }]}>{k.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {aba === 'livraria' ? <Vitrine key={`l${versao}`} livraria onAbrir={setAberto} /> : null}
      {aba === 'cursos' ? <Vitrine key={`c${versao}`} onAbrir={setAberto} /> : null}
      {aba === 'meus' ? <MeusCursos key={`m${versao}`} onLer={setLendo} onAssistir={setAssistindo} onMudou={atualizar} /> : null}
      {aba === 'vender' ? <Vender key={`v${versao}`} taxas={taxas} navigate={navigate} onMudou={atualizar} /> : null}
      {aba === 'aprovar' && admin ? <Aprovar key={`a${versao}`} /> : null}

      <Detalhe id={aberto} taxas={taxas} onFechar={() => setAberto(null)} onLer={setLendo} onAssistir={setAssistindo} onComprou={atualizar} />
      <Leitor curso={lendo} onFechar={() => setLendo(null)} />
      <Conteudo curso={assistindo} onFechar={() => setAssistindo(null)} />
    </View>
  );
}

// ---------- Vitrine ----------
function Vitrine({ livraria, onAbrir }) {
  // A tela nunca abre vazia: a Livraria já vem com os livros guardados no app; os Cursos mostram a cópia do
  // aparelho ou o desenho da lista enquanto o servidor responde.
  const caminho = `/cursos?livraria=${livraria ? 1 : 0}`;
  const [lista, setLista] = useState(livraria ? LIVROS : null);
  const [falhou, setFalhou] = useState(false);
  const [cat, setCat] = useState(null);
  const vivo = useRef(true);
  const buscar = () => {
    setFalhou(false);
    api('GET', caminho).then((l) => vivo.current && Array.isArray(l) && setLista(l)).catch(() => vivo.current && setFalhou(true));
  };
  useEffect(() => {
    vivo.current = true;
    let veio = false;
    if (!livraria) respostaGuardada(caminho).then((g) => vivo.current && !veio && Array.isArray(g) && g.length && setLista((l) => l || g)).catch(() => {});
    buscar();
    return () => {
      veio = true;
      vivo.current = false;
    };
  }, [livraria]);
  const tentar = (
    <TouchableOpacity onPress={buscar} style={{ minHeight: 48, justifyContent: 'center' }} accessibilityRole="button">
      <Text style={[styles.vazio, { color: colors.primaryDark, fontWeight: '700' }]}>Não carregou. Toque para tentar de novo.</Text>
    </TouchableOpacity>
  );
  if (!lista) return falhou ? tentar : <EsqueletoLista n={4} style={{ marginTop: 6 }} />;
  const cats = [...new Set(lista.map((c) => c.categoria))];
  const vis = lista.filter((c) => !cat || c.categoria === cat);
  return (
    <View>
      {livraria ? (
        <View style={styles.faixa}>
          <Ionicons name="book" size={18} color={colors.primaryDark} />
          <Text style={styles.faixaText}>Clássicos da literatura brasileira em edição digital do Realyz. Leia no app, com a grafia original da época.</Text>
        </View>
      ) : (
        <View style={styles.faixa}>
          <Ionicons name="school" size={18} color={colors.primaryDark} />
          <Text style={styles.faixaText}>Cursos, apostilas e treinos de criadores verificados. Garantia de 7 dias em toda compra.</Text>
        </View>
      )}
      {!livraria && cats.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, marginBottom: 10 }} contentContainerStyle={{ paddingHorizontal: 16 }}>
          {[null, ...cats].map((k) => (
            <TouchableOpacity key={k || 'todas'} onPress={() => setCat(k)} style={[styles.chip, cat === k && styles.pillOn]}>
              <Text style={[styles.chipText, cat === k && { color: colors.primaryDark }]}>{k || 'Todas'}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      ) : null}
      {livraria ? (
        <View style={styles.grade}>
          {vis.map((c) => (
            <TouchableOpacity key={c.id} style={styles.livro} onPress={() => onAbrir(c.id)} activeOpacity={0.85} accessibilityLabel={`${c.titulo}, ${c.autor}`}>
              <Capa c={c} w={104} h={148} />
              <Text style={styles.livroTitulo} numberOfLines={2}>{c.titulo}</Text>
              <Text style={styles.meta} numberOfLines={1}>{c.autor}</Text>
              <Text style={styles.preco}>{c.disponivel ? brl(c.preco) : 'Em preparo'}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : (
        vis.map((c) => (
          <TouchableOpacity key={c.id} style={styles.card} onPress={() => onAbrir(c.id)} activeOpacity={0.88}>
            <View style={{ flexDirection: 'row' }}>
              <Capa c={c} w={84} h={110} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                {c.exemplo ? <Text style={styles.exemplo}>EXEMPLO</Text> : null}
                <Text style={styles.nome} numberOfLines={2}>{c.titulo}</Text>
                <Text style={styles.meta} numberOfLines={1}>{TIPO_NOME[c.tipo] || c.tipo} · {c.categoria}</Text>
                <Text style={styles.meta} numberOfLines={1}>por {c.autor}</Text>
                <Text style={[styles.preco, { marginTop: 6 }]}>{brl(c.preco)}</Text>
              </View>
            </View>
          </TouchableOpacity>
        ))
      )}
      {!vis.length ? <Text style={styles.vazio}>Nada por aqui ainda.</Text> : null}
    </View>
  );
}

// ---------- Detalhe e compra ----------
function Detalhe({ id, taxas, onFechar, onLer, onAssistir, onComprou }) {
  const [c, setC] = useState(null);
  const [comprando, setComprando] = useState(false);
  useEffect(() => {
    setC(null);
    if (id) api('GET', `/cursos/${id}`).then(setC).catch((e) => (erro(e), onFechar()));
  }, [id]);
  if (!id) return null;
  const garantia = (taxas && taxas.garantiaDias) || 7;

  const comprar = () => {
    const tarifa = c.tarifaPix || 0;
    Alert.alert(
      'Confirmar compra',
      `${c.titulo}\n\nValor: ${brl(c.preco)}\nTarifa do pagamento: ${tarifa ? brl(tarifa) : 'grátis'}\nTotal: ${brl(c.preco + tarifa)}\n\nGarantia de ${garantia} dias: se não gostar, peça o reembolso em Meus cursos.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Comprar',
          onPress: async () => {
            setComprando(true);
            try {
              await api('POST', `/cursos/${c.id}/comprar`, { meio: 'saldo' });
              const novo = await api('GET', `/cursos/${c.id}`);
              setC(novo);
              onComprou && onComprou();
              Alert.alert('Compra feita!', c.livraria ? 'O livro já está liberado. Boa leitura!' : 'O curso já está liberado em Meus cursos.');
            } catch (e) {
              erro(e);
            } finally {
              setComprando(false);
            }
          },
        },
      ]
    );
  };

  return (
    <Modal visible animationType="slide" onRequestClose={onFechar}>
      <View style={styles.modal}>
        <View style={styles.modalTopo}>
          <TouchableOpacity onPress={onFechar} accessibilityLabel="Voltar" style={styles.voltar}>
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.modalTitulo} numberOfLines={1}>{c ? c.titulo : ''}</Text>
        </View>
        {!c ? (
          <ActivityIndicator color={colors.primaryDark} style={{ marginTop: 40 }} />
        ) : (
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
            <View style={{ alignItems: 'center' }}>
              <Capa c={c} w={150} h={212} />
            </View>
            {c.exemplo ? <Text style={[styles.exemplo, { alignSelf: 'center', marginTop: 12 }]}>CURSO DE EXEMPLO · NÃO ESTÁ À VENDA</Text> : null}
            <Text style={styles.detTitulo}>{c.titulo}</Text>
            <Text style={styles.detAutor}>{c.autor}{c.ano ? ` · ${c.ano}` : ''}</Text>
            <Text style={styles.meta}>{c.livraria ? 'Livraria Realyz · Domínio público' : `${TIPO_NOME[c.tipo] || c.tipo} · ${c.categoria}`}{c.paginas ? ` · ${c.paginas} páginas no app` : ''}</Text>
            {c.formacao ? <Text style={styles.meta}>Formação: {c.formacao}</Text> : null}
            <Text style={styles.desc}>{c.descricao}</Text>

            {c.aulas.length ? (
              <View style={styles.bloco}>
                <Text style={styles.blocoTitulo}>{c.aulas.length} aula(s)</Text>
                {c.aulas.map((a, i) => (
                  <Text key={i} style={styles.item}>▸ {a.titulo}{a.minutos ? ` · ${a.minutos} min` : ''}</Text>
                ))}
              </View>
            ) : null}
            {c.arquivos.length ? (
              <View style={styles.bloco}>
                <Text style={styles.blocoTitulo}>Materiais</Text>
                {c.arquivos.map((a, i) => <Text key={i} style={styles.item}>📄 {a.nome}</Text>)}
              </View>
            ) : null}

            <View style={styles.bloco}>
              <Text style={styles.item}>✓ Garantia de {garantia} dias ou o dinheiro de volta</Text>
              <Text style={styles.item}>✓ Pix sem tarifa</Text>
              <Text style={styles.item}>✓ Acesso na hora, dentro do Realyz</Text>
            </View>

            {c.voceRecebe != null ? (
              <Text style={styles.meta}>Você recebe {brl(c.voceRecebe)} por venda (taxa Realyz {brl(c.taxaRealyz)}).</Text>
            ) : null}

            <Text style={styles.precoGrande}>{brl(c.preco)}</Text>
            {c.acesso ? (
              <TouchableOpacity style={styles.btn} onPress={() => (onFechar(), c.livraria ? onLer(c) : onAssistir(c))}><Brilho radius={14} />
                <Ionicons name={c.livraria ? 'book-outline' : 'play-circle-outline'} size={18} color={colors.onPrimary} />
                <Text style={styles.btnText}>{c.livraria ? 'Ler agora' : 'Assistir'}</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={[styles.btn, (!c.disponivel || comprando) && { opacity: 0.5 }]} disabled={!c.disponivel || comprando} onPress={comprar}><Brilho radius={14} />
                {comprando ? <ActivityIndicator color={colors.onPrimary} /> : <Ionicons name="cart-outline" size={18} color={colors.onPrimary} />}
                <Text style={styles.btnText}>{c.exemplo ? 'Exemplo' : !c.disponivel ? 'Em preparo' : 'Comprar'}</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        )}
      </View>
    </Modal>
  );
}

// ---------- Leitor de livros ----------
function Leitor({ curso, onFechar }) {
  const [pag, setPag] = useState(null);
  const [n, setN] = useState(1);
  const [fonte, setFonte] = useState(17);
  const carregar = useCallback((num) => {
    setPag(null);
    api('GET', `/cursos/${curso.id}/ler?pagina=${num}`).then((p) => (setPag(p), setN(p.pagina))).catch((e) => (erro(e), onFechar()));
  }, [curso]);
  useEffect(() => {
    if (curso) carregar(1);
  }, [curso]);
  if (!curso) return null;
  return (
    <Modal visible animationType="slide" onRequestClose={onFechar}>
      <View style={[styles.modal, { backgroundColor: '#FFFDF7' }]}>
        <View style={styles.modalTopo}>
          <TouchableOpacity onPress={onFechar} accessibilityLabel="Fechar livro" style={styles.voltar}>
            <Ionicons name="close" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.modalTitulo} numberOfLines={1}>{curso.titulo}</Text>
          <TouchableOpacity onPress={() => setFonte((f) => Math.max(13, f - 2))} style={styles.fonteBtn} accessibilityLabel="Letra menor"><Text style={styles.fonteText}>A-</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => setFonte((f) => Math.min(26, f + 2))} style={styles.fonteBtn} accessibilityLabel="Letra maior"><Text style={styles.fonteText}>A+</Text></TouchableOpacity>
        </View>
        {!pag ? (
          <ActivityIndicator color={colors.primaryDark} style={{ marginTop: 40 }} />
        ) : (
          <ScrollView key={n} contentContainerStyle={{ padding: 20, paddingBottom: 30 }}>
            {pag.texto.split('\n\n').map((p, i) => (
              <Text key={i} style={{ color: colors.text, fontSize: fonte, lineHeight: Math.round(fonte * 1.55), marginBottom: 12 }}>{p}</Text>
            ))}
          </ScrollView>
        )}
        <View style={styles.leitorRodape}>
          <TouchableOpacity disabled={!pag || n <= 1} onPress={() => carregar(n - 1)} style={[styles.navBtn, (!pag || n <= 1) && { opacity: 0.35 }]} accessibilityLabel="Página anterior">
            <Ionicons name="chevron-back" size={20} color={colors.primaryDark} />
          </TouchableOpacity>
          <Text style={styles.meta}>{pag ? `Página ${pag.pagina} de ${pag.total}` : ''}</Text>
          <TouchableOpacity disabled={!pag || n >= pag.total} onPress={() => carregar(n + 1)} style={[styles.navBtn, (!pag || n >= (pag ? pag.total : 1)) && { opacity: 0.35 }]} accessibilityLabel="Próxima página">
            <Ionicons name="chevron-forward" size={20} color={colors.primaryDark} />
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

// ---------- Aulas e materiais de um curso comprado ----------
function Conteudo({ curso, onFechar }) {
  const [c, setC] = useState(null);
  useEffect(() => {
    setC(null);
    if (curso) api('GET', `/cursos/${curso.id}/conteudo`).then(setC).catch((e) => (erro(e), onFechar()));
  }, [curso]);
  if (!curso) return null;
  const abrir = (u) => Linking.openURL(mediaUrl(u)).catch(() => Alert.alert('Não abriu', 'Tente de novo.'));
  return (
    <Modal visible animationType="slide" onRequestClose={onFechar}>
      <View style={styles.modal}>
        <View style={styles.modalTopo}>
          <TouchableOpacity onPress={onFechar} accessibilityLabel="Voltar" style={styles.voltar}>
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.modalTitulo} numberOfLines={1}>{curso.titulo}</Text>
        </View>
        {!c ? (
          <ActivityIndicator color={colors.primaryDark} style={{ marginTop: 40 }} />
        ) : (
          <ScrollView contentContainerStyle={{ padding: 16 }}>
            {c.aulas.map((a, i) => (
              <TouchableOpacity key={i} style={styles.aula} onPress={() => a.url && abrir(a.url)}>
                <Ionicons name="play-circle" size={28} color={colors.primaryDark} />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={styles.nome}>{a.titulo}</Text>
                  {a.minutos ? <Text style={styles.meta}>{a.minutos} min</Text> : null}
                </View>
              </TouchableOpacity>
            ))}
            {c.arquivos.map((a, i) => (
              <TouchableOpacity key={`f${i}`} style={styles.aula} onPress={() => abrir(a.url)}>
                <Ionicons name="document-text" size={26} color={colors.primaryDark} />
                <Text style={[styles.nome, { marginLeft: 10, flex: 1 }]}>{a.nome}</Text>
                <Ionicons name="download-outline" size={20} color={colors.muted} />
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </View>
    </Modal>
  );
}

// ---------- Meus cursos ----------
function MeusCursos({ onLer, onAssistir, onMudou }) {
  const [lista, setLista] = useState(null);
  const carregar = () => api('GET', '/cursos/minhas-compras').then(setLista).catch(() => setLista([]));
  useEffect(() => {
    carregar();
  }, []);
  const reembolsar = (p) =>
    Alert.alert('Pedir reembolso?', `${p.curso.titulo}\nVocê recebe ${brl(p.preco + p.tarifa)} de volta e perde o acesso.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Pedir reembolso', style: 'destructive', onPress: () => api('POST', `/cursos/compras/${p.id}/reembolso`).then(() => (carregar(), onMudou && onMudou(), Alert.alert('Reembolso feito', 'O valor voltou para a sua carteira.'))).catch(erro) },
    ]);
  if (!lista) return <ActivityIndicator color={colors.primaryDark} style={{ marginVertical: 30 }} />;
  const ativos = lista.filter((p) => p.curso && p.status !== 'reembolsada');
  if (!ativos.length) return <Text style={styles.vazio}>Você ainda não comprou nenhum curso ou livro.</Text>;
  return ativos.map((p) => (
    <View key={p.id} style={styles.card}>
      <View style={{ flexDirection: 'row' }}>
        <Capa c={p.curso} w={70} h={98} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.nome} numberOfLines={2}>{p.curso.titulo}</Text>
          <Text style={styles.meta}>{p.curso.autor}</Text>
          {p.podeReembolsar ? <Text style={styles.meta}>Garantia até {new Date(p.garantiaAte).toLocaleDateString('pt-BR')}</Text> : null}
          <View style={{ flexDirection: 'row', marginTop: 8, alignItems: 'center' }}>
            <TouchableOpacity style={styles.btnPeq} onPress={() => (p.curso.livraria ? onLer(p.curso) : onAssistir(p.curso))}><Brilho radius={12} />
              <Text style={styles.btnPeqText}>{p.curso.livraria ? 'Ler' : 'Assistir'}</Text>
            </TouchableOpacity>
            {p.podeReembolsar ? (
              <TouchableOpacity onPress={() => reembolsar(p)} style={{ marginLeft: 14 }}>
                <Text style={styles.link}>Reembolso</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </View>
    </View>
  ));
}

// ---------- Vender (área do criador) ----------
function Vender({ taxas, navigate, onMudou }) {
  const [painel, setPainel] = useState(null);
  const [form, setForm] = useState(false);
  const carregar = () => api('GET', '/cursos/criador').then(setPainel).catch(() => setPainel({ cursos: [] }));
  useEffect(() => {
    carregar();
  }, []);
  const STATUS = { analise: 'Em análise', publicado: 'Publicado', recusado: 'Recusado' };
  return (
    <View>
      <View style={styles.card}>
        <Text style={styles.nome}>Venda seus cursos no Realyz</Text>
        <Text style={styles.desc}>Sem mensalidade. Venda, pagamento e entrega automáticos, sem precisar de WhatsApp.</Text>
        {taxas ? (
          <Text style={styles.meta}>
            Taxa por venda: {String(taxas.pct).replace('.', ',')}% + {brl(taxas.fixa)} (até {brl(taxas.microAte)}: {taxas.microPct}%). Média do mercado: {String(taxas.mercado.pct).replace('.', ',')}% + {brl(taxas.mercado.fixa)}.
          </Text>
        ) : null}
        <TouchableOpacity style={styles.btn} onPress={() => setForm(true)}><Brilho radius={14} />
          <Ionicons name="add-circle-outline" size={18} color={colors.onPrimary} />
          <Text style={styles.btnText}>Criar curso</Text>
        </TouchableOpacity>
      </View>

      {painel && painel.cursos.length ? (
        <View style={styles.card}>
          <Text style={styles.blocoTitulo}>Seus ganhos</Text>
          <Text style={styles.item}>A liberar (garantia de 7 dias): {brl(painel.aLiberar)} · {painel.vendasRetidas} venda(s)</Text>
          <Text style={styles.item}>Já recebido: {brl(painel.recebido)} · {painel.vendasLiberadas} venda(s)</Text>
        </View>
      ) : null}

      {(painel ? painel.cursos : []).map((c) => (
        <View key={c.id} style={styles.card}>
          <Text style={styles.nome}>{c.titulo}</Text>
          <Text style={styles.meta}>{STATUS[c.status] || c.status} · {brl(c.preco)} · {c.vendas} venda(s)</Text>
          {c.motivo ? <Text style={[styles.meta, { color: colors.danger }]}>Motivo: {c.motivo}</Text> : null}
          {c.status === 'publicado' ? (
            <TouchableOpacity style={[styles.btnPeq, { alignSelf: 'flex-start', marginTop: 8 }]} onPress={() => navigate && navigate({ tab: 'anuncie' })}><Brilho radius={12} />
              <Text style={styles.btnPeqText}>Anunciar curso</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ))}

      <CriarCurso visivel={form} taxas={taxas} onFechar={() => setForm(false)} onCriou={() => (setForm(false), carregar(), onMudou && onMudou())} />
    </View>
  );
}

function CriarCurso({ visivel, taxas, onFechar, onCriou }) {
  const vazio = { tipo: 'curso', categoria: 'Trabalho e carreira', titulo: '', descricao: '', preco: '', formacao: '', capa: null, aulas: [], arquivos: [], direitos: false };
  const [f, setF] = useState(vazio);
  const [enviando, setEnviando] = useState(null);
  const [link, setLink] = useState('');
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const preco = Number(String(f.preco).replace(',', '.')) || 0;
  const taxa = simularTaxa(preco, taxas);

  const subir = async (rotulo, fn) => {
    setEnviando(rotulo);
    try {
      await fn();
    } catch (e) {
      erro(e);
    } finally {
      setEnviando(null);
    }
  };
  const escolherCapa = () => subir('capa', async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 });
    if (r.canceled || !r.assets || !r.assets[0]) return;
    const a = r.assets[0];
    set('capa', caminho(await uploadMedia(a.uri, a.mimeType || 'image/jpeg')));
  });
  const addVideo = () => subir('vídeo', async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'], quality: 1 });
    if (r.canceled || !r.assets || !r.assets[0]) return;
    const a = r.assets[0];
    const url = caminho(await uploadMedia(a.uri, a.mimeType || 'video/mp4'));
    setF((x) => ({ ...x, aulas: [...x.aulas, { titulo: `Aula ${x.aulas.length + 1}`, url, minutos: a.duration ? Math.max(1, Math.round(a.duration / 60000)) : null }] }));
  });
  const addLink = () => {
    if (!/^https:\/\//.test(link.trim())) return Alert.alert('Link inválido', 'Cole um link que comece com https://');
    setF((x) => ({ ...x, aulas: [...x.aulas, { titulo: `Aula ${x.aulas.length + 1}`, url: link.trim() }] }));
    setLink('');
  };
  const addPdf = () => subir('arquivo', async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true });
    if (r.canceled || !r.assets || !r.assets[0]) return;
    const a = r.assets[0];
    const url = caminho(await uploadMedia(a.uri, 'application/pdf', 'privado'));
    setF((x) => ({ ...x, arquivos: [...x.arquivos, { nome: (a.name || 'Apostila').replace(/\.pdf$/i, ''), url }] }));
  });
  const publicar = () => subir('curso', async () => {
    await api('POST', '/cursos', { ...f, preco });
    setF(vazio);
    Alert.alert('Enviado para análise', 'Assim que o Realyz aprovar, o curso aparece na vitrine. Você recebe um aviso.');
    onCriou();
  });

  return (
    <Modal visible={visivel} animationType="slide" onRequestClose={onFechar}>
      <View style={styles.modal}>
        <View style={styles.modalTopo}>
          <TouchableOpacity onPress={onFechar} accessibilityLabel="Fechar" style={styles.voltar}>
            <Ionicons name="close" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.modalTitulo}>Criar curso</Text>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 50 }} keyboardShouldPersistTaps="handled">
          <Text style={styles.rotulo}>Tipo</Text>
          <View style={styles.wrap}>
            {TIPOS.map(([k, l]) => (
              <TouchableOpacity key={k} onPress={() => set('tipo', k)} style={[styles.chip, f.tipo === k && styles.pillOn]}>
                <Text style={[styles.chipText, f.tipo === k && { color: colors.primaryDark }]}>{l}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.rotulo}>Categoria</Text>
          <View style={styles.wrap}>
            {CATEGORIAS.map((k) => (
              <TouchableOpacity key={k} onPress={() => set('categoria', k)} style={[styles.chip, f.categoria === k && styles.pillOn]}>
                <Text style={[styles.chipText, f.categoria === k && { color: colors.primaryDark }]}>{k}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.rotulo}>Título</Text>
          <TextInput style={styles.input} value={f.titulo} onChangeText={(v) => set('titulo', v)} placeholder="Ex.: Treino em casa para iniciantes" placeholderTextColor={colors.muted} maxLength={90} />
          <Text style={styles.rotulo}>Descrição (o que o aluno vai aprender)</Text>
          <TextInput style={[styles.input, { minHeight: 90, textAlignVertical: 'top' }]} multiline value={f.descricao} onChangeText={(v) => set('descricao', v)} placeholder="Sem promessas de resultado garantido." placeholderTextColor={colors.muted} maxLength={3000} />
          {f.categoria === 'Saúde e treino' ? (
            <>
              <Text style={styles.rotulo}>Sua formação ou registro (obrigatório)</Text>
              <TextInput style={styles.input} value={f.formacao} onChangeText={(v) => set('formacao', v)} placeholder="Ex.: Educador físico, CREF 000000-G/RS" placeholderTextColor={colors.muted} maxLength={120} />
            </>
          ) : null}
          <Text style={styles.rotulo}>Preço (R$)</Text>
          <TextInput style={styles.input} value={String(f.preco)} onChangeText={(v) => set('preco', v.replace(/[^\d,.]/g, ''))} keyboardType="decimal-pad" placeholder="97,00" placeholderTextColor={colors.muted} />
          {preco > 0 ? (
            <Text style={styles.meta}>Taxa Realyz: {brl(taxa)} · Você recebe: {brl(Math.max(0, preco - taxa))} por venda</Text>
          ) : null}

          <Text style={styles.rotulo}>Capa</Text>
          <TouchableOpacity style={styles.addBtn} onPress={escolherCapa}>
            <Ionicons name={f.capa ? 'checkmark-circle' : 'image-outline'} size={18} color={colors.primaryDark} />
            <Text style={styles.addText}>{f.capa ? 'Capa enviada (trocar)' : 'Escolher foto da capa'}</Text>
          </TouchableOpacity>

          <Text style={styles.rotulo}>Aulas em vídeo</Text>
          {f.aulas.map((a, i) => (
            <View key={i} style={styles.linhaAula}>
              <TextInput style={[styles.input, { flex: 1, marginBottom: 0 }]} value={a.titulo} onChangeText={(v) => setF((x) => ({ ...x, aulas: x.aulas.map((y, j) => (j === i ? { ...y, titulo: v } : y)) }))} />
              <TouchableOpacity onPress={() => setF((x) => ({ ...x, aulas: x.aulas.filter((_, j) => j !== i) }))} style={{ padding: 8 }} accessibilityLabel="Tirar aula">
                <Ionicons name="trash-outline" size={18} color={colors.danger} />
              </TouchableOpacity>
            </View>
          ))}
          <TouchableOpacity style={styles.addBtn} onPress={addVideo}>
            <Ionicons name="videocam-outline" size={18} color={colors.primaryDark} />
            <Text style={styles.addText}>Enviar vídeo do celular</Text>
          </TouchableOpacity>
          <View style={styles.linhaAula}>
            <TextInput style={[styles.input, { flex: 1, marginBottom: 0 }]} value={link} onChangeText={setLink} placeholder="ou cole o link da aula (https://)" placeholderTextColor={colors.muted} autoCapitalize="none" />
            <TouchableOpacity onPress={addLink} style={{ padding: 8 }} accessibilityLabel="Adicionar link">
              <Ionicons name="add-circle" size={24} color={colors.primaryDark} />
            </TouchableOpacity>
          </View>

          <Text style={styles.rotulo}>Apostilas e materiais (PDF)</Text>
          {f.arquivos.map((a, i) => <Text key={i} style={styles.item}>📄 {a.nome}</Text>)}
          <TouchableOpacity style={styles.addBtn} onPress={addPdf}>
            <Ionicons name="document-attach-outline" size={18} color={colors.primaryDark} />
            <Text style={styles.addText}>Enviar PDF</Text>
          </TouchableOpacity>

          <View style={[styles.linhaAula, { marginTop: 16 }]}>
            <Switch value={f.direitos} onValueChange={(v) => set('direitos', v)} trackColor={{ true: colors.primary }} />
            <Text style={[styles.item, { flex: 1, marginLeft: 8 }]}>O conteúdo é meu ou tenho o direito de vender. Sei que cursos copiados são removidos.</Text>
          </View>

          <TouchableOpacity style={[styles.btn, enviando && { opacity: 0.6 }]} disabled={!!enviando} onPress={publicar}><Brilho radius={14} />
            {enviando ? <ActivityIndicator color={colors.onPrimary} /> : <Ionicons name="send-outline" size={18} color={colors.onPrimary} />}
            <Text style={styles.btnText}>{enviando ? `Enviando ${enviando}…` : 'Enviar para análise'}</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </Modal>
  );
}

// ---------- Administrador ----------
function Aprovar() {
  const [lista, setLista] = useState(null);
  const carregar = () => api('GET', '/admin/cursos').then(setLista).catch((e) => (erro(e), setLista([])));
  useEffect(() => {
    carregar();
  }, []);
  const aprovar = (c) => api('POST', `/admin/cursos/${c.id}/aprovar`).then(carregar).catch(erro);
  const recusar = (c) =>
    Alert.alert('Recusar curso?', c.titulo, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Promessa de resultado', onPress: () => api('POST', `/admin/cursos/${c.id}/recusar`, { motivo: 'Promessa de resultado garantido.' }).then(carregar).catch(erro) },
      { text: 'Conteúdo copiado ou proibido', onPress: () => api('POST', `/admin/cursos/${c.id}/recusar`, { motivo: 'Conteúdo copiado ou fora das regras.' }).then(carregar).catch(erro) },
    ]);
  if (!lista) return <ActivityIndicator color={colors.primaryDark} style={{ marginVertical: 30 }} />;
  if (!lista.length) return <Text style={styles.vazio}>Nenhum curso esperando aprovação.</Text>;
  return lista.map((c) => (
    <View key={c.id} style={styles.card}>
      <Text style={styles.nome}>{c.titulo}</Text>
      <Text style={styles.meta}>{c.criador} · {c.categoria} · {brl(c.preco)}</Text>
      {c.formacao ? <Text style={styles.meta}>Formação: {c.formacao}</Text> : null}
      <Text style={styles.desc}>{c.descricao}</Text>
      {c.aulas.map((a, i) => (
        <TouchableOpacity key={i} onPress={() => Linking.openURL(mediaUrl(a.url))}><Text style={styles.link}>▸ {a.titulo}</Text></TouchableOpacity>
      ))}
      {c.arquivos.map((a, i) => (
        <TouchableOpacity key={`f${i}`} onPress={() => Linking.openURL(mediaUrl(a.url))}><Text style={styles.link}>📄 {a.nome}</Text></TouchableOpacity>
      ))}
      <View style={{ flexDirection: 'row', marginTop: 10 }}>
        <TouchableOpacity style={styles.btnPeq} onPress={() => aprovar(c)}><Brilho radius={12} /><Text style={styles.btnPeqText}>Aprovar</Text></TouchableOpacity>
        <TouchableOpacity style={{ marginLeft: 16, justifyContent: 'center' }} onPress={() => recusar(c)}><Text style={[styles.link, { color: colors.danger }]}>Recusar</Text></TouchableOpacity>
      </View>
    </View>
  ));
}

const styles = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, marginRight: 6 },
  pillOn: { backgroundColor: colors.primaryLight },
  pillText: { color: colors.muted, fontSize: 13, fontWeight: '600', marginLeft: 5 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, backgroundColor: colors.cardAlt, marginRight: 6, marginBottom: 6 },
  chipText: { color: colors.menu, fontSize: 12, fontWeight: '600' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  faixa: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primaryLight, borderRadius: 14, padding: 10, marginBottom: 12 },
  faixaText: { color: colors.text, fontSize: 12, marginLeft: 8, flex: 1, lineHeight: 17 },
  grade: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  livro: { width: '31%', marginBottom: 16, alignItems: 'center' },
  livroTitulo: { color: colors.text, fontSize: 12, fontWeight: '700', marginTop: 6, textAlign: 'center' },
  capa: { borderRadius: 10, padding: 8, justifyContent: 'center', ...soft },
  capaLinha: { position: 'absolute', left: 6, top: 0, bottom: 0, width: 3, backgroundColor: 'rgba(255,255,255,0.35)' },
  capaTitulo: { color: '#fff', fontWeight: '800', textAlign: 'center' },
  capaAutor: { color: 'rgba(255,255,255,0.85)', fontSize: 10, textAlign: 'center', marginTop: 6 },
  capaMarca: { position: 'absolute', bottom: 6, left: 0, right: 0, color: '#F3DFA2', fontSize: 7, fontWeight: '800', textAlign: 'center', letterSpacing: 1 },
  card: { backgroundColor: colors.card, borderRadius: 20, padding: 14, marginBottom: 12, ...soft },
  nome: { color: colors.text, fontWeight: '800', fontSize: 15 },
  meta: { color: colors.muted, fontSize: 12, marginTop: 3 },
  preco: { color: colors.primaryDark, fontWeight: '800', fontSize: 13, marginTop: 2 },
  exemplo: { color: colors.sponsored, fontSize: 10, fontWeight: '800', letterSpacing: 1, marginBottom: 2 },
  vazio: { color: colors.muted, textAlign: 'center', marginVertical: 24 },
  modal: { flex: 1, backgroundColor: colors.bg },
  modalTopo: { flexDirection: 'row', alignItems: 'center', paddingTop: 38, paddingBottom: 8, paddingHorizontal: 8, backgroundColor: colors.card },
  voltar: { padding: 8 },
  modalTitulo: { flex: 1, color: colors.text, fontWeight: '800', fontSize: 16 },
  detTitulo: { color: colors.text, fontSize: 22, fontWeight: '800', marginTop: 16, textAlign: 'center' },
  detAutor: { color: colors.primaryDark, fontSize: 14, fontWeight: '700', textAlign: 'center', marginTop: 4, marginBottom: 6 },
  desc: { color: colors.text, fontSize: 14, lineHeight: 21, marginTop: 10 },
  bloco: { backgroundColor: colors.card, borderRadius: 16, padding: 12, marginTop: 12, ...soft },
  blocoTitulo: { color: colors.text, fontWeight: '800', fontSize: 14, marginBottom: 6 },
  item: { color: colors.text, fontSize: 13, lineHeight: 20 },
  precoGrande: { color: colors.primaryDark, fontSize: 24, fontWeight: '800', textAlign: 'center', marginTop: 18 },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, borderRadius: 14, minHeight: 48, marginTop: 12, paddingHorizontal: 16 },
  btnText: { color: colors.onPrimary, fontWeight: '800', fontSize: 15, marginLeft: 8 },
  btnPeq: { backgroundColor: colors.primary, borderRadius: 12, paddingHorizontal: 14, minHeight: 34, alignItems: 'center', justifyContent: 'center' },
  btnPeqText: { color: colors.onPrimary, fontWeight: '800', fontSize: 13 },
  link: { color: colors.primaryDark, fontWeight: '700', fontSize: 13, marginTop: 4 },
  fonteBtn: { paddingHorizontal: 10, paddingVertical: 6 },
  fonteText: { color: colors.primaryDark, fontWeight: '800', fontSize: 15 },
  leitorRodape: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10, paddingBottom: 18, backgroundColor: colors.card },
  navBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  aula: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 16, padding: 12, marginBottom: 10, ...soft },
  rotulo: { color: colors.text, fontWeight: '700', fontSize: 13, marginTop: 14, marginBottom: 6 },
  input: { backgroundColor: colors.card, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, color: colors.text, fontSize: 14, marginBottom: 6, ...soft },
  addBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primaryLight, borderRadius: 12, padding: 12, marginTop: 6 },
  addText: { color: colors.primaryDark, fontWeight: '700', marginLeft: 8 },
  linhaAula: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
});
