// "Termine seu cadastro para comprar" (modo visitante).
//
// Aparece quando a conta tenta comprar, contratar ou mexer com dinheiro sem ter tudo pronto, e pelo
// botão "Complete seu cadastro". Mostra o que já foi feito (verde) e o próximo passo (dourado):
// E-mail · CPF e nascimento · Celular · Biometria. Cada item abre ali mesmo. Feito uma vez, o
// produto continua no carrinho e a compra segue. Regras no servidor: POST /me/completar e bioGate.js.
import React, { useCallback, useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { Text, TextInput } from '../responsive';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { api, completarCadastro } from '../api';
import { formatCpf, formatPhone, onlyDigits, validCpf, ageFromBirth } from '../accounts';
import { BotaoHall, falarTela } from '../screens/HallCadastro';
import BiometriaScreen from '../screens/BiometriaScreen';

const VERDE = '#1B7A3A';

function Item({ n, titulo, estado, detalhe, aberto, onPress, children }) {
  const feito = estado === 'feito';
  const atual = aberto || estado === 'agora';
  return (
    <View style={[st.item, feito && st.itemFeito, atual && !feito && st.itemAtual]}>
      <TouchableOpacity onPress={onPress} disabled={feito} style={st.itemLinha} accessibilityRole="button" accessibilityLabel={`${titulo}. ${detalhe}`} accessibilityState={{ disabled: feito, expanded: !!aberto }}>
        {feito ? (
          <Ionicons name="checkmark-circle-outline" size={28} color={VERDE} />
        ) : (
          <View style={[st.num, atual ? st.numAtual : null]}>
            <Text style={st.numTexto}>{n}</Text>
          </View>
        )}
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={st.itemTitulo}>{titulo}</Text>
          <Text style={[st.itemDetalhe, feito && { color: '#1B6B34' }]}>{detalhe}</Text>
        </View>
        {feito ? null : <Ionicons name={aberto ? 'chevron-down' : 'chevron-forward'} size={22} color={colors.text} />}
      </TouchableOpacity>
      {aberto ? <View style={{ marginTop: 12 }}>{children}</View> : null}
    </View>
  );
}

function Campo({ label, ...rest }) {
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={st.label}>{label}</Text>
      <TextInput style={st.input} placeholderTextColor="#6B6B6B" accessibilityLabel={label} {...rest} />
    </View>
  );
}

