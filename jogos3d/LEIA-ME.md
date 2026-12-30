# Jogos em 3D do Realyz
- `bash monta.sh` gera as páginas dos jogos em 3D (precisa de `npm i --no-save three@0.170.0 esbuild`). Depois: `node jogos3d/publica.mjs` (põe em `public/` e separa o jogo num arquivo que o celular guarda). O aplicativo tem só a entrada (`src/components/Jogos.js`): todo jogo abre pelo site.
- **Corrida e Guardião:** as páginas em `public/` são as de antes da mudança de visual de dez/2026. O som (`src/som.js`) mudou depois; confira os dois se montar de novo.
- `desenho/` guarda os jogos de desenho plano (`python3 junta.py` gera a página).
## De onde vieram os modelos
- `mod/corpo.glb`: corpo do modelo de exemplo do VRoid (Sakurada Fumiriya), licença CC0. Armadura, capa, saiote e cabelo longo são nossos.
- `mod/carros.glb`: KayKit City Builder Bits, de Kay Lousberg, licença CC0.
- `src/movs.json`: movimentos de correr, andar e parado, da biblioteca Mixamo (liberada para uso em jogos).
- Aranha, golem, lobo, dragão, esqueletos e as peças de cenário (`src/bichos.js`, `src/medieval.js`) são nossos. As pinturas das paredes, chão e telhado (`mod/sup_*.jpg`) saem de `python3 texturas.py`.
- Os modelos antigos da KayKit (mapa, vila, vendedores e esqueletos), `prep4.mjs` e `prep-mundo.mjs` ficam só no histórico; hoje só `carros.glb` é usado.
## Realyz Lendas
- `src/lendas.js` (jogo), `classes.js` (profissões, itens, 20 masmorras, visual e contas), `monstros.js`, `mundo3.js` (mapa aberto, vila e lojas), `masmorra.js` (labirintos), `avatar.js` (outros jogadores), `rede.js` (conexão ao vivo), `base-lendas.html` (tela).
- Visual: `anime.js` (traço de nanquim, sombra e céu), `medieval.js` (casas, muralhas, árvores), `bichos.js` (criaturas). Conversa: `conversa.js` aqui e `server/src/amigosJogo.js` no servidor (também no Ascensão; as mensagens não ficam guardadas).
- Servidor ao vivo: `server/src/lendasVivo.js`. Mudou o número de opções de `CORES`/`ESTILO` em `classes.js`? Mude também `VISUAL` lá.
- Na masmorra em equipe, um jogador (o anfitrião) cuida dos inimigos e os outros recebem. No mapa aberto cada um vê os próprios monstros.
- `robo-lendas.js`: cole no console com o jogo aberto; `arruma();__j.entra(1);robo()` joga sozinho e mostra se está fácil ou difícil.
## Realyz Ascensão (jogo de história, online)
- Regras e mapas: `server/src/rpg/comum.js` (o servidor e a página usam o mesmo arquivo). Mundo: `server/src/rpg/jogo.js`. Página: `src/rpg.js` + `base-rpg.html`, que geram `ascensao.html` → copiar para `public/`.
- Mudou `comum.js`? Rode `monta.sh` de novo e publique os dois juntos.
- Movimentos de luta (`movs2.json`): Universal Animation Library, de Quaternius (CC0). Criaturas, armas e vila (`mod/b_*.glb`, `armas.glb`): pacotes de Quaternius (CC0).
- `node srv2.mjs` + `python3 t23.py`: servidor de teste e fotos com 4 jogadores.
## Realyz Fortaleza (defesa do castelo)
- `src/forte-regras.js`: caminhos, defensores, inimigos, ondas e contas. `src/forte-cena.js`: campo, castelo e defensores. `src/forte.js` + `base-forte.html`: a tela. Gera `forte.html` → copiar para `public/`.
- `src/compacta.js` junta cada personagem em duas malhas (muito mais leve no celular). `mod/corpo_min.glb` é o corpo com menos pontos (`prep7.mjs`).
- `node fortaleza-dificuldade.mjs`: um robô joga as fases e mostra se estão fáceis ou difíceis.
- Minotauro e Ciclope: `python3 esculpe.py` gera `mod/touro.bin` e `mod/ciclope.bin` (corpo esculpido em cima dos ossos).
- Lendas: câmera baixa, atrás do herói (`camera` e `GIRO` em `src/lendas.js`; a do alto é a opção `camFixa`, no menu Pausa); a altura do chão desenhado vem de `pisoY` em `mundo3.js`; `corteD` e `furoU` em `medieval.js` abaixam as paredes e abrem a janela em volta do herói; o mapa por cima da tela é `sobreMapa`.

## Raças e formas do Druida
- `esculpe_racas.py` → `mod/r_*.bin`: Orc herói, orc e goblin de caçada, cabeça do Anão, barba do Humano e cachos do Pequenino (`src/racas.js`).
- `esculpe_feras.py` → `mod/f_*.bin` e `mod/feras.json`: Urso, Leão e Águia, com ossos próprios (`src/feras.js`).
- Bônus de equipe e formas: `AURAS` e `FORMAS` em `src/classes.js`. Passagem secreta: `this.secretas` em `src/masmorra.js` e `segPerto` em `src/lendas.js`.
- Lendas, entrada: o jogo abre na escolha de herói (`entrada` em `src/lendas.js`). Dia e noite: `hora` (16 minutos por volta, `VOLTA`), igual para todos. Tocha e Luz Mágica: `luzHeroi`. Gráficos automático, leve e bonito: `poeGraf`; preparo escondido do mapa: `aqueceMundo`.
- Lendas, ilhas: `ILHAS`, `vaiPara` e `cidadeInimiga` em `src/mundo3.js` (um mapa por vez na memória); masmorras 21 a 90 em `FASES` (`ilhaDe`, `INICIO`, `abriuMar` em `classes.js`). Barco, casas e viagem: `viaja`, `PAG.barco`, `PAG.casa` em `lendas.js`. No servidor ao vivo cada ilha ocupa um canto do mapa (`CANTO`).
- Lendas, peso: `PESOS` e `CAPAC` em `classes.js`. Computador: classe `pc` no `body`, teclas no `keydown` de `lendas.js`. Troll: `mod/r_troll.bin` (`esculpe_racas.py`).
- Lendas, heróis na conta: `server/src/lendasJunta.js` (servidor e jogo) junta os de todos os aparelhos; `chegouConta` em `lendas.js`.
- Lendas, mapa: trilhas e fortalezas cercadas em `fazTrilhas` e `FORTES` (`mundo3.js`); nível de cada fortaleza em `nivelForte`, e a mata aberta fica até 1 nível acima do herói (`mundoAnda`); tela do mapa em `pintaMapa`; cartão de ganhos em `cartaoG`.
- Corrente de Almas (magia 2 do Necromante, Lendas e Ascensão): desenho em `src/elo.js`; regra em `corrente` (`src/lendas.js`) e `elosDe` (`server/src/rpg/jogo.js`). Sem mouse mexendo, as magias vão sozinhas no inimigo mais perto: `comMouse` (Lendas) e `comMouse9` (Ascensão).
- Lendas, chefes: `forcaChefe` em `src/classes.js` (vida e ataque a mais da 10ª masmorra em diante). Equipe: quem perde a conexão tem a vaga guardada por 5 minutos (`caiu` e `retoma` em `server/src/lendasVivo.js`, `voltaJunto` em `src/lendas.js`; no Ascensão, `guardaE`, `voltaE` e `retomaE` em `server/src/rpg/jogo.js`).

