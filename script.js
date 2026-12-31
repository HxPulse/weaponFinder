// name, tempo, basics difficulty, optimization difficulty, main type, secondary type
const WEAPONS = `Speedshot,40,15,18,Marksman,Fighter
Headbanger,65,68,88,Fighter,Tank
Zapsicle,70,60,35,Assassin,Fighter
Venom Bow,15,18,35,Control,Marksman
Techno Fists,50,15,20,Marksman,Support
Lavashield,45,62,60,Tank,Control
Vibeshifter,35,28,55,Support,Control
Squid Blades,80,50,85,Assassin,Fighter
Wolf Stick,40,70,37,Fighter,Control
Singularity,87,90,83,Control,Fighter
Bloodsucker,92,67,82,Fighter,Assassin
Hornbow,55,65,70,Marksman,Fighter
Fancy Wrench,45,67,65,Marksman,Control
Pyro,35,65,33,Marksman,Assassin
Medicine Ball,15,37,23,Support,Tank
Stormweaver,33,67,35,Fighter,Control`
  .split('\n')
  .map((r) => {
    const [name, tempo, basics, mastery, main, sec] = r.split(',');
    return { name, tempo: +tempo, basics: +basics, mastery: +mastery, main, sec };
  });

const TYPES = ['Marksman', 'Fighter', 'Tank', 'Assassin', 'Control', 'Support'];
const STYLES = {
  // most to least important type
  'Dealing damage': ['Marksman', 'Assassin', 'Fighter', 'Control', 'Support', 'Tank'],
  'Controlling the fight': ['Control', 'Tank', 'Support', 'Fighter', 'Marksman', 'Assassin'],
  'Helping others': ['Support', 'Tank', 'Control', 'Fighter', 'Assassin', 'Marksman'],
};

// Tune the recommendation here
const WEIGHT = { types: 35, difficulty: 25, tempo: 25, style: 15 };
const MAIN = 0.7; // secondary type gets the rest
const RANK = [100, 80, 50, 20, 0]; // 1st, 2nd, 3rd/4th, 5th, 6th

const a = { exp: 50, tempo: 50, basics: 50, mastery: 50, fav: [], least: [], style: null };
const app = document.getElementById('app');
const isNew = () => a.exp <= 60,
  isPro = () => a.exp >= 40;

function typeScore(t) {
  if (a.fav[0] === t) return RANK[0];
  if (a.fav[1] === t) return RANK[1];
  if (a.least[0] === t) return RANK[4];
  if (a.least[1] === t) return RANK[3];
  return RANK[2];
}
// A type's value inside a playstyle: 100 for the top of your list, 0 for the bottom
const styleValue = (s, t) => 100 - STYLES[s].indexOf(t) * 20;
const mix = (w, f) => MAIN * f(w.main) + (1 - MAIN) * f(w.sec);

// Radar: how well the player's type ranking lines up with each playstyle, plus a Q6 bonus
function playstyle(s) {
  const w = [5, 4, 3, 2, 1, 0],
    scores = TYPES.map(typeScore).sort((x, y) => y - x);
  const got = STYLES[s].reduce((n, t, i) => n + w[i] * typeScore(t), 0);
  const max = scores.reduce((n, v, i) => n + v * w[i], 0);
  const min = scores.reduce((n, v, i) => n + v * (5 - w[i]), 0);
  return Math.round((75 * (got - min)) / (max - min) + (a.style === s ? 25 : 0));
}

function affinity(w) {
  const parts = [
    [WEIGHT.types, mix(w, typeScore)],
    [WEIGHT.tempo, 100 - Math.abs(a.tempo - w.tempo)],
    [WEIGHT.style, mix(w, (t) => styleValue(a.style, t))],
  ];
  // Difficulty averages the same weight as tempo. One slider: 20 to 30, higher the newer
  // or more experienced the player. Two sliders: 25 in total, split by experience.
  const share = (v) => (isNew() && isPro() ? v / 100 : v / 100 + 0.2);
  if (isNew())
    parts.push([WEIGHT.difficulty * share(100 - a.exp), 100 - Math.abs(a.basics - w.basics)]);
  if (isPro())
    parts.push([WEIGHT.difficulty * share(a.exp), 100 - Math.abs(a.mastery - w.mastery)]);
  return parts.reduce((n, [k, v]) => n + k * v, 0) / parts.reduce((n, [k]) => n + k, 0);
}

const STEPS = 8; // 9 tiers on every slider
const slider = (key, q, lo, hi) =>
  `${q ? `<h3>${q}</h3>` : ''}<input type="range" style="--steps: ${STEPS}" min="0" max="${STEPS}" value="${Math.round((a[key] * STEPS) / 100)}" aria-label="${q || 'Your experience'}" oninput="slide('${key}', this.value)"><div class="ends"><span>${lo}</span><span>${hi}</span></div>`;
