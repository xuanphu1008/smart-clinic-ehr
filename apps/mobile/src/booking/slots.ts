import type { DaySlots } from '@smart-clinic/shared';

const PARTS = [
  { title: 'Buổi sáng', from: '00:00', to: '12:00' },
  { title: 'Buổi chiều', from: '12:00', to: '18:00' },
  { title: 'Buổi tối', from: '18:00', to: '24:00' },
];

export const groupSlots = (slots: DaySlots['slots']) =>
  PARTS.map(({ title, from, to }) => ({ title, slots: slots.filter(({ start }) => start >= from && start < to) })).filter((part) => part.slots.length);
