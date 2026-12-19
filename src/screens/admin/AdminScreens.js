import React, { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { serverOn, api } from '../../api';
import { videoStatus } from '../../video';
import { ProtecaoAdmin, PedidosPlanoAdmin } from '../../components/NativoIA';
import ContasTesteAdmin from '../../components/ContasTesteAdmin';
import AdminPioneiros from './AdminPioneiros';
import AdminVeiculos from './AdminVeiculos';
import AdminOrgaos, { AdminRetratacoes } from './AdminOrgaos';
import AdminInternet from './AdminInternet';
import CrescimentoAdmin from '../../components/CrescimentoAdmin';

// Caixa do Realyz (servidor): lucro que pode ir da conta Santander para a conta Nubank e o dinheiro
// dos usuários que precisa ficar no Santander. Aparece só para o administrador entrado no servidor.
function CaixaRealyz() {
  const [c, setC] = useState(null);
  useEffect(() => {
    if (!serverOn()) return;
    api('GET', '/admin/caixa').then(setC).catch(() => setC(null));
  }, []);
  if (!c) return null;
  const linha = (l, v, cor) => (
    <Row style={{ justifyContent: 'space-between', marginTop: 4 }}>
      <Text style={{ color: colors.muted }}>{l}</Text>
      <Text style={{ color: cor || colors.text, fontWeight: '800' }}>{brl(v)}</Text>
    </Row>
  );
  return (
    <Card>
      <Text style={{ fontWeight: '800', color: colors.text, fontSize: 16 }}>💰 Caixa do Realyz</Text>
      {linha('Lucro disponível (pode ir para o Nubank)', c.lucroDisponivel, colors.success)}
      {linha('Saldo dos usuários (fica no Santander)', c.saldoDosUsuarios)}
      {linha('Taxas de visita retidas', c.visitasRetidas)}
      {linha('Saques a pagar', c.saquesPendentes)}
      <Text style={{ color: colors.muted, fontSize: 12, marginTop: 8 }}>{c.orientacao}</Text>
    </Card>
  );
}

// GetNet (servidor): mostra se as chaves estão no .env e testa em qual ambiente elas funcionam.
// O teste só pede o "login" à GetNet: não cobra nada e nunca mostra as chaves.
function GetnetAdmin() {
  const { state } = useStore();
  const [g, setG] = useState(null);
  const [teste, setTeste] = useState(null);
  const [testando, setTestando] = useState(false);
  useEffect(() => {
    if (!serverOn()) return;
    api('GET', '/admin/getnet').then(setG).catch(() => setG(null));
  }, []);
  if (!g) return null;
  const testar = () => {
    if (state.user && state.user.readOnly) return Alert.alert('Acesso de analista', 'Só o administrador testa as chaves.');
    setTestando(true);
    api('POST', '/admin/getnet/testar')
      .then(setTeste)
      .catch((e) => Alert.alert('Não deu certo', (e && e.message) || 'Tente de novo.'))
      .finally(() => setTestando(false));
  };
  const ok = (v) => <Text style={{ color: v ? colors.success : '#C0392B', fontWeight: '800' }}>{v ? 'sim' : 'não'}</Text>;
  return (
    <Card>
      <Text style={{ fontWeight: '800', color: colors.text, fontSize: 16 }}>💳 GetNet</Text>
      <Row style={{ justifyContent: 'space-between', marginTop: 6 }}>
        <Text style={{ color: colors.muted }}>Chaves no servidor</Text>
        {ok(g.chaves)}
      </Row>
      <Row style={{ justifyContent: 'space-between', marginTop: 4 }}>
        <Text style={{ color: colors.muted }}>Seller ID</Text>
        {ok(g.sellerId)}
      </Row>
      <Row style={{ justifyContent: 'space-between', marginTop: 4 }}>
        <Text style={{ color: colors.muted }}>Pix pela GetNet</Text>
        <Text style={{ color: g.pixLigado ? colors.success : colors.muted, fontWeight: '800' }}>{g.pixLigado ? `ligado · ${g.ambienteNome}` : 'desligado'}</Text>
      </Row>
      {g.chaves ? <Button small title={testando ? 'Testando…' : 'Testar chaves GetNet'} disabled={testando} onPress={testar} style={{ marginTop: 10 }} /> : null}
      {teste ? (
        <>
          <Text style={{ color: teste.ok ? colors.success : '#C0392B', fontWeight: '800', marginTop: 10 }}>{teste.resumo}</Text>
          {teste.resultados.map((x) => (
            <Text key={x.api + x.ambiente} style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>
              {x.ok ? '✅' : '✖️'} API {x.api} · {x.ambienteNome}{x.ok ? '' : x.status ? ` (${x.status})` : ' (sem resposta)'}
            </Text>
          ))}
        </>
      ) : null}
      {!g.chaves || (g.faltando || []).length ? (
        <Text style={{ color: colors.muted, fontSize: 12, marginTop: 8 }}>
          {g.chaves ? `Falta no .env: ${(g.faltando || []).join('; ')}.` : 'Coloque GETNET_CLIENT_ID, GETNET_CLIENT_SECRET e GETNET_SELLER_ID no .env do servidor e reinicie.'} Ligar a GetNet não libera as compras (isso é COMPRAS_LIBERADAS).
        </Text>
      ) : null}
    </Card>
  );
}

// Primeira tele grátis (servidor): quanto o Realyz já pagou neste mês e quanto sobra do orçamento.
function TeleGratisAdmin() {
  const [t, setT] = useState(null);
  useEffect(() => {
    if (!serverOn()) return;
    api('GET', '/admin/tele-gratis').then(setT).catch(() => setT(null));
  }, []);
  if (!t) return null;
  const pct = t.orcamento ? Math.min(100, Math.round((t.gasto / t.orcamento) * 100)) : 0;
  return (
    <Card>
      <Text style={{ fontWeight: '800', color: colors.text, fontSize: 16 }}>🛵 Primeira tele grátis · {t.mes}</Text>
      <Row style={{ justifyContent: 'space-between', marginTop: 6 }}>
        <Text style={{ color: colors.muted }}>{t.pedidos} pedido{t.pedidos === 1 ? '' : 's'} · gasto do mês</Text>
        <Text style={{ color: colors.text, fontWeight: '800' }}>{brl(t.gasto)} de {brl(t.orcamento)}</Text>
      </Row>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.border, marginTop: 8, overflow: 'hidden' }}>
        <View style={{ width: `${pct}%`, height: 8, backgroundColor: t.pausada ? '#C0392B' : colors.primary }} />
      </View>
      <Text style={{ color: t.pausada ? '#C0392B' : colors.muted, fontSize: 12, marginTop: 6 }}>
        {t.pausada ? 'Orçamento do mês acabou: a promoção está pausada até o mês que vem.' : `Sobram ${brl(t.restante)}. Para mudar o orçamento: TELE_GRATIS_ORCAMENTO no .env do servidor.`}
      </Text>
    </Card>
  );
}

