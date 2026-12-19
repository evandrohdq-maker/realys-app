// Notificações com o app fechado, pelo Firebase Cloud Messaging (API HTTP v1).
// O app manda o código do aparelho (POST /push/token). Quando um aviso sai pelo Hub (WebSocket) e a
// pessoa não está com o app aberto, ele vira notificação no celular.
//
// Configuração no servidor (.env), com a chave da conta de serviço do Firebase
// (Console › Configurações do projeto › Contas de serviço › Gerar nova chave privada):
//   FIREBASE_SERVICE_ACCOUNT=/opt/realys/firebase-conta-servico.json
// Sem a chave, as notificações ficam desligadas e o resto funciona normalmente.
import { readFileSync } from 'node:fs';
import { createSign, createHmac, timingSafeEqual } from 'node:crypto';
import { now } from './http.js';

// Texto de cada aviso. go: tela que abre ao tocar na notificação ({ tab, seg... } ou { chat } para a conversa).
const short = (s, n = 90) => (String(s || '').length > n ? String(s).slice(0, n - 1) + '…' : String(s || ''));
const brl = (v) => 'R$ ' + Number(v || 0).toFixed(2).replace('.', ',');
export const AVISOS = {
  // Editor de vídeo: avisa só quando o vídeo fica pronto (ou deu erro), não o andamento.
  edicao: (d) => (d.status === 'pronto' ? { title: 'Seu vídeo está pronto 🎬', body: 'Abra o editor de vídeo para publicar.', go: { tab: 'perfil', editor: true } } : d.status === 'erro' ? { title: 'O vídeo não foi gerado', body: short(d.erro || 'Confira os clipes e tente de novo.'), go: { tab: 'perfil', editor: true } } : null),
  gravacao: () => ({ title: 'Gravação da transmissão pronta 🎥', body: 'Faça cortes dos melhores momentos no editor de vídeo.', go: { tab: 'perfil', editor: true } }),
  'edicao_plano': (d) => ({ title: 'Editor de vídeo', body: short(d.aviso || 'Sua assinatura não renovou.'), go: { tab: 'perfil', editor: true } }),
  'alerta': (d) => ({ title: `🚨 Central 24 h · ${d.tipo || 'Novo alerta'}`, body: short(`${d.protocolo || ''} ${d.quem ? '· ' + d.quem : ''} ${d.texto || d.what || ''}`), go: { tab: 'central' } }),
  'date_plano': (d) => ({ title: 'Date+', body: short(d.aviso || 'Seu Date+ venceu.'), go: { tab: 'date' } }),
  'plano_conta': (d) => ({ title: 'Plano da sua conta', body: short(d.aviso || 'Seu plano venceu.'), go: { tab: 'perfil' } }),
  'assinatura_paga': (d) => ({ title: 'Pix recebido', body: short(d.aviso || 'Sua assinatura está ativa.'), go: { tab: 'perfil' } }),
  'conversa-espaco': (d) => ({ title: 'Conversa sem espaço 📦', body: short(`A conversa com ${d.nome || 'essa pessoa'} passou de ${d.limiteMb || 500} MB de fotos e vídeos. Salve o que quiser em 7 dias: depois saem os mais antigos (o texto fica).`), go: { conversa: d.com } }),
  'grupo-msg': (d) => ({ title: d.name || 'Grupo', body: short(`${d.fromName || 'Alguém'}: ${d.text || ''}`), go: { grupo: d.id } }),
  'grupo-novo': (d) => ({ title: 'Você entrou num grupo 👥', body: `${d.by || 'Um amigo'} pôs você em "${d.name}".`, go: { grupo: d.id } }),
  'grupo-convite': (d) => ({ title: 'Convite para um grupo 👥', body: `${d.by || 'Uma página'} convidou você para "${d.name}".`, go: { grupoConvites: true } }),
  'grupo-pendente': (d) => ({ title: d.name || 'Grupo', body: short(`Mensagem para aprovar · ${d.fromName || 'Alguém'}: ${d.text || ''}`), go: { grupo: d.id } }),
  // Promoções da semana: "Hoje é Terça do Sol na Loja X". Abre o setor de Promoções.
  'promo-dia': (d) => ({ title: `🔥 Hoje tem promoção na ${d.loja || 'loja'}`, body: short(`${d.hoje || 'Hoje'}: ${(d.nomes || []).join(' · ') || 'promoção da semana'}. Corre que é só hoje!`), go: { tab: 'home', seg: 'promo' } }),
  'estacao-post': (d) => ({ title: `${d.kind === 'tv' ? '📺' : '📻'} ${d.name || 'Estação'}`, body: short(d.texto || 'Nova publicação'), go: { tab: 'stories' } }),
  'neg-interesse': (d) => ({ title: 'Novo interessado no seu anúncio 🏷️', body: short(d.title || ''), go: { tab: 'bens' } }),
  'neg-liberado': (d) => ({ title: 'Conversa liberada ✅', body: `${d.from || 'O anunciante'} liberou a conversa sobre ${d.title || 'o anúncio'}.`, go: { tab: 'bens' } }),
  'neg-devolucao': (d) => ({ title: 'Valor devolvido 💰', body: `O interessado não respondeu em 48 h: R$ ${Number(d.valor || 0).toFixed(2).replace('.', ',')} voltaram para a sua carteira.`, go: { tab: 'perfil' } }),
  'equipe-convite': (d) => ({ title: 'Convite de trabalho 💼', body: `${d.empresa || 'Uma empresa'} quer você no setor ${d.setor || 'Vendas'}. Toque para ver o termo.`, go: { tab: 'trabalho' } }),
  'equipe-cliente': (d) => ({ title: `${d.empresa || 'Loja'} · ${d.fromName || 'Cliente'}`, body: short(d.text || 'Mensagem nova de cliente'), go: { tab: 'trabalho', empresa: d.companyId } }),
  'equipe-venda': (d) => ({ title: `Venda nova · ${d.empresa || 'Loja'} 🛒`, body: d.buyer ? `${d.buyer}${d.total ? ` · R$ ${Number(d.total).toFixed(2).replace('.', ',')}` : ''}` : 'Entrou um pedido', go: { tab: 'trabalho', empresa: d.companyId } }),
  'equipe-aprovar': (d) => ({ title: 'Fechamento para aprovar ✅', body: `${d.vendedor || 'Vendedor'} · ${d.cliente || 'cliente'}${d.valor ? ` · R$ ${Number(d.valor).toFixed(2).replace('.', ',')}` : ''}`, go: { tab: 'clientes' } }),
  'equipe-decisao': (d) => ({ title: d.aprovado ? 'Fechamento aprovado ✅' : 'Fechamento não aprovado', body: short(d.aprovado ? `${d.cliente || 'Cliente'}: pode seguir.` : `${d.cliente || 'Cliente'}: ${d.motivo || ''}`), go: { tab: 'trabalho', empresa: d.companyId } }),
  'equipe-aceito': (d) => ({ title: 'Funcionário entrou na equipe 👋', body: `${d.nome || 'Alguém'} aceitou e já pode atender (${d.setor || 'Vendas'}).`, go: { tab: 'rh' } }),
  'crm-lembrete': (d) => ({ title: `Retorno: ${d.client || 'cliente'} ⏰`, body: short(d.texto || 'Hora de dar retorno para este cliente.'), go: { tab: 'clientes' } }),
  'estacao-aovivo': (d) => ({ title: `${d.kind === 'tv' ? '📺' : '📻'} ${d.name || 'Estação'} ao vivo`, body: short(d.texto || 'No ar agora!'), go: { tab: 'stories' } }),
  suporte: (d) => ({ title: `Suporte Realyz${d.n ? ` · chamado nº ${d.n}` : ''}`, body: short(d.texto || 'A equipe respondeu o seu chamado.'), go: { tab: 'perfil', suporte: true } }),
  'suporte-novo': (d) => ({ title: d.urgent ? 'Chamado com prioridade 🔴' : 'Chamado novo no suporte', body: `Chamado nº ${d.n}`, go: { tab: 'suporte' } }),
  seguranca: (d) => ({ title: d.title || 'Segurança da sua conta 🔒', body: short(d.text), go: { tab: 'perfil' } }),
  message: (d) => ({ title: d.fromName || 'Nova mensagem', body: short(d.text || ({ foto: '📷 Foto', video: '🎬 Vídeo', audio: '🎤 Áudio' }[d.mediaType] || '') + (d.efemera ? (d.efemera.max === 1 ? ' · visualização única' : ' · 2 visualizações') : '')), go: { chat: { userId: d.from, name: d.fromName || '' } } }),
  call: (d) => ({ title: 'Chamado de serviço', body: `${d.client || 'Cliente'} · ${d.service || ''} · ${d.status || 'novo'}`, go: { tab: 'pedidos', seg: 'servicos' } }),
  order: (d) => ({ title: 'Pedido', body: d.status ? `Seu pedido está: ${d.status}` : 'Você recebeu um pedido novo', go: { tab: 'pedidos' } }),
  payment: (d) => ({ title: 'Pagamento recebido 💰', body: `${brl(d.amount)}${d.from ? ` de ${d.from}` : ''}`, go: { tab: 'perfil' } }),
  gift: (d) => ({ title: 'Você ganhou um presente 🎁', body: d.fromName ? `De ${d.fromName}` : 'Abra a carteira para ver', go: { tab: 'perfil' } }),
  friend_request: (d) => ({ title: 'Pedido de amizade', body: `${(d.from && d.from.name) || d.fromName || d.name || 'Alguém'} quer ser seu amigo no Realyz`, go: { tab: 'stories' } }),
  friend_accepted: (d) => ({ title: 'Amizade aceita', body: `${(d.by && d.by.name) || d.name || d.fromName || 'Seu amigo'} aceitou o seu pedido`, go: { tab: 'stories' } }),
  'live-favorito': (d) => ({ title: 'Ao vivo agora 🔴', body: `${d.hostName || d.name || 'Seu favorito'} entrou ao vivo`, go: { tab: 'stories', top: 'lives' } }),
  show: (d) => ({
    title: d.lado === 'artista' ? 'Pedido de show 🎤' : `Show · ${d.artista || 'artista'}`,
    body: d.lado === 'artista' ? `${d.cliente || 'Alguém'} quer te contratar${d.data ? ` para ${d.data.split('-').reverse().join('/')}` : ''}` : `Seu pedido está: ${d.status}`,
    go: d.lado === 'artista' ? { tab: 'perfil' } : { tab: 'pedidos', seg: 'shows' },
  }),
  show_msg: (d) => ({ title: d.fromName || 'Mensagem do show', body: short(d.text), go: { tab: 'pedidos', seg: 'shows' } }),
  ticket: () => ({ title: 'Ingresso confirmado 🎟️', body: 'Seu ingresso está em Pedidos', go: { tab: 'pedidos', seg: 'ingressos' } }),
  testimonial: (d) => ({ title: 'Novo depoimento', body: `${(d.from && d.from.name) || d.fromName || 'Alguém'} deixou um depoimento para você aprovar`, go: { tab: 'perfil' } }),
  music_sale: (d) => ({ title: 'Música vendida 🎶', body: d.title ? `"${d.title}" foi comprada` : 'Alguém comprou sua música', go: { tab: 'perfil' } }),
  vaga_indicada: (d) => ({ title: 'Vaga que combina com você 💼', body: `${d.titulo}${d.empresa ? ` · ${d.empresa}` : ''}${d.pct ? ` · ${d.pct}% compatível` : ''}`, go: { tab: 'vagas', seg: 'vagas' } }),
  vaga_sugerida: (d) => ({ title: `Tem vaga de ${d.funcao || 'trabalho'} perto de você`, body: `${d.titulo}. Ative seu currículo em 1 toque e receba as indicações.`, go: { tab: 'vagas', seg: 'vagas' } }),
  vaga_extra: (d) => ({ title: `Extra ${d.data && d.data === new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10) ? 'hoje' : 'disponível'}: ${d.funcao || 'trabalho'} ⚡`, body: short(`${d.empresa || 'Empresa'}${d.hora ? ` · ${d.hora}` : ''}${d.valor ? ` · ${brl(d.valor)}` : ''}${d.km != null ? ` · ${d.km} km` : ''}. Quem aceitar primeiro fica com a vaga.`), go: { tab: 'vagas', vaga: d.vagaId } }),
  extra_avaliado: (d) => ({ title: `Você recebeu ${'★'.repeat(Math.max(1, Math.min(5, d.nota || 5)))}`, body: short(`Avaliação do extra: ${d.titulo || ''}. Boas notas fazem você ser chamado de novo.`), go: { tab: 'vagas', seg: 'minhas' } }),
  extra_confirmado: (d) => ({ title: 'Extra confirmado ✅', body: `${d.nome || 'Alguém'} aceitou: ${d.titulo || 'sua vaga'}`, go: { tab: 'vagas', seg: 'empresa' } }),
  extra_desistiu: (d) => ({ title: 'Extra: desistência', body: `${d.nome || 'Alguém'} não vai poder ir (${d.titulo || 'sua vaga'}). A vaga voltou a ficar aberta.`, go: { tab: 'vagas', seg: 'empresa' } }),
  vaga_convite: (d) => ({ title: 'Convite para vaga 💼', body: `${d.empresa || 'Uma empresa'} te convidou: ${d.titulo}`, go: { tab: 'vagas', seg: 'minhas' } }),
  candidatura: (d) => ({ title: d.convite ? 'Convite aceito' : 'Nova candidatura', body: `${d.nome || 'Alguém'} · ${d.titulo}`, go: { tab: 'rh' } }),
  candidatura_status: (d) => ({ title: 'Sua candidatura', body: `${d.titulo}: ${({ vista: 'vista pela empresa', entrevista: 'entrevista marcada', contratado: 'você foi contratado! 🎉', recusado: 'não seguiu desta vez' })[d.status] || d.status}`, go: { tab: 'vagas', seg: 'minhas' } }),
  entrega_oferta: (d) => ({ title: 'Entrega perto de você 🛵', body: `${d.loja || 'Loja'} · R$ ${Number(d.valor || 0).toFixed(2).replace('.', ',')}${d.km ? ` · ${String(d.km).replace('.', ',')} km` : ''}. Toque para aceitar.`, go: { tab: 'prestar' } }),
  entrega_rota: (d) => ({ title: 'Rota inteligente: mesma direção 🧭', body: `${d.loja || 'Loja'} vai para o mesmo lado da sua entrega. Rode ${String(d.economiaKm || '').replace('.', ',')} km a menos e receba R$ ${Number(d.recebe || 0).toFixed(2).replace('.', ',')}.`, go: { tab: 'prestar' } }),
  entrega: (d) => ({ title: 'Sua entrega', body: ({ procurando: `Procurando entregador. Seu código de entrega: ${d.codigo || ''}`, aceita: `${d.entregador || 'Entregador'} aceitou e está indo buscar`, coletada: 'Saiu para entrega 🛵', entregue: 'Entregue ✅' })[d.status] || d.status, go: { tab: 'pedidos' } }),
  carga_oferta: (d) => ({ title: 'Frete disponível 🚚', body: `${d.loja || 'Empresa'} · R$ ${Number(d.valor || 0).toFixed(2).replace('.', ',')}. Aceite ou mande sua proposta.`, go: { tab: 'prestar' } }),
  carga_proposta: (d) => ({ title: 'Proposta de frete', body: `${d.transportador || 'Transportadora'}: R$ ${Number(d.valor || 0).toFixed(2).replace('.', ',')}`, go: { tab: 'painel' } }),
  carga_escolhida: (d) => ({ title: 'Seu frete foi escolhido 🚚', body: `${d.loja || 'Empresa'} · R$ ${Number(d.valor || 0).toFixed(2).replace('.', ',')}`, go: { tab: 'prestar' } }),
  oferta_fornecedor: (d) => ({ title: `Oferta de fornecedor: ${d.produto || ''}`, body: `${d.fornecedor || 'Fornecedor'} · R$ ${Number(d.preco || 0).toFixed(2).replace('.', ',')} / ${d.unidade || 'un'}`, go: { tab: 'painel' } }),
  pedido_fornecedor: (d) => ({ title: 'Pedido de fornecedor', body: d.status ? `Pedido ${({ confirmado: 'confirmado', recusado: 'recusado', recebido: 'recebido' })[d.status] || d.status}` : `${d.comprador || 'Empresa'} pediu ${d.qtd || ''} de ${d.produto || ''}`, go: { tab: 'painel' } }),
  comentario: (d) => ({ title: `${d.fromName || 'Alguém'} comentou no seu post`, body: short(d.text), go: { tab: 'stories' } }),
  deposit: (d) => ({ title: 'Depósito confirmado', body: `${brl(d.amount)} na sua carteira`, go: { tab: 'perfil' } }),
  // Licitações (PNCP) e pedidos de orçamento de órgãos públicos. go.licitacoes: aba da tela de Licitações.
  licitacao: (d) => ({ title: `Licitação nova · ${short(d.cidade, 30)}`, body: short(`${d.modalidade || ''}: ${d.objeto || ''}`), go: { licitacoes: 'abertas' } }),
  'licitacao-lembrete': (d) => ({ title: d.hoje ? '⏰ Hoje acaba o prazo da licitação' : '⏰ Faltam 2 dias para a licitação', body: short(`${d.objeto} · ${d.cidade}`), go: { licitacoes: 'meus' } }),
  'licitacao-resumo': (d) => ({ title: 'Licitações abertas hoje', body: `${d.abertas} licitação(ões) aberta(s) em ${short(d.cidade, 30)}. Toque para ver.`, go: { licitacoes: 'abertas' } }),
  'orcamento-publico': (d) => ({ title: `Pedido de orçamento · ${short(d.orgao, 40)}`, body: short(d.assinante === false ? `${d.titulo}. Assine o plano Licitante para orçar.` : d.titulo), go: { licitacoes: 'pedidos' } }),
  'orcamento-recebido': (d) => ({ title: 'Orçamento recebido', body: short(`${d.titulo}: ${d.recebidos} orçamento(s) até agora.`), go: { tab: 'solicitacoes' } }),
  'orcamento-resultado': (d) => ({ title: d.cancelado ? 'Pedido cancelado pelo órgão' : d.venceu ? 'Seu orçamento foi escolhido 🎉' : 'Orçamento não escolhido', body: short(`${d.orgao}: ${d.titulo}${d.venceu ? '. Compre o material com 10% nas lojas Parceiras Realyz.' : ''}`), go: { licitacoes: 'meus' } }),
  'orcamento-relatorio': (d) => ({ title: 'Relatório do serviço recebido', body: short(`${d.empresa}: ${d.titulo}. Confira e aprove o relatório.`), go: { tab: 'solicitacoes' } }),
  'orcamento-concluido': (d) => ({ title: 'Serviço concluído ✅', body: short(`${d.titulo} · ${d.orgao}`), go: { licitacoes: 'meus' } }),
  'orcamento-aprovado': (d) => ({ title: 'Relatório aprovado pelo órgão', body: short(`${d.titulo}. Pague a taxa do Realyz (R$ ${Number(d.valor || 0).toFixed(2).replace('.', ',')}) para o órgão gerar o QR de conclusão.`), go: { licitacoes: 'meus' } }),
  'orcamento-taxa-paga': (d) => ({ title: 'Taxa paga pelo prestador', body: short(d.aprovado ? `${d.empresa}: ${d.titulo}. Já pode gerar o QR de conclusão.` : `${d.empresa}: ${d.titulo}. Aprove o relatório para gerar o QR de conclusão.`), go: { tab: 'solicitacoes' } }),
  'orcamento-avaliado': (d) => ({ title: `Você recebeu ${'⭐'.repeat(Math.max(1, Math.min(5, d.estrelas || 0)))}`, body: short(`${d.orgao} avaliou: ${d.titulo}.`), go: { licitacoes: 'meus' } }),
  'prestador-faixa': (d) => ({ title: d.faixa === 'verde' ? 'Situação: Em dia ✅' : d.faixa === 'recuperacao' ? 'Retratação aprovada · Em recuperação' : d.faixa === 'vermelho' ? 'Situação: Em análise pelo Realyz' : 'Atenção: nota baixa de um órgão', body: short(d.texto, 140), go: { licitacoes: 'meus' } }),
  'prestador-retratacao': (d) => ({ title: d.aprovada ? 'Recado do Realyz' : 'Retratação não aprovada', body: short(d.resposta || '', 140), go: { licitacoes: 'meus' } }),
  'orcamento-encerrado': (d) => ({ title: 'Serviço encerrado ✅', body: short(`${d.empresa} leu o QR: ${d.titulo}.`), go: { tab: 'solicitacoes' } }),
  'orcamento-taxa': (d) => ({ title: 'Taxa do Realyz em aberto', body: short(d.aviso), go: { licitacoes: 'meus' } }),
  'orgao-cadastro': (d) => ({ title: d.status === 'aprovado' ? 'Órgão liberado no Realyz ✅' : 'Cadastro do órgão não aprovado', body: short(d.nome), go: { tab: 'solicitacoes' } }),
  // Teto do MEI (só prestador e loja): indica um contador do Realyz em Serviços.
  'mei-teto': (d) => ({ title: d.nivel === 'atencao' ? `Você já usou ${Math.round(d.usadoPct || 80)}% do teto do MEI` : 'Teto do MEI ultrapassado', body: short(`${d.aviso || ''} Fale com um contador do Realyz.`, 140), go: { tab: 'servicos', service: 'contador' } }),
  'bling-erro': (d) => ({ title: 'Pedido não foi para o Bling', body: short(`Pedido ${d.orderId}: ${d.erro}`), go: { tab: 'painel' } }),
};

