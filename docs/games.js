// =====================================================================
// 🎮 More games in Play: 🪐 Space memory and 🌙 Moon lander
//  - Space memory: 16 cards, find the 8 pairs; each pair shows a short fact. Best = fewest moves.
//  - Moon lander: land softly on the pad. Each level is a real world with its real gravity
//    (Moon, Titan, Mars, Mercury, Earth...). Hold 🔥 to fire the engine, ◀ ▶ to steer.
// Best scores are saved in this browser only. Links: ?open=memory · ?open=lander
// =====================================================================
const SS = window.SS;
const $ = id => document.getElementById(id);
const fr = () => SS.lang === 'fr';
const T = (en, f) => (fr() ? f : en);
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Shared full-screen window ----------
const css = document.createElement('style');
css.textContent = `
.gWin{position:fixed;inset:0;z-index:4000;display:none;flex-direction:column;background:radial-gradient(ellipse at 30% 20%,#1c2a6b 0%,#0b1030 55%,#05071a 100%);color:#fff;font-family:'Space Grotesk',system-ui,sans-serif;user-select:none;-webkit-user-select:none}
.gWin.on{display:flex}
.gWin .gTop{display:flex;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top)) 14px 8px}
.gWin .gTop h3{margin:0;flex:1;font-size:17px;color:#ffe08a}
.gWin .gTop .sc{font-size:13px;color:#ffe08a;text-align:right}
.gWin .gTop button{flex:none;width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;font-size:18px;cursor:pointer}
.gWin .gBody{position:relative;flex:1;min-height:0}
.gWin .gMsg{position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:rgba(5,7,26,.78);padding:16px;text-align:center;z-index:3}
.gWin .gMsg.on{display:flex}
.gWin .gMsg h4{margin:0 0 8px;font-size:26px;color:#ffe08a}
.gWin .gMsg p{margin:0 0 14px;font-size:15px;color:#dde3ff;line-height:1.4}
.gWin .gBtn{font:700 15px 'Space Grotesk',system-ui,sans-serif;padding:10px 18px;border-radius:999px;border:0;background:#ffd66b;color:#1a1530;cursor:pointer;margin:4px}
.gWin .gBtn.ghost{background:rgba(255,255,255,.12);color:#fff}
body.gamesOn #sheet,body.gamesOn #tabbar{visibility:hidden}
/* memory */
#memGame .gBody{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:8px 12px calc(12px + env(safe-area-inset-bottom))}
#memGame .mGrid{display:grid;grid-template-columns:repeat(4,1fr);gap:9px;width:min(100%,460px,62vh)}
#memGame .mCard{position:relative;aspect-ratio:3/4;perspective:600px;border:0;background:none;padding:0;margin:0;cursor:pointer;min-height:0;height:auto;width:auto}
#memGame .mIn{position:absolute;inset:0;transition:transform .45s;transform-style:preserve-3d}
#memGame .mCard.up .mIn,#memGame .mCard.ok .mIn{transform:rotateY(180deg)}
#memGame .mFace{position:absolute;inset:0;border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;backface-visibility:hidden;-webkit-backface-visibility:hidden}
#memGame .mBack{color:#ffe08a;background:linear-gradient(135deg,#3a4bb3,#1b2470);border:2px solid rgba(255,214,107,.55);font-size:22px}
#memGame .mFront{background:#f4f2ff;color:#1a1530;transform:rotateY(180deg);font-size:clamp(26px,8vw,40px)}
#memGame .mFront small{font:700 clamp(9px,2.6vw,12px) 'Space Grotesk',sans-serif;margin-top:2px;text-align:center;padding:0 2px}
#memGame .mCard.ok .mFront{background:#ffe9a8;box-shadow:0 0 14px rgba(255,214,107,.7)}
#memGame .mFact{min-height:3.2em;margin:12px 0 0;max-width:460px;text-align:center;font-size:14px;color:#dde3ff;line-height:1.4}
/* lander */
#landGame .gBody{touch-action:none}
#landGame canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#landGame .lPad{position:absolute;left:0;right:0;bottom:calc(10px + env(safe-area-inset-bottom));display:flex;justify-content:space-between;padding:0 14px;pointer-events:none;z-index:2}
#landGame .lPad button{pointer-events:auto;width:70px;height:70px;border-radius:50%;border:2px solid rgba(255,255,255,.35);background:rgba(255,255,255,.1);color:#fff;font-size:26px;touch-action:none}
#landGame .lPad button.fire{width:96px;height:96px;font-size:36px;background:rgba(255,140,60,.25);border-color:#ffb347}
#landGame .lPad button.on{background:rgba(255,214,107,.45)}
#landGame .lPad .lr{display:flex;gap:10px;align-items:flex-end}
`;
document.head.append(css);

