// =====================================================================
// Space Explorer Pro: saved favourite views + 4K pictures in Photo mode.
// Pro is unlocked with the code from the Ko-fi welcome message, either typed in the
// "My views" panel or opened as a link: ?pro=CODE. The browser then remembers it.
// Only a fingerprint (SHA-256) of the code is stored here, not the code itself.
// To add a new code, put its fingerprint in PRO_HASHES (sha256 of "ms-pro:" + CODE).
// =====================================================================
const SS = window.SS;
const $ = id => document.getElementById(id);
const fr = () => SS.lang === 'fr';
const T = (en, frText) => (fr() ? frText : en);
const KOFI = 'https://ko-fi.com/midnightsatellite/tiers';
// A new Pro code every month. Only fingerprints are here (never the codes): [sha256('ms-pro:' + CODE), works from, works until].
// Each code works from a few days before its month until the 7th of the next month, so members have time to get the new one.
const PRO_CODES = [
  ['239815519c4d37c27c23c1bae458049f5a0cfb6aa8c9eb49f8966b8e29bf9965', '2026-11-01', '2027-01-07'],
  ['29908c35d2edbd5fe0f5aec49a1abaf1339232c3b24cfc52911bc38629c1a9c3', '2026-12-27', '2027-02-07'],
  ['3912bb9d31cb333a2b385a3e4704b82a1e9ac94b0be4057f3439af445f43d5a7', '2027-01-27', '2027-03-07'],
  ['ead29f7a6b8c67a7e89600f4bb3cb4d15eb426b029b70aafd7ef13eddc66693d', '2027-02-24', '2027-04-07'],
  ['fc2dae2c6555c6cd40b05b24577d8c6739591b800955cec0dc2d3293644c00ef', '2027-03-27', '2027-05-07'],
  ['7ce511105c855564f0e28ea20ad11ccc4a2ffa2ed95c1b70ae9f3718a1981b3a', '2027-04-26', '2027-06-07'],
  ['f40c396d9d41798ff7da53246177db4390226259fb2274376495b4ab20bcf978', '2027-05-27', '2027-07-07'],
  ['7a874a5593db23243133e193b55387a7e220476c364bd5261c190b8298b45199', '2027-06-26', '2027-08-07'],
  ['dd98b6cfe81758d3f62dcf6962201b673ad673a359b0859c81ba19599fd9686f', '2027-07-27', '2027-09-07'],
  ['38c4d9b176c27bea8c24d63c7570cf501deb265d1b99cdcb820b9d36344d4e61', '2027-08-27', '2027-10-07'],
  ['dccb0af3e402824be750bafe39cf1db1c0f0540d34cb2b6be2886ebd811b141f', '2027-09-26', '2027-11-07'],
  ['90bcda164c21d42a516b7dc6d62e7903968db4dcf138d32b4629d6d4eeeb31fe', '2027-10-27', '2027-12-07'],
  ['801958bfaa49882baa4597eaa4b357a4da122e91b2c26e6e8fa5afa165905001', '2027-11-26', '2028-01-07'],
];
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const MAX_VIEWS = 60;

// ---------- Remembering things in this browser (works even if storage is blocked) ----------
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } },
};
let isPro = true;   // Everything is free now (December 2026): saved views and 4K pictures for everyone. Support is by donation on Ko-fi.
let expired = false;
let views = [];
try { views = JSON.parse(store.get('ms_views') || '[]'); if (!Array.isArray(views)) views = []; } catch { views = []; }
const saveViews = () => store.set('ms_views', JSON.stringify(views));

