import { StyleSheet } from 'react-native';

import { colors, fonts } from '../theme';

export const formStyles = StyleSheet.create({
  title: { fontFamily: fonts.display, fontSize: 22, color: colors.onCognac, textAlign: 'center' },
  scroll: { flexGrow: 0, flexShrink: 1 },
  fields: { gap: 10 },
  message: { fontFamily: fonts.medium, fontSize: 16, color: colors.onCognacError, textAlign: 'center' },
  footer: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
});
