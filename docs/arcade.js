// =====================================================================
// 🎮 Game Zone Galaxy / Zone de jeux Galaxie
// One place for every game, sorted for kids, teens & adults and 2 players.
// 10 games live here + the 3 games from battle.js and games.js.
// Every game: top 5 with names (this device), and "Challenge a friend" links:
//   ?open=game&g=<id>&beat=<score>&by=<name>   ·   hub: ?open=games
// All games work offline.
// =====================================================================
const SS = window.SS;
const $ = id => document.getElementById(id);
const fr = () => SS.lang === 'fr';
const T = (en, f) => (fr() ? f : en);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const num = n => fr() ? String(n).replace('.', ',') : String(n);

// ---------- Look ----------
const css = document.createElement('style');
css.textContent = `
#gz,#gzPlay{position:fixed;inset:0;z-index:4000;display:none;flex-direction:column;background:radial-gradient(ellipse at 30% 15%,#22307a 0%,#0b1030 55%,#05071a 100%);color:#fff;font-family:'Space Grotesk',system-ui,sans-serif}
#gz.on,#gzPlay.on{display:flex}
#gzPlay{z-index:4001;user-select:none;-webkit-user-select:none}
.gzTop{display:flex;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top)) 14px 8px}
.gzTop h3{margin:0;flex:1;font-size:18px;color:#ffe08a}
.gzTop .sc{font-size:13px;color:#ffe08a;text-align:right}
.gzTop button{flex:none;width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;font-size:18px;cursor:pointer}
.gzTop h3{min-width:0;font-size:clamp(15px,4.4vw,18px)!important;line-height:1.15}
.gzTop .chipSlot{display:flex;gap:6px;flex:none}
.gzTop .chipSlot button.coinChip{width:auto;height:34px;border-radius:999px;padding:0 10px;font:800 14px 'Space Grotesk',sans-serif;display:inline-flex;align-items:center;gap:4px}
#gz .gzScroll{flex:1;overflow:auto;padding:0 14px calc(18px + env(safe-area-inset-bottom));-webkit-overflow-scrolling:touch}
#gz .gzIntro{margin:2px 0 12px;color:#c9d0f5;font-size:14px;line-height:1.4}
#gz .chips{display:flex;gap:8px;overflow-x:auto;padding-bottom:6px;margin-bottom:10px}
#gz .chips button{flex:none;border-radius:999px;border:1px solid rgba(255,214,107,.5);background:rgba(255,255,255,.06);color:#fff;padding:8px 14px;font:600 14px 'Space Grotesk',sans-serif;cursor:pointer}
#gz .chips button.on{background:#ffd66b;color:#1a1530;border-color:#ffd66b}
#gz .gzGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
#gz .gzCard{position:relative;text-align:left;border-radius:16px;border:1px solid rgba(124,150,255,.35);background:linear-gradient(160deg,rgba(60,80,200,.35),rgba(20,26,80,.6));color:#fff;padding:12px;cursor:pointer;font-family:inherit;display:flex;flex-direction:column;gap:4px;min-height:150px}
#gz .gzCard:active{transform:scale(.98)}
#gz .gzScroll{background-image:linear-gradient(rgba(95,211,176,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(95,211,176,.05) 1px,transparent 1px);background-size:28px 28px}
#gz .gzCard{overflow:hidden;animation:gzGlow 3.2s ease-in-out infinite}
#gz .gzCard:nth-child(2n){animation-delay:-.8s}#gz .gzCard:nth-child(3n){animation-delay:-1.6s}#gz .gzCard:nth-child(4n){animation-delay:-2.4s}
@keyframes gzGlow{0%,100%{box-shadow:0 0 0 1px rgba(95,211,176,.15),0 0 0 rgba(95,211,176,0)}50%{box-shadow:0 0 0 1px rgba(95,211,176,.55),0 0 18px rgba(95,211,176,.28)}}
#gz .gzCard::after{content:'';position:absolute;top:0;bottom:0;left:-60%;width:40%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.09),transparent);animation:gzSweep 5s ease-in-out infinite;pointer-events:none}
#gz .gzCard:nth-child(2n)::after{animation-delay:-1.3s}#gz .gzCard:nth-child(3n)::after{animation-delay:-2.6s}
@keyframes gzSweep{0%,60%{left:-60%}100%{left:130%}}
#gz .gzCard .e{display:inline-block;animation:gzBob 2.6s ease-in-out infinite}#gz .gzCard:nth-child(2n) .e{animation-delay:-1.3s}
@keyframes gzBob{50%{transform:translateY(-4px) rotate(-4deg)}}
@media (prefers-reduced-motion:reduce){#gz .gzCard,#gz .gzCard::after,#gz .gzCard .e{animation:none}}
#gz .gzCard .e{font-size:34px;line-height:1}
#gz .gzCard b{font-size:16px}
#gz .gzCard p{margin:0;font-size:12.5px;color:#c9d0f5;line-height:1.35;flex:1}
#gz .gzCard .tags{display:flex;flex-wrap:wrap;gap:4px}
#gz .gzCard .tags span{font-size:11px;padding:2px 7px;border-radius:999px;background:rgba(255,255,255,.12)}
#gz .gzCard .tags .k{background:rgba(125,255,160,.22)}
#gz .gzCard .tags .a{background:rgba(255,138,101,.25)}
#gz .gzCard .tags .p{background:rgba(124,247,255,.22)}
#gz .gzCard .best{font-size:12px;color:#ffe08a}
#gz .gzNew{position:absolute;top:8px;right:8px;font-size:10px;font-weight:700;background:#ff7ab6;color:#fff;border-radius:999px;padding:2px 7px}
#gzPlay .gzBody{position:relative;flex:1;min-height:0;overflow:hidden}
#gzPlay canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
#gzPlay .gzHelp{position:absolute;right:8px;top:var(--helpTop,8px);display:flex;flex-direction:column;gap:6px;z-index:3}
#gzPlay .gzPad{position:absolute;left:0;right:0;bottom:calc(10px + env(safe-area-inset-bottom));display:flex;justify-content:space-between;padding:0 12px;z-index:3;touch-action:none}
#gzPlay .gzPad .grp{display:flex;gap:8px}
#gzPlay .gzPad button{width:min(21vw,86px);height:min(17vw,70px);border-radius:18px;border:2px solid rgba(124,247,255,.55);background:rgba(40,60,160,.55);color:#fff;font:900 30px/1 'Space Grotesk',sans-serif;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;box-shadow:inset 0 -4px 0 rgba(0,0,0,.25)}
#gzPlay .gzPad button.on{background:#ffd66b;color:#1a1530;transform:translateY(2px)}
#gzPlay .gzPad button.big{background:rgba(255,214,107,.28);border-color:#ffd66b}
#gzPlay .gzHelp button{font:700 12px 'Space Grotesk',sans-serif;border-radius:12px;border:1px solid rgba(255,214,107,.6);background:rgba(20,26,80,.85);color:#ffe08a;padding:7px 9px;cursor:pointer;text-align:left}
#gzPlay .gzHtml{position:absolute;inset:0;overflow:auto;padding:10px 14px calc(16px + env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center}
#gzPlay .gzMsg{position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:rgba(5,7,26,.82);padding:16px;text-align:center;z-index:5;overflow:auto}
#gzPlay .gzMsg.on{display:flex}
#gzPlay .gzMsg>div{max-width:340px;width:100%}
#gzPlay .gzMsg h4{margin:0 0 8px;font-size:26px;color:#ffe08a}
#gzPlay .gzMsg p{margin:0 0 12px;font-size:15px;color:#dde3ff;line-height:1.45}
#gzPlay .gzMsg .chal{background:rgba(255,214,107,.18);border:1px solid #ffd66b;border-radius:12px;padding:8px 10px;margin-bottom:12px;color:#ffe08a}
#gzPlay .gzMsg form{display:flex;gap:6px;margin:6px 0 12px}
#gzPlay .gzMsg input{flex:1;min-width:0;font-size:16px;padding:10px 12px;border-radius:12px;border:1px solid #ffe08a;background:#0b1030;color:#fff}
#gzPlay .gzMsg ol{margin:6px auto 12px;padding:0;list-style:none;text-align:left;max-width:240px}
#gzPlay .gzMsg li{display:flex;justify-content:space-between;padding:4px 10px;border-radius:8px}
#gzPlay .gzMsg li.me{background:rgba(255,214,107,.2)}
#gzPlay .lvPick input[type=range]{flex:1;-webkit-appearance:none;appearance:none;height:16px;border-radius:99px;background:linear-gradient(90deg,var(--c,#5fd38a) var(--p,100%),rgba(255,255,255,.15) var(--p,100%));outline:none}
#gzPlay .lvPick input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:30px;height:30px;border-radius:50%;background:#fff;border:4px solid var(--c,#5fd38a);box-shadow:0 2px 6px rgba(0,0,0,.4)}
#gzPlay .lvPick input[type=range]::-moz-range-thumb{width:24px;height:24px;border-radius:50%;background:#fff;border:4px solid var(--c,#5fd38a)}
#gzPlay .lvB{width:38px;height:38px;border-radius:50%;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.1);color:#fff;font-size:15px;cursor:pointer}
#gzPlay .gzMsg small{display:block;color:#aab3e0;font-size:12px;margin-top:8px}
.gzB{font:700 15px 'Space Grotesk',system-ui,sans-serif;padding:10px 16px;border-radius:999px;border:0;background:#ffd66b;color:#1a1530;cursor:pointer;margin:4px}
.gzB.ghost{background:rgba(255,255,255,.12);color:#fff}
.gzB.blue{background:#5aa8ff;color:#fff}
#gzToast{position:fixed;left:50%;bottom:calc(30px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:4100;background:#ffd66b;color:#1a1530;font:700 14px 'Space Grotesk',sans-serif;padding:10px 16px;border-radius:999px;display:none}
/* html games */
.gzQ{font-size:clamp(20px,5.5vw,28px);font-weight:700;text-align:center;margin:10px 0 14px;max-width:520px}
.gzOpts{display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%;max-width:520px}
.gzOpts button,.gzTiles button{font:700 17px 'Space Grotesk',sans-serif;padding:14px 10px;border-radius:14px;border:1px solid rgba(124,150,255,.45);background:rgba(60,80,200,.35);color:#fff;cursor:pointer;min-height:56px}
.gzOpts button.ok{background:#3fae6a;border-color:#7dffa0}.gzOpts button.no{background:#b8413a;border-color:#ff8a65}
.gzTiles{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;max-width:520px}
.gzTiles button{min-width:52px}
.gzTiles button[disabled]{opacity:.25}
.gzBar{width:100%;max-width:520px;height:8px;border-radius:99px;background:rgba(255,255,255,.12);overflow:hidden;margin:4px 0 8px}
.gzBar i{display:block;height:100%;background:#ffd66b;transition:width .2s linear}
.gzWord{font-size:clamp(26px,8vw,40px);letter-spacing:.12em;font-weight:700;min-height:1.3em;margin:8px 0;color:#ffe08a;text-align:center}
.gzSmall{font-size:14px;color:#c9d0f5;text-align:center;margin:6px 0;max-width:520px;line-height:1.4}
.gzPlanets{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;width:100%;max-width:460px}
.gzPlanets button{aspect-ratio:1;border-radius:50%;border:2px solid rgba(255,255,255,.25);color:#fff;font:700 12px 'Space Grotesk',sans-serif;cursor:pointer;display:flex;align-items:flex-end;justify-content:center;padding-bottom:6px;text-shadow:0 1px 3px #000}
.gzPlanets button.done{opacity:.25;pointer-events:none}
.gzPlanets button.shake{animation:gzShake .35s}
@keyframes gzShake{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
.gzOrder{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;min-height:30px;margin:8px 0;font-size:13px}
.gzOrder span{background:rgba(255,214,107,.2);border-radius:999px;padding:3px 9px}
.gzDuel{position:absolute;inset:0;display:flex;flex-direction:column}
.gzDuel .half{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:10px}
.gzDuel .half.top{transform:rotate(180deg);background:rgba(255,122,182,.08);border-bottom:2px dashed rgba(255,255,255,.25)}
.gzDuel .half.bot{background:rgba(90,168,255,.08)}
.gzDuel .who{font-size:15px;font-weight:700}
.gzDuel .q{font-size:clamp(26px,8vw,40px);font-weight:700}
.gzDuel .row{display:flex;gap:10px}
.gzDuel .row button{font:700 22px 'Space Grotesk',sans-serif;width:clamp(70px,24vw,110px);height:64px;border-radius:16px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.1);color:#fff;cursor:pointer}
.gzDuel .row button.ok{background:#3fae6a}.gzDuel .row button.no{background:#b8413a}
body.gzOn #sheet,body.gzOn #tabbar{visibility:hidden}
#sheet .gzEntry{grid-column:1/-1;display:flex;align-items:center;gap:12px;text-align:left;border-radius:18px;border:2px solid #ffd66b;background:linear-gradient(120deg,rgba(255,214,107,.28),rgba(124,90,255,.3));color:#fff;padding:14px 16px;font:700 18px 'Space Grotesk',sans-serif;cursor:pointer;box-shadow:0 0 18px rgba(255,214,107,.25)}
#sheet .gzEntry .e{font-size:34px}
#sheet .gzEntry small{display:block;font:500 13px 'Space Grotesk',sans-serif;color:#ffe9b0;margin-top:2px}
#sheet .gzEntry .go{margin-left:auto;font-size:22px;color:#ffe08a}
`;
document.head.append(css);

// =====================================================================
// Scores, names, challenges
// =====================================================================
const topKey = id => 'ms_g_' + id;
const getTop = id => { try { return JSON.parse(store.get(topKey(id)) || '[]'); } catch { return []; } };
const bestOf = id => {
  if (id === 'battle') { try { return JSON.parse(store.get('ms_battle_top') || '[]')[0]?.s || 0; } catch { return 0; } }
  if (id === 'memory') { const m = +store.get('ms_mem_best'); return m ? m : 0; }
  if (id === 'lander') return +store.get('ms_lander_best') || 0;
  if (['blocks', 'brain', 'cards', 'battle', 'word'].includes(id)) return +store.get('ms_lv_' + id) > 1 ? +store.get('ms_lv_' + id) : 0;
  if (id === 'match') { try { return JSON.parse(store.get('ms_gm') || '{}').lvl > 1 ? 1 : 0; } catch { return 0; } }
  return getTop(id)[0]?.s || 0;
};
const toast = msg => { let t = $('gzToast'); if (!t) { t = document.createElement('div'); t.id = 'gzToast'; document.body.append(t); } t.textContent = msg; t.style.display = 'block'; clearTimeout(toast.k); toast.k = setTimeout(() => t.style.display = 'none', 2600); };
async function challenge(g, score) {
  const by = (store.get('ms_battle_name') || '').trim();
  const u = new URL(location.origin + location.pathname);
  u.searchParams.set('open', 'game'); u.searchParams.set('g', g.id); u.searchParams.set('beat', score); if (by) u.searchParams.set('by', by); if (fr()) u.searchParams.set('lang', 'fr');
  const text = T(`🚀 I scored ${score} in ${g.en} on Space Explorer. Can you beat me?`, `🚀 J'ai fait ${score} à ${g.fr} sur Space Explorer. Tu peux me battre ?`);
  u.searchParams.set('ref', 'share-game');
  if (SS.shareCard) return SS.shareCard({ emoji: g.e, title: T(g.en, g.fr), big: String(score), line: T('Can you beat my score?', 'Tu peux battre mon score ?'), url: u.href, text, ev: 'game-' + g.id });
  try { if (navigator.share) { await navigator.share({ title: 'Space Explorer', text, url: u.href }); return; } } catch (e) { if (e?.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text + ' ' + u.href); toast(T('Link copied! Send it to a friend 📣', 'Lien copié ! Envoie-le à un ami 📣')); }
  catch { prompt(T('Copy this link:', 'Copie ce lien :'), u.href); }
}

// =====================================================================
// The play window (shared by the 10 games)
// =====================================================================
const P = document.createElement('div'); P.id = 'gzPlay'; P.setAttribute('role', 'dialog'); P.setAttribute('aria-modal', 'true');
P.innerHTML = `<div class="gzTop"><button type="button" data-a="back" aria-label="Back">‹</button><h3></h3><span class="sc"></span><button type="button" data-a="close" aria-label="Close">✕</button></div><div class="gzBody"><div class="gzMsg"><div></div></div></div>`;
document.body.append(P);
const pTitle = P.querySelector('h3'), pSc = P.querySelector('.sc'), pBody = P.querySelector('.gzBody'), pMsg = P.querySelector('.gzMsg'), pMsgIn = pMsg.firstElementChild;
let cur = null, raf = 0, last = 0, running = false, cv = null, ctx = null, W = 0, H = 0, html = null, chal = null;

function sizeCanvas() { if (!cv) return; const r = pBody.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); }
function loop(ts) {
  if (!running) return;
  const dt = Math.min(1 / 30, Math.max(0, (ts - last) / 1000 || 0)); last = ts;
  try { cur.step?.(dt); cur.draw?.(); } catch (e) { console.warn('game frame', e); }   // one bad frame never freezes a game
  raf = requestAnimationFrame(loop);
}
const api = {
  get W() { return W; }, get H() { return H; }, get ctx() { return ctx; }, get el() { return html; },
  hud: s => { pSc.textContent = s; },
  over: (score, line) => gameOver(score, line),
  get L() { return cur?.L || 1; },
  win: (score, line) => levelWin(score, line),
  stars(n) { return [...Array(n)].map(() => ({ x: Math.random(), y: Math.random(), s: Math.random() * 1.5 + .3, v: Math.random() * .6 + .2 })); },
  drawStars(st, speed = 0, dt = 0) { ctx.fillStyle = '#05071a'; ctx.fillRect(0, 0, W, H); for (const s of st) { s.y += s.v * speed * dt; if (s.y > 1) { s.y = 0; s.x = Math.random(); } ctx.globalAlpha = .4 + .6 * s.s / 1.8; ctx.fillStyle = '#fff'; ctx.fillRect(s.x * W, s.y * H, s.s, s.s); } ctx.globalAlpha = 1; },
  boom(list, x, y, c, n = 16) { for (let k = 0; k < n; k++) { const a = Math.random() * 7, v = rnd(40, 200); list.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: .6, c }); } },
  drawBits(list, dt) { for (let i = list.length - 1; i >= 0; i--) { const p = list[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.l -= dt; if (p.l <= 0) { list.splice(i, 1); continue; } ctx.globalAlpha = Math.min(1, p.l * 2); ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, 3, 3); } ctx.globalAlpha = 1; },
  rocket(x, y, ang = 0, sc = 1, flame = true) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(sc, sc);
    if (flame) { const f = 8 + Math.sin(performance.now() / 40) * 4; ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.moveTo(-5, 14); ctx.lineTo(0, 14 + f + 6); ctx.lineTo(5, 14); ctx.fill(); }
    ctx.fillStyle = '#d9574a'; ctx.beginPath(); ctx.moveTo(-6, 6); ctx.lineTo(-15, 16); ctx.lineTo(-6, 13); ctx.fill(); ctx.beginPath(); ctx.moveTo(6, 6); ctx.lineTo(15, 16); ctx.lineTo(6, 13); ctx.fill();
    ctx.fillStyle = '#f3f5ff'; ctx.beginPath(); ctx.moveTo(0, -20); ctx.quadraticCurveTo(9, -8, 7, 14); ctx.lineTo(-7, 14); ctx.quadraticCurveTo(-9, -8, 0, -20); ctx.fill();
    ctx.fillStyle = '#5aa8ff'; ctx.beginPath(); ctx.arc(0, -5, 3.8, 0, 7); ctx.fill(); ctx.restore();
  },
  rock(x, y, r, rot = 0, pts) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = '#8b7766'; ctx.beginPath(); const p = pts || [1, .9, 1.05, .85, 1, .95, .88, 1.02, .93]; p.forEach((m, k) => { const a = k / p.length * 6.283; ctx.lineTo(Math.cos(a) * r * m, Math.sin(a) * r * m); }); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#6b5a4c'; ctx.beginPath(); ctx.arc(r * .3, -r * .2, r * .22, 0, 7); ctx.arc(-r * .3, r * .3, r * .15, 0, 7); ctx.fill(); ctx.restore(); },
  star(x, y, r, col = '#ffd54f') { ctx.beginPath(); for (let i = 0; i < 10; i++) { const q = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * .45 : r; ctx.lineTo(x + Math.cos(q) * rr, y + Math.sin(q) * rr); } ctx.closePath(); ctx.fillStyle = col; ctx.fill(); },
  text(s, x, y, size = 16, col = '#fff', align = 'center', weight = 700) { ctx.font = `${weight} ${size}px 'Space Grotesk',sans-serif`; ctx.fillStyle = col; ctx.textAlign = align; ctx.fillText(s, x, y); },
};

