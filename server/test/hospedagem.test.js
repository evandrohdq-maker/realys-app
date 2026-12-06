// Hospedagem: anúncio do hotel, reserva com todos os hóspedes, envio direto à FNRH (API de mentira),
// check-in liberando o pagamento, temporada com titular responsável e as travas de menores.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { TERMO_ADESAO_VERSAO } from '../src/termos.js';
import { montarHospedagem } from '../src/fnrh.js';

let app, base, dir;
const T = {};
const chamadas = []; // o que o Realyz mandou para a "FNRH"
let fnrhResponde = 'ok';

// FNRH de mentira: confere o Basic auth e o cpf_solicitante e devolve como a API v2.
async function fakeFnrh(url, opts) {
  chamadas.push({ url, method: opts.method, headers: opts.headers, body: opts.body });
  const json = (status, data) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
  const esperado = 'Basic ' + Buffer.from('hotel.api:segredo-fnrh').toString('base64');
  if (opts.headers.Authorization !== esperado) return json(401, { erro: 'nao_autorizado', mensagem: 'Credenciais inválidas' });
  if (fnrhResponde === 'erro') return json(422, { mensagem: 'Campo cidade_id inválido' });
  if (url.endsWith('/dominios/fnrh/motivos_viagem')) return json(200, { dados: [{ id: 'LAZER_FERIAS' }] });
  if (url.endsWith('/hospedagem/registrar')) {
    const b = JSON.parse(opts.body);
    return json(201, { dados: { reserva: { reserva_id: 9001 }, dados_hospedes: b.dados_hospede.map((_, i) => ({ hospede_id: 500 + i })) } });
  }
  if (/\/reservas\/9001\/(checkin|checkout|cancelar|noshow)$/.test(url)) return json(200, { dados: [] });
  return json(404, { mensagem: 'não achei ' + url });
}

const dia = (n) => {
  const d = new Date(Date.now() + n * 86400000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(d);
};
async function api(method, path, { who, body } = {}) {
  const h = {};
  if (who) h.Authorization = `Bearer ${T[who]}`;
  if (body !== undefined) h['Content-Type'] = 'application/json';
  const res = await fetch(base + path, { method, headers: h, body: body !== undefined ? JSON.stringify(body) : undefined });
  return { status: res.status, data: await res.json().catch(() => null) };
}
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realys-hosp-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste', fnrhFetch: fakeFnrh }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
  const emp = (name, doc, username) =>
    api('POST', '/auth/signup', { body: { kind: 'empresa', titularNome: 'Titular Teste', titularCpf: '52998224725', name, doc, username, email: `${username}@t.com`, password: 'senha1234', nascimento: '1980-05-10', aceiteTermos: TERMO_ADESAO_VERSAO, segment: 'Hotel' } });
  const pes = (name, doc, username) => api('POST', '/auth/signup', { body: { kind: 'pessoa', name, doc, username, email: `${username}@t.com`, password: 'senha1234', nascimento: '1990-05-10', aceiteTermos: TERMO_ADESAO_VERSAO } });
  const h = await emp('Hotel Planalto Teste', '11.222.333/0001-81', 'hotelplanalto');
  assert.ok(h.status < 300, JSON.stringify(h.data));
  T.hotel = h.data.accessToken;
  const m = await emp('Casa da Serra Temporada', '45.997.418/0001-53', 'casadaserra');
  assert.ok(m.status < 300, JSON.stringify(m.data));
  T.casa = m.data.accessToken;
  const c = await pes('Clara Hóspede', '11144477735', 'clarahospede');
  assert.ok(c.status < 300, JSON.stringify(c.data));
  T.cli = c.data.accessToken;
  const amigo = await pes('Davi Amigo', '39053344705', 'daviamigo');
  T.amigo = amigo.data.accessToken;
  await api('POST', '/wallet/deposit', { who: 'cli', body: { amount: 5000 } });
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});

const residencia = { pais: 'BR', cep: '99010-000', cidadeIbge: '4314100', uf: 'RS', cidade: 'Passo Fundo', logradouro: 'Rua Independência', numero: '100', bairro: 'Centro' };