// Central de segurança (com o servidor no ar): lista os alertas abertos e atualiza sozinha.
const KIND_LABEL = { chave: 'Chave do motorista', coacao: 'Coação (resposta de segurança)', perigo: 'Em perigo agora', denuncia: 'Denúncia', emergencia: 'Emergência médica' };
// Usada pelo administrador (Geral) e pelos operadores da central 24 h (aba Central, papel "central").
export function CentralSeguranca() {
  const { state, dispatch } = useStore();
  const on = serverOn();
  const ehAdmin = !!(state.user && (state.user.roles || []).includes('admin') && !state.user.readOnly);
  const carregar = () => api('GET', '/central/alertas').then((r) => dispatch({ type: 'CENTRAL_LOAD', items: r.items })).catch(() => {});
  useEffect(() => {
    if (!on) return;
    carregar();
    // A cada 20 s também (além do aviso na hora pelo servidor), para nunca ficar alerta parado na tela.
    const t = setInterval(carregar, 20000);
    return () => clearInterval(t);
  }, [on]);
  if (!on) return null;
  const list = (state.centralAlerts || []).filter((x) => x.status === 'aberto' || x.status === 'em_acompanhamento');
  const act = (x, acao) =>
    state.user && state.user.readOnly
      ? Alert.alert('Acesso de analista', 'Atender ou marcar chamada falsa é só com a central.')
      : api('POST', `/central/alertas/${x.id}/${acao}`, {})
      .then((r) => (acao === 'assumir' ? carregar() : dispatch({ type: 'CENTRAL_SET', id: x.id, status: acao === 'falso' ? 'falso' : 'atendido' })))
      .catch((e) => Alert.alert('Não deu certo', (e && e.message) || 'Tente de novo.'));
  return (
    <Section title={`🛡️ Central de segurança${list.length ? ` (${list.length})` : ''}`}>
      {!list.length ? <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 8 }}>Nenhum alerta aberto agora.</Text> : null}
      {list.map((x) => (
        <Card key={x.id} style={{ borderColor: '#C0392B', borderWidth: 1.5 }}>
          <Text style={{ color: '#C0392B', fontWeight: '800' }}>{KIND_LABEL[x.kind] || x.tipo} · {x.protocolo}</Text>
          <Text style={{ color: colors.text, fontSize: 13, marginTop: 2 }}>{x.quem || 'Anônimo'}{x.what ? ` · ${x.what}` : ''}</Text>
          {x.texto ? <Text style={{ color: colors.text, fontSize: 13, marginTop: 2 }}>{x.texto}</Text> : null}
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>
            {x.local && x.local.endereco ? `🏠 ${x.local.endereco}` : x.local && x.local.lat != null ? `📍 ${x.local.lat.toFixed(5)}, ${x.local.lon.toFixed(5)}` : '📍 aguardando localização'}
            {x.avisado ? ' · profissional de plantão avisado' : ''}
            {(x.por || []).length ? ` · acompanhando: ${x.por.join(', ')}` : ''}
            {x.tratadoPor ? ` · central: ${x.tratadoPor}` : ''}
          </Text>
          <Row style={{ marginTop: 10 }}>
            {x.local && x.local.lat != null ? (
              <TouchableOpacity onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${x.local.lat},${x.local.lon}`).catch(() => {})} style={{ marginRight: 16 }}>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: colors.primaryDark, fontWeight: '700' }}>Mapa</Text>
              </TouchableOpacity>
            ) : null}
            {!x.tratadoPor ? (
              <TouchableOpacity onPress={() => act(x, 'assumir')} style={{ marginRight: 16 }}>
                <Text numberOfLines={1} style={{ color: colors.text, fontWeight: '800' }}>Assumir</Text>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity onPress={() => act(x, 'atendido')} style={{ marginRight: 16 }}>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: colors.success, fontWeight: '700' }}>Atendido</Text>
            </TouchableOpacity>
            {ehAdmin ? (
            <TouchableOpacity
              onPress={() =>
                Alert.alert('Chamada falsa?', 'Só quando a polícia ou a segurança confirmar. A conta é bloqueada e o saldo fica retido.', [
                  { text: 'Cancelar', style: 'cancel' },
                  { text: 'Confirmar', style: 'destructive', onPress: () => act(x, 'falso') },
                ])
              }
            >
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: colors.danger, fontWeight: '700' }}>Chamada falsa</Text>
            </TouchableOpacity>
            ) : null}
          </Row>
        </Card>
      ))}
    </Section>
  );
}

// Tela dos operadores da central 24 h (designados pelo administrador): só os alertas, em tempo real.
export function CentralScreen() {
  return (
    <Screen>
      <Title sub="Alertas de segurança e emergência em tempo real. Assuma o alerta, ligue para a polícia ou o SAMU se precisar e marque atendido.">Central 24 h</Title>
      <CentralSeguranca />
    </Screen>
  );
}

// Operadores da central 24 h: o administrador escolhe pelo *usuário e tira quando quiser.
function OperadoresCentral() {
  const [items, setItems] = useState(null);
  const [q, setQ] = useState('');
  useEffect(() => {
    if (serverOn()) api('GET', '/admin/central/operadores').then((r) => setItems(r.items)).catch(() => setItems([]));
  }, []);
  if (!serverOn() || !items) return null;
  const mudar = (username, on) =>
    api('POST', '/admin/central/operadores', { username, on })
      .then((r) => (setItems(r.items), setQ('')))
      .catch((e) => Alert.alert('Não deu certo', e.message));
  return (
    <Card>
      <Text style={{ fontWeight: '800', color: colors.text, fontSize: 16 }}>Operadores da central 24 h</Text>
      <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>Recebem os alertas na hora (também com o app fechado) e veem a aba Central 24 h no Perfil. Chamada falsa continua só com o administrador.</Text>
      {items.map((u) => (
        <Row key={u.id} style={{ justifyContent: 'space-between', marginTop: 8 }}>
          <Text style={{ color: colors.text }}>{u.name} · *{u.username}</Text>
          <TouchableOpacity onPress={() => mudar(u.username, false)}>
            <Text style={{ color: colors.danger, fontWeight: '700' }}>Tirar</Text>
          </TouchableOpacity>
        </Row>
      ))}
      <Row style={{ marginTop: 10 }}>
        <TextInput value={q} onChangeText={setQ} placeholder="*usuário da pessoa" placeholderTextColor={colors.muted} autoCapitalize="none" style={{ flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, color: colors.text }} />
        <TouchableOpacity onPress={() => q.trim() && mudar(q.trim(), true)} style={{ marginLeft: 10 }}>
          <Text style={{ color: colors.primaryDark, fontWeight: '800' }}>Adicionar</Text>
        </TouchableOpacity>
      </Row>
    </Card>
  );
}

// Avisos de contratação: o que ainda precisa ser contratado para o Realyz funcionar de verdade.
function HireNotices() {
  const [video, setVideo] = useState(null);
  useEffect(() => {
    videoStatus(true).then(setVideo).catch(() => setVideo({ on: false }));
  }, []);
  const app = serverOn();
  const items = [
    {
      done: app,
      title: 'Servidor do app (contas, carteira, pedidos)',
      text: 'VPS Ubuntu (ex.: Hetzner CX22 na Europa, ~€ 4 a 6/mês). Instalação: server/deploy/setup-ubuntu.sh. Depois, colocar o endereço em app.json → extra.apiUrl.',
    },
    {
      done: !!(video && video.on),
      title: 'Servidor de vídeo (transmissões e chamadas)',
      text: 'Hetzner CX22 ou CAX11 na Alemanha/Finlândia: ~€ 4 a 10/mês com 20 TB de tráfego incluídos (~44 mil horas de transmissão assistidas). Pode ser a mesma VPS do app na fase de testes. Passo a passo: server/deploy/video/LEIA-ME.md.',
    },
    { done: app, title: 'Domínio', text: 'Ex.: api.seudominio.com.br e video.seudominio.com.br apontando para as VPS (registro A).' },
    {
      done: false,
      title: 'Consulta de médicos do CFM (CRM)',
      text: 'Webservice oficial do CFM: empresas pagam R$ 948,00 por ano. Pedido em sistemas.cfm.org.br/listamedicos/informacoes (Peticionamento). Colocar CFM_WS_URL e CFM_WS_KEY no .env do servidor.',
    },
    {
      done: false,
      title: 'Consulta automática dos conselhos (CRP, CRMV, COREN, CRO, CREA)',
      text: 'Serviço de consultas em fontes públicas (Infosimples, pago por consulta). Colocar INFOSIMPLES_TOKEN no .env. CRP e CRMV são nacionais; COREN, CRO e CREA dependem do estado (conferir no painel deles e preencher CONSELHO_PATHS).',
    },
    {
      done: false,
      title: 'Envio de e-mail (código do e-mail institucional)',
      text: 'Resend (resend.com) ou similar, com o domínio do Realyz. Colocar RESEND_API_KEY e EMAIL_FROM no .env do servidor.',
    },
    { done: false, title: 'Acordo com a OAB', text: 'O Cadastro Nacional dos Advogados não pode ser repassado a terceiros sem autorização: até haver acordo, a equipe confere cada advogado em cna.oab.org.br.' },
  ];
  if (items.every((i) => i.done)) return null;
  return (
    <Section title="⚠️ Avisos: contratação">
      {items.map((i) => (
        <Card key={i.title} style={{ borderColor: i.done ? '#1E9E63' : '#C77D12', borderWidth: 1 }}>
          <Row>
            <Ionicons name={i.done ? 'checkmark-circle' : 'alert-circle'} size={20} color={i.done ? '#1E9E63' : '#C77D12'} />
            <Text style={{ color: colors.text, fontWeight: '800', marginLeft: 8, flex: 1 }}>{i.title}</Text>
            <Badge label={i.done ? 'Contratado' : 'Contratar'} color={i.done ? '#1E9E63' : '#C77D12'} />
          </Row>
          {!i.done ? <Text style={{ color: colors.muted, fontSize: 12, marginTop: 6, lineHeight: 17 }}>{i.text}</Text> : null}
        </Card>
      ))}
      <Text style={{ color: colors.muted, fontSize: 11, marginBottom: 8 }}>Até contratar, transmissões e chamadas seguem no modo demonstração.</Text>
    </Section>
  );
}
import { View, TouchableOpacity, Alert, Linking } from 'react-native';
import { Text, TextInput } from '../../responsive';
import { CONSELHO_TEXT, CONSULTA_URL, professionOf } from '../../credentials';
import { useStore } from '../../store';
import { platformStats } from '../../data';
import { ORDER_FEE_PCT, SERVICE_FEE_PCT, GIFT_FEE_PCT, GIFT_FUND_SPLIT, orderFee, splitGiftFees } from '../../fees';
import { colors, brl } from '../../theme';
import { useCrm, crmPlatform } from '../../crm';
import { Screen, Title, Card, Row, Stat, Button, Badge, Section, Chip, Empty, BarChart } from '../../components/ui';

const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

// Visão geral de toda a plataforma.
// Fechamentos acompanhados: tudo que as empresas e os prestadores fecharam pelo CRM e a parte do Realyz.
function CrmClosings() {
  useCrm();
  const c = crmPlatform();
  const NAMES = { empresa: 'Lojas', prestador: 'Serviços', aulas: 'Aulas', online: 'Atendimento online', imoveis: 'Imóveis', veiculos: 'Veículos' };
  return (
    <Card>
      <Text style={{ color: colors.text, fontWeight: '800', fontSize: 15 }}>Fechamentos pelo CRM</Text>
      <Text style={{ color: colors.muted, fontSize: 12.5, marginTop: 2 }}>Negócios fechados com acompanhamento do Realyz e a taxa da plataforma.</Text>
      <Row style={{ marginTop: 10 }}>
        <Stat label="Fechados" value={String(c.count)} />
        <Stat label="Valor" value={brl(c.value)} />
        <Stat label="Taxa Realyz" value={brl(c.fee)} />
      </Row>
      {Object.keys(c.by).map((b) => (
        <Text key={b} style={{ color: colors.text, fontSize: 13, marginTop: 6 }}>
          {NAMES[b] || b}: {c.by[b].count} · {brl(c.by[b].value)} · taxa {brl(c.by[b].fee)}
        </Text>
      ))}
      <Text style={{ color: colors.muted, fontSize: 12.5, marginTop: 6 }}>{c.open} atendimento(s) em andamento · {brl(c.pending)} de taxa aguardando pagamento do cliente.</Text>
    </Card>
  );
}

// Atualização do app (servidor): pausar uma versão com bug e liberar aos poucos (5% → 25% → 100%).
// Também mostra os últimos avisos de "o app fechou" mandados pelos celulares.
function AtualizacaoAdmin() {
  const { state } = useStore();
  const [a, setA] = useState(null);
  const carregar = () => api('GET', '/admin/atualizacao').then(setA).catch(() => setA(null));
  useEffect(() => {
    if (serverOn()) carregar();
  }, []);
  if (!a) return null;
  const so = state.user && state.user.readOnly;
  const mudar = (b) => {
    if (so) return Alert.alert('Acesso de analista', 'Só o administrador muda a atualização.');
    api('POST', '/admin/atualizacao', b).then(carregar).catch((e) => Alert.alert('Não deu certo', (e && e.message) || 'Tente de novo.'));
  };
  const pausar = () =>
    a.pausada
      ? mudar({ pausada: false })
      : Alert.alert('Pausar a atualização?', `Ninguém mais recebe a versão ${a.build} até você liberar de novo. Quem já atualizou continua nela.`, [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Pausar', style: 'destructive', onPress: () => mudar({ pausada: true }) },
        ]);
  const PctChip = ({ v, campo }) => (
    <TouchableOpacity onPress={() => mudar({ [campo]: v })} style={{ paddingVertical: 6, paddingHorizontal: 12, borderRadius: 16, marginRight: 6, marginTop: 6, borderWidth: 1, borderColor: a[campo] === v ? colors.primary : colors.border, backgroundColor: a[campo] === v ? colors.primary : 'transparent' }}>
      <Text style={{ color: a[campo] === v ? '#fff' : colors.text, fontWeight: '700', fontSize: 13 }}>{v}%</Text>
    </TouchableOpacity>
  );
  return (
    <Card>
      <Text style={{ fontWeight: '800', color: colors.text, fontSize: 16 }}>📲 Atualização do app · versão {a.build || '—'}</Text>
      <Row style={{ justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
        <Text style={{ color: a.pausada ? '#C0392B' : colors.success, fontWeight: '800', flex: 1 }}>
          {a.pausada ? 'Pausada: ninguém recebe' : a.percentual >= 100 ? 'Liberada para todos' : `Liberada para ${a.percentual}% dos celulares`}
        </Text>
        <TouchableOpacity onPress={pausar} style={{ paddingVertical: 7, paddingHorizontal: 14, borderRadius: 16, backgroundColor: a.pausada ? colors.primary : '#C0392B' }}>
          <Text style={{ color: '#fff', fontWeight: '800', fontSize: 13 }}>{a.pausada ? 'Liberar' : 'Pausar'}</Text>
        </TouchableOpacity>
      </Row>
      <Text style={{ color: colors.muted, fontSize: 12.5, marginTop: 10 }}>Esta versão vai para:</Text>
      <Row style={{ flexWrap: 'wrap' }}>{[5, 25, 50, 100].map((v) => <PctChip key={v} v={v} campo="percentual" />)}</Row>
      <Text style={{ color: colors.muted, fontSize: 12.5, marginTop: 10 }}>Cada versão nova começa com:</Text>
      <Row style={{ flexWrap: 'wrap' }}>{[5, 25, 100].map((v) => <PctChip key={v} v={v} campo="novaVersao" />)}</Row>
      {(a.erros || []).length ? (
        <>
          <Text style={{ color: colors.text, fontWeight: '800', marginTop: 12 }}>Últimos avisos de app que fechou</Text>
          {a.erros.map((e, i) => (
            <Text key={i} numberOfLines={3} style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>
              {String(e.em || '').slice(0, 16).replace('T', ' ')} · v{e.build} · {e.aparelho || ''} · {e.texto}
            </Text>
          ))}
        </>
      ) : null}
    </Card>
  );
}

// Faixa do acesso de analista: deixa claro que é só para ver e analisar.
export function AnalystBanner() {
  const { state } = useStore();
  if (!(state.user && state.user.readOnly)) return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF6DD', borderRadius: 12, padding: 10, marginBottom: 10, borderWidth: 1, borderColor: '#E9D49A' }}>
      <Ionicons name="eye-outline" size={18} color="#8A6A12" />
      <Text style={{ color: '#5C4A12', fontSize: 12.5, marginLeft: 8, flex: 1 }}>Acesso de analista: você vê e analisa todo o painel, mas não aprova, bloqueia nem muda nada.</Text>
    </View>
  );
}

export function AdminOverview() {
  const { state, dispatch } = useStore();
  const openReports = state.reports.filter((r) => r.status === 'aberta').length;
  const pending = state.signups.filter((s) => s.status === 'pendente').length;
  const s = platformStats;
  // Caixa do mês: valores de demonstração + o que aconteceu nesta sessão do app.
  const orderFeesMonth = 6120 + (state.orders || []).reduce((n, o) => n + orderFee(o.total), 0);
  const serviceFeesMonth = 2340 + (state.visits || []).reduce((n, v) => n + (v.split ? v.split.realys : 0), 0);
  const giftFeesMonth = 1180 + state.giftFees;
  const giftSplit = splitGiftFees(giftFeesMonth);
  return (
    <Screen>
      <AnalystBanner />
      <Title sub="Controle geral da plataforma Realyz">Administração</Title>
      <AtualizacaoAdmin />
      <CaixaRealyz />
      <CrescimentoAdmin />
      <GetnetAdmin />
      <TeleGratisAdmin />
      <PedidosPlanoAdmin />
      <ContasTesteAdmin />
      <CrmClosings />
      <HireNotices />

      {/* Central de segurança 24 h (servidor): todos os alertas chegam aqui na hora. */}
      <OperadoresCentral />
      <CentralSeguranca />

      {/* Chave de segurança dos motoristas: alerta silencioso com GPS e dados da corrida. */}
      {(state.panicAlerts || []).length ? (
        <Section title="🚨 Alertas de segurança">
          {state.panicAlerts.map((x) => (
            <Card key={x.id} style={{ borderColor: '#C0392B', borderWidth: 1.5 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={{ color: '#C0392B', fontWeight: '800', flex: 1 }}>{x.kind === 'coacao' ? '⚠️ Coação · ' : ''}{x.who}{x.plate ? ` · placa ${x.plate}` : ''}</Text>
                <Badge label={new Date(x.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} color="#C0392B" />
              </Row>
              {x.vehicle ? <Text style={{ color: colors.text, fontSize: 13, marginTop: 2 }}>{x.vehicle}</Text> : null}
              {x.ride ? (
                <Text style={{ color: colors.text, fontSize: 13, marginTop: 4 }}>
                  Corrida{x.ride.client ? ` com ${x.ride.client}` : ''}{x.ride.from ? ` · embarque em ${x.ride.from}` : ''}{x.ride.to ? ` → ${x.ride.to}` : ''}
                </Text>
              ) : null}
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>
                {x.point ? `📍 ${x.point.lat.toFixed(5)}, ${x.point.lon.toFixed(5)}` : '📍 buscando localização…'}
                {x.called190 ? ' · ligação para o 190 feita do celular dele' : ''}
              </Text>
              {x.what ? <Text style={{ color: colors.text, fontSize: 13, marginTop: 4 }}>{x.what}</Text> : null}
              {x.address ? <Text style={{ color: colors.text, fontSize: 13, marginTop: 2 }}>🏠 {x.address}</Text> : null}
              {x.status === 'aberto' ? (
                <Row style={{ marginTop: 10 }}>
                  <TouchableOpacity onPress={() => dispatch({ type: 'PANIC_REAL', id: x.id })} style={{ marginRight: 18 }}>
                    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: colors.primaryDark, fontWeight: '700' }}>Atendido (era real)</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() =>
                      Alert.alert('Chamada falsa?', 'Use só quando a polícia ou a segurança confirmar que foi brincadeira ou teste. A conta é bloqueada e o saldo fica retido.', [
                        { text: 'Cancelar', style: 'cancel' },
                        { text: 'Confirmar chamada falsa', style: 'destructive', onPress: () => dispatch({ type: 'PANIC_FALSE', id: x.id }) },
                      ])
                    }
                  >
                    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: colors.danger, fontWeight: '700' }}>Chamada falsa</Text>
                  </TouchableOpacity>
                </Row>
              ) : (
                <Text style={{ color: x.status === 'falso' ? colors.danger : colors.success, fontWeight: '700', marginTop: 8 }}>
                  {x.status === 'falso' ? 'Chamada falsa · conta bloqueada e saldo retido' : 'Atendido'}
                </Text>
              )}
            </Card>
          ))}
        </Section>
      ) : null}

      {/* Carteiras profissionais para conferir com o conselho/órgão antes de liberar os casos. */}
      {(state.credentials || []).filter((c) => c.status === 'em_analise').length ? (
        <Section title="🪪 Carteiras profissionais para conferir">
          {state.credentials
            .filter((c) => c.status === 'em_analise')
            .map((c) => (
              <Card key={c.id}>
                <Text style={{ color: colors.text, fontWeight: '800' }}>{c.who || 'Usuário'} · {c.label}</Text>
                <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>
                  {c.doc} nº {c.number}{c.uf ? `/${c.uf}` : ''}{c.orgao ? ` · ${c.orgao}` : ''}{c.gov ? ' · servidor público (gratuito)' : ''}{c.discreto ? ' · sigilo' : ''}
                </Text>
                <Text style={{ color: colors.text, fontSize: 12, marginTop: 4 }}>
                  Conselho: {(CONSELHO_TEXT[c.conselho] || CONSELHO_TEXT.manual)[0]}
                  {c.nomeConfere != null ? ` · nome ${c.nomeConfere ? 'confere' : 'NÃO confere'}` : ''}
                  {c.rostoSemelhanca != null ? ` · rosto ${Math.round(c.rostoSemelhanca * 100)}%` : ''}
                  {c.gov ? ` · e-mail institucional ${c.emailOk ? 'confirmado' : 'pendente'}` : ''}
                </Text>
                {(() => {
                  const cons = (professionOf(c.prof) || {}).conselho;
                  const url = CONSULTA_URL[cons] || `https://www.google.com/search?q=${encodeURIComponent(`consulta inscrição ${cons || ''} ${c.uf || ''} ${c.number}`)}`;
                  return (
                    <TouchableOpacity onPress={() => Linking.openURL(url).catch(() => {})} style={{ marginTop: 6 }}>
                      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: colors.primaryDark, fontWeight: '700' }}>Abrir a consulta do {c.gov ? 'órgão' : cons || 'conselho'} ({c.number})</Text>
                    </TouchableOpacity>
                  );
                })()}
                <Row style={{ marginTop: 10 }}>
                  <TouchableOpacity onPress={() => dispatch({ type: 'CRED_SET', id: c.id, patch: { status: 'aprovado', reviewedAt: Date.now() } })} style={{ marginRight: 18 }}>
                    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: colors.success, fontWeight: '700' }}>Aprovar (conferido)</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => dispatch({ type: 'CRED_SET', id: c.id, patch: { status: 'recusado', receiveCases: false, reviewedAt: Date.now() } })}>
                    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: colors.danger, fontWeight: '700' }}>Recusar</Text>
                  </TouchableOpacity>
                </Row>
              </Card>
            ))}
        </Section>
      ) : null}

      {/* Lotus Denúncia e Lotus Emergência: pedidos feitos pela voz, com protocolo, GPS e endereço. */}
      {(state.sosRequests || []).length ? (
        <Section title="🆘 Denúncias e emergências">
          {state.sosRequests.map((x) => (
            <Card key={x.id} style={{ borderColor: x.kind === 'emergencia' ? '#D35400' : '#6B4BA1', borderWidth: 1.5 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={{ color: colors.text, fontWeight: '800', flex: 1 }}>{x.tipo} · {x.protocol}</Text>
                <Badge label={new Date(x.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} color={x.kind === 'emergencia' ? '#D35400' : '#6B4BA1'} />
              </Row>
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>{x.anon ? 'Anônima' : x.who || 'Usuário'}{x.responder ? ` · ${x.responder} avisada` : ''}{(x.followerLabels || []).length ? ` · acompanhando: ${x.followerLabels.join(', ')}` : ''}</Text>
              {x.texto ? <Text style={{ color: colors.text, fontSize: 13, marginTop: 4 }}>{x.texto}</Text> : null}
              {x.onde ? <Text style={{ color: colors.text, fontSize: 13, marginTop: 2 }}>Local informado: {x.onde}</Text> : null}
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>
                {x.address ? `🏠 ${x.address}` : x.point ? `📍 ${x.point.lat.toFixed(5)}, ${x.point.lon.toFixed(5)}` : x.kind === 'denuncia' && !x.point ? 'sem localização' : '📍 buscando localização…'}
              </Text>
            </Card>
          ))}
        </Section>
      ) : null}

      <Row style={{ marginHorizontal: -4, marginBottom: 8 }}>
        <Stat label="Usuários verificados" value={fmt(s.users)} color={colors.primary} />
        <Stat label="Empresas (CNPJ)" value={fmt(s.companies)} />
      </Row>
      <Row style={{ marginHorizontal: -4, marginBottom: 8 }}>
        <Stat label="Prestadores" value={fmt(s.providers)} />
        <Stat label="Fornecedores" value={fmt(s.suppliers)} />
      </Row>
      <Row style={{ marginHorizontal: -4, marginBottom: 8 }}>
        <Stat label="Pedidos hoje" value={fmt(s.ordersToday)} />
        <Stat label="Movimentado hoje" value={brl(s.gmvToday)} color={colors.success} />
      </Row>
      <Row style={{ marginHorizontal: -4, marginBottom: 16 }}>
        <Stat label="Receita Realyz (mês)" value={brl(s.revenueMonth)} color={colors.success} hint="planos, vídeos, patrocínios e taxas B2B" />
        <Stat label="Fakes bloqueados" value={fmt(s.blockedFakes + state.blocked.length)} color={colors.danger} />
      </Row>

      <Card>
        <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 10 }}>Novos cadastros por dia</Text>
        <BarChart
          data={[
            { label: 'Qua', value: 210 },
            { label: 'Qui', value: 245 },
            { label: 'Sex', value: 312 },
            { label: 'Sáb', value: 388 },
            { label: 'Dom', value: 290 },
            { label: 'Seg', value: 274 },
            { label: 'Hoje', value: 158 },
          ]}
        />
      </Card>

      <Card style={{ backgroundColor: '#FFF4DC', borderColor: '#E9CF95' }}>
        <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 4 }}>⚠️ Precisa da sua atenção</Text>
        <Text style={{ color: colors.text }}>• {openReports} denúncias abertas (aba Moderação)</Text>
        <Text style={{ color: colors.text }}>• {pending} cadastros aguardando aprovação (aba Cadastros)</Text>
        <Text style={{ color: colors.text }}>• {(state.disputes || []).filter((d) => d.status === 'em análise').length + 3} casos da Garantia Realyz em análise (prazo de 48 h)</Text>
        <Text style={{ color: colors.text }}>• {(state.newsReports || []).length + 4} relatos de moradores esperando moderação (Notícias e Alertas)</Text>
      </Card>

      <Section title="Receita por fonte (mês)">
        {[
          [`Taxas sobre pedidos (${ORDER_FEE_PCT}%)`, orderFeesMonth],
          [`Taxas de contratação de serviços (${SERVICE_FEE_PCT}% da visita)`, serviceFeesMonth],
          ['Taxa de proteção Realyz (R$ 0,99 por pedido)', 4210 + (state.protectionFees || 0)],
          [`Presentes: parte do Realyz (${GIFT_FUND_SPLIT.realys}% da taxa)`, giftSplit.realys],
          ['Planos mensais de empresas', 21840],
          ['Vídeos avulsos e vídeos longos', 7310],
          ['Patrocínio na busca', 8420],
          ['Taxas de negócios B2B', 3710],
        ].map(([label, v]) => (
          <Card key={label}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={{ color: colors.text, flex: 1 }}>{label}</Text>
              <Text style={{ fontWeight: '700', color: colors.success }}>{brl(v)}</Text>
            </Row>
          </Card>
        ))}
      </Section>

      {/* Taxa dos presentes (10%) dividida: parte para o fundo de doações, parte para os projetos e o lucro do Realyz. */}
      <Section title="Taxa de presentes: divisão">
        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ color: colors.text, flex: 1, fontWeight: '700' }}>Total das taxas de presentes ({GIFT_FEE_PCT}%)</Text>
            <Text style={{ fontWeight: '800', color: colors.text }}>{brl(giftFeesMonth)}</Text>
          </Row>
        </Card>
        <Card style={{ backgroundColor: '#EEF7F1', borderColor: '#BFE3CC' }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ color: colors.text, flex: 1, fontWeight: '700' }}>Fundo de doações ({GIFT_FUND_SPLIT.doacoes}%)</Text>
            <Text style={{ fontWeight: '800', color: colors.success }}>{brl(giftSplit.doacoes)}</Text>
          </Row>
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 6, lineHeight: 17 }}>
            Fica separado no caixa, reservado para projetos sociais de parceiros e do próprio Realyz.
          </Text>
        </Card>
        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ color: colors.text, flex: 1, fontWeight: '700' }}>Projetos e lucro do Realyz ({GIFT_FUND_SPLIT.realys}%)</Text>
            <Text style={{ fontWeight: '800', color: colors.primaryDark }}>{brl(giftSplit.realys)}</Text>
          </Row>
        </Card>
      </Section>
    </Screen>
  );
}

