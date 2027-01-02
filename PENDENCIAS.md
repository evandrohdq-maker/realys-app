# O que ainda falta para finalizar o Realys

Lista viva: o que já foi combinado e ficou para depois. Atualizada em novembro de 2026.

## Realyz Lendas — pronto e NÃO PUBLICADO (Evandro, 02/01/2027, 00h43 a 01h31)
- [x] Aura (tecla V; segurar apaga): lado Divino (dourado, devolve vida) e Sombrio (roxo, +20% de dano). Queima mana, volta 60 s depois de apagar. O AUTO só cura com ela acesa
- [x] 4 poderes próprios da aura para Druida, Ladrão e Necromante (`aurapod9.js`)
- [ ] 4 poderes próprios da aura para Guerreiro, Arqueiro, Mago, Paladino, Assassino e Monge (por enquanto usam os de todos)
- [x] X troca o elemento; quem luta com arma encanta a própria arma
- [x] Druida chama criaturas mais fortes conforme o nível (Lobo Alfa até Dragão Esmeralda), em forma de espírito, por poucos segundos, sem atravessar parede
- [x] Caça acaba para quem fica parado (tocas, acampamentos e ilhas); troll bate mais rápido
- [ ] Decidir: recarga da aura (60 s?) e a mana que as Raízes devolvem ao Druida
- [ ] Testar a aura com dois jogadores

## Realyz Lendas e Estúdio Vitrine (27/12/2026)

- [ ] Criaturas e campo (Evandro, 29/12/2026, noite), nesta ordem: 1) cobras do campo refeitas (feito); 2) voadoras com mira um pouco acima (flecha, magia e arma de perto até onde alcança), borboletas sombrias e fadas de outro mundo; 3) aranhas que descem das paredes; 4) no campo, fora das masmorras: milharais, florestas negras e assombradas, entes e druidas, corvos em volta dos cemitérios, águias nas árvores, peçonhentos, enxames pequenos que machucam pela quantidade, morcegos enormes em cavernas, tocas de onde saem os ursos; 5) estradas: vilas devastadas, pontos seguros, mercante parado vendendo potes, lugares mais distantes.
- [x] Necromante: criatura convencida com cara de morta-viva, +25% de ataque, 15% de chance de crítico, dura no máximo 1 minuto e meio.
- [ ] Mundo reverso, primeira parte (Evandro, 29/12/2026): em cada ilha, uma masmorra por profissão com os heróis do mundo reverso como inimigos (ex.: druidas reversos na ilha do gelo, magos reversos na dos necromantes). Os itens por profissão já caem.
- [ ] Fechar 100 masmorras depois da ilha inicial (hoje são 96) e encher os mapas de criaturas.
- [ ] Golpes diferentes para chefes da mesma família (hoje 43 livros para 116 chefes).
- [ ] Criaturas novas no estilo do orc: urso, troll, medusa, goblins, esqueletos e os outros chefes.
- [x] Modo AUTO, cura de um amigo, runas em área, treino, teclas à escolha, magias novas, nível até 1000, roda até o 500 e segunda até o 1000.
- [ ] Preços dos Cristais e do Premium (server/src/lendasPremium.js): o Evandro aprova e então `LENDAS_VENDA=true` no `.env`. Até lá, todos têm o Premium de graça.
- [ ] Conferir jogando: tempo para subir de nível, força dos bichos, cura do Druida em equipe.
- [ ] Cidades maiores divididas em quadras: casas de luxo, baratas, grandes, pequenas, com sacada, fonte, flores, quintal e árvores. Casa só para Premium quando sair da fase de testes.
- [x] Equipe: passar itens, potes, comida e runas para o amigo, largar no chão para a equipe, e passar suprimentos sozinho (27/12/2026). Só entre quem está na mesma equipe e no mesmo lugar.
- [x] Mesa de troca com qualquer jogador que esteja perto no mapa (botão direito no item).
- [x] Masmorra: 2 levas, 30 segundos depois da última criatura nasce de novo; XP 1/3 menor e mais 1/3 do nível 500 em diante; vencida, fecha por 1 hora para o herói que saiu; opção de continuar caçando sem o chefe.
- [x] XP da equipe só para quem atacou no último minuto; no campo, até 100 metros (27/12/2026).
- [x] Conferência de itens: livro no servidor diz de quem é cada item; item impossível, copiado ou em quantidade impossível não passa para outro jogador (27/12/2026). O encantamento precisa entrar nela (a chave do item não pode mudar ao encantar).
- [x] Curar aliado de perto conta para a XP da equipe.
- [ ] Encantar itens (próxima etapa, pedido do Evandro em 27/12/2026):
  - arma: roubar vida, roubar mana, crítico e elemento (fogo, gelo...);
  - armadura: proteção contra elementos e mais defesa; escudo: defesa e proteção contra elementos;
  - botas: mais velocidade e defesa; colares e anéis: pontos nas habilidades e proteção.
  - custo caro, conforme o que dá: de 250 mil (mínimo) a 700 mil de ouro (máximo). Três tipos: normal, médio e poderoso, com nomes chamativos de jogo;
  - duração: 24 horas de batalha, contando para baixo. Só gasta em modo de batalha (`emBat`); fora dela e dentro das cidades não gasta;
  - item encantado pode ser trocado, vendido ou doado, cada jogador decide; a mesa de troca mostra o encantamento e o tempo que resta;
  - vender item encantado na loja só com uma segunda confirmação do jogador; os botões de vender vários de uma vez (comuns e incomuns, Vender tudo) nunca incluem item encantado;
  - Campo novo no item: incluir em `CAMPOS`/`ATR` de server/src/lendasTroca.js.
- [ ] Vender na loja anel de invisibilidade e anel de velocidade, cada um com 10 minutos de duração (pedido do Evandro em 27/12/2026).
- [x] Lojinhas com balcão, itens por profissão em rodízio na equipe, bênção do templo, Amuleto da Guarda, perda de nível e mochila que cai no lugar (jogos3d/src/morte.js).
- [ ] Luta entre jogadores com o dano contado no servidor; o corpo do outro jogador e itens largados trancam o caminho. O dano em jogador é outra conta, separada do dano em criatura: entre dois heróis do mesmo nível (ex.: 128 x 128) uma magia tira uns 30% da vida, sobe com o nível mágico e com o nível, e nunca mata de uma vez. Equilíbrio de duelo.
- [ ] Runa de morte (nome próprio) forte contra jogador e também contra criatura.
- [ ] Equipamentos com proteção por elemento (morte, fogo, gelo...): cerca de 10% a menos de dano daquele elemento.
- [ ] Guildas com casa e território. Guerra: vence quem tiver a maioria no território inimigo por 30 minutos; quem morre renasce na própria guilda; as duas podem invadir ao mesmo tempo; a guilda escolhe quem defende e quem ataca.
- [ ] A guerra acontece num lugar só dela: dois castelos, um de cada lado de uma montanha. As guildas são teleportadas para lá.
- [x] Ilhas dos Dragões (150), dos Necromantes (200, entra no 170) e dos Demônios (380, entra no 350), 10 campos abertos do 200 ao 500, barqueiro com abas, criptas que enchem de novo em 30 s, chefes com golpes próprios.
- [x] Mapa 3 vezes maior (27/12/2026): masmorras longe da cidade, áreas de caça na estrada até cada uma, 10 masmorras em cada ilha do mar (90 no total) e entradas com a cara de quem mora lá (20 tipos).
- [x] Submundo (Ilha dos Demônios, Terras Infernais e Campo dos Senhores), teias nas criptas de aranha, música por povo e voz da equipe mais alta e clara (27/12/2026).
- [x] Criptas: cada equipe (e quem entra sozinho) tem a própria cópia, com teste em server/test/lendas-vivo.test.js. O mapa aberto continua igual para todos.
- [ ] Conferir com o Evandro: distância até as masmorras, quantidade de criaturas no caminho e se os campos de caça abertos também devem ter masmorras.
- [x] Caçar em equipe no mapa aberto (campos e ilhas) vendo as MESMAS criaturas.
- [ ] Ilhas do 500 ao 1000 com versões maiores das criaturas.
- [x] XP das masmorras refeita (29/12/2026): 0 ao 100 na primeira ilha, 100 ao 1000 no mar, 4 vitórias por masmorra e 12 horas fechada; equipe de 5; magias em área miram o grupo maior.
- [x] Dividir o loot e o ouro da caçada com a equipe; chefe invisível para parte da equipe; portal para a cidade (29/12/2026).
- [x] Magias do Assassino com animação própria (vultos, cortes cruzados, giro no ar, mergulho).
- [x] Criaturas do Necromante: atacar mais rápido e usar as magias da criatura copiada.
- [x] Item da equipe vai sozinho para quem é da profissão e melhora com ele; magia de ataque só sai com criatura ao alcance; livro de magia abre ao lançar (30/12/2026).
- [ ] Terra dos Pequeninos, Terra dos Mestiços e Montanhas dos Monges nos mapas (também na primeira ilha), com ponto seguro, mercador de potes e milharal.
- [x] Azrakar, o Senhor do Abismo (arte do Evandro, 28/12/2026): corpo 3D novo e quatro poderes (explosão de lava, invocação, fogo infernal e corrupção) no Trono do Senhor Demônio.
- [ ] Azrakar como Chefe Mundial: aparece em horário marcado no mapa aberto, vida única guardada no servidor, todos os jogadores batem no mesmo e o prêmio vai para quem participou.
- [x] Prêmio do Azrakar: uma peça Épica ou Lendária "do Abismo" por vitória.
- [ ] Armas e armaduras do Abismo com desenho próprio (hoje usam o desenho das outras).
- [x] Família de demônios no estilo do Azrakar: Diabrete, Guerreiro Infernal, Necromante do Abismo e Bruto do Abismo.
- [ ] Súcubo ainda usa o corpo antigo.
- [ ] Castelos e torres para invadir; masmorras com cenários novos.
- [ ] Missões grandes (quests) em equipe, em que um depende do outro.
- [ ] Botões das propagandas (Comprar agora, Saiba mais, Fale conosco): servidor pronto; falta testar e publicar as telas.
- [ ] Estúdio Vitrine profissional: desenho e som escritos (public/vitrine-cena.js e vitrine-som.js); faltam a tela, o vídeo e o comercial de rádio.

## Visual "Luz" e Loja com catálogo grande (25/12/2026)

- [x] Visual novo (src/luz.js, src/theme.js, src/components/Aurora.js, IconeLuz.js). Versão anterior: ramo `backup-antes-do-visual-luz`.
- [x] Produtos das lojas reais entram nos setores, na Vitrine e na busca, com "Ver mais" (antes: só os 100 primeiros e só os patrocinados na Vitrine).
- [x] Fornecedor (Bling): a loja escolhe os produtos, vê custo, preço e quanto sobra, e é avisada quando não há lucro.
- [ ] Peso e medidas dos produtos do Bling (o frete usa a caixa padrão enquanto o fornecedor não informa).
- [ ] Ligação direta com a Dropify e a DSLite (depende da resposta delas e da conta de revenda).

## Licitações, orçamentos de órgãos públicos, nota ME/EPP e Bling/WeDrop (feito em 19/12/2026)

Guia completo: `server/licitacoes-LEIA-ME.md`.
- [ ] Atualizar o servidor (as licitações do RS aparecem sozinhas em até 3 horas).
- [ ] Certificado e-CNPJ A1 do Realyz e ligar a nota (`NOTA_PRESTADOR_ATIVA=true`), testando antes na produção restrita.
- [ ] Criar o aplicativo "Realyz" no Bling e pôr `BLING_CLIENT_ID`, `BLING_CLIENT_SECRET` e `BLING_REDIRECT_URI` no `.env`.
- [ ] Pedido de teste com um produto da WeDrop (conferir no Bling e na WeDrop).
- [ ] Contador ou advogado de licitações: conferir a cobrança dos 5% em compras com verba pública.

## Realyz Cursos e Livraria (publicado em 14/12/2026)

- [ ] **Tarifas da GetNet** (cartão e link de pagamento) em `server/src/cursosTaxas.js` › `meios`. Pix já está sem tarifa.
- [ ] **Consulta financeira** de todas as taxas e do orçamento do Realyz (combinada para depois).
- [ ] Conferir no servidor que os 10 livros da Livraria baixaram (aparecem com preço, não "Em preparo").
- [ ] Livraria completa (mais livros e editoras): próxima etapa.

## Venda de planos de internet: Coprel Telecom, depois Claro (servidor feito em 15/12/2026)

