// Ferramentas do CRM: tudo que a empresa ou o prestador usa para vender mais pelas conversas.
// Desempenho dos últimos 7 dias · Catálogo (com coleções e cadastro de produto) · Anúncios (boost) ·
// Transmissões · Mensagens automáticas · Cobranças · Listas de clientes · Guia do negócio.
import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, Modal, Alert, Switch } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, TextInput } from '../responsive';
import { Ionicons } from '@expo/vector-icons';
import { colors, brl, soft } from '../theme';
import { KeyboardLift } from '../keyboard';
import { useStore, myProducts } from '../store';
import { BoostButton } from './Boost';
import ProductForm from '../screens/empresa/ProductForm';
import { useSalvarProduto } from '../screens/empresa/InventoryScreen';
import { isFoodBusiness } from '../companyBusiness';
import {
  useCrmTools, crmWeek, isOpenNow, setHours, setGuide, setAuto, addQuick, removeQuick,
  catalogToggle, collectionAdd, collectionRemove, collectionToggleItem, serviceAdd, serviceRemove,
  listAdd, listRemove, broadcastTargets, broadcastSend, BROADCAST_MAX, chargeCancel,
} from '../crmTools';

const num = (s) => Number(String(s).replace(/\./g, '').replace(',', '.').replace(/[^0-9.]/g, '')) || 0;
const dayShort = (t) => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
const DAYS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

