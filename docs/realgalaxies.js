// =====================================================================
// Real galaxies for the galaxy maps (galaxies.html and the in-app map in cosmicweb.js).
// data/realgalaxies.bin holds 42,268 real galaxies:
//   · beyond about 34 million light-years: the 2MASS Redshift Survey (Huchra et al. 2012), distance from redshift
//     (H0 = 70 km/s/Mpc), with members of the rich clusters pulled back towards their cluster's distance;
//   · nearer than that: the Updated Nearby Galaxy Catalog (Karachentsev et al. 2013), with measured distances.
// Each record is 8 bytes: int16 x, y, z (Mpc × 100, supergalactic frame with y = SGZ up), uint8 kind
// (0 elliptical/lenticular, 1 spiral, 2 irregular/dwarf, 3 not classified), uint8 brightness
// (log10 Ks luminosity = 7 + b / 255 × 4.6). Built by build_galaxies.py from the VizieR tables.
// =====================================================================
import * as THREE from 'three';

export const REAL_COUNT_TEXT = { en: '42,268', fr: '42 268' };

export async function loadRealGalaxies(url = './data/realgalaxies.bin?v=1') {
  const res = await fetch(url);
  if (!res.ok) throw new Error('galaxy data ' + res.status);
  const buf = await res.arrayBuffer(), dv = new DataView(buf), n = buf.byteLength / 8 | 0;
  const pos = new Float32Array(n * 3), kind = new Uint8Array(n), logL = new Float32Array(n), dist = new Float32Array(n);
  for (let i = 0, o = 0; i < n; i++, o += 8) {
    const x = dv.getInt16(o, true) / 100, y = dv.getInt16(o + 2, true) / 100, z = dv.getInt16(o + 4, true) / 100;
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    kind[i] = dv.getUint8(o + 6); logL[i] = 7 + dv.getUint8(o + 7) / 255 * 4.6;
    dist[i] = Math.hypot(x, y, z);
  }
  return { n, pos, kind, logL, dist };
}

// dot size (same units as the old generated dots): dwarfs ≈ .02, the Milky Way's size ≈ .3, giants up to ≈ .5
export const dotSize = L => Math.min(.5, .015 * Math.pow(10, .33 * (L - 7)));

// colour palettes by kind: warm for ellipticals, cool for spirals, violet-blue for dwarfs, soft white when not classified
const PAL = [
  [[1, .8, .42], [1, .58, .3], [1, .48, .62], [1, .9, .62], [1, .68, .5]],
  [[.42, .68, 1], [.5, .95, 1], [.7, .55, 1], [.85, .9, 1], [.4, .82, .95]],
  [[.62, .55, 1], [.55, .75, 1], [.8, .6, 1]],
  [[.85, .82, .95], [.75, .85, 1], [1, .85, .8], [.8, .95, .95]]
];
export function kindColour(k, rand) {
  const pal = PAL[k] || PAL[3], c = pal[(rand() * pal.length) | 0], j = .9 + rand() * .2;
  return [c[0] * j, c[1] * j, c[2] * j];
}

// Pictures that fade in when you fly close: the brightest real members of each cluster and the brightest
// real galaxies elsewhere, each drawn as its real type.
export function realPictures(G, clusters, { fieldMax = 450, fieldReach = 90, perCluster = 40 } = {}) {
  const TYPE = ['ell', 'spiral', 'irr', 'spiral'];
  const idx = Array.from({ length: G.n }, (_, i) => i).sort((a, b) => G.logL[b] - G.logL[a]);
  const out = [], used = new Uint8Array(G.n), p = i => new THREE.Vector3(G.pos[i * 3], G.pos[i * 3 + 1], G.pos[i * 3 + 2]);
  let s = 300;
  for (const c of clusters) {
    let k = 0;
    for (const i of idx) {
      if (k >= perCluster) break;
      if (!used[i] && p(i).distanceTo(c.p) < c.sg * 2.2) {
        used[i] = 1; k++;
        out.push({ p: p(i), type: TYPE[G.kind[i]], size: .06 + (G.logL[i] - 10) * .06, seed: s++ });
      }
    }
  }
  let f = 0;
  for (const i of idx) {
    if (f >= fieldMax) break;
    if (used[i] || G.dist[i] > fieldReach || G.dist[i] < 2) continue;
    used[i] = 1; f++;
    out.push({ p: p(i), type: TYPE[G.kind[i]], size: Math.max(.04, .04 + (G.logL[i] - 9.5) * .05), seed: s++ });
  }
  return out;
}
