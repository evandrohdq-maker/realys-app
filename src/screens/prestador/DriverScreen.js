import React, { useState } from 'react';
import { Linking, TextInput as RNTextInput } from 'react-native';
import { NOTA_BONUS, EMISSOR_NACIONAL_URL, validarNota } from '../../notaServico';
import { UnmetServices, OpenRequests } from '../../components/Engage';
import { View, Switch, ScrollView, Alert, TouchableOpacity } from 'react-native';
import { Text } from '../../responsive';
import { Ionicons } from '@expo/vector-icons';
import { useStore, priceText, serviceType } from '../../store';
import { includedPage } from '../../userPages';
import { serviceTypes } from '../../data';
import { colors, brl } from '../../theme';
import { Screen, Title, Card, Row, Button, Stat, Section, Empty, Badge, Input, Chip, PainelHeader } from '../../components/ui';
import ServerProviderPanel from '../../components/ServerProviderPanel';
import { VeiculoCard } from '../../components/MeuVeiculo';
import { conectado } from '../../serverShop';
import AtendenteIA from '../../components/AtendenteIA';
import { PlanosIA, PainelInteligencia } from '../../components/NativoIA';
import HorarioTrabalho from '../../components/HorarioTrabalho';
import { EntregasEntregador } from '../../components/Logistica';
import {
  isVisitService,
  visitFee,
  splitFee,
  providerStats,
  rankPosition,
  REALYS_FEE_PCT,
  HIGHLIGHT_PLAN,
  NEW_BOOST_DAYS,
  RANK_DAYS,
  VISIT_STATUS,
} from '../../serviceVisits';

import ProfissaoBusca, { FuncoesTags, ProfissaoInfo, MeiGuia } from '../../components/ProfissaoBusca';
import { profConfig, buscarProfissoes, profissaoPorKey, infoProfissao } from '../../providerSegments';
import PrestacaoScreen from './PrestacaoScreen';
import { BoostButton } from '../../components/Boost';
import { CAR_FEATURES, featuresOf, featureIcon, featureLabel } from '../../vehicleInfo';
import { buildAgenda, nextJob, agendaStats, dayLabel, hhmm, untilText } from '../../agenda';
import { panicConfig, savePanic, onPanicChange, phraseOk, PANIC_EXAMPLES } from '../../panic';
import { askCallPermission } from '../../phone';
import { isTransport, isWaiting, WaitCountdown, NO_SHOW_MIN } from '../../rideRules';
import { checkFair, priceRef, refText, fareQuote, driverEarnings, TARIFFS, RIDE_FEE_PCT, SURGE_MAX } from '../../pricing';
import { ofertasDeRota, TAXA_ROTA_PCT } from '../../rotaInteligente';
import { BotaoLicitacoes } from '../../components/Licitacoes';

// Tarifa do Realyz para motorista e motoboy: quanto o cliente paga e quanto fica com o prestador.
function RideEarnings({ service }) {
  const t = TARIFFS[service];
  if (!t) return null;
  const now = fareQuote(service, 5);
  const peak = fareQuote(service, 5, { at: (() => { const d = new Date(); d.setHours(18, 0, 0, 0); if (d.getDay() === 0) d.setDate(d.getDate() + 1); if (d.getDay() === 6) d.setDate(d.getDate() + 2); return d; })() });
  const e1 = driverEarnings(now, service === 'motoboy' ? { kmPerLiter: 35 } : {});
  const e2 = driverEarnings(peak, service === 'motoboy' ? { kmPerLiter: 35 } : {});
  const line = (label, q, e) => (
    <Row style={{ justifyContent: 'space-between', marginTop: 6 }}>
      <Text style={{ color: colors.text, fontSize: 13, flex: 1 }}>{label}</Text>
      <Text style={{ color: colors.text, fontSize: 13, fontWeight: '700' }}>{brl(q.total)} → você {brl(q.driverGets)}</Text>
    </Row>
  );
  return (
    <Card>
      <Text style={{ color: colors.text, fontWeight: '800', fontSize: 15 }}>Tarifa Realyz ({t.label})</Text>
      <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>
        Igual para todos: {brl(t.base)} de saída{t.kmFree ? ` (até ${t.kmFree} km)` : ''} + {brl(t.km)} por km + {brl(t.min)} por minuto, mínimo {brl(t.minimo)}. O Realyz fica com {RIDE_FEE_PCT}%.
      </Text>
      {line(`Corrida de 5 km agora (${now.minutes} min)`, now, e1)}
      {line(`No pico (18h, ${peak.minutes} min)`, peak, e2)}
      <Text style={{ color: colors.muted, fontSize: 11, marginTop: 6 }}>
        No pico e com muita procura o valor sobe (no máximo {String(SURGE_MAX).replace('.', ',')}x), porque o trânsito parado gasta mais combustível e tempo. Combustível estimado: {brl(e1.fuel)} agora, {brl(e2.fuel)} no pico. Ganho líquido estimado: {brl(e1.net)} ({brl(e1.perHour)}/h) agora e {brl(e2.net)} ({brl(e2.perHour)}/h) no pico.
      </Text>
    </Card>
  );
}

