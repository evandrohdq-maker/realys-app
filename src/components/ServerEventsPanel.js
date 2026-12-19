// Painel da empresa: eventos de verdade (servidor do Realyz).
// Publicar evento com preço e lotação, ver as vendas e conferir os ingressos na portaria pelo código.
// O Realyz fica com 8% de cada ingresso (mínimo R$ 1,99), descontado do valor da empresa.
import React, { useCallback, useEffect, useState } from 'react';
import { View, Alert, TouchableOpacity } from 'react-native';
import { Text } from '../responsive';
import { useStore } from '../store';
import { api } from '../api';
import { colors, brl } from '../theme';
import { Card, Row, Button, Badge, Input } from './ui';
import { conectado, carregarCarteira } from '../serverShop';
import { carregarEventos } from '../serverEvents';

const toNum = (t) => Number(String(t || '').replace(/[^\d,.]/g, '').replace(/\./g, '').replace(',', '.')) || 0;
const VAZIO = { title: '', when: '', place: '', city: 'Passo Fundo - RS', price: '', capacity: '', detail: '' };

export default function ServerEventsPanel() {
  const { state, dispatch } = useStore();
  const on = conectado(state) && ((state.user.roles || []).includes('empresa') || (state.user.roles || []).includes('orgao')); // órgão: eventos e vendas da comunidade
  const [list, setList] = useState(null);
  const [novo, setNovo] = useState(false);
  const [f, setF] = useState(VAZIO);
  const [codigo, setCodigo] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api('GET', '/events/mine').then(setList).catch(() => setList([])), []);
  useEffect(() => {
    if (on) load();
  }, [on]);
  if (!on) return null;

  const publicar = async () => {
    if (f.title.trim().length < 3) return Alert.alert('Nome do evento', 'Escreva o nome do evento.');
    if (!f.when.trim()) return Alert.alert('Quando?', 'Informe o dia e a hora (ex.: Sáb 22/11 · 22h).');
    if (!f.place.trim()) return Alert.alert('Onde?', 'Informe o local.');
    if (!toNum(f.capacity)) return Alert.alert('Lotação', 'Quantos ingressos estão à venda?');
    setBusy(true);
    try {
      await api('POST', '/events', { title: f.title.trim(), detail: f.detail.trim(), when: f.when.trim(), place: f.place.trim(), city: f.city.trim(), price: toNum(f.price), capacity: Math.round(toNum(f.capacity)) });
      setF(VAZIO);
      setNovo(false);
      load();
      carregarEventos(dispatch).catch(() => {});
      Alert.alert('Evento publicado 🎉', 'Ele já aparece em Eventos para todo mundo no Realyz.');
    } catch (e) {
      Alert.alert('Evento não publicado', e.message);
    } finally {
      setBusy(false);
    }
  };

  const conferir = async () => {
    const c = codigo.trim().toUpperCase();
    if (!c) return;
    try {
      const r = await api('POST', `/tickets/${encodeURIComponent(c)}/entrada`);
      setCodigo('');
      Alert.alert('Entrada liberada ✅', `${r.buyer} · ${r.title}`);
      load();
    } catch (e) {
      Alert.alert('Ingresso recusado', e.message);
    }
  };

  const campo = (k, ph, extra = {}) => <Input placeholder={ph} value={f[k]} onChangeText={(v) => setF({ ...f, [k]: v })} style={{ marginTop: 8 }} {...extra} />;

  return (
    <Card>
      <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
        <Text style={{ fontWeight: '800', color: colors.text, fontSize: 16 }}>🎟️ Eventos e ingressos</Text>
        <TouchableOpacity onPress={() => setNovo(!novo)} accessibilityLabel="Publicar evento">
          <Text style={{ color: colors.primaryDark, fontWeight: '700' }}>{novo ? 'Fechar' : 'Publicar evento'}</Text>
        </TouchableOpacity>
      </Row>
      {novo ? (
        <View style={{ marginBottom: 8 }}>
          {campo('title', 'Nome do evento (ex.: Sertanejo ao vivo)')}
          {campo('when', 'Quando (ex.: Sáb 22/11 · 22h)')}
          {campo('place', 'Local (endereço ou nome da casa)')}
          {campo('city', 'Cidade')}
          <Row>
            <Input style={{ flex: 1, marginTop: 8, marginRight: 8 }} placeholder="Preço (R$, 0 = grátis)" keyboardType="decimal-pad" value={f.price} onChangeText={(v) => setF({ ...f, price: v })} />
            <Input style={{ flex: 1, marginTop: 8 }} placeholder="Lotação" keyboardType="number-pad" value={f.capacity} onChangeText={(v) => setF({ ...f, capacity: v })} />
          </Row>
          {campo('detail', 'Detalhes (atrações, promoção, lista VIP...)')}
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 6 }}>O Realyz fica com 8% de cada ingresso vendido (no mínimo R$ 1,99). O resto entra no seu saldo na hora da venda.</Text>
          <Button title={busy ? 'Publicando…' : 'Publicar no Realyz'} onPress={publicar} disabled={busy} style={{ marginTop: 10 }} />
        </View>
      ) : null}

      <Row style={{ marginTop: 4 }}>
        <Input style={{ flex: 1, marginRight: 8 }} placeholder="Portaria: código do ingresso (RZ...)" autoCapitalize="characters" value={codigo} onChangeText={setCodigo} />
        <Button small title="Conferir" onPress={conferir} />
      </Row>

      {list && !list.length && !novo ? <Text style={{ color: colors.muted, marginTop: 10 }}>Nenhum evento ainda. Publique o primeiro e venda ingressos pelo Realyz.</Text> : null}
      {(list || []).map((e) => (
        <View key={e.id} style={{ paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.border, marginTop: 8 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text numberOfLines={1} style={{ fontWeight: '700', color: colors.text, flex: 1 }}>{e.title}</Text>
            <Badge label={e.status === 'aberto' ? 'Vendendo' : e.status === 'esgotado' ? 'Esgotado' : 'Encerrado'} color={e.status === 'aberto' ? colors.success : colors.primary} />
          </Row>
          <Text style={{ color: colors.muted, fontSize: 12.5 }}>{e.when} · {e.place}</Text>
          <Text style={{ color: colors.text, fontSize: 13, marginTop: 2 }}>
            {e.sold} de {e.capacity} vendidos · {brl(e.price)} cada · você recebeu {brl(e.revenue || 0)}
          </Text>
        </View>
      ))}

      <LigarSympla onMudou={() => carregarEventos(dispatch).catch(() => {})} />
    </Card>
  );
}