Feito no servidor (src/routes/internet.js, src/viabilidade.js; teste: server/test/internet.test.js):
operadora cadastra planos (por cidade), o modelo de contrato dela e liga ou não a auditoria; sobe o KMZ/KML de
viabilidade (HP) e o cliente pesquisa por CEP + número, rua + número ou GPS (só vê "tem" ou "não tem");
vitrine de planos; catálogo de planos enviado pelo vendedor na conversa (cartão na mensagem); contratar com
aceite de envio dos dados (LGPD), contrato da operadora preenchido e assinado com o rosto (hash SHA-256);
pedido no CRM da operadora (novo, em análise, aprovado, agendado, instalado, cancelado, recusado), com a regra
de auditoria (não aprova sem a gravação); pasta do cliente (ficha, comprovante de identidade, contrato,
gravação, foto do documento se a operadora pedir) e planilha CSV por link de 15 min; comissão por instalação
(R$ 80 padrão), em cobrança após 30 dias sem cancelar. Vendedores da operadora usam tudo pelo painel de
funcionário (rotas liberadas em routes/equipe.js).
- [x] **Telas no app (15/12/2026)**: menu ⋮ › Prestação de serviços › Internet para casa (planos, "Tem internet
      na minha casa?", contratar com o rosto, Meus pedidos); cartão do catálogo na conversa; Painel da empresa ›
      Internet (pedidos, planos, contrato + anexos PDF, auditoria, foto do documento, KMZ); aba Internet no painel
      do vendedor (pedidos com dono, Assumir, agendar, auditoria MP3, pasta do cliente, planilha) e botão de
      mandar planos na conversa; Administrador › Cadastros › Operadoras de internet (carregar o contrato e os
      anexos que a operadora mandou); vínculo do vendedor no convite (CLT, MEI com CNPJ, revenda) e termo v2.
- [ ] **Teste prático no celular** com uma operadora de teste: contrato, plano, KMZ, vendedor, cliente e pedido.
- [x] **Ligação de auditoria gravada (15/12/2026)**: botão "Iniciar auditoria" na conversa com o cliente (vendedor
      e conta da operadora) e no pedido; o cliente recebe o chamado com o aviso de gravação em qualquer tela; a voz
      passa pelo servidor de vídeo (aud/<id>/v e aud/<id>/c), o servidor grava pelo HLS e junta num MP3 que vai
      sozinho para o pedido (src/auditoriaVoz.js). Chave liga/desliga a auditoria na aba Pedidos e em Contrato.
- [ ] **Testar a ligação de auditoria no celular** (dois aparelhos, um no 4G): conferir que o HLS de áudio do
      MediaMTX grava as duas vozes e que o MP3 sai com as duas falas.
- [ ] Contrato de parceria com a operadora (3 meses, sem renovação automática, exclusividade só regional) e
      cláusula de proteção de dados (LGPD); advogado revisar.
- [ ] Pedir à operadora o KMZ e os nomes dos campos (CEP, logradouro, número) para conferir a importação.

## Servidor (feito em novembro de 2026)

- [x] **Servidor do app** na Hetzner (ubuntu-8gb-fsn1-1, Alemanha, 8 GB, IP 91.98.12.204), em
      https://api.realyz.com.br. Atualizar: `bash /opt/realys/server/deploy/update.sh`.
- [x] **Servidor de vídeo** (MediaMTX + coturn) instalado na mesma VPS em 21/11/2026, em
      https://video.realyz.com.br; VIDEO_* e TURN_* no .env do app. Quando crescer, mudar para uma VPS
      só de vídeo (Hetzner CX22/CAX11, 20 TB de tráfego) com `server/deploy/video/setup-video.sh`.
- [x] **Domínios**: `api.` e `video.` apontando para o servidor (DNS no Registro.br).
- [x] **Notificações**: chave da conta de serviço do Firebase (projeto realyz-70ae7) no servidor,
      em /opt/realys/server/data/firebase-conta-servico.json (FIREBASE_SERVICE_ACCOUNT no .env).
- [ ] **Testar no celular com o APK novo**: notificação com o app fechado, live de um celular para
      outro e chamada de vídeo (uma no Wi-Fi e outra no 4G, para testar o retransmissor TURN).
- [ ] **Pix de verdade** (Santander): credenciais do portal de desenvolvedores + certificado A1 no
      .env (PIX_*), e depois desligar os depósitos de teste (TEST_DEPOSITS=false).

## Hall de criação de conta e "Continuar com Google" (feito em 12/12/2026)

- [x] Hall acessível (Letra maior, Ouvir a tela), cadastro em 3 passos (e-mail → nome e senha com
      confirmação → código), "Conta criada" com o Modo visitante e "Termine seu cadastro para comprar"
      (e-mail, CPF e nascimento, celular, biometria). Termo de Adesão v24 (item 2).
- [ ] **Ligar o Google**: no Google Cloud (projeto do Firebase realyz-70ae7) › APIs e serviços ›
      Credenciais › Criar ID do cliente OAuth: (1) "Aplicativo da Web", origens https://realyz.com.br e
      https://www.realyz.com.br; (2) "Android", pacote com.realys.app + SHA-1 da chave que assina o APK
      (o APK de hoje, demo-611, é assinado com SHA-1 5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25,
      que é a chave de testes padrão do Expo). Colar o ID Web em
      GOOGLE_WEB_CLIENT_ID no .env do servidor e reiniciar. O app pega o ID do servidor sozinho.
- [ ] Testar no celular: Continuar com Google (conta nova e conta que já existia com o mesmo e-mail).
- [ ] **Chave própria para assinar o APK**: hoje o APK sai assinado com a chave de testes padrão (pública).
      Antes do lançamento, criar a chave do Realyz (guardada como segredo no GitHub) e, ao trocar, cadastrar
      o SHA-1 novo no client ID Android do Google. Quem já tem o app instala de novo uma vez.

## Repositório privado: site e APK no próprio servidor (preparado em 23/11/2026)

- [ ] **Token só de leitura do GitHub** (Fine-grained token, só o realys-app, Contents: Read-only) e rodar
      `bash /opt/realys/server/deploy/ligar-github-privado.sh` na VPS (pede o token, liga o update e o Caddy).
- [ ] **DNS no Registro.br**: entradas A de realyz.com.br (185.199.x.x, GitHub) → uma só para 91.98.12.204;
      CNAME www → realyz.com.br.
- [ ] Conferir: https://realyz.com.br abre o site, https://api.realyz.com.br/app/versao mostra o build do APK.
- [ ] Limite do GitHub em repositório privado: 2.000 minutos/mês no plano grátis (cada APK ~15–20 min).
      Se estourar: voltar para público (não há mais senha no código depois do #66) ou GitHub Pro.

## Lives com o servidor (feito em 28/11/2026) — testar no próximo APK

- [x] Comentários, curtidas e presentes das lives de verdade passam pelo servidor (GET /lives/:id/feed,
      POST /lives/:id/comments e /likes). Antes ficavam só no aparelho de quem escrevia, e a contagem de
      quem assiste ficava sempre em 0.
- [x] Quem transmite vê se a live está saindo de verdade: faixa verde "Transmitindo · X Mbps", amarela
      (internet fraca), vermelha (caiu) ou cinza "Demonstração: sua live NÃO está saindo" com o motivo.
- [x] Telinha por cima do jogo (Android, LiveOverlay.kt): bolinha AO VIVO com tempo e 👁, borda com a cor
      do sinal, pisca dourada com presente; um toque abre comentários, curtidas e os botões Mic, Pausar,
      Realyz e Encerrar (dois toques). Pede "Sobrepor a outros apps" antes de iniciar a live de tela.
- [ ] Testar: celular A transmite a tela (MOBA) e celular B (ou o site) assiste e comenta; conferir que
      a bolinha mostra quem assiste e que os comentários chegam com o jogo aberto.
- [ ] Depois: mini prévia do vídeo dentro da telinha (o que o público está vendo).

## Compartilhar a tela (Arena Gamer e Hub de Negócios) — testar no primeiro APK com o servidor

- [ ] **Minimizar o Re@lys com a tela sendo transmitida**: o jogo (ou qualquer app) tem que continuar indo
      para a sala e para a live. As permissões FOREGROUND_SERVICE_MEDIA_PROJECTION já estão no app.json; se
      no Android 14+ a transmissão parar ao minimizar, conferir o serviço em primeiro plano do react-native-webrtc
      (já é ligado pelo módulo RealysUpdater, enableMediaProjectionService).
- [ ] **Live + sala ao mesmo tempo**: a captura é uma só (src/video.js) e vai para os dois. Conferir o
      uso de internet do celular (dois envios de vídeo, ~2 a 5 Mbps no total).
- [ ] Pausa automática: carteira, Pix, login, biometria, conversas privadas e qualquer campo de senha
      do Re@lys já pausam. Senhas de OUTROS apps: o Android 15+ esconde sozinho e os apps de banco ficam
      pretos na transmissão; conferir em Android 12–14.
- [ ] Rever com advogado as regras de vídeo ao vivo (ECA Digital, ANPD: caso Discord, ago/2026).

## Hospedagem e FNRH (feito em 05/12/2026) — testar com um hotel de verdade

- [x] Aba **Hospedagem** (cliente: Serviços › Hotelaria, menu ⋮ e Lotus) e **Painel › Hospedagem** (empresa):
      hotel, pousada, hostel, temporada e quarto mensal. Sem anúncios fictícios: cidade sem anúncio mostra
      o cartão "Sua hospedagem aqui".
- [x] Reserva com o titular verificado; hotel/pousada pede a ficha de todos os hóspedes; temporada com o
      titular responsável (ou todos os adultos verificados, se o anfitrião quiser); menores só com a
      declaração do responsável. Valor retido pela Garantia Realyz e liberado no check-in (10% do Realyz).
- [x] Envio direto à FNRH (API v2, server/src/fnrh.js): chave da API do hotel cifrada, teste obrigatório
      antes de enviar, envio automático na reserva, check-in, check-out, não comparecimento e cancelamento.
      Dados pessoais dos hóspedes apagados 90 dias depois do fim da reserva.
- [ ] **Homologação com um hotel piloto de Passo Fundo**: gerar a chave no ambiente de homologação
      (orientação "Ambiente de Homologação do Gov.br" no site do Ministério do Turismo), fazer uma reserva
      de teste e conferir no módulo do meio de hospedagem. A própria documentação da API tem diferenças
      entre a referência e os exemplos (caminhos e aninhamento de `contato`/`documento_id`); se a FNRH
      recusar algum campo, ajustar só `hospedeFnrh()` em server/src/fnrh.js. Suporte Serpro:
      https://form.omni.serpro.gov.br/geral?codigo=3490
- [ ] Rever com advogado/contador: termo da reserva (responsabilidade do titular, LGPD, ECA para menores)
      e a política de cancelamento (grátis até 48 h antes da entrada).

## Músicas de fora do Realyz: Apple Music e YouTube (feito em 09/12/2026)

- [x] Busca fora do Realyz (só quando a pessoa aperta buscar) e "Sugestões para você" pelos estilos que ela
      mais ouve. Apple Music: prévia de 30 s com o botão "Ouvir no Apple Music". YouTube: clipe no player oficial.
      Nunca vendidas, baixadas, nem postas em playlist/offline. Deezer e Spotify ficaram de fora pelos termos deles.
- [ ] **Chave do YouTube**: no Google Cloud (projeto do Firebase realyz-70ae7), ligar a "YouTube Data API v3",
      criar uma chave de API e pôr `YOUTUBE_API_KEY=` no .env do servidor. Sem ela, só aparece o Apple Music.
      Cota grátis: 10 mil pontos por dia (cada busca nova gasta 100; buscas repetidas vêm do cache por 7 dias,
      salvo em data/musica-externa-youtube.json). As sugestões só usam metade da cota; a outra metade é das buscas.
- [ ] **Pedir mais cota do YouTube** (grátis): no Google Cloud › YouTube Data API v3 › Cotas, formulário
      "YouTube API Services - Audit and Quota Extension". Quando aprovar, pôr `YOUTUBE_COTA_DIA=` no .env.
- [ ] Trocar o botão "Ouvir no Apple Music" pelo selo oficial da Apple (Apple Music Identity Guidelines).
- [ ] Testar no próximo APK: busca, prévia (para a rádio e volta), clipe do YouTube abrindo e fechando.

## Rádios e TVs (Stream)

- [ ] **Sky Plus** (rádio principal, https://stm1.voxpainel.com.br:7004/stream): confirmar no celular que
      toca e a categoria dela (hoje está em "Comunitária e local"; trocar se for outro estilo).
- [ ] **Janelinha por cima dos outros apps (rádio)**: Android 12+ abre sozinho ao sair do app; testar no
      primeiro APK novo. Nos Android 8 a 11 abre pelo botão de janela do player.
- [ ] Com o servidor: subir logo e capa das rádios/TVs (uploadMedia) junto com o cadastro; hoje ficam no celular.
- [ ] Seguir estação: com o servidor, avisar os seguidores quando a rádio/TV publicar ou entrar ao vivo.

## Quando contratar o servidor (fase de testes, 10 a 20 usuários)

- [x] **Hospedar o Realys num servidor na nuvem**, para as pessoas acessarem de verdade (Hetzner, nov/2026).
- [ ] **Etapa 2 de contratos e receitas: assinatura ICP-Brasil.** Contratar uma empresa certificadora
      (com API) para a assinatura com certificado digital ICP-Brasil, ligada pelo servidor.
  - Obrigatória para **receitas médicas** (Resolução CFM 2.299/2021, RDC Anvisa 1.000/2025).
    O médico tira o certificado em nuvem de graça pelo CRM Virtual; o Realys usa esse certificado
    para assinar sem sair do app. Validação em validar.iti.gov.br.
  - Obrigatória para **contratos que vão a cartório**: aluguel com cláusula de vigência e compra e
    venda de imóvel (a compra de imóvel ainda precisa de escritura no cartório).
  - Hoje (etapa 1) o app já monta e entrega os documentos; o médico assina a receita pelo próprio
    certificado (ex.: Prescrição Eletrônica do CFM) e os contratos podem ser assinados pelo gov.br.
  - [x] Página de conferência pronta (/v/<código>) e o código vai no PDF do contrato. Falta desenhar o QR Code
        no PDF (biblioteca de QR no app, quando gerarmos o APK com o servidor).
- [ ] **Assinatura gov.br direto no app**: hoje a API do gov.br só é liberada para órgãos públicos.
      Acompanhar a abertura anunciada pelo ITI para empresas privadas.
- [ ] Conferência dos registros profissionais nos conselhos (CRM, CRO, CRMV, COREN, CRP, CRN…)
      pelo servidor, antes de liberar o botão "Receitar".
- [ ] Alertas da chave de segurança do motorista chegarem ao painel do administrador **em tempo real**
      (hoje ficam no celular, porque ainda não há servidor).

## Negócios (imóveis, veículos e máquinas)

- [ ] **Com o servidor**: guardar anúncios, fotos e pedidos de contato de verdade; avisar o anunciante
      quando chega um interessado; cobrar o plano todo mês (hoje é cobrado só na assinatura).
- [ ] **Devolução em 48 horas**: a tela promete devolver o valor do contato como crédito se o
      interessado não responder em 48 horas. A devolução automática ainda não foi programada.
- [ ] **Valores**: propostos em 14/11/2026 a partir dos preços públicos do ZAP e da Webmotors
      (fontes: zapimoveis.com.br/blog/anunciar/quanto-custa-anunciar-no-zap-imoveis e
      webmotors.com.br/vender-carro). Não foi achado preço público de cobrança por contato.
- [ ] **Taxa de sucesso nos aluguéis** fechados com contrato assinado no app (etapa seguinte).

## Perfis e páginas

- [ ] **Mensalidade da página**: R$ 14,90 é cobrado na criação; a cobrança todo mês depende do servidor.
- [ ] **Vitrine de cada classe profissional**: o prestador já tem a página de trabalhos (plano
      Destaque). Falta dar o mesmo espaço de exposição para rádios, TVs online, imobiliárias e
      revendas de veículos, e destacar os perfis por classe de trabalhador.
- [ ] **Páginas de quem já tinha página**: as criadas antes da mensalidade continuam no ar sem cobrança.

## Publicidade (Anuncie no Re@lys)

- [ ] **Pôr a arte do anunciante no ar**: hoje a compra do story patrocinado, do patrocinado nas
      buscas e do banner da vitrine fica registrada e debitada, mas o anúncio em si ainda não
      aparece nesses espaços (precisa do envio da arte, da análise e do servidor).
- [ ] **Valores**: definidos em 14/11/2026. Referência: iFood Anúncios com orçamento mínimo de
      R$ 25 por dia (blog-parceiros.ifood.com.br). Rever depois do piloto com os números de uso.

## Players (rádio, TV e lives)

- [ ] **Testar num celular**: arrastar os players (segurar e arrastar), a TV em picture-in-picture
      (botão de janela e ao sair do app) e a rádio tocando com o app minimizado.
- [ ] **Live em janela fora do app**: hoje a live minimizada só flutua dentro do Re@lys. Para ela
      continuar num canto da tela com o app minimizado é preciso código nativo de picture-in-picture
      para o vídeo WebRTC (dá para pôr no módulo `modules/realys-updater` ou num módulo novo).
- [ ] **Canais de TV de exemplo**: usam sinais públicos de teste; trocar por canais reais quando houver.

## Parceria com o governo (serviço público e SUS)

- [ ] Contas verificadas para os órgãos públicos (Bombeiros, Defesa Civil, SAMU, hospitais, UPAs, UBSs):
      cada órgão entra com conta oficial e usa o Painel do órgão (hoje aberto só para demonstração).
- [ ] Números reais de cada cidade (0800 e contatos); hoje os 0800 dos perfis são de demonstração.
- [ ] Agendamento do SUS ligado aos sistemas oficiais (cadastro do Cartão Nacional de Saúde e regulação
      de consultas). Hoje os horários são publicados pelas unidades dentro do Realys e o app confere o
      número do cartão pela regra oficial.

## Vídeo (servidor instalado em 21/11/2026)

- [ ] Depois de instalar: testar live real (transmitir num celular, assistir em outro) e chamada 1 para 1.
- [ ] Com muita gente assistindo: rede de entrega (CDN) com ponto em São Paulo na frente do `/hls/`.
- [ ] Reprise das lives (opcional do streamer, com prazo para sumir) e anúncios dentro das lives.
- [ ] Chamadas em grupo (hoje a chamada direta é de 1 para 1).

## Conteúdo, moderação e privacidade

- [x] **IA de imagem para nudez: pronta no servidor** (server/moderacao-ia + src/moderacaoImagem.js):
      fotos e vídeos públicos são conferidos no envio (bloqueia / manda para revisão / libera), as lives são
      conferidas a cada 20 s (nudez = live encerrada) e há fila de revisão para o administrador.
      Conversas privadas não passam pela regra. **Falta, ao contratar o servidor:** instalar
      (server/moderacao-ia/LEIA-ME.md), testar com fotos de praia e ajustar os limites; depois ligar no app o
      envio com `?uso=privado` nas conversas e a mensagem de "nudez" no envio de fotos (gerar APK nessa hora).
- [ ] **Detecção de abuso infantil por "impressão digital" de imagem** (lista de imagens já conhecidas, como o
      PhotoDNA): só por parceria com organizações autorizadas (ex.: SaferNet); a IA de nudez não substitui isso.
- [x] **Moderação de texto no servidor** (posts, depoimentos e mensagens): pronta (server/src/moderacaoTexto.js).
- [ ] **Canal de denúncia às autoridades** (SaferNet / Polícia Federal) para conteúdo com menores, com
      preservação das provas, e responsável pela moderação definido na empresa.
- [ ] **Advogado revisar o Termo de Adesão v14** e os Termos do Encontros v0.2 antes do lançamento oficial.

## Date+

- [ ] **Cobrança da assinatura pela loja:** assinatura de conteúdo digital vendida dentro do app precisa seguir
      as regras do Google Play (cobrança do Google Play ou o sistema alternativo permitido no Brasil). Hoje o
      Date+ é pago com saldo ou pontos; confirmar o modelo com o contador e as regras da loja antes de lançar.
- [ ] Guardar a assinatura no servidor e checar o Date+ também lá na chamada de vídeo (hoje é conferido no app).
- [ ] Revisar os preços do Date+ a cada 6 meses comparando com Tinder, Happn e Bumble.

## Segurança do cliente (pergunta de segurança)

- [x] Alertas de segurança e bloqueio por chamada falsa no servidor: prontos (server/src/routes/seguranca.js);
      a conta é bloqueada, as sessões encerradas e o saldo retido. O app manda os alertas quando o servidor estiver no ar.
- [x] Tela da central de segurança no painel do administrador (alertas na hora, mapa, atendido / chamada falsa).
- [ ] **Pessoas para a central 24 h** (operar a tela e falar com a polícia).
- [ ] Advogado revisar a retenção do saldo por chamada falsa (reter durante a apuração e para ressarcir custos
      é mais seguro do que perder tudo automaticamente).

- [x] Contrato sob coação marcado no servidor: a página de conferência mostra só "em análise".
- [ ] Definir com o advogado quando avisar a outra parte depois da apuração.

## Polícia Inteligente (proposta para o governo)

- [ ] Montar a proposta para cadastrar os órgãos de polícia **estaduais (PM/Brigada, Polícia Civil),
      federais (PF, PRF) e municipais (Guarda Municipal)** no Realys.
- [ ] **Participação opcional do policial:** ele se cadastra com a **carteira funcional (carteira de serviço)**
      + biometria facial e escolhe se quer **ativar o recebimento de alertas** da plataforma ("estou na ativa",
      com GPS). Ele **não presta serviço para o Realys**: não é prestador, não recebe pagamento da plataforma e
      não tem vínculo; só recebe as informações dos pedidos de emergência perto dele. Pode desativar quando quiser.
- [ ] Pedido de emergência do cidadão (Lotus Denúncia "estou em perigo", resposta de segurança, chave do
      motorista): vai para a central do órgão e notifica o **policial mais próximo da vítima**, com a
      localização e o protocolo. Só para emergência; dúvidas ficam com a Lotus.
- [ ] **A mesma regra para todo servidor público** (SAMU, Bombeiros, Defesa Civil, agentes de saúde do SUS,
      guardas, fiscais etc.): cadastro opcional com a carteira funcional + biometria, liga o recebimento de
      alertas se quiser, **não presta serviço para o Realys** e não paga taxa (Lotus Emergência → socorrista mais perto).
- [ ] Convênio, regras de sigilo dos dados (LGPD, poder público) e integração com o 190/192 de cada estado.
- [x] Pedidos da Lotus Denúncia e Emergência no servidor, com a fila da central; plantão ("estou na ativa") e
      aviso ao profissional mais perto prontos.

- [ ] **Carteira profissional (já pronto no código, falta contratar):**
      - CFM (médicos): webservice oficial, R$ 948/ano → CFM_WS_URL/CFM_WS_KEY; ajustar src/cfm.js ao manual que vem com a chave.
      - CRP, CRMV, COREN, CRO, CREA: Infosimples → INFOSIMPLES_TOKEN; conferir os caminhos de COREN/CRO/CREA de cada
        estado e preencher CONSELHO_PATHS. Testar uma consulta real de cada conselho antes de lançar.
      - OAB: pedir acordo ao Conselho Federal (o CNA não pode ser repassado sem autorização); até lá, conferência manual.
      - E-mail institucional: contratar o envio (Resend) → RESEND_API_KEY/EMAIL_FROM.
      - Painel do administrador ler a fila do servidor (/admin/credenciais) quando o servidor estiver no ar.
- [x] Casos para profissionais no servidor, com registro de quem acompanhou cada caso.

## Lotus

- [ ] Calibrar a **voz do titular** com vozes reais (o Evandro manda os números da "Última conferência"
      do Perfil, dele e de outra pessoa).
- [ ] **Detector próprio do "Lotus"** dentro do app (mais rápido que o do Google, se a abertura ainda
      passar de meio segundo).
- [ ] "Abrir Lotus" com o **celular bloqueado** (serviço em segundo plano com aviso fixo).

## Negócio

- [x] Taxa de presentes do servidor igual à do app (10% sai do presente; gorjeta sem taxa).

- [ ] **Calibrar a Tarifa Realys e as faixas justas** com dados reais da plataforma (src/pricing.js):
      os apps grandes não divulgam mais as tarifas; as faixas de consulta médica geral estão marcadas
      como provisórias. Revisar a parte do Realys nas corridas (hoje 15%).

- [ ] **Dezembro de 2026:** revisar a Taxa de proteção Realys (R$ 0,99 fixa) e a ideia de taxa
      variando por horário.
- [x] Aba **Desapego** pronta (menu ⋮ e "Lotus, me leva pro desapego"), com a Garantia Realys e taxa de 10%.
      Falta levar os anúncios para o servidor.
- [ ] Decidir banco (nacional ou estrangeiro) e o cálculo de margem com os impostos da nota.

## Serviços novos (novembro de 2026)

- [x] Classes novas em Serviços: **Turismo e passeios** (guia, trilhas, barco, transfer) e **Meio ambiente e
      reciclagem** (recicláveis, caçamba, eletrônicos, móveis velhos, terreno); **Intérprete de Libras** e
      **Acompanhante de pessoa com deficiência** em Cuidados e família.
- [x] Serviço público: **Central do Cidadão** (segunda via de IPTU, certidões, alvará e MEI, RG com agendamento)
      e **Ecoponto**. O agendamento agora vale para qualquer órgão; só o SUS pede o Cartão do SUS.
- [x] **Selo de Equipe** (src/teams.js): prestadores com MEI próprio que trabalham juntos. Cada um recebe na
      própria carteira e emite a própria nota. Exemplo: Equipe Luz & Força (5 eletricistas).
- [ ] Selo de Equipe no servidor: convite e aceite de cada membro, e o administrador poder retirar o selo
      se a equipe funcionar como empresa com empregados (pejotização). Confirmar as regras com um contador.
- [x] **Modo acessível**: Perfil › Letras maiores (todo o texto 18% maior, guardado no celular).
- [ ] Modo acessível: alto contraste e modo simples para idosos.
- [ ] **Microcrédito e seguros para MEI**: só com parceiro autorizado (Banco Central / Susep).

## Notas fiscais e impostos (código pronto, desligado)

- [x] Módulo fiscal no servidor (server/src/fiscal, guia em server/fiscal-LEIA-ME.md): receitas do Realys,
      NFS-e Nacional assinada com certificado A1, cancelamento, NF-e das lojas por emissor parceiro,
      cálculo de impostos (Simples, Lucro Presumido, MEI, CBS/IBS), resumo de lucro e aviso de teto do MEI.
- [ ] **Abrir o CNPJ em Passo Fundo** e tirar a inscrição municipal.
- [ ] **Comprar o certificado digital A1** e converter com `server/deploy/certificado-fiscal.sh`.
- [ ] **Contador conferir** regime, anexo, código do serviço, ISS de Passo Fundo e agrupamento das notas.
- [ ] Testar na produção restrita da Receita (`FISCAL_AMBIENTE=2`) antes de ligar em produção.
- [ ] Contratar o emissor parceiro de NF-e (Focus NFe ou parecido) para as lojas que quiserem.
- [x] Taxa de proteção (R$ 0,99) ligada no servidor: cobrada uma vez por compra, vai para o caixa do Re@lys,
      registrada no fiscal (`taxa_protecao`) e devolvida se a loja cancelar. Valor em `PROTECTION_FEE`.
      Falta: isenção do Score Diamante no servidor (o score ainda é calculado só no app).
- [ ] Ligar no servidor a taxa de visita, que hoje existe só no app, chamando `fiscal.registrar`.
- [x] Compras do app ligadas ao servidor (nov/2026): cadastro e entrada criam/abrem a conta no servidor
      (conta antiga do celular é criada lá na primeira entrada com senha), cada conta salva tem a sua
      sessão, lojas e produtos do servidor aparecem no Shop/Food, carteira e depósitos são os do servidor,
      o carrinho paga no servidor (com a taxa de proteção) e a loja recebe e muda os pedidos no
      Painel da empresa › Pedidos do Re@lys. Produtos de demonstração viram pedido de demonstração, sem cobrar.
- [x] Ligados ao servidor (nov/2026): serviços com taxa de visita retida (15% Realyz), corridas (18%),
      presentes (pessoas, prestadores e lives), eventos e ingressos (8%, mín. R$ 1,99, portaria por código)
      e músicas (artista recebe 100%, Realyz soma R$ 0,99 por download; envio do MP3 pelo app).
- [ ] Ainda só no celular: tele do Food, plano de músicas (assinatura), Date, imóveis/veículos, CRM, Desapego.
- [x] Esquema das duas contas (nov/2026): depósitos por Pix de verdade na conta **Santander** (API Pix, cobrança
      com QR e copia e cola, confirmação sozinha); o lucro vai para a conta **Nubank** por Pix normal
      (Painel do administrador › Caixa mostra quanto pode ir). Testado com banco simulado.
- [ ] Santander: pedir ao gerente de cash o acesso à API Pix (Portal Developers: client_id e client_secret),
      instalar o certificado A1 (bash deploy/certificado-fiscal.sh), preencher PIX_* no .env, TEST_DEPOSITS=false,
      e conferir no Portal os endereços de produção (PIX_BASE_URL/PIX_TOKEN_URL). Primeiro teste: depósito de R$ 1.
- [ ] Saques dos usuários: por enquanto o administrador paga pelo app do Santander (Painel › Saques).
      Depois: API de pagamentos Pix do Santander para sair sozinho.
      Conta que recebe o lucro do Realyz: a do CNPJ (Nubank ou Santander). Chaves só no .env da VPS.
- [ ] Primeiro teste sem o serviço biométrico: na VPS, `EXIGIR_BIOMETRIA=false` e `VERIFICACAO_FACIAL_ACOES=false`;
      voltar para `true` quando o server/biometria-ia estiver rodando.
- [ ] Telas no app: "Minhas notas fiscais", painel fiscal do administrador e aviso de teto do MEI.
- [ ] **Conversa com o contador sobre 2027:** pela LC 214/2025 (arts. 22 e 23), plataformas digitais respondem
      pela CBS/IBS das vendas intermediadas e precisam se inscrever no regime regular. Ver se o Simples ainda compensa.
- [ ] Confirmar a alíquota de ISS de Passo Fundo para o item 10.05 (hoje o padrão é 5%).
- [ ] Fator R: lançar todo mês a folha + pró-labore (FISCAL_FOLHA_12M). Sem folha, o Realys cai no Anexo V (15,5%).
- [ ] Lucro Presumido: montar o grupo IBS/CBS da NFS-e (leiaute 1.01) antes de usar esse regime.

## Tabela de taxas (novembro de 2026, src/taxas.js)

Regra: perto do mercado para ter margem, sempre abaixo para divulgar. Fontes consultadas: planos do iFood
(Serasa, Saipos), taxa de serviço do iFood (Tecnoblog), comissões de marketplace 2026 (Mercado Livre e
Shopee), taxa da Uber e da 99, GetNinjas, Sympla e TikTok Live.

- [x] Food 11% (iFood 12% + 3,2%), Shop 10% (ML 10–14% + custo fixo), corridas 18% (Uber/99 20–35%),
      visita 15%, ingresso 8% mín. R$ 1,99 (Sympla 10% mín. R$ 2,50), plano de empresa R$ 89 acima de
      R$ 1.800 (iFood R$ 110–150), lives: criador 70% (TikTok ~50%), antecipado 63%. Proteção R$ 0,99 fixa.
- [x] Termo de Adesão v15 com as novas taxas (app e servidor).
- [ ] Ligar no servidor: ORDER_FEE_PCT=10 e FOOD_FEE_PCT=10 quando sair da fase de testes.
- [x] Tela "Por que o Re@lys é mais barato" (Perfil › Nossas taxas), usando `comparativo()` de src/taxas.js.
- [ ] Rever a tabela a cada 6 meses (o mercado muda: Shopee e Mercado Livre mudaram em 2026).

## Marcas e comparativos (novembro de 2026)
- Nas telas do usuário não aparece nome de concorrente: as comparações dizem "apps de delivery", "portais de imóveis", "outros apps de relacionamento" (src/taxas.js › MERCADO_PUBLICO). Os nomes das empresas ficam só no painel do administrador e nas notas internas.
- Nada de "estilo Discord", "como o Instagram" etc. nos textos do app; nomes de jogos nos exemplos da demonstração trocados por gêneros (battle royale, futebol virtual...).
- Antes de qualquer campanha de divulgação com comparação de preços: revisar com advogado (CONAR e Código de Defesa do Consumidor) e atualizar os valores (revisão a cada 6 meses).
- [ ] **05/12/2026, testar no APK novo**: live de jogo no celular não cai mais ao abrir o jogo (relógio nativo `bgTickStart` mantém o sinal de vida, a cortina e a telinha andando com o Realyz em segundo plano; servidor espera até 3 min nas lives de tela). Cortina agora 15/30/60 s (padrão 30) e "▶ Voltar" na bolinha mostra o jogo antes. No PC: aviso de tela preta agora aparece mesmo com o mouse por cima do jogo, sugere "Janela sem bordas" e o Realyz Estúdio; corretor ganhou o passo do MPO.
- Live de jogo: "Esconder a tela ao abrir o jogo" (5, 10 ou 15 s). Com o servidor, quem assiste vê "Abrindo o jogo… já volta!" (POST /lives/:id/pause). Testar no primeiro APK com o servidor.

## Tele grátis e verificação de entregadores (novembro de 2026)

- [x] Primeira tele grátis paga pelo Realys (pedido mínimo R$ 30, orçamento de R$ 3 mil/mês que pausa sozinho)
      e tele grátis do restaurante (liga na página da empresa, com pedido mínimo e selo no Food). src/teleGratis.js.
- [x] Verificação facial de entregadores, motoboys e motoristas a cada 6 horas (BIOMETRIA_PERIODIC_HOURS).
- [ ] Levar o orçamento da primeira tele grátis para o servidor (hoje é contado no app) e mostrar no painel do administrador.
- [ ] Pix automático por API de banco (depósito e saque sem o administrador), quando tiver CNPJ e banco escolhido.

## Páginas de usuários (nov/2026)
- Feito no APK: aba Páginas (menu ⋮ → Comunidade e lives, Perfil → Minhas páginas), até 5 páginas por usuário, assinada (nome + selo verificado) ou anônima (dono verificado, nome oculto), posts com checagem de fatos, seguir/denunciar, busca e Lotus ("abre a página X", "criar página").
- Pendente: sincronizar páginas e posts com o servidor (hoje ficam no perfil salvo no aparelho); moderação de denúncias no painel admin; dono de página anônima só revelado por ordem judicial.

## Conta sem biometria (modo social) e plano da loja — novembro de 2026

- [x] Cadastro pede documento e biometria. Quem escolhe "Fazer a biometria depois" (ou está num celular sem
      digital/rosto) entra no modo social: usa Community, News, Stream, Lives, Reels, páginas e o perfil,
      mas não compra, não contrata, não anuncia e não usa a carteira. Abas de compra e serviço mostram a
      tela "Falta só a biometria"; qualquer ação de compra abre a mesma janela. O SOS continua liberado.
- [x] Plano da loja: R$ 49,90 por mês ou anual por 75% do valor (R$ 449,10). Só é pedido quando a loja
      aceita o primeiro pedido; primeiro mês grátis. Comissão única de 10% sobre as vendas (Shop e Food).
      Termo de adesão na versão v16.
- [ ] Servidor: recusar pedido, contratação e carteira de conta sem biometria aprovada (hoje a trava é só no app).
- [ ] Servidor: cobrar o plano da loja (mensal/anual) depois do mês grátis e travar o aceite de pedido sem plano.
      No app, a chegada do primeiro pedido é simulada por um botão no Painel da empresa.
- [ ] Contas de demonstração (login sem cadastro) entram como verificadas.
- [x] Páginas: a primeira página de cada conta é gratuita; da segunda em diante, R$ 14,90 por mês cada.
- [x] Reels de prestador: botão "Chamar pelo Re@lys"; reels de anúncio mandam o "Tenho interesse" direto.
      Pedidos ganhou a aba "Aguardando" (chamados, interesses e pedidos esperando retorno).
- [x] Publicidade avulsa (story R$ 9,90; buscas R$ 14,90/dia ou R$ 79,90/semana; banner R$ 39,90/dia ou
      R$ 199,90/semana) aparece na oferta do plano da loja.
- [x] Conta sem biometria navega normalmente em Shop, Food e Serviços; só a compra e a contratação pedem a biometria.

## Servidor pronto para a biometria, conversas organizadas e temas futuristas — novembro de 2026

- [x] Servidor: compra, chamado de serviço, pagamento, carteira e presentes só com biometria aprovada
      (`server/src/bioGate.js`, liga com `EXIGIR_BIOMETRIA=true`; em produção já vem ligado). Resposta 403
      com código `biometria`; o app abre o aviso "Biometria não cadastrada". `/me` devolve `podeComprar`.
- [x] Conversas: listas para classificar contatos (Família, Trabalho, Clientes e as que a pessoa criar),
      não lidas, fixar no topo, arquivar e busca. Segurar a conversa abre as opções.
- [x] Temas futuristas (Neon, Aurora, Cyber, Holograma, Galáxia, Ouro digital) para o fundo das páginas
      e para a capa do perfil (`src/components/ThemeArt.js`).
- [ ] O login do app ainda é local: quando o servidor entrar no ar, ligar cadastro/login ao servidor para
      a trava valer de ponta a ponta (hoje o app só consulta `/me` se já houver sessão com o servidor).
- [ ] Servidor ainda não tem as rotas de plano da loja, páginas pagas, anúncios e Negócios; quando forem
      criadas, incluir em `ROTAS_COM_BIOMETRIA`.
- [ ] Listas e conversas arquivadas ficam salvas só no celular.
- [x] Arena (estilo Discord): tocar numa pessoa abre as opções: volume só dela (0 a 200%), silenciar,
      ignorar, bloquear, adicionar amigo, mencionar, apelido/nota, denunciar e, para dono ou moderador,
      tirar da voz e expulsar. Barra de voz com Mic e Áudio (mutar) com nome.
- [ ] Arena: a voz ainda é demonstração. Volume, silenciar e mutar já ficam guardados, mas só agem de
      verdade quando a voz real (servidor) entrar. Bloqueio e denúncia também precisam do servidor.
- [x] Empresa: aba Clientes (CRM). Atendimentos por etapas (Novo contato, Em conversa, Proposta enviada,
      Negociação, Venda fechada, Não fechou), conversa, valor, notas, lembrete de retorno, origem e linha
      do tempo; números do funil no topo (`src/crm.js`, `src/screens/empresa/CrmScreen.js`).
- [ ] CRM: os atendimentos são de exemplo e ficam no celular. Com o servidor, cada conversa de cliente
      com a loja (Shop, Food, Reels, anúncio, página) deve abrir um atendimento sozinha, e a venda feita
      pelo app deve fechar a etapa automaticamente. O lembrete de retorno ainda não gera notificação.
- [x] CRM também para prestador (aba Clientes, com Serviços, Aulas e Atendimento online) e para
      imobiliárias e revendas (botão Clientes em Negócios › Meus anúncios). Cada um com os nomes de
      etapa do seu trabalho. Tudo ainda com atendimentos de exemplo, salvos no celular.

## Empresa reorganizada, Músicas e leads — novembro de 2026

- [x] Empresa: barra de baixo em duas linhas (4 em cima, 4 embaixo), nomes em uma linha só, botão
      Community no topo (entra no perfil de usuário: feed e serviços) e botão Empresa para voltar.
- [x] Estúdio Re@lys só para artistas, músicos e criadores (não aparece no perfil de empresa). A empresa
      tem o cartão Divulgação no Painel: anúncios, propagandas e reel de anúncio.
- [x] Carteira do Perfil virou uma pílula discreta com o saldo.
- [x] Stream › Músicas: galeria dos artistas para ouvir grátis com propaganda (uma a cada 3 músicas),
      compra da música (20% Re@lys, 80% artista) para liberar o download, playlists guardadas, plano
      Premium sem propaganda (3 meses grátis, depois R$ 9,90/mês) e área do artista para publicar.
- [x] Leads: campanhas de leads no CRM (aba Clientes › Captar leads) e botão Pedir orçamento nas
      páginas de empresa, que cai como contato novo no CRM.
- [ ] Músicas: faixas de exemplo usam áudios públicos de teste (não conferidos no celular). O artista
      informa o link do MP3; envio do arquivo, repasse ao artista, cobrança do Premium depois dos 3 meses,
      download de verdade (hoje só marca como baixada) e propaganda vendida de verdade dependem do servidor.
      Não há passar para a próxima música sozinho.
- [ ] Player fora do app: rádio e música continuam tocando com o app minimizado e aparecem na
      notificação do celular (com pausar); TV tem janelinha (PiP). Janela flutuante de áudio por cima de
      outros apps o Android não permite sem código nativo e permissão especial.
- [ ] Leads: campanhas trazem interessados de exemplo; com o servidor, mostrar a oferta ao público
      escolhido e cobrar por lead. Pedido de orçamento só entra no CRM quando é para a empresa da demonstração.
- [x] Músicas: passagem automática para a próxima da lista (Galeria, playlist ou Compradas) e botão
      de próxima na barrinha do player. Com a tela de Músicas fechada, a propaganda entre músicas não aparece.
- [x] Menus: perfis voltaram a ter o menu numa linha só no rodapé; a empresa tem um menu no alto da
      tela (4 botões) e outro no rodapé (4 botões).
- [x] Atualização automática sem aviso: ao abrir o app, só uma barra fina com a porcentagem no alto da
      tela. O termo de adesão (v17) passou a prever a atualização automática. Continua existindo, por
      exigência do Android: a chave "instalar apps desconhecidos" pedida uma única vez e, em Android
      anterior ao 12, a tela de confirmação do próprio sistema. A porcentagem vem do tamanho já baixado;
      se o celular não informar, é estimada pelo tempo.
- [x] Varredura de botões: 465 botões (em 85 arquivos) agora ficam em uma linha só, encolhendo a letra
      quando o nome não cabe. Fontes menores na página da empresa, nos números do painel e nos títulos.
- [x] Camada responsiva reforçada (`src/responsive.js`): a letra acompanha a largura da tela (base 392,
      a maioria dos Android tem 360), títulos e números grandes ficam contidos (acima de 16 crescem pela
      metade) e a letra grande do sistema aumenta o app no máximo 10%.
- [ ] Conferir no celular, tela por tela, antes da apresentação: nada disso foi visto num aparelho.

## Suporte aos usuários — novembro de 2026

- [x] Perfil › Ajuda e suporte: a Lotus responde as dúvidas comuns (12 perguntas frequentes), e o que
      ela não resolve vira chamado numerado, com assunto, conversa, "resolvido" e nota do atendimento.
      Pagamento, conta e biometria entram com prioridade.
- [x] Administrador › Suporte: fila (aguardando, respondidos, resolvidos), urgentes na frente,
      respostas prontas, encerrar chamado e nota média.
- [ ] Suporte: hoje os chamados ficam salvos no celular (usuário e administrador só se enxergam no
      mesmo aparelho). Com o servidor: chamados pelo servidor, aviso (notificação) quando a equipe
      responde, mais de um atendente e prazo de resposta. Revisar os textos das perguntas frequentes.
- [x] Atendimento só por mensagem (decisão do Evandro): na tela de entrada, "Não consigo entrar · Falar com o suporte" abre a mesma central sem precisar estar na conta (chamados ligados ao aparelho).
- [ ] Recuperação de senha automática ainda não existe: por enquanto é feita pela equipe, por chamado. Com o servidor, a equipe precisa de um jeito de redefinir a senha depois de confirmar a biometria.

## CRM profissional, equipe, catálogo e chamadas de voz — novembro de 2026

- [x] CRM: visões Funil, Hoje (responder, tarefas, retornos, parados, a receber) e Relatório (funil,
      conversão, dias para fechar, valor médio, origens, motivos de perda). Qualificação em 4 passos,
      temperatura (quente, morno, frio), tarefas, mensagens prontas por etapa.
- [x] Cliente que não fechou e escreve de novo: o atendimento recomeça do início (novo ciclo,
      qualificação zerada, histórico guardado).
- [x] Fechamento acompanhado pelo Re@lys: ao fechar, a taxa fica registrada (lojas 10%; serviços, aulas
      e atendimento online com a taxa de serviço; imóveis e veículos sem taxa no fechamento, pois pagam
      por plano ou por conversa). Administrador › Geral mostra os fechamentos e a taxa.
- [x] Prestador: pedidos de visita e visitas aceitas entram sozinhos no CRM (aba Clientes).
- [x] Equipe (botão no CRM): classes de funcionários (exemplos que o dono renomeia, altera, apaga e
      cria), funcionários com tela própria de controles, permissões, origens que atende, biometria
      obrigatória, responsabilidade da empresa e atendimento direcionado (distribuição automática).
- [x] Conversa do CRM: enviar catálogo da loja, chamada de voz e de vídeo, registro das chamadas.
      Conversas comuns também ganharam a chamada de voz.
- [ ] Depende do servidor: mensagem real do cliente (hoje há o botão "Simular mensagem do cliente"),
      cobrança do fechamento pelo Re@lys com desconto automático da taxa, login próprio de cada
      funcionário (hoje o perfil é criado dentro da empresa, no mesmo aparelho), permissões valendo
      por pessoa, chamada de voz real (hoje é demonstração visual) e o cliente tocar no catálogo para comprar.
- [x] Termo da empresa v3 (funcionários de atendimento, biometria, atendimento direcionado e fechamentos) e Termo de Adesão v18 (item 16-k: taxa sobre negócios fechados pelo CRM). Advogado revisar.
- [x] Notificação com o app fechado: expo-notifications + Firebase (projeto realyz-70ae7, app com.realys.app,
      google-services.json no repositório). O servidor manda o aviso quando a pessoa não está com o app aberto
      (server/src/push.js). Chave da conta de serviço instalada no servidor em 21/11/2026.
      O aviso de "streamer favorito entrou ao vivo" já sai do servidor (evento `live-favorito`) e
      aparece com o app aberto; com o push instalado, é só mandar o mesmo aviso para quem ligou o sininho.
- [x] Food: atalhos Tudo, Pratos, Lanches, Pizza, Japonesa, Padaria, Café & Doces, Saudável e Bar & Drinks, filtrando as lojas pelos produtos de cada tipo.

## Depoimentos, prévia de perfil e convite para chamada na Arena — novembro de 2026

- [x] Perfil de amigo: botão "Deixar depoimento para…" logo abaixo de Mensagem e Presente.
- [x] Depoimentos: no feed da Community, "Deixar depoimento" e "Pesquisar depoimentos" (por nome ou
      @usuário, digitando ou por voz). Ao escrever, a escolha do contato tem pesquisa; quem ainda não é
      amigo aparece para ver a prévia e adicionar.
- [x] Tocar no nome ou na foto de alguém (stories, Reels, feed, depoimentos, mensagens, Arena, pesquisa):
      se for amigo, abre o perfil completo; se não for, abre uma prévia (quem é, posts, depoimentos e o
      botão de adicionar). Empresa abre a página da empresa.
- [x] Arena Gamer: segurar o nome de alguém (membros, jogando agora, sala de voz) abre "Convidar para
      chamada": chamar para a sala de voz em que você está, para outra sala ou chamada particular.
      Também nas opções da pessoa.
- [x] Arena: o botão de adicionar (👤+) convida amigos do Re@lys para a sala e tem "Enviar link por fora
      do app". O link abre uma página do Re@lys (servidor › /c/CÓDIGO) com "entrar na chamada" e
      "baixar o Re@lys" + os passos do cadastro. Depois do login ou do cadastro, o app leva direto para a
      sala. O convite vale 24 h (servidor › routes/convites.js).
- [ ] Depende do servidor no ar: colocar PUBLIC_URL no .env (endereço com https) para o link do convite.
      Sem servidor, o link só funciona entre quem já tem o app.
- [ ] Quando o domínio estiver definido: ligar os App Links do Android (o link https abrir o app direto,
      sem passar pela página). Hoje a página tem o botão "Já tenho o Re@lys: entrar na chamada".
- [ ] Voz real da Arena entre celulares (hoje a sala de voz e o "aceitou o convite" são demonstração).

## IA própria do Realyz (nov/2026)
- [x] Atendente IA (SDR) para empresas e prestadores: ficha da empresa + catálogo, IA leve sem modelo,
      modelo aberto gratuito no servidor (Ollama, qwen2.5:3b), passagem para a equipe (pedido, reclamação,
      negociação), conversas no painel, assumir/devolver, copiloto do closer (sugestão que a pessoa revisa).
- [x] Conversa cliente ⇄ loja pelo servidor ("Conversar com a loja" nas lojas de verdade).
- [ ] Na VPS: bash deploy/ia.sh e IA_URL/IA_MODEL no .env (precisa de ~3 GB de memória livre).
- [ ] Próximo: suporte do próprio Realyz pela mesma IA (base de conhecimento do app e dos termos),
      relatórios do atendente (quantas conversas, quantas viraram venda) e plano pago para empresas.

## Anti-desvio, lojas e atrasos (21/11/2026) — falta no servidor
- Liberar a resposta do cliente quando a loja chama pelo CRM (hoje `STORE_REACHED` só existe no app).
- Bloqueio da conversa por telefone também no servidor (hoje é só no celular do cliente).
- Reembolso por atraso do Food (mais de 1 hora) e da Garantia: descontar o valor dos repasses da loja no servidor (hoje fica registrado só no app).
- Prazo de entrega do pedido (`deadline`) também no servidor: Food 60 min, Shop 7 dias.
- Termo da empresa foi para a v4 (reembolso sai da venda da loja): as empresas aceitam de novo.
- Rota nova `POST /orders/:id/cancelar` (cliente cancela antes do preparo, taxas retidas) ainda sem teste automático.

## Realyz nativo de IA: planos, Proteção Realyz e painel de inteligência — 23/11/2026

- [x] **Planos** (server/src/planos.js, app: Painel › "Seu plano"): Grátis (atendente 150 respostas/mês,
      painel 7 dias), **Realyz R$ 49,90** (3.000 respostas, copiloto, painel 30 dias, buscas em alta e
      demanda escondida), **Pro R$ 89,90** (sem limite com uso justo de 15.000, IA negocia, painel 90 dias,
      preço contra o mercado, horários de pico). Anual = 75% de 12 meses. Conta nova: 30 dias com tudo do Pro.
      A Proteção Realyz é grátis para todos.
- [x] Limite do atendente: acabaram as respostas do mês, a conversa vai para a equipe (aviso `ia_limite`).
- [ ] Pagamento do plano: hoje o pedido fica "aguardando pagamento" e o administrador ativa em
      Administrador › Visão geral › Pedidos de plano. Ligar ao Pix quando as compras forem liberadas.
- [x] **Proteção Realyz** (server/src/protecao.js): golpe escancarado é barrado (post e mensagem para
      desconhecido); suspeita de golpe (texto, produto com preço < 30% da mediana da categoria, conta nova
      chamando 15+ desconhecidos em 24 h) e de fake news vão para a fila em Administrador › Moderação, com o
      parecer da IA quando o modelo estiver instalado. A máquina aponta, o administrador decide
      (marcar como falso / tirar do ar, bloquear conta, arquivar). Denúncias das pessoas entram na mesma fila.
- [ ] Rever os sinais de golpe e fake news depois de 1 mês de piloto (falsos alarmes e o que escapou).
- [x] **Painel de inteligência** (server/src/inteligencia.js, app: Painel da empresa e do prestador):
      vendas, mais vendidos, chamados, visitas ao perfil, atendente, buscas em alta, demanda escondida,
      preço contra o mercado e horários de pico. As buscas guardam só o termo (nada de quem buscou).
- [x] IA no servidor: a atualização automática instala sozinha o modelo aberto (qwen2.5:3b com 7 GB de
      memória ou mais; qwen2.5:1.5b com 3,5 GB) e liga no .env. Resultado em /var/log/realys-auto-update.log.
      Sem memória suficiente, segue a "IA leve" (ficha e catálogo). Para instalar na mão: deploy/ia.sh.
- [ ] Painel de inteligência só fica rico com dados reais: conferir depois do piloto em Passo Fundo.
- [x] Administrador › Visão geral › **Contas de teste**: cria conta de usuário, prestador (já com perfil de
      trabalho e cadastro de marceneiro) ou empresa (com a página da loja), sem CPF/CNPJ, para ver o app como cada um.
- [x] Prestador: preço "a combinar" (em branco) em todas as profissões menos motorista e motoboy; o cliente vê
      "A combinar na visita" ou "A combinar no orçamento". O que se digita em "O que você faz" entra sozinho.

## Compartilhar fora do Realyz (dezembro de 2026)

- [x] Janelinha de compartilhar com QR Code, Copiar link, Enviar para apps e Salvar QR (PDF).
- [x] Página do link no servidor (/p/<post> e /u/<usuário>) com a prévia (foto e título) para o WhatsApp,
      e o botão "Baixar o Realyz" para quem ainda não tem. Só mostra post público de perfil aberto.
- [x] Site realyz.com.br no servidor (08/12/2026) e links de compartilhar em realyz.com.br/p/ e /u/.
- [ ] Depois: abrir o link direto no app instalado (App Links do Android) e compartilhar perfis e lojas.

## Frete nacional (Melhor Envio) — começado em 09/12/2026

- [x] Cotação no carrinho (CEP → opções de cada loja com preço e prazo), frete cobrado pelo servidor,
      endereço pelo CEP (ViaCEP), peso/medidas no cadastro do produto, CEP da loja no painel de pedidos.
- [x] Conta real no Melhor Envio, token no .env da VPS, `MELHOR_ENVIO_SANDBOX=false` (o sandbox bloqueia o IP da Hetzner).
- [x] **Etiqueta**: a loja toca em "Gerar etiqueta" no pedido → carrinho → compra → geração → PDF; rastreio
      conferido a cada hora (postado → "A caminho"); cancelar pedido cancela a etiqueta.
- [ ] **Saldo na conta do Melhor Envio** (Pix) para pagar as etiquetas.
- [x] LATAM Cargo, Azul Cargo e Buslog: a loja escolhe a agência no painel; sem agência, não aparecem.


## Ferramentas do CRM (13/12/2026) — falta no servidor

Feito no app (Clientes › Ferramentas): desempenho dos últimos 7 dias, Catálogo (produtos com
liga/desliga, coleções e cadastro de produto; serviços com preço para o prestador), Anúncios (boost),
Transmissões (só para quem já conversou, até 100 por envio, "sair" para parar), Mensagens automáticas
(saudação, ausência pelo horário e respostas rápidas ⚡), Cobranças na conversa (fecha o atendimento
com a taxa do Realyz ao ser paga), Listas de clientes e Guia do negócio (horário, categoria, endereço).
- [ ] Guardar as ferramentas no servidor (hoje ficam no celular) e mandar a saudação/ausência pelo
      servidor quando o cliente chama (server/src/crm.js › aoMensagem).
- [ ] Cobrança de verdade: o cliente pagar a cobrança pelo Pix da GetNet direto na conversa e o
      servidor marcar como paga sozinho (hoje a loja marca à mão).
- [ ] Contar visualizações do catálogo e transmissões abertas no servidor; o "sair" da transmissão
      ser lido sozinho na resposta do cliente.

## Nota de serviço do prestador (13/12/2026)

Feito (app e servidor): no serviço concluído e pago pelo Realyz, o prestador registra a NFS-e do MEI
(chave de 50 números ou número da nota municipal; POST /calls/:id/nota). Ganha selo "Nota emitida",
1 h no topo da lista de próximos e, por 90 dias, desconto nas lojas "Parceira do prestador": a loja
escolhe participar e o desconto (5% a 10%, PATCH /companies/me descontoPrestador); sai da parte da loja,
a comissão do Realyz segue sobre o preço cheio; cada prestador usa até R$ 100 de desconto por mês;
mercado e comida só entram se a loja ligar. Teste: server/test/nota-servico.test.js.
- [x] Chave da NFS-e conferida pela estrutura oficial (50 posições, CNPJ com letras, mês válido, não
      de antes do serviço) e emitida no CPF do prestador ou no CNPJ do perfil de trabalho dele.
- [x] Regra "Parceira do prestador": a loja aceita a regra ao entrar no programa e o aceite fica
      registrado (companies.desconto_prestador_aceite_at), sem obrigar todos a aceitar um termo novo.
- [x] 150 pontos por nota também nas contas do servidor (os pontos ficam no aparelho, como os demais).
- [ ] Consulta da nota na API oficial do Sistema Nacional (exige certificado digital do Realyz).

## Nota automática do prestador (15/12/2026) — código pronto, desligado

Feito: o prestador ativa no Painel (cartão "Nota automática do MEI": passo a passo do e-CAC, CNPJ do MEI,
código do serviço) e, no serviço concluído e pago pelo Realyz, toca em "Emitir nota". O servidor monta a DPS
no CNPJ do prestador (opção MEI), assina com o certificado A1 do Realyz e envia ao Sistema Nacional; a chave
volta e o bônus (selo, boost, desconto) sai sozinho. Erro da Receita aparece em português e a nova tentativa
usa o mesmo número. Rotas: GET/PUT /me/nota-automatica e POST /calls/:id/emitir-nota (src/notaPrestador.js).
Teste: server/test/nota-automatica.test.js.
- [ ] **Certificado e-CNPJ A1 do Realyz** e converter com `server/deploy/certificado-fiscal.sh`
      (FISCAL_CERT_PEM, FISCAL_KEY_PEM e FISCAL_CNPJ no .env). É o mesmo das notas do próprio Realyz.
- [ ] **Teste na produção restrita** (FISCAL_AMBIENTE=2, NOTA_PRESTADOR_ATIVA=true) com um MEI de verdade
      (o do Evandro): dar a procuração 00233 ao CNPJ do Realyz no e-CAC e emitir uma nota de teste.
      Conferir que a Receita aceita a assinatura do procurador; se recusar, plano B = emissor parceiro.
- [ ] Confirmar a série da DPS para emissão por API (hoje 900, NOTA_PRESTADOR_SERIE).
- [ ] **Contador conferir** os códigos sugeridos (SERVICOS_SUGERIDOS em src/notaPrestador.js) e o ISS de cada cidade.
- [ ] Depois: notas de ME/EPP do Simples (hoje só MEI) e cancelamento da nota pelo app.

## Relatório do serviço e QR Code de finalização (13/12/2026)

- [x] Prestador de serviço na casa (menos motorista, motoboy e frete) finaliza mandando o relatório:
      o que fez, materiais, observações, garantia e até 10 fotos. Concluir direto pelo status não vale mais.
- [x] Cliente aprova ou pede ajuste (volta para o prestador corrigir e reenviar).
- [x] Aprovou: QR Code de uso único, só daquele prestador e daquele serviço, válido por 24 h
      (vencido, o cliente gera outro). O prestador lê com a câmera e confirma o rosto.
- [x] Cliente longe de casa: manda o QR pela conversa; na mensagem aparece o botão "Concluir serviço",
      que só funciona na conta do prestador do chamado (com o rosto).
- [x] Cliente sem responder ao relatório em 72 h: o serviço se conclui sozinho.
- [ ] Testar no celular com o APK novo: câmera lendo o QR, fotos do relatório e o botão na conversa.
- [ ] Depois: usar o relatório aprovado para liberar o pagamento do serviço feito pelo Realyz.

## Saque dos presentes das lives (13/12/2026)

Feito (app e servidor): criador fica com 75% do que os fãs pagaram; pagamento automático no dia 15
do que entrou até o fim do mês anterior (a partir de R$ 50 líquidos; abaixo acumula); saque antecipado
a partir de R$ 1.000 em presentes, perdendo 15% (63,75%); Pix na chave cadastrada ou, sem chave, no
CNPJ do perfil de trabalho; Pix recusado pelo admin devolve os créditos para o pagamento seguinte;
converter créditos de live agora vira crédito de compras (não mais saldo sacável). Termo de Adesão v25
(item 21). Teste: server/test/saque-live.test.js.
- [ ] Enviar o Pix sozinho pela API de pagamentos (hoje cria o saque "pendente" para o admin pagar).
- [ ] Ver com o contador: impostos sobre os presentes e a parte do Realyz, e o limite do MEI.
## Próxima corrida dos motoristas (13/12/2026)

- [x] Na corrida, o passageiro pode dizer para onde vai ("Para onde?"); o app manda o embarque (GPS) e o destino.
- [x] Motorista em outra corrida que termina até 2,5 km do embarque, chegando em até 12 min contando o fim
      da atual, aparece na lista do passageiro com "Finalizando corrida perto · X min" e pode ser chamado.
- [x] O passageiro é avisado: "está finalizando uma corrida aqui perto e chega em uns X min".
- [x] O motorista recebe "Próxima corrida" pela voz da Lotus e no chamado, para aceitar com o carro parado.
- [x] Uma próxima por vez; motorista ocupado com corrida que termina longe não aparece e não pode ser chamado.
- [ ] Testar no celular: o destino digitado precisa virar ponto no mapa (geocodificação do aparelho).

## Realyz Lendas: próximos pedidos do Evandro (27/12/2026)

- [x] Heróis, itens, depósito e casas iguais no site e no app; aviso quando não salva; cópia por dia no servidor.
- [x] Poções: Normal, Média (nível 50), Ultra (nível 100) e Especial (nível 150).
- [x] Comida: mana e vida por segundo conforme a profissão (mago 5 a 6 de mana e 1 de vida; guerreiro 3 a 4 de vida e 1 de mana).
- [x] NPC que vende comida. Peso conforme o tipo: a mais leve permite carregar cerca de 100; guerreiro carrega mais.
- [x] Runas, no estilo do Tibia: de dano; parede mágica (ocupa 1 quadrado; corredor de 3 precisa de 3 runas; bichos
      não passam); bombas de fogo, veneno e energia. Criatura com medo daquele elemento não atravessa a área,
      a não ser que seja atacada.
- [x] Afinidades: cada criatura mais fraca a uns elementos e mais resistente a outros (a de gelo sofre mais com fogo).
- [x] Treino do nível mágico (magos e também guerreiros), ligado ao uso das runas.
- [x] RTC (batalha automática, como no Rubinot): um botão pequeno abre a tela onde o jogador programa. Curar com tal
      poção em X% de vida; repor mana com tal poção em X% de mana; usar tal magia/runa com 2 ou 3 criaturas; magia em
      área com mais de 6 (filtro por número de criaturas). Cada herói com a sua programação.
- [ ] Proteção contra trapaça: o servidor conferir XP, ouro e itens (hoje vêm prontos do aparelho). Fazer ANTES de
      liberar mercado ou venda de itens por dinheiro. A troca entre jogadores já existe (27/12/2026): o servidor confere
      o formato e que cada coisa chega uma vez só, mas ainda não sabe se o item foi ganho de verdade.
- [ ] Repositório público: qualquer um baixa o código do jogo. Voltar para privado (precisa resolver as montagens do GitHub).
- [x] Voz da equipe e live do jogo (src/voz.js), com botões na tela e no menu.
- [x] Saiu do jogo falando: a sala de voz da equipe continua no Realyz (faixa com microfone, Jogar e sair); no Android segue com o app minimizado (precisa do APK novo).
- [ ] Testar no celular: sair do jogo falando, minimizar o Realyz e conferir se a voz segue nos dois lados.
- [x] Status de combate (1 minuto), F5 volta ao mesmo lugar, proteção quando a internet cai, nível máximo 100 na Ilha do Amanhecer.
- [x] Estúdio Leão, public/estudio-leao.* (só músicos, artistas, streamers, criadores e influenciadores; nunca no perfil de prestador).
- [x] Bolso Cheio, public/bolso-cheio.* e server/src/routes/bolso.js (dinheiro da casa).
- [x] Estúdio Vitrine, public/estudio-vitrine.* (propaganda das lojas; abre no Painel da empresa).
- [ ] Testar no celular de verdade: gravar no Estúdio Leão, gerar vídeo no Estúdio Vitrine, voz e live do jogo.

## Realyz Lendas: fila de 28/12/2026 (Evandro)
- [ ] Mapa maior: masmorras mais longe da cidade (nível baixo perto, nível alto muito longe). Estradas só entre cidades e porto, sem criaturas ao alcance do ataque. Masmorra escondida: só entra no mapa, com nome, depois de vencida.
- [ ] Quando o Evandro avisar que os testes acabaram: tirar a rota até a porta (`guiaH`) e pôr a bússola apontando para um campo perto da masmorra.
- [x] Masmorras: salas maiores conforme a criatura (dragão = salão gigante), mesma quantidade de criaturas, corredores do mesmo tamanho, decoração conforme a criatura, menos baús de ladrão.
- [x] Ferramenta 3 em 1 no lugar da corda (corda, pá e vara). Buracos cobertos de terra ou pedra no campo, abertos com a ferramenta, com cavernas SEM chefe. Rios de pesca para quem está sem comida.
- [ ] Casas e guild houses em todas as cidades, menos na inicial (lá não se vende casa).
- [ ] Encantamentos com proteção por elemento e golpe dos chefes com elemento.
- [x] Depois: deserto com a cidade do deserto.
- [x] Cavernas de boca aberta no campo (entra andando, com criaturas dentro, sem chefe), além das que abrem com a pá.
- [x] Deserto: povo nômade (humanos) dominando a região, medusa, hidra e outras criaturas.
- [ ] Guerra de guildas: na guerra, qualquer nível pode entrar na equipe (sem dividir XP fora da faixa).

### Deserto, demônios e mundo reverso (ideias do Evandro, 28/12/2026)
- [ ] Deserto com 3 cidades de estilo árabe, cada uma com 10 masmorras (algumas dentro de cavernas subterrâneas do deserto). Povo nômade, medusa, hidra, múmias, escaravelhos e escaravelhos anciões (bem maiores). Cânions e montanhas. Oásis e miragens: pontos com água e árvores.
- [x] Pirâmides para invadir, com múmias e ouro. Areia movediça: pisou, cai num subterrâneo que é área de caça (múmias e outras criaturas, com ouro e itens). Sai achando a saída, que não pode ser difícil, ou usando o **pergaminho de teleporte** (item novo).
- [ ] Uma das cidades do deserto é de piramidezinhas: cada pirâmide pequena é uma casa à venda para os jogadores. Tem moradores e vendedores (NPCs) também.
- [ ] NPCs de cada cidade vestidos conforme o tema dela (deserto, elfos, amazonas, valquírias, humanos…). Vale para todas as cidades.
- [ ] Viagem entre as cidades do deserto por porto aéreo: tapete voador ou navio voador, bem bonito, com jeito de bárbaro e árabe, sobrevoando montanhas e cânions.
- [ ] Terras dos demônios ficam para o final: o acesso abre depois dos desertos (por progresso, não por nível). Deixar mais difícil, masmorras um pouco maiores, paredes com desenhos e enfeites que combinem com o cenário.
- [ ] Mundo reverso: quem vence a última masmorra dos demônios ganha acesso a um portal. É um universo paralelo: o jogo inteiro de novo, desde o início, com todas as criaturas e lugares em versão morto-vivo. O herói leva poderes, itens e nível. Quem abriu o portal vai e volta entre os dois mundos quando quiser. Criaturas são as mesmas, mas a força parte do nível em que o herói terminou o primeiro mundo (1000, 2000...): luta equilibrada desde o primeiro bicho, e daí começa uma evolução nova. Itens de lá são melhores e mais fortes. A roda de habilidades e os atributos escolhidos no primeiro mundo ficam selados no herói; lá abre uma roda nova e atributos novos.

### História do jogo (28/12/2026)
- [ ] Depois que o Evandro aprovar a história (documento "Realyz Lendas: a história do jogo"): texto de abertura, falas do historiador por região, cenas ao terminar cada ilha, contratipo do jogador e Omlesna.
- Base: dois mundos espelhados, Elarim (vivo) e Mirale (o reverso, morto-vivo). Sete povos reunidos na Cidade do Amanhecer. Cada região responde a uma pergunta até achar a porta, que fica debaixo do trono do Azrakar. Depois, invadir Mirale antes que eles invadam.

### Novas regiões e inimigos (ideias do Evandro, 28/12/2026)
- [x] Elementais (fogo, água, terra, pedra, energia, natureza, gelo), com chefes e uma masmorra em cada ilha. Terra também no deserto quando ele existir.
- [x] Torre dos Magos, na Ilha das Bruxas: castelo em que se SOBE andar por andar (pode ter subsolo) até o grande mago do mal, no topo.
- [x] Necromantes inimigos com cara de morte: foice, caveiras penduradas, manto. Ceifadores da morte no submundo dos demônios.
- [ ] Cidade dos Elfos: árvores gigantes, casas dentro das árvores, rampas para subir e pontes entre uma árvore e outra. Muito bonita.
- [ ] Cidade dos Humanos: ouro, joias, casas com engenhocas e tecnologia. Cidade das Amazonas. Cidade das Valquírias.

### A guerra do céu (ideia do Evandro, 28/12/2026, 13h02) — depois do mundo reverso
- [ ] História: os paladinos trabalham em segredo, com orações e ligações com o mundo espiritual, pedindo a intercessão do céu. Plantar sinais disso já no primeiro mundo (falas, igrejas, paladinos nas cidades).
- [x] Os magos sabem um pouco da guerra final: na Torre dos Magos há uma página rasgada por andar e a última fala do Morvane (`PAGINAS` e `ULTIMAS` em historias.js). É só a introdução; o sentido vem depois.
- [ ] Despertar angelical: uma entidade angelical desperta dentro de humanos, elfos e dos outros povos. É a classe dos anjos.
- [ ] Quem decifrar todas as masmorras do primeiro mundo ganha a segunda conexão espiritual: todos os personagens ficam ligados ao celestial.
- [ ] Depois de desbravado todo o mundo reverso, a guerra sobe para os céus: a última guerra entre o céu e o inferno.
- [ ] Final do jogo: Deus aparece e, junto com os guerreiros vitoriosos, encerra a guerra e instala a paz entre os mundos.

### Ladrão (ideia do Evandro, 28/12/2026, 13h15)
- [x] O Ladrão fabrica a gazua (ferramenta de abrir portas e baús trancados) para vender aos outros jogadores.
- [x] Para fabricar, o Ladrão junta peças nas masmorras. Do mesmo jeito, o Pequenino junta ingredientes e produz a poção de ficar pequeno. Os dois vendem aos outros jogadores no mercado.
- [x] O Mago produz poções de mana maiores (para guerreiros e outras profissões com pouca mana) e o Druida produz poções de vida maiores. Também para vender no mercado.
- [x] Mesa de trabalho nas cidades: é lá que se fabrica. O Paladino encanta armaduras com a bênção sagrada, e o Guerreiro encanta armas.
- [x] O Assassino fabrica anéis de invisibilidade e túnicas de esquiva que se prendem na armadura. O Arqueiro encanta botas e elmos. Tudo com valor parecido entre as profissões. Faltava o Necromante: sugestão feita, encantar anéis e colares com o toque da alma (devolve vida).
- [x] Regras dos fabricados: são especiais, só no mercado entre jogadores (vendedor do jogo não vende). A pessoa compra, toca em Usar, escolhe a peça, e o encanto dura 24 horas de batalha (só desconta enquanto luta).
- [ ] Conferir no jogo de verdade, com duas contas, uma compra e uma venda no mercado.

### Gelo ao sul, deserto ao norte (ideia do Evandro, 28/12/2026, 14h03)
- [x] Terras do Gelo: região nova, no extremo sul de todo o mapa.
- [x] O deserto fica no extremo norte de todo o mapa.
- [x] No gelo só vivem criaturas que resistem ao frio: aranhas de gelo, dragões de gelo, pé-grande, ursos, lobos do gelo (e as minhas sugestões: mamutes, trolls do gelo, elementais de gelo).
- [x] Vila pequena dos esquimós: humanos que migraram para o sul para desbravar. Uma muralha separa a vila das criaturas do gelo.
- [x] Depois da muralha é tudo aberto, sem construções: rios congelados e cavernas dentro das montanhas de gelo. No fim do gelo há um mar, com um porto só, e de lá o barco volta para as cidades dos humanos.
- [ ] Ursos e lobos também nas florestas das outras terras.
- [x] Trenós puxados por lobos levam o herói de um ponto a outro do gelo.
- [x] O herói aluga os lobos no porto, vai de trenó até as áreas de caça e desce onde quiser.
- [ ] Mistério debaixo do gelo: por uma caverna se chega a uma cidade subterrânea desconhecida dos humanos, com uma floresta dentro do gelo. Lá vivem especialistas de todas as raças, que tentam descobrir o que existe no gelo. Também masmorras de mistério.

### História e livro (Evandro, 28/12/2026, 14h09) — guardar, NÃO fazer o livro ainda
- [ ] Mais tarde: livro ilustrado para vender. Uma equipe de guerreiros, cavaleiros, druidas e magos atravessa toda a história e conta a própria, até conquistar tudo. A história do jogo é a introdução e a base.
- Base do gelo: humanos migraram para o sul, ergueram a vila e a muralha. Debaixo do gelo há uma cidade desconhecida, com uma floresta viva, onde especialistas de todas as raças estudam o que o gelo esconde. Isvard, o coração congelado, é a tampa desse lugar.
- Pronto em 28/12/2026: mapa das Terras do Gelo e do Grande Deserto, trenó, barca do rio, navio voador, pontes, pirâmides com portal, areia movediça, pergaminho de teleporte. Falta: cidade debaixo do gelo; as outras 2 cidades do deserto e a cidade das piramidezinhas à venda.

### Viagens e mapa ligado (Evandro, 28/12/2026, 14h10 a 14h14)
- [x] Ninguém é teletransportado: no barco, no trenó e no navio voador o herói vai em cima, acompanhado, até o destino. Também dá para ir a pé, por distâncias grandes.
- [ ] Rios entre as cidades para os barcos navegarem, com pontes onde o rio corta o caminho das caçadas.
- [x] A parte dos demônios só abre depois do deserto.
- [x] Pirâmide no fim do gelo e outra no fim do deserto, com um portal que liga as duas (o único teletransporte).

## Lendas · 30/12/2026 (madrugada)
- Feito: chefe e especiais invisíveis para quem não é o anfitrião (o recado do golpe vinha sem `q`, a conta do balanço do corpo dava número inválido); ninguém fica trancado fora da sala do chefe; quem cai volta para a equipe e, se ela vencer sem ele, recebe loot no depósito, ouro, XP e vai para a cidade; loot do chefe à vista de todos; encantos da primeira ilha (preço ÷200, metade do bônus); três vilas nos campos; 2.500 de ouro para a equipe (até 03/01).
- Feito (2ª leva): página congelada no computador (a conferência da placa de vídeo esperava desenhos ainda não prontos); ossos e rochas novos; ordem do combo; configurações na conta do herói; ping ao lado do nome; faixa da XP abre com o nível; recargas iguais entre profissões; encantos da primeira ilha 5 mil, 15 mil e 40 mil; livro deitado ao abrir.
- Feito (3ª leva): figura do elemento sai do livro (`espiritos9.js`); criatura conjurada sai do livro como sombra e nasce entre o herói e o inimigo mais próximo.
- Feito (4ª leva): ping só no alto e na barra da equipe; configurações prontas do AUTO por caçada (`S.rtcP`, `S.rtcA`), com ordem do combo e elemento de cada magia; a ordem não aparece na tela do jogo. Não mexer nos níveis ganhos pelo erro da XP (Evandro).
- A partir daqui o Evandro quer poucas publicações: 3 entregas grandes, sem publicar no meio enquanto a equipe joga.
- Publicado às 02h50: loot individual (cada um sorteia o seu nas criaturas que ajudou a matar; nada vai para o líder; cada um abre o seu baú) e montarias por profissão (`montarias9.js`), vendidas pelo Ravi em todas as cidades (8, 30 e 90 mil).
- PRONTO E NÃO PUBLICADO (1ª entrega, ramo `lendas-em-andamento`; o Evandro pediu para avisar antes de pôr no ar): portal com moldura por profissão e herói atravessando (`molduras9.js`); móveis para procurar com loot (`procura9.js`); magias do Ladrão (`sombra9.js`); tiro por cajado e efeito por grimório (`grimorio9.js`).
- 2ª entrega, a fazer: entradas das masmorras com a cara das criaturas; milharal assombrado com espantalhos e corvos; florestas assombradas; criaturas voadoras; estradas com vilas devastadas. 3ª entrega: chefes redesenhados, mundo reverso, 4 masmorras.
- Lista antiga: milharal assombrado com espantalhos e corvos; entrada no portal andando e moldura por classe; estantes e objetos com loot; magias do Ladrão; entradas das masmorras com a cara das criaturas; ataque por cajado e efeito por grimório; criaturas voadoras, campos e estradas; masmorras do mundo reverso.

## Pedidos do Evandro de 30/12/2026, madrugada (anotados na hora; ordem combinada)
1. **Montarias** no padrão do jogo: cavalos (feitos), aves (feitas), unicórnio alado guerreiro e robusto, dragão morto-vivo (especial, qualquer classe), vassoura, galho, nuvem de almas, tapete que ondula com o herói sentado de pernas cruzadas e o vento batendo. Todos podem comprar qualquer montaria; a que combina com a classe dá 5% de velocidade e um bônus pequeno; a loja avisa quando não combina.
2. **Montanha dos Monges**, cidade grande: picos altos com cachoeiras, cânions com pontes de corda trabalhadas, caminho costeando a montanha com escadarias e imagens esculpidas (mestres, garças, tigres, sol; NENHUM deus nem Buda), bonsais nos topos, pátios de treino, sinos, meditação; comércio embaixo, perto da estrada. Monges estilizados com respeito: artes marciais, paciência, contato com Deus (um só).
3. **Cidade dos Elfos** na floresta, no meio das árvores.
4. **Florestas**: árvores malignas, plantas carnívoras e silvestres, macegas, matinhos, folhas caídas; bicho escondido atrás da moita mexe a folhagem e aparece aos poucos, sem travar.
5. **Mini fazendas feudais** nas plantações (casa, celeiro, moinho, cercas, animais, gente).
6. **Reino**: rei no castelo; em cada cidade a mansão dos Cavaleiros do Reino (proteção do rei), que dão as missões. Ranks E, D, C, B, A, S, SS, SSS por masmorras vencidas; prêmio de XP 2x (E, D), 3x (C, B), 4x (A em diante) da caçada; ex.: matar 2.500 de uma criatura. Caçar, coletar, eliminar ameaça. Missões de equipe (com cadastro) e de guild (bem maiores, em etapas; escrever todas e mostrar antes). Limite por dia.
7. **Gemas** na roda de habilidade completa: 3 qualidades, itens semi-raros, raros, épicos e lendários de criaturas específicas, forja com fornalha e martelo; poder especial, não só número. Mostrar a lista antes.
8. **Tavernas** viking/medievais pelo mapa: música, dança alegre sem sensualização, dados, cartas, bebida (vista embaçada, tropeça e cai). Aposta só com fichas da taverna; fichas trocam por enfeites únicos da casa, presos à conta. Balcão de comércio entre jogadores para itens de colecionador (moeda comprada, sem saque, taxa pequena). Jogo para 16 anos; pode sair da página do Realyz.
9. Tirar o **contorno preto** das montanhas e do mapa.
10. **Subir e descer da montaria** animado. Tapetes mais estilizados, um diferente do outro.
11. **Olhar para cima** arrastando; **céu** com sol andando, nuvens com volume, lua, planeta com anéis e lua vermelha com fases (de dia clarinhos), estrelas que giram e mudam por dia, constelações próprias, estrela cadente.
12. **Montanhas altas** no horizonte com paralaxe e dentro do mapa; cachoeiras, pedreiras.
13. **Terra dos Entes**: árvores gigantes; à noite, entrando no meio delas, os entes cantam (música criada do zero, cresce de perto). Faz divisa com a Floresta Sombria: de um lado viva, do outro morta, com faixa de transição.
14. **Música no jogo**: botão pequeno no menu ao lado do AUTO, com as playlists do Realyz da pessoa e as rádios, volume separado. Ouvir sozinho ou com a equipe (mesma música junto, cada um pode sair).
15. **Barco**: barco bem melhor (viking caprichado), cena do herói subindo nele, e a tela de viagem/carregando refeita com imagens do próprio jogo e animação melhor.
    Navio voador do deserto, trenó e barca já existem: refazer com o mesmo capricho e NPCs a bordo (capitão, remadores, músico, viajantes).
16. **Magias de nível 300**: uma suprema por profissão, com cena própria; mostrar a lista antes de fazer.
17. **Projéteis de verdade**: fogo dos chefes = labareda com cauda, fumaça, fagulhas e queimado no chão (nada redondo); Ladrão e Assassino = adagas e shurikens enormes girando, com rastro, cravam no alvo.
18. **Servidor do jogo em São Paulo** (ping hoje ~280 ms): pesquisar opções e preço quando o Evandro disser sim.
19. **Mundo maior e com lógica**: nada de tenda de mercador ou vila colada na cidade/castelo. Em volta da cidade só fazendas; tavernas e mercadores nas encruzilhadas longe; cada povo na sua terra distante; Monges, Elfos, Entes e Floresta Sombria no fim do mundo. Aumentar o território.
20. **Mercadores no lugar da caçada** (não só poção na beira da estrada): escondidos na mata e nas áreas de caça, combinando com as criaturas: herborista nas aranhas, caçador nos lobos, coveiro no cemitério, ferreiro foragido nos orcs, bruxa no pântano, acampamento na neve, explorador nas ruínas; compram melhor o que cai ali.
21. **Terra dos Anões** nas montanhas: portão de pedra, descer ANDANDO (não é masmorra) por minas com casas de anões, forjas, trilhos, pontes. Missão no fundo: dragão gigante de armadura de ouro deitado no tesouro, com sela antiga (já foi montado). Só quem derrota ele (`S.drg9`) pode comprar o dragão; o Necromante já pode, faz parte da história dele.
22. **História de cada classe**: cada uma com a sua e um privilégio próprio.
    Dragão Morto-Vivo = só Necromante (ele reergue o morto). Dragão VIVO = outras classes, não se compra: vencer o dragão dos anões sem matar, ganhar o respeito, virar Montador de Dragões, depois achar um dragão que aceite.
23. **Domar criaturas**: utensílios de convencer (item) com chance de dar certo e de quebrar. Proposta: pantera/lobo 30%, tigre/leão 20%, elefante/rinoceronte 15%, mamute 10%, dragão vivo 4%; falhou = 50% de quebrar e a criatura ataca; cada falha soma chance na próxima; enfraquecer antes ajuda. **PARTE FEITA: urso 20% e leão 7% com Laço de Domar; falta tigre, elefante, mamute, voadores e camelos.**
    Domar vale também para voadores (águia gigante, grifo, morcego gigante, corvo): antes precisa fazer pousar (isca ou rede).
    Deserto: camelo (mais bagagem) e dromedário (corre mais na areia), 40% de chance.
24. **Terra dos Gigantes**: o herói fica pequeno (móveis do tamanho de casas, pegada vira lago, chão treme); esconder e fugir tanto quanto lutar; nível alto, último reino.
    Leão = raríssimo, 7% (perto do dragão), majestoso; tigre fica 20%.
    Leão domado: armadura dourada, sela real, juba com brilho de luz e brasas douradas ao correr, cena quando aceita o dono.
25. **Revoada de Fadas** (montaria do Druida): nuvem de luz e pétalas, fadinhas de asas transparentes em volta e na frente, puxando por fitas de luz; par da nuvem de almas. **FEITO (src/fadas9.js, 3 qualidades).**
26. **Aluguel no tratador**: cavalo simples (uma pessoa) e carroça (equipe inteira: um conduz, os outros vão sentados atrás), por tempo, barato. Também **carruagem nobre** (fechada, brasão, lampiões, veludo, dois cavalos de armadura) para comprar ou da guild.
27. **Rastro das montarias** (1 a 2 quadros, piscando, ficando para trás), conforme o estilo: dragão sombra + verde, unicórnio luz dourada, fênix brasa, tapete estrelas, almas névoa, galho pétalas, cavalos poeira.
28. Cavalos mais de guerra (cabeça, crina de fios, equipamento) e dragão com couro de escama, rosto, orelhas, asas e cauda detalhados.
29. **Pescaria com cena**: escora as armas, abre a mochila no chão, tira vara e isca, senta de pernas cruzadas na beira, lança a linha, boia mexe, no fim guarda tudo e pega as armas. **FEITO (src/pesca9.js).**
30. **Mochila visível** em cada herói, no estilo da classe, mais cheia conforme o loot, níveis de mochila (cabe mais e mais bonita), opção de esconder.
31. **Estábulo do Ravi** perto da praça (hoje em 30,3, escondido no leste): estábulo de verdade com os cavalos à vista e o aluguel.
32. Mochila do Mago flutua e é invocada com magia (abre sozinha, itens voam); Necromante com mãozinha de osso. Mochila muda com o rank.
33. **Estamina de 3 h** caçando (acabou: mais lento e metade da XP, sem travar). **Acampamento**: barraca puxada da mochila (qualquer classe, ele + 1, recupera devagar) e **Abrigo do Druida** (magia: raízes viram cabana viva, equipe toda, recupera o dobro). Sentam em volta do fogo, conversam, música junto; pode ser atacado em lugar perigoso. **PARTE FEITA: Acampamento e Abrigo do Druida prontos, src/acampa9.js; falta estamina, fluido e boost.**
    Estamina: 2 h conta grátis, 3 h 30 Premium. Abrigo do Druida recupera mais e mais rápido, para ele e aliados. **Fluido de estamina** (moeda comprada, 2 por dia, o 2º mais caro; também feito no caldeirão/missão). **Boost de XP +50%**: 3 de 1 h + 1 de 30 min por dia, preço crescente. Zera à meia-noite.
34. **Cidades temáticas por ilha**: iluminação, lustres, telhados, bandeiras e plantas conforme o tema (lustre de caveiras no lugar dos necromantes, cristal na neve, lava nas cinzas, cogumelo e vaga-lume no pântano, vela roxa no bosque da noite, vidro colorido no deserto).
35. **Cidade de verdade em bairros** (bem maior): praça central (fonte, templo, depósito, quadro de missões), Rua dos Ferreiros, Rua da Magia, Mercado, Estábulos junto do portão (cercado, cavalos à vista, aluguel, Ravi), Taverna, Mansão dos Cavaleiros e Castelo na parte alta, casas dos jogadores. Fazer a 1ª ilha inteira, mostrar, depois levar às outras com o tema de cada uma. NÃO pôr os lojistas todos na praça.
    Estábulos no **portão dos fundos** da cidade. Na **entrada, junto dos barcos (porto)**: comerciantes e gente encenando (carregadores, pescador, vendedora gritando, crianças correndo, guarda), NPCs andando.
    Porto: mercadorias entrando (caixotes, barris, sacos dos barcos), carregadores nas costas e em carroça de mão até o mercado, guarda conferindo.
36. **Entradas das masmorras: NENHUMA repetida.** Cada uma com desenho próprio, a partir da história e do chefe; fazer por ilha e mostrar as fotos de cada grupo. **PARTE FEITA: as 116 entradas têm conjunto único (src/entrada9.js); falta a porta com encenação de abrir.**
    Entradas com **porta e encenação de abrir**, com efeito (cada uma a sua): porta dupla que range, alavanca, pedra que rola, botão que se aperta e a parede desce, teia que rasga, raízes que se afastam, crânio que abre a boca, correntes que caem; só depois aparece o portal.
37. **Cervo Celestial** (montaria mais rara do jogo, muito difícil de conseguir): branco perolado, galhada enorme de cristal com estrelas, pelos longos de luz, galopa VOANDO pisando em degraus de luz, rastro divino fino. Esculpir com anatomia real.
    Cervo Celestial vive na divisa: **Mata Celestial** (luz) | **Mata dos Entes** (meio) | **Floresta Sombria** (escuridão). Guarda o equilíbrio; só de noite, em certas fases da lua; foge de barulho e de quem chega montado; no lado escuro a grama acende e as árvores mortas dão folha por um instante.
38. **Cervo Sombrio**, irmão caído do Cervo Celestial, da Floresta Sombria: negro, galhada quebrada pingando sombra, olhos de brasa roxa, costelas na névoa, grama morre onde pisa. Quem tem um não pode ter o outro.
    Preço por enquanto: 500 mil de ouro cada; no lançamento, por **Fichas do Realyz** (moeda comprada). Manter também a conquista difícil. A moeda da taverna se chama **Tampinha** (não se compra nem se vende), para não confundir com as Fichas.
39. Figura do livro (Mago, Necromante, Druida): livro mais à esquerda e acima do ombro; a figura vai se formando com um rastro, anda um pouco à frente, se apresenta um pouco acima, discreta, SEMPRE virada para o alvo.
40. Golpe simples do Mago muda com o elemento (fogo = labareda, gelo = estrela de gelo, morte = caveira).
41. Cervo = cervo rei: musculoso, pernas fortes, rosto grande, galhada bem aberta, enorme. O Sombrio igual.
42. Pular da montaria voando: abrir os braços, equilibrar, esticar as pernas; a montaria acompanha mais um pouco. Pular MONTADO por cima de um galho: o herói salta por cima, a vassoura passa por baixo e ele cai de volta nela.
43. Cervos pelas imagens do Evandro (30/12, 4h41): Celestial BRANCO com armadura, galhada e detalhes dourados; Sombrio negro com ouro e pedras roxas. Sempre dizer "cervo". Bônus para TODAS as profissões (+5% vida, poder e velocidade).
44. Montaria não entra em masmorra (já é assim; vale para os Cervos).
45. Golpe simples com a cara do elemento em uso também no Druida e no Necromante, e efeito visual do elemento nos golpes DE PERTO de todas as profissões.
46. Arma encantada com chance de efeito: fogo queima de leve e impede a criatura de se curar; gelo deixa lenta; veneno envenena; raio atordoa; morte enfraquece; sagrado fere mais mortos-vivos.
47. Mercado de Montarias: loja GRANDE, teto aberto (as montarias saem voando), bem visível, nada atrás de casas: mercador do deserto com tapetes, mago com vassouras, estábulo de cavalos, poleiro das aves, altar dos Cervos. Estaleiro grande no porto. **PARTE FEITA: Mercado de Montarias pronto na 1ª ilha, src/feira9.js; estaleiro grande e feira do cais prontos (src/porto9.js); faltam as outras ilhas.**
48. Equilíbrio dos mundos (Evandro, 30/12, 4h53): Terra dos Demônios só dá para caçar com nível 750 a 800 em diante, terminando perto do 1000. Espalhar a força das ilhas anteriores para trás. Portal do Mundo Reverso: nível 1000 E todas as missões completas. Terras novas (Anões, Gigantes, missões S) preenchem o meio.
49. Olhar para cima: mouse só pela rodinha (ou botão direito) arrastando; celular arrastando o dedo. Botão esquerdo nunca levanta a câmera.
50. Terra dos Demônios com teto de rocha (nada de nuvem nem pedra solta no ar).
51. Montaria que voa passa por cima de pedra, arbusto e árvore; contorna montanha, muralha e casa.
52. Terra dos Demônios = final do primeiro mundo: a mais estilizada de todas (rios e cachoeiras de lava, pontes de osso, correntes gigantes, estátuas, castelo do Azrakar ao fundo, portões próprios). Aberta para quem quiser ir; campo 750+, masmorras recomendadas 850 a 900 com equipe.
53. Acesso à Terra dos Demônios (Evandro, 30/12, 4h56) — corrige o 52: mínimo nível 750 + Terra dos Gigantes completa. O barqueiro só conta rumores; loots trazem pistas que montam o MAPA da rota; o jogador apresenta o mapa ao barqueiro e a rota abre SÓ para ele. Quem tem o conhecimento pode levar a equipe; quem vai de carona não ganha a rota (não volta sozinho nem leva outros). Fazer junto com os Gigantes (antes disso não trancar).
    Regra final (4h56): TODOS da equipe com Gigantes completos e nível 750; só UM precisa ter o mapa; convidado sem mapa não aprende a rota.
    Mapa em 4 pedaços (proposta minha, aguardando o Evandro): Anões, Necromantes, Deserto, Gigantes. Gigantes dá só o último pedaço.
54. Diário do personagem (Evandro, 30/12, 4h57): história e missões ligando ilha a ilha (o que falta para passar à próxima), escritas por mim; cada missão vencida vira página do diário, com pistas e pedaços do mapa colados; cada profissão conta do seu jeito. **PARTE FEITA: Diário pronto, src/diario9.js; falta o mapa em 8 partes e as missões que ligam as ilhas.**
    Mapa (corrigido 4h58): TODO povo tem um pedaço da história. 8 partes: Monges (porta da paciência), Pequeninos (cantiga com o nome), Mestiços (rastro de quem voltou), Elfos (mapa das estrelas), Anões (bússola), Necromantes (voz do morto), Deserto (portão na pirâmide), Gigantes (chave do rei).
55. (4h59) Os povos são AMIGOS: não se mata um povo para pegar a história dele. A peça se perdeu em OUTRA terra e o herói caça as criaturas de lá para achar: anão/bússola com os orcs (Pedreira do Ciclope); elfos/mapa das estrelas com as aranhas (Bosque das Tecelãs); monges/discípulo na Ilha dos Trolls; pequeninos/cantiga com as bruxas; mestiços/carta no deserto; gigantes/chave no ninho dos dragões. Volta, entrega, ouve a história, página no diário.
    (4h59) Outra forma: vencer a ÚLTIMA masmorra da ilha liberta um prisioneiro (anão, elfo...) atrás do chefe; ele conta a história e entrega a peça; depois aparece vivo na terra dele e reconhece o herói. Misturar os dois jeitos.
56. (5h02) CEIFADOR: estilizar para amedrontar (capuz fundo, olhos em brasa, manto de fumaça, foice acesa, almas), mais mobilidade (desliza, some e aparece nas costas), ataque mais rápido, crítico com aviso. Criaturas não se amontoam: cercam o herói. **PARTE FEITA: Ceifador novo: rosto, fumaça, some e aparece nas costas; criaturas cercam em vez de fazer fila.**
57. (5h02) Coleção de montarias: toque rápido usa a escolhida; segurar P/cavalinho abre a lista; também no menu.
58. (5h04) Mochilas por profissão: mostrar em foto (todas lado a lado, no corpo) antes de pôr no jogo.
59. (5h05) Lava viva (bolhas, crosta, ondas lentas); mar com ondas quebrando na costa; barco balança.
60. (5h06) Mar jogável: montarias do mar e da lava, navegar entre ilhas pela rota do mapa, ilhotas, naufrágios, recifes de caça e pistas da história no mar.
61. (5h07) Eventos e movimento na cidade: circo com lona, palhaços, malabaristas, cuspidor de fogo, músicos, desfile, feira, datas comemorativas; NPCs circulando e atrações com hora marcada. **PARTE FEITA: virada do ano com queima de fogos e Circo da Lua Cheia (src/circo9.js); falta desfile e feira.**
    Cidade viva: moradores com rotina (manhã abre loja, noite luzes e taverna), cumprimentam pelo nome conforme a hora, comentam a montaria e os feitos do herói, conversam entre si; crianças, cachorro, gato.
    CORREÇÃO (5h08): NPC só conversa quando o jogador aperta Falar perto dele; nada de falar sozinho.
    (5h08) Loja NUNCA fica sem lojista: ele se mexe só dentro dela. Ajudantes com a cor da loja andam pela cidade e indicam o caminho (seta) quando o jogador fala com eles.
    (5h08) Mapa: só lojas, masmorras, lugares importantes e a casa do próprio jogador. Ajudantes e casas dos outros não aparecem.
62. (5h09) Mapinha: norte sempre em cima (só a seta gira), maior, meio transparente, 8 direções, menos marcação. No MUNDO REVERSO a bússola aponta ao contrário e enlouquece perto dos portais.
63. (5h17) ASSASSINO: hemorragia (chance por golpe, acumula até 5, sangra mais se a criatura corre, pingos no chão, crítico com 5 estoura).
    (5h18) Hemorragia: cada corte = 0,5 s, no máximo 2 s; longe do alvo para logo; não mata sozinha. FEITO.
64. (5h19) Luta de perto: apertou para trás (fugindo do alvo), não dá hit nem golpe no ar; só magia. Quem ataca de longe recua atirando. FEITO.
65. (5h20) AUTO: apertar para trás solta a criatura; não volta nela sozinho até clicar nela, apertar atacar ou andar na direção dela; parado, defende no lugar. FEITO.
66. (5h24) Escolha dos heróis: miniatura 3D do herói girando com o que ele veste agora (no lugar da foto parada). **FEITO (miniatura girando na lista de heróis).**
67. (5h24) Criação do herói: trocar as imagens feias por fotos do herói 3D do jogo (profissões e raças em pose, armadura bonita); o escolhido grande e girando.
68. (5h25) Fênix/aves: pescoço curto e grosso, cabeça maior, cara de águia.
69. (5h27) ERRO: AUTO atacava montado e derrubava da Fênix. Montado, AUTO só usa poção/comida; voando alto, criatura do chão não alcança.
70. (5h27) Cabeça achatada em cima em alguns heróis: arredondar o topo e dar volume ao cabelo, todas as raças.
67b. (5h28) Na criação, cada profissão já com a peça inicial na cabeça (mago chapéu, guerreiro elmo...).
71. (5h30) Traje de Iniciante por profissão: bonito, atributos fracos; cada item diz qual NPC fez ("Feito por Fulano, ferreiro da nossa ilha."), usando os moradores que já existem na cidade. Visual pode ir por cima da armadura boa. **FEITO (traje + página "Aparência das roupas").**
72. (5h30) Chifres fora dos chapéus/elmos de jogador (vira piada): trocar por asas, penas, coroa ou crista. Chifre só em criatura.
73. (5h30) Cada peça do Traje de Iniciante com nome próprio (ex.: "Aurora, a Primeira Lâmina") + NPC que fez. **FEITO (nomes próprios).**
74. (5h31) Chapéus de mago variados: tamanhos, ponta caída/enrolada, aba dobrada p/ cima de um lado (esquerda), pedras brilhando, penduricalhos. **FEITO (5 formatos em chapeuNobre).**
75. (5h32) Mochilas refeitas: mais representativas do tema (as primeiras ficaram básicas). Só entram com a foto aprovada; MOCH9 desligado.
76. (5h33) Mochilas estilizadas (demônio, élfica, dragão, anão, gelo) FAZER AGORA e vender por ouro do jogo; por dinheiro de verdade só depois.
77. (5h34) Árvores com copa de bola lisa (algodão) flutuando: revisar TODAS as árvores, moitas e macegas; folhas de verdade, por terra (escuras: secas, tortas, teias/brasas).
78. (5h34) Cajado do Tempo: mais grosso, torto, círculo grande com ampulheta maior flutuando no meio, girando, areia brilhando. Cabo com duas serpentes-dragão douradas enroladas (5h35).
79. (5h36) Cajado do Tempo lendário (stats melhores); os que já existem sobem sozinhos, de todo mundo.
80. (5h36) Manto dos magos: subir a barra p/ aparecer as botas; barras estilizadas (pontas, rasgada, aberta, mullet), não redonda de saia; estilização bordada no meio da capa.
81. (5h37) Reencantar: se o encanto antigo não acabou, paga para tirar e depois faz o novo (na encantadora). Pergaminho de encantamento: vai na mochila, um pouco mais caro, tira o antigo sozinho. POR ENQUANTO por ouro do jogo (5h38); depois pela moeda comprada com dinheiro de verdade.
82. (5h40) Florestas com caça mansa (coelho que sai da toca, galinha-do-mato, corça, javali manso...): perambulam perto, não atacam, fogem correndo ao apanhar, aguentam alguns golpes no começo do jogo, soltam comida. **FEITO (src/caca9.js).**
83. (5h53) Sinal no mapa para a equipe: só piscante, some sozinho. Computador: clicar no mapinha. Celular: botãozinho ao lado do mapinha abre ele um pouco maior e toca no lugar.
84. (5h54) Mapa geográfico de verdade: litoral, relevo sombreado, rios, lagos, estradas, matas, neve, cidades; não só um círculo.
85. (5h55) NPCs treinando nas cidades. Monges: mestre na frente passando treino, turma repete; duplas 1x1; ciclo de MAIS DE 1 MINUTO sem repetir cena (aquecimento, socos, chutes, postura, duplas, correção, reverência). Elfos: arco em alvos. Magos: magias e objetos flutuando. Cidade grande: soldados no boneco, bigorna. **FEITO (src/cenas9.js).**
86. (5h56) De vez em quando, em horas diferentes: carroça atravessa a cidade, magos soltam foguetes, crianças correm brincando. **FEITO (src/cenas9.js).**
87. (5h56) Plebeus carregando frutas e compras para casa; casas de plebeus com gente; casas à venda = casas dos heróis (aparência melhor). **FEITO (casas de herói com varanda, floreira e placa À venda).**
88. (5h57) Bandeira do herói na frente da casa: formato, cores e símbolo; estilos ganhos vencendo masmorras. **FEITO (src/bandeira9.js).**
89. (5h57) Masmorra com informação antes de entrar: historinha em tom de boato (portadores de itens lendários, armas perdidas do nosso exército, materiais que ajudam os nossos armamentos), criaturas, chefe, o que pode cair e chance de lendário. Boato sempre verdadeiro, ligado ao que cai. **FEITO (página da masmorra).**

## Pedidos de 30/12/2026, das 10h30 às 11h30
90. Estamina com a conta das horas que sobram no dia; recupera offline, no treino (mais devagar), no templo, na Casa de Repouso, na barraca e no Abrigo do Druida; poção por ouro do jogo. **FEITO (src/estamina9.js, src/repouso9.js).**
91. Acampamento: mochila sai das costas e fica no chão, botão de desmontar, pergunta ao sair da área segura, área segura, opção na mochila (I), no Menu e na tecla O. **FEITO.** Cozinhar na fogueira (carne seca, espeto, peixe na folha, ensopado). **FEITO (src/cozinha9.js).**
92. Leão refeito (juba dourada, musculoso, sela, passo de felino); não mostrar chance; bichos raros com lugar e hora. **FEITO (esculpe_leao.py, `lugaresR`/`janelaR`).**
93. Criaturas acompanham a ladeira; enfeites, túmulos e baús nivelados com o chão. **FEITO (`ladeira9`, `incl9`).**
94. Mochila do mago sem livro aberto; penduricalhos: mago pedras, necromante caveirinhas e aranhas, druida flores. **FEITO.** Falta: detalhes nas mochilas das outras profissões.
95. Criaturas passeiam (lado, trás, olham em volta) e saem de tocas. **FEITO.**
96. Escaravelhos refeitos ("estamos matando um pão"). **FEITO (areias.js).**
97. Rodinha do mouse sem menu aberto: olha para cima e para baixo. **FEITO.**
98. Vida e mana por profissão, e pontos de atributo que rendem de verdade, com comparação antes/depois na ficha. **FEITO (`RENDE9`, `NUM9`, `comp9`).** Falta: revisar o dano de cada habilidade, uma por uma, por profissão.
99. **33 criaturas com desenho antigo** para refazer pela régua do LEIA-ME: orc, troll, goblin, xamã, berserker, lobos, aranhas, esqueletos, elfos negros, bruxa, harpia, ciclope, minotauro, medusa, zumbis, espectro, súcubo, cão do inferno, nômade, servo do dragão, cavaleiro morto, vulto, guardião.
100. **[feito 30/12 à tarde]** Campo de Treino fora da cidade (4 bonecos diferentes, 3 alvos, círculo dos magos, mestre de armas); bonecos saíram da praça.
101. **[feito 30/12 à tarde]** Bairros na capital: Rua dos Ferreiros, Beco dos Magos, Feira, Rua do Ouro. Falta fazer nas outras ilhas.
102. **[feito 30/12 à tarde]** Praça da Fonte (chafariz de três bacias, bancos, canteiros, pombos), lampiões de ferro trabalhado, idosos sentados. Falta: praças menores com fonte em outros pontos.
103. **[feito 30/12 à tarde]** Moradores, meninos e meninas todos diferentes, com carga, brinquedos e caminhos próprios; magos dos fogos um de cada vez, com caminho sorteado.
104. **[feito 30/12 à tarde]** Leão e urso refeitos, pegadas, ponto e hora de aparecer; tocas de pedra e covas com lápide; tudo inclinado com o terreno.
105. A fazer: conferir o dano de cada golpe por classe; penduricalhos nas mochilas das outras classes.
106. **Pelo, cabelo e barba com movimento** (Evandro, 30/12): pelo macio em fios que balançam; nada de lasca solta (porco-espinho). Lobo primeiro, depois leão, urso, cabelos e barbas.
107. **Asas** parecem asa-delta: refazer com braço, dobra e penas em camadas que abrem e fecham (aves, harpia, águia, demônios, dragões).
108. **Medusa** bem mais assustadora: cobras vivas na cabeça, rosto de monstro, garras, corpo de serpente. Evandro pode mandar imagens de referência do ChatGPT (lista das 33 enviada).
109. **Criaturas a partir da arte** (30/12): corpo inteiro pelo TripoSR (licença MIT; `corpo_triposr.py` + `corpo_arte.py`), frente = desenho. Orc feito; falta acertar costas da mão e da perna, bochecha do lado direito e dobra do ombro no golpe. Depois as outras 11.
110. **Heróis** pelo mesmo caminho, se o Orc for aprovado (pedido do Evandro, 13h55).

## Pedidos de 30/12 às 16h (lista do Bloco de Notas e mensagens)
111. Magias no automático conforme o número de criaturas (1 bicho = magia pequena; bando = área; chefe libera todas).
112. Criaturas não saem de buraco: casinhas de bruxa, bocas de caverna para ursos, grutas com entrada de gruta, tocas próprias; casas para as criaturas mais inteligentes.
113. Criança da bola: não jogar sozinha com a bola voltando; jogar com outra.
114. Efeito do livro: magia não pode ter a mesma animação do ataque básico; efeito que sai do livro diferente por magia e por classe (o de gelo também muda).
115. Magias em T dos magos com desenho muito simples: refazer; bola de fogo tem que queimar o alvo.
116. Borboletas e abelhas nas flores; mosquitos em volta de criaturas mortas (floresta sombria).
117. Aves: ele ainda não vê; vários tipos, bem diferentes (nossa fauna). Voam perto das árvores, dão um giro, sobem e somem no céu.
118. Faunos, centauros e outros seres: pesquisar e fazer.
119. NPC atravessando paredes e poços.
120. NPC e atiradores com arco ou besta: ficar em posição de tiro ao mirar.
121. Pequenino: boleadeiras com efeito de corrente nos alvos, nas magias.
122. Portos e praias estilizados; lava com movimento também nas costas; ondas maiores quebrando ao fundo no mar.
123. Ampliar cidades e quadras, muito mais casas; carroças circulando; NPC guerreiros e magos entram pela porta da loja da profissão (e somem lá dentro).
124. Casas para morar de verdade: colocar móveis e itens; vender mesas de trabalho no estilo da profissão.
125. Todas as raças circulando em todas as cidades; músicos com violão, harpa e instrumentos da época, com lugar próprio.
126. Flores: campos de rosas, girassóis, lírios, copos-de-leite, flores azuis; lótus só em campos raros.
127. Caixas de abelha penduradas nas árvores, ursos em volta tentando subir.
128. Todas as criaturas e heróis no caminho novo (arte -> corpo -> pintura), inclusive melhorar as que já estão boas.
129. **PRIORIDADE — casas das cidades**: de perto dá para ver dentro pela janela; de longe aparece a sacada, itens colocados e coisas penduradas na parede. Junto com 123 e 124.
130. Troféu: cabeça de chefe, com chance de cair (nem sempre). Só um do grupo recebe: sorteio entre quem deu mais dano, quem bloqueou mais e quem curou mais. Pendura na parede da casa ou vende no market.
131. Líderes e fadas também no padrão novo (arte -> corpo -> pintura). Mensagem das fadas veio cortada ("Fadas a gente precisa...").
132. Fadinhas: casinha nas árvores, voam pelas flores deixando rastro de purpurina colorida e voltam para casa.
**Licença dos corpos novos (30/12, 16h40):** corpos do Orc e do Goblin saíram do Hunyuan3D (Tencent): resultado não pode ser usado/mostrado na UE, Reino Unido e Coreia do Sul. NÃO publicar nem subir no GitHub até o Evandro escolher: (1) alugar placa de vídeo e refazer com TRELLIS.2 (MIT) ou (2) usar o da Tencent com bloqueio de países. Arquivos em /home/claude/guardado.

## Pedidos de 30/12 às 17h50
133. **PRIORIDADE: teleporte**: área própria na cidade; nunca chegar em cima de outra pessoa (o próximo chega ao lado); o herói tem que ENTRAR no portal (o corpo some ao passar), hoje parece que só atravessa.
134. Móveis das casas com utensílios de enfeite, à venda nas lojinhas; gavetas e armários que guardam itens e armaduras. Junto com 124 e 129.
135. Pets: nível mínimo 500; vivem em lugares especiais só deles, não são caçados (o jogador convence o pet a ser aliado); poder especial e bênção na caçada, sozinho ou em equipe de caça, nunca entre jogadores; muito caro. Cada casa com lugar para o pet descansar.
136. Casas estão baratas demais: subir os preços.

## Pedidos de 30/12 às 18h (outra conversa)
137. NPC das lenhas abre as mãos e a lenha fica flutuando: prender nos braços ou soltar no chão.
138. Jogar sem internet em dois aparelhos: somar os dois progressos (XP, habilidades, ouro, itens). **FEITO (server/src/lendasSoma.js, lendasFotos.js).**
139. Efeitos: explosões de magia caprichadas (fogo, faísca, fumaça, pedaços) e golpes de espada com corte de verdade; tirar a luz simples que só gira quando o herói gira. Fazer junto com 114 e 115.
140. **LEMBRAR O EVANDRO — País das Águas**: água subterrânea/fundo do mar, nadar por dentro. Por volta do nível 400 o herói aprende o controle da mana (sem ele não entra no mar) e precisa de um bocal respiratório, vendido nas lojas. Lá embaixo age como se respirasse.
141. Usar nas magias o caminho novo de pintura/arte aprendido com as criaturas.
**Corpos novos: o Evandro escolheu o programa da Tencent (30/12, 17h55), bloqueando o jogo na UE, Reino Unido e Coreia do Sul. O servidor fica na Alemanha (fsn1): resolver isso ANTES de publicar.**
**18h15:** ele prefere os corpos desta conversa e quer que corrijamos as criaturas publicadas pela outra. Proposta feita: máquina pequena em São Paulo só para os arquivos das criaturas (a partir de US$ 7,50/mês); aguardando o sim. Amigo sugeriu Meshy; ele recusou.
**18h20:** o Evandro escolheu trabalhar com o Meshy (conector https://mcp.meshy.ai/mcp; plano Pro US$ 20/mês). Corpos da Tencent NÃO vão ao ar. Refazer Orc e Goblin pelo Meshy com a arte /tmp/w/copia e a nossa pintura. Próximo: explosões e golpes de espada (item 139).
**FEITO 18h45:** item 139 — explosões (src/estouro9.js: bola de fogo, gelo, meteoro, cataclismo), onda no chão e corte de espada novos. Falta: 114, 115 (outras magias).

## Pedidos de 30/12 às 18h55
142. Vampiros, vampiras e ghouls (mortos-vivos). Criaturas novas.
143. Fantasmas novos, que atravessam as paredes.
144. Aranhas saem de tocas no topo das paredes das criptas e descem.
145. Árvores com movimento e flores.
146. Esqueletos vermelhos (Demon Skeleton), bruxas bonitas, bruxas moradoras diferentes andando na cidade, moradores totalmente estilizados. (conversa do Orc/Goblin)
147. Moradores novos dos povos: anões, elfos, esquimós, bárbaros dos barcos. (conversa do Orc/Goblin)
148. Criaturas do mar: sereias, tritão, tubarões, baleias, kraken, serpente marinha, caranguejo gigante (País das Águas, alto-mar, portos).
149. Barcos, carruagens e outros meios de transporte refeitos no Meshy (lista na PASSAGEM.md).
150. (19h42) **Fundo do mar de verdade**: o herói NÃO fica só dentro da água; nada, sobe e desce, se movimenta no fundo. País das Águas. Tematizado e bonito: navios afundados, ossos de baleia, corais nas encostas, cardumes de peixes se movimentando, recifes, abismo. Criaturas do mar do Meshy lá dentro. Chega pelo controle da mana (nível ~400) e bocal respiratório.
151. **Cidade Perdida** submersa, no fundo do mar.
152. **Mapa-múndi**: página do mapa mostrando todas as terras e o mar.
153. **Pirâmides maravilhosas**. 154. **Mosteiro dos Monges** (sem deuses nem Buda).
155. (19h44) **Floresta dos Elfos** refeita: hoje está densa embaixo e o herói some entre as folhagens. Árvores ALTAS, chão limpo para andar e caçar, folhagem lá em cima, casas nas árvores e pontes de uma para outra.
Ordem combinada: heróis novos no jogo; mar + Cidade Perdida + mapa-múndi; Floresta dos Elfos; pirâmides e mosteiro.
156. (19h48) **Criptas profundas no fundo do mar com bolsão de ar**: o herói nada até a entrada, passa a barreira de água e lá dentro batalha FORA da água. Última cripta: Rainha Afogada do Abismo. Lulas gigantes no mar.
157. (19h48) Áreas de caçada DENTRO da água: tritões, sereias do mal, tubarões e outros, cada um no seu lugar.
158. (19h49) Pular na água e nadar (superfície e mergulho). 159. Barcos que NAVEGAM sobre as águas com os heróis dentro (um pilota, a equipe vai junto).
Pulo na água = BICO de verdade: corrida, impulso, corpo no ar de braços à frente, entra de cabeça, respingo e bolhas, some e volta à tona (item 158).
160. **Triângulo das Bermudas = o VERDADEIRO final do jogo, em segredo** (30/12, 19:51). O jogador acha que o jogo acaba ao vencer a parte infernal. Só depois de vencê-la aparece a novidade: o triângulo surge no mapa-múndi e o barco consegue ir até lá. Antes disso: nada no mapa, no Diário, em missão ou aviso que entregue o segredo. Lugar: neblina, redemoinho, navios e tesouros perdidos, bússola enlouquecida. No fundo: a Rainha Afogada do Abismo (a mais temida), chefe final. Depende do mar pronto (barco, mergulho, mapa-múndi).
    **(19:52) Liga com a trama da subida aos céus (linha 829):** vencida a parte infernal, é no Triângulo das Bermudas que SE ABRE O PORTAL que leva aos céus, para a última guerra entre o céu e o inferno. Ordem: parte infernal → surge o Triângulo → navegar até lá → descer e vencer a Rainha Afogada, que guarda o portal → o portal se abre → subida aos céus e final.
    **(19:52) Portal por 24 horas:** ninguém é teletransportado ao vencer. O portal fica ABERTO por 24 horas de relógio (contagem à vista de quem venceu) para o jogador se preparar, chamar os aliados e ir com eles fazer o final. Entra andando pelo portal, quando quiser, dentro desse prazo.
    **(19:53) Distância:** o Triângulo fica MUITO longe do último chefe infernal, no outro extremo do mapa-múndi. A viagem de barco faz parte do desafio e gasta parte das 24 horas (acertar o tempo para dar para ir, com folga para reunir os aliados).
161. (30/12, 19:54) **Estilizar a Grande Muralha das Geleiras** (no gelo, extremo sul): muralha altíssima de gelo e pedra, torres, passarela para andar em cima, portão gigante, tochas azuis, estátuas de guardiões, bandeiras rasgadas, neve caindo e estalactites.
162. (30/12, 19:54) **Gigantes** que moram nas geleiras, junto da Grande Muralha: guerreiro gigante do gelo, e o Rei dos Gigantes (chefe). Muito maiores que o herói, passo pesado que treme o chão, acampamento e salão de gigantes com móveis no tamanho deles.
163. (20:05) NPC atendendo em TODO barco e ponto de aluguel (barqueiro, tratador de lobos, piloto do navio voador). O trenó estava escondido atrás do pinheiro: agora tem abrigo, placa alta, trenó e lobos à vista.
164. (20:07) Trenó passa por dentro de pontes, criaturas e coisas: seguir a estrada, subir na ponte, desviar, criaturas saem da frente.
165. (20:07) **Reis das cidades**: um rei ou rainha por cidade, do povo dela, com trono e sala.
166. (20:10) Toca de coelho nasce dentro do rio congelado: não pode nascer em rio, ponte, lago nem mar.
167. (20:10) Pescadores no gelo: banquinho, buraco redondo no gelo, vara, peixes ao lado, de vez em quando puxam um peixe.
168. (20:10) Pescar na LAVA: bichos próprios (peixe-brasa, enguia de lava, piranha de magma, salamandra de fogo, raro: filhote de serpente de magma que sai e luta).
169. (20:11) Tocas de saída das criaturas: várias não têm estilo próprio. Cada tipo com a sua (aranha, lobo, goblin/orc, mortos, demônio, gelo, areia, troll/ogro, fera).
170. (20:12) Janela de informação da masmorra (e as outras) sem barra de rolagem: cabe na tela sozinha.
171. (20:43) Montaria: espera de 5 segundos entre subir e descer, para não ficar subindo e descendo e bugando.
172. (20:43) Botão ao lado do mapa para escolher a montaria.
173. (20:45) Criaturas de magma no plano infernal.
174. (20:46) Criaturas antigas combinadas para redesenhar: refazer no Meshy usando a ARTE DELE como imagem (jogos3d/arte_criaturas): orc, goblin, troll, minotauro, ciclope, medusa, harpia, esqueleto, zumbi, cavaleiro, lobo, aranha. Depois as outras do item 99.
175. (20:47) **Aura na água**: ao entrar na água o herói acende uma aura de energia em volta do corpo (chamas de luz subindo, raios, cor da profissão), que repele a água e abre uma bolha para ele ANDAR no fundo do mar. É o "controle da mana" (nível ~400). Desenho nosso, sem copiar personagem conhecido.
    (20:47–20:48) Criaturas do mar nadam livres, sem aura. O herói escolhe: ANDAR no fundo ou NADAR (sobe e desce). Ao atacar nadando, ele para, fica de pé na água e assume a posição de conjurar (magos) ou de golpe/arco; depois volta a nadar.
Meshy, criaturas da arte dele (image_to_3d, 20:47): orc 01a2c95a-9a72-7221-baf5-949092919e9d · goblin 01a2c95a-a215-7465-b331-dc18db92ee86 · troll 01a2c95a-a9ea-72c1-b6e7-adb90fb66b04 · minotauro 01a2c95a-b1db-736b-9713-922cec4c8683 · ciclope 01a2c95a-b8f9-7130-a8a9-b87d72a15e30 · zumbi 01a2c95a-c048-7134-922c-0dfe8dc78a32 · cavaleiro 01a2c95a-c7ba-773c-898a-b537253b713f · esqueleto 01a2c95a-cf37-7251-aeb1-c2b3b2a3b54d · lobo 01a2c95a-d683-7702-95a9-285ae1cd28b0 · harpia 01a2c95a-dea6-71f4-87dc-572e2ee9acfd · medusa 01a2c95a-e62c-77ae-a1d5-1ceac1fbac10 · aranha 01a2c95a-ece6-7287-8840-57138d5cb04c · golem de magma 01a2c959-f71b-709c-b4b1-d26a2ef345a3 · guerreiro de magma 01a2c95a-00fa-714d-959a-c9c3dca79464 · gigante (ossos) 01a2c92f-e8ce-726f-bdee-b8bc324dbc53 · rei dos gigantes (ossos) 01a2c92f-ecb1-739a-adff-6c1a69db4d2c · rei 01a2c93d-87fd-7477-b959-d6b3be336878 · rainha da neve 01a2c93d-9ffd-726f-bde1-b342a90a161b · sultão 01a2c93d-a9a8-76fb-9569-3398286081d3
    (20:48) NIVELAR a altura: nadar, atacar e caminhar com o corpo na mesma altura de base; ao trocar de um para outro não dá pulo nem afunda (passagem suave). Alvo, golpes e magias saem na altura certa.
Ossos (Meshy, 20:51): orc 01a2c95c-f736-7787-a4c6-1b16b7c16754 · goblin …faec-7791-a4ec-1671114542a7 · troll …feb6-7128-8c4d-c190d42c4e85 · minotauro 01a2c95d-029e-7034-b4ef-dd32b786cc7b · ciclope 01a2c95d-0620-7235-a90e-50f224cf7202 · zumbi 01a2c95d-0954-72e5-a574-17bf336e3ba9 · cavaleiro 01a2c95d-0c86-753e-bb67-2e27fd0e7c5e · esqueleto 01a2c95d-104c-7557-9da4-a42a52bf1510 · lobo 01a2c95d-13fd-77d0-b23b-3ee67a6088c2 · harpia 01a2c962-e5a3-7591-9e96-a16de3a02b95. No jogo: src/povo9.js (lista) + `python3 jogos3d/meshy9.py m<nome> r_m<nome>.glb 8500` (corpo leve, leve9.py). Falta: harpia (asas), medusa e aranha (sem pernas de gente), criaturas do mar, esqueleto vermelho, bruxas, bandido, moradores.

## Pedidos do Evandro de 30/12/2026, 21h30 a 21h58 (conversa do Mapa-múndi)
170. Tela de entrada da cidade e das ilhas centralizada, com a moldura da capa. **FEITO.**
171. Sem portais de luz nas entradas: cada povo com a sua porta que se abre (`src/portas9.js`): madeira, ferro, pedra que desce, cortina (bruxas, nômades, circo, elfos), pele (orcs e trolls), teia e raízes. Vale para masmorras, tocas do campo (`tocas9.js`) e cavernas. Morador sai pela porta das masmorras, ameaça e volta (`guarda9`). **FEITO.**
172. Aviso de nível no canto esquerdo, embaixo do dinheiro e da equipe, sem tapar a luta. Mapinha mais transparente. **FEITO.**
173. Menu > "Status na tela": desligado, só status, ou status e itens, em janelinha transparente. **FEITO.**
174. Nos heróis novos (Meshy), a armadura vestida NÃO aparece mais: `vesteM9` esconde tudo e só a arma muda. Voltar a diferença de elmo, peito, luva e bota por item e raridade. Ladrão com cara mais brava.
175. Realyz Lendas com o celular virado: a tela gira sozinha dentro do jogo (`gira` em `src/components/Jogos.js`, módulo expo-screen-orientation); fora do jogo o aplicativo continua em pé. Precisa do APK novo. **FEITO (30/12, 22h15), falta testar no celular.**
176. (= 133) Área de teleporte: **Círculo dos Viajantes** em cada cidade (`src/pouso9.js`), em lugar livre achado sozinho, com 4 vagas lado a lado; quem chega pega a vaga livre. Quem abre o jogo sem lugar guardado, cria herói ou usa o pergaminho chega ali (antes era fixo em cima de um banco da praça). O corpo some no instante em que passa pelo portal. Aparece no mapa como Teleporte. **FEITO.**

## Lista do Evandro (a partir de 30/12/2026, 22h38): tudo que ele falar entra aqui; fazer no tempo livre; PUBLICAR SÓ QUANDO ELE MANDAR
177. Chefe que não aparecia para um da equipe: com a conexão lenta o corpo dele não baixava e ficava um esqueleto comum no lugar; ou o aparelho dava o chefe como morto. Agora quem cuida das criaturas repete o recado, o aparelho conserta sozinho e o corpo certo entra no meio da luta (`repete9`, `corpos9`, `falta9`). **FEITO** (testado imitando a falha; falta com 2 celulares).
178. Morreu e voltou para o templo: sai do combate na hora e pode trocar de herói (`templo`). **FEITO.**
179. Conde Corvane (Mansão sem Janelas): corpo novo de conde vampiro (Meshy, `mconde`).
180. Magias em T do Mago, Necromante e Druida refeitas, cada elemento com a sua forma (`src/ondas9.js`); bola que rola e meteoro também. **FEITO.** Falta: estilizar as outras magias de ataque e as que saem do livro.
181. Druida (e Mago, Necromante) sempre com livro: quem estava sem põe o da mochila ou ganha um simples (`livroIni`). **FEITO.**
182. Celular deitado: mapa em cima à direita, embaixo do som e do pause, mais transparente; um toque aumenta, outro volta; "Mapa inteiro" abre o grande. **FEITO.**
183. Ladrão com roupa mais sombria, nada de mocinho (Meshy, `ladrao`). O antigo está no histórico do git.
184. Árvores flutuando nos morros: agora seguem o chão que aparece na tela. **FEITO** (falta conferir em mais ilhas).
185. **Ladrão com lenço de bandoleiro (estilo texano) com caveira desenhada**, no rosto dele e de todas as raças (`mascara9.py`, `mod/mascara_ladrao.*`). (30/12, 22h47, "pra agora"). **FEITO** (falta nas ladras, que ainda usam o corpo antigo).
186. **Divino (druida) no nível 27** e com o mesmo número de masmorras do Bira (`server/src/lendasAjustes.js`). (22h48, urgente). **FEITO** no servidor.
187. (22h49) Folhas caindo das árvores: devagar, girando no vento, cor conforme a árvore e a região; juntam um pouco no chão.
188. (22h49) Aves pousando nas árvores e voando: pousam no galho, mexem a cabeça, levantam voo quando alguém chega perto.
189. (22h49) Aves em migração: bandos em V, bem alto, seguindo um rumo fixo de uma terra para outra (no inverno do sul para o norte).
190. (22h50) Dragões voando no céu em alguns lugares bacanas (Ilha dos Dragões, cânions do deserto, montanhas dos anões, geleiras): longe, grandes, planando e às vezes soltando fogo.
191. (22h51) **Itens que mudam o visual nos corpos novos (completa a 174, prioridade):** ombreira, peitoral, luva, bota, cinto, elmo ou chapéu feitos sob medida para cada corpo do Meshy, presos nos ossos (acompanham o movimento, sem soltar nem atravessar). Modelo muda conforme a peça e acabamento conforme a raridade. NUNCA esconder o que marca o personagem (rosto, cabelo, barba, chifres, capuz, caveiras). Armas na proporção certa, sem tapar o herói. Estilizar tudo.
    (22h53) Colares e anéis entram junto: colar no pescoço, por cima da roupa, com a pedra do item; anel no dedo com brilho da cor do elemento e da raridade.
192. (22h58, com foto do Modo AUTO) **Nenhum menu pode ter barra de rolagem:** tudo se ajusta ao tamanho do computador e do celular. **FEITO.**
193. (22h59) Ainda há moradores atravessando fontes e paredes: todos precisam contornar. **FEITO.**
194. (23h05) **Cores escolhidas valem no corpo novo**: pele (negra, parda, clara), cabelo e capa, inclusive em quem já tinha escolhido (`cores9.py`, `mod/h_*_k.jpg`). Falta a cor dos olhos. **FEITO.**
195. (23h07 e 23h10) **Mochilas de guerra** feitas no Meshy, estilizadas com a cara de cada personagem, presas nas costas e com movimento (asas, fitas, correntes, boca do baú). Nada com jeito de mochila de escola. **FEITO.**
196. (23h13) O barulho do pulo não está legal: refazer. **FEITO.**
197. (23h13) A música do mundo e a das masmorras não estão legais: refazer.
198. (23h13) Puxar músicas para a equipe ouvir junta, pelo canal da equipe, com volume suave (e cada um pode baixar o seu).
199. (23h20) Mochila do druida: águia, não cervo. O Totem do Cervo fica guardado e à venda. **FEITO.**
200. (23h14) Mochilas antigas guardadas e à venda, cada uma na cidade da sua raça ou profissão (`ANTIGAS9`). **FEITO.**
201. (23h20) **Montaria de cervo** com o rosto e a galhada no estilo do Totem do Cervo, bem maiores (referência em `jogos3d/arte_criaturas/cervo-montaria-galhada-ref.jpg`).
202. (23h21) Livro do druida: também estilizado e visível, no nível das mochilas de guerra.
203. (23h21) Livros do mago, do druida e do necromante estilizados (Meshy), abrindo ao soltar magia. (23h22) Livro encantado ou com bônus **brilha na cor do bônus**. **FEITO.**
204. (23h24) Moradoras (não só a ruiva) torcendo o braço para trás ao gesticular na praça: cotovelo dobrava ao contrário na pose de apontar. **FEITO.**
205. (23h27) **PRÓXIMA GRANDE ETAPA: fundo do mar + Cidade Perdida, JUNTOS.** Cavernas marinhas. (23h28) A cidade fica **dentro de um domo** que a protege da água: lá dentro as pessoas circulam normalmente.
206. (23h28) **Entradas maravilhosas nas cidades, castelos enormes para os reis e casas lindas** (junta com 123, 124, 129 e 134). **Casas GRANDES, à venda para os jogadores, em TODAS as cidades.** Vem depois do mar.
207. (23h34) Fechadura do Ladrão: habilidade de sobra só FACILITA (ponto maior, menos pinos, mais gazuas); não abre sempre sozinha. Na porta do chefe tem sempre o desafio, com chance pequena de abrir de primeira. **FEITO.**
208. (23h34 a 23h36) Fechadura: cada pino é um jeito diferente e nada se repete (tato, ouvido, tempo, memória, mão leve), 5 tentativas. Enquanto abre, o Ladrão só escuta a fechadura (o som liga sozinho para ele); a equipe ouve ele e conversa entre si, mas ele não ouve ninguém até abrir (23h37) (`src/fechadura9.js`, `soVoz` em voz.js). **FEITO.**
209. (23h39) Aviso antes de abrir ("escutar muito bem e trabalhar concentrado"), nos baús e no chefe; som do pino com assinatura fácil de reconhecer; toda fechadura tem um pino de escutar. **FEITO.**
210. (23h39) **Portões grandes, ferozes e estilizados na entrada dos chefes** (Meshy: demônio 01a2c9f7-bda9-761e-818a-cd4e4651c5e6 · ossos 01a2c9f7-c780-7480-ab09-150ab3d6e1f3 · fera 01a2c9f7-d0d6-70af-a715-2488ed0f7bf9), abrindo em duas folhas. **FEITO.**
211. (31/12, 00h13) Mapa travado: não dava para aproximar, afastar e marcar. O ajuste dos menus sem rolagem encolhia o mapa no celular deitado; mapas agora ficam fora desse ajuste, com medida própria e o cartão de marcar ao lado. **FEITO.**
212. (31/12, 00h25) **Armas estilizadas, "algo muito top"**, com atenção às maças e espadas: 31 modelos do Meshy cobrindo as famílias das 137 armas, brilho na cor de cada uma (`src/armas9m.js`). **FEITO.**
213. (31/12, 00h32) **Paladino protege um só**: proteção e bônus ficam num companheiro por vez, escolhido antes no AUTO; sem escolha, no aliado mais perto; ao trocar de protegido, o anterior perde os bônus na hora. Nunca mais de um com bônus dele na equipe. **FEITO.**
214. (31/12, 00h32) Pulso do Paladino: "uns 4 somente de dano", alcance de **2 quadrados**. A **cura do Paladino e do Druida num aliado** também machuca os inimigos a **1 quadrado** em volta do aliado. **FEITO.**
215. (31/12, 00h34) Velocidade de ataque "muito bugada": **30% menor para todos os heróis**. **FEITO.**
216. (31/12, 00h35) O chefe **Gringok, o Cobrador** está muito feio: refazer no Meshy. **FEITO.**
217. (31/12, 00h35) AUTO do Paladino dava bônus no aliado sem criatura por perto (depois de matar o chefe): só com criatura perto. **FEITO.**
218. (31/12, 00h36) Teleporte: aparece por um instante a cena de uma paisagem antes de chegar ao destino, e os **heróis ficam flutuando** ao chegar. **FEITO.**
Grimbok (Meshy): prévia 01a2ca2c-25b3-7680-916c-2e04d27fde73 · pintado 01a2ca2d-7382-7706-a8c0-f023c5618fd3 · ossos 01a2ca2e-44df-70e5-9495-9bd1ade79267 → corpo mgrimbok (trollrei em povo9.js).
Armas (Meshy, pintadas; começo do número): esp-recruta 01a2ca26-1100 · esp-presa 01a2ca26-1cae · esp-dragao 01a2ca26-26f5 · esp-runa 01a2ca26-3081 · esp-santa 01a2ca26-3bb2 · esp-cimitarra 01a2ca26-4527 · maca-fera 01a2ca26-50bb · martelo-dragao 01a2ca26-6583 · maca-santa 01a2ca26-7313 · machado 01a2ca26-7e72 · machado-duplo 01a2ca26-8898 · lanca 01a2ca26-91d2 · alabarda 01a2ca26-9a4d · escudo 01a2ca26-a859 · arco-chifre 01a2ca26-b29e · arco-asa 01a2ca26-bea4 · arco-dragao 01a2ca26-d07a · cajado-cristal 01a2ca26-dbe8 · cajado-dragao 01a2ca26-e808 · cajado-caveira 01a2ca26-f417 · foice 01a2ca26-fcb1 · cajado-natureza 01a2ca27-063a · cajado-urso 01a2ca27-0e4f · varinha 01a2ca27-19b3 · varinha-osso 01a2ca27-2785 · adaga-presa 01a2ca27-325b · adaga-serpente 01a2ca27-3c44 · adaga-sombra 01a2ca27-4bca · adaga-demonio 01a2ca27-5569 · bastao 01a2ca27-5fa8 · besta 01a2ca27-688b.
219. (31/12, 01h13) **Mão no arco**: punho fechado no cabo, no lugar exato, arco balançando com o braço; tiro com corda puxada, flecha encaixada e as duas mãos no lugar, em todas as raças, aliados, Paladino e besta. **FEITO (`src/arco9.js`; medidas do cabo de cada arco em `CABO9`).**
220. (31/12, 01h18) **Prévia grande do mapa** ao tocar no mapinha: mais área, nomes dos lugares, + e −, arrastar, tocar traça o caminho. **FEITO (`pv9`, `tracaMini`, `nomes9` em `lendas.js`).**
221. (31/12, 01h19) Paladino: tirar a luz em linha reta dos golpes e das asas. **FEITO: asas de penas (`penas9` em `grandes.js`), golpe sem lâmina voando (o alcance continua) e sem coluna de luz.**
222. (31/12, 01h22) Aliado longe no mapa: distância em metros, bem pequena, ao lado do ponto. **FEITO (`metro9`).**
223. (31/12, 01h33) **Clima**: nuvens, sol, chuva, temperatura média conforme o terreno, mudando com as horas e os dias. **FEITO (`src/clima9.js`): sai do relógio, igual para todos; toque na temperatura ao lado do ouro mostra previsão, média do mundo e as outras terras.**
224. (31/12, 01h31) "Publica tudo que tu tem": leva 219 a 222 e 225 publicada.
225. (31/12, 01h39) AUTO: magia certa pelo número de criaturas perto. Faltavam magias na regra (as grandes do Paladino, Meteoro, Giro, Leque...) e a conta pegava criatura fora do alcance. **FEITO (`PESO9`, `serveMagia9`, `ordemLuta9` em `runas.js`): em volta conta até 6,5 m; na mirada, quantas ela pega juntas; com bando, área vem antes.**
226. (31/12, 01h41) Força aparece também na janelinha "Status na tela". **FEITO.**
227. (31/12, 01h42) Botão de trocar arma do Paladino (parecia guarda-chuva): símbolo cortado ao meio, perto de um lado e longe do outro. **FEITO (`troca9`).**
228. (31/12, 01h42) Estilizar os símbolos das magias de todos os heróis. **FEITO (`src/simbolos9.js`, 54 desenhos; no Mago a cor segue o elemento).**
229. (31/12, 01h47) Tirar a divisão de loot: cada um já pega o seu. **FEITO** (saíram a oferta na cidade, o botão em Gente e a tela).
230. (31/12, 01h47) Símbolos das magias mais diferentes entre si. **FEITO** (cor e fundo próprios).
231. (31/12, 01h49 a 01h52) **Paladino quebra a defesa**: cada golpe da arma, de perto ou de longe, põe uma marca (até 5); os golpes seguintes dele batem 12% mais por marca. O 5º golpe é sempre crítico, com 50% a mais, subindo com o treino da arma (até 150%). Na quinta marca, os aliados batem 15% mais nesse alvo. **FEITO (`quebra9`, `quinto9` em `lendas.js`).**
232. (31/12, 01h55) **Hrungir de Granito não acertava quem estava na frente** (braços longos demais): corpo novo com braço na medida e golpes de perto que pegam quem está colado. **FEITO.**
233. (31/12) **Rabada em todos os dragões** (chefes e comuns): o corpo gira inteiro e o rabo chicoteia; pular escapa. **FEITO** (`src/chefes9.js`, `src/dragao.js`).
234. (31/12, 01h57) **Gigantes: soco girando o braço, giro de corpo inteiro e puxão com corrente.** Vale para golem, trolls, ciclope, minotauro, gigantes, yeti e orc chefe. **FEITO.**
235. (31/12, 01h59) **Boss novo com mecânica e estilo próprios: Hati, o Caçador da Lua** (o próximo depois do Hrungir): eclipse (só escapa quem corre para perto dele), corrente da lua, caçada pelas costas, garras. Hrungir: terremoto de três pancadas (pular escapa). **FEITO.** Próximos da fila: Dovregubben, Mãe Skadegard, Gorzag.
236. (31/12) Todo chefe agora ataca quem luta de longe (até 14 metros); antes só andava atrás e morria na corrida. **FEITO.**
Meshy (chefes): Hrungir prévia 01a2ca78-192b-7474-9fa3-d2530efe28b2 · pintado 01a2ca7a-0256-72da-935e-f3876a8fe9c0 · ossos com dedos 01a2ca7e-8463-7287-8e39-a0dd3aabad73 → mhrungir. Hati prévia 01a2ca79-f8b4-7648-b295-3423c0df6fa5 · pintado 01a2ca7c-8642-702d-9179-0b06b797255f · ossos com dedos 01a2ca7e-87b3-7121-881b-1130d0667ff1 → mhati. Pedir sempre os ossos **com dedos** (punho fecha). A pintura do Hati foi clareada depois do conversor. Hati de quatro braços (não usar): 01a2ca78-0c23-7136-a0a3-8d59c3754ab3.
237. (31/12, 02h30) **Casa por dentro** (itens 124, 129, 134, 136 e 206): entrar pela porta, andar, dormir, sentar, abrir o baú; 32 móveis para comprar e colocar onde quiser (girar, mudar de lugar, guardar); três tamanhos de casa. **FEITO** (`src/lar9.js`, funções `entraLar`, `larAnda`, `botLar` em lendas.js; fotinhos em `mod/moveis.webp`).
238. Janelas das casas mostram o quarto lá dentro de perto e a luz acesa de longe; sacada, tapete no corrimão e varal com roupa. **FEITO** na cidade inicial e nas ilhas; nas terras longas (gelo e deserto) as casas são outro desenho e ainda não têm.
239. Preços das casas: 15 mil, 32 mil e 60 mil na primeira ilha; 60 mil, 130 mil e 260 mil nas outras. Quem viaja sem volta recebe o que pagou e os móveis ficam guardados. **FEITO.**
240. (item 130) **Troféu**: 20% de chance da cabeça do chefe cair, para um só (sorteio entre quem mais feriu, mais segurou e mais curou). Cabeça igual à do chefe nos corpos novos; dragão e caveira com chifres nos antigos. **FEITO**; falta vender no market e testar com dois aparelhos.
Falta nas casas: receber visitas de amigos, guild house, mais casas e quadras (123), casas das terras longas, bichinho andando na casa (135).

241. (31/12, 02h44) **Asas do Paladino não acompanhavam o pulo nem a rolagem**: agora ficam presas no osso das costas (herói e aliados) e se fecham quando ele rola. **FEITO** (`grandes.js`, `asas9`).
242. (31/12, 02h44) **Mochila antiga "perdida"**: ela fica na conta; a tela agora abre com "Suas mochilas" no alto e avisa na compra. **FEITO.**
243. (31/12, 03h) **Mais três chefes com corpo, estilo e mecânica próprios** (`chefes9.js`): **Dovregubben** (a festa puxa para a mesa e estoura: correr para LONGE; corrente), **Mãe Skadegard** (o frio congela quem fica parado: não parar de andar; chama os netos trolls), **Gorzag Quebra-Ferro** (investida que atravessa a arena e fica tonto se bate na parede; grilhões). **FEITO.** Próximos da fila: Ferreiro Ciclope, Asterion, Presa de Orco.
Meshy: Dovregubben prévia 01a2caa0-fe4c-7079-be3c-9d10d367b811 · pintado 01a2caa3-3586-7685-a9e1-7022ed73ab40 · ossos 01a2caa5-c206-7038-b223-40785448f332 → mdovre. Skadegard 01a2caa1-09e4-73e7-a4be-514955283daf · 01a2caa3-3ea9-726e-a8ce-645fd353eb30 · 01a2caa5-c5b4-714f-983c-6fa3c044e9fe → mskade. Gorzag 01a2caa1-1963-76a4-b73a-a26c6fb40f54 · 01a2caa3-485a-7068-8c08-1774d45dd286 · 01a2caa5-c912-765e-b021-bb736eabd583 → mgorzag. Converter com `python3 meshy9.py m<nome> arquivo.glb 12500 -pernas`.
244. (31/12, 03h03) Chefes: ataque mais rápido em TODOS e dano em quem fica nos pés deles batendo. FEITO: `pesChefe` (chefes9.js), golpes com alcance em volta do corpo, pausas menores.
245. (31/12, 02h58) Moradores presos em paredes e em fila. FEITO: `anda9.js` (caminho pensado) e desvio entre eles em `cenas9.js`.
246. (31/12, 02h59) Moradores entram em lojas e casas por portas, somem e voltam depois; portas para cada tipo de morador. A FAZER.
247. (31/12, 03h00) Um ano do jogo = 1 mês de verdade; dia de 24 horas, dia e noite nesse ciclo; rotina dos moradores por horário. A FAZER.
248. (31/12, 03h00) Guerreiros e heróis de todas as raças circulando, conversando e contando vitórias, saindo pelo portão e sumindo na estrada ou na primeira taverna. FEITO (`herois9.js`): quatro duplas, 12 conversas, entram e saem pelos portões ou pela taverna (placa de caneca).
249. (31/12, 03h01) Carroças passando. FEITO: passam bem mais vezes (a cada 80 s pode vir uma).
250. (31/12, 03h02 e 03h13) Música eletrônica melódica para jogar curtindo (clima de Monolink e Jan Blomqvist, composição própria) e sons das criaturas mais baixos e bem diferentes, sem parecer tiroteio de pingue-pongue. FEITO: `musica-viagem.py` → `public/musica-viagem.mp3`, escolha em Pausa → Música; `som.soco(mod)`, `som.voz(mod)` e volume próprio dos efeitos em `som.js`.
251. (31/12, 03h04) Elmo do guerreiro que mostra o rosto, com escolha entre rosto à mostra e elmo fechado (Mochila). FEITO para guerreiro e paladino homens; faltam as mulheres. (`elmo9` em `meshy9.js`)
252. (31/12, 03h15) Chefes na sequência, com corpo, estilo e golpes próprios: **Rei sem Coroa** FEITO (montante, "Besteiros, fogo!" com passagem entre as flechas, corrente "Pague a sua dívida!"). **Bruxa do Inverno**, **Colosso de Brasa** e **Mãe das Teias** FEITOS. Depois: Rainha do Musgo, Cavaleiro do Trovão, Oráculo Afogado, Guardião das Cinzas, Auraz, Capitão Ossário...
253. (31/12, 03h19) Cozinhar: menu fecha, quadrinho pequeno embaixo à esquerda com a carne assando e cena do herói na fogueira virando o espeto, com a câmera de lado. FEITO.
254. (31/12, 03h20) Botões do acampamento pequenos no canto, sem tampar a cena; menus com transparência. FEITO.
255. (31/12, 03h20) Esc fecha primeiro o menu aberto; só sem menu ele sai da tela cheia. Já era assim onde o navegador deixa; onde não deixa, a tela cheia volta sozinha no próximo clique. FEITO.

256. (31/12, 03h33) A música eletrônica em todo o jogo e mais músicas no mesmo clima. FEITO: 5 faixas em sequência (`musica-viagem.py`), lista em `public/musica-lista.json` (música nova entra sozinha, sem atualizar o jogo).
257. (31/12, 03h34) Colocar as músicas do jogo também na galeria de Músicas do Realyz. FICA PARA DEPOIS (pedido dele).
258. (31/12, 03h33) A barraca do acampamento tem que proteger da chuva. FEITO: lona que abre sozinha (`toldo` em `acampa9.js`) e a chuva para nela (`tetos` em `clima9.js`).
259. (31/12, 03h36) O herói andava com uma perna colada na outra. FEITO: pernas afastadas no andar e na corrida (`ABRE9` em `heroi.js`).
260. (31/12, 03h40) Atualizações entrarem sem clicar, sem atrapalhar quem joga (03h42). FEITO: só parado no campo ou na cidade, sozinho e fora de luta (`soAtl9`); não baixa durante o jogo.
261. (31/12, 03h43) Atualizar sem deslogar nem reconectar. FEITO: a versão nova vem devagar por trás, só quando o herói está parado; a troca mostra a última imagem do jogo e volta direto com o mesmo herói no mesmo lugar (`baixaNova9`, `marcaVolta9`, `voltaDireto9`).
262. (31/12, 03h46) Criaturas comuns com ataque mais rápido (cada golpe tira 10% menos; as do nível 0 a 3 aceleram pouco). FEITO.
263. (31/12, 03h47) Ataques de longe e de perto com mira certeira, que se esquiva rolando, mudando de direção ou pulando. FEITO (`mirado9`; no alto do pulo o tiro passa por baixo).
264. (31/12, 03h48) Mapinha girando junto com a tela. FEITO (troca o "norte sempre em cima" de 30/12; aumentado, o norte volta para cima).
265. (31/12, 03h51) Tumbas e tocas metade no morro e metade no ar. FEITO: procuram chão plano, abrem para o lado de baixo e ficam assentadas (`assenta9`).
266. (31/12, 03h52) Guerreiro Ncon recomeça do nível 0, sem masmorras (`lendasAjustes.js`; a cópia de antes fica guardada em `jogos_ajustes`). FEITO.
267. (31/12, 03h58) Músicas em ordem sorteada, sem começar sempre pela mesma. FEITO.
268. (31/12, 04h01) O recomeço do Ncon não podia tirar a espada e os equipamentos. FEITO: `devolve` em `lendasAjustes.js` (volta tudo o que é coisa dele; ficam zerados só nível, pontos e masmorras).
269. (31/12, 03h30) Chefes novos em sequência, desde o começo: Capitão Ossário (1ª masmorra) FEITO: corpo novo (`mossario`), chama a tropa, "Formação, avançar!" (fileiras de ossos com passagem) e "Carga!". Rainha do Musgo (6ª), Cavaleiro do Trovão (7ª), Oráculo Afogado (8ª) e Guardião das Cinzas (9ª) FEITOS. Próximos: Auraz (10ª) e os chefes das ilhas.
270. (31/12, 04h11) Ao pôr os gráficos melhores a tela ficou preta; voltando para "ajusta" continuou preta; só enxergou no "leve". Quer jogar com os gráficos bons. FEITO: pontos com conta impossível no herói se espalhavam pelo brilho; agora não se espalham, e o jogo confere a própria tela (`confere9` em `liso.js`) e desliga só o efeito que a placa não aguenta. Falta ele confirmar no aparelho dele.
271. (31/12, 04h14) Mandar as músicas no chat para ele escutar uma por uma. FEITO.
272. (31/12, 04h14) A música não pode parar ao trocar de janela (alt+tab), só se for para ouvir outra coisa. FEITO no computador; o navegador não avisa quando outro programa toca som, então pausa pela tecla de pausa do teclado. No celular continua parando.
273. (31/12, 04h24) A porta da sala do chefe só abre quando o grupo inteiro estiver na frente dela, para todos verem. FEITO (`portaJunta` em `lendas.js`): conta quem está dentro da masmorra, vivo e com conexão; mostra quem falta; fecha quando a luta começa.
274. (31/12, 04h34) Falta uma voz nas músicas, como no Senhor dos Anéis (coro e voz solo sem palavras, melodia nossa). Pediu o clima da música do Último dos Moicanos: não dá para copiar, tem dono; feita a nossa "Canto da Montanha". FEITO nas 6 faixas com vozes gravadas livres (FluidR3, MIT).
275. (31/12, 04h40) O Esc não fecha o menu da Estante velha (nem outros avisos grandes com botão Fechar). FEITO (`saiAviso9`).
276. (31/12, 04h57) Arrumar as entradas e os caminhos de estradas nas cidades e no mundo (o lugar de verdade, não o minimapa): cidades lindas, entradas maravilhosas, casas bonitas, castelos.
277. (31/12, 04h58) Mostrar exemplos de castelos da internet e escolher um para cada cidade. APROVADO (05h01, "pode ser assim do jeito que você achar melhor"): Amanhecer = Neuschwanstein; Trolls = Eilean Donan; Orcs = Predjama; Elfos negros = Eltz; Bruxas = Bran; Dragões = Hohenzollern; Povo da Neve = Mont Saint-Michel; Deserto = Ait Benhaddou; Monges = Himeji. Só inspiração: desenhos nossos.
280. (31/12, 05h01) Casas bonitas por cidade (sugestão mostrada): Amanhecer = madeira cruzada com floreiras e mansões de pedra; Trolls = tronco com grama no telhado; Elfos negros = casas na árvore; Bruxas = casinhas tortas; Deserto = pátio marroquino; Monges = japonesas; Orcs e dragões = pedra bruta. Fazer a 1ª cidade inteira, mostrar, depois as outras.
278. (31/12, 04h58) No mapa a cidade parece fechada: mostrar as entradas e as saídas. FEITO: abertura com duas torres, nome do portão, estrada passando por dentro e trilhas pontilhadas até as masmorras.
279. (31/12, 05h00) O dano dos golpes dos chefes está limitado: tirar o limite; o dano vem das habilidades e atributos comparados ao nível da masmorra. FEITO: tirada a trava dos 75% e a de 1,5 segundo em `levou`.
281. (31/12, 05h02) Ajustar o dano das criaturas e dos chefes (sem limite, pela força e pelo nível da masmorra). FEITO: comuns da 1ª ilha crescem com o nível (até 2,2 vezes) e cada nível acima do herói soma 1,5% (`difN9`).
282. (31/12, 05h03) Vitrine nas casas: o dono expõe itens e quem passa na rua vê (item, nome do dono e, se quiser, preço de venda). Fazer junto com as casas novas; precisa guardar no servidor.
283. (31/12, 05h06) **LEMBRAR SEMPRE**: casas estilizadas para cada país/cidade, cada um com o seu estilo (não repetir a mesma casa com outra cor).
284. (31/12, 05h06) Ampliar as cidades (mais quadras, mais espaço para as casas e o castelo novos).
285. (31/12, 05h07) Ruas livres: nada atrapalhando no caminho e nenhuma loja bloqueada (conferir com teste automático, loja por loja, casa por casa).
286. (31/12, 05h06) Muitas casas à venda para os jogadores.
287. (31/12, 05h08) Lojas bem destacadas na cidade, cada uma no seu estilo (ferreiro, armaduras, poções, joias, runas, comida, depósito, encantos): a placa gigante mostra o que vende. Modelos no Meshy (pedidos lendas-loja-*).
288. (31/12, 05h08) Cada cidade com o seu portão e as suas casas (05h09), no tema da cidade local (o do sol dourado é só do Amanhecer). Avisar quando publicar.
289. [FEITO 31/12, pacote das 10h] (31/12, 05h10) Ao montar o acampamento, poder montar o boneco de treino: o herói treina no boneco fazendo certos movimentos com o efeito das próprias magias da profissão dele (guerreiro golpes, mago elementos...), e sobe a habilidade de treino. Fazer logo depois da cidade nova. Treinar não gasta mana nem estamina: só recupera (05h11). O herói entra em estado de treinamento e vai subindo a habilidade; o mago sobe o nível mágico como os outros sobem a arma, sem precisar de potes de mana (05h11). O boneco bate de volta de perto, sem tirar vida, para treinar escudo (05h12).
290. [FEITO 31/12, pacote das 10h] (31/12, 05h12) Bonecos de treino ANIMADOS (gingam, batem de volta), montados ao lado da barraca (ele pensou em instância, mas "ou ali mesmo ao lado da sua barraca": ficar ao lado da barraca). A magia do Druida que cria o acampamento já nasce com os bonecos dos aliados, de madeira viva.
291. [FEITO 31/12, pacote das 10h] (31/12, 05h14) O aliado clica no boneco de treino e troca pelo dele, com o próprio estilo. Fazer trainers estilizados para eles também (palha, madeira viva, cavaleiro de ferro, pedra com runas).
292. [FEITO 31/12] Cidade do Amanhecer ampliada: castelo, 4 portões com o tema da cidade, muralha nova, 8 lojas cada uma no seu estilo em volta da praça e 69 casas à venda (3 tamanhos). As 9 casas antigas mudaram de lugar, com o mesmo número e dono.
293. [FEITO 31/12, pacote das 10h] (31/12, 05h42) Loja de encantos fora do caminho: Jardim dos Encantos, lugar só para encantar. Casa 18 de frente para a praça.
294. [FEITO 31/12, pacote das 10h] (31/12, 05h44) Tematizar todas as lojas dos moradores: faltavam mesa de trabalho, mercado e montarias.
295. [FEITO 31/12, pacote das 10h] (31/12, 05h44) Opção de trocar de música: botão com a nota musical, lista para escolher e tecla vírgula.
296. [FEITO 31/12, pacote das 10h] (31/12, 05h45) Não conseguia entrar nas casas (visita liberada) e a parede do castelo estava fora do lugar (pisada9.py).
297. [FEITO 31/12, pacote das 10h] (31/12, 05h46 a 05h48) VITRINE da casa: do lado de fora, encostada na frente, sem atrapalhar o caminho; móveis bonitos para pendurar itens (balcão de vidro, painel de veludo para armas, manequim). Quem passa vê o item, o dono e o preço e compra ali.
298. [FEITO 31/12, pacote das 10h] (31/12, 05h48) ESPIAR PELA JANELA: chegando perto da janela, ver a sala do primeiro andar com os móveis do dono.
299. [FEITO 31/12, pacote das 10h] (31/12, 05h49) Dentro da casa e à vista pela janela: a parede de cabeças (troféus) e um MURAL DE ESTRELAS das missões e masmorras vencidas.
300. (31/12, 05h50) Publicar nos horários combinados: pacotes às 10h e ao meio-dia (agendados).
301. [PRONTO, sai ao meio-dia de 31/12] (31/12, 10h40) O calendário do jogo (item 247) começa AMANHÃ, 01/01/2027 à meia-noite de Brasília = 1º dia do Ano 1. Hoje, 31/12, é virada de ano no jogo.
302. [PRONTO, sai ao meio-dia de 31/12] (31/12, 10h42) Bonecos de treino DA CIDADE muito feios: trocar pelos novos (bonecos9.js).
303. [PRONTO, sai ao meio-dia de 31/12] (31/12, 10h43) MAPA: tirar as bolinhas amarelas das casas; só os pontos comerciais e os NPCs com função, cada um com o seu símbolo e nome para saber quem é quem.
304. [PRONTO, sai ao meio-dia de 31/12] (31/12, 10h44, foto) O mapinha aberto em tamanho grande tem que fechar com o Esc.
305. (31/12, 10h48) Na primeira cidade não se via vitrine nem janela: a vitrine só aparecia com dono vendendo e o botão da janela só colado na parede. FEITO: mostruário nas casas sem dono (`demo9`, sem venda), olho dourado na janela (`olho9`) e botão de mais longe.
306. (31/12, 10h52) CASA DE VERDADE NA RUA: andar dentro da casa sem trocar de tela (não uma sala separada), subir ao segundo andar, sacada esticada para a frente, com mais espaço e lugar para sentar olhando a rua. Ele vai ouvir os amigos antes. A FAZER.
307. (31/12, 10h54) Espiar por todas as janelas da casa. FEITO: por qualquer lado, tecla J, dois olhos na frente das casas médias e grandes.
308. (31/12, 10h55) Onde pôr as 100 e poucas cabeças de chefe (hoje 116). PROPOSTA enviada: Salão dos Troféus com ala por povo, lugar em sombra para quem falta, chefe final maior no meio, ala completa em ouro, favoritas na sala. **APROVADO (10h56): pode fazer.** **FEITO 31/12 (`salao9.js`): botão Salão dos Troféus dentro da casa, 10 alas, 116 lugares.** Falta: título e troféu único para as 116; rosto próprio nas cabeças de dragão e de chefes sem desenho novo. Fica no SUBTERRÂNEO da casa, descendo uma escada; ou no topo. Decidido por mim: subterrâneo, e o topo fica para a sacada (306).
309. [FEITO 31/12, 12h] (31/12, 11h05 a 11h30) CASTELO ABERTO do Amanhecer (`castelo9.js`): escada da frente, porta, salão do trono com o rei, aposentos com sacada, banquete e arsenal, terraço. Quatro andares, tudo na própria rua. `TEMAS9` = cores por cidade: os próximos castelos entram ali, cada um com as suas salas.
310. [FEITO 31/12, 12h] (31/12, 11h28 a 11h47) CASAS GRANDES DE ENTRAR (`morada9.js`, substitui o item 306): cidade maior (`MURO` 104), 69 casas, andares de 3,3 m, 2 a 4 andares (a mais custa 30% a mais por andar), móveis do dono no térreo, galeria dos itens no segundo andar, sacada com jardim, janelas por onde se vê a rua, persianas (noite e chuva fecham, neve deixa aberta), pátio cercado em 4 estilos, puxadinho com a loja do dono, subterrâneo só do dono com parede de guerra, troféus grandes da história e prateleiras. Terreno alheio: ninguém larga nem pega item. Lojas dos NPCs iguais. Falta: outros jogadores verem os itens de verdade do dono (hoje só os móveis), casas assim nas outras ilhas, convidar amigos para entrar.
311. (31/12, 11h12 e 11h17) Dano dos chefes da primeira ilha maior e golpes que variam (errar, raspão, forte, brutal; `sorte9.js`). LIGADO 31/12, 12h09, com o sim dele (`DANO_NOVO` em `lendas.js`).
312. [FEITO 31/12, 12h] (31/12, 11h18, foto) Mapa: a linha da muralha aberta nos quatro portões (`muro9`).
313. (31/12, 11h29) Cidade dos Trolls inteira, com castelo aberto e casas de entrar. A FAZER, depois Orcs, Elfos Negros, Bruxas, Dragões, Povo da Neve, Deserto e Monges.
314. (31/12, 11h01) Golpe comum: faísca pequena só onde a arma encosta, sem luz atravessando a criatura. A FAZER.

315. (31/12, 12h09) Dano novo dos chefes ligado. Criaturas com velocidade de corrida, pausa entre golpes, peso e arranco por tipo (`corrida9.js`). Gigantes alcançam.
316. (31/12, 12h12) Velocidade sobe um degrau (+4%) a cada 100 níveis, até o 901, para herói e criatura. Magia de correr (tecla 7): guerreiro/paladino +30%, ágeis +33%, arqueiro +36%, magos +42%.
317. (31/12, 12h20) Puxadinho aberto, itens maiores e inclinados.
318. (31/12, 12h21) Casa abre a frente para quem passa perto e mostra todos os andares; de longe só a casa enfeitada. Ao vivo: andar dos outros jogadores, móveis e itens à mostra (servidor: coluna `itens`, aviso `mudou`).
319. (31/12, 12h25) Subterrâneo aberto para visita nas casas à venda.
320. (31/12, 12h45) FEITO: casas 20% maiores e mais altas (`KC9`), muralha de 104 para 118 m; 69 portas conferidas.
321. (31/12, 12h37) DEPOIS DAS CASAS: estilizar todas as armaduras, armas, botas, elmos, amuletos e anéis e encaixar cada peça no corpo dos heróis (todas as profissões e raças).
     Junto com a 321 (12h37): efeitos novos nas peças e golpes: crítico, fogo, gelo, morte ('DET', confirmar com ele).
     E também: hemorragia (sangramento) e veneno (poison) nas armas.
322. (31/12, 12h38) Magias que drenam vida: efeito na criatura como se a vida estivesse sendo sugada (fio de vida saindo dela e indo até o herói).
     Cada magia tem o SEU efeito, diferente das outras (12h38).
323. (31/12, 12h47) FEITO: casa que não é sua fica trancada; à venda abre só pela visita no botão; paredes inteiras (só entra pela porta); na porta aparece a fachada, um pouco afastado vê por dentro.
     321/322 FEITO EM PARTE: `toque9.js` com faísca, crítico, fogo, gelo, veneno, sangue, morte e vida sugada (Sugar Vida, Corrente de Almas, itens que roubam vida). FALTA: peças encaixadas no corpo (armaduras, botas, elmos, amuletos, anéis) e um efeito próprio para cada magia.
324. (31/12, 13h20) Interior das casas no FORMATO REAL do prédio: em L, com reentrâncias, torre e espessura das paredes iguais ao desenho de fora (hoje é sempre um retângulo). Todas as casas.
     Junto (13h22): janelas também nos fundos e nas laterais das casas, combinando com o que se vê por dentro.
325. (31/12, 13h15 a 13h26) FEITO: casa abre para onde o herói olha, uma por vez, só por lado com janela; afastando sobe para os andares de cima; sem olhinho e sem placa flutuante; "Espiar" só na janela; casa vendida é de um dono só, "Bater à porta"; porta da mansão; fontes com água correndo; ícone da comida; esquiva fora da barra do computador; profissões medidas de novo.
326. (31/12, 13h28) Menu de criação do personagem numa tela só, sem rolar, tudo à vista.

327. (31/12, 13h36) AUTORIZAÇÃO DO EVANDRO PARA HOJE, O DIA INTEIRO: publicar tudo que for ficando pronto, sem pedir ordem, seguindo a lista toda (mapas, cidades, mar, criaturas, peças). REGRA: quem está em masmorra NÃO pode ser atualizado no meio; só depois que sair dela.

328. (31/12, 13h50) Cor dos olhos: FEITO. A cor escolhida no menu agora pinta a íris nos 13 rostos novos (todas as raças e profissões), inclusive os olhos que nasciam vermelhos.

329. (31/12, 14h20) Item 321, peças no corpo dos heróis: FEITO para armadura, calça, botas, elmo, diadema e colar. Cada peça muda o metal, o pano e o detalhe na própria pintura do corpo, sem nada colado por fora; o lendário tem brilho que percorre a borda; elmos e aro da testa moldados na cabeça de cada raça. Tirados: leques dos ombros, asas das canelas, espetos do pulso. Falta: anel aparecer na mão.

330. (31/12, 15h) Item 322, cada magia com o seu efeito: FEITO. As 53 magias têm símbolo próprio no chão e reação própria no corpo atingido; quem joga junto também vê. Vida sugada também em Maré de Almas, Legião e Eclipse de Sangue. Ondas não são mais cortadas pela ladeira; colunas de luz macias.

331. (31/12, 14h50) Item 313, Cidade dos Trolls: FEITA (src/cidades9.js). Quase o dobro do tamanho, castelo de granito aberto com 4 andares, portões com rosto de troll, 25 casas de entrar (tronco com grama no telhado, 3 mansões), praça com fogueira, pedras de runas e totens. Quem já tinha casa lá continua dono. Meshy: 150 créditos (saldo 1230 -> 1080): tcastelo, tportao, tcasap, tcasam, tcasag. Próxima: Orcs.

339. (31/12, 15h) Cidades dos Orcs, Elfos Negros e Bruxas: FEITAS (src/cidades9.js, encaixe em src/encaixe9.json, ferramentas em jogos3d/ferramentas). Orcs: fortaleza na rocha com presas, roda de luta. Elfos Negros: castelo violeta com árvores vivas, casa na árvore, poço da lua. Bruxas: castelo torto, casas de chapéu de bruxa, caldeirão gigante. Testado: 3 castelos andáveis até o terraço, casas abrem e trancam, todos os portões e lojas alcançáveis. Meshy: 450 créditos (saldo cerca de 630). Faltam: Dragões, Necromantes, Demônios, Povo da Neve, Deserto, Monges.
332. (31/12, 14h29) FEITO: tela escura e travada ao abrir ou recarregar o jogo já dentro da masmorra (defeito da conta da câmera das casas, publicado às 13h29). Quem estava preso com o Fala a Senha acorda na cidade, uma vez só (`resgata9`).
332. (31/12, 14h29) FEITO: tela escura e travada ao abrir ou recarregar o jogo já dentro da masmorra (defeito da conta da câmera das casas, publicado às 13h29). O resgate do Fala a Senha para a cidade (uma vez só) já foi usado e saiu do código às 15h08.
333. (31/12, 14h31) FEITO: na primeira ilha toda criatura dá experiência, sem acabar, até o nível que a masmorra ensina (`xpIni9` em `classes.js`: 3,5x nas masmorras 1 a 5 e 2x nas outras). Na 1ª sobe uns 4 níveis antes do chefe e na 2ª uns 3.
334. (31/12, 14h33) FEITO: "Meus heróis" aparece sempre no menu, com o nome do herói; na masmorra só avisa que não dá para trocar.
335. (31/12, 14h34) FEITO: um menu só (`menuUm` em `lendas.js`): abas Herói, Equipe, Mundo e Ajustes, com Continuar e Sair da masmorra (ou Ir para a cidade) sempre em cima. O botão de pausa saiu da tela.
336. (31/12, 14h35) FEITO: F5 desligado durante o jogo; só volta a valer se a tela parar por mais de 4 segundos.
337. (31/12, 14h38) FEITO: esconderijos nas masmorras (`src/refugio9.js`), três por andar, no fundo dos becos: criatura não nasce, não entra e não fere; o combate termina em 5 segundos; quem ataca de dentro perde a proteção por 5 segundos. Aparecem no mapa.
338. (31/12, 14h53) FEITO: voz dos amigos por cima da música. Em conversa a música cai para menos da metade e quase some enquanto alguém fala, mesmo baixinho; voz mais forte; desligar o som do jogo não enfraquece mais a voz.

340. (31/12, 15h15) Cidade dos Dragões (ilha 5): FEITA. Castelo com dragão verde na torre, portões com dragão vermelho deitado em cima, casas com telhado de escama e asas, praça com o ninho dos três ovos. Meshy: 200 créditos (50 numa versão econômica que não serviu). Faltam: Necromantes, Demônios, Povo da Neve, Deserto, Monges.

341. (31/12, 15h30) Item 324, janelas nos fundos e nas laterais: FEITO em todas as casas das 6 cidades (src/janelas9.js), no mesmo lugar por dentro e por fora; quem passa por trás também vê a casa por dentro. Do lado de fora da muralha não se vê. Continua faltando: salas em L no formato do prédio.
339. (31/12, 14h54) FEITO: mapas conhecidos salvos no herói (`src/mapas9.js`, `S.map9`), andar por andar, com o que a equipe abriu. Para isso cada masmorra passa a ter sempre o mesmo desenho, a partir das 15h25 de 31/12 (`INICIO9`).
340. (31/12, 14h56) FALTA: otimizar conexão e velocidade para não travar.
341. (31/12, 14h57) FEITO: portal de saída nasce ao lado do baú, nunca em cima, e o aviso "Teleporte: sair da masmorra" some enquanto o herói usa o portal.
342. (31/12, 15h01) FEITO: música repetia porque, quando a internet falhava, o jogo caía sempre na primeira da lista. Agora sorteia outra e lembra das que já tocaram, mesmo fechando o jogo.
343. (31/12, 15h03) FEITO: Onda de Raízes (magia 2 do Druida): vai para onde há mais criaturas, mesmo batendo junto; sai em menos da metade do tempo; joga as criaturas para cima e deixa tontas; no AUTO espera elas entrarem no meio do alcance.
344. (31/12, 15h06) FEITO: tocar em "Equipar" usa o item na hora, mesmo atacando.
345. (31/12, 15h07) FEITO: estantes das masmorras sempre encostadas na parede e sem excesso; pergaminho de saída custa 1.000 de ouro, só é usado quando a pessoa toca no botão e some ao sair da masmorra.
346. (31/12, 15h14) FEITO: ao sair da masmorra não aparece mais a cidade por um instante; o herói entra direto na porta dela.
350. (31/12, 15h45) Item 269, chefes: Auraz (10ª masmorra) virou dragão de ouro com três golpes só dele (anéis da Chama, sopro que gira, faixas de fogo). TODOS os outros 88 chefes das ilhas que ainda usavam golpes repetidos ganharam três golpes próprios cada um, com fala, elemento, desenho e jeito de escapar (src/padroes9.js); 24 deles chamam ajudantes. Sete dragões ganharam cor de corpo própria (Nivara, Karnoth, Pirrana, Zefiria, Glacior, Aurion, Borealis). O chão racha antes de estourar. FALTA: corpo novo (modelo) para os chefes que ainda usam o corpo de criatura comum.
347. (31/12, 15h16) FEITO: tela de atualização e de carregamento com a logo do Realyz no meio, vestida com o clima de cada ilha (`logos_ilhas.py`): ouro, gelo, brasa, sombra, mata, pântano, ossos, inferno e deserto.
348. (31/12, 15h19) FEITO: o herói só aparece quando tudo já foi baixado (`src/baixa9.js`), com a barra andando; a versão nova não é mais baixada escondida durante o jogo.
349. (31/12, 15h20) FEITO: no boneco de treino, quem luta de longe se afasta para usar as magias, e só aparecem as magias dele e da equipe.
350. (31/12, 15h30) FEITO EM PARTE (item 340): o alisamento das bordas, que gastava dois terços do desenho da cidade, sai primeiro quando o aparelho sofre, e o ajuste automático reage em 1 segundo quando está muito lento. FALTA: medir de novo no notebook do Evandro.
351. (31/12, 15h27) FEITO: conjuntos de equipamento sem limite (`cjs9` em `lendas.js`): uma abinha com setinha na Mochila e em Menu > Herói > Conjuntos; escolher troca tudo na hora; desenho com cada peça no lugar; nome e símbolo do elemento; sem barra de rolagem; peças de um conjunto não entram no "Vender tudo".
352. (31/12, 15h36) FEITO: Bloquear venda / Liberar venda em cada item da mochila; peça de um conjunto fica protegida sozinha e não aparece para vender. O peso continua contando na capacidade.
353. (31/12, 15h40) FEITO: câmera firme durante as magias, em todas as profissões (`J.fixa9`): não se ajeita, não se aproxima e a Onda de Raízes não treme mais a tela.
351. (31/12, 16h20) **PAÍS DAS ÁGUAS (itens 140, 148, 150, 157, 205): NO AR, primeira parte.** Ilha 20, nível 400, bocal respiratório de 25 mil de ouro com o barqueiro. O herói nada de verdade (Espaço sobe, B desce; no celular, duas setas), anda no fundo e fica de pé na água para atacar. Cidade Perdida seca dentro do domo; 5 naufrágios, 4 ossadas de baleia, corais, algas, ruínas, cardumes, águas-vivas, luz da superfície. Criaturas: Tubarão Ancião, Caranguejo Gigante, Lula do Abismo (corpos do Meshy), Tritão e Sereia Sombria. Arquivos: src/mar9.js, src/marinho9.js. FALTA: criptas com bolsão de ar e a Rainha Afogada do Abismo (156), cavernas marinhas, casas da cidade com cara de atlantes, pular na água nas outras ilhas (158), criaturas nadando em alturas diferentes.


354. (31/12, 16h06) FEITO: o gráfico **bonito** também alivia sozinho (`LINDO9` em `lendas.js`): tira o alisamento, depois alivia a sombra e por último um pouco da nitidez, nunca o brilho; guarda o ponto e volta ao máximo se escolher bonito de novo. FALTA: confirmar no Acer do Evandro.
355. (31/12, 16h12) FEITO: na primeira abertura o jogo reconhece a placa de vídeo (`placa9.js`) e o automático já começa no gráfico certo; avisa se o navegador estiver sem usar a placa. O Acer do Evandro é Intel HD Graphics 4000 (2012), sem segunda placa: classe fraca.
355. (31/12, 17h) **Tesouros do mar (itens novos) e anel na mão (fecha o 321).** 20 armas novas (duas por profissão, quatro para o guerreiro) e seis famílias de armadura, elmo, calça, bota, escudo e anel (de Coral, de Pérola, do Tubarão, da Sereia, do Abismo Azul, da Rainha Afogada), que só caem no País das Águas, com foto própria na mochila. O anel equipado aparece no dedo da mão esquerda. Aura de energia em volta do herói na água (item do País das Águas, 30/12). Fotos: icones9.mjs agora vai até o nome 40.
356. (31/12, 17h05) **Criptas do fundo do mar (item 156): FEITO.** Três portas de pedra e coral no País das Águas, com a água presa na entrada: Gruta das Marés (Almirante Coralino, nível 410), Porão dos Naufragados (Mãe das Lulas, 440) e Trono Afogado (Rainha Afogada do Abismo, 480, corpo novo do Meshy). Lá dentro o herói respira e luta de pé; valem 4 vitórias a cada 12 horas; os tesouros do mar também caem lá. Meshy: 274 créditos depois da rainha.

359. [FEITO 31/12] (31/12, 12h15 a 12h18, publicar pedido às 16h55) **Loja do dono** no puxadinho das casas, em todas as cidades (`src/loja9.js` + `vitrine9.js`): sem cobertura nem balcão na frente; porta-armas, barril de armas, porta-armaduras e balcão de joias. Nove estilos, um por profissão; o dono escolhe nome, estilo, cor do pano e destaque (`PAG.montaloja`, `S.lj9`, coluna `loja` em `jogos_lendas_casa`). Botões "Ver a loja" e "Cuidar da minha loja". Nenhuma árvore das ilhas nasce na frente de uma loja (`naLoja` em `cidades9.js`). FALTA: armaduras em 3D no porta-armaduras (hoje é a figura do item).


357. (31/12, 17h10) **Cidade do Povo da Neve (ilha 18, item das cidades novas): FEITO.** Castelo de gelo aberto com andares, costelas de baleia na fachada, portões com cabeça de urso, casas de caçador, de baleeiro e mansão com cúpula de gelo (todas de entrar e morar), muro de gelo, praça com a fogueira na bacia de gelo e as costelas da baleia antiga, iglus e varais de peixe. O porto foi para -108 e a Grande Muralha para 112, para a cidade caber. Meshy: 125 créditos. FALTA das cidades: Areias (19) e Monges.
357. (31/12, 14h02 a 14h40) FEITO: herói novo começa com 3 Penas da Fênix; quem ainda está na ilha de iniciante e tem menos volta a ter 3, uma vez só (`penaIni`). Cura do Druida (Seiva em si mesmo e Ultimate Healing) fere as criaturas em volta de quem foi curado. Heróis: rosto inteiro gira com a cabeça (`rostoFirme`), menos manchas do busto na roupa (`semBusto`), barba por dentro do lenço do Ladrão (`sobMascara`), elmo aberto com as cores da peça e sem o erro que sumia com as outras peças, sem a folha solta do Elfo.
358. (31/12, 15h00) FEITO, atualização leve: "só corrigir o que foi atualizado". As partes pesadas do jogo ficam em arquivos próprios (`public/jogos/f-lendas-*.js`, feitos por `publica.mjs`) e só se baixa o que mudou, uns 4 MB. Quem tem o jogo antigo guardado aproveita as partes dele. Ao publicar, incluir os arquivos `f-lendas-*` novos no git.

358. (31/12, 17h15) **Conserto: elfo e orc do jogo Ascensão.** Os arquivos dos dois tinham sido apagados junto com os antigos do Lendas (o elfo desde 28/12, o orc hoje). Voltaram, e o `gente/lista.mjs` não apaga mais o que outro jogo publicado ainda usa.

359. (31/12, 17h45) **Cidade das Areias (ilha 19, item das cidades novas): FEITO.** Palácio aberto com cúpula turquesa, portões com escaravelho de ouro, casas de barro com terraço, casa de mercador e mansão com colunas (todas de entrar e morar), muro de arenito, praça do oásis com obelisco, tamareiras, tapetes e jarros. O rio dá a volta na cidade; o Cais da Cidade ficou fora do portão do norte. Meshy: 15 créditos. FALTA das cidades: Monges (precisa de uns 110 créditos).

## Paladino, Ulfa, chefes que prendem e criaturas novas (conversa do paladino; os números abaixo são só desta parte)
219. (31/12, 00h40) **Paladino sem elmo fechado:** rosto da raça à mostra e quatro elmos abertos do Meshy (alado, crista, cruzado, anjo), que mudam com o item (`src/elmo9.js`, malhas `mod/b_e_*` por `guerra9.py`; `limpa_cabeca9.py` marca a cabeça só para ele e roda depois de `meshy9.py`). Meshy pintados: alado 01a2ca32-c17e-726b-9a68-e756cfa2b67e · crista 01a2ca32-cbcb-75a8-970f-487b643fb2d8 · cruzado 01a2ca32-d5d7-7136-891a-bcbaa3d2bc82 · anjo 01a2ca32-df3d-752a-8c2a-d1834480e046. **FEITO e publicado em 31/12 à tarde.** Falta: a paladina ainda usa o corpo antigo.
220. (00h50) Asas de luz do paladino trocadas por **aura de ki** (`src/ki9.js`, `aura9`). Escudo do Arcanjo espera 40 s (era 30). Aliado abençoado: 30% de ataque (era 40%) e 15% de dano santo. **FEITO e publicado em 31/12 à tarde.**
221. (00h51) Maça, martelo, estrela, lança, alabarda e tridente do paladino **giram em área**, sem tiro para a frente (`golpeGira9`); com espada, a onda de luz só no 3º golpe. **FEITO e publicado em 31/12 à tarde.**
222. (01h01) Dano santo vale também para o próprio paladino e tem crítico próprio, 1 em cada 5 (`san9`, `santo9`). **FEITO e publicado em 31/12 à tarde.**
223. (31/12, 01h06) **Ulfa do Caldeirão** com corpo próprio (`mulfa`; Meshy: prévia 01a2ca47-fe33-74fe-91d0-5d54eb609556 · pintada 01a2ca49-d656-764f-b281-a10ead0df30f · ossos 01a2ca4b-06fc-77f3-bbca-8d60728b046a) e cinco poderes (`ulfa9`): gancho, sopa, panela, cutelos e fungada. **FEITO e publicado em 31/12 à tarde.** O Dovregubben ainda divide o corpo com o Grimbok.
224. (01h06 e 01h07) Matavam chefe correndo e soltando magia: chefe acelera atrás de quem foge, ataca de longe, salta na frente e tem **magias de prender** (`prende9.js`, `magiaPrende`): corrente, gaiola, garras e sucção. Preso ainda bate e toma poção; rolar ou estar imune escapa; 3 s de folga depois. **FEITO e publicado em 31/12 à tarde.**
225. (01h08) Arco do Corvo simples na mão: era o jogo ainda na versão antiga. A arma nova agora também aparece nos aliados e tenta baixar de novo se a internet falhar. **Flechas estilizadas** por tipo de arco (`flechas9.js`); a do Corvo é um corvo de sombra. **FEITO e publicado em 31/12 à tarde.** Falta estilizar o golpe por tipo de arma de perto.
226. (01h11) "Vai atualizando as criaturas todas": trocar no Meshy todas as que ainda têm corpo antigo, por levas, sem passar da reserva de 1.400 créditos.
     1ª leva (31/12, 01h30), **FEITO e publicado em 31/12 à tarde**: bruxo, vulto, elfo negro, guardião, múmia, necromante, demônio, cultista (8 novas, 280 créditos), bruxa (corpo já pago), golem de pedra (corpo do golem de magma repintado) e besteiro (esqueleto com besta). Em `povo9.js`.
     Pintados: bruxo 01a2ca5c-a1ea-75e7-ba4a-a4b00cceaabe · vulto 01a2ca5c-aa98-7483-8633-dedf76806108 · elfo negro 01a2ca5c-b4b7-72ca-b977-031489345bde · guardião 01a2ca5c-be12-759f-aaad-e82446704313 · múmia 01a2ca5c-c77d-7606-aa2d-bb90caafcfd5 · necromante 01a2ca5c-da77-774f-bc74-a4f71c8977c7 · demônio 01a2ca5c-e567-76fa-a6eb-179ef093d9c1 · cultista 01a2ca5c-ee32-7566-9768-9e1624fedf31. Ossos: 01a2ca5d-* na mesma ordem; bruxa 01a2ca5b-57b4-7348-b61f-1679a975e6ce · golem 01a2ca5b-5b3d-7092-bfeb-6765026498a4.
     Próxima leva: aranha, medusa e harpia (já pagas, precisam de animação própria), dragões, xamã, nômade, bruxa-mor, espectro, súcubo, diabrete, cão do inferno, elementais, yeti, urso, serpente, Dovregubben. Lobo comum e lobo do gelo: corpo de quatro patas próprio.

360. (31/12, 17h50) **Casas em L por dentro (resto do 324).** Onde o prédio de verdade avança, a sala do térreo avança junto, com passagem de viga, janelas e móveis próprios: mansão do Amanhecer (sala de jantar na frente), mansões dos Trolls, Orcs e Bruxas (canto com banco e almofadas nos fundos) e casa pequena das Areias (sala de jantar nos fundos). As outras casas já batiam com o retângulo do prédio. Medição: o desenho de fora foi cortado na altura de cada andar. Dentro de casa ou castelo agora é sempre lugar seguro, mesmo encostado no muro.

361. (31/12, 18h) **Pular na água nas outras ilhas (item 158), primeira parte: FEITO.** Dá para andar por cima do trapiche, pular da ponta, entrar pela areia e nadar no mar de todas as ilhas e do reino e no rio do deserto (braçadas, respingos, boia parado, até uns 24 m da praia). Quem está montado não entra; na lava também não. Pela conta feita, os outros jogadores também aparecem boiando (não testado com dois). FALTA: mergulhar nas outras ilhas, bichos do mar para caçar fora do País das Águas e barcos pilotados (159).

362. (31/12, 18h10) **Casas dos atlantes na Cidade Perdida (resto do 205): FEITO.** Casas e lojas de mármore com colunas, telhado de concha, torre de caracol ou frontão, janelas de escotilha, coral e pérolas de luz; fonte do tridente na praça; muro esverdeado. Peixes e águas-vivas não nascem mais dentro do domo, que é seco. Desenho nosso (src/atlante9.js), sem Meshy.

363. (31/12, 18h05) **Bichos do mar perto da praia (158):** quem nada longe da areia atrai tubarão (com a barbatana para fora), tritão e sereia, no nível da ilha, um pouco mais fracos que os do País das Águas; não saem da água e vão embora quando todos saem. Quem ficava na água atirando sem risco agora corre perigo. FALTA: mergulhar fora do País das Águas; barcos pilotados (159).

364. (31/12, 18h30) **Barco que o jogador pilota (159): FEITO, primeira parte.** Na ponta do trapiche aparece Pilotar um barco: o herói fica na popa, o barco vira devagar, deixa espuma e dá a volta na ilha. Quem é da equipe chega perto e aperta Subir no barco de Fulano, vai sentado na frente e luta de cima do barco; golpe não derruba ninguém. Usa o esquema das montarias (número 220 = piloto, 221 = passageiro). Consertado junto: os outros não viam direito quem montava urso ou leão domado. Testado com um segundo jogador simulado, não com dois aparelhos. FALTA: navegar de uma ilha para outra com o mesmo barco (hoje a viagem é pela janela do barqueiro).

365. (31/12, 18h07) **LUTA NO MAR (pedido do Evandro).** Barco com vida; do barco se ataca o mar e o mar ataca o barco. Sereia sobe no ar para usar as magias, tritão também sai da água, bruxas do mar, Leviatã com a cabeça para fora, Kraken. Todos tomam dano. DEPOIS: barco contra barco, os barcos com vida; bombardeio de barco inimigo e o nosso também com canhão, com um jogador só no canhão, mirando e atacando os outros barcos.
     (18h08) Os bichos pulam no convés: a sereia cria pernas quando entra no barco. É uma INVASÃO do barco, a equipe se defende; áreas de caça no mar desse jeito. Leviatã cospe ácido e também dá golpe; a equipe fica ali tentando matar o Leviatã. O piloto faz a rota para proteger o barco e às vezes consegue desviar. Ataque ao casco é avisado pelas ondas: a água balança mais no lado de onde ele vai vir (sem marca no chão).
     (18h10) **Dois no barco: um no volante, um nos canhões.** 4 ou 5 canhões atiram juntos. O atirador programa a rota dos tiros (de onde saem e para onde vão) e troca a munição: tipo granada (estoura em volta), bala única, e corrente/rede para o mastro central (derruba o mastro). **Vento:** a favor, virada mais rápida; contra, virada mais lenta e freada; tem que dar para ver para que lado o vento sopra. **Âncora:** o jogador lança para parar.
     ORDEM DE FAZER: 1) vida do barco, vento, âncora, andar no convés e invasão dos bichos; 2) Kraken e Leviatã; 3) canhões, munições e barcos inimigos.
     (18h11) **Arpões** de barco para barco: puxam um para perto do outro, para o personagem invadir o barco inimigo. **Sozinho:** vira o leme, o barco vai indo, ele AMARRA O LEME, vai para o canhão e mira.
     (18h12) **Magos atiram magia no outro barco**, com distância boa para isso. A magia demora para chegar e avisa mais ou menos onde vai cair, para os outros tentarem desviar; quem não presta atenção toma o dano. Magia é focada nos jogadores: **o que derruba barco é canhão**.
     (18h13) **Consertar o barco:** aparece rachadura, entra água, e os jogadores podem ir consertando.
     (18h14) **Conserto por AÇÕES, não por segundos:** no porão ou no chão do navio há um monte de madeira; pega a madeira, corta a madeira, vai até o furo mais próximo (uma área marcada) e faz a ação de consertar. Conforme a rachadura (quantos tiros), precisa de mais ações; com furos demais o barco começa a afundar de vez.
     (18h15) **Visão de quem pilota:** mais ampla e mais de cima, percebendo melhor o inimigo. **Obstáculos no mar:** ilhas no meio do mar para se esconder do inimigo (e não bater nem ficar ilhado); mar aberto livre; perto da costa, pedras e icebergs para desviar.
366. (31/12, 18h17 a 18h20) **ABORDAGEM E CARGA (grande, depois do 365):**
     - Ataque à distância de barco para barco: arqueiro, mago (ataque básico) e paladino trocando para o arco, na aproximação.
     - Barcos amarrados um no outro: invasão. Monge salta com o bastão; paladino e guerreiro jogam uma escada; assassino se pendura numa corda. Pequena catapulta: mira e se arremessa para o outro barco. Quem luta de perto invade, derruba quem está no leme e tenta tomar o controle.
     - Tomar o barco: ficar um tempo de posse (ele falou em 5 minutos, "não entendi, mas faz uma lógica aí") ou matar todos os jogadores daquele barco; aí domina o loot da caçada.
     - Barco estacionado não pode ser invadido; cuidadores nas bordas das ilhas.
     - Carga: há itens que só se pega numa ilha e não se vende nela, só em outra cidade. O barco serve de depósito. Com essa carga não dá para voltar por teletransporte: só de barco. Essas ilhas dão bastante loot e têm os itens de encantamento. Usar as ilhas que já existem e distribuir essa lógica na história.
367. (31/12, 18h22) **Piratas e tesouros:** no meio do mar, Ilhas do Tesouro Esquecido e ilhas de piratas. Navios piratas navegando: confronto com tiros de canhão, dá para derrubar. O loot deles cai no mar e fica boiando; dá para passar por cima ou mirar o ARPÃO do barco no loot e puxar. (Os piratas vêm junto com os canhões, antes de jogador contra jogador.)
368. (31/12, 18h34) A **barca de passeio** (transporte de uma cidade para outra) fica FORA da luta no mar e NÃO carrega a mercadoria das caçadas das ilhas, por causa dos ataques dos piratas. A carga só vai no barco dos jogadores. (Ele falou também "o prazo do contrato termina": perguntado se é do jogo.)

- 31/12 18h40: **Luta no mar, parte 1 (itens 365)** publicada: casco com vida e rachaduras, vento a favor/contra, âncora (Espaço), amarrar o leme e andar no convés, conserto por ações (madeira, serra, prego), ondas que avisam a cabeçada do tubarão, tritão e sereia pulam para dentro (sereia com pernas), sereia e bruxa do mar atacam do alto, invasões em mar aberto, pedras/icebergs/ilhotas, amigos a bordo. Barco com casco zerado afunda. FALTA: parte 2 (Kraken e Leviatã), parte 3 (canhões, piratas, arpão, tesouros), abordagem e carga (366 a 368).
369. (31/12, 18h36) Barco conduzido por NPC (barca que leva para outra ilha/cidade) NÃO pode ser atacado por ninguém (bicho, pirata, jogador); só transporta e não tem os itens das caçadas.
370. (31/12, 18h36) **Construtor de barcos:** a equipe se junta, encontra o construtor (NPC) na cidade e encomenda o barco; ele demora em torno de 24 horas para fazer. Proposta minha a ele: barco pequeno do trapiche na hora e sem canhão; barco de guerra da equipe em 24 h com canhões, arpão e carga. Perguntado: "contrato" é isso? afundou, perde ou conserta?
371. (31/12, 18h36 a 18h37) O barco da equipe é PAGO (a equipe junta ouro para o construtor) e ESTILIZADO pela equipe (vela, símbolo, figura da proa, madeira). Tripulação: no máximo 7 jogadores, todas as classes e profissões, até 2 de cada classe. Hoje a equipe vai a 5 (EQUIPE_MAX no servidor): aumentar e medir o peso. Ele perguntou se são 7 raças.

- 31/12 19h: **Canhões, piratas e tesouros (itens 365 a 367)** publicados: botão Canhões no painel do barco (5 canhões, mira pela água, Bala/Granada/Corrente/Arpão), navio pirata com vela preta que ronda, atira com aviso na água e aborda, saque boiando (passar por cima ou arpão), arpão também puxa o navio para abordar, 3 Ilhas do Tesouro Esquecido e 2 esconderijos piratas por ilha (tesouro 1 vez por dia). FALTA: Kraken e Leviatã, barco contra barco, tomar o barco, carga entre cidades, construtor de barcos (370, 371).

- 31/12 19h30: **Kraken e Leviatã (item 365, parte 2)** publicados, sem gastar Meshy: aparecem em mar aberto do nível 30 para cima (o primeiro uns 2 min depois de sair; depois a cada 5 a 8 min). Leviatã: ácido, bote com a cabeça, investida no casco avisada pelas ondas. Kraken: tentáculos que saem da água e batem no convés. Os dois encostam por uns segundos (quem luta de perto alcança), mergulham e trocam de lado; canhão tira mais; deixam 5 baús e 5 barris boiando. FALTA: construtor de barcos, barco contra barco, tomar o barco, carga entre cidades.


369. (31/12, 17h às 18h) **Navio de navegar (itens 15, 149 e 159): FEITO.** Refeito no estilo das três fotos que o Evandro mandou às 17h46: 27 m, três mastros com velas claras e vela triangular na proa, cordas grossas, dragão dourado na frente, castelo de popa com duas escadas, porta entalhada, lampiões, canhões, leme trabalhado lá em cima (`src/navio9.js`; em aparelho fraco sai mais leve, `levezaNavio`). Regras em `src/navega9.js`: pilota, anda, sobe as escadas, desce em qualquer praia, a equipe vai junto. Tripulação em `src/tripula9.js`: 3 bárbaros (`mbarco`), 2 anões (`mferreiro`), orc, elfa na gávea e mestiço; no celular aparecem 4. Meshy: 10 créditos (ossos dos dois corpos já pagos: 01a2cdd7-57eb-739a-9563-7dd3d03f11ab e 01a2cdd7-5ba2-72b1-aee1-893d00ff4a3b). Junta com o 364: na ponta do trapiche, "Navegar com o navio" abre este navio (o barco pequeno, montaria 220 e 221, continua no código). Porão (18h33): entra pela porta do castelo, sai pela escada; depósito do herói no baú do fundo (o mesmo da cidade), carga, redes, prateleira de poções, cozinheiro anão e guarda bárbaro (`poraoG`; uma tampa invisível segura a água do mar para não aparecer lá dentro). **18h42, UM BARCO SÓ (ele mandou juntar as duas conversas e não trabalhar dobrado):** o barco da luta (365) agora É este navio. `barco9.js` guarda as regras (medidas a partir do MEIO do navio, leme em f = -8.65, `prende`, `rota` das escadas, `altura`); `lendas.js` pilota, luta, conserta e manda para a equipe (`navios9`, `J.nv9`, `po` = porão); `navio9.js` desenha; `navega9.js` ficou só com a viagem entre terras, o porão, a praia e a tripulação. Bichos sobem as escadas do castelo; no porão ninguém é atacado; ao descer na praia o barco fica ancorado e a tripulação cuida dele. Canhões, piratas, arpão, tesouros, Kraken e Leviatã (publicados às 18h58 e 19h12 com o barco pequeno) já foram passados para ele: tiros saem das portinholas (`PORTI`), o navio pirata é o mesmo casco com vela preta (`Navio9.pirata`), `altM9` = altura do convés onde o golpe cai. **QUEM CONTINUAR (construtor de barcos, barco contra barco, carga): usar `navio9.js`; o barco pequeno `vikingG` só serve à barca do rio.** FALTA: mar de lava; a barca do rio e o navio voador ainda usam o barco antigo.

- 31/12 20h20: **Construtor de barcos (itens 370 e 371)** publicado em cima do navio grande da outra conversa: NPC ao lado do trapiche; encomendar é grátis, 120.000 de ouro divididos pela equipe, obra de 24 h; vela, símbolo, dragão da proa e madeira escolhidos (`Navio9.estilo`, `estaleiro9.js`); 7 tripulantes, até 2 por classe; casco 2x mais forte, mais rápido, canhão carrega 25% mais depressa; afundou = conserto (até 18.000), não perde o barco. Equipe do jogo subiu de 5 para 7. Servidor: `lendasBarcos.js`, tabelas jogos_lendas_barco e _gente. O gancho de teste `window.__j` fica fora do código: o teste junta na hora. Na Ilha dos Demônios (mar de lava) não dá para navegar. FALTA: barco contra barco, tomar o barco, carga entre cidades (366).

- 31/12 20h20: **Carga do porão (itens 366 e 368, parte da carga)** publicada (`carga9.js`): baús e barris do mar dão mercadoria da ilha (24 tipos, comum/fina/rara), até 30 volumes por porto; só vende em outra cidade, preço muda por dia e cidade (80% a 170%); só viaja no barco dos jogadores (barca do NPC e portal deixam guardada no porto de origem); mercador do porto ao lado do trapiche; ver a carga no porão. Hoje ninguém perde carga, nem afundando. FALTA (esperando o sim dele): barco contra barco e tomar o barco.

- 31/12 20h55: **Profissões niveladas em nível alto** (`ALTO9` em criaturas9.js): medido nos níveis 15, 150 e 320; no 15 estava bom; no 320 Guerreiro e Monge batiam 3 vezes menos que o Mago. Subiram até o 320 Guerreiro, Monge, Elfo, Paladino, e um pouco Ladrão, Assassino e Druida; ninguém desceu. **Pergaminhos de encanto** nos baús dos piratas, ilhas do tesouro, Kraken e Leviatã (`pergMar9`; itens de encantamento do 366): fracos às vezes, fortes muito raros; Kraken e Leviatã têm 4 vezes mais chance.
- 31/12 20h45: **Tripulação conserta o barco (pedido 20h31): FEITO.** Ferreiro, anão do banco, vigia da proa e artilheiro largam o posto, vão até a rachadura e martelam (`vaiConserta` em `tripula9.js`); uma tábua a cada 10 s na rachadura mais antiga (`b.trT` em `lendas.js`), metade da vida de quando o jogador prega. **Detalhes que atrapalhavam:** as cordas viraram peça à parte (`corda` em `navio9.js`) e somem nos canhões, e de longe em aparelho fraco; painel do barco menor no celular em pé. FALTA: tripulação lutar contra os invasores.

- 31/12 21h10: **Troféus com o rosto de cada chefe** (`busto9.js`, itens 240 e 308): 43 corpos que mostravam uma caveira igual ou um dragão igual agora mostram a cabeça deles de verdade, cortada do corpo que já está no jogo (sem baixar nada novo e sem Meshy). Vale na parede da casa e no Salão dos Troféus; enquanto o corpo baixa, aparece a caveira de antes. Falta: vender troféu no mercado.

- 31/12 21h25: **Visita de amigos na casa** publicada: quem bate à porta aparece para o dono com o botão Abrir a porta; no menu da pessoa há Convidar para a minha casa; a porta fica aberta 15 minutos só para quem foi chamado e a casa aparece marcada no mapa (`abriuC9`, servidor cs/abre confere o dono e respeita quem foi silenciado). Móveis, troféus e galeria que o visitante vê são os que já eram mostrados. O dono precisa estar no jogo.

- 31/12 21h40: **Vender troféu no mercado (itens 130 e 240)** publicado: troféu guardado (não pendurado) vai para o mercado, para a vitrine da casa, para a mesa de troca e para a equipe; o comprador pendura. Servidor confere pela lista dos 116 chefes (`lendasChefes.js`: chefe novo precisa entrar lá).

- 31/12 21h55: **Igreja mais chique** (`luxoC` em medieval.js) em todas as cidades: pedra clara, vitrais com ponta e moldura dourada, relógio nas torres, anjos ao lado da porta e no alto, frontão com sol dourado, ouro nas agulhas e na cumeeira, janelinhas no telhado. Sem Meshy.

- 31/12 22h25: **Mergulhar fora do País das Águas (158, 361, 363)** publicado: fundo do mar mais fundo (10 m), setas de subir e descer (Espaço e B no computador) quando a pessoa nada, cor da água, 5 recifes por ilha (3 no reino) com coral, algas e um baú afundado por dia, bolhas na superfície mostrando onde; tubarão, tritão e sereia descem atrás; a equipe vê a pessoa embaixo (campo mg). Lava e rio raso ficam de fora. Falta: peixinhos nos recifes.

- 31/12 22h30: **Prêmio de ala completa** no Salão dos Troféus (308): 15.000 de ouro por cabeça da ala e um pergaminho Médio, uma vez por terra e por herói (`premiaAla`, S.ala9). **Cardumes** nos recifes (`peixes9`) e a serra some para quem está embaixo da água. Falta: título do jogador à vista dos outros.

- 31/12 22h24 a 22h25: **Heróis NPC defendem o barco, invasor enfraquecido, aura que gasta mana e Anel da Maré: FEITO.**
  - A party são os usuários; o navio tem os próprios heróis (`HEROIS9` em `tripula9.js`, `defesa9`/`visD9` em `lendas.js`): orc guerreiro (golpe, prende), elfa na gávea (flecha), mago no castelo (raio em área), druida (cura quem está a bordo e prende com raízes), com bárbaros e anões junto. Eles NÃO matam: deixam o bicho com 15% da vida; se ninguém acabar com ele, é jogado ao mar sem prêmio. 35% dos pulos são barrados. Só agem com jogador no convés.
  - **Terreno desconhecido** (`estranha9`): quem pula no barco dos jogadores bate 25% menos, anda 25% mais devagar e sofre 20% a mais. Quando existir barco contra barco, valer também para o TIME de jogadores que invadir.
  - **Aura (ki) no País das Águas:** gasta 1% da mana por segundo e não recupera; sem mana o herói fica 40% mais lento. Nas cidades secas (domos) recupera normal.
  - **Anel da Maré:** na loja de Cristais (moeda comprada com dinheiro de verdade), devolve exatamente o que a aura gasta; para sempre, não ocupa o lugar do outro anel. 150 Cristais: APROVADO por ele às 23h03. A venda segue fechada (fase de testes): hoje é o item de teste do dia.
  - **Anel da Maré Baixa (23h03, "sim, com duração de 30 min, mas lendário"): FEITO.** Lendário, cai em 1 de cada 25 baús afundados (`MAREB9`), devolve METADE da mana da aura por 30 minutos de mergulho (o tempo só corre no fundo do mar, `S.mbT9`), depois se desfaz. Pode ser trocado e vendido no mercado (`mareb` em `FEITOS`, `OFICIO`).

- 01/01/2027 02h34: **Navio de guerra da turma e navio rival: FEITO.**
  - Navio pronto, sem pagar e sem esperar 24 h, para Nsd Angel, Fuinha A Lenda (é UM herói só) e Birinha: ajustes `2027-01-01-navio-*` em `lendasAjustes.js`. Se alguém deles já tinha encomendado um, é esse que fica pronto. Quem mais for da turma entra pelo construtor de barcos, estando na equipe.
  - **Navio de guerra rival** (`nasceGue9`, `rivais9`, `corpoRiv9` em `lendas.js`, tipos `riv*` em `classes.js`): só aparece para quem navega no navio de guerra, uns 35 s depois de ir para o mar aberto e depois a cada 4 a 6 min. Casco 2x, 5 canhões, recarga mais rápida, vela preta e vermelha; 4 heróis com corpo de herói, das mesmas classes de quem está a bordo (completa com guerreiro, elfo, mago e paladino), no nível médio da equipe; poderes com aviso no chão; joga ganchos e aborda. Afundou: 4 baús e 6 barris.
  - FALTA: barco contra barco entre equipes de jogadores de verdade; ligação direta entre os amigos para baixar o ping (ele ainda não respondeu se pode fazer).

- 01/01/2027 03h49 a 04h30: **Travadas no Asus do Evandro (Intel HD 4000 de 2012, 4 GB) e masmorra no herói trocado: FEITO.**
  - Medido no computador dele: a memória enchia enquanto andava (pinturas de 1024 de casas, pessoas e criaturas entravam e não saíam). `poupa9.js`: só o que está perto fica na placa de vídeo; o que ficou para trás sai (25 s em aparelho fraco, 45 s no celular, 120 s nos outros) e volta sozinho. Aparelho fraco: pinturas grandes pela metade, 2 luzes em vez de 4, sombra a cada 4 quadros, vista mais curta. Numa volta igual: placa de vídeo de 780 para 358 MB. Regra dele: "baixa ao vivo e deleta ao vivo".
  - Trocou de herói com a equipe formada: a masmorra pergunta antes de entrar; convite e chamado do herói antigo somem (`J.tro9`, `chama`).
  - Placas de nome somem quando cairiam em cima da vida, do mapa e dos botões (`cobre9p`); ping ao lado do tempo.
  - FALTA: os modelos guardados na memória do navegador (uns 500 MB depois de andar muito) ainda não saem; menos peças por prédio na cidade (cerca de 320 por imagem).

- 01/01/2027 09h57: **Cidade mais leve, peças juntas: FEITO.** As plaquinhas "À venda" eram 8 desenhos cada (97 na praça) e agora são 1; as faíscas do livro viraram 1 só (eram 36). Placa fraca: coisinha longe não é desenhada e gente longe não faz sombra (`miudos` em `poupa9.js`). Praça no modo leve: de 327 para 202 peças por imagem.
  - Medido no Asus dele: juntar peças quase não mudou o tempo; metade é detalhe dos modelos e metade é pintar os pontos da tela. Por isso, em placa fraca, o que está a mais de 13 m usa um modelo simplificado (`simples`, `troca` em `poupa9.js`), e mais ainda depois de 30 m.
  - Velocidade real (fps) ao lado do ping. No modo leve em placa fraca, menos de 21 fps por 8 s seguidos baixa mais a nitidez (até .55). Medir por uma aba do navegador atrás de outra janela NÃO vale (o Windows segura o ritmo): pedir o número que aparece na tela dele.

### 01/01/2027, tarde (15h22 a 15h54)
- **FEITO: mar e masmorras.** Bichos do mar nadam de verdade (cada um na sua altura, deitados, com batida de cauda). Planeta saiu do céu do mar: agora é a Lua, com reflexo na água à noite e reflexo do sol de dia. Fundo do mar com água que puxa a cor, partículas e aura que acompanha o corpo do herói. Masmorras com dez estilos (estilo9m.js): cripta, gelo, fogo, deserto, mata, mar, mina, teia, orcs, magia e canos; serras do mundo aberto não aparecem mais por cima do muro.
- **FEITO: ponto seguro.** No porto e no acampamento criatura não ataca (herói nem barco). Acampamento tem círculo de proteção à vista (8,5 m): nada entra. Quem ataca de dentro perde a proteção por 5 s, como nos esconderijos.
- **FEITO: Rainha Afogada do Abismo como último chefe:** 2,5x a vida, 40% mais dano e volta uma vez ao cair a 22%.
- **FEITO: barco (15h48 a 16h15).** Vida 2,5x maior (aparece como 2.500); casco 28% mais largo; placa vermelha em cima de cada rachadura e seta na beira da tela; quatro canhões usáveis (o vizinho do mesmo lado atira junto se estiver vago); mira pelo mouse, teclas ou dedo, que gruda no alvo; munição 1, 2, 3 no canhão; arpão na proa com botão próprio; catapulta: cai no navio inimigo, luta, toma o navio e volta; bruxas de vassoura em grupo; invasão com aviso no convés; leme vazio serve a qualquer tripulante (recados `lm` e `la`).
- **FEITO: rio da ilha do gelo e do deserto** some suave na foz e escurece à noite.
- **SERVIDOR, 16h14: disco cheio, banco parou de gravar.** Evandro limpou às 16h20 (28 GB livres). Às 16h29 ele aprovou: `backup.sh` guarda as 3 cópias de mídia mais novas (só apaga depois que a nova termina) e 14 dias de banco; `auto-update.sh` com menos de 15% livre deixa 2 de mídia e 6 do banco.
- FALTA: Evandro quer limpeza do Asus dele e ajuda com as entradas USB, que não reconhecem nada.
- **FEITO: menu do jogo refeito (16h31).** À esquerda, sempre à vista: herói, se está salvo na conta, Continuar, Ir para a cidade ou Sair da masmorra, Trocar de herói e Sair do jogo em vermelho. À direita: "Você usa mais" (aprende com o uso), abas e ajustes em lista com o valor ao lado. A tela de sair conta o tempo do combate, libera o botão sozinha e avisa se ainda não salvou.
- **SERVIDOR: desde 02h46 de 01/01/2027 ele recusava toda atualização** porque um teste (licitações) esperava o teto do MEI de 2026 e a lei mudou para R$ 110 mil em 2027. Corrigido às 16h50. Por isso o navio de guerra de presente (nsd angel, fuinha a lenda, birinha) só chega depois dessa correção, e a regra das cópias de segurança também.

### Pedidos de 01/01/2027, à noite (19h55 em diante; publicar só quando ele mandar)
- 380. Porão do barco: ver a carga com desenhinhos, poder despejar e acrescentar outras coisas.
- 381. Cabeças dos troféus horríveis e chefes feios: arrumar todos.
- 382. Aranha ridícula: fazer vários tipos, inspirados nas de verdade (peçonhentas e mansas).
- 383. Escolha de herói: FEITA e publicada pela outra conversa (21h14); a versão feita aqui foi descartada.
- 384. Treino: barrinha de progresso de cada habilidade, também no Status. Espada, machado, clava, escudo, distância, magia (nome nosso, não "magic level") e construtor (mesa de trabalho).
- 385. **Travadas no Acer dele (Intel HD 4000), 20h06:** parado entre 4 e 15 quadros, imagem congelada e "página sem resposta". Causa: o jogo parava esperando a placa preparar cada desenho novo. Feito: preparo por trás (base `tres9.mjs` da outra conversa, com espera pela fila inteira), luz simples para placa fraca (`fraco9.js`) e mais três degraus no automático.
- PRONTO E GUARDADO NO RAMO, SEM PUBLICAR (01/01/2027, noite): 380 a 385. Falta: testar no Acer dele; repetir o teste em celular fraco.
### 01/01/2027, 16h43 a 17h05 (ramo `casa-ao-vivo`, ainda publicado em 01/01/2027, 21h)
- **PRONTO, falta publicar: arrumar a casa ao vivo** (`arruma9` em lendas.js, `Morada9` em morada9.js). Acabou a tela separada: pega, gira (X), encaixa (R) e guarda (G) na sala, nos andares e no subterrâneo. Os móveis antigos que a casa empurrava são acertados uma vez só. O que está no subterrâneo não vai para os outros jogadores.
- **PRONTO, falta publicar:** fogo de verdade na lareira, velas e lampiões (`fogo9.js`); a loja ao lado não atravessa mais a parede; descida do subterrâneo sem grama aparecendo; Salão dos Troféus aberto pelo subterrâneo.
- **COMEÇADO: avatares** (`guia9.js`: lobo, pantera, corvo) = espírito animal gigante que anda atrás do herói e salta no inimigo. Anda e ataca, mas o desenho ainda não está bom (pantera sai com juba de leão, lobo sujo, corvo sem caveiras de verdade). Modelo: folha do Evandro das 16h59. Meshy com 5 créditos.
- **COMEÇADO: heróis nível 500** (`cria` em server/src/lendasAjustes.js, itens em lendasPresente.js, teste pronto): Lótus Negra (druida, conta do Evandro), Mortis (necromante, conta do Bira), Shadow (ladrão, conta do Fuinha A Lenda). Fora do ranking, pontos livres, ilhas abertas. Falta pôr os três na lista AJUSTES, com o visual aprovado.
- A FAZER: praça do deserto (banco atravessado na mureta; placas Histórias e Depósito uma em cima da outra); visual do assassino diferente do ladrão; heróis no estilo da elfa negra com o lobo.
- **PRONTO, falta publicar (17h15 a 17h50, mesmo ramo):** nado do herói (`nadoh9.js`): desce de cabeça, sobe puxando a água e ataca deitado, também nos outros jogadores (não testado com dois). Aura de ki em todo mergulho, sem gastar mana fora do País das Águas (`kiMar9`). Na água a magia estoura na altura da criatura (`Ye`, `naFunda9`), com labareda agarrada nela (`envolve9`) e sem placa queimada no chão (`marcaF9`).
- **PRONTO, falta publicar:** entrar numa área sem travadinha (`prepara9.js`, `aqueceB9`, `filaN9`): roupas, peles e pinturas preparadas antes, criaturas nascem uma a uma. Medir no computador dele.
- **PRONTO, falta publicar:** Manual do jogo no menu (`manual9.js`), no computador com as teclas da pessoa e no celular com os botões; teclas escritas nos botões de nadar. Toda novidade que muda o jeito de jogar entra no manual.
- **PRONTO, falta publicar: servidor** (`auto-update.sh`): versão que falhou no teste não é testada de novo a cada 5 minutos (rodou das 02h46 às 16h50 de 01/01/2027) e o teste usa no máximo 40% de um processador.

## 01/01/2027, 19h46 a 20h (PUBLICADO com o "sim" dele às 20h58)
- [x] Celular: os botões trocam sozinhos conforme o que o herói faz (`modos9.js`): andando, nadando, montado, leme, canhão, convés, viagem.
- [ ] Ferramentas 3D (prints do Evandro): o Blender roda aqui de graça (`pip install bpy`). O Meshy já está ligado, no plano Studio, com 5 créditos. Usar Meshy para o corpo e Blender para limpar. Não precisa assinar outro serviço.
- **FEITO: atraso no passo e no ataque (pedido das 14h45 a 14h57, publicado com o "sim" dele às 19h52).** `ciclo`: até 10 fps o jogo anda na velocidade certa (antes, abaixo de 20, câmera lenta). `fila9`: placa fraca não deixa imagens velhas em fila. `J.gd9`: toque de ataque no meio de um golpe fica guardado meio segundo. Aliado atrasado dá uma corridinha; só troca de lugar de uma vez acima de 26 m (era 9).
  - NÃO MEDIDO no Asus: a fila de imagens e o aliado em equipe. Pedir o print dos números de velocidade e conexão.
- FALTA: masmorra esperar todos da equipe carregarem antes de começar.

### 01/01/2027, 19h33 a 19h45 (travada, tapete voador, AUTO, crítico)
- **FEITO: travada andando e não montado.** Causa: cada bicho, golpe ou brilho novo pedia um preparo da placa de vídeo e o jogo parava até acabar; montado quase não há luta. `tres9.mjs` gera a cópia da biblioteca 3D que pula só o objeto novo até ele ficar pronto. NÃO MEDIDO no Asus: pedir os números (fps e ms) depois de uma luta.
- **FEITO: navio voador virou tapete voador comprido** (`tapetao9` em `montarias9.js`, 2,9 x 7,9 m), herói sentado, e as 4 paradas do Grande Deserto viraram pátios com tenda, círculo de pouso e chão plano (`tenda`, `pouso` em `terras9.js`). A do Portão das Brasas saiu de perto do pilar.
- **FEITO: AUTO desliga ao embarcar** (tapete, trenó, barca) com aviso (`autoFora9`).
- **FEITO: alcance do AUTO igual ao da arma e de cada magia** (`alcG9`, `PERTO9`). As 54 magias foram medidas; ajustadas Pisão, Bastão do Rei Macaco e Graça do Céu.
- **FEITO: crítico de criatura não derruba quem está inteiro**: no máximo 40% da vida cheia por sorte (`sorteLim9`), forte e brutal mais fracos. O golpe normal segue sem trava, como ele pediu em 31/12.

### 01/01/2027, 21h (escolha do herói e relatório do que falta)
- **FEITO e publicado com o "pode publicar" dele às 21h14: tela "Escolha seu herói" refeita**: `herois()` em `lendas.js`, `.eh9` em `base-lendas.html`, fundo `lendas-heroi-fundo.webp` (a pintura da capa sem logo e botões). Moldura da capa, um herói grande girando, os outros embaixo, sem barra de rolagem de 640x340 até 1366x768 e em pé.
- Medido no Acer dele às 21h04, só com o jogo aberto: 14 a 22 fps, 221 a 230 ms. Ele achou "muito melhor".
- Pedidos que só estavam na memória das conversas e não nesta lista (A FAZER):
  - 3 heróis de nível 500, fora do ranking, ilhas abertas, itens do 500 ao 600: Lotus Negra (elfa negra druida, do Evandro), Mortis (necromante, do Bira), Shadow (ladrão, do Fuinha A Lenda). Depois, assassino com visual diferente do ladrão.
  - Manual do jogo (teclas, nadar e o resto).
  - Observatório com telescópio nas Terras Sombrias; estreito com estátuas e ponte.
  - Leilão de casas.
  - Jogos novos: corrida no estilo Top Gear e no estilo Mario Kart (com nome e visual próprios).

### 01/01/2027, 21h18 a 21h40 (ciclo das ilhas, Rainha Afogada, heróis de presente)
- **PRONTO, NÃO PUBLICADO (ramo `lendas-viagem`): ciclo das ilhas.** `VIAGEM9` em classes.js é a ordem única: Amanhecer, Trolls, Orcs, Elfos Negros, Bruxas, Gelo, Dragões, Necromantes, Deserto, Demônios, Rainha Afogada. Vale para o barco, o Diário e o nível. `forcaChefe` só sobe (antes o gelo batia mais que os dragões e dali em diante ninguém crescia). Deserto de 668 a 832 (era 662 a 736, com degrau até 850).
- **Rainha Afogada:** nível 1000 (era 480), 2,7x a vida do Azrakar e 34% mais golpe; porta selada até vencer o Azrakar (`selada9`; quem entra com a equipe de alguém que venceu, entra). Falta o Triângulo das Bermudas e a subida aos céus.
- **PRONTO, NÃO PUBLICADO (22h15 a 23h10, ramo `lendas-viagem`): Lotus Negra, Shadow e Mortis no estilo da folha dele** (`arte_herois/folha-avatares-500.webp`). Visual em `herois500.js` (cor.h9: 1 Lotus, 2 Shadow, 3 Mortis), corpos `h_shadow` (capa_shadow.py) e `h_mortis`; armas próprias; o livro acompanha. A roupa deles não muda com a armadura equipada. Entram pelas contas em `lendasAjustes.js` no dia em que publicar.
- **PRONTO, NÃO PUBLICADO: avatares.** Pantera nova (`esculpe_pantera.py`), lobo limpo, corvo com caveiras. Lobo, pantera e também os lobos e o cão do inferno ficam em pé e dão patadas (`patadas` em feras.js). Corvo: rajada de vento no jeito da magia em uso, empurra as criaturas; chefe não sai do lugar (`rajada9`).
- **PRONTO, NÃO PUBLICADO: Druida e Necromante trocam de elemento** (`TRIO9` em runas.js; botão próprio e tecla 0): Selva, Terra (15), Gelo (30); Morte, Veneno (15), Gelo (30). O 1º continua igual a antes.
- **PRONTO, NÃO PUBLICADO (21h38 a 21h42, ramo `lendas-viagem`): aura conforme a magia em uso** (`magia9` e `JEITOA` em mar9.js): fogo, gelo, morte, selva, veneno, terra, energia, sagrado; cor e jeito da chama mudam em meio segundo. **Respirada no nado de superfície** (`nadoH9`, `sup`): a cada três braçadas vira a cabeça, um lado de cada vez, também nos outros jogadores (não testado com dois).
- DECIDIR com ele: o nome da aura ("ki" é só provisório). Nada de texto novo com "ki" no jogo até lá.
- Ele perguntou (21h34) se o jogo reconhece a placa de vídeo: já reconhece (`placa9.js`), mas o automático só abaixa e guarda; quem caiu uma vez não volta a subir sozinho. A FAZER: em placa boa, voltar a subir quando estiver folgado.
- **PUBLICADO com o "sim" dele às 22h25 de 01/01/2027:** 380 a 382, 384 e 385, mais o que a outra conversa deixou pronto no mesmo ramo.

### 01/01/2027, 21h43 a 21h52 (cânions, montanhas, porto, pirâmides, monges e anões) — publicado com o "Sim" dele às 22h42
- **FEITO: cânions e serras no próprio chão** ("eu pedi cânions", "desnível real no mapa", "igualmente nas montanhas"): `relevo9.js`. As pedras soltas saíram. Duna comum nunca tranca (`ehPedra9`). Ninguém acerta através de paredão (`livre` do mundo).
- **FEITO: rio sem passagem** (foto das 21h46): montaria que voa passa por cima de rio e mar; pontes a cada 100 m no máximo.
- **FEITO: a Cidade Perdida não é mais destino de barco** ("tem que estar escondida no fundo do mar"). O barco para no **Porto das Marés** (ilha 21, seguro, com comércio). A rampa fica no fundo, a oeste, sem marca no mapa: `portomar9.js`. Nível 400 e bocal continuam.
- **FEITO: itens raros da Ilha dos Demônios** à venda no porto (`infer9`): 4 raros e 2 épicos por dia, **Infernais**: 40% mais fortes, fogo no máximo, só nessa loja (`infernal`, `precoInf` em `classes.js`; o servidor confere com `INFERNO`). Preço em horas de caça (22h25, "tua escolha"): raro umas 3h30, épico umas 11h; no nível 580, 11,2 e 36,7 milhões. Simulado: 3,3 milhões por hora no 580, quase tudo de vender o que cai.
- **FEITO: pirâmides de subir** (33 m, escada nos quatro lados, templo no topo): `piramide9.js`.
- **FEITO: mosteiro dos monges num pico de 30 m**, com a estrada subindo em volta, e **Montanhas dos Anões** na ilha inicial: `picos9.js` e `ana` em `povoados9.js`.
- FALTA: mina dos anões por dentro (item 21), pirâmide da floresta dos elfos (estilo maia), salões por dentro das pirâmides.
- O servidor precisa ir junto (limite de posição em `lendasVivo.js`), senão os amigos não se veem no porto.

## Lendas · 01/01/2027 (noite)
- [x] Uma toca só no lugar da briga, soltando bicho sem parar; outra só para quem andou (34 m ou mais). Toca só nasce com espaço livre em volta e na saída. Ninguém sobe no monte.
- [x] Miragem é armadilha: cai dois andares (fase 952), sobe só depois de caçar 20. Não aparece em mapa nenhum.
- [x] Oásis atravessável, com a água aparecendo.
- [ ] Desempenho no Grande Deserto: o computador do Evandro marcou 14 fps em 01/01/2027, 22h50.
- [ ] Mina dos anões por dentro, pirâmide maia dos elfos e salões das pirâmides.
### 01/01/2027, 22h50 a 23h10 (caminhar de verdade)
- **A FAZER AGORA (22h55, 22h56):** correndo e andando o herói parece flutuar: o pé não encosta no chão. Cada pé tem que achar o chão embaixo dele (subida, descida, escada, ponte, pedra), ficar firme enquanto o corpo passa, e o passo seguir a velocidade. Pedra baixa: sobe por cima fazendo o esforço. Ponte: às vezes atravessa as madeiras; não pode.
- **FEITO 22h53:** sem limite de heróis por conta (era 6; `HEROIS_MAX` 200 é só proteção). A fileira da tela de escolher corre para o lado.
- **FEITO 22h54:** dez itens sorteados a mais (nível 500 a 600) na mochila de Lotus Negra, Mortis e Shadow.
- Lotus Negra é do Evandro, Mortis do Bira, Shadow do Fuinha A Lenda.
- **A FAZER (22h58):** estilizar a Lotus Negra sem Meshy: rosto (olhos verdes acesos, traços finos, maquiagem escura, marcas de folha), cabelo branco com volume, roupa e bota com mais detalhe.

## Lendas · 01/01/2027, 23h21 a 23h59 (fundo do mar)
- [x] Fundo do mar inteiro (ilha 20 ampliada, `fundo9.js`): 6 regiões, montes, cânions, abismo, 12 áreas de caça no aberto, 6 cavernas de entrar nadando com 2 salões cada (`cavmar9.js`), nado livre por cima do relevo, nível de 400 a 950 (nunca abaixo do nível do grupo).
- [x] Do barco ao fundo: âncora lançada = casco protegido; "Descer ao fundo do mar" pela corrente e volta direto ao leme (`S.anc9`, `desce20`, `sobe20`). A equipe a bordo desce junto (mensagem `dn`, NÃO testado com dois).
- [x] 8 criaturas novas sem Meshy (`abissais9.js`): cavalo-marinho, tartaruga, moreia, marujo afogado (corpo do cavaleiro), água-viva, arraia, pescador do abismo, serpente do abismo.
- [x] Cânions e serras: a pé se sobe até o topo (mais devagar no trecho em pé) e montaria que voa passa por cima.
- [ ] Testar fps no computador do Evandro no deserto e no fundo do mar.
- [x] Câmera: porta fechada entre a câmera e o herói some da tela dele (de costas para a porta do chefe via-se só a madeira), para qualquer herói.
### 01/01/2027, 23h14 (avatares: ficou a versão da conversa dos avatares)
- **PUBLICADO com o "a tua versão ficou melhor" dele às 23h14:** lobo, pantera e corvo de `esculpe_guias.py` no lugar dos anteriores, com as patadas e a rajada da outra conversa. Andam ao lado do herói, para não tapar a visão. Heróis (roupas de `herois500.js`) não mudaram.
- Ramo local com outra roupa para os três heróis (`cor.arte`): só usar se ele pedir. PERGUNTADO a ele.
- FALTA: testar com dois jogadores.
- **PRONTO, NÃO PUBLICADO (23h01 a 23h40, ramo `lendas-viagem`):** caminhar de verdade (`passo9.js`: ritmo pela velocidade real, pé firme no apoio, pé acha o chão, corpo inclina na subida), pedra baixa de subir (`altPedra9`, só o herói), ponte com arco sem degrau, tábuas inclinadas e corrimão que segura na margem (`arcoP9`), alicerce e degraus da casa aberta (`alicerce` em morada9.js; ele mandou foto da casa no ar).

### 01/01/2027, 23h44 (roupa dos três heróis: ficou a versão da conversa dos avatares)
- **PUBLICADO com o "Sim" dele às 23h44:** Lotus Negra, Mortis e Shadow usam a roupa que muda com o equipamento, tingida por `arte9.js` (`look9` lê cor.h9). Só o desenho mudou: raça, itens, pontos e conta são os mesmos. A roupa fixa da folha (`herois500.js`) continua guardada: `FOLHA9 = true` volta.
- O pedido das 22h58 (estilizar a Lotus Negra) vale agora sobre esta roupa.
- Shadow usa o corpo encapuzado do assassino: falta mudar o visual do assassino.
- **PRONTO, NÃO PUBLICADO (23h30 a 23h45):** tela de escolher com 3 heróis por vez e flechinhas dos lados; todos sempre em pé, girando, com o que estão usando (nunca a pintura); a última foto fica guardada no aparelho e aparece na hora.
- **FEITO e publicado (madrugada de 02/01): roupa na cor do capacete.** Na tela de escolha e nos outros jogadores a roupa inteira saía na cor do elmo (o necromante ficava bege): `junta` em `avatar.js` jogava fora a marca `zn9` de cada peça. A foto da tela de escolha agora espera a pintura chegar.
- **PUBLICADO com o "Pode" dele às 01h35 (02/01/2027):** botão de som na escolha do herói; o servidor não cria herói de presente que já esteja em alguma conta; teste de vagas não falha mais entre 0h e 3h; `/health` mostra `versao`, `testeFalhou` e `faltam`.
- **PUBLICADO (02/01/2027, 02h00, com "publica tudo que tem pra publicar" dele às 01h49; ele pediu antes para só publicar se fosse leve, e ficou igual ao que era):**
  - Mapa-múndi (`src/carta9.js`): todas as ilhas na mesma proporção (10 m = 1 m de carta), com a costa medida no próprio mapa. Serve à página do mapa, à rota do barco (`costeia9`) e ao pé das ilhas no fundo do mar (`fundo9.js`). Âncora desce ao lado da ilha onde o barco está.
  - Barco: navio 30% maior (`ESN9` em `navio9.js`), âncora sobe sozinha ao conduzir, catapulta segue navio em movimento e tem cena (`poseVoo9`), corrente quebra um mastro por salva (`mastros`), bala explosiva com fogo, balas grandes com impacto, atracar com a vida dele em até 75% e devagar (`atraca7`).
  - FALTA: testar com dois jogadores; fps no Acer dele; o servidor não se atualiza sozinho desde 01/01 17h50 (ver `server/deploy/auto-update.sh`).

## Lendas · 02/01/2027, 09h34 a 09h41 (portos, feras e Rei Pirata)
- [x] PRONTO, NÃO PUBLICADO (ramo `lendas-portos-feras`): `jogos3d/src/cais9.js`, no lugar do trapiche em todas as ilhas de barco. **Portos** (foto dele, 09h34: "muito básicos, não tem nada de estilização de porto"): porto de verdade em todas as ilhas, cada um no estilo da sua terra.
- [x] PRONTO, NÃO PUBLICADO (mesmo ramo): corpo novo (`esculpe_500.py`), armadura, chifres e halo (`gala9.js`), chegada do céu, rugido com som e aviso ao chegar no 500. Sem gastar Meshy. FALTA testar com dois jogadores e o fps no Acer dele. **Feras do nível 500** (lobo, pantera, corvo): "têm que ser feras". Quem vê tem que pensar "olha o que eu ganhei no 500", e não um bichinho andando do lado.
- [ ] **Masmorra do Rei Pirata, na ilha dos piratas** (09h41):
  - Para chegar na masmorra, passar por um caminho cheio de bichos muito fortes: cão do inferno (Hellhound), brutamontes blindado (Juggernaut) e outros novos do mesmo porte.
  - **Ilha do Rei Pirata é de NÍVEL 750** (corrigido por ele às 09h41; antes tinha dito 500). Missão só em equipe: mínimo de 3 pessoas, máximo de uma de cada profissão.
  - No fim, cada profissão tem o seu baú e ESCOLHE UM item: manto, armadura, arma, elmo, bota, escudo ou livro.
  - O item é especial, para levar na última caçada e matar o último chefe. Nível do item: a decidir; com a ilha no 750, a proposta é o item também ser de 750.
- [ ] **Rainha Afogada no nível 1000** (09h41): ela protege o portal. É enfrentada, mas NÃO morre: depois da luta passa um vídeo em que o jogador consegue libertar ela. (Vídeo sempre com som.)
- [x] Azrakar 900 e Rainha 1000 prontos no mesmo ramo (`NV_CHEFAO` em classes.js); é o MÍNIMO, acima disso entra. Falta o Rei Pirata (750), que entra junto com a masmorra dele. **Nível obrigatório para entrar** (09h41 e 09h43): Rei Pirata 750, último chefe da Ilha dos Demônios 900, Rainha Afogada 1000. Sem o nível, a porta não abre, mesmo com a equipe.

## Lendas · 02/01/2027, 11h17
- [ ] **Item do Rei Pirata**: aprovado como o Claude propôs, já no nível 750.
- [ ] **Ilha dos Demônios**: criaturas de nível 900 para cima, já nas primeiras masmorras.
- [x] Gostou das feras novas do 500.
- [ ] **Poderes ligados à fera**: o poder de cada um tem que ter a ver com a fera dele.
- [ ] **Aura (ki)**: no MAR continua a que envolve o corpo. Na TERRA (11h18): energia subindo para o céu em chamas, e energia que entra do céu e sobe no herói. Nada de bolha.
- [ ] **FUSÃO com a fera** (11h19): a fera e o herói se fundem, com animação dos dois se juntando. Por um tempo o herói fica transformado: com o lobo, garras, peitoral grande, "meio que um lobisomem"; com a águia, asas. Ele continua com os poderes DELE, de perto e de longe, só que mais fortes e com a aura da criatura. Criar também a **águia** como fera (pensada para o druida). Ele pediu ideias nossas para as outras.
- [ ] **Guardar a fera** (11h19): opção rápida de mandar a fera embora e chamar de volta; ninguém precisa andar com o avatar o tempo todo.
- [ ] **Regra da masmorra** (11h20): em equipe, a fera não entra andando do lado; o herói só se transforma (fusão). Sozinho, a fera pode entrar e ajudar a caçar.
- [ ] **Chefes do final** (11h21): a luta contra eles tem que durar uns 5 minutos, em equipe (Rei Pirata, Azrakar e Rainha Afogada).
- [ ] **Fera por CLASSE, não por raça** (11h24, depois de falar em mestiços e pequeninos): Druida = águia; Ladrão = pantera; Necromante = corvo; lobo = Arqueiro (escolha do Claude, ele pode trocar). Faltam as feras de Guerreiro, Mago, Paladino, Assassino e Monge; até lá essas classes escolhem entre as quatro. Druida que já tinha o lobo fica com ele e ganha a águia.
- [ ] **Sem o símbolo grande nas costas das feras** (11h28, "ficou feio"): lua pequena voando ao lado do lobo, caveira voando ao lado do corvo e uma parte feral, braba, na pantera.
- [ ] **Macaco** = fera do Monge (11h32).
- [x] (no teste, não publicado) **Rei Macaco** (11h33): macaco forte, rei, da mitologia (Monge).
- [x] (no teste, não publicado) **Leão = fera do Guerreiro** (11h34): ele gostou do leão que aparece grandão no poder do druida.
- [x] (no teste, não publicado) **Cervo = fera do Paladino** (11h34): aproveitar só a BASE do cervo da montaria; tem que ficar diferente dela.
- [x] (no teste, não publicado) **Necromante: trocar o corvo pelo morcego** (11h36). Quem tem o corvo passa a ter o morcego.
- [x] (no teste, não publicado) **Escorpião = fera do Assassino** (11h35), com a cauda de ferrão na fusão.
- [ ] Mago: falta ele escolher (sugeri a cobra de gelo e raio).
- [x] (no teste, não publicado) **Coruja = fera do Mago** (11h37: "uma criatura que representa a sabedoria"; sugeri a coruja).
  - A coruja tem que ser TOP: grande, brava, de dar medo. Nada de "corujinha de criança" (11h37).

## Lendas · 02/01/2027, 11h50 — Montanhas dos anões: "cavaram fundo demais"
- [ ] **Missão do despertar da aura (nível 500)**: a aura só desperta depois dela. Fica embaixo de todas as montanhas dos anões.
- [ ] **Minas grandes**: muitas cavernas de exploração, com áreas de caça no caminho, até o ponto mais fundo onde ele está.
- [ ] **Minérios**: comércio de minérios bons nos anões; as criaturas de lá (e pedras da mina) soltam minério.
- [ ] **Forja dos anões**: encantamentos e equipamentos com os minérios. Depois ligar com o encantamento que já existe nas lojas (bolar a lógica).
- [ ] **O último demônio, primeira aparição**: escondido no fundo da Terra. É uma batalha que não termina: ao perder METADE da vida ele some, porque o plano dele está pela metade e ele não tem toda a força.
- [ ] **Ele volta no fim do jogo**, em outra forma, mais forte e mais poderoso.
- [ ] **Cidade no fundo da Terra** (11h50): lugar vivo dentro da montanha, com ar entrando por frestas, plantação e habitat natural cultivado pelos anões; uma cidade comprida, com várias áreas de caça em volta (do tamanho quase de uma ilha).
- [ ] **Cachoeiras** (11h51): na cidade do fundo da Terra, nos cânions e nas florestas.
- [ ] **Dragão do tesouro** (11h52): dragão louco por ouro, deitado em cima do tesouro dos anões, nas minas (ver se já está na história).
  - Ligação com o item 21 (dragão de armadura de ouro, sela antiga, Montador de Dragões). Ideia minha, falta ele aprovar: o dragão guarda a passagem para o demônio.
- [ ] **Ordem da descida** (11h52, palavras dele): dragão do tesouro → mais caçada, mais fundo → a prévia do demônio final → ao tirar metade da vida, **cena dele indo embora** (com som): ele se teletransporta e deixa a mensagem aos heróis de que vai voltar → o herói conquista a **missão do seu elemento espiritual** (a aura desperta).
  - **Por que a aura desperta** (11h53, correção dele): foi a CORAGEM dos guerreiros que liberou a aura espiritual. Não foi a energia do demônio.
  - Ele aprovou a cena ("linda história", 11h54): o demônio espera que fujam, ninguém recua, a aura acende em cada um na cor do elemento, e por isso ele vai embora.

## Lendas · 02/01/2027, 11h55 — Item à escolha no último chefe de cada ilha
- [ ] **O último chefe de CADA ilha dá um item à escolha, da profissão de quem venceu** (mesmo esquema do baú do Rei Pirata).
- [ ] **A força do item é a da ILHA, nunca a do nível do jogador**: nível 1000 numa ilha fraca ganha item de ilha fraca. Vai em sequência, ilha por ilha.
- [ ] Ideia minha, falta ele aprovar: a escolha vale na primeira vitória de cada herói em cada ilha; depois, só chance de cair.
- [ ] **Ilha completa + chefe uma vez por dia** (11h55): venceu e escolheu o item, a ilha fica marcada como completa para aquele herói; depois ele pode refazer esse último chefe UMA vez por dia. (Entendi: escolha na primeira vez, sorte nas repetições.)
  - O limite de uma vez por dia é SÓ do último chefe da ilha, porque é ele que dá o prêmio (11h56). Os outros chefes e masmorras ficam livres.
- [ ] **O item do último chefe é só dele** (11h56): equilibrar as outras masmorras para não darem o mesmo item.
- [ ] **Chance de cair junto um item de OUTRA profissão** (11h56): para vender e trocar com a equipe e no mercado. Proposta minha: 15%, mostrada na tela; o item escolhido fica preso ao herói, o de outra profissão pode ser vendido.
  - **Aprovado por ele (11h57)**: 15% de item de outra profissão; item escolhido preso ao herói; escolha só na primeira vez; outros chefes livres.
  - **Destino dos itens (11h57)**: da PRÓPRIA profissão (repetido) → vende para o vendedor do jogo (NPC), que paga bem; de OUTRA profissão → vende no mercado dos jogadores.
- [ ] **Nível mínimo para usar os itens** (11h58): o item do chefe de cada ilha pede o nível daquela ilha para vestir.
  - Hoje NÃO existe essa trava: qualquer nível veste qualquer item da profissão (`serve` em lendas.js só olha a classe). Cuidar de quem já está vestindo item acima do nível: não tirar do corpo.
- [ ] Antes de publicar: juntar a versão que outra conversa pôs no ar às 11h26 de 02/01 (main 7ddd3026).

- [ ] **Dedos nas armas** (02/01, 12h05): arrumar certinho a forma de cada herói pegar na arma, dedo por dedo.
- [ ] (12h06) Ele MANDOU juntar as duas versões e publicar; onde bater, vale o pedido mais recente dele.

## Pedidos do Evandro em 02/01/2027, de manhã (09h19 a 09h29)
1. Servidor não atualizava (testes caíam por lentidão). EM OBRA.
2. Aura: volta em 5 minutos; não pode secar a mana; no Druida é sustento para caçada difícil. Poderes 1 a 4 com duração de verdade e uma coisa massa para cada herói.
3. Espíritos no jeito do urso gigante: lobo (Druida), pantera (Ladrão), corvo (Necromante).
4. Masmorra: na porta e para todo convidado, mostrar fraqueza das criaturas e a proteção a usar; cada um escolhe o estilo de ataque e entra com ele travado por 15 minutos.
5. Mapa no cais ou no barco: abrir o mar inteiro, com áreas de caça, bichos de cada lugar e rota até lá.
6. Ilhotas do mar precisam de motivo: piratas, vikings, criaturas diferentes, morro para subir até o topo, loot.
7. Barco viking contra nós no mar, além do pirata.
8. Ilha escondida do Rei dos Piratas (era casado com a Rainha Afogada): esconde a arma que faz o último chefão sangrar mais. História por nossa conta.

9. Cidade portuária onde ficam os navios dos jogadores: não mostrar centenas, e sim um mostruário com os 10 navios de guerra das 10 equipes que chegaram mais longe, os melhores mais à mostra, com ranking.
   A cidade portuária (9) é a Cidade dos Vikings: o povo dos humanos que desbrava terras pelos mares (09h31).

### Pacote da manhã de 02/01/2027 (PUBLICADO com o sim do Evandro às 11h26, versão 1abc7b368f)
- Servidor: conserto dos testes que caíam, no ar (e2d4e7a1), conferido em /health.
- Aura: dura 90 s, volta em 5 min no relógio de verdade, não gasta mana por segundo, poder custa 3%. Quatro poderes longos para cada uma das nove profissões; o terceiro é sempre o de sustento.
- Lobo, pantera e corvo de pé e armados, no jeito do urso gigante (guiag9.js), também nos poderes.
- Masmorra: fraquezas, resistências, proteção e estilo de ataque na porta e para a equipe chamada; estilo travado por 15 min.
- Mapa do mar: abre no cais, no barco e no Porto das Marés; 24+ pontos de caça com nível e bichos, rota e descida.
- Falta testar com dois jogadores: botão "Estou pronto" e convite para descer junto.
- Seguem na fila: ilhotas com motivo, barcos vikings, ilha do Rei dos Piratas, Cidade dos Vikings com os 10 navios.
- (12h09) Ele pediu conversas separadas: "Realyz", "Lendas" e "Sky Radios". Catálogos em documentos do Claude: Lendas https://claude.ai/artifact/CtDPkEkNvtCRnvHxLdtXXV · Realyz https://claude.ai/artifact/NHGLf1V8mqJS9NMHGjPURd · Sky Radios https://claude.ai/artifact/9MJY5iQq7n4youJEzmDr8c
