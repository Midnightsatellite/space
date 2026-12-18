// =====================================================================
// 🪙 Galaxy coins / Pièces galactiques
// One wallet for every game: earn them by playing (daily reward, levels, records),
// spend them on extra moves, boosters, hints and "keep going".
// Packs are sold on the Ko-fi Shop. After paying, the buyer types the email used on Ko-fi,
// gets a code by email (Supabase), and the coins land in the wallet.
//   Setup: see coins-setup.md (Supabase table + function, Ko-fi webhook, shop links below).
// =====================================================================
const SS = window.SS;
const $ = id => document.getElementById(id);
const fr = () => SS.lang === 'fr';
const T = (en, f) => (fr() ? f : en);
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };

// ---------- ✏️ Settings ----------
// Paste each Ko-fi Shop item link here once it exists (e.g. 'https://ko-fi.com/s/abc123'). Empty = "coming soon".
// stripe: paste each Stripe Payment Link here (e.g. 'https://buy.stripe.com/abc123'). When set, the pack is paid in one tap
// with Apple Pay / Google Pay / card and the coins arrive by themselves. Empty = the Ko-fi Shop link (url) is used instead.
const PACKS = [
  { coins: 10, price: '£0.99', url: 'https://ko-fi.com/s/e42d9d46ab', stripe: 'https://buy.stripe.com/6oU6oGcEXe3v8ejefpfEk00' },
  { coins: 50, price: '£3.99', url: 'https://ko-fi.com/s/b8ea56e93f', stripe: 'https://buy.stripe.com/4gM4gy7kD0cF8ejfjtfEk01', tag: ['Popular', 'Populaire'] },
  { coins: 150, price: '£8.99', url: 'https://ko-fi.com/s/5b99b4cfc7', stripe: 'https://buy.stripe.com/aFadR8fR94sV2TZgnxfEk02', tag: ['Best value', 'Meilleure offre'] },
];
const SUPABASE_URL = 'https://ymsrxdfpnuoarbyoxdxk.supabase.co';
const SUPABASE_KEY = 'sb_publishable_dCV9BVGvho_oNd5TqeNRag_PZ7M94Wz';   // publishable key: safe to be public
const START = 10;   // coins given the first time

// ---------- Wallet ----------
const KEY = 'ms_coins';
if (store.get(KEY) == null) store.set(KEY, String(START));
const get = () => Math.max(0, parseInt(store.get(KEY) || '0', 10) || 0);
const setBal = n => { store.set(KEY, String(Math.max(0, Math.round(n)))); dispatchEvent(new CustomEvent('coins', { detail: get() })); };
function add(n, why) { if (!(n > 0)) return; setBal(get() + n); pop(`+${n} 🪙${why ? ' · ' + why : ''}`); }
// spend: true if paid. If the wallet is short, the shop opens and nothing is taken.
function spend(n, what) { if (get() >= n) { setBal(get() - n); pop(`−${n} 🪙${what ? ' · ' + what : ''}`); return true; } open(n); return false; }

