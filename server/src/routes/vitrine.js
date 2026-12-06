// Vitrine de demonstração: as lojas, restaurantes, prestadores, páginas e rádios de exemplo do app
// (marcados como "Imagem ilustrativa") servem para apresentar o Realyz a clientes. Conforme as empresas
// de verdade entram, cada uma toma o lugar de um exemplo da mesma área (um por um), até não sobrar
// nenhum. Quem decide é este servidor: o app pergunta quantas de verdade existem e esconde o resto.
// Desde dez/2026 começa DESLIGADA (app limpo, sem exemplos). DEMO_VITRINE=true no .env ou o
// administrador em /admin/vitrine liga de novo para uma apresentação.

const AREAS = {
  // Loja e Comida: empresas com produto ativo (Comida = produto com classe do cardápio).
  loja: `SELECT COUNT(DISTINCT c.id) AS n FROM products p JOIN companies c ON c.id = p.company_id JOIN users u ON u.id = c.owner_id
         WHERE p.active = 1 AND (p.classe IS NULL OR p.classe = '') AND u.teste = 0 AND u.status = 'ativo'`,
  comida: `SELECT COUNT(DISTINCT c.id) AS n FROM products p JOIN companies c ON c.id = p.company_id JOIN users u ON u.id = c.owner_id
           WHERE p.active = 1 AND p.classe IS NOT NULL AND p.classe <> '' AND u.teste = 0 AND u.status = 'ativo'`,
  servicos: `SELECT COUNT(*) AS n FROM providers p JOIN users u ON u.id = p.user_id WHERE u.teste = 0 AND u.status = 'ativo'`,
  paginas: `SELECT COUNT(*) AS n FROM paginas p JOIN users u ON u.id = p.owner_id WHERE u.teste = 0 AND u.status = 'ativo'`,
  radios: `SELECT COUNT(*) AS n FROM estacoes e JOIN users u ON u.id = e.owner_id WHERE u.teste = 0 AND u.status = 'ativo'`,
  artistas: `SELECT COUNT(*) AS n FROM artista_paginas a JOIN users u ON u.id = a.user_id WHERE u.teste = 0 AND u.status = 'ativo'`,
};

export default function vitrineRoutes(r, { db, cfg }) {
  // Escolha do administrador ('on' | 'off'); sem escolha, vale DEMO_VITRINE (padrão: desligada).
  const escolhaDoAdmin = () => {
    try {
      const p = db.prepare("SELECT valor FROM parametros WHERE chave = 'demo_vitrine'").get();
      return p ? p.valor : null;
    } catch {
      return null;
    }
  };
  const contar = () => {
    const reais = {};
    for (const [area, sql] of Object.entries(AREAS)) {
      try {
        reais[area] = db.prepare(sql).get().n || 0;
      } catch {
        reais[area] = 0;
      }
    }
    return reais;
  };
  const ligada = () => {
    const e = escolhaDoAdmin();
    return e ? e === 'on' : cfg.demoVitrine === true;
  };
  const estado = () => ({ ligada: ligada(), regra: 'um_por_um', reais: contar() });

  r.get('/vitrine/demonstracao', () => estado(), { auth: false });

  r.post('/admin/vitrine', ({ body }) => {
    const on = !!(body && body.ligada);
    db.prepare("INSERT INTO parametros (chave, valor, updated_at) VALUES ('demo_vitrine', ?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor, updated_at = excluded.updated_at").run(on ? 'on' : 'off', Date.now());
    return estado();
  }, { auth: 'admin' });
}
