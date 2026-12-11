// =====================================================================
// "How to travel through space" Short maker (only loads with ?tutorial=zoom in the address).
// Plays a ~45-second tour of the zoom buttons on the real 3D map and records it as a 9:16 video (720×1280):
// Earth → Solar System → Milky Way → Local Group → galaxy map, a dive back in, and the Home button.
// Captions, cards, counters, taps, whooshes, soft original music and the QR code are drawn on top.
// Load the Ming narration (one file per language, a short pause between lines): the 8 lines are found
// by their pauses and every scene is timed to them. Switch the explorer to FR first for the French version.
// =====================================================================
import * as THREE from 'three';
import { makeKit, SAFE } from './shortkit.js?v=1';
const SS = window.SS;
const fr = () => SS.lang === 'fr';
const T = (en, f) => (fr() ? f : en);
const W = 720, H = 1280, FPS = 30;
const FONT = '"SF Pro Rounded","Segoe UI",system-ui,sans-serif';
const Z = SS.zoomLadder;

// the approved script: one line per beat
const LINES = [
  ['How far can you zoom out from Earth?', 'Jusqu\'où peut-on dézoomer depuis la Terre ?'],
  ['Start at home, in our Solar System. Tap the telescope to zoom out.', 'On part de chez nous, le Système solaire. Touche le télescope pour dézoomer.'],
  ['One tap, and you\'re in the Milky Way. The Sun is this tiny dot.', 'Une touche, et te voilà dans la Voie lactée. Le Soleil, c\'est ce petit point.'],
  ['Again: our galaxy and Andromeda, two and a half million light-years apart.', 'Encore : notre galaxie et Andromède, à deux millions et demi d\'années-lumière.'],
  ['One more: the cosmic web. Thousands of galaxies, out to 650 million light-years.', 'Encore une : la toile cosmique. Des milliers de galaxies, jusqu\'à 650 millions d\'années-lumière.'],
  ['Tap "you are here" to dive back in, or the magnifier to zoom in.', 'Touche « vous êtes ici » pour replonger, ou la loupe pour zoomer.'],
  ['Lost? The little house takes you straight home.', 'Perdu ? La petite maison te ramène direct chez toi.'],
  ['Try it free: scan the code!', 'Essaie gratuitement : scanne le code !'],
];
// punch captions: two short pieces per line, key words in gold (*...*)
const PUNCH = [
  [['How *far* can you', 'zoom *out*?'], ['Jusqu\'où peut-on', '*dézoomer* ?']],
  [['Start at *home*', 'Tap the *telescope* 🔭'], ['On part de *chez nous*', 'Touche le *télescope* 🔭']],
  [['One tap: the *Milky Way*', 'The Sun = *this tiny dot*'], ['Une touche : la *Voie lactée*', 'Le Soleil = *ce petit point*']],
  [['Our galaxy + *Andromeda*', '*2.5 million* light-years apart'], ['Notre galaxie + *Andromède*', '*2,5 millions* d\'années-lumière']],
  [['The *cosmic web*', 'Out to *650 million* light-years'], ['La *toile cosmique*', 'Jusqu\'à *650 millions* d\'années-lumière']],
  [['Tap *you are here*', 'or *🔍* to zoom in'], ['Touche *vous êtes ici*', 'ou *🔍* pour zoomer']],
  [['*Lost?*', '*🏠* = straight home'], ['*Perdu ?*', '*🏠* = retour direct']],
  [['Try it *free*', '*Scan* the code'], ['Essaie *gratuitement*', '*Scanne* le code']],
];
// the zoom ladder: name and size of each level
const LEVELS = [
  [['Earth', '12,700 km across'], ['Terre', '12 700 km de diamètre']],
  [['Solar System', '8 light-hours across'], ['Système solaire', '8 heures-lumière']],
  [['Milky Way', '100,000 light-years'], ['Voie lactée', '100 000 années-lumière']],
  [['Local Group', '10 million light-years'], ['Groupe local', '10 millions d\'al']],
  [['Cosmic web', '1.5 billion light-years'], ['Toile cosmique', '1,5 milliard d\'al']],
];
const DEFAULT_B = [0, 3, 9, 16, 23, 31, 37, 41], DEFAULT_END = 45;
let B = DEFAULT_B.slice(), END = DEFAULT_END, voice = null, voiceNote = '';

