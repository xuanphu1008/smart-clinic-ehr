export const colors = {
  desk: '#F6F3EC',
  deskEdge: '#ECE7DC',
  cover: '#3F5E4E',
  coverLight: '#466856',
  coverDark: '#3A5748',
  spine: '#355042',
  onCover: '#F4F1EA',
  paper: '#FCFBF7',
  paperEdge: '#EAE4D7',
  paperLine: '#CBC3AF',
  ink: '#1C2A24',
  cognac: '#7C5A41',
  onCognac: '#FAF7F2',
  white: '#FFFFFF',
  muted: '#55665E',
  line: '#DDD5C7',
  lineSoft: '#E8E1D4',
  sageTint: '#E7EDE9',
  error: '#A3423A',
  brass: '#B08D57',
  brassLight: '#C2A26E',
  brassDark: '#8F7044',
  ribbon: '#2E4438',
};

export const fonts = {
  body: 'BeVietnamPro_400Regular',
  medium: 'BeVietnamPro_500Medium',
  bold: 'BeVietnamPro_600SemiBold',
  display: 'Lora_600SemiBold',
};

export const shadows = {
  contact: '1px 2px 4px rgba(30,40,34,0.20)',
  ambient: '8px 18px 38px rgba(30,40,34,0.18)',
  small: '0px 1px 2px rgba(30,40,34,0.14), 2px 4px 10px rgba(30,40,34,0.10)',
};

export const motion = {
  quick: { damping: 26, stiffness: 320, mass: 1 },
  curve: [0.22, 1, 0.36, 1],
  stagger: 45,
} as const;
