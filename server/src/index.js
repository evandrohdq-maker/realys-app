// Liga o servidor do Realyz:  npm start
import { loadConfig } from './config.js';
import { createApp } from './app.js';

const cfg = loadConfig();
const app = createApp(cfg);
app.server.listen(cfg.port, cfg.host, () => {
  console.log(`Realyz no ar em http://${cfg.host}:${cfg.port}  (dados em ${cfg.dataDir})`);
  if (cfg.testDeposits) console.log('Fase de testes: depósitos entram na hora, sem Pix de verdade (TEST_DEPOSITS=true).');
  // Lançamento: com o Pix do banco ligado, TEST_DEPOSITS precisa estar false (o dinheiro passa a ser de verdade).
  if (cfg.testDeposits && app.pix && app.pix.ready) console.warn('ATENÇÃO: Pix do banco ligado e TEST_DEPOSITS=true. Troque para TEST_DEPOSITS=false no .env antes de abrir para o público.');
  if (cfg.production && !cfg.biometricKeys) console.log('Aviso: BIOMETRIA_KEYS não configurada. Cadastros biométricos ficam parados até configurar.');
  if (cfg.production && !cfg.biometricServiceUrl) console.log('Aviso: BIOMETRIA_SERVICE_URL não configurada. Todo cadastro biométrico vai para revisão manual.');
  app.maintenance.start();
  app.meiValores.start(); // salário mínimo oficial → DAS do MEI (a cada 12 h)
  app.startPix();
  if (cfg.pixProvider && !app.pix.ready) console.log('Pix do banco desligado. Falta configurar: ' + app.pix.pendencias().join('; '));
  if (app.pix.ready) console.log('Pix do banco ligado: depósitos por cobrança Pix na conta do Realyz.');
  if (cfg.getnetPix && !app.pix.ready) console.log('Pix da GetNet desligado. Falta configurar: ' + app.getnet.pendencias().join('; '));
  if (app.pix.provedor === 'getnet') console.log(`Pix da GetNet ligado (${cfg.getnetAmbiente}): depósitos por cobrança Pix na conta de lojista.`);
  app.fiscal.start();
  const falta = app.fiscal.pendenciasConfig();
  if (falta.length) console.log('Notas fiscais desligadas. Falta configurar: ' + falta.join('; '));
});

const stop = async () => {
  console.log('Desligando o Realyz...');
  await app.close();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
