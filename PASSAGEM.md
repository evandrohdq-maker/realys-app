# Passagem de trabalho — Realyz Lendas (30/12/2026, 19h)

O Evandro pediu para juntar tudo **numa conversa só: "Heróis Novos mexe"**. Este arquivo é o resumo do que foi pedido e feito na outra. A outra conversa só faz o que está em "Dividido".
Lista completa, com número: `PENDENCIAS.md` (itens 99 a 145). Responder em português simples, sem termo técnico, curto. Enviar foto só quando estiver bom.

## Dividido (30/12, 19h) — para ninguém fazer duas vezes
- **Conversa do Orc/Goblin (a outra) faz:** esqueletos vermelhos (Demon Skeleton), bruxas inimigas, bruxas moradoras da cidade, moradores estilizados, anões, elfos, esquimós e bárbaros dos barcos (só moradores; os heróis são da Heróis Novos). No Meshy, os pedidos dela começam com "Realyz:".
- **Conversa do Orc/Goblin também faz (19h13, decidido pelo Evandro): TODOS os heróis no Meshy** (guerreiro, mago, arqueiro elfo, druida, paladino, assassino, ladrão). A Heróis Novos NÃO cria mais heróis.
- **Heróis Novos mexe faz:** todo o resto deste arquivo.

## Já está no ar (main e9336e8)
- AUTO usa a magia conforme o número de criaturas; elite vale 3; com chefe, todas (`PESO9` em `src/runas.js`).
- Dois aparelhos sem internet: XP, treino, ouro e itens somam, sem duplicar (`server/src/lendasSoma.js`, `lendasFotos.js`, `lendasContas.js`; teste `server/test/lendas-soma.test.js`).
- Explosões (fogo, gelo, morte), onda no chão que acompanha a ladeira e corte de espada (`src/estouro9.js`): bola de fogo, meteoro, cataclismo, apocalipse.

## A fazer, na ordem que ele pediu
1. **Casas das cidades (prioridade)**: ver dentro pela janela ao chegar perto; sacada e coisas penduradas de longe; muito mais casas e quadras; móveis; mesa de trabalho da profissão; carroças; todas as raças circulando; músicos com lugar próprio; NPC entra pela porta da loja. Cabeça de chefe como troféu: chance de cair, para UM do grupo (sorteio entre quem deu mais dano, bloqueou mais, curou mais); parede da casa ou market.
2. **Teleporte (prioridade)**, móveis que guardam itens, pets (nível 500), preço das casas: itens 133 a 136; já há começo no ramo `lendas-teleporte-moveis-pets`.
3. **Criaturas novas pelo Meshy**, a partir da arte dele (`jogos3d/arte_criaturas/*.jpg`): orc, goblin, troll, minotauro, ciclope, medusa, harpia, esqueleto, zumbi brutal, cavaleiro morto, lobo, aranha. Corrigir as que foram publicadas às 18h01. Depois líderes, fadas, faunos, centauros, **vampiros, vampiras, ghouls**.
   - Fortes, nada de magros; costas de verdade; rosto sem emenda de cor; pelo que não pareça porco-espinho; medusa assustadora; asa que não pareça asa-delta; cabelo, barba e pelo com movimento.
4. **Fantasmas** que atravessam as paredes; **aranhas** que saem de tocas no topo das paredes das criptas e descem.
5. **Natureza**: árvores com movimento e flores; campos de rosa, girassol, lírio, copo-de-leite, flor azul (lótus só em lugar raro); borboletas, abelhas, caixas de abelha com urso tentando subir; mosquitos nas criaturas mortas; aves que dão um giro e somem no céu; fadinhas com casinha na árvore e rastro de purpurina; tocas, cavernas e casinhas de bruxa de verdade; portos, praias, ondas maiores, lava viva.
6. **Magias**: efeito do livro diferente por magia e classe (o de gelo também), sem repetir a animação do ataque básico; bola de fogo que queima; refazer as simples; arco e besta em posição de tiro; boleadeira do Pequenino.
7. Erros: NPC atravessa parede e poço; lenha flutua quando o NPC abre a mão; criança joga bola sozinha.
8. **Mapas**: ele pediu para corrigir (falta ele dizer qual e o quê).
9. **LEMBRAR O EVANDRO: País das Águas** (item 140).

