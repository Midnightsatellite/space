// Galaxy art shared by the galaxy map in the main app (cosmicweb.js) and the technical page (galaxies.html):
// small procedural pictures of spiral, elliptical and irregular galaxies, drawn as sprites that fade in
// when the camera gets close, so dots turn into real-looking galaxies.
import * as THREE from 'three';

function canvasTex(draw) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d'); x.globalCompositeOperation = 'lighter'; draw(x, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const glow = (x, c, r, col, a) => { const g = x.createRadialGradient(c, c, 0, c, c, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(0, 0, 256, 256); };
const dot = (x, px, py, r, col, a) => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); };

function spiral(seed, arms, armCol, coreCol, bar) {
  return canvasTex((x, c) => {
    const R = rng(seed);
    glow(x, c, 120, armCol, .12);
    for (let a = 0; a < arms; a++) for (let i = 0; i < 900; i++) {
      const t = R() * 3.4, r = 14 + 30 * Math.exp(0.42 * t) * (bar ? 0.8 : 1), th = t * 1.9 + a * Math.PI * 2 / arms + (R() - .5) * .45;
      if (r > 118) continue;
      const px = c + Math.cos(th) * r + (R() - .5) * 6, py = c + Math.sin(th) * r + (R() - .5) * 6;
      const hot = R() < .12;
      dot(x, px, py, hot ? 3.2 : 2 + R() * 2, hot ? '255,140,210' : armCol, hot ? .55 : .22 + R() * .2);
    }
    if (bar) { x.save(); x.translate(c, c); x.rotate(seed); x.scale(1, .28); glow(x, 0, 34, coreCol, .7); x.restore(); }
    glow(x, c, 40, coreCol, .9); glow(x, c, 14, '255,255,245', 1);
  });
}
function elliptical(seed, col) {
  return canvasTex((x, c) => {
    const R = rng(seed);
    glow(x, c, 120, col, .55); glow(x, c, 60, col, .7); glow(x, c, 22, '255,250,235', 1);
    for (let i = 0; i < 160; i++) { const r = Math.abs(R() + R() - 1) * 110, th = R() * 6.283; dot(x, c + Math.cos(th) * r, c + Math.sin(th) * r, 1.6, '255,235,200', .35); }
  });
}
function irregular(seed) {
  return canvasTex((x, c) => {
    const R = rng(seed);
    glow(x, c, 90, '120,170,255', .25);
    for (let k = 0; k < 9; k++) { const px = c + (R() - .5) * 120, py = c + (R() - .5) * 90; glow2(x, px, py, 20 + R() * 26, R() < .4 ? '255,130,200' : '140,200,255', .5); }
  });
}
function glow2(x, px, py, r, col, a) { dot(x, px, py, r, col, a); }

let TEX = null;
export function galaxyTextures() {
  if (TEX) return TEX;
  TEX = {
    spiral: [spiral(3, 2, '120,170,255', '255,220,160', false), spiral(7, 2, '150,210,255', '255,205,150', true), spiral(11, 4, '170,150,255', '255,215,170', false), spiral(17, 3, '110,220,240', '255,225,180', false)],
    ell: [elliptical(5, '255,205,140'), elliptical(9, '255,180,150'), elliptical(13, '255,225,175')],
    irr: [irregular(21), irregular(23)],
  };
  return TEX;
}

// items: [{ p: Vector3 in Mpc, type: 'spiral'|'ell'|'irr', size: Mpc, seed }]; K: scene units per Mpc
// returns { group, update(cameraPosInMpc) }
export function galaxySprites(items, K = 1) {
  const T = galaxyTextures(), group = new THREE.Group(), list = [];
  for (const it of items) {
    const r = rng(it.seed || 1), arr = T[it.type], map = arr[(r() * arr.length) | 0];
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, rotation: r() * Math.PI * 2 }));
    const tilt = it.type === 'ell' ? .65 + r() * .35 : .3 + r() * .7;   // a squashed sprite reads as a tilted disc
    m.scale.set(it.size * K, it.size * K * tilt, 1); m.position.copy(it.p).multiplyScalar(K); m.visible = false;
    group.add(m); list.push({ m, p: it.p, near: it.size * 45, far: it.size * 110, base: it.type === 'ell' ? .7 : .9 });
  }
  let i0 = 0;
  const update = cam => {   // spread the work over a few frames
    const n = Math.ceil(list.length / 3);
    for (let i = 0; i < n; i++, i0 = (i0 + 1) % list.length) {
      const s = list[i0], d = cam.distanceTo(s.p), f = d <= s.near ? 1 : d >= s.far ? 0 : (s.far - d) / (s.far - s.near);
      s.m.material.opacity = f * s.base; s.m.visible = f > .01;
    }
  };
  return { group, update };
}

// a list of galaxies worth drawing: named ones, a giant elliptical at each cluster's heart plus bright members, and nearby field galaxies
export function pickGalaxies({ named = [], clusters = [], field = [], rand = Math.random }) {
  const out = [];
  let s = 100;
  for (const g of named) out.push({ ...g, seed: s++ });
  for (const c of clusters) {
    out.push({ p: c.p.clone(), type: 'ell', size: .35 + c.sg * .03, seed: s++ });
    const n = Math.min(40, Math.round(c.N / 60));
    for (let i = 0; i < n; i++) {
      const k = c.sg * (.25 + rand() * .9), g = () => (rand() + rand() + rand() - 1.5) * 1.6;
      out.push({ p: c.p.clone().add(new THREE.Vector3(g() * k, g() * k, g() * k)), type: rand() < .7 ? 'ell' : 'spiral', size: .07 + rand() * .1, seed: s++ });
    }
  }
  for (const p of field) out.push({ p, type: rand() < .72 ? 'spiral' : rand() < .5 ? 'irr' : 'ell', size: .05 + rand() * .08, seed: s++ });
  return out;
}

// stretch a cluster into a slightly flattened, tilted shape instead of a perfect ball
export function clusterShape(rand) {
  const e = new THREE.Euler(rand() * 6.28, rand() * 6.28, rand() * 6.28), ax = new THREE.Vector3(1, .6 + .3 * rand(), .4 + .3 * rand());
  return v => v.multiply(ax).applyEuler(e);
}
