// A Lotus conhece os caminhos das páginas: "me leva pra Arena Gamer" leva direto, mesmo com o nome
// ouvido um pouco diferente, e as páginas do menu são reconhecidas pelo próprio nome.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const src = (f) => new URL(`../../src/${f}`, import.meta.url);
// Atalhos genéricos do menu ("Ver todos") e nomes iguais em mais de um lugar.
const FORA = new Set(['Ver todos', 'Ver todas', 'Ver tudo', 'Comprar', 'Alugar', 'Comércio', 'Alimentação', 'Decoração', 'Serviços e logística', 'Aulas ao vivo', 'Agro é tech', 'Cursos online', 'Faculdades online', 'Promoções']);

test('Lotus: caminhos das páginas', async (t) => {
  if (!existsSync(src('voiceNav.js'))) return;
  const dir = mkdtempSync(join(tmpdir(), 'lotus-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
  for (const f of ['voiceNav', 'wakeMatch']) writeFileSync(join(dir, f + '.js'), readFileSync(src(f + '.js'), 'utf8').replace(/from '(\.\/\w+)'/g, "from '$1.js'"));
  const { findNavigation, paginaCitada } = await import(pathToFileURL(join(dir, 'voiceNav.js')).href);

  for (const f of ['ver Arena Games', 'me leva pra Arena Gamer', 'me leve até a arena games', 'abre a arena de games', 'quero ir na arena gamer', 'Arena Gamer', 'quero entrar na Arena Game']) {
    const r = findNavigation(f);
    assert.equal(r && r.go && r.go.tab, 'arena', f);
    assert.ok(r.exato, f);
  }
  assert.equal(findNavigation('ver jogos').go.stream, 'jogos');
  assert.equal(findNavigation('ver cadeira gamer').exato, false); // produto: não é só o nome da página
  assert.equal(paginaCitada('tem cadeira boa na arena gamer?').go.tab, 'arena');
  assert.equal(paginaCitada('quero uma cadeira gamer'), null);

  const menu = readFileSync(src('components/CategoryMenu.js'), 'utf8');
  const erradas = [];
  for (const m of menu.matchAll(/label: '([^']+)'[^\n]*?go: (\{ tab: '[^}]*\})/g)) {
    const go = new Function('return ' + m[2])();
    if (FORA.has(m[1]) || go.service) continue; // profissões: a Lotus mostra os prestadores
    const r = findNavigation('me leva pra ' + m[1]);
    if (!r || !r.go || r.go.tab !== go.tab || ['top', 'kind', 'stream', 'live', 'chain', 'scope', 'tipo'].some((k) => go[k] && go[k] !== r.go[k])) erradas.push(m[1]);
  }
  assert.deepEqual(erradas, []);
});
