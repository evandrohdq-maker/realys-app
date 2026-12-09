// Frete para todo o Brasil no carrinho (Melhor Envio: Correios, Jadlog, Loggi, J&T...).
// A pessoa digita o CEP, vê as opções de cada loja com preço e prazo e escolhe uma.
// Sem escolher, o pedido segue como hoje (entrega local / combinar com a loja).
// O preço que vale é o do servidor: ele cota de novo na hora do pedido.
import React, { useEffect, useRef, useState } from 'react';
import { View, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Text, TextInput } from '../responsive';
import { Ionicons } from '@expo/vector-icons';
import { colors, brl } from '../theme';
import { Card, Row, Photo } from './ui';
import { cotarFrete, linhasDoServidor, conectado, ultimoCep, guardarCep, fretePreferido } from '../serverShop';
import { useStore } from '../store';
import { EscolherEndereco, principal } from './Enderecos';

const MOTIVO = {
  comida: null, // comida é entrega local: não mostra nada
  desligado: 'O frete para outras cidades ainda não está ligado.',
  loja_sem_cep: 'Esta loja ainda não informou de onde despacha. Combine a entrega com ela.',
  sem_opcoes: 'Nenhuma transportadora atende este CEP para esta loja.',
  fora_do_ar: 'Não foi possível calcular agora. Tente de novo em instantes.',
};
const soDigitos = (t) => String(t || '').replace(/\D/g, '').slice(0, 8);
const comHifen = (d) => (d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d);
const prazo = (d) => (d ? `${d} dia${d === 1 ? '' : 's'} úte${d === 1 ? 'il' : 'is'}` : 'prazo a confirmar');

// Endereço pelo CEP (ViaCEP, serviço público e gratuito): a pessoa só completa número e complemento.
async function enderecoDoCep(d) {
  try {
    const r = await fetch(`https://viacep.com.br/ws/${d}/json/`);
    const j = await r.json();
    return j && !j.erro ? { rua: j.logradouro || '', bairro: j.bairro || '', cidade: j.localidade || '', uf: j.uf || '' } : null;
  } catch (e) {
    return null;
  }
}