// ---------- Look ----------
const css = document.createElement('style');
css.textContent = `
#coinShop{position:fixed;inset:0;z-index:4200;display:none;align-items:center;justify-content:center;background:rgba(5,7,26,.85);padding:14px;font-family:'Space Grotesk',system-ui,sans-serif;color:#fff}
#coinShop.on{display:flex}
#coinShop .box{width:100%;max-width:380px;max-height:100%;overflow:auto;border-radius:22px;background:radial-gradient(ellipse at 30% 0%,#3b2a7a,#0b1030 70%);border:1px solid rgba(255,214,107,.45);padding:18px 16px calc(18px + env(safe-area-inset-bottom));position:relative;text-align:center}
#coinShop .x{position:absolute;top:10px;right:10px;width:38px;height:38px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;font-size:17px;cursor:pointer}
#coinShop h3{margin:4px 30px 2px;font-size:24px;color:#ffe08a}
#coinShop .bal{font-size:34px;font-weight:700;margin:6px 0}
#coinShop .use{font-size:13px;color:#c9d0f5;margin:0 0 12px;line-height:1.4}
#coinShop .need{background:rgba(255,138,101,.18);border:1px solid #ff8a65;border-radius:12px;padding:8px;margin:0 0 12px;font-size:14px}
#coinShop .pk{display:flex;align-items:center;gap:10px;background:#ffe9c2;color:#1a1530;border-radius:16px;padding:8px 8px 8px 12px;margin:8px 0;position:relative}
#coinShop .pk .n{font-size:26px;font-weight:800;flex:1;text-align:left}
#coinShop .pk button{font:800 18px 'Space Grotesk',sans-serif;border:0;border-radius:12px;background:#33b84a;color:#fff;padding:12px 16px;min-width:110px;cursor:pointer}
#coinShop .pk button[disabled]{background:#9aa;font-size:13px}
#coinShop .pk .tag{position:absolute;top:-8px;right:12px;background:#ff7ab6;color:#fff;font-size:11px;font-weight:700;border-radius:999px;padding:2px 8px}
#coinShop .or{margin:12px 0 6px;color:#ffe08a;font-weight:700}
#coinShop .free{font-size:13px;color:#c9d0f5;line-height:1.5;text-align:left;background:rgba(255,255,255,.06);border-radius:12px;padding:10px 12px}
#coinShop .gzB{font:700 15px 'Space Grotesk',system-ui,sans-serif;padding:10px 16px;border-radius:999px;border:0;background:#ffd66b;color:#1a1530;cursor:pointer;margin:6px 4px}
#coinShop .gzB.ghost{background:rgba(255,255,255,.12);color:#fff}
#coinShop input{width:100%;box-sizing:border-box;font-size:16px;padding:11px 12px;border-radius:12px;border:1px solid #ffe08a;background:#0b1030;color:#fff;margin:6px 0;text-align:center}
#coinShop .small{font-size:12px;color:#aab3e0;margin-top:10px;line-height:1.4}
#coinShop .err{color:#ff8a65;font-size:14px;min-height:1.2em}
#coinPop{position:fixed;left:50%;top:calc(14px + env(safe-area-inset-top));transform:translateX(-50%);z-index:4300;background:#ffd66b;color:#1a1530;font:800 15px 'Space Grotesk',sans-serif;padding:8px 14px;border-radius:999px;box-shadow:0 6px 20px rgba(0,0,0,.4);display:none;pointer-events:none}
.eChip{margin-right:6px;background:rgba(124,247,255,.15)!important;color:#7cf7ff!important}
.coinChip{font:700 14px 'Space Grotesk',sans-serif;border-radius:999px;border:1px solid #ffd66b;background:rgba(255,214,107,.18);color:#ffe08a;padding:7px 12px;cursor:pointer;white-space:nowrap}
`;
document.head.append(css);

// Every 🪙 on the page becomes a shiny gold coin (the 🪙 emoji looks silver on iPhone)
const gcCss = document.createElement('style');
gcCss.textContent = `.gcoin{display:inline-block;width:1.05em;height:1.05em;border-radius:50%;vertical-align:-.17em;margin:0 .06em;position:relative;background:radial-gradient(circle at 34% 28%,#fff8d2 0,#ffd84a 38%,#f0a812 72%,#c47f06 100%);box-shadow:inset 0 0 0 .08em #b5730a,0 .05em .12em rgba(0,0,0,.35)}.gcoin::after{content:'★';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:.62em;color:#b5730a;font-style:normal;line-height:1}`;
document.head.append(gcCss);
const COIN = '\u{1FA99}';
function coinify(root) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.nodeValue.includes(COIN) && !n.parentElement?.closest('input,textarea,script,style,title,option') ? 1 : 2 });
  const list = []; while (w.nextNode()) list.push(w.currentNode);
  for (const n of list) { const f = document.createDocumentFragment(); n.nodeValue.split(COIN).forEach((part, i) => { if (i) { const s = document.createElement('i'); s.className = 'gcoin'; s.setAttribute('aria-label', 'coin'); f.append(s); } if (part) f.append(part); }); n.replaceWith(f); }
}
new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') { if (m.target.nodeValue?.includes(COIN) && m.target.parentNode) coinify(m.target.parentNode); } else m.addedNodes.forEach(n => { if (n.nodeType === 1) coinify(n); else if (n.nodeType === 3 && n.nodeValue.includes(COIN) && n.parentNode) coinify(n.parentNode); }); } })
  .observe(document.body, { subtree: true, childList: true, characterData: true });
