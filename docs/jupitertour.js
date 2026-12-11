// =====================================================================
// "What's inside Jupiter?" Short maker (only loads with ?tutorial=jupiter in the address).
// Films the real 3D Jupiter in the explorer, opens it with the inside view, and draws the story on top:
// punch captions, a depth counter, glowing layers, magnetic field lines, a cup of tea, the QR code.
// Frame by frame only (?fixed=30): window.jupFrame(k) returns frame k as a JPEG, and
// window.jupSetTimes({B, END}) sets when each of the 8 lines starts (from the Ming narration).
// The sound (Ming + First Light + effects) is mixed outside the browser; window.jupSounds() lists the effects.
// =====================================================================
import * as THREE from 'three';
import { makeKit, SAFE } from './shortkit.js?v=1';
const SS = window.SS;
const fr = () => SS.lang === 'fr';
const T = (en, f) => (fr() ? f : en);
const W = 720, H = 1280, FPS = 30;
const FONT = '"SF Pro Rounded","Segoe UI",system-ui,sans-serif';

// punch captions: two short pieces per line, key words in gold (*...*)
const PUNCH = [
  [['Fall into *Jupiter*?', 'You\'d *never* land'], ['Tomber dans *Jupiter*\u00a0?', 'Jamais de *sol*']],
  [['So we *cut it open*', '🔬 *See inside*'], ['Alors on l\'a *ouverte*', '🔬 *L\'intérieur*']],
  [['Clouds = a *thin skin*', 'Just the *wrapping*'], ['Les nuages = une *fine peau*', 'Juste l\'*emballage*']],
  [['An *ocean* of hydrogen', '*No shore, no bottom*'], ['Un *océan* d\'hydrogène', '*Sans rivage ni fond*']],
  [['*×2,000,000* pressure', 'Hydrogen → *METAL*'], ['Pression *×2 000 000*', 'Hydrogène → *MÉTAL*']],
  [['Liquid *metal* inside', 'Biggest *magnetic field*'], ['Du *métal* liquide', 'Le plus grand *champ magnétique*']],
  [['The core? *Fuzzy*', 'Like *sugar in tea* ☕'], ['Le cœur ? *Flou*', 'Comme du *sucre dans le thé* ☕']],
  [['*27 worlds* to open', 'Free: *scan the code*'], ['*27 mondes* à ouvrir', 'Gratuit : *scannez le code*']],
];
// layer to light up in each beat (index in the Jupiter layers: 0 core, 1 metallic, 2 liquid, 3 clouds)
const GLOW = { 2: 3, 3: 2, 4: 1, 6: 0 };
// depth counter: [from, to] km below the cloud tops, per beat
const DEPTH = { 3: [0, 700], 4: [700, 14000], 6: [14000, 48900] };
let B = [0, 3, 6, 9, 15, 22, 27, 33], END = 38;

// ---------- drawing helpers ----------
const can = document.createElement('canvas'); can.width = W; can.height = H;
const g = can.getContext('2d');
const K = makeKit(g, W, H, FONT);
const clamp = x => Math.max(0, Math.min(1, x));
const ease = x => 1 - Math.pow(1 - clamp(x), 3), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
function card(x, y, w, h, r = 28, fill = 'rgba(12,16,40,.9)', stroke = 'rgba(255,210,122,.75)') { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); if (stroke) { g.lineWidth = 3; g.strokeStyle = stroke; g.stroke(); } }
function text(s, x, y, size, color = '#fff', weight = 800, align = 'center') { g.font = `${weight} ${size}px ${FONT}`; g.textAlign = align; g.textBaseline = 'middle'; g.lineWidth = Math.max(4, size / 7); g.strokeStyle = 'rgba(0,0,0,.6)'; g.strokeText(s, x, y); g.fillStyle = color; g.fillText(s, x, y); }
function emoji(s, x, y, size, alpha = 1) { g.save(); g.globalAlpha = alpha; g.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); g.restore(); }
const qrImg = {}; ['en', 'fr'].forEach(l => { const i = new Image(); i.src = `qr-jupiterinside-${l}.png`; qrImg[l] = i; });
function qr(x, y, size, alpha = 1) { const im = qrImg[fr() ? 'fr' : 'en']; if (!im.complete) return; g.save(); g.globalAlpha = alpha; card(x - 10, y - 10, size + 20, size + 20, 18, '#fff', null); g.drawImage(im, x, y, size, size); g.restore(); }

