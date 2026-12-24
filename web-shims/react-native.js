// Só no site: o mesmo react-native-web de sempre, com uma mudança no Modal.
// No computador (tela larga), toda janela e menu que abre (Modal) fica SÓ na área do meio: o menu da
// esquerda (e a coluna da direita) continuam à vista e funcionando, para voltar ao Shop, Food etc.
// Clicar no menu lateral fecha as janelas abertas (evento 'rz-desk-nav', disparado pelo DeskShell).
// No celular (navegador estreito) e no APK nada muda.
const React = require('react');
const RN = require('react-native-web');
let ReactDOM = null;
try {
  ReactDOM = require('react-dom');
} catch (e) {}

// Iguais a src/webFrame.js e src/web/DeskShell.js.
const DESK_MIN = 1000;
const RAIL_MIN = 1320;
const SIDE_W = 248;
const RAIL_W = 340;
const COLUMN = 760;
const wide = () => typeof window !== 'undefined' && window.innerWidth >= DESK_MIN;

function DeskModal(props) {
  const [w, setW] = React.useState(typeof window !== 'undefined' ? window.innerWidth : 0);
  const reqClose = React.useRef(props.onRequestClose);
  reqClose.current = props.onRequestClose;
  React.useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const on = () => setW(window.innerWidth);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  // Voltar do celular no site (botão do Android/navegador): fecha a janela de cima primeiro.
  // App.js chama window.__rzModalBack() antes de voltar de aba.
  React.useEffect(() => {
    if (!props.visible || props.deskHidden || typeof window === 'undefined') return undefined;
    const entry = { close: () => reqClose.current && reqClose.current() };
    const list = (window.__rzModals = window.__rzModals || []);
    list.push(entry);
    window.__rzModalBack = () => {
      const l = window.__rzModals || [];
      const top = l[l.length - 1];
      if (!top) return false;
      top.close();
      return true;
    };
    return () => {
      const i = list.lastIndexOf(entry);
      if (i >= 0) list.splice(i, 1);
    };
  }, [props.visible, props.deskHidden]);
  // Navegou pelo menu lateral, ou apertou Esc: fecha esta janela.
  // Escondida (live na janelinha): navegar pelo menu NÃO fecha, a transmissão continua.
  React.useEffect(() => {
    if (!props.visible || props.deskHidden || typeof window === 'undefined') return undefined;
    const nav = () => reqClose.current && reqClose.current();
    // Tela estreita: o Modal do react-native-web já trata o Esc (os dois juntos voltavam dois passos).
    const key = (e) => e.key === 'Escape' && wide() && reqClose.current && reqClose.current();
    window.addEventListener('rz-desk-nav', nav);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('rz-desk-nav', nav);
      window.removeEventListener('keydown', key);
    };
  }, [props.visible, props.deskHidden]);

  if (!(w >= DESK_MIN) || !ReactDOM || typeof document === 'undefined') return React.createElement(RN.Modal, props);
  if (!props.visible) return null;
  const { children, transparent, deskFull, deskHidden } = props;
  // deskFull: o player em tela cheia (live, TV) ocupa a janela toda do navegador.
  const right = deskFull ? 0 : w >= RAIL_MIN ? RAIL_W : 0;
  const left = deskFull ? 0 : SIDE_W;
  const body = React.createElement(
    RN.View,
    { style: { display: deskHidden ? 'none' : 'flex', position: 'fixed', top: 0, bottom: 0, left, right, zIndex: deskFull ? 1100 : 1000, alignItems: 'center', backgroundColor: transparent ? 'transparent' : 'rgba(241,235,221,0.85)' } },
    React.createElement(
      RN.View,
      { style: { flex: 1, width: '100%', maxWidth: deskFull ? undefined : COLUMN, overflow: 'hidden', ...(transparent ? null : { backgroundColor: '#FBF8F1', borderLeftWidth: 1, borderRightWidth: 1, borderColor: '#EFE6CC' }) } },
      children
    )
  );
  return ReactDOM.createPortal(body, document.body);
}

// Menu simples do Realyz desenhado direto na página (sem React): título, botões, fechar no fundo ou Esc.
// opcoes: [{ texto, onPress, cancelar }]. Usado pelo Alert com várias escolhas e pelo Compartilhar.
const COR = '#F5C542';
function menuWeb(titulo, sub, opcoes) {
  if (typeof document === 'undefined') return;
  const fundo = document.createElement('div');
  fundo.setAttribute('role', 'dialog');
  fundo.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(10,12,24,.45);display:flex;align-items:center;justify-content:center;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif';
  const caixa = document.createElement('div');
  caixa.style.cssText = 'background:#fff;border-radius:16px;min-width:280px;max-width:360px;width:90%;padding:18px 16px 12px;box-shadow:0 12px 40px rgba(0,0,0,.25)';
  const h = document.createElement('div');
  h.textContent = titulo || '';
  h.style.cssText = 'font-weight:800;font-size:17px;color:#1B1B1F';
  caixa.appendChild(h);
  if (sub) {
    const p = document.createElement('div');
    p.textContent = sub;
    p.style.cssText = 'font-size:13.5px;color:#666;margin-top:4px;white-space:pre-line';
    caixa.appendChild(p);
  }
  const fechar = () => {
    document.removeEventListener('keydown', esc);
    fundo.remove();
  };
  const cancelar = opcoes.find((o) => o.cancelar);
  const esc = (e) => e.key === 'Escape' && (fechar(), cancelar && cancelar.onPress && cancelar.onPress());
  document.addEventListener('keydown', esc);
  fundo.addEventListener('click', (e) => e.target === fundo && (fechar(), cancelar && cancelar.onPress && cancelar.onPress()));
  const lista = document.createElement('div');
  lista.style.cssText = 'margin-top:12px;display:flex;flex-direction:column;gap:6px';
  opcoes.forEach((o) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = '';
    if (o.icone) {
      const i = document.createElement('span');
      i.textContent = o.icone;
      i.style.cssText = 'width:26px;display:inline-block;text-align:center;margin-right:8px';
      b.appendChild(i);
    }
    b.appendChild(document.createTextNode(o.texto || 'OK'));
    b.style.cssText = o.cancelar
      ? 'border:0;background:transparent;color:#666;font-weight:700;font-size:14px;padding:10px;border-radius:10px;cursor:pointer;margin-top:2px'
      : 'border:0;background:#F5EFE2;color:#1B1B1F;font-weight:700;font-size:14.5px;padding:11px 12px;border-radius:10px;cursor:pointer;text-align:left;display:flex;align-items:center';
    b.onmouseenter = () => !o.cancelar && (b.style.background = COR);
    b.onmouseleave = () => !o.cancelar && (b.style.background = '#F5EFE2');
    b.onclick = () => {
      fechar();
      if (o.onPress) setTimeout(o.onPress, 0);
    };
    lista.appendChild(b);
  });
  caixa.appendChild(lista);
  fundo.appendChild(caixa);
  document.body.appendChild(fundo);
}