// Chave de segurança: "Lotus" + frase secreta = alerta silencioso com GPS e ligação para a polícia.
function SafetyKey() {
  const [cfg, setCfg] = useState(panicConfig());
  const [editing, setEditing] = useState(false);
  const [phrase, setPhrase] = useState('');
  const [call190, setCall190] = useState(true);
  React.useEffect(() => onPanicChange(setCfg), []);
  const start = () => {
    setPhrase(cfg ? cfg.phrase : '');
    setCall190(cfg ? cfg.call190 !== false : true);
    setEditing(true);
  };
  const save = async () => {
    const p = phrase.trim().replace(/^l[oó]tus[,\s]*/i, '');
    if (!phraseOk(p)) return Alert.alert('Frase curta demais', 'Use pelo menos 3 palavras, de um pedido comum (ex.: "toca a playlist da viagem"). Nunca use "socorro".');
    if (call190) await askCallPermission();
    await savePanic({ phrase: p, call190, on: true, decoy: 'Certo.' });
    setEditing(false);
    Alert.alert('Chave de segurança ativada', `Em perigo, com o Realyz aberto, diga: "Lotus, ${p}". A Lotus só responde "Certo." e, em silêncio, envia o alerta com sua localização${call190 ? ' e liga para o 190' : ''}.`);
  };
  return (
    <Card style={{ borderColor: '#C0392B', borderWidth: 1 }}>
      <Row>
        <Ionicons name="shield-half-outline" size={22} color="#C0392B" style={{ marginRight: 8 }} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.text, fontWeight: '800', fontSize: 15 }}>Chave de segurança</Text>
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>
            {cfg && cfg.on !== false
              ? `Ativa. Diga "Lotus, ${cfg.phrase}" em caso de perigo${cfg.call190 !== false ? ' (liga para o 190)' : ''}.`
              : 'Em perigo (assalto, ameaça), diga "Lotus" + uma frase secreta: a Lotus avisa a polícia em silêncio, sem aparecer nada na tela.'}
          </Text>
        </View>
      </Row>
      {editing ? (
        <View style={{ marginTop: 10 }}>
          <Text style={{ color: colors.text, fontSize: 13, marginBottom: 6 }}>Sua frase secreta (parece um pedido comum):</Text>
          <Row>
            <Text style={{ color: colors.text, fontWeight: '700', marginRight: 6 }}>Lotus,</Text>
            <View style={{ flex: 1 }}>
              <Input value={phrase} onChangeText={setPhrase} placeholder={PANIC_EXAMPLES[0]} autoCapitalize="none" />
            </View>
          </Row>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
            {PANIC_EXAMPLES.map((x) => (
              <Chip key={x} label={x} active={phrase === x} onPress={() => setPhrase(x)} />
            ))}
          </View>
          <Row style={{ justifyContent: 'space-between', marginTop: 10 }}>
            <Text style={{ color: colors.text, fontSize: 13, flex: 1 }}>Ligar para o 190 (Polícia Militar / Brigada Militar)</Text>
            <Switch value={call190} onValueChange={setCall190} trackColor={{ true: colors.primary }} />
          </Row>
          <Text style={{ color: colors.muted, fontSize: 11, marginTop: 6 }}>
            Use só em perigo real: acionar a polícia sem motivo é crime (trote). A frase fica só neste celular.
          </Text>
          <Row style={{ marginTop: 10 }}>
            <Button small title="Salvar chave" onPress={save} style={{ flex: 1, marginRight: 8 }} />
            <Button small variant="outline" title="Cancelar" onPress={() => setEditing(false)} style={{ flex: 1 }} />
          </Row>
        </View>
      ) : (
        <Row style={{ marginTop: 10 }}>
          <Button small title={cfg ? 'Trocar frase' : 'Criar minha chave'} onPress={start} style={{ flex: 1, marginRight: cfg ? 8 : 0 }} />
          {cfg ? <Button small variant="outline" title="Desativar" onPress={() => savePanic(null)} style={{ flex: 1 }} /> : null}
        </Row>
      )}
    </Card>
  );
}

// Só as cobranças da profissão (eletricista não vê "por corrida"; motorista não vê "por m²").
// Os nomes daqui são os da faixa justa (src/pricing.js).
const UNIT_LOCAL = { 'diária': 'diária (8h)', corrida: 'corrida + R$ 2,50/km', 'm²': 'm²' };
const unitsFor = (service) => profConfig(service).units.filter((u) => u !== 'km').map((u) => UNIT_LOCAL[u] || u);

