// =====================================================================
// 🛂 Planet Passport / Passeport des planètes
// A guided lesson for each planet: the map flies there, 4 fun facts (read by Ming when the
// recordings exist: voice/en|fr/pp_<Planet>_1..4.m4a), then a 3-question quiz.
// 2 right answers out of 3 = the planet's stamp. All 8 stamps = Passport complete.
// Stamps are saved in this browser, for each Quests explorer (or for guests).
// =====================================================================
const SS = window.SS;
const $ = id => document.getElementById(id);
const fr = () => SS.lang === 'fr';
const T = (en, f) => (fr() ? f : en);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');

// [big number or word, English, French]  ·  quiz: [question EN, question FR, answers EN, answers FR] (first answer is right; shuffled on screen)
const PLANETS = [
  { key: 'Mercury', en: 'Mercury', fr: 'Mercure', icon: '🌑', col: '#b9b3a8',
    facts: [
      ['🥇', 'Mercury is the closest planet to the Sun, and the smallest of the eight.', 'Mercure est la planète la plus proche du Soleil, et la plus petite des huit.'],
      ['88 days|88 jours', 'A year on Mercury lasts only 88 days. It zooms around the Sun faster than any other planet.', 'Une année sur Mercure ne dure que 88 jours. Elle file autour du Soleil plus vite que toutes les autres planètes.'],
      ['430 °C / −180 °C', 'Days are hot enough to melt lead, but nights drop to minus 180 degrees, because there is no air to keep the heat in.', 'Le jour, il fait assez chaud pour faire fondre le plomb, mais la nuit, il fait moins 180 degrés, car il n\'y a pas d\'air pour garder la chaleur.'],
      ['0 🌙', 'Mercury has no moons, and it is covered in craters, a bit like our Moon.', 'Mercure n\'a aucune lune, et elle est couverte de cratères, un peu comme notre Lune.'],
    ],
    quiz: [
      ['Which planet is closest to the Sun?', 'Quelle planète est la plus proche du Soleil ?', ['Mercury', 'Venus', 'Mars'], ['Mercure', 'Vénus', 'Mars']],
      ['How long is a year on Mercury?', 'Combien de temps dure une année sur Mercure ?', ['88 days', '365 days', '10 years'], ['88 jours', '365 jours', '10 ans']],
      ['How many moons does Mercury have?', 'Combien de lunes a Mercure ?', ['None', 'One', 'Two'], ['Aucune', 'Une', 'Deux']],
    ] },
  { key: 'Venus', en: 'Venus', fr: 'Vénus', icon: '🟡', col: '#e8c477',
    facts: [
      ['465 °C', 'Venus is the hottest planet. Its thick clouds trap the heat like a giant blanket.', 'Vénus est la planète la plus chaude. Ses épais nuages gardent la chaleur comme une énorme couverture.'],
      ['🔄', 'Venus spins the other way round, so the Sun rises in the west and sets in the east.', 'Vénus tourne dans l\'autre sens : le Soleil s\'y lève à l\'ouest et se couche à l\'est.'],
      ['243 days|243 jours', 'Venus spins so slowly that one turn takes 243 days, longer than its whole year!', 'Vénus tourne si lentement qu\'un tour sur elle-même dure 243 jours, plus que son année entière !'],
      ['✨', 'Venus is the brightest planet in our sky. People call it the morning star or the evening star.', 'Vénus est la planète la plus brillante de notre ciel. On l\'appelle l\'étoile du matin ou l\'étoile du berger.'],
    ],
    quiz: [
      ['Which is the hottest planet?', 'Quelle est la planète la plus chaude ?', ['Venus', 'Mercury', 'Mars'], ['Vénus', 'Mercure', 'Mars']],
      ['On Venus, where does the Sun rise?', 'Sur Vénus, où se lève le Soleil ?', ['In the west', 'In the east', 'It never rises'], ['À l\'ouest', 'À l\'est', 'Il ne se lève jamais']],
      ['What keeps Venus so hot?', 'Qu\'est-ce qui rend Vénus si chaude ?', ['Its thick clouds', 'Its volcanoes', 'Its moons'], ['Ses épais nuages', 'Ses volcans', 'Ses lunes']],
    ] },
  { key: 'Earth', en: 'Earth', fr: 'Terre', icon: '🌍', col: '#5aa9ff',
    facts: [
      ['71 % 🌊', 'Water covers about 71 percent of the Earth. From space, it looks like a blue marble.', 'L\'eau recouvre environ 71 % de la Terre. Vue de l\'espace, elle ressemble à une bille bleue.'],
      ['🌱', 'Earth is the only planet we know that has life: plants, animals... and you!', 'La Terre est la seule planète connue où il y a de la vie : des plantes, des animaux... et toi !'],
      ['24 h', 'Earth spins once every 24 hours. That is what gives us day and night.', 'La Terre fait un tour sur elle-même en 24 heures. C\'est ce qui nous donne le jour et la nuit.'],
      ['1 🌙', 'Earth has one big Moon. Its pull makes the ocean tides go up and down.', 'La Terre a une grande Lune. Elle attire les océans et fait monter et descendre les marées.'],
    ],
    quiz: [
      ['How much of Earth is covered in water?', 'Quelle part de la Terre est couverte d\'eau ?', ['About 70%', 'About 10%', 'All of it'], ['Environ 70 %', 'Environ 10 %', 'Toute la Terre']],
      ['What does the Moon help make on Earth?', 'Que fait la Lune sur la Terre ?', ['The tides', 'The rain', 'The wind'], ['Les marées', 'La pluie', 'Le vent']],
      ['What gives us day and night?', 'Qu\'est-ce qui nous donne le jour et la nuit ?', ['Earth spinning', 'The Moon', 'The clouds'], ['La Terre qui tourne', 'La Lune', 'Les nuages']],
    ] },
  { key: 'Mars', en: 'Mars', fr: 'Mars', icon: '🔴', col: '#e0704a',
    facts: [
      ['🔴', 'Mars is red because its dust is full of rusty iron.', 'Mars est rouge parce que sa poussière est pleine de fer rouillé.'],
      ['22 km 🏔️', 'Olympus Mons on Mars is the biggest volcano in the solar system, more than twice as tall as Mount Everest.', 'Olympus Mons, sur Mars, est le plus grand volcan du système solaire, plus de deux fois plus haut que l\'Everest.'],
      ['2 🌙', 'Mars has two tiny moons, Phobos and Deimos, shaped like potatoes.', 'Mars a deux toutes petites lunes, Phobos et Deïmos, en forme de pommes de terre.'],
      ['🤖', 'Robot rovers like Curiosity and Perseverance are driving on Mars right now.', 'Des robots comme Curiosity et Perseverance roulent sur Mars en ce moment même.'],
    ],
    quiz: [
      ['Why is Mars red?', 'Pourquoi Mars est-elle rouge ?', ['Rusty dust', 'It is very hot', 'Red plants'], ['Sa poussière rouillée', 'Elle est très chaude', 'Des plantes rouges']],
      ['What is the giant volcano on Mars called?', 'Comment s\'appelle le volcan géant de Mars ?', ['Olympus Mons', 'Everest', 'Etna'], ['Olympus Mons', 'L\'Everest', 'L\'Etna']],
      ['How many moons does Mars have?', 'Combien de lunes a Mars ?', ['Two', 'None', 'Ten'], ['Deux', 'Aucune', 'Dix']],
    ] },
  { key: 'Jupiter', en: 'Jupiter', fr: 'Jupiter', icon: '🟠', col: '#e3b07a',
    facts: [
      ['👑', 'Jupiter is the biggest planet. All the other planets could fit inside it!', 'Jupiter est la plus grande planète. Toutes les autres pourraient tenir à l\'intérieur !'],
      ['🌀', 'The Great Red Spot is a storm bigger than the Earth, and it has been blowing for hundreds of years.', 'La Grande Tache rouge est une tempête plus grande que la Terre, qui souffle depuis des centaines d\'années.'],
      ['10 h', 'Jupiter spins very fast: a day there lasts only about 10 hours.', 'Jupiter tourne très vite : une journée n\'y dure qu\'environ 10 heures.'],
      ['90+ 🌙', 'Jupiter has more than 90 moons, including Ganymede, the biggest moon in the solar system.', 'Jupiter a plus de 90 lunes, dont Ganymède, la plus grande lune du système solaire.'],
    ],
    quiz: [
      ['Which is the biggest planet?', 'Quelle est la plus grande planète ?', ['Jupiter', 'Saturn', 'Earth'], ['Jupiter', 'Saturne', 'La Terre']],
      ['What is the Great Red Spot?', 'Qu\'est-ce que la Grande Tache rouge ?', ['A giant storm', 'A volcano', 'A lake'], ['Une tempête géante', 'Un volcan', 'Un lac']],
      ['How long is a day on Jupiter?', 'Combien de temps dure une journée sur Jupiter ?', ['About 10 hours', '24 hours', 'A whole year'], ['Environ 10 heures', '24 heures', 'Une année entière']],
    ] },
  { key: 'Saturn', en: 'Saturn', fr: 'Saturne', icon: '🪐', col: '#e9d39a',
    facts: [
      ['💍', 'Saturn\'s rings are made of billions of pieces of ice and rock, some as small as sand, some as big as a house.', 'Les anneaux de Saturne sont faits de milliards de morceaux de glace et de roche, certains petits comme du sable, d\'autres grands comme une maison.'],
      ['🛁', 'Saturn is so light that it would float in a giant bathtub!', 'Saturne est si légère qu\'elle flotterait dans une baignoire géante !'],
      ['🌕 Titan', 'Its biggest moon, Titan, has lakes and rivers, not of water but of liquid methane.', 'Sa plus grande lune, Titan, a des lacs et des rivières, pas d\'eau mais de méthane liquide.'],
      ['29 years|29 ans', 'Saturn takes about 29 of our years to go once around the Sun.', 'Saturne met environ 29 de nos années pour faire le tour du Soleil.'],
    ],
    quiz: [
      ['What are Saturn\'s rings made of?', 'De quoi sont faits les anneaux de Saturne ?', ['Ice and rock', 'Gas', 'Metal'], ['De glace et de roche', 'De gaz', 'De métal']],
      ['What would Saturn do in a giant bathtub?', 'Que ferait Saturne dans une baignoire géante ?', ['Float', 'Sink', 'Melt'], ['Flotter', 'Couler', 'Fondre']],
      ['What is Saturn\'s biggest moon?', 'Quelle est la plus grande lune de Saturne ?', ['Titan', 'Europa', 'Phobos'], ['Titan', 'Europe', 'Phobos']],
    ] },
  { key: 'Uranus', en: 'Uranus', fr: 'Uranus', icon: '🔵', col: '#8fe0e6',
    facts: [
      ['↪️', 'Uranus is tipped over on its side, so it rolls around the Sun like a ball.', 'Uranus est penchée sur le côté : elle roule autour du Soleil comme une balle.'],
      ['🧊', 'Uranus is an ice giant. A gas called methane gives it its blue-green colour.', 'Uranus est une géante de glace. Un gaz appelé méthane lui donne sa couleur bleu-vert.'],
      ['84 years|84 ans', 'One trip around the Sun takes 84 years, so each pole gets 42 years of sunshine, then 42 years of darkness.', 'Un tour du Soleil dure 84 ans : chaque pôle a 42 ans de soleil, puis 42 ans de nuit.'],
      ['1 🛰️', 'Only one spacecraft has ever visited Uranus: Voyager 2, in 1986.', 'Un seul vaisseau spatial a visité Uranus : Voyager 2, en 1986.'],
    ],
    quiz: [
      ['How does Uranus spin?', 'Comment tourne Uranus ?', ['On its side', 'Standing straight', 'It does not spin'], ['Couchée sur le côté', 'Bien droite', 'Elle ne tourne pas']],
      ['What gives Uranus its colour?', 'Qu\'est-ce qui donne sa couleur à Uranus ?', ['Methane gas', 'Water', 'Grass'], ['Le méthane', 'L\'eau', 'L\'herbe']],
      ['Which spacecraft visited Uranus?', 'Quel vaisseau a visité Uranus ?', ['Voyager 2', 'Apollo 11', 'The ISS'], ['Voyager 2', 'Apollo 11', 'L\'ISS']],
    ] },
  { key: 'Neptune', en: 'Neptune', fr: 'Neptune', icon: '🔷', col: '#5f7dff',
    facts: [
      ['2,000 km/h|2 000 km/h', 'Neptune has the fastest winds in the solar system, over 2,000 kilometres an hour!', 'Neptune a les vents les plus rapides du système solaire : plus de 2 000 kilomètres à l\'heure !'],
      ['🧮', 'Neptune was the first planet found with maths, before anyone saw it in a telescope.', 'Neptune est la première planète trouvée grâce aux maths, avant que quiconque la voie au télescope.'],
      ['165 years|165 ans', 'It takes 165 years to go once around the Sun.', 'Elle met 165 ans pour faire le tour du Soleil.'],
      ['🌀 Triton', 'Its biggest moon, Triton, goes around Neptune backwards, the opposite way to Neptune\'s spin.', 'Sa plus grande lune, Triton, tourne à l\'envers, dans le sens opposé à la rotation de Neptune.'],
    ],
    quiz: [
      ['Which planet has the fastest winds?', 'Quelle planète a les vents les plus rapides ?', ['Neptune', 'Earth', 'Mars'], ['Neptune', 'La Terre', 'Mars']],
      ['How was Neptune first found?', 'Comment Neptune a-t-elle été trouvée ?', ['With maths', 'By a rover', 'By accident at night'], ['Grâce aux maths', 'Par un robot', 'Par hasard, la nuit']],
      ['What is Neptune\'s biggest moon?', 'Quelle est la plus grande lune de Neptune ?', ['Triton', 'Titan', 'Io'], ['Triton', 'Titan', 'Io']],
    ] },
];

