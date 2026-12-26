# Jogos em 3D do Realyz
- `src/` é o código da Corrida. `bash monta.sh` gera `corrida.html` (precisa de `npm i three@0.170.0 esbuild` nesta pasta). Depois: copiar para `public/corrida.html` e rodar `node src/jogos/atualizar.mjs` na raiz.
- `desenho/` guarda os jogos de desenho plano (`python3 junta.py` gera a página).
## De onde vieram os modelos
- `mod/corpo.glb`: corpo do modelo de exemplo do VRoid (Sakurada Fumiriya), licença CC0. Armadura, capa, saiote e cabelo longo são nossos.
- `mod/carros.glb`: KayKit City Builder Bits, de Kay Lousberg, licença CC0.
- `src/movs.json`: movimentos de correr, andar e parado, da biblioteca Mixamo (liberada para uso em jogos).
- `mod/m_*.glb`: KayKit Character Pack Skeletons; `mod/masmorra.glb`: KayKit Dungeon Remastered. Os dois de Kay Lousberg, licença CC0 (preparados por `prep4.mjs`). Aranha, golem, lobo e dragão são nossos.
- `mod/mundo*.glb`, `m_*.glb` e `n_*.glb` (mapa, vila, vendedores e monstros): KayKit Medieval Hexagon, Adventurers, Skeletons, Dungeon Remastered e Halloween Bits, de Kay Lousberg, licença CC0 (preparados por `prep4.mjs` e `prep-mundo.mjs`).
## Realyz Lendas
- `src/lendas.js` (jogo), `classes.js` (profissões, itens, 20 masmorras, visual e contas), `monstros.js`, `mundo3.js` (mapa aberto, vila e lojas), `masmorra.js` (labirintos), `avatar.js` (outros jogadores), `rede.js` (conexão ao vivo), `base-lendas.html` (tela).
- Servidor ao vivo: `server/src/lendasVivo.js`. Mudou o número de opções de `CORES`/`ESTILO` em `classes.js`? Mude também `VISUAL` lá.
- Na masmorra em equipe, um jogador (o anfitrião) cuida dos inimigos e os outros recebem. No mapa aberto cada um vê os próprios monstros.
- `robo-lendas.js`: cole no console com o jogo aberto; `arruma();__j.entra(1);robo()` joga sozinho e mostra se está fácil ou difícil.
## Realyz Ascensão (jogo de história, online)
- Regras e mapas: `server/src/rpg/comum.js` (o servidor e a página usam o mesmo arquivo). Mundo: `server/src/rpg/jogo.js`. Página: `src/rpg.js` + `base-rpg.html`, que geram `ascensao.html` → copiar para `public/`. Não entra no aplicativo: abre pelo site.
- Mudou `comum.js`? Rode `monta.sh` de novo e publique os dois juntos.
- Movimentos de luta (`movs2.json`): Universal Animation Library, de Quaternius (CC0). Criaturas, armas e vila (`mod/b_*.glb`, `armas.glb`, `vila.glb`): pacotes de Quaternius (CC0).
- `node srv2.mjs` + `python3 t23.py`: servidor de teste e fotos com 4 jogadores.
## Realyz Fortaleza (defesa do castelo)
- `src/forte-regras.js`: caminhos, defensores, inimigos, ondas e contas. `src/forte-cena.js`: campo, castelo e defensores. `src/forte.js` + `base-forte.html`: a tela. Gera `forte.html` → copiar para `public/`. Não entra no aplicativo: abre pelo site (`site: true` em `Jogos.js`).
- `src/compacta.js` junta cada personagem em duas malhas (muito mais leve no celular). `mod/corpo_min.glb` é o corpo com menos pontos (`prep7.mjs`).
- `node fortaleza-dificuldade.mjs`: um robô joga as fases e mostra se estão fáceis ou difíceis.