// secao: qual botão do rodapé está aberto — trabalhar (chamados, GPS, pedidos), ganhos (quanto ganhou,
// tarifas, boost) ou negocio (cadastro profissional, serviços, contratos, atendente e demanda).
function DriverMain({ goTo, navigate, onCadastro, secao = 'trabalhar' }) {
  const T = secao === 'trabalhar';
  const G = secao === 'ganhos';
  const N = secao === 'negocio';
  const { state, dispatch } = useStore();
  const me = state.myProvider;
  const [editing, setEditing] = useState(!me);
  // A profissão vem do perfil (escolhida no cadastro); as outras só pelo botão "Adicionar outra profissão".
  const doPerfil = () => {
    const soc = state.myProfile && state.myProfile.social;
    if (soc && soc.prof) return soc.prof;
    const m = buscarProfissoes((state.myProfile && state.myProfile.profession) || '', 1)[0];
    return m ? m.key : null; // sem profissão no perfil: começa vazio (a pessoa digita)
  };
  const [service, setService0] = useState(me ? me.service : doPerfil);
  const [outros, setOutros] = useState(me && me.outros ? me.outros : []);
  const [trocando, setTrocando] = useState(false);
  const [addOutra, setAddOutra] = useState(false);
  const [mei, setMei] = useState(false);
  const [functions, setFunctions] = useState(me ? me.functions : []);
  const [price, setPrice] = useState(me ? String(me.price) : '');
  const [unit, setUnit] = useState(me ? me.priceUnit : unitsFor(me ? me.service : doPerfil())[0]);
  const setService = (k) => {
    setService0(k);
    setOutros((o) => o.filter((x) => x !== k));
    const us = unitsFor(k);
    if (!us.includes(unit)) setUnit(us[0]);
  };
  const [fee, setFee] = useState(me && me.visitFee != null ? String(me.visitFee) : '');
  const [discount, setDiscount] = useState(me ? !!me.visitDiscount : true);
  const byVisit = isVisitService(service);
  // Veículo (motorista, motoboy, frete…): modelo, placa, ano, lugares e recursos (cadeirinha, pet…).
  const moves = (serviceType(service) || {}).group === 'Transporte';
  const [vehicle, setVehicle] = useState(me && me.vehicle ? me.vehicle : '');
  const [plate, setPlate] = useState(me && me.plate ? me.plate : '');
  const [year, setYear] = useState(me && me.car && me.car.year ? String(me.car.year) : '');
  const [seats, setSeats] = useState(me && me.car && me.car.seats ? String(me.car.seats) : '');
  const [feats, setFeats] = useState(me ? featuresOf(me) : []);
  const toggleFeat = (k) => setFeats((f) => (f.includes(k) ? f.filter((x) => x !== k) : [...f, k]));

  const accepted = state.rides.filter((r) => !r.provider);
  const earnings = accepted.reduce((s, r) => s + r.price, 0);

  const save = () => {
    // Preço que só sai depois de ver o serviço (sob medida, funilaria, reforma, conserto...): em branco = "a combinar" (0).
    // Só motorista e motoboy (tarifa Realyz) precisam de valor.
    const v = price.trim() ? parseFloat(price.replace(',', '.')) : TARIFFS[service] ? NaN : 0;
    if (!service) return Alert.alert('Sua profissão', 'Digite e escolha a sua profissão.');
    const list = functions.filter(Boolean);
    if (!list.length) return Alert.alert('Falta pouco', 'Marque o que você faz: digite e toque no ➕, ou toque numa das sugestões.');
    if (isNaN(v)) return Alert.alert('Falta pouco', 'Informe quanto você cobra.');
    const f = parseFloat(fee.replace(',', '.'));
    if (byVisit && (isNaN(f) || f <= 0)) return Alert.alert('Informe a taxa de visita', 'É o valor que o cliente paga para você ir até ele avaliar o serviço.');
    // Faixa justa: ninguém cobra acima do teto (justo para o cliente e equilibrado entre prestadores).
    const online = (serviceType(service) || {}).mode === 'online';
    const fv = byVisit ? checkFair(service, 'visita', f) : { ok: true };
    const fp = v > 0 ? checkFair(service, unit, v, { online }) : { ok: true };
    if (!fv.ok) return Alert.alert('Taxa de visita acima da faixa justa', `Para ${(serviceType(service) || {}).label || 'este serviço'}, a visita no Realyz vai de ${refText(fv.ref)}. Ajuste para no máximo R$ ${fv.ref.max}.`);
    if (!fp.ok) return Alert.alert('Valor acima da faixa justa', `A faixa justa é de ${refText(fp.ref)}. Ajuste para no máximo R$ ${fp.ref.max}.`);
    if (fv.level === 'baixo' || fp.level === 'baixo') Alert.alert('Valor abaixo do comum', 'Seu valor está abaixo da faixa de referência. Pode não cobrir seus custos (deslocamento, ferramentas, impostos). Você pode manter assim se quiser.');
    if (moves && (!vehicle.trim() || !plate.trim())) return Alert.alert('Dados do veículo', 'Informe o modelo e a placa. O cliente vê esses dados antes de embarcar.');
    const car = {};
    feats.forEach((k) => (car[k] = true));
    if (parseInt(year, 10)) car.year = parseInt(year, 10);
    if (parseInt(seats, 10)) car.seats = parseInt(seats, 10);
    dispatch({
      type: 'SAVE_MY_PROVIDER',
      profile: {
        service,
        outros,
        functions: list,
        price: v,
        priceUnit: unit,
        ...(byVisit ? { visitFee: f, visitDiscount: discount } : {}),
        ...(moves ? { vehicle: vehicle.trim(), plate: plate.trim().toUpperCase(), car } : {}),
      },
    });
    setEditing(false);
    Alert.alert(
      'Cadastro salvo ✅',
      state.available
        ? 'Você já aparece para os clientes e para a pesquisa por voz da Lotus.'
        : 'Fique disponível (GPS ligado) para aparecer para os clientes e na pesquisa por voz da Lotus.'
    );
  };

  return (
    <Screen>
      <PainelHeader title={G ? 'Meus ganhos' : N ? 'Meu negócio' : 'Painel do prestador'} sub={G ? 'Quanto entrou, tarifas e destaque' : N ? 'Cadastro profissional, serviços, contratos e atendimento' : 'Chamados, GPS e pedidos perto de você'} />
      {/* Chamados de clientes de verdade, pelo servidor do Realyz (só com a conta ligada ao servidor). */}
      {T ? (<>
      {/* Licitações do governo e pedidos de orçamento dos órgãos públicos da cidade. */}
      <BotaoLicitacoes />
      {/* Motorista e motoboy: documento e fotos do veículo; aprovado, libera ficar disponível. */}
      {conectado(state) ? <VeiculoCard /> : null}
      <ServerProviderPanel />
      </>) : null}
      {N ? (<>
      <PlanosIA />
      <AtendenteIA />
      <PainelInteligencia />
      </>) : null}
      {G ? (<>
      {/* Carteira: saldo, saques e extrato (abre a carteira do Perfil). */}
      <Card onPress={() => (navigate ? navigate({ tab: 'perfil', wallet: true }) : goTo && goTo('perfil'))}>
        <Row>
          <Ionicons name="wallet-outline" size={20} color={colors.text} style={{ marginRight: 10 }} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>Carteira e saques</Text>
            <Text numberOfLines={1} style={{ color: colors.muted, fontSize: 12, marginTop: 1 }}>Saldo, extrato e sacar o que recebeu</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </Row>
      </Card>
      <BoostButton target="prestador" label="Boost: trabalho mais rápido" hint="Fique no topo das indicações da sua região por algumas horas" />
      </>) : null}
      {/* Tela de cadastro/mandados de exemplo: só na demonstração. Conta real usa o painel acima (servidor). */}
      {N ? (<>
      {conectado(state) ? null : <Button title="Cadastro, empresa e mandados de serviço" variant="light" onPress={onCadastro} style={{ marginBottom: 12 }} />}
      <UnmetServices />
      </>) : null}
      {T ? (<>
      <OpenRequests kind="servico" service={state.myProvider && state.myProvider.service} />
      </>) : null}

      {T ? (<>
      <Card style={{ backgroundColor: state.available ? colors.primaryLight : colors.card }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>
              {state.available ? '🟢 Disponível (GPS ligado)' : '⚪ Indisponível'}
            </Text>
            <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>
              Ligue para aparecer para quem está perto
            </Text>
          </View>
          <Switch value={state.available} onValueChange={() => dispatch({ type: 'TOGGLE_AVAILABLE' })} trackColor={{ true: colors.primary }} />
        </Row>
      </Card>
      <HorarioTrabalho />
      <SafetyKey />
      </>) : null}
      {G ? (<>
      {me && TARIFFS[me.service] ? <RideEarnings service={me.service} /> : null}
      </>) : null}
      {N ? (<>
      <Card onPress={() => dispatch({ type: 'OPEN_DOCS', mode: 'lista' })}>
        <Row>
          <Ionicons name="document-text-outline" size={20} color={colors.text} style={{ marginRight: 10 }} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>Contratos e receitas</Text>
            <Text numberOfLines={1} style={{ color: colors.muted, fontSize: 12, marginTop: 1 }}>Contrato com o cliente e receitas no atendimento</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </Row>
      </Card>
      </>) : null}

      {N ? (<>
      <Section
        title="Meu cadastro profissional"
        right={me && !editing ? <Button small variant="light" title="Editar" onPress={() => setEditing(true)} /> : null}
      >
        {editing ? (
          <Card>
            <Text style={{ color: colors.muted, fontSize: 13, marginBottom: 10 }}>
              Essas informações são o que a Lotus responde quando um cliente pergunta por voz: "tem eletricista perto
              de mim?".
            </Text>
            <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 6 }}>Sua profissão</Text>
            {service && infoProfissao(service) && !trocando ? (
              <View style={dz.prof}>
                <Text style={{ fontSize: 26 }}>{infoProfissao(service).icon || '🧰'}</Text>
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={dz.profNome} numberOfLines={1}>{infoProfissao(service).label}</Text>
                  <Text style={{ color: colors.muted, fontSize: 12.5 }} numberOfLines={1}>{me ? infoProfissao(service).group : `Do seu perfil · ${infoProfissao(service).group}`}</Text>
                </View>
                <TouchableOpacity onPress={() => setTrocando(true)} style={{ padding: 6 }} accessibilityLabel="Trocar profissão">
                  <Text style={dz.link}>Trocar</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <ProfissaoBusca value={null} autoFocus={trocando} onPick={(p) => p && p.key && (setService(p.key), setTrocando(false))} />
            )}
            {service && !trocando ? <ProfissaoInfo profKey={service} onMei={() => setMei(true)} /> : null}
            <MeiGuia visible={mei} onClose={() => setMei(false)} profKey={service} />
            {outros.map((k) => {
              const o = infoProfissao(k);
              return o ? (
                <View key={k} style={[dz.prof, dz.outra]}>
                  <Text style={{ fontSize: 20 }}>{o.icon || '🧰'}</Text>
                  <Text style={[dz.profNome, { flex: 1, marginLeft: 10, fontSize: 14 }]} numberOfLines={1}>{o.label}</Text>
                  <TouchableOpacity onPress={() => setOutros(outros.filter((x) => x !== k))} style={{ padding: 4 }} accessibilityLabel={`Tirar ${o.label}`}>
                    <Ionicons name="close" size={18} color={colors.muted} />
                  </TouchableOpacity>
                </View>
              ) : null;
            })}
            {addOutra ? (
              <View style={{ marginTop: 8 }}>
                <ProfissaoBusca value={null} autoFocus placeholder="Digite a outra profissão" onPick={(p) => { setAddOutra(false); if (p && p.key && p.key !== service && !outros.includes(p.key)) setOutros([...outros, p.key].slice(0, 4)); }} />
              </View>
            ) : service && outros.length < 4 ? (
              <TouchableOpacity onPress={() => setAddOutra(true)} style={dz.add} accessibilityLabel="Adicionar outra profissão">
                <Ionicons name="add-circle-outline" size={18} color={colors.primary} />
                <Text style={[dz.link, { marginLeft: 6 }]}>Adicionar outra profissão</Text>
              </TouchableOpacity>
            ) : null}
            <View style={{ height: 12 }} />
            {moves ? (
              <>
                <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 6 }}>Seu veículo</Text>
                <Input placeholder="Modelo e cor (ex.: Chevrolet Onix prata)" value={vehicle} onChangeText={setVehicle} />
                <Row style={{ marginHorizontal: -4 }}>
                  <View style={{ flex: 1, marginHorizontal: 4 }}>
                    <Input placeholder="Placa" value={plate} onChangeText={setPlate} autoCapitalize="characters" />
                  </View>
                  <View style={{ flex: 1, marginHorizontal: 4 }}>
                    <Input placeholder="Ano" keyboardType="number-pad" value={year} onChangeText={setYear} />
                  </View>
                  <View style={{ flex: 1, marginHorizontal: 4 }}>
                    <Input placeholder="Lugares" keyboardType="number-pad" value={seats} onChangeText={setSeats} />
                  </View>
                </Row>
                <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 6 }}>O que o seu veículo tem</Text>
                <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 8 }}>
                  O cliente filtra por isso. Ex.: quem pede para buscar os filhos só vê motoristas com cadeirinha.
                </Text>
                <Row style={{ flexWrap: 'wrap', marginBottom: 12 }}>
                  {CAR_FEATURES.map(([k, label, icon]) => (
                    <View key={k} style={{ marginBottom: 8 }}>
                      <Chip label={`${icon} ${label}`} active={feats.includes(k)} onPress={() => toggleFeat(k)} />
                    </View>
                  ))}
                </Row>
              </>
            ) : null}
            {service ? (
              <>
            <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 6 }}>O que você faz</Text>
            <FuncoesTags keys={[service, ...outros]} value={functions} onChange={setFunctions} />
            <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 6 }}>Quanto você cobra</Text>
            {TARIFFS[service] ? (
              <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 8 }}>Motorista e motoboy seguem a Tarifa Realyz, igual para todos (com valor dinâmico no pico). O valor abaixo fica só como referência sua.</Text>
            ) : null}
            <Input placeholder={TARIFFS[service] ? 'Valor em R$' : 'Valor em R$ (ou em branco: a combinar)'} keyboardType="decimal-pad" value={price} onChangeText={setPrice} />
            {!TARIFFS[service] && !price.trim() ? (
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: -4, marginBottom: 8 }}>
                {byVisit ? 'O preço depende do que o cliente quer? Deixe em branco: ele vê "A combinar na visita" e paga só a taxa de visita pelo Realyz.' : 'O preço depende do que vai fazer? Deixe em branco: o cliente vê "A combinar no orçamento" e vocês fecham o valor pelo Realyz.'}
              </Text>
            ) : null}
            {priceRef(service, unit, { online: (serviceType(service) || {}).mode === 'online' }) ? (
              <Text style={{ color: colors.primaryDark, fontSize: 12, marginTop: -4, marginBottom: 8 }}>
                Faixa justa Realyz: {refText(priceRef(service, unit, { online: (serviceType(service) || {}).mode === 'online' }))}
              </Text>
            ) : null}
            <Row style={{ flexWrap: 'wrap', marginBottom: 12 }}>
              {unitsFor(service).map((u) => (
                <View key={u} style={{ marginBottom: 8 }}>
                  <Chip label={`por ${u}`} active={unit === u} onPress={() => setUnit(u)} />
                </View>
              ))}
            </Row>
            {byVisit ? (
              <>
                <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 6 }}>Taxa de visita</Text>
                <Input placeholder="Valor em R$ (ex.: 60)" keyboardType="decimal-pad" value={fee} onChangeText={setFee} />
                {priceRef(service, 'visita') ? (
                  <Text style={{ color: colors.primaryDark, fontSize: 12, marginTop: -4, marginBottom: 6 }}>Faixa justa da visita: {refText(priceRef(service, 'visita'))}</Text>
                ) : null}
                <Text style={{ color: colors.muted, fontSize: 12, marginTop: -4, marginBottom: 10 }}>
                  O cliente paga pelo Realyz e o valor fica retido até ele confirmar a visita. Você recebe{' '}
                  {100 - REALYS_FEE_PCT}% e o Realyz fica com {REALYS_FEE_PCT}%. O valor do serviço vocês combinam direto, sem taxa.
                </Text>
                <Row style={{ justifyContent: 'space-between', marginBottom: 12 }}>
                  <Text style={{ color: colors.text, flex: 1, marginRight: 10 }}>Descontar a taxa de visita do serviço se eu for contratado</Text>
                  <Switch value={discount} onValueChange={setDiscount} trackColor={{ true: colors.primary }} />
                </Row>
              </>
            ) : null}
            <Button title="Salvar cadastro" onPress={save} />
              </>
            ) : (
              <Text style={{ color: colors.muted, fontSize: 13, marginTop: 4 }}>Digite a sua profissão acima para continuar o cadastro.</Text>
            )}
          </Card>
        ) : (
          <Card>
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16 }}>
              {serviceType(me.service).icon} {serviceType(me.service).label}
            </Text>
            <Text style={{ color: colors.primaryDark, fontWeight: '700', marginTop: 4 }}>{priceText(me)}</Text>
            <Text style={{ color: colors.text, marginTop: 6 }}>{me.functions.join(' · ')}</Text>
            {me.vehicle ? (
              <Text style={{ color: colors.muted, marginTop: 6, fontSize: 13 }}>
                🚗 {me.vehicle}
                {me.plate ? ` · ${me.plate}` : ''}
                {me.car && me.car.year ? ` · ${me.car.year}` : ''}
                {me.car && me.car.seats ? ` · ${me.car.seats} lugares` : ''}
              </Text>
            ) : null}
            {featuresOf(me).length ? (
              <Text style={{ color: colors.text, marginTop: 4, fontSize: 12 }}>{featuresOf(me).map((k) => `${featureIcon(k)} ${featureLabel(k)}`).join('   ')}</Text>
            ) : null}
            {isVisitService(me.service) ? (
              <Text style={{ color: colors.muted, marginTop: 6, fontSize: 13 }}>
                Taxa de visita {brl(visitFee(me))}
                {me.visitDiscount ? ' · descontada se você for contratado' : ''}
              </Text>
            ) : null}
            <View style={{ marginTop: 8 }}>
              {state.available ? (
                <Badge label="Visível para clientes e na pesquisa por voz" color={colors.success} />
              ) : (
                <Badge label="Fique disponível para aparecer" color={colors.accent} />
              )}
            </View>
          </Card>
        )}
      </Section>
      </>) : null}

      {/* Agenda tem botão próprio no rodapé. */}

      {G ? (<>
      <Row style={{ marginHorizontal: -4, marginBottom: 14 }}>
        <Stat label="Ganhos hoje" value={brl(86.4 + earnings)} color={colors.success} />
        <Stat label="Avaliação" value="★ 4,9" color={colors.accent} />
        <Stat label="Serviços" value={String(7 + accepted.length)} />
      </Row>
      </>) : null}

      {T ? (<>
      {me && isVisitService(me.service) ? <VisitPanel /> : null}

      {/* Conta real: entregas e fretes das lojas do Realyz (central de entregas no servidor). */}
      <EntregasEntregador />
      <RotaInteligente accepted={accepted} pedidos={state.available ? state.rideRequests : []} />

      <Section title="Pedidos perto de você">
        {!state.available ? <Empty text="Fique disponível para receber pedidos." /> : null}
        {state.available && !state.rideRequests.length ? <Empty text="Sem novos pedidos agora." /> : null}
        {state.available &&
          state.rideRequests.map((r) => (
            <Card key={r.id}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={{ color: colors.text, fontWeight: '700', flex: 1 }}>{r.client}</Text>
                <Badge label={r.service} color={colors.sponsored} />
              </Row>
              <Text style={{ color: colors.muted, fontSize: 13, marginTop: 4 }}>
                📍 {r.from}
                {r.to ? ` → ${r.to}` : ''}
              </Text>
              <Row style={{ justifyContent: 'space-between', marginTop: 8 }}>
                <Text style={{ fontWeight: '700', color: colors.primaryDark }}>
                  {brl(r.price)} · {r.distanceKm} km
                </Text>
                <Button small title="Aceitar" onPress={() => dispatch({ type: 'ACCEPT_RIDE_REQUEST', id: r.id })} />
              </Row>
            </Card>
          ))}
      </Section>

      <Section title="Em andamento">
        {accepted.map((r) => (
          <Card key={r.id}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={{ color: colors.text, fontWeight: '700', flex: 1 }}>{r.client}</Text>
              <Badge label={r.status} color={colors.accent} />
            </Row>
            <Text style={{ color: colors.muted, fontSize: 13, marginTop: 2 }}>
              {r.service} · {r.from}
              {r.to ? ` → ${r.to}` : ''}
            </Text>
            {/* Espera no embarque: o passageiro tem 10 minutos depois do "Cheguei". */}
            {isTransport(r) && !r.done && !r.arrivedAt ? (
              <Button small title="Cheguei no local de embarque" style={{ marginTop: 10 }} onPress={() => dispatch({ type: 'RIDE_ARRIVED', id: r.id })} />
            ) : null}
            {isWaiting(r) ? (
              <View style={{ marginTop: 10 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text style={{ color: colors.text, fontSize: 13, flex: 1 }}>Passageiro avisado. Se não embarcar em {NO_SHOW_MIN} min, a corrida é encerrada e o valor fica com você.</Text>
                  <WaitCountdown ride={r} style={{ marginLeft: 10 }} />
                </Row>
                <Button small title="Passageiro embarcou" style={{ marginTop: 8 }} onPress={() => dispatch({ type: 'RIDE_BOARDED', id: r.id })} />
              </View>
            ) : null}
            {r.noShow ? <Text style={{ color: colors.primaryDark, fontWeight: '700', marginTop: 8 }}>Passageiro não embarcou em {NO_SHOW_MIN} min: valor da corrida garantido para você.</Text> : null}
          </Card>
        ))}
        {!accepted.length ? <Empty text="Nenhum serviço em andamento." /> : null}
      </Section>
      </>) : null}
    </Screen>
  );
}

