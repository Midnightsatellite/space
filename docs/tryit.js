// =====================================================================
// 🧪 "Try it at home" tiles: a small looping drawing of each experiment, in every lesson.
// Drawn on a 2D canvas, only while on screen (30 fps), with one still frame for reduced motion.
// =====================================================================
(() => {
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FR = () => (document.documentElement.lang || '').startsWith('fr') || /lang=fr/.test(location.search) || (() => { try { return localStorage.getItem('ss_lang') === 'fr'; } catch (e) { return false; } })();
const L = (en, fr) => FR() ? fr : en;
const TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v)), ease = x => .5 - .5 * Math.cos(Math.PI * cl(x, 0, 1));
const BG = '#0d1330', INK = '#e8ecff', MUT = '#8f9ac8', GOLD = '#ffd66b';

// little drawing kit
function disc(x, c, cx, cy, r, fill) { x.beginPath(); x.arc(cx, cy, Math.max(0, r), 0, TAU); x.fillStyle = fill; x.fill(); }
function litBall(x, cx, cy, r, lx, ly, base = '#4f8fe0') {   // ball lit from direction (lx, ly)
  const g = x.createRadialGradient(cx + lx * r * .5, cy + ly * r * .5, r * .1, cx, cy, r); g.addColorStop(0, '#ffffff'); g.addColorStop(.25, base); g.addColorStop(1, '#0a0f25');
  disc(x, 0, cx, cy, r, g); }
function lamp(x, cx, cy, r = 14, on = 1) { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r * 4); g.addColorStop(0, `rgba(255,230,150,${.55 * on})`); g.addColorStop(1, 'rgba(255,230,150,0)'); x.fillStyle = g; x.fillRect(cx - r * 4, cy - r * 4, r * 8, r * 8); disc(x, 0, cx, cy, r, '#ffe9a6'); }
function label(x, s, cx, cy, col = MUT, size = 12, align = 'center') { x.font = `600 ${size}px system-ui,sans-serif`; x.fillStyle = col; x.textAlign = align; x.textBaseline = 'middle'; x.fillText(s, cx, cy); }
function line(x, pts, col, w = 2, dash) { x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.strokeStyle = col; x.lineWidth = w; x.setLineDash(dash || []); x.stroke(); x.setLineDash([]); }