export default function CrmTools({ board, leads, onOpenLead }) {
  const tools = useCrmTools();
  const [open, setOpen] = useState(null); // catalogo · transmissoes · auto · cobrancas · listas · guia
  const wk = crmWeek(leads, board);
  const sellsProducts = board === 'empresa';
  const charges = tools.charges.filter((c) => (c.board || 'empresa') === board);
  const pending = charges.filter((c) => !c.paid);

  const Arrow = ({ t }) => (t === 'up' ? <Ionicons name="arrow-up" size={14} color={colors.success} /> : t === 'down' ? <Ionicons name="arrow-down" size={14} color={colors.danger} /> : null);
  const Row = ({ icon, title, sub, k, dot }) => (
    <TouchableOpacity style={st.row} onPress={() => setOpen(k)} activeOpacity={0.8} accessibilityLabel={title}>
      <Ionicons name={icon} size={22} color={colors.menu} />
      <View style={{ flex: 1, marginLeft: 14 }}>
        <Text style={st.rowTitle} numberOfLines={1}>{title}</Text>
        <Text style={st.rowSub} numberOfLines={2}>{sub}</Text>
      </View>
      {dot ? <View style={st.dot} /> : null}
      <Ionicons name="chevron-forward" size={16} color={colors.muted} style={{ marginLeft: 6 }} />
    </TouchableOpacity>
  );

  return (
    <View>
      <Text style={st.section}>Desempenho dos últimos 7 dias</Text>
      <View style={st.kpis}>
        <View style={st.kpi}>
          <Ionicons name="chatbubbles-outline" size={18} color={colors.menu} />
          <View style={st.kpiLine}><Text style={st.kpiN}>{wk.started}</Text><Arrow t={wk.trend.started} /></View>
          <Text style={st.kpiL}>conversas iniciadas</Text>
        </View>
        <View style={st.kpi}>
          <Ionicons name={sellsProducts ? 'grid-outline' : 'document-text-outline'} size={18} color={colors.menu} />
          <View style={st.kpiLine}><Text style={st.kpiN}>{wk.catalogs}</Text><Arrow t={wk.trend.catalogs} /></View>
          <Text style={st.kpiL}>{sellsProducts ? 'catálogos enviados' : 'orçamentos enviados'}</Text>
        </View>
        <View style={st.kpi}>
          <Ionicons name="receipt-outline" size={18} color={colors.menu} />
          <View style={st.kpiLine}><Text style={st.kpiN}>{wk.paidCount}</Text><Arrow t={wk.trend.paid} /></View>
          <Text style={st.kpiL} numberOfLines={2}>cobranças pagas{wk.paidValue ? ` · ${brl(wk.paidValue)}` : ''}</Text>
        </View>
      </View>

      <Text style={st.section}>Expanda seu negócio</Text>
      <View style={st.box}>
        <Row k="catalogo" icon="grid-outline" title="Catálogo" sub={sellsProducts ? 'Mostre produtos e coleções, e mande na conversa' : 'Seus serviços com preço, prontos para o orçamento'} />
        <View style={{ paddingHorizontal: 12, paddingVertical: 10 }}>
          <BoostButton target={sellsProducts ? 'produto' : 'prestador'} label="Anúncios" hint="Turbine seus produtos e serviços. Quem se interessar chama você aqui no CRM." />
        </View>
      </View>

      <Text style={st.section}>Converse com seus clientes</Text>
      <View style={st.box}>
        <Row k="transmissoes" icon="megaphone-outline" title="Transmissões" sub="Uma mensagem para vários clientes de uma vez" />
        <Row k="auto" icon="flash-outline" title="Mensagens automáticas" sub="Saudação, ausência e respostas rápidas" dot={!tools.auto.greeting.on && !tools.auto.away.on} />
        <Row k="cobrancas" icon="receipt-outline" title="Cobranças" sub={pending.length ? `${pending.length} aguardando pagamento · ${brl(pending.reduce((t, c) => t + c.value, 0))}` : 'Cobre pela conversa e receba pelo Realyz'} dot={pending.length > 0} />
      </View>

      <Text style={st.section}>Organize suas conversas</Text>
      <View style={st.box}>
        <Row k="listas" icon="pricetags-outline" title="Listas" sub={tools.lists.length ? tools.lists.map((l) => `${l.name} (${l.leads.length})`).join(' · ') : 'Separe clientes: VIP, atacado, retorno…'} />
        <Row k="guia" icon="location-outline" title="Guia do negócio" sub={`${isOpenNow() ? 'Aberto agora' : 'Fechado agora'} · ${tools.hours.from} às ${tools.hours.to}`} />
      </View>

      <Sheet visible={open === 'catalogo'} title="Catálogo" onClose={() => setOpen(null)}>
        {sellsProducts ? <ProductCatalog /> : <ServiceCatalog />}
      </Sheet>
      <Sheet visible={open === 'transmissoes'} title="Transmissões" onClose={() => setOpen(null)}>
        <Broadcasts leads={leads} />
      </Sheet>
      <Sheet visible={open === 'auto'} title="Mensagens automáticas" onClose={() => setOpen(null)}>
        <AutoMessages />
      </Sheet>
      <Sheet visible={open === 'cobrancas'} title="Cobranças" onClose={() => setOpen(null)}>
        <Charges charges={charges} onOpen={(id) => { setOpen(null); onOpenLead(id); }} />
      </Sheet>
      <Sheet visible={open === 'listas'} title="Listas" onClose={() => setOpen(null)}>
        <Lists leads={leads} />
      </Sheet>
      <Sheet visible={open === 'guia'} title="Guia do negócio" onClose={() => setOpen(null)}>
        <Guide board={board} />
      </Sheet>
    </View>
  );
}

function Sheet({ visible, title, onClose, children }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <KeyboardLift style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
        <View style={st.head}>
          <TouchableOpacity onPress={onClose} style={{ padding: 8 }} accessibilityLabel="Voltar">
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </TouchableOpacity>
          <Text style={{ color: colors.text, fontWeight: '800', fontSize: 18, marginLeft: 6 }}>{title}</Text>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 + insets.bottom }} keyboardShouldPersistTaps="handled">
          {visible ? children : null}
        </ScrollView>
      </KeyboardLift>
    </Modal>
  );
}

