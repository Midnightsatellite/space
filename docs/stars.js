// =====================================================================
// 🌌 Players' Galaxy / La galaxie des joueurs
// Every player who joins becomes a ⭐ star (grown-ups) or a 🚀 spaceship (kids) in a public galaxy.
// The more points this month, the bigger and brighter. A new galaxy every month.
// Safety: names are only ever made from two safe word lists + a number ("Brave Dragon 42"),
// stored as numbers, so nobody can type a real name. Nothing else about the player is sent.
// Points: levels passed, Galaxy Match wins, Quest treasures, records, daily rewards (see SS.pg.add calls).
// Viewer: players.html  ·  Supabase setup: coins-setup.md, part 6.
// =====================================================================
const SS = window.SS;
const $ = id => document.getElementById(id);
const fr = () => SS.lang === 'fr';
const T = (en, f) => (fr() ? f : en);
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };
const SUPABASE_URL = 'https://ymsrxdfpnuoarbyoxdxk.supabase.co';
const SUPABASE_KEY = 'sb_publishable_dCV9BVGvho_oNd5TqeNRag_PZ7M94Wz';

// The same lists are in players.html. Only add to the END of a list, never reorder (names are stored as numbers).
export const ADJ = [['Brave', 'Courageux'], ['Swift', 'Rapide'], ['Shiny', 'Brillant'], ['Happy', 'Joyeux'], ['Cosmic', 'Cosmique'], ['Golden', 'Doré'], ['Silver', 'Argenté'], ['Clever', 'Malin'],
  ['Mighty', 'Puissant'], ['Gentle', 'Doux'], ['Wild', 'Sauvage'], ['Sparkly', 'Scintillant'], ['Bright', 'Lumineux'], ['Lucky', 'Chanceux'], ['Jolly', 'Rigolo'], ['Super', 'Super'],
  ['Turbo', 'Turbo'], ['Mystic', 'Mystique'], ['Royal', 'Royal'], ['Fiery', 'Ardent'], ['Icy', 'Glacé'], ['Dreamy', 'Rêveur'], ['Bold', 'Audacieux'], ['Quiet', 'Discret'],
  ['Curious', 'Curieux'], ['Daring', 'Hardi'], ['Noble', 'Noble'], ['Electric', 'Électrique'], ['Magic', 'Magique'], ['Stellar', 'Stellaire'], ['Funky', 'Funky'], ['Speedy', 'Véloce']];
export const NOUN = [['Astronaut', 'Astronaute'], ['Meteor', 'Météore'], ['Rover', 'Rover'], ['Robot', 'Robot'], ['Pilot', 'Pilote'], ['Explorer', 'Explorateur'], ['Satellite', 'Satellite'], ['Asteroid', 'Astéroïde'],
  ['Quasar', 'Quasar'], ['Pulsar', 'Pulsar'], ['Phoenix', 'Phénix'], ['Dragon', 'Dragon'], ['Falcon', 'Faucon'], ['Fox', 'Renard'], ['Lion', 'Lion'], ['Tiger', 'Tigre'],
  ['Bear', 'Ours'], ['Wolf', 'Loup'], ['Owl', 'Hibou'], ['Dolphin', 'Dauphin'], ['Panda', 'Panda'], ['Koala', 'Koala'], ['Captain', 'Capitaine'], ['Voyager', 'Voyageur'],
  ['Navigator', 'Navigateur'], ['Guardian', 'Gardien'], ['Knight', 'Chevalier'], ['Sprite', 'Lutin'], ['Genie', 'Génie'], ['Champion', 'Champion'], ['Cosmonaut', 'Cosmonaute'], ['Martian', 'Martien']];
