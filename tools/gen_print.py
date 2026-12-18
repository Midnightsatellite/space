#!/usr/bin/env python3
"""Printable A4 activity sheets (EN + FR) with a QR code back to the site -> space/docs/print/*.pdf (+ preview PNGs).
Run: python3 gen_print.py"""
import json, os, io, base64, html
import qrcode, qrcode.image.svg
from playwright.sync_api import sync_playwright

OUT = '/home/claude/space/docs/print'; os.makedirs(OUT, exist_ok=True)
SITE = 'https://midnightsatellite.space'
E = lambda s: html.escape(str(s), quote=True)
L = json.load(open(os.path.join(os.path.dirname(__file__), 'lessons.json')))

def qr(url):
    img = qrcode.make(url, image_factory=qrcode.image.svg.SvgPathImage, box_size=10, border=1)
    b = io.BytesIO(); img.save(b); return 'data:image/svg+xml;base64,' + base64.b64encode(b.getvalue()).decode()

BASE_CSS = """
@page{size:A4;margin:0}*{box-sizing:border-box}html,body{margin:0}
body{font-family:'Comic Neue','Trebuchet MS',Arial,sans-serif;color:#111}
.page{width:210mm;height:297mm;padding:12mm 13mm 10mm;position:relative;overflow:hidden;page-break-after:always}
h1{font:900 30px/1.1 'Trebuchet MS',Arial,sans-serif;margin:0 0 2mm;letter-spacing:-.3px}.sub{font-size:14px;margin:0 0 5mm;color:#333}
.foot{position:absolute;left:13mm;right:13mm;bottom:8mm;display:flex;align-items:center;gap:4mm;border-top:1.5px dashed #999;padding-top:3mm;font-size:11.5px;color:#333}
.foot img{width:20mm;height:20mm}.foot b{font-size:13px;color:#000}
.name{border-bottom:1.5px solid #000;display:inline-block;width:70mm;height:7mm;vertical-align:bottom}
"""

def foot(lang, url):
    t = ('Free from <b>midnightsatellite.space</b> · Space Explorer: fly through the real Solar System in 3D, 14 short space lessons, games. No ads, no account.<br>Scan the code to explore this sheet in 3D!'
         if lang == 'en' else
         'Gratuit sur <b>midnightsatellite.space</b> · Space Explorer : le vrai Système solaire en 3D, 14 petites leçons, des jeux. Sans pub, sans compte.<br>Scanne le code pour explorer cette fiche en 3D !')
    return f'<div class="foot"><img src="{qr(url)}" alt=""><div>{t}</div></div>'

# ---------- 1. Planet Passport ----------
PLANETS = [
 ('Mercury', 'Mercure', '#b5b0a6', 'Smallest planet. A year lasts only 88 days.', 'La plus petite planète. Une année dure seulement 88 jours.'),
 ('Venus', 'Vénus', '#e8c57a', 'Hottest planet: about 465 °C, hot enough to melt lead.', 'La planète la plus chaude : environ 465 °C, de quoi fondre du plomb.'),
 ('Earth', 'Terre', '#4f8fe0', 'The only world we know with life and liquid oceans.', 'Le seul monde connu avec de la vie et des océans liquides.'),
 ('Mars', 'Mars', '#d4643c', 'Home of Olympus Mons, the biggest volcano we know.', 'Elle a Olympus Mons, le plus grand volcan connu.'),
 ('Jupiter', 'Jupiter', '#d9a97a', 'So big that all the other planets could fit inside it.', 'Si grande que toutes les autres planètes tiendraient dedans.'),
 ('Saturn', 'Saturne', '#e6cf8f', 'Its rings are billions of pieces of ice.', 'Ses anneaux sont des milliards de morceaux de glace.'),
 ('Uranus', 'Uranus', '#9fdde6', 'It spins on its side, like a rolling ball.', 'Elle tourne couchée, comme une balle qui roule.'),
 ('Neptune', 'Neptune', '#4a6fe0', 'The windiest planet: winds over 2,000 km/h.', 'La planète la plus venteuse : des vents de plus de 2 000 km/h.'),
]
def passport(lang):
    F = lang == 'fr'
    cells = ''
    for en, fr, col, fen, ffr in PLANETS:
        ring = '<ellipse cx="30" cy="30" rx="29" ry="8" fill="none" stroke="#8a7a50" stroke-width="2.5" transform="rotate(-18 30 30)"/>' if en == 'Saturn' else ''
        cells += f"""<div class="pp"><svg viewBox="0 0 60 60" width="17mm" height="17mm"><circle cx="30" cy="30" r="19" fill="{col}" stroke="#222" stroke-width="1.5"/>{ring}</svg>
<div class="pt"><b>{E(fr if F else en)}</b><p>{E(ffr if F else fen)}</p><p class="ln">{'Ce que je retiens :' if F else 'My own fact:'} ____________________</p></div><div class="stamp">{'TAMPON' if F else 'STAMP'}</div></div>"""
    return f"""<div class="page"><style>.pp{{display:flex;gap:4mm;align-items:center;border:2px solid #222;border-radius:5mm;padding:1.6mm 4mm;margin-bottom:2.2mm}}.pt{{flex:1}}.pt b{{font-size:16px}}.pt p{{margin:.6mm 0 0;font-size:12.5px}}.pt .ln{{color:#555}}
.stamp{{width:19mm;height:19mm;border:2px dashed #999;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:10px;color:#aaa;letter-spacing:.1em}}</style>
<h1>🛂 {'Passeport des planètes' if F else 'Planet Passport'}</h1>
<p class="sub">{'Explorateur ou exploratrice' if F else 'Space explorer'}: <span class="name"></span> &nbsp; {'Âge' if F else 'Age'}: <span class="name" style="width:16mm"></span><br>
{'Visite chaque planète dans Space Explorer (ou un livre !), écris un fait à toi, puis colle une gommette ou dessine un tampon.' if F else 'Visit each planet in Space Explorer (or a book!), write your own fact, then add a sticker or draw a stamp.'}</p>
{cells}{foot(lang, f"{SITE}/space/?lang={lang}&ref=print-passport")}</div>"""

