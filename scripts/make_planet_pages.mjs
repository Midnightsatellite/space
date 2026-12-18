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
const EXTRA = JSON.parse(fs.readFileSync(new URL('./world_extras.json', import.meta.url), 'utf8'));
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
const name = (k, F) => F ? (NAMES_FR[k] || k) : k;
const slug = k => k.toLowerCase();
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

const CSS = `body{margin:0;background:#070b1c;color:#e8ecff;font:16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif}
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
.q button.ok{background:#3fae6a;border-color:#3fae6a}.q button.no{background:#c0392b;border-color:#c0392b}.score{font-weight:800;color:#ffd27a;font-size:18px}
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
  if (x.photos) h += `<h2>📸 ${F ? 'Les vraies photos' : 'Real photos'}</h2><div class="photos">${x.photos.map(ph => `<figure><img loading="lazy" src="${F ? '../' : ''}img/${ph.file}" alt="${esc(ph[F ? 'fr' : 'en'])}"><figcaption>${esc(ph[F ? 'fr' : 'en'])}<small>${esc(ph.credit)}</small></figcaption></figure>`).join('')}</div>`;
  if (x.timeline) h += `<h2>🕰️ ${F ? 'Son histoire' : 'Its story'}</h2><ol class="tl">${x.timeline.map(t => `<li><b>${esc(t[0].split('|')[F && t[0].includes('|') ? 1 : 0])}</b>${esc(t[1 + i])}</li>`).join('')}</ol>`;
  if (x.you) { const y = x.you.year, g = x.you.gravity, gtxt = F ? String(g).replace('.', ',') : String(g), ytxt = y ? (F ? String(y).replace('.', ',') : String(y)) : '';
    h += `<h2>⚖️ ${F ? `Et vous, sur ${le(k, F)} ?` : `You on ${N}`}</h2><div class="you" data-g="${g}" data-y="${y || ''}">
<label>${F ? 'Votre poids sur Terre' : 'Your weight on Earth'} <input type="number" min="1" max="300" value="30" data-w> kg → <output data-ow></output></label>
${y ? `<label>${F ? 'Votre âge' : 'Your age'} <input type="number" min="1" max="120" value="10" data-a> ${F ? 'ans' : 'years'} → <output data-oa></output></label>` : ''}
<div class="sub">${F ? `Sur ${le(k, F)}, la gravité vaut ${gtxt} fois celle de la Terre${y ? `, et une année y dure ${ytxt} années terrestres` : ''}.` : `On ${N}, gravity is ${gtxt} times Earth's${y ? `, and one year lasts ${ytxt} Earth years` : ''}.`}</div></div>`; }
  const qz = p ? p.quiz : x.quiz;
  if (qz) h += `<h2>❓ ${F ? 'Le quiz' : 'Quiz'}</h2><div class="quiz" data-quiz>${qz.map((q, n) => `<div class="q"><p>${n + 1}. ${esc(q[i])}</p>${q[2 + i].map((a, j) => `<button type="button" data-r="${j === 0 ? 1 : 0}">${esc(a)}</button>`).join('')}</div>`).join('')}
<div class="score" data-score></div>${p ? `<a class="go" href="${up}?${F ? 'lang=fr&' : ''}open=passport&planet=${k}&ref=planet-page-quiz">🛂 ${F ? 'Gagnez le tampon dans le Passeport des planètes' : 'Win the stamp in the Planet Passport'} →</a>` : ''}</div>`;
  if (x.next) h += `<h2>🧭 ${F ? 'À explorer ensuite' : 'Explore next'}</h2><div class="next">${x.next.map(n => `<a href="${slug(n)}.html"><i style="--tx:url(${up}tex/mini/${MINI[n] || slug(n)}.jpg)"></i>${esc(name(n, F))}</a>`).join('')}</div>`;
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
        document.querySelector('[data-score]').textContent = (document.documentElement.lang === 'fr' ? 'Score : ' : 'Score: ') + n + ' / ' + all.length + ' ' + '⭐'.repeat(n); } }); });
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
    const v = t.querySelector('.tv'); if (!v || matchMedia('(prefers-reduced-motion: reduce)').matches) return; const txt = v.textContent, m = txt.match(/\\d[\\d,. \\u202f\\u00a0]*\\d|\\d/); if (!m) return;
    const raw = m[0], tsp = /\\d[ \\u202f\\u00a0]\\d{3}/.test(raw) ? '\\u202f' : (/,\\d{3}(?!\\d)/.test(raw) && !/\\./.test(raw) ? ',' : ''), dm = raw.match(/[.,](\\d{1,2})$/), dec = !tsp && dm ? dm[1].length : 0, dch = dec ? raw.slice(-dec - 1, -dec) : '';
    const target = parseFloat(raw.replace(/[ \\u202f\\u00a0]/g, '').replace(tsp === ',' ? /,/g : /$^/, '').replace(',', '.')); if (!isFinite(target)) return; const t0 = performance.now(), D = 1100;
    const fmt = x => { let s = dec ? x.toFixed(dec) : String(Math.round(x)); if (dch === ',') s = s.replace('.', ','); if (tsp) s = s.replace(/\\B(?=(\\d{3})+(?!\\d))/g, tsp); return s; };
    const step = now => { const k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 3); v.textContent = txt.replace(raw, fmt(target * e)); if (k < 1) requestAnimationFrame(step); else v.textContent = txt; };
    requestAnimationFrame(step); }));
})();
</script>`;

