#!/usr/bin/env python3
"""
Makes resume/template.pdf from the designed resume PDF: the same file with NJT Tracker's changing
figures cut out, each leaving a named slot that scripts/build-resume.mjs fills at build time.

Run it once per new design of the resume, not per build:

    pip install pikepdf pillow numpy
    python3 scripts/resume/make-template.py <designed resume>.pdf resume/template.pdf

The resume is a Chrome print of an HTML page that is not in this repository, so the PDF itself is
the source. Chrome wraps every run of text in its own marked-content block; a slot replaces the
text of one block (its BT … ET) with a comment line, `%%SLOT:name%%`, and leaves the block and the
colours set around it in place, so the tagged structure and the reading order stay as they were.

What is cut, by the text it holds today:

- the session tile: "NJTT 6m 10s", the numeral "3.5×", "26% bounce vs. 50–70% typical"
- the visitors tile: its chart's right-hand date "Sep 14", the numeral "31×", "weekly visitors in
  11 weeks", "37% growth per week, …"
- the second line of the Growth & SEO bullet ("… serving 13,000 users within 3 months …")
- the glow under those two numerals, in the banner's glow image (its alpha is cleared there), with
  a slot after the image for the new glow

The charts' dots, the model tile ("82%") and everything else are untouched.
"""

import re
import sys
import zlib

import numpy as np
import pikepdf

SRC, OUT = sys.argv[1], sys.argv[2]

# slot name -> the text the block holds in the designed resume
BLOCKS = {
    'session.label': 'NJTT 6m 10s',
    'session.numeral': '3.5×',
    'session.sub': '26% bounce vs. 50–70% typical',
    'visits.until': 'Sep 14',
    'visits.numeral': '31×',
    'visits.label': 'weekly visitors in 11 weeks',
    'visits.sub': '37% growth per week, every week',
}
# the bullet's second line is a second BT … ET inside the block of its first line, found by where
# it starts (CSS px: the bullets' left edge and the line's baseline)
USERS_LINE_TM = b'1 0 0 -1 70 656 Tm'

# the numerals' glow in the banner image: below the charts, under the first and third tiles (px)
GLOW_TOP = 215
GLOW_LEFT_TILE_END = 500
GLOW_RIGHT_TILE_START = 1000


def to_unicode(font):
    """A font's code -> text map, from its ToUnicode CMap."""
    cmap = font.ToUnicode.read_bytes().decode('latin1')
    out = {}
    for block in re.findall(r'beginbfchar(.*?)endbfchar', cmap, re.S):
        for code, uni in re.findall(r'<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>', block):
            out[int(code, 16)] = bytes.fromhex(uni).decode('utf-16-be')
    for block in re.findall(r'beginbfrange(.*?)endbfrange', cmap, re.S):
        for lo, hi, uni in re.findall(
            r'<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>', block
        ):
            for code in range(int(lo, 16), int(hi, 16) + 1):
                out[code] = chr(int(uni, 16) + code - int(lo, 16))
    return out


pdf = pikepdf.open(SRC)
page = pdf.pages[0]
maps = {str(name): to_unicode(font) for name, font in page.Resources.Font.items()}
stream = page.Contents.read_bytes()

block = re.compile(
    rb'(/NonStruct <</MCID \d+ >>BDC\n)BT\n/(F\d+) [\d.]+ Tf\n1 0 0 -1 [\d.]+ [\d.]+ Tm\n(.*?)\nET\n',
    re.S,
)
cuts = []  # (start, end, replacement)
found = set()
for m in block.finditer(stream):
    codes = re.findall(rb'<([0-9A-F]+)> Tj', m.group(3))
    text = ''.join(maps['/' + m.group(2).decode()].get(int(c, 16), '?') for c in codes)
    for name, want in BLOCKS.items():
        if text == want:
            cuts.append((m.start() + len(m.group(1)), m.end(), f'%%SLOT:{name}%%\n'.encode()))
            found.add(name)

line = re.search(rb'BT\n/F\d+ 13 Tf\n' + re.escape(USERS_LINE_TM) + rb'\n.*?\nET\n', stream, re.S)
if line:
    cuts.append((line.start(), line.end(), b'%%SLOT:users.line%%\n'))
    found.add('users.line')

image = re.search(rb'/X29 Do\nQ\nQ\n', stream)
if image:
    cuts.append((image.end(), image.end(), b'%%SLOT:glow%%\n'))
    found.add('glow')

missing = (set(BLOCKS) | {'users.line', 'glow'}) - found
if missing or len(cuts) != len(BLOCKS) + 2:
    sys.exit(f'make-template: expected one of each slot, missing {sorted(missing)}, cuts {len(cuts)}')

for start, end, replacement in sorted(cuts, reverse=True):
    stream = stream[:start] + replacement + stream[end:]
page.Contents = pdf.make_stream(stream)

# clear the old numerals' glow: the image's alpha, below the charts, under the two tiles
mask = page.Resources.XObject['/X29'].SMask
width, height = int(mask.Width), int(mask.Height)
alpha = np.frombuffer(mask.read_bytes(), dtype=np.uint8).reshape(height, width).copy()
alpha[GLOW_TOP:, :GLOW_LEFT_TILE_END] = 0
alpha[GLOW_TOP:, GLOW_RIGHT_TILE_START:] = 0
mask.write(zlib.compress(alpha.tobytes(), 9), filter=pikepdf.Name.FlateDecode)

pdf.save(OUT, compress_streams=True, object_stream_mode=pikepdf.ObjectStreamMode.generate)
print(f'make-template: {OUT}, slots: {", ".join(sorted(found))}')
