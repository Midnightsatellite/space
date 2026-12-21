#!/usr/bin/env python3
"""Builds one Google-friendly page per lesson, in English and French, into space/docs/learn/.
Data: lessons.json (pulled from explain.html) + seo.py (question, short answer, description).
Run again whenever a lesson changes:  python3 gen_learn.py"""
import json, html, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from seo import SEO

SITE = 'https://midnightsatellite.space'
DOCS = '/home/claude/space/docs'
D = json.load(open(os.path.join(os.path.dirname(__file__), 'lessons.json')))
ORDER = D['en']['order']
E = lambda s: html.escape(str(s or ''), quote=True)

UI = {
 'en': dict(home='Space Explorer', crumb='How space works', short='The short answer', lesson='The lesson', play='▶ Play the interactive lesson',
            fly='🚀 Fly there in 3D', watch='Watch', facts='Good to know', tryit='Try it at home', quiz='Quick quiz', right='✅ Right!', wrong='Not quite: try the other one',
            real='The real thing', credit='Credit', more='More questions about space', all='All 14 lessons', free='Free · no ads · no account · works on phones',
            app='Explore the whole Solar System in 3D, live', open='Open Space Explorer', terms='Terms & refunds', privacy='Privacy', parents='For families',
            sky="Tonight's sky", lang_other='Français', prev='Previous', next='Next', ytsub='New space Shorts every week on YouTube', ytbtn='▶ Subscribe', short_tag='Watch the Short', short_go='▶ Watch on YouTube'),
 'fr': dict(home='Space Explorer', crumb="Comment marche l'espace", short='La réponse courte', lesson='La leçon', play='▶ Lancer la leçon interactive',
            fly='🚀 Y aller en 3D', watch='Regarder', facts='Bon à savoir', tryit='À essayer chez soi', quiz='Petit quiz', right='✅ Bravo !', wrong="Pas tout à fait : essaie l'autre",
            real='En vrai', credit='Crédit', more="D'autres questions sur l'espace", all='Les 14 leçons', free='Gratuit · sans pub · sans compte · marche sur téléphone',
            app='Explorez tout le Système solaire en 3D, en direct', open='Ouvrir Space Explorer', terms='Conditions et remboursements', privacy='Confidentialité', parents='Pour les familles',
            sky='Le ciel de ce soir', lang_other='English', prev='Précédent', next='Suivant', ytsub="De nouveaux Shorts sur l'espace chaque semaine sur YouTube", ytbtn="▶ S'abonner", short_tag='Voir le Short', short_go='▶ Voir sur YouTube'),
}

# Matching YouTube Shorts (thumbnail link, no embed/cookies). Keep adding as new Shorts come out.
SHORTS = {
 'inside': {'en': ('LjBH836srOA', "What's inside Jupiter? We cut it open 🪐"), 'fr': ('gc4CceTf3Ms', "Qu'y a-t-il dans Jupiter ? On l'a ouverte 🪐")},
 'seasons': {'fr': ('G5O5pdgQBaM', "La Terre est au plus près du Soleil en janvier… alors pourquoi c'est l'hiver ?")},
 'moon': {'en': ('1imeJvJg70o', 'Christmas Eve Supermoon 2026 🌕 Closest Since 2018!'), 'fr': ('f2J3kd8jJXk', 'Super Lune de Noël 2026 🌕 La plus proche depuis 2018 !')},
 'rings': {'en': ('Ic_wkzjGEK0', 'One Fact: Saturn Would Float in Water 🪐')},
 'stars': {'en': ('Thjb4iSJzHQ', 'From Pluto to the biggest star in 60 seconds 🤯'), 'fr': ('oKKLJhIowQ8', "De Pluton à la plus grande étoile en 60 secondes 🤯")},
 'lightyear': {'en': ('F8Jgv31Ezlw', 'A 30-second tour of the universe, live 🌌'), 'fr': ('OZTn-Yl4NdA', "Le tour de l'univers en 30 secondes, en direct 🌌")},
 'orbit': {'en': ('AGYdJ5CMWJg', 'A spacecraft is about to skim past Earth 🌍🚀')},
 'hole': {'en': ('NwuFetxzt1w', 'How space works, in 40 seconds')},
}
EMOJI = {'seasons': '🌍', 'moon': '🌓', 'stars': '⭐', 'hole': '🕳️', 'inside': '🥚', 'volcano': '🌋', 'quake': '〰️', 'moons': '🌙', 'eclipse': '🌑',
         'comet': '☄️', 'rings': '🪐', 'lightyear': '💡', 'exoplanet': '🔭', 'orbit': '🛰️'}

