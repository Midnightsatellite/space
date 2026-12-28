// =====================================================================
// 🌌 Galaxy Match / Galaxie Match — a match-3 journey through real galaxies
// Swap two neighbours to line up 3 or more. 4 in a row = ☄️ comet (clears a line),
// L or T shape = 💥 supernova (clears around it), 5 in a row = 🕳️ black hole (clears a colour).
// 8 galaxies × 10 levels. Finish a galaxy to win its collectable card.
// Every day: a daily reward, a 🔥 streak and a 🌟 star of the day level.
// Progress is saved in this browser (works offline). Link: ?open=match
// =====================================================================
const SS = window.SS;
const $ = id => document.getElementById(id);
const fr = () => SS.lang === 'fr';
const T = (en, f) => (fr() ? f : en);
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };
const KEY = 'ms_gm';
const load = () => { try { return Object.assign({ lvl: 1, stars: {}, best: {}, boost: { rocket: 2, shuffle: 1 }, day: '', streak: 0, daily: '', cards: [] }, JSON.parse(store.get(KEY) || '{}')); } catch { return { lvl: 1, stars: {}, best: {}, boost: { rocket: 2, shuffle: 1 }, day: '', streak: 0, daily: '', cards: [] }; } };
let save = load();
const persist = () => store.set(KEY, JSON.stringify(save));
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const yesterday = () => { const d = new Date(Date.now() - 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// [EN, FR, type EN, type FR, distance EN, distance FR, fact EN, fact FR, colour A, colour B]
const GALAXIES = [
  ['Milky Way', 'Voie lactée', 'Barred spiral', 'Spirale barrée', 'You are here!', 'Tu es ici !', 'Our home galaxy has 100 to 400 billion stars. The Sun takes about 230 million years to go around it once.', 'Notre galaxie a entre 100 et 400 milliards d\'étoiles. Le Soleil met environ 230 millions d\'années pour en faire le tour.', '#3b2a7a', '#0b1030'],
  ['Andromeda', 'Andromède', 'Spiral', 'Spirale', '2.5 million light-years', '2,5 millions d\'années-lumière', 'The nearest big galaxy. In about 4.5 billion years it will crash into the Milky Way and they will merge.', 'La grande galaxie la plus proche. Dans environ 4,5 milliards d\'années, elle percutera la Voie lactée et elles fusionneront.', '#4a2a6a', '#0d0a2a'],
  ['Large Magellanic Cloud', 'Grand Nuage de Magellan', 'Irregular dwarf', 'Naine irrégulière', '160,000 light-years', '160 000 années-lumière', 'A small galaxy that goes around the Milky Way. You can see it with your eyes from the southern half of the Earth.', 'Une petite galaxie qui tourne autour de la Voie lactée. On la voit à l\'œil nu depuis l\'hémisphère sud.', '#1f4a6b', '#06142a'],
  ['Triangulum', 'Galaxie du Triangle', 'Spiral', 'Spirale', '2.7 million light-years', '2,7 millions d\'années-lumière', 'The third biggest galaxy near us. On a very dark night it is one of the farthest things you can see without a telescope.', 'La troisième plus grande galaxie près de nous. Par une nuit très noire, c\'est l\'une des choses les plus lointaines visibles sans télescope.', '#2a5a4a', '#061a14'],
  ['Whirlpool', 'Galaxie du Tourbillon', 'Grand-design spiral', 'Spirale à grand dessin', '31 million light-years', '31 millions d\'années-lumière', 'Its two perfect arms are pulled by a small companion galaxy that is passing by.', 'Ses deux bras parfaits sont tirés par une petite galaxie voisine qui passe à côté.', '#2a3f7a', '#080d2a'],
  ['Sombrero', 'Galaxie du Sombrero', 'Spiral seen edge-on', 'Spirale vue de profil', '31 million light-years', '31 millions d\'années-lumière', 'A bright middle and a dark ring of dust make it look like a Mexican hat.', 'Un centre très brillant et un anneau de poussière sombre lui donnent l\'air d\'un chapeau mexicain.', '#6a4a2a', '#1a1006'],
  ['M87', 'M87', 'Giant elliptical', 'Elliptique géante', '53 million light-years', '53 millions d\'années-lumière', 'Its giant black hole was the first ever photographed, in 2019. It is 6.5 billion times heavier than the Sun.', 'Son trou noir géant a été le tout premier photographié, en 2019. Il est 6,5 milliards de fois plus lourd que le Soleil.', '#6a2a3a', '#1a060c'],
  ['Cartwheel', 'Galaxie de la Roue de chariot', 'Ring galaxy', 'Galaxie annulaire', '500 million light-years', '500 millions d\'années-lumière', 'A smaller galaxy shot right through it, making a ring of new stars like a ripple in a pond.', 'Une galaxie plus petite l\'a traversée de part en part, créant un anneau d\'étoiles neuves, comme une vague dans une mare.', '#2a6a6a', '#061a1a'],
];
const PER = 10, MAXL = GALAXIES.length * PER;
const galOf = l => Math.min(GALAXIES.length - 1, Math.floor((l - 1) / PER));

// Level rules: score goal or space-dust goal, number of moves, number of colours
function rules(l, daily) {
  if (daily) return { moves: 22, kind: 'score', goal: 4000, cols: 6, dust: 0 };
  const g = galOf(l), k = (l - 1) % PER, d = k < 3 ? 0 : k < 7 ? 1 : 2;   // each galaxy: 3 normal, 4 hard, 3 extra hard levels
  const dustLvl = k % 3 === 2;
  return { d, moves: (dustLvl ? 22 : 14) + Math.floor(g / 2) - d, kind: dustLvl ? 'dust' : 'score', goal: dustLvl ? 0 : 1300 + l * 170 + g * 350 + d * 350, cols: l <= 2 ? 5 : 6, dust: dustLvl ? Math.min(24, 8 + g * 2 + Math.floor(k / 2)) : 0 };
}

// ---------- Look ----------
const css = document.createElement('style');
css.textContent = `
#gm{position:fixed;inset:0;z-index:4002;display:none;flex-direction:column;color:#fff;font-family:'Space Grotesk',system-ui,sans-serif;background:#0b1030;user-select:none;-webkit-user-select:none}
#gm.on{display:flex}
#gm .gzTop{display:flex;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top)) 14px 8px}
#gm .gzTop h3{margin:0;flex:1;font-size:18px;color:#ffe08a}
#gm .gzTop button{flex:none;width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;font-size:18px;cursor:pointer}
#gm .gmMap{flex:1;overflow:auto;padding:0 14px calc(20px + env(safe-area-inset-bottom));-webkit-overflow-scrolling:touch}
#gm .gmBar{display:flex;gap:8px;flex-wrap:wrap;margin:2px 0 12px}
#gm .gmBar span,#gm .gmBar button{font:700 13px 'Space Grotesk',sans-serif;border-radius:999px;padding:7px 12px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.2);color:#fff}
#gm .gmBar button{cursor:pointer;background:#ffd66b;color:#1a1530;border-color:#ffd66b}
#gm .gal{border-radius:18px;padding:14px;margin-bottom:14px;border:1px solid rgba(255,255,255,.15)}
#gm .gal h4{margin:0;font-size:18px}
#gm .gal .t{font-size:12px;color:#c9d0f5;margin:2px 0 10px}
#gm .lv{display:grid;grid-template-columns:repeat(5,1fr);gap:10px}
#gm .lv button{aspect-ratio:1;border-radius:50%;border:2px solid rgba(255,255,255,.35);background:rgba(255,255,255,.08);color:#fff;font:700 16px 'Space Grotesk',sans-serif;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.1}
#gm .lv button small{font-size:9px;letter-spacing:-1px;color:#ffe08a}
#gm .lv button.done{background:rgba(255,214,107,.25);border-color:#ffd66b}
#gm .lv button.cur{background:#ffd66b;color:#1a1530;border-color:#fff;box-shadow:0 0 0 4px rgba(255,214,107,.35);animation:gmPulse 1.6s infinite}
#gm .lv button[disabled]{opacity:.35;cursor:default}
@keyframes gmPulse{50%{box-shadow:0 0 0 10px rgba(255,214,107,0)}}
#gm .gmPlay{flex:1;position:relative;min-height:0;display:none}
#gm.playing .gmPlay{display:block}#gm.playing .gmMap{display:none}
#gm canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
#gm .gmBoost{position:absolute;left:0;right:0;bottom:calc(10px + env(safe-area-inset-bottom));display:flex;gap:10px;justify-content:center;z-index:2}
#gm .gmBoost button{font:700 14px 'Space Grotesk',sans-serif;padding:10px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.3);background:rgba(20,26,80,.85);color:#fff;cursor:pointer}
#gm .gmBoost button.on{background:#ffd66b;color:#1a1530}
#gm .gmMsg{position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:rgba(5,7,26,.84);padding:16px;text-align:center;z-index:6;overflow:auto}
#gm .gmMsg.on{display:flex}
#gm .gmMsg>div{max-width:360px;width:100%}
#gm .gmMsg h4{margin:0 0 8px;font-size:26px;color:#ffe08a}
#gm .gmMsg p{margin:0 0 12px;font-size:15px;color:#dde3ff;line-height:1.45}
#gm .gmMsg .big{font-size:40px;letter-spacing:4px;margin:4px 0 10px}
#gm .gcard{border-radius:18px;padding:16px;margin:8px auto 14px;text-align:left;border:2px solid #ffd66b;box-shadow:0 0 30px rgba(255,214,107,.3)}
#gm .gcard b{font-size:20px;color:#ffe08a}#gm .gcard i{display:block;font-style:normal;font-size:13px;color:#c9d0f5;margin:2px 0 8px}
#gm .gcols{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
#gm .gcols .gcard{margin:0}
#gm .see3d{display:inline-block;margin-top:10px;padding:7px 12px;border-radius:999px;background:rgba(0,0,0,.35);color:#ffe08a;font-weight:700;font-size:13px;text-decoration:none}
#gm .gcols .gcard.lock{border-color:rgba(255,255,255,.2);box-shadow:none;opacity:.45}
#gm .gzB{font:700 15px 'Space Grotesk',system-ui,sans-serif;padding:10px 16px;border-radius:999px;border:0;background:#ffd66b;color:#1a1530;cursor:pointer;margin:4px}
#gm .gzB.ghost{background:rgba(255,255,255,.12);color:#fff}
body.gmOn #sheet,body.gmOn #tabbar{visibility:hidden}
`;
document.head.append(css);

const W0 = document.createElement('div'); W0.id = 'gm'; W0.setAttribute('role', 'dialog'); W0.setAttribute('aria-modal', 'true');
W0.innerHTML = `<div class="gzTop"><button type="button" data-a="back">‹</button><h3></h3><button type="button" data-a="close">✕</button></div>
<div class="gmMap"></div><div class="gmPlay"><canvas></canvas><div class="gmBoost"></div></div><div class="gmMsg"><div></div></div>`;
document.body.append(W0);
const mapEl = W0.querySelector('.gmMap'), playEl = W0.querySelector('.gmPlay'), cv = W0.querySelector('canvas'), ctx = cv.getContext('2d'), boostEl = W0.querySelector('.gmBoost'), msg = W0.querySelector('.gmMsg'), msgIn = msg.firstElementChild, title = W0.querySelector('h3');
const say = (h, body, btns) => { msgIn.innerHTML = `<h4>${h}</h4>${body}` + btns.map(([l, c]) => `<button type="button" class="gzB ${c || ''}">${l}</button>`).join(''); msg.classList.add('on'); return [...msgIn.querySelectorAll(':scope > button')]; };
const unsay = () => msg.classList.remove('on');
const MAP3D = { 'Milky Way': 'Milky Way', Andromeda: 'Andromeda', 'Large Magellanic Cloud': 'Large Magellanic', Triangulum: 'Triangulum', Whirlpool: 'Whirlpool', Sombrero: 'Sombrero', M87: 'M87' };
const see3d = g => MAP3D[g[0]] ? `<a class="see3d" href="galaxies.html?focus=${encodeURIComponent(MAP3D[g[0]])}&lang=${fr() ? 'fr' : 'en'}&ref=match-card">🔭 ${T('See it on the 3D galaxy map', 'La voir sur la carte 3D des galaxies')}</a>` : '';
const galCard = (g, lock) => `<div class="gcard ${lock ? 'lock' : ''}" style="background:radial-gradient(ellipse at 30% 20%,${g[8]},${g[9]})"><span style="font-size:30px">🌌</span><br><b>${lock ? '???' : T(g[0], g[1])}</b><i>${lock ? T('Finish its 10 levels to unlock', 'Termine ses 10 niveaux pour la débloquer') : `${T(g[2], g[3])} · ${T(g[4], g[5])}`}</i>${lock ? '' : `<span style="font-size:14px;line-height:1.4">${T(g[6], g[7])}</span>${see3d(g)}`}</div>`;

// =====================================================================
// Map, daily reward, collection
// =====================================================================
function daily() {
  const d = today(); if (save.day === d) return false; const first = !save.day;
  save.streak = save.day === yesterday() ? save.streak + 1 : 1; save.day = d;
  const big = save.streak % 7 === 0; save.boost.rocket += big ? 3 : 1; save.boost.shuffle += big ? 2 : 1; persist(); SS.coins?.add(big ? 10 : 3); SS.pg?.add(5);
  const g = GALAXIES[(new Date().getDate()) % GALAXIES.length];
  const bs = say(`🔥 ${T('Day', 'Jour')} ${save.streak}!`, `<p>${big ? T('A whole week! Big reward:', 'Une semaine entière ! Grosse récompense :') : (first ? T('Welcome, explorer! Your first daily reward:', 'Bienvenue, explorateur ! Ta première récompense du jour :') : T('Welcome back, explorer! Your daily reward:', 'Content de te revoir, explorateur ! Ta récompense du jour :'))}</p><div class="big">🚀×${big ? 3 : 1} 🌀×${big ? 2 : 1} 🪙×${big ? 10 : 3}</div><p>${T('Come back tomorrow to keep your streak going!', 'Reviens demain pour garder ta série !')}</p><p style="font-size:13px">🌌 ${T('Fact of the day', 'Info du jour')} · <b>${T(g[0], g[1])}</b>${T(':', ' :')} ${T(g[6], g[7])}</p>`, [[T('Let\'s play!', 'On joue !')]]);
  bs[0].onclick = () => { unsay(); renderMap(); };
  return true;
}
function renderMap() {
  W0.classList.remove('playing'); title.textContent = T('🌌 Galaxy Match', '🌌 Galaxie Match');
  const starsAll = Object.values(save.stars).reduce((a, b) => a + b, 0), doneDaily = save.daily === today();
  let h = `<div class="gmBar"><span>🔥 ${save.streak} ${T('day streak', 'jours de suite')}</span><span>⭐ ${starsAll}</span><span>🚀 ${save.boost.rocket} · 🌀 ${save.boost.shuffle}</span><span>🌌 ${save.cards.length}/${GALAXIES.length}</span><span style="color:#7cf7ff">⚡ ${SS.energy?.get() ?? 5}/5</span><button type="button" data-a="coins" style="background:rgba(255,214,107,.18);color:#ffe08a">🪙 ${SS.coins?.get() ?? 0}</button></div>
  <div class="gmBar"><button type="button" data-a="dailyLvl">${doneDaily ? '✅' : '🌟'} ${T('Star of the day', 'Étoile du jour')}</button><button type="button" data-a="cards" style="background:#b58cff;border-color:#b58cff">🎴 ${T('My galaxy cards', 'Mes cartes galaxies')}</button></div>`;
  GALAXIES.forEach((g, gi) => {
    const first = gi * PER + 1; const open = save.lvl >= first;
    h += `<div class="gal" style="background:radial-gradient(ellipse at 20% 0%,${g[8]},${g[9]})"><h4>${gi + 1}. ${open ? T(g[0], g[1]) : '🔒 ' + T(g[0], g[1])}</h4><div class="t">${T(g[2], g[3])} · ${T(g[4], g[5])}</div><div class="lv">`;
    for (let l = first; l < first + PER; l++) { const s = save.stars[l] || 0, cur = l === save.lvl; h += `<button type="button" data-l="${l}" class="${cur ? 'cur' : s ? 'done' : ''}" ${l > save.lvl ? 'disabled' : ''}>${l}<small>${s ? '★'.repeat(s) : ''}</small></button>`; }
    h += `</div></div>`;
  });
  mapEl.innerHTML = h;
  mapEl.querySelectorAll('[data-l]').forEach(b => b.onclick = () => startLevel(+b.dataset.l));
  mapEl.querySelector('[data-a=dailyLvl]').onclick = () => startLevel(0, true);
  mapEl.querySelector('[data-a=cards]').onclick = showCards;
  const cb = mapEl.querySelector('[data-a=coins]'); if (cb) cb.onclick = () => SS.coins?.open();
  requestAnimationFrame(() => mapEl.querySelector('.cur')?.scrollIntoView({ block: 'center' }));
}
function showCards() {
  const bs = say(T('🎴 My galaxy cards', '🎴 Mes cartes galaxies'), `<p>${T('Finish all 10 levels of a galaxy to win its card.', 'Termine les 10 niveaux d\'une galaxie pour gagner sa carte.')}</p><div class="gcols">${GALAXIES.map((g, i) => galCard(g, !save.cards.includes(i))).join('')}</div><br>`, [[T('Back', 'Retour'), 'ghost']]);
  bs[0].onclick = unsay;
}

// =====================================================================
// The board
// =====================================================================
const N = 8;
let B, R, level, isDaily, moves, score, dustLeft, sel, state, anim, combo, last, cell, ox, oy, bits, rocketMode, rng, floats, W, H, raf, running;
const rnd = () => rng();
function seeded(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const gem = () => ({ c: Math.floor(rnd() * R.cols), s: null, off: 0, pop: 0 });
let D;   // space dust stays with the square, not the planet
function fill() {
  B = [...Array(N)].map(() => Array(N).fill(null));
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { let g; do { g = gem(); } while ((c >= 2 && B[r][c - 1].c === g.c && B[r][c - 2].c === g.c) || (r >= 2 && B[r - 1][c].c === g.c && B[r - 2][c].c === g.c)); g.off = N + 2 - r * .3; B[r][c] = g; }
  D = [...Array(N)].map(() => Array(N).fill(0));
  if (R.dust) { const cells = []; for (let r = 2; r < N; r++) for (let c = 0; c < N; c++) cells.push([r, c]); cells.sort(() => rnd() - .5).slice(0, R.dust).forEach(([r, c]) => D[r][c] = 1); }
  dustLeft = R.dust;
  if (!hasMove()) fill();
}
function runs() {
  const out = [];
  for (let r = 0; r < N; r++) { let c = 0; while (c < N) { const k = B[r][c]?.c; let e = c + 1; if (k != null && k >= 0) while (e < N && B[r][e]?.c === k) e++; if (k != null && k >= 0 && e - c >= 3) out.push({ d: 'h', cells: [...Array(e - c)].map((_, i) => [r, c + i]) }); c = e; } }
  for (let c = 0; c < N; c++) { let r = 0; while (r < N) { const k = B[r][c]?.c; let e = r + 1; if (k != null && k >= 0) while (e < N && B[e][c]?.c === k) e++; if (k != null && k >= 0 && e - r >= 3) out.push({ d: 'v', cells: [...Array(e - r)].map((_, i) => [r + i, c]) }); r = e; } }
  return out;
}
function runsAfter([a, b]) { [B[a[0]][a[1]], B[b[0]][b[1]]] = [B[b[0]][b[1]], B[a[0]][a[1]]]; const cells = runs().flatMap(x => x.cells); [B[a[0]][a[1]], B[b[0]][b[1]]] = [B[b[0]][b[1]], B[a[0]][a[1]]]; return cells; }
function hasMove() {
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) for (const [dr, dc] of [[0, 1], [1, 0]]) {
    const r2 = r + dr, c2 = c + dc; if (r2 >= N || c2 >= N) continue;
    if (B[r][c].c < 0 || B[r2][c2].c < 0) return true;
    [B[r][c], B[r2][c2]] = [B[r2][c2], B[r][c]]; const ok = runs().length > 0; [B[r][c], B[r2][c2]] = [B[r2][c2], B[r][c]]; if (ok) return true;
  }
  return false;
}
// A move that makes a match; on dust levels prefer one that cleans dust
function findMove() {
  let best = null, bestScore = -1;
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) for (const [dr, dc] of [[0, 1], [1, 0]]) {
    const r2 = r + dr, c2 = c + dc; if (r2 >= N || c2 >= N || !B[r][c] || !B[r2][c2]) continue;
    if (B[r][c].c < 0 || B[r2][c2].c < 0) { if (bestScore < 50) { best = [[r, c], [r2, c2]]; bestScore = 50; } continue; }
    [B[r][c], B[r2][c2]] = [B[r2][c2], B[r][c]]; const rs = runs(); [B[r][c], B[r2][c2]] = [B[r2][c2], B[r][c]];
    if (!rs.length) continue;
    let sc = 1; for (const run of rs) { sc += run.cells.length - 2; for (const [rr, cc] of run.cells) if (D[rr][cc]) sc += 10; }
    if (sc > bestScore) { bestScore = sc; best = [[r, c], [r2, c2]]; }
  }
  return best;
}
let idleT = 0, hint = null, tut = null;   // tut = dust square the first-dust-level arrow points at
const resetHint = () => { idleT = 0; hint = null; };
const dustIn = cells => cells.find(([r, c]) => D[r][c]) || null;   // (startLevel has its own local D, so read the board's dust here)
function shuffleBoard() { const all = B.flat(); do { all.sort(() => rnd() - .5); for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) B[r][c] = all[r * N + c]; } while (runs().length || !hasMove()); }

