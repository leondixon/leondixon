import './styles/tokens.css';
import './styles/main.css';
import {
  BUILD_NOTES,
  FLOW_CASES,
  LOOP_STEPS,
  OCTAVE_SPEECH_ENVELOPE,
} from './data/content';

const root = document.documentElement;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

function initTheme(): (theme: 'light' | 'dark') => void {
  const themeLabels = Array.from(document.querySelectorAll<HTMLElement>('[data-theme-label]'));
  const setTheme = (theme: 'light' | 'dark') => {
    root.dataset.theme = theme;
    themeLabels.forEach((el) => {
      el.textContent = theme === 'dark' ? 'Light' : 'Dark';
    });
    try {
      localStorage.setItem('ld_theme', theme);
    } catch {
      // Ignore storage access errors in private contexts.
    }
  };

  try {
    const saved = localStorage.getItem('ld_theme');
    if (saved === 'dark' || saved === 'light') {
      setTheme(saved);
    }
  } catch {
    // Ignore storage access errors in private contexts.
  }

  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
    });
  });

  return setTheme;
}

function initScrollSpy(): void {
  const navLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-nav]'));
  const sections = navLinks
    .map((a) => (a.dataset.nav ? document.getElementById(a.dataset.nav) : null))
    .filter((el): el is HTMLElement => el !== null);

  if (!sections.length) return;

  const setActiveNav = (id: string) => {
    navLinks.forEach((a) => a.classList.toggle('active', a.dataset.nav === id));
  };

  const syncScrollSpy = () => {
    const atBottom =
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;
    if (atBottom) {
      setActiveNav(sections[sections.length - 1].id);
      return;
    }
    const anchorY = window.scrollY + 140;
    let current = sections[0].id;
    for (const sec of sections) {
      if (sec.offsetTop <= anchorY) current = sec.id;
    }
    setActiveNav(current);
  };

  window.addEventListener('scroll', syncScrollSpy, { passive: true });
  window.addEventListener('resize', syncScrollSpy, { passive: true });
  navLinks.forEach((a) => {
    a.addEventListener('click', () => {
      if (a.dataset.nav) setActiveNav(a.dataset.nav);
    });
  });
  syncScrollSpy();
}

