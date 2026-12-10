// Serviços como o app faz: taxa de visita retida, devolvida quando o prestador recusa,
// liberada (com os 15% do Realyz) quando o cliente confirma a visita, e corrida com 18% do Realyz.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { TERMO_ADESAO_VERSAO } from '../src/termos.js';

let app, base, dir;
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realys-serv-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste', testDeposits: true, verificacaoAcoes: false }));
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

test('visita: retida, devolvida na recusa e liberada com 15% do Realyz', async () => {
  const cli = await signup('Clara Cliente', '52998224725', 'clara');
  const ele = await signup('Edu Eletricista', '11144477735', 'edu');
  await call('PUT', '/providers/me', ele.accessToken, { service: 'eletricista', functions: ['Tomadas', 'Chuveiro'], price: 120, priceUnit: 'visita' });
  await call('POST', '/providers/me/location', ele.accessToken, { lat: -28.26, lng: -52.4 });
  const perto = await call('GET', `/providers/nearby?lat=-28.26&lng=-52.41&service=eletricista`, cli.accessToken);
  assert.equal(perto[0].visitFee, 120);

  await call('POST', '/wallet/deposit', cli.accessToken, { amount: 300 });
  // 1º pedido: o prestador recusa e a taxa volta.
  const c1 = await call('POST', '/calls', cli.accessToken, { providerId: ele.user.id, problem: 'Chuveiro queimou', address: 'Rua A, 1' });
  assert.equal(c1.visitState, 'retida');
  assert.equal(await saldo(cli.accessToken), 180);
  await call('PATCH', `/calls/${c1.id}`, ele.accessToken, { status: 'Recusado' });
  assert.equal(await saldo(cli.accessToken), 300);

  // 2º pedido: aceita, o cliente confirma a visita e o prestador recebe 85%.
  const c2 = await call('POST', '/calls', cli.accessToken, { providerId: ele.user.id, problem: 'Tomada solta' });
  await call('PATCH', `/calls/${c2.id}`, ele.accessToken, { status: 'Aceito' });
  const ok = await call('POST', `/calls/${c2.id}/confirmar-visita`, cli.accessToken);
  assert.equal(ok.visitState, 'liberada');
  assert.equal(await saldo(cli.accessToken), 180);
  assert.equal(await saldo(ele.accessToken), 102); // 120 - 15%
  await assert.rejects(call('POST', `/calls/${c2.id}/confirmar-visita`, cli.accessToken), /409/);

  // 3º pedido: aceitou e não veio: a taxa volta.
  const c3 = await call('POST', '/calls', cli.accessToken, { providerId: ele.user.id, problem: 'Disjuntor' });
  await call('PATCH', `/calls/${c3.id}`, ele.accessToken, { status: 'Aceito' });
  await call('POST', `/calls/${c3.id}/nao-compareceu`, cli.accessToken);
  assert.equal(await saldo(cli.accessToken), 180);
});

test('corrida: o Realyz fica com 18% e o motorista com o resto', async () => {
  const cli = await signup('Rita Passageira', '39053344705', 'rita');
  const mot = await signup('Mauro Motorista', '15350946056', 'mauro');
  await call('PUT', '/providers/me', mot.accessToken, { service: 'motorista', functions: ['Corridas na cidade'], price: 3, priceUnit: 'km' });
  const c = await call('POST', '/calls', cli.accessToken, { providerId: mot.user.id, when: 'agora mesmo' });
  assert.equal(c.visitState, null); // corrida não tem taxa de visita
  await call('POST', '/wallet/deposit', cli.accessToken, { amount: 50 });
  const pago = await call('POST', `/calls/${c.id}/pay`, cli.accessToken, { amount: 50 });
  assert.equal(pago.fee, 9);
  assert.equal(await saldo(mot.accessToken), 41);
});