// ---------- panel ----------
const css = document.createElement('style');
css.textContent = `#ztBox{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:90;width:min(440px,92vw);background:rgba(12,16,34,.97);border:1px solid #ffd27a;border-radius:18px;padding:18px;color:#e8ecff;font:15px/1.5 system-ui,sans-serif;box-shadow:0 10px 40px rgba(0,0,0,.6)}
#ztBox h3{margin:0 0 8px;color:#ffd27a}#ztBox p{margin:0 0 10px;color:#cfd6f5;font-size:14px}
#ztBox button,#ztBox a,#ztBox label.f{display:inline-block;border:0;border-radius:999px;padding:10px 16px;font:700 14px system-ui;cursor:pointer;margin:4px;text-decoration:none}
#ztBox .go{background:#ffd27a;color:#241a00}#ztBox .ghost,#ztBox label.f{background:rgba(255,255,255,.08);color:#fff;border:1px solid rgba(140,160,255,.35)}
#ztBox video{width:100%;max-height:50vh;border-radius:12px;background:#000;margin:8px 0}
#ztBox .bar{height:8px;background:rgba(255,255,255,.1);border-radius:9px;overflow:hidden;margin:10px 0}#ztBox .bar i{display:block;height:100%;background:#ffd27a;width:0}
#ztBox ol{margin:6px 0 10px;padding-left:20px;font-size:12.5px;color:#cfd6f5;max-height:150px;overflow:auto}`;
document.head.appendChild(css);
const box = document.createElement('div'); box.id = 'ztBox'; document.body.appendChild(box);
function panel() {
  box.innerHTML = `<h3>🎬 ${T('"Travel through space" Short', 'Short « Voyager dans l\'espace »')}</h3>
    <p>${T('Plays the zoom tour on the real map and saves a vertical video. Load the Ming narration first (one file, a short pause between the 8 lines). Language follows the EN / FR switch.', 'Joue la visite du zoom sur la vraie carte et enregistre une vidéo verticale. Chargez d\'abord la narration Ming (un fichier, une petite pause entre les 8 phrases). La langue suit le bouton EN / FR.')}</p>
    <label class="f">🎙️ ${T('Load Ming voice', 'Charger la voix Ming')}<input type="file" accept="audio/*" hidden></label>
    <button class="go" data-t="rec">● ${T('Record', 'Enregistrer')} (${Math.round(END)} s)</button>
    <p style="font-size:12.5px">${voiceNote || T('No voice loaded: it records with music and captions only, at the default timings.', 'Pas de voix : enregistrement avec musique et sous-titres seulement, aux durées par défaut.')}</p>
    <ol>${LINES.map((l, i) => `<li>${(B[i] ?? 0).toFixed(1)} s · ${T(l[0], l[1])}</li>`).join('')}</ol>
    <p style="font-size:12px">${T('Keep this tab in front while it records.', 'Gardez cet onglet devant pendant l\'enregistrement.')}</p>`;
  box.querySelector('input').onchange = e => loadVoice(e.target.files[0]);
}
panel();
box.addEventListener('click', e => { const t = e.target.dataset?.t; if (t === 'rec') start(); if (t === 'again') panel(); });

