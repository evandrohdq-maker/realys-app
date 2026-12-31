// Realyz Jogos: os mini jogos da aba Play › Jogos e o cartão "Jogo do dia" do Início.
// Os jogos ficam guardados no servidor (pasta public do site, feitos em jogos3d): aqui vai só a entrada, com a capa e o
// botão de jogar. Assim o aplicativo fica leve e um jogo pode mudar sem precisar de aplicativo novo.
// O Realyz Ascensão (public/ascensao.html) é online: o mundo roda no servidor (server/src/rpg).
import React, { useEffect, useRef, useState } from 'react';
import { View, ScrollView, ActivityIndicator, StyleSheet, TouchableOpacity, Image, Modal, Platform, StatusBar } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../responsive';
import { colors } from '../theme';
import { openRealLive, endRealLive } from './LiveVideo';
import { api, apiOuFila, mediaUrl, serverOn, API_URL } from '../api';
import Brilho from './Brilho';
import { abrirSala } from '../vozSala';

let WebView = null;
if (Platform.OS !== 'web') {
  try {
    WebView = require('react-native-webview').WebView;
  } catch (e) {}
}

// O aplicativo fica sempre em pé. Dentro do Realyz Lendas a tela gira junto com o celular, mesmo com o giro do aparelho
// desligado; ao sair do jogo, volta a ficar em pé (Evandro, 30/12/2026).
let Giro = null;
if (Platform.OS !== 'web') {
  try {
    Giro = require('expo-screen-orientation');
  } catch (e) {}
}
const gira = (on) => {
  try {
    if (Giro && Giro.lockAsync) Giro.lockAsync(on ? Giro.OrientationLock.ALL : Giro.OrientationLock.PORTRAIT_UP).catch(() => {});
  } catch (e) {}
};

export const JOGOS = [
  { k: 'ascensao', nome: 'Realyz Ascensão', d3: true, online: true, txt: 'Crie seu herói, suba do nível 0 em masmorras e na Torre e lute ao lado de outras pessoas. Dragão, equipe, conversa, troca e mercado.', img: require('../../assets/jogos/ascensao.jpg') },
  { k: 'lendas', nome: 'Realyz Lendas', d3: true, masmorra: true, txt: 'Um mundo medieval para explorar: cidades, cavernas, florestas e mais de 100 masmorras, com ilhas para explorar de barco. Sozinho ou em equipe.', img: require('../../assets/jogos/lendas.jpg') },
  { k: 'guardiao', nome: 'Realyz Guardião', d3: true, txt: 'Lance o gancho nos prédios dos dois lados, desvie dos espinhos e chute os vilões em 3D.', img: require('../../assets/jogos/guardiao.jpg') },
  { k: 'corrida', nome: 'Realyz Corrida', d3: true, txt: 'Corra em 3D com o Zás: salte carros e telhados, junte moedas e use a super velocidade.', img: require('../../assets/jogos/corrida.jpg') },
  { k: 'blocos', nome: 'Realyz Blocos', txt: 'Encaixe as peças e complete linhas para limpar o tabuleiro.', img: require('../../assets/jogos/blocos.jpg') },
  { k: 'forte', nome: 'Realyz Fortaleza', d3: true, defesa: true, txt: 'Os orcs não param de chegar! Erga torres, comande seu herói no caminho e segure o castelo até a última onda.', img: require('../../assets/jogos/forte.jpg') },
];
// Jogos em 3D têm página própria; os de desenho dividem a página jogos.html.
const em3d = (j) => !!j.d3;
const enderecoDe = (j) => `/${em3d(j) ? j.k : 'jogos'}.html#app-${j.k}`;
// Um jogo por dia, na ordem, trocando à meia-noite do aparelho.
export const jogoDoDia = (d = new Date()) => JOGOS[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) % JOGOS.length];

// Recordes: a página avisa e a lista mostra.
const CHAVE = 'realyz_jogos_recordes_2';
let recordes = {};
const ouvintes = new Set();
AsyncStorage.getItem(CHAVE).then((v) => {
  recordes = { ...(v ? JSON.parse(v) : {}), ...recordes };
  ouvintes.forEach((f) => f());
}).catch(() => {});
function guardarRecorde(k, n) {
  if (!JOGOS.some((j) => j.k === k) || !(n > (recordes[k] || 0))) return;
  recordes = { ...recordes, [k]: n };
  AsyncStorage.setItem(CHAVE, JSON.stringify(recordes)).catch(() => {});
  mandaRecorde(k);
  ouvintes.forEach((f) => f());
}
// Recorde do Blocos: vai para o ranking como fase única (moedas = pontos). O servidor fica com o melhor.
function mandaRecorde(k) {
  if (k === 'blocos' && recordes.blocos > 0) apiOuFila('POST', '/jogos/fase', { jogo: k, fase: 1, letras: 6, moedas: Math.min(5e6, Math.floor(recordes.blocos)) }).catch(() => {});
}
// Fases dos jogos em 3D: guarda no aparelho e manda para o ranking (sem internet, vai depois).
const fasesDe = (k) => (recordes.fases && recordes.fases[k]) || {};
function guardarFase(k, fase, letras, moedas) {
  if (!JOGOS.some((j) => j.k === k) || !(fase > 0)) return;
  apiOuFila('POST', '/jogos/fase', { jogo: k, fase, letras, moedas }).catch(() => {});
  const f = fasesDe(k);
  const a = f[fase];
  if (a && (a[0] === 6) > (letras === 6)) return;
  if (a && (a[0] === 6) === (letras === 6) && a[1] >= moedas) return;
  recordes = { ...recordes, fases: { ...recordes.fases, [k]: { ...f, [fase]: [letras, moedas] } } };
  AsyncStorage.setItem(CHAVE, JSON.stringify(recordes)).catch(() => {});
  ouvintes.forEach((x) => x());
}
const progresso = (j) => {
  if (j.online) return 'Online, com outras pessoas';
  if (!em3d(j)) return recordes[j.k] ? `Seu recorde: ${recordes[j.k]}` : null;
  const f = Object.values(fasesDe(j.k));
  const n = f.filter((x) => x[0] === 6).length;
  if (j.masmorra) return f.length ? `${n} ${n === 1 ? 'masmorra vencida' : 'masmorras vencidas'}` : null;
  if (j.defesa) return f.length ? `${n} ${n === 1 ? 'fase defendida' : 'fases defendidas'}` : null;
  return f.length ? `${n} ${n === 1 ? 'fase completa' : 'fases completas'}` : null;
};
function useRecordes() {
  const [, set] = useState(0);
  useEffect(() => {
    const f = () => set((n) => n + 1);
    ouvintes.add(f);
    return () => ouvintes.delete(f);
  }, []);
  return recordes;
}