## Lendas: segunda parte (26/12/2026)
- Ilha do Amanhecer (masmorras 1 a 20) é a ilha de iniciante, sem volta. Para partir: nível 50 (`paraSair`, `abriuMar` em `classes.js`). Quem parte fica com `S.saiu`; as casas de lá são devolvidas em ouro (`viaja` em `lendas.js`).
- Mar aberto no sudeste (`MAR`, `costa`, `CAIS` em `mundo3.js`), barco em `vikingG`, trapiche em `trapicheG`. A Torre sem Fim existe também nas ilhas do mar.
- Itens: `DROP.farto` em `classes.js`. Hoje `false`: menos itens, primeira ilha só até Raro, Épico e Lendário só depois do barco.
- Equipe: cada criatura e cada baú larga uma vez só. Quem cuida dos inimigos sorteia e `reparte` divide o ouro e dá cada item a quem recebeu menos (`rec9`); baú do chefe e porta secreta usam a semente (`minhaVez`).
- Roda: a primeira fica gravada (`S.roda` = 5,5,5). A segunda é `RODA2`, `S.roda2` e `S.cam2` em `roda.js`: um caminho só até o nível 100.
- Magias grandes (nível 50 e nível 100): nome e texto em `classes.js` (`gr: 1`), efeito em `grandes.js`, mira em `mira.js`. Dependem só do nível, então valem para heróis antigos. Teclas 6 e 7.
- Criaturas das ilhas: `forcaMar` em `lendas.js`. Acompanham o nível do herói ou a média da equipe (`nvMar`) e a força dos itens dele (`itens9`, medidos contra `refItem`).
- Conta: o herói inteiro (itens, depósito, casas, ouro) vai para `/jogos/lendas`. `mexeu` = última mudança de verdade; entre iguais em XP vale o mais novo. `rzconta:` avisa o jogo se salvou ou não. O servidor guarda uma cópia por dia de cada herói (`jogos_lendas_copias`, 14 dias).
- Vida, mana e gastos (`treino.js`): `CORPO` (por nível), `GASTO` (a magia gasta uma parte da mana do nível), `COMENDO` (o que a comida devolve), `POTES` (quatro tamanhos). XP por nível: `precisa` em `classes.js` (mais pesada a partir do 100).
- Runas, fraquezas, sacola de comida e RTC: regras em `runas.js` (`RUNAS`, `FRACO`, `rtcDe`); efeito em `lendas.js` (`usaRuna`, `campoAnda`, `rtcAnda`). `S.onde` = último lugar do herói; `J.batAte` = fim do status de combate; `retoma9` devolve o herói ao mesmo lugar.

## Lendas: mapa grande (27/12/2026)
- Tamanho: `ES` (quanto a primeira ilha cresceu) e `LADO` em `mundo3.js`; ilhas do mar em `vaiPara` (`portas10`, `R`, ilhas pares espelhadas). Áreas de caça: `fazCacas` põe em `TERRAS`, com `t[6] = 1`, campos sem cerca na estrada de cada masmorra; o nível sai de `nivelForte` e `d0` em `lendas.js`.
- 10 masmorras por ilha: 21 a 55 são as antigas e 56 a 90 as novas. O número nunca muda (fica salvo no herói em `venc`): use `ilhaDe`, `portaDe`, `numPorta` e `ordem` (dificuldade) em `classes.js`.
- Entradas: `src/portais.js` (20 tipos; a lista `QUAL` diz qual entrada cada masmorra usa, com a cor depois dos dois-pontos).
- No servidor cada ilha fica a 2000 da outra (`CANTO` em `lendas.js`; limite em `lendasVivo.js`).
- XP de cada criatura: número roxo ao morrer (`ganhaXp(n, e)`), já com os descontos e a divisão da equipe. Magias dos outros: `semMg` (Pausa) corta só o desenho (`SO_DESENHO`). Balão da conversa: `balao` e `#nomes q`.
- Alvo (28/12/2026): `J.alvo` é o inimigo escolhido (anel vermelho). Tocar de novo no ataque troca (`tocaAtk`, `trocaAlvo`), clicar em cima escolhe (`noDedo`), segurar mantém. Todo golpe ou magia que busca inimigo passa por `vejo`.
- Câmera (28/12/2026): nunca vira por causa de golpe (`viraCam`). Sem comando, volta para trás do herói (parado na luta, volta para onde estava antes de arrastar, `J.base`). O jogador gira: arrastar (`pegaCam`), mouse na borda ou dedo segurado para um lado (`giraSeguido`), tecla F ou dois toques (`centraCam`). Opção `giraSo` na Pausa.

## Lendas: submundo, teias, música e voz (27/12/2026)
- Submundo: `sub` nas masmorras da ilha 7 (tipo `submundo` em `masmorra.js`, `lavas`) e nas terras dos demônios (`l.sub` em `mundo3.js`, `subG`). A lava é um material só (`lavaMat`, `tLava`).
- Teias: `teia` em `FASES` (1 = ninho de aranha) e `teias` em `masmorra.js`.
- Música: `TEMAS` em `som.js`; cada masmorra diz a sua em `mus` (`classes.js`) e o mapa aberto em `mus9` (`lendas.js`).
- Voz: `trataVoz` em `voz.js` (limpa, iguala e aumenta); três volumes no painel da conversa; o jogo abaixa enquanto alguém fala (`abafa` em `som.js`).
- Sala de voz fora do jogo: `src/sala.js` vira `public/voz.html`, página escondida aberta pelo app (`src/vozSala.js`, `src/components/VozSala.js`) quando o jogo fecha com a voz ligada. No servidor é a ação `sala`: mantém a vaga e o líder da equipe sem aparecer no mapa. Voltar ao jogo (`oi`) assume o lugar da página.

## Lendas: colares e botões da mochila (27/12/2026)
- Colares (`COLARES` em `classes.js`): 7 características, 13% dos itens que caem, servem para qualquer profissão e têm lugar próprio (`eq.colar`), separado do Amuleto da Guarda.
- Mochila: "Equipar melhores" (`melhores9`) e "Vender tudo" (`soltos9`, só na cidade, confirma no segundo toque). Vender tudo NUNCA vende o que está equipado, nem comida, poções, runas ou o depósito.

