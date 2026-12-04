import { md, esc } from './md.js';

const REPO = 'https://github.com/xvokac/harec-trener';

// ---------- data ----------
const cache = new Map();
let meta, examCfg;

async function getJSON(url) {
  const r = await fetch(url, { cache: 'no-cache' });
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.json();
}

// všechny otázky tématu (obě třídy); topic se doplní pro snazší práci
async function loadTopicAll(id) {
  if (!cache.has(id)) {
    cache.set(id, getJSON(`data/questions/${id}.json`)
      .then((qs) => qs.map((q) => ({ ...q, topic: id })))
      .catch(() => []));
  }
  return cache.get(id);
}
// jen otázky aktuálně zvolené třídy
const loadTopic = async (id) => (await loadTopicAll(id)).filter((q) => q.classes.includes(state.cls));
const loadAll = async () => (await Promise.all(meta.topics.map((t) => loadTopic(t.id)))).flat();
const topicById = (id) => meta.topics.find((t) => t.id === id);

// ---------- progress (localStorage) ----------
const STORE = 'harec-trener-v1';
const state = (() => {
  let s;
  try { s = JSON.parse(localStorage.getItem(STORE)); } catch { /* ignore */ }
  return { stats: {}, mistakes: [], cls: 'A', ...(s || {}) };
})();
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch { /* private mode */ } };

function record(q, ok) {
  const s = (state.stats[q.id] ||= { ok: 0, bad: 0 });
  ok ? s.ok++ : s.bad++;
  s.last = Date.now();
  const m = new Set(state.mistakes);
  ok ? m.delete(q.id) : m.add(q.id);
  state.mistakes = [...m];
  save();
}

// ---------- možnosti odpovědí ----------
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const hasOptions = (q) => Array.isArray(q.distractors) && q.distractors.length >= 2;

// Chybné odpovědi vybrané ze správných odpovědí jiných otázek téhož tématu.
// Pro Q kódy, zkratky, prefixy a abecedu je to plnohodnotné; jinde jen nouzové řešení.
function autoDistractors(q, pool) {
  const same = (s) => s.trim().toLowerCase();
  const isQ = q.correct.trim().endsWith('?');
  const cands = [...new Set(pool.filter((o) => o.id !== q.id).map((o) => o.correct))]
    .filter((c) => same(c) !== same(q.correct));
  const len = q.correct.length;
  const score = (c) => (c.trim().endsWith('?') === isQ ? 0 : 10) + Math.abs(c.length - len) / Math.max(len, 1) + Math.random() * 1.5;
  return cands.sort((a, b) => score(a) - score(b)).slice(0, 2);
}

// vrací { options, auto } nebo null (= kartičkový režim)
async function optionsFor(q, { allowAuto = false } = {}) {
  // víc než 2 chybné odpovědi = při každém zobrazení se náhodně vyberou dvě
  let ds = hasOptions(q) ? shuffle(q.distractors).slice(0, 2) : null;
  let auto = false;
  if (!ds && (allowAuto || topicById(q.topic)?.explain === 'none')) {
    ds = autoDistractors(q, await loadTopic(q.topic));
    auto = topicById(q.topic)?.explain !== 'none';
    if (ds.length < 2) ds = null;
  }
  return ds ? { options: shuffle([q.correct, ...ds]), auto } : null;
}

// ---------- UI pomocníci ----------
const app = document.getElementById('app');
const EXPLAIN_LABEL = { full: 's výkladem', context: 's kontextem', none: 'naučit se' };

function explanationHTML(q) {
  const parts = [];
  if (q.explanation) parts.push(`<div class="expl">${md(q.explanation)}</div>`);
  if (q.hint) parts.push(`<div class="hint">💡 ${md(q.hint).replace(/^<p>|<\/p>$/g, "")}</div>`);
  if (!parts.length && topicById(q.topic)?.explain !== 'none') {
    parts.push(`<div class="expl missing">Výklad zatím chybí – <a href="${REPO}/blob/main/CONTRIBUTING.md" target="_blank" rel="noopener">pomozte ho doplnit</a>.</div>`);
  }
  const issue = `${REPO}/issues/new?title=${encodeURIComponent(`Otázka ${q.id}: `)}&body=${encodeURIComponent(`Otázka: ${q.question}\nSprávná odpověď: ${q.correct}\n\nCo je špatně:\n`)}`;
  const st = q.status !== 'reviewed' && topicById(q.topic)?.explain !== 'none' ? `stav: ${esc(q.status)} · ` : '';
  parts.push(`<div class="status">${st}<a href="${issue}" target="_blank" rel="noopener">nahlásit chybu v otázce</a></div>`);
  return parts.join('');
}

