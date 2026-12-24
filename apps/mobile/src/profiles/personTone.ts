import type { Colors } from '../theme';

const ON_TONE = { rose: 'onRose', blue: 'onBlue', violet: 'onViolet', olive: 'onOlive', sand: 'onSand', sky: 'onSky' } as const;

export type PersonTone = keyof typeof ON_TONE;
export type Tone = PersonTone | 'neutral';

const PERSON_TONES = Object.keys(ON_TONE) as PersonTone[];

export function personTone(profileIds: string[], id: string): Tone {
  const position = profileIds.indexOf(id);
  return position < 0 ? 'neutral' : PERSON_TONES[position % PERSON_TONES.length];
}

export const toneColors = (colors: Colors, tone: Tone) =>
  tone === 'neutral' ? { backgroundColor: colors.line, color: colors.ink } : { backgroundColor: colors[tone], color: colors[ON_TONE[tone]] };