function say(h, p, buttons, extra = '') {
  pMsgIn.innerHTML = `<h4>${h}</h4>${extra}${p ? `<p>${p}</p>` : ''}` + buttons.map(([lab, cls]) => `<button type="button" class="gzB ${cls || ''}">${lab}</button>`).join('');
  pMsg.classList.add('on');
  return [...pMsgIn.querySelectorAll(':scope > button')];
}
function setupBody(g) {
  pBody.querySelectorAll('canvas,.gzHtml,.gzPad').forEach(e => e.remove()); pBody.style.removeProperty('--helpTop'); cv = ctx = html = null;
  if (g.kind === 'canvas') { cv = document.createElement('canvas'); ctx = cv.getContext('2d'); pBody.prepend(cv); sizeCanvas(); bindPointer(); }
  else { html = document.createElement('div'); html.className = 'gzHtml'; pBody.prepend(html); }
}
function bindPointer() {
  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', e => { if (!running) return; cv.setPointerCapture?.(e.pointerId); cur.pointer?.('down', ...pos(e), e); });
  cv.addEventListener('pointermove', e => { if (!running) return; cur.pointer?.('move', ...pos(e), e); });
  ['pointerup', 'pointercancel'].forEach(ev => cv.addEventListener(ev, e => { if (running) cur.pointer?.('up', ...pos(e), e); }));
}
const lvOf = g => g.getL ? g.getL() : Math.max(1, +store.get('ms_lv_' + g.id) || 1);
const diff = L => L < 4 ? ['Normal', 'Normal', '#5fd38a'] : L < 9 ? ['Hard', 'Difficile', '#ff8a3d'] : ['Extra hard', 'Très difficile', '#e0503a'];
// The level picker on the start screen: slide (or tap ◀ ▶) to replay any level you have unlocked
function levelBox(g) { const top = lvOf(g); g.pickL = top; return `<div class="lvPick" style="margin:6px 0 14px"><div class="lvD" style="font:800 28px 'Space Grotesk',sans-serif;letter-spacing:.04em"></div>
  <div style="display:${top === 1 ? 'none' : 'flex'};align-items:center;gap:8px;margin:10px 0 4px"><button type="button" class="lvB" data-d="-1">◀</button><input type="range" min="1" max="${top}" value="${top}" step="1" aria-label="${T('Level', 'Niveau')}" ${top === 1 ? 'disabled' : ''}><button type="button" class="lvB" data-d="1">▶</button></div>
  <small style="color:#aab3e0">${top > 1 ? T(`Slide to replay any of your ${top} levels`, `Glisse pour rejouer un de tes ${top} niveaux`) : T('🔒 Win Level 1 to unlock Level 2', '🔒 Gagne le niveau 1 pour débloquer le niveau 2')}</small></div>`; }
function bindLevelBox(g, btn) {
  const box = pMsgIn.querySelector('.lvPick'); if (!box) return; const r = box.querySelector('input'), dEl = box.querySelector('.lvD');
  const show = () => { const L = +r.value, d = diff(L); g.pickL = L; dEl.textContent = T(d[0], d[1]).toUpperCase(); dEl.style.color = d[2]; r.style.setProperty('--c', d[2]); r.style.setProperty('--p', (r.max > 1 ? (L - 1) / (r.max - 1) * 100 : 100) + '%'); btn.textContent = `▶ ${T('PLAY', 'JOUER')} · ${T('Level', 'Niveau')} ${L}`; };
  r.oninput = show; box.querySelectorAll('.lvB').forEach(b => b.onclick = () => { r.value = Math.max(1, Math.min(+r.max, +r.value + +b.dataset.d)); show(); }); show();
}
function openGame(g, opts = {}) {
  closeLoop(); cur = g; chal = opts.chal || null;
  pTitle.textContent = `${g.e} ${T(g.en, g.fr)}`; pSc.textContent = '';
  P.querySelector('[data-a=back]').setAttribute('aria-label', T('Back to Game Zone', 'Retour à la zone de jeux'));
  P.querySelector('[data-a=close]').setAttribute('aria-label', T('Close', 'Fermer'));
  $('sheet')?.classList.remove('open'); P.classList.add('on'); document.body.classList.add('gzOn');
  setupBody(g);
  const extra = chal ? `<div class="chal">🏆 ${chal.by ? esc(chal.by) : T('A friend', 'Un ami')} ${T('scored', 'a fait')} <b>${chal.beat}</b>. ${T('Can you beat it?', 'Tu peux faire mieux ?')}</div>` : '';
  const btns = g.modes ? g.modes() : g.levels ? [[`▶ ${T('PLAY', 'JOUER')} · ${T('Level', 'Niveau')} ${lvOf(g)}`]] : [[T('▶ Play', '▶ Jouer')]];
  const bs = say(`${g.e} ${T(g.en, g.fr)}`, T(g.howEn, g.howFr), btns, extra + (g.levels ? levelBox(g) : ''));
  bs.forEach((b, i) => b.onclick = () => start(i));
  if (g.levels) bindLevelBox(g, bs[0]);
  if (g.kind === 'canvas') { g.reset?.(api, 0); g.draw?.(); }
}
function start(mode = 0) {
  if (SS.energy && !SS.energy.take(() => start(mode))) return;
  pMsg.classList.remove('on'); cur.mode = mode; cur.revived = false; cur.L = cur.pickL || lvOf(cur); window.track?.('game-' + cur.id);
  cur.reset?.(api, mode);
  pBody.querySelector('.gzHelp')?.remove();
  if (cur.helpers) { const h = document.createElement('div'); h.className = 'gzHelp'; cur.helpers().forEach(([lab, cost, fn]) => { const b = document.createElement('button'); b.type = 'button'; b.title = lab; b.setAttribute('aria-label', lab); b.textContent = `${[...lab][0] === '↩' ? '↩️' : lab.split(' ')[0]} 🪙${cost}`; b.onclick = () => { if (running && SS.coins?.spend(cost, lab)) fn(api); }; h.append(b); }); pBody.append(h); }
  if (cur.kind === 'canvas') { running = true; last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); }
  else { running = true; cur.run?.(api, mode); }
}
function closeLoop() { running = false; cancelAnimationFrame(raf); cur?.stop?.(); }
function gameOver(score, line = '') {
  closeLoop(); score = Math.max(0, Math.round(score));
  const g = cur, top = getTop(g.id), qualifies = score > 0 && (top.length < 5 || score > top[top.length - 1].s);
  if (top.length && score > top[0].s && !g.noNames) { SS.coins?.add(1, T('new record!', 'nouveau record !')); SS.pg?.add(5); }
  if (g.id === 'merge') SS.pg?.add(Math.min(40, Math.round(score / 25)));
  const beat = chal && score > chal.beat ? `<div class="chal">🎉 ${T('You beat', 'Tu as battu')} ${chal.by ? esc(chal.by) : T('your friend', 'ton ami')}!</div>` : '';
  const board = (me, list) => list.length ? `<b>${T('🏆 Top pilots', '🏆 Meilleurs pilotes')}</b><ol>${list.map((r, i) => `<li${i === me ? ' class="me"' : ''}><span>${i + 1}. ${esc(r.n)}</span><span>⭐ ${r.s}</span></li>`).join('')}</ol>` : '';
  const end = me => {
    const list = getTop(g.id);
    const canRevive = g.revive && !g.revived;
    const bs = say(`${T('Game over!', 'Partie terminée !')} ⭐ ${score}`, line, [...(canRevive ? [[T('❤️ Keep going · 🪙 3', '❤️ Continuer · 🪙 3')]] : []), [T('🔄 Play again', '🔄 Rejouer'), canRevive ? 'ghost' : ''], [T('📣 Challenge a friend', '📣 Défier un ami'), 'blue'], [T('🎮 Game Zone', '🎮 Zone de jeux'), 'ghost']], beat + board(me, list));
    if (canRevive) { const rb = bs.shift(); rb.onclick = () => { if (!SS.coins?.spend(3, T('keep going', 'continuer'))) return; g.revived = true; pMsg.classList.remove('on'); g.revive(api); running = true; last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); }; }
    bs[0].onclick = () => openGame(g, { chal }); bs[1].onclick = () => challenge(g, score); bs[2].onclick = () => showHub();
    pMsgIn.insertAdjacentHTML('beforeend', `<small>${T('Scores are saved on this device', 'Scores gardés sur cet appareil')}</small>`);
  };
  if (!qualifies || g.noNames) return end(-1);
  pMsgIn.innerHTML = `<h4>${T('Game over!', 'Partie terminée !')} ⭐ ${score}</h4>${beat}${line ? `<p>${line}</p>` : ''}<div>${T('🏆 New high score! Your name:', '🏆 Nouveau record ! Ton prénom :')}</div><form><input maxlength="12" autocomplete="off" placeholder="${T('Your name', 'Ton prénom')}" value="${esc(store.get('ms_battle_name') || '')}" aria-label="${T('Your name', 'Ton prénom')}"><button type="submit" class="gzB">${T('Save', 'Enregistrer')}</button></form>`;
  pMsg.classList.add('on');
  const f = pMsgIn.querySelector('form'), inp = f.querySelector('input'); setTimeout(() => inp.focus({ preventScroll: true }), 60);
  f.onsubmit = e => {
    e.preventDefault(); const n = (inp.value.trim() || '?').slice(0, 12); store.set('ms_battle_name', n);
    const rec = { n, s: score }, list = getTop(g.id); list.push(rec); list.sort((a, b) => b.s - a.s); const t5 = list.slice(0, 5); store.set(topKey(g.id), JSON.stringify(t5));
    end(t5.findIndex(r => r === rec || (r.n === n && r.s === score)));
  };
}
function levelWin(score, line = '') {
  closeLoop(); const g = cur, L = g.L || 1, first = L >= lvOf(g);
  if (first) { store.set('ms_lv_' + g.id, String(L + 1)); SS.coins?.add(L % 5 === 0 ? 3 : 1, T('level done!', 'niveau réussi !')); }
  SS.pg?.add(first ? 10 + Math.min(50, L * 2) : 3);
  const bs = say(`🎉 ${T('Level', 'Niveau')} ${L} ${T('complete!', 'réussi !')}`, `${line}${line ? '<br>' : ''}⭐ ${Math.round(score)}`, [[`▶ ${T('Level', 'Niveau')} ${L + 1}`], [T('📣 Challenge a friend', '📣 Défier un ami'), 'blue'], [T('🎮 Game Zone', '🎮 Zone de jeux'), 'ghost']]);
  bs[0].onclick = () => openGame(g); bs[1].onclick = () => challenge(g, Math.round(score)); bs[2].onclick = () => showHub();
}
function closePlay() { closeLoop(); P.classList.remove('on'); if (!$('gz').classList.contains('on')) document.body.classList.remove('gzOn'); }
P.querySelector('[data-a=close]').onclick = () => { closePlay(); hideHub(); };
P.querySelector('[data-a=back]').onclick = () => { closePlay(); showHub(); };
addEventListener('resize', () => { if (P.classList.contains('on')) { sizeCanvas(); cur?.resize?.(api); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && running && cur?.kind === 'canvas') { running = false; cancelAnimationFrame(raf); cur.paused = true; } else if (!document.hidden && cur?.paused && P.classList.contains('on')) { cur.paused = false; running = true; last = performance.now(); raf = requestAnimationFrame(loop); } });
addEventListener('keydown', e => {
  if (!P.classList.contains('on')) { if (e.key === 'Escape' && $('gz').classList.contains('on')) hideHub(); return; }
  if (e.key === 'Escape') { closePlay(); showHub(); return; }
  if (running && cur?.key) { if (cur.key('down', e.key) !== false && /^(Arrow|\s)/.test(e.key)) e.preventDefault(); }
});
addEventListener('keyup', e => { if (P.classList.contains('on') && running) cur?.key?.('up', e.key); });

// =====================================================================
// THE 10 NEW GAMES
// =====================================================================
const GAMES = [];

// ---------- 1. ☄️ Meteor dodge (kids) ----------
GAMES.push((() => {
  let st, ship, rocks, gems, bits, t, lives, score, hurt, keys = {};
  return {
    id: 'dodge', e: '☄️', en: 'Meteor dodge', fr: 'Pluie de météores', age: 'kids', kind: 'canvas',
    descEn: 'Steer your rocket between falling meteors and grab the gold stars.', descFr: 'Faufile ta fusée entre les météores et attrape les étoiles dorées.',
    howEn: 'Slide your finger or move the mouse (or ← →) to dodge the meteors. Gold stars give 5 points. You have 3 lives!', howFr: 'Glisse le doigt ou bouge la souris (ou ← →) pour éviter les météores. Les étoiles dorées valent 5 points. Tu as 3 vies !',
    reset(a) { st = a.stars(90); ship = { x: a.W / 2, tx: a.W / 2 }; rocks = []; gems = []; bits = []; t = 0; lives = 3; score = 0; hurt = 0; keys = {}; },
    pointer(type, x) { if (type !== 'up') ship.tx = x; },
    revive() { lives = 1; hurt = 2; rocks.length = 0; },
    key(type, k) { if (k === 'ArrowLeft' || k === 'ArrowRight') keys[k] = type === 'down'; },
    step(dt) {
      const a = api; t += dt; score += dt * 2;
      if (keys.ArrowLeft) ship.tx = ship.x - 300 * dt * 3; if (keys.ArrowRight) ship.tx = ship.x + 300 * dt * 3;
      ship.tx = Math.max(20, Math.min(a.W - 20, ship.tx)); ship.x += (ship.tx - ship.x) * Math.min(1, dt * 12);
      const rate = .9 + t * .05; if (Math.random() < rate * dt * 2.2) rocks.push({ x: rnd(15, a.W - 15), y: -20, r: rnd(12, 24), v: rnd(110, 170) + t * 4, rot: 0, vr: rnd(-2, 2) });
      if (Math.random() < dt * .7) gems.push({ x: rnd(20, a.W - 20), y: -20, v: 120 });
      const sy = a.H - 70;
      for (let i = rocks.length - 1; i >= 0; i--) { const r = rocks[i]; r.y += r.v * dt; r.rot += r.vr * dt; if (r.y > a.H + 30) rocks.splice(i, 1); else if (!hurt && Math.hypot(r.x - ship.x, r.y - sy) < r.r + 12) { rocks.splice(i, 1); a.boom(bits, r.x, r.y, '#ff8a65', 22); lives--; hurt = 1.5; if (lives <= 0) return a.over(score, T(`You survived ${Math.round(t)} seconds.`, `Tu as tenu ${Math.round(t)} secondes.`)); } }
      for (let i = gems.length - 1; i >= 0; i--) { const g = gems[i]; g.y += g.v * dt; if (g.y > a.H + 20) gems.splice(i, 1); else if (Math.hypot(g.x - ship.x, g.y - sy) < 26) { gems.splice(i, 1); score += 5; a.boom(bits, g.x, g.y, '#ffd54f', 12); } }
      if (hurt > 0) hurt -= dt;
      a.hud(`${'❤️'.repeat(Math.max(0, lives))} ⭐ ${Math.floor(score)}`);
    },
    draw() {
      const a = api; a.drawStars(st, .25, 1 / 60);
      for (const r of rocks) a.rock(r.x, r.y, r.r, r.rot);
      for (const g of gems) a.star(g.x, g.y, 10);
      a.drawBits(bits, 1 / 60);
      if (!(hurt > 0 && (performance.now() / 100 | 0) % 2)) a.rocket(ship.x, a.H - 70, 0, 1.2);
    },
  };
})());

// ---------- 2. 🐍 Comet snake (all ages) ----------
GAMES.push((() => {
  let cell, cols, rows, body, dir, next, food, acc, speed, score, st, start;
  const place = () => { do { food = { x: Math.floor(Math.random() * cols), y: Math.floor(Math.random() * rows) }; } while (body.some(b => b.x === food.x && b.y === food.y)); };
  const turn = (dx, dy) => { if (dx === -dir.x && dy === -dir.y) return; next = { x: dx, y: dy }; };
  return {
    id: 'snake', e: '🐍', en: 'Comet snake', fr: 'Comète serpent', age: 'all', kind: 'canvas',
    descEn: 'Guide the comet to eat stars. Its tail grows longer each time!', descFr: 'Guide la comète pour manger les étoiles. Sa queue grandit à chaque fois !',
    howEn: 'Swipe, tap where to go, or use the arrow keys. Eat the stars and never bite your own tail. You can go through the walls!', howFr: 'Glisse, touche où aller, ou utilise les flèches. Mange les étoiles sans mordre ta queue. Tu peux traverser les bords !',
    reset(a) {
      cell = Math.max(18, Math.floor(Math.min(a.W, a.H) / 18)); cols = Math.floor(a.W / cell); rows = Math.floor(a.H / cell);
      const cx = cols >> 1, cy = rows >> 1; body = [{ x: cx, y: cy }, { x: cx - 1, y: cy }, { x: cx - 2, y: cy }]; dir = { x: 1, y: 0 }; next = dir; acc = 0; speed = 6; score = 0; st = a.stars(60); place(); a.hud('⭐ 0');
    },
    pointer(type, x, y) {
      if (type === 'down') start = [x, y];
      if (type === 'up' && start) {
        let dx = x - start[0], dy = y - start[1];
        if (Math.hypot(dx, dy) < 20) { const h = body[0]; dx = x - (h.x + .5) * cell; dy = y - (h.y + .5) * cell; if (dir.x) { turn(0, Math.sign(dy) || 1); return; } turn(Math.sign(dx) || 1, 0); return; }
        Math.abs(dx) > Math.abs(dy) ? turn(Math.sign(dx), 0) : turn(0, Math.sign(dy)); start = null;
      }
    },
    key(type, k) { if (type !== 'down') return; ({ ArrowLeft: () => turn(-1, 0), ArrowRight: () => turn(1, 0), ArrowUp: () => turn(0, -1), ArrowDown: () => turn(0, 1) })[k]?.(); },
    step(dt) {
      acc += dt; if (acc < 1 / speed) return; acc = 0; dir = next;
      const h = { x: (body[0].x + dir.x + cols) % cols, y: (body[0].y + dir.y + rows) % rows };
      if (body.some(b => b.x === h.x && b.y === h.y)) return api.over(score, T(`Your comet was ${body.length} pieces long.`, `Ta comète mesurait ${body.length} morceaux.`));
      body.unshift(h);
      if (h.x === food.x && h.y === food.y) { score++; speed = Math.min(14, 6 + score * .35); place(); api.hud('⭐ ' + score); } else body.pop();
    },
    draw() {
      const a = api, c = a.ctx; a.drawStars(st);
      a.star((food.x + .5) * cell, (food.y + .5) * cell, cell * .45);
      body.forEach((b, i) => { const k = 1 - i / body.length; c.globalAlpha = .25 + .75 * k; c.fillStyle = i ? `hsl(${190 + i * 3},90%,${55 + k * 20}%)` : '#fff'; c.beginPath(); c.arc((b.x + .5) * cell, (b.y + .5) * cell, cell * (i ? .32 + .12 * k : .48), 0, 7); c.fill(); });
      c.globalAlpha = 1; const h = body[0]; c.fillStyle = '#7cf7ff'; c.beginPath(); c.arc((h.x + .5) * cell, (h.y + .5) * cell, cell * .7, 0, 7); c.globalAlpha = .25; c.fill(); c.globalAlpha = 1;
    },
  };
})());

