// Painel da operadora de internet (conta da empresa): pedidos, planos, contrato com anexos e auditoria,
// e o mapa de cobertura (KMZ/KML com as casas viáveis). Os vendedores atendem pela aba Trabalho.
// Servidor: server/src/routes/internet.js.
import React, { useEffect, useState } from 'react';
import { View, TouchableOpacity, Alert, ActivityIndicator, Switch } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Text, TextInput } from '../../responsive';
import { colors, brl } from '../../theme';
import { Screen, Title } from '../../components/ui';
import { api, serverOn, uploadMedia } from '../../api';
import { PedidosInternet, PlanoLinha, s } from '../../components/InternetKit';

const CAMPOS = '{{cliente.nome}} {{cliente.cpf}} {{cliente.nascimento}} {{cliente.email}} {{cliente.telefone}} {{endereco}} {{cep}} {{plano.nome}} {{plano.velocidade}} {{plano.preco}} {{plano.instalacao}} {{plano.fidelidade}} {{operadora.nome}} {{operadora.cnpj}} {{data}}';

export default function InternetEmpresaScreen() {
  const [aba, setAba] = useState('pedidos');
  if (!serverOn()) return <Screen><Title>Internet</Title><Text style={s.meta}>Disponível com o servidor do Realyz.</Text></Screen>;
  return (
    <Screen>
      <Title sub="Venda dos seus planos pelo Realyz, com contrato assinado e documentação pronta">Internet</Title>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 }}>
        {[['pedidos', 'Pedidos'], ['planos', 'Planos'], ['contrato', 'Contrato'], ['cobertura', 'Cobertura']].map(([k, l]) => (
          <TouchableOpacity key={k} onPress={() => setAba(k)} style={[s.chip, aba === k && s.chipOn]}>
            <Text style={[s.chipT, aba === k && { color: colors.primaryDark, fontWeight: '800' }]}>{l}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {aba === 'pedidos' ? <><ChaveAuditoria /><PedidosInternet call={api} /></> : aba === 'planos' ? <Planos /> : aba === 'contrato' ? <ContratoForm /> : <Cobertura />}
    </Screen>
  );
}

// Ligar e desligar a auditoria (também fica na aba Contrato).
function ChaveAuditoria() {
  const [on, setOn] = useState(null);
  useEffect(() => { api('GET', '/internet/operadora', undefined, { 'Cache-Control': 'no-cache' }).then((c) => setOn(!!c.auditoria)).catch(() => {}); }, []);
  if (on === null) return null;
  const mudar = (v) => api('PUT', '/internet/operadora', { auditoria: v }).then((c) => setOn(!!c.auditoria)).catch((e) => Alert.alert('Não salvou', e.message));
  return (
    <View style={[s.pedido, { flexDirection: 'row', alignItems: 'center' }]}>
      <View style={{ flex: 1 }}>
        <Text style={s.planoNome}>Auditoria {on ? 'ligada' : 'desligada'}</Text>
        <Text style={s.meta}>{on ? 'O pedido só é aprovado depois da ligação gravada (botão "Iniciar auditoria" na conversa).' : 'Os pedidos seguem direto, sem ligação gravada.'}</Text>
      </View>
      <Switch value={on} onValueChange={mudar} trackColor={{ true: colors.primary }} />
    </View>
  );
}

const VAZIO = { nome: '', velocidade: '', preco: '', instalacao: '0', fidelidadeMeses: '12', cidades: '', descricao: '', ativo: true };
function Planos() {
  const [lista, setLista] = useState(null);
  const [form, setForm] = useState(null);
  const carregar = () => api('GET', '/internet/planos', undefined, { 'Cache-Control': 'no-cache' }).then(setLista).catch((e) => Alert.alert('Planos', e.message));
  useEffect(() => { carregar(); }, []);
  const salvar = () => {
    const body = { ...form, preco: Number(String(form.preco).replace(',', '.')), instalacao: Number(String(form.instalacao || 0).replace(',', '.')), fidelidadeMeses: Number(form.fidelidadeMeses || 0), cidades: String(form.cidades || '').split(',').map((x) => x.trim()).filter(Boolean) };
    (form.id ? api('PUT', `/internet/planos/${form.id}`, body) : api('POST', '/internet/planos', body))
      .then(() => (setForm(null), carregar()))
      .catch((e) => Alert.alert('Não salvou', e.message));
  };
  const campo = (k, ph, extra = {}) => <TextInput value={String(form[k] ?? '')} onChangeText={(t) => setForm((f) => ({ ...f, [k]: t }))} placeholder={ph} placeholderTextColor={colors.muted} style={s.input} {...extra} />;
  if (form)
    return (
      <View style={s.pedido}>
        <Text style={s.planoNome}>{form.id ? 'Editar plano' : 'Novo plano'}</Text>
        {campo('nome', 'Nome do plano (ex.: Fibra 600)')}
        {campo('velocidade', 'Velocidade (ex.: 600 Mega)')}
        {campo('preco', 'Mensalidade em R$ (ex.: 99,90)', { keyboardType: 'decimal-pad' })}
        {campo('instalacao', 'Taxa de instalação em R$ (0 = grátis)', { keyboardType: 'decimal-pad' })}
        {campo('fidelidadeMeses', 'Fidelidade em meses (0 = sem)', { keyboardType: 'number-pad' })}
        {campo('cidades', 'Cidades, separadas por vírgula (vazio = todas)')}
        {campo('descricao', 'Detalhes (Wi-Fi, apps inclusos...)')}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
          <Switch value={!!form.ativo} onValueChange={(v) => setForm((f) => ({ ...f, ativo: v }))} trackColor={{ true: colors.primary }} />
          <Text style={[s.txt, { marginLeft: 8 }]}>À venda</Text>
        </View>
        <View style={{ flexDirection: 'row', marginTop: 10 }}>
          <TouchableOpacity onPress={() => setForm(null)} style={[s.btnL, { flex: 1, marginRight: 8, marginTop: 0 }]}><Text style={s.btnLT}>Cancelar</Text></TouchableOpacity>
          <TouchableOpacity onPress={salvar} style={[s.btnP, { flex: 1, alignItems: 'center' }]}><Text style={s.btnPT}>Salvar</Text></TouchableOpacity>
        </View>
      </View>
    );
  return (
    <View>
      <TouchableOpacity onPress={() => setForm({ ...VAZIO })} style={[s.btnP, { marginLeft: 0, alignItems: 'center' }]}><Text style={s.btnPT}>+ Novo plano</Text></TouchableOpacity>
      {!lista ? <ActivityIndicator color={colors.primary} style={{ marginTop: 10 }} /> : !lista.length ? <Text style={[s.meta, { marginTop: 8 }]}>Cadastre os seus planos. Eles aparecem na vitrine depois que o contrato estiver carregado.</Text> : null}
      {(lista || []).map((p) => (
        <View key={p.id} style={!p.ativo && { opacity: 0.55 }}>
          <PlanoLinha p={p} botao="Editar" onPress={() => setForm({ ...p, preco: String(p.preco).replace('.', ','), instalacao: String(p.instalacao).replace('.', ','), fidelidadeMeses: String(p.fidelidadeMeses), cidades: (p.cidades || []).join(', ') })} />
          {p.cidades && p.cidades.length ? <Text style={s.meta}>Cidades: {p.cidades.join(', ')}</Text> : null}
        </View>
      ))}
    </View>
  );
}

// Contrato da operadora (texto com os campos {{...}}), anexos em PDF, auditoria e foto do documento.
// Usado pela própria operadora e pelo administrador do Realyz (adminCompanyId: carrega em nome dela).
export function ContratoForm({ adminCompanyId }) {
  const [cfg, setCfg] = useState(null);
  const [texto, setTexto] = useState('');
  const [anexos, setAnexos] = useState([]);
  const [nomeAnexo, setNomeAnexo] = useState('');
  const [salvando, setSalvando] = useState(false);
  const rotaGet = adminCompanyId ? `/admin/internet/operadoras/${adminCompanyId}` : '/internet/operadora';
  const rotaPut = adminCompanyId ? `/admin/internet/operadoras/${adminCompanyId}/config` : '/internet/operadora';
  useEffect(() => {
    api('GET', rotaGet, undefined, { 'Cache-Control': 'no-cache' })
      .then((c) => (setCfg(c), setTexto(c.contratoModelo || ''), setAnexos((c.anexos || []).map((a) => ({ nome: a.nome, media: a.url })))))
      .catch((e) => Alert.alert('Contrato', e.message));
  }, [adminCompanyId]);
  const addPdf = async () => {
    if (!nomeAnexo.trim()) return Alert.alert('Anexo', 'Escreva o nome do documento (ex.: Termo de fidelidade).');
    try {
      const r = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true });
      if (r.canceled || !r.assets || !r.assets[0]) return;
      const url = await uploadMedia(r.assets[0].uri, 'application/pdf', 'privado');
      setAnexos((l) => [...l, { nome: nomeAnexo.trim(), media: url.replace(/^https?:\/\/[^/]+/, '') }]);
      setNomeAnexo('');
    } catch (e) { Alert.alert('Anexo', e.message); }
  };
  const salvar = (extra = {}) => {
    setSalvando(true);
    api('PUT', rotaPut, { contratoModelo: texto, anexos, ...extra })
      .then((c) => (setCfg(c), Alert.alert('Salvo ✅', `Contrato na versão ${c.contratoVersao}.`)))
      .catch((e) => Alert.alert('Não salvou', e.message))
      .finally(() => setSalvando(false));
  };
  const alternar = (k, v) => api('PUT', rotaPut, { [k]: v }).then(setCfg).catch((e) => Alert.alert('Não salvou', e.message));
  if (!cfg) return <ActivityIndicator color={colors.primary} />;
  return (
    <View>
      <View style={s.pedido}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={[s.txt, { flex: 1 }]}>Auditoria: chamada gravada antes de aprovar o pedido</Text>
          <Switch value={!!cfg.auditoria} onValueChange={(v) => alternar('auditoria', v)} trackColor={{ true: colors.primary }} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
          <Text style={[s.txt, { flex: 1 }]}>Pedir a foto do documento do cliente</Text>
          <Switch value={!!cfg.pedeDocumento} onValueChange={(v) => alternar('pedeDocumento', v)} trackColor={{ true: colors.primary }} />
        </View>
        {cfg.comissao != null ? <Text style={[s.meta, { marginTop: 8 }]}>Comissão do Realyz: {brl(cfg.comissao)} por instalação, depois de {cfg.comissaoDias} dias sem cancelamento.</Text> : null}
      </View>
      <Text style={s.label}>Contrato de adesão (versão {cfg.contratoVersao || 0})</Text>
      <Text style={s.meta}>Cole o texto do contrato. Onde entra um dado, use os campos, e o Realyz preenche sozinho para cada cliente: {CAMPOS}</Text>
      <TextInput value={texto} onChangeText={setTexto} multiline placeholder="Texto completo do contrato" placeholderTextColor={colors.muted} style={[s.input, { minHeight: 220, textAlignVertical: 'top' }]} />
      <Text style={s.label}>Anexos em PDF</Text>
      {anexos.map((a, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 4 }}>
          <Text style={[s.txt, { flex: 1 }]} numberOfLines={1}>📄 {a.nome}</Text>
          <TouchableOpacity onPress={() => setAnexos((l) => l.filter((_, j) => j !== i))}><Text style={{ color: colors.muted, fontSize: 12 }}>Tirar</Text></TouchableOpacity>
        </View>
      ))}
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <TextInput value={nomeAnexo} onChangeText={setNomeAnexo} placeholder="Nome (ex.: Plano de serviço)" placeholderTextColor={colors.muted} style={[s.input, { flex: 1 }]} />
        <TouchableOpacity onPress={addPdf} style={[s.btnL, { marginLeft: 8, marginTop: 6 }]}><Text style={s.btnLT}>+ PDF</Text></TouchableOpacity>
      </View>
      <TouchableOpacity onPress={() => salvar()} disabled={salvando} style={[s.btnP, { marginLeft: 0, marginTop: 14, alignItems: 'center' }]}>
        {salvando ? <ActivityIndicator color="#fff" /> : <Text style={s.btnPT}>Salvar contrato e anexos</Text>}
      </TouchableOpacity>
    </View>
  );
}