// ---------- camera ----------
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const J = () => SS.bodies.Jupiter.obj.getWorldPosition(V());
const R = 3.2;
let dir0 = null;
function viewDir(t) {   // from Jupiter towards the camera: sunlit side, a little to one side and from above
  if (!dir0) { const j = J(); dir0 = j.clone().negate().normalize().applyAxisAngle(V(0, 1, 0), 0.7); dir0.y = 0.22; dir0.normalize(); }
  return dir0.clone().applyAxisAngle(V(0, 1, 0), 0.025 * t);
}
let opened = false;
function camAt(t) {
  const b = B, j = J(); let d;
  if (t < b[1]) { const k = clamp(t / b[1]); d = R * (7 - 5.95 * Math.pow(k, 2.2)); }                       // dive towards the clouds
  else if (t < b[2]) d = R * (1.05 + 4.95 * ease((t - b[1]) / 1.3));                                        // pull back, and open it
  else if (t < b[3]) d = R * (6.0 - 0.9 * smooth((t - b[2]) / (b[3] - b[2])));
  else if (t < b[4]) d = R * (5.1 - 0.5 * smooth((t - b[3]) / (b[4] - b[3])));
  else if (t < b[5]) d = R * (4.6 - 0.3 * smooth((t - b[4]) / (b[5] - b[4])));
  else if (t < b[6]) d = R * (4.3 + 3.2 * smooth((t - b[5]) / 1.6));                                       // back out for the field lines
  else if (t < b[7]) d = R * (7.5 - 3.3 * smooth((t - b[6]) / 1.6));                                       // in again, to the core
  else d = R * (4.2 + 1.6 * smooth((t - b[7]) / 2));
  const pos = j.clone().addScaledVector(viewDir(t), d);
  SS.camera.up.set(0, 1, 0); SS.camera.position.copy(pos); SS.camera.lookAt(j); SS.controls?.target?.copy?.(j);
  if (t >= b[1] + .45 && !opened) { opened = true; SS.interior.show('Jupiter', { plain: true }); }
}
let crop = { sx: 0, sy: 0, cw: 1, ch: 1, sw: 1, sh: 1 };
function toPic(p) { const v = p.clone().project(SS.camera); const px = (v.x + 1) / 2 * crop.sw, py = (1 - v.y) / 2 * crop.sh; return { x: (px - crop.sx) / crop.cw * W, y: (py - crop.sy) / crop.ch * H, ok: v.z < 1 }; }