## Lendas: passar, largar e trocar na equipe (27/12/2026)
- Regras: `server/src/lendasTroca.js` (quem está junto ou perto, chão da equipe, mesa de troca, entregas). Jogo: `src/troca.js`; telas `PAG.passa`, `PAG.divide` e `PAG.troca` e botões em `ligaT9` (`lendas.js`).
- Nada some nem dobra: o que sai fica em `S.env9` até o servidor responder `foi` ou `nao`; quem recebe guarda o número da entrega em `S.rec9` e responde `peguei`.
- Passar sozinho: `S.dv9` (`dvDe`, `pacote` em `troca.js`). Suprimentos de cada um chegam no recado `su`.
- Item com campo ou atributo novo em `classes.js`: ponha também em `CAMPOS`/`ATR` de `lendasTroca.js` (o teste acusa).
- O que é largado não volta sozinho: quem largou pega de novo depois de 5 segundos, passando por cima (`larg` em `chaoAnda`).
- Masmorra: 2 levas por sala em qualquer tamanho de equipe; 30 segundos depois da última criatura a sala enche de novo, mesmo com gente nela (`vz9` em `salaAnda`). Quantidade por leva: `levas` (voltou à de antes em 27/12/2026). XP do herói: `XP9` (1/3 a menos; do nível 500 em diante, mais 1/3 a menos).
- Masmorra vencida: `J.feito` (1 = chefe caiu, 2 = baú aberto) e `S.esp9[fase]` = quando abre de novo para o herói (1 hora depois de sair). `segueCaca` continua lá dentro sem chefe. Só vale para as masmorras 1 a 90, não para a Torre nem para os buracos.
- XP da equipe: `divide9`, `ativo9` e `fatorXp` em `lendas.js` (atacou no último minuto; no campo, até 100 metros da criatura).
- Curar um aliado machucado, a até 11 metros, conta como atacar para a XP (`curou9`).
- Conferência de itens: `server/src/lendasItens.js` (livro em `jogos_lendas_itens`, situação da conta em `jogos_lendas_conta`). Mudou a força de um item em `novoItem`/`COLARES`? Mude `BASE`/`FIXO` lá (o teste acusa). Item não conferido nunca é apagado, só não passa para outra pessoa.

## Lendas: mapa, rota e marcações (27/12/2026)
- `src/rota.js`: caminho pelas estradas e trilhas (`achaRota`). Em `lendas.js`: `S.rota9` = destino escolhido, `RT` = rota em uso (sem destino escolhido, ela leva à próxima masmorra), `luzRota` = luzes no chão, `S.marcas` = marcações do jogador (até 40), `toca9` e `cartaoM` = tocar no mapa, `PAG.lugares` = lista.
- Bússola: letras na borda do mapinha (`miniAnda`) e `rosa9` no mapa grande. Norte é para onde z diminui.
- Rota nas cidades inimigas: dois anéis por fora do muro e entrada só pelos quatro portões; trecho de estrada tapado custa 12 vezes mais.

## Lendas: magia do nível 300, teclas e aparência (27/12/2026)
- Cada profissão tem 6 magias em `poderes` (`classes.js`); a sexta abre no nível 300 e o efeito fica no fim de `src/grandes.js`. Mana em `GASTO` (`treino.js`).
- `S.hot[posição]` = número da magia naquele botão ou tecla; sempre ler por `hot9()` (`lendas.js`). O jogador troca em Meus poderes. `J.esp` e o automático (`m0` a `m5`) seguem o número da magia, não a posição.
- Brado do Guerreiro: quadrado de 3 SQM para cada lado (`BRADO`, `puxa`). Na masmorra em equipe quem aplica é o anfitrião (mensagem `px`).
- Subir de nível enche vida e mana (`ganhaXp`), menos em quem está caído.
- Roupa de mago: `src/mago.js`; o chapéu fica em `cor.cabeca` (0 a 3).
- Abertura: `#capa` em `base-lendas.html`, arte em `public/lendas-capa.webp`. Esc: fecha a janela, senão sai da tela cheia, senão abre a Pausa. Em volta da arte: moldura (`.cm`, `lendas-moldura.webp`, 9 pedaços), fundo `lendas-fundo.webp` e enfeite `lendas-florao.webp` na sobra.
- Ilha dos Demônios: barco do nível 350 (`min` em `mundo3.js`), criaturas a partir do 380 (`NV_ILHAS` em `classes.js`).
- Volume da voz: `poeVol`, `volVoz` (todos) e `volDe` (cada aliado, pelo nome) em `src/voz.js`; barras em `barraVol` (`lendas.js`), na sala de voz e em Gente. Quem mexer em `voz.js` precisa gerar de novo `public/voz.html`.
- Mago homem: `rude`, `ELEM` e `roda5` em `src/mago.js` (túnica reta, ombreiras, gola de pele, desenhos dos cinco elementos); a mulher continua com o traje de estrelas. Ladrão: touca `ninja`, no mesmo arquivo.
- Tela de viagem: `.cena9` em `base-lendas.html`, só com `transform`, para o barco não parar enquanto a ilha é montada; classe `lava` no submundo. Frases da abertura: no fim de `#capa`.
- Giro do guerreiro: `redemoinho` e `cacaGiro` (`lendas.js`) levam o herói de criatura em criatura no Giro do Leão, no Berserker e no Furacão de Aço; `J.cacaG` = tempo que falta. Machado: lado da lâmina em `geo` (`arma3.js`).
- Mago, elementos: `S.el9[magia]` = 0 fogo, 1 gelo, 2 morte; ler sempre por `elDe` (`lendas.js`). `podeEl` (pede 1 ponto no caminho) e nomes `NOMEL` em `runas.js`; cor por `tinge`, efeito por `efEl`. Botão `#btr` (tecla de trocar arma) gira todas de uma vez.
- Azrakar (chefe dos demônios, arte do Evandro): `src/azmarot.js`; corpo gerado por `azmarot.py` em `mod/azmarot.bin` (os pontos das rachaduras são os mesmos nos dois arquivos). Responde pelo nome antigo `arquidemo` em `monstros.js`, então o Juiz Sem Olhos também usa.
- Cores livres: `S.cor.x = { parte: '#rrggbb' }`; partes em `PARTES` (`lendas.js`), aplicadas em `vestePessoa` (`gente.js`), `mago.js` e na capa. O servidor só repassa essas partes e só cor em #rrggbb (`coresLivres` em `lendasVivo.js`). Tela: aba Cores em Mudar o visual.
- Família de demônios: `demonios.py` gera `mod/demo_*.bin`; alturas, cores da pedra e da lava em `FAMILIA` (`src/azmarot.js`). As juntas de lá precisam ser iguais às do `.py`.
- Cérbero (Boca do Inferno e Canil de Cinzas): `cerbero.py` gera `mod/cerbero.bin`; animação das três cabeças em `src/cerbero.js`; golpes em `cerbero9` (`lendas.js`).
- Trajes novos (28/12/2026): `nobre.js`. `eNobre(raça, classe, sexo)` diz quem usa; `vesteNobre` tira a armadura e veste por cima do corpo (mago, necromante, arqueiro, guerreiro, druida-lobo, assassino, pequenino andarilho); `vesteArqueira` é a elfa arqueira; `cabeloCurto`/`raboAlto` são os cabelos. Necromante mulher: `penas`/`coroa` em `mago.js`. Rosto do elfo: `rostoJovem` + pintura em `mod/g_elfo.jpg` (rodar `node jogos3d/gente/lista.mjs` se mexer). Cores livres do jogador valem em tudo.
- Cajados e varinhas em 3D: `cajados.js` (um desenho por arma, `FEITIO`); o quadradinho da mochila sai de `mod/cajados.webp` + `src/cajados-folha.json` (refazer se mudar um desenho). Punho do Inverno, grimório e foices seguem na folha pintada.
- Aura das criaturas conjuradas: `alma.js`, ligada em `monstro(..., { sombra: true })` (vale para quem conjura e para os colegas).
- Druida homem: `cor.simbolo` 1 = Lobo, qualquer outro = Viajante; druida mulher usa `vesteMago(..., 'folha')`.
- A tela de criar/mudar o visual nunca rola (`fixaTela`): não usar `scrollIntoView` nela.
- Uniformes (28/12/2026): `utensilios.js` tem cada peça em 3D (`FAZ`), os elementos que giram em volta do Mago (`elementos`) e `junta` (une as peças de cada osso para não pesar). Quem leva o quê: `equipa` (homens) e `SOLTO` (mulheres e magos das outras raças) em `nobre.js`. Desenho repetido no tecido: `TEMA` (cav, elem, folha, garra, sol).
- Invocar (Necromante e Druida): até 3 escolhidas (`ESCOLHE9`), em campo `limAlmas`. Celular: toque chama, segurar e arrastar escolhe (`dedoInvoca`); computador: a tecla abre e 1, 2, 3 ou clique escolhe (`abreEscolha`). No AUTO só a criatura de `S.rtc.cria`. Descartar da coleção: `descarta9`.
- Magias em volta do Necromante (sugar, peste, ceifador, legiao) caem em volta do alvo ou de onde mirou (`centro` em `grandes.js`).
- Criatura conjurada nunca passa de 2,05 m (chefe 2,5 m); zumbis voltam em corpo de cavaleiro (`ALMA9`).

