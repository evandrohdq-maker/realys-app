// Scan facial guiado e automático (celular). As regras são as mesmas do computador: src/rostoRegras.js.
//   1) a pessoa encaixa o rosto na moldura em formato de rosto (de perto) -> o contorno verde vai
//      fechando em volta do rosto e o app bate a 1ª foto sozinho; grava 3 s de vídeo;
//   2) a moldura fica menor e o app pede para afastar o celular do rosto -> encaixou, bate a 2ª foto e grava mais 3 s.
// Só bate a foto com UM rosto, de pé, de frente, encaixado e SEM nada cobrindo
// (boné/chapéu/capuz, óculos, máscara ou mão). O servidor confere tudo de novo.
//
// Como mede: cada checagem tira uma foto rápida (sem animação de obturador, por isso a tela não pisca),
// corta só a parte que aparece na tela (3 × 4), reduz para 360 × 480 e procura o rosto com o ML Kit
// do Google, no próprio celular (nada sai do aparelho nessa etapa). Assim as medidas batem com o que a
// pessoa vê na moldura.
//
// IMPORTANTE (Android): no modo "video" a câmera não tira foto (o Expo só liga a captura de foto
// no modo "picture"). Por isso a câmera fica no modo foto para procurar o rosto e fotografar, e só
// troca para o modo vídeo na hora de gravar os 3 s, voltando depois.
import React, { useEffect, useRef, useState } from 'react';
import { Modal, View, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { Text } from '../responsive';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { File } from 'expo-file-system';
import * as Speech from 'expo-speech';
import { colors } from '../theme';
import { useScreenSharePause } from '../screenShare';
import FaceGuide from './FaceGuide';
import { ETAPAS, PROPORCAO, ACERTOS_SEGUIDOS, avaliarRosto, checarCobertura } from '../rostoRegras';
import Brilho from './Brilho';

let FaceDetection = null;
try { FaceDetection = require('@react-native-ml-kit/face-detection').default; } catch (e) { FaceDetection = null; }
let IM = null;
try { IM = require('expo-image-manipulator'); } catch (e) { IM = null; }
let SK = null;
try { SK = require('@shopify/react-native-skia'); if (!SK || !SK.Skia) SK = null; } catch (e) { SK = null; }

const VIDEO_S = 3;
const INTERVALO_MS = 120; // pausa entre uma checagem e outra
const LARG_CHECAGEM = 360; // imagem pequena usada para procurar o rosto
const LARG_FOTO = 900; // foto que vai para o servidor

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const apagar = (uri) => { try { uri && new File(uri).delete(); } catch (e) { /* já apagado */ } };
const falar = (t) => { try { Speech.stop(); Speech.speak(t, { language: 'pt-BR', rate: 1.0, pitch: 1.05 }); } catch (e) { /* sem voz */ } };

// Parte da foto que aparece na tela: corte 3 × 4 no meio (a prévia da câmera preenche a caixa).
function corteVisivel(w, h) {
  let cw = w, ch = h;
  if (w / h > PROPORCAO) cw = Math.round(h * PROPORCAO); else ch = Math.round(w / PROPORCAO);
  return { originX: Math.round((w - cw) / 2), originY: Math.round((h - ch) / 2), width: cw, height: ch };
}

// Corta a parte visível e reduz. Devolve { uri, width, height, base64? }.
async function recortar(foto, largura, base64 = false) {
  const crop = corteVisivel(foto.width, foto.height);
  if (IM.ImageManipulator && IM.ImageManipulator.manipulate) {
    const ctx = IM.ImageManipulator.manipulate(foto.uri);
    ctx.crop(crop);
    ctx.resize({ width: largura });
    const img = await ctx.renderAsync();
    return img.saveAsync({ compress: base64 ? 0.85 : 0.8, format: IM.SaveFormat.JPEG, base64 });
  }
  return IM.manipulateAsync(foto.uri, [{ crop }, { resize: { width: largura } }], { compress: base64 ? 0.85 : 0.8, format: IM.SaveFormat.JPEG, base64 });
}

// Pixels (RGBA) da imagem pequena, para conferir se tem algo cobrindo o rosto.
async function lerPixels(uri) {
  if (!SK) return null;
  try {
    const { Skia, ColorType, AlphaType } = SK;
    const img = Skia.Image.MakeImageFromEncoded(await Skia.Data.fromURI(uri));
    if (!img) return null;
    const W = img.width(), H = img.height();
    const px = img.readPixels(0, 0, { width: W, height: H, colorType: ColorType.RGBA_8888, alphaType: AlphaType.Unpremul });
    return px ? { px, W, H } : null;
  } catch (e) { return null; }
}

const ponto = (lm) => { const p = lm && (lm.position || lm); return p && typeof p.x === 'number' ? { x: p.x, y: p.y } : null; };

export default function ScanFacial({ visible, title = 'Scan facial', onFrames, onClose }) {
  useScreenSharePause(!!visible, 'biometria');
  const [permission, requestPermission] = useCameraPermissions();
  const cam = useRef(null);
  const ativo = useRef(false);
  const pronta = useRef(false); // câmera já abriu
  const iniciou = useRef(false); // o scan já começou nesta abertura (troca de modo não recomeça)
  const avisoPronta = useRef(null); // quem está esperando a câmera ficar pronta de novo
  const modoAtual = useRef('picture');
  const [modo, setModo] = useState('picture');
  const [tamanhoFoto, setTamanhoFoto] = useState(undefined);
  const [etapa, setEtapa] = useState(0);
  const [dica, setDica] = useState('Abrindo a câmera…');
  const [certo, setCerto] = useState(false);
  const [progresso, setProgresso] = useState(0);
  const [gravando, setGravando] = useState(false);
  const [feitas, setFeitas] = useState(0);
  const [erro, setErro] = useState('');
  const pulso = useRef(new Animated.Value(1)).current;

  // Pulso suave na moldura enquanto procura o rosto.
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([
      Animated.timing(pulso, { toValue: 1.02, duration: 700, useNativeDriver: true }),
      Animated.timing(pulso, { toValue: 1, duration: 700, useNativeDriver: true }),
    ]));
    a.start();
    return () => a.stop();
  }, [pulso]);

  // Abriu o modal: pede a câmera e começa sozinho. Fechou: para tudo.
  useEffect(() => {
    if (!visible) { ativo.current = false; pronta.current = false; iniciou.current = false; Speech.stop(); return undefined; }
    modoAtual.current = 'picture'; setModo('picture');
    setErro(''); setEtapa(0); setFeitas(0); setCerto(false); setProgresso(0); setGravando(false); setDica('Abrindo a câmera…');
    (async () => {
      if (!permission || !permission.granted) {
        const r = await requestPermission();
        if (!r.granted) { setErro('Libere a câmera nas configurações do celular.'); return; }
      }
    })();
    return () => { ativo.current = false; try { cam.current && cam.current.stopRecording(); } catch (e) { /* nada gravando */ } };
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  // Foto 4 × 3 de tamanho médio: rápida para checar e boa para o servidor.
  const escolherTamanho = async () => {
    try {
      const lista = (cam.current && cam.current.getAvailablePictureSizesAsync) ? await cam.current.getAvailablePictureSizesAsync() : [];
      const bons = (lista || []).map((s) => { const [a, b] = String(s).split('x').map(Number); return { s, maior: Math.max(a, b), menor: Math.min(a, b) }; })
        .filter((t) => t.menor && Math.abs(t.maior / t.menor - 4 / 3) < 0.03 && t.menor >= 720)
        .sort((x, y) => x.menor - y.menor);
      if (bons.length) setTamanhoFoto(bons[0].s);
    } catch (e) { /* fica no tamanho padrão */ }
  };

  const fotoRapida = () => cam.current.takePictureAsync({ quality: 0.6, shutterSound: false });

  // Troca a câmera entre foto e vídeo e espera ela abrir de novo no modo novo.
  const trocarModo = async (m) => {
    if (modoAtual.current === m && pronta.current) return;
    pronta.current = false;
    const pronto = new Promise((resolve) => { avisoPronta.current = resolve; });
    modoAtual.current = m;
    setModo(m);
    await Promise.race([pronto, esperar(4000)]);
    avisoPronta.current = null;
    await esperar(250); // a imagem estabiliza
  };

  // Uma checagem: foto rápida -> recorte -> rosto -> regras. Devolve { ok, dica, foto }.
  const checar = async (e) => {
    const p = await fotoRapida();
    let peq = null;
    try {
      peq = await recortar(p, LARG_CHECAGEM);
      const W = peq.width, H = peq.height;
      const faces = await FaceDetection.detect(peq.uri, { performanceMode: 'accurate', landmarkMode: 'all', classificationMode: 'all', contourMode: 'none', minFaceSize: 0.12 });
      if (!faces || faces.length === 0) return { ok: false, semRosto: true, foto: p };
      if (faces.length > 1) return { ok: false, dica: 'Só uma pessoa na câmera, por favor', foto: p };
      const f = faces[0];
      const L = f.landmarks || {};
      const olhoA = ponto(L.leftEye), olhoB = ponto(L.rightEye);
      const nariz = ponto(L.noseBase);
      if (!olhoA || !olhoB || !nariz) return { ok: false, dica: 'Mostre o rosto inteiro, sem nada na frente', foto: p };
      const norm = (q) => ({ x: q.x / W, y: q.y / H });
      const abertos = [f.leftEyeOpenProbability, f.rightEyeOpenProbability].filter((v) => typeof v === 'number' && v >= 0);
      const r = avaliarRosto({
        olhoA: norm(olhoA), olhoB: norm(olhoB), nariz: norm(nariz),
        rotY: f.rotationY, rotZ: f.rotationZ,
        olhosAbertos: abertos.length ? Math.max(...abertos) : null,
      }, e.fase);
      if (!r.ok) return { ...r, foto: p };
      const img = await lerPixels(peq.uri);
      const cobre = img ? checarCobertura(img.px, img.W, img.H, { olhoA, olhoB, nariz }) : null;
      if (cobre) return { ok: false, dica: cobre.dica, foto: p };
      return { ok: true, dica: r.dica, foto: p };
    } catch (err) {
      apagar(p.uri);
      throw err;
    } finally {
      if (peq) apagar(peq.uri);
    }
  };

  // Espera o rosto ficar certo por algumas checagens seguidas. Devolve a última foto certa (inteira).
  const esperarPosicao = async (e) => {
    let seguidos = 0;
    let falhas = 0; // fotos/detecções que deram erro seguidas
    let guardada = null;
    const inicio = Date.now();
    const trocar = (nova) => { if (guardada && guardada !== nova) apagar(guardada.uri); guardada = nova; };
    while (ativo.current) {
      if (!FaceDetection || !IM || falhas >= 10) {
        // Sem detector: contagem regressiva com as instruções (o servidor confere o rosto do mesmo jeito).
        trocar(null);
        for (let s = 4; s > 0 && ativo.current; s--) { setDica(`${e.pedido} · ${s}`); await esperar(1000); }
        return ativo.current ? await fotoRapida() : null;
      }
      let r = null;
      try {
        r = await checar(e);
        falhas = 0;
      } catch (err) {
        falhas += 1; seguidos = 0; trocar(null); setProgresso(0); setCerto(false);
        if (__DEV__) console.warn('[ScanFacial] checagem falhou:', err && err.message);
        await esperar(300);
        continue;
      }
      if (r.ok) {
        seguidos += 1;
        trocar(r.foto);
        setCerto(true); setDica('Perfeito! Segure assim…');
        setProgresso(seguidos / ACERTOS_SEGUIDOS);
        if (seguidos >= ACERTOS_SEGUIDOS) return guardada;
      } else {
        seguidos = 0; trocar(null); apagar(r.foto.uri);
        setCerto(false); setProgresso(0);
        if (r.semRosto) setDica(Date.now() - inicio > 15000 ? 'Não achei seu rosto. Procure um lugar mais iluminado' : e.pedido);
        else setDica(r.dica);
      }
      await esperar(INTERVALO_MS);
    }
    trocar(null);
    return null;
  };

  const capturarEtapa = async (i) => {
    const e = ETAPAS[i];
    setEtapa(i); setCerto(false); setProgresso(0); setDica(e.pedido); falar(e.pedido);
    await trocarModo('picture'); // procurar o rosto e fotografar só funciona no modo foto
    if (!ativo.current) return null;
    await esperar(i === 0 ? 600 : 1800); // dá tempo de ouvir / afastar o celular
    const inteira = await esperarPosicao(e);
    if (!ativo.current || !inteira) { if (inteira) apagar(inteira.uri); return null; }

    // A foto que vai para o servidor é a da última checagem certa (o mesmo instante que passou nas regras).
    let fotoB64 = null;
    try {
      if (IM) {
        const foto = await recortar(inteira, LARG_FOTO, true);
        fotoB64 = foto.base64;
        apagar(foto.uri);
      } else {
        fotoB64 = await new File(inteira.uri).base64();
      }
    } finally { apagar(inteira.uri); }
    if (!fotoB64) throw new Error('foto sem dados');
    setFeitas(i + 1); setProgresso(0);

    setDica('Segure parado… 3 segundinhos');
    await trocarModo('video');
    if (!ativo.current) return null;
    setGravando(true);
    const v = await cam.current.recordAsync({ maxDuration: VIDEO_S });
    setGravando(false);
    if (!ativo.current || !v || !v.uri) return null;
    const arq = new File(v.uri);
    const video = await arq.base64();
    apagar(v.uri);
    return { foto: fotoB64, video };
  };

  const rodar = async () => {
    if (ativo.current) return;
    ativo.current = true;
    try {
      const photos = [];
      const videos = [];
      for (let i = 0; i < ETAPAS.length; i++) {
        const r = await capturarEtapa(i);
        if (!r) return;
        photos.push(r.foto); videos.push(r.video);
      }
      ativo.current = false;
      setDica('Pronto! Scan concluído'); falar('Pronto!');
      onFrames({ videos, photos });
    } catch (e) {
      ativo.current = false; setGravando(false); setCerto(false); setProgresso(0);
      setErro('Não consegui capturar. Toque em "Tentar de novo".');
    }
  };

  // A câmera avisa que abriu: na 1ª vez escolhe o tamanho da foto e começa o scan;
  // nas trocas de modo só libera quem esperava.
  const aoAbrirCamera = () => {
    pronta.current = true;
    if (avisoPronta.current) { avisoPronta.current(); return; }
    if (visible && !iniciou.current) {
      iniciou.current = true;
      (async () => { await escolherTamanho(); await esperar(400); rodar(); })();
    }
  };
  const tentarDeNovo = () => { setErro(''); setFeitas(0); setEtapa(0); setProgresso(0); if (pronta.current || modoAtual.current !== 'picture') rodar(); };
  const fechar = () => { ativo.current = false; Speech.stop(); onClose && onClose(); };

  const e = ETAPAS[etapa];
  const corGuia = certo ? colors.success : colors.primaryDark;
  return (
    <Modal visible={!!visible} animationType="slide" onRequestClose={fechar}>
      <View style={styles.wrap}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.etapa}>{e.titulo}</Text>
        <View style={styles.passos}>
          {ETAPAS.map((_, i) => <View key={i} style={[styles.passo, i < feitas && styles.passoOk, i === etapa && i >= feitas && styles.passoAtual]} />)}
        </View>

        <View style={styles.camBox}>
          {permission && permission.granted ? (
            <CameraView
              ref={cam}
              style={StyleSheet.absoluteFill}
              facing="front"
              mode={modo}
              ratio="4:3"
              pictureSize={tamanhoFoto}
              mute
              animateShutter={false}
              flash="off"
              enableTorch={false}
              onCameraReady={aoAbrirCamera}
            />
          ) : null}
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { transform: [{ scale: certo ? 1 : pulso }] }]}>
            <FaceGuide cor={corGuia} longe={e.fase === 'longe'} progresso={progresso} />
          </Animated.View>
          {gravando ? <View style={styles.rec}><View style={styles.recDot} /><Text style={styles.recText}>gravando</Text></View> : null}
        </View>

        <Text style={[styles.dica, certo && { color: colors.success }]}>{erro ? '' : dica}</Text>
        {!erro ? <Text style={styles.regra}>Sem boné, chapéu, óculos ou máscara</Text> : null}
        {erro ? <Text style={styles.erro}>{erro}</Text> : null}
        {erro ? (
          <TouchableOpacity style={styles.btn} onPress={tentarDeNovo} activeOpacity={0.85}><Brilho radius={14} />
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.btnText}>Tentar de novo</Text>
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity onPress={fechar} style={{ marginTop: 14, paddingVertical: 6 }}>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: colors.muted, textAlign: 'center' }}>Cancelar</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg, paddingTop: 44, paddingHorizontal: 18, paddingBottom: 18 },
  title: { fontSize: 20, fontWeight: '700', color: colors.text, textAlign: 'center' },
  etapa: { fontSize: 13, color: colors.primaryDark, fontWeight: '700', textAlign: 'center', marginTop: 4 },
  passos: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginVertical: 10 },
  passo: { width: 28, height: 5, borderRadius: 3, backgroundColor: colors.borderStrong },
  passoAtual: { backgroundColor: colors.gold },
  passoOk: { backgroundColor: colors.success },
  // flex + aspectRatio: a câmera nunca empurra as instruções para fora da tela.
  camBox: { flexShrink: 1, width: '100%', aspectRatio: PROPORCAO, maxHeight: '62%', borderRadius: 18, overflow: 'hidden', backgroundColor: '#000', alignSelf: 'center' },
  rec: { position: 'absolute', top: 12, right: 12, flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 3 },
  recDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#E5484D', marginRight: 5 },
  recText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  dica: { color: colors.text, fontSize: 17, fontWeight: '700', textAlign: 'center', marginTop: 16, minHeight: 46 },
  regra: { color: colors.muted, fontSize: 12.5, textAlign: 'center', marginTop: 2 },
  erro: { color: '#B42318', textAlign: 'center', marginTop: 4, fontWeight: '600' },
  btn: { backgroundColor: colors.primary, borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginTop: 12 },
  btnText: { color: colors.onPrimary, fontWeight: '700', fontSize: 15 },
});
