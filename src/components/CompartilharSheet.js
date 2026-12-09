// Compartilhar fora do Realyz: janelinha de baixo com o QR Code, Copiar link, Enviar para apps e Salvar QR.
//  - QR Code: para mostrar pessoalmente (loja, evento, balcão). A câmera abre direto o post ou o perfil.
//  - Copiar link: cola em qualquer lugar.
//  - Enviar para apps: abre o menu do celular (WhatsApp, e-mail...) com o texto e o link.
//  - Salvar QR: gera um PDF com o QR para imprimir.
// Quem abre o link sem o Realyz vê o conteúdo com o botão "Baixar o Realyz" (server/src/routes/compartilhar.js).
// Sem link (conteúdo de demonstração, sem servidor): só o texto vai para os apps.
import React, { useMemo, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Modal, Pressable, Share, Platform, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { Text } from '../responsive';
import { colors } from '../theme';
import { qrMatriz, qrSvg } from '../compartilhar';

const esc = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Desenha o QR com faixas horizontais (uma View por trecho preto), bem mais leve que um quadradinho por View.
function QrCode({ valor, tamanho = 196 }) {
  const m = useMemo(() => {
    try {
      return qrMatriz(valor);
    } catch (e) {
      return null;
    }
  }, [valor]);
  if (!m) return null;
  const n = m.length;
  const px = tamanho / n;
  return (
    <View style={{ width: tamanho, height: tamanho }} accessible accessibilityLabel="QR Code do link">
      {m.map((linha, r) => {
        const trechos = [];
        let c = 0;
        while (c < n) {
          if (!linha[c]) {
            c++;
            continue;
          }
          const ini = c;
          while (c < n && linha[c]) c++;
          trechos.push([ini, c - ini]);
        }
        return trechos.map(([ini, len]) => (
          <View key={`${r}-${ini}`} style={{ position: 'absolute', top: r * px, left: ini * px, width: len * px + 0.5, height: px + 0.5, backgroundColor: '#14120E' }} />
        ));
      })}
      <View style={st.miolo}>
        <Ionicons name="star" size={tamanho * 0.09} color={colors.primary} />
      </View>
    </View>
  );
}

export default function CompartilharSheet({ visible, onClose, link, texto, titulo, onCompartilhou }) {
  const insets = useSafeAreaInsets();
  const [copiado, setCopiado] = useState(false);
  const mensagem = [texto, link].filter(Boolean).join('\n');

  const copiar = async () => {
    try {
      await Clipboard.setStringAsync(link || mensagem);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1800);
    } catch (e) {
      Alert.alert('Copiar link', 'Não deu para copiar agora. Tente de novo.');
    }
  };
  const paraApps = async () => {
    try {
      const r = await Share.share(Platform.OS === 'ios' && link ? { message: texto || '', url: link } : { message: `${mensagem}\nRealyz · Pessoas reais. Negócios reais.` });
      if (!r || r.action !== Share.dismissedAction) onCompartilhou && onCompartilhou();
    } catch (e) {}
  };
  const salvarQr = async () => {
    if (!link) return;
    const html = `<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="font-family:sans-serif;text-align:center;padding:48px 24px;color:#14120E">
<div style="letter-spacing:6px;font-weight:800;font-size:22px">REALYZ</div>
<div style="margin:28px auto;width:320px">${qrSvg(link, 320)}</div>
<div style="font-size:20px;font-weight:700">${esc(titulo || 'Aponte a câmera')}</div>
<div style="font-size:14px;color:#5B564B;margin-top:8px">${esc(link)}</div>
<div style="font-size:13px;color:#5B564B;margin-top:28px">Pessoas reais. Negócios reais.</div>
</body></html>`;
    try {
      const Print = require('expo-print');
      if (Platform.OS === 'web') return await Print.printAsync({ html });
      const { uri } = await Print.printToFileAsync({ html });
      const Sharing = require('expo-sharing');
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'QR Code do Realyz', UTI: 'com.adobe.pdf' });
    } catch (e) {
      Alert.alert('Salvar QR', 'Não deu para gerar o PDF agora. Tente de novo.');
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(20,18,14,0.45)' }} onPress={onClose} accessibilityLabel="Fechar" />
      <View style={[st.sheet, { paddingBottom: 18 + insets.bottom }]}>
        <View style={st.grab} />
        <View style={st.topo}>
          <Text style={st.titulo}>Compartilhar</Text>
          <TouchableOpacity onPress={onClose} style={st.fechar} accessibilityLabel="Fechar">
            <Ionicons name="close" size={22} color={colors.muted} />
          </TouchableOpacity>
        </View>

        {link ? (
          <View style={st.qrCaixa}>
            <View style={st.qrFundo}>
              <QrCode valor={link} />
            </View>
            <Text style={st.qrDica}>{titulo ? `Aponte a câmera para abrir ${titulo}` : 'Aponte a câmera para abrir'}</Text>
            <Text style={st.qrLink} numberOfLines={1}>{link.replace(/^https?:\/\//, '')}</Text>
          </View>
        ) : null}

        <View style={st.acoes}>
          <TouchableOpacity style={st.acao} onPress={copiar} accessibilityLabel="Copiar link">
            <View style={st.bola}><Ionicons name={copiado ? 'checkmark' : 'link'} size={22} color={colors.primaryDark} /></View>
            <Text style={st.acaoTxt} numberOfLines={1}>{copiado ? 'Copiado' : link ? 'Copiar link' : 'Copiar'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={st.acao} onPress={paraApps} accessibilityLabel="Enviar para apps">
            <View style={st.bola}><Ionicons name="share-outline" size={22} color={colors.primaryDark} /></View>
            <Text style={st.acaoTxt} numberOfLines={1}>Enviar para apps</Text>
          </TouchableOpacity>
          {link ? (
            <TouchableOpacity style={st.acao} onPress={salvarQr} accessibilityLabel="Salvar QR Code em PDF">
              <View style={st.bola}><Ionicons name="download-outline" size={22} color={colors.primaryDark} /></View>
              <Text style={st.acaoTxt} numberOfLines={1}>Salvar QR</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 10, width: '100%', maxWidth: 520, alignSelf: 'center' },
  grab: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: '#E3DDD0', marginBottom: 6 },
  topo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  titulo: { fontSize: 18, fontWeight: '800', color: colors.text },
  fechar: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  qrCaixa: { alignItems: 'center', padding: 16, borderRadius: 20, backgroundColor: '#FBF7EE', borderWidth: 1, borderColor: '#F0E4C4', marginTop: 6 },
  qrFundo: { padding: 12, backgroundColor: '#fff', borderRadius: 16 },
  miolo: { position: 'absolute', left: '40%', top: '40%', width: '20%', height: '20%', backgroundColor: '#fff', borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  qrDica: { color: colors.muted, fontSize: 13, marginTop: 12, textAlign: 'center' },
  qrLink: { color: colors.primaryDark, fontSize: 12, fontWeight: '700', marginTop: 4, maxWidth: '100%' },
  acoes: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 18 },
  acao: { alignItems: 'center', flex: 1, paddingVertical: 4 },
  bola: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  acaoTxt: { fontSize: 12, fontWeight: '700', color: colors.text },
});
