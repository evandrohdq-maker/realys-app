// Relatório do serviço (prestador → cliente) e QR Code de finalização.
//
// Vale para os serviços feitos na casa do cliente (eletricista, encanador, diarista, técnico...).
// Corridas e entregas ficam de fora: lá o cliente só avalia.
//
// 1. O prestador termina e manda o relatório: o que fez, materiais, observações, garantia e fotos.
// 2. O cliente lê e aprova, ou pede ajuste (volta para o prestador corrigir e reenviar).
// 3. Aprovou: sai um QR Code de uso único, só para esse prestador e esse chamado, que vale 24 h.
//    - Em casa: o cliente mostra o QR e o prestador lê com a câmera.
//    - Longe (deixou alguém recebendo o prestador): o cliente manda o QR pela conversa e o prestador
//      conclui tocando em "Concluir serviço" na mensagem, na conta dele, com o rosto.
// 4. Cliente sem responder ao relatório por 72 h: o serviço se conclui sozinho.
import { randomBytes } from 'node:crypto';
import { fail, newId, now } from './http.js';
import { mediaIdOf } from './routes/media.js';

export const RELATORIO = {
  tokenMs: 24 * 3600 * 1000, // validade do QR Code
  autoMs: 72 * 3600 * 1000, // sem resposta do cliente: conclui sozinho
  maxFotos: 10,
};

// Texto da mensagem com o QR para o prestador. O app troca o endereço realys://… pelo botão.
export const linkConcluir = (callId, token) => `realys://servico/${callId}/concluir/${token}`;