// Sympla: a casa cola a chave da conta Sympla dela e as festas publicadas lá aparecem sozinhas nos
// Eventos do Realyz (vitrine; o ingresso é comprado na Sympla). A chave fica cifrada no servidor e só
// serve para ler as festas: nem o Realyz nem a equipe veem quem comprou.
const dataHora = (ms) => (ms ? new Date(ms).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '');
function LigarSympla({ onMudou }) {
  const [st, setSt] = useState(null);
  const [aberto, setAberto] = useState(false);
  const [chave, setChave] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api('GET', '/empresa/sympla').then(setSt).catch(() => setSt(null));
  }, []);
  if (!st) return null;
  const ligar = async () => {
    if (chave.trim().length < 20) return Alert.alert('Chave da Sympla', 'Cole a chave inteira, copiada da Sympla (Minha Conta › Integrações).');
    setBusy(true);
    try {
      const r = await api('POST', '/empresa/sympla', { token: chave.trim() });
      setSt(r);
      setChave('');
      setAberto(false);
      onMudou();
      Alert.alert('Sympla ligada ✅', r.eventos ? `${r.eventos} festa${r.eventos > 1 ? 's' : ''} da sua conta já aparece${r.eventos > 1 ? 'm' : ''} em Eventos.` : 'Quando você publicar festas na Sympla, elas aparecem sozinhas em Eventos.');
    } catch (e) {
      Alert.alert('Não ligou', e.message);
    } finally {
      setBusy(false);
    }
  };
  const atualizar = () =>
    api('POST', '/empresa/sympla/atualizar')
      .then((r) => (setSt(r), onMudou()))
      .catch((e) => Alert.alert('Sympla', e.message));
  const desligar = () =>
    Alert.alert('Desligar a Sympla?', 'As festas da Sympla saem dos Eventos do Realyz e a chave é apagada daqui.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Desligar', style: 'destructive', onPress: () => api('DELETE', '/empresa/sympla').then((r) => (setSt(r), onMudou())).catch((e) => Alert.alert('Sympla', e.message)) },
    ]);
  const passo = (n, t) => (
    <Row style={{ alignItems: 'flex-start', marginTop: 6 }}>
      <Text style={{ width: 20, color: colors.primaryDark, fontWeight: '800' }}>{n}.</Text>
      <Text style={{ flex: 1, color: colors.text, fontSize: 13.5, lineHeight: 19 }}>{t}</Text>
    </Row>
  );
  return (
    <View style={{ marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
      <Text style={{ fontWeight: '800', color: colors.text, fontSize: 15 }}>Já vende na Sympla?</Text>
      {st.ligada ? (
        <>
          <Text style={{ color: colors.success, fontWeight: '700', marginTop: 4 }}>✓ Conta Sympla ligada · {st.eventos} festa{st.eventos === 1 ? '' : 's'} em Eventos</Text>
          {st.ultimaLeitura ? <Text style={{ color: colors.muted, fontSize: 12 }}>Última leitura: {dataHora(st.ultimaLeitura)} (lemos de novo a cada 30 min)</Text> : null}
          {st.erro ? <Text style={{ color: colors.danger || '#C0392B', fontSize: 12.5, marginTop: 4 }}>{st.erro}</Text> : null}
          <Row style={{ marginTop: 8 }}>
            <Button small title="Ler agora" onPress={atualizar} style={{ marginRight: 8 }} />
            <Button small title="Trocar chave" onPress={() => setAberto(!aberto)} style={{ marginRight: 8 }} />
            <Button small title="Desligar" onPress={desligar} />
          </Row>
        </>
      ) : (
        <>
          <Text style={{ color: colors.muted, fontSize: 13, marginTop: 4, lineHeight: 18 }}>
            Ligue a sua conta e as festas que você publica na Sympla aparecem sozinhas nos Eventos do Realyz, com o botão para comprar o ingresso na Sympla.
          </Text>
          {!aberto ? <Button small title="Ligar minha conta Sympla" onPress={() => setAberto(true)} style={{ marginTop: 8, alignSelf: 'flex-start' }} /> : null}
        </>
      )}
      {aberto ? (
        <View style={{ marginTop: 8 }}>
          {passo(1, 'Entre na sua conta da Sympla pelo computador.')}
          {passo(2, 'Vá em Minha Conta › Integrações e gere a chave (token) de acesso.')}
          {passo(3, 'Copie a chave e cole aqui embaixo.')}
          <Input placeholder="Cole aqui a chave da Sympla" value={chave} onChangeText={setChave} autoCapitalize="none" autoCorrect={false} secureTextEntry style={{ marginTop: 8 }} />
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 6, lineHeight: 17 }}>
            A chave fica guardada com criptografia no servidor do Realyz e só é usada para ler as suas festas publicadas. Ninguém do Realyz vê quem comprou. Para cortar a ligação, toque em Desligar ou gere outra chave na Sympla.
          </Text>
          <Button title={busy ? 'Conferindo na Sympla…' : 'Ligar'} onPress={ligar} disabled={busy} style={{ marginTop: 8 }} />
        </View>
      ) : null}
      <Text style={{ color: colors.muted, fontSize: 12, marginTop: 10, lineHeight: 17 }}>
        Dica: vendendo pelo Realyz, a entrada é só de cliente verificado por rosto, o ingresso não pode ser falsificado e a festa ganha destaque no app.
      </Text>
    </View>
  );
}
