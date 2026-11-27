# 📡 HAREC trenažér

Otevřený trenažér pro přípravu na radioamatérské zkoušky ČTÚ (HAREC – třída A, NOVICE – třída N).

**▶ Spustit: https://xvokac.github.io/harec-trener/**  ·  [Nahlásit chybu](https://github.com/xvokac/harec-trener/issues/new)

- Otázky podle **oficiální sady ČTÚ** (aktuálně 05/2026).
- U technických otázek **výklad a zdůvodnění** – proč je odpověď správná a proč ostatní ne.
- Výuka, procvičování, zkouška nanečisto, opakování chyb. Mobil, tmavý režim, bez registrace.
- Čistě statická stránka – běží na GitHub Pages, žádný server ani databáze.

Podrobný záměr a rozhodnutí: [NAVRH.md](NAVRH.md). Jak přispět: [CONTRIBUTING.md](CONTRIBUTING.md). Nalezené chyby v oficiální sadě ČTÚ: [ERRATA-CTU.md](ERRATA-CTU.md). Přehled zkratek s původem: [ZKRATKY.md](ZKRATKY.md), Q kódů podle druhého písmene: [Q-KODY.md](Q-KODY.md), prefixů podle oblastí: [PREFIXY.md](PREFIXY.md).

## Spuštění lokálně

Stránka načítá JSON přes `fetch`, takže ji nestačí otevřít jako soubor – je potřeba jednoduchý webový server:

```bash
python3 -m http.server 8000
# nebo: npx serve .
```

a otevřít <http://localhost:8000>.

## Po úpravě dat

Po **jakékoli** úpravě souborů v `data/` spusťte jeden příkaz:

```bash
node scripts/build.mjs
```

Na Windows stačí **dvojklik na `build.cmd`**. Příkaz:

1. přenese pomůcky ze souborů `data/*-puvod.json` do otázek a znovu vytvoří přehledy `ZKRATKY.md`, `Q-KODY.md`, `PREFIXY.md`,
2. převezme změněný výklad z třídy A do shodných otázek třídy N (otázky N, které někdo upravil ručně, nepřepíše),
3. zkontroluje formát a obsah dat.

Kde co upravovat:

| Co | Kde |
|---|---|
| výklad, chybné odpovědi, stav otázky | `data/questions/<téma>.json` – u otázky **třídy A**, třída N se převezme sama |
| pomůcky ke zkratkám, Q kódům, prefixům | `data/zkratky-puvod.json`, `data/q-kody-puvod.json`, `data/prefixy-puvod.json` (ne přímo v otázkách – přepsalo by se) |
| struktura zkoušky, témata | `data/exam.json`, `data/topics.json` |

Na GitHubu se při každé změně automaticky ověří, že byl build spuštěn a data jsou v pořádku.

### Nahrání změn na GitHub

Dvojklik na **`publish.cmd`**: spustí build, zeptá se na popis změny, změny uloží (commit) a nahraje (push). Web se aktualizuje za 1–2 minuty. Totéž ručně:

```bash
node scripts/build.mjs
git add -A
git commit -m "Popis změny"
git push
```

## Struktura

```
index.html              aplikace
assets/                 app.js (logika), md.js (mini Markdown), style.css
data/topics.json        19 témat, skupiny, typ výkladu (full / context / none)
data/exam.json          konfigurace zkoušky nanečisto
data/questions/*.json   otázky po tématech
scripts/import-ctu.mjs  import z PDF ČTÚ (přes pdftotext)
scripts/build.mjs       vše po úpravě dat najednou (pomůcky, synchronizace A → N, kontrola)
scripts/validate.mjs    kontrola dat (běží i v GitHub Actions)
scripts/sync-classes.mjs  převzetí výkladu z třídy A do shodných otázek N
scripts/apply-hints.mjs   pomůcky a přehledy zkratek, Q kódů a prefixů
```

## Import oficiálních otázek

```bash
# stáhnout aktuální PDF z ctu.gov.cz (Zájemci o zkoušky → radioamatéři)
pip install pdfplumber
python3 scripts/pdf-to-text.py amaterske_zkousky_faq_05-2026.pdf > ctu.txt   # zachová Ω, λ, µ, 10⁶, I²
node scripts/import-ctu.mjs ctu.txt --doc ctu-2026-05           # náhled
node scripts/import-ctu.mjs ctu.txt --doc ctu-2026-05 --write   # zápis
node scripts/build.mjs                                          # pomůcky, synchronizace A → N, kontrola
```

Import je nedestruktivní – dopsané chybné odpovědi a výklady zůstanou. Otázky, jejichž oficiální znění se změnilo, dostanou `status: "changed"`.

## Zveřejnění na GitHub Pages

Web běží na **https://xvokac.github.io/harec-trener/**. Ve forku: *Settings → Pages → Source: GitHub Actions*. Workflow `.github/workflows/pages.yml` stránku nasadí po každém pushi do `main`.

## Licence

Kód MIT, výklady a dopsané odpovědi CC BY-SA 4.0. Znění otázek je úřední dílo ČTÚ. Viz [LICENSE](LICENSE).

> Trenažér je pomůcka. Rozhodující je vždy aktuální znění předpisů a sady otázek na webu ČTÚ.