function hud() {
  const g = GALAXIES[galOf(level || 1)];
  title.textContent = isDaily ? `🌟 ${T('Star of the day', 'Étoile du jour')}` : `🌌 ${T(g[0], g[1])} · ${level}`;
  boostEl.innerHTML = `<button type="button" data-b="rocket" class="${rocketMode ? 'on' : ''}">🚀 ${save.boost.rocket || '🪙2'}</button><button type="button" data-b="shuffle">🌀 ${save.boost.shuffle || '🪙2'}</button><button type="button" data-b="moves">➕5 · 🪙3</button><button type="button" data-b="coins">🪙 ${SS.coins?.get() ?? 0}</button><button type="button" data-b="help" aria-label="${T('How to play', 'Comment jouer')}">❓</button>`;
  boostEl.querySelector('[data-b=help]').onclick = howTo;
  boostEl.querySelector('[data-b=moves]').onclick = () => { if (state !== 'idle' && state !== 'over') return; if (!SS.coins?.spend(3, T('+5 moves', '+5 coups'))) return; moves += 5; hud(); };
  boostEl.querySelector('[data-b=coins]').onclick = () => SS.coins?.open();
  boostEl.querySelector('[data-b=rocket]').onclick = () => { if (state !== 'idle') return; if (!rocketMode && save.boost.rocket <= 0) { if (!SS.coins?.spend(2, '🚀')) return; save.boost.rocket++; persist(); } rocketMode = !rocketMode; hud(); };
  boostEl.querySelector('[data-b=shuffle]').onclick = () => { if (state !== 'idle') return; if (save.boost.shuffle <= 0) { if (!SS.coins?.spend(2, '🌀')) return; save.boost.shuffle++; } save.boost.shuffle--; persist(); shuffleBoard(); B.flat().forEach(g => g.off = .6); state = 'fall'; hud(); };
}
let warned = false; const lowMoves = () => { if (moves === 3 && !warned) { warned = true; flash(T('⚠️ Only 3 moves left!', '⚠️ Plus que 3 coups !')); } };
let flashMsg = '', flashT = 0; const flash = s => { flashMsg = s; flashT = 2.2; };
function layout() { const r = playEl.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); cell = Math.floor(Math.min((W - 16) / N, (H - 170) / N)); ox = Math.floor((W - cell * N) / 2); oy = Math.max(86, Math.floor((H - cell * N) / 2) + 10); }

