# Modo história: Realyz Ascensão
Feito na 1ª parte (26/12/2026): 5 classes com 3 poderes, aparência, nível 0, 4 masmorras com chefe, Torre, missões, itens com raridade, comerciantes, troca, mercado, equipe com regra de XP, servos do Necromante.
Falta (ideias): mais masmorras e chefes da mitologia, mais poderes, história em capítulos, personagem feminina, guildas, baú, música própria.
# Realyz Lendas (fica na lista junto com o Ascensão, a pedido do Evandro em 26/12/2026)
Primeira parte pronta em 26/12/2026 (public/lendas.html): criar personagem (5 profissões e cores), nível 0, 10 masmorras com chefe e depois continua sem fim, poderes, inimigos especiais, Necromante que ergue aliados, mochila, itens, loja, missões, ranking e personagem guardado na conta.
Segunda parte (26/12/2026): mapa aberto com vila e lojas, 20 masmorras em labirinto com nível para entrar, chave do chefe, equipe de até 4 ao vivo (XP: 4 profissões 100%, 3 85%, 2 70%, 1 50%), conversa com filtro, silenciar e denunciar, e visual do herói com bem mais opções.
Falta: troca entre jogadores e mercado. Antes disso, ouro e itens precisam ser contados no servidor.
## Pedidos
Pedidos do Evandro em 25/12/2026. Inspiração: Solo Leveling e Tibia, com história, nomes e personagens nossos.
- Todos começam no nível 0 e sobem em masmorras, torres e missões. Chefes, dragões e mitologia.
- Classes: Necromante, Druida, Guerreiro, Elfo Arqueiro, Mago. Aparência escolhida pelo jogador.
- Necromante levanta só inimigos especiais, para lutar por ele. Mochila, inventário e itens.
- Multiplayer desde o começo. Equipe de 4 com 4 profissões diferentes: cada um ganha XP como se caçasse sozinho. Sem as 4, menos XP (sugestão: 3 diferentes 75%, 2 diferentes 50%, iguais 25%).
- Cidade com comerciantes. Troca direta entre jogadores. Mercado: o jogador anuncia com preço e outro compra pelo valor pedido.
- Nível, itens, XP e moeda ficam no servidor. Só moeda do jogo.
# Fortaleza (próximo)
- Invasão de orcs. Defensores: arqueiro élfico (gelo), mago do fogo, guerreiro, Zeus, Valquíria, Iara, Curupira. Só arqueiros acertam voadores (harpia).
- Herói da base: 1 entre 5, com poderes próprios.
# Mudança de visual e de jogo (26/12/2026)
Feito: visual medieval sério, com traço de anime (Lendas, Ascensão e Fortaleza); masmorras do Lendas em cripta, caverna, mina e esgoto, com curvas, andares, buracos, corda e escalada; criaturas que voltam se a pessoa fica parada; cidade murada com uma casa por vendedor; 17 territórios; música que muda com o perigo; conversa escrita com quem está perto, equipe e amigos; Fortaleza com caminho longo, ondas automáticas, torres e herói que anda, luta, cai e volta; jogos fora do aplicativo.
Pedidos do Evandro que ficaram para depois:
- Ascensão: trocar as salas em fila por labirintos como os do Lendas (o servidor é que monta o mapa: `server/src/rpg/comum.js`).
- Casas para alugar por mês, de 2 e 3 andares, para morar e expor os itens. Itens bem desenhados.
- Viagem de barco viking, navio ou trem para ilhas mais perigosas.
- Povos dos heróis: druidas (círculo de pedras na selva) e necromantes (cidadela nas terras de cinza), nos dois jogos.
- Jogo de corrida de carros no estilo dos clássicos de pista e outro de kart com itens. Pistas, carros e personagens nossos.
- Corrida e Guardião ficam como estão por enquanto.
# Lendas: personagem (26/12/2026, pedidos do Evandro)
- Raça e profissão são escolhas separadas (`RACAS` e `CLASSES` em `src/classes.js`). Raça com jeito: 10% mais forte. Raça sem jeito: começa 15% mais fraca e empata no nível 40.
- Profissões: Guerreiro, Arqueiro, Mago, Necromante, Druida, Paladino (espada ou arco, cura, oração que protege) e Ladrão (sombras, veneno, fechaduras).
- Atributos: 3 pontos por nível, dons com 10, 25 e 50 pontos. Roda de habilidades (`src/roda.js`): 1 ponto por nível, 3 caminhos por profissão. Zerar só na cidade (zona protegida), de graça.
- Peso: sobe com nível e Força. Depósito na cidade (100 itens). Trocar equipamento na caçada pelo botão da mochila.
- Morte: volta no Templo. Na masmorra só levanta com Pena da Fênix, Druida ou Paladino.
- Fechaduras: habilidade acima da dificuldade abre sozinha; senão, desafio dos pinos. O Ladrão pode abrir a sala do chefe sem a chave.
- O jogo fica guardado no aparelho (`publica.mjs`); no servidor ficam só os dados do personagem.

## Próximos passos pedidos pelo Evandro (26/12/2026)
- Montarias: cavalo comum para alugar ou comprar com ouro do jogo; águia gigante e outras aves como montaria premium.
- Personagens novos (base MakeHuman, CC0, em `jogos3d/gente`): realistas, adultos, homem e mulher em cada raça, roupa própria por raça; a profissão muda arma, cor e detalhes. Só clima das referências, sempre desenho original.
  Elfo: cabelo preso, couro e capa verde. Elfa: arqueira, flecha de luz. Orc: atlético, tatuado, pele de lobo, machado. Anão: ruivo, barba trançada, pele e placas; mago com livro; druida de barba branca. Humano: magro, casaco longo; necromante sombrio; arqueira de colete de couro. Pequenino: leve, túnica bordada. Mago: chapéu largo, vermelho (fogo), azul (gelo), roxo com caveiras e chama azul (morte).
