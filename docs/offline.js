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
css.textContent = `#offNote{position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top));transform:translateX(-50%);z-index:40;display:none;max-width:calc(100vw - 24px);
  padding:8px 14px;border-radius:999px;background:rgba(40,30,8,.92);border:1px solid rgba(255,214,107,.6);color:#ffe3a3;font:600 12.5px -apple-system,"Segoe UI",Roboto,sans-serif;text-align:center}
#offNote.on{display:block}`;
document.head.appendChild(css);

// ---------- Offline note ----------
const note = document.createElement('div'); note.id = 'offNote'; note.setAttribute('role', 'status'); document.body.appendChild(note);
const showNote = () => {
  note.textContent = T('📴 Offline · live launches, news & videos need internet', '📴 Hors ligne · lancements, actus et vidéos demandent internet');
  note.classList.toggle('on', !navigator.onLine);
  clearTimeout(showNote.t); if (!navigator.onLine) showNote.t = setTimeout(() => note.classList.remove('on'), 8000);
};
addEventListener('online', showNote); addEventListener('offline', showNote); showNote();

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
{ const prev = SS.setLang; if (prev) SS.setLang = (...a) => { const r = prev(...a); label(); showNote(); return r; }; }
