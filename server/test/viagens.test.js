// Viagens › Inspire-se: fotos da Wikipédia/Commons só com licença livre e crédito.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeViagens, arquivoDaFoto } from '../src/viagens.js';

test('nome do arquivo do Commons a partir do endereço da foto (inteira ou miniatura)', () => {
  assert.equal(arquivoDaFoto('https://upload.wikimedia.org/wikipedia/commons/a/ab/Gramado_Rua.jpg'), 'Gramado_Rua.jpg');
  assert.equal(arquivoDaFoto('https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/C%C3%A2nion.jpg/320px-C%C3%A2nion.jpg'), 'Cânion.jpg');
  assert.equal(arquivoDaFoto('https://exemplo.com/x.jpg'), null);
});

const resumo = (file) => ({ type: 'standard', originalimage: { source: `https://upload.wikimedia.org/wikipedia/commons/a/ab/${file}` } });
const meta = (lic, url) => ({ query: { pages: { 1: { imageinfo: [{ url: 'https://upload.wikimedia.org/x.jpg', thumburl: 'https://upload.wikimedia.org/thumb/x.jpg', descriptionurl: 'https://commons.wikimedia.org/wiki/File:x.jpg', extmetadata: { Artist: { value: '<a href="#">Fulano</a>' }, LicenseShortName: { value: lic }, LicenseUrl: { value: url } } }] } } } });

