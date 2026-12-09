# Jak přispět

Nejvíc pomůžete **dopsáním chybných odpovědí a výkladu** k otázkám. Programovat není potřeba – vše je v souborech `data/questions/<tema>.json`.

## Postup

1. Vyberte téma a otázky se `"status": "imported"` (nebo bez výkladu).
2. Doplňte `distractors` (přesně 2 chybné odpovědi) a `explanation`.
3. Změňte status na `"draft"`.
4. Spusťte `node scripts/build.mjs` (na Windows dvojklik na `build.cmd`) a pošlete pull request.

Výklad pište u otázky **třídy A** – shodné otázky třídy N ho převezmou automaticky. Pokud otázka N potřebuje jiný výklad, upravte ji přímo; build ji pak už nepřepíše.
5. Někdo další – s odbornou znalostí dané oblasti – otázku prověří (správnost fyziky, výpočtů, předpisů; srozumitelnost) a nastaví `"reviewed"`.

Najdete-li chybu přímo v oficiální sadě ČTÚ, zapište ji do [ERRATA-CTU.md](ERRATA-CTU.md).

Pokud nechcete pracovat s Gitem, založte *Issue* s textem výkladu – zapracujeme ho.

## Chybné odpovědi (distraktory)

- Mají být **věrohodné** – typické omyly, ne nesmysly. Např. u Ohmova zákona výsledek vynásobení místo dělení.
- Stejný formát a jednotky jako správná odpověď, podobná délka.
- Nesmí být „také trochu správně“.

U Q kódů, zkratek a prefixů se chybné odpovědi nepíší ručně: aplikace vybírá ze správných odpovědí jiných otázek téhož tématu ty **nejpodobnější** té správné (QRM → QRN?/QRX…, OK → OM/OE, EA8 → EA6/EA…). Odpovědi, které se navzájem nabízet nesmějí, protože znamenají skoro totéž (např. R a RCVD), patří do `similarMeaning` u tématu v `data/topics.json`.

## Výklad

Podle typu tématu (`data/topics.json`):

- **full** (technika): krátce princip → vzorec → výpočet krok za krokem → proč jsou ostatní možnosti špatně → případně praktická souvislost z provozu.
- **context** (předpisy, provoz): odkud pravidlo plyne (předpis, paragraf, doporučení IARU) a jeho smysl. Nevymýšlet zdůvodnění, které v předpisu není.
- **none** (Q kódy, zkratky, prefixy, abeceda): výklad se nepíše. Volitelně `hint` – mnemotechnická pomůcka.

Pravidla psaní:

- Česky, stručně: 2–6 vět, raději odrážky.
- Markdown: `**tučně**`, `*kurzíva*`, odrážky `- `, prázdný řádek = nový odstavec.
- Vzorce jako text s Unicode: `X_L = 2π · f · L`, `P = I² · R`, `λ ≈ 300 / f`.
- Fakta ověřujte; u předpisů uveďte zdroj.
- Nekopírujte texty z jiných webů a učebnic bez svolení – pište vlastními slovy.

## Formát otázky

```json
{
  "id": "A-teorie-010",
  "classes": ["A"],
  "question": "znění podle ČTÚ – neměnit",
  "correct": "správná odpověď podle ČTÚ – neměnit",
  "distractors": ["chybná 1", "chybná 2"],
  "explanation": "Markdown nebo null",
  "hint": "volitelná pomůcka nebo null",
  "source": { "doc": "ctu-2026-05", "section": "A/teorie", "number": 10 },
  "status": "imported | draft | reviewed | changed"
}
```

Znění `question` a `correct` přebíráme od ČTÚ beze změny (jen opravujeme zjevné chyby převodu z PDF, např. chybějící symboly λ, Ω, ², horní indexy).
