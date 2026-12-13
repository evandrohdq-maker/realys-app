// Painel do administrador: crescimento do Realyz mês a mês e o preço da publicidade (Turbinar).
// O servidor sugere o preço pelo público ativo, pelos cliques nos anúncios e pelo crescimento
// (server/src/crescimento.js). No automático, o servidor aplica sozinho uma vez por mês, até o teto.
import React, { useEffect, useState } from 'react';
import { View, Alert, TouchableOpacity, Switch } from 'react-native';
import { Text, TextInput } from '../responsive';
import { serverOn, api } from '../api';
import { colors, brl } from '../theme';
import { Card, Row, Button, Chip, BarChart } from './ui';

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const nomeMes = (m) => MESES[Number(m.slice(5, 7)) - 1];
const num = (v) => (v >= 1000 ? `${(v / 1000).toFixed(v >= 10000 ? 0 : 1).replace('.', ',')} mil` : String(Math.round(v)));
const METRICAS = [
  { key: 'ativos', label: 'Pessoas ativas', f: num },
  { key: 'novos', label: 'Cadastros novos', f: num },
  { key: 'pedidos', label: 'Pedidos', f: num },
  { key: 'vendido', label: 'Valor vendido', f: (v) => `R$ ${num(v)}` },
  { key: 'servicos', label: 'Serviços concluídos', f: num },
  { key: 'notas', label: 'Notas de serviço', f: num },
  { key: 'receita', label: 'Receita do Realyz', f: (v) => `R$ ${num(v)}` },
  { key: 'anuncioViews', label: 'Anúncios vistos', f: num },
  { key: 'anuncioCliques', label: 'Cliques em anúncios', f: num },
];

