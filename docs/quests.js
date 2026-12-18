// =====================================================================
// Space Quests: every week, 5 treasures are hidden around the map (weeks 1-2 had 20).
// Read the clue, fly to the right place, then drag to look around it: the treasure ✨ hides
// on the far side. Tap it to collect it. Find them all to win that week's badge.
// - Free visitors can try the first 2 finds of each week (saved in this browser only).
// - Pro members play every treasure, win badges and ranks, and log in so progress follows them.
// Accounts use Supabase (free). Fill in the two values below after making the project.
// The publishable (anon) key is meant to be public: the database rules protect the data.
// =====================================================================
import { QUESTS, START, FREE_TRIES, MILESTONES, RANKS } from './questdata.js?v=104';

// Family accounts are switched off (December 2026): everything is free and progress is kept in this browser.
// To switch them back on, put the address back: 'https://ymsrxdfpnuoarbyoxdxk.supabase.co'
const SUPABASE_URL = '';
const SUPABASE_KEY = 'sb_publishable_dCV9BVGvho_oNd5TqeNRag_PZ7M94Wz';   // publishable key: safe to be public

const SS = window.SS;
const $ = id => document.getElementById(id);
const fr = () => SS.lang === 'fr';
const T = (en, frText) => (fr() ? frText : en);
const KOFI = 'https://ko-fi.com/midnightsatellite/tiers';
// YouTube "How to play" Shorts, one per language (a button appears only when that language has a link)
const TUTORIAL = { en: 'https://youtube.com/shorts/FMK2xKo26S4', fr: 'https://youtube.com/shorts/1ppUBKa3b30' };
const tutUrl = () => TUTORIAL[fr() ? 'fr' : 'en'] || '';
const WEEK = 7 * 864e5;
const AVATARS = ['🧑‍🚀', '👽', '🤖', '🦊', '🐱', '🐶', '🦄', '🐲'];
const NAMES = { Oumuamua: '\'Oumuamua', Borisov: 'Comet Borisov', Atlas3I: '3I/ATLAS' };

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { } },
  del(k) { try { localStorage.removeItem(k); } catch { } },
  json(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
};

// ---------- Weeks ----------
const openWeeks = () => Math.max(1, Math.floor((Date.now() - START) / WEEK) + 1);
const lastWeek = () => openWeeks();
// Weeks 1 and 2 were full 20-treasure hunts. From week 3 (14 Dec 2026) each week is a short hunt of 5:
// every 20-clue theme in questdata.js is played over 4 weeks (part 1/4 ... 4/4), so 12 themes = 48 weeks of new hunts.
// After that the themes come back as a new "season", with new hiding places and their own badges.
const BIG_WEEKS = 2, PER_WEEK = 5, PARTS = 4;
const ORDER = [...QUESTS.keys()].slice(BIG_WEEKS).concat([...QUESTS.keys()].slice(0, BIG_WEEKS));
function quest(w) {
  if (w <= BIG_WEEKS && QUESTS[w - 1]) return { ...QUESTS[w - 1], _t: w - 1, _o: 0 };
  const k = w - BIG_WEEKS - 1, cycle = Math.floor(k / (ORDER.length * PARTS)), slot = k % (ORDER.length * PARTS);
  const b = QUESTS[ORDER[Math.floor(slot / PARTS)]], part = slot % PARTS + 1, n = cycle + 1;
  const ss = n > 1 ? ` ★${n}` : '';
  return { ...b, _t: ORDER[Math.floor(slot / PARTS)], _o: (part - 1) * PER_WEEK, items: b.items.slice((part - 1) * PER_WEEK, part * PER_WEEK),
    title: `${b.title} · ${part}/${PARTS}${n > 1 ? ` · Season ${n}` : ''}`, fr: `${b.fr} · ${part}/${PARTS}${n > 1 ? ` · Saison ${n}` : ''}`,
    badge: `${b.badge} ${part}/${PARTS}${ss}`, badgeFr: `${b.badgeFr || b.badge} ${part}/${PARTS}${ss}` };
}
const size = w => quest(w).items.length;
const clueOf = it => (fr() && it[2]) || it[1];
const badgeOf = q => (fr() && q.badgeFr) || q.badge;
const opensOn = w => new Date(START + (w - 1) * WEEK);
let viewWeek = openWeeks();

// ---------- State ----------
const S = {
  sb: null, user: null, memberPro: false, explorers: [], explorer: null,   // account
  prog: {},          // { week: Set of item numbers }
  tab: 'quest', hint: {}, msg: '', msgOk: false, emailSent: '', busy: false,
};
const pro = () => true;   // everything is free now
const cacheKey = () => 'ms_q_' + (S.explorer ? S.explorer.id : 'guest');
const loadCache = () => { const o = store.json(cacheKey(), {}); S.prog = {}; for (const w in o) S.prog[w] = new Set(o[w]); };
const saveCache = () => { const o = {}; for (const w in S.prog) o[w] = [...S.prog[w]]; store.set(cacheKey(), JSON.stringify(o)); };
const found = w => S.prog[w] || (S.prog[w] = new Set());
const total = () => Object.values(S.prog).reduce((a, s) => a + s.size, 0);
const rankOf = n => RANKS.reduce((r, x) => (n >= x.n ? x : r), RANKS[0]);
const nextRank = n => RANKS.find(x => x.n > n);
const playable = (w, i) => pro() || (w === openWeeks() && i < FREE_TRIES);

function placeName(key) {
  if (NAMES[key]) return NAMES[key];
  const sel = (SS.focusSel || $('focus'));
  const o = sel && [...sel.options].find(o => o.value === key);
  return o ? o.textContent.replace(/^[^\p{L}\d]+/u, '').trim() : key;
}

// ---------- Hints in 3 steps (never a shortcut): first letter, letter pattern, full name ----------
const hintLvl = (w, i) => S.hint[w + '-' + i] || 0;
function hintText(key, lvl) {
  const name = placeName(key);
  if (lvl >= 3) return name;
  if (lvl === 2) {
    const n = name.replace(/[^\p{L}\d]/gu, '').length;
    return name.split(/\s+/).map(part => part.replace(/[\p{L}\d]+/gu, wd => /^\d+$/.test(wd) ? wd : wd[0] + ' _'.repeat(wd.length - 1))).join('  ·  ') + ` (${n} ${T('letters', 'lettres')})`;
  }
  return `${T('Starts with', 'Commence par')} "${name[0]}"`;
}
const hintBtn = (w, i, lvl, extra = '') => lvl >= 3 ? '' : `<button type="button" data-a="hint" data-i="${i}" ${extra} title="${T('Show a hint', 'Voir un indice')}">${'💡'.repeat(lvl + 1)}${lvl ? '' : ' ' + T('Hint', 'Indice')} · 🪙1</button>`;