// ---------- Catálogo de produtos (lojas) ----------
function ProductCatalog() {
  const { state } = useStore();
  const tools = useCrmTools();
  const products = myProducts(state);
  const salvar = useSalvarProduto();
  const [adding, setAdding] = useState(false);
  const [coll, setColl] = useState('');
  const [editColl, setEditColl] = useState(null);
  const food = isFoodBusiness(state);
  const shown = products.filter((p) => !tools.catalog.hidden.includes(p.id));
  return (
    <View>
      <Text style={st.help}>O catálogo é o que você manda para o cliente na conversa (botão "Enviar catálogo"). Os produtos são os mesmos da sua página e da Loja: cadastrou aqui, já aparece lá.</Text>
      {adding ? (
        <ProductForm onSave={async (p) => { if (await salvar(p)) setAdding(false); }} onCancel={() => setAdding(false)} food={food} categoria={food ? 'Alimentação' : ''} />
      ) : (
        <TouchableOpacity style={st.primary} onPress={() => setAdding(true)} accessibilityLabel="Cadastrar produto no catálogo">
          <Ionicons name="add" size={18} color={colors.onPrimary} />
          <Text style={st.primaryText}>Cadastrar produto</Text>
        </TouchableOpacity>
      )}

      <Text style={st.label}>Coleções</Text>
      <Text style={st.help}>Agrupe produtos (ex.: "Promoções da semana", "Kits de festa") para mandar de uma vez.</Text>
      {tools.catalog.collections.map((c) => (
        <View key={c.id} style={st.card}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="albums-outline" size={18} color={colors.menu} />
            <Text style={{ color: colors.text, fontWeight: '800', flex: 1, marginLeft: 8 }} numberOfLines={1}>{c.name}</Text>
            <Text style={st.rowSub}>{c.items.length} item(ns)</Text>
            <TouchableOpacity style={{ padding: 6 }} onPress={() => setEditColl(editColl === c.id ? null : c.id)} accessibilityLabel="Escolher produtos da coleção">
              <Ionicons name={editColl === c.id ? 'chevron-up' : 'create-outline'} size={18} color={colors.menu} />
            </TouchableOpacity>
            <TouchableOpacity style={{ padding: 6 }} onPress={() => Alert.alert('Apagar a coleção?', c.name, [{ text: 'Voltar', style: 'cancel' }, { text: 'Apagar', style: 'destructive', onPress: () => collectionRemove(c.id) }])} accessibilityLabel="Apagar coleção">
              <Ionicons name="trash-outline" size={17} color={colors.muted} />
            </TouchableOpacity>
          </View>
          {editColl === c.id
            ? products.map((p) => (
                <TouchableOpacity key={p.id} style={st.pick} onPress={() => collectionToggleItem(c.id, p.id)}>
                  <Ionicons name={c.items.includes(p.id) ? 'checkbox' : 'square-outline'} size={20} color={c.items.includes(p.id) ? colors.primary : colors.muted} />
                  <Text style={{ color: colors.text, flex: 1, marginLeft: 10 }} numberOfLines={1}>{p.name}</Text>
                  <Text style={{ color: colors.text, fontWeight: '800' }}>{brl(p.price)}</Text>
                </TouchableOpacity>
              ))
            : null}
        </View>
      ))}
      <View style={st.inline}>
        <TextInput value={coll} onChangeText={setColl} placeholder="Nome da nova coleção" placeholderTextColor={colors.muted} maxLength={40} style={{ flex: 1, color: colors.text, paddingVertical: 8 }} />
        <TouchableOpacity style={st.small} onPress={() => { if (coll.trim()) { collectionAdd(coll); setColl(''); } }}>
          <Text style={st.smallText}>Criar</Text>
        </TouchableOpacity>
      </View>

      <Text style={st.label}>Produtos no catálogo · {shown.length} de {products.length}</Text>
      {!products.length ? <Text style={st.empty}>Nenhum produto ainda. Cadastre o primeiro acima.</Text> : null}
      {products.map((p) => {
        const on = !tools.catalog.hidden.includes(p.id);
        return (
          <View key={p.id} style={[st.card, { flexDirection: 'row', alignItems: 'center' }]}>
            <Text style={{ fontSize: 22, marginRight: 10 }}>{p.emoji || '📦'}</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontWeight: '700' }} numberOfLines={1}>{p.name}</Text>
              <Text style={st.rowSub}>{brl(p.price)}{p.stock != null ? ` · ${p.stock > 0 ? `${p.stock} em estoque` : 'esgotado'}` : ''}</Text>
            </View>
            <Switch value={on} onValueChange={() => catalogToggle(p.id)} trackColor={{ true: colors.primary }} thumbColor="#fff" accessibilityLabel={`Mostrar ${p.name} no catálogo`} />
          </View>
        );
      })}
    </View>
  );
}