// No site, o Alert do react-native-web não mostra nada (avisos e erros sumiam calados). Aqui: com um
// botão, o aviso do navegador; com "Cancelar" + um, confirm(); com 2 ou mais escolhas (ex.: Compartilhar
// nos Registros / no Início / outros apps), o menu do Realyz com todas elas (o confirm só mostrava uma).
const WebAlert = {
  alert(title, message, buttons) {
    if (typeof window === 'undefined') return;
    const texto = [title, message].filter(Boolean).join('\n\n');
    const bs = Array.isArray(buttons) ? buttons : [];
    const cancelar = bs.find((b) => b && b.style === 'cancel');
    const acoes = bs.filter((b) => b && b !== cancelar);
    if (acoes.length >= 2) {
      return menuWeb(title, message, [...acoes.map((b) => ({ texto: b.text, onPress: b.onPress })), { texto: (cancelar && cancelar.text) || 'Cancelar', onPress: cancelar && cancelar.onPress, cancelar: true }]);
    }
    if (acoes.length >= 1 && cancelar) {
      const ok = window.confirm(texto);
      const escolhido = ok ? acoes[0] : cancelar;
      if (escolhido && escolhido.onPress) setTimeout(escolhido.onPress, 0);
      return;
    }
    window.alert(texto);
    const unico = acoes[0] || cancelar;
    if (unico && unico.onPress) setTimeout(unico.onPress, 0);
  },
};

// Compartilhar no computador: o do navegador abria a janela do Windows (OneNote, Outlook, Copilot...),
// sem WhatsApp. Aqui abre o menu do Realyz: WhatsApp, Facebook, Telegram, X, e-mail e copiar o link.
// No celular pelo navegador continua o compartilhar do próprio aparelho (lá aparecem os apps dele).
const celularNoSite = () =>
  typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '') || !wide());
const WebShare = {
  ...RN.Share,
  share(conteudo = {}, opcoes = {}) {
    if (typeof window === 'undefined' || celularNoSite()) return RN.Share.share(conteudo, opcoes);
    const msg = String(conteudo.message || '');
    const link = conteudo.url || (msg.match(/https?:\/\/\S+/) || [])[0] || '';
    const texto = msg.includes(link) || !link ? msg : `${msg}\n${link}`;
    const titulo = conteudo.title || (opcoes && opcoes.dialogTitle) || 'Compartilhar';
    const e = encodeURIComponent;
    return new Promise((ok) => {
      const abrir = (u) => () => (window.open(u, '_blank', 'noopener'), ok({ action: 'sharedAction' }));
      const itens = [
        { icone: '🟢', texto: 'WhatsApp', onPress: abrir(`https://wa.me/?text=${e(texto)}`) },
        link ? { icone: '🔵', texto: 'Facebook', onPress: abrir(`https://www.facebook.com/sharer/sharer.php?u=${e(link)}`) } : null,
        { icone: '✈️', texto: 'Telegram', onPress: abrir(`https://t.me/share/url?url=${e(link || texto)}${link ? `&text=${e(texto.replace(link, '').trim())}` : ''}`) },
        { icone: '✖️', texto: 'X (Twitter)', onPress: abrir(`https://twitter.com/intent/tweet?text=${e(texto)}`) },
        { icone: '✉️', texto: 'E-mail', onPress: () => ((window.location.href = `mailto:?subject=${e(titulo === 'Compartilhar' ? 'Realyz' : titulo)}&body=${e(texto)}`), ok({ action: 'sharedAction' })) },
        {
          icone: '🔗',
          texto: link ? 'Copiar o link' : 'Copiar o texto',
          onPress: () => {
            const feito = () => (window.alert(link ? 'Link copiado.' : 'Texto copiado.'), ok({ action: 'sharedAction' }));
            try {
              navigator.clipboard.writeText(link || texto).then(feito, () => (window.prompt('Copie:', link || texto), ok({ action: 'sharedAction' })));
            } catch (x) {
              window.prompt('Copie:', link || texto);
              ok({ action: 'sharedAction' });
            }
          },
        },
        { texto: 'Cancelar', cancelar: true, onPress: () => ok({ action: 'dismissedAction' }) },
      ].filter(Boolean);
      menuWeb(titulo, null, itens);
    });
  },
};

module.exports = { ...RN, Modal: DeskModal, Alert: WebAlert, Share: WebShare };
// web-shims/modal.js usa este (sem ele, o site inteiro ficava em branco ao abrir).
module.exports.DeskModal = DeskModal;
