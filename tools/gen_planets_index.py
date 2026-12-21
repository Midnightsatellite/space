"""Builds docs/planets/index.html and docs/planets/fr/index.html: a fun, animated picker of spinning worlds."""
import pathlib
D = pathlib.Path('/home/claude/space/docs/planets')
W = [  # key, EN, FR, texture (tex/mini) or CSS colours, spin seconds, fact EN, fact FR, group
 ('sun','Sun','Soleil','sun',60,'Our star: 109 Earths would fit across it','Notre étoile : 109 Terres côte à côte','star'),
 ('mercury','Mercury','Mercure','mercury',40,'The smallest planet, closest to the Sun','La plus petite planète, la plus proche du Soleil','planet'),
 ('venus','Venus','Vénus','venus',50,'The hottest planet, about 465 °C','La planète la plus chaude, environ 465 °C','planet'),
 ('earth','Earth','Terre','earth-day',24,'Our home, the only world known to have life','Notre maison, le seul monde où l’on connaît la vie','planet'),
 ('mars','Mars','Mars','mars',26,'The red planet, with the tallest volcano','La planète rouge, avec le plus haut volcan','planet'),
 ('jupiter','Jupiter','Jupiter','jupiter',12,'The biggest planet; its red spot is a giant storm','La plus grosse planète ; sa tache rouge est une tempête géante','planet'),
 ('saturn','Saturn','Saturne','saturn',14,'Its rings are made mostly of ice','Ses anneaux sont faits surtout de glace','planet'),
 ('uranus','Uranus','Uranus','uranus',20,'It rolls around the Sun on its side','Elle tourne autour du Soleil couchée sur le côté','planet'),
 ('neptune','Neptune','Neptune','neptune',18,'The fastest winds in the Solar System','Les vents les plus rapides du Système solaire','planet'),
 ('moon','Moon','Lune','moon',45,'About 384,000 km from Earth','À environ 384 000 km de la Terre','moon'),
 ('io','Io','Io','io',30,'The most volcanic world we know','Le monde le plus volcanique que l’on connaisse','moon'),
 ('europa','Europa','Europe','europa',34,'A hidden ocean under its ice','Un océan caché sous sa glace','moon'),
 ('ganymede','Ganymede','Ganymède','ganymede',38,'The biggest moon, larger than Mercury','La plus grosse lune, plus grande que Mercure','moon'),
 ('callisto','Callisto','Callisto','callisto',42,'One of the most cratered worlds','L’un des mondes les plus cratérisés','moon'),
 ('mimas','Mimas','Mimas','mimas',36,'One huge crater covers a third of its width','Un cratère géant couvre un tiers de sa largeur','moon'),
 ('enceladus','Enceladus','Encelade','enceladus',32,'Geysers spray ice into space','Des geysers projettent de la glace dans l’espace','moon'),
 ('titan','Titan','Titan',('#e9a24f','#b8661f','#7a3c10'),40,'Thick orange air and lakes of methane','Un air orange épais et des lacs de méthane','moon'),
 ('miranda','Miranda','Miranda','miranda',34,'Cliffs about 20 km high','Des falaises d’environ 20 km de haut','moon'),
 ('triton','Triton','Triton',('#f0d9cc','#c9a693','#8a6a5c'),36,'It orbits Neptune backwards','Il tourne autour de Neptune à l’envers','moon'),
 ('ceres','Ceres','Cérès',('#a8a39b','#6d6a65','#3e3c39'),40,'The biggest object in the asteroid belt','Le plus gros objet de la ceinture d’astéroïdes','dwarf'),
 ('pluto','Pluto','Pluton','pluto',40,'A heart-shaped plain of ice','Une plaine de glace en forme de cœur','dwarf'),
]
G = {'star': ('☀️ Our star', '☀️ Notre étoile'), 'planet': ('🪐 The 8 planets', '🪐 Les 8 planètes'),
     'moon': ('🌙 Moons', '🌙 Les lunes'), 'dwarf': ('🧊 Dwarf planets', '🧊 Les planètes naines')}

