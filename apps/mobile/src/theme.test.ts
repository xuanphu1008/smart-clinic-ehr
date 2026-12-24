import assert from 'node:assert/strict';
import { test } from 'node:test';

import { type Colors, palettes } from './theme.ts';

type Token = keyof Colors;

const TONES: [Token, Token][] = [
  ['rose', 'onRose'],
  ['blue', 'onBlue'],
  ['violet', 'onViolet'],
  ['olive', 'onOlive'],
  ['sand', 'onSand'],
  ['sky', 'onSky'],
];

const TEXT: [Token, Token[]][] = [
  ['ink', ['page', 'card', 'raised', 'line', 'warnSoft']],
  ['muted', ['page', 'card', 'raised']],
  ['onPrimary', ['primary']],
  ['onSoft', ['soft', 'page', 'card']],
  ['onMint', ['mint']],
  ['onDeep', ['deep']],
  ['onDeepMuted', ['deep']],
  ['mint', ['deep']],
  ['danger', ['dangerSoft', 'card', 'page']],
  ['onDanger', ['danger']],
  ['warn', ['warnSoft']],
  ...TONES.map(([tone, onTone]): [Token, Token[]] => [onTone, [tone, 'card']]),
];

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

for (const [name, colors] of Object.entries(palettes)) {
  test(`chữ trên nền ${name} đạt 4,5:1`, () => {
    for (const [text, backgrounds] of TEXT) {
      for (const background of backgrounds) {
        const ratio = contrast(colors[text], colors[background]);
        assert.ok(ratio >= 4.5, `${text} trên ${background}: ${ratio.toFixed(2)}`);
      }
    }
  });

  test(`nút chính tách khỏi nền ${name}, 3:1`, () => {
    assert.ok(contrast(colors.primary, colors.card) >= 3);
    assert.ok(contrast(colors.primary, colors.page) >= 3);
  });
}
