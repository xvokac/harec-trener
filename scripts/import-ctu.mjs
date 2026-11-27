#!/usr/bin/env node
// Import oficiální sady otázek ČTÚ z textu PDF.
//
// Použití:
//   pdftotext -layout amaterske_zkousky_faq_05-2026.pdf ctu.txt
//   node scripts/import-ctu.mjs ctu.txt --doc ctu-2026-05            # jen výpis statistiky (dry run)
//   node scripts/import-ctu.mjs ctu.txt --doc ctu-2026-05 --write    # sloučí do data/questions/*.json
//
// Sloučení je nedestruktivní: u existujících otázek (klíč = třída + téma + číslo) se zachovají
// distraktory, výklad i hint. Pokud se změnilo znění otázky nebo správné odpovědi, otázka
// dostane status "changed" a starou verzi uloží do pole "previous" ke kontrole.

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// Nadpisy podsekcí v PDF → id tématu. Pořadí je důležité (první shoda vyhrává).
export const TOPIC_PATTERNS = [
  [/telekomunika\S* unie|\(ITU\)/i, 'predpisy-itu'],
  [/\(CEPT\)|Evropsk\S* konference/i, 'predpisy-cept'],
  [/legislativ|předpis\S* .*Česk|České republiky/i, 'predpisy-cr'],
  [/rozvrh kmito/i, 'rozvrh-kmitoctu'],
  [/hláskovac/i, 'hlaskovaci-abeceda'],
  [/provozní dovednost/i, 'provozni-dovednosti'],
  [/Q[\s-]*kód/i, 'q-kody'],
  [/zkratk/i, 'zkratky'],
  [/prefix/i, 'prefixy'],
  [/elektrická, elektromagnetická|rádiová teorie|elektrická teorie/i, 'teorie'],
  [/součástk/i, 'soucastky'],
  [/elektrické obvody|obvody, přijímače/i, 'obvody'],
  [/přijímač/i, 'prijimace'],
  [/vysílač/i, 'vysilace'],
  [/antén/i, 'anteny'],
  [/šíření/i, 'sireni'],
  [/měření/i, 'mereni'],
  [/rušení/i, 'ruseni'],
  [/bezpečnost/i, 'bezpecnost'],
];

const RE_CLASS = /Průkaz\s+(HAREC|NOVICE)?\s*operátora\s+třídy\s+([AN])/i;
const RE_SUBSECTION = /^\s*[a-z]\)\s+(.+?):?\s*$/;          // "a) Předpisy ... (ITU):"
const RE_QUESTION = /^\s*(\d{1,3})\.\s+(.+)$/;               // "12. Text otázky"
const RE_QUESTION_NODOT = /^\s*(\d{1,3})\s+(\S.+)$/;         // "12 Text" (chyba v PDF) – jen pokud sedí pořadí
const RE_ANSWER = /^\s*[-–•]\s*(.+)$/;                       // "- správná odpověď" (i "-W")
// konec oddílu – tabulka se strukturou testu, nadpis dalšího předmětu, patička dokumentu
const RE_SECTION_END = /^(Zkušební otázky (jsou členěny|a správné odpovědi)|Oddíl Počet otázek|Test obsahuje|Celkem \d+|ČTÚ čj\.|odbor správy|Upraveno \d)/;
const RE_NOISE = /^\s*(\d+\s*\/\s*\d+|Vložka.*|-\s*\d+\s*-)\s*$/; // čísla stránek apod.

// Ruční opravy míst, kde se z PDF nedá text spolehlivě vytáhnout (zlomky ve vzorcích apod.).
// Klíč = začátek znění otázky.
export const FIXES = [
  { startsWith: 'Výsledný odpor R dvou paralelně zapojených odporů',
    question: 'Výsledný odpor R dvou paralelně zapojených odporů R₁ a R₂ je roven:',
    correct: 'R = R₁·R₂ / (R₁ + R₂)' },
  // v PDF je „10 W“, z výpočtu (5 W) je zřejmé, že jde o 10 Ω (Ω je ve fontu Symbol písmeno W)
  { startsWith: 'Na generátor signálu sinusového průběhu o amplitudě',
    question: 'Na generátor signálu sinusového průběhu o amplitudě Umax = 10 V je připojen zatěžovací rezistor o velikosti 10 Ω. Výkon, absorbovaný rezistorem je:' },
];

function tidy(s) {
  return s.replace(/\s+([₀-₉⁰-⁹])/g, '$1').replace(/\s+([,.;:?])/g, '$1').replace(/\s{2,}/g, ' ').trim();
}

