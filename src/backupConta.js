// Backup da conta no servidor: o que o app guarda no aparelho (CRM, músicas, shows, favoritos, equipe,
// rádios e TVs, suporte, Arena...) ganha uma cópia na conta, para a pessoa ver O MESMO no celular, no
// site e num aparelho novo.
//
// Para não pesar o servidor:
//   - o aparelho continua sendo o principal (as telas leem e gravam no aparelho, como antes);
//   - cada parte sobe só quando muda, agrupada (espera 3 s sem mexer) e só se mudou de verdade;
//   - ao fechar ou minimizar o app (ou sair da aba do site) sobe na hora o que estava esperando;
//   - caches que vêm do servidor (acervo, faixas, exemplos) não sobem;
//   - para saber se outro aparelho mudou algo, pergunta só as versões (poucos bytes), no máximo a cada
//     30 segundos, ao abrir e ao voltar para o app; baixa só a parte que mudou.
// Foto, áudio e vídeo nunca entram aqui (já ficam no servidor de mídia; aqui vai só o endereço).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, serverOn } from './api';

// Chave no aparelho → parte do backup. limpar: tira o que não precisa subir.
const MAPA = {
  'realys.crm.v3': { chave: 'crm' },
  'realys.crm.campaigns.v1': { chave: 'crm_campanhas' },
  'realys.shows.v1': { chave: 'shows' },
  'realys.support.v1': { chave: 'suporte' },
  'realys.favorites.v1': { chave: 'favoritos' },
  'realys.team.v1': { chave: 'equipe' },
  'realys.music.v1': {
    chave: 'musicas',
    // Acervo e faixas do servidor são cache (o app busca de novo): só sobe o que é da pessoa.
    limpar: (o) => {
      const { server, acervo, acervoArtistas, ...resto } = o || {};
      return resto;
    },
    // Ao restaurar, mantém o cache que já está no aparelho.
    juntar: (srv, local) => ({ ...(local || {}), ...srv }),
  },
  'realys.tvs': { chave: 'tvs' },
  'realys.radios': { chave: 'radios' },
  'realys.stations.following': { chave: 'radios_seguindo' },
  'realys.arena.prefs.v1': { chave: 'arena' },
  'realyz.salaPlano': { chave: 'sala_plano', texto: true },
};
const META = 'realyz.backup.meta'; // { conta, versoes: { chave: updatedAt }, enviado: { chave: hash } }

let meta = null;
let conta = null; // serverId de quem está logado
const pendentes = new Map(); // chave do aparelho → valor
let timer = null;
const restaurando = new Set();
const recargas = new Map(); // chave do aparelho → função que relê do aparelho

// O módulo avisa como recarregar quando o backup traz uma versão mais nova de outro aparelho.
export const aoRestaurar = (chaveAparelho, fn) => recargas.set(chaveAparelho, fn);

const hash = (s) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return `${s.length}:${h}`;
};
async function lerMeta() {
  if (meta) return meta;
  try {
    meta = JSON.parse((await AsyncStorage.getItem(META)) || 'null');
  } catch (e) {}
  if (!meta || typeof meta !== 'object') meta = { conta: null, versoes: {}, enviado: {} };
  meta.versoes = meta.versoes || {};
  meta.enviado = meta.enviado || {};
  return meta;
}
const gravarMeta = () => originalSet(META, JSON.stringify(meta)).catch(() => {});

// O que sobe, já limpo (texto JSON). null = nada para subir.
function paraSubir(k, valor) {
  const m = MAPA[k];
  if (valor == null) return null;
  if (m.texto) return JSON.stringify(String(valor));
  try {
    const o = JSON.parse(valor);
    return JSON.stringify(m.limpar ? m.limpar(o) : o);
  } catch (e) {
    return null;
  }
}

