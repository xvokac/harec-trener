# Návrh: moderní trenažér pro radioamatérské zkoušky (HAREC / NOVICE)

## Cíl

Nahradit zastaralé materiály (např. ham.smoce.net) otevřeným projektem na GitHubu, který:

1. vychází **přímo z oficiální sady otázek ČTÚ** (aktuálně `amaterske_zkousky_faq_05-2026.pdf`),
2. u teoretických otázek přidává **výklad a zdůvodnění** – proč je správná odpověď správná a proč ty ostatní ne,
3. funguje v mobilu i offline, bez registrace, bez serveru (GitHub Pages),
4. umožňuje komunitě opravovat a doplňovat výklad přes pull requesty.

## Rozsah výkladu podle oblasti

Ne každá otázka se dá „zdůvodnit“. Každé téma má proto v `data/topics.json` nastavený typ výkladu:

| Typ | Oblasti | Co obsahuje |
|---|---|---|
| `full` – plný výklad | teorie, součástky, obvody, přijímače, vysílače, antény, šíření, měření, rušení, bezpečnost | odvození, vzorec, výpočet krok za krokem, proč jsou ostatní možnosti špatně |
| `context` – kontext | předpisy ITU, CEPT, ČR, rozvrh kmitočtů, provozní dovednosti | odkaz na předpis/paragraf, krátký smysl pravidla, souvislosti |
| `none` – jen naučit | hláskovací abeceda, Q kódy, zkratky, prefixy | bez výkladu, případně jen mnemotechnická pomůcka (`hint`) |

## Jak vypadá otázka (datový formát)

Jedna otázka = jeden objekt v `data/questions/<tema>.json`:

```json
{
  "id": "A-teorie-010",
  "classes": ["A"],
  "question": "Odporem protéká stejnosměrný proud 2 A a je na něm napětí 10 V. Velikost odporu je:",
  "correct": "5 Ω",
  "distractors": ["20 Ω", "0,2 Ω"],
  "explanation": "Ohmův zákon: **R = U / I** = 10 V / 2 A = **5 Ω**. ...",
  "hint": null,
  "source": { "doc": "ctu-2026-05", "section": "A/teorie", "number": 10 },
  "status": "reviewed"
}
```

Důležité: **oficiální sada ČTÚ obsahuje jen správnou odpověď.** U zkoušky se volí ze tří možností, takže dvě chybné odpovědi (`distractors`) musíme dopsat sami. Proto má každá otázka `status`:

- `imported` – jen převzato z PDF (otázka + správná odpověď),
- `draft` – doplněné chybné odpovědi / výklad, čeká na kontrolu,
- `reviewed` – odborně prověřeno druhým člověkem, který rozumí dané oblasti (elektrotechnik, zkušený konstruktér, učitel fyziky; u předpisů někdo znalý předpisů). Samotná radioamatérská licence odbornost nezaručuje.

Výklad je v Markdownu (tučné, kurzíva, seznamy, `kód`, vzorce jako text s Unicode: Ω, λ, ², ·, √).

## Aplikace

Statická stránka (HTML + CSS + JavaScript bez frameworku a bez build kroku), data v JSON.

- **Výuka** – projíždění otázek tématu se správnou odpovědí a výkladem.
- **Procvičování** – náhodné pořadí, 3 zamíchané možnosti, po odpovědi hned výklad.
- **Zkouška nanečisto** – náhodný výběr podle konfigurace (počty otázek a limit úspěšnosti jsou v `data/exam.json`, **nutno ověřit podle aktuálního zkušebního řádu ČTÚ**).
- **Moje chyby** – otázky, ve kterých jsem chyboval, k zopakování.
- Postup se ukládá do prohlížeče (localStorage), tmavý režim, mobil.

Proč bez frameworku: projekt má vydržet roky bez údržby závislostí a přispívat mají hlavně radioamatéři, ne frontendoví vývojáři. Obsah = JSON, ten upraví každý.

## Workflow obsahu

1. Stáhnout aktuální PDF z ČTÚ, `pdftotext -layout`, spustit `node scripts/import-ctu.mjs` → kostra JSON (`status: imported`).
2. Po tématech doplnit chybné odpovědi a výklad (`draft`).
3. Pull request → kontrola → `reviewed`.
4. `node scripts/validate.mjs` hlídá formát (běží i v GitHub Actions u každého PR).
5. Při nové verzi PDF od ČTÚ: import do dočasného souboru a porovnání (diff) – změněné otázky se označí k revizi.

## Připravovaná novela vyhlášky 156/2005 Sb.

V roce 2026 se objevilo konsolidované znění „dotčených ustanovení“ vyhlášky 156/2005 Sb. (verze 2026-0187-001-TVO), které naznačuje rozsáhlou novelu: zrušení povinnosti „/p“, vyšší výkon a širší pásma pro třídu N, nová pásma 630 m, 60 m a 4 m, povolené kodeky, rozšířené případy předávání zpráv pro třetí osoby aj. Stav legislativního procesu se zatím nepodařilo ověřit; ČTÚ k 11/2026 odkazuje na stávající znění a sada otázek 05/2026 z něj vychází.

Postup projektu: výklad se píše podle **platného znění**; u otázek, kterých se novela týká, je ve výkladu upozornění „⚠️ Připravovaná novela…“. Po vydání novely ve Sbírce a nové sadě otázek ČTÚ se dotčené otázky přeimportují (status `changed`) a výklad upraví.

## Licence (návrh)

- Kód: MIT.
- Výklady a dopsané odpovědi: CC BY-SA 4.0 (aby úpravy zůstaly otevřené).
- Znění otázek ČTÚ: úřední dílo (nevztahuje se na něj autorské právo), uvádíme zdroj.
- Z ham.smoce.net nepřebíráme nic (texty, distraktory) bez souhlasu autora OK2UEC.

## Další kroky (roadmapa)

- [x] Kostra aplikace, datový formát, ukázka 2 témat s výkladem
- [x] Import celé sady ČTÚ 05/2026 (třída A i N, 957 otázek)
- [x] Zkouška nanečisto podle oficiální struktury a hranic úspěšnosti
- [x] Distraktory + výklad pro celou elektrotechniku (234 otázek A + N)
- [ ] Odborné prověření výkladů (status `reviewed`)
- [x] Předpisy ČR a rozvrh kmitočtů – distraktory a kontext (148 otázek A + N)
- [x] Předpisy ITU, CEPT a provozní dovednosti
- [x] Pomůcky (`hint`) a přehled pro zkratky ([ZKRATKY.md](ZKRATKY.md))
- [x] Pomůcky a přehled Q kódů ([Q-KODY.md](Q-KODY.md))
- [x] Pomůcky a přehled prefixů ([PREFIXY.md](PREFIXY.md))
- [ ] Nahlásit chyby v sadě ČTÚ (viz [ERRATA-CTU.md](ERRATA-CTU.md))
- [ ] Obrázky/schémata u obvodů a antén (SVG v `assets/img/`)
- [ ] PWA (offline instalace na mobil)
- [ ] Trénink telegrafie / hláskovací abecedy (volitelné)
