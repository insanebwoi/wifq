"""Writes the glass filters for the bottom bar into public/index.html: python3 tools/glass.py

Each map is a small picture that says where every point of a pill-shaped piece of glass looks:
red is left or right, green is up or down, blue is how close to the edge it is."""
import base64, math, re, struct, zlib
from pathlib import Path

def pill(w, h, band, power):
    r, rows = h / 2, b''
    for y in range(h):
        rows += b'\0'
        for x in range(w):
            px, py = x + .5, y + .5
            dx, dy = px - min(max(px, r), w - r), py - r
            far = math.hypot(dx, dy) or 1e-6
            near = max(0, 1 - max(0, r - far) / band) if far <= r else 1
            pull = near ** power * (.25 + .75 * abs(dx) / far)  # mostly at the round ends, so names above the flat edge stay readable
            rows += bytes(round(v) for v in (127.5 - 127.5 * dx / far * pull, 127.5 - 127.5 * dy / far * pull, 255 * near))
    part = lambda k, d: struct.pack('>I', len(d)) + k + d + struct.pack('>I', zlib.crc32(k + d))
    png = b'\x89PNG\r\n\x1a\n' + part(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + part(b'IDAT', zlib.compress(rows, 9)) + part(b'IEND', b'')
    return f'<feImage href="data:image/png;base64,{base64.b64encode(png).decode()}" x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="map"/>'

lens, bar = pill(100, 62, 15, 2), pill(172, 27, 8, 1.8)
move = lambda k, name, src='SourceGraphic': f'<feDisplacementMap in="{src}" in2="map" data-k="{k}" scale="{k}" xChannelSelector="R" yChannelSelector="G" result="{name}"/>'
only = lambda src, row, name: f'<feColorMatrix in="{src}" values="{row}" result="{name}"/>'
box = 'x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"'
# What is behind the glass: red, green and blue bend by different amounts, so edges split into colours.
split = lambda m, a, b, c: m + move(a, 'a') + only('a', '1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0', 'r') + move(b, 'b') + only('b', '0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0', 'g') + move(c, 'c') + only('c', '0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0', 'u') + '<feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="u" mode="screen"/>'
# The icons and names in it: bent, with coloured ghosts near the edge only.
ghost = lambda k, rgb, n: move(k, n) + f'<feColorMatrix in="{n}" values="0 0 0 0 {rgb[0]} 0 0 0 0 {rgb[1]} 0 0 0 0 {rgb[2]} 0 0 0 .32 0" result="{n}c"/><feComposite in="{n}c" in2="edge" operator="in" result="{n}e"/>'
text = lens + only('map', '0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.8 0 -.45', 'edge') + ghost(21, (1, .3, .65), 'p') + ghost(35, (.25, .6, 1), 'q') + move(28, 'main') + '<feMerge><feMergeNode in="pe"/><feMergeNode in="qe"/><feMergeNode in="main"/></feMerge>'
svg = f'<svg class="defs" id="glass" width="0" height="0" aria-hidden="true" focusable="false"><filter id="bend" {box}>{split(lens, 16, 18, 20)}</filter><filter id="bend-text" {box}>{text}</filter><filter id="bend-bar" {box}>{bar + move(16, 'main')}</filter></svg>'
page = Path(__file__).parent.parent / 'public/index.html'
s, n = re.subn(r'<svg[^>]*class="defs".*?</svg>', lambda m: svg, page.read_text(), flags=re.S)
assert n == 1; page.write_text(s); print(len(svg), 'characters')