// 🤖 Galaxy rivals: bots, always shown with a 🤖 Rival tag (never presented as real players), with scores to beat each month
const RIVAL_BASE = [
  { id: 'rival-comet', en: 'Captain Comet', fr: 'Capitaine Comète', p: 1187, c: 2 },
  { id: 'rival-nova', en: 'Nova Bot', fr: 'Nova Bot', p: 793, c: 2 },
  { id: 'rival-owl', en: 'Astro Owl', fr: 'Hibou Astro', p: 516, c: 1 },
  { id: 'rival-rover', en: 'Rookie Rover', fr: 'Rover Débutant', p: 263, c: 1 },
  { id: 'rival-probe', en: 'Tiny Probe', fr: 'Petite Sonde', p: 77, c: 1 },
];
// a little different every month (same for everyone that month), never a round number
const _m = (() => { const d = new Date(); return d.getFullYear() * 12 + d.getMonth(); })();
export const RIVALS = RIVAL_BASE.map((r, i) => { let h = Math.imul(_m * 7919 + i * 104729, 2654435761) >>> 0; const k = .88 + (h % 1000) / 1000 * .24; let p = Math.round(r.p * k); if (p % 10 === 0) p += 3 + (h % 6); return { ...r, p }; });
export const nameOf = (a, n, num, isFr) => isFr ? `${NOUN[n]?.[1] ?? '?'} ${ADJ[a]?.[1] ?? ''} ${num}` : `${ADJ[a]?.[0] ?? ''} ${NOUN[n]?.[0] ?? '?'} ${num}`;

const month = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const ptsKey = () => 'ms_gp_' + month();
const getP = () => +store.get(ptsKey()) || 0;
let me = null; try { me = JSON.parse(store.get('ms_gp_me') || 'null'); } catch { }
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));
const myName = () => me ? nameOf(me.a, me.n, me.num, fr()) : '';
const tier = p => p >= 1000 ? 5 : p >= 400 ? 4 : p >= 150 ? 3 : p >= 50 ? 2 : 1;