coinify(document.body);

const pop = msg => { let p = $('coinPop'); if (!p) { p = document.createElement('div'); p.id = 'coinPop'; document.body.append(p); } p.textContent = msg; p.style.display = 'block'; clearTimeout(pop.k); pop.k = setTimeout(() => p.style.display = 'none', 1800); };

const box = document.createElement('div'); box.id = 'coinShop'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
box.innerHTML = '<div class="box"></div>'; document.body.append(box);
const inner = box.firstElementChild;
box.addEventListener('click', e => { if (e.target === box) close(); });
function close() { box.classList.remove('on'); }

// ---------- Shop ----------
function open(needed) { window.track?.('coins-shop');
  const bal = get();
  inner.innerHTML = `<button type="button" class="x" aria-label="${T('Close', 'Fermer')}">✕</button>
  <h3>🪙 ${T('Galaxy coins', 'Pièces galactiques')}</h3>
  <div class="bal">🪙 ${bal}</div>
  <p class="use">${T('Use them in every game: extra moves, 🚀 rockets, 🌀 shuffles, 💡 hints and ❤️ keep going.', 'Utilise-les dans tous les jeux : coups en plus, 🚀 fusées, 🌀 mélanges, 💡 indices et ❤️ continuer.')}</p>
  ${needed && needed > bal ? `<div class="need">${T(`You need ${needed} 🪙 for this. You have ${bal}.`, `Il te faut ${needed} 🪙 pour ça. Tu en as ${bal}.`)}</div>` : ''}
  ${PACKS.map((p, i) => `<div class="pk">${p.tag ? `<span class="tag">${T(p.tag[0], p.tag[1])}</span>` : ''}<span style="font-size:26px">🪙</span><span class="n">${p.coins}</span><button type="button" data-i="${i}" ${p.url ? '' : 'disabled'}>${p.url ? p.price : T('Coming soon', 'Bientôt')}</button></div>`).join('')}
  <p><button type="button" class="gzB ghost" data-a="claim">✅ ${T('I\'ve paid: get my coins', 'J\'ai payé : recevoir mes pièces')}</button></p>
  <div class="or">${T('OR, FREE', 'OU, GRATUIT')}</div>
  <div class="free">🗺️ ${T('Find a Space Quest treasure: +2 🪙 (5 a week)', 'Trouve un trésor des Quêtes spatiales : +2 🪙 (5 par semaine)')}<br>🎁 ${T('Daily reward in Galaxy Match: +3 🪙 (+10 on day 7)', 'Récompense du jour dans Galaxie Match : +3 🪙 (+10 le 7e jour)')}<br>⭐ ${T('Win a Galaxy Match level: +1 🪙', 'Réussis un niveau de Galaxie Match : +1 🪙')}<br>🎴 ${T('Collect a galaxy card: +5 🪙', 'Gagne une carte galaxie : +5 🪙')}<br>🏆 ${T('Beat your best score in any game: +1 🪙', 'Bats ton record dans un jeu : +1 🪙')}</div>
  <p class="small">${T(PACKS.some(p => p.stripe) ? 'Coins are kept on this device. A grown-up pays on a secure Stripe page (Apple Pay, Google Pay or card).' : 'Coins are kept on this device. Payments are made on Ko-fi by a grown-up (card or PayPal).', PACKS.some(p => p.stripe) ? 'Les pièces sont gardées sur cet appareil. Un adulte paie sur une page sécurisée Stripe (Apple Pay, Google Pay ou carte).' : 'Les pièces sont gardées sur cet appareil. Le paiement se fait sur Ko-fi par un adulte (carte ou PayPal).')} <a href="terms.html${fr() ? '?lang=fr' : ''}" target="_blank" rel="noopener" style="color:#ffd66b">${T('Terms & refunds', 'Conditions et remboursements')}</a></p>`;
  inner.querySelector('.x').onclick = close;
  inner.querySelectorAll('.pk button[data-i]').forEach(b => b.onclick = () => grownUp(() => buy(PACKS[+b.dataset.i])));
  inner.querySelector('[data-a=claim]').onclick = claimStart;
  box.classList.add('on');
}

