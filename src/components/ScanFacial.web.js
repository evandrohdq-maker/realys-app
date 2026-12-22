// Scan facial no navegador (site realyz.com.br). Mesmo resultado e MESMAS REGRAS do celular
// (src/rostoRegras.js): 2 fotos e 2 vídeos de 3 s, e quem decide é o servidor. Diferenças do celular:
//  - a câmera é aberta direto pelo navegador (getUserMedia) e mostrada em pé (3 × 4), espelhada;
//  - o rosto é procurado com o detector do MediaPipe, carregado na hora (nada sai do computador nessa etapa);
//  - os vídeos são gravados com o MediaRecorder do próprio navegador.
// Só tira a foto quando há UM rosto só, de pé, de frente, encaixado na moldura e sem nada cobrindo
// (boné, óculos, máscara, mão).
import React, { useEffect, useRef, useState } from 'react';
import { Modal, View, TouchableOpacity, StyleSheet } from 'react-native';
import { Text } from '../responsive';
import { colors } from '../theme';
import { useScreenSharePause } from '../screenShare';
import FaceGuide from './FaceGuide';
import { ETAPAS, PROPORCAO, ACERTOS_SEGUIDOS, avaliarRosto, checarCobertura } from '../rostoRegras';
import Brilho from './Brilho';

const MP_VER = '1.4.0';
const MP_JS = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VER}/vision_bundle.mjs`;
const MP_WASM = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VER}/wasm`;
const MP_MODELO = 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite';

const VIDEO_MS = 3000;
const INTERVALO_MS = 200;
const LARG_CHECAGEM = 360; // imagem pequena para conferir se tem algo cobrindo o rosto

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const falar = (t) => {
  try {
    const u = new window.SpeechSynthesisUtterance(t); u.lang = 'pt-BR';
    window.speechSynthesis.cancel(); window.speechSynthesis.speak(u);
  } catch (e) { /* sem voz */ }
};

// O detector é carregado uma vez só por página. Sem ele (internet bloqueada), retorna null.
let detectorPromessa = null;
function carregarDetector() {
  if (!detectorPromessa) {
    detectorPromessa = (async () => {
      const importar = new Function('u', 'return import(u)'); // o empacotador não mexe nesse import
      const mp = await importar(MP_JS);
      const arquivos = await mp.FilesetResolver.forVisionTasks(MP_WASM);
      const criar = (delegate) => mp.FaceDetector.createFromOptions(arquivos, {
        baseOptions: { modelAssetPath: MP_MODELO, delegate },
        runningMode: 'VIDEO',
        minDetectionConfidence: 0.5,
      });
      try { return await criar('GPU'); } catch (e) { return criar('CPU'); } // computador sem placa de vídeo
    })().catch(() => { detectorPromessa = null; return null; });
  }
  return detectorPromessa;
}

// Parte visível do vídeo (corte em pé, no meio da imagem da webcam).
function corte(v) {
  const vw = v.videoWidth, vh = v.videoHeight;
  let w = vh * PROPORCAO, h = vh;
  if (w > vw) { w = vw; h = vw / PROPORCAO; }
  return { x: (vw - w) / 2, y: (vh - h) / 2, w, h };
}

// Rosto do MediaPipe -> pontos na área visível (0 a 1). Pontos do detector: olho, olho, ponta do nariz, boca, orelhas.
function pontosVisiveis(det, v, c) {
  const kp = det.keypoints || [];
  if (kp.length < 3) return null;
  const vis = (k) => ({ x: (k.x * v.videoWidth - c.x) / c.w, y: (k.y * v.videoHeight - c.y) / c.h });
  return { olhoA: vis(kp[0]), olhoB: vis(kp[1]), nariz: vis(kp[2]) };
}

// Pixels da parte visível, pequena (para checar boné, óculos e máscara).
let telaChecagem = null;
function pixelsVisiveis(v, c) {
  if (!telaChecagem) telaChecagem = document.createElement('canvas');
  const W = LARG_CHECAGEM, H = Math.round(LARG_CHECAGEM / PROPORCAO);
  telaChecagem.width = W; telaChecagem.height = H;
  const ctx = telaChecagem.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(v, c.x, c.y, c.w, c.h, 0, 0, W, H);
  return { px: ctx.getImageData(0, 0, W, H).data, W, H };
}

// Foto da parte visível, em JPEG (base64 sem o prefixo, como no celular).
function fotografar(v, qualidade = 0.85) {
  const c = corte(v);
  const cv = document.createElement('canvas');
  cv.width = Math.round(c.w); cv.height = Math.round(c.h);
  cv.getContext('2d').drawImage(v, c.x, c.y, c.w, c.h, 0, 0, cv.width, cv.height);
  return cv.toDataURL('image/jpeg', qualidade).split(',')[1];
}