// ---------- Points ----------
let sendT = 0;
function add(n, why) {
  if (!(n > 0)) return; n = Math.round(n);
  const before = tier(getP()), was = getP(); store.set(ptsKey(), String(Math.min(20000, getP() + n)));
  // passed a rival this month? cheer and reward (once per rival per month)
  const bk = 'ms_gp_beat_' + month(); let beat = []; try { beat = JSON.parse(store.get(bk) || '[]'); } catch { }
  for (const r of RIVALS) if (was <= r.p && getP() > r.p && !beat.includes(r.id)) { beat.push(r.id); store.set(bk, JSON.stringify(beat)); SS.coins?.add(r.c, T(`you beat 🤖 ${r.en}!`, `tu as battu 🤖 ${r.fr} !`)); setTimeout(() => toast(T(`🎉 You beat 🤖 ${r.en}!`, `🎉 Tu as battu 🤖 ${r.fr} !`)), 900); }
  dispatchEvent(new CustomEvent('gpoints', { detail: getP() }));
  if (me) { if (tier(getP()) > before) toast(`${me.k === 'ship' ? '🚀' : '⭐'} ${T('Your', 'Ton')} ${me.k === 'ship' ? T('spaceship', 'vaisseau') : T('star', 'étoile')} ${T('just grew brighter!', 'brille encore plus !')}`); clearTimeout(sendT); sendT = setTimeout(send, 4000); }
}
async function send() {
  if (!me || !navigator.onLine) return;
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/galaxy_submit`, { method: 'POST', headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_id: me.id, p_month: month(), p_adj: me.a, p_noun: me.n, p_num: me.num, p_kind: me.k, p_points: getP() }) });
    if (r.ok) store.set('ms_gp_sent', month() + ':' + getP());
  } catch { }
}
const toast = msg => { let t = $('gpToast'); if (!t) { t = document.createElement('div'); t.id = 'gpToast'; document.body.append(t); } t.textContent = msg; t.style.display = 'block'; clearTimeout(toast.k); toast.k = setTimeout(() => t.style.display = 'none', 2600); };

// ---------- Look ----------
const css = document.createElement('style');
css.textContent = `
#gpToast{position:fixed;left:50%;top:calc(58px + env(safe-area-inset-top));transform:translateX(-50%);z-index:4300;background:linear-gradient(120deg,#8a5cff,#3a7bd5);color:#fff;font:800 14px 'Space Grotesk',sans-serif;padding:9px 16px;border-radius:999px;display:none;box-shadow:0 6px 20px rgba(0,0,0,.4);pointer-events:none}
#gpJoin{position:fixed;inset:0;z-index:4250;display:none;align-items:center;justify-content:center;background:rgba(5,7,26,.86);padding:14px;font-family:'Space Grotesk',system-ui,sans-serif;color:#fff}
#gpJoin.on{display:flex}
#gpJoin .box{width:100%;max-width:380px;border-radius:22px;padding:20px 16px;text-align:center;background:radial-gradient(ellipse at 30% 0%,#3b2a7a,#0b1030 70%);border:1px solid rgba(181,140,255,.6);position:relative}
#gpJoin h3{margin:0 0 6px;font-size:22px;color:#ffe08a}#gpJoin p{margin:0 0 12px;color:#c9d0f5;font-size:14px;line-height:1.45}
#gpJoin .x{position:absolute;top:10px;right:10px;width:36px;height:36px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;cursor:pointer}
#gpJoin .kinds{display:flex;gap:10px;margin:8px 0 14px}#gpJoin .kinds button{flex:1;border-radius:16px;border:2px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);color:#fff;padding:12px 6px;font:700 14px 'Space Grotesk',sans-serif;cursor:pointer}#gpJoin .kinds button span{display:block;font-size:34px}#gpJoin .kinds button.on{border-color:#ffd66b;background:rgba(255,214,107,.18)}
#gpJoin .nm{font:800 22px 'Space Grotesk',sans-serif;color:#7cf7ff;margin:6px 0 4px;min-height:1.3em}
#gpJoin .gzB{font:700 15px 'Space Grotesk',system-ui,sans-serif;padding:10px 16px;border-radius:999px;border:0;background:#ffd66b;color:#1a1530;cursor:pointer;margin:4px}#gpJoin .gzB.ghost{background:rgba(255,255,255,.12);color:#fff}
.gpBanner{grid-column:1/-1;display:flex;align-items:center;gap:12px;border-radius:18px;padding:12px 14px;margin:0 0 12px;background:radial-gradient(ellipse at 10% 0%,rgba(138,92,255,.55),rgba(20,26,80,.9) 70%);border:1px solid rgba(181,140,255,.6);color:#fff;cursor:pointer;text-align:left;font-family:inherit;width:100%}
.gpBanner .e{font-size:34px}
.gpBanner{position:relative;overflow:hidden;border-color:rgba(95,211,176,.6)!important;box-shadow:0 0 18px rgba(95,211,176,.18)}
.gpBanner .lv{position:absolute;top:8px;right:10px;display:flex;align-items:center;gap:4px;background:#e8604c;color:#fff;font:800 10px 'Space Grotesk',sans-serif;letter-spacing:.08em;padding:3px 8px;border-radius:999px}
.gpBanner .lv i{width:6px;height:6px;border-radius:50%;background:#fff;animation:gpLv 1.2s ease-in-out infinite}@keyframes gpLv{50%{opacity:.2}}
.gpTrack{display:flex;align-items:center;gap:6px;margin-top:6px;font:700 11px ui-monospace,Menlo,monospace;color:#bff5e4}
.gpTrack .bar{position:relative;flex:1;height:8px;border-radius:999px;background:rgba(95,211,176,.12);overflow:hidden}
.gpTrack .bar b{position:absolute;inset:0 auto 0 0;border-radius:999px;background:repeating-linear-gradient(90deg,#5fd3b0 0 6px,transparent 6px 11px);background-size:22px 100%;animation:gpDots 1s linear infinite}
@keyframes gpDots{to{background-position:22px 0}}.gpBanner b{display:block;font-size:16px}.gpBanner small{color:#c9d0f5;font-size:12.5px}
`;
document.head.append(css);

// ---------- Join: kid or grown-up, and a safe space name ----------
const box = document.createElement('div'); box.id = 'gpJoin'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.innerHTML = '<div class="box"></div>'; document.body.append(box);
const inner = box.firstElementChild;
function join() {
  let pick = me ? { ...me } : { id: uuid(), a: Math.floor(Math.random() * ADJ.length), n: Math.floor(Math.random() * NOUN.length), num: 1 + Math.floor(Math.random() * 99), k: '' };
  const draw = () => {
    inner.innerHTML = `<button type="button" class="x" aria-label="${T('Close', 'Fermer')}">✕</button><h3>🌌 ${T('Players\' Galaxy', 'Galaxie des joueurs')}</h3>
    <p>${T('Become a star in our galaxy! The more points you get this month, the bigger and brighter you shine.', 'Deviens une étoile de notre galaxie ! Plus tu marques de points ce mois-ci, plus tu brilles fort.')}</p>
    <div class="kinds"><button type="button" data-k="ship" class="${pick.k === 'ship' ? 'on' : ''}"><span>🚀</span>${T('I\'m a kid', 'Je suis un enfant')}</button><button type="button" data-k="star" class="${pick.k === 'star' ? 'on' : ''}"><span>⭐</span>${T('I\'m a grown-up', 'Je suis un adulte')}</button></div>
    <p style="margin:0">${T('Your space name:', 'Ton nom de l\'espace :')}</p><div class="nm">${nameOf(pick.a, pick.n, pick.num, fr())}</div>
    <button type="button" class="gzB ghost" data-a="roll">🎲 ${T('Another name', 'Un autre nom')}</button>
    <p style="font-size:12px;margin:10px 0">${T('Only this space name and your points are shown. No real names, ever.', 'Seuls ce nom de l\'espace et tes points sont montrés. Jamais de vrais noms.')}</p>
    <button type="button" class="gzB" data-a="ok" ${pick.k ? '' : 'disabled style="opacity:.5"'}>✨ ${me ? T('Save', 'Enregistrer') : T('Join the galaxy', 'Rejoindre la galaxie')}</button>`;
    inner.querySelector('.x').onclick = () => box.classList.remove('on');
    inner.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { pick.k = b.dataset.k; draw(); });
    inner.querySelector('[data-a=roll]').onclick = () => { pick.a = Math.floor(Math.random() * ADJ.length); pick.n = Math.floor(Math.random() * NOUN.length); pick.num = 1 + Math.floor(Math.random() * 99); draw(); };
    inner.querySelector('[data-a=ok]').onclick = () => { if (!pick.k) return; me = pick; store.set('ms_gp_me', JSON.stringify(me)); box.classList.remove('on'); toast(`${me.k === 'ship' ? '🚀' : '⭐'} ${myName()}`); send(); dispatchEvent(new CustomEvent('gpoints', { detail: getP() })); };
  };
  draw(); box.classList.add('on');
}
const viewUrl = () => `players.html${fr() ? '?lang=fr' : ''}`;
const track = () => { const asc = [...RIVALS].sort((a, b) => a.p - b.p), i = asc.findIndex(r => r.p >= getP()); if (i < 0) return ''; const from = i ? asc[i - 1].p : 0, r = asc[i], pc = Math.max(4, Math.min(100, (getP() - from) / (r.p - from) * 100));
  return `<span class="gpTrack">⭐<span class="bar"><b style="width:${pc.toFixed(0)}%"></b></span>🤖 ${fr() ? r.fr : r.en}</span>`; };
const nextRival = () => { const r = [...RIVALS].reverse().find(r => r.p >= getP()); return r ? ` · ${T('next', 'prochain')}: 🤖 ${fr() ? r.fr : r.en} (${r.p - getP() + 1} ${T('to go', 'à faire')})` : ` · ${T('all rivals beaten! 🏆', 'tous les rivaux battus ! 🏆')}`; };
function banner() {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'gpBanner';
  const upd = () => { b.innerHTML = me ? `<span class="e">${me.k === 'ship' ? '🚀' : '⭐'}</span><span><b>${myName()}</b><small>${getP()} ${T('points this month', 'points ce mois-ci')}${nextRival()} · ${T('Tap to see the galaxy', 'Touche pour voir la galaxie')}</small>${track()}</span><span class="lv"><i></i>LIVE</span>`
    : `<span class="e">🌌</span><span><b>${T('Players\' Galaxy: become a star!', 'Galaxie des joueurs : deviens une étoile !')}</b><small>${T('Join with a space name. Your points make you shine. New galaxy every month.', 'Rejoins-la avec un nom de l\'espace. Tes points te font briller. Une nouvelle galaxie chaque mois.')}</small></span>`; };
  upd(); addEventListener('gpoints', upd);
  b.onclick = () => me ? open(viewUrl(), '_blank', 'noopener') : join();
  return b;
}
SS.pg = { add, join, banner, points: getP, me: () => me, name: myName };
// a month changed or points were not sent yet: try again when the app opens
if (me && store.get('ms_gp_sent') !== month() + ':' + getP()) setTimeout(send, 3000);
// back from the Tube: send the points saved while offline
addEventListener('online', () => { if (me && store.get('ms_gp_sent') !== month() + ':' + getP()) setTimeout(send, 2000); });
