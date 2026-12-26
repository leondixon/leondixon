import './styles/tokens.css';
import './styles/main.css';
import { CRAFT_ITEMS, PROJECTS, SITE, WRITING, type DocEntry } from './data/content';
import {
  Spring,
  attachDraggable,
  hasActiveSpring,
  installCssSpringCurve,
  isReducedMotion,
  setTimeScale
} from './lib/spring';

const byIdEl = <T extends HTMLElement = HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing element #${id}`);
  return el as T;
};

const root = document.documentElement;
const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

installCssSpringCurve(root);

byIdEl('siteName').textContent = SITE.name;
byIdEl('siteStatus').textContent = SITE.status;
byIdEl('siteBio').innerHTML = SITE.bioHtml;
byIdEl('mail').textContent = SITE.email;
const githubLink = byIdEl<HTMLAnchorElement>('githubLink');
githubLink.href = SITE.githubUrl;

const docs: DocEntry[] = [...PROJECTS, ...WRITING];
const findDoc = (id: string) => docs.find((d) => d.id === id);

const renderDocLink = (d: DocEntry) =>
  `<li><a href="#${d.id}"><b>${d.title}</b><span>${d.sub}</span>${d.kind === 'Work' ? `<span class="tag-line">${d.meta}</span>` : ''}</a></li>`;

byIdEl('ixWork').innerHTML = PROJECTS.map(renderDocLink).join('');
byIdEl('ixCraft').innerHTML = CRAFT_ITEMS.map(
  (c) => `<li><a href="#${c.id}"><b>${c.title}</b><span>${c.sub}</span></a></li>`
).join('');

if (WRITING.length > 0) {
  byIdEl('ixWriteCol').hidden = false;
  byIdEl('siteIndex').classList.add('cols-3');
  byIdEl('ixWrite').innerHTML = WRITING.map(renderDocLink).join('');
}

const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('.ix a'));

const tune = { k: 420, c: 34 };
const baseCfg = () => tune;
const trailCfg = () => ({ k: tune.k * 0.5, c: tune.c * 0.72 });
const sheetCfg = () => ({ k: 340, c: 36 });

const reader = byIdEl('reader');
const scrim = byIdEl('scrim');
const page = byIdEl('page');
const scrollBox = byIdEl('scroll');
const art = byIdEl('art');
const rprev = byIdEl<HTMLButtonElement>('rprev');
const rnext = byIdEl<HTMLButtonElement>('rnext');

if (docs.length <= 1) {
  rprev.hidden = true;
  rnext.hidden = true;
}

let openDoc: DocEntry | null = null;
let opener: Element | null = null;
let palOpen = false;

const sheetH = () => reader.offsetHeight + 40;
const sheet = new Spring(
  sheetH(),
  (x) => {
    reader.style.transform = `translate3d(0,${x}px,0)`;
    scrim.style.opacity = String(clamp(1 - x / sheetH(), 0, 1));
  },
  sheetCfg,
  (x) => {
    if (x > 0) reader.style.visibility = 'hidden';
  }
);
sheet.jump(sheetH());

function updateHash(id: string): void {
  try {
    history.replaceState(null, '', id ? `#${id}` : location.pathname + location.search);
  } catch {}
}

function syncLayers(): void {
  page.inert = Boolean(openDoc) || palOpen;
  reader.inert = !openDoc || palOpen;
  byIdEl('pal').inert = !palOpen;
  scrim.style.pointerEvents = openDoc ? 'auto' : 'none';
  const lock = Boolean(openDoc) || palOpen;
  if (lock !== root.classList.contains('lock')) {
    document.body.style.paddingRight = lock ? `${innerWidth - root.clientWidth}px` : '';
    root.classList.toggle('lock', lock);
  }
}

function renderDoc(d: DocEntry): void {
  const repoHtml = d.repoUrl
    ? `<a class="ul" href="${d.repoUrl}" target="_blank" rel="noreferrer">${d.repoLabel ?? 'GitHub'} ↗</a>`
    : '';
  const nextDoc = docs.length > 1 ? docs[(docs.indexOf(d) + 1) % docs.length] : null;
  const nextHtml = nextDoc
    ? `<button class="next" id="nextDoc">Next, <b class="ul">${nextDoc.title}</b></button>`
    : '';
  art.innerHTML = `<h2 id="rt">${d.title}</h2><div class="meta"><span>${d.meta}</span>${repoHtml}</div><p class="lede">${d.lede}</p>${d.body}${nextHtml}`;
  if (nextDoc) {
    byIdEl('nextDoc').onclick = () => showDoc(nextDoc.id);
  }
  scrollBox.scrollTop = 0;
}

