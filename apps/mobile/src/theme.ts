const light = {
  page: '#F4F7F6',
  card: '#FFFFFF',
  raised: '#FFFFFF',
  line: '#E1E8E6',
  ink: '#12201E',
  muted: '#55625F',
  primary: '#0B5E57',
  onPrimary: '#FFFFFF',
  soft: '#D8F3EE',
  onSoft: '#084841',
  deep: '#0E3B39',
  onDeep: '#FFFFFF',
  onDeepMuted: '#C5D6D4',
  frost: 'rgba(255,255,255,0.14)',
  teal: '#2EC4B6',
  mint: '#7FF0E3',
  onMint: '#12201E',
  rose: '#FADDE6',
  onRose: '#8A2450',
  blue: '#DCE6FB',
  onBlue: '#24408A',
  violet: '#EADFF7',
  onViolet: '#55308A',
  olive: '#E6EBCF',
  onOlive: '#48520F',
  sand: '#F3E3D3',
  onSand: '#6B3F16',
  sky: '#D5ECF7',
  onSky: '#0F4C68',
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
  raised: '#1B2524',
  line: '#2D3938',
  ink: '#EDF2F1',
  muted: '#A6B3B1',
  primary: '#7FF0E3',
  onPrimary: '#12201E',
  soft: '#17443F',
  onSoft: '#B9F6EE',
  deep: '#12433F',
  onDeep: '#FFFFFF',
  onDeepMuted: '#C5D6D4',
  frost: 'rgba(255,255,255,0.14)',
  teal: '#2EC4B6',
  mint: '#7FF0E3',
  onMint: '#12201E',
  rose: '#542238',
  onRose: '#FBD3E0',
  blue: '#22335F',
  onBlue: '#CBD9FB',
  violet: '#3C2A58',
  onViolet: '#E4D5F8',
  olive: '#38401A',
  onOlive: '#E3EBBE',
  sand: '#4A3220',
  onSand: '#F6DEC7',
  sky: '#173F52',
  onSky: '#C9E8F7',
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

export const text = {
  number: { fontFamily: fonts.bold, fontSize: 44, lineHeight: 52, letterSpacing: -0.5 },
  title: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 38, letterSpacing: -0.3 },
  heading: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 28, letterSpacing: 0 },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, letterSpacing: 0 },
  caption: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, letterSpacing: 0 },
};

export const radius = { field: 12, card: 20, hero: 24, pill: 999 };

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, edge: 20 };

export const motion = {
  quick: { damping: 26, stiffness: 320, mass: 1 },
  curve: [0.22, 1, 0.36, 1],
  stagger: 45,
} as const;
