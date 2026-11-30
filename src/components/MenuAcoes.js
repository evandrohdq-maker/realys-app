// Menu de opções (folha de baixo) que funciona igual no celular e no site: o Alert do site só tem
// OK/Cancelar, então menus com várias opções (apagar para mim / para todos, encaminhar…) usam este.
import React from 'react';
import { View, Modal, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '../responsive';
import { colors } from '../theme';

// menu: { titulo, texto, itens: [{ label, icon, perigo, onPress }] } ou null
export default function MenuAcoes({ menu, onClose }) {
  const insets = useSafeAreaInsets();
  if (!menu) return null;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={st.fundo} activeOpacity={1} onPress={onClose} accessibilityLabel="Fechar">
        <TouchableOpacity activeOpacity={1} style={[st.folha, { paddingBottom: 10 + insets.bottom }]}>
          {menu.titulo ? <Text style={st.titulo} numberOfLines={1}>{menu.titulo}</Text> : null}
          {menu.texto ? <Text style={st.texto} numberOfLines={3}>{menu.texto}</Text> : null}
          {menu.itens.map((it) => (
            <TouchableOpacity key={it.label} style={st.item} onPress={() => (onClose(), setTimeout(() => it.onPress && it.onPress(), 60))} accessibilityLabel={it.label}>
              <Ionicons name={it.icon || 'ellipse-outline'} size={20} color={it.perigo ? '#D64545' : colors.text} />
              <Text style={[st.itemT, it.perigo && { color: '#D64545' }]}>{it.label}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={[st.item, { justifyContent: 'center' }]} onPress={onClose} accessibilityLabel="Cancelar">
            <Text style={[st.itemT, { marginLeft: 0, color: colors.muted, fontWeight: '700' }]}>Cancelar</Text>
          </TouchableOpacity>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const st = StyleSheet.create({
  fundo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end', alignItems: 'center' },
  folha: { width: '100%', maxWidth: 520, backgroundColor: colors.card || '#fff', borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingTop: 14, paddingHorizontal: 8 },
  titulo: { fontWeight: '800', fontSize: 16, color: colors.text, paddingHorizontal: 12 },
  texto: { color: colors.muted, fontSize: 13, paddingHorizontal: 12, marginTop: 3, marginBottom: 6 },
  item: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, paddingHorizontal: 12 },
  itemT: { fontSize: 15.5, color: colors.text, marginLeft: 12 },
});
