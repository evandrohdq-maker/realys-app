// Introdução do APK para quem abre o app sem conta: o mesmo clima da abertura do site.
// Universo com a Lotus no centro da galáxia e frases curtas ("Conecte-se conosco. Seu mundo nos negócios começa aqui."),
// depois a logo com anel girando, a Lotus no centro trocando de cor (dourada, roxa, verde) e as áreas do app
// girando em volta. Tudo numa tela só, sem rolar; os tamanhos acompanham a altura da tela.
// Os botões levam para o hall de cadastro ou para Entrar (LoginScreen), que continuam como estavam.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, Image, Pressable, Animated, Easing, StyleSheet, useWindowDimensions, AccessibilityInfo, Linking } from 'react-native';
import Brilho from './Brilho';
import IconeLuz from './IconeLuz';
import { Ionicons } from '@expo/vector-icons';
import FRAMES, { LIGHT } from './lotus/frames';

let SK = null;
try { SK = require('@shopify/react-native-skia'); } catch (e) { SK = null; }
let EA = null;
try { EA = require('expo-audio'); } catch (e) { EA = null; }
const SOM = require('../../assets/sons/intro-universo.m4a');

// Som curto da introdução (brilho cósmico, ~7 s). Baixinho e sem pausar a música de outros apps.
function tocarSom() {
  if (!EA || !EA.createAudioPlayer) return null;
  try {
    if (EA.setAudioModeAsync) EA.setAudioModeAsync({ interruptionMode: 'mixWithOthers', interruptionModeAndroid: 'duckOthers', playsInSilentMode: false }).catch(() => {});
    const p = EA.createAudioPlayer(SOM);
    p.volume = 0.5;
    p.play();
    return p;
  } catch (e) {
    return null;
  }
}