test('ingressos: empresa publica, cliente compra, Realyz fica com 8% (mín. R$ 1,99) e a portaria confere', async () => {
  const bar = await call('POST', '/auth/signup', null, { kind: 'empresa', titularNome: 'Titular Teste', titularCpf: '52998224725', name: 'Casa Noturna PF', doc: '11222333000181', username: 'casapf', email: 'casa@teste.com', password: 'senha1234', aceiteTermos: TERMO_ADESAO_VERSAO });
  const cli = await signup('Bia Baladeira', '93541134780', 'bia');
  const ev = await call('POST', '/events', bar.accessToken, { title: 'Sertanejo ao vivo', when: 'Sáb · 22h', place: 'Centro, Passo Fundo', price: 40, capacity: 2 });
  assert.ok((await call('GET', '/events')).some((e) => e.id === ev.id));
  await call('POST', '/wallet/deposit', cli.accessToken, { amount: 100 });
  const r = await call('POST', `/events/${ev.id}/tickets`, cli.accessToken, { qty: 2 });
  assert.equal(r.codes.length, 2);
  assert.equal(await saldo(cli.accessToken), 20);
  assert.equal(await saldo(bar.accessToken), 73.6); // 80 - 2 × 3,20
  assert.equal(r.event.status, 'esgotado');
  await assert.rejects(call('POST', `/events/${ev.id}/tickets`, cli.accessToken, { qty: 1 }), /404/);
  const meus = await call('GET', '/tickets', cli.accessToken);
  assert.equal(meus.length, 2);
  const ok = await call('POST', `/tickets/${r.codes[0]}/entrada`, bar.accessToken);
  assert.equal(ok.buyer, 'Bia Baladeira');
  await assert.rejects(call('POST', `/tickets/${r.codes[0]}/entrada`, bar.accessToken), /409/);
});

