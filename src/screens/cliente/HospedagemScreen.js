import AnuncioLugar from '../../components/AnuncioLugar';
// Viagens para o cliente: hotéis, pousadas, hostels, casas por temporada, quartos mensais e passeios
// (guias, trilhas, barco e transfer, que saíram da gaveta de Serviços).
// Só anúncios de verdade (servidor). Enquanto a cidade não tem nenhum, aparece o cartão
// "Sua hospedagem aqui" no lugar de exemplos fictícios.
// Reserva: o titular é a própria conta verificada por rosto. Em hotel e pousada, a lei pede a ficha
// de todos os hóspedes (FNRH): o app pede os dados de cada um e o hotel recebe tudo pronto.
// Em temporada, o titular responde pelo grupo e informa o nome dos acompanhantes.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, Alert, ActivityIndicator, Image } from 'react-native';
import { Text, TextInput } from '../../responsive';
import { Ionicons } from '@expo/vector-icons';
import { colors, brl, soft } from '../../theme';
import { Screen, Title } from '../../components/ui';
import { askPix } from '../../components/PixPay';
import { useStore } from '../../store';
import { mediaUrl } from '../../api';
import { serviceTypes } from '../../data';
import { passeiosTypes } from '../../professionsData';
import ViagensInspiracao from '../../components/ViagensInspiracao';

const PASSEIOS = passeiosTypes(serviceTypes);
import {
  hospedagemOn, buscarHospedagem, verHospedagem, opcoesHospedagem, reservarHospedagem, minhasReservas, cancelarReserva,
  buscarCep, hojeISO, somarDias, diasEntre, dataCurta, lerData, STATUS_RESERVA,
} from '../../serverHospedagem';

const TIPOS = [
  { key: '', label: 'Todos' },
  { key: 'hotel', label: 'Hotel' },
  { key: 'pousada', label: 'Pousada' },
  { key: 'hostel', label: 'Hostel' },
  { key: 'temporada', label: 'Temporada' },
  { key: 'quarto', label: 'Quarto mensal' },
];
const MOTIVOS_PADRAO = { LAZER_FERIAS: 'Lazer e férias', NEGOCIOS: 'Negócios e trabalho', SAUDE: 'Saúde', ESTUDOS_CURSOS: 'Estudos e cursos', PARENTES_AMIGOS: 'Visitar parentes e amigos', CONGRESSO_FEIRA: 'Congresso ou feira', RELIGIAO: 'Religião', COMPRAS: 'Compras' };
const TRANSPORTES_PADRAO = { AUTOMOVEL: 'Carro', ONIBUS: 'Ônibus', AVIAO: 'Avião', MOTO: 'Moto', TREM: 'Trem', NAVIO_BARCO: 'Navio ou barco', BICICLETA: 'Bicicleta', PE: 'A pé' };
const GENEROS = { MULHER: 'Mulher', HOMEM: 'Homem', OUTRO: 'Outro', NAOINFORMADO: 'Prefiro não informar' };

// "10/05/1990" → "1990-05-10"
const lerNascimento = (txt) => {
  const m = String(txt || '').trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null;
};
const idade = (iso, em) => {
  if (!iso) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const [Y, M, D] = em.split('-').map(Number);
  return Y - y - (M < m || (M === m && D < d) ? 1 : 0);
};
const RES_VAZIA = { pais: 'BR', cep: '', cidade: '', uf: '', cidadeIbge: '', logradouro: '', numero: '', bairro: '' };
const ACOMP_VAZIO = { nome: '', docTipo: 'CPF', docNumero: '', nascimento: '', genero: 'NAOINFORMADO', nacionalidade: 'BR', mesmoEndereco: true, residencia: { ...RES_VAZIA }, menor: false, usuario: '' };

// Barra de abas de Viagens: fica presa no topo enquanto a pessoa rola; tocar leva direto à parte.
const ALTURA_ABAS = 44;
const ABAS = [
  { key: 'destinos', label: 'Destinos', icon: 'compass-outline' },
  { key: 'aventuras', label: 'Aventuras', icon: 'trail-sign-outline' },
  { key: 'hospedagem', label: 'Hospedagem', icon: 'bed-outline' },
  { key: 'passeios', label: 'Passeios', icon: 'map-outline' },
  { key: 'reservas', label: 'Reservas', icon: 'calendar-outline' },
];
const ABAS_SEM_HOSPEDAGEM = ABAS.filter((a) => a.key === 'destinos' || a.key === 'aventuras' || a.key === 'hospedagem');

