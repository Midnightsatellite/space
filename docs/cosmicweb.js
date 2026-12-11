// =====================================================================
// The galaxy map: the nearby universe out to the Shapley Supercluster (~650 million light-years),
// inside the main scene. Named objects sit at approximate real positions (galactic l, b, distance),
// laid out in supergalactic coordinates so the Local Supercluster plane is flat. The galaxies around
// them are generated to show the large-scale structure; they are not a survey catalogue.
// The more technical stand-alone version lives in galaxies.html.
// =====================================================================
import * as THREE from 'three';
import { galaxySprites, pickGalaxies, clusterShape, weaveWeb } from './galaxyart.js?v=2';
const SS = window.SS;
const { scene, camera, bodies, sim, focusSel, renderer } = SS;
const { info, deepLabel } = SS.cosmos;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const D2R = Math.PI / 180;

const C = V(0, -20000, 0);      // where the map sits in the scene (well away from the other maps)
const K = 12;                   // scene units per megaparsec (1 Mpc ≈ 3.26 million light-years)
const hold = new THREE.Group(); hold.position.copy(C); scene.add(hold);

// ---------- coordinates: galactic (l, b, Mpc) → supergalactic → map (y = SGZ up) ----------
const gVec = (l, b) => [Math.cos(b * D2R) * Math.cos(l * D2R), Math.cos(b * D2R) * Math.sin(l * D2R), Math.sin(b * D2R)];
const SZ = gVec(47.37, 6.32), SX = gVec(137.37, 0);
const SY = [SZ[1] * SX[2] - SZ[2] * SX[1], SZ[2] * SX[0] - SZ[0] * SX[2], SZ[0] * SX[1] - SZ[1] * SX[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const gal = (l, b, d) => { const v = gVec(l, b).map(c => c * d); return V(dot(v, SX), dot(v, SZ), -dot(v, SY)); };   // in Mpc

// ---------- named objects ----------
// key, name, l, b, Mpc, kind, members, spread (Mpc), cat, dist, fact
const OBJ = [
  ['CW_MilkyWay', '☀ Milky Way (you are here)', 0, 0, 0, 'galaxy', 0, 0, 'Our galaxy', 'right here',
    'Everything in this map is measured from here. Our galaxy is a barred spiral about 100,000 light-years across; at this scale it is a single dot.'],
  ['CW_Andromeda', 'Andromeda', 121.17, -21.57, .78, 'galaxy', 0, 0, 'Spiral galaxy', 'about 2.5 million light-years',
    'The nearest big spiral. From out here, the Milky Way and Andromeda look like two neighbouring dots in a small group, the Local Group.'],
  ['CW_M81', 'M81 group', 142.09, 40.9, 3.6, 'galaxy', 0, 0, 'Group of galaxies', 'about 12 million light-years',
    'One of the nearest groups beyond our own, led by the spiral M81 and the starburst galaxy M82.'],
  ['CW_CenA', 'Centaurus A group', 309.52, 19.42, 3.8, 'galaxy', 0, 0, 'Group of galaxies', 'about 12 million light-years',
    'A nearby group around Centaurus A, a giant elliptical galaxy with an active black hole and huge radio jets.'],
  ['CW_Virgo', 'Virgo Cluster', 283.78, 74.49, 16.5, 'cluster', 1600, 2.2, 'Galaxy cluster', 'about 54 million light-years',
    'More than a thousand galaxies at the heart of the Local Supercluster. Its central galaxy, M87, holds the first black hole ever imaged. The Local Group is slowly falling towards it.'],
  ['CW_Fornax', 'Fornax Cluster', 236.72, -53.64, 19, 'cluster', 350, 1.1, 'Galaxy cluster', 'about 62 million light-years',
    'A small, compact cluster in the southern sky, packed with elliptical galaxies.'],
  ['CW_Hydra', 'Hydra Cluster', 269.6, 26.5, 50, 'cluster', 900, 3, 'Galaxy cluster', 'about 160 million light-years',
    'Abell 1060, one of the nearest rich clusters of galaxies.'],
  ['CW_Centaurus', 'Centaurus Cluster', 302.4, 21.6, 52, 'cluster', 1200, 3.2, 'Galaxy cluster', 'about 170 million light-years',
    'Abell 3526, part of the Hydra–Centaurus Supercluster, on the way to the Great Attractor.'],
  ['CW_Norma', 'Great Attractor (Norma Cluster)', 325.3, -7.3, 68, 'cluster', 1700, 3.6, 'Galaxy cluster', 'about 220 million light-years',
    'A huge concentration of mass that pulls on the Milky Way and thousands of other galaxies. It sits behind the disc of our own galaxy, so it stayed hidden until surveys in infrared and X-rays.'],
  ['CW_Perseus', 'Perseus Cluster', 150.57, -13.26, 73, 'cluster', 2000, 4, 'Galaxy cluster', 'about 240 million light-years',
    'Abell 426, in the Perseus–Pisces Supercluster. It is the brightest cluster of galaxies in X-rays, full of hot gas.'],
  ['CW_Coma', 'Coma Cluster', 58.1, 87.96, 100, 'cluster', 2600, 4.2, 'Galaxy cluster', 'about 320 million light-years',
    'More than a thousand galaxies. In 1933 Fritz Zwicky found they move far too fast for their visible mass: the first hint of dark matter.'],
  ['CW_Hercules', 'Hercules Cluster', 31.5, 44.5, 150, 'cluster', 1300, 4, 'Galaxy cluster', 'about 500 million light-years',
    'Abell 2151, a cluster full of spiral galaxies that are merging and colliding.'],
  ['CW_Shapley', 'Shapley Supercluster', 312, 30.7, 200, 'cluster', 4500, 11, 'Supercluster', 'about 650 million light-years',
    'The largest concentration of galaxies in the nearby universe. Its pull adds to the Great Attractor\'s, tugging on our whole neighbourhood.'],
  ['CW_LocalVoid', 'Local Void', 45, 5, 24, 'void', 0, 16, 'Void', 'starts about 3 million light-years away',
    'A huge, nearly empty region right next to the Local Group. Its position and size here are approximate.'],
].map(([key, name, l, b, d, kind, N, sg, cat, dist, fact]) => ({ key, name, d, kind, N, sg, cat, dist, fact, p: gal(l, b, d) }));
const byKey = k => OBJ.find(o => o.key === k).p;

// ---------- generate the galaxies ----------
let seed = 20261210;
const R = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const G = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R());
const WARM = [[1, .8, .42], [1, .58, .3], [1, .48, .62], [1, .9, .62], [1, .68, .5]], COOL = [[.42, .68, 1], [.5, .95, 1], [.7, .55, 1], [.85, .9, 1], [.4, .82, .95]], FILC = [[.35, .95, .9], [.85, .5, 1], [.55, .7, 1], [1, .55, .8]];
const pos = [], col = [], size = [], FIELD = [];
const VOIDS = [{ c: byKey('CW_LocalVoid'), r: 16 }];
for (let i = 0; i < 26; i++) VOIDS.push({ c: gal(R() * 360, Math.asin(2 * R() - 1) / D2R, 30 + R() * 180), r: 12 + R() * 16 });
const inVoid = p => VOIDS.some(v => p.distanceTo(v.c) < v.r * (0.75 + 0.25 * R()));
function add(p, pal, s) { const c = pal[(R() * pal.length) | 0], j = .9 + R() * .2; pos.push(p.x * K, p.y * K, p.z * K); col.push(c[0] * j, c[1] * j, c[2] * j); size.push(s); }
function blob(c, n, sigma, warmFrac, s0, s1, shape) {
  for (let i = 0; i < n; i++) { const k = sigma * (0.35 + R() * R() * 1.6), off = V(G() * k, G() * k, G() * k); add(c.clone().add(shape ? shape(off) : off), R() < warmFrac ? WARM : COOL, s0 + R() * (s1 - s0)); }
}
OBJ.forEach(o => { if (o.kind === 'cluster') { blob(o.p, o.N, o.sg, .7, .18, .5, clusterShape(R)); blob(o.p, Math.round(o.N * .1), o.sg * .3, .9, .15, .35); } });
add(byKey('CW_MilkyWay'), [[1, .88, .65]], .35); add(byKey('CW_Andromeda'), [[.7, .82, 1]], .38);
blob(byKey('CW_MilkyWay'), 30, .12, .2, .015, .035); blob(byKey('CW_Andromeda'), 30, .14, .2, .015, .035);
blob(byKey('CW_M81'), 25, .3, .3, .03, .08); blob(byKey('CW_CenA'), 25, .35, .4, .03, .08);
const FIL = [['CW_MilkyWay', 'CW_Virgo'], ['CW_Virgo', 'CW_Coma'], ['CW_Virgo', 'CW_Centaurus'], ['CW_Centaurus', 'CW_Norma'], ['CW_Norma', 'CW_Shapley'], ['CW_Hydra', 'CW_Centaurus'], ['CW_Norma', 'CW_Hydra'],
  ['CW_Fornax', 'CW_MilkyWay'], ['CW_Fornax', 'CW_Norma'], ['CW_Coma', 'CW_Hercules'], ['CW_Perseus', 'CW_MilkyWay'], ['CW_Hercules', 'CW_Shapley'], ['CW_Coma', 'CW_Perseus']];
// the web itself: small groups, curved filaments between neighbours, and thin walls around the voids
{ const KIND = { warm: WARM, cool: COOL, fil: FILC };
  weaveWeb({ R, G, main: OBJ.filter(o => o.kind === 'cluster' || o.key === 'CW_MilkyWay').map(o => o.p), voids: VOIDS, inVoid, add: (p, k, sz) => add(p, KIND[k], sz) }); }
{ const mid = byKey('CW_Virgo').clone().multiplyScalar(.45);   // the flattened Local Supercluster
  for (let i = 0; i < 3200; i++) { const r = 32 * Math.sqrt(R()), a = R() * Math.PI * 2, p = V(mid.x + Math.cos(a) * r, G() * 2.2, mid.z + Math.sin(a) * r); if (p.length() > 5 && !inVoid(p)) add(p, R() < .2 ? WARM : COOL, .07 + R() * .12); } }
for (let i = 0; i < 6000; i++) {   // field galaxies, with voids carved out
  const r = 5 + 230 * Math.cbrt(R()), u = 2 * R() - 1, a = R() * Math.PI * 2, q = Math.sqrt(1 - u * u), p = V(q * Math.cos(a) * r, u * r, q * Math.sin(a) * r);
  if (!inVoid(p)) { add(p, R() < .15 ? WARM : COOL, .1 + R() * .18); if (r < 90 && FIELD.length < 450) FIELD.push(p); }
}

// ---------- draw: glowing points with a white-hot core ----------
const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
geo.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
geo.setAttribute('aSize', new THREE.Float32BufferAttribute(size, 1));
const mat = new THREE.ShaderMaterial({
  uniforms: { uPR: { value: renderer?.getPixelRatio?.() || 1 }, uScale: { value: 300 * K } },
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `attribute float aSize; attribute vec3 aColor; uniform float uPR, uScale; varying vec3 vC; varying float vA;
    void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
      float s = aSize * uPR * (uScale / max(-mv.z, 0.0001)), mn = 1.4 * uPR;
      gl_PointSize = clamp(max(s, mn), 0.0, 56.0 * uPR); vA = clamp(s / mn, 0.32, 1.0); vC = aColor; }`,
  fragmentShader: `varying vec3 vC; varying float vA;
    void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard;
      float halo = exp(-r*r*5.0), core = exp(-r*r*40.0);
      gl_FragColor = vec4((vC * 1.15 * halo + mix(vC, vec3(1.0), 0.55) * 0.8 * core) * vA, 1.0); }`
});
const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; hold.add(pts);

// real-looking galaxy pictures that fade in as you fly close
const gal3 = galaxySprites(pickGalaxies({
  named: [['CW_MilkyWay', 'spiral', .1], ['CW_Andromeda', 'spiral', .13], ['CW_M81', 'spiral', .08], ['CW_CenA', 'ell', .08]].map(([k, type, size]) => ({ p: byKey(k), type, size })),
  clusters: OBJ.filter(o => o.kind === 'cluster'), field: FIELD, rand: R }), K);
hold.add(gal3.group);

// coloured haze around the clusters and along the filaments
const hazeTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
const HAZE = [0xff4fa0, 0x8a5cff, 0x36c8ff, 0x3fe0c0, 0xffb347, 0xc86bff], hazes = [];
const haze = (p, scale, color, op) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: hazeTex, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.copy(p).multiplyScalar(K); m.scale.setScalar(scale * K); hold.add(m); hazes.push({ m, scale: scale * K, op }); };
OBJ.forEach((o, i) => { if (o.kind === 'cluster') { haze(o.p, o.sg * 8, HAZE[i % HAZE.length], .38); haze(o.p, o.sg * 2.2, 0xffffff, .22); } });
haze(byKey('CW_Andromeda').clone().multiplyScalar(.5), 2.4, 0x6aa8ff, .3);
FIL.forEach(([a, b], i) => { const A = byKey(a), B = byKey(b); for (let k = 1; k < 4; k++) { const p = A.clone().lerp(B, k / 4); if (p.length() > 8) haze(p, A.distanceTo(B) * .3, HAZE[(i + k) % HAZE.length], .12); } });