// Rota inteligente: com uma entrega em andamento, mostra as entregas novas que vão para o mesmo
// lado. Pegando junto, roda menos e ganha a segunda sem voltar vazio (taxa de rota inteligente).
function RotaInteligente({ accepted, pedidos }) {
  const { dispatch } = useStore();
  const ofertas = ofertasDeRota(accepted, pedidos);
  if (!ofertas.length) return null;
  const vistos = new Set();
  const lista = ofertas.filter((o) => (vistos.has(o.nova.id) ? false : (vistos.add(o.nova.id), true))).slice(0, 3);
  const pegar = (o) =>
    Alert.alert(
      'Pegar as duas juntas?',
      `Ordem: ${o.ordem.join(' → ')}.\n\nVocê roda ${String(o.kmJunto).replace('.', ',')} km em vez de ${String(o.kmSeparado).replace('.', ',')} km e economiza cerca de ${brl(o.combustivel)} de combustível.\n\nEntrega: ${brl(o.preco)}. Taxa de rota inteligente do Realyz: ${o.taxaPct}% (${brl(o.taxa)}). Você recebe ${brl(o.motoboy)}.`,
      [
        { text: 'Agora não', style: 'cancel' },
        { text: 'Pegar junto', onPress: () => dispatch({ type: 'ACCEPT_RIDE_REQUEST', id: o.nova.id, rota: { junto: o.atual.client || 'sua entrega', preco: o.preco, taxa: o.taxa, taxaPct: o.taxaPct, motoboy: o.motoboy, economiaKm: o.economiaKm, ordem: o.ordem } }) },
      ]
    );
  return (
    <Section title="Rota inteligente · mesmo caminho">
      <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 8 }}>
        Entregas que vão para o mesmo lado da que você já está levando. Pegue junto e aproveite a viagem: taxa de rota inteligente de {TAXA_ROTA_PCT}% sobre a entrega extra.
      </Text>
      {lista.map((o) => (
        <Card key={o.nova.id} style={{ borderWidth: 1.5, borderColor: colors.primary }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Row style={{ flex: 1 }}>
              <Ionicons name="git-merge-outline" size={18} color={colors.primary} />
              <Text style={{ color: colors.text, fontWeight: '800', marginLeft: 6, flex: 1 }} numberOfLines={1}>{o.nova.client}</Text>
            </Row>
            <Badge label={`−${String(o.economiaKm).replace('.', ',')} km`} color={colors.primary} />
          </Row>
          <Text style={{ color: colors.muted, fontSize: 13, marginTop: 4 }}>📍 {o.nova.from} → {o.nova.to}</Text>
          <Text style={{ color: colors.text, fontSize: 12.5, marginTop: 4 }}>
            Junto com {o.atual.client} · desvio de {String(o.desvioKm).replace('.', ',')} km · economiza ~{brl(o.combustivel)} de combustível
          </Text>
          <Row style={{ justifyContent: 'space-between', marginTop: 8 }}>
            <Text style={{ fontWeight: '800', color: colors.primaryDark }}>
              Você recebe {brl(o.motoboy)} <Text style={{ color: colors.muted, fontWeight: '600', fontSize: 12 }}>de {brl(o.preco)}</Text>
            </Text>
            <Button small title="Pegar junto" onPress={() => pegar(o)} />
          </Row>
        </Card>
      ))}
    </Section>
  );
}