// Universo da introdução: uma galáxia espiral só, girando no meio, estrelas piscando e ligações entre
// estrelas acendendo e apagando (constelações).
const COR_GAL = ['rgba(255,214,140,', 'rgba(180,150,255,', 'rgba(255,150,210,', 'rgba(140,200,255,'];
function Universo({ W, H }) {
  const [t, tick] = useState(0);
  const dados = useMemo(() => {
    if (!SK) return null;
    const { vec } = SK;
    const estrelas = Array.from({ length: Math.round((W * H) / 1500) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 0.9 + 0.3, f: Math.random() * 6.3, v: 0.5 + Math.random() * 2, c: COR_GAL[(Math.random() * 4) | 0] }));
    const r = Math.min(W, H) * 0.48;
    const pts = [];
    for (let k = 0; k < Math.round(r * 9); k++) {
      const d = Math.pow(Math.random(), 0.7) * r;
      const a = ((k % 2) / 2) * Math.PI * 2 + (d / r) * 3.4 + (Math.random() - 0.5) * (1.1 - (d / r) * 0.5);
      pts.push(vec(Math.cos(a) * d, Math.sin(a) * d * 0.55));
    }
    // a Lotus é o centro da galáxia: sem miolo de luz, os braços dourados e lilás saem da flor
    const galaxias = [{ pts, r, x: W * 0.5, y: H * 0.42, a: -0.4, va: 0.035, cor: 'rgba(240,200,110,', semNucleo: true }];
    const nos = Array.from({ length: 34 }, () => ({ x: Math.random() * W, y: Math.random() * H, f: Math.random() * 6.3, c: COR_GAL[(Math.random() * 4) | 0] }));
    const ligacoes = [];
    nos.forEach((a, i) => {
      nos.map((b, j) => [j, Math.hypot(a.x - b.x, a.y - b.y)]).filter(([j]) => j !== i).sort((x, y) => x[1] - y[1]).slice(0, 2)
        .forEach(([j, d]) => { if (d < W * 0.4 && !ligacoes.some((l) => l.a === j && l.b === i)) ligacoes.push({ a: i, b: j, f: Math.random() * 6.3, v: 0.6 + Math.random() * 1.2 }); });
    });
    return { estrelas, galaxias, nos, ligacoes };
  }, [W, H]);
  useEffect(() => {
    const k = setInterval(() => tick((x) => x + 1), 50);
    return () => clearInterval(k);
  }, []);
  if (!SK || !dados) return <View style={[StyleSheet.absoluteFill, { backgroundColor: '#0A0920' }]} />;
  const { Canvas, Rect, Circle, Points, Group, BlurMask, RadialGradient, Line, vec } = SK;
  const seg = t * 0.05;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Canvas style={{ flex: 1 }}>
        <Rect x={0} y={0} width={W} height={H}>
          <RadialGradient c={vec(W * 0.6, H * 0.4)} r={Math.max(W, H) * 0.85} colors={['#1A1440', '#0C0B26', '#04040D']} />
        </Rect>
        <Circle cx={W * 0.15} cy={H * 0.2} r={W * 0.6} color="rgba(150,90,255,0.16)"><BlurMask blur={80} style="normal" /></Circle>
        <Circle cx={W * 0.85} cy={H * 0.75} r={W * 0.55} color="rgba(255,120,190,0.12)"><BlurMask blur={80} style="normal" /></Circle>
        <Circle cx={W * 0.4} cy={H * 0.9} r={W * 0.5} color="rgba(90,170,255,0.12)"><BlurMask blur={80} style="normal" /></Circle>
        {dados.estrelas.map((e, i) => <Circle key={i} cx={e.x} cy={e.y} r={e.r} color={`${e.c}${(0.3 + 0.7 * Math.abs(Math.sin(e.f + seg * e.v))).toFixed(2)})`} />)}
        {dados.ligacoes.map((l, i) => {
          const a = dados.nos[l.a], b = dados.nos[l.b];
          const al = Math.pow(Math.max(0, Math.sin(l.f + seg * l.v)), 3) * 0.7;
          return al < 0.02 ? null : <Line key={'l' + i} p1={vec(a.x, a.y)} p2={vec(b.x, b.y)} color={`rgba(240,207,122,${al.toFixed(2)})`} strokeWidth={1} />;
        })}
        {dados.nos.map((n, i) => (
          <Circle key={'n' + i} cx={n.x} cy={n.y} r={2.2} color={`${n.c}${(0.5 + 0.5 * Math.abs(Math.sin(n.f + seg * 1.3))).toFixed(2)})`}><BlurMask blur={2} style="solid" /></Circle>
        ))}
        {dados.galaxias.map((g, i) => (
          <Group key={'g' + i} transform={[{ translateX: g.x }, { translateY: g.y }, { rotate: g.a + seg * g.va }]}>
            {!g.semNucleo ? <Circle cx={0} cy={0} r={g.r * 0.3} color={`${g.cor}0.45)`}><BlurMask blur={g.r * 0.2} style="normal" /></Circle> : null}
            <Points points={g.pts.filter((_, k) => k % 2 === 0)} mode="points" color={`${g.cor}0.8)`} strokeWidth={1.4} />
            <Points points={g.pts.filter((_, k) => k % 2 === 1)} mode="points" color="rgba(190,160,255,0.75)" strokeWidth={1.3} />
          </Group>
        ))}
      </Canvas>
    </View>
  );
}

const OURO = '#C9A24A', OURO_ESC = '#9A7424', TINTA = '#14120E', CINZA = '#5B564B', BG = '#FFFAF0';
const CORES = ['padrao', 'roxo', 'agro', 'sos']; // dourada, roxa, verde e vermelha
const AREAS = [
  ['Loja', 'bag-handle-outline'], ['Comida', 'restaurant-outline'], ['Serviços', 'construct-outline'],
  ['Músicas', 'musical-notes-outline'], ['Ao vivo', 'radio-outline'], ['Conversas', 'chatbubble-ellipses-outline'],
];
const FRASES = [
  ['Compre ', 'sem sair de casa.'],
  ['Contrate ', 'quem está perto.'],
  ['Peça à Lotus, ', 'ela encontra.'],
  ['Ouça, assista, ', 'converse.'],
  ['Venda ', 'para a cidade inteira.'],
];
const loop = (v, ms, ease = Easing.linear) => Animated.loop(Animated.timing(v, { toValue: 1, duration: ms, easing: ease, useNativeDriver: true }));