## Lendas: experiência, chefes e historiador (28/12/2026)
- XP por nível: `precisa` em `classes.js` (100, 200, 400, 450 e depois o dobro da regra antiga). Sem nível máximo (`NV_MAX`). `completaXp` ajusta uma vez só os heróis antigos (`S.xp9`).
- Chefes: `DANO_CHEFE` e `atqChefe`. Não sobem com a armadura do herói. `levou`: em luta justa (`justa9`) um golpe tira no máximo 75% e há 1,5 segundo de fôlego; chefe muito acima do nível mata direto. `risco9` = aviso de perigo antes de entrar.
- Historiador: textos em `src/historias.js` (na ordem do número da masmorra). Criaturas, fraquezas e dicas saem das regras (`contoDe`). Missão por masmorra em `S.hist` (1 aceita, 2 cumprida, 3 paga). Elemento dos golpes dos chefes ainda não existe: entra com os encantamentos.
- Peçonhentas: `peco: 1` em `MONSTROS`; veneno em `venenoAnda`.

## Lendas: mapa maior e escondido (28/12/2026)
- Medidas: `ES` e `LADO` (primeira ilha), `R` e `LADO` em `ilhaCfg`/`vaiPara` (ilhas do mar). Campos de caça continuam do tamanho antigo.
- `ESTR` = estradas de verdade (iluminadas, sem criatura a menos de `NA_ESTRADA` metros; `longeRua`). `veredas` = caminhos que não são desenhados, usados só pela rota (`rota.js`) e pelas áreas de caça. `PORTAS` = masmorras, da mais perto para a mais longe conforme o nível. A saída norte precisa desviar do castelo.
- `TESTE_MAPA` em `lendas.js`: hoje `true` (masmorras e rota aparecem). Com `false`, a masmorra só entra no mapa depois de vencida e a missão do historiador aponta para um campo perto. Ao desligar, esconder também os círculos das áreas de caça, que entregam o caminho.
- `mapaNovo9`: ajusta uma vez só as marcações e a mochila caída dos heróis antigos (`S.mp9`).

**Elementais (28/12/2026):** `src/elementais.js` desenha os sete (`efogo eagua eraio egelo eterra epedra emata`), tudo feito em código, sem arquivo de modelo. As masmorras deles são as de número 91 a 97 (`ELEMS`), uma por ilha do mar, na 11ª porta (`portas10` em mundo3.js). Chefes: `elemental9` em lendas.js. Fraquezas: `ELS` em runas.js. Também aparecem nos campos de cada ilha (`TERRAS`).

**Necromantes e ceifadores (28/12/2026):** `src/ceifa.js` (`necromante`, `ceifador`): manto que balança, caveira, foice. O Ceifador da Morte mora nas masmorras 54, 86, 89 e 90 e nos campos dos demônios. O Necromante do Abismo (`necrodemo`) continua com o corpo esculpido.

**Tamanho e cara das masmorras (28/12/2026):** `src/enfeites9.js`. `tamanhoDe(tema)` dá o raio das salas, o do salão do chefe e a altura das paredes conforme a maior criatura (os corredores não mudam); `caraDe(tema)` dá os enfeites de quem mora lá. A quantidade de criaturas por sala continua igual. Só há 1 baú trancado de Ladrão por masmorra.

**Torre dos Magos (28/12/2026):** masmorra 98 (`MAGOS`), 12ª porta, só na Ilha das Bruxas (`porIlha`). `torre: 5` no tema = quantidade de andares e faz a escada subir; planta em `plantaTorre` (masmorra.js), prédio em `E.magos` (portais.js), magos e o chefe `arquimago` em ceifa.js. As páginas rasgadas ficam em historias.js.

**Ferramenta 3 em 1, cavernas e pesca (28/12/2026):** `S.corda` agora é a ferramenta (corda, pá e vara). `COVAS` (mundo3.js) = cavernas de entrar andando (`g`) e buracos cobertos, 7 na primeira ilha e 5 em cada ilha do mar, sem chefe (`EXTRAS` 904 em diante; 910 em diante, duas por ilha). Só aparecem no mapa depois de achadas (`S.cov`). Pesca: `pesca9` em lendas.js, no lago e na beira do mar.

**Ofícios e mercado (28/12/2026):** regras em `src/oficios.js` (materiais, fabricados, receitas e encantos, tudo com valor parecido entre as profissões). Material cai nas masmorras (`S.mat`), fabrica-se na mesa de trabalho (`loja:oficina`) e vende-se no mercado entre jogadores (`loja:mercado`, `server/src/lendasMercado.js`, mensagens `mk`). Vendedor do jogo não vende fabricado. Encanto preso à peça em `S.enc` (24 horas, só desconta em batalha: `gastaEnc`). Material ou fabricado novo: pôr também em `OFICIO` (lendasTroca.js); o teste `lendas-mercado.test.js` confere. Druida também faz `seiva` (vida aos poucos) e Mago `fonte` (mana mais rápida), no anel ou colar.