// Botão da Agenda no painel: mostra o próximo trabalho e abre a agenda completa.
function AgendaShortcut({ onOpen }) {
  const { state } = useStore();
  const now = Date.now();
  const items = buildAgenda(state, now);
  const next = nextJob(items, now);
  const st = agendaStats(items, now);
  return (
    <TouchableOpacity onPress={onOpen} activeOpacity={0.85} accessibilityLabel="Abrir minha agenda">
      <Card>
        <Row>
          <View style={{ width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>
            <Ionicons name="calendar-outline" size={18} color={colors.text} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>Minha agenda</Text>
            <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }} numberOfLines={2}>
              {next ? `Próximo: ${next.client}, ${dayLabel(next.start, now).toLowerCase()} às ${hhmm(next.start)} (${untilText(next.start, now)})` : 'Nenhum trabalho marcado'}
            </Text>
            <Text style={{ color: colors.primaryDark, fontSize: 12, fontWeight: '700', marginTop: 2 }}>
              {st.today} hoje · {st.week} nos próximos 7 dias
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.primary} />
        </Row>
      </Card>
    </TouchableOpacity>
  );
}

// Serviços por visita: pedidos que chegam, visitas aceitas, avaliação do cliente, ranking e plano de destaque.
function VisitPanel() {
  const { state, dispatch } = useStore();
  const me = state.myProvider;
  const st = providerStats(me);
  const workPage = includedPage(state); // página de trabalhos incluída no plano Destaque
  const rank = rankPosition(state.providers, me);
  const fee = visitFee(me);
  const split = splitFee(fee);
  const boostLeft = Math.max(0, NEW_BOOST_DAYS - st.joinedDays);

  const subscribe = () => {
    if (st.sponsored) {
      return Alert.alert('Cancelar o destaque?', 'Você volta a aparecer só pelo ranking por mérito.', [
        { text: 'Manter', style: 'cancel' },
        { text: 'Cancelar plano', style: 'destructive', onPress: () => dispatch({ type: 'SET_HIGHLIGHT', on: false }) },
      ]);
    }
    if (state.wallet < HIGHLIGHT_PLAN.price) return Alert.alert('Saldo insuficiente', `O plano custa ${brl(HIGHLIGHT_PLAN.price)} por mês.`);
    dispatch({ type: 'SET_HIGHLIGHT', on: true });
    Alert.alert('Destaque ativado ⭐', 'Você aparece no topo da sua categoria com a marca "Patrocinado", separado do ranking por mérito.');
  };

  return (
    <>
      <Section title="Seu ranking">
        <Card>
          <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16 }}>
            {state.available && rank.pos ? `#${rank.pos} de ${rank.total} na sua categoria e região` : 'Fique disponível para entrar no ranking'}
          </Text>
          <Text style={{ color: colors.muted, fontSize: 13, marginTop: 6, lineHeight: 18 }}>
            {st.done90} serviços finalizados nos últimos {RANK_DAYS} dias · responde {st.responseRate}% · ~{st.responseMin} min
            {st.noShows ? ` · ${st.noShows} falta(s)` : ''}
          </Text>
          {boostLeft > 0 ? (
            <View style={{ marginTop: 8 }}>
              <Badge label={`Impulso de novato: mais ${boostLeft} dias de visibilidade extra`} color={colors.violet} />
            </View>
          ) : null}
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 8, lineHeight: 17 }}>
            Cada serviço fechado e finalizado pelo Realyz, com nota alta, te leva para o topo das pesquisas da sua região. Registrou a nota de serviço do trabalho aqui? Ganha desconto nas lojas parceiras (de 5% a 10%, até R$ 100 por mês) por 90 dias, o selo "Nota emitida", sobe mais no ranking, {NOTA_BONUS.boostHours} h de boost grátis e {NOTA_BONUS.points} pontos. Serviço combinado por fora não conta: não dá nota, não sobe no ranking e não tem a Garantia Realyz. Responder rápido também ajuda. Recusar um pedido não tira pontos; faltar numa visita aceita tira.
          </Text>
        </Card>
      </Section>

      <Section title="Pedidos de visita">
        {!state.available ? <Empty text="Fique disponível para receber pedidos de visita." /> : null}
        {state.available && !state.visitRequests.length ? <Empty text="Sem novos pedidos de visita agora." /> : null}
        {state.available &&
          state.visitRequests.map((r) => (
            <Card key={r.id}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={{ color: colors.text, fontWeight: '700', flex: 1 }}>
                  {r.client} <Text style={{ color: colors.accent }}>★ {String(r.clientRating).replace('.', ',')}</Text>
                </Text>
                <Badge label={r.when} color={colors.sponsored} />
              </Row>
              <Text style={{ color: colors.text, marginTop: 4 }}>{r.problem}</Text>
              <Text style={{ color: colors.muted, fontSize: 13, marginTop: 2 }}>
                📍 {r.address} · {String(r.distanceKm).replace('.', ',')} km
              </Text>
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 6 }}>
                Taxa paga e retida: {brl(fee)} · você recebe {brl(split.provider)} depois da visita
              </Text>
              <Row style={{ marginTop: 10 }}>
                <Button small title="Aceitar" style={{ flex: 1, marginRight: 8 }} onPress={() => dispatch({ type: 'PROVIDER_VISIT_RESPOND', id: r.id, accept: true })} />
                <Button
                  small
                  variant="dark"
                  title="Recusar"
                  style={{ flex: 1 }}
                  onPress={() => {
                    dispatch({ type: 'PROVIDER_VISIT_RESPOND', id: r.id, accept: false });
                    Alert.alert('Pedido recusado', 'O cliente recebe a taxa de volta. Recusar não tira pontos do seu ranking.');
                  }}
                />
              </Row>
            </Card>
          ))}
      </Section>

      {state.myVisits.length ? (
        <Section title="Minhas visitas">
          {state.myVisits.map((v) => (
            <MyVisit key={v.id} v={v} />
          ))}
        </Section>
      ) : null}

      <Section title="Plano de destaque">
        <Card style={st.sponsored ? { borderColor: colors.sponsored, borderWidth: 1.5 } : null}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 15, flex: 1 }}>{HIGHLIGHT_PLAN.name}</Text>
            <Text style={{ color: colors.primaryDark, fontWeight: '700' }}>{brl(HIGHLIGHT_PLAN.price)}/mês</Text>
          </Row>
          <Text style={{ color: colors.muted, fontSize: 13, marginTop: 6, lineHeight: 18 }}>
            Apareça no topo das buscas da sua categoria, com selo e perfil completo. Você aparece como "Patrocinado", separado de quem está no topo
            por mérito.
          </Text>
          <Text style={{ color: colors.muted, fontSize: 13, marginTop: 6, lineHeight: 18 }}>
            Inclui uma página de trabalhos do seu jeito (capa, cores, posts com foto), para mostrar o que você faz e usar como referência com os clientes.
          </Text>
          {st.sponsored ? (
            <Button
              small
              variant="dark"
              title={workPage ? 'Abrir minha página de trabalhos' : 'Criar minha página de trabalhos'}
              style={{ marginTop: 10 }}
              onPress={() => (workPage ? dispatch({ type: 'OPEN_USER_PAGE', id: workPage.id }) : dispatch({ type: 'NAV_REQUEST', go: { tab: 'paginas', seg: 'minhas', criar: true } }))}
            />
          ) : null}
          <Button
            small
            variant={st.sponsored ? 'outline' : 'primary'}
            title={st.sponsored ? 'Plano ativo · cancelar' : 'Assinar destaque'}
            style={{ marginTop: 10 }}
            onPress={subscribe}
          />
        </Card>
      </Section>
    </>
  );
}

