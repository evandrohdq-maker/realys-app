// Cotações (moedas, petróleo, metais, bolsas agrícolas e insumos): regras em src/cotacoes.js.
import { fail, str } from '../http.js';
import { makeCotacoes } from '../cotacoes.js';

export default function cotacoesRoutes(r, { db, cfg }) {
  const c = makeCotacoes({ db, cfg });
  r.get('/cotacoes', () => c.atuais(), { auth: false });
  // Insumos informados pela equipe (adubo, diesel, defensivos...), com fonte e data.
  r.get('/admin/cotacoes/insumos', () => c.insumos(), { auth: 'admin' });
  r.put('/admin/cotacoes/insumos', ({ body }) => {
    const valor = Number(body.valor);
    if (!(valor > 0)) fail(400, 'Informe o valor em reais.');
    const id = c.salvarInsumo({
      id: body.id ? String(body.id) : null,
      label: str(body.label, 'o nome do insumo (ex.: Ureia)', { max: 60 }),
      unidade: str(body.unidade, 'a unidade (ex.: tonelada, litro, saco 50 kg)', { max: 30 }),
      valor,
      fonte: str(body.fonte, 'a fonte (ex.: cooperativa, revenda, ANP)', { max: 80 }),
      grupo: ['adubo', 'combustivel', 'defensivo', 'semente', 'racao', 'outros'].includes(body.grupo) ? body.grupo : 'outros',
    });
    return { id };
  }, { auth: 'admin' });
  r.delete('/admin/cotacoes/insumos/:id', ({ params }) => {
    if (!db.prepare('DELETE FROM cotacoes_manuais WHERE id = ?').run(params.id).changes) fail(404, 'Insumo não encontrado.');
    return { ok: true };
  }, { auth: 'admin' });
}
