// Atualização do APK por dentro do próprio app.
// Com o módulo nativo RealysUpdater (Android 12+), a atualização é automática: o app baixa,
// se instala por cima sozinho (sem a tela "Deseja atualizar?"), apaga o arquivo e reabre.
// O Android só exige, uma única vez, a chave "Instalar apps desconhecidos" do Realyz ligada.
// Sem o módulo (ou Android antigo), cai no instalador normal do Android, como antes.
// Cada APK sabe o número da própria versão (src/build.json, gravado pelo GitHub na hora de gerar).
// Ao abrir, o app pergunta ao GitHub qual é a versão mais nova publicada em Releases.
// Se for maior, o próprio Realyz baixa o APK para a pasta interna dele (não vai para Downloads),
// abre o instalador do Android por cima do app atual (mesmo pacote e mesma assinatura = atualização,
// não um app novo) e depois apaga o arquivo. Nada fica sobrando no celular.
import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Legacy from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';
import BUILD from './build.json';
import { API_URL } from './api';

let Native = null;
try {
  // eslint-disable-next-line global-require
  Native = require('expo-modules-core').requireOptionalNativeModule('RealysUpdater');
} catch (e) {
  Native = null;
}

// O celular aceita atualizar o Realyz sozinho, sem perguntar? (Android 12+ com o módulo)
export const supportsAutoUpdate = () => {
  try {
    return Platform.OS === 'android' && !!Native && Native.supportsSilentUpdate();
  } catch (e) {
    return false;
  }
};
// A chave "Instalar apps desconhecidos" do Realyz já foi ligada?
export const hasInstallPermission = () => {
  try {
    return !Native || Native.canRequestInstalls();
  } catch (e) {
    return true;
  }
};
// Abre direto a chave nas configurações (só precisa uma vez na vida do app).
export const openInstallPermission = () => {
  try {
    Native && Native.openInstallPermission();
  } catch (e) {}
};
// Acompanha o resultado: 'success' | 'confirm' | 'cancelled' | 'failed'.
export const onInstallStatus = (fn) => {
  if (!Native || !Native.addListener) return () => {};
  const sub = Native.addListener('onInstallStatus', (e) => fn(e && e.status, e && e.message));
  return () => sub && sub.remove && sub.remove();
};

// Manda ao servidor o motivo do último fechamento inesperado (se houver), para descobrir na hora
// o que derrubou o app em vez de adivinhar. Silencioso: sem servidor, não faz nada.
export function reportarUltimoFechamento() {
  try {
    if (!Native || !Native.ultimoFechamento || !API_URL) return;
    const txt = Native.ultimoFechamento();
    if (!txt) return;
    fetch(`${API_URL}/app/erro`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ build: CURRENT_BUILD, texto: String(txt).slice(0, 8000), aparelho: `${Platform.constants && Platform.constants.Model} Android ${Platform.Version}` }),
    }).catch(() => {});
  } catch (e) {}
}

export const REPO = 'evandrohdq-maker/realys-app';
export const CURRENT_BUILD = Number(BUILD.build) || 0;
export const VERSION_LABEL = CURRENT_BUILD ? `versão ${CURRENT_BUILD}` : 'versão de desenvolvimento';

// Sempre o mesmo nome: um download novo substitui o anterior, nunca acumula.
const APK_NAME = 'realys-update.apk';
const apkFile = () => new File(Paths.cache, APK_NAME);


// Código fixo deste celular (sorteado uma vez): o servidor usa para liberar a versão nova aos poucos
// (5%, 25%… 100%), sempre para os mesmos aparelhos primeiro.
let _id = null;
async function idDoAparelho() {
  if (_id) return _id;
  const arq = (Legacy.documentDirectory || '') + 'realyz-aparelho.txt';
  try {
    const t = (await Legacy.readAsStringAsync(arq)).trim();
    if (t) return (_id = t);
  } catch (e) {}
  _id = Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  try {
    await Legacy.writeAsStringAsync(arq, _id);
  } catch (e) {}
  return _id;
}