const boxes = (list, key, labels) =>
  `<div class="grid">${list
    .map((t) => {
      const i = a[key].indexOf(t);
      return `<button class="${i < 0 ? '' : 'sel'}" onclick="pick('${key}','${t}')">${t}${i < 0 ? '' : `<br><small>${labels[i]}</small>`}</button>`;
    })
    .join('')}</div>`;

const QUESTIONS = [
  () => [
    'How much experience do you have with the game?',
    slider('exp', '', 'New player', 'Experienced player'),
  ],
  () => [
    'What pace do you enjoy?',
    slider(
      'tempo',
      'Your tempo',
      'Relaxed, not much tapping',
      'Spammy, pressing buttons all the time',
    ),
  ],
  () => [
    'Difficulty',
    (isNew()
      ? slider(
          'basics',
          'How hard should it be to learn a new weapon?',
          'Easy to understand right away',
          'Happy to take time to learn it',
        )
      : '') +
      (isPro()
        ? slider(
            'mastery',
            'How hard should it be to optimize a weapon’s DPS?',
            'Simple to play at its best',
            'Lots to master',
          )
        : ''),
  ],
  () => [
    'Pick your two favourite weapon types',
    '<p>Choose your favourite first.</p>' + boxes(TYPES, 'fav', ['Favourite', 'Second favourite']),
  ],
  () => [
    'Now pick the two you like the least',
    '<p>Choose your least favourite first.</p>' +
      boxes(
        TYPES.filter((t) => !a.fav.includes(t)),
        'least',
        ['Least favourite', 'Second least'],
      ),
  ],
  () => [
    'What is the most important to you?',
    `<div class="grid one">${Object.keys(STYLES)
      .map(
        (s) =>
          `<button class="${a.style === s ? 'sel' : ''}" onclick="chooseStyle('${s}')">${s}</button>`,
      )
      .join('')}</div>`,
  ],
];

let revealed = 0; // how many questions are on the page
let hasResults = false;
const $ = (id) => document.getElementById(id);
const isAnswered = (i) =>
  i === 3 ? a.fav.length === 2 : i === 4 ? a.least.length === 2 : i === 5 ? !!a.style : true;
const scrollToId = (id) => $(id).scrollIntoView({ behavior: 'smooth', block: 'start' });

const header = document.createElement('header');
header.innerHTML = '<b># weapon-finder</b><span></span>';
document.body.prepend(header);

// Shows which question is currently on screen
function updateHeader() {
  const passed = (id) => {
    const el = $(id);
    return el && !el.hidden && el.getBoundingClientRect().top < innerHeight * 0.6;
  };
  const current = [0, 1, 2, 3, 4, 5].filter((i) => passed(`q${i}`)).pop();
  header.querySelector('span').textContent = passed('results')
    ? 'Results'
    : current === undefined
      ? ''
      : `Question ${current + 1}/6`;
}
globalThis.onscroll = updateHeader;

function buildPage() {
  // several copies of the icon, stacked in depth, give it some thickness
  const icon3d = (name) =>
    `<span class="icon3d">${[11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]
      .map((d) => `<img src="${iconFile(name)}" alt="" style="--d:${d}" onerror="this.remove()">`)
      .join('')}</span>`;
  const cards = (tab) =>
    WEAPONS.map(
      (w) =>
        `<li><button tabindex="${tab}" onclick="openVideo('${w.name}')">${icon3d(w.name)}<b>${w.name}</b><small>${w.main} - ${w.sec}</small></button></li>`,
    ).join('');
  // the list is repeated once so that the carousel loops without a gap
  const carousel = `<div class="carousel"><div class="track"><ul>${cards(0)}</ul><ul aria-hidden="true">${cards(-1)}</ul></div></div>`;
  app.innerHTML = `<section id="welcome"><h2>Welcome to the weapon finder tool !</h2><p class="intro">There are ${WEAPONS.length} weapons in moco, let's find the one that suits you the best !</p><button class="start find" onclick="start()">Find YOUR weapon</button>${carousel}</section>${QUESTIONS.map((q, i) => `<section class="question" id="q${i}" hidden></section>`).join('')}<div id="actions" hidden></div><div id="results" hidden></div>`;
}

