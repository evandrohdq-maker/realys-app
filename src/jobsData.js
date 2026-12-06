// RH do Realyz: vagas de emprego e candidatos (exemplos fictícios).
// Empresas com CNPJ anunciam vagas; clientes com identidade verificada se candidatam com um toque.
import { soExemplo } from './exemplos';
const face = (seed) => `https://picsum.photos/seed/${seed}/200/200`;

export const JOB_AREAS = [
  { key: 'todas', label: 'Todas', icon: 'briefcase-outline' },
  { key: 'Comércio', label: 'Comércio', icon: 'storefront-outline' },
  { key: 'Alimentação', label: 'Alimentação', icon: 'restaurant-outline' },
  { key: 'Serviços', label: 'Serviços', icon: 'construct-outline' },
  { key: 'Logística', label: 'Logística', icon: 'cube-outline' },
  { key: 'Tecnologia', label: 'Tecnologia', icon: 'laptop-outline' },
];

export const JOB_TYPES = ['CLT', 'Temporário', 'Meio período', 'Freelance', 'Estágio'];

// Vagas de outras empresas (o cliente vê e se candidata).
export const jobs = soExemplo([
  {
    id: 'j1',
    skills: ['Cozinha', 'Forno a lenha', 'Organização'], noExp: false,
    companyId: 'e2',
    company: 'Pizzaria da Praça',
    logo: '🍕',
    title: 'Pizzaiolo',
    area: 'Alimentação',
    type: 'CLT',
    salary: 2400,
    benefits: 'Vale-transporte e refeição no local',
    shift: 'Noite (18h às 00h)',
    city: 'Bela Vista, São Paulo - SP',
    distanceKm: 1.2,
    desc: 'Preparar massas e pizzas no forno a lenha, cuidar da organização da bancada e do estoque de ingredientes.',
    reqs: ['1 ano de experiência', 'Disponível aos fins de semana'],
    sponsored: true,
    posted: 'Hoje',
  },
  {
    id: 'j2',
    skills: ['Atendimento', 'Vendas', 'Vitrine'], noExp: true,
    companyId: 'e3',
    company: 'Moda Brasil',
    logo: '👕',
    title: 'Vendedor(a) de loja',
    area: 'Comércio',
    type: 'CLT',
    salary: 1900,
    benefits: 'Comissão sobre vendas e vale-transporte',
    shift: 'Comercial (escala 6x1)',
    city: 'Consolação, São Paulo - SP',
    distanceKm: 2.4,
    desc: 'Atender clientes na loja e pelo chat do Realyz, organizar a vitrine e as transmissões de venda.',
    reqs: ['Ensino médio completo', 'Gostar de atender pessoas'],
    sponsored: false,
    posted: 'Ontem',
  },
  {
    id: 'j3',
    skills: ['Eletrônica', 'Celulares', 'Atendimento'], noExp: false,
    companyId: 'e4',
    company: 'Tech Center',
    logo: '🎧',
    title: 'Técnico(a) de celulares',
    area: 'Tecnologia',
    type: 'CLT',
    salary: 2800,
    benefits: 'Plano de saúde e vale-refeição',
    shift: 'Comercial',
    city: 'Paraíso, São Paulo - SP',
    distanceKm: 3.1,
    desc: 'Diagnóstico e conserto de celulares, troca de telas e baterias, atendimento no balcão.',
    reqs: ['Curso técnico em eletrônica', 'Experiência com assistência'],
    sponsored: false,
    posted: 'Há 2 dias',
  },
  {
    id: 'j4',
    skills: ['Atendimento', 'Caixa', 'Delivery'], noExp: true,
    companyId: 'e5',
    company: 'Burguer do Zé',
    logo: '🍔',
    title: 'Atendente (meio período)',
    area: 'Alimentação',
    type: 'Meio período',
    salary: 1100,
    benefits: 'Lanche no turno',
    shift: 'Tarde (14h às 18h)',
    city: 'Liberdade, São Paulo - SP',
    distanceKm: 1.8,
    desc: 'Atendimento no caixa e no balcão, montagem de pedidos para delivery.',
    reqs: ['Primeiro emprego aceito'],
    sponsored: false,
    posted: 'Hoje',
  },
  {
    id: 'j5',
    skills: ['Direção', 'Logística', 'CNH D'], noExp: false,
    companyId: 's1',
    company: 'Distribuidora Real Alimentos',
    logo: '🚚',
    title: 'Motorista de entregas (CNH D)',
    area: 'Logística',
    type: 'CLT',
    salary: 3200,
    benefits: 'Diárias de viagem e plano de saúde',
    shift: 'Diurno',
    city: 'Campinas - SP',
    distanceKm: 92,
    desc: 'Entregas para mercados e restaurantes da região, com rota acompanhada pelo GPS do Realyz.',
    reqs: ['CNH categoria D', 'Curso de direção defensiva'],
    sponsored: true,
    posted: 'Há 3 dias',
  },
  {
    id: 'j6',
    skills: ['Moto', 'Entregas', 'CNH A'], noExp: true,
    companyId: 'e2',
    company: 'Pizzaria da Praça',
    logo: '🍕',
    title: 'Entregador(a) de moto',
    area: 'Serviços',
    type: 'Freelance',
    salary: 120,
    salaryUnit: 'por noite',
    benefits: 'Taxa por entrega + gorjetas',
    shift: 'Sexta a domingo à noite',
    city: 'Bela Vista, São Paulo - SP',
    distanceKm: 1.2,
    desc: 'Entregas num raio de 5 km. As corridas aparecem no app e o cliente acompanha pelo GPS.',
    reqs: ['Moto própria', 'CNH A'],
    sponsored: false,
    posted: 'Hoje',
  },
]);

