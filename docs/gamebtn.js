// 🎮 A glowing "Games" button on the 3D map, so the Game Zone is the first thing people see when the app opens.
// Hidden while a game is open, in documentary mode, and while the "Space today" card is showing at the top.
const SS = window.SS;
const T = (en, fr) => (SS.lang === 'fr' ? fr : en);
const css = document.createElement('style');
css.textContent = `#gmMapBtn,#gmLearnBtn{position:fixed;left:10px;top:calc(env(safe-area-inset-top) + 46px);z-index:15;border:0;border-radius:999px;padding:10px 16px;cursor:pointer;
  font:800 15px 'Space Grotesk',system-ui,sans-serif;color:#fff;background:linear-gradient(120deg,#8a5cff,#3a7bd5);-webkit-tap-highlight-color:transparent;animation:gmGlow 2.4s ease-out infinite}
@keyframes gmGlow{0%{box-shadow:0 0 0 0 rgba(160,120,255,.75)}70%{box-shadow:0 0 0 14px rgba(160,120,255,0)}100%{box-shadow:0 0 0 0 rgba(160,120,255,0)}}
#gmLearnBtn{top:calc(env(safe-area-inset-top) + 94px);background:linear-gradient(120deg,#2fae8c,#5fd3b0);animation:none;box-shadow:0 0 12px rgba(95,211,176,.45)}
body.gzOn #gmMapBtn,body.doc #gmMapBtn,body.gmHide #gmMapBtn,body.gzOn #gmLearnBtn,body.doc #gmLearnBtn,body.gmHide #gmLearnBtn{display:none}
@media (prefers-reduced-motion:reduce){#gmMapBtn{animation:none}}`;
document.head.append(css);
const b = document.createElement('button'); b.type = 'button'; b.id = 'gmMapBtn';
const label = () => { b.textContent = T('🎮 Games', '🎮 Jeux'); b.setAttribute('aria-label', T('Open the Game Zone', 'Ouvrir la zone de jeux')); };
const l = document.createElement('a'); l.id = 'gmLearnBtn'; l.href = 'explain.html';
const lab2 = () => { l.textContent = T('🧪 Learn', '🧪 Apprendre'); l.href = 'explain.html' + (SS.lang === 'fr' ? '?lang=fr' : ''); l.style.textDecoration = 'none'; };
label(); lab2(); b.onclick = () => SS.arcade?.open?.(); document.body.append(b, l);
setInterval(() => document.body.classList.toggle('gmHide', !!document.querySelector('#today.on')), 500);
{ const prev = SS.setLang; if (prev) SS.setLang = (...a) => { const r = prev(...a); label(); lab2(); return r; }; }