// ---------- Styles ----------
const css = document.createElement('style');
css.textContent = `
#qBox{position:fixed;inset:0;background:rgba(2,4,12,.72);backdrop-filter:blur(4px);z-index:70;padding:max(10px,env(safe-area-inset-top)) 0 max(10px,env(safe-area-inset-bottom));box-sizing:border-box;display:none;align-items:center;justify-content:center}
#qBox.on{display:flex}
#qBox .box{max-height:calc(100dvh - 24px - env(safe-area-inset-top) - env(safe-area-inset-bottom))!important;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;width:min(560px,95vw);max-height:88vh;overflow:auto;background:rgba(12,16,34,.97);border:1px solid rgba(255,210,122,.35);border-radius:18px;padding:16px 18px 18px;color:#e8ecff;font-size:14px;box-sizing:border-box}
#qBox .top{display:flex;align-items:center;gap:10px;margin-bottom:8px}
#qBox h3{margin:0 auto 0 0;font-size:18px}
#qBox .x{background:none;border:0;color:#fff;font-size:24px;cursor:pointer;padding:4px 8px;line-height:1}
#qBox .who{display:flex;align-items:center;gap:10px;background:rgba(255,255,255,.05);border:1px solid rgba(140,160,255,.2);border-radius:12px;padding:8px 12px;margin-bottom:10px}
#qBox .who .av{font-size:26px}#qBox .who b{display:block;font-size:15px}#qBox .who small{color:#9aa3cc}
#qBox .who .sp{margin-left:auto}
#qBox .tabs{display:flex;gap:6px;margin:4px 0 12px}
#qBox .tabs button{flex:1;background:rgba(255,255,255,.06);color:#cfd6f5;border:1px solid rgba(140,160,255,.25);border-radius:999px;padding:8px 6px;font:600 13px/1.2 inherit;cursor:pointer;min-height:38px}
#qBox .tabs button.on{background:#ffd27a;color:#241a00;border-color:#ffd27a}
#qBox .wk{display:flex;align-items:center;gap:8px;margin-bottom:8px}
#qBox .wk b{flex:1;text-align:center;font-size:16px}
#qBox .wk button{background:rgba(255,255,255,.08);border:1px solid rgba(140,160,255,.3);color:#fff;border-radius:10px;width:40px;height:36px;font-size:16px;cursor:pointer}
#qBox .wk button:disabled{opacity:.3;cursor:default}
#qBox .bar{height:10px;background:rgba(255,255,255,.08);border-radius:999px;overflow:hidden;margin:4px 0 4px}
#qBox .bar i{display:block;height:100%;background:linear-gradient(90deg,#7cf,#ffd27a);border-radius:999px}
#qBox .sub{color:#9aa3cc;font-size:12.5px;text-align:center;margin-bottom:10px}
#qBox .how{background:rgba(124,204,255,.08);border:1px solid rgba(124,204,255,.25);border-radius:12px;padding:9px 12px;margin-bottom:10px;line-height:1.5;color:#cfe8ff;font-size:13px}
#qBox ol{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
#qBox li{display:flex;align-items:flex-start;gap:10px;background:rgba(255,255,255,.04);border:1px solid rgba(140,160,255,.18);border-radius:12px;padding:9px 10px}
#qBox li .n{flex:none;width:26px;height:26px;border-radius:50%;background:rgba(255,255,255,.08);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700}
#qBox li.done{border-color:rgba(120,240,180,.45);background:rgba(120,240,180,.07)}
#qBox li.done .n{background:#7be3b0;color:#062}
#qBox li.lock{opacity:.55}
#qBox li .t{flex:1;line-height:1.45}
#qBox li .t em{display:block;font-style:normal;color:#9ff0c4;font-weight:600}
#qBox li .t .h{display:block;color:#ffd27a;font-size:12.5px;margin-top:2px}
#qBox li .acts{display:flex;gap:4px;flex:none}
#qBox li .acts button{background:rgba(255,255,255,.07);border:1px solid rgba(140,160,255,.28);color:#fff;border-radius:8px;padding:5px 8px;font-size:12.5px;cursor:pointer;min-height:32px}
#qBox .cta{margin-top:12px;background:linear-gradient(160deg,rgba(255,210,122,.16),rgba(255,210,122,.05));border:1px solid rgba(255,210,122,.45);border-radius:14px;padding:12px 14px;text-align:center;line-height:1.5}
#qBox .cta b{color:#ffd27a}
#qBox .act,#qBox a.act{display:inline-flex;align-items:center;justify-content:center;gap:6px;background:#ffd27a;color:#241a00;border:0;border-radius:999px;padding:10px 16px;font:700 14px/1.2 inherit;cursor:pointer;text-decoration:none;min-height:42px;margin-top:8px}
#qBox .act.ghost,#qBox a.act.ghost{background:rgba(255,255,255,.07);color:#e8ecff;border:1px solid rgba(140,160,255,.35)}
#qBox .row .act{margin-top:8px}
#qBox .badges{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px}
#qBox .bd{background:rgba(255,255,255,.04);border:1px solid rgba(140,160,255,.18);border-radius:14px;padding:10px 6px;text-align:center;font-size:12px;line-height:1.35}
#qBox .bd .i{font-size:34px;display:block;margin-bottom:4px}
#qBox .bd.off .i{filter:grayscale(1) brightness(.45)}
#qBox .bd.off{color:#7a82a8}
#qBox .bd.on{border-color:rgba(255,210,122,.6);background:rgba(255,210,122,.08)}
#qBox h4{margin:14px 0 8px;font-size:14px;color:#cfd6f5}
#qBox .ranks{display:flex;flex-direction:column;gap:5px}
#qBox .rk{display:flex;align-items:center;gap:10px;padding:7px 10px;border-radius:10px;background:rgba(255,255,255,.04)}
#qBox .rk.on{background:rgba(255,210,122,.12);outline:1px solid rgba(255,210,122,.5)}
#qBox .rk.off{opacity:.5}
#qBox .rk span{font-size:20px}
#qBox input[type=email],#qBox input[type=text]{width:100%;box-sizing:border-box;background:rgba(255,255,255,.08);color:#fff;border:1px solid rgba(140,160,255,.35);border-radius:10px;padding:10px 12px;font:inherit;font-size:16px;margin-top:6px}
#qBox .msg{min-height:1.3em;font-size:13px;margin-top:8px;color:#ffb4a8}#qBox .msg.ok{color:#9ff0c4}
#qBox .note{font-size:12px;color:#9aa3cc;line-height:1.5;margin-top:8px}
#qBox .avs{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
#qBox .avs button{font-size:24px;background:rgba(255,255,255,.06);border:2px solid transparent;border-radius:12px;width:46px;height:46px;cursor:pointer}
#qBox .avs button.on{border-color:#ffd27a;background:rgba(255,210,122,.15)}
#qBox .exps{display:flex;flex-direction:column;gap:6px;margin-top:8px}
#qBox .exps button{display:flex;align-items:center;gap:10px;text-align:left;background:rgba(255,255,255,.05);border:1px solid rgba(140,160,255,.25);color:#fff;border-radius:12px;padding:9px 12px;font:inherit;cursor:pointer}
#qBox .exps button.on{border-color:#ffd27a}
#qBox .exps span{font-size:22px}
#qBox .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
#qTreasure{position:fixed;z-index:22;width:58px;height:58px;margin:-29px 0 0 -29px;border-radius:50%;border:0;cursor:pointer;display:none;font-size:34px;line-height:58px;text-align:center;padding:0;
  background:radial-gradient(circle,rgba(255,240,170,.95) 0,rgba(255,200,90,.55) 38%,rgba(255,200,90,0) 70%);animation:qPulse 1.1s ease-in-out infinite;touch-action:manipulation}
@keyframes qPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.18)}}
#qHot{position:fixed;left:50%;top:calc(56px + env(safe-area-inset-top));transform:translateX(-50%);z-index:21;display:none;width:min(460px,94vw);box-sizing:border-box;background:rgba(10,14,32,.94);border:1px solid rgba(255,210,122,.55);border-radius:18px;padding:10px 14px;color:#fff;font-size:14px;line-height:1.45;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.45)}
#qHot .c1{color:#cfd6f5;font-size:13px}#qHot .c1 b{color:#ffd27a}
#qHot .c2{font-size:16px;font-weight:700;margin:4px 0 6px;display:flex;align-items:center;justify-content:center;gap:8px}
#qHot .astro{font-size:34px;line-height:1;display:inline-block}
#qHot .astro.cold{animation:qShiver .25s linear infinite}
#qHot .astro.warm{animation:qFloat 1.6s ease-in-out infinite}
#qHot .astro.hot{animation:qHop .5s ease-in-out infinite}
@keyframes qShiver{0%,100%{transform:translateX(0)}25%{transform:translateX(-2px) rotate(-3deg)}75%{transform:translateX(2px) rotate(3deg)}}
@keyframes qFloat{0%,100%{transform:translateY(0) rotate(-6deg)}50%{transform:translateY(-5px) rotate(6deg)}}
@keyframes qHop{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-9px) scale(1.15)}}
#qHow{position:fixed;inset:0;z-index:78;display:none;align-items:center;justify-content:center;background:rgba(2,4,12,.82);padding:12px;box-sizing:border-box}
#qHow.on{display:flex}
#qHow .c{width:min(420px,94vw);background:linear-gradient(160deg,#1b2150,#0b0f26);border:2px solid rgba(255,210,122,.7);border-radius:24px;padding:22px 22px 18px;text-align:center;color:#fff;box-shadow:0 16px 50px rgba(0,0,0,.6)}
#qHow .pic{font-size:72px;line-height:1.1;height:96px;display:flex;align-items:center;justify-content:center;gap:6px}
#qHow .pic span{display:inline-block;animation:qHop 1.2s ease-in-out infinite}
#qHow .pic span:nth-child(2){animation-delay:.2s}#qHow .pic span:nth-child(3){animation-delay:.4s}
#qHow .step{font-size:12px;letter-spacing:.12em;color:#7cf;font-weight:700;margin-top:6px}
#qHow h3{margin:6px 0 8px;font-size:21px;color:#ffd27a}
#qHow p{margin:0 0 14px;color:#dfe4ff;line-height:1.55;font-size:15px}
#qHow .dots{display:flex;gap:6px;justify-content:center;margin-bottom:14px}
#qHow .dots i{width:9px;height:9px;border-radius:50%;background:rgba(255,255,255,.25)}#qHow .dots i.on{background:#ffd27a;width:22px;border-radius:5px}
#qHow .nav{display:flex;gap:8px;justify-content:center}
#qHow button{border:0;border-radius:999px;padding:11px 18px;font:700 15px/1.2 inherit;cursor:pointer;min-height:44px}
#qHow .nx{background:#ffd27a;color:#241a00}#qHow .bk{background:rgba(255,255,255,.08);color:#e8ecff;border:1px solid rgba(140,160,255,.35)}
@media (prefers-reduced-motion:reduce){#qHot .astro,#qHow .pic span{animation:none}}
#qHot .bt{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}
#qHot button,#qTrack button{border:0;border-radius:999px;padding:7px 12px;font:700 13px/1.2 inherit;cursor:pointer;min-height:34px;background:rgba(255,255,255,.1);color:#fff;border:1px solid rgba(140,160,255,.35)}
#qHot button.y,#qTrack button.y{background:#ffd27a;color:#241a00;border-color:#ffd27a}
#qArrow{position:fixed;z-index:21;display:none;width:64px;height:64px;margin:-32px 0 0 -32px;pointer-events:none;font-size:46px;line-height:64px;text-align:center;color:#ffd27a;text-shadow:0 0 14px rgba(255,210,122,.9),0 0 4px #000;animation:qNudge 1s ease-in-out infinite}
@keyframes qNudge{0%,100%{opacity:.75}50%{opacity:1}}
#qTrack{position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:20;display:none;width:min(520px,94vw);box-sizing:border-box;background:rgba(10,14,32,.92);border:1px solid rgba(124,204,255,.45);border-radius:16px;padding:8px 10px 8px 14px;color:#e8ecff;font-size:13.5px;line-height:1.4;box-shadow:0 8px 26px rgba(0,0,0,.45)}
#qTrack .r{display:flex;align-items:center;gap:8px}
#qTrack .tx{flex:1;min-width:0}#qTrack .tx b{color:#7cf}#qTrack .tx em{font-style:normal;color:#ffd27a;font-weight:700}
#qTrack .x{background:none!important;border:0!important;color:#9aa3cc;font-size:18px;padding:4px 6px;min-height:0}
#qTrack .bt{display:flex;gap:6px;flex:none}
#qTrack .gs{display:flex;gap:6px;margin-top:7px}
#qTrack .gs input{flex:1;min-width:0;box-sizing:border-box;background:rgba(255,255,255,.08);color:#fff;border:1px solid rgba(124,204,255,.55);border-radius:999px;padding:9px 14px;font:600 16px/1.2 inherit;outline:none}
#qTrack .gs input:focus{border-color:#ffd27a;box-shadow:0 0 0 3px rgba(255,210,122,.25)}
#qTrack .gs button{min-width:56px}
#qTrack .gs .mic{min-width:44px;font-size:18px;padding:5px 10px}
#qTrack .gs .mic.on{background:#ff4d6d;border-color:#ff4d6d;animation:qMic 1s ease-in-out infinite}
@keyframes qMic{0%,100%{box-shadow:0 0 0 0 rgba(255,77,109,.6)}50%{box-shadow:0 0 0 8px rgba(255,77,109,0)}}
#qTrack .gm{margin-top:6px;font-size:13.5px;font-weight:700;color:#ffb4a8}#qTrack .gm.ok{color:#9ff0c4}
#qTrack.shake{animation:qShake .45s}
@keyframes qShake{0%,100%{transform:translateX(-50%)}20%,60%{transform:translateX(calc(-50% - 8px))}40%,80%{transform:translateX(calc(-50% + 8px))}}
body.phone #qTrack{bottom:calc(112px + env(safe-area-inset-bottom))}
@media (max-width:520px){#qTrack .r{flex-wrap:wrap}#qTrack .bt{width:100%;justify-content:flex-end}}
#qToast{position:fixed;left:50%;bottom:calc(90px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:31;display:none;background:rgba(12,40,28,.95);border:1px solid #7be3b0;border-radius:16px;padding:12px 18px;color:#eafff3;font-size:15px;text-align:center;max-width:92vw;box-shadow:0 10px 40px rgba(0,0,0,.5)}
#qToast button{margin:8px 4px 0;background:#ffd27a;color:#241a00;border:0;border-radius:999px;padding:8px 14px;font-weight:700;cursor:pointer}
#qWin{position:fixed;inset:0;z-index:75;display:none;align-items:center;justify-content:center;background:rgba(2,4,12,.8)}
#qWin.on{display:flex}
#qWin .c{background:linear-gradient(160deg,#1b2150,#0b0f26);border:2px solid #ffd27a;border-radius:24px;padding:24px 26px;text-align:center;color:#fff;max-width:90vw;animation:qPop .5s ease-out}
#qWin .big{font-size:84px;display:block;animation:qSpin 1.6s ease-out}
#qWin h3{margin:8px 0 6px;font-size:22px;color:#ffd27a}
#qWin p{margin:0 0 12px;color:#cfd6f5;line-height:1.5}
#qWin button{background:#ffd27a;color:#241a00;border:0;border-radius:999px;padding:11px 20px;font-weight:700;font-size:15px;cursor:pointer}
@keyframes qPop{from{transform:scale(.6);opacity:0}to{transform:scale(1);opacity:1}}
@keyframes qSpin{from{transform:rotate(-200deg) scale(.3)}to{transform:none}}
.qConf{position:fixed;z-index:41;font-size:24px;pointer-events:none;animation:qFall 2.2s ease-in forwards}
@keyframes qFall{to{transform:translateY(105vh) rotate(540deg);opacity:.6}}
.qBurst{position:fixed;z-index:76;font-size:26px;pointer-events:none;left:0;top:0;animation:qBurst 1.1s cubic-bezier(.15,.7,.3,1) forwards}
@keyframes qBurst{0%{transform:translate(var(--x0),var(--y0)) scale(.3);opacity:1}70%{opacity:1}100%{transform:translate(var(--x1),var(--y1)) scale(1.1) rotate(var(--r));opacity:0}}
.qPop{display:inline-block;animation:qPop .6s ease-out}
@keyframes qPop{0%{transform:scale(.4);opacity:0;text-shadow:0 0 0 #ffd27a}55%{transform:scale(1.25);opacity:1;text-shadow:0 0 14px #ffd27a}100%{transform:none;text-shadow:none}}
#qTrack.jump{animation:qJump .7s ease-out}
@keyframes qJump{0%,100%{transform:translateX(-50%)}30%{transform:translateX(-50%) translateY(-12px) scale(1.04)}60%{transform:translateX(-50%) translateY(2px)}}
#qBox .snd{background:none;border:0;font-size:20px;cursor:pointer;padding:4px 6px}
@media (prefers-reduced-motion:reduce){#qTreasure,#qWin .c,#qWin .big,.qPop,#qTrack.jump{animation:none}.qConf,.qBurst{display:none}}`;
document.head.appendChild(css);