// ---------- Saved stamps (one passport per Quests explorer, or a guest passport) ----------
const who = () => SS.quests?.me?.()?.id || 'guest';
const keyOf = () => 'ms_passport_' + who();
const load = () => { try { return JSON.parse(localStorage.getItem(keyOf())) || {}; } catch { return {}; } };
const save = s => { try { localStorage.setItem(keyOf(), JSON.stringify(s)); } catch { } };
const soundOn = () => { try { return localStorage.getItem('ms_q_snd') !== '0'; } catch { return true; } };

// ---------- Styles ----------
const css = document.createElement('style');
css.textContent = `
#ppBox{position:fixed;right:16px;bottom:16px;width:330px;max-width:calc(100vw - 20px);max-height:min(470px,calc(100vh - 140px));overflow:auto;z-index:72;display:none;
  background:rgba(8,12,32,.94);border:1.5px solid rgba(255,214,107,.55);border-radius:22px;box-shadow:0 14px 50px rgba(0,0,0,.6);color:#eef1ff;
  font:13.5px/1.4 -apple-system,"Segoe UI",Roboto,sans-serif;padding:12px 12px 14px;box-sizing:border-box;backdrop-filter:blur(8px)}
#ppBox.on{display:block;animation:ppIn .3s ease}
@keyframes ppIn{from{transform:translateY(20px);opacity:0}to{transform:none;opacity:1}}
body.phone #ppBox{left:8px;right:8px;width:auto;bottom:calc(68px + env(safe-area-inset-bottom));max-height:44vh}
#ppBox .hd{display:flex;align-items:center;gap:8px;margin-bottom:10px}
#ppBox .hd b{font-size:15px;flex:1}
#ppBox .hd button{background:rgba(255,255,255,.08);border:0;color:#fff;border-radius:50%;width:28px;height:28px;font-size:13px;cursor:pointer}
#ppBox .stamps{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
#ppBox .st{aspect-ratio:1;border-radius:50%;border:2px dashed rgba(255,255,255,.25);display:flex;flex-direction:column;align-items:center;justify-content:center;
  background:rgba(255,255,255,.04);color:#cfd5f5;font-size:10px;font-weight:700;cursor:pointer;padding:0;text-align:center}
#ppBox .st span{font-size:20px;line-height:1.1}
#ppBox .st.got{border:3px solid var(--c);color:var(--c);background:rgba(255,255,255,.07);transform:rotate(-8deg);box-shadow:inset 0 0 0 3px rgba(8,12,32,.9),inset 0 0 0 5px var(--c)}
#ppBox .sub{color:#aab3d8;font-size:13px;margin:10px 2px 0}
#ppBox .big{font-size:26px;font-weight:900;color:#ffd66b;text-align:center;margin:6px 0 4px;line-height:1.1}
#ppBox .fact{font-size:14.5px;text-align:center;margin:4px 2px 10px}
#ppBox .dots{display:flex;justify-content:center;gap:6px;margin-bottom:12px}
#ppBox .dots i{width:9px;height:9px;border-radius:50%;background:rgba(255,255,255,.2)}
#ppBox .dots i.on{background:#ffd66b}
#ppBox .row{display:flex;gap:8px}
#ppBox .act{flex:1;border:0;border-radius:14px;padding:9px 8px;font-weight:800;font-size:13.5px;cursor:pointer;background:#ffd66b;color:#241a00}
#ppBox .act.ghost{background:rgba(255,255,255,.1);color:#fff}
#ppBox .q{font-size:15px;font-weight:800;text-align:center;margin:4px 0 12px}
#ppBox .opt{display:block;width:100%;margin:0 0 8px;border:1.5px solid rgba(140,180,255,.4);background:rgba(255,255,255,.05);color:#fff;border-radius:12px;padding:9px 10px;font-size:14px;font-weight:700;cursor:pointer;text-align:left}
#ppBox .opt.ok{background:rgba(80,200,120,.25);border-color:#5ad18a}
#ppBox .opt.no{background:rgba(255,90,90,.2);border-color:#ff7a7a}
#ppBox .stampBig{width:120px;height:120px;margin:6px auto 10px;border-radius:50%;border:5px solid var(--c);color:var(--c);display:flex;flex-direction:column;align-items:center;justify-content:center;
  font-weight:900;text-transform:uppercase;letter-spacing:.06em;box-shadow:inset 0 0 0 5px rgba(8,12,32,.9),inset 0 0 0 8px var(--c);animation:ppStamp .55s cubic-bezier(.2,1.6,.4,1) both;transform:rotate(-10deg)}
#ppBox .stampBig span{font-size:36px;line-height:1}
#ppBox .stampBig small{font-size:12px;opacity:.9}
@keyframes ppStamp{from{transform:scale(2.4) rotate(-25deg);opacity:0}to{transform:scale(1) rotate(-10deg);opacity:1}}
body.phone #ppBox{max-width:420px;margin:0 auto}
@media (min-width:760px){body.phone #ppBox{left:auto;right:16px;width:330px;margin:0;bottom:calc(96px + env(safe-area-inset-bottom));max-height:min(470px,calc(100vh - 150px))}}
body.pp #info,body.pp #fact,body.pp #today{display:none!important}
#ppPill{position:fixed;left:16px;bottom:34px;z-index:14;display:flex;align-items:center;gap:8px;cursor:pointer;
  background:linear-gradient(135deg,#ffd66b,#ffb347);color:#241a00;border:0;border-radius:999px;padding:10px 18px 10px 12px;
  font:800 15px -apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 6px 22px rgba(255,190,80,.45),0 2px 8px rgba(0,0,0,.5);animation:ppPulse 2.4s ease-in-out infinite}
#ppPill span{font-size:22px;line-height:1}
#ppPill small{display:block;font-weight:700;font-size:11px;opacity:.75;margin-top:1px}
#ppPill.calm{animation:none}
#ppPill.done{animation:none;background:linear-gradient(135deg,#2b3f8f,#1b2a66);color:#e8eeff;box-shadow:0 4px 14px rgba(0,0,0,.45);padding:7px 12px 7px 9px;font-size:13px}
#ppPill.done span{font-size:18px}
#ppPill .x{margin-left:4px;width:22px;height:22px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:12px;background:rgba(0,0,0,.18);opacity:.75}
#ppPill .x:hover{opacity:1}
#ppPill.off{display:none!important}
@keyframes ppPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}
body.phone #ppPill{left:10px;bottom:calc(70px + env(safe-area-inset-bottom));padding:8px 14px 8px 10px;font-size:13px}
body.pp #ppPill,body.photo #ppPill,body:is(.doc,.cinema,.lightride,.earthrise) #ppPill,body:has(#qBox.on) #ppPill,body:has(#sheet.open) #ppPill{display:none!important}`;
document.head.appendChild(css);

