// =====================================================================
// "How to play" Short maker (only loads with ?tutorial in the address).
// Plays a 45-second Space Quests tutorial by itself and records it as a 9:16 video (720×1280),
// with captions, sounds, the treasure hunt and the badges drawn on top of the real 3D view.
// Switch the explorer to FR first for a French version.
// =====================================================================
const SS = window.SS;
const fr = () => SS.lang === 'fr';
const T = (en, f) => (fr() ? f : en);
const W = 720, H = 1280, FPS = 30, LEN = 45;
const FONT = '"SF Pro Rounded","Segoe UI",system-ui,sans-serif';

// ---------- small panel to start the recording ----------
const css = document.createElement('style');
css.textContent = `#tutBox{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:90;width:min(420px,92vw);background:rgba(12,16,34,.97);border:1px solid #ffd27a;border-radius:18px;padding:18px;color:#e8ecff;font:15px/1.5 system-ui,sans-serif;text-align:center;box-shadow:0 16px 50px rgba(0,0,0,.6)}
#tutBox h3{margin:0 0 8px;color:#ffd27a}#tutBox p{margin:0 0 12px;color:#cfd6f5;font-size:14px}
#tutBox button,#tutBox a{display:inline-block;border:0;border-radius:999px;padding:11px 18px;font:700 15px system-ui;cursor:pointer;margin:4px;text-decoration:none}
#tutBox .go{background:#ffd27a;color:#241a00}#tutBox .ghost{background:rgba(255,255,255,.08);color:#fff;border:1px solid rgba(140,160,255,.35)}
#tutBox video{width:100%;max-height:50vh;border-radius:12px;background:#000;margin:8px 0}
#tutBox .bar{height:8px;background:rgba(255,255,255,.1);border-radius:9px;overflow:hidden;margin:10px 0}#tutBox .bar i{display:block;height:100%;background:#ffd27a;width:0}`;
document.head.appendChild(css);
const box = document.createElement('div'); box.id = 'tutBox'; document.body.appendChild(box);
function panel() {
  box.innerHTML = `<h3>🎬 ${T('"How to play" Short', 'Short « Comment jouer »')}</h3>
    <p>${T('Press Record: the explorer plays a 45-second Space Quests tutorial by itself and saves it as a vertical video for YouTube Shorts. Keep this tab in front while it records.', 'Appuyez sur Enregistrer : l\'explorateur joue tout seul un tutoriel de 45 secondes et le garde en vidéo verticale pour YouTube Shorts. Gardez cet onglet devant pendant l\'enregistrement.')}</p>
    <button class="go" data-t="rec">● ${T('Record (45 s)', 'Enregistrer (45 s)')}</button>
    <p style="font-size:12px;margin-top:8px">${T('Language follows the EN / FR switch.', 'La langue suit le bouton EN / FR.')}</p>`;
}
panel();
box.addEventListener('click', e => { const t = e.target.dataset?.t; if (t === 'rec') start(); if (t === 'again') panel(); });

// ---------- sounds (also recorded into the video) ----------
let actx, dest;
function tone(freq, at, len, vol = 0.12, type = 'sine') {
  if (!actx || !dest) return;
  const o = actx.createOscillator(), g = actx.createGain(), t0 = actx.currentTime + at;
  o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
  o.connect(g); g.connect(dest); g.connect(actx.destination); o.start(t0); o.stop(t0 + len + 0.05);
}
const chime = () => { tone(880, 0, .35); tone(1318.5, .11, .5); };
const blip = () => tone(1046.5, 0, .15, .06, 'triangle');
const fanfare = () => [523.25, 659.25, 783.99, 1046.5].forEach((f, k) => tone(f, k * .13, k === 3 ? .9 : .3, .11, 'triangle'));

