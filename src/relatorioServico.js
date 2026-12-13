// Relatório do serviço (servidor: server/src/relatorioServico.js).
//
// Serviço na casa do cliente (eletricista, encanador, diarista, técnico...): o prestador termina e
// manda o relatório (o que fez, materiais, observações, garantia e fotos). O cliente aprova ou pede
// ajuste. Aprovou: sai um QR Code de uso único que o prestador lê para concluir o serviço.
// Cliente longe de casa: manda o QR pela conversa e o prestador conclui pelo botão da mensagem.
// Corridas e entregas ficam de fora (só avaliação).
import { api, uploadMedia } from './api';

export const TRANSPORTE = ['motorista', 'motoboy', 'frete', 'carro', 'moto', 'van'];
export const MAX_FOTOS = 10;

// Mostrar o relatório no chamado do prestador: depois que chegou, ou se já tem relatório.
export const precisaRelatorio = (c) => !!c && !TRANSPORTE.includes(c.service) && !['Recusado', 'Cancelado'].includes(c.status) && (c.status === 'Chegou' || !!c.relatorio);

export const STATUS_RELATORIO = {
  enviado: { label: 'Aguardando o cliente aprovar', icon: 'time-outline' },
  ajuste: { label: 'O cliente pediu ajuste', icon: 'create-outline' },
  aprovado: { label: 'Aprovado · falta o QR Code', icon: 'qr-code-outline' },
  concluido: { label: 'Serviço concluído', icon: 'checkmark-circle-outline' },
};

// Link que vai na mensagem do cliente para o prestador (o chat mostra o botão no lugar).
const LINK = /realys:\/\/servico\/([\w-]+)\/concluir\/([\w-]+)/;
export function lerLinkConcluir(texto) {
  const m = LINK.exec(String(texto || ''));
  return m ? { callId: m[1], token: m[2], texto: String(texto).replace(LINK, '').trim() } : null;
}
// O QR mostra o mesmo link: o prestador lê com a câmera e o app conclui.
export const lerQr = (dado) => lerLinkConcluir(dado);

export const verRelatorio = (callId) => api('GET', `/calls/${callId}/relatorio`);

// Envia as fotos (as que ainda estão só no celular) e o relatório.
export async function enviarRelatorio(callId, { feito, materiais, observacoes, garantia, fotos = [] }) {
  const urls = [];
  for (const f of fotos.slice(0, MAX_FOTOS)) {
    urls.push(/^(file|content|ph|blob|data):/.test(f) ? await uploadMedia(f, /\.png(\?|$)/i.test(f) ? 'image/png' : 'image/jpeg') : f);
  }
  return api('POST', `/calls/${callId}/relatorio`, { feito, materiais, observacoes, garantia, fotos: urls.map((u) => u.replace(/^https?:\/\/[^/]+/, '')) });
}

export const pedirAjuste = (callId, motivo) => api('POST', `/calls/${callId}/relatorio/ajuste`, { motivo });
export const aprovarRelatorio = (callId) => api('POST', `/calls/${callId}/relatorio/aprovar`);
export const enviarQrAoPrestador = (callId) => api('POST', `/calls/${callId}/relatorio/enviar-qr`);
export const concluirServico = (callId, token) => api('POST', `/calls/${callId}/concluir`, { token });
