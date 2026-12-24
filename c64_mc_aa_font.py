#!/usr/bin/env python3
"""
C64 4x8 Multicolor Anti-Aliased Font Generator & Renderer
=========================================================
Designs a full 96-character ASCII (0x20-0x7F) 4x8 multicolor bitmap font
for the Commodore 64, using 2 bits per pixel (4 luminance levels) to simulate
higher horizontal resolution through corner rounding, luminance-weighted
diagonals, and 3-stem separation (m, w, M, W, N).

Pixel encoding per 4x8 cell (MSB-first, standard C64 multicolor byte):
    '.' = 00  Background ($D021)
    '1' = 01  Low-luminance AA shade (Screen RAM upper nybble)
    '2' = 10  Mid-luminance AA shade (Screen RAM lower nybble)
    '3' = 11  Core stroke / peak luminance (Color RAM lower nybble)

Default horizontal alignment leaves column 0 blank (matching Fahrenheit 451's
4x8 multicolor text renderer). Use --align left to leave column 3 blank instead.
"""

import argparse
from pathlib import Path
from typing import Dict, List, Tuple

try:
    from PIL import Image, ImageDraw
    HAS_PIL = True
except ImportError:
    HAS_PIL = False

# Authentic C64 Colodore RGB palette (indices 0..15)
COLODORE_PALETTE: Dict[int, Tuple[int, int, int]] = {
    0x0: (0, 0, 0),        # Black
    0x1: (255, 255, 255),  # White
    0x2: (129, 51, 56),    # Red
    0x3: (117, 206, 200),  # Cyan
    0x4: (142, 60, 151),   # Purple
    0x5: (86, 172, 77),    # Green
    0x6: (46, 44, 155),    # Blue
    0x7: (237, 241, 113),  # Yellow
    0x8: (142, 80, 41),    # Orange
    0x9: (85, 56, 0),      # Brown
    0xA: (196, 108, 113),  # Light Red
    0xB: (74, 74, 74),     # Dark Grey
    0xC: (123, 123, 123),  # Medium Grey
    0xD: (169, 255, 159),  # Light Green
    0xE: (112, 109, 235),  # Light Blue
    0xF: (178, 178, 178),  # Light Grey
}

# Preset 4-level ramps: (bg '00', low '01', mid '10', core '11')
RAMPS = {
    "blue_4col":    (0x0, 0x6, 0xE, 0x3),  # Black, Blue, Light Blue, Cyan
    "blue_4col_lg": (0x0, 0x6, 0xE, 0xF),  # Black, Blue, Light Blue, Light Grey
    "blue_3col":    (0x0, 0x6, 0x6, 0xE),  # Black, Blue, Blue, Light Blue (1 AA shade)
    "grey_4col":    (0x0, 0xB, 0xC, 0x1),  # Black, Dark Grey, Med Grey, White
    "grey_3col":    (0x0, 0xB, 0xB, 0x1),  # Black, Dark Grey, Dark Grey, White
    "green_4col":   (0x0, 0xB, 0x5, 0xD),  # Black, Dark Grey, Green, Light Green
    "amber_4col":   (0x0, 0x9, 0x8, 0x7),  # Black, Brown, Orange, Yellow
}