function renderClassSwitch() {
  const el = document.getElementById('cls');
  el.innerHTML = ['A', 'N'].map((c) => `<button class="${state.cls === c ? 'on' : ''}" data-c="${c}" title="${c === 'A' ? 'HAREC' : 'NOVICE'}">${c === 'A' ? 'HAREC (A)' : 'NOVICE (N)'}</button>`).join('');
  el.querySelectorAll('button').forEach((b) => b.onclick = () => { state.cls = b.dataset.c; save(); renderClassSwitch(); route(); });
}

// ---------- views ----------
async function viewHome() {
  const lists = await Promise.all(meta.topics.map((t) => loadTopic(t.id)));
  const byTopic = Object.fromEntries(meta.topics.map((t, i) => [t.id, lists[i]]));
  const all = lists.flat();
  const done = all.filter((q) => state.stats[q.id]?.ok).length;
  app.innerHTML = `
    <p class="muted">Třída <strong>${state.cls === 'A' ? 'HAREC (A)' : 'NOVICE (N)'}</strong> · ${all.length} otázek ·
      zvládnuto ${done} (${all.length ? Math.round((done / all.length) * 100) : 0} %)</p>` +
    meta.groups.map((g) => `
    <section>
      <h2>${esc(g.name)}</h2>
      <div class="grid">
        ${meta.topics.filter((t) => t.group === g.id).map((t) => {
          const qs = byTopic[t.id];
          const ok = qs.filter((q) => state.stats[q.id]?.ok).length;
          const expl = qs.filter((q) => q.explanation).length;
          const pct = qs.length ? Math.round((ok / qs.length) * 100) : 0;
          return `
          <article class="card ${qs.length ? '' : 'empty'}">
            <h3>${esc(t.name)}</h3>
            <p class="muted">${qs.length} otázek · <span class="badge ${t.explain}">${EXPLAIN_LABEL[t.explain]}</span>
              ${t.explain !== 'none' && qs.length ? ` · výklad ${expl}/${qs.length}` : ''}</p>
            <div class="bar" title="zvládnuto ${ok} z ${qs.length}"><span style="width:${pct}%"></span></div>
            ${qs.length ? `<div class="actions">
              <a class="btn ghost" href="#/tema/${t.id}/vyuka">${OVERVIEWS[t.id] ? 'Přehled' : 'Výuka'}</a>
              <a class="btn" href="#/tema/${t.id}/procvic">Procvičovat</a>
            </div>` : '<p class="muted small">pro tuto třídu bez otázek</p>'}
          </article>`;
        }).join('')}
      </div>
    </section>`).join('') + await tablesHomeHTML();
}

async function tablesHomeHTML() {
  const tables = await loadTables();
  return tables.length ? `
    <section>
      <h2>Přehledové tabulky</h2>
      <div class="grid">
        ${tables.map((x) => `
        <article class="card">
          <h3>${esc(x.title)}</h3>
          <p class="muted">zvýrazněno, co je v testu ČTÚ</p>
          <div class="actions"><a class="btn" href="#/tabulka/${x.id}">Otevřít</a></div>
        </article>`).join('')}
      </div>
    </section>` : '';
}

// Přehledy „k naučení“ (zkratky, Q kódy): tabulka po skupinách s pomůckou a vyhledáváním
const OVERVIEWS = {
  zkratky: { src: 'data/zkratky-puvod.json', label: 'Zkratka', cols: ['Význam', 'Původ / pomůcka'] },
  'q-kody': { src: 'data/q-kody-puvod.json', label: 'Q kód', cols: ['Význam (ČTÚ)', 'Pomůcka'], showForm: true },
  prefixy: { src: 'data/prefixy-puvod.json', label: 'Země', cols: ['Prefixy (ČTÚ)', 'Pomůcka'], byQuestion: true },
};
function overviewKey(id, q, aliases = {}) {
  if (OVERVIEWS[id].byQuestion) { const k = q.question.replace(/:\s*$/, '').trim(); return aliases[k] || k; }
  return id === 'q-kody' ? q.correct.replace(/\?$/, '') : q.correct;
}