## Lendas: aliados, paladino e crossbow (28/12/2026)
- Aliado que não aparecia: `junta` em `avatar.js` parava em suportes vazios dos uniformes (malha sem pontos). Agora pula a peça com defeito e desenha o resto. Peça nova em `nobre.js`/`utensilios.js`? Confira como aliado também, não só no próprio herói.
- `semMg` (Pausa, desligado de fábrica): corta só a animação das magias dos outros. Área de acerto: recado `ar` (`contaArea`) e `zonaDe`; dano: `h` e `hn` (de quem cuida das criaturas), número com a classe `al`.
- Paladino: a cura fere em volta de quem foi curado (`feLuz`); curar um aliado dá 0,75 s de exaustão para se curar (`J.exC`). Lâmina Sagrada (2ª, id `martelo`, `J.laT`) reforça só golpe de perto. Oração (3ª) protege e dá 25% de ataque; `julgamento` (4ª) = 7 s imune e mais ataque; `asas` (5ª) = prende pela sombra 2,5 s, 3 inimigos + 1 por dom da segunda roda; `ceu9` (6ª) = 10 s de imunidade e ataque para todos. `J.imu` = imune, `J.foT`/`J.foK` = ataque extra. Chefes seguem com a trava de atordoamento.
- Besta: modelo em 3D em `besta` (`arma3.js`), na mão da frente. `MIRA9` gira arco e besta para apontar para o inimigo na pose de tiro (mudou a pose `arco`? meça de novo).
- Escudo: preso em `L_UpperArm` (`armaNaMao`), em pé ao lado do ombro; vale para Paladino e Guerreiro.
- Paladino usa duas armas: a da mão em `eq.arma`, a outra em `S.arm9` (fora de `eq`, não conta nos números). Use `noLugar`, `equipa9` e `deLonge` (`classes.js`) em vez de `S.eq[i.s]`. `duasArmas` completa os heróis antigos uma vez.
- AUTO: magia de cura tem porcentagem própria (`S.rtc.mc`, `CURAS9` em `runas.js`, `curaAuto`) e nunca entra na lista de ataque. Paladino e Druida.
- Mestiço (`mestico`): corpo do humano (`pessoaDe`) com `orelhaElfo` (`racas.js`); força igual em toda profissão (`jt`). Retratos: `mod/arte_r_mestico.webp` e `arte_rf_mestico.webp` (fotos do modelo; o Evandro pode mandar pintura).
- Clique no minimapa, na rota e na barra dos aliados não ataca (lista no `pointerdown` do `#palco`).
- Reforço no aliado: `BUFA9`, `J.bfA` e `daBuff` (`lendas.js`), recado `bf`. Enquanto a Lâmina Sagrada ou o Escudo do Arcanjo dura no Paladino, a mesma magia vai uma vez para um aliado (o botão brilha); com mais de um por perto, toca no nome dele.
- Saída depois do chefe: botão `#tel9` (`teleporte9` em `lendas.js`) enquanto `J.feito === 2`; não some com o Esc e vale em combate. "Sair da masmorra" da Pausa também deixa de pedir para sair do combate depois que o chefe caiu.
- Arcos: `PEGA` (`arma3.js`) diz onde a mão segura cada um, no meio da madeira. Arco novo na folha? Meça e ponha lá, senão a mão cai na corda.

## Lendas: luta do Paladino, mapa da equipe e AUTO (28/12/2026, tarde)
- Golpes de perto (Guerreiro e Paladino): movimento capturado `espada` em `movs3.json` (tirado de `movs2.json`), ligado por `GREAL` e `poseG` (`lendas.js`); `heroi.js` aceita `{ m, t, k }`.
- Magias do Paladino não cortam o ataque: `magiaSolta`, `J.mag9`, `magAnda`. Com o arco na mão o escudo não conta (`conta` em `classes.js`).
- Troca de arma: `trocaArma9`, logo depois do acerto (se o golpe está no ar, espera ele acertar: `J.troP`). Só a arma muda na mão. O boneco do aliado é refeito sem sumir (`montaAv`, `refaz9`).
- Magias (`grandes.js`): Escudo do Arcanjo 5,6 s com aura que fere em volta dele e dos aliados; Correntes da Sombra (`sombra`) prende 6 + 1 por dom, 2 s; Graça do Céu com lanças. Luz Sagrada deixa `chaoLuz`; Oração dá escudo de 12%; Lâmina solta onda. Flecha Cometa marca (`marcaC`, 20% a mais de dano da equipe, 5 s).
- AUTO: completo → só curas (`S.rtc.so`) → desligado (`proxAuto`).
- Mapa da masmorra: `revela` e `rastro` (`masmorra.js`); abre por onde cada aliado passa, e quem chega depois recebe tudo (`contaMapa`, recado `mp`). Aliado longe fica na borda do mapinha. Seta na equipe = ANDAR da masmorra em que o aliado está (não é nível): `setaNv`, `difAndar`, `vigiaAndar`.
- Escada de mão: `escada9`, `escAnda` e `poseEsc` (`lendas.js`). O herói se vira para a escada, desce ou sobe com mãos e pés, chega pela escada do outro andar e sai andando; a arma some da mão durante a subida. O aliado vê pela altura `e` no recado `j`. Torre (degraus) e corda continuam com a passagem antiga.
- Capa: em `fisica` (`heroi.js`), cada fileira do pano fica abaixo da de cima e não foge para os lados, para não embolar.
- Mestiço = humano com felino: `felino.js` põe orelhas, pelo no pescoço (só homem) e rabo com ossos próprios (`Rabo0..8` em `h.osso`), que balança dentro de `h.anima`; a cor vem do cabelo. Ladrão e Assassino: orelhas na cor do capuz.
- Itens no corpo: `equipa.js`. `codigo(item)` = raridade x 3 + final do nome (1 a 15; 0 = nada); `veste9(s)` = [arm, elmo, calca, bota, escudo], vai na ficha como `ap` (`lerFicha` no servidor). `PALV` = cores de cada um. `comItens(s)` troca as cores da roupa e o chapéu; `equipa` põe as placas medidas em volta do corpo; `capacete` só Guerreiro e Paladino, chapéu no Mago, capuz nos outros. Um vigia (`vst9`) veste de novo quando a peça muda. Na criação ficou só cabelo, pele, olhos, capa e corpo.
- Ranking de todos os jogadores: `server/src/lendasRanking.js` (nível, masmorras diferentes vencidas = `venc`, habilidades = `sk`; uma linha por pessoa, com o melhor herói). No jogo: página `ranking` (Pausa > Ranking e troféu da vila), recado `rk`. No app: `RankingLendas` em `src/components/Jogos.js`, rota `/jogos/lendas/ranking`.
- Escudo: preso no antebraço (`L_LowerArm`), com duas tiras de couro e fivela (`arma3.js`); um formato em 3D por nome de item (`escudo9` em `pecas.js`); o do Leão Dourado é a pintura do Evandro.
- Muro baixo no corredor (`and.bar` com `alt`): `muroPerto` (em qualquer ponto dele), `pulaMuro`, `muroAnda` (chega, sobe com mãos e pés, apoia, pula; 1,1 s) e `empurraMuro` (correr de encontro já sobe). A câmera passa por cima (`parede(x, z, true)`). O aliado recebe a altura em `e`.
- Rankings: `rankTela` na escolha de heróis; no app, aba Rankings da página Games (`JogosTab`), jogo por jogo. Blocos usa `jogos_fases` (fase 1, moedas = pontos); Ascensão usa `rpg_personagens`.
- Peças de vestir (28/12/2026): `equipa.js` molda as placas no corpo e `pecas.js` põe os enfeites. O NOME do item manda no ombro, cabeça, pulso e canela; a PROFISSÃO manda nas costas, gola e quadril (o jogador vê o herói de costas: enfeite novo tem de aparecer por trás). `nomes9.js`: nome -> código, atributo da pedra (`DOM9`) e `poePedra` (só item novo; o servidor confere em `lendasItens.js`, `PEDRA`).
- Ícones das peças: `node icones9.mjs [profissões]` tira a foto de cada peça e refaz `public/lendas-itens-<profissão>.webp`; depois aumente `V_ITENS` em `nomes9.js`. Precisa do servidor de teste (`srv.mjs`).
- Itens, parte 2 (28/12/2026): 34 nomes (`FIM` em `nomes9.js`: 6 por raridade + 4 botas de velocidade), figuras em `bustos.js` (corvo, cobra, dragão, rei...), 86 armas em 3D em `forja.js` (nome, raridade e efeito em `armas.js`), livros de magia (`livro9`, lugar `escudo` do Mago, Necromante e Druida), anéis (`anel9`) e colares (`colar9`, lista `COL9`).
- Elementos nos itens: chaves `d<elemento>` (mais dano) e `p<elemento>` (proteção), um por peça; contas em `forcaEl` e `levou` (`lendas.js`), limites no servidor em `lendasItens.js` (`ELEM`). `bateCom` diz com que elemento cada criatura bate, pelo nome.
- Ícones: `node icones9.mjs` (peças), `ARMAS9=1 node icones9.mjs` (armas) e `JOIAS9=1 node icones9.mjs` (anéis e colares); depois aumente `V_ITENS`.
- Monge (28/12/2026): classe `monge`; magias em `monge9.js`; roupa na função `monge()` de `nobre.js` (todas as raças e sexos passam por ela); poses `soco1`, `soco2`, `chute`, `voadora`, `palma`, `medita` em `GOL`; armas de punho nas duas mãos (`PUNHO9` em `forja.js`) e bastões (com eles usa o golpe de espada, `tipoArma`). Treino `punho`. Meditação entra no AUTO por % de vida (`CURAS9`). Cartão: `mod/arte_c_monge.webp` (feito do modelo 3D; trocar se o Evandro mandar pintura).