// Janela do ranking (com título e fechar) ou só a tabela, dentro da aba Rankings da página Games.
function MolduraRank({ dentro, jogo, sub, onClose, children }) {
  const insets = useSafeAreaInsets();
  if (dentro) return <View style={{ marginTop: 4 }}>{sub ? <Text style={[styles.txt, { marginBottom: 8 }]}>{sub}</Text> : null}{children}</View>;
  return (
    <View style={[StyleSheet.absoluteFill, styles.rk, { paddingTop: insets.top + 10, paddingBottom: insets.bottom }]}>
      <View style={styles.rkMeio}>
        <View style={styles.rkTopo}>
          <View style={{ flex: 1 }}>
            <Text style={styles.rkTit}>Ranking</Text>
            <Text style={styles.txt}>{jogo.nome}{sub ? ` · ${sub}` : ''}</Text>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.rkX} accessibilityLabel="Fechar o ranking">
            <Ionicons name="close" size={22} color={colors.text} />
          </TouchableOpacity>
        </View>
        {children}
      </View>
    </View>
  );
}
const Rola = ({ dentro, children }) => (dentro ? <View>{children}</View> : <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>{children}</ScrollView>);

// Ranking: geral (fases completas) ou de uma fase (quem completou a palavra e quantas moedas).
function Ranking({ jogo, onClose, dentro }) {
  const [fase, setFase] = useState(0); // 0 = geral
  const [d, setD] = useState(null);
  const [erro, setErro] = useState('');
  useEffect(() => {
    let vivo = true;
    setErro('');
    api('GET', `/jogos/ranking?jogo=${jogo.k}${fase ? `&fase=${fase}` : ''}`)
      .then((r) => vivo && setD({ ...r, fase }))
      .catch((e) => vivo && setErro(e && e.status === 401 ? 'Entre na sua conta para ver o ranking.' : 'Não deu para abrir o ranking agora. Tente de novo daqui a pouco.'));
    return () => (vivo = false);
  }, [fase]);
  const semFases = jogo.k === 'blocos' || jogo.k === 'ascensao';
  const info = (x) => (jogo.k === 'blocos' ? 'Melhor jogada' : `Torre: ${x.torre ? `andar ${x.torre}` : 'ainda não subiu'}`);
  const linha = (x, k) => (
    <View key={k} style={[styles.rkLinha, x.eu && styles.rkEu]}>
      <Text style={[styles.rkPos, x.pos < 4 && { color: colors.primaryDark }]}>{x.pos}º</Text>
      {x.foto ? <Image source={{ uri: mediaUrl(x.foto) }} style={styles.rkFoto} /> : <View style={[styles.rkFoto, styles.rkSem]}><Text style={styles.rkIni}>{String(x.nome || '?').trim().charAt(0).toUpperCase()}</Text></View>}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={styles.rkNome}>{x.eu ? 'Você' : x.nome}</Text>
        <Text numberOfLines={1} style={[styles.rkInfo, d.fase && x.completa && { color: '#0B7A4B', fontWeight: '700' }]}>
          {semFases ? info(x) : jogo.defesa ? (d.fase ? 'Fortaleza defendida' : `${x.completas} ${x.completas === 1 ? 'fase defendida' : 'fases defendidas'}`) : d.fase ? (jogo.masmorra ? 'Masmorra vencida' : x.completa ? 'REALYZ completo' : `Incompleta · ${x.letras} de 6 letras`) : jogo.masmorra ? `${x.completas} ${x.completas === 1 ? 'masmorra vencida' : 'masmorras vencidas'}` : `${x.completas} de ${x.fases} ${x.fases === 1 ? 'fase completa' : 'fases completas'}`}
        </Text>
      </View>
      <Text style={styles.rkMoedas}>{jogo.k === 'ascensao' ? x.nivel : Number(x.moedas).toLocaleString('pt-BR')} <Text style={styles.rkInfo}>{jogo.k === 'ascensao' ? 'nível' : jogo.k === 'blocos' ? 'pontos' : jogo.masmorra ? 'de ouro' : jogo.defesa ? (x.moedas === 1 ? 'ponto' : 'pontos') : x.moedas === 1 ? 'moeda' : 'moedas'}</Text></Text>
    </View>
  );
  const fora = d && d.eu && !d.itens.some((x) => x.eu);
  return (
    <MolduraRank dentro={dentro} jogo={jogo} onClose={onClose}>
        {semFases ? null : <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginBottom: 10 }}>
          {Array.from({ length: Math.min(200, (d && d.ultimaFase) || 1) + 1 }, (_, i) => (
            <TouchableOpacity key={i} onPress={() => setFase(i)} style={[styles.rkAba, fase === i && styles.rkAbaOn]} accessibilityLabel={i ? `${jogo.masmorra ? 'Masmorra' : 'Fase'} ${i}` : 'Geral'}>
              <Text style={[styles.rkAbaTxt, fase === i && { color: '#FFFFFF' }]}>{i ? `${jogo.masmorra ? 'Masmorra' : 'Fase'} ${i}` : 'Geral'}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>}
        {erro ? <Text style={styles.rkAviso}>{erro}</Text> : !d || d.fase !== fase ? <ActivityIndicator color={colors.accent} style={{ marginTop: 40 }} /> : (
          <Rola dentro={dentro}>
            {d.itens.length ? d.itens.map(linha) : <Text style={styles.rkAviso}>Ninguém entrou neste ranking ainda. Jogue e seja o primeiro!</Text>}
            {fora ? linha(d.eu, 'eu') : null}
          </Rola>
        )}
    </MolduraRank>
  );
}

const RankingDe = (p) => (p.jogo.k === 'lendas' ? <RankingLendas {...p} /> : <Ranking {...p} />);

// Realyz Lendas: todos os jogadores numa tabela só, por nível, masmorras vencidas ou habilidade.
const RK_POR = [['nivel', 'Nível'], ['masmorras', 'Masmorras'], ['skills', 'Habilidades']];
const RK_SK = { '': 'Melhor', punho: 'Punho', espada: 'Espada', machado: 'Machado', clava: 'Clava', escudo: 'Escudo', dist: 'Distância', magia: 'Magia' };
const RK_CL = { guerreiro: 'Guerreiro', elfo: 'Arqueiro', mago: 'Mago', necro: 'Necromante', druida: 'Druida', paladino: 'Paladino', ladrao: 'Ladrão', assassino: 'Assassino', monge: 'Monge' };
function RankingLendas({ jogo, onClose, dentro }) {
  const [por, setPor] = useState('nivel');
  const [sk, setSk] = useState('');
  const [d, setD] = useState(null);
  const [erro, setErro] = useState('');
  const vez = useRef(0);
  const busca = (de) => {
    const v = ++vez.current;
    setErro('');
    if (!de) setD(null);
    api('GET', `/jogos/lendas/ranking?por=${por}&sk=${por === 'skills' ? sk : ''}&de=${de}`)
      .then((r) => v === vez.current && setD((a) => (de && a ? { ...r, itens: [...a.itens, ...r.itens] } : r)))
      .catch((e) => v === vez.current && setErro(e && e.status === 401 ? 'Entre na sua conta para ver o ranking.' : 'Não deu para abrir o ranking agora. Tente de novo daqui a pouco.'));
  };
  useEffect(() => {
    busca(0);
    return () => { vez.current++; };
  }, [por, sk]);
  const aba = (k, n, on, f) => (
    <TouchableOpacity key={k} onPress={f} style={[styles.rkAba, on && styles.rkAbaOn]} accessibilityLabel={n}>
      <Text style={[styles.rkAbaTxt, on && { color: '#FFFFFF' }]}>{n}</Text>
    </TouchableOpacity>
  );
  const col = (v, on, sub) => (
    <View style={styles.rlCol}>
      <Text style={[styles.rlNum, on && styles.rlOn]}>{v}</Text>
      {sub ? <Text numberOfLines={1} style={styles.rlSub}>{sub}</Text> : null}
    </View>
  );
  const linha = (x, k) => (
    <View key={k} style={[styles.rkLinha, styles.rlLinha, x.eu && styles.rkEu]}>
      <Text style={[styles.rlPos, x.pos < 4 && { color: colors.primaryDark }]}>{x.pos}º</Text>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={styles.rkNome}>{x.heroi}{x.eu ? ' (você)' : ''}</Text>
        <Text numberOfLines={1} style={styles.rkInfo}>{RK_CL[x.classe] || ''}{x.conta && !x.eu ? ` · ${x.conta}` : ''}</Text>
      </View>
      {col(x.nivel, por === 'nivel')}
      {col(x.masm, por === 'masmorras')}
      {col(x.skill ? x.valor : '-', por === 'skills', RK_SK[x.skill])}
    </View>
  );
  return (
    <MolduraRank dentro={dentro} jogo={jogo} onClose={onClose} sub={d ? `${d.jogadores} ${d.jogadores === 1 ? 'jogador registrado' : 'jogadores registrados'}` : ''}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginBottom: 8 }}>{RK_POR.map(([k, n]) => aba(k, n, por === k, () => setPor(k)))}</ScrollView>
        {por === 'skills' ? <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginBottom: 8 }}>{Object.keys(RK_SK).map((k) => aba(k || 'melhor', RK_SK[k], sk === k, () => setSk(k)))}</ScrollView> : null}
        {erro ? <Text style={styles.rkAviso}>{erro}</Text> : !d ? <ActivityIndicator color={colors.accent} style={{ marginTop: 40 }} /> : (
          <Rola dentro={dentro}>
            <View style={styles.rlCab}>
              <Text style={[styles.rlCabTxt, { flex: 1, textAlign: 'left', paddingLeft: 48 }]}>Herói</Text>
              {['Nível', 'Masmorras', 'Habilidade'].map((n) => <Text key={n} style={[styles.rlCabTxt, styles.rlCol]}>{n}</Text>)}
            </View>
            {d.eu && !d.itens.some((x) => x.eu) ? linha(d.eu, 'eu') : null}
            {d.itens.length ? d.itens.map((x) => linha(x, x.pos)) : <Text style={styles.rkAviso}>Ninguém criou herói ainda. Seja o primeiro!</Text>}
            {d.mais ? <TouchableOpacity onPress={() => busca(d.itens.length)} style={[styles.rkAba, { alignSelf: 'center', marginTop: 8 }]}><Text style={styles.rkAbaTxt}>Ver mais</Text></TouchableOpacity> : null}
          </Rola>
        )}
    </MolduraRank>
  );
}