const KIND_COLOR = {
  'Fake news': colors.danger,
  Golpe: colors.danger,
  Prestador: colors.accent,
  'Conteúdo ofensivo': colors.sponsored,
};

// Denúncias e alertas da IA (fake news, golpes, conduta).
export function AdminModeration() {
  const { state, dispatch } = useStore();
  const [filter, setFilter] = useState('aberta');
  const list = state.reports.filter((r) => (filter === 'aberta' ? r.status === 'aberta' : r.status !== 'aberta'));
  return (
    <Screen>
      <AnalystBanner />
      <Title sub="Denúncias de usuários e alertas da IA verificadora">Moderação</Title>
      <ProtecaoAdmin />
      <Row style={{ marginBottom: 12 }}>
        <Chip label="Abertas" active={filter === 'aberta'} onPress={() => setFilter('aberta')} />
        <Chip label="Resolvidas" active={filter !== 'aberta'} onPress={() => setFilter('resolvidas')} />
      </Row>
      {!list.length ? <Empty text="Nada por aqui." /> : null}
      {list.map((r) => (
        <Card key={r.id}>
          <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
            <Badge label={r.kind} color={KIND_COLOR[r.kind] || colors.primary} />
            <Text style={{ color: colors.muted, fontSize: 12 }}>{r.count} denúncia(s)</Text>
          </Row>
          <Text style={{ color: colors.text, fontWeight: '700' }}>{r.target}</Text>
          <Text style={{ color: colors.text, marginTop: 4 }}>{r.detail}</Text>
          <Text style={{ marginTop: 6, fontSize: 12, color: r.aiScore >= 80 ? colors.danger : colors.muted, fontWeight: '700' }}>
            🤖 IA: {r.aiScore}% de chance de ser {r.kind === 'Fake news' ? 'falso' : 'irregular'}
          </Text>
          {r.status === 'aberta' ? (
            <Row style={{ marginTop: 10, flexWrap: 'wrap' }}>
              <Button small variant="danger" title="Bloquear conta" onPress={() => dispatch({ type: 'RESOLVE_REPORT', id: r.id, status: 'bloqueado' })} style={{ marginRight: 6, marginBottom: 6 }} />
              <Button small variant="dark" title="Remover post" onPress={() => dispatch({ type: 'RESOLVE_REPORT', id: r.id, status: 'removido' })} style={{ marginRight: 6, marginBottom: 6 }} />
              <Button small variant="outline" title="Arquivar" onPress={() => dispatch({ type: 'RESOLVE_REPORT', id: r.id, status: 'arquivada' })} style={{ marginBottom: 6 }} />
            </Row>
          ) : (
            <View style={{ marginTop: 8 }}>
              <Badge label={`Resolvida: ${r.status}`} color={colors.success} />
            </View>
          )}
        </Card>
      ))}

      <Section title="Contas bloqueadas">
        {!state.blocked.length ? <Empty text="Nenhuma conta bloqueada nesta sessão." /> : null}
        {state.blocked.map((b) => (
          <Card key={b}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={{ color: colors.text, flex: 1, fontWeight: '600' }}>⛔ {b}</Text>
              <Button small variant="light" title="Desbloquear" onPress={() => dispatch({ type: 'UNBLOCK', name: b })} />
            </Row>
          </Card>
        ))}
      </Section>
    </Screen>
  );
}

