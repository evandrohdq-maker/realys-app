// Painel da empresa de ônibus: linhas da cidade (urbano) e viagens entre cidades e estados.
// O que a empresa cadastra aparece para os clientes em Transporte e em Notícias › Transporte,
// no lugar dos dados de exemplo. (Servidor: server/src/routes/transporte.js.)
import React, { useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { Text, TextInput } from '../../responsive';
import { Ionicons } from '@expo/vector-icons';
import { colors, brl } from '../../theme';
import { Screen, Title } from '../../components/ui';
import { serverOn } from '../../api';
import { meuTransporte, salvarLinha, removerLinha, salvarViagem, removerViagem } from '../../serverTransit';

const LINHA_VAZIA = { code: '', name: '', city: 'Passo Fundo', fare: '', stops: '', schedule: '', accessible: true, ac: false };
const VIAGEM_VAZIA = { scope: 'intermunicipal', from: 'Passo Fundo - RS', to: '', depart: '', arrive: '', days: 'Todos os dias', kind: 'Convencional', price: '', seats: '42' };
const TIPOS = ['Convencional', 'Executivo', 'Semileito', 'Leito'];

function Campo({ label, value, onChange, ...p }) {
  return (
    <View style={{ marginBottom: 8 }}>
      <Text style={st.label}>{label}</Text>
      <TextInput value={String(value ?? '')} onChangeText={onChange} style={st.field} placeholderTextColor={colors.muted} {...p} />
    </View>
  );
}
function Marca({ on, label, onPress }) {
  return (
    <TouchableOpacity onPress={onPress} style={[st.chip, on && st.chipOn]} accessibilityLabel={label}>
      <Ionicons name={on ? 'checkbox' : 'square-outline'} size={14} color={on ? '#1A1200' : colors.primary} />
      <Text style={[st.chipT, on && { color: '#1A1200' }]}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function TransporteEmpresaScreen() {
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState(null);
  const [linha, setLinha] = useState(null); // formulário aberto
  const [viagem, setViagem] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const carregar = () =>
    meuTransporte()
      .then((d) => (setDados(d), setErro(null)))
      .catch((e) => setErro(e.message || 'Não deu para carregar agora.'));
  useEffect(() => {
    if (serverOn()) carregar();
  }, []);
  const falha = (e) => Alert.alert('Não deu certo', e.message || 'Tente de novo.');
  const gravarLinha = () => {
    setSalvando(true);
    salvarLinha({ ...linha, fare: Number(String(linha.fare).replace(',', '.')) })
      .then(() => (setLinha(null), carregar()))
      .catch(falha)
      .finally(() => setSalvando(false));
  };
  const gravarViagem = () => {
    setSalvando(true);
    salvarViagem({ ...viagem, price: Number(String(viagem.price).replace(',', '.')), seats: parseInt(viagem.seats, 10) || 40 })
      .then(() => (setViagem(null), carregar()))
      .catch(falha)
      .finally(() => setSalvando(false));
  };
  const pausar = (tipo, x) => {
    const novo = { ...x, status: x.status === 'pausada' ? 'ativa' : 'pausada' };
    (tipo === 'linha' ? salvarLinha(novo) : salvarViagem(novo)).then(carregar).catch(falha);
  };
  const apagar = (tipo, x) =>
    Alert.alert('Remover', `${tipo === 'linha' ? `A linha ${x.code}` : `A viagem para ${x.to}`} sai do Realyz.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Remover', style: 'destructive', onPress: () => (tipo === 'linha' ? removerLinha(x.id) : removerViagem(x.id)).then(carregar).catch(falha) },
    ]);

  if (!serverOn()) {
    return (
      <Screen>
        <Title sub="Linhas, horários e passagens no Realyz">Ônibus da empresa</Title>
        <Text style={st.meta}>Entre com a conta de verdade da empresa para cadastrar as linhas e as viagens.</Text>
      </Screen>
    );
  }
  if (!dados) return <Screen>{erro ? <Text style={st.meta}>{erro}</Text> : <ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} />}</Screen>;
  if (!dados.empresa) {
    return (
      <Screen>
        <Title sub="Linhas, horários e passagens no Realyz">Ônibus da empresa</Title>
        <Text style={st.meta}>Só contas de empresa (com CNPJ) cadastram linhas e viagens.</Text>
      </Screen>
    );
  }

  return (
    <Screen>
      <Title sub="O que você cadastra aqui aparece para os passageiros em Transporte e em Notícias › Transporte">Ônibus · {dados.empresa.name}</Title>

      <View style={st.head}>
        <Text style={st.h}>Linhas da cidade · {dados.linhas.length}</Text>
        <TouchableOpacity onPress={() => (setViagem(null), setLinha({ ...LINHA_VAZIA }))} style={st.add} accessibilityLabel="Nova linha">
          <Ionicons name="add" size={16} color="#1A1200" />
          <Text style={st.addT}>Linha</Text>
        </TouchableOpacity>
      </View>
      {linha ? (
        <View style={st.form}>
          <Text style={st.formT}>{linha.id ? 'Editar linha' : 'Nova linha'}</Text>
          <Campo label="Número da linha" value={linha.code} onChange={(v) => setLinha({ ...linha, code: v })} placeholder="Ex.: Linha 10" maxLength={20} />
          <Campo label="Nome (de onde para onde)" value={linha.name} onChange={(v) => setLinha({ ...linha, name: v })} placeholder="Ex.: Centro ⇄ UPF" maxLength={80} />
          <Campo label="Cidade" value={linha.city} onChange={(v) => setLinha({ ...linha, city: v })} maxLength={60} />
          <Campo label="Tarifa (R$)" value={linha.fare} onChange={(v) => setLinha({ ...linha, fare: v })} placeholder="5,50" keyboardType="decimal-pad" />
          <Campo label="Pontos principais (separe com vírgula)" value={Array.isArray(linha.stops) ? linha.stops.join(', ') : linha.stops} onChange={(v) => setLinha({ ...linha, stops: v })} placeholder="Centro, Av. Brasil, UPF" multiline />
          <Campo label="Horários" value={linha.schedule} onChange={(v) => setLinha({ ...linha, schedule: v })} placeholder="Ex.: de 15 em 15 min, das 6h às 23h" multiline maxLength={400} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 }}>
            <Marca on={linha.accessible} label="Acessível ♿" onPress={() => setLinha({ ...linha, accessible: !linha.accessible })} />
            <Marca on={linha.ac} label="Ar-condicionado" onPress={() => setLinha({ ...linha, ac: !linha.ac })} />
          </View>
          <Botoes salvando={salvando} onSalvar={gravarLinha} onCancelar={() => setLinha(null)} />
        </View>
      ) : null}
      {dados.linhas.map((l) => (
        <Item key={l.id} titulo={`${l.code} · ${l.name}`} sub={[l.city, brl(l.fare), l.schedule].filter(Boolean).join(' · ')} pausada={l.status === 'pausada'} onEditar={() => (setViagem(null), setLinha({ ...l }))} onPausar={() => pausar('linha', l)} onRemover={() => apagar('linha', l)} />
      ))}
      {!dados.linhas.length && !linha ? <Text style={st.meta}>Nenhuma linha ainda. Empresa de ônibus urbano: cadastre as linhas da cidade.</Text> : null}

      <View style={[st.head, { marginTop: 18 }]}>
        <Text style={st.h}>Viagens · {dados.viagens.length}</Text>
        <TouchableOpacity onPress={() => (setLinha(null), setViagem({ ...VIAGEM_VAZIA }))} style={st.add} accessibilityLabel="Nova viagem">
          <Ionicons name="add" size={16} color="#1A1200" />
          <Text style={st.addT}>Viagem</Text>
        </TouchableOpacity>
      </View>
      {viagem ? (
        <View style={st.form}>
          <Text style={st.formT}>{viagem.id ? 'Editar viagem' : 'Nova viagem'}</Text>
          <View style={{ flexDirection: 'row', marginBottom: 8 }}>
            <Marca on={viagem.scope === 'intermunicipal'} label="Entre cidades" onPress={() => setViagem({ ...viagem, scope: 'intermunicipal' })} />
            <Marca on={viagem.scope === 'interestadual'} label="Entre estados" onPress={() => setViagem({ ...viagem, scope: 'interestadual' })} />
          </View>
          <Campo label="Saindo de" value={viagem.from} onChange={(v) => setViagem({ ...viagem, from: v })} maxLength={60} />
          <Campo label="Indo para" value={viagem.to} onChange={(v) => setViagem({ ...viagem, to: v })} placeholder="Ex.: Porto Alegre - RS" maxLength={60} />
          <View style={{ flexDirection: 'row' }}>
            <View style={{ flex: 1, marginRight: 6 }}>
              <Campo label="Saída" value={viagem.depart} onChange={(v) => setViagem({ ...viagem, depart: v })} placeholder="07:30" maxLength={5} />
            </View>
            <View style={{ flex: 1 }}>
              <Campo label="Chegada" value={viagem.arrive} onChange={(v) => setViagem({ ...viagem, arrive: v })} placeholder="12:00" maxLength={5} />
            </View>
          </View>
          <Campo label="Dias" value={viagem.days} onChange={(v) => setViagem({ ...viagem, days: v })} placeholder="Todos os dias / Seg a sex" maxLength={60} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 }}>
            {TIPOS.map((t) => <Marca key={t} on={viagem.kind === t} label={t} onPress={() => setViagem({ ...viagem, kind: t })} />)}
          </View>
          <View style={{ flexDirection: 'row' }}>
            <View style={{ flex: 1, marginRight: 6 }}>
              <Campo label="Passagem (R$)" value={viagem.price} onChange={(v) => setViagem({ ...viagem, price: v })} placeholder="119,00" keyboardType="decimal-pad" />
            </View>
            <View style={{ flex: 1 }}>
              <Campo label="Lugares" value={viagem.seats} onChange={(v) => setViagem({ ...viagem, seats: v })} keyboardType="number-pad" maxLength={2} />
            </View>
          </View>
          <Botoes salvando={salvando} onSalvar={gravarViagem} onCancelar={() => setViagem(null)} />
        </View>
      ) : null}
      {dados.viagens.map((v) => (
        <Item key={v.id} titulo={`${v.from.split(' - ')[0]} → ${v.to}`} sub={[v.depart + (v.arrive ? `–${v.arrive}` : ''), v.days, v.kind, brl(v.price)].filter(Boolean).join(' · ')} pausada={v.status === 'pausada'} onEditar={() => (setLinha(null), setViagem({ ...v, from: v.from, to: v.to, seats: String(v.seatsLeft) }))} onPausar={() => pausar('viagem', { ...v, seats: v.seatsLeft })} onRemover={() => apagar('viagem', v)} />
      ))}
      {!dados.viagens.length && !viagem ? <Text style={st.meta}>Nenhuma viagem ainda. Linhas para outras cidades e estados: cadastre os horários e o preço.</Text> : null}

      <Text style={[st.meta, { marginTop: 16 }]}>Em breve: venda da passagem pelo Realyz com o Pix e o ônibus ao vivo no mapa pelo GPS da frota.</Text>
    </Screen>
  );
}

function Botoes({ salvando, onSalvar, onCancelar }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 4 }}>
      <TouchableOpacity onPress={onCancelar} style={{ padding: 10, marginRight: 8 }}>
        <Text style={{ color: colors.muted, fontWeight: '700' }}>Cancelar</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={onSalvar} disabled={salvando} style={[st.add, { paddingHorizontal: 18 }]}>
        {salvando ? <ActivityIndicator color="#1A1200" size="small" /> : <Text style={st.addT}>Salvar</Text>}
      </TouchableOpacity>
    </View>
  );
}

function Item({ titulo, sub, pausada, onEditar, onPausar, onRemover }) {
  return (
    <View style={[st.item, pausada && { opacity: 0.6 }]}>
      <TouchableOpacity style={{ flex: 1 }} onPress={onEditar} accessibilityLabel={`Editar ${titulo}`}>
        <Text style={st.itemT} numberOfLines={1}>{titulo}{pausada ? '  · pausada' : ''}</Text>
        <Text style={st.meta} numberOfLines={2}>{sub}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={onPausar} style={st.icon} accessibilityLabel={pausada ? 'Voltar a mostrar' : 'Pausar'}>
        <Ionicons name={pausada ? 'play' : 'pause'} size={16} color={colors.text} />
      </TouchableOpacity>
      <TouchableOpacity onPress={onRemover} style={st.icon} accessibilityLabel="Remover">
        <Ionicons name="trash-outline" size={16} color={colors.danger} />
      </TouchableOpacity>
    </View>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  h: { flex: 1, color: colors.text, fontWeight: '800', fontSize: 16 },
  add: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  addT: { color: colors.onPrimary, fontWeight: '800', marginLeft: 4 },
  form: { backgroundColor: colors.card, borderRadius: 16, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  formT: { color: colors.text, fontWeight: '800', fontSize: 15, marginBottom: 8 },
  label: { color: colors.muted, fontSize: 12, fontWeight: '700', marginBottom: 4 },
  field: { borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, color: colors.text },
  chip: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.primary, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, marginRight: 6, marginBottom: 6 },
  chipOn: { backgroundColor: colors.primary },
  chipT: { color: colors.text, fontWeight: '700', fontSize: 12, marginLeft: 4 },
  item: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 14, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: colors.border },
  itemT: { color: colors.text, fontWeight: '800' },
  meta: { color: colors.muted, fontSize: 12, marginTop: 2 },
  icon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cardAlt, marginLeft: 6 },
});