# 96 ASCII glyphs (0x20 ' ' through 0x7F), each 8 rows x 4 multicolor columns.
# Metrics:
#   Capitals & Digits: rows 0..5 (6 px tall), leaving rows 6..7 as leading
#   Lowercase x-height: rows 2..5 (4 px tall)
#   Ascenders: rows 0..5
#   Descenders: rows 6..7 (row 7 softened with AA to avoid colliding with next line)
#   Column 0 is blank spacing (matches Fahrenheit 451 C64 layout).
GLYPHS: Dict[str, List[str]] = {
    ' ': [
        "....",
        "....",
        "....",
        "....",
        "....",
        "....",
        "....",
        "....",
    ],
    '!': [
        "..3.",
        "..3.",
        "..3.",
        "..2.",
        "....",
        "..3.",
        "....",
        "....",
    ],
    '"': [
        ".3.3",
        ".2.2",
        "....",
        "....",
        "....",
        "....",
        "....",
        "....",
    ],
    '#': [
        ".2.2",
        "1333",
        ".2.2",
        "1333",
        ".2.2",
        "....",
        "....",
        "....",
    ],
    '$': [
        "..2.",
        ".133",
        ".321",
        ".123",
        ".331",
        "..2.",
        "....",
        "....",
    ],
    '%': [
        ".3.1",
        ".1.2",
        "..2.",
        ".2.1",
        ".1.3",
        "....",
        "....",
        "....",
    ],
    '&': [
        ".131",
        ".3.2",
        ".131",
        ".3.2",
        ".323",
        ".132",
        "....",
        "....",
    ],
    "'": [
        "..3.",
        "..2.",
        "....",
        "....",
        "....",
        "....",
        "....",
        "....",
    ],
    '(': [
        "..13",
        ".23.",
        ".3..",
        ".3..",
        ".23.",
        "..13",
        "....",
        "....",
    ],
    ')': [
        ".31.",
        "..32",
        "...3",
        "...3",
        "..32",
        ".31.",
        "....",
        "....",
    ],
    '*': [
        "....",
        ".2.2",
        ".131",
        ".2.2",
        "....",
        "....",
        "....",
        "....",
    ],
    '+': [
        "....",
        "..3.",
        ".333",
        "..3.",
        "....",
        "....",
        "....",
        "....",
    ],
    ',': [
        "....",
        "....",
        "....",
        "....",
        "....",
        "..3.",
        "..2.",
        ".1..",
    ],
    '-': [
        "....",
        "....",
        "....",
        ".232",
        "....",
        "....",
        "....",
        "....",
    ],
    '.': [
        "....",
        "....",
        "....",
        "....",
        "....",
        "..3.",
        "....",
        "....",
    ],
    '/': [
        "...2",
        "...3",
        "..3.",
        "..2.",
        ".3..",
        ".2..",
        "....",
        "....",
    ],
    '0': [
        ".131",
        ".3.3",
        ".323",
        ".3.3",
        ".3.3",
        ".131",
        "....",
        "....",
    ],
    '1': [
        ".13.",
        ".23.",
        "..3.",
        "..3.",
        "..3.",
        ".232",
        "....",
        "....",
    ],
    '2': [
        ".131",
        ".2.3",
        "..23",
        ".23.",
        ".3..",
        ".333",
        "....",
        "....",
    ],
    '3': [
        ".231",
        "...3",
        ".132",
        "...3",
        ".1.3",
        ".231",
        "....",
        "....",
    ],
    '4': [
        ".3.3",
        ".3.3",
        ".3.3",
        ".333",
        "...3",
        "...3",
        "....",
        "....",
    ],
    '5': [
        ".333",
        ".3..",
        ".331",
        "...3",
        ".1.3",
        ".231",
        "....",
        "....",
    ],
    '6': [
        ".132",
        ".3..",
        ".331",
        ".3.3",
        ".3.3",
        ".131",
        "....",
        "....",
    ],
    '7': [
        ".333",
        "...3",
        "..23",
        "..3.",
        ".23.",
        ".3..",
        "....",
        "....",
    ],
    '8': [
        ".131",
        ".3.3",
        ".232",
        ".3.3",
        ".3.3",
        ".131",
        "....",
        "....",
    ],
    '9': [
        ".131",
        ".3.3",
        ".3.3",
        ".133",
        "...3",
        ".231",
        "....",
        "....",
    ],
    ':': [
        "....",
        "..3.",
        "....",
        "....",
        "..3.",
        "....",
        "....",
        "....",
    ],
    ';': [
        "....",
        "..3.",
        "....",
        "....",
        "..3.",
        "..2.",
        ".1..",
        "....",
    ],
    '<': [
        "...2",
        "..31",
        ".32.",
        "..31",
        "...2",
        "....",
        "....",
        "....",
    ],
    '=': [
        "....",
        "....",
        ".333",
        "....",
        ".333",
        "....",
        "....",
        "....",
    ],
    '>': [
        ".2..",
        ".13.",
        "..23",
        ".13.",
        ".2..",
        "....",
        "....",
        "....",
    ],
    '?': [
        ".131",
        ".2.3",
        "..23",
        "..3.",
        "....",
        "..3.",
        "....",
        "....",
    ],
    '@': [
        ".131",
        ".323",
        ".333",
        ".322",
        ".3..",
        ".132",
        "....",
        "....",
    ],
    'A': [
        ".131",
        ".3.3",
        ".3.3",
        ".333",
        ".3.3",
        ".3.3",
        "....",
        "....",
    ],
    'B': [
        ".331",
        ".3.3",
        ".332",
        ".3.3",
        ".3.3",
        ".331",
        "....",
        "....",
    ],
    'C': [
        ".132",
        ".3.1",
        ".3..",
        ".3..",
        ".3.1",
        ".132",
        "....",
        "....",
    ],
    'D': [
        ".331",
        ".3.3",
        ".3.3",
        ".3.3",
        ".3.3",
        ".331",
        "....",
        "....",
    ],
    'E': [
        ".333",
        ".3..",
        ".332",
        ".3..",
        ".3..",
        ".333",
        "....",
        "....",
    ],
    'F': [
        ".333",
        ".3..",
        ".332",
        ".3..",
        ".3..",
        ".3..",
        "....",
        "....",
    ],
    'G': [
        ".132",
        ".3..",
        ".3.1",
        ".323",
        ".3.3",
        ".132",
        "....",
        "....",
    ],
    'H': [
        ".3.3",
        ".3.3",
        ".333",
        ".3.3",
        ".3.3",
        ".3.3",
        "....",
        "....",
    ],
    'I': [
        ".232",
        "..3.",
        "..3.",
        "..3.",
        "..3.",
        ".232",
        "....",
        "....",
    ],
    'J': [
        ".123",
        "...3",
        "...3",
        ".1.3",
        ".3.3",
        ".131",
        "....",
        "....",
    ],
    'K': [
        ".3.3",
        ".3.2",
        ".321",
        ".32.",
        ".3.2",
        ".3.3",
        "....",
        "....",
    ],
    'L': [
        ".3..",
        ".3..",
        ".3..",
        ".3..",
        ".3..",
        ".333",
        "....",
        "....",
    ],
    'M': [
        ".313",
        ".323",
        ".323",
        ".313",
        ".3.3",
        ".3.3",
        "....",
        "....",
    ],
    'N': [
        ".3.2",
        ".312",
        ".322",
        ".223",
        ".213",
        ".2.3",
        "....",
        "....",
    ],
    'O': [
        ".131",
        ".3.3",
        ".3.3",
        ".3.3",
        ".3.3",
        ".131",
        "....",
        "....",
    ],
    'P': [
        ".331",
        ".3.3",
        ".3.3",
        ".331",
        ".3..",
        ".3..",
        "....",
        "....",
    ],
    'Q': [
        ".131",
        ".3.3",
        ".3.3",
        ".3.3",
        ".323",
        ".132",
        "...1",
        "....",
    ],
    'R': [
        ".331",
        ".3.3",
        ".331",
        ".32.",
        ".3.2",
        ".3.3",
        "....",
        "....",
    ],
    'S': [
        ".133",
        ".3..",
        ".231",
        "..23",
        ".1.3",
        ".331",
        "....",
        "....",
    ],
    'T': [
        ".333",
        "..3.",
        "..3.",
        "..3.",
        "..3.",
        "..3.",
        "....",
        "....",
    ],
    'U': [
        ".3.3",
        ".3.3",
        ".3.3",
        ".3.3",
        ".3.3",
        ".131",
        "....",
        "....",
    ],
    'V': [
        ".3.3",
        ".3.3",
        ".3.3",
        ".3.3",
        ".212",
        "..3.",
        "....",
        "....",
    ],
    'W': [
        ".3.3",
        ".3.3",
        ".313",
        ".323",
        ".323",
        ".212",
        "....",
        "....",
    ],
    'X': [
        ".3.3",
        ".212",
        "..3.",
        "..3.",
        ".212",
        ".3.3",
        "....",
        "....",
    ],
    'Y': [
        ".3.3",
        ".3.3",
        ".212",
        "..3.",
        "..3.",
        "..3.",
        "....",
        "....",
    ],
    'Z': [
        ".333",
        "..13",
        "..31",
        ".13.",
        ".31.",
        ".333",
        "....",
        "....",
    ],
    '[': [
        ".33.",
        ".3..",
        ".3..",
        ".3..",
        ".3..",
        ".33.",
        "....",
        "....",
    ],
    '\\': [
        ".2..",
        ".3..",
        "..2.",
        "..3.",
        "...3",
        "...2",
        "....",
        "....",
    ],
    ']': [
        "..33",
        "...3",
        "...3",
        "...3",
        "...3",
        "..33",
        "....",
        "....",
    ],
    '^': [
        "..3.",
        ".212",
        ".1.1",
        "....",
        "....",
        "....",
        "....",
        "....",
    ],
    '_': [
        "....",
        "....",
        "....",
        "....",
        "....",
        "....",
        ".333",
        "....",
    ],
    '`': [
        ".2..",
        "..1.",
        "....",
        "....",
        "....",
        "....",
        "....",
        "....",
    ],
    'a': [
        "....",
        "....",
        ".132",
        ".123",
        ".3.3",
        ".133",
        "....",
        "....",
    ],
    'b': [
        ".3..",
        ".3..",
        ".331",
        ".3.3",
        ".3.3",
        ".331",
        "....",
        "....",
    ],
    'c': [
        "....",
        "....",
        ".132",
        ".3..",
        ".3..",
        ".132",
        "....",
        "....",
    ],
    'd': [
        "...3",
        "...3",
        ".133",
        ".3.3",
        ".3.3",
        ".133",
        "....",
        "....",
    ],
    'e': [
        "....",
        "....",
        ".131",
        ".323",
        ".31.",
        ".132",
        "....",
        "....",
    ],
    'f': [
        "..13",
        "..3.",
        ".232",
        "..3.",
        "..3.",
        "..3.",
        "....",
        "....",
    ],
    'g': [
        "....",
        "....",
        ".133",
        ".3.3",
        ".3.3",
        ".133",
        "...3",
        ".121",
    ],
    'h': [
        ".3..",
        ".3..",
        ".331",
        ".3.3",
        ".3.3",
        ".3.3",
        "....",
        "....",
    ],
    'i': [
        "..3.",
        "....",
        ".23.",
        "..3.",
        "..3.",
        "..3.",
        "....",
        "....",
    ],
    'j': [
        "...3",
        "....",
        "..23",
        "...3",
        "...3",
        "...3",
        ".1.3",
        ".121",
    ],
    'k': [
        ".3..",
        ".3..",
        ".3.2",
        ".32.",
        ".3.2",
        ".3.3",
        "....",
        "....",
    ],
    'l': [
        ".23.",
        "..3.",
        "..3.",
        "..3.",
        "..3.",
        "..32",
        "....",
        "....",
    ],
    'm': [
        "....",
        "....",
        ".212",
        ".323",
        ".323",
        ".323",
        "....",
        "....",
    ],
    'n': [
        "....",
        "....",
        ".331",
        ".3.3",
        ".3.3",
        ".3.3",
        "....",
        "....",
    ],
    'o': [
        "....",
        "....",
        ".131",
        ".3.3",
        ".3.3",
        ".131",
        "....",
        "....",
    ],
    'p': [
        "....",
        "....",
        ".331",
        ".3.3",
        ".3.3",
        ".331",
        ".3..",
        ".2..",
    ],
    'q': [
        "....",
        "....",
        ".133",
        ".3.3",
        ".3.3",
        ".133",
        "...3",
        "...2",
    ],
    'r': [
        "....",
        "....",
        ".321",
        ".3..",
        ".3..",
        ".3..",
        "....",
        "....",
    ],
    's': [
        "....",
        "....",
        ".133",
        ".32.",
        "..23",
        ".331",
        "....",
        "....",
    ],
    't': [
        "..3.",
        "..3.",
        ".232",
        "..3.",
        "..3.",
        "..21",
        "....",
        "....",
    ],
    'u': [
        "....",
        "....",
        ".3.3",
        ".3.3",
        ".3.3",
        ".133",
        "....",
        "....",
    ],
    'v': [
        "....",
        "....",
        ".3.3",
        ".3.3",
        ".212",
        "..3.",
        "....",
        "....",
    ],
    'w': [
        "....",
        "....",
        ".3.3",
        ".313",
        ".323",
        ".212",
        "....",
        "....",
    ],
    'x': [
        "....",
        "....",
        ".3.3",
        ".131",
        ".131",
        ".3.3",
        "....",
        "....",
    ],
    'y': [
        "....",
        "....",
        ".3.3",
        ".3.3",
        ".3.3",
        ".133",
        "...3",
        ".121",
    ],
    'z': [
        "....",
        "....",
        ".333",
        "..21",
        ".12.",
        ".333",
        "....",
        "....",
    ],
    '{': [
        "..13",
        "..3.",
        ".23.",
        "..3.",
        "..3.",
        "..13",
        "....",
        "....",
    ],
    '|': [
        "..3.",
        "..3.",
        "..3.",
        "..3.",
        "..3.",
        "..3.",
        "....",
        "....",
    ],
    '}': [
        ".31.",
        "..3.",
        "..32",
        "..3.",
        "..3.",
        ".31.",
        "....",
        "....",
    ],
    '~': [
        "....",
        "....",
        ".131",
        ".313",
        "....",
        "....",
        "....",
        "....",
    ],
    '\x7f': [
        ".333",
        ".323",
        ".313",
        ".313",
        ".323",
        ".333",
        "....",
        "....",
    ],
}

