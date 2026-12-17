import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';

const APPLY = process.argv.includes('--apply');
const ROOT = 'client/src';

const MAP = {
  F8FAFC: 'canvas', '111827': 'ink', '475569': 'body', '64748B': 'muted',
  '94A3B8': 'faint', E5E7EB: 'line', '635BFF': 'brand', '5248E5': 'brand-hover',
  '14B8A6': 'accent',
};

function convert(text) {
  let out = text;
  // Overlay (parda): dark mein bhi kaala rahe
  out = out.replace(/bg-\[#111827\](\/(?:\d+|\[[\d.]+\]))/g, 'bg-black$1');
  // bg-[#hex], text-[#hex], border-[#hex] ... ko token mein
  out = out.replace(
    /\b(bg|text|border|ring|divide|outline|fill|stroke|from|to|via|decoration)-\[#([0-9A-Fa-f]{6})\]/g,
    (m, prefix, hex) => {
      const h = hex.toUpperCase();
      if (h === 'F1F5F9') return `${['bg', 'from', 'to', 'via'].includes(prefix) ? prefix + '-subtle' : prefix + '-line-soft'}`;
      if (h === 'CBD5E1' && ['border', 'divide', 'ring'].includes(prefix)) return `${prefix}-line`;
      return MAP[h] ? `${prefix}-${MAP[h]}` : m;
    },
  );
  out = out.replace(/\bbg-white\b/g, 'bg-surface');
  return out;
}

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, files);
    else if (['.ts', '.tsx'].includes(extname(p))) files.push(p);
  }
  return files;
}

let changedFiles = 0;
const leftovers = {};
for (const file of walk(ROOT)) {
  const before = readFileSync(file, 'utf8');
  const after = convert(before);
  if (after !== before) {
    changedFiles++;
    console.log(`${APPLY ? 'updated' : 'would update'}: ${file}`);
    if (APPLY) writeFileSync(file, after);
  }
  for (const m of after.matchAll(/\[#([0-9A-Fa-f]{6})\]/g)) {
    const k = '#' + m[1].toUpperCase();
    leftovers[k] = (leftovers[k] || 0) + 1;
  }
}
console.log(`\n${changedFiles} file(s) ${APPLY ? 'updated' : 'would change (dry run)'}.`);
console.log('Baaki bache hex colors (Step 2 mein dekhenge):');
console.log(Object.entries(leftovers).sort((a, b) => b[1] - a[1]).map(([k, v]) => `  ${k}  x${v}`).join('\n'));