const box = document.createElement('div'); box.id = 'ppBox'; box.setAttribute('role', 'dialog'); document.body.appendChild(box);

// ---------- Sounds ----------
let ac;
function tone(f, d, type = 'sine', g = 0.12, at = 0) {
  if (!soundOn()) return;
  try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(f, t); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + d); } catch { }
}
const thud = () => { tone(90, 0.25, 'triangle', 0.35); tone(60, 0.3, 'sine', 0.3, 0.02); };
const yes = () => { tone(660, 0.12); tone(990, 0.18, 'sine', 0.12, 0.1); };
const nope = () => tone(220, 0.25, 'square', 0.06);
let clip = null;
const stopVoice = () => { try { clip?.pause(); } catch { } clip = null; };
function say(p, n) { stopVoice(); if (!soundOn()) return; clip = new Audio(`voice/${fr() ? 'fr' : 'en'}/pp_${p.key}_${n}.m4a?v=1`); clip.play().catch(() => { }); }

// ---------- Screens ----------
const S = { view: 'home', p: null, i: 0, score: 0, order: [], picked: null };
const name = p => (fr() ? p.fr : p.en);
const big = s => { const [a, b] = String(s).split('|'); return fr() && b ? b : a; };
const shuffle = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);

function render() {
  const st = load(), got = PLANETS.filter(p => st[p.key]).length;
  const head = (title, back) => `<div class="hd">${back ? `<button type="button" data-a="home" aria-label="${T('Back', 'Retour')}">◀</button>` : ''}<b>${title}</b><button type="button" data-a="close" aria-label="${T('Close', 'Fermer')}">✕</button></div>`;
  if (S.view === 'home') {
    box.innerHTML = head(`🛂 ${T('Planet Passport', 'Passeport des planètes')}`) +
      `<div class="stamps">${PLANETS.map(p => `<button type="button" class="st ${st[p.key] ? 'got' : ''}" style="--c:${p.col}" data-a="go" data-k="${p.key}"><span>${p.icon}</span>${esc(name(p))}</button>`).join('')}</div>
      <div class="sub">${got === 8 ? `🎓 <b>${T('Passport complete! You visited every planet.', 'Passeport complet ! Tu as visité toutes les planètes.')}</b>`
        : `${got} / 8 ${T('stamps', 'tampons')} · ${T('Tap a planet: the map flies there, you learn 4 fun facts, then answer 3 questions to win its stamp.', 'Touche une planète : la carte s\'y envole, tu découvres 4 infos, puis tu réponds à 3 questions pour gagner son tampon.')}`}</div>`;
  } else if (S.view === 'learn') {
    const p = S.p, f = p.facts[S.i];
    box.innerHTML = head(`${p.icon} ${esc(name(p))}`, true) +
      `<div class="dots">${p.facts.map((_, k) => `<i class="${k <= S.i ? 'on' : ''}"></i>`).join('')}</div>
      <div class="big">${esc(big(f[0]))}</div><div class="fact">${esc(fr() ? f[2] : f[1])}</div>
      <div class="row">${S.i ? `<button type="button" class="act ghost" data-a="prev">◀</button>` : ''}<button type="button" class="act ghost" data-a="again" aria-label="${T('Listen again', 'Réécouter')}">🔊</button>
      <button type="button" class="act" data-a="next">${S.i < 3 ? T('Next ▶', 'Suivant ▶') : T('Quiz time! 🧠', 'Place au quiz ! 🧠')}</button></div>`;
  } else if (S.view === 'quiz') {
    const p = S.p, q = p.quiz[S.i], ans = fr() ? q[3] : q[2];
    box.innerHTML = head(`🧠 ${esc(name(p))} · ${S.i + 1}/3`, true) +
      `<div class="q">${esc(fr() ? q[1] : q[0])}</div>${S.order.map(k => `<button type="button" class="opt ${S.picked == null ? '' : k === 0 ? 'ok' : k === S.picked ? 'no' : ''}" data-a="pick" data-k="${k}" ${S.picked == null ? '' : 'disabled'}>${esc(ans[k])}</button>`).join('')}
      ${S.picked == null ? '' : `<button type="button" class="act" data-a="qnext">${S.i < 2 ? T('Next question ▶', 'Question suivante ▶') : T('See my result', 'Voir mon résultat')}</button>`}`;
  } else if (S.view === 'done') {
    const p = S.p, ok = S.score >= 2;
    box.innerHTML = head(`${p.icon} ${esc(name(p))}`, true) + (ok
      ? `<div class="stampBig" style="--c:${p.col}"><span>${p.icon}</span>${esc(name(p))}<small>${new Date().toLocaleDateString(fr() ? 'fr-FR' : 'en-GB')}</small></div>
        <div class="fact">${S.score}/3 · ${T('Stamp collected! Well done, space explorer.', 'Tampon gagné ! Bravo, explorateur de l\'espace.')}</div>
        <div class="row"><button type="button" class="act" data-a="home">🛂 ${T('My passport', 'Mon passeport')}</button> <button type="button" class="act ghost" data-a="share">📣 ${T('Show a friend', 'Montrer à un ami')}</button></div>`
      : `<div class="big">${S.score}/3</div><div class="fact">${T('So close! Read the facts again and try once more.', 'Presque ! Relis les infos et essaie encore.')}</div>
        <div class="row"><button type="button" class="act" data-a="retry">🔁 ${T('Try again', 'Réessayer')}</button></div>`);
  }
}

