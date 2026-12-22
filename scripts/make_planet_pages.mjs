// =====================================================================
// Builds one real web page per world, in English and French, for Google search:
//   docs/planets/<name>.html   and   docs/planets/fr/<name>.html
// plus docs/planets/index.html (+ fr) and docs/sitemap.xml.
// The facts come straight from the app (planetinfo.js fact sheets, interior.js layers), so the pages
// stay in step with Space Explorer. Each page has a big "Explore in 3D" button that opens the world
// in the app with its inside view already open.
// Run: node scripts/make_planet_pages.mjs   (the GitHub Action runs it on every push)
// =====================================================================
import fs from 'fs';
import vm from 'vm';
const DOCS = new URL('../docs/', import.meta.url).pathname;
const SITE = 'https://midnightsatellite.space/space/';
const between = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));

// ---------- data from the app ----------
const pi = fs.readFileSync(DOCS + 'planetinfo.js', 'utf8');
const D = vm.runInNewContext(between(pi, 'const L = {', 'const card') + '; ({ L, D })');
const it = fs.readFileSync(DOCS + 'interior.js', 'utf8');
const IW = vm.runInNewContext(between(it, 'const C = {', 'const nm =') + '; ({ W, KIND, NAMES_FR, NAMES_EN })');
const { L, D: FACTS } = D, { W, KIND, NAMES_FR } = IW;
// extra sections (Short, photos, timeline, 'You on…', next worlds) and the Planet Passport facts, voices and quiz
const CARDS = [];   // share pictures (1200×630) made by scripts/make_og_cards.py from scripts/og_cards.json
const EXTRA = JSON.parse(fs.readFileSync(new URL('./world_extras.json', import.meta.url), 'utf8'));
// comets, asteroids, meteor showers, stations… (scripts/object_pages.json): their own pages, same sections as the worlds
const CONST = JSON.parse(fs.readFileSync(new URL('../docs/data/constellations.json', import.meta.url), 'utf8'));
const OBJ = JSON.parse(fs.readFileSync(new URL('./object_pages.json', import.meta.url), 'utf8'));
for (const k in OBJ) EXTRA[k] = OBJ[k];
const pp = fs.readFileSync(DOCS + 'passport.js', 'utf8');
const PASS = Object.fromEntries(vm.runInNewContext(pp.slice(pp.indexOf('const PLANETS = ['), pp.indexOf('\n];', pp.indexOf('const PLANETS = [')) + 3) + '; PLANETS').map(p => [p.key, p]));

const ORDER = ['Sun', 'Mercury', 'Venus', 'Earth', 'Moon', 'Mars', 'Ceres', 'Jupiter', 'Io', 'Europa', 'Ganymede', 'Callisto', 'Saturn', 'Mimas', 'Enceladus', 'Titan',
  'Uranus', 'Miranda', 'Neptune', 'Triton', 'Pluto'];
const KINDNAME = { Sun: ['star', 'étoile'], Moon: ['moon', 'lune'], Io: ['moon of Jupiter', 'lune de Jupiter'], Europa: ['moon of Jupiter', 'lune de Jupiter'],
  Ganymede: ['moon of Jupiter', 'lune de Jupiter'], Callisto: ['moon of Jupiter', 'lune de Jupiter'], Mimas: ['moon of Saturn', 'lune de Saturne'],
  Enceladus: ['moon of Saturn', 'lune de Saturne'], Titan: ['moon of Saturn', 'lune de Saturne'], Miranda: ['moon of Uranus', 'lune d\'Uranus'],
  Triton: ['moon of Neptune', 'lune de Neptune'], Pluto: ['dwarf planet', 'planète naine'], Ceres: ['dwarf planet', 'planète naine'] };
const MINI = { Sun: 'sun', Mercury: 'mercury', Venus: 'venus', Earth: 'earth-day', Moon: 'moon', Mars: 'mars', Jupiter: 'jupiter', Io: 'io', Europa: 'europa',
  Ganymede: 'ganymede', Callisto: 'callisto', Saturn: 'saturn', Mimas: 'mimas', Enceladus: 'enceladus', Uranus: 'uranus', Miranda: 'miranda', Neptune: 'neptune', Pluto: 'pluto' };
const ICON = { size: '📏', day: '⏱️', year: '🗓️', moons: '🌙', temp: '🌡️', grav: '⚖️', light: '☀️', age: '⏳', dist: '🛣️' };
const name = (k, F) => OBJ[k] ? OBJ[k].name[F ? 1 : 0] : (F ? (NAMES_FR[k] || k) : k);
const slug = k => OBJ[k] ? OBJ[k].slug : k.toLowerCase();
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const num = (n, F) => Math.round(n).toLocaleString(F ? 'fr-FR' : 'en-GB').replace(/ /g, ' ');
// French elision: "de Europe" → "d'Europe"
const de = (k, F) => { const n = name(k, F); return /^[AEIOUÉÈ]/i.test(n) ? `d'${n}` : `de ${n}`; };
const du = (k, F) => ({ Soleil: 'du Soleil', Terre: 'de la Terre', Lune: 'de la Lune' }[name(k, F)] || de(k, F));
const le = (k, F) => ({ Soleil: 'le Soleil', Terre: 'la Terre', Lune: 'la Lune' }[name(k, F)] || name(k, F));

// a quarter-cut picture of the layers, drawn as SVG (same colours as the 3D view)
function cutaway(w, k) {
  const R = 150, cx = 170, cy = 170; let s = '';
  const edges = []; let prev = 0; for (const l of w.L) { const e = Math.max(l[0], prev + 0.03); edges.push(Math.min(1, e)); prev = e; } edges[edges.length - 1] = 1;
  for (let i = w.L.length - 1; i >= 0; i--) { const r = edges[i] * R;
    s += `<path class="lay" data-i="${i}" style="--d:${(0.35 + (w.L.length - 1 - i) * 0.35).toFixed(2)}s" d="M${cx},${cy} L${cx + r},${cy} A${r},${r} 0 0,0 ${cx},${cy - r} Z" fill="${w.L[i][1]}" stroke="rgba(0,0,0,.35)" stroke-width="1"/>`; }
  w.L.forEach((l, i) => { const r = ((i ? edges[i - 1] : 0) + edges[i]) / 2 * R, a = (0.15 + 0.7 * (w.L.length > 1 ? i / (w.L.length - 1) : .5)) * Math.PI / 2;
    const x = cx + Math.cos(a) * r, y = cy - Math.sin(a) * r;
    s += `<g class="num" style="--d:${(0.6 + w.L.length * 0.35 + i * 0.15).toFixed(2)}s"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="11" fill="#0b1024" stroke="#fff" stroke-width="1.5"/><text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" font-size="12" font-weight="700" text-anchor="middle" fill="#fff">${i + 1}</text></g>`; });
  const tex = MINI[k] ? `--tx:url(../${'{UP}'}tex/mini/${MINI[k]}.jpg)` : `--tx:radial-gradient(circle at 35% 35%,#fff6,${w.L[w.L.length - 1][1]} 45%,#000a)`;
  return `<div class="cut"><span class="ball" style="${tex}"></span><svg viewBox="0 0 340 340" role="img" aria-hidden="true">${s}</svg></div>`;
}

