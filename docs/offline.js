// 📥 Save for offline / Utiliser sans internet
// One button in Settings downloads the core of Space Explorer (about 30 MB) so it opens and works without internet:
// the 3D map, planets, spacecraft, Planet Passport with Ming's voice, quizzes and facts.
// Live things (launches, news, videos, weather, Quests log-in) still need internet; a small note says so when offline.
const SS = window.SS;
const $ = id => document.getElementById(id);
const T = (en, fr) => (SS.lang === 'fr' ? fr : en);
const KEY = 'ms_offline_saved';
const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k, v) => { try { localStorage.setItem(k, v); } catch { } };

const css = document.createElement('style');
css.textContent = `#offNote{position:fixed;left:50%;top:calc(56px + env(safe-area-inset-top));transform:translate(-50%,-14px);z-index:40;width:max-content;max-width:min(440px,calc(100vw - 24px));box-sizing:border-box;opacity:0;pointer-events:none;
  padding:10px 14px;border-radius:14px;background:rgba(40,30,8,.95);border:1px solid rgba(255,214,107,.6);color:#ffe3a3;font:600 13px -apple-system,"Segoe UI",Roboto,sans-serif;text-align:center;
  box-shadow:0 6px 20px rgba(0,0,0,.5);transition:opacity .3s,transform .3s}
#offNote.on{opacity:1;transform:translate(-50%,0)}
#offNote.ok{background:rgba(8,40,22,.94);border-color:rgba(90,210,140,.7);color:#bff5d4}
#offChip{position:fixed;left:12px;top:calc(12px + env(safe-area-inset-top));z-index:39;display:none;border:1px solid rgba(255,214,107,.6);background:rgba(40,30,8,.9);color:#ffe3a3;
  border-radius:999px;padding:5px 11px;font:700 12px -apple-system,"Segoe UI",Roboto,sans-serif;cursor:pointer}
body.isOffline #offChip{display:block}`;
document.head.appendChild(css);

// ---------- Short messages: going offline, back online, and "this needs internet" ----------
const note = document.createElement('div'); note.id = 'offNote'; note.setAttribute('role', 'status'); note.setAttribute('aria-live', 'polite'); document.body.appendChild(note);
const chip = document.createElement('button'); chip.type = 'button'; chip.id = 'offChip'; document.body.appendChild(chip);
let hideT, lastNeed = 0;
function toast(text, good = false, ms = 5000) {
  note.textContent = text; note.classList.toggle('ok', good); note.classList.add('on');
  clearTimeout(hideT); hideT = setTimeout(() => note.classList.remove('on'), ms);
}
const MSG = {
  off: () => T('📴 You are offline. The map and Planet Passport still work. Live launches, news, videos and Quests need internet.',
    '📴 Vous êtes hors ligne. La carte et le Passeport marchent. Lancements, actus, vidéos et Quêtes demandent internet.'),
  on: () => T('✅ Back online: everything works again', '✅ De retour en ligne : tout remarche'),
  need: () => T('📶 This needs internet. Connect to see it.', '📶 Il faut internet pour ça. Connectez-vous pour le voir.'),
};
function state(first) {
  const off = !navigator.onLine;
  document.body.classList.toggle('isOffline', off);
  chip.textContent = T('📴 Offline', '📴 Hors ligne');
  if (off) toast(MSG.off(), false, 8000);
  else if (!first) toast(MSG.on(), true, 3500);
}
chip.onclick = () => toast(MSG.off(), false, 8000);
addEventListener('online', () => state(false)); addEventListener('offline', () => state(false)); state(true);
const needNet = () => { if (navigator.onLine || Date.now() - lastNeed < 15000) return; lastNeed = Date.now(); toast(MSG.need(), false, 4500); };

// live data from other sites (launches, news, weather, Quests log-in) failing while offline
{ const f0 = window.fetch;
  window.fetch = function (input, init) {
    const url = typeof input === 'string' ? input : input?.url || '';
    const p = f0.apply(this, arguments);
    if (!navigator.onLine) { try { if (new URL(url, location.href).origin !== location.origin) p.catch(needNet); } catch { } }
    return p;
  }; }