- Encantadora (28/12/2026): Zafira, NPC `encantos` em `mundo3.js`; encantos, forças e preços em `encantos9.js`. Fica na peça em `i.en = { k, n: 0..2, s: segundos de batalha que faltam }` e vai junto na troca, na venda e no presente; o servidor confere em `lendasTroca.js` (`ENCANTO`, `limpaEn`): encanto novo tem de entrar nos dois. Separado dos encantamentos dos jogadores (`oficios.js`).
- Ajustes de herói: `server/src/lendasAjustes.js` (`igualaA`: dá só as masmorras que faltam). Ao juntar duas cópias do mesmo herói, `venc` é somado (`somaVenc` em `lendasJunta.js`). A atualização do servidor espera as equipes saírem da masmorra (`deploy/auto-update.sh` lê `masmorra` em `/health`).

## Como fazer criatura, magia e movimento (29/12/2026)

- **Criatura do zero:** esculpir em Python (`hidra9.py` é o modelo), silhueta primeiro, detalhe maior na cabeça, escamas e pele no shader (`src/hidra9.js`). Meta: até uns 55 mil triângulos num chefe. Corpo novo para chefe, nunca só cor e tamanho.
- **Regra de luz da história:** ouro = heróis, Chamas e anjos; prata fria = mortos e Mirale; brasa = demônios e Abismo.
- **Herói orc:** `python3 gente/orc_bruto.py <g_orc.bin ORIGINAL do git>` e depois `node gente/lista.mjs`. Nunca passar o arquivo já alterado, senão engorda duas vezes.
- **Magias:** `src/magias9.js`. `EST` são os 12 efeitos (a cor é a chave, inclusive pela rede), `FORMA` o golpe, `VOA` o que voa, `LIVRO` os três golpes de cada chefe, `COMUM` o efeito dos golpes simples. Efeito que brilha: cor abaixo de 1,3, senão cega a tela.
- **Movimento:** `src/movimento9.js`. `vidaHeroi` e `vidaChefe` somam por cima da animação; `GESTO` são os gestos de cada raça na criação.
- **Antes de publicar:** fotografar dentro do jogo e mostrar ao Evandro.
- **Socorro dos novatos (29/12/2026):** `src/socorro.js`, só na primeira ilha (`!S.saiu`). A Íris fica escondida num lugar só da masmorra (`esconde`), não muda de andar e não aparece no mapa; quem acha tem as estantes marcadas. Em cada andar há uma estante com o pergaminho de saída (15 de ouro, ou o que a pessoa tiver). Ele fica em `S.sc9` = {f, s}, só vale naquela masmorra e some ao sair de qualquer jeito. A ferramenta 3 em 1 vem com todo herói (`novo` e `migra` em `classes.js`) e saiu da loja.


## Lendas: cidades, catedral e ruas (29/12/2026)
- Lugares na cidade são ditos pela bússola: `pol(graus, metros)` em `mundo3.js` (0 = norte, 90 = leste). Nada pode ficar em cima das ruas que saem do poço até os portões.
- `CASAS` (primeira cidade) e `casas8` (as outras): a ordem da lista é o número da casa salvo no herói que comprou. Só acrescente no fim.
- Tamanho das outras cidades: `MURO` e `CIDADE` em `vaiPara` (44 com muralha, 38 nas terras compridas). O porto acompanha pelo `DP`.
- Catedral: `catedralG(parte)` e `catedralB` (bloqueios) em `medieval.js`; lugar em `IGREJA`; o telhado some com o herói lá dentro. `TEMPLO` é a frente da porta.