// No navegador do celular o jogo abre em tela cheia junto com o toque em Jogar (o navegador só deixa assim).
// No computador quem cuida é o botão do próprio jogo e a tecla V.
function telaCheia(on) {
  if (Platform.OS !== 'web') return;
  try {
    const d = document;
    const el = d.documentElement;
    const cheia = d.fullscreenElement || d.webkitFullscreenElement;
    const r = on
      ? !cheia && window.matchMedia('(pointer:coarse)').matches && el.requestFullscreen && el.requestFullscreen({ navigationUI: 'hide' })
      : cheia && (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    if (r && r.catch) r.then(() => on && window.screen.orientation && window.screen.orientation.lock && window.screen.orientation.lock('any')).catch(() => {});
  } catch (e) {}
}

function JogoAberto({ jogo, onClose }) {
  const insets = useSafeAreaInsets();
  useEffect(() => {
    if (jogo.k !== 'lendas') return undefined;
    gira(true);
    return () => gira(false);
  }, []);
  const frame = useRef(null);
  const web = useRef(null);
  const [abriu] = useState(() => Math.floor(Date.now() / 3e5)); // o celular pega sempre a página mais nova do jogo
  const [ranking, setRanking] = useState(false);
  const [erro, setErro] = useState('');
  // Jogo online: a página pede um bilhete de entrada e o app busca com a conta da pessoa.
  const darBilhete = () => {
    if (!jogo.online) return;
    if (!serverOn()) return setErro('Entre na sua conta para jogar com outras pessoas.');
    api('POST', '/jogos/ascensao/bilhete', {})
      .then((r) => {
        setErro('');
        if (Platform.OS === 'web') {
          if (frame.current) frame.current.contentWindow.postMessage(`rzbilhete|${API_URL}|${r.bilhete}`, window.location.origin);
        } else if (web.current) web.current.injectJavaScript(`window.rzBilhete&&window.rzBilhete(${JSON.stringify(API_URL)},${JSON.stringify(r.bilhete)});true;`);
      })
      .catch((e) => setErro(e && e.status === 401 ? 'Entre na sua conta para jogar com outras pessoas.' : 'Sem conexão com o jogo. Tentando de novo...'));
  };
  const [abrindo, setAbrindo] = useState(Platform.OS !== 'web');
  // Realyz Lendas: o personagem fica na conta. A página pede ao abrir e avisa quando ele muda.
  const lenda = useRef({ t: null, dados: null });
  const motivo = (e) => (e && e.status === 401 ? 'Entre na sua conta do Realyz de novo.' : (e && e.message) || 'Sem conexão com o Realyz.');
  const guardaLenda = () => {
    const l = lenda.current;
    clearTimeout(l.t);
    if (!l.dados) return;
    const dados = l.dados;
    l.dados = null;
    l.desde = 0;
    api('POST', '/jogos/lendas', { dados })
      .then(() => paraJogo('rzconta:' + JSON.stringify({ ok: true })))
      .catch((e) => {
        // nunca falha calado: o jogo mostra o aviso e tenta de novo (o herói também fica no aparelho)
        paraJogo('rzconta:' + JSON.stringify({ ok: false, txt: motivo(e) }));
        if (l.dados || l.fim) return;
        l.dados = dados;
        l.t = setTimeout(guardaLenda, e && e.status === 400 ? 60000 : 8000);
      });
  };
  useEffect(() => {
    // fechou a aba ou saiu do app: manda na hora, sem esperar
    const sai = () => guardaLenda();
    const web9 = Platform.OS === 'web';
    if (web9) for (const n of ['pagehide', 'blur']) window.addEventListener(n, sai);
    return () => {
      if (web9) for (const n of ['pagehide', 'blur']) window.removeEventListener(n, sai);
      guardaLenda();
      lenda.current.fim = true;
      clearTimeout(lenda.current.tp);
    };
  }, []);
  const paraJogo = (m) => {
    if (Platform.OS === 'web') frame.current && frame.current.contentWindow.postMessage(m, window.location.origin);
    else web.current && web.current.injectJavaScript(`window.dispatchEvent(new MessageEvent('message',{data:${JSON.stringify(m)}}));true;`);
  };
  // {} no fim: sempre a resposta do servidor na hora, nunca a cópia guardada no aparelho (que pode ser antiga).
  const pedeLenda = () => {
    const l = lenda.current;
    if (l.pedindo || l.fim) return;
    l.pedindo = true;
    clearTimeout(l.tp);
    api('GET', '/jogos/lendas', undefined, {})
      .then((r) => paraJogo('rzlendas:' + JSON.stringify(r)))
      .catch((e) => {
        paraJogo('rzconta:' + JSON.stringify({ ok: false, busca: true, txt: motivo(e) }));
        if (!l.fim) l.tp = setTimeout(pedeLenda, 5000);
      })
      .finally(() => (l.pedindo = false));
  };
  // Live de dentro do jogo: a página envia só a imagem do jogo; aqui a live é aberta na conta da pessoa, com
  // o sinal de vida e os comentários repassados para aparecerem por cima do jogo.
  const live = useRef(null);
  const paraLive = (x) => paraJogo('rzlive:' + JSON.stringify(x));
  const fechaLive = () => {
    const l = live.current;
    live.current = null;
    if (!l) return;
    clearInterval(l.t);
    if (l.id) endRealLive(l.id);
  };
  const abreLive = async (titulo) => {
    fechaLive();
    const l = (live.current = { id: null, t: null, desde: 0, n: 0 });
    try {
      const { id } = await openRealLive({ title: String(titulo || jogo.nome).slice(0, 100), cat: 'gamers', hostType: 'usuario', source: 'tela', segmento: jogo.nome });
      if (!id) throw new Error('As transmissões estão desligadas agora. Tente mais tarde.');
      if (live.current !== l) return void endRealLive(id);
      l.id = id;
      const s = await api('POST', `/lives/${id}/stream`);
      if (live.current !== l) return;
      paraLive({ whip: s.whip, token: s.token, iceServers: s.iceServers });
      l.t = setInterval(async () => {
        try {
          if (l.n++ % 5 === 0) api('POST', `/lives/${id}/ping`).catch(() => {});
          const f = await api('GET', `/lives/${id}/feed?since=${l.desde}`, undefined, {});
          if (live.current !== l) return;
          if (f.status && f.status !== 'ao_vivo') return fechaLive(), paraLive({ fim: true });
          l.desde = f.seq || l.desde;
          const com = (f.items || []).filter((i) => i.kind === 'comment' || i.kind === 'gift').map((i) => ({ who: String(i.who || ''), what: i.kind === 'gift' ? 'enviou um presente' : String(i.text || '') }));
          paraLive({ vendo: Math.max(0, f.viewers || 0), com: com.slice(-4) });
        } catch (e) {}
      }, 4000);
    } catch (e) {
      if (live.current === l) fechaLive();
      paraLive({ erro: (e && e.message) || 'Não deu para abrir a live agora.' });
    }
  };
  useEffect(() => {
    if (Platform.OS === 'web') window.addEventListener('pagehide', fechaLive);
    return () => {
      if (Platform.OS === 'web') window.removeEventListener('pagehide', fechaLive);
      fechaLive();
    };
  }, []);
  // Saiu do jogo falando com a equipe: a sala de voz continua no Realyz (src/vozSala.js).
  const voz = useRef(false);
  useEffect(() => () => {
    if (voz.current) abrirSala();
  }, []);
  // Jogar com outras pessoas: a página recebe só um bilhete que vale uma vez, nunca o acesso da conta.
  const entraRede = () => api('POST', '/jogos/lendas/entrar', {}).then((r) => paraJogo('rzrede:' + JSON.stringify({ url: `${API_URL.replace(/^http/, 'ws')}${r.caminho}?bilhete=${encodeURIComponent(r.bilhete)}` }))).catch(() => {});
  const recebe = (m) => {
    if (jogo.k === 'lendas' && String(m).startsWith('rzjogo:lendas:')) {
      try {
        lenda.current.dados = JSON.parse(String(m).slice(14));
        clearTimeout(lenda.current.t);
        const { troca, apagados } = lenda.current.dados, k = `${troca}|${(apagados || []).length}`;
        if (lenda.current.k !== k) { lenda.current.k = k; guardaLenda(); } // criou, trocou ou apagou herói: vai na hora
        else {
          // espera a pessoa parar de mexer, mas nunca mais de 8 segundos: lutando sem parar também salva
          const l = lenda.current, agora = Date.now();
          l.desde = l.desde || agora;
          l.t = setTimeout(guardaLenda, Math.max(0, Math.min(1500, l.desde + 8000 - agora)));
        }
      } catch (e) {}
      return;
    }
    if (jogo.k === 'lendas' && m === 'rzjogo:lendas-pede') return void pedeLenda();
    if (jogo.k === 'lendas' && m === 'rzjogo:lendas-rede') return void entraRede();
    // Cristais, Premium e itens de treino: o jogo pede, o servidor confere e responde.
    if (jogo.k === 'lendas' && String(m).startsWith('rzjogo:lendas-api:')) {
      try {
        const q = JSON.parse(String(m).slice(18));
        const rota = { estado: ['GET', '/jogos/lendas/premium'], cristais: ['POST', '/jogos/lendas/cristais'], loja: ['POST', '/jogos/lendas/loja'], treino: ['POST', '/jogos/lendas/treino'] }[q.a];
        const diz = (x) => paraJogo('rzlapi:' + JSON.stringify({ n: q.n, ...x }));
        if (rota) api(rota[0], rota[1], rota[0] === 'GET' ? undefined : q.b || {}, {}).then((d) => diz({ d }), (e) => diz({ erro: e.message || 'Não deu certo.', cod: e.code }));
      } catch (e) {}
      return;
    }
    if (jogo.k === 'lendas' && String(m).startsWith('rzjogo:live-abre:')) {
      try {
        abreLive(JSON.parse(String(m).slice(17)).titulo);
      } catch (e) {}
      return;
    }
    if (jogo.k === 'lendas' && m === 'rzjogo:live-fim') return void fechaLive();
    const p = String(m || '').split(':');
    if (p[0] !== 'rzjogo') return;
    if (p[1] === 'pronto') setAbrindo(false);
    if (p[1] === 'voz') voz.current = p[2] === '1';
    if (p[1] === 'sair') onClose();
    if (p[1] === 'rec') guardarRecorde(p[2], Number(p[3]) || 0);
    if (p[1] === 'fase') guardarFase(p[2], Number(p[3]) || 0, Number(p[4]) || 0, Number(p[5]) || 0);
    if (p[1] === 'ranking') setRanking(true);
    if (p[1] === 'bilhete') darBilhete();
  };
  useEffect(() => {
    if (Platform.OS !== 'web') return undefined;
    const ouvir = (e) => frame.current && e.source === frame.current.contentWindow && recebe(e.data);
    window.addEventListener('message', ouvir);
    return () => window.removeEventListener('message', ouvir);
  }, []);
  return (
    <View style={[styles.tela, { paddingTop: insets.top, paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right }]}>
      {Platform.OS !== 'web' ? <StatusBar hidden /> : null}
      {Platform.OS === 'web' ? (
        React.createElement('iframe', { ref: frame, src: enderecoDe(jogo).replace('#', `?t=${abriu}#`), title: jogo.nome, allow: 'autoplay; fullscreen; microphone', allowFullScreen: true, style: { border: 0, width: '100%', height: '100%' }, onLoad: () => frame.current && frame.current.focus() })
      ) : WebView ? (
        <WebView
          ref={web}
          source={{ uri: `https://realyz.com.br${enderecoDe(jogo).replace('#', `?t=${abriu}#`)}` }}
          cacheEnabled
          keyboardDisplayRequiresUserAction={false}
          onLoadEnd={() => setTimeout(() => setAbrindo(false), 1500)}
          originWhitelist={['https://realyz.com.br', 'about:blank']}
          style={{ flex: 1, backgroundColor: '#1D1815' }}
          javaScriptEnabled
          domStorageEnabled
          mediaPlaybackRequiresUserAction={false}
          overScrollMode="never"
          bounces={false}
          scrollEnabled={false}
          textZoom={100}
          setSupportMultipleWindows={false}
          onError={() => {
            setAbrindo(false);
            setErro('Este jogo precisa de internet. Confira a conexão e abra de novo.');
          }}
          onMessage={(e) => recebe(e.nativeEvent.data)}
          onRenderProcessGone={onClose}
        />
      ) : null}
      {abrindo && !erro ? (
        <View style={[StyleSheet.absoluteFill, styles.abrindo]} pointerEvents="none">
          <Image source={jogo.img} style={styles.abrindoImg} resizeMode="cover" />
          <Text style={styles.abrindoTxt}>Abrindo {jogo.nome}...</Text>
          <ActivityIndicator color="#E9C06A" size="large" />
        </View>
      ) : null}
      {erro ? <Text style={[styles.erro, { top: insets.top + 64 }]}>{erro}</Text> : null}
      {ranking ? <RankingDe jogo={jogo} onClose={() => setRanking(false)} /> : null}
    </View>
  );
}
// No computador: qual jogo está aberto nesta aba. Se a página for recarregada (F5), o Realyz abre direto nele de novo.
const ABERTO = 'realyz_jogo_aberto';
function anotaAberto(k) {
  if (Platform.OS !== 'web') return;
  try {
    if (k) window.sessionStorage.setItem(ABERTO, k);
    else window.sessionStorage.removeItem(ABERTO);
  } catch (e) {}
}
function jogoRecarregado() {
  if (Platform.OS !== 'web') return null;
  try {
    const n = window.performance.getEntriesByType('navigation')[0];
    const k = window.sessionStorage.getItem(ABERTO);
    return n && n.type === 'reload' && k ? JOGOS.find((j) => j.k === k) || null : null;
  } catch (e) {
    return null;
  }
}

export function JanelaJogo({ jogo, onClose: fechar }) {
  useEffect(() => {
    if (jogo) anotaAberto(jogo.k);
  }, [jogo]);
  const onClose = () => {
    anotaAberto(null);
    telaCheia(false);
    fechar();
  };
  return (
    <Modal visible={!!jogo} animationType="fade" onRequestClose={onClose}>
      {jogo ? <JogoAberto jogo={jogo} onClose={onClose} /> : null}
    </Modal>
  );
}

function JanelaRanking({ jogo, onClose }) {
  return (
    <Modal visible={!!jogo} animationType="slide" onRequestClose={onClose}>
      {jogo ? <RankingDe jogo={jogo} onClose={onClose} /> : null}
    </Modal>
  );
}

function Jogar({ onPress, nome }) {
  return (
    <TouchableOpacity style={styles.btn} onPress={onPress} activeOpacity={0.85} accessibilityLabel={`Jogar ${nome}`}>
      <Brilho radius={14} />
      <Ionicons name="play" size={15} color={colors.onPrimary} />
      <Text numberOfLines={1} style={styles.btnTxt}>Jogar</Text>
    </TouchableOpacity>
  );
}

export function JogosTab() {
  const [aberto, setAberto] = useState(null);
  const [rank, setRank] = useState(null);
  useRecordes();
  const [aba, setAba] = useState('jogos');
  const [rk, setRk] = useState(JOGOS.find((j) => j.k === 'lendas'));
  useEffect(() => mandaRecorde('blocos'), []); // recorde feito antes de existir o ranking
  const dia = jogoDoDia();
  const abas = (
    <View style={styles.abas}>
      {[['jogos', 'Jogos', 'game-controller'], ['rankings', 'Rankings', 'trophy']].map(([k, n, ic]) => (
        <TouchableOpacity key={k} onPress={() => setAba(k)} style={[styles.aba, aba === k && styles.rkAbaOn]} accessibilityRole="tab" accessibilityState={{ selected: aba === k }} accessibilityLabel={n}>
          <Ionicons name={ic} size={17} color={aba === k ? '#FFFFFF' : colors.primaryDark} />
          <Text style={[styles.rkAbaTxt, { marginLeft: 6 }, aba === k && { color: '#FFFFFF' }]}>{n}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
  if (aba === 'rankings') {
    return (
      <View>
        {abas}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginBottom: 12 }}>
          {JOGOS.map((j) => (
            <TouchableOpacity key={j.k} onPress={() => setRk(j)} style={[styles.rkJogo, rk.k === j.k && styles.rkJogoOn]} accessibilityLabel={`Ranking de ${j.nome}`}>
              <Image source={j.img} style={styles.rkJogoImg} resizeMode="cover" />
              <Text numberOfLines={1} style={[styles.rkJogoTxt, rk.k === j.k && { color: '#FFFFFF' }]}>{j.nome.replace('Realyz ', '')}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <Text style={styles.nome}>{rk.nome}</Text>
        <RankingDe key={rk.k} jogo={rk} dentro />
      </View>
    );
  }
  return (
    <View>
      {abas}
      <View style={styles.lista}>
        {[dia, ...JOGOS.filter((j) => j.k !== dia.k)].map((j) => (
          <TouchableOpacity key={j.k} style={styles.card} activeOpacity={0.9} onPress={() => { telaCheia(true); setAberto(j); }} accessibilityLabel={`Abrir ${j.nome}`}>
            <View style={styles.capa}><Image source={j.img} style={styles.img} resizeMode="cover" /></View>
            {em3d(j) ? <View style={styles.selo3d}><Text style={styles.seloTxt}>3D</Text></View> : null}
            {j.k === dia.k ? <View style={styles.selo}><Text style={styles.seloTxt}>Jogo do dia</Text></View> : null}
            <View style={styles.corpo}>
              <Text style={styles.nome}>{j.nome}</Text>
              <Text style={styles.txt}>{j.txt}</Text>
              <View style={styles.pe}>
                <Text style={styles.rec}>{progresso(j) || 'Você ainda não jogou'}</Text>
                {(
                  <TouchableOpacity style={styles.btnRk} onPress={() => setRank(j)} activeOpacity={0.85} accessibilityLabel={`Ranking de ${j.nome}`}>
                    <Ionicons name="trophy" size={15} color={colors.primaryDark} />
                    <Text numberOfLines={1} style={styles.btnRkTxt}>Ranking</Text>
                  </TouchableOpacity>
                )}
                <Jogar nome={j.nome} onPress={() => { telaCheia(true); setAberto(j); }} />
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </View>
      <JanelaJogo jogo={aberto} onClose={() => setAberto(null)} />
      <JanelaRanking jogo={rank} onClose={() => setRank(null)} />
    </View>
  );
}

// Jogo em destaque: cartão grande, fixo no alto do Início, acima das publicações (pedido do Evandro, 29/12/2026).
let voltou = false; // reabrir o jogo depois do F5 acontece uma vez só
export function JogoDestaque({ onTodos }) {
  const j = JOGOS.find((x) => x.k === 'lendas');
  const [aberto, setAberto] = useState(null);
  const jogar = () => {
    telaCheia(true);
    setAberto(j);
  };
  useEffect(() => {
    if (voltou) return;
    voltou = true;
    const r = jogoRecarregado();
    if (r) setAberto(r);
  }, []);
  return (
    <View style={styles.dest}>
      <TouchableOpacity onPress={jogar} activeOpacity={0.92} accessibilityLabel="Jogar Realyz Lendas, o jogo em destaque">
        <Image source={j.img} style={styles.destImg} resizeMode="cover" />
        <View style={styles.selo}>
          <Text style={styles.seloTxt}>Jogo em destaque</Text>
        </View>
      </TouchableOpacity>
      <View style={styles.destPe}>
        <View style={{ flex: 1, minWidth: 0, marginRight: 10 }}>
          <Text numberOfLines={1} style={styles.nome}>{j.nome}</Text>
          <Text style={styles.txt}>Crie seu herói, chame os amigos e explore mais de 100 masmorras.</Text>
          <TouchableOpacity onPress={onTodos} hitSlop={8} accessibilityLabel="Ver todos os jogos">
            <Text style={styles.diaTodos}>Ver todos os jogos</Text>
          </TouchableOpacity>
        </View>
        <Jogar nome={j.nome} onPress={jogar} />
      </View>
      <JanelaJogo jogo={aberto} onClose={() => setAberto(null)} />
    </View>
  );
}

// Cartão pequeno no alto do Início. No dia do Lendas não aparece: ele já está no destaque.
export function JogoDoDia({ onTodos }) {
  const [aberto, setAberto] = useState(null);
  useRecordes();
  const j = jogoDoDia();
  if (j.k === 'lendas') return null;
  return (
    <View style={styles.dia}>
      <TouchableOpacity onPress={() => { telaCheia(true); setAberto(j); }} activeOpacity={0.9} accessibilityLabel={`Jogo do dia: ${j.nome}`}>
        <Image source={j.img} style={styles.diaImg} resizeMode="cover" />
      </TouchableOpacity>
      <View style={{ flex: 1, minWidth: 0, marginHorizontal: 10 }}>
        <Text numberOfLines={1} style={styles.diaRot}>Jogo do dia</Text>
        <Text numberOfLines={1} style={styles.diaNome}>{j.nome}</Text>
        <TouchableOpacity onPress={onTodos} hitSlop={8} accessibilityLabel="Ver todos os jogos">
          <Text numberOfLines={1} style={styles.diaTodos}>{progresso(j) ? `${progresso(j)} · ` : ''}Ver todos</Text>
        </TouchableOpacity>
      </View>
      <Jogar nome={j.nome} onPress={() => { telaCheia(true); setAberto(j); }} />
      <JanelaJogo jogo={aberto} onClose={() => setAberto(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#1D1815' },
  abrindo: { backgroundColor: '#1D1815', alignItems: 'center', justifyContent: 'center' },
  abrindoImg: { width: '86%', maxWidth: 460, aspectRatio: 2, borderRadius: 18 },
  abrindoTxt: { color: '#F4EAD8', fontSize: 18, fontWeight: '800', marginTop: 18, marginBottom: 12 },
  erro: { position: 'absolute', left: 20, right: 20, textAlign: 'center', color: '#2A1600', backgroundColor: '#FFE9A8', borderRadius: 12, padding: 12, fontSize: 15, fontWeight: '600', overflow: 'hidden' },
  lista: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6 },
  card: { flexGrow: 1, flexBasis: 290, margin: 6, borderRadius: 20, backgroundColor: '#FFFFFF', overflow: 'hidden' },
  capa: { width: '100%', aspectRatio: 2 },
  img: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  selo: { position: 'absolute', top: 10, left: 10, backgroundColor: '#FFFFFF', borderRadius: 10, paddingHorizontal: 9, paddingVertical: 4 },
  selo3d: { position: 'absolute', top: 10, right: 10, backgroundColor: '#FFFFFF', borderRadius: 10, paddingHorizontal: 9, paddingVertical: 4 },
  seloTxt: { fontSize: 12, fontWeight: '700', color: colors.accent },
  corpo: { padding: 13 },
  nome: { fontSize: 17, fontWeight: '800', color: colors.text },
  txt: { fontSize: 13, lineHeight: 18, color: colors.muted, marginTop: 3 },
  pe: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 11 },
  rec: { flex: 1, fontSize: 13, color: colors.muted, marginRight: 8 },
  btn: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary, borderRadius: 14, paddingHorizontal: 15, paddingVertical: 10, overflow: 'hidden' },
  btnTxt: { fontSize: 14, fontWeight: '800', color: colors.onPrimary, marginLeft: 5 },
  btnRk: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF1C9', borderRadius: 14, paddingHorizontal: 11, paddingVertical: 10, marginRight: 7 },
  btnRkTxt: { fontSize: 13, fontWeight: '700', color: colors.primaryDark, marginLeft: 5 },
  abas: { flexDirection: 'row', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 4, marginBottom: 12 },
  aba: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 11, borderRadius: 13 },
  rkJogo: { width: 104, marginRight: 8, borderRadius: 14, backgroundColor: '#FFFFFF', overflow: 'hidden', borderWidth: 2, borderColor: '#FFFFFF' },
  rkJogoOn: { backgroundColor: '#0B6B4A', borderColor: '#0B6B4A' },
  rkJogoImg: { width: 100, height: 52, borderRadius: 11 },
  rkJogoTxt: { textAlign: 'center', fontSize: 13, fontWeight: '700', color: colors.text, paddingVertical: 6 },
  rk: { backgroundColor: '#F4F8FB', paddingHorizontal: 14 },
  rlLinha: { paddingHorizontal: 9 },
  rlPos: { width: 38, fontSize: 14, fontWeight: '800', color: colors.muted },
  rlCol: { width: 68, alignItems: 'center' },
  rlNum: { fontSize: 14, fontWeight: '700', color: colors.muted },
  rlOn: { fontSize: 17, fontWeight: '800', color: colors.primaryDark },
  rlSub: { fontSize: 11, color: colors.muted },
  rlCab: { flexDirection: 'row', paddingHorizontal: 9, marginBottom: 5 },
  rlCabTxt: { fontSize: 11, fontWeight: '700', color: colors.muted, textAlign: 'center' },
  rkMeio: { flex: 1, width: '100%', maxWidth: 620, alignSelf: 'center' },
  rkTopo: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  rkTit: { fontSize: 24, fontWeight: '800', color: colors.text },
  rkX: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  rkAba: { paddingHorizontal: 15, paddingVertical: 10, borderRadius: 13, backgroundColor: '#FFFFFF', marginRight: 7 },
  rkAbaOn: { backgroundColor: '#0B6B4A' },
  rkAbaTxt: { fontSize: 14, fontWeight: '700', color: colors.text },
  rkLinha: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 7 },
  rkEu: { backgroundColor: '#FFF6DC', borderWidth: 1.5, borderColor: '#EDBE45' },
  rkPos: { width: 38, fontSize: 16, fontWeight: '800', color: colors.muted },
  rkFoto: { width: 38, height: 38, borderRadius: 19, marginRight: 10 },
  rkSem: { backgroundColor: '#1B3F94', alignItems: 'center', justifyContent: 'center' },
  rkIni: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  rkNome: { fontSize: 15, fontWeight: '700', color: colors.text },
  rkInfo: { fontSize: 12, fontWeight: '400', color: colors.muted, marginTop: 1 },
  rkMoedas: { fontSize: 16, fontWeight: '800', color: colors.primaryDark, marginLeft: 8 },
  rkAviso: { textAlign: 'center', fontSize: 15, color: colors.muted, marginTop: 40, paddingHorizontal: 20 },
  dest: { backgroundColor: '#FFFFFF', borderRadius: 20, overflow: 'hidden', marginBottom: 12 },
  destImg: { width: '100%', aspectRatio: 2, maxHeight: 340 },
  destPe: { flexDirection: 'row', alignItems: 'center', padding: 13 },
  dia: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 18, padding: 9, marginBottom: 12 },
  diaImg: { width: 92, height: 56, borderRadius: 12 },
  diaRot: { fontSize: 12, fontWeight: '700', color: colors.accent },
  diaNome: { fontSize: 15, fontWeight: '800', color: colors.text },
  diaTodos: { fontSize: 12, color: colors.muted, marginTop: 1 },
});