// ---------- How to play card (pictures drawn with the real pieces) ----------
function miniRow(gems, opts = {}) {
  const s = 40, cv2 = document.createElement('canvas'), d = Math.min(2, devicePixelRatio || 1); cv2.width = gems.length * s * d; cv2.height = s * d; cv2.style.cssText = `position:static;display:block;inset:auto;width:${gems.length * s}px;height:${s}px;touch-action:auto`;
  const c2 = cv2.getContext('2d'); c2.scale(d, d);
  gems.forEach((g, i) => { if (opts.dust) { c2.fillStyle = 'rgba(160,90,255,.5)'; c2.fillRect(i * s + 2, 2, s - 4, s - 4); c2.strokeStyle = '#d6aaff'; c2.lineWidth = 2; c2.strokeRect(i * s + 2, 2, s - 4, s - 4); } if (g) drawGem(g, i * s + s / 2, s / 2, s, 1, c2); });
  return cv2;
}
function howTo() {
  const rows = [
    [[{ c: 1 }, { c: 1 }, { c: 1 }], T('Swipe a piece onto its neighbour to make a line of 3 the same: they disappear.', 'Glisse une pièce sur sa voisine pour faire une ligne de 3 pareilles : elles disparaissent.')],
    [[{ c: 0, s: 'row' }], T('4 in a row makes a ☄️ comet: it clears a whole line.', '4 en ligne donne une ☄️ comète : elle efface toute une ligne.')],
    [[{ c: 2, s: 'bomb' }], T('An L or T shape makes a 💥 supernova: it clears all around it.', 'Une forme en L ou en T donne une 💥 supernova : elle efface tout autour.')],
    [[{ c: -1, s: 'hole' }], T('5 in a row makes a 🕳️ black hole: swap it with a piece to clear every piece of that kind.', '5 en ligne donne un 🕳️ trou noir : échange-le avec une pièce pour effacer toutes celles de ce genre.')],
    [[{ c: 3 }], T('Glowing purple square = space dust. Make a match on it to clean it.', 'Case violette qui brille = poussière. Fais une ligne dessus pour la nettoyer.'), { dust: 1 }],
  ];
  const bs = say(T('How to play', 'Comment jouer'), `<div class="howto">${rows.map((_, i) => `<div style="display:flex;align-items:center;gap:12px;text-align:left;margin:0 0 12px"><span data-i="${i}" style="flex:0 0 auto"></span><span style="font-size:14px;color:#dde3ff;line-height:1.4">${rows[i][1]}</span></div>`).join('')}<p style="font-size:14px">💡 ${T('Stuck? Wait 5 seconds and two pieces will wiggle to show you a move.', 'Bloqué ? Attends 5 secondes : deux pièces bougent pour te montrer un coup.')}</p></div>`, [[T('Got it!', 'Compris !')]]);
  msg.querySelectorAll('.howto [data-i]').forEach(el => { const r = rows[+el.dataset.i]; el.append(miniRow(r[0], r[2])); });
  bs[0].onclick = unsay;
}