// ---------- drawing helpers ----------
const can = document.createElement('canvas'); can.width = W; can.height = H;
const g = can.getContext('2d');
const ease = x => x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3);
const pop = x => { x = Math.max(0, Math.min(1, x)); return x < .7 ? (x / .7) * 1.12 : 1.12 - (x - .7) / .3 * .12; };
function card(x, y, w, h, r = 28, fill = 'rgba(12,16,40,.9)', stroke = 'rgba(255,210,122,.75)') {
  g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); if (stroke) { g.lineWidth = 3; g.strokeStyle = stroke; g.stroke(); }
}
function text(s, x, y, size, color = '#fff', weight = 800, align = 'center') {
  g.font = `${weight} ${size}px ${FONT}`; g.textAlign = align; g.textBaseline = 'middle';
  g.lineWidth = Math.max(4, size / 7); g.strokeStyle = 'rgba(0,0,0,.55)'; g.strokeText(s, x, y); g.fillStyle = color; g.fillText(s, x, y);
}
function wrap(s, x, y, maxW, size, color = '#fff', weight = 800, lh = 1.25) {
  g.font = `${weight} ${size}px ${FONT}`; const words = s.split(' '); const lines = []; let line = '';
  for (const w of words) { const test = line ? line + ' ' + w : w; if (g.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test; }
  lines.push(line);
  lines.forEach((l, i) => text(l, x, y + (i - (lines.length - 1) / 2) * size * lh, size, color, weight));
}
function caption(s, t0, t, y = 1110) {   // a pop-in caption at the bottom
  const k = pop((t - t0) / .45); if (k <= 0) return;
  g.save(); g.translate(W / 2, y); g.scale(k, k); card(-320, -70, 640, 140, 34, 'rgba(10,14,32,.88)'); wrap(s, 0, 0, 580, 38); g.restore();
}
function emoji(s, x, y, size, rot = 0, alpha = 1) {
  g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(rot); g.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 0); g.restore();
}

// ---------- camera helpers ----------
const V = () => new SS.camera.position.constructor();
function bodyPos(key) { const v = V(); SS.bodies?.[key]?.obj?.getWorldPosition(v); return v; }
const rotY = (v, a) => V().set(v.x * Math.cos(a) + v.z * Math.sin(a), v.y, -v.x * Math.sin(a) + v.z * Math.cos(a));
const smooth = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
function overPos(t) { return rotY(V().copy(SS.OVERVIEW_POS).multiplyScalar(.8), .1 * t); }
function satPos(t) {   // always on Saturn's sunny side
  const S = bodyPos('Saturn'), r = SS.bodies.Saturn.radius || 6, toSun = V().copy(S).negate().normalize();
  const a = -.75 + 1.1 * smooth((t - 21.5) / 11) + .02 * Math.max(0, t - 32.5);
  const d = rotY(toSun, a); d.y += .22; d.normalize();
  return { pos: V().copy(S).addScaledVector(d, r * 4.2), look: S };
}
// the whole camera path, as a function of the story time (the same in live and frame-by-frame recording)
function camAt(t) {
  let pos, look;
  if (t < 17) { pos = overPos(t); look = V(); }
  else if (t < 21.5) { const k = smooth((t - 17) / 4.5), a = overPos(17), b = satPos(21.5); pos = V().copy(a).lerp(b.pos, k); look = V().lerp(b.look, k); }
  else { const s = satPos(t); pos = s.pos; look = s.look; }
  SS.camera.up.set(0, 1, 0); SS.camera.position.copy(pos); SS.camera.lookAt(look); SS.controls?.target?.copy?.(look);
}
// where a 3D point lands in the 720×1280 picture
let crop = { sx: 0, sy: 0, cw: 1, ch: 1, sw: 1, sh: 1 };
function toPic(p) { const v = V().copy(p).project(SS.camera); const px = (v.x + 1) / 2 * crop.sw, py = (1 - v.y) / 2 * crop.sh; return { x: (px - crop.sx) / crop.cw * W, y: (py - crop.sy) / crop.ch * H }; }

// ---------- particles (star burst and confetti) ----------
let parts = [];
function burst(x, y, n, bits) { for (let k = 0; k < n; k++) { const a = Math.random() * Math.PI * 2, s = 300 + Math.random() * 500; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 200, r: Math.random() * 6, vr: (Math.random() - .5) * 8, e: bits[k % bits.length], life: 1.6, size: 34 + Math.random() * 18 }); } }
function rain(n, bits) { for (let k = 0; k < n; k++) parts.push({ x: Math.random() * W, y: -40 - Math.random() * 500, vx: (Math.random() - .5) * 60, vy: 260 + Math.random() * 200, r: 0, vr: (Math.random() - .5) * 4, e: bits[k % bits.length], life: 4, size: 38 }); }
function drawParts(dt) {
  parts = parts.filter(p => (p.life -= dt) > 0);
  for (const p of parts) { p.vy += 500 * dt * (p.life < 3.9 ? 1 : 0); p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; emoji(p.e, p.x, p.y, p.size, p.r, Math.min(1, p.life)); }
}

