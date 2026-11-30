// Tema claro do Realyz: fundo marfim luminoso, dourado brilhante combinando com preto.
// Os fundos continuam claros; o preto fica nas letras e nos ícones, e o dourado nos destaques.
export const colors = {
  primary: '#946C00', // dourado (botões e letras douradas). Mais firme que o antigo #B8860B: letra branca
  // em cima e letra dourada no fundo marfim ficam fáceis de ler (contraste 4,5 ou mais).
  primaryDark: '#7A5806',
  primaryLight: '#FBF1D6',
  onPrimary: '#FFFFFF',
  accent: '#1B2D52', // azul-escuro (antes azul-céu): menos cores misturadas
  dark: '#14120E', // preto
  navy: '#0F1E3D', // azul-escuro dos painéis de trabalho (empresa, prestador)
  navySoft: '#1B2D52',
  onNavy: '#F5C331', // dourado sobre o azul-escuro
  onNavyMuted: '#AEB8CC',
  text: '#14120E', // letras em preto
  muted: '#5B564B', // letras secundárias (mais visíveis que o cinza-azulado de antes)
  menu: '#3A362E', // letras e ícones dos menus quando não estão selecionados
  border: '#F0E9DA', // linha bem suave (visual clean)
  borderStrong: '#E6DAC0',
  bg: '#FBF8F1',
  card: '#FFFFFF',
  cardAlt: '#F5EFE2',
  danger: '#D9534F',
  success: '#1E9E63',
  sponsored: '#6B655A', // selo Patrocinado discreto (antes roxo)
  violet: '#7B6CF6',
  gold: '#F5C331', // dourado brilhante (item selecionado dos menus, anéis dos stories, destaques)
};

// Sombra leve e quente no lugar de bordas: deixa os cartões "flutuando" no fundo marfim.
export const soft = {
  elevation: 2,
  shadowColor: '#7A5806',
  shadowOpacity: 0.07,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 3 },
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
  admin: 'Administrador',
};