## Lendas: loot, voz, corpo no ar e Monge (29/12/2026)
- **Loot em equipe:** `reparte` (quem cuida das criaturas sorteia uma vez só) manda tudo para `quemLeva` (o líder; se ele está longe, o aliado mais perto). Mensagem `lo`, lista `d`. Liderança: ação `lider` no servidor.
- **Baú do chefe:** `abreArca`. Dois itens por campeão, da profissão da masmorra (`profDe`, conferido: todas as ilhas têm as 9). Tabela em `CHANCE9` (`classes.js`): 5% Lendário, 20% Épico, 55% Raro. O segundo item nunca passa de Raro.
- **Queda da internet no campo:** quem volta recebe o mapa de quem cuida das criaturas. O recado `ad` leva só o dano que ele deu; nada volta à vida.
- **Voz:** `voz_quer` = estava na conversa e não saiu por vontade própria; `voltaVoz` entra de novo. `religa` cuida de quem ficou sem som. `ruido.js` limpa o microfone (RNNoise em `mod/ruido.bin` + distância do microfone).
- **Corpo no ar:** `corpo9.js`. Rolagem, mortais e o giro no bastão giram em volta do meio do corpo, nunca dos pés; `assenta` não deixa nada abaixo do chão. Rolando, o herói desvia da criatura, não atravessa.
- **Monge:** `rajada` = Sequência de Chutes, `chutegiro` = Giro do Bastão, `ruyi9` = o golpe grande do nível 100. Os nomes internos ficaram iguais por causa dos heróis salvos.
- **Jeito de lutar das criaturas (29/12/2026):** `src/criaturas9.js`. Papel de cada uma em `DE`; ritmo, dano, defesa contra arma e contra magia e habilidades em `P`. `golpe9` faz os golpes (combo, bote, pancada, giro, peste, tiro triplo, leque, chuva...).
- **Equilíbrio das profissões:** `EQ9` no fim de `criaturas9.js` = [golpe comum, magias]. Ritmo das habilidades: `alvoHab` em `treino.js` (90 no nível 100, 200 no 1000).
- **Magia de perto só com criatura ao alcance:** `PERTO9` em `lendas.js`, vale também no AUTO.
- **Efeitos do Monge e do Ladrão:** `src/estilo9.js`, por cima do golpe de cada magia.
- **Íris:** camponesa que anda perdida (`anda9` em `socorro.js`, sem usar `mas.rumo`, que é das criaturas). A estante abre uma janela com o pergaminho e a comida (`S.ceia9`, uma vez por andar).
- **Cobras:** `cobra9.js` (serpente, esgoto, víbora do deserto e basilisco), tudo em código. O corpo é refeito a cada quadro ao longo de uma curva. `bancada9.js` monta uma página só para fotografar criatura (npx esbuild e `foto([...])`).
- **Mortos do Necromante:** `morto9.js` por cima de qualquer criatura (`sombra: 'morto'`). +25% de ataque, 15% de crítico em dobro, 60 a 90 segundos.
- **F5:** dentro do jogo recarrega só o jogo. Se a página inteira recarregar, `JogoDestaque` (src/components/Jogos.js) reabre o jogo que estava aberto.

## Lendas: experiência, segunda versão (29/12/2026, noite)
- `limiteXp(n)`: primeira ilha do 0 ao 100 (20 masmorras); ilhas do mar do 100 ao 1000, a mesma quantia em cada uma (96 masmorras). Cada masmorra pode ser vencida `VEZES9` (4) vezes e depois fecha por 12 horas (`S.pas9`, `S.esp9`, `contaVez9`). São 464 vitórias do 0 ao 1000, uns 2 níveis e meio por vitória no mar.
- `verbaXp(n, nv)` = XP de uma vitória; `PARTE9`: 40% nas criaturas (`e.fx`, some quando a verba acaba: `J.xpG`), 10% no chefe, 50% ao abrir o baú do chefe (inteiro para cada um da equipe).
- Campo e grutas: `criaturasNv(nv)` = quantas criaturas, no mínimo, para um nível (240 do nível 250 em diante, uns 15 minutos).
- Masmorra é para equipe de 4 ou 5 (`EQUIPE_MAX` = 5): criaturas e chefes mais fortes em `poeIni`; na primeira ilha as criaturas acompanham o herói até `nvAte`.
- Mira automática das magias em área: `grupo9` em `mira.js` (toque rápido = onde há mais criaturas juntas; segurar ou arrastar = o jogador mira). No AUTO, magia em área não sai numa criatura só quando a regra pede mais.
- Criaturas invisíveis para a equipe: quem não tem uma criatura da lista do dono pede de volta (`fa`), e `contaIni` aceita criatura sem sala (emboscada).
- Dividir loot e ouro: `divide9.js` e página `racha`. `S.cac9` marca o ouro e os itens que vieram pela equipe; vende só Comum, Incomum e Raro sem encanto, na cidade; o ouro vai por `TR.envia`.
- Portal da cidade: `vaiCidade`/`chegaCidade`/`prtAnda` (pergaminho, portal na frente, saída de outro portal).
- Mãos de osso: `maos9.js` (juntas dobradas na placa de vídeo), usadas no efeito `prata` dos chefes.
- Assassino: `sombra9.js` (vultos, rasgos, rastro, adaga, fumaça); poses `estoca9`, `girofaca`, `adagax` e `mergulho` em `GOL` e `corpo9.js`.
- Criaturas conjuradas: `magiaAli` usa o livro de magias do chefe copiado (`F9A`) ou a habilidade da criatura comum (`G9A`); o dano vai para os inimigos.
- Item certo para a pessoa certa: `destino9`/`ganho9` em `divide9.js`, `reparteItens` em `lendas.js`; cada um conta à equipe a força do que veste (`fq`).
- Alcance das magias: `PERTO9` e `alcM9` (medida própria, ou a da mira em `mira.js`). Sem criatura dentro dela, a magia não sai e não gasta mana. Cura e reforço são livres.
- Livro de magia: `livro3.js` (`arma3` separa as capas, `flutua` move; `raiz.userData.mag9` = quando a magia saiu).

**30/12/2026.** `movimento9.js`: `e.dm`/`e.q` podem faltar no convidado; nunca deixar NaN chegar ao corpo. Equipe: `semSinal(o)`, `paraSala`, recados do servidor `venceu`/`pegou`/`premio` (`lendasVivo.js`), `S.pr9` = masmorras já pagas. `encantos9.js`: forças 3 a 5 são as da primeira ilha. `povoados9.js`: vilas dos Pequeninos, Mestiços e Monges. `chao9.js`: golpes que saem do chão (ossos e rochas). Ping: recado `pi` (`rede.js`, `msAgora`). `S.cfg9`: configurações do herói. `REC9` em `classes.js`: recargas em segundos reais. Nunca ler LINK_STATUS de programa que ainda não terminou: congela a página.

**Montarias e loot (30/12/2026).** `montarias9.js`: modelo, animação e `postura` de quem monta; `J.mt9` é a montaria em uso, `S.mt9` as compradas, `S.mtA` a escolhida; no recado `j` vai `w` = qualidade + 1. Loot: `ajudei9(e)` diz se a pessoa ajudou; `J.ajD` guarda em quem ela bateu.

