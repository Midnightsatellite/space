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
const label = () => {
  if (busy) return;
  const saved = get(KEY);
  btn.textContent = saved ? T('✅ Works offline · update', '✅ Marche sans internet · mettre à jour')
    : T(`📥 Save for offline (≈${mb} MB)`, `📥 Utiliser sans internet (≈${mb} Mo)`);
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

fetch('offline-list.json').then(r => r.json()).then(l => { mb = l.mb || mb; label(); }).catch(() => { });
{ const prev = SS.setLang; if (prev) SS.setLang = (...a) => { const r = prev(...a); label(); chip.textContent = T('📴 Offline', '📴 Hors ligne'); return r; }; }