function MyVisit({ v }) {
  const { dispatch } = useStore();
  const st = VISIT_STATUS[v.status] || VISIT_STATUS.aceita;
  const [stars, setStars] = useState(0);
  const [nota, setNota] = useState('');
  const registrarNota = () => {
    const r = validarNota(nota);
    if (!r.ok) return Alert.alert('Nota não reconhecida', r.why);
    dispatch({ type: 'PROVIDER_VISIT_NOTA', id: v.id, chave: r.chave, tipo: r.tipo });
    setNota('');
    Alert.alert('Nota registrada 🧾', `Desconto nas lojas parceiras, selo "Nota emitida" no seu perfil, mais força no ranking, ${NOTA_BONUS.boostHours} h de boost grátis já valendo e ${NOTA_BONUS.points} pontos.`);
  };
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={{ color: colors.text, fontWeight: '700', flex: 1 }}>{v.client}</Text>
        <Badge label={st.label} color={st.color} />
      </Row>
      <Text style={{ color: colors.muted, fontSize: 13, marginTop: 4 }}>
        {v.problem} · {v.address} · {v.when}
      </Text>
      {v.status === 'aceita' ? (
        <>
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 6 }}>
            Telefone do cliente liberado. Depois da visita, o cliente confirma e {brl(v.split.provider)} cai na sua carteira.
          </Text>
          <Text style={{ color: colors.sponsored, fontSize: 11, fontWeight: '700', marginTop: 8 }}>Demonstração: simule a confirmação do cliente</Text>
          <Button small title="Cliente confirmou a visita" style={{ marginTop: 6 }} onPress={() => dispatch({ type: 'PROVIDER_VISIT_CONFIRMED', id: v.id, client: v.client })} />
        </>
      ) : null}
      {v.status === 'confirmada' ? (
        <>
          <Text style={{ color: colors.success, fontSize: 12, marginTop: 6 }}>
            {brl(v.split.provider)} liberado na sua carteira. Agora combine o valor do serviço direto com o cliente.
          </Text>
          <Button small title="Serviço concluído" style={{ marginTop: 8 }} onPress={() => dispatch({ type: 'PROVIDER_VISIT_DONE', id: v.id })} />
        </>
      ) : null}
      {v.status === 'concluida' && !v.nota ? (
        <View style={{ marginTop: 10, padding: 10, borderRadius: 12, backgroundColor: colors.cardAlt }}>
          <Text style={{ color: colors.text, fontWeight: '800' }}>🧾 Registre a nota de serviço</Text>
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 3, lineHeight: 17 }}>
            Emita a NFS-e do seu MEI no Emissor Nacional (entra com o gov.br) e cole a chave aqui. Você ganha desconto nas lojas parceiras (5% a 10%, até R$ 100 por mês), o selo "Nota emitida", sobe no ranking, {NOTA_BONUS.boostHours} h de boost grátis e {NOTA_BONUS.points} pontos.
          </Text>
          <RNTextInput value={nota} onChangeText={setNota} placeholder="Chave de acesso (50 posições) ou número da nota" placeholderTextColor={colors.muted} autoCapitalize="characters" autoCorrect={false} maxLength={60} style={{ backgroundColor: colors.card, borderRadius: 10, borderWidth: 1, borderColor: colors.borderStrong, paddingHorizontal: 10, paddingVertical: 8, color: colors.text, marginTop: 8 }} />
          <Row style={{ marginTop: 8 }}>
            <Button small variant="outline" title="Abrir o emissor" onPress={() => Linking.openURL(EMISSOR_NACIONAL_URL)} />
            <Button small title="Registrar nota" disabled={!nota.trim()} style={{ marginLeft: 8 }} onPress={registrarNota} />
          </Row>
        </View>
      ) : null}
      {v.nota ? (
        <Text style={{ color: colors.success, fontSize: 12, fontWeight: '700', marginTop: 6 }}>🧾 Nota de serviço registrada · bônus recebido</Text>
      ) : null}
      {v.status === 'concluida' && !v.clientStars ? (
        <>
          <Text style={{ color: colors.text, fontWeight: '700', marginTop: 8 }}>Avalie o cliente</Text>
          <Row style={{ marginTop: 4 }}>
            {[1, 2, 3, 4, 5].map((i) => (
              <TouchableOpacity key={i} onPress={() => setStars(i)} style={{ paddingRight: 6 }} accessibilityLabel={`${i} estrelas`}>
                <Ionicons name={stars >= i ? 'star' : 'star-outline'} size={28} color={colors.gold} />
              </TouchableOpacity>
            ))}
            <Button
              small
              title="Enviar"
              disabled={!stars}
              style={{ marginLeft: 'auto' }}
              onPress={() => dispatch({ type: 'PROVIDER_RATE_CLIENT', id: v.id, stars })}
            />
          </Row>
        </>
      ) : null}
      {v.clientStars ? (
        <Text style={{ color: colors.muted, fontSize: 12, marginTop: 6 }}>
          Você avaliou o cliente: {'★'.repeat(v.clientStars)}
          {'☆'.repeat(5 - v.clientStars)}. Isso ajuda outros prestadores a evitar calote e falta.
        </Text>
      ) : null}
    </Card>
  );
}

