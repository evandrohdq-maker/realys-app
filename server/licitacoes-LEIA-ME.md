# Licitações, orçamentos para órgãos públicos, nota de ME/EPP e Bling (WeDrop)

Feito em 19/12/2026. Código pronto e testado (`server/test/licitacoes.test.js`).

## O que foi feito

| Parte | Onde | Como funciona |
| --- | --- | --- |
| Licitações abertas (governo) | `src/licitacoes.js` | O servidor lê o PNCP a cada 3 horas (RS, dispensas, pregões, concorrências e credenciamentos), guarda e filtra por cidade e palavra. Grátis: 1 cidade e resumo por dia. Plano Licitante R$ 29,90/mês (carteira): até 30 cidades ou o estado, aviso na hora e checklist de documentos |
| Pedidos de orçamento de órgãos | `src/orcamentosPublicos.js` | Órgão público ou caixa escolar cadastra o CNPJ (o admin libera), publica o pedido, todos os prestadores da cidade recebem juntos, cada empresa manda 1 orçamento com o próprio CNPJ, valores fechados até o prazo, alerta de sócio/endereço em comum, escolha com motivo, consolidação em PDF |
| Taxa (5% até R$ 40 mil, 3% acima) | mesmo arquivo (`taxaOrcamentoCents`) | 5% sobre os primeiros R$ 40 mil e 3% sobre o que passar (R$ 100 mil pagam R$ 3.800). Somada no orçamento e escrita nele. Paga pelo vencedor, pela carteira, depois que o órgão aprova o relatório. O órgão é avisado e só então gera o QR Code de conclusão (uso único, 24 h), que o prestador lê para encerrar. Sem a taxa paga, o serviço fica em aberto e o prestador não orça nem aceita chamados novos (lembrete diário) |
| Nota de serviço | `src/notaPrestador.js` | Agora vale para MEI **e** ME/EPP do Simples (com a alíquota do Simples e a inscrição municipal). Também emite a nota do orçamento público, no nome do órgão |
| Bling / WeDrop | `src/bling.js` | A loja liga o Bling (OAuth), os produtos entram no Shop (com margem opcional), o pedido pago vai para o Bling, o rastreio volta para o cliente. Relê preço e estoque a cada 2 h |
| Documentos e PDF | `src/orcamentosPublicos.js` | O órgão marca os documentos que quer. Antes de começar o orçamento, o prestador vê o que o órgão pede (em dia ou faltando) e a regra da taxa. Só envia com tudo em dia na pasta de documentos e autorizando o envio. Depois do prazo, o órgão baixa um PDF completo: pesquisa de preços, cada orçamento, os documentos e um QR Code de conferência (`/v/orc/CODIGO`) |
| Selo Gov | mesmo arquivo | Órgão liberado pelo Realyz ganha o selo **Gov verificado** (órgão público pela Receita) ou **Verba pública verificada** (caixa escolar, CPM) |
| Termo de adesão | `src/termos.js` (item 25-C, versão v28) | Regras dos orçamentos públicos, taxa (5% até R$ 40 mil, 3% acima), autorização dos documentos e declaração de que não houve combinação. Quem já aceitou é convidado a aceitar a versão nova |
| Conta de órgão público | `routes/auth.js` (kind `orgao`), `screens/orgao/OrgaoScreens.js` | O órgão cria a conta no **Cadastre-se › Órgão público** (CNPJ, responsável, cargo). Perfil próprio com foto, descrição, endereço no mapa, contatos oficiais e vitrine; abas Órgão, Solicitações, Eventos (ingressos e vendas da comunidade), Início e Perfil. Fica em análise até o admin liberar o selo |
| Telas no app | `src/components/Licitacoes.js`, `BlingLoja.js`, `screens/admin/AdminOrgaos.js` | Negócios: destaques **Startups** e **Licitações**. Painel do prestador (Trabalhar) e do fornecedor (Painel): botão **Licitações e orçamentos públicos**. Estoque da loja: cartão **Catálogo do Bling**. Admin: **Órgãos públicos para liberar** |

## Pagamento ao prestador (19/12/2026)

- No orçamento, o prestador informa a **chave Pix da conta da empresa** (CNPJ, e-mail, celular ou chave aleatória).
- Depois da escolha, o órgão vê na tela do pedido o nome, o CNPJ, a chave Pix e o valor, e **paga direto ao prestador**
  (botão de copiar a chave). O dinheiro do órgão não passa pelo Realyz, e o órgão não paga taxa.
