// Termo de adesão do Realyz. Aceito no primeiro acesso (cadastro). Quando o texto mudar, a versão muda,
// e quem já aceitou é convidado a aceitar de novo.
export const TERMO_ADESAO_VERSAO = '2026-12-adesao-v28';

// Itens 1 a 13 tratam da conta e da biometria; 14 em diante, das regras de cada serviço, das taxas,
// da Lotus e do conteúdo. Texto a ser revisado por advogado antes do lançamento oficial.
export const TERMO_ADESAO = {
  versao: TERMO_ADESAO_VERSAO,
  titulo: 'Termo de Adesão ao aplicativo Realyz',
  atualizado: '19 de dezembro de 2026',
  itens: [
    {
      titulo: '1. Objeto',
      texto: 'Este termo regula o uso do aplicativo Realyz, plataforma que reúne rede social, compras, comida, serviços, corridas e entregas, negócios, transmissões, encontros (Date), documentos e acesso a serviços públicos. Ao criar sua conta, você declara ter lido este termo e concordar com as condições aqui descritas. Algumas áreas têm termos próprios, que complementam este (por exemplo, os Termos do Encontros e o Termo da Empresa Prestadora).',
    },
    {
      titulo: '2. Quem pode usar, cadastro e identidade',
      texto: 'O Realyz é só para maiores de 18 anos. Não aceitamos cadastro de menores, e contas de menores encontradas são encerradas. A conta de pessoa pode ser criada com nome, e-mail e senha, ou com a sua conta Google; neste caso, o Realyz recebe do Google só o seu nome, o e-mail confirmado e a foto, e nunca a sua senha do Google. Enquanto o cadastro não está completo, a conta fica no modo visitante: você navega, segue pessoas, publica e conversa, mas não compra, não contrata, não presta serviço e não mexe com dinheiro. Para liberar essas funções, é preciso completar o cadastro com dados verdadeiros (CPF, data de nascimento e celular com DDD) e fazer a biometria (item 3), que confirma que é você com a foto do rosto e de um documento. Contas sem biometria podem navegar por até 7 dias a partir do cadastro; depois desse prazo, o acesso fica bloqueado até a biometria ser feita. O endereço só é pedido quando o pedido precisa de entrega. Empresas se cadastram com o CNPJ, e a biometria é feita pelo titular. A conta é pessoal e intransferível: uma pessoa, uma conta, e o CPF informado não pode ser trocado depois. Seus dados são guardados e tratados conforme a LGPD e o Marco Civil da Internet (itens 8, 9 e 12). Você é responsável pelo sigilo de sua senha e pelas atividades realizadas com sua conta.',
    },
    {
      titulo: '3. Reconhecimento facial',
      texto: 'O Realyz utiliza reconhecimento facial para confirmar que é você quem está usando a conta em situações que exigem maior segurança. Essa verificação ocorre nas seguintes situações: (a) no cadastro biométrico, com a foto do rosto e a foto de um documento de identidade válido; (b) quando um aparelho novo é vinculado à sua conta; (c) ao aceitar ou finalizar um serviço prestado pelo aplicativo; (d) ao realizar vendas e confirmar pedidos, quando você é lojista; (e) ao solicitar saques; e (f) a cada 6 horas, enquanto você estiver disponível para corridas e entregas.',
    },
    {
      titulo: '4. Como os dados biométricos são tratados',
      texto: 'As imagens do rosto são convertidas em um código matemático criptografado, que não permite reconstruir a sua fotografia. As fotos são usadas apenas no momento da verificação e são apagadas logo após a análise, salvo quando a equipe precisar revisar um cadastro, situação em que são apagadas ao fim da revisão. Os dados biométricos são sensíveis e são tratados com base no consentimento específico que você dá ao aceitar o cadastro, nos termos da Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018).',
    },
    {
      titulo: '5. Voz do dono (Lotus por voz)',
      texto: 'Se você ativar a Lotus por voz, gravamos algumas frases curtas para que ela reconheça a sua voz. A partir delas é criado um código da voz (impressão de voz), guardado de forma criptografada só no seu celular. Ele serve apenas para que, quando você abrir a Lotus pela voz, ela atenda somente você. As gravações não são enviadas a ninguém e não são usadas para outra finalidade. A impressão de voz é um dado biométrico: você pode apagá-la a qualquer momento nas configurações da Lotus. Quando a Lotus é aberta pelo botão, qualquer voz pode falar com ela, mas ela nunca escuta a própria voz. O cadastro da voz é opcional, mas é ele que libera a confirmação por voz. No cadastro você escolhe como a Lotus vai chamar você (senhor, senhora, doutor, doutora, pelo nome ou por um apelido) e cadastra uma pergunta de segurança (por exemplo, "Qual a sua cor preferida?") com duas respostas gravadas pela sua voz: a resposta que libera e a resposta de segurança (item 18). A confirmação por voz tem duas perguntas: na primeira ("Você confirma?"), você responde "sim, confirmo" com a voz do titular; na segunda, a Lotus faz a sua pergunta de segurança, e só a resposta que libera conclui a compra, contratação, agendamento ou pagamento. A mesma pergunta de segurança é feita, depois da biometria, quando você assina um contrato pelo Realyz; a assinatura feita com a resposta de segurança fica marcada como feita sob coação e não tem validade. Contratos, compras e contratações acima de R$ 1.000 exigem, além disso, a biometria facial; para assinar contratos acima desse valor, é obrigatório ter a voz do dono e a pergunta de segurança cadastradas. Qualquer outra resposta não confirma nada. A pergunta e as respostas só são usadas no momento da confirmação e ficam guardadas só no seu celular, de forma criptografada. Sem o cadastro, ou em celulares que não permitem conferir a voz, toda confirmação é feita pelo botão na tela.',
    },
    {
      titulo: '6. Documentos aceitos',
      texto: 'São aceitos documentos de identidade válidos: RG, Carteira Nacional de Habilitação, suas versões digitais oficiais e carteiras de classe profissional, como as de conselhos profissionais e de brigadistas. O documento deve estar dentro do prazo de validade e ter sido emitido há no máximo 10 anos. Documentos vencidos ou fora desses critérios não são aceitos.',
    },
    {
      titulo: '7. Consentimento e revogação',
      texto: 'Você pode retirar seu consentimento para o uso biométrico a qualquer momento, pelo Perfil, em "Gerenciar biometria facial", e apagar a voz do dono nas configurações da Lotus. Nesse caso, o código biométrico e as fotos eventualmente guardadas são apagados. Algumas funções que dependem da verificação, como prestar serviços, receber pagamentos e sacar, deixam de estar disponíveis enquanto a verificação não for feita novamente.',
    },
    {
      titulo: '8. Guarda e segurança',
      texto: 'Mantemos registros das verificações e das decisões tomadas, para segurança e para atender a obrigações legais, pelo prazo previsto em lei. Adotamos medidas técnicas e administrativas para proteger seus dados, como criptografia, controle de acesso e cópias de segurança. Nenhum sistema é totalmente isento de riscos, e comunicaremos incidentes relevantes na forma da lei.',
    },
    {
      titulo: '9. Seus direitos',
      texto: 'Nos termos da LGPD, você pode solicitar a confirmação do tratamento, o acesso, a correção, a portabilidade e a eliminação dos seus dados, além de informações sobre o compartilhamento. As solicitações são feitas pelo aplicativo ou pelo canal de suporte do Realyz. Você pode excluir a sua conta a qualquer momento pelo Perfil, em Privacidade e dados (item 12). Os seus dados não são vendidos.',
    },
    {
      titulo: '10. Uso adequado',
      texto: 'O Realyz deve ser usado de forma respeitosa e lícita. Não é permitido criar contas falsas, usar o rosto, a voz ou a identidade de terceiros, burlar a verificação facial, combinar pagamento por fora do aplicativo para fugir das regras, ou publicar conteúdo que viole a lei, este termo ou os direitos de outras pessoas. Contas que descumprirem estas regras podem ser advertidas, suspensas ou encerradas, conforme a gravidade.',
    },
    {
      titulo: '11. Alterações e atualização automática',
      texto: 'Este termo pode ser atualizado. Quando houver mudança relevante, você será convidado a ler e aceitar a nova versão antes de continuar usando o aplicativo ou as funções afetadas. Atualização automática do aplicativo: para manter a segurança e o bom funcionamento, o Realyz se atualiza sozinho. Ao abrir o aplicativo com internet, ele confere se há versão nova, baixa e instala por cima da atual, mostrando apenas uma barra de avanço, sem pedir confirmação a cada vez. A atualização não apaga a sua conta nem os seus dados. A conferência acontece logo na abertura, antes da entrada na conta, mesmo que você ainda não tenha entrado: havendo versão nova, ela é instalada primeiro e, depois, o aplicativo segue para a tela de entrada. Sem versão nova ou sem internet, o aplicativo abre normalmente. O download usa a internet do aparelho (Wi-Fi ou dados móveis), e o sistema do celular pode pedir, uma única vez, a permissão para o Realyz instalar as próprias atualizações (\"Permitir desta fonte\" ou \"Instalar apps desconhecidos\"). Se a instalação automática não for aceita pelo aparelho, o Realyz abre a tela de instalação do próprio Android, e basta tocar em \"Atualizar\". Ao aceitar este termo, você concorda com a atualização automática; quem não quiser mais recebê-la pode desligar essa permissão nas configurações do aparelho ou desinstalar o aplicativo, ciente de que versões antigas podem deixar de funcionar. A versão e a data do seu aceite ficam registradas na sua conta.',
    },
    {
      titulo: '11-A. Permissões do aparelho',
      texto: 'Para funcionar, o Realyz pede ao sistema do celular as permissões abaixo, sempre explicando para que servem. Cada uma pode ser negada ou desligada a qualquer momento nas configurações do aparelho; a função que depende dela deixa de funcionar, e o resto do aplicativo continua. (a) Câmera: reconhecimento facial (cadastro, aparelho novo e confirmações), fotos e vídeos que você publica, registros, chamadas de vídeo e transmissões. (b) Microfone: comandos de voz da Lotus, chamadas, transmissões e salas de voz; o microfone só é usado com o aplicativo aberto. (c) Biometria do aparelho (digital ou rosto do celular): confirmar que é você antes de compras, contratações e saques; a digital fica no celular e não é enviada ao Realyz. (d) Localização (GPS): mostrar prestadores, lojas e motoristas perto de você, acompanhar entregas e corridas e enviar sua posição no socorro (SOS); prestadores e motoristas compartilham a posição só enquanto estão disponíveis ou em atendimento. (e) Notificações: avisos de mensagens, pedidos, chamados, pagamentos, presentes, transmissões e shows, inclusive com o aplicativo fechado; para isso, o código do aparelho no serviço de notificações do Google (Firebase Cloud Messaging) fica guardado na sua conta e é apagado quando você sai dela. (f) Ligações: chamar o SAMU, os Bombeiros, a polícia e os contatos de socorro direto pelo aplicativo, só quando você toca para ligar. (g) Instalar atualizações: permitir que o Realyz instale as próprias versões novas, conforme o item 11. (h) Compartilhar a tela e serviço em primeiro plano: transmitir a tela nas transmissões e salas, e manter o player e a transmissão funcionando com o aplicativo minimizado, com um aviso fixo enquanto estiver ativo. (i) Internet: necessária para todas as funções que usam o servidor do Realyz.',
    },
    {
      titulo: '12. Prazos de guarda e suporte',
      texto: 'As fotos usadas na verificação são apagadas logo após a análise. Revisões que ficam paradas por mais de 30 dias são recusadas e as fotos apagadas. Os registros de auditoria, que não contêm imagens, são mantidos por até 5 anos, pelo prazo de segurança e das obrigações legais. Os registros de acesso ao aplicativo (data, hora e endereço IP) são mantidos por 6 meses, sob sigilo, como exige o Marco Civil da Internet (Lei 12.965/2014), e só são entregues a terceiros por ordem judicial. Exclusão da conta: você pede pelo Perfil, com a sua senha, e tem 30 dias para desistir (basta entrar de novo). Antes de excluir, é preciso sacar o saldo da carteira e concluir os pedidos em andamento; créditos de presente e pontos não sacáveis são perdidos. Passados os 30 dias, a conta é apagada: fotos, posts, Registros, biometria, amizades e dados pessoais. As mensagens que você enviou continuam na conversa de quem as recebeu, com o nome "Conta excluída" e sem fotos e vídeos. Ficam guardados apenas os dados que a lei obriga: os registros de acesso, pelo prazo acima, e, se houve compra, venda ou movimentação na carteira, o nome, o CPF ou CNPJ e o e-mail, separados e só para fins fiscais, por 5 anos. Ordem judicial, pedido de autoridade competente ou denúncia em apuração podem suspender a exclusão e a limpeza de dados pelo prazo necessário. Para exercer seus direitos ou tirar dúvidas, use o canal de suporte do aplicativo. Respondemos no prazo previsto na LGPD.',
    },
    {
      titulo: '13. Disputas, reembolso e avaliações',
      texto: 'Problemas com um serviço ou uma compra devem ser comunicados pelo chat do pedido ou pelo suporte. Quando houver cobrança indevida, cancelamento ou serviço não prestado, o Realyz analisa a situação com as partes e os registros do atendimento (chat, GPS, QR Code da entrega, fotos e verificações), e pode determinar o reembolso. Avaliações devem refletir a experiência real; avaliações falsas ou ofensivas podem ser removidas. Seus direitos como consumidor, previstos no Código de Defesa do Consumidor, não são reduzidos por este termo.',
    },
    {
      titulo: '14. O papel do Realyz',
      texto: 'O Realyz é a plataforma que aproxima clientes, lojas, prestadores, motoristas, entregadores, criadores e pessoas. Os produtos são vendidos pelas lojas e os serviços são prestados pelos profissionais e empresas cadastrados, que respondem pelo que oferecem. O Realyz verifica a identidade de todos, guarda o pagamento até a confirmação, oferece a Garantia Realyz e analisa as reclamações, na forma deste termo e da lei.',
    },
    {
      titulo: '15. Garantia Realyz e taxa de proteção',
      texto: 'Nas compras e serviços pagos pelo aplicativo, o pagamento fica retido e só é liberado a quem vendeu ou prestou o serviço depois que você confirma o recebimento (na entrega, pelo QR Code). Depois de confirmar, você ainda tem 7 dias para abrir um caso. O Realyz responde em até 48 horas. Se der razão a você, o valor volta para a sua carteira. A garantia vale só para o que foi pago pelo Realyz: não pague por fora. Nos pedidos de produtos (Loja e Comida) é cobrada uma taxa de proteção fixa de R$ 0,99 por pedido, que custeia a garantia, a verificação por biometria e a segurança contra golpes, mostrada antes do pagamento. Quem tem o Score Realyz Diamante não paga essa taxa.',
    },
    {
      titulo: '16. Taxas do Realyz',
      texto: 'Todas as taxas são mostradas antes de você confirmar. (a) Pedidos de lojas: 10% sobre o valor de cada venda, na Loja e na Comida, pagos pela loja, já com o pagamento online incluído; o cliente não paga a mais por isso. (b) Taxa de proteção: R$ 0,99 por pedido de produtos, paga pelo cliente, com o mesmo valor a qualquer hora. (c) Contratação de serviços: o prestador define a taxa de visita e o Realyz fica com 15% dela; o valor final do serviço é combinado entre cliente e prestador. (d) Corridas e entregas: o Realyz fica com 18% do valor da corrida. (e) Presentes: 10% do valor do presente. (f) Ingressos: 8% do valor de cada ingresso, no mínimo R$ 1,99, pagos pelo produtor, que pode repassar ao comprador. (g) Plano da loja: R$ 49,90 por mês ou plano anual por 75% do valor de doze mensalidades (R$ 449,10); a contratação só é pedida quando a loja aceita o primeiro pedido pelo Realyz, e o primeiro mês é gratuito. (h) Saque de presentes, conforme o item 21. (i) Boosts, anúncios e a assinatura Date+, pelo preço mostrado na tela. (j) Serviços prestados pelo governo (SUS, UPAs, UBSs, hospitais públicos, SAMU, Bombeiros, Defesa Civil e polícia) não têm nenhuma taxa do Realyz. (k) Negócios fechados pelo atendimento do Realyz (Clientes/CRM): quando uma loja, um prestador, um professor ou um atendimento online marca o negócio como fechado, o fechamento fica registrado e o Realyz recebe a sua taxa sobre o valor fechado, a mesma do tipo de negócio (10% para lojas; a taxa de serviço para serviços, aulas e atendimento online). Imóveis e veículos pagam por plano ou por conversa liberada, sem taxa no fechamento. (l) Contratação de artistas: o Realyz fica com 10% do cachê, descontados do artista, só quando o show acontece; o deslocamento vai inteiro para o artista e quem contrata não paga taxa. O pagamento fica retido até o show, e quem contratou pode cancelar com estorno total até 7 dias antes da data. (m) Rota inteligente: quando o entregador aceita uma entrega que o Realyz encaixou no mesmo caminho de outra que ele já está levando, o Realyz fica com 25% dessa entrega extra (no lugar dos 18%); o valor e quanto ele recebe aparecem antes de aceitar. (n) Fretes de empresas para transportadoras: o Realyz fica com 10% do frete, descontados da transportadora; o valor fica retido e só é liberado quando o destino confirma com o código de entrega. (o) Vendas entre empresas (ofertas de fornecedores): o Realyz fica com 5% da venda, pagos pelo fornecedor; o comprador paga pelo Realyz e o valor fica retido até ele confirmar que recebeu. (p) Doações para ONGs: o Realyz não cobra taxa. O Realyz pode rever as taxas; a mudança vale só para o que for contratado depois do aviso.',
    },
    {
      titulo: '17. Preços das corridas e faixa justa dos serviços',
      texto: 'O preço da corrida é calculado antes de você pedir, pela distância, pelo tempo estimado e pela tarifa da categoria. Em horários de muita procura pode haver um acréscimo dinâmico, sempre limitado a 1,5 vez o preço normal e sempre mostrado antes da confirmação. Para visitas, consultas e atendimentos por vídeo, o Realyz mantém uma faixa de preço justo de referência e avisa quando um valor está muito acima ou muito abaixo dela, para proteger clientes e profissionais.',
    },
    {
      titulo: '18. Espera, não comparecimento, chave de segurança e resposta de segurança',
      texto: 'Quando o motorista chega ao local de embarque, começa a contagem de espera. Se o passageiro não aparecer em até 10 minutos, a corrida é encerrada, o motorista recebe pela espera e o passageiro perde a corrida, sem reembolso desse valor. Motoristas e entregadores podem cadastrar uma chave de segurança secreta: ao dizer "Lotus" seguido dessa chave, o aplicativo aciona um alerta de emergência com a localização para a equipe de segurança do Realyz e para as autoridades (Polícia Militar / Brigada Militar, 190). Clientes que cadastraram a voz do dono também têm a resposta de segurança: se forem obrigados a comprar, contratar ou pagar (assalto, sequestro, abordagem), ao dar a resposta de segurança na segunda pergunta da confirmação, a Lotus mostra na tela que deu tudo certo, mas a operação não é feita e nenhum valor é cobrado. Para você saber o que aconteceu, a frase final muda: na confirmação de verdade ela diz "Contrato finalizado com sucesso" (ou "Compra finalizada com sucesso"); com a resposta de segurança, ela diz "Contrato confirmado com sucesso, parabéns" (ou "Compra confirmada com sucesso, parabéns"); em silêncio, o aplicativo envia o alerta com a localização do GPS e o endereço aproximado para a equipe de segurança do Realyz e liga para o 190. Chamada falsa: se a polícia ou a equipe de segurança confirmar que um alerta foi falso (brincadeira, teste ou trote), a conta é bloqueada na hora, o acesso à plataforma é encerrado e o saldo fica retido durante a apuração, podendo ser usado para ressarcir os custos e prejuízos causados, na forma da lei. Comunicar falsamente um crime ou acionar a polícia sem motivo também é crime (artigos 340 do Código Penal e 41 da Lei de Contravenções Penais). Quem foi bloqueado pode pedir a revisão do caso pelo suporte.',
    },
    {
      titulo: '19. Gorjeta e avaliação',
      texto: 'Depois que um pedido, serviço ou corrida é concluído, ele fica na sua lista por 7 dias úteis. Nesse prazo você pode dar gorjeta, que vai inteira para quem atendeu, e avaliar, se ainda não tiver avaliado. Depois desse prazo, o pedido vai para o histórico.',
    },
    {
      titulo: '20. Pontos Realyz',
      texto: 'Os pontos que o Realyz dá de presente (por avaliar, assistir, comprar, participar de campanhas e outras ações) valem somente para compras e serviços dentro da plataforma, como boosts, assinaturas e descontos. Esses pontos nunca podem ser sacados nem convertidos em dinheiro, não têm valor fora do Realyz e podem ter prazo de validade, informado no aplicativo. Cada ponto vale R$ 0,01 nas compras dentro do Realyz.',
    },
    {
      titulo: '21. Presentes, transmissões e saque dos criadores',
      texto: 'Nas transmissões e publicações, as pessoas podem enviar presentes pagos aos criadores. Para receber presentes, o criador precisa ter o perfil de trabalho com CNPJ (MEI vale). O Realyz retém 10% de cada presente no envio e, no pagamento, o criador fica com 75% do valor que os fãs pagaram nos presentes. Pagamento mensal: o que o criador recebeu até o último dia do mês é pago automaticamente, sem precisar pedir, por Pix no dia 15 do mês seguinte; valores abaixo de R$ 50 acumulam para o mês seguinte. Saque antecipado: a partir de R$ 1.000 em presentes recebidos, o criador pode sacar na hora, perdendo 15% do que receberia (fica com 63,75% do valor pago pelos fãs). O Pix vai para a chave cadastrada pelo criador no próprio nome ou, se ele não cadastrar nenhuma, para o CNPJ do perfil de trabalho. Se o Pix não for concluído, o valor não fica com o Realyz: continua registrado em nome do criador e entra no pagamento seguinte. O saque antecipado exige verificação facial. Os créditos de transmissão também podem ser usados dentro do Realyz, como créditos de compra. Os pontos de bonificação da plataforma (por avaliar, comprar, assistir etc.) são diferentes: valem só para boosts e anúncios e nunca viram dinheiro. Presentes ligados a fraude, estorno ou conteúdo proibido podem ser bloqueados e não entram no pagamento. Indicação de produtos: quem indica um produto pelo botão de indicar ganha pontos de saque quando o pedido do indicado é entregue (2% do pedido, pagos pelo Realyz, e o bônus de indicação da loja, quando a loja oferece); esses pontos seguem as mesmas regras de pagamento dos presentes. No pagamento, são descontados os impostos devidos.',
    },
    {
      titulo: '22. Date (Encontros) e assinatura Date+',
      texto: 'O Date é uma área opcional, com termos próprios que você aceita ao entrar. Só participam maiores de 18 anos, verificados por biometria e com status disponível (solteiro, divorciado ou viúvo). A assinatura Date+ é oferecida nos planos semanal, mensal, semestral e anual, além de boosts avulsos, pelos preços mostrados na tela; pode ser paga com saldo ou com pontos. Assinar de novo soma os dias no fim da assinatura atual. Cancelar desliga só a renovação: o período já pago continua valendo até o fim. A chamada de vídeo do Date só existe entre pessoas que já deram match, só quando a outra pessoa está online e só para assinantes do Date+. Ela não toca nem faz som: chega como um convite discreto na tela, com as opções "Entrar agora" e "Recusar". Para entrar na chamada, também é preciso ser assinante.',
    },
    {
      titulo: '23. Contratos e assinatura eletrônica',
      texto: 'Pelo Realyz você pode gerar contratos simples (aluguel, compra e venda, prestação de serviço) e assiná-los eletronicamente, com identificação por biometria, data, hora e um código de verificação, na forma da Lei 14.063/2020. As duas partes recebem uma cópia igual. O conteúdo do contrato é de responsabilidade de quem o preenche e assina; o Realyz não presta assessoria jurídica. Para contratos que a lei exige registro em cartório ou assinatura com certificado digital ICP-Brasil, siga também essa exigência.',
    },
    {
      titulo: '24. Receitas e atendimentos de saúde',
      texto: 'Receitas e documentos de saúde só podem ser emitidos por profissionais com registro ativo e verificado (por exemplo, CRM, CRO ou CRMV), durante ou após um atendimento real, e somente dentro do que a sua formação permite. Hoje o Realyz gera a receita com identificação do profissional e do paciente; receitas que a lei exige assinar com certificado digital ICP-Brasil (como as de medicamentos controlados) só valem depois dessa assinatura, que será integrada ao aplicativo. O atendimento por vídeo segue as regras do conselho de cada profissão. Em emergência, ligue 192 (SAMU) ou 193 (Bombeiros).',
    },
    {
      titulo: '25. Serviços públicos e cartão do SUS',
      texto: 'Bombeiros, Defesa Civil, hospitais públicos, UPAs e UBSs podem ter perfil oficial no Realyz, com telefones, horários e informações publicadas pelos próprios órgãos. Você pode guardar no seu perfil o número do seu Cartão Nacional de Saúde (CNS) para pedir atendimento nas unidades que oferecem horários pelo Realyz. Esses dados ficam guardados com segurança no seu celular e são enviados apenas à unidade que você escolher, só para o agendamento. A integração com os sistemas oficiais do governo depende de convênio com os órgãos públicos. O Realyz não substitui os canais oficiais de emergência (190, 192, 193, 199).',
    },
    {
      titulo: '25-A. Lotus Denúncia e Lotus Emergência',
      texto: 'Ao dizer "Lotus, denúncia", você abre, de forma discreta, o pedido de socorro e de denúncia: (a) "estou em perigo agora", que envia na hora a sua localização à central de segurança do Realyz e mostra os botões para ligar para o 190 e para o Ligue 180; (b) a denúncia, que pode ser anônima, recebe um número de protocolo e é registrada na central de segurança do Realyz; e (c) orientações sobre a Lei Maria da Penha e a rede de apoio. Essa tela não fica no histórico da Lotus. A denúncia feita no Realyz não substitui o registro nos canais oficiais (190, Ligue 180, Disque 100 ou delegacia), que o aplicativo indica em seguida. Para pedir ajuda sem que ninguém perceba, diga as três palavras juntas: "Lotus, socorro", "Lotus, denúncia" ou "Lotus, emergência" seguido da sua resposta de segurança (item 5), por exemplo "Lotus, socorro, preto". A Lotus responde só "Certo.", não abre nenhuma tela e, em silêncio, envia a sua localização à central de segurança e liga para o 190 (ou para o SAMU, 192, na emergência). Ao dizer "Lotus, emergência", você abre a emergência médica, com ligação para o SAMU (192) e os Bombeiros (193), o envio da sua localização e os prontos-atendimentos mais próximos. A Lotus não dá diagnóstico nem substitui o atendimento médico. Quando houver convênio com os órgãos públicos, os pedidos poderão ser enviados direto ao profissional mais próximo (socorrista, ambulância ou policial). Policiais e demais servidores públicos (como socorristas do SAMU, bombeiros e agentes da Defesa Civil) podem se cadastrar com a carteira funcional e, se quiserem, ativar o recebimento desses alertas; eles não prestam serviço para o Realyz, não pagam taxa e não têm vínculo com a plataforma. Esses canais são só para situações reais: uso falso ou por brincadeira segue a regra de chamada falsa do item 18.',
    },
    {
      titulo: '25-B. Carteira profissional e servidores públicos',
      texto: 'Quem quiser se apresentar no Realyz com uma profissão regulamentada precisa cadastrar a carteira dela (por exemplo, OAB para advogados, CRM para médicos, carteira funcional para policiais e bombeiros), que é conferida pela equipe do Realyz antes de ser aprovada. Para isso o Realyz confere: (a) o registro no conselho, por consulta automática quando disponível (positivo ou negativo na hora) ou pela equipe; (b) se o nome no conselho e na carteira é o mesmo da conta; (c) se o rosto da foto da carteira é o mesmo do cadastro biométrico (a foto é comparada e descartada); e (d) para servidores públicos, o e-mail institucional do órgão, por código, ou a confirmação direta com o órgão. Usar profissão ou carteira falsa leva ao encerramento da conta e é crime. O cadastro é opcional. O profissional pode pedir sigilo: a profissão não aparece no perfil público e os atendimentos ficam registrados só dentro do Realyz; para servidores públicos, o sigilo vem ligado. Servidores públicos não prestam serviço para o Realyz e não têm vínculo com a plataforma; se escolherem atender alguém pelo Realyz, o atendimento é gratuito e sem taxa do Realyz. Depois de aprovado, o profissional pode ativar o recebimento de casos (denúncias, pedidos de socorro e emergências da sua área) para analisar e decidir se quer acompanhar. Nesses casos, o nome de quem pediu não é mostrado, a denúncia anônima continua anônima e a localização exata só aparece em perigo ou emergência. Enquanto não houver convênio com o governo, esse é um canal entre o profissional e o cliente, que não substitui os canais oficiais.',
    },
    {
      titulo: '25-C. Licitações e orçamentos para órgãos públicos',
      texto: 'Na área de Licitações, o Realyz mostra licitações abertas lidas do Portal Nacional de Contratações Públicas (PNCP) e recebe pedidos de orçamento de órgãos públicos e de entidades que usam verba pública (como caixas escolares), cadastrados e conferidos pelo Realyz. Ao prestar serviço ou fornecer pelo Realyz, e ao solicitar orçamentos como órgão, você aceita estas regras: (a) o orçamento é preenchido dentro do Realyz, com o CNPJ da sua empresa, uma vez por pedido, e não pode ser mudado depois de enviado; (b) a cada orçamento é somada a taxa da plataforma Realyz sobre o valor e o frete, de 5% sobre os primeiros R$ 40.000,00 e de 3% sobre o que passar disso, escrita no próprio orçamento; o valor que vale na pesquisa de preços é o total; (c) a taxa só é devida se o órgão escolher o seu orçamento e é paga por você, empresa escolhida, pela carteira Realyz, depois que o órgão aprova o relatório final do serviço; o órgão é avisado do pagamento e só então gera o QR Code de conclusão, que você lê no Realyz para encerrar o serviço; enquanto a taxa não for paga, o serviço fica em aberto e você não pode mandar novos orçamentos nem aceitar novos chamados no Realyz; o órgão não paga taxa ao Realyz; fechar com o órgão por fora um pedido recebido pelo Realyz não tira a taxa; (d) antes de começar o orçamento, o Realyz mostra os documentos que o órgão pede; você só envia com os documentos em dia na sua pasta de documentos e, ao enviar, autoriza o Realyz a entregar cópia deles somente a esse órgão, junto com o orçamento e a consolidação da pesquisa de preços; (e) você declara que o orçamento é seu, feito sem combinar preço com outras empresas, e que os documentos são verdadeiros: o Realyz mostra o código de autenticidade, mas não garante o documento, que é de responsabilidade da empresa; orçamento combinado ou documento falso levam ao encerramento da conta e podem ser crime; (f) os pedidos dos órgãos chegam a todos os prestadores e fornecedores da cidade ao mesmo tempo, com ou sem plano pago, e os valores ficam fechados até o prazo acabar; (g) o Realyz não substitui a publicação oficial das contratações nem o sistema do órgão nas licitações, em que a proposta é enviada pela própria empresa; e (h) o plano Licitante (aviso na hora de licitações em mais cidades) é opcional e renovado pela carteira, e pode ser cancelado quando quiser.',
    },
    {
      titulo: '26. A Lotus, assistente do Realyz',
      texto: 'A Lotus é a inteligência artificial do Realyz. Ela segue regras fixas: (a) nunca age sozinha: só responde quando é chamada e só faz o que você pediu, dentro dos serviços oferecidos pelo Realyz; (b) nunca contrata, agenda, compra ou chama um serviço sem a sua confirmação, pelo botão na tela ou, para quem cadastrou a voz do dono (item 5), respondendo as duas perguntas de confirmação com a própria voz; (c) nunca movimenta dinheiro sem a sua autorização: não paga, não transfere, não saca e não usa pontos sozinha; (d) nunca envia mensagens a ninguém por conta própria e nunca entra nas conversas entre pessoas; (e) nunca lê nem usa conversas privadas, chamadas, dados do Date, carteira ou pedidos de outras pessoas, e só aprende com o que é público no Realyz; (f) nunca interfere nas relações humanas: não incentiva brigas, traições, mentiras, discriminação, racismo ou qualquer conduta de mau caráter; e (g) nunca ajuda a publicar nudez, pornografia ou conteúdo sexual envolvendo crianças ou adolescentes. As respostas da Lotus são informativas, podem conter erros e não substituem a orientação de um profissional; confira antes de decidir.',
    },
    {
      titulo: '27. Regras de conteúdo nas áreas públicas',
      texto: 'Em publicações, registros, comentários, perfis, anúncios, lojas, fotos do Date e transmissões, não é permitido: (a) nudez ou partes íntimas à mostra, pornografia e conteúdo sexual explícito; roupa de banho (biquíni, maiô, sunga) é permitida; (b) qualquer conteúdo que envolva criança ou adolescente em situação sexual ou íntima, o que é crime e é comunicado às autoridades; (c) racismo, injúria racial, discriminação e discurso de ódio contra qualquer pessoa ou grupo; (d) violência, ameaça, assédio ou incentivo ao crime; (e) informação falsa que possa causar dano; e (f) golpes e venda de produtos ou serviços proibidos. Textos passam por moderação automática antes de serem publicados, e fotos e vídeos podem ser analisados por inteligência artificial e pela equipe. Conteúdo fora das regras é removido, e a conta pode ser suspensa ou encerrada.',
    },
    {
      titulo: '28. Ao vivo',
      texto: 'Nas transmissões ao vivo não é permitida nudez nem conteúdo sexual, mesmo que por poucos segundos. A transmissão pode ser interrompida na hora pela moderação, e o criador pode perder os presentes recebidos nela. Quem assiste pode denunciar a qualquer momento. As transmissões passam pelos servidores do Realyz apenas para chegar a quem está assistindo; gravações, quando houver, seguem os prazos informados no aplicativo.',
    },
    {
      titulo: '29. Conversas e chamadas privadas',
      texto: 'As conversas e chamadas privadas pertencem às pessoas que participam delas. O Realyz não usa o conteúdo das suas conversas para anúncios, não o mostra a outras pessoas e não o usa para treinar a Lotus. As chamadas de vídeo vão direto de um celular ao outro sempre que possível. Enquanto um chat ou uma chamada privada estiver aberto, o aplicativo bloqueia print e gravação de tela no Android. Entre adultos que concordam, a conversa pode ter conteúdo íntimo, inclusive mostrar o próprio corpo numa chamada ou enviar uma foto de si mesmo a quem quer recebê-la. Essa é uma escolha das duas pessoas: o Realyz não oferece esse tipo de conteúdo como serviço e não o promove. É proibido: (a) enviar conteúdo íntimo a quem não pediu ou não quer; (b) gravar, fotografar, guardar ou repassar a imagem íntima de outra pessoa sem a autorização dela, o que é crime (artigo 218-C do Código Penal); (c) usar conteúdo íntimo para chantagear ou ameaçar; e (d) qualquer conteúdo sexual com menores de 18 anos, ou cobrar por conteúdo sexual. Mesmo em conversas privadas, mensagens com racismo, ódio ou conteúdo sexual envolvendo menores são bloqueadas antes do envio. A equipe do Realyz só tem acesso a uma conversa quando um dos participantes a denuncia (apenas ao trecho denunciado) ou por ordem judicial. Guarda das conversas: as conversas particulares ficam guardadas enquanto as contas existirem, com limite de 500 MB de fotos e vídeos por conversa. Passado o limite, as duas pessoas são avisadas e têm 7 dias para salvar o que quiserem; depois, saem as fotos e vídeos mais antigos até a conversa voltar a 80% do limite, e o texto continua. Você pode salvar a conversa (no celular ou para enviar por e-mail) e limpar a conversa a qualquer momento: ela some só para você e, quando as duas pessoas limpam, sai do servidor. Os canais da Arena Gamer e do Hub de Negócios guardam até 2.000 mensagens cada e, todo dia 1º (horário de Brasília), apagam as mensagens dos meses anteriores; o aviso aparece a partir do dia 24, com a opção de salvar o canal.',
    },
    {
      titulo: '30. Denúncias e medidas',
      texto: 'Todo perfil, publicação, transmissão e conversa tem a opção de denunciar e bloquear. Quem denuncia não é identificado para a outra pessoa. As denúncias são analisadas pela equipe, que pode remover o conteúdo, advertir, suspender ou encerrar a conta. Casos de crime, especialmente envolvendo crianças e adolescentes, são preservados e comunicados às autoridades competentes, como determina a lei. Quem teve conteúdo removido pode pedir revisão pelo suporte.',
    },
    {
      titulo: '31. Foro',
      texto: 'Fica eleito o foro da comarca de domicílio do usuário consumidor, nos termos do Código de Defesa do Consumidor, para resolver questões decorrentes deste termo.',
    },
  ],
};