// ---------- 3. 🧱 Asteroid breaker (all ages) ----------
GAMES.push((() => {
  let pad, ball, bricks, lives, score, level, bits, st, stuck, keys = {};
  const COLS = ['#8b7766', '#a0826d', '#b38b6d', '#c9a35a', '#7d7a75'];
  function build(a) { bricks = []; const n = 7, r = 3 + Math.min(4, level), bw = (a.W - 20) / n; for (let y = 0; y < r; y++) for (let x = 0; x < n; x++) bricks.push({ x: 10 + x * bw + 3, y: 60 + y * 26, w: bw - 6, h: 20, c: COLS[(x + y) % COLS.length], hp: y === 0 && level > 1 ? 2 : 1 }); }
  return {
    id: 'breaker', e: '🧱', en: 'Asteroid breaker', fr: 'Casse-astéroïdes', age: 'all', kind: 'canvas',
    descEn: 'Bounce the energy ball with your spaceship and smash every asteroid.', descFr: 'Fais rebondir la boule d\'énergie avec ton vaisseau et casse tous les astéroïdes.',
    howEn: 'Move your finger or mouse (or ← →) to move the ship. Tap to launch the ball. Clear all the asteroids to go up a level!', howFr: 'Bouge le doigt ou la souris (ou ← →) pour déplacer le vaisseau. Touche pour lancer la boule. Casse tout pour monter de niveau !',
    reset(a) { pad = { x: a.W / 2, w: Math.min(110, a.W * .26) }; lives = 3; score = 0; level = 1; bits = []; st = a.stars(60); build(a); stuck = true; ball = { x: pad.x, y: a.H - 70, vx: 0, vy: 0, r: 7 }; keys = {}; },
    revive() { lives = 1; stuck = true; },
    pointer(type, x) { if (type !== 'up') pad.x = x; if (type === 'down' && stuck) { stuck = false; ball.vx = rnd(-120, 120); ball.vy = -(320 + level * 25); } },
    key(type, k) { if (k === 'ArrowLeft' || k === 'ArrowRight') keys[k] = type === 'down'; if (type === 'down' && k === ' ' && stuck) this.pointer('down', pad.x); },
    step(dt) {
      const a = api; if (keys.ArrowLeft) pad.x -= 500 * dt; if (keys.ArrowRight) pad.x += 500 * dt;
      pad.x = Math.max(pad.w / 2, Math.min(a.W - pad.w / 2, pad.x)); const py = a.H - 50;
      if (stuck) { ball.x = pad.x; ball.y = py - 14; }
      else {
        ball.x += ball.vx * dt; ball.y += ball.vy * dt;
        if (ball.x < ball.r || ball.x > a.W - ball.r) { ball.vx *= -1; ball.x = Math.max(ball.r, Math.min(a.W - ball.r, ball.x)); }
        if (ball.y < ball.r) { ball.vy = Math.abs(ball.vy); }
        if (ball.vy > 0 && ball.y > py - 10 && ball.y < py + 10 && Math.abs(ball.x - pad.x) < pad.w / 2 + ball.r) { const k = (ball.x - pad.x) / (pad.w / 2), sp = Math.hypot(ball.vx, ball.vy) * 1.01; ball.vx = sp * k * .8; ball.vy = -Math.sqrt(Math.max(1, sp * sp - ball.vx * ball.vx)); }
        for (let i = bricks.length - 1; i >= 0; i--) { const b = bricks[i]; if (ball.x > b.x - ball.r && ball.x < b.x + b.w + ball.r && ball.y > b.y - ball.r && ball.y < b.y + b.h + ball.r) { const ox = Math.min(ball.x - b.x + ball.r, b.x + b.w + ball.r - ball.x), oy = Math.min(ball.y - b.y + ball.r, b.y + b.h + ball.r - ball.y); ox < oy ? ball.vx *= -1 : ball.vy *= -1; if (--b.hp <= 0) { bricks.splice(i, 1); score += 1; a.boom(bits, b.x + b.w / 2, b.y + b.h / 2, '#ffd27a', 12); } break; } }
        if (ball.y > a.H + 20) { lives--; stuck = true; if (lives <= 0) return a.over(score, T(`You reached level ${level}.`, `Tu as atteint le niveau ${level}.`)); }
        if (!bricks.length) { level++; score += 10; build(a); stuck = true; }
      }
      a.hud(`${'❤️'.repeat(lives)} ⭐ ${score} · ${T('Level', 'Niveau')} ${level}`);
    },
    draw() {
      const a = api, c = a.ctx; a.drawStars(st);
      for (const b of bricks) { c.fillStyle = b.c; c.beginPath(); c.roundRect ? c.roundRect(b.x, b.y, b.w, b.h, 8) : c.rect(b.x, b.y, b.w, b.h); c.fill(); if (b.hp > 1) { c.strokeStyle = '#ffe08a'; c.lineWidth = 2; c.stroke(); } c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.arc(b.x + b.w * .3, b.y + b.h * .5, 4, 0, 7); c.arc(b.x + b.w * .7, b.y + b.h * .4, 3, 0, 7); c.fill(); }
      const py = a.H - 50; c.fillStyle = '#f3f5ff'; c.beginPath(); c.ellipse(pad.x, py, pad.w / 2, 9, 0, 0, 7); c.fill(); c.fillStyle = '#5aa8ff'; c.beginPath(); c.ellipse(pad.x, py - 5, pad.w / 5, 7, 0, Math.PI, 0); c.fill();
      c.fillStyle = '#7cf7ff'; c.shadowColor = '#7cf7ff'; c.shadowBlur = 14; c.beginPath(); c.arc(ball.x, ball.y, ball.r, 0, 7); c.fill(); c.shadowBlur = 0;
      a.drawBits(bits, 1 / 60);
      if (stuck) a.text(T('👆 Tap to launch', '👆 Touche pour lancer'), a.W / 2, a.H / 2, 18, '#ffe08a');
    },
  };
})());

// ---------- 4. 🚀 Rocket hop (all ages) ----------
GAMES.push((() => {
  let y, vy, walls, t, score, st, bits, started;
  const GAP = () => Math.max(150, 210 - score * 2);
  return {
    id: 'hop', e: '🚀', en: 'Rocket hop', fr: 'Saut de fusée', age: 'all', kind: 'canvas',
    descEn: 'Tap to boost your rocket through the gaps in the asteroid walls.', descFr: 'Touche pour propulser ta fusée dans les trous des murs d\'astéroïdes.',
    howEn: 'Tap the screen (or press Space) to give the rocket a boost. Fly through the gaps. Each wall = 1 point!', howFr: 'Touche l\'écran (ou Espace) pour donner un coup de moteur. Passe dans les trous. Chaque mur = 1 point !',
    reset(a) { y = a.H / 2; vy = 0; walls = []; t = 0; score = 0; st = a.stars(90); bits = []; started = false; a.hud('⭐ 0'); },
    revive(a) { y = a.H / 2; vy = 0; walls = walls.filter(w => w.x > a.W * .3 + 120); started = false; },
    pointer(type) { if (type === 'down') { vy = -340; started = true; } },
    key(type, k) { if (type === 'down' && (k === ' ' || k === 'ArrowUp')) { vy = -340; started = true; } },
    step(dt) {
      const a = api, x = a.W * .3; if (!started) return; t += dt;
      vy += 900 * dt; y += vy * dt;
      if (!walls.length || walls[walls.length - 1].x < a.W - Math.max(190, a.W * .55)) { const g = GAP(); walls.push({ x: a.W + 30, gy: rnd(70 + g / 2, a.H - 70 - g / 2), g, done: false, seed: Math.random() * 99 }); }
      for (let i = walls.length - 1; i >= 0; i--) { const w = walls[i]; w.x -= (150 + Math.min(120, score * 4)) * dt; if (w.x < -50) walls.splice(i, 1); else { if (!w.done && w.x < x) { w.done = true; score++; a.hud('⭐ ' + score); } if (Math.abs(w.x - x) < 34 && (y < w.gy - w.g / 2 + 14 || y > w.gy + w.g / 2 - 14)) { a.boom(bits, x, y, '#ff8a65', 30); return a.over(score); } } }
      if (y > a.H - 10 || y < 10) return a.over(score);
    },
    draw() {
      const a = api, c = a.ctx; a.drawStars(st);
      for (const w of walls) { for (let yy = 10; yy < a.H; yy += 30) { if (yy > w.gy - w.g / 2 && yy < w.gy + w.g / 2) continue; a.rock(w.x + Math.sin(yy + w.seed) * 4, yy, 19, yy * .3); } }
      a.rocket(a.W * .3, y, Math.max(-.5, Math.min(.9, vy / 600)) + Math.PI / 2, 1.1);
      a.drawBits(bits, 1 / 60);
      if (!started) a.text(T('👆 Tap to start', '👆 Touche pour démarrer'), a.W / 2, a.H * .75, 18, '#ffe08a');
    },
  };
})());

