// Hall acessível: cadastro rápido (nome, e-mail e senha), Entrar com Google, modo visitante e
// "Complete seu cadastro" (CPF, nascimento e celular) antes da biometria.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { generateKeyPairSync, createSign } from 'node:crypto';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { TERMO_ADESAO_VERSAO } from '../src/termos.js';
import { conferirTokenGoogle, _limparCacheGoogle } from '../src/google.js';
import { usuarioDoNome } from '../src/routes/auth.js';
import { HttpError } from '../src/http.js';

let app, base, dir;
const enviados = [];
const contasGoogle = {
  'tok-ana': { sub: 'g-ana', email: 'ana.google@gmail.com', name: 'Ana Lima' },
  'tok-carla': { sub: 'g-carla', email: 'carla@exemplo.com', name: 'Carla Dias' },
  'tok-outro': { sub: 'g-outro', email: 'carla@exemplo.com', name: 'Outra Carla' },
};
const api = async (m, p, { token, body } = {}) => {
  const h = { 'Content-Type': 'application/json' };
  if (token) h.Authorization = `Bearer ${token}`;
  const r = await fetch(base + p, { method: m, headers: h, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, data: await r.json().catch(() => ({})) };
};

before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realys-cad-'));
  app = createApp(
    loadConfig({
      dataDir: dir,
      jwtSecret: 'x',
      adminPassword: 'admin12345',
      adminUsername: 'admin',
      exigirBiometria: true,
      mail: { ready: true, send: async (m) => (enviados.push(m), { sent: true }) },
      conselhos: { ready: false, check: async () => ({ status: 'manual' }) },
      googleVerify: async (t) => {
        const g = contasGoogle[t];
        if (!g) throw new HttpError(401, 'Não deu para confirmar sua conta Google.', 'google_token');
        return g;
      },
    })
  );
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});

test('cadastro rápido: nome, e-mail e senha; usuário automático; código no e-mail; entra pelo e-mail', async () => {
  const semTermo = await api('POST', '/auth/cadastro', { body: { name: 'Maria Souza', email: 'maria@exemplo.com', password: 'realyz2026' } });
  assert.equal(semTermo.status, 400);
  const difer = await api('POST', '/auth/cadastro', { body: { name: 'Maria Souza', email: 'maria@exemplo.com', password: 'realyz2026', confirmacao: 'outra2026', aceiteTermos: TERMO_ADESAO_VERSAO } });
  assert.equal(difer.status, 400);
  const c = await api('POST', '/auth/cadastro', { body: { name: 'Maria Souza', email: 'Maria@Exemplo.com', password: 'realyz2026', confirmacao: 'realyz2026', aceiteTermos: TERMO_ADESAO_VERSAO } });
  assert.equal(c.status, 201);
  assert.equal(c.data.user.username, 'mariasouza');
  assert.ok(c.data.accessToken);
  assert.ok(enviados.some((m) => m.to === 'maria@exemplo.com' && /código/.test(m.subject)));
  // Mesmo e-mail de novo: avisa que já existe.
  assert.equal((await api('POST', '/auth/cadastro', { body: { name: 'Maria S', email: 'maria@exemplo.com', password: 'realyz2026', aceiteTermos: TERMO_ADESAO_VERSAO } })).status, 409);
  // Outra Maria Souza ganha outro usuário.
  const c2 = await api('POST', '/auth/cadastro', { body: { name: 'Maria Souza', email: 'maria2@exemplo.com', password: 'realyz2026', aceiteTermos: TERMO_ADESAO_VERSAO } });
  assert.match(c2.data.user.username, /^mariasouza\d+$/);
  // Entra com o e-mail no lugar do usuário.
  const l = await api('POST', '/auth/login', { body: { login: 'maria@exemplo.com', password: 'realyz2026' } });
  assert.equal(l.status, 200);
  assert.equal(l.data.user.username, 'mariasouza');
});

test('modo visitante: navega, mas compra só depois de completar o cadastro (e da biometria)', async () => {
  const c = await api('POST', '/auth/cadastro', { body: { name: 'João Pedro', email: 'joao@exemplo.com', password: 'realyz2026', aceiteTermos: TERMO_ADESAO_VERSAO } });
  const token = c.data.accessToken;
  const me = await api('GET', '/me', { token });
  assert.deepEqual(me.data.faltaCadastro, ['cpf', 'nascimento', 'celular']);
  assert.equal(me.data.podeComprar, false);
  const compra = await api('POST', '/wallet/deposit', { token, body: { amount: 10 } });
  assert.equal(compra.status, 403);
  assert.equal(compra.data.code, 'cadastro_incompleto');

  // Completa aos poucos: o que falta diminui.
  assert.equal((await api('POST', '/me/completar', { token, body: { cpf: '123.456.789-00' } })).status, 400); // CPF inválido
  assert.equal((await api('POST', '/me/completar', { token, body: { nascimento: '01/01/2015' } })).data.code, 'maioridade');
  const p1 = await api('POST', '/me/completar', { token, body: { cpf: '529.982.247-25' } });
  assert.deepEqual(p1.data.falta, ['nascimento', 'celular']);
  const p2 = await api('POST', '/me/completar', { token, body: { nascimento: '10/05/1990', celular: '(54) 99999-1234' } });
  assert.deepEqual(p2.data.falta, []);
  // O CPF não troca depois de gravado.
  assert.equal((await api('POST', '/me/completar', { token, body: { cpf: '111.444.777-35' } })).status, 400);
  // Cadastro completo: agora a trava é a biometria.
  const depois = await api('POST', '/wallet/deposit', { token, body: { amount: 10 } });
  assert.equal(depois.data.code, 'biometria');

  // Outra conta não pode usar o mesmo CPF.
  const o = await api('POST', '/auth/cadastro', { body: { name: 'Pedro Alves', email: 'pedro@exemplo.com', password: 'realyz2026', aceiteTermos: TERMO_ADESAO_VERSAO } });
  assert.equal((await api('POST', '/me/completar', { token: o.data.accessToken, body: { cpf: '529.982.247-25' } })).status, 409);
});