// ---------- overlays ----------
// light up one layer on the three faces of the cut
const FACES = [(r, a) => V(r * Math.cos(a), r * Math.sin(a), 0), (r, a) => V(0, r * Math.sin(a), r * Math.cos(a)), (r, a) => V(r * Math.cos(a), 0, r * Math.sin(a))];
function glowLayer(i, t, t0) {
  const o = SS.interior.state?.(); if (!o || o.closing) return;
  const a = clamp((t - t0) / .5); if (a <= 0) return;
  const e = o.edges, r1 = e[i] * o.r * 1.002, r0 = (i ? e[i - 1] : 0) * o.r, m = o.cut.matrixWorld, pulse = .55 + .45 * Math.sin(t * 5);
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const F of FACES) {
    g.beginPath();
    for (let s = 0; s <= 24; s++) { const q = toPic(F(r1, s / 24 * Math.PI / 2).applyMatrix4(m)); s ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y); }
    for (let s = 24; s >= 0; s--) { const q = toPic(F(r0, s / 24 * Math.PI / 2).applyMatrix4(m)); g.lineTo(q.x, q.y); }
    g.closePath(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,190,80,${.38 * a * pulse})`; g.fill();
    g.globalCompositeOperation = 'source-over'; g.lineWidth = 5; g.strokeStyle = `rgba(255,205,90,${a})`; g.shadowColor = 'rgba(255,200,80,.9)'; g.shadowBlur = 14; g.stroke(); g.shadowBlur = 0;
  }
  g.restore();
}
// magnetic field lines: a dipole around Jupiter's spin axis, drawn as glowing loops that flow
function fieldLines(t, a) {
  if (a <= 0) return;
  const tilted = SS.interior.state?.()?.parent || SS.bodies.Jupiter.obj, q = tilted.getWorldQuaternion(new THREE.Quaternion()), c = J();
  g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  for (const L of [1.8, 2.6, 3.8, 5.4]) for (let lon = 0; lon < 6; lon++) {
    const ph = lon / 6 * Math.PI * 2 + .3, pts = [];
    for (let s = 0; s <= 60; s++) {
      const th = .08 + (Math.PI - .16) * s / 60, r = L * R * Math.sin(th) ** 2; if (r < R * 1.02) { pts.push(null); continue; }
      const p = V(r * Math.sin(th) * Math.cos(ph), r * Math.cos(th), r * Math.sin(th) * Math.sin(ph)).applyQuaternion(q).add(c); pts.push(toPic(p));
    }
    g.setLineDash([18, 14]); g.lineDashOffset = -t * 60;
    g.lineWidth = 3; g.strokeStyle = `rgba(120,190,255,${.65 * a})`; g.beginPath(); let pen = false;
    for (const p of pts) { if (!p || !p.ok) { pen = false; continue; } pen ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); pen = true; }
    g.stroke();
  }
  g.restore();
}
// a cup of tea with a sugar cube melting: slowly spreading grains
function tea(t, t0) {
  const a = clamp((t - t0) / .4); if (a <= 0) return;
  const cx = 470, cy = 430, k = clamp((t - t0 - .4) / 3.5);
  g.save(); g.globalAlpha = a; g.translate(cx, cy);
  card(-120, -120, 240, 250, 30, 'rgba(10,14,32,.88)', 'rgba(255,210,122,.7)');
  g.beginPath(); g.ellipse(0, -40, 80, 22, 0, 0, 7); g.moveTo(-80, -40); g.quadraticCurveTo(-78, 60, 0, 65); g.quadraticCurveTo(78, 60, 80, -40);
  g.fillStyle = '#f4f0e8'; g.fill(); g.beginPath(); g.ellipse(0, -40, 70, 17, 0, 0, 7); g.fillStyle = '#b5692b'; g.fill();
  g.beginPath(); g.arc(92, -5, 22, -1.2, 1.3); g.lineWidth = 9; g.strokeStyle = '#f4f0e8'; g.stroke();
  const s = 26 * (1 - k); if (s > 1) { g.fillStyle = '#fff'; g.fillRect(-s / 2, -40 - s / 2, s, s * .55); }
  for (let i = 0; i < 40; i++) { const an = i * 2.4, rr = (8 + (i % 7) * 9) * k; g.fillStyle = `rgba(255,250,235,${.8 * k})`; g.beginPath(); g.arc(Math.cos(an) * rr, -40 + Math.sin(an) * rr * .25, 2, 0, 7); g.fill(); }
  text(T('sugar in tea', 'sucre dans le thé'), 0, 100, 24, '#ffd27a', 800);
  g.restore();
}
function tapAt(x, y, t, tt) {
  if (t < tt - .7 || t > tt + .7) return;
  if (t < tt) { const k = ease((t - tt + .7) / .7); emoji('👆', x + 60 * (1 - k) + 18, y + 70 + 120 * (1 - k), 74); }
  else { const k = (t - tt) / .7; g.save(); g.globalAlpha = 1 - k; g.lineWidth = 6; g.strokeStyle = '#ffd27a'; g.beginPath(); g.arc(x, y, 38 + 70 * k, 0, 7); g.stroke(); g.restore(); emoji('👆', x + 18, y + 70, 74, 1 - k); }
}
const fmt = n => Math.round(n).toLocaleString(fr() ? 'fr-FR' : 'en-GB');
const SFX = [];   // [time, kind] for the sound mix
function sfx(t, at, kind) { at = +at.toFixed(3); if (!SFX.some(s => s[0] === at && s[1] === kind)) SFX.push([at, kind]); }

function compose(t) {
  const src = SS.renderer.domElement, sw = src.width, sh = src.height;
  let cw = sw, ch = sw * H / W; if (ch > sh) { ch = sh; cw = sh * W / H; }
  crop = { sx: (sw - cw) / 2, sy: (sh - ch) / 2, cw, ch, sw, sh };
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.drawImage(src, crop.sx, crop.sy, cw, ch, 0, 0, W, H);
  const b = B, beat = b.filter(x => t >= x).length - 1;
  // the dive: warp streaks, then a white-out at the clouds
  if (t < b[1]) { K.streaks(t, .25 + .75 * clamp(t / b[1]) ** 2); sfx(t, 0.15, 'whoosh_long'); }
  if (t > b[1] - .35 && t < b[1] + .5) { const d = 1 - Math.abs(t - b[1]) / .45; g.save(); g.globalAlpha = clamp(d) * .85; g.fillStyle = '#f3e3c4'; g.fillRect(0, 0, W, H); g.restore(); }
  if (t >= b[1] + .45) sfx(t, b[1] + .45, 'pop');
  // layers lighting up
  if (GLOW[beat] !== undefined) glowLayer(GLOW[beat], t, b[beat] + .2);
  // depth counter
  if (DEPTH[beat]) { const [a0, a1] = DEPTH[beat], ts = b[beat] + .3, n = a0 + (a1 - a0) * K.ease((t - ts) / 2.2);
    K.stamp(T('km below the clouds', 'km sous les nuages'), fmt(n), t, b[beat] + .1, (b[beat + 1] ?? END) - .1, 250);
    for (let i = 1; i <= 20; i++) sfx(t, ts + 2.2 * (1 - (1 - i / 20) ** (1 / 3)), 'tick'); }
  if (beat === 2) K.stamp(T('the part we can see', 'ce qu\'on voit'), T('1%', '1 %'), t, b[2] + .4, b[3] - .1, 250);
  // magnetic field
  if (beat === 5) { fieldLines(t, clamp((t - b[5] - .6) / .8) * clamp((b[6] - t) / .4)); sfx(t, b[5] + .6, 'whoosh_up'); }
  if (beat === 6) { tea(t, b[6] + 1.2); sfx(t, b[6] + 1.2, 'pop'); }
  if (beat === 4) sfx(t, b[4] + .3, 'pop');
  // subscribe nudge, mid-way
  if (beat === 5) K.subscribe(t, b[6] - 2.4, 2.2, T('Subscribe for more space', 'Abonnez-vous pour plus d\'espace'));
  // punch captions
  if (beat < 7) { const P = PUNCH[beat][fr() ? 1 : 0], h = b[beat] + Math.max(1.1, ((b[beat + 1] ?? END) - b[beat]) * .45);
    if (t < h) K.punch(P[0], t, b[beat] + .05, beat === 0 ? 420 : 840, beat === 0 ? (fr() ? 54 : 62) : 50);
    else K.punch(P[1], t, h, beat === 0 ? 420 : 840, beat === 0 ? (fr() ? 54 : 62) : 50); }
  // hook: small QR at the top left
  if (t < b[1]) { qr(SAFE.left + 4, SAFE.top + 30, 120, clamp(t / .4) * clamp((b[1] - .3 - t) / .3)); g.font = `800 20px ${FONT}`; g.textAlign = 'center'; g.fillStyle = `rgba(255,255,255,${clamp((b[1] - .3 - t) / .3)})`; g.fillText(T('Play free', 'Jouez gratuitement'), SAFE.left + 64, SAFE.top + 186); }
  // outro: the button, a tap, then the big QR
  if (t >= b[7]) {
    const bx = W / 2 - 20, by = 300, k1 = K.popIn((t - b[7]) / .4);
    g.save(); g.translate(bx, by); g.scale(k1, k1); g.font = `700 34px ${FONT}`; const lab = T('🔬 See inside', '🔬 Voir l\'intérieur'), w = g.measureText(lab).width + 60;
    card(-w / 2, -36, w, 72, 36, 'rgba(255,150,60,.25)', 'rgba(255,190,110,.95)'); text(lab, 0, 2, 34, '#ffd9a8', 700); g.restore();
    tapAt(bx, by, t, b[7] + .9); sfx(t, b[7] + .9, 'pop');
    const k = K.popIn((t - b[7] - 1.6) / .5);
    if (k > 0) { g.save(); g.translate(W / 2 - 20, 640); g.scale(k, k); card(-230, -250, 460, 500, 34); text(T('Play free in your browser', 'Gratuit dans votre navigateur'), 0, -210, fr() ? 26 : 28, '#ffd27a'); g.restore();
      if (k > .95) { qr(W / 2 - 20 - 175, 470, 350); text('midnightsatellite.github.io/explorer', W / 2 - 20, 900, 24, '#fff', 800); } sfx(t, b[7] + 1.6, 'pop'); }
    K.punch(T(PUNCH[7][0][1], PUNCH[7][1][1]), t, b[7] + 2.2, 975, 46);
  }
  // channel tag
  g.font = `700 26px ${FONT}`; g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillText('@MidnightSatellite', W - 28, H - 36); g.fillStyle = '#fff'; g.fillText('@MidnightSatellite', W - 30, H - 38);
  const fade = Math.min(clamp(t / .3), clamp((END - t) / .6)); if (fade < 1) { g.fillStyle = `rgba(0,0,0,${1 - fade})`; g.fillRect(0, 0, W, H); }
}

// ---------- frame by frame ----------
const css = document.createElement('style'); css.textContent = '#insideBox,.inDot{display:none!important}'; document.head.appendChild(css);
let on = false, tNow = 0;
{ const r = SS.renderer, orig = r.render.bind(r); r.render = (scene, cam) => { orig(scene, cam); if (on && cam === SS.camera) compose(tNow); }; }
window.jupSetTimes = tm => { B = tm.B; END = tm.END; };
window.jupTimes = () => ({ B, END });
window.jupSounds = () => SFX.slice().sort((a, b) => a[0] - b[0]);
window.jupFrame = k => {
  if (!on) { on = true; document.body.classList.add('clean'); try { SS.flyTo('Jupiter'); } catch (e) { } SS.cancelTween?.(); SS.interior.clock = () => tNow; SS.cameraOverride = () => camAt(tNow); }
  tNow = k / FPS; window.renderStep(1); return can.toDataURL('image/jpeg', .9);
};
