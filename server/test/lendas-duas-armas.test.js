// O Paladino usa duas armas: a que está na mão e a reserva (arm9). A reserva também entra na conferência de itens.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeLendasVivo } from '../src/lendasVivo.js';

test('a arma reserva do Paladino entra na lista de itens conferidos', () => {
  const s = readFileSync(new URL('../src/lendasItens.js', import.meta.url), 'utf8');
  assert.match(s, /h\.arm9/);
});
test('o Mestiço é uma raça aceita pelo servidor', () => {
  const v = makeLendasVivo({ passo: 0 });
  const cx = [];
  const j = v.entra('u1', { envia: (t) => cx.push(JSON.parse(t)), fecha() {} });
  j.recebe(JSON.stringify({ t: 'oi', p: { nome: 'Ana', classe: 'paladino', raca: 'mestico' } }));
  assert.equal([...v.gente.values()][0].p.raca, 'mestico');
});
