// =====================================================================
// Upcoming launches: live list from launches-live.json (GitHub robot) + big missions from NASA's schedule
// =====================================================================
const SS = window.SS;
const $ = id => document.getElementById(id);
const { info, INFO } = SS.cosmos;
// Live list: a GitHub robot saves the next launches from The Space Devs into launches-live.json twice a day
let LIVE = null;
const TYPE_FR = { Communications: 'Télécommunications', 'Earth Science': 'Observation de la Terre', 'Government/Top Secret': 'Mission gouvernementale', Resupply: 'Ravitaillement',
  'Human Exploration': 'Vol habité', Tourism: 'Tourisme spatial', 'Test Flight': "Vol d'essai", Technology: 'Technologie', Navigation: 'Navigation', Astrophysics: 'Astrophysique',
  'Planetary Science': 'Exploration planétaire', Heliophysics: 'Étude du Soleil', 'Robotic Exploration': 'Exploration robotique', 'Dedicated Rideshare': 'Covoiturage spatial', Unknown: 'Mission inconnue' };
const SITE = [[/Kennedy|Cape Canaveral/i, 'LS_KSC'], [/Kourou|Guiana/i, 'LS_Kourou'], [/Baikonur/i, 'LS_Baikonur'], [/Jiuquan/i, 'LS_Jiuquan'], [/Wenchang/i, 'LS_Wenchang'],
  [/Sriharikota|Satish Dhawan/i, 'LS_Sriharikota'], [/Tanegashima/i, 'LS_Tanegashima'], [/Starbase|Boca Chica/i, 'LS_Starbase']];
