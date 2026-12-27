// Site no computador (tela larga): o mesmo app, com cara de computador.
// Menu lateral à esquerda, as telas do app no centro e, à direita, os atalhos da Community (News, Eventos,
// Stream, Lives), carrinho, pedidos e a Lotus. Tudo claro, sem fundo preto. A carteira fica discreta:
// só um link, sem mostrar o saldo (quem estiver do lado não vê o seu dinheiro).
// No celular e no APK não aparece (useDesktop() é falso).
import QuantasLives from '../components/QuantasLives';
import React, { useEffect, useState, useRef } from 'react';
import { View, TouchableOpacity, Image, ScrollView, Platform, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../responsive';
import { useStore } from '../store';
import { colors, brl } from '../theme';
import WalletScreen from '../screens/WalletScreen';
import { DESK_MIN, RAIL_MIN, CONTENT_MAX, realWidth } from '../webFrame';
import { DeskRadioPlayer } from '../components/RadioKit';
import { medirAncora } from '../ancora';
import Aurora from '../components/Aurora';
import IconeLuz, { luzDe } from '../components/IconeLuz';
import { vidro, sombra, degrade } from '../luz';
import BolinhaGalaxia from '../components/BolinhaGalaxia';

// Avisa as janelas abertas (Modal no computador) para fecharem: a pessoa foi para outra área pelo menu.
const deskNav = (fn) => (...args) => {
  try {
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('rz-desk-nav'));
  } catch (e) {}
  return fn && fn(...args);
};

export function useDesktop() {
  const [w, setW] = useState(realWidth());
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const on = () => setW(realWidth());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return { desk: Platform.OS === 'web' && w >= DESK_MIN, rail: Platform.OS === 'web' && w >= RAIL_MIN };
}

// O seu story no topo do menu lateral, sempre à vista: tocar na foto vê o seu story (ou cria, se ainda
// não tem); o "+" abre publicar (post, Reel, story ou depoimento).
function MyStory({ onGo }) {
  const { state } = useStore();
  const name = (state.user && state.user.name) || 'Você';
  const last = state.myStories && state.myStories.length ? state.myStories[state.myStories.length - 1] : null;
  const photo = (state.myProfile && state.myProfile.photo) || (last && last.image) || null;
  // O menu de publicar abre colado ao "+", do lado direito (não no meio da tela).
  const plusRef = useRef(null);
  const abrirMais = () => {
    const ir = (anchor) => onGo && onGo({ tab: 'stories', top: 'comunidade', story: 'add', anchor, at: Date.now() });
    medirAncora(plusRef, ir, { side: 'right' });
  };
  return (
    <View style={st.myStory}>
      <TouchableOpacity onPress={() => onGo && onGo({ tab: 'stories', top: 'comunidade', story: 'mine' })} activeOpacity={0.85} accessibilityLabel={last ? 'Ver o seu registro' : 'Criar o seu registro'}>
        <View style={st.myRing}>
          {photo ? (
            <Image source={{ uri: photo }} style={st.myImg} />
          ) : (
            <BolinhaGalaxia size={72} letra={name} fontSize={24} />
          )}
        </View>
      </TouchableOpacity>
      <TouchableOpacity ref={plusRef} onPress={abrirMais} style={st.myPlus} accessibilityLabel="Publicar: post, Reel, registro ou depoimento">
        <Ionicons name="add" size={18} color="#1A1200" />
      </TouchableOpacity>
      <Text style={st.myLabel} numberOfLines={1}>Registros</Text>
    </View>
  );
}