function initLoopDiagram(): void {
  const RX = 116;
  const RY = 68;
  const CX = 170;
  const CY = 102;
  const STEP_MS = 2400;

  const nodes = Array.from(document.querySelectorAll<SVGGElement>('.loop-node'));
  const loopChips = Array.from(document.querySelectorAll<HTMLButtonElement>('#loopChips [data-loop-chip]'));
  const loopDot = document.getElementById('loopDot');
  const loopArc = document.getElementById('loopArc');
  const loopCaption = document.getElementById('loopCaption');
  const loopPill = document.getElementById('loopStepPill');

  if (!loopDot || !loopArc || !loopCaption || !loopPill || !nodes.length) return;

  let loopIdx = 0;
  let loopLocked = false;
  let loopHover = false;
  let loopPhase = 0;

  const ellipsePt = (deg: number): [number, number] => {
    const rad = (deg * Math.PI) / 180;
    return [CX + RX * Math.cos(rad), CY + RY * Math.sin(rad)];
  };

  const buildArc = (startDeg: number, endDeg: number): string => {
    const steps = 18;
    let d = '';
    for (let k = 0; k <= steps; k++) {
      const deg = startDeg + ((endDeg - startDeg) * k) / steps;
      const [x, y] = ellipsePt(deg);
      d += (k === 0 ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1) + ' ';
    }
    return d.trim();
  };

  const updateLoopPill = () => {
    const base = `0${loopIdx + 1} / 06`;
    loopPill.textContent = loopLocked ? `${base} · Resume` : base;
    loopPill.classList.toggle('paused', loopLocked);
  };

  const showLoopStep = (i: number) => {
    loopIdx = i;
    const step = LOOP_STEPS[i];
    nodes.forEach((n, j) => n.classList.toggle('active', j === i));
    loopChips.forEach((btn, j) => {
      btn.classList.toggle('active', j === i);
      btn.classList.toggle('terra', j === i);
    });
    updateLoopPill();
    loopCaption.innerHTML = `<strong>${step.label}:</strong> ${step.text}`;
    const prev = LOOP_STEPS[(i - 1 + LOOP_STEPS.length) % LOOP_STEPS.length];
    const delta = ((step.angle - prev.angle + 540) % 360) - 180;
    loopArc.setAttribute('d', buildArc(prev.angle, prev.angle + delta));
    loopDot.setAttribute('opacity', '0');
  };

  loopChips.forEach((btn, i) => {
    btn.addEventListener('click', () => {
      loopLocked = true;
      loopPhase = i;
      showLoopStep(i);
    });
  });

  nodes.forEach((n, i) => {
    n.addEventListener('pointerenter', () => {
      loopHover = true;
      loopPhase = i;
      showLoopStep(i);
    });
    n.addEventListener('pointerleave', () => {
      loopHover = false;
    });
    n.addEventListener('click', () => {
      loopLocked = true;
      loopPhase = i;
      showLoopStep(i);
    });
    n.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        loopLocked = true;
        loopPhase = i;
        showLoopStep(i);
      }
    });
  });

  loopPill.addEventListener('click', () => {
    loopLocked = !loopLocked;
    if (!loopLocked) loopPhase = loopIdx;
    updateLoopPill();
  });

  let lastLoopT = performance.now();
  const animateLoop = (now: number) => {
    const dt = Math.max(0, now - lastLoopT);
    lastLoopT = now;
    if (!loopLocked && !loopHover && !reduced.matches) {
      loopPhase += dt / STEP_MS;
      const idx =
        ((Math.floor(loopPhase) % LOOP_STEPS.length) + LOOP_STEPS.length) %
        LOOP_STEPS.length;
      const frac = loopPhase - Math.floor(loopPhase);
      if (idx !== loopIdx) showLoopStep(idx);
      if (frac > 0.68) {
        const t = (frac - 0.68) / 0.32;
        const smooth = t * t * (3 - 2 * t);
        const a0 = LOOP_STEPS[idx].angle;
        const a1 = LOOP_STEPS[(idx + 1) % LOOP_STEPS.length].angle;
        const delta = ((a1 - a0 + 540) % 360) - 180;
        const deg = a0 + delta * smooth;
        const [x, y] = ellipsePt(deg);
        loopDot.setAttribute('cx', x.toFixed(1));
        loopDot.setAttribute('cy', y.toFixed(1));
        loopDot.setAttribute('opacity', '1');
        loopArc.setAttribute('d', buildArc(a0, deg));
      } else {
        loopDot.setAttribute('opacity', '0');
      }
    }
    requestAnimationFrame(animateLoop);
  };

  showLoopStep(0);
  requestAnimationFrame(animateLoop);
}