// ---------- 5. 🪐 Planet order (kids) ----------
const PLANETS = [['Mercury', 'Mercure', '#9b9b9b'], ['Venus', 'Vénus', '#d8b26e'], ['Earth', 'Terre', '#3a7bd5'], ['Mars', 'Mars', '#c1502e'], ['Jupiter', 'Jupiter', '#d39c6b'], ['Saturn', 'Saturne', '#e3c98c'], ['Uranus', 'Uranus', '#7fd6e0'], ['Neptune', 'Neptune', '#3d5bd8']];
GAMES.push((() => {
  let t0, miss, nextI, tick, round;
  return {
    id: 'order', e: '🪐', en: 'Planet order', fr: 'L\'ordre des planètes', age: 'kids', kind: 'html',
    descEn: 'Tap the 8 planets in order, starting next to the Sun. Fast and no mistakes!', descFr: 'Touche les 8 planètes dans l\'ordre, en partant du Soleil. Vite et sans erreur !',
    howEn: 'Start with the planet closest to the Sun and go outwards. 3 rounds. Be fast: mistakes cost points!', howFr: 'Commence par la planète la plus proche du Soleil et éloigne-toi. 3 manches. Sois rapide : les erreurs coûtent des points !',
    run(a) { miss = 0; round = 0; t0 = Date.now(); this.round(a); clearInterval(tick); tick = setInterval(() => a.hud(`⏱ ${Math.round((Date.now() - t0) / 1000)}s · ❌ ${miss} · ${round + 1}/3`), 500); },
    stop() { clearInterval(tick); },
    round(a) {
      nextI = 0; const el = a.el;
      el.innerHTML = `<p class="gzQ">☀️ ${T('Closest to the Sun first!', 'La plus proche du Soleil d\'abord !')}</p><div class="gzOrder"></div><div class="gzPlanets">${shuffle([...PLANETS.keys()]).map(i => { const p = PLANETS[i], s = 62 + (i >= 4 && i <= 5 ? 18 : i >= 6 ? 8 : 0); return `<button type="button" data-i="${i}" style="background:radial-gradient(circle at 35% 30%,#fff8 0,${p[2]} 30%,#0008 100%)">${T(p[0], p[1])}</button>`; }).join('')}</div><p class="gzSmall">💡 ${T('Tip: "My Very Educated Mother Just Served Us Noodles"', 'Astuce : « Me Voici Tout Mouillé, J\'ai Suivi Un Nuage »')}</p>`;
      el.querySelectorAll('.gzPlanets button').forEach(b => b.onclick = () => {
        const i = +b.dataset.i;
        if (i === nextI) { b.classList.add('done'); el.querySelector('.gzOrder').insertAdjacentHTML('beforeend', `<span>${nextI + 1}. ${T(PLANETS[i][0], PLANETS[i][1])}</span>`); nextI++;
          if (nextI === 8) { round++; if (round === 3) { clearInterval(tick); const s = (Date.now() - t0) / 1000; return a.over(Math.max(10, 150 - s * 2 - miss * 8), T(`3 rounds in ${Math.round(s)} s with ${miss} mistake(s).`, `3 manches en ${Math.round(s)} s avec ${miss} erreur(s).`)); } setTimeout(() => this.round(a), 400); } }
        else { miss++; b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
      });
    },
  };
})());

// ---------- 6. ✨ Constellations (kids) ----------
const CONST = [
  ['Big Dipper', 'Grande Casserole', 'The Big Dipper is part of the Great Bear. Two of its stars point to the North Star.', 'La Grande Casserole fait partie de la Grande Ourse. Deux de ses étoiles montrent l\'étoile Polaire.', [[.12, .35], [.27, .3], [.4, .36], [.53, .42], [.58, .62], [.82, .66], [.86, .44], [.53, .42]]],
  ['Cassiopeia', 'Cassiopée', 'Cassiopeia looks like a W in the sky. It was a queen in old Greek stories.', 'Cassiopée a la forme d\'un W dans le ciel. C\'était une reine dans les vieilles histoires grecques.', [[.1, .35], [.3, .65], [.5, .45], [.7, .7], [.9, .38]]],
  ['Orion', 'Orion', 'Orion the hunter has 3 stars in a row for his belt. Red Betelgeuse is his shoulder.', 'Orion le chasseur a 3 étoiles alignées pour sa ceinture. Bételgeuse, rouge, est son épaule.', [[.3, .15], [.42, .45], [.5, .48], [.58, .51], [.7, .85], [.58, .51], [.68, .2], [.3, .15], [.42, .45], [.32, .82]]],
  ['Swan', 'Cygne', 'The Swan (Cygnus) flies along the Milky Way. Its brightest star is Deneb.', 'Le Cygne vole le long de la Voie lactée. Son étoile la plus brillante est Deneb.', [[.5, .12], [.5, .4], [.5, .88], [.5, .4], [.18, .3], [.5, .4], [.82, .5]]],
  ['Little Dipper', 'Petite Casserole', 'At the end of the Little Dipper\'s handle is Polaris, the North Star.', 'Au bout du manche de la Petite Casserole se trouve Polaris, l\'étoile Polaire.', [[.12, .25], [.28, .32], [.42, .42], [.56, .5], [.62, .72], [.85, .7], [.8, .48], [.56, .5]]],
  ['Scorpion', 'Scorpion', 'The Scorpion has a bright red heart: the giant star Antares.', 'Le Scorpion a un cœur rouge et brillant : l\'étoile géante Antarès.', [[.15, .2], [.22, .32], [.3, .4], [.4, .48], [.48, .62], [.5, .78], [.6, .88], [.75, .86], [.82, .74]]],
];
GAMES.push((() => {
  let list, ci, pts, uniq, path, idx, done, st, t0, score, flash;
  function load(a) {
    const c = list[ci], m = Math.min(a.W, a.H - 140) * .9, ox = (a.W - m) / 2, oy = 90 + (a.H - 140 - m) / 2;
    const raw = c[4]; uniq = []; path = raw.map(([x, y]) => { let k = uniq.findIndex(u => Math.abs(u[0] - x) < .001 && Math.abs(u[1] - y) < .001); if (k < 0) { uniq.push([x, y]); k = uniq.length - 1; } return k; });
    pts = uniq.map(([x, y]) => [ox + x * m, oy + y * m]); idx = 1; done = false;
  }
  return {
    id: 'stars', e: '✨', en: 'Connect the stars', fr: 'Relie les étoiles', age: 'kids', kind: 'canvas',
    descEn: 'Join the stars to draw famous constellations and learn their stories.', descFr: 'Relie les étoiles pour dessiner les constellations célèbres et apprendre leur histoire.',
    howEn: 'Tap the glowing star to draw a line to it. Finish 4 constellations as fast as you can!', howFr: 'Touche l\'étoile qui brille pour tracer un trait jusqu\'à elle. Termine 4 constellations le plus vite possible !',
    reset(a) { list = shuffle(CONST).slice(0, 4); ci = 0; st = a.stars(120); t0 = performance.now(); score = 0; flash = 0; load(a); },
    resize(a) { load(a); },
    pointer(type, x, y) {
      if (type !== 'down') return; const a = api;
      if (done) { ci++; if (ci >= list.length) { const s = (performance.now() - t0) / 1000; return a.over(Math.max(10, 160 - s * 2), T(`4 constellations in ${Math.round(s)} seconds!`, `4 constellations en ${Math.round(s)} secondes !`)); } load(a); return; }
      const [tx, ty] = pts[path[idx]];
      if (Math.hypot(tx - x, ty - y) < 34) { idx++; if (idx >= path.length) done = true; } else flash = .3;
    },
    step(dt) { if (flash > 0) flash -= dt; api.hud(`⏱ ${Math.round((performance.now() - t0) / 1000)}s · ${Math.min(ci + 1, 4)}/4`); },
    draw() {
      const a = api, c = a.ctx; a.drawStars(st);
      const con = list[ci]; a.text(T(con[0], con[1]), a.W / 2, 42, 22, '#ffe08a');
      c.strokeStyle = '#7cf7ff'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < idx; i++) { const [x, y] = pts[path[i]]; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
      const tgt = done ? -1 : path[idx], pulse = 1 + Math.sin(performance.now() / 180) * .25;
      pts.forEach(([x, y], i) => { const on = i === tgt; c.fillStyle = on ? '#ffe08a' : '#fff'; c.shadowColor = on ? '#ffe08a' : '#fff'; c.shadowBlur = on ? 20 : 8; c.beginPath(); c.arc(x, y, on ? 9 * pulse : 5, 0, 7); c.fill(); });
      c.shadowBlur = 0;
      if (flash > 0) a.text(T('That one is next ✨', 'C\'est celle-là la suivante ✨'), a.W / 2, a.H - 40, 15, '#ff8a65');
      if (done) { c.fillStyle = 'rgba(5,7,26,.75)'; c.fillRect(0, a.H - 150, a.W, 150); a.text('🎉 ' + T(con[0], con[1]), a.W / 2, a.H - 115, 20, '#ffe08a'); wrap(c, T(con[2], con[3]), a.W / 2, a.H - 88, a.W - 40, 19); a.text(T('👆 Tap for the next one', '👆 Touche pour la suivante'), a.W / 2, a.H - 18, 14, '#aab3e0', 'center', 500); }
    },
  };
})());
function wrap(c, s, x, y, maxW, lh) { c.font = "500 15px 'Space Grotesk',sans-serif"; c.fillStyle = '#dde3ff'; c.textAlign = 'center'; let line = '', yy = y; for (const w of s.split(' ')) { const tst = line ? line + ' ' + w : w; if (c.measureText(tst).width > maxW && line) { c.fillText(line, x, yy); line = w; yy += lh; } else line = tst; } c.fillText(line, x, yy); }

// ---------- 7. 🔤 Space words (all ages) ----------
const WORDS_EN = ['PLANET', 'COMET', 'ROCKET', 'GALAXY', 'ORBIT', 'SATURN', 'METEOR', 'NEBULA', 'GRAVITY', 'ASTEROID', 'MOON', 'STAR', 'SUN', 'MARS', 'VENUS', 'JUPITER', 'ECLIPSE', 'TELESCOPE', 'ASTRONAUT', 'CRATER', 'SPACE', 'PLUTO', 'URANUS', 'NEPTUNE', 'EARTH', 'COSMOS', 'LAUNCH', 'SHUTTLE', 'MERCURY', 'MILKY'];
const WORDS_FR = ['PLANETE', 'COMETE', 'FUSEE', 'GALAXIE', 'ORBITE', 'SATURNE', 'METEORE', 'NEBULEUSE', 'GRAVITE', 'ASTEROIDE', 'LUNE', 'ETOILE', 'SOLEIL', 'MARS', 'VENUS', 'JUPITER', 'ECLIPSE', 'TELESCOPE', 'ASTRONAUTE', 'CRATERE', 'ESPACE', 'PLUTON', 'URANUS', 'NEPTUNE', 'TERRE', 'COSMOS', 'NAVETTE', 'MERCURE', 'COMETE', 'SATELLITE'];
GAMES.push((() => {
  let word, picked, score, left, tick, used;
  return {
    id: 'words', e: '🔤', en: 'Space words', fr: 'Mots de l\'espace', age: 'all', kind: 'html',
    descEn: 'Unscramble the space words before the 60 seconds run out.', descFr: 'Remets les lettres des mots de l\'espace dans l\'ordre avant la fin des 60 secondes.',
    howEn: 'Tap the letters in the right order to make a space word. Longer words give more points. You have 60 seconds!', howFr: 'Touche les lettres dans le bon ordre pour former un mot de l\'espace. Les mots longs rapportent plus. Tu as 60 secondes !',
    run(a) { score = 0; left = 60; used = new Set(); this.next(a); clearInterval(tick); tick = setInterval(() => { left--; this.bar(); a.hud(`⏱ ${left}s · ⭐ ${score}`); if (left <= 0) { clearInterval(tick); a.over(score, T(`The last word was ${word}.`, `Le dernier mot était ${word}.`)); } }, 1000); a.hud(`⏱ ${left}s · ⭐ 0`); },
    stop() { clearInterval(tick); },
    bar() { const b = api.el?.querySelector('.gzBar i'); if (b) b.style.width = (left / 60 * 100) + '%'; },
    next(a) {
      const pool = (fr() ? WORDS_FR : WORDS_EN).filter(w => !used.has(w)); word = pick(pool.length ? pool : (fr() ? WORDS_FR : WORDS_EN)); used.add(word); picked = [];
      let letters = shuffle(word.split('')); if (letters.join('') === word) letters = letters.reverse();
      a.el.innerHTML = `<div class="gzBar"><i style="width:${left / 60 * 100}%"></i></div><p class="gzSmall">${T('Make a space word:', 'Forme un mot de l\'espace :')}</p><div class="gzWord">&nbsp;</div><div class="gzTiles">${letters.map((l, i) => `<button type="button" data-i="${i}">${l}</button>`).join('')}</div><p style="margin-top:14px"><button type="button" class="gzB ghost" data-a="undo">↩ ${T('Undo', 'Effacer')}</button><button type="button" class="gzB ghost" data-a="skip">⏭ ${T('Skip', 'Passer')}</button><button type="button" class="gzB ghost" data-a="hint">💡 ${T('Hint', 'Indice')} · 🪙 1</button></p>`;
      const out = a.el.querySelector('.gzWord'), show = () => out.textContent = picked.map(p => p[1]).join('') || ' ';
      a.el.querySelectorAll('.gzTiles button').forEach(b => b.onclick = () => {
        b.disabled = true; picked.push([b, b.textContent]); show();
        if (picked.length === word.length) {
          if (picked.map(p => p[1]).join('') === word) { score += word.length; out.style.color = '#7dffa0'; a.hud(`⏱ ${left}s · ⭐ ${score}`); setTimeout(() => left > 0 && this.next(a), 450); }
          else { out.style.color = '#ff8a65'; setTimeout(() => { picked.forEach(p => p[0].disabled = false); picked = []; out.style.color = ''; show(); }, 500); }
        }
      });
      a.el.querySelector('[data-a=undo]').onclick = () => { const p = picked.pop(); if (p) { p[0].disabled = false; show(); } };
      a.el.querySelector('[data-a=skip]').onclick = () => { left = Math.max(1, left - 3); this.next(a); };
      a.el.querySelector('[data-a=hint]').onclick = () => { while (picked.length && picked.map(p => p[1]).join('') !== word.slice(0, picked.length)) { const p = picked.pop(); p[0].disabled = false; } show(); const want = word[picked.length]; const t = [...a.el.querySelectorAll('.gzTiles button')].find(b => !b.disabled && b.textContent === want); if (t && SS.coins?.spend(1, '💡')) t.click(); };
    },
  };
})());

// ---------- 8. 🧠 Space brain (teens & adults) ----------
// [question EN, question FR, [answers EN], [answers FR], index of the right one]
const BRAIN = [
  ['Which planet has the shortest day?', 'Quelle planète a la journée la plus courte ?', ['Jupiter', 'Mercury', 'Earth', 'Mars'], ['Jupiter', 'Mercure', 'Terre', 'Mars'], 0],
  ['How long does sunlight take to reach Earth?', 'Combien de temps met la lumière du Soleil pour arriver sur Terre ?', ['About 8 minutes', 'About 8 seconds', 'About 1 hour', 'About 1 day'], ['Environ 8 minutes', 'Environ 8 secondes', 'Environ 1 heure', 'Environ 1 jour'], 0],
  ['Which is the hottest planet?', 'Quelle est la planète la plus chaude ?', ['Venus', 'Mercury', 'Mars', 'Jupiter'], ['Vénus', 'Mercure', 'Mars', 'Jupiter'], 0],
  ['What is the largest moon in the Solar System?', 'Quelle est la plus grosse lune du Système solaire ?', ['Ganymede', 'Titan', 'The Moon', 'Europa'], ['Ganymède', 'Titan', 'La Lune', 'Europe'], 0],
  ['What kind of galaxy is the Milky Way?', 'Quel type de galaxie est la Voie lactée ?', ['Barred spiral', 'Elliptical', 'Irregular', 'Ring'], ['Spirale barrée', 'Elliptique', 'Irrégulière', 'En anneau'], 0],
  ['Which mission first landed people on the Moon?', 'Quelle mission a posé les premiers humains sur la Lune ?', ['Apollo 11', 'Apollo 13', 'Gemini 4', 'Artemis I'], ['Apollo 11', 'Apollo 13', 'Gemini 4', 'Artemis I'], 0],
  ['Roughly how old is the Universe?', 'Quel âge a environ l\'Univers ?', ['13.8 billion years', '4.6 billion years', '1 billion years', '100 billion years'], ['13,8 milliards d\'années', '4,6 milliards d\'années', '1 milliard d\'années', '100 milliards d\'années'], 0],
  ['What is the closest star to the Sun?', 'Quelle est l\'étoile la plus proche du Soleil ?', ['Proxima Centauri', 'Sirius', 'Betelgeuse', 'Polaris'], ['Proxima du Centaure', 'Sirius', 'Bételgeuse', 'Polaris'], 0],
  ['Which planet rotates on its side?', 'Quelle planète tourne couchée sur le côté ?', ['Uranus', 'Neptune', 'Saturn', 'Venus'], ['Uranus', 'Neptune', 'Saturne', 'Vénus'], 0],
  ['What is a light-year?', 'Qu\'est-ce qu\'une année-lumière ?', ['A distance', 'A time', 'A speed', 'A brightness'], ['Une distance', 'Une durée', 'Une vitesse', 'Une luminosité'], 0],
  ['Which telescope launched in 2021 sees in infrared?', 'Quel télescope lancé en 2021 voit en infrarouge ?', ['James Webb', 'Hubble', 'Kepler', 'Spitzer'], ['James Webb', 'Hubble', 'Kepler', 'Spitzer'], 0],
  ['What are Saturn\'s rings mostly made of?', 'De quoi sont faits surtout les anneaux de Saturne ?', ['Ice', 'Gas', 'Iron', 'Sand'], ['De glace', 'De gaz', 'De fer', 'De sable'], 0],
  ['Olympus Mons is on which planet?', 'Sur quelle planète se trouve Olympus Mons ?', ['Mars', 'Venus', 'Mercury', 'The Moon'], ['Mars', 'Vénus', 'Mercure', 'La Lune'], 0],
  ['Which spacecraft is the farthest from Earth?', 'Quelle sonde est la plus loin de la Terre ?', ['Voyager 1', 'Voyager 2', 'New Horizons', 'Pioneer 10'], ['Voyager 1', 'Voyager 2', 'New Horizons', 'Pioneer 10'], 0],
  ['At what speed does the ISS orbit Earth?', 'À quelle vitesse l\'ISS tourne-t-elle autour de la Terre ?', ['About 28,000 km/h', 'About 2,800 km/h', 'About 280 km/h', 'About 280,000 km/h'], ['Environ 28 000 km/h', 'Environ 2 800 km/h', 'Environ 280 km/h', 'Environ 280 000 km/h'], 0],
  ['What is at the centre of the Milky Way?', 'Qu\'y a-t-il au centre de la Voie lactée ?', ['A supermassive black hole', 'A giant star', 'A planet', 'Nothing'], ['Un trou noir supermassif', 'Une étoile géante', 'Une planète', 'Rien'], 0],
  ['Which gas makes Neptune and Uranus look blue?', 'Quel gaz donne à Neptune et Uranus leur couleur bleue ?', ['Methane', 'Oxygen', 'Carbon dioxide', 'Helium'], ['Le méthane', 'L\'oxygène', 'Le dioxyde de carbone', 'L\'hélium'], 0],
  ['Who was the first person in space?', 'Qui a été la première personne dans l\'espace ?', ['Yuri Gagarin', 'Neil Armstrong', 'Alan Shepard', 'Valentina Tereshkova'], ['Youri Gagarine', 'Neil Armstrong', 'Alan Shepard', 'Valentina Terechkova'], 0],
  ['What is the Great Red Spot?', 'Qu\'est-ce que la Grande Tache rouge ?', ['A giant storm on Jupiter', 'A crater on Mars', 'A volcano on Io', 'A sunspot'], ['Une tempête géante sur Jupiter', 'Un cratère sur Mars', 'Un volcan sur Io', 'Une tache solaire'], 0],
  ['Which dwarf planet is the biggest object in the asteroid belt?', 'Quelle planète naine est le plus gros objet de la ceinture d\'astéroïdes ?', ['Ceres', 'Pluto', 'Eris', 'Vesta'], ['Cérès', 'Pluton', 'Éris', 'Vesta'], 0],
  ['How many Earths could fit inside Jupiter?', 'Combien de Terres pourraient tenir dans Jupiter ?', ['About 1,300', 'About 13', 'About 130', 'About 13,000'], ['Environ 1 300', 'Environ 13', 'Environ 130', 'Environ 13 000'], 0],
  ['What did Galileo first see around Jupiter in 1610?', 'Qu\'a vu Galilée autour de Jupiter en 1610 ?', ['Four moons', 'Rings', 'A storm', 'A comet'], ['Quatre lunes', 'Des anneaux', 'Une tempête', 'Une comète'], 0],
];
GAMES.push((() => {
  let qs, qi, score, right, left, tick;
  return {
    id: 'brain', e: '🧠', en: 'Space brain', fr: 'Cerveau spatial', age: 'adult', kind: 'html', levels: true,
    descEn: '10 tricky space questions against the clock. Fast answers score more.', descFr: '10 questions difficiles sur l\'espace contre la montre. Les réponses rapides rapportent plus.',
    howEn: 'Answer fast to pass the level.', howFr: 'Réponds vite pour passer le niveau.',
    run(a) { qs = shuffle(BRAIN).slice(0, 10); qi = 0; score = 0; right = 0; this.tm = Math.max(5, 13 - a.L); this.pass = Math.min(9, 5 + Math.ceil(a.L / 2)); this.ask(a); },
    stop() { clearInterval(tick); },
    ask(a) {
      const q = qs[qi], opts = shuffle(q[2].map((x, i) => i)); left = this.tm;
      a.el.innerHTML = `<div class="gzBar"><i style="width:100%"></i></div><p class="gzSmall">${T('Question', 'Question')} ${qi + 1}/10 · ${T(`pass: ${this.pass} right`, `pour passer : ${this.pass} bonnes`)}</p><p class="gzQ">${T(q[0], q[1])}</p><div class="gzOpts">${opts.map(i => `<button type="button" data-i="${i}">${T(q[2][i], q[3][i])}</button>`).join('')}</div><p><button type="button" class="gzB ghost" data-a="half">✂️ 50/50 · 🪙 1</button></p>`;
      const bar = a.el.querySelector('.gzBar i'), btns = [...a.el.querySelectorAll('.gzOpts button')];
      const done = pickI => {
        clearInterval(tick); btns.forEach(b => { b.disabled = true; if (+b.dataset.i === q[4]) b.classList.add('ok'); });
        if (pickI === q[4]) { right++; score += 10 + Math.round(left); } else if (pickI != null) btns.find(b => +b.dataset.i === pickI)?.classList.add('no');
        a.hud(`✅ ${right} · ⭐ ${score}`);
        setTimeout(() => { qi++; if (qi < 10) this.ask(a); else if (right >= this.pass) a.win(score, T(`${right} right answers out of 10.`, `${right} bonnes réponses sur 10.`)); else a.over(score, T(`${right} right out of 10. You needed ${this.pass} to pass.`, `${right} bonnes sur 10. Il en fallait ${this.pass} pour passer.`)); }, 1100);
      };
      btns.forEach(b => b.onclick = () => done(+b.dataset.i));
      const half = a.el.querySelector('[data-a=half]'); half.onclick = () => { if (!SS.coins?.spend(1, '50/50')) return; half.remove(); btns.filter(b => +b.dataset.i !== q[4]).sort(() => Math.random() - .5).slice(0, 2).forEach(b => { b.disabled = true; b.style.opacity = .25; }); };
      clearInterval(tick); tick = setInterval(() => { left -= .1; bar.style.width = Math.max(0, left / this.tm * 100) + '%'; if (left <= 0) done(null); }, 100);
      a.hud(`✅ ${right} · ⭐ ${score}`);
    },
  };
})());

// ---------- 9. 🛰️ Gravity slingshot (teens & adults) ----------
GAMES.push((() => {
  let probe, planets, target, shots, level, score, aim, st, trail, bits, flying, msg;
  function build(a) {
    const n = Math.min(3, 1 + Math.floor((level - 1) / 2)); planets = [];
    for (let i = 0; i < n; i++) planets.push({ x: rnd(a.W * .35, a.W * .7), y: rnd(a.H * .25, a.H * .75), r: rnd(18, 30), m: rnd(2.2e6, 4.2e6), c: pick(['#c1502e', '#d39c6b', '#3a7bd5', '#e3c98c', '#7fd6e0']) });
    target = { x: rnd(a.W * .8, a.W - 40), y: rnd(80, a.H - 80), r: Math.max(18, 34 - level * 2) };
    probe = { x: 50, y: a.H / 2, vx: 0, vy: 0 }; trail = []; flying = false; shots = 3;
  }
  return {
    id: 'sling', e: '🛰️', en: 'Gravity slingshot', fr: 'Fronde gravitationnelle', age: 'adult', kind: 'canvas',
    descEn: 'Launch a probe and use the planets\' gravity to curve it into the target.', descFr: 'Lance une sonde et utilise la gravité des planètes pour la faire tourner jusqu\'à la cible.',
    howEn: 'Pull back from the probe and let go, like a slingshot. Planets bend its path. Hit the green ring. 3 shots per level!', howFr: 'Tire en arrière depuis la sonde et lâche, comme un lance-pierre. Les planètes courbent sa trajectoire. Touche l\'anneau vert. 3 tirs par niveau !',
    reset(a) { level = 1; score = 0; st = a.stars(120); bits = []; aim = null; msg = ''; build(a); },
    pointer(type, x, y) {
      if (flying) return;
      if (type === 'down' && Math.hypot(x - probe.x, y - probe.y) < 70) aim = { x, y };
      else if (type === 'move' && aim) { aim.x = x; aim.y = y; }
      else if (type === 'up' && aim) { const dx = probe.x - aim.x, dy = probe.y - aim.y, d = Math.min(160, Math.hypot(dx, dy)); if (d > 10) { const k = d / Math.hypot(dx, dy); probe.vx = dx * k * 2.6; probe.vy = dy * k * 2.6; flying = true; trail = []; shots--; } aim = null; }
    },
    step(dt) {
      const a = api; if (!flying) { a.hud(`${T('Level', 'Niveau')} ${level} · 🛰️ ${shots} · ⭐ ${score}`); return; }
      for (let s = 0; s < 4; s++) {
        const h = dt / 4;
        for (const p of planets) { const dx = p.x - probe.x, dy = p.y - probe.y, d2 = dx * dx + dy * dy, d = Math.sqrt(d2); if (d < p.r) { a.boom(bits, probe.x, probe.y, '#ff8a65', 20); return miss(); } const f = p.m / d2; probe.vx += f * dx / d * h; probe.vy += f * dy / d * h; }
        probe.x += probe.vx * h; probe.y += probe.vy * h;
      }
      trail.push([probe.x, probe.y]); if (trail.length > 400) trail.shift();
      if (Math.hypot(probe.x - target.x, probe.y - target.y) < target.r) { a.boom(bits, target.x, target.y, '#7dffa0', 30); score += 10 + shots * 5 + level * 2; level++; msg = T('🎯 Hit! Next level', '🎯 Touché ! Niveau suivant'); setTimeout(() => msg = '', 1400); build(a); return; }
      if (probe.x < -60 || probe.x > a.W + 60 || probe.y < -60 || probe.y > a.H + 60) miss();
      function miss() { flying = false; probe = { x: 50, y: a.H / 2, vx: 0, vy: 0 }; if (shots <= 0) a.over(score, T(`You reached level ${level}.`, `Tu as atteint le niveau ${level}.`)); }
    },
    draw() {
      const a = api, c = a.ctx; a.drawStars(st);
      for (const p of planets) { const g = c.createRadialGradient(p.x - p.r * .4, p.y - p.r * .4, p.r * .2, p.x, p.y, p.r); g.addColorStop(0, '#fff8'); g.addColorStop(.3, p.c); g.addColorStop(1, '#0009'); c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,.08)'; c.beginPath(); c.arc(p.x, p.y, p.r * 3, 0, 7); c.stroke(); }
      c.strokeStyle = '#7dffa0'; c.lineWidth = 4; c.beginPath(); c.arc(target.x, target.y, target.r, 0, 7); c.stroke(); c.lineWidth = 1;
      c.strokeStyle = 'rgba(124,247,255,.6)'; c.beginPath(); trail.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
      if (aim) { const dx = probe.x - aim.x, dy = probe.y - aim.y; c.setLineDash([6, 6]); c.strokeStyle = '#ffe08a'; c.beginPath(); c.moveTo(probe.x, probe.y); c.lineTo(probe.x + dx * .6, probe.y + dy * .6); c.stroke(); c.setLineDash([]); }
      c.fillStyle = '#f3f5ff'; c.fillRect(probe.x - 6, probe.y - 4, 12, 8); c.fillStyle = '#5aa8ff'; c.fillRect(probe.x - 16, probe.y - 2, 9, 4); c.fillRect(probe.x + 7, probe.y - 2, 9, 4);
      a.drawBits(bits, 1 / 60);
      if (!flying && !aim) a.text(T('👆 Pull back from the probe, then let go', '👆 Tire en arrière depuis la sonde, puis lâche'), a.W / 2, a.H - 24, 14, '#aab3e0', 'center', 500);
      if (msg) a.text(msg, a.W / 2, 50, 20, '#7dffa0');
    },
  };
})());

// ---------- 10. ➕ Space math duel (kids · 1 or 2 players) ----------
GAMES.push((() => {
  let tick, score, left, q, two, pts, lock;
  function make() { const lvl = two ? Math.min(3, 1 + Math.floor((pts[0] + pts[1]) / 6)) : Math.min(3, 1 + Math.floor(score / 8)); let a, b, op, ans;
    if (lvl === 1) { a = 1 + (Math.random() * 10 | 0); b = 1 + (Math.random() * 10 | 0); op = '+'; ans = a + b; }
    else if (lvl === 2) { a = 5 + (Math.random() * 15 | 0); b = 1 + (Math.random() * a | 0); op = Math.random() < .5 ? '+' : '−'; ans = op === '+' ? a + b : a - b; }
    else { a = 2 + (Math.random() * 9 | 0); b = 2 + (Math.random() * 9 | 0); op = '×'; ans = a * b; }
    const set = new Set([ans]); while (set.size < 3) set.add(Math.max(0, ans + (Math.random() < .5 ? -1 : 1) * (1 + (Math.random() * 4 | 0))));
    return { text: `${a} ${op} ${b}`, ans, opts: shuffle([...set]) }; }
  return {
    id: 'math', e: '➕', en: 'Space math duel', fr: 'Duel de calcul', age: 'kids', players: 2, kind: 'html',
    descEn: 'Quick sums to fuel the rocket. Play alone, or 2 players face to face on one phone!', descFr: 'Des calculs rapides pour remplir la fusée. Seul, ou à 2 face à face sur un téléphone !',
    howEn: '1 player: answer as many as you can in 60 seconds.<br>2 players: put the phone flat between you. The first to tap the right answer wins the point. First to 10 wins!', howFr: '1 joueur : réponds au maximum en 60 secondes.<br>2 joueurs : pose le téléphone à plat entre vous. Le premier qui touche la bonne réponse gagne le point. Le premier à 10 gagne !',
    modes: () => [[T('👤 1 player', '👤 1 joueur')], [T('👥 2 players', '👥 2 joueurs'), 'blue']],
    get noNames() { return two; },
    run(a, mode) { two = mode === 1; clearInterval(tick); if (two) { pts = [0, 0]; this.duel(a); } else { score = 0; left = 60; this.solo(a); tick = setInterval(() => { left--; a.hud(`⏱ ${left}s · ⭐ ${score}`); const b = a.el.querySelector('.gzBar i'); if (b) b.style.width = left / 60 * 100 + '%'; if (left <= 0) { clearInterval(tick); a.over(score, T(`${score} right answers!`, `${score} bonnes réponses !`)); } }, 1000); a.hud(`⏱ 60s · ⭐ 0`); } },
    stop() { clearInterval(tick); },
    solo(a) {
      q = make();
      a.el.innerHTML = `<div class="gzBar"><i style="width:${left / 60 * 100}%"></i></div><p class="gzSmall">🚀 ${T('Fuel the rocket!', 'Remplis la fusée !')}</p><p class="gzQ" style="font-size:44px">${q.text} = ?</p><div class="gzOpts" style="grid-template-columns:repeat(3,1fr)">${q.opts.map(o => `<button type="button">${o}</button>`).join('')}</div>`;
      a.el.querySelectorAll('.gzOpts button').forEach(b => b.onclick = () => { const ok = +b.textContent === q.ans; b.classList.add(ok ? 'ok' : 'no'); if (ok) score++; else left = Math.max(0, left - 2); a.hud(`⏱ ${left}s · ⭐ ${score}`); setTimeout(() => left > 0 && this.solo(a), ok ? 200 : 500); });
    },
    duel(a) {
      q = make(); lock = [false, false];
      const half = (p, cls, name) => `<div class="half ${cls}"><div class="who" style="color:${p ? '#5aa8ff' : '#ff7ab6'}">${name} · ${pts[p]} / 10</div><div class="q">${q.text} = ?</div><div class="row">${q.opts.map(o => `<button type="button" data-p="${p}">${o}</button>`).join('')}</div></div>`;
      a.el.innerHTML = `<div class="gzDuel">${half(0, 'top', T('🩷 Player 1', '🩷 Joueur 1'))}${half(1, 'bot', T('💙 Player 2', '💙 Joueur 2'))}</div>`;
      a.hud(`🩷 ${pts[0]} – ${pts[1]} 💙`);
      a.el.querySelectorAll('.gzDuel button').forEach(b => b.onclick = () => {
        const p = +b.dataset.p; if (lock[p] || lock.done) return;
        if (+b.textContent === q.ans) { lock.done = true; b.classList.add('ok'); pts[p]++; a.hud(`🩷 ${pts[0]} – ${pts[1]} 💙`);
          if (pts[p] >= 10) { const win = p ? T('💙 Player 2', '💙 Joueur 2') : T('🩷 Player 1', '🩷 Joueur 1'); return setTimeout(() => a.over(Math.max(...pts), `🏆 ${win} ${T('wins', 'gagne')} ${pts[p]} – ${pts[1 - p]}!`), 500); }
          setTimeout(() => this.duel(a), 600); }
        else { b.classList.add('no'); lock[p] = true; setTimeout(() => { lock[p] = false; b.classList.remove('no'); }, 1200); }
      });
    },
  };
})());

// ---------- 11. 🧩 Galaxy blocks (Tetris-style, all ages) ----------
GAMES.push((() => {
  const SH = { I: [[0, 1], [1, 1], [2, 1], [3, 1]], O: [[1, 0], [2, 0], [1, 1], [2, 1]], T: [[1, 0], [0, 1], [1, 1], [2, 1]], S: [[1, 0], [2, 0], [0, 1], [1, 1]], Z: [[0, 0], [1, 0], [1, 1], [2, 1]], J: [[0, 0], [0, 1], [1, 1], [2, 1]], L: [[2, 0], [0, 1], [1, 1], [2, 1]] };
  const COL = { I: '#7cf7ff', O: '#ffd66b', T: '#b58cff', S: '#7dffa0', Z: '#ff7ab6', J: '#5aa8ff', L: '#ffb347' };
  const CW = 10, CH = 20;
  let grid, pc, nextK, acc, score, lines, level, st, cell, ox, oy, start, flashRows, goal = 6, bag = [];
  const take = () => { if (!bag.length) bag = shuffle(Object.keys(SH)); return bag.pop(); };
  const cells = p => p.b.map(([x, y]) => [p.x + x, p.y + y]);
  const fits = p => cells(p).every(([x, y]) => x >= 0 && x < CW && y < CH && (y < 0 || !grid[y][x]));
  function spawn() { const k = nextK || take(); nextK = take(); pc = { k, b: SH[k].map(c => [...c]), x: 3, y: -1 }; if (!fits(pc)) api.over(score, T(`${lines} lines cleared, level ${level}.`, `${lines} lignes, niveau ${level}.`)); }
  function rot() { if (pc.k === 'O') return; const c = pc.k === 'I' ? 1.5 : 1, nb = pc.b.map(([x, y]) => [Math.round(c - (y - c)), Math.round(c + (x - c))]); for (const kick of [0, -1, 1, -2, 2]) { const t = { ...pc, b: nb, x: pc.x + kick }; if (fits(t)) { pc = t; return; } } }
  const move = dx => { const t = { ...pc, x: pc.x + dx }; if (fits(t)) pc = t; };
  function lockIt() {
    for (const [x, y] of cells(pc)) { if (y < 0) return api.over(score, T(`${lines} lines cleared, level ${level}.`, `${lines} lignes, niveau ${level}.`)); grid[y][x] = COL[pc.k]; }
    const full = grid.map((r, i) => r.every(Boolean) ? i : -1).filter(i => i >= 0);
    if (full.length) { for (const i of full) { grid.splice(i, 1); grid.unshift(Array(CW).fill(null)); } lines += full.length; score += [0, 10, 30, 50, 80][full.length] * level; flashRows = .25; if (lines >= goal) return api.win(score, T(`${lines} lines cleared!`, `${lines} lignes faites !`)); }
    spawn();
  }
  function drop() { const t = { ...pc, y: pc.y + 1 }; if (fits(t)) pc = t; else lockIt(); }
  function hard() { while (fits({ ...pc, y: pc.y + 1 })) { pc.y++; score += 1; } lockIt(); }
  function layout(a) { cell = Math.floor(Math.min((a.W - 96) / CW, (a.H - 104) / CH)); ox = Math.max(8, Math.floor((a.W - cell * CW) / 2) - 40); oy = 10; }
  function pad() {
    if (pBody.querySelector('.gzPad')) return; const p = document.createElement('div'); p.className = 'gzPad';
    // like a handheld: move on the left thumb, turn and drop on the right thumb. ⬇ held = fall fast, quick double tap = drop to the bottom
    let lastDown = 0;
    const B = [[['⬅', () => move(-1), true, '', 'Left'], ['➡', () => move(1), true, '', 'Right']],
      [['⟳', () => rot(), false, 'big', 'Turn'], ['⬇', () => { const n = performance.now(); if (n - lastDown < 300) { hard(); lastDown = 0; return; } lastDown = n; drop(); score++; }, true, '', 'Down']]];
    for (const g of B) { const grp = document.createElement('div'); grp.className = 'grp'; p.append(grp);
    for (const [t, fn, rep, cls, lab] of g) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('aria-label', lab); if (cls) b.className = cls; let iv, to;
      const stop = () => { clearTimeout(to); clearInterval(iv); b.classList.remove('on'); };
      // iPhone-safe: react to the finger's touch first (pointer events can be swallowed), and only auto-repeat on a real hold
      let lastT = 0, lastType = '';
      const press = e => { e.preventDefault(); const now = performance.now(); if (lastType && lastType !== e.type && now - lastT < 500) return; lastT = now; lastType = e.type;
        if (!running || !pc) return; stop(); b.classList.add('on'); fn(); navigator.vibrate?.(8); if (rep) to = setTimeout(() => iv = setInterval(() => running && fn(), t === '⬇' ? 60 : 120), 380); };
      b.addEventListener('touchstart', press, { passive: false }); b.addEventListener('pointerdown', press);
      ['touchend', 'touchcancel', 'pointerup', 'pointercancel', 'pointerleave'].forEach(ev => b.addEventListener(ev, stop));
      b.addEventListener('click', e => e.preventDefault()); grp.append(b); } }
    pBody.append(p);
  }
  function block(c, x, y, s, col, ghost) { c.globalAlpha = ghost ? .22 : 1; c.fillStyle = col; c.beginPath(); c.roundRect ? c.roundRect(x + 1, y + 1, s - 2, s - 2, s * .22) : c.rect(x + 1, y + 1, s - 2, s - 2); c.fill(); if (!ghost) { c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(x + s * .35, y + s * .35, s * .12, 0, 7); c.fill(); } c.globalAlpha = 1; }
  return {
    id: 'blocks', e: '🧩', en: 'Galaxy blocks', fr: 'Blocs galactiques', age: 'all', kind: 'canvas', levels: true,
    descEn: 'Stack the glowing star blocks and clear full lines, like Tetris in space.', descFr: 'Empile les blocs d\'étoiles et complète des lignes, comme Tetris dans l\'espace.',
    howEn: 'Fill lines to clear them. Tap the board to turn, swipe to move.', howFr: 'Remplis des lignes. Touche le jeu pour tourner, glisse pour bouger.',
    reset(a) { pad(); pBody.style.setProperty('--helpTop', '120px'); grid = [...Array(CH)].map(() => Array(CW).fill(null)); score = 0; lines = 0; level = a.L; goal = 4 + a.L * 2; for (let r = 0; r < Math.min(8, Math.floor((a.L - 1) / 2)); r++) { const row = Array(CW).fill(null).map(() => Math.random() < .7 ? '#5a6278' : null); row[Math.floor(Math.random() * CW)] = null; grid[CH - 1 - r] = row; } acc = 0; flashRows = 0; nextK = null; bag = []; st = a.stars(90); layout(a); spawn(); },
    resize(a) { layout(a); },
    pointer(type, x, y) {
      const a = api;
      if (type === 'down') { start = [x, y, x]; return; }
      if (type === 'move' && start) { const dx = x - start[2]; if (Math.abs(dx) > cell) { move(Math.sign(dx)); start[2] = x; start.moved = true; } return; }
      if (type === 'up' && start) { const dy = y - start[1]; if (dy > 60 && Math.abs(dy) > Math.abs(x - start[0])) hard(); else if (!start.moved) rot(); start = null; }
    },
    key(type, k) { if (type !== 'down') return; ({ ArrowLeft: () => move(-1), ArrowRight: () => move(1), ArrowUp: rot, ArrowDown: () => { drop(); score++; }, ' ': hard })[k]?.(); },
    helpers: () => [[T('💣 Clear bottom row', '💣 Vider la ligne du bas'), 2, () => { grid.pop(); grid.unshift(Array(CW).fill(null)); flashRows = .25; }], [T('📏 Long bar next', '📏 Barre longue'), 1, () => { nextK = 'I'; }]],
    step(dt) { acc += dt; const sp = Math.max(.06, .62 - (level - 1) * .045 - lines * .008); if (acc > sp) { acc = 0; drop(); } if (flashRows > 0) flashRows -= dt; api.hud(`${T('Lvl', 'Niv')} ${level} · ${T('Lines', 'Lignes')} ${lines}/${goal} · ⭐ ${score}`); },
    draw() {
      const a = api, c = a.ctx; a.drawStars(st);
      c.fillStyle = flashRows > 0 ? 'rgba(255,214,107,.25)' : 'rgba(10,16,50,.75)'; c.fillRect(ox, oy, cell * CW, cell * CH);
      c.strokeStyle = 'rgba(124,150,255,.5)'; c.strokeRect(ox - .5, oy - .5, cell * CW + 1, cell * CH + 1);
      grid.forEach((r, y) => r.forEach((col, x) => col && block(c, ox + x * cell, oy + y * cell, cell, col)));
      if (pc) { let g = { ...pc }; while (fits({ ...g, y: g.y + 1 })) g = { ...g, y: g.y + 1 }; cells(g).forEach(([x, y]) => y >= 0 && block(c, ox + x * cell, oy + y * cell, cell, COL[pc.k], true)); cells(pc).forEach(([x, y]) => y >= 0 && block(c, ox + x * cell, oy + y * cell, cell, COL[pc.k])); }
      const px = ox + cell * CW + 10, s = Math.max(10, cell * .6);
      a.text(T('NEXT', 'SUIVANT'), px + s * 2, oy + 14, 12, '#aab3e0', 'center', 600);
      if (nextK) SH[nextK].forEach(([x, y]) => block(c, px + x * s, oy + 24 + y * s, s, COL[nextK]));
    },
  };
})());