## Meshy
- Conta Studio ligada, 6.440 créditos às 18h55. Geração por imagem 30, só corpo 20, esqueleto 5, cada movimento 3. Dizer o custo antes de cada lote.
- Já em andamento lá: heróis orc berserker, paladino, elfa arqueira, necromante. **Não gerar de novo.**
- O computador do Claude só baixa os modelos se ele liberar `meshy.ai` e `*.meshy.ai` em Configurações > Capacidades. Na outra conversa ainda estava bloqueado às 18h55.

## Cuidado
- Orc e Goblin das fotos aprovadas têm corpo do programa da Tencent, que proíbe uso na Europa, Reino Unido e Coreia do Sul; o servidor fica na Alemanha. **Não publicar esses corpos.** Servem só de referência do nível de qualidade.
- Método que ele aprovou (em `jogos3d/ferramentas_criaturas/`): achar o ângulo da arte sobre o corpo (`camera.py`), colar a arte na frente, espelhar o rosto, pintar o resto por material e igualar o tom na emenda (`final.py`, `mats.py`); ossos e arquivo leve (`corpo_novo.py` e `artecorpo-novo.js.txt`, formato novo). Serve em cima do corpo do Meshy.
- O jogo está com 35 MB: tirar corpos antigos que ficarem sem uso.
- Sempre `git fetch` antes de publicar; dizer "cervo"; nunca publicar `jogos3d/lendas.html`.

## Meshy: personagens dos povos já pagos (não gerar de novo)
Todos em pose aberta, prontos para ganhar esqueleto. Pintados:
- Esqueleto vermelho 01a2c8f8-35c4-737d-985a-fd5ad0e5347f (costelas saíram pretas: avermelhar no jogo)
- Bruxa inimiga 01a2c8f8-4005-7275-9f85-ea52a6954369 (a pintura pôs um bigode: apagar no desenho da pele, sem pagar outra)
- Bruxa da Lua 01a2c8f8-4f5f-72dd-8ad3-e9c029b17f3f
- Bruxa das Ervas 01a2c8f8-5cd4-71f3-8b4e-23dd8bd88938
- Vovó das Poções 01a2c8f8-66ca-7440-a72d-8a128f91b8bd
- Anão ferreiro 01a2c8f9-f33a-7277-aaaf-40efb033ca45
- Bárbaro dos barcos 01a2c8f9-fd01-779b-8fc0-4f3ae371c77a
Só corpo, sem pintura: elfo 01a2c8f7-d68a-72ff-bd4f-8a712379f311, esquimó 01a2c8f7-e0d9-73f7-aa90-d3fbb145bd51.
Regra do Evandro: 30 créditos por personagem, descrever bem antes, não jogar corpo fora.

## Créditos do Meshy: reserva pedida pelo Evandro (30/12, 19h04) — vale para as duas conversas
Saldo na hora: 6.175. **Não gastar abaixo de 1.400 com heróis, criaturas ou moradores**: essa parte é das casas e dos pets.
- **Casas: 900** = 30 peças a 30: fachadas por tipo e por povo (luxo, simples, grande, pequena, elfos na árvore, anões, bruxa, neve, barcos, pirâmide), sacada, móveis, mesas de trabalho, troféus.
  Seguir os itens 16, 123, 124, 129, 130, 134 e 136 das pendências. Casa do Meshy vem maciça: paredes, janela com vista para dentro e porta ficam feitas no jogo; do Meshy vêm os enfeites, móveis e fachadas.
- **Pets: 500** = os 5 já desenhados no ramo lendas-teleporte-moveis-pets (item 135), cerca de 50 cada com movimentos, mais folga para outros 5.

