// Empregos: currículo com arquivo lido automaticamente, vaga com indicação sem nome, convite,
// candidatura, arquivo liberado só para a empresa certa e avisos sem spam.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';
import { spawnSync } from 'node:child_process';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { TERMO_ADESAO_VERSAO } from '../src/termos.js';

let app, base, dir;
const avisos = [];
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realys-emp-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste', testDeposits: true, verificacaoAcoes: false }));
  const send = app.hub.send.bind(app.hub);
  app.hub.send = (u, type, data) => (avisos.push({ u, type, data }), send(u, type, data));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});
async function call(method, path, token, body, headers) {
  const raw = Buffer.isBuffer(body);
  const res = await fetch(base + path, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body && !raw ? { 'Content-Type': 'application/json' } : {}), ...(headers || {}) }, body: raw ? body : body ? JSON.stringify(body) : undefined });
  const ct = res.headers.get('content-type') || '';
  const data = ct.includes('json') ? await res.json() : await res.arrayBuffer();
  if (!res.ok) throw Object.assign(new Error(`${res.status} ${data.error}`), { status: res.status });
  return data;
}
const pessoa = (name, doc, username, extra = {}) => call('POST', '/auth/signup', null, { kind: 'pessoa', name, doc, username, email: `${username}@teste.com`, password: 'senha1234', nascimento: '10/05/1990', aceiteTermos: TERMO_ADESAO_VERSAO, ...extra });

