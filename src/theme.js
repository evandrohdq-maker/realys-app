// Tema "Luz" do Realyz: fundo branco pérola com luzes coloridas (src/components/Aurora.js), painéis de
// vidro, ouro metálico e o violeta da Lotus. Sem fundo preto e sem bege.
// O acabamento (brilho de metal, sombra colorida) é posto em todos os estilos por src/luz.js.
export const colors = {
  primary: '#EDBE45', // ouro vivo (o brilho de metal vem de src/luz.js). Letra em cima dele: preta.
  primaryDark: '#8F6200', // letras douradas sobre fundo claro (dá para ler bem)
  primaryLight: '#FFF6DA',
  onPrimary: '#1A1200', // quase preto sobre o ouro
  accent: '#4B2FC4', // violeta da Lotus: preços e destaques secundários
  dark: '#17122B',
  navy: '#1C1450', // noite violeta dos painéis de trabalho (empresa, prestador)
  navySoft: '#2E2275',
  onNavy: '#FFDD7A',
  onNavyMuted: '#C6BEE8',
  text: '#17122B', // tinta: quase preto, puxando para o violeta
  muted: '#5F5A75',
  menu: '#3D3757',
  border: '#EAE5F7',
  borderStrong: '#D9D0F0',
  bg: '#FAF8FF', // branco pérola (antes bege)
  card: '#FFFFFF',
  cardAlt: '#F3EFFC',
  danger: '#E5484D',
  success: '#12945A',
  sponsored: '#5F5A75',
  violet: '#7B5CF6',
  gold: '#F2C64F',
};

// Sombra leve e violeta: os cartões flutuam sobre a luz do fundo.
export const soft = {
  elevation: 2,
  shadowColor: '#5B3FD6',
  shadowOpacity: 0.09,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 6 },
};

// Espaçamentos e cantos padronizados (mais respiro entre os blocos).
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 };
export const radius = { sm: 10, md: 14, lg: 20, pill: 999 };

export const brl = (v) =>
  'R$ ' + Number(v).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');

export const ROLE_LABELS = {
  cliente: 'Usuário',
  empresa: 'Empresa',
  prestador: 'Prestador',
  fornecedor: 'Fornecedor',
  orgao: 'Órgão público',
  admin: 'Administrador',
};
