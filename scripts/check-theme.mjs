import { readFileSync } from 'node:fs';
import { palettes } from '../apps/mobile/src/theme.ts';

const TOKENS = {
  background: 'page',
  foreground: 'ink',
  card: 'card',
  'card-foreground': 'ink',
  popover: 'card',
  'popover-foreground': 'ink',
  primary: 'primary',
  'primary-foreground': 'onPrimary',
  secondary: 'soft',
  'secondary-foreground': 'onSoft',
  accent: 'soft',
  'accent-foreground': 'onSoft',
  muted: 'line',
  'muted-foreground': 'muted',
  border: 'line',
  input: 'muted',
  ring: 'primary',
  destructive: 'danger',
  'destructive-soft': 'dangerSoft',
  warning: 'warn',
  'warning-soft': 'warnSoft',
  deep: 'deep',
  'deep-foreground': 'onDeep',
  'deep-muted': 'onDeepMuted',
  mint: 'mint',
  'mint-foreground': 'onMint',
  rose: 'rose',
  'rose-foreground': 'onRose',
  blue: 'blue',
  'blue-foreground': 'onBlue',
  violet: 'violet',
  'violet-foreground': 'onViolet',
  olive: 'olive',
  'olive-foreground': 'onOlive',
  sand: 'sand',
  'sand-foreground': 'onSand',
  sky: 'sky',
  'sky-foreground': 'onSky',
};
const UNUSED = ['raised', 'frost', 'teal', 'onDanger', 'veil'];

const css = readFileSync(new URL('../apps/web/src/app/globals.css', import.meta.url), 'utf8');
const dark = /@media \(prefers-color-scheme: dark\)\s*\{\s*:root\s*\{([^}]*)\}/.exec(css);
const light = /^:root\s*\{([^}]*)\}/m.exec(css);
const blocks = { light: light?.[1] ?? '', dark: dark?.[1] ?? '' };

const problems = [];
for (const [mode, block] of Object.entries(blocks)) {
  const declared = Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()]),
  );
  for (const [name, token] of Object.entries(TOKENS)) {
    const web = declared[name];
    const app = palettes[mode][token];
    if (!app || web?.toLowerCase() !== app.toLowerCase()) {
      problems.push(`[${mode}] --${name} = ${web ?? 'thiếu'}, app ${token} = ${app ?? 'thiếu'}`);
    }
  }
}
for (const token of Object.keys(palettes.light)) {
  if (!UNUSED.includes(token) && !Object.values(TOKENS).includes(token)) {
    problems.push(`token app ${token} chưa ánh xạ sang biến web`);
  }
}

if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`check:theme: ${Object.keys(TOKENS).length} biến màu khớp với app ở cả hai nền.`);