test('músicas: artista recebe 100% do valor dele, Realyz soma R$ 0,99 e ninguém paga duas vezes', async () => {
  const art = await signup('Duda Cantora', '71428793860', 'duda');
  const fa = await signup('Fã Fiel', '86288366757', 'fafiel');
  // Sem página de artista não publica (o perfil social não publica música).
  await assert.rejects(call('POST', '/tracks', art.accessToken, { title: 'Sem página', genre: 'Sertanejo', artistValue: 2, url: '/media/abc' }), /400/);
  const pag = await call('POST', '/paginas', art.accessToken, { name: 'Duda Cantora Som', category: 'arte' });
  // Sem estilo (ou estilo fora da lista) não publica: a música entra classificada no acervo.
  await assert.rejects(call('POST', '/tracks', art.accessToken, { title: 'Sem estilo', artistValue: 2, url: '/media/abz', paginaId: pag.id }), /400/);
  await assert.rejects(call('POST', '/tracks', art.accessToken, { title: 'Estilo errado', genre: 'Qualquer', artistValue: 2, url: '/media/aby', paginaId: pag.id }), /400/);
  const t = await call('POST', '/tracks', art.accessToken, { title: 'Estrada de Chão', genre: 'Sertanejo', artistValue: 2, url: '/media/abc', paginaId: pag.id });
  assert.equal(t.artist, 'Duda Cantora Som'); // aparece com o nome da página
  assert.equal(t.price, 2.99);
  assert.ok((await call('GET', '/tracks')).some((x) => x.id === t.id));
  // Descrição e letra: na publicação e depois, pela edição (só o dono).
  const comLetra = await call('POST', '/tracks', art.accessToken, { title: 'Cantiga', genre: 'Sertanejo', artistValue: 2, url: '/media/abd', paginaId: pag.id, descricao: 'Gravada em Passo Fundo', letra: 'Primeiro verso\nSegundo verso' });
  assert.equal(comLetra.letra, 'Primeiro verso\nSegundo verso');
  assert.equal(comLetra.descricao, 'Gravada em Passo Fundo');
  const ed = await call('PUT', `/tracks/${t.id}`, art.accessToken, { letra: 'Letra nova' });
  assert.equal(ed.letra, 'Letra nova');
  await assert.rejects(call('PUT', `/tracks/${t.id}`, fa.accessToken, { letra: 'invasão' }), /404/);
  await call('POST', '/wallet/deposit', fa.accessToken, { amount: 10 });
  const r = await call('POST', '/tracks/comprar', fa.accessToken, { ids: [t.id] });
  assert.deepEqual(r.bought, [t.id]);
  assert.equal(await saldo(fa.accessToken), 7.01);
  assert.equal(await saldo(art.accessToken), 2);
  const r2 = await call('POST', '/tracks/comprar', fa.accessToken, { ids: [t.id] });
  assert.deepEqual(r2.bought, []); // já é dela
  assert.deepEqual(await call('GET', '/tracks/minhas', fa.accessToken), [t.id]);
  const area = await call('GET', '/tracks/artista', art.accessToken);
  assert.equal(area.sales, 1);
  assert.equal(area.earned, 2);

  // Galeria do artista: álbum com capa e ano, single separado, história e fotos.
  await call('POST', '/tracks', art.accessToken, { title: 'Porteira Aberta', genre: 'Sertanejo', artistValue: 1.5, url: '/media/abd', album: 'Raiz', albumCover: '/media/capa1', albumYear: '2025', paginaId: pag.id });
  await call('POST', '/tracks', art.accessToken, { title: 'Lua do Sertão', genre: 'Sertanejo', artistValue: 1.5, url: '/media/abe', album: 'Raiz', paginaId: pag.id });
  await call('PUT', '/artistas/eu', art.accessToken, { nomeArtistico: 'Duda', historia: 'Comecei cantando na igreja em Passo Fundo.', cidade: 'Passo Fundo', desde: '2015', capa: '/media/capa2', fotos: ['/media/f1', '/media/f2'], tipos: ['Cantora', 'Compositora'] });
  const g = await call('GET', `/artistas/${art.user.id}`);
  assert.equal(g.nome, 'Duda');
  assert.equal(g.cidade, 'Passo Fundo');
  assert.deepEqual(g.fotos, ['/media/f1', '/media/f2']);
  assert.deepEqual(g.tipos, ['Cantora', 'Compositora']);
  await assert.rejects(call('PUT', '/artistas/eu', art.accessToken, { tipos: ['a', 'b', 'c', 'd'] }), /400/);
  const raiz = g.albuns.find((a) => a.nome === 'Raiz');
  assert.equal(raiz.musicas.length, 2);
  assert.equal(raiz.capa, '/media/capa1');
  assert.equal(raiz.ano, '2025');
  assert.ok(g.albuns.some((a) => a.single && a.musicas[0].title === 'Estrada de Chão'));
  assert.equal(g.numeros.musicas, 4); // 3 + a "Cantiga" (com letra)
  assert.equal(g.numeros.vendas, 1);
  assert.ok((await call('GET', '/artistas')).some((a) => a.id === art.user.id && a.musicas === 4));
  // Comediante sem música também aparece na galeria dos artistas.
  const com = await signup('Zé Risada', '39814657255', 'zerisada');
  await call('PUT', '/artistas/eu', com.accessToken, { tipos: ['Comediante'], historia: 'Stand-up em Passo Fundo.' });
  assert.ok((await call('GET', '/artistas')).some((a) => a.id === com.user.id && a.tipos[0] === 'Comediante' && a.musicas === 0));
  // Quem não é artista não edita página de artista; fotos só pelo app.
  await assert.rejects(call('PUT', '/artistas/eu', art.accessToken, { fotos: ['https://fora.com/x.jpg'] }), /400/);
});

