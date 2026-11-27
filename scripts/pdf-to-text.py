#!/usr/bin/env python3
"""Převod PDF ČTÚ na text se zachováním symbolů.

pdftotext ztrácí znaky z fontu Symbol (Ω, λ, µ …) a horní indexy (10⁶, I²).
Tento skript je opraví a výstup lze rovnou předat scripts/import-ctu.mjs.

Použití:
    pip install pdfplumber
    python3 scripts/pdf-to-text.py amaterske_zkousky_faq_05-2026.pdf > ctu.txt
"""
import sys
from collections import Counter

import pdfplumber

# Kódování fontu Symbol (Adobe) → Unicode; ve PDF bývá v oblasti U+F0xx.
SYMBOL = {
    'a': 'α', 'b': 'β', 'g': 'γ', 'd': 'δ', 'D': 'Δ', 'e': 'ε', 'h': 'η', 'q': 'θ',
    'l': 'λ', 'm': 'µ', 'p': 'π', 'r': 'ρ', 's': 'σ', 't': 'τ', 'f': 'φ', 'j': 'φ',
    'w': 'ω', 'W': 'Ω', 'F': 'Φ', 'P': 'Π', 'S': 'Σ',
    '\xb0': '°', '\xb1': '±', '\xb4': '×', '\xb8': '÷', '\xb7': '•', '\xd7': '·',
    '\xa3': '≤', '\xb3': '≥', '\xbb': '≈', '\xb9': '≠', '\xae': '→', '\xd6': '√', '\xa5': '∞', '%': '%',
    '-': '−', '=': '=', '+': '+', '(': '(', ')': ')', ' ': ' ',
}
SUP = str.maketrans('0123456789-−+', '⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁻⁺')
SUB = str.maketrans('0123456789', '₀₁₂₃₄₅₆₇₈₉')

unknown = Counter()


def fix_chars(page):
    chars = page.chars
    if not chars:
        return
    body = Counter(round(c['size']) for c in chars).most_common(1)[0][0]
    for c in chars:
        t = c['text']
        if len(t) == 1 and 0xF000 <= ord(t) <= 0xF0FF:
            base = chr(ord(t) - 0xF000)
            if base in SYMBOL:
                c['text'] = SYMBOL[base]
            else:
                unknown[f'{c["fontname"]} U+{ord(t):04X} ({base!r})'] += 1
        elif 'Symbol' in c['fontname'] and t in SYMBOL:
            c['text'] = SYMBOL[t]
        # malé písmo = horní nebo dolní index (porovnáme se sousedem stejného řádku)
        if c['size'] < body * 0.8 and c['text'].strip():
            # nad středem řádku → horní index
            # nejbližší znak normální velikosti vlevo na stejném řádku
            left = [d for d in chars if round(d['size']) == body and d['x1'] <= c['x0'] + 1
                    and abs(d['top'] - c['top']) < body * 0.8]
            if left:
                ref = max(left, key=lambda d: d['x1'])
                sup = c['bottom'] < ref['bottom'] - body * 0.15
                c['text'] = c['text'].translate(SUP if sup else SUB)


def main(path):
    with pdfplumber.open(path) as pdf:
        for page in pdf.pages:
            fix_chars(page)
            print(page.extract_text(layout=False, y_tolerance=4) or '')
    for k, v in unknown.most_common():
        print(f'neznámý symbol: {k} ×{v}', file=sys.stderr)


if __name__ == '__main__':
    main(sys.argv[1])