// ---------- Panel ----------
const wrap = document.createElement('div'); wrap.id = 'qBox';
wrap.innerHTML = '<div class="box" role="dialog" aria-modal="true" aria-labelledby="qTitle"></div>';
const box = wrap.firstChild; document.body.appendChild(wrap);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[c]));

function render() {
  const n = total(), rk = rankOf(n), nx = nextRank(n);
  const who = S.explorer
    ? `<span class="av">${esc(S.explorer.avatar)}</span><div><b>${esc(S.explorer.nickname)}</b><small>${rk.icon} ${T(rk.name, rk.fr)} · ${n} ${T('finds', 'trouvailles')}</small></div>`
    : `<span class="av">${rk.icon}</span><div><b>${T(rk.name, rk.fr)}</b><small>${n} ${T('finds', 'trouvailles')}${nx ? ` · ${nx.n - n} ${T('more to', 'avant')} ${T(nx.name, nx.fr)}` : ''}</small></div>`;
  const tab = (k, label) => `<button type="button" data-a="tab" data-k="${k}" class="${S.tab === k ? 'on' : ''}">${label}</button>`;
  box.innerHTML = `<div class="top"><h3 id="qTitle">🗺️ ${T('Space Quests', 'Quêtes spatiales')}</h3><button type="button" class="snd" data-a="snd" title="${T('Voice and sounds on/off', 'Voix et sons oui/non')}">${soundOn() ? '🔊' : '🔇'}</button><button class="x" data-a="close" aria-label="${T('Close', 'Fermer')}">×</button></div>
    <div class="who">${who}${SUPABASE_URL ? `<button type="button" class="act ghost sp" data-a="tab" data-k="me" style="margin:0">${S.user ? (S.explorers.length > 1 ? '🔄 ' + T('Switch', 'Changer') : T('Profile', 'Profil')) : '🔑 ' + T('Log in', 'Connexion')}</button>` : ''}${S.user ? `<button type="button" class="act ghost" data-a="logout" style="margin:0 0 0 6px;min-height:0;padding:8px 12px" title="${T('Log out', 'Se déconnecter')}">🚪</button>` : ''}</div>
    <div class="tabs">${tab('quest', '🗺️ ' + T('Quest', 'Quête'))}${tab('badges', '🏅 ' + T('Badges', 'Badges'))}${SUPABASE_URL ? tab('me', (S.user ? '👤 ' : '🔑 ') + T('Profile', 'Profil')) : ''}</div>
    ${S.tab === 'quest' ? questHTML() : S.tab === 'badges' ? badgesHTML() : meHTML()}`;
}

