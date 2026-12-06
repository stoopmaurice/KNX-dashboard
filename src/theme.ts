import { StyleSheet } from 'react-native';

export const colors = {
  bg: '#0f1115',
  card: '#1a1d24',
  cardOn: '#3a3217',
  border: '#2a2e38',
  text: '#f2f3f5',
  muted: '#8a8f9c',
  accent: '#f5c542',
  blue: '#4c8dff',
  green: '#3ecf8e',
  red: '#ff5c5c',
  orange: '#ffa53e',
};

export const ui = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  title: { color: colors.text, fontSize: 28, fontWeight: '700', paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 },
  section: { color: colors.muted, fontSize: 13, fontWeight: '600', textTransform: 'uppercase', marginTop: 18, marginBottom: 6, paddingHorizontal: 16 },
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: colors.border },
  input: { backgroundColor: colors.card, color: colors.text, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, borderWidth: 1, borderColor: colors.border },
  label: { color: colors.muted, fontSize: 13, marginBottom: 6 },
  text: { color: colors.text, fontSize: 16 },
  muted: { color: colors.muted, fontSize: 13 },
  button: { backgroundColor: colors.blue, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 16, alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  buttonGhost: { backgroundColor: colors.border, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 14, alignItems: 'center' },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, marginRight: 8, marginBottom: 8 },
  chipOn: { backgroundColor: colors.blue, borderColor: colors.blue },
  chipText: { color: colors.text, fontSize: 14 },
});