- Guerreiro: "Tormenta de Aço", giro de 4 s andando, com tornado em volta; no Orc dura mais e bate mais forte com pouca vida.
- Criação de personagem: raça já vem pronta; a pessoa só escolhe homem/mulher, altura e cores (capa, olhos, cabelo, pele). Sair com as opções de armadura. Depois: loja de capas especiais e acessórios.
- Arma na mão muda conforme o item (simples, dourada, flamejante, de gelo...).
- Classe nova: Assassino (capa escura, duas lâminas curvas, rastro de luz no olho ao sair das sombras, veneno, marca da morte). Ladrão fica com fechaduras, tesouro, fumaça e armadilhas; capuz e capa curta.
- Voz da equipe dentro do jogo (usar src/vozGrupo.js, que já liga até 5 celulares) e convidados de fora (sala da Arena): ouvir, falar e ver o jogo. Botão "Transmitir na live" dentro do jogo (a live de tela já existe: LiveVideo.js / screenShare.js).
- 26/12: o Evandro mandou a pintura das 5 raças e 7 classes (feita no ChatGPT). Já são os cartões da criação (src/arte.js, mod/arte_*.webp). O 3D de cada herói deve seguir essa pintura (Elfo: armadura prateada, capa azul-marinho). Faltam pinturas: Arqueiro, Sombrio e as mulheres. Não usar o símbolo do Assassino da pintura (parece marca de outro jogo).

## 26/12/2026: armas, mana, Necromante e caminhos do Guerreiro (publicado)
- Armas pintadas (`src/armas.js` = nomes, raridade e efeito; `corta_armas.py` recorta a folha; `src/arma3.js` põe na mão e na mochila).
- Mana: poderes gastam; volta 3% por segundo; Druida drena com as Raízes e divide com a equipe; Necromante drena vida.
- Necromante: Livro das almas (`S.livro`), chama de volta a criatura que caiu; 1 no começo e mais 1 a cada 5 níveis, até 6.
- Guerreiro: Guardião (escudo), Berserker (abre a defesa) e Mestre de Armas (equilíbrio, tornado).
- Elfo novo (`gente/elfo.py`) seguindo a pintura. Faltam: as outras raças em 3D, mulheres, classe Assassino, montarias, loja de capas, voz e live dentro do jogo.
- Câmera fica atrás do herói e gira com ele (dá para deixar parada no menu de pausa). Até 6 heróis por conta (`S.reserva`, `S.troca`).
- Equipe maior = mais criaturas (45% a mais por pessoa, mais especiais, mais uma leva com 3 ou 4) e guardas junto do chefe.
- Câmera baixa: as paredes não abaixam mais (`camBaixa`); a parede de trás some porque só tem frente, e a câmera para antes de entrar em outro corredor (`folga9` em lendas.js). Corredores cerca de 50% mais largos e salas 25 a 40% maiores, para jogar em equipe.
- Heróis novos: Elfo, Orc e Anão homens (`gente/elfo.py`, `gente/homens.py`) e as seis mulheres (`gente/mulheres.py`), com peças em `gente/armadura.py`. `S.cor.sexo` = 1 é mulher. Cada herói é um arquivo à parte (`public/jogos/p-<nome>-<versão>.gz`, feito por `gente/lista.mjs`), baixado só quando aparece. Faltam homens novos: Humano, Pequenino e Sombrio. Fotos do Sombrio, da Sombria e do Arqueiro são do próprio boneco, até vir a pintura.
- Humano, Pequenino e Sombrio homens novos (`gente/homens2.py`), classe Assassino (Dança das Lâminas, Marca da Morte, Véu da Noite) e capuz com lenço para Assassino e Ladrão (`capuz` em gente.js). A capa nunca passa para a frente do corpo (`heroi.js`). As 12 raças/sexos estão prontas. Faltam: roupa própria das outras profissões, montarias, loja de capas.

# Lendas: casas de verdade, leilão e guilds (pedido do Evandro em 27/12/2026, guardado para fazer)
Pedido dele:
- O dono abre a porta da casa e entra. Dentro tem uma cama.
- O dono põe itens e conquistas em exposição. A casa tem janelas para quem passa na rua ver.
- O dono convida amigos para entrar.
- Nas ilhas do mar (fora da ilha de iniciante), as casas são estilizadas e melhores, com tamanhos e valores diferentes.
- As casas têm aluguel e vão a leilão. O nome do dono aparece na casa.
- Depois: sistema de guild e casas de guild.

Como está hoje: cada jogador compra a "Casa 1" só para ele (`S.casas`, `PAG.casa` em `lendas.js`), então a mesma casa pode ter vários donos. Não há lado de dentro. Ouro e itens ficam no aparelho.

Ordem proposta:
1. Servidor: uma casa = um dono (casa, dono, herói, aluguel pago até, itens expostos). Nome do dono na porta para todos. Ouro e itens das casas contados no servidor, para ninguém copiar nem inventar.
2. Lado de dentro: porta, cama (descansar), suportes de exposição, quadro de conquistas, janelas com os itens à vista na rua, lista de convidados.
3. Casas próprias em cada ilha (Trolls, Orcs, Elfos Negros, Bruxas), em pequeno, médio e grande.
4. Aluguel e leilão, com devolução do lance de quem perde e dos itens expostos de quem perde a casa (vão para o depósito).
5. Guild: criar, convidar, cargos, conversa e cofre. Depois, casa de guild (também em leilão).
A decidir com o Evandro: valor e prazo do aluguel; o que acontece com quem já comprou casa.
