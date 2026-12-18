// =====================================================================
// 📣 Share cards: a square picture (score, level, quest progress) + a link, sent with the phone's
// share sheet (WhatsApp, Messages...). Falls back to copying the link. No account, nothing personal.
//   SS.shareCard({ emoji, title, big, line, grid, url, text, ev })
// =====================================================================
const SS = window.SS;
const fr = () => SS.lang === 'fr';
const T = (en, f) => (fr() ? f : en);

function draw(o) {
  const S = 1080, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  const g = x.createRadialGradient(S * .7, S * .15, 20, S * .5, S * .5, S * .85); g.addColorStop(0, '#3a2f8f'); g.addColorStop(.55, '#141a4a'); g.addColorStop(1, '#070a18');
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) { x.globalAlpha = .3 + rnd() * .7; x.fillStyle = '#fff'; x.beginPath(); x.arc(rnd() * S, rnd() * S, rnd() * 2.2 + .3, 0, 7); x.fill(); } x.globalAlpha = 1;
  x.textAlign = 'center'; x.fillStyle = '#fff';
  x.font = '160px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif'; x.fillText(o.emoji || '🚀', S / 2, 250);
  x.font = '700 58px system-ui, sans-serif'; x.fillStyle = '#cfd6ff'; x.fillText(o.title || '', S / 2, 360);
  x.font = '900 150px system-ui, sans-serif'; x.fillStyle = '#ffd66b'; x.fillText(o.big || '', S / 2, 530);
  if (o.grid) { x.font = '84px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif'; x.fillText(o.grid, S / 2, 660); }
  x.font = '600 50px system-ui, sans-serif'; x.fillStyle = '#fff';
  const words = String(o.line || '').split(' '); let ln = '', y = o.grid ? 780 : 680;
  for (const w of words) { const t = ln ? ln + ' ' + w : w; if (x.measureText(t).width > 900 && ln) { x.fillText(ln, S / 2, y); ln = w; y += 64; } else ln = t; } if (ln) x.fillText(ln, S / 2, y);
  x.fillStyle = 'rgba(255,255,255,.1)'; x.fillRect(0, S - 150, S, 150);
  x.font = '800 54px system-ui, sans-serif'; x.fillStyle = '#ffd66b'; x.fillText('🪐 Space Explorer', S / 2, S - 82);
  x.font = '500 36px system-ui, sans-serif'; x.fillStyle = '#cfd6ff'; x.fillText('midnightsatellite.space', S / 2, S - 34);
  return c;
}
const toast = msg => { let t = document.getElementById('scToast'); if (!t) { t = document.createElement('div'); t.id = 'scToast'; t.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#1b2150;color:#fff;border:1px solid #ffd66b;border-radius:14px;padding:10px 16px;font:600 15px system-ui;z-index:99999;max-width:90vw;text-align:center'; document.body.append(t); }
  t.textContent = msg; t.style.display = 'block'; clearTimeout(toast.k); toast.k = setTimeout(() => t.style.display = 'none', 2600); };

async function shareCard(o) {
  window.track?.('share-' + (o.ev || 'card'));
  const text = o.text, url = o.url;
  try {
    const blob = await new Promise(r => draw(o).toBlob(r, 'image/png'));
    const file = blob && new File([blob], 'space-explorer.png', { type: 'image/png' });
    if (file && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text: text + ' ' + url }); return; }
    if (navigator.share) { await navigator.share({ title: 'Space Explorer', text, url }); return; }
  } catch (e) { if (e?.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text + ' ' + url); toast(T('Link copied! Send it to a friend 📣', 'Lien copié ! Envoie-le à un ami 📣')); }
  catch { prompt(T('Copy this link:', 'Copie ce lien :'), url); }
}
SS.shareCard = shareCard;
