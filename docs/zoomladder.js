// =====================================================================
// One continuous zoom: Solar System → Milky Way → Local Group → galaxy map, and back.
// Each map keeps its own scale. When you zoom out past the edge of one, the camera hands over to the
// next one, centred on where you came from (the Sun in the Milky Way, the Milky Way in the Local Group,
// the Local Group in the galaxy map); zoom in on that spot and you go back down. Maps you are not in
// are hidden, so they never float around as separate islands.
// =====================================================================
import * as THREE from 'three';
const SS = window.SS;
const { scene, camera, controls, bodies, sim, focusSel, renderer } = SS;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- the levels ----------
const mwHold = bodies.MilkyWay.obj;                 // "Where are we?" Milky Way (R = 1500)
const lgHold = bodies.LocalGroup.obj.parent;        // Local Group (1 million ly = 900 units)
const collHold = bodies.Collision.obj;              // Milky Way meets Andromeda
const cwHold = SS.cosmicWeb.hold;                   // galaxy map (1 Mpc = 12 units)
const C1 = mwHold.getWorldPosition(V()), C2 = lgHold.getWorldPosition(V()), C3 = cwHold.getWorldPosition(V()), CC = collHold.getWorldPosition(V());

// the Sun's ring on the Milky Way map (the only "star" label there)
let sunObj = null;
mwHold.traverse(o => { if (!sunObj && o.isCSS2DObject && o.element.classList.contains('star')) sunObj = o.parent; });
if (!sunObj) { sunObj = new THREE.Object3D(); mwHold.add(sunObj); }
bodies.ZL_Sun = { obj: sunObj, radius: 20, view: 140, selfLit: true };
const lgAnchor = new THREE.Object3D(); lgHold.add(lgAnchor);
bodies.ZL_LG = { obj: lgAnchor, radius: 150, view: 700, selfLit: true };

// ---------- hide the maps you are not in ----------
// each map gets a wrapper we can switch off, so true-scale mode keeps its own on/off switch on the map itself
const wrap = hold => { const w = new THREE.Group(); scene.add(w); w.add(hold); return w; };
const ISLANDS = [{ c: C1, w: wrap(mwHold) }, { c: C2, w: wrap(lgHold) }, { c: C3, w: wrap(cwHold) }, { c: CC, w: wrap(collHold) }];
const CENTRES = [V(0, 0, 0), C1, C2, C3, CC];
const nearest = p => { let best = 0, bd = Infinity; CENTRES.forEach((c, i) => { const d = p.distanceTo(c); if (d < bd) { bd = d; best = i; } }); return best; };
const fp = V();
sim.push(() => {
  const camL = nearest(camera.position), k = SS.getFocus(), B = bodies[k];
  const focL = B ? nearest(B.obj.getWorldPosition(fp)) : 0;
  ISLANDS.forEach((s, i) => { s.w.visible = camL === i + 1 || focL === i + 1; });
});

// ---------- caption + quick fade at each hand-over ----------
const cap = document.createElement('div');
cap.style.cssText = 'position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:20;pointer-events:none;background:rgba(10,14,30,.8);border:1px solid rgba(255,210,122,.45);color:#ffe3a8;border-radius:999px;padding:7px 16px;font-size:14px;white-space:nowrap;opacity:0;transition:opacity .4s';
document.body.appendChild(cap);
const veil = document.createElement('div');
veil.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:19;transition:opacity .18s';
document.body.appendChild(veil);
const NAMES = {
  0: ['The Solar System and nearby stars', 'Le Système solaire et les étoiles proches'],
  1: ['Our galaxy, the Milky Way (☀ = the Sun)', 'Notre galaxie, la Voie lactée (☀ = le Soleil)'],
  2: ['The Local Group of galaxies', 'Le Groupe local de galaxies'],
  3: ['The galaxy map: the cosmic web', 'La carte des galaxies : la toile cosmique'],
};
let capT = 0;
function announce(level, out) {
  const fr = SS.lang === 'fr', n = NAMES[level][fr ? 1 : 0];
  cap.textContent = (out ? (fr ? '🔭 On dézoome · ' : '🔭 Zooming out · ') : (fr ? '🔍 On zoome · ' : '🔍 Zooming in · ')) + n;
  cap.style.opacity = '1'; clearTimeout(capT); capT = setTimeout(() => { cap.style.opacity = '0'; }, 2600);
  veil.style.opacity = '.55'; setTimeout(() => { veil.style.opacity = '0'; }, 180);
}