async function viewOverview(t, qs) {
  const ov = OVERVIEWS[t.id];
  const src = await getJSON(ov.src).catch(() => ({ groups: [] }));
  const rows = new Map();
  for (const q of qs) {
    const k = overviewKey(t.id, q, src.aliases);
    const r = rows.get(k) || { key: k, meanings: [], group: q.group, hint: q.hint };
    const m = ov.byQuestion ? q.correct : q.question.replace(/:\s*$/, '').trim();
    const label = ov.showForm && q.correct.endsWith('?') ? `${m} (${q.correct})` : m;
    if (!r.meanings.includes(label)) r.meanings.push(label);
    rows.set(k, r);
  }
  const groups = [...src.groups, { id: undefined, name: 'Ostatní' }];
  app.innerHTML = `
    <h2>${esc(src.title || t.name)}</h2>
    ${src.intro ? `<div class="intro">${md(src.intro)}</div>` : ''}
    <p class="muted">${rows.size} položek pro třídu ${state.cls}.</p>
    <p><input id="flt" type="search" placeholder="Hledat… (VELKÁ písmena = jen zkratky/prefixy)" class="search">
       <a class="btn" href="#/tema/${t.id}/procvic">Procvičovat</a></p>
    ${groups.map((g) => {
      const list = [...rows.values()].filter((r) => r.group === g.id).sort((a, b) => a.key.localeCompare(b.key, 'cs'));
      return list.length ? `<section class="abbr-group"><h3>${esc(g.name)}</h3>
        <table class="abbr"><tr><th>${ov.label}</th><th>${ov.cols[0]}</th><th>${ov.cols[1]}</th></tr>
        ${list.map((r) => `<tr data-s="${esc((r.key + ' ' + r.meanings.join(' ') + ' ' + (r.hint || '')).toLowerCase())}" data-k="${esc((ov.byQuestion ? r.meanings.join(' ') : r.key).toUpperCase())}">
          <td><strong>${esc(r.key)}</strong></td><td>${esc(r.meanings.join('; '))}</td><td>${md(r.hint || '')}</td></tr>`).join('')}
        </table></section>` : '';
    }).join('')}`;
  document.getElementById('flt').oninput = (e) => {
    const raw = e.target.value.trim();
    // napsáno VELKÝMI (např. „EA“, „QRP“) → hledat jen ve zkratkách/prefixech, ne v textu pomůcek
    const exact = raw && raw === raw.toUpperCase() && /[A-Z]/.test(raw);
    const s = raw.toLowerCase();
    app.querySelectorAll('table.abbr tr[data-s]').forEach((tr) => {
      tr.hidden = !!raw && !(exact ? tr.dataset.k.includes(raw) : tr.dataset.s.includes(s));
    });
    app.querySelectorAll('.abbr-group').forEach((sec) => { sec.hidden = !sec.querySelector('tr[data-s]:not([hidden])'); });
  };
}

// ---------- přehledové tabulky (pásma, nežádoucí vyzařování) ----------
// Data v data/tabulky.json. Buňka = text | { t, q: [id otázek] } | pole takových částí.
// Část s otázkou aktuální třídy se zvýrazní; klepnutím se ukáže znění otázky.
let tablesP;
const loadTables = () => (tablesP ||= getJSON('data/tabulky.json').then((d) => d.tables).catch(() => []));
const cellParts = (cell) => (Array.isArray(cell) ? cell : [cell])
  .filter((p) => p !== '' && p != null).map((p) => (typeof p === 'string' ? { t: p } : p));

