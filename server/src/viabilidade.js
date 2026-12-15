// Viabilidade de instalação (HP, "house position"): a operadora sobe o KMZ/KML dela com as casas que têm
// rede, e o cliente pesquisa pelo CEP e número, pela rua e número ou pelo GPS. O cliente nunca vê a
// lista de casas: só a resposta "tem viabilidade" ou "ainda não tem" (o arquivo é da operadora).
//
// KMZ = zip com um .kml dentro. Cada casa é um <Placemark> com <Point><coordinates>lng,lat</coordinates>
// e o endereço em <ExtendedData> (Data/value ou SchemaData/SimpleData), no <name> ou na <description>.
// Os nomes dos campos mudam de operadora para operadora: reconhecemos os comuns (CEP, logradouro, número,
// bairro, cidade, complemento) e a operadora pode informar outros na importação (mapa).
import { inflateRawSync } from 'node:zlib';

// Primeiro .kml de dentro do zip (ou o próprio buffer, se já for KML).
export function kmlDe(buf) {
  if (!buf || !buf.length) return '';
  if (buf.readUInt32LE(0) !== 0x04034b50) return buf.toString('utf8');
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) return '';
  const total = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  for (let k = 0; k < total && p + 46 <= buf.length; k++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const metodo = buf.readUInt16LE(p + 10);
    const tam = buf.readUInt32LE(p + 20);
    const nl = buf.readUInt16LE(p + 28);
    const el = buf.readUInt16LE(p + 30);
    const cl = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const nome = buf.toString('utf8', p + 46, p + 46 + nl);
    if (/\.kml$/i.test(nome)) {
      const ini = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
      const dados = buf.subarray(ini, ini + tam);
      return (metodo === 8 ? inflateRawSync(dados) : dados).toString('utf8');
    }
    p += 46 + nl + el + cl;
  }
  return '';
}