function gravar(stream, ms) {
  return new Promise((resolve, reject) => {
    const tipos = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp8', 'video/webm'];
    const mimeType = tipos.find((t) => window.MediaRecorder && window.MediaRecorder.isTypeSupported(t));
    let rec;
    try { rec = new window.MediaRecorder(stream, mimeType ? { mimeType, videoBitsPerSecond: 1500000 } : undefined); } catch (e) { reject(e); return; }
    const partes = [];
    rec.ondataavailable = (ev) => { if (ev.data && ev.data.size) partes.push(ev.data); };
    rec.onerror = (ev) => reject(ev.error || new Error('gravação falhou'));
    rec.onstop = () => {
      const blob = new Blob(partes, { type: rec.mimeType || 'video/webm' });
      const r = new FileReader();
      r.onload = () => resolve(String(r.result).split(',')[1]);
      r.onerror = reject;
      r.readAsDataURL(blob);
    };
    rec.start();
    setTimeout(() => { try { rec.stop(); } catch (e) { reject(e); } }, ms);
  });
}

export default function ScanFacial({ visible, title = 'Scan facial', onFrames, onClose }) {
  useScreenSharePause(!!visible, 'biometria');
  const video = useRef(null);
  const stream = useRef(null);
  const ativo = useRef(false);
  const [etapa, setEtapa] = useState(0);
  const [dica, setDica] = useState('Abrindo a câmera…');
  const [certo, setCerto] = useState(false);
  const [progresso, setProgresso] = useState(0);
  const [gravando, setGravando] = useState(false);
  const [feitas, setFeitas] = useState(0);
  const [erro, setErro] = useState('');

  const pararCamera = () => {
    if (stream.current) stream.current.getTracks().forEach((t) => t.stop());
    stream.current = null;
  };

  const abrirCamera = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('sem_camera');
    const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    stream.current = s;
    const v = video.current;
    v.srcObject = s;
    await v.play().catch(() => {});
    for (let i = 0; i < 40 && !v.videoWidth; i++) await esperar(100);
  };

  // Espera um rosto só, de pé, encaixado e sem nada cobrindo, por algumas checagens seguidas.
  const esperarPosicao = async (e, detector) => {
    let seguidos = 0;
    const inicio = Date.now();
    while (ativo.current) {
      const v = video.current;
      if (!detector) {
        // Detector não carregou: contagem regressiva (o servidor confere o rosto e os acessórios do mesmo jeito).
        for (let s = 4; s > 0 && ativo.current; s--) { setDica(`${e.pedido} · ${s}`); await esperar(1000); }
        return true;
      }
      let ok = false;
      try {
        const r = detector.detectForVideo(v, performance.now());
        const c = corte(v);
        // só conta rosto que aparece na área visível
        const rostos = (r.detections || []).filter((d) => {
          const b = d.boundingBox;
          const mx = b.originX + b.width / 2, my = b.originY + b.height / 2;
          return mx > c.x && mx < c.x + c.w && my > c.y && my < c.y + c.h && b.width / c.w > 0.08;
        });
        if (rostos.length === 0) {
          setDica(Date.now() - inicio > 15000 ? 'Não achei seu rosto. Procure um lugar mais iluminado' : e.pedido);
        } else if (rostos.length > 1) {
          setDica('Só uma pessoa na câmera, por favor');
        } else {
          const pts = pontosVisiveis(rostos[0], v, c);
          const a = pts ? avaliarRosto(pts, e.fase) : { ok: false, dica: 'Mostre o rosto inteiro, sem nada na frente' };
          let dica = a.dica;
          if (a.ok) {
            const img = pixelsVisiveis(v, c);
            const emPx = (p) => ({ x: p.x * img.W, y: p.y * img.H });
            const cobre = checarCobertura(img.px, img.W, img.H, { olhoA: emPx(pts.olhoA), olhoB: emPx(pts.olhoB), nariz: emPx(pts.nariz) });
            if (cobre) dica = cobre.dica; else ok = true;
          }
          setDica(dica);
        }
      } catch (err) {
        ok = false;
      }
      seguidos = ok ? seguidos + 1 : 0;
      setCerto(ok); setProgresso(seguidos / ACERTOS_SEGUIDOS);
      if (ok) setDica('Perfeito! Segure assim…');
      if (seguidos >= ACERTOS_SEGUIDOS) return true;
      await esperar(INTERVALO_MS);
    }
    return false;
  };

  const rodar = async () => {
    if (ativo.current) return;
    ativo.current = true;
    setErro(''); setEtapa(0); setFeitas(0); setCerto(false); setGravando(false); setDica('Abrindo a câmera…');
    try {
      await abrirCamera();
    } catch (e) {
      ativo.current = false;
      setErro('Não consegui abrir a câmera. Libere a câmera para o realyz.com.br no navegador (no cadeado ao lado do endereço) e tente de novo.');
      return;
    }
    setDica('Preparando o reconhecimento…');
    const detector = await carregarDetector();
    try {
      const photos = [], videos = [];
      for (let i = 0; i < ETAPAS.length; i++) {
        const e = ETAPAS[i];
        setEtapa(i); setCerto(false); setProgresso(0); setDica(e.pedido); falar(e.pedido);
        await esperar(i === 0 ? 500 : 1500);
        if (!(await esperarPosicao(e, detector)) || !ativo.current) return;
        setDica('Segure assim…'); setCerto(true);
        photos.push(fotografar(video.current));
        setFeitas(i + 1); setProgresso(0);
        setGravando(true); setDica('Segure parado… 3 segundinhos');
        videos.push(await gravar(stream.current, VIDEO_MS));
        setGravando(false);
        if (!ativo.current) return;
      }
      ativo.current = false;
      pararCamera();
      setDica('Pronto! Scan concluído'); falar('Pronto!');
      onFrames({ videos, photos });
    } catch (e) {
      ativo.current = false; setGravando(false); setCerto(false);
      setErro('Não consegui capturar. Toque em "Tentar de novo".');
    }
  };

  useEffect(() => {
    if (!visible) { ativo.current = false; pararCamera(); return undefined; }
    carregarDetector(); // já vai baixando enquanto a câmera abre
    const t = setTimeout(rodar, 50);
    return () => { clearTimeout(t); ativo.current = false; pararCamera(); try { window.speechSynthesis.cancel(); } catch (e) { /* sem voz */ } };
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  const fechar = () => { ativo.current = false; pararCamera(); onClose && onClose(); };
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
          <video ref={video} muted playsInline autoPlay style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)', background: '#000' }} />
          <FaceGuide cor={corGuia} longe={e.fase === 'longe'} progresso={progresso} />
          {gravando ? <View style={styles.rec}><View style={styles.recDot} /><Text style={styles.recText}>gravando</Text></View> : null}
        </View>

        <Text style={[styles.dica, certo && { color: colors.success }]}>{erro ? '' : dica}</Text>
        {!erro ? <Text style={styles.regra}>Sem boné, chapéu, óculos ou máscara</Text> : null}
        {erro ? <Text style={styles.erro}>{erro}</Text> : null}
        {erro ? (
          <TouchableOpacity style={styles.btn} onPress={rodar} activeOpacity={0.85}><Brilho radius={14} />
            <Text numberOfLines={1} style={styles.btnText}>Tentar de novo</Text>
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity onPress={fechar} style={{ marginTop: 14, paddingVertical: 6 }}>
          <Text numberOfLines={1} style={{ color: colors.muted, textAlign: 'center' }}>Cancelar</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg, paddingTop: 28, paddingHorizontal: 18, paddingBottom: 18, alignItems: 'center' },
  title: { fontSize: 20, fontWeight: '700', color: colors.text, textAlign: 'center' },
  etapa: { fontSize: 13, color: colors.primaryDark, fontWeight: '700', textAlign: 'center', marginTop: 4 },
  passos: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginVertical: 10 },
  passo: { width: 28, height: 5, borderRadius: 3, backgroundColor: colors.borderStrong },
  passoAtual: { backgroundColor: colors.gold },
  passoOk: { backgroundColor: colors.success },
  // Em pé (3 × 4), sempre cabendo na tela: a altura manda e a largura acompanha.
  camBox: { height: '62%', maxHeight: 560, aspectRatio: PROPORCAO, maxWidth: '100%', borderRadius: 18, overflow: 'hidden', backgroundColor: '#000' },
  rec: { position: 'absolute', top: 12, right: 12, flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 3 },
  recDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#E5484D', marginRight: 5 },
  recText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  dica: { color: colors.text, fontSize: 17, fontWeight: '700', textAlign: 'center', marginTop: 16, minHeight: 46, maxWidth: 520 },
  regra: { color: colors.muted, fontSize: 12.5, textAlign: 'center', marginTop: 2 },
  erro: { color: '#B42318', textAlign: 'center', marginTop: 4, fontWeight: '600', maxWidth: 520 },
  btn: { backgroundColor: colors.primary, borderRadius: 14, paddingVertical: 14, paddingHorizontal: 28, alignItems: 'center', marginTop: 12 },
  btnText: { color: colors.onPrimary, fontWeight: '700', fontSize: 15 },
});
