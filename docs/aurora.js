// The starship Aurora: a small procedural 3D model (silver hull, blue light lines, two blue engines)
// used by "Ride the Aurora" on the galaxy map. Length 1 along -Z (nose at -Z), scaled by the caller.
import * as THREE from 'three';

function envMap(renderer) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#0b1030'); g.addColorStop(.42, '#3a4a8a'); g.addColorStop(.5, '#f3d9b0');
  g.addColorStop(.56, '#4a5ca0'); g.addColorStop(1, '#05060f');
  x.fillStyle = g; x.fillRect(0, 0, 256, 128);
  x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.ellipse(70, 40, 14, 9, 0, 0, 7); x.fill();   // a soft key light
  x.fillStyle = 'rgba(120,180,255,.6)'; x.beginPath(); x.ellipse(190, 70, 22, 8, 0, 0, 7); x.fill();
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(renderer); const e = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose();
  return e;
}

function glowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(150,200,255,.8)'); g.addColorStop(1, 'rgba(60,120,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}

export function makeAurora(renderer) {
  const env = envMap(renderer);
  const silver = new THREE.MeshStandardMaterial({ color: 0xdfe5ee, metalness: .92, roughness: .22, envMap: env, envMapIntensity: 1.25 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x0b1022, metalness: .6, roughness: .08, envMap: env, envMapIntensity: 1.6 });
  const blue = new THREE.MeshBasicMaterial({ color: 0x9ad2ff });
  const hot = new THREE.MeshBasicMaterial({ color: 0xcfe8ff, side: THREE.DoubleSide });
  const ship = new THREE.Group();

  // hull: a long, slim lathe shape with a pointed nose, flattened a little
  const prof = [];
  for (let i = 0; i <= 40; i++) {
    const u = i / 40, z = -.5 + u;                                  // nose (-.5) to tail (+.5)
    const r = .075 * Math.pow(Math.sin(Math.min(u * 1.25, 1) * Math.PI / 2), .65) * (1 - .25 * Math.max(0, u - .8) / .2);
    prof.push(new THREE.Vector2(Math.max(r, .002), z));
  }
  const hullGeo = new THREE.LatheGeometry(prof, 48); hullGeo.rotateX(Math.PI / 2);   // nose to -Z
  const hull = new THREE.Mesh(hullGeo, silver); hull.scale.set(1.25, .62, 1); ship.add(hull);

  // cockpit: dark curved glass on top, near the front
  const cock = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), dark);
  cock.scale.set(.05, .03, .16); cock.position.set(0, .035, -.2); ship.add(cock);

  // swept wings
  const ws = new THREE.Shape(); ws.moveTo(0, -.02); ws.lineTo(.15, .24); ws.lineTo(.16, .3); ws.lineTo(0, .24); ws.closePath();
  const wg = new THREE.ExtrudeGeometry(ws, { depth: .012, bevelEnabled: true, bevelThickness: .004, bevelSize: .004, bevelSegments: 2 });
  wg.rotateX(Math.PI / 2);
  [1, -1].forEach(s => { const w = new THREE.Mesh(wg, silver); w.scale.x = s; w.position.set(s * .045, -.012, .06); w.rotation.z = s * -.08; ship.add(w); });

  // two engines at the back, with glowing blue rings and cores
  const engGeo = new THREE.CylinderGeometry(.034, .04, .26, 24); engGeo.rotateX(Math.PI / 2);
  const ringGeo = new THREE.TorusGeometry(.036, .005, 8, 32);
  const coreGeo = new THREE.CircleGeometry(.03, 24);
  const gt = glowTex();
  const glows = [];
  [1, -1].forEach(s => {
    const e = new THREE.Mesh(engGeo, silver); e.position.set(s * .1, -.01, .34); ship.add(e);
    const r = new THREE.Mesh(ringGeo, blue); r.position.set(s * .1, -.01, .472); ship.add(r);
    const c = new THREE.Mesh(coreGeo, hot); c.position.set(s * .1, -.01, .471); ship.add(c);
    const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: 0x8cc8ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    g.position.set(s * .1, -.01, .5); g.scale.set(.13, .13, 1); ship.add(g); glows.push(g);
  });

  // thin glowing blue light lines along each side of the hull
  [1, -1].forEach(s => {
    const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push(new THREE.Vector3(s * (.02 + .07 * Math.sin(Math.min(u * 1.3, 1) * Math.PI / 2)), .012 - .01 * u, -.42 + u * .8)); }
    ship.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, .006, 6), blue));
  });
  { const pts = []; for (let i = 0; i <= 16; i++) { const u = i / 16; pts.push(new THREE.Vector3(0, .045 * Math.sin(Math.min(u * 1.4, 1) * Math.PI / 2) + .002, -.1 + u * .55)); }
    ship.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, .005, 6), blue)); }
  const keyL = new THREE.DirectionalLight(0xffffff, 1.6); keyL.position.set(-1, 2, -1.5);
  const fillL = new THREE.HemisphereLight(0x9cc0ff, 0x1a1030, .5);
  ship.add(keyL, fillL); keyL.target = hull;

  // a soft trail of light behind the engines (in world space)
  const TN = 6000, tPos = new Float32Array(TN * 3), tAge = new Float32Array(TN).fill(9);
  const tGeo = new THREE.BufferGeometry(); tGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3)); tGeo.setAttribute('aAge', new THREE.BufferAttribute(tAge, 1));
  const tMat = new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 1 }, uTex: { value: gt } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float aAge; uniform float uScale; varying float vA; void main(){ vA=aAge; vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(uScale*(1.-aAge*.55)/-mv.z,0.,40.); }',
    fragmentShader: 'uniform sampler2D uTex; varying float vA; void main(){ float a=max(0.,1.-vA/.7); vec4 t=texture2D(uTex,gl_PointCoord); gl_FragColor=vec4(vec3(.55,.78,1.)*t.rgb, t.a*a*a*.06); }'
  });
  const trail = new THREE.Points(tGeo, tMat); trail.frustumCulled = false;
  let tHead = 0, tLast = -1;
  const wp = new THREE.Vector3(), prev = [new THREE.Vector3(), new THREE.Vector3()]; let hasPrev = false;

  return {
    ship, trail,
    update(time, scale) {
      const f = 1 + .08 * Math.sin(time * 9) + .05 * Math.sin(time * 23);
      glows.forEach(g => g.scale.set(.13 * f, .13 * f, 1));
      tMat.uniforms.uScale.value = scale * 520;
      for (let i = 0; i < TN; i++) tAge[i] += tLast < 0 ? 0 : Math.max(0, time - tLast);
      if (tLast < 0 || time - tLast > 0) {
        [1, -1].forEach((s, k) => {
          wp.set(s * .1, -.01, .55); ship.localToWorld(wp);
          const steps = hasPrev ? Math.min(Math.max(Math.ceil(prev[k].distanceTo(wp) / (ship.scale.x * .015)), 1), 400) : 1;
          for (let j = 1; j <= steps; j++) {
            const f = j / steps, q = hasPrev ? prev[k].clone().lerp(wp, f) : wp;
            tPos.set([q.x, q.y, q.z], tHead * 3); tAge[tHead] = hasPrev ? (1 - f) * Math.max(0, time - tLast) : 0; tHead = (tHead + 1) % TN;
          }
          prev[k].copy(wp);
        });
        hasPrev = true;
      }
      tLast = time;
      tGeo.attributes.position.needsUpdate = true; tGeo.attributes.aAge.needsUpdate = true;
    },
    resetTrail() { tAge.fill(9); tLast = -1; hasPrev = false; tGeo.attributes.aAge.needsUpdate = true; }
  };
}