test('montarHospedagem: formato da API v2 (menor vai com o documento do responsável)', () => {
  const p = montarHospedagem({
    reserva: { id: 'hr_1', entrada: '2026-12-20', saida: '2026-12-22', adultos: 1, menores: 1, motivo_viagem: 'SAUDE', meio_transporte: 'ONIBUS' },
    hospedes: [
      { principal: true, menor: false, dados: { nome: 'Clara', documento: { tipo: 'CPF', numero: '11144477735' }, nascimento: '1990-05-10', genero: 'MULHER', nacionalidade: 'BR', residencia } },
      { principal: false, menor: true, dados: { nome: 'Lia', documento: { tipo: 'CPF', numero: '52998224725' }, nascimento: '2015-01-01', genero: 'MULHER', nacionalidade: 'BR', residencia } },
    ],
  });
  assert.equal(p.reserva.origem_reserva_id, 'OTA');
  assert.equal(p.reserva.quantidade_hospede_menor, 1);
  assert.equal(p.dados_hospede[0].is_principal, true);
  assert.equal(p.dados_hospede[0].dados_pessoais.cidade_id, 4314100);
  assert.equal(p.dados_hospede[0].dados_pessoais.raca_id, 'NAOINFORMAR');
  assert.deepEqual(p.dados_hospede[1].responsavel, { numero_documento: '11144477735', tipo_documento_id: 'CPF' });
  assert.equal(p.dados_hospede[1].dados_ficha.motivo_viagem_id, 'SAUDE');
});

test('hotel: anuncia, liga a FNRH, recebe reserva com todos os hóspedes e a ficha vai direto', async () => {
  // Pessoa sem CNPJ não anuncia.
  assert.equal((await api('POST', '/hospedagem/anuncios', { who: 'cli', body: { tipo: 'hotel', nome: 'Quarto pirata', cidade: 'Passo Fundo', preco: 100 } })).status, 403);
  const a = await api('POST', '/hospedagem/anuncios', { who: 'hotel', body: { tipo: 'hotel', nome: 'Suíte casal', cidade: 'Passo Fundo', endereco: 'Av. Brasil, 500', preco: 180, capacidade: 3, unidades: 2, comodidades: ['Wi-Fi', 'Café da manhã', 'Inventada'], cadastur: '12.345.678/0001-00' } });
  assert.equal(a.status, 201, JSON.stringify(a.data));
  assert.deepEqual(a.data.comodidades, ['Wi-Fi', 'Café da manhã']);
  assert.equal(a.data.meioHospedagem, true);
  assert.equal(a.data.regraHospedes, 'todos');

  // Chave da FNRH: errada primeiro (teste falha), depois a certa.
  let f = await api('PUT', '/hospedagem/fnrh', { who: 'hotel', body: { ambiente: 'homologacao', usuario: 'hotel.api', senha: 'errada', cpfSolicitante: '529.982.247-25' } });
  assert.equal(f.status, 200, JSON.stringify(f.data));
  f = await api('POST', '/hospedagem/fnrh/testar', { who: 'hotel' });
  assert.equal(f.data.teste.ok, false);
  f = await api('PUT', '/hospedagem/fnrh', { who: 'hotel', body: { senha: 'segredo-fnrh' } });
  assert.equal(f.data.teste, null); // trocou a chave: precisa testar de novo
  f = await api('POST', '/hospedagem/fnrh/testar', { who: 'hotel' });
  assert.equal(f.data.teste.ok, true, JSON.stringify(f.data));
  assert.equal(f.data.cpfSolicitante, '***.982.***-25');
  assert.equal(JSON.stringify(f.data).includes('segredo-fnrh'), false);

  // Busca pública com datas.
  const ent = dia(5);
  const sai = dia(7);
  const lista = await api('GET', `/hospedagem?cidade=passo fundo&entrada=${ent}&saida=${sai}&pessoas=2`);
  assert.equal(lista.data.anuncios.length, 1);

  // Hotel exige a ficha de todos: acompanhante sem documento é recusado.
  const corpo = {
    anuncioId: a.data.id, entrada: ent, saida: sai, motivoViagem: 'NEGOCIOS', meioTransporte: 'ONIBUS', aceiteTermo: true,
    titular: { genero: 'MULHER', nacionalidade: 'BR', residencia },
    acompanhantes: [{ nome: 'Bruno Acompanhante', nascimento: '1988-03-02', genero: 'HOMEM', nacionalidade: 'BR', residencia }],
  };
  let r = await api('POST', '/hospedagem/reservas', { who: 'cli', body: corpo });
  assert.equal(r.status, 400);
  corpo.acompanhantes[0].documento = { tipo: 'CPF', numero: '529.982.247-25' };
  // Sem aceitar o termo, não reserva.
  assert.equal((await api('POST', '/hospedagem/reservas', { who: 'cli', body: { ...corpo, aceiteTermo: false } })).status, 400);
  r = await api('POST', '/hospedagem/reservas', { who: 'cli', body: corpo });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  assert.equal(r.data.valor, 360);
  assert.equal(r.data.adultos, 2);
  assert.equal(r.data.fnrh.status, 'pendente');
  assert.equal(r.data.hospedes[0].ficha, undefined); // o hóspede não recebe fichas de volta

  // O dinheiro saiu da carteira e ficou retido.
  const w = await api('GET', '/wallet', { who: 'cli' });
  assert.equal(w.data.balance ?? w.data.saldo ?? w.data.wallet?.balance, 4640, JSON.stringify(w.data));

  // A ficha foi para a FNRH.
  await espera(80);
  const reg = chamadas.find((c) => c.url.endsWith('/hospedagem/registrar'));
  assert.ok(reg, 'registrou na FNRH');
  assert.ok(reg.url.startsWith('https://homlowcode.serpro.gov.br/FNRH_API/rest/v2'));
  assert.equal(reg.headers.cpf_solicitante, '52998224725');
  const corpoFnrh = JSON.parse(reg.body);
  assert.equal(corpoFnrh.dados_hospede.length, 2);
  assert.equal(corpoFnrh.dados_hospede[0].dados_pessoais.nome, 'Clara Hóspede');
  assert.equal(corpoFnrh.dados_hospede[0].dados_pessoais.documento_id.numero_documento, '11144477735');
  assert.equal(corpoFnrh.dados_hospede[1].dados_ficha.meio_transporte_id, 'ONIBUS');

  // O painel do hotel mostra a ficha completa e o número da FNRH.
  let meus = await api('GET', '/hospedagem/meus', { who: 'hotel' });
  let rv = meus.data.reservas[0];
  assert.equal(rv.fnrh.status, 'enviada');
  assert.equal(rv.fnrh.reservaId, '9001');
  assert.equal(rv.hospedes[1].ficha.documento.numero, '52998224725');

  // Duas unidades: a terceira reserva nas mesmas datas não cabe.
  const outra = { ...corpo, acompanhantes: [] };
  assert.equal((await api('POST', '/hospedagem/reservas', { who: 'cli', body: outra })).status, 201);
  assert.equal((await api('POST', '/hospedagem/reservas', { who: 'cli', body: outra })).status, 409);

  // Check-in só na véspera: antes disso, recusa.
  assert.equal((await api('POST', `/hospedagem/reservas/${r.data.id}/checkin`, { who: 'hotel' })).status, 409);
  // Cancelamento pelo hóspede com 5 dias de antecedência: estorno total.
  meus = await api('GET', '/hospedagem/reservas/minhas', { who: 'cli' });
  const segunda = meus.data.reservas.find((x) => x.id !== r.data.id && x.status === 'confirmada');
  const c = await api('POST', `/hospedagem/reservas/${segunda.id}/cancelar`, { who: 'cli' });
  assert.equal(c.data.status, 'cancelada');
  assert.equal(c.data.pagamento, 'devolvida');
});