test('Entrar com Google: cria a conta na primeira vez, entra nas próximas e liga o Google em conta do mesmo e-mail', async () => {
  // O app pergunta o ID do Google ao servidor (aqui, nos testes, não há ID configurado).
  assert.deepEqual((await api('GET', '/auth/google/config')).data, { webClientId: null, ligado: false });
  const semTermo = await api('POST', '/auth/google', { body: { idToken: 'tok-ana' } });
  assert.equal(semTermo.status, 400);
  const g1 = await api('POST', '/auth/google', { body: { idToken: 'tok-ana', aceiteTermos: TERMO_ADESAO_VERSAO } });
  assert.equal(g1.status, 200);
  assert.equal(g1.data.nova, true);
  assert.equal(g1.data.user.emailOk, true); // o Google já confirmou o e-mail
  const g2 = await api('POST', '/auth/google', { body: { idToken: 'tok-ana' } });
  assert.equal(g2.data.nova, false);
  assert.equal(g2.data.user.id, g1.data.user.id);
  // Conta do Google não tem senha: o login com senha explica o caminho.
  const l = await api('POST', '/auth/login', { body: { login: 'ana.google@gmail.com', password: 'qualquer123' } });
  assert.equal(l.data.code, 'conta_google');

  // Conta criada com e-mail e senha: o Google do mesmo e-mail entra nela (não cria outra).
  const c = await api('POST', '/auth/cadastro', { body: { name: 'Carla Dias', email: 'carla@exemplo.com', password: 'realyz2026', aceiteTermos: TERMO_ADESAO_VERSAO } });
  const g3 = await api('POST', '/auth/google', { body: { idToken: 'tok-carla' } });
  assert.equal(g3.data.user.id, c.data.user.id);
  assert.equal(g3.data.nova, false);
  // Outra conta Google com o mesmo e-mail não toma a conta.
  assert.equal((await api('POST', '/auth/google', { body: { idToken: 'tok-outro' } })).status, 409);
  // Token inválido.
  assert.equal((await api('POST', '/auth/google', { body: { idToken: 'falso' } })).status, 401);
});

test('usuário automático a partir do nome', () => {
  const tem = new Set(['mariasouza']);
  assert.equal(usuarioDoNome('José Ávila', () => false), 'joseavila');
  assert.match(usuarioDoNome('Maria Souza', (u) => tem.has(u)), /^mariasouza\d+$/);
  assert.match(usuarioDoNome('李', () => false), /^realyz/);
  assert.match(usuarioDoNome('Admin', () => false), /^realyzadmin/);
});

test('token do Google: assinatura, público (aud), validade e e-mail confirmado', async () => {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'k1', alg: 'RS256', use: 'sig' };
  const fetchImpl = async () => ({ ok: true, headers: { get: () => 'public, max-age=600' }, json: async () => ({ keys: [jwk] }) });
  const assinar = (payload, kid = 'k1') => {
    const h = Buffer.from(JSON.stringify({ alg: 'RS256', kid, typ: 'JWT' })).toString('base64url');
    const b = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const s = createSign('RSA-SHA256').update(`${h}.${b}`).sign(privateKey).toString('base64url');
    return `${h}.${b}.${s}`;
  };
  const exp = Math.floor(Date.now() / 1000) + 600;
  const bom = { iss: 'https://accounts.google.com', aud: 'web-id', sub: '123', email: 'Ana@Gmail.com', email_verified: true, name: 'Ana', exp };
  _limparCacheGoogle();
  const g = await conferirTokenGoogle(assinar(bom), ['web-id', 'android-id'], { fetchImpl });
  assert.deepEqual([g.sub, g.email, g.name], ['123', 'ana@gmail.com', 'Ana']);
  const recusa = async (tok, ids = ['web-id']) => assert.equal((await conferirTokenGoogle(tok, ids, { fetchImpl }).catch((e) => e)).status, 401);
  await recusa(assinar({ ...bom, aud: 'de-outro-app' }));
  await recusa(assinar({ ...bom, exp: Math.floor(Date.now() / 1000) - 3600 }));
  await recusa(assinar({ ...bom, email_verified: false }));
  await recusa(assinar({ ...bom, iss: 'https://falso.com' }));
  await recusa(assinar(bom).replace(/\.[^.]+$/, '.assinaturaerrada'));
  // Sem client IDs no servidor: avisa que está desligado.
  assert.equal((await conferirTokenGoogle(assinar(bom), [], { fetchImpl }).catch((e) => e)).status, 503);
});