// ---------- the 45-second story ----------
let t0 = 0, last = 0, fired = {}, recording = false;
const once = (k, f) => { if (!fired[k]) { fired[k] = 1; f(); } };
// story time: real time while recording live, or frame number / 30 when rendering frame by frame
const offline = { on: false, t: 0 };
const storyT = () => offline.on ? offline.t : (performance.now() - t0) / 1000;
function frame() {
  if (!recording) return;
  requestAnimationFrame(frame);
  const t = storyT(), bar = box.querySelector('.bar i'); if (bar) bar.style.width = Math.min(100, t / LEN * 100) + '%';
  if (t >= LEN) stop();
}
// drawing, straight after the explorer renders each 3D frame
{ const r = SS.renderer, orig = r.render.bind(r);
  r.render = (scene, cam) => { orig(scene, cam); if (recording && cam === SS.camera) compose(storyT()); }; }
function compose(t) {
  const dt = offline.on ? 1 / FPS : Math.max(0, Math.min(.1, t - last)); last = t;
  // the 3D view, cropped to 9:16
  const src = SS.renderer.domElement, sw = src.width, sh = src.height;
  let cw = sw, ch = sw * H / W; if (ch > sh) { ch = sh; cw = sh * W / H; }
  crop = { sx: (sw - cw) / 2, sy: (sh - ch) / 2, cw, ch, sw: src.clientWidth ? sw : sw, sh };
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  g.drawImage(src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, W, H);

  // scene 1: the question
  if (t < 5.2) {
    const k = pop(t / .6);
    g.save(); g.translate(W / 2, 330); g.scale(k, k);
    wrap(T('Can you find the treasure hidden in space?', 'Sauras-tu trouver le trésor caché dans l\'espace ?'), 0, 0, 600, 64);
    g.restore(); emoji('🚀', W / 2, 520 - Math.sin(t * 3) * 14, 110);
    once('s1', blip);
  }
  // scene 2: the clue card
  if (t >= 5 && t < 13.2) {
    once('s2', blip);
    const k = ease((t - 5) / .6), y = 360 + (1 - k) * 700;
    card(60, y, 600, 470);
    text('🗺️ ' + T('SPACE QUESTS · WEEK 1', 'QUÊTES SPATIALES · SEMAINE 1'), W / 2, y + 60, 30, '#ffd27a');
    text('0 / 20', W / 2, y + 112, 30, '#7cf', 700);
    card(100, y + 160, 520, 190, 22, 'rgba(255,255,255,.07)', 'rgba(124,204,255,.5)');
    text(T('CLUE', 'INDICE'), W / 2, y + 198, 24, '#7cf');
    wrap(T('"The planet with the most beautiful rings."', '« La planète aux plus beaux anneaux. »'), W / 2, y + 275, 470, 38, '#fff', 800);
    text(T('20 new clues every week', '20 nouveaux indices chaque semaine'), W / 2, y + 410, 28, '#cfd6f5', 700);
  }
  // scene 3: search and fly
  if (t >= 13 && t < 22) {
    once('s3', blip);
    const word = 'Saturn', n = Math.max(0, Math.min(word.length, Math.floor((t - 13.6) / .3)));
    if (n > (fired.typed || 0)) { fired.typed = n; tone(1400, 0, .05, .04, 'square'); }
    card(60, 200, 600, 96, 48, 'rgba(12,16,40,.92)', 'rgba(140,160,255,.7)');
    text('🔍', 120, 248, 40, '#fff', 400);
    text(word.slice(0, n) + (Math.floor(t * 2) % 2 && n < word.length ? '|' : ''), 160, 248, 40, '#fff', 700, 'left');
    if (t > 15.6 && t < 17.4) { card(60, 310, 600, 86, 22, 'rgba(255,210,122,.95)', null); text('🪐 Saturn', W / 2, 353, 36, '#241a00'); }
    if (t > 16.8 && t < 17.4) emoji('👆', 470 + (17.4 - t) * 120, 390, 70);
    caption(T('Find the place yourself 🔭', 'Trouve l\'endroit toi-même 🔭'), 13.3, t);
  }
  // scene 4: look around, hot or cold, tap the treasure
  if (t >= 21.5 && t < 24) { const sp = toPic(bodyPos('Saturn')); g.globalAlpha = smooth((t - 21.5) / .5) * smooth((24 - t) / .5); text('Saturn', sp.x, sp.y + 230, 40, '#ffd27a'); g.globalAlpha = 1; }
  if (t >= 22 && t < 33.5) {
    const mood = t < 25.5 ? 0 : t < 28.5 ? 1 : 2;
    const em = ['🥶', '🧑‍🚀', '🤩'][mood], msg = [T('Cold... turn around!', 'Froid... tourne !'), T('Warmer...', 'Tu chauffes...'), T('Hot! Tap the sparkle!', 'Brûlant ! Touche l\'étincelle !')][mood];
    once('m' + mood, blip);
    card(60, 150, 600, 130, 34);
    const wob = mood === 0 ? Math.sin(t * 40) * 3 : mood === 1 ? Math.sin(t * 4) * 6 : -Math.abs(Math.sin(t * 6)) * 14;
    emoji(em, 140 + (mood === 0 ? wob : 0), 215 + (mood ? wob : 0), 72);
    text(msg, 400, 215, 38, mood === 2 ? '#ffd27a' : '#fff', 800);
    const sp = toPic(bodyPos('Saturn')), tx = Math.min(640, sp.x + 150), ty = Math.max(380, sp.y - 120);
    if (t >= 28.5 && t < 31.3) { const s = 1 + Math.sin(t * 8) * .15; g.save(); g.globalAlpha = .55; g.fillStyle = '#ffd27a'; g.beginPath(); g.arc(tx, ty, 60 * s, 0, 7); g.fill(); g.restore(); emoji('✨', tx, ty, 90 * s); }
    if (t >= 29.6 && t < 31.3) { const k = ease((t - 29.6) / 1.4); emoji('👆', 640 - (640 - tx - 10) * k, 1000 - (1000 - ty - 60) * k, 90); }
    if (t >= 31.3) once('found', () => { burst(tx, ty, 34, ['⭐', '✨', '🪐', '🌟', '💫']); chime(); });
    if (t >= 31.3) caption(T('You found it! ✨ 1 / 20', 'Trouvé ! ✨ 1 / 20'), 31.3, t, 980);
    else if (t < 28.5) caption(T('Drag to look around the planet', 'Fais tourner la vue autour de la planète'), 22.3, t);
  }
  // scene 5: badges and ranks
  if (t >= 33.5 && t < 40.2) {
    once('badge', () => { fanfare(); rain(40, ['⭐', '🎉', '🪐', '🏅', '✨']); });
    const k = pop((t - 33.5) / .6);
    g.save(); g.translate(W / 2, 250); g.rotate((1 - ease((t - 33.5) / 1.2)) * -3); g.scale(k, k); emoji('🏅', 0, 0, 150); g.restore();
    wrap(T('Find all 20 to win the badge!', 'Trouve les 20 pour gagner le badge !'), W / 2, 420, 600, 46);
    const ranks = [['🧑‍🚀', T('Space Cadet', 'Cadet de l\'espace')], ['🚀', T('Rocket Pilot', 'Pilote de fusée')], ['🧭', T('Star Navigator', 'Navigateur des étoiles')], ['🌌', T('Galaxy Commander', 'Commandant galactique')], ['👑', T('Cosmic Admiral', 'Amiral cosmique')]];
    ranks.forEach(([e, n], i) => {
      const a = ease((t - 34.3 - i * .45) / .4); if (a <= 0) return;
      const y = 540 + i * 96; g.save(); g.globalAlpha = a; g.translate((1 - a) * 200, 0);
      card(120, y - 40, 480, 80, 24, i === 4 ? 'rgba(255,210,122,.25)' : 'rgba(12,16,40,.85)', i === 4 ? '#ffd27a' : 'rgba(140,160,255,.45)');
      emoji(e, 170, y, 46); text(n, 395, y, fr() ? 29 : 34, '#fff', 800); g.restore();
      once('r' + i, blip);
    });
  }
  // scene 6: every Monday + where to play
  if (t >= 40 && t <= LEN) {
    const k = pop((t - 40) / .5);
    g.save(); g.translate(W / 2, 330); g.scale(k, k); emoji('🌟', 0, -120, 110);
    wrap(T('A new quest every Monday!', 'Une nouvelle quête chaque lundi !'), 0, 40, 600, 56); g.restore();
    if (t > 41) { const a = ease((t - 41) / .5); g.globalAlpha = a; card(60, 820, 600, 200, 30);
      text(T('Play free in your browser', 'Joue gratuitement dans ton navigateur'), W / 2, 870, fr() ? 27 : 32, '#ffd27a');
      text('midnightsatellite.github.io/space', W / 2, 925, 32, '#fff', 800);
      text(T('Link in description', 'Lien en description'), W / 2, 975, 28, '#cfd6f5', 700); g.globalAlpha = 1; }
  }
  drawParts(dt);
  // channel tag
  g.font = `700 26px ${FONT}`; g.textAlign = 'right'; g.textBaseline = 'alphabetic';
  g.fillStyle = 'rgba(0,0,0,.6)'; g.fillText('@MidnightSatellite', W - 28, H - 36); g.fillStyle = '#fff'; g.fillText('@MidnightSatellite', W - 30, H - 38);

}