function startLevel(l, daily) {
  if (!daily && SS.energy && !SS.energy.take(() => startLevel(l, daily))) return;
  unsay(); isDaily = !!daily; level = l; R = rules(l, daily); window.track?.('game-match' + (daily ? '-daily' : ''));
  rng = daily ? seeded(+today().replace(/-/g, '')) : Math.random;
  moves = R.moves; score = 0; sel = null; state = 'fall'; resetHint(); tut = null; warned = false; combo = 0; bits = []; floats = []; rocketMode = false; flashT = 0;
  W0.classList.add('playing'); layout(); fill(); hud();
  running = true; last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  const D = [['Normal', 'Normal', '#5fd38a'], ['Hard', 'Difficile', '#ff8a3d'], ['Extra hard', 'Très difficile', '#e0503a']][daily ? 1 : R.d];
  const bs = say(`${isDaily ? '🌟 ' + T('Star of the day', 'Étoile du jour') : `🌌 ${T(GALAXIES[galOf(l)][0], GALAXIES[galOf(l)][1])}`}`,
    `<div style="font:800 28px 'Space Grotesk',sans-serif;color:${D[2]}">${T(D[0], D[1]).toUpperCase()}</div><div style="height:14px;border-radius:99px;background:rgba(255,255,255,.15);margin:8px 10px 14px;overflow:hidden"><i style="display:block;height:100%;width:${[30, 65, 100][daily ? 1 : R.d]}%;background:${D[2]}"></i></div><p>${R.kind === 'dust' ? T(`🟣 Clean all ${R.dust} space dust`, `🟣 Nettoie les ${R.dust} poussières`) : T(`⭐ Get ${R.goal} points`, `⭐ Fais ${R.goal} points`)} · ${T('in', 'en')} ${R.moves} ${T('moves', 'coups')}</p>${R.kind === 'dust' ? `<p style="font-size:14px;opacity:.9">${T('The glowing purple squares are the dust. Make a match on a purple square to clean it. Comets ☄️ and supernovas 💥 clean lots at once!', 'Les cases violettes qui brillent sont la poussière. Fais une ligne sur une case violette pour la nettoyer. Les comètes ☄️ et supernovas 💥 en nettoient plein d\'un coup !')}</p>` : ''}`,
    [[`▶ ${T('PLAY', 'JOUER')}${isDaily ? '' : ' · ' + T('Level', 'Niveau') + ' ' + l}`]]);
  bs[0].onclick = () => { unsay(); if (R.kind === 'dust' && !save.dustTut) { const m = findMove(); if (m) { hint = m; idleT = 99; tut = dustIn(runsAfter(m)); flash(T('👆 See the glowing purple square? Swap the two wiggling planets to make a line there and clean it!', '👆 Tu vois la case violette qui brille ? Échange les deux planètes qui bougent pour faire une ligne dessus et la nettoyer !')); } } };
  if (l === 1 && !daily && !save.stars[1]) flash(T('Swipe a planet to swap it with its neighbour. Make lines of 3!', 'Glisse une planète pour l\'échanger avec sa voisine. Fais des lignes de 3 !'));
}