CSS = """.mslang{display:inline-flex;align-items:center;gap:7px;font-size:14px;white-space:nowrap;margin-left:auto}.mslang a,.mslang button{color:#ffd27a;text-decoration:none;background:none;border:0;padding:4px 0;font:inherit;cursor:pointer}.mslang a:hover,.mslang button:hover{text-decoration:underline}.mslang span{color:#7f89a8}html[lang=en] .mslang [lang=en],html[lang=fr] .mslang [lang=fr]{color:#fff;font-weight:700;pointer-events:none;text-decoration:none}
:root{--bg:#070a18;--card:rgba(255,255,255,.05);--line:rgba(255,255,255,.12);--txt:#e8ecff;--mut:#aab3d9;--gold:#ffd66b;--blue:#7cc4ff}
*{box-sizing:border-box}body{margin:0;background:radial-gradient(1200px 700px at 70% -10%,#1d2156 0,#070a18 60%) fixed,#070a18;color:var(--txt);font:17px/1.65 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}
a{color:var(--gold)}main{max-width:780px;margin:0 auto;padding:18px 18px 60px}
.msbrand{font:700 17px 'Space Grotesk',system-ui,sans-serif;color:#fff!important;text-decoration:none;white-space:nowrap}.mslogo{display:inline-block}@media (prefers-reduced-motion:no-preference){.mslogo{animation:msbob 3.2s ease-in-out infinite}.msblink{animation:msbl 1.2s steps(2) infinite}}@keyframes msbob{0%,100%{transform:translateY(0) rotate(-6deg)}50%{transform:translateY(-4px) rotate(6deg)}}@keyframes msbl{50%{opacity:.15}}.top{display:flex;align-items:center;gap:10px 16px;font-size:14px;color:var(--mut);flex-wrap:wrap}.top a{color:var(--mut);text-decoration:none}.top .lg{margin-left:auto;border:1px solid var(--line);border-radius:99px;padding:4px 12px}
h1{font:800 clamp(30px,6vw,44px)/1.12 'Space Grotesk',system-ui,sans-serif;margin:18px 0 12px;letter-spacing:-.5px}
.ans{background:linear-gradient(135deg,rgba(255,214,107,.14),rgba(124,196,255,.08));border:1px solid rgba(255,214,107,.35);border-radius:18px;padding:16px 18px;margin:14px 0 18px}
.tag{display:inline-block;font:700 12px system-ui;letter-spacing:.08em;text-transform:uppercase;color:var(--gold);margin-bottom:4px}
.ans p{margin:4px 0 0;font-size:18px}
.cta{display:flex;flex-wrap:wrap;gap:10px;margin:16px 0 6px}.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:13px 20px;border-radius:99px;font-weight:800;text-decoration:none;font-size:16px}
.b1{background:var(--gold);color:#1a1030}.gmap{display:flex;align-items:center;gap:16px;margin:18px 0 6px;padding:18px 20px;border-radius:20px;text-decoration:none;color:var(--txt);border:1px solid rgba(255,196,107,.45);background:radial-gradient(circle at 12% 30%,rgba(140,90,255,.35),transparent 55%),radial-gradient(circle at 90% 80%,rgba(54,200,255,.25),transparent 50%),rgba(255,255,255,.04)}.gmap .ge{font-size:46px;line-height:1}.gmap .gt{flex:1;display:grid;gap:4px}.gmap b{font:800 22px/1.2 Space Grotesk,system-ui,sans-serif}.gmap small{color:var(--mut);font-size:15px}.gmap .gb{background:var(--gold);color:#1a1030;font-weight:800;padding:11px 18px;border-radius:99px;white-space:nowrap}.gmap:hover{border-color:var(--gold)}@media(max-width:600px){.gmap{flex-wrap:wrap}.gmap .gb{width:100%;text-align:center}}.b2{border:1px solid var(--line);color:var(--txt);background:var(--card)}
.free{font-size:13px;color:var(--mut);margin:6px 0 0}
.card{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:16px 18px;margin:16px 0}
.card h2{font:800 22px/1.25 'Space Grotesk',system-ui,sans-serif;margin:2px 0 8px}
.hero{border-radius:18px;overflow:hidden;border:1px solid var(--line);margin:16px 0;background:#000}.hero img{width:100%;max-height:420px;object-fit:cover;display:block}.hero p{margin:0;padding:10px 14px;font-size:14px;color:var(--mut)}
video{width:100%;border-radius:14px;display:block;background:#000}
ul{padding-left:20px;margin:6px 0}li{margin:4px 0}.cr{font-size:13px;color:var(--mut);margin:8px 0 0}
.q p{font-weight:700;margin:10px 0 6px}.q button{display:block;width:100%;text-align:left;margin:6px 0;padding:11px 14px;border-radius:12px;border:1px solid var(--line);background:rgba(255,255,255,.04);color:var(--txt);font:600 16px system-ui;cursor:pointer}
.q button.ok{background:rgba(95,211,138,.22);border-color:#5fd38a}.q button.no{background:rgba(224,80,58,.18);border-color:#e0503a}.q .fb{font-size:14px;min-height:20px;color:var(--mut)}
.nav{display:flex;justify-content:space-between;gap:10px;margin:22px 0}.nav a{flex:1;text-decoration:none;color:var(--txt);border:1px solid var(--line);border-radius:14px;padding:10px 14px;background:var(--card);font-size:14px}.nav a b{display:block;font-size:15px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px}.grid a{display:flex;gap:10px;align-items:center;text-decoration:none;color:var(--txt);border:1px solid var(--line);border-radius:14px;padding:10px 12px;background:var(--card);font-size:15px;line-height:1.3}
.grid a span{font-size:22px}
.yt{display:flex;align-items:center;gap:12px;flex-wrap:wrap;justify-content:space-between}.yt a{background:#e0122f;color:#fff}
.sh{display:flex;gap:14px;align-items:center;text-decoration:none;color:#e8ecff}.sh img{width:96px;aspect-ratio:9/16;object-fit:cover;border-radius:12px;background:#000;flex:none}.sh b{display:block;font-size:17px;line-height:1.3}.sh span{display:inline-block;margin-top:8px;background:#e0122f;color:#fff;border-radius:99px;padding:6px 12px;font-weight:800;font-size:14px}
footer{font-size:13px;color:var(--mut);margin-top:34px;border-top:1px solid var(--line);padding-top:14px;display:flex;gap:14px;flex-wrap:wrap}footer a{color:var(--mut)}
"""