const CSS = `.mslang{display:inline-flex;align-items:center;gap:7px;font-size:14px;white-space:nowrap;margin-left:auto}.mslang a,.mslang button{color:#ffd27a;text-decoration:none;background:none;border:0;padding:4px 0;font:inherit;cursor:pointer}.mslang a:hover,.mslang button:hover{text-decoration:underline}.mslang span{color:#7f89a8}html[lang=en] .mslang [lang=en],html[lang=fr] .mslang [lang=fr]{color:#fff;font-weight:700;pointer-events:none;text-decoration:none}.msbrand{font:700 17px 'Space Grotesk',system-ui,sans-serif;color:#fff!important;text-decoration:none;white-space:nowrap}.mslogo{display:inline-block}@media (prefers-reduced-motion:no-preference){.mslogo{animation:msbob 3.2s ease-in-out infinite}.msblink{animation:msbl 1.2s steps(2) infinite}}@keyframes msbob{0%,100%{transform:translateY(0) rotate(-6deg)}50%{transform:translateY(-4px) rotate(6deg)}}@keyframes msbl{50%{opacity:.15}}header{flex-wrap:wrap}.duo{display:grid;gap:10px;align-items:center;margin:6px 0 4px}@media(min-width:760px){.duo{grid-template-columns:minmax(0,1fr) minmax(0,1.15fr)}.duo>.hero{margin:0}}
.live{position:relative;margin:0;height:340px;border-radius:20px;overflow:hidden;background:radial-gradient(circle at 50% 45%,#141b3c,#04060f);border:1px solid rgba(255,210,122,.28);box-shadow:0 10px 40px rgba(0,0,0,.45)}
.live iframe{position:absolute;inset:0;width:100%;height:100%;border:0;opacity:0;transition:opacity .8s;pointer-events:none}.live.ready iframe{opacity:1}.live.act iframe{pointer-events:auto}
.lvbadge{position:absolute;left:12px;top:12px;z-index:3;font:800 10.5px system-ui,sans-serif;letter-spacing:.08em;color:#fff;background:rgba(232,72,72,.9);padding:4px 9px;border-radius:999px;pointer-events:none}
.lvwait{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:12px;color:#cfd6f5;font-size:14px;transition:opacity .6s}.live.ready .lvwait{opacity:0;pointer-events:none}
.live.hasp{background-size:cover;background-position:center}.live.hasp .lvwait{place-content:start end;padding:12px;font-size:0}.live.hasp .lvwait i{width:20px;height:20px;border-width:2px}
.lvwait i{width:30px;height:30px;border-radius:50%;border:3px solid rgba(255,210,122,.25);border-top-color:#ffd27a;animation:rt 1s linear infinite}
.lvtap{position:absolute;left:50%;bottom:52px;z-index:3;transform:translateX(-50%);border:0;border-radius:999px;background:rgba(7,11,28,.78);color:#fff;font:700 14px system-ui,sans-serif;padding:10px 16px;cursor:pointer;white-space:nowrap;max-width:92%;overflow:hidden;text-overflow:ellipsis;backdrop-filter:blur(4px)}
.live::after{content:'';position:absolute;inset:0;z-index:2}.live.act::after,.live.act .lvtap{display:none}
.lvbar{position:absolute;left:10px;right:10px;bottom:10px;z-index:3;display:flex;justify-content:space-between;gap:8px;font-size:13px}
.lvbar>*{border:0;border-radius:999px;background:rgba(7,11,28,.78);color:#ffd27a;padding:6px 12px;font:600 13px system-ui,sans-serif;text-decoration:none;cursor:pointer}
.live figcaption{position:absolute;left:0;right:0;top:40px;z-index:3;text-align:center;font-size:12px;color:#cfd6f5;opacity:0;transition:opacity .4s;pointer-events:none;text-shadow:0 1px 4px #000}.live.act figcaption{opacity:.9}
.live:fullscreen,.live.max{height:100%;border-radius:0}.live.max{position:fixed;inset:0;z-index:50;height:auto}
@media(max-width:759px){.live{height:300px}}
body{margin:0;background:#070b1c;color:#e8ecff;font:16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif}
a{color:#ffd27a}.wrap{max-width:860px;margin:0 auto;padding:22px 18px 60px}
header{display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:14px}header a{text-decoration:none}
h1{font-size:clamp(28px,5vw,42px);line-height:1.15;margin:26px 0 8px}h2{margin:34px 0 10px;color:#ffd27a;font-size:22px}
.lead{font-size:18px;color:#cfd6f5}.go{display:inline-block;margin:18px 0 6px;padding:14px 22px;border-radius:999px;background:#ffd27a;color:#241a00;font-weight:800;text-decoration:none;font-size:18px}
.go:hover{background:#ffe3a6}.sub{opacity:.75;font-size:14px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px}
.tile{background:rgba(140,160,255,.08);border-radius:10px;padding:8px 11px}.tile b{display:block;font-size:11px;letter-spacing:.05em;text-transform:uppercase;opacity:.65;font-weight:600}
.inside{display:flex;gap:22px;align-items:flex-start;flex-wrap:wrap}
.hero{display:flex;align-items:center;justify-content:center;gap:28px;flex-wrap:wrap;margin:6px 0 4px;min-height:300px}
.sys{position:relative;width:300px;height:300px;display:grid;place-items:center}
.hplanet{--s:190px;position:relative;z-index:2;width:190px;height:190px;border-radius:50%;background:var(--tx) 0 0/auto 100% repeat-x;
 box-shadow:inset -40px -22px 60px rgba(0,0,0,.9),inset 10px 8px 26px rgba(255,255,255,.18),0 0 60px rgba(255,200,140,.18)}
.sunb{box-shadow:inset -14px -8px 40px rgba(160,50,0,.5),0 0 70px rgba(255,170,60,.85),0 0 160px rgba(255,140,40,.4)}
.halo{position:absolute;inset:40px;border-radius:50%;background:radial-gradient(circle,rgba(255,210,122,.16),transparent 70%)}
.mo{position:absolute;left:50%;top:50%;width:0;height:0;transform:scaleY(.3) rotate(0);z-index:3;animation:zz var(--t) linear infinite;animation-delay:var(--o)}
.mo::before{content:"";position:absolute;left:calc(var(--r)*-1);top:calc(var(--r)*-1);width:calc(var(--r)*2);height:calc(var(--r)*2);border-radius:50%;border:3px dashed rgba(255,255,255,.14)}
.rot{position:absolute;left:0;top:0;animation:rt var(--t) linear infinite;animation-delay:var(--o)}
.mo i{position:absolute;left:var(--r);top:0;width:18px;height:18px;margin:-9px;border-radius:50%;background:#ccc center/cover;box-shadow:inset -4px -3px 6px rgba(0,0,0,.8);animation:ct var(--t) linear infinite;animation-delay:var(--o)}
.hring{position:absolute;z-index:3;left:50%;top:50%;width:300px;height:80px;margin:-40px 0 0 -150px;border-radius:50%;border:12px solid transparent;border-bottom-color:rgba(236,215,170,.9);transform:rotate(-16deg)}
.hring.back{z-index:1;border-color:rgba(226,205,160,.55)}
.scale{display:flex;flex-direction:column;align-items:center;gap:8px;font-size:13px;opacity:.85}.scale .e{--s:var(--e);width:var(--e);height:var(--e);border-radius:50%;background:var(--et) 0 0/auto 100%;box-shadow:inset -3px -2px 5px rgba(0,0,0,.8),0 0 8px rgba(120,170,255,.5)}
.cut{position:relative;width:300px;height:300px;flex:none}.cut svg{position:absolute;inset:0;width:100%;height:100%}
.ball{--s:264.6px;position:absolute;inset:5.9%;border-radius:50%;background:var(--tx) 0 0/auto 100% repeat-x;box-shadow:inset -30px -18px 46px rgba(0,0,0,.85),inset 8px 6px 20px rgba(255,255,255,.15)}
.lay{transform-origin:170px 170px;transition:filter .2s}.lay.hi{filter:brightness(1.35) drop-shadow(0 0 6px #fff8)}.layers li{transition:background .2s;border-radius:10px;padding:2px 4px}.layers li.hi{background:rgba(255,255,255,.07)}
.tile{position:relative}.ti{position:absolute;right:9px;top:7px;font-size:20px;opacity:.9}
@media (prefers-reduced-motion:no-preference){
 .hplanet,.ball{animation:spin 40s linear infinite}
 .cut.vis .lay{animation:grow .7s cubic-bezier(.2,1.4,.4,1) both;animation-delay:var(--d)}.cut:not(.vis) .lay,.cut:not(.vis) .num{opacity:0}
 .cut.vis .num{animation:fade .4s both;animation-delay:var(--d)}.tile.vis{animation:up .5s both}
 .scale .e{animation:spin 24s linear infinite}
}
@keyframes spin{to{background-position-x:calc(var(--s) * -2)}}@keyframes rt{to{transform:rotate(360deg)}}@keyframes ct{from{transform:rotate(0) scaleY(3.33)}to{transform:rotate(-360deg) scaleY(3.33)}}@keyframes zz{0%,49.9%{z-index:3}50%,100%{z-index:1}}@keyframes grow{from{transform:scale(0)}to{transform:scale(1)}}
@keyframes fade{from{opacity:0}to{opacity:1}}@keyframes up{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}.layers{flex:1;min-width:260px;margin:0;padding:0;list-style:none}
.layers li{display:flex;gap:10px;margin:9px 0}.sw{flex:0 0 26px;height:26px;border-radius:50%;color:#000;font-weight:800;font-size:13px;text-align:center;line-height:26px}
.badge{display:inline-block;padding:2px 10px;border-radius:10px;color:#000;font-size:13px;font-weight:700}
.nav{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.nav a{padding:5px 11px;border:1px solid rgba(255,210,122,.4);border-radius:999px;text-decoration:none;font-size:14px}
footer{margin-top:44px;font-size:13px;opacity:.7}
.yt{position:relative;width:min(100%,340px);aspect-ratio:9/16;border-radius:16px;overflow:hidden;background:#000;margin:6px 0}.yt iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.facts{list-style:none;padding:0;margin:0;display:grid;gap:8px}.facts li{display:flex;gap:12px;align-items:center;background:rgba(140,160,255,.08);border-radius:12px;padding:10px 12px}
.facts .big{flex:0 0 auto;min-width:64px;text-align:center;font-weight:800;color:#ffd27a;font-size:18px}.play{flex:0 0 auto;margin-left:auto;width:40px;height:40px;border-radius:50%;border:0;background:#ffd27a;color:#241a00;font-size:17px;cursor:pointer}
.play.on{background:#7cf}.photos{display:grid;grid-auto-flow:column;grid-auto-columns:min(78%,300px);gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:8px}
.photos figure{margin:0;scroll-snap-align:start}.photos img{width:100%;aspect-ratio:1;object-fit:contain;border-radius:12px;background:#000;display:block}.photos figcaption{font-size:13.5px;line-height:1.35;margin-top:6px}.photos small{display:block;opacity:.6;font-size:11.5px;margin-top:2px}
.tl{list-style:none;margin:0;padding:0 0 0 18px;border-left:2px solid rgba(255,210,122,.45)}.tl li{position:relative;margin:0 0 14px}.tl li::before{content:"";position:absolute;left:-25px;top:6px;width:12px;height:12px;border-radius:50%;background:#ffd27a}
.tl b{color:#ffd27a;margin-right:8px}.you{background:rgba(140,160,255,.08);border-radius:14px;padding:14px 16px;display:grid;gap:10px}.you label{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.you input{width:90px;padding:8px 10px;border-radius:10px;border:1px solid rgba(255,210,122,.5);background:#0d1330;color:#fff;font-size:16px}.you output{font-weight:800;color:#ffd27a}
.quiz{display:grid;gap:14px}.q{background:rgba(140,160,255,.08);border-radius:14px;padding:12px 14px}.q p{margin:0 0 8px;font-weight:700}.q button{margin:4px 6px 0 0;padding:9px 14px;border-radius:999px;border:1px solid rgba(255,210,122,.5);background:transparent;color:#fff;font-size:15px;cursor:pointer}
.q button.ok{background:#3fae6a;border-color:#3fae6a}.q button.no{background:#c0392b;border-color:#c0392b}.score{font-weight:800;color:#ffd27a;font-size:18px}.shr{margin-top:8px;padding:9px 16px;border-radius:999px;border:0;background:#ffd27a;color:#141a3a;font:700 15px system-ui,sans-serif;cursor:pointer}
.next{display:grid;grid-auto-flow:column;grid-auto-columns:120px;gap:10px;overflow-x:auto;padding-bottom:6px}.next a{display:flex;flex-direction:column;align-items:center;gap:6px;text-decoration:none;color:#e8ecff;background:rgba(140,160,255,.08);border-radius:14px;padding:12px 8px;font-weight:700;font-size:14px}
.next i{width:58px;height:58px;border-radius:50%;background:var(--tx) 0 0/auto 100%;box-shadow:inset -10px -6px 16px rgba(0,0,0,.85)}`;
const GC = '<script data-goatcounter="https://midnightsatellite.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>';

