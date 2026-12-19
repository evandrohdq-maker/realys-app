// Órgão público com selo (aprovado pelo Realyz) é isento das taxas de venda: eventos (ingresso), vendas
// da comunidade (lanche, camisetas, rifas) e o plano da loja. Decisão do Realyz: são eles que fazem a
// máquina girar (trazem prestadores, fornecedores e a população para a plataforma).
export const orgaoIsento = (db, ownerId) => !!ownerId && !!db.prepare("SELECT 1 FROM orgaos WHERE owner_id = ? AND status = 'aprovado'").get(ownerId);
export const empresaIsenta = (db, companyId) => {
  const c = companyId && db.prepare('SELECT owner_id FROM companies WHERE id = ?').get(companyId);
  return !!c && orgaoIsento(db, c.owner_id);
};
