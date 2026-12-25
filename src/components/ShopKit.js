import { openProduct, needsChoice } from './ProductSheet';
import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Modal, ScrollView } from 'react-native';
import { Text } from '../responsive';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { degrade, sombra } from '../luz';
import { colors, soft, brl } from '../theme';
import { ProductThumb, Badge } from './ui';
import { storeTrust } from '../storeTrust';
import { SeloIlustrativa } from './Ilustrativa';

// Peças do visual do Shop (aba Shop do rodapé), usadas também no Food, na Loja,
// em Eventos e nas páginas das empresas, para o app inteiro ter a mesma cara.

// Faixa clarinha de título (como o "Você no comando." do Shop).
export function ShopHero({ title, sub, icon }) {
  return (
    <View style={styles.hero}>
      {icon ? <Ionicons name={icon} size={18} color={colors.primary} style={{ marginRight: 8 }} /> : null}
      <View style={{ flex: 1 }}>
        <Text style={styles.heroTitle}>{title}</Text>
        {sub ? <Text style={styles.heroSub}>{sub}</Text> : null}
      </View>
    </View>
  );
}

// Atalhos redondos: ícone pequeno dentro de um círculo, com o nome embaixo (4 por linha).
// items: [{ key, label, ion, color }]. Com `value`, o atalho escolhido fica preenchido.
export function CircleShortcuts({ items, value, onPress }) {
  return (
    <View style={styles.circleGrid}>
      {items.map((c) => {
        const tint = c.color || colors.primary;
        const on = value !== undefined && c.key === value;
        return (
          <TouchableOpacity key={c.key} style={styles.circleItem} onPress={() => onPress(c.key)} activeOpacity={0.8} accessibilityLabel={c.label}>
            <View style={[styles.circle, { borderColor: tint + '66', backgroundColor: on ? tint : tint + '12' }]}>
              <Ionicons name={on ? c.ion.replace('-outline', '') : c.ion} size={18} color={on ? colors.onPrimary : tint} />
            </View>
            <Text
              style={[styles.circleLabel, on && { color: tint }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              {c.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}


// Menu em pílulas (moderno, no estilo das abas do site): uma linha que passa para o lado.
// A escolhida fica escura com letra dourada, como o botão "Você no comando" do Shop.
export function PillTabs({ items, value, onPress }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pillRow} contentContainerStyle={{ paddingHorizontal: 16 }}>
      {items.map((c) => {
        const on = c.key === value;
        const hot = c.color && c.color !== colors.primary;
        return (
          <TouchableOpacity key={c.key} style={[styles.pill, on && styles.pillOn]} onPress={() => onPress(c.key)} activeOpacity={0.85} accessibilityLabel={c.label} accessibilityState={{ selected: on }}>
            <Ionicons name={on ? c.ion.replace('-outline', '') : c.ion} size={15} color={on ? '#F5C331' : hot ? c.color : colors.primary} />
            <Text numberOfLines={1} style={[styles.pillText, on && styles.pillTextOn]}>{c.label}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

// Vitrine do Shop: botão escuro e dourado ("Você no comando · Categorias"). Tocar abre uma tela por
// cima com todos os setores para escolher o tipo de produto (em vez da grade ocupando a página).
const NIGHT = '#0B1124';
const GOLD = '#F5C331';
export function CategoryPicker({ items, onPick, news }) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  return (
    <>
      <TouchableOpacity style={styles.catBar} onPress={() => setOpen(true)} activeOpacity={0.9} accessibilityLabel="Escolher o tipo de produto">
        <View style={styles.catIcon}>
          <Ionicons name="grid-outline" size={18} color={colors.primary} />
        </View>
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={styles.catTitle}>Você no comando.</Text>
          <Text style={styles.catSub}>Escolha o tipo de produto</Text>
        </View>
        {news ? (
          <View style={{ alignItems: 'flex-end', marginRight: 8 }}>
            <Text style={styles.catNum}>{news}</Text>
            <Text style={styles.catNumSub}>novidades</Text>
          </View>
        ) : null}
        <Ionicons name="ellipsis-vertical" size={20} color={colors.primary} style={{ paddingHorizontal: 6 }} />
      </TouchableOpacity>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)} statusBarTranslucent>
        <View style={styles.pickBack}>
          <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={() => setOpen(false)} />
          <View style={[styles.pickSheet, { paddingBottom: 16 + insets.bottom }]}>
            <View style={styles.pickGrip} />
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <Text style={styles.pickTitle}>O que você procura?</Text>
              <TouchableOpacity onPress={() => setOpen(false)} style={styles.pickX} accessibilityLabel="Fechar">
                <Ionicons name="close" size={18} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 460 }} showsVerticalScrollIndicator={false}>
              <View style={styles.circleGrid}>
                {items.map((c) => (
                  <TouchableOpacity
                    key={c.key}
                    style={styles.circleItem}
                    onPress={() => {
                      setOpen(false);
                      onPick(c.key);
                    }}
                    activeOpacity={0.8}
                    accessibilityLabel={c.label}
                  >
                    <View style={styles.pickCircle}>
                      <Ionicons name={c.ion} size={22} color={colors.primary} />
                    </View>
                    <Text style={styles.pickLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                      {c.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

// Título de seção com ação à direita ("Ver loja", "Ver todas"...).
export function ShopHead({ title, action, onAction }) {
  return (
    <View style={styles.sectionHead}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action ? (
        <TouchableOpacity onPress={onAction}>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: colors.primaryDark, fontWeight: '600', fontSize: 13 }}>{action}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

// Cartão de produto do Shop: foto, nome, loja, preço e botão "+ Carrinho".
export function ShopProductCard({ p, storeName, onAdd, style, sponsored, onPress, dark }) {
  // dark: visual da Vitrine (botão azul-noite com letra dourada, patrocinado com borda dourada).
  return (
    <View style={[styles.prod, sponsored && (dark ? styles.prodSpGold : styles.prodSp), style]}>
      {/* Foto e nome: abrem a tela do produto (fotos, vídeo, opções e ficha). */}
      <TouchableOpacity activeOpacity={0.85} onPress={onPress || (() => openProduct(p))} accessibilityLabel={`Ver ${p.name}`}>
        <ProductThumb product={p} size={140} larga />
        {p.video ? <View style={styles.vBadge}><Ionicons name="play" size={10} color="#fff" /></View> : null}
      </TouchableOpacity>
      {sponsored ? (
        <View style={[styles.spTag, dark && { backgroundColor: NIGHT }]}>
          <Text style={[styles.spTagText, dark && { color: GOLD }]}>Patrocinado</Text>
        </View>
      ) : null}
      {p.ilustrativa ? <SeloIlustrativa small style={{ marginTop: 4 }} /> : null}
      {p.launch ? <Text style={styles.launch}>LANÇAMENTO</Text> : null}
      <Text numberOfLines={2} style={styles.prodName} onPress={() => openProduct(p)}>
        {p.name}
      </Text>
      {/* Cores disponíveis e "últimas unidades": chamam o olho na vitrine. */}
      {(() => {
        const cores = ((p.options || []).find((g) => g.values.some((v) => v.hex)) || { values: [] }).values.filter((v) => v.hex).slice(0, 5);
        const left = p.stock;
        return (
          <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 4 }}>
            {cores.map((v) => <View key={v.label} style={[styles.cDot, { backgroundColor: v.hex }]} />)}
            {left != null && left > 0 && left <= 10 ? <Text style={styles.lowStock} numberOfLines={1}>{cores.length ? ' · ' : ''}Últimas {left}</Text> : null}
          </View>
        );
      })()}
      {storeName ? <Text style={styles.prodStore}>{storeName}</Text> : null}
      <Text style={styles.prodPrice}>{brl(p.price)}</Text>
      {p.stock === undefined || p.stock > 0 ? (
        <TouchableOpacity style={[styles.addBtn, dark && { backgroundColor: NIGHT }]} onPress={() => (needsChoice(p) ? openProduct(p) : onAdd && onAdd())} accessibilityLabel={`Adicionar ${p.name} ao carrinho`}>
          <Ionicons name="add" size={16} color={dark ? GOLD : colors.onPrimary} />
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.addText, dark && { color: GOLD }]}>Carrinho</Text>
        </TouchableOpacity>
      ) : (
        <View style={[styles.addBtn, { backgroundColor: colors.cardAlt }]}>
          <Text style={[styles.addText, { color: colors.danger }]}>Esgotado</Text>
        </View>
      )}
    </View>
  );
}

// Grade de 2 colunas para os cartões de produto.
export function ShopGrid({ children }) {
  return <View style={styles.grid}>{children}</View>;
}

// Linha de loja: logo num quadradinho, nome, categoria, nota e selo de patrocinado.
// Selo de confiança da loja: vem das vendas fechadas e entregues pelo Realyz (src/storeTrust.js).
export function TrustLine({ s, style }) {
  const t = storeTrust(s);
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', marginTop: 3 }, style]}>
      {t.level ? <Ionicons name={t.level.icon} size={12} color={colors.success} /> : null}
      <Text numberOfLines={1} style={{ color: t.level ? colors.success : colors.muted, fontSize: 11.5, fontWeight: '700', marginLeft: t.level ? 4 : 0 }}>
        {t.level ? `${t.level.label} · ` : 'Loja nova · '}
        {t.sales} vendas pelo Realyz
      </Text>
    </View>
  );
}

export function StoreRow({ s, onPress, extra }) {
  return (
    <TouchableOpacity style={styles.storeRow} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.storeLogo}>
        <Text style={{ color: colors.text, fontSize: 22 }}>{s.logo}</Text>
      </View>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={styles.storeName}>{s.name}</Text>
        <Text style={styles.storeMeta}>
          {s.category}
          {s.city ? ` · ${s.city}` : ''} · <Text style={{ color: colors.accent, fontWeight: '700' }}>★ {s.rating}</Text>
          {s.shipsBrazil ? ' · envia p/ todo o Brasil' : ''}
        </Text>
        {s.ilustrativa ? <SeloIlustrativa style={{ marginTop: 4 }} /> : <TrustLine s={s} />}
        {s.descontoPrestador ? (
          <Text style={{ color: colors.success, fontSize: 11.5, fontWeight: '700', marginTop: 3 }} numberOfLines={1}>🧾 Parceira do prestador · {s.descontoPrestador}% com nota de serviço</Text>
        ) : null}
        {extra}
      </View>
      {s.sponsored ? <Badge label="Patrocinado" color={colors.sponsored} /> : s.recommended ? <Badge label="Recomendado" /> : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  pillRow: { marginHorizontal: -16, marginBottom: 14, flexGrow: 0 },
  pill: { flexDirection: 'row', alignItems: 'center', height: 38, paddingHorizontal: 14, borderRadius: 19, marginRight: 8, backgroundColor: colors.card || '#fff', borderWidth: 1, borderColor: colors.border },
  pillOn: { backgroundColor: '#0B1124', borderColor: '#0B1124' },
  pillText: { marginLeft: 6, color: colors.text, fontWeight: '700', fontSize: 13 },
  pillTextOn: { color: '#F5C331' },
  vBadge: { position: 'absolute', right: 4, bottom: 4, width: 18, height: 18, borderRadius: 9, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
  cDot: { width: 10, height: 10, borderRadius: 5, marginRight: 3, borderWidth: 1, borderColor: 'rgba(0,0,0,0.15)', marginTop: 3 },
  lowStock: { color: '#C77D12', fontSize: 10.5, fontWeight: '800', marginTop: 3 },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    ...degrade('linear-gradient(110deg, rgba(255,205,90,0.55) 0%, rgba(255,150,205,0.28) 50%, rgba(160,120,255,0.42) 100%)'),
    boxShadow: sombra,
    paddingVertical: 16,
    paddingHorizontal: 18,
    marginBottom: 12,
  },
  heroTitle: { color: colors.text, fontSize: 24, fontWeight: '800', letterSpacing: -0.3 },
  heroSub: { color: colors.muted, fontSize: 12, marginTop: 1 },
  circleGrid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8, marginHorizontal: -4 },
  circleItem: { width: '25%', alignItems: 'center', paddingHorizontal: 4, marginBottom: 12 },
  circle: { width: 46, height: 46, borderRadius: 23, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  circleLabel: { color: colors.text, fontWeight: '700', fontSize: 11, marginTop: 5, textAlign: 'center' },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, marginTop: 4 },
  sectionTitle: { color: colors.text, fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 10 },
  prod: {
    width: '48.5%',
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 10,
    ...soft,
    marginBottom: 10,
  },
  prodSp: { borderWidth: 1, borderColor: 'rgba(108,92,231,0.35)' },
  prodSpGold: { borderWidth: 1.5, borderColor: 'rgba(226,182,73,0.85)' },
  catBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, ...degrade('linear-gradient(110deg, rgba(255,214,110,0.42) 0%, rgba(255,255,255,0.2) 45%, rgba(170,130,255,0.32) 100%)'), boxShadow: sombra, borderRadius: 24, padding: 12, marginBottom: 14, borderWidth: 1, borderColor: colors.border, ...soft },
  catIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  catTitle: { color: colors.text, fontWeight: '800', fontSize: 15 },
  catSub: { color: colors.muted, fontSize: 11.5, marginTop: 1 },
  catNum: { color: colors.primaryDark, fontWeight: '900', fontSize: 17 },
  catNumSub: { color: colors.muted, fontSize: 9 },
  catSwap: { color: colors.primaryDark, fontWeight: '800', fontSize: 13, marginRight: 2 },
  pickBack: { flex: 1, backgroundColor: 'rgba(31,42,68,0.25)' },
  pickSheet: { backgroundColor: colors.bg, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 16, paddingTop: 8 },
  pickGrip: { alignSelf: 'center', width: 44, height: 4, borderRadius: 2, backgroundColor: colors.borderStrong, marginBottom: 12 },
  pickTitle: { flex: 1, color: colors.text, fontWeight: '900', fontSize: 17 },
  pickX: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center' },
  pickCircle: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', ...soft },
  pickLabel: { color: colors.text, fontWeight: '700', fontSize: 11, marginTop: 6, textAlign: 'center' },
  spTag: { position: 'absolute', top: 8, right: 8, backgroundColor: colors.sponsored, borderRadius: 7, paddingHorizontal: 6, paddingVertical: 2 },
  spTagText: { color: '#FFFFFF', fontSize: 9, fontWeight: '800' },
  launch: { color: colors.accent, fontSize: 9, fontWeight: '800', letterSpacing: 0.6, marginTop: 6 },
  prodName: { color: colors.text, fontWeight: '700', fontSize: 13, marginTop: 8, minHeight: 34 },
  prodStore: { color: colors.muted, fontSize: 11, marginTop: 2 },
  prodPrice: { color: colors.primaryDark, fontWeight: '700', fontSize: 15, marginTop: 4 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 36,
    borderRadius: 11,
    backgroundColor: colors.primary,
    marginTop: 8,
  },
  addText: { color: colors.onPrimary, fontWeight: '700', fontSize: 12, marginLeft: 2 },
  storeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 12,
    marginBottom: 8,
    ...soft,
  },
  storeLogo: { width: 44, height: 44, borderRadius: 13, backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center' },
  storeName: { color: colors.text, fontWeight: '700' },
  storeMeta: { color: colors.muted, fontSize: 12, marginTop: 2 },
});
