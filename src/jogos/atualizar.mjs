// Mudou public/jogos.html? Rode:  node src/jogos/atualizar.mjs
// Copia a página dos jogos para dentro do app do celular (assim eles abrem sem internet).
import { readFileSync, writeFileSync } from 'node:fs';
for (const [de, para] of [['jogos', 'pagina'], ['corrida', 'corrida'], ['guardiao', 'guardiao'], ['lendas', 'lendas']]) {
  const html = readFileSync(new URL(`../../public/${de}.html`, import.meta.url), 'utf8');
  writeFileSync(new URL(`./${para}.native.js`, import.meta.url), `// Gerado por atualizar.mjs a partir de public/${de}.html. Não mexer aqui.\nexport default ${JSON.stringify(html)};\n`);
}