test('check-in libera o pagamento (menos 10%) e avisa a FNRH; check-out também', async () => {
  const a = await api('POST', '/hospedagem/anuncios', { who: 'hotel', body: { tipo: 'pousada', nome: 'Quarto família', cidade: 'Passo Fundo', preco: 100, capacidade: 4 } });
  const r = await api('POST', '/hospedagem/reservas', {
    who: 'cli',
    body: { anuncioId: a.data.id, entrada: dia(0), saida: dia(1), motivoViagem: 'SAUDE', meioTransporte: 'AUTOMOVEL', aceiteTermo: true, titular: { genero: 'MULHER', nacionalidade: 'BR', residencia } },
  });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  await espera(80);
  const antes = (await api('GET', '/wallet', { who: 'hotel' })).data;
  const ci = await api('POST', `/hospedagem/reservas/${r.data.id}/checkin`, { who: 'hotel' });
  assert.equal(ci.status, 200, JSON.stringify(ci.data));
  assert.equal(ci.data.status, 'hospedado');
  assert.equal(ci.data.pagamento, 'liberada');
  const depois = (await api('GET', '/wallet', { who: 'hotel' })).data;
  const saldo = (x) => x.balance ?? x.saldo ?? (x.wallet && x.wallet.balance);
  assert.equal(saldo(depois) - saldo(antes), 90);
  await espera(80);
  assert.ok(chamadas.some((x) => x.url.endsWith('/reservas/9001/checkin') && x.headers['Content-Type'] === 'text/plain'));
  const co = await api('POST', `/hospedagem/reservas/${r.data.id}/checkout`, { who: 'hotel' });
  assert.equal(co.data.status, 'concluida');
  // Outro cliente não mexe na reserva.
  assert.equal((await api('POST', `/hospedagem/reservas/${r.data.id}/checkin`, { who: 'casa' })).status, 404);
});