function Cobertura() {
  const [cfg, setCfg] = useState(null);
  const [mapa, setMapa] = useState({ cep: '', rua: '', numero: '' });
  const [enviando, setEnviando] = useState(false);
  const carregar = () => api('GET', '/internet/operadora', undefined, { 'Cache-Control': 'no-cache' }).then(setCfg).catch(() => setCfg({}));
  useEffect(() => { carregar(); }, []);
  const importar = async () => {
    try {
      const r = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
      if (r.canceled || !r.assets || !r.assets[0]) return;
      if (!/\.(kmz|kml)$/i.test(r.assets[0].name || '')) return Alert.alert('Arquivo', 'Escolha o arquivo .kmz ou .kml da operadora.');
      setEnviando(true);
      const buf = await (await fetch(r.assets[0].uri)).arrayBuffer();
      const q = new URLSearchParams(Object.entries(mapa).filter(([, v]) => v.trim())).toString();
      const res = await api('POST', `/internet/viabilidade/importar${q ? `?${q}` : ''}`, buf, { 'Content-Type': 'application/octet-stream' });
      Alert.alert('Mapa importado ✅', `${res.total} casas na base · ${res.comEndereco} com endereço · ${res.comGps} com localização.`);
      carregar();
    } catch (e) {
      Alert.alert('Não importou', e.message);
    } finally {
      setEnviando(false);
    }
  };
  const v = cfg && cfg.viabilidade;
  return (
    <View>
      <View style={s.pedido}>
        <Text style={s.planoNome}>Mapa de cobertura (casas viáveis)</Text>
        <Text style={s.meta}>Envie o KMZ ou KML com as casas que têm rede (HP). O cliente pesquisa por CEP e número, rua e número ou localização e vê só “tem” ou “não tem”. Cada arquivo novo substitui o anterior.</Text>
        {v ? <Text style={[s.txt, { marginTop: 8 }]}>{v.total ? `${v.total} casas na base · ${v.comEndereco} com endereço · ${v.comGps} com localização` : 'Nenhum mapa enviado ainda.'}</Text> : <ActivityIndicator color={colors.primary} />}
      </View>
      <Text style={s.label}>Nomes dos campos no arquivo (só se forem diferentes do comum)</Text>
      <Text style={s.meta}>O Realyz reconhece CEP, LOGRADOURO/RUA e NUMERO. Se o arquivo usa outros nomes, escreva aqui.</Text>
      {[['cep', 'Campo do CEP'], ['rua', 'Campo da rua'], ['numero', 'Campo do número']].map(([k, ph]) => (
        <TextInput key={k} value={mapa[k]} onChangeText={(t) => setMapa((m) => ({ ...m, [k]: t }))} placeholder={ph} placeholderTextColor={colors.muted} style={s.input} autoCapitalize="characters" />
      ))}
      <TouchableOpacity onPress={importar} disabled={enviando} style={[s.btnP, { marginLeft: 0, marginTop: 14, alignItems: 'center' }]}>
        {enviando ? <ActivityIndicator color="#fff" /> : <Text style={s.btnPT}>Enviar KMZ / KML</Text>}
      </TouchableOpacity>
    </View>
  );
}