export default function CrescimentoAdmin() {
  const [p, setP] = useState(null);
  const [met, setMet] = useState('ativos');
  const [modelo, setModelo] = useState(false);
  const [teto, setTeto] = useState('');
  const load = () => api('GET', '/admin/crescimento').then(setP).catch(() => setP(null));
  const ajustar = (body) =>
    api('PUT', '/admin/crescimento/config', body)
      .then((x) => {
        setP(x);
        setTeto('');
      })
      .catch((e) => Alert.alert('Não foi possível mudar', e.message));
  useEffect(() => {
    if (serverOn()) load();
  }, []);
  if (!p) return null;
  const m = METRICAS.find((x) => x.key === met);
  const pub = p.publicidade;
  const igual = ['cpm', 'cpc', 'cpmFiltrado', 'cpcFiltrado'].every((k) => pub.atual[k] === pub.sugerido[k]);
  const aplicar = () =>
    Alert.alert('Aplicar o preço sugerido?', `O Turbinar passa de ${brl(pub.atual.cpm)} para ${brl(pub.sugerido.cpm)} a cada 1.000 visualizações e de ${brl(pub.atual.cpc)} para ${brl(pub.sugerido.cpc)} por clique. Vale para os anúncios novos.`, [
      { text: 'Voltar', style: 'cancel' },
      {
        text: 'Aplicar',
        onPress: () =>
          api('POST', '/admin/crescimento/aplicar-preco')
            .then(load)
            .catch((e) => Alert.alert('Não foi possível aplicar', e.message)),
      },
    ]);
  // Horários em blocos de 3 horas (média do valor de cada hora do bloco).
  const blocos = Array.from({ length: 8 }, (_, i) => {
    const hs = pub.horarios.horas.slice(i * 3, i * 3 + 3);
    return { label: `${i * 3}h`, value: Math.round((hs.reduce((a, x) => a + x.cpm, 0) / 3) * 100) / 100 };
  });
  const nobres = [...pub.horarios.horas].sort((a, b) => b.audiencia - a.audiencia).slice(0, 3).map((x) => `${x.hora}h`);
  const linha = (l, v, cor) => (
    <Row style={{ justifyContent: 'space-between', marginTop: 4 }}>
      <Text style={{ color: colors.muted, flex: 1 }}>{l}</Text>
      <Text style={{ color: cor || colors.text, fontWeight: '800' }}>{v}</Text>
    </Row>
  );
  return (
    <Card>
      <Text style={{ fontWeight: '800', color: colors.text, fontSize: 16 }}>📈 Crescimento e publicidade</Text>
      <Row style={{ flexWrap: 'wrap', marginTop: 8 }}>
        {[
          ['Hoje', p.agora.ativosHoje],
          ['7 dias', p.agora.ativos7],
          ['30 dias', p.agora.ativos30],
          ['Cadastros', p.agora.pessoas],
        ].map(([l, v]) => (
          <View key={l} style={{ width: '25%', alignItems: 'center', paddingVertical: 4 }}>
            <Text style={{ color: colors.text, fontWeight: '800', fontSize: 18 }}>{num(v)}</Text>
            <Text style={{ color: colors.muted, fontSize: 11 }}>{l === 'Cadastros' ? l : `ativos ${l}`}</Text>
          </View>
        ))}
      </Row>
      <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>
        Rede de Parceiros: {p.agora.prestadoresRede} prestadores e {p.agora.empresasRede} empresas.
      </Text>

      <Row style={{ flexWrap: 'wrap', marginTop: 10 }}>
        {METRICAS.map((x) => (
          <Chip key={x.key} label={x.label} active={met === x.key} onPress={() => setMet(x.key)} />
        ))}
      </Row>
      <View style={{ marginTop: 8 }}>
        <BarChart data={p.meses.map((x) => ({ label: nomeMes(x.mes), value: x[met] || 0 }))} format={m.f} height={130} />
      </View>
      {p.meses.length < 2 ? <Text style={{ color: colors.muted, fontSize: 12, marginTop: 6 }}>O gráfico ganha um mês novo a cada mês. As pessoas ativas começam a contar a partir de hoje.</Text> : null}

      <View style={{ borderTopWidth: 1, borderTopColor: colors.border, marginTop: 12, paddingTop: 10 }}>
        <Text style={{ fontWeight: '800', color: colors.text }}>📣 Preço da publicidade (Turbinar)</Text>
        {linha('Público ativo nos últimos 30 dias', `${num(pub.publico.ativos30)}${pub.publico.crescimento != null ? ` (${pub.publico.crescimento >= 0 ? '+' : ''}${String(pub.publico.crescimento).replace('.', ',')}%)` : ''}`)}
        {linha('Cliques nos anúncios (30 dias)', pub.anuncios30.ctr != null ? `${String(pub.anuncios30.ctr).replace('.', ',')}% de ${num(pub.anuncios30.views)}` : 'sem anúncios ainda')}
        {linha(`Faixa do público: ${pub.faixa.nome}`, `${brl(pub.faixa.cpm)} / mil`)}
        {pub.ajustes.map((a) => linha(a.texto, `${a.pct > 0 ? '+' : ''}${a.pct}%`, a.pct > 0 ? colors.success : colors.danger))}
        <View style={{ backgroundColor: colors.cardAlt, borderRadius: 12, padding: 10, marginTop: 8 }}>
          {linha('Hoje (todo mundo)', `${brl(pub.atual.cpm)} / mil · ${brl(pub.atual.cpc)} / clique`)}
          {linha('Hoje (filtrado)', `${brl(pub.atual.cpmFiltrado)} / mil · ${brl(pub.atual.cpcFiltrado)} / clique`)}
          {linha('Sugerido (todo mundo)', `${brl(pub.sugerido.cpm)} / mil · ${brl(pub.sugerido.cpc)} / clique`, colors.primaryDark)}
          {linha('Sugerido (filtrado)', `${brl(pub.sugerido.cpmFiltrado)} / mil · ${brl(pub.sugerido.cpcFiltrado)} / clique`, colors.primaryDark)}
          {pub.travado ? <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>O modelo pede {brl(pub.alvo)}, mas sobe no máximo 25% por vez para não assustar quem já anuncia.</Text> : null}
        </View>
        <Row style={{ marginTop: 10, justifyContent: 'space-between' }}>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text style={{ color: colors.text, fontWeight: '700' }}>Preço automático</Text>
            <Text style={{ color: colors.muted, fontSize: 12 }}>{p.config.auto ? 'Todo mês o Realyz aplica sozinho o preço sugerido.' : 'Desligado: o preço só muda quando você aplicar.'}</Text>
          </View>
          <Switch value={!!p.config.auto} onValueChange={(v) => ajustar({ auto: v })} accessibilityLabel="Preço automático" />
        </Row>
        <Row style={{ marginTop: 8, alignItems: 'center' }}>
          <Text style={{ color: colors.muted, flex: 1 }}>Teto por mil: {brl(p.config.teto)}</Text>
          <TextInput value={teto} onChangeText={setTeto} placeholder="Novo teto" placeholderTextColor={colors.muted} keyboardType="decimal-pad" maxLength={6} style={{ width: 90, backgroundColor: colors.card, borderRadius: 10, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 8, paddingVertical: 6, color: colors.text }} />
          <View style={{ width: 6 }} />
          <Button small variant="light" title="Salvar" disabled={!teto} onPress={() => ajustar({ teto: Number(teto.replace(',', '.')) })} />
        </Row>
        {!p.config.auto ? (
          <Row style={{ marginTop: 8 }}>
            <Button small title={igual ? 'Preço já está em dia' : 'Aplicar preço sugerido'} disabled={igual} onPress={aplicar} />
          </Row>
        ) : null}
        {p.config.historico.length ? (
          <View style={{ marginTop: 8 }}>
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 12.5 }}>Mudanças de preço</Text>
            {p.config.historico.slice(0, 6).map((h) => (
              <Text key={h.em} style={{ color: colors.muted, fontSize: 12 }}>
                {new Date(h.em).toLocaleDateString('pt-BR')} · {brl(h.de.cpm)} → {brl(h.para.cpm)} por mil · {h.auto ? 'automático' : 'manual'} ({h.faixa})
              </Text>
            ))}
          </View>
        ) : null}

        <Text style={{ fontWeight: '700', color: colors.text, marginTop: 12 }}>Valor de cada horário (por mil visualizações)</Text>
        {pub.horarios.suficiente ? (
          <>
            <BarChart data={blocos} format={(v) => `R$${Math.round(v)}`} height={110} />
            <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>Horários com mais gente: {nobres.join(', ')}. O horário cheio vale até 1,6× e o vazio, 0,6×.</Text>
          </>
        ) : (
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>Ainda tem pouco uso registrado. Com mais gente usando, aparece quanto vale cada horário.</Text>
        )}

        <TouchableOpacity onPress={() => setModelo(!modelo)} style={{ marginTop: 10, minHeight: 32, justifyContent: 'center' }} accessibilityRole="button">
          <Text style={{ color: colors.primaryDark, fontWeight: '700' }}>{modelo ? 'Esconder o modelo de preço' : 'Ver o modelo de preço'}</Text>
        </TouchableOpacity>
        {modelo ? (
          <View>
            <Text style={{ color: colors.text, fontSize: 12.5, marginTop: 2 }}>1. Faixa pelo público ativo nos últimos 30 dias:</Text>
            {p.modelo.faixas.map((f, i) => (
              <Text key={f.nome} style={{ color: colors.muted, fontSize: 12.5, marginLeft: 8 }}>
                • {f.nome}: {f.ate ? `até ${num(f.ate)}` : `acima de ${num(p.modelo.faixas[i - 1].ate)}`} pessoas → {brl(f.cpm)} por mil
              </Text>
            ))}
            <Text style={{ color: colors.text, fontSize: 12.5, marginTop: 6 }}>2. Ajustes (com pelo menos 1.000 anúncios vistos):</Text>
            <Text style={{ color: colors.muted, fontSize: 12.5, marginLeft: 8 }}>• 2% ou mais de cliques: +15% · de 1% a 2%: +5% · menos de 0,3%: −10%</Text>
            <Text style={{ color: colors.muted, fontSize: 12.5, marginLeft: 8 }}>• Público cresceu 20% ou mais em 30 dias: +10%</Text>
            <Text style={{ color: colors.text, fontSize: 12.5, marginTop: 6 }}>3. Trava: muda no máximo 25% por vez, entre {brl(p.modelo.piso)} e o teto de {brl(p.modelo.teto)} por mil. Referência: o Meta cobra de R$ 8 a R$ 20 em Reels e Stories.</Text>
            <Text style={{ color: colors.text, fontSize: 12.5, marginTop: 6 }}>4. Clique: 5% do preço por mil (R$ 8 → R$ 0,40). Público filtrado (idade e interesses): 25% a mais, com teto R$ 2 acima.</Text>
            <Text style={{ color: colors.text, fontSize: 12.5, marginTop: 6 }}>5. Horário: público da hora dividido pela média do dia, de 0,6× a 1,6×.</Text>
          </View>
        ) : null}
      </View>
    </Card>
  );
}