// Vagas da MINHA empresa (Mercadinho Bom Preço), com os candidatos que já chegaram.
// status do candidato: novo → entrevista → contratado (ou recusado)
export const myJobs = soExemplo([
  {
    id: 'mj1',
    skills: ['Organização', 'Estoque', 'Supermercado'], noExp: true,
    title: 'Repositor(a) de mercadorias',
    area: 'Comércio',
    type: 'CLT',
    salary: 1850,
    benefits: 'Vale-transporte e cesta básica',
    shift: 'Manhã (7h às 15h)',
    desc: 'Repor prateleiras, conferir validade e ajudar no recebimento das compras dos fornecedores.',
    reqs: ['Ensino fundamental completo'],
    status: 'aberta',
    posted: 'Há 2 dias',
    candidates: [
      { id: 'c1', skills: ['Estoque', 'Organização', 'Supermercado'], edu: 'Ensino médio completo', avail: 'Manhã e tarde', match: 94, name: 'Ana Paula Ribeiro', photo: face('realys-cand1'), city: 'Bela Vista · 1,1 km', exp: '2 anos como repositora em supermercado', status: 'novo' },
      { id: 'c2', skills: ['Logística', 'Organização'], edu: 'Curso técnico em logística', avail: 'Integral', match: 78, name: 'Lucas Ferreira', photo: face('realys-cand2'), city: 'Liberdade · 2,0 km', exp: 'Primeiro emprego, curso de logística', status: 'entrevista' },
      { id: 'c3', skills: ['Estoque', 'Empilhadeira', 'Atacado'], edu: 'Ensino fundamental', avail: 'Manhã', match: 88, name: 'Rogério Santos', photo: face('realys-cand3'), city: 'Cambuci · 3,4 km', exp: '5 anos em atacado, empilhadeira', status: 'novo' },
    ],
  },
  {
    id: 'mj2',
    skills: ['Caixa', 'Atendimento', 'Pix'], noExp: false,
    title: 'Operador(a) de caixa',
    area: 'Comércio',
    type: 'Temporário',
    salary: 1700,
    benefits: 'Vale-transporte',
    shift: 'Tarde (14h às 22h) · dezembro e janeiro',
    desc: 'Reforço para o fim de ano: caixa, pagamento por Pix e saldo Realyz, embalagem.',
    reqs: ['Ensino médio completo'],
    status: 'aberta',
    posted: 'Hoje',
    candidates: [{ id: 'c4', skills: ['Caixa', 'Atendimento', 'Pix'], edu: 'Ensino médio completo', avail: 'Tarde e noite', match: 91, name: 'Juliana Costa', photo: face('realys-cand4'), city: 'Bela Vista · 0,8 km', exp: '1 ano como operadora de caixa', status: 'novo' }],
  },
]);

