#!/usr/bin/env node
// Jeden příkaz po jakékoli úpravě dat:
//   1. pomůcky (zkratky, Q kódy, prefixy) → otázky + přehledy *.md
//   2. synchronizace výkladu z třídy A na shodné otázky třídy N
//   3. kontrola formátu a obsahu
//
//   node scripts/build.mjs          (na Windows také dvojklik na build.cmd)

import { spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = dirname(fileURLToPath(import.meta.url));
const steps = [
  ['Pomůcky a přehledy', 'apply-hints.mjs'],
  ['Synchronizace A → N', 'sync-classes.mjs'],
  ['Kontrola dat', 'validate.mjs'],
];

let failed = false;
for (const [name, file] of steps) {
  console.log(`\n=== ${name} ===`);
  const r = spawnSync(process.execPath, [join(DIR, file)], { stdio: 'inherit' });
  if (r.status !== 0) { failed = true; console.log(`!!! Krok „${name}“ skončil chybou.`); break; }
}
console.log(failed ? '\nHOTOVO S CHYBOU – opravte hlášené problémy a spusťte znovu.' : '\nHOTOVO – vše v pořádku.');
process.exit(failed ? 1 : 0);