// Painel do prestador + tela de cadastro, empresa e mandados (tudo no aplicativo, em demonstração).
export default function DriverScreen(props) {
  const [tela, setTela] = useState(null);
  if (tela === 'cadastro') return <PrestacaoScreen onClose={() => setTela(null)} />;
  return <DriverMain {...props} onCadastro={() => setTela('cadastro')} />;
}
// Botões do rodapé do prestador: cada um abre só a sua parte do painel.
export const PrestadorGanhos = (props) => <DriverMain {...props} secao="ganhos" />;
export function PrestadorNegocio(props) {
  const [tela, setTela] = useState(null);
  if (tela === 'cadastro') return <PrestacaoScreen onClose={() => setTela(null)} />;
  return <DriverMain {...props} secao="negocio" onCadastro={() => setTela('cadastro')} />;
}

const dz = {
  prof: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 14, borderWidth: 1.5, borderColor: colors.primary, backgroundColor: '#FFFBEF' },
  outra: { marginTop: 8, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff', paddingVertical: 9 },
  profNome: { color: colors.text, fontWeight: '800', fontSize: 15 },
  link: { color: colors.primaryDark, fontWeight: '800' },
  add: { flexDirection: 'row', alignItems: 'center', marginTop: 10, paddingVertical: 4, alignSelf: 'flex-start' },
};
