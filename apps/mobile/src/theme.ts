export const colors = {
  page: '#EEEFF1',
  card: '#FFFFFF',
  deep: '#0E3B39',
  teal: '#2EC4B6',
  mint: '#7FF0E3',
  ink: '#141C1B',
  muted: '#55605E',
  onDeep: '#FFFFFF',
  onDeepMuted: '#C5D6D4',
  danger: '#A3231B',
  dangerSoft: '#FBE4E1',
  warn: '#7A4B00',
  warnSoft: '#FFF0D6',
  veil: 'rgba(20,28,27,0.45)',
};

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