test('empregos: currículo lido do PDF, indicação sem nome, convite e candidatura', async () => {
  const emp = await call('POST', '/auth/signup', null, { kind: 'empresa', titularNome: 'Titular Teste', titularCpf: '52998224725', name: 'Churrascaria Gaúcha', doc: '11.222.333/0001-81', username: 'churrasgaucha', email: 'rh@churras.com', password: 'senha1234', nascimento: '1990-05-10', aceiteTermos: TERMO_ADESAO_VERSAO, segment: 'Restaurante' });
  const rafa = await pessoa('Rafael Lima', '52998224725', 'rafalima');
  const bia = await pessoa('Bia Souza', '11144477735', 'biasouza', { socialClass: 'Gastronomia · Garçonete' });
  const outro = await pessoa('Caio Reis', '39053344705', 'caioreis');

  // PDF com texto compactado: a leitura sugere garçom experiente e escolaridade.
  const conteudo = 'BT (Gar\\347om na Churrascaria do Centro - 3 anos) Tj T* (Ensino m\\351dio completo) Tj ET';
  const z = deflateSync(Buffer.from(conteudo, 'latin1'));
  const pdf = Buffer.concat([Buffer.from(`%PDF-1.4\n<< /Length ${z.length} /Filter /FlateDecode >>\nstream\n`, 'latin1'), z, Buffer.from('\nendstream\n%%EOF', 'latin1')]);
  const up = await call('PUT', '/curriculo/arquivo?nome=Rafael.pdf', rafa.accessToken, pdf, { 'Content-Type': 'application/pdf' });
  assert.equal(up.sugestao.funcoes[0].funcao, 'garcom');
  assert.equal(up.sugestao.funcoes[0].nivel, 'experiente');
  assert.equal(up.sugestao.escolaridade, 'Ensino médio completo');
  await assert.rejects(call('PUT', '/curriculo/arquivo', rafa.accessToken, Buffer.from('x'), { 'Content-Type': 'application/zip' }), /415/);
  await call('PUT', '/curriculo', rafa.accessToken, { funcoes: up.sugestao.funcoes, turnos: ['noite'], dias: ['sex', 'sab'], tipos: ['clt', 'extra'], lat: -28.262, lng: -52.407, fotos: ['https://api.realyz.com.br/media/md_abc', 'http://mal.com/x.jpg'] });
  const cv = (await call('GET', '/curriculo', rafa.accessToken)).curriculo;
  assert.deepEqual(cv.fotos, ['/media/md_abc'], 'só fotos da galeria do Realyz');
  // Caio só faz limpeza: não é indicado para garçom.
  await call('PUT', '/curriculo', outro.accessToken, { funcoes: [{ funcao: 'limpeza', nivel: 'experiente' }] });

  await assert.rejects(call('POST', '/vagas', rafa.accessToken, { titulo: 'Garçom', funcao: 'garcom' }), /403/);
  const vaga = await call('POST', '/vagas', emp.accessToken, { titulo: 'Garçom para o rodízio', funcao: 'garcom', nivel: 'ja-fiz', tipo: 'clt', salario: 2200, turnos: ['noite'], lat: -28.263, lng: -52.406 });
  assert.equal(vaga.indicados, 1);
  assert.ok(avisos.some((a) => a.u === rafa.user.id && a.type === 'vaga_indicada'), 'quem tem currículo é avisado');
  assert.ok(avisos.some((a) => a.u === bia.user.id && a.type === 'vaga_sugerida'), 'quem não tem currículo, mas é garçonete no perfil, recebe a sugestão');
  assert.ok(!avisos.some((a) => a.u === outro.user.id), 'quem não faz a função não é avisado');
  // Segunda vaga no mesmo dia: sem segundo aviso (anti-spam).
  await call('POST', '/vagas', emp.accessToken, { titulo: 'Garçom fim de semana', funcao: 'garcom', tipo: 'extra' });
  assert.equal(avisos.filter((a) => a.u === rafa.user.id && a.type === 'vaga_indicada').length, 1);

  // A empresa vê o indicado sem nome e convida.
  const [minha] = (await call('GET', '/vagas/minhas', emp.accessToken)).filter((v) => v.id === vaga.id);
  assert.equal(minha.indicados.length, 1);
  assert.ok(!JSON.stringify(minha.indicados).includes('Rafael'), 'sem nome');
  assert.match(minha.indicados[0].resumo, /Garçom experiente/);
  await assert.rejects(call('GET', `/curriculo/${rafa.user.id}/arquivo`, emp.accessToken), /403/);
  await call('POST', `/vagas/${vaga.id}/convidar`, emp.accessToken, { ref: minha.indicados[0].ref });
  assert.ok(avisos.some((a) => a.u === rafa.user.id && a.type === 'vaga_convite'));
  await assert.rejects(call('GET', `/curriculo/${rafa.user.id}/arquivo`, emp.accessToken), /403/, 'convite ainda não aceito');

  // Rafael aceita: a empresa passa a ver nome e o PDF.
  const [conv] = (await call('GET', '/candidaturas', rafa.accessToken)).filter((k) => k.id === vaga.id);
  assert.equal(conv.candidatura.status, 'convidado');
  await call('POST', `/candidaturas/${conv.candidatura.id}/responder`, rafa.accessToken, { aceitar: true });
  const [depois] = (await call('GET', '/vagas/minhas', emp.accessToken)).filter((v) => v.id === vaga.id);
  assert.equal(depois.candidatos[0].nome, 'Rafael Lima');
  assert.equal(depois.candidatos[0].temArquivo, true);
  const arq = await call('GET', `/curriculo/${rafa.user.id}/arquivo`, emp.accessToken);
  assert.ok(Buffer.from(arq).toString('latin1').startsWith('%PDF'));
  await assert.rejects(call('GET', `/curriculo/${rafa.user.id}/arquivo`, outro.accessToken), /403/, 'outra pessoa não vê');

  // Andamento chega para o candidato.
  await call('POST', `/candidaturas/${depois.candidatos[0].id}/status`, emp.accessToken, { status: 'entrevista' });
  assert.ok(avisos.some((a) => a.u === rafa.user.id && a.type === 'candidatura_status' && a.data.status === 'entrevista'));

  // Lista de vagas para quem procura, com a compatibilidade.
  const vagas = await call('GET', '/vagas', rafa.accessToken);
  assert.ok(vagas[0].pct >= 70, `compatível: ${vagas[0].pct}`);
  // Bia se candidata sem currículo: pede para completar.
  await assert.rejects(call('POST', `/vagas/${vaga.id}/candidatar`, bia.accessToken), /400/);
});

