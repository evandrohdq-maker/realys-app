// Meu veículo (motorista e motoboy), no jeito dos apps de corrida: uma lista de passos.
//   1) carro ou moto e os dados (modelo, cor, ano, placa);
//   2) documento do veículo (CRLV);
//   3) fotos guiadas: frente, traseira, laterais, interior (carro) e placa;
//   4) enviar para análise. A equipe confere e aprova.
// Aprovado, o modo de trabalho é liberado na hora (aviso 'veiculo' do servidor), sem instalar nada.
import React, { useEffect, useState } from 'react';
import { Modal, View, ScrollView, TouchableOpacity, Image, ActivityIndicator, StyleSheet, Alert, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { Text, TextInput } from '../responsive';
import { api, uploadMedia, mediaUrl, connectEvents } from '../api';
import { colors, soft } from '../theme';
import Brilho from './Brilho';

const FOTOS = {
  frente: { nome: 'Frente', dica: 'De frente, a uns 3 passos, com o veículo inteiro na foto.', icone: 'arrow-up-circle-outline' },
  traseira: { nome: 'Traseira', dica: 'De trás, com a placa aparecendo.', icone: 'arrow-down-circle-outline' },
  lado_esquerdo: { nome: 'Lado esquerdo', dica: 'De lado, pegando o veículo de ponta a ponta.', icone: 'arrow-back-circle-outline' },
  lado_direito: { nome: 'Lado direito', dica: 'Do outro lado, também de ponta a ponta.', icone: 'arrow-forward-circle-outline' },
  interior: { nome: 'Interior', dica: 'Por dentro: bancos e painel, com boa luz.', icone: 'car-sport-outline' },
  placa: { nome: 'Placa', dica: 'De perto, com todas as letras e números legíveis.', icone: 'reader-outline' },
};
const STATUS = {
  rascunho: { txt: 'Complete os passos e envie para análise.', cor: colors.muted, icone: 'create-outline' },
  em_analise: { txt: 'Em análise. Avisamos assim que for aprovado.', cor: colors.primaryDark, icone: 'time-outline' },
  aprovado: { txt: 'Veículo aprovado. Você já pode ficar disponível.', cor: colors.success, icone: 'checkmark-circle' },
  recusado: { txt: 'Precisa corrigir. Veja o motivo abaixo e envie de novo.', cor: colors.danger, icone: 'alert-circle' },
};
const idDe = (url) => String(url).split('/').pop();

function Passo({ n, titulo, ok, children }) {
  return (
    <View style={[s.card, soft]}>
      <View style={s.passoTopo}>
        <View style={[s.num, ok && { backgroundColor: colors.success }]}>
          {ok ? <Ionicons name="checkmark" size={14} color="#fff" /> : <Text style={s.numT}>{n}</Text>}
        </View>
        <Text style={s.h}>{titulo}</Text>
      </View>
      {children}
    </View>
  );
}

export default function MeuVeiculo({ visible, onClose, tipoInicial = 'carro' }) {
  const insets = useSafeAreaInsets();
  const [v, setV] = useState(null);
  const [tipo, setTipo] = useState(tipoInicial);
  const [modelo, setModelo] = useState('');
  const [cor, setCor] = useState('');
  const [ano, setAno] = useState('');
  const [placa, setPlaca] = useState('');
  const [busy, setBusy] = useState('');
  const [erro, setErro] = useState('');

  const aplicar = (x) => {
    setV(x);
    if (x) {
      setTipo(x.tipo); setModelo(x.modelo || ''); setCor(x.cor || ''); setAno(x.ano ? String(x.ano) : ''); setPlaca(x.placa || '');
    }
  };
  const carregar = () => api('GET', '/veiculo/meu').then((r) => aplicar(r.veiculo)).catch((e) => setErro(e.message));
  useEffect(() => {
    if (!visible) return undefined;
    setErro(''); carregar();
    const stop = connectEvents((e) => {
      if (e.type !== 'veiculo') return;
      carregar();
      const d = e.data || {};
      if (d.status === 'aprovado') Alert.alert('Veículo aprovado! 🎉', 'Seu modo de trabalho foi liberado. Fique disponível para receber corridas e entregas.');
      else if (d.status === 'recusado') Alert.alert('Veículo precisa de ajuste', d.motivo || 'Confira as fotos e envie de novo.');
    });
    return stop;
  }, [visible]);

  const travado = v && v.status === 'em_analise';
  const salvar = async (extra = {}) => {
    const r = await api('PUT', '/veiculo/meu', { tipo, modelo, cor, ano, placa, ...extra });
    aplicar(r.veiculo);
    return r.veiculo;
  };

  // Abre a câmera com a instrução da foto (no computador, escolhe o arquivo).
  const fotografar = async (chave) => {
    if (travado) return;
    const info = chave === 'crlv' ? { nome: 'Documento do veículo (CRLV)', dica: 'O documento inteiro, nítido e sem reflexo. Vale o CRLV digital (print do app da Carteira Digital de Trânsito).' } : FOTOS[chave];
    const tirar = async (galeria) => {
      setErro('');
      try {
        if (!galeria) {
          const p = await ImagePicker.requestCameraPermissionsAsync();
          if (p.status !== 'granted') return Alert.alert('Câmera', 'Libere a câmera nas configurações do celular.');
        }
        const opts = { mediaTypes: ['images'], quality: 0.75, allowsEditing: false };
        const res = galeria ? await ImagePicker.launchImageLibraryAsync(opts) : await ImagePicker.launchCameraAsync({ ...opts, cameraType: ImagePicker.CameraType.back });
        if (res.canceled) return;
        setBusy(chave);
        const id = idDe(await uploadMedia(res.assets[0].uri, 'image/jpeg'));
        await salvar(chave === 'crlv' ? { crlv: id } : { fotos: { [chave]: id } });
      } catch (e) {
        setErro(e.message || 'Não deu para enviar a foto. Tente de novo.');
      }
      setBusy('');
    };
    if (Platform.OS === 'web') return tirar(true);
    // Como nos apps de corrida: antes de abrir a câmera, mostra o que fotografar.
    Alert.alert(info.nome, info.dica, [
      { text: 'Cancelar', style: 'cancel' },
      ...(chave === 'crlv' ? [{ text: 'Da galeria', onPress: () => tirar(true) }] : []),
      { text: 'Abrir câmera', onPress: () => tirar(false) },
    ]);
  };

  const enviar = async () => {
    setErro(''); setBusy('enviar');
    try {
      await salvar();
      const r = await api('POST', '/veiculo/meu/enviar');
      aplicar(r.veiculo);
    } catch (e) {
      setErro(e.message);
    }
    setBusy('');
  };

  const pedidas = (v && v.tipo === tipo && v.pedidas.length ? v.pedidas : tipo === 'moto' ? ['frente', 'traseira', 'lado_esquerdo', 'lado_direito', 'placa'] : Object.keys(FOTOS));
  const fotos = (v && v.fotos) || {};
  const prontas = pedidas.filter((k) => fotos[k]).length;
  const dadosOk = modelo.trim() && cor.trim() && ano.trim() && placa.trim();
  const st = STATUS[(v && v.status) || 'rascunho'];

  return (
    <Modal visible={!!visible} animationType="slide" onRequestClose={onClose}>
      <View style={[s.wrap, { paddingTop: insets.top }]}>
        <View style={s.topo}>
          <Text style={s.titulo}>Meu veículo</Text>
          <TouchableOpacity onPress={onClose} hitSlop={10} accessibilityLabel="Fechar"><Ionicons name="close" size={24} color={colors.text} /></TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40 }} keyboardShouldPersistTaps="handled">
          <View style={[s.status, { borderColor: st.cor }]}>
            <Ionicons name={st.icone} size={20} color={st.cor} />
            <Text style={[s.statusT, { color: st.cor }]}>{st.txt}</Text>
          </View>
          {v && v.status === 'recusado' && v.motivo ? <Text style={s.motivo}>Motivo: {v.motivo}</Text> : null}
          {erro ? <Text style={s.erro}>{erro}</Text> : null}

          <View pointerEvents={travado ? 'none' : 'auto'} style={travado && { opacity: 0.6 }}>
            <Passo n={1} titulo="Veículo" ok={!!dadosOk}>
              <View style={s.linha}>
                {[['carro', 'Carro', 'car-outline'], ['moto', 'Moto', 'bicycle-outline']].map(([id, nome, ic]) => (
                  <TouchableOpacity key={id} style={[s.opcao, tipo === id && s.opcaoOn]} onPress={() => setTipo(id)}>
                    <Ionicons name={ic} size={18} color={tipo === id ? colors.onPrimary : colors.primaryDark} />
                    <Text style={[s.opcaoT, tipo === id && { color: colors.onPrimary }]}>{nome}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TextInput style={s.input} value={modelo} onChangeText={setModelo} placeholder={tipo === 'moto' ? 'Modelo (ex.: CG 160)' : 'Modelo (ex.: Onix 1.0)'} placeholderTextColor={colors.muted} />
              <View style={s.linha}>
                <TextInput style={[s.input, { flex: 1 }]} value={cor} onChangeText={setCor} placeholder="Cor" placeholderTextColor={colors.muted} />
                <TextInput style={[s.input, { width: 90 }]} value={ano} onChangeText={(t) => setAno(t.replace(/\D/g, '').slice(0, 4))} placeholder="Ano" keyboardType="number-pad" placeholderTextColor={colors.muted} />
              </View>
              <TextInput style={s.input} value={placa} onChangeText={(t) => setPlaca(t.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7))} placeholder="Placa (ABC1D23)" autoCapitalize="characters" placeholderTextColor={colors.muted} />
              <TouchableOpacity style={s.btn2} onPress={() => salvar().catch((e) => setErro(e.message))}><Text style={s.btn2T}>Salvar dados</Text></TouchableOpacity>
            </Passo>

            <Passo n={2} titulo="Documento do veículo (CRLV)" ok={!!(v && v.crlv)}>
              <TouchableOpacity style={s.doc} onPress={() => fotografar('crlv')}>
                {busy === 'crlv' ? <ActivityIndicator color={colors.primary} /> : v && v.crlv
                  ? <Image source={{ uri: mediaUrl('/media/' + v.crlv) }} style={s.docImg} resizeMode="cover" />
                  : <><Ionicons name="document-text-outline" size={26} color={colors.primaryDark} /><Text style={s.fotoT}>Fotografar o documento</Text></>}
              </TouchableOpacity>
            </Passo>

            <Passo n={3} titulo={`Fotos do veículo · ${prontas} de ${pedidas.length}`} ok={prontas === pedidas.length}>
              <View style={s.grade}>
                {pedidas.map((k) => (
                  <TouchableOpacity key={k} style={s.foto} onPress={() => fotografar(k)} accessibilityLabel={`Foto: ${FOTOS[k].nome}`}>
                    {busy === k ? <ActivityIndicator color={colors.primary} /> : fotos[k]
                      ? <Image source={{ uri: mediaUrl('/media/' + fotos[k]) }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                      : <Ionicons name={FOTOS[k].icone} size={26} color={colors.primaryDark} />}
                    <View style={s.fotoNome}><Text style={s.fotoNomeT} numberOfLines={1}>{fotos[k] ? '✓ ' : ''}{FOTOS[k].nome}</Text></View>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={s.mini}>Toque em cada uma: a câmera abre com a instrução da foto. Para refazer, toque de novo.</Text>
            </Passo>
          </View>

          {!travado && !(v && v.status === 'aprovado') ? (
            <TouchableOpacity style={[s.btn, busy === 'enviar' && { opacity: 0.6 }]} onPress={busy ? undefined : enviar}><Brilho radius={14} />
              {busy === 'enviar' ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={s.btnT}>Enviar para análise</Text>}
            </TouchableOpacity>
          ) : null}
        </ScrollView>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg },
  topo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 12 },
  titulo: { fontSize: 20, fontWeight: '700', color: colors.text },
  status: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1.5, borderRadius: 14, padding: 12, marginBottom: 10, backgroundColor: colors.card },
  statusT: { flex: 1, fontWeight: '700', fontSize: 14 },
  motivo: { color: colors.danger, marginBottom: 10, fontWeight: '600' },
  erro: { color: colors.danger, marginBottom: 10, fontWeight: '600' },
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 14, marginBottom: 12 },
  passoTopo: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  num: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  numT: { color: colors.onPrimary, fontWeight: '800', fontSize: 13 },
  h: { fontSize: 16, fontWeight: '700', color: colors.text, flex: 1 },
  linha: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  opcao: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1.5, borderColor: colors.primary, borderRadius: 12, paddingVertical: 10 },
  opcaoOn: { backgroundColor: colors.primary },
  opcaoT: { color: colors.primaryDark, fontWeight: '800' },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, color: colors.text, backgroundColor: colors.bg, marginBottom: 8 },
  doc: { height: 130, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.primary, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: colors.cardAlt },
  docImg: { width: '100%', height: '100%' },
  grade: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  foto: { width: '31.5%', aspectRatio: 1, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.primary, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: colors.cardAlt },
  fotoT: { color: colors.primaryDark, fontWeight: '700', marginTop: 6 },
  fotoNome: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(255,255,255,0.88)', paddingVertical: 3 },
  fotoNomeT: { textAlign: 'center', fontSize: 11, fontWeight: '700', color: colors.text },
  mini: { color: colors.muted, fontSize: 12, marginTop: 8 },
  btn: { backgroundColor: colors.primary, borderRadius: 14, paddingVertical: 15, alignItems: 'center', marginTop: 6 },
  btnT: { color: colors.onPrimary, fontWeight: '800', fontSize: 15 },
  btn2: { borderWidth: 1.5, borderColor: colors.primary, borderRadius: 12, paddingVertical: 10, alignItems: 'center' },
  btn2T: { color: colors.primaryDark, fontWeight: '800' },
});