// faint distance rings in the supergalactic plane: 50, 100, 150 and 200 Mpc
[50, 100, 150, 200].forEach(r => {
  const pts = []; for (let i = 0; i <= 128; i++) { const a = i / 128 * Math.PI * 2; pts.push(V(Math.cos(a) * r * K, 0, Math.sin(a) * r * K)); }
  hold.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x8fb3ff, transparent: true, opacity: .12, depthWrite: false })));
});

// only draw the map when the camera is near it, so it never clutters the solar system view
const camLocal = V();
SS.cosmicWeb = { hold, C };
sim.push(() => {
  if (camera.position.distanceTo(C) > 14000) return;
  hold.worldToLocal(camLocal.copy(camera.position));
  for (const h of hazes) { const d = camLocal.distanceTo(h.m.position), t = Math.min(Math.max((d - h.scale * .6) / (h.scale * 2.5), 0), 1); h.m.material.opacity = h.op * t * t; }
  gal3.update(camLocal.divideScalar(K));
});

// ---------- places to fly to, labels and info cards ----------
const VIEW_DIR = V(.5, .5, .7).normalize();
for (const o of OBJ) {
  const anchor = new THREE.Object3D(); anchor.position.copy(o.p).multiplyScalar(K); hold.add(anchor);
  const view = o.kind === 'cluster' ? o.sg * 9 * K : o.kind === 'void' ? 55 * K : o.key === 'CW_MilkyWay' || o.key === 'CW_Andromeda' ? 3 * K : 10 * K;
  bodies[o.key] = { obj: anchor, radius: view / 4, view, selfLit: true, dir: () => VIEW_DIR.clone() };
  const range = o.kind === 'cluster' ? 9000 : o.kind === 'void' ? 3000 : 600;
  const lab = deepLabel(anchor, o.name, 0, o.key === 'CW_MilkyWay' ? 'ZL_LGin' : o.key, o.kind === 'cluster' ? 'gal' : o.kind === 'void' ? 'craft' : 'star', range);
  lab?.center?.set(0.5, 1.7);   // sit just above the galaxy or cluster, never on top of it
  info(o.key, o.name.replace('☀ ', ''), o.cat, o.dist, o.fact);
}
{ // the whole map
  const anchor = new THREE.Object3D(); anchor.position.copy(byKey('CW_Norma')).multiplyScalar(K * .45); hold.add(anchor);
  bodies.CosmicWeb = { obj: anchor, radius: 1500, view: 6800, selfLit: true, dir: () => V(.6, .45, .66).normalize() };
  info('CosmicWeb', 'The galaxy map: our cosmic neighbourhood', 'The nearby universe', 'about 1.5 billion light-years across',
    'Galaxies are not scattered at random: they gather in clusters, strung along filaments around huge empty voids, a pattern called the cosmic web. Each dot here is a galaxy. Named clusters are at their approximate real positions; the galaxies around them are generated to show the pattern. The rings mark 50, 100, 150 and 200 megaparsecs (one megaparsec is about 3.26 million light-years).');
}