test('vaga colada do WhatsApp, Extra para hoje (primeiro que aceita fica) e página pública da vaga', async () => {
  const emp = await call('POST', '/auth/signup', null, { kind: 'empresa', titularNome: 'Titular Bar', titularCpf: '15350946056', name: 'Bar do Centro', doc: '45.723.174/0001-10', username: 'bardocentro', email: 'rh@bar.com', password: 'senha1234', nascimento: '1990-05-10', aceiteTermos: TERMO_ADESAO_VERSAO, segment: 'Restaurante' });
  const ana = await pessoa('Ana Prado', '71428793860', 'anaprado');
  const leo = await pessoa('Leo Matos', '87748248800', 'leomatos');
  // Colar o texto: a vaga vem preenchida (função, extra, valor por dia, horário, benefícios).
  const lida = await call('POST', '/vagas/ler-texto', emp.accessToken, { texto: '🔥 PRECISO DE 1 GARÇOM EXTRA HOJE das 18h às 00h. Diária R$ 120 + gorjeta e janta no local. Escala 6/1' });
  assert.equal(lida.funcao, 'garcom');
  assert.equal(lida.tipo, 'extra');
  assert.equal(lida.salario, 120);
  assert.equal(lida.salarioUnidade, 'dia');
  assert.equal(lida.horaInicio, '18:00');
  assert.ok(lida.urgente);
  assert.ok(lida.beneficios.includes('Gorjeta'));
  assert.equal(lida.escala, '6x1');
  // Os dois fazem garçom e aceitam extra.
  for (const p of [ana, leo]) await call('PUT', '/curriculo', p.accessToken, { funcoes: [{ funcao: 'garcom', nivel: 'ja-fiz' }], tipos: ['extra'], lat: -28.26, lng: -52.41 });
  avisos.length = 0;
  const v = await call('POST', '/vagas', emp.accessToken, { ...lida, titulo: 'Garçom extra hoje', lat: -28.262, lng: -52.407 });
  assert.ok(v.link.endsWith(`/vaga/${v.id}`));
  assert.equal(v.restam, 1);
  const extras = avisos.filter((a) => a.type === 'vaga_extra').map((a) => a.u);
  assert.ok(extras.includes(ana.user.id) && extras.includes(leo.user.id), 'os dois recebem o aviso na hora');
  // Ana aceita primeiro e fica; Leo chega tarde.
  assert.equal((await call('POST', `/vagas/${v.id}/aceitar-extra`, ana.accessToken)).status, 'confirmado');
  await assert.rejects(call('POST', `/vagas/${v.id}/aceitar-extra`, leo.accessToken), /409/);
  assert.ok(avisos.some((a) => a.type === 'extra_confirmado' && a.data.nome === 'Ana Prado'));
  // Ana desiste: a vaga abre de novo e Leo pega.
  await call('POST', `/vagas/${v.id}/desistir-extra`, ana.accessToken);
  assert.equal((await call('POST', `/vagas/${v.id}/aceitar-extra`, leo.accessToken)).status, 'confirmado');
  const una = await call('GET', `/vagas/${v.id}`, ana.accessToken);
  assert.equal(una.restam, 0);
  // Extra de ontem não publica.
  await assert.rejects(call('POST', '/vagas', emp.accessToken, { ...lida, data: '2020-01-01' }), /400/);
  // Página pública da vaga (sem login): título, valor, aviso da conta única e o botão para o cadastro.
  const html = await (await fetch(`${base}/vaga/${v.id}`)).text();
  assert.ok(html.includes('Garçom extra hoje'));
  assert.ok(html.includes('R$ 120,00 por dia'));
  assert.ok(html.includes('todas as vagas'));
  assert.ok(html.includes('MEI'));
  assert.ok(html.includes(`?vaga=${v.id}`));
  assert.ok(html.includes('Vaga encerrada'), 'preenchida aparece como encerrada');
  assert.ok(html.includes(`/vaga/${v.id}/cartao.png`), 'a prévia do link é o cartão de convite');
  const png = await fetch(`${base}/vaga/${v.id}/cartao.png`);
  // Sem ffmpeg na máquina (ex.: o teste automático do GitHub), o cartão responde 503; no servidor do
  // Realyz o ffmpeg é instalado pelo update.sh.
  const temFfmpeg = spawnSync('ffmpeg', ['-version']).status === 0;
  if (temFfmpeg) {
    assert.equal(png.status, 200);
    assert.equal(png.headers.get('content-type'), 'image/png');
    const bytes = Buffer.from(await png.arrayBuffer());
    assert.equal(bytes.slice(1, 4).toString(), 'PNG');
  } else assert.equal(png.status, 503);
  const emps = await (await fetch(`${base}/empresas`)).text();
  assert.ok(emps.includes('cole o texto') && emps.includes('?empresa=vagas'));
});