# ---------- 2. Quiz cards (12, from the lessons) ----------
def quiz(lang):
    F = lang == 'fr'; cards = []
    for lid in L[lang]['order']:
        k = L[lang]['L'][lid]['k'] or {}
        for q, opts, a in (k.get('q') or [])[:1]: cards.append((q, opts, a))
    cards = cards[:12]
    cell = ''.join(f"""<div class="qc"><div class="n">{i + 1}</div><p class="q">{E(q)}</p>{''.join(f'<p class="o">○ {E(o)}</p>' for o in opts)}<p class="ans">{'Réponse' if F else 'Answer'}: {E(opts[a])}</p></div>""" for i, (q, opts, a) in enumerate(cards))
    return f"""<div class="page"><style>.g{{display:grid;grid-template-columns:1fr 1fr 1fr;gap:0;border:1.5px dashed #888}}.qc{{border:1.5px dashed #888;height:57mm;padding:3mm 3.5mm;position:relative}}
.n{{position:absolute;right:3mm;top:2mm;width:7mm;height:7mm;border-radius:50%;background:#ffd66b;text-align:center;font:900 13px/7mm Arial}}.q{{font-weight:800;font-size:12.5px;margin:0 8mm 2mm 0}}.o{{font-size:12px;margin:1mm 0}}
.ans{{position:absolute;left:3.5mm;right:3.5mm;bottom:2mm;font-size:10px;color:#555;transform:rotate(180deg);text-align:center;border-top:1px dotted #bbb;padding-top:1mm}}</style>
<h1>🃏 {'Cartes quiz de l’espace' if F else 'Space quiz cards'}</h1><p class="sub">{'Découpe les 12 cartes. Lis la question, choisis une réponse… la bonne est écrite à l’envers en bas ! ✂️' if F else 'Cut out the 12 cards. Read the question, pick an answer… the right one is written upside down at the bottom! ✂️'}</p>
<div class="g">{cell}</div>{foot(lang, f"{SITE}/space/learn/{'fr/' if F else ''}?ref=print-quiz")}</div>"""