// Rede de pontos se ligando (Skia). Sem Skia, fica só o fundo claro.
function Rede({ W, H, n, lig, ativo = true }) {
  const [t, tick] = useState(0);
  // céu de galáxia clara: estrelinhas coloridas que piscam
  const ceu = useMemo(() => Array.from({ length: Math.round((W * H) / 5000) }, () => ({
    x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.2 + 0.5, f: Math.random() * 6.28, v: 0.6 + Math.random() * 1.4,
    c: ['255,200,100', '180,140,255', '255,150,200', '130,185,255'][(Math.random() * 4) | 0],
  })), [W, H]);
  const nos = useMemo(() => Array.from({ length: n }, () => ({
    x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 0.7, vy: (Math.random() - 0.5) * 0.7, r: Math.random() * 1.5 + 1.2,
  })), [W, H, n]);
  useEffect(() => {
    if (!SK || !ativo) return;
    const t = setInterval(() => {
      for (const p of nos) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;
      }
      tick((k) => k + 1);
    }, 50);
    return () => clearInterval(t);
  }, [nos, ativo]);
  if (!SK) return null;
  const { Canvas, Line, Circle, vec, BlurMask } = SK;
  const seg = t * 0.05;
  const linhas = [];
  for (let i = 0; i < nos.length; i++) {
    for (let j = i + 1; j < nos.length; j++) {
      const a = nos[i], b = nos[j], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < lig) linhas.push(<Line key={i + '-' + j} p1={vec(a.x, a.y)} p2={vec(b.x, b.y)} color={`rgba(190,148,60,${((1 - d / lig) * 0.38).toFixed(3)})`} strokeWidth={1} />);
    }
  }
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Canvas style={{ flex: 1 }}>
        {/* nebulosas: lilás, dourada, rosa e azul-céu, bem suaves */}
        <Circle cx={W * 0.1} cy={H * 0.12} r={W * 0.55} color="rgba(190,150,255,0.28)"><BlurMask blur={70} style="normal" /></Circle>
        <Circle cx={W * 0.95} cy={H * 0.38} r={W * 0.5} color="rgba(255,206,110,0.30)"><BlurMask blur={70} style="normal" /></Circle>
        <Circle cx={W * 0.3} cy={H * 0.92} r={W * 0.5} color="rgba(255,160,205,0.22)"><BlurMask blur={70} style="normal" /></Circle>
        <Circle cx={W * 0.85} cy={H * 0.85} r={W * 0.35} color="rgba(140,195,255,0.2)"><BlurMask blur={60} style="normal" /></Circle>
        {ceu.map((e, i) => <Circle key={'e' + i} cx={e.x} cy={e.y} r={e.r} color={`rgba(${e.c},${(0.3 + 0.7 * Math.abs(Math.sin(e.f + seg * e.v))).toFixed(2)})`} />)}
        {linhas}
        {nos.map((p, i) => <Circle key={i} cx={p.x} cy={p.y} r={p.r} color="rgba(176,134,48,0.75)" />)}
      </Canvas>
    </View>
  );
}