function initFlowDiagram(): void {
  const FLOW_MS = 2800;

  const flowItem = document.getElementById('flowItem');
  const flowCaption = document.getElementById('flowCaption');
  const flowPacket = document.getElementById('flowPacket');
  const flowGate = document.getElementById('flowGate');
  const flowPill = document.getElementById('flowPill');
  const boxIn = document.getElementById('boxIn');
  const pathIn = document.getElementById('pathIn');
  const pathSafe = document.getElementById('pathSafe');
  const pathHard = document.getElementById('pathHard');
  const verdictSafe = document.getElementById('verdictSafe');
  const verdictHard = document.getElementById('verdictHard');
  const destSafe = document.getElementById('destSafe');
  const destHard = document.getElementById('destHard');
  const flowChips = Array.from(document.querySelectorAll<HTMLButtonElement>('#flowChips [data-case]'));

  if (
    !flowItem ||
    !flowCaption ||
    !flowPacket ||
    !flowGate ||
    !flowPill ||
    !boxIn ||
    !pathIn ||
    !pathSafe ||
    !pathHard ||
    !verdictSafe ||
    !verdictHard ||
    !destSafe ||
    !destHard
  ) {
    return;
  }

  let flowT = 0;
  let flowIdx = -1;
  let flowLocked = false;
  let lastFlowT = performance.now();

  const sampleBezier = (p0: number, p1: number, p2: number, p3: number, t: number): number => {
    const u = 1 - t;
    return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
  };

  const updateFlowPill = () => {
    flowPill.textContent = flowLocked ? 'Paused · Resume' : 'Illustrative';
    flowPill.classList.toggle('paused', flowLocked);
  };

  const renderFlowState = (idx: number, p: number) => {
    const item = FLOW_CASES[idx];
    if (idx !== flowIdx) {
      flowIdx = idx;
      flowItem.textContent = item.name;
      flowCaption.innerHTML = `<strong>${item.name}:</strong> ${item.text}`;
      flowPacket.setAttribute('fill', item.safe ? 'var(--sage)' : 'var(--terra)');
      flowChips.forEach((btn, j) => {
        btn.classList.toggle('active', j === idx);
        btn.classList.toggle('safe', j === idx && item.safe);
        btn.classList.toggle('hard', j === idx && !item.safe);
      });
    }

    const accent = item.safe ? 'var(--sage)' : 'var(--terra)';
    boxIn.classList.toggle('lit', p < 0.34);
    pathIn.setAttribute('stroke', p < 0.34 ? 'var(--ink)' : 'var(--line-2)');
    pathIn.setAttribute('stroke-width', p < 0.34 ? '2.2' : '1.5');

    const inGate = p >= 0.28 && p < 0.50;
    const routed = p >= 0.44;
    flowGate.classList.toggle('gate-safe', (inGate || routed) && item.safe);
    flowGate.classList.toggle('gate-hard', (inGate || routed) && !item.safe);

    verdictSafe.classList.toggle('on', routed && item.safe);
    verdictHard.classList.toggle('on', routed && !item.safe);

    pathSafe.setAttribute('stroke', routed && item.safe ? 'var(--sage)' : 'var(--line)');
    pathSafe.setAttribute('stroke-width', routed && item.safe ? '2.4' : '1.4');
    pathHard.setAttribute('stroke', routed && !item.safe ? 'var(--terra)' : 'var(--line)');
    pathHard.setAttribute('stroke-width', routed && !item.safe ? '2.4' : '1.4');

    const landed = p >= 0.72;
    destSafe.classList.toggle('active-safe', landed && item.safe);
    destHard.classList.toggle('active-hard', landed && !item.safe);

    let x = 96;
    let y = 102;
    let showDot = false;
    if (p < 0.28) {
      const t = p / 0.28;
      x = 96 + (136 - 96) * t;
      y = 102;
      showDot = true;
    } else if (p >= 0.44 && p < 0.76) {
      const t = (p - 0.44) / 0.32;
      const s = t * t * (3 - 2 * t);
      x = sampleBezier(196, 218, 218, 240, s);
      y = sampleBezier(102, 102, item.safe ? 54 : 150, item.safe ? 54 : 150, s);
      showDot = true;
    }

    flowPacket.setAttribute('fill', accent);
    flowPacket.setAttribute('opacity', showDot ? '1' : '0');
    flowPacket.setAttribute('cx', x.toFixed(1));
    flowPacket.setAttribute('cy', y.toFixed(1));
  };

  flowChips.forEach((btn, i) => {
    btn.addEventListener('click', () => {
      flowLocked = true;
      flowT = i + 0.85;
      updateFlowPill();
      renderFlowState(i, 0.85);
    });
  });

  flowPill.addEventListener('click', () => {
    flowLocked = !flowLocked;
    if (!flowLocked) flowT = Math.max(0, flowIdx);
    updateFlowPill();
  });

  const animateFlow = (now: number) => {
    const dt = Math.max(0, now - lastFlowT);
    lastFlowT = now;
    if (!flowLocked && !reduced.matches) {
      flowT += dt / FLOW_MS;
      const idx =
        ((Math.floor(flowT) % FLOW_CASES.length) + FLOW_CASES.length) % FLOW_CASES.length;
      const p = flowT - Math.floor(flowT);
      renderFlowState(idx, p);
    }
    requestAnimationFrame(animateFlow);
  };

  renderFlowState(0, 0.85);
  requestAnimationFrame(animateFlow);
}

function initRogerVideo(): void {
  const rogerVideo = document.getElementById('rogerVideo') as HTMLVideoElement | null;
  const rogerPlayBtn = document.getElementById('rogerPlayBtn');
  if (!rogerVideo || !rogerPlayBtn) return;

  rogerPlayBtn.addEventListener('click', () => {
    rogerVideo.controls = true;
    rogerPlayBtn.classList.add('playing');
    void rogerVideo.play().catch(() => {});
  });

  rogerVideo.addEventListener('ended', () => {
    rogerVideo.controls = false;
    rogerPlayBtn.classList.remove('playing');
  });
}