// A grown-up check before any payment
function grownUp(then) {
  const a = 6 + Math.floor(Math.random() * 4), b = 6 + Math.floor(Math.random() * 4);
  inner.innerHTML = `<button type="button" class="x" aria-label="${T('Close', 'Fermer')}">✕</button><h3>👨‍👩‍👧 ${T('Grown-ups only', 'Réservé aux adultes')}</h3>
  <p class="use">${T('Please ask a grown-up to continue.', 'Demande à un adulte pour continuer.')}</p><p style="font-size:22px;font-weight:700">${a} × ${b} = ?</p>
  <input inputmode="numeric" autocomplete="off" aria-label="${T('Answer', 'Réponse')}"><div class="err"></div><button type="button" class="gzB">${T('Continue', 'Continuer')}</button>`;
  inner.querySelector('.x').onclick = close;
  const inp = inner.querySelector('input'), go = () => { if (+inp.value === a * b) then(); else { inner.querySelector('.err').textContent = T('Not quite. Ask a grown-up!', 'Pas tout à fait. Demande à un adulte !'); inp.value = ''; } };
  inner.querySelector('.gzB').onclick = go; inp.onkeydown = e => { if (e.key === 'Enter') go(); }; setTimeout(() => inp.focus(), 50);
}
function needNet() {
  inner.innerHTML = `<button type="button" class="x" aria-label="${T('Close', 'Fermer')}">✕</button><h3>📶 ${T('No signal right now', 'Pas de réseau pour le moment')}</h3>
  <p class="use">${T('Buying and collecting coins needs internet. Your coins, energy and games all keep working offline!', 'Acheter et recevoir des pièces demande internet. Tes pièces, ton énergie et les jeux marchent hors ligne !')}</p>
  <button type="button" class="gzB">${T('OK', 'OK')}</button>`;
  inner.querySelector('.x').onclick = close; inner.querySelector('.gzB').onclick = close; box.classList.add('on');
}
function buy(p) {
  if (!navigator.onLine) return needNet();
  if (p.stripe) return buyStripe(p);
  window.open(p.url, '_blank', 'noopener');
  inner.innerHTML = `<button type="button" class="x" aria-label="${T('Close', 'Fermer')}">✕</button><h3>🪙 ${p.coins} ${T('coins', 'pièces')}</h3>
  <p class="use">${T('Ko-fi has opened in a new tab. Pay there and remember the email you use.', 'Ko-fi s\'est ouvert dans un nouvel onglet. Paie là-bas et retiens l\'e-mail utilisé.')}</p>
  <p class="use">${T('Then come back here and tap:', 'Ensuite reviens ici et touche :')}</p><button type="button" class="gzB" data-a="claim">✅ ${T('I\'ve paid: get my coins', 'J\'ai payé : recevoir mes pièces')}</button>
  <p class="small"><a href="${p.url}" target="_blank" rel="noopener" style="color:#ffe08a">${T('Ko-fi did not open? Tap here', 'Ko-fi ne s\'est pas ouvert ? Touche ici')} ↗</a></p>`;
  inner.querySelector('.x').onclick = close; inner.querySelector('[data-a=claim]').onclick = claimStart;
}