// ---------- 12. 🃏 Planet battle cards (Top Trumps style, all ages) ----------
// [EN, FR, emoji, colour, size km, temperature °C, moons, day length in hours]
const CARDS = [
  ['Sun', 'Soleil', '☀️', '#ffb347', 1392700, 5500, 0, 609], ['Mercury', 'Mercure', '🪨', '#9b9b9b', 4879, 167, 0, 4223], ['Venus', 'Vénus', '🟡', '#d8b26e', 12104, 464, 0, 2802],
  ['Earth', 'Terre', '🌍', '#3a7bd5', 12742, 15, 1, 24], ['Mars', 'Mars', '🔴', '#c1502e', 6779, -63, 2, 24.6], ['Jupiter', 'Jupiter', '🟠', '#d39c6b', 139820, -110, 95, 9.9],
  ['Saturn', 'Saturne', '🪐', '#e3c98c', 116460, -140, 146, 10.7], ['Uranus', 'Uranus', '🔵', '#7fd6e0', 50724, -195, 28, 17.2], ['Neptune', 'Neptune', '🔷', '#3d5bd8', 49244, -200, 16, 16.1],
  ['Pluto', 'Pluton', '⚪', '#c8b8a8', 2377, -230, 5, 153], ['Moon', 'Lune', '🌙', '#bbbbbb', 3475, -20, 0, 708], ['Io', 'Io', '🌋', '#e5d35a', 3643, -143, 0, 42.5],
  ['Europa', 'Europe', '🧊', '#cfd8e8', 3122, -160, 0, 85], ['Titan', 'Titan', '🟤', '#c98b3e', 5150, -179, 0, 382], ['Ganymede', 'Ganymède', '🌑', '#8f8579', 5268, -163, 0, 172], ['Ceres', 'Cérès', '🥔', '#8a8580', 939, -105, 0, 9.1],
];
const STATS = [['📏', 'Size', 'Taille', 4, v => v.toLocaleString(fr() ? 'fr-FR' : 'en-GB') + ' km'], ['🌡️', 'Temperature', 'Température', 5, v => v.toLocaleString(fr() ? 'fr-FR' : 'en-GB') + ' °C'], ['🌙', 'Moons', 'Lunes', 6, v => String(v)], ['⏰', 'Day length', 'Durée du jour', 7, v => num(v) + ' h']];
GAMES.push((() => {
  let me, cpu, pot, round, busy;
  const face = (c, hidden, cls = '', tap = false) => hidden ? `<div class="pcard back ${cls}">✦<small>${T('Commander Comet', 'Commandant Comète')}</small></div>` :
    `<div class="pcard ${cls}" style="--c:${c[3]}"><div class="pe">${c[2]}</div><b>${T(c[0], c[1])}</b>${STATS.map((s, i) => `<button type="button" class="pst" data-s="${i}" ${tap ? '' : 'disabled'}><span>${s[0]} ${T(s[1], s[2])}</span><span>${s[4](c[s[3]])}</span></button>`).join('')}</div>`;
  return {
    id: 'cards', e: '🎴', en: 'Planet battle cards', fr: 'Cartes de bataille des planètes', age: 'all', kind: 'html', levels: true,
    descEn: 'Pick your planet\'s best number to beat Commander Comet\'s card. Real space facts!', descFr: 'Choisis le meilleur chiffre de ta planète pour battre la carte du Commandant Comète. De vrais chiffres de l\'espace !',
    howEn: 'Pick your best number to beat Comet.', howFr: 'Choisis ton meilleur chiffre pour battre Comète.',
    run(a) {
      if (!document.getElementById('pcardCss')) { const s = document.createElement('style'); s.id = 'pcardCss'; s.textContent = `.pBoard{display:flex;gap:12px;justify-content:center;align-items:flex-start;width:100%;max-width:560px;flex-wrap:wrap}.pcard{box-sizing:border-box;width:min(44vw,230px);border-radius:16px;background:linear-gradient(160deg,var(--c),#141a50 70%);border:2px solid rgba(255,255,255,.35);padding:10px;display:flex;flex-direction:column;gap:6px;box-shadow:0 8px 22px rgba(0,0,0,.4)}.pcard .pe{font-size:42px;text-align:center}.pcard b{text-align:center;font-size:18px}.pcard.back{align-items:center;justify-content:center;min-height:260px;font-size:44px;color:#ffe08a;background:linear-gradient(135deg,#3a4bb3,#1b2470)}.pcard.back small{font-size:12px;color:#c9d0f5}.pst{display:flex;justify-content:space-between;gap:6px;font:600 13px 'Space Grotesk',sans-serif;padding:8px;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:rgba(0,0,0,.3);color:#fff;text-align:left}.pst:not([disabled]){cursor:pointer;background:rgba(255,214,107,.18);border-color:#ffd66b}.pst.win{background:#3fae6a!important}.pst.lose{background:#b8413a!important}.pcard.won{box-shadow:0 0 0 3px #7dffa0,0 0 24px rgba(125,255,160,.5)}`; document.head.append(s); }
      const d = shuffle(CARDS); me = d.slice(0, 8); cpu = d.slice(8, 16);
      const power = c => STATS.reduce((t, s) => t + CARDS.filter(k => k[s[3]] < c[s[3]]).length, 0);   // Comet swaps its weak cards for your strong ones, more each level
      for (let k = 0; k < Math.min(6, a.L - 1); k++) { me.sort((x, y) => power(y) - power(x)); cpu.sort((x, y) => power(x) - power(y)); if (power(me[0]) > power(cpu[0])) [me[0], cpu[0]] = [cpu[0], me[0]]; } me = shuffle(me); cpu = shuffle(cpu); pot = []; round = 0; busy = false; this.turn(a, true);
    },
    hud(a) { a.hud(`🃏 ${T('You', 'Toi')} ${me.length} – ${cpu.length} ☄️ · ${T('Round', 'Manche')} ${Math.min(round + 1, 10)}/10`); },
    turn(a, mine) {
      this.hud(a);
      if ((!me.length || !cpu.length || round >= 10) && me.length > cpu.length) return a.win(me.length * 10, T(`🎉 You beat Commander Comet ${me.length}–${cpu.length}!`, `🎉 Tu as battu le Commandant Comète ${me.length}–${cpu.length} !`));
      if (!me.length || !cpu.length || round >= 10) return a.over(me.length * 10, me.length > cpu.length ? T(`🎉 You beat Commander Comet ${me.length}–${cpu.length}!`, `🎉 Tu as battu le Commandant Comète ${me.length}–${cpu.length} !`) : me.length === cpu.length ? T(`Draw ${me.length}–${cpu.length}!`, `Égalité ${me.length}–${cpu.length} !`) : T(`Commander Comet wins ${cpu.length}–${me.length}. Try again!`, `Le Commandant Comète gagne ${cpu.length}–${me.length}. Réessaie !`));
      a.el.innerHTML = `<p class="gzSmall">${mine ? T('👇 Your turn: tap the number you think will win', '👇 À toi : touche le chiffre qui va gagner selon toi') : T('☄️ Commander Comet is choosing…', '☄️ Le Commandant Comète choisit…')}</p><div class="pBoard">${face(me[0], false, '', mine)}${face(cpu[0], true)}</div><p class="gzSmall" data-r></p>${mine ? `<p><button type="button" class="gzB ghost" data-a="peek">🔍 ${T('Peek at Comet\'s card', 'Regarder la carte de Comète')} · 🪙 1</button></p>` : ''}`;
      const pk = a.el.querySelector('[data-a=peek]'); if (pk) pk.onclick = () => { if (!SS.coins?.spend(1, '🔍')) return; const bd = a.el.querySelector('.pBoard'); bd.lastElementChild.outerHTML = face(cpu[0], false); pk.remove(); };
      const go = si => {
        if (busy) return; busy = true;
        const s = STATS[si], mv = me[0][s[3]], cv = cpu[0][s[3]], board = a.el.querySelector('.pBoard');
        board.innerHTML = face(me[0], false) + face(cpu[0], false);
        const [mc, cc] = board.querySelectorAll('.pcard'); const mb = mc.querySelectorAll('.pst')[si], cb = cc.querySelectorAll('.pst')[si];
        const res = a.el.querySelector('[data-r]'), m = me.shift(), c = cpu.shift();
        if (mv > cv) { mb.classList.add('win'); cb.classList.add('lose'); mc.classList.add('won'); me.push(m, c, ...pot); pot = []; res.innerHTML = `✅ ${T('You win this round!', 'Tu gagnes cette manche !')} ${s[0]} ${s[4](mv)} &gt; ${s[4](cv)}`; mine = true; }
        else if (cv > mv) { cb.classList.add('win'); mb.classList.add('lose'); cc.classList.add('won'); cpu.push(c, m, ...pot); pot = []; res.innerHTML = `☄️ ${T('Commander Comet wins this round.', 'Le Commandant Comète gagne cette manche.')} ${s[0]} ${s[4](cv)} &gt; ${s[4](mv)}`; mine = false; }
        else { pot.push(m, c); res.textContent = T('🤝 Same number! The cards wait for the next round.', '🤝 Même chiffre ! Les cartes attendent la prochaine manche.'); }
        round++; this.hud(a);
        res.insertAdjacentHTML('afterend', `<p><button type="button" class="gzB">${T('Next ▶', 'Suivant ▶')}</button></p>`);
        a.el.querySelector('.gzB').onclick = () => { busy = false; this.turn(a, mine); };
      };
      if (mine) a.el.querySelectorAll('.pst').forEach(b => b.onclick = () => go(+b.dataset.s));
      else setTimeout(() => { const c = cpu[0]; const rank = (s, v) => CARDS.filter(k => k[s[3]] < v).length / CARDS.length; const pickS = STATS.map((s, i) => [i, rank(s, c[s[3]])]).sort((x, y) => y[1] - x[1])[0][0]; go(pickS); }, 1100);
    },
  };
})());