function questHTML() {
  const w = viewWeek, q = quest(w), f = found(w), open = openWeeks();
  const items = q.items.map((it, i) => { const key = it[0], clue = clueOf(it);
    const done = f.has(i), can = playable(w, i), lvl = hintLvl(w, i);
    const extra = done ? `<em>✅ ${esc(placeName(key))}</em>` : lvl && can ? `<span class="h"${S.popKey === w + '-' + i ? ' data-pop' : ''}>💡 ${esc(hintText(key, lvl))}</span>` : '';
    const acts = done ? '' : !can ? `<span aria-label="Pro">🔒</span>` : `<div class="acts"><button type="button" data-a="sayclue" data-i="${i}" title="${T('Read out loud', 'Lire à voix haute')}">🔊</button>${hintBtn(w, i, lvl)}</div>`;
    return `<li class="${done ? 'done' : can ? '' : 'lock'}"><span class="n">${done ? '✓' : i + 1}</span><span class="t">${esc(clue)}${extra}</span>${acts}</li>`;
  }).join('');
  const pct = Math.round(f.size / size(w) * 100);
  const cta = pro() ? ((S.user || !SUPABASE_URL) ? '' : `<div class="cta">🔑 <b>${T('Log in to keep your badges safe', 'Connecte-toi pour garder tes badges')}</b><br>${T('A grown-up\'s email lets you play on any device and never lose your progress.', 'L\'e-mail d\'un adulte permet de jouer sur tous les appareils sans rien perdre.')}<br><button class="act" type="button" data-a="tab" data-k="me">${T('Log in', 'Connexion')}</button></div>`)
    : `<div class="cta">🔒 <b>${T(`Free explorers can try the first ${FREE_TRIES} finds.`, `Les explorateurs gratuits peuvent essayer les ${FREE_TRIES} premières trouvailles.`)}</b><br>${T('With Explorer Pro you unlock every treasure, every week, win badges, climb the ranks and save your progress on any device.', 'Avec Explorer Pro, tu débloques tous les trésors chaque semaine, tu gagnes des badges, tu montes en grade et tu gardes ta progression partout.')}<br>
      <a class="act" href="${KOFI}" target="_blank" rel="noopener">☕ ${T('Get Explorer Pro', 'Obtenir Explorer Pro')}</a> <button class="act ghost" type="button" data-a="code">${T('I have a code', 'J\'ai un code')}</button></div>`;
  return `<div class="wk"><button type="button" data-a="prev" ${w <= 1 ? 'disabled' : ''} aria-label="${T('Previous week', 'Semaine précédente')}">◀</button>
      <b>${q.icon} ${T('Week', 'Semaine')} ${w}: ${esc(T(q.title, q.fr))}</b>
      <button type="button" data-a="next" ${w >= lastWeek() ? 'disabled' : ''} aria-label="${T('Next week', 'Semaine suivante')}">▶</button></div>
    ${w > open ? `<div class="how">🔒 ${T('This quest opens on', 'Cette quête ouvre le')} ${opensOn(w).toLocaleDateString(fr() ? 'fr-FR' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}. ${T('Come back then!', 'Reviens à ce moment-là !')}</div>` : `
    <div class="bar"><i style="width:${pct}%"></i></div>
    <div class="sub">${f.size} / ${size(w)} ${T('found', 'trouvés')} · ${T('Badge', 'Badge')}: ${q.icon} ${esc(badgeOf(q))}${w < open ? ' · ' + T('catch-up week', 'semaine de rattrapage') : ''}</div>
    <div class="how">🔎 ${T('Read a clue, find the place, then look around it for the hidden ✨.', 'Lis un indice, trouve l\'endroit, puis cherche le ✨ caché autour.')}
      <div class="row" style="margin-top:2px"><button class="act ghost" type="button" data-a="howto" style="margin-top:6px;min-height:36px;padding:7px 14px">❓ ${T('How to play', 'Comment jouer')}</button>${tutUrl() ? `<a class="act ghost" href="${tutUrl()}" target="_blank" rel="noopener" style="margin-top:6px;min-height:36px;padding:7px 14px">▶ ${T('Watch the video', 'Voir la vidéo')}</a>` : ''}</div></div>
    <ol>${items}</ol>`}${cta}`;
}

function badgesHTML() {
  const n = total(), rk = rankOf(n);
  const wk = Array.from({ length: lastWeek() }, (_, i) => quest(i + 1)).map((q, i) => { const on = pro() && found(i + 1).size >= size(i + 1); return `<div class="bd ${on ? 'on' : 'off'}"><span class="i">${q.icon}</span><b>${esc(badgeOf(q))}</b><br>${T('Week', 'Semaine')} ${i + 1}${on ? ' ✅' : ''}</div>`; }).join('');
  const ms = MILESTONES.map(m => { const on = pro() && n >= m.n; return `<div class="bd ${on ? 'on' : 'off'}"><span class="i">${m.icon}</span><b>${esc(T(m.name, m.fr))}</b></div>`; }).join('');
  const rks = RANKS.map(r => `<div class="rk ${r === rk ? 'on' : n >= r.n ? '' : 'off'}"><span>${r.icon}</span><b>${esc(T(r.name, r.fr))}</b><small style="margin-left:auto;color:#9aa3cc">${r.n} ${T('finds', 'trouvailles')}</small></div>`).join('');
  return `${pro() ? '' : `<div class="cta" style="margin:0 0 12px">🏅 <b>${T('Badges and ranks are for Explorer Pro members.', 'Les badges et les grades sont pour les membres Explorer Pro.')}</b><br><a class="act" href="${KOFI}" target="_blank" rel="noopener">☕ ${T('Get Explorer Pro', 'Obtenir Explorer Pro')}</a></div>`}
    <h4 style="margin-top:0">${T('Quest badges', 'Badges des quêtes')}</h4><div class="badges">${wk}</div>
    <h4>${T('Discovery badges', 'Badges de découverte')}</h4><div class="badges">${ms}</div>
    <h4>${T('Ranks', 'Grades')}</h4><div class="ranks">${rks}</div>`;
}

function meHTML() {
  const m = S.msg ? `<div class="msg ${S.msgOk ? 'ok' : ''}">${esc(S.msg)}</div>` : '<div class="msg"></div>';
  if (!SUPABASE_URL) return `<div class="how">${T('Your finds, badges and ranks are saved in this browser.', 'Tes trouvailles, badges et grades sont gardés dans ce navigateur.')}</div>`;
  if (!S.user) {
    if (S.emailSent) return `<p>📬 ${T('We sent a code to', 'Nous avons envoyé un code à')} <b>${esc(S.emailSent)}</b>. ${T('Type it here:', 'Tape-le ici :')}</p>
      <input type="text" id="qOtp" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="123456">
      <div class="row"><button class="act" type="button" data-a="verify">✅ ${T('Log in', 'Se connecter')}</button><button class="act ghost" type="button" data-a="restart">${T('Use another email', 'Autre e-mail')}</button></div>${m}`;
    return `<p><b>${T('Grown-ups: log in', 'Adultes : connexion')}</b><br>${T('Type your email and your password. First time, or forgot your password? Leave the password empty and we email you a code. Each family account can have up to 4 explorers.', 'Tapez votre e-mail et votre mot de passe. Première fois, ou mot de passe oublié ? Laissez-le vide et nous vous envoyons un code par e-mail. Chaque compte famille peut avoir jusqu\'à 4 explorateurs.')}</p>
      <input type="email" id="qEmail" autocomplete="username email" value="${esc(S.lastEmail || '')}" placeholder="${T('grown-up@email.com', 'adulte@email.com')}">
      <input type="password" id="qPw" autocomplete="current-password" placeholder="${T('Password (if you set one)', 'Mot de passe (si vous en avez un)')}">
      <div class="row"><button class="act" type="button" data-a="pwlogin">🔑 ${T('Log in', 'Se connecter')}</button><button class="act ghost" type="button" data-a="send">📧 ${T('Email me a code', 'Recevoir un code')}</button></div>${m}
      <p class="note">${T('We only use the email to log you in. Children use a nickname, never their real name. Nothing is shown to other people.', 'L\'e-mail sert seulement à vous connecter. Les enfants utilisent un surnom, jamais leur vrai nom. Rien n\'est montré aux autres.')} <a href="privacy.html" target="_blank" style="color:#ffd27a">${T('Privacy', 'Confidentialité')}</a></p>`;
  }
  if (!S.memberPro) return `<p>👋 ${T('Logged in as', 'Connecté en tant que')} <b>${esc(S.user.email || '')}</b>.</p>
      <p>${T('To finish, type this month\'s Explorer Pro code (in your Ko-fi welcome message or the latest members\' post):', 'Pour finir, tapez le code Explorer Pro du mois (dans votre message de bienvenue Ko-fi ou le dernier message aux membres) :')}</p>
      <input type="text" id="qCode" autocomplete="off" placeholder="${T('This month\'s code', 'Code du mois')}" value="${esc(SS.pro?.code?.() || '')}">
      <div class="row"><button class="act" type="button" data-a="claim">⭐ ${T('Unlock my account', 'Débloquer mon compte')}</button><a class="act ghost" href="${KOFI}" target="_blank" rel="noopener">☕ ${T('Get Explorer Pro', 'Obtenir Explorer Pro')}</a></div>${m}
      <button class="act ghost" type="button" data-a="logout" style="margin-top:14px">${T('Log out', 'Se déconnecter')}</button>`;
  const exps = S.explorers.map(e => `<button type="button" data-a="pick" data-id="${e.id}" class="${S.explorer?.id === e.id ? 'on' : ''}"><span>${esc(e.avatar)}</span><b>${esc(e.nickname)}</b>${S.explorer?.id === e.id ? ' ✅' : ''}</button>`).join('');
  const add = S.explorers.length < 4 ? `<h4>${S.explorers.length ? T('Add an explorer', 'Ajouter un explorateur') : T('Make your explorer', 'Crée ton explorateur')}</h4>
      <input type="text" id="qNick" maxlength="16" placeholder="${T('Nickname (not your real name)', 'Surnom (pas ton vrai nom)')}">
      <div class="avs">${AVATARS.map((a, i) => `<button type="button" data-a="av" data-i="${i}" class="${(S.av ?? 0) === i ? 'on' : ''}">${a}</button>`).join('')}</div>
      <button class="act" type="button" data-a="add">➕ ${T('Create', 'Créer')}</button>` : '';
  const hasPw = !!S.user.user_metadata?.has_pw;
  const pw = `<h4>🔑 ${hasPw ? T('Change the password', 'Changer le mot de passe') : T('Set a password for next time', 'Choisir un mot de passe pour la prochaine fois')}</h4>
      <p class="note" style="margin-top:0">${hasPw ? T('✅ You can log in with your email and password.', '✅ Vous pouvez vous connecter avec votre e-mail et votre mot de passe.') : T('Then you can log in straight away, with no email code to wait for.', 'Vous pourrez alors vous connecter tout de suite, sans attendre de code par e-mail.')}</p>
      <div class="row"><input type="password" id="qNewPw" autocomplete="new-password" placeholder="${T('At least 8 characters', 'Au moins 8 caractères')}" style="flex:1;min-width:0;margin:0"><button class="act ghost" type="button" data-a="setpw" style="margin:0">${T('Save', 'Enregistrer')}</button></div>`;
  return `<p>👋 ${T('Family account', 'Compte famille')}: <b>${esc(S.user.email || '')}</b><br><small style="color:#9aa3cc">${T('You stay logged in on this browser until you press Log out. The installed app and other browsers or devices need their own log-in, once.', 'Vous restez connecté dans ce navigateur jusqu\'à « Se déconnecter ». L\'app installée et les autres navigateurs ou appareils demandent leur propre connexion, une fois.')}</small></p>
    ${S.explorers.length ? `<h4>${T('Who is exploring?', 'Qui explore ?')}</h4><div class="exps">${exps}</div>` : ''}${add}${m}${pw}
    <div class="row" style="margin-top:16px"><button class="act ghost" type="button" data-a="logout">${T('Log out', 'Se déconnecter')}</button><button class="act ghost" type="button" data-a="delete">🗑️ ${T('Delete our account', 'Supprimer notre compte')}</button></div>`;
}

const say = (msg, ok = false) => { S.msg = msg; S.msgOk = ok; render(); };
function open() { window.track?.('quests-open', 1); if (store.get('ms_q_how') !== '1') { store.set('ms_q_how', '1'); setTimeout(() => howTo(0), 300); } store.set('ms_q_seen', '1'); trackOff = false; S.msg = ''; viewWeek = Math.min(viewWeek, lastWeek()); render(); wrap.classList.add('on'); if (SUPABASE_URL && !S.sb && (pro() || hasSession())) connect(); }
function close() { wrap.classList.remove('on'); }

wrap.addEventListener('click', async e => {
  if (e.target === wrap) return close();
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a;
  if (a === 'close') close();
  else if (a === 'howto') howTo(0);
  else if (a === 'sayclue') playClip(clueId(viewWeek, +b.dataset.i));
  else if (a === 'snd') { stopClip(); store.set('ms_q_snd', soundOn() ? '0' : '1'); if (soundOn()) chime(); render(); }
  else if (a === 'tab') { S.tab = b.dataset.k; S.msg = ''; render(); }
  else if (a === 'prev') { viewWeek--; render(); }
  else if (a === 'next') { viewWeek++; render(); }
  else if (a === 'hint') { if (SS.coins && !SS.coins.spend(1, T('hint', 'indice'))) return; const k = viewWeek + '-' + b.dataset.i; S.hint[k] = Math.min(3, (S.hint[k] || 0) + 1); S.popKey = k; render(); popHint(); blip(); }
  else if (a === 'code') { close(); SS.pro?.open?.(); }
  else if (a === 'av') { S.av = +b.dataset.i; render(); }
  else if (a === 'send') sendCode();
  else if (a === 'pwlogin') pwLogin();
  else if (a === 'setpw') setPassword();
  else if (a === 'verify') verify();
  else if (a === 'restart') { S.emailSent = ''; store.del('ms_q_otp'); say(''); }
  else if (a === 'claim') claim($('qCode').value);
  else if (a === 'add') addExplorer();
  else if (a === 'pick') pickExplorer(S.explorers.find(x => x.id === b.dataset.id));
  else if (a === 'logout') { await S.sb?.auth.signOut(); resetAccount(); S.tab = 'me'; say(T('Logged out.', 'Déconnecté.'), true); }
  else if (a === 'delete') {
    if (!confirm(T('Delete this family account and all its explorers, badges and progress? This cannot be undone.', 'Supprimer ce compte famille et tous ses explorateurs, badges et progrès ? C\'est définitif.'))) return;
    const { error } = await S.sb.rpc('delete_me');
    if (error) return say(T('Sorry, that did not work. Please email us.', 'Désolé, cela n\'a pas marché. Écrivez-nous.'));
    for (const x of S.explorers) store.del('ms_q_' + x.id);
    await S.sb.auth.signOut(); resetAccount(); say(T('Your account has been deleted.', 'Votre compte a été supprimé.'), true);
  }
});
wrap.addEventListener('keydown', e => {
  if (e.key === 'Escape') { e.stopPropagation(); close(); }
  if (e.key === 'Enter') { const id = e.target.id; if (id === 'qEmail') ($('qPw')?.value ? pwLogin() : sendCode()); if (id === 'qPw') pwLogin(); if (id === 'qNewPw') setPassword(); if (id === 'qOtp') verify(); if (id === 'qCode') claim(e.target.value); if (id === 'qNick') addExplorer(); }
  e.stopPropagation();   // typing must not trigger the explorer's keyboard shortcuts
});

// ---------- Accounts (Supabase) ----------
const hasSession = () => { try { return Object.keys(localStorage).some(k => k.startsWith('sb-') && k.endsWith('-auth-token')); } catch { return false; } };
async function connect() {
  if (S.sb || !SUPABASE_URL) return;
  try {
    const { createClient } = await import('./supabase.js?v=2.119.2');
    S.sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
    const { data } = await S.sb.auth.getSession();
    if (data.session) await afterLogin(data.session.user);
    S.sb.auth.onAuthStateChange((ev, session) => { if (ev === 'SIGNED_OUT' && S.user) { resetAccount(); render(); label(); } else if (session?.user && !S.user) afterLogin(session.user).then(() => { render(); label(); }); });
  } catch { S.sb = null; }
  render();
}
function resetAccount() { S.user = null; S.memberPro = false; S.explorers = []; S.explorer = null; S.emailSent = ''; store.del('ms_explorer'); loadCache(); label(); }

async function sendCode() {
  const email = ($('qEmail')?.value || '').trim(); S.lastEmail = email; store.set('ms_q_email', email);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return say(T('Please type a valid email.', 'Tapez un e-mail valide.'));
  if (!S.sb) await connect(); if (!S.sb) return say(T('Could not connect. Please try again.', 'Connexion impossible. Réessayez.'));
  say(T('Sending...', 'Envoi...'), true);
  const { error } = await S.sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
  if (error) return say(error.status === 429 ? T('Too many codes asked for. Please wait a few minutes, or log in with your password.', 'Trop de codes demandés. Attendez quelques minutes, ou connectez-vous avec votre mot de passe.') : T('Could not send the email. Please try again.', 'L\'e-mail n\'est pas parti. Réessayez.'));
  S.emailSent = email; store.set('ms_q_otp', JSON.stringify({ e: email, t: Date.now() })); say('', true); setTimeout(() => $('qOtp')?.focus(), 50);
}
async function pwLogin() {
  const email = ($('qEmail')?.value || '').trim(), password = $('qPw')?.value || '';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return say(T('Please type a valid email.', 'Tapez un e-mail valide.'));
  S.lastEmail = email; store.set('ms_q_email', email);
  if (!password) return sendCode();   // no password: send a code instead
  if (!S.sb) await connect(); if (!S.sb) return say(T('Could not connect. Please try again.', 'Connexion impossible. Réessayez.'));
  say(T('Logging in...', 'Connexion...'), true);
  const { data, error } = await S.sb.auth.signInWithPassword({ email, password });
  if (error || !data.session) return say(T('Email or password not right. No password yet? Leave it empty and press “Email me a code”.', 'E-mail ou mot de passe incorrect. Pas encore de mot de passe ? Laissez-le vide et choisissez « Recevoir un code ».'));
  await afterLogin(data.session.user); S.msg = ''; render(); label();
}
async function setPassword() {
  const password = $('qNewPw')?.value || '';
  if (password.length < 8) return say(T('Choose at least 8 characters.', 'Choisissez au moins 8 caractères.'));
  const { data, error } = await S.sb.auth.updateUser({ password, data: { has_pw: true } });
  if (error) return say(/reauth|recent/i.test(error.message || '') ? T('For safety, log out, log in again with an email code, then set the password.', 'Par sécurité, déconnectez-vous, reconnectez-vous avec un code, puis choisissez le mot de passe.') : T('Could not save the password. Try a longer one.', 'Mot de passe non enregistré. Essayez-en un plus long.'));
  if (data?.user) S.user = data.user;
  say(T('Password saved! Next time, log in with your email and password.', 'Mot de passe enregistré ! La prochaine fois, connectez-vous avec votre e-mail et ce mot de passe.'), true);
}
async function verify() {
  const token = ($('qOtp')?.value || '').replace(/\D/g, '');
  if (token.length < 6) return say(T('Type the code from the email.', 'Tapez le code reçu par e-mail.'));
  if (!S.sb) await connect(); if (!S.sb) return say(T('Could not connect. Please try again.', 'Connexion impossible. Réessayez.'));
  say(T('Logging in...', 'Connexion...'), true);
  const { data, error } = await S.sb.auth.verifyOtp({ email: S.emailSent, token, type: 'email' });
  if (error || !data.session) return say(T('That code did not work. Check it, or send a new one.', 'Ce code ne marche pas. Vérifiez-le ou demandez-en un nouveau.'));
  S.emailSent = ''; store.del('ms_q_otp'); await afterLogin(data.session.user); S.msg = ''; render(); label();
}
async function afterLogin(user) {
  S.user = user; S.emailSent = ''; store.del('ms_q_otp');
  const { data: active } = await S.sb.rpc('is_pro');   // Pro is active only while the account has this month's code
  S.memberPro = !!active;
  if (!S.memberPro && SS.pro?.code?.()) await claim(SS.pro.code(), true);
  if (S.memberPro) { SS.pro?.grant?.(); await loadExplorers(); }
}
async function claim(code, quiet) {
  const { data, error } = await S.sb.rpc('claim_pro', { code: String(code || '') });
  if (error || !data) { if (!quiet) say(T('That code did not work. Use this month\'s code from Ko-fi.', 'Ce code ne marche pas. Utilisez le code du mois, sur Ko-fi.')); return; }
  S.memberPro = true; SS.pro?.grant?.(); await loadExplorers();
  if (!quiet) say(T('Account unlocked! Now make your explorer.', 'Compte débloqué ! Crée ton explorateur.'), true);
}
async function loadExplorers() {
  const { data } = await S.sb.from('explorers').select('id,nickname,avatar').order('created_at');
  S.explorers = data || [];
  const want = S.explorers.find(x => x.id === store.get('ms_explorer')) || (S.explorers.length === 1 ? S.explorers[0] : null);
  if (want) await pickExplorer(want, true);
}
async function addExplorer() {
  const nickname = ($('qNick')?.value || '').trim().slice(0, 16);
  if (!nickname) return say(T('Choose a nickname first.', 'Choisis d\'abord un surnom.'));
  const { data, error } = await S.sb.from('explorers').insert({ nickname, avatar: AVATARS[S.av ?? 0] }).select('id,nickname,avatar').single();
  if (error) return say(T('Could not create the explorer. A family can have up to 4.', 'Impossible de créer l\'explorateur. Une famille peut en avoir 4 au maximum.'));
  S.explorers.push(data); await pickExplorer(data); S.tab = 'quest'; say(T('Welcome aboard,', 'Bienvenue à bord,') + ' ' + data.nickname + '! 🚀', true);
}
async function pickExplorer(x, quiet) {
  if (!x) return;
  const guest = S.explorer ? null : store.json('ms_q_guest', {});   // finds made before logging in
  S.explorer = x; store.set('ms_explorer', x.id); loadCache();
  const { data } = await S.sb.from('quest_progress').select('week,found').eq('explorer_id', x.id);
  for (const r of data || []) for (const i of r.found) found(r.week).add(+i);
  if (guest && S.explorers.length === 1) { for (const w in guest) for (const i of guest[w]) found(w).add(+i); store.del('ms_q_guest'); }
  saveCache(); for (const w in S.prog) if (S.prog[w].size) pushWeek(+w);
  label();
  if (!quiet) render();
}
const pending = new Set(); let pushT = 0;
function pushWeek(w) {
  if (!S.sb || !S.explorer) return;
  pending.add(w); clearTimeout(pushT);
  pushT = setTimeout(async () => {
    const ws = [...pending]; pending.clear();
    const rows = ws.map(w => ({ explorer_id: S.explorer.id, week: w, found: [...found(w)].map(String), updated_at: new Date().toISOString() }));
    const { error } = await S.sb.from('quest_progress').upsert(rows);
    if (error) ws.forEach(w => pending.add(w));   // try again with the next find
  }, 800);
}

// ---------- Hidden treasures on the map ----------
const tr = document.createElement('button'); tr.id = 'qTreasure'; tr.type = 'button'; tr.textContent = '✨'; tr.setAttribute('aria-label', 'Treasure');
const hot = document.createElement('div'); hot.id = 'qHot';
hot.innerHTML = '<div class="c1"></div><div class="c2"><span class="astro"></span><span class="m"></span></div><div class="bt"><button type="button" class="y" data-a="show"></button><button type="button" data-a="list"></button></div>';
const arrow = document.createElement('div'); arrow.id = 'qArrow'; arrow.textContent = '➜'; arrow.setAttribute('aria-hidden', 'true');
const track = document.createElement('div'); track.id = 'qTrack';
const toast = document.createElement('div'); toast.id = 'qToast'; toast.setAttribute('role', 'status');
const win = document.createElement('div'); win.id = 'qWin';
document.body.append(tr, hot, arrow, track, toast, win);

const V = () => new SS.camera.position.constructor();
let hunt = null;   // { key, w, i, off, r, stable, last }
const seed = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 10000) / 10000; };