- A taxa do Realyz é paga pelo prestador (carteira ou Pix, que entra na carteira). O resto do fluxo (relatório, taxa, QR) segue igual.

## O que você precisa fazer

### 1. Licitações do governo (nada a pagar)
- Nada. A API do PNCP é pública. Depois de atualizar o servidor, as licitações aparecem em até 3 horas
  (ou rode na hora: `POST /admin/licitacoes/atualizar` com a conta admin).
- Para ler outros estados além do RS: `LICITACOES_UFS=RS,SC,PR` no `.env`.

### 2. Órgãos públicos
- Quando um órgão se cadastrar, aparece no Admin › "Órgãos públicos para liberar".
- **Antes de liberar, ligue para o telefone oficial do órgão** (o do site da prefeitura ou da escola) e
  confirme que a pessoa trabalha lá. É isso que impede alguém de se passar por prefeitura.

### 3. Nota de serviço pelo Realyz (já estava pronta, agora serve para ME/EPP)
1. Abrir a ME do Realyz no Simples (com o contador). Pedir os CNAEs de intermediação e de plataforma.
2. Comprar o **certificado digital e-CNPJ A1** do Realyz (arquivo .pfx, 1 ano).
3. No servidor: `bash deploy/certificado-fiscal.sh certificado.pfx`.
4. No `.env`: `FISCAL_CNPJ=<CNPJ do Realyz>`, `NOTA_PRESTADOR_ATIVA=true`, `FISCAL_AMBIENTE=2` (teste).
5. Testar com um prestador de verdade na produção restrita; com tudo certo, `FISCAL_AMBIENTE=1`.
- Os prestadores **não** compram certificado: cada um dá, uma vez, a procuração ao CNPJ do Realyz no e-CAC
  (serviço NFS-e, código 00233). O app explica o passo a passo.

### 4. Bling (para a WeDrop)
1. Ter conta no Bling (a loja que vai vender: pode ser a sua) e ligar a WeDrop nela, do jeito que eles ensinam.
2. Entrar na área de desenvolvedor do Bling (Central de Extensões) e **criar o aplicativo "Realyz"**:
   - link de redirecionamento: `https://api.realyz.com.br/bling/retorno`
   - escopos: Produtos, Estoques, Contatos e Pedidos de venda.
3. Copiar o Client ID e o Client Secret para o `.env`:
   `BLING_CLIENT_ID=...`, `BLING_CLIENT_SECRET=...`, `BLING_REDIRECT_URI=https://api.realyz.com.br/bling/retorno`
4. Reiniciar o servidor. No app, painel da loja › Estoque › "Catálogo do Bling" › Ligar o Bling.
5. **Fazer um pedido de teste** de um produto barato e conferir no Bling e na WeDrop se o pedido chegou certo.
- Perguntar à WeDrop: se aceitam pedido vindo de canal próprio pela API do Bling, quem emite a nota ao
  cliente, prazo de envio, troca e devolução.
- O Bling está trocando o tipo de token (avisa na documentação que vai passar a usar JWT). Se a ligação der
  erro depois de funcionar, é isso: me chame que ajusto.

## Quanto vai gastar

| Item | Valor | Quando |
| --- | --- | --- |
| API de licitações (PNCP) | R$ 0 | sempre |
| API da nota (Emissor Nacional) | R$ 0 | sempre |
| Certificado e-CNPJ A1 do Realyz | cerca de R$ 180 a R$ 235 por ano | antes de ligar a nota |
| Aplicativo no Bling (área de desenvolvedor) | R$ 0 | uma vez |
| Plano do Bling (só se VOCÊ for vender produtos da WeDrop) | a partir de cerca de R$ 55/mês (Cobalto) | se for vender |
| Assinatura da WeDrop | não publicam o preço: perguntar a eles | se for vender |
| Abrir a ME e contador | taxas da Junta Comercial do RS e mensalidade do contador: pedir orçamento a 2 ou 3 contadores | agora |
| Servidor | o mesmo que já paga (nada a mais) | — |

## Cuidados

- A taxa (5% até R$ 40 mil, 3% acima) em compras com dinheiro público: confirmar com um contador ou advogado de licitações antes de abrir
  para as prefeituras (forma de cobrança e termos de uso). Está tudo visível no orçamento, que é o mais seguro.
- Os pedidos dos órgãos chegam para todos ao mesmo tempo, com ou sem plano. Não mude isso: vantagem paga
  num pedido de órgão público pode derrubar a compra dele.
- O Realyz não substitui a publicação oficial: quando a lei manda o órgão publicar no PNCP, ele publica lá.
