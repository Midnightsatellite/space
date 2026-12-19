#!/usr/bin/env python3
"""Share pictures (1200x630) for every object page, from scripts/og_cards.json (written by make_planet_pages.mjs).
Each card: the page's photo, a dark fade on the left, the object's name and kind, and the Midnight Satellite name.
Only missing cards are made (pass --all to remake them all). Run it, then run make_planet_pages.mjs again."""
import json, sys, pathlib
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ROOT = pathlib.Path(__file__).resolve().parent.parent; DOCS = ROOT / 'docs'
FONT = '/usr/share/fonts/opentype/inter/'
def font(w, n): return ImageFont.truetype(FONT + {'b': 'InterDisplay-Bold.otf', 's': 'Inter-SemiBold.otf', 'x': 'Inter-ExtraBold.otf'}[w], n)
W, H, GOLD = 1200, 630, (255, 210, 122)
def cover(im, w, h):
    r = max(w / im.width, h / im.height); im = im.resize((round(im.width * r) + 1, round(im.height * r) + 1), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2; return im.crop((x, y, x + w, y + h))
def wrap(d, text, f, maxw):
    words, lines, cur = text.split(), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if d.textlength(t, font=f) <= maxw or not cur: cur = t
        else: lines.append(cur); cur = w
    return lines + [cur]
def card(c):
    src = DOCS / c['photo'] if c.get('photo') else DOCS / 'og.jpg'
    if not src.exists(): src = DOCS / 'og.jpg'
    ph = Image.open(src).convert('RGB')
    bg = cover(ph, W, H).filter(ImageFilter.GaussianBlur(28)).point(lambda v: v * .45)       # blurred backdrop
    im = bg.copy(); fg = ph.copy(); fg.thumbnail((700, H)); fx = W - fg.width
    if fg.width < 640: fx = W - fg.width - 30
    im.paste(fg, (fx, (H - fg.height) // 2))
    shade = Image.new('L', (W, H)); sd = ImageDraw.Draw(shade)
    for x in range(W): sd.line([(x, 0), (x, H)], fill=int(250 * max(0, min(1, (760 - x) / 420)) ** 1.1))
    im = Image.composite(Image.new('RGB', (W, H), (7, 11, 28)), im, shade)
    d = ImageDraw.Draw(im)
    d.text((64, 58), 'MIDNIGHT SATELLITE  ·  SPACE EXPLORER', font=font('s', 22), fill=GOLD)
    size = 92
    while True:
        f = font('b', size); lines = wrap(d, c['name'], f, 620)
        if (len(lines) <= 2 and all(d.textlength(l, font=f) <= 640 for l in lines)) or size <= 48: break
        size -= 4
    y = 150 if len(lines) == 1 else 120
    for l in lines: d.text((60, y), l, font=f, fill=(244, 246, 255)); y += int(size * 1.08)
    kind = c['kind'][:1].upper() + c['kind'][1:]; fk = font('x', 26); tw = d.textlength(kind, font=fk)
    y += 22; d.rounded_rectangle((62, y, 62 + tw + 36, y + 46), 23, fill=GOLD); d.text((80, y + 8), kind, font=fk, fill=(36, 26, 0))
    tag = 'Faits · photos · quiz · 3D en direct, gratuit' if c['fr'] else 'Facts · photos · quiz · live 3D, free'
    d.text((64, H - 108), tag, font=font('s', 26), fill=(207, 214, 245))
    d.text((64, H - 66), 'midnightsatellite.space', font=font('b', 26), fill=GOLD)
    out = DOCS / c['out']; out.parent.mkdir(parents=True, exist_ok=True); im.save(out, quality=78, optimize=True, progressive=True)
cards = json.load(open(ROOT / 'scripts' / 'og_cards.json')); n = 0
for c in cards:
    if '--all' in sys.argv or not (DOCS / c['out']).exists(): card(c); n += 1
print(f'{n} share pictures made, {len(cards)} in all')