const A = {
  seasons(x, W, H, t) {   // torch in the middle, ball walks round it, pencil always leans the same way
    const cx = W / 2, cy = H / 2 + 4, rx = W * .34, ry = H * .3, a = t * .7;
    line(x, [...Array(61)].map((_, i) => [cx + Math.cos(i / 60 * TAU) * rx, cy + Math.sin(i / 60 * TAU) * ry]), 'rgba(255,255,255,.15)', 1.5, [4, 5]);
    lamp(x, cx, cy, 13);
    const bx = cx + Math.cos(a) * rx, by = cy + Math.sin(a) * ry, d = Math.hypot(cx - bx, cy - by), lx = (cx - bx) / d, ly = (cy - by) / d;
    litBall(x, bx, by, 15, lx, ly);
    const tl = .41; line(x, [[bx - Math.sin(tl) * 26, by + Math.cos(tl) * 26], [bx + Math.sin(tl) * 26, by - Math.cos(tl) * 26]], GOLD, 3);
    label(x, L('the pencil keeps leaning the same way', 'le crayon penche toujours du même côté'), cx, H - 12);
    const north = (Math.sin(a) < 0) ? L('summer in the north', 'été au nord') : L('winter in the north', 'hiver au nord'); label(x, north, cx, 14, GOLD, 13);
  },
  moon(x, W, H, t) {   // you turn on the spot holding a ball; the lit part grows and shrinks
    const cx = W * .42, cy = H / 2, R = H * .32, a = t * .6; lamp(x, 22, cy, 12);
    disc(x, 0, cx, cy, 15, '#c98d6a'); disc(x, 0, cx, cy - 5, 9, '#3a2a22');   // head from above
    const bx = cx + Math.cos(a) * R, by = cy + Math.sin(a) * R; line(x, [[cx, cy], [bx, by]], '#c98d6a', 4);
    litBall(x, bx, by, 11, -1, 0, '#d8d8d8');
    const vx = W * .84, vy = H * .46, vr = H * .24, ph = ((a % TAU) + TAU) % TAU;   // what you see
    disc(x, 0, vx, vy, vr, '#20264a'); x.save(); x.beginPath(); x.arc(vx, vy, vr, 0, TAU); x.clip();
    const k = Math.cos(ph); x.fillStyle = '#eeeada'; x.beginPath(); x.arc(vx, vy, vr, -Math.PI / 2, Math.PI / 2, Math.sin(ph) < 0); x.ellipse(vx, vy, Math.abs(k) * vr, vr, 0, Math.PI / 2, -Math.PI / 2, (Math.sin(ph) < 0) ? k < 0 : k > 0); x.fill(); x.restore();
    label(x, L('what you see', 'ce que tu vois'), vx, vy + vr + 14);
  },
  stars(x, W, H, t) {   // Orion: orange Betelgeuse (cooler) and blue-white Rigel (hotter)
    const P = [[.38, .22, 2], [.62, .26, 2], [.45, .52, 1.6], [.5, .5, 1.6], [.55, .48, 1.6], [.36, .8, 2], [.64, .78, 2]];
    let s = 3; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 60; i++) disc(x, 0, rnd() * W, rnd() * H, rnd() * 1.1 + .2, `rgba(255,255,255,${.3 + rnd() * .5})`);
    P.forEach(([px, py, r], i) => { const tw = 1 + .25 * Math.sin(t * 5 + i * 2); const col = i === 0 ? '#ffae5c' : i === 6 ? '#bcd8ff' : '#ffffff';
      const g = x.createRadialGradient(px * W, py * H, 0, px * W, py * H, r * 6 * tw); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px * W - 40, py * H - 40, 80, 80); disc(x, 0, px * W, py * H, r * tw, col); });
    label(x, 'Betelgeuse · ~3,500 °C', W * .38, H * .1, '#ffae5c', 12); label(x, 'Rigel · ~12,000 °C', W * .64, H * .93, '#bcd8ff', 12);
    const tx = W * .88, top = H * .15, bot = H * .85; const g = x.createLinearGradient(0, bot, 0, top); g.addColorStop(0, '#ff6a3a'); g.addColorStop(.5, '#fff4d8'); g.addColorStop(1, '#8fc0ff');
    x.fillStyle = g; x.fillRect(tx - 5, top, 10, bot - top); label(x, L('hotter', 'plus chaud'), tx, top - 9, '#8fc0ff', 11); label(x, L('cooler', 'plus froid'), tx, bot + 9, '#ff8a5a', 11);
  },
  hole(x, W, H, t) {   // a marble rolls across a stretched sheet and curves round the heavy ball
    const cx = W / 2, cy = H * .55, dip = (dx, dy) => 34 / (1 + (dx * dx + dy * dy * 4) / 900);
    for (let i = -6; i <= 6; i++) { const pts = [], pts2 = []; for (let j = -40; j <= 40; j++) { const u = j * 4, v = i * 12; pts.push([cx + u, cy + v * .5 + dip(u, v)]); pts2.push([cx + v * 1.6, cy + u * .32 + dip(v * 1.6, u * .64)]); }
      line(x, pts, 'rgba(124,196,255,.28)', 1); line(x, pts2, 'rgba(124,196,255,.18)', 1); }
    litBall(x, cx, cy + dip(0, 0) - 12, 16, -.6, -.6, '#e0503a');
    const f = (t * .35) % 1, path = []; for (let k = 0; k <= 60; k++) { const q = k / 60; const px = -W * .45 + q * W * .9, py = -46 + 20 * Math.exp(-((px / 70) ** 2)) * 2.4 * q; path.push([cx + px, cy + py * .5 + dip(px, py)]); }
    const n = Math.floor(f * 60); line(x, path.slice(0, n + 1), GOLD, 2, [3, 4]); const [mx, my] = path[n]; litBall(x, mx, my - 5, 6, -.6, -.6, '#cfd6ff');
    label(x, L('the path bends near the heavy ball', 'le trajet se courbe près de la boule'), cx, 14, MUT);
  },
  inside(x, W, H, t) {   // a hard-boiled egg cut in half: shell = crust, white = mantle, yolk = core
    const cx = W * .36, cy = H * .54, f = ease((t % 6) / 1.5);
    x.save(); x.translate(cx, cy); x.scale(1, 1.25); const sep = f * 10;
    for (const side of [-1, 1]) { x.save(); x.translate(side * sep, 0); x.beginPath(); x.arc(0, 0, 46, side < 0 ? Math.PI / 2 : -Math.PI / 2, side < 0 ? Math.PI * 1.5 : Math.PI / 2); x.closePath(); x.fillStyle = '#f2e8d8'; x.fill();
      x.lineWidth = 3; x.strokeStyle = '#d9b48a'; x.stroke(); x.beginPath(); x.arc(0, 6, 20, side < 0 ? Math.PI / 2 : -Math.PI / 2, side < 0 ? Math.PI * 1.5 : Math.PI / 2); x.closePath(); x.fillStyle = '#f2b51c'; x.fill(); x.restore(); }
    x.restore();
    const show = cl((t % 6 - 1.5) / .8, 0, 1); x.globalAlpha = show;
    const lab = [[L('shell = crust', 'coquille = croûte'), cx + 58, cy - 52, cx + 46, cy - 40], [L('white = mantle', 'blanc = manteau'), cx + 72, cy, cx + 34, cy - 12], [L('yolk = core', 'jaune = noyau'), cx + 72, cy + 40, cx + 14, cy + 12]];
    lab.forEach(([s, lx, ly, px, py]) => { line(x, [[px, py], [lx - 4, ly]], MUT, 1.2); label(x, s, lx, ly, INK, 12, 'left'); }); x.globalAlpha = 1;
  },
  volcano(x, W, H, t) {   // baking soda + vinegar: red foam bubbles up and over
    const cx = W * .5, base = H * .9, ph = t % 7, foam = ease((ph - 1.2) / 2.5) * (1 - ease((ph - 5.6) / 1.2));
    x.fillStyle = '#6b4a2e'; x.beginPath(); x.moveTo(cx - 90, base); x.lineTo(cx - 14, base - 70); x.lineTo(cx + 14, base - 70); x.lineTo(cx + 90, base); x.closePath(); x.fill();
    x.fillStyle = 'rgba(200,230,255,.25)'; x.fillRect(cx - 12, base - 92, 24, 40);
    const pour = ph < 1.4 ? 1 : 0; if (pour) { line(x, [[cx + 60, base - 120], [cx + 8, base - 96]], '#e8f0ff', 3); x.fillStyle = '#cfd6ff'; x.fillRect(cx + 56, base - 140, 18, 26); }
    for (let i = 0; i < 70 * foam; i++) { const a = i * 2.39, h = (i / 70) * 70 * foam, r = 4 + (i % 4); const ox = Math.sin(a) * (6 + h * .5) * (i % 2 ? 1 : -1);
      disc(x, 0, cx + ox, base - 92 - h * .35 + Math.max(0, h - 30) * 1.2 * (Math.abs(ox) > 10 ? 1 : 0), r, i % 3 ? '#e0503a' : '#ff8a5a'); }
    label(x, ph < 1.4 ? L('pour in the vinegar…', 'verse le vinaigre…') : L('fizz! the gas pushes the foam out', 'pschitt ! le gaz pousse la mousse'), cx, 14, GOLD);
  },
  quake(x, W, H, t) {   // tap the table: ripples spread in a glass of water
    const cx = W * .46, cy = H * .55, ph = t % 2.4, hit = ph < .15;
    x.fillStyle = '#5a4030'; x.fillRect(0, H * .8 + (hit ? 2 : 0), W, H * .2);
    x.save(); x.translate(hit ? 1.5 : 0, 0); x.strokeStyle = 'rgba(220,235,255,.7)'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx - 44, H * .2); x.lineTo(cx - 36, H * .8); x.lineTo(cx + 36, H * .8); x.lineTo(cx + 44, H * .2); x.stroke();
    x.fillStyle = 'rgba(90,160,255,.35)'; x.fillRect(cx - 40, H * .36, 80, H * .44);
    for (let k = 0; k < 3; k++) { const rr = ((ph - k * .25) / 1.6) * 40; if (rr > 0 && rr < 40) { x.strokeStyle = `rgba(200,230,255,${.8 * (1 - rr / 40)})`; x.lineWidth = 2; x.beginPath(); x.ellipse(cx, H * .36, rr, rr * .22, 0, 0, TAU); x.stroke(); } }
    x.restore();
    const fy = H * .8 - 8 - (ph < .15 ? 0 : Math.min(18, (ph - .15) * 60) * (ph < 1.2 ? 1 : Math.max(0, 1 - (ph - 1.2) * 2))); disc(x, 0, W * .82, fy, 9, '#c98d6a');
    label(x, L('tap… a seismometer feels the same wobble', 'tape… un sismomètre sent ces vibrations'), W / 2, 14, MUT);
  },
  moons(x, W, H, t) {   // binoculars on Jupiter: four moons change places night after night
    const r = H * .44, cx1 = W / 2 - r * .55, cx2 = W / 2 + r * .55, cy = H / 2;
    x.save(); x.beginPath(); x.arc(cx1, cy, r, 0, TAU); x.arc(cx2, cy, r, 0, TAU); x.clip(); x.fillStyle = '#05070f'; x.fillRect(0, 0, W, H);
    const night = Math.floor(t / 1.6), f = (t % 1.6) / 1.6, P = [1.77, 3.55, 7.15, 16.7], D = [24, 38, 56, 88];
    litBall(x, W / 2, cy, 13, -.4, -.3, '#e3c9a0');
    P.forEach((p, i) => { const a = (night + ease(f)) / p * TAU + i; disc(x, 0, W / 2 + Math.cos(a) * D[i], cy + Math.sin(a) * 2, 3.2, '#fff6e0'); });
    x.restore();
    label(x, `${L('night', 'nuit')} ${night % 7 + 1}`, W / 2, H - 10, GOLD);
  },
  eclipse(x, W, H, t) {   // a coin at arm's length hides a lamp across the room
    const ey = H * .52, ph = (t % 6) / 6, cxp = W * .3 + (ease(ph * 2) - ease(ph * 2 - 1)) * 0 + Math.sin(ph * TAU) * 34;
    disc(x, 0, 26, ey, 14, '#c98d6a'); disc(x, 0, 30, ey - 3, 3, '#222');   // eye
    lamp(x, W * .88, ey, 13); line(x, [[30, ey], [W * .88, ey - 13]], 'rgba(255,255,255,.18)', 1, [3, 4]); line(x, [[30, ey], [W * .88, ey + 13]], 'rgba(255,255,255,.18)', 1, [3, 4]);
    x.fillStyle = '#d9b45a'; x.beginPath(); x.ellipse(W * .3, ey + (cxp - W * .3), 3, 8, 0, 0, TAU); x.fill();
    const vx = W * .62, vy = H * .2, vr = 16, off = (cxp - W * .3) / 34 * 30; disc(x, 0, vx, vy, vr + 4, '#20264a'); lamp(x, vx, vy, 10);
    disc(x, 0, vx, vy - off, 11, '#b8954a'); label(x, L('what your eye sees', 'ce que voit ton œil'), vx, vy + 28, MUT, 11);
  },
  comet(x, W, H, t) {   // a hair-dryer blows tissue strips: they always point away from it
    const dx = 26, dy = H / 2; x.fillStyle = '#7a86c8'; x.fillRect(dx - 18, dy - 12, 30, 24); x.fillRect(dx - 10, dy + 10, 10, 26); disc(x, 0, dx + 14, dy, 12, '#5a66a8');
    for (let i = 0; i < 6; i++) { const yy = dy - 14 + i * 6, s = (t * 1.5 + i * .3) % 1; line(x, [[dx + 30 + s * 60, yy], [dx + 44 + s * 60, yy]], 'rgba(200,230,255,.35)', 1.5); }
    const a = t * .8, px = W * .58 + Math.cos(a) * W * .2, py = dy + Math.sin(a) * H * .28;
    const ang = Math.atan2(py - dy, px - dx);
    for (let k = -2; k <= 2; k++) { const len = 46, wob = Math.sin(t * 9 + k) * .08, aa = ang + k * .07 + wob; line(x, [[px, py], [px + Math.cos(aa) * len * .5, py + Math.sin(aa) * len * .5 + 3], [px + Math.cos(aa) * len, py + Math.sin(aa) * len]], 'rgba(240,245,255,.85)', 3); }
    disc(x, 0, px, py, 6, '#f2b51c');
    label(x, L('the strips always point away from the dryer', 'les bandes partent toujours à l’opposé'), W / 2, 14, MUT);
  },
  rings(x, W, H, t) {   // tilt a plate to eye level: edge-on it almost disappears
    const cx = W / 2, cy = H * .5, open = .5 + .5 * Math.cos(t * .9), ry = 2 + open * 30;
    x.fillStyle = '#e9e3d4'; x.beginPath(); x.ellipse(cx, cy, 86, ry, 0, 0, TAU); x.fill(); x.fillStyle = '#d4ccb8'; x.beginPath(); x.ellipse(cx, cy, 54, ry * .62, 0, 0, TAU); x.fill();
    x.strokeStyle = '#b7ae98'; x.lineWidth = 2; x.beginPath(); x.ellipse(cx, cy, 86, ry, 0, 0, TAU); x.stroke();
    label(x, open < .12 ? L('edge-on: almost invisible!', 'par la tranche : presque invisible !') : L('tilt it slowly…', 'incline-la doucement…'), cx, H - 14, open < .12 ? GOLD : MUT, 13);
  },
  lightyear(x, W, H, t) {   // light leaves a star and takes years to reach your eye
    const y = H * .5, sx = 34, ex = W - 30, f = (t % 5) / 5, yrs = Math.floor(f * 4.2 * 10) / 10;
    const g = x.createRadialGradient(sx, y, 0, sx, y, 30); g.addColorStop(0, '#fff'); g.addColorStop(.3, '#ffd2a0'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(sx - 30, y - 30, 60, 60);
    disc(x, 0, ex, y, 12, '#c98d6a'); disc(x, 0, ex - 5, y - 2, 3, '#222');
    line(x, [[sx, y], [ex - 14, y]], 'rgba(255,255,255,.12)', 1, [3, 5]); const px = sx + (ex - 14 - sx) * f;
    const pg = x.createLinearGradient(px - 40, 0, px, 0); pg.addColorStop(0, 'rgba(255,230,160,0)'); pg.addColorStop(1, 'rgba(255,240,200,1)'); x.fillStyle = pg; x.fillRect(px - 40, y - 2, 40, 4); disc(x, 0, px, y, 3.5, '#fff');
    label(x, 'Proxima Centauri', 8, y + 32, MUT, 11, 'left'); label(x, `${yrs.toFixed(1).replace('.', FR() ? ',' : '.')} ${L('years', 'ans')}`, W / 2, 16, GOLD, 14);
    label(x, L('4.2 light-years away', 'à 4,2 années-lumière'), W / 2, H - 12, MUT, 11);
  },
  exoplanet(x, W, H, t) {   // a ball passing in front of a torch: the wall dims a little (graph)
    const ty = H * .38, f = (t % 4) / 4, bx = W * .2 + f * W * .6, cover = Math.max(0, 1 - Math.abs(bx - W / 2) / 26);
    const g = x.createRadialGradient(W / 2, ty, 0, W / 2, ty, 46); g.addColorStop(0, `rgba(255,230,150,${.9 - cover * .3})`); g.addColorStop(1, 'rgba(255,230,150,0)'); x.fillStyle = g; x.fillRect(W / 2 - 50, ty - 50, 100, 100);
    disc(x, 0, W / 2, ty, 18, '#ffe9a6'); disc(x, 0, bx, ty + 2, 8, '#2a3a7a');
    const gx = W * .12, gw = W * .76, gy = H * .82, pts = []; for (let k = 0; k <= 80; k++) { const q = k / 80, xx = W * .2 + q * W * .6, c = Math.max(0, 1 - Math.abs(xx - W / 2) / 26); if (q <= f) pts.push([gx + q * gw, gy - 16 + c * 12]); }
    line(x, [[gx, gy - 16], [gx + gw, gy - 16]], 'rgba(255,255,255,.12)', 1, [3, 4]); line(x, pts, GOLD, 2.5);
    label(x, L('brightness on the wall', 'lumière sur le mur'), W / 2, H - 8, MUT, 11);
  },
  orbit(x, W, H, t) {   // swing a ball on a string; let go and it flies off straight
    const cx = W * .38, cy = H / 2, R = H * .34, ph = t % 6, rel = 4.2;
    disc(x, 0, cx, cy, 8, '#c98d6a');
    if (ph < rel) { const a = ph * 2.6; const bx = cx + Math.cos(a) * R, by = cy + Math.sin(a) * R; line(x, [[cx, cy], [bx, by]], '#e8ecff', 1.5); litBall(x, bx, by, 8, -.5, -.5, '#e0503a');
      line(x, [...Array(31)].map((_, i) => [cx + Math.cos(i / 30 * TAU) * R, cy + Math.sin(i / 30 * TAU) * R]), 'rgba(255,255,255,.12)', 1, [3, 4]); label(x, L('the string pulls it in, like gravity', 'la ficelle la tire vers le centre, comme la gravité'), W / 2, 14, MUT); }
    else { const a = rel * 2.6, bx0 = cx + Math.cos(a) * R, by0 = cy + Math.sin(a) * R, v = (ph - rel) * 140, tx = -Math.sin(a), ty = Math.cos(a);
      line(x, [[bx0, by0], [bx0 + tx * v, by0 + ty * v]], 'rgba(255,214,107,.5)', 1.5, [3, 4]); litBall(x, bx0 + tx * v, by0 + ty * v, 8, -.5, -.5, '#e0503a'); label(x, L('let go: it flies off in a straight line', 'lâche : elle part tout droit'), W / 2, 14, GOLD); }
  },
};