// ---------- recording ----------
let mr, chunks = [];
function pickType() { return ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4;codecs=avc1', 'video/mp4'].find(x => window.MediaRecorder?.isTypeSupported?.(x)) || ''; }
async function start() {
  if (!window.MediaRecorder || !can.captureStream) { box.innerHTML = `<h3>${T('Not supported here', 'Non disponible ici')}</h3><p>${T('Please use Chrome or Safari on a computer.', 'Utilisez Chrome ou Safari sur ordinateur.')}</p>`; return; }
  document.body.classList.add('clean');   // hide the explorer's interface
  SS.cancelTween?.(); SS.cameraOverride = () => camAt(storyT()); fired = {}; parts = []; t0 = performance.now(); camAt(0);
  box.innerHTML = `<h3>🎬 ${T('Getting ready...', 'Préparation...')}</h3><div class="bar"><i></i></div><p>${T('Keep this tab in front.', 'Gardez cet onglet devant.')}</p>`;
  box.style.top = 'auto'; box.style.bottom = '16px'; box.style.transform = 'translateX(-50%)';
  actx = new (window.AudioContext || window.webkitAudioContext)(); dest = actx.createMediaStreamDestination();
  if (actx.state === 'suspended') await actx.resume().catch(() => {});
  { const k = actx.createOscillator(), kg = actx.createGain(); kg.gain.value = 0.0001; k.connect(kg); kg.connect(dest); k.start(); }   // keeps the sound track running
  await new Promise(r => setTimeout(r, 1500));
  const stream = new MediaStream([...can.captureStream(FPS).getVideoTracks(), ...dest.stream.getAudioTracks()]);
  const type = pickType(); chunks = [];
  try { mr = new MediaRecorder(stream, type ? { mimeType: type, videoBitsPerSecond: 8e6 } : undefined); } catch { mr = new MediaRecorder(stream); }
  mr.ondataavailable = e => e.data.size && chunks.push(e.data);
  mr.onstop = done;
  box.querySelector('h3').textContent = '● ' + T('Recording...', 'Enregistrement...');
  mr.start(500); recording = true; t0 = performance.now(); last = 0; requestAnimationFrame(frame);
}
function stop() { if (!recording) return; recording = false; SS.cameraOverride = null; mr.stop(); }
function done() {
  document.body.classList.remove('clean');
  const type = mr.mimeType || 'video/webm', ext = type.includes('mp4') ? 'mp4' : 'webm';
  const url = URL.createObjectURL(new Blob(chunks, { type }));
  box.style.top = '50%'; box.style.bottom = 'auto'; box.style.transform = 'translate(-50%,-50%)';
  box.innerHTML = `<h3>✅ ${T('Your Short is ready', 'Votre Short est prêt')}</h3><video src="${url}" controls playsinline></video>
    <a class="go" href="${url}" download="space-quests-how-to-play-${SS.lang || 'en'}.${ext}">⬇️ ${T('Download', 'Télécharger')}</a><button class="ghost" data-t="again">${T('Record again', 'Recommencer')}</button>
    <p style="font-size:12px;margin-top:8px">${ext === 'webm' ? T('YouTube accepts this .webm file as it is.', 'YouTube accepte ce fichier .webm tel quel.') : ''}</p>`;
}

// ---------- frame-by-frame rendering (used with ?tutorial&fixed=30 to make a perfectly smooth video) ----------
window.tutorialFrame = k => {
  if (!offline.on) { offline.on = true; recording = true; fired = {}; parts = []; last = 0; box.style.display = 'none'; document.body.classList.add('clean'); SS.cancelTween?.(); SS.cameraOverride = () => camAt(offline.t); }
  offline.t = k / FPS; window.renderStep(1); return can.toDataURL('image/jpeg', 0.92);
};