// ---------- audio: voice split by pauses, sounds, soft original music ----------
let actx, dest;
function ac() { if (!actx) { actx = new (window.AudioContext || window.webkitAudioContext)(); dest = actx.createMediaStreamDestination(); } return actx; }
async function loadVoice(file) {
  if (!file) return;
  try {
    const buf = await ac().decodeAudioData(await file.arrayBuffer());
    const sr = buf.sampleRate, d = buf.getChannelData(0), win = Math.round(sr * .02), n = Math.floor(d.length / win), rms = new Float32Array(n);
    let mx = 0;
    for (let i = 0; i < n; i++) { let s = 0; for (let j = i * win; j < (i + 1) * win; j++) s += d[j] * d[j]; rms[i] = Math.sqrt(s / win); mx = Math.max(mx, rms[i]); }
    const thr = Math.max(.004, mx * .06), loud = [...rms].map(v => v > thr);
    const first = loud.indexOf(true), lastL = loud.lastIndexOf(true);
    const gaps = []; let g0 = -1;   // every pause inside the speech (Ming pauses at commas, colons, full stops and quotes)
    for (let i = first; i <= lastL; i++) { if (!loud[i] && g0 < 0) g0 = i; if (loud[i] && g0 >= 0) { if (i - g0 >= 8) gaps.push([g0 * .02, i * .02]); g0 = -1; } }
    // how many spoken phrases each line has: split at the same marks
    const lines = LINES.map(l => T(l[0], l[1])), nPh = lines.map(l => l.split(/[,:.?!;«»"“”]+/).filter(x => x.trim()).length);
    let starts = null;
    if (gaps.length === nPh.reduce((a, b) => a + b, 0) - 1) {   // one pause per phrase break: the line starts are exact
      starts = [first * .02]; let k = 0; for (let i = 0; i < 7; i++) { k += nPh[i]; starts.push(gaps[k - 1][1]); }
    } else if (gaps.length >= 7) {   // otherwise: the pause nearest where each line should start, by its length of text
      const s0 = first * .02, D = lastL * .02 - s0, ch = lines.map(l => l.length), tot = ch.reduce((a, b) => a + b, 0);
      let cum = 0; const E = ch.slice(0, 7).map(c => s0 + D * (cum += c) / tot);
      const G = gaps.length, best = [], back = [];
      for (let i = 0; i < 7; i++) { best.push(Array(G).fill(1e9)); back.push(Array(G).fill(-1));
        for (let j = 0; j < G; j++) { const m = (gaps[j][0] + gaps[j][1]) / 2, c = ((m - E[i]) / D) ** 2 * 2000 - (gaps[j][1] - gaps[j][0]) * 2;
          if (i === 0) best[i][j] = c; else for (let k = 0; k < j; k++) if (best[i - 1][k] + c < best[i][j]) { best[i][j] = best[i - 1][k] + c; back[i][j] = k; } } }
      let j = best[6].indexOf(Math.min(...best[6])); const sel = [];
      for (let i = 6; i >= 0; i--) { sel.unshift(j); j = back[i][j]; }
      if (sel.every(x => x >= 0)) starts = [first * .02, ...sel.map(x => gaps[x][1])];
    }
    voice = buf;
    if (starts) {
      B = starts.map((s, i) => i === 0 ? 0 : Math.max(0, s - .35) + .4);   // each scene starts just before its line; the voice starts .4 s in
      END = lastL * .02 + .4 + 3;
      voiceNote = T(`✅ Voice loaded: 8 lines found, ${buf.duration.toFixed(1)} s. Scenes are timed to it.`, `✅ Voix chargée : 8 phrases trouvées, ${buf.duration.toFixed(1)} s. Les scènes suivent la voix.`);
    } else {
      const k = (buf.duration + 3.4) / DEFAULT_END; B = DEFAULT_B.map(b => b * k); END = DEFAULT_END * k;
      voiceNote = T('⚠️ Could not find the 8 lines. Timings stretched to the voice length instead.', '⚠️ Les 8 phrases n\'ont pas été trouvées. Durées étirées à la longueur de la voix.');
    }
  } catch (e) { voiceNote = T('⚠️ Could not read that audio file.', '⚠️ Impossible de lire ce fichier audio.'); }
  panel();
}
const out = () => { const g = actx.createGain(); g.connect(dest); g.connect(actx.destination); return g; };
function tone(freq, at, len, vol = .1, type = 'sine') {
  if (!actx) return; const o = actx.createOscillator(), g = actx.createGain(), t0 = actx.currentTime + at;
  o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .02); g.gain.exponentialRampToValueAtTime(.0001, t0 + len);
  o.connect(g); g.connect(out()); o.start(t0); o.stop(t0 + len + .05);
}
const pop = () => { tone(660, 0, .12, .07, 'triangle'); tone(990, .05, .15, .05, 'triangle'); };
const tick = () => tone(1800, 0, .03, .025, 'square');
function whoosh(dur = .9, up = true) {
  if (!actx) return; const len = Math.round(actx.sampleRate * dur), b = actx.createBuffer(1, len, actx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / len);
  const s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain(), t0 = actx.currentTime;
  f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(up ? 300 : 2400, t0); f.frequency.exponentialRampToValueAtTime(up ? 2400 : 300, t0 + dur);
  g.gain.value = .22; s.buffer = b; s.connect(f); f.connect(g); g.connect(out()); s.start();
}
function music(len) {   // a slow, quiet pad: Am – F – C – G, original
  const chords = [[220, 261.6, 329.6], [174.6, 220, 261.6], [196, 261.6, 329.6], [196, 246.9, 293.7]], t0 = actx.currentTime + .1, bus = actx.createGain(), lp = actx.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 1100; bus.gain.setValueAtTime(0, t0); bus.gain.linearRampToValueAtTime(voice ? .045 : .07, t0 + 2); bus.gain.setValueAtTime(voice ? .045 : .07, t0 + len - 2.5); bus.gain.linearRampToValueAtTime(0, t0 + len);
  lp.connect(bus); bus.connect(out());
  for (let k = 0; k * 6 < len; k++) chords[k % 4].forEach(f => [0, 3].forEach(det => {
    const o = actx.createOscillator(), g = actx.createGain(), a = t0 + k * 6; o.type = 'triangle'; o.frequency.value = f; o.detune.value = det * 4 - 6;
    g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(.18, a + 1.5); g.gain.linearRampToValueAtTime(0, a + 6.8); o.connect(g); g.connect(lp); o.start(a); o.stop(a + 7);
  }));
}

// ---------- drawing helpers ----------
const can = document.createElement('canvas'); can.width = W; can.height = H;
const g = can.getContext('2d');
const K = makeKit(g, W, H, FONT);
const clamp = x => Math.max(0, Math.min(1, x));
const ease = x => 1 - Math.pow(1 - clamp(x), 3), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const popIn = x => { x = clamp(x); return x < .7 ? (x / .7) * 1.12 : 1.12 - (x - .7) / .3 * .12; };
function card(x, y, w, h, r = 28, fill = 'rgba(12,16,40,.9)', stroke = 'rgba(255,210,122,.75)') { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); if (stroke) { g.lineWidth = 3; g.strokeStyle = stroke; g.stroke(); } }
function text(s, x, y, size, color = '#fff', weight = 800, align = 'center') { g.font = `${weight} ${size}px ${FONT}`; g.textAlign = align; g.textBaseline = 'middle'; g.lineWidth = Math.max(4, size / 7); g.strokeStyle = 'rgba(0,0,0,.6)'; g.strokeText(s, x, y); g.fillStyle = color; g.fillText(s, x, y); }
function wrap(s, x, y, maxW, size, color = '#fff', weight = 800, lh = 1.22) {
  g.font = `${weight} ${size}px ${FONT}`; const words = s.split(' '), lines = []; let line = '';
  for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
  lines.push(line); lines.forEach((l, i) => text(l, x, y + (i - (lines.length - 1) / 2) * size * lh, size, color, weight)); return lines.length;
}
function emoji(s, x, y, size, alpha = 1) { g.save(); g.globalAlpha = alpha; g.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); g.restore(); }
const qrImg = {}; ['en', 'fr'].forEach(l => { const i = new Image(); i.src = `qr-cosmiczoom-${l}.png`; qrImg[l] = i; });

