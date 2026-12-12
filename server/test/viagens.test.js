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

test('foto com licença livre vem com autor e licença; licença fechada fica de fora; mapa (svg) também', async () => {
  const pedidos = [];
  const buscar = async (u) => {
    pedidos.push(u);
    if (u.includes('/summary/Aberta')) return resumo('Aberta.jpg');
    if (u.includes('/summary/Fechada')) return resumo('Fechada.jpg');
    if (u.includes('/summary/Mapa')) return resumo('Mapa.svg');
    if (u.includes('Aberta.jpg')) return meta('CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0');
    if (u.includes('Fechada.jpg')) return meta('CC BY-NC 2.0', 'https://creativecommons.org/licenses/by-nc/2.0');
    throw new Error('HTTP 404');
  };
  const v = makeViagens({ buscar });
  const r = await v.fotos([
    { id: 'a', artigos: ['Aberta'] },
    { id: 'f', artigos: ['Fechada'] },
    { id: 'm', artigos: ['Mapa'] },
    { id: 'x', artigos: ['NaoExiste', 'Aberta'] },
  ]);
  assert.equal(r.a.autor, 'Fulano');
  assert.equal(r.a.licenca, 'CC BY-SA 4.0');
  assert.equal(r.a.foto, 'https://upload.wikimedia.org/thumb/x.jpg');
  assert.equal(r.f, null, 'licença que não deixa uso comercial fica de fora');
  assert.equal(r.m, null, 'svg (mapa, brasão) não serve de foto');
  assert.ok(r.x && r.x.licenca, 'tenta o próximo nome quando o primeiro não existe');
  const antes = pedidos.length;
  await v.fotos([{ id: 'a', artigos: ['Aberta'] }]);
  assert.equal(pedidos.length, antes, 'guardada: não pergunta de novo');
});
