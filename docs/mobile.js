// =====================================================================
// Tab layout for every screen: a bottom tab bar (Explore · Watch · Play · Quests · Settings) with a slide-up sheet,
// instead of the one long panel. On big screens the bar floats in the middle. ?classic=1 shows the old desktop panel.
// Existing buttons and switches are moved into the sheet, so they keep working exactly as before.
// =====================================================================
const SS = window.SS;
const classic = new URLSearchParams(location.search).has('classic');
if (!classic) build();

function build() {
  const $ = id => document.getElementById(id);
  const fr = () => SS.lang === 'fr';
  const T = {
    explore: ['Explore', 'Explorer'], watch: ['Watch', 'Regarder'], play: ['Play', 'Jouer'], quests: ['Quests', 'Quêtes'], learn: ['Learn', 'Apprendre'], channel: ['📺 New on Midnight Satellite', '📺 Nouveau sur Midnight Satellite'], lessons: ['How space works · 14 lessons', 'Comment marche l\'espace · 14 leçons'], settings: ['Settings', 'Réglages'],
    live: ['Live now', 'En direct'], games: ['More games', 'Autres jeux'], discover: ['Discover', 'Découvrir'], create: ['Create and share', 'Créer et partager'],
    back: ['‹ Back', '‹ Retour'], show: ['Show on screen', 'Afficher'], time: ['Time', 'Temps'], about: ['About', 'À propos'],
    solar: ['Solar System', 'Système solaire'], flight: ['Spaceflight', 'Vols spatiaux'], deep: ['Stars & beyond', 'Étoiles et au-delà'],
    events: ['Sky events', 'Événements du ciel'], earth: ['On Earth', 'Sur Terre'], other: ['More', 'Plus'],
  };
  const t = k => T[k][fr() ? 1 : 0];

  // the 34 "Fly to" groups, gathered into a few big sections (matched on the English group names)
  const SECTIONS = [
    ['solar', '☀️', ['Views', 'The Sun & planets', 'Moons', 'Dwarf planets', 'Far dwarf planets', 'Comets, asteroids & belts', 'Interstellar visitors', 'Moon landing sites', 'Mars: rovers & landmarks']],
    ['flight', '🚀', ['Missions in flight', 'Launch sites & NASA', 'Around Earth', 'SpaceX', 'Europe on the ISS', 'ESA missions', 'NASA science fleet', 'Spacecraft', 'Space telescopes & satellites', 'Astronauts', 'Animals in space', 'Animaux']],
    ['deep', '✨', ['Stars (nearest first)', 'Exoplanets', 'Galaxy of Horrors', 'Star clusters & nebulae', 'Black holes', 'Is anyone out there?', 'Our galactic neighbourhood', 'Galaxies']],
    ['events', '📅', ['Events', 'Meteor showers', 'Zodiac (star signs)']],
    ['earth', '🌍', ['Observatories on Earth', 'Laser ranging stations (ILRS)', 'Space on screen']],
  ];
  const focus = $('focus');
  const groups = () => [...focus.querySelectorAll('optgroup')];
  // remember each group's English name once, since the French switch renames them
  for (const g of groups()) g.dataset.en ||= g.label.replace(/^[^A-Za-z]+/, '').trim();
  const sectionOf = g => { const n = (g.dataset.en ||= g.label.replace(/^[^A-Za-zÀ-ÿ]+/, '').trim()); for (const [k, , list] of SECTIONS) if (list.some(x => n.toLowerCase().includes(x.toLowerCase()))) return k; return 'other'; };

  // ---------- markup ----------
  const css = document.createElement('style'); css.textContent = `
    body.phone #ui, body.phone #uiToggle, body.phone #note { display: none !important; }
    body.phone #radioPill { bottom: calc(70px + env(safe-area-inset-bottom)) !important; right: 10px !important; font-size: 12px !important; padding: 6px 12px !important; }
    #tabbar { position: fixed; left: 0; right: 0; bottom: 0; z-index: 60; display: flex; background: rgba(8,10,24,.94); backdrop-filter: blur(10px);
      border-top: 1px solid rgba(140,160,255,.18); padding: 4px 4px calc(4px + env(safe-area-inset-bottom)); }
    #tabbar button { flex: 1; background: none; border: 0; color: #aab3d8; font: 600 11px system-ui, sans-serif; padding: 6px 0 4px; display: flex; flex-direction: column; align-items: center; gap: 2px; }
    #tabbar button span { font-size: 21px; line-height: 1; }
    #tabbar button.gear { flex: 0 0 56px; justify-content: center; } #tabbar button.gear span { font-size: 19px; opacity: .8; }
    #tabbar button { min-width: 0; }
    #tabbar button em { font-style: normal; color: #ffd27a; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 0 4px; box-sizing: border-box; }
    #tabbar button.on { color: #ffd27a; }
    #sheet { position: fixed; left: 0; right: 0; bottom: calc(58px + env(safe-area-inset-bottom)); z-index: 59; max-height: 68vh; overflow: auto; -webkit-overflow-scrolling: touch;
      background: rgba(10,12,30,.97); border-radius: 18px 18px 0 0; border: 1px solid rgba(140,160,255,.18); border-bottom: 0; padding: 8px 14px 16px; color: #e8ecff;
      font: 15px system-ui, sans-serif; transform: translateY(110%); transition: transform .25s ease; }
    #sheet.open { transform: none; }
    #sheet .grab { width: 40px; height: 5px; border-radius: 3px; background: rgba(255,255,255,.25); margin: 2px auto 10px; }
    #sheet h3 { margin: 14px 2px 8px; font: 700 12px system-ui; letter-spacing: .08em; text-transform: uppercase; color: #ffd27a; }
    #sheet .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    #sheet .tile, #sheet .grid > button { background: rgba(60,75,160,.28); border: 1px solid rgba(140,160,255,.22); color: #eef; border-radius: 12px;
      padding: 14px 10px; font: 600 14px system-ui; text-align: left; min-height: 52px; margin: 0; width: 100%; }
    #sheet .news .shorts { display: flex; gap: 10px; overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: 6px; margin-bottom: 10px; }
    #sheet .news .sh { position: relative; flex: 0 0 132px; scroll-snap-align: start; color: #fff; text-decoration: none; }
    #sheet .news .sh img { width: 132px; height: 176px; object-fit: cover; border-radius: 12px; display: block; background: #111; border: 1px solid rgba(140,160,255,.22); }
    #sheet .news .sh em { position: absolute; top: 6px; left: 6px; background: #e0122f; color: #fff; font: 800 10px/1 system-ui; padding: 4px 6px; border-radius: 6px; font-style: normal; }
    #sheet .news .sh span { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font: 600 12px/1.3 system-ui; margin-top: 6px; }
    #sheet .news .sh small { display: block; opacity: .6; font-size: 11px; margin-top: 2px; }
    #sheet .news .wn { display: flex; align-items: center; gap: 10px; padding: 12px 14px; border-radius: 14px; background: linear-gradient(120deg, rgba(255,210,122,.18), rgba(140,120,255,.18)); border: 1px solid rgba(255,210,122,.4); color: #fff; text-decoration: none; font-size: 14px; margin-bottom: 10px; }
    #sheet .news .wn span { flex: 1; } #sheet .news .wn i { font-style: normal; opacity: .7; font-size: 20px; }
    #sheet .news .follow { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 6px; }
    #sheet .news .follow a { flex: 1; min-width: 140px; text-align: center; padding: 12px; border-radius: 12px; background: rgba(255,255,255,.08); border: 1px solid rgba(140,160,255,.22); color: #fff; font: 700 14px system-ui; text-decoration: none; }
    #sheet .news .follow a.yt { background: #e0122f; border-color: #ff5a6e; }
    #sheet .news .follow a.tip { background: #ffd66b; border-color: #ffe9a8; color: #1a1030; }
    #tabbar button { position: relative; } #tabbar .ndot { position: absolute; top: 6px; right: calc(50% - 22px); width: 10px; height: 10px; border-radius: 50%; background: #e0122f; box-shadow: 0 0 0 2px #0b0d1c; }
    #sheet .grid.lessons { grid-template-columns: repeat(5, 1fr); }
    @media (max-width: 520px) { #sheet .grid.lessons { grid-template-columns: repeat(3, 1fr); } #sheet a.lsn span { font-size: 12px; } }
    #sheet a.lsn { position: relative; display: block; aspect-ratio: 1; border-radius: 14px; overflow: hidden; border: 1px solid rgba(140,160,255,.22); background: #05060f; color: #fff; text-decoration: none; }
    #sheet .gzRow { display: flex; align-items: center; justify-content: space-between; gap: 10px; } #sheet .gzRow h3 { flex: 1; } #sheet .gzRow .coinChip { flex: none; font-size: 15px; padding: 6px 12px; }
    #sheet a.lsn img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform .3s; }
    #sheet a.lsn:hover img { transform: scale(1.06); }
    #sheet a.lsn::after { content: ''; position: absolute; inset: 40% 0 0; background: linear-gradient(transparent, rgba(0,0,0,.85)); }
    #sheet a.lsn b { position: absolute; top: 8px; left: 8px; z-index: 1; width: 26px; height: 26px; border-radius: 50%; background: #ffd27a; color: #1a1430; font: 800 13px/26px system-ui; text-align: center; }
    #sheet a.lsn span { position: absolute; left: 10px; right: 8px; bottom: 9px; z-index: 1; font: 700 14px system-ui; text-shadow: 0 1px 4px #000; }
    #sheet .row { display: flex; align-items: center; justify-content: space-between; padding: 13px 4px; border-bottom: 1px solid rgba(255,255,255,.07); font-size: 15px; }
    #sheet .row:active { background: rgba(255,255,255,.06); }
    #sheet .row small { color: #8f98c0; }
    #sheet .back { background: none; border: 0; color: #9fb0ff; font: 600 15px system-ui; padding: 6px 2px; }
    #sheet label { display: flex !important; align-items: center; justify-content: space-between; padding: 11px 2px; border-bottom: 1px solid rgba(255,255,255,.07); margin: 0 !important; font-size: 15px; }
    #sheet input[type=checkbox] { width: 22px; height: 22px; }
    #sheet select, #sheet input[type=datetime-local] { font-size: 15px; max-width: 58%; background: rgba(60,75,160,.28); color: #eef; border: 1px solid rgba(140,160,255,.3); border-radius: 10px; padding: 7px 8px; }
    #sheet #now { background: rgba(60,75,160,.4); color: #eef; border: 1px solid rgba(140,160,255,.3); border-radius: 10px; padding: 7px 12px; font-size: 14px; margin-left: 6px; }
    #sheet label:has(#date) { flex-wrap: wrap; gap: 6px; }
    #sheet #search { width: 100%; box-sizing: border-box; font-size: 16px; padding: 11px 12px; border-radius: 12px; margin: 0 0 4px; }
    #sheet #searchRes { position: static !important; max-height: none !important; }
    #sheet .credits { font-size: 11px; color: #8f98c0; line-height: 1.5; margin-top: 14px; }
    #sheet .credits a { color: #ffd27a; }
    body.phone #fact { bottom: calc(66px + env(safe-area-inset-bottom)) !important; }
    /* full-screen modes (documentary, cinema, photo, light ride): hide the tab bar and anything else at the bottom,
       so the player's own controls (subtitles, language, stop) can be reached */
    body.phone:is(.doc,.cinema,.photo,.lightride,.earthrise) :is(#tabbar,#sheet,#radioPill,#radio,#qTrack,#unhideBtn) { display: none !important; }
    body.phone #docbar { flex-wrap: wrap; justify-content: center; max-width: 96vw; box-sizing: border-box; bottom: calc(10px + env(safe-area-inset-bottom)); }
    body.phone #docbar .meta { min-width: 0; flex: 1 1 150px; }
    body.phone #docbar button, body.phone #docbar select { min-height: 34px; }
    /* the EN/FR switch always stays on top and reachable; the "Space today" card opens below it on phones */
    body.phone #langBtn { z-index: 40; top: 8px; right: 10px; padding: 2px 12px; }
    body.phone #langBtn button { font-size: 13px; }
    body.phone #clock { top: 52px; }
    @media (max-width: 760px) { body.phone #today { top: calc(50px + env(safe-area-inset-top)) !important; } }
    @media (max-width: 760px) {
      body.phone #docbar { padding: 8px 10px; gap: 6px; }
      body.phone #docbar .meta { flex: 1 1 100%; text-align: center; }
      body.phone.doc #doctitle { bottom: 300px !important; left: 5vw !important; right: 5vw; }
      body.phone.doc #docsub { bottom: 250px !important; max-width: 92vw !important; }
      body.phone.doc #docbar.idle ~ #docsub, body.phone.doc:has(#docbar.idle) #docsub { bottom: 40px !important; }
      body.phone.doc:has(#docbar.idle) #doctitle { bottom: 18vh !important; }
    }
    /* big screens: a floating bar in the middle and a centred panel */
    @media (min-width: 761px) {
      #tabbar { left: 50%; right: auto; bottom: 14px; width: min(640px, 96vw); transform: translateX(-50%); border: 1px solid rgba(140,160,255,.28); border-radius: 20px; padding: 6px; box-shadow: 0 10px 34px rgba(0,0,0,.5); }
      #tabbar button { font-size: 13px; padding: 8px 0 6px; border-radius: 14px; cursor: pointer; }
      #tabbar button:hover { background: rgba(255,255,255,.06); color: #fff; }
      #tabbar button.on { background: rgba(255,210,122,.12); }
      #tabbar button span { font-size: 24px; }
      #sheet { left: 50%; right: auto; width: min(680px, 96vw); bottom: 92px; max-height: min(70vh, 640px); border-radius: 20px; border-bottom: 1px solid rgba(140,160,255,.18);
        transform: translate(-50%, calc(100% + 120px)); box-shadow: 0 16px 50px rgba(0,0,0,.55); padding: 10px 18px 18px; }
      #sheet.open { transform: translate(-50%, 0); }
      #sheet .grid { grid-template-columns: repeat(3, 1fr); }
      #sheet .tile, #sheet .grid > button { cursor: pointer; }
      #sheet .tile:hover, #sheet .grid > button:hover, #sheet .row:hover { background: rgba(90,110,220,.35); }
      #sheet .row { cursor: pointer; }
      #sheet .grab { display: none; }
      body.phone #radioPill { bottom: 22px !important; right: 18px !important; }
      body.phone #fact { bottom: 96px !important; }
      body.phone #qTrack { bottom: 96px; }
    }
  `; document.head.appendChild(css);
  document.body.classList.add('phone');

  const bar = document.createElement('div'); bar.id = 'tabbar';
  const sheet = document.createElement('div'); sheet.id = 'sheet';
  document.body.append(sheet, bar);
  const panes = {};
  for (const k of ['explore', 'play', 'learn', 'settings']) { const p = document.createElement('div'); p.hidden = true; panes[k] = p; }

  // Explore: search on top, then the sections
  const searchBox = $('search')?.parentElement;
  const browse = document.createElement('div');
  if (searchBox) panes.explore.append(searchBox);
  panes.explore.append(browse);

  // Watch and Play: the existing buttons, as big tiles
  const tiles = (pane, ids, title) => { const h = document.createElement('h3'); h.dataset.k = title; const g = document.createElement('div'); g.className = 'grid';
    for (const id of ids) { const b = $(id); if (b) { g.append(b); b.addEventListener('click', () => setTimeout(close, 50)); } }
    pane.append(h, g); };
  // 📺 New on Midnight Satellite: latest Shorts (EN or FR channel), what's new in the app, follow links
  { const WN = [['2026-12-21', '🌌', 'The 3D galaxy map: 42,268 real galaxies and a guided tour', 'La carte 3D des galaxies : 42 268 vraies galaxies et une visite guidée', 'galaxies.html'], ['2026-12-18', '🌙', "Tonight's sky and printable sheets, now in Learn", 'Le ciel de ce soir et des fiches à imprimer, dans Apprendre', 'sky.html'], ['2026-12-17', '🧪', '6 new lessons: eclipses, comets, rings, light-years, exoplanets, orbits', '6 nouvelles leçons : éclipses, comètes, anneaux, années-lumière, exoplanètes, orbites', 'explain.html#eclipse']];
    const h = document.createElement('h3'); h.dataset.k = 'channel'; const box = document.createElement('div'); box.className = 'news';
    const esc = v => String(v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
    let items = { en: null, fr: null };
    const ago = d => { const n = Math.max(0, Math.floor((Date.now() - Date.parse(d)) / 864e5)); return fr() ? (n === 0 ? 'aujourd\'hui' : n === 1 ? 'hier' : `il y a ${n} jours`) : (n === 0 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`); };
    const draw = () => { const F = fr(), L = F ? 'fr' : 'en', list = (items[L] || []).filter(i => /^[\w-]{6,20}$/.test(i.id)).slice(0, 8);
      const yt = F ? 'https://www.youtube.com/@MidnightSatelliteFR' : 'https://www.youtube.com/@MidnightSatellite', site = F ? 'https://midnightsatellite.space/explorateur/' : 'https://midnightsatellite.space/explorer/';
      const wn = WN.filter(w => Date.now() - Date.parse(w[0]) < 30 * 864e5).map(w => `<a class="wn" href="${w[4]}${F ? (w[4].includes('#') ? '' : '') : ''}" data-goatcounter-click="app-whatsnew">${w[1]} <span>${F ? 'Nouveau dans l\'appli' : 'New in the app'} · <b>${esc(F ? w[3] : w[2])}</b></span><i>›</i></a>`).join('');
      box.innerHTML = (list.length ? `<div class="shorts">${list.map(i => { const fresh = Date.now() - Date.parse(i.published) < 7 * 864e5;
          return `<a class="sh" href="https://youtube.com/shorts/${i.id}" target="_blank" rel="noopener" data-goatcounter-click="app-short-card"><img src="https://i.ytimg.com/vi/${i.id}/hqdefault.jpg" alt="" loading="lazy">${fresh ? `<em>${F ? 'NOUVEAU' : 'NEW'}</em>` : ''}<span>${esc(i.title)}</span><small>${ago(i.published)}</small></a>`; }).join('')}</div>` : '')
        + wn.replace(/href="explain\.html/g, `href="explain.html${F ? '?lang=fr' : ''}`)
        + `<div class="follow"><a class="yt" href="${yt}?sub_confirmation=1" target="_blank" rel="noopener" data-goatcounter-click="app-subscribe">▶ ${F ? 'S\'abonner sur YouTube' : 'Subscribe on YouTube'}</a><a href="${site}" target="_blank" rel="noopener" data-goatcounter-click="app-website">🌐 ${F ? 'Notre site' : 'Our website'}</a><a href="#" class="tip" data-goatcounter-click="app-tip">☕ ${F ? 'Soutenir' : 'Support'}</a></div>`;
      box.querySelector('.follow .tip').onclick = e => { e.preventDefault(); close(); setTimeout(() => SS.coins?.tip?.(), 60); };
      const top = (items.en || [])[0], topF = (items.fr || [])[0]; let seen = ''; try { seen = localStorage.getItem('ms_watch_seen') || ''; } catch (e) { }
      const newest = [top, topF].filter(Boolean).map(i => i.published).sort().pop() || ''; SS.watchDot = newest > seen && Date.now() - Date.parse(newest) < 14 * 864e5; SS.watchNewest = newest; };
    SS.newsDraw = () => { draw(); SS.redrawTabs?.(); };
    const t10 = Math.floor(Date.now() / 600000);
    Promise.all(['shorts', 'shorts-fr'].map(f => fetch(`/explorer/${f}.json?t=${t10}`).then(r => r.ok ? r.json() : null).catch(() => null))).then(([a, b]) => { items = { en: a?.items || [], fr: b?.items || [] }; SS.newsDraw(); });
    draw(); var newsBits = [h, box]; }
  tiles(panes.explore, ['todayBtn', 'launchBtn', 'boardBtn', 'stationsBtn', 'wxBtn', 'newsBtn'], 'live');
  tiles(panes.explore, ['tourBtn', 'docBtn', 'doc2Btn', 'cineBtn'], 'watch');
  // ⭐ Game Zone Galaxy: its own section at the top of Play, so the games are easy to find
  { const b = $('arcadeBtn'); if (b) { const h = document.createElement('h3'); h.id = 'gzHead'; const g = document.createElement('div'); g.className = 'grid'; for (const e of [$('gmBtn'), b]) if (e) { g.append(e); e.addEventListener('click', () => setTimeout(close, 50)); }
    const q = document.createElement('button'); q.type = 'button'; q.id = 'questTile'; q.className = 'gzEntry'; q.style.background = 'linear-gradient(120deg,rgba(95,211,176,.35),rgba(58,123,213,.35))'; q.style.borderColor = '#5fd3b0'; q.onclick = () => { close(); SS.quests?.open?.(); }; g.append(q);
    const qLab = () => { const me = SS.quests?.me?.(); q.innerHTML = `<span class="e">🗺️</span><span>${t('quests')}<small>${me ? `${String(me.avatar)} ${String(me.nickname).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';')} · ` : ''}${fr() ? 'Une nouvelle chasse au trésor chaque lundi' : 'A new treasure hunt every Monday'}</small></span><span class="go">›</span>`; }; qLab(); SS.questTileLabel = qLab;
    const row = document.createElement('div'); row.className = 'gzRow'; row.append(h);
    if (SS.coins?.chip) { const c = SS.coins.chip(); c.onclick = () => { close(); setTimeout(() => SS.coins.open(), 60); }; row.append(c); }
    panes.play.append(row, g); SS.arcade?.label?.(); } }
  // 🧪 Learn: one photo tile per lesson, each opening that lesson
  { const L = [['seasons', 'Seasons', 'Saisons', 'seasons'], ['moon', 'Moon phases', 'Phases de la Lune', 'moon'], ['stars', 'Life of a star', 'Vie d\'une étoile', 'stars'], ['hole', 'Black holes', 'Trous noirs', 'hole'], ['inside', 'Inside planets', 'Intérieur des planètes', 'inside'], ['volcano', 'Volcanoes', 'Volcans', 'volcano'], ['quake', 'Quakes', 'Séismes', 'quake'], ['moons', 'Moons', 'Les lunes', 'moons'], ['eclipse', 'Eclipses', 'Éclipses'], ['comet', 'Comets', 'Comètes'], ['rings', 'Rings', 'Anneaux'], ['lightyear', 'Light-years', 'Années-lumière'], ['exoplanet', 'Exoplanets', 'Exoplanètes'], ['orbit', 'Orbits', 'Orbites']];
    const h = document.createElement('h3'); h.dataset.k = 'lessons'; const g = document.createElement('div'); g.className = 'grid lessons';
    const draw = () => { g.innerHTML = ''; L.forEach(([k, en, frn], i) => { const a = document.createElement('a'); a.className = 'lsn'; a.href = 'explain.html' + (fr() ? '?lang=fr' : '') + '#' + k;
      a.innerHTML = `<img src="video/${k}-photo.jpg" alt="" loading="lazy"><b>${i + 1}</b><span>${fr() ? frn : en}</span>`; g.append(a); }); };
    const x = document.createElement('div'); x.className = 'grid';   // more ways to learn: tonight's sky, printables
    const PR = { en: [['planet-passport', '🛂 Planet Passport'], ['quiz-cards', '🃏 Quiz cards'], ['colouring-solar-system', '🖍️ Colouring page'], ['moon-diary', '🌙 Moon diary']],
      fr: [['passeport-des-planetes', '🛂 Passeport des planètes'], ['cartes-quiz', '🃏 Cartes quiz'], ['coloriage-systeme-solaire', '🖍️ Coloriage'], ['journal-de-la-lune', '🌙 Journal de la Lune']] };
    const xd = () => { const F = fr(); x.innerHTML = `<a class="gzEntry" data-goatcounter-click="learn-galaxy-map" href="galaxies.html?lang=${F ? 'fr' : 'en'}" style="grid-column:1/-1;background:linear-gradient(120deg,rgba(140,90,255,.38),rgba(54,200,255,.28));border-color:#ffc46b"><span class="e">🌌</span><span>${F ? 'Carte 3D des galaxies' : '3D galaxy map'}<small>${F ? '42 268 vraies galaxies · visite guidée' : '42,268 real galaxies · guided tour'}</small></span></a>`
      + `<a class="gzEntry" data-goatcounter-click="learn-sky" href="sky.html${F ? '?lang=fr' : ''}"><span class="e">🌙</span><span>${F ? 'Le ciel de ce soir' : "Tonight's sky"}<small>${F ? 'Lune, planètes, ISS en direct' : 'Moon, planets, the ISS live'}</small></span></a>`
      + `<button type="button" class="gzEntry" id="prBtn" data-goatcounter-click="learn-print"><span class="e">🖨️</span><span>${F ? 'Fiches à imprimer' : 'Printable sheets'}<small>${F ? 'Passeport, quiz, coloriage' : 'Passport, quiz cards, colouring'}</small></span></button>`
      + `<div id="prList" hidden style="grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:8px">${PR[F ? 'fr' : 'en'].map(([f, n]) => `<a class="gzEntry" style="grid-column:auto;text-decoration:none;padding:10px 12px;font-size:14px" href="print/${f}.pdf" target="_blank" rel="noopener" data-goatcounter-click="print-${f}"><span>${n}<small style="text-decoration:none">PDF · A4</small></span></a>`).join('')}</div>`;
      x.querySelector('#prBtn').onclick = () => { const l = x.querySelector('#prList'); l.hidden = !l.hidden; l.style.display = l.hidden ? 'none' : 'grid'; }; x.querySelector('#prList').style.display = 'none'; };
    xd(); const prevDraw = draw; SS.lessonTiles = () => { prevDraw(); xd(); }; panes.learn.append(h, g, x); }
  tiles(panes.play, ['quizBtn', 'passBtn'], 'games');
  tiles(panes.learn, ['factBtn', 'cmpBtn', 'ageBtn', 'rocketsBtn'], 'discover');
  if (newsBits) panes.learn.append(...newsBits);
  tiles(panes.play, ['photoBtn', 'viewsBtn', 'postBtn', 'shortBtn'], 'create');

  // Settings: time, then every switch, then app + credits
  { const p = panes.settings, ui = $('ui');
    const h1 = document.createElement('h3'); h1.dataset.k = 'time'; p.append(h1);
    for (const id of ['speed', 'date']) { const l = $(id)?.closest('label'); if (l) p.append(l); }
    const h2 = document.createElement('h3'); h2.dataset.k = 'show'; p.append(h2);
    for (const l of [...ui.querySelectorAll('label')]) if (l.querySelector('input[type=checkbox]')) p.append(l);
    const h3 = document.createElement('h3'); h3.dataset.k = 'about'; p.append(h3);
    const g = document.createElement('div'); g.className = 'grid'; for (const id of ['installBtn', 'offlineBtn', 'cleanBtn']) { const b = $(id); if (b) g.append(b); } p.append(g);
    const note = $('note'); if (note) { const c = document.createElement('div'); c.className = 'credits'; c.innerHTML = note.innerHTML; p.append(c); } }

  for (const p of Object.values(panes)) sheet.append(p);
  sheet.prepend(Object.assign(document.createElement('div'), { className: 'grab' }));

  // ---------- Explore browsing: sections → groups → places ----------
  function showSections() {
    browse.innerHTML = '';
    const all = groups(), used = new Set();
    for (const [k, icon] of [...SECTIONS, ['other', '•', []]]) {
      const gs = all.filter(g => sectionOf(g) === k); if (!gs.length) continue;
      const h = document.createElement('h3'); h.textContent = `${icon} ${t(k)}`; browse.append(h);
      const grid = document.createElement('div'); grid.className = 'grid'; browse.append(grid);
      for (const g of gs) { used.add(g); const b = document.createElement('button'); b.className = 'tile'; b.type = 'button'; b.textContent = g.label; b.onclick = () => showGroup(g); grid.append(b); }
    }
  }
  function showGroup(g) {
    browse.innerHTML = '';
    const back = document.createElement('button'); back.className = 'back'; back.type = 'button'; back.textContent = t('back'); back.onclick = showSections;
    const h = document.createElement('h3'); h.textContent = g.label; browse.append(back, h);
    for (const o of [...g.children]) {
      const r = document.createElement('div'); r.className = 'row'; r.textContent = o.textContent; r.onclick = () => go(o.value); browse.append(r); }
    sheet.scrollTop = 0;
  }
  function go(v) { focus.value = v; focus.dispatchEvent(new Event('change', { bubbles: true })); close(); }
  // a search result tapped: close the sheet so the flight can be seen
  $('searchRes')?.addEventListener('click', () => setTimeout(close, 50));

  // ---------- tabs ----------
  let cur = null;
  const TABS = [['explore', '🔭'], ['play', '🎮'], ['learn', '🧪'], ['settings', '⚙️']];
  function drawBar() { bar.innerHTML = ''; for (const [k, ic] of TABS) { const b = document.createElement('button'); b.type = 'button'; b.className = cur === k ? 'on' : '';
      const me = k === 'quests' ? SS.quests?.me?.() : null; b.innerHTML = me ? `<span>${me.avatar}</span><em>${String(me.nickname).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';')}</em>` : k === 'settings' ? `<span>${ic}</span>` : `<span>${ic}</span>${t(k)}`; if (k === 'settings') { b.classList.add('gear'); b.title = b.ariaLabel = t(k); } if (k === 'learn' && SS.watchDot) b.insertAdjacentHTML('beforeend', '<i class="ndot" aria-label="new"></i>'); if (me) b.title = t(k); b.onclick = () => { if (k === 'learn' && SS.watchDot) { try { localStorage.setItem('ms_watch_seen', SS.watchNewest); } catch (e) { } SS.watchDot = false; } k === 'quests' ? (close(), SS.quests?.open?.()) : cur === k ? close() : open(k); }; bar.append(b); } }
  SS.redrawTabs = () => drawBar();
  function relabel() { for (const h of sheet.querySelectorAll('h3[data-k]')) h.textContent = t(h.dataset.k); SS.questTileLabel?.(); SS.lessonTiles?.(); SS.newsDraw?.(); drawBar(); if (cur === 'explore') showSections(); }
  function open(k) { cur = k; for (const [n, p] of Object.entries(panes)) p.hidden = n !== k; if (k === 'explore') { showSections(); if (matchMedia('(pointer: fine)').matches) setTimeout(() => $('search')?.focus(), 260); } sheet.classList.add('open'); sheet.scrollTop = 0; drawBar(); }
  function close() { cur = null; sheet.classList.remove('open'); drawBar(); }
  // closing by touching the 3D view
  document.querySelector('canvas')?.addEventListener('pointerdown', () => { if (cur) close(); });
  // "Hide interface" also hides the tab bar
  const unhide = Object.assign(document.createElement('button'), { type: 'button', textContent: '☰', id: 'unhideBtn' });   // the way back from "Hide interface" (no H key on a phone)
  Object.assign(unhide.style, { position: 'fixed', right: '12px', bottom: 'calc(12px + env(safe-area-inset-bottom))', zIndex: 61, display: 'none', width: '44px', height: '44px',
    borderRadius: '22px', border: '1px solid rgba(255,255,255,.25)', background: 'rgba(8,10,24,.6)', color: '#fff', fontSize: '20px' });
  unhide.onclick = () => document.body.classList.remove('clean'); document.body.append(unhide);
  new MutationObserver(() => { const c = document.body.classList.contains('clean'); bar.style.display = c ? 'none' : ''; unhide.style.display = c ? 'block' : 'none'; if (c) close(); })
    .observe(document.body, { attributes: true, attributeFilter: ['class'] });
  relabel();
  // English / French switch
  const prev = SS.setLang; if (prev) SS.setLang = (...a) => { const r = prev(...a); setTimeout(relabel, 30); return r; };
  SS.mobile = { open, close };
  { const q = new URLSearchParams(location.search).get('tab'); if (TABS.some(([k]) => k === q)) setTimeout(() => open(q), 400); }
}