## Heróis: seguir as pinturas do Evandro (30/12, 19h06)
Prioridade nº 1 do jogo. As pinturas originais estão em `jogos3d/arte_herois/` (as de `jogos3d/mod/arte_c_*` hoje são fotos do jogo, NÃO usar). c_ = profissão, r_ = raça homem, rf_ = raça mulher. Monge não tem pintura dele.
Cara de herói: rosto adulto e bonito, olhar firme, queixo marcado, postura orgulhosa, ombros largos, roupa rica em detalhes dourados ou de metal. Nada de cara de criança nem de boneco.
- Assassino: capuz preto forrado de vermelho, máscara, cachecol vermelho, couro preto em placas, lâmina vermelha brilhante.
- Druida: coroa de galhos com chifres de cervo, barba castanha, manto verde musgo com barra dourada e pele, luvas de couro, esfera verde.
- Arqueiro elfo: cabelo loiro liso comprido, orelhas longas, manto azul-escuro com bordado dourado, arco.
- Guerreiro: elmo fechado de aço com crista de plumas vermelhas, armadura pesada escura com filetes dourados, pano vermelho.
- Ladrão: capuz e máscara cinza-escuros, couro marrom em camadas, braceletes com fivelas, duas adagas curvas.
- Mago: capuz azul com bordado dourado, barba grisalha comprida, rosto sábio e sério, cinto com medalhão, magia azul na mão.
- Necromante: cabelo preto comprido, rosto pálido e severo, gola de pele cinza, manto preto em camadas com caveiras no peito, crânio com fogo verde.
- Paladino: elmo dourado com crista, armadura branca e dourada, peitoral branco com cruz dourada.
- Raças: anão ruivo de trança; elfo loiro de manto verde; humano moreno de barba curta, armadura e capa vermelha; mestiço com orelhas, cauda e olhos amarelos de gato, capa verde-azulada; orc verde atlético, tranças pretas, colar de presas; pequenino de cabelo cacheado e manto verde; sombrio de pele roxo-acinzentada, cabelo branco, olhos vermelhos, manto roxo com dourado.
Armas ficam separadas do corpo, porque a arma na mão muda conforme o item.

## Divisão nova dos créditos (vale no lugar da anterior; saldo 6.175 às 19h04)
Heróis 1.500 · armas e armaduras 1.300 · casas 900 · pets 500 · criaturas e moradores 1.975.
**Necromante pronto** a partir da pintura: 01a2c8ff-bc42-701e-911a-219767ec478e (pintado, pose aberta). Não repetir. Servir de padrão para os outros heróis.

Criaturas: cerca de 42 créditos cada (corpo pintado 30 + movimentos 12). 40 previstas = 1.680. Chefes: uns 10 principais com corpo próprio; os outros usam o corpo da criatura com armadura, coroa, arma e poderes próprios feitos no jogo (nunca só cor e tamanho). Ordem: heróis, armas, criaturas.

### Heróis criados às 19h15 (corpo; a pintura só depois de olhar)
Sombrio (o necromante de chifres com pintura nova) 01a2c904-ff7c-72b9-a967-6d7361b319e8 · guerreiro 01a2c905-0bf9-70ed-a132-ef4f53cbd15c · mago 01a2c905-14c9-7068-99ff-bceee8ab002c · arqueiro 01a2c905-1fcd-71e8-804b-c5d13824d624 · druida 01a2c905-2b1c-764f-8536-81d75625cb93 · paladino 01a2c905-3581-7166-b658-45c4a076fc4b · assassino 01a2c905-4076-737a-a782-20a1e31a7fc7 · ladrão 01a2c905-4a14-7650-bb5b-00bf5aef4533

### Heróis PRONTOS (pintados, aprovados na olhada, 19h18). Usar estes:
Guerreiro 01a2c906-ace1-715c-915f-192069266afc · Mago 01a2c906-b681-723e-b7cd-575eba2cb40d · Arqueiro 01a2c906-c3a5-7021-b4d5-e4770b68e3ab · Druida 01a2c907-0707-7551-92eb-3df74ae43e52 · Paladino 01a2c906-ce6a-7016-b7a4-cf696244d4bf · Assassino 01a2c906-da4b-74da-a9f1-fb3bdf59f0cc · Ladrão 01a2c906-e5b3-767b-ae98-8b33ab71ffa8 · Necromante 01a2c8ff-bc42-701e-911a-219767ec478e · Sombrio (raça) 01a2c904-ff7c-72b9-a967-6d7361b319e8 (no jogo, puxar a pele para o roxo-acinzentado)
Faltam: monge (sem pintura do Evandro), raças restantes e versões femininas.
Mestiço PRONTO (pintado): 01a2c90c-e9d7-7044-a2e8-7df8b01ff6e8. Rosto com focinho claro de gato, capa com listras de tigre. As imagens de anime do Evandro se perderam: toda imagem de exemplo que ele mandar deve ser guardada em jogos3d/arte_herois ou arte_criaturas.
Raças em criação (19h29): elfo verde 01a2c911-cfec-70e9-8417-05f55b077222 (corpo do arqueiro pintado de verde) · corpos: humano 01a2c911-d8f3-7113-beef-bea9ac594048 · anão 01a2c911-e2b1-775b-86fe-c8a7c23a4940 · orc 01a2c911-ec8c-72e1-9ffd-15a096ac9f84 · pequenino 01a2c911-f8ec-7083-83e4-21d6655fab53