// ---------- matches and cascades ----------
function resolve() {
  const rs = runs();
  if (!rs.length) { combo = 0; return afterMove(); }
  combo++;
  const clear = new Set(), make = [], key = (r, c) => r * N + c;
  const count = {}; rs.forEach(run => run.cells.forEach(([r, c]) => { count[key(r, c)] = (count[key(r, c)] || 0) + 1; clear.add(key(r, c)); }));
  for (const run of rs) {
    const L = run.cells.length, mid = run.cells.find(([r, c]) => last && r === last[0] && c === last[1]) || run.cells[L >> 1];
    const cross = run.cells.find(([r, c]) => count[key(r, c)] > 1);
    if (L >= 5) make.push([...mid, 'hole']); else if (cross) make.push([...cross, 'bomb']); else if (L === 4) make.push([...mid, run.d === 'h' ? 'row' : 'col']);
  }
  const seen = new Set(), made = new Set(make.map(([r, c]) => key(r, c)));
  const queue = [...clear];
  while (queue.length) {
    const k = queue.shift(); if (seen.has(k)) continue; seen.add(k); const r = Math.floor(k / N), c = k % N, g = B[r][c]; if (!g) continue;
    const add = (rr, cc) => { if (rr >= 0 && rr < N && cc >= 0 && cc < N && !seen.has(key(rr, cc))) { clear.add(key(rr, cc)); queue.push(key(rr, cc)); } };
    if (g.s && !made.has(k)) { if (g.s === 'row') for (let i = 0; i < N; i++) add(r, i); if (g.s === 'col') for (let i = 0; i < N; i++) add(i, c); if (g.s === 'bomb') for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) add(r + i, c + j); if (g.s === 'hole') { const col = mostColour(); for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (B[i][j]?.c === col) add(i, j); } }
  }
  popCells([...clear].filter(k => !made.has(k)));
  for (const [r, c, s] of make) { const g = B[r][c]; if (g) { g.s = s; if (s === 'hole') g.c = -1; g.pop = 0; hitDust(r, c); score += 120; } }
  if (combo > 1) floats.push({ t: `${T('Combo', 'Combo')} ×${combo}!`, x: W / 2, y: oy - 20, l: 1 });
  state = 'pop'; anim = 0;
}
const mostColour = () => { const n = {}; B.flat().forEach(g => { if (g && g.c >= 0) n[g.c] = (n[g.c] || 0) + 1; }); return +Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] || 0; };
const COL = ['#e2553f', '#3a7bd5', '#ffd54f', '#5fd38a', '#b58cff', '#e9eef7'];
function hitDust(r, c) { if (D[r][c]) { D[r][c] = 0; dustLeft--; } }
function popCells(keys) {
  for (const k of keys) { const r = Math.floor(k / N), c = k % N, g = B[r][c]; if (!g || g.pop) continue; g.pop = 1; hitDust(r, c); score += 60 * Math.min(5, combo || 1); for (let i = 0; i < 6; i++) { const a = Math.random() * 7, v = 60 + Math.random() * 140; bits.push({ x: ox + (c + .5) * cell, y: oy + (r + .5) * cell, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: .5, c: g.c >= 0 ? COL[g.c] : '#ffe08a' }); } }
}
function gravity() {
  for (let c = 0; c < N; c++) {
    let w = N - 1;
    for (let r = N - 1; r >= 0; r--) { const g = B[r][c]; if (g && !g.pop) { if (w !== r) { g.off += w - r; B[w][c] = g; } w--; } }
    const empty = w + 1; for (let r = w; r >= 0; r--) { const g = gem(); g.off = empty + (w - r) * 0 + 1; B[r][c] = g; }
  }
  state = 'fall';
}

