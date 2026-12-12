// Músicas de fora do Realyz, nas Músicas › Galeria:
//   - "Sugestões para você": poucas músicas dos estilos que a pessoa mais ouve (carrega ao abrir a Galeria);
//   - "Fora do Realyz": o resultado da busca, só depois que a pessoa aperta "buscar".
// Não são nossas: nada de preço, comprar, baixar, playlist, offline ou curtir. Apple Music: prévia de
// 30 s com o botão "Ouvir no Apple Music" do lado (regra da Apple). YouTube: o clipe no player oficial
// do YouTube (sem anúncio nosso por cima). A prévia toca num player só dela: não entra na fila das
// músicas do Realyz e, quando acaba, para.
import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, Modal, Linking, Platform, ActivityIndicator } from 'react-native';
import { Text } from '../responsive';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { Photo } from './ui';
import { abrirClipes } from './ClipesPlayer';
import { radioNow, onRadioNow } from '../radio';
import { pauseRadio } from './RadioKit';
import { sugestoesExternas, buscarExterna, sugestoesGuardadas, onSugestoes } from '../music';

let EA = null;
if (Platform.OS !== 'web') {
  try {
    EA = require('expo-audio');
  } catch (e) {}
}

// ---------- Player da prévia (uma por vez) ----------
let previa = null; // { id, player }
const ouvintes = new Set();
const avisa = () => ouvintes.forEach((fn) => fn(previa ? previa.id : null));
export function pararPrevia() {
  if (!previa) return;
  try {
    if (previa.web) (previa.player.pause(), (previa.player.src = ''));
    else (previa.player.pause(), previa.player.remove());
  } catch (e) {}
  previa = null;
  avisa();
}
function tocarPrevia(t) {
  const mesma = previa && previa.id === t.id;
  pararPrevia();
  if (mesma) return; // tocar de novo na mesma: para
  // A rádio/música do Realyz pausa enquanto a prévia toca.
  const n = radioNow();
  if (n.radio && n.status !== 'parado' && n.status !== 'pausado') pauseRadio();
  try {
    if (Platform.OS === 'web') {
      const a = new window.Audio(t.preview);
      a.onended = () => previa && previa.id === t.id && pararPrevia();
      a.play().catch(() => pararPrevia());
      previa = { id: t.id, t, player: a, web: true };
    } else if (EA && EA.createAudioPlayer) {
      const p = EA.createAudioPlayer({ uri: t.preview });
      const sub = p.addListener && p.addListener('playbackStatusUpdate', (s) => s && s.didJustFinish && previa && previa.id === t.id && pararPrevia());
      p.play();
      previa = { id: t.id, t, player: p, sub };
    }
  } catch (e) {
    previa = null;
  }
  avisa();
}
// Pausar/continuar e onde está (para o player da prévia).
function pausarOuContinuar() {
  if (!previa) return;
  try {
    const p = previa.player;
    if (previa.web ? !p.paused : p.playing) p.pause();
    else {
      const n = radioNow();
      if (n.radio && n.status !== 'parado' && n.status !== 'pausado') pauseRadio();
      previa.web ? p.play().catch(() => {}) : p.play();
    }
  } catch (e) {}
}
function estadoPrevia() {
  if (!previa) return null;
  try {
    const p = previa.player;
    return { tocando: previa.web ? !p.paused : !!p.playing, pos: Number(p.currentTime) || 0, dur: Number(p.duration) || 30 };
  } catch (e) {
    return { tocando: false, pos: 0, dur: 30 };
  }
}
// A pessoa deu play numa música ou rádio do Realyz: a prévia para.
onRadioNow((n) => {
  if (previa && n && n.status === 'carregando') pararPrevia();
});
function usePreviaAtual() {
  const [id, setId] = useState(previa ? previa.id : null);
  useEffect(() => {
    ouvintes.add(setId);
    return () => ouvintes.delete(setId);
  }, []);
  return id;
}
const abrir = (url) => url && Linking.openURL(url).catch(() => {});
const mmss = (n) => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`;

// Player da prévia: aparece logo acima das músicas em que a pessoa tocou (capa, nome, tempo,
// pausar/continuar, fechar e o botão da loja). Só a prévia de 30 s: a completa fica no Apple Music.
function PlayerPrevia() {
  const id = usePreviaAtual();
  const [e, setE] = useState(estadoPrevia());
  useEffect(() => {
    if (!id) return;
    setE(estadoPrevia());
    const timer = setInterval(() => setE(estadoPrevia()), 500);
    return () => clearInterval(timer);
  }, [id]);
  if (!id || !previa || !e) return null;
  const t = previa.t;
  const pct = e.dur ? Math.min(100, (e.pos / e.dur) * 100) : 0;
  return (
    <View style={st.pp}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={st.ppCapa}>{t.cover ? <Photo uri={t.cover} style={StyleSheet.absoluteFill} /> : <Ionicons name="musical-notes" size={26} color={colors.primary} />}</View>
        <View style={{ flex: 1, marginLeft: 12, minWidth: 0 }}>
          <Text style={st.ppTag} numberOfLines={1}>{e.tocando ? 'PRÉVIA DE 30 S · TOCANDO' : 'PRÉVIA DE 30 S · PAUSADA'}</Text>
          <Text style={st.ppNome} numberOfLines={1}>{t.title}</Text>
          <Text style={st.artista} numberOfLines={1}>{t.artist}</Text>
        </View>
        <TouchableOpacity onPress={pausarOuContinuar} style={st.ppBtn} accessibilityLabel={e.tocando ? 'Pausar a prévia' : 'Continuar a prévia'}>
          <Ionicons name={e.tocando ? 'pause' : 'play'} size={22} color="#fff" />
        </TouchableOpacity>
        <TouchableOpacity onPress={pararPrevia} style={{ padding: 6, marginLeft: 4 }} accessibilityLabel="Fechar a prévia">
          <Ionicons name="close" size={22} color={colors.muted} />
        </TouchableOpacity>
      </View>
      <View style={st.ppBarra}>
        <View style={[st.ppBarraCheia, { width: `${pct}%` }]} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
        <Text style={[st.artista, { flex: 1 }]}>{mmss(e.pos)} / {mmss(e.dur)}</Text>
        <TouchableOpacity style={[st.selo, { marginTop: 0 }]} onPress={() => abrir(t.link)} accessibilityLabel={`Ouvir ${t.title} completa no Apple Music`}>
          <Ionicons name="logo-apple" size={13} color="#fff" />
          <Text style={st.seloT} numberOfLines={1}>Ouvir completa no Apple Music</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ---------- Peças ----------
// Música da Apple: capa (toca a prévia), nome, artista e o botão da loja logo embaixo.
// Selo no canto da capa: artista em destaque (revezam a cada 2 h), lançamento recente ou em alta (parada).
function SeloTopo({ t }) {
  if (t.indicada) {
    return (
      <View style={[st.seloTopo, { backgroundColor: '#0B0D1A', borderWidth: 1, borderColor: '#F5C542' }]}>
        <Text style={[st.seloTopoT, { color: '#F5C542' }]}>REALYZ INDICA</Text>
      </View>
    );
  }
  if (!t.destaque && !t.novo && !t.emAlta) return null;
  const cor = t.destaque ? '#F5C542' : t.novo ? '#1E9E5A' : '#E5484D';
  return (
    <View style={[st.seloTopo, { backgroundColor: cor }]}>
      <Text style={[st.seloTopoT, !t.destaque && { color: '#fff' }]}>{t.destaque ? 'DESTAQUE' : t.novo ? 'NOVIDADE' : 'EM ALTA'}</Text>
    </View>
  );
}
function CartaoApple({ t, tocando }) {
  return (
    <View style={st.card}>
      <TouchableOpacity onPress={() => tocarPrevia(t)} style={st.capa} accessibilityLabel={tocando ? `Parar a prévia de ${t.title}` : `Ouvir a prévia de 30 segundos de ${t.title}`}>
        {t.cover ? <Photo uri={t.cover} style={StyleSheet.absoluteFill} /> : <Ionicons name="musical-notes" size={30} color={colors.primary} />}
        <View style={st.playBolinha}>
          <Ionicons name={tocando ? 'pause' : 'play'} size={16} color="#fff" />
        </View>
        <SeloTopo t={t} />
      </TouchableOpacity>
      <Text style={st.nome} numberOfLines={1}>{t.title}</Text>
      <Text style={st.artista} numberOfLines={1}>{t.artist}</Text>
      <TouchableOpacity style={st.selo} onPress={() => abrir(t.link)} accessibilityLabel={`Ouvir ${t.title} completa no Apple Music`}>
        <Ionicons name="logo-apple" size={13} color="#fff" />
        <Text style={st.seloT} numberOfLines={1}>Ouvir no Apple Music</Text>
      </TouchableOpacity>
    </View>
  );
}
function CartaoYoutube({ t, onAbrir }) {
  return (
    <TouchableOpacity style={st.cardYt} onPress={() => onAbrir(t)} accessibilityLabel={`Ver o clipe de ${t.title} no YouTube`}>
      <View style={st.capaYt}>
        {t.cover ? <Photo uri={t.cover} style={StyleSheet.absoluteFill} /> : null}
        <View style={st.ytPlay}>
          <Ionicons name="logo-youtube" size={30} color="#FF0000" />
        </View>
        <SeloTopo t={t} />
      </View>
      <Text style={st.nome} numberOfLines={2}>{t.title}</Text>
      <Text style={st.artista} numberOfLines={1}>{t.artist}</Text>
    </TouchableOpacity>
  );
}
function Faixas({ titulo, sub, apple = [], youtube = [] }) {
  const tocandoId = usePreviaAtual();
  if (!apple.length && !youtube.length) return null;
  return (
    <View style={{ marginTop: 6, marginBottom: 4 }}>
      <Text style={st.h}>{titulo}</Text>
      {sub ? <Text style={st.sub}>{sub}</Text> : null}
      {apple.some((t) => t.id === tocandoId) ? <PlayerPrevia /> : null}
      {apple.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 6 }}>
          {apple.map((t) => (
            <CartaoApple key={t.id} t={t} tocando={tocandoId === t.id} />
          ))}
        </ScrollView>
      ) : null}
      {apple.length ? <Text style={st.credito}>Prévias de 30 s cedidas pelo Apple Music.</Text> : null}
      {youtube.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 6 }}>
          {youtube.map((t) => (
            <CartaoYoutube key={t.id} t={t} onAbrir={() => abrirClipes(youtube, youtube.indexOf(t))} />
          ))}
        </ScrollView>
      ) : null}
    </View>
  );
}

// Topo das Músicas: um clipe que o Realyz indica (pelo gosto da pessoa). Um toque abre o player de
// clipes e os outros sugeridos vêm em seguida, um atrás do outro.
// As sugestões: mostra na hora a prévia salva no celular e troca pela lista nova quando ela chega.
function useSugestoes() {
  const [r, setR] = useState(() => sugestoesGuardadas());
  useEffect(() => {
    let vivo = true;
    const tira = onSugestoes((v) => vivo && v && setR(v));
    sugestoesExternas()
      .then((x) => vivo && x && ((x.apple || []).length || (x.youtube || []).length) && setR(x))
      .catch(() => {});
    return () => {
      vivo = false;
      tira();
    };
  }, []);
  return r;
}

// Clipe indicado: uma linha pequena (fotinho + nome), não o quadro grande. Roda: cada vez que a
// página abre vem outro clipe na frente (não fica sempre o mesmo), e a fila segue a partir dele.
let ultimoIndicado = -1;
export function ClipeSugerido() {
  const r = useSugestoes();
  const yt = (r && r.youtube) || [];
  // Escolhe quando a lista chega e de novo a cada vez que a página volta para a frente ou que a
  // pessoa abre o indicado (e não a cada desenho), sem repetir o da última vez.
  const ativa = require('../ritmo').useTelaAtiva() !== false;
  const [rodada, setRodada] = useState(0);
  const antes = useRef(ativa);
  useEffect(() => {
    if (ativa && !antes.current) setRodada((n) => n + 1);
    antes.current = ativa;
  }, [ativa]);
  const escolha = useRef({ chave: null, k: 0 });
  const chave = yt.length ? `${yt.length}:${yt[0].id || yt[0].title}:${rodada}` : null;
  if (chave && escolha.current.chave !== chave) {
    let k = Math.floor(Math.random() * yt.length);
    if (yt.length > 1 && k === ultimoIndicado) k = (k + 1) % yt.length;
    ultimoIndicado = k;
    escolha.current = { chave, k };
  }
  if (!yt.length) return null;
  const k = escolha.current.k % yt.length;
  const fila = [...yt.slice(k), ...yt.slice(0, k)];
  const c = fila[0];
  return (
    <TouchableOpacity onPress={() => (abrirClipes(fila, 0), setRodada((n) => n + 1))} activeOpacity={0.85} style={st.sugLinha} accessibilityLabel={`Assistir o clipe indicado: ${c.title}`}>
      <View style={st.sugFoto}>
        {c.cover ? <Photo uri={c.cover} style={StyleSheet.absoluteFill} /> : null}
        <View style={st.sugPlayP}>
          <Ionicons name="play" size={12} color="#0B0D1A" style={{ marginLeft: 1 }} />
        </View>
      </View>
      <View style={{ flex: 1, minWidth: 0, marginLeft: 10 }}>
        <Text style={st.sugSeloL}>REALYZ INDICA</Text>
        <Text style={st.sugTL} numberOfLines={1}>{c.title}</Text>
        <Text style={st.sugSL} numberOfLines={1}>{c.artist}{fila.length > 1 ? ` · e mais ${fila.length - 1} em seguida` : ''}</Text>
      </View>
      <Ionicons name="logo-youtube" size={18} color="#FF0000" />
    </TouchableOpacity>
  );
}

// Sugestões pelo gosto da pessoa (estilos mais ouvidos no Realyz). Poucas, e só com a Galeria aberta.
export function SugestoesExternas() {
  const r = useSugestoes();
  useEffect(() => () => pararPrevia(), []);
  if (!r) return null;
  return <Faixas titulo="Sugestões para você" sub={`Fora do Realyz · ${(r.estilos || []).join(', ')}. Ouça a prévia ou o clipe; a música completa fica na loja.`} apple={r.apple} youtube={r.youtube} />;
}

// Resultado da busca fora do Realyz. Enquanto a pessoa digita, vem só a Apple (atualiza sozinho);
// ao apertar buscar (youtube = true), entram também os clipes do YouTube.
// Buscas já feitas ficam guardadas no aparelho por 30 min: apagar uma letra e digitar de novo, ou
// voltar a um estilo, mostra o resultado na hora, sem esperar o servidor.
const buscasFeitas = new Map(); // chave → { ate, valor }
const guardada = (k) => {
  const c = buscasFeitas.get(k);
  return c && c.ate > Date.now() ? c.valor : null;
};
export function BuscaExterna({ termo, youtube = false }) {
  const [r, setR] = useState(() => guardada(String(termo || '').trim().toLowerCase() + (youtube ? '|yt' : '')) || guardada(String(termo || '').trim().toLowerCase()));
  const [carregando, setCarregando] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const [de_novo, setDeNovo] = useState(0); // "Tentar de novo"
  const ultimo = useRef('');
  useEffect(() => {
    const q = String(termo || '').trim();
    if (q.length < 2) {
      ultimo.current = '';
      return setR(null);
    }
    const chave = q.toLowerCase() + (youtube ? '|yt' : '');
    if (chave === ultimo.current && !de_novo) return;
    ultimo.current = chave;
    // Já buscado antes: aparece na hora. Sem os clipes ainda, mostra a Apple enquanto eles chegam.
    const pronta = guardada(chave);
    if (pronta) {
      setCarregando(false);
      return setR(pronta);
    }
    const soApple = youtube ? guardada(q.toLowerCase()) : null;
    if (soApple) setR(soApple);
    let vivo = true;
    setCarregando(true);
    setFalhou(false);
    // Busca; se a fonte falhou (ou a internet caiu), tenta de novo sozinho (2 s e 6 s depois).
    // Só guarda resultado que veio completo: um vazio por falha não pode travar a busca por 30 min.
    let espera = null;
    const tentar = (n) =>
      buscarExterna(q, youtube)
        .then((x) => {
          if (!vivo) return;
          const falha = !x || (x.falhou && x.falhou.length);
          if (x && !falha) {
            if (buscasFeitas.size > 200) buscasFeitas.delete(buscasFeitas.keys().next().value);
            buscasFeitas.set(chave, { ate: Date.now() + 30 * 60000, valor: x });
          }
          if (x && (x.apple.length || x.youtube.length || !falha)) setR(x);
          if (falha && n < 2) return void (espera = setTimeout(() => tentar(n + 1), n ? 6000 : 2000));
          if (falha) setFalhou(true);
          setCarregando(false);
        })
        .catch(() => {
          if (!vivo) return;
          if (n < 2) return void (espera = setTimeout(() => tentar(n + 1), n ? 6000 : 2000));
          setFalhou(true);
          setCarregando(false);
        });
    tentar(0);
    return () => {
      vivo = false;
      clearTimeout(espera);
    };
  }, [termo, youtube, de_novo]);
  useEffect(() => () => pararPrevia(), []);
  // Enquanto busca de novo, o resultado anterior continua na tela (sem piscar).
  // Procurando: uma linha pequena com o aviso (as músicas do Realyz já aparecem logo abaixo).
  const procurando = (
    <View style={st.procurando}>
      <ActivityIndicator size="small" color={colors.primary} />
      <Text style={[st.sub, { marginTop: 0, marginLeft: 8 }]}>Procurando também fora do Realyz…</Text>
    </View>
  );
  const tentarDeNovo = (
    <TouchableOpacity onPress={() => (ultimo.current = '', setDeNovo((n) => n + 1))} style={st.procurando} accessibilityLabel="Buscar de novo fora do Realyz">
      <Ionicons name="refresh" size={16} color={colors.primary} />
      <Text style={[st.sub, { marginTop: 0, marginLeft: 6, color: colors.primary, fontWeight: '700' }]}>Não deu para buscar fora do Realyz agora. Tocar para tentar de novo</Text>
    </TouchableOpacity>
  );
  // Primeira busca ainda procurando: as sugestões continuam na tela (dá para ir ouvindo enquanto isso).
  const enquanto = () => {
    const s = sugestoesGuardadas();
    if (!s || (!s.apple.length && !s.youtube.length)) return procurando;
    return (
      <View>
        {procurando}
        <Faixas titulo="Enquanto procura, ouça" sub="Sugestões pelo seu gosto." apple={s.apple} youtube={s.youtube} />
      </View>
    );
  };
  if (!r) return carregando ? enquanto() : falhou ? tentarDeNovo : null;
  if (!r.apple.length && !r.youtube.length) return carregando ? enquanto() : falhou ? tentarDeNovo : <Text style={st.sub}>Nada encontrado fora do Realyz.</Text>;
  return (
    <View>
      {/* Procurando a palavra nova: o resultado anterior continua tocável até o novo chegar. */}
      {carregando ? procurando : null}
      <Faixas titulo="Fora do Realyz" sub="Ouça a prévia aqui; a completa fica na loja. Não são vendidas no Realyz." apple={r.apple} youtube={r.youtube} />
      {!youtube && r.youtubeLigado ? <Text style={st.credito}>Aperte buscar no teclado para ver também os clipes do YouTube.</Text> : null}
      {youtube && r.youtubeSemCota ? <Text style={st.credito}>Os clipes do YouTube atingiram o limite de hoje: voltam a aparecer depois das 5 h. As prévias continuam.</Text> : null}
    </View>
  );
}

const st = StyleSheet.create({
  seloTopo: { position: 'absolute', left: 6, top: 6, backgroundColor: '#F5C542', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  seloTopoT: { color: '#0B0D1A', fontWeight: '900', fontSize: 9, letterSpacing: 0.6 },
  h: { color: colors.text, fontWeight: '800', fontSize: 16, marginTop: 8 },
  procurando: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  sub: { color: colors.muted, fontSize: 12, marginTop: 2 },
  credito: { color: colors.muted, fontSize: 11, marginBottom: 4 },
  card: { width: 132, marginRight: 10 },
  capa: { width: 132, height: 132, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  playBolinha: { position: 'absolute', right: 8, bottom: 8, width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  nome: { color: colors.text, fontWeight: '800', fontSize: 13, marginTop: 6 },
  artista: { color: colors.muted, fontSize: 12 },
  selo: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: '#000', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5, marginTop: 6 },
  seloT: { color: '#fff', fontSize: 11, fontWeight: '700', marginLeft: 4 },
  cardYt: { width: 200, marginRight: 10 },
  sugLinha: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 14, padding: 8, marginBottom: 10, borderWidth: 1, borderColor: '#EAD7A4' },
  sugFoto: { width: 84, height: 48, borderRadius: 8, overflow: 'hidden', backgroundColor: '#14120E', alignItems: 'center', justifyContent: 'center' },
  sugPlayP: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#F5C542', alignItems: 'center', justifyContent: 'center' },
  sugSeloL: { color: '#A8843A', fontWeight: '900', fontSize: 9.5, letterSpacing: 1 },
  sugTL: { color: colors.text, fontWeight: '800', fontSize: 13.5 },
  sugSL: { color: colors.muted, fontSize: 11.5 },
  sug: { marginBottom: 12, borderRadius: 16, borderWidth: 2, borderColor: '#F5C542', backgroundColor: '#0B0D1A', overflow: 'hidden', elevation: 4, shadowColor: '#A8843A', shadowOpacity: 0.3, shadowRadius: 8 },
  sugCapa: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#14120E', alignItems: 'center', justifyContent: 'center' },
  sugPlay: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#F5C542', alignItems: 'center', justifyContent: 'center' },
  sugSelo: { position: 'absolute', left: 10, top: 10, backgroundColor: 'rgba(11,13,26,0.85)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: '#F5C542' },
  sugSeloT: { color: '#F5C542', fontWeight: '900', fontSize: 10.5, letterSpacing: 1 },
  sugT: { color: '#fff', fontWeight: '800', fontSize: 14 },
  sugS: { color: 'rgba(255,255,255,0.65)', fontSize: 11.5, marginTop: 2 },
  capaYt: { width: 200, height: 112, borderRadius: 12, overflow: 'hidden', backgroundColor: '#111', alignItems: 'center', justifyContent: 'center' },
  ytPlay: { width: 52, height: 36, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center' },
  pp: { backgroundColor: colors.card, borderRadius: 14, padding: 12, marginTop: 8, borderWidth: 1, borderColor: colors.border },
  ppCapa: { width: 56, height: 56, borderRadius: 10, overflow: 'hidden', backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  ppTag: { color: colors.primaryDark, fontSize: 10.5, fontWeight: '800', letterSpacing: 0.5 },
  ppNome: { color: colors.text, fontWeight: '800', fontSize: 15 },
  ppBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center' },
  ppBarra: { height: 4, borderRadius: 2, backgroundColor: colors.border, marginTop: 10, overflow: 'hidden' },
  ppBarraCheia: { height: 4, backgroundColor: colors.primary },
  clipeTopo: { flexDirection: 'row', alignItems: 'center', paddingTop: 36, paddingHorizontal: 10, paddingBottom: 8 },
});
