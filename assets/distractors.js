// Automatické chybné odpovědi (Q kódy, zkratky, prefixy…): vybírají se ze správných
// odpovědí jiných otázek téhož tématu, a to co nejpodobnější té správné, aby test
// nebyl snadný. Čistá funkce bez DOM – testovatelná i v Node.

// normalizace pro porovnání: velká písmena, jednotná pomlčka, bez mezer a koncového „?“
const norm = (s) => String(s).toUpperCase().replace(/[–—]/g, '-').replace(/\s+/g, '').replace(/[?:]+$/, '');
// jednotlivé položky výčtu („SA–SM, 7S, 8S“ → {SA-SM, 7S, 8S})
const tokens = (s) => new Set(norm(s).split(',').filter(Boolean));
const sameQuestion = (a, b) => norm(a).replace(/[?.:]/g, '') === norm(b).replace(/[?.:]/g, '');

// Damerau–Levenshtein (optimal string alignment)
function editDistance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

// množina písmen/číslic (pořadí nehraje roli: QRM ~ QMR, HRD ~ HR)
const chars = (s) => new Set(s.replace(/[^A-Z0-9]/g, ''));
const jaccard = (a, b) => {
  if (!a.size && !b.size) return 1;
  let n = 0;
  for (const x of a) if (b.has(x)) n++;
  return n / (a.size + b.size - n);
};

// vzdálenost 0 (téměř stejné) … ~1 (nic společného); menší = lepší distraktor
export function dissimilarity(q, c) {
  const a = norm(q.correct), b = norm(c.correct);
  let s = 0.55 * editDistance(a, b) / Math.max(a.length, b.length)
        + 0.35 * (1 - jaccard(chars(a), chars(b)));
  if (a[0] !== b[0]) s += 0.15;                                     // jiný začátek je hned vidět
  if (a.slice(0, 2) === b.slice(0, 2)) s -= 0.05;                   // QR…/QS…, EA…
  if (q.group && q.group === c.group) s -= 0.08;                    // stejná oblast / kategorie
  if (q.correct.trim().endsWith('?') !== c.correct.trim().endsWith('?')) s += 1; // otázka vs. odpověď
  return s;
}

// Může být kandidát také správně? (stejná odpověď, stejné znění otázky, podmnožina výčtu,
// významově blízké odpovědi ze skupiny `similarMeaning` v data/topics.json…)
function isAmbiguous(q, c, groups) {
  if (c.id === q.id || sameQuestion(q.question, c.question)) return true;
  const a = norm(q.correct), b = norm(c.correct);
  if (a === b) return true;
  if (groups.some((g) => g.has(a) && g.has(b))) return true;
  const ta = tokens(q.correct), tb = tokens(c.correct);
  const sub = (x, y) => [...x].every((t) => y.has(t));
  return sub(ta, tb) || sub(tb, ta);
}

// Vrátí 2 chybné odpovědi: první vždy z nejpodobnějších, druhou z o něco širšího okruhu.
// similarMeaning: [["R", "RCVD"], …] – odpovědi, které se nesmí nabízet navzájem.
export function autoDistractors(q, pool, { similarMeaning = [], rnd = Math.random } = {}) {
  const groups = similarMeaning.map((g) => new Set(g.map(norm)));
  const seen = new Set();
  const cands = [];
  for (const c of pool) {
    if (isAmbiguous(q, c, groups)) continue;
    const k = norm(c.correct) + (c.correct.trim().endsWith('?') ? '?' : '');
    if (seen.has(k)) continue;
    seen.add(k);
    cands.push({ text: c.correct, k, s: dissimilarity(q, c) + rnd() * 0.04 });
  }
  cands.sort((x, y) => x.s - y.s);
  const pick = (from, n) => from.slice(0, n)[Math.floor(rnd() * Math.min(n, from.length))];
  const first = pick(cands, 3);
  if (!first) return [];
  const rest = cands.filter((c) => c !== first && norm(c.text) !== norm(first.text));
  const second = pick(rest, 5);
  return second ? [first.text, second.text] : [first.text];
}