export const CANDIDATE_STATUS = {
  convidado: { label: 'Convidado pela empresa', color: '#7B6CF6' },
  novo: { label: 'Novo', color: '#2F74D0' },
  entrevista: { label: 'Entrevista marcada', color: '#946C00' },
  contratado: { label: 'Contratado', color: '#1E9E63' },
  recusado: { label: 'Não selecionado', color: '#5B564B' },
};

export const salaryText = (j) => {
  const v = 'R$ ' + Number(j.salary).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${v} ${j.salaryUnit || 'por mês'}`;
};

// ---------- Currículo, compatibilidade e banco de talentos ----------

export const BENEFITS = ['Vale-transporte', 'Vale-refeição', 'Plano de saúde', 'Cesta básica', 'Comissão', 'Refeição no local', 'Gorjetas', 'Home office'];
export const AVAILABILITY = ['Manhã', 'Tarde', 'Noite', 'Fins de semana', 'Integral'];
export const SKILL_SUGGESTIONS = ['Atendimento', 'Vendas', 'Caixa', 'Estoque', 'Organização', 'Cozinha', 'Delivery', 'Moto', 'Direção', 'Logística', 'Celulares', 'Informática', 'Limpeza', 'Pix', 'Redes sociais'];

// Currículo do usuário (montado a partir do perfil verificado; ele completa o resto).
export const defaultResume = {
  headline: '',
  exp: '',
  edu: 'Ensino médio completo',
  skills: ['Atendimento', 'Organização'],
  avail: ['Manhã', 'Tarde'],
  wish: '',
  open: true, // aberto a propostas: empresas podem encontrar e convidar
};

// Etapas da candidatura (o usuário vê em que passo está).
export const APP_STEPS = [
  { key: 'enviada', label: 'Enviada' },
  { key: 'vista', label: 'Vista pela empresa' },
  { key: 'entrevista', label: 'Entrevista' },
  { key: 'resultado', label: 'Resultado' },
];

const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// Compatibilidade (0 a 100) entre o currículo e a vaga: habilidades, distância e experiência.
export function matchScore(resume, job) {
  if (!resume) return 0;
  const mine = (resume.skills || []).map(norm);
  const want = (job.skills || []).map(norm);
  const hits = want.filter((w) => mine.some((m) => m.includes(w) || w.includes(m))).length;
  let score = want.length ? 45 + Math.round((hits / want.length) * 40) : 60;
  const d = job.distanceKm || 0;
  score += d <= 2 ? 10 : d <= 5 ? 6 : d <= 15 ? 2 : -8;
  if (job.noExp) score += 5;
  else if (resume.exp && resume.exp.trim().length > 10) score += 5;
  return Math.max(30, Math.min(99, score));
}

// Pessoas abertas a propostas perto da empresa (banco de talentos).
export const TALENTS = [
  { id: 't1', name: 'Marcos Vieira', photo: face('realys-tal1'), city: 'Bela Vista · 0,9 km', headline: 'Repositor e conferente', exp: '3 anos em supermercado', edu: 'Ensino médio completo', skills: ['Estoque', 'Organização', 'Conferência'], avail: 'Manhã', match: 92 },
  { id: 't2', name: 'Patrícia Gomes', photo: face('realys-tal2'), city: 'Liberdade · 1,7 km', headline: 'Operadora de caixa', exp: '2 anos em caixa de mercado', edu: 'Ensino médio completo', skills: ['Caixa', 'Pix', 'Atendimento'], avail: 'Tarde e noite', match: 95 },
  { id: 't3', name: 'Diego Almeida', photo: face('realys-tal3'), city: 'Cambuci · 2,8 km', headline: 'Primeiro emprego', exp: 'Curso de jovem aprendiz', edu: 'Cursando ensino médio (noite)', skills: ['Organização', 'Informática'], avail: 'Manhã', match: 74 },
  { id: 't4', name: 'Sandra Moraes', photo: face('realys-tal4'), city: 'Aclimação · 3,5 km', headline: 'Atendente e auxiliar de cozinha', exp: '4 anos em lanchonete', edu: 'Ensino fundamental', skills: ['Atendimento', 'Cozinha', 'Caixa'], avail: 'Integral', match: 83 },
];