CHAR_MAP = {'.': 0, '1': 1, '2': 2, '3': 3}


def shift_glyph(rows: List[str], align: str) -> List[str]:
    """align='right' keeps col 0 blank (default); align='left' shifts 1px left (col 3 blank)."""
    if align == "right":
        return rows
    shifted = []
    for r in rows:
        if r[0] == '.':
            shifted.append(r[1:] + '.')
        else:
            shifted.append(r)
    return shifted


def encode_glyph(rows: List[str]) -> bytes:
    """Encode an 8x4 multicolor glyph into 8 bytes (MSB-first 2-bit pairs)."""
    out = bytearray()
    for r in rows:
        assert len(r) == 4, f"Expected 4 columns, got {r!r}"
        b = (
            (CHAR_MAP[r[0]] << 6)
            | (CHAR_MAP[r[1]] << 4)
            | (CHAR_MAP[r[2]] << 2)
            | CHAR_MAP[r[3]]
        )
        out.append(b)
    return bytes(out)


def export_charset(output_path: Path, align: str = "right") -> bytes:
    """Export 96 ASCII glyphs (0x20..0x7F) as a raw 768-byte C64 binary."""
    data = bytearray()
    for code in range(0x20, 0x80):
        ch = chr(code)
        rows = shift_glyph(GLYPHS[ch], align)
        data.extend(encode_glyph(rows))
    output_path.write_bytes(data)
    return bytes(data)