// ---------- Catálogo de serviços (prestador, aulas, online) ----------
const UNITS = ['serviço', 'hora', 'visita', 'aula', 'mês'];
function ServiceCatalog() {
  const tools = useCrmTools();
  const [f, setF] = useState({ name: '', price: '', desc: '', unit: 'serviço' });
  const add = () => {
    if (!f.name.trim()) return Alert.alert('Falta o nome', 'Diga qual é o serviço. Ex.: "Instalação de chuveiro".');
    if (!(num(f.price) > 0)) return Alert.alert('Falta o preço', 'Digite o valor do serviço.');
    serviceAdd({ name: f.name, price: num(f.price), desc: f.desc, unit: f.unit });
    setF({ name: '', price: '', desc: '', unit: f.unit });
  };
  return (
    <View>
      <Text style={st.help}>Os serviços do catálogo entram prontos no "Enviar orçamento" da conversa. É só marcar e mandar.</Text>
      <TextInput value={f.name} onChangeText={(t) => setF({ ...f, name: t })} placeholder="Nome do serviço" placeholderTextColor={colors.muted} maxLength={60} style={st.field} />
      <TextInput value={f.desc} onChangeText={(t) => setF({ ...f, desc: t })} placeholder="O que está incluído (opcional)" placeholderTextColor={colors.muted} maxLength={140} style={st.field} />
      <TextInput value={f.price} onChangeText={(t) => setF({ ...f, price: t.replace(/[^0-9,.]/g, '') })} placeholder="Preço (R$)" keyboardType="decimal-pad" placeholderTextColor={colors.muted} style={st.field} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>
        {UNITS.map((u) => (
          <TouchableOpacity key={u} style={[st.chip, f.unit === u && st.chipOn]} onPress={() => setF({ ...f, unit: u })}>
            <Text style={[st.chipText, f.unit === u && { color: colors.primaryDark }]}>por {u}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <TouchableOpacity style={[st.primary, { marginTop: 6 }]} onPress={add}>
        <Ionicons name="add" size={18} color={colors.onPrimary} />
        <Text style={st.primaryText}>Pôr no catálogo</Text>
      </TouchableOpacity>
      <Text style={st.label}>Seus serviços · {tools.catalog.services.length}</Text>
      {!tools.catalog.services.length ? <Text style={st.empty}>Nenhum serviço no catálogo ainda.</Text> : null}
      {tools.catalog.services.map((x) => (
        <View key={x.id} style={[st.card, { flexDirection: 'row', alignItems: 'center' }]}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontWeight: '700' }} numberOfLines={1}>{x.name}</Text>
            <Text style={st.rowSub} numberOfLines={2}>{brl(x.price)} por {x.unit}{x.desc ? ` · ${x.desc}` : ''}</Text>
          </View>
          <TouchableOpacity style={{ padding: 6 }} onPress={() => serviceRemove(x.id)} accessibilityLabel={`Tirar ${x.name} do catálogo`}>
            <Ionicons name="trash-outline" size={18} color={colors.muted} />
          </TouchableOpacity>
        </View>
      ))}
    </View>
  );
}

// ---------- Transmissões ----------
const AUDS = [['todos', 'Todos'], ['abertos', 'Em andamento'], ['compraram', 'Já compraram'], ['naoFecharam', 'Não fecharam'], ['lista', 'Uma lista']];
function Broadcasts({ leads }) {
  const tools = useCrmTools();
  const [f, setF] = useState({ title: '', text: '', audience: 'todos', listId: null });
  const targets = broadcastTargets(leads, f);
  const send = () => {
    if (!f.text.trim()) return Alert.alert('Falta a mensagem', 'Escreva o que você quer mandar.');
    if (!targets.length) return Alert.alert('Ninguém para receber', 'Só recebe quem já conversou com você e não pediu para sair.');
    Alert.alert('Enviar a transmissão?', `Vai para ${targets.length} cliente(s), cada um na própria conversa.`, [
      { text: 'Voltar', style: 'cancel' },
      { text: 'Enviar', onPress: () => { const n = broadcastSend({ title: f.title, text: f.text, targets }); setF({ ...f, title: '', text: '' }); Alert.alert('Transmissão enviada ✅', `${n} cliente(s) receberam.`); } },
    ]);
  };
  return (
    <View>
      <Text style={st.help}>Cada cliente recebe na própria conversa, como mensagem individual. Só vai para quem já conversou com você (nada de spam), até {BROADCAST_MAX} por envio, e quem responder "sair" para de receber.</Text>
      <TextInput value={f.title} onChangeText={(t) => setF({ ...f, title: t })} placeholder="Nome da transmissão (só você vê)" placeholderTextColor={colors.muted} maxLength={40} style={st.field} />
      <TextInput value={f.text} onChangeText={(t) => setF({ ...f, text: t })} placeholder="Mensagem. Ex.: Chegou a coleção nova! Quer ver o catálogo?" placeholderTextColor={colors.muted} multiline maxLength={500} style={[st.field, { minHeight: 90, textAlignVertical: 'top' }]} />
      <Text style={st.label}>Para quem</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {AUDS.map(([k, l]) => (
          <TouchableOpacity key={k} style={[st.chip, f.audience === k && st.chipOn]} onPress={() => setF({ ...f, audience: k, listId: k === 'lista' ? f.listId || (tools.lists[0] || {}).id || null : null })}>
            <Text style={[st.chipText, f.audience === k && { color: colors.primaryDark }]}>{l}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {f.audience === 'lista' ? (
        tools.lists.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {tools.lists.map((li) => (
              <TouchableOpacity key={li.id} style={[st.chip, f.listId === li.id && { borderColor: li.color, backgroundColor: li.color + '18' }]} onPress={() => setF({ ...f, listId: li.id })}>
                <Text style={st.chipText}>{li.name} ({li.leads.length})</Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : <Text style={st.help}>Crie uma lista em Ferramentas › Listas primeiro.</Text>
      ) : null}
      <TouchableOpacity style={[st.primary, { marginTop: 10 }]} onPress={send}>
        <Ionicons name="send" size={16} color={colors.onPrimary} />
        <Text style={st.primaryText}>Enviar para {targets.length}</Text>
      </TouchableOpacity>
      <Text style={st.label}>Enviadas</Text>
      {!tools.broadcasts.length ? <Text style={st.empty}>Nenhuma transmissão ainda.</Text> : null}
      {tools.broadcasts.map((b) => (
        <View key={b.id} style={st.card}>
          <Text style={{ color: colors.text, fontWeight: '800' }} numberOfLines={1}>{b.title}</Text>
          <Text style={st.rowSub} numberOfLines={2}>{b.text}</Text>
          <Text style={[st.rowSub, { marginTop: 2 }]}>{dayShort(b.at)} · {b.to} cliente(s)</Text>
        </View>
      ))}
    </View>
  );
}

function AutoBlock({ a, k, title, sub }) {
  return (
    <View style={st.card}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.text, fontWeight: '800' }}>{title}</Text>
          <Text style={st.rowSub}>{sub}</Text>
        </View>
        <Switch value={a[k].on} onValueChange={(v) => setAuto(k, { on: v })} trackColor={{ true: colors.primary }} thumbColor="#fff" accessibilityLabel={title} />
      </View>
      <TextInput defaultValue={a[k].text} onEndEditing={(e) => setAuto(k, { text: e.nativeEvent.text })} multiline maxLength={300} style={[st.field, { minHeight: 60, textAlignVertical: 'top' }]} />
    </View>
  );
}

// ---------- Mensagens automáticas ----------
function AutoMessages() {
  const tools = useCrmTools();
  const a = tools.auto;
  const [q, setQ] = useState({ short: '', text: '' });
  return (
    <View>
      <Text style={st.help}>Vai uma resposta automática só, quando o cliente chama pela primeira vez. Depois, quem responde é você (nada de robô em looping).</Text>
      <AutoBlock a={a} k="greeting" title="Saudação" sub="Para quem chama no horário de atendimento" />
      <AutoBlock a={a} k="away" title="Ausência" sub={`Fora do horário (${tools.hours.from} às ${tools.hours.to}, ajuste no Guia do negócio)`} />
      <Text style={st.label}>Respostas rápidas</Text>
      <Text style={st.help}>Aparecem como atalhos ⚡ em cima do campo da conversa.</Text>
      {a.quick.map((x) => (
        <View key={x.id} style={[st.card, { flexDirection: 'row', alignItems: 'center' }]}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontWeight: '800' }}>⚡ {x.short}</Text>
            <Text style={st.rowSub} numberOfLines={2}>{x.text}</Text>
          </View>
          <TouchableOpacity style={{ padding: 6 }} onPress={() => removeQuick(x.id)} accessibilityLabel={`Apagar resposta ${x.short}`}>
            <Ionicons name="trash-outline" size={18} color={colors.muted} />
          </TouchableOpacity>
        </View>
      ))}
      <TextInput value={q.short} onChangeText={(t) => setQ({ ...q, short: t })} placeholder="Atalho (ex.: Entrega)" placeholderTextColor={colors.muted} maxLength={24} style={st.field} />
      <TextInput value={q.text} onChangeText={(t) => setQ({ ...q, text: t })} placeholder="Texto (ex.: Entregamos em toda a cidade em até 2 horas.)" placeholderTextColor={colors.muted} multiline maxLength={400} style={[st.field, { minHeight: 60, textAlignVertical: 'top' }]} />
      <TouchableOpacity style={[st.primary, { marginTop: 10 }]} onPress={() => { if (!q.short.trim() || !q.text.trim()) return Alert.alert('Faltam dados', 'Preencha o atalho e o texto.'); addQuick(q.short, q.text); setQ({ short: '', text: '' }); }}>
        <Ionicons name="add" size={18} color={colors.onPrimary} />
        <Text style={st.primaryText}>Criar resposta rápida</Text>
      </TouchableOpacity>
    </View>
  );
}

// ---------- Cobranças ----------
function Charges({ charges, onOpen }) {
  const pend = charges.filter((c) => !c.paid);
  const paid = charges.filter((c) => c.paid);
  const Item = ({ c }) => (
    <TouchableOpacity style={[st.card, { flexDirection: 'row', alignItems: 'center' }]} onPress={() => onOpen(c.leadId)} accessibilityLabel={`Cobrança de ${c.client}`}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.text, fontWeight: '800' }} numberOfLines={1}>{c.client}</Text>
        <Text style={st.rowSub} numberOfLines={1}>{c.desc} · {dayShort(c.at)}</Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={{ color: colors.text, fontWeight: '800' }}>{brl(c.value)}</Text>
        <Text style={{ color: c.paid ? colors.success : colors.primaryDark, fontSize: 11.5, fontWeight: '700' }}>{c.paid ? 'Paga' : 'Aguardando'}</Text>
      </View>
      {!c.paid ? (
        <TouchableOpacity style={{ padding: 6, marginLeft: 4 }} onPress={() => Alert.alert('Cancelar a cobrança?', `${c.client} · ${brl(c.value)}`, [{ text: 'Voltar', style: 'cancel' }, { text: 'Cancelar cobrança', style: 'destructive', onPress: () => chargeCancel(c.id) }])} accessibilityLabel="Cancelar cobrança">
          <Ionicons name="close-circle-outline" size={19} color={colors.muted} />
        </TouchableOpacity>
      ) : null}
    </TouchableOpacity>
  );
  return (
    <View>
      <Text style={st.help}>Para cobrar, abra a conversa do cliente e toque em "Cobrar". Ele paga pelo Realyz (Pix ou saldo), com a Garantia Realyz, e o atendimento fecha sozinho com o valor.</Text>
      <View style={st.kpis}>
        <View style={st.kpi}><Text style={st.kpiN}>{brl(pend.reduce((t, c) => t + c.value, 0))}</Text><Text style={st.kpiL}>a receber ({pend.length})</Text></View>
        <View style={st.kpi}><Text style={st.kpiN}>{brl(paid.reduce((t, c) => t + c.value, 0))}</Text><Text style={st.kpiL}>recebido ({paid.length})</Text></View>
      </View>
      <Text style={st.label}>Aguardando pagamento</Text>
      {!pend.length ? <Text style={st.empty}>Nenhuma cobrança em aberto.</Text> : pend.map((c) => <Item key={c.id} c={c} />)}
      {paid.length ? <Text style={st.label}>Pagas</Text> : null}
      {paid.map((c) => <Item key={c.id} c={c} />)}
    </View>
  );
}

// ---------- Listas ----------
function Lists({ leads }) {
  const tools = useCrmTools();
  const [name, setName] = useState('');
  const nameOf = (id) => (leads.find((l) => l.id === id) || {}).client;
  return (
    <View>
      <Text style={st.help}>Separe seus clientes em listas. Para pôr alguém numa lista, abra o atendimento e vá em "Dados". As listas servem para filtrar as transmissões.</Text>
      <View style={st.inline}>
        <TextInput value={name} onChangeText={setName} placeholder="Nova lista (ex.: Clientes VIP)" placeholderTextColor={colors.muted} maxLength={30} style={{ flex: 1, color: colors.text, paddingVertical: 8 }} />
        <TouchableOpacity style={st.small} onPress={() => { if (name.trim()) { listAdd(name); setName(''); } }}>
          <Text style={st.smallText}>Criar</Text>
        </TouchableOpacity>
      </View>
      {!tools.lists.length ? <Text style={st.empty}>Nenhuma lista ainda.</Text> : null}
      {tools.lists.map((li) => (
        <View key={li.id} style={st.card}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: li.color }} />
            <Text style={{ color: colors.text, fontWeight: '800', flex: 1, marginLeft: 8 }}>{li.name}</Text>
            <Text style={st.rowSub}>{li.leads.length} cliente(s)</Text>
            <TouchableOpacity style={{ padding: 6 }} onPress={() => Alert.alert('Apagar a lista?', 'Os clientes continuam no CRM.', [{ text: 'Voltar', style: 'cancel' }, { text: 'Apagar', style: 'destructive', onPress: () => listRemove(li.id) }])} accessibilityLabel="Apagar lista">
              <Ionicons name="trash-outline" size={17} color={colors.muted} />
            </TouchableOpacity>
          </View>
          {li.leads.length ? <Text style={[st.rowSub, { marginTop: 4 }]} numberOfLines={2}>{li.leads.map(nameOf).filter(Boolean).join(', ')}</Text> : null}
        </View>
      ))}
    </View>
  );
}