// ---------- menu: its own tile, plus a "zoom out" step from the Local Group ----------
{
  const og = document.createElement('optgroup'); og.label = '🗺️ Galaxy map';
  const near = [...focusSel.querySelectorAll('optgroup')].find(g => g.label === '🌌 Our galactic neighbourhood');
  near ? near.before(og) : focusSel.appendChild(og);
  const opt = (k, t) => { const o = document.createElement('option'); o.value = k; o.textContent = t; og.appendChild(o); };
  opt('CosmicWeb', '🔭 The whole map (out to 650 million ly)');
  for (const o of OBJ) opt(o.key, o.name);
  opt('GalaxyMap', '🛠️ Technical version (sliders, colours)');
  if (near) { const z = document.createElement('option'); z.value = 'CosmicWeb'; z.textContent = '🔭 Zoom out: the galaxy map'; near.prepend(z); }
  // the technical page now sits in this tile, so take it out of the neighbourhood list
  near?.querySelector('option[value="GalaxyMap"]')?.remove();
}

// ---------- French ----------
const N = {
  '🗺️ Galaxy map': '🗺️ Carte des galaxies', '🔭 The whole map (out to 650 million ly)': '🔭 Toute la carte (jusqu\'à 650 millions d\'al)', '🛠️ Technical version (sliders, colours)': '🛠️ Version technique (réglages, couleurs)',
  '🔭 Zoom out: the galaxy map': '🔭 Dézoomer : la carte des galaxies', '☀ Milky Way (you are here)': '☀ Voie lactée (vous êtes ici)', 'Milky Way (you are here)': 'Voie lactée (vous êtes ici)', 'Andromeda': 'Andromède',
  'M81 group': 'Groupe de M81', 'Centaurus A group': 'Groupe de Centaurus A', 'Virgo Cluster': 'Amas de la Vierge', 'Fornax Cluster': 'Amas du Fourneau', 'Hydra Cluster': 'Amas de l\'Hydre',
  'Centaurus Cluster': 'Amas du Centaure', 'Great Attractor (Norma Cluster)': 'Grand Attracteur (amas de la Règle)', 'Perseus Cluster': 'Amas de Persée', 'Coma Cluster': 'Amas de la Chevelure',
  'Hercules Cluster': 'Amas d\'Hercule', 'Shapley Supercluster': 'Superamas de Shapley', 'Local Void': 'Vide local', 'The galaxy map: our cosmic neighbourhood': 'La carte des galaxies : notre voisinage cosmique',
};
SS.i18nAdd?.({
  ui: N, name: N,
  cat: { 'Our galaxy': 'Notre galaxie', 'Spiral galaxy': 'Galaxie spirale', 'Group of galaxies': 'Groupe de galaxies', 'Galaxy cluster': 'Amas de galaxies', 'Supercluster': 'Superamas', 'Void': 'Vide', 'The nearby universe': 'L\'univers proche' },
  dist: { 'right here': 'ici même', 'about 2.5 million light-years': 'environ 2,5 millions d\'années-lumière', 'about 12 million light-years': 'environ 12 millions d\'années-lumière',
    'about 54 million light-years': 'environ 54 millions d\'années-lumière', 'about 62 million light-years': 'environ 62 millions d\'années-lumière', 'about 160 million light-years': 'environ 160 millions d\'années-lumière',
    'about 170 million light-years': 'environ 170 millions d\'années-lumière', 'about 220 million light-years': 'environ 220 millions d\'années-lumière', 'about 240 million light-years': 'environ 240 millions d\'années-lumière',
    'about 320 million light-years': 'environ 320 millions d\'années-lumière', 'about 500 million light-years': 'environ 500 millions d\'années-lumière', 'about 650 million light-years': 'environ 650 millions d\'années-lumière',
    'starts about 3 million light-years away': 'commence à environ 3 millions d\'années-lumière', 'about 1.5 billion light-years across': 'environ 1,5 milliard d\'années-lumière de diamètre' },
  fact: {
    CW_MilkyWay: 'Tout ce qui est sur cette carte est mesuré depuis ici. Notre galaxie est une spirale barrée d\'environ 100 000 années-lumière ; à cette échelle, ce n\'est qu\'un point.',
    CW_Andromeda: 'La grande spirale la plus proche. Vues d\'ici, la Voie lactée et Andromède ressemblent à deux points voisins dans un petit groupe, le Groupe local.',
    CW_M81: 'L\'un des groupes les plus proches après le nôtre, mené par la spirale M81 et la galaxie à flambée d\'étoiles M82.',
    CW_CenA: 'Un groupe proche autour de Centaurus A, une elliptique géante avec un trou noir actif et d\'immenses jets radio.',
    CW_Virgo: 'Plus d\'un millier de galaxies au cœur du Superamas local. Sa galaxie centrale, M87, abrite le premier trou noir jamais photographié. Le Groupe local tombe lentement vers lui.',
    CW_Fornax: 'Un petit amas compact du ciel austral, rempli de galaxies elliptiques.',
    CW_Hydra: 'Abell 1060, l\'un des amas riches de galaxies les plus proches.',
    CW_Centaurus: 'Abell 3526, dans le superamas Hydre–Centaure, sur la route du Grand Attracteur.',
    CW_Norma: 'Une énorme concentration de masse qui attire la Voie lactée et des milliers d\'autres galaxies. Elle est cachée derrière le disque de notre propre galaxie, et n\'a été révélée que par des relevés en infrarouge et en rayons X.',
    CW_Perseus: 'Abell 426, dans le superamas Persée–Poissons. C\'est l\'amas de galaxies le plus brillant en rayons X, rempli de gaz chaud.',
    CW_Coma: 'Plus d\'un millier de galaxies. En 1933, Fritz Zwicky a vu qu\'elles bougeaient bien trop vite pour leur masse visible : le premier indice de la matière noire.',
    CW_Hercules: 'Abell 2151, un amas plein de galaxies spirales qui fusionnent et se percutent.',
    CW_Shapley: 'La plus grande concentration de galaxies de l\'univers proche. Son attraction s\'ajoute à celle du Grand Attracteur et tire sur tout notre voisinage.',
    CW_LocalVoid: 'Une immense région presque vide juste à côté du Groupe local. Sa position et sa taille sont ici approximatives.',
    CosmicWeb: 'Les galaxies ne sont pas dispersées au hasard : elles se regroupent en amas, alignés le long de filaments autour d\'immenses vides, un motif appelé la toile cosmique. Chaque point est une galaxie. Les amas nommés sont à leur position réelle approximative ; les galaxies autour sont générées pour montrer le motif. Les cercles marquent 50, 100, 150 et 200 mégaparsecs (un mégaparsec vaut environ 3,26 millions d\'années-lumière).',
  },
});

// one continuous zoom from the Solar System out to here
try { await import('./zoomladder.js' + new URL(import.meta.url).search); } catch (e) { console.warn('zoom ladder', e); }