function showDoc(id: string): void {
  const d = findDoc(id);
  if (!d) return;
  const wasOpen = openDoc;
  renderDoc(d);
  openDoc = d;
  updateHash(id);
  if (wasOpen) {
    if (!isReducedMotion()) {
      art.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' });
    }
  } else {
    opener = document.activeElement;
    if (!hasActiveSpring(sheet)) sheet.jump(sheetH());
    reader.style.visibility = 'visible';
    sheet.to(0);
  }
  syncLayers();
  scrollBox.focus({ preventScroll: true });
}

function closeDoc(v?: number): void {
  if (!openDoc) return;
  const link = links.find((a) => a.hash === `#${openDoc?.id}`);
  const back =
    opener &&
    opener instanceof HTMLElement &&
    opener !== document.body &&
    opener.isConnected &&
    !links.includes(opener as HTMLAnchorElement)
      ? opener
      : link;
  openDoc = null;
  updateHash('');
  syncLayers();
  sheet.to(sheetH(), typeof v === 'number' ? v : undefined);
  back?.focus({ preventScroll: true });
}

const stepDoc = (n: number) => {
  if (!openDoc || docs.length <= 1) return;
  showDoc(docs[(docs.indexOf(openDoc) + n + docs.length) % docs.length].id);
};

byIdEl('rclose').onclick = () => closeDoc();
rprev.onclick = () => stepDoc(-1);
rnext.onclick = () => stepDoc(1);
scrim.onclick = () => closeDoc();
attachDraggable(byIdEl('rbar'), sheet, sheetH, closeDoc);
addEventListener('resize', () => {
  if (!openDoc) sheet.jump(sheetH());
});

const tabEls = [0, 1, 2].map((i) => byIdEl<HTMLButtonElement>(`tb${i}`));
const panels = [0, 1, 2].map((i) => byIdEl(`pn${i}`));
const panelsWrap = byIdEl('panels');
const drawer = byIdEl('drawer');
const bar = byIdEl('bar');
const veil = byIdEl('veil');
const openDrawerBtn = byIdEl<HTMLButtonElement>('openDrawer');

let cur = 0;
let edgeL = 0;
let edgeR = 0;
let drawerOpen = false;
let dir = 1;
let drawerHeight = drawer.offsetHeight;

const paintBar = () => {
  bar.style.transform = `translateX(${edgeL}px) scaleX(${Math.max(2, edgeR - edgeL)})`;
};

const sL = new Spring(0, (x) => { edgeL = x; paintBar(); }, () => (dir > 0 ? trailCfg() : baseCfg()));
const sR = new Spring(0, (x) => { edgeR = x; paintBar(); }, () => (dir > 0 ? baseCfg() : trailCfg()));
const sH = new Spring(0, (x) => { panelsWrap.style.height = `${Math.max(0, x)}px`; }, baseCfg);
const sD = new Spring(
  drawerHeight + 40,
  (x) => {
    drawer.style.transform = `translate3d(0,${x}px,0)`;
    veil.style.opacity = String(clamp(1 - x / drawerHeight, 0, 1));
  },
  baseCfg,
  (x) => {
    if (x > 0) drawer.style.visibility = 'hidden';
  }
);

const barTarget = (): [number, number] => [tabEls[cur].offsetLeft, tabEls[cur].offsetLeft + tabEls[cur].offsetWidth];
const heightTarget = () => (drawerOpen ? Math.max(panels[cur].offsetHeight, drawerHeight - 8) : panels[cur].offsetHeight);