// Aprovação de cadastros de empresas, prestadores e fornecedores.
export function AdminSignups() {
  const { state, dispatch } = useStore();
  return (
    <Screen>
      <AnalystBanner />
      <Title sub="Biometria + consulta de CNPJ/MEI antes de liberar">Cadastros</Title>
      {/* Quem pediu vaga de Pioneiro pelo site (piloto em Passo Fundo). */}
      <AdminPioneiros />
      {/* Motoristas e motoboys: documento e fotos do veículo para aprovar. */}
      <AdminVeiculos />
      <AdminOrgaos />
      <AdminRetratacoes />
      {/* Operadoras de internet: carregar o contrato e os anexos que elas mandaram. */}
      <AdminInternet />
      {state.signups.map((g) => (
        <Card key={g.id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ color: colors.text, fontWeight: '700', flex: 1 }}>{g.name}</Text>
            <Badge
              label={g.status}
              color={g.status === 'aprovado' ? colors.success : g.status === 'recusado' ? colors.danger : colors.accent}
            />
          </Row>
          <Text style={{ color: colors.muted, marginTop: 2 }}>{g.type}</Text>
          <Text style={{ color: colors.text, marginTop: 4 }}>{g.doc}</Text>
          <Row style={{ marginTop: 6 }}>
            <Badge label={g.biometria ? '✔ Biometria ok' : '✖ Sem biometria'} color={g.biometria ? colors.success : colors.danger} />
            <View style={{ marginLeft: 6 }}>
              <Badge label={`Receita: ${g.receita}`} color={g.receita === 'Ativa' ? colors.success : colors.danger} />
            </View>
          </Row>
          {g.status === 'pendente' ? (
            <Row style={{ marginTop: 10 }}>
              <Button small title="Aprovar" onPress={() => dispatch({ type: 'REVIEW_SIGNUP', id: g.id, status: 'aprovado' })} style={{ marginRight: 6 }} />
              <Button small variant="danger" title="Recusar" onPress={() => dispatch({ type: 'REVIEW_SIGNUP', id: g.id, status: 'recusado' })} />
            </Row>
          ) : null}
        </Card>
      ))}
    </Screen>
  );
}
