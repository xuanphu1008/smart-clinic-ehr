const light = {
  page: '#EEEFF1',
  card: '#FFFFFF',
  raised: '#FFFFFF',
  deep: '#0E3B39',
  teal: '#2EC4B6',
  mint: '#7FF0E3',
  onMint: '#141C1B',
  ink: '#141C1B',
  muted: '#55605E',
  chosen: '#141C1B',
  onChosen: '#FFFFFF',
  chosenAccent: '#7FF0E3',
  onDeep: '#FFFFFF',
  onDeepMuted: '#C5D6D4',
  danger: '#A3231B',
  onDanger: '#FFFFFF',
  dangerSoft: '#FBE4E1',
  warn: '#7A4B00',
  warnSoft: '#FFF0D6',
  veil: 'rgba(20,28,27,0.45)',
};

export type Colors = typeof light;

const dark: Colors = {
  page: '#0F1615',
  card: '#1B2524',
  raised: '#273331',
  deep: '#0E3B39',
  teal: '#2EC4B6',
  mint: '#7FF0E3',
  onMint: '#141C1B',
  ink: '#EDF2F1',
  muted: '#A6B3B1',
  chosen: '#EDF2F1',
  onChosen: '#141C1B',
  chosenAccent: '#0B5E57',
  onDeep: '#FFFFFF',
  onDeepMuted: '#C5D6D4',
  danger: '#FF9C92',
  onDanger: '#2A0E0B',
  dangerSoft: '#3B1B18',
  warn: '#FFC56B',
  warnSoft: '#3A2A0F',
  veil: 'rgba(0,0,0,0.65)',
};

export const palettes = { light, dark };

export const fonts = {
  light: 'BeVietnamPro_300Light',
  body: 'BeVietnamPro_400Regular',
  medium: 'BeVietnamPro_500Medium',
  bold: 'BeVietnamPro_600SemiBold',
};

export const radius = { card: 28, field: 16, pill: 999 };

export const space = { edge: 18, gap: 12 };

export const dock = { height: 76, gap: 10 };

export const motion = {
  quick: { damping: 26, stiffness: 320, mass: 1 },
  curve: [0.22, 1, 0.36, 1],
  stagger: 45,
} as const;