let ballAt = 0.12;
const track = byIdEl('track');
const goal = byIdEl('goal');
const ballEl = byIdEl('ball');
const ball = new Spring(
  0,
  (x, v) => {
    const s = Math.min(Math.abs(v) / 5000, 0.5);
    ballEl.style.transform = `translateX(${x}px) scale(${1 + s},${1 - s * 0.45})`;
  },
  baseCfg
);
const trackSpan = () => track.clientWidth;
function placeBall(): void {
  ball.jump(ballAt * trackSpan());
  goal.style.transform = `translateX(${ballAt * trackSpan()}px)`;
}
function aimBall(f: number): void {
  ballAt = clamp(f, 0.03, 0.97);
  goal.style.transform = `translateX(${ballAt * trackSpan()}px)`;
  ball.to(ballAt * trackSpan());
}
track.onpointerdown = (e) => {
  if (!e.button) aimBall((e.clientX - track.getBoundingClientRect().left) / trackSpan());
};
track.onkeydown = (e) => {
  const n = e.key === 'ArrowRight' ? 0.2 : e.key === 'ArrowLeft' ? -0.2 : 0;
  if (n) {
    e.preventDefault();
    aimBall(ballAt + n);
  }
};
track.onclick = (e) => {
  if (e.detail === 0) aimBall(ballAt > 0.5 ? 0.12 : 0.88);
};

function selectTab(i: number, instant = false): void {
  dir = i >= cur ? 1 : -1;
  cur = i;
  tabEls.forEach((t, j) => {
    t.setAttribute('aria-selected', String(j === i));
    t.tabIndex = j === i ? 0 : -1;
  });
  panels.forEach((p, j) => {
    p.style.setProperty('--dx', `${j < i ? -10 : 10}px`);
    p.classList.toggle('on', j === i);
  });
  const [l, r] = barTarget();
  if (instant) {
    sL.jump(l);
    sR.jump(r);
    sH.jump(heightTarget());
  } else {
    sL.to(l);
    sR.to(r);
    sH.to(heightTarget());
  }
  if (i === 1) placeBall();
}

tabEls.forEach((t, i) => {
  t.onclick = () => selectTab(i);
  t.onkeydown = (e) => {
    const n = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (n) {
      e.preventDefault();
      selectTab((i + n + 3) % 3);
      tabEls[cur].focus();
    }
  };
});

function setDrawer(on: boolean, v?: number): void {
  drawerOpen = on;
  drawer.inert = !on;
  panelsWrap.inert = on;
  if (on) drawer.style.visibility = 'visible';
  openDrawerBtn.textContent = on ? 'Close drawer' : 'Open drawer';
  sD.to(on ? 0 : drawerHeight + 40, v);
  sH.to(heightTarget());
}
openDrawerBtn.onclick = () => setDrawer(!drawerOpen);
byIdEl('closeDrawer').onclick = () => {
  setDrawer(false);
  openDrawerBtn.focus({ preventScroll: true });
};
attachDraggable(
  drawer,
  sD,
  () => drawerHeight,
  (v) => setDrawer(false, v),
  (v) => {
    const s = Math.round(Math.abs(v)).toLocaleString('en-GB');
    byIdEl('vel').textContent =
      Math.abs(v) < 20 ? 'Let go at rest' : `Released at ${s} px/s ${v > 0 ? 'down' : 'up'}`;
  }
);

function drawCurve(): void {
  let x = 0;
  let v = 0;
  let d = 'M0 140';
  for (let i = 1; i <= 800; i++) {
    v += (-tune.k * (x - 1) - tune.c * v) * 0.001;
    x += v * 0.001;
    if (i % 5 === 0) d += `L${((i / 800) * 270).toFixed(1)} ${(140 - x * 100).toFixed(1)}`;
  }
  byIdEl('curve').setAttribute('d', d);
  byIdEl('ko').textContent = String(tune.k);
  byIdEl('co').textContent = String(tune.c);
}

(['k', 'c'] as const).forEach((prop) => {
  const input = byIdEl<HTMLInputElement>(prop);
  input.addEventListener('input', () => {
    tune[prop] = Number(input.value);
    drawCurve();
  });
});

const slowToggle = byIdEl<HTMLInputElement>('slow');
slowToggle.onchange = () => {
  setTimeScale(slowToggle.checked ? 0.2 : 1);
};

