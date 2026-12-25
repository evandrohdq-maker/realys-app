// Tela do produto para o cliente (abre ao tocar na foto ou no nome do produto, em qualquer vitrine).
// Fotos (até 5, arrasta para o lado), vídeo curto de 5 s, quantidade disponível, as opções que a loja
// cadastrou (cor com a bolinha da cor, metragem, tamanho, voltagem…) e a ficha do produto.
// Com opções, o cliente escolhe antes de pôr no carrinho; a escolha vai junto no pedido.
import React, { useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Modal, ScrollView, Alert, ActivityIndicator, useWindowDimensions, Platform, Share } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, TextInput } from '../responsive';
import { Ionicons } from '@expo/vector-icons';
import { useStore, storeOf } from '../store';
import { brl, colors } from '../theme';
import { Photo } from './ui';
import { stockOf } from '../productOptions';
import { isFoodStore } from '../data';
import { isServerId, cotarFreteProduto, ultimoCep, guardarCep, preferirFrete, SRV } from '../serverShop';
import { EscolherEndereco, principal } from './Enderecos';
import { SeloIlustrativa } from './Ilustrativa';

let EV = null;
try {
  EV = require('expo-video');
} catch (e) {}

const C = { text: '#17122B', muted: '#5F5A75', gold: '#8F6200', line: '#E6DFF7', soft: '#FFF8E2', red: '#E5484D', green: '#2FB463' };

// Abrir de qualquer lugar: openProduct(produto) / closeProduct().
let current = null;
const subs = new Set();
export const openProduct = (p) => {
  current = p ? p.id : null;
  subs.forEach((fn) => fn(current));
};
export const closeProduct = () => openProduct(null);
// O produto precisa da tela antes do carrinho? Sim quando tem opções para escolher, e sempre que é
// produto de loja de verdade que não é comida: o cliente vê o frete e o prazo antes de pôr no carrinho.
let estado = null; // o ProductSheetHost guarda o estado do app aqui (para saber se a loja é de comida)
// Produto de exemplo (lojas de demonstração, fora de comida) também mostra o frete, com valores de
// exemplo, para dar para ver como funciona antes de ter lojas reais cadastradas.
export const temFrete = (p, st = estado) => !!(p && !isFoodStore(storeOf(st || { stores: [] }, p.storeId)) && (isServerId(p.id) || !p.food));
const freteExemplo = (p) => !!(p && !isServerId(p.id));
// Cotação de exemplo: preço e prazo crescem com a distância (pelo 1º dígito do CEP; a loja de exemplo
// despacha de Passo Fundo/RS, CEP 99…). Só para demonstração: nada disso é cobrado.
function cotacaoExemplo(p, qty, cep) {
  const regiao = Number(String(cep)[0]);
  const dist = Math.abs(9 - regiao); // 0 = RS/SC, 9 = SP capital
  const peso = Math.max(1, qty);
  const r = (x) => +x.toFixed(2);
  return {
    ligado: true,
    exemplo: true,
    lojas: [{
      companyId: 'exemplo',
      company: 'Loja de exemplo',
      opcoes: [
        { id: 'ex-pac', nome: 'Correios PAC', preco: r(18.9 + dist * 2.4 + (peso - 1) * 3.5), prazoDias: 4 + Math.ceil(dist * 0.9) },
        { id: 'ex-jadlog', nome: 'Jadlog .Package', preco: r(16.5 + dist * 2.9 + (peso - 1) * 3), prazoDias: 5 + Math.ceil(dist * 0.8) },
        { id: 'ex-sedex', nome: 'Correios SEDEX', preco: r(29.9 + dist * 4.1 + (peso - 1) * 5), prazoDias: 1 + Math.ceil(dist * 0.4) },
      ].sort((a, b) => a.preco - b.preco),
    }],
  };
}
export const needsChoice = (p) => !!(p && ((p.options && p.options.length) || temFrete(p)));

function ProductVideo({ uri }) {
  const player = EV.useVideoPlayer({ uri }, (pl) => {
    pl.loop = true;
    pl.muted = true;
    pl.play();
  });
  return <EV.VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />;
}