function startLearn(key) {
  S.p = PLANETS.find(p => p.key === key); S.view = 'learn'; S.i = 0; S.score = 0;
  try { SS.flyTo(key); } catch { }
  render(); say(S.p, 1);
}
function startQuiz() { stopVoice(); S.view = 'quiz'; S.i = 0; S.score = 0; S.picked = null; S.order = shuffle([0, 1, 2]); render(); }

box.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a;
  if (a === 'close') return close();
  if (a === 'home') { stopVoice(); S.view = 'home'; render(); }
  else if (a === 'go') startLearn(b.dataset.k);
  else if (a === 'next') { if (S.i < 3) { S.i++; render(); say(S.p, S.i + 1); } else startQuiz(); }
  else if (a === 'prev') { S.i = Math.max(0, S.i - 1); render(); say(S.p, S.i + 1); }
  else if (a === 'again') say(S.p, S.i + 1);
  else if (a === 'pick') { if (S.picked != null) return; S.picked = +b.dataset.k; if (S.picked === 0) { S.score++; yes(); } else nope(); render(); }
  else if (a === 'qnext') {
    if (S.i < 2) { S.i++; S.picked = null; S.order = shuffle([0, 1, 2]); render(); }
    else { S.view = 'done'; if (S.score >= 2) { const st = load(); const first = !st[S.p.key]; st[S.p.key] = new Date().toISOString().slice(0, 10); save(st); thud(); if (first && PLANETS.every(p => st[p.key])) setTimeout(() => { tone(523, .2); tone(659, .2, 'sine', .12, .18); tone(784, .4, 'sine', .12, .36); }, 500); } render(); }
  }
  else if (a === 'share') shareStamp();
  else if (a === 'retry') { S.view = 'learn'; S.i = 0; render(); say(S.p, 1); }
});