test('avaliação depois do extra: empresa avalia quem trabalhou, pessoa avalia a empresa, uma vez só', async () => {
  const emp = await call('POST', '/auth/signup', null, { kind: 'empresa', titularNome: 'Titular Pizza', titularCpf: '24843803480', name: 'Pizzaria Bella', doc: '04.252.011/0001-10', username: 'pizzabella', email: 'rh@pizza.com', password: 'senha1234', nascimento: '1990-05-10', aceiteTermos: TERMO_ADESAO_VERSAO, segment: 'Restaurante' });
  const joao = await pessoa('João Dias', '53017866017', 'joaodias');
  const fora = await pessoa('Pedro Ninguém', '63478926009', 'pedroninguem');
  await call('PUT', '/curriculo', joao.accessToken, { funcoes: [{ funcao: 'garcom', nivel: 'experiente' }], tipos: ['extra'] });
  const hoje = new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10);
  const v = await call('POST', '/vagas', emp.accessToken, { titulo: 'Garçom hoje', funcao: 'garcom', urgente: true, data: hoje, horaInicio: '19:00', salario: 130, salarioUnidade: 'dia' });
  await call('POST', `/vagas/${v.id}/aceitar-extra`, joao.accessToken);
  // A empresa vê que pode avaliar; avalia com 5 estrelas.
  const [minha] = (await call('GET', '/vagas/minhas', emp.accessToken)).filter((x) => x.id === v.id);
  const k = minha.candidatos.find((c) => c.userId === joao.user.id);
  assert.equal(k.podeAvaliar, true);
  const r = await call('POST', `/vagas/${v.id}/avaliar`, emp.accessToken, { para: joao.user.id, nota: 5, texto: 'Ótimo' });
  assert.deepEqual(r.nota, { media: 5, n: 1 });
  await assert.rejects(call('POST', `/vagas/${v.id}/avaliar`, emp.accessToken, { para: joao.user.id, nota: 4 }), /409/);
  await assert.rejects(call('POST', `/vagas/${v.id}/avaliar`, emp.accessToken, { para: fora.user.id, nota: 1 }), /403/);
  await assert.rejects(call('POST', `/vagas/${v.id}/avaliar`, fora.accessToken, { nota: 1 }), /403/);
  // João avalia a empresa; a nota aparece nos extras dela.
  const cands = await call('GET', '/candidaturas', joao.accessToken);
  assert.equal(cands.find((c) => c.id === v.id).podeAvaliar, true);
  await call('POST', `/vagas/${v.id}/avaliar`, joao.accessToken, { nota: 4 });
  const vista = await call('GET', `/vagas/${v.id}`, joao.accessToken);
  assert.deepEqual(vista.notaEmpresa, { media: 4, n: 1 });
  const [depois] = (await call('GET', '/vagas/minhas', emp.accessToken)).filter((x) => x.id === v.id);
  const k2 = depois.candidatos.find((c) => c.userId === joao.user.id);
  assert.equal(k2.podeAvaliar, false);
  assert.deepEqual(k2.nota, { media: 5, n: 1 });
});
