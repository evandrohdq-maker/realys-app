// Hall de criação de conta (acessível).
//
// Uma pergunta por tela, letra grande, botões altos e o nome de cada campo escrito em cima dele.
// "Letra maior" liga o modo de letras maiores do app inteiro; "Ouvir a tela" lê a tela em voz alta.
// Caminhos: Continuar com Google (cai direto em "Conta criada") ou Criar conta com e-mail
// (e-mail → nome e senha → código do e-mail → Conta criada). A conta nasce no modo visitante:
// CPF, nascimento, celular e biometria só quando for comprar (components/CompletarCadastro.js).
// Botões: brancos com borda dourada e a letra preta com sombra prateada.
import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Image, Platform, Alert, useWindowDimensions, ActivityIndicator } from 'react-native';
import { Text, TextInput } from '../responsive';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { speakSoft, stopSpeaking } from '../voice';
import { validEmail, passwordProblem } from '../accounts';
import { api, cadastroRapido } from '../api';
import { TERMO_ADESAO_VERSAO } from '../termoAdesao';

export const OURO = '#E0A800'; // borda dourada dos botões
const PRATA = { textShadowColor: '#C9CED4', textShadowOffset: { width: 1, height: 1 }, textShadowRadius: 2 };
const OURO_LETRA = '#7A5A00'; // dourado escuro: dá para ler sobre o branco

// Ler a tela em voz alta (para quem enxerga pouco ou tem dificuldade de leitura).
export function falarTela(texto) {
  stopSpeaking();
  speakSoft(texto).catch(() => {});
}

// Botões do hall.
export function BotaoHall({ onPress, children, icone, preto, disabled, label, style }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={label || (typeof children === 'string' ? children : undefined)}
      accessibilityState={{ disabled: !!disabled }}
      style={[s.botao, preto ? { borderColor: colors.text, borderWidth: 2 } : null, disabled && { opacity: 0.55 }, style]}
    >
      {icone}
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[s.botaoTexto, PRATA]}>
        {children}
      </Text>
    </TouchableOpacity>
  );
}

export function PilulaHall({ onPress, children, icone, label }) {
  return (
    <TouchableOpacity onPress={onPress} style={s.pilula} activeOpacity={0.85} accessibilityRole="button" accessibilityLabel={label}>
      {icone}
      <Text numberOfLines={1} style={[s.pilulaTexto, PRATA]}>
        {children}
      </Text>
    </TouchableOpacity>
  );
}

export const LetraG = () => (
  <View style={s.g} accessibilityElementsHidden importantForAccessibility="no">
    <Text style={s.gTexto}>G</Text>
  </View>
);

