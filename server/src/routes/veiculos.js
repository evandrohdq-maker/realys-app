// Meu veículo: o motorista ou motoboy envia o documento do veículo (CRLV), as fotos guiadas e os dados.
// A equipe confere e aprova. Aprovado, o app libera o modo de trabalho (ficar disponível para corridas e
// entregas) sozinho, sem instalar nada: o aviso chega pelo canal de eventos ('veiculo').
import { fail, now } from '../http.js';

export const FOTOS_VEICULO = {
  carro: ['frente', 'traseira', 'lado_esquerdo', 'lado_direito', 'interior', 'placa'],
  moto: ['frente', 'traseira', 'lado_esquerdo', 'lado_direito', 'placa'],
};
export const TIPO_DO_SERVICO = { motorista: 'carro', carro: 'carro', van: 'carro', motoboy: 'moto', moto: 'moto' };
const PLACA = /^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/; // antiga (ABC1234) e Mercosul (ABC1D23)

export function veiculoAprovado(db, userId) {
  const v = db.prepare('SELECT status FROM veiculos WHERE user_id = ?').get(userId);
  return !!v && v.status === 'aprovado';
}

const ler = (v) => (v ? {
  tipo: v.tipo, modelo: v.modelo, cor: v.cor, ano: v.ano, placa: v.placa, crlv: v.crlv, fotos: JSON.parse(v.fotos || '{}'),
  status: v.status, motivo: v.motivo, enviadoEm: v.enviado_em, decididoEm: v.decidido_em,
  pedidas: FOTOS_VEICULO[v.tipo] || [],
} : null);