async function viewTable(id) {
  const tb = (await loadTables()).find((x) => x.id === id);
  if (!tb) { location.hash = '#/'; return; }
  const byId = new Map((await loadAll()).map((q) => [q.id, q]));
  const hits = (p) => (p.q || []).filter((i) => byId.has(i));
  const used = new Set();
  // nezalamovat uvnitř čísel a mezi číslem a jednotkou („1 810 kHz“)
  // a celý rozsah „1 810–1 838 kHz“ držet na jednom řádku
  const nb = (t) => esc(t).replace(/(\d) (?=\d)/g, '$1\u00a0').replace(/(\d) (?=(kHz|MHz|GHz|W|mW|µW|dB)\b)/g, '$1\u00a0')
    .replace(/\d[\d\u00a0,]*–\d[\d\u00a0,]*(\u00a0[kMG]Hz)?/g, '<span class="nw">$&</span>');
  const cellHTML = (cell) => cellParts(cell).map((p) => {
    const h = hits(p);
    h.forEach((i) => used.add(i));
    return h.length ? `<button class="hit" data-q="${h.join(' ')}">${nb(p.t)}</button>` : `<span>${nb(p.t)}</span>`;
  }).join('<br>') || '<span class="muted">–</span>';
  // pro třídu N přesunout sloupec „Třída N“ hned za první sloupec (na mobilu je hned vidět)
  const order = (sec) => {
    const i = sec.cols.indexOf('Třída N');
    const idx = sec.cols.map((_, k) => k);
    if (state.cls === 'N' && i > 1) idx.splice(1, 0, ...idx.splice(i, 1));
    return { ...sec, cols: idx.map((k) => sec.cols[k]), rows: sec.rows.map((r) => idx.map((k) => r[k])) };
  };
  const sections = tb.sections.map(order).map((sec) => `
    <section class="tsec">
      <h3>${esc(sec.name)}</h3>
      <div class="tbl-wrap"><table class="bands ${sec.cols.length > 5 ? 'wide' : ''}">
        <tr>${sec.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr>
        ${sec.rows.map((r) => { const cells = r.map(cellHTML); return `<tr class="${cells.some((c) => c.includes('class="hit"')) ? 'has-hit' : ''}">${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`; }).join('')}
      </table></div>
      <div class="qbox" hidden></div>
    </section>`).join('');
  const notes = (tb.notes || []).map((n) => { const c = cellHTML(n); return `<li class="${c.includes('class="hit"') ? 'has-hit' : ''}">${c}</li>`; }).join('');
  app.innerHTML = `
    <h2>${esc(tb.title)}</h2>
    <div class="intro">${md(tb.intro || '')}</div>
    <p class="legend"><span class="hit">zvýrazněno</span> = je v testu ČTÚ pro třídu <strong>${state.cls}</strong>
      (${used.size} otázek) – klepnutím zobrazíte otázku.
      <label class="only"><input type="checkbox" id="onlyhit"> jen řádky z testu</label></p>
    ${sections}
    ${notes ? `<section class="tsec"><h3>Dále si pamatujte</h3><ul class="tnotes">${notes}</ul><div class="qbox" hidden></div></section>` : ''}
    ${tb.sources ? `<p class="muted small">Zdroj: ${md(tb.sources).replace(/^<p>|<\/p>$/g, '')}</p>` : ''}
    <p>${[...new Set(tb.topics || [])].filter(topicById).map((t) => `<a class="btn ghost" href="#/tema/${t}/procvic">Procvičovat: ${esc(topicById(t).name)}</a>`).join(' ')}</p>`;
  app.querySelectorAll('button.hit').forEach((b) => b.onclick = () => {
    const box = b.closest('.tsec').querySelector('.qbox');
    const same = !box.hidden && box.dataset.q === b.dataset.q;
    app.querySelectorAll('button.hit.on').forEach((x) => x.classList.remove('on'));
    if (same) { box.hidden = true; return; }
    b.classList.add('on');
    box.dataset.q = b.dataset.q;
    box.innerHTML = b.dataset.q.split(' ').map((i) => byId.get(i)).map((q) => `
      <p class="q">${esc(q.question)}</p><p class="a">✔ ${esc(q.correct)}</p>`).join('');
    box.hidden = false;
  });
  document.getElementById('onlyhit').onchange = (e) => {
    app.querySelectorAll('table.bands tr:not(:first-child), ul.tnotes li').forEach((el) => {
      el.hidden = e.target.checked && !el.classList.contains('has-hit');
    });
  };
}

async function viewStudy(topicId) {
  const t = topicById(topicId);
  const qs = await loadTopic(topicId);
  if (OVERVIEWS[topicId]) return viewOverview(t, qs);
  app.innerHTML = `
    <h2>${esc(t.name)} – výuka</h2>
    <p><a class="btn" href="#/tema/${t.id}/procvic">Procvičovat toto téma</a>
      ${(await loadTables()).filter((x) => x.topics?.includes(t.id)).map((x) => `<a class="btn ghost" href="#/tabulka/${x.id}">Tabulka: ${esc(x.title)}</a>`).join(' ')}</p>
    <ol class="study ${t.explain === 'none' ? 'compact' : ''}">
      ${qs.map((q) => `
        <li>
          <p class="q">${esc(q.question)}</p>
          <p class="a">✔ ${esc(q.correct)}</p>
          ${q.explanation || q.hint ? `<details><summary>Výklad</summary>${explanationHTML(q)}</details>` : ''}
        </li>`).join('')}
    </ol>`;
}

function practice(questions, title) {
  const queue = shuffle(questions);
  let i = 0, right = 0;

  const render = async () => {
    if (i >= queue.length) {
      app.innerHTML = `<h2>${esc(title)}</h2>
        <p class="result">Hotovo: ${right} / ${queue.length} správně.</p>
        <p><button class="btn" id="again">Znovu</button> <a class="btn ghost" href="#/">Zpět na témata</a></p>`;
      document.getElementById('again').onclick = () => practice(questions, title);
      return;
    }
    const q = queue[i];
    const o = await optionsFor(q);
    app.innerHTML = `
      <h2>${esc(title)}</h2>
      <p class="muted">Otázka ${i + 1} / ${queue.length} · správně ${right}</p>
      <div class="qcard">
        <p class="q">${esc(q.question)}</p>
        ${o
          ? `<div class="opts">${o.options.map((v, k) => `<button class="opt" data-v="${esc(v)}"><kbd>${k + 1}</kbd> ${esc(v)}</button>`).join('')}</div>`
          : `<p class="muted small">U této otázky zatím nejsou dopsané chybné odpovědi – zkuste si odpověď říct a pak ji odkryjte.</p>
             <button class="btn ghost" id="reveal">Ukázat odpověď</button>`}
        <div id="after" hidden></div>
      </div>`;

    const after = document.getElementById('after');
    const finish = (ok) => {
      if (ok) right++;
      record(q, ok);
      after.hidden = false;
      after.innerHTML = `
        <p class="${ok ? 'ok' : 'bad'}">${ok ? 'Správně.' : `Špatně. Správná odpověď: <strong>${esc(q.correct)}</strong>`}</p>
        ${explanationHTML(q)}
        <button class="btn" id="next">Další <kbd>Enter</kbd></button>`;
      document.getElementById('next').onclick = () => { i++; render(); };
      document.getElementById('next').focus();
    };

    if (o) {
      const buttons = [...app.querySelectorAll('.opt')];
      buttons.forEach((b) => b.onclick = () => {
        if (!after.hidden) return;
        const ok = b.dataset.v === q.correct;
        buttons.forEach((x) => {
          x.disabled = true;
          if (x.dataset.v === q.correct) x.classList.add('correct');
        });
        if (!ok) b.classList.add('wrong');
        finish(ok);
      });
    } else {
      document.getElementById('reveal').onclick = (e) => {
        e.target.remove();
        after.hidden = false;
        after.innerHTML = `<p class="a">✔ ${esc(q.correct)}</p>${explanationHTML(q)}
          <p>Věděl(a) jsem? <button class="btn" id="y">Ano</button> <button class="btn ghost" id="n">Ne</button></p>`;
        const go = (ok) => { if (ok) right++; record(q, ok); i++; render(); };
        document.getElementById('y').onclick = () => go(true);
        document.getElementById('n').onclick = () => go(false);
        document.getElementById('y').focus();
      };
    }
  };
  render();
}

async function viewPractice(topicId) {
  practice(await loadTopic(topicId), topicById(topicId).name);
}

async function viewMistakes() {
  const set = new Set(state.mistakes);
  const qs = (await loadAll()).filter((q) => set.has(q.id));
  if (!qs.length) {
    app.innerHTML = '<h2>Moje chyby</h2><p>Žádné chyby k opakování. 👍</p>';
    return;
  }
  practice(qs, `Moje chyby (${qs.length})`);
}

async function viewExam() {
  const cls = examCfg.classes[state.cls];
  const parts = [];
  let autoCount = 0;
  for (const p of cls.parts) {
    const qs = [];
    for (const [topic, count] of Object.entries(p.topics)) {
      for (const q of shuffle(await loadTopic(topic)).slice(0, count)) {
        const o = await optionsFor(q, { allowAuto: true });
        if (!o) continue;
        if (o.auto) autoCount++;
        qs.push({ q, options: o.options });
      }
    }
    parts.push({ ...p, items: qs, total: Object.values(p.topics).reduce((a, b) => a + b, 0) });
  }

  let n = 0;
  app.innerHTML = `
    <h2>Zkouška nanečisto – ${esc(cls.name)}</h2>
    <p class="muted small">Struktura a hranice úspěšnosti podle ČTÚ (${esc(examCfg._source)}).
      ${autoCount ? `U ${autoCount} otázek zatím nejsou dopsané chybné odpovědi – možnosti jsou vybrané z jiných otázek tématu.` : ''}</p>
    <form id="exam">
      ${parts.map((p) => `
        <fieldset>
          <legend>${esc(p.name)} – ${p.items.length} otázek, k úspěchu ${p.minCorrect} správně</legend>
          ${p.items.map(({ q, options }) => {
            n++;
            return `<div class="qcard" data-id="${q.id}">
              <p class="q">${n}. ${esc(q.question)}</p>
              ${options.map((o) => `
                <label class="radio"><input type="radio" name="${q.id}" value="${esc(o)}"> ${esc(o)}</label>`).join('')}
              <div class="after" hidden></div>
            </div>`;
          }).join('')}
        </fieldset>`).join('')}
      <button class="btn" type="submit">Vyhodnotit</button>
    </form>
    <div id="summary"></div>`;

  document.getElementById('exam').onsubmit = (e) => {
    e.preventDefault();
    const form = e.target;
    const rows = parts.map((p) => {
      let ok = 0;
      for (const { q } of p.items) {
        const val = form.querySelector(`input[name="${q.id}"]:checked`)?.value;
        const good = val === q.correct;
        if (good) ok++;
        record(q, good);
        const box = form.querySelector(`[data-id="${q.id}"] .after`);
        box.hidden = false;
        box.innerHTML = good ? '<p class="ok">Správně.</p>'
          : `<p class="bad">${val ? 'Špatně' : 'Nezodpovězeno'}. Správně: <strong>${esc(q.correct)}</strong></p>${explanationHTML(q)}`;
      }
      // hranice se přepočítá, pokud by v tématu bylo méně otázek než ve zkoušce
      const need = Math.ceil((p.minCorrect / p.total) * p.items.length);
      return { name: p.name, ok, total: p.items.length, need, pass: ok >= need };
    });
    form.querySelector('button[type=submit]').disabled = true;
    const passed = rows.every((r) => r.pass);
    document.getElementById('summary').innerHTML = `
      <h3 class="${passed ? 'ok' : 'bad'}">${passed ? 'Prospěl(a)' : 'Neprospěl(a)'}</h3>
      <table><tr><th>Předmět</th><th>Správně</th><th>Potřeba</th></tr>
      ${rows.map((r) => `<tr class="${r.pass ? 'ok' : 'bad'}"><td>${esc(r.name)}</td><td>${r.ok} / ${r.total}</td><td>${r.need}</td></tr>`).join('')}
      </table>
      <p><button class="btn" id="newexam">Nová zkouška</button></p>`;
    document.getElementById('newexam').onclick = viewExam;
    document.getElementById('summary').scrollIntoView({ behavior: 'smooth' });
  };
}

// ---------- router ----------
async function route() {
  const [, a, b, c] = location.hash.split('/');
  window.scrollTo(0, 0);
  app.classList.toggle('wide', a === 'tabulka');
  try {
    if (a === 'tema' && topicById(b)) return await (c === 'procvic' ? viewPractice(b) : viewStudy(b));
    if (a === 'tabulka') return await viewTable(b);
    if (a === 'zkouska') return await viewExam();
    if (a === 'chyby') return await viewMistakes();
    return await viewHome();
  } catch (err) {
    app.innerHTML = `<p class="bad">Chyba: ${esc(String(err.message || err))}</p>`;
  }
}

// klávesy: 1–3 = odpověď, Enter = další
document.addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea')) return;
  const opts = [...document.querySelectorAll('.opt:not([disabled])')];
  if (/^[1-3]$/.test(e.key) && opts[+e.key - 1]) opts[+e.key - 1].click();
});

(async () => {
  try {
    [meta, examCfg] = await Promise.all([getJSON('data/topics.json'), getJSON('data/exam.json')]);
  } catch (err) {
    app.innerHTML = `<p class="bad">Nepodařilo se načíst data (${esc(err.message)}). Spouštíte stránku přes webový server? Viz README.</p>`;
    return;
  }
  const src = document.getElementById('src-link');
  src.href = meta.source.url;
  src.textContent = meta.source.title;
  renderClassSwitch();
  window.addEventListener('hashchange', route);
  route();
})();