// ---------- camera ----------
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const wp = o => o.getWorldPosition(V());
const bodyPos = k => SS.bodies[k] ? wp(SS.bodies[k].obj) : V();
const orbit = (target, dist, ang, up = .32) => target.clone().add(V(Math.sin(ang), up, Math.cos(ang)).normalize().multiplyScalar(dist));
function labelPos(root, txt) { let p = null; root.traverse(o => { if (!p && o.isCSS2DObject && o.element.textContent.includes(txt)) p = wp(o.parent); }); return p; }
let P = null;
function places() {   // world positions used by the scenes
  const lg = SS.bodies.LocalGroup.obj.parent;
  P = { earth: bodyPos('Earth'), eView: SS.bodies.Earth?.view || 4, ov: V().copy(SS.OVERVIEW_POS || V(0, 135, 245)), sun: wp(Z.sunObj), C1: Z.C1.clone(), C2: Z.C2.clone(), C3: Z.C3.clone(),
    lgMid: bodyPos('LocalGroup'), andro: labelPos(lg, 'Andromeda') || bodyPos('LocalGroup'), web: bodyPos('CosmicWeb'),
    virgo: bodyPos('CW_Virgo'), coma: bodyPos('CW_Coma'), shapley: bodyPos('CW_Shapley') };
}
let focus = '';
function setFocus(k) { if (focus === k) return; focus = k; try { SS.flyTo(k); SS.cancelTween?.(); } catch (e) { } }
const flashes = [];   // times of level hand-overs (for the flash and the whoosh)
function camAt(t) {
  let pos, look;
  const b = B, e = P;
  if (t < b[1]) { setFocus('Earth'); look = e.earth; pos = orbit(e.earth, e.eView * 1.5, .25 * t, .2); }
  else if (t < b[2]) {   // pull back from Earth to the whole Solar System
    setFocus('overview'); const k = smooth((t - b[1] - .3) / (b[2] - b[1] - 1.3));
    const a = orbit(e.earth, e.eView * 1.5, .25 * b[1], .2), z = e.ov.clone().multiplyScalar(1.35).applyAxisAngle(V(0, 1, 0), .05 * t);
    pos = a.lerp(z, k); look = e.earth.clone().lerp(V(), smooth(k * 1.4));
  } else if (t < b[3]) { setFocus('ZL_Sun'); look = e.sun; pos = orbit(e.sun, 2300 + 500 * (t - b[2]) / (b[3] - b[2]), .6 + .05 * (t - b[2]), .55); }
  else if (t < b[4]) {   // seen from above and behind the Milky Way, so Andromeda sits above it in the tall frame
    setFocus('ZL_LG'); const k = smooth((t - b[3]) / 2.5), ax = e.andro.clone().sub(e.C2).setY(0).normalize();
    look = e.C2.clone().lerp(e.lgMid, k).addScaledVector(e.C2.clone().sub(e.andro), .29 * k); const d = 2600 + 10250 * k;
    pos = look.clone().addScaledVector(ax, -d * .55).add(V(0, d * .85, 0)).applyAxisAngle(V(0, 1, 0), 0).sub(look).applyAxisAngle(V(0, 1, 0), .04 * (t - b[3])).add(look);
  }
  else if (t < b[5]) { setFocus('CosmicWeb'); look = e.web; pos = orbit(e.web, 7200 - 600 * (t - b[4]) / (b[5] - b[4]), 2.2 + .035 * (t - b[4]), .42); }
  else if (t < b[5] + 2.3) {   // tap "you are here" in the galaxy map, then dive
    setFocus('CW_MilkyWay'); const k = smooth((t - b[5] - 1.2) / 1.1);
    look = e.C3; pos = orbit(e.C3, 70 - 55 * k, 1.1 + .05 * (t - b[5]), .3);
  } else if (t < b[6] + 1.3) { setFocus('ZL_LG'); look = e.C2; pos = orbit(e.C2, 520 + 160 * (t - b[5] - 2.3), .9 + .05 * (t - b[5]), .35); }
  else { setFocus('overview'); look = V(); pos = e.ov.clone().multiplyScalar(1.05).applyAxisAngle(V(0, 1, 0), .06 * (t - b[6])); }
  SS.camera.up.set(0, 1, 0); SS.camera.position.copy(pos); SS.camera.lookAt(look); SS.controls?.target?.copy?.(look);
}
let crop = { sx: 0, sy: 0, cw: 1, ch: 1, sw: 1, sh: 1 };
function toPic(p) { const v = p.clone().project(SS.camera); const px = (v.x + 1) / 2 * crop.sw, py = (1 - v.y) / 2 * crop.sh; return { x: (px - crop.sx) / crop.cw * W, y: (py - crop.sy) / crop.ch * H, ok: v.z < 1 }; }