function target() {   // the unfound, playable item at the place in focus
  const key = SS.getFocus?.(); if (!key) return null;
  const tryWeek = w => { if (w < 1 || w > openWeeks()) return null; const q = quest(w); const i = q.items.findIndex(([k], i) => k === key && !found(w).has(i) && playable(w, i)); return i < 0 ? null : { key, w, i }; };
  return tryWeek(viewWeek) || tryWeek(openWeeks());
}
function bodyPos(key, v) { const b = SS.bodies?.[key]; if (!b?.obj) return null; b.obj.getWorldPosition(v); return b; }

const cPos = V(), tmp = V(), tmp2 = V(), P = V();
function tick() {
  requestAnimationFrame(tick);
  if (!SS.camera || document.hidden) return;
  const t = target();
  if (!t) { if (hunt) { hunt = null; tr.style.display = hot.style.display = arrow.style.display = 'none'; } return; }
  if (!hunt || hunt.key !== t.key || hunt.w !== t.w || hunt.i !== t.i) { hunt = { ...t, off: null, stable: 0, last: 0 }; tr.style.display = 'none'; }
  const b = bodyPos(t.key, cPos); if (!b) return;
  const cam = SS.camera.position, d = cam.distanceTo(cPos);
  if (!hunt.off) {   // wait until the flight has finished, then hide the treasure on the far side
    hunt.stable = Math.abs(d - hunt.last) < d * 0.002 ? hunt.stable + 1 : 0; hunt.last = d;
    if (hunt.stable < 40) return;
    const r = Math.max(b.radius || 0, d * 0.08);
    const n = tmp.copy(cam).sub(cPos).normalize();
    const up = Math.abs(n.y) > 0.9 ? tmp2.set(1, 0, 0) : tmp2.set(0, 1, 0);
    const side = V().crossVectors(n, up).normalize(), top = V().crossVectors(side, n).normalize();
    const s = seed(t.w + ':' + t.key), ang = (115 + s * 50) * Math.PI / 180, lift = (s - 0.5) * 0.8;
    const u = V().copy(n).multiplyScalar(Math.cos(ang)).addScaledVector(side, Math.sin(ang) * (s > 0.5 ? 1 : -1)).addScaledVector(top, lift).normalize();
    hunt.u = u; hunt.r = r; hunt.off = u.clone().multiplyScalar(r * 1.25); hunt.t0 = performance.now();
  }
  P.copy(cPos).add(hunt.off);
  const toCam = tmp.copy(cam).sub(cPos).normalize(), warm = toCam.dot(hunt.u);
  if (hunt.show) {   // "Show me": glide the camera round to the treasure's side
    hunt.show.k = Math.min(1, hunt.show.k + 0.025);
    const e = hunt.show.k < .5 ? 2 * hunt.show.k * hunt.show.k : 1 - Math.pow(-2 * hunt.show.k + 2, 2) / 2;
    const dirv = V().copy(hunt.show.from).lerp(hunt.show.to, e).normalize();
    cam.copy(cPos).addScaledVector(dirv, hunt.show.d); SS.controls?.update?.();
    if (hunt.show.k >= 1) hunt.show = null;
  }
  const clue = clueOf(quest(t.w).items[t.i]);
  const msg = warm > 0.55 ? '🔥 ' + T('Hot! Look for the sparkle ✨ and tap it!', 'Brûlant ! Cherche l\'étincelle ✨ et touche-la !')
    : warm > 0.05 ? '🌤️ ' + T('Warmer... keep turning!', 'Tu chauffes... continue de tourner !')
    : '❄️ ' + T('Cold: drag the screen to turn around', 'Froid : fais glisser l\'écran pour tourner');
  const c1 = `🔍 ${T('You found the right place!', 'Tu es au bon endroit !')} <b>${T('Clue', 'Indice')}:</b> ${esc(clue)}`;
  const secs = (performance.now() - hunt.t0) / 1000, canShow = secs > 40, canArrow = secs > 15;
  if (hot.dataset.c1 !== c1) { playClip('p_place'); hot.dataset.c1 = c1; hot.firstChild.innerHTML = c1; hot.querySelector('[data-a=list]').textContent = '🗺️ ' + T('All clues', 'Tous les indices'); }
  const sb = hot.querySelector('[data-a=show]'), sbt = canShow ? '🧭 ' + T('Show me', 'Montre-moi') : `🧭 ${T('Help in', 'Aide dans')} ${Math.ceil(40 - secs)}s`;
  if (sb.textContent !== sbt) { sb.textContent = sbt; sb.disabled = !canShow; sb.style.opacity = canShow ? 1 : .55; }
  const mood = warm > 0.55 ? 'hot' : warm > 0.05 ? 'warm' : 'cold';
  if (hot.dataset.mood !== mood) { hot.dataset.mood = mood; const as = hot.querySelector('.astro'); as.textContent = mood === 'hot' ? '🤩' : mood === 'warm' ? '🧑‍🚀' : '🥶'; as.className = 'astro ' + mood; if (mood === 'hot') { blip(); if (!hunt.saidHot) { hunt.saidHot = 1; playClip('p_hot'); } } }
  const mEl = hot.querySelector('.m'); if (mEl.textContent !== msg) mEl.textContent = msg;
  hot.style.display = 'block';
  // hidden behind the body?
  const dir = tmp2.copy(P).sub(cam), len2 = dir.lengthSq();
  const tt = Math.max(0, Math.min(1, V().copy(cPos).sub(cam).dot(dir) / len2));
  const closest = V().copy(cam).addScaledVector(dir, tt);
  const behind = tt < 0.98 && closest.distanceTo(cPos) < hunt.r * 0.97;
  const p = V().copy(P).project(SS.camera);
  const vis = !behind && warm > 0.05 && p.z < 1 && Math.abs(p.x) < 0.95 && Math.abs(p.y) < 0.95;
  if (vis) {
    const rect = SS.renderer.domElement.getBoundingClientRect();
    tr.style.left = (rect.left + (p.x + 1) / 2 * rect.width) + 'px';
    tr.style.top = (rect.top + (1 - p.y) / 2 * rect.height) + 'px';
  }
  tr.style.display = vis ? 'block' : 'none';
  // big arrow pointing to where the treasure hides, while it is not visible yet
  if (!vis && canArrow) {
    const rect = SS.renderer.domElement.getBoundingClientRect();
    const pc = V().copy(cPos).project(SS.camera);
    let dx = p.x - pc.x, dy = p.y - pc.y; if (p.z > 1) { dx = -dx; dy = -dy; }
    const ang2 = Math.atan2(-dy * rect.height, dx * rect.width), R = Math.min(rect.width, rect.height) * 0.28;
    const cx = rect.left + (pc.x + 1) / 2 * rect.width, cy = rect.top + (1 - pc.y) / 2 * rect.height;
    arrow.style.left = Math.max(40, Math.min(innerWidth - 40, cx + Math.cos(ang2) * R)) + 'px';
    arrow.style.top = Math.max(150, Math.min(innerHeight - 40, cy + Math.sin(ang2) * R)) + 'px';
    arrow.style.transform = `rotate(${ang2}rad)`; arrow.style.display = 'block';
  } else arrow.style.display = 'none';
}
hot.addEventListener('click', e => {
  const a = e.target.closest('[data-a]')?.dataset.a; if (!a || !hunt) return;
  if (a === 'list') { S.tab = 'quest'; open(); return; }
  if (a === 'show' && hunt.u && (performance.now() - hunt.t0) > 40000) {
    const c = V(); bodyPos(hunt.key, c); const from = V().copy(SS.camera.position).sub(c);
    const d = from.length(); from.normalize();
    const to = V().copy(hunt.u).multiplyScalar(0.8).addScaledVector(from, 0.2).normalize();
    hunt.show = { from, to, d, k: 0 };
  }
});

