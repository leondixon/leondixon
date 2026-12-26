export interface SpringConfig {
  k: number;
  c: number;
}

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const live = new Set<Spring>();
let last = 0;
let raf = 0;
let timeScale = 1;

export function setTimeScale(scale: number): void {
  timeScale = scale;
}

export function isReducedMotion(): boolean {
  return reduced.matches;
}

export function hasActiveSpring(s: Spring): boolean {
  return live.has(s);
}

function frame(now: number): void {
  const dt = Math.min((now - last) / 1000, 1 / 24) * timeScale;
  last = now;
  for (const s of [...live]) s.advance(dt);
  raf = live.size ? requestAnimationFrame(frame) : 0;
}

function wake(s: Spring): void {
  live.add(s);
  if (!raf) {
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
}

export class Spring {
  x: number;
  target: number;
  v = 0;
  private draw: (x: number, v: number) => void;
  private cfg: () => SpringConfig;
  private rest?: (x: number) => void;

  constructor(
    x: number,
    draw: (x: number, v: number) => void,
    cfg: () => SpringConfig,
    rest?: (x: number) => void
  ) {
    this.x = x;
    this.target = x;
    this.draw = draw;
    this.cfg = cfg;
    this.rest = rest;
  }

  step(dt: number): void {
    const { k, c } = this.cfg();
    this.v += (-k * (this.x - this.target) - c * this.v) * dt;
    this.x += this.v * dt;
  }

  advance(dt: number): void {
    const n = Math.max(1, Math.ceil(dt * 240));
    for (let i = 0; i < n; i++) this.step(dt / n);
    if (Math.abs(this.v) < 4 && Math.abs(this.x - this.target) < 0.1) {
      this.jump(this.target);
      return;
    }
    this.draw(this.x, this.v);
  }

  to(target: number, v: number = this.v): void {
    this.target = target;
    this.v = v;
    if (reduced.matches) {
      this.jump(target);
      return;
    }
    wake(this);
  }

  jump(x: number): void {
    this.x = x;
    this.target = x;
    this.v = 0;
    live.delete(this);
    this.draw(x, 0);
    this.rest?.(x);
  }

  hold(): number {
    this.v = 0;
    live.delete(this);
    return this.x;
  }

  paint(x: number): void {
    this.x = x;
    this.target = x;
    this.draw(x, 0);
  }
}

export function installCssSpringCurve(root: HTMLElement): void {
  const z = 0.82;
  const w = 6.9 / z;
  const wd = w * Math.sqrt(1 - z * z);
  const pts: number[] = [];
  for (let i = 0; i <= 28; i++) {
    const t = i / 28;
    pts.push(
      i === 28
        ? 1
        : +(
            1 -
            Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t))
          ).toFixed(4)
    );
  }
  const v = `linear(${pts.join(',')})`;
  if (CSS.supports('transition-timing-function', v)) {
    root.style.setProperty('--spring', v);
  }
}

export function attachDraggable(
  handle: HTMLElement,
  spring: Spring,
  height: () => number,
  dismiss: (v: number) => void,
  onRelease?: (v: number) => void
): void {
  let id: number | null = null;
  let y0 = 0;
  let x0 = 0;
  let log: Array<[number, number]> = [];

  handle.addEventListener('pointerdown', (e) => {
    const target = e.target as HTMLElement | null;
    if (e.button || target?.closest('button,a')) return;
    id = e.pointerId;
    handle.setPointerCapture(id);
    y0 = e.clientY;
    x0 = spring.hold();
    log = [[e.timeStamp, y0]];
  });

  handle.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    let y = x0 + e.clientY - y0;
    if (y < 0) y = -40 * (1 - 1 / (1 - y / 90));
    spring.paint(y);
    log.push([e.timeStamp, e.clientY]);
    while (log.length > 2 && e.timeStamp - log[0][0] > 80) log.shift();
  });

  const up = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    id = null;
    const a = log[0];
    const b = log[log.length - 1];
    const v = b[0] > a[0] && e.timeStamp - b[0] < 60 ? ((b[1] - a[1]) / (b[0] - a[0])) * 1000 : 0;
    onRelease?.(v);
    if (e.type === 'pointerup' && (v > 450 || (spring.x > height() * 0.5 && v > -200))) {
      dismiss(v);
    } else {
      spring.to(0, v);
    }
  };

  handle.addEventListener('pointerup', up);
  handle.addEventListener('pointercancel', up);
}