const shortcuts: Array<[string, string[], string[], string]> = [
  [
    'Move through a list',
    ['J', 'K'],
    ['j', 'k'],
    'Your fingers already rest there, so moving never costs a reach for the arrows. Selection doesn’t animate: hold the key down and each step would still be moving when the next one lands.'
  ],
  [
    'Open what’s selected',
    ['↵'],
    ['Enter'],
    'Rows are real buttons, so Enter comes free from the browser and screen readers announce the state correctly.'
  ],
  [
    'Go back one level',
    ['Esc'],
    ['Escape'],
    'Escape closes only the newest layer: palette, then reading sheet, then drawer, then an open row. Focus returns to wherever you came from.'
  ],
  [
    'Find anything',
    [isMac ? '⌘K' : 'Ctrl K'],
    ['mod'],
    'One box for every project, craft demo and action. Slash opens it as well, for keyboards where a chord is awkward.'
  ],
  [
    'Switch paper',
    ['T'],
    ['t'],
    'Changing theme is rare, but people like to do it repeatedly when they find it. It gets a single letter and a short crossfade.'
  ]
];

const klist = byIdEl('klist');
klist.innerHTML = shortcuts
  .map(
    (s, i) =>
      `<button class="krow" aria-expanded="false" aria-controls="kb${i}"><span>${s[0]}</span>${s[1]
        .map((c, j) => `<kbd data-k="${s[2][j]}">${c}</kbd>`)
        .join('')}</button><div class="kbody" id="kb${i}"><div><p>${s[3]}</p></div></div>`
  )
  .join('');

const rows = Array.from(document.querySelectorAll<HTMLButtonElement>('.krow'));
let row = 0;

function setRow(i: number, focus = false): void {
  row = clamp(i, 0, rows.length - 1);
  rows.forEach((r, j) => {
    r.toggleAttribute('data-cur', j === row);
    r.tabIndex = j === row ? 0 : -1;
  });
  if (focus) {
    rows[row].focus({ preventScroll: true });
    rows[row].scrollIntoView({ block: 'nearest' });
  }
}

function expandRow(i: number): void {
  rows.forEach((r, j) => r.setAttribute('aria-expanded', String(j === i)));
}

const expandedRow = () => rows.findIndex((r) => r.getAttribute('aria-expanded') === 'true');

rows.forEach((r, i) => {
  r.onclick = () => {
    setRow(i);
    expandRow(expandedRow() === i ? -1 : i);
  };
  r.onfocus = () => setRow(i);
  r.onpointermove = () => {
    if (row !== i && !klist.contains(document.activeElement)) setRow(i);
  };
});
setRow(0);

const keyNames: Record<string, string> = {
  j: 'J',
  k: 'K',
  Enter: '↵',
  Escape: 'Esc',
  t: 'T',
  mod: isMac ? '⌘K' : 'Ctrl K'
};
document.querySelectorAll<HTMLElement>('[data-k="mod"]').forEach((n) => {
  n.textContent = keyNames.mod;
});

const caps = (k: string) => document.querySelectorAll<HTMLElement>(`[data-k="${k}"]`);
const lift: Record<string, number> = {};
const releaseKey = (k: string) => caps(k).forEach((n) => n.classList.remove('down'));

function pressKey(k: string, stamp?: number): void {
  if (!keyNames[k]) return;
  caps(k).forEach((n) => n.classList.add('down'));
  clearTimeout(lift[k]);
  lift[k] = window.setTimeout(() => releaseKey(k), k === 'mod' || stamp == null ? 160 : 900);
  if (stamp != null) {
    requestAnimationFrame(() => {
      byIdEl('lat').textContent = `${keyNames[k]}, next frame in ${Math.max(1, Math.round(performance.now() - stamp))} ms`;
    });
  }
}

document.querySelectorAll<HTMLButtonElement>('[data-press]').forEach((b) => {
  b.onclick = () => {
    const k = b.dataset.press ?? '';
    pressKey(k);
    if (k === 'j') setRow(row + 1);
    else if (k === 'k') setRow(row - 1);
    else if (k === 'Enter') expandRow(row);
    else if (k === 'Escape') expandRow(-1);
    else openPal();
  };
});

function inExplorer(): boolean {
  const a = document.activeElement;
  if (byIdEl('keys').contains(a)) return true;
  if (a && a !== document.body) return false;
  const r = klist.getBoundingClientRect();
  const ix = byIdEl('siteIndex').getBoundingClientRect();
  return r.top < innerHeight * 0.8 && r.bottom > 80 && ix.bottom < 120;
}

