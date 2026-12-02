// Só no site: a mesma "cara" do react-native-webrtc, usando o WebRTC do próprio navegador.
// Assim a câmera, as lives, as chamadas e a tela compartilhada também funcionam no realyz.com.br.
const React = require('react');

const has = typeof window !== 'undefined' && !!window.RTCPeerConnection;
const streams = new Map();
let seq = 0;

// No celular, o vídeo aparece pelo "endereço" do stream (stream.toURL()). No navegador, guardamos o
// stream e o <video> busca por esse endereço.
if (has && window.MediaStream && !window.MediaStream.prototype.toURL) {
  window.MediaStream.prototype.toURL = function toURL() {
    if (!this.__rzUrl) {
      seq += 1;
      this.__rzUrl = `rzstream:${seq}`;
      streams.set(this.__rzUrl, this);
    }
    return this.__rzUrl;
  };
}

// muted: o próprio vídeo (câmera de quem transmite) fica mudo para não dar eco; o de quem assiste
// e o da chamada tocam com som. Se o navegador bloquear começar com som, o vídeo começa mudo e
// aparece o botão "Toque para ouvir".
function RTCView({ streamURL, style, objectFit = 'cover', mirror = false, muted = true, pipTag }) {
  const ref = React.useRef(null);
  const [bloqueado, setBloqueado] = React.useState(false);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const s = streams.get(streamURL) || null;
    if (el.srcObject !== s) el.srcObject = s;
    if (!s || !el.play) return;
    el.muted = !!muted;
    el.play().catch((e) => {
      if (muted || !e || e.name !== 'NotAllowedError') return;
      el.muted = true;
      setBloqueado(true);
      el.play().catch(() => {});
    });
  }, [streamURL, muted]);
  const ouvir = () => {
    const el = ref.current;
    if (!el) return;
    el.muted = false;
    el.play().then(() => setBloqueado(false)).catch(() => {});
  };
  const flat0 = Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean)) : style || {};
  // <video> é um elemento "substituído": com position absolute + left/right/top/bottom 0 e SEM largura,
  // o navegador usa o tamanho natural do vídeo (ex.: 1920x1080 da tela) e não o da caixa. Resultado:
  // só aparecia o canto de cima à esquerda da tela, e a webcam (no canto de baixo à direita) sumia.
  // Aqui o vídeo sempre ocupa a caixa e o objectFit ('contain') encaixa a imagem inteira.
  const flat = flat0.position === 'absolute' && flat0.width == null && flat0.height == null ? { ...flat0, width: '100%', height: '100%' } : flat0;
  const video = React.createElement('video', {
    ref,
    autoPlay: true,
    playsInline: true,
    muted,
    'data-rz-pip': pipTag || undefined,
    style: { ...flat, objectFit, transform: mirror ? 'scaleX(-1)' : undefined, display: 'block', backgroundColor: flat.backgroundColor || '#000' },
  });
  if (!bloqueado) return video;
  return React.createElement(
    'div',
    { style: { ...flat, position: flat.position || 'relative' } },
    React.createElement('video', {
      ref,
      autoPlay: true,
      playsInline: true,
      muted: true,
      'data-rz-pip': pipTag || undefined,
      style: { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit, transform: mirror ? 'scaleX(-1)' : undefined, backgroundColor: '#000' },
    }),
    React.createElement(
      'button',
      { onClick: ouvir, style: { position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', zIndex: 5, padding: '12px 18px', borderRadius: 24, border: 'none', background: '#F5C331', color: '#0E0E10', fontWeight: 800, fontSize: 15, cursor: 'pointer' } },
      '🔊 Toque para ouvir'
    )
  );
}

module.exports = has
  ? {
      RTCPeerConnection: window.RTCPeerConnection,
      RTCSessionDescription: window.RTCSessionDescription,
      RTCIceCandidate: window.RTCIceCandidate,
      MediaStream: window.MediaStream,
      mediaDevices: navigator.mediaDevices,
      RTCView,
    }
  : {};

// Janelinha (Picture-in-Picture) do navegador para o vídeo marcado com pipTag. Devolve a janelinha
// ou null; onLeave roda quando a pessoa fecha a janelinha ou toca em "voltar para a guia".
module.exports.openPip = async (tag, onLeave) => {
  if (typeof document === 'undefined' || !document.pictureInPictureEnabled) return null;
  const el = document.querySelector(`video[data-rz-pip="${tag}"]`);
  if (!el) return null;
  const leave = () => {
    el.removeEventListener('leavepictureinpicture', leave);
    onLeave && onLeave();
  };
  el.addEventListener('leavepictureinpicture', leave);
  try {
    return await el.requestPictureInPicture();
  } catch (e) {
    el.removeEventListener('leavepictureinpicture', leave);
    return null;
  }
};
module.exports.closePip = () => {
  try {
    if (document.pictureInPictureElement) document.exitPictureInPicture();
  } catch (e) {}
};
