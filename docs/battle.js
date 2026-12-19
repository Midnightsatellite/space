// =====================================================================
// 🚀 Space battle / Bataille spatiale
// A small arcade game: steer the rocket left and right, the lasers fire by themselves,
// zap asteroids (1 ⭐) and UFOs (2 hits, 3 ⭐). 3 lives, a new level every 10 stars.
// Top 5 scores with names, saved in this browser only (same list as the landing page game).
// Opens from Play → "Space battle". Link: ?open=battle
// =====================================================================
const SS = window.SS;
const $ = id => document.getElementById(id);
const fr = () => SS.lang === 'fr';
const T = (en, f) => (fr() ? f : en);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };

// ---------- Look ----------
const css = document.createElement('style');
css.textContent = `
#battle{position:fixed;inset:0;z-index:4000;display:none;flex-direction:column;background:radial-gradient(ellipse at 30% 20%,#1c2a6b 0%,#0b1030 55%,#05071a 100%);color:#fff;font-family:'Space Grotesk',system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none}
#battle.on{display:flex}
#battle .bTop{display:flex;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top)) 14px 8px}
#battle .bTop h3{margin:0;flex:1;font-size:17px;color:#ffe08a}
#battle .bTop .sc{font-size:13px;color:#ffe08a;text-align:right}
#battle .bTop button{flex:none;width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;font-size:18px;cursor:pointer}
#battle .bPlay{position:relative;flex:1;min-height:0}
#battle canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#battle .bHint{position:absolute;left:0;right:0;bottom:calc(12px + env(safe-area-inset-bottom));text-align:center;font-size:13px;color:#aab3e0;pointer-events:none;transition:opacity .6s}
#battle .bOver{position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:rgba(5,7,26,.78);padding:16px}
#battle .bOver.on{display:flex}
#battle .bCard{width:100%;max-width:320px;text-align:center;font-size:15px}
#battle .bCard h4{margin:0 0 10px;font-size:26px;color:#ffe08a}
#battle .bCard form{display:flex;gap:6px;margin:8px 0 12px}
#battle .bCard input{flex:1;min-width:0;font-size:16px;padding:10px 12px;border-radius:12px;border:1px solid #ffe08a;background:#0b1030;color:#fff}
#battle .bCard button{font:700 15px 'Space Grotesk',system-ui,sans-serif;padding:10px 16px;border-radius:999px;border:0;background:#ffd66b;color:#1a1530;cursor:pointer}
#battle .bCard ol{margin:8px auto 14px;padding:0;list-style:none;text-align:left;max-width:240px}
#battle .bCard li{display:flex;justify-content:space-between;padding:4px 10px;border-radius:8px}
#battle .bCard li.me{background:rgba(255,214,107,.2)}
#battle .bCard small{display:block;color:#aab3e0;font-size:12px;margin-top:8px}
body.battle #sheet,body.battle #tabbar{visibility:hidden}
`;
document.head.append(css);

const box = document.createElement('div'); box.id = 'battle'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
box.innerHTML = `<div class="bTop"><h3></h3><span class="sc"></span><button type="button" data-a="close">✕</button></div>
<div class="bPlay"><canvas></canvas><div class="bHint"></div><div class="bOver"><div class="bCard"></div></div></div>`;
document.body.append(box);
const play = box.querySelector('.bPlay'), cv = box.querySelector('canvas'), ctx = cv.getContext('2d');
const sc = box.querySelector('.sc'), hint = box.querySelector('.bHint'), ov = box.querySelector('.bOver'), card = box.querySelector('.bCard');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Game state ----------
let W = 0, H = 0, run = false, t = 0, score = 0, lives = 3, lvl = 1, over = false, hurt = 0, human = false, raf = 0, revived = false;
const zaps = [];   // UFO lasers aimed at you
// Levels: reach the target score to pass. Each level starts faster, with more UFOs.
const LV = () => Math.max(1, +store.get('ms_lv_battle') || 1);
let L = 1, target = 18;
let top = []; try { top = JSON.parse(store.get('ms_battle_top') || '[]'); } catch { }
const S = { x: 0, tx: null }, shots = [], foes = [], fx = [], bg = [];
let neb = null, shakeT = 0, flash = 0, flashTxt = '', rockets = [];