QUIZ_JS = """<script>
document.querySelectorAll('.q').forEach(q=>q.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const g=b.dataset.g;
q.querySelectorAll('button[data-g="'+g+'"]').forEach(x=>x.classList.remove('ok','no'));b.classList.add(b.dataset.ok==='1'?'ok':'no');
const fb=q.querySelector('.fb[data-g="'+g+'"]');fb.textContent=b.dataset.ok==='1'?q.dataset.right:q.dataset.wrong;
try{window.goatcounter&&goatcounter.count({path:'quiz-'+q.dataset.id+'-'+(b.dataset.ok==='1'?'right':'wrong'),event:true})}catch(_){}}));
</script>"""

def url(lang, slug): return f"{SITE}/space/learn/{'fr/' if lang == 'fr' else ''}{slug}.html"

def page(lid, lang):
    u = UI[lang]; L = D[lang]['L'][lid]; s = SEO[lid][lang]; slug, q, short, desc = s
    other = 'en' if lang == 'fr' else 'fr'; oslug = SEO[lid][other][0]
    up = '../../' if lang == 'fr' else '../'          # from learn/(fr/) back to /space/
    fl = '&lang=fr' if lang == 'fr' else ''
    k = L['k'] or {}; go = L['go']; pho = L['pho']; vid = L['vid']
    i = ORDER.index(lid); prev_id = ORDER[i - 1]; next_id = ORDER[(i + 1) % len(ORDER)]
    img = f"{up}video/{lid}-photo.jpg"; img_abs = f"{SITE}/space/video/{lid}-photo.jpg"
    ref = f"learn-{lid}"
    lesson_url = f"{up}explain.html?lang={lang}&ref={ref}#{lid}"
    fly_url = f"{up}?go={go[0]}{fl}&ref={ref}" if go else f"{up}?ref={ref}"
    sv = SHORTS.get(lid, {}).get(lang)
    short_card = (f'<section class="card"><span class="tag">📺 {u["short_tag"]}</span><a class="sh" href="https://youtube.com/shorts/{sv[0]}" target="_blank" rel="noopener" data-goatcounter-click="learn-short-{lid}">'
                  f'<img src="https://i.ytimg.com/vi/{sv[0]}/hqdefault.jpg" alt="" loading="lazy"><div><b>{E(sv[1])}</b><span>{u["short_go"]}</span></div></a></section>') if sv else ''
    faq = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": short}}]
           + [{"@type": "Question", "name": qq, "acceptedAnswer": {"@type": "Answer", "text": opts[a]}} for qq, opts, a in k.get('q', [])]}
    lr = {"@context": "https://schema.org", "@type": "LearningResource", "name": q, "description": desc, "inLanguage": lang, "url": url(lang, slug),
          "educationalLevel": "Ages 7-14", "learningResourceType": ["Interactive lesson", "Video", "Quiz"], "isAccessibleForFree": True, "image": img_abs,
          "publisher": {"@type": "Organization", "name": "Midnight Satellite", "url": SITE + "/explorer/"}}
    quiz = ''.join(f'<p>{E(qq)}</p>' + ''.join(f'<button type="button" data-g="{g}" data-ok="{1 if j == a else 0}">{E(t)}</button>' for j, t in enumerate(opts)) + f'<div class="fb" data-g="{g}"></div>'
                   for g, (qq, opts, a) in enumerate(k.get('q', [])))
    facts = ''.join(f'<li>{E(x)}</li>' for x in (vid[3] if vid else []))
    others = ''.join(f'<a href="{SEO[o][lang][0]}.html"><span>{EMOJI[o]}</span>{E(SEO[o][lang][1])}</a>' for o in ORDER if o != lid)
    return f"""<!DOCTYPE html>
<html lang="{lang}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{E(q)} {'(for kids)' if lang == 'en' else '(pour les enfants)'} · Space Explorer</title>
<meta name="description" content="{E(desc)}">
<link rel="canonical" href="{url(lang, slug)}">
<link rel="alternate" hreflang="{lang}" href="{url(lang, slug)}"><link rel="alternate" hreflang="{other}" href="{url(other, oslug)}"><link rel="alternate" hreflang="x-default" href="{url('en', SEO[lid]['en'][0])}">
<meta property="og:type" content="article"><meta property="og:title" content="{E(q)}"><meta property="og:description" content="{E(desc)}"><meta property="og:image" content="{img_abs}"><meta property="og:url" content="{url(lang, slug)}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{up}icon-192.png"><meta name="theme-color" content="#070a18">
<script type="application/ld+json">{json.dumps(lr, ensure_ascii=False)}</script>
<script type="application/ld+json">{json.dumps(faq, ensure_ascii=False)}</script>
<style>{CSS}</style>
<script data-goatcounter="https://midnightsatellite.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>
</head>
<body>
<main>
<nav class="top"><a class="msbrand" href="https://midnightsatellite.space/{'explorateur' if lang == 'fr' else 'explorer'}/">🌙 Midnight Satellite<svg class="mslogo" viewBox="0 0 140 90" aria-hidden="true" style="width:46px;height:30px;vertical-align:middle;margin-left:8px;overflow:visible"><rect x="4" y="30" width="38" height="26" rx="3" fill="#3a5bd9" stroke="#9cc0ff" stroke-width="3"/><path d="M17 30v26M30 30v26M4 43h38" stroke="#9cc0ff" stroke-width="2"/><rect x="98" y="30" width="38" height="26" rx="3" fill="#3a5bd9" stroke="#9cc0ff" stroke-width="3"/><path d="M111 30v26M124 30v26M98 43h38" stroke="#9cc0ff" stroke-width="2"/><rect x="42" y="40" width="10" height="6" fill="#cfd6ef"/><rect x="88" y="40" width="10" height="6" fill="#cfd6ef"/><rect x="50" y="22" width="40" height="44" rx="12" fill="#ffd66b" stroke="#fff3c4" stroke-width="2"/><circle cx="62" cy="40" r="4.5" fill="#1a1530"/><circle cx="78" cy="40" r="4.5" fill="#1a1530"/><path d="M62 51q8 7 16 0" stroke="#1a1530" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M70 22V8" stroke="#cfd6ef" stroke-width="3" stroke-linecap="round"/><circle class="msblink" cx="70" cy="7" r="5.5" fill="#ff6b6b"/></svg></a><a href="{up}?ref={ref}">🪐 {u['home']}</a> › <a href="{up}explain.html?lang={lang}">{u['crumb']}</a><nav class="mslang" aria-label="Language / Langue"><a href="{'../' + oslug if lang == 'fr' else SEO[lid][lang][0]}.html" hreflang="en" lang="en">English</a><span aria-hidden="true">-</span><a href="{SEO[lid][lang][0] if lang == 'fr' else 'fr/' + oslug}.html" hreflang="fr" lang="fr">Français</a></nav></nav>
<h1>{EMOJI[lid]} {E(q)}</h1>
<div class="ans"><span class="tag">{u['short']}</span><p>{E(short)}</p></div>
<div class="cta"><a class="btn b1" href="{lesson_url}" data-goatcounter-click="learn-play-{lid}">{u['play']}</a><a class="btn b2" href="{fly_url}" data-goatcounter-click="learn-fly-{lid}">{u['fly']}</a></div>
<p class="free">{u['free']}</p>
{f'<figure class="hero" style="margin:16px 0"><img src="{img}" alt="{E(pho[1] if lang == "fr" else pho[0])}" loading="eager" width="900" height="600"><p>{u["real"]}: {E(pho[1] if lang == "fr" else pho[0])} · {E(pho[2])}</p></figure>' if pho else ''}
<section class="card"><span class="tag">{u['lesson']}</span><h2>{E(L['h'])}</h2><p>{E(L['p'])}</p></section>
{f'<section class="card"><span class="tag">{u["watch"]}</span><h2>{E(vid[1])}</h2><video src="{up}{vid[0]}-{lang}.mp4" poster="{up}{vid[0]}.jpg" controls playsinline preload="none"></video>{f"<p class=tag style=margin-top:12px>{u['facts']}</p><ul>{facts}</ul>" if facts else ""}<p class="cr">{u["credit"]}: {E(vid[2])}</p></section>' if vid else ''}
{short_card}
{f'<section class="card"><span class="tag">{u["tryit"]}</span><p style="margin:0">{E(k["t"])}</p></section>' if k.get('t') else ''}
{f'<section class="card q" data-id="{lid}" data-right="{E(u["right"])}" data-wrong="{E(u["wrong"])}"><span class="tag">{u["quiz"]}</span>{quiz}</section>' if quiz else ''}
<div class="cta"><a class="btn b1" href="{lesson_url}">{u['play']}</a></div>
<div class="nav"><a href="{SEO[prev_id][lang][0]}.html">← {u['prev']}<b>{E(SEO[prev_id][lang][1])}</b></a><a href="{SEO[next_id][lang][0]}.html" style="text-align:right">{u['next']} →<b>{E(SEO[next_id][lang][1])}</b></a></div>
<section class="card yt"><span>📺 {u['ytsub']}</span><a class="btn" href="https://www.youtube.com/@MidnightSatellite{'FR' if lang == 'fr' else ''}?sub_confirmation=1" target="_blank" rel="noopener" data-goatcounter-click="learn-yt-{lid}">{u['ytbtn']}</a></section>
<h2 style="font:800 22px 'Space Grotesk',system-ui;margin:28px 0 10px">{u['more']}</h2>
<div class="grid">{others}</div>
<footer><a href="{up}?ref={ref}">{u['open']}</a><a href="index.html">{u['all']}</a><a href="{up}terms.html{'?lang=fr' if lang == 'fr' else ''}">{u['terms']}</a><a href="{up}privacy.html{'?lang=fr' if lang == 'fr' else ''}">{u['privacy']}</a><span>© Midnight Satellite</span></footer>
</main>
{QUIZ_JS}
</body>
</html>
"""