export function parse(text) {
  const out = [];
  let cls = null, topic = null, cur = null, mode = null, seq = 0;

  const flush = () => {
    if (cur && cls && topic && cur.correct) {
      cur.question = tidy(cur.question);
      cur.correct = tidy(cur.correct).replace(/:$/, '');
      // prefixy: více odrážek = více bloků značek → spojit
      if (cur.alt && cur.topic === 'prefixy') { cur.correct = [cur.correct, ...cur.alt].join(', '); delete cur.alt; }
      const fix = FIXES.find((f) => cur.question.startsWith(f.startsWith));
      if (fix) { cur.question = fix.question ?? cur.question; cur.correct = fix.correct ?? cur.correct; delete cur.alt; }
      out.push(cur);
    }
    cur = null; mode = null;
  };

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\s+/g, ' ').trim();
    if (!line || RE_NOISE.test(line)) continue;

    if (RE_SECTION_END.test(line)) { flush(); topic = null; continue; }

    const c = line.match(RE_CLASS);
    if (c) { flush(); cls = c[2].toUpperCase(); topic = null; seq = 0; continue; }

    const s = line.match(RE_SUBSECTION);
    if (s) {
      const hit = TOPIC_PATTERNS.find(([re]) => re.test(s[1]));
      if (hit) { flush(); topic = hit[1]; seq = 0; continue; }
    }

    // hláskovací abeceda je tabulka „A Adam / Alpha   N Norbert / November“
    if (topic === 'hlaskovaci-abeceda') {
      const m = line.match(/^([A-Z]) (.+?) ?\/ ?(\S+)(?: ([A-Z]) (.+?) ?\/ ?(\S+))?$/);
      if (m) {
        for (const [L, cz, intl] of [[m[1], m[2], m[3]], [m[4], m[5], m[6]]]) {
          if (!L) continue;
          out.push({ cls, topic, seq: L.charCodeAt(0) - 64, number: L.charCodeAt(0) - 64,
            question: `Písmeno ${L} se hláskuje (česky / mezinárodně):`, correct: `${cz.trim()} / ${intl}` });
        }
        continue;
      }
    }

    let q = line.match(RE_QUESTION);
    if (!q && topic && mode !== 'q') {
      const nd = line.match(RE_QUESTION_NODOT);
      if (nd && +nd[1] === seq + 1) q = nd;
    }
    if (q && topic) {
      flush();
      // seq = pořadí v oddílu (stabilní id i při chybném číslování v PDF), number = číslo v tisku
      seq++;
      cur = { cls, topic, seq, number: +q[1], question: q[2], correct: '' };
      mode = 'q';
      // prefixy: „Maďarsko: HA,“ – odpověď na stejném řádku
      const inl = topic === 'prefixy' && cur.question.match(/^(.+?:)\s+(.+)$/);
      if (inl) { cur.question = inl[1]; cur.correct = inl[2]; mode = 'a'; }
      continue;
    }

    const a = line.match(RE_ANSWER);
    if (a && cur) {
      // Více odrážek = víc správných variant; bereme první, ostatní dáme do poznámky.
      if (!cur.correct) cur.correct = a[1];
      else (cur.alt ||= []).push(a[1]);
      mode = 'a';
      continue;
    }

    // odpověď bez odrážky (např. „P = I²·R“) hned po otázce zakončené : nebo ?
    if (cur && mode === 'q' && (/[:?]$/.test(cur.question) || topic === 'prefixy')) { cur.correct = line; mode = 'a'; continue; }

    // pokračování víceřádkového textu
    if (cur && mode === 'q') cur.question += ' ' + line;
    else if (cur && mode === 'a') cur.correct += ' ' + line;
  }
  flush();
  return out;
}

function main() {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith('--'));
  const doc = args[args.indexOf('--doc') + 1] || 'ctu';
  const write = args.includes('--write');
  if (!file) { console.error('Použití: node scripts/import-ctu.mjs <ctu.txt> --doc ctu-2026-05 [--write]'); process.exit(1); }

  const items = parse(readFileSync(file, 'utf8'));
  const byTopic = {};
  for (const it of items) (byTopic[it.topic] ||= []).push(it);

  console.log(`Nalezeno ${items.length} otázek:`);
  for (const [t, list] of Object.entries(byTopic)) {
    const per = {};
    list.forEach((x) => (per[x.cls] = (per[x.cls] || 0) + 1));
    console.log(`  ${t.padEnd(22)} ${Object.entries(per).map(([k, v]) => `${k}:${v}`).join('  ')}`);
  }
  if (!write) { console.log('\n(dry run – pro zápis přidejte --write)'); return; }

  let added = 0, changed = 0;
  for (const [topic, list] of Object.entries(byTopic)) {
    const path = join(ROOT, 'data', 'questions', `${topic}.json`);
    const existing = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : [];
    const key = (cls, n) => `${cls}/${n}`;
    const index = new Map(existing.filter((q) => q.source?.number != null && q.source.doc !== 'ukazka')
      .map((q) => [key(q.classes[0], q.source.number), q]));

    for (const it of list) {
      const k = key(it.cls, it.seq);
      const old = index.get(k);
      const source = { doc, section: `${it.cls}/${topic}`, number: it.seq, ...(it.number !== it.seq ? { printed: it.number } : {}) };
      if (!old) {
        existing.push({
          id: `${it.cls}-${topic}-${String(it.seq).padStart(3, '0')}`,
          classes: [it.cls], question: it.question, correct: it.correct,
          distractors: [], explanation: null, hint: null, source, status: 'imported',
          ...(it.alt ? { note: `Další uvedené odpovědi: ${it.alt.join(' | ')}` } : {}),
        });
        added++;
      } else if (old.question !== it.question || old.correct !== it.correct) {
        old.previous = { question: old.question, correct: old.correct, source: old.source };
        Object.assign(old, { question: it.question, correct: it.correct, source, status: 'changed' });
        changed++;
      } else {
        old.source = source;
      }
    }
    existing.sort((a, b) => a.classes[0].localeCompare(b.classes[0]) || (a.source?.number ?? 1e9) - (b.source?.number ?? 1e9));
    writeFileSync(path, JSON.stringify(existing, null, 2) + '\n');
  }
  console.log(`\nPřidáno ${added}, změněno ${changed} (status "changed" – zkontrolovat).`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