export function makeRelatorio(db, { hub } = {}) {
  const ler = (callId) => db.prepare('SELECT * FROM service_relatorios WHERE call_id = ?').get(callId);
  const fotosDe = (r) => {
    try {
      return JSON.parse(r.fotos || '[]');
    } catch (e) {
      return [];
    }
  };
  const valido = (r, t = now()) => !!(r && r.status === 'aprovado' && r.token && r.token_ate > t);

  const view = (r, quem) => {
    if (!r) return null;
    const v = {
      callId: r.call_id,
      status: r.status,
      feito: r.feito,
      materiais: r.materiais || '',
      observacoes: r.observacoes || '',
      garantia: r.garantia || '',
      fotos: fotosDe(r),
      ajuste: r.status === 'ajuste' ? r.ajuste || '' : null,
      distancia: !!r.distancia,
      auto: !!r.auto,
      envios: r.envios,
      enviadoEm: r.enviado_em,
      aprovadoEm: r.aprovado_em || null,
      concluidoEm: r.concluido_em || null,
      concluiSozinhoEm: r.status === 'enviado' ? r.enviado_em + RELATORIO.autoMs : null,
    };
    // O QR só aparece para o cliente; para o prestador, só quando o cliente mandou a distância.
    if (valido(r) && (quem === 'cliente' || r.distancia)) Object.assign(v, { token: r.token, tokenAte: r.token_ate, link: linkConcluir(r.call_id, r.token) });
    if (r.status === 'aprovado' && !valido(r)) v.qrVencido = true;
    return v;
  };

  return {
    // Resumo que vai junto em cada chamado (lista de chamados do prestador e visitas do cliente).
    resumo(c) {
      const r = ler(c.id);
      return r ? { status: r.status, distancia: !!r.distancia, qrVencido: r.status === 'aprovado' && !valido(r) } : null;
    },

    ver(callId, quem) {
      return view(ler(callId), quem);
    },

    // Fotos: só arquivos que o próprio prestador enviou ao servidor (PUT /media).
    fotosValidas(fotos, ownerId) {
      if (fotos == null) return [];
      if (!Array.isArray(fotos)) fail(400, 'Fotos inválidas.');
      if (fotos.length > RELATORIO.maxFotos) fail(400, `Até ${RELATORIO.maxFotos} fotos no relatório.`);
      return fotos.map((u) => {
        const id = mediaIdOf(u);
        const m = id && db.prepare('SELECT owner_id, mime FROM media WHERE id = ?').get(id);
        if (!m || m.owner_id !== ownerId || !/^image\//.test(m.mime)) fail(400, 'Envie as fotos do relatório pelo app antes de mandar.');
        return `/media/${id}`;
      });
    },

    enviar(c, dados) {
      const r = ler(c.id);
      const t = now();
      if (r && ['aprovado', 'concluido'].includes(r.status)) fail(409, 'O cliente já aprovou esse relatório.');
      const fotos = JSON.stringify(dados.fotos || []);
      if (r) {
        db.prepare("UPDATE service_relatorios SET feito = ?, materiais = ?, observacoes = ?, garantia = ?, fotos = ?, status = 'enviado', ajuste = NULL, envios = envios + 1, enviado_em = ?, updated_at = ? WHERE call_id = ?").run(dados.feito, dados.materiais, dados.observacoes, dados.garantia, fotos, t, t, c.id);
      } else {
        db.prepare("INSERT INTO service_relatorios (call_id, provider_id, client_id, feito, materiais, observacoes, garantia, fotos, status, enviado_em, updated_at) VALUES (?,?,?,?,?,?,?,?,'enviado',?,?)").run(c.id, c.provider_id, c.client_id, dados.feito, dados.materiais, dados.observacoes, dados.garantia, fotos, t, t);
      }
      return view(ler(c.id), 'prestador');
    },

    ajuste(c, motivo) {
      const r = ler(c.id);
      if (!r) fail(404, 'Esse serviço ainda não tem relatório.');
      if (r.status !== 'enviado') fail(409, r.status === 'ajuste' ? 'Você já pediu ajuste. Aguarde o prestador reenviar.' : 'Esse relatório já foi aprovado.');
      db.prepare("UPDATE service_relatorios SET status = 'ajuste', ajuste = ?, updated_at = ? WHERE call_id = ?").run(motivo, now(), c.id);
      return view(ler(c.id), 'cliente');
    },

    // Aprovar (ou gerar outro QR, se o anterior venceu).
    aprovar(c) {
      const r = ler(c.id);
      if (!r) fail(404, 'Esse serviço ainda não tem relatório.');
      if (r.status === 'concluido') fail(409, 'Esse serviço já foi concluído.');
      if (r.status === 'ajuste') fail(409, 'Você pediu ajuste. Aguarde o prestador reenviar o relatório.');
      if (valido(r)) return view(r, 'cliente');
      const t = now();
      db.prepare("UPDATE service_relatorios SET status = 'aprovado', token = ?, token_ate = ?, aprovado_em = COALESCE(aprovado_em, ?), updated_at = ? WHERE call_id = ?").run(randomBytes(18).toString('base64url'), t + RELATORIO.tokenMs, t, t, c.id);
      return view(ler(c.id), 'cliente');
    },

    // Cliente longe: o QR vai para o prestador (gera outro se o anterior venceu).
    enviarAoPrestador(c) {
      let r = ler(c.id);
      if (!r || !['aprovado'].includes(r.status)) fail(409, 'Aprove o relatório antes de mandar o QR Code.');
      if (!valido(r)) this.aprovar(c);
      db.prepare('UPDATE service_relatorios SET distancia = 1, updated_at = ? WHERE call_id = ?').run(now(), c.id);
      r = ler(c.id);
      return view(r, 'cliente');
    },

    // Mensagem do cliente para o prestador com o botão de concluir (grava na conversa dos dois).
    mensagem(c, token) {
      const id = newId('m');
      const at = now();
      const text = `✅ Aprovei o relatório do serviço. Toque em Concluir serviço para finalizar.\n${linkConcluir(c.id, token)}`;
      const entregue = hub && hub.online && hub.online(c.provider_id) ? at : null;
      db.prepare('INSERT INTO messages (id, from_id, to_id, text, created_at, delivered_at) VALUES (?,?,?,?,?,?)').run(id, c.client_id, c.provider_id, text, at, entregue);
      return { id, from: c.client_id, to: c.provider_id, text, at, deliveredAt: entregue, readAt: null };
    },

    conferirToken(callId, token) {
      const r = ler(callId);
      if (!r) fail(409, 'Envie o relatório do serviço para o cliente aprovar.', 'relatorio_obrigatorio');
      if (r.status === 'enviado') fail(409, 'O cliente ainda não aprovou o relatório.');
      if (r.status === 'ajuste') fail(409, 'O cliente pediu ajuste no relatório. Corrija e reenvie.');
      if (!token || token !== r.token) fail(400, 'QR Code inválido para esse serviço.', 'qr_invalido');
      if (!valido(r)) fail(410, 'Esse QR Code venceu. Peça ao cliente para gerar outro.', 'qr_vencido');
    },

    // Chamados desta pessoa com relatório parado há mais de 72 h (cliente não respondeu).
    vencidos(userId, t = now()) {
      return db
        .prepare("SELECT r.call_id FROM service_relatorios r JOIN service_calls c ON c.id = r.call_id WHERE (r.client_id = ? OR r.provider_id = ?) AND r.status = 'enviado' AND r.enviado_em < ? AND c.status NOT IN ('Concluído', 'Cancelado', 'Recusado')")
        .all(userId, userId, t - RELATORIO.autoMs)
        .map((x) => x.call_id);
    },
  };
}