def gmap(lang, up):
    """The 3D galaxy map, shown big at the top of the lessons page so it is easy to find."""
    F = lang == 'fr'
    t = "Carte 3D des galaxies" if F else "The 3D galaxy map"
    d = ("Volez parmi 42 268 vraies galaxies, jusqu'à 650 millions d'années-lumière, avec une visite guidée racontée."
         if F else "Fly through 42,268 real galaxies, out to 650 million light-years, with a narrated guided tour.")
    b = "▶ Ouvrir la carte" if F else "▶ Open the map"
    return (f'<a class="gmap" href="{up}galaxies.html?lang={lang}&ref=learn-index" data-goatcounter-click="learn-galaxy-map">'
            f'<span class="ge">🌌</span><span class="gt"><b>{E(t)}</b><small>{E(d)}</small></span><span class="gb">{b}</span></a>')

def index(lang):
    u = UI[lang]; up = '../../' if lang == 'fr' else '../'; other = 'en' if lang == 'fr' else 'fr'
    title = 'Space questions for kids: 14 short lessons' if lang == 'en' else "Questions sur l'espace pour les enfants : 14 petites leçons"
    desc = ('Why do we have seasons? How do black holes work? 14 space questions answered simply, each with an interactive 3D lesson, a video and a quiz. Free, no ads.'
            if lang == 'en' else "Pourquoi les saisons ? Comment marche un trou noir ? 14 questions sur l'espace expliquées simplement, avec leçon interactive en 3D, vidéo et quiz. Gratuit, sans pub.")
    cards = ''.join(f'<a href="{SEO[o][lang][0]}.html"><span>{EMOJI[o]}</span>{E(SEO[o][lang][1])}</a>' for o in ORDER)
    me = f"{SITE}/space/learn/{'fr/' if lang == 'fr' else ''}"
    return f"""<!DOCTYPE html>
<html lang="{lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{E(title)} · Space Explorer</title><meta name="description" content="{E(desc)}">
<link rel="canonical" href="{me}"><link rel="alternate" hreflang="{lang}" href="{me}"><link rel="alternate" hreflang="{other}" href="{SITE}/space/learn/{'fr/' if other == 'fr' else ''}">
<meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(desc)}"><meta property="og:image" content="{SITE}/space/video/hole-photo.jpg">
<link rel="icon" href="{up}icon-192.png"><style>{CSS}</style>
<script data-goatcounter="https://midnightsatellite.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script></head>
<body><main><nav class="top"><a class="msbrand" href="https://midnightsatellite.space/{'explorateur' if lang == 'fr' else 'explorer'}/">🌙 Midnight Satellite<svg class="mslogo" viewBox="0 0 140 90" aria-hidden="true" style="width:46px;height:30px;vertical-align:middle;margin-left:8px;overflow:visible"><rect x="4" y="30" width="38" height="26" rx="3" fill="#3a5bd9" stroke="#9cc0ff" stroke-width="3"/><path d="M17 30v26M30 30v26M4 43h38" stroke="#9cc0ff" stroke-width="2"/><rect x="98" y="30" width="38" height="26" rx="3" fill="#3a5bd9" stroke="#9cc0ff" stroke-width="3"/><path d="M111 30v26M124 30v26M98 43h38" stroke="#9cc0ff" stroke-width="2"/><rect x="42" y="40" width="10" height="6" fill="#cfd6ef"/><rect x="88" y="40" width="10" height="6" fill="#cfd6ef"/><rect x="50" y="22" width="40" height="44" rx="12" fill="#ffd66b" stroke="#fff3c4" stroke-width="2"/><circle cx="62" cy="40" r="4.5" fill="#1a1530"/><circle cx="78" cy="40" r="4.5" fill="#1a1530"/><path d="M62 51q8 7 16 0" stroke="#1a1530" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M70 22V8" stroke="#cfd6ef" stroke-width="3" stroke-linecap="round"/><circle class="msblink" cx="70" cy="7" r="5.5" fill="#ff6b6b"/></svg></a><a href="{up}?ref=learn-index">🪐 {u['home']}</a><nav class="mslang" aria-label="Language / Langue"><a href="{'../' if lang == 'fr' else './'}" hreflang="en" lang="en">English</a><span aria-hidden="true">-</span><a href="{'./' if lang == 'fr' else 'fr/'}" hreflang="fr" lang="fr">Français</a></nav></nav>
<h1>🚀 {E(title)}</h1><p style="color:var(--mut)">{E(desc)}</p>
{gmap(lang, up)}
<div class="grid" style="margin-top:16px">{cards}</div>
<div class="cta" style="margin-top:22px"><a class="btn b1" href="{up}explain.html?lang={lang}&ref=learn-index">{u['play']}</a><a class="btn b2" href="{up}?ref=learn-index">{u['open']}</a></div>
<footer><a href="{up}terms.html{'?lang=fr' if lang == 'fr' else ''}">{u['terms']}</a><a href="{up}privacy.html{'?lang=fr' if lang == 'fr' else ''}">{u['privacy']}</a><span>© Midnight Satellite</span></footer>
</main></body></html>
"""

if __name__ == '__main__':
    urls = []
    for lang in ('en', 'fr'):
        d = os.path.join(DOCS, 'learn', 'fr' if lang == 'fr' else '')
        os.makedirs(d, exist_ok=True)
        for lid in ORDER:
            slug = SEO[lid][lang][0]
            open(os.path.join(d, slug + '.html'), 'w').write(page(lid, lang)); urls.append(url(lang, slug))
        open(os.path.join(d, 'index.html'), 'w').write(index(lang)); urls.append(f"{SITE}/space/learn/{'fr/' if lang == 'fr' else ''}")
    open(os.path.join(os.path.dirname(__file__), 'learn_urls.txt'), 'w').write('\n'.join(urls) + '\n')
    print(len(urls), 'pages')