function makeWin(id) {
  const w = document.createElement('div'); w.id = id; w.className = 'gWin'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true');
  w.innerHTML = `<div class="gTop"><h3></h3><span class="sc"></span><button type="button" data-a="close">✕</button></div><div class="gBody"><div class="gMsg"><div></div></div></div>`;
  document.body.append(w);
  return { w, title: w.querySelector('h3'), sc: w.querySelector('.sc'), body: w.querySelector('.gBody'), msg: w.querySelector('.gMsg'), msgIn: w.querySelector('.gMsg > div'), x: w.querySelector('[data-a=close]') };
}
const show = W => { $('sheet')?.classList.remove('open'); W.w.classList.add('on'); document.body.classList.add('gamesOn'); };
const hide = W => { W.w.classList.remove('on'); if (!document.querySelector('.gWin.on')) document.body.classList.remove('gamesOn'); };
function say(W, h, p, buttons) {
  W.msgIn.innerHTML = `<h4>${h}</h4>${p ? `<p>${p}</p>` : ''}` + buttons.map(([lab, cls]) => `<button type="button" class="gBtn ${cls || ''}">${lab}</button>`).join('');
  W.msg.classList.add('on');
  return [...W.msgIn.querySelectorAll('button')];
}

// =====================================================================
// 🪐 Space memory
// =====================================================================
const CARDS = [
  ['☀️', 'Sun', 'Soleil', 'The Sun is so big that about 1.3 million Earths could fit inside it.', 'Le Soleil est si grand qu\'environ 1,3 million de Terres pourraient tenir dedans.'],
  ['🌍', 'Earth', 'Terre', 'Earth is the only planet we know with life, and 71% of it is covered by water.', 'La Terre est la seule planète connue avec de la vie, et 71 % de sa surface est couverte d\'eau.'],
  ['🔴', 'Mars', 'Mars', 'Mars has the tallest volcano in the Solar System: Olympus Mons, almost 3 times higher than Everest.', 'Mars a le plus haut volcan du Système solaire : Olympus Mons, presque 3 fois plus haut que l\'Everest.'],
  ['🪐', 'Saturn', 'Saturne', 'Saturn is so light for its size that it would float in a giant bathtub of water.', 'Saturne est si légère pour sa taille qu\'elle flotterait dans une baignoire géante remplie d\'eau.'],
  ['🌙', 'Moon', 'Lune', 'Footprints left by astronauts on the Moon can last millions of years, because there is no wind.', 'Les traces de pas des astronautes sur la Lune peuvent durer des millions d\'années, car il n\'y a pas de vent.'],
  ['☄️', 'Comet', 'Comète', 'A comet is a dirty snowball. Near the Sun it grows a tail millions of kilometres long.', 'Une comète est une boule de neige sale. Près du Soleil, elle fait pousser une queue de millions de kilomètres.'],
  ['🚀', 'Rocket', 'Fusée', 'A rocket must reach about 28,000 km/h to stay in orbit around the Earth.', 'Une fusée doit atteindre environ 28 000 km/h pour rester en orbite autour de la Terre.'],
  ['🛰️', 'Satellite', 'Satellite', 'There are more than 10,000 working satellites around the Earth today.', 'Il y a aujourd\'hui plus de 10 000 satellites en service autour de la Terre.'],
];
const M = makeWin('memGame');
const mGrid = document.createElement('div'); mGrid.className = 'mGrid';
const mFact = document.createElement('p'); mFact.className = 'mFact';
M.body.append(mGrid, mFact);
let mDeck = [], mOpen = [], mMoves = 0, mFound = 0, mLock = false, mT0 = 0, mTick = 0;
const mBest = () => +store.get('ms_mem_best') || 0;
function mHud() { const s = Math.round((Date.now() - mT0) / 1000); M.sc.textContent = `${T('Moves', 'Coups')} ${mMoves} · ⏱ ${s}s · ${mFound}/8` + (mBest() ? ` · 🏆 ${mBest()}` : ''); }
function mDeal() {
  M.msg.classList.remove('on'); mMoves = 0; mFound = 0; mOpen = []; mLock = false; mT0 = Date.now();
  mDeck = [...CARDS.keys(), ...CARDS.keys()].sort(() => Math.random() - .5);
  mGrid.innerHTML = mDeck.map((k, i) => { const c = CARDS[k]; return `<button type="button" class="mCard" data-i="${i}" aria-label="${T('Card', 'Carte')} ${i + 1}"><span class="mIn"><span class="mFace mBack">✦</span><span class="mFace mFront">${c[0]}<small>${T(c[1], c[2])}</small></span></span></button>`; }).join('');
  mFact.textContent = T('Find the pairs! Each pair tells you a space fact.', 'Trouve les paires ! Chaque paire te donne une info sur l\'espace.');
  clearInterval(mTick); mTick = setInterval(() => M.w.classList.contains('on') && mFound < 8 && mHud(), 1000); mHud();
}
mGrid.addEventListener('click', e => {
  const b = e.target.closest('.mCard'); if (!b || mLock || b.classList.contains('up') || b.classList.contains('ok')) return;
  b.classList.add('up'); mOpen.push(b);
  if (mOpen.length < 2) return;
  mMoves++; mLock = true;
  const [a, c] = mOpen, ka = mDeck[a.dataset.i], kc = mDeck[c.dataset.i];
  if (ka === kc) {
    setTimeout(() => {
      a.classList.add('ok'); c.classList.add('ok'); mOpen = []; mLock = false; mFound++;
      const card = CARDS[ka]; mFact.textContent = `${card[0]} ${T(card[3], card[4])}`; mHud();
      if (mFound === 8) {
        clearInterval(mTick); const best = mBest(), rec = !best || mMoves < best; if (rec) store.set('ms_mem_best', mMoves);
        const s = Math.round((Date.now() - mT0) / 1000);
        setTimeout(() => { const [again, out] = say(M, T('All pairs found! 🎉', 'Toutes les paires ! 🎉'), `${mMoves} ${T('moves', 'coups')} · ${s}s` + (rec ? `<br>🏆 ${T('New record on this device!', 'Nouveau record sur cet appareil !')}` : `<br>🏆 ${T('Record', 'Record')}: ${best} ${T('moves', 'coups')}`), [[T('🔄 Play again', '🔄 Rejouer')], [T('Close', 'Fermer'), 'ghost']]); again.onclick = mDeal; out.onclick = () => memClose(); }, 700);
      }
    }, 450);
  } else setTimeout(() => { a.classList.remove('up'); c.classList.remove('up'); mOpen = []; mLock = false; mHud(); }, 900);
});
function memOpen() { M.title.textContent = T('🪐 Space memory', '🪐 Mémoire de l\'espace'); M.x.setAttribute('aria-label', T('Close', 'Fermer')); show(M); mDeal(); }
function memClose() { clearInterval(mTick); hide(M); }
M.x.onclick = memClose;

