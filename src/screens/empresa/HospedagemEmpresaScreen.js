// Painel da hospedagem (conta de empresa): anúncios, reservas com a ficha dos hóspedes, check-in e
// check-out, e a ligação direta com a FNRH (Ficha Nacional de Registro de Hóspedes).
// Servidor: server/src/routes/hospedagem.js e server/src/fnrh.js.
import React, { useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, Switch, Image, ScrollView } from 'react-native';
import { Text, TextInput } from '../../responsive';
import { Ionicons } from '@expo/vector-icons';
import { colors, brl, soft } from '../../theme';
import { Screen, Title } from '../../components/ui';
import { serverOn, uploadMedia, mediaUrl } from '../../api';
import { pickPhotos } from './ProductForm';
import {
  minhaHospedagem, salvarAnuncio, removerAnuncio, fazerCheckin, fazerCheckout, marcarNoShow, enviarFichaFnrh,
  salvarFnrh, testarFnrh, desligarFnrh, cancelarReserva, dataCurta, STATUS_RESERVA, STATUS_FNRH,
} from '../../serverHospedagem';

const TIPOS = [
  { key: 'hotel', label: 'Hotel' },
  { key: 'pousada', label: 'Pousada' },
  { key: 'hostel', label: 'Hostel' },
  { key: 'temporada', label: 'Temporada' },
  { key: 'quarto', label: 'Quarto mensal' },
];
const MEIO = ['hotel', 'pousada', 'hostel'];
const VAZIO = { tipo: 'pousada', nome: '', cidade: 'Passo Fundo', endereco: '', descricao: '', preco: '', capacidade: '2', unidades: '1', regraHospedes: 'titular', aceitaMenores: true, cadastur: '', comodidades: [], fotos: [] };
const GEN = { MULHER: 'Mulher', HOMEM: 'Homem', OUTRO: 'Outro', NAOINFORMADO: 'Não informado' };

