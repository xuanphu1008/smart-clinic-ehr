import * as SecureStore from 'expo-secure-store';
import { Appearance } from 'react-native';

const KEY = 'appearance';

export const APPEARANCES = [
  { value: 'auto', label: 'Theo máy' },
  { value: 'light', label: 'Sáng' },
  { value: 'dark', label: 'Tối' },
] as const;

export type AppearanceChoice = (typeof APPEARANCES)[number]['value'];

export function savedAppearance(): AppearanceChoice {
  const saved = SecureStore.getItem(KEY);
  return APPEARANCES.find(({ value }) => value === saved)?.value ?? 'auto';
}

export function saveAppearance(choice: AppearanceChoice) {
  Appearance.setColorScheme(choice);
  SecureStore.setItem(KEY, choice);
}
