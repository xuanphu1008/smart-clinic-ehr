import { StyleSheet, View } from 'react-native';

import { colors } from '../theme';

export function Rivet() {
  return <View style={styles.rivet} />;
}

const styles = StyleSheet.create({
  rivet: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.brass,
    boxShadow: 'inset 0px 1px 1px rgba(255,240,215,0.45), 0px 1px 2px rgba(30,18,5,0.55)',
  },
});