function afterMove() {
  state = 'idle'; last = null;
  if (won()) return finish(true);
  if (moves <= 0) return finish(false);
  if (!hasMove()) { shuffleBoard(); flash(T('No moves left: shuffling!', 'Plus de coups possibles : on mélange !')); }
}
const won = () => R.kind === 'dust' ? dustLeft <= 0 : score >= R.goal;
function finish(win) {
  state = 'over'; running = false; cancelAnimationFrame(raf);
  if (win) score += moves * 150;
  const star = R.kind === 'dust' ? (moves >= 6 ? 3 : moves >= 2 ? 2 : 1) : (score >= R.goal * 1.6 ? 3 : score >= R.goal * 1.25 ? 2 : 1);
  if (!win) { const close = R.kind === 'dust' ? dustLeft <= 2 : score >= R.goal * .85; const bs = say(close ? T('😮 So close!', '😮 Presque !') : T('Out of moves!', 'Plus de coups !'), `<p>${R.kind === 'dust' ? T(`${dustLeft} space dust left to clean.`, `Il reste ${dustLeft} poussières à nettoyer.`) : T(`${score} / ${R.goal} points.`, `${score} / ${R.goal} points.`)}</p><p>💡 ${T('Tip: make 4 in a row for a ☄️ comet, an L shape for a 💥 supernova, 5 in a row for a 🕳️ black hole!', 'Astuce : 4 en ligne = ☄️ comète, une forme en L = 💥 supernova, 5 en ligne = 🕳️ trou noir !')}</p>`, [[close ? T('➕ 5 more moves to finish · 🪙 3', '➕ 5 coups pour finir · 🪙 3') : T('➕ 5 more moves · 🪙 3', '➕ 5 coups de plus · 🪙 3')], [T('🔄 Try again', '🔄 Réessayer'), 'ghost'], [T('Map', 'Carte'), 'ghost']]); bs[0].onclick = () => { if (!SS.coins?.spend(3, T('+5 moves', '+5 coups'))) return; unsay(); moves += 5; warned = false; resetHint(); state = 'idle'; running = true; loop.t = 0; raf = requestAnimationFrame(loop); hud(); }; bs[1].onclick = () => startLevel(level, isDaily); bs[2].onclick = () => { unsay(); renderMap(); }; return; }
  let extra = '';
  if (isDaily) { if (save.daily !== today()) { save.daily = today(); save.boost.rocket += 2; extra = `<p>🎁 ${T('Star of the day done: +2 🚀', 'Étoile du jour réussie : +2 🚀')}</p>`; } }
  else {
    if (!save.stars[level]) SS.coins?.add(1);
    SS.pg?.add(save.stars[level] ? 3 : 10 + star * 10);
    save.stars[level] = Math.max(save.stars[level] || 0, star); save.best[level] = Math.max(save.best[level] || 0, score);
    if (level === save.lvl && save.lvl < MAXL) save.lvl++;
    if (level % PER === 0) { const gi = galOf(level); if (!save.cards.includes(gi)) { save.cards.push(gi); save.boost.rocket += 2; save.boost.shuffle += 1; SS.coins?.add(5); extra = `<p>🎉 ${T('New galaxy card! +2 🚀 +1 🌀 +5 🪙', 'Nouvelle carte galaxie ! +2 🚀 +1 🌀 +5 🪙')}</p>${galCard(GALAXIES[gi])}`; } }
    if (level === MAXL) extra += `<p>🏆 ${T('You explored every galaxy! More are coming soon.', 'Tu as exploré toutes les galaxies ! D\'autres arrivent bientôt.')}</p>`;
  }
  persist(); SS.arcade?.score?.('match', score);
  const nextOk = !isDaily && level < MAXL;
  const bs = say(T('Level complete!', 'Niveau réussi !'), `<div class="big">${'★'.repeat(star)}${'☆'.repeat(3 - star)}</div><p>⭐ ${score} ${T('points', 'points')}${moves ? ` · ${T('bonus for moves left', 'bonus des coups restants')}` : ''}</p>${extra}`, nextOk ? [[T('Next level ▶', 'Niveau suivant ▶')], [T('Map', 'Carte'), 'ghost'], [T('📣 Challenge a friend', '📣 Défier un ami'), 'ghost']] : [[T('Map', 'Carte')], [T('📣 Challenge a friend', '📣 Défier un ami'), 'ghost']]);
  if (nextOk) { bs[0].onclick = () => startLevel(level + 1); bs[1].onclick = () => { unsay(); renderMap(); }; } else bs[0].onclick = () => { unsay(); renderMap(); };
  const share = bs[bs.length - 1], gal = GALAXIES[galOf(level)];
  share.onclick = () => SS.shareCard?.({ emoji: '🌌', title: isDaily ? T('Star of the day', 'Étoile du jour') : `${T('Galaxy Match', 'Galaxie Match')} · ${T('Level', 'Niveau')} ${level}`, big: '★'.repeat(star) + '☆'.repeat(3 - star),
    line: `${score} ${T('points in the', 'points dans la galaxie')} ${T(gal[0], gal[1])}. ${T('Can you do better?', 'Tu peux faire mieux ?')}`,
    url: `${location.origin}${location.pathname}?open=match&ref=share-match${fr() ? '&lang=fr' : ''}`, text: T(`🌌 I got ${'★'.repeat(star)} on level ${level} of Galaxy Match (${score} points). Can you do better?`, `🌌 J'ai eu ${'★'.repeat(star)} au niveau ${level} de Galaxie Match (${score} points). Tu peux faire mieux ?`), ev: 'match' });
}

// ---------- input ----------
let down = null;
const at = (x, y) => { const c = Math.floor((x - ox) / cell), r = Math.floor((y - oy) / cell); return r >= 0 && r < N && c >= 0 && c < N ? [r, c] : null; };
cv.addEventListener('pointerdown', e => { if (!tut) resetHint(); if (state !== 'idle') return; const p = pos(e), rc = at(...p); if (!rc) return; cv.setPointerCapture?.(e.pointerId);
  if (rocketMode) { rocketMode = false; save.boost.rocket--; persist(); combo = 1; popCells([rc[0] * N + rc[1]]); const g = B[rc[0]][rc[1]]; if (g?.s) { /* let its power go */ g.s && triggerSpecial(rc); } state = 'pop'; anim = 0; hud(); return; }
  down = { rc, p }; });
cv.addEventListener('pointermove', e => { if (!down || state !== 'idle') return; const p = pos(e), dx = p[0] - down.p[0], dy = p[1] - down.p[1]; if (Math.hypot(dx, dy) > cell * .35) { const [r, c] = down.rc, t = Math.abs(dx) > Math.abs(dy) ? [r, c + Math.sign(dx)] : [r + Math.sign(dy), c]; down = null; sel = null; trySwap([r, c], t); } });
cv.addEventListener('pointerup', () => { if (!down) return; const rc = down.rc; down = null; if (sel && Math.abs(sel[0] - rc[0]) + Math.abs(sel[1] - rc[1]) === 1) { const s = sel; sel = null; trySwap(s, rc); } else sel = sel && sel[0] === rc[0] && sel[1] === rc[1] ? null : rc; });
const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function triggerSpecial([r, c]) { const keys = []; const g = B[r][c]; if (g.s === 'row') for (let i = 0; i < N; i++) keys.push(r * N + i); if (g.s === 'col') for (let i = 0; i < N; i++) keys.push(i * N + c); if (g.s === 'bomb') for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (r + i >= 0 && r + i < N && c + j >= 0 && c + j < N) keys.push((r + i) * N + c + j); if (g.s === 'hole') { const col = mostColour(); B.forEach((row, i) => row.forEach((h, j) => h?.c === col && keys.push(i * N + j))); } popCells(keys); }
function trySwap(a, b) {
  if (b[0] < 0 || b[0] >= N || b[1] < 0 || b[1] >= N) return;
  state = 'swap'; anim = 0; swapAB = [a, b, false];
}
let swapAB = null;
function endSwap() {
  const [a, b, back] = swapAB; if (back) { swapAB = null; state = 'idle'; return; }
  const A = B[a[0]][a[1]], Bb = B[b[0]][b[1]];
  [B[a[0]][a[1]], B[b[0]][b[1]]] = [Bb, A];
  // black hole swapped with a gem: clear that whole colour
  if (A.s === 'hole' || Bb.s === 'hole') {
    moves--; combo = 1; resetHint(); lowMoves(); const other = A.s === 'hole' ? Bb : A, keys = [];
    if (other.s === 'hole') B.forEach((row, i) => row.forEach((_, j) => keys.push(i * N + j)));
    else { B.forEach((row, i) => row.forEach((h, j) => (h.c === other.c) && keys.push(i * N + j))); }
    keys.push(a[0] * N + a[1], b[0] * N + b[1]); popCells(keys); state = 'pop'; anim = 0; swapAB = null; hud(); return;
  }
  if (!runs().length) { swapAB = [a, b, true]; [B[a[0]][a[1]], B[b[0]][b[1]]] = [A, Bb]; state = 'swap'; anim = 0; return; }
  moves--; last = b; swapAB = null; combo = 0; resetHint(); if (tut) { tut = null; save.dustTut = 1; persist(); } lowMoves(); hud(); resolve();
}