// ---------- the story ----------
let t0 = 0, last = 0, fired = {}, recording = false;
const once = (k, f) => { if (!fired[k]) { fired[k] = 1; f(); } };
const offline = { on: false, t: 0 };
const storyT = () => offline.on ? offline.t : (performance.now() - t0) / 1000;
function frame() { if (!recording) return; requestAnimationFrame(frame); const t = storyT(), bar = box.querySelector('.bar i'); if (bar) bar.style.width = Math.min(100, t / END * 100) + '%'; if (t >= END) stop(); }
{ const r = SS.renderer, orig = r.render.bind(r); r.render = (scene, cam) => { orig(scene, cam); if (recording && cam === SS.camera) compose(storyT()); }; }

function pill(p, s, gold) { const q = toPic(p); if (!q.ok || q.x < 40 || q.x > W - 40 || q.y < 60 || q.y > H - 60) return q;
  g.font = `800 28px ${FONT}`; const w = g.measureText(s).width + 36; card(q.x - w / 2, q.y - 72, w, 50, 25, 'rgba(10,14,30,.85)', gold ? '#ffd27a' : 'rgba(170,185,255,.7)'); text(s, q.x, q.y - 47, 28, gold ? '#ffd27a' : '#fff'); return q; }
function caption(i, t) {   // the narration line, per beat
  const k = popIn((t - B[i]) / .35); if (k <= 0) return;
  g.save(); g.translate(W / 2, 1105); g.scale(k, k); g.font = `800 36px ${FONT}`; card(-330, -78, 660, 156, 34, 'rgba(10,14,32,.86)'); wrap(T(LINES[i][0], LINES[i][1]), 0, 0, 600, 36); g.restore();
}
const BTN = { out: [210, 960], in: [320, 960], home: [430, 960] };
function buttons(alpha, active) {   // the three zoom buttons, as they look in the app
  g.save(); g.globalAlpha = alpha;
  for (const [k, e] of [['out', '🔭'], ['in', '🔍'], ['home', '🏠']]) { const [x, y] = BTN[k]; g.beginPath(); g.arc(x, y, 38, 0, 7); g.fillStyle = 'rgba(10,14,30,.88)'; g.fill(); g.lineWidth = active === k ? 5 : 2.5; g.strokeStyle = active === k ? '#ffd27a' : 'rgba(255,210,122,.6)'; g.stroke(); emoji(e, x, y + 2, 38); }
  g.restore();
}
function tapAt(x, y, t, tt) {   // finger + ring at time tt
  if (t < tt - .7 || t > tt + .7) return;
  if (t < tt) { const k = ease((t - tt + .7) / .7); emoji('👆', x + 60 * (1 - k) + 18, y + 70 + 120 * (1 - k), 74); }
  else { const k = (t - tt) / .7; g.save(); g.globalAlpha = 1 - k; g.lineWidth = 6; g.strokeStyle = '#ffd27a'; g.beginPath(); g.arc(x, y, 38 + 70 * k, 0, 7); g.stroke(); g.restore(); emoji('👆', x + 18, y + 70, 74, 1 - k); }
}
function counter(t, ts, label, value, y = 300) {
  const k = popIn((t - ts) / .4); if (k <= 0) return;
  const n = Math.round(value * ease((t - ts - .3) / 2.2)); if (Math.floor(n / value * 20) > (fired['c' + ts] || 0)) { fired['c' + ts] = Math.floor(n / value * 20); tick(); }
  g.save(); g.translate(W / 2 - 20, y); g.scale(k, k); card(-255, -95, 510, 190, 34);
  text(n.toLocaleString(fr() ? 'fr-FR' : 'en-GB'), 0, -22, 64, '#ffd27a'); text(label, 0, 50, 30, '#cfd6f5', 700); g.restore();
}
function qr(x, y, size, alpha = 1) { const im = qrImg[fr() ? 'fr' : 'en']; if (!im.complete) return; g.save(); g.globalAlpha = alpha; card(x - 10, y - 10, size + 20, size + 20, 18, '#fff', null); g.drawImage(im, x, y, size, size); g.restore(); }