def render_text_lines(
    lines: List[Tuple[str, Tuple[int, int, int, int]]],
    align: str = "right",
    cols: int = 40,
    rows: int = 12,
    bg_color_idx: int = 0x0,
) -> "Image.Image":
    """
    Render text in authentic 320x(rows*8) C64 multicolor resolution
    (each multicolor pixel is 2x1 hi-res pixels).
    """
    img = Image.new("RGB", (cols * 8, rows * 8), COLODORE_PALETTE[bg_color_idx])
    px = img.load()
    for row_idx, (text, ramp) in enumerate(lines[:rows]):
        rgb_ramp = [COLODORE_PALETTE[c] for c in ramp]
        for col_idx, ch in enumerate(text[:cols]):
            glyph = shift_glyph(GLYPHS.get(ch, GLYPHS[' ']), align)
            for y in range(8):
                for mc_x in range(4):
                    val = CHAR_MAP[glyph[y][mc_x]]
                    if val != 0:
                        color = rgb_ramp[val]
                        hx = col_idx * 8 + mc_x * 2
                        hy = row_idx * 8 + y
                        px[hx, hy] = color
                        px[hx + 1, hy] = color
    return img


def render_glyph_sheet(
    ramp: Tuple[int, int, int, int],
    align: str = "right",
) -> "Image.Image":
    """Render all 96 ASCII glyphs in a 16x6 grid with 1-cell padding."""
    lines = []
    for row in range(6):
        start = 0x20 + row * 16
        s = " ".join(chr(c) for c in range(start, start + 16))
        lines.append((s, ramp))
    return render_text_lines(lines, align=align, cols=32, rows=6)


