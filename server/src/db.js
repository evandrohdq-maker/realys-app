// Banco de dados do Realyz: SQLite (um arquivo só, data/realys.db), embutido no Node.
// Para a fase de testes (dezenas de usuários) é rápido, simples de copiar e de fazer backup.
// Quando crescer, as mesmas tabelas passam para PostgreSQL.
// Dinheiro é guardado em CENTAVOS (número inteiro), nunca com vírgula, para não perder centavos.
import { semAcento, classificarPendentes } from './classificar.js';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const MIGRATIONS = [
  // 1: estrutura inicial
  `
  CREATE TABLE users (
    id TEXT PRIMARY KEY,
    kind TEXT NOT NULL CHECK (kind IN ('pessoa','empresa','sistema')),
    name TEXT NOT NULL,
    username TEXT NOT NULL UNIQUE,
    doc TEXT UNIQUE,              -- CPF (11 dígitos) ou CNPJ (14), só números
    email TEXT UNIQUE,
    phone TEXT,
    pass_hash TEXT,
    roles TEXT NOT NULL,          -- JSON: ["usuario","prestador"] / ["empresa","fornecedor","usuario"] / ["admin"]
    status TEXT NOT NULL DEFAULT 'ativo' CHECK (status IN ('ativo','bloqueado')),
    social_class TEXT,            -- classe do perfil social (artista, gamer...)
    about TEXT DEFAULT '',
    photo TEXT,
    privacy TEXT NOT NULL DEFAULT 'todos' CHECK (privacy IN ('todos','amigos','ninguem')),
    created_at INTEGER NOT NULL
  );

  CREATE TABLE sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    device TEXT,
    created_at INTEGER NOT NULL,
    last_used_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    revoked INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE wallets (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    balance INTEGER NOT NULL DEFAULT 0 CHECK (balance >= 0),            -- moeda Realyz (RLS), pode sacar
    gift_credits INTEGER NOT NULL DEFAULT 0 CHECK (gift_credits >= 0),  -- só compra no Realyz
    live_credits INTEGER NOT NULL DEFAULT 0 CHECK (live_credits >= 0)   -- vira RLS quando converte
  );

  -- Extrato: toda entrada e saída de dinheiro, em qualquer "bolso" da carteira.
  CREATE TABLE ledger (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    bucket TEXT NOT NULL CHECK (bucket IN ('saldo','presente','live')),
    amount INTEGER NOT NULL,      -- positivo entra, negativo sai
    cat TEXT NOT NULL,
    description TEXT NOT NULL,
    ref TEXT,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX ledger_user ON ledger(user_id, created_at DESC);

  CREATE TABLE deposits (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    amount INTEGER NOT NULL CHECK (amount > 0),
    method TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('pendente','confirmado','recusado')),
    created_at INTEGER NOT NULL,
    decided_at INTEGER
  );

  CREATE TABLE withdrawals (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    amount INTEGER NOT NULL CHECK (amount > 0),
    pix_key TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('pendente','pago','recusado')),
    created_at INTEGER NOT NULL,
    decided_at INTEGER
  );

  CREATE TABLE gifts (
    id TEXT PRIMARY KEY,
    from_id TEXT NOT NULL REFERENCES users(id),
    to_id TEXT NOT NULL REFERENCES users(id),
    amount INTEGER NOT NULL,
    fee INTEGER NOT NULL,
    occasion TEXT,
    message TEXT,
    as_company INTEGER NOT NULL DEFAULT 0,
    tip INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE companies (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL UNIQUE REFERENCES users(id),
    name TEXT NOT NULL,
    cnpj TEXT NOT NULL UNIQUE,
    segment TEXT DEFAULT '',
    about TEXT DEFAULT '',
    logo TEXT,
    address TEXT DEFAULT '',
    lat REAL, lng REAL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE products (
    id TEXT PRIMARY KEY,
    company_id TEXT NOT NULL REFERENCES companies(id),
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    category TEXT DEFAULT 'Vários',
    price INTEGER NOT NULL CHECK (price > 0),
    stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    photo TEXT,
    active INTEGER NOT NULL DEFAULT 1,
    sponsored INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX products_company ON products(company_id);

  CREATE TABLE orders (
    id TEXT PRIMARY KEY,
    buyer_id TEXT NOT NULL REFERENCES users(id),
    company_id TEXT NOT NULL REFERENCES companies(id),
    total INTEGER NOT NULL,
    from_gift INTEGER NOT NULL,
    from_wallet INTEGER NOT NULL,
    fee INTEGER NOT NULL DEFAULT 0,
    address TEXT DEFAULT '',
    status TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE order_items (
    order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id TEXT NOT NULL,
    name TEXT NOT NULL,
    price INTEGER NOT NULL,
    qty INTEGER NOT NULL CHECK (qty > 0)
  );

  CREATE TABLE posts (
    id TEXT PRIMARY KEY,
    author_id TEXT NOT NULL REFERENCES users(id),
    kind TEXT NOT NULL CHECK (kind IN ('post','story')),
    text TEXT DEFAULT '',
    media TEXT,
    visibility TEXT NOT NULL DEFAULT 'todos' CHECK (visibility IN ('todos','amigos')),
    flagged INTEGER NOT NULL DEFAULT 0,   -- marcado como informação falsa
    removed INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    expires_at INTEGER                    -- stories somem depois de 24 h
  );
  CREATE INDEX posts_created ON posts(created_at DESC);

  CREATE TABLE testimonials (
    id TEXT PRIMARY KEY,
    from_id TEXT NOT NULL REFERENCES users(id),
    to_id TEXT NOT NULL REFERENCES users(id),
    text TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('pendente','aceito','recusado')),
    created_at INTEGER NOT NULL
  );

  CREATE TABLE friends (
    a_id TEXT NOT NULL REFERENCES users(id),
    b_id TEXT NOT NULL REFERENCES users(id),
    status TEXT NOT NULL CHECK (status IN ('pendente','amigos')),
    requested_by TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (a_id, b_id)
  );

  CREATE TABLE messages (
    id TEXT PRIMARY KEY,
    from_id TEXT NOT NULL REFERENCES users(id),
    to_id TEXT NOT NULL REFERENCES users(id),
    text TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    read_at INTEGER
  );
  CREATE INDEX messages_pair ON messages(from_id, to_id, created_at);

  CREATE TABLE providers (
    user_id TEXT PRIMARY KEY REFERENCES users(id),
    service TEXT NOT NULL,          -- eletricista, motorista, motoboy, hotel...
    functions TEXT NOT NULL,        -- JSON: o que faz
    price INTEGER NOT NULL,
    price_unit TEXT NOT NULL,       -- hora, corrida, visita, diária...
    available INTEGER NOT NULL DEFAULT 0,
    lat REAL, lng REAL,
    vehicle TEXT,
    rating REAL NOT NULL DEFAULT 5,
    rating_count INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE service_calls (
    id TEXT PRIMARY KEY,
    client_id TEXT NOT NULL REFERENCES users(id),
    provider_id TEXT NOT NULL REFERENCES users(id),
    service TEXT NOT NULL,
    address TEXT DEFAULT '',
    when_text TEXT,
    status TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE ratings (
    id TEXT PRIMARY KEY,
    from_id TEXT NOT NULL REFERENCES users(id),
    target_kind TEXT NOT NULL CHECK (target_kind IN ('order','call')),
    target_id TEXT NOT NULL,
    stars INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5),
    comment TEXT DEFAULT '',
    created_at INTEGER NOT NULL,
    UNIQUE (from_id, target_kind, target_id)
  );

  CREATE TABLE lives (
    id TEXT PRIMARY KEY,
    host_id TEXT NOT NULL REFERENCES users(id),
    host_type TEXT NOT NULL,
    host_name TEXT NOT NULL,
    cat TEXT NOT NULL,
    title TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('ao_vivo','encerrada')),
    gifts_total INTEGER NOT NULL DEFAULT 0,
    started_at INTEGER NOT NULL,
    ended_at INTEGER
  );

  CREATE TABLE live_gifts (
    id TEXT PRIMARY KEY,
    live_id TEXT NOT NULL REFERENCES lives(id),
    from_id TEXT NOT NULL REFERENCES users(id),
    host_id TEXT NOT NULL REFERENCES users(id),
    gift TEXT NOT NULL,
    qty INTEGER NOT NULL,
    value INTEGER NOT NULL,
    fee INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE media (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL REFERENCES users(id),
    mime TEXT NOT NULL,
    size INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE reports (
    id TEXT PRIMARY KEY,
    from_id TEXT NOT NULL REFERENCES users(id),
    target_kind TEXT NOT NULL CHECK (target_kind IN ('post','user','product','live')),
    target_id TEXT NOT NULL,
    reason TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'aberta' CHECK (status IN ('aberta','procedente','improcedente')),
    created_at INTEGER NOT NULL,
    decided_at INTEGER
  );
  `,
  // 2: biometria (cadastro facial com documento) e trilha de auditoria da manutenção
  `
  CREATE TABLE biometria (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL UNIQUE REFERENCES users(id),
    status TEXT NOT NULL CHECK (status IN ('sem_consentimento','pendente','em_analise','aprovado','recusado','revogado')),
    consent_version TEXT,
    consent_at INTEGER,
    selfie_media TEXT,            -- foto do rosto (apagada depois da decisão)
    doc_media TEXT,               -- foto do documento (apagada depois da decisão)
    template TEXT,                -- vetor do rosto, CIFRADO (nunca em texto puro)
    template_kid TEXT,            -- número da chave usada no template
    checks TEXT,                  -- JSON: resultados (prova de vida, semelhança, duplicado)
    reason TEXT,
    submitted_at INTEGER,
    decided_at INTEGER,
    decided_by TEXT,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX biometria_status ON biometria(status);

  CREATE TABLE biometria_log (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    event TEXT NOT NULL,          -- consentimento, envio, decisao, revogacao, manutencao...
    detail TEXT DEFAULT '',
    created_at INTEGER NOT NULL
  );
  CREATE INDEX biometria_log_user ON biometria_log(user_id, created_at DESC);

  CREATE TABLE maintenance_runs (
    id TEXT PRIMARY KEY,
    job TEXT NOT NULL,
    result TEXT NOT NULL,         -- JSON com o que foi feito
    ok INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );
  `,
  // 3: seção do Mercado (não perecíveis, perecíveis, demais), escolhida pelo lojista
  `
  ALTER TABLE products ADD COLUMN secao TEXT CHECK (secao IN ('mercearia','hortifruti','acougue','frios','padaria','congelados','limpeza','bebidas','outros'));
  CREATE INDEX products_secao ON products(secao);
  `,
  // 4: verificação facial em cada serviço (aceite, finalização) e a cada 6 h para quem roda em transporte
  `
  ALTER TABLE biometria ADD COLUMN last_verified_at INTEGER;
  CREATE TABLE biometria_checks (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    purpose TEXT NOT NULL CHECK (purpose IN ('aceite','finalizacao','periodica')),
    call_id TEXT,
    created_at INTEGER NOT NULL,
    used_at INTEGER              -- cada verificação vale uma vez só
  );
  CREATE INDEX biometria_checks_user ON biometria_checks(user_id, purpose, created_at);
  `,
  // 5: aparelhos cadastrados com a biometria; checagem de aparelho novo; venda e saque com checagem
  `
  CREATE TABLE devices (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    device_key TEXT NOT NULL,      -- identificador do aparelho, guardado no celular
    name TEXT DEFAULT '',
    created_at INTEGER NOT NULL,
    last_seen_at INTEGER NOT NULL,
    UNIQUE (user_id, device_key)
  );

  CREATE TABLE aparelho_checks (   -- conferência do rosto para entrar em aparelho novo (vale 5 min, uma vez)
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    device_key TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    used_at INTEGER
  );

  CREATE TABLE biometria_checks_v2 (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    purpose TEXT NOT NULL CHECK (purpose IN ('aceite','finalizacao','periodica','venda','saque')),
    call_id TEXT,
    created_at INTEGER NOT NULL,
    used_at INTEGER
  );
  INSERT INTO biometria_checks_v2 SELECT * FROM biometria_checks;
  DROP TABLE biometria_checks;
  ALTER TABLE biometria_checks_v2 RENAME TO biometria_checks;
  CREATE INDEX biometria_checks_user ON biometria_checks(user_id, purpose, created_at);
  `,
  // 6: classe e subclasse do cardápio (comida), modos de atendimento (entrega, retirada no local) e maioridade
  `
  ALTER TABLE products ADD COLUMN classe TEXT;
  ALTER TABLE products ADD COLUMN subclasse TEXT;
  ALTER TABLE products ADD COLUMN modos TEXT;
  ALTER TABLE products ADD COLUMN maioridade INTEGER NOT NULL DEFAULT 0;
  CREATE INDEX products_classe ON products(classe, subclasse);
  `,
  // 7: o Realyz não aceita menores de 18 anos; a data de nascimento e a condição de maior ficam na conta
  `
  ALTER TABLE users ADD COLUMN nascimento TEXT;
  ALTER TABLE users ADD COLUMN maior_idade INTEGER NOT NULL DEFAULT 0;
  `,
  // 8: versão e data do aceite do termo de adesão (prova do consentimento; nova versão pede novo aceite)
  `
  ALTER TABLE users ADD COLUMN termos_versao TEXT;
  ALTER TABLE users ADD COLUMN termos_aceite_at INTEGER;
  `,
  // 9: carteira profissional (OAB, CRM, carteira funcional...) com as conferências feitas
  `
  CREATE TABLE credenciais (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    prof TEXT NOT NULL,
    numero TEXT NOT NULL,
    uf TEXT,
    orgao TEXT,
    gov INTEGER NOT NULL DEFAULT 0,
    discreto INTEGER NOT NULL DEFAULT 0, -- sigilo: a profissão não aparece no perfil público
    nome_confere INTEGER,
    rosto_semelhanca REAL,
    conselho_status TEXT,
    conselho_info TEXT,
    email_inst TEXT,
    email_hash TEXT,
    email_exp INTEGER,
    email_tentativas INTEGER NOT NULL DEFAULT 0,
    email_ok INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'em_analise' CHECK (status IN ('em_analise','aprovado','recusado')),
    recebe_casos INTEGER NOT NULL DEFAULT 0,
    motivo TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX credenciais_user ON credenciais(user_id);
  `,
  // 10: moderação de imagens (nudez): resultado da IA e fila de revisão humana
  `
  ALTER TABLE media ADD COLUMN uso TEXT NOT NULL DEFAULT 'publico';
  ALTER TABLE media ADD COLUMN moderacao TEXT NOT NULL DEFAULT 'liberado';
  ALTER TABLE media ADD COLUMN nudez REAL;
  CREATE INDEX media_moderacao ON media(moderacao);
  CREATE TABLE moderacao_log (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    kind TEXT NOT NULL, -- foto | video | live
    ref TEXT,
    nudez REAL,
    decisao TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX moderacao_log_user ON moderacao_log(user_id, created_at);
  `,
  // 11: central de segurança (alertas e pedidos), plantão dos servidores públicos e casos acompanhados
  `
  CREATE TABLE alertas (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id),
    kind TEXT NOT NULL CHECK (kind IN ('chave','coacao','perigo','denuncia','emergencia')),
    tipo TEXT,
    texto TEXT,
    onde TEXT,
    anon INTEGER NOT NULL DEFAULT 0,
    what TEXT,
    protocolo TEXT NOT NULL,
    lat REAL,
    lon REAL,
    endereco TEXT,
    status TEXT NOT NULL DEFAULT 'aberto' CHECK (status IN ('aberto','em_acompanhamento','atendido','falso')),
    avisado_id TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX alertas_status ON alertas(status, created_at);
  CREATE TABLE plantao (
    user_id TEXT PRIMARY KEY REFERENCES users(id),
    credencial_id TEXT NOT NULL,
    prof TEXT NOT NULL,
    lat REAL NOT NULL,
    lon REAL NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE casos_acomp (
    alerta_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    credencial_id TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (alerta_id, user_id)
  );
  ALTER TABLE users ADD COLUMN bloqueio_motivo TEXT;
  ALTER TABLE users ADD COLUMN saldo_retido INTEGER NOT NULL DEFAULT 0;
  `,
  // 12: conferência de documentos (QR Code nos PDFs de contratos e receitas)
  `
  CREATE TABLE documentos (
    codigo TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL REFERENCES users(id),
    hash TEXT NOT NULL,
    tipo TEXT NOT NULL,
    titulo TEXT NOT NULL,
    partes TEXT NOT NULL,
    coacao INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  `,
  // 13: módulo fiscal (receitas do Realyz, notas NFS-e e NF-e, configuração fiscal das lojas)
  `
  CREATE TABLE fiscal_receitas (
    id TEXT PRIMARY KEY,
    origem TEXT NOT NULL,           -- comissao_pedido, taxa_presente, taxa_live, taxa_protecao, taxa_visita, plano, anuncio, outro
    ref TEXT,                       -- pedido, presente, chamado... que gerou a receita
    tomador_id TEXT REFERENCES users(id),
    valor INTEGER NOT NULL CHECK (valor > 0),
    descricao TEXT NOT NULL,
    competencia TEXT NOT NULL,      -- AAAA-MM
    status TEXT NOT NULL,           -- pendente, agrupada, cancelada
    nota_id TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX fiscal_receitas_status ON fiscal_receitas(status, competencia);
  CREATE INDEX fiscal_receitas_ref ON fiscal_receitas(ref);

  CREATE TABLE fiscal_notas (
    id TEXT PRIMARY KEY,
    tipo TEXT NOT NULL CHECK (tipo IN ('nfse','nfe')),
    emitente TEXT NOT NULL,         -- 'realys' ou o id da loja (NF-e de produto)
    tomador_id TEXT REFERENCES users(id),
    ref TEXT,                       -- pedido (NF-e)
    serie INTEGER,
    numero INTEGER,
    competencia TEXT NOT NULL,
    valor INTEGER NOT NULL,
    imposto_estimado INTEGER,
    aliquota REAL,
    descricao TEXT NOT NULL,
    status TEXT NOT NULL,           -- fila, emitida, erro, cancelamento, cancelada
    tentativas INTEGER NOT NULL DEFAULT 0,
    erro TEXT,
    chave TEXT,
    id_dps TEXT,
    xml TEXT,
    link TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    emitida_em INTEGER,
    UNIQUE (tipo, emitente, serie, numero)
  );
  CREATE INDEX fiscal_notas_status ON fiscal_notas(status);
  CREATE INDEX fiscal_notas_tomador ON fiscal_notas(tomador_id, created_at DESC);

  CREATE TABLE fiscal_numeracao (
    serie INTEGER PRIMARY KEY,
    ultimo INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE fiscal_lojas (
    company_id TEXT PRIMARY KEY REFERENCES companies(id),
    emite_pelo_realys INTEGER NOT NULL DEFAULT 0,
    crt INTEGER NOT NULL DEFAULT 1, -- 1 Simples Nacional, 2 Simples com excesso, 3 regime normal
    uf TEXT NOT NULL DEFAULT 'RS',
    ie TEXT,
    updated_at INTEGER NOT NULL
  );
  ALTER TABLE products ADD COLUMN ncm TEXT;
  `,
  // 14: lives de jogos de celular: a live transmite a câmera ou a tela do celular
  `
  ALTER TABLE lives ADD COLUMN source TEXT NOT NULL DEFAULT 'camera';
  `,
  // 15: convites de chamada por link (Arena): quem não tem o app baixa, se cadastra e entra na sala
  `
  CREATE TABLE call_invites (
    code TEXT PRIMARY KEY,
    host_id TEXT NOT NULL REFERENCES users(id),
    sid TEXT NOT NULL,
    cid TEXT NOT NULL,
    server_name TEXT NOT NULL DEFAULT '',
    room_name TEXT NOT NULL DEFAULT '',
    uses INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );
  CREATE INDEX call_invites_host ON call_invites(host_id, created_at);
  `,
  // 16: streamers favoritos: quem favoritou e se quer o aviso quando ele entra ao vivo
  `
  CREATE TABLE streamer_favs (
    user_id TEXT NOT NULL REFERENCES users(id),
    host_id TEXT NOT NULL REFERENCES users(id),
    notify INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, host_id)
  );
  CREATE INDEX streamer_favs_host ON streamer_favs(host_id, notify);
  `,
  // 17: taxa de proteção Realyz (R$ 0,99 por compra, paga pelo cliente), guardada no pedido em que foi cobrada
  `
  ALTER TABLE orders ADD COLUMN protection INTEGER NOT NULL DEFAULT 0;
  `,
  // 18: taxa de visita dos serviços: o prestador define, o cliente paga ao pedir e o valor fica retido
  // até o cliente confirmar que a visita aconteceu (aí o Realyz fica com a parte dele e o resto vai ao prestador).
  `
  ALTER TABLE providers ADD COLUMN visit_fee INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE service_calls ADD COLUMN visit_fee INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE service_calls ADD COLUMN visit_from_gift INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE service_calls ADD COLUMN visit_state TEXT;
  ALTER TABLE service_calls ADD COLUMN problem TEXT DEFAULT '';
  ALTER TABLE service_calls ADD COLUMN ride_fee INTEGER NOT NULL DEFAULT 0;
  `,
  // 19: eventos e ingressos de verdade (empresa publica, cliente compra, portaria confere o código)
  `
  CREATE TABLE events (
    id TEXT PRIMARY KEY,
    company_id TEXT NOT NULL REFERENCES companies(id),
    title TEXT NOT NULL,
    detail TEXT DEFAULT '',
    when_text TEXT NOT NULL,
    starts_at INTEGER,
    place TEXT NOT NULL,
    city TEXT DEFAULT '',
    price INTEGER NOT NULL,
    capacity INTEGER NOT NULL,
    sold INTEGER NOT NULL DEFAULT 0,
    cover TEXT,
    status TEXT NOT NULL CHECK (status IN ('aberto','esgotado','encerrado')),
    created_at INTEGER NOT NULL
  );
  CREATE INDEX events_status ON events(status, starts_at);
  CREATE TABLE tickets (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    event_id TEXT NOT NULL REFERENCES events(id),
    buyer_id TEXT NOT NULL REFERENCES users(id),
    price INTEGER NOT NULL,
    fee INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL CHECK (status IN ('valido','usado','cancelado')),
    created_at INTEGER NOT NULL,
    used_at INTEGER
  );
  CREATE INDEX tickets_buyer ON tickets(buyer_id, created_at DESC);
  CREATE INDEX tickets_event ON tickets(event_id);
  `,
  // 20: músicas à venda (o artista recebe o valor dele; o Realyz soma R$ 0,99 por download)
  `
  CREATE TABLE tracks (
    id TEXT PRIMARY KEY,
    artist_id TEXT NOT NULL REFERENCES users(id),
    title TEXT NOT NULL,
    genre TEXT DEFAULT 'Outros',
    price INTEGER NOT NULL,
    url TEXT NOT NULL,
    cover TEXT,
    plays INTEGER NOT NULL DEFAULT 0,
    sales INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX tracks_active ON tracks(active, created_at DESC);
  CREATE TABLE track_sales (
    id TEXT PRIMARY KEY,
    track_id TEXT NOT NULL REFERENCES tracks(id),
    buyer_id TEXT NOT NULL REFERENCES users(id),
    price INTEGER NOT NULL,
    fee INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    UNIQUE (track_id, buyer_id)
  );
  `,
  // 21: depósito por Pix de verdade (cobrança no banco: txid, código copia e cola e validade)
  `
  ALTER TABLE deposits ADD COLUMN txid TEXT;
  ALTER TABLE deposits ADD COLUMN pix_copia TEXT;
  ALTER TABLE deposits ADD COLUMN expira_em INTEGER;
  CREATE INDEX deposits_txid ON deposits(txid);
  `,
  // 22: atendente IA (ficha da empresa, conversas atendidas pela IA, mensagens escritas pela IA)
  `
  CREATE TABLE ia_fichas (
    owner_id TEXT PRIMARY KEY REFERENCES users(id),
    ligado INTEGER NOT NULL DEFAULT 0,
    horario TEXT DEFAULT '',
    entrega TEXT DEFAULT '',
    pagamento TEXT DEFAULT '',
    politicas TEXT DEFAULT '',
    sobre TEXT DEFAULT '',
    tom TEXT DEFAULT '',
    faq TEXT,
    ia_negocia INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE ia_conversas (
    owner_id TEXT NOT NULL REFERENCES users(id),
    client_id TEXT NOT NULL REFERENCES users(id),
    estado TEXT NOT NULL CHECK (estado IN ('ia','humano')),
    etapa TEXT NOT NULL DEFAULT 'novo',
    motivo TEXT,
    resumo TEXT,
    ia_msgs INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (owner_id, client_id)
  );
  ALTER TABLE messages ADD COLUMN ia INTEGER NOT NULL DEFAULT 0;
  `,
  // 23: contratação de artistas (vitrine de shows, pedidos, conversa do pedido e divulgação)
  `
  CREATE TABLE artist_shows (
    user_id TEXT PRIMARY KEY REFERENCES users(id),
    ativo INTEGER NOT NULL DEFAULT 0,
    nome TEXT NOT NULL,
    genero TEXT DEFAULT '',
    cidade TEXT NOT NULL,
    frase TEXT DEFAULT '',
    pacotes TEXT NOT NULL,        -- JSON [{id, nome, duracao, valor (centavos), desc}]
    eventos TEXT NOT NULL DEFAULT '[]',
    atende TEXT NOT NULL,         -- JSON {modo: cidade|regiao|viaja, raioKm, porKm (centavos), hospedagem}
    dias_semana TEXT NOT NULL DEFAULT '[]',
    agenda_ate TEXT,
    bloqueados TEXT NOT NULL DEFAULT '[]',
    vitrine TEXT NOT NULL DEFAULT '[]',
    estrutura TEXT DEFAULT '',
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE show_pedidos (
    id TEXT PRIMARY KEY,
    artist_id TEXT NOT NULL REFERENCES users(id),
    client_id TEXT NOT NULL REFERENCES users(id),
    tipo TEXT NOT NULL CHECK (tipo IN ('contratacao','orcamento','contato')),
    status TEXT NOT NULL CHECK (status IN ('aguardando','proposta','confirmado','realizado','recusado','cancelado','conversa')),
    pacote TEXT,                  -- JSON do show escolhido
    data TEXT,                    -- AAAA-MM-DD
    hora TEXT DEFAULT '',
    evento TEXT DEFAULT '',
    local TEXT DEFAULT '',
    cidade TEXT DEFAULT '',
    publico INTEGER,
    valor INTEGER,                -- cachê (centavos)
    desloc INTEGER NOT NULL DEFAULT 0,
    pay_state TEXT CHECK (pay_state IN ('retida','liberada','devolvida')),
    from_gift INTEGER NOT NULL DEFAULT 0,
    divulga_artista INTEGER NOT NULL DEFAULT 0,
    divulga_cliente INTEGER NOT NULL DEFAULT 0,
    nota INTEGER,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX show_pedidos_artist ON show_pedidos(artist_id, status);
  CREATE INDEX show_pedidos_client ON show_pedidos(client_id, status);
  CREATE INDEX show_pedidos_data ON show_pedidos(artist_id, data);
  CREATE TABLE show_msgs (
    id TEXT PRIMARY KEY,
    pedido_id TEXT NOT NULL REFERENCES show_pedidos(id),
    from_id TEXT NOT NULL REFERENCES users(id),
    text TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX show_msgs_pedido ON show_msgs(pedido_id, created_at);
  `,
  // 24: notificações com o app fechado (código de cada aparelho no Firebase)
  `
  CREATE TABLE push_tokens (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    platform TEXT NOT NULL DEFAULT 'android',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX push_tokens_user ON push_tokens(user_id);
  `,
  // 25: perfil da conta (foto, capa, sobre, página, agenda, Estúdio...) guardado no servidor:
  // é o mesmo no app e no site, em qualquer aparelho.
  `
  CREATE TABLE user_dados (
    user_id TEXT PRIMARY KEY REFERENCES users(id),
    data TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );
  `,
  // 26: horário de trabalho do prestador: no horário ele fica disponível sozinho (mesmo com o app fechado).
  `
  ALTER TABLE providers ADD COLUMN horario TEXT;
  ALTER TABLE providers ADD COLUMN auto_horario INTEGER NOT NULL DEFAULT 0;
  `,
  // 27: Empregos: currículo (com o arquivo que a pessoa anexou), vagas, candidaturas e convites,
  // e o controle dos avisos de vaga (no máximo 1 por dia, ou 1 por semana para quem não tem currículo).
  `
  CREATE TABLE curriculos (
    user_id TEXT PRIMARY KEY REFERENCES users(id),
    dados TEXT NOT NULL,
    aberto INTEGER NOT NULL DEFAULT 1,
    arquivo_tipo TEXT,
    arquivo_nome TEXT,
    lat REAL, lng REAL,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE vagas (
    id TEXT PRIMARY KEY,
    empresa_id TEXT NOT NULL REFERENCES users(id),
    dados TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'aberta' CHECK (status IN ('aberta','fechada')),
    created_at INTEGER NOT NULL
  );
  CREATE INDEX vagas_status ON vagas(status, created_at);
  CREATE TABLE candidaturas (
    id TEXT PRIMARY KEY,
    vaga_id TEXT NOT NULL REFERENCES vagas(id),
    user_id TEXT NOT NULL REFERENCES users(id),
    origem TEXT NOT NULL CHECK (origem IN ('candidatou','convite')),
    status TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    UNIQUE (vaga_id, user_id)
  );
  CREATE INDEX candidaturas_user ON candidaturas(user_id);
  CREATE TABLE avisos_vaga (
    user_id TEXT PRIMARY KEY REFERENCES users(id),
    ultimo_at INTEGER NOT NULL
  );
  `,
  // 28: Central de entregas (pedido pronto → entregador mais perto, rota inteligente, código de
  // entrega), cargas para transportadoras (com propostas) e ofertas de fornecedores para empresas.
  `
  ALTER TABLE orders ADD COLUMN dest_lat REAL;
  ALTER TABLE orders ADD COLUMN dest_lng REAL;
  CREATE TABLE entregas (
    id TEXT PRIMARY KEY,
    tipo TEXT NOT NULL CHECK (tipo IN ('pedido','carga')),
    order_id TEXT,
    loja_id TEXT NOT NULL REFERENCES users(id),
    cliente_id TEXT REFERENCES users(id),
    coleta TEXT NOT NULL,
    destino TEXT NOT NULL,
    col_lat REAL, col_lng REAL, des_lat REAL, des_lng REAL,
    veiculo TEXT NOT NULL,
    descricao TEXT DEFAULT '',
    km REAL,
    valor INTEGER NOT NULL,
    taxa_pct INTEGER NOT NULL,
    codigo TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('aberta','aceita','coletada','entregue','cancelada')),
    entregador_id TEXT REFERENCES users(id),
    rota_com TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX entregas_status ON entregas(status, created_at);
  CREATE INDEX entregas_entregador ON entregas(entregador_id, status);
  CREATE TABLE entrega_propostas (
    id TEXT PRIMARY KEY,
    entrega_id TEXT NOT NULL REFERENCES entregas(id),
    transportador_id TEXT NOT NULL REFERENCES users(id),
    valor INTEGER NOT NULL,
    prazo TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'enviada',
    created_at INTEGER NOT NULL,
    UNIQUE (entrega_id, transportador_id)
  );
  CREATE TABLE ofertas_fornecedor (
    id TEXT PRIMARY KEY,
    fornecedor_id TEXT NOT NULL REFERENCES users(id),
    dados TEXT NOT NULL,
    lat REAL, lng REAL,
    status TEXT NOT NULL DEFAULT 'ativa',
    validade INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE pedidos_fornecedor (
    id TEXT PRIMARY KEY,
    oferta_id TEXT NOT NULL REFERENCES ofertas_fornecedor(id),
    fornecedor_id TEXT NOT NULL REFERENCES users(id),
    comprador_id TEXT NOT NULL REFERENCES users(id),
    qtd REAL NOT NULL,
    total INTEGER NOT NULL,
    taxa INTEGER NOT NULL,
    status TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE avisos_oferta (
    user_id TEXT PRIMARY KEY REFERENCES users(id),
    ultimo_at INTEGER NOT NULL
  );
  `,  // 29: curtidas e comentários dos posts (contas reais).
  `
  CREATE TABLE post_likes (
    post_id TEXT NOT NULL REFERENCES posts(id),
    user_id TEXT NOT NULL REFERENCES users(id),
    created_at INTEGER NOT NULL,
    PRIMARY KEY (post_id, user_id)
  );
  CREATE TABLE post_comments (
    id TEXT PRIMARY KEY,
    post_id TEXT NOT NULL REFERENCES posts(id),
    user_id TEXT NOT NULL REFERENCES users(id),
    text TEXT NOT NULL,
    removed INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX post_comments_post ON post_comments(post_id, created_at);
  `,
  // 30: outras profissões do prestador (além da principal, que vem do perfil). Aparece também nelas.
  `
  ALTER TABLE providers ADD COLUMN outros TEXT NOT NULL DEFAULT '[]';
  `,
  // 31: conhecimento das profissões (como trabalha, o que faz, como cobra, onde atende, exigências e MEI).
  `
  CREATE TABLE profissoes (
    key TEXT PRIMARY KEY,
    nome TEXT NOT NULL,
    classe TEXT NOT NULL,
    como TEXT NOT NULL,
    funcoes TEXT NOT NULL,
    cobra TEXT NOT NULL,
    atende TEXT NOT NULL,
    exige TEXT,
    mei_cnae TEXT,
    mei_ocupacao TEXT,
    pode_mei INTEGER,           -- 1 pode, 0 não pode (profissão regulamentada), NULL conferir no portal
    palavras TEXT NOT NULL DEFAULT '[]',
    updated_at INTEGER NOT NULL
  );
  `,
  // 32: parâmetros que se atualizam sozinhos (ex.: valores do MEI a partir do salário mínimo oficial).
  `
  CREATE TABLE parametros (
    chave TEXT PRIMARY KEY,
    valor TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );
  `,
  // 33: quem abre o perfil de quem (vira sugestão de amizade e opção no Enviar; nunca é mostrado como "viu seu perfil").
  `
  CREATE TABLE profile_views (
    viewer_id TEXT NOT NULL REFERENCES users(id),
    owner_id TEXT NOT NULL REFERENCES users(id),
    vezes INTEGER NOT NULL DEFAULT 1,
    ultimo_at INTEGER NOT NULL,
    PRIMARY KEY (viewer_id, owner_id)
  );
  CREATE INDEX profile_views_owner ON profile_views(owner_id, ultimo_at DESC);
  `,
  // 34: indicação de produto (quem divulgou ganha quando o pedido é entregue) e o bônus opcional da loja.
  `
  ALTER TABLE orders ADD COLUMN ref_id TEXT;
  ALTER TABLE orders ADD COLUMN ref_extra_pct INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE orders ADD COLUMN ref_pago INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE companies ADD COLUMN indicacao_extra_pct INTEGER NOT NULL DEFAULT 0;
  `,
  // 35: Turbinar (impulsionar um Reel, story ou post para ganhar seguidores ou cliques no produto).
  // gasto_mc em milésimos de centavo (uma visualização custa frações de centavo).
  `
  CREATE TABLE turbinar (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    alvo TEXT NOT NULL,
    alvo_tipo TEXT NOT NULL,
    objetivo TEXT NOT NULL,
    por_dia INTEGER NOT NULL,
    dias INTEGER NOT NULL,
    total INTEGER NOT NULL,
    cpm INTEGER NOT NULL,
    cpc INTEGER NOT NULL,
    gasto_mc INTEGER NOT NULL DEFAULT 0,
    views INTEGER NOT NULL DEFAULT 0,
    cliques INTEGER NOT NULL DEFAULT 0,
    seguidores INTEGER NOT NULL DEFAULT 0,
    devolvido INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'ativo',
    created_at INTEGER NOT NULL,
    ends_at INTEGER NOT NULL
  );
  CREATE INDEX turbinar_user ON turbinar(user_id, created_at DESC);
  CREATE INDEX turbinar_ativo ON turbinar(status, ends_at);
  CREATE TABLE turbinar_eventos (
    boost_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    tipo TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (boost_id, user_id, tipo)
  );
  `,
  // Contas de teste (criadas pelo administrador, sem CPF, marcadas como "Teste"): src/contasTeste.js
  `
  ALTER TABLE users ADD COLUMN teste INTEGER NOT NULL DEFAULT 0;
  `,
  // Cor de fundo do story só de texto (antes se perdia ao voltar do servidor).
  `
  ALTER TABLE posts ADD COLUMN bg TEXT;
  `,
  // Conversa completa: foto, vídeo e áudio nas mensagens.
  `
  ALTER TABLE messages ADD COLUMN media TEXT;
  ALTER TABLE messages ADD COLUMN media_type TEXT;
  `,
  // Esqueci a senha: código de 6 números por e-mail (só o resumo do código fica guardado).
  `
  ALTER TABLE users ADD COLUMN reset_hash TEXT;
  ALTER TABLE users ADD COLUMN reset_exp INTEGER;
  ALTER TABLE users ADD COLUMN reset_tentativas INTEGER NOT NULL DEFAULT 0;
  `,
  // Confirmação do e-mail: código de 6 números enviado no cadastro (e quando a pessoa pedir de novo).
  `
  ALTER TABLE users ADD COLUMN email_ok INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE users ADD COLUMN email_cod_hash TEXT;
  ALTER TABLE users ADD COLUMN email_cod_exp INTEGER;
  ALTER TABLE users ADD COLUMN email_cod_tent INTEGER NOT NULL DEFAULT 0;
  -- Trocou a senha pelo "Esqueci a senha": precisa confirmar o rosto de novo para comprar e contratar.
  ALTER TABLE users ADD COLUMN rosto_pendente INTEGER NOT NULL DEFAULT 0;
  -- Conta sem biometria: 7 dias para navegar; depois, só com a biometria feita. Quem já existia ganha
  -- 7 dias a contar desta atualização (ninguém é travado de surpresa).
  ALTER TABLE users ADD COLUMN prazo_bio INTEGER;
  UPDATE users SET prazo_bio = CAST(strftime('%s','now') AS INTEGER) * 1000 + 7 * 86400000;
  `,
  // Verificação em duas etapas (Google Authenticator). O segredo fica lacrado com a chave do servidor.
  `
  ALTER TABLE users ADD COLUMN totp_on INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE users ADD COLUMN totp_segredo TEXT;
  ALTER TABLE users ADD COLUMN totp_novo TEXT;
  `,
  // Empresa: o titular (quem abriu o CNPJ) faz a biometria com o documento dele.
  `
  ALTER TABLE users ADD COLUMN titular_nome TEXT;
  ALTER TABLE users ADD COLUMN titular_cpf TEXT;
  `,
  // Perfil profissional (prestador e empresa), como as páginas de empresa das redes grandes: não é
  // contato. As pessoas seguem, curtem o perfil e deixam depoimento; comprar e contratar é pela vitrine.
  `
  CREATE TABLE IF NOT EXISTS follows (
    follower_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    target_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (follower_id, target_id)
  );
  CREATE INDEX IF NOT EXISTS follows_target ON follows(target_id);
  CREATE TABLE IF NOT EXISTS profile_likes (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    target_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, target_id)
  );
  `,
  // Perfis de trabalho com CNPJ (prestador, artista, loja) dentro da conta da pessoa.
  `
  CREATE TABLE IF NOT EXISTS perfis_trabalho (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tipo TEXT NOT NULL,
    cnpj TEXT NOT NULL,
    nome TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'ativo',
    created_at INTEGER NOT NULL,
    UNIQUE (owner_id, tipo)
  );
  CREATE INDEX IF NOT EXISTS perfis_trabalho_cnpj ON perfis_trabalho(cnpj);
  -- Empresa: o titular criou o perfil social dele (aparece o botão para trocar empresa ⇄ social).
  ALTER TABLE users ADD COLUMN social_titular INTEGER NOT NULL DEFAULT 0;
  `,
  // Realyz nativo de IA: planos (Grátis, Realyz, Pro), proteção automática contra golpe e fake news
  // (o robô abre denúncia na mesma fila do administrador) e o registro de buscas do painel de inteligência.
  `
  CREATE TABLE IF NOT EXISTS planos_conta (
    owner_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    plano TEXT NOT NULL CHECK (plano IN ('gratis','realyz','pro')),
    ciclo TEXT NOT NULL DEFAULT 'mensal' CHECK (ciclo IN ('mensal','anual')),
    status TEXT NOT NULL CHECK (status IN ('aguardando_pagamento','ativo','cancelado')),
    desde INTEGER,
    ate INTEGER,
    pedido_em INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  ALTER TABLE reports ADD COLUMN origem TEXT NOT NULL DEFAULT 'pessoa';
  ALTER TABLE reports ADD COLUMN pontos INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE reports ADD COLUMN parecer TEXT;
  ALTER TABLE reports ADD COLUMN tipo TEXT;
  CREATE INDEX IF NOT EXISTS reports_alvo ON reports(target_kind, target_id, status);
  CREATE TABLE IF NOT EXISTS buscas (
    termo TEXT NOT NULL,
    onde TEXT NOT NULL,
    resultados INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS buscas_quando ON buscas(created_at);
  `,
  `
  -- Suporte: chamados entre o usuário e a equipe do Realyz (antes ficavam só no celular).
  CREATE TABLE IF NOT EXISTS suporte_chamados (
    id TEXT PRIMARY KEY,
    n INTEGER NOT NULL,
    user_id TEXT NOT NULL REFERENCES users(id),
    topic TEXT NOT NULL,
    urgent INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL CHECK (status IN ('aberto','respondido','resolvido')),
    lotus_tried INTEGER NOT NULL DEFAULT 0,
    rating INTEGER,
    unread_user INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS suporte_user ON suporte_chamados(user_id, updated_at DESC);
  CREATE TABLE IF NOT EXISTS suporte_msgs (
    id TEXT PRIMARY KEY,
    chamado_id TEXT NOT NULL REFERENCES suporte_chamados(id),
    autor TEXT NOT NULL CHECK (autor IN ('user','team','system')),
    by_name TEXT,
    text TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS suporte_msgs_chamado ON suporte_msgs(chamado_id, created_at);
  `,
  `
  -- Date+: assinatura guardada no servidor (antes só no celular). until = até quando vale.
  CREATE TABLE IF NOT EXISTS date_subs (
    user_id TEXT PRIMARY KEY REFERENCES users(id),
    plan_id TEXT NOT NULL,
    started_at INTEGER NOT NULL,
    until INTEGER NOT NULL,
    renew INTEGER NOT NULL DEFAULT 1,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS date_sub_log (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    plan_id TEXT NOT NULL,
    price INTEGER NOT NULL,
    started_at INTEGER NOT NULL,
    until INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );
  `,
  `
  -- Primeira tele grátis paga pelo Realyz (custo de marketing), contada no servidor com orçamento por mês.
  CREATE TABLE IF NOT EXISTS tele_gratis (
    id TEXT PRIMARY KEY,
    mes TEXT NOT NULL,
    user_id TEXT NOT NULL REFERENCES users(id),
    order_id TEXT NOT NULL,
    valor INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE UNIQUE INDEX IF NOT EXISTS tele_gratis_user ON tele_gratis(user_id);
  CREATE INDEX IF NOT EXISTS tele_gratis_mes ON tele_gratis(mes);
  `,
  `
  -- Plano da loja (Shop e Food): escolhido ao aceitar o primeiro pedido; 1º mês grátis; depois o servidor
  -- cobra da carteira da loja quando vence (mensal ou anual). paid_until = até quando está pago.
  CREATE TABLE IF NOT EXISTS loja_planos (
    company_id TEXT PRIMARY KEY REFERENCES companies(id),
    plan TEXT NOT NULL CHECK (plan IN ('mensal','anual')),
    since INTEGER NOT NULL,
    paid_until INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'ok' CHECK (status IN ('ok','atrasado')),
    updated_at INTEGER NOT NULL
  );
  `,
  `
  -- Rádios e TVs (Stream) cadastradas pelas pessoas/empresas: ficam no servidor (logo e capa inclusive),
  -- aparecem para todos e quem segue recebe o aviso quando a estação entra ao vivo.
  -- Backup da conta: o que o app guarda no aparelho (CRM, músicas, shows, favoritos, carrinho...) tem uma
  -- cópia aqui, uma linha por parte (chave). O aparelho continua sendo o principal; o servidor só guarda
  -- para a pessoa ver o mesmo no celular, no site e num aparelho novo. Só o dono lê.
  CREATE TABLE IF NOT EXISTS user_backup (
    user_id TEXT NOT NULL REFERENCES users(id),
    chave TEXT NOT NULL,
    data TEXT NOT NULL,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, chave)
  );
  CREATE TABLE IF NOT EXISTS estacoes (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL REFERENCES users(id),
    kind TEXT NOT NULL CHECK (kind IN ('radio','tv')),
    name TEXT NOT NULL,
    url TEXT NOT NULL,
    genre TEXT,
    city TEXT,
    cat TEXT,
    emoji TEXT,
    logo TEXT,
    cover TEXT,
    status TEXT NOT NULL DEFAULT 'ativa',
    aovivo_at INTEGER,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS estacoes_kind ON estacoes(kind, status);
  CREATE TABLE IF NOT EXISTS estacao_follows (
    estacao_id TEXT NOT NULL REFERENCES estacoes(id),
    user_id TEXT NOT NULL REFERENCES users(id),
    created_at INTEGER NOT NULL,
    PRIMARY KEY (estacao_id, user_id)
  );
  `,
  `
  -- CRM de verdade: cada cliente que conversa ou compra com a empresa/prestador vira um atendimento.
  -- data = o atendimento no mesmo formato do app (etapa, notas, linha do tempo, conversa...).
  CREATE TABLE IF NOT EXISTS crm_leads (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL REFERENCES users(id),
    client_id TEXT NOT NULL REFERENCES users(id),
    board TEXT NOT NULL,
    data TEXT NOT NULL,
    follow_up INTEGER,
    follow_up_avisado INTEGER,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE UNIQUE INDEX IF NOT EXISTS crm_par ON crm_leads(owner_id, client_id);
  CREATE INDEX IF NOT EXISTS crm_follow ON crm_leads(follow_up) WHERE follow_up IS NOT NULL;
  `,
  `
  -- Negócios (imóveis, veículos e máquinas) de verdade: anúncios, interessados e plano do anunciante.
  CREATE TABLE IF NOT EXISTS neg_ads (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL REFERENCES users(id),
    kind TEXT NOT NULL,
    title TEXT NOT NULL,
    price_text TEXT NOT NULL,
    place TEXT,
    detail TEXT,
    photos TEXT,
    status TEXT NOT NULL DEFAULT 'ativo',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS neg_ads_kind ON neg_ads(kind, status, created_at DESC);
  CREATE TABLE IF NOT EXISTS neg_leads (
    id TEXT PRIMARY KEY,
    ad_id TEXT NOT NULL REFERENCES neg_ads(id),
    user_id TEXT NOT NULL REFERENCES users(id),
    status TEXT NOT NULL CHECK (status IN ('aguardando','liberado')),
    paid INTEGER NOT NULL DEFAULT 0,
    unlocked_at INTEGER,
    refunded INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );
  CREATE UNIQUE INDEX IF NOT EXISTS neg_leads_par ON neg_leads(ad_id, user_id);
  CREATE TABLE IF NOT EXISTS neg_planos (
    user_id TEXT PRIMARY KEY REFERENCES users(id),
    plan_id TEXT NOT NULL,
    paid_until INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'ok',
    updated_at INTEGER NOT NULL
  );
  `,
  `
  -- Posts da página da rádio/TV (o dono publica o link e os recados; quem segue recebe o aviso).
  CREATE TABLE IF NOT EXISTS estacao_posts (
    id TEXT PRIMARY KEY,
    estacao_id TEXT NOT NULL REFERENCES estacoes(id),
    text TEXT NOT NULL,
    removed INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS estacao_posts_est ON estacao_posts(estacao_id, created_at DESC);
  `,
  `
  -- Conversa em grupo (amigos): o grupo, quem participa e as mensagens.
  CREATE TABLE IF NOT EXISTS grupos (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    owner_id TEXT NOT NULL REFERENCES users(id),
    photo TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS grupo_membros (
    grupo_id TEXT NOT NULL REFERENCES grupos(id),
    user_id TEXT NOT NULL REFERENCES users(id),
    admin INTEGER NOT NULL DEFAULT 0,
    lido_at INTEGER NOT NULL DEFAULT 0,
    joined_at INTEGER NOT NULL,
    PRIMARY KEY (grupo_id, user_id)
  );
  CREATE INDEX IF NOT EXISTS grupo_membros_user ON grupo_membros(user_id);
  CREATE TABLE IF NOT EXISTS grupo_msgs (
    id TEXT PRIMARY KEY,
    grupo_id TEXT NOT NULL REFERENCES grupos(id),
    from_id TEXT REFERENCES users(id),
    text TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS grupo_msgs_g ON grupo_msgs(grupo_id, created_at);
  `,
  // Páginas dos usuários no servidor (todos veem e seguem), posts de página com música,
  // "Publicar como" (curtir, comentar e mandar depoimento como página), respostas e curtidas nos
  // comentários, e depoimentos para páginas.
  `
  CREATE TABLE paginas (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL REFERENCES users(id),
    name TEXT NOT NULL,
    handle TEXT NOT NULL UNIQUE,
    about TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL DEFAULT 'outros',
    cover TEXT,
    photo TEXT,
    style TEXT NOT NULL DEFAULT '{}',
    anon INTEGER NOT NULL DEFAULT 0,
    removed INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    paga INTEGER NOT NULL DEFAULT 0,            -- 0 = a página gratuita da conta; 1 = mensalidade
    pago_ate INTEGER,                            -- mensalidade paga até (página paga)
    plano_status TEXT NOT NULL DEFAULT 'ok'      -- 'ok' ou 'atrasado' (sem saldo no vencimento)
  );
  CREATE INDEX paginas_owner ON paginas(owner_id);
  CREATE TABLE pagina_seguidores (
    pagina_id TEXT NOT NULL REFERENCES paginas(id),
    user_id TEXT NOT NULL REFERENCES users(id),
    created_at INTEGER NOT NULL,
    PRIMARY KEY (pagina_id, user_id)
  );
  CREATE INDEX pagina_seguidores_user ON pagina_seguidores(user_id);
  ALTER TABLE posts ADD COLUMN pagina_id TEXT;
  ALTER TABLE posts ADD COLUMN musica TEXT;
  CREATE INDEX posts_pagina ON posts(pagina_id, created_at DESC);
  CREATE TABLE post_likes_pagina (
    post_id TEXT NOT NULL REFERENCES posts(id),
    pagina_id TEXT NOT NULL REFERENCES paginas(id),
    created_at INTEGER NOT NULL,
    PRIMARY KEY (post_id, pagina_id)
  );
  ALTER TABLE post_comments ADD COLUMN pagina_id TEXT;
  ALTER TABLE post_comments ADD COLUMN parent_id TEXT;
  CREATE TABLE comment_likes (
    comment_id TEXT NOT NULL REFERENCES post_comments(id),
    actor TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (comment_id, actor)
  );
  ALTER TABLE testimonials ADD COLUMN from_pagina_id TEXT;
  ALTER TABLE testimonials ADD COLUMN to_pagina_id TEXT;
  `,
  // Editor de vídeo: assinatura (1º mês grátis), fila de vídeos gerados no servidor e gravação das
  // lives para tirar cortes.
  `
  CREATE TABLE edicao_planos (
    user_id TEXT PRIMARY KEY REFERENCES users(id),
    gratis_ate INTEGER NOT NULL,
    pago_ate INTEGER,
    renova INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE edicao_jobs (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    status TEXT NOT NULL CHECK (status IN ('fila','processando','pronto','erro')),
    receita TEXT NOT NULL,
    duracao REAL,
    titulo TEXT,
    pct INTEGER NOT NULL DEFAULT 0,
    media_url TEXT,
    capa_url TEXT,
    erro TEXT,
    created_at INTEGER NOT NULL,
    started_at INTEGER,
    done_at INTEGER
  );
  CREATE INDEX edicao_jobs_user ON edicao_jobs(user_id, created_at DESC);
  CREATE INDEX edicao_jobs_status ON edicao_jobs(status, created_at);
  CREATE TABLE live_gravacoes (
    id TEXT PRIMARY KEY,
    live_id TEXT NOT NULL REFERENCES lives(id),
    user_id TEXT NOT NULL REFERENCES users(id),
    status TEXT NOT NULL CHECK (status IN ('gravando','pronta','erro','apagada')),
    media_url TEXT,
    duracao REAL,
    titulo TEXT,
    started_at INTEGER NOT NULL,
    ended_at INTEGER,
    expires_at INTEGER
  );
  CREATE INDEX live_gravacoes_user ON live_gravacoes(user_id, started_at DESC);
  `,
  // Hub de Negócios e Arena Gamer no servidor: cada cliente tem o seu espaço. O público só vê o que o
  // dono deixa visível (Recepção da empresa / servidor aberto); salas de atendimento, reuniões e chamadas
  // privadas só para quem foi chamado ou convidado; canais da equipe só para a equipe.
  `
  CREATE TABLE espacos (
    id TEXT PRIMARY KEY,
    kind TEXT NOT NULL CHECK (kind IN ('hub','arena')),
    owner_id TEXT NOT NULL REFERENCES users(id),
    name TEXT NOT NULL,
    emoji TEXT NOT NULL DEFAULT '💼',
    tint TEXT,
    tipo TEXT,
    city TEXT,
    codigo TEXT NOT NULL UNIQUE,
    visivel INTEGER NOT NULL DEFAULT 1,
    senha TEXT,
    max INTEGER NOT NULL DEFAULT 0,
    moderada INTEGER NOT NULL DEFAULT 0,
    painel TEXT,
    aberto INTEGER NOT NULL DEFAULT 1,
    horario TEXT,
    plano TEXT NOT NULL DEFAULT 'gratis',
    plano_ate INTEGER,
    plano_renova INTEGER NOT NULL DEFAULT 0,
    removed INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX espacos_kind ON espacos(kind, removed);
  CREATE TABLE espaco_membros (
    espaco_id TEXT NOT NULL REFERENCES espacos(id),
    user_id TEXT NOT NULL REFERENCES users(id),
    cargo TEXT NOT NULL CHECK (cargo IN ('dono','admin','mod','equipe','membro')),
    silenciado INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (espaco_id, user_id)
  );
  CREATE INDEX espaco_membros_user ON espaco_membros(user_id);
  CREATE TABLE espaco_banidos (
    espaco_id TEXT NOT NULL REFERENCES espacos(id),
    user_id TEXT NOT NULL REFERENCES users(id),
    PRIMARY KEY (espaco_id, user_id)
  );
  CREATE TABLE espaco_canais (
    id TEXT PRIMARY KEY,
    espaco_id TEXT NOT NULL REFERENCES espacos(id),
    kind TEXT NOT NULL CHECK (kind IN ('texto','voz')),
    name TEXT NOT NULL,
    so_equipe INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE canal_msgs (
    id TEXT PRIMARY KEY,
    canal_id TEXT NOT NULL REFERENCES espaco_canais(id),
    user_id TEXT NOT NULL REFERENCES users(id),
    text TEXT NOT NULL,
    reacoes TEXT,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX canal_msgs_canal ON canal_msgs(canal_id, created_at);
  CREATE TABLE hub_fila (
    id TEXT PRIMARY KEY,
    espaco_id TEXT NOT NULL REFERENCES espacos(id),
    client_id TEXT NOT NULL REFERENCES users(id),
    motivo TEXT,
    note TEXT,
    status TEXT NOT NULL CHECK (status IN ('espera','chamado','saiu')),
    created_at INTEGER NOT NULL
  );
  CREATE INDEX hub_fila_espaco ON hub_fila(espaco_id, status, created_at);
  CREATE TABLE salas_privadas (
    id TEXT PRIMARY KEY,
    espaco_id TEXT NOT NULL REFERENCES espacos(id),
    kind TEXT NOT NULL CHECK (kind IN ('atendimento','reuniao','voz')),
    name TEXT NOT NULL,
    created_by TEXT NOT NULL REFERENCES users(id),
    client_id TEXT,
    motivo TEXT,
    tela_por TEXT,
    created_at INTEGER NOT NULL,
    ended_at INTEGER
  );
  CREATE TABLE sala_acessos (
    sala_id TEXT NOT NULL REFERENCES salas_privadas(id),
    user_id TEXT NOT NULL REFERENCES users(id),
    PRIMARY KEY (sala_id, user_id)
  );
  CREATE INDEX sala_acessos_user ON sala_acessos(user_id);
  CREATE TABLE sala_convites (
    token TEXT PRIMARY KEY,
    sala_id TEXT NOT NULL REFERENCES salas_privadas(id),
    created_by TEXT NOT NULL,
    expires_at INTEGER NOT NULL
  );
  CREATE TABLE sala_chat (
    id TEXT PRIMARY KEY,
    sala_id TEXT NOT NULL REFERENCES salas_privadas(id),
    user_id TEXT NOT NULL REFERENCES users(id),
    kind TEXT NOT NULL,
    text TEXT NOT NULL,
    valor INTEGER,
    aceito INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX sala_chat_sala ON sala_chat(sala_id, created_at);
  `,
  // Cliente fiel: o prestador escolhe um preço de visita para quem já fez serviço com ele pelo Realyz.
  // A taxa do Realyz continua calculada sobre o preço cheio da visita.
  `
  ALTER TABLE providers ADD COLUMN visit_fee_fiel INTEGER;
  ALTER TABLE service_calls ADD COLUMN visit_fee_cheia INTEGER;
  ALTER TABLE service_calls ADD COLUMN fiel INTEGER NOT NULL DEFAULT 0;
  CREATE INDEX IF NOT EXISTS service_calls_par ON service_calls(client_id, provider_id, status);
  `,
  // Grupos de página (até 1000 pessoas, com moderação): a página explica propostas, estratégias e
  // cursos. Modo da conversa, moderadores, mensagens aguardando aprovação, silenciar e convites.
  `
  ALTER TABLE grupos ADD COLUMN pagina_id TEXT;
  ALTER TABLE grupos ADD COLUMN modo TEXT NOT NULL DEFAULT 'livre';
  ALTER TABLE grupos ADD COLUMN descricao TEXT;
  ALTER TABLE grupo_membros ADD COLUMN silenciado_ate INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE grupo_msgs ADD COLUMN status TEXT NOT NULL DEFAULT 'ok';
  CREATE INDEX IF NOT EXISTS grupos_pagina ON grupos(pagina_id);
  CREATE INDEX IF NOT EXISTS grupo_msgs_status ON grupo_msgs(grupo_id, status);
  CREATE TABLE IF NOT EXISTS grupo_convites (
    grupo_id TEXT NOT NULL REFERENCES grupos(id),
    user_id TEXT NOT NULL REFERENCES users(id),
    by_id TEXT NOT NULL REFERENCES users(id),
    created_at INTEGER NOT NULL,
    PRIMARY KEY (grupo_id, user_id)
  );
  CREATE INDEX IF NOT EXISTS grupo_convites_user ON grupo_convites(user_id);
  `,
  // Sinais da conversa (pétalas da Lotus): entregue no aparelho de quem recebe, e o código que o
  // celular dá para a mensagem (mandar duas vezes a mesma, ex.: da fila sem internet, não duplica).
  `
  ALTER TABLE messages ADD COLUMN delivered_at INTEGER;
  ALTER TABLE messages ADD COLUMN client_id TEXT;
  UPDATE messages SET delivered_at = read_at WHERE read_at IS NOT NULL;
  CREATE UNIQUE INDEX IF NOT EXISTS messages_client ON messages(from_id, client_id) WHERE client_id IS NOT NULL;
  CREATE INDEX IF NOT EXISTS messages_entrega ON messages(to_id, delivered_at);
  `,
  // Recibo de entrega: o aparelho que já sabe avisar "a notificação da mensagem chegou" (2ª pétala
  // mesmo com o app fechado, como no WhatsApp). Aparelho com app antigo continua 0.
  `
  ALTER TABLE push_tokens ADD COLUMN recibo INTEGER NOT NULL DEFAULT 0;
  `,
  // Pioneiros do piloto (site: Seja Pioneiro / Seja Entregador Pioneiro): src/routes/pioneiros.js
  `
  CREATE TABLE IF NOT EXISTS pioneiros (
    id TEXT PRIMARY KEY,
    area TEXT NOT NULL,
    nome TEXT NOT NULL,
    responsavel TEXT NOT NULL,
    cnpj TEXT,
    whatsapp TEXT NOT NULL,
    email TEXT,
    vendedor TEXT,
    obs TEXT,
    status TEXT NOT NULL DEFAULT 'novo',
    numero INTEGER,
    aceite_em INTEGER,
    aceite_texto TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE UNIQUE INDEX IF NOT EXISTS pioneiros_cnpj ON pioneiros(cnpj) WHERE cnpj IS NOT NULL AND cnpj <> '';
  CREATE UNIQUE INDEX IF NOT EXISTS pioneiros_numero ON pioneiros(numero) WHERE numero IS NOT NULL;
  `,
  // Pioneiros: conta ligada (taxa e selo), Acordo assinado no cadastro (com o rosto), link para o titular
  // fazer a biometria e assinar a distância, e as faturas mensais depois do lançamento.
  `
  ALTER TABLE pioneiros ADD COLUMN user_id TEXT;
  ALTER TABLE pioneiros ADD COLUMN acordo_versao TEXT;
  ALTER TABLE pioneiros ADD COLUMN acordo_hash TEXT;
  ALTER TABLE pioneiros ADD COLUMN acordo_em INTEGER;
  ALTER TABLE pioneiros ADD COLUMN acordo_metodo TEXT;
  ALTER TABLE pioneiros ADD COLUMN acordo_aparelho TEXT;
  ALTER TABLE pioneiros ADD COLUMN acordo_codigo TEXT;
  ALTER TABLE pioneiros ADD COLUMN titular_whatsapp TEXT;
  ALTER TABLE pioneiros ADD COLUMN encerrado_em INTEGER;
  CREATE INDEX IF NOT EXISTS pioneiros_user ON pioneiros(user_id);
  CREATE TABLE IF NOT EXISTS links_titular (
    id TEXT PRIMARY KEY,
    token_hash TEXT NOT NULL UNIQUE,
    user_id TEXT NOT NULL REFERENCES users(id),
    criado_por TEXT,
    para TEXT,
    expira_em INTEGER NOT NULL,
    usado_em INTEGER,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS pioneiro_faturas (
    id TEXT PRIMARY KEY,
    pioneiro_id TEXT NOT NULL REFERENCES pioneiros(id),
    user_id TEXT NOT NULL,
    mes INTEGER NOT NULL,
    inicio INTEGER NOT NULL,
    fim INTEGER NOT NULL,
    valor INTEGER NOT NULL,
    vence_em INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'aberta' CHECK (status IN ('aberta','paga','cancelada')),
    paga_em INTEGER,
    created_at INTEGER NOT NULL,
    UNIQUE (pioneiro_id, mes)
  );
  CREATE INDEX IF NOT EXISTS pioneiro_faturas_user ON pioneiro_faturas(user_id, status);
  `,
  // Reels guardados no servidor (empresas e pessoas): aparecem para todos na área escolhida.
  `
  CREATE TABLE IF NOT EXISTS reels (
    id TEXT PRIMARY KEY,
    author_id TEXT NOT NULL REFERENCES users(id),
    area TEXT NOT NULL CHECK (area IN ('comunidade','shop','food','mercado','servicos','negocios')),
    titulo TEXT NOT NULL DEFAULT '',
    video TEXT NOT NULL,
    poster TEXT,
    anuncio INTEGER NOT NULL DEFAULT 0,
    views INTEGER NOT NULL DEFAULT 0,
    removed INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS reels_area ON reels(area, removed, created_at DESC);
  CREATE INDEX IF NOT EXISTS reels_autor ON reels(author_id, created_at DESC);
  `,
  // 31: fotos e vídeos repetidos: a impressão digital (SHA-256) de cada arquivo, para guardar uma vez só.
  `
  ALTER TABLE media ADD COLUMN hash TEXT;
  CREATE INDEX media_hash ON media(hash);
  `,
  // Visualização única / duas vezes (foto, vídeo e áudio da conversa): vistas_max = quantas vezes quem
  // recebe pode abrir (NULL = sem limite); quando acabam, o arquivo é apagado do servidor.
  // apagar_em: prazo para apagar mesmo se o app não avisar que fechou (celular sem internet, app fechado).
  // media.efemera: arquivo de visualização limitada (não fica guardado no cache do celular).
  `
  ALTER TABLE messages ADD COLUMN vistas_max INTEGER;
  ALTER TABLE messages ADD COLUMN vistas INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE messages ADD COLUMN apagar_em INTEGER;
  ALTER TABLE media ADD COLUMN efemera INTEGER NOT NULL DEFAULT 0;
  CREATE INDEX IF NOT EXISTS messages_apagar ON messages(apagar_em) WHERE apagar_em IS NOT NULL;
  `,
  // Botão do Reel: "Compre agora" (produto), "Ver loja" ou "Ver página" (JSON).
  `
  ALTER TABLE reels ADD COLUMN cta TEXT;
  `,
  // Conversa: arquivo anexado (nome do arquivo) e transcrição do áudio ("Ver transcrição").
  `
  ALTER TABLE messages ADD COLUMN file_name TEXT;
  ALTER TABLE messages ADD COLUMN transcricao TEXT;
  `,
  // Aparelho que monta a notificação da mensagem sozinho (com Responder e Marcar como lida).
  `
  ALTER TABLE push_tokens ADD COLUMN responder INTEGER NOT NULL DEFAULT 0;
  `,  // Post com link de fora (prévia: endereço, título, descrição, imagem e site, em JSON).
  `
  ALTER TABLE posts ADD COLUMN link TEXT;
  `,  // Live: o segmento que quem transmite escreveu (ex.: "Radialista", "Sertanejo raiz").
  `
  ALTER TABLE lives ADD COLUMN segmento TEXT;
  `,  // Galeria do artista: página com capa, história e fotos; músicas agrupadas em álbuns.
  `
  CREATE TABLE artista_paginas (
    user_id TEXT PRIMARY KEY REFERENCES users(id),
    nome_artistico TEXT,
    capa TEXT,
    foto TEXT,
    historia TEXT,
    cidade TEXT,
    desde TEXT,
    fotos TEXT,
    updated_at INTEGER NOT NULL
  );
  ALTER TABLE tracks ADD COLUMN album TEXT;
  ALTER TABLE tracks ADD COLUMN album_capa TEXT;
  ALTER TABLE tracks ADD COLUMN album_ano TEXT;
  `,  // Tipo de artista escrito por ele (até 3: ex.: Cantor, Comediante, Ator), em JSON.
  `
  ALTER TABLE artista_paginas ADD COLUMN tipos TEXT;
  `,  // Acervo livre: músicas gratuitas de licença aberta (nunca à venda) e os perfis dos artistas.
  `
  CREATE TABLE acervo_artistas (
    id TEXT PRIMARY KEY,
    nome TEXT NOT NULL,
    foto TEXT,
    capa TEXT,
    bio TEXT,
    cidade TEXT,
    desde TEXT,
    tipos TEXT,
    site TEXT,
    licenca TEXT NOT NULL,
    credito TEXT NOT NULL,
    ativo INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE acervo_faixas (
    id TEXT PRIMARY KEY,
    artista_id TEXT NOT NULL REFERENCES acervo_artistas(id),
    titulo TEXT NOT NULL,
    genero TEXT,
    album TEXT,
    album_ano TEXT,
    capa TEXT,
    url TEXT NOT NULL,
    fonte_url TEXT,
    licenca TEXT NOT NULL,
    plays INTEGER NOT NULL DEFAULT 0,
    ativo INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX acervo_faixas_artista ON acervo_faixas(artista_id, ativo);
  `,  // Acervo livre: de onde veio (ccMixter, Wikimedia), sem repetir, e a descrição da faixa.
  `
  ALTER TABLE acervo_artistas ADD COLUMN externo TEXT;
  ALTER TABLE acervo_faixas ADD COLUMN externo TEXT;
  ALTER TABLE acervo_faixas ADD COLUMN descricao TEXT;
  CREATE UNIQUE INDEX acervo_artistas_externo ON acervo_artistas(externo) WHERE externo IS NOT NULL;
  CREATE UNIQUE INDEX acervo_faixas_externo ON acervo_faixas(externo) WHERE externo IS NOT NULL;
  `,  // Acervo: tira as faixas MIDI (não são gravação e não tocam no celular).
  `
  UPDATE acervo_faixas SET ativo = 0 WHERE lower(url) LIKE '%.mid' OR lower(url) LIKE '%.midi';
  `,  // Acervo de eletrônica, remix, rap/hip hop, funk, pagode, pop e rock (sem clássica e sem as
  // instrumentais de biblioteca que vinham no app).
  `
  UPDATE acervo_faixas SET ativo = 0 WHERE externo LIKE 'commons:%' OR genero NOT IN ('Eletrônica', 'Remix', 'Rap', 'Funk', 'Pagode', 'Pop', 'Rock') OR id IN ('mu1', 'mu2', 'mu4', 'mu5', 'mu7', 'mu8', 'mu9', 'mu10', 'mu11', 'mu12');
  UPDATE acervo_artistas SET ativo = 0 WHERE NOT EXISTS (SELECT 1 FROM acervo_faixas f WHERE f.artista_id = acervo_artistas.id AND f.ativo = 1);
  `,  // Acervo: religa as faixas dos estilos do Realyz que foram desligadas por engano (o site de
  // origem bloqueou o download da cópia e o servidor achou que a música tinha sumido).
  `
  UPDATE acervo_faixas SET ativo = 1 WHERE ativo = 0
    AND genero IN ('Eletrônica', 'Remix', 'Rap', 'Funk', 'Pagode', 'Pop', 'Rock', 'Sertanejo', 'Gospel')
    AND (externo IS NULL OR externo NOT LIKE 'commons:%')
    AND id NOT IN ('mu1', 'mu2', 'mu4', 'mu5', 'mu7', 'mu8', 'mu9', 'mu10', 'mu11', 'mu12')
    AND lower(url) NOT LIKE '%.mid' AND lower(url) NOT LIKE '%.midi'
    AND lower(titulo || ' ' || COALESCE(descricao, '')) NOT LIKE '%instrumental%'
    AND lower(titulo || ' ' || COALESCE(descricao, '')) NOT LIKE '%piano%'
    AND lower(titulo || ' ' || COALESCE(descricao, '')) NOT LIKE '%cinematic%'
    AND lower(titulo || ' ' || COALESCE(descricao, '')) NOT LIKE '%classical%';
  UPDATE acervo_faixas SET url = 'https://' || substr(url, 8) WHERE url LIKE 'http://%';
  UPDATE acervo_artistas SET ativo = 1 WHERE EXISTS (SELECT 1 FROM acervo_faixas f WHERE f.artista_id = acervo_artistas.id AND f.ativo = 1);
  `,  // Plano das rádios e TVs: ligadas a uma página do dono, 1º mês grátis e depois mensal ou anual.
  // As que já existiam ganham o mês grátis a partir de hoje.
  `
  ALTER TABLE estacoes ADD COLUMN pagina_id TEXT;
  ALTER TABLE estacoes ADD COLUMN plano TEXT NOT NULL DEFAULT 'mensal';
  ALTER TABLE estacoes ADD COLUMN gratis_ate INTEGER;
  ALTER TABLE estacoes ADD COLUMN pago_ate INTEGER;
  ALTER TABLE estacoes ADD COLUMN plano_status TEXT NOT NULL DEFAULT 'ok';
  UPDATE estacoes SET gratis_ate = CAST(strftime('%s','now') AS INTEGER) * 1000 + 30 * 86400000, pago_ate = CAST(strftime('%s','now') AS INTEGER) * 1000 + 30 * 86400000;
  `,  // Músicas: o artista publica pela página dele (não pelo perfil social).
  `
  ALTER TABLE tracks ADD COLUMN pagina_id TEXT;
  `,  // Pacote do artista (divulgação, opcional): Destaque ou Turnê, mensal pela carteira.
  `
  CREATE TABLE artista_pacotes (
    user_id TEXT PRIMARY KEY REFERENCES users(id),
    pacote TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'ativo',
    desde INTEGER NOT NULL,
    pago_ate INTEGER NOT NULL
  );
  `,  // Boost do artista: horários escolhidos (horas de 0 a 23, horário de Brasília).
  `
  ALTER TABLE artista_pacotes ADD COLUMN horarios TEXT NOT NULL DEFAULT '[]';
  ALTER TABLE artista_pacotes ADD COLUMN anuncio_track TEXT;
  ALTER TABLE artista_pacotes ADD COLUMN anuncio_inicio INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE artista_pacotes ADD COLUMN anuncio_cta TEXT NOT NULL DEFAULT 'comprar';
  ALTER TABLE artista_pacotes ADD COLUMN anuncio_vistos INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE artista_pacotes ADD COLUMN anuncio_cliques INTEGER NOT NULL DEFAULT 0;
  -- Quando cada pessoa viu o anúncio de cada artista (vê de novo só depois de 3 dias).
  CREATE TABLE anuncio_impressoes (
    artista_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    visto_em INTEGER NOT NULL,
    PRIMARY KEY (artista_id, user_id)
  );
  `,  // Reels de artista (área "musica"): a tabela é refeita para aceitar a área nova (o SQLite não
  // muda a regra de uma coluna). Tudo o que já existe é copiado igual.
  `
  CREATE TABLE reels_novo (
    id TEXT PRIMARY KEY,
    author_id TEXT NOT NULL REFERENCES users(id),
    area TEXT NOT NULL CHECK (area IN ('comunidade','shop','food','mercado','servicos','negocios','musica')),
    titulo TEXT NOT NULL DEFAULT '',
    video TEXT NOT NULL,
    poster TEXT,
    anuncio INTEGER NOT NULL DEFAULT 0,
    views INTEGER NOT NULL DEFAULT 0,
    removed INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    cta TEXT
  );
  INSERT INTO reels_novo (id, author_id, area, titulo, video, poster, anuncio, views, removed, created_at, cta)
    SELECT id, author_id, area, titulo, video, poster, anuncio, views, removed, created_at, cta FROM reels;
  DROP TABLE reels;
  ALTER TABLE reels_novo RENAME TO reels;
  CREATE INDEX IF NOT EXISTS reels_area ON reels(area, removed, created_at DESC);
  CREATE INDEX IF NOT EXISTS reels_autor ON reels(author_id, created_at DESC);
  `,
  // Transporte: empresas de ônibus (urbano, entre cidades, entre estados) cadastram linhas e viagens.
  `
  CREATE TABLE IF NOT EXISTS transit_lines (
    id TEXT PRIMARY KEY,
    company_id TEXT NOT NULL REFERENCES companies(id),
    code TEXT NOT NULL,
    name TEXT NOT NULL,
    city TEXT,
    fare INTEGER NOT NULL,
    stops TEXT NOT NULL DEFAULT '[]',
    schedule TEXT,
    accessible INTEGER NOT NULL DEFAULT 0,
    ac INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'ativa',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS transit_lines_co ON transit_lines(company_id, status);
  CREATE TABLE IF NOT EXISTS transit_trips (
    id TEXT PRIMARY KEY,
    company_id TEXT NOT NULL REFERENCES companies(id),
    scope TEXT NOT NULL,
    origin TEXT NOT NULL,
    dest TEXT NOT NULL,
    depart TEXT NOT NULL,
    arrive TEXT,
    days TEXT,
    kind TEXT,
    price INTEGER NOT NULL,
    seats INTEGER NOT NULL DEFAULT 40,
    status TEXT NOT NULL DEFAULT 'ativa',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS transit_trips_co ON transit_trips(company_id, status);
  `,
  // Funcionários da empresa: a empresa convida uma conta pessoal do Realyz para trabalhar na loja dela
  // (atender, vender). O funcionário aceita o termo e ganha o perfil "Vendedor · Loja" no app.
  `
  CREATE TABLE IF NOT EXISTS company_staff (
    id TEXT PRIMARY KEY,
    company_id TEXT NOT NULL REFERENCES companies(id),
    user_id TEXT NOT NULL REFERENCES users(id),
    setor TEXT NOT NULL DEFAULT 'Vendas',
    perms TEXT NOT NULL DEFAULT '{}',
    fechar TEXT NOT NULL DEFAULT 'aprovacao',
    status TEXT NOT NULL DEFAULT 'convidado',
    termo TEXT,
    invited_at INTEGER NOT NULL,
    accepted_at INTEGER,
    removed_at INTEGER,
    last_seen INTEGER
  );
  CREATE UNIQUE INDEX IF NOT EXISTS company_staff_um ON company_staff(company_id, user_id);
  CREATE INDEX IF NOT EXISTS company_staff_user ON company_staff(user_id, status);
  CREATE TABLE IF NOT EXISTS staff_aprovacoes (
    id TEXT PRIMARY KEY,
    company_id TEXT NOT NULL REFERENCES companies(id),
    staff_user_id TEXT NOT NULL REFERENCES users(id),
    lead_id TEXT NOT NULL,
    cliente TEXT,
    dados TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'aguardando',
    motivo TEXT,
    decided_by TEXT,
    created_at INTEGER NOT NULL,
    decided_at INTEGER
  );
  CREATE INDEX IF NOT EXISTS staff_aprov_co ON staff_aprovacoes(company_id, status);
  CREATE TABLE IF NOT EXISTS staff_atribuicoes (
    company_id TEXT NOT NULL,
    client_id TEXT NOT NULL,
    staff_user_id TEXT NOT NULL,
    at INTEGER NOT NULL,
    PRIMARY KEY (company_id, client_id)
  );
  CREATE TABLE IF NOT EXISTS staff_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    company_id TEXT NOT NULL,
    staff_user_id TEXT NOT NULL,
    acao TEXT NOT NULL,
    at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS staff_log_co ON staff_log(company_id, at DESC);
  `,  // Registros (stories): quem viu cada um (o dono vê a lista, como no Facebook).
  `
  CREATE TABLE IF NOT EXISTS story_views (
    post_id TEXT NOT NULL REFERENCES posts(id),
    user_id TEXT NOT NULL REFERENCES users(id),
    created_at INTEGER NOT NULL,
    PRIMARY KEY (post_id, user_id)
  );
  CREATE INDEX IF NOT EXISTS story_views_post ON story_views(post_id, created_at DESC);
  `,  // Pagar assinatura com Pix: o depósito guarda para o que é (Date+ ou plano) e ativa quando o Pix cai.
  `
  ALTER TABLE deposits ADD COLUMN destino TEXT;
  `,  // Central 24 h: quem da central tratou cada alerta (operador designado pelo administrador) e quando.
  `
  ALTER TABLE alertas ADD COLUMN tratado_por TEXT;
  ALTER TABLE alertas ADD COLUMN tratado_em INTEGER;
  `,  // Conversas: apagar para mim / para todos e marcar com estrela (cada lado da conversa tem o seu).
  `
  ALTER TABLE messages ADD COLUMN oculta_de INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE messages ADD COLUMN oculta_para INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE messages ADD COLUMN apagada INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE messages ADD COLUMN estrela_de INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE messages ADD COLUMN estrela_para INTEGER NOT NULL DEFAULT 0;
  `,  // Live de console (PlayStation/Xbox): o vídeo vem do YouTube ou da Twitch ({"tipo","id"}).
  `
  ALTER TABLE lives ADD COLUMN embed TEXT;
  `,
  // Hospedagem: hotéis, pousadas e aluguel por temporada. Reserva com o titular verificado e os
  // acompanhantes; os dados dos hóspedes ficam cifrados e vão direto para a FNRH (Ministério do Turismo)
  // pela API do hotel (routes/hospedagem.js e src/fnrh.js).
  `
  CREATE TABLE IF NOT EXISTS hosp_anuncios (
    id TEXT PRIMARY KEY,
    company_id TEXT NOT NULL REFERENCES companies(id),
    tipo TEXT NOT NULL,
    nome TEXT NOT NULL,
    cidade TEXT NOT NULL,
    endereco TEXT NOT NULL DEFAULT '',
    descricao TEXT NOT NULL DEFAULT '',
    fotos TEXT NOT NULL DEFAULT '[]',
    comodidades TEXT NOT NULL DEFAULT '[]',
    preco INTEGER NOT NULL,
    unidade TEXT NOT NULL DEFAULT 'noite',
    capacidade INTEGER NOT NULL,
    unidades INTEGER NOT NULL DEFAULT 1,
    regra_hospedes TEXT NOT NULL DEFAULT 'titular',
    aceita_menores INTEGER NOT NULL DEFAULT 1,
    cadastur TEXT,
    status TEXT NOT NULL DEFAULT 'ativo',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS hosp_anuncios_co ON hosp_anuncios(company_id, status);
  CREATE INDEX IF NOT EXISTS hosp_anuncios_cidade ON hosp_anuncios(status, cidade);
  CREATE TABLE IF NOT EXISTS hosp_reservas (
    id TEXT PRIMARY KEY,
    anuncio_id TEXT NOT NULL REFERENCES hosp_anuncios(id),
    company_id TEXT NOT NULL REFERENCES companies(id),
    cliente_id TEXT NOT NULL REFERENCES users(id),
    entrada TEXT NOT NULL,
    saida TEXT NOT NULL,
    noites INTEGER NOT NULL,
    adultos INTEGER NOT NULL,
    menores INTEGER NOT NULL DEFAULT 0,
    valor INTEGER NOT NULL,
    from_gift INTEGER NOT NULL DEFAULT 0,
    pay_state TEXT NOT NULL DEFAULT 'retida',
    status TEXT NOT NULL DEFAULT 'confirmada',
    motivo_viagem TEXT,
    meio_transporte TEXT,
    termo_em INTEGER NOT NULL,
    fnrh_status TEXT NOT NULL DEFAULT 'nao_se_aplica',
    fnrh_reserva_id TEXT,
    fnrh_erro TEXT,
    checkin_at INTEGER,
    checkout_at INTEGER,
    dados_apagados INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS hosp_reservas_co ON hosp_reservas(company_id, entrada);
  CREATE INDEX IF NOT EXISTS hosp_reservas_cli ON hosp_reservas(cliente_id, created_at DESC);
  CREATE INDEX IF NOT EXISTS hosp_reservas_an ON hosp_reservas(anuncio_id, status);
  CREATE TABLE IF NOT EXISTS hosp_hospedes (
    id TEXT PRIMARY KEY,
    reserva_id TEXT NOT NULL REFERENCES hosp_reservas(id),
    principal INTEGER NOT NULL DEFAULT 0,
    user_id TEXT,
    nome TEXT NOT NULL,
    menor INTEGER NOT NULL DEFAULT 0,
    dados TEXT,
    fnrh_hospede_id TEXT,
    ordem INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX IF NOT EXISTS hosp_hospedes_res ON hosp_hospedes(reserva_id, ordem);
  CREATE TABLE IF NOT EXISTS hosp_bloqueios (
    anuncio_id TEXT NOT NULL REFERENCES hosp_anuncios(id),
    data TEXT NOT NULL,
    PRIMARY KEY (anuncio_id, data)
  );
  CREATE TABLE IF NOT EXISTS hosp_fnrh (
    company_id TEXT PRIMARY KEY REFERENCES companies(id),
    ambiente TEXT NOT NULL DEFAULT 'homologacao',
    usuario TEXT NOT NULL,
    segredo TEXT NOT NULL,
    cpf_solicitante TEXT NOT NULL,
    automatico INTEGER NOT NULL DEFAULT 1,
    ligado INTEGER NOT NULL DEFAULT 1,
    teste_em INTEGER,
    teste_ok INTEGER,
    teste_msg TEXT,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS hosp_fnrh_log (
    id TEXT PRIMARY KEY,
    company_id TEXT NOT NULL,
    reserva_id TEXT,
    acao TEXT NOT NULL,
    ok INTEGER NOT NULL,
    http INTEGER,
    mensagem TEXT,
    at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS hosp_fnrh_log_co ON hosp_fnrh_log(company_id, at DESC);
  `,
  // Guarda e limpeza de dados conforme a lei (src/privacidade.js): registros de acesso por 6 meses
  // (Marco Civil, art. 15), preservação por ordem legal, limite de espaço das conversas, exclusão de
  // conta com 30 dias para desistir e dados fiscais guardados à parte por 5 anos.
  `
  CREATE TABLE IF NOT EXISTS registros_acesso (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    ip TEXT NOT NULL,
    evento TEXT NOT NULL,
    at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS registros_acesso_user ON registros_acesso(user_id, at);
  CREATE INDEX IF NOT EXISTS registros_acesso_at ON registros_acesso(at);
  CREATE TABLE IF NOT EXISTS preservacoes (
    id TEXT PRIMARY KEY,
    tipo TEXT NOT NULL CHECK (tipo IN ('usuario','conversa','canal')),
    alvo TEXT NOT NULL,
    motivo TEXT NOT NULL,
    ate INTEGER,
    criado_por TEXT,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS preservacoes_alvo ON preservacoes(tipo, alvo);
  CREATE TABLE IF NOT EXISTS conversa_espaco (
    par TEXT PRIMARY KEY,
    avisado_em INTEGER NOT NULL,
    limpar_em INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS retencao_legal (
    user_id TEXT PRIMARY KEY,
    nome TEXT,
    doc TEXT,
    email TEXT,
    motivo TEXT NOT NULL,
    excluida_em INTEGER NOT NULL,
    guardar_ate INTEGER NOT NULL
  );
  ALTER TABLE users ADD COLUMN exclusao_em INTEGER;
  ALTER TABLE users ADD COLUMN excluida_em INTEGER;
  `,
  // Insumos do agro (adubo, diesel, defensivos...) informados pela equipe, com fonte e data (src/cotacoes.js).
  `
  CREATE TABLE IF NOT EXISTS cotacoes_manuais (
    id TEXT PRIMARY KEY,
    label TEXT NOT NULL,
    unidade TEXT NOT NULL,
    valor INTEGER NOT NULL,
    fonte TEXT NOT NULL,
    grupo TEXT NOT NULL DEFAULT 'outros',
    atualizado_em INTEGER NOT NULL
  );
  `,  // Acervo: guarda as tags da fonte (ccMixter) para o estilo poder ser refeito sem baixar de novo.
  `
  ALTER TABLE acervo_faixas ADD COLUMN tags TEXT;
  `,
  // Frete nacional (Melhor Envio): CEP de onde a loja despacha, peso e medidas do produto (para a
  // cotação) e o frete escolhido no pedido (valor, serviço, transportadora, prazo e CEP de destino).
  `
  ALTER TABLE companies ADD COLUMN cep TEXT;
  ALTER TABLE products ADD COLUMN peso_g INTEGER;
  ALTER TABLE products ADD COLUMN alt_cm INTEGER;
  ALTER TABLE products ADD COLUMN larg_cm INTEGER;
  ALTER TABLE products ADD COLUMN comp_cm INTEGER;
  ALTER TABLE orders ADD COLUMN frete INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE orders ADD COLUMN frete_servico TEXT;
  ALTER TABLE orders ADD COLUMN frete_nome TEXT;
  ALTER TABLE orders ADD COLUMN frete_prazo INTEGER;
  ALTER TABLE orders ADD COLUMN cep_destino TEXT;
  ALTER TABLE orders ADD COLUMN rastreio TEXT;
  `,
  // Etiqueta do frete nacional: endereço de despacho da loja (rua, número, bairro, cidade, UF,
  // telefone, em JSON), endereço completo do cliente, caixas cotadas, envios no Melhor Envio,
  // link do PDF da etiqueta e situação do rastreio.
  `
  ALTER TABLE companies ADD COLUMN envio TEXT;
  ALTER TABLE orders ADD COLUMN destino TEXT;
  ALTER TABLE orders ADD COLUMN frete_pacotes TEXT;
  ALTER TABLE orders ADD COLUMN me_ids TEXT;
  ALTER TABLE orders ADD COLUMN etiqueta_url TEXT;
  ALTER TABLE orders ADD COLUMN rastreio_status TEXT;
  ALTER TABLE orders ADD COLUMN rastreio_em INTEGER;
  `,
  // Agências de postagem que a loja escolheu (LATAM, Azul, Buslog...) e a agência usada no pedido.
  `
  ALTER TABLE companies ADD COLUMN agencias TEXT;
  ALTER TABLE orders ADD COLUMN frete_agencia TEXT;
  `,
  // Avaliação depois do extra: a empresa avalia quem trabalhou e a pessoa avalia a empresa (1 a 5).
  // A média aparece para os dois lados nos próximos extras (o bom profissional ganha nome).
  `
  CREATE TABLE avaliacoes_extra (
    id TEXT PRIMARY KEY,
    vaga_id TEXT NOT NULL REFERENCES vagas(id),
    de_id TEXT NOT NULL REFERENCES users(id),
    para_id TEXT NOT NULL REFERENCES users(id),
    nota INTEGER NOT NULL CHECK (nota BETWEEN 1 AND 5),
    texto TEXT,
    created_at INTEGER NOT NULL,
    UNIQUE (vaga_id, de_id, para_id)
  );
  CREATE INDEX avaliacoes_extra_para ON avaliacoes_extra(para_id);
  `,
  // Música publicada pelo artista: descrição (sobre a música, créditos) e a letra ("Ver letra" no player).
  `
  ALTER TABLE tracks ADD COLUMN descricao TEXT;
  ALTER TABLE tracks ADD COLUMN letra TEXT;
  `,
  // Sympla: a casa noturna/produtora liga a conta Sympla dela (chave cifrada) e as festas publicadas
  // lá entram sozinhas nos Eventos do Realyz, como vitrine (o ingresso é comprado na Sympla).
  `
  CREATE TABLE sympla_contas (
    company_id TEXT PRIMARY KEY REFERENCES companies(id),
    token TEXT NOT NULL,
    ligada_em INTEGER NOT NULL,
    ultima_leitura INTEGER,
    erro TEXT,
    eventos INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE sympla_eventos (
    id TEXT PRIMARY KEY,
    company_id TEXT NOT NULL REFERENCES companies(id),
    titulo TEXT NOT NULL,
    detalhe TEXT DEFAULT '',
    inicio INTEGER NOT NULL,
    fim INTEGER,
    local TEXT DEFAULT '',
    cidade TEXT DEFAULT '',
    uf TEXT DEFAULT '',
    capa TEXT,
    url TEXT NOT NULL,
    categoria TEXT,
    atualizado_em INTEGER NOT NULL
  );
  CREATE INDEX sympla_eventos_inicio ON sympla_eventos(inicio);
  CREATE INDEX sympla_eventos_empresa ON sympla_eventos(company_id);
  `,
  // Evento grátis criado por qualquer pessoa (aniversário, encontro, rolê): aparece em Eventos com o
  // "Eu vou". Venda de ingresso continua só para empresa (MEI/CNPJ).
  `
  CREATE TABLE eventos_usuario (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    titulo TEXT NOT NULL,
    detalhe TEXT DEFAULT '',
    inicio INTEGER NOT NULL,
    local TEXT NOT NULL,
    cidade TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'aberto' CHECK (status IN ('aberto','cancelado')),
    created_at INTEGER NOT NULL
  );
  CREATE INDEX eventos_usuario_inicio ON eventos_usuario(status, inicio);
  CREATE TABLE eventos_usuario_vou (
    evento_id TEXT NOT NULL REFERENCES eventos_usuario(id),
    user_id TEXT NOT NULL REFERENCES users(id),
    created_at INTEGER NOT NULL,
    PRIMARY KEY (evento_id, user_id)
  );
  `,
  // Entrar com Google: a conta guarda o número fixo da conta Google (sub). Uma conta Google, uma conta Realyz.
  `
  ALTER TABLE users ADD COLUMN google_sub TEXT;
  CREATE UNIQUE INDEX IF NOT EXISTS users_google_sub ON users(google_sub) WHERE google_sub IS NOT NULL;
  `,
  // Nota de serviço do prestador (NFS-e do MEI registrada num serviço concluído pelo Realyz) e
  // desconto do prestador nas lojas parceiras (a loja liga e escolhe 5% a 10%; bancado pela loja).
  `
  CREATE TABLE service_notas (
    id TEXT PRIMARY KEY,
    call_id TEXT NOT NULL UNIQUE REFERENCES service_calls(id),
    provider_id TEXT NOT NULL REFERENCES users(id),
    chave TEXT NOT NULL,
    tipo TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX service_notas_provider ON service_notas(provider_id, created_at);
  ALTER TABLE providers ADD COLUMN nota_boost_until INTEGER;
  ALTER TABLE companies ADD COLUMN desconto_prestador_pct INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE orders ADD COLUMN desconto_prestador INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE companies ADD COLUMN desconto_prestador_aceite_at INTEGER;
  `,
  // Rede de Parceiros Realyz: empresas e prestadores dão 10% entre si (só pagando pelo Realyz).
  // Prestador entra na rede (com plano pago e ativo); recusas seguidas descem degraus na busca e cada
  // serviço concluído sobe um. "Agenda cheia": o prestador sugere outro dia em vez de recusar.
  `
  ALTER TABLE providers ADD COLUMN rede_parceiros INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE providers ADD COLUMN rede_aceite_at INTEGER;
  ALTER TABLE providers ADD COLUMN recusas_seguidas INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE providers ADD COLUMN degraus INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE service_calls ADD COLUMN desconto_rede INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE service_calls ADD COLUMN outro_dia TEXT;
  CREATE TABLE rede_uso (
    id TEXT PRIMARY KEY,
    beneficiario TEXT NOT NULL,
    ref TEXT NOT NULL,
    origem TEXT NOT NULL,
    cents INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX rede_uso_benef ON rede_uso(beneficiario, created_at);
  CREATE INDEX rede_uso_ref ON rede_uso(ref);
  `,
  // Relatório do serviço: o prestador (menos transporte) finaliza mandando o relatório com fotos; o
  // cliente aprova (ou pede ajuste) e o ok gera o QR Code de uso único que o prestador lê para concluir.
  // Cliente longe: manda o QR pela conversa e o prestador conclui pelo botão, na conta dele.
  `
  CREATE TABLE service_relatorios (
    call_id TEXT PRIMARY KEY REFERENCES service_calls(id),
    provider_id TEXT NOT NULL,
    client_id TEXT NOT NULL,
    feito TEXT NOT NULL,
    materiais TEXT,
    observacoes TEXT,
    garantia TEXT,
    fotos TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL,           -- enviado, ajuste, aprovado, concluido
    ajuste TEXT,
    token TEXT,
    token_ate INTEGER,
    distancia INTEGER NOT NULL DEFAULT 0,
    auto INTEGER NOT NULL DEFAULT 0,
    envios INTEGER NOT NULL DEFAULT 1,
    enviado_em INTEGER NOT NULL,
    aprovado_em INTEGER,
    concluido_em INTEGER,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX service_relatorios_cliente ON service_relatorios(client_id, status);
  `,
  // Saque dos presentes das lives: pagamento automático no dia 15 do que fechou no mês anterior
  // (a partir de R$ 50; abaixo disso acumula) e saque antecipado a partir de R$ 1.000 (perde 15%).
  // O Pix vai para a chave escolhida pelo criador ou, se não houver, para o CNPJ dele.
  `
  ALTER TABLE withdrawals ADD COLUMN kind TEXT NOT NULL DEFAULT 'saldo';
  ALTER TABLE withdrawals ADD COLUMN mes TEXT;
  ALTER TABLE withdrawals ADD COLUMN bruto INTEGER;
  CREATE UNIQUE INDEX withdrawals_live_mes ON withdrawals(user_id, mes) WHERE kind = 'live_mensal';
  CREATE TABLE IF NOT EXISTS saque_pix (
    user_id TEXT PRIMARY KEY REFERENCES users(id),
    chave TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );
  `,
  // Crescimento: quem usou o app em cada dia (horas = um bit por hora de Brasília, 0 a 23).
  `
  CREATE TABLE atividade (dia TEXT NOT NULL, user_id TEXT NOT NULL, horas INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (dia, user_id));
  `,
  // Anúncios com público: classe, aberto/filtrado, áreas (cidade + raio), idade e interesses.
  `
  ALTER TABLE turbinar ADD COLUMN classe TEXT NOT NULL DEFAULT 'outros';
  ALTER TABLE turbinar ADD COLUMN publico TEXT NOT NULL DEFAULT 'aberto';
  ALTER TABLE turbinar ADD COLUMN areas TEXT;
  ALTER TABLE turbinar ADD COLUMN idade_min INTEGER;
  ALTER TABLE turbinar ADD COLUMN idade_max INTEGER;
  ALTER TABLE turbinar ADD COLUMN interesses TEXT;
  CREATE TABLE interesses (user_id TEXT NOT NULL, classe TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, PRIMARY KEY (user_id, classe));
  `,
  // Próxima corrida: o passageiro manda onde está (embarque) e para onde vai (destino). Motorista que está
  // terminando uma corrida perto do embarque recebe a próxima antes de acabar a atual; o passageiro é avisado.
  `
  ALTER TABLE service_calls ADD COLUMN embarque_lat REAL;
  ALTER TABLE service_calls ADD COLUMN embarque_lng REAL;
  ALTER TABLE service_calls ADD COLUMN destino TEXT;
  ALTER TABLE service_calls ADD COLUMN destino_lat REAL;
  ALTER TABLE service_calls ADD COLUMN destino_lng REAL;
  ALTER TABLE service_calls ADD COLUMN proxima INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE service_calls ADD COLUMN proxima_eta INTEGER;
  `,
  // Meu veículo (motorista e motoboy): documento (CRLV), fotos guiadas e dados. Só com o veículo aprovado
  // ele fica disponível para corridas e entregas (src/routes/veiculos.js).
  `
  CREATE TABLE IF NOT EXISTS veiculos (
    user_id TEXT PRIMARY KEY REFERENCES users(id),
    tipo TEXT NOT NULL,
    modelo TEXT,
    cor TEXT,
    ano INTEGER,
    placa TEXT,
    crlv TEXT,
    fotos TEXT NOT NULL DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'rascunho',
    motivo TEXT,
    enviado_em INTEGER,
    decidido_em INTEGER,
    decidido_por TEXT,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS veiculos_status ON veiculos(status);
  `,
  // Realyz Cursos: cursos, apostilas, e-books e treinos (src/cursos.js) e a Livraria Realyz
  // (livros em domínio público, edição do próprio Realyz). Compras com garantia de 7 dias.
  `
  CREATE TABLE IF NOT EXISTS cursos (
    id TEXT PRIMARY KEY,
    criador_id TEXT NOT NULL REFERENCES users(id),
    tipo TEXT NOT NULL,
    categoria TEXT NOT NULL,
    titulo TEXT NOT NULL,
    autor TEXT NOT NULL,
    descricao TEXT,
    preco INTEGER NOT NULL,
    capa TEXT,
    cor TEXT,
    aulas TEXT NOT NULL DEFAULT '[]',
    arquivos TEXT NOT NULL DEFAULT '[]',
    formacao TEXT,
    livraria INTEGER NOT NULL DEFAULT 0,
    exemplo INTEGER NOT NULL DEFAULT 0,
    fonte_url TEXT,
    licenca TEXT,
    ano TEXT,
    texto_ok INTEGER NOT NULL DEFAULT 0,
    paginas INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'analise',
    motivo TEXT,
    vendas INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS cursos_status ON cursos(status, livraria);
  CREATE INDEX IF NOT EXISTS cursos_criador ON cursos(criador_id);
  CREATE TABLE IF NOT EXISTS cursos_compras (
    id TEXT PRIMARY KEY,
    curso_id TEXT NOT NULL REFERENCES cursos(id),
    aluno_id TEXT NOT NULL REFERENCES users(id),
    criador_id TEXT NOT NULL,
    preco INTEGER NOT NULL,
    taxa INTEGER NOT NULL,
    tarifa_meio INTEGER NOT NULL DEFAULT 0,
    meio TEXT NOT NULL DEFAULT 'saldo',
    de_presente INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'retida',
    libera_em INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS cursos_compras_aluno ON cursos_compras(aluno_id, status);
  CREATE INDEX IF NOT EXISTS cursos_compras_libera ON cursos_compras(status, libera_em);
  `,
  `
  -- Nota automática do prestador: o Realyz emite a NFS-e do MEI do prestador pela API do Sistema
  -- Nacional, assinando com o certificado do Realyz, com a procuração eletrônica (código 00233) que o
  -- prestador dá ao CNPJ do Realyz no e-CAC. A nota sai no CNPJ do prestador.
  CREATE TABLE IF NOT EXISTS nota_prestador_cfg (
    owner_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    cnpj TEXT NOT NULL,
    razao TEXT DEFAULT '',
    municipio TEXT NOT NULL,
    cidade TEXT DEFAULT '',
    ctribnac TEXT NOT NULL,
    descricao TEXT DEFAULT '',
    procuracao_at INTEGER,
    proximo_numero INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS nota_prestador_emissoes (
    id TEXT PRIMARY KEY,
    call_id TEXT NOT NULL UNIQUE REFERENCES service_calls(id),
    provider_id TEXT NOT NULL REFERENCES users(id),
    cnpj TEXT NOT NULL,
    serie TEXT NOT NULL,
    numero INTEGER NOT NULL,
    valor_cents INTEGER NOT NULL,
    descricao TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('enviando','emitida','erro')),
    chave TEXT,
    erro TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS nota_prestador_emissoes_prov ON nota_prestador_emissoes(provider_id, created_at DESC);
  `,
  `
  -- Venda de planos de internet pela plataforma (operadoras: Coprel Telecom, depois outras).
  -- A operadora cadastra os planos e o modelo de contrato dela; o cliente contrata pela vitrine ou pelo
  -- catálogo que o vendedor manda na conversa, assina com o rosto e os dados vão para a operadora.
  CREATE TABLE IF NOT EXISTS internet_operadoras (
    company_id TEXT PRIMARY KEY REFERENCES companies(id),
    auditoria INTEGER NOT NULL DEFAULT 0,
    contrato_modelo TEXT NOT NULL DEFAULT '',
    contrato_versao INTEGER NOT NULL DEFAULT 0,
    pede_documento INTEGER NOT NULL DEFAULT 0,
    comissao_cents INTEGER,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS internet_planos (
    id TEXT PRIMARY KEY,
    company_id TEXT NOT NULL REFERENCES companies(id),
    nome TEXT NOT NULL,
    velocidade TEXT NOT NULL,
    preco_cents INTEGER NOT NULL,
    instalacao_cents INTEGER NOT NULL DEFAULT 0,
    fidelidade_meses INTEGER NOT NULL DEFAULT 0,
    descricao TEXT DEFAULT '',
    cidades TEXT NOT NULL DEFAULT '[]',
    ativo INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS internet_planos_company ON internet_planos(company_id, ativo);
  CREATE TABLE IF NOT EXISTS internet_pedidos (
    id TEXT PRIMARY KEY,
    plano_id TEXT NOT NULL REFERENCES internet_planos(id),
    company_id TEXT NOT NULL REFERENCES companies(id),
    cliente_id TEXT NOT NULL REFERENCES users(id),
    origem TEXT NOT NULL DEFAULT 'vitrine',
    status TEXT NOT NULL,
    plano TEXT NOT NULL,
    ficha TEXT NOT NULL,
    endereco TEXT NOT NULL,
    cep TEXT DEFAULT '',
    contrato_texto TEXT NOT NULL,
    contrato_hash TEXT NOT NULL,
    contrato_versao INTEGER NOT NULL,
    assinado_em INTEGER NOT NULL,
    consentimento_em INTEGER NOT NULL,
    documento_media TEXT,
    auditoria INTEGER NOT NULL DEFAULT 0,
    auditoria_media TEXT,
    auditoria_em INTEGER,
    auditoria_por TEXT,
    agendamento TEXT,
    obs TEXT DEFAULT '',
    instalado_em INTEGER,
    comissao_cents INTEGER NOT NULL DEFAULT 0,
    comissao_status TEXT NOT NULL DEFAULT 'aguardando',
    historico TEXT NOT NULL DEFAULT '[]',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS internet_pedidos_company ON internet_pedidos(company_id, created_at DESC);
  CREATE INDEX IF NOT EXISTS internet_pedidos_cliente ON internet_pedidos(cliente_id, created_at DESC);
  CREATE TABLE IF NOT EXISTS internet_downloads (
    token TEXT PRIMARY KEY,
    company_id TEXT NOT NULL,
    tipo TEXT NOT NULL,
    ref TEXT,
    expira INTEGER NOT NULL
  );
  -- Viabilidade (HP): casas com rede, vindas do KMZ/KML da operadora. Só o servidor consulta.
  CREATE TABLE IF NOT EXISTS internet_hps (
    company_id TEXT NOT NULL,
    cep TEXT NOT NULL DEFAULT '',
    rua_norm TEXT NOT NULL DEFAULT '',
    numero TEXT NOT NULL DEFAULT '',
    bairro TEXT DEFAULT '',
    cidade_norm TEXT DEFAULT '',
    complemento TEXT DEFAULT '',
    lat REAL,
    lng REAL
  );
  CREATE INDEX IF NOT EXISTS internet_hps_cep ON internet_hps(company_id, cep, numero);
  CREATE INDEX IF NOT EXISTS internet_hps_rua ON internet_hps(company_id, rua_norm, numero);
  CREATE INDEX IF NOT EXISTS internet_hps_geo ON internet_hps(company_id, lat, lng);
  CREATE TABLE IF NOT EXISTS internet_hps_lotes (
    company_id TEXT PRIMARY KEY,
    total INTEGER NOT NULL,
    com_endereco INTEGER NOT NULL,
    com_gps INTEGER NOT NULL,
    at INTEGER NOT NULL
  );
  -- Cartão na conversa (ex.: catálogo de planos de internet que o vendedor manda ao cliente).
  ALTER TABLE messages ADD COLUMN cartao TEXT;
  `,
  `
  -- Venda de internet: anexos em PDF do contrato da operadora (plano de serviço, fidelidade...), o vendedor
  -- dono de cada pedido e o vínculo do funcionário com a empresa (CLT, MEI ou revenda; nunca com o Realyz).
  ALTER TABLE internet_operadoras ADD COLUMN anexos TEXT NOT NULL DEFAULT '[]';
  ALTER TABLE internet_pedidos ADD COLUMN anexos TEXT NOT NULL DEFAULT '[]';
  ALTER TABLE internet_pedidos ADD COLUMN atendente_id TEXT;
  ALTER TABLE company_staff ADD COLUMN vinculo TEXT;
  ALTER TABLE company_staff ADD COLUMN vinculo_cnpj TEXT;
  `,
  `
  -- Promoções da semana das lojas (ex.: "Terça do Sol" no hortifrúti): cada promoção tem o dia da semana
  -- (0 = domingo … 6 = sábado), o horário e o que entra (preço especial por produto e/ou % numa parte da
  -- loja). Repete toda semana sozinha até a loja pausar. aviso_em: último dia em que os seguidores foram avisados.
  CREATE TABLE IF NOT EXISTS promocoes_semanais (
    id TEXT PRIMARY KEY,
    company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    dia INTEGER NOT NULL CHECK (dia BETWEEN 0 AND 6),
    nome TEXT NOT NULL,
    descricao TEXT NOT NULL DEFAULT '',
    inicio TEXT NOT NULL DEFAULT '00:00',
    fim TEXT NOT NULL DEFAULT '23:59',
    alvo TEXT,
    desconto_pct INTEGER,
    itens TEXT NOT NULL DEFAULT '[]',
    ativa INTEGER NOT NULL DEFAULT 1,
    aviso_em TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS promocoes_semanais_dia ON promocoes_semanais(dia, ativa);
  CREATE INDEX IF NOT EXISTS promocoes_semanais_loja ON promocoes_semanais(company_id);
  `,
  // Licitações abertas do PNCP para os prestadores e fornecedores, plano Licitante, pedidos de orçamento
  // de órgãos públicos (3 ou mais orçamentos, 5% da plataforma visível em cada um), catálogo do Bling
  // (dropshipping, ex.: WeDrop) nas lojas e nota de serviço também para ME/EPP do Simples.
  `
  CREATE TABLE IF NOT EXISTS licitacoes (
    id TEXT PRIMARY KEY,
    orgao_cnpj TEXT NOT NULL,
    orgao_nome TEXT NOT NULL,
    unidade TEXT DEFAULT '',
    municipio TEXT NOT NULL,
    ibge TEXT NOT NULL,
    uf TEXT NOT NULL,
    modalidade TEXT NOT NULL,
    objeto TEXT NOT NULL,
    valor_cents INTEGER,
    abertura INTEGER,
    encerramento INTEGER NOT NULL,
    link TEXT,
    link_pncp TEXT NOT NULL,
    busca TEXT NOT NULL,
    lida_em INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS licitacoes_cidade ON licitacoes(ibge, encerramento);
  CREATE INDEX IF NOT EXISTS licitacoes_fim ON licitacoes(encerramento);
  CREATE TABLE IF NOT EXISTS lic_prefs (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    cidades TEXT NOT NULL DEFAULT '[]',
    palavras TEXT NOT NULL DEFAULT '[]',
    avisos INTEGER NOT NULL DEFAULT 1,
    resumo_em TEXT,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS lic_avisados (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lic_id TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, lic_id)
  );
  CREATE TABLE IF NOT EXISTS lic_planos (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    paid_until INTEGER NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('ok','atrasado','cancelado')),
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS orgaos (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    cnpj TEXT NOT NULL UNIQUE,
    nome TEXT NOT NULL,
    tipo TEXT NOT NULL CHECK (tipo IN ('publico','verba_publica')),
    natureza TEXT DEFAULT '',
    responsavel TEXT DEFAULT '',
    cargo TEXT DEFAULT '',
    cidade TEXT DEFAULT '',
    ibge TEXT DEFAULT '',
    uf TEXT DEFAULT '',
    status TEXT NOT NULL CHECK (status IN ('pendente','aprovado','recusado')),
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS pedidos_orcamento (
    id TEXT PRIMARY KEY,
    orgao_id TEXT NOT NULL REFERENCES orgaos(id) ON DELETE CASCADE,
    titulo TEXT NOT NULL,
    descricao TEXT NOT NULL,
    itens TEXT NOT NULL DEFAULT '[]',
    categoria TEXT NOT NULL,
    cidade TEXT DEFAULT '',
    ibge TEXT DEFAULT '',
    prazo INTEGER NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('aberto','escolhido','concluido','cancelado')),
    vencedor_id TEXT,
    escolha_motivo TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS pedidos_orcamento_aberto ON pedidos_orcamento(status, prazo);
  CREATE TABLE IF NOT EXISTS orcamentos_publicos (
    id TEXT PRIMARY KEY,
    pedido_id TEXT NOT NULL REFERENCES pedidos_orcamento(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id),
    cnpj TEXT NOT NULL,
    razao TEXT NOT NULL,
    valor_base_cents INTEGER NOT NULL,
    taxa_cents INTEGER NOT NULL,
    total_cents INTEGER NOT NULL,
    frete_cents INTEGER NOT NULL DEFAULT 0,
    prazo_entrega TEXT NOT NULL,
    validade_dias INTEGER NOT NULL,
    observacao TEXT DEFAULT '',
    socios TEXT DEFAULT '',
    endereco TEXT DEFAULT '',
    status TEXT NOT NULL CHECK (status IN ('enviado','vencedor','nao_escolhido')),
    comissao TEXT NOT NULL DEFAULT 'nenhuma' CHECK (comissao IN ('nenhuma','pendente','paga')),
    nota_chave TEXT,
    nota_numero INTEGER,
    created_at INTEGER NOT NULL,
    UNIQUE (pedido_id, cnpj)
  );
  CREATE INDEX IF NOT EXISTS orcamentos_publicos_user ON orcamentos_publicos(user_id, created_at DESC);
  CREATE TABLE IF NOT EXISTS bling_contas (
    company_id TEXT PRIMARY KEY REFERENCES companies(id) ON DELETE CASCADE,
    access_token TEXT NOT NULL,
    refresh_token TEXT NOT NULL,
    expira_em INTEGER NOT NULL,
    margem_pct REAL NOT NULL DEFAULT 0,
    ligada_em INTEGER NOT NULL,
    ultima_leitura INTEGER,
    produtos INTEGER NOT NULL DEFAULT 0,
    erro TEXT
  );
  CREATE TABLE IF NOT EXISTS bling_estados (
    state TEXT PRIMARY KEY,
    company_id TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  ALTER TABLE products ADD COLUMN bling_id TEXT;
  ALTER TABLE products ADD COLUMN bling_custo INTEGER;
  CREATE UNIQUE INDEX IF NOT EXISTS products_bling ON products(company_id, bling_id) WHERE bling_id IS NOT NULL;
  ALTER TABLE orders ADD COLUMN bling_pedido TEXT;
  ALTER TABLE orders ADD COLUMN bling_status TEXT;
  ALTER TABLE nota_prestador_cfg ADD COLUMN regime TEXT NOT NULL DEFAULT 'mei';
  ALTER TABLE nota_prestador_cfg ADD COLUMN aliquota_sn REAL;
  ALTER TABLE nota_prestador_cfg ADD COLUMN im TEXT;
  -- Pasta de documentos de quem trabalha (certidões, cartão CNPJ...), um de cada tipo, com validade e código
  -- de autenticidade. O órgão marca quais quer no pedido; o orçamento leva uma cópia da referência.
  CREATE TABLE IF NOT EXISTS docs_trabalho (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tipo TEXT NOT NULL,
    media_id TEXT NOT NULL,
    mime TEXT NOT NULL,
    validade TEXT,
    codigo TEXT DEFAULT '',
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, tipo)
  );
  ALTER TABLE pedidos_orcamento ADD COLUMN docs_exigidos TEXT NOT NULL DEFAULT '[]';
  ALTER TABLE pedidos_orcamento ADD COLUMN codigo TEXT;
  ALTER TABLE pedidos_orcamento ADD COLUMN hash TEXT;
  CREATE UNIQUE INDEX IF NOT EXISTS pedidos_orcamento_codigo ON pedidos_orcamento(codigo) WHERE codigo IS NOT NULL;
  ALTER TABLE orcamentos_publicos ADD COLUMN docs TEXT NOT NULL DEFAULT '[]';
  -- Pedido profissional: quem pode orçar (MEI, ME, EPP, demais), fotos e arquivos do serviço e se o órgão
  -- quer fotos do serviço pronto. O vencedor manda o relatório final (texto, fotos e compras pelo Realyz).
  ALTER TABLE pedidos_orcamento ADD COLUMN portes TEXT NOT NULL DEFAULT '["mei","me","epp","demais"]';
  ALTER TABLE pedidos_orcamento ADD COLUMN anexos TEXT NOT NULL DEFAULT '[]';
  ALTER TABLE pedidos_orcamento ADD COLUMN exige_fotos INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE orcamentos_publicos ADD COLUMN relatorio TEXT;
  -- Avisos do teto do MEI já mandados no ano (um por nível: atencao, excedeu, desenquadrado).
  CREATE TABLE IF NOT EXISTS mei_avisos (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    ano INTEGER NOT NULL,
    nivel TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, ano, nivel)
  );
  `,
  // Órgão público como perfil (conta própria criada no "Cadastre-se"): descrição, localização, contatos
  // oficiais e vitrine (obras, eventos e ações). Eventos e vendas (ingressos, lanche) usam a loja da conta.
  `
  ALTER TABLE orgaos ADD COLUMN descricao TEXT DEFAULT '';
  ALTER TABLE orgaos ADD COLUMN endereco TEXT DEFAULT '';
  ALTER TABLE orgaos ADD COLUMN lat REAL;
  ALTER TABLE orgaos ADD COLUMN lng REAL;
  ALTER TABLE orgaos ADD COLUMN telefone TEXT DEFAULT '';
  ALTER TABLE orgaos ADD COLUMN email_oficial TEXT DEFAULT '';
  ALTER TABLE orgaos ADD COLUMN site TEXT DEFAULT '';
  ALTER TABLE orgaos ADD COLUMN horario TEXT DEFAULT '';
  ALTER TABLE orgaos ADD COLUMN foto TEXT;
  ALTER TABLE orgaos ADD COLUMN vitrine TEXT NOT NULL DEFAULT '[]';
  -- Campanha comunitária gratuita do órgão (evento da comunidade, solicitação aos prestadores): só ocupa
  -- os espaços de anúncio que sobram depois dos anúncios pagos.
  ALTER TABLE turbinar ADD COLUMN comunitaria INTEGER NOT NULL DEFAULT 0;
  `,
  // Pedido de orçamento ligado a uma licitação do próprio órgão (número do PNCP e/ou número do processo).
  `ALTER TABLE pedidos_orcamento ADD COLUMN licitacao_id TEXT;
  ALTER TABLE pedidos_orcamento ADD COLUMN licitacao_processo TEXT;
  ALTER TABLE pedidos_orcamento ADD COLUMN licitacao_info TEXT;
  CREATE INDEX IF NOT EXISTS pedidos_orcamento_licitacao ON pedidos_orcamento(licitacao_id);`,
  // Conclusão do serviço para o órgão: o órgão aprova o relatório, o prestador paga a taxa do Realyz e só
  // então o órgão gera o QR Code de conclusão (uso único, 24 h), que o prestador lê para encerrar.
  `ALTER TABLE pedidos_orcamento ADD COLUMN relatorio_aprovado_em INTEGER;
  ALTER TABLE pedidos_orcamento ADD COLUMN qr_token TEXT;
  ALTER TABLE pedidos_orcamento ADD COLUMN qr_expira INTEGER;
  ALTER TABLE orcamentos_publicos ADD COLUMN taxa_paga_em INTEGER;
  ALTER TABLE orcamentos_publicos ADD COLUMN lembrete_em INTEGER;`,
  // Avaliação do prestador pelo órgão, depois do serviço concluído (uma por serviço). Forma a reputação
  // por CNPJ, mostrada nos próximos orçamentos e no ranking da cidade.
  `CREATE TABLE IF NOT EXISTS orgao_avaliacoes (
    id TEXT PRIMARY KEY,
    pedido_id TEXT NOT NULL UNIQUE REFERENCES pedidos_orcamento(id) ON DELETE CASCADE,
    orcamento_id TEXT NOT NULL,
    orgao_id TEXT NOT NULL,
    prestador_id TEXT NOT NULL,
    cnpj TEXT NOT NULL,
    ibge TEXT DEFAULT '',
    estrelas INTEGER NOT NULL CHECK (estrelas BETWEEN 1 AND 5),
    qualidade INTEGER,
    prazo INTEGER,
    atendimento INTEGER,
    comentario TEXT DEFAULT '',
    resposta TEXT,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS orgao_avaliacoes_cnpj ON orgao_avaliacoes(cnpj);
  CREATE INDEX IF NOT EXISTS orgao_avaliacoes_ibge ON orgao_avaliacoes(ibge);`,
  // Chave Pix do prestador no orçamento: o órgão paga o total direto nela (o dinheiro não passa pelo Realyz).
  `ALTER TABLE orcamentos_publicos ADD COLUMN chave_pix TEXT;`,
  // Situação do prestador nos serviços para órgãos (por CNPJ): verde, amarelo (atenção), vermelho (em
  // análise: o Realyz para de indicar) e recuperação (voltou depois da retratação aprovada; 3 serviços
  // de teste). A retratação é analisada pelo Realyz (Admin).
  `CREATE TABLE IF NOT EXISTS prest_situacao (
    cnpj TEXT PRIMARY KEY,
    faixa TEXT NOT NULL DEFAULT 'verde' CHECK (faixa IN ('verde','amarelo','vermelho','recuperacao')),
    desde INTEGER NOT NULL,
    motivo TEXT DEFAULT '',
    zerado_em INTEGER NOT NULL DEFAULT 0,
    teste_restantes INTEGER NOT NULL DEFAULT 0,
    retratacao TEXT,
    retratacao_status TEXT NOT NULL DEFAULT 'nenhuma' CHECK (retratacao_status IN ('nenhuma','enviada','aprovada','recusada')),
    retratacao_user TEXT,
    decisao_motivo TEXT,
    decidido_em INTEGER,
    updated_at INTEGER NOT NULL
  );`,
  // Plano Combo: plano da loja + Licitações num plano só, com R$ 5 de desconto por mês.
  `ALTER TABLE loja_planos ADD COLUMN combo INTEGER NOT NULL DEFAULT 0;`,
  // Caixa de interesses e lembretes das licitações: "Tenho interesse" (salvar e lembrar) e "Participar"
  // (começa pelo Realyz). Lembrete 2 dias antes e no dia do fim das propostas.
  `CREATE TABLE IF NOT EXISTS lic_interesses (
    user_id TEXT NOT NULL,
    licitacao_id TEXT NOT NULL,
    tipo TEXT NOT NULL DEFAULT 'interesse' CHECK (tipo IN ('interesse','participando')),
    aviso_2d INTEGER NOT NULL DEFAULT 0,
    aviso_dia INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, licitacao_id)
  );`,
  // Músicas Premium (sem propaganda e músicas guardadas no celular): os primeiros meses grátis e depois
  // mensal pela carteira. ate = até quando vale; o app guarda essa data para bloquear as guardadas.
  `CREATE TABLE IF NOT EXISTS musica_premium (
    user_id TEXT PRIMARY KEY,
    gratis_ate INTEGER NOT NULL,
    ate INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'ok' CHECK (status IN ('ok','atrasado','cancelado')),
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );`,
  // Loja com catálogo grande (dez/2026): setor e subgrupo de cada produto; no catálogo do fornecedor (Bling),
  // a loja escolhe o que aparece (bling_escondido) e o que saiu do fornecedor fica marcado (bling_fora).
  `ALTER TABLE products ADD COLUMN setor TEXT;
  ALTER TABLE products ADD COLUMN grupo TEXT;
  ALTER TABLE products ADD COLUMN bling_escondido INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE products ADD COLUMN bling_fora INTEGER NOT NULL DEFAULT 0;
  CREATE INDEX IF NOT EXISTS products_setor ON products(setor, grupo, active);
  ALTER TABLE bling_contas ADD COLUMN escolher INTEGER NOT NULL DEFAULT 0;`,
  // Jogos em 3D: o melhor resultado de cada pessoa em cada fase (ranking).
  `CREATE TABLE IF NOT EXISTS jogos_fases (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    jogo TEXT NOT NULL,
    fase INTEGER NOT NULL,
    completa INTEGER NOT NULL DEFAULT 0,
    letras INTEGER NOT NULL DEFAULT 0,
    moedas INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, jogo, fase)
  );
  CREATE INDEX IF NOT EXISTS jogos_fases_rank ON jogos_fases(jogo, fase, completa DESC, moedas DESC);`,
  // Prestador que encerrou o perfil: o cadastro sai de "providers" (some da busca e deixa de ser negócio) e
  // fica guardado aqui. Se voltar um dia, recupera a nota e a posição que tinha.
  `
  CREATE TABLE IF NOT EXISTS providers_encerrados (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    dados TEXT NOT NULL,
    encerrado_em INTEGER NOT NULL
  );`,
  // Realyz Lendas (modo história): o personagem da pessoa, guardado na conta para abrir em qualquer aparelho.
  `
  CREATE TABLE IF NOT EXISTS jogos_lendas (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    criado INTEGER NOT NULL,
    xp_total INTEGER NOT NULL,
    nivel INTEGER NOT NULL,
    dados TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );`,
  // Realyz Ascensão (jogo de história): personagem, itens e mercado. a_venda = preço em ouro do jogo (0 = na bolsa).
  // O ouro é só do jogo: não compra nem vira dinheiro de verdade.
  `CREATE TABLE IF NOT EXISTS rpg_personagens (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    nome TEXT NOT NULL COLLATE NOCASE UNIQUE,
    classe TEXT NOT NULL,
    nivel INTEGER NOT NULL DEFAULT 0,
    xp INTEGER NOT NULL DEFAULT 0,
    ouro INTEGER NOT NULL DEFAULT 30 CHECK (ouro >= 0),
    torre INTEGER NOT NULL DEFAULT 0,
    visual TEXT NOT NULL DEFAULT '{}',
    missoes TEXT NOT NULL DEFAULT '{}',
    servos TEXT NOT NULL DEFAULT '[]',
    pocoes TEXT NOT NULL DEFAULT '{"vida":5,"mana":3}',
    criado INTEGER NOT NULL,
    visto INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS rpg_itens (
    id TEXT PRIMARY KEY,
    dono TEXT NOT NULL REFERENCES rpg_personagens(user_id) ON DELETE CASCADE,
    espaco TEXT NOT NULL,
    nome TEXT NOT NULL,
    nv INTEGER NOT NULL,
    rar INTEGER NOT NULL,
    classe TEXT,
    at TEXT NOT NULL,
    usando INTEGER NOT NULL DEFAULT 0,
    a_venda INTEGER NOT NULL DEFAULT 0 CHECK (a_venda >= 0),
    criado INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS rpg_itens_dono ON rpg_itens(dono, a_venda);
  CREATE INDEX IF NOT EXISTS rpg_itens_venda ON rpg_itens(a_venda, criado DESC);`,

  // Campeões contratados (com ouro do jogo) para a próxima aventura: [{ classe, nv }].
  `ALTER TABLE rpg_personagens ADD COLUMN campeoes TEXT NOT NULL DEFAULT '[]';`,

  // Realyz Lendas: cópia de segurança por dia de cada herói (itens, depósito, casas), para nunca perder um personagem.
  `CREATE TABLE IF NOT EXISTS jogos_lendas_copias (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    criado INTEGER NOT NULL,
    dia INTEGER NOT NULL,
    nome TEXT NOT NULL,
    nivel INTEGER NOT NULL,
    xp_total INTEGER NOT NULL,
    dados TEXT NOT NULL,
    em INTEGER NOT NULL,
    PRIMARY KEY (user_id, criado, dia)
  );`,
  // Bolso Cheio: o dinheiro da casa, uma linha por anotação (server/src/routes/bolso.js).
  `CREATE TABLE IF NOT EXISTS bolso_itens (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    id TEXT NOT NULL,
    seq INTEGER NOT NULL,
    em INTEGER NOT NULL,
    apagado INTEGER NOT NULL DEFAULT 0,
    dados TEXT NOT NULL,
    PRIMARY KEY (user_id, id)
  );
  CREATE INDEX IF NOT EXISTS idx_bolso_seq ON bolso_itens (user_id, seq);`,
  // Botão da propaganda (server/src/botaoAnuncio.js): nos posts, os toques e o pedido que veio dela.
  `ALTER TABLE posts ADD COLUMN cta TEXT;
  ALTER TABLE orders ADD COLUMN anuncio TEXT;
  ALTER TABLE staff_atribuicoes ADD COLUMN fixo INTEGER NOT NULL DEFAULT 0;
  CREATE TABLE IF NOT EXISTS anuncio_toques (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    company_id TEXT NOT NULL,
    tipo TEXT NOT NULL,
    alvo TEXT NOT NULL,
    acao TEXT NOT NULL,
    em INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_toques_pessoa ON anuncio_toques (user_id, company_id, em);
  CREATE INDEX IF NOT EXISTS idx_toques_alvo ON anuncio_toques (tipo, alvo);
  CREATE INDEX IF NOT EXISTS idx_orders_anuncio ON orders (anuncio);`,
  // Realyz Lendas: heróis ajustados pelo administrador do jogo (server/src/lendasAjustes.js) e como eram antes.
  `CREATE TABLE IF NOT EXISTS jogos_ajustes (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    antes TEXT NOT NULL,
    em INTEGER NOT NULL
  );`,
  // Realyz Lendas: Cristais, Premium e itens de treino (server/src/lendasPremium.js).
  `CREATE TABLE IF NOT EXISTS lendas_conta (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    cristais INTEGER NOT NULL DEFAULT 0 CHECK (cristais >= 0),
    premium_ate INTEGER NOT NULL DEFAULT 0,
    treino_em INTEGER NOT NULL DEFAULT 0,
    teste_dia INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS lendas_itens (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    item TEXT NOT NULL,
    usos INTEGER NOT NULL CHECK (usos >= 0),
    teste INTEGER NOT NULL DEFAULT 0,
    em INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_lendas_itens ON lendas_itens (user_id, item);
  CREATE TABLE IF NOT EXISTS lendas_extrato (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    cristais INTEGER NOT NULL,
    oque TEXT NOT NULL,
    chave TEXT NOT NULL,
    em INTEGER NOT NULL,
    UNIQUE (user_id, chave)
  );`,
  // De novo a jogos_ajustes: ela entrou acima no meio da lista, e o servidor no ar (que já tinha passado daquele ponto) pulou a criação.
  // Mudança nova no banco entra SEMPRE no fim da lista.
  `CREATE TABLE IF NOT EXISTS jogos_ajustes (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    antes TEXT NOT NULL,
    em INTEGER NOT NULL
  );`,
  // Realyz Lendas: livro dos itens (de quem é cada um) e situação de cada conta, para ninguém passar item falso ou copiado (server/src/lendasItens.js).
  `CREATE TABLE IF NOT EXISTS jogos_lendas_itens (
    chave TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    r INTEGER NOT NULL,
    em INTEGER NOT NULL,
    antes INTEGER NOT NULL DEFAULT 0,
    ganho TEXT NOT NULL DEFAULT ''
  ) WITHOUT ROWID;
  CREATE INDEX IF NOT EXISTS idx_lendas_itens_ganho ON jogos_lendas_itens (ganho, em);
  CREATE INDEX IF NOT EXISTS idx_lendas_itens_dono ON jogos_lendas_itens (user_id);
  CREATE TABLE IF NOT EXISTS jogos_lendas_conta (
    user_id TEXT PRIMARY KEY,
    nivel INTEGER NOT NULL,
    caca REAL NOT NULL,
    ouro REAL NOT NULL,
    em INTEGER NOT NULL
  );`,
  // Realyz Lendas: mercado entre jogadores (server/src/lendasMercado.js): anúncios, entregas esperando a pessoa e pedidos já respondidos.
  `CREATE TABLE IF NOT EXISTS jogos_lendas_mercado (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    nome TEXT NOT NULL,
    carga TEXT NOT NULL,
    preco INTEGER NOT NULL,
    em INTEGER NOT NULL,
    ate INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_lendas_mercado_ate ON jogos_lendas_mercado (ate);
  CREATE INDEX IF NOT EXISTS idx_lendas_mercado_dono ON jogos_lendas_mercado (user_id);
  CREATE TABLE IF NOT EXISTS jogos_lendas_caixa (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    carga TEXT NOT NULL,
    txt TEXT NOT NULL,
    em INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_lendas_caixa_dono ON jogos_lendas_caixa (user_id, em);
  CREATE TABLE IF NOT EXISTS jogos_lendas_pedido (
    k TEXT NOT NULL,
    user_id TEXT NOT NULL,
    res TEXT NOT NULL,
    em INTEGER NOT NULL,
    PRIMARY KEY (k, user_id)
  ) WITHOUT ROWID;`,
  // Realyz Lendas: como cada herói estava quando um aparelho e a conta se encontraram, para somar dois aparelhos sem internet (server/src/lendasFotos.js).
  `CREATE TABLE IF NOT EXISTS jogos_lendas_fotos (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    criado INTEGER NOT NULL,
    quem TEXT NOT NULL,
    mexeu INTEGER NOT NULL,
    seq INTEGER NOT NULL,
    dados BLOB NOT NULL,
    PRIMARY KEY (user_id, criado, quem, mexeu)
  );`,
  // Realyz Lendas: vitrine e janela das casas (server/src/lendasCasas.js): em que casa o anúncio aparece e como cada morador arrumou a sala.
  `ALTER TABLE jogos_lendas_mercado ADD COLUMN casa TEXT;
  CREATE INDEX IF NOT EXISTS idx_lendas_mercado_casa ON jogos_lendas_mercado (casa);
  CREATE TABLE IF NOT EXISTS jogos_lendas_casa (
    user_id TEXT NOT NULL,
    casa TEXT NOT NULL,
    nome TEXT NOT NULL,
    nivel INTEGER NOT NULL,
    moveis TEXT NOT NULL,
    estrelas INTEGER NOT NULL DEFAULT 0,
    em INTEGER NOT NULL,
    PRIMARY KEY (user_id, casa)
  );
  CREATE INDEX IF NOT EXISTS idx_lendas_casa ON jogos_lendas_casa (casa, em);`,
  // Realyz Lendas: os itens que o dono deixa à mostra na galeria da casa (só para ver; não saem do herói).
  `ALTER TABLE jogos_lendas_casa ADD COLUMN itens TEXT NOT NULL DEFAULT '[]';`,
  // Realyz Lendas: a loja que cada dono monta ao lado da casa (nome, estilo, cor do pano e ordem dos itens).
  `ALTER TABLE jogos_lendas_casa ADD COLUMN loja TEXT;`,
  // Realyz Lendas: barco de guerra da equipe (server/src/lendasBarcos.js): quanto já foi pago, quando fica pronto e quem é da tripulação.
  `CREATE TABLE IF NOT EXISTS jogos_lendas_barco (
    id TEXT PRIMARY KEY,
    nome TEXT NOT NULL,
    estilo TEXT NOT NULL,
    pago INTEGER NOT NULL DEFAULT 0,
    vida INTEGER NOT NULL DEFAULT 100,
    pronto INTEGER NOT NULL DEFAULT 0,
    em INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS jogos_lendas_barco_gente (
    user_id TEXT PRIMARY KEY,
    barco TEXT NOT NULL,
    nome TEXT NOT NULL,
    classe TEXT NOT NULL,
    nivel INTEGER NOT NULL,
    deu INTEGER NOT NULL DEFAULT 0,
    em INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_lendas_barco_gente ON jogos_lendas_barco_gente (barco);`,
];

