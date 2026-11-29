// Só no site: desenha por cima da página inteira, direto no <body>.
// No react-native-web toda View cria uma "camada" própria (z-index 0): o player em tela cheia, preso
// dentro da coluna do meio, ficava por baixo da coluna da direita (Notícias, Carteira, Lotus).
let ReactDOM = null;
try {
  ReactDOM = require('react-dom');
} catch (e) {}

export default function Portal({ children }) {
  if (!ReactDOM || typeof document === 'undefined') return children;
  return ReactDOM.createPortal(children, document.body);
}
