// Mudou public/jogos.html? Rode:  node src/jogos/atualizar.mjs
// Copia a página dos jogos para dentro do app do celular (assim eles abrem sem internet).
import { readFileSync, writeFileSync } from 'node:fs';
const html = readFileSync(new URL('../../public/jogos.html', import.meta.url), 'utf8');
writeFileSync(new URL('./pagina.native.js', import.meta.url), `// Gerado por atualizar.mjs a partir de public/jogos.html. Não mexer aqui.\nexport default ${JSON.stringify(html)};\n`);