function Side({ tabs, currentKey, onTab, onLotus, onMenu, onProfile, profileOn, userName, onGo }) {
  return (
    <View style={st.side}>
      <MyStory onGo={onGo} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 12 }}>
        {tabs.map((t) => {
          const on = t.key === currentKey;
          return (
            <TouchableOpacity key={t.key} onPress={() => onTab(t)} style={[st.item, on && st.itemOn]} accessibilityLabel={t.label} accessibilityState={{ selected: on }}>
              <IconeLuz solto nome={t.icon.replace('-outline', '')} area={t.key} size={25} />
              <Text numberOfLines={1} style={[st.itemText, on && st.itemTextOn]}>{t.label}</Text>
            </TouchableOpacity>
          );
        })}
        <TouchableOpacity onPress={onProfile} style={[st.item, profileOn && st.itemOn]} accessibilityLabel="Perfil">
          <IconeLuz solto nome="person" area="eventos" size={25} />
          <Text numberOfLines={1} style={[st.itemText, profileOn && st.itemTextOn]}>Perfil</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={onMenu} style={st.item} accessibilityLabel="Explorar o Realyz: todas as áreas">
          <IconeLuz solto nome="grid" area="explorar" size={25} />
          <Text numberOfLines={1} style={st.itemText}>Explorar</Text>
        </TouchableOpacity>
      </ScrollView>
      {/* Rádio ou música tocando: o playerzinho fica aqui e acompanha em todas as abas. */}
      <DeskRadioPlayer />
      <TouchableOpacity onPress={onLotus} style={st.lotus} accessibilityLabel="Falar com a Lotus">
        <Image source={require('../../assets/lotus/fab_1.webp')} style={{ width: 34, height: 34 }} />
        <View style={{ marginLeft: 10, flex: 1 }}>
          <Text style={st.lotusTitle}>Falar com a Lotus</Text>
          <Text style={st.lotusSub} numberOfLines={1}>Peça o que precisar</Text>
        </View>
      </TouchableOpacity>
      <Text style={st.user} numberOfLines={1}>{userName}</Text>
    </View>
  );
}

// Atalhos da Community, que no computador saem de baixo dos stories e vêm para cá.
// Carteira em verde (cor de dinheiro), no app e no site.
const VERDE_CARTEIRA = '#1E9E5A';

const SHORTCUTS = [
  { top: 'noticias', label: 'Notícias', icon: 'newspaper-outline' },
  { top: 'eventos', label: 'Eventos', icon: 'sparkles-outline' },
  { go: { tab: 'hospedagem' }, label: 'Viagens', icon: 'airplane-outline' },
  { top: 'stream', label: 'Play', icon: 'play-circle-outline' },
  { top: 'trends', label: 'Trends', icon: 'flame-outline' },
  { top: 'lives', label: 'Ao vivo', icon: 'radio-outline', red: true },
];