// ---------- Guia do negócio ----------
function Guide({ board }) {
  const tools = useCrmTools();
  const g = tools.guide;
  const h = tools.hours;
  const fix = (t) => t.replace(/[^0-9:]/g, '').slice(0, 5);
  return (
    <View>
      <Text style={st.help}>Ajuda as pessoas a encontrarem você e diz quando a mensagem de ausência entra.</Text>
      <View style={[st.card, { flexDirection: 'row', alignItems: 'center' }]}>
        <View style={[st.dot, { backgroundColor: isOpenNow() ? colors.success : colors.muted, marginRight: 8 }]} />
        <Text style={{ color: colors.text, fontWeight: '800' }}>{isOpenNow() ? 'Aberto agora' : 'Fechado agora'}</Text>
      </View>
      <Text style={st.label}>Horário de atendimento</Text>
      <View style={{ flexDirection: 'row' }}>
        <TextInput defaultValue={h.from} onEndEditing={(e) => setHours({ from: fix(e.nativeEvent.text) || '08:00' })} placeholder="08:00" keyboardType="numbers-and-punctuation" placeholderTextColor={colors.muted} style={[st.field, { flex: 1, marginRight: 8 }]} />
        <TextInput defaultValue={h.to} onEndEditing={(e) => setHours({ to: fix(e.nativeEvent.text) || '18:00' })} placeholder="18:00" keyboardType="numbers-and-punctuation" placeholderTextColor={colors.muted} style={[st.field, { flex: 1 }]} />
      </View>
      <View style={{ flexDirection: 'row', marginTop: 10 }}>
        {DAYS.map((d, i) => {
          const on = h.days.includes(i);
          return (
            <TouchableOpacity key={i} style={[st.day, on && st.chipOn]} onPress={() => setHours({ days: on ? h.days.filter((x) => x !== i) : [...h.days, i].sort() })} accessibilityLabel={`Dia ${i}`}>
              <Text style={[st.chipText, on && { color: colors.primaryDark }]}>{d}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <Text style={st.label}>Sobre o negócio</Text>
      <TextInput defaultValue={g.category} onEndEditing={(e) => setGuide({ category: e.nativeEvent.text.trim() })} placeholder="Categoria (ex.: Mercado, Eletricista)" placeholderTextColor={colors.muted} maxLength={40} style={st.field} />
      <TextInput defaultValue={g.address} onEndEditing={(e) => setGuide({ address: e.nativeEvent.text.trim() })} placeholder="Endereço ou região que atende" placeholderTextColor={colors.muted} maxLength={120} style={st.field} />
      <TextInput defaultValue={g.about} onEndEditing={(e) => setGuide({ about: e.nativeEvent.text.trim() })} placeholder="Descrição curta" placeholderTextColor={colors.muted} multiline maxLength={200} style={[st.field, { minHeight: 70, textAlignVertical: 'top' }]} />
    </View>
  );
}

const st = StyleSheet.create({
  section: { color: colors.text, fontWeight: '800', fontSize: 15, marginTop: 6, marginBottom: 8 },
  kpis: { flexDirection: 'row', marginHorizontal: -4, marginBottom: 14 },
  kpi: { flex: 1, backgroundColor: colors.card, borderRadius: 16, padding: 10, marginHorizontal: 4, borderWidth: 1, borderColor: colors.border },
  kpiLine: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  kpiN: { color: colors.text, fontWeight: '800', fontSize: 20, marginRight: 4 },
  kpiL: { color: colors.muted, fontSize: 11.5 },
  box: { backgroundColor: colors.card, borderRadius: 16, marginBottom: 14, ...soft },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 13, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  rowTitle: { color: colors.text, fontWeight: '800', fontSize: 15 },
  rowSub: { color: colors.muted, fontSize: 12.5 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.success },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  help: { color: colors.muted, fontSize: 12.5, marginBottom: 10 },
  label: { color: colors.text, fontWeight: '800', fontSize: 14, marginTop: 18, marginBottom: 6 },
  card: { backgroundColor: colors.card, borderRadius: 14, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: colors.border },
  pick: { flexDirection: 'row', alignItems: 'center', paddingVertical: 9, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, marginTop: 4 },
  inline: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 12, borderWidth: 1, borderColor: colors.borderStrong, paddingLeft: 12, paddingRight: 6, marginTop: 4 },
  small: { backgroundColor: colors.cardAlt, borderRadius: 10, paddingHorizontal: 12, minHeight: 32, justifyContent: 'center' },
  smallText: { color: colors.text, fontWeight: '800', fontSize: 13 },
  field: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, color: colors.text, marginTop: 8 },
  chip: { paddingHorizontal: 12, minHeight: 32, borderRadius: 16, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', marginRight: 6, marginBottom: 6 },
  chipOn: { borderColor: colors.primary, backgroundColor: '#FFFFFF' },
  chipText: { color: colors.text, fontWeight: '700', fontSize: 12.5 },
  day: { flex: 1, minHeight: 36, borderRadius: 10, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', marginRight: 4 },
  primary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, borderRadius: 12, minHeight: 44, paddingHorizontal: 14 },
  primaryText: { color: colors.onPrimary, fontWeight: '800', marginLeft: 6 },
  empty: { color: colors.muted, textAlign: 'center', paddingVertical: 16 },
});