function open() { window.track?.('passport-open', 1); try { localStorage.setItem('ms_pp_seen', '1'); localStorage.removeItem('ms_pp_pill_off'); } catch { } document.getElementById("sheet")?.classList.remove("open"); S.view = 'home'; render(); box.classList.add('on'); document.body.classList.add('pp'); }
function close() { stopVoice(); box.classList.remove('on'); document.body.classList.remove('pp'); pillLabel?.(); }
SS.passport = { open, close, PLANETS };

// ---------- Button next to Quests ----------
const btn = document.createElement('button'); btn.type = 'button'; btn.id = 'passBtn';
const label = () => { btn.textContent = `🛂 ${T('Planet Passport', 'Passeport des planètes')}`; };
label(); btn.onclick = open;
($('questBtn') || $('viewsBtn') || $('factBtn'))?.after(btn);
// ---------- Big button on the map, so young kids find it without logging in ----------
const pill = document.createElement('button'); pill.type = 'button'; pill.id = 'ppPill';
const pillLabel = () => {
  const n = PLANETS.filter(p => load()[p.key]).length, done = n === 8;
  let seen = false, off = false; try { seen = localStorage.getItem('ms_pp_seen') === '1'; off = localStorage.getItem('ms_pp_pill_off') === '1'; } catch { }
  pill.classList.toggle('done', done); pill.classList.toggle('calm', seen); pill.classList.toggle('off', off);
  pill.innerHTML = done
    ? `<span>🎓</span><div>${T('Passport complete', 'Passeport complet')}</div><b class="x" data-x="1" title="${T('Hide', 'Masquer')}">✕</b>`
    : `<span>🛂</span><div>${T('Planet Passport', 'Passeport des planètes')}<small>${n ? `${n} / 8 ${T('stamps', 'tampons')}` : T('Free · no login', 'Gratuit · sans compte')}</small></div>${seen ? `<b class="x" data-x="1" title="${T('Hide', 'Masquer')}">✕</b>` : ''}`;
};
pillLabel();
pill.onclick = e => { if (e.target.closest('[data-x]')) { try { localStorage.setItem('ms_pp_pill_off', '1'); } catch { } pillLabel(); return; } open(); }; document.body.appendChild(pill);
{ const prev = SS.setLang; if (prev) SS.setLang = (...a) => { const r = prev(...a); label(); pillLabel(); if (box.classList.contains('on')) render(); return r; }; }