const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function liveRows(fr, now) {
  if (!LIVE?.items?.length) return '';
  const rows = LIVE.items.filter(l => Date.parse(l.t) > now - 36e5).slice(0, 6).map(l => {
    const t = new Date(l.t), exact = ['SEC', 'MIN', 'HR', 'Second', 'Minute', 'Hour'].includes(l.prec);
    let when = t.toLocaleString(fr ? 'fr-FR' : 'en-GB', exact ? { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short' });
    const month = ['M', 'Month', 'Q', 'Quarter', 'Y', 'Year'].includes(l.prec);
    if (month) when = (fr ? 'courant ' : 'sometime in ') + t.toLocaleString(fr ? 'fr-FR' : 'en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
    else if (!exact) when = (fr ? 'vers le ' : 'around ') + when;
    const ms = t - now, h = Math.floor(ms / 36e5);
    if (ms > 0 && !month) when += ms < 36e5 ? (fr ? ' · décollage imminent !' : ' · lift-off very soon!') : h < 48 ? (fr ? ` · dans ${h} h` : ` · in ${h} h`) : (fr ? ` · dans ${Math.floor(h / 24)} jours` : ` · in ${Math.floor(h / 24)} days`);
    const go = (SITE.find(([re]) => re.test(l.loc || '')) || [0, 'Earth'])[1], key = SS.bodies[go] ? go : 'Earth';
    const what = [l.r, l.type === 'Unknown' ? '' : fr ? (TYPE_FR[l.type] || l.type) : l.type].filter(Boolean).join(' · ');
    const nm = fr && l.n === 'Unknown Payload' ? 'Charge secrète' : l.n === 'Unknown Payload' ? 'Secret payload' : l.n;
    const where = (l.loc || '').split(',')[0];
    return `<div class="ln" data-go="${key}" style="cursor:pointer;padding:4px 0;border-top:1px solid rgba(255,90,90,.25)"><span style="font-size:11px;color:#ff8a8a">${esc(when)}</span><br><b style="display:inline;font-size:13px">🚀 ${esc(nm)}</b> <span style="opacity:.75">· ${esc(what)}</span>${where ? `<br><span style="font-size:11px;opacity:.6">📍 ${esc(where)}</span>` : ''}</div>`;
  }).join('');
  return rows ? `<div style="font-weight:700;color:#ff6b6b;margin:6px 0 2px">🔴 ${fr ? 'Prochains décollages (en direct)' : 'Next lift-offs (live)'}</div>${rows}
    <div style="font-size:11px;opacity:.6;margin:4px 0 8px">${fr ? 'Mis à jour automatiquement grâce à' : 'Updated automatically by'} <a href="https://thespacedevs.com/" target="_blank" rel="noopener" style="color:#ffd27a">The Space Devs</a></div>
    <div style="font-weight:700;color:#ffd27a;margin:2px 0">⭐ ${fr ? 'Grandes missions à venir' : 'Big missions coming up'}</div>` : '';
}
const UPDATED = ['23 Dec 2026', '23 déc. 2026'];
const LIST = [ // when (en, fr), name, what (en, fr), where to fly, exact date for a countdown
  ['19 Jan 2027 (NET)', '19 janv. 2027 (au plus tôt)', 'Boeing Starliner-1', 'Uncrewed test and cargo flight to the ISS', 'Vol d\'essai sans équipage, avec du fret, vers l\'ISS', 'ISS', Date.UTC(2027, 0, 19, 19, 35)],
  ['Jan 2027 (planned)', 'Janv. 2027 (prévu)', 'Griffin-1 (Astrobotic)', 'Robotic Moon lander', 'Atterrisseur lunaire robotisé', 'Moon'],
  ['Early 2027', 'Début 2027', 'IM-3 (Intuitive Machines)', 'Robotic Moon lander', 'Atterrisseur lunaire robotisé', 'Moon'],
  ['2027', '2027', 'HTV-X2 (JAXA)', 'Japanese cargo ship to the ISS', 'Cargo japonais vers l\'ISS', 'ISS'],
  ['2027', '2027', 'Artemis III', 'Crewed docking test in orbit around Earth', 'Test d\'amarrage habité en orbite autour de la Terre', 'ArtemisAll'],
  ['2027', '2027', 'IM-4 (Intuitive Machines)', 'Robotic Moon lander', 'Atterrisseur lunaire robotisé', 'Moon'],
  ['2027', '2027', 'Blue Ghost Mission 2 (Firefly)', 'Robotic Moon lander', 'Atterrisseur lunaire robotisé', 'Moon'],
  ['2027', '2027', 'Blue Moon Mark 1 (Blue Origin)', 'Robotic Moon lander', 'Atterrisseur lunaire robotisé', 'Moon'],
  ['2027', '2027', 'SunRISE', 'Six small satellites listening to radio bursts from the Sun', 'Six petits satellites qui écoutent les sursauts radio du Soleil', 'Sun'],
  ['2028', '2028', 'Artemis IV', 'First Artemis Moon landing', 'Premier alunissage Artemis', 'ArtemisIV'],
];
function html() {
  const fr = SS.lang === 'fr', now = Date.now();
  const rows = LIST.map(([w, wf, name, what, whatf, go, at]) => {
    let when = fr ? wf : w;
    if (at) { const d = Math.ceil((at - now) / 864e5); if (d > 1) when += fr ? ` · dans ${d} jours` : ` · in ${d} days`; else if (d >= 0) when += fr ? ' · très bientôt' : ' · any moment now'; }
    return `<div class="ln" data-go="${go}" style="cursor:pointer;padding:4px 0;border-top:1px solid rgba(140,160,255,.15)"><span style="font-size:11px;color:#ffd27a">${when}</span><br><b style="display:inline;font-size:13px">🚀 ${name}</b> <span style="opacity:.75">· ${fr ? whatf : what}</span></div>`;
  }).join('');
  return `${fr ? 'Touchez une mission pour voir sa destination.' : 'Tap a mission to fly to where it is going.'}<div style="max-height:min(52vh,420px);overflow:auto;margin-top:4px">${liveRows(fr, now)}${rows}</div>
    <div style="font-size:11px;opacity:.6;margin-top:6px">${fr ? `D'après le calendrier de la NASA, au ${UPDATED[1]}. Les dates changent souvent :` : `From NASA's schedule, as of ${UPDATED[0]}. Dates often change:`} <a href="https://www.nasa.gov/event-type/launch-schedule/" target="_blank" rel="noopener" style="color:#ffd27a">${fr ? 'calendrier à jour ›' : 'latest schedule ›'}</a></div>`;
}
fetch(new URL('launches-live.json', import.meta.url).href + '?t=' + Date.now()).then(r => r.ok ? r.json() : null).then(j => {
  if (!j?.items) return; LIVE = j; INFO.Launches.fact = html();
  if (SS.more.INFO_EN?.Launches) SS.more.INFO_EN.Launches.fact = INFO.Launches.fact;
}).catch(() => {});
SS.bodies.Launches = { obj: SS.bodies.Earth.obj, radius: 1, view: 4.2 };
info('Launches', '🗓️ Upcoming launches', 'Launch schedule', 'from Earth to the ISS, the Moon and beyond', html());
{ const prev = SS.onFocus; SS.onFocus = key => {
    if (key === 'Launches') { INFO.Launches.fact = html(); if (SS.more.INFO_EN?.Launches) SS.more.INFO_EN.Launches.fact = INFO.Launches.fact; }
    prev(key);
    if (key !== 'Launches') return;
    for (const el of $('info').querySelectorAll('.ln')) el.onclick = () => { SS.focusSel.value = el.dataset.go; SS.go(el.dataset.go); };
  }; }
{ // menu: first entry of the launch sites group
  const og = [...SS.focusSel.querySelectorAll('optgroup')].find(g => g.label === '🚀 Launch sites & NASA');
  const o = document.createElement('option'); o.value = 'Launches'; o.textContent = '🗓️ Upcoming launches';
  og ? og.prepend(o) : SS.focusSel.appendChild(o);
}
SS.i18nAdd?.({ ui: { '🗓️ Upcoming launches': '🗓️ Prochains lancements' }, name: { '🗓️ Upcoming launches': '🗓️ Prochains lancements' },
  cat: { 'Launch schedule': 'Calendrier des lancements' }, dist: { 'from Earth to the ISS, the Moon and beyond': "de la Terre vers l'ISS, la Lune et au-delà" } });
await import('./fun.js' + new URL(import.meta.url).search);