// videos (YouTube windows) opened while offline, and sounds or films that cannot load
new MutationObserver(ms => { if (navigator.onLine) return; for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && (n.matches?.('iframe') || n.querySelector?.('iframe'))) { needNet(); return; } })
  .observe(document.body, { childList: true, subtree: true });
document.addEventListener('error', e => { if (/^(AUDIO|VIDEO|SOURCE|IFRAME)$/.test(e.target?.tagName || '')) needNet(); }, true);

// ---------- Save for offline button ----------
const ok = 'serviceWorker' in navigator && 'caches' in window && location.protocol === 'https:' || location.hostname === 'localhost';
const btn = document.createElement('button'); btn.type = 'button'; btn.id = 'offlineBtn';
let busy = false, mb = 30;
const LIMITS = () => T('Works offline: map, planets, Passport, Game Zone, coins · Needs internet: live launches, news, videos, buying coins',
  'Hors ligne : carte, planètes, Passeport, zone de jeux, pièces · Avec internet : lancements, actus, vidéos, achat de pièces');
const label = () => {
  if (busy) return;
  const saved = get(KEY);
  btn.innerHTML = (saved ? T('✅ Works offline · update', '✅ Marche sans internet · mettre à jour')
    : T(`📥 Save for offline (≈${mb} MB)`, `📥 Utiliser sans internet (≈${mb} Mo)`)) + `<small style="display:block;font-size:11px;font-weight:500;opacity:.7;margin-top:3px;line-height:1.3">${LIMITS()}</small>`;
};
label();
if (ok) ($('installBtn') || $('cleanBtn') || $('passBtn'))?.after(btn);

btn.onclick = async () => {
  if (busy) return;
  if (!navigator.onLine) { btn.textContent = T('Connect to the internet first', 'Connectez-vous d’abord à internet'); setTimeout(label, 2500); return; }
  busy = true; btn.textContent = T('📥 Getting ready…', '📥 Préparation…');
  try {
    const reg = await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready;
    const list = await fetch('offline-list.json', { cache: 'no-cache' }).then(r => r.json());
    const big = SS.renderer?.capabilities?.maxTextureSize >= 8192 && !matchMedia('(pointer:coarse)').matches && Math.max(screen.width, screen.height) * devicePixelRatio > 1400;
    const files = list.files.filter(f => big || !f.includes('milkyway8k'));
    const total = files.length;
    const sw = reg.active || navigator.serviceWorker.controller;
    await new Promise((res, rej) => {
      const on = e => {
        if (e.data?.type === 'precache-progress') btn.textContent = T(`📥 Saving… ${Math.round(100 * e.data.done / total)}%`, `📥 Enregistrement… ${Math.round(100 * e.data.done / total)} %`);
        if (e.data?.type === 'precache-done') { navigator.serviceWorker.removeEventListener('message', on); e.data.failed > total * 0.1 ? rej() : res(); }
      };
      navigator.serviceWorker.addEventListener('message', on);
      sw.postMessage({ type: 'precache', files });
    });
    set(KEY, new Date().toISOString().slice(0, 10)); busy = false;
    btn.textContent = T('✅ Saved! It now opens without internet.', '✅ Enregistré ! Ça s’ouvre maintenant sans internet.');
    try { await navigator.storage?.persist?.(); } catch { }
    setTimeout(label, 4000);
  } catch {
    busy = false; btn.textContent = T('⚠️ Could not save, try again', '⚠️ Échec, réessayez'); setTimeout(label, 3000);
  }
};