const demoFocus: Record<string, () => HTMLElement> = {
  tabs: () => tabEls[cur],
  keys: () => rows[row],
  polish: () => byIdEl('play')
};

function go(id: string): void {
  if (findDoc(id)) {
    showDoc(id);
    return;
  }
  byIdEl(id).scrollIntoView({ behavior: isReducedMotion() ? 'auto' : 'smooth', block: 'center' });
  demoFocus[id]?.().focus({ preventScroll: true });
}

links.forEach((a) => {
  a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    go(a.hash.slice(1));
  });
});

function moveIndex(n: number): void {
  const i = links.indexOf(document.activeElement as HTMLAnchorElement);
  links[i < 0 ? (n > 0 ? 0 : links.length - 1) : clamp(i + n, 0, links.length - 1)]?.focus();
}

function setTheme(t: 'light' | 'dark'): void {
  root.dataset.theme = t;
  byIdEl('theme').setAttribute('aria-label', `Switch to ${t === 'dark' ? 'light' : 'dark'} mode`);
  try {
    localStorage.setItem('theme', t);
  } catch {}
}

function toggleTheme(): void {
  const t: 'light' | 'dark' = root.dataset.theme === 'dark' ? 'light' : 'dark';
  const docWithVt = document as Document & {
    startViewTransition?: (cb: () => void) => { finished: Promise<void> };
  };
  if (!docWithVt.startViewTransition || isReducedMotion()) {
    setTheme(t);
    return;
  }
  root.classList.add('theming');
  docWithVt.startViewTransition(() => setTheme(t)).finished.finally(() => root.classList.remove('theming'));
}

try {
  const saved = localStorage.getItem('theme');
  if (saved === 'dark' || saved === 'light') setTheme(saved);
} catch {}
byIdEl('theme').onclick = toggleTheme;

const stage = byIdEl('stage');
const seg = byIdEl('seg');
seg.onclick = (e) => {
  const b = (e.target as HTMLElement | null)?.closest('button');
  if (!b) return;
  const val = b.dataset.v ?? 'polished';
  seg.dataset.v = val;
  Array.from(seg.children).forEach((n) => n.setAttribute('aria-pressed', String(n === b)));
  stage.classList.toggle('raw', val === 'raw');
  stage.classList.toggle('polished', val === 'polished');
};

const guidesToggle = byIdEl<HTMLInputElement>('guides');
guidesToggle.onchange = () => stage.classList.toggle('guides', guidesToggle.checked);

let playing = false;
let pos = 0;
let pt = 0;

function tick(now: number): void {
  if (!playing) return;
  pos = Math.min(30, pos + Math.max(0, now - pt) / 1000);
  pt = now;
  byIdEl('tm').textContent = `0:${pos.toFixed(1).padStart(4, '0')}`;
  byIdEl('prog').style.transform = `scaleX(${pos / 30})`;
  if (pos >= 30) setPlay(false);
  else requestAnimationFrame(tick);
}

function setPlay(on: boolean): void {
  playing = on;
  byIdEl('play').setAttribute('aria-label', on ? 'Pause' : 'Play');
  stage.querySelector('.g-play')?.classList.toggle('hide', on);
  stage.querySelector('.g-pause')?.classList.toggle('hide', !on);
  if (on) {
    if (pos >= 30) pos = 0;
    pt = performance.now();
    requestAnimationFrame(tick);
  }
}
byIdEl('play').onclick = () => setPlay(!playing);

interface PaletteAction {
  group: string;
  title: string;
  sub: string;
  words: string;
  run: () => void;
}

const jump = (id: string) => {
  if (openDoc) closeDoc();
  go(id);
};

function copyMail(): void {
  const say = (t: string) => {
    byIdEl('mailed').textContent = t;
    window.setTimeout(() => {
      byIdEl('mailed').textContent = '';
    }, 2000);
  };
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(SITE.email).then(
      () => say('Copied.'),
      () => say('Couldn’t reach the clipboard.')
    );
  } else {
    say('Couldn’t reach the clipboard.');
  }
}
byIdEl('mail').onclick = copyMail;

