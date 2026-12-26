import AnuncioLugar from './AnuncioLugar';
// Painel do prestador: chamados de clientes de verdade, pelo servidor do Realyz.
// 1. Cadastro: tipo de serviço, o que faz, preço e taxa de visita (o prestador define).
// 2. Ficar disponível: o app manda a posição do GPS e o prestador aparece para quem está perto.
// 3. Chamados: aceitar, recusar ou "agenda cheia · sugerir outro dia", a caminho, chegou, concluído.
//    Recusas seguidas (a partir da 2ª) descem um degrau na busca; cada serviço concluído sobe um.
// 4. Rede de Parceiros Realyz: 10% entre prestadores e empresas da rede (com plano pago e ativo).
// Aceitar e concluir pedem a confirmação do rosto quando o servidor exige.
import React, { useCallback, useEffect, useState } from 'react';
import { View, Alert, TouchableOpacity, StyleSheet, Linking } from 'react-native';
import { EMISSOR_NACIONAL_URL, validarNota } from '../notaServico';
import { useNotaAutomatica, AtivarNotaSheet, EmitirNota } from './NotaAutomatica';
import { Text, TextInput } from '../responsive';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../store';
import { api, connectEvents } from '../api';
import { getDevicePoint } from '../geo';
import { colors, brl } from '../theme';
import { Card, Row, Button, Badge, Input, Chip } from './ui';
import FaceCheck from './FaceCheck';
import { speakSoft } from '../voice';
import { RelatorioPrestador } from './RelatorioServico';
import { precisaRelatorio } from '../relatorioServico';
import { profConfig, buscarProfissoes, profissaoPorKey, infoProfissao } from '../providerSegments';
import ProfissaoBusca, { FuncoesTags, ProfissaoInfo, MeiGuia } from './ProfissaoBusca';
import { conectado, carregarCarteira, carregarDescontoPrestador } from '../serverShop';
import { rolesDoServidor } from '../serverAuth';
import { encerrarPerfil, pegarTrocaDeProfissao, aoPedirTroca } from '../trabalhoApp';
import { aCada } from '../ritmo';

const NEXT = { Solicitado: 'Aceito', Aceito: 'A caminho', 'A caminho': 'Chegou', Chegou: 'Concluído' };
const LABEL = { Aceito: 'Aceitar', 'A caminho': 'Estou a caminho', Chegou: 'Cheguei', Concluído: 'Serviço concluído' };
const toNum = (t) => Number(String(t || '').replace(/[^\d,.]/g, '').replace(/\./g, '').replace(',', '.')) || 0;