// ---------- Commuters: keep a copy automatically ----------
// Every visit with signal quietly keeps what the app uses (map, games, code) on the phone,
// so it still opens and plays on the Tube or a plane, even if nobody pressed "Save for offline".
// The full pack (more pictures and voices, ~30 MB) stays on the button above.
if (ok && navigator.onLine) setTimeout(async () => {
  try {
    const reg = await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready;
    const list = await fetch('offline-list.json', { cache: 'no-cache' }).then(r => r.json());
    const code = list.files.filter(f => /^(\.\/|index\.html|manifest\.webmanifest|icon-192\.png|[\w-]+\.js(\?|$)|three\/|data\/(stars|positions|constellations)\.json)/.test(f));
    (reg.active || navigator.serviceWorker.controller)?.postMessage({ type: 'precache', files: code });
  } catch { }
}, 15000);
// ---------- One-time notice: the app now works offline, with limits ----------
const introCss = document.createElement('style');
introCss.textContent = `#offIntro{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:75;width:min(380px,calc(100vw - 28px));box-sizing:border-box;
  background:rgba(8,12,32,.97);border:1.5px solid rgba(255,214,107,.6);border-radius:20px;padding:18px 18px 16px;color:#eef1ff;
  font:14px/1.45 -apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 18px 60px rgba(0,0,0,.7)}
#offIntro h3{margin:0 0 8px;font-size:18px}
#offIntro ul{margin:8px 0;padding-left:20px}
#offIntro li{margin:3px 0}
#offIntro .lim{color:#ffcf8a}
#offIntro small{display:block;color:#aab3d8;margin-top:6px;font-size:12px}
#offIntro .row{display:flex;gap:8px;margin-top:14px}
#offIntro button{flex:1;border:0;border-radius:12px;padding:10px;font-weight:800;font-size:14px;cursor:pointer}
#offIntro .go{background:#ffd66b;color:#241a00}#offIntro .no{background:rgba(255,255,255,.1);color:#fff}`;
document.head.appendChild(introCss);
function intro() {
  if (!ok || get(KEY) || get('ms_off_intro') || !navigator.onLine) return;
  if (document.querySelector('#ppBox.on, #qBox.on, #sheet.open, #bootErr') || document.body.classList.contains('doc')) return setTimeout(intro, 8000);
  set('ms_off_intro', '1');
  const d = document.createElement('div'); d.id = 'offIntro'; d.setAttribute('role', 'dialog');
  d.innerHTML = `<h3>📥 ${T('New: use it without internet!', 'Nouveau : sans internet !')}</h3>
    ${T(`Save Space Explorer once (about ${mb} MB) and it opens even with no connection, on a plane, in the car or at school.`, `Enregistrez Space Explorer une fois (environ ${mb} Mo) et il s’ouvre même sans connexion : en avion, en voiture ou à l’école.`)}
    <ul><li>✅ ${T('Works offline: the 3D map, planets, moons, spacecraft and Planet Passport with Ming’s voice', 'Marche hors ligne : la carte 3D, les planètes, les lunes, les vaisseaux et le Passeport des planètes avec la voix de Ming')}</li>
    <li class="lim">📶 ${T('Needs internet: live launches, news, weather, YouTube videos, and logging in to Quests or saving their progress', 'Demande internet : les lancements en direct, les actus, la météo, les vidéos YouTube, et la connexion aux Quêtes ou l’enregistrement de leur progression')}</li></ul>
    <small>${T('Offline, things show as they were when you last saved. Save again now and then to get the newest version.', 'Hors ligne, tout reste comme lors du dernier enregistrement. Réenregistrez de temps en temps pour avoir la dernière version.')}</small>
    <div class="row"><button type="button" class="no">${T('Later', 'Plus tard')}</button><button type="button" class="go">📥 ${T('Save now', 'Enregistrer')}</button></div>`;
  document.body.appendChild(d);
  d.querySelector('.no').onclick = () => d.remove();
  d.querySelector('.go').onclick = () => { d.remove(); btn.click(); toast(T('📥 Saving… you can keep exploring. Progress shows in Settings.', '📥 Enregistrement… continuez à explorer. La progression s’affiche dans Réglages.'), true, 5000); };
}
setTimeout(intro, 12000);

fetch('offline-list.json').then(r => r.json()).then(l => { mb = l.mb || mb; label(); }).catch(() => { });
{ const prev = SS.setLang; if (prev) SS.setLang = (...a) => { const r = prev(...a); label(); chip.textContent = T('📴 Offline', '📴 Hors ligne'); return r; }; }
