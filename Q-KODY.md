# Q kódy – přehled podle druhého písmene

Q kódy jsou trojpísmenné zkratky začínající písmenem Q, které rozumí operátor jakékoli národnosti. Pro všechny radiokomunikační služby jsou vyhrazeny skupiny **QRA až QUZ** (Q kódy ITU). **Druhé písmeno** napovídá oblast: **QR…** se týká hlavně *rádia a signálu* (síla, rušení, výkon, rychlost, volání), **QS…** *spojení a přenosu* (příjem, potvrzení, kmitočet), **QT…** *polohy a času*.

Každý kód má dvě podoby: **s otazníkem je to otázka** (QRO? = Mám zvýšit výkon? / Můžete zvýšit výkon?), **bez otazníku odpověď nebo pokyn** (QRO = Zvyšte výkon). Pomůcky u třetího písmene jsou jen berličky k zapamatování, ne skutečný původ – Q kódy byly přidělovány abecedně bez vztahu k slovům.

Užitečné je učit se je **v párech**: QRO ↔ QRP (víc / méně výkonu), QRM ↔ QRN (rušení od lidí / od přírody), QRQ ↔ QRS (rychleji / pomaleji).

Soubor je generován skriptem `scripts/apply-hints.mjs` z `data/q-kody-puvod.json` – opravy dělejte tam.

## QR… – rádio a signál

| Q kód | Význam (ČTÚ) | Pomůcka | Třída |
|---|---|---|---|
| **QRG** | Jaký je můj přesný kmitočet? (QRG?) | **G** – pomůcka: *Go* na kmitočet / přesný kmitočet. „QRG?“ = Jaký je můj přesný kmitočet? | N |
| **QRJ** | Nemohu vás přijímat. Vaše signály jsou velmi slabé | Signály jsou příliš slabé, nemohu přijímat. Dnes se používá málo – častěji se dá horší report RST. | A, N |
| **QRK** | Jaká je čitelnost mých značek? (QRK?) | **Čitelnost** – odpovídá písmenu **R** v reportu RST (1–5). Pomůcka: K jako *Klarity*. | A |
| **QRL** | Jste zaměstnán? Je kmitočet využíván/obsazen nebo volný? (QRL?) | Jsem zaměstnán / kmitočet je obsazen. **QRL?** se vysílá **před každou výzvou CQ**. Pomůcka: L jako *Line busy* (linka obsazena). | A, N |
| **QRM** | Jsem rušen interferencí | Rušení od **jiných stanic a lidí**. Pomůcka: **M** = *Man-made* (způsobené člověkem). Pár s QRN. | A, N |
| **QRN** | Jste rušen atmosférickým rušením? (QRN?); Jsem rušen atmosférickým rušením | Rušení **atmosférické** (bouřky, praskání). Pomůcka: **N** = *Natural* (přírodní). Pár s QRM. | A, N |
| **QRO** | Můžete zvýšit výkon? (QRO?) | **Zvyšte výkon**; „QRO stanice“ = stanice s velkým výkonem. Pár s QRP. Pomůcka: O jako **O**hromný výkon. | A, N |
| **QRP** | Snižte výkon | **Snižte výkon**; „QRP provoz“ = provoz s malým výkonem (do 5 W v CW). Pár s QRO. Pomůcka: P jako **P**idi výkon. | A, N |
| **QRS** | Vysílejte pomaleji | **Vysílejte pomaleji.** Pomůcka: **S** = *Slow*. Opak je QRQ (*Quick*) – rychleji. | A, N |
| **QRT** | Přestaňte vysílat | **Přestaňte vysílat** / končím provoz. Pomůcka: **T** = *Terminate* (ukončit). | A, N |
| **QRU** | Nemám pro vás nic nového | Nemám pro vás nic (nového). Pomůcka: *nothing for yo**U***. | A, N |
| **QRV** | Jste připraven? (QRV?) | Jsem připraven. „QRV na 2 m“ = jsem k zastižení na 2 m. Pomůcka: V jako *Vigilant* (ve střehu). | A, N |
| **QRX** | Počkejte, až vás zavolám | **Počkejte**, zavolám vás. Pomůcka: X jako křížek v kalendáři – „počkej na můj termín“. | A, N |
| **QRZ** | Volá vás; Volá vás… | **Kdo mě volá?** / Volá vás… Pomůcka: Z jako poslední písmeno – „kdo je tam na konci?“. Často po výzvě, když volající nebyl zachycen. | A, N |

## QS… – spojení a přenos

| Q kód | Význam (ČTÚ) | Pomůcka | Třída |
|---|---|---|---|
| **QSB** | Síla vašich signálů kolísá | **Únik** – síla signálu kolísá (fading). Pomůcka: B jako *Bouncing* (signál skáče). | A, N |
| **QSD** | Vaše klíčování je nesrozumitelné | Vaše **klíčování je vadné**, nesrozumitelné. Pomůcka: **D** = *Defective*. | N |
| **QSK** | Můžete mě poslouchat mezi svými značkami? (QSK?) | Slyším vás **mezi svými značkami** – plný break-in (příjem i během klíčování). Pomůcka: **K** = *Key* (poslech mezi klíčováním). | A |
| **QSL** | Potvrzuji příjem | **Potvrzuji příjem.** Odtud **QSL lístek** – písemné potvrzení spojení. Pomůcka: **L** = *lístek*. | A, N |
| **QSO** | Mohu pracovat s … přímo (prostřednictvím)? (QSO?); Mohu pracovat s … přímo (prostřednictvím) | Mohu pracovat s… = **spojení**. „Měl jsem QSO s…“ = navázal jsem spojení. Pomůcka: O jako *Obousměrné* spojení. | A, N |
| **QSV** | Vysílejte řadu V | Vysílejte **řadu písmen V** (···−) – pro ladění nebo zkoušku. Pomůcka: **V** je přímo vysílané písmeno. | A |
| **QSX** | Poslouchám na kmitočtu …. kHz | **Poslouchám na kmitočtu …** – typické u split provozu DX stanic. Pomůcka: X jako *Cross* (vysílám jinde, než poslouchám). | N |
| **QSY** | Mám přejít k vysílání na jiný kmitočet? (QSY?) | **Přelaďte se** na jiný kmitočet. „QSY 3 UP“ = přejděte o 3 kHz výš. Pomůcka: Y jako vidlička – *rozcestí*, jinam. | A, N |
| **QSZ** | slovo dvakrát | Vysílejte **každé slovo dvakrát**. Pomůcka: **Z** připomíná číslici **2**. | A |

## QT… – poloha a čas

| Q kód | Význam (ČTÚ) | Pomůcka | Třída |
|---|---|---|---|
| **QTH** | Moje poloha je; Moje poloha je… | **Moje stanoviště** je… Pomůcka: **H** = *Home* (domov). „QTH lokátor“ = čtverec podle polohy. | A, N |

## Mimo rozsah Q kódů ITU

| Q kód | Význam (ČTÚ) | Pomůcka | Třída |
|---|---|---|---|
| **QZF** | Nalaďte svůj vysílač přesně na můj kmitočet | Pozor: **QZF není Q kód ITU** (ten má rozsah QRA–QUZ). Význam *zero beat* má v amatérských sítích ARRL kód **QNZ**. Viz ERRATA-CTU.md – u zkoušky ale platí odpověď ČTÚ. | N |
