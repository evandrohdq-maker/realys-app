// Diagnóstico do Pix da GetNet (rode no servidor):  cd /opt/realys/server && node deploy/getnet-diagnostico.mjs
// 1. Descobre a API e o ambiente das chaves (se ainda não estão no .env).
// 2. Cria UMA cobrança Pix de R$ 1,00 que ninguém paga (expira em 2 minutos) e consulta ela.
// 3. Mostra só o FORMATO das respostas (nomes dos campos), sem chaves, token, ids nem o código Pix.
// Não mexe no banco do Realyz nem na carteira de ninguém.
import { loadConfig } from '../src/config.js';
import { makeGetnet } from '../src/pagamentos/getnet.js';

const cfg = loadConfig();
if (!process.env.GETNET_API || !cfg.getnetAmbiente) {
  const t = await makeGetnet(cfg).testarChaves();
  const ok = t.resultados.find((x) => x.ok);
  console.log('Teste das chaves:', t.resumo);
  if (!ok) process.exit(1);
  cfg.getnetApi = ok.api;
  cfg.getnetAmbiente = ok.ambiente;
}
console.log(`Criando um Pix de R$ 1,00 (API ${cfg.getnetApi}, ${cfg.getnetAmbiente}). Ninguém precisa pagar.`);
try {
  const d = await makeGetnet(cfg).diagnosticoPix(100);
  console.log(JSON.stringify(d, null, 1));
} catch (e) {
  console.log('Erro:', e.message);
}
