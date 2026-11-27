#!/usr/bin/env node
// Doplní pomůcky (hint) a skupinu (group) k otázkám „k naučení“ a vygeneruje přehledy:
//   zkratky  ← data/zkratky-puvod.json  → ZKRATKY.md
//   Q kódy   ← data/q-kody-puvod.json   → Q-KODY.md
//   node scripts/apply-hints.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const OVERVIEWS = [
  { topic: 'zkratky', src: 'data/zkratky-puvod.json', out: 'ZKRATKY.md', label: 'Zkratka', cols: ['Význam', 'Původ / pomůcka'] },
  { topic: 'q-kody', src: 'data/q-kody-puvod.json', out: 'Q-KODY.md', label: 'Q kód', cols: ['Význam (ČTÚ)', 'Pomůcka'], showForm: true },
  { topic: 'prefixy', src: 'data/prefixy-puvod.json', out: 'PREFIXY.md', label: 'Země', cols: ['Prefixy (ČTÚ)', 'Pomůcka'], byQuestion: true },
];
// Q kódy: klíč bez otazníku (QRO? i QRO mají stejnou pomůcku)
// Prefixy: klíč = země (znění otázky), přes aliasy (USA = Spojené státy americké)
export function keyOf(ov, q, aliases = {}) {
  if (ov.byQuestion) { const k = q.question.replace(/:\s*$/, '').trim(); return aliases[k] || k; }
  return ov.topic === 'q-kody' ? q.correct.replace(/\?$/, '') : q.correct;
}

const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n+/g, ' ');
let bad = 0;

for (const ov of OVERVIEWS) {
  const src = JSON.parse(readFileSync(join(ROOT, ov.src), 'utf8'));
  const path = join(ROOT, 'data/questions', `${ov.topic}.json`);
  const qs = JSON.parse(readFileSync(path, 'utf8'));
  const missing = new Set();
  for (const q of qs) {
    const it = src.items[keyOf(ov, q, src.aliases)];
    if (!it) { missing.add(keyOf(ov, q, src.aliases)); continue; }
    [q.group, q.hint] = it;
  }
  writeFileSync(path, JSON.stringify(qs, null, 2) + '\n');

  const rows = new Map();
  for (const q of qs) {
    const k = keyOf(ov, q, src.aliases);
    const r = rows.get(k) || { key: k, meanings: [], classes: new Set(), group: q.group, hint: q.hint };
    const m = ov.byQuestion ? q.correct : q.question.replace(/:\s*$/, '').trim();
    const label = ov.byQuestion && !q.classes.includes('A') ? `${m} (N)` : ov.showForm && q.correct.endsWith('?') ? `${m} (${q.correct})` : m;
    if (!r.meanings.includes(label)) r.meanings.push(label);
    q.classes.forEach((c) => r.classes.add(c));
    rows.set(k, r);
  }
  let md = `# ${src.title}\n\n${src.intro}\n\nSoubor je generován skriptem \`scripts/apply-hints.mjs\` z \`${ov.src}\` – opravy dělejte tam.\n`;
  for (const g of src.groups) {
    const list = [...rows.values()].filter((r) => r.group === g.id).sort((a, b) => a.key.localeCompare(b.key, 'cs'));
    if (!list.length) continue;
    md += `\n## ${g.name}\n\n| ${ov.label} | ${ov.cols[0]} | ${ov.cols[1]} | Třída |\n|---|---|---|---|\n`;
    for (const r of list) md += `| **${cell(r.key)}** | ${cell(r.meanings.join('; '))} | ${cell(r.hint)} | ${[...r.classes].sort().join(', ')} |\n`;
  }
  writeFileSync(join(ROOT, ov.out), md);
  console.log(`${ov.topic}: ${rows.size} položek → ${ov.out}`);
  if (missing.size) { console.log('  bez pomůcky:', [...missing].join(' | ')); bad++; }
}
process.exitCode = bad ? 1 : 0;
