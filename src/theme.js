// Tema claro do Realyz: fundo marfim luminoso, dourado brilhante combinando com preto.
// Os fundos continuam claros; o preto fica nas letras e nos ícones, e o dourado nos destaques.
export const colors = {
  primary: '#D9BC72', // ouro champanhe (botões, ícones e destaques): metálico e suave. Letra em cima dele: preta.
  primaryDark: '#A8843A', // ouro champanhe mais fundo: letras douradas sobre fundo claro
  primaryLight: '#F7EEDA',
  onPrimary: '#14120E', // preto sobre o dourado brilhante (contraste alto, visual premium)
  accent: '#1B2D52', // azul-escuro (antes azul-céu): menos cores misturadas
  dark: '#14120E', // preto
  navy: '#0F1E3D', // azul-escuro dos painéis de trabalho (empresa, prestador)
  navySoft: '#1B2D52',
  onNavy: '#E3C77E', // ouro champanhe sobre o azul-escuro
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
  gold: '#E3C26F', // dourado brilhante (item selecionado dos menus, anéis dos stories, destaques)
};

// Sombra leve e quente no lugar de bordas: deixa os cartões "flutuando" no fundo marfim.
export const soft = {
  elevation: 2,
  shadowColor: '#A8843A',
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
  orgao: 'Órgão público',
  admin: 'Administrador',
};