function compose(t) {
  last = t;
  const src = SS.renderer.domElement, sw = src.width, sh = src.height;
  let cw = sw, ch = sw * H / W; if (ch > sh) { ch = sh; cw = sh * W / H; }
  crop = { sx: (sw - cw) / 2, sy: (sh - ch) / 2, cw, ch, sw, sh };
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.drawImage(src, crop.sx, crop.sy, cw, ch, 0, 0, W, H);
  const b = B, e = P;
  const beat = b.filter(x => t >= x).length - 1;

  const L = T => fr() ? 1 : 0;
  const half = i => B[i] + Math.max(1.1, ((B[i + 1] ?? END) - B[i]) * .45);   // when the second punch piece comes in
  // which level we are on (for the ladder)
  const lvl = t < b[1] + 1.5 ? 0 : t < b[2] ? 1 : t < b[3] ? 2 : t < b[4] ? 3 : t < b[5] + 2.3 ? 4 : t < b[6] + 1.3 ? 3 : 1;
  // warp streaks around every zoom step, and through the pull-back from Earth
  const hand = [b[2], b[3], b[4], b[5] + 2.3, b[6] + 1.3];
  let warp = hand.reduce((m, ft) => Math.max(m, 1 - Math.abs(t - ft) / .7), 0);
  if (t > b[1] + .5 && t < b[2] - .4) warp = Math.max(warp, .35 * Math.sin(Math.PI * (t - b[1] - .5) / (b[2] - b[1] - .9)));
  K.streaks(t, Math.max(0, warp));
  // hook: big question, small QR at the top left
  if (t < b[1]) { once('h', pop); K.punch(T(PUNCH[0][0][0], PUNCH[0][1][0]), t, .1, 400, fr() ? 52 : 64); K.punch(T(PUNCH[0][0][1], PUNCH[0][1][1]), t, .55, 475, fr() ? 52 : 64);
    qr(SAFE.left + 4, SAFE.top + 30, 120, clamp(t / .4)); g.font = `800 20px ${FONT}`; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(T('Play free', 'Joue gratuit'), SAFE.left + 64, SAFE.top + 186); }
  // the zoom ladder, from the Solar System on
  if (t >= b[1] && t < b[7]) K.ladder(LEVELS.map(l => l[fr() ? 1 : 0]), lvl, t, clamp((t - b[1]) / .5) * clamp((b[7] - t) / .4));
  // the three buttons, in a row inside the safe area
  if (t >= b[1] && t < b[7]) buttons(clamp((t - b[1]) / .4) * clamp((b[7] - t) / .4), t < b[5] ? 'out' : t > b[6] ? 'home' : null);
  for (const i of [2, 3, 4]) { tapAt(...BTN.out, t, b[i] - .35); if (t >= b[i] - .35) once('w' + i, () => whoosh(.9, true)); }
  // stats, as stamps with a running number
  const run = (ts, v, f) => { const n = Math.round(v * K.ease((t - ts - .3) / 2)); if (Math.floor(n / v * 20) > (fired['c' + ts] || 0)) { fired['c' + ts] = Math.floor(n / v * 20); tick(); } return f(n); };
  const fmt = n => n.toLocaleString(fr() ? 'fr-FR' : 'en-GB');
  if (beat === 2) { pill(e.sun, '☀ ' + T('You are here', 'Vous êtes ici'), true); if (t > b[2] + .9) once('mw', pop);
    K.stamp(T('light-years from the centre', 'années-lumière du centre'), run(b[2] + .9, 26700, fmt), t, b[2] + .9, b[3] - .1, 250); }
  if (beat === 3) { pill(e.C2, T('Milky Way', 'Voie lactée'), true); pill(e.andro, T('Andromeda', 'Andromède'));
    K.stamp(T('light-years apart', 'années-lumière d\'écart'), run(b[3] + .8, 2500000, fmt), t, b[3] + .8, b[4] - .1, 250); }
  if (beat === 4) { pill(e.virgo, T('Virgo Cluster', 'Amas de la Vierge')); pill(e.coma, T('Coma Cluster', 'Amas de la Chevelure')); pill(e.shapley, T('Shapley Supercluster', 'Superamas de Shapley'));
    K.stamp(T('light-years away', 'années-lumière'), run(b[4] + .8, 650000000, fmt), t, b[4] + .8, b[5] - .1, 250);
    K.subscribe(t, b[5] - 2.4, 2.2, T('Subscribe for more space', 'Abonne-toi pour plus d\'espace')); }
  // dive: tap "you are here" in the galaxy map
  if (t >= b[5] && t < b[5] + 2.3) { const q = pill(e.C3, '☀ ' + T('Milky Way (you are here)', 'Voie lactée (vous êtes ici)'), true); if (q.ok) tapAt(q.x, q.y - 47, t, b[5] + 1); if (t > b[5] + 1.2) once('dv', () => whoosh(.9, false)); }
  if (t >= b[5] + 2.3 && t < b[6] + 1.3) pill(e.C2, T('Milky Way', 'Voie lactée'), true);
  // Home
  if (t >= b[6]) { tapAt(...BTN.home, t, b[6] + .7); if (t > b[6] + .9) once('hm', () => whoosh(.8, false)); }
  // a quick flash at every hand-over
  for (const ft of hand) { const d = Math.abs(t - ft); if (d < .2) { g.save(); g.globalAlpha = (1 - d / .2) * .6; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.restore(); } }
  // punch captions, two pieces per line
  if (beat >= 1 && beat < 7) { const P = PUNCH[beat][fr() ? 1 : 0], h = half(beat);
    if (t < h) K.punch(P[0], t, B[beat], 840); else K.punch(P[1], t, h, 840); }
  // outro: big QR, then the challenge
  if (t >= b[7]) { const k = K.popIn((t - b[7]) / .5); once('q', pop); g.save(); g.translate(W / 2 - 20, 520); g.scale(k, k);
    card(-270, -300, 540, 610, 36); text(T('Play free in your browser', 'Joue gratuitement dans ton navigateur'), 0, -255, fr() ? 25 : 30, '#ffd27a'); g.restore();
    if (k > .95) { qr(W / 2 - 20 - 185, 300, 370); text('midnightsatellite.github.io/explorer', W / 2 - 20, 720, 26, '#fff', 800); }
    K.punch(T(PUNCH[7][0][1], PUNCH[7][1][1]), t, b[7] + .6, 880, 54); }
  // channel tag
  g.font = `700 26px ${FONT}`; g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillText('@MidnightSatellite', W - 28, H - 36); g.fillStyle = '#fff'; g.fillText('@MidnightSatellite', W - 30, H - 38);
  // fade in and out
  const fade = Math.min(clamp(t / .4), clamp((END - t) / .6)); if (fade < 1) { g.fillStyle = `rgba(0,0,0,${1 - fade})`; g.fillRect(0, 0, W, H); }
}

