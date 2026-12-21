"""Build docs/data/realgalaxies.bin for the Space Explorer galaxy map.

Sources (both read from VizieR):
  - 2MASS Redshift Survey, Huchra et al. 2012 (J/ApJS/199/26): ~44,600 galaxies, distance from redshift.
  - Updated Nearby Galaxy Catalog, Karachentsev et al. 2013 (J/AJ/145/101): ~870 galaxies within ~11 Mpc,
    with measured distances (used for the near volume, where redshift distances don't work).

Record = 8 bytes, little-endian: int16 x, y, z (Mpc x 100, same supergalactic frame as galaxies.html:
y = SGZ up), uint8 kind (0 elliptical/lenticular, 1 spiral, 2 irregular/dwarf, 3 unclassified),
uint8 brightness (log10 Ks luminosity: 7 + b/255*4.6).
"""
import math, re, struct, sys

H0 = 70.0          # km/s/Mpc
NEAR = 10.5        # Mpc: inside this we use the nearby catalogue's measured distances
FAR = 262.0        # Mpc: a little past the map's 250 Mpc reach

D2R = math.pi / 180
def gvec(l, b):
    return (math.cos(b*D2R)*math.cos(l*D2R), math.cos(b*D2R)*math.sin(l*D2R), math.sin(b*D2R))
SZ, SX = gvec(47.37, 6.32), gvec(137.37, 0)
SY = (SZ[1]*SX[2]-SZ[2]*SX[1], SZ[2]*SX[0]-SZ[0]*SX[2], SZ[0]*SX[1]-SZ[1]*SX[0])
dot = lambda a, b: a[0]*b[0] + a[1]*b[1] + a[2]*b[2]
def scene(l, b, d):
    v = [c*d for c in gvec(l, b)]
    return dot(v, SX), dot(v, SZ), -dot(v, SY)

def sep(l1, b1, l2, b2):
    c = math.sin(b1*D2R)*math.sin(b2*D2R) + math.cos(b1*D2R)*math.cos(b2*D2R)*math.cos((l1-l2)*D2R)
    return math.acos(max(-1, min(1, c))) / D2R

# Rich clusters: galaxies inside them have large orbital speeds, which stretches them into long
# "fingers" pointing at us when distance comes from redshift. Pull members back towards the
# cluster distance (same distances as the map's named objects).
# name, l, b, radius (deg), cz range (km/s), distance (Mpc)
CLUSTERS = [
    ('Virgo',     283.78, 74.49, 6.0,  (-500, 2800), 16.5),
    ('Fornax',    236.72, -53.64, 4.0, (600, 2400), 19.0),
    ('Hydra',     269.60, 26.50, 2.5,  (2300, 5600), 50.0),
    ('Centaurus', 302.40, 21.60, 3.0,  (1800, 5600), 52.0),
    ('Norma',     325.30, -7.30, 3.0,  (3300, 6600), 68.0),
    ('Perseus',   150.57, -13.26, 3.0, (3400, 7400), 73.0),
    ('Coma',       58.10, 87.96, 3.5,  (4300, 9800), 100.0),
    ('Hercules',   31.50, 44.50, 2.0,  (9000, 12800), 150.0),
]
SQUEEZE = 0.12

def rows(path):
    out = [l.rstrip('\n').split('\t') for l in open(path) if l.strip() and not l.startswith('#')]
    return out[0], out[3:]

recs = []
stats = {'2mrs': 0, 'ungc': 0, 'squeezed': 0}

# ---- nearby catalogue ----
h, data = rows(sys.argv[2])
ix = {k: i for i, k in enumerate(h)}
for r in data:
    try:
        l, b, d = float(r[ix['_Glon']]), float(r[ix['_Glat']]), float(r[ix['Dist']])
    except ValueError:
        continue
    if d > NEAR or d < 0.03:      # skip the Milky Way's own satellites closer than ~30 kpc
        continue
    tt = r[ix['TT']].strip()
    t = int(tt) if tt else 99
    kind = 0 if t < 1 else 1 if t <= 8 else 2 if t <= 11 else 3
    kl = r[ix['KLum']].strip()
    logL = float(kl) if kl else 7.0
    recs.append((scene(l, b, d), kind, logL)); stats['ungc'] += 1

# ---- 2MRS ----
h, data = rows(sys.argv[1])
ix = {k: i for i, k in enumerate(h)}
for r in data:
    cz = r[ix['cz']].strip()
    if not cz:
        continue
    cz = int(cz); l, b = float(r[ix['GLON']]), float(r[ix['GLAT']])
    d = cz / H0
    for name, cl, cb, rad, (lo, hi), cd in CLUSTERS:
        if lo <= cz <= hi and sep(l, b, cl, cb) < rad:
            d = cd + (d - cd) * SQUEEZE; stats['squeezed'] += 1
            break
    if d <= NEAR or d > FAR:
        continue
    t = re.match(r'-?\d+', r[ix['type']].strip())
    t = int(t.group()) if t else 98
    kind = 0 if t <= 0 else 1 if t <= 9 or t in (19, 20) else 2 if t <= 16 else 3
    k = float(r[ix['Ktmag']])
    logL = -0.4 * (k - (5*math.log10(d) + 25) - 3.28)
    recs.append((scene(l, b, d), kind, logL)); stats['2mrs'] += 1

buf = bytearray()
for (x, y, z), kind, logL in recs:
    bri = max(0, min(255, round((logL - 7) / 4.6 * 255)))
    buf += struct.pack('<hhhBB', round(x*100), round(y*100), round(z*100), kind, bri)
open(sys.argv[3], 'wb').write(buf)
print(stats, 'records', len(recs), 'bytes', len(buf))