// ---------- 🪐 Planet Sort (rings on rods, like a nut sort puzzle) ----------
GAMES.push((() => {
  // [colour, symbol, EN name, FR name]: each ring is a planet, with its astronomy symbol
  const RINGS = [['#e0503a', '♂', 'Mars', 'Mars'], ['#2f6fe1', '♆', 'Neptune', 'Neptune'], ['#ffc928', '☉', 'Sun', 'Soleil'], ['#35b45a', '⊕', 'Earth', 'Terre'], ['#ff7fb0', '♇', 'Pluto', 'Pluton'],
    ['#ff8a2a', '♀', 'Venus', 'Vénus'], ['#4fd3e6', '⛢', 'Uranus', 'Uranus'], ['#a8683a', '♃', 'Jupiter', 'Jupiter'], ['#eef1f8', '☾', 'Moon', 'Lune'], ['#8e96a3', '☿', 'Mercury', 'Mercure']];
  let drop = null, shake = -1, burst = -1;
  let L, cap, rods, sel, hist, moves, extra;
  const lvlKey = 'ms_sort_lvl', getL = () => Math.max(1, +store.get(lvlKey) || 1);
  const params = l => ({ colors: Math.min(10, 3 + Math.floor(l / 3)), cap: l < 6 ? 4 : l < 16 ? 5 : 6, empty: l >= 24 ? 1 : 2, mix: 80 + l * 25, label: l < 6 ? ['Normal', 'Normal'] : l < 16 ? ['Hard', 'Difficile'] : ['Extra hard', 'Très difficile'] });
  const topGroup = r => { if (!r.length) return 0; let n = 1; while (n < r.length && r[r.length - 1 - n] === r[r.length - 1]) n++; return n; };
  const solved = () => rods.every(r => !r.length || (r.length === cap && r.every(x => x === r[0])));
  function gen(p) {
    const c = p.colors; let rs;
    for (let tries = 0; tries < 50; tries++) {
      rs = [...Array(c)].map((_, i) => Array(p.cap).fill(i)).concat([...Array(p.empty)].map(() => []));
      for (let k = 0; k < p.mix * 3; k++) {   // reverse moves keep the puzzle solvable
        const from = rs.map((r, i) => i).filter(i => rs[i].length && (rs[i].length === 1 || rs[i][rs[i].length - 2] === rs[i][rs[i].length - 1]));
        if (!from.length) break; const d = from[Math.floor(Math.random() * from.length)];
        const to = rs.map((r, i) => i).filter(i => i !== d && rs[i].length < p.cap); if (!to.length) continue;
        rs[to[Math.floor(Math.random() * to.length)]].push(rs[d].pop());
      }
      const mixed = rs.filter(r => r.length === p.cap && r.every(x => x === r[0])).length === 0 && rs.filter(r => !r.length).length <= p.empty;
      if (mixed) break;
    }
    return rs;
  }
  // a small solver for 💡 Hint: depth-first with a visited set
  function solve(start) {
    const key = s => s.map(r => r.join(',')).sort().join('|'), seen = new Set(), path = [];
    let budget = 40000;
    function legal(s) { const out = []; s.forEach((a, i) => { if (!a.length) return; const g = topGroup(a), col = a[a.length - 1]; if (g === a.length && a.length === cap) return; s.forEach((b, j) => { if (i === j || b.length >= cap) return; if (b.length && b[b.length - 1] !== col) return; if (!b.length && g === a.length) return; out.push([i, j]); }); }); return out; }
    function done(s) { return s.every(r => !r.length || (r.length === cap && r.every(x => x === r[0]))); }
    function dfs(s) { if (done(s)) return true; if (--budget <= 0) return false; const k = key(s); if (seen.has(k)) return false; seen.add(k);
      for (const [i, j] of legal(s)) { const n = s.map(r => [...r]); const g = topGroup(n[i]), m = Math.min(g, cap - n[j].length); for (let t = 0; t < m; t++) n[j].push(n[i].pop()); path.push([i, j]); if (dfs(n)) return true; path.pop(); }
      return false; }
    return dfs(start.map(r => [...r])) ? path[0] : null;
  }
  // one rod as a 3D picture: hexagon nuts seen from slightly above, on a threaded bolt and a round base
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; const f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return `rgb(${f(r)},${f(g)},${f(b)})`; };
  function rodSVG(r, i, g, dropK, done) {
    const h = 30, e = 11, xl = 7, xa = 29, xb = 71, xr = 93, bv = 5, top = 36, Y0 = top + cap * h + 2 * e + 24, VH = Y0 + 26, boltTop = Y0 - cap * h - 2 * e - 18;
    const id = 'th' + i, gl = 'gl' + i, SYM = "font-family:'Segoe UI Symbol','Apple Symbols','Noto Sans Symbols',sans-serif";
    let out = `<svg viewBox="0 0 100 ${VH}" aria-hidden="true"><defs>
      <pattern id="${id}" width="30" height="7" patternUnits="userSpaceOnUse"><rect width="30" height="7" fill="${done ? '#f3cf62' : '#e9edf3'}"/><path d="M0 6 L30 1.5" stroke="${done ? '#a97c17' : '#8a93a4'}" stroke-width="2.6"/><path d="M0 4.4 L30 -.1" stroke="#fff" stroke-opacity=".7" stroke-width="1"/></pattern>
      <linearGradient id="bh${i}" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".5"/><stop offset=".3" stop-color="#fff" stop-opacity=".55"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>
      <linearGradient id="bs${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${done ? '#fff6d0' : '#ffffff'}"/><stop offset=".55" stop-color="${done ? '#f2c94c' : '#dfe3ea'}"/><stop offset="1" stop-color="${done ? '#b88a1c' : '#aeb4bf'}"/></linearGradient>
      <linearGradient id="bk${i}" x1="0" x2="1"><stop offset="0" stop-color="${done ? '#9c7414' : '#8d94a1'}"/><stop offset=".45" stop-color="${done ? '#f0d27a' : '#eef0f4'}"/><stop offset="1" stop-color="${done ? '#8a6510' : '#7b8290'}"/></linearGradient>
      <linearGradient id="${gl}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".75" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient>
      <radialGradient id="dm${i}" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="${done ? '#f2c94c' : '#d5dae2'}"/><stop offset="1" stop-color="${done ? '#8a6510' : '#808796'}"/></radialGradient></defs>`;
    // the thick round base plate
    out += `<ellipse cx="50" cy="${Y0 + 10}" rx="50" ry="15" fill="rgba(0,0,0,.35)"/><path d="M1 ${Y0} v6 a49 14 0 0 0 98 0 v-6 z" fill="url(#bk${i})"/><ellipse cx="50" cy="${Y0}" rx="49" ry="14" fill="url(#bs${i})"/><ellipse cx="50" cy="${Y0}" rx="49" ry="14" fill="none" stroke="rgba(255,255,255,.8)" stroke-width="1"/>`;
    // the chunky threaded bolt and its rounded tip
    out += `<rect x="37" y="${boltTop}" width="26" height="${Y0 - boltTop}" rx="3" fill="url(#${id})"/><rect x="37" y="${boltTop}" width="26" height="${Y0 - boltTop}" rx="3" fill="url(#bh${i})"/><ellipse cx="50" cy="${boltTop}" rx="13" ry="6.5" fill="url(#dm${i})"/>`;
    // a hexagon nut seen from slightly above: three faces, rounded bevels top and bottom, the symbol embossed on the front
    const nut = (c, k) => { const yb = Y0 - k * h - 1, yt = yb - h + 2, col = RINGS[c][0], dk = shade(col, -.45);
      const face = (x1, x2, y1o, y2o, fill) => `<polygon points="${x1},${yt + y1o} ${x2},${yt + y2o} ${x2},${yb + y2o} ${x1},${yb + y1o}" fill="${fill}"/>`;
      const band = (y, o, fill) => `<polygon points="${xl},${y - e} ${xa},${y} ${xb},${y} ${xr},${y - e} ${xr},${y - e + o} ${xb},${y + o} ${xa},${y + o} ${xl},${y - e + o}" fill="${fill}"/>`;
      return `<g stroke-linejoin="round">` + face(xl, xa, -e, 0, shade(col, -.1)) + face(xa, xb, 0, 0, col) + face(xb, xr, 0, -e, shade(col, -.28))
        + `<polygon points="${xl},${yt - e} ${xa},${yt} ${xa},${yb} ${xl},${yb - e}" fill="url(#${gl})"/><polygon points="${xa},${yt} ${xb},${yt} ${xb},${yb} ${xa},${yb}" fill="url(#${gl})"/><polygon points="${xb},${yt} ${xr},${yt - e} ${xr},${yb - e} ${xb},${yb}" fill="url(#${gl})"/>`
        + band(yt, bv, shade(col, .3)) + band(yb - bv, bv, shade(col, -.32))
        + `<polygon points="${xl},${yt - e} ${xa},${yt} ${xb},${yt} ${xr},${yt - e} ${xr},${yb - e} ${xb},${yb} ${xa},${yb} ${xl},${yb - e}" fill="none" stroke="${shade(col, -.5)}" stroke-opacity=".45" stroke-width="1.2"/>
        <line x1="${xa}" y1="${yt + 1}" x2="${xa}" y2="${yb - 1}" stroke="rgba(255,255,255,.3)" stroke-width="1.2"/><line x1="${xb}" y1="${yt + 1}" x2="${xb}" y2="${yb - 1}" stroke="rgba(0,0,0,.2)" stroke-width="1.2"/>
        <text x="50" y="${yb - h / 2 + 10.5}" text-anchor="middle" font-size="27" font-weight="900" fill="rgba(255,255,255,.28)" style="${SYM}">${RINGS[c][1]}</text>
        <text x="50" y="${yb - h / 2 + 9.5}" text-anchor="middle" font-size="27" font-weight="900" fill="${dk}" style="${SYM}">${RINGS[c][1]}</text></g>`; };
    // the top face of the highest nut: a hexagon seen from above with a lip, and the bolt coming through its hole
    const lid = (c, k) => { const yt = Y0 - (k + 1) * h + 1, col = RINGS[c][0];
      return `<polygon points="${xl},${yt - e} ${xa},${yt} ${xb},${yt} ${xr},${yt - e} ${xb},${yt - 2 * e} ${xa},${yt - 2 * e}" fill="${shade(col, .28)}" stroke="${shade(col, .5)}" stroke-width="1.2" stroke-linejoin="round"/>
        <polygon points="${xl + 8},${yt - e} ${xa + 5},${yt - 3.5} ${xb - 5},${yt - 3.5} ${xr - 8},${yt - e} ${xb - 5},${yt - 2 * e + 3.5} ${xa + 5},${yt - 2 * e + 3.5}" fill="${shade(col, .08)}"/>
        <ellipse cx="50" cy="${yt - e}" rx="17" ry="7.6" fill="${shade(col, -.55)}"/><ellipse cx="50" cy="${yt - e + 1}" rx="14" ry="6.2" fill="url(#${id})"/><ellipse cx="50" cy="${yt - e + 1}" rx="14" ry="6.2" fill="url(#bh${i})"/>`; };
    const n = r.length, lifted = n - g;
    let base = '', up = '';
    r.forEach((c, k) => { const part = nut(c, k) + (k === n - 1 ? lid(c, k) : ''); const piece = k >= dropK ? `<g class="fall">${part}</g>` : part; if (g && k >= lifted) up += piece; else base += piece; });
    if (g && lifted > 0) base += lid(r[lifted - 1], lifted - 1);
    const tip = n === cap && !g ? `<ellipse cx="50" cy="${Y0 - cap * h - e + 1}" rx="13" ry="6.2" fill="url(#dm${i})"/>` : '';
    if (done) out += `<text x="50" y="${Y0 - cap * h - 2 * e - 10}" text-anchor="middle" font-size="16">⭐</text>`;
    return out + base + tip + (up ? `<g class="lift">${up}</g>` : '') + '</svg>';
  }
  function move(i, j) {
    const a = rods[i], b = rods[j]; if (!a.length || i === j || b.length >= cap) return false; const col = a[a.length - 1]; if (b.length && b[b.length - 1] !== col) return false;
    hist.push(rods.map(r => [...r])); const m = Math.min(topGroup(a), cap - b.length); for (let t = 0; t < m; t++) b.push(a.pop()); moves++; return true;
  }
  return {
    id: 'sort', e: '🪐', en: 'Planet Sort', fr: 'Tri des planètes', age: 'all', kind: 'html', noNames: true, levels: true, getL: () => Math.max(1, +store.get('ms_sort_lvl') || 1),
    descEn: 'Stack the planet rings so each rod holds one colour. Gets very hard!', descFr: 'Empile les anneaux pour que chaque tige n\'ait qu\'une couleur. Ça devient très dur !',
    howEn: 'Put one colour on each rod.', howFr: 'Une seule couleur par tige.',
    bestLabel: () => `${T('Level', 'Niveau')} ${getL()}`,
    run(a) {
      if (!document.getElementById('sortCss')) { const s = document.createElement('style'); s.id = 'sortCss'; s.textContent = `
.srtWrap{display:flex;flex-direction:column;align-items:center;width:100%;height:100%;padding-top:4px}
.srtHead{position:relative;text-align:center;margin:0 0 4px;width:100%;max-width:520px}.srtHead small{display:inline-block;background:rgba(0,0,0,.4);border-radius:999px;padding:4px 16px;font-weight:900;letter-spacing:.06em;font-size:13px}.srtHead small.h{background:#ff8a3d}.srtHead small.x{background:#e0503a}.srtHead b{display:block;font:900 32px 'Space Grotesk',sans-serif;margin-top:2px;text-shadow:0 3px 0 rgba(0,0,0,.35)}
.srtHead .rs{position:absolute;right:8px;top:4px;width:50px;height:50px;border-radius:50%;border:0;background:#fff;color:#c77dab;font:900 26px/50px sans-serif;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.25)}
.srtRods{display:grid;grid-template-columns:repeat(var(--per),1fr);justify-items:center;align-items:end;align-content:space-evenly;gap:6px 4px;width:100%;max-width:560px;flex:1;padding:0 4px}
.srtRod{position:relative;width:100%;max-width:96px;display:flex;flex-direction:column-reverse;align-items:center;padding:0 0 16px;cursor:pointer;border:0;background:none;-webkit-tap-highlight-color:transparent}
.srtRod .bolt{position:absolute;bottom:14px;left:50%;transform:translateX(-50%);width:26%;min-width:16px;height:calc(var(--cap) * var(--rh) + 26px);border-radius:10px 10px 2px 2px;
 background:linear-gradient(90deg,rgba(0,0,0,.4),rgba(255,255,255,.55) 38%,rgba(255,255,255,.1) 60%,rgba(0,0,0,.45)),repeating-linear-gradient(170deg,#8d95a6 0 3px,#e9edf4 3px 7px)}
.srtRod .bolt::before{content:'';position:absolute;top:-6px;left:-6%;right:-6%;height:14px;border-radius:50%;background:radial-gradient(ellipse at 40% 35%,#fff,#c6ccd8 55%,#8d95a6)}
.srtRod .base{position:absolute;bottom:0;left:2%;right:2%;height:28px;border-radius:50%;background:radial-gradient(ellipse at 50% 25%,#fff 0,#dfe3ea 35%,#a7aebb 70%,#7b8291);box-shadow:0 6px 10px rgba(0,0,0,.5)}
.srtRod.done .bolt{background:linear-gradient(90deg,rgba(0,0,0,.3),rgba(255,255,255,.6) 38%,rgba(0,0,0,.3)),repeating-linear-gradient(170deg,#d9a83a 0 3px,#ffe9a0 3px 7px)}
.srtRod.done .base{background:radial-gradient(ellipse at 50% 25%,#fff7d0,#ffd66b 45%,#b98a1e)}
/* a hexagon nut seen from the front: 3 faces, bevelled top and bottom edges, the planet symbol engraved in the middle face */
.srtRing{--c:#888;position:relative;z-index:1;width:92%;height:var(--rh);margin-top:-1px;display:flex;align-items:center;justify-content:center;
 font:900 calc(var(--rh) * .74) 'Space Grotesk',sans-serif;color:rgba(0,0,0,.45);text-shadow:0 1px 0 rgba(255,255,255,.35);
 clip-path:polygon(0 16%,7% 0,93% 0,100% 16%,100% 84%,93% 100%,7% 100%,0 84%);
 background:linear-gradient(180deg,rgba(255,255,255,.38),rgba(255,255,255,0) 22%,rgba(0,0,0,0) 74%,rgba(0,0,0,.32)),
  linear-gradient(90deg,rgba(0,0,0,.34) 0 24%,rgba(255,255,255,.14) 24% 76%,rgba(0,0,0,.2) 76%),var(--c);
 transition:transform .2s cubic-bezier(.3,1.6,.5,1)}
.srtRing::after{content:'';position:absolute;top:0;bottom:0;left:24%;width:2px;background:rgba(255,255,255,.25)}
.srtTop{position:relative;z-index:2;width:92%;height:calc(var(--rh) * .62);margin-bottom:-2px;clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%);
 background:radial-gradient(ellipse 22% 34% at 50% 52%,#3a3f4c 0 70%,#9aa1ae 72% 100%,transparent 100%),linear-gradient(180deg,rgba(255,255,255,.55),rgba(255,255,255,.1)),var(--c);transition:transform .2s cubic-bezier(.3,1.6,.5,1)}
.srtRod.sel .up{transform:translateY(-26px)}
.srtRod.sel .srtTop{filter:drop-shadow(0 0 10px #ffd66b)}
.srtRod.sel::before{content:'';position:absolute;left:50%;transform:translateX(-50%);bottom:calc(var(--h) - 4px);width:96%;height:26px;border-radius:50%;box-shadow:0 0 18px 6px rgba(255,190,60,.65);pointer-events:none}
.srtRing.drop,.srtTop.drop{animation:srtDrop .38s cubic-bezier(.3,1.5,.5,1)}
@keyframes srtDrop{0%{transform:translateY(-50px) scale(1.04)}100%{transform:none}}
.srtRod.shake{animation:gzShake .35s}
.srtRod .cap{position:relative;z-index:2;width:62%;height:calc(var(--rh) * .7);margin-bottom:-4px;border-radius:50% 50% 24% 24%;background:radial-gradient(ellipse at 45% 30%,#fff,#e9edf4 40%,#9aa1ae)}
#gzPlay:has(.srtWrap){background:#2a1a45}.srtWrap{background:#2a1a45}
.srtRod svg{display:block;width:100%;height:auto;max-height:calc((100dvh - 290px - env(safe-area-inset-bottom)) / var(--rows,1));overflow:visible}
.srtWrap{min-height:0}.srtRods{min-height:0;overflow:hidden}
.srtRod svg .lift{transition:transform .22s cubic-bezier(.3,1.6,.5,1)}
.srtRod.sel svg .lift{transform:translateY(-22px);filter:drop-shadow(0 0 6px rgba(255,210,90,.9))}
.srtRod svg .fall{animation:srtDrop .4s cubic-bezier(.3,1.5,.5,1)}
.srtRod{max-width:110px;padding:0}
.srtSpark{position:absolute;z-index:3;pointer-events:none;font-size:18px;animation:srtSpark .8s ease-out forwards}
@keyframes srtSpark{to{transform:translate(var(--dx),var(--dy)) scale(.4);opacity:0}}
.srtFall{position:fixed;top:-40px;z-index:4500;font-size:28px;pointer-events:none;animation:srtFall 1.8s linear forwards}
@keyframes srtFall{to{transform:translateY(110vh) rotate(540deg)}}
.srtBar{display:flex;justify-content:space-between;width:100%;max-width:460px;padding:0 14px;margin:10px 0 calc(6px + env(safe-area-inset-bottom))}.srtBar button{display:flex;flex-direction:column;align-items:center;font:900 15px 'Space Grotesk',sans-serif;color:#ffd66b;background:none;border:0;cursor:pointer}
.srtBar button span{position:relative;width:70px;height:70px;border-radius:50%;background:radial-gradient(circle at 40% 30%,#ffe9a0,#ffc928 60%,#e0a21a);display:flex;align-items:center;justify-content:center;font:900 32px/1 sans-serif;color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.25);margin-bottom:6px;box-shadow:0 5px 0 #b98a1e,0 9px 16px rgba(0,0,0,.35)}
.srtBar button span em{position:absolute;right:-8px;bottom:-6px;font:900 12px 'Space Grotesk',sans-serif;font-style:normal;background:#33b84a;color:#fff;border-radius:999px;padding:3px 7px;border:2px solid #fff;text-shadow:none}.srtBar button[disabled]{opacity:.35}
`; document.head.append(s); }
      this.level(a, a.L);
    },
    level(a, l) {
      L = l; const p = params(l); cap = p.cap; rods = gen(p); sel = null; hist = []; moves = 0; extra = 0; this.draw(a);
    },
    draw(a) {
      const p = params(L), el = a.el, n = rods.length;
      const maxRow = (a.el.clientWidth || 390) < 480 ? 4 : 5, rows = Math.ceil(n / maxRow), per = Math.ceil(n / rows);
      const avail = Math.max(300, (a.el.clientHeight || 600) - 230);
      const rh = Math.max(18, Math.min(36, Math.floor((avail / rows - 70) / cap)));
      a.hud(`${T('Moves', 'Coups')} ${moves} · 🪙 ${SS.coins?.get() ?? 0}`);
      el.innerHTML = `<div class="srtWrap"><div class="srtHead"><small class="${L < 6 ? '' : L < 16 ? 'h' : 'x'}">${T(p.label[0], p.label[1]).toUpperCase()}</small><b>${T('Level', 'Niveau')} ${L}</b><button type="button" class="rs" data-h="restart" aria-label="${T('Restart', 'Recommencer')}">↻</button></div>
      <div class="srtRods" style="--per:${per};--rows:${rows}">${rods.map((r, i) => { const g = sel === i ? topGroup(r) : 0, full = r.length === cap && r.every(x => x === r[0]);
        const dropK = drop && drop[0] === i ? r.length - drop[1] : 99;
        return `<button type="button" class="srtRod ${sel === i ? 'sel' : ''} ${full ? 'done' : ''} ${shake === i ? 'shake' : ''}" data-i="${i}" aria-label="${T('Rod', 'Tige')} ${i + 1}${r.length ? ': ' + r.map(c => T(RINGS[c][2], RINGS[c][3])).join(', ') : ''}">${rodSVG(r, i, g, dropK, full)}</button>`; }).join('')}</div>
      <div class="srtBar"><button type="button" data-h="undo" ${hist.length ? '' : 'disabled'}><span>↶<em>🪙1</em></span>${T('Undo', 'Annuler')}</button><button type="button" data-h="hint"><span>💡<em>🪙1</em></span>${T('Hint', 'Indice')}</button><button type="button" data-h="add" ${extra >= 2 ? 'disabled' : ''}><span>＋<em>🪙3</em></span>${T('Add rod', 'Tige')}</button></div></div>`;
      if (burst >= 0) { const rb = el.querySelectorAll('.srtRod')[burst]; if (rb) for (let k = 0; k < 8; k++) { const sp = document.createElement('span'); sp.className = 'srtSpark'; sp.textContent = k % 2 ? '✨' : '⭐'; const ang = k / 8 * 6.283; sp.style.cssText = `left:40%;bottom:${cap * rh * .6}px;--dx:${Math.cos(ang) * 50}px;--dy:${Math.sin(ang) * 50}px`; rb.append(sp); } burst = -1; }
      drop = null; shake = -1;
      el.querySelectorAll('.srtRod').forEach(b => b.onclick = () => {
        const i = +b.dataset.i;
        if (sel === null) { if (rods[i].length) sel = i; }
        else if (sel === i) sel = null;
        else { const before = rods[i].length, from = sel; if (!move(sel, i)) { if (rods[i].length && rods[i][rods[i].length - 1] !== rods[from][rods[from].length - 1] && rods[i].length < cap) { shake = i; navigator.vibrate?.(30); } sel = rods[i].length ? i : null; } else { sel = null; drop = [i, rods[i].length - before]; navigator.vibrate?.(12); const r = rods[i]; if (r.length === cap && r.every(x => x === r[0])) { burst = i; navigator.vibrate?.([20, 40, 20]); } } }
        this.draw(a);
        if (solved()) this.win(a);
      });
      el.querySelector('[data-h=undo]').onclick = () => { if (hist.length && SS.coins?.spend(1, T('undo', 'annuler'))) { rods = hist.pop(); sel = null; this.draw(a); } };
      el.querySelector('[data-h=restart]').onclick = () => this.level(a, L);
      el.querySelector('[data-h=hint]').onclick = () => { const m = solve(rods); if (!m) { a.hud(T('No way out: add a rod ➕', 'Bloqué : ajoute une tige ➕')); return; } if (!SS.coins?.spend(1, T('hint', 'indice'))) return; sel = null; this.draw(a); const rs = el.querySelectorAll('.srtRod'); [rs[m[0]], rs[m[1]]].forEach(r => { r.style.outline = '3px solid #ffd66b'; r.style.borderRadius = '14px'; }); };
      el.querySelector('[data-h=add]').onclick = () => { if (extra < 2 && SS.coins?.spend(3, T('extra rod', 'tige en plus'))) { extra++; rods.push([]); this.draw(a); } };
    },
    win(a) {
      const first = L >= getL(); if (first) store.set(lvlKey, String(L + 1));
      for (let k = 0; k < 26; k++) { const f = document.createElement('span'); f.className = 'srtFall'; f.textContent = pick(['🪐', '🌍', '☀️', '⭐', '🌙', '✨', '🔴']); f.style.left = Math.random() * 100 + 'vw'; f.style.animationDelay = Math.random() * .6 + 's'; document.body.append(f); setTimeout(() => f.remove(), 2600); }
      if (first) SS.coins?.add(L % 5 === 0 ? 3 : 1, T('level done!', 'niveau réussi !')); SS.pg?.add(first ? 10 + Math.min(50, L * 2) : 3);
      setTimeout(() => { const bs = say(`🎉 ${T('Level', 'Niveau')} ${L}!`, T(`Sorted in ${moves} moves.`, `Rangé en ${moves} coups.`), [[T('Next level ▶', 'Niveau suivant ▶')], [T('🎮 Game Zone', '🎮 Zone de jeux'), 'ghost']]); bs[0].onclick = () => { pMsg.classList.remove('on'); this.level(a, L + 1); }; bs[1].onclick = () => showHub(); }, 350);
    },
  };
})());