// Toda gravação no aparelho passa por aqui: se for uma parte do backup, agenda a subida.
const originalSet = AsyncStorage.setItem.bind(AsyncStorage);
AsyncStorage.setItem = (k, v, ...rest) => {
  const r = originalSet(k, v, ...rest);
  if (MAPA[k] && !restaurando.has(k)) {
    pendentes.set(k, v);
    agendar();
  }
  return r;
};
function agendar() {
  if (timer) clearTimeout(timer);
  timer = setTimeout(enviar, 3000);
}
async function enviar() {
  timer = null;
  if (!conta || !serverOn()) return; // sem conta: fica guardado para quando entrar
  await lerMeta();
  if (meta.conta !== conta) return;
  for (const [k, v] of [...pendentes]) {
    pendentes.delete(k);
    const corpo = paraSubir(k, v);
    if (corpo == null) continue;
    const ch = MAPA[k].chave;
    const h = hash(corpo);
    if (meta.enviado[ch] === h) continue; // não mudou de verdade
    try {
      const r = await api('PUT', `/me/backup/${ch}`, { data: corpo });
      meta.versoes[ch] = r.updatedAt;
      meta.enviado[ch] = h;
    } catch (e) {
      pendentes.set(k, v); // tenta de novo na próxima
    }
  }
  gravarMeta();
  if (pendentes.size) setTimeout(agendar, 60000);
}

// Fechou ou minimizou: sobe já o que estava esperando os 3 s.
export function enviarBackupJa() {
  if (!pendentes.size) return;
  if (timer) clearTimeout(timer);
  timer = null;
  enviar();
}

// Ao entrar (e de tempos em tempos): baixa o que outro aparelho mudou; sobe o que só existe aqui.
let ultimaConferencia = 0;
let conferindo = false;
export async function conferirBackup(user, { forcar = false } = {}) {
  const id = user && user.serverId;
  if (!id || !serverOn()) return;
  if (conferindo || (!forcar && conta === id && Date.now() - ultimaConferencia < 30000)) return;
  conferindo = true;
  ultimaConferencia = Date.now();
  try {
    await lerMeta();
    if (meta.conta !== id) meta = { conta: id, versoes: {}, enviado: {} }; // outra conta neste aparelho
    conta = id;
    const { versoes = {} } = (await api('GET', '/me/backup')) || {};
    for (const k of Object.keys(MAPA)) {
      const m = MAPA[k];
      const srv = versoes[m.chave] || 0;
      const loc = meta.versoes[m.chave] || 0;
      if (srv > loc) {
        // Outro aparelho (ou o site) tem uma versão mais nova: traz para cá.
        const r = await api('GET', `/me/backup/${m.chave}`);
        if (!r || r.data == null) continue;
        let valor;
        if (m.texto) valor = JSON.parse(r.data);
        else {
          let local = null;
          try {
            local = JSON.parse((await AsyncStorage.getItem(k)) || 'null');
          } catch (e) {}
          const srvObj = JSON.parse(r.data);
          valor = JSON.stringify(m.juntar ? m.juntar(srvObj, local) : srvObj);
        }
        restaurando.add(k);
        await originalSet(k, valor).catch(() => {});
        restaurando.delete(k);
        meta.versoes[m.chave] = r.updatedAt;
        meta.enviado[m.chave] = hash(r.data);
        pendentes.delete(k);
        const fn = recargas.get(k);
        if (fn) {
          try {
            fn();
          } catch (e) {}
        }
      } else if (!srv) {
        // O servidor ainda não tem esta parte: sobe o que o aparelho já tem (primeiro backup).
        const v = await AsyncStorage.getItem(k).catch(() => null);
        if (v != null) pendentes.set(k, v);
      }
    }
    gravarMeta();
    if (pendentes.size) enviar();
  } catch (e) {
    // Sem internet ou servidor fora: tenta na próxima conferência.
  } finally {
    conferindo = false;
  }
}
// Saiu da conta: para de subir (o que ficou pendente sobe quando entrar de novo).
export function sairDoBackup() {
  conta = null;
}