export default function veiculosRoutes(r, { db, hub }) {
  const minhaImagem = (userId, id, label) => {
    if (!id) return null;
    const m = db.prepare('SELECT owner_id, mime FROM media WHERE id = ?').get(String(id));
    if (!m || m.owner_id !== userId) fail(400, `Foto ${label} não encontrada. Tire de novo.`);
    if (!m.mime.startsWith('image/')) fail(415, `A foto ${label} precisa ser imagem.`);
    return String(id);
  };

  r.get('/veiculo/meu', ({ user }) => {
    const p = db.prepare('SELECT service FROM providers WHERE user_id = ?').get(user.id);
    // tipoPedido: carro ou moto pela profissão (null = não é motorista nem motoboy)
    return { veiculo: ler(db.prepare('SELECT * FROM veiculos WHERE user_id = ?').get(user.id)), tipoPedido: (p && TIPO_DO_SERVICO[p.service]) || null };
  });

  // Salva o que já tem (rascunho). Dá para salvar foto por foto, como num app de corridas.
  r.put('/veiculo/meu', ({ body, user }) => {
    const b = body || {};
    const atual = db.prepare('SELECT * FROM veiculos WHERE user_id = ?').get(user.id);
    if (atual && atual.status === 'em_analise') fail(409, 'Seu veículo está em análise. Aguarde a resposta.');
    const tipo = b.tipo || (atual && atual.tipo);
    if (!FOTOS_VEICULO[tipo]) fail(400, 'Escolha se é carro ou moto.');
    const fotos = { ...(atual ? JSON.parse(atual.fotos || '{}') : {}) };
    for (const [k, id] of Object.entries(b.fotos || {})) {
      if (!FOTOS_VEICULO[tipo].includes(k)) continue;
      fotos[k] = id ? minhaImagem(user.id, id, `(${k.replace('_', ' ')})`) : undefined;
    }
    const placa = b.placa !== undefined ? String(b.placa || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7) : atual ? atual.placa : null;
    const ano = b.ano !== undefined ? (parseInt(b.ano, 10) || null) : atual ? atual.ano : null;
    const row = {
      tipo,
      modelo: b.modelo !== undefined ? String(b.modelo || '').trim().slice(0, 60) || null : atual ? atual.modelo : null,
      cor: b.cor !== undefined ? String(b.cor || '').trim().slice(0, 30) || null : atual ? atual.cor : null,
      ano, placa: placa || null,
      crlv: b.crlv !== undefined ? (b.crlv ? minhaImagem(user.id, b.crlv, 'do documento') : null) : atual ? atual.crlv : null,
      fotos: JSON.stringify(fotos),
    };
    // Mexeu num veículo aprovado ou recusado: volta para rascunho e precisa ser enviado de novo.
    db.prepare(`INSERT INTO veiculos (user_id, tipo, modelo, cor, ano, placa, crlv, fotos, status, motivo, updated_at) VALUES (?,?,?,?,?,?,?,?, 'rascunho', NULL, ?)
      ON CONFLICT(user_id) DO UPDATE SET tipo = excluded.tipo, modelo = excluded.modelo, cor = excluded.cor, ano = excluded.ano, placa = excluded.placa,
      crlv = excluded.crlv, fotos = excluded.fotos, status = 'rascunho', motivo = NULL, updated_at = excluded.updated_at`)
      .run(user.id, row.tipo, row.modelo, row.cor, row.ano, row.placa, row.crlv, row.fotos, now());
    return { veiculo: ler(db.prepare('SELECT * FROM veiculos WHERE user_id = ?').get(user.id)) };
  });

  // Enviar para análise: tudo precisa estar preenchido.
  r.post('/veiculo/meu/enviar', ({ user }) => {
    const v = db.prepare('SELECT * FROM veiculos WHERE user_id = ?').get(user.id);
    if (!v) fail(400, 'Preencha os dados do veículo primeiro.');
    if (v.status === 'em_analise') return { veiculo: ler(v) };
    if (!v.modelo || !v.cor) fail(400, 'Informe o modelo e a cor do veículo.');
    const ano = new Date().getFullYear();
    if (!v.ano || v.ano < 1980 || v.ano > ano + 1) fail(400, 'Informe o ano do veículo.');
    if (!PLACA.test(v.placa || '')) fail(400, 'Placa inválida. Use o formato ABC1D23 ou ABC1234.');
    if (!v.crlv) fail(400, 'Tire a foto do documento do veículo (CRLV).');
    const fotos = JSON.parse(v.fotos || '{}');
    const falta = FOTOS_VEICULO[v.tipo].filter((k) => !fotos[k]);
    if (falta.length) fail(400, `Faltam fotos: ${falta.map((k) => k.replace('_', ' ')).join(', ')}.`, 'fotos');
    db.prepare("UPDATE veiculos SET status = 'em_analise', motivo = NULL, enviado_em = ?, updated_at = ? WHERE user_id = ?").run(now(), now(), user.id);
    return { veiculo: ler(db.prepare('SELECT * FROM veiculos WHERE user_id = ?').get(user.id)) };
  });

  // Equipe: fila de veículos para conferir, e a decisão.
  const A = { auth: 'admin' };
  r.get('/admin/veiculos', ({ query }) => {
    const st = ['em_analise', 'aprovado', 'recusado', 'rascunho'].includes(query.status) ? query.status : 'em_analise';
    return {
      lista: db.prepare('SELECT v.*, u.name, u.username FROM veiculos v JOIN users u ON u.id = v.user_id WHERE v.status = ? ORDER BY COALESCE(v.enviado_em, v.updated_at)').all(st)
        .map((v) => ({ userId: v.user_id, nome: v.name, usuario: v.username, ...ler(v) })),
    };
  }, A);
  r.post('/admin/veiculos/:userId/decidir', ({ params, body, user }) => {
    const v = db.prepare('SELECT * FROM veiculos WHERE user_id = ?').get(params.userId);
    if (!v) fail(404, 'Veículo não encontrado.');
    if (v.status !== 'em_analise') fail(409, 'Esse veículo não está em análise.');
    const aprovar = !!(body && body.aprovar);
    const motivo = aprovar ? null : String((body && body.motivo) || '').trim().slice(0, 300);
    if (!aprovar && !motivo) fail(400, 'Diga o motivo da recusa (o motorista vê para corrigir).');
    db.prepare('UPDATE veiculos SET status = ?, motivo = ?, decidido_em = ?, decidido_por = ?, updated_at = ? WHERE user_id = ?')
      .run(aprovar ? 'aprovado' : 'recusado', motivo, now(), user.id, now(), params.userId);
    if (hub) hub.send(params.userId, 'veiculo', { status: aprovar ? 'aprovado' : 'recusado', motivo });
    return { ok: true };
  }, A);
}