function drawQuestion(i) {
  const [title, body] = QUESTIONS[i]();
  const next =
    i === revealed - 1 && i < 5
      ? `<button class="go next" onclick="reveal(${i + 1})" ${isAnswered(i) ? '' : 'disabled'}>Next</button>`
      : '';
  $(`q${i}`).innerHTML = `<h2>${title}</h2><div class="panel">${body}</div>${next}`;
}

function drawActions() {
  const complete = QUESTIONS.every((q, i) => isAnswered(i));
  $('actions').hidden = revealed < 6;
  $('actions').innerHTML =
    `<button class="start find" onclick="showResults()" ${complete ? '' : 'disabled'}>${hasResults ? 'Update my results' : 'Show results'}</button>`;
}

function reveal(i) {
  revealed = i + 1;
  $(`q${i}`).hidden = false; // unhiding plays the slide-in animation
  if (i > 0) drawQuestion(i - 1); // removes the previous Next button
  drawQuestion(i);
  drawActions();
  scrollToId(`q${i}`);
}

function start() {
  if (revealed) scrollToId('q0');
  else reveal(0);
}

function slide(key, value) {
  a[key] = Math.round((value * 100) / STEPS);
  // experience decides which difficulty sliders question 3 shows
  if (key === 'exp' && revealed > 2) drawQuestion(2);
}

// Redraws the questions made of buttons, leaving sliders untouched
function redrawChoices() {
  for (let i = 3; i < revealed; i++) drawQuestion(i);
  drawActions();
}

function pick(key, t) {
  const l = a[key],
    i = l.indexOf(t);
  if (i >= 0) l.splice(i, 1);
  else if (l.length < 2) l.push(t);
  if (key === 'fav') a.least = a.least.filter((x) => !a.fav.includes(x));
  redrawChoices();
}

function chooseStyle(style) {
  a.style = style;
  redrawChoices();
}

function showResults() {
  closeVideo();
  hasResults = true;
  results();
  $('results').hidden = false;
  drawActions();
  scrollToId('results');
}

const ICON = 26; // icon size in the graphs
const iconFile = (name) => {
  const n = name.replaceAll(' ', '').toLowerCase();
  return `assets/${n[0].toUpperCase()}${n.slice(1)}.png`;
};

// Each weapon keeps a dot at its exact position. Its icon takes the closest free spot
// around that dot, so icons in a crowded area fan out instead of piling up.
function placeIcons(points, top, you) {
  const dots = [...points, you];
  const placed = [];
  const crowd = (p) => points.filter((q) => Math.hypot(p.x - q.x, p.y - q.y) < 45).length;
  // top two first (closest spots), then the most crowded weapons
  [...points]
    .sort((a, b) => top.includes(b.w) - top.includes(a.w) || crowd(b) - crowd(a))
    .forEach((p) => {
      const size = top.includes(p.w) ? ICON + 6 : ICON;
      const free = (x, y) =>
        x - size / 2 > 40 &&
        x + size / 2 < 600 &&
        y - size / 2 > 4 &&
        y + size / 2 < 432 &&
        placed.every((q) => Math.hypot(x - q.ix, y - q.iy) > (size + q.size) / 2 + 2) &&
        dots.every((q) => Math.hypot(x - q.x, y - q.y) > size / 2 + 3);
      search: for (let r = size / 2 + 5; r < 150; r += 3) {
        for (let k = 0; k < 16; k++) {
          const angle = (k * Math.PI) / 8 - Math.PI / 2;
          p.ix = p.x + r * Math.cos(angle);
          p.iy = p.y + r * Math.sin(angle);
          if (free(p.ix, p.iy)) break search;
        }
      }
      p.size = size;
      placed.push(p);
    });
  return points;
}

// Paste one YouTube link per weapon between the quotes. To start at a given moment,
// add ?t=90 (youtu.be links) or &t=90 (youtube.com/watch links) for 1 min 30 s.
const VIDEOS = {
  Speedshot: 'https://www.youtube.com/watch?v=dQKPW2inV4U&t=247s',
  Headbanger: 'https://www.youtube.com/watch?v=TvO_Zf7Gom0&t=52s',
  Zapsicle: 'https://www.youtube.com/watch?v=dQKPW2inV4U&t=23s',
  'Venom Bow': 'https://www.youtube.com/watch?v=dQKPW2inV4U&t=506s',
  'Techno Fists': 'https://www.youtube.com/watch?v=dQKPW2inV4U&t=365s',
  Lavashield: 'https://www.youtube.com/watch?v=dQKPW2inV4U&t=295s',
  Vibeshifter: 'https://www.youtube.com/watch?v=dQKPW2inV4U&t=336s',
  'Squid Blades': 'https://www.youtube.com/watch?v=pvgnQeU31A0&t=21s',
  'Wolf Stick': 'https://www.youtube.com/watch?v=pvgnQeU31A0&t=139s',
  Singularity: 'https://www.youtube.com/shorts/bUbqlVBZakQ',
  Bloodsucker: 'https://www.youtube.com/shorts/b-R5pEV4Dnk',
  Hornbow: 'https://www.youtube.com/watch?v=ujGUH-FBG1o&t=242s',
  'Fancy Wrench': 'https://www.youtube.com/watch?v=ujGUH-FBG1o&t=54s',
  Pyro: 'https://www.youtube.com/watch?v=GgeBoKDIKCM&t=230',
  'Medicine Ball': 'https://www.youtube.com/shorts/SsPkYJvgTsE',
  Stormweaver: 'https://www.youtube.com/watch?v=GgeBoKDIKCM&t=31s',
};