test('horário de trabalho: no horário aparece sozinho, fora dele não (horas de Brasília)', async () => {
  const { emHorario } = await import('../src/routes/services.js');
  // 2026-11-20 é sexta. 21h de Brasília = 00h UTC de sábado.
  const sexta21h = Date.parse('2026-11-21T00:00:00Z');
  const sabado1h = Date.parse('2026-11-21T04:00:00Z');
  const sabado3h = Date.parse('2026-11-21T06:00:00Z');
  const h = Array.from({ length: 7 }, () => ({ on: false, from: 8, to: 18 }));
  h[5] = { on: true, from: 18, to: 2 }; // sexta 18h às 2h
  assert.equal(emHorario(h, sexta21h), true);
  assert.equal(emHorario(h, sabado1h), true, 'turno que passa da meia-noite');
  assert.equal(emHorario(h, sabado3h), false);

  const cli = await signup('Carla Horario', '12345678909', 'carlah');
  const enc = await signup('Ivo Encanador', '98765432100', 'ivoenc');
  await call('PUT', '/providers/me', enc.accessToken, { service: 'encanador', functions: ['Vazamento'], price: 100, priceUnit: 'visita' });
  await call('POST', '/providers/me/location', enc.accessToken, { lat: -28.26, lng: -52.4, available: false });
  const perto = () => call('GET', '/providers/nearby?lat=-28.26&lng=-52.4&service=encanador', cli.accessToken);
  assert.equal((await perto()).length, 0, 'desligado e sem horário: não aparece');
  const sempre = Array.from({ length: 7 }, () => ({ on: true, from: 0, to: 24 }));
  const r = await call('PUT', '/providers/me/horario', enc.accessToken, { auto: true, horario: sempre });
  assert.equal(r.agora, true);
  assert.equal((await perto()).length, 1, 'no horário programado: aparece sozinho');
  await call('PUT', '/providers/me/horario', enc.accessToken, { auto: false, horario: sempre });
  assert.equal((await perto()).length, 0, 'desligou o automático: some');
  await assert.rejects(call('PUT', '/providers/me/horario', enc.accessToken, { auto: true, horario: [] }), /400/);
});

test('cliente fiel: visita mais barata da 2ª vez em diante, e a taxa do Realyz sobre o preço cheio', async () => {
  const cli = await signup('Fabi Fiel', '74682489070', 'fabi');
  const pre = await signup('Paulo Pintor', '97456321558', 'paulo');
  // Preço de fiel abaixo da taxa do Realyz (15% de 60 = 9) não é aceito.
  await assert.rejects(call('PUT', '/providers/me', pre.accessToken, { service: 'eletricista', functions: ['Tomadas'], price: 60, priceUnit: 'visita', visitFee: 60, visitFeeFiel: 5 }), /400/);
  await call('PUT', '/providers/me', pre.accessToken, { service: 'eletricista', functions: ['Tomadas'], price: 60, priceUnit: 'visita', visitFee: 60, visitFeeFiel: 30 });
  await call('POST', '/providers/me/location', pre.accessToken, { lat: -28.26, lng: -52.4 });
  await call('POST', '/wallet/deposit', cli.accessToken, { amount: 200 });
  const achar = async () => (await call('GET', `/providers/nearby?lat=-28.26&lng=-52.41&service=eletricista`, cli.accessToken)).find((p) => p.id === pre.user.id);
  // 1ª vez: preço normal, sem histórico.
  let p = await achar();
  assert.equal(p.visitFeeParaVoce, 60);
  assert.equal(p.historico, null);
  const c1 = await call('POST', '/calls', cli.accessToken, { providerId: pre.user.id, problem: 'Tomada' });
  assert.equal(c1.visitFee, 60);
  await call('PATCH', `/calls/${c1.id}`, pre.accessToken, { status: 'Aceito' });
  await call('POST', `/calls/${c1.id}/confirmar-visita`, cli.accessToken);
  assert.equal(await saldo(pre.accessToken), 51); // 60 - 9
  // 2ª vez: aparece com o histórico e o preço de fiel.
  p = await achar();
  assert.equal(p.historico.servicos, 1);
  assert.equal(p.clienteFiel, true);
  assert.equal(p.visitFeeParaVoce, 30);
  const c2 = await call('POST', '/calls', cli.accessToken, { providerId: pre.user.id, problem: 'Chuveiro' });
  assert.equal(c2.visitFee, 30);
  assert.equal(c2.visitFeeCheia, 60);
  assert.equal(c2.clienteFiel, true);
  assert.equal(await saldo(cli.accessToken), 200 - 60 - 30);
  await call('PATCH', `/calls/${c2.id}`, pre.accessToken, { status: 'Aceito' });
  await call('POST', `/calls/${c2.id}/confirmar-visita`, cli.accessToken);
  // O Realyz fica com os mesmos R$ 9 (15% de 60); o prestador recebe 30 - 9 = 21.
  assert.equal(await saldo(pre.accessToken), 51 + 21);
});