// A Lotus 3D respirando; a cor troca devagar: dourada → roxa → dourada → verde.
// ordem: índices de CORES que a flor percorre. Tela principal: dourada, roxa, dourada, verde (repete).
// Introdução: nasce vermelha, passa a roxa e termina dourada (não repete).
function Lotus({ size, ordem = [0, 1, 0, 2], repete = true, passo = 3000 }) {
  const [f, setF] = useState(0);
  const [cor, setCor] = useState(ordem[0]);
  const op = useRef(CORES.map((c, i) => new Animated.Value(i === ordem[0] ? 1 : 0))).current;
  const resp = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let j = 0, dir = 1;
    const t = setInterval(() => {
      j += dir;
      if (j === FRAMES.padrao.idle.length - 1 || j === 0) dir = -dir;
      setF(j);
    }, 170);
    const r = Animated.loop(Animated.sequence([
      Animated.timing(resp, { toValue: 1, duration: 2250, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(resp, { toValue: 0, duration: 2250, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    r.start();
    let k = 0;
    const c = setInterval(() => {
      if (!repete && k >= ordem.length - 1) return;
      k = (k + 1) % ordem.length;
      setCor(ordem[k]);
    }, passo);
    return () => { clearInterval(t); clearInterval(c); r.stop(); };
  }, []);
  useEffect(() => {
    Animated.parallel(op.map((v, i) => Animated.timing(v, { toValue: i === cor ? 1 : 0, duration: 700, useNativeDriver: true }))).start();
  }, [cor]);
  const escala = resp.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] });
  return (
    <Animated.View style={{ width: size, height: size, transform: [{ scale: escala }] }}>
      <Image source={LIGHT.halo} style={[StyleSheet.absoluteFill, { transform: [{ scale: 1.7 }], opacity: 0.85 }]} resizeMode="contain" />
      {CORES.map((c, i) => (
        <Animated.Image key={c} source={FRAMES[c].idle[f]} style={[StyleSheet.absoluteFill, { opacity: op[i] }]} resizeMode="contain" fadeDuration={0} />
      ))}
    </Animated.View>
  );
}

// Frase que se escreve e se apaga sozinha.
function Gira({ inicio, style, boldStyle }) {
  const [txt, setTxt] = useState('');
  const [fi, setFi] = useState(0);
  useEffect(() => {
    let vivo = true, t, k = 0;
    const total = FRASES[fi][0] + FRASES[fi][1];
    const escreve = () => {
      if (!vivo) return;
      k += 1; setTxt(total.slice(0, k));
      t = setTimeout(k < total.length ? escreve : apaga, k < total.length ? 45 : 1900);
    };
    const apaga = () => {
      if (!vivo) return;
      k -= 1; setTxt(total.slice(0, Math.max(k, 0)));
      if (k > 0) t = setTimeout(apaga, 22);
      else t = setTimeout(() => vivo && setFi((x) => (x + 1) % FRASES.length), 250);
    };
    t = setTimeout(escreve, fi === 0 ? inicio : 0);
    return () => { vivo = false; clearTimeout(t); };
  }, [fi]);
  const a = FRASES[fi][0];
  return (
    <Text style={style} numberOfLines={1}>
      {txt.length <= a.length ? txt : a}
      {txt.length > a.length ? <Text style={boldStyle}>{txt.slice(a.length)}</Text> : null}
      <Text style={{ color: OURO }}>|</Text>
    </Text>
  );
}

export default function IntroApp({ onEnter }) {
  const { width: W, height: H } = useWindowDimensions();
  const u = Math.min(H / 800, W / 390, 1.25); // escala pelo tamanho da tela (telas pequenas encolhem tudo)
  const [fase, setFase] = useState(0); // 0..2 = frases da introdução; 3 = tela principal
  const [calmo, setCalmo] = useState(false);
  const [fora, setFora] = useState(false); // universo já sumiu
  const frase = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;
  const tela = useRef(new Animated.Value(0)).current;
  const anelLogo = useRef(new Animated.Value(0)).current;
  const arcoLogo = useRef(new Animated.Value(0)).current;
  const orbita = useRef(new Animated.Value(0)).current;
  const anel1 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled?.().then((v) => { if (v) { setCalmo(true); pular(); } }).catch(() => {});
    const player = tocarSom();
    const loops = [loop(anelLogo, 14000), loop(arcoLogo, 3500), loop(orbita, 60000), loop(anel1, 26000)];
    loops.forEach((l) => l.start());
    const mostra = (i, on) => Animated.timing(frase[i], { toValue: on ? 1 : 2, duration: 800, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    const ts = [
      setTimeout(() => mostra(0, true), 300), setTimeout(() => mostra(0, false), 1500),
      setTimeout(() => { setFase(1); mostra(1, true); }, 1900), setTimeout(() => mostra(1, false), 3500),
      setTimeout(() => { setFase(2); mostra(2, true); }, 3900), setTimeout(() => pular(), 5600),
    ];
    return () => {
      ts.forEach(clearTimeout); loops.forEach((l) => l.stop());
      try { if (player) { player.pause(); player.remove && player.remove(); } } catch (e) { /* já parou */ }
    };
  }, []);
  const feito = useRef(false);
  const pular = () => {
    if (feito.current) return;
    feito.current = true;
    setFase(3);
    Animated.timing(tela, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(() => setFora(true));
  };

  const gira = (v, rev) => v.interpolate({ inputRange: [0, 1], outputRange: rev ? ['360deg', '0deg'] : ['0deg', '360deg'] });
  const fraseEstilo = (i) => ({
    opacity: frase[i].interpolate({ inputRange: [0, 1, 2], outputRange: [0, 1, 0] }),
    transform: [{ translateY: frase[i].interpolate({ inputRange: [0, 1, 2], outputRange: [14, 0, -14] }) }],
  });
  const sobe = { opacity: tela, transform: [{ translateY: tela.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] };

  // medidas (tudo cabe numa tela: núcleo menor, letras menores)
  const LOGO = Math.round(56 * u);
  const NUC = Math.round(Math.min(W * 0.7, H * 0.34));
  const FLOR = Math.round(NUC * 0.38);
  const FLOR_INTRO = Math.round(Math.min(W * 0.42, H * 0.22));
  const BOLA = Math.round(Math.max(32, NUC * 0.12));
  const R = NUC * 0.43;
  const s = estilos(u);

  return (
    <View style={s.tudo}>
      {fase === 3 ? <Rede W={W} H={H} n={30} lig={Math.min(W, H) * 0.3} ativo={!calmo} /> : null}
      {/* Universo das frases: some devagar enquanto a tela clara aparece. */}
      {!fora ? (
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: tela.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }]} pointerEvents="none">
          <Universo W={W} H={H} />
        </Animated.View>
      ) : null}

      {/* Introdução: três frases sobre a rede */}
      {fase < 3 ? (
        <View style={s.introCentro} pointerEvents="box-none">
          {/* A Lotus no centro da galáxia */}
          <View style={{ position: 'absolute', top: H * 0.42 - FLOR_INTRO / 2, left: W / 2 - FLOR_INTRO / 2 }} pointerEvents="none">
            <Lotus size={FLOR_INTRO} ordem={[3, 1, 0]} repete={false} passo={1900} />
          </View>
          <Animated.Text style={[s.frase, fraseEstilo(0)]}>Conecte-se <Text style={s.ouroIntro}>conosco.</Text></Animated.Text>
          <Animated.Text style={[s.frase, fraseEstilo(1)]}>Seu mundo nos <Text style={s.ouroIntro}>negócios</Text></Animated.Text>
          <Animated.Text style={[s.frase, fraseEstilo(2)]}>começa <Text style={s.ouroIntro}>aqui.</Text></Animated.Text>
          <Pressable onPress={pular} style={s.pular} hitSlop={10} accessibilityRole="button"><Text style={s.pularTxt}>Pular</Text></Pressable>
        </View>
      ) : null}

      {/* Tela principal */}
      <Animated.View style={[s.principal, { opacity: tela }]} pointerEvents={fase === 3 ? 'auto' : 'none'}>
        <View style={s.topo}>
          <View style={{ width: LOGO + 18, height: LOGO + 18, alignItems: 'center', justifyContent: 'center' }}>
            <Animated.View style={[s.anelTracejado, { width: LOGO + 12, height: LOGO + 12, borderRadius: LOGO, transform: [{ rotate: gira(anelLogo) }] }]} />
            <Animated.View style={[s.arco, { width: LOGO + 18, height: LOGO + 18, borderRadius: LOGO, transform: [{ rotate: gira(arcoLogo) }] }]} />
            <Image source={require('../../assets/logo-leao.png')} style={{ width: LOGO, height: LOGO }} resizeMode="contain" accessibilityLabel="Realyz" />
          </View>
          <Pressable onPress={() => onEnter('entrar')} style={s.entrarTopo} hitSlop={8}><Text style={s.entrarTopoTxt}>Entrar</Text></Pressable>
        </View>

        {/* Núcleo: anéis, Lotus no meio e as áreas girando em volta */}
        <Animated.View style={[{ width: NUC, height: NUC, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' }, sobe]}>
          <View style={[s.anel, { width: NUC * 0.94, height: NUC * 0.94, borderRadius: NUC, borderColor: 'rgba(201,162,74,0.16)' }]} />
          <View style={[s.anel, { width: NUC * 0.72, height: NUC * 0.72, borderRadius: NUC, borderColor: 'rgba(201,162,74,0.3)' }]} />
          <Animated.View style={[s.anel, { width: NUC * 0.46, height: NUC * 0.46, borderRadius: NUC, borderStyle: 'dashed', transform: [{ rotate: gira(anel1) }] }]} />
          <Lotus size={FLOR} />
          <View style={[s.lotusNome, { top: NUC / 2 + FLOR * 0.5 }]}>
            <Text style={s.lotusNomeB}>Lotus</Text>
            <Text style={s.lotusNomeS}>IA INTEGRADA</Text>
          </View>
          <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate: gira(orbita) }] }]} pointerEvents="none">
            {AREAS.map(([nome, ic], k) => {
              const a = (k / AREAS.length) * Math.PI * 2 - Math.PI / 2;
              return (
                <View key={nome} style={{ position: 'absolute', left: NUC / 2 + Math.cos(a) * R - 40, top: NUC / 2 + Math.sin(a) * R - BOLA / 2, width: 80, alignItems: 'center' }}>
                  <Animated.View style={{ alignItems: 'center', transform: [{ rotate: gira(orbita, true) }] }}>
                    <View style={[s.bola, { width: BOLA, height: BOLA, borderRadius: BOLA }]}>
                      <Ionicons name={ic} size={Math.round(BOLA * 0.46)} color={OURO_ESC} />
                    </View>
                    <Text style={s.chip}>{nome.toUpperCase()}</Text>
                  </Animated.View>
                </View>
              );
            })}
          </Animated.View>
        </Animated.View>

        {/* Textos e botões */}
        <Animated.View style={[s.textos, sobe]}>
          <View style={s.selo}><View style={s.ponto} /><Text style={s.seloTxt}>ALGO NOVO ESTÁ CHEGANDO</Text></View>
          <Text style={s.h1} adjustsFontSizeToFit numberOfLines={2}>Conecte-se ao que <Text style={s.ouro}>vem aí.</Text></Text>
          {fase === 3 ? <Gira inicio={500} style={s.gira} boldStyle={s.giraB} /> : <Text style={s.gira}> </Text>}
          <Text style={s.sub}>Compre, contrate, venda e converse num lugar só, com a Lotus, nossa inteligência artificial, pronta para achar tudo para você.</Text>
          <Pressable onPress={() => onEnter('cadastro')} style={({ pressed }) => [s.btOuro, pressed && { opacity: 0.85 }]} accessibilityRole="button">
            <Brilho radius={99} forte={0.7} />
            <Text style={s.btOuroTxt}>Quero entrar primeiro</Text>
          </Pressable>
          <Pressable onPress={() => onEnter('entrar')} style={({ pressed }) => [s.btLinha, pressed && { opacity: 0.7 }]} accessibilityRole="button">
            <Text style={s.btLinhaTxt}>Já tenho conta</Text>
          </Pressable>
          {/* Dois atalhos iguais aos do site: empresa (CNPJ) e entregas/corridas. */}
          <View style={s.atalhos}>
            {[['business', 'negocios', 'CNPJ', 'Cadastre-se', 'pioneiro'], ['bicycle', 'servicos', 'Motorista', 'e motoboy', 'entregador']].map(([ic, area, t1, t2, pag]) => (
              <Pressable key={pag} onPress={() => Linking.openURL(`https://realyz.com.br/${pag}.html`).catch(() => {})} style={({ pressed }) => [s.atalho, pressed && { opacity: 0.75 }]} accessibilityRole="button" accessibilityLabel={`${t1}: ${t2}`}>
                <IconeLuz nome={ic} area={area} size={Math.round(32 * u)} />
                <View style={{ marginLeft: 9, flexShrink: 1 }}>
                  <Text numberOfLines={1} style={s.atalhoB}>{t1}</Text>
                  <Text numberOfLines={1} style={s.atalhoS}>{t2}</Text>
                </View>
              </Pressable>
            ))}
          </View>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const estilos = (u) => StyleSheet.create({
  tudo: { flex: 1, backgroundColor: BG },
  introCentro: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', paddingTop: '40%' },
  frase: { position: 'absolute', fontFamily: 'Sora_700Bold', fontSize: Math.round(26 * u), lineHeight: Math.round(32 * u), color: '#FFF8E8', textAlign: 'center', paddingHorizontal: 24, textShadowColor: 'rgba(255,220,150,0.45)', textShadowRadius: 14 },
  ouro: { color: OURO_ESC },
  ouroIntro: { color: '#F0CF7A' },
  pular: { position: 'absolute', right: 20, bottom: 28, borderWidth: 1, borderColor: 'rgba(233,199,106,0.7)', borderRadius: 99, paddingHorizontal: 16, paddingVertical: 8 },
  pularTxt: { fontFamily: 'Manrope_500Medium', fontSize: 13, color: '#FFF1C4' },
  principal: { ...StyleSheet.absoluteFillObject, paddingTop: Math.round(34 * u), paddingBottom: Math.round(14 * u), justifyContent: 'space-between' },
  topo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
  anelTracejado: { position: 'absolute', borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(201,162,74,0.6)' },
  arco: { position: 'absolute', borderWidth: 1.5, borderColor: 'transparent', borderTopColor: '#E8C463', borderRightColor: 'rgba(232,196,99,0.4)' },
  entrarTopo: { borderWidth: 1.5, borderColor: '#E2D3AD', backgroundColor: 'rgba(255,255,255,0.75)', borderRadius: 99, paddingHorizontal: 16, paddingVertical: 8 },
  entrarTopoTxt: { fontFamily: 'Manrope_700Bold', fontSize: Math.round(13 * u), color: TINTA },
  anel: { position: 'absolute', borderWidth: 1.2, borderColor: 'rgba(201,162,74,0.4)' },
  lotusNome: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.92)', borderWidth: 1, borderColor: '#ECD9A8', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3 },
  lotusNomeB: { fontFamily: 'Sora_700Bold', fontSize: Math.round(11 * u), color: OURO_ESC },
  lotusNomeS: { fontFamily: 'Manrope_700Bold', fontSize: Math.round(8.5 * u), letterSpacing: 1, color: CINZA },
  bola: { backgroundColor: 'rgba(255,255,255,0.95)', borderWidth: 1.5, borderColor: '#ECD9A8', alignItems: 'center', justifyContent: 'center', elevation: 2 },
  chip: { marginTop: 3, fontFamily: 'Manrope_700Bold', fontSize: Math.max(7.5, Math.round(8 * u)), letterSpacing: 0.6, color: CINZA },
  textos: { paddingHorizontal: 22, alignItems: 'center' },
  selo: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: 'rgba(255,255,255,0.8)', borderWidth: 1, borderColor: '#ECDCB4', borderRadius: 99, paddingHorizontal: 11, paddingVertical: 5 },
  ponto: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#E8C463' },
  seloTxt: { fontFamily: 'Manrope_700Bold', fontSize: Math.round(9.5 * u), letterSpacing: 1.4, color: OURO_ESC },
  h1: { fontFamily: 'Sora_700Bold', fontSize: Math.round(27 * u), lineHeight: Math.round(32 * u), color: TINTA, textAlign: 'center', marginTop: Math.round(10 * u) },
  gira: { fontFamily: 'Manrope_500Medium', fontSize: Math.round(14 * u), color: CINZA, marginTop: Math.round(6 * u), minHeight: Math.round(20 * u) },
  giraB: { fontFamily: 'Manrope_700Bold', color: TINTA },
  sub: { fontFamily: 'Manrope_400Regular', fontSize: Math.round(13 * u), lineHeight: Math.round(19 * u), color: CINZA, textAlign: 'center', marginTop: Math.round(6 * u), maxWidth: 340 },
  btOuro: { alignSelf: 'stretch', marginTop: Math.round(14 * u), backgroundColor: '#D9BC72', borderRadius: 99, paddingVertical: Math.round(12 * u), alignItems: 'center', elevation: 3 },
  btOuroTxt: { fontFamily: 'Manrope_700Bold', fontSize: Math.round(15 * u), color: '#000' },
  btLinha: { alignSelf: 'stretch', marginTop: Math.round(8 * u), borderWidth: 1.5, borderColor: '#E2D3AD', backgroundColor: 'rgba(255,255,255,0.75)', borderRadius: 99, paddingVertical: Math.round(11 * u), alignItems: 'center' },
  btLinhaTxt: { fontFamily: 'Manrope_700Bold', fontSize: Math.round(14 * u), color: TINTA },
  atalhos: { flexDirection: 'row', alignSelf: 'stretch', gap: 8, marginTop: Math.round(9 * u) },
  atalho: { flex: 1, flexDirection: 'row', alignItems: 'center', borderRadius: 20, borderWidth: 1, borderColor: '#FFFFFF', backgroundColor: 'rgba(255,255,255,0.8)', paddingHorizontal: 10, paddingVertical: Math.round(7 * u) },
  atalhoB: { fontFamily: 'Sora_700Bold', fontSize: Math.round(13 * u), color: TINTA },
  atalhoS: { fontFamily: 'Manrope_600SemiBold', fontSize: Math.round(11 * u), color: CINZA },
  slogan: { marginTop: Math.round(10 * u), fontFamily: 'Manrope_700Bold', fontSize: Math.round(9 * u), letterSpacing: 2, color: '#A8987A' },
});