// Quem decide se tem versão nova é só o servidor do Realyz: é lá que o admin pausa uma versão com
// bug ou libera aos poucos. Sem resposta do servidor, o app segue na versão que tem (antes caía no
// GitHub, que passaria por cima da pausa).
export async function checkForUpdate() {
  if (!API_URL) return { available: false, current: CURRENT_BUILD };
  const id = await idDoAparelho();
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const t = setTimeout(() => ctl && ctl.abort(), 4000);
  const r = await fetch(`${API_URL}/app/versao?id=${encodeURIComponent(id)}`, { headers: { Accept: 'application/json' }, signal: ctl ? ctl.signal : undefined }).finally(() => clearTimeout(t));
  if (!r.ok) throw new Error('servidor respondeu ' + r.status);
  const v = await r.json();
  return { available: !!v.url && v.build > CURRENT_BUILD, latest: v.build, current: CURRENT_BUILD, url: v.url, size: v.size || 0, notes: (v.notes || '').trim(), name: v.name || `Realyz ${v.build}` };
}

// ── Trava "o app sempre abre" ──
// Antes de baixar, o app deixa uma marca com a versão que está instalando. Se a atualização der
// certo, o app reabre já na versão nova e a marca é apagada. Se o app FECHAR no meio (bug, falta de
// memória), a marca fica: na abertura seguinte o app vê que a última tentativa morreu, pula a
// atualização e abre normal. Só tenta essa mesma versão de novo depois de 24 h (ou pelo Perfil →
// Verificar atualizações). Assim um bug na atualização nunca deixa o cliente sem conseguir entrar.
const MARCA = () => (Legacy.documentDirectory || '') + 'realyz-atualizando.json';
const ESPERA_DEPOIS_DE_CAIR = 24 * 60 * 60 * 1000;

export async function marcarTentativa(build) {
  try {
    await Legacy.writeAsStringAsync(MARCA(), JSON.stringify({ build, em: Date.now(), de: CURRENT_BUILD }));
  } catch (e) {}
}
export async function limparTentativa() {
  try {
    await Legacy.deleteAsync(MARCA(), { idempotent: true });
  } catch (e) {}
}
// true = a última tentativa de instalar essa versão derrubou o app há pouco: não tenta agora.
export async function tentativaCaiu(build) {
  try {
    const m = JSON.parse(await Legacy.readAsStringAsync(MARCA()));
    if (!m || !m.build) return false;
    // A marca é de uma versão que já está instalada (deu certo) ou mais velha: apaga.
    if (m.build <= CURRENT_BUILD) {
      await limparTentativa();
      return false;
    }
    if (build && m.build !== build) return false; // versão nova diferente: pode tentar
    return Date.now() - (m.caiuEm || m.em) < ESPERA_DEPOIS_DE_CAIR;
  } catch (e) {
    return false;
  }
}
// Abertura do app: se sobrou marca de uma versão que não chegou a instalar, a tentativa caiu.
// Grava quando caiu (para contar as 24 h) e manda o aviso ao servidor junto com o diagnóstico.
export async function conferirTentativaAnterior() {
  try {
    const m = JSON.parse(await Legacy.readAsStringAsync(MARCA()));
    if (!m || !m.build) return;
    if (m.build <= CURRENT_BUILD) return limparTentativa();
    if (!m.caiuEm) {
      m.caiuEm = Date.now();
      await Legacy.writeAsStringAsync(MARCA(), JSON.stringify(m));
      if (API_URL) {
        fetch(`${API_URL}/app/erro`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ build: CURRENT_BUILD, texto: `A atualização para a versão ${m.build} fechou o app no meio. O app pulou a atualização e abriu normal.` }),
        }).catch(() => {});
      }
    }
  } catch (e) {}
}

// Apaga o APK que ficou da última atualização. Roda toda vez que o app abre:
// se o app abriu já atualizado, o arquivo não serve mais para nada.
export function cleanupOldUpdate() {
  try {
    const f = apkFile();
    if (f.exists) f.delete();
  } catch (e) {
    // sem problema: o Android também limpa a pasta de cache sozinho
  }
}

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

// Link do APK nas Releases do GitHub (plano B quando o servidor do Realyz cai no meio do download).
async function urlDoGithub() {
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } });
    if (!res.ok) return null;
    const rel = await res.json();
    const apk = (rel.assets || []).find((a) => String(a.name).toLowerCase().endsWith('.apk'));
    return apk ? apk.browser_download_url : null;
  } catch (e) {
    return null;
  }
}

const tamanhoBaixado = async (uri) => {
  try {
    const i = await Legacy.getInfoAsync(uri);
    return i.exists && i.size ? i.size : 0;
  } catch (e) {
    return 0;
  }
};