function texts() {
  box.querySelector('h3').textContent = T('🚀 Space battle', '🚀 Bataille spatiale');
  box.querySelector('[data-a=close]').setAttribute('aria-label', T('Close', 'Fermer'));
  box.setAttribute('aria-label', T('Space battle game', 'Jeu de bataille spatiale'));
  hint.textContent = T('Slide your finger or move the mouse · lasers fire by themselves', 'Glisse le doigt ou bouge la souris · les lasers tirent tout seuls');
  hud();
}
function hud() {
  const b = top[0];
  sc.textContent = (lives > 0 ? '❤️'.repeat(lives) : '💥') + ' ⭐ ' + score + '/' + target + ' · ' + T('Level', 'Niveau') + ' ' + L + (b ? ' · 🏆 ' + b.n + ' ' + b.s : '');
}
function size() {
  const r = play.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
  W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
  bg.length = 0; for (let i = 0; i < Math.round(W * H / 700); i++) bg.push({ x: Math.random() * W, y: Math.random() * H, s: Math.random() * 1.5 + .3, v: Math.random() * 1.2 + .3 });
  // a colourful nebula and a far planet, drawn once, scrolling slowly behind the stars
  neb = document.createElement('canvas'); neb.width = Math.ceil(W); neb.height = Math.ceil(H * 2); const n = neb.getContext('2d');
  const blob = (x, y, r, c) => { const g = n.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); n.fillStyle = g; n.fillRect(x - r, y - r, r * 2, r * 2); };
  for (let k = 0; k < 2; k++) { const o = k * H;
    blob(W * .2, o + H * .25, W * .7, 'rgba(150,60,220,.32)'); blob(W * .85, o + H * .55, W * .65, 'rgba(255,70,160,.22)'); blob(W * .4, o + H * .85, W * .6, 'rgba(40,190,230,.2)'); }
  const px = W * .8, py = H * .3, pr = Math.min(W, H) * .09, pg = n.createRadialGradient(px - pr * .35, py - pr * .35, pr * .1, px, py, pr);
  pg.addColorStop(0, '#ffcf9a'); pg.addColorStop(.6, '#c4643c'); pg.addColorStop(1, '#3b1630'); n.globalAlpha = .55; n.fillStyle = pg; n.beginPath(); n.arc(px, py, pr, 0, 7); n.fill();
  n.strokeStyle = 'rgba(255,220,170,.6)'; n.lineWidth = 2; n.beginPath(); n.ellipse(px, py, pr * 1.7, pr * .42, -.35, 0, 7); n.stroke(); n.globalAlpha = 1;
  n.drawImage(neb, 0, 0, W, H, 0, H, W, H);
  if (!S.x || S.x > W) S.x = W / 2;
}
function reset() { ov.classList.remove('on'); L = LV(); target = 10 + L * 8; score = 0; lives = 3; lvl = L; over = false; hurt = 0; revived = false; foes.length = 0; shots.length = 0; zaps.length = 0; S.tx = null; hud(); }

function aim(e) { const r = play.getBoundingClientRect(); if (!human && !over) { reset(); }   // the demo's points don't count: the level starts at the first touch
  S.tx = e.clientX - r.left; human = true; hint.style.opacity = 0; }
play.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) aim(e); });
play.addEventListener('pointerdown', e => { if (ov.classList.contains('on')) return; if (over) { reset(); return; } aim(e); });
addEventListener('keydown', e => {
  if (!box.classList.contains('on')) return;
  if (e.key === 'Escape') close();
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { human = true; S.tx = Math.max(16, Math.min(W - 16, (S.tx ?? S.x) + (e.key === 'ArrowLeft' ? -40 : 40))); }
});

function spawn() {
  const ufo = Math.random() < .3 + Math.min(.25, lvl * .03), r = ufo ? 17 : 11 + Math.random() * 13;
  foes.push({ ufo, r, x: r + Math.random() * (W - 2 * r), y: -r, vy: (ufo ? .9 : 1.15) + Math.random() * .7 + lvl * .25, vx: ufo ? (Math.random() < .5 ? -1 : 1) * (.8 + Math.random()) : (Math.random() - .5) * .6, hp: ufo ? 2 : 1, rot: Math.random() * 6, pts: [...Array(9)].map(() => .75 + Math.random() * .35) });
}
const FW = ['#ff5ab0', '#ffd66b', '#7cf7ff', '#7dffa0', '#b58cff', '#ff8a3d', '#ffffff'];
function boom(x, y, c, n, multi) { for (let k = 0; k < n; k++) { const a = Math.random() * 7, v = Math.random() * 3.4 + 1; fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 34 + Math.random() * 16, m: 50, c: multi ? FW[k % FW.length] : (Math.random() < .25 ? '#fff' : c), s: Math.random() * 2 + 1.6 }); }
  fx.push({ ring: 1, x, y, r: 4, l: 18, m: 18, c }); }