export default function HospedagemEmpresaScreen() {
  const [d, setD] = useState(null);
  const [erro, setErro] = useState(null);
  const [form, setForm] = useState(null);
  const [aba, setAba] = useState('reservas');
  const [salvando, setSalvando] = useState(false);
  const carregar = () => minhaHospedagem().then((x) => (setD(x), setErro(null))).catch((e) => setErro(e.message || 'Não deu para carregar.'));
  useEffect(() => {
    if (serverOn()) carregar();
  }, []);
  const falha = (e) => Alert.alert('Não deu certo', (e && e.message) || 'Tente de novo.');

  if (!serverOn()) {
    return (
      <Screen>
        <Title sub="Hotéis, pousadas e temporada no Realyz">Hospedagem</Title>
        <Text style={st.meta}>Entre com a conta de verdade da empresa para anunciar.</Text>
      </Screen>
    );
  }
  if (!d) return <Screen>{erro ? <Text style={st.meta}>{erro}</Text> : <ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} />}</Screen>;
  if (!d.empresa) {
    return (
      <Screen>
        <Title sub="Hotéis, pousadas e temporada no Realyz">Hospedagem</Title>
        <Text style={st.meta}>Só contas de empresa (CNPJ, inclusive MEI) anunciam hospedagem.</Text>
      </Screen>
    );
  }

  const gravar = async () => {
    setSalvando(true);
    try {
      const fotos = [];
      for (const u of form.fotos) fotos.push(/^(https?:)?\/\//.test(u) || u.startsWith('/') ? u : await uploadMedia(u, /\.png(\?|$)/i.test(u) ? 'image/png' : 'image/jpeg'));
      await salvarAnuncio({ ...form, fotos, preco: Number(String(form.preco).replace(',', '.')), capacidade: parseInt(form.capacidade, 10) || 1, unidades: parseInt(form.unidades, 10) || 1 });
      setForm(null);
      carregar();
    } catch (e) {
      falha(e);
    } finally {
      setSalvando(false);
    }
  };
  const meio = form && MEIO.includes(form.tipo);
  const proximas = d.reservas.filter((r) => ['confirmada', 'hospedado'].includes(r.status));
  const outras = d.reservas.filter((r) => !['confirmada', 'hospedado'].includes(r.status));
  const temMeio = d.anuncios.some((a) => a.meioHospedagem);

  return (
    <Screen>
      <Title sub="Reservas com hóspede verificado e a ficha do hóspede pronta">Hospedagem · {d.empresa.name}</Title>
      <View style={st.abas}>
        {[
          ['reservas', `Reservas · ${proximas.length}`],
          ['anuncios', `Anúncios · ${d.anuncios.length}`],
          ['fnrh', 'FNRH'],
        ].map(([k, label]) => (
          <TouchableOpacity key={k} onPress={() => setAba(k)} style={st.aba}>
            <Text style={[st.abaT, aba === k && st.abaOn]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {aba === 'reservas' ? (
        <>
          {!proximas.length ? <Text style={st.meta}>Nenhuma reserva em andamento. Assim que alguém reservar, aparece aqui e chega um aviso no celular.</Text> : null}
          {proximas.map((r) => <Reserva key={r.id} r={r} onMudou={carregar} falha={falha} />)}
          {outras.length ? <Text style={[st.h, { marginTop: 18 }]}>Anteriores</Text> : null}
          {outras.slice(0, 30).map((r) => <Reserva key={r.id} r={r} onMudou={carregar} falha={falha} />)}
        </>
      ) : null}

      {aba === 'anuncios' ? (
        <>
          <TouchableOpacity onPress={() => setForm({ ...VAZIO })} style={[st.add, { alignSelf: 'flex-start', marginBottom: 10 }]} accessibilityLabel="Novo anúncio">
            <Ionicons name="add" size={16} color="#1A1200" />
            <Text style={st.addT}>Anunciar quarto ou casa</Text>
          </TouchableOpacity>
          {form ? (
            <View style={st.form}>
              <Text style={st.formT}>{form.id ? 'Editar anúncio' : 'Novo anúncio'}</Text>
              <View style={st.chips}>
                {TIPOS.map((t) => <Chip key={t.key} on={form.tipo === t.key} label={t.label} onPress={() => setForm({ ...form, tipo: t.key })} />)}
              </View>
              <Text style={st.dica}>
                {meio
                  ? 'Hotel, pousada e hostel: o hóspede preenche a ficha de todos (FNRH) na reserva. Cadastre cada tipo de quarto e quantos iguais você tem.'
                  : 'Temporada e quarto: o titular verificado responde pelo grupo. Você escolhe se exige todos os adultos verificados.'}
              </Text>
              <Campo label={form.tipo === 'quarto' ? 'Nome (ex.: Quarto perto da UPF)' : meio ? 'Tipo de quarto (ex.: Suíte casal)' : 'Nome (ex.: Casa com pátio)'} value={form.nome} onChange={(v) => setForm({ ...form, nome: v })} maxLength={80} />
              <Campo label="Cidade" value={form.cidade} onChange={(v) => setForm({ ...form, cidade: v })} maxLength={60} />
              <Campo label="Endereço" value={form.endereco} onChange={(v) => setForm({ ...form, endereco: v })} maxLength={160} />
              <Campo label="Descrição" value={form.descricao} onChange={(v) => setForm({ ...form, descricao: v })} multiline maxLength={1500} />
              <View style={{ flexDirection: 'row' }}>
                <View style={{ flex: 1, marginRight: 6 }}>
                  <Campo label={form.tipo === 'quarto' ? 'Valor do mês (R$)' : 'Diária (R$)'} value={form.preco} onChange={(v) => setForm({ ...form, preco: v })} keyboardType="decimal-pad" />
                </View>
                <View style={{ flex: 1, marginRight: meio ? 6 : 0 }}>
                  <Campo label="Pessoas" value={form.capacidade} onChange={(v) => setForm({ ...form, capacidade: v })} keyboardType="number-pad" maxLength={2} />
                </View>
                {meio ? (
                  <View style={{ flex: 1 }}>
                    <Campo label="Quartos iguais" value={form.unidades} onChange={(v) => setForm({ ...form, unidades: v })} keyboardType="number-pad" maxLength={3} />
                  </View>
                ) : null}
              </View>
              {meio ? <Campo label="Número do Cadastur" value={form.cadastur} onChange={(v) => setForm({ ...form, cadastur: v })} maxLength={30} /> : null}
              {!meio ? (
                <View style={st.chips}>
                  <Chip on={form.regraHospedes === 'titular'} label="Só o titular verificado" onPress={() => setForm({ ...form, regraHospedes: 'titular' })} />
                  <Chip on={form.regraHospedes === 'todos'} label="Todos os adultos verificados" onPress={() => setForm({ ...form, regraHospedes: 'todos' })} />
                </View>
              ) : null}
              <View style={[st.linha, { marginVertical: 6 }]}>
                <Text style={[st.meta, { flex: 1, color: colors.text }]}>Recebe menores de 18 anos (com o responsável)</Text>
                <Switch value={form.aceitaMenores} onValueChange={(v) => setForm({ ...form, aceitaMenores: v })} />
              </View>
              <Text style={st.label}>Comodidades</Text>
              <View style={st.chips}>
                {(d.comodidades || []).map((c) => (
                  <Chip key={c} on={form.comodidades.includes(c)} label={c} onPress={() => setForm({ ...form, comodidades: form.comodidades.includes(c) ? form.comodidades.filter((x) => x !== c) : [...form.comodidades, c] })} />
                ))}
              </View>
              <Text style={st.label}>Fotos · {form.fotos.length}/10</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {form.fotos.map((u) => (
                  <TouchableOpacity key={u} onPress={() => setForm({ ...form, fotos: form.fotos.filter((x) => x !== u) })} accessibilityLabel="Tirar foto">
                    <Image source={{ uri: mediaUrl(u) }} style={st.mini} />
                  </TouchableOpacity>
                ))}
                {form.fotos.length < 10 ? (
                  <TouchableOpacity onPress={async () => setForm({ ...form, fotos: [...form.fotos, ...(await pickPhotos(10 - form.fotos.length))].slice(0, 10) })} style={[st.mini, st.maisFoto]} accessibilityLabel="Adicionar fotos">
                    <Ionicons name="camera-outline" size={20} color={colors.primary} />
                  </TouchableOpacity>
                ) : null}
              </ScrollView>
              <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 10 }}>
                <TouchableOpacity onPress={() => setForm(null)} style={{ padding: 10, marginRight: 8 }}>
                  <Text style={{ color: colors.muted, fontWeight: '700' }}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={gravar} disabled={salvando} style={[st.add, { paddingHorizontal: 18 }]}>
                  {salvando ? <ActivityIndicator color="#1A1200" size="small" /> : <Text style={st.addT}>Salvar</Text>}
                </TouchableOpacity>
              </View>
            </View>
          ) : null}
          {d.anuncios.map((a) => (
            <View key={a.id} style={[st.item, a.status === 'pausado' && { opacity: 0.6 }]}>
              <TouchableOpacity style={{ flex: 1 }} onPress={() => setForm({ ...a, preco: String(a.preco), capacidade: String(a.capacidade), unidades: String(a.unidades) })}>
                <Text style={st.itemT} numberOfLines={1}>{a.nome}{a.status === 'pausado' ? '  · pausado' : ''}</Text>
                <Text style={st.meta}>{a.tipoLabel} · {brl(a.preco)}{a.unidade === 'mes' ? '/mês' : '/noite'} · até {a.capacidade} pessoas{a.unidades > 1 ? ` · ${a.unidades} quartos` : ''}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => salvarAnuncio({ ...a, status: a.status === 'pausado' ? 'ativo' : 'pausado' }).then(carregar).catch(falha)} style={st.icon} accessibilityLabel={a.status === 'pausado' ? 'Voltar a mostrar' : 'Pausar'}>
                <Ionicons name={a.status === 'pausado' ? 'play' : 'pause'} size={16} color={colors.text} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => Alert.alert('Remover', `${a.nome} sai do Realyz.`, [{ text: 'Cancelar', style: 'cancel' }, { text: 'Remover', style: 'destructive', onPress: () => removerAnuncio(a.id).then(carregar).catch(falha) }])} style={st.icon} accessibilityLabel="Remover">
                <Ionicons name="trash-outline" size={16} color={colors.danger} />
              </TouchableOpacity>
            </View>
          ))}
          {!d.anuncios.length && !form ? <Text style={st.meta}>Nenhum anúncio ainda. Hotel e pousada: cadastre cada tipo de quarto. Temporada: a casa ou o apartamento.</Text> : null}
        </>
      ) : null}

      {aba === 'fnrh' ? <PainelFnrh fnrh={d.fnrh} log={d.fnrhLog || []} temMeio={temMeio} onMudou={carregar} falha={falha} /> : null}
    </Screen>
  );
}