export default function CompletarCadastro({ onClose, onPronto }) {
  const [me, setMe] = useState(null);
  const [bio, setBio] = useState(null); // status da biometria no servidor
  const [aberto, setAberto] = useState(null); // email | cpf | celular
  const [bioOpen, setBioOpen] = useState(false);
  const [cpf, setCpf] = useState('');
  const [nasc, setNasc] = useState('');
  const [cel, setCel] = useState('');
  const [codigo, setCodigo] = useState('');
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState(null);

  const carregar = useCallback(async () => {
    try {
      const [m, b] = await Promise.all([api('GET', '/me'), api('GET', '/biometria').catch(() => null)]);
      setMe(m);
      setBio(m && m.verificado ? 'aprovado' : b && b.status ? b.status : null);
      return m;
    } catch (e) {
      setErro(e.message);
      return null;
    }
  }, []);
  useEffect(() => {
    carregar();
  }, [carregar]);

  if (!me) {
    return (
      <View style={[st.tela, { alignItems: 'center', justifyContent: 'center' }]}>
        {erro ? <Text style={st.erroTexto}>{erro}</Text> : <ActivityIndicator color="#E0A800" />}
        <BotaoHall onPress={onClose} style={{ marginTop: 18, alignSelf: 'stretch' }}>
          Fechar
        </BotaoHall>
      </View>
    );
  }

  const falta = me.faltaCadastro || [];
  const emailOk = !!(me.user && me.user.emailOk);
  const cpfOk = !falta.includes('cpf') && !falta.includes('nascimento');
  const celOk = !falta.includes('celular');
  const bioOk = bio === 'aprovado';
  const bioAnalise = bio === 'em_analise';
  const ordem = [
    ['email', emailOk],
    ['cpf', cpfOk],
    ['celular', celOk],
    ['bio', bioOk || bioAnalise],
  ];
  const feitos = ordem.filter(([, ok]) => ok).length;
  const proximo = (ordem.find(([, ok]) => !ok) || [null])[0];
  const estado = (k, ok) => (ok ? 'feito' : proximo === k ? 'agora' : 'depois');

  const salvarCpf = async () => {
    if (!validCpf(cpf)) return setErro('CPF inválido. Confira os números.');
    const idade = ageFromBirth(nasc);
    if (idade == null) return setErro('Digite a data de nascimento assim: dia/mês/ano.');
    if (idade < 18) return setErro('O Realyz é só para maiores de 18 anos.');
    await enviar({ cpf: onlyDigits(cpf), nascimento: nasc });
  };
  const salvarCel = async () => {
    if (onlyDigits(cel).length < 10) return setErro('Digite o celular com DDD.');
    await enviar({ celular: onlyDigits(cel) });
  };
  const enviar = async (dados) => {
    setErro(null);
    setBusy(true);
    try {
      await completarCadastro(dados);
      setAberto(null);
      await carregar();
    } catch (e) {
      setErro(e.message);
    } finally {
      setBusy(false);
    }
  };
  const confirmarEmail = async () => {
    setErro(null);
    setBusy(true);
    try {
      await api('POST', '/me/email/confirmar', { codigo: codigo.replace(/\D/g, '') });
      setAberto(null);
      await carregar();
    } catch (e) {
      setErro(e.message);
    } finally {
      setBusy(false);
    }
  };
  const reenviar = async () => {
    try {
      await api('POST', '/me/email/enviar', {});
      Alert.alert('Código enviado', `Mandamos um código para ${me.user.email}.`);
    } catch (e) {
      Alert.alert('Não deu para enviar', e.message);
    }
  };
  const abrir = (k) => {
    setErro(null);
    if (k === 'bio') return setBioOpen(true);
    setAberto(aberto === k ? null : k);
  };
  const continuar = () => (proximo ? abrir(proximo) : onPronto && onPronto());

  const fala = `Termine seu cadastro para comprar. Faça só uma vez. Seu produto continua guardado no carrinho. ${feitos} de 4 feitos. ${
    proximo === 'email' ? 'Agora: confirmar o e-mail.' : proximo === 'cpf' ? 'Agora: CPF e data de nascimento.' : proximo === 'celular' ? 'Agora: celular.' : proximo === 'bio' ? 'Agora: biometria.' : 'Tudo pronto.'
  }`;

  return (
    <View style={st.tela}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 28 }} keyboardShouldPersistTaps="handled">
        <View style={st.cabeca}>
          <TouchableOpacity onPress={onClose} style={st.voltar} accessibilityRole="button" accessibilityLabel="Voltar">
            <Ionicons name="chevron-back" size={24} color={colors.text} />
            <Text style={st.voltarTexto}>Voltar</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => falarTela(fala)} style={st.ouvir} accessibilityRole="button" accessibilityLabel="Ouvir a tela">
            <Ionicons name="volume-high-outline" size={20} color={colors.text} />
          </TouchableOpacity>
        </View>
        <Text style={st.titulo} accessibilityRole="header">
          Termine seu cadastro para comprar
        </Text>
        <Text style={st.sub}>Faça só uma vez. Seu produto continua guardado no carrinho.</Text>
        <View style={st.progresso} accessibilityLabel={`${feitos} de 4 itens feitos`}>
          <View style={st.trilho}>
            <View style={[st.cheio, { width: `${(feitos / 4) * 100}%` }]} />
          </View>
          <Text style={st.contagem}>{feitos} de 4</Text>
        </View>

        <View style={{ gap: 10, marginTop: 18 }}>
          <Item n={1} titulo="E-mail" estado={estado('email', emailOk)} detalhe={emailOk ? (me.contaGoogle ? 'Feito · confirmado pelo Google' : 'Feito · confirmado') : 'Digite o código que mandamos por e-mail'} aberto={aberto === 'email'} onPress={() => abrir('email')}>
            <Campo label="Código de 6 números" value={codigo} onChangeText={(v) => setCodigo(v.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" autoComplete="one-time-code" maxLength={6} />
            <BotaoHall onPress={confirmarEmail} disabled={busy}>
              Confirmar e-mail
            </BotaoHall>
            <TouchableOpacity onPress={reenviar} style={st.link} accessibilityRole="button">
              <Text style={st.linkTexto}>Mandar outro código</Text>
            </TouchableOpacity>
          </Item>
          <Item n={2} titulo="CPF e nascimento" estado={estado('cpf', cpfOk)} detalhe={cpfOk ? 'Feito' : 'Uma pessoa, uma conta. O CPF não muda depois.'} aberto={aberto === 'cpf'} onPress={() => abrir('cpf')}>
            <Campo label="CPF" value={cpf} onChangeText={(v) => setCpf(formatCpf(onlyDigits(v)))} keyboardType="number-pad" placeholder="000.000.000-00" />
            <Campo
              label="Data de nascimento"
              value={nasc}
              onChangeText={(v) => {
                const d = v.replace(/\D/g, '').slice(0, 8);
                setNasc([d.slice(0, 2), d.slice(2, 4), d.slice(4, 8)].filter(Boolean).join('/'));
              }}
              keyboardType="number-pad"
              placeholder="DD/MM/AAAA"
              maxLength={10}
            />
            <BotaoHall onPress={salvarCpf} disabled={busy}>
              Salvar
            </BotaoHall>
          </Item>
          <Item n={3} titulo="Celular" estado={estado('celular', celOk)} detalhe={celOk ? 'Feito' : 'Com DDD, para os avisos dos seus pedidos'} aberto={aberto === 'celular'} onPress={() => abrir('celular')}>
            <Campo label="Celular com DDD" value={cel} onChangeText={(v) => setCel(formatPhone(v))} keyboardType="phone-pad" placeholder="(54) 99999-1234" autoComplete="tel" />
            <BotaoHall onPress={salvarCel} disabled={busy}>
              Salvar
            </BotaoHall>
          </Item>
          <Item n={4} titulo="Biometria" estado={estado('bio', bioOk || bioAnalise)} detalhe={bioOk ? 'Feito' : bioAnalise ? 'Enviada · estamos conferindo' : 'A câmera guia você, leva 2 minutos'} onPress={() => abrir('bio')} />
        </View>

        {erro ? (
          <View style={st.erro} accessibilityLiveRegion="polite">
            <Ionicons name="alert-circle-outline" size={22} color="#A3171A" />
            <Text style={st.erroTexto}>{erro}</Text>
          </View>
        ) : null}

        <BotaoHall onPress={continuar} disabled={busy} style={{ marginTop: 22 }}>
          {proximo ? 'Continuar de onde parei' : 'Pronto, voltar à compra'}
        </BotaoHall>
        <TouchableOpacity onPress={onClose} style={st.link} accessibilityRole="button">
          <Text style={st.linkTexto}>Fazer depois</Text>
        </TouchableOpacity>
      </ScrollView>
      <BiometriaScreen
        visible={bioOpen}
        onClose={async () => {
          setBioOpen(false);
          const m = await carregar();
          if (m && m.podeComprar && onPronto) onPronto();
        }}
      />
    </View>
  );
}