function initOctaveHud(): void {
  const octBarsEl = document.getElementById('octaveBars');
  const octStatusEl = document.getElementById('octaveStatus');
  const octStatusText = document.getElementById('octaveStatusText');
  if (!octBarsEl || !octStatusEl || !octStatusText) return;

  const octBars = Array.from(octBarsEl.querySelectorAll<HTMLElement>('.octave-bar'));
  if (octBars.length !== 12) return;

  const octLevels = new Array<number>(12).fill(0.08);
  let octTick = 0;

  const paintOctaveBars = () => {
    for (let i = 0; i < octBars.length; i++) {
      const h = Math.max(4, octLevels[i] * 22);
      octBars[i].style.height = `${h.toFixed(1)}px`;
    }
  };

  for (let i = 0; i < 12; i++) {
    octLevels[i] = OCTAVE_SPEECH_ENVELOPE[i + 2];
  }
  paintOctaveBars();

  if (reduced.matches) return;

  window.setInterval(() => {
    const cycleTick = octTick % 74;
    if (cycleTick < 52) {
      if (octBarsEl.hidden) {
        octBarsEl.hidden = false;
        octStatusEl.hidden = true;
      }
      const raw = OCTAVE_SPEECH_ENVELOPE[cycleTick % OCTAVE_SPEECH_ENVELOPE.length];
      const meter = Math.max(0.08, Math.pow(raw, 0.85));
      octLevels.shift();
      octLevels.push(meter);
      paintOctaveBars();
    } else if (cycleTick < 64) {
      if (!octBarsEl.hidden || octStatusText.textContent !== 'Transcribing') {
        octBarsEl.hidden = true;
        octStatusEl.hidden = false;
        octStatusText.textContent = 'Transcribing';
      }
    } else if (!octBarsEl.hidden || octStatusText.textContent !== 'Polishing') {
      octBarsEl.hidden = true;
      octStatusEl.hidden = false;
      octStatusText.textContent = 'Polishing';
    }
    octTick++;
  }, 60);
}

function initBuildSheet(setTheme: (theme: 'light' | 'dark') => void): void {
  const sheet = document.getElementById('sheet');
  const scrim = document.getElementById('scrim');
  const sheetBody = document.getElementById('sheetBody');
  const sheetClose = document.getElementById('sheetClose');
  if (!sheet || !scrim || !sheetBody || !sheetClose) return;

  const openSheet = (id: string) => {
    const note = BUILD_NOTES[id];
    if (!note) return;
    const linkHtml = note.link
      ? `<a class="link-ul" href="${note.link.href}" target="_blank" rel="noreferrer">${note.link.label}</a>`
      : '';
    sheetBody.innerHTML = `<h2 id="sheetTitle">${note.title}</h2><div class="s-meta"><span>${note.meta}</span>${linkHtml}</div>${note.html}`;
    sheet.hidden = false;
    requestAnimationFrame(() => {
      sheet.classList.add('on');
      scrim.classList.add('on');
    });
    root.classList.add('lock');
  };

  const closeSheet = () => {
    sheet.classList.remove('on');
    scrim.classList.remove('on');
    root.classList.remove('lock');
    window.setTimeout(() => {
      if (!sheet.classList.contains('on')) sheet.hidden = true;
    }, 220);
  };

  document.querySelectorAll<HTMLButtonElement>('[data-open]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.open) openSheet(btn.dataset.open);
    });
  });

  sheetClose.addEventListener('click', closeSheet);
  scrim.addEventListener('click', closeSheet);

  window.addEventListener('keydown', (e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    const inInput =
      target !== null &&
      (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
    if (e.key === 'Escape' && sheet.classList.contains('on')) {
      closeSheet();
    } else if (!inInput && e.key.toLowerCase() === 't' && !e.metaKey && !e.ctrlKey && !e.altKey) {
      setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
    }
  });
}

const setTheme = initTheme();
initScrollSpy();
initLoopDiagram();
initFlowDiagram();
initRogerVideo();
initOctaveHud();
initBuildSheet(setTheme);
