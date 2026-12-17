"""Keep docs/data/moons.json in step with NASA's official moon counts.
Reads NASA Space Place's "How many moons does each planet have?" page, finds each planet's count,
and only saves when every number it reads is sensible (moons are only ever added, never taken away).
Run weekly by .github/workflows/moons.yml."""
import json, re, urllib.request, datetime, html
URL = 'https://spaceplace.nasa.gov/how-many-moons/en/'
P = 'docs/data/moons.json'
WORDS = {'no': 0, 'zero': 0, 'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5}
data = json.load(open(P))
try:
    req = urllib.request.Request(URL, headers={'User-Agent': 'MidnightSatellite-moon-counter/1.0'})
    page = html.unescape(re.sub(r'<[^>]+>', ' ', urllib.request.urlopen(req, timeout=30).read().decode('utf-8', 'ignore')))
except Exception as e:
    print('NASA page not reachable, keeping the current counts:', e); raise SystemExit(0)
page = re.sub(r'\s+', ' ', page)
changed = False
for planet in ['Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune']:
    m = re.search(planet + r"[^.]{0,120}?\bhas (\d+|\w+) (?:known |confirmed |official )?moons", page)
    if not m: print(planet, ': not found, kept', data['planets'][planet]); continue
    v = m.group(1); n = int(v) if v.isdigit() else WORDS.get(v.lower())
    old = data['planets'][planet]
    if n is None or n < old or n > old + 200: print(planet, ': odd value', v, 'kept', old); continue
    if n != old: print(planet, old, '->', n); data['planets'][planet] = n; changed = True
if changed:
    data['updated'] = datetime.date.today().isoformat()
    json.dump(data, open(P, 'w'))
print('changed' if changed else 'no change')
