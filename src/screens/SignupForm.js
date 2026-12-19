import React, { useState, useRef } from 'react';
import { View, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { Text, TextInput } from '../responsive';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { authStyles } from './authStyles';
import {
  onlyDigits,
  formatCpf,
  formatCnpj,
  formatPhone,
  validCpf,
  validCnpj,
  validEmail,
  cleanUsername,
  usernameProblem,
  passwordProblem,
  createAccount,
  ageFromBirth,
  confirmBiometric,
} from '../accounts';
import { saveAccepted } from '../termsAccept';
import TermoAdesaoModal from '../components/TermoAdesaoModal';
import { ProfileQuiz, calcSocial } from '../components/SocialClass';
import { MeiGuia } from '../components/ProfissaoBusca';
import { classifyProfile } from '../socialClasses';

// Cadastro de clientes (CPF) e empresas (CNPJ). A biometria confirma que é uma pessoa real
// antes de criar a conta.
export default function SignupForm({ onDone, onGoLogin, kindInicial }) {
  // Link das empresas (?empresa=vagas): o cadastro já abre como empresa.
  const veio = (() => {
    try {
      return require('../pioneiro').parametrosDoSite();
    } catch (e) {
      return {};
    }
  })();
  const [kind, setKind] = useState(veio.empresa || kindInicial === 'empresa' ? 'empresa' : kindInicial === 'orgao' ? 'orgao' : 'pessoa'); // pessoa | empresa | orgao
  // Órgão público: cargo de quem cadastra e o tipo (órgão público ou entidade com verba pública).
  const [cargo, setCargo] = useState('');
  const [tipoOrgao, setTipoOrgao] = useState('publico');
  const [name, setName] = useState('');
  const [doc, setDoc] = useState('');
  // Empresa: quem abriu o CNPJ. É ele quem faz a biometria, com o documento dele.
  const [titularNome, setTitularNome] = useState('');
  const [titularCpf, setTitularCpf] = useState('');
  const [birth, setBirth] = useState(''); // DD/MM/AAAA: o Realyz é só para maiores de 18
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [terms, setTerms] = useState(false);
  const [termoOpen, setTermoOpen] = useState(false);
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [quiz, setQuiz] = useState({ about: '', work: '', hobbies: [] }); // questionário do perfil social
  const [meiOpen, setMeiOpen] = useState(false); // passo a passo para abrir o MEI
  const refs = { doc: useRef(), username: useRef(), email: useRef(), phone: useRef(), password: useRef(), confirm: useRef() };
  const next = (k) => () => refs[k].current && refs[k].current.focus();

  // Órgão público também é conta de CNPJ (como a empresa), com o responsável no lugar do titular.
  const orgao = kind === 'orgao';
  const empresa = kind === 'empresa' || orgao;
  const docDigits = onlyDigits(doc);
  const docFull = docDigits.length === (empresa ? 14 : 11);
  const docOk = empresa ? validCnpj(doc) : validCpf(doc);

  const switchKind = (k) => {
    setKind(k);
    setDoc('');
  };

  const problems = () => {
    if (name.trim().length < 3) return orgao ? 'Digite o nome do órgão (ex.: Escola Estadual ..., Prefeitura de ...).' : empresa ? 'Digite o nome da empresa.' : 'Digite seu nome completo.';
    if (!empresa && name.trim().split(/\s+/).length < 2) return 'Digite nome e sobrenome.';
    if (!docOk) return empresa ? 'CNPJ inválido. Confira os números.' : 'CPF inválido. Confira os números.';
    if (empresa && titularNome.trim().split(/\s+/).length < 2) return orgao ? 'Digite o nome completo do responsável pelo órgão.' : 'Digite o nome completo do titular do CNPJ.';
    if (orgao && cargo.trim().length < 3) return 'Digite o seu cargo no órgão (ex.: diretora, secretário de obras).';
    if (empresa && !validCpf(titularCpf)) return 'CPF do titular do CNPJ inválido. Confira os números.';
    if (!empresa) {
      const age = ageFromBirth(birth);
      if (age == null) return 'Digite sua data de nascimento (dia/mês/ano).';
      if (age < 18) return 'O Realyz é só para maiores de 18 anos.';
    }
    const u = usernameProblem(username);
    if (u) return u;
    if (!validEmail(email)) return 'Digite um e-mail válido.';
    if (onlyDigits(phone).length < 10) return 'Digite o celular com DDD.';
    const p = passwordProblem(password);
    if (p) return p;
    if (password !== confirm) return 'As senhas não são iguais.';
    if (!terms) return 'Para continuar, leia e aceite o Termo de Adesão.';
    return null;
  };

  // later = true: a pessoa escolheu deixar a biometria para depois (conta no modo social).
  const submit = async (later) => {
    const err = problems();
    if (err) return Alert.alert('Confira o cadastro', err);
    setBusy(true);
    try {
      const bio = later === true ? 'depois' : await confirmBiometric('Confirme sua biometria para criar a conta Realyz');
      if (bio === 'falhou') return Alert.alert('Biometria não confirmada', 'Não deu para confirmar que é você. Tente de novo ou crie a conta sem biometria por enquanto.');
      // Pessoa: o perfil social sai do questionário (Gamer, Artista, Estudante...).
      const social = empresa ? null : quiz.manual && quiz.social ? quiz.social : calcSocial(quiz);
      const { account, error } = await createAccount({ kind, name, doc, username, email, phone, password, birth: empresa ? null : birth, titularNome, titularCpf, cargo, tipoOrgao, social, about: empresa ? '' : quiz.about, work: empresa ? '' : quiz.work, bio: bio === 'ok' });
      if (error) return Alert.alert('Não foi possível cadastrar', error);
      await saveAccepted(account.id); // versão e data do aceite do termo
      Alert.alert(
        'Conta criada!',
        bio === 'ok'
          ? `Bem-vindo ao Realyz, ${account.name.split(' ')[0]}. Sua identidade foi confirmada pela biometria.`
          : bio === 'sem'
          ? `Bem-vindo ao Realyz, ${account.name.split(' ')[0]}. Este celular não tem digital nem rosto cadastrados, então sua conta começa no modo social: dá para interagir e navegar por tudo, mas não comprar nem contratar. Cadastre a biometria no aparelho e libere a conta pelo Perfil.`
          : `Bem-vindo ao Realyz, ${account.name.split(' ')[0]}. Sua conta começa no modo social: dá para interagir e navegar por tudo, mas não comprar nem contratar. Quando quiser liberar tudo, faça a biometria no Perfil.`,
        [{ text: 'Entrar', onPress: () => onDone(account, remember) }]
      );
    } finally {
      setBusy(false);
    }
  };

  const Field = ({ icon, label, children, help, ok }) => (
    <View style={{ marginTop: 14 }}>
      <Text style={authStyles.label}>{label}</Text>
      <View style={[authStyles.field, ok === false && { borderColor: colors.danger }, ok === true && { borderColor: colors.success }]}>
        <Ionicons name={icon} size={20} color={colors.muted} />
        {children}
        {ok === true ? <Ionicons name="checkmark-circle" size={20} color={colors.success} /> : null}
      </View>
      {help ? <Text style={[authStyles.hint, ok === false && { color: colors.danger }]}>{help}</Text> : null}
    </View>
  );

  const userProblem = username ? usernameProblem(username) : null;

  return (
    <View style={authStyles.panel}>
      {/* Veio pelo link de uma vaga ou pelo link das empresas: o que esse cadastro dá. */}
      {veio.vaga || veio.empresa ? (
        <View style={styles.vagaAviso}>
          <Text style={styles.vagaAvisoT}>{veio.empresa ? 'Cadastre a empresa e divulgue vagas grátis' : 'Falta pouco para se candidatar à vaga'}</Text>
          <Text style={styles.vagaAvisoS}>
            {veio.empresa
              ? 'Depois do cadastro você cai direto em Minhas vagas: cole o texto da vaga, publique e mande o link no grupo. Os candidatos chegam organizados, com currículo.'
              : 'Com este cadastro grátis você se candidata a esta e a todas as outras vagas do Realyz, e recebe aviso quando abrir uma que combina com você. O Realyz também é rede social, compras e serviços. Quer trabalhar por conta? A gente te ajuda a abrir o seu MEI e prestar serviço pela plataforma.'}
          </Text>
        </View>
      ) : null}
      <Text style={authStyles.label}>Tipo de conta</Text>
      <View style={styles.kinds}>
        {[
          ['pessoa', 'person-outline', 'Pessoa', 'CPF · cliente e prestador'],
          ['empresa', 'business-outline', 'Empresa', 'CNPJ · loja e fornecedor'],
          ['orgao', 'library-outline', 'Órgão público', 'Prefeitura, escola, secretaria'],
        ].map(([k, icon, title, sub]) => (
          <TouchableOpacity key={k} style={[styles.kind, kind === k && styles.kindOn]} onPress={() => switchKind(k)} activeOpacity={0.85}>
            <Ionicons name={icon} size={22} color={kind === k ? colors.primary : colors.muted} />
            <Text style={[styles.kindTitle, kind === k && { color: colors.primaryDark }]}>{title}</Text>
            <Text style={styles.kindSub}>{sub}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Os campos são chamados como função para o teclado não fechar a cada letra. */}
      {Field({
        icon: orgao ? 'library-outline' : empresa ? 'storefront-outline' : 'person-outline',
        label: orgao ? 'Nome do órgão' : empresa ? 'Nome da empresa' : 'Nome completo',
        children: (
          <TextInput
            style={authStyles.input}
            placeholder={orgao ? 'Ex.: Escola Estadual Joaquim Fagundes' : empresa ? 'Como a empresa aparece no Realyz' : 'Seu nome e sobrenome'}
            placeholderTextColor={colors.muted}
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            returnKeyType="next"
            onSubmitEditing={next('doc')}
          />
        ),
      })}

      {Field({
        icon: 'card-outline',
        label: empresa ? 'CNPJ' : 'CPF',
        ok: docFull ? docOk : undefined,
        help: docFull && !docOk ? `${empresa ? 'CNPJ' : 'CPF'} inválido. Confira os números.` : 'Usado só para confirmar que a conta é real.',
        children: (
          <TextInput
            ref={refs.doc}
            style={authStyles.input}
            placeholder={empresa ? '00.000.000/0000-00' : '000.000.000-00'}
            placeholderTextColor={colors.muted}
            value={doc}
            onChangeText={(v) => setDoc(empresa ? formatCnpj(onlyDigits(v)) : formatCpf(onlyDigits(v)))}
            keyboardType="number-pad"
            returnKeyType="next"
            onSubmitEditing={next('username')}
          />
        ),
      })}
      {/* Ainda não tem CNPJ? O caminho para abrir o MEI (grátis, no gov.br), com a ocupação certa. */}
      {empresa && !orgao ? (
        <TouchableOpacity onPress={() => setMeiOpen(true)} style={{ flexDirection: 'row', alignItems: 'center', marginTop: -4, marginBottom: 10 }} accessibilityLabel="Ainda não tenho CNPJ: como abrir o MEI">
          <Ionicons name="school-outline" size={16} color={colors.primary} />
          <Text style={{ color: colors.primaryDark, fontWeight: '800', marginLeft: 6 }}>Ainda não tem CNPJ? Veja como abrir seu MEI (grátis)</Text>
        </TouchableOpacity>
      ) : null}
      <MeiGuia visible={meiOpen} onClose={() => setMeiOpen(false)} profKey={quiz.prof || null} />

      {empresa
        ? Field({
            icon: 'person-outline',
            label: orgao ? 'Responsável pelo órgão' : 'Titular do CNPJ',
            help: orgao ? 'Quem responde pelo órgão no Realyz (diretor, secretário, tesoureiro). Faz a biometria com o documento dele.' : 'Quem abriu a empresa. É essa pessoa que faz a biometria, com o documento dela.',
            children: (
              <TextInput style={authStyles.input} placeholder="Nome completo do titular" placeholderTextColor={colors.muted} value={titularNome} onChangeText={setTitularNome} autoCapitalize="words" />
            ),
          })
        : null}
      {empresa
        ? Field({
            icon: 'card-outline',
            label: orgao ? 'CPF do responsável' : 'CPF do titular',
            ok: onlyDigits(titularCpf).length === 11 ? validCpf(titularCpf) : undefined,
            help: onlyDigits(titularCpf).length === 11 && !validCpf(titularCpf) ? 'CPF inválido. Confira os números.' : 'O documento da biometria tem que ser desse CPF.',
            children: (
              <TextInput style={authStyles.input} placeholder="000.000.000-00" placeholderTextColor={colors.muted} value={titularCpf} onChangeText={(v) => setTitularCpf(formatCpf(onlyDigits(v)))} keyboardType="number-pad" />
            ),
          })
        : null}

      {orgao
        ? Field({
            icon: 'ribbon-outline',
            label: 'Seu cargo',
            help: 'O Realyz confere o órgão antes de liberar o selo Gov e as solicitações.',
            children: <TextInput style={authStyles.input} placeholder="Ex.: Diretora, Secretário de Obras" placeholderTextColor={colors.muted} value={cargo} onChangeText={setCargo} autoCapitalize="words" />,
          })
        : null}
      {orgao ? (
        <View style={[styles.kinds, { marginTop: 10 }]}>
          {[
            ['publico', 'Órgão público', 'Prefeitura, escola pública, secretaria, posto'],
            ['verba_publica', 'Verba pública', 'Caixa escolar, CPM, APM, associação'],
          ].map(([k, title, sub]) => (
            <TouchableOpacity key={k} style={[styles.kind, tipoOrgao === k && styles.kindOn]} onPress={() => setTipoOrgao(k)} activeOpacity={0.85}>
              <Text style={[styles.kindTitle, tipoOrgao === k && { color: colors.primaryDark }]}>{title}</Text>
              <Text style={styles.kindSub}>{sub}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}

      {empresa
        ? null
        : Field({
            icon: 'calendar-outline',
            label: 'Data de nascimento',
            ok: birth.length === 10 ? ageFromBirth(birth) >= 18 : undefined,
            help:
              birth.length === 10 && ageFromBirth(birth) == null
                ? 'Data inválida.'
                : birth.length === 10 && ageFromBirth(birth) < 18
                ? 'O Realyz é só para maiores de 18 anos.'
                : 'O Realyz é só para maiores de 18 anos.',
            children: (
              <TextInput
                style={authStyles.input}
                placeholder="DD/MM/AAAA"
                placeholderTextColor={colors.muted}
                value={birth}
                onChangeText={(v) => {
                  const d = v.replace(/\D/g, '').slice(0, 8);
                  setBirth([d.slice(0, 2), d.slice(2, 4), d.slice(4, 8)].filter(Boolean).join('/'));
                }}
                keyboardType="number-pad"
                maxLength={10}
                returnKeyType="next"
              />
            ),
          })}

      {Field({
        icon: 'at-outline',
        label: 'Usuário',
        ok: username ? !userProblem : undefined,
        help: userProblem || (username ? `Você também pode entrar com @${cleanUsername(username)}` : 'Seu nome na rede, ex.: maria.silva'),
        children: (
          <TextInput
            ref={refs.username}
            style={authStyles.input}
            placeholder="maria.silva"
            placeholderTextColor={colors.muted}
            value={username}
            onChangeText={(v) => setUsername(v.replace(/\s/g, '').toLowerCase())}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="next"
            onSubmitEditing={next('email')}
          />
        ),
      })}

      {Field({
        icon: 'mail-outline',
        label: 'E-mail',
        children: (
          <TextInput
            ref={refs.email}
            style={authStyles.input}
            placeholder="voce@email.com"
            placeholderTextColor={colors.muted}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            returnKeyType="next"
            onSubmitEditing={next('phone')}
          />
        ),
      })}

      {Field({
        icon: 'call-outline',
        label: 'Celular',
        children: (
          <TextInput
            ref={refs.phone}
            style={authStyles.input}
            placeholder="(11) 98765-4321"
            placeholderTextColor={colors.muted}
            value={phone}
            onChangeText={(v) => setPhone(formatPhone(v))}
            keyboardType="phone-pad"
            returnKeyType="next"
            onSubmitEditing={next('password')}
          />
        ),
      })}

      {Field({
        icon: 'lock-closed-outline',
        label: 'Senha',
        help: 'Mínimo de 8 caracteres, com letras e números.',
        ok: password ? !passwordProblem(password) : undefined,
        children: (
          <>
            <TextInput
              ref={refs.password}
              style={authStyles.input}
              placeholder="Crie uma senha"
              placeholderTextColor={colors.muted}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPass}
              autoCapitalize="none"
              autoComplete="password-new"
              returnKeyType="next"
              onSubmitEditing={next('confirm')}
            />
            <TouchableOpacity onPress={() => setShowPass(!showPass)} hitSlop={8} style={{ marginRight: 6 }}>
              <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.muted} />
            </TouchableOpacity>
          </>
        ),
      })}

      {Field({
        icon: 'lock-closed-outline',
        label: 'Confirmar senha',
        ok: confirm ? confirm === password : undefined,
        help: confirm && confirm !== password ? 'As senhas não são iguais.' : null,
        children: (
          <TextInput
            ref={refs.confirm}
            style={authStyles.input}
            placeholder="Repita a senha"
            placeholderTextColor={colors.muted}
            value={confirm}
            onChangeText={setConfirm}
            secureTextEntry={!showPass}
            autoCapitalize="none"
            returnKeyType="done"
          />
        ),
      })}

      {/* Questionário do perfil social (só para pessoas; empresas têm perfil empresarial). */}
      {empresa ? null : <ProfileQuiz value={quiz} onChange={setQuiz} />}

      <TouchableOpacity style={authStyles.check} onPress={() => setTerms(!terms)} activeOpacity={0.8}>
        <Ionicons name={terms ? 'checkbox' : 'square-outline'} size={22} color={terms ? colors.primary : colors.muted} />
        <View style={{ flex: 1, marginLeft: 8 }}>
          <Text style={authStyles.checkText}>Li e aceito o Termo de Adesão ao Realyz</Text>
          <Text style={authStyles.checkSub}>Uma pessoa, uma conta. Inclui as regras de reconhecimento facial e de documentos.</Text>
          <TouchableOpacity onPress={() => setTermoOpen(true)} hitSlop={8} accessibilityLabel="Ler o termo de adesão">
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: colors.primaryDark, fontWeight: '700', fontSize: 12, marginTop: 4 }}>Ler o termo completo ›</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
      <TermoAdesaoModal visible={termoOpen} onClose={() => setTermoOpen(false)} />

      <TouchableOpacity style={authStyles.check} onPress={() => setRemember(!remember)} activeOpacity={0.8}>
        <Ionicons name={remember ? 'checkbox' : 'square-outline'} size={22} color={remember ? colors.primary : colors.muted} />
        <View style={{ flex: 1, marginLeft: 8 }}>
          <Text style={authStyles.checkText}>Salvar usuário neste aparelho</Text>
          <Text style={authStyles.checkSub}>Desmarque se o celular é compartilhado e você não quer ficar salvo nele.</Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity style={[authStyles.btn, busy && { opacity: 0.6 }]} onPress={() => submit(false)} disabled={busy} activeOpacity={0.85}>
        <Ionicons name="finger-print" size={20} color={colors.onPrimary} />
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={authStyles.btnText}>{busy ? 'Criando conta…' : 'Criar conta com biometria'}</Text>
      </TouchableOpacity>
      {/* Sem biometria agora: a conta nasce no modo social (não compra nem usa serviços). */}
      <TouchableOpacity style={{ paddingVertical: 14, alignItems: 'center' }} onPress={() => submit(true)} disabled={busy} activeOpacity={0.7} accessibilityLabel="Criar a conta sem biometria por enquanto">
        <Text style={{ color: colors.text, fontWeight: '700' }}>Fazer a biometria depois</Text>
        <Text style={{ color: colors.muted, fontSize: 12, marginTop: 3, textAlign: 'center' }}>Você entra, interage e navega por tudo, mas só compra ou contrata depois de fazer a biometria.</Text>
      </TouchableOpacity>

      <TouchableOpacity style={authStyles.link} onPress={onGoLogin}>
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={authStyles.linkText}>Já tem conta? Entrar</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  vagaAviso: { backgroundColor: '#14120E', borderRadius: 16, padding: 14, marginBottom: 14 },
  vagaAvisoT: { color: '#F5C331', fontWeight: '900', fontSize: 15 },
  vagaAvisoS: { color: 'rgba(255,255,255,0.85)', fontSize: 13, marginTop: 4, lineHeight: 18 },
  kinds: { flexDirection: 'row', marginHorizontal: -4 },
  kind: {
    flex: 1,
    marginHorizontal: 4,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
  },
  kindOn: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  kindTitle: { color: colors.text, fontWeight: '700', fontSize: 15, marginTop: 6 },
  kindSub: { color: colors.muted, fontSize: 11, marginTop: 2 },
});
