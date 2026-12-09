// Linha de comando (só o dono do servidor, como root na VPS): recupera uma conta quando o e-mail de
// "Esqueci a senha" não serve (conta sem e-mail, como o administrador criado pelo .env).
// Uso (pelo script deploy/recuperar-conta.sh, que pergunta tudo):
//   node src/recuperarConta.js --listar                      → lista os administradores
//   printf '%s' "$SENHA" | node src/recuperarConta.js LOGIN [EMAIL]
// LOGIN: usuário (com ou sem *), e-mail ou CPF/CNPJ. Senha vazia = não troca. E-mail vazio = não troca.
// Trocar a senha desconecta a conta de todos os aparelhos.
import { loadConfig } from './config.js';
import { openDb } from './db.js';
import { join } from 'node:path';
import { hashPassword, validEmail } from './auth.js';

const cfg = loadConfig();
const db = openDb(cfg.dbFile || join(cfg.dataDir, 'realys.db'));
const mostrar = (u) => `${u.name} (*${u.username}) · e-mail: ${u.email || 'nenhum'}${u.email && !u.email_ok ? ' (não confirmado)' : ''}`;

try {
  const args = process.argv.slice(2);
  if (args[0] === '--listar') {
    const adms = db.prepare("SELECT * FROM users WHERE roles LIKE '%admin%' AND status = 'ativo' ORDER BY created_at").all();
    console.log(adms.length ? `Administradores:\n${adms.map((u) => `  - ${mostrar(u)}`).join('\n')}` : 'Nenhum administrador encontrado.');
  } else {
    const [login, emailNovo] = args;
    let senha = '';
    if (!process.stdin.isTTY) for await (const chunk of process.stdin) senha += chunk;
    senha = senha.replace(/\r?\n$/, '');
    const t = String(login || '').trim().replace(/^\*/, '');
    const d = t.replace(/\D/g, '');
    const u = t.includes('@')
      ? db.prepare('SELECT * FROM users WHERE lower(email) = lower(?)').get(t)
      : (d.length === 11 || d.length === 14) && /^[\d.\-\/\s]+$/.test(t)
        ? db.prepare('SELECT * FROM users WHERE doc = ?').get(d)
        : db.prepare('SELECT * FROM users WHERE lower(username) = lower(?)').get(t);
    if (!u) throw new Error(`Conta "${login}" não encontrada.`);
    const feito = [];
    if (emailNovo) {
      const e = String(emailNovo).trim().toLowerCase();
      if (!validEmail(e)) throw new Error('E-mail inválido.');
      const outro = db.prepare('SELECT username FROM users WHERE lower(email) = ? AND id <> ?').get(e, u.id);
      if (outro) throw new Error(`Esse e-mail já é da conta *${outro.username}.`);
      // O dono do servidor está cadastrando: já vale como confirmado.
      db.prepare('UPDATE users SET email = ?, email_ok = 1, email_cod_hash = NULL, email_cod_exp = NULL WHERE id = ?').run(e, u.id);
      feito.push('e-mail cadastrado');
    }
    if (senha) {
      if (senha.length < 8) throw new Error('A senha precisa ter pelo menos 8 caracteres.');
      db.prepare('UPDATE users SET pass_hash = ?, reset_hash = NULL, reset_exp = NULL, reset_tentativas = 0 WHERE id = ?').run(hashPassword(senha), u.id);
      db.prepare('DELETE FROM sessions WHERE user_id = ?').run(u.id);
      feito.push('senha trocada (a conta saiu de todos os aparelhos)');
    }
    const atual = db.prepare('SELECT * FROM users WHERE id = ?').get(u.id);
    console.log(`✅ ${mostrar(atual)}`);
    console.log(feito.length ? `Feito: ${feito.join(' e ')}.` : 'Nada mudou (senha e e-mail em branco).');
  }
} catch (e) {
  console.error(`❌ ${e.message}`);
  process.exitCode = 1;
} finally {
  db.close();
}