export default function ServerProviderPanel() {
  const { state, dispatch } = useStore();
  const me = state.user && state.user.serverId;
  const on = conectado(state);
  const [perfil, setPerfil] = useState(undefined); // undefined = carregando; null = ainda não cadastrado
  const [calls, setCalls] = useState([]);
  const [outroDe, setOutroDe] = useState(null); // chamado em que está sugerindo outro dia
  const [outroTxt, setOutroTxt] = useState('');
  const [face, setFace] = useState(null);
  // A profissão principal vem do perfil (escolhida no cadastro); as outras só pelo botão "Adicionar outra profissão".
  const profDoPerfil = () => {
    const soc = state.myProfile && state.myProfile.social;
    if (soc && soc.prof) return soc.prof;
    const m = buscarProfissoes((state.myProfile && state.myProfile.profession) || '', 1)[0];
    return m ? m.key : null;
  };
  const novoForm = () => {
    const service = profDoPerfil();
    const c = profConfig(service);
    return { service, outros: [], functions: [], novaFuncao: '', price: '', priceUnit: c.units[0], visitFee: '', visitFeeFiel: '', vehicle: '' };
  };
  const [form, setForm] = useState(novoForm);
  const [addOutra, setAddOutra] = useState(false);
  const [trocando, setTrocando] = useState(false);
  const [mei, setMei] = useState(false);
  // O perfil carregou depois: a profissão dele entra sozinha no cadastro.
  useEffect(() => {
    if (form.service || perfil) return;
    const k = profDoPerfil();
    if (k) setForm((f) => ({ ...f, service: k, priceUnit: profConfig(k).units[0] }));
  }, [state.myProfile && state.myProfile.social, state.myProfile && state.myProfile.profession, perfil]);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    if (!me) return;
    api('GET', `/providers/${me}`).then(setPerfil).catch((e) => setPerfil(e.status === 404 ? null : undefined));
    api('GET', '/calls').then((l) => setCalls(l.filter((c) => c.providerId === me))).catch(() => {});
  }, [me]);
  useEffect(() => {
    if (!on) return;
    load();
    const t = aCada(load, 30000);
    const stop = connectEvents((e) => {
      if (e.type === 'relatorio') {
        load();
        const d = e.data || {};
        if (d.status === 'ajuste') Alert.alert('Ajuste no relatório', `O cliente pediu: ${d.motivo || 'confira o relatório'}. Corrija e reenvie.`);
        if (d.status === 'aprovado' && d.distancia) Alert.alert('Relatório aprovado ✅', 'O cliente mandou o QR Code pela conversa. Toque em Concluir serviço para finalizar.');
        return;
      }
      if (e.type !== 'call') return;
      load();
      const d = e.data || {};
      // Próxima corrida: o passageiro está perto do destino da corrida atual. Pela voz, sem mexer no celular.
      if (d.status === 'Solicitado' && d.providerId === me && d.proxima) {
        speakSoft(`Próxima corrida: ${String(d.client || '').split(' ')[0]} está perto do seu destino. Aceite quando parar o carro.`);
        Alert.alert('Próxima corrida 🚗', `${d.client} está perto do destino da sua corrida atual${d.destino ? ` e vai para ${d.destino}` : ''}. Chega até ele em uns ${d.proxima.etaMin} min. Aceite com o carro parado.`);
      } else if (d.status === 'Solicitado' && d.providerId === me) Alert.alert('Novo chamado! 🔔', `${d.client} pediu ${d.service}${d.problem ? `: ${d.problem}` : ''}.`);
    });
    return () => {
      t.parar();
      stop();
    };
  }, [on, me]);

  const editar = (trocar = false) => {
    const din = (v) => (v ? String(v).replace('.', ',') : '');
    setForm({ service: perfil.service, outros: perfil.outros || [], functions: perfil.functions || [], novaFuncao: '', price: String(perfil.price).replace('.', ','), priceUnit: perfil.priceUnit, visitFee: din(perfil.visitFee), visitFeeFiel: din(perfil.visitFeeFiel), vehicle: perfil.vehicle || '' });
    setTrocando(trocar);
    setAddOutra(false);
    setEditing(true);
  };
  // Veio do Perfil › Perfil de trabalho › Trocar profissão: já abre na escolha.
  useEffect(() => {
    if (!perfil) return undefined;
    const abrir = () => pegarTrocaDeProfissao() && editar(true);
    abrir();
    return aoPedirTroca(abrir);
  }, [perfil]);

  if (!on) return null;

  const salvar = async () => {
    if (!form.service) return Alert.alert('Sua profissão', 'Digite e escolha a sua profissão.');
    const functions = form.functions;
    if (!functions.length) return Alert.alert('O que você faz?', 'Toque nas sugestões ou escreva o que você faz.');
    // Em branco = a combinar (preço que só sai depois de ver o serviço). Motorista e motoboy seguem a tarifa.
    if (!toNum(form.price) && /motorista|motoboy/.test(form.service)) return Alert.alert('Seu preço', 'Informe quanto você cobra.');
    setBusy(true);
    try {
      const p = await api('PUT', '/providers/me', {
        service: form.service, outros: form.outros, functions, price: toNum(form.price) || 0, priceUnit: form.priceUnit,
        visitFee: form.visitFee ? toNum(form.visitFee) : undefined, vehicle: form.vehicle || undefined,
        // Cliente fiel (opcional): visita mais barata para quem volta pelo Realyz.
        visitFeeFiel: form.visitFeeFiel ? toNum(form.visitFeeFiel) : null,
      });
      setPerfil(p);
      setEditing(false);
      // Primeiro cadastro (ex.: empresa que passou a prestar serviço): o perfil de prestador entra no
      // botão de troca na hora, sem sair da conta.
      api('GET', '/me')
        .then((me) => dispatch({ type: 'SET_USER_ROLES', roles: rolesDoServidor(me.user), trabalho: me.user.trabalho || [] }))
        .catch(() => {});
    } catch (e) {
      Alert.alert('Cadastro não salvo', e.message);
    } finally {
      setBusy(false);
    }
  };

  const disponivel = async (quer) => {
    setBusy(true);
    try {
      const pt = await getDevicePoint();
      if (!pt) return Alert.alert('Ligue a localização', 'Para aparecer para quem está perto, o Realyz precisa do seu GPS.');
      await api('POST', '/providers/me/location', { lat: pt.lat, lng: pt.lon, available: quer });
      load();
    } catch (e) {
      if (e.code === 'verificacao_periodica') return setFace({ purpose: 'periodica', then: () => disponivel(quer) });
      Alert.alert('Não deu certo', e.message);
    } finally {
      setBusy(false);
    }
  };

  const mudar = async (c, status) => {
    try {
      await api('PATCH', `/calls/${c.id}`, { status });
      load();
      carregarCarteira(dispatch).catch(() => {});
    } catch (e) {
      if (e.code === 'verificacao_facial') return setFace({ purpose: status === 'Aceito' ? 'aceite' : 'finalizacao', refId: c.id, then: () => mudar(c, status) });
      Alert.alert('Chamado não atualizado', e.message);
    }
  };

  // Agenda cheia: em vez de recusar, sugere outro dia (não conta como recusa).
  const sugerirOutroDia = async (c) => {
    if (outroTxt.trim().length < 3) return Alert.alert('Outro dia', 'Escreva o dia e o horário, por exemplo: Sexta às 14h.');
    try {
      const call = await api('POST', `/calls/${c.id}/outro-dia`, { quando: outroTxt.trim() });
      setCalls((l) => l.map((x) => (x.id === call.id ? call : x)));
      setOutroDe(null);
      setOutroTxt('');
      Alert.alert('Sugestão enviada', 'O cliente vai responder. Quando ele aceitar, é só confirmar o chamado.');
    } catch (e) {
      Alert.alert('Não deu para sugerir', e.message);
    }
  };
  const recusar = (c) =>
    Alert.alert('Recusar o chamado?', 'A partir da 2ª recusa seguida, você desce um degrau na lista de próximos (cada serviço concluído sobe um). Se for agenda cheia, sugira outro dia: não conta como recusa.', [
      { text: 'Voltar', style: 'cancel' },
      { text: 'Sugerir outro dia', onPress: () => setOutroDe(c.id) },
      { text: 'Recusar', style: 'destructive', onPress: () => mudar(c, 'Recusado') },
    ]);

  const abertos = calls.filter((c) => !['Concluído', 'Recusado', 'Cancelado'].includes(c.status));
  // O formulário segue a profissão: só as cobranças e os campos dela.
  const cfg = profConfig(form.service);
  const prof = form.service ? infoProfissao(form.service) : null;
  const escolherProf = (p) => {
    if (!p || !p.key) return setForm({ ...form, service: null });
    const c = profConfig(p.key);
    setTrocando(false);
    // Profissão nova: o que faz e os preços da antiga não valem mais.
    if (p.key !== form.service) return setForm({ ...novoForm(), service: p.key, outros: form.outros.filter((x) => x !== p.key), priceUnit: c.units[0] });
    setForm({ ...form, service: p.key, outros: form.outros.filter((x) => x !== p.key), priceUnit: c.units.includes(form.priceUnit) ? form.priceUnit : c.units[0], visitFee: c.visit ? form.visitFee : '', vehicle: c.vehicle ? form.vehicle : '' });
  };

  return (
    <Card>
      <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
        <Text style={{ fontWeight: '800', color: colors.text, fontSize: 16 }}>🔔 Chamados do Realyz</Text>
        <TouchableOpacity onPress={load} accessibilityLabel="Atualizar chamados">
          <Text style={{ color: colors.primaryDark, fontWeight: '700' }}>Atualizar</Text>
        </TouchableOpacity>
      </Row>

      {perfil === null || editing ? (
        <View>
          <Text style={{ color: colors.muted, marginBottom: 10 }}>
            {perfil === null ? 'Complete seu cadastro de prestador para receber chamados de clientes de verdade.' : 'Atualize seu cadastro.'}
          </Text>

          <Text style={ps.h}>Sua profissão</Text>
          {prof && !trocando ? (
            <View style={ps.prof}>
              <Text style={{ fontSize: 26 }}>{prof.icon || '🧰'}</Text>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={ps.profNome} numberOfLines={1}>{prof.label}</Text>
                <Text style={ps.small} numberOfLines={1}>{perfil ? prof.group : `Do seu perfil · ${prof.group}`}</Text>
              </View>
              <TouchableOpacity onPress={() => setTrocando(true)} accessibilityLabel="Trocar profissão" style={{ padding: 6 }}>
                <Text style={ps.link}>Trocar</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <ProfissaoBusca value={null} onPick={escolherProf} autoFocus={trocando} />
          )}
          {editing ? (
            <TouchableOpacity onPress={() => (setTrocando(false), setEditing(false))} style={{ paddingVertical: 8 }} accessibilityLabel="Cancelar e voltar">
              <Text style={ps.link}>Cancelar</Text>
            </TouchableOpacity>
          ) : null}
          {prof && !trocando ? <ProfissaoInfo profKey={form.service} onMei={() => setMei(true)} /> : null}
          <MeiGuia visible={mei} onClose={() => setMei(false)} profKey={form.service} />

          {form.outros.map((k) => {
            const o = infoProfissao(k);
            return o ? (
              <View key={k} style={[ps.prof, ps.outra]}>
                <Text style={{ fontSize: 20 }}>{o.icon || '🧰'}</Text>
                <Text style={[ps.profNome, { flex: 1, marginLeft: 10, fontSize: 14 }]} numberOfLines={1}>{o.label}</Text>
                <TouchableOpacity onPress={() => setForm({ ...form, outros: form.outros.filter((x) => x !== k) })} accessibilityLabel={`Tirar ${o.label}`} style={{ padding: 4 }}>
                  <Ionicons name="close" size={18} color={colors.muted} />
                </TouchableOpacity>
              </View>
            ) : null;
          })}
          {addOutra ? (
            <View style={{ marginTop: 8 }}>
              <ProfissaoBusca
                value={null}
                autoFocus
                placeholder="Digite a outra profissão"
                onPick={(p) => {
                  setAddOutra(false);
                  if (p && p.key && p.key !== form.service && !form.outros.includes(p.key)) setForm({ ...form, outros: [...form.outros, p.key].slice(0, 4) });
                }}
              />
            </View>
          ) : prof && form.outros.length < 4 ? (
            <TouchableOpacity onPress={() => setAddOutra(true)} style={ps.add} accessibilityLabel="Adicionar outra profissão">
              <Ionicons name="add-circle-outline" size={18} color={colors.primary} />
              <Text style={[ps.link, { marginLeft: 6 }]}>Adicionar outra profissão</Text>
            </TouchableOpacity>
          ) : null}

          {prof ? (
            <>
              <Text style={ps.h}>O que você faz</Text>
              <FuncoesTags keys={[form.service, ...form.outros]} value={form.functions} onChange={(functions) => setForm({ ...form, functions })} />

              <Text style={ps.h}>Quanto você cobra</Text>
              <View style={ps.wrap}>
                {cfg.units.map((u) => {
                  const on = form.priceUnit === u;
                  return (
                    <TouchableOpacity key={u} onPress={() => setForm({ ...form, priceUnit: u })} style={[ps.unit, on && ps.unitOn]} accessibilityLabel={`por ${u}`}>
                      <Text numberOfLines={1} style={[ps.unitText, on && { color: colors.onPrimary }]}>por {u}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <Row style={{ marginTop: 4 }}>
                <Input style={{ flex: 1, marginRight: cfg.visit ? 8 : 0 }} placeholder={cfg.price} keyboardType="decimal-pad" value={form.price} onChangeText={(v) => setForm({ ...form, price: v })} />
                {cfg.visit ? <Input style={{ flex: 1 }} placeholder="Taxa de visita (R$)" keyboardType="decimal-pad" value={form.visitFee} onChangeText={(v) => setForm({ ...form, visitFee: v })} /> : null}
              </Row>
              {cfg.visit ? (
                <View style={{ marginTop: 8 }}>
                  <Input placeholder="Visita para cliente fiel (R$) · opcional" keyboardType="decimal-pad" value={form.visitFeeFiel} onChangeText={(v) => setForm({ ...form, visitFeeFiel: v })} />
                  <Text style={{ color: colors.muted, fontSize: 11.5, marginTop: 3 }}>Quem já fez serviço com você pelo Realyz paga este valor na visita. A taxa do Realyz continua sobre a visita normal.</Text>
                </View>
              ) : null}
              {cfg.vehicle ? <Input style={{ marginTop: 8 }} placeholder="Seu veículo (modelo, cor, placa, cadeirinha…)" value={form.vehicle} onChangeText={(v) => setForm({ ...form, vehicle: v })} /> : null}
              {cfg.note ? <Text style={[ps.small, { marginTop: 8 }]}>{cfg.note}</Text> : null}
              {cfg.visit ? <Text style={[ps.small, { marginTop: 8 }]}>A taxa de visita é sua: o cliente paga ao pedir, fica retida e é liberada quando ele confirma a visita. O Realyz fica com 15% dela.</Text> : null}

              {/* Como o cliente vai ver. */}
              <View style={ps.preview}>
                <Text style={ps.previewKicker}>COMO O CLIENTE VÊ VOCÊ</Text>
                <Text style={ps.profNome} numberOfLines={1}>{prof.icon} {prof.label}{form.outros.length ? ` + ${form.outros.length}` : ''}</Text>
                <Text style={ps.small} numberOfLines={2}>{form.functions.length ? form.functions.slice(0, 4).join(' · ') : 'Marque o que você faz'}</Text>
                <Text style={[ps.profNome, { color: colors.primaryDark, fontSize: 14, marginTop: 4 }]}>{toNum(form.price) ? `${brl(toNum(form.price))} por ${form.priceUnit}` : 'A combinar (preço depois de ver o serviço)'}</Text>
              </View>
              <Button title={busy ? 'Salvando…' : 'Salvar cadastro'} onPress={salvar} disabled={busy} style={{ marginTop: 12 }} />
            </>
          ) : null}
        </View>
      ) : perfil ? (
        <View>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ color: colors.text, flex: 1 }} numberOfLines={2}>
              {perfil.service} · {perfil.price ? `${brl(perfil.price)} por ${perfil.priceUnit}` : (perfil.visitFee ? 'a combinar na visita' : 'a combinar no orçamento')}{perfil.visitFee ? ` · visita ${brl(perfil.visitFee)}` : ''}{perfil.visitFeeFiel ? ` · cliente fiel ${brl(perfil.visitFeeFiel)}` : ''}
            </Text>
            <TouchableOpacity onPress={() => editar()} accessibilityLabel="Editar o cadastro">
              <Text style={{ color: colors.primaryDark, fontWeight: '700' }}>Editar</Text>
            </TouchableOpacity>
          </Row>
          <Button
            title={busy ? 'Aguarde…' : perfil.available ? 'Disponível agora: toque para pausar' : 'Ficar disponível (liga o GPS)'}
            variant={perfil.available ? 'light' : 'primary'}
            onPress={() => disponivel(!perfil.available)}
            disabled={busy}
            style={{ marginTop: 10 }}
          />
          {perfil.available ? <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>Abra o app de tempos em tempos para manter sua posição atualizada.</Text> : null}
          {/* Mudou de profissão ou não quer mais prestar serviço. */}
          <Row style={{ justifyContent: 'space-around', marginTop: 12 }}>
            <TouchableOpacity onPress={() => editar(true)} style={{ padding: 8 }} accessibilityLabel="Trocar de profissão">
              <Text style={{ color: colors.primaryDark, fontWeight: '700' }}>Trocar profissão</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => encerrarPerfil('prestador', 'prestador de serviço', dispatch, load)} style={{ padding: 8 }} accessibilityLabel="Encerrar o perfil de prestador">
              <Text style={{ color: colors.danger, fontWeight: '700' }}>Encerrar perfil</Text>
            </TouchableOpacity>
          </Row>
        </View>
      ) : (
        <Text style={{ color: colors.muted }}>Carregando…</Text>
      )}

      {perfil ? <RedeParceiros /> : null}
      {perfil ? <NotaAutomaticaCartao /> : null}
      {perfil ? <AnuncioLugar lugar="prestador" /> : null}
      {calls.length ? <Text style={{ fontWeight: '700', color: colors.text, marginTop: 14 }}>{abertos.length ? `${abertos.length} em andamento` : 'Últimos chamados'}</Text> : null}
      {calls.slice(0, 15).map((c) => (
        <View key={c.id} style={{ paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.border, marginTop: 6 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text numberOfLines={1} style={{ fontWeight: '700', color: colors.text, flex: 1 }}>{c.client}</Text>
            <Badge label={c.status} color={['Recusado', 'Cancelado'].includes(c.status) ? colors.danger : c.status === 'Concluído' ? colors.success : colors.primary} />
          </Row>
          <Text style={{ color: colors.muted, fontSize: 12.5 }} numberOfLines={3}>
            {[c.problem, c.address, c.destino ? `→ ${c.destino}` : null, c.when].filter(Boolean).join(' · ') || c.service}
          </Text>
          {c.proxima && !['Concluído', 'Recusado', 'Cancelado'].includes(c.status) ? (
            <Text style={{ color: colors.primaryDark, fontSize: 12.5, fontWeight: '700', marginTop: 2 }}>🚗 Próxima corrida · embarque perto do seu destino atual (~{c.proxima.etaMin} min)</Text>
          ) : null}
          {c.visitFee ? (
            <Text style={{ color: colors.text, fontSize: 12.5, marginTop: 2 }}>
              Taxa de visita {brl(c.visitFee)} ({c.visitState === 'liberada' ? 'liberada para você' : c.visitState === 'devolvida' ? 'devolvida ao cliente' : 'retida até o cliente confirmar a visita'})
            </Text>
          ) : null}
          {c.status === 'Concluído' ? <NotaServico c={c} onSaved={(call) => { setCalls((l) => l.map((x) => (x.id === call.id ? call : x))); carregarDescontoPrestador(dispatch).catch(() => {}); }} /> : null}
          {precisaRelatorio(c) ? <RelatorioPrestador call={c} onChange={load} /> : null}
          {NEXT[c.status] && !(NEXT[c.status] === 'Concluído' && precisaRelatorio(c)) ? (
            <Row style={{ marginTop: 6 }}>
              <Button small title={LABEL[NEXT[c.status]]} onPress={() => mudar(c, NEXT[c.status])} />
              {c.status === 'Solicitado' ? (
                <>
                  <View style={{ width: 8 }} />
                  <Button small variant="light" title="Recusar" onPress={() => recusar(c)} />
                </>
              ) : null}
            </Row>
          ) : null}
          {c.status === 'Solicitado' && c.outroDia ? <Text style={{ color: colors.primaryDark, fontSize: 12.5, fontWeight: '700', marginTop: 4 }}>📅 Você sugeriu: {c.outroDia}. Aguardando o cliente.</Text> : null}
          {c.status === 'Solicitado' && !c.outroDia ? (
            outroDe === c.id ? (
              <View style={{ marginTop: 6 }}>
                <TextInput value={outroTxt} onChangeText={setOutroTxt} placeholder="Dia e horário (ex.: Sexta às 14h)" placeholderTextColor={colors.muted} maxLength={60} style={{ backgroundColor: colors.card, borderRadius: 10, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 10, paddingVertical: 8, color: colors.text }} />
                <Row style={{ marginTop: 6 }}>
                  <Button small title="Enviar sugestão" onPress={() => sugerirOutroDia(c)} />
                  <View style={{ width: 8 }} />
                  <Button small variant="light" title="Cancelar" onPress={() => setOutroDe(null)} />
                </Row>
              </View>
            ) : (
              <TouchableOpacity onPress={() => setOutroDe(c.id)} style={{ marginTop: 6, minHeight: 32, justifyContent: 'center' }} accessibilityRole="button">
                <Text style={{ color: colors.primaryDark, fontWeight: '700', fontSize: 12.5 }}>📅 Agenda cheia · sugerir outro dia</Text>
              </TouchableOpacity>
            )
          ) : null}
        </View>
      ))}
      <FaceCheck
        visible={!!face}
        purpose={face && face.purpose}
        refId={face && face.refId}
        title="Confirme seu rosto"
        onDone={(ok) => {
          const f = face;
          setFace(null);
          if (ok && f && f.then) f.then();
        }}
        onClose={() => setFace(null)}
      />
    </Card>
  );
}

// Rede de Parceiros Realyz (prestador): dá 10% para prestadores e empresas da rede e ganha 10% com eles
// (outros prestadores, corridas, entregas e lojas parceiras), sempre pagando pelo Realyz. Vale com o
// plano pago e ativo (serviço concluído nos últimos 30 dias). Também mostra os degraus na busca.
// Cartão no painel: ativar a nota automática do MEI antes do primeiro serviço.
function NotaAutomaticaCartao() {
  const [info, setInfo] = useNotaAutomatica();
  const [open, setOpen] = useState(false);
  if (!info) return null;
  const pronta = !!info.pronta;
  return (
    <View style={{ marginTop: 10, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff' }}>
      <Row>
        <Text style={{ color: colors.text, fontWeight: '800', fontSize: 14, flex: 1 }}>🧾 Nota automática do MEI</Text>
        <Badge label={pronta ? (info.disponivel ? 'Ativa' : 'Pronta') : 'Desligada'} color={pronta ? colors.success : colors.muted} />
      </Row>
      <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4, lineHeight: 17 }}>
        {pronta
          ? info.disponivel ? 'O Realyz emite a nota de cada serviço concluído no seu MEI. Você só toca em "Emitir nota".' : 'Tudo pronto do seu lado. O botão "Emitir nota" aparece assim que o Realyz ligar a emissão.'
          : 'Dê uma procuração ao Realyz no e-CAC (uma vez só) e a nota de cada serviço sai pelo app, sem entrar no Emissor Nacional.'}
      </Text>
      <Button small variant="light" title={pronta ? 'Ver ou alterar' : 'Ativar'} style={{ marginTop: 8, alignSelf: 'flex-start' }} onPress={() => setOpen(true)} />
      {open ? <AtivarNotaSheet open={open} info={info} onClose={() => setOpen(false)} onSaved={setInfo} /> : null}
    </View>
  );
}

function RedeParceiros() {
  const [st, setSt] = useState(null);
  const load = () => api('GET', '/providers/me/rede').then(setSt).catch(() => setSt(null));
  useEffect(() => {
    load();
  }, []);
  if (!st) return null;
  const salvar = async (ligar, aceiteRegra) => {
    try {
      await api('PUT', '/providers/me/rede', { ligar, ...(aceiteRegra ? { aceiteRegra: true } : {}) });
      load();
    } catch (e) {
      Alert.alert('Não foi possível mudar', e.message);
    }
  };
  const entrar = () =>
    Alert.alert(
      'Rede de Parceiros Realyz',
      'Regra da rede:\n\n• Você dá 10% de desconto para prestadores e empresas da rede, já no valor da visita, da corrida ou do serviço pago pelo Realyz.\n• Você ganha 10% com eles: outros prestadores, corridas, entregas e compras nas lojas parceiras (já no pedido e na nota).\n• Vale com o plano pago em dia e trabalhando: pelo menos 1 serviço concluído pelo Realyz nos últimos 30 dias.\n• O desconto sai da parte de quem vende. A taxa do Realyz continua sobre o valor cheio.\n• Você usa até R$ 100 de desconto por mês.\n• Pode sair quando quiser.',
      [{ text: 'Voltar', style: 'cancel' }, { text: 'Aceito a regra', onPress: () => salvar(true, true) }],
    );
  const falta = !st.ligado ? null : !st.planoPago ? 'Falta o plano pago (Realyz ou Pro) para valer.' : !st.ativo ? 'Falta concluir um serviço pelo Realyz (nos últimos 30 dias) para valer.' : null;
  return (
    <View style={{ paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.border, marginTop: 10 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={{ fontWeight: '800', color: colors.text, flex: 1 }}>🤝 Rede de Parceiros Realyz</Text>
        <Badge label={st.vale ? 'Valendo · 10%' : st.ligado ? 'Ligado' : 'Fora da rede'} color={st.vale ? colors.success : st.ligado ? colors.primary : colors.muted} />
      </Row>
      <Text style={{ color: colors.muted, fontSize: 12.5, marginTop: 2 }}>
        Dê 10% e ganhe 10% com prestadores, motoboys, motoristas e lojas da rede, pagando pelo Realyz.
      </Text>
      {falta ? <Text style={{ color: colors.primaryDark, fontSize: 12.5, fontWeight: '700', marginTop: 4 }}>{falta}</Text> : null}
      {st.vale ? <Text style={{ color: colors.text, fontSize: 12.5, marginTop: 4 }}>Desconto que você ainda usa este mês: {brl(st.restanteCents / 100)} de {brl(st.limiteCents / 100)}</Text> : null}
      {st.degraus ? <Text style={{ color: colors.danger, fontSize: 12.5, marginTop: 4 }}>Você está {st.degraus} {st.degraus === 1 ? 'degrau' : 'degraus'} abaixo na lista de próximos por recusas seguidas. Cada serviço concluído sobe um.</Text> : null}
      <Row style={{ marginTop: 8 }}>
        {st.ligado ? <Button small variant="light" title="Sair da rede" onPress={() => salvar(false)} /> : <Button small title="Entrar na rede (10%)" onPress={entrar} />}
      </Row>
    </View>
  );
}

// Nota de serviço do serviço concluído. Com a nota automática ligada, o Realyz emite a NFS-e no MEI do
// prestador ("Emitir nota"). Sem ela, o prestador emite no Emissor Nacional e registra a chave aqui.
// Bônus: selo "Nota emitida", 1 h no topo da lista de próximos e desconto nas lojas parceiras
// (5% a 10%, até R$ 100 por mês) por 90 dias.
function NotaServico({ c, onSaved }) {
  const { dispatch } = useStore();
  const [chave, setChave] = useState('');
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useNotaAutomatica();
  const [ativar, setAtivar] = useState(false);
  const [manual, setManual] = useState(false);
  if (c.nota) return <Text style={{ color: colors.success, fontSize: 12.5, fontWeight: '700', marginTop: 4 }}>🧾 Nota de serviço registrada · bônus recebido</Text>;
  const salvar = async () => {
    if (!validarNota(chave).ok) return Alert.alert('Nota não reconhecida', 'Digite a chave de acesso da NFS-e (50 números) ou o número da nota.');
    setBusy(true);
    try {
      const r = await api('POST', `/calls/${c.id}/nota`, { chave });
      onSaved(r.call);
      dispatch({ type: 'NOTA_PONTOS' });
      Alert.alert('Nota registrada 🧾', `Selo "Nota emitida", 1 h no topo da lista de próximos, 150 pontos e desconto nas lojas parceiras (até ${brl(r.desconto ? r.desconto.limiteMesCents / 100 : 100)} por mês).`);
    } catch (e) {
      Alert.alert('Não foi possível registrar', e.message);
    } finally {
      setBusy(false);
    }
  };
  const automatica = !!(info && info.disponivel && info.pronta);
  return (
    <View style={{ marginTop: 6, padding: 10, borderRadius: 12, backgroundColor: colors.cardAlt }}>
      <Text style={{ color: colors.text, fontWeight: '800', fontSize: 13 }}>🧾 {automatica ? 'Emita a nota de serviço' : 'Registre a nota de serviço'}</Text>
      <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>Ganha selo, 1 h no topo da lista e desconto nas lojas parceiras (5% a 10%, até R$ 100 por mês).</Text>
      {automatica ? (
        <EmitirNota c={c} info={info} onDone={(r) => { onSaved(r.call); dispatch({ type: 'NOTA_PONTOS' }); }} />
      ) : info && !info.pronta ? (
        <TouchableOpacity onPress={() => setAtivar(true)} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }} accessibilityLabel="Ativar nota automática">
          <Ionicons name="flash-outline" size={15} color={colors.primaryDark} />
          <Text style={{ color: colors.primaryDark, fontWeight: '800', fontSize: 12.5, marginLeft: 4, flex: 1 }}>Ative a nota automática: o Realyz emite no seu MEI</Text>
        </TouchableOpacity>
      ) : null}
      {automatica && !manual ? (
        <TouchableOpacity onPress={() => setManual(true)} style={{ marginTop: 8 }}>
          <Text style={{ color: colors.muted, fontSize: 11.5 }}>Já emitiu por fora? Registrar a chave</Text>
        </TouchableOpacity>
      ) : (
        <>
          <TextInput value={chave} onChangeText={setChave} placeholder="Chave da NFS-e (50 posições) ou número da nota" placeholderTextColor={colors.muted} autoCapitalize="characters" autoCorrect={false} maxLength={60} style={{ backgroundColor: colors.card, borderRadius: 10, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 10, paddingVertical: 8, color: colors.text, marginTop: 6 }} />
          <Row style={{ marginTop: 6 }}>
            <Button small variant="light" title="Abrir o emissor" onPress={() => Linking.openURL(EMISSOR_NACIONAL_URL)} />
            <View style={{ width: 8 }} />
            <Button small title={busy ? 'Aguarde…' : 'Registrar nota'} disabled={busy || !chave.trim()} onPress={salvar} />
          </Row>
        </>
      )}
      {ativar ? <AtivarNotaSheet open={ativar} info={info} onClose={() => setAtivar(false)} onSaved={setInfo} /> : null}
    </View>
  );
}

const ps = StyleSheet.create({
  h: { color: colors.text, fontWeight: '800', fontSize: 15, marginTop: 14, marginBottom: 8 },
  small: { color: colors.muted, fontSize: 12.5 },
  link: { color: colors.primaryDark, fontWeight: '800' },
  prof: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 14, borderWidth: 1.5, borderColor: colors.primary, backgroundColor: '#FFFBEF' },
  outra: { marginTop: 8, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff', paddingVertical: 9 },
  profNome: { color: colors.text, fontWeight: '800', fontSize: 15 },
  add: { flexDirection: 'row', alignItems: 'center', marginTop: 10, paddingVertical: 4, alignSelf: 'flex-start' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  unit: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff', marginRight: 6, marginBottom: 6 },
  unitOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  unitText: { color: colors.text, fontWeight: '700', fontSize: 13 },
  preview: { marginTop: 14, padding: 12, borderRadius: 14, backgroundColor: colors.cardAlt },
  previewKicker: { color: colors.muted, fontSize: 10, fontWeight: '800', letterSpacing: 0.8, marginBottom: 4 },
});
