import { type GestureResponderEvent } from 'react-native';
import { SensorType, useAnimatedReaction, useAnimatedSensor, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

const RANGE = 2.5;
const SMOOTHING = 0.15;
const DRIFT = 0.004;
const DRAG_RANGE = 120;
const STILL = 0.01;

const clamp = (value: number) => {
  'worklet';
  return Math.max(-1, Math.min(1, value));
};

export function useTilt() {
  const reduced = useReducedMotion();
  const sensor = useAnimatedSensor(SensorType.GRAVITY, { interval: 33 });
  const reading = sensor.sensor;
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const rest = useSharedValue<{ x: number; y: number } | null>(null);
  const start = useSharedValue({ x: 0, y: 0 });

  useAnimatedReaction(
    () => reading.value,
    (gravity) => {
      const value = gravity as { x: number; y: number; z: number };
      if (reduced || (value.x === 0 && value.y === 0 && value.z === 0)) return;
      const base = rest.value ?? { x: value.x, y: value.y };
      rest.value = { x: base.x + (value.x - base.x) * DRIFT, y: base.y + (value.y - base.y) * DRIFT };
      const dx = clamp((base.x - value.x) / RANGE) - x.value;
      const dy = clamp((value.y - base.y) / RANGE) - y.value;
      if (Math.abs(dx) > STILL) x.value += dx * SMOOTHING;
      if (Math.abs(dy) > STILL) y.value += dy * SMOOTHING;
    },
  );

  const draggable = () => !reduced && !sensor.isAvailable;

  const touch = {
    onTouchStart: (event: GestureResponderEvent) => {
      start.value = { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY };
    },
    onTouchMove: (event: GestureResponderEvent) => {
      if (!draggable()) return;
      x.value = clamp((event.nativeEvent.pageX - start.value.x) / DRAG_RANGE);
      y.value = clamp((event.nativeEvent.pageY - start.value.y) / DRAG_RANGE);
    },
    onTouchEnd: () => {
      if (!draggable()) return;
      x.value = withSpring(0);
      y.value = withSpring(0);
    },
  };

  return { x, y, touch };
}