function firework(x, y) { const c = FW[Math.floor(Math.random() * FW.length)]; for (let k = 0; k < 46; k++) { const a = k / 46 * 6.283, v = 3 + Math.random() * 1.6; fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: .05, l: 55 + Math.random() * 20, m: 70, c: k % 5 ? c : '#fff', s: 2.2 }); } fx.push({ ring: 1, x, y, r: 6, l: 22, m: 22, c }); }
function show(n, txt) { flash = 70; flashTxt = txt; for (let k = 0; k < n; k++) setTimeout(() => rockets.push({ x: W * (.15 + Math.random() * .7), y: H, vy: -(7 + Math.random() * 3), ty: H * (.18 + Math.random() * .35) }), k * 220); }
function ship(x, y) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1.2, 1.2); if (hurt && t % 6 < 3) ctx.globalAlpha = .35;
  const f = 8 + Math.sin(t * .7) * 4; ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.moveTo(-5, 14); ctx.lineTo(0, 14 + f + 6); ctx.lineTo(5, 14); ctx.fill();
  ctx.fillStyle = '#d9574a'; ctx.beginPath(); ctx.moveTo(-6, 6); ctx.lineTo(-15, 16); ctx.lineTo(-6, 13); ctx.fill(); ctx.beginPath(); ctx.moveTo(6, 6); ctx.lineTo(15, 16); ctx.lineTo(6, 13); ctx.fill();
  ctx.fillStyle = '#f3f5ff'; ctx.beginPath(); ctx.moveTo(0, -20); ctx.quadraticCurveTo(9, -8, 7, 14); ctx.lineTo(-7, 14); ctx.quadraticCurveTo(-9, -8, 0, -20); ctx.fill();
  ctx.fillStyle = '#5aa8ff'; ctx.beginPath(); ctx.arc(0, -5, 3.8, 0, 7); ctx.fill(); ctx.restore();
}
function foe(o) {
  ctx.save(); ctx.translate(o.x, o.y);
  if (o.ufo) {
    ctx.fillStyle = '#9be7ff88'; ctx.beginPath(); ctx.ellipse(0, -4, 9, 9, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = o.hp > 1 ? '#8a7dff' : '#ff7ab6'; ctx.beginPath(); ctx.ellipse(0, 0, o.r, o.r * .38, 0, 0, 7); ctx.fill();
    for (let k = -1; k <= 1; k++) { ctx.fillStyle = (t >> 3) % 3 === k + 1 ? '#fff176' : '#ffffff88'; ctx.beginPath(); ctx.arc(k * 8, 1, 2, 0, 7); ctx.fill(); }
  } else {
    o.rot += .02; ctx.rotate(o.rot); ctx.fillStyle = '#8b7766'; ctx.beginPath();
    o.pts.forEach((m, k) => { const a = k / 9 * 6.283; ctx.lineTo(Math.cos(a) * o.r * m, Math.sin(a) * o.r * m); }); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6b5a4c'; ctx.beginPath(); ctx.arc(o.r * .3, -o.r * .2, o.r * .22, 0, 7); ctx.arc(-o.r * .3, o.r * .3, o.r * .15, 0, 7); ctx.fill();
  }
  ctx.restore();
}

// ---------- Challenge a friend: link opens Space battle ----------
async function shareScore() {
  const u = new URL(location.origin + '/space/games.html'); u.searchParams.set('open', 'battle'); if (fr()) u.searchParams.set('lang', 'fr'); u.searchParams.set('ref', 'share-battle');
  const text = T(`🚀 I scored ${score} in Space battle on Space Explorer. Can you beat me?`, `🚀 J'ai fait ${score} à Bataille spatiale sur Space Explorer. Tu peux me battre ?`);
  if (SS.shareCard) return SS.shareCard({ emoji: '⚔️', title: T('Space battle', 'Bataille spatiale'), big: String(score), line: T('Can you beat my score?', 'Tu peux battre mon score ?'), url: u.href, text, ev: 'game-battle' });
  try { if (navigator.share) { await navigator.share({ title: 'Space Explorer', text, url: u.href }); return; } } catch (e) { if (e?.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text + ' ' + u.href); alert(T('Link copied! Send it to a friend 📣', 'Lien copié ! Envoie-le à un ami 📣')); } catch { prompt(T('Copy this link:', 'Copie ce lien :'), u.href); }
}
// ---------- End of a game: name for the top 5 ----------
const qualifies = () => score > 0 && (top.length < 5 || score > top[top.length - 1].s);
const board = me => `<b>${T('🏆 Top pilots', '🏆 Meilleurs pilotes')}</b><ol>${top.map((r, i) => `<li${i === me ? ' class="me"' : ''}><span>${i + 1}. ${esc(r.n)}</span><span>⭐ ${r.s}</span></li>`).join('')}</ol>`;
function endCard(me) {
  ov.classList.add('on');
  let h = `<h4>${T('Game over!', 'Partie terminée !')} ⭐ ${score}</h4>`;
  if (me === undefined && qualifies()) {
    h += `<div>${T('🏆 New high score! Your name:', '🏆 Nouveau record ! Ton prénom :')}</div><form><input maxlength="12" autocomplete="off" placeholder="${T('Your name', 'Ton prénom')}" value="${esc(store.get('ms_battle_name') || '')}" aria-label="${T('Your name', 'Ton prénom')}"><button type="submit">${T('Save', 'Enregistrer')}</button></form>`;
  } else h += (top.length ? board(me) : '') + (!revived && SS.coins ? `<button type="button" data-a="revive">${T('❤️ Keep going · 🪙 3', '❤️ Continuer · 🪙 3')}</button> ` : '') + `<button type="button" data-a="again">${T('🚀 Play again', '🚀 Rejouer')}</button>` + (score > 0 ? ` <button type="button" data-a="share">${T('📣 Challenge a friend', '📣 Défier un ami')}</button>` : '');
  card.innerHTML = h + `<small>${T('Saved on this device only', 'Gardé seulement sur cet appareil')}</small>`;
  const f = card.querySelector('form');
  if (f) {
    const inp = f.querySelector('input'); setTimeout(() => inp.focus({ preventScroll: true }), 50);
    f.onsubmit = e => {
      e.preventDefault(); const n = (inp.value.trim() || '?').slice(0, 12); store.set('ms_battle_name', n);
      const rec = { n, s: score }; top.push(rec); top.sort((a, b) => b.s - a.s); top = top.slice(0, 5); store.set('ms_battle_top', JSON.stringify(top));
      hud(); endCard(top.indexOf(rec));
    };
  }
  const b = card.querySelector('[data-a=again]'); if (b) b.onclick = reset;
  const sh = card.querySelector('[data-a=share]'); if (sh) sh.onclick = shareScore;
  const rv = card.querySelector('[data-a=revive]'); if (rv) rv.onclick = () => { if (!SS.coins.spend(3, T('keep going', 'continuer'))) return; revived = true; ov.classList.remove('on'); over = false; lives = 1; hurt = 90; foes.length = 0; zaps.length = 0; hud(); };
}

function levelCard() {
  const first = L >= LV(); if (first) { store.set('ms_lv_battle', String(L + 1)); SS.coins?.add(L % 5 === 0 ? 3 : 1, T('level done!', 'niveau réussi !')); } SS.pg?.add(first ? 15 + L * 3 : 3);
  ov.classList.add('on');
  card.innerHTML = `<h4>🎉 ${T('Level', 'Niveau')} ${L} ${T('complete!', 'réussi !')}</h4><p>⭐ ${score} · ${'❤️'.repeat(Math.max(0, lives))}</p><button type="button" data-a="next">▶ ${T('Level', 'Niveau')} ${L + 1}</button>`;
  card.querySelector('[data-a=next]').onclick = () => { reset(); human = true; };
}

// ---------- Main loop ----------
function frame() { try { frameBody(); } catch (e) { console.warn('game frame', e); if (run) raf = requestAnimationFrame(frame); } }   // one bad frame never freezes the game
function frameBody() {
  t++; ctx.clearRect(0, 0, W, H); const sy = H - 90;
  ctx.save(); if (shakeT > 0) { shakeT--; ctx.translate((Math.random() - .5) * shakeT * .8, (Math.random() - .5) * shakeT * .8); }
  if (neb) { const oy = (t * .35) % H; ctx.drawImage(neb, 0, H - oy, W, H, 0, 0, W, H); }
  bg.forEach(b => { b.y += b.v * 1.4; if (b.y > H) { b.y = 0; b.x = Math.random() * W; } ctx.fillStyle = b.s > 1.4 ? '#ffffff' : b.s > .9 ? '#cfe2ff' : '#ffffff88'; ctx.fillRect(b.x, b.y, b.s, b.s * (1 + b.v * 2)); });
  if (!over) {
    if (!human) { let g = null; foes.forEach(o => { if (o.y > 0 && (!g || o.y > g.y)) g = o; }); S.tx = g ? g.x : W / 2 + Math.sin(t * .02) * W * .3; }   // demo until the player touches
    if (S.tx != null) S.x += (Math.max(18, Math.min(W - 18, S.tx)) - S.x) * .15;
    if (t % 12 === 0) shots.push({ x: S.x, y: sy - 24 });
    if (t % Math.max(14, 48 - lvl * 5) === 0) spawn();
    if (lvl >= 2) foes.forEach(o => { if (o.ufo && o.y > 20 && o.y < H * .6 && Math.random() < .006 + lvl * .002) { const dx = S.x - o.x, dy = (H - 90) - o.y, d = Math.hypot(dx, dy); zaps.push({ x: o.x, y: o.y + 6, vx: dx / d * 3.2, vy: dy / d * 3.2 }); } });
    if (score >= (lvl - L + 1) * 10) { lvl++; hud(); show(3, T('⚡ Faster!', '⚡ Plus vite !')); }
    if (human && score >= target) { over = true; boom(W / 2, H / 2, '#7dffa0', 60, true); show(9, T('🎉 Level complete!', '🎉 Niveau réussi !')); setTimeout(levelCard, 1900); }
  }
  for (let i = zaps.length - 1; i >= 0; i--) { const z = zaps[i]; z.x += z.vx; z.y += z.vy; ctx.fillStyle = '#ff5ab0'; ctx.beginPath(); ctx.arc(z.x, z.y, 4, 0, 7); ctx.fill(); if (z.y > H + 10 || z.x < -10 || z.x > W + 10) { zaps.splice(i, 1); continue; } if (!over && !hurt && Math.hypot(z.x - S.x, z.y - sy) < 14) { zaps.splice(i, 1); boom(S.x, sy, '#ff5ab0', 16); lives--; hurt = 60; hud(); if (lives <= 0) { over = true; boom(S.x, sy, '#ffe08a', 40); if (human) setTimeout(endCard, 700); } } }
  for (let i = shots.length - 1; i >= 0; i--) { const b = shots[i]; b.y -= 7; ctx.fillStyle = 'rgba(124,247,255,.28)'; ctx.fillRect(b.x - 4, b.y - 2, 8, 16); ctx.fillStyle = '#e8feff'; ctx.fillRect(b.x - 1.5, b.y, 3, 12); if (b.y < -12) shots.splice(i, 1); }
  for (let i = foes.length - 1; i >= 0; i--) {
    const o = foes[i]; o.y += o.vy; o.x += o.vx; if (o.x < o.r || o.x > W - o.r) o.vx *= -1; foe(o);
    let gone = false;
    for (let k = shots.length - 1; k >= 0; k--) {
      const b = shots[k];
      if (Math.abs(b.x - o.x) < o.r && Math.abs(b.y - o.y) < o.r) {
        shots.splice(k, 1);
        if (--o.hp <= 0) { boom(o.x, o.y, o.ufo ? '#ff7ab6' : '#ffd27a', o.ufo ? 34 : 22, o.ufo); if (o.ufo) shakeT = 6; foes.splice(i, 1); gone = true; score += o.ufo ? 3 : 1; hud(); }
        else boom(o.x, o.y, '#fff', 5);
        break;
      }
    }
    if (gone) continue;
    if (!over && !hurt && Math.hypot(o.x - S.x, o.y - sy) < o.r + 14) {
      foes.splice(i, 1); boom(o.x, o.y, '#ff8a65', 28); shakeT = 14; navigator.vibrate?.(60); lives--; hurt = 60; hud();
      if (lives <= 0) { over = true; boom(S.x, sy, '#ffe08a', 40); if (human) setTimeout(endCard, 700); }
      continue;
    }
    if (o.y > H + o.r) foes.splice(i, 1);
  }
  for (let i = rockets.length - 1; i >= 0; i--) { const r = rockets[i]; r.y += r.vy; ctx.fillStyle = '#ffe9a0'; ctx.fillRect(r.x - 1.5, r.y, 3, 10); fx.push({ x: r.x + (Math.random() - .5) * 2, y: r.y + 10, vx: 0, vy: .6, l: 14, m: 14, c: '#ffb347', s: 1.6 }); if (r.y <= r.ty) { firework(r.x, r.y); rockets.splice(i, 1); } }
  ctx.globalCompositeOperation = 'lighter';
  for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; if (--f.l <= 0) { fx.splice(i, 1); continue; } const k = f.l / (f.m || 30); ctx.globalAlpha = Math.min(1, k * 1.3);
    if (f.ring) { f.r += 3.2; ctx.strokeStyle = f.c; ctx.lineWidth = 2.5 * k; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.stroke(); continue; }
    f.x += f.vx; f.y += f.vy; f.vx *= .955; f.vy = f.vy * .955 + (f.g || 0); const r = (f.s || 2) * (.4 + k);
    ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, 7); ctx.fill(); ctx.globalAlpha *= .25; ctx.beginPath(); ctx.arc(f.x, f.y, r * 3, 0, 7); ctx.fill(); }
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  if (flash > 0) { flash--; const k = Math.min(1, flash / 20); ctx.globalAlpha = k; ctx.textAlign = 'center'; ctx.font = "900 30px 'Space Grotesk',sans-serif"; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(20,10,60,.8)'; const yy = H * .42 - (70 - flash) * .4; ctx.strokeText(flashTxt, W / 2, yy); ctx.fillStyle = '#ffe08a'; ctx.fillText(flashTxt, W / 2, yy); ctx.globalAlpha = 1; }
  if (hurt) hurt--;
  if (!over) ship(S.x, sy);
  ctx.restore();
  if (over && !ov.classList.contains('on')) {
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffe08a'; ctx.font = "700 26px 'Space Grotesk',sans-serif"; ctx.fillText(T('Game over!', 'Partie terminée !') + ' ⭐ ' + score, W / 2, H / 2 - 6);
    ctx.font = "500 15px 'Space Grotesk',sans-serif"; ctx.fillStyle = '#fff'; ctx.fillText('👆 ' + T('Tap to play again', 'Touche pour rejouer'), W / 2, H / 2 + 22);
    if (!human && t % 300 === 0) reset();
  }
  if (run) raf = requestAnimationFrame(frame);
}

