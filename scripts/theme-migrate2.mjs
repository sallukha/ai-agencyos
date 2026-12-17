import fs from 'node:fs';
import path from 'node:path';

const ROOT = 'client/src';
const apply = process.argv.includes('--apply');

// hex -> utility -> [light class, dark class (optional)]
const MAP = {
  '334155': { text: ['text-body'], border: ['border-line'], bg: ['bg-subtle'] },
  '1F2937': { text: ['text-ink'] },
  '15803D': { text: ['text-emerald-700', 'text-emerald-300'], bg: ['bg-emerald-700'], border: ['border-emerald-600', 'border-emerald-400'] },
  '166534': { text: ['text-emerald-800', 'text-emerald-300'] },
  'DC2626': { text: ['text-red-600', 'text-red-400'], bg: ['bg-red-600'], border: ['border-red-600', 'border-red-400'] },
  'B91C1C': { text: ['text-red-700', 'text-red-300'], bg: ['bg-red-700'], border: ['border-red-700', 'border-red-400'] },
  'B45309': { text: ['text-amber-700', 'text-amber-300'], bg: ['bg-amber-700'], border: ['border-amber-600', 'border-amber-400'] },
  '92400E': { text: ['text-amber-800', 'text-amber-300'] },
  '0F766E': { text: ['text-teal-700', 'text-teal-300'] },
  'FEF2F2': { bg: ['bg-red-500/10'] },
  'FFFBEB': { bg: ['bg-amber-500/10'] },
  'FEF3C7': { bg: ['bg-amber-500/15'] },
  'F0FDF4': { bg: ['bg-emerald-500/10'] },
  'F0FDFA': { bg: ['bg-teal-500/10'] },
  'EEF2FF': { bg: ['bg-brand/10'] },
  'FECACA': { border: ['border-red-500/30'] },
  'FDE68A': { border: ['border-amber-500/35'] },
  'BBF7D0': { border: ['border-emerald-500/30'] },
  'C7D2FE': { border: ['border-brand/30'] },
  'CBD5E1': { border: ['border-line'] },
};

const RE = /((?:[a-z0-9-]+:)*)(bg|text|border)-\[#([0-9A-Fa-f]{6})\](\/\d+)?/g;

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return walk(p);
    return /\.(tsx|ts)$/.test(e.name) ? [p] : [];
  });
}

let changedFiles = 0, changedCount = 0;
const left = {};

for (const file of walk(ROOT)) {
  const src = fs.readFileSync(file, 'utf8');
  let n = 0;
  const out = src.replace(RE, (m, prefix, util, hex, opacity) => {
    const entry = MAP[hex.toUpperCase()]?.[util];
    if (!entry || opacity || prefix.includes('dark:')) return m;
    n++;
    const [light, dark] = entry;
    return prefix + light + (dark ? ` dark:${prefix}${dark}` : '');
  });
  for (const h of out.match(/#[0-9A-Fa-f]{6}\b/g) ?? []) left[h.toUpperCase()] = (left[h.toUpperCase()] ?? 0) + 1;
  if (n > 0) {
    changedFiles++; changedCount += n;
    console.log(`${apply ? 'updated' : 'would change'}: ${file} (${n})`);
    if (apply) fs.writeFileSync(file, out);
  }
}

console.log(`\n${changedCount} class(es) in ${changedFiles} file(s) ${apply ? 'updated' : 'would change'}.`);
console.log('Bache hue hex (manual dekhne honge):', left);