function Rail({ onOrders, onLotus, onGo, commTop, currentKey }) {
  const { state, dispatch } = useStore();
  const [wallet, setWallet] = useState(false);
  const count = state.cart.reduce((n, c) => n + c.qty, 0);
  const last = state.orders.slice(0, 3);
  return (
    <ScrollView style={st.rail} contentContainerStyle={{ padding: 20, paddingTop: 24 }}>
      <View style={st.box}>
        {SHORTCUTS.map((t) => {
          const on = t.go ? currentKey === t.go.tab : currentKey === 'stories' && commTop === t.top;
          const red = t.red ? '#E5484D' : null;
          return (
            <TouchableOpacity key={t.top || t.label} onPress={() => onGo && onGo(t.go || { tab: 'stories', top: t.top })} style={[st.short, on && st.itemOn]} accessibilityLabel={t.label} accessibilityState={{ selected: on }}>
              <IconeLuz solto nome={t.icon.replace('-outline', '')} area={t.top || 'viagens'} size={25} />
              <Text numberOfLines={1} style={[st.shortText, red && { color: red }, on && { fontWeight: '800', color: red || colors.text }]}>{t.label}</Text>
              {t.top === 'lives' ? <QuantasLives style={{ marginLeft: 8 }} /> : null}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Carteira (verde, cor de dinheiro, sem mostrar o saldo) e, ao lado, um botãozinho para o carrinho. */}
      <View style={[st.box, st.walletRow]}>
        <TouchableOpacity onPress={() => setWallet(true)} style={st.walletBtn} accessibilityLabel="Abrir a carteira">
          <Ionicons name="wallet" size={18} color={VERDE_CARTEIRA} />
          <Text style={st.walletGold}>Carteira</Text>
          <Ionicons name="eye-off-outline" size={14} color={VERDE_CARTEIRA} style={{ marginLeft: 6 }} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => dispatch({ type: 'OPEN_CART' })} style={st.cartBtn} accessibilityLabel={count ? `Abrir o carrinho: ${count} ${count === 1 ? 'item' : 'itens'}` : 'Abrir o carrinho'}>
          <Ionicons name="cart-outline" size={18} color={colors.text} />
          {count ? (
            <View style={st.cartBadge}>
              <Text style={st.cartBadgeText}>{count > 9 ? '9+' : count}</Text>
            </View>
          ) : null}
        </TouchableOpacity>
      </View>

      <View style={st.box}>
        <Text style={st.boxLabel}>Pedidos recentes</Text>
        {last.length ? (
          last.map((o) => (
            <TouchableOpacity key={o.id} onPress={onOrders} style={st.order} accessibilityLabel={`Pedido em ${o.store}`}>
              <Text numberOfLines={1} style={st.orderName}>{o.store}</Text>
              <Text style={st.small}>{o.status}</Text>
            </TouchableOpacity>
          ))
        ) : (
          <Text style={st.small}>Nenhum pedido ainda.</Text>
        )}
        <TouchableOpacity onPress={onOrders} style={st.linkBtn}>
          <Text style={st.linkText}>Ver todos os pedidos</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity onPress={onLotus} style={[st.box, st.lotusBox]} accessibilityLabel="Falar com a Lotus">
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
          <Image source={require('../../assets/lotus/fab_1.webp')} style={{ width: 30, height: 30, marginRight: 8 }} />
          <Text style={st.lotusBig}>Diga Lotus.</Text>
        </View>
        <Text style={st.small}>Peça um eletricista, uma pizza ou o perfil de alguém. Ela mostra as opções e só confirma quando você mandar.</Text>
      </TouchableOpacity>

      <WalletScreen visible={wallet} onClose={() => setWallet(false)} />
    </ScrollView>
  );
}

// Teclado no computador: as setas ↑ e ↓ (e Page Up/Down, Home/End) rolam a tela do meio (o feed),
// sem precisar clicar nela antes. Escrevendo num campo de texto, as setas continuam no campo.
function useSetasRolam(coluna) {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
    const PASSO = { ArrowDown: 90, ArrowUp: -90 };
    const rolavel = (el) => {
      for (let n = el; n && n !== document.body; n = n.parentElement) {
        const o = window.getComputedStyle(n).overflowY;
        if ((o === 'auto' || o === 'scroll') && n.scrollHeight > n.clientHeight + 2) return n;
      }
      return null;
    };
    const tecla = (e) => {
      const alvo = e.target;
      const tag = alvo && alvo.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (alvo && alvo.isContentEditable)) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const k = e.key;
      if (!['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(k)) return;
      const col = coluna.current;
      if (!col || !col.getBoundingClientRect) return;
      const b = col.getBoundingClientRect();
      // O que rola é o que está no meio da coluna (o feed da página aberta).
      const meio = document.elementFromPoint(b.left + b.width / 2, b.top + Math.min(b.height / 2, 400));
      const sc = meio && col.contains(meio) ? rolavel(meio) : null;
      if (!sc) return;
      e.preventDefault();
      const pagina = sc.clientHeight * 0.85;
      if (k === 'Home') return sc.scrollTo({ top: 0, behavior: 'smooth' });
      if (k === 'End') return sc.scrollTo({ top: sc.scrollHeight, behavior: 'smooth' });
      sc.scrollBy({ top: PASSO[k] || (k === 'PageDown' ? pagina : -pagina), behavior: 'smooth' });
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, []);
}

// Moldura do computador: menu | tela do app | coluna da direita.
export default function DeskShell({ desk, rail, children, ...p }) {
  const coluna = useRef(null);
  useSetasRolam(coluna);
  if (!desk) {
    if (Platform.OS !== 'web') return children;
    // Navegador estreito (tablet): as telas do app numa coluna central.
    return (
      <View style={st.center}>
        <Aurora />
        <View style={st.column} ref={coluna}>{children}</View>
      </View>
    );
  }
  const nav = { ...p, onTab: deskNav(p.onTab), onMenu: deskNav(p.onMenu), onProfile: deskNav(p.onProfile), onGo: deskNav(p.onGo), onOrders: deskNav(p.onOrders) };
  return (
    <View style={st.page}>
      <Aurora />
      <Side {...nav} />
      <View style={st.center}>
        <View style={st.column} ref={coluna}>{children}</View>
      </View>
      {rail ? <Rail onOrders={nav.onOrders} onLotus={p.onLotus} onGo={nav.onGo} commTop={p.commTop} currentKey={p.currentKey} /> : null}
    </View>
  );
}

const st = StyleSheet.create({
  page: { flex: 1, flexDirection: 'row', backgroundColor: colors.bg },
  side: { width: 224, margin: 12, borderRadius: 28, ...vidro, borderWidth: 1, boxShadow: sombra, paddingTop: 20, paddingHorizontal: 12, paddingBottom: 14 },
  myStory: { alignSelf: 'center', alignItems: 'center', marginBottom: 18 },
  myRing: { width: 84, height: 84, borderRadius: 42, borderWidth: 3, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  myImg: { width: 72, height: 72, borderRadius: 36 },
  myPlus: { position: 'absolute', right: -2, top: 58, width: 28, height: 28, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.bg },
  myLabel: { marginTop: 6, color: colors.primaryDark, fontWeight: '800', fontSize: 13 },
  item: { flexDirection: 'row', alignItems: 'center', paddingVertical: 7, paddingHorizontal: 8, borderRadius: 18, marginBottom: 4 },
  itemOn: { backgroundColor: '#FFFFFF', boxShadow: sombra },
  itemText: { marginLeft: 12, fontSize: 15.5, color: colors.text, fontWeight: '600' },
  itemTextOn: { color: colors.text, fontWeight: '800' },
  lotus: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.8)', ...degrade('linear-gradient(140deg, rgba(255,214,110,0.5) 0%, rgba(190,150,255,0.4) 100%)'), borderWidth: 1, borderColor: '#FFFFFF', borderRadius: 22, padding: 12, marginTop: 8, boxShadow: sombra },
  lotusTitle: { color: colors.text, fontWeight: '800', fontSize: 14 },
  lotusSub: { color: colors.muted, fontSize: 12, marginTop: 1 },
  user: { color: colors.muted, fontSize: 12.5, marginTop: 12, marginLeft: 6 },
  center: { flex: 1, alignItems: 'center' },
  column: { flex: 1, width: '100%', maxWidth: CONTENT_MAX },
  rail: { width: 340, flexGrow: 0 },
  box: { ...vidro, borderRadius: 26, padding: 16, marginBottom: 14, borderWidth: 1, boxShadow: sombra },
  boxLabel: { color: colors.muted, fontSize: 13, fontWeight: '700', marginBottom: 6 },
  big: { color: colors.text, fontSize: 17, fontWeight: '800', marginBottom: 10 },
  small: { color: colors.muted, fontSize: 13.5, lineHeight: 19 },
  linkBtn: { marginTop: 10 },
  linkText: { color: colors.primaryDark, fontWeight: '700', fontSize: 14 },
  goldBtn: { backgroundColor: colors.primary, borderRadius: 999, paddingVertical: 11, alignItems: 'center' },
  goldText: { color: colors.onPrimary, fontWeight: '800' },
  order: { paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.border },
  orderName: { color: colors.text, fontWeight: '700', fontSize: 14.5 },
  lotusBox: { backgroundColor: 'rgba(255,255,255,0.8)', ...degrade('linear-gradient(140deg, rgba(255,214,110,0.45) 0%, rgba(190,150,255,0.35) 100%)') },
  lotusBig: { color: '#A8843A', fontSize: 22, fontWeight: '800' },
  short: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 8, borderRadius: 18 },
  shortText: { marginLeft: 12, fontSize: 15, color: colors.text, fontWeight: '600' },
  walletRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  walletBtn: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  walletGold: { color: VERDE_CARTEIRA, fontWeight: '800', fontSize: 15, marginLeft: 8 },
  cartBtn: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  cartBadge: { position: 'absolute', top: -4, right: -4, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  cartBadgeText: { color: colors.onPrimary, fontSize: 10, fontWeight: '800' },
  walletLink: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingVertical: 6, paddingHorizontal: 8 },
  walletText: { color: colors.muted, fontSize: 13, fontWeight: '600', marginLeft: 6, marginRight: 6 },
});