// Termo da empresa prestadora. A empresa aceita este termo antes de colocar qualquer colaborador para prestar serviço
// pelo Realyz. Quando o texto mudar, a versão muda.
export const TERMO_EMPRESA_VERSAO = '2026-11-empresa-v6';

export const TERMO_EMPRESA = {
  versao: TERMO_EMPRESA_VERSAO,
  titulo: 'Termo de Responsabilidade da Empresa Prestadora',
  atualizado: '29 de novembro de 2026',
  itens: [
    {
      titulo: '1. Objeto',
      texto: 'Este termo regula a participação de empresas prestadoras de serviço que colocam colaboradores para atender clientes pelo Realyz. Ao aceitá-lo, a empresa declara ter lido e concordar com as condições aqui descritas.',
    },
    {
      titulo: '2. Responsabilidade pelos colaboradores',
      texto: 'A empresa é responsável pelos serviços prestados por seus colaboradores em seu nome, durante o atendimento, inclusive por perda, extravio ou dano a bens do cliente, e pelos atos praticados nesse período. Essa responsabilidade é da empresa, e não do colaborador individualmente, nos termos da lei.',
    },
    {
      titulo: '3. Cadastro dos colaboradores',
      texto: 'A empresa cadastra cada colaborador com dados verdadeiros e vincula-o à sua estrutura. Só presta serviço pelo Realyz o colaborador cadastrado e vinculado à empresa. Isso vale também para os funcionários de atendimento (equipe do CRM): o perfil de cada um é criado pelo responsável da empresa, que escolhe a classe (função) e o que ele pode fazer, e só passa a atender depois de cadastrar a própria biometria. A empresa responde pelos atendimentos, propostas e fechamentos feitos pelos seus funcionários e deve desligar no Realyz quem deixar a empresa. A empresa pode liberar o painel dela para os funcionários que contratou: ela convida a conta pessoal de cada um pelo *usuário do Realyz, escolhe o setor, o que cada um pode fazer e se o fechamento de negócio é direto ou passa pela aprovação de um setor da empresa. O funcionário aceita o termo do funcionário e trabalha em nome da empresa, sem pagar plano ao Realyz (o uso está coberto por este termo e pelo plano da empresa). A biometria aprovada é obrigatória para todo funcionário, sem exceção. O vínculo de trabalho (contrato, salário, comissão e horário) é só entre a empresa e o funcionário: o Realyz fornece a ferramenta e não é empregador de ninguém. Tudo o que o funcionário faz pelo painel fica registrado com o nome dele, e a empresa pode tirar o acesso a qualquer momento.',
    },
    {
      titulo: '4. Verificação facial dos colaboradores',
      texto: 'O colaborador que recebe um mandado de serviço pelo Realyz aciona o aceite no próprio acesso e confirma sua identidade por verificação facial. Ao concluir o serviço, ele faz nova verificação facial para confirmar que executou aquele atendimento. Nas atividades de transporte, aplica-se também a verificação periódica prevista no termo de adesão. A empresa orienta seus colaboradores a cumprir essas verificações.',
    },
    {
      titulo: '5. Registro de horário e local',
      texto: 'O Realyz registra o horário e o local em que cada atendimento acontece, com a identificação do colaborador. Esses registros servem para a segurança dos clientes e para a apuração de ocorrências.',
    },
    {
      titulo: '6. Documentação habilitatória',
      texto: 'A empresa mantém vigentes os documentos exigidos para cada categoria de serviço, como CNPJ, CNH na categoria adequada e, para o transporte de passageiros, a autorização de atividade remunerada na CNH. Para empresas com sociedade, basta a apresentação do documento de um dos sócios titulares. A empresa comunica ao Realyz qualquer alteração nesses documentos.',
    },
    {
      titulo: '7. Ressarcimento e reparação',
      texto: 'Se o Realyz tiver que responder ou arcar com prejuízo causado por colaborador da empresa durante o atendimento, a empresa ressarcirá o valor, na medida da sua responsabilidade e nos termos da lei, sem prejuízo de outras medidas cabíveis.',
    },
    {
      titulo: '8. Uso de dados do cliente',
      texto: 'Os dados do cliente obtidos durante o atendimento são usados somente para a prestação do serviço e para as obrigações legais, com o cuidado previsto na LGPD.',
    },
    {
      titulo: '9. Suspensão',
      texto: 'O Realyz pode suspender temporariamente um colaborador, ou a própria empresa, quando houver descumprimento deste termo, verificação facial recusada ou documentação vencida, até a regularização.',
    },
    {
      titulo: '9-A. Atendimento direcionado e fechamentos',
      texto: 'O Realyz distribui os clientes que chamam a empresa entre os funcionários de atendimento, conforme as regras que a empresa escolher (origem do cliente, classe, disponibilidade). Cada atendimento guarda as mensagens, as etapas e a data de cada etapa. Quando a empresa marca um negócio como fechado, o fechamento fica registrado no Realyz com o valor e a taxa prevista no Termo de Adesão. A empresa não deve combinar fora do Realyz o pagamento de um negócio iniciado pela plataforma para evitar a taxa; se isso for constatado, o Realyz pode cobrar a taxa devida e aplicar as medidas da seção 9.',
    },
    {
      titulo: '10. Alterações',
      texto: 'Este termo pode ser atualizado. Quando houver mudança relevante, a empresa será convidada a ler e aceitar a nova versão antes de continuar atendendo pelo Realyz.',
    },
    {
      titulo: '11. Disputas e suporte',
      texto: 'Reclamações de clientes sobre os atendimentos são registradas no pedido e analisadas com a empresa, com base nos registros de horário, local e verificação. O Realyz pode orientar o reembolso e a empresa será comunicada para se manifestar. Dúvidas e solicitações podem ser enviadas pelo canal de suporte do aplicativo. Quando o reembolso da Garantia Realyz for aprovado, o valor devolvido ao cliente é descontado da venda da empresa (do saldo retido ou dos próximos repasses), e não do caixa do Realyz.',
    },
    {
      titulo: '12. Foro',
      texto: 'Fica eleito o foro da comarca de domicílio do consumidor, quando aplicável, ou o foro da sede do Realyz nas demais relações, para dirimir questões decorrentes deste termo.',
    },
  ],
};
