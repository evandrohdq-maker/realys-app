// Livros da Livraria guardados no próprio app: a tela abre na hora, sem esperar o servidor.
// Depois o servidor confirma preço e o que há de novo. A lista de origem é server/src/cursos.js (o teste confere).
export const LIVROS = [
  { id: 'lv_dom_casmurro', titulo: 'Dom Casmurro', autor: 'Machado de Assis', ano: '1899', cor: '#6B4E9B', preco: 4.9 },
  { id: 'lv_bras_cubas', titulo: 'Memórias Póstumas de Brás Cubas', autor: 'Machado de Assis', ano: '1881', cor: '#2F6E8E', preco: 4.9 },
  { id: 'lv_esau_jaco', titulo: 'Esaú e Jacó', autor: 'Machado de Assis', ano: '1904', cor: '#8E5A2F', preco: 4.9 },
  { id: 'lv_memorial_aires', titulo: 'Memorial de Aires', autor: 'Machado de Assis', ano: '1908', cor: '#4E7D5B', preco: 4.9 },
  { id: 'lv_helena', titulo: 'Helena', autor: 'Machado de Assis', ano: '1876', cor: '#9B4E6B', preco: 4.9 },
  { id: 'lv_papeis_avulsos', titulo: 'Papéis Avulsos', autor: 'Machado de Assis', ano: '1882', cor: '#5B5B8E', preco: 4.9 },
  { id: 'lv_poesias_machado', titulo: 'Poesias Completas', autor: 'Machado de Assis', ano: '1901', cor: '#7D6B2F', preco: 4.9 },
  { id: 'lv_cortico', titulo: 'O Cortiço', autor: 'Aluísio Azevedo', ano: '1890', cor: '#A0522D', preco: 4.9 },
  { id: 'lv_policarpo', titulo: 'Triste Fim de Policarpo Quaresma', autor: 'Lima Barreto', ano: '1915', cor: '#2F7D7D', preco: 4.9 },
  { id: 'lv_iracema', titulo: 'Iracema', autor: 'José de Alencar', ano: '1865', cor: '#3E8E4E', preco: 4.9 },
].map((l) => ({ ...l, tipo: 'ebook', categoria: 'Clássicos brasileiros', livraria: true, disponivel: true }));
