import { StyleSheet } from 'react-native';
import { colors } from '../theme';
import { vidro, sombra, ouro } from '../luz';

// Estilos comuns da entrada e do cadastro.
export const authStyles = StyleSheet.create({
  panel: {
    ...vidro,
    borderRadius: 32,
    borderWidth: 1.5,
    boxShadow: sombra,
    padding: 22,
  },
  label: { fontSize: 13, fontWeight: '700', color: colors.text, marginBottom: 10 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 54,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    backgroundColor: '#FFFFFF',
    boxShadow: 'none',
    paddingHorizontal: 14,
  },
  input: { flex: 1, color: colors.text, fontSize: 16, marginLeft: 10, paddingVertical: 0 },
  hint: { color: colors.muted, fontSize: 12, marginTop: 8 },
  check: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 16 },
  checkText: { color: colors.text, fontWeight: '700', fontSize: 14 },
  checkSub: { color: colors.muted, fontSize: 12, marginTop: 2 },
  btn: {
    height: 58,
    borderRadius: 29,
    ...ouro,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },
  btnText: { color: colors.onPrimary, fontWeight: '800', fontSize: 17, marginLeft: 8 },
  link: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 16 },
  linkText: { color: colors.accent, fontWeight: '700', fontSize: 14, marginLeft: 6 },
});
