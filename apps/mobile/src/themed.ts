import { StyleSheet, useColorScheme } from 'react-native';

import { type Colors, palettes } from './theme';

type Styles = Parameters<typeof StyleSheet.create>[0];

const useScheme = () => (useColorScheme() === 'dark' ? 'dark' : 'light');

export const useColors = () => palettes[useScheme()];

export function themed<T extends Styles>(make: (colors: Colors) => T) {
  const sheets = { light: StyleSheet.create(make(palettes.light)), dark: StyleSheet.create(make(palettes.dark)) };
  return () => sheets[useScheme()];
}