// ── 1 · Hall de entrada ──
export function HallInicio({ onGoogle, onEmail, onEntrar, onEmpresa, onTermos, onLetraMaior, letraMaior, busy, botaoGoogleWeb, semMarca }) {
  const fala =
    'Realyz. Pessoas reais. Negócios reais. Você no comando. Como você quer criar sua conta? Continuar com Google, ou criar conta com e-mail. Já tem conta? Toque em Entrar. Só para maiores de 18 anos.';
  return (
    <View>
      <View style={s.topo}>
        <PilulaHall onPress={onLetraMaior} label={letraMaior ? 'Voltar a letra normal' : 'Letra maior'} icone={<Text style={{ fontSize: 13, color: colors.text, fontWeight: '700' }}>A<Text style={{ fontSize: 18, fontWeight: '700' }}>A</Text></Text>}>
          {letraMaior ? 'Letra normal' : 'Letra maior'}
        </PilulaHall>
        <PilulaHall onPress={() => falarTela(fala)} label="Ouvir a tela" icone={<Ionicons name="volume-high-outline" size={19} color={colors.text} />}>
          Ouvir a tela
        </PilulaHall>
      </View>

      {/* No computador, a logo e o slogan ficam no painel da esquerda. */}
      {semMarca ? null : (
        <View style={s.marca}>
          <Image source={require('../../assets/logo-leao.png')} style={s.logo} resizeMode="contain" accessibilityLabel="Realyz" />
          <Text style={s.slogan}>Pessoas reais. Negócios reais.</Text>
          <Text style={[s.slogan, { color: OURO_LETRA, fontWeight: '800' }]}>Você no comando.</Text>
        </View>
      )}

      {semMarca ? (
        <>
          <Text style={[s.titulo, { marginTop: 32 }]} accessibilityRole="header">
            Crie sua conta
          </Text>
          <Text style={[s.sub, { marginBottom: 28 }]}>Escolha como quer entrar no Realyz.</Text>
        </>
      ) : (
        <Text style={s.pergunta} accessibilityRole="header">
          Como você quer criar sua conta?
        </Text>
      )}
      <View style={{ gap: 12 }}>
        {botaoGoogleWeb || (
          <BotaoHall preto onPress={onGoogle} disabled={busy} icone={<LetraG />} label="Continuar com Google">
            Continuar com Google
          </BotaoHall>
        )}
        <BotaoHall onPress={onEmail} disabled={busy} icone={<Ionicons name="mail-outline" size={22} color={colors.text} />} label="Criar conta com e-mail">
          Criar conta com e-mail
        </BotaoHall>
      </View>
      {busy ? <ActivityIndicator color={OURO} style={{ marginTop: 12 }} /> : null}

      <View style={s.linha} />
      <TouchableOpacity onPress={onEntrar} style={s.link} accessibilityRole="button" accessibilityLabel="Já tenho conta. Entrar">
        <Text style={s.linkTexto}>Já tenho conta · Entrar</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={onEmpresa} style={[s.link, { minHeight: 44 }]} accessibilityRole="button" accessibilityLabel="É empresa? Cadastre com CNPJ">
        <Text style={[s.linkTexto, { fontSize: 15 }]}>É empresa? Cadastre com CNPJ</Text>
      </TouchableOpacity>
      <Text style={s.termos}>
        Só para maiores de 18 anos. Ao continuar, você aceita os{' '}
        <Text style={s.termosLink} onPress={onTermos} accessibilityRole="link">
          Termos de adesão
        </Text>{' '}
        e a{' '}
        <Text style={s.termosLink} onPress={onTermos} accessibilityRole="link">
          Privacidade
        </Text>
        .
      </Text>
    </View>
  );
}

