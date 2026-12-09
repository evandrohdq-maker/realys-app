// Salvar uma conversa (ou um canal da Arena/Hub) antes da limpeza: gera um arquivo de texto e abre o
// "Compartilhar" do celular (salvar nos arquivos, mandar por e-mail, WhatsApp...). No site, baixa o arquivo.
import { Platform, Alert, Share } from 'react-native';
import { api } from './api';

const data = (t) => {
  const d = new Date(t);
  const z = (n) => String(n).padStart(2, '0');
  return `${z(d.getDate())}/${z(d.getMonth() + 1)}/${d.getFullYear()} ${z(d.getHours())}:${z(d.getMinutes())}`;
};

async function entregar(nomeBase, texto) {
  const nome = `${String(nomeBase || 'conversa').replace(/[^A-Za-z0-9À-ÿ_-]+/g, '-').slice(0, 40)}-${new Date().toISOString().slice(0, 10)}.txt`;
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([texto], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = nome;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return;
  }
  try {
    const { File, Paths } = require('expo-file-system');
    const Sharing = require('expo-sharing');
    const arq = new File(Paths.cache, nome);
    if (arq.exists) arq.delete();
    arq.create();
    arq.write(texto);
    if (await Sharing.isAvailableAsync()) return await Sharing.shareAsync(arq.uri, { mimeType: 'text/plain', dialogTitle: 'Salvar ou mandar por e-mail' });
  } catch (e) {}
  await Share.share({ message: texto });
}

// Conversa particular: tudo o que eu ainda vejo nela.
export async function salvarConversa(outroId, nomeOutro) {
  try {
    const r = await api('GET', `/conversations/${outroId}/exportar`);
    const l = (r && r.mensagens) || [];
    if (!l.length) return Alert.alert('Nada para salvar', 'Essa conversa está vazia.');
    const quem = (m) => (m.eu ? 'Você' : nomeOutro || (r.com && r.com.name) || 'Contato');
    const midias = l.filter((m) => m.media).length;
    const linhas = l.map((m) => `[${data(m.at)}] ${quem(m)}: ${m.text || ''}${m.media ? ` (${m.mediaType === 'video' ? 'vídeo' : m.mediaType === 'audio' ? 'áudio' : m.mediaType === 'arquivo' ? `arquivo${m.fileName ? ' ' + m.fileName : ''}` : 'foto'})` : ''}`.trim());
    const texto = `Conversa com ${nomeOutro || 'contato'} no Realyz\nSalva em ${data(Date.now())}\n\n${linhas.join('\n')}${midias ? `\n\nFotos, vídeos e arquivos (${midias}): abra a conversa no Realyz e salve os que quiser guardar.` : ''}\n`;
    await entregar(`conversa-${nomeOutro || 'realyz'}`, texto);
  } catch (e) {
    Alert.alert('Não deu para salvar', e.message || 'Tente de novo.');
  }
}

// Canal da Arena Gamer ou do Hub de Negócios.
export async function salvarCanal(canalId) {
  try {
    const r = await api('GET', `/canais/${canalId}/exportar`);
    const l = (r && r.mensagens) || [];
    if (!l.length) return Alert.alert('Nada para salvar', 'Esse canal está vazio.');
    const texto = `${r.espaco || 'Realyz'} · #${r.canal || 'canal'}\nSalvo em ${data(Date.now())}\n\n${l.map((m) => `[${data(m.at)}] ${m.who}: ${m.text}`).join('\n')}\n`;
    await entregar(`canal-${r.canal || 'realyz'}`, texto);
  } catch (e) {
    Alert.alert('Não deu para salvar', e.message || 'Tente de novo.');
  }
}
