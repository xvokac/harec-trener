#!/usr/bin/env node
// Udržuje výklad třídy N ve shodě s třídou A.
//
// Otázka N, která převzala obsah z A, má pole "sameAs" (id otázky A) a "syncHash"
// (otisk obsahu v okamžiku převzetí). Při každém spuštění:
//   - změnil se výklad u A a u N nikdo nic neupravoval → N převezme novou verzi,
//   - u N někdo obsah ručně upravil → nechá se být a vypíše se upozornění
//     (chcete-li N znovu napojit na A, smažte u ní pole "syncHash" a obsah),
//   - nová otázka N bez obsahu → najde se shodná otázka A (stejná odpověď, ≥ 80 % shodných slov).
//
// Přenáší se: distractors, explanation, hint, status.
//   node scripts/sync-classes.mjs

import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'questions');
const norm = (s) => String(s).toLowerCase().replace(/[^0-9a-zá-žµΩλπ⁰-⁹₀-₉]/g, '');
const words = (s) => new Set(String(s).toLowerCase().split(/[^0-9a-zá-žµΩλπ]+/).filter((w) => w.length > 1));
function similar(a, b) {
  const A = words(a), B = words(b);
  return [...A].filter((w) => B.has(w)).length / Math.max(A.size, B.size, 1);
}
const content = (q) => ({ distractors: q.distractors || [], explanation: q.explanation || null, hint: q.hint || null });
const hash = (q) => createHash('sha1').update(JSON.stringify(content(q))).digest('hex').slice(0, 12);
const hasContent = (q) => !!(q.explanation || q.distractors?.length >= 2);

const files = readdirSync(DIR).filter((f) => f.endsWith('.json'));
const data = Object.fromEntries(files.map((f) => [f, JSON.parse(readFileSync(join(DIR, f), 'utf8'))]));
const all = Object.values(data).flat();
const byId = new Map(all.map((q) => [q.id, q]));
const poolA = all.filter((q) => q.classes.includes('A') && hasContent(q));

function findA(n) {
  const same = poolA.filter((a) => norm(a.correct) === norm(n.correct));
  return same.find((a) => norm(a.question) === norm(n.question))
    || same.map((a) => [a, similar(a.question, n.question)]).filter(([, s]) => s >= 0.8).sort((x, y) => y[1] - x[1])[0]?.[0];
}
function copy(n, a) {
  Object.assign(n, { distractors: [...(a.distractors || [])], explanation: a.explanation ?? null, status: a.status });
  if (a.hint) n.hint = a.hint; else delete n.hint;
  n.sameAs = a.id;
  n.syncHash = hash(n);
}

const stats = { updated: 0, linked: 0, manual: [] };
const dirty = new Set();
for (const file of files) {
  for (const n of data[file].filter((q) => q.classes.includes('N') && !q.classes.includes('A'))) {
    if (n.sameAs) {
      const a = byId.get(n.sameAs);
      if (!a) { stats.manual.push(`${n.id}: otázka ${n.sameAs} neexistuje`); continue; }
      if (!n.syncHash) {
        // starší data: shoda obsahu = napojit; jinak jde o záměrně upravenou kopii
        if (hash(n) === hash(a)) { n.syncHash = hash(n); dirty.add(file); }
        else stats.manual.push(`${n.id}: vlastní upravená kopie ${a.id}, nepřebírá se`);
        continue;
      }
      if (hash(n) !== n.syncHash) { stats.manual.push(`${n.id}: upraveno ručně, z ${a.id} se nepřebírá`); continue; }
      if (hash(a) !== n.syncHash || n.status !== a.status) { copy(n, a); stats.updated++; dirty.add(file); }
    } else if (!hasContent(n)) {
      const a = findA(n);
      if (a) { copy(n, a); stats.linked++; dirty.add(file); }
    }
  }
}
for (const f of dirty) writeFileSync(join(DIR, f), JSON.stringify(data[f], null, 2) + '\n');

console.log(`Synchronizace A → N: aktualizováno ${stats.updated}, nově napojeno ${stats.linked}.`);
if (process.argv.includes('--verbose')) stats.manual.forEach((m) => console.log('  ' + m));
else if (stats.manual.length) console.log(`  ${stats.manual.length} otázek N má vlastní (ručně upravený) obsah – výpis: --verbose`);
