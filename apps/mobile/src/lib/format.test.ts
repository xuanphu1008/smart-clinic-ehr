import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ageLabel, formatDate, formatMoney, givenName, initial, relativeDay, weekdayOf } from './format.ts';

test('names use the last word', () => {
  assert.equal(givenName('  Nguyễn Thị Ngọc Uyển '), 'Uyển');
  assert.equal(initial('trần ánh'), 'Á');
  assert.equal(initial(' '), '');
});

test('dates are read as calendar days whatever the device time zone', () => {
  assert.equal(formatDate('1990-01-05'), '05/01/1990');
  assert.equal(weekdayOf('2026-12-24'), 4);
  assert.equal(weekdayOf('2026-12-27'), 0);
});

test('only today and tomorrow get a relative name', () => {
  assert.equal(relativeDay('2026-12-31', '2026-12-31'), 'Hôm nay');
  assert.equal(relativeDay('2027-01-01', '2026-12-31'), 'Ngày mai');
  assert.equal(relativeDay('2027-01-02', '2026-12-31'), '');
  assert.equal(relativeDay('2026-12-30', '2026-12-31'), '');
});

test('age changes on the birthday', () => {
  assert.equal(ageLabel('2019-12-25', '2026-12-24'), '6 tuổi');
  assert.equal(ageLabel('2019-12-24', '2026-12-24'), '7 tuổi');
  assert.equal(ageLabel('2026-03-01', '2026-12-24'), 'Dưới 1 tuổi');
});

test('groups thousands with dots like the web', () => {
  assert.deepEqual([0, 150000, 1250000].map(formatMoney), ['0 đồng', '150.000 đồng', '1.250.000 đồng']);
});