test('pacote do artista: opcional, cobra da carteira, põe em destaque e a Turnê vem primeiro', async () => {
  const art = await signup('Leo Cantor', '27449473003', 'leocantor');
  const pag = await call('POST', '/paginas', art.accessToken, { name: 'Leo Som', category: 'arte' });
  const t = await call('POST', '/tracks', art.accessToken, { title: 'Chão Batido', genre: 'Sertanejo', artistValue: 2, url: '/media/lc1', paginaId: pag.id });
  const tabela = await call('GET', '/artistas/pacotes');
  assert.deepEqual(tabela.pacotes.map((p) => p.valor), [49.9, 99.9]);
  await assert.rejects(call('POST', '/artistas/eu/pacote', art.accessToken, { pacote: 'turne' }), /402/); // sem saldo
  await call('POST', '/wallet/deposit', art.accessToken, { amount: 150 });
  const p = await call('POST', '/artistas/eu/pacote', art.accessToken, { pacote: 'turne' });
  assert.equal(p.pacote.status, 'ativo');
  assert.equal(await saldo(art.accessToken), 50.1);
  assert.ok((await call('GET', '/artistas/destaque')).some((a) => a.id === art.user.id));
  const lista = await call('GET', '/artistas');
  assert.equal(lista[0].id, art.user.id);
  assert.equal(lista[0].destaque, true);
  assert.equal((await call('GET', '/tracks'))[0].id, t.id);
  // Boost: outro artista com o Destaque escolhe a hora de agora e passa na frente da Turnê.
  const { horaBrasil } = await import('../src/artistaPacote.js');
  const b = await signup('Bela Voz', '46813579282', 'belavoz');
  const pb = await call('POST', '/paginas', b.accessToken, { name: 'Bela Som', category: 'arte' });
  await call('POST', '/tracks', b.accessToken, { title: 'Noite Alta', genre: 'Pop', artistValue: 1, url: '/media/bv1', paginaId: pb.id });
  await assert.rejects(call('PUT', '/artistas/eu/pacote/horarios', b.accessToken, { horas: [horaBrasil()] }), /403/); // sem pacote, sem boost
  await call('POST', '/wallet/deposit', b.accessToken, { amount: 60 });
  await call('POST', '/artistas/eu/pacote', b.accessToken, { pacote: 'destaque' });
  await assert.rejects(call('PUT', '/artistas/eu/pacote/horarios', b.accessToken, { horas: [1, 2] }), /400/); // Destaque: 1 hora
  const h = horaBrasil();
  const hb = await call('PUT', '/artistas/eu/pacote/horarios', b.accessToken, { horas: [h] });
  assert.equal(hb.pacote.boost.agora, true);
  const l2 = await call('GET', '/artistas');
  assert.equal(l2[0].id, b.user.id);
  assert.equal(l2[0].emAlta, true);
  assert.equal(l2[1].id, art.user.id); // a Turnê vem logo depois
  assert.equal((await call('GET', '/tracks'))[0].artistId, b.user.id);
  assert.equal((await call('GET', '/artistas/destaque'))[0].id, b.user.id);
  // Anúncio: trecho de até 30 s da música escolhida, com o botão; quem está boostado agora vai primeiro.
  const outra = await call('POST', '/tracks', b.accessToken, { title: 'Refrão Forte', genre: 'Pop', artistValue: 1, url: '/media/bv2', paginaId: pb.id });
  const cfgAn = await call('PUT', '/artistas/eu/pacote/anuncio', b.accessToken, { trackId: outra.id, inicio: 45, cta: 'pagina' });
  assert.equal(cfgAn.pacote.anuncio.inicio, 45);
  await assert.rejects(call('PUT', '/artistas/eu/pacote/anuncio', b.accessToken, { trackId: t.id }), /404/); // música de outro artista
  // Cada pessoa vê o anúncio de cada artista 1 vez a cada 3 dias: vê a Bela (boostada), depois o Leo, e acabou.
  const ouv = await signup('Ouvinte Um', '73562831072', 'ouvinteum');
  const v1 = (await call('GET', `/artistas/anuncio?eu=${ouv.user.id}`)).anuncio;
  assert.equal(v1.artistaId, b.user.id);
  assert.equal((await call('GET', `/artistas/anuncio?eu=${ouv.user.id}`)).anuncio.artistaId, art.user.id);
  assert.equal((await call('GET', `/artistas/anuncio?eu=${ouv.user.id}`)).anuncio, null);
  // 3 dias depois, volta a ver.
  app.db.prepare('UPDATE anuncio_impressoes SET visto_em = visto_em - 3 * 86400000 - 1000 WHERE user_id = ?').run(ouv.user.id);
  assert.ok((await call('GET', `/artistas/anuncio?eu=${ouv.user.id}`)).anuncio);
  const an = (await call('GET', '/artistas/anuncio')).anuncio;
  assert.equal(an.artistaId, b.user.id);
  assert.equal(an.faixa.id, outra.id);
  assert.equal(an.duracao, 30);
  assert.equal(an.cta, 'pagina');
  await call('POST', `/artistas/anuncio/${b.user.id}/clique`);
  const meu = (await call('GET', '/artistas/eu/pacote', b.accessToken)).pacote.anuncio;
  assert.equal(meu.vistos >= 2, true);
  assert.equal(meu.cliques, 1);
  // Cancelar: vale até o fim do mês pago.
  assert.equal((await call('POST', '/artistas/eu/pacote/cancelar', art.accessToken)).pacote.status, 'ate_o_fim');
});