# ---------- 3. Colouring page (original line art) ----------
def colouring(lang):
    F = lang == 'fr'
    stars = ''.join(f'<path d="M{x} {y-6} L{x+1.8} {y-1.8} L{x+6} {y} L{x+1.8} {y+1.8} L{x} {y+6} L{x-1.8} {y+1.8} L{x-6} {y} L{x-1.8} {y-1.8} Z"/>' for x, y in [(40,40),(170,30),(300,60),(640,40),(690,200),(330,760),(620,790),(380,640),(250,230),(700,580),(470,700),(240,480)])
    art = f"""<svg viewBox="0 0 720 820" width="184mm" fill="none" stroke="#111" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round">
<g stroke-width="2.5">{stars}</g>
<circle cx="-60" cy="410" r="230"/><path d="M185 410h34M176 300l28-12M176 520l28 12M140 205l20-24M140 615l20 24M95 130l10-28M95 690l10 28"/>
<path d="M-20 330c30 10 40 40 30 70M-40 470c25-5 45 10 50 35"/>
<circle cx="250" cy="330" r="15"/><path d="M243 326l4 3M254 336l3-2"/>
<circle cx="305" cy="470" r="26"/><path d="M288 462c10 6 24 6 34 0"/>
<circle cx="380" cy="330" r="30"/><path d="M362 318c8 6 18 2 22-6M372 340c8 4 18 2 24-6M388 320c4 4 4 10 0 14"/><circle cx="425" cy="285" r="9"/>
<circle cx="440" cy="470" r="22"/><circle cx="430" cy="463" r="4"/><circle cx="449" cy="478" r="3"/><circle cx="436" cy="482" r="2"/>
<circle cx="560" cy="330" r="70"/><path d="M494 305c44 9 88 9 132 0M492 333c45 9 90 9 136 0M498 360c40 8 84 8 124 0"/><ellipse cx="585" cy="352" rx="15" ry="8"/>
<circle cx="540" cy="560" r="48"/><ellipse cx="540" cy="560" rx="92" ry="22" transform="rotate(-15 540 560)"/><path d="M500 548c26 6 54 6 80 0"/>
<circle cx="655" cy="470" r="30"/><path d="M655 432v76"/>
<circle cx="650" cy="680" r="30"/><path d="M630 670c12 6 26 6 40 0"/>
<g transform="translate(200 640) rotate(-35)"><path d="M0 -75 C22 -50 27 -12 25 38 L-25 38 C-27 -12 -22 -50 0 -75Z"/><circle cx="0" cy="-20" r="11"/><path d="M-25 12 L-44 45 L-25 38M25 12 L44 45 L25 38M-15 38 C-10 66 10 66 15 38"/></g>
<g transform="translate(430 120)"><path d="M-50 0h100M-24 0v-16h48v16"/><rect x="-14" y="-30" width="28" height="14" rx="3"/><path d="M-70 -12h-44v24h44zM70 -12h44v24h-44zM-92 -12v24M92 -12v24"/></g>
<g transform="translate(110 760)"><circle r="34"/><path d="M-12 -10a5 5 0 1 0 0.1 0M10 8a7 7 0 1 0 0.1 0M-8 16a4 4 0 1 0 0.1 0"/></g>
</svg>"""
    names = 'Soleil · Mercure · Vénus · Terre · Mars · Jupiter · Saturne · Uranus · Neptune · fusée · station spatiale · Lune' if F else 'Sun · Mercury · Venus · Earth · Mars · Jupiter · Saturn · Uranus · Neptune · rocket · space station · Moon'
    return f"""<div class="page"><h1>🖍️ {'Colorie le Système solaire !' if F else 'Colour the Solar System!'}</h1>
<p class="sub">{'Trouve et colorie' if F else 'Find and colour'}: {names}. {'Astuce : Mars est rouge, Neptune est bleu foncé, Jupiter a des bandes orange.' if F else 'Tip: Mars is red, Neptune is deep blue, Jupiter has orange stripes.'}</p>
<div style="display:flex;justify-content:center;margin-top:2mm">{art}</div>{foot(lang, f"{SITE}/space/?lang={lang}&ref=print-colouring")}</div>"""

# ---------- 4. Moon diary ----------
def moon(lang):
    F = lang == 'fr'
    boxes = ''.join(f'<div class="d"><span>{i}</span><div class="c"></div></div>' for i in range(1, 31))
    return f"""<div class="page"><style>.g{{display:grid;grid-template-columns:repeat(6,1fr);gap:3mm}}.d{{border:1.5px solid #222;border-radius:3mm;height:36mm;padding:2mm;position:relative}}.d span{{font-weight:900;font-size:13px}}
.c{{width:22mm;height:22mm;border:1.5px dashed #888;border-radius:50%;margin:1mm auto 0}}</style>
<h1>🌙 {'Mon journal de la Lune' if F else 'My Moon diary'}</h1>
<p class="sub">{'Chaque soir, regarde la Lune et colorie en noir la partie que tu NE vois PAS. Pas de Lune (nuages ou pas encore levée) ? Écris un ✗.' if F else 'Each evening, look at the Moon and shade in the part you can NOT see. No Moon (clouds, or not up yet)? Put a ✗.'}<br>
{'Mois' if F else 'Month'}: <span class="name" style="width:45mm"></span> &nbsp; {'Nom' if F else 'Name'}: <span class="name" style="width:60mm"></span></p>
<div class="g">{boxes}</div>
<p style="font-size:13px;margin:4mm 0 0">{'Au bout du mois : combien de jours entre deux pleines Lunes ? (Réponse : environ 29,5 !)' if F else 'At the end of the month: how many days from one full Moon to the next? (Answer: about 29.5!)'}</p>
{foot(lang, f"{SITE}/space/sky.html?lang={lang}&ref=print-moon")}</div>"""

SHEETS = {'planet-passport': passport, 'quiz-cards': quiz, 'colouring-solar-system': colouring, 'moon-diary': moon}
FR_NAMES = {'planet-passport': 'passeport-des-planetes', 'quiz-cards': 'cartes-quiz', 'colouring-solar-system': 'coloriage-systeme-solaire', 'moon-diary': 'journal-de-la-lune'}

if __name__ == '__main__':
    with sync_playwright() as p:
        b = p.chromium.launch()
        for key, fn in SHEETS.items():
            for lang in ('en', 'fr'):
                name = key if lang == 'en' else FR_NAMES[key]
                pg = b.new_page()
                pg.set_content(f'<!DOCTYPE html><html lang="{lang}"><head><meta charset="utf-8"><style>{BASE_CSS}</style></head><body>{fn(lang)}</body></html>')
                pg.wait_for_timeout(200)
                pg.pdf(path=f'{OUT}/{name}.pdf', format='A4', print_background=True, margin={'top': '0', 'bottom': '0', 'left': '0', 'right': '0'})
                pg.set_viewport_size({'width': 794, 'height': 1123}); pg.screenshot(path=f'{OUT}/{name}.png', clip={'x': 0, 'y': 0, 'width': 794, 'height': 1123})
                pg.close(); print(name)
        b.close()
