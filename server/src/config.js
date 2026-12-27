// Configuração do servidor, lida do arquivo .env (ao lado do package.json) e das variáveis de ambiente.
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// Lê o .env sem depender de nenhum pacote.
function loadDotEnv() {
  const file = resolve(ROOT, '.env');
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m || process.env[m[1]] !== undefined) continue;
    process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const bool = (v, def) => (v === undefined || v === '' ? def : /^(1|true|sim|yes)$/i.test(v));
const num = (v, def) => (v === undefined || v === '' || isNaN(Number(v)) ? def : Number(v));

export function loadConfig(overrides = {}) {
  loadDotEnv();
  const env = process.env;
  const production = env.NODE_ENV === 'production';
  const cfg = {
    production,
    port: num(env.PORT, 8080),
    host: env.HOST || '0.0.0.0',
    dataDir: resolve(ROOT, env.DATA_DIR || 'data'),
    // Segredo que assina os tokens de acesso. Em produção é obrigatório (gerado pelo script de instalação).
    jwtSecret: env.JWT_SECRET || (production ? '' : randomBytes(32).toString('hex')),
    accessTokenMinutes: num(env.ACCESS_TOKEN_MINUTES, 60),
    sessionDays: num(env.SESSION_DAYS, 180), // "continuar conectado": o aparelho fica logado
    corsOrigin: env.CORS_ORIGIN || '*',
    // Endereço público do Realyz (ex.: https://api.realyz.com.br). Usado nos links de convite para chamada.
    // Vazio: o servidor usa o endereço pelo qual foi chamado.
    publicUrl: (env.PUBLIC_URL || '').replace(/\/$/, ''),
    // Onde baixar o APK (página de convite para quem ainda não tem o app).
    apkUrl: env.APK_URL || 'https://api.realyz.com.br/baixar/realyz.apk',
    maxUploadMb: num(env.MAX_UPLOAD_MB, 60),
    // Música de estúdio (WAV/FLAC/AIFF) é pesada: aceita até 150 MB (vira AAC leve no servidor).
    maxAudioMb: num(env.MAX_AUDIO_MB, 150),
    // Fase de testes: depósito entra na hora como "depósito de teste" (sem Pix de verdade).
    // Desligado, o depósito fica pendente até o administrador confirmar.
    // Em produção vem desligado (dinheiro de verdade); nos testes locais, ligado.
    testDeposits: bool(env.TEST_DEPOSITS, !production),
    lendasVenda: bool(env.LENDAS_VENDA, false), // venda de Cristais e Premium do Realyz Lendas (lendasPremium.js)
    // Acervo livre: o servidor guarda uma cópia das músicas livres (e capas) no próprio disco.
    // Em produção liga sozinho; nos testes fica desligado (sem internet).
    acervoBaixar: bool(env.ACERVO_BAIXAR, production),
    // Livraria Realyz: baixa o texto dos livros em domínio público e guarda no próprio disco.
    livrariaBaixar: bool(env.LIVRARIA_BAIXAR, production),
    // Buscar músicas novas no ccMixter e no Wikimedia Commons (ao ligar e uma vez por semana),
    // até o limite de faixas do acervo (para não lotar o disco).
    acervoImportar: bool(env.ACERVO_IMPORTAR, production),
    acervoMaxFaixas: num(env.ACERVO_MAX_FAIXAS, 400),
    // Clipes do YouTube na busca de músicas de fora (YouTube Data API v3). Sem a chave, só o Apple Music.
    youtubeApiKey: env.YOUTUBE_API_KEY || '',
    // Cota diária da chave do YouTube (padrão 10 mil; se o Google aumentar, pôr o novo valor no .env).
    youtubeCotaDia: num(env.YOUTUBE_COTA_DIA, 10000),
    // Frete nacional pelo Melhor Envio (Correios, Jadlog, Loggi, J&T...). Token gerado no painel do
    // Melhor Envio (Integrações › Permissões de acesso). Sandbox = ambiente de testes deles.
    // Sem token, a cotação fica desligada e o app mostra só a entrega local (motoboy).
    melhorEnvioToken: env.MELHOR_ENVIO_TOKEN || '',
    // Bling (API v3, OAuth): a loja liga a conta Bling dela (ex.: com o catálogo da WeDrop) e os produtos
    // entram no Shop; os pedidos voltam para o Bling. App criado na Central de Extensões do Bling.
    blingClientId: env.BLING_CLIENT_ID || '',
    blingClientSecret: env.BLING_CLIENT_SECRET || '',
    blingRedirect: env.BLING_REDIRECT_URI || '',
    // Licitações do PNCP: UFs lidas (padrão RS), de quantas em quantas horas e se a leitura fica ligada.
    licitacoesUfs: (env.LICITACOES_UFS || 'RS').split(',').map((x) => x.trim()).filter(Boolean),
    licitacoesHoras: num(env.LICITACOES_HORAS, 3),
    licitacoesLigadas: bool(env.LICITACOES_LIGADAS, true),
    melhorEnvioSandbox: bool(env.MELHOR_ENVIO_SANDBOX, true),
    melhorEnvioEmail: env.MELHOR_ENVIO_EMAIL || 'contato@realyz.com.br',
    // Conta sem biometria aprovada é só perfil social: não compra, não contrata e não usa a carteira.
    // Em produção já vem ligado; nos testes locais fica desligado para não travar a demonstração.
    exigirBiometria: bool(env.EXIGIR_BIOMETRIA, production),
    // Painel do administrador só com o Google Authenticator ligado (em produção, sempre).
    admin2fa: bool(env.ADMIN_2FA, production),
    // Trabalhar (prestador, artista) só com perfil de trabalho com CNPJ do próprio CPF (em produção, sempre).
    exigirCnpjTrabalho: bool(env.EXIGIR_CNPJ_TRABALHO, production),
    // Motorista e motoboy só ficam disponíveis com o veículo aprovado (documento e fotos). Em produção, sempre.
    exigirVeiculo: bool(env.EXIGIR_VEICULO, production),
    consultaCnpj: env.CONSULTA_CNPJ === '0' ? false : production,
    // Compras e pagamentos (src/comprasGate.js). Em produção começam bloqueadas até COMPRAS_LIBERADAS=true.
    comprasLiberadas: bool(env.COMPRAS_LIBERADAS, !production),
    // Conferência do rosto nas ações (venda, saque, aceite...). Precisa do serviço biométrico
    // (BIOMETRIA_SERVICE_URL). Só para o primeiro teste, sem esse serviço: VERIFICACAO_FACIAL_ACOES=false.
    verificacaoAcoes: bool(env.VERIFICACAO_FACIAL_ACOES, true),
    // Regras de dinheiro (mesmas do app). Valores em reais.
    giftFeePct: num(env.GIFT_FEE_PCT, 10), // 10%, descontado do presente (igual ao app)
    // Impostos descontados no pagamento dos pontos de saque (presentes de live e indicações), sobre o
    // valor que o criador recebe. O contador define (SAQUE_IMPOSTO_PCT).
    saqueImpostoPct: num(env.SAQUE_IMPOSTO_PCT, 0),
    giftFeeMin: num(env.GIFT_FEE_MIN, 0),
    giftMin: num(env.GIFT_MIN, 5),
    giftMax: num(env.GIFT_MAX, 2000),
    liveConvertMin: num(env.LIVE_CONVERT_MIN, 10),
    orderFeePct: num(env.ORDER_FEE_PCT, 10), // comissão do Realyz sobre vendas na Loja (tabela src/taxas.js: 10%)
    foodFeePct: num(env.FOOD_FEE_PCT, 10), // na Comida (tabela: 10%)
    // Serviços: o Realyz fica com 15% da taxa de visita e 18% do valor das corridas e entregas.
    visitFeePct: num(env.VISIT_FEE_PCT, 15),
    showFeePct: num(env.SHOW_FEE_PCT, 10),
    // Hospedagem: 10% da reserva, descontados do anfitrião quando o hóspede faz o check-in.
    hospedagemFeePct: num(env.HOSPEDAGEM_FEE_PCT, 10),
    // FNRH (ficha de hóspedes do Ministério do Turismo): tempo máximo de cada chamada à API.
    fnrhTimeoutMs: num(env.FNRH_TIMEOUT_MS, 20000),
    // Notificações com o app fechado: caminho do JSON da conta de serviço do Firebase (ou o JSON inteiro).
    firebaseServiceAccount: env.FIREBASE_SERVICE_ACCOUNT || null,
    // Entrar com Google: o client ID "Aplicativo da Web" criado no Google Cloud. O app (Android e site)
    // pede ao Google um token feito para esse ID, e o servidor só aceita token com ele. Outros IDs
    // aceitos (opcional), separados por vírgula, em GOOGLE_CLIENT_IDS. Vazio = botão avisa que está desligado.
    googleWebClientId: env.GOOGLE_WEB_CLIENT_ID || '',
    googleClientIds: [env.GOOGLE_WEB_CLIENT_ID, ...String(env.GOOGLE_CLIENT_IDS || '').split(',')].map((x) => String(x || '').trim()).filter(Boolean),
    rideFeePct: num(env.RIDE_FEE_PCT, 18),
    // Ingressos: 8% de cada ingresso, no mínimo R$ 1,99, pagos pelo produtor.
    ticketFeePct: num(env.TICKET_FEE_PCT, 8),
    ticketFeeMin: num(env.TICKET_FEE_MIN, 1.99),
    // Músicas: R$ 0,99 fixos por download, somados ao valor do artista (mínimo R$ 0,50 para o artista).
    musicFee: num(env.MUSIC_FEE, 0.99),
    musicArtistMin: num(env.MUSIC_ARTIST_MIN, 0.5),
    // IA própria do Realyz: modelo aberto no servidor (Ollama). Vazio = IA leve (ficha e catálogo, sem modelo).
    iaUrl: env.IA_URL || '',
    iaModel: env.IA_MODEL || 'qwen2.5:3b',
    iaTimeoutMs: num(env.IA_TIMEOUT_MS, 45000),
    // Taxa de proteção Realyz: valor fixo por compra (carrinho), pago pelo cliente, a qualquer hora (sem taxa noturna).
    protectionFee: num(env.PROTECTION_FEE, 0.99),
    // Orçamento por mês (R$) da primeira tele grátis paga pelo Realyz (src/teleGratis.js).
    teleGratisOrcamento: num(env.TELE_GRATIS_ORCAMENTO, 3000),
    withdrawMin: num(env.WITHDRAW_MIN, 10),
    // Servidor de vídeo próprio (MediaMTX + coturn numa VPS, ver deploy/video/LEIA-ME.md).
    // Vazio = ainda não contratado: as lives ficam no modo demonstração.
    // E-mail (código do e-mail institucional). Serviço Resend: RESEND_API_KEY e EMAIL_FROM.
    resendKey: env.RESEND_API_KEY || '',
    emailFrom: env.EMAIL_FROM || 'Realyz <nao-responda@realyz.com.br>',
    // Consulta de médicos do CFM (contratada à parte). Sem chave, a conferência fica manual.
    cfmWsUrl: env.CFM_WS_URL || '',
    cfmWsKey: env.CFM_WS_KEY || '',
    // Consulta automática nos outros conselhos (CRP, CRMV, COREN, CRO, CREA) pelo Infosimples.
    infosimplesToken: env.INFOSIMPLES_TOKEN || '',
    conselhoPaths: env.CONSELHO_PATHS || '',
    // Moderação de imagens (server/moderacao-ia): fotos, vídeos e lives. Vazio = desligada.
    moderacaoUrl: env.MODERACAO_URL || '',
    ffmpegPath: env.FFMPEG_PATH || 'ffmpeg',
    ffprobePath: env.FFPROBE_PATH || 'ffprobe',
    // Letra dos textos do editor de vídeo (drawtext).
    fonteVideo: env.FONTE_VIDEO || '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
    liveRtspBase: env.LIVE_RTSP_BASE || 'rtsp://127.0.0.1:8554/',
    liveCheckSec: num(env.LIVE_CHECK_SEC, 20),
    videoUrl: env.VIDEO_URL || '', // ex.: https://video.realyz.com.br
    videoSecret: env.VIDEO_SECRET || '', // mesmo valor no MediaMTX (authHTTPAddress ...?k=)
    videoQuality: env.VIDEO_QUALITY || '720p', // qualidade padrão das lives (480p ou 720p economiza tráfego)
    turnUrl: env.TURN_URL || '', // ex.: turn:video.realyz.com.br:3478?transport=udp,turn:video.realyz.com.br:3478?transport=tcp
    turnSecret: env.TURN_SECRET || '', // mesmo valor do static-auth-secret do coturn
    // Administrador criado na primeira vez que o servidor sobe.
    adminUsername: env.ADMIN_USERNAME || 'admin',
    adminPassword: env.ADMIN_PASSWORD || '',
    analistaUsername: env.ANALISTA_USERNAME || 'analista',
    analistaPassword: env.ANALISTA_PASSWORD || '',
    // Biometria: chaves de criptografia ("1:<hex64>,2:<hex64>"), serviço de IA e limiares.
    biometricKeys: env.BIOMETRIA_KEYS || '',
    biometricServiceUrl: env.BIOMETRIA_SERVICE_URL || '',
    biometricMatchMin: num(env.BIOMETRIA_MATCH_MIN, 0.8),  // rosto x documento: 80% ou mais aprova
    biometricDupMin: num(env.BIOMETRIA_DUP_MIN, 0.8),
    biometricTimeoutMs: num(env.BIOMETRIA_TIMEOUT_MS, 15000),
    biometricVerifyMin: num(env.BIOMETRIA_VERIFY_MIN, 0.8),   // selfie x cadastro, na verificação do dia a dia
    biometricCheckTtlMin: num(env.BIOMETRIA_CHECK_TTL_MIN, 5), // a verificação vale 5 min para a ação
    biometricPeriodicHours: num(env.BIOMETRIA_PERIODIC_HOURS, 6), // entregador e motorista: a cada 6 h
    // Manutenção: backups, retenção e rotina diária.
    backupDir: resolve(ROOT, env.BACKUP_DIR || 'data/backups'),
    backupKeep: num(env.BACKUP_KEEP, 14),
    backupRemoteDir: env.BACKUP_REMOTE_DIR ? resolve(env.BACKUP_REMOTE_DIR) : '',
    maintenanceEnabled: bool(env.MAINTENANCE_ENABLED, true),
    maintenanceHours: num(env.MAINTENANCE_HOURS, 24),
    reviewMaxDays: num(env.BIOMETRIA_REVIEW_MAX_DAYS, 30),   // revisão parada além disso é recusada e as fotos apagadas
    auditKeepDays: num(env.AUDIT_KEEP_DAYS, 1825),
    // Guarda e limpeza de dados (src/privacidade.js).
    conversaLimiteMb: num(env.CONVERSA_LIMITE_MB, 500),     // fotos e vídeos por conversa particular
    canalMaxMsgs: num(env.CANAL_MAX_MSGS, 2000),            // mensagens por canal da Arena/Hub
    exclusaoDias: num(env.EXCLUSAO_DIAS, 30),               // prazo para desistir de excluir a conta
    acessoGuardaDias: num(env.ACESSO_GUARDA_DIAS, 183),     // registros de acesso: 6 meses (Marco Civil)
    fiscalGuardaAnos: num(env.FISCAL_GUARDA_ANOS, 5),       // dados fiscais de conta excluída           // trilha de auditoria: 5 anos
    // Módulo fiscal (src/fiscal). Desligado até ter CNPJ, certificado digital A1 e o contador conferir.
    fiscalAtivo: bool(env.FISCAL_ATIVO, false),
    fiscalAmbiente: num(env.FISCAL_AMBIENTE, 2), // 2 = produção restrita (testes), 1 = produção
    fiscalCnpj: env.FISCAL_CNPJ || '',
    fiscalIm: env.FISCAL_IM || '', // inscrição municipal em Passo Fundo
    fiscalMunicipio: env.FISCAL_MUNICIPIO || '4314100', // código IBGE de Passo Fundo
    fiscalRegime: env.FISCAL_REGIME || 'simples', // simples, presumido ou mei
    fiscalAnexo: env.FISCAL_ANEXO || 'fatorR', // fatorR = Anexo III ou V pela folha (intermediação); ou fixo: III, V
    fiscalFolha12m: num(env.FISCAL_FOLHA_12M, 0), // R$ de folha + pró-labore + encargos nos últimos 12 meses (fator R)
    fiscalIssPct: num(env.FISCAL_ISS_PCT, 5),
    fiscalCTribNac: env.FISCAL_CTRIBNAC || '100501', // item 10.05 da LC 116: intermediação
    fiscalCTribMun: env.FISCAL_CTRIBMUN || '',
    fiscalNbs: env.FISCAL_NBS || '',
    fiscalSerie: num(env.FISCAL_SERIE, 1),
    fiscalAgrupar: env.FISCAL_AGRUPAR || 'imediato', // imediato, diario ou mensal (uma nota por cliente)
    fiscalCertPem: env.FISCAL_CERT_PEM ? resolve(ROOT, env.FISCAL_CERT_PEM) : '',
    fiscalKeyPem: env.FISCAL_KEY_PEM ? resolve(ROOT, env.FISCAL_KEY_PEM) : '',
    // Nota automática do prestador (src/notaPrestador.js): o Realyz emite a NFS-e no CNPJ do MEI do prestador,
    // com o mesmo certificado A1 acima e a procuração eletrônica (código 00233) que o prestador dá ao Realyz.
    // Ligar só depois do teste na produção restrita (FISCAL_AMBIENTE=2). Não depende do FISCAL_ATIVO.
    notaPrestadorAtiva: bool(env.NOTA_PRESTADOR_ATIVA, false),
    notaPrestadorSerie: env.NOTA_PRESTADOR_SERIE || '900',
    // Venda de planos de internet (src/routes/internet.js): comissão por instalação ativada (o administrador pode
    // mudar por operadora) e quantos dias sem cancelar até a comissão ir para cobrança.
    internetComissaoCents: num(env.INTERNET_COMISSAO_CENTS, 8000),
    internetComissaoDias: num(env.INTERNET_COMISSAO_DIAS, 30),
    // Pix de verdade (depósitos): API Pix do Santander, conta do CNPJ do Realyz. Sem isso, vale TEST_DEPOSITS.
    pixProvider: env.PIX_PROVIDER || '', // 'santander'
    pixBaseUrl: (env.PIX_BASE_URL || 'https://trust-pix.santander.com.br').replace(/\/$/, ''),
    pixTokenUrl: env.PIX_TOKEN_URL || '',
    pixApiPath: env.PIX_API_PATH ?? '/api/v1',
    pixClientId: env.PIX_CLIENT_ID || '',
    pixClientSecret: env.PIX_CLIENT_SECRET || '',
    pixChave: env.PIX_CHAVE || '',
    // GetNet (src/pagamentos/getnet.js): Pix online pela conta de lojista. Chaves só aqui no .env.
    // GETNET_PIX=true troca o Pix do Santander pelo da GetNet nos depósitos e assinaturas.
    getnetClientId: env.GETNET_CLIENT_ID || '',
    getnetClientSecret: env.GETNET_CLIENT_SECRET || '',
    getnetSellerId: env.GETNET_SELLER_ID || '',
    getnetAmbiente: ['sandbox', 'homologacao', 'producao'].includes(env.GETNET_AMBIENTE) ? env.GETNET_AMBIENTE : '',
    getnetPix: bool(env.GETNET_PIX, false),
    getnetApi: ['v1', 'sep'].includes(env.GETNET_API) ? env.GETNET_API : 'v1', // a nova API da GetNet é a 'sep'
    getnetCanal: env.GETNET_CANAL || 'XX', // x-transaction-channel-entry da API sep
    getnetPixExpiraSeg: num(env.GETNET_PIX_EXPIRA_SEG, 900),
    // Pix manual (enquanto a API Pix do banco não está ligada): a chave da conta do Realyz aparece no app,
    // o cliente paga pelo banco dele e o administrador confirma o depósito no painel.
    pixChaveManual: env.PIX_CHAVE_MANUAL || '',
    // Vitrine de demonstração (exemplos marcados "Imagem ilustrativa"), trocada pelas empresas reais.
    demoVitrine: bool(env.DEMO_VITRINE, true),
    pixNomeManual: env.PIX_NOME_MANUAL || 'Realyz',
    pixExpiraSeg: num(env.PIX_EXPIRA_SEG, 3600),
    pixCertPem: resolve(ROOT, env.PIX_CERT_PEM || env.FISCAL_CERT_PEM || 'data/fiscal/certificado.pem'),
    pixKeyPem: resolve(ROOT, env.PIX_KEY_PEM || env.FISCAL_KEY_PEM || 'data/fiscal/chave.pem'),
    fiscalNfseUrl: env.FISCAL_NFSE_URL || '',
    fiscalIntervaloMin: num(env.FISCAL_INTERVALO_MIN, 5),
    fiscalCustosMensais: num(env.FISCAL_CUSTOS_MENSAIS, 0), // R$: servidor, biometria, contador... (para o resumo de lucro)
    fiscalRbt12Inicial: num(env.FISCAL_RBT12_INICIAL, 0), // R$ faturados fora do Realyz nos últimos 12 meses
    fiscalDestacarIbsCbs: bool(env.FISCAL_DESTACAR_IBS_CBS, false),
    nfeParceiroUrl: env.NFE_PARCEIRO_URL || '',
    nfeParceiroToken: env.NFE_PARCEIRO_TOKEN || '',
    ...overrides,
  };
  if (!cfg.jwtSecret) throw new Error('Defina JWT_SECRET no arquivo .env (o script de instalação gera um).');
  return cfg;
}