// ---------- 🪐 Planet Merge (drop and merge, smallest to biggest) ----------
// Two of the same planet touching merge into the next bigger one: Pluto → Moon → Mercury → Mars → Venus → Earth → Neptune → Uranus → Saturn → Jupiter → Sun
GAMES.push((() => {
  // [EN, FR, colour, real diameter km]
  const PL = [['Pluto', 'Pluton', '#d9c2a8', 2377], ['Moon', 'Lune', '#cfd3da', 3475], ['Mercury', 'Mercure', '#9a8f86', 4879], ['Mars', 'Mars', '#d9573b', 6779], ['Venus', 'Vénus', '#e9b44c', 12104],
    ['Earth', 'Terre', '#2f7de1', 12742], ['Neptune', 'Neptune', '#3150d6', 49244], ['Uranus', 'Uranus', '#6fd6e3', 50724], ['Saturn', 'Saturne', '#e8c87a', 116460], ['Jupiter', 'Jupiter', '#d39c6b', 139820], ['Sun', 'Soleil', '#ffcc2e', 1392700]];
  const SIZE = [.042, .055, .068, .083, .1, .118, .14, .163, .19, .22, .255], PTS = [1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 66];
  let B, cur, queue, aimX, cool, score, bits, st, L0, R0, BOT, TOP, widthK, goal, made, snap, dangerT, lastDrop, won, best = 0;
  let W0 = 300, nd = 0, sameN = 0, lastX = -999, msg = '', msgT = 0;   // drops so far, drops in the same spot, a short message
  const rOf = t => SIZE[t] * W0;   // sizes stay the same while the box narrows
  // more variety and bigger planets as the game goes on
  const pickT = () => { const r = Math.random(), k = Math.min(1, nd / 60);
    if (r < .06 * k) return 5; if (r < .16 * k + .06 * k) return 4;
    const q = Math.random(); return q < .3 - .1 * k ? 0 : q < .55 - .05 * k ? 1 : q < .78 ? 2 : 3; };
  function rock(x) { const r = rOf(2) * 1.15; B.push({ t: -1, rock: true, x, y: TOP - r - 4, vx: (Math.random() - .5) * 40, vy: 120, r, m: r * r * 1.6, age: 0 }); }
  function drawRock(c, b) { c.save(); c.translate(b.x, b.y); c.rotate(b.age * .3); const r = b.r, k = Math.max(0, 1 - Math.max(0, b.age - 17) / 3);
    c.globalAlpha = k; c.fillStyle = '#7d6d62'; c.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, rr = r * (.82 + ((i * 37) % 7) / 30); c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fill();
    c.fillStyle = '#5a4c44'; [[.3, -.2, .2], [-.35, .25, .16], [-.1, -.45, .12]].forEach(([u, v, s]) => { c.beginPath(); c.arc(u * r, v * r, s * r, 0, 7); c.fill(); }); c.restore(); }
  function geo(a) { const w = Math.min(a.W - 24, (a.H - 230) * .78) * widthK; L0 = (a.W - w) / 2; R0 = L0 + w; BOT = a.H - 74; TOP = 128; }
  function drawP(c, x, y, r, t, alpha = 1) {
    c.save(); c.globalAlpha = alpha; c.translate(x, y);
    if (t === 10) { const g = c.createRadialGradient(0, 0, r * .6, 0, 0, r * 1.35); g.addColorStop(0, 'rgba(255,200,60,.55)'); g.addColorStop(1, 'rgba(255,200,60,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 1.35, 0, 7); c.fill(); }
    if (t === 8) { c.strokeStyle = 'rgba(240,215,150,.9)'; c.lineWidth = r * .14; c.beginPath(); c.ellipse(0, 0, r * 1.45, r * .42, -.35, Math.PI, 0); c.stroke(); }
    const g = c.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r); g.addColorStop(0, '#ffffffb0'); g.addColorStop(.28, PL[t][2]); g.addColorStop(1, '#00000070'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
    c.save(); c.beginPath(); c.arc(0, 0, r, 0, 7); c.clip();
    if (t === 5) { c.fillStyle = '#3fae5a'; [[-.35, -.2, .35], [.3, .25, .3], [.1, -.55, .2]].forEach(([u, v, s]) => { c.beginPath(); c.ellipse(u * r, v * r, s * r, s * r * .7, .6, 0, 7); c.fill(); }); }
    if (t === 9) { c.fillStyle = 'rgba(140,80,40,.35)'; for (const v of [-.55, -.2, .15, .5]) c.fillRect(-r, v * r, 2 * r, r * .12); c.fillStyle = '#c0553a'; c.beginPath(); c.ellipse(r * .35, r * .3, r * .2, r * .11, 0, 0, 7); c.fill(); }
    if (t === 8 || t === 4) { c.fillStyle = 'rgba(150,110,50,.25)'; for (const v of [-.4, 0, .4]) c.fillRect(-r, v * r, 2 * r, r * .1); }
    if (t <= 3) { c.fillStyle = 'rgba(0,0,0,.16)'; [[.35, -.3, .16], [-.4, .35, .12], [.25, .45, .1]].forEach(([u, v, s]) => { c.beginPath(); c.arc(u * r, v * r, s * r, 0, 7); c.fill(); }); }
    if (t === 6) { c.fillStyle = 'rgba(10,20,80,.45)'; c.beginPath(); c.ellipse(-r * .3, r * .35, r * .2, r * .12, 0, 0, 7); c.fill(); }
    c.restore();
    if (t === 8) { c.strokeStyle = 'rgba(240,215,150,.95)'; c.lineWidth = r * .14; c.beginPath(); c.ellipse(0, 0, r * 1.45, r * .42, -.35, 0, Math.PI); c.stroke(); }
    // a happy face
    const e = Math.max(1.5, r * .09); c.fillStyle = '#1a1530'; c.beginPath(); c.arc(-r * .28, -r * .05, e, 0, 7); c.arc(r * .28, -r * .05, e, 0, 7); c.fill();
    c.strokeStyle = '#1a1530'; c.lineWidth = Math.max(1.2, r * .07); c.lineCap = 'round'; c.beginPath(); c.arc(0, r * .12, r * .22, .2 * Math.PI, .8 * Math.PI); c.stroke();
    c.fillStyle = 'rgba(255,120,150,.35)'; c.beginPath(); c.arc(-r * .45, r * .18, r * .1, 0, 7); c.arc(r * .45, r * .18, r * .1, 0, 7); c.fill();
    c.restore();
  }
  function add(t, x, y, vy = 0) { const r = rOf(t); B.push({ t, x, y, vx: 0, vy, r, m: r * r, age: 0 }); }
  function merge(a, b) {
    const t = a.t; B.splice(B.indexOf(a), 1); B.splice(B.indexOf(b), 1);
    const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
    score += PTS[t + 1] ?? 100; api.boom(bits, x, y, t + 1 < 11 ? PL[t + 1][2] : '#ffe08a', 18);
    if (t < 10) { add(t + 1, x, y, -60); navigator.vibrate?.(10); if (t + 1 > made) { made = t + 1; if (made >= 7) { SS.coins?.add(1, T(`you made ${PL[made][0]}!`, `tu as fait ${PL[made][1]} !`)); api.boom(bits, x, y, '#ffe08a', 40); } } }
    else { score += 200; api.boom(bits, x, y, '#ffcc2e', 60); }
  }
  return {
    id: 'merge', e: '🌞', en: 'Planet Merge', fr: 'Fusion des planètes', age: 'all', kind: 'canvas',
    descEn: 'Drop planets and merge two of the same into a bigger one, from tiny Pluto all the way to the Sun!', descFr: 'Lâche des planètes et fusionne deux pareilles en une plus grosse, de la petite Pluton jusqu\'au Soleil !',
    howEn: 'Two the same merge into a bigger one. Don\'t fill up to the line!', howFr: 'Deux pareilles en font une plus grosse. Ne dépasse pas la ligne !',
    reset(a) { widthK = 1; nd = 0; sameN = 0; lastX = -999; msg = ''; msgT = 0; best = getTop('merge')[0]?.s || 0; geo(a); W0 = R0 - L0; B = []; queue = [pickT(), pickT(), pickT()]; cur = pickT(); aimX = a.W / 2; cool = 0; score = 0; bits = []; st = a.stars(70); goal = Math.min(10, 3 + a.L); made = 0; snap = null; dangerT = 0; lastDrop = 0; won = 0; },
    resize(a) { geo(a); },
    helpers: () => [[T('🧹 Sweep small planets', '🧹 Balayer les petites'), 2, () => { B = B.filter(b => b.t > 1); }], [T('↩️ Undo last drop', '↩️ Annuler'), 1, () => { if (snap) { B = snap.B.map(b => ({ ...b })); cur = snap.cur; queue = [...snap.queue]; score = snap.score; snap = null; } }]],
    revive() { B.sort((x, y) => x.y - y.y); B.splice(0, 6); dangerT = 0; },
    pointer(type, x) { if (type !== 'up') aimX = x; if (type === 'up' && cool <= 0) this.drop(); },
    key(type, k) { if (type !== 'down') return; if (k === 'ArrowLeft') aimX -= 20; if (k === 'ArrowRight') aimX += 20; if (k === ' ' || k === 'ArrowDown') this.drop(); },
    drop() {
      if (cool > 0) return; const r = rOf(cur), x = Math.max(L0 + r, Math.min(R0 - r, aimX));
      snap = { B: B.map(b => ({ ...b })), cur, queue: [...queue], score };
      add(cur, x, TOP - r - 4, 80); cur = queue.shift(); queue.push(pickT()); cool = .45; lastDrop = 0; nd++;
      sameN = Math.abs(x - lastX) < W0 * .07 ? sameN + 1 : 0; lastX = x;
      if (sameN >= 2) { sameN = 0; setTimeout(() => rock(x), 350); msg = T('🪨 Space rock! Move around!', '🪨 Rocher ! Change de place !'); msgT = 2; }
      else if (nd % 14 === 0) { setTimeout(() => rock(L0 + W0 * (.15 + Math.random() * .7) * widthK), 300); msg = T('🪨 A space rock is coming!', '🪨 Un rocher arrive !'); msgT = 2; }
      const nk = Math.max(.8, 1 - nd * .0025); if (nk < widthK - .004) { widthK = nk; geo(api); }
    },
    step(dt) {
      const a = api; cool -= dt; lastDrop += dt;
      const g = 1500 * (a.H / 800);
      for (let s = 0; s < 4; s++) {
        const h = dt / 4;
        for (const b of B) { b.vy += g * h; b.x += b.vx * h; b.y += b.vy * h; b.vx *= .999; b.age += h;
          if (b.x - b.r < L0) { b.x = L0 + b.r; b.vx = Math.abs(b.vx) * .25; } if (b.x + b.r > R0) { b.x = R0 - b.r; b.vx = -Math.abs(b.vx) * .25; }
          if (b.y + b.r > BOT) { b.y = BOT - b.r; b.vy = -Math.abs(b.vy) * .15; b.vx *= .9; } }
        for (let it = 0; it < 2; it++) for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
          const p = B[i], q = B[j]; if (!p || !q) continue; const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || .01, o = p.r + q.r - d;
          if (o <= 0) continue;
          if (p.t === q.t && !p.rock) { merge(p, q); i = B.length; break; }
          const nx = dx / d, ny = dy / d, tm = p.m + q.m; p.x -= nx * o * q.m / tm; p.y -= ny * o * q.m / tm; q.x += nx * o * p.m / tm; q.y += ny * o * p.m / tm;
          const rv = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny; if (rv < 0) { const jv = -(1.1) * rv / (1 / p.m + 1 / q.m); p.vx -= jv * nx / p.m; p.vy -= jv * ny / p.m; q.vx += jv * nx / q.m; q.vy += jv * ny / q.m; }
        }
        // keep everything inside the box after the pushes (a squeezed small planet could slip through the floor)
        for (const b of B) { if (b.x - b.r < L0) b.x = L0 + b.r; if (b.x + b.r > R0) b.x = R0 - b.r; if (b.y + b.r > BOT) { b.y = BOT - b.r; if (b.vy > 0) b.vy = 0; } }
      }
      for (let i = B.length - 1; i >= 0; i--) if (B[i].rock && B[i].age > 20) { a.boom(bits, B[i].x, B[i].y, '#a08a78', 16); B.splice(i, 1); }
      msgT = Math.max(0, msgT - dt);
      const danger = B.some(b => b.age > 1.2 && b.y - b.r < TOP && Math.abs(b.vy) < 120);
      dangerT = danger ? dangerT + dt : Math.max(0, dangerT - dt * 2);
      if (dangerT > 2.2) return a.over(score, T(`Your biggest: ${PL[made][0]}.`, `Ta plus grosse : ${PL[made][1]}.`));
      a.hud(`⭐ ${score} · 🏆 ${Math.max(best, score)}`);
    },
    draw() {
      const a = api, c = a.ctx; a.drawStars(st);
      c.fillStyle = 'rgba(20,26,80,.55)'; c.fillRect(L0, TOP - 10, R0 - L0, BOT - TOP + 10);
      c.strokeStyle = '#7c96ff'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(L0 - 3, TOP - 40); c.lineTo(L0 - 3, BOT + 3); c.lineTo(R0 + 3, BOT + 3); c.lineTo(R0 + 3, TOP - 40); c.stroke();
      c.setLineDash([12, 10]); c.strokeStyle = dangerT > 0 ? `rgba(255,90,90,${.5 + .5 * Math.sin(performance.now() / 90)})` : 'rgba(255,138,101,.8)'; c.lineWidth = 3; c.beginPath(); c.moveTo(L0, TOP); c.lineTo(R0, TOP); c.stroke(); c.setLineDash([]);
      const r = rOf(cur), x = Math.max(L0 + r, Math.min(R0 - r, aimX));
      c.fillStyle = 'rgba(255,255,255,.35)'; for (let y = TOP + 14; y < BOT; y += 22) { c.beginPath(); c.arc(x, y, 2.5, 0, 7); c.fill(); }
      drawP(c, x, TOP - r - 6, r, cur, cool > 0 ? .45 : 1);
      for (const b of B) b.rock ? drawRock(c, b) : drawP(c, b.x, b.y, b.r, b.t);
      if (msgT > 0) { c.globalAlpha = Math.min(1, msgT); a.text(msg, a.W / 2, TOP + 40, 17, '#ffe08a', 'center', 800); c.globalAlpha = 1; }
      a.drawBits(bits, 1 / 60);
      // next planets
      // on the left, under the score, so the helper buttons on the right never cover it
      c.fillStyle = 'rgba(255,255,255,.1)'; c.beginPath(); c.roundRect ? c.roundRect(10, 60, 150, 40, 20) : c.rect(10, 60, 150, 40); c.fill();
      a.text(T('NEXT', 'APRÈS'), 24, 85, 11, '#aab3e0', 'left', 800);
      queue.forEach((t, i) => drawP(c, 80 + i * 30, 80, 12, t));
      // goal and the size chain at the bottom
      a.text(`⭐ ${score}`, 14, 30, 20, '#fff', 'left', 800); a.text(`${T('ALL TIME', 'RECORD')} 🏆 ${Math.max(best, score)}`, 14, 50, 12, '#7dffa0', 'left', 800);
      const n = 11, cw = (a.W - 20) / n; for (let t = 0; t < n; t++) { const rr = Math.min(cw * .42, 6 + t * 1.3); drawP(c, 10 + cw * (t + .5), a.H - 34, rr, t, t <= made ? 1 : .35); if (t === made) { c.strokeStyle = '#ffe08a'; c.lineWidth = 2; c.beginPath(); c.arc(10 + cw * (t + .5), a.H - 34, rr + 4, 0, 7); c.stroke(); } }
    },
  };
})());

// ---------- 🔤 Space Word (guess the space word, any length) ----------
GAMES.push((() => {
  // [word, clue] — French words are written without accents on the grid
  const EN = [['MARS', 'The red planet'], ['MOON', 'It goes around the Earth'], ['STAR', 'A giant ball of glowing gas'], ['COMET', 'An icy visitor with a long tail'], ['ORBIT', 'The path around a planet or a star'], ['VENUS', 'The hottest planet'], ['EARTH', 'Our home planet'], ['PLUTO', 'A dwarf planet far, far away'], ['TITAN', 'Saturn\'s biggest moon'], ['CERES', 'The dwarf planet in the asteroid belt'],
    ['SATURN', 'The planet with the brightest rings'], ['GALAXY', 'Billions of stars together'], ['ROCKET', 'It launches astronauts into space'], ['NEBULA', 'A cloud where stars are born'], ['METEOR', 'A shooting star'], ['CRATER', 'A hole made by a space rock'], ['COSMOS', 'Another word for the Universe'], ['EUROPA', 'Jupiter\'s icy moon with a hidden ocean'], ['APOLLO', 'The missions that landed on the Moon'], ['HUBBLE', 'A famous space telescope'],
    ['ECLIPSE', 'When the Moon hides the Sun'], ['JUPITER', 'The biggest planet'], ['MERCURY', 'The closest planet to the Sun'], ['NEPTUNE', 'The farthest planet from the Sun'], ['GRAVITY', 'The force that keeps you on the ground'], ['ASTEROID', 'A rocky body going around the Sun'], ['SPACESHIP', 'A vehicle that travels in space'], ['TELESCOPE', 'It makes faraway things look close'], ['ASTRONAUT', 'A person who travels into space'], ['SATELLITE', 'A machine going around the Earth'], ['ANDROMEDA', 'The nearest big galaxy']];
  const FR = [['MARS', 'La planète rouge'], ['LUNE', 'Elle tourne autour de la Terre'], ['TERRE', 'Notre planète'], ['VENUS', 'La planète la plus chaude'], ['TITAN', 'La plus grosse lune de Saturne'], ['COSMOS', 'Un autre mot pour l\'Univers'], ['ETOILE', 'Une énorme boule de gaz qui brille'], ['COMETE', 'Une visiteuse glacée avec une longue queue'], ['ORBITE', 'Le chemin autour d\'une planète'], ['FUSEE', 'Elle emmène les astronautes dans l\'espace'],
    ['PLUTON', 'Une planète naine très lointaine'], ['SOLEIL', 'L\'étoile de notre Système solaire'], ['EUROPE', 'La lune glacée de Jupiter'], ['APOLLO', 'Les missions qui ont marché sur la Lune'], ['HUBBLE', 'Un célèbre télescope spatial'], ['SATURNE', 'La planète aux plus beaux anneaux'], ['GALAXIE', 'Des milliards d\'étoiles ensemble'], ['METEORE', 'Une étoile filante'], ['CRATERE', 'Un trou fait par un caillou de l\'espace'], ['ECLIPSE', 'Quand la Lune cache le Soleil'],
    ['JUPITER', 'La plus grosse planète'], ['MERCURE', 'La planète la plus proche du Soleil'], ['NEPTUNE', 'La planète la plus loin du Soleil'], ['GRAVITE', 'La force qui te garde au sol'], ['NEBULEUSE', 'Un nuage où naissent les étoiles'], ['ASTEROIDE', 'Un gros caillou qui tourne autour du Soleil'], ['TELESCOPE', 'Il fait voir de près ce qui est loin'], ['SATELLITE', 'Une machine qui tourne autour de la Terre'], ['ANDROMEDE', 'La grande galaxie la plus proche'], ['ASTRONAUTE', 'Une personne qui voyage dans l\'espace']];
  const KB = { en: ['QWERTYUIOP', 'ASDFGHJKL', '⌫ZXCVBNM↵'], fr: ['AZERTYUIOP', 'QSDFGHJKLM', '⌫WXCVBN↵'] };
  let word, clue, rows, cur, state, keys, showClue, revealed, done, a0;
  const sKey = 'ms_word_streak', bKey = 'ms_word_best';
  function score(g) { const res = Array(g.length).fill(0), w = word.split(''); g.split('').forEach((c, i) => { if (c === w[i]) { res[i] = 2; w[i] = null; } }); g.split('').forEach((c, i) => { if (!res[i]) { const k = w.indexOf(c); if (k >= 0) { res[i] = 1; w[k] = null; } } }); return res; }
  return {
    id: 'word', e: '🔤', en: 'Space Word', fr: 'Mot de l\'espace', age: 'all', kind: 'html', levels: true,
    descEn: 'Guess the space word in 6 tries. Short words and long words!', descFr: 'Trouve le mot de l\'espace en 6 essais. Des mots courts et des longs !',
    howEn: 'Find the space word in 6 tries. 🟩 right place · 🟨 wrong place.', howFr: 'Trouve le mot en 6 essais. 🟩 bonne place · 🟨 mauvaise place.',
    run(a) {
      a0 = a;
      if (!document.getElementById('wordCss')) { const s = document.createElement('style'); s.id = 'wordCss'; s.textContent = `.wdTop{display:flex;gap:8px;justify-content:center;margin:0 0 8px}.wdTop span{background:rgba(0,0,0,.3);border-radius:12px;padding:5px 12px;text-align:center;font:800 11px 'Space Grotesk',sans-serif;letter-spacing:.05em;color:#c9d0f5}.wdTop b{display:block;font-size:20px;color:#ffe08a}.wdTop b.g{color:#7dffa0}.wdClue{text-align:center;font:600 15px 'Space Grotesk',sans-serif;color:#dde3ff;min-height:1.3em;margin:0 0 10px;max-width:480px}.wdGrid{display:flex;flex-direction:column;gap:6px;align-items:center}.wdRow{display:flex;gap:6px}.wdT{width:var(--t);height:var(--t);border-radius:10px;background:rgba(255,255,255,.92);color:#1a1530;display:flex;align-items:center;justify-content:center;font:800 calc(var(--t) * .55) 'Space Grotesk',sans-serif}.wdT.f{background:#fff;box-shadow:0 0 0 3px #ffd66b;animation:wdPop .12s}.wdT.x{background:#555a6a;color:#fff}.wdT.y{background:#ffbf2e;color:#fff}.wdT.g{background:#33b84a;color:#fff}.wdRow.sh{animation:gzShake .35s}.wdT.flip{animation:wdFlip .4s both}@keyframes wdPop{50%{transform:scale(1.12)}}@keyframes wdFlip{0%{transform:rotateX(90deg)}100%{transform:none}}.wdKb{display:flex;flex-direction:column;gap:6px;align-items:center;width:100%;max-width:520px;margin-top:auto;padding-top:12px}.wdKr{display:flex;gap:5px;width:100%;justify-content:center}.wdK{flex:1;max-width:44px;height:52px;border:0;border-radius:8px;background:#e9dccb;color:#1a1530;font:800 18px 'Space Grotesk',sans-serif;cursor:pointer;padding:0;touch-action:manipulation}.wdK.w{flex:1.6;max-width:66px;font-size:17px}.wdK.x{background:#555a6a;color:#c9ccd6}.wdK.y{background:#ffbf2e;color:#fff}.wdK.g{background:#33b84a;color:#fff}.wdHelp{display:flex;gap:10px;justify-content:center;margin:10px 0 0}`; document.head.append(s); }
      const list = fr() ? FR : EN, L = a.L, maxLen = L <= 3 ? 5 : L <= 6 ? 6 : L <= 9 ? 7 : 10, minLen = L >= 10 ? 7 : 4;
      const pool = list.filter(([w]) => w.length <= maxLen && w.length >= minLen); const used = JSON.parse(store.get('ms_word_used') || '[]');
      let pickW = pool.filter(([w]) => !used.includes(w)); if (!pickW.length) { store.set('ms_word_used', '[]'); pickW = pool; }
      [word, clue] = pick(pickW); store.set('ms_word_used', JSON.stringify([...used, word].slice(-40)));
      rows = []; cur = ''; keys = {}; showClue = L < 7; revealed = new Set(); done = false; this.draw(a);
    },
    draw(a) {
      const n = word.length, t = Math.min(58, Math.floor((Math.min(a.el.clientWidth || innerWidth, 520) - 30 - 6 * (n - 1)) / n)), streak = +store.get(sKey) || 0, best = +store.get(bKey) || 0, kb = KB[fr() ? 'fr' : 'en'];
      a.hud(`${T('Level', 'Niveau')} ${a.L} · ${n} ${T('letters', 'lettres')}`);
      const tile = (ch, cls, k) => `<span class="wdT ${cls}" ${cls && cls !== 'f' ? `style="animation-delay:${k * .08}s"` : ''}>${ch || ''}</span>`;
      let grid = '';
      for (let r = 0; r < 6; r++) {
        if (r < rows.length) { const [g, res] = rows[r]; grid += `<div class="wdRow">${g.split('').map((c, k) => tile(c, ['x flip', 'y flip', 'g flip'][res[k]], k)).join('')}</div>`; }
        else if (r === rows.length && !done) grid += `<div class="wdRow" data-cur>${[...Array(n)].map((_, k) => tile(cur[k] || (revealed.has(k) ? '' : ''), cur[k] ? 'f' : '', k)).join('')}</div>`;
        else grid += `<div class="wdRow">${[...Array(n)].map(() => tile('', '', 0)).join('')}</div>`;
      }
      a.el.innerHTML = `<div class="wdTop"><span>${T('STREAK', 'SÉRIE')}<b>${streak}</b></span><span>${T('BEST', 'RECORD')}<b class="g">${best}</b></span></div>
        <p class="wdClue">${showClue ? '💬 ' + clue : `<button type="button" class="gzB ghost" data-a="clue" style="margin:0">💬 ${T('Show the clue', 'Voir l\'indice')} · 🪙1</button>`}</p>
        <div class="wdGrid" style="--t:${t}px">${grid}</div>
        <div class="wdHelp"><button type="button" class="gzB ghost" data-a="letter" style="margin:0">💡 ${T('Reveal a letter', 'Montrer une lettre')} · 🪙1</button></div>
        <div class="wdKb">${kb.map(r => `<div class="wdKr">${r.split('').map(k => `<button type="button" class="wdK ${k === '⌫' || k === '↵' ? 'w' : ''} ${keys[k] != null ? ['x', 'y', 'g'][keys[k]] : ''}" data-k="${k}">${k === '↵' ? T('OK', 'OK') : k}</button>`).join('')}</div>`).join('')}</div>`;
      a.el.querySelectorAll('.wdK').forEach(b => b.onclick = () => this.press(b.dataset.k));
      const cb = a.el.querySelector('[data-a=clue]'); if (cb) cb.onclick = () => { if (SS.coins?.spend(1, '💬')) { showClue = true; this.draw(a); } };
      a.el.querySelector('[data-a=letter]').onclick = () => {
        const known = new Set(); rows.forEach(([g, res]) => res.forEach((v, k) => v === 2 && known.add(k)));
        const k = [...Array(n).keys()].find(i => !known.has(i) && cur[i] !== word[i]); if (k == null) return;
        if (!SS.coins?.spend(1, '💡')) return;
        cur = word.slice(0, k + 1);   // the first letter you haven't found yet appears in place (with the ones before it)
        revealed.add(k); this.draw(a);
      };
    },
    key(type, k) { if (type !== 'down') return; if (k === 'Enter') this.press('↵'); else if (k === 'Backspace') this.press('⌫'); else if (/^[a-z]$/i.test(k)) this.press(k.toUpperCase()); },
    press(k) {
      const a = a0; if (done) return;
      if (k === '⌫') cur = cur.slice(0, -1);
      else if (k === '↵') {
        if (cur.length < word.length) { const r = a.el.querySelector('[data-cur]'); r?.classList.remove('sh'); void r?.offsetWidth; r?.classList.add('sh'); return; }
        const res = score(cur); rows.push([cur, res]); cur.split('').forEach((c, i) => keys[c] = Math.max(keys[c] ?? -1, res[i])); cur = ''; navigator.vibrate?.(10);
        const win = res.every(v => v === 2);
        if (win || rows.length >= 6) { done = true; this.draw(a);
          setTimeout(() => { if (win) { const s = (+store.get(sKey) || 0) + 1; store.set(sKey, s); if (s > (+store.get(bKey) || 0)) store.set(bKey, s); a.win(120 - rows.length * 15 + word.length * 5, `✅ ${word} · ${clue}`); }
            else { store.set(sKey, 0); a.over(0, T(`The word was ${word}.`, `Le mot était ${word}.`)); } }, word.length * 80 + 500); return; }
      } else if (cur.length < word.length) cur += k;
      this.draw(a);
    },
  };
})());

// =====================================================================
// The hub: Game Zone Galaxy
// =====================================================================
const OLD = [
  { id: 'battle', e: '👾', en: 'Space battle', fr: 'Bataille spatiale', age: 'all', descEn: 'Zap asteroids and UFOs, level up and get into the top 5.', descFr: 'Détruis les astéroïdes et les OVNI, monte de niveau et entre dans le top 5.', open: () => SS.battle?.open() },
  { id: 'memory', e: '🃏', en: 'Space memory', fr: 'Mémoire de l\'espace', age: 'kids', descEn: 'Find the 8 pairs of cards and learn a fact with each one.', descFr: 'Trouve les 8 paires de cartes et apprends une info avec chacune.', open: () => SS.games?.memory(), bestLabel: n => `${n} ${T('moves', 'coups')}` },
  { id: 'lander', e: '🌙', en: 'Moon lander', fr: 'Atterrisseur lunaire', age: 'all', descEn: 'Land softly on the Moon, Mars, Titan… each with its real gravity.', descFr: 'Pose-toi doucement sur la Lune, Mars, Titan… chacun avec sa vraie gravité.', open: () => SS.games?.lander() },
];
const KEEP = ['merge', 'sort', 'word', 'battle', 'blocks', 'cards', 'brain'];   // fewer, harder games (Galaxy Match adds itself first)
const ALL = [...OLD, ...GAMES].filter(g => KEEP.includes(g.id)).sort((a, b) => KEEP.indexOf(a.id) - KEEP.indexOf(b.id));
const NEW = new Set(['merge', 'sort', 'word']);
const HUB = document.createElement('div'); HUB.id = 'gz'; HUB.setAttribute('role', 'dialog'); HUB.setAttribute('aria-modal', 'true');
HUB.innerHTML = `<div class="gzTop"><h3></h3><span class="chipSlot"></span><button type="button" data-a="close">✕</button></div><div class="gzScroll"><p class="gzIntro"></p><div class="gpSlot"></div><div class="chips"></div><div class="gzGrid"></div></div>`;
document.body.append(HUB);
if (SS.energy) HUB.querySelector('.chipSlot').append(SS.energy.chip());
if (SS.coins) HUB.querySelector('.chipSlot').append(SS.coins.chip());
if (SS.pg) HUB.querySelector('.gpSlot').append(SS.pg.banner());
let filter = 'all';
const AGE = { kids: ['🧒', 'Kids', 'Enfants', 'k'], all: ['🌍', 'All ages', 'Tous âges', ''], adult: ['🧑', 'Teens & adults', 'Ados & adultes', 'a'] };
function renderHub() {
  HUB.querySelector('h3').textContent = T('⭐ Game Zone Galaxy', '⭐ Zone de jeux Galaxie');
  HUB.querySelector('[data-a=close]').setAttribute('aria-label', T('Close', 'Fermer'));
  HUB.querySelector('.gzIntro').innerHTML = T(`${ALL.length} free space games. 📴 They all work offline. Beat your best score, then 📣 challenge a friend with a link!`, `${ALL.length} jeux spatiaux gratuits. 📴 Ils marchent tous sans internet. Bats ton record, puis 📣 défie un ami avec un lien !`);
  // only show filters that change the list (today every game is for all ages and 1 player, so none show)
  const fl = k => ALL.filter(g => k === 'all' || (k === 'two' ? g.players === 2 : k === 'kids' ? (g.age === 'kids' || g.age === 'all') : (g.age === 'adult' || g.age === 'all')));
  const chips = [['all', T('All', 'Tous')], ['kids', T('🧒 Kids', '🧒 Enfants')], ['adult', T('🧑 Teens & adults', '🧑 Ados & adultes')], ['two', T('👥 2 players', '👥 2 joueurs')]]
    .filter(([k]) => k === 'all' || (fl(k).length && fl(k).length < ALL.length));
  if (chips.length < 2) filter = 'all';
  HUB.querySelector('.chips').style.display = chips.length < 2 ? 'none' : '';
  HUB.querySelector('.chips').innerHTML = chips.map(([k, l]) => `<button type="button" data-f="${k}" class="${k === filter ? 'on' : ''}">${l}</button>`).join('');
  HUB.querySelectorAll('.chips button').forEach(b => b.onclick = () => { filter = b.dataset.f; renderHub(); });
  const list = ALL.filter(g => filter === 'all' || (filter === 'two' ? g.players === 2 : filter === 'kids' ? (g.age === 'kids' || g.age === 'all') : (g.age === 'adult' || g.age === 'all')));
  HUB.querySelector('.gzGrid').innerHTML = list.map(g => {
    const a = AGE[g.age], best = bestOf(g.id);
    return `<button type="button" class="gzCard" data-id="${g.id}">${NEW.has(g.id) || g.featured ? `<span class="gzNew">${T('NEW', 'NOUVEAU')}</span>` : ''}<span class="e">${g.e}</span><b>${T(g.en, g.fr)}</b><p>${T(g.descEn, g.descFr)}</p><span class="tags">${g.featured ? `<span style="background:#ffd66b;color:#1a1530">⭐ ${T('Top pick', 'Coup de cœur')}</span>` : ''}<span class="${a[3]}">${a[0]} ${T(a[1], a[2])}</span>${g.players === 2 ? `<span class="p">👥 ${T('1–2 players', '1–2 joueurs')}</span>` : ''}<span>📴</span></span>${best ? `<span class="best">🏆 ${g.bestLabel ? g.bestLabel(best) : ['blocks', 'brain', 'cards', 'battle', 'word'].includes(g.id) ? `${T('Level', 'Niveau')} ${best}` : best}</span>` : ''}</button>`;
  }).join('');
  HUB.querySelectorAll('.gzCard').forEach(b => b.onclick = () => launch(b.dataset.id));
}
function launch(id, opts) {
  const g = ALL.find(x => x.id === id) || [...OLD, ...GAMES].find(x => x.id === id); if (!g) return;   // links to games no longer in the hub still open
  if (g.open) { hideHub(); g.open(); return; }
  openGame(g, opts);
}
function showHub() { $('sheet')?.classList.remove('open'); renderHub(); HUB.classList.add('on'); document.body.classList.add('gzOn'); }
function hideHub() { HUB.classList.remove('on'); if (!P.classList.contains('on')) document.body.classList.remove('gzOn'); }
HUB.querySelector('[data-a=close]').onclick = hideHub;
SS.arcade = { open: showHub, play: launch, games: ALL, label: () => lab() };

// ---------- Entry in Play: a big gold banner, separate from the other tiles ----------
const entry = document.createElement('button'); entry.type = 'button'; entry.id = 'arcadeBtn'; entry.className = 'gzEntry';
const lab = () => { const hd = $('gzHead'); if (hd) hd.textContent = T('⭐ GAME ZONE', '⭐ ZONE DE JEUX'); entry.innerHTML = `<span class="e">🎮</span><span>${T('Game Zone Galaxy', 'Zone de jeux Galaxie')}<small>⭐ ${ALL.length} ${T('games · all ages · offline', 'jeux · tous âges · hors ligne')}</small></span><span class="go">›</span>`; };
lab(); entry.onclick = showHub;
($('questBtn') || $('factBtn'))?.before(entry);
{ const prev = SS.setLang; if (prev) SS.setLang = (...a) => { const r = prev(...a); lab(); if (HUB.classList.contains('on')) renderHub(); if (P.classList.contains('on') && cur) pTitle.textContent = `${cur.e} ${T(cur.en, cur.fr)}`; return r; }; }

// ---------- Links: ?open=games · ?open=game&g=snake&beat=12&by=Lea ----------
{ const q = new URLSearchParams(location.search), o = q.get('open');
  if (o === 'games' || o === 'arcade') setTimeout(showHub, 600);
  if (o === 'game' && q.get('g')) setTimeout(() => { const beat = +q.get('beat'); launch(q.get('g'), beat > 0 ? { chal: { beat, by: (q.get('by') || '').slice(0, 12) } } : {}); }, 700); }