// ---------- recording ----------
let mr, chunks = [];
function pickType() { return ['video/mp4;codecs=avc1', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'].find(x => window.MediaRecorder?.isTypeSupported?.(x)) || ''; }
async function start() {
  if (!window.MediaRecorder || !can.captureStream) { box.innerHTML = `<h3>${T('Not supported here', 'Non disponible ici')}</h3><p>${T('Please use Chrome or Safari on a computer.', 'Utilisez Chrome ou Safari sur ordinateur.')}</p>`; return; }
  places(); document.body.classList.add('clean'); fired = {}; focus = '';
  SS.cancelTween?.(); SS.cameraOverride = () => camAt(storyT()); t0 = performance.now(); camAt(0);
  box.innerHTML = `<h3>🎬 ${T('Getting ready...', 'Préparation...')}</h3><div class="bar"><i></i></div><p>${T('Keep this tab in front.', 'Gardez cet onglet devant.')}</p>`;
  box.style.top = 'auto'; box.style.bottom = '16px'; box.style.transform = 'translateX(-50%)';
  ac(); if (actx.state === 'suspended') await actx.resume().catch(() => {});
  { const k = actx.createOscillator(), kg = actx.createGain(); kg.gain.value = .0001; k.connect(kg); kg.connect(dest); k.start(); }
  await new Promise(r => setTimeout(r, 2500));   // let every map and texture load before filming
  const stream = new MediaStream([...can.captureStream(FPS).getVideoTracks(), ...dest.stream.getAudioTracks()]);
  const type = pickType(); chunks = [];
  try { mr = new MediaRecorder(stream, type ? { mimeType: type, videoBitsPerSecond: 8e6 } : undefined); } catch { mr = new MediaRecorder(stream); }
  mr.ondataavailable = e => e.data.size && chunks.push(e.data); mr.onstop = done;
  box.querySelector('h3').textContent = '● ' + T('Recording...', 'Enregistrement...');
  music(END);
  if (voice) { const s = actx.createBufferSource(), vg = actx.createGain(); vg.gain.value = 1; s.buffer = voice; s.connect(vg); vg.connect(out()); s.start(actx.currentTime + .4); }
  mr.start(500); recording = true; t0 = performance.now(); last = 0; requestAnimationFrame(frame);
}
function stop() { if (!recording) return; recording = false; SS.cameraOverride = null; mr.stop(); }
function done() {
  document.body.classList.remove('clean');
  const type = mr.mimeType || 'video/webm', ext = type.includes('mp4') ? 'mp4' : 'webm', url = URL.createObjectURL(new Blob(chunks, { type }));
  box.style.top = '50%'; box.style.bottom = 'auto'; box.style.transform = 'translate(-50%,-50%)';
  box.innerHTML = `<h3>✅ ${T('Your Short is ready', 'Votre Short est prêt')}</h3><video src="${url}" controls playsinline></video>
    <a class="go" href="${url}" download="cosmic-zoom-how-to-${SS.lang || 'en'}.${ext}">⬇️ ${T('Download', 'Télécharger')}</a><button class="ghost" data-t="again">${T('Record again', 'Recommencer')}</button>
    <p style="font-size:12px;margin-top:8px">${ext === 'webm' ? T('YouTube accepts this .webm file as it is.', 'YouTube accepte ce fichier .webm tel quel.') : ''}</p>`;
}

// ---------- frame-by-frame preview (?tutorial=zoom&fixed=30): window.zoomTourFrame(k) returns frame k as a JPEG ----------
window.zoomTourTimes = () => ({ B, END });
window.zoomTourFrame = k => {
  if (!offline.on) { offline.on = true; recording = true; fired = {}; places(); box.style.display = 'none'; document.body.classList.add('clean'); SS.cancelTween?.(); SS.cameraOverride = () => camAt(offline.t); }
  offline.t = k / FPS; window.renderStep(1); return can.toDataURL('image/jpeg', .9);
};