const st = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#FFFFFF' },
  cabeca: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  voltar: { minHeight: 44, flexDirection: 'row', alignItems: 'center', paddingRight: 12 },
  voltarTexto: { color: colors.text, fontWeight: '700', fontSize: 17, marginLeft: 2 },
  ouvir: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: '#8C8C8C', alignItems: 'center', justifyContent: 'center' },
  titulo: { color: colors.text, fontSize: 28, lineHeight: 34, fontWeight: '800', marginTop: 18 },
  sub: { color: '#4A4A4A', fontSize: 16, lineHeight: 24, marginTop: 8 },
  progresso: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18 },
  trilho: { flex: 1, height: 10, borderRadius: 5, backgroundColor: '#E2E2E2', overflow: 'hidden' },
  cheio: { height: 10, backgroundColor: '#F5B800' },
  contagem: { color: colors.text, fontWeight: '800', fontSize: 16 },
  item: { borderRadius: 12, borderWidth: 1.5, borderColor: '#D0D0D0', padding: 14 },
  itemFeito: { backgroundColor: '#F2F8F4', borderColor: '#B9DCC4' },
  itemAtual: { borderWidth: 2, borderColor: colors.text },
  itemLinha: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  num: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: '#8C8C8C', alignItems: 'center', justifyContent: 'center' },
  numAtual: { backgroundColor: '#F5B800', borderColor: '#F5B800' },
  numTexto: { color: colors.text, fontWeight: '800', fontSize: 14 },
  itemTitulo: { color: colors.text, fontWeight: '700', fontSize: 17 },
  itemDetalhe: { color: '#4A4A4A', fontSize: 14, marginTop: 2 },
  label: { color: colors.text, fontWeight: '700', fontSize: 16, marginBottom: 6 },
  input: { minHeight: 56, borderRadius: 12, borderWidth: 2, borderColor: '#8C8C8C', paddingHorizontal: 14, fontSize: 18, color: colors.text, backgroundColor: '#FFFFFF' },
  erro: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, backgroundColor: '#FDECEC', borderRadius: 12, padding: 14, marginTop: 16 },
  erroTexto: { flex: 1, color: '#7D1215', fontSize: 15, lineHeight: 22 },
  link: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  linkTexto: { color: '#7A5A00', fontWeight: '700', fontSize: 16 },
});