test('Reels de artista: só quem tem música publica nas Músicas, com o botão da música', async () => {
  const sem = await signup('Sem Música', '58204731671', 'semmusica');
  await assert.rejects(call('POST', '/reels', sem.accessToken, { video: '/media/rv0', area: 'musica' }), /403/);
  const art = await signup('Rafa Trap', '61930485700', 'rafatrap');
  const pag = await call('POST', '/paginas', art.accessToken, { name: 'Rafa Trap Som', category: 'arte' });
  const t = await call('POST', '/tracks', art.accessToken, { title: 'Pique Alto', genre: 'Rap', artistValue: 2, url: '/media/rt1', paginaId: pag.id });
  const r = await call('POST', '/reels', art.accessToken, { video: '/media/rv1', titulo: 'Lançamento!', area: 'musica', cta: { tipo: 'musica', trackId: 'srv_' + t.id, nome: 'Pique Alto', preco: 2.99 } });
  assert.equal(r.area, 'musica');
  assert.equal(r.cta.tipo, 'musica');
  assert.equal(r.cta.trackId, t.id);
  assert.equal(r.cta.artistaId, art.user.id);
  const lista = await call('GET', '/reels?area=musica', sem.accessToken);
  assert.ok(lista.some((x) => x.id === r.id));
});
