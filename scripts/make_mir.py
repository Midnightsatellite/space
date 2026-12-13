# =====================================================================
# Builds docs/models/mir2.glb (new name so saved copies of the old model aren't used): the Mir space station in its final shape (1996–2001),
# from its real layout and sizes (metres):
#   core module (Base Block) with its five-port docking node, Kvant-1 behind it, a Progress cargo ship at the back,
#   a Soyuz at the front, and four big modules sticking out of the node in a cross:
#   Kvant-2 (up), Kristall (down, with the Docking Module on its end), Spektr and Priroda (sides),
#   the Sofora truss tower on Kvant-1, Strela cranes, and the solar wings.
# Surfaces as in the NASA photos: white quilted blankets, gold insulation patches, dark solar cells.
# Run: python3 scripts/make_mir.py
# =====================================================================
import numpy as np, trimesh, io
from PIL import Image, ImageDraw, ImageFilter
from trimesh.visual.material import PBRMaterial
from trimesh.visual import TextureVisuals
rng = np.random.default_rng(7)
OUT = __file__.rsplit('/scripts/', 1)[0] + '/docs/models/mir2.glb'

# ---------- textures ----------
def hull_tex(base=(232, 228, 216), patch=(196, 160, 82), patches=10, S=256):
    im = Image.new('RGB', (S, S), base); d = ImageDraw.Draw(im)
    for _ in range(patches):  # gold / tan insulation patches
        w, h = rng.integers(20, 80), rng.integers(15, 60); x, y = rng.integers(0, S - w), rng.integers(0, S - h)
        c = tuple(int(v * rng.uniform(.82, 1.08)) for v in patch); d.rectangle([x, y, x + w, y + h], fill=c)
    for _ in range(6):         # light grey radiator / equipment panels
        w, h = rng.integers(8, 24), rng.integers(20, 50); x, y = rng.integers(0, S - w), rng.integers(0, S - h)
        g = int(rng.integers(196, 214)); d.rectangle([x, y, x + w, y + h], fill=(g, g, g - 4))
    for i in range(0, S, 16): # quilt seams
        d.line([(i, 0), (i, S)], fill=(196, 192, 182), width=2); d.line([(0, i), (S, i)], fill=(204, 200, 190), width=1)
    a = np.asarray(im).astype(np.float32); a += rng.normal(0, 6, a.shape[:2])[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.6))