export function openDb(file) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  // WAL + synchronous NORMAL: gravações bem mais rápidas e ainda seguras (o recomendado para WAL);
  // cache maior e tabelas temporárias na memória deixam as leituras mais rápidas.
  db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA cache_size = -32000; PRAGMA temp_store = MEMORY;');
  // Busca sem acento ("tenis" acha "Tênis").
  db.function('sem_acento', { deterministic: true }, (t) => semAcento(t));
  const { user_version: v } = db.prepare('PRAGMA user_version').get();
  for (let i = v; i < MIGRATIONS.length; i++) {
    db.exec('BEGIN');
    try {
      db.exec(MIGRATIONS[i]);
      db.exec(`PRAGMA user_version = ${i + 1}`);
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  }
  // Conta do sistema: recebe as taxas do Realyz (presentes, lives, vendas).
  db.prepare(`INSERT OR IGNORE INTO users (id, kind, name, username, roles, created_at) VALUES ('realys', 'sistema', 'Realyz', 'realys', '["sistema"]', ?)`).run(Date.now());
  db.prepare(`INSERT OR IGNORE INTO wallets (user_id) VALUES ('realys')`).run();
  classificarPendentes(db);
  return db;
}

// Executa várias operações como uma só: ou tudo dá certo, ou nada é gravado.
export function tx(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const r = fn();
    db.exec('COMMIT');
    return r;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}