const tmp = async () => {
  const { mkdtempSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  return mkdtempSync(join(tmpdir(), 'viagens-'));
};
const galeriaVazia = { query: { pages: {} } };

test('foto com licença livre vem com autor e licença; licença fechada fica de fora; mapa (svg) também', async () => {
  const pedidos = [];
  const buscar = async (u) => {
    pedidos.push(u);
    if (u.includes('generator=search')) return galeriaVazia;
    if (u.includes('/summary/Aberta')) return resumo('Aberta.jpg');
    if (u.includes('/summary/Fechada')) return resumo('Fechada.jpg');
    if (u.includes('/summary/Mapa')) return resumo('Mapa.svg');
    if (u.includes('Aberta.jpg')) return meta('CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0');
    if (u.includes('Fechada.jpg')) return meta('CC BY-NC 2.0', 'https://creativecommons.org/licenses/by-nc/2.0');
    throw new Error('HTTP 404');
  };
  const v = makeViagens({ cfg: { dataDir: await tmp() }, buscar, baixar: async () => Buffer.alloc(5000, 1), pausa: 0 });
  const r = await v.fotos([
    { id: 'a', artigos: ['Aberta'] },
    { id: 'f', artigos: ['Fechada'] },
    { id: 'm', artigos: ['Mapa'] },
    { id: 'x', artigos: ['NaoExiste', 'Aberta'] },
  ]);
  assert.equal(r.a.autor, 'Fulano');
  assert.equal(r.a.licenca, 'CC BY-SA 4.0');
  assert.match(r.a.foto, /^\/viagens\/foto\/a\.jpg\?v=\d+$/);
  assert.equal(r.f, null, 'licença que não deixa uso comercial fica de fora');
  assert.equal(r.m, null, 'svg (mapa, brasão) não serve de foto');
  assert.ok(r.x && r.x.licenca, 'tenta o próximo nome quando o primeiro não existe');
  const antes = pedidos.length;
  await v.fotos([{ id: 'a', artigos: ['Aberta'] }]);
  assert.equal(pedidos.length, antes, 'guardada: não pergunta de novo');
});

test('a foto é baixada uma vez, guardada no servidor e entregue pelo endereço do Realyz', async () => {
  const { existsSync, readFileSync } = await import('node:fs');
  const { join } = await import('node:path');
  const dataDir = await tmp();
  const buscar = async (u) => {
    if (u.includes('generator=search')) return galeriaVazia;
    if (u.includes('/summary/')) return resumo('Aberta.jpg');
    return meta('CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0');
  };
  let baixadas = 0;
  const baixar = async () => (baixadas++, Buffer.alloc(5000, 1));
  const v = makeViagens({ cfg: { dataDir }, buscar, baixar, pausa: 0 });
  const r = await v.fotos([{ id: 'aparados', artigos: ['Aberta'] }]);
  assert.match(r.aparados.foto, /^\/viagens\/foto\/aparados\.jpg\?v=\d+$/);
  assert.equal(r.aparados.guardada, true);
  assert.equal(r.aparados.autor, 'Fulano', 'o crédito continua');
  assert.ok(existsSync(join(dataDir, 'viagens', 'aparados.jpg')));
  assert.equal(readFileSync(join(dataDir, 'viagens', 'aparados.jpg')).length, 5000);
  await new Promise((ok) => setTimeout(ok, 3200)); // o arquivo da lista é salvo 3 s depois
  // Outro servidor (reiniciado) com a foto já guardada: não baixa de novo.
  const v2 = makeViagens({ cfg: { dataDir }, buscar, baixar, pausa: 0 });
  await v2.fotos([{ id: 'aparados', artigos: ['Aberta'] }]);
  assert.equal(baixadas, 1);
  assert.equal(v.caminhoFoto('../x'), null, 'nome de arquivo inseguro não passa');
});

test('o celular NUNCA recebe o link do Commons: sem foto baixada, fica sem; o servidor tenta outros tamanhos e de novo na hora', async () => {
  const buscar = async (u) => (u.includes('generator=search') ? galeriaVazia : u.includes('/summary/') ? resumo('Aberta.jpg') : meta('CC0', 'https://creativecommons.org/publicdomain/zero/1.0'));
  let falhar = true;
  const tentados = [];
  const baixar = async (url) => {
    tentados.push(url);
    if (falhar) throw new Error('HTTP 403');
    return Buffer.alloc(4000, 2);
  };
  const v = makeViagens({ cfg: { dataDir: await tmp() }, buscar, baixar, pausa: 0 });
  const r = await v.fotos([{ id: 'rio', artigos: ['Aberta'] }]);
  await new Promise((ok) => setTimeout(ok, 50));
  assert.equal(r.rio, null, 'nada de endereço de fora');
  assert.ok(tentados.length >= 2, 'tentou mais de um endereço (miniatura e arquivo inteiro)');
  // Depois o Commons volta: quando o celular pede a foto, o servidor baixa na hora.
  falhar = false;
  assert.equal(await v.garantir('rio'), true);
  const r2 = await v.fotos([{ id: 'rio', artigos: ['Aberta'] }]);
  assert.match(r2.rio.foto, /^\/viagens\/foto\/rio\.jpg/);
});

test('galeria: o servidor pesquisa mais fotos do lugar no Commons (só paisagem, licença livre, sem mapa)', async () => {
  const pg = (i, title, w, h, lic, url) => ({ index: i, title, imageinfo: [{ width: w, height: h, url: `https://upload.wikimedia.org/${i}.jpg`, thumburl: `https://upload.wikimedia.org/thumb/${i}/1280px-${i}.jpg`, descriptionurl: 'https://commons.wikimedia.org/wiki/' + encodeURIComponent(title), extmetadata: { Artist: { value: 'Autor ' + i }, LicenseShortName: { value: lic }, LicenseUrl: { value: url } } }] });
  const BY = 'https://creativecommons.org/licenses/by/4.0';
  const buscar = async (u) => {
    if (u.includes('generator=search')) {
      return { query: { pages: {
        1: pg(1, 'File:Itaimbezinho vista.jpg', 4000, 3000, 'CC BY 4.0', BY),
        2: pg(2, 'File:Mapa Itaimbezinho.jpg', 4000, 3000, 'CC BY 4.0', BY),
        3: pg(3, 'File:Cachoeira em pé.jpg', 2000, 3000, 'CC BY 4.0', BY),
        4: pg(4, 'File:Fechada.jpg', 4000, 3000, 'CC BY-NC 2.0', 'https://creativecommons.org/licenses/by-nc/2.0'),
        5: pg(5, 'File:Fortaleza mirante.jpg', 3000, 2000, 'CC0', 'https://creativecommons.org/publicdomain/zero/1.0'),
      } } };
    }
    if (u.includes('/summary/')) return resumo('Aberta.jpg');
    return meta('CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0');
  };
  const v = makeViagens({ cfg: { dataDir: await tmp() }, buscar, baixar: async () => Buffer.alloc(5000, 3), pausa: 0 });
  await v.fotos([{ id: 'aparados', artigos: ['Aberta'] }]);
  await new Promise((ok) => setTimeout(ok, 50));
  const r = await v.fotos([{ id: 'aparados', artigos: ['Aberta'] }]);
  const g = r.aparados.galeria;
  assert.equal(g.length, 2, 'só a vista e o mirante (sem mapa, sem foto em pé, sem licença fechada)');
  assert.deepEqual(g.map((x) => x.autor), ['Autor 1', 'Autor 5']);
  assert.match(g[0].foto, /^\/viagens\/foto\/aparados-g1\.jpg/);
  assert.equal(g[1].licenca, 'CC0');
});