// ---------- Clue tracker at the bottom: the next clue, a hint and "fly there" ----------
let trackOff = false;
function nextItem() {
  const w = openWeeks(), q = quest(w), f = found(w);
  const i = q.items.findIndex((_, i) => !f.has(i) && playable(w, i));
  return { w, q, f, i };
}
// who is playing, in the clue bar: tap to switch explorer, log in or log out
const who = () => SUPABASE_URL ? (S.user && S.explorer?.nickname ? `<button type="button" data-a="me" title="${T('Switch explorer or log out', 'Changer d\'explorateur ou se déconnecter')}">${esc(S.explorer.avatar)} ${esc(S.explorer.nickname)}</button>`
  : S.user ? `<button type="button" data-a="me">👤</button>` : `<button type="button" data-a="me" title="${T('Log in to keep your badges', 'Connecte-toi pour garder tes badges')}">🔑</button>`) : '';
function updTrack() {
  const seen = store.get('ms_q_seen') === '1';
  const show = seen && !trackOff && !hunt && !wrap.classList.contains('on') && !$('pcBar') && SS.camera;
  if (!show) { track.style.display = 'none'; return; }
  const { w, q, f, i } = nextItem();
  let html;
  if (i < 0 && f.size >= size(w)) { track.style.display = 'none'; return; }   // week done: nothing floats over the map; the quests stay in 🎮 Play
  if (false) html = `<div class="r"><span class="tx">🏆 <b>${T('Week', 'Semaine')} ${w}</b> ${T('complete! A new quest opens on Monday.', 'terminée ! Nouvelle quête lundi.')}</span><span class="bt"><button type="button" data-a="list">🏅 ${T('Badges', 'Badges')}</button>${who()}<button type="button" class="x" data-a="hide" aria-label="${T('Hide', 'Masquer')}">×</button></span></div>`;
  else if (i < 0) html = `<div class="r"><span class="tx">🔒 ${T(`You found the free treasures! ${size(w) - FREE_TRIES} more are waiting with Explorer Pro.`, `Tu as trouvé les trésors gratuits ! ${size(w) - FREE_TRIES} autres t'attendent avec Explorer Pro.`)}</span><span class="bt"><button type="button" class="y" data-a="kofi">☕ Pro</button>${who()}<button type="button" class="x" data-a="hide" aria-label="${T('Hide', 'Masquer')}">×</button></span></div>`;
  else {
    const key = q.items[i][0], clue = clueOf(q.items[i]), lvl = hintLvl(w, i);
    html = `<div class="r"><span class="tx">${q.icon} <b>${T('Week', 'Semaine')} ${w} · ${f.size}/${size(w)}</b> · ${T('Next clue', 'Indice suivant')}: ${esc(clue)}${lvl ? ` <em${S.popKey === w + '-' + i ? ' data-pop' : ''}>💡 ${esc(hintText(key, lvl))}</em>` : ''}</span>
      <span class="bt"><button type="button" data-a="say" data-i="${i}" title="${T('Read the clue out loud', 'Lire l\'indice à voix haute')}">🔊</button>${hintBtn(w, i, lvl)}<button type="button" data-a="list" title="${T('All clues', 'Tous les indices')}">🗺️</button>${who()}<button type="button" class="x" data-a="hide" aria-label="${T('Hide', 'Masquer')}">×</button></span></div>
      <form class="gs" data-w="${w}" data-i="${i}"><input id="qGuess" type="text" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="go" placeholder="🔍 ${T('Type your answer...', 'Tape ta réponse...')}" aria-label="${T('Your answer', 'Ta réponse')}">${SR ? `<button type="button" class="mic" data-a="mic" title="${T('Say your answer', 'Dis ta réponse')}" aria-label="${T('Say your answer', 'Dis ta réponse')}">🎤</button>` : ''}<button type="submit" class="y">${T('Go', 'Go')}</button></form>${S.gmsg ? `<div class="gm ${S.gmsg.ok ? 'ok' : ''}">${esc(S.gmsg.text)}</div>` : ''}`;
  }
  if (track.dataset.h !== html) { const gi = $('qGuess'), keep = gi?.value || '', had = document.activeElement === gi; track.dataset.h = html; track.innerHTML = html; const ng = $('qGuess'); if (ng && keep) ng.value = keep; if (ng && had) ng.focus(); if (track.dataset.n && +track.dataset.n < f.size) { track.classList.remove('jump'); void track.offsetWidth; track.classList.add('jump'); } track.dataset.n = f.size; }
  track.style.display = 'block';
}
track.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a;
  if (a === 'hide') { trackOff = true; updTrack(); }
  else if (a === 'list') { S.tab = 'quest'; open(); }
  else if (a === 'me') { S.tab = 'me'; open(); }
  else if (a === 'kofi') window.open(KOFI, '_blank', 'noopener');
  else if (a === 'say') playClip(clueId(openWeeks(), +b.dataset.i));
  else if (a === 'mic') listen();
  else if (a === 'hint') { if (SS.coins && !SS.coins.spend(1, T('hint', 'indice'))) return; const k = openWeeks() + '-' + b.dataset.i; S.hint[k] = Math.min(3, (S.hint[k] || 0) + 1); S.popKey = k; updTrack(); popHint(track); blip(); }
});
// ---------- Type your answer: right → fly there to look for the ✨; wrong → try again ----------
const norm = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
function names(key) {
  const out = new Set(), add = x => { const n = norm(x); if (n) { out.add(n); out.add(n.replace(/^(the|la|le|les|l) /, '')); } };
  const full = placeName(key); add(full.replace(/\(.*?\)/g, '')); add(key.replace(/^[A-Z0-9]+_/, '').replace(/([a-z])([A-Z0-9])/g, '$1 $2')); add(NAMES[key]);
  return [...out].filter(Boolean);
}
function isAnswer(guess, key) {
  const g = norm(guess); if (g.length < 2) return false;
  return names(key).some(n => n === g || (g.length >= 4 && (` ${n} `.includes(` ${g} `) || ` ${g} `.includes(` ${n} `))));
}
function otherPlace(guess) {   // which place did they mean? (for a friendly "that's X" message)
  const g = norm(guess); if (g.length < 2) return '';
  const opt = [...((SS.focusSel || $('focus'))?.options || [])].find(o => { const n = norm(o.textContent.replace(/\(.*?\)/g, '')); return n === g || (g.length >= 4 && n.startsWith(g)); });
  return opt ? opt.textContent.replace(/^[^\p{L}\d]+/u, '').trim() : '';
}
track.addEventListener('submit', e => {
  e.preventDefault();
  const fm = e.target, w = +fm.dataset.w, i = +fm.dataset.i, inp = $('qGuess'), guess = inp.value.trim(); if (!guess) return;
  const key = quest(w).items[i][0];
  if (isAnswer(guess, key)) {
    S.gmsg = { ok: true, text: `✅ ${T('Yes! It\'s', 'Oui ! C\'est')} ${placeName(key)}${T('!', ' !')} ${T('Flying there... now look around for the ✨', 'On y va... cherche le ✨ tout autour')}` };
    const r = inp.getBoundingClientRect(); burst(r.left + r.width / 2, r.top, quest(w).icon); chime(); inp.blur();
    playClip('p_yes', 450);
    track.dataset.h = ''; updTrack();
    setTimeout(() => { S.gmsg = null; SS.flyTo(key); }, 900);
  } else {
    const other = otherPlace(guess);
    S.gmsg = { ok: false, text: other ? `❌ ${other}? ${T('Not this clue. Try again!', 'Pas pour cet indice. Essaie encore !')}` : `🤔 ${T('Hmm, I don\'t know that place. Check the spelling, or tap 💡.', 'Hmm, je ne connais pas cet endroit. Vérifie l\'orthographe, ou touche 💡.')}` };
    if (soundOn()) { tone(220, 0, .18, .08, 'square'); tone(196, .12, .25, .08, 'square'); }
    playClip(other ? 'p_no' : 'p_unknown', 350);
    inp.value = ''; track.dataset.h = ''; updTrack(); const ng = $('qGuess'); ng?.focus();
    track.classList.remove('shake'); void track.offsetWidth; track.classList.add('shake');
  }
});
track.addEventListener('keydown', e => e.stopPropagation());   // typing must not trigger the explorer's keyboard shortcuts
setInterval(updTrack, 700);