// Cabeçalho dos passos: Voltar, Ouvir a tela e "Passo X de 3".
function Cabeca({ passo, onVoltar, fala, voltarTexto = 'Voltar' }) {
  return (
    <View>
      <View style={s.cabeca}>
        <TouchableOpacity onPress={onVoltar} style={s.voltar} accessibilityRole="button" accessibilityLabel={voltarTexto}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
          <Text style={s.voltarTexto}>{voltarTexto}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => falarTela(fala)} style={s.ouvir} accessibilityRole="button" accessibilityLabel="Ouvir a tela">
          <Ionicons name="volume-high-outline" size={20} color={colors.text} />
        </TouchableOpacity>
      </View>
      {passo ? (
        <>
          <Text style={s.passo}>Passo {passo} de 3</Text>
          <View style={s.barras} accessibilityLabel={`Passo ${passo} de 3`}>
            {[1, 2, 3].map((n) => (
              <View key={n} style={[s.barra, n <= passo && { backgroundColor: '#F5B800' }]} />
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}

function Campo({ label, erro, children, dica }) {
  return (
    <View style={{ marginTop: 18 }}>
      <Text style={s.label}>{label}</Text>
      {children}
      {erro ? (
        <View style={s.erro} accessibilityLiveRegion="polite">
          <Ionicons name="alert-circle-outline" size={22} color="#A3171A" />
          <Text style={s.erroTexto}>{erro}</Text>
        </View>
      ) : dica ? (
        <Text style={s.dica}>{dica}</Text>
      ) : null}
    </View>
  );
}

function Regra({ ok, children }) {
  return (
    <View style={s.regra} accessibilityLabel={`${children}${ok ? ', feito' : ''}`}>
      <Ionicons name={ok ? 'checkmark-circle-outline' : 'ellipse-outline'} size={22} color={ok ? '#1B7A3A' : '#6B6B6B'} />
      <Text style={s.regraTexto}>
        {children}
        {ok ? <Text style={{ color: '#1B7A3A', fontWeight: '700' }}> (feito)</Text> : null}
      </Text>
    </View>
  );
}

// Explica em palavras o que está errado no e-mail.
function erroDoEmail(v) {
  const t = String(v || '').trim();
  if (!t) return 'Digite o seu e-mail.';
  if (/\s/.test(t)) return 'O e-mail não pode ter espaço. Confira se escreveu assim: nome@exemplo.com';
  if (!t.includes('@')) return 'Faltou o @. Confira se escreveu assim: nome@exemplo.com';
  if (!validEmail(t)) return 'Faltou o final do e-mail (por exemplo .com). Confira: nome@exemplo.com';
  return null;
}

// ── 2, 3 e 4 · Cadastro com e-mail ──
export function CadastroRapido({ onVoltarHall, onPronto, onEntrar }) {
  const [passo, setPasso] = useState(1);
  const [email, setEmail] = useState('');
  const [erroEmail, setErroEmail] = useState(null);
  const [nome, setNome] = useState('');
  const [senha, setSenha] = useState('');
  const [senha2, setSenha2] = useState('');
  const [mostrar, setMostrar] = useState(false);
  const [erro, setErro] = useState(null);
  const [codigo, setCodigo] = useState('');
  const [espera, setEspera] = useState(0);
  const [trocando, setTrocando] = useState(false);
  const [novoEmail, setNovoEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [conta, setConta] = useState(null);
  const senha2Ref = useRef(null);
  const senhaRef = useRef(null);

  useEffect(() => {
    if (espera <= 0) return undefined;
    const t = setTimeout(() => setEspera((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);
  useEffect(() => () => stopSpeaking(), []);

  const regras = {
    tamanho: senha.length >= 8,
    numero: /\d/.test(senha) && /[A-Za-z]/.test(senha),
    diferente: senha.length > 0 && !senha.toLowerCase().includes(String(email).split('@')[0].toLowerCase() || '§') && !(nome.trim() && senha.toLowerCase().includes(nome.trim().split(/\s+/)[0].toLowerCase())),
    iguais: senha.length > 0 && senha === senha2,
  };

  const passo1 = () => {
    const e = erroDoEmail(email);
    setErroEmail(e);
    if (!e) setPasso(2);
  };

  const passo2 = async () => {
    if (nome.trim().length < 2) return setErro('Digite o seu nome.');
    const p = passwordProblem(senha);
    if (p) return setErro(p);
    if (!regras.diferente) return setErro('A senha não pode ter o seu nome nem o seu e-mail.');
    if (senha !== senha2) return setErro('As duas senhas não são iguais. Digite a mesma senha nos dois campos.');
    setErro(null);
    setBusy(true);
    try {
      const u = await cadastroRapido({ name: nome.trim(), email: email.trim().toLowerCase(), password: senha, confirmacao: senha2, aceiteTermos: TERMO_ADESAO_VERSAO });
      setConta(u);
      setEspera(45);
      setPasso(3);
    } catch (e) {
      if (e.code === 'email_existe') {
        Alert.alert('Você já tem conta', e.message, [
          { text: 'Trocar e-mail', onPress: () => setPasso(1) },
          { text: 'Entrar', onPress: () => onEntrar && onEntrar(email.trim().toLowerCase()) },
        ]);
      } else setErro(e.status === 0 ? 'Sem ligação com o servidor. Confira a internet e tente de novo.' : e.message);
    } finally {
      setBusy(false);
    }
  };

  const confirmar = async () => {
    const c = codigo.replace(/\D/g, '');
    if (c.length !== 6) return setErro('O código tem 6 números. Confira no seu e-mail.');
    setErro(null);
    setBusy(true);
    try {
      await api('POST', '/me/email/confirmar', { codigo: c });
      onPronto(conta, email.trim().toLowerCase());
    } catch (e) {
      setErro(e.message);
    } finally {
      setBusy(false);
    }
  };

  const reenviar = async () => {
    setBusy(true);
    try {
      await api('POST', '/me/email/enviar', {});
      setEspera(45);
      Alert.alert('Código enviado', `Mandamos um código novo para ${email.trim().toLowerCase()}.`);
    } catch (e) {
      Alert.alert('Não deu para enviar', e.message);
    } finally {
      setBusy(false);
    }
  };

  const trocarEmail = async () => {
    const e = erroDoEmail(novoEmail);
    if (e) return setErro(e);
    setBusy(true);
    try {
      await api('POST', '/me/email/enviar', { email: novoEmail.trim().toLowerCase(), senha });
      setEmail(novoEmail.trim().toLowerCase());
      setTrocando(false);
      setNovoEmail('');
      setErro(null);
      setEspera(45);
    } catch (x) {
      setErro(x.message);
    } finally {
      setBusy(false);
    }
  };

  if (passo === 1) {
    return (
      <View>
        <Cabeca passo={1} onVoltar={onVoltarHall} fala="Passo 1 de 3. Qual é o seu e-mail? Vamos mandar um código para confirmar que o e-mail é seu." />
        <Text style={s.titulo} accessibilityRole="header">
          Qual é o seu e-mail?
        </Text>
        <Text style={s.sub}>Vamos mandar um código para confirmar que o e-mail é seu.</Text>
        <Campo label="E-mail" erro={erroEmail} dica="Use um e-mail que você abre sempre. Ele serve para recuperar a conta.">
          <TextInput
            style={[s.input, erroEmail && { borderColor: '#A3171A' }]}
            value={email}
            onChangeText={(v) => {
              setEmail(v.replace(/\s/g, ''));
              if (erroEmail) setErroEmail(null);
            }}
            placeholder="nome@exemplo.com"
            placeholderTextColor="#6B6B6B"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
            onSubmitEditing={passo1}
            accessibilityLabel="E-mail"
            autoFocus
          />
        </Campo>
        <BotaoHall onPress={passo1} style={{ marginTop: 28 }}>
          Continuar
        </BotaoHall>
      </View>
    );
  }

  if (passo === 2) {
    return (
      <View>
        <Cabeca passo={2} onVoltar={() => setPasso(1)} fala="Passo 2 de 3. Como podemos te chamar? Digite o seu nome, crie uma senha e repita a senha. A senha precisa ter pelo menos 8 letras ou números, com pelo menos 1 número." />
        <Text style={s.titulo} accessibilityRole="header">
          Como podemos te chamar?
        </Text>
        <Campo label="Seu nome">
          <TextInput style={s.input} value={nome} onChangeText={setNome} placeholder="Ex.: Maria Souza" placeholderTextColor="#6B6B6B" autoCapitalize="words" autoComplete="name" textContentType="name" returnKeyType="next" onSubmitEditing={() => senhaRef.current && senhaRef.current.focus()} accessibilityLabel="Seu nome" />
        </Campo>
        <Campo label="Crie uma senha">
          <View style={[s.input, s.inputLinha]}>
            <TextInput ref={senhaRef} style={s.inputDentro} value={senha} onChangeText={setSenha} secureTextEntry={!mostrar} autoCapitalize="none" autoComplete="password-new" textContentType="newPassword" returnKeyType="next" onSubmitEditing={() => senha2Ref.current && senha2Ref.current.focus()} accessibilityLabel="Crie uma senha" />
            <TouchableOpacity onPress={() => setMostrar(!mostrar)} style={s.mostrar} accessibilityRole="button" accessibilityLabel={mostrar ? 'Esconder as senhas' : 'Mostrar as senhas'}>
              <Ionicons name={mostrar ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.text} />
              <Text style={[s.mostrarTexto, PRATA]}>{mostrar ? 'Esconder' : 'Mostrar'}</Text>
            </TouchableOpacity>
          </View>
        </Campo>
        <Campo label="Repita a senha">
          <TextInput ref={senha2Ref} style={s.input} value={senha2} onChangeText={setSenha2} secureTextEntry={!mostrar} autoCapitalize="none" autoComplete="password-new" returnKeyType="done" onSubmitEditing={passo2} accessibilityLabel="Repita a senha" />
        </Campo>
        <View style={{ marginTop: 14, gap: 10 }}>
          <Regra ok={regras.tamanho}>Pelo menos 8 letras ou números</Regra>
          <Regra ok={regras.numero}>Tem letras e pelo menos 1 número</Regra>
          <Regra ok={regras.diferente}>Diferente do seu nome e do e-mail</Regra>
          <Regra ok={regras.iguais}>As duas senhas são iguais</Regra>
        </View>
        {erro ? (
          <View style={[s.erro, { marginTop: 16 }]} accessibilityLiveRegion="polite">
            <Ionicons name="alert-circle-outline" size={22} color="#A3171A" />
            <Text style={s.erroTexto}>{erro}</Text>
          </View>
        ) : null}
        <BotaoHall onPress={passo2} disabled={busy} style={{ marginTop: 24 }}>
          {busy ? 'Criando…' : 'Continuar'}
        </BotaoHall>
      </View>
    );
  }

  // Passo 3: código do e-mail.
  return (
    <View>
      <Cabeca passo={3} onVoltar={() => setPasso(2)} fala={`Passo 3 de 3. Digite o código. Mandamos 6 números para ${email}. O código não chegou? Olhe na caixa de spam ou lixo eletrônico.`} />
      <Text style={s.titulo} accessibilityRole="header">
        Digite o código
      </Text>
      <Text style={s.sub}>
        Mandamos 6 números para <Text style={{ fontWeight: '800', color: colors.text }}>{email}</Text>.
      </Text>
      <Campo label="Código de 6 números" erro={erro} dica="Na maioria dos celulares o código aparece sozinho em cima do teclado. É só tocar nele.">
        <TextInput
          style={[s.input, s.codigo]}
          value={codigo}
          onChangeText={(v) => setCodigo(v.replace(/\D/g, '').slice(0, 6))}
          keyboardType="number-pad"
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          maxLength={6}
          returnKeyType="done"
          onSubmitEditing={confirmar}
          accessibilityLabel="Código de 6 números"
          autoFocus
        />
      </Campo>
      <View style={s.caixa}>
        <Text style={s.caixaTitulo}>O código não chegou?</Text>
        <Text style={s.caixaTexto}>
          Olhe na caixa de spam ou lixo eletrônico. Ele vem de <Text style={{ fontWeight: '800', color: colors.text }}>nao-responda@realyz.com.br</Text>.
        </Text>
        {trocando ? (
          <View style={{ marginTop: 10 }}>
            <Text style={s.label}>E-mail certo</Text>
            <TextInput style={s.input} value={novoEmail} onChangeText={(v) => setNovoEmail(v.replace(/\s/g, ''))} placeholder="nome@exemplo.com" placeholderTextColor="#6B6B6B" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} accessibilityLabel="E-mail certo" />
            <BotaoHall onPress={trocarEmail} disabled={busy} style={{ marginTop: 10, minHeight: 50 }}>
              Mandar para este e-mail
            </BotaoHall>
          </View>
        ) : (
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
            <BotaoHall onPress={reenviar} disabled={busy || espera > 0} style={s.botaoMenor} label={espera > 0 ? `Reenviar em ${espera} segundos` : 'Reenviar o código'}>
              {espera > 0 ? `Reenviar em 0:${String(espera).padStart(2, '0')}` : 'Reenviar'}
            </BotaoHall>
            <BotaoHall onPress={() => setTrocando(true)} disabled={busy} style={s.botaoMenor}>
              Trocar e-mail
            </BotaoHall>
          </View>
        )}
      </View>
      <BotaoHall onPress={confirmar} disabled={busy} style={{ marginTop: 24 }}>
        {busy ? 'Confirmando…' : 'Confirmar e criar conta'}
      </BotaoHall>
    </View>
  );
}

// ── 5 · Conta criada (modo visitante) ──
export function ContaCriada({ nome, usuario, onComecar, onCompletar }) {
  const primeiro = String(nome || '').trim().split(/\s+/)[0] || '';
  const fala = `Conta criada${primeiro ? ', ' + primeiro : ''}! Seu usuário é ${usuario}. Modo visitante: complete seu cadastro e realize a Biometria. Conheça nosso sistema de compra segura.`;
  useEffect(() => () => stopSpeaking(), []);
  return (
    <View>
      <View style={[s.cabeca, { justifyContent: 'flex-end' }]}>
        <TouchableOpacity onPress={() => falarTela(fala)} style={s.ouvir} accessibilityRole="button" accessibilityLabel="Ouvir a tela">
          <Ionicons name="volume-high-outline" size={20} color={colors.text} />
        </TouchableOpacity>
      </View>
      <View style={{ alignItems: 'center', marginTop: 8 }}>
        <View style={s.okBola}>
          <Ionicons name="checkmark" size={52} color={colors.text} />
        </View>
        <Text style={[s.titulo, { textAlign: 'center', marginTop: 18 }]} accessibilityRole="header">
          Conta criada{primeiro ? `, ${primeiro}` : ''}!
        </Text>
        <Text style={[s.sub, { textAlign: 'center' }]}>
          Seu usuário é <Text style={{ fontWeight: '800', color: colors.text }}>*{usuario}</Text>. Você já pode usar o Realyz.
        </Text>
      </View>
      <Text style={[s.label, { marginTop: 24, fontSize: 18 }]}>O que você já pode fazer</Text>
      {['Ver o Início, Registros e Reels', 'Seguir pessoas e conversar', 'Olhar a Loja, Comida e Serviços'].map((t) => (
        <View key={t} style={s.regra}>
          <Ionicons name="checkmark" size={22} color="#1B7A3A" />
          <Text style={s.regraTexto}>{t}</Text>
        </View>
      ))}
      <View style={s.visitante}>
        <Ionicons name="scan-outline" size={26} color={colors.text} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={s.visitanteTitulo}>Modo visitante</Text>
          <Text style={s.visitanteTexto}>
            Complete seu cadastro e realize a <Text style={{ fontWeight: '800' }}>Biometria</Text>. Conheça nosso sistema de <Text style={{ fontWeight: '800' }}>compra segura</Text>.
          </Text>
        </View>
      </View>
      <BotaoHall onPress={onComecar} style={{ marginTop: 24 }}>
        Começar a usar
      </BotaoHall>
      <BotaoHall onPress={onCompletar} preto style={{ marginTop: 10, minHeight: 56 }}>
        Complete seu cadastro
      </BotaoHall>
    </View>
  );
}

// Computador (tela larga): painel claro com a logo à esquerda e o hall à direita.
export function useTelaLarga() {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= 900;
}
export function PainelMarca() {
  return (
    <View style={s.painel}>
      <Image source={require('../../assets/logo-leao.png')} style={{ width: 220, height: 220 }} resizeMode="contain" accessibilityLabel="Realyz" />
      <Text style={[s.slogan, { fontSize: 24, marginTop: 24 }]}>Pessoas reais. Negócios reais.</Text>
      <Text style={[s.slogan, { fontSize: 24, color: OURO_LETRA, fontWeight: '800' }]}>Você no comando.</Text>
    </View>
  );
}

const s = StyleSheet.create({
  topo: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' },
  pilula: { minHeight: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1.5, borderColor: '#8C8C8C', backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center', gap: 6 },
  pilulaTexto: { color: colors.text, fontWeight: '700', fontSize: 15 },
  marca: { alignItems: 'center', marginTop: 24, marginBottom: 28 },
  logo: { width: 150, height: 150, marginBottom: 14 },
  slogan: { color: colors.text, fontSize: 19, lineHeight: 27, textAlign: 'center' },
  pergunta: { color: colors.text, fontSize: 20, fontWeight: '700', textAlign: 'center', marginBottom: 14 },
  botao: { minHeight: 60, borderRadius: 14, borderWidth: 3, borderColor: OURO, backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 14 },
  botaoTexto: { color: colors.text, fontWeight: '800', fontSize: 18 },
  botaoMenor: { flex: 1, minHeight: 48, borderWidth: 2 },
  g: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#F1F1F1', alignItems: 'center', justifyContent: 'center' },
  gTexto: { color: colors.text, fontWeight: '800', fontSize: 17 },
  linha: { height: 1, backgroundColor: '#E2E2E2', marginVertical: 18 },
  link: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  linkTexto: { color: OURO_LETRA, fontWeight: '700', fontSize: 17 },
  termos: { color: '#5C5C5C', fontSize: 13, lineHeight: 20, textAlign: 'center', marginTop: 8 },
  termosLink: { color: OURO_LETRA, textDecorationLine: 'underline' },
  cabeca: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  voltar: { minHeight: 44, flexDirection: 'row', alignItems: 'center', paddingRight: 12 },
  voltarTexto: { color: colors.text, fontWeight: '700', fontSize: 17, marginLeft: 2 },
  ouvir: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: '#8C8C8C', backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  passo: { color: '#4A4A4A', fontWeight: '700', fontSize: 15, marginTop: 18, marginBottom: 8 },
  barras: { flexDirection: 'row', gap: 6 },
  barra: { flex: 1, height: 6, borderRadius: 3, backgroundColor: '#E2E2E2' },
  titulo: { color: colors.text, fontSize: 30, lineHeight: 36, fontWeight: '800', marginTop: 24 },
  sub: { color: '#4A4A4A', fontSize: 17, lineHeight: 25, marginTop: 8 },
  label: { color: colors.text, fontSize: 17, fontWeight: '700', marginBottom: 8 },
  input: { minHeight: 60, borderRadius: 12, borderWidth: 2, borderColor: '#8C8C8C', backgroundColor: '#FFFFFF', paddingHorizontal: 16, fontSize: 19, color: colors.text },
  inputLinha: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 0, overflow: 'hidden' },
  inputDentro: { flex: 1, minHeight: 56, paddingHorizontal: 16, fontSize: 19, color: colors.text },
  mostrar: { minWidth: 104, alignSelf: 'stretch', borderLeftWidth: 1.5, borderLeftColor: '#D0D0D0', backgroundColor: '#FAFAFA', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  mostrarTexto: { color: colors.text, fontWeight: '700', fontSize: 16 },
  codigo: { fontSize: 30, letterSpacing: 10, fontWeight: '800', minHeight: 68 },
  dica: { color: '#4A4A4A', fontSize: 15, lineHeight: 22, marginTop: 10 },
  erro: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, backgroundColor: '#FDECEC', borderRadius: 12, padding: 14, marginTop: 12 },
  erroTexto: { flex: 1, color: '#7D1215', fontSize: 15, lineHeight: 22 },
  regra: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  regraTexto: { flex: 1, color: colors.text, fontSize: 16, lineHeight: 22 },
  caixa: { marginTop: 22, borderRadius: 12, backgroundColor: '#FAFAFA', borderWidth: 1.5, borderColor: '#E2E2E2', padding: 16 },
  caixaTitulo: { color: colors.text, fontWeight: '700', fontSize: 16 },
  caixaTexto: { color: '#4A4A4A', fontSize: 15, lineHeight: 22, marginTop: 6 },
  okBola: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#FFF4CC', alignItems: 'center', justifyContent: 'center' },
  visitante: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 22, borderRadius: 14, backgroundColor: '#FFF8E1', borderWidth: 1.5, borderColor: '#E8C65A', padding: 16 },
  visitanteTitulo: { color: colors.text, fontWeight: '800', fontSize: 17, marginBottom: 4 },
  visitanteTexto: { color: '#3D3D3D', fontSize: 16, lineHeight: 24 },
  painel: { flex: 1, backgroundColor: '#FBF6E6', alignItems: 'center', justifyContent: 'center', padding: 40, minHeight: 560 },
});
