// Realyz Lendas: o que o historiador conta de cada masmorra (pedido do Evandro, 28/12/2026).
// A ordem é o número da masmorra (1 a 90, o mesmo de FASES em classes.js). Antes da barra: nome da missão; depois: a história, que continua a frase de abertura (txt) da masmorra.
// Criaturas, fraquezas e dicas NÃO são escritas aqui: saem das regras do jogo (contoDe), para nunca mentir.
import { FRACO, EL } from './runas.js'; import { MONSTROS, faseDe } from './classes.js';
const H = `A primeira Chama|Ossário era capitão da guarda da vila. Quando a Torre acordou, ele mandou fechar a cripta por dentro para salvar o povo. Morreu cumprindo a ordem, e continua cumprindo.
O fio que não solta|Os caçadores seguiam um fio prateado achando que era riacho. A Mãe das Teias guarda a roupa de cada um, bem dobrada, ao lado dos ovos.
O rei que não paga|Os besteiros juraram servir até receber o soldo. O Rei sem Coroa nunca pagou, então ninguém foi dispensado. Quem entra é tratado como cobrador.
A página congelada|A bruxa procurava num livro o jeito de parar o inverno. Achou, leu em voz alta e errou uma palavra. Os bruxos que estudavam com ela ainda não notaram que morreram.
O martelo sozinho|O último ferreiro ensinou a forja a trabalhar sem ele. Ela aprendeu bem demais: fez golens, fez armas e fez o Colosso para proteger o estoque de todo mundo.
Raiz e fome|Era o jardim da rainha antiga. Enterraram com tudo dentro, flores e jardineiros. A Rainha do Musgo cuidou das plantas do jeito dela, dando de comer.
Juramento esquecido|O cavaleiro pediu ao trovão força para nunca dormir no posto. O trovão deu. Já se passaram trezentos anos, e ele está cansado e muito irritado.
O aviso do oráculo|Os peregrinos pagavam para ouvir o futuro. No último dia o oráculo respondeu a todos a mesma coisa, "água", e a porta não abriu mais.
O portão aberto|Do outro lado do portão havia uma cidade. O Guardião ficou de costas para o fogo segurando a porta até virar cinza com ela. Ainda acha que você é o incêndio.
O dragão que engoliu o sol|Os mais velhos deixavam ouro na porta em agradecimento. Os mais novos vieram buscar o ouro. Desde então Auraz não separa visita de ladrão.
O sono das raízes|Uma expedição inteira acampou aqui numa noite de chuva. Acharam as barracas armadas e a fogueira morna. A Avó tece devagar, mas nunca desmancha um ponto.
Quem acende as lanternas|O coveiro perdeu a voz no dia em que enterrou a própria família. Ele acende uma lanterna para cada um que ainda vai chegar. Ontem acendeu mais uma.
Jantar às oito|O Conde mandou tapar as janelas para a esposa doente não ver o sol. Ela sarou, e ele não deixou ninguém abrir. Os criados servem até hoje, com o que restou deles.
O desafio do inverno|Hroldar era o orc mais forte do norte e já não tinha com quem lutar. Gritou para a neve até ela cair em cima dele. O gelo guardou o corpo e a raiva.
A última página|A sacerdotisa desenha nas paredes todo guerreiro que entra, antes da luta. Até hoje ela acertou o final de todos. Você pode ser o primeiro erro.
A plateia fantasma|O mestre prometeu um espetáculo que ninguém esqueceria e trancou a tenda. Os artistas repetem o número toda noite, e falta sempre um voluntário.
A estrela que falta|Ela deu os olhos em troca de enxergar mais longe. Viu uma estrela se mexer, vir na direção dela e sorrir. Os ajudantes ainda anotam o que ela grita.
O coração de pedra|Os mineiros ouviram a batida e acharam que era máquina. Cavaram até o peito de Magmor. Ele não acordou com raiva: acordou com dor, e isso é pior.
A vila de um homem só|As folhas cobriram as casas em um só outono. O cavaleiro limpa as portas todo dia, uma por uma, e expulsa qualquer um que não more ali. Ninguém mora ali.
A última Chama|Nivara já viu cem heróis pedirem a Chama. Ela pergunta a todos por que querem, e congela quem mente. A tempestade lá fora é só a respiração dela.
O preço da ponte|Grimbok começou cobrando moedas. Depois botas, depois dedos. A ponte inteira hoje é feita do que ele recebeu, e range quando alguém tenta passar de graça.
A fila de pedra|Os trolls fugiam de Hrungir quando o sol nasceu. Ele também virou granito, só que não parou. Anda devagar, e a pedreira treme para avisar.
O caçador da lua|Hati uiva quando a lua cresce, e a alcateia obedece. Dizem que ele engoliu um pedaço dela, e que é essa luz que aparece no fundo da garganta.
A festa que não acaba|Um noivo entrou para dançar só uma música. A família ainda o espera na praia. O Rei Velho gostou tanto dele que o deixou em pé ao lado do trono.
O cheiro que sobra|Os netos dela saem para caçar no escuro e voltam antes do primeiro raio de sol. A Mãe Skadegard deixa a entrada aberta: a comida costuma vir sozinha.
Um entra, outro sai|Gorzag foi escravo nesta arena e quebrou os grilhões com os dentes. Podia ter ido embora. Preferiu ficar com a chave.
O freguês não tem razão|O Ciclope aceitou o serviço por um olho novo. Os orcs nunca entregaram. Agora ele testa cada machado em quem aparecer perguntando o preço.
Sem linha para voltar|Asterion conhece cada curva pelo som dos passos. Os que marcaram o caminho com giz acharam depois outras marcas, feitas com chifre, mostrando a direção errada.
O lobo sem sela|Vinte domadores tentaram montar nele. As selas estão penduradas na parede do fosso, e nenhuma está inteira. Os outros lobos só comem quando ele deixa.
A palavra quebrada|Os chefes juravam lealdade diante deste trono. Orco cobra juramento quebrado, e aqui não sobrou nenhum inteiro. Ele castiga primeiro e pergunta depois.
A flor do escuro|As flores daqui só abrem com sangue quente por perto. A Guardiã colhe uma por visitante, e o jardim nunca esteve tão bonito.
O pedaço que sobrou|Andvar guardou uma ponta da corrente dizendo que era lembrança. Quem segura escuta o lobo preso do outro lado. Ele parou de dormir e não larga.
A tinta molhada|O Sonhador escreve de olhos fechados. Quando risca uma linha, alguém no mundo acorda gritando. A sua história está no meio, e ele acabou de molhar a pena.
O passo que falta|A ponte tem mil adagas enterradas no chão e cada uma tem um nome. A Lâmina Gêmea perdeu a irmã aqui e procura quem segurava a adaga número mil.
A palavra que apaga|Nyssara era só a conselheira. Numa noite cochichou uma palavra no ouvido da rainha, e as velas nunca mais acenderam. A corte se ajoelhou no escuro.
A casa de costas|Para entrar é preciso pedir que a casa vire de frente. Ela vira. Só que depois não vira de novo, e a Baba Yaga já colocou mais um prato na mesa.
A noite acordada|As mães cantam o nome dela para as crianças dormirem. A Cuca escuta todas as canções e guarda cada nome. As cobras dela já aprenderam a letra.
O banquete de Circe|Os marinheiros beberam e viraram bicho. Circe diz que não mudou ninguém, só mostrou o que já estava por dentro. Os lobos do jardim fazem que não com a cabeça.
Coragem roubada|Soldados que voltaram daqui tremem até com vento. As harpias levam a coragem para forrar o ninho, e Celeno dorme em cima da maior parte.
Três chaves|A sombra pede que você escolha um caminho. Os três chegam nela. Quem escolheu rápido demais virou placa na encruzilhada.
Casca quente|Caçadores levaram um ovo daqui e o venderam no porto. O porto pegou fogo na mesma noite. A Escamaverde contou os ovos de novo, e continua faltando um.
A porta trancada por fora|Kharzed prometeu aos servos que virariam dragões. Um ou outro virou. Os demais viraram exemplo, e o culto cresceu mesmo assim.
O gelo escuta|Uma tropa passou pela garganta cantando para espantar o medo. O eco ainda canta, com as mesmas vozes. Vharon gosta da música e quer mais cantores.
A sombra engolida|Nyxara fugiu da luz a vida inteira, até perceber que podia comê-la. Hoje a tocha apaga primeiro, e só depois vem o bater de asas.
O ouro dos outros|Sete reis juntaram exércitos para matar Ignarok. As coroas estão derretidas numa só poltrona. Ele deixou um espaço para a oitava.
A conta perdida|Foi num ano de peste. O coveiro contava em voz alta para não esquecer ninguém, até uma voz lá de baixo começar a contar junto. O Glutão ainda está somando.
Segunda aula|Osvalt dava aula de medicina e detestava perder paciente. Descobriu como não perder nenhum. Os alunos dele nunca mais faltaram.
O véu frio|Ela morreu na véspera do casamento, de véu e tudo. Toda noite percorre os corredores procurando o noivo. Confunde muita gente, e o abraço dela é gelado.
A coluna vazia|O Bispo quis uma igreja que durasse para sempre, e pedra racha. Osso, segundo ele, tem mais fé. Os fiéis concordaram em ficar.
A caixa esquecida|Sem alma, Malgor não sente fome, sono nem pena. Manda os mortos cavarem o mundo atrás da caixa. No fundo, torce para alguém achar antes dele.
As três respirações|Cérbero deixa entrar qualquer um. O trabalho dele é não deixar sair. Uma das cabeças sempre finge que dorme, e nunca é a mesma.
O desejo atendido|Lilura pergunta baixinho o que você mais quer. Os que responderam estão sentados no jardim, sorrindo, com raízes nos pés.
Quem puxa a corrente|Brazul foi condenado a carregar as correntes dos outros. Gostou do barulho. Hoje ele faz as correntes e escolhe o pescoço.
Onde a luz desiste|Jogaram uma pedra no fosso para medir a altura. Dias depois ela voltou, quente. Umbragor devolve tudo o que cai, menos gente.
O trono do Abismo|Azrakar já teve um céu com o nome dele. Caiu com a corte inteira e construiu o trono no lugar onde bateu. Ele não quer o seu reino, quer companhia na queda.
O tempero|Ulfa já cozinhou dois reis e reclamou que o segundo estava salgado. Ela prova o caldo com um dedo do tamanho de um braço, e a colher é um remo.
Quem responde|Dois irmãos gritaram aqui para brincar. O eco pediu ajuda com a voz de um deles, e o outro foi buscar. O Eco agora sabe duas vozes.
O rio parado|A aldeia rio abaixo ficou sem água e mandou gente ver o motivo. A barragem cresceu. Rangedor agradece o material e espera a próxima visita.
O lobo que alcançou|Skoll corria atrás do sol. No dia do eclipse chegou perto demais, e o pelo ficou branco. Desde então não tem medo de nada que queime.
Os irmãos da ponte|A briga era para decidir quem ficava com o lado do sol. O sol resolveu. Quando alguém pisa no meio, os dois lembram do assunto.
Quem segura a corrente|Urzak perdeu um braço para a primeira fera e fez dela a melhor caçadora. Diz que não doma pelo medo, e sim pela dívida.
Ferro vermelho|Os mineiros diziam que a parede sangrava. Drugar mandou cavar mais fundo. O machado feito com o primeiro minério nunca precisou de fio.
Ossos novos|Mogra fala pelos mortos porque foi ela quem calou todos. Cada chefe que duvidou do futuro que ela leu virou peça do próximo jogo.
A largura dele|Um exército tentou passar por aqui um a um. Táuron também lutou um a um, o dia todo. Ele tem uma cicatriz por soldado e nenhuma nas costas.
O prego vazio|Vharg venceu novecentos e noventa e nove chefes e pendurou os escudos por respeito. Quer fechar a conta antes de morrer, e está com pressa.
Não pare de olhar|Aracnis cria órfãos de verdade, com carinho de verdade. Só que cresce neles o que ela quer que cresça. Os casulos do fundo são os mais velhos.
O preço nas costas|Dá para comprar um dia da juventude ou o nome de um inimigo. O Mercador entrega na hora e só cobra depois. Ele perdeu o rosto no primeiro negócio.
A estrela tapada|Astrel desceu ao poço para ajudar a estrela. Subiu sem brilho nos olhos e mandou lacrar a boca. À noite alguma coisa ainda bate na tampa.
A prova final|Sorn já deu a prova a quatro mil alunos. Fica triste a cada um, de verdade, e chama o próximo. Dizem que ele quer muito perder.
Oito tronos|A cada trono Lolvira contou uma mentira para um povo diferente. Todos acreditaram e todos mandaram tributo. Ela senta no centro e sente quando algum fio treme.
A colheita|Belarda ganhou todos os concursos da feira por vinte anos. Os jurados nunca voltaram para contar o que tinha no adubo.
O que ele mói|O moleiro roubava na farinha, e a vila fez justiça na viga. Na manhã seguinte o moinho estava rodando, e o pão tinha gosto de despedida.
A terceira estrofe|Os pescadores amarram cera no ouvido para passar. Um deles quis ouvir só um pouquinho. A Iara cantou o nome dele, e a lagoa ganhou mais uma sombra.
Do outro lado do vidro|A bruxa ficou presa no espelho e aprendeu a trocar de lugar. Quando a imagem piscar antes de você, já é tarde para quebrar.
Um olho para três|Quem está com o olho manda, quem está com o dente come, e a terceira espera a vez com muita raiva. Nenhuma delas gosta de esperar.
O que voltou|Karnoth deitou entre os ossos para morrer em paz. Os servos do culto não deixaram. Ele voltou sem fogo e sem perdão, e ainda não decidiu quem culpar.
A parede tem pulso|Ergueram a forja em volta de Pirrana dormindo, para aproveitar o calor. Ninguém pensou no que aconteceria quando ela sonhasse.
O vento do penhasco|Zefiria não persegue ninguém. Ela passa voando e o vento faz o resto. Os filhotes esperam lá embaixo de boca aberta.
O lago de vidro|Glacior passa o dia admirando o próprio reflexo. Se alguém pisa no lago e arranha o vidro, ele leva para o lado pessoal.
Uma moeda|Aurion conhece cada moeda pelo som. Um ladrão devolveu tudo e pediu desculpas de joelhos. Está ali, no meio do tesouro, coberto de ouro.
Ninguém morre aqui|O Doutor Sutura prometeu a uma mãe que salvaria o filho dela. Salvou, do jeito dele. Agora não aceita dar alta para ninguém.
O mestre em casa|Vesper escuta passos no andar de cima toda noite. Foi ele quem trancou o quarto. Os espectros da casa ainda recebem ordens do antigo dono.
O sino dos caixões|Penduraram os mortos para a enchente não levar. O Sineiro subiu para arrumar uma corrente e nunca desceu. Quando venta, ele toca chamando você.
A cabeça que falta|A Costura foi feita de sete soldados, e cada um quer ir para um lado. Só concordam numa coisa: precisam de uma cabeça que pense por todos.
A lista|O Porteiro esqueceu o próprio nome de tanto ler o dos outros. Se alguém dissesse, ele poderia descansar. Mas ele não deixa ninguém terminar a frase.
O último degrau|Molgrath sussurra em cada degrau um erro que você cometeu. Quem para e escuta senta, e quem senta vira o degrau seguinte.
Muitos latidos|Eram trinta cães. A fome foi juntando um no outro. Sobraram três cabeças e a memória de todos, e cada uma lembra de um dono diferente.
Bis|Vermília só morre no palco, e a plateia pede bis. Já morreu dez mil vezes e está cansada do papel. Ela quer que você faça a cena no lugar dela.
A moeda certa|O Barqueiro cobra a moeda que você mais tem medo de dar. Uns pagam com uma lembrança. Os que tentaram enganar remam para ele até hoje.
A pena|O Juiz arrancou os olhos para julgar todo mundo igual. Todo mundo igual, para ele, é culpado. O recurso é apresentado com espada.
A primeira semente|Verdugal plantou a ilha inteira para ter companhia. Os trolls cortam as filhas dela para fazer ponte, e cada golpe de machado dói nela também.
O que sustenta|Monólito segura o teto do mundo com as costas desde antes dos orcs. Quando você luta com ele, a ilha treme. Vença sem demora e a pedra volta a dormir.
A tempestade presa|Os elfos negros tiraram Voltara do céu para acender as cidades. Ela viu o outro mundo lá de cima, e grita sobre ele em cada trovão. Só que ninguém entende.
A água que lembra|Abissara é feita de promessas quebradas na beira do rio. Quem se olha nela vê o rosto que tem do outro lado do espelho.
O chão acordado|Terrakan dormia, e o ouro dos dragões era o cobertor dele. Tiraram moeda por moeda. Agora ele anda, e onde ele pisa nasce um buraco.
O frio que pensa|Nevrasca aprendeu a falar com os mortos guardados dentro dela. Agora sabe mil segredos e só repete um: do outro lado também é inverno.
A primeira chama|Ignaroth acendeu as vinte Chamas quando o mundo era escuro. Depois os homens apagaram o nome dele. Ele quer ser lembrado, nem que seja queimando.
A luz do último andar|Morvane já foi o melhor aluno da ilha. Construiu a torre para olhar o outro mundo de perto, e alguém de lá olhou de volta. Hoje ele acende a luz toda noite, para que saibam por onde entrar.
A mãe do gelo|Nanuka criou metade dos ursos do sul. O povo da vila deixava peixe na porta dela, até o inverno em que o peixe acabou. Ela entendeu como quebra de promessa.
O uivo sem lua|Garm uiva para uma lua que ele viu cair. Ninguém mais viu, mas o buraco onde ela caiu existe, e fica debaixo do gelo.
A fiandeira fria|Kristalla não come o que pega. Ela guarda tudo em vidro, arrumado por povo: um humano, um elfo, um anão, um orc. Está faltando uma peça na coleção.
A pegada|Grumdar foi homem, um dos primeiros que vieram desbravar o sul. O frio fez uma proposta para ele não morrer, e ele aceitou sem ler até o fim.
O empurrão|Ymsgard empurra a parede da fenda há séculos. Quem chega perto escuta batidas do outro lado, respondendo.
A caminhada|Presa Velha desistiu de morrer quando sentiu cheiro de folha verde subindo do gelo. Aqui não cresce nada há mil anos. Ele fica de guarda em cima do lugar.
O que bate devagar|Isvard esfriou a terra inteira para esconder alguma coisa que estava viva lá embaixo. Ele não é a prisão. É a tampa.
A luz do sul|Borealis dança no céu para distrair quem olha. Enquanto todo mundo olha para cima, ninguém pergunta o que tem embaixo.
A última linha|Khenti escreve tudo o que acontece no mundo. Quando ele viu a Torre quebrar, escreveu o motivo. É a única página que alguém arrancou.
O chão que anda|Os escaravelhos empurram o sol de volta para o céu toda noite. Desde que o sol parou, Casco de Ouro empurra outra coisa.
A sede|Rashid jurou guardar o poço para a filha, que foi buscar ajuda. Ela voltou velha, e ele não reconheceu.
Todas olham para lá|Esteno transforma em pedra quem entra, para que não siga em frente. As estátuas olham para a pirâmide do fim, como um aviso.
O vendedor|As miragens de Hassar são janelas para Mirale. Ele vende aos vivos a vista do rio de lá, e aos de lá a vista do nosso sol.
De costas para a porta|Os mil guardas de Amenrá não protegiam o rei. Protegiam o mundo dele. A primeira das três chaves está na mão que nunca abriu.
Cinco bocas|Cada cabeça de Lernaia guarda uma parte do mesmo segredo e não confia nas outras quatro.
O pedaço de sol|Os antigos esconderam luz para quando ela faltasse. Terracota não entendeu que a hora chegou.
A terceira pergunta|A primeira é quem você é. A segunda é quem está do outro lado com o seu rosto. A terceira ela só faz para quem erra a segunda.
A que aponta para baixo|Neferkal fechou o caminho das brasas com o próprio corpo. Vencer a guardiã é abrir a estrada dos demônios. Não existe outra.`.split('\n').map((l) => l.split('|'));
// páginas rasgadas da Torre dos Magos: só o começo do segredo da guerra final (pedido do Evandro, 28/12/2026). Faz sentido mais tarde, no mundo reverso e na guerra do céu
export const PAGINAS = ['Medi a luz do último andar. Ela não sai da torre. Ela chega.', 'Os paladinos rezam de madrugada, quando acham que ninguém ouve. Contei as vozes: eram doze. A resposta veio com treze.', 'Abri um elfo adormecido em sonho. Dentro dele havia outro sonho, e esse tinha asas.', 'São três andares, e não dois. Um embaixo, um aqui. O terceiro não está no meu mapa porque fica em cima dele.', 'Quando a última porta de baixo se abrir, a de cima abre junto. Não contem ao Conselho.'], ULTIMAS = 'Você acha que a guerra é entre dois mundos... Olhe para cima, criança. Eles também já escolheram um lado.';
export const HISTORIAS = H; export const premioH = (nv) => 80 + nv * 20;
const lista = (l) => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' e ' + l.at(-1), els = (mod, f) => Object.entries(FRACO[mod] || {}).filter(([k, v]) => EL[k] && k !== 'fisico' && f(v)).sort((a, b) => f(2) ? b[1] - a[1] : a[1] - b[1]).slice(0, 2).map(([k]) => k);
/** ficha curta da masmorra (porta e convite): quem mora lá, fraquezas e resistências; serve também para torres e miragem, que não têm história */
export function fichaDe(t) { const q = (nome, mod, chefe) => ({ nome, mod, chefe, fraco: els(mod, (v) => v >= 1.1), resiste: els(mod, (v) => v <= .7) }); return [...(t.semChefe || !t.chefe ? [] : [q(t.chefe[0], t.chefe[1], true)]), ...[...new Set(t.m)].map((k) => q(MONSTROS[k].nome, MONSTROS[k].mod))]; }
// tudo o que o historiador sabe da masmorra n: história, criaturas (com fraqueza e resistência) e dicas de preparo
export function contoDe(n) { const t = faseDe(n), [missao, hist] = H[n - 1], tp = [...new Set(t.m)], fr = (mod) => els(mod, (v) => v >= 1.15), re = (mod) => els(mod, (v) => v <= .5);
  const quem = tp.map((k) => { const m = MONSTROS[k]; return { nome: m.nome, longe: !!m.longe, veloz: m.vel >= 4, forte: m.vida >= 90, fraco: fr(m.mod), resiste: re(m.mod) }; }), chefe = { nome: t.chefe[0], fraco: fr(t.chefe[1]), resiste: re(t.chefe[1]) };
  const soma = {}; for (const q of [...quem, chefe, chefe]) for (const k of q.fraco) soma[k] = (soma[k] || 0) + 1; const bom = Object.entries(soma).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => k), d = [];
  if (bom.length) d.push(`Leve armas ou runas de ${lista(bom.map((k) => EL[k][0]))}: é o que mais machuca quem mora lá.`); if (chefe.resiste.length) d.push(`${lista(chefe.resiste.map((k) => EL[k][0]))} quase não ${chefe.resiste.length > 1 ? 'fazem' : 'faz'} efeito em ${chefe.nome}.`);
  const lg = quem.filter((q) => q.longe).map((q) => q.nome), vz = quem.filter((q) => q.veloz).map((q) => q.nome); if (lg.length) d.push(`${lista(lg)} ${lg.length > 1 ? 'atacam' : 'ataca'} de longe. Use as paredes para se cobrir e derrube ${lg.length > 1 ? 'esses' : 'esse'} primeiro.`); if (vz.length) d.push(`${lista(vz)} ${vz.length > 1 ? 'correm' : 'corre'} muito. Não dê as costas.`);
  d.push('A sala do chefe fica trancada: a chave está em um dos baús.'); return { missao, hist, txt: t.txt, quem, chefe, dicas: d }; }