// Indicar: manda o link do produto (WhatsApp, conversa, qualquer app). Se quem recebeu comprar e o
// pedido for entregue, quem indicou ganha pontos de saque (os mesmos das lives).
export async function indicarProduto(p, state) {
  const id = String(p.id).slice(SRV.length);
  const ref = state && state.user && state.user.serverId;
  const url = `https://realyz.com.br/produto/${encodeURIComponent(id)}${ref ? `?ref=${encodeURIComponent(ref)}` : ''}`;
  const message = `${p.name} por ${brl(p.price)} no Realyz: ${url}`;
  try {
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.share) await navigator.share({ title: p.name, text: message, url });
    else if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(message);
      Alert.alert('Link copiado', 'Cole na conversa com quem você quer indicar. Se a pessoa comprar, você ganha pontos.');
    } else await Share.share({ message, url, title: p.name });
  } catch (e) {}
}

export function ProductSheetHost() {
  const [id, setId] = useState(current);
  useEffect(() => {
    subs.add(setId);
    return () => subs.delete(setId);
  }, []);
  const { state } = useStore();
  estado = state;
  const p = id ? (state.products || []).find((x) => x.id === id) : null;
  if (!p) return null;
  return <Sheet key={p.id} p={p} />;
}

function Sheet({ p }) {
  const { state, dispatch } = useStore();
  const insets = useSafeAreaInsets();
  const win = useWindowDimensions();
  const [picked, setPicked] = useState({});
  const [qty, setQty] = useState(1);
  const [page, setPage] = useState(0);
  const store = storeOf(state, p.storeId) || {};
  const photos = (p.photos && p.photos.length ? p.photos : p.photo ? [p.photo] : []).slice(0, 5);
  const slides = [...(p.video && p.video.uri ? [{ video: p.video.uri }] : []), ...photos.map((u) => ({ photo: u }))];
  const left = stockOf(p, picked);
  const missing = (p.options || []).filter((g) => !picked[g.name]);
  const add = () => {
    if (left <= 0) return;
    if (missing.length) return Alert.alert('Falta escolher', `Escolha ${missing.map((g) => g.name.toLowerCase()).join(' e ')} antes de pôr no carrinho.`);
    dispatch({ type: 'ADD_TO_CART', productId: p.id, qty, options: p.options && p.options.length ? picked : undefined });
    if (frete && !frete.exemplo && opcao && frete.lojas && frete.lojas[0]) preferirFrete(frete.lojas[0].companyId, opcao.nome);
    closeProduct();
    Alert.alert('No carrinho 🛒', `${qty} × ${p.name}${Object.keys(picked).length ? `\n${Object.entries(picked).map(([k, v]) => `${k}: ${v}`).join(' · ')}` : ''}`);
  };
  // Frete antes do carrinho: CEP → opções com preço e prazo (o mesmo cálculo do carrinho).
  const comFrete = temFrete(p, state);
  // CEP: o último usado; se não tiver, o do endereço principal salvo.
  const [cep, setCep] = useState(() => ultimoCep() || ((principal(state) || {}).cep || ''));
  const [frete, setFrete] = useState(null); // resposta do servidor
  const [freteErro, setFreteErro] = useState('');
  const [calculando, setCalculando] = useState(false);
  const [opcao, setOpcao] = useState(null);
  const calcular = async (d = String(cep || '').replace(/\D/g, '')) => {
    if (d.length !== 8) return setFreteErro('Digite os 8 números do CEP.');
    setFreteErro('');
    setCalculando(true);
    guardarCep(d);
    try {
      const r = freteExemplo(p) ? cotacaoExemplo(p, qty, d) : await cotarFreteProduto(p.id, qty, d);
      setFrete(r);
      const l = (r.lojas || [])[0];
      setOpcao(l && l.opcoes && l.opcoes.length ? l.opcoes[0] : null);
    } catch (e) {
      setFreteErro(e.message || 'Não foi possível calcular o frete.');
    } finally {
      setCalculando(false);
    }
  };
  // Já tem CEP de antes: calcula sozinho; mudou a quantidade: calcula de novo.
  useEffect(() => {
    if (comFrete && String(cep || '').replace(/\D/g, '').length === 8) calcular();
  }, [qty]);
  const lojaFrete = frete && (frete.lojas || [])[0];
  // Largura das fotos (o carrossel passa uma por vez). Altura limitada a ~metade da tela: a foto
  // não toma a tela toda e o nome, o preço e o botão aparecem logo. No computador, a foto fica no
  // meio, com no máximo 440 px (antes ocupava a janela inteira).
  const noPc = Platform.OS === 'web' && require('../webFrame').realWidth() >= 900;
  const w = noPc ? Math.min(win.width, 760) : win.width;
  const h = Math.round(Math.min(w, win.height * (noPc ? 0.5 : 0.55), noPc ? 440 : 9999));
  return (
    <Modal visible animationType="slide" onRequestClose={closeProduct}>
      <View style={{ flex: 1, backgroundColor: '#fff' }}>
        {/* Barra do topo com a seta de voltar (abaixo do relógio e da bateria): a foto começa logo
            abaixo, sem ficar grudada no alto da tela e sem a seta por cima dela. */}
        <View style={[st.topo, { paddingTop: insets.top + 8 }]}>
          <TouchableOpacity onPress={closeProduct} style={st.back} accessibilityLabel="Voltar">
            <Ionicons name="arrow-back" size={20} color="#222" />
          </TouchableOpacity>
          <Text style={st.topoT} numberOfLines={1}>{store.name || 'Loja'}</Text>
          {isServerId(p.id) ? (
            <TouchableOpacity onPress={() => indicarProduto(p, state)} style={st.back} accessibilityLabel="Indicar este produto">
              <Ionicons name={Platform.OS === 'ios' ? 'share-outline' : 'share-social-outline'} size={20} color="#222" />
            </TouchableOpacity>
          ) : null}
        </View>
        <ScrollView contentContainerStyle={[{ paddingBottom: 110 + insets.bottom }, noPc && { width: '100%', maxWidth: 760, alignSelf: 'center' }]}>
          {/* Vídeo e fotos: arrasta para o lado */}
          <View style={{ width: w, height: h, backgroundColor: C.soft, alignSelf: 'center' }}>
            <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / w))}>
              {slides.length ? slides.map((sl, i) => (
                <View key={i} style={{ width: w, height: h }}>
                  {sl.video && EV ? <ProductVideo uri={sl.video} /> : sl.photo ? <Photo uri={sl.photo} style={{ width: w, height: h }} fit="contain" fallback={p.emoji || '📦'} /> : <View style={st.center}><Text style={{ fontSize: 80 }}>{p.emoji || '📦'}</Text></View>}
                  {sl.video ? <View style={st.vTag}><Ionicons name="videocam" size={12} color="#fff" /><Text style={st.vTagText}>VÍDEO</Text></View> : null}
                </View>
              )) : <View style={[st.center, { width: w, height: h }]}><Text style={{ fontSize: 80 }}>{p.emoji || '📦'}</Text></View>}
            </ScrollView>
            {slides.length > 1 ? (
              <View style={st.dots}>{slides.map((_, i) => <View key={i} style={[st.dot, i === page && st.dotOn]} />)}</View>
            ) : null}
          </View>

          <View style={{ padding: 16 }}>
            {p.ilustrativa ? <SeloIlustrativa style={{ marginBottom: 6 }} /> : null}
            {p.launch || p.isNew ? <Text style={st.newTag}>LANÇAMENTO</Text> : null}
            <Text style={st.name}>{p.name}</Text>
            <TouchableOpacity onPress={() => (closeProduct(), dispatch({ type: 'OPEN_COMPANY', id: p.storeId }))}>
              <Text style={st.store}>{store.name || 'Loja'} <Ionicons name="shield-checkmark" size={12} color={C.gold} /> · ver loja</Text>
            </TouchableOpacity>
            <Text style={st.price}>{brl(p.price)}</Text>
            {/* Quantidade disponível */}
            <View style={[st.stock, left <= 0 ? { backgroundColor: '#FDECEC' } : left <= 10 ? { backgroundColor: '#FFF4DC' } : null]}>
              <Ionicons name={left <= 0 ? 'close-circle' : 'cube-outline'} size={16} color={left <= 0 ? C.red : left <= 10 ? '#C77D12' : C.green} />
              <Text style={[st.stockText, { color: left <= 0 ? C.red : left <= 10 ? '#8A5A0B' : C.text }]}>
                {left <= 0 ? 'Esgotado' + (missing.length ? '' : ' nesta opção') : left <= 10 ? `Últimas ${left} unidades` : `${left} disponíveis`}
              </Text>
            </View>

            {(p.options || []).map((g) => (
              <View key={g.name} style={{ marginTop: 16 }}>
                <Text style={st.optTitle}>{g.name}{picked[g.name] ? <Text style={{ color: C.muted, fontWeight: '600' }}>: {picked[g.name]}</Text> : null}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>
                  {g.values.map((v) => {
                    const on = picked[g.name] === v.label;
                    const out = v.stock === 0;
                    return v.hex ? (
                      <TouchableOpacity key={v.label} disabled={out} onPress={() => setPicked({ ...picked, [g.name]: v.label })} style={[st.swWrap, on && { borderColor: C.gold }, out && { opacity: 0.3 }]} accessibilityLabel={`${g.name} ${v.label}${out ? ', esgotado' : ''}`}>
                        <View style={[st.sw, { backgroundColor: v.hex }]} />
                      </TouchableOpacity>
                    ) : (
                      <TouchableOpacity key={v.label} disabled={out} onPress={() => setPicked({ ...picked, [g.name]: v.label })} style={[st.opt, on && st.optOn, out && { opacity: 0.35 }]}>
                        <Text numberOfLines={1} style={[st.optText, on && { color: '#fff' }]}>{v.label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ))}

            {p.desc || p.description ? (
              <>
                <Text style={[st.optTitle, { marginTop: 18 }]}>Descrição</Text>
                <Text style={{ color: C.text, marginTop: 6, lineHeight: 20 }}>{p.desc || p.description}</Text>
              </>
            ) : null}
            {p.specs && p.specs.length ? (
              <>
                <Text style={[st.optTitle, { marginTop: 18 }]}>Ficha do produto</Text>
                <View style={st.specs}>
                  {p.specs.map((x, i) => (
                    <View key={i} style={[st.specRow, i % 2 === 1 && { backgroundColor: C.soft }]}>
                      <Text style={st.specK} numberOfLines={2}>{x.k}</Text>
                      <Text style={st.specV} numberOfLines={3}>{x.v}</Text>
                    </View>
                  ))}
                </View>
              </>
            ) : null}
            {comFrete ? (
              <View style={st.frete}>
                <Text style={st.optTitle}>Frete e prazo</Text>
                <EscolherEndereco
                  style={{ marginTop: 8 }}
                  selecionado={((state.enderecos || []).find((e) => e.cep === String(cep || '').replace(/\D/g, '')) || {}).id}
                  onEscolher={(e) => {
                    setCep(e.cep);
                    calcular(e.cep);
                  }}
                />
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
                  <TextInput
                    style={st.cep}
                    value={(() => { const d = String(cep || '').replace(/\D/g, '').slice(0, 8); return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d; })()}
                    onChangeText={(t) => {
                      const d = t.replace(/\D/g, '').slice(0, 8);
                      setCep(d);
                      if (d.length === 8) calcular(d);
                    }}
                    placeholder="Seu CEP (00000-000)"
                    placeholderTextColor={C.muted}
                    keyboardType="number-pad"
                    maxLength={9}
                    accessibilityLabel="CEP para calcular o frete"
                  />
                  <TouchableOpacity style={st.cepBtn} onPress={() => calcular()} disabled={calculando} accessibilityLabel="Calcular o frete">
                    {calculando ? <ActivityIndicator size="small" color="#fff" /> : <Text style={{ color: '#fff', fontWeight: '800' }}>Calcular</Text>}
                  </TouchableOpacity>
                </View>
                {freteErro ? <Text style={[st.freteNota, { color: C.red }]}>{freteErro}</Text> : null}
                {frete && frete.ligado === false ? <Text style={st.freteNota}>O frete para outras cidades ainda não está ligado. Combine a entrega com a loja.</Text> : null}
                {lojaFrete && lojaFrete.motivo ? (
                  <Text style={st.freteNota}>
                    {lojaFrete.motivo === 'loja_sem_cep' ? 'Esta loja ainda não informou de onde despacha. Combine a entrega com ela.' : lojaFrete.motivo === 'sem_opcoes' ? 'Nenhuma transportadora atende este CEP para esta loja.' : 'Não foi possível calcular agora. Tente de novo em instantes.'}
                  </Text>
                ) : null}
                {lojaFrete && (lojaFrete.opcoes || []).map((o) => {
                  const on = opcao && opcao.id === o.id;
                  return (
                    <TouchableOpacity key={o.id} style={[st.fop, on && st.fopOn]} onPress={() => setOpcao(o)} accessibilityRole="radio" accessibilityState={{ checked: !!on }} accessibilityLabel={`${o.nome}, ${brl(o.preco)}, ${o.prazoDias || '?'} dias úteis`}>
                      <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={18} color={on ? C.gold : C.muted} />
                      {o.logo ? <Photo uri={o.logo} style={{ width: 26, height: 26, borderRadius: 6, marginLeft: 8 }} /> : null}
                      <View style={{ flex: 1, marginLeft: 8 }}>
                        <Text style={{ color: C.text, fontWeight: '700', fontSize: 13 }} numberOfLines={1}>{o.nome}</Text>
                        <Text style={{ color: C.muted, fontSize: 12 }}>{o.prazoDias ? `${o.prazoDias} dia${o.prazoDias === 1 ? '' : 's'} úte${o.prazoDias === 1 ? 'il' : 'is'}` : 'prazo a confirmar'}</Text>
                      </View>
                      <Text style={{ color: C.text, fontWeight: '800' }}>{brl(o.preco)}</Text>
                    </TouchableOpacity>
                  );
                })}
                {opcao ? (
                  <View style={st.freteTotal}>
                    <Text style={{ color: C.muted, fontSize: 13 }}>Produto {brl(p.price * qty)} + frete {brl(opcao.preco)}</Text>
                    <Text style={{ color: C.text, fontWeight: '800', fontSize: 15 }}>{brl(p.price * qty + opcao.preco)}</Text>
                  </View>
                ) : null}
                {lojaFrete && lojaFrete.estimado ? <Text style={st.freteNota}>Calculado com uma caixa padrão (a loja não informou as medidas).</Text> : null}
                {frete && frete.exemplo ? <Text style={[st.freteNota, { color: '#8A5A0B' }]}>Exemplo: produto de demonstração, valores ilustrativos. Nas lojas reais o frete vem das transportadoras.</Text> : null}
                <Text style={st.freteNota}>No carrinho você confirma a entrega e o endereço. O valor final é conferido de novo na hora do pedido.</Text>
              </View>
            ) : null}

            <View style={st.guar}>
              <Ionicons name="shield-checkmark-outline" size={16} color={C.gold} />
              <Text style={{ flex: 1, marginLeft: 8, color: C.muted, fontSize: 12 }}>Produto novo, de loja verificada. Pagando pelo Realyz, vale a Garantia: se der problema, o dinheiro volta.</Text>
            </View>
          </View>
        </ScrollView>

        {/* Rodapé: quantidade + carrinho */}
        <View style={[st.foot, { paddingBottom: 12 + insets.bottom }]}>
          <View style={st.qty}>
            <TouchableOpacity onPress={() => setQty(Math.max(1, qty - 1))} style={st.qBtn} accessibilityLabel="Menos um"><Ionicons name="remove" size={18} color={C.text} /></TouchableOpacity>
            <Text style={{ fontWeight: '800', color: C.text, minWidth: 22, textAlign: 'center' }}>{qty}</Text>
            <TouchableOpacity onPress={() => setQty(Math.min(Math.max(1, left), qty + 1))} style={st.qBtn} accessibilityLabel="Mais um"><Ionicons name="add" size={18} color={C.text} /></TouchableOpacity>
          </View>
          <TouchableOpacity disabled={left <= 0} onPress={add} style={[st.addBtn, left <= 0 && { backgroundColor: '#CFC8B8' }]} accessibilityLabel="Pôr no carrinho">
            <Ionicons name="cart-outline" size={18} color={colors.onPrimary} />
            <Text numberOfLines={1} style={st.addText}>{left <= 0 ? 'Esgotado' : `Carrinho · ${brl(p.price * qty)}`}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topo: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingBottom: 8, backgroundColor: '#fff', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: 'rgba(0,0,0,0.08)' },
  topoT: { flex: 1, marginLeft: 10, color: '#222', fontWeight: '800', fontSize: 16 },
  back: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(0,0,0,0.06)', alignItems: 'center', justifyContent: 'center' },
  dots: { position: 'absolute', bottom: 10, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center' },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.6)', marginHorizontal: 3 },
  dotOn: { backgroundColor: C.gold, width: 18 },
  vTag: { position: 'absolute', top: 14, right: 14, flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 3 },
  vTagText: { color: '#fff', fontSize: 10, fontWeight: '800', marginLeft: 4 },
  newTag: { color: C.gold, fontWeight: '800', fontSize: 11, letterSpacing: 0.6 },
  name: { fontSize: 20, fontWeight: '800', color: C.text, marginTop: 2 },
  store: { color: C.muted, marginTop: 4 },
  price: { fontSize: 24, fontWeight: '800', color: C.text, marginTop: 10 },
  stock: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: '#EEF6EF', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6, marginTop: 8 },
  stockText: { fontWeight: '800', fontSize: 13, marginLeft: 6 },
  optTitle: { color: C.text, fontWeight: '800', fontSize: 15 },
  opt: { borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 9, marginRight: 8, marginBottom: 8, backgroundColor: '#fff' },
  optOn: { backgroundColor: C.text, borderColor: C.text },
  optText: { color: C.text, fontWeight: '700' },
  swWrap: { padding: 3, borderRadius: 22, borderWidth: 2, borderColor: 'transparent', marginRight: 6, marginBottom: 6 },
  sw: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: 'rgba(0,0,0,0.15)' },
  specs: { borderWidth: 1, borderColor: C.line, borderRadius: 12, overflow: 'hidden', marginTop: 8 },
  specRow: { flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 9 },
  specK: { flex: 1, color: C.muted, fontWeight: '700', fontSize: 13 },
  specV: { flex: 1.4, color: C.text, fontSize: 13 },
  frete: { marginTop: 18, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 12 },
  cep: { flex: 1, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, color: C.text, backgroundColor: '#fff' },
  cepBtn: { marginLeft: 8, backgroundColor: C.text, borderRadius: 12, paddingHorizontal: 16, minHeight: 40, alignItems: 'center', justifyContent: 'center' },
  fop: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 10, marginTop: 8 },
  fopOn: { borderColor: C.gold, backgroundColor: C.soft },
  freteTotal: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  freteNota: { color: C.muted, fontSize: 11.5, marginTop: 8 },
  guar: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.soft, borderRadius: 12, padding: 10, marginTop: 18 },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: C.line, paddingHorizontal: 14, paddingTop: 12 },
  qty: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: C.line, borderRadius: 14, marginRight: 10 },
  qBtn: { padding: 10 },
  addBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, borderRadius: 27, minHeight: 54 },
  addText: { color: colors.onPrimary, fontWeight: '800', fontSize: 15, marginLeft: 8 },
});

// Botão "Carrinho" das vitrines: produto com opções (cor, metragem…) abre a tela para escolher;
// sem opções, vai direto. Devolve true quando foi direto para o carrinho.
export function addOrChoose(dispatch, p) {
  if (!p) return false;
  if (needsChoice(p)) {
    openProduct(p);
    return false;
  }
  dispatch({ type: 'ADD_TO_CART', productId: p.id });
  return true;
}