const semAcento = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '');
const tirarTags = (s) => String(s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
export const soDigitos = (s) => String(s || '').replace(/\D/g, '');

// Rua comparável: sem acento, minúscula, sem "rua/av./avenida…" na frente e sem pontuação.
const TIPOS_RUA = /^(rua|r|avenida|av|travessa|tv|trav|alameda|al|estrada|est|rodovia|rod|praca|pca|beco|largo|via|viela|servidao)\b\.?\s*/;
export function ruaNorm(s) {
  let t = semAcento(s).toLowerCase().replace(/[.,;:º°ª]/g, ' ').replace(/\s+/g, ' ').trim();
  t = t.replace(TIPOS_RUA, '');
  const ABREV = { doutor: 'dr', professor: 'prof', coronel: 'cel', general: 'gen', padre: 'pe', presidente: 'pres', marechal: 'mal', senador: 'sen', deputado: 'dep', governador: 'gov' };
  return t.split(' ').map((w) => ABREV[w] || w).join(' ');
}
export const cidadeNorm = (s) => semAcento(s).toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
// Número da casa: só os dígitos do começo ("123A" → "123"; "S/N" → "").
export const numeroNorm = (s) => (String(s || '').match(/\d+/) || [''])[0].replace(/^0+(?=\d)/, '');

const CAMPOS = {
  cep: /^(cep|zip|postal|codigo_?postal|cod_?cep)$/,
  rua: /^(logradouro|rua|endereco|end|street|nome_?logradouro|logr|address|via)$/,
  numero: /^(numero|num|nro|n|no|number|numero_?predial|num_?fachada|fachada)$/,
  bairro: /^(bairro|distrito|neighborhood|setor)$/,
  cidade: /^(cidade|municipio|city|localidade|mun)$/,
  complemento: /^(complemento|compl|comp|apto|apartamento)$/,
};
const chave = (k) => semAcento(k).toLowerCase().replace(/[^a-z0-9_]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '');

// Endereço que vem num texto só ("Rua X, 123 - Bairro - Cidade - 99000-000").
function doTexto(t) {
  const out = {};
  const cep = t.match(/\b(\d{5})-?(\d{3})\b/);
  if (cep) out.cep = cep[1] + cep[2];
  const rn = t.match(/^\s*([^,\d][^,]*?),\s*(\d+)/);
  if (rn) { out.rua = rn[1]; out.numero = rn[2]; }
  return out;
}

// Lê as casas do KML. mapa: { cep: 'NOME_DO_CAMPO', rua: ..., numero: ... } para campos com nomes diferentes.
export function lerHps(kml, mapa = {}) {
  const hps = [];
  const mapaN = Object.fromEntries(Object.entries(mapa || {}).filter(([, v]) => v).map(([k, v]) => [k, chave(v)]));
  const re = /<Placemark\b[\s\S]*?<\/Placemark>/g;
  let m;
  while ((m = re.exec(kml))) {
    const pm = m[0];
    const coord = pm.match(/<coordinates>\s*([-\d.]+)\s*,\s*([-\d.]+)/);
    const dados = {};
    for (const d of pm.matchAll(/<Data\s+name="([^"]+)"[^>]*>[\s\S]*?<value>([\s\S]*?)<\/value>[\s\S]*?<\/Data>/g)) dados[chave(d[1])] = tirarTags(d[2]);
    for (const d of pm.matchAll(/<SimpleData\s+name="([^"]+)"[^>]*>([\s\S]*?)<\/SimpleData>/g)) dados[chave(d[1])] = tirarTags(d[2]);
    const nome = tirarTags((pm.match(/<name>([\s\S]*?)<\/name>/) || [])[1]);
    const desc = tirarTags((pm.match(/<description>([\s\S]*?)<\/description>/) || [])[1]);
    // Descrição em tabela HTML ("CEP: 99000000 / Numero: 12"): vira campos também.
    for (const d of desc.matchAll(/([A-Za-zÀ-ú_ ]{2,30})\s*[:=]\s*([^:=]+?)(?=\s+[A-Za-zÀ-ú_ ]{2,30}\s*[:=]|$)/g)) {
      const k = chave(d[1]);
      if (!(k in dados)) dados[k] = d[2].trim();
    }
    const pega = (campo) => {
      if (mapaN[campo] && dados[mapaN[campo]] != null) return dados[mapaN[campo]];
      const k = Object.keys(dados).find((x) => CAMPOS[campo].test(x));
      return k ? dados[k] : '';
    };
    const hp = { cep: soDigitos(pega('cep')), rua: pega('rua'), numero: pega('numero'), bairro: pega('bairro'), cidade: pega('cidade'), complemento: pega('complemento') };
    if (!hp.rua || !hp.numero || !hp.cep) {
      const t = doTexto(nome) ;
      const t2 = doTexto(desc);
      hp.cep = hp.cep || t.cep || t2.cep || '';
      hp.rua = hp.rua || t.rua || t2.rua || '';
      hp.numero = hp.numero || t.numero || t2.numero || '';
    }
    hp.lat = coord ? Number(coord[2]) : null;
    hp.lng = coord ? Number(coord[1]) : null;
    if (hp.cep.length !== 8) hp.cep = '';
    if (!hp.cep && !hp.rua && hp.lat == null) continue;
    hps.push(hp);
  }
  return hps;
}

const distM = (lat1, lng1, lat2, lng2) => {
  const rad = (d) => (d * Math.PI) / 180;
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
  return 6371000 * 2 * Math.asin(Math.sqrt(a));
};

export function makeViabilidade(db) {
  // Troca toda a base da operadora pelo arquivo novo (o KMZ é sempre a foto atual da rede).
  function importar(companyId, buf, mapa) {
    const kml = kmlDe(buf);
    if (!kml || !/<kml|<Placemark/i.test(kml)) return { ok: false, erro: 'Arquivo não reconhecido. Envie o .kmz ou .kml da operadora.' };
    const hps = lerHps(kml, mapa);
    if (!hps.length) return { ok: false, erro: 'Não achamos casas (pontos) no arquivo.' };
    const ins = db.prepare('INSERT INTO internet_hps (company_id, cep, rua_norm, numero, bairro, cidade_norm, complemento, lat, lng) VALUES (?,?,?,?,?,?,?,?,?)');
    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare('DELETE FROM internet_hps WHERE company_id = ?').run(companyId);
      for (const h of hps) ins.run(companyId, h.cep, ruaNorm(h.rua), numeroNorm(h.numero), String(h.bairro || '').slice(0, 80), cidadeNorm(h.cidade), String(h.complemento || '').slice(0, 80), h.lat, h.lng);
      db.prepare('INSERT INTO internet_hps_lotes (company_id, total, com_endereco, com_gps, at) VALUES (?,?,?,?,?) ON CONFLICT(company_id) DO UPDATE SET total = excluded.total, com_endereco = excluded.com_endereco, com_gps = excluded.com_gps, at = excluded.at')
        .run(companyId, hps.length, hps.filter((h) => (h.cep || h.rua) && numeroNorm(h.numero)).length, hps.filter((h) => h.lat != null).length, Date.now());
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
    return { ok: true, ...resumo(companyId) };
  }

  const resumo = (companyId) => {
    const l = db.prepare('SELECT * FROM internet_hps_lotes WHERE company_id = ?').get(companyId);
    return l ? { total: l.total, comEndereco: l.com_endereco, comGps: l.com_gps, atualizadoEm: l.at } : { total: 0, comEndereco: 0, comGps: 0, atualizadoEm: null };
  };

  // Consulta: CEP + número, rua + número (+ cidade) ou GPS (até 40 m de uma casa da base).
  function consultar(companyId, { cep, rua, numero, cidade, lat, lng }) {
    const n = numeroNorm(numero);
    const c = soDigitos(cep);
    if (c.length === 8 && n) {
      if (db.prepare('SELECT 1 FROM internet_hps WHERE company_id = ? AND cep = ? AND numero = ? LIMIT 1').get(companyId, c, n)) return { viavel: true, por: 'cep' };
    }
    const r = ruaNorm(rua);
    if (r && n) {
      const cid = cidadeNorm(cidade);
      const achou = cid
        ? db.prepare("SELECT 1 FROM internet_hps WHERE company_id = ? AND rua_norm = ? AND numero = ? AND (cidade_norm = ? OR cidade_norm = '') LIMIT 1").get(companyId, r, n, cid)
        : db.prepare('SELECT 1 FROM internet_hps WHERE company_id = ? AND rua_norm = ? AND numero = ? LIMIT 1').get(companyId, r, n);
      if (achou) return { viavel: true, por: 'rua' };
    }
    if (Number.isFinite(Number(lat)) && Number.isFinite(Number(lng)) && lat !== null && lng !== null && lat !== '' && lng !== '') {
      const la = Number(lat), lo = Number(lng), d = 0.0005; // ~55 m
      const perto = db.prepare('SELECT lat, lng FROM internet_hps WHERE company_id = ? AND lat BETWEEN ? AND ? AND lng BETWEEN ? AND ? LIMIT 50').all(companyId, la - d, la + d, lo - d, lo + d);
      if (perto.some((h) => distM(la, lo, h.lat, h.lng) <= 40)) return { viavel: true, por: 'gps' };
    }
    // Rua conhecida na base, mas não esse número: vale avisar que a rede está perto.
    const ruaNaBase = (c.length === 8 && !!db.prepare('SELECT 1 FROM internet_hps WHERE company_id = ? AND cep = ? LIMIT 1').get(companyId, c)) || (r && !!db.prepare('SELECT 1 FROM internet_hps WHERE company_id = ? AND rua_norm = ? LIMIT 1').get(companyId, r));
    return { viavel: false, ruaAtendida: !!ruaNaBase };
  }

  const temBase = (companyId) => !!db.prepare('SELECT 1 FROM internet_hps WHERE company_id = ? LIMIT 1').get(companyId);
  return { importar, consultar, resumo, temBase };
}