const actions: PaletteAction[] = [
  ...docs.map((d) => ({
    group: d.kind,
    title: d.title,
    sub: d.kind === 'Work' ? d.meta : d.sub,
    words: `${d.sub} ${d.lede}`,
    run: () => showDoc(d.id)
  })),
  ...CRAFT_ITEMS.map((c) => ({
    group: 'Craft',
    title: c.title,
    sub: 'Demo',
    words: c.words,
    run: () => jump(c.id)
  })),
  {
    group: 'Actions',
    title: 'Open Roger on GitHub',
    sub: 'github.com/leondixon/roger',
    words: 'repo code source',
    run: () => window.open('https://github.com/leondixon/roger', '_blank', 'noopener,noreferrer')
  },
  {
    group: 'Actions',
    title: 'Switch theme',
    sub: 'T',
    words: 'dark light mode',
    run: toggleTheme
  },
  {
    group: 'Actions',
    title: 'Toggle slow motion',
    sub: 'Five times slower',
    words: 'speed animation',
    run: () => {
      slowToggle.checked = !slowToggle.checked;
      setTimeScale(slowToggle.checked ? 0.2 : 1);
    }
  },
  {
    group: 'Actions',
    title: 'Copy email address',
    sub: SITE.email,
    words: 'contact hello mail',
    run: copyMail
  }
];

const qInput = byIdEl<HTMLInputElement>('q');
const plist = byIdEl('plist');
let palBack: Element | null = null;
let hits: Array<{ a: PaletteAction; m: { s: number; at: number[] } }> = [];
let sel = 0;

function matchAction(item: PaletteAction, q: string): { s: number; at: number[] } | null {
  if (!q) return { s: 0, at: [] };
  const t = item.title.toLowerCase();
  const i = t.indexOf(q);
  if (i >= 0) {
    return { s: i === 0 ? 100 : t[i - 1] === ' ' ? 80 : 60, at: [...q].map((_, j) => i + j) };
  }
  if (`${item.sub} ${item.words} ${item.group}`.toLowerCase().includes(q)) return { s: 40, at: [] };
  const at: number[] = [];
  let p = -1;
  for (const ch of q) {
    p = t.indexOf(ch, p + 1);
    if (p < 0) return null;
    at.push(p);
  }
  return at[at.length - 1] - at[0] <= q.length * 2 ? { s: 20, at } : null;
}

function pick(i: number, scroll = false): void {
  sel = i;
  plist.querySelectorAll('.pi').forEach((n, j) => n.setAttribute('aria-selected', String(j === i)));
  const n = document.getElementById(`o${i}`);
  if (n) qInput.setAttribute('aria-activedescendant', `o${i}`);
  else qInput.removeAttribute('aria-activedescendant');
  if (scroll && n) {
    if (i === 0) plist.scrollTop = 0;
    else n.scrollIntoView({ block: 'nearest' });
  }
}

function filterPalette(): void {
  const q = qInput.value.trim().toLowerCase();
  hits = actions
    .map((a) => ({ a, m: matchAction(a, q) }))
    .filter((h): h is { a: PaletteAction; m: { s: number; at: number[] } } => h.m !== null);
  if (q) hits.sort((x, y) => y.m.s - x.m.s);
  sel = 0;
  let g = '';
  plist.innerHTML =
    hits
      .map((h, i) => {
        const head = !q && h.a.group !== g ? `<div class="pg" role="presentation">${(g = h.a.group)}</div>` : '';
        const title = [...h.a.title]
          .map((c, j) => (h.m.at.includes(j) ? `<mark>${c}</mark>` : c))
          .join('')
          .replace(/<\/mark><mark>/g, '');
        return `${head}<div class="pi" role="option" id="o${i}" data-i="${i}"><span>${title}</span><small>${h.a.sub}</small></div>`;
      })
      .join('') || '<div class="none">Nothing here by that name.</div>';
  plist.scrollTop = 0;
  pick(0);
}

function openPal(): void {
  if (palOpen) return;
  palBack = document.activeElement;
  palOpen = true;
  qInput.value = '';
  filterPalette();
  syncLayers();
  byIdEl('pal').classList.add('on');
  qInput.focus();
}