// Reads the video ID and start time from any usual YouTube link
function parseLink(link) {
  try {
    const url = new URL(link.trim());
    const id = url.searchParams.get('v') || url.pathname.split('/').filter(Boolean).pop();
    const time = url.searchParams.get('t') || url.searchParams.get('start') || '0';
    // accepts 90, 90s or 1m30s
    const [, h = 0, m = 0, sec = 0] = time.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/) || [];
    return /^[\w-]{11}$/.test(id) ? [id, h * 3600 + m * 60 + Number(sec)] : [];
  } catch {
    return []; // empty or not a link
  }
}

let drawer;
function closeVideo() {
  if (!drawer) return;
  drawer.remove(); // removing the player also stops the sound
  drawer = null;
}

// Reloads the player, so the clip starts over with the new setting
function toggleSound(button) {
  const frame = drawer.querySelector('iframe');
  const muted = frame.src.includes('mute=1');
  frame.src = frame.src.replace(muted ? 'mute=1' : 'mute=0', muted ? 'mute=0' : 'mute=1');
  button.textContent = muted ? 'Mute' : 'Turn sound on';
}

function openVideo(name) {
  closeVideo();
  const [id, start] = parseLink(VIDEOS[name]);
  let content = '<p>No video has been added for this weapon yet.</p>';
  if (id) {
    const link = `<p><a href="https://www.youtube.com/watch?v=${id}&t=${start}s" target="_blank" rel="noopener">Watch on YouTube</a></p>`;
    // YouTube refuses to play inside a page opened directly from disk (error 153)
    content =
      location.protocol === 'file:'
        ? `<p>To play videos here, run the site through a local server.</p>${link}`
        : `<div class="frame ${VIDEOS[name].includes('/shorts/') ? 'short' : 'wide'}"><iframe src="https://www.youtube-nocookie.com/embed/${id}?start=${start}&autoplay=1&mute=1&playsinline=1" title="${name} video" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div><button class="sound" onclick="toggleSound(this)">Turn sound on</button>${link}`;
  }
  drawer = document.createElement('aside');
  drawer.innerHTML = `<button onclick="closeVideo()">Close</button><h3>${name}</h3>${content}`;
  document.body.append(drawer);
}
globalThis.onkeydown = (e) => e.key === 'Escape' && closeVideo();

function scatter(key, title, top) {
  const X = (v) => 40 + v * 5.4;
  const Y = (v) => 430 - v * 4.1;
  const grid = [0, 20, 40, 60, 80, 100]
    .map(
      (v) =>
        `<path d="M${X(v)} 20V430M40 ${Y(v)}H580" stroke="var(--line)" stroke-opacity=".6"/><text x="${X(v)}" y="454" text-anchor="middle">${v}</text><text x="18" y="${Y(v) + 4}" text-anchor="end">${v}</text>`,
    )
    .join('');
  const points = WEAPONS.map((w) => ({ w, x: X(w[key]), y: Y(w.tempo) }));
  const icons = placeIcons(points, top, { x: X(a[key]), y: Y(a.tempo) })
    .map(({ w, x, y, ix, iy, size }) => {
      const best = top.includes(w);
      const ring = best ? `<circle class="ring" cx="${ix}" cy="${iy}" r="${size / 2 + 1}"/>` : '';
      const show = `this.closest('.panel').querySelector('.caption').textContent='${w.name}: ${w.main} - ${w.sec}'`;
      return `<g class="weapon" tabindex="0" aria-label="${w.name}" onpointerenter="${show}" onfocus="${show}" onclick="${show};openVideo('${w.name}')" onkeydown="if(event.key==='Enter')openVideo('${w.name}')"><path d="M${x} ${y}L${ix} ${iy}"/><circle class="dot" cx="${x}" cy="${y}" r="3.5"/>${ring}<image href="${iconFile(w.name)}" x="${ix - size / 2}" y="${iy - size / 2}" width="${size}" height="${size}" onerror="this.nextElementSibling.style.display='block';this.remove()"/><text x="${ix}" y="${iy + 4}" text-anchor="middle" style="display:none">${w.name}</text></g>`;
    })
    .join('');
  return `<div class="panel"><h3>${title}</h3><p></p><p class="caption" aria-live="polite"></p><div class="chart"><svg viewBox="-16 0 620 500" role="img" aria-label="${title}">${grid}<text x="280" y="488">Difficulty</text><text transform="translate(-6 250) rotate(-90)" text-anchor="middle">Tempo</text>${icons}<g class="you" transform="translate(${X(a[key])} ${Y(a.tempo)})"><path d="M0 -11L11 0L0 11L-11 0Z"/><text y="26" text-anchor="middle">YOU</text></g></svg></div></div>`;
}