// =====================================================================
// 🌙 Moon lander
// =====================================================================
// [EN, FR, gravity m/s², ground colour, sky tint, fact EN, fact FR]
const WORLDS = [
  ['the Moon', 'la Lune', 1.62, '#9a9aa2', '#05071a', 'On the Moon you weigh 6 times less than on Earth.', 'Sur la Lune, tu pèses 6 fois moins que sur Terre.'],
  ['Titan', 'Titan', 1.35, '#c98b3e', '#2a1a08', 'Titan is Saturn\'s biggest moon. Its air is so thick you could fly with wings strapped to your arms!', 'Titan est la plus grosse lune de Saturne. Son air est si épais qu\'on pourrait voler avec des ailes aux bras !'],
  ['Mars', 'Mars', 3.71, '#c1502e', '#2b0e08', 'Mars has weak gravity and thin air, so landers use parachutes AND rockets.', 'Mars a une gravité faible et un air très fin : les atterrisseurs utilisent des parachutes ET des fusées.'],
  ['Mercury', 'Mercure', 3.7, '#7d7a75', '#000', 'Mercury has almost the same gravity as Mars, even though it is smaller.', 'Mercure a presque la même gravité que Mars, alors qu\'elle est plus petite.'],
  ['Venus', 'Vénus', 8.87, '#c9a35a', '#3a2a08', 'Venus is almost as heavy as Earth, but its surface is hotter than a pizza oven.', 'Vénus est presque aussi lourde que la Terre, mais sa surface est plus chaude qu\'un four à pizza.'],
  ['Earth', 'la Terre', 9.81, '#3f8a46', '#0b2a55', 'Earth\'s gravity pulls you down at 9.8 metres per second, every second.', 'La gravité de la Terre te tire vers le bas de 9,8 mètres par seconde, chaque seconde.'],
];
const L = makeWin('landGame');
const lcv = document.createElement('canvas'), lctx = lcv.getContext('2d');
const pad = document.createElement('div'); pad.className = 'lPad';
pad.innerHTML = `<div class="lr"><button type="button" data-k="l" aria-label="Left">◀</button><button type="button" data-k="r" aria-label="Right">▶</button></div><button type="button" class="fire" data-k="f" aria-label="Engine">🔥</button>`;
L.body.prepend(lcv); L.body.append(pad);
const keys = { l: false, r: false, f: false };
let LW = 0, LH = 0, lv = 0, ship, ground = [], padX = 0, padW = 0, lRun = false, lRaf = 0, lState = 'fly', lt = 0, lScore = 0, lStars = [], lParts = [];
const lBest = () => +store.get('ms_lander_best') || 0;
function lSize() { const r = L.body.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); LW = r.width; LH = r.height; lcv.width = LW * d; lcv.height = LH * d; lctx.setTransform(d, 0, 0, d, 0, 0); }
function lLevel() {
  L.msg.classList.remove('on'); lSize();
  const w = WORLDS[lv % WORLDS.length];
  padW = Math.max(46, 110 - lv * 8);
  padX = 40 + Math.random() * (LW - 80 - padW);
  ground = []; const n = 28, base = LH - 150;
  for (let i = 0; i <= n; i++) { const x = i / n * LW; let y = base + (Math.random() - .5) * 70 - Math.sin(i * .7) * 20; if (x >= padX - 4 && x <= padX + padW + 4) y = base; ground.push([x, y]); }
  ground = ground.map(([x, y]) => (x >= padX - LW / n && x <= padX + padW + LW / n) ? [x, base] : [x, y]);
  lStars = [...Array(80)].map(() => [Math.random() * LW, Math.random() * (LH - 200), Math.random() * 1.4 + .3]);
  ship = { x: LW * (padX > LW / 2 ? .2 : .8), y: 70, vx: (Math.random() - .5) * 4, vy: 0, fuel: 100, a: 0 };
  lParts = []; lState = 'fly'; lHud();
}
function lHud() { const w = WORLDS[lv % WORLDS.length]; L.sc.textContent = `${T('Level', 'Niveau')} ${lv + 1} · ⛽ ${Math.max(0, Math.round(ship?.fuel ?? 100))}% · ⭐ ${lScore}` + (lBest() ? ` · 🏆 ${lBest()}` : ''); L.title.textContent = `🌙 ${T('Land on', 'Atterris sur')} ${T(w[0], w[1])}`; }
function groundY(x) { for (let i = 1; i < ground.length; i++) if (x <= ground[i][0]) { const [x0, y0] = ground[i - 1], [x1, y1] = ground[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); } return LH; }
let lLast = 0;
function lFrame(ts) { try { lFrameBody(ts); } catch (e) { console.warn('game frame', e); if (lRun) lRaf = requestAnimationFrame(lFrame); } }   // one bad frame never freezes the game
function lFrameBody(ts) {
  lt++; const w = WORLDS[lv % WORLDS.length], scale = 12;   // 12 px = 1 metre
  const dt = Math.min(1 / 30, Math.max(1 / 240, ((ts || 0) - lLast) / 1000 || 1 / 60)); lLast = ts || 0;   // real time, so 60 Hz and 120 Hz screens play the same
  const sky = lctx.createLinearGradient(0, 0, 0, LH); sky.addColorStop(0, '#02030d'); sky.addColorStop(1, w[4]); lctx.fillStyle = sky; lctx.fillRect(0, 0, LW, LH);
  lctx.fillStyle = '#fff'; lStars.forEach(([x, y, s]) => lctx.fillRect(x, y, s, s));
  if (lState === 'fly') {
    const thrust = keys.f && ship.fuel > 0;
    ship.vy += w[2] * dt; if (thrust) { ship.vy -= 2.2 * Math.max(w[2], 3) * dt; ship.fuel -= 22 * dt; }
    if (keys.l && ship.fuel > 0) { ship.vx -= 8 * dt; ship.fuel -= 6 * dt; ship.a = Math.max(-.35, ship.a - .04); }
    else if (keys.r && ship.fuel > 0) { ship.vx += 8 * dt; ship.fuel -= 6 * dt; ship.a = Math.min(.35, ship.a + .04); }
    else ship.a *= .9;
    ship.x += ship.vx * dt * scale; ship.y += ship.vy * dt * scale;
    if (ship.x < 10) { ship.x = 10; ship.vx = 0; } if (ship.x > LW - 10) { ship.x = LW - 10; ship.vx = 0; } if (ship.y < 20) { ship.y = 20; ship.vy = Math.max(0, ship.vy); }
    if (thrust && lt % 2) for (let k = 0; k < 2; k++) lParts.push({ x: ship.x + (Math.random() - .5) * 6, y: ship.y + 16, vx: (Math.random() - .5) * 1.2, vy: 2 + Math.random() * 2, l: 18, c: Math.random() < .5 ? '#ffb347' : '#ffe08a' });
    const gy = groundY(ship.x);
    if (ship.y + 14 >= gy) {
      ship.y = gy - 14;
      const onPad = ship.x > padX + 6 && ship.x < padX + padW - 6, soft = ship.vy < 2.2 && Math.abs(ship.vx) < 2.2;
      if (onPad && soft) {
        lState = 'won'; const pts = 10 + Math.round(ship.fuel / 4) + lv * 5; lScore += pts;
        if (lScore > lBest()) store.set('ms_lander_best', lScore); lHud();
        setTimeout(() => { const [next, out] = say(L, T('Perfect landing! 🎉', 'Atterrissage parfait ! 🎉'), `+${pts} ⭐ · ${T('Gravity on', 'Gravité sur')} ${T(w[0], w[1])}: ${String(w[2]).replace('.', fr() ? ',' : '.')} m/s²<br>${T(w[5], w[6])}`, [[T('🚀 Next world', '🚀 Monde suivant')], [T('Close', 'Fermer'), 'ghost']]); next.onclick = () => { lv++; lLevel(); }; out.onclick = landClose; }, 600);
      } else {
        lState = 'lost'; for (let k = 0; k < 40; k++) { const a = Math.random() * 7, v = Math.random() * 4 + 1; lParts.push({ x: ship.x, y: ship.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, l: 40, c: Math.random() < .5 ? '#ff8a65' : '#ffe08a' }); }
        const why = !onPad ? T('Missed the landing pad.', 'Tu as raté la piste.') : T('Too fast! Use 🔥 to slow down before touching the ground.', 'Trop vite ! Utilise 🔥 pour freiner avant de toucher le sol.');
        const final = lScore;
        setTimeout(() => { const [again, out] = say(L, T('Crash! 💥', 'Crash ! 💥'), `${why}<br>⭐ ${final}` + (lBest() ? ` · 🏆 ${lBest()}` : ''), [[T('🔄 Try again', '🔄 Réessayer')], [T('Close', 'Fermer'), 'ghost']]); again.onclick = () => { lv = 0; lScore = 0; lLevel(); }; out.onclick = landClose; }, 900);
      }
    }
    if (lt % 6 === 0) lHud();
  }
  // ground + pad
  lctx.fillStyle = w[3]; lctx.beginPath(); lctx.moveTo(0, LH); ground.forEach(([x, y]) => lctx.lineTo(x, y)); lctx.lineTo(LW, LH); lctx.closePath(); lctx.fill();
  lctx.fillStyle = 'rgba(0,0,0,.18)'; for (let i = 0; i < 18; i++) { const x = (i * 97) % LW, y = groundY(x) + 30 + (i * 37) % 60; lctx.beginPath(); lctx.ellipse(x, y, 14, 5, 0, 0, 7); lctx.fill(); }
  const py = groundY(padX + padW / 2);
  lctx.fillStyle = '#ffd66b'; lctx.fillRect(padX, py - 3, padW, 5);
  if ((lt >> 4) % 2 || lState !== 'fly') { lctx.fillStyle = '#7cf7ff'; lctx.fillRect(padX, py - 8, 4, 5); lctx.fillRect(padX + padW - 4, py - 8, 4, 5); }
  // particles
  for (let i = lParts.length - 1; i >= 0; i--) { const p = lParts[i]; p.x += p.vx; p.y += p.vy; p.vy += .05; if (--p.l <= 0) { lParts.splice(i, 1); continue; } lctx.globalAlpha = p.l / 40; lctx.fillStyle = p.c; lctx.fillRect(p.x, p.y, 3, 3); }
  lctx.globalAlpha = 1;
  // lander
  if (lState !== 'lost') {
    lctx.save(); lctx.translate(ship.x, ship.y); lctx.rotate(ship.a);
    lctx.strokeStyle = '#ddd'; lctx.lineWidth = 2; lctx.beginPath(); lctx.moveTo(-8, 6); lctx.lineTo(-13, 14); lctx.moveTo(8, 6); lctx.lineTo(13, 14); lctx.stroke();
    lctx.fillStyle = '#e9b949'; lctx.fillRect(-10, 0, 20, 8);
    lctx.fillStyle = '#f3f5ff'; lctx.beginPath(); lctx.arc(0, -4, 9, Math.PI, 0); lctx.lineTo(9, 0); lctx.lineTo(-9, 0); lctx.fill();
    lctx.fillStyle = '#5aa8ff'; lctx.beginPath(); lctx.arc(0, -5, 3.5, 0, 7); lctx.fill();
    lctx.restore();
  }
  // speed meter: green when slow enough to land
  if (lState === 'fly') {
    const ok = ship.vy < 2.2 && Math.abs(ship.vx) < 2.2;
    lctx.font = "600 13px 'Space Grotesk',sans-serif"; lctx.textAlign = 'left'; lctx.fillStyle = ok ? '#7dffa0' : '#ff8a65';
    lctx.fillText(`${T('Speed', 'Vitesse')} ${Math.max(0, ship.vy).toFixed(1).replace('.', fr() ? ',' : '.')} m/s ${ok ? '✓' : '⚠'}`, 14, 22);
    lctx.fillStyle = '#aab3e0'; lctx.fillText(`${T('Gravity', 'Gravité')} ${String(w[2]).replace('.', fr() ? ',' : '.')} m/s²`, 14, 40);
  }
  if (lRun) lRaf = requestAnimationFrame(lFrame);
}
const press = (k, v) => { keys[k] = v; pad.querySelector(`[data-k=${k}]`)?.classList.toggle('on', v); };
pad.querySelectorAll('button').forEach(b => {
  const k = b.dataset.k;
  b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); press(k, true); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => b.addEventListener(ev, () => press(k, false)));
  b.addEventListener('contextmenu', e => e.preventDefault());
});
const KEYS = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'f', ' ': 'f' };
addEventListener('keydown', e => {
  if (L.w.classList.contains('on')) { if (KEYS[e.key]) { e.preventDefault(); press(KEYS[e.key], true); } if (e.key === 'Escape') landClose(); }
  else if (M.w.classList.contains('on') && e.key === 'Escape') memClose();
});
addEventListener('keyup', e => { if (L.w.classList.contains('on') && KEYS[e.key]) press(KEYS[e.key], false); });
function landOpen() {
  show(L); L.x.setAttribute('aria-label', T('Close', 'Fermer')); lv = 0; lScore = 0; lLevel();
  const w = WORLDS[0];
  const [go] = say(L, T('🌙 Moon lander', '🌙 Atterrisseur lunaire'), T('Hold 🔥 to fire the engine and slow down. Use ◀ ▶ to steer. Land gently on the yellow pad!<br>Each level is a new world with its real gravity.', 'Garde 🔥 appuyé pour freiner avec le moteur. ◀ ▶ pour te diriger. Pose-toi doucement sur la piste jaune !<br>Chaque niveau est un nouveau monde avec sa vraie gravité.'), [[T('🚀 Start', '🚀 Décoller')]]);
  go.onclick = () => { lLevel(); };
  lRun = true; cancelAnimationFrame(lRaf); lRaf = requestAnimationFrame(lFrame);
  // wait on the start card: freeze the ship until it is closed
  lState = 'wait';
  go.addEventListener('click', () => { lState = 'fly'; }, { once: true });
}
function landClose() { lRun = false; cancelAnimationFrame(lRaf); Object.keys(keys).forEach(k => press(k, false)); hide(L); }
L.x.onclick = landClose;
addEventListener('resize', () => { if (L.w.classList.contains('on')) lSize(); });
document.addEventListener('visibilitychange', () => { if (!L.w.classList.contains('on')) return; lRun = !document.hidden; if (lRun) lRaf = requestAnimationFrame(lFrame); });

SS.games = { memory: memOpen, lander: landOpen };

// ---------- Buttons in Play, after Space battle ----------
const memBtn = document.createElement('button'); memBtn.type = 'button'; memBtn.id = 'memBtn'; memBtn.onclick = memOpen;
const landBtn = document.createElement('button'); landBtn.type = 'button'; landBtn.id = 'landBtn'; landBtn.onclick = landOpen;
const labels = () => { memBtn.textContent = `🃏 ${T('Space memory', 'Mémoire de l\'espace')}`; landBtn.textContent = `🌙 ${T('Moon lander', 'Atterrisseur lunaire')}`; };
labels();
// (now opened from the Game Zone Galaxy hub in arcade.js)
{ const prev = SS.setLang; if (prev) SS.setLang = (...a) => { const r = prev(...a); labels(); if (L.w.classList.contains('on')) lHud(); return r; }; }

{ const o = new URLSearchParams(location.search).get('open'); if (o === 'memory') setTimeout(memOpen, 600); if (o === 'lander') setTimeout(landOpen, 600); }