tr.addEventListener('click', () => {
  if (!hunt) return;
  const { w, i, key } = hunt, q = quest(w);
  found(w).add(i); saveCache(); pushWeek(w); window.track?.('quest-treasure-found'); SS.coins?.add(2, T('treasure found!', 'trésor trouvé !')); SS.pg?.add(20);
  const tb = tr.getBoundingClientRect(); burst(tb.left + tb.width / 2, tb.top + tb.height / 2, q.icon);
  hunt = null; tr.style.display = hot.style.display = arrow.style.display = 'none';
  const n = found(w).size, all = total();
  const before = rankOf(all - 1), after = rankOf(all);
  if (pro() && n >= size(w)) return celebrate(q.icon, T('Quest complete!', 'Quête terminée !'), `${T('You won the badge', 'Tu as gagné le badge')} <b>${esc(badgeOf(q))}</b>. ${T('A new quest opens every Monday!', 'Une nouvelle quête ouvre chaque lundi !')}`, 'p_quest');
  if (pro() && after !== before) return celebrate(after.icon, T('New rank!', 'Nouveau grade !'), `${T('You are now a', 'Tu es maintenant')} <b>${esc(T(after.name, after.fr))}</b>!`, 'p_rank');
  const ms = pro() && MILESTONES.find(m => m.n === all);
  if (ms) return celebrate(ms.icon, T('New badge!', 'Nouveau badge !'), `<b>${esc(T(ms.name, ms.fr))}</b>`, 'p_badge');
  const freeDone = !pro() && w === openWeeks() && [...Array(FREE_TRIES).keys()].every(k => found(w).has(k));
  toast.innerHTML = `✨ ${T('You found it!', 'Trouvé !')} <b>${esc(placeName(key))}</b> · ${n}/${size(w)}` +
    (freeDone ? `<br>${T(`You found all the free treasures! Get Explorer Pro to find the other ${size(w) - FREE_TRIES} and win the badge.`, `Tu as trouvé tous les trésors gratuits ! Prends Explorer Pro pour trouver les ${size(w) - FREE_TRIES} autres et gagner le badge.`)}<br><button type="button" data-a="kofi">☕ Explorer Pro</button>` : '') +
    `<br><button type="button" data-a="next">🗺️ ${T('Next clue', 'Indice suivant')}</button> <button type="button" data-a="share" data-w="${w}">📣 ${T('Share', 'Partager')}</button>`;
  chime(); playClip('p_found', 400); toast.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => { toast.style.display = 'none'; }, freeDone ? 12000 : 5000);
});
toast.addEventListener('click', e => {
  const a = e.target.dataset?.a; if (!a) return;
  toast.style.display = 'none';
  if (a === 'share') { const w = +e.target.dataset.w, q = quest(w), n = found(w).size, sz = size(w), grid = [...Array(sz).keys()].map(k => found(w).has(k) ? '🟨' : '⬛').join('');
    SS.shareCard?.({ emoji: q.icon, title: `${T('Space Quest', 'Quête spatiale')} · ${T('Week', 'Semaine')} ${w}`, big: `${n}/${sz}`, grid, line: T('treasures found on the real space map. Can you find them?', 'trésors trouvés sur la vraie carte de l\'espace. Tu les trouves ?'),
      url: `${location.origin}${location.pathname}?open=quests&ref=share-quest${fr() ? '&lang=fr' : ''}`, text: `🗺️ ${T('Space Quest', 'Quête spatiale')} · ${T('Week', 'Semaine')} ${w} · ${n}/${sz}\n${grid}\n${T('Can you find them?', 'Tu les trouves ?')}`, ev: 'quest' }); return; }
  if (a === 'kofi') window.open(KOFI, '_blank', 'noopener'); else { S.tab = 'quest'; open(); }
});
// ---------- Little celebrations: a burst of stars, short sounds (made in the browser, no files) ----------
function burst(x, y, icon) {
  const bits = ['⭐', '✨', '🪐', '🌟', '💫', icon || '🚀'];
  for (let k = 0; k < 22; k++) {
    const c = document.createElement('span'); c.className = 'qBurst'; c.textContent = bits[k % bits.length];
    const a = Math.random() * Math.PI * 2, d = 90 + Math.random() * 150;
    c.style.setProperty('--x0', (x - 13) + 'px'); c.style.setProperty('--y0', (y - 16) + 'px');
    c.style.setProperty('--x1', (x - 13 + Math.cos(a) * d) + 'px'); c.style.setProperty('--y1', (y - 16 + Math.sin(a) * d + 40) + 'px');
    c.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg'); c.style.animationDelay = Math.random() * 0.12 + 's';
    document.body.appendChild(c); setTimeout(() => c.remove(), 1400);
  }
}
const soundOn = () => store.get('ms_q_snd') !== '0';
let actx = null;
function tone(freq, at, len, vol = 0.12, type = 'sine') {
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain(), t0 = actx.currentTime + at;
    o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
    o.connect(g).connect(actx.destination); o.start(t0); o.stop(t0 + len + 0.05);
  } catch { }
}
const chime = () => { if (!soundOn()) return; tone(880, 0, .35); tone(1318.5, .11, .5); };
const blip = () => { if (!soundOn()) return; tone(1046.5, 0, .18, .07, 'triangle'); };
// ---------- Talking: recorded voice clips (natural narration, EN and FR), never a computer voice ----------
// Clips live in docs/voice/en/ and docs/voice/fr/ (made with Ming TTS). If a clip is missing, the game just stays quiet.
let clipNow = null;
const pad2 = n => String(n).padStart(2, '0');
const clueId = (w, i) => { const q = quest(w); return `c${pad2(q._t + 1)}_${pad2(q._o + i)}`; };   // Ming's clue recordings: theme + clue number
function stopClip() { try { clipNow?.pause(); } catch { } clipNow = null; }
function playClip(id, delay = 0) {
  if (!soundOn() || !id) return;
  const go = () => { stopClip(); const a = new Audio(`voice/${fr() ? 'fr' : 'en'}/${id}.m4a?v=1`); clipNow = a; a.play().catch(() => { }); };
  delay ? setTimeout(go, delay) : go();
}
// ---------- Listening: say your answer (the browser's speech recognition, if it has one) ----------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let listening = null;
function listen() {
  if (!SR) return;
  if (listening) { try { listening.stop(); } catch { } return; }
  stopClip();
  const r = new SR(); listening = r; r.lang = fr() ? 'fr-FR' : 'en-GB'; r.interimResults = false; r.maxAlternatives = 5;
  const mic = track.querySelector('.mic'); mic?.classList.add('on');
  S.gmsg = { ok: true, text: '🎤 ' + T('Listening... say the name!', 'J\'écoute... dis le nom !') }; track.dataset.h = ''; updTrack();
  r.onresult = e => {
    const alts = [...e.results[0]].map(a => a.transcript.trim());
    const fm = track.querySelector('form.gs'); if (!fm) return;
    const key = quest(+fm.dataset.w).items[+fm.dataset.i][0];
    const pick = alts.find(a => isAnswer(a, key)) || alts[0] || '';
    S.gmsg = null; track.dataset.h = ''; updTrack();
    const inp = $('qGuess'); if (inp) { inp.value = pick; track.querySelector('form.gs')?.requestSubmit(); }
  };
  r.onerror = e => { S.gmsg = { ok: false, text: e.error === 'not-allowed' || e.error === 'service-not-allowed' ? T('The microphone is blocked. You can type your answer instead.', 'Le micro est bloqué. Tu peux taper ta réponse.') : T('I didn\'t hear you. Tap 🎤 and try again!', 'Je n\'ai pas entendu. Touche 🎤 et réessaie !') }; track.dataset.h = ''; updTrack(); };
  r.onend = () => { listening = null; track.querySelector('.mic')?.classList.remove('on'); if (S.gmsg?.text?.startsWith('🎤')) { S.gmsg = null; track.dataset.h = ''; updTrack(); } };
  try { r.start(); } catch { listening = null; }
}