async function checkCode(code) {
  const clean = String(code || '').trim().toUpperCase().replace(/\s+/g, '');
  if (!clean || !crypto?.subtle) return false;
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ms-pro:' + clean));
  const hex = [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  const d = today();
  return PRO_CODES.some(([h, from, until]) => h === hex && d >= from && d <= until);
}
// Pro stays on only while the saved code is this month's code (or a family account says Pro is active)
let accountPro = false;
async function recheck() {
  return;   // no monthly code any more: everything is free
  if (accountPro || store.get('ms_pro') !== '1') return;
  const ok = await checkCode(store.get('ms_pro_code'));
  if (!ok && !accountPro) { isPro = false; expired = true; store.set('ms_pro', '0'); render(); syncPhoto(); }
}
// The code itself is also kept in this browser, so the quests can prove Pro when you make an account.
function unlock(code) { isPro = true; expired = false; store.set('ms_pro', '1'); if (code) store.set('ms_pro_code', String(code).trim().toUpperCase().replace(/\s+/g, '')); render(); syncPhoto(); }

// ---------- Styles ----------
const css = document.createElement('style');
css.textContent = `
#proBox{position:fixed;inset:0;background:rgba(2,4,12,.72);backdrop-filter:blur(4px);z-index:70;padding:max(10px,env(safe-area-inset-top)) 0 max(10px,env(safe-area-inset-bottom));box-sizing:border-box;display:none;align-items:center;justify-content:center}
#proBox.on{display:flex}
#proBox .box{max-height:calc(100dvh - 24px - env(safe-area-inset-top) - env(safe-area-inset-bottom))!important;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;width:min(440px,94vw);max-height:86vh;overflow:auto;background:rgba(12,16,34,.97);border:1px solid rgba(255,210,122,.35);border-radius:16px;padding:16px 18px 18px;color:#e8ecff;font-size:14px;box-sizing:border-box}
#proBox .top{display:flex;align-items:center;gap:10px;margin-bottom:10px}
#proBox h3{margin:0 auto 0 0;font-size:17px}
#proBox .badge{font-size:11px;font-weight:700;letter-spacing:.08em;color:#241a00;background:#ffd27a;border-radius:999px;padding:2px 8px}
#proBox .x{background:none;border:0;color:#fff;font-size:22px;cursor:pointer;line-height:1;padding:4px 6px}
#proBox p{margin:0 0 10px;line-height:1.5;color:#cfd6f5}
#proBox ul.perks{margin:0 0 14px;padding-left:20px;line-height:1.6}
#proBox .row{display:flex;gap:8px;flex-wrap:wrap}
#proBox input[type=text]{flex:1;min-width:0;background:rgba(255,255,255,.08);color:#fff;border:1px solid rgba(140,160,255,.35);border-radius:8px;padding:9px 10px;font:inherit;font-size:16px}
#proBox button.act,#proBox a.act{background:#ffd27a;color:#241a00;border:0;border-radius:8px;padding:9px 14px;font:600 14px/1.2 inherit;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}
#proBox button.ghost{background:rgba(255,255,255,.06);color:#e8ecff;border:1px solid rgba(140,160,255,.35)}
#proBox .msg{min-height:1.4em;font-size:13px;margin-top:8px;color:#ffb4a8}
#proBox .msg.ok{color:#9ff0c4}
#proBox .hr{height:1px;background:rgba(140,160,255,.2);margin:14px 0}
#proBox .list{display:flex;flex-direction:column;gap:6px;margin-top:12px}
#proBox .item{display:flex;align-items:center;gap:6px;background:rgba(255,255,255,.05);border:1px solid rgba(140,160,255,.2);border-radius:10px}
#proBox .item .go{flex:1;min-width:0;text-align:left;background:none;border:0;color:#fff;font:inherit;padding:10px 12px;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#proBox .item .go:hover{color:#ffd27a}
#proBox .item .del{background:none;border:0;color:#9aa3cc;font-size:16px;cursor:pointer;padding:8px 12px}
#proBox .item .del:hover{color:#ffb4a8}
#proBox .empty{color:#9aa3cc;font-size:13px;margin-top:10px}
#proBox :focus-visible{outline:2px solid #ffd27a;outline-offset:2px}
#ph4k.locked::after{content:' 🔒'}
#photoBar button{white-space:nowrap}
@media (max-width:760px){#photoBar{flex-wrap:wrap;justify-content:center;border-radius:16px;max-width:94vw}}
`;
document.head.appendChild(css);

// ---------- The panel ----------
const wrap = document.createElement('div'); wrap.id = 'proBox';
wrap.innerHTML = '<div class="box" role="dialog" aria-modal="true" aria-labelledby="proTitle"></div>';
document.body.appendChild(wrap);
const box = wrap.firstElementChild;
let lastMsg = { text: '', ok: false };

function placeName(key) {
  if (key === 'overview') return T('Solar System', 'Système solaire');
  if (key === 'deep') return T('Deep space', 'Espace profond');
  const n = SS.cosmos?.INFO?.[key]?.name || key;
  return SS.trName ? SS.trName(n) : (SS.tr ? SS.tr(n) : n);
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function render() {
  const head = `<div class="top"><h3 id="proTitle">⭐ ${T('My views', 'Mes vues')}</h3><button class="x" type="button" data-a="close" aria-label="${T('Close', 'Fermer')}">✕</button></div>`;
  if (!isPro) {
    box.innerHTML = head + `
      ${expired ? `<p class="msg" style="color:#ffd27a">🗓️ ${T('There is a new Pro code this month. Members find it in the Ko-fi members\' post.', 'Il y a un nouveau code Pro ce mois-ci. Les membres le trouvent dans le message Ko-fi réservé aux membres.')}</p>` : ''}
      <p>${T('Saved views and 4K pictures are part of <b>Space Explorer Pro</b>.', 'Les vues enregistrées et les images 4K font partie de <b>Space Explorer Pro</b>.')}</p>
      <ul class="perks">
        <li>${T('Save your favourite spots and fly back in one tap', 'Enregistrez vos endroits préférés et revenez-y en un geste')}</li>
        <li>${T('Download 4K pictures from Photo mode', 'Téléchargez des images 4K depuis le mode photo')}</li>
      </ul>
      <label for="proCode" style="display:block;font-size:13px;margin-bottom:6px;color:#cfd6f5">${T('Already have Pro? Enter your code', 'Vous avez déjà Pro ? Entrez votre code')}</label>
      <div class="row"><input id="proCode" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="${T('This month\'s code', 'Code du mois')}"><button class="act" type="button" data-a="unlock">${T('Unlock', 'Débloquer')}</button></div>
      <div class="msg ${lastMsg.ok ? 'ok' : ''}" aria-live="polite">${esc(lastMsg.text)}</div>
      <div class="hr"></div>
      <div class="row"><a class="act" href="${KOFI}" target="_blank" rel="noopener">☕ ${T('Get Pro on Ko-fi', 'Obtenir Pro sur Ko-fi')}</a></div>`;
    return;
  }
  const items = views.map((v, i) => `<div class="item"><button class="go" type="button" data-a="go" data-i="${i}" title="${esc(v.name)}">${esc(v.name)}</button><button class="del" type="button" data-a="del" data-i="${i}" aria-label="${T('Delete', 'Supprimer')} ${esc(v.name)}">✕</button></div>`).join('');
  box.innerHTML = head + `
    <p>${T('Save where you are now, then tap a saved view to fly straight back.', 'Enregistrez l\'endroit où vous êtes, puis touchez une vue pour y revenir.')}</p>
    <div class="row"><input id="viewName" type="text" maxlength="60" placeholder="${esc(placeName(SS.getFocus()))}" aria-label="${T('Name for this view', 'Nom de cette vue')}"><button class="act" type="button" data-a="save">＋ ${T('Save this view', 'Enregistrer')}</button></div>
    <div class="msg ${lastMsg.ok ? 'ok' : ''}" aria-live="polite">${esc(lastMsg.text)}</div>
    ${views.length ? `<div class="list">${items}</div>` : `<div class="empty">${T('No saved views yet.', 'Aucune vue enregistrée pour l\'instant.')}</div>`}`;
}
function say(text, ok = false) { lastMsg = { text, ok }; const m = box.querySelector('.msg'); if (m) { m.textContent = text; m.classList.toggle('ok', ok); } }
function open() { lastMsg = { text: '', ok: false }; render(); wrap.classList.add('on'); setTimeout(() => box.querySelector('input')?.focus(), 50); }
function close() { wrap.classList.remove('on'); }

function currentView(name) {
  const key = SS.getFocus();
  const off = SS.camera.position.clone().sub(SS.controls.target);
  const dist = off.length();
  return { name, key, dir: off.normalize().toArray().map(n => +n.toFixed(5)), dist: +dist.toPrecision(6) };
}
function flyToView(v) {
  if (v.key !== 'overview' && v.key !== 'deep' && !SS.bodies[v.key]) { say(T('That place is not available right now.', 'Ce lieu n\'est pas disponible pour le moment.')); return; }
  SS.cameraOverride = null;
  if (SS.focusSel && [...SS.focusSel.options].some(o => o.value === v.key)) SS.focusSel.value = v.key;
  SS.flyTo(v.key, { dir: v.dir, dist: v.dist });
  close();
}

wrap.addEventListener('click', async e => {
  if (e.target === wrap) return close();
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a, i = +b.dataset.i;
  if (a === 'close') close();
  else if (a === 'unlock') {
    const typed = $('proCode').value; const ok = await checkCode(typed);
    if (ok) { lastMsg = { text: T('Pro unlocked. Thank you for your support! 💜', 'Pro débloqué. Merci pour votre soutien ! 💜'), ok: true }; unlock(typed); }
    else say(T('That code doesn\'t work. Check your Ko-fi welcome message.', 'Ce code ne fonctionne pas. Vérifiez votre message de bienvenue Ko-fi.'));
  }
  else if (a === 'save') {
    if (SS.cameraOverride) { say(T('Stop the tour or film first, then save.', 'Arrêtez d\'abord la visite ou le film, puis enregistrez.')); return; }
    if (views.length >= MAX_VIEWS) { say(T(`You can keep up to ${MAX_VIEWS} views. Delete one first.`, `Vous pouvez garder ${MAX_VIEWS} vues. Supprimez-en une d'abord.`)); return; }
    const name = ($('viewName').value.trim() || placeName(SS.getFocus())).slice(0, 60);
    views.unshift(currentView(name));
    lastMsg = saveViews() ? { text: T('✓ Saved', '✓ Enregistrée'), ok: true } : { text: T('Saved for now, but this browser won\'t remember it after closing.', 'Enregistrée pour l\'instant, mais ce navigateur ne la gardera pas après fermeture.'), ok: false };
    render();
  }
  else if (a === 'go' && views[i]) flyToView(views[i]);
  else if (a === 'del' && views[i]) { views.splice(i, 1); saveViews(); lastMsg = { text: '', ok: false }; render(); }
});
wrap.addEventListener('keydown', e => {
  if (e.key === 'Escape') { e.stopPropagation(); close(); }
  if (e.key === 'Enter' && e.target.id === 'proCode') box.querySelector('[data-a=unlock]')?.click();
  if (e.key === 'Enter' && e.target.id === 'viewName') box.querySelector('[data-a=save]')?.click();
  e.stopPropagation();   // typing a name must not trigger the explorer's keyboard shortcuts
});

// ---------- Button next to Photo mode ----------
const btn = document.createElement('button'); btn.type = 'button'; btn.id = 'viewsBtn';
const label = () => { btn.textContent = `⭐ ${T('My views', 'Mes vues')}`; };
label(); btn.onclick = open;
($('photoBtn') || $('factBtn'))?.after(btn);

// ---------- 4K picture in Photo mode ----------
const b4k = document.createElement('button'); b4k.type = 'button'; b4k.id = 'ph4k';
const syncPhoto = () => { b4k.textContent = `🖼️ ${T('Save 4K', 'Enregistrer en 4K')}`; b4k.classList.toggle('locked', !isPro); };
syncPhoto();
$('phSave916')?.after(b4k);

function save4K() {
  const r = SS.renderer, cam = SS.camera;
  const W = 3840, H = 2160;
  const pr = r.getPixelRatio(), cw = innerWidth, ch = innerHeight;
  const prevAspect = cam.aspect;
  let c;
  try {
    r.setPixelRatio(1); r.setSize(W, H, false);
    cam.aspect = W / H; cam.updateProjectionMatrix();
    r.render(SS.scene, cam);
    c = document.createElement('canvas'); c.width = W; c.height = H;
    c.getContext('2d').drawImage(r.domElement, 0, 0, W, H);
  } finally {
    r.setPixelRatio(pr); r.setSize(cw, ch, true);
    cam.aspect = prevAspect; cam.updateProjectionMatrix();
    r.render(SS.scene, cam);
  }
  const g = c.getContext('2d'), fs = 46;
  g.font = `600 ${fs}px Inter, -apple-system, Helvetica, Arial, sans-serif`; g.textAlign = 'right'; g.fillStyle = 'rgba(255,210,122,0.85)';
  g.shadowColor = 'rgba(0,0,0,0.8)'; g.shadowBlur = fs * 0.4;
  g.fillText('Midnight Satellite', W - fs, H - fs * 1.9);
  g.font = `${Math.round(fs * 0.7)}px Inter, -apple-system, Helvetica, Arial, sans-serif`; g.fillStyle = 'rgba(230,236,255,0.75)';
  g.fillText('midnightsatellite.space/space', W - fs, H - fs * 0.8);
  const name = (SS.cosmos?.INFO?.[SS.more?.current]?.name || 'space').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase();
  c.toBlob(blob => {
    if (!blob) return;
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `midnight-satellite-${name}-4k.png`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 8000);
  }, 'image/png');
  const flash = $('photoFlash'); if (flash) { flash.style.transition = 'none'; flash.style.opacity = 0.7; requestAnimationFrame(() => { flash.style.transition = 'opacity .5s'; flash.style.opacity = 0; }); }
}
b4k.onclick = () => { if (!isPro) { open(); return; } save4K(); };

// ---------- Unlock from a link: ?pro=CODE ----------
{
  const u = new URL(location.href), code = u.searchParams.get('pro');
  if (code) {
    u.searchParams.delete('pro'); history.replaceState(null, '', u.pathname + (u.search || '') + u.hash);   // keep the code out of the address bar
    checkCode(code).then(ok => {
      lastMsg = ok ? { text: T('Pro unlocked. Thank you for your support! 💜', 'Pro débloqué. Merci pour votre soutien ! 💜'), ok: true }
        : { text: T('That Pro link doesn\'t work. Try typing the code below.', 'Ce lien Pro ne fonctionne pas. Essayez de taper le code ci-dessous.'), ok: false };
      if (ok) unlock(code);
      render(); wrap.classList.add('on');
    });
  }
}

// ---------- Open a feature straight from a link: ?open=compare, ?open=fact, ?open=views ----------
{
  const IDS = { compare: 'cmpBtn', fact: 'factBtn', photo: 'photoBtn', views: 'viewsBtn', quests: 'questBtn' };
  const want = IDS[new URLSearchParams(location.search).get('open')];
  if (want) { let n = 0; const w = setInterval(() => { const el = $(want); if ((SS.doc2 && el) || ++n > 40) { clearInterval(w); setTimeout(() => el?.click(), 800); } }, 300); }
}

// ---------- Postcard helper: ?open=postcard shows a big "Save my postcard" bar (kids' landing card) ----------
if (new URLSearchParams(location.search).get('open') === 'postcard') {
  const st = document.createElement('style');
  st.textContent = `#pcBar{position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:25;width:min(520px,92vw);box-sizing:border-box;
    background:linear-gradient(160deg,rgba(18,22,48,.95),rgba(8,10,24,.95));border:1px solid rgba(255,210,122,.45);border-radius:18px;padding:14px 16px;color:#e8ecff;text-align:center;box-shadow:0 10px 40px rgba(0,0,0,.5)}
  #pcBar p{margin:0 0 10px;font-size:15px;line-height:1.45}
  #pcBar .row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
  #pcBar button{border:0;border-radius:999px;padding:11px 18px;font:700 15px/1.2 inherit;cursor:pointer;min-height:44px}
  #pcSave{background:#ffd27a;color:#241a00}
  #pcX{background:rgba(255,255,255,.08);color:#e8ecff;border:1px solid rgba(140,160,255,.35)!important}
  body.phone #pcBar{bottom:calc(76px + env(safe-area-inset-bottom))}`;
  document.head.appendChild(st);
  const bar = document.createElement('div'); bar.id = 'pcBar';
  const paint = () => { bar.innerHTML = `<p>💌 <b>${T('Make your space postcard', 'Crée ta carte postale de l\'espace')}</b><br>${T('Drag to turn Saturn (or pick another planet), then press the button.', 'Fais tourner Saturne (ou choisis une autre planète), puis appuie sur le bouton.')}</p>
    <div class="row"><button id="pcSave" type="button">📸 ${T('Save my postcard', 'Enregistrer ma carte')}</button><button id="pcX" type="button">${T('Close', 'Fermer')}</button></div>`; };
  paint(); document.body.appendChild(bar);
  bar.addEventListener('click', e => {
    if (e.target.id === 'pcSave') { SS.cameraOverride = null; $('postBtn')?.click(); }
    if (e.target.id === 'pcX') bar.remove();
  });
  const prevLang = SS.setLang; if (prevLang) SS.setLang = (...a) => { const r = prevLang(...a); if (bar.isConnected) paint(); return r; };
}

// ---------- English / French ----------
{ const prev = SS.setLang; if (prev) SS.setLang = (...a) => { const r = prev(...a); label(); syncPhoto(); if (wrap.classList.contains('on')) render(); return r; }; }

SS.pro = { open, isPro: () => isPro, code: () => store.get('ms_pro_code') || '', grant: () => { accountPro = true; if (!isPro) { isPro = true; expired = false; render(); syncPhoto(); } } };
recheck();   // grant: a logged-in Pro member on a new device