test('FNRH recusou: a reserva continua e fica "erro" com o motivo para reenviar', async () => {
  const a = await api('POST', '/hospedagem/anuncios', { who: 'hotel', body: { tipo: 'hostel', nome: 'Cama em quarto coletivo', cidade: 'Passo Fundo', preco: 60, capacidade: 1 } });
  fnrhResponde = 'erro';
  const r = await api('POST', '/hospedagem/reservas', {
    who: 'cli',
    body: { anuncioId: a.data.id, entrada: dia(10), saida: dia(11), motivoViagem: 'ESTUDOS_CURSOS', meioTransporte: 'ONIBUS', aceiteTermo: true, titular: { genero: 'MULHER', nacionalidade: 'BR', residencia } },
  });
  assert.equal(r.status, 201);
  await espera(80);
  let x = (await api('GET', '/hospedagem/meus', { who: 'hotel' })).data.reservas.find((y) => y.id === r.data.id);
  assert.equal(x.fnrh.status, 'erro');
  assert.match(x.fnrh.erro, /cidade_id/);
  fnrhResponde = 'ok';
  x = (await api('POST', `/hospedagem/reservas/${r.data.id}/fnrh`, { who: 'hotel' })).data;
  assert.equal(x.fnrh.status, 'enviada');
});

test('temporada: titular responde pelo grupo; anfitrião pode exigir todos verificados; menores com declaração', async () => {
  const a = await api('POST', '/hospedagem/anuncios', { who: 'casa', body: { tipo: 'temporada', nome: 'Casa com pátio', cidade: 'Passo Fundo', preco: 250, capacidade: 4, regraHospedes: 'titular' } });
  assert.equal(a.status, 201, JSON.stringify(a.data));
  const corpo = { anuncioId: a.data.id, entrada: dia(20), saida: dia(22), aceiteTermo: true, acompanhantes: [{ nome: 'Ana Amiga' }, { nome: 'Teo', menor: true }] };
  // Menor sem a declaração do responsável: recusa.
  assert.equal((await api('POST', '/hospedagem/reservas', { who: 'cli', body: corpo })).status, 400);
  const r = await api('POST', '/hospedagem/reservas', { who: 'cli', body: { ...corpo, declaracaoMenores: true } });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  assert.equal(r.data.adultos, 2);
  assert.equal(r.data.menores, 1);
  assert.equal(r.data.fnrh.status, 'nao_se_aplica');
  // Capacidade.
  assert.equal((await api('POST', '/hospedagem/reservas', { who: 'cli', body: { ...corpo, entrada: dia(30), saida: dia(31), declaracaoMenores: true, acompanhantes: [{ nome: 'A1' }, { nome: 'A2' }, { nome: 'A3' }, { nome: 'A4' }] } })).status, 400);

  // Agora o anfitrião exige todos os adultos verificados.
  await api('PUT', `/hospedagem/anuncios/${a.data.id}`, { who: 'casa', body: { ...a.data, regraHospedes: 'todos', aceitaMenores: false } });
  const sem = await api('POST', '/hospedagem/reservas', { who: 'cli', body: { anuncioId: a.data.id, entrada: dia(40), saida: dia(41), aceiteTermo: true, acompanhantes: [{ nome: 'Davi' }] } });
  assert.equal(sem.status, 400);
  const com = await api('POST', '/hospedagem/reservas', { who: 'cli', body: { anuncioId: a.data.id, entrada: dia(40), saida: dia(41), aceiteTermo: true, acompanhantes: [{ nome: 'Davi', usuario: '*daviamigo' }] } });
  assert.equal(com.status, 201, JSON.stringify(com.data));
  assert.equal(com.data.hospedes[1].verificado, true);
  // Não aceita mais menores.
  assert.equal((await api('POST', '/hospedagem/reservas', { who: 'cli', body: { anuncioId: a.data.id, entrada: dia(50), saida: dia(51), aceiteTermo: true, declaracaoMenores: true, acompanhantes: [{ nome: 'Teo', menor: true }] } })).status, 400);

  // Bloqueio de datas fecha o calendário.
  await api('PUT', `/hospedagem/anuncios/${a.data.id}/bloqueios`, { who: 'casa', body: { datas: [dia(60)] } });
  assert.equal((await api('POST', '/hospedagem/reservas', { who: 'cli', body: { anuncioId: a.data.id, entrada: dia(60), saida: dia(61), aceiteTermo: true } })).status, 409);
  const det = await api('GET', `/hospedagem/anuncios/${a.data.id}`);
  assert.ok(det.data.lotados.includes(dia(60)));
});
