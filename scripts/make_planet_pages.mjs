// =====================================================================
// Builds one real web page per world, in English and French, for Google search:
//   docs/planets/<name>.html   and   docs/planets/fr/<name>.html
// plus docs/planets/index.html (+ fr) and docs/sitemap.xml.
// The facts come straight from the app (planetinfo.js fact sheets, interior.js layers), so the pages
// stay in step with Space Explorer. Each page has a big "Explore in 3D" button that opens the world
// in the app with its inside view already open.
// Run: node scripts/make_planet_pages.mjs   (the GitHub Action runs it on every push)
// =====================================================================
import fs from 'fs';
import vm from 'vm';
const DOCS = new URL('../docs/', import.meta.url).pathname;
const SITE = 'https://midnightsatellite.github.io/space/';
const between = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));

// ---------- data from the app ----------
const pi = fs.readFileSync(DOCS + 'planetinfo.js', 'utf8');
const D = vm.runInNewContext(between(pi, 'const L = {', 'const card') + '; ({ L, D })');
const it = fs.readFileSync(DOCS + 'interior.js', 'utf8');
const IW = vm.runInNewContext(between(it, 'const C = {', 'const nm =') + '; ({ W, KIND, NAMES_FR, NAMES_EN })');
const { L, D: FACTS } = D, { W, KIND, NAMES_FR } = IW;

const ORDER = ['Sun', 'Mercury', 'Venus', 'Earth', 'Moon', 'Mars', 'Ceres', 'Jupiter', 'Io', 'Europa', 'Ganymede', 'Callisto', 'Saturn', 'Mimas', 'Enceladus', 'Titan',
  'Uranus', 'Miranda', 'Neptune', 'Triton', 'Pluto'];
const KINDNAME = { Sun: ['star', 'étoile'], Moon: ['moon', 'lune'], Io: ['moon of Jupiter', 'lune de Jupiter'], Europa: ['moon of Jupiter', 'lune de Jupiter'],
  Ganymede: ['moon of Jupiter', 'lune de Jupiter'], Callisto: ['moon of Jupiter', 'lune de Jupiter'], Mimas: ['moon of Saturn', 'lune de Saturne'],
  Enceladus: ['moon of Saturn', 'lune de Saturne'], Titan: ['moon of Saturn', 'lune de Saturne'], Miranda: ['moon of Uranus', 'lune d\'Uranus'],
  Triton: ['moon of Neptune', 'lune de Neptune'], Pluto: ['dwarf planet', 'planète naine'], Ceres: ['dwarf planet', 'planète naine'] };
const name = (k, F) => F ? (NAMES_FR[k] || k) : k;
const slug = k => k.toLowerCase();
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const num = (n, F) => Math.round(n).toLocaleString(F ? 'fr-FR' : 'en-GB').replace(/ /g, ' ');
// French elision: "de Europe" → "d'Europe"
const de = (k, F) => { const n = name(k, F); return /^[AEIOUÉÈ]/i.test(n) ? `d'${n}` : `de ${n}`; };
const du = (k, F) => ({ Soleil: 'du Soleil', Terre: 'de la Terre', Lune: 'de la Lune' }[name(k, F)] || de(k, F));
const le = (k, F) => ({ Soleil: 'le Soleil', Terre: 'la Terre', Lune: 'la Lune' }[name(k, F)] || name(k, F));