// Download que não desiste quando a internet ou o servidor caem no meio (o servidor reinicia sozinho a
// cada versão nova, e um APK de 120+ MB leva minutos no 4G). Cada queda continua de onde parou
// (pedido "Range"), com nova tentativa em poucos segundos. Da 3ª queda em diante, troca para o link do
// GitHub. A barra mostra o avanço de verdade (bytes que já chegaram), nunca volta para trás.
async function baixarComRetomada(url, totalBytes, onProgress) {
  const dest = apkFile().uri;
  let pct = 0;
  let total = totalBytes || 0;
  const avanco = ({ totalBytesWritten, totalBytesExpectedToWrite }, base) => {
    if (!onProgress) return;
    const t = total || (totalBytesExpectedToWrite > 0 ? base + totalBytesExpectedToWrite : 0);
    if (!t) return;
    const p = Math.min(99, Math.floor(((base + totalBytesWritten) / t) * 100));
    if (p > pct) {
      pct = p;
      onProgress(p);
    }
  };
  let link = url;
  let trocouParaGithub = false;
  const TENTATIVAS = 12;
  for (let tent = 0; tent < TENTATIVAS; tent++) {
    const ja = tent === 0 ? 0 : await tamanhoBaixado(dest);
    if (total && ja >= total) return; // já tinha chegado tudo
    try {
      const dl = Legacy.createDownloadResumable(link, dest, {}, (p) => avanco(p, ja), ja > 0 ? String(ja) : undefined);
      const res = await dl.downloadAsync();
      const status = res ? res.status : 0;
      // Pediu para continuar e o servidor mandou o arquivo inteiro (200): o que foi somado no fim
      // estragaria o APK. Apaga e recomeça do zero.
      if (ja > 0 && status === 200) {
        await Legacy.deleteAsync(dest, { idempotent: true });
        pct = 0;
        throw new Error('recomeçar');
      }
      if (status >= 200 && status < 300) {
        const fim = await tamanhoBaixado(dest);
        if (!total || fim >= total) return;
        throw new Error('arquivo incompleto');
      }
      if (status === 416) {
        // pediu além do fim: o arquivo trocou de versão no meio. Recomeça.
        await Legacy.deleteAsync(dest, { idempotent: true });
        pct = 0;
      }
      throw new Error('servidor respondeu ' + status);
    } catch (e) {
      if (tent === TENTATIVAS - 1) throw e;
      // Da 3ª queda em diante, o GitHub (mesmo APK). Arquivo diferente: recomeça do zero.
      if (tent >= 2 && !trocouParaGithub) {
        trocouParaGithub = true;
        const gh = await urlDoGithub();
        if (gh && gh !== link) {
          link = gh;
          total = 0;
          pct = 0;
          await Legacy.deleteAsync(dest, { idempotent: true }).catch(() => {});
        }
      }
      await esperar(Math.min(10000, 2000 + tent * 1500));
    }
  }
}

// Baixa o APK para dentro do app e abre a tela "Deseja atualizar este app?" do Android.
// onStage('downloading' | 'installing') avisa a tela em que passo está.
// onProgress(0 a 100) avisa o avanço do download. O avanço vem do tamanho do arquivo que já chegou;
// se o celular não informar, é estimado pelo tempo (e para em 95% até o download terminar).
// opts.forceIntent: pula a instalação automática e abre direto o instalador do Android (usado quando
// a automática falhou, para a atualização nunca ficar parada).
export async function installUpdate(url, onStage, onProgress, totalBytes, opts = {}) {
  if (Platform.OS !== 'android') throw new Error('Atualização de APK só existe no Android');

  cleanupOldUpdate();
  onStage && onStage('downloading');
  await baixarComRetomada(url, totalBytes, onProgress);
  const file = apkFile();
  onProgress && onProgress(100);

  onStage && onStage('installing');
  if (Native && !opts.forceIntent) {
    try {
      // Instala por cima pelo PackageInstaller e já apaga o arquivo baixado.
      await Native.install(file.uri);
      return 'native';
    } catch (e) {
      // se o módulo falhar, segue pelo instalador normal abaixo
    }
  }
  // VIEW + tipo de pacote abre o instalador do sistema. O flag 1 (FLAG_GRANT_READ_URI_PERMISSION)
  // deixa o instalador ler o arquivo, que continua privado do Realyz.
  await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
    data: file.contentUri,
    type: 'application/vnd.android.package-archive',
    flags: 1,
  });
  // Não apaga aqui: o instalador ainda pode estar lendo o arquivo.
  // Ele fica na pasta privada do Realyz (invisível para a pessoa) e é apagado na próxima abertura.
  return 'intent';
}