const fanfare = () => { if (!soundOn()) return; [523.25, 659.25, 783.99, 1046.5].forEach((f, k) => tone(f, k * .13, k === 3 ? .9 : .3, .11, 'triangle')); };
function popHint(root = box) { const el = root.querySelector('[data-pop]'); if (!el) return; el.classList.add('qPop'); const r = el.getBoundingClientRect(); if (r.width) burstSmall(r.left + 12, r.top + r.height / 2); }
function burstSmall(x, y) {
  for (let k = 0; k < 8; k++) { const c = document.createElement('span'); c.className = 'qBurst'; c.textContent = k % 2 ? '✨' : '💡'; c.style.fontSize = '16px';
    const a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 40;
    c.style.setProperty('--x0', x + 'px'); c.style.setProperty('--y0', (y - 10) + 'px'); c.style.setProperty('--x1', (x + Math.cos(a) * d) + 'px'); c.style.setProperty('--y1', (y - 10 + Math.sin(a) * d) + 'px'); c.style.setProperty('--r', '0deg');
    document.body.appendChild(c); setTimeout(() => c.remove(), 1300); }
}

function celebrate(icon, title, text, clip) {
  win.innerHTML = `<div class="c" role="dialog" aria-modal="true"><span class="big">${icon}</span><h3>${title}</h3><p>${text}</p><button type="button">🎉 ${T('Brilliant!', 'Génial !')}</button></div>`;
  win.classList.add('on'); fanfare(); playClip(clip, 900);
  const bits = ['⭐', '✨', '🪐', '🚀', '🌟', icon];
  for (let k = 0; k < 28; k++) { const c = document.createElement('span'); c.className = 'qConf'; c.textContent = bits[k % bits.length]; c.style.left = Math.random() * 100 + 'vw'; c.style.top = '-30px'; c.style.animationDelay = Math.random() * 0.8 + 's'; document.body.appendChild(c); setTimeout(() => c.remove(), 3200); }
}
win.addEventListener('click', e => { if (e.target === win || e.target.tagName === 'BUTTON') { win.classList.remove('on'); S.tab = 'badges'; open(); } });

// ---------- "How to play": 5 animated picture slides ----------
const how = document.createElement('div'); how.id = 'qHow'; document.body.appendChild(how);
const HOW = [
  ['🗺️📜', 'Read the clue', 'Lis l\'indice', 'Every week there are 5 clues. Each one describes a place in space: a planet, a moon, a star...', 'Chaque semaine il y a 5 indices. Chacun décrit un endroit de l\'espace : une planète, une lune, une étoile...'],
  ['🔭🔍🪐', 'Find the place', 'Trouve l\'endroit', 'Open 🔭 Explore and type a name in the search box, or browse the lists. Each treasure you find gives 2 🪙 Galaxy coins. Stuck? A 💡 hint costs 1 🪙: first a letter, then more.', 'Ouvre 🔭 Explorer et tape un nom dans la recherche, ou parcours les listes. Chaque trésor trouvé rapporte 2 🪙 pièces galactiques. Bloqué ? Un indice 💡 coûte 1 🪙 : d\'abord une lettre, puis plus.'],
  ['🥶🧑‍🚀🤩', 'Look around', 'Regarde tout autour', 'At the right place, the treasure hides on the far side. Drag the screen to turn around. Cold 🥶, warmer 🧑‍🚀, hot 🤩!', 'Au bon endroit, le trésor se cache de l\'autre côté. Fais glisser l\'écran pour tourner. Froid 🥶, tu chauffes 🧑‍🚀, brûlant 🤩 !'],
  ['✨👆🎉', 'Tap the treasure', 'Touche le trésor', 'When you see the sparkle ✨, tap it to collect it. Each find counts towards your rank: from Space Cadet to Cosmic Admiral!', 'Quand tu vois l\'étincelle ✨, touche-la pour la ramasser. Chaque trouvaille te fait monter en grade, de Cadet à Amiral cosmique !'],
  ['🏅📅🚀', 'Win badges every week', 'Gagne des badges chaque semaine', 'Find all 5 to win the week\'s badge. A brand-new quest opens every Monday, and older quests stay open to catch up.', 'Trouve les 5 pour gagner le badge de la semaine. Une nouvelle quête ouvre chaque lundi, et les anciennes restent ouvertes.'],
];
let howI = 0;
function howTo(i) {
  howI = i; const [pic, en, frT, ten, tfr] = HOW[i];
  how.innerHTML = `<div class="c" role="dialog" aria-modal="true" aria-label="${T('How to play', 'Comment jouer')}">
    <div class="pic">${(Intl.Segmenter ? [...new Intl.Segmenter().segment(pic)].map(x => x.segment) : [pic]).map(x => `<span>${x}</span>`).join('')}</div>
    <div class="step">${T('STEP', 'ÉTAPE')} ${i + 1} / ${HOW.length}</div><h3>${T(en, frT)}</h3><p>${T(ten, tfr)}</p>
    <div class="dots">${HOW.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>
    ${i === HOW.length - 1 && tutUrl() ? `<p style="margin:-4px 0 12px"><a href="${tutUrl()}" target="_blank" rel="noopener" style="color:#ff6b6b;font-weight:700;text-decoration:none">▶ ${T('Watch the video on YouTube', 'Voir la vidéo sur YouTube')}</a></p>` : ''}
    <div class="nav">${i ? `<button type="button" class="bk" data-h="back">‹ ${T('Back', 'Retour')}</button>` : `<button type="button" class="bk" data-h="skip">${T('Skip', 'Passer')}</button>`}
    <button type="button" class="nx" data-h="next">${i < HOW.length - 1 ? T('Next', 'Suivant') + ' ›' : '🚀 ' + T("Let's go!", 'C\'est parti !')}</button></div></div>`;
  how.classList.add('on'); blip(); playClip('how' + (i + 1), 250);
}
how.addEventListener('click', e => {
  const h = e.target.dataset?.h; if (!h && e.target !== how) return;
  if (h === 'next' && howI < HOW.length - 1) return howTo(howI + 1);
  if (h === 'back') return howTo(howI - 1);
  how.classList.remove('on'); if (h === 'next') { const r = how.getBoundingClientRect(); burst(innerWidth / 2, innerHeight / 2, '🚀'); chime(); }
});

// ---------- Button next to "My views" ----------
var btn = document.createElement('button'); btn.type = 'button'; btn.id = 'questBtn';
function label() { if (!btn) return; const x = S.explorer?.nickname ? S.explorer : null; btn.textContent = `🗺️ ${T('Quests', 'Quêtes')}${x ? ' · ' + x.avatar + ' ' + x.nickname : ''}`; updTrack?.(); SS.redrawTabs?.(); }
label(); btn.onclick = open;
($('viewsBtn') || $('photoBtn') || $('factBtn'))?.after(btn);

{ const prev = SS.setLang; if (prev) SS.setLang = (...a) => { const r = prev(...a); label(); if (wrap.classList.contains('on')) render(); return r; }; }

// ---------- Start ----------
{ const id = store.get('ms_explorer'); if (id) S.explorer = { id, nickname: '', avatar: '🧑‍🚀' }; }
loadCache();
if (S.explorer && !SUPABASE_URL) { S.explorer = null; loadCache(); }
S.lastEmail = store.get('ms_q_email') || '';
if (SUPABASE_URL && hasSession()) connect();
else if (SUPABASE_URL) {   // a code was emailed less than an hour ago: come back straight to "type the code"
  const p = store.json('ms_q_otp', null);
  if (p?.e && Date.now() - p.t < 3600e3) { S.emailSent = p.e; S.tab = 'me'; setTimeout(() => { if (!S.user) open(); }, 600); } else store.del('ms_q_otp');
}
requestAnimationFrame(tick);
SS.quests = { open, me: () => (S.user && S.explorer?.nickname ? S.explorer : null) };

// The "How to play" Short maker, only for the channel owner: open the explorer with ?tutorial
{ const tut = new URLSearchParams(location.search).get('tutorial');
  if (tut === 'jupiter') import('./jupitertour.js?v=1').catch(e => console.warn('jupiter tour', e));   // the "What's inside Jupiter?" Short
  else if (tut === 'zoom') import('./zoomtour.js?v=1').catch(e => console.warn('zoom tour', e));   // the "how to travel through space" Short
  else if (tut !== null) import('./tutorial.js?v=2').catch(() => {}); }