function BarraAbas({ abas, ativa, onIr }) {
  return (
    <View style={st.abasFundo}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ alignItems: 'center' }}>
        {abas.map((a) => {
          const on = a.key === ativa;
          return (
            <TouchableOpacity key={a.key} onPress={() => onIr(a.key)} style={[st.aba, on && st.abaOn]} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={a.label}>
              <Ionicons name={a.icon} size={14} color={on ? colors.text : colors.muted} />
              <Text style={[st.abaT, on && st.abaTOn]}>{a.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

export default function HospedagemScreen({ navigate, explore }) {
  const { state } = useStore();
  const [cidade, setCidade] = useState('Passo Fundo');
  const [tipo, setTipo] = useState('');
  const [entrada, setEntrada] = useState(somarDias(hojeISO(), 1));
  const [saida, setSaida] = useState(somarDias(hojeISO(), 2));
  const [pessoas, setPessoas] = useState(2);
  const [lista, setLista] = useState(null);
  const [erro, setErro] = useState(null);
  const [aberto, setAberto] = useState(null); // anúncio em detalhe
  const [reservas, setReservas] = useState([]);

  const buscar = (tipoBusca = tipo, cidadeBusca = cidade) => {
    setLista(null);
    setErro(null);
    buscarHospedagem({ cidade: cidadeBusca.trim(), tipo: tipoBusca, entrada, saida, pessoas })
      .then((d) => setLista(d.anuncios || []))
      .catch((e) => (setErro(e.message || 'Não deu para buscar agora.'), setLista([])));
  };
  const carregarReservas = () => minhasReservas().then((d) => setReservas(d.reservas || [])).catch(() => {});
  useEffect(() => {
    if (!hospedagemOn()) return;
    carregarReservas();
  }, []);
  // Aberta pelo menu ⋮ ("Hotéis e pousadas", "Casa por temporada"...) ou pela Lotus.
  useEffect(() => {
    if (!hospedagemOn()) return;
    const t = explore && explore.tipo ? explore.tipo : tipo;
    setTipo(t);
    setAberto(null);
    buscar(t);
  }, [explore]);

  // Inspire-se: "Onde ficar em <cidade>" preenche a busca de hospedagem e desce até ela.
  const rolagem = useRef(null);
  const ondeFicarY = useRef(0);
  // Barra de abas de Viagens: onde começa cada parte da página (y dentro da rolagem).
  const secoes = useRef({});
  const inspiracaoY = useRef(0);
  const [abaAtiva, setAbaAtiva] = useState(hospedagemOn() ? 'hospedagem' : 'destinos');
  const marcar = (nome, y) => (secoes.current[nome] = y);
  const yDe = (nome) => {
    if (nome === 'destinos' || nome === 'aventuras') return inspiracaoY.current + (secoes.current[nome] || 0);
    if (nome === 'hospedagem') return ondeFicarY.current;
    return secoes.current[nome] || 0;
  };
  const irPara = (nome) => {
    setAbaAtiva(nome);
    const y = Math.max(0, yDe(nome) - ALTURA_ABAS - 6);
    rolagem.current && rolagem.current.scrollTo && rolagem.current.scrollTo({ y, animated: true });
  };
  // Rolando: a aba da parte que está na tela fica marcada.
  const aoRolar = (abas) => (e) => {
    const y = e.nativeEvent.contentOffset.y + ALTURA_ABAS + 30;
    let atual = abas[0].key;
    let melhor = -1;
    for (const a of abas) {
      const ya = yDe(a.key);
      if (ya <= y && ya > melhor) (melhor = ya), (atual = a.key);
    }
    if (atual !== abaAtiva) setAbaAtiva(atual);
  };
  const guiaPasseio = (PASSEIOS.find((t) => /guia/i.test(t.label)) || PASSEIOS[0] || {}).key;
  const inspiracao = (
    <ViagensInspiracao
      onSecao={marcar}
      onOndeFicar={(c) => {
        setCidade(c);
        setAberto(null);
        if (hospedagemOn()) buscar(tipo, c);
        setTimeout(() => rolagem.current && rolagem.current.scrollTo && rolagem.current.scrollTo({ y: Math.max(0, ondeFicarY.current - 10), animated: true }), 350);
      }}
      onPasseios={() => navigate && navigate(guiaPasseio ? { tab: 'servicos', service: guiaPasseio } : { tab: 'servicos' })}
    />
  );

  if (!hospedagemOn()) {
    return (
      <Screen scrollRef={rolagem} stickyHeaderIndices={[1]} onScroll={aoRolar(ABAS_SEM_HOSPEDAGEM)}>
        <Title sub="Destinos, aventuras e onde ficar">Viagens</Title>
        <BarraAbas abas={ABAS_SEM_HOSPEDAGEM} ativa={abaAtiva} onIr={irPara} />
        <View onLayout={(e) => (inspiracaoY.current = e.nativeEvent.layout.y)}>{inspiracao}</View>
        <View onLayout={(e) => (ondeFicarY.current = e.nativeEvent.layout.y)}>
          <SuaMarcaAqui />
        </View>
      </Screen>
    );
  }
  if (aberto) {
    return (
      <Detalhe
        id={aberto}
        entrada0={entrada}
        saida0={saida}
        pessoas0={pessoas}
        saldo={state.wallet}
        onVoltar={() => setAberto(null)}
        onReservou={() => (setAberto(null), carregarReservas(), buscar())}
      />
    );
  }

  const ativas = reservas.filter((r) => ['confirmada', 'hospedado'].includes(r.status));
  const abas = ABAS.filter((a) => (a.key === 'reservas' ? ativas.length > 0 : a.key === 'passeios' ? PASSEIOS.length > 0 : true));
  return (
    <Screen scrollRef={rolagem} stickyHeaderIndices={[1]} onScroll={aoRolar(abas)}>
      <Title sub="Destinos, aventuras, hospedagem e passeios. Todo hóspede é verificado por rosto">Viagens</Title>
      <BarraAbas abas={abas} ativa={abaAtiva} onIr={irPara} />
      <AnuncioLugar lugar="hospedagem" />

      {/* A busca de hospedagem fica no topo, com os filtros; o Inspire-se vem depois. */}
      <Text style={st.h} onLayout={(e) => (ondeFicarY.current = e.nativeEvent.layout.y)}>Onde ficar</Text>
      <View style={[st.busca, soft]}>
        <View style={st.linha}>
          <Ionicons name="location-outline" size={16} color={colors.primary} />
          <TextInput value={cidade} onChangeText={setCidade} placeholder="Cidade" placeholderTextColor={colors.muted} style={st.buscaIn} returnKeyType="search" onSubmitEditing={() => buscar()} />
        </View>
        <View style={st.datas}>
          <CampoData label="Entrada" valor={entrada} onChange={(v) => (setEntrada(v), v >= saida && setSaida(somarDias(v, 1)))} />
          <CampoData label="Saída" valor={saida} onChange={setSaida} />
          <View style={st.pessoas}>
            <Text style={st.mini}>Pessoas</Text>
            <View style={st.linha}>
              <TouchableOpacity onPress={() => setPessoas(Math.max(1, pessoas - 1))} style={st.passo} accessibilityLabel="Menos uma pessoa">
                <Ionicons name="remove" size={14} color={colors.text} />
              </TouchableOpacity>
              <Text style={st.num}>{pessoas}</Text>
              <TouchableOpacity onPress={() => setPessoas(Math.min(20, pessoas + 1))} style={st.passo} accessibilityLabel="Mais uma pessoa">
                <Ionicons name="add" size={14} color={colors.text} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
          {TIPOS.map((t) => (
            <TouchableOpacity key={t.key || 'todos'} onPress={() => (setTipo(t.key), buscar(t.key))} style={[st.chip, tipo === t.key && st.chipOn]}>
              <Text style={[st.chipT, tipo === t.key && st.chipTOn]}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <TouchableOpacity onPress={() => buscar()} style={st.botao} accessibilityLabel="Buscar hospedagem">
          <Ionicons name="search" size={15} color="#1A1200" />
          <Text style={st.botaoT}>Buscar</Text>
        </TouchableOpacity>
      </View>

      {lista === null ? <ActivityIndicator color={colors.primary} style={{ marginTop: 24 }} /> : null}
      {erro ? <Text style={st.meta}>{erro}</Text> : null}
      {lista && lista.map((a) => <CartaoAnuncio key={a.id} a={a} noites={Math.max(1, diasEntre(entrada, saida))} onPress={() => setAberto(a.id)} />)}
      {lista && !lista.length && !erro ? <SuaMarcaAqui cidade={cidade} /> : null}

      {ativas.length ? (
        <View style={{ marginBottom: 14 }} onLayout={(e) => marcar('reservas', e.nativeEvent.layout.y)}>
          <Text style={st.h}>Minhas reservas</Text>
          {ativas.map((r) => (
            <MinhaReserva key={r.id} r={r} onMudou={carregarReservas} />
          ))}
        </View>
      ) : null}

      {/* Passeios: guias e passeios são contratados como serviço (visita, GPS e avaliação). */}
      {PASSEIOS.length ? (
        <View style={{ marginBottom: 14 }} onLayout={(e) => marcar('passeios', e.nativeEvent.layout.y)}>
          <Text style={st.h}>Passeios</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {PASSEIOS.map((t) => (
              <TouchableOpacity key={t.key} onPress={() => navigate && navigate({ tab: 'servicos', service: t.key })} style={[st.passeio, soft]} accessibilityLabel={t.label}>
                <Ionicons name={t.ion || 'map-outline'} size={20} color={colors.primary} />
                <Text style={st.passeioT} numberOfLines={2}>{t.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      ) : null}

      <View onLayout={(e) => (inspiracaoY.current = e.nativeEvent.layout.y)}>{inspiracao}</View>
    </Screen>
  );
}

// Cartão no lugar de anúncios fictícios: convite para a hospedagem da cidade entrar no Realyz.
function SuaMarcaAqui({ cidade }) {
  return (
    <View style={st.vaga}>
      <Ionicons name="bed-outline" size={26} color={colors.primary} />
      <Text style={st.vagaT}>Sua hospedagem aqui</Text>
      <Text style={st.vagaS}>
        {cidade ? `Ainda não há hospedagem disponível em ${cidade} para essas datas. ` : ''}
        Hotel, pousada ou casa por temporada: anuncie no Realyz e receba hóspedes verificados por rosto, com a ficha do hóspede pronta.
      </Text>
      <Text style={st.vagaD}>Para anunciar: perfil de empresa (CNPJ ou MEI) › Painel › Hospedagem.</Text>
    </View>
  );
}

function CampoData({ label, valor, onChange }) {
  const [txt, setTxt] = useState(valor ? valor.slice(8, 10) + '/' + valor.slice(5, 7) : '');
  useEffect(() => setTxt(valor ? valor.slice(8, 10) + '/' + valor.slice(5, 7) : ''), [valor]);
  return (
    <View style={{ flex: 1, marginRight: 8 }}>
      <Text style={st.mini}>{label}</Text>
      <TextInput
        value={txt}
        onChangeText={setTxt}
        onEndEditing={() => {
          const iso = lerData(txt);
          if (iso) onChange(iso);
          else setTxt(valor ? valor.slice(8, 10) + '/' + valor.slice(5, 7) : '');
        }}
        placeholder="20/12"
        placeholderTextColor={colors.muted}
        keyboardType="numbers-and-punctuation"
        maxLength={10}
        style={st.dataIn}
        accessibilityLabel={`${label} (dia/mês)`}
      />
    </View>
  );
}

function CartaoAnuncio({ a, noites, onPress }) {
  const foto = a.fotos && a.fotos[0] ? mediaUrl(a.fotos[0]) : null;
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85} style={[st.card, soft]} accessibilityLabel={a.nome}>
      {foto ? <Image source={{ uri: foto }} style={st.foto} /> : <View style={[st.foto, st.semFoto]}><Ionicons name="bed-outline" size={28} color={colors.primary} /></View>}
      <View style={{ padding: 12 }}>
        <Text style={st.tipo}>{a.tipoLabel} · {a.empresa}</Text>
        <Text style={st.nome} numberOfLines={1}>{a.nome}</Text>
        <Text style={st.meta} numberOfLines={1}>{[a.cidade, a.endereco].filter(Boolean).join(' · ')}</Text>
        {a.comodidades.length ? <Text style={st.meta} numberOfLines={1}>{a.comodidades.slice(0, 4).join(' · ')}</Text> : null}
        <View style={[st.linha, { marginTop: 6 }]}>
          <Text style={st.preco}>{brl(a.preco)}</Text>
          <Text style={st.meta}>{a.unidade === 'mes' ? ' por mês' : ` por noite${noites > 1 ? ` · ${brl(a.preco * noites)} no total` : ''}`}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

function MinhaReserva({ r, onMudou }) {
  const cancelar = () =>
    Alert.alert(
      'Cancelar reserva',
      r.podeCancelarComEstorno ? 'O valor volta inteiro para a sua carteira.' : 'Faltam menos de 48 horas para a entrada: fale com a hospedagem pela conversa.',
      r.podeCancelarComEstorno
        ? [{ text: 'Voltar', style: 'cancel' }, { text: 'Cancelar reserva', style: 'destructive', onPress: () => cancelarReserva(r.id).then(onMudou).catch((e) => Alert.alert('Não deu certo', e.message)) }]
        : [{ text: 'Entendi' }]
    );
  return (
    <View style={[st.reserva, soft]}>
      <View style={{ flex: 1 }}>
        <Text style={st.nome} numberOfLines={1}>{r.anuncio}</Text>
        <Text style={st.meta}>{dataCurta(r.entrada)} → {dataCurta(r.saida)} · {r.adultos + r.menores} {r.adultos + r.menores > 1 ? 'pessoas' : 'pessoa'}</Text>
        <Text style={st.meta}>{STATUS_RESERVA[r.status]} · {brl(r.valor)} {r.pagamento === 'retida' ? '(retido pela Garantia Realyz)' : ''}</Text>
        {r.endereco ? <Text style={st.meta} numberOfLines={1}>{r.endereco}</Text> : null}
      </View>
      {r.status === 'confirmada' ? (
        <TouchableOpacity onPress={cancelar} style={st.icone} accessibilityLabel="Cancelar reserva">
          <Ionicons name="close" size={16} color={colors.danger} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

// ── Detalhe e reserva ──
function Detalhe({ id, entrada0, saida0, pessoas0, saldo, onVoltar, onReservou }) {
  const [a, setA] = useState(null);
  const [op, setOp] = useState(null);
  const [entrada, setEntrada] = useState(entrada0);
  const [saida, setSaida] = useState(saida0);
  const [motivo, setMotivo] = useState('LAZER_FERIAS');
  const [transporte, setTransporte] = useState('AUTOMOVEL');
  const [tit, setTit] = useState({ genero: 'NAOINFORMADO', nacionalidade: 'BR', residencia: { ...RES_VAZIA }, telefone: '' });
  const [acomp, setAcomp] = useState(() => Array.from({ length: Math.max(0, pessoas0 - 1) }, () => ({ ...ACOMP_VAZIO, residencia: { ...RES_VAZIA } })));
  const [termo, setTermo] = useState(false);
  const [menoresOk, setMenoresOk] = useState(false);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    verHospedagem(id).then(setA).catch((e) => Alert.alert('Não deu certo', e.message, [{ text: 'Voltar', onPress: onVoltar }]));
    opcoesHospedagem().then(setOp).catch(() => {});
  }, [id]);

  const noites = Math.max(0, diasEntre(entrada, saida));
  const total = a ? (a.unidade === 'mes' ? a.preco * Math.ceil(noites / 30) : a.preco * noites) : 0;
  const lotado = useMemo(() => {
    if (!a || noites < 1) return false;
    for (let i = 0; i < noites; i++) if ((a.lotados || []).includes(somarDias(entrada, i))) return true;
    return false;
  }, [a, entrada, saida]);
  if (!a) return <Screen><ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} /></Screen>;
  const meio = a.meioHospedagem;
  const menores = acomp.filter((h) => (meio ? (idade(lerNascimento(h.nascimento), entrada) ?? 99) < 18 : h.menor)).length;
  const motivos = (op && op.motivos) || MOTIVOS_PADRAO;
  const transportes = (op && op.transportes) || TRANSPORTES_PADRAO;
  const mudaAcomp = (i, p) => setAcomp(acomp.map((h, j) => (j === i ? { ...h, ...p } : h)));

  const reservar = () => {
    if (noites < 1) return Alert.alert('Datas', 'A saída tem que ser depois da entrada.');
    if (!termo) return Alert.alert('Termo', 'Para reservar, marque que você aceita o termo da reserva.');
    if (menores && !menoresOk) return Alert.alert('Menores de idade', 'Confirme que você é o responsável legal ou tem a autorização por escrito dos pais.');
    const corpo = {
      anuncioId: a.id, entrada, saida, aceiteTermo: true, declaracaoMenores: menores ? menoresOk : undefined,
      motivoViagem: meio ? motivo : undefined, meioTransporte: meio ? transporte : undefined,
      titular: meio ? tit : { telefone: tit.telefone },
      acompanhantes: acomp.map((h) =>
        meio
          ? {
              nome: h.nome, documento: { tipo: h.docTipo, numero: h.docNumero }, nascimento: lerNascimento(h.nascimento) || h.nascimento,
              genero: h.genero, nacionalidade: h.nacionalidade, residencia: h.mesmoEndereco ? tit.residencia : h.residencia,
            }
          : { nome: h.nome, menor: h.menor, usuario: h.usuario }
      ),
    };
    const enviar = () => {
      setEnviando(true);
      reservarHospedagem(corpo)
        .then(() => {
          Alert.alert('Reserva confirmada', `${a.nome}\n${dataCurta(entrada)} → ${dataCurta(saida)}\n\nO valor fica retido pela Garantia Realyz e só vai para a hospedagem quando você fizer o check-in.`);
          onReservou();
        })
        .catch((e) => {
          if (e.code === 'saldo_insuficiente') return askPix({ amount: total, available: saldo, label: `Reserva · ${a.nome}`, onPaid: enviar });
          Alert.alert('Não deu certo', e.message || 'Tente de novo.');
        })
        .finally(() => setEnviando(false));
    };
    enviar();
  };

  return (
    <Screen>
      <TouchableOpacity onPress={onVoltar} style={[st.linha, { marginBottom: 10 }]} accessibilityLabel="Voltar">
        <Ionicons name="chevron-back" size={18} color={colors.primary} />
        <Text style={{ color: colors.primaryDark, fontWeight: '700' }}>Hospedagem</Text>
      </TouchableOpacity>
      {a.fotos.length ? (
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
          {a.fotos.map((u) => <Image key={u} source={{ uri: mediaUrl(u) }} style={st.fotoGrande} />)}
        </ScrollView>
      ) : null}
      <Text style={st.tipo}>{a.tipoLabel} · {a.empresa}</Text>
      <Text style={st.titulo}>{a.nome}</Text>
      <Text style={st.meta}>{[a.cidade, a.endereco].filter(Boolean).join(' · ')}</Text>
      {a.descricao ? <Text style={st.texto}>{a.descricao}</Text> : null}
      {a.comodidades.length ? <Text style={[st.meta, { marginTop: 6 }]}>{a.comodidades.join(' · ')}</Text> : null}
      <View style={st.regras}>
        <Ionicons name="shield-checkmark-outline" size={15} color={colors.primary} />
        <Text style={st.regrasT}>
          {meio
            ? 'Hotel e pousada: a lei pede a ficha de todos os hóspedes (FNRH). Preencha os dados de cada um aqui e a recepção recebe tudo pronto.'
            : a.regraHospedes === 'todos'
              ? 'Esta hospedagem pede todos os adultos com conta verificada no Realyz.'
              : 'Você, verificado por rosto, responde pelo grupo. Informe o nome de quem vai com você.'}
          {a.aceitaMenores ? '' : ' Não recebe menores de 18 anos.'} Até {a.capacidade} pessoas.
        </Text>
      </View>

      <Text style={st.h}>Datas</Text>
      <View style={st.datas}>
        <CampoData label="Entrada" valor={entrada} onChange={(v) => (setEntrada(v), v >= saida && setSaida(somarDias(v, a.unidade === 'mes' ? 30 : 1)))} />
        <CampoData label="Saída" valor={saida} onChange={setSaida} />
      </View>
      {lotado ? <Text style={[st.meta, { color: colors.danger }]}>Já está reservado em algum dia desse período. Escolha outras datas.</Text> : null}

      {meio ? (
        <>
          <Text style={st.h}>Sua ficha</Text>
          <Text style={st.meta}>Nome, CPF e nascimento já vêm da sua conta verificada.</Text>
          <Escolha titulo="Gênero" opcoes={GENEROS} valor={tit.genero} onChange={(v) => setTit({ ...tit, genero: v })} />
          <Endereco valor={tit.residencia} onChange={(r) => setTit({ ...tit, residencia: r })} />
          <Escolha titulo="Motivo da viagem" opcoes={motivos} valor={motivo} onChange={setMotivo} />
          <Escolha titulo="Como você vai chegar" opcoes={transportes} valor={transporte} onChange={setTransporte} />
        </>
      ) : null}

      <View style={[st.linha, { marginTop: 14 }]}>
        <Text style={[st.h, { flex: 1, marginTop: 0 }]}>Quem vai com você · {acomp.length}</Text>
        {acomp.length + 1 < a.capacidade ? (
          <TouchableOpacity onPress={() => setAcomp([...acomp, { ...ACOMP_VAZIO, residencia: { ...RES_VAZIA } }])} style={st.mais} accessibilityLabel="Adicionar acompanhante">
            <Ionicons name="person-add-outline" size={15} color={colors.primary} />
          </TouchableOpacity>
        ) : null}
      </View>
      {acomp.map((h, i) => (
        <View key={i} style={st.acomp}>
          <View style={st.linha}>
            <Text style={[st.mini, { flex: 1 }]}>Hóspede {i + 2}</Text>
            <TouchableOpacity onPress={() => setAcomp(acomp.filter((_, j) => j !== i))} accessibilityLabel="Tirar acompanhante">
              <Ionicons name="close" size={16} color={colors.muted} />
            </TouchableOpacity>
          </View>
          <Campo valor={h.nome} onChange={(v) => mudaAcomp(i, { nome: v })} placeholder="Nome completo" />
          {meio ? (
            <>
              <View style={st.linha}>
                {['CPF', 'PASSAPORTE'].map((t) => (
                  <TouchableOpacity key={t} onPress={() => mudaAcomp(i, { docTipo: t })} style={[st.chip, h.docTipo === t && st.chipOn]}>
                    <Text style={[st.chipT, h.docTipo === t && st.chipTOn]}>{t === 'CPF' ? 'CPF' : 'Passaporte'}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Campo valor={h.docNumero} onChange={(v) => mudaAcomp(i, { docNumero: v })} placeholder={h.docTipo === 'CPF' ? 'CPF' : 'Número do passaporte'} keyboardType={h.docTipo === 'CPF' ? 'number-pad' : 'default'} />
              <Campo valor={h.nascimento} onChange={(v) => mudaAcomp(i, { nascimento: v })} placeholder="Nascimento (dia/mês/ano)" keyboardType="numbers-and-punctuation" />
              <Escolha titulo="Gênero" opcoes={GENEROS} valor={h.genero} onChange={(v) => mudaAcomp(i, { genero: v })} />
              {h.docTipo === 'PASSAPORTE' ? <Campo valor={h.nacionalidade} onChange={(v) => mudaAcomp(i, { nacionalidade: v.toUpperCase().slice(0, 2) })} placeholder="País (sigla: AR, US...)" /> : null}
              <Marca on={h.mesmoEndereco} label="Mora no mesmo endereço que eu" onPress={() => mudaAcomp(i, { mesmoEndereco: !h.mesmoEndereco })} />
              {!h.mesmoEndereco ? <Endereco valor={h.residencia} onChange={(r) => mudaAcomp(i, { residencia: r })} /> : null}
            </>
          ) : (
            <>
              <Marca on={h.menor} label="Menor de 18 anos" onPress={() => mudaAcomp(i, { menor: !h.menor })} />
              {a.regraHospedes === 'todos' && !h.menor ? <Campo valor={h.usuario} onChange={(v) => mudaAcomp(i, { usuario: v })} placeholder="Usuário no Realyz (ex.: *ana)" autoCapitalize="none" /> : null}
            </>
          )}
        </View>
      ))}

      {menores ? <Marca on={menoresOk} label="Sou o responsável legal pelos menores de idade ou tenho a autorização por escrito dos pais." onPress={() => setMenoresOk(!menoresOk)} /> : null}
      <Marca
        on={termo}
        label={`Respondo pelo grupo durante a hospedagem e autorizo o envio dos nossos dados à hospedagem${meio ? ' e à Ficha Nacional de Registro de Hóspedes (Ministério do Turismo)' : ''}. Cancelamento grátis até 48 h antes da entrada.`}
        onPress={() => setTermo(!termo)}
      />

      <View style={[st.total, soft]}>
        <View style={{ flex: 1 }}>
          <Text style={st.meta}>{a.unidade === 'mes' ? `${Math.ceil(noites / 30)} ${Math.ceil(noites / 30) > 1 ? 'meses' : 'mês'}` : `${noites} ${noites === 1 ? 'noite' : 'noites'}`} · {acomp.length + 1} {acomp.length ? 'pessoas' : 'pessoa'}</Text>
          <Text style={st.preco}>{brl(total)}</Text>
          <Text style={st.meta}>Retido pela Garantia Realyz até o check-in</Text>
        </View>
        <TouchableOpacity onPress={reservar} disabled={enviando || lotado || noites < 1} style={[st.botao, { marginTop: 0, paddingHorizontal: 18, opacity: enviando || lotado || noites < 1 ? 0.5 : 1 }]} accessibilityLabel="Reservar">
          {enviando ? <ActivityIndicator color="#1A1200" size="small" /> : <Text style={st.botaoT}>Reservar</Text>}
        </TouchableOpacity>
      </View>
    </Screen>
  );
}

function Endereco({ valor, onChange }) {
  const [buscando, setBuscando] = useState(false);
  const procurar = (cep) => {
    onChange({ ...valor, cep });
    if (String(cep).replace(/\D/g, '').length !== 8) return;
    setBuscando(true);
    buscarCep(cep)
      .then((r) => (r ? onChange({ ...valor, ...r, numero: valor.numero }) : Alert.alert('CEP', 'Não achamos esse CEP. Confira os números.')))
      .finally(() => setBuscando(false));
  };
  return (
    <View>
      <View style={st.linha}>
        <View style={{ flex: 1, marginRight: 8 }}>
          <Campo valor={valor.cep} onChange={procurar} placeholder="CEP de onde mora" keyboardType="number-pad" maxLength={9} />
        </View>
        <View style={{ width: 90 }}>
          <Campo valor={valor.numero} onChange={(v) => onChange({ ...valor, numero: v })} placeholder="Número" maxLength={10} />
        </View>
      </View>
      {buscando ? <ActivityIndicator color={colors.primary} size="small" /> : valor.cidade ? <Text style={st.meta}>{[valor.logradouro, valor.bairro, `${valor.cidade} - ${valor.uf}`].filter(Boolean).join(', ')}</Text> : null}
    </View>
  );
}

function Escolha({ titulo, opcoes, valor, onChange }) {
  return (
    <View style={{ marginTop: 8 }}>
      <Text style={st.mini}>{titulo}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {Object.entries(opcoes).map(([k, label]) => (
          <TouchableOpacity key={k} onPress={() => onChange(k)} style={[st.chip, valor === k && st.chipOn]}>
            <Text style={[st.chipT, valor === k && st.chipTOn]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}
function Campo({ valor, onChange, ...p }) {
  return <TextInput value={String(valor ?? '')} onChangeText={onChange} placeholderTextColor={colors.muted} style={st.campo} {...p} />;
}
function Marca({ on, label, onPress }) {
  return (
    <TouchableOpacity onPress={onPress} style={[st.linha, { alignItems: 'flex-start', marginTop: 10 }]} accessibilityLabel={label}>
      <Ionicons name={on ? 'checkbox' : 'square-outline'} size={18} color={colors.primary} />
      <Text style={[st.meta, { flex: 1, marginLeft: 8, marginTop: 0, color: colors.text }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const st = StyleSheet.create({
  // flexShrink 0: o título não pode ser espremido pelo cartão de busca logo abaixo (ficava cortado no APK).
  h: { color: colors.text, fontWeight: '800', fontSize: 15, marginTop: 14, marginBottom: 6, flexShrink: 0 },
  linha: { flexDirection: 'row', alignItems: 'center' },
  // Fundo da cor da página: ao ficar presa no topo, a barra cobre o que passa por baixo.
  abasFundo: { height: ALTURA_ABAS, justifyContent: 'center', backgroundColor: 'rgba(250,248,255,0.86)', borderRadius: 24, marginHorizontal: -8, paddingHorizontal: 8, marginBottom: 4 },
  aba: { flexDirection: 'row', alignItems: 'center', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, marginRight: 6, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  abaOn: { backgroundColor: colors.gold || '#E3C26F', borderColor: colors.gold || '#E3C26F' },
  abaT: { color: colors.muted, fontWeight: '700', fontSize: 12.5, marginLeft: 5 },
  abaTOn: { color: colors.text },
  busca: { backgroundColor: colors.card, borderRadius: 16, padding: 12, marginBottom: 14 },
  buscaIn: { flex: 1, color: colors.text, paddingVertical: 6, marginLeft: 6, fontWeight: '700' },
  datas: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 6 },
  dataIn: { borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7, color: colors.text },
  pessoas: { alignItems: 'flex-start' },
  passo: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center' },
  num: { color: colors.text, fontWeight: '800', marginHorizontal: 8 },
  mini: { color: colors.muted, fontSize: 11, fontWeight: '700', marginBottom: 4 },
  chip: { borderRadius: 999, paddingHorizontal: 11, paddingVertical: 6, backgroundColor: colors.cardAlt, marginRight: 6, marginBottom: 4 },
  chipOn: { backgroundColor: colors.primaryLight },
  chipT: { color: colors.menu, fontSize: 12, fontWeight: '600' },
  chipTOn: { color: colors.primaryDark, fontWeight: '800' },
  botao: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, borderRadius: 999, paddingVertical: 10, marginTop: 10 },
  botaoT: { color: colors.onPrimary, fontWeight: '800', marginLeft: 6 },
  card: { backgroundColor: colors.card, borderRadius: 16, marginBottom: 12, overflow: 'hidden' },
  foto: { width: '100%', height: 150 },
  semFoto: { backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  fotoGrande: { width: 320, height: 200, borderRadius: 14, marginRight: 8 },
  passeio: { width: 112, backgroundColor: colors.card, borderRadius: 16, padding: 12, marginRight: 10, alignItems: 'center' },
  passeioT: { color: colors.text, fontSize: 12, fontWeight: '700', textAlign: 'center', marginTop: 6 },
  tipo: { color: colors.primaryDark, fontSize: 11, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.4 },
  nome: { color: colors.text, fontWeight: '800', fontSize: 15, marginTop: 2 },
  titulo: { color: colors.text, fontWeight: '800', fontSize: 19, marginTop: 2 },
  texto: { color: colors.text, marginTop: 8, lineHeight: 19 },
  meta: { color: colors.muted, fontSize: 12, marginTop: 2 },
  preco: { color: colors.text, fontWeight: '800', fontSize: 16 },
  regras: { flexDirection: 'row', backgroundColor: colors.primaryLight, borderRadius: 12, padding: 10, marginTop: 10 },
  regrasT: { flex: 1, marginLeft: 8, color: colors.text, fontSize: 12, lineHeight: 17 },
  acomp: { backgroundColor: colors.card, borderRadius: 14, padding: 10, marginBottom: 8, borderWidth: 1, borderColor: colors.border },
  campo: { borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7, color: colors.text, marginTop: 6 },
  mais: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  total: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 16, padding: 14, marginTop: 16 },
  reserva: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 14, padding: 12, marginBottom: 8 },
  icone: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  vaga: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.primary, borderRadius: 16, padding: 18, alignItems: 'center', backgroundColor: colors.card, marginTop: 4 },
  vagaT: { color: colors.text, fontWeight: '800', fontSize: 16, marginTop: 6 },
  vagaS: { color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 6, lineHeight: 17 },
  vagaD: { color: colors.primaryDark, fontSize: 12, fontWeight: '700', textAlign: 'center', marginTop: 8 },
});