// onChange({ cep, frete: { [companyId]: serviceId }, total, address })
export default function FreteNacional({ state, onChange }) {
  const linhas = conectado(state) ? linhasDoServidor(state) : [];
  const assinatura = linhas.map((c) => `${c.productId}x${c.qty}`).join(',');
  const { dispatch } = useStore();
  // Endereço salvo: o principal já vem marcado (ou o do mesmo CEP usado na tela do produto).
  const salvoInicial = (() => {
    const l = state.enderecos || [];
    const c = ultimoCep();
    return (c && l.find((e) => e.cep === c)) || (!c ? principal(state) : null);
  })();
  const [salvoId, setSalvoId] = useState(salvoInicial ? salvoInicial.id : null);
  const [cep, setCep] = useState(() => (salvoInicial ? salvoInicial.cep : ultimoCep())); // já vem o CEP usado na tela do produto
  const [res, setRes] = useState(null);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [escolhas, setEscolhas] = useState({}); // companyId → opção
  const ultimo = useRef('');
  // Endereço de entrega (a transportadora precisa dele completo).
  const [end, setEnd] = useState(() => {
    const e = salvoInicial || {};
    return { rua: e.rua || '', numero: e.numero || '', complemento: e.complemento || '', bairro: e.bairro || '', cidade: e.cidade || '', uf: e.uf || '', telefone: e.telefone || '' };
  });
  const [cepAchado, setCepAchado] = useState(!!salvoInicial); // o CEP já trouxe cidade e UF
  const enderecoTexto = () => {
    const d = soDigitos(cep);
    const linha1 = [end.rua.trim(), end.numero.trim(), end.complemento.trim()].filter(Boolean).join(', ');
    const linha2 = [end.bairro.trim(), end.cidade && end.uf ? `${end.cidade}/${end.uf}` : end.cidade].filter(Boolean).join(', ');
    return [linha1, linha2, d.length === 8 ? `CEP ${comHifen(d)}` : ''].filter(Boolean).join(' - ');
  };

  // Mudou o carrinho: a cotação antiga não vale mais.
  useEffect(() => {
    setRes(null);
    setEscolhas({});
    ultimo.current = '';
    // Já tem CEP (da tela do produto ou de antes): calcula sozinho, sem precisar digitar de novo.
    const d = soDigitos(cep);
    if (d.length === 8 && linhas.length) calcular(d, !!salvoId);
  }, [assinatura]);
  useEffect(() => {
    const frete = {};
    let total = 0;
    for (const [id, o] of Object.entries(escolhas)) {
      frete[id] = o.id;
      total += o.preco;
    }
    const tel = String(end.telefone || '').replace(/\D/g, '');
    const enderecoOk = !!(end.rua.trim() && end.numero.trim() && end.bairro.trim() && end.cidade.trim() && /^[A-Za-z]{2}$/.test(end.uf.trim()) && tel.length >= 10 && tel.length <= 11);
    const endereco = { rua: end.rua.trim(), numero: end.numero.trim(), complemento: end.complemento.trim(), bairro: end.bairro.trim(), cidade: end.cidade.trim(), uf: end.uf.trim().toUpperCase(), telefone: tel };
    onChange && onChange({ cep: soDigitos(cep), frete, total: +total.toFixed(2), address: enderecoTexto(), endereco, enderecoOk });
  }, [escolhas, end]);

  const calcular = async (d = soDigitos(cep), salvo = false) => {
    if (d.length !== 8) return setErro('Digite os 8 números do CEP.');
    setErro('');
    setCarregando(true);
    guardarCep(d);
    try {
      // Endereço salvo escolhido: já tem tudo, não busca pelo CEP de novo.
      if (!salvo) enderecoDoCep(d).then((e) => {
        setCepAchado(!!(e && e.cidade));
        if (e) setEnd((x) => ({ ...x, ...e, rua: e.rua || x.rua, bairro: e.bairro || x.bairro }));
      });
      const r = await cotarFrete(state, d);
      ultimo.current = d;
      setRes(r);
      // Já marca a opção mais barata de cada loja (a pessoa pode trocar).
      const pre = {};
      // A transportadora que a pessoa escolheu na tela do produto, se ainda existir; se não, a mais barata.
      for (const l of r.lojas || []) if (l.opcoes && l.opcoes.length) pre[l.companyId] = l.opcoes.find((o) => o.nome === fretePreferido(l.companyId)) || l.opcoes[0];
      setEscolhas(pre);
    } catch (e) {
      setErro(e.message || 'Não foi possível calcular o frete.');
    } finally {
      setCarregando(false);
    }
  };

  if (!linhas.length) return null;
  const lojas = ((res && res.lojas) || []).filter((l) => l.motivo !== 'comida');
  // Só comida no carrinho: não tem frete nacional.
  if (res && !lojas.length && (res.lojas || []).length) return null;

  return (
    <Card>
      <Row>
        <Ionicons name="cube-outline" size={18} color={colors.text} />
        <Text style={styles.titulo}>Entrega para todo o Brasil</Text>
      </Row>
      {/* Endereços salvos: toca e usa (CEP, rua, número… tudo preenchido). */}
      <EscolherEndereco
        style={{ marginTop: 8 }}
        selecionado={salvoId}
        onEscolher={(e) => {
          setSalvoId(e.id);
          setCep(e.cep);
          setEnd({ rua: e.rua, numero: e.numero, complemento: e.complemento || '', bairro: e.bairro, cidade: e.cidade, uf: e.uf, telefone: e.telefone || '' });
          setCepAchado(true);
          calcular(e.cep, true);
        }}
      />
      <Row style={{ marginTop: 8 }}>
        <TextInput
          style={styles.cep}
          value={comHifen(soDigitos(cep))}
          onChangeText={(t) => {
            const d = soDigitos(t);
            setCep(d);
            setSalvoId(null);
            if (d.length === 8 && d !== ultimo.current) calcular(d);
          }}
          placeholder="Seu CEP (00000-000)"
          placeholderTextColor={colors.muted}
          keyboardType="number-pad"
          maxLength={9}
          accessibilityLabel="CEP de entrega"
        />
        <TouchableOpacity style={styles.btn} onPress={() => calcular()} disabled={carregando} accessibilityLabel="Calcular o frete">
          {carregando ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.btnT}>Calcular</Text>}
        </TouchableOpacity>
      </Row>
      {erro ? <Text style={styles.erro}>{erro}</Text> : null}
      {res && res.ligado === false ? <Text style={styles.aviso}>{MOTIVO.desligado}</Text> : null}
      {lojas.map((l) => (
        <View key={l.companyId} style={{ marginTop: 10 }}>
          {lojas.length > 1 ? <Text style={styles.loja}>{l.company}</Text> : null}
          {l.motivo ? <Text style={styles.aviso}>{MOTIVO[l.motivo] || 'Combine a entrega com a loja.'}</Text> : null}
          {(l.opcoes || []).map((o) => {
            const on = escolhas[l.companyId] && escolhas[l.companyId].id === o.id;
            return (
              <TouchableOpacity
                key={o.id}
                style={[styles.op, on && styles.opOn]}
                onPress={() => setEscolhas((e) => ({ ...e, [l.companyId]: o }))}
                accessibilityRole="radio"
                accessibilityState={{ checked: !!on }}
                accessibilityLabel={`${o.nome}, ${brl(o.preco)}, ${prazo(o.prazoDias)}`}
              >
                <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={18} color={on ? colors.primaryDark : colors.muted} />
                {o.logo ? <Photo uri={o.logo} style={styles.logo} /> : null}
                <View style={{ flex: 1, marginLeft: 8 }}>
                  <Text style={styles.opNome} numberOfLines={1}>{o.nome}</Text>
                  <Text style={styles.opPrazo}>{prazo(o.prazoDias)}</Text>
                </View>
                <Text style={styles.opPreco}>{brl(o.preco)}</Text>
              </TouchableOpacity>
            );
          })}
          {l.estimado ? <Text style={styles.nota}>Valor calculado com uma caixa padrão (a loja não informou as medidas).</Text> : null}
        </View>
      ))}
      {Object.keys(escolhas).length ? (
        <View style={{ marginTop: 12 }}>
          <Text style={styles.loja}>Endereço de entrega</Text>
          {end.cidade ? <Text style={styles.aviso}>{[end.bairro, `${end.cidade}/${end.uf}`].filter(Boolean).join(' · ')}</Text> : null}
          <TextInput style={[styles.cep, { marginTop: 6 }]} value={end.rua} onChangeText={(t) => setEnd({ ...end, rua: t })} placeholder="Rua / avenida" placeholderTextColor={colors.muted} maxLength={100} accessibilityLabel="Rua" />
          <Row style={{ marginTop: 6 }}>
            <TextInput style={[styles.cep, { flex: 0.6 }]} value={end.numero} onChangeText={(t) => setEnd({ ...end, numero: t })} placeholder="Número" placeholderTextColor={colors.muted} maxLength={10} accessibilityLabel="Número" />
            <TextInput style={[styles.cep, { marginLeft: 6 }]} value={end.complemento} onChangeText={(t) => setEnd({ ...end, complemento: t })} placeholder="Complemento (opcional)" placeholderTextColor={colors.muted} maxLength={40} accessibilityLabel="Complemento" />
          </Row>
          {/* Bairro: o CEP de cidade pequena às vezes não traz; aí a pessoa digita. */}
          <TextInput style={[styles.cep, { marginTop: 6 }]} value={end.bairro} onChangeText={(t) => setEnd({ ...end, bairro: t })} placeholder="Bairro" placeholderTextColor={colors.muted} maxLength={60} accessibilityLabel="Bairro" />
          {!cepAchado ? (
            <Row style={{ marginTop: 6 }}>
              <TextInput style={styles.cep} value={end.cidade} onChangeText={(t) => setEnd({ ...end, cidade: t })} placeholder="Cidade" placeholderTextColor={colors.muted} maxLength={60} accessibilityLabel="Cidade" />
              <TextInput style={[styles.cep, { flex: 0.3, marginLeft: 6 }]} value={end.uf} onChangeText={(t) => setEnd({ ...end, uf: t.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase() })} placeholder="UF" placeholderTextColor={colors.muted} maxLength={2} autoCapitalize="characters" accessibilityLabel="Estado (UF)" />
            </Row>
          ) : null}
          <TextInput style={[styles.cep, { marginTop: 6 }]} value={end.telefone} onChangeText={(t) => setEnd({ ...end, telefone: t.replace(/[^\d() -]/g, '').slice(0, 16) })} placeholder="Celular com DDD (para a transportadora)" placeholderTextColor={colors.muted} keyboardType="phone-pad" accessibilityLabel="Celular com DDD" />
          {/* Endereço digitado e completo, ainda não salvo: um toque guarda para as próximas compras. */}
          {!salvoId && end.rua.trim() && end.numero.trim() && end.bairro.trim() && end.cidade.trim() && /^[A-Za-z]{2}$/.test(end.uf.trim()) && String(end.telefone).replace(/\D/g, '').length >= 10 ? (
            <TouchableOpacity
              style={[styles.op, { justifyContent: 'center' }]}
              onPress={() => {
                const novo = { id: 'end' + Date.now(), apelido: (state.enderecos || []).length ? 'Endereço' : 'Casa', cep: soDigitos(cep), ...end, uf: end.uf.trim().toUpperCase(), telefone: String(end.telefone).replace(/\D/g, '') };
                dispatch({ type: 'ENDERECO_SALVAR', endereco: novo });
                setSalvoId(novo.id);
              }}
              accessibilityLabel="Salvar este endereço"
            >
              <Ionicons name="bookmark-outline" size={16} color={colors.primaryDark} />
              <Text style={[styles.opNome, { marginLeft: 6, color: colors.primaryDark }]}>Salvar este endereço para as próximas compras</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  titulo: { color: colors.text, fontWeight: '800', marginLeft: 8, fontSize: 14 },
  cep: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, color: colors.text, backgroundColor: colors.card },
  btn: { marginLeft: 8, backgroundColor: colors.text, borderRadius: 12, paddingHorizontal: 16, minHeight: 40, alignItems: 'center', justifyContent: 'center' },
  btnT: { color: '#fff', fontWeight: '800' },
  erro: { color: colors.danger, fontSize: 12, marginTop: 6 },
  aviso: { color: colors.muted, fontSize: 12, marginTop: 6 },
  nota: { color: colors.muted, fontSize: 11, marginTop: 4 },
  loja: { color: colors.text, fontWeight: '700', fontSize: 13, marginBottom: 4 },
  op: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 10, marginTop: 6 },
  opOn: { borderColor: colors.primaryDark, backgroundColor: colors.cardAlt },
  logo: { width: 28, height: 28, borderRadius: 6, marginLeft: 8 },
  opNome: { color: colors.text, fontWeight: '700', fontSize: 13 },
  opPrazo: { color: colors.muted, fontSize: 12 },
  opPreco: { color: colors.text, fontWeight: '800' },
});