function Reserva({ r, onMudou, falha }) {
  const [aberta, setAberta] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const fazer = (fn, pergunta) => {
    const ir = () => (setOcupado(true), fn(r.id).then(onMudou).catch(falha).finally(() => setOcupado(false)));
    pergunta ? Alert.alert(pergunta[0], pergunta[1], [{ text: 'Voltar', style: 'cancel' }, { text: pergunta[2], onPress: ir }]) : ir();
  };
  const fnrh = STATUS_FNRH[r.fnrh.status];
  return (
    <View style={[st.reserva, soft]}>
      <TouchableOpacity onPress={() => setAberta(!aberta)} accessibilityLabel={`Reserva de ${r.cliente.nome}`}>
        <View style={st.linha}>
          <Text style={[st.itemT, { flex: 1 }]} numberOfLines={1}>{r.cliente.nome} · {r.anuncio}</Text>
          <Ionicons name={aberta ? 'chevron-up' : 'chevron-down'} size={16} color={colors.muted} />
        </View>
        <Text style={st.meta}>{dataCurta(r.entrada)} → {dataCurta(r.saida)} · {r.adultos} adulto{r.adultos > 1 ? 's' : ''}{r.menores ? ` e ${r.menores} menor${r.menores > 1 ? 'es' : ''}` : ''} · {brl(r.valor)}</Text>
        <Text style={[st.meta, { color: r.status === 'hospedado' ? colors.success : colors.muted }]}>{STATUS_RESERVA[r.status]}{r.pagamento === 'retida' ? ' · pagamento retido até o check-in' : r.pagamento === 'liberada' ? ' · pagamento liberado' : ''}</Text>
        {fnrh ? <Text style={[st.meta, { color: r.fnrh.status === 'erro' ? colors.danger : r.fnrh.status === 'enviada' ? colors.success : colors.primaryDark }]}>FNRH: {fnrh}{r.fnrh.erro ? ` (${r.fnrh.erro})` : ''}</Text> : null}
      </TouchableOpacity>
      {aberta ? (
        <View style={{ marginTop: 8 }}>
          {r.dadosApagados ? <Text style={st.meta}>Os dados pessoais desta reserva já foram apagados (90 dias após o fim).</Text> : null}
          {r.hospedes.map((h, i) => <Ficha key={i} h={h} meio={r.meioHospedagem} />)}
        </View>
      ) : null}
      <View style={[st.linha, { flexWrap: 'wrap', marginTop: 8 }]}>
        {ocupado ? <ActivityIndicator color={colors.primary} /> : null}
        {r.status === 'confirmada' ? <Acao label="Check-in" icon="log-in-outline" onPress={() => fazer(fazerCheckin, ['Check-in', `${r.cliente.nome} chegou? O pagamento é liberado para a sua carteira.`, 'Fazer check-in'])} /> : null}
        {r.status === 'hospedado' ? <Acao label="Check-out" icon="log-out-outline" onPress={() => fazer(fazerCheckout)} /> : null}
        {r.meioHospedagem && ['manual', 'erro'].includes(r.fnrh.status) && !r.dadosApagados ? <Acao label="Enviar à FNRH" icon="cloud-upload-outline" onPress={() => fazer(enviarFichaFnrh)} /> : null}
        {r.status === 'confirmada' ? <Acao label="Não compareceu" icon="person-remove-outline" onPress={() => fazer(marcarNoShow, ['Não compareceu', 'Use a partir do dia seguinte à entrada. O valor da reserva vai para você.', 'Confirmar'])} /> : null}
        {r.status === 'confirmada' ? <Acao label="Cancelar" icon="close-outline" perigo onPress={() => fazer(cancelarReserva, ['Cancelar reserva', 'O hóspede recebe o valor de volta, inteiro.', 'Cancelar reserva'])} /> : null}
      </View>
    </View>
  );
}

