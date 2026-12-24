import Svg, { Path } from 'react-native-svg';

export const PATHS = {
  user: 'M 12 4 a 4 4 0 1 1 -0.1 0 M 4 20 c 0 -4 3.6 -6 8 -6 s 8 2 8 6',
  mail: 'M 4 6 H 20 V 18 H 4 Z M 4 7 L 12 13 L 20 7',
  lock: 'M 6 11 H 18 V 20 H 6 Z M 8.5 11 V 8 a 3.5 3.5 0 0 1 7 0 V 11',
  phone: 'M 8 3 H 16 a 1.5 1.5 0 0 1 1.5 1.5 V 19.5 A 1.5 1.5 0 0 1 16 21 H 8 a 1.5 1.5 0 0 1 -1.5 -1.5 V 4.5 A 1.5 1.5 0 0 1 8 3 M 10.5 18 H 13.5',
  calendar: 'M 4 6 H 20 V 20 H 4 Z M 4 10 H 20 M 8 3 V 7 M 16 3 V 7',
  eye: 'M 2 12 C 5 7 8 5.5 12 5.5 S 19 7 22 12 C 19 17 16 18.5 12 18.5 S 5 17 2 12 M 12 9 a 3 3 0 1 1 -0.1 0',
  eyeOff: 'M 2 12 C 5 7 8 5.5 12 5.5 S 19 7 22 12 C 19 17 16 18.5 12 18.5 S 5 17 2 12 M 4 4 L 20 20',
  close: 'M 6 6 L 18 18 M 18 6 L 6 18',
  back: 'M 19 12 H 5 M 11 6 L 5 12 L 11 18',
  ticket: 'M 4 6 H 20 V 10 a 2 2 0 0 0 0 4 V 18 H 4 V 14 a 2 2 0 0 0 0 -4 Z M 14 6 V 8 M 14 11 V 13 M 14 16 V 18',
  note: 'M 6 3.5 H 14 L 18 7.5 V 20.5 H 6 Z M 9 11 H 15 M 9 15 H 15',
  plus: 'M 12 5 V 19 M 5 12 H 19',
  home: 'M 4 11 L 12 4 L 20 11 V 20 H 14.5 V 14 H 9.5 V 20 H 4 Z',
  heart: 'M 12 20 C 5 15 3 11.5 3 8.5 A 4.5 4.5 0 0 1 12 7 A 4.5 4.5 0 0 1 21 8.5 C 21 11.5 19 15 12 20 Z',
  family: 'M 9 5 a 3.5 3.5 0 1 1 -0.1 0 M 2.5 20 c 0 -4 2.8 -5.5 6.5 -5.5 s 6.5 1.5 6.5 5.5 M 16 5.5 a 3 3 0 0 1 0 6 M 18 14.8 c 2.3 0.7 3.5 2.4 3.5 5.2',
  open: 'M 7 17 L 17 7 M 8.5 7 H 17 V 15.5',
  next: 'M 9 6 L 15 12 L 9 18',
  info: 'M 12 3 a 9 9 0 1 1 -0.1 0 M 12 11 V 16.5 M 12 7.6 V 7.7',
  gear: 'M 10.2 5.2 L 10.4 2.5 L 13.6 2.5 L 13.8 5.2 L 15.5 5.9 L 17.5 4.2 L 19.8 6.5 L 18.1 8.5 L 18.8 10.2 L 21.5 10.4 L 21.5 13.6 L 18.8 13.8 L 18.1 15.5 L 19.8 17.5 L 17.5 19.8 L 15.5 18.1 L 13.8 18.8 L 13.6 21.5 L 10.4 21.5 L 10.2 18.8 L 8.5 18.1 L 6.5 19.8 L 4.2 17.5 L 5.9 15.5 L 5.2 13.8 L 2.5 13.6 L 2.5 10.4 L 5.2 10.2 L 5.9 8.5 L 4.2 6.5 L 6.5 4.2 L 8.5 5.9 Z M 12 9 a 3 3 0 1 1 -0.1 0',
  check: 'M 4 13 L 9.5 18 L 20 6',
  bell: 'M 6 16 V 10 a 6 6 0 0 1 12 0 V 16 L 19.5 18 H 4.5 Z M 10 21 H 14',
  clock: 'M 12 3 a 9 9 0 1 1 -0.1 0 M 12 7.5 V 12 L 15 14',
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, color, size = 20 }: { name: IconName; color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={PATHS[name]} fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