**Montarias novas, céu e mapa (30/12/2026, madrugada).** Corpos esculpidos por `esculpe_mont.py` (precisa de `fast-simplification`) → `mod/m_*.bin` + `mod/montarias.json`; `gente/lista.mjs` empacota cada um em `public/jogos/p-m_*.gz` e o jogo só baixa quando alguém monta (`carregaM`/`jaTemM`). Número guardado = 100 + tipo × 10 + qualidade (`ORDM9`, `daM9`); `BONUSM9` em `classes.js` é o bônus de quem combina. Superfícies de bicho (pelo, crina, couro, pano, osso, pena): `couro9.js`. Subir e descer: `andaM`, `PULO9`, `J.des9`, `vaiM9`. Céu: `ceu9.js` (`passa`, `serra`, `CONST` = estrelas reais vistas do sul do Brasil). Olhar para cima: `J.olh`/`olha9`. O contorno preto saiu (`forca` 0 em `anime.js`); no lugar, sombra macia nas dobras. Vilas: `fazPovos` põe longe da cidade.
- **Projéteis e elemento (30/12/2026):** `projeteis9.js` (fogo, shuriken, adaga, `cravadas`), `espiritos9.js` (`tiroEl`: caveira, gelo, pedra, raio; `espirito9` com alvo), `elVis()`/`toqueEl()`/`estadoEl()` em `lendas.js` (o elemento que aparece no golpe e o estado que a arma deixa). Rastro das montarias: `rastro9.js`.
- **Cervos (30/12/2026):** `esculpe_mont.py cervo sombrio` (leva ~2 min); 183 = Celestial, 193 = Sombrio; ter um tranca o outro; bônus para todas as profissões em `classes.js`. Quem voa passa por cima de pedra e árvore: `passa9` em `mundo3.js` (altura e copa vão no 4º e 5º valor de `bloq`).
- **Força das ilhas:** `pisoNv`/`pisoCampo` em `classes.js`. Teto do submundo: `u.teto` em `ceu9.js`. Lava: `fazLava` em `masmorra.js`. Mar com ondas: `mar` em `mundo3.js` (lê a distância até a areia numa textura).

## Lendas: pacote da manhã de 30/12/2026
- **Lista de heróis:** `giraH`/`giraLista` em `lendas.js`: 24 fotos numa tira (guardadas por aparência em `GIRA9`), feitas aos poucos para não travar.
- **Caça mansa:** `caca9.js` + `esculpe_caca.py` → `mod/caca.bin`. Fica em `caca9.l`, FORA de `J.ini` (não é inimigo, não pesa na rede, o AUTO ignora). `comCaca()` junta as duas listas só para levar golpe. Conta golpes, não dano. Comidas novas em `SO_CACA` (a Rosa não vende).
- **Bandeira e casas:** `bandeira9.js` (`S.band`, formatos e símbolos ganhos por masmorra em `S.venc`), `casasAnda` põe o mastro nas casas do herói e a placa nas outras. Casa caprichada: `nobre` em `medieval.js casa()`.
- **Aparência:** `S.look = { elmo, arm, calca, bota }` com o código do desenho (-1 = cabeça descoberta); `veste9` usa por cima do que está vestido.
- **Chapéus de mago:** `est` em `chapeuNobre` (`nobre.js`): 0 clássico, 1 caracol, 2 aba dobrada na esquerda, 3 baixo e quebrado, 4 ponta caída com pingente. Sai do código do item (`S9 % 5`).
- **Ceifador:** `esculpe_morte.py` → `mod/morte.bin` (crânio, queixo, capuz), usado em `ceifa.js`; golpes `some`, `ceifada`, `sentenca` em `criaturas9.js` (papel `ceifa`), `G9.some` faz a troca de lugar.
- **Diário:** `diario9.js` (textos por ilha) e página `diario`. Só mostra o que está em `S.venc`.
- **Mercado de Montarias:** `feira9.js`, só na primeira ilha, fora do muro a leste. `povoEm` devolve a feira como lugar de paz; nada nasce em `naFeira`. As montarias à mostra carregam uma a uma em `feiraAnda`.
- **Acampamento:** `acampa9.js`, `acampa9`/`campAnda`; recados `acp` e `acd` para a equipe. Sentado = `J.sen9` (0 a 1), pose do tapete.
- **Virada do ano:** `virada9` em `cenas9.js` (23h de 31/12 às 2h; dez minutos de queima à meia-noite, sempre noite), recado em `anoNovo9`. `globalThis.__rel9` adianta o relógio nos testes.
- **Circo:** `circo9.js`: `montaCirco` (cenário) e `espetaculo` (6 números, 156 s, pelo relógio), chamado em `cenas9.js`. `a.rx` = mortal em volta da barriga.
- **Criaturas cercam:** em `pensa`, quem acha outra na frente dá a volta (`e.gx9`).
- **Pescaria:** `pesca9.js` (`cenaPesca`), `pesca9`/`pescaAnda`/`guardaPesca` em `lendas.js`. O aviso de peso usa `J.pesH`; antes dividia `J.pes9` com a pesca e travava a vara.

## Lendas: pacote do meio-dia de 30/12/2026
- **Porto e estaleiro:** `porto9.js` (`montaPorto`, `vidaPorto`), só na primeira ilha; terreno achatado em `lisoP`; lugar de paz em `povoEm`. `emP(x, z)` = medida do porto (z cresce para o mar).
- **Entradas únicas:** `entrada9.js`: guardião + coroa + caminho por cima do desenho de cada povo (`portais.js`). `tabela9` garante que nenhum trio se repete; mudar a ordem de `QUAL` muda as combinações.
- **Domar:** `CACA9.urso` e `CACA9.leao` (`dom`, `id`), `doma9`/`ferasAnda` em `lendas.js`, `S.laco` e `S.domF`. Montarias 201 e 212, corpo das formas do Druida (`feraM`).
- **Revoada de Fadas:** `fadas9.js`, montarias 170 a 172.
- Golpe em `bate(nome)` precisa existir em `GOL`: nome que não existe derruba o quadro inteiro.

### Régua das criaturas (Evandro, 30/12/2026): nada entra sem isto
1. Corpo próprio: a silhueta diz que bicho é, mesmo em sombra. Não copiar outro bicho e trocar a cor.
2. Anatomia certa: músculos, cintura, patas, focinho e cabeça da espécie; cores vivas (juba de leão nunca preta).
3. Bicho solto não usa armadura nem sela; montaria usa sela, sem espinho onde o herói senta.
4. Movimento próprio: passo, corrida e parado da espécie; olha em volta, vira, anda para os lados.
5. Pé no chão: conferir na ladeira (`ladeira9`), sem flutuar nem afundar. Enfeites também acompanham o terreno.
6. Fotos de quatro lados e uma dentro do jogo, olhadas antes de publicar.
7. Bicho raro de montaria: lugar e hora certos (`lugaresR`, `janelaR`); nunca mostrar a chance.

## Cidade viva (30/12/2026, tarde)
- `cidade9.js`: moradores, idosos, crianças e Campo de Treino. `praca9.js`: fonte, bancos, pombos. `campo9.js`: o campo de treino.
- Saia de morador é presa às pernas (função `cose` em `aventureiro.js`): não usar saia dura, a perna fura o pano. Homem não usa saia.
- `CASAS` (mundo3.js): o nono valor é para onde a casa olha; usar sempre `giroC(c)`. Nunca mudar a ORDEM da lista: o número da casa fica gravado para o dono.