// ---------- hero: the world spinning, its moons going round, and Earth to scale ----------
function hero(k, F, w) {
  const up = F ? '../../' : '../', x = EXTRA[k] || {};
  const tex = MINI[k] ? `url(${up}tex/mini/${MINI[k]}.jpg)` : (w ? `radial-gradient(circle at 35% 35%,#fff6,${w.L[w.L.length - 1][1]} 45%,#000a)` : 'radial-gradient(circle at 35% 35%,#fff,#999 50%,#333)');
  const moons = (x.heroMoons || []).map((m, n) => `<span class="mo" style="--r:${112 + n * 24}px;--t:${(6 + n * 4.5).toFixed(1)}s;--o:${(-n * 2.3).toFixed(1)}s"><span class="rot"><i style="background-image:url(${up}tex/mini/${MINI[m] || slug(m)}.jpg)" title="${esc(name(m, F))}"></i></span></span>`).join('');
  const ring = k === 'Saturn' ? '<span class="hring back"></span><span class="hring"></span>' : '';
  let earth = '';
  if (w && k !== 'Earth') { const e = Math.max(5, Math.min(150, 180 * 6371 / w.km));
    earth = `<div class="scale"><span class="e" style="--e:${e.toFixed(1)}px;--et:url(${up}tex/mini/earth-day.jpg)"></span><small>${F ? 'La Terre, à la même échelle' : 'Earth, to the same scale'}</small></div>`; }
  return `<div class="hero"><div class="sys"><span class="halo"></span><span class="hplanet${k === 'Sun' ? ' sunb' : ''}" style="--tx:${tex}"></span>${ring}${moons}</div>${earth}</div>`;
}

