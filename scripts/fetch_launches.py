"""Fetches the next rocket launches from The Space Devs (Launch Library 2) and writes docs/launches-live.json for Space Explorer."""
import json, urllib.request, sys, datetime
URL = 'https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=40&mode=normal'
OUT = 'docs/launches-live.json'
def g(d, *keys):
    for k in keys:
        if not isinstance(d, dict): return None
        d = d.get(k)
    return d
try:
    req = urllib.request.Request(URL, headers={'User-Agent': 'space-explorer-launch-bot (github.com/Midnightsatellite/space)'})
    data = json.load(urllib.request.urlopen(req, timeout=40))
except Exception as e:
    print('API not reachable, keeping old list:', e); sys.exit(0)
now = datetime.datetime.now(datetime.timezone.utc)
items, starlink = [], 0
for r in data.get('results', []):
    net = r.get('net')
    if not net: continue
    try:
        t = datetime.datetime.fromisoformat(net.replace('Z', '+00:00'))
        if t < now - datetime.timedelta(hours=2): continue
    except Exception: continue
    if (g(r, 'status', 'abbrev') or '') in ('Success', 'Failure', 'Partial Failure', 'Deployed'): continue
    name = r.get('name') or ''
    mission = g(r, 'mission', 'name') or name.split('|')[-1].strip()
    if 'starlink' in name.lower():
        starlink += 1
        if starlink > 2: continue
    items.append({
        'n': mission,
        'r': g(r, 'rocket', 'configuration', 'name') or name.split('|')[0].strip(),
        'p': g(r, 'launch_service_provider', 'name') or '',
        't': net,
        'prec': g(r, 'net_precision', 'abbrev') or g(r, 'net_precision', 'name') or '',
        'st': g(r, 'status', 'abbrev') or '',
        'type': g(r, 'mission', 'type') or '',
        'orbit': g(r, 'mission', 'orbit', 'abbrev') or g(r, 'mission', 'orbit', 'name') or '',
        'pad': g(r, 'pad', 'name') or '',
        'loc': g(r, 'pad', 'location', 'name') or '',
    })
    if len(items) >= 12: break
if not items:
    print('no launches returned, keeping old list'); sys.exit(0)
try: old = json.load(open(OUT))
except Exception: old = {}
if old.get('items') == items: print('no change'); sys.exit(0)
json.dump({'updated': now.strftime('%Y-%m-%dT%H:%M:%SZ'), 'source': 'The Space Devs (Launch Library 2)', 'items': items}, open(OUT, 'w'), ensure_ascii=False, indent=1)
print('saved', len(items), 'launches')