function page(k, F) {
  const i = F ? 1 : 0, w = W[k], d = FACTS[k], N = name(k, F), kind = KINDNAME[k]?.[i] || (F ? 'planète' : 'planet');
  const url = `${SITE}planets/${F ? 'fr/' : ''}${slug(k)}.html`, alt = `${SITE}planets/${F ? '' : 'fr/'}${slug(k)}.html`;
  const app = `../${F ? '../' : ''}?go=${encodeURIComponent(k)}&inside=1${F ? '&lang=fr' : ''}&ref=planet-page-${slug(k)}`;
  const title = F ? `${N} en 3D : ce qu'il y a à l'intérieur, chiffres et faits` : `${N} in 3D: what's inside, facts and numbers`;
  const intro = d ? d.intro[i] : (F ? `${N} est une ${kind}. Voici ce que les missions spatiales nous ont appris de son intérieur.` : `${N} is a ${kind}. Here is what space missions have taught us about its inside.`);
  const desc = (F ? `Explorez ${le(k, F)} en 3D, gratuitement : ses couches de l'intérieur, de la surface au cœur, et ses chiffres clés. ` : `Explore ${N} in 3D for free: its layers from the surface to the core, and its key numbers. `) + intro;
  let body = hero(k, F, w) + `<p class="lead">${esc(intro)}</p>
<a class="go" href="${app}">🔭 ${F ? `Explorer ${le(k, F)} en 3D` : `Explore ${N} in 3D`} →</a>
<div class="sub">${F ? 'Gratuit, sans inscription, sur téléphone ou ordinateur.' : 'Free, no sign-up, on phone or computer.'}</div>`;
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
  body += `<a class="go" href="${app}">🔭 ${F ? `Voir ${le(k, F)} en 3D` : `See ${N} in 3D`} →</a>
<h2>${F ? 'Autres mondes' : 'More worlds'}</h2><div class="nav">${ORDER.filter(x => x !== k).map(x => `<a href="${slug(x)}.html">${esc(name(x, F))}</a>`).join('')}</div>`;
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', name: title, url, inLanguage: F ? 'fr' : 'en', description: desc, isPartOf: { '@type': 'WebSite', name: 'Space Explorer – Midnight Satellite', url: SITE } },
    ...(faq.length ? [{ '@type': 'FAQPage', mainEntity: faq.slice(0, 4).map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }] : [])] };
  const img = fs.existsSync(DOCS + `s/img/${k}.jpg`) ? `${SITE}s/img/${k}.jpg` : `${SITE}og.jpg`;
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
<header><a href="index.html">🪐 ${F ? 'Les mondes en 3D' : 'Worlds in 3D'}</a><a href="${F ? '../' : 'fr/'}${slug(k)}.html">${F ? 'English' : 'Français'}</a></header>
<h1>${esc(F ? title.replace(/ ([?:!])/g, '\u00a0$1') : title)}</h1>
${body}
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
<style>${CSS}</style>${GC}</head><body><div class="wrap"><header><a href="../${F ? '../' : ''}">🔭 Space Explorer</a><a href="${F ? '../' : 'fr/'}">${F ? 'English' : 'Français'}</a></header>
<h1>${esc(t)}</h1><p class="lead">${F ? 'Choisissez un monde : chaque page montre ses couches, ses chiffres clés, et l\'ouvre en 3D dans Space Explorer.' : 'Pick a world: each page shows its layers and key numbers, and opens it in 3D in Space Explorer.'}</p>
<div class="nav">${cards}</div><a class="go" href="../${F ? '../?lang=fr&' : '?'}ref=planets-index">🔭 ${F ? 'Ouvrir Space Explorer' : 'Open Space Explorer'} →</a>
<footer>Space Explorer · Midnight Satellite™</footer></div></body></html>
`;
}
fs.mkdirSync(DOCS + 'planets/fr', { recursive: true });
let n = 0;
for (const F of [false, true]) {
  for (const k of ORDER) { if (!W[k] && !FACTS[k]) continue; fs.writeFileSync(DOCS + `planets/${F ? 'fr/' : ''}${slug(k)}.html`, page(k, F)); n++; }
  // the index pages (planets/index.html, fr/index.html) are built by scripts/make_worlds_index.py
}
// sitemap: the app, the planet pages and the share pages
const today = new Date().toISOString().slice(0, 10);
const urls = [SITE, `${SITE}?lang=fr`, `${SITE}planets/`, `${SITE}planets/fr/`, `${SITE}galaxies.html`,
  ...ORDER.flatMap(k => [`${SITE}planets/${slug(k)}.html`, `${SITE}planets/fr/${slug(k)}.html`])];
fs.writeFileSync(DOCS + 'sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${esc(u)}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
console.log(`${n} planet pages, sitemap with ${urls.length} addresses`);