// ---------- Claim: email → 6-digit code → coins ----------
let sb = null;
async function client() { if (!sb) { const { createClient } = await import('./supabase.js?v=2.119.2'); sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'ms_coins_auth' } }); } return sb; }
function claimStart() {
  if (!navigator.onLine) return needNet();
  const last = store.get('ms_coins_email') || '';
  inner.innerHTML = `<button type="button" class="x" aria-label="${T('Close', 'Fermer')}">✕</button><h3>✅ ${T('Get my coins', 'Recevoir mes pièces')}</h3>
  <p class="use">${T('Type the email you used to pay. We\'ll send a code to it, so only you can collect the coins.', 'Écris l\'e-mail utilisé pour payer. On y envoie un code, pour que toi seul puisses récupérer les pièces.')}</p>
  <input type="email" autocomplete="email" placeholder="email@example.com" value="${last.replace(/"/g, '')}" aria-label="Email"><div class="err"></div><button type="button" class="gzB">${T('Send my code', 'Envoyer mon code')}</button>
  <p class="small">${T('It can take a minute after paying for Ko-fi to tell us.', 'Après le paiement, Ko-fi peut mettre une minute à nous prévenir.')}</p>`;
  inner.querySelector('.x').onclick = close;
  const inp = inner.querySelector('input'), err = inner.querySelector('.err'), btn = inner.querySelector('.gzB');
  btn.onclick = async () => {
    const email = inp.value.trim().toLowerCase(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { err.textContent = T('Please check the email.', 'Vérifie l\'e-mail.'); return; }
    if (!navigator.onLine) { err.textContent = T('You need internet for this.', 'Il faut internet pour ça.'); return; }
    btn.disabled = true; err.textContent = '';
    try { const c = await client(); const { error } = await c.auth.signInWithOtp({ email, options: { shouldCreateUser: true } }); if (error) throw error; store.set('ms_coins_email', email); codeStep(email); }
    catch (e) { btn.disabled = false; err.textContent = T('Could not send the code. Try again in a minute.', 'Impossible d\'envoyer le code. Réessaie dans une minute.'); console.warn(e); }
  };
}
function codeStep(email) {
  inner.innerHTML = `<button type="button" class="x" aria-label="${T('Close', 'Fermer')}">✕</button><h3>📧 ${T('Check your email', 'Regarde tes e-mails')}</h3>
  <p class="use">${T(`We sent a code to <b>${email}</b>. Type it here:`, `On a envoyé un code à <b>${email}</b>. Écris-le ici :`)}</p>
  <input inputmode="numeric" autocomplete="one-time-code" maxlength="8" placeholder="123456" aria-label="${T('Code', 'Code')}"><div class="err"></div><button type="button" class="gzB">${T('Get my coins', 'Recevoir mes pièces')}</button>`;
  inner.querySelector('.x').onclick = close;
  const inp = inner.querySelector('input'), err = inner.querySelector('.err'), btn = inner.querySelector('.gzB'); setTimeout(() => inp.focus(), 50);
  btn.onclick = async () => {
    btn.disabled = true; err.textContent = '';
    try {
      const c = await client(); const { error } = await c.auth.verifyOtp({ email, token: inp.value.trim(), type: 'email' }); if (error) throw error;
      const { data, error: e2 } = await c.rpc('claim_coins'); if (e2) throw e2;
      await c.auth.signOut().catch(() => { });
      const n = +data || 0;
      if (n > 0) { add(n, T('thank you!', 'merci !')); inner.innerHTML = `<h3>🎉 +${n} 🪙</h3><p class="use">${T('Thank you for supporting Space Explorer!', 'Merci de soutenir Space Explorer !')}</p><div class="bal">🪙 ${get()}</div><button type="button" class="gzB">${T('Back to the games', 'Retour aux jeux')}</button>`; inner.querySelector('.gzB').onclick = close; }
      else { inner.innerHTML = `<h3>⏳ ${T('No coins yet', 'Pas encore de pièces')}</h3><p class="use">${T('We could not find a new payment for this email. If you just paid, wait a minute and try again. Coins already collected are not given twice.', 'Aucun nouveau paiement trouvé pour cet e-mail. Si tu viens de payer, attends une minute et réessaie. Les pièces déjà récupérées ne sont pas données deux fois.')}</p><button type="button" class="gzB" data-a="again">${T('Try again', 'Réessayer')}</button><button type="button" class="gzB ghost" data-a="close">${T('Close', 'Fermer')}</button>`; inner.querySelector('[data-a=again]').onclick = claimStart; inner.querySelector('[data-a=close]').onclick = close; }
    } catch (e) { btn.disabled = false; err.textContent = T('That code did not work. Check it, or ask for a new one.', 'Ce code ne marche pas. Vérifie-le, ou demande-en un nouveau.'); console.warn(e); }
  };
}

// ---------- Stripe Payment Links: one tap with Apple Pay / Google Pay, coins arrive by themselves ----------
// Before opening the link the app makes a long random ticket (client_reference_id). Stripe tells Supabase when it is paid
// (stripe-webhook function), and the app swaps the ticket for the coins once (claim_ref). No email, no code to type.
const PKEY = 'ms_coins_pending';
const pending = () => { try { return JSON.parse(store.get(PKEY) || '[]').filter(x => x && x.ref && Date.now() - x.t < 14 * 864e5); } catch { return []; } };
const savePending = a => store.set(PKEY, JSON.stringify(a));
const ticket = () => { const b = new Uint8Array(18); crypto.getRandomValues(b); return 'ms' + Array.from(b, x => x.toString(16).padStart(2, '0')).join(''); };
function buyStripe(p) { window.track?.('coins-buy-' + p.coins);
  const ref = ticket(); savePending([...pending(), { ref, coins: p.coins, t: Date.now() }]);
  const url = `${p.stripe}${p.stripe.includes('?') ? '&' : '?'}client_reference_id=${ref}`;
  window.open(url, '_blank', 'noopener');
  inner.innerHTML = `<button type="button" class="x" aria-label="${T('Close', 'Fermer')}">✕</button><h3>🪙 ${p.coins} ${T('coins', 'pièces')}</h3>
  <p class="use">${T('The secure payment page has opened. Pay with Apple Pay, Google Pay or a card.', 'La page de paiement sécurisée s\'est ouverte. Paie avec Apple Pay, Google Pay ou une carte.')}</p>
  <div class="bal" data-w>⏳</div><p class="use" data-m>${T('Your coins will appear here by themselves as soon as the payment goes through.', 'Tes pièces apparaîtront ici toutes seules dès que le paiement est passé.')}</p>
  <button type="button" class="gzB" data-a="chk">🔄 ${T('Check now', 'Vérifier maintenant')}</button>
  <p class="small"><a href="${url}" target="_blank" rel="noopener" style="color:#ffe08a">${T('Payment page did not open? Tap here', 'La page de paiement ne s\'est pas ouverte ? Touche ici')} ↗</a></p>`;
  inner.querySelector('.x').onclick = close; inner.querySelector('[data-a=chk]').onclick = () => checkPending(true);
  box.classList.add('on'); watch(Date.now());
}
let busy = false;
async function checkPending(loud) {
  const list = pending(); if (!list.length || busy || !navigator.onLine) return 0;
  busy = true; let got = 0;
  try {
    const c = await client();
    for (const x of list) { const { data, error } = await c.rpc('claim_ref', { p_ref: x.ref }); if (!error && +data > 0) { got += +data; savePending(pending().filter(y => y.ref !== x.ref)); } }
  } catch (e) { console.warn(e); }
  busy = false;
  if (got > 0) { window.track?.('coins-delivered'); add(got, T('thank you!', 'merci !')); inner.innerHTML = `<h3>🎉 +${got} 🪙</h3><p class="use">${T('Thank you for supporting Space Explorer!', 'Merci de soutenir Space Explorer !')}</p><div class="bal">🪙 ${get()}</div><button type="button" class="gzB">${T('Back to the games', 'Retour aux jeux')}</button>`; inner.querySelector('.gzB').onclick = close; box.classList.add('on'); }
  else if (loud) { const m = inner.querySelector('[data-m]'); if (m) m.textContent = T('Not through yet. If you have just paid, it can take a few seconds.', 'Pas encore arrivé. Si tu viens de payer, ça peut prendre quelques secondes.'); }
  return got;
}
// while the waiting screen is open, look every 4 s for 5 minutes; also whenever the app comes back to the front
function watch(t0) { clearTimeout(watch.k); if (!box.classList.contains('on') || !inner.querySelector('[data-w]') || Date.now() - t0 > 3e5) return; watch.k = setTimeout(async () => { if (!(await checkPending(false))) watch(t0); }, 4000); }
addEventListener('focus', () => checkPending(false));
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkPending(false); });
setTimeout(() => checkPending(false), 1500);