// ---------- Open / close ----------
function open() { window.track?.('game-battle');
  $('sheet')?.classList.remove('open');
  box.classList.add('on'); document.body.classList.add('battle');
  texts(); size(); reset(); human = false; hint.style.opacity = 1;
  run = true; cancelAnimationFrame(raf); if (calm) frame(); else raf = requestAnimationFrame(frame);
}
function close() { run = false; cancelAnimationFrame(raf); box.classList.remove('on'); document.body.classList.remove('battle'); }
box.querySelector('[data-a=close]').onclick = close;
addEventListener('resize', () => { if (box.classList.contains('on')) size(); });
document.addEventListener('visibilitychange', () => { if (!box.classList.contains('on')) return; run = !document.hidden; if (run) raf = requestAnimationFrame(frame); });
SS.battle = { open, close };

// ---------- Button (goes into Play, next to Planet Passport) ----------
const btn = document.createElement('button'); btn.type = 'button'; btn.id = 'battleBtn';
const label = () => { btn.textContent = `👾 ${T('Space battle', 'Bataille spatiale')}`; };
label(); btn.onclick = open;
// (now opened from the Game Zone Galaxy hub in arcade.js)
{ const prev = SS.setLang; if (prev) SS.setLang = (...a) => { const r = prev(...a); label(); if (box.classList.contains('on')) texts(); return r; }; }

if (new URLSearchParams(location.search).get('open') === 'battle') setTimeout(open, 600);