export function makePush({ db, cfg }) {
  let conta = cfg.firebaseServiceAccount || null;
  if (typeof conta === 'string') {
    try {
      conta = JSON.parse(conta.trim().startsWith('{') ? conta : readFileSync(conta, 'utf8'));
    } catch (e) {
      console.error('[push] chave do Firebase não carregou:', e.message);
      conta = null;
    }
  }
  const doFetch = cfg.pushFetch || globalThis.fetch;
  const ligado = !!(conta && conta.client_email && conta.private_key && conta.project_id);
  let token = null;

  // Token de acesso do Google (JWT assinado com a chave da conta de serviço, vale 1 hora).
  async function accessToken() {
    if (token && token.exp > now() + 60000) return token.value;
    const iat = Math.floor(now() / 1000);
    const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
    const unsigned = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({ iss: conta.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat, exp: iat + 3600 })}`;
    const sig = createSign('RSA-SHA256').update(unsigned).sign(conta.private_key, 'base64url');
    const res = await doFetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `grant_type=${encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer')}&assertion=${unsigned}.${sig}`,
    });
    const j = await res.json();
    if (!res.ok) throw new Error(j.error_description || j.error || 'token do Google recusado');
    token = { value: j.access_token, exp: now() + (j.expires_in || 3600) * 1000 };
    return token.value;
  }

  const tokensOf = (userId, { semResponder = false } = {}) =>
    db.prepare(`SELECT token FROM push_tokens WHERE user_id = ?${semResponder ? ' AND responder = 0' : ''}`).all(userId).map((r) => r.token);

  // Manda para todos os aparelhos da pessoa. Código vencido (app desinstalado) é apagado.
  async function send(userId, { title, body, go }, opts) {
    if (!ligado) return 0;
    const list = tokensOf(userId, opts);
    if (!list.length) return 0;
    const at = await accessToken();
    let ok = 0;
    for (const t of list) {
      const res = await doFetch(`https://fcm.googleapis.com/v1/projects/${conta.project_id}/messages:send`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${at}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: {
            token: t,
            notification: { title: short(title, 60), body: short(body, 160) },
            data: { go: JSON.stringify(go || {}) },
            android: { priority: 'high', notification: { channel_id: 'realyz', color: '#B8860B', sound: 'default' } },
          },
        }),
      }).catch(() => null);
      if (res && res.ok) ok++;
      else if (res && (res.status === 404 || res.status === 400)) {
        const j = await res.json().catch(() => ({}));
        const code = JSON.stringify(j);
        if (/UNREGISTERED|INVALID_ARGUMENT|registration-token-not-registered/.test(code)) db.prepare('DELETE FROM push_tokens WHERE token = ?').run(t);
      }
    }
    return ok;
  }

  // Recibo de entrega das mensagens (2ª pétala com o app fechado, como no WhatsApp).
  // Junto com a notificação normal (que o Android mostra sozinho), vai um aviso silencioso só para os
  // aparelhos com app novo: o Realyz acorda por um instante, responde "chegou" (POST /messages/recibo)
  // e volta a dormir. A assinatura (r) impede que alguém marque mensagem dos outros como entregue.
  const segredo = String(cfg.jwtSecret || 'realyz');
  const recibo = (msgId, userId) => createHmac('sha256', segredo).update(`recibo.${msgId}.${userId}`).digest('base64url').slice(0, 32);
  function conferirRecibo(msgId, userId, r) {
    const a = Buffer.from(recibo(String(msgId), String(userId)));
    const b = Buffer.from(String(r || ''));
    return a.length === b.length && timingSafeEqual(a, b);
  }
  // Responder / marcar como lida na notificação: assinatura própria (não serve para o recibo e vice-versa).
  const resposta = (msgId, userId) => createHmac('sha256', segredo).update(`responder.${msgId}.${userId}`).digest('base64url').slice(0, 32);
  function conferirResposta(msgId, userId, r) {
    const a = Buffer.from(resposta(String(msgId), String(userId)));
    const b = Buffer.from(String(r || ''));
    return a.length === b.length && timingSafeEqual(a, b);
  }
  // Mensagem para aparelhos com app novo: vai só como dado; o próprio Realyz monta a notificação com
  // "Responder" (escrever ali mesmo) e "Marcar como lida". Junto vai o recibo de entrega.
  async function mandarMensagem(userId, d) {
    const list = db.prepare('SELECT token FROM push_tokens WHERE user_id = ? AND responder = 1').all(userId).map((x) => x.token);
    if (!list.length || !d || !d.id) return 0;
    const n = AVISOS.message(d);
    const at = await accessToken();
    let ok = 0;
    for (const t of list) {
      const res = await doFetch(`https://fcm.googleapis.com/v1/projects/${conta.project_id}/messages:send`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${at}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: {
            token: t,
            data: { tipo: 'msg', m: String(d.id), u: String(userId), de: String(d.from || ''), nome: short(n.title, 60), texto: short(n.body, 300), r: resposta(d.id, userId), rr: recibo(d.id, userId) },
            android: { priority: 'high', ttl: '604800s' },
          },
        }),
      }).catch(() => null);
      if (res && res.ok) ok++;
      else if (res && (res.status === 404 || res.status === 400)) {
        const j = await res.json().catch(() => ({}));
        if (/UNREGISTERED|INVALID_ARGUMENT|registration-token-not-registered/.test(JSON.stringify(j))) db.prepare('DELETE FROM push_tokens WHERE token = ?').run(t);
      }
    }
    return ok;
  }

  async function mandarRecibo(userId, msgId) {
    const list = db.prepare('SELECT token FROM push_tokens WHERE user_id = ? AND recibo = 1 AND responder = 0').all(userId).map((x) => x.token);
    if (!list.length) return 0;
    const at = await accessToken();
    let ok = 0;
    for (const t of list) {
      const res = await doFetch(`https://fcm.googleapis.com/v1/projects/${conta.project_id}/messages:send`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${at}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: { token: t, data: { tipo: 'recibo', m: String(msgId), u: String(userId), r: recibo(msgId, userId) }, android: { priority: 'high', ttl: '604800s' } } }),
      }).catch(() => null);
      if (res && res.ok) ok++;
    }
    return ok;
  }

  // Chamado pelo Hub quando a pessoa não está com o app aberto.
  function aviso(userId, type, data) {
    const f = AVISOS[type];
    if (!f || !ligado) return;
    let msg;
    try {
      msg = f(data || {});
    } catch (e) {
      return;
    }
    if (!msg) return; // aviso que não vira notificação (ex.: andamento do vídeo)
    if (type === 'message' && data && data.id) {
      // Aparelhos com app novo recebem a mensagem com Responder e Marcar como lida; os outros, a notificação de sempre.
      send(userId, msg, { semResponder: true }).catch((e) => console.error('[push]', e.message));
      mandarMensagem(userId, data).catch((e) => console.error('[push msg]', e.message));
      mandarRecibo(userId, data.id).catch((e) => console.error('[push recibo]', e.message));
      return;
    }
    send(userId, msg).catch((e) => console.error('[push]', e.message));
  }

  return { ligado, send, aviso, tokensOf, recibo, conferirRecibo, mandarRecibo, resposta, conferirResposta, mandarMensagem };
}
