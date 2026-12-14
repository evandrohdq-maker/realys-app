// Realyz Cursos: taxas, Livraria Realyz (texto limpo, compra, leitura), curso de criador
// (análise, aprovação, compra com 7 dias retidos, liberação), reembolso, exemplos e promessas proibidas.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { TERMO_ADESAO_VERSAO } from '../src/termos.js';
import { taxaCurso, tarifaMeio } from '../src/cursosTaxas.js';
import { limparTextoGutenberg, paginar } from '../src/cursos.js';

let app, base, dir;
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realys-cursos-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste', adminUsername: 'chefe', adminPassword: 'Admin12345', testDeposits: true, verificacaoAcoes: false }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});

async function call(method, path, token, body) {
  const res = await fetch(base + path, {
    method,
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(`${res.status} ${data.error}`), { status: res.status, code: data.code });
  return data;
}
const signup = (name, doc, username) =>
  call('POST', '/auth/signup', null, { kind: 'pessoa', name, doc, username, email: `${username}@teste.com`, password: 'senha1234', nascimento: '10/05/1990', aceiteTermos: TERMO_ADESAO_VERSAO });
const saldo = async (t) => (await call('GET', '/wallet', t)).balance;

test('taxas: 8,9% + R$ 1,99, produto até R$ 10 com 15%, Pix sem tarifa', () => {
  assert.equal(taxaCurso(9700), 1062); // R$ 97 -> R$ 10,62
  assert.equal(taxaCurso(2700), 439);
  assert.equal(taxaCurso(990), 149); // R$ 9,90 -> 15% = R$ 1,49 (arredonda 1,485)
  assert.equal(taxaCurso(9700, { faturamento12mCents: 600000_00 }), Math.round(9700 * 0.079) + 199);
  assert.equal(tarifaMeio(9700, 'pix'), 0);
});

test('texto do livro: sai cabeçalho, rodapé e qualquer menção ao projeto de origem', () => {
  const bruto = 'The Project Gutenberg eBook of X\r\nLicença...\r\n*** START OF THE PROJECT GUTENBERG EBOOK X ***\r\n\r\nCAPITULO I\r\n\r\nUma linha\r\nque continua _aqui_.\r\n\r\nProduced by Project Gutenberg volunteers\r\n*** END OF THE PROJECT GUTENBERG EBOOK X ***\r\nlicença final';
  const t = limparTextoGutenberg(bruto);
  assert.equal(t, 'CAPITULO I\n\nUma linha que continua aqui.');
  assert.equal(paginar('a\n\n' + 'b'.repeat(10), 5).length, 2);
});

test('livraria, curso de criador, compra retida, reembolso, liberação e regras', async () => {
  // Vitrine aberta: 10 livros da Livraria e os exemplos.
  const livros = await call('GET', '/cursos?livraria=1');
  assert.equal(livros.length, 10);
  assert.ok(livros.every((l) => !l.disponivel)); // texto ainda não baixado
  const ex = (await call('GET', '/cursos?livraria=0')).filter((c) => c.exemplo);
  assert.equal(ex.length, 4);

  const aluno = await signup('Ana Aluna', '52998224725', 'anaaluna');
  const prof = await signup('Paulo Professor', '11144477735', 'pauloprof');
  await call('POST', '/wallet/deposit', aluno.accessToken, { amount: 500 });

  // Livro sendo preparado não vende; exemplo nunca vende.
  await assert.rejects(call('POST', '/cursos/lv_dom_casmurro/comprar', aluno.accessToken, {}), /409/);
  await assert.rejects(call('POST', `/cursos/${ex[0].id}/comprar`, aluno.accessToken, {}), /400/);

  // Texto pronto: compra e lê.
  app.cursos.guardarTexto('lv_dom_casmurro', ('Era uma vez um capítulo comprido. '.repeat(200) + '\n\n').repeat(3));
  await assert.rejects(call('GET', '/cursos/lv_dom_casmurro/ler?pagina=1', aluno.accessToken), /403/);
  const c1 = await call('POST', '/cursos/lv_dom_casmurro/comprar', aluno.accessToken, { meio: 'pix' });
  assert.equal(c1.pago, 4.9); // Pix sem tarifa
  const pg = await call('GET', '/cursos/lv_dom_casmurro/ler?pagina=1', aluno.accessToken);
  assert.equal(pg.pagina, 1);
  assert.ok(pg.total >= 2);
  await assert.rejects(call('POST', '/cursos/lv_dom_casmurro/comprar', aluno.accessToken, {}), /400/); // já comprou

  // Criador: promessa proibida, saúde sem formação, sem confirmar direitos.
  const base1 = { tipo: 'curso', categoria: 'Trabalho e carreira', titulo: 'Planilhas para MEI', descricao: 'Aprenda a controlar o caixa.', preco: 97, aulas: [{ titulo: 'Aula 1', url: 'https://videos.exemplo.com/a1' }], direitos: true };
  await assert.rejects(call('POST', '/cursos', prof.accessToken, { ...base1, descricao: 'Fique rico em 30 dias' }), /422/);
  await assert.rejects(call('POST', '/cursos', prof.accessToken, { ...base1, categoria: 'Saúde e treino' }), /400/);
  await assert.rejects(call('POST', '/cursos', prof.accessToken, { ...base1, direitos: false }), /400/);
  const curso = await call('POST', '/cursos', prof.accessToken, base1);
  assert.equal(curso.status, 'analise');
  // Em análise: não aparece e não vende.
  assert.ok(!(await call('GET', '/cursos?livraria=0')).some((c) => c.id === curso.id));

  // Administrador aprova.
  const adm = await call('POST', '/auth/login', null, { login: 'chefe', password: 'Admin12345' });
  const fila = await call('GET', '/admin/cursos', adm.accessToken);
  assert.equal(fila.length, 1);
  await call('POST', `/admin/cursos/${curso.id}/aprovar`, adm.accessToken, {});

  // Detalhe sem login: sem os links das aulas.
  const pub = await call('GET', `/cursos/${curso.id}`);
  assert.equal(pub.aulas[0].url, undefined);
  assert.equal(pub.acesso, false);
  // O criador vê quanto recebe.
  const doProf = await call('GET', `/cursos/${curso.id}`, prof.accessToken);
  assert.equal(doProf.voceRecebe, 86.38);

  // Compra: dinheiro retido 7 dias; reembolso dentro do prazo devolve tudo.
  const antes = await saldo(aluno.accessToken);
  const c2 = await call('POST', `/cursos/${curso.id}/comprar`, aluno.accessToken, {});
  assert.equal((await call('GET', `/cursos/${curso.id}/conteudo`, aluno.accessToken)).aulas[0].url, 'https://videos.exemplo.com/a1');
  const compras = await call('GET', '/cursos/minhas-compras', aluno.accessToken);
  const minha = compras.find((x) => x.id === c2.compra);
  assert.equal(minha.podeReembolsar, true);
  await call('POST', `/cursos/compras/${c2.compra}/reembolso`, aluno.accessToken, {});
  assert.equal(await saldo(aluno.accessToken), antes);
  await assert.rejects(call('GET', `/cursos/${curso.id}/conteudo`, aluno.accessToken), /403/);

  // Compra de novo e a garantia acaba: o criador recebe R$ 97 - R$ 10,62.
  const c3 = await call('POST', `/cursos/${curso.id}/comprar`, aluno.accessToken, {});
  app.db.prepare('UPDATE cursos_compras SET libera_em = 0 WHERE id = ?').run(c3.compra);
  const profAntes = await saldo(prof.accessToken);
  app.cursos.liberarVencidas();
  assert.equal(Math.round(((await saldo(prof.accessToken)) - profAntes) * 100), 8638);
  await assert.rejects(call('POST', `/cursos/compras/${c3.compra}/reembolso`, aluno.accessToken, {}), /400/);
  const painel = await call('GET', '/cursos/criador', prof.accessToken);
  assert.equal(painel.recebido, 86.38);
});
