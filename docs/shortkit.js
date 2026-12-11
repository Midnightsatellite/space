// =====================================================================
// Short kit: reusable on-screen styles for the Midnight Satellite Shorts recorders (720×1280).
// Everything stays inside the YouTube Shorts safe area: YouTube covers the bottom ~250 px and the
// right ~110 px with its own buttons and title, and the top ~110 px with its menu.
//   punch()     kinetic caption, 3–6 words, *key words* in gold, words pop in one by one
//   stamp()     a date or stat stamp that slides in: small label over a big gold figure
//   ladder()    the zoom ladder at the left edge: where we are and how big that level is
//   porthole()  a real photo in a soft round frame, with its credit underneath
//   streaks()   warp lines from the centre, for the feeling of speed during a zoom
//   subscribe() a small pop-up that never stops the story
// =====================================================================
export const SAFE = { left: 36, right: 610, top: 130, bottom: 1010 };

export function makeKit(g, W, H, FONT) {
  const clamp = x => Math.max(0, Math.min(1, x));
  const ease = x => 1 - Math.pow(1 - clamp(x), 3);
  const popIn = x => { x = clamp(x); return x < .7 ? (x / .7) * 1.12 : 1.12 - (x - .7) / .3 * .12; };
  const stroke = (s, x, y) => { g.lineWidth = 7; g.strokeStyle = 'rgba(0,0,0,.65)'; g.lineJoin = 'round'; g.strokeText(s, x, y); };

  // "Start at *home*": words pop in one after another; words between stars are gold
  function punch(text, t, t0, y = 830, size = 50, maxW = SAFE.right - SAFE.left) {
    if (t < t0) return;
    const raw = text.split(' '), words = raw.map(w => ({ s: w.replace(/\*/g, ''), gold: false }));
    let on = false;   // gold runs can span several words: "*650 million*"
    raw.forEach((w, i) => { if (w.startsWith('*')) on = true; words[i].gold = on; if (w.replace(/[,.!?:;]+$/, '').endsWith('*')) on = false; });
    g.font = `900 ${size}px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'left';
    const sp = g.measureText(' ').width, lines = [[]]; let lw = 0;
    words.forEach(w => { w.w = g.measureText(w.s).width; if (lw + w.w > maxW && lines[lines.length - 1].length) { lines.push([]); lw = 0; } lines[lines.length - 1].push(w); lw += w.w + sp; });
    let k = 0;
    lines.forEach((ln, li) => {
      const tot = ln.reduce((a, w) => a + w.w, 0) + sp * (ln.length - 1); let x = (SAFE.left + SAFE.right) / 2 - tot / 2;
      const yy = y + (li - (lines.length - 1) / 2) * size * 1.15;
      ln.forEach(w => {
        const p = popIn((t - t0 - k * .09) / .28); k++;
        if (p > 0) { g.save(); g.translate(x + w.w / 2, yy); g.scale(p, p); stroke(w.s, -w.w / 2, 0); g.fillStyle = w.gold ? '#ffd27a' : '#fff'; g.fillText(w.s, -w.w / 2, 0); g.restore(); }
        x += w.w + sp;
      });
    });
  }

  // a stamp: small label over a big gold figure, sliding in from the left
  function stamp(label, big, t, t0, t1, y = 300) {
    const a = ease((t - t0) / .45) * clamp((t1 - t) / .3); if (a <= 0) return;
    const x = SAFE.left + (1 - a) * -260;
    g.save(); g.globalAlpha = a;
    g.font = `900 64px ${FONT}`; const bw = Math.max(g.measureText(big).width, 200);
    g.fillStyle = 'rgba(10,14,32,.82)'; g.beginPath(); g.roundRect(x, y - 70, bw + 56, 150, 18); g.fill();
    g.fillStyle = '#ffd27a'; g.fillRect(x, y - 70, 8, 150);
    g.textAlign = 'left'; g.textBaseline = 'middle';
    g.font = `800 24px ${FONT}`; g.fillStyle = '#cfd6f5'; g.fillText(label.toUpperCase(), x + 30, y - 36);
    g.font = `900 64px ${FONT}`; g.fillStyle = '#ffd27a'; g.fillText(big, x + 30, y + 22);
    g.restore();
  }

  // the zoom ladder: levels down the left edge, the current one lit, with its size
  function ladder(levels, cur, t, alpha = 1, y0 = 410, step = 70) {
    if (alpha <= 0) return;
    g.save(); g.globalAlpha = alpha;
    const x = SAFE.left + 6;
    g.strokeStyle = 'rgba(255,210,122,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 18, y0); g.lineTo(x + 18, y0 + step * (levels.length - 1)); g.stroke();
    levels.forEach((L, i) => {
      const y = y0 + step * (levels.length - 1 - i), on = i === cur;   // biggest at the top
      g.beginPath(); g.arc(x + 18, y, on ? 17 : 11, 0, 7); g.fillStyle = on ? '#ffd27a' : 'rgba(10,14,32,.9)'; g.fill();
      g.lineWidth = 2.5; g.strokeStyle = on ? '#fff' : 'rgba(255,210,122,.6)'; g.stroke();
      g.textAlign = 'left'; g.textBaseline = 'middle';
      if (on) {
        const pulse = 1 + Math.sin(t * 6) * .06; g.beginPath(); g.arc(x + 18, y, 26 * pulse, 0, 7); g.strokeStyle = 'rgba(255,210,122,.5)'; g.lineWidth = 3; g.stroke();
        g.font = `900 26px ${FONT}`; stroke(L[0], x + 52, y - 12); g.fillStyle = '#ffd27a'; g.fillText(L[0], x + 52, y - 12);
        g.font = `700 20px ${FONT}`; stroke(L[1], x + 52, y + 16); g.fillStyle = '#e8ecff'; g.fillText(L[1], x + 52, y + 16);
      } else { g.font = `700 20px ${FONT}`; g.fillStyle = 'rgba(232,236,255,.55)'; g.fillText(L[0], x + 44, y); }
    });
    g.restore();
  }

  // a real photo in a round frame (img must be loaded), popping in, with its credit
  function porthole(img, cx, cy, r, t, t0, t1, credit = '') {
    const k = popIn((t - t0) / .45) * clamp((t1 - t) / .3); if (k <= 0 || !img?.complete || !img.naturalWidth) return;
    g.save(); g.translate(cx, cy); g.scale(k, k);
    g.beginPath(); g.arc(0, 0, r + 8, 0, 7); g.fillStyle = 'rgba(255,210,122,.9)'; g.fill();
    g.beginPath(); g.arc(0, 0, r, 0, 7); g.clip();
    const s = Math.max(2 * r / img.naturalWidth, 2 * r / img.naturalHeight); g.drawImage(img, -img.naturalWidth * s / 2, -img.naturalHeight * s / 2, img.naturalWidth * s, img.naturalHeight * s);
    const vg = g.createRadialGradient(0, 0, r * .7, 0, 0, r); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = vg; g.fillRect(-r, -r, 2 * r, 2 * r);
    g.restore();
    if (credit && k > .9) { g.font = `600 16px ${FONT}`; g.textAlign = 'center'; g.fillStyle = 'rgba(255,255,255,.8)'; g.fillText(credit, cx, cy + r + 26); }
  }

  // warp streaks from the centre; strength 0..1
  const st = Array.from({ length: 70 }, (_, i) => ({ a: (i * 2.39996) % (Math.PI * 2), d: (i * 37 % 100) / 100, sp: .6 + (i * 13 % 10) / 10 }));
  function streaks(t, strength) {
    if (strength <= 0) return;
    g.save(); g.lineCap = 'round';
    for (const s of st) {
      const ph = (s.d + t * s.sp * .9) % 1, r0 = 40 + ph * 760, r1 = r0 + 40 + ph * 220 * strength;
      g.globalAlpha = strength * (1 - ph) * .8; g.strokeStyle = ph > .5 ? '#ffd27a' : '#cfe0ff'; g.lineWidth = 1.5 + ph * 3;
      g.beginPath(); g.moveTo(W / 2 + Math.cos(s.a) * r0, H * .45 + Math.sin(s.a) * r0); g.lineTo(W / 2 + Math.cos(s.a) * r1, H * .45 + Math.sin(s.a) * r1); g.stroke();
    }
    g.restore();
  }

  // a small subscribe pop-up at the top right of the safe area
  function subscribe(t, t0, dur, label) {
    const k = popIn((t - t0) / .35) * clamp((t0 + dur - t) / .3); if (k <= 0) return;
    g.save(); g.translate(SAFE.right - 120, SAFE.top + 40); g.scale(k, k);
    g.font = `800 24px ${FONT}`; const w = g.measureText(label).width + 70;
    g.fillStyle = '#e62117'; g.beginPath(); g.roundRect(-w / 2, -28, w, 56, 28); g.fill();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText('🔔 ' + label, 0, 1);
    g.restore();
  }

  return { punch, stamp, ladder, porthole, streaks, subscribe, popIn, ease, clamp };
}
