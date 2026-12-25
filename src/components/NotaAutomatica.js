// Nota automática do prestador: o Realyz emite a NFS-e do MEI ou da ME/EPP do Simples sem o prestador sair do app.
// 1. O prestador dá, uma vez, a procuração eletrônica ao CNPJ do Realyz no e-CAC (serviço NFS-e, código 00233).
// 2. Confirma aqui o CNPJ do MEI e o código do serviço.
// 3. No serviço concluído, toca em "Emitir nota": a nota sai no CNPJ dele e o bônus vem sozinho.
// O servidor diz se a emissão já está ligada (GET /me/nota-automatica). Desligada, o prestador já pode
// deixar tudo pronto e segue registrando a chave pelo Emissor Nacional.
import React, { useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Modal, Alert, ScrollView, Linking, Switch } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardLift } from '../keyboard';
import { Text, TextInput } from '../responsive';
import { api } from '../api';
import { colors, brl } from '../theme';
import { Button, Row } from './ui';

export const ECAC_URL = 'https://cav.receita.fazenda.gov.br/autenticacao/login';
const so = (v) => String(v || '').replace(/\D/g, '');
export const cnpjFmt = (v) => { const d = so(v); return d.length === 14 ? `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}` : d; };

// Uma consulta para todos os cartões da tela; recarrega depois de salvar.
let cache = null;
let pedido = null;
const ouvintes = new Set();
function carregar(forcar) {
  if (cache && !forcar) return Promise.resolve(cache);
  if (!pedido || forcar) {
    pedido = api('GET', '/me/nota-automatica')
      .then((r) => { cache = r; ouvintes.forEach((f) => f(r)); return r; })
      .catch(() => null)
      .finally(() => { pedido = null; });
  }
  return pedido;
}
export function useNotaAutomatica() {
  const [info, setInfo] = useState(cache);
  useEffect(() => {
    ouvintes.add(setInfo);
    carregar(false).then((r) => r && setInfo(r));
    return () => ouvintes.delete(setInfo);
  }, []);
  return [info, (novo) => { cache = novo; ouvintes.forEach((f) => f(novo)); }];
}

