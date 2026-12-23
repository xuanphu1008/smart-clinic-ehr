import { Canvas, Group, Path } from '@shopify/react-native-skia';

const PATHS = {
  user: 'M 12 4 a 4 4 0 1 1 -0.1 0 M 4 20 c 0 -4 3.6 -6 8 -6 s 8 2 8 6',
  mail: 'M 4 6 H 20 V 18 H 4 Z M 4 7 L 12 13 L 20 7',
  lock: 'M 6 11 H 18 V 20 H 6 Z M 8.5 11 V 8 a 3.5 3.5 0 0 1 7 0 V 11',
  phone: 'M 8 3 H 16 a 1.5 1.5 0 0 1 1.5 1.5 V 19.5 A 1.5 1.5 0 0 1 16 21 H 8 a 1.5 1.5 0 0 1 -1.5 -1.5 V 4.5 A 1.5 1.5 0 0 1 8 3 M 10.5 18 H 13.5',
  calendar: 'M 4 6 H 20 V 20 H 4 Z M 4 10 H 20 M 8 3 V 7 M 16 3 V 7',
  eye: 'M 2 12 C 5 7 8 5.5 12 5.5 S 19 7 22 12 C 19 17 16 18.5 12 18.5 S 5 17 2 12 M 12 9 a 3 3 0 1 1 -0.1 0',
  eyeOff: 'M 2 12 C 5 7 8 5.5 12 5.5 S 19 7 22 12 C 19 17 16 18.5 12 18.5 S 5 17 2 12 M 4 4 L 20 20',
  close: 'M 6 6 L 18 18 M 18 6 L 6 18',
  back: 'M 19 12 H 5 M 11 6 L 5 12 L 11 18',
  check: 'M 4 13 L 9.5 18 L 20 6',
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, color, size = 20 }: { name: IconName; color: string; size?: number }) {
  return (
    <Canvas androidWarmup style={{ width: size, height: size }}>
      <Group transform={[{ scale: size / 24 }]}>
        <Path path={PATHS[name]} style="stroke" strokeWidth={1.6} strokeCap="round" strokeJoin="round" color={color} />
      </Group>
    </Canvas>
  );
}