def main():
    parser = argparse.ArgumentParser(
        description="Generate C64 4x8 multicolor anti-aliased charset and preview."
    )
    parser.add_argument(
        "--out-bin",
        type=Path,
        default=Path("c64_mc_aa_4x8.bin"),
        help="Output 768-byte raw C64 charset binary (ASCII 0x20-0x7F).",
    )
    parser.add_argument(
        "--out-png",
        type=Path,
        default=Path("c64_mc_aa_comparison.png"),
        help="Output comparison PNG image.",
    )
    parser.add_argument(
        "--original",
        type=Path,
        default=None,
        help="Optional path to original 384x272 C64 screenshot for side-by-side comparison.",
    )
    parser.add_argument(
        "--align",
        choices=("right", "left"),
        default="right",
        help="Cell alignment: 'right' leaves col 0 blank (Fahrenheit 451); 'left' leaves col 3 blank.",
    )
    parser.add_argument(
        "--scale",
        type=int,
        default=2,
        help="Integer scaling factor for preview PNG (default: 2).",
    )
    args = parser.parse_args()

    charset = export_charset(args.out_bin, align=args.align)
    print(f"Exported {len(charset)} bytes ({len(charset)//8} glyphs) to {args.out_bin}")

    if not HAS_PIL:
        print("Pillow not installed; skipping PNG preview generation.")
        return

    # Exact text from the Fahrenheit 451 C64 screenshot
    f451_lines_4col = [
        ("You are in a clearing in dense woods in", RAMPS["blue_4col"]),
        ("the southeast corner of Central Park. A", RAMPS["blue_4col"]),
        ("pond is to the west. A narrow path leads", RAMPS["blue_4col"]),
        ("north along the shore of the pond, and", RAMPS["blue_4col"]),
        ("to the north you can hear occasional low", RAMPS["blue_4col"]),
        ("growls. Near you is a pile of dead", RAMPS["blue_4col"]),
        ("leaves.", RAMPS["blue_4col"]),
        ("EXAMINE LEAVES", RAMPS["grey_4col"]),
        ("Under the leaves you see an old, rusted", RAMPS["blue_4col"]),
        ("grating set into a patch of broken", RAMPS["blue_4col"]),
        ("concrete.", RAMPS["blue_4col"]),
        ("_", RAMPS["grey_4col"]),
    ]

    f451_lines_3col = [
        (txt, RAMPS["grey_3col"] if ramp == RAMPS["grey_4col"] else RAMPS["blue_3col"])
        for txt, ramp in f451_lines_4col
    ]

    img_4col = render_text_lines(f451_lines_4col, align=args.align, cols=40, rows=13)
    img_3col = render_text_lines(f451_lines_3col, align=args.align, cols=40, rows=13)
    sheet_img = render_glyph_sheet(RAMPS["blue_4col"], align=args.align)

    # Build a clean 2x2 comparison panel
    panel_w, panel_h = 320, 104  # 40x13 character cells
    pad = 12
    label_h = 18

    # If original screenshot is provided, crop its exact text region (x=32..352, y=115..219)
    if args.original and args.original.exists():
        orig = Image.open(args.original).convert("RGB")
        orig_crop = orig.crop((32, 115, 352, 115 + panel_h))
        orig_title = "ORIGINAL: 1-BIT MONOCHROME (FAHRENHEIT 451)"
    else:
        # Fallback: render 1-bit monochrome preview of our font
        mono_ramp = (0x0, 0x0, 0xE, 0xE)
        mono_in = (0x0, 0x0, 0x1, 0x1)
        f451_mono = [
            (txt, mono_in if ramp == RAMPS["grey_4col"] else mono_ramp)
            for txt, ramp in f451_lines_4col
        ]
        orig_crop = render_text_lines(f451_mono, align=args.align, cols=40, rows=13)
        orig_title = "1-BIT MONOCHROME (NO AA)"

    canvas_w = panel_w * 2 + pad * 3
    canvas_h = (panel_h + label_h) * 2 + pad * 3
    canvas = Image.new("RGB", (canvas_w, canvas_h), (24, 24, 28))
    draw = ImageDraw.Draw(canvas)

    panels = [
        (pad, pad, orig_crop, orig_title),
        (pad * 2 + panel_w, pad, img_4col, "4-COLOR AA (BLUE / L.BLUE / CYAN + GREY INPUT)"),
        (pad, pad * 2 + panel_h + label_h, img_3col, "3-COLOR AA (1 EXTRA SHADE: BLUE / L.BLUE)"),
    ]

    for x, y, pimg, title in panels:
        draw.text((x, y + 2), title, fill=(210, 215, 225))
        canvas.paste(pimg, (x, y + label_h))

    # Bottom-right: full 96-character glyph sheet centered in panel
    sx = pad * 2 + panel_w
    sy = pad * 2 + panel_h + label_h
    draw.text((sx, sy + 2), "COMPLETE 96-CHAR ASCII GLYPH SET (0x20-0x7F)", fill=(210, 215, 225))
    sheet_bg = Image.new("RGB", (panel_w, panel_h), (0, 0, 0))
    sheet_bg.paste(sheet_img, ((panel_w - sheet_img.width) // 2, (panel_h - sheet_img.height) // 2))
    canvas.paste(sheet_bg, (sx, sy + label_h))

    if args.scale > 1:
        canvas = canvas.resize(
            (canvas.width * args.scale, canvas.height * args.scale),
            resample=Image.Resampling.NEAREST,
        )

    canvas.save(args.out_png)
    print(f"Saved comparison image to {args.out_png} ({canvas.width}x{canvas.height})")


if __name__ == "__main__":
    main()