// a quarter-cut picture of the layers, drawn as SVG (same colours as the 3D view)
function cutaway(w) {
  const R = 150, cx = 170, cy = 170; let s = '';
  const edges = []; let prev = 0; for (const l of w.L) { const e = Math.max(l[0], prev + 0.03); edges.push(Math.min(1, e)); prev = e; } edges[edges.length - 1] = 1;
  const outer = w.L[w.L.length - 1][1];
  s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="${outer}" opacity=".55"/><circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${outer}" stroke-width="2"/>`;
  for (let i = w.L.length - 1; i >= 0; i--) { const r = edges[i] * R;
    s += `<path d="M${cx},${cy} L${cx + r},${cy} A${r},${r} 0 0,0 ${cx},${cy - r} Z" fill="${w.L[i][1]}" stroke="rgba(0,0,0,.35)" stroke-width="1"/>`; }
  w.L.forEach((l, i) => { const r = ((i ? edges[i - 1] : 0) + edges[i]) / 2 * R, a = (0.15 + 0.7 * (w.L.length > 1 ? i / (w.L.length - 1) : .5)) * Math.PI / 2;
    const x = cx + Math.cos(a) * r, y = cy - Math.sin(a) * r;
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="11" fill="#0b1024" stroke="#fff" stroke-width="1.5"/><text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" font-size="12" font-weight="700" text-anchor="middle" fill="#fff">${i + 1}</text>`; });
  return `<svg viewBox="0 0 340 340" width="300" height="300" role="img" aria-hidden="true">${s}</svg>`;
}

const CSS = `body{margin:0;background:#070b1c;color:#e8ecff;font:16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif}
a{color:#ffd27a}.wrap{max-width:860px;margin:0 auto;padding:22px 18px 60px}
header{display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:14px}header a{text-decoration:none}
h1{font-size:clamp(28px,5vw,42px);line-height:1.15;margin:26px 0 8px}h2{margin:34px 0 10px;color:#ffd27a;font-size:22px}
.lead{font-size:18px;color:#cfd6f5}.go{display:inline-block;margin:18px 0 6px;padding:14px 22px;border-radius:999px;background:#ffd27a;color:#241a00;font-weight:800;text-decoration:none;font-size:18px}
.go:hover{background:#ffe3a6}.sub{opacity:.75;font-size:14px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px}
.tile{background:rgba(140,160,255,.08);border-radius:10px;padding:8px 11px}.tile b{display:block;font-size:11px;letter-spacing:.05em;text-transform:uppercase;opacity:.65;font-weight:600}
.inside{display:flex;gap:22px;align-items:flex-start;flex-wrap:wrap}.layers{flex:1;min-width:260px;margin:0;padding:0;list-style:none}
.layers li{display:flex;gap:10px;margin:9px 0}.sw{flex:0 0 26px;height:26px;border-radius:50%;color:#000;font-weight:800;font-size:13px;text-align:center;line-height:26px}
.badge{display:inline-block;padding:2px 10px;border-radius:10px;color:#000;font-size:13px;font-weight:700}
.nav{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.nav a{padding:5px 11px;border:1px solid rgba(255,210,122,.4);border-radius:999px;text-decoration:none;font-size:14px}
footer{margin-top:44px;font-size:13px;opacity:.7}`;
const GC = '<script data-goatcounter="https://midnightsatellite.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>';

function page(k, F) {
  const i = F ? 1 : 0, w = W[k], d = FACTS[k], N = name(k, F), kind = KINDNAME[k]?.[i] || (F ? 'planète' : 'planet');
  const url = `${SITE}planets/${F ? 'fr/' : ''}${slug(k)}.html`, alt = `${SITE}planets/${F ? '' : 'fr/'}${slug(k)}.html`;
  const app = `../${F ? '../' : ''}?go=${encodeURIComponent(k)}&inside=1${F ? '&lang=fr' : ''}&ref=planet-page-${slug(k)}`;
  const title = F ? `${N} en 3D : ce qu'il y a à l'intérieur, chiffres et faits` : `${N} in 3D: what's inside, facts and numbers`;
  const intro = d ? d.intro[i] : (F ? `${N} est une ${kind}. Voici ce que les missions spatiales nous ont appris de son intérieur.` : `${N} is a ${kind}. Here is what space missions have taught us about its inside.`);
  const desc = (F ? `Explorez ${le(k, F)} en 3D, gratuitement : ses couches de l'intérieur, de la surface au cœur, et ses chiffres clés. ` : `Explore ${N} in 3D for free: its layers from the surface to the core, and its key numbers. `) + intro;
  let body = `<p class="lead">${esc(intro)}</p>
<a class="go" href="${app}">🔭 ${F ? `Explorer ${le(k, F)} en 3D` : `Explore ${N} in 3D`} →</a>
<div class="sub">${F ? 'Gratuit, sans inscription, sur téléphone ou ordinateur.' : 'Free, no sign-up, on phone or computer.'}</div>`;
  const faq = [];
  if (w) {
    const kd = KIND[w.kind];
    const rows = w.L.map((l, j) => { const inner = j ? w.L[j - 1][0] : 0, th = (l[0] - inner) * w.km;
      const size = j === 0 ? (F ? `rayon d'environ ${num(th, F)} km` : `about ${num(th, F)} km radius`) : (F ? `environ ${num(th, F)} km d'épaisseur` : `about ${num(th, F)} km thick`);
      return `<li><span class="sw" style="background:${l[1]}">${j + 1}</span><span><b>${esc(l[2 + i])}</b> · <span class="sub">${size}</span>${l[4 + i] ? `<br>${esc(l[4 + i])}` : ''}</span></li>`; }).join('');
    body += `<h2>${F ? `Qu'y a-t-il à l'intérieur ${du(k, F)} ?` : `What's inside ${N}?`}</h2>
<p><span class="badge" style="background:${kd[2]}">${esc(kd[i])}</span> <span class="sub">${F ? 'Source' : 'Source'}${F ? ' : ' : ': '}${esc(w.src[i])}</span></p>
<div class="inside">${cutaway(w)}<ol class="layers">${rows}</ol></div>
<p class="sub">${F ? 'Dans Space Explorer, un quartier glisse hors du globe 3D pour montrer ces couches : touchez « 🔬 Voir l\'intérieur ».' : 'In Space Explorer, a wedge slides out of the 3D globe to show these layers: tap "🔬 See inside".'}</p>`;
    faq.push([F ? `Qu'y a-t-il à l'intérieur ${du(k, F)} ?` : `What is inside ${N}?`,
      (F ? `De l'extérieur vers le centre : ` : 'From the outside in: ') + w.L.slice().reverse().map(l => l[2 + i].toLowerCase()).join(', ') + '.']);
  }
  if (d) {
    body += `<h2>${F ? 'Les chiffres clés' : 'Key numbers'}</h2><div class="grid">${d.tiles.map(([l, en, fr]) => `<div class="tile"><b>${esc(L[l][i])}</b>${esc(F ? fr : en)}</div>`).join('')}</div>
<h2>${F ? 'À savoir' : 'Good to know'}</h2><ul>${d.facts.map(f => `<li>${esc(f[i])}</li>`).join('')}</ul>
<p><b>🚀 ${F ? 'Ils y sont allés' : 'Visited by'}${F ? ' : ' : ': '}</b>${esc(d.went[i])}</p>`;
    const size = d.tiles.find(t => t[0] === 'size'); if (size) faq.push([F ? `Quelle est la taille ${du(k, F)} ?` : `How big is ${N}?`, F ? size[2] : size[1]]);
    d.facts.slice(0, 2).forEach(f => faq.push([F ? `Un fait étonnant sur ${le(k, F)} ?` : `What is a surprising fact about ${N}?`, f[i]]));
  }
  body += `<a class="go" href="${app}">🔭 ${F ? `Voir ${le(k, F)} en 3D` : `See ${N} in 3D`} →</a>
<h2>${F ? 'Autres mondes' : 'More worlds'}</h2><div class="nav">${ORDER.filter(x => x !== k).map(x => `<a href="${slug(x)}.html">${esc(name(x, F))}</a>`).join('')}</div>`;
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', name: title, url, inLanguage: F ? 'fr' : 'en', description: desc, isPartOf: { '@type': 'WebSite', name: 'Space Explorer – Midnight Satellite', url: SITE } },
    ...(faq.length ? [{ '@type': 'FAQPage', mainEntity: faq.slice(0, 4).map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }] : [])] };
  const img = fs.existsSync(DOCS + `s/img/${k}.jpg`) ? `${SITE}s/img/${k}.jpg` : `${SITE}og.jpg`;
  if (F) body = body.replace(/ ([?:!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
  return `<!DOCTYPE html>
<html lang="${F ? 'fr' : 'en'}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} – Space Explorer</title>
<meta name="description" content="${esc(desc.slice(0, 300))}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="${F ? 'fr' : 'en'}" href="${url}"><link rel="alternate" hreflang="${F ? 'en' : 'fr'}" href="${alt}"><link rel="alternate" hreflang="x-default" href="${SITE}planets/${slug(k)}.html">
<meta property="og:type" content="article"><meta property="og:site_name" content="Midnight Satellite"><meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc.slice(0, 200))}"><meta property="og:image" content="${img}">
<meta name="twitter:card" content="summary_large_image"><link rel="icon" href="../${F ? '../' : ''}icon-192.png">
<style>${CSS}</style>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
${GC}</head><body><div class="wrap">
<header><a href="index.html">🪐 ${F ? 'Les mondes en 3D' : 'Worlds in 3D'}</a><a href="${F ? '../' : 'fr/'}${slug(k)}.html">${F ? 'English' : 'Français'}</a></header>
<h1>${esc(F ? title.replace(/ ([?:!])/g, '\u00a0$1') : title)}</h1>
${body}
<footer>Space Explorer · Midnight Satellite™ · <a href="https://midnightsatellite.github.io/explorer/">${F ? 'À propos' : 'About'}</a> · <a href="https://www.youtube.com/@MidnightSatellite${F ? 'FR' : ''}">YouTube</a></footer>
</div></body></html>
`;
}
function index(F) {
  const t = F ? 'Les planètes et les lunes en 3D : ce qu\'il y a à l\'intérieur' : 'Planets and moons in 3D: what\'s inside';
  const url = `${SITE}planets/${F ? 'fr/' : ''}`;
  const cards = ORDER.map(k => `<a href="${slug(k)}.html">${esc(name(k, F))}</a>`).join('');
  return `<!DOCTYPE html><html lang="${F ? 'fr' : 'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(t)} – Space Explorer</title><meta name="description" content="${esc(F ? 'Le Soleil, les planètes et leurs lunes en 3D, gratuitement : ouvrez-les pour voir leurs couches, du cœur à la surface.' : 'The Sun, the planets and their moons in 3D, free: open them up to see their layers, from the core to the surface.')}">
<link rel="canonical" href="${url}"><link rel="alternate" hreflang="en" href="${SITE}planets/"><link rel="alternate" hreflang="fr" href="${SITE}planets/fr/">
<style>${CSS}</style>${GC}</head><body><div class="wrap"><header><a href="../${F ? '../' : ''}">🔭 Space Explorer</a><a href="${F ? '../' : 'fr/'}">${F ? 'English' : 'Français'}</a></header>
<h1>${esc(t)}</h1><p class="lead">${F ? 'Choisissez un monde : chaque page montre ses couches, ses chiffres clés, et l\'ouvre en 3D dans Space Explorer.' : 'Pick a world: each page shows its layers and key numbers, and opens it in 3D in Space Explorer.'}</p>
<div class="nav">${cards}</div><a class="go" href="../${F ? '../?lang=fr&' : '?'}ref=planets-index">🔭 ${F ? 'Ouvrir Space Explorer' : 'Open Space Explorer'} →</a>
<footer>Space Explorer · Midnight Satellite™</footer></div></body></html>
`;
}
fs.mkdirSync(DOCS + 'planets/fr', { recursive: true });
let n = 0;
for (const F of [false, true]) {
  for (const k of ORDER) { if (!W[k] && !FACTS[k]) continue; fs.writeFileSync(DOCS + `planets/${F ? 'fr/' : ''}${slug(k)}.html`, page(k, F)); n++; }
  fs.writeFileSync(DOCS + `planets/${F ? 'fr/' : ''}index.html`, index(F));
}
// sitemap: the app, the planet pages and the share pages
const today = new Date().toISOString().slice(0, 10);
const urls = [SITE, `${SITE}?lang=fr`, `${SITE}planets/`, `${SITE}planets/fr/`, `${SITE}galaxies.html`,
  ...ORDER.flatMap(k => [`${SITE}planets/${slug(k)}.html`, `${SITE}planets/fr/${slug(k)}.html`])];
fs.writeFileSync(DOCS + 'sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${esc(u)}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
console.log(`${n} planet pages, 2 index pages, sitemap with ${urls.length} addresses`);