def gold_tex(S=256):
    a = np.zeros((S, S, 3), np.float32) + np.array([186, 142, 62])
    n = Image.fromarray((rng.random((S // 8, S // 8)) * 255).astype(np.uint8)).resize((S, S), Image.BICUBIC)
    a *= (0.75 + 0.5 * np.asarray(n)[..., None] / 255.0)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
def array_tex(S=256, tint=(38, 52, 92)):
    im = Image.new('RGB', (S, S), (150, 120, 60)); d = ImageDraw.Draw(im)
    cw, ch = S // 8, S // 16
    for i in range(8):
        for j in range(16):
            k = rng.uniform(.75, 1.2); c = tuple(int(min(255, v * k)) for v in tint)
            d.rectangle([i * cw + 3, j * ch + 2, (i + 1) * cw - 3, (j + 1) * ch - 2], fill=c)
            if rng.random() < .06: d.rectangle([i * cw + 3, j * ch + 2, (i + 1) * cw - 3, (j + 1) * ch - 2], fill=(170, 172, 168))  # odd silvery cells, as on Mir's old arrays
    return im
def flat(c, S=8): return Image.new('RGB', (S, S), c)

def mat(name, img, metal=0.1, rough=0.8):
    return PBRMaterial(name=name, baseColorTexture=img, metallicFactor=metal, roughnessFactor=rough, doubleSided=True)
MAT = {
    'hull': mat('white blankets', hull_tex(patches=3)),
    'hull2': mat('white blankets 2', hull_tex(base=(224, 222, 212), patches=2)),
    'gold': mat('gold insulation', gold_tex(), .55, .45),
    'array': mat('solar cells', array_tex(), .3, .45),
    'array2': mat('solar cells blue', array_tex(tint=(30, 40, 78)), .3, .45),
    'green': mat('Soyuz/Progress blankets', hull_tex(base=(132, 140, 112), patch=(150, 138, 96), patches=2), .05, .9),
    'grey': mat('metal', flat((150, 150, 152)), .6, .45),
    'dark': mat('dark', flat((40, 40, 44)), .3, .6),
}

# ---------- geometry builders (meshes with UVs, built along +X) ----------
def lathe(profile, seg=40, tile=6.0):
    """profile: list of (x, radius) along the axis. UV: u = around, v = length / tile."""
    xs, rs = np.array([p[0] for p in profile], float), np.array([p[1] for p in profile], float)
    L = np.concatenate([[0], np.cumsum(np.hypot(np.diff(xs), np.diff(rs)))])
    V, UV, F = [], [], []
    for i, (x, r) in enumerate(zip(xs, rs)):
        for j in range(seg + 1):
            a = 2 * np.pi * j / seg; V.append([x, r * np.cos(a), r * np.sin(a)]); UV.append([j / seg, L[i] / tile])
    W = seg + 1
    for i in range(len(xs) - 1):
        for j in range(seg):
            a, b, c, d = i * W + j, i * W + j + 1, (i + 1) * W + j, (i + 1) * W + j + 1
            F += [[a, c, b], [b, c, d]]
    for end, x, r in ((0, xs[0], rs[0]), (1, xs[-1], rs[-1])):   # flat caps
        if r < 1e-3: continue
        ci = len(V); V.append([x, 0, 0]); UV.append([.5, .5]); s = len(V)
        for j in range(seg + 1):
            a = 2 * np.pi * j / seg; V.append([x, r * np.cos(a), r * np.sin(a)]); UV.append([.5 + .5 * np.cos(a), .5 + .5 * np.sin(a)])
        for j in range(seg): F.append([ci, s + j, s + j + 1] if end else [ci, s + j + 1, s + j])
    return np.array(V), np.array(UV), np.array(F)
def box(sx, sy, sz):
    m = trimesh.creation.box((sx, sy, sz)); v = m.vertices
    uv = np.stack([(v[:, 0] / sx + .5), (v[:, 2] / sz + .5) * .5 + (v[:, 1] / sy + .5) * .5], 1)
    return m.vertices, uv, m.faces
def panel(length, width):  # a flat solar wing in the XZ plane, texture once over the whole wing
    V = np.array([[0, 0, -width / 2], [length, 0, -width / 2], [length, 0, width / 2], [0, 0, width / 2]], float)
    UV = np.array([[0, 0], [length / width / 2, 0], [length / width / 2, 1], [0, 1]], float)
    return V, UV, np.array([[0, 1, 2], [0, 2, 3]])
def sphere(r):
    m = trimesh.creation.uv_sphere(r, count=[18, 24]); v = m.vertices
    uv = np.stack([np.arctan2(v[:, 2], v[:, 1]) / (2 * np.pi) + .5, v[:, 0] / (2 * r) + .5], 1)
    return v, uv, m.faces

PARTS = []
def add(geom, material, M=np.eye(4)):
    V, UV, F = geom
    m = trimesh.Trimesh(vertices=V, faces=F, process=False, visual=TextureVisuals(uv=UV, material=MAT[material]))
    m.apply_transform(M); PARTS.append(m)
def T(x=0, y=0, z=0): M = np.eye(4); M[:3, 3] = [x, y, z]; return M
def Rz(a): return trimesh.transformations.rotation_matrix(a, [0, 0, 1])
def Ry(a): return trimesh.transformations.rotation_matrix(a, [0, 1, 0])
def Rx(a): return trimesh.transformations.rotation_matrix(a, [1, 0, 0])
def axis_to(d):  # rotation taking +X to a direction ('+y', '-y', '+z', '-z', '+x', '-x')
    return {'+x': np.eye(4), '-x': Rz(np.pi), '+y': Rz(np.pi / 2), '-y': Rz(-np.pi / 2), '+z': Ry(-np.pi / 2), '-z': Ry(np.pi / 2)}[d]

def wing(M, length, width, mat='array', mast=True):
    """a solar wing sticking out along +Z of frame M, cells facing +Y"""
    add(panel(length, width), mat, M @ T(0, 0, 0) @ Ry(-np.pi / 2) @ T(0.2, 0, 0))
    if mast: add(box(0.12, 0.12, length + .3), 'grey', M @ T(0, 0, length / 2 + .1))

# ---------- the station (core axis = X, front/node = +X, up = +Y) ----------
NODE = 6.2
# core module: aft section 4.15 m, transition, 2.9 m work section, then the node sphere
add(lathe([(-6.6, 2.0), (-6.4, 2.08), (-1.2, 2.08), (0.0, 1.45), (4.9, 1.45), (5.2, 1.0)]), 'hull')
add(sphere(1.15), 'hull2', T(NODE))
add(lathe([(-6.9, 1.3), (-6.6, 2.0)]), 'grey')                       # aft skirt
# Kvant-1 behind the core, then a Progress cargo ship
add(lathe([(-12.4, 1.1), (-12.0, 2.0), (-7.0, 2.0), (-6.9, 1.3)]), 'hull')
add(lathe([(-19.6, 1.25), (-19.2, 1.36), (-16.0, 1.36), (-15.4, 1.1), (-13.6, 1.1), (-13.0, .55), (-12.4, .5)], tile=4), 'green')
for s in (1, -1): wing(T(-18.2, 0, s * 1.4) @ (Rx(np.pi) if s < 0 else np.eye(4)), 4.6, 1.2, 'array2')
# Soyuz at the front port
add(lathe([(NODE + 1.1, .4), (NODE + 1.5, .6), (NODE + 1.5, 1.0)], tile=3), 'green')
add(sphere(1.1), 'green', T(NODE + 2.6))
add(lathe([(NODE + 3.6, 1.0), (NODE + 5.6, 1.1), (NODE + 5.7, 1.25), (NODE + 8.2, 1.36), (NODE + 8.5, 1.1)], tile=4), 'green')
for s in (1, -1): wing(T(NODE + 7.4, 0, s * 1.4) @ (Rx(np.pi) if s < 0 else np.eye(4)), 4.2, 1.1, 'array2')

def module(direction, length=12.4, big=2.18, small=1.45, mat='hull'):
    """a big Mir module docked on a side port of the node, pointing outward"""
    M = T(NODE) @ axis_to(direction)
    prof = [(1.1, .45), (1.7, .75), (2.1, small), (5.4, small), (6.4, big), (length - .7, big), (length - .2, 1.2), (length, .6)]
    add(lathe(prof), mat, M)
    return M
KV2 = module('+y', 12.2)                       # Kvant-2
KRI = module('-y', 12.0, mat='hull2')          # Kristall
SPE = module('+z', 12.5)                       # Spektr
PRI = module('-z', 12.0, mat='hull2')          # Priroda
# gold insulation bands, as in the photos
for M, xs in ((KV2, (3.0, 7.8)), (SPE, (2.6, 9.5)), (KRI, (4.0,)), (PRI, (8.2,))):
    for x in xs: add(lathe([(x, 2.21 if x > 6 else 1.48), (x + .9, 2.21 if x > 6 else 1.48)], tile=2), 'gold', M)
# Docking Module on the end of Kristall, with its two little arrays
add(lathe([(12.0, .6), (12.4, 1.1), (16.6, 1.1), (17.0, .6)], tile=3), 'hull', KRI)
for s in (1, -1): wing(KRI @ T(15.6, 0, s * 1.1) @ (Rx(np.pi) if s < 0 else np.eye(4)), 2.4, 1.0)

# solar wings (lengths and placements approximated from photos)
# core: two big side wings and one on top
for s in (1, -1): wing(T(-3.6, 0, s * 2.1) @ (Rx(np.pi) if s < 0 else np.eye(4)), 10.6, 3.3, 'array')
wing(T(-3.6, 2.1, 0) @ Rx(-np.pi / 2), 9.0, 2.8, 'array2')
# Kvant-2: two wings near its outer end
for s in (1, -1): wing(KV2 @ T(9.6, 0, s * 2.2) @ (Rx(np.pi) if s < 0 else np.eye(4)), 9.8, 3.0, 'array')
# Kristall: one long pair
for s in (1, -1): wing(KRI @ T(9.0, 0, s * 2.2) @ (Rx(np.pi) if s < 0 else np.eye(4)), 13.0, 3.6, 'array2')
# Spektr: four wings in an X near its outer end (one was damaged in the 1997 collision)
for k, a in enumerate((np.pi / 4, 3 * np.pi / 4, 5 * np.pi / 4, 7 * np.pi / 4)):
    wing(SPE @ Rx(a) @ T(10.6, 0, 2.2), 9.0 if k != 2 else 6.0, 2.6, 'array')
# Kvant-1: the Sofora truss tower with the VDU thruster block on top, and one wing moved from Kristall
SOF = T(-9.4, 2.0, 0) @ Rz(-0.18)
H, w = 14.0, 0.9
for cx, cz in ((-w, -w), (w, -w), (-w, w), (w, w)): add(box(.1, H, .1), 'grey', SOF @ T(cx / 2, H / 2, cz / 2))
for k in range(10):
    y = H * k / 10
    for cx, cz, sx, sz in ((0, -w / 2, w, .06), (0, w / 2, w, .06), (-w / 2, 0, .06, w), (w / 2, 0, .06, w)):
        add(box(sx, .06, sz), 'grey', SOF @ T(cx, y, cz))
    add(box(.05, np.hypot(H / 10, w), .05), 'grey', SOF @ T(0, y + H / 20, -w / 2) @ Rz(np.arctan2(w, H / 10)))
add(box(1.6, 1.0, 1.6), 'gold', SOF @ T(0, H + .5, 0))
add(lathe([(0, .35), (0, .5), (.8, .2)], tile=1), 'dark', SOF @ T(0, H + 1.0, 0) @ Rz(np.pi / 2))
wing(T(-10.2, 0, -2.1) @ Rx(np.pi) @ Ry(0.15), 12.0, 3.4, 'array')
# Strela cargo cranes on the core
for s in (1, -1): add(box(.15, .15, 9.0), 'grey', T(2.0, 1.5, s * 4.4) @ Rx(s * 0.5))
# small antennas and lights
add(box(.1, 2.2, .1), 'grey', T(3.0, 2.5, 0)); add(sphere(.45), 'grey', T(3.0, 3.6, 0))
add(box(.08, .08, 2.6), 'grey', SPE @ T(12.3, 0, 0) @ Rx(.4))

# one mesh per material: few draw calls, one texture copy each
groups = {}
for m in PARTS: groups.setdefault(m.visual.material.name, []).append(m)
merged = []
for name, ms in groups.items():
    g = trimesh.util.concatenate(ms); g.visual = TextureVisuals(uv=np.vstack([m.visual.uv for m in ms]), material=ms[0].visual.material); merged.append(g)
scene = trimesh.Scene(merged)
glb = trimesh.exchange.gltf.export_glb(scene)
open(OUT, 'wb').write(glb)
print('wrote', OUT, round(len(glb) / 1024), 'KB,', len(PARTS), 'parts,', sum(len(p.faces) for p in PARTS), 'triangles')

# ---------- repack: textures as JPEG (much smaller than noisy PNGs) ----------
import json, struct
def repack_jpeg(path, q=82):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + n]); bin0 = 20 + n; bl = struct.unpack('<I', b[bin0:bin0 + 4])[0]; BIN = b[bin0 + 8:bin0 + 8 + bl]
    img_views = {im['bufferView'] for im in j['images']}
    out, views = bytearray(), []
    for i, bv in enumerate(j['bufferViews']):
        data = BIN[bv.get('byteOffset', 0): bv.get('byteOffset', 0) + bv['byteLength']]
        if i in img_views:
            buf = io.BytesIO(); Image.open(io.BytesIO(data)).convert('RGB').save(buf, 'JPEG', quality=q); data = buf.getvalue()
        while len(out) % 4: out.append(0)
        nv = dict(bv); nv['byteOffset'] = len(out); nv['byteLength'] = len(data); out += data; views.append(nv)
    while len(out) % 4: out.append(0)
    j['bufferViews'] = views; j['buffers'] = [{'byteLength': len(out)}]
    for im in j['images']: im['mimeType'] = 'image/jpeg'
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    glb = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(out)) + struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(out)) + b'BIN\x00' + bytes(out)
    open(path, 'wb').write(glb); return len(glb)
print('repacked', round(repack_jpeg(OUT) / 1024), 'KB')