function closePal(restore = true): void {
  if (!palOpen) return;
  palOpen = false;
  byIdEl('pal').classList.remove('on');
  syncLayers();
  if (restore) {
    if (palBack && palBack instanceof HTMLElement && palBack !== document.body) {
      palBack.focus({ preventScroll: true });
    } else {
      qInput.blur();
    }
  }
}

function runHit(i: number): void {
  const h = hits[i];
  if (!h) return;
  closePal();
  h.a.run();
}

byIdEl('openPal').onclick = openPal;
qInput.oninput = filterPalette;
qInput.onkeydown = (e) => {
  if (e.isComposing) return;
  const n =
    e.key === 'ArrowDown' || (e.ctrlKey && e.key === 'n')
      ? 1
      : e.key === 'ArrowUp' || (e.ctrlKey && e.key === 'p')
        ? -1
        : 0;
  if (n && hits.length) {
    e.preventDefault();
    pick((sel + n + hits.length) % hits.length, true);
  } else if (e.key === 'Enter') {
    e.preventDefault();
    runHit(sel);
  } else if (e.key === 'Tab') {
    e.preventDefault();
  }
};
plist.onpointermove = (e) => {
  const n = (e.target as HTMLElement | null)?.closest<HTMLElement>('.pi');
  if (n && Number(n.dataset.i) !== sel) pick(Number(n.dataset.i));
};
plist.onpointerdown = (e) => e.preventDefault();
plist.onclick = (e) => {
  const n = (e.target as HTMLElement | null)?.closest<HTMLElement>('.pi');
  if (n) runHit(Number(n.dataset.i));
};
byIdEl('pal').onclick = (e) => {
  if (e.target === byIdEl('pal')) closePal();
};

addEventListener('keydown', (e) => {
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if ((isMac ? e.metaKey : e.ctrlKey) && key === 'k') {
    e.preventDefault();
    pressKey('mod', e.timeStamp);
    if (palOpen) closePal();
    else openPal();
    return;
  }
  if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
  const target = e.target as HTMLElement | null;
  const typing = Boolean(target?.matches?.('input[type="text"]'));
  if (!typing || key === 'Escape') pressKey(key, e.timeStamp);
  if (key === 'Escape') {
    if (palOpen) closePal();
    else if (openDoc) closeDoc();
    else if (drawerOpen) {
      setDrawer(false);
      openDrawerBtn.focus({ preventScroll: true });
    } else if (expandedRow() >= 0) expandRow(-1);
    else if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    return;
  }
  if (typing || palOpen) return;
  if (key === '/') {
    e.preventDefault();
    openPal();
    return;
  }
  if (key === 't') {
    if (!e.repeat) toggleTheme();
    return;
  }
  const n = key === 'j' ? 1 : key === 'k' ? -1 : 0;
  if (openDoc) {
    if (n && !e.repeat) stepDoc(n);
    return;
  }
  if (n) {
    e.preventDefault();
    if (inExplorer()) setRow(klist.contains(document.activeElement) ? row + n : row, true);
    else moveIndex(n);
  } else if (klist.contains(document.activeElement) && (key === 'ArrowDown' || key === 'ArrowUp')) {
    e.preventDefault();
    setRow(row + (key === 'ArrowDown' ? 1 : -1), true);
  }
});
addEventListener('keyup', (e) => releaseKey(e.key.length === 1 ? e.key.toLowerCase() : e.key));

drawCurve();
drawer.inert = true;
sD.jump(drawerHeight + 40);
selectTab(0, true);

const tabbar = byIdEl('tframe').querySelector('.tabbar');
if (tabbar) {
  new ResizeObserver(() => {
    drawerHeight = drawer.offsetHeight;
    if (!drawerOpen && !hasActiveSpring(sD)) sD.jump(drawerHeight + 40);
    const [l, r] = barTarget();
    if (!hasActiveSpring(sL)) {
      sL.jump(l);
      sR.jump(r);
    }
    if (!hasActiveSpring(sH)) sH.jump(heightTarget());
    if (cur === 1 && !hasActiveSpring(ball)) placeBall();
  }).observe(tabbar);
}

if (location.hash.length > 1) {
  const initialId = location.hash.slice(1);
  if (findDoc(initialId)) showDoc(initialId);
}