def page(fr):
    up = '../../' if fr else '../'
    tex = up + 'tex/mini/'
    def globe(w):
        k, en, f, t, sp = w[:5]
        if isinstance(t, tuple):
            a, b, c = t
            st = f"--bg:radial-gradient(circle at 35% 35%,{a},{b} 55%,{c});--sp:{sp}s"
            return f'<span class="globe flat {k}" style="{st}"></span>'
        return f'<span class="globe {k}" style="--tx:url({tex}{t}.jpg);--sp:{sp}s"></span>'
    out = []
    for g, (ge, gf) in G.items():
        tiles = ''.join(
            f'<a class="w {w[7]}" href="{w[0]}.html"><span class="orb">{globe(w)}{"<span class=ring></span>" if w[0]=="saturn" else ""}</span>'
            f'<b>{w[2] if fr else w[1]}</b><small>{w[6] if fr else w[5]}</small></a>' for w in W if w[7] == g)
        out.append(f'<h2>{gf if fr else ge}</h2><div class="grid">{tiles}</div>')
    L = (lambda e, f_: f_ if fr else e)
    canon = 'https://midnightsatellite.space/space/planets/' + ('fr/' if fr else '')
    return f'''<!DOCTYPE html><html lang="{'fr' if fr else 'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{L("Planets and moons in 3D: what's inside – Space Explorer","Planètes et lunes en 3D : ce qu’il y a à l’intérieur – Space Explorer")}</title>
<meta name="description" content="{L("The Sun, the planets and their moons in 3D, free: open them up to see their layers, from the core to the surface.","Le Soleil, les planètes et leurs lunes en 3D, gratuit : ouvrez-les pour voir leurs couches, du noyau à la surface.")}">
<link rel="canonical" href="{canon}"><link rel="alternate" hreflang="en" href="https://midnightsatellite.space/space/planets/"><link rel="alternate" hreflang="fr" href="https://midnightsatellite.space/space/planets/fr/">
<meta property="og:image" content="https://midnightsatellite.space/space/og.jpg"><link rel="icon" href="{up}icon-192.png"><meta name="theme-color" content="#05060f">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=IBM+Plex+Sans:wght@400;500;600&display=swap">
<style>
:root{{--ink:#eef1ff;--mut:#a9b1d6;--gold:#ffd27a;--line:rgba(255,255,255,.12)}}
*{{box-sizing:border-box}}
body{{margin:0;color:var(--ink);font:16px/1.5 'IBM Plex Sans',system-ui,sans-serif;background:#05060f;min-height:100vh}}
body::before{{content:"";position:fixed;inset:0;z-index:-1;background:
 radial-gradient(1px 1px at 10% 20%,#fff,transparent),radial-gradient(1px 1px at 30% 80%,#fff,transparent),radial-gradient(1.5px 1.5px at 55% 35%,#ffe9b0,transparent),
 radial-gradient(1px 1px at 75% 60%,#cfe0ff,transparent),radial-gradient(1px 1px at 90% 15%,#fff,transparent),radial-gradient(1.5px 1.5px at 20% 55%,#fff,transparent),
 radial-gradient(1px 1px at 65% 90%,#fff,transparent),radial-gradient(1px 1px at 45% 10%,#cfe0ff,transparent),radial-gradient(900px 500px at 80% -10%,#1c2960,transparent);
 background-size:400px 400px,400px 400px,400px 400px,400px 400px,400px 400px,400px 400px,400px 400px,400px 400px,auto;animation:drift 120s linear infinite}}
@keyframes drift{{to{{background-position:0 400px,0 400px,0 400px,0 400px,0 400px,0 400px,0 400px,0 400px,0 0}}}}
.wrap{{max-width:1060px;margin:0 auto;padding:18px 20px 60px}}
header{{display:flex;justify-content:space-between;align-items:center;gap:12px}}
header a{{color:var(--ink);text-decoration:none;font-weight:600}}
h1{{font:700 clamp(32px,5.5vw,52px)/1.08 'Space Grotesk',sans-serif;margin:26px 0 10px}}
.lead{{font-size:19px;color:var(--mut);max-width:36em;margin:0 0 8px}}
h2{{font:700 24px 'Space Grotesk',sans-serif;margin:38px 0 14px}}
.grid{{display:grid;gap:14px;grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}}
a.w{{display:flex;flex-direction:column;align-items:center;text-align:center;text-decoration:none;color:var(--ink);background:rgba(255,255,255,.04);border:1px solid var(--line);border-radius:22px;padding:18px 12px 16px;transition:transform .25s,background .25s,border-color .25s}}
a.w:hover{{transform:translateY(-4px);background:rgba(255,255,255,.08);border-color:rgba(255,210,122,.45)}}
a.w b{{font:700 19px 'Space Grotesk',sans-serif;margin-top:12px}}
a.w small{{color:var(--mut);font-size:13.5px;line-height:1.35;margin-top:4px}}
.orb{{position:relative;width:110px;height:110px;display:grid;place-items:center}}
.globe{{--s:96px;width:var(--s);height:var(--s);border-radius:50%;display:block;background:var(--tx) 0 0/auto 100% repeat-x;
 box-shadow:inset -18px -10px 30px rgba(0,0,0,.85),inset 5px 4px 14px rgba(255,255,255,.18),0 0 22px rgba(140,170,255,.18);transition:transform .3s}}
.globe.flat{{background:var(--bg);background-size:100% 100%}}
.star .globe{{box-shadow:inset -6px -4px 18px rgba(160,50,0,.5),0 0 40px rgba(255,170,60,.75),0 0 90px rgba(255,140,40,.35)}}
.moon .globe,.dwarf .globe{{--s:78px}}
a.w:hover .globe{{transform:scale(1.1)}}
.ring{{position:absolute;left:50%;top:50%;width:150px;height:40px;margin:-20px 0 0 -75px;border-radius:50%;border:7px solid rgba(226,205,160,.75);
 box-shadow:0 0 0 3px rgba(180,160,120,.35);transform:rotate(-18deg);clip-path:polygon(0 0,100% 0,100% 52%,0 52%,0 100%,100% 100%,100% 0);pointer-events:none}}
.ring{{clip-path:none;-webkit-mask:linear-gradient(#000 0 0);}}
.saturn .orb::before{{content:"";position:absolute;left:50%;top:50%;width:150px;height:40px;margin:-20px 0 0 -75px;border-radius:50%;border:7px solid rgba(226,205,160,.55);transform:rotate(-18deg);z-index:0}}
.saturn .globe{{position:relative;z-index:1}}
.saturn .ring{{z-index:2;border-color:transparent;border-bottom-color:rgba(236,215,170,.95);box-shadow:none}}
@media (prefers-reduced-motion:no-preference){{
 .globe{{animation:spin var(--sp,30s) linear infinite}}
 .globe.flat{{animation:wob 8s ease-in-out infinite}}
 .star .globe{{animation:spin var(--sp) linear infinite,pulse 3s ease-in-out infinite}}
 a.w:hover .globe{{animation-duration:calc(var(--sp,30s) / 4),3s}}
}}
@keyframes spin{{to{{background-position-x:calc(var(--s) * -2)}}}}
@keyframes wob{{50%{{transform:rotate(8deg) scale(1.02)}}}}
@keyframes pulse{{50%{{box-shadow:inset -6px -4px 18px rgba(160,50,0,.5),0 0 55px rgba(255,170,60,.9),0 0 120px rgba(255,140,40,.45)}}}}
.go{{display:inline-block;margin:34px 0 10px;padding:15px 26px;border-radius:999px;background:var(--gold);color:#241a00;font:700 18px 'Space Grotesk',sans-serif;text-decoration:none}}
footer{{color:var(--mut);font-size:14px;margin-top:20px}}
.mslogo{{display:inline-block}}@media (prefers-reduced-motion:no-preference){{.mslogo{{animation:msbob 3.2s ease-in-out infinite}}.msblink{{animation:msbl 1.2s steps(2) infinite}}}}@keyframes msbob{{0%,100%{{transform:translateY(0) rotate(-6deg)}}50%{{transform:translateY(-4px) rotate(6deg)}}}}@keyframes msbl{{50%{{opacity:.15}}}}
.mslang{{display:inline-flex;align-items:center;gap:7px;font-size:14px;white-space:nowrap;margin-left:auto}}.mslang a,.mslang button{{color:#ffd27a;text-decoration:none;background:none;border:0;padding:4px 0;font:inherit;cursor:pointer}}.mslang a:hover,.mslang button:hover{{text-decoration:underline}}.mslang span{{color:#7f89a8}}html[lang=en] .mslang [lang=en],html[lang=fr] .mslang [lang=fr]{{color:#fff;font-weight:700;pointer-events:none;text-decoration:none}}</style>
<script data-goatcounter="https://midnightsatellite.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>
</head><body><div class="wrap">
<header><a href="https://midnightsatellite.space/{'explorateur' if fr else 'explorer'}/">🌙 Midnight Satellite<svg class="mslogo" viewBox="0 0 140 90" aria-hidden="true" style="width:46px;height:30px;vertical-align:middle;margin-left:8px;overflow:visible"><rect x="4" y="30" width="38" height="26" rx="3" fill="#3a5bd9" stroke="#9cc0ff" stroke-width="3"/><path d="M17 30v26M30 30v26M4 43h38" stroke="#9cc0ff" stroke-width="2"/><rect x="98" y="30" width="38" height="26" rx="3" fill="#3a5bd9" stroke="#9cc0ff" stroke-width="3"/><path d="M111 30v26M124 30v26M98 43h38" stroke="#9cc0ff" stroke-width="2"/><rect x="42" y="40" width="10" height="6" fill="#cfd6ef"/><rect x="88" y="40" width="10" height="6" fill="#cfd6ef"/><rect x="50" y="22" width="40" height="44" rx="12" fill="#ffd66b" stroke="#fff3c4" stroke-width="2"/><circle cx="62" cy="40" r="4.5" fill="#1a1530"/><circle cx="78" cy="40" r="4.5" fill="#1a1530"/><path d="M62 51q8 7 16 0" stroke="#1a1530" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M70 22V8" stroke="#cfd6ef" stroke-width="3" stroke-linecap="round"/><circle class="msblink" cx="70" cy="7" r="5.5" fill="#ff6b6b"/></svg></a><nav class="mslang" aria-label="Language / Langue"><a href="{'../' if fr else './'}" hreflang="en" lang="en">English</a><span aria-hidden="true">-</span><a href="{'./' if fr else 'fr/'}" hreflang="fr" lang="fr">Français</a></nav></header>
<h1>{L('Planets and moons in 3D','Planètes et lunes en 3D')}</h1>
<p class="lead">{L('Pick a world: each one spins here, and its page shows what is inside, from the core to the surface.','Choisis un monde : chacun tourne ici, et sa page montre ce qu’il y a à l’intérieur, du noyau à la surface.')}</p>
{''.join(out)}
<a class="go" href="{up}?{'lang=fr&' if fr else ''}ref=planets-index">🚀 {L('Fly there in Space Explorer','Y aller dans Space Explorer')}</a>
<footer>{L('Planet maps: Solar System Scope (CC BY 4.0)','Cartes des planètes : Solar System Scope (CC BY 4.0)')} · © Midnight Satellite</footer>
</div></body></html>'''

(D / 'index.html').write_text(page(False), encoding='utf-8')
(D / 'fr' / 'index.html').write_text(page(True), encoding='utf-8')
print('ok')
