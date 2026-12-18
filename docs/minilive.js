// =====================================================================
// 🔴 LIVE tiles in "How space works": a small, real 3D view of each lesson's place.
// One WebGL view is shared: it moves into whichever LIVE tile is on screen and stops when none is,
// so a phone never runs more than one. Earth and the Moon use the real time (day/night, phase),
// the ISS uses its real position. The still picture stays as a fallback (no WebGL, reduced motion).
// =====================================================================
import * as THREE from './three/build/three.module.js';

const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!RM) start();

function start() {
  let R;
  try { R = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); } catch (e) { return; }
  R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  const cv = R.domElement; cv.className = 'mini3d';
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0;transition:opacity .5s';
  const st = document.createElement('style');
  st.textContent = '.mini .mini3d{z-index:0}.mini.on3d img{opacity:0}.mini.on3d:hover img{transform:none}';
  document.head.append(st);
  const TL = new THREE.TextureLoader(), tex = {};
  const T = n => tex[n] || (tex[n] = TL.load(new URL('tex/mini/' + n, import.meta.url).href, t => { t.colorSpace = THREE.SRGBColorSpace; }));
  const D2R = Math.PI / 180, DAY = 864e5;

  // ---- helpers ----
  const stars = (n = 900, r = 60) => { const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, s = Math.sqrt(1 - u * u); p.set([r * s * Math.cos(a), r * u, r * s * Math.sin(a)], i * 3); }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); return new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: .85 })); };
  const glowTex = (inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, inner); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const glow = (color, size, op = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(size); return s; };
  const planet = (map, r = 1, seg = 48) => new THREE.Mesh(new THREE.SphereGeometry(r, seg, seg / 2), new THREE.MeshStandardMaterial({ map: T(map), roughness: 1, metalness: 0 }));
  const sunLight = (s, dir = [5, 2, 4], i = 2.6) => { const l = new THREE.DirectionalLight(0xffffff, i); l.position.set(...dir); s.add(l, new THREE.AmbientLight(0xffffff, .06)); return l; };
  // real Sun direction in Earth-fixed coordinates (x toward lon 0, y north): declination + hour angle from UTC
  const sunDirEarth = t => { const d = (t - Date.UTC(2000, 0, 1, 12)) / DAY, L = (280.46 + .9856474 * d) * D2R, g = (357.528 + .9856003 * d) * D2R, lam = L + (1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * D2R;
    const dec = Math.asin(Math.sin(23.439 * D2R) * Math.sin(lam)), utcH = (t % DAY) / 36e5, lon = (12 - utcH) * 15 * D2R;   // subsolar longitude (eq. of time ignored)
    return new THREE.Vector3(Math.cos(dec) * Math.cos(lon), Math.sin(dec), -Math.cos(dec) * Math.sin(lon)); };
  const ll2v = (lat, lon, r = 1) => new THREE.Vector3(r * Math.cos(lat * D2R) * Math.cos(lon * D2R), r * Math.sin(lat * D2R), -r * Math.cos(lat * D2R) * Math.sin(lon * D2R));
  // Earth with real day/night (night lights on the dark side) and an optional Moon shadow
  const earthMat = () => new THREE.ShaderMaterial({ uniforms: { day: { value: T('earth-day.jpg') }, night: { value: T('earth-night.jpg') }, sun: { value: new THREE.Vector3(1, 0, 0) }, shad: { value: new THREE.Vector3(0, 0, 0) } },
    vertexShader: 'varying vec2 vUv;varying vec3 vN;void main(){vUv=uv;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform sampler2D day,night;uniform vec3 sun,shad;varying vec2 vUv;varying vec3 vN;void main(){float l=dot(vN,sun);vec3 d=texture2D(day,vUv).rgb*(0.08+0.95*smoothstep(-.08,.25,l));vec3 n=texture2D(night,vUv).rgb*vec3(1.,.85,.6)*1.4*(1.-smoothstep(-.15,.08,l));'
      + 'float s=length(shad)>0.?smoothstep(.993,.9995,dot(vN,normalize(shad))):0.;float pen=length(shad)>0.?smoothstep(.93,.995,dot(vN,normalize(shad)))*.55:0.;vec3 c=(d+n)*(1.-max(s*.97,pen));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' });
  const earthR = new THREE.Group();   // Earth-fixed frame inside a tilted holder; texture lon 0 faces +x
  const fixEarthUV = m => { m.rotation.y = 0; return m; };

  // ---- scenes (built on first view) ----
  const SC = {
    Earth() { const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .1, 200); s.add(stars());
      const tilt = new THREE.Group(); tilt.rotation.z = 23.44 * D2R; const m = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), earthMat()); tilt.add(m); s.add(tilt);
      return { s, cam, tick(t, k) { const now = Date.now(); const sd = sunDirEarth(now).applyAxisAngle(new THREE.Vector3(0, 0, 1), 23.44 * D2R); m.material.uniforms.sun.value.copy(sd);
        const a = k * .05 + .6; cam.position.set(Math.cos(a) * 4.2, 1.4, Math.sin(a) * 4.2); cam.lookAt(0, 0, 0); } }; },
    Moon() { const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 200); s.add(stars()); const m = planet('moon.jpg', 1, 64); s.add(m);
      const l = new THREE.DirectionalLight(0xffffff, 3); s.add(l, new THREE.AmbientLight(0xffffff, .03));
      return { s, cam, tick(t, k) { const age = ((Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / DAY / 29.530588853 % 1 + 1) % 1, a = age * 2 * Math.PI;   // 0 new, .5 full
        cam.position.set(0, .2, 4.3); cam.lookAt(0, 0, 0); l.position.set(Math.sin(a) * 5, .4, -Math.cos(a) * 5); m.rotation.y = -1.5 + Math.sin(k * .2) * .08; } }; },
    Crab() { const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, .1, 200); s.add(stars(600));
      const n = 7000, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), c = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, sq = Math.sqrt(1 - u * u), fil = Math.random() < .65, r = fil ? 1.1 + Math.random() * .35 + Math.sin(a * 7 + u * 5) * .18 : Math.random() * 1.1;
        p.set([r * sq * Math.cos(a) * 1.35, r * u, r * sq * Math.sin(a)], i * 3); const col = fil ? new THREE.Color().setHSL(.03 + Math.random() * .06, .9, .45 + Math.random() * .2) : new THREE.Color().setHSL(.6, .7, .55 + Math.random() * .2); c.set([col.r, col.g, col.b], i * 3); }
      g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      const cloud = new THREE.Points(g, new THREE.PointsMaterial({ size: .045, vertexColors: true, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false })); s.add(cloud);
      const core = glow(0x9fd0ff, 1.6, .7), pul = glow(0xffffff, .35); s.add(core, pul);
      return { s, cam, tick(t, k) { cloud.rotation.y = k * .06; pul.material.opacity = .4 + .6 * Math.max(0, Math.sin(k * 6.3)); cam.position.set(0, .4, 4.1); cam.lookAt(0, 0, 0); } }; },
    M87BH() { const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, .1, 200); s.add(stars());
      const disk = new THREE.Mesh(new THREE.RingGeometry(1.25, 3.1, 128, 1), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } },
        vertexShader: 'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'uniform float t;varying vec2 vP;void main(){float r=length(vP),a=atan(vP.y,vP.x);float f=smoothstep(3.1,1.4,r)*smoothstep(1.2,1.45,r);float sw=.6+.4*sin(a*3.-t*2.+r*4.);float dop=.55+.45*cos(a);vec3 col=mix(vec3(1.,.35,.05),vec3(1.,.85,.5),f*dop);gl_FragColor=vec4(col*f*sw*(.5+dop),f*.95);}' }));
      disk.rotation.x = -1.32; const ring = new THREE.Mesh(new THREE.TorusGeometry(1.12, .035, 8, 96), new THREE.MeshBasicMaterial({ color: 0xffc070 }));
      const hole = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.MeshBasicMaterial({ color: 0x000000 })); s.add(disk, ring, hole, glow(0xff8a30, 5.2, .35));
      return { s, cam, tick(t, k) { disk.material.uniforms.t.value = k; cam.position.set(Math.sin(k * .05) * .6, .55, 6.2); cam.lookAt(0, 0, 0); ring.lookAt(cam.position); } }; },
    Jupiter() { const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 200); s.add(stars()); const m = planet('jupiter.jpg', 1, 64); m.scale.y = .935; s.add(m); sunLight(s, [5, 1, 3]);
      const io = planet('io.jpg', .08, 24); s.add(io);
      return { s, cam, tick(t, k) { m.rotation.y = k * .3; io.position.set(Math.cos(k * .35) * 1.9, 0, Math.sin(k * .35) * 1.9); cam.position.set(0, .5, 4.4); cam.lookAt(0, 0, 0); } }; },
    Io() { const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 200); s.add(stars()); const m = planet('io.jpg', 1, 64); s.add(m); sunLight(s, [5, 1, 4]);
      const jup = planet('jupiter.jpg', 3.2, 48); jup.position.set(-7, 1.5, -9); s.add(jup);
      const N = 400, g = new THREE.BufferGeometry(), p = new Float32Array(N * 3), seed = Array.from({ length: N }, () => [Math.random(), Math.random()]);
      g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const plume = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xfff0a0, size: .03, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false }));
      const vents = [ll2v(20, 30), ll2v(-30, 100), ll2v(45, 200)]; m.add(plume);
      return { s, cam, tick(t, k) { m.rotation.y = k * .12; for (let i = 0; i < N; i++) { const v = vents[i % 3], [a, b] = seed[i], ph = (k * .5 + a) % 1, h = Math.sin(ph * Math.PI) * .32, sp = ph * .25;
          const side = new THREE.Vector3(Math.cos(b * 6.28), Math.sin(b * 6.28), 0).cross(v).normalize().multiplyScalar(sp); const q = v.clone().multiplyScalar(1 + h).add(side); p.set([q.x, q.y, q.z], i * 3); }
        g.attributes.position.needsUpdate = true; cam.position.set(0, .4, 4.2); cam.lookAt(0, 0, 0); } }; },
    Mars() { const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 200); s.add(stars()); const m = planet('mars.jpg', 1, 64); m.rotation.z = 25 * D2R; s.add(m); sunLight(s, [5, 1, 3]);
      const ph = new THREE.Mesh(new THREE.IcosahedronGeometry(.06, 1), new THREE.MeshStandardMaterial({ color: 0x8a7a6a, flatShading: true })); s.add(ph);
      return { s, cam, tick(t, k) { m.rotation.y = k * .2; ph.position.set(Math.cos(k * .9) * 1.6, Math.sin(k * .9) * .3, Math.sin(k * .9) * 1.6); cam.position.set(0, .4, 4.3); cam.lookAt(0, 0, 0); } }; },
    Saturn(rings) { const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .1, 200); s.add(stars()); const g = new THREE.Group(); g.rotation.z = 26.7 * D2R; s.add(g);
      const m = planet('saturn.jpg', 1, 64); m.scale.y = .9; g.add(m); sunLight(s, [5, 2, 4]);
      const rg = new THREE.RingGeometry(1.24, 2.27, 128, 1), uv = rg.attributes.uv, pos = rg.attributes.position; for (let i = 0; i < uv.count; i++) { const r = Math.hypot(pos.getX(i), pos.getY(i)); uv.setXY(i, (r - 1.24) / 1.03, .5); }
      const rm = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ map: T('saturn-ring.png'), transparent: true, side: THREE.DoubleSide, opacity: .95 })); rm.rotation.x = -Math.PI / 2; g.add(rm);
      const moons = rings ? [] : [[3.2, .09, .5], [4.1, .05, .33], [5.4, .13, .2], [2.6, .04, .8]].map(([r, sz, sp]) => { const mm = new THREE.Mesh(new THREE.SphereGeometry(sz, 16, 8), new THREE.MeshStandardMaterial({ color: 0xd9cfb8 })); g.add(mm); return [mm, r, sp]; });
      return { s, cam, tick(t, k) { m.rotation.y = k * .25; moons.forEach(([mm, r, sp], i) => mm.position.set(Math.cos(k * sp + i * 2) * r, 0, Math.sin(k * sp + i * 2) * r));
        const el = rings ? .02 + .42 * (.5 + .5 * Math.sin(k * .35)) : .38; const d = rings ? 7 : 9.5; cam.position.set(Math.sin(k * .04) * d * Math.cos(el), d * Math.sin(el), Math.cos(k * .04) * d * Math.cos(el)); cam.lookAt(0, 0, 0); } }; },
    Eclipse2027() { const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 200); s.add(stars());
      const tilt = new THREE.Group(); tilt.rotation.z = 23.44 * D2R; const m = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), earthMat()); tilt.add(m); s.add(tilt);
      // the shadow runs along the real path: Atlantic → southern Spain → North Africa → Egypt → Arabia (loops every 12 s)
      const PATH = [[37.0, -25], [36.3, -6], [35.6, -1], [33, 10], [30, 22], [25.5, 33.2], [20, 42], [14, 50]];
      const at = f => { const i = Math.min(PATH.length - 2, Math.floor(f * (PATH.length - 1))), u = f * (PATH.length - 1) - i; return [PATH[i][0] + (PATH[i + 1][0] - PATH[i][0]) * u, PATH[i][1] + (PATH[i + 1][1] - PATH[i][1]) * u]; };
      const tAt = Date.UTC(2027, 7, 2, 10, 8);
      return { s, cam, tick(t, k) { const f = (k / 12) % 1, [la, lo] = at(f), sd = sunDirEarth(tAt).applyAxisAngle(new THREE.Vector3(0, 0, 1), 23.44 * D2R);
        m.material.uniforms.sun.value.copy(sd); m.material.uniforms.shad.value.copy(ll2v(la, lo).applyAxisAngle(new THREE.Vector3(0, 0, 1), 23.44 * D2R));
        const c = ll2v(28, 15, 3.9).applyAxisAngle(new THREE.Vector3(0, 0, 1), 23.44 * D2R); cam.position.copy(c); cam.lookAt(0, 0, 0); } }; },
    Comet67P() { const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, .1, 200); s.add(stars());
      const geo = new THREE.IcosahedronGeometry(.5, 3), pp = geo.attributes.position; for (let i = 0; i < pp.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(pp, i); const lobe = v.x > 0 ? 1.15 : .85; v.multiplyScalar(lobe * (1 + .12 * Math.sin(v.x * 9) * Math.cos(v.y * 7))); v.x *= 1.4; pp.setXYZ(i, v.x, v.y, v.z); }
      geo.computeVertexNormals(); const nuc = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x5a5550, roughness: 1, flatShading: true })); s.add(nuc); sunLight(s, [6, 1, 2], 3);
      s.add(glow(0xbfe0ff, 3.2, .45)); const N = 1500, g = new THREE.BufferGeometry(), p = new Float32Array(N * 3), sd = Array.from({ length: N }, () => [Math.random(), Math.random() - .5, Math.random() - .5, Math.random() < .5]);
      g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const tail = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xcfe8ff, size: .04, transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false })); s.add(tail);
      return { s, cam, tick(t, k) { nuc.rotation.y = k * .25; nuc.rotation.x = k * .1; for (let i = 0; i < N; i++) { const [a, b, c, ion] = sd[i], ph = (k * (ion ? .35 : .18) + a) % 1, d = ph * 7;
          p.set([-d, b * (ion ? .2 : .6) * (.3 + ph) + (ion ? 0 : -ph * ph * 1.2), c * (ion ? .2 : .6) * (.3 + ph)], i * 3); } g.attributes.position.needsUpdate = true;
        cam.position.set(1.5, 1.2, 5.2); cam.lookAt(-1.6, 0, 0); } }; },
    Proxima() { const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 200); s.add(stars());
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), new THREE.MeshBasicMaterial({ map: T('sun.jpg'), color: 0xff6a3a })); s.add(m, glow(0xff5020, 3.4, .55));
      const fl = glow(0xffd0a0, 1, 0); s.add(fl); const pl = new THREE.Mesh(new THREE.SphereGeometry(.07, 16, 8), new THREE.MeshStandardMaterial({ color: 0x9a7a6a })); s.add(pl, new THREE.PointLight(0xff7040, 8, 20));
      return { s, cam, tick(t, k) { m.rotation.y = k * .08; const f = Math.max(0, Math.sin(k * .9)) ** 12; fl.material.opacity = f; fl.scale.setScalar(1 + f * 2.5); fl.position.set(.7, .5, .6);
        pl.position.set(Math.cos(k * .5) * 2.1, 0, Math.sin(k * .5) * 2.1); cam.position.set(0, .7, 5); cam.lookAt(0, 0, 0); } }; },
    HD189733b() { const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 200); s.add(stars());
      const starM = new THREE.MeshBasicMaterial({ map: T('sun.jpg'), color: 0xffc070 }), st = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), starM), gl = glow(0xffa040, 3.4, .6); s.add(st, gl);
      const p = new THREE.Mesh(new THREE.SphereGeometry(.17, 32, 16), new THREE.MeshStandardMaterial({ color: 0x2a4a9a, roughness: .6 })); s.add(p, new THREE.PointLight(0xffd0a0, 10, 30));
      return { s, cam, tick(t, k) { const a = k * .55; p.position.set(Math.sin(a) * 2.2, -.05, Math.cos(a) * 2.2); st.rotation.y = k * .05;
        const dx = p.position.x, front = p.position.z > 0, cover = front && Math.abs(dx) < 1.1 ? 1 - Math.abs(dx) / 1.1 : 0, b = 1 - .25 * cover; starM.color.setRGB(1 * b, .75 * b, .44 * b); gl.material.opacity = .6 * b;
        cam.position.set(0, .15, 7); cam.lookAt(0, 0, 0); } }; },
    ISS() { const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 200); s.add(stars());
      const tilt = new THREE.Group(); const m = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), earthMat()); tilt.add(m); s.add(tilt);
      const iss = glow(0xffd66b, .22); const dot = new THREE.Mesh(new THREE.SphereGeometry(.018, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); s.add(iss, dot);
      const trailG = new THREE.BufferGeometry(); const tp = new Float32Array(180 * 3); trailG.setAttribute('position', new THREE.BufferAttribute(tp, 3));
      const trail = new THREE.Line(trailG, new THREE.LineBasicMaterial({ color: 0xffd66b, transparent: true, opacity: .55 })); s.add(trail);
      let fix = null; const get = async () => { try { const r = await (await fetch('https://api.wheretheiss.at/v1/satellites/25544', { cache: 'no-store' })).json(); fix = { lat: r.latitude, lon: r.longitude, t: Date.now() }; } catch (e) { } };
      get(); setInterval(() => { if (cv.isConnected && cv.style.opacity === '1' && cur === 'ISS') get(); }, 20000);
      // between fixes: move along a 51.6° orbit (92.7 min), so it glides smoothly
      const posAt = (t0, dtMin) => { if (!fix) return null; const inc = 51.64 * D2R, u0 = Math.asin(Math.max(-1, Math.min(1, Math.sin(fix.lat * D2R) / Math.sin(inc)))), u = u0 + dtMin / 92.7 * 2 * Math.PI;
        const lat = Math.asin(Math.sin(inc) * Math.sin(u)) / D2R, node = fix.lon * D2R - Math.atan2(Math.cos(inc) * Math.sin(u0), Math.cos(u0)), lon = (node + Math.atan2(Math.cos(inc) * Math.sin(u), Math.cos(u))) / D2R - dtMin * .25; return [lat, lon]; };
      return { s, cam, tick(t, k) { const now = Date.now(); m.material.uniforms.sun.value.copy(sunDirEarth(now)); const p = posAt(now, fix ? (now - fix.t) / 6e4 : 0);
        if (p) { const v = ll2v(p[0], p[1], 1.07); iss.position.copy(v); dot.position.copy(v); for (let i = 0; i < 180; i++) { const q = posAt(now, (fix ? (now - fix.t) / 6e4 : 0) - i * .25); const w = ll2v(q[0], q[1], 1.07); tp.set([w.x, w.y, w.z], i * 3); } trailG.attributes.position.needsUpdate = true;
          const c = v.clone().normalize().multiplyScalar(3.6).add(new THREE.Vector3(0, .8, 0)); cam.position.lerp(c, cam.position.lengthSq() ? .03 : 1); }
        else cam.position.set(0, 1, 3.6);
        cam.lookAt(0, 0, 0); } }; },
  };

  // any other world (picked in the Moons, Volcanoes, Quakes or Inside lessons): textured or coloured sphere, spinning
  const TEXN = ['mercury', 'venus', 'uranus', 'neptune', 'europa', 'ganymede', 'callisto', 'enceladus', 'phobos', 'pluto', 'jupiter', 'saturn', 'mars', 'io', 'moon'];
  const COL = { Titan: 0xd99a4a, Triton: 0xcfb8b0, Charon: 0x9a948c, Ceres: 0x8a8580 };
  const HOST = { Europa: 'jupiter.jpg', Ganymede: 'jupiter.jpg', Callisto: 'jupiter.jpg', Io: 'jupiter.jpg', Enceladus: 'saturn.jpg', Titan: 'saturn.jpg', Triton: 'neptune.jpg', Phobos: 'mars.jpg' };
  function generic(name) {
    const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 200); s.add(stars()); const k0 = (name || '').toLowerCase();
    if (name === 'Sun') { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), new THREE.MeshBasicMaterial({ map: T('sun.jpg') })); s.add(m, glow(0xffb040, 3.6, .6));
      return { s, cam, tick(t, k) { m.rotation.y = k * .05; cam.position.set(0, .3, 4.6); cam.lookAt(0, 0, 0); } }; }
    const m = TEXN.includes(k0) ? planet(k0 + '.jpg', 1, 64) : new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), new THREE.MeshStandardMaterial({ color: COL[name] || 0xaaa49a, roughness: 1 }));
    if (name === 'Phobos') m.scale.set(1.25, .9, 1); s.add(m); sunLight(s, [5, 1.5, 3.5]);
    if (name === 'Titan') s.add(glow(0xffb060, 2.8, .45));
    if (HOST[name]) { const h = planet(HOST[name], 3.2, 48); h.position.set(-6.5, 1.4, -9); s.add(h); }
    const spin = ['jupiter', 'saturn'].includes(k0) ? .3 : .12;
    return { s, cam, tick(t, k) { m.rotation.y = k * spin; cam.position.set(0, .4, 4.3); cam.lookAt(0, 0, 0); } };
  }

  // ---- one view, moved into the visible LIVE tile ----
  const built = {}; let cur = null, host = null, hostHref = '', raf = 0, last = 0, t0 = performance.now(), err = false;
  const vis = new Map();
  const io = new IntersectionObserver(es => { es.forEach(e => vis.set(e.target, e.isIntersecting ? e.intersectionRatio : 0)); pick(); }, { threshold: [0, .25, .5, .75, 1] });
  const seen = new WeakSet(), scan = () => { for (const t of document.querySelectorAll('a.mini[data-mini]')) if (!seen.has(t)) { seen.add(t); io.observe(t); }
    for (const t of [...vis.keys()]) if (!t.isConnected) { vis.delete(t); io.unobserve(t); if (t === host) { host = null; cancelAnimationFrame(raf); raf = 0; } } pick(); };
  scan(); new MutationObserver(() => { clearTimeout(scan.k); scan.k = setTimeout(scan, 150); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['href'] });
  function pick() {
    let best = null, br = .2; for (const [t, r] of vis) if (r > br) { best = t; br = r; }
    if (best === host && (!best || best.getAttribute('href') === hostHref)) return;
    if (host) { host.classList.remove('on3d'); cv.style.opacity = '0'; }
    hostHref = best ? best.getAttribute('href') : '';
    host = best; cancelAnimationFrame(raf); raf = 0;
    if (!host || err) return;
    const key = host.dataset.mini, go = (host.getAttribute('href').match(/go=([^&]+)/) || [])[1];
    cur = go === 'Saturn' && key === 'rings' ? 'SaturnRings' : go;
    if (!go) return;
    try { built[cur] = built[cur] || (cur === 'SaturnRings' ? SC.Saturn(true) : SC[go] ? SC[go]() : generic(go)); } catch (e) { err = true; console.warn('mini3d', e); return; }
    host.prepend(cv); size(); host.classList.add('on3d'); requestAnimationFrame(() => cv.style.opacity = '1');
    loop(performance.now());
  }
  function size() { if (!host) return; const r = host.getBoundingClientRect(); R.setSize(r.width, r.height, false); const b = built[cur]; if (b) { b.cam.aspect = r.width / r.height; b.cam.updateProjectionMatrix(); } }
  addEventListener('resize', size);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (host && !raf) loop(performance.now()); });
  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (now - last < 1000 / 30 - 2) return; last = now;   // 30 frames a second is plenty for a tile
    const b = built[cur]; if (!b) return;
    try { b.tick(now, (now - t0) / 1000); R.render(b.s, b.cam); } catch (e) { console.warn('mini3d', e); cancelAnimationFrame(raf); raf = 0; err = true; host?.classList.remove('on3d'); cv.style.opacity = '0'; }
  }
}