// ---------- A coin chip to put anywhere ----------
function chip() { const b = document.createElement('button'); b.type = 'button'; b.className = 'coinChip'; const upd = () => b.textContent = `🪙 ${get()}`; upd(); addEventListener('coins', upd); b.onclick = () => open(); return b; }


// No iPhone "Copy / Look Up / Translate" menu or text selection while playing (long presses are part of the games)
{ const s = document.createElement('style');
  s.textContent = `#gz,#gzPlay,#gm,#battle,#coinShop,#gpJoin,#gz *,#gzPlay *,#gm *,#battle *{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
  #gz input,#gzPlay input,#gm input,#coinShop input{-webkit-user-select:text;user-select:text}`;
  document.head.append(s);
  document.addEventListener('contextmenu', e => { if (e.target.closest?.('#gz,#gzPlay,#gm,#battle')) e.preventDefault(); });
  document.addEventListener('selectstart', e => { if (e.target.closest?.('#gzPlay,#gm,#battle') && !e.target.closest('input')) e.preventDefault(); }); }
// ☕ A tip (any amount) on Stripe, also behind the grown-up check
const TIP = 'https://buy.stripe.com/28EbJ05cvaRj0LR6MXfEk03';
function tip() { box.classList.add('on'); grownUp(() => { const w = window.open(TIP, '_blank', 'noopener'); if (!w) location.href = TIP; close(); }); }
SS.coins = { get, add, spend, open, close, chip, tip };

