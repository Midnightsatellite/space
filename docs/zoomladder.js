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
SS.zoomLadder = { C1, C2, C3, sunObj };   // for the cosmic-zoom video recorder (zoomtour.js)
const lgAnchor = new THREE.Object3D(); lgHold.add(lgAnchor);
bodies.ZL_LG = { obj: lgAnchor, radius: 150, view: 700, selfLit: true };

// ---------- hide the maps you are not in ----------
// each map gets a wrapper we can switch off, so true-scale mode keeps its own on/off switch on the map itself
const wrap = hold => { const w = new THREE.Group(); scene.add(w); w.add(hold); return w; };
const ISLANDS = [{ c: C1, w: wrap(mwHold) }, { c: C2, w: wrap(lgHold) }, { c: C3, w: wrap(cwHold) }, { c: CC, w: wrap(collHold) }];
const CENTRES = [V(0, 0, 0), C1, C2, C3, CC];
// the Solar System and everything around it (stars, nebulae, nearby galaxies) is the "home" map:
// gather it in one group so it can be hidden too. Lights, the sky and things that follow the camera stay put.
const home = new THREE.Group(); scene.add(home);
const keep = new Set([home, ...ISLANDS.map(s => s.w)]);
function sweep() {
  for (const c of [...scene.children]) {
    if (keep.has(c)) continue;
    if (c.geometry && !c.geometry.boundingSphere) c.geometry.computeBoundingSphere?.();
    if (c.isLight || c.isCamera || (c.geometry?.boundingSphere?.radius || 0) > 5000 || (c.isLine && c.material?.isLineDashedMaterial)
      || c.position.distanceTo(camera.position) < 1 || c.position.length() > 6000) { keep.add(c); continue; }
    home.add(c);
  }
}
sweep();
// labels ignore hidden parents, so switch the labels of a hidden map off as well (on a spare layer the camera never sees)
function labels(group, on) {
  group.traverse(o => {
    if (!o.isCSS2DObject) return;
    if (!on) { if (o.userData.zlMask === undefined) o.userData.zlMask = o.layers.mask; o.layers.set(7); }
    else if (o.userData.zlMask !== undefined) { o.layers.mask = o.userData.zlMask; delete o.userData.zlMask; }
  });
}
const AREAS = [{ w: home }, ...ISLANDS];
const nearest = p => { let best = 0, bd = Infinity; CENTRES.forEach((c, i) => { const d = p.distanceTo(c); if (d < bd) { bd = d; best = i; } }); return best; };
const fp = V();
let frame = 0;
sim.push(() => {
  sweep();
  const camL = nearest(camera.position), k = SS.getFocus(), B = bodies[k];
  const focL = B ? nearest(B.obj.getWorldPosition(fp)) : 0;
  frame++;
  AREAS.forEach((s, i) => {
    const on = camL === i || focL === i;
    if (on !== s.on || (!on && frame % 60 === 0)) labels(s.w, on);   // re-check now and then for labels added later
    s.on = on; s.w.visible = on;
  });
  SS.zoomLadder.homeOn = AREAS[0].on;   // sky things that follow the camera (meteor shower names) only belong at home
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
  cap.textContent = (out === 'home' ? (fr ? '🏠 Retour à la maison · ' : '🏠 Back home · ') : out ? (fr ? '🔭 On dézoome · ' : '🔭 Zooming out · ') : (fr ? '🔍 On zoome · ' : '🔍 Zooming in · ')) + n;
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

// click a "you are here" label: fly in close, then drop into the smaller map
const diveAnchor = new THREE.Object3D(); cwHold.add(diveAnchor);
bodies.ZL_SSin = { obj: sunObj, radius: 10, view: 70, selfLit: true };
bodies.ZL_MWin = { obj: lgAnchor, radius: 80, view: 330, selfLit: true };
bodies.ZL_LGin = { obj: diveAnchor, radius: 6, view: 24, selfLit: true };

// only react to the user's own zooming (mouse wheel, trackpad, pinch), never to menu flights
let lastZoom = 0, cool = 0;
const el = renderer.domElement;
el.addEventListener('wheel', () => { lastZoom = performance.now(); }, { passive: true });
el.addEventListener('touchmove', e => { if (e.touches.length === 2) lastZoom = performance.now(); }, { passive: true });

const S12 = 10, S23 = 2935.4 / 12;      // how many units of the smaller map make one unit of the next one
const tg = V(), sunW = V();
const tall = () => innerWidth < innerHeight ? 1.8 : 1;   // a phone held upright sees less sideways, so stand further back
sim.push(() => {
  const now = performance.now();
  if (now < cool || SS.cameraOverride) return;
  tg.copy(controls.target);
  const d = camera.position.distanceTo(tg);
  const L = nearest(camera.position);
  sunObj.getWorldPosition(sunW);
  const f = SS.getFocus();   // a dive from a label click, once the flight has arrived
  if (f === 'ZL_SSin' && tg.distanceTo(sunW) < 3 && d < 90) return jump('overview', V(0, 0, 0), 450, 0, false);
  if (f === 'ZL_MWin' && tg.distanceTo(C2) < 6 && d < 420) return jump('ZL_Sun', sunW.clone(), 3200, 1, false);
  if (f === 'ZL_LGin' && tg.distanceTo(C3) < 2 && d < 30) return jump('ZL_LG', C2.clone(), 5200, 2, false);
  if (now - lastZoom > 700) return;
  if (L === 0) {                                   // Solar System: zoom out far enough and the Milky Way appears around the Sun
    if (tg.length() < 2500 && camera.position.length() > 5200) jump('ZL_Sun', sunW.clone(), Math.min(Math.max(camera.position.length() / 5.8, 700), 1600) * tall(), 1, true);
  } else if (L === 1) {
    if (tg.distanceTo(sunW) < 90 && d < 110) jump('overview', V(0, 0, 0), Math.max(d * 6, 420), 0, false);
    else if (camera.position.distanceTo(C1) > 6800) jump('ZL_LG', C2.clone(), camera.position.distanceTo(C1) / S12, 2, true);
  } else if (L === 2) {
    if (tg.distanceTo(C2) < 300 && d < 420) jump('ZL_Sun', sunW.clone(), d * S12, 1, false);   // aim at the Sun, so zooming in leads home
    else if (camera.position.distanceTo(C2) > 9200) jump('CW_MilkyWay', C3.clone(), camera.position.distanceTo(C2) / S23, 3, true);
  } else if (L === 3) {
    if (tg.distanceTo(C3) < 30 && d < 20) jump('ZL_LG', C2.clone(), d * S23, 2, false);
  }
});

// ---------- buttons: one level out / one level in (works the same on a phone and a computer) ----------
const bar = document.createElement('div');
bar.style.cssText = 'position:fixed;right:12px;bottom:150px;z-index:20;display:flex;flex-direction:column;gap:8px';
const mkBtn = (txt) => { const b = document.createElement('button'); b.textContent = txt;
  b.style.cssText = 'width:52px;height:52px;border-radius:50%;border:1px solid rgba(255,210,122,.55);background:rgba(10,14,30,.85);color:#ffe3a8;font-size:22px;line-height:1;cursor:pointer;display:grid;place-items:center;padding:0;-webkit-tap-highlight-color:transparent';
  bar.appendChild(b); return b; };
const bOut = mkBtn('🔭'), bIn = mkBtn('🔍'), bHome = mkBtn('🏠');
document.body.appendChild(bar);
const level = () => { const L = nearest(camera.position); return L === 4 ? 2 : L; };   // the Milky Way–Andromeda collision sits at Local Group level
function stepOut() {
  const L = level(); sunObj.getWorldPosition(sunW);
  if (L === 0) jump('ZL_Sun', sunW.clone(), 1100 * tall(), 1, true);
  else if (L === 1) jump('ZL_LG', C2.clone(), 800 * tall(), 2, true);
  else if (L === 2) jump('CW_MilkyWay', C3.clone(), 40, 3, true);
}
function stepIn() {
  const L = level(); sunObj.getWorldPosition(sunW);
  if (L === 3) jump('ZL_LG', C2.clone(), 4200, 2, false);
  else if (L === 2) jump('ZL_Sun', sunW.clone(), 3200, 1, false);
  else if (L === 1) jump('overview', V(0, 0, 0), 450, 0, false);
}
function goHome() {   // straight back to the Solar System from anywhere
  if (level() === 0) { SS.go ? SS.go('overview') : SS.flyTo('overview'); announce(0, 'home'); }
  else jump('overview', V(0, 0, 0), 450, 0, 'home');
}
bOut.addEventListener('click', stepOut); bIn.addEventListener('click', stepIn); bHome.addEventListener('click', goHome);
const TIPS = { out: ['Zoom out one level', 'Dézoomer d\'un niveau'], in: ['Zoom in one level', 'Zoomer d\'un niveau'], home: ['Home: back to the Solar System', 'Maison : retour au Système solaire'] };
sim.push(() => {   // grey out a button at either end of the ladder, and keep the tips in the right language
  const L = level(), fr = SS.lang === 'fr' ? 1 : 0;
  bOut.disabled = L === 3; bIn.disabled = L === 0;
  bOut.style.opacity = L === 3 ? '.35' : '1'; bIn.style.opacity = L === 0 ? '.35' : '1';
  bOut.title = bOut.ariaLabel = TIPS.out[fr]; bIn.title = bIn.ariaLabel = TIPS.in[fr]; bHome.title = bHome.ariaLabel = TIPS.home[fr];
  bar.style.display = SS.cameraOverride ? 'none' : 'flex';
});

// ---------- short "how to use" bubble: once for new visitors, and any time from the ? button ----------
const bHelp = document.createElement('button'); bHelp.textContent = '?';
bHelp.style.cssText = 'width:34px;height:34px;margin:0 auto;border-radius:50%;border:1px solid rgba(255,210,122,.45);background:rgba(10,14,30,.85);color:#ffe3a8;font:700 16px system-ui;cursor:pointer;padding:0';
bar.appendChild(bHelp);
const tip = document.createElement('div');
tip.style.cssText = 'position:fixed;right:78px;bottom:150px;z-index:21;width:min(290px,72vw);background:rgba(12,16,34,.96);border:1px solid #ffd27a;border-radius:16px;padding:14px 16px;color:#e8ecff;font:14px/1.45 system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.5);display:none';
document.body.appendChild(tip);
const HOW = {
  en: ['🧭 Travel through space', [['🔭', 'Zoom out one level: Solar System → Milky Way → Local Group → galaxy map'], ['🔍', 'Zoom in one level, back towards home'], ['🏠', 'Straight back to the Solar System'], ['☀', 'Tap a "you are here" name to dive one level in']], 'Scrolling or pinching works too.', 'Got it'],
  fr: ['🧭 Voyager dans l\'espace', [['🔭', 'Dézoomer d\'un niveau : Système solaire → Voie lactée → Groupe local → carte des galaxies'], ['🔍', 'Zoomer d\'un niveau, pour revenir vers la maison'], ['🏠', 'Retour direct au Système solaire'], ['☀', 'Touchez un nom « vous êtes ici » pour plonger d\'un niveau']], 'La molette ou le pincement marchent aussi.', 'Compris'],
};
function showTip() {
  const [h, rows, foot, ok] = HOW[SS.lang === 'fr' ? 'fr' : 'en'];
  tip.innerHTML = `<b style="color:#ffd27a;font-size:15px">${h}</b>` +
    rows.map(([i, t]) => `<div style="display:flex;gap:8px;margin-top:7px"><span style="flex:none;width:22px;text-align:center">${i}</span><span>${t}</span></div>`).join('') +
    `<div style="margin-top:8px;color:#aab3d8;font-size:12.5px">${foot}</div><button style="margin-top:10px;border:0;border-radius:999px;padding:8px 16px;background:#ffd27a;color:#241a00;font:700 14px system-ui;cursor:pointer">${ok}</button>`;
  tip.style.display = 'block';
  tip.querySelector('button').onclick = () => { tip.style.display = 'none'; try { localStorage.setItem('zl_tip_seen', '1'); } catch (e) { } };
}
bHelp.addEventListener('click', () => { tip.style.display === 'block' ? (tip.style.display = 'none') : showTip(); });
let seen = false; try { seen = !!localStorage.getItem('zl_tip_seen'); } catch (e) { }
if (!seen) setTimeout(() => { if (!SS.cameraOverride && !document.getElementById('offIntro')) showTip(); else setTimeout(showTip, 15000); }, 9000);
sim.push(() => { bHelp.title = bHelp.ariaLabel = SS.lang === 'fr' ? 'Comment ça marche ?' : 'How does it work?'; if (SS.cameraOverride) tip.style.display = 'none'; });

// ---------- info cards for the two new stops ----------
const { info } = SS.cosmos;
info('ZL_Sun', 'You are here: the Sun in the Milky Way', 'Our place in the galaxy', 'about 26,700 light-years from the centre',
  'Every star you saw around the Solar System is a close neighbour inside this small patch of the Milky Way. Keep zooming out to see our galaxy among its neighbours, or zoom back in to return to the planets.');
info('ZL_LG', 'The Local Group', 'Our neighbourhood of galaxies', 'about 10 million light-years across',
  'The Milky Way, Andromeda and dozens of small galaxies. Keep zooming out to see the Local Group inside the cosmic web, or zoom in to go back to the Milky Way.');
info('ZL_SSin', 'The Sun', 'Our star', 'right here', 'Zooming into the Solar System…');
info('ZL_MWin', 'The Milky Way', 'Our galaxy', 'right here', 'Zooming into our galaxy…');
info('ZL_LGin', 'The Local Group', 'Our neighbourhood of galaxies', 'right here', 'Zooming into the Local Group…');
SS.i18nAdd?.({
  name: { 'You are here: the Sun in the Milky Way': 'Vous êtes ici : le Soleil dans la Voie lactée', 'The Local Group': 'Le Groupe local' },
  cat: { 'Our place in the galaxy': 'Notre place dans la galaxie' },
  dist: { 'about 26,700 light-years from the centre': 'à environ 26 700 années-lumière du centre' },
  fact: {
    ZL_SSin: 'On zoome vers le Système solaire…', ZL_MWin: 'On zoome dans notre galaxie…', ZL_LGin: 'On zoome dans le Groupe local…',
    ZL_Sun: 'Toutes les étoiles vues autour du Système solaire sont de proches voisines dans ce petit coin de la Voie lactée. Continuez à dézoomer pour voir notre galaxie parmi ses voisines, ou zoomez pour revenir aux planètes.',
    ZL_LG: 'La Voie lactée, Andromède et des dizaines de petites galaxies. Continuez à dézoomer pour voir le Groupe local dans la toile cosmique, ou zoomez pour revenir à la Voie lactée.',
  },
});