// ---------- Share a stamp with a friend (link opens the same planet in the Passport) ----------
async function shareStamp() {
  const p = S.p; if (!p) return;
  const u = new URL(location.origin + '/space/'); u.searchParams.set('open', 'passport'); u.searchParams.set('planet', p.key); if (fr()) u.searchParams.set('lang', 'fr'); u.searchParams.set('ref', 'share-passport');
  const text = T(`🛂 I won the ${name(p)} stamp in the Planet Passport on Space Explorer (${S.score}/3). Can you get it too?`, `🛂 J'ai gagné le tampon ${name(p)} dans le Passeport des planètes sur Space Explorer (${S.score}/3). Tu peux l'avoir aussi ?`);
  if (SS.shareCard) return SS.shareCard({ emoji: p.icon, title: name(p), big: S.score + '/3', line: T('Stamp collected! Can you get it?', 'Tampon gagné ! Tu peux l\'avoir ?'), url: u.href, text, ev: 'passport-' + p.key });
  try { if (navigator.share) { await navigator.share({ title: 'Space Explorer', text, url: u.href }); return; } } catch (e) { if (e?.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text + ' ' + u.href); alert(T('Link copied! Send it to a friend 📣', 'Lien copié ! Envoie-le à un ami 📣')); } catch { prompt(T('Copy this link:', 'Copie ce lien :'), u.href); }
}

// ---------- Open straight from a link: ?open=passport (landing page "Play free"), optional &planet=Mars ----------
{ const q = new URLSearchParams(location.search);
  if (q.get('open') === 'passport') setTimeout(() => { open(); const k = q.get('planet'); if (k && PLANETS.some(p => p.key === k)) startLearn(k); }, 1200); }