Regra do Evandro (19h29): **aproveitar tudo**. Um esqueleto só para todos os de duas pernas (mesmo modelo de esqueleto no Meshy), movimentos feitos uma vez e usados em heróis, moradores e criaturas; variar estatura, largura e cor no jogo, sem gastar crédito.
### Raças PRONTAS (pintadas, 19h32)
Humano 01a2c913-9d2c-7223-a529-0757c8e03100 · Elfo 01a2c911-cfec-70e9-8417-05f55b077222 · Orc 01a2c913-b461-76bd-bc41-5ab8c9edf592 · Anão 01a2c913-a75a-707d-b660-218b53eb6c5e · Pequenino 01a2c913-c257-7300-b4b5-1704da6a48fb · Mestiço e Sombrio acima.
Estaturas: humano 1 · elfo 1,04 · orc 1,12 · mestiço 1,02 · sombrio 1,05 · anão 0,74 · pequenino 0,62.

### Barcos e meios de transporte no Meshy (pedido do Evandro, 19h34): 300 créditos, tirados da parte das armas (armas ficam com 1.000)
10 peças a 30: barco viking grande · barca de rio · barco pequeno de pesca · navio voador do deserto · tapete voador · carroça de carga · carroça da equipe · carruagem nobre (itens 15, 26, 123) · trenó de lobos · carruagem sombria dos necromantes. Rodas, remos, velas e cavalos separados ou feitos no jogo, para terem movimento. Os cavalos já existem (`mod/m_cavalo.bin`).
Ladrão: o de capuz (01a2c906-e5b3-767b-ae98-8b33ab71ffa8) virou BANDIDO/inimigo, porque parecia o assassino. Ladrão novo, malandro sem capuz: PRONTO e pintado 01a2c917-dcec-76fe-9162-c36c50d8790e.

### Criaturas do mar (pedido do Evandro, 19h35), para o País das Águas, o alto-mar e os portos
Sereia, sereio guerreiro (tritão), sereia sombria (inimiga), tubarão, baleia, polvo gigante (kraken), serpente marinha, caranguejo gigante, leviatã (chefe do mar), arraia gigante. 10 x 30 = 300 créditos, da sobra das criaturas e moradores. Nado feito no jogo, sem gastar crédito.
Mar no Meshy (19h47): lula gigante e a mais temida de todas, a **Rainha Afogada do Abismo** (chefe final do mar). Pintados: tritão 01a2c922-f27e-76df-b777-dd7a48bf809c · sereia 01a2c923-0071-7313-b4c4-0cb1eb2c31ec · sereia sombria 01a2c923-0c11-705d-b14f-1393ff6587a4 · tubarão 01a2c923-1480-74b3-b56e-ec3eb9423226 · baleia 01a2c923-1e5d-77ca-81a2-ffdf3a06f3b7 · kraken 01a2c923-300a-739d-a37e-21efe190bdb0 · serpente 01a2c923-3916-76fb-a78d-d7852bfa1306 · leviatã 01a2c923-425e-7621-9387-081547cdb3d5 · arraia 01a2c923-4ddb-749f-8e10-ed4f0a4aa2c7 · caranguejo 01a2c923-5c5e-76bb-a9d8-2a8fa803c5fe
Esqueletos: guerreiro 01a2c91d-3b2f-74a5-8a88-ca080c66c573 · mago 01a2c922-63bd-7218-8d3a-5f04ec114aab · arqueiro 01a2c922-6713-707e-909f-407f85a363d1 · druida 01a2c922-6b54-7417-ba03-adeed8ef35e8 · paladino 01a2c922-6ee6-75b7-a1d8-3a303e5eb582 · assassino 01a2c922-72be-728d-b034-58a9b73736a0 · ladrão 01a2c922-765b-734e-8a82-1bdef6d145d8 · necro 01a2c922-7a28-75cb-b88f-478304d2c0b9 · mestiço 01a2c922-7e21-7504-a786-7ea3b54927f8 · sombrio 01a2c922-81fe-77d6-a5c8-40c931602959 · humano 01a2c922-85ca-76b8-b79a-7467344f6498 · orc 01a2c922-8986-703b-95f8-865a02a0c0e9 · anão 01a2c922-8d66-71af-8bc6-8a0a3684ab2f · pequenino 01a2c922-913e-7331-97a0-50cb43baf5d0
Download liberado (meshy.ai). Conversor: jogos3d/meshy9.py. **Todo o Meshy e a colocação no jogo ficam com a conversa do Orc/Goblin.**