// Janela "Ativar nota automática": passo a passo da procuração + CNPJ e código do serviço.
export function AtivarNotaSheet({ open, onClose, info, onSaved }) {
  const insets = useSafeAreaInsets();
  const conf = (info && info.config) || {};
  const [cnpj, setCnpj] = useState(conf.cnpj ? cnpjFmt(conf.cnpj) : '');
  const [cod, setCod] = useState(conf.cTribNac || '');
  const [desc, setDesc] = useState(conf.descricao || '');
  const [proc, setProc] = useState(!!conf.procuracao);
  // MEI ou ME/EPP do Simples Nacional (a ME/EPP informa a alíquota efetiva do Simples, que o contador passa).
  const [regime, setRegime] = useState(conf.regime || 'mei');
  const [aliq, setAliq] = useState(conf.aliquotaSn != null ? String(conf.aliquotaSn).replace('.', ',') : '');
  const [im, setIm] = useState(conf.im || '');
  const [busy, setBusy] = useState(false);
  const cnpjRealyz = info && info.cnpjRealyz ? cnpjFmt(info.cnpjRealyz) : '';
  const sugestoes = (info && info.sugestoes) || [];
  const copiar = async () => {
    try { await Clipboard.setStringAsync(so(cnpjRealyz)); Alert.alert('Copiado', `CNPJ do Realyz: ${cnpjRealyz}`); } catch (e) {}
  };
  const salvar = async () => {
    if (so(cnpj).length !== 14) return Alert.alert('CNPJ', 'Digite o CNPJ da sua empresa (14 números).');
    if (regime === 'simples' && !(Number(aliq.replace(',', '.')) > 0)) return Alert.alert('Alíquota do Simples', 'Digite a alíquota efetiva do Simples (ex.: 6 ou 15,5). O seu contador passa esse número.');
    if (so(cod).length !== 6) return Alert.alert('Código do serviço', 'Escolha um dos serviços ou digite o código de 6 números.');
    if (!proc) return Alert.alert('Procuração', 'Primeiro dê a procuração ao Realyz no e-CAC (passos 1 a 3) e marque que já deu.');
    setBusy(true);
    try {
      const r = await api('PUT', '/me/nota-automatica', { cnpj, cTribNac: so(cod), descricao: desc, procuracao: proc, regime, aliquotaSn: regime === 'simples' ? aliq : undefined, im: im || undefined });
      onSaved && onSaved(r);
      Alert.alert('Nota automática ativada 🧾', r.disponivel ? 'Nos próximos serviços concluídos, toque em "Emitir nota" e o Realyz emite a nota no seu CNPJ.' : 'Tudo pronto do seu lado. Assim que o Realyz ligar a emissão, o botão "Emitir nota" aparece nos serviços concluídos.');
      onClose();
    } catch (e) {
      Alert.alert('Não foi possível salvar', e.message);
    } finally {
      setBusy(false);
    }
  };
  const Passo = ({ n, children }) => (
    <View style={s.passo}><Text style={s.num}>{n}</Text><View style={{ flex: 1 }}>{children}</View></View>
  );
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent><KeyboardLift style={{ flex: 1 }}>
      <View style={s.back}>
        <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={onClose} />
        <View style={[s.sheet, { paddingBottom: 16 + insets.bottom }]}>
          <View style={s.grip} />
          <Row>
            <Text style={s.titulo}>🧾 Nota automática</Text>
            <TouchableOpacity onPress={onClose} accessibilityLabel="Fechar" style={{ padding: 4, marginLeft: 'auto' }}>
              <Ionicons name="close" size={22} color={colors.muted} />
            </TouchableOpacity>
          </Row>
          <ScrollView style={{ maxHeight: 520 }} keyboardShouldPersistTaps="handled">
            <Text style={s.sub}>Faça uma vez só. Depois o Realyz emite a nota de cada serviço no seu CNPJ (MEI ou ME/EPP do Simples), sem você sair do app. É grátis e você pode cancelar a procuração quando quiser.</Text>
            <Passo n="1"><Text style={s.txt}>Entre no <Text style={s.forte}>e-CAC</Text> com a sua conta gov.br (prata ou ouro).</Text>
              <Button small variant="light" title="Abrir o e-CAC" style={{ marginTop: 6, alignSelf: 'flex-start' }} onPress={() => Linking.openURL(ECAC_URL)} />
            </Passo>
            <Passo n="2"><Text style={s.txt}>Vá em <Text style={s.forte}>Senhas e Procurações › Cadastro de procuração</Text> e ponha como procurador o CNPJ do Realyz:</Text>
              {cnpjRealyz ? (
                <TouchableOpacity onPress={copiar} style={s.copiar} accessibilityLabel="Copiar CNPJ do Realyz">
                  <Text style={s.cnpj}>{cnpjRealyz}</Text><Ionicons name="copy-outline" size={16} color={colors.primaryDark} style={{ marginLeft: 6 }} />
                </TouchableOpacity>
              ) : <Text style={[s.txt, { color: colors.muted, marginTop: 4 }]}>O CNPJ do Realyz aparece aqui assim que a emissão for ligada.</Text>}
            </Passo>
            <Passo n="3"><Text style={s.txt}>Marque só o serviço <Text style={s.forte}>NFS-e (código {(info && info.codigoProcuracao) || '00233'})</Text>, escolha a validade e confirme.</Text></Passo>
            <Passo n="4"><Text style={s.txt}>Volte aqui e preencha:</Text></Passo>
            <Text style={s.label}>Sua empresa é</Text>
            <Row style={{ gap: 8 }}>
              {[['mei', 'MEI'], ['simples', 'ME ou EPP (Simples)']].map(([k, l]) => (
                <TouchableOpacity key={k} onPress={() => setRegime(k)} style={[s.opcao, { flex: 1 }, regime === k && s.opcaoOn]}>
                  <Ionicons name={regime === k ? 'radio-button-on' : 'radio-button-off'} size={16} color={colors.primaryDark} />
                  <Text style={s.opcaoTxt}>{l}</Text>
                </TouchableOpacity>
              ))}
            </Row>
            <Text style={s.label}>CNPJ da empresa</Text>
            <TextInput value={cnpj} onChangeText={(t) => setCnpj(cnpjFmt(t))} keyboardType="number-pad" maxLength={18} placeholder="00.000.000/0001-00" placeholderTextColor={colors.muted} style={s.input} />
            {regime === 'simples' ? (
              <>
                <Text style={s.label}>Alíquota efetiva do Simples (%)</Text>
                <TextInput value={aliq} onChangeText={(t) => setAliq(t.replace(/[^\d,.]/g, ''))} keyboardType="decimal-pad" maxLength={6} placeholder="Ex.: 6 ou 15,5" placeholderTextColor={colors.muted} style={s.input} />
                <Text style={s.label}>Inscrição municipal (se a prefeitura pedir)</Text>
                <TextInput value={im} onChangeText={(t) => setIm(so(t))} keyboardType="number-pad" maxLength={15} placeholder="Opcional" placeholderTextColor={colors.muted} style={s.input} />
                <Text style={s.mini}>O seu contador passa a alíquota do mês. O Realyz confere na Receita se o CNPJ é do Simples.</Text>
              </>
            ) : null}
            <Text style={s.label}>Que serviço você faz?</Text>
            {sugestoes.map((x) => (
              <TouchableOpacity key={x.codigo} onPress={() => setCod(x.codigo)} style={[s.opcao, so(cod) === x.codigo && s.opcaoOn]}>
                <Ionicons name={so(cod) === x.codigo ? 'radio-button-on' : 'radio-button-off'} size={16} color={colors.primaryDark} />
                <Text style={s.opcaoTxt}>{x.nome}</Text>
              </TouchableOpacity>
            ))}
            <TextInput value={cod} onChangeText={(t) => setCod(so(t))} keyboardType="number-pad" maxLength={6} placeholder="Outro: código de 6 números" placeholderTextColor={colors.muted} style={s.input} />
            <Text style={s.mini}>Na dúvida, pergunte ao seu contador qual é o código do seu serviço.</Text>
            <Text style={s.label}>Descrição padrão da nota (opcional)</Text>
            <TextInput value={desc} onChangeText={setDesc} maxLength={300} placeholder="Ex.: Serviços de eletricista" placeholderTextColor={colors.muted} style={s.input} />
            <Row style={{ marginTop: 12 }}>
              <Switch value={proc} onValueChange={setProc} trackColor={{ true: colors.primary }} />
              <Text style={[s.txt, { flex: 1, marginLeft: 8 }]}>Já dei a procuração ao Realyz no e-CAC</Text>
            </Row>
            <Button title={busy ? 'Aguarde…' : 'Ativar nota automática'} disabled={busy} style={{ marginTop: 14, marginBottom: 6 }} onPress={salvar} />
          </ScrollView>
        </View>
      </View>
    </KeyboardLift></Modal>
  );
}