function Ficha({ h, meio }) {
  const f = h.ficha;
  const r = f && f.residencia;
  return (
    <View style={st.ficha}>
      <Text style={st.itemT}>{h.nome}{h.principal ? ' · titular' : ''}{h.menor ? ' · menor' : ''}{h.verificado ? ' · verificado' : ''}</Text>
      {meio && f ? (
        <>
          <Text style={st.meta}>{f.documento ? `${f.documento.tipo === 'CPF' ? 'CPF' : 'Passaporte'} ${f.documento.numero}` : ''} · nasc. {f.nascimento ? f.nascimento.split('-').reverse().join('/') : '—'} · {GEN[f.genero] || ''} · {f.nacionalidade}</Text>
          {r ? <Text style={st.meta}>{[r.logradouro, r.numero, r.bairro, r.cidade && `${r.cidade}${r.uf ? ' - ' + r.uf : ''}`, r.cep].filter(Boolean).join(', ')}</Text> : null}
          {f.telefone ? <Text style={st.meta}>Tel. {f.telefone}</Text> : null}
        </>
      ) : f && f.telefone ? <Text style={st.meta}>Tel. {f.telefone}</Text> : null}
    </View>
  );
}

// Ligação com a FNRH: a chave da API que o hotel gera no módulo do meio de hospedagem (gov.br).
function PainelFnrh({ fnrh, log, temMeio, onMudou, falha }) {
  const [f, setF] = useState({ ambiente: fnrh && fnrh.ambiente ? fnrh.ambiente : 'homologacao', usuario: (fnrh && fnrh.usuario) || '', senha: '', cpfSolicitante: '', automatico: fnrh ? fnrh.automatico !== false : true });
  const [ocupado, setOcupado] = useState(false);
  const ligado = fnrh && fnrh.ligado;
  const salvar = () => {
    setOcupado(true);
    salvarFnrh({ ...f, senha: f.senha || undefined, cpfSolicitante: f.cpfSolicitante || undefined })
      .then(() => testarFnrh())
      .then((x) => (onMudou(), Alert.alert(x.teste && x.teste.ok ? 'FNRH ligada' : 'A FNRH não aceitou', (x.teste && x.teste.mensagem) || '')))
      .catch(falha)
      .finally(() => setOcupado(false));
  };
  return (
    <View>
      <View style={[st.form, { backgroundColor: colors.primaryLight, borderColor: colors.primaryLight }]}>
        <Text style={st.formT}>Ficha do hóspede direto na FNRH</Text>
        <Text style={st.dica}>
          Hotéis, pousadas e hostels precisam registrar todos os hóspedes na FNRH Digital. Com a chave da API ligada aqui, cada reserva feita pelo Realyz já vai para a FNRH com os dados de todos, e o check-in e o check-out também. Sem a chave, a ficha fica pronta em cada reserva para a recepção conferir e enviar.
        </Text>
        <Text style={st.dica}>
          Como pegar a chave: entre em fnrh.turismo.serpro.gov.br (Módulo Meios de Hospedagem) com o gov.br do administrador do hotel, abra o menu da API e gere a chave. Cole aqui o usuário e a senha que aparecerem. Comece pelo ambiente de homologação (teste) e passe para produção depois do teste aprovado.
        </Text>
        <Text style={[st.dica, { fontWeight: '700' }]}>A responsabilidade pelos dados enviados continua sendo do meio de hospedagem. O Realyz guarda a chave e as fichas cifradas e apaga os dados pessoais 90 dias depois do fim da reserva.</Text>
      </View>
      {!temMeio ? <Text style={st.meta}>Você ainda não tem anúncio de hotel, pousada ou hostel. Temporada e quarto mensal não usam a FNRH.</Text> : null}
      {ligado ? (
        <Text style={[st.meta, { color: fnrh.teste && fnrh.teste.ok ? colors.success : colors.danger, marginBottom: 6 }]}>
          {fnrh.teste ? (fnrh.teste.ok ? `Ligada (${fnrh.ambiente === 'producao' ? 'produção' : 'homologação'}) · chave aprovada` : `Chave recusada: ${fnrh.teste.mensagem}`) : 'Chave salva, falta testar'} · operador {fnrh.cpfSolicitante}
        </Text>
      ) : null}
      <View style={st.form}>
        <View style={st.chips}>
          <Chip on={f.ambiente === 'homologacao'} label="Homologação (teste)" onPress={() => setF({ ...f, ambiente: 'homologacao' })} />
          <Chip on={f.ambiente === 'producao'} label="Produção" onPress={() => setF({ ...f, ambiente: 'producao' })} />
        </View>
        <Campo label="Usuário da chave da API" value={f.usuario} onChange={(v) => setF({ ...f, usuario: v })} autoCapitalize="none" maxLength={120} />
        <Campo label={ligado ? 'Senha da chave (deixe vazio para manter)' : 'Senha da chave da API'} value={f.senha} onChange={(v) => setF({ ...f, senha: v })} secureTextEntry autoCapitalize="none" maxLength={300} />
        <Campo label={ligado ? 'CPF do operador (deixe vazio para manter)' : 'CPF de quem gerou a chave no gov.br'} value={f.cpfSolicitante} onChange={(v) => setF({ ...f, cpfSolicitante: v })} keyboardType="number-pad" maxLength={14} />
        <View style={[st.linha, { marginVertical: 6 }]}>
          <Text style={[st.meta, { flex: 1, color: colors.text }]}>Enviar sozinho a cada reserva</Text>
          <Switch value={f.automatico} onValueChange={(v) => setF({ ...f, automatico: v })} />
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 4 }}>
          {ligado ? (
            <TouchableOpacity onPress={() => desligarFnrh().then(onMudou).catch(falha)} style={{ padding: 10, marginRight: 8 }}>
              <Text style={{ color: colors.danger, fontWeight: '700' }}>Desligar</Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity onPress={salvar} disabled={ocupado} style={[st.add, { paddingHorizontal: 18 }]}>
            {ocupado ? <ActivityIndicator color="#1A1200" size="small" /> : <Text style={st.addT}>Salvar e testar</Text>}
          </TouchableOpacity>
        </View>
      </View>
      {log.length ? <Text style={st.h}>Últimos envios</Text> : null}
      {log.map((l, i) => (
        <Text key={i} style={[st.meta, { color: l.ok ? colors.muted : colors.danger }]}>
          {new Date(l.at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} · {l.acao} · {l.ok ? 'ok' : l.mensagem}
        </Text>
      ))}
    </View>
  );
}

function Acao({ label, icon, onPress, perigo }) {
  return (
    <TouchableOpacity onPress={onPress} style={[st.acao, perigo && { backgroundColor: '#FCEAEA' }]} accessibilityLabel={label}>
      <Ionicons name={icon} size={14} color={perigo ? colors.danger : colors.primaryDark} />
      <Text style={[st.acaoT, perigo && { color: colors.danger }]}>{label}</Text>
    </TouchableOpacity>
  );
}
function Campo({ label, value, onChange, ...p }) {
  return (
    <View style={{ marginBottom: 8 }}>
      <Text style={st.label}>{label}</Text>
      <TextInput value={String(value ?? '')} onChangeText={onChange} style={st.field} placeholderTextColor={colors.muted} {...p} />
    </View>
  );
}
function Chip({ on, label, onPress }) {
  return (
    <TouchableOpacity onPress={onPress} style={[st.chip, on && st.chipOn]} accessibilityLabel={label}>
      <Text style={[st.chipT, on && { color: colors.primaryDark, fontWeight: '800' }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const st = StyleSheet.create({
  h: { color: colors.text, fontWeight: '800', fontSize: 15, marginBottom: 6 },
  linha: { flexDirection: 'row', alignItems: 'center' },
  abas: { flexDirection: 'row', marginBottom: 12 },
  aba: { marginRight: 16, paddingVertical: 4 },
  abaT: { color: colors.menu, fontWeight: '600' },
  abaOn: { color: colors.primaryDark, fontWeight: '800' },
  add: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  addT: { color: colors.onPrimary, fontWeight: '800', marginLeft: 4 },
  form: { backgroundColor: colors.card, borderRadius: 16, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  formT: { color: colors.text, fontWeight: '800', fontSize: 15, marginBottom: 8 },
  dica: { color: colors.muted, fontSize: 12, lineHeight: 17, marginBottom: 8 },
  label: { color: colors.muted, fontSize: 12, fontWeight: '700', marginBottom: 4 },
  field: { borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 },
  chip: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, marginRight: 6, marginBottom: 6, backgroundColor: colors.cardAlt },
  chipOn: { backgroundColor: colors.primaryLight },
  chipT: { color: colors.menu, fontSize: 12, fontWeight: '600' },
  item: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 14, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: colors.border },
  itemT: { color: colors.text, fontWeight: '800' },
  meta: { color: colors.muted, fontSize: 12, marginTop: 2 },
  icon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cardAlt, marginLeft: 6 },
  mini: { width: 64, height: 64, borderRadius: 10, marginRight: 6 },
  maisFoto: { backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center' },
  reserva: { backgroundColor: colors.card, borderRadius: 14, padding: 12, marginBottom: 10 },
  ficha: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 6, marginTop: 6 },
  acao: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primaryLight, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, marginRight: 6, marginBottom: 6 },
  acaoT: { color: colors.primaryDark, fontWeight: '700', fontSize: 12, marginLeft: 4 },
});
