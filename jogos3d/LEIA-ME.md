# Jogos em 3D do Realyz
- `src/` é o código da Corrida. `bash monta.sh` gera `corrida.html` (precisa de `npm i three@0.170.0 esbuild` nesta pasta). Depois: copiar para `public/corrida.html` e rodar `node src/jogos/atualizar.mjs` na raiz.
- `desenho/` guarda os jogos de desenho plano (`python3 junta.py` gera a página).
## De onde vieram os modelos
- `mod/corpo.glb`: corpo do modelo de exemplo do VRoid (Sakurada Fumiriya), licença CC0. Armadura, capa, saiote e cabelo longo são nossos.
- `mod/carros.glb`: KayKit City Builder Bits, de Kay Lousberg, licença CC0.
- `src/movs.json`: movimentos de correr, andar e parado, da biblioteca Mixamo (liberada para uso em jogos).
- `mod/m_*.glb`: KayKit Character Pack Skeletons; `mod/masmorra.glb`: KayKit Dungeon Remastered. Os dois de Kay Lousberg, licença CC0 (preparados por `prep4.mjs`). Aranha, golem, lobo e dragão são nossos.
## Realyz Lendas
`src/lendas.js` (jogo), `classes.js` (profissões, itens, masmorras e contas), `monstros.js`, `masmorra.js`, `base-lendas.html` (tela). `robo-lendas.js`: cole no console com o jogo aberto; `arruma();__j.entra(1);robo()` joga sozinho e mostra se está fácil ou difícil.