// ---------- loop & drawing ----------
function loop(ts) {
  if (!running) return;
  try { step(ts); } catch (e) { console.warn('Galaxy Match step', e); try { gravity(); } catch (e2) { state = 'idle'; } }
  try { draw(); } catch (e) { console.warn('Galaxy Match draw', e); }
  if (running) raf = requestAnimationFrame(loop);
}
function step(ts) {
  const dt = Math.min(1 / 30, (ts - (loop.t || ts)) / 1000 || 0); loop.t = ts;
  if (state === 'swap') { anim += dt / .16; if (anim >= 1) endSwap(); }
  else if (state === 'pop') { anim += dt / .22; if (anim >= 1) gravity(); }
  else if (state === 'fall') { let moving = false; for (const row of B) for (const g of row) if (g && g.off > 0) { g.off = Math.max(0, g.off - dt * (9 + g.off * 4)); if (g.off > 0) moving = true; } if (!moving) resolve(); }
  for (let i = bits.length - 1; i >= 0; i--) { const p = bits[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.l -= dt; if (p.l <= 0) bits.splice(i, 1); }
  for (let i = floats.length - 1; i >= 0; i--) { floats[i].l -= dt; floats[i].y -= 30 * dt; if (floats[i].l <= 0) floats.splice(i, 1); }
  if (flashT > 0) flashT -= dt;
  if (state === 'idle' && !rocketMode && !msg.classList.contains('on')) { idleT += dt; if (idleT > 5 && !hint) hint = findMove(); } else if (state !== 'idle') { idleT = 0; if (!tut) hint = null; }
}
function drawGem(g, x, y, s, alpha = 1, cx = ctx) {
  if (!(s > 0.5)) return;   // a planet that has finished shrinking away
  const r = s * .4, c = cx; c.save(); c.globalAlpha = alpha; c.translate(x, y);
  if (g.c === -1) { c.fillStyle = '#05030f'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.strokeStyle = '#ffb347'; c.lineWidth = s * .08; c.beginPath(); c.ellipse(0, 0, r * 1.05, r * .45, performance.now() / 600, 0, 7); c.stroke(); c.restore(); return; }
  const col = COL[g.c];
  if (g.c === 2) { c.beginPath(); for (let i = 0; i < 10; i++) { const q = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * .5 : r * 1.05; c.lineTo(Math.cos(q) * rr, Math.sin(q) * rr); } c.closePath(); c.fillStyle = col; c.fill(); }
  else if (g.c === 4) { c.beginPath(); c.moveTo(0, -r); c.lineTo(r * .85, 0); c.lineTo(0, r); c.lineTo(-r * .85, 0); c.closePath(); const gr = c.createLinearGradient(-r, -r, r, r); gr.addColorStop(0, '#e6d6ff'); gr.addColorStop(1, col); c.fillStyle = gr; c.fill(); }
  else if (g.c === 5) { c.fillStyle = col; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.fillStyle = '#0b1030'; c.beginPath(); c.arc(r * .4, -r * .25, r * .85, 0, 7); c.fill(); }
  else { const gr = c.createRadialGradient(-r * .35, -r * .35, r * .1, 0, 0, r); gr.addColorStop(0, '#ffffffcc'); gr.addColorStop(.3, col); gr.addColorStop(1, '#00000088'); c.fillStyle = gr; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
    if (g.c === 0) { c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.arc(r * .3, r * .2, r * .2, 0, 7); c.arc(-r * .3, -r * .05, r * .12, 0, 7); c.fill(); }
    if (g.c === 1) { c.strokeStyle = '#cfe4ff'; c.lineWidth = s * .05; c.beginPath(); c.ellipse(0, 0, r * 1.35, r * .38, -.35, 0, 7); c.stroke(); }
    if (g.c === 3) { c.strokeStyle = 'rgba(0,80,40,.45)'; c.lineWidth = s * .05; for (const yy of [-.35, 0, .35]) { c.beginPath(); c.moveTo(-r * .9, yy * r); c.lineTo(r * .9, yy * r); c.stroke(); } } }
  if (g.s === 'row' || g.s === 'col') { c.strokeStyle = '#fff'; c.lineWidth = s * .06; c.beginPath(); for (const k of [-.3, .3]) { if (g.s === 'row') { c.moveTo(-r, k * r); c.lineTo(r, k * r); } else { c.moveTo(k * r, -r); c.lineTo(k * r, r); } } c.stroke(); }
  if (g.s === 'bomb') { c.strokeStyle = '#ffe08a'; c.lineWidth = s * .07; c.beginPath(); c.arc(0, 0, Math.max(0, r * 1.05 + Math.sin(performance.now() / 150) * 2), 0, 7); c.stroke(); }
  c.restore();
}
function draw() {
  const g = GALAXIES[galOf(level || 1)], c = ctx;
  const bg = c.createRadialGradient(W * .3, H * .2, 10, W * .5, H * .5, Math.max(W, H)); bg.addColorStop(0, g[8]); bg.addColorStop(1, g[9]); c.fillStyle = bg; c.fillRect(0, 0, W, H);
  // goal panel
  c.textAlign = 'left'; c.font = "700 16px 'Space Grotesk',sans-serif"; c.fillStyle = '#fff';
  if (moves <= 3 && state !== 'over') { const pu = 1 + .12 * Math.abs(Math.sin(performance.now() / 220)); c.save(); c.translate(14, 28); c.scale(pu, pu); c.fillStyle = '#ff6b6b'; c.fillText(`${T('Moves', 'Coups')}: ${moves}`, 0, 0); c.restore(); c.fillStyle = '#fff'; }
  else c.fillText(`${T('Moves', 'Coups')}: ${moves}`, 14, 28);
  c.textAlign = 'right'; c.fillText(R.kind === 'dust' ? `🟣 ${T('Dust', 'Poussière')}: ${Math.max(0, dustLeft)}` : `⭐ ${score} / ${R.goal}`, W - 14, 28);
  const prog = R.kind === 'dust' ? 1 - Math.max(0, dustLeft) / R.dust : Math.min(1, score / R.goal);
  c.fillStyle = 'rgba(255,255,255,.15)'; c.fillRect(14, 40, W - 28, 8); c.fillStyle = '#ffd66b'; c.fillRect(14, 40, (W - 28) * prog, 8);
  c.textAlign = 'center'; c.font = "500 13px 'Space Grotesk',sans-serif"; c.fillStyle = '#c9d0f5';
  c.fillText(R.kind === 'dust' ? T('Clear all the purple space dust!', 'Nettoie toute la poussière violette !') : T(`Get ${R.goal} points`, `Fais ${R.goal} points`), W / 2, 68);
  // board
  c.fillStyle = 'rgba(5,7,26,.55)'; c.beginPath(); c.roundRect ? c.roundRect(ox - 6, oy - 6, cell * N + 12, cell * N + 12, 16) : c.rect(ox - 6, oy - 6, cell * N + 12, cell * N + 12); c.fill();
  for (let r = 0; r < N; r++) for (let k = 0; k < N; k++) { if ((r + k) % 2) { c.fillStyle = 'rgba(255,255,255,.04)'; c.fillRect(ox + k * cell, oy + r * cell, cell, cell); } if (D[r][k]) { const gl = .75 + .25 * Math.sin(performance.now() / 300 + r + k); c.fillStyle = `rgba(160,90,255,${.55 * gl})`; c.beginPath(); c.roundRect ? c.roundRect(ox + k * cell + 2, oy + r * cell + 2, cell - 4, cell - 4, 8) : c.rect(ox + k * cell + 2, oy + r * cell + 2, cell - 4, cell - 4); c.fill(); c.strokeStyle = `rgba(214,170,255,${gl})`; c.lineWidth = 2.5; c.stroke(); } }
  c.save(); c.beginPath(); c.rect(ox - 6, oy - 6, cell * N + 12, cell * N + 12); c.clip();
  const sw = state === 'swap' && swapAB ? swapAB : null, e = sw ? (sw[2] ? 1 - anim : anim) : 0;
  for (let r = 0; r < N; r++) for (let k = 0; k < N; k++) {
    const gm = B[r][k]; if (!gm) continue;
    let x = ox + (k + .5) * cell, y = oy + (r + .5 - gm.off) * cell;
    if (sw) { const [a, b] = sw; if (a[0] === r && a[1] === k) { x += (b[1] - a[1]) * cell * e; y += (b[0] - a[0]) * cell * e; } else if (b[0] === r && b[1] === k) { x += (a[1] - b[1]) * cell * e; y += (a[0] - b[0]) * cell * e; } }
    if (hint && state === 'idle') { const [ha, hb] = hint, w = Math.sin(performance.now() / 90) * cell * .07; if (ha[0] === r && ha[1] === k) { x += (hb[1] - ha[1]) * w; y += (hb[0] - ha[0]) * w; } else if (hb[0] === r && hb[1] === k) { x -= (hb[1] - ha[1]) * w; y -= (hb[0] - ha[0]) * w; } }
    const sc = gm.pop ? 1 - Math.min(1, anim) : 1;
    if (sel && sel[0] === r && sel[1] === k) { c.fillStyle = 'rgba(255,214,107,.35)'; c.beginPath(); c.arc(x, y, cell * .48, 0, 7); c.fill(); }
    if (y > oy - cell) drawGem(gm, x, y, cell * sc, gm.pop ? sc : 1);
  }
  c.restore();
  if (tut && state === 'idle') { const [tr, tc] = tut, tx = ox + (tc + .5) * cell, ty = oy + tr * cell, b = Math.sin(performance.now() / 200) * 6; c.strokeStyle = '#ffe08a'; c.lineWidth = 3; c.beginPath(); c.arc(tx, ty + cell / 2, cell * .55, 0, 7); c.stroke(); c.font = `${Math.round(cell * .6)}px sans-serif`; c.textAlign = 'center'; c.fillText('👇', tx, ty - 4 + b); }
  for (const p of bits) { c.globalAlpha = Math.min(1, p.l * 2); c.fillStyle = p.c; c.fillRect(p.x, p.y, 4, 4); } c.globalAlpha = 1;
  for (const f of floats) { c.globalAlpha = Math.min(1, f.l * 2); c.font = "700 22px 'Space Grotesk',sans-serif"; c.textAlign = 'center'; c.fillStyle = '#ffe08a'; c.fillText(f.t, f.x, f.y); } c.globalAlpha = 1;
  if (rocketMode) { c.font = "600 14px 'Space Grotesk',sans-serif"; c.textAlign = 'center'; c.fillStyle = '#ffe08a'; c.fillText(T('🚀 Tap any planet to blast it', '🚀 Touche une planète pour la pulvériser'), W / 2, oy + cell * N + 26); }
  if (flashT > 0) { c.globalAlpha = Math.min(1, flashT); c.fillStyle = 'rgba(5,7,26,.85)'; const y0 = oy + cell * N + 10; c.fillRect(10, y0, W - 20, 44); c.font = "600 14px 'Space Grotesk',sans-serif"; c.textAlign = 'center'; c.fillStyle = '#fff'; wrapText(flashMsg, W / 2, y0 + 18, W - 40, 17); c.globalAlpha = 1; }
}
function wrapText(s, x, y, w, lh) { let line = '', yy = y; for (const word of s.split(' ')) { const t = line ? line + ' ' + word : word; if (ctx.measureText(t).width > w && line) { ctx.fillText(line, x, yy); line = word; yy += lh; } else line = t; } ctx.fillText(line, x, yy); }

// ---------- open / close ----------
function open() {
  save = load(); $('sheet')?.classList.remove('open'); W0.classList.add('on'); document.body.classList.add('gmOn');
  W0.querySelector('[data-a=back]').setAttribute('aria-label', T('Back', 'Retour')); W0.querySelector('[data-a=close]').setAttribute('aria-label', T('Close', 'Fermer'));
  renderMap(); daily();
}
function close() { running = false; cancelAnimationFrame(raf); unsay(); W0.classList.remove('on', 'playing'); document.body.classList.remove('gmOn'); }
W0.querySelector('[data-a=close]').onclick = close;
W0.querySelector('[data-a=back]').onclick = () => { if (W0.classList.contains('playing')) { running = false; cancelAnimationFrame(raf); unsay(); renderMap(); } else { close(); SS.arcade?.open(); } };
addEventListener('resize', () => { if (W0.classList.contains('playing')) layout(); });
document.addEventListener('visibilitychange', () => { if (!W0.classList.contains('playing') || state === 'over') return; if (document.hidden) { running = false; cancelAnimationFrame(raf); } else if (!running) { running = true; loop.t = 0; raf = requestAnimationFrame(loop); } });
SS.match = { open, close };

// ---------- In the Game Zone hub (first card) and in Play (gold banner) ----------
if (SS.arcade?.games) SS.arcade.games.unshift({ id: 'match', e: '🌌', en: 'Galaxy Match', fr: 'Galaxie Match', age: 'all', featured: true, descEn: 'Match planets and stars through 80 levels across 8 real galaxies. Daily rewards!', descFr: 'Aligne planètes et étoiles sur 80 niveaux dans 8 vraies galaxies. Récompenses chaque jour !', open, bestLabel: () => { const s = load(); return `${T('Level', 'Niveau')} ${s.lvl} · 🔥 ${s.streak}`; } });
const btn = document.createElement('button'); btn.type = 'button'; btn.id = 'gmBtn'; btn.className = 'gzEntry'; btn.style.background = 'linear-gradient(120deg,rgba(181,140,255,.45),rgba(58,123,213,.4))';
const label = () => { const s = load(), ready = s.day !== today(); btn.innerHTML = `<span class="e">🌌</span><span>${T('Galaxy Match', 'Galaxie Match')}<small>${ready ? T('🎁 Daily reward ready!', '🎁 Récompense du jour prête !') : `🔥 ${s.streak} · ${T('Level', 'Niveau')} ${s.lvl} / ${MAXL}`}</small></span><span class="go">›</span>`; };
label(); btn.onclick = open;
$('arcadeBtn')?.before(btn); SS.arcade?.label?.();
{ const prev = SS.setLang; if (prev) SS.setLang = (...a) => { const r = prev(...a); label(); if (W0.classList.contains('on') && !W0.classList.contains('playing')) renderMap(); return r; }; }
document.addEventListener('visibilitychange', () => { if (!document.hidden) label(); });
if (new URLSearchParams(location.search).get('open') === 'match') setTimeout(open, 700);