// Emitir a nota do serviço concluído (valor vazio = o que o cliente pagou pelo Realyz).
export function EmitirNota({ c, info, onDone }) {
  const [valor, setValor] = useState('');
  const [desc, setDesc] = useState('');
  const [busy, setBusy] = useState(false);
  const emitir = async () => {
    const v = valor.trim() ? Number(valor.replace(/\./g, '').replace(',', '.')) : undefined;
    if (v != null && !(v >= 1)) return Alert.alert('Valor', 'Digite o valor da nota ou deixe vazio para usar o que o cliente pagou.');
    setBusy(true);
    try {
      const r = await api('POST', `/calls/${c.id}/emitir-nota`, { valor: v, descricao: desc.trim() || undefined });
      onDone(r);
      Alert.alert('Nota emitida 🧾', `Nota de ${brl(r.emitida.valor)} emitida no seu CNPJ. Selo "Nota emitida", 1 h no topo da lista, 150 pontos e desconto nas lojas parceiras já valendo.`, [
        { text: 'Ver a nota', onPress: () => Linking.openURL(r.emitida.link) },
        { text: 'OK' },
      ]);
    } catch (e) {
      Alert.alert('Nota não emitida', e.message);
    } finally {
      setBusy(false);
    }
  };
  const conf = (info && info.config) || {};
  return (
    <View>
      <Text style={s.mini}>Sai no CNPJ {cnpjFmt(conf.cnpj)}{info && info.ambiente === 'testes' ? ' · ambiente de testes da Receita' : ''}.</Text>
      <TextInput value={valor} onChangeText={setValor} keyboardType="decimal-pad" placeholder="Valor (vazio = o que o cliente pagou)" placeholderTextColor={colors.muted} style={s.input} />
      <TextInput value={desc} onChangeText={setDesc} maxLength={300} placeholder={conf.descricao || `Descrição (padrão: ${c.service})`} placeholderTextColor={colors.muted} style={s.input} />
      <Button small title={busy ? 'Emitindo…' : 'Emitir nota'} disabled={busy} style={{ marginTop: 8, alignSelf: 'flex-start' }} onPress={emitir} />
    </View>
  );
}

const s = StyleSheet.create({
  back: { flex: 1, backgroundColor: 'rgba(15,20,35,0.35)' },
  sheet: { backgroundColor: colors.bg, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 16, paddingTop: 8 },
  grip: { alignSelf: 'center', width: 42, height: 5, borderRadius: 3, backgroundColor: colors.borderStrong, marginBottom: 10 },
  titulo: { color: colors.text, fontWeight: '800', fontSize: 16 },
  sub: { color: colors.muted, fontSize: 12.5, lineHeight: 18, marginTop: 6, marginBottom: 6 },
  passo: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 10 },
  num: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.primary, color: '#1A1200', textAlign: 'center', fontSize: 12, fontWeight: '800', lineHeight: 22, overflow: 'hidden', marginRight: 8 },
  txt: { color: colors.text, fontSize: 13, lineHeight: 19 },
  forte: { fontWeight: '800' },
  copiar: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', marginTop: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff' },
  cnpj: { color: colors.text, fontWeight: '800', fontSize: 14, letterSpacing: 0.3 },
  label: { color: colors.text, fontWeight: '700', marginTop: 14, marginBottom: 6 },
  input: { backgroundColor: '#fff', borderRadius: 10, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 10, paddingVertical: 8, color: colors.text, marginTop: 6 },
  opcao: { flexDirection: 'row', alignItems: 'center', paddingVertical: 7, paddingHorizontal: 8, borderRadius: 10, marginBottom: 4, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff' },
  opcaoOn: { borderColor: colors.primary },
  opcaoTxt: { color: colors.text, fontSize: 12.5, marginLeft: 8, flex: 1 },
  mini: { color: colors.muted, fontSize: 11.5, marginTop: 6, lineHeight: 16 },
});