function radar() {
  const axes = [
    ['Tempo', a.tempo],
    ['Experience', a.exp],
    ...Object.keys(STYLES).map((s) => [s, playstyle(s)]),
  ];
  if (isNew() && isPro())
    axes.push(['Basics difficulty', a.basics], ['Mastery difficulty', a.mastery]);
  else axes.push(['Difficulty', isNew() ? a.basics : a.mastery]);
  const pt = (i, r) => {
    const t = (i / axes.length) * 2 * Math.PI - Math.PI / 2;
    return [300 + r * Math.cos(t), 210 + r * Math.sin(t)];
  };
  const poly = (f) => axes.map((x, i) => pt(i, f(x)).join()).join(' ');
  return `<div class="panel"><h3>Your player profile</h3><svg class="radar" viewBox="-40 0 680 420" role="img" aria-label="Radar chart of your profile">${[25, 50, 75, 100].map((v) => `<polygon points="${poly(() => v * 1.5)}" fill="none" stroke="var(--line)" stroke-width="1.5"/>`).join('')}<polygon points="${poly((x) => x[1] * 1.5)}" style="fill:var(--hot)" fill-opacity=".3" stroke="var(--hot)" stroke-width="2"/>${axes
    .map(([n, v], i) => {
      const [x, y] = pt(i, 175);
      return `<text x="${x}" y="${y}" text-anchor="${x > 310 ? 'start' : x < 290 ? 'end' : 'middle'}">${n}</text>`;
    })
    .join('')}${axes
    .map(([n, v], i) => {
      const [cx, cy] = pt(i, v * 1.5),
        [x, y] = pt(i, Math.max(v * 1.5, 14) + 14);
      return `<circle cx="${cx}" cy="${cy}" r="4" style="fill:var(--hot)"/><text class="val" x="${x}" y="${y + 4}" text-anchor="middle">${v}</text>`;
    })
    .join('')}</svg></div>`;
}

function results() {
  const ranked = [...WEAPONS].sort((x, y) => affinity(y) - affinity(x)),
    top = ranked.slice(0, 2);
  const percent = (w) => affinity(w).toFixed(1);
  const icon = (w) =>
    `<img class="match-icon" src="${iconFile(w.name)}" alt="" width="40" height="40" onerror="this.remove()">`;
  // colour band: 0-25, 25-50, 50-75, 75-100
  const band = (w) => `band${Math.min(3, Math.floor(affinity(w) / 25))}`;
  const all = ranked
    .slice(2)
    .map(
      (w, i) =>
        `<li class="${band(w)}"><span>${i + 3}.</span>${icon(w)}<b>${w.name}</b><em>${percent(w)}%</em></li>`,
    )
    .join('');
  $('results').innerHTML = `<h2>Your best matches</h2>${top
    .map(
      (w, i) =>
        `<div class="panel result ${band(w)} ${i ? '' : 'first'}" tabindex="0" role="button" aria-label="Watch the ${w.name} video" onclick="openVideo('${w.name}')" onkeydown="if(event.key==='Enter')openVideo('${w.name}')"><h3><span class="name">${icon(w)}${w.name}</span> <b>${percent(w)}%</b></h3><p>${w.main} - ${w.sec}</p><div class="meter"><div style="width:${percent(w)}%"></div></div></div>`,
    )
    .join('')}
  <details class="all"><summary><span class="closed">See all matches</span><span class="opened">Hide</span></summary><ol class="panel">${all}</ol></details>
  ${isNew() ? scatter('basics', 'Pace and difficulty to pick up', top) : ''}${isPro() ? scatter('mastery', 'Pace and difficulty to master', top) : ''}${radar()}
  <nav><button onclick="scrollToId('q0')">Change my answers</button></nav>`;
}
buildPage();