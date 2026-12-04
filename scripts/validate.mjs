#!/usr/bin/env node
// Kontrola datových souborů. Spouští se lokálně i v GitHub Actions.
//   node scripts/validate.mjs            – chyby ukončí s kódem 1
//   node scripts/validate.mjs --report   – navíc přehled pokrytí výkladem po tématech

import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const STATUSES = ['imported', 'draft', 'reviewed', 'changed'];
const errors = [], warnings = [];

const meta = JSON.parse(readFileSync(join(ROOT, 'data/topics.json'), 'utf8'));
const topicIds = new Set(meta.topics.map((t) => t.id));
const ids = new Set();
const report = [];

for (const file of readdirSync(join(ROOT, 'data/questions')).filter((f) => f.endsWith('.json'))) {
  const topic = file.replace(/\.json$/, '');
  const where = `data/questions/${file}`;
  if (!topicIds.has(topic)) errors.push(`${where}: neznámé téma (není v topics.json)`);
  const t = meta.topics.find((x) => x.id === topic);

  let list;
  try { list = JSON.parse(readFileSync(join(ROOT, where), 'utf8')); }
  catch (e) { errors.push(`${where}: neplatný JSON – ${e.message}`); continue; }
  if (!Array.isArray(list)) { errors.push(`${where}: kořen musí být pole`); continue; }

  let withOpts = 0, withExpl = 0;
  list.forEach((q, i) => {
    const at = `${where} [${i}] ${q.id ?? ''}`;
    for (const f of ['id', 'question', 'correct']) {
      if (typeof q[f] !== 'string' || !q[f].trim()) errors.push(`${at}: chybí "${f}"`);
    }
    if (ids.has(q.id)) errors.push(`${at}: duplicitní id`);
    ids.add(q.id);
    if (!Array.isArray(q.classes) || !q.classes.every((c) => ['A', 'N'].includes(c))) errors.push(`${at}: "classes" musí být pole z ["A","N"]`);
    if (!STATUSES.includes(q.status)) errors.push(`${at}: status musí být jeden z ${STATUSES.join(', ')}`);
    if (!Array.isArray(q.distractors)) errors.push(`${at}: "distractors" musí být pole`);
    else {
      const all = [q.correct, ...q.distractors].map((s) => String(s).trim().toLowerCase());
      if (new Set(all).size !== all.length) errors.push(`${at}: distraktor je shodný se správnou odpovědí nebo se opakuje`);
      if (q.distractors.length >= 2) withOpts++;
      else if (q.status !== 'imported') warnings.push(`${at}: méně než 2 chybné odpovědi`);
    }
    if (q.explanation) withExpl++;
    if (t?.explain === 'full' && q.status === 'reviewed' && !q.explanation) {
      errors.push(`${at}: téma vyžaduje výklad, ale otázka "reviewed" ho nemá`);
    }
    if (q.status === 'changed') warnings.push(`${at}: změna v oficiálním znění – zkontrolovat`);
  });
  report.push({ topic, total: list.length, withOpts, withExpl, explain: t?.explain });
}

// přehledové tabulky (data/tabulky.json): odkazované otázky musí existovat
try {
  const tb = JSON.parse(readFileSync(join(ROOT, 'data/tabulky.json'), 'utf8'));
  const walk = (x, where) => {
    if (Array.isArray(x)) x.forEach((v) => walk(v, where));
    else if (x && typeof x === 'object') {
      (x.q || []).forEach((i) => { if (!ids.has(i)) errors.push(`data/tabulky.json (${where}): neznámá otázka ${i}`); });
      Object.values(x).forEach((v) => walk(v, where));
    }
  };
  tb.tables.forEach((t) => walk(t, t.id));
} catch (e) { errors.push(`data/tabulky.json: ${e.message}`); }

if (process.argv.includes('--report')) {
  console.log('téma                   otázek  3 možnosti  výklad');
  for (const r of report) {
    console.log(`${r.topic.padEnd(22)} ${String(r.total).padStart(6)}  ${r.explain === 'none' ? '      auto' : String(r.withOpts).padStart(10)}  ${r.explain === 'none' ? '     –' : String(r.withExpl).padStart(6)}`);
  }
}
warnings.forEach((w) => console.warn('VAROVÁNÍ', w));
errors.forEach((e) => console.error('CHYBA', e));
console.log(`\n${ids.size} otázek, ${errors.length} chyb, ${warnings.length} varování`);
process.exit(errors.length ? 1 : 0);
