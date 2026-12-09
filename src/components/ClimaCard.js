// Clima de verdade no local do usuário (aba Clima das Notícias): agora, próximas horas e 7 dias.
// Dá para consultar outra cidade pelo nome (lupa); as últimas consultadas ficam como atalhos.
// compact: só uma linha (para a aba Destaques).
import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text, TextInput } from '../responsive';
import { colors, soft } from '../theme';
import { getForecast, iconeDoCodigo, buscarCidades, getForecastCidade, cidadesRecentes, guardarCidade, tirarCidade } from '../weather';

const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const nomeDia = (iso, i) => (i === 0 ? 'Hoje' : i === 1 ? 'Amanhã' : DIAS[new Date(iso + 'T12:00:00').getDay()]);

export default function ClimaCard({ compact, onOpen }) {
  const [f, setF] = useState(null);
  const [estado, setEstado] = useState('carregando'); // carregando | ok | sem
  const [cidade, setCidade] = useState(null); // outra cidade escolhida (null = minha localização)
  const [cf, setCf] = useState(null); // previsão da cidade escolhida
  const [busca, setBusca] = useState(null); // texto da busca (null = fechada)
  const [achadas, setAchadas] = useState([]);
  const [recentes, setRecentes] = useState([]);
  const carregar = (force) => {
    setEstado((e) => (f ? e : 'carregando'));
    getForecast({ force })
      .then((x) => {
        setF(x);
        setEstado(x ? 'ok' : 'sem');
      })
      .catch(() => setEstado('sem'));
  };
  useEffect(() => carregar(false), []);
  useEffect(() => {
    if (!compact) cidadesRecentes().then(setRecentes);
  }, [compact]);
  // Busca enquanto digita (espera a pessoa parar um instante).
  useEffect(() => {
    if (busca == null || busca.trim().length < 2) return setAchadas([]);
    const t = setTimeout(() => buscarCidades(busca).then(setAchadas).catch(() => setAchadas([])), 350);
    return () => clearTimeout(t);
  }, [busca]);
  const abrirCidade = (c, force) => {
    setCidade(c);
    setBusca(null);
    setCf(null);
    getForecastCidade(c, { force }).then(setCf).catch(() => setCf(false));
    guardarCidade(c).then(setRecentes);
  };
  const minhaLocal = () => (setCidade(null), setCf(null));

  if (compact && !f) return null;
  const buscaUi = compact ? null : (
    <View style={{ marginBottom: 10 }}>
      {busca != null ? (
        <View style={st.busca}>
          <Ionicons name="search" size={17} color={colors.muted} />
          <TextInput autoFocus value={busca} onChangeText={setBusca} placeholder="Digite a cidade (ex.: Porto Alegre)" placeholderTextColor={colors.muted} style={st.buscaInput} returnKeyType="search" />
          <TouchableOpacity onPress={() => setBusca(null)} style={{ padding: 6 }} accessibilityLabel="Fechar a busca">
            <Ionicons name="close" size={18} color={colors.muted} />
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ alignItems: 'center' }}>
          <TouchableOpacity onPress={() => setBusca('')} style={[st.chip, st.chipBusca]} accessibilityLabel="Ver o clima de outra cidade">
            <Ionicons name="search" size={14} color={colors.onPrimary} />
            <Text style={[st.chipT, { color: colors.onPrimary, marginLeft: 4 }]}>Outra cidade</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={minhaLocal} style={[st.chip, !cidade && st.chipOn]} accessibilityLabel="Clima da minha localização">
            <Ionicons name="navigate" size={13} color={!cidade ? colors.text : colors.muted} />
            <Text style={[st.chipT, { marginLeft: 4 }]}>Minha localização</Text>
          </TouchableOpacity>
          {recentes.map((c) => (
            <TouchableOpacity key={c.id} onPress={() => abrirCidade(c)} onLongPress={() => tirarCidade(c.id).then(setRecentes)} style={[st.chip, cidade && cidade.id === c.id && st.chipOn]} accessibilityLabel={`Clima de ${c.nome}. Segure para tirar dos atalhos`}>
              <Text style={st.chipT}>{c.nome}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
      {busca != null && achadas.length ? (
        <View style={st.lista}>
          {achadas.map((c) => (
            <TouchableOpacity key={c.id} onPress={() => abrirCidade(c)} style={st.item} accessibilityLabel={`Clima de ${c.nome}, ${c.onde}`}>
              <Ionicons name="location-outline" size={16} color={colors.primary} />
              <Text style={{ color: colors.text, fontWeight: '700', marginLeft: 8 }} numberOfLines={1}>{c.nome}</Text>
              <Text style={[st.meta, { marginLeft: 6, flex: 1 }]} numberOfLines={1}>{c.onde}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : busca != null && busca.trim().length >= 2 ? <Text style={[st.meta, { marginTop: 8 }]}>Procurando…</Text> : null}
    </View>
  );
  // Cidade escolhida: mostra a previsão dela no lugar da minha.
  if (!compact && cidade) {
    if (!cf) {
      return (
        <View style={st.card}>
          {buscaUi}
          {cf === false ? <Text style={st.meta}>Não consegui ver o clima de {cidade.nome} agora. Tente de novo.</Text> : <ActivityIndicator color={colors.primary} style={{ marginVertical: 20 }} />}
        </View>
      );
    }
    return <Previsao f={cf} buscaUi={buscaUi} onAtualizar={() => abrirCidade(cidade, true)} rodape={`Previsão Open-Meteo para ${cidade.nome}.`} />;
  }
  if (estado === 'carregando' && !f) return <ActivityIndicator color={colors.primary} style={{ marginVertical: 20 }} />;
  if (!f) {
    return (
      <View style={st.card}>
        {buscaUi}
        <Text style={st.meta}>Não consegui ver o clima daqui. Ligue a localização do celular para o Realyz e toque em atualizar, ou toque em Outra cidade.</Text>
        <TouchableOpacity onPress={() => carregar(true)} style={{ marginTop: 8 }} accessibilityLabel="Atualizar o clima">
          <Text style={{ color: colors.primaryDark, fontWeight: '800' }}>Atualizar</Text>
        </TouchableOpacity>
      </View>
    );
  }
  const hoje = f.dias[0];
  if (compact) {
    return (
      <TouchableOpacity style={st.linha} onPress={onOpen} activeOpacity={0.85} accessibilityLabel="Ver o clima">
        <Ionicons name={iconeDoCodigo(f.agora.code, f.agora.isDay)} size={20} color={colors.primary} />
        <Text style={st.linhaText} numberOfLines={1}>
          <Text style={{ fontWeight: '800', color: colors.text }}>{f.agora.temp}°</Text> {f.agora.desc}{hoje ? ` · ${hoje.max}°/${hoje.min}°` : ''}{hoje && hoje.chuva >= 30 ? ` · chuva ${hoje.chuva}%` : ''}{f.cidade ? ` · ${f.cidade.split(' - ')[0]}` : ''}
        </Text>
        <Ionicons name="chevron-forward" size={14} color={colors.muted} />
      </TouchableOpacity>
    );
  }
  return <Previsao f={f} buscaUi={buscaUi} onAtualizar={() => carregar(true)} rodape="Previsão Open-Meteo para a sua localização. Alertas oficiais do INMET na aba Alertas." />;
}

// O cartão da previsão (minha localização ou a cidade escolhida).
function Previsao({ f, buscaUi, onAtualizar, rodape }) {
  const hoje = f.dias[0];
  return (
    <View style={st.card}>
      {buscaUi}
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Ionicons name={iconeDoCodigo(f.agora.code, f.agora.isDay)} size={46} color={colors.primary} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={st.temp}>{f.agora.temp}°</Text>
          <Text style={st.desc}>{f.agora.desc}{f.cidade ? ` · ${f.cidade}` : ''}</Text>
        </View>
        <TouchableOpacity onPress={onAtualizar} accessibilityLabel="Atualizar o clima" style={{ padding: 6 }}>
          <Ionicons name="refresh" size={20} color={colors.muted} />
        </TouchableOpacity>
      </View>
      <Text style={[st.meta, { marginTop: 6 }]}>
        Sensação {f.agora.sensacao}° · Umidade {f.agora.umidade}% · Vento {f.agora.vento} km/h{hoje ? ` · Sol ${hoje.nascer}–${hoje.por}` : ''}{hoje && hoje.uv != null ? ` · UV ${Math.round(hoje.uv)}` : ''}
      </Text>

      <Text style={st.h}>Próximas horas</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {f.horas.map((h, i) => (
          <View key={i} style={st.hora}>
            <Text style={st.meta}>{i === 0 ? 'Agora' : h.hora}</Text>
            <Ionicons name={iconeDoCodigo(h.code, true)} size={20} color={colors.primary} style={{ marginVertical: 4 }} />
            <Text style={st.horaT}>{h.temp}°</Text>
            {h.chuva >= 20 ? <Text style={[st.meta, { color: '#2F74D0' }]}>{h.chuva}%</Text> : null}
          </View>
        ))}
      </ScrollView>

      <Text style={st.h}>Próximos 7 dias</Text>
      {f.dias.map((d, i) => (
        <View key={d.data} style={[st.dia, i > 0 && st.diaLinha]}>
          <Text style={st.diaNome}>{nomeDia(d.data, i)}</Text>
          <Ionicons name={iconeDoCodigo(d.code, true)} size={20} color={colors.primary} />
          <Text style={[st.meta, { flex: 1, marginLeft: 8 }]} numberOfLines={1}>{d.desc}{d.chuva >= 20 ? ` · ${d.chuva}%` : ''}</Text>
          <Text style={st.diaT}>{d.max}°</Text>
          <Text style={[st.diaT, { color: colors.muted, marginLeft: 8 }]}>{d.min}°</Text>
        </View>
      ))}
      <Text style={[st.meta, { marginTop: 8, fontSize: 11 }]}>{rodape}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  busca: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bg, borderRadius: 12, paddingLeft: 12, borderWidth: 1, borderColor: colors.borderStrong },
  buscaInput: { flex: 1, paddingVertical: 10, marginLeft: 6, color: colors.text },
  lista: { marginTop: 6, borderRadius: 12, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  item: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.card },
  chip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, minHeight: 34, borderRadius: 17, borderWidth: 1, borderColor: colors.borderStrong, marginRight: 8, backgroundColor: colors.card },
  chipOn: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  chipBusca: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipT: { color: colors.text, fontSize: 12.5, fontWeight: '700' },
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 14, marginBottom: 14, ...soft },
  temp: { color: colors.text, fontSize: 38, fontWeight: '900', lineHeight: 42 },
  desc: { color: colors.text, fontWeight: '700' },
  meta: { color: colors.muted, fontSize: 12.5 },
  h: { color: colors.text, fontWeight: '800', fontSize: 15, marginTop: 14, marginBottom: 6 },
  hora: { alignItems: 'center', width: 58 },
  horaT: { color: colors.text, fontWeight: '800' },
  dia: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  diaLinha: { borderTopWidth: 1, borderTopColor: colors.border },
  diaNome: { color: colors.text, fontWeight: '700', width: 66 },
  diaT: { color: colors.text, fontWeight: '800' },
  linha: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12, marginBottom: 10, ...soft },
  linhaText: { flex: 1, color: colors.muted, marginLeft: 8 },
});