// ---------- extra sections: Short, listen, photos, timeline, "You on…", quiz, next worlds ----------
function extras(k, F, N, i) {
  const x = EXTRA[k] || {}, p = EXTRA[k] ? PASS[k] : null, up = F ? '../../' : '../'; let h = '';
  const sid = x.short && (F ? x.short.fr : x.short.en);
  if (sid) h += `<h2>▶️ ${F ? 'La vidéo' : 'Watch'}</h2><div class="yt"><iframe loading="lazy" src="https://www.youtube-nocookie.com/embed/${sid}" title="${esc(N)}" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`;
  if (p) h += `<h2>🎧 ${F ? 'Écoutez : 4 choses à savoir' : 'Listen: 4 things to know'}</h2><ul class="facts">${p.facts.map((f, n) => `<li><span class="big">${esc(f[0].split('|')[F && f[0].includes('|') ? 1 : 0])}</span><span>${esc(f[1 + i])}</span><button class="play" type="button" data-src="${up}voice/${F ? 'fr' : 'en'}/pp_${k}_${n + 1}.m4a?v=1" aria-label="${F ? 'Écouter' : 'Listen'}">▶</button></li>`).join('')}</ul>`;
  if (x.photos) h += `<h2>📸 ${F ? 'Les images' : 'Pictures'}</h2><div class="photos">${x.photos.map(ph => `<figure><img loading="lazy" src="${F ? '../' : ''}img/${ph.file}" alt="${esc(ph[F ? 'fr' : 'en'])}"><figcaption>${esc(ph[F ? 'fr' : 'en'])}<small>${esc(ph.credit)}</small></figcaption></figure>`).join('')}</div>`;
  if (x.timeline) h += `<h2>🕰️ ${F ? 'Son histoire' : 'Its story'}</h2><ol class="tl">${x.timeline.map(t => `<li><b>${esc(t[0].split('|')[F && t[0].includes('|') ? 1 : 0])}</b>${esc(t[1 + i])}</li>`).join('')}</ol>`;
  if (x.you) { const y = x.you.year, g = x.you.gravity, gtxt = F ? String(g).replace('.', ',') : String(g), ytxt = y ? (F ? String(y).replace('.', ',') : String(y)) : '';
    h += `<h2>⚖️ ${F ? `Et vous, sur ${le(k, F)} ?` : `You on ${N}`}</h2><div class="you" data-g="${g}" data-y="${y || ''}">
<label>${F ? 'Votre poids sur Terre' : 'Your weight on Earth'} <input type="number" min="1" max="300" value="30" data-w> kg → <output data-ow></output></label>
${y ? `<label>${F ? 'Votre âge' : 'Your age'} <input type="number" min="1" max="120" value="10" data-a> ${F ? 'ans' : 'years'} → <output data-oa></output></label>` : ''}
<div class="sub">${F ? `Sur ${le(k, F)}, la gravité vaut ${gtxt} fois celle de la Terre${y ? `, et une année y dure ${ytxt} années terrestres` : ''}.` : `On ${N}, gravity is ${gtxt} times Earth's${y ? `, and one year lasts ${ytxt} Earth years` : ''}.`}</div></div>`; }
  const qz = p ? p.quiz : x.quiz;
  if (qz) h += `<h2>❓ ${F ? 'Le quiz' : 'Quiz'}</h2><div class="quiz" data-quiz data-name="${esc(N)}">${qz.map((q, n) => `<div class="q"><p>${n + 1}. ${esc(q[i])}</p>${q[2 + i].map((a, j) => `<button type="button" data-r="${j === 0 ? 1 : 0}">${esc(a)}</button>`).join('')}</div>`).join('')}
<div class="score" data-score></div>${p ? `<a class="go" href="${up}?${F ? 'lang=fr&' : ''}open=passport&planet=${k}&ref=planet-page-quiz">🛂 ${F ? 'Gagnez le tampon dans le Passeport des planètes' : 'Win the stamp in the Planet Passport'} →</a>` : ''}</div>`;
  const nx = (x.next || []).filter(n => OBJ[n] || W[n] || FACTS[n]);
  if (nx.length) h += `<h2>🧭 ${F ? 'À explorer ensuite' : 'Explore next'}</h2><div class="next">${nx.map(n => `<a href="${slug(n)}.html"><i style="--tx:url(${OBJ[n] ? `${F ? '../' : ''}img/tile/${OBJ[n].slug}.jpg` : `${up}tex/mini/${MINI[n] || slug(n)}.jpg`})"></i>${esc(name(n, F))}</a>`).join('')}</div>`;
  if (!h) return '';
  return h;
}
const EXTRA_JS = `<script>
(() => { let cur;
  document.querySelectorAll('.play').forEach(b => b.onclick = () => { const same = cur && cur.b === b; if (cur) { cur.a.pause(); cur.b.classList.remove('on'); cur.b.textContent = '▶'; cur = null; } if (same) return;
    const a = new Audio(b.dataset.src); a.play().catch(() => {}); b.classList.add('on'); b.textContent = '■'; cur = { a, b }; a.onended = () => { b.classList.remove('on'); b.textContent = '▶'; cur = null; }; });
  document.querySelectorAll('.q').forEach(q => { const bs = [...q.querySelectorAll('button')]; bs.sort(() => Math.random() - .5).forEach(b => q.appendChild(b));
    bs.forEach(b => b.onclick = () => { if (q.dataset.done) return; q.dataset.done = 1; b.classList.add(b.dataset.r === '1' ? 'ok' : 'no'); bs.find(c => c.dataset.r === '1').classList.add('ok');
      const all = document.querySelectorAll('.q'), done = document.querySelectorAll('.q[data-done]'), good = document.querySelectorAll('.q button.ok:not(:only-child)');
      if (done.length === all.length) { const n = [...all].filter(z => z.querySelector('button[data-r="1"]') === z.querySelector('button.ok') && !z.querySelector('.no')).length;
        const sc = document.querySelector('[data-score]'), fr = document.documentElement.lang === 'fr', m = all.length;
        sc.textContent = (fr ? 'Score : ' : 'Score: ') + n + ' / ' + m + ' ' + '⭐'.repeat(n);
        const nm = (document.querySelector('[data-quiz]') || {}).dataset?.name || '', u = location.origin + location.pathname + '?ref=share-quiz',
          t = fr ? '⭐ J’ai eu ' + n + '/' + m + ' au quiz ' + nm + ' sur Space Explorer. Tu fais mieux ?' : '⭐ I got ' + n + '/' + m + ' on the ' + nm + ' quiz on Space Explorer. Can you beat me?',
          sb = document.createElement('button'); sb.type = 'button'; sb.className = 'shr'; sb.textContent = fr ? '📣 Défier un ami' : '📣 Challenge a friend';
        sb.onclick = async () => { try { window.goatcounter?.count?.({ path: 'share-quiz', event: true }); } catch (e) { }
          try { if (navigator.share) { await navigator.share({ title: 'Space Explorer', text: t, url: u }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
          try { await navigator.clipboard.writeText(t + ' ' + u); sb.textContent = fr ? '✓ Lien copié' : '✓ Link copied'; } catch (e) { prompt('', t + ' ' + u); } };
        sc.appendChild(document.createElement('br')); sc.appendChild(sb); } }); });
  const you = document.querySelector('.you'); if (you) { const g = +you.dataset.g, y = +you.dataset.y, fr = document.documentElement.lang === 'fr';
    const upd = () => { const w = +you.querySelector('[data-w]').value || 0, ai = you.querySelector('[data-a]'), a = ai ? +ai.value || 0 : 0;
      const kg = w * g, kt = kg < 10 ? kg.toFixed(1) : String(Math.round(kg)); you.querySelector('[data-ow]').textContent = (fr ? 'vous « pèseriez » ' + kt.replace('.', ',') : 'you would "weigh" ' + kt) + ' kg'; if (!ai) return;
      const ya = a / y, v = ya < 1 ? ya.toFixed(1) : String(Math.floor(ya)); you.querySelector('[data-oa]').textContent = fr ? 'vous auriez ' + v.replace('.', ',') + (ya >= 2 ? ' ans' : ' an') : 'you would be ' + v + (ya >= 2 || ya < 1 ? ' years' : ' year') + ' old'; };
    you.querySelectorAll('input').forEach(n => n.oninput = upd); upd(); }
})();
</script>`;

const ANIM_JS = `<script>
(() => { const seen = (el, f) => { if (!('IntersectionObserver' in window)) return f(); const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { o.disconnect(); f(); } }), { threshold: .3 }); o.observe(el); };
  const cut = document.querySelector('.cut'); if (cut) seen(cut, () => cut.classList.add('vis'));
  document.querySelectorAll('.layers li').forEach(li => { const i = li.dataset.i, p = document.querySelector('.lay[data-i="' + i + '"]'); if (!p) return;
    const on = v => { li.classList.toggle('hi', v); p.classList.toggle('hi', v); }; li.onmouseenter = () => on(true); li.onmouseleave = () => on(false);
    p.onmouseenter = () => on(true); p.onmouseleave = () => on(false); });
  const tiles = [...document.querySelectorAll('.tile')]; if (tiles.length) seen(tiles[0], () => tiles.forEach((t, n) => { t.style.animationDelay = n * .08 + 's'; t.classList.add('vis');
    const v = t.querySelector('.tv'); if (!v || v.classList.contains('nc') || matchMedia('(prefers-reduced-motion: reduce)').matches) return; const txt = v.textContent, m = txt.match(/\\d[\\d,. \\u202f\\u00a0]*\\d|\\d/); if (!m) return;
    const raw = m[0], tsp = /\\d[ \\u202f\\u00a0]\\d{3}/.test(raw) ? '\\u202f' : (/,\\d{3}(?!\\d)/.test(raw) && !/\\./.test(raw) ? ',' : ''), dm = raw.match(/[.,](\\d{1,2})$/), dec = !tsp && dm ? dm[1].length : 0, dch = dec ? raw.slice(-dec - 1, -dec) : '';
    const target = parseFloat(raw.replace(/[ \\u202f\\u00a0]/g, '').replace(tsp === ',' ? /,/g : /$^/, '').replace(',', '.')); if (!isFinite(target)) return; const t0 = performance.now(), D = 1100;
    const fmt = x => { let s = dec ? x.toFixed(dec) : String(Math.round(x)); if (dch === ',') s = s.replace('.', ','); if (tsp) s = s.replace(/\\B(?=(\\d{3})+(?!\\d))/g, tsp); return s; };
    const step = now => { const k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 3); v.textContent = txt.replace(raw, fmt(target * e)); if (k < 1) requestAnimationFrame(step); else v.textContent = txt; };
    requestAnimationFrame(step); }));
})();
</script>`;

function page(k, F) {
  const i = F ? 1 : 0, w = W[k], d = FACTS[k], N0 = name(k, F), N = !F && THE.has(k) ? 'the ' + N0 : N0, NC = (F ? le(k, F) : N).charAt(0).toUpperCase() + (F ? le(k, F) : N).slice(1), kind = KINDNAME[k]?.[i] || (F ? 'planète' : 'planet');
  const url = `${SITE}planets/${F ? 'fr/' : ''}${slug(k)}.html`, alt = `${SITE}planets/${F ? '' : 'fr/'}${slug(k)}.html`;
  const app = `../${F ? '../' : ''}?go=${encodeURIComponent(k)}&inside=1${F ? '&lang=fr' : ''}&ref=planet-page-${slug(k)}`;
  const title = F ? `${NC} en 3D : ce qu'il y a à l'intérieur, chiffres et faits` : `${NC} in 3D: what's inside, facts and numbers`;
  const intro = d ? d.intro[i] : (F ? `${NC} est une ${kind}. Voici ce que les missions spatiales nous ont appris de son intérieur.` : `${NC} is a ${kind}. Here is what space missions have taught us about its inside.`);
  const desc = (F ? `Explorez ${le(k, F)} en 3D, gratuitement : ses couches de l'intérieur, de la surface au cœur, et ses chiffres clés. ` : `Explore ${N} in 3D for free: its layers from the surface to the core, and its key numbers. `) + intro;
  let body = `<div class="duo">${hero(k, F, w)}${live(k, F, F ? le(k, F) : N, app)}</div><p class="lead">${esc(intro)}</p>`;
  const faq = [];
  if (w) {
    const kd = KIND[w.kind];
    const rows = w.L.map((l, j) => { const inner = j ? w.L[j - 1][0] : 0, th = (l[0] - inner) * w.km;
      const size = j === 0 ? (F ? `rayon d'environ ${num(th, F)} km` : `about ${num(th, F)} km radius`) : (F ? `environ ${num(th, F)} km d'épaisseur` : `about ${num(th, F)} km thick`);
      return `<li data-i="${j}"><span class="sw" style="background:${l[1]}">${j + 1}</span><span><b>${esc(l[2 + i])}</b> · <span class="sub">${size}</span>${l[4 + i] ? `<br>${esc(l[4 + i])}` : ''}</span></li>`; }).join('');
    body += `<h2>${F ? `Qu'y a-t-il à l'intérieur ${du(k, F)} ?` : `What's inside ${N}?`}</h2>
<p><span class="badge" style="background:${kd[2]}">${esc(kd[i])}</span> <span class="sub">${F ? 'Source' : 'Source'}${F ? ' : ' : ': '}${esc(w.src[i])}</span></p>
<div class="inside">${cutaway(w, k).replace('{UP}', F ? '../' : '')}<ol class="layers">${rows}</ol></div>
<p class="sub">${F ? 'Dans Space Explorer, un quartier glisse hors du globe 3D pour montrer ces couches : touchez « 🔬 Voir l\'intérieur ».' : 'In Space Explorer, a wedge slides out of the 3D globe to show these layers: tap "🔬 See inside".'}</p>`;
    faq.push([F ? `Qu'y a-t-il à l'intérieur ${du(k, F)} ?` : `What is inside ${N}?`,
      (F ? `De l'extérieur vers le centre : ` : 'From the outside in: ') + w.L.slice().reverse().map(l => l[2 + i].toLowerCase()).join(', ') + '.']);
  }
  if (d) {
    body += `<h2>${F ? 'Les chiffres clés' : 'Key numbers'}</h2><div class="grid">${d.tiles.map(([l, en, fr]) => `<div class="tile"><span class="ti">${ICON[l] || '✨'}</span><b>${esc(L[l][i])}</b><span class="tv">${esc(F ? fr : en)}</span></div>`).join('')}</div>
<h2>${F ? 'À savoir' : 'Good to know'}</h2><ul>${d.facts.map(f => `<li>${esc(f[i])}</li>`).join('')}</ul>
<p><b>🚀 ${F ? 'Ils y sont allés' : 'Visited by'}${F ? ' : ' : ': '}</b>${esc(d.went[i])}</p>`;
    const size = d.tiles.find(t => t[0] === 'size'); if (size) faq.push([F ? `Quelle est la taille ${du(k, F)} ?` : `How big is ${N}?`, F ? size[2] : size[1]]);
    d.facts.slice(0, 2).forEach(f => faq.push([F ? `Un fait étonnant sur ${le(k, F)} ?` : `What is a surprising fact about ${N}?`, f[i]]));
  }
  body += extras(k, F, N, i);
  body += `<a class="go" href="${app}" data-livefull>🔭 ${F ? `Voir ${le(k, F)} en 3D, en plein écran` : `See ${N} in 3D, full screen`}</a>
<h2>${F ? 'Autres mondes' : 'More worlds'}</h2><div class="nav">${ORDER.filter(x => x !== k).map(x => `<a href="${slug(x)}.html">${esc(name(x, F))}</a>`).join('')}</div>`;
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', name: title, url, inLanguage: F ? 'fr' : 'en', description: desc, isPartOf: { '@type': 'WebSite', name: 'Space Explorer – Midnight Satellite', url: SITE } },
    ...(faq.length ? [{ '@type': 'FAQPage', mainEntity: faq.slice(0, 4).map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }] : [])] };
  const ph0 = EXTRA[k]?.photos?.[0]?.file, card = `planets/img/og/${F ? 'fr/' : ''}${slug(k)}.jpg`;
  CARDS.push({ out: card, name: NC, kind: KINDNAME[k]?.[i] || (F ? 'planète' : 'planet'), fr: !!F, photo: ph0 ? `planets/img/${ph0}` : fs.existsSync(DOCS + `s/img/${k}.jpg`) ? `s/img/${k}.jpg` : null });
  const img = fs.existsSync(DOCS + card) ? SITE + card : fs.existsSync(DOCS + `s/img/${k}.jpg`) ? `${SITE}s/img/${k}.jpg` : `${SITE}og.jpg`;
  if (F) body = body.replace(/ ([?:!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
  if (body.includes('class="facts"') || body.includes('class="you"') || body.includes('class="quiz"')) body += EXTRA_JS;
  body += ANIM_JS;
  return `<!DOCTYPE html>
<html lang="${F ? 'fr' : 'en'}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} – Space Explorer</title>
<meta name="description" content="${esc(desc.slice(0, 300))}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="${F ? 'fr' : 'en'}" href="${url}"><link rel="alternate" hreflang="${F ? 'en' : 'fr'}" href="${alt}"><link rel="alternate" hreflang="x-default" href="${SITE}planets/${slug(k)}.html">
<meta property="og:type" content="article"><meta property="og:site_name" content="Midnight Satellite"><meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc.slice(0, 200))}"><meta property="og:image" content="${img}">
<meta name="twitter:card" content="summary_large_image"><link rel="icon" href="../${F ? '../' : ''}icon-192.png">
<style>${CSS}</style>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
${GC}</head><body><div class="wrap">
<header><a class="msbrand" href="https://midnightsatellite.space/${F ? 'explorateur' : 'explorer'}/">🌙 Midnight Satellite<svg class="mslogo" viewBox="0 0 140 90" aria-hidden="true" style="width:46px;height:30px;vertical-align:middle;margin-left:8px;overflow:visible"><rect x="4" y="30" width="38" height="26" rx="3" fill="#3a5bd9" stroke="#9cc0ff" stroke-width="3"/><path d="M17 30v26M30 30v26M4 43h38" stroke="#9cc0ff" stroke-width="2"/><rect x="98" y="30" width="38" height="26" rx="3" fill="#3a5bd9" stroke="#9cc0ff" stroke-width="3"/><path d="M111 30v26M124 30v26M98 43h38" stroke="#9cc0ff" stroke-width="2"/><rect x="42" y="40" width="10" height="6" fill="#cfd6ef"/><rect x="88" y="40" width="10" height="6" fill="#cfd6ef"/><rect x="50" y="22" width="40" height="44" rx="12" fill="#ffd66b" stroke="#fff3c4" stroke-width="2"/><circle cx="62" cy="40" r="4.5" fill="#1a1530"/><circle cx="78" cy="40" r="4.5" fill="#1a1530"/><path d="M62 51q8 7 16 0" stroke="#1a1530" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M70 22V8" stroke="#cfd6ef" stroke-width="3" stroke-linecap="round"/><circle class="msblink" cx="70" cy="7" r="5.5" fill="#ff6b6b"/></svg></a><a href="index.html">🪐 ${F ? 'Tout l\'espace en 3D' : 'All of space in 3D'}</a><a href="${F ? '../../sky.html?lang=fr' : '../sky.html'}">🌙 ${F ? 'Le ciel ce soir' : 'Tonight\'s sky'}</a><nav class="mslang" aria-label="Language / Langue"><a href="${F ? '../' : ''}${slug(k)}.html" hreflang="en" lang="en">English</a><span aria-hidden="true">-</span><a href="${F ? '' : 'fr/'}${slug(k)}.html" hreflang="fr" lang="fr">Français</a></nav></header>
<h1>${esc(F ? title.replace(/ ([?:!])/g, '\u00a0$1') : title)}</h1>
${body}
${LIVEJS}
<footer>Space Explorer · Midnight Satellite™ · <a href="https://midnightsatellite.space/explorer/">${F ? 'À propos' : 'About'}</a> · <a href="https://www.youtube.com/@MidnightSatellite${F ? 'FR' : ''}">YouTube</a></footer>
</div></body></html>
`;
}
function index(F) {
  const t = F ? 'Les planètes et les lunes en 3D : ce qu\'il y a à l\'intérieur' : 'Planets and moons in 3D: what\'s inside';
  const url = `${SITE}planets/${F ? 'fr/' : ''}`;
  const cards = ORDER.map(k => `<a href="${slug(k)}.html">${esc(name(k, F))}</a>`).join('');
  return `<!DOCTYPE html><html lang="${F ? 'fr' : 'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(t)} – Space Explorer</title><meta name="description" content="${esc(F ? 'Le Soleil, les planètes et leurs lunes en 3D, gratuitement : ouvrez-les pour voir leurs couches, du cœur à la surface.' : 'The Sun, the planets and their moons in 3D, free: open them up to see their layers, from the core to the surface.')}">
<link rel="canonical" href="${url}"><link rel="alternate" hreflang="en" href="${SITE}planets/"><link rel="alternate" hreflang="fr" href="${SITE}planets/fr/">
<style>${CSS}</style>${GC}</head><body><div class="wrap"><header><a href="../${F ? '../' : ''}">🔭 Space Explorer</a><nav class="mslang" aria-label="Language / Langue"><a href="${F ? '../' : './'}" hreflang="en" lang="en">English</a><span aria-hidden="true">-</span><a href="${F ? './' : 'fr/'}" hreflang="fr" lang="fr">Français</a></nav></header>
<h1>${esc(t)}</h1><p class="lead">${F ? 'Choisissez un monde : chaque page montre ses couches, ses chiffres clés, et l\'ouvre en 3D dans Space Explorer.' : 'Pick a world: each page shows its layers and key numbers, and opens it in 3D in Space Explorer.'}</p>
<div class="nav">${cards}</div><a class="go" href="../${F ? '../?lang=fr&' : '?'}ref=planets-index">🔭 ${F ? 'Ouvrir Space Explorer' : 'Open Space Explorer'} →</a>
<footer>Space Explorer · Midnight Satellite™</footer></div></body></html>
`;
}
// ---------- pages for comets, asteroids, meteor showers, stations and other things that are not worlds ----------
const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const OCSS = `.ph{width:min(330px,82vw);aspect-ratio:1;border-radius:24px;overflow:hidden;background:#000;box-shadow:0 0 70px rgba(120,160,255,.3);animation:fl 7s ease-in-out infinite}
.ph img{width:100%;height:100%;object-fit:cover;display:block;animation:kb 20s ease-in-out infinite alternate}
.ph.rnd{border-radius:50%;box-shadow:inset -30px -20px 50px rgba(0,0,0,.6),0 0 70px rgba(120,160,255,.3)}.ph.spn img{animation:sp 90s linear infinite}
@keyframes kb{from{transform:scale(1)}to{transform:scale(1.18) translate(-3%,2%)}}@keyframes sp{to{transform:rotate(360deg)}}@keyframes fl{50%{transform:translateY(-8px)}}
.met{position:relative;width:min(560px,94vw);height:310px;border-radius:24px;overflow:hidden;background:radial-gradient(ellipse at 30% 25%,#1f2f66,#0a1030 55%,#05070f)}
.met s{position:absolute;width:2px;height:2px;border-radius:50%;background:#fff;opacity:.7;animation:tw 3s ease-in-out infinite}
.met i{position:absolute;left:30%;top:26%;width:var(--l);height:2px;border-radius:2px;transform-origin:0 50%;opacity:0;
 background:linear-gradient(90deg,transparent,var(--c) 70%,#fff);filter:drop-shadow(0 0 4px var(--c));animation:shoot var(--d) linear infinite;animation-delay:var(--w)}
@keyframes shoot{0%{opacity:0;transform:rotate(var(--a)) translateX(var(--s))}8%{opacity:1}45%{opacity:0;transform:rotate(var(--a)) translateX(calc(var(--s) + 240px))}100%{opacity:0;transform:rotate(var(--a)) translateX(calc(var(--s) + 240px))}}
@keyframes tw{50%{opacity:.25}}
.met b{position:absolute;left:30%;top:26%;width:10px;height:10px;margin:-5px;border-radius:50%;background:var(--c);box-shadow:0 0 18px 6px var(--c);opacity:.8}
.met em{position:absolute;left:calc(30% + 14px);top:calc(26% - 26px);font-style:normal;font-size:13px;color:#dfe6ff;background:rgba(0,0,0,.35);padding:1px 8px;border-radius:8px}
.sat{width:18px;height:6px;margin:-3px -9px!important;border-radius:2px!important;background:linear-gradient(90deg,#4a74e8 0 35%,#eee 35% 65%,#4a74e8 65%)!important;box-shadow:0 0 10px #fff!important}
.dot{width:8px!important;height:8px!important;margin:-4px!important;background:var(--dc,#bfe6ff)!important;box-shadow:0 0 8px var(--dc,#bfe6ff)!important}
.lag{width:min(360px,90vw);height:auto;overflow:visible}.lag .spin{transform-origin:180px 180px;animation:rt 40s linear infinite}
.lag .lb{transform-box:fill-box;transform-origin:center;animation:ct2 40s linear infinite}@keyframes ct2{to{transform:rotate(-360deg)}}
.egg{position:relative;width:300px;height:300px;display:grid;place-items:center}
.egg span{width:230px;height:130px;border-radius:50%;background:radial-gradient(ellipse at 35% 35%,#fffdf8,#d8d2c6 45%,#6d675e);box-shadow:0 0 40px rgba(220,230,255,.25);animation:eg 2.2s ease-in-out infinite}
.egg i{position:absolute;width:310px;height:60px;border-radius:50%;border:2px solid rgba(200,220,255,.45);transform:rotate(-8deg)}
@keyframes eg{0%,100%{transform:scaleX(1)}50%{transform:scaleX(.58)}}
.belt{position:relative;width:320px;height:320px}.belt .ring{position:absolute;inset:0;animation:rt 120s linear infinite}
.belt .ring i{position:absolute;width:3px;height:3px;border-radius:50%;background:#bfe0ff}.belt .ring i.p{width:9px;height:9px;margin:-3px;background:#e7c7a8;box-shadow:0 0 8px #e7c7a8}
.belt .sun0{position:absolute;left:50%;top:50%;width:16px;height:16px;margin:-8px;border-radius:50%;background:#ffd27a;box-shadow:0 0 22px 8px rgba(255,190,80,.6)}
.belt .orb0{position:absolute;border:1px solid rgba(160,180,255,.3);border-radius:50%}
.met.scope span{position:absolute;left:50%;top:50%;font-size:110px;transform:translate(-50%,-50%);animation:fl 6s ease-in-out infinite;filter:drop-shadow(0 0 24px rgba(150,190,255,.6))}
.ph.site{position:relative;background:transparent;box-shadow:none;border-radius:50%;animation:none}.ph.site img{animation:none}
.pin{position:absolute;left:50%;top:50%;width:16px;height:16px;margin:-8px;border-radius:50%;background:#ff5a46;border:3px solid #fff;box-shadow:0 0 12px #ff5a46}
.pin::after{content:'';position:absolute;inset:-14px;border-radius:50%;border:3px solid #ff8a76;animation:pp 1.8s ease-out infinite}@keyframes pp{from{transform:scale(.3);opacity:1}to{transform:scale(1.6);opacity:0}}
.met.stb{background:radial-gradient(ellipse at 50% 50%,#121a3a,#05070f 70%)}
.orbstar{position:absolute;left:50%;top:50%;width:var(--z);height:var(--z);margin:calc(var(--z) / -2);border-radius:50%;background:radial-gradient(circle at 40% 38%,#fff 0,var(--c) 38%,color-mix(in srgb,var(--c) 60%,#000) 100%);
 box-shadow:0 0 40px 10px var(--c),0 0 120px 40px color-mix(in srgb,var(--c) 45%,transparent);animation:pl 4s ease-in-out infinite}
.ray{position:absolute;left:50%;top:50%;width:440px;height:440px;margin:-220px;border-radius:50%;background:repeating-conic-gradient(from 0deg,color-mix(in srgb,var(--c) 22%,transparent) 0 4deg,transparent 4deg 18deg);
 -webkit-mask:radial-gradient(circle,#000 20%,transparent 70%);mask:radial-gradient(circle,#000 20%,transparent 70%);animation:sp 60s linear infinite}
@keyframes pl{50%{transform:scale(1.04);filter:brightness(1.12)}}
.exo .hplanet{box-shadow:inset -50px -10px 60px rgba(0,0,0,.92),inset 8px 4px 24px rgba(255,255,255,.15),0 0 50px color-mix(in srgb,var(--c) 35%,transparent)}
.exstar{position:absolute;left:-60px;top:20px;width:120px;height:120px;border-radius:50%;background:radial-gradient(circle,#fff 0,var(--c) 35%,transparent 70%);filter:blur(2px);animation:pl 4s ease-in-out infinite}
.beam{position:absolute;left:50%;top:50%;width:600px;height:600px;margin:-300px;background:conic-gradient(from 0deg,transparent 0 80deg,rgba(190,215,255,.55) 88deg,transparent 96deg 260deg,rgba(190,215,255,.55) 268deg,transparent 276deg);animation:sp 1.2s linear infinite;-webkit-mask:radial-gradient(circle,#000 5%,transparent 65%);mask:radial-gradient(circle,#000 5%,transparent 65%)}
.bhx .disk{position:absolute;left:50%;top:50%;width:420px;height:420px;margin:-210px;border-radius:50%;background:conic-gradient(var(--c),#fff3d0,var(--c),#7a2a0a,var(--c),#fff3d0,var(--c));transform:scaleY(.28);filter:blur(3px);-webkit-mask:radial-gradient(circle,transparent 26%,#000 30%,#000 52%,transparent 70%);mask:radial-gradient(circle,transparent 26%,#000 30%,#000 52%,transparent 70%);animation:dk 3s linear infinite}
@keyframes dk{to{transform:scaleY(.28) rotate(360deg)}}
.bhx .ring2{position:absolute;left:50%;top:50%;width:132px;height:132px;margin:-66px;border-radius:50%;box-shadow:0 0 30px 10px var(--c),inset 0 0 18px 6px var(--c);animation:pl 3s ease-in-out infinite}
.bhx .hole{position:absolute;left:50%;top:50%;width:120px;height:120px;margin:-60px;border-radius:50%;background:#000}
.zod{width:min(360px,90vw);height:auto}.zod .zl line{stroke:#ffc861;stroke-width:2;opacity:.75;stroke-dasharray:600;stroke-dashoffset:600;animation:dr 3s ease forwards}
.zod .zs circle{fill:#fff;filter:drop-shadow(0 0 4px #bcd2ff);animation:tw 3s ease-in-out infinite}@keyframes dr{to{stroke-dashoffset:0}}
.ecl .sunE{position:absolute;left:50%;top:50%;width:150px;height:150px;margin:-75px;border-radius:50%;background:#fff6d8;box-shadow:0 0 30px 12px #ffe9a8,0 0 120px 50px rgba(255,240,200,.45);animation:cor 10s ease-in-out infinite}
.ecl .moonE{position:absolute;left:50%;top:50%;width:152px;height:152px;margin:-76px;border-radius:50%;background:#05070f;animation:mv 10s ease-in-out infinite}
@keyframes mv{0%{transform:translateX(-190px)}45%,55%{transform:none}100%{transform:translateX(190px)}}
@keyframes cor{0%,30%,70%,100%{box-shadow:0 0 30px 12px #ffe9a8,0 0 60px 20px rgba(255,240,200,.3)}45%,55%{box-shadow:0 0 18px 6px #fff,0 0 140px 60px rgba(220,230,255,.6)}}
.ecl .lunaE{position:absolute;left:50%;top:50%;width:180px;height:180px;margin:-90px;border-radius:50%;background:var(--tx) center/cover;animation:blood 10s ease-in-out infinite}
@keyframes blood{0%,100%{filter:none;box-shadow:0 0 40px rgba(255,255,255,.3)}40%,60%{filter:sepia(1) saturate(4) hue-rotate(-25deg) brightness(.55);box-shadow:0 0 50px rgba(200,60,30,.5)}}
.tv.nc{font-size:15px}.grid .tile{padding-right:34px}`;

function oHero(k, F) {
  const o = OBJ[k], h = o.hero, i = F ? 1 : 0, up = F ? '../../' : '../', r = rnd(k.length * 7919 + 13);
  if (h.t === 'photo') return `<div class="hero"><div class="ph${h.round || h.spin ? ' rnd' : ''}${h.spin ? ' spn' : ''}"><img src="${F ? '../' : ''}img/${h.img}" alt="${esc(o.name[i])}"></div></div>`;
  if (h.t === 'meteor') {
    let st = ''; for (let n = 0; n < 46; n++) st += `<s style="left:${(r() * 100).toFixed(1)}%;top:${(r() * 100).toFixed(1)}%;animation-delay:${(r() * 3).toFixed(1)}s"></s>`;
    let m = ''; for (let n = 0; n < 16; n++) m += `<i style="--a:${(8 + r() * 80).toFixed(0)}deg;--s:${(30 + r() * 160).toFixed(0)}px;--l:${(50 + r() * 70).toFixed(0)}px;--d:${(2.4 + r() * 2.6).toFixed(1)}s;--w:${(-r() * 5).toFixed(1)}s"></i>`;
    return `<div class="hero"><div class="met" style="--c:${h.c}">${st}${m}<b></b><em>${F ? 'Radiant : ' : 'Radiant: '}${esc(h.rad[i])}</em></div></div>`;
  }
  if (h.t === 'orbit') {
    const earth = `<span class="halo"></span><span class="hplanet" style="--tx:url(${up}tex/mini/earth-day.jpg)"></span>`;
    const mo = (rr, t, off, cls, dc) => `<span class="mo" style="--r:${rr}px;--t:${t}s;--o:${off}s"><span class="rot"><i class="${cls}"${dc ? ` style="--dc:${dc}"` : ''}></i></span></span>`;
    let m = '';
    if (h.mode === 'iss') m = mo(122, 4, 0, 'sat');
    if (h.mode === 'tiangong') m = mo(120, 4.4, -1, 'sat') ;
    if (h.mode === 'geo') m = mo(150, 40, 0, 'sat') + mo(150, 40, -13.3, 'sat') + mo(150, 40, -26.6, 'sat');
    if (h.mode === 'swarm') [[112, 3.2, '#9fe0ff', 10], [134, 7, '#ffe08a', 8], [150, 9, '#b6ffc4', 6]].forEach(([rr, t, c, n]) => { for (let j = 0; j < n; j++) m += mo(rr, t, (-t * j / n).toFixed(2), 'dot', c); });
    return `<div class="hero"><div class="sys">${earth}${m}</div></div>`;
  }
  if (h.t === 'lagrange') {
    const R = 120, c = 180, P = { L1: [R - 34, 0], L2: [R + 34, 0], L3: [R, 180], L4: [R, 60], L5: [R, -60] };
    const pt = Object.entries(P).map(([n, [rr, a]]) => { const x = c + rr * Math.cos(a * Math.PI / 180), y = c + rr * Math.sin(a * Math.PI / 180);
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="#ffd25a"/><text class="lb" x="${(x + 10).toFixed(1)}" y="${(y - 9).toFixed(1)}" fill="#ffe7a0" font-size="15" font-weight="700">${n}</text>`; }).join('');
    return `<div class="hero"><svg class="lag" viewBox="0 0 360 360" role="img" aria-label="${F ? 'Les cinq points de Lagrange du Soleil et de la Terre' : 'The five Lagrange points of the Sun and Earth'}">
<defs><radialGradient id="sg"><stop offset="0" stop-color="#fff3c4"/><stop offset=".45" stop-color="#ffc24a"/><stop offset="1" stop-color="#ff8a1a" stop-opacity="0"/></radialGradient>
<pattern id="et" patternUnits="objectBoundingBox" width="1" height="1"><image href="${up}tex/mini/earth-day.jpg" x="0" y="0" width="48" height="24" preserveAspectRatio="none"/></pattern></defs>
<circle cx="180" cy="180" r="${R}" fill="none" stroke="#7f93d8" stroke-opacity=".55" stroke-dasharray="3 5"/><circle cx="180" cy="180" r="46" fill="url(#sg)"/><circle cx="180" cy="180" r="20" fill="#ffd979"/>
<g class="spin"><circle cx="${c + R}" cy="${c}" r="11" fill="url(#et)" stroke="#9cc8ff" stroke-width="1"/>${pt}</g></svg></div>`;
  }
  if (h.t === 'site') return `<div class="hero"><div class="ph rnd site"><img src="${F ? '../' : ''}img/${h.img}" alt="${esc(o.name[i])}"><b class="pin"></b></div></div>`;
  if (h.t === 'star') { const sz = Math.round(110 + 90 * Math.min(1.3, h.k)); let st = ''; for (let n = 0; n < 40; n++) st += `<s style="left:${(r() * 100).toFixed(1)}%;top:${(r() * 100).toFixed(1)}%;animation-delay:${(r() * 3).toFixed(1)}s"></s>`;
    return `<div class="hero"><div class="met stb" style="--c:${h.c}">${st}<span class="ray"></span><span class="orbstar" style="--z:${sz}px"></span></div></div>`; }
  if (h.t === 'exo') { const bg = h.tex ? `url(${up}tex/mini/${h.tex}.jpg)` : `linear-gradient(90deg,${h.g[0]},${h.g[1]} 35%,${h.g[0]} 55%,${h.g[2]} 80%,${h.g[1]})`;
    return `<div class="hero"><div class="sys exo" style="--c:${h.star}"><span class="exstar"></span><span class="hplanet" style="--tx:${bg}"></span></div></div>`; }
  if (h.t === 'system') { let m = ''; for (let j = 0; j < h.n; j++) m += `<span class="mo" style="--r:${108 + j * 12}px;--t:${(2.2 + j * 1.6).toFixed(1)}s;--o:${(-j * 1.3).toFixed(1)}s"><span class="rot"><i style="background:radial-gradient(circle at 35% 35%,#e8d6c0,#8a6a52)"></i></span></span>`;
    return `<div class="hero"><div class="sys"><span class="halo" style="background:radial-gradient(circle,rgba(255,90,40,.3),transparent 70%)"></span><span class="orbstar" style="--c:${h.star};--z:110px;z-index:2"></span>${m}</div></div>`; }
  if (h.t === 'pulsar') return `<div class="hero"><div class="met stb" style="--c:#bcd6ff"><span class="beam"></span><span class="orbstar" style="--z:44px"></span></div></div>`;
  if (h.t === 'bh') return `<div class="hero"><div class="met stb bhx" style="--c:${h.c}">${h.quiet ? '' : '<span class="disk"></span>'}<span class="ring2"></span><span class="hole"></span>${h.quiet ? '<span class="mo" style="--r:150px;--t:8s;--o:0s"><span class="rot"><i style="background:radial-gradient(circle at 35% 35%,#fff7d0,#ffb347);box-shadow:0 0 18px #ffd27a"></i></span></span>' : ''}</div></div>`;
  if (h.t === 'zodiac') { const seg = CONST.lines[h.id] || []; const P = []; for (let j = 0; j < seg.length; j += 2) P.push([seg[j], seg[j + 1]]);
    const ra0 = (() => { let x = 0, y = 0; P.forEach(p => { x += Math.cos(p[0] * Math.PI / 180); y += Math.sin(p[0] * Math.PI / 180); }); return Math.atan2(y, x) * 180 / Math.PI; })();
    const de0 = P.reduce((t, p) => t + p[1], 0) / (P.length || 1), rad = Math.PI / 180;
    const pr = ([ra, de]) => { const a = (ra - ra0) * rad, d = de * rad, d0 = de0 * rad, c = Math.sin(d0) * Math.sin(d) + Math.cos(d0) * Math.cos(d) * Math.cos(a);
      return [-Math.cos(d) * Math.sin(a) / c, (Math.cos(d0) * Math.sin(d) - Math.sin(d0) * Math.cos(d) * Math.cos(a)) / c]; };
    const Q = P.map(pr), xs = Q.map(q => q[0]), ys = Q.map(q => q[1]), mnx = Math.min(...xs), mxx = Math.max(...xs), mny = Math.min(...ys), mxy = Math.max(...ys);
    const sc = 300 / Math.max(mxx - mnx, mxy - mny, 1e-6), ox = 180 - (mnx + mxx) / 2 * sc, oy = 180 + (mny + mxy) / 2 * sc, X = q => (ox + q[0] * sc).toFixed(1), Y = q => (oy - q[1] * sc).toFixed(1);
    let ln = '', dots = new Map(); for (let j = 0; j < Q.length; j += 2) { ln += `<line x1="${X(Q[j])}" y1="${Y(Q[j])}" x2="${X(Q[j + 1])}" y2="${Y(Q[j + 1])}"/>`; [Q[j], Q[j + 1]].forEach(q => dots.set(X(q) + ',' + Y(q), q)); }
    let st = ''; let n2 = 0; for (const [kk] of dots) { const [x, y] = kk.split(','); st += `<circle cx="${x}" cy="${y}" r="${(2.6 + r() * 2.4).toFixed(1)}" style="animation-delay:${(r() * 3).toFixed(1)}s"/>`; n2++; }
    let bg = ''; for (let j = 0; j < 60; j++) bg += `<circle cx="${(r() * 360).toFixed(0)}" cy="${(r() * 360).toFixed(0)}" r="${(.5 + r()).toFixed(1)}" fill="#cfd8ff" opacity="${(.2 + r() * .5).toFixed(2)}"/>`;
    return `<div class="hero"><svg class="zod" viewBox="0 0 360 360" role="img" aria-label="${esc(o.name[i])}"><rect width="360" height="360" rx="24" fill="#070b1c"/>${bg}<text x="180" y="205" text-anchor="middle" font-size="150" fill="#ffd27a" opacity=".12" style="font-family:'Segoe UI Symbol','DejaVu Sans',serif">${h.glyph}\uFE0E</text><g class="zl">${ln}</g><g class="zs">${st}</g></svg></div>`; }
  if (h.t === 'eclipse') return h.kind === 'solar' ? `<div class="hero"><div class="met stb ecl"><span class="sunE"></span><span class="moonE"></span></div></div>`
    : `<div class="hero"><div class="met stb ecl"><span class="lunaE" style="--tx:url(${up}tex/mini/moon.jpg)"></span></div></div>`;
  if (h.t === 'tex') return `<div class="hero"><div class="sys"><span class="halo"></span><span class="hplanet" style="--tx:url(${up}tex/mini/${h.tex}.jpg)"></span></div></div>`;
  if (h.t === 'scope') { let st = ''; for (let n = 0; n < 46; n++) st += `<s style="left:${(r() * 100).toFixed(1)}%;top:${(r() * 100).toFixed(1)}%;animation-delay:${(r() * 3).toFixed(1)}s"></s>`;
    return `<div class="hero"><div class="met scope" style="--c:#9fd0ff">${st}<span>🔭</span></div></div>`; }
  if (h.t === 'egg') return `<div class="hero"><div class="egg"><i></i><span></span></div></div>`;
  if (h.t === 'belt' || h.t === 'cloud') {
    let d = '';
    const n = h.t === 'belt' ? 240 : 420;
    for (let j = 0; j < n; j++) { const a = r() * Math.PI * 2, rr = h.t === 'belt' ? 112 + (r() - .5) * 34 + (r() - .5) * 14 : 70 + Math.sqrt(r()) * 88;
      d += `<i style="left:${(160 + rr * Math.cos(a)).toFixed(1)}px;top:${(160 + rr * Math.sin(a) * (h.t === 'belt' ? .95 : 1)).toFixed(1)}px;opacity:${(.35 + r() * .65).toFixed(2)}"></i>`; }
    if (h.t === 'belt') d += `<i class="p" style="left:${160 + 118}px;top:160px" title="Pluto"></i>`;
    const orbs = (h.t === 'belt' ? [36, 52, 66, 80] : [10, 14]).map(q => `<span class="orb0" style="left:${160 - q}px;top:${160 - q}px;width:${q * 2}px;height:${q * 2}px"></span>`).join('');
    return `<div class="hero"><div class="belt">${orbs}<div class="ring">${d}</div><span class="sun0"></span></div></div>`;
  }
  return '';
}

// ---------- the real 3D map, live, in a window next to the hero (the app in embed mode, loaded when it comes on screen) ----------
const THE = new Set(['Sun', 'Moon']);
function live(go, F, N, app) {
  const src = `../${F ? '../' : ''}?go=${encodeURIComponent(go)}&embed=1${F ? '&lang=fr' : ''}`;
  const pst = fs.existsSync(DOCS + `planets/img/live/${go}.jpg`) ? `${F ? '../' : ''}img/live/${go}.jpg` : '';
  return `<figure class="live${pst ? ' hasp' : ''}" data-src="${src}"${pst ? ` style="background-image:url(${pst})"` : ''}><span class="lvbadge">● ${F ? 'EN DIRECT DANS SPACE EXPLORER' : 'LIVE IN SPACE EXPLORER'}</span>
<div class="lvwait"><i></i>${F ? 'Le vrai ciel en 3D arrive…' : 'The real 3D sky is coming…'}</div>
<button type="button" class="lvtap">👆 ${F ? `Touchez pour explorer ${N.replace(/^(The|La|Le|Les) /, m => m.toLowerCase())} ici` : `Tap to explore ${N.replace(/^The /, 'the ')} here`}</button>
<div class="lvbar"><button type="button" class="lvfs" aria-label="${F ? 'Plein écran' : 'Full screen'}">⛶ ${F ? 'Plein écran' : 'Full screen'}</button><a href="${app}" class="lvapp">${F ? "Ouvrir l'appli complète ↗" : 'Open the full app ↗'}</a></div>
<figcaption>${F ? 'Faites-le tourner du doigt, pincez pour zoomer, touchez un nom pour y voler.' : 'Drag to turn it, pinch or scroll to zoom, tap a name to fly there.'}</figcaption></figure>`;
}
const LIVEJS = `<script>
(() => { const f = document.querySelector('.live'); if (!f) return;
  let fr = null, on = false;
  const load = () => { if (fr) return; fr = document.createElement('iframe'); fr.title = f.querySelector('.lvbadge').textContent; fr.allow = 'fullscreen'; fr.src = f.dataset.src; f.prepend(fr);
    setTimeout(() => f.classList.add('ready'), 45000); };
  addEventListener('message', e => { if (e.data === 'ss-embed-ready' && fr && e.source === fr.contentWindow) f.classList.add('ready'); });
  if ('IntersectionObserver' in window) new IntersectionObserver((es, o) => { if (es.some(x => x.isIntersecting)) { load(); o.disconnect(); } }, { rootMargin: '200px' }).observe(f); else load();
  const act = () => { load(); on = true; f.classList.add('act'); };
  f.querySelector('.lvtap').onclick = act;
  const full = () => { act(); const r = f.requestFullscreen || f.webkitRequestFullscreen;
    if (r && !document.fullscreenElement) r.call(f).catch?.(() => f.classList.add('max')); else if (!r) f.classList.toggle('max'); };
  f.querySelector('.lvfs').onclick = () => document.fullscreenElement ? document.exitFullscreen() : f.classList.contains('max') ? f.classList.remove('max') : full();
  document.querySelectorAll('[data-livefull]').forEach(a => a.onclick = e => { e.preventDefault(); f.scrollIntoView({ block: 'center' }); full(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') f.classList.remove('max'); });
})();
</script>`;

const NUMSTART = /^(About |Up to |Usually about |More than |Less than |Environ |Jusqu'à |En général environ |Plus de |Moins de )?\d/;
function objPage(k, F) {
  const o = OBJ[k], i = F ? 1 : 0, N = o.name[i], ns = N.replace(/^(The|La|Le|Les) /, m => m.toLowerCase());
  const url = `${SITE}planets/${F ? 'fr/' : ''}${o.slug}.html`, alt = `${SITE}planets/${F ? '' : 'fr/'}${o.slug}.html`;
  const app = `../${F ? '../' : ''}?go=${encodeURIComponent(o.go)}${F ? '&lang=fr' : ''}&ref=planet-page-${o.slug}`;
  const title = F ? `${N} : faits, histoire, photos et quiz` : `${N}: facts, history, photos and quiz`;
  const desc = o.intro[i];
  let body = `<div class="duo">${oHero(k, F)}${live(o.go, F, N, app)}</div><p><span class="badge" style="background:#ffd27a">${esc(o.kind[i].charAt(0).toUpperCase() + o.kind[i].slice(1))}</span></p><p class="lead">${esc(o.intro[i])}</p>`;
  body += `<h2>${F ? 'Les chiffres clés' : 'Key numbers'}</h2><div class="grid">${o.tiles.map(t => { const v = t[3 + i];
    return `<div class="tile"><span class="ti">${t[0]}</span><b>${esc(t[1 + i])}</b><span class="tv${NUMSTART.test(v) ? '' : ' nc'}">${esc(v)}</span></div>`; }).join('')}</div>
<h2>${F ? 'À savoir' : 'Good to know'}</h2><ul>${o.facts.map(f => `<li>${esc(f[i])}</li>`).join('')}</ul>`;
  body += extras(k, F, N, i);
  const fam = Object.keys(OBJ).filter(x => OBJ[x].lane === o.lane && x !== k);
  if (o.lane === 'dwarf') fam.push('Ceres', 'Pluto');
  const LANE = { dwarf: ['More dwarf planets', 'Autres planètes naines'], small: ['More comets, asteroids and visitors', 'Autres comètes, astéroïdes et visiteurs'],
    meteor: ['More meteor showers', "Autres pluies d'étoiles filantes"], earth: ['More around Earth', 'Autour de la Terre'],
    moons: ['More moons', 'Autres lunes'], craft: ['More spacecraft', 'Autres sondes'], scope: ['More space telescopes', 'Autres télescopes spatiaux'],
    artemis: ['Astronauts and Artemis', 'Astronautes et Artemis'], landing: ['More Moon landing sites', "Autres sites d'alunissage"], launch: ['More launch sites', 'Autres bases de lancement'],
    stars: ['More stars', 'Autres étoiles'], exo: ['More exoplanets', 'Autres exoplanètes'], horror: ['More from the Galaxy of Horrors', 'Encore la galaxie des horreurs'],
    neb: ['More star clusters and nebulae', "Autres amas d'étoiles et nébuleuses"], bh: ['More black holes', 'Autres trous noirs'], gal: ['More galaxies', 'Autres galaxies'],
    zodiac: ['The other zodiac constellations', 'Les autres constellations du zodiaque'], events: ['More big sky events', 'Autres grands événements du ciel'] }[o.lane];
  body += `<a class="go" href="${app}" data-livefull>🔭 ${F ? `Voir ${ns} en 3D, en plein écran` : `See ${ns} in 3D, full screen`}</a>
<h2>${LANE[i]}</h2><div class="nav">${fam.map(x => `<a href="${slug(x)}.html">${esc(name(x, F))}</a>`).join('')}<a href="index.html">${F ? 'Tout voir' : 'See everything'} →</a></div>`;
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', name: title, url, inLanguage: F ? 'fr' : 'en', description: desc, isPartOf: { '@type': 'WebSite', name: 'Space Explorer – Midnight Satellite', url: SITE } },
    { '@type': 'FAQPage', mainEntity: o.quiz.map(q => ({ '@type': 'Question', name: q[i], acceptedAnswer: { '@type': 'Answer', text: q[2 + i][0] } })) }] };
  const card = `planets/img/og/${F ? 'fr/' : ''}${o.slug}.jpg`;
  CARDS.push({ out: card, name: N, kind: o.kind[i], fr: !!F, photo: o.photos && o.photos.length ? `planets/img/${o.photos[0].file}` : `planets/img/tile/${o.slug}.jpg` });
  const img = fs.existsSync(DOCS + card) ? SITE + card : o.photos && o.photos.length ? `${SITE}planets/img/${o.photos[0].file}` : `${SITE}planets/img/tile/${o.slug}.jpg`;
  if (F) body = body.replace(/ ([?:!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
  body += EXTRA_JS + ANIM_JS;
  return `<!DOCTYPE html>
<html lang="${F ? 'fr' : 'en'}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} – Space Explorer</title>
<meta name="description" content="${esc(desc.slice(0, 300))}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="${F ? 'fr' : 'en'}" href="${url}"><link rel="alternate" hreflang="${F ? 'en' : 'fr'}" href="${alt}"><link rel="alternate" hreflang="x-default" href="${SITE}planets/${o.slug}.html">
<meta property="og:type" content="article"><meta property="og:site_name" content="Midnight Satellite"><meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc.slice(0, 200))}"><meta property="og:image" content="${img}">
<meta name="twitter:card" content="summary_large_image"><link rel="icon" href="../${F ? '../' : ''}icon-192.png">
<style>${CSS}\n${OCSS}</style>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
${GC}</head><body><div class="wrap">
<header><a class="msbrand" href="https://midnightsatellite.space/${F ? 'explorateur' : 'explorer'}/">🌙 Midnight Satellite<svg class="mslogo" viewBox="0 0 140 90" aria-hidden="true" style="width:46px;height:30px;vertical-align:middle;margin-left:8px;overflow:visible"><rect x="4" y="30" width="38" height="26" rx="3" fill="#3a5bd9" stroke="#9cc0ff" stroke-width="3"/><path d="M17 30v26M30 30v26M4 43h38" stroke="#9cc0ff" stroke-width="2"/><rect x="98" y="30" width="38" height="26" rx="3" fill="#3a5bd9" stroke="#9cc0ff" stroke-width="3"/><path d="M111 30v26M124 30v26M98 43h38" stroke="#9cc0ff" stroke-width="2"/><rect x="42" y="40" width="10" height="6" fill="#cfd6ef"/><rect x="88" y="40" width="10" height="6" fill="#cfd6ef"/><rect x="50" y="22" width="40" height="44" rx="12" fill="#ffd66b" stroke="#fff3c4" stroke-width="2"/><circle cx="62" cy="40" r="4.5" fill="#1a1530"/><circle cx="78" cy="40" r="4.5" fill="#1a1530"/><path d="M62 51q8 7 16 0" stroke="#1a1530" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M70 22V8" stroke="#cfd6ef" stroke-width="3" stroke-linecap="round"/><circle class="msblink" cx="70" cy="7" r="5.5" fill="#ff6b6b"/></svg></a><a href="index.html">🪐 ${F ? 'Tout l\'espace en 3D' : 'All of space in 3D'}</a><a href="${F ? '../../sky.html?lang=fr' : '../sky.html'}">🌙 ${F ? 'Le ciel ce soir' : 'Tonight\'s sky'}</a><nav class="mslang" aria-label="Language / Langue"><a href="${F ? '../' : ''}${o.slug}.html" hreflang="en" lang="en">English</a><span aria-hidden="true">-</span><a href="${F ? '' : 'fr/'}${o.slug}.html" hreflang="fr" lang="fr">Français</a></nav></header>
<h1>${esc(F ? title.replace(/ ([?:!])/g, '\u00a0$1') : title)}</h1>
${body}
${LIVEJS}
<footer>Space Explorer · Midnight Satellite™ · <a href="https://midnightsatellite.space/explorer/">${F ? 'À propos' : 'About'}</a> · <a href="https://www.youtube.com/@MidnightSatellite${F ? 'FR' : ''}">YouTube</a></footer>
</div></body></html>
`;
}

fs.mkdirSync(DOCS + 'planets/fr', { recursive: true });
// Tonight's sky (docs/sky.html): same look as the world pages; live maths in scripts/sky_math.js, page in scripts/sky_template.html
fs.writeFileSync(DOCS + 'sky.html', fs.readFileSync(new URL('./sky_template.html', import.meta.url), 'utf8')
  .replace('%%CSS%%', () => CSS).replace('%%MATH%%', () => fs.readFileSync(new URL('./sky_math.js', import.meta.url), 'utf8')));
let n = 0;
for (const F of [false, true]) {
  for (const k of ORDER) { if (!W[k] && !FACTS[k]) continue; fs.writeFileSync(DOCS + `planets/${F ? 'fr/' : ''}${slug(k)}.html`, page(k, F)); n++; }
  for (const k in OBJ) { fs.writeFileSync(DOCS + `planets/${F ? 'fr/' : ''}${OBJ[k].slug}.html`, objPage(k, F)); n++; }
  // the index pages (planets/index.html, fr/index.html) are built by scripts/make_worlds_index.py
}
// sitemap: the app, the planet pages, the galaxy map, tonight's sky and the lessons
const today = new Date().toISOString().slice(0, 10);
// the lessons (docs/learn, EN and FR) and the other stand-alone pages are listed too
const LEARN = ['learn/', 'learn/fr/'].flatMap(d => fs.readdirSync(DOCS + d).filter(f => f.endsWith('.html')).sort()
  .map(f => `${SITE}${d}${f === 'index.html' ? '' : f}`));
const urls = [SITE, `${SITE}?lang=fr`, `${SITE}planets/`, `${SITE}planets/fr/`, `${SITE}galaxies.html`, `${SITE}galaxies.html?lang=fr`,
  `${SITE}sky.html`, `${SITE}sky.html?lang=fr`, `${SITE}iss-tonight.html`, `${SITE}iss-tonight.html?lang=fr`, ...LEARN,
  ...[...ORDER, ...Object.keys(OBJ)].flatMap(k => [`${SITE}planets/${slug(k)}.html`, `${SITE}planets/fr/${slug(k)}.html`])];
fs.writeFileSync(new URL('./og_cards.json', import.meta.url), JSON.stringify(CARDS, null, 0).replace(/},{/g, '},\n{'));
fs.writeFileSync(DOCS + 'sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${esc(u)}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
console.log(`${n} planet and object pages, sitemap with ${urls.length} addresses`);