// ---------- the hand-over ----------
function jump(key, target, dist, level, out) {
  const dir = camera.position.clone().sub(controls.target).normalize();
  const oldT = controls.target.clone();
  SS.flyTo(key); SS.cancelTween();
  if ([...focusSel.options].some(o => o.value === key)) focusSel.value = key;
  const cam = target.clone().addScaledVector(dir, dist);
  // the app moves the camera with the focused object each frame; cancel that one-off jump
  if (key !== 'overview' && key !== 'deep') cam.sub(target.clone().sub(oldT));
  camera.position.copy(cam); controls.target.copy(target);
  announce(level, out);
  cool = performance.now() + 700;
}

// only react to the user's own zooming (mouse wheel, trackpad, pinch), never to menu flights
let lastZoom = 0, cool = 0;
const el = renderer.domElement;
el.addEventListener('wheel', () => { lastZoom = performance.now(); }, { passive: true });
el.addEventListener('touchmove', e => { if (e.touches.length === 2) lastZoom = performance.now(); }, { passive: true });

const S12 = 10, S23 = 2935.4 / 12;      // how many units of the smaller map make one unit of the next one
const tg = V(), sunW = V();
sim.push(() => {
  const now = performance.now();
  if (now - lastZoom > 700 || now < cool || SS.cameraOverride) return;
  tg.copy(controls.target);
  const d = camera.position.distanceTo(tg);
  const L = nearest(camera.position);
  sunObj.getWorldPosition(sunW);
  if (L === 0) {                                   // Solar System: zoom out far enough and the Milky Way appears around the Sun
    if (tg.length() < 2500 && camera.position.length() > 5200) jump('ZL_Sun', sunW.clone(), Math.min(Math.max(camera.position.length() / 5.8, 700), 1600), 1, true);
  } else if (L === 1) {
    if (tg.distanceTo(sunW) < 90 && d < 110) jump('overview', V(0, 0, 0), Math.max(d * 20, 1200), 0, false);
    else if (camera.position.distanceTo(C1) > 6800) jump('ZL_LG', C2.clone(), camera.position.distanceTo(C1) / S12, 2, true);
  } else if (L === 2) {
    if (tg.distanceTo(C2) < 300 && d < 420) jump('ZL_Sun', sunW.clone(), d * S12, 1, false);   // aim at the Sun, so zooming in leads home
    else if (camera.position.distanceTo(C2) > 9200) jump('CW_MilkyWay', C3.clone(), camera.position.distanceTo(C2) / S23, 3, true);
  } else if (L === 3) {
    if (tg.distanceTo(C3) < 30 && d < 20) jump('ZL_LG', C2.clone(), d * S23, 2, false);
  }
});

// ---------- info cards for the two new stops ----------
const { info } = SS.cosmos;
info('ZL_Sun', 'You are here: the Sun in the Milky Way', 'Our place in the galaxy', 'about 26,700 light-years from the centre',
  'Every star you saw around the Solar System is a close neighbour inside this small patch of the Milky Way. Keep zooming out to see our galaxy among its neighbours, or zoom back in to return to the planets.');
info('ZL_LG', 'The Local Group', 'Our neighbourhood of galaxies', 'about 10 million light-years across',
  'The Milky Way, Andromeda and dozens of small galaxies. Keep zooming out to see the Local Group inside the cosmic web, or zoom in to go back to the Milky Way.');
SS.i18nAdd?.({
  name: { 'You are here: the Sun in the Milky Way': 'Vous êtes ici : le Soleil dans la Voie lactée', 'The Local Group': 'Le Groupe local' },
  cat: { 'Our place in the galaxy': 'Notre place dans la galaxie' },
  dist: { 'about 26,700 light-years from the centre': 'à environ 26 700 années-lumière du centre' },
  fact: {
    ZL_Sun: 'Toutes les étoiles vues autour du Système solaire sont de proches voisines dans ce petit coin de la Voie lactée. Continuez à dézoomer pour voir notre galaxie parmi ses voisines, ou zoomez pour revenir aux planètes.',
    ZL_LG: 'La Voie lactée, Andromède et des dizaines de petites galaxies. Continuez à dézoomer pour voir le Groupe local dans la toile cosmique, ou zoomez pour revenir à la Voie lactée.',
  },
});