// ---- put a canvas in every "Try it at home" tile, animate only the ones on screen ----
const live = new Set(); let raf = 0, last = 0, t0 = performance.now();
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? live.add(e.target) : live.delete(e.target)); if (live.size && !raf && !RM) raf = requestAnimationFrame(loop); }, { threshold: .15 }) : null;
function paint(cv, t) { const k = cv.dataset.k, f = A[k]; if (!f) return; const d = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight; if (!W) return;
  if (cv.width !== Math.round(W * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
  const x = cv.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.fillStyle = BG; x.fillRect(0, 0, W, H); try { f(x, W, H, t); } catch (e) { } }
function loop(now) { raf = live.size ? requestAnimationFrame(loop) : 0; if (now - last < 32) return; last = now; for (const cv of live) paint(cv, (now - t0) / 1000); }
function scan() {
  document.querySelectorAll('.kit[data-k]').forEach(kit => {
    const k = kit.dataset.k; if (!A[k]) return;
    const tile = [...kit.querySelectorAll('.kc')].find(c => c.querySelector('a.mini')); if (!tile || tile.querySelector('canvas.tryc')) return;
    const cv = document.createElement('canvas'); cv.className = 'tryc'; cv.dataset.k = k; cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'display:block;width:100%;aspect-ratio:16/9;border-radius:12px;margin:8px 0 10px;background:' + BG;
    const tag = tile.querySelector('.tag'); (tag || tile.firstChild).after(cv);
    paint(cv, 2.2); io?.observe(cv);
  });
}
const go = () => { scan(); new MutationObserver(() => { clearTimeout(go.k); go.k = setTimeout(scan, 120); }).observe(document.body, { childList: true, subtree: true }); };
document.readyState === 'loading' ? addEventListener('DOMContentLoaded', go) : go();
document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (live.size && !raf && !RM) raf = requestAnimationFrame(loop); });
})();