// Cartão no painel Trabalhar: só para motorista e motoboy (conta no servidor). Mostra a situação e abre Meu veículo.
export function VeiculoCard() {
  const [tipo, setTipo] = useState(null);
  const [v, setV] = useState(null);
  const [aberto, setAberto] = useState(false);
  const carregar = () => api('GET', '/veiculo/meu').then((r) => { setV(r.veiculo); setTipo(r.tipoPedido); }).catch(() => {});
  useEffect(() => {
    carregar();
    return connectEvents((e) => e.type === 'veiculo' && carregar());
  }, []);
  if (!tipo) return null;
  const st = STATUS[(v && v.status) || 'rascunho'];
  return (
    <>
      <TouchableOpacity style={[s.card, soft, { flexDirection: 'row', alignItems: 'center', gap: 12 }]} onPress={() => setAberto(true)} activeOpacity={0.85}>
        <Ionicons name={tipo === 'moto' ? 'bicycle' : 'car-sport'} size={26} color={colors.primaryDark} />
        <View style={{ flex: 1 }}>
          <Text style={s.h}>Meu veículo</Text>
          <Text style={{ color: st.cor, fontWeight: '700', fontSize: 12.5, marginTop: 2 }} numberOfLines={2}>
            {v ? st.txt : 'Envie o documento e as fotos do veículo para liberar corridas e entregas.'}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.muted} />
      </TouchableOpacity>
      <MeuVeiculo visible={aberto} tipoInicial={tipo} onClose={() => { setAberto(false); carregar(); }} />
    </>
  );
}