// ---------- ⚡ Energy: free plays that refill ----------
// MAX plays, 1 comes back every REFILL minutes. Each new game or level uses 1. Keep going / extra moves do not.
// Out of energy: grown-ups can buy plays with coins; kids (🚀 in the Players' Galaxy) get a "recharge" screen and
// only a grown-up (times-table check) can unlock more.
const MAX = 5, REFILL = 20 * 60000, EKEY = 'ms_energy';
function eState() {
  let e; try { e = JSON.parse(store.get(EKEY) || 'null'); } catch { }
  if (!e || typeof e.n !== 'number') e = { n: MAX, t: Date.now() };
  if (e.n >= MAX) e.t = Date.now();
  else { const k = Math.floor((Date.now() - e.t) / REFILL); if (k > 0) { e.n = Math.min(MAX, e.n + k); e.t = e.n >= MAX ? Date.now() : e.t + k * REFILL; } }
  return e;
}
const eSave = e => { store.set(EKEY, JSON.stringify(e)); dispatchEvent(new CustomEvent('energy', { detail: e.n })); };
const eGet = () => eState().n;
const eNext = () => { const e = eState(); return e.n >= MAX ? 0 : Math.max(0, REFILL - (Date.now() - e.t)); };
const eAdd = k => { const e = eState(); e.n += k; eSave(e); };
const mmss = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function take(retry) {
  const e = eState();
  if (e.n > 0) { if (e.n === MAX) e.t = Date.now(); e.n--; eSave(e); return true; }
  outOf(retry); return false;
}
let eTick = 0;
function outOf(retry) {
  const kid = SS.pg?.me?.()?.k === 'ship';
  const buyPlay = (k, c) => { if (spend(c, '⚡')) { eAdd(k); close(); retry?.(); } };
  inner.innerHTML = `<button type="button" class="x" aria-label="${T('Close', 'Fermer')}">✕</button>
  <h3>⚡ ${kid ? T('Your rocket needs to recharge!', 'Ta fusée doit se recharger !') : T('Out of energy!', 'Plus d\'énergie !')}</h3>
  <p style="font-size:44px;margin:6px 0">${kid ? '🚀🔋' : '🔋'}</p>
  <p class="use">${T('Next free play in', 'Prochaine partie gratuite dans')} <b class="eT" style="color:#ffe08a">${mmss(eNext())}</b></p>
  <p class="small">${T(`You get ${MAX} free plays. One comes back every 20 minutes.`, `Tu as ${MAX} parties gratuites. Une revient toutes les 20 minutes.`)}</p>
  ${kid ? `<p class="use">${T('Take a little break and come back soon! 🌟', 'Fais une petite pause et reviens vite ! 🌟')}</p>
    <button type="button" class="gzB ghost" data-e="gu">👨‍👩‍👧 ${T('Grown-up: add plays', 'Adulte : ajouter des parties')}</button>`
  : `<button type="button" class="gzB" data-e="1">⚡ ${T('1 play', '1 partie')} · 🪙 1</button><button type="button" class="gzB" data-e="5">⚡ ${T('Full energy', 'Énergie pleine')} (${MAX}) · 🪙 4</button>`}
  <p class="small">${T('Quests and the map are always free.', 'Les quêtes et la carte sont toujours gratuites.')}</p>`;
  inner.querySelector('.x').onclick = close;
  const bind = () => { inner.querySelector('[data-e="1"]')?.addEventListener('click', () => buyPlay(1, 1)); inner.querySelector('[data-e="5"]')?.addEventListener('click', () => buyPlay(MAX, 4)); };
  bind();
  inner.querySelector('[data-e=gu]')?.addEventListener('click', () => grownUp(() => {
    inner.innerHTML = `<button type="button" class="x" aria-label="${T('Close', 'Fermer')}">✕</button><h3>⚡ ${T('Add plays', 'Ajouter des parties')}</h3><p class="use">${T('Coins in the wallet:', 'Pièces dans le porte-monnaie :')} 🪙 ${get()}</p>
    <button type="button" class="gzB" data-e="1">⚡ ${T('1 play', '1 partie')} · 🪙 1</button><button type="button" class="gzB" data-e="5">⚡ ${T('Full energy', 'Énergie pleine')} (${MAX}) · 🪙 4</button>`;
    inner.querySelector('.x').onclick = close; bind();
  }));
  box.classList.add('on');
  clearInterval(eTick); eTick = setInterval(() => {
    const t = inner.querySelector('.eT'); if (!box.classList.contains('on') || !t) return clearInterval(eTick);
    if (eGet() > 0) { clearInterval(eTick); close(); retry?.(); return; }
    t.textContent = mmss(eNext());
  }, 1000);
}
function eChip() {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'coinChip eChip';
  const upd = () => { const n = eGet(); b.textContent = `⚡ ${n}/${MAX}`; b.title = n < MAX ? `${T('Next', 'Prochaine')} ⚡ ${mmss(eNext())}` : T('Full energy', 'Énergie pleine'); };
  upd(); addEventListener('energy', upd); setInterval(upd, 30000);
  b.onclick = () => { if (eGet() > 0) { pop(`⚡ ${eGet()}/${MAX} · ${eGet() < MAX ? T('next in', 'prochaine dans') + ' ' + mmss(eNext()) : T('full!', 'pleine !')}`); } else outOf(); };
  return b;
}
SS.energy = { get: eGet, take, add: eAdd, chip: eChip, max: MAX, next: eNext };

if (new URLSearchParams(location.search).get('open') === 'coins') setTimeout(() => open(), 700);
