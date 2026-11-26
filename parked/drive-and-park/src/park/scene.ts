/**
 * The night park, painted once onto canvases. Everything is generated from the
 * list of lamp positions, so the walk grows or shrinks with the project list.
 * Units are "u": the viewport is always 900u tall.
 */

export const H = 900;
export const SPACING = 1500;
export const LAMP_Y = 250;
export const GROUND = 700;
/** Where a lamp sits on screen (in u from the left) when its stop is in focus. */
export const FOCUS = 560;

export interface Layout {
  lamps: number[];
  end: number;
  width: number;
}

export function buildLayout(count: number): Layout {
  const lamps = Array.from({ length: count + 1 }, (_, i) => SPACING * (i + 1));
  const end = lamps[lamps.length - 1];
  return { lamps, end, width: end + 1300 };
}

export function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
type Rand = () => number;

const RAMP: [number, number[]][] = [
  [0, [17, 29, 32]],
  [0.2, [29, 48, 43]],
  [0.45, [58, 76, 46]],
  [0.7, [110, 123, 62]],
  [0.9, [154, 160, 82]],
  [1, [189, 190, 108]],
];

/** Matte foliage colour for a light level between 0 (night) and 1 (under a lamp). */
function ramp(level: number, pale = 0) {
  const l = Math.max(0, Math.min(1, level));
  let i = 1;
  while (i < RAMP.length - 1 && RAMP[i][0] < l) i++;
  const [a, ca] = RAMP[i - 1];
  const [b, cb] = RAMP[i];
  const t = (l - a) / (b - a);
  const c = ca.map((v, k) => v + (cb[k] - v) * t).map((v, k) => v + ([205, 208, 186][k] - v) * pale * l);
  return `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
}

function light(x: number, y: number, lamps: number[], spread = 330) {
  let m = 0;
  for (const lx of lamps) {
    const dx = x - lx;
    if (dx > 1100 || dx < -1100) continue;
    const dy = (y - LAMP_Y) * 0.9;
    m = Math.max(m, Math.exp(-(dx * dx + dy * dy) / (2 * spread * spread)));
  }
  return m;
}

function leaf(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, a: number, color: string) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  ctx.setTransform(c * SCALE, s * SCALE, -s * SCALE, c * SCALE, x * SCALE, y * SCALE);
  ctx.beginPath();
  ctx.moveTo(-rx, 0);
  ctx.quadraticCurveTo(0, -ry * 1.7, rx, 0);
  ctx.quadraticCurveTo(0, ry * 1.7, -rx, 0);
  ctx.fillStyle = color;
  ctx.fill();
}

let SCALE = 1;

function begin(canvas: HTMLCanvasElement, w: number, h: number, scale: number) {
  SCALE = Math.min(scale, 15000 / w);
  canvas.width = Math.ceil(w * SCALE);
  canvas.height = Math.ceil(h * SCALE);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  ctx.lineCap = "round";
  return ctx;
}
const reset = (ctx: CanvasRenderingContext2D) => ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);

function clump(ctx: CanvasRenderingContext2D, r: Rand, cx: number, cy: number, rad: number, lamps: number[], dim = 1) {
  reset(ctx);
  ctx.fillStyle = "rgba(13,22,24,0.9)";
  ctx.beginPath();
  ctx.ellipse(cx, cy, rad, rad * 0.78, 0, 0, Math.PI * 2);
  ctx.fill();
  const n = rad * 2.6;
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2;
    const d = rad * Math.sqrt(r()) * 1.05;
    const x = cx + Math.cos(a) * d;
    const y = cy + Math.sin(a) * d * 0.8;
    const l = light(x, y, lamps) * (0.6 + r() * 0.6) * dim + 0.05;
    leaf(ctx, x, y, 8 + r() * 9, 3 + r() * 3, (r() - 0.5) * 1.8 + ((x - cx) / rad) * 0.7, ramp(l));
  }
  reset(ctx);
}

/* ── Far tree line ───────────────────────────────────────────────────── */

export function paintFar(canvas: HTMLCanvasElement, width: number) {
  const ctx = begin(canvas, width, H, 0.5);
  const r = rng(11);
  for (const [tone, top] of [
    ["#101a1d", 90],
    ["#13222a", 190],
  ] as const) {
    ctx.fillStyle = tone;
    for (let x = -200; x < width + 200; x += 120 + r() * 120) {
      ctx.beginPath();
      ctx.ellipse(x, top + r() * 240, 170 + r() * 150, 150 + r() * 130, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillRect(0, top + 250, width, H);
  }
  // A few tall palms against the sky.
  ctx.strokeStyle = "#0c1517";
  for (let x = 300; x < width; x += 700 + r() * 900) {
    const top = 60 + r() * 90;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(x, 560);
    ctx.quadraticCurveTo(x + 30, 300, x + 12, top);
    ctx.stroke();
    ctx.lineWidth = 5;
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI + (i / 8) * Math.PI + (r() - 0.5) * 0.3;
      ctx.beginPath();
      ctx.moveTo(x + 12, top);
      ctx.quadraticCurveTo(x + 12 + Math.cos(a) * 70, top + Math.sin(a) * 60 - 30, x + 12 + Math.cos(a) * 130, top + Math.sin(a) * 70 + 40);
      ctx.stroke();
    }
  }
}

/* ── Lit canopy ──────────────────────────────────────────────────────── */

export function paintFoliage(canvas: HTMLCanvasElement, width: number, lamps: number[]) {
  const ctx = begin(canvas, width, 640, 1);
  const r = rng(29);
  for (let x = -120; x < width + 120; x += 70 + r() * 70) clump(ctx, r, x, 10 + r() * 90, 110 + r() * 70, lamps, 0.75);
  for (let x = -120; x < width + 120; x += 95 + r() * 95) clump(ctx, r, x, 170 + r() * 330, 95 + r() * 115, lamps);
}

/* ── Ground level: grass, trunks, palms, lamp posts, bench ───────────── */

function branch(ctx: CanvasRenderingContext2D, r: Rand, x: number, y: number, ang: number, len: number, w: number, depth: number, thin: number) {
  if (depth === 0 || w < 1.5) return;
  const x2 = x + Math.cos(ang) * len;
  const y2 = y + Math.sin(ang) * len;
  const bend = (r() - 0.5) * len * 0.4;
  ctx.lineWidth = w * thin;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo((x + x2) / 2 + bend, (y + y2) / 2, x2, y2);
  ctx.stroke();
  const kids = depth > 3 || r() < 0.55 ? 2 : 1;
  for (let k = 0; k < kids; k++) {
    const turn = kids === 2 ? (k === 0 ? -1 : 1) * (0.25 + r() * 0.45) : (r() - 0.5) * 0.5;
    branch(ctx, r, x2, y2, ang + turn, len * (0.7 + r() * 0.16), w * 0.7, depth - 1, thin);
  }
}

function tree(ctx: CanvasRenderingContext2D, seed: number, x: number, base: number, w: number, lamps: number[], dark: string) {
  const lean = (rng(seed)() - 0.5) * 0.24;
  ctx.strokeStyle = dark;
  branch(ctx, rng(seed), x, base, -Math.PI / 2 + lean, 250, w, 6, 1);
  // The side facing the nearest lamp catches a little warm light.
  const near = lamps.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a), lamps[0]);
  const l = light(x, 420, lamps, 520);
  if (l > 0.05) {
    ctx.save();
    ctx.translate(near > x ? w * 0.26 : -w * 0.26, 0);
    ctx.strokeStyle = `rgba(134,118,86,${(l * 0.75).toFixed(2)})`;
    branch(ctx, rng(seed), x, base, -Math.PI / 2 + lean, 250, w, 6, 0.3);
    ctx.restore();
  }
}

function palm(ctx: CanvasRenderingContext2D, r: Rand, x: number, base: number, lamps: number[], size: number) {
  const n = 7 + Math.floor(r() * 4);
  for (let i = 0; i < n; i++) {
    const dir = (i / (n - 1) - 0.5) * 2.3 + (r() - 0.5) * 0.3;
    const len = (170 + r() * 120) * size;
    const cx = x + Math.sin(dir) * len * 0.4;
    const cy = base - len * 0.95;
    const ex = x + Math.sin(dir) * len;
    const ey = base - len * (0.5 + 0.3 * Math.cos(dir));
    for (let t = 0.16; t <= 1; t += 0.03) {
      const u = 1 - t;
      const px = u * u * x + 2 * u * t * cx + t * t * ex;
      const py = u * u * base + 2 * u * t * cy + t * t * ey;
      const tan = Math.atan2(2 * u * (cy - base) + 2 * t * (ey - cy), 2 * u * (cx - x) + 2 * t * (ex - cx));
      const ll = 36 * size * (1 - Math.abs(t - 0.5) * 1.2);
      ctx.strokeStyle = ramp(light(px, py, lamps, 380) * (0.7 + r() * 0.5) + 0.06);
      ctx.lineWidth = 2.2;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.cos(tan + side * 1.05) * ll, py + Math.sin(tan + side * 1.05) * ll);
        ctx.stroke();
      }
    }
  }
}

function spikes(ctx: CanvasRenderingContext2D, r: Rand, x: number, base: number, lamps: number[]) {
  for (let i = 0; i < 46; i++) {
    const a = -Math.PI / 2 + (r() - 0.5) * 2.5;
    const len = 60 + r() * 70;
    ctx.strokeStyle = ramp(light(x, base - 60, lamps, 420) * (0.6 + r() * 0.6) + 0.08, 0.7);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + (r() - 0.5) * 16, base);
    ctx.quadraticCurveTo(x + Math.cos(a) * len * 0.6, base + Math.sin(a) * len * 0.9, x + Math.cos(a) * len, base + Math.sin(a) * len * 0.8);
    ctx.stroke();
  }
}

export function paintGround(canvas: HTMLCanvasElement, layout: Layout, cardWidth: number) {
  const { width, lamps, end } = layout;
  const ctx = begin(canvas, width, H, 1);
  const r = rng(53);

  // Grass, with a pool of light under each lamp.
  ctx.fillStyle = "#16241f";
  ctx.fillRect(0, 632, width, 190);
  for (const lx of lamps) {
    const g = ctx.createRadialGradient(lx + 60, GROUND + 10, 10, lx + 60, GROUND + 10, 520);
    g.addColorStop(0, "rgba(124,134,72,0.9)");
    g.addColorStop(0.45, "rgba(78,94,56,0.5)");
    g.addColorStop(1, "rgba(22,36,31,0)");
    ctx.save();
    ctx.translate(0, GROUND + 10);
    ctx.scale(1, 0.2);
    ctx.translate(0, -(GROUND + 10));
    ctx.fillStyle = g;
    ctx.fillRect(lx - 500, GROUND - 600, 1120, 1300);
    ctx.restore();
  }
  for (let i = 0; i < width * 1.4; i++) {
    const x = r() * width;
    const y = 640 + r() * 160;
    const l = light(x, LAMP_Y + (y - 640) * 0.5, lamps, 400);
    ctx.strokeStyle = ramp(l * (0.5 + r() * 0.5) + 0.07);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (r() - 0.5) * 5, y - 5 - r() * 9);
    ctx.stroke();
  }

  // A low hedge along the back of the lawn.
  for (let x = -60; x < width + 60; x += 110 + r() * 130) clump(ctx, r, x, 628 + r() * 14, 46 + r() * 30, lamps, 0.8);

  // Planting between stops, kept clear of the lamp and its board.
  const starts = [0, ...lamps.slice(0, -1)];
  starts.forEach((x0, i) => {
    tree(ctx, 100 + i * 7, x0 + 640 + r() * 50, GROUND + 6, 30 + r() * 10, lamps, "#161a1a");
    palm(ctx, r, x0 + 930 + r() * 40, GROUND + 4, lamps, 0.9 + r() * 0.3);
    spikes(ctx, r, x0 + 1310, GROUND + 6, lamps);
    tree(ctx, 300 + i * 13, x0 + 1400, GROUND + 4, 20 + r() * 8, lamps, "#141818");
  });
  palm(ctx, r, end + 700, GROUND + 4, lamps, 1.2);
  tree(ctx, 999, end + 900, GROUND + 6, 34, lamps, "#161a1a");
  spikes(ctx, r, end + 560, GROUND + 6, lamps);

  // Lamp posts and the wooden legs of each board.
  lamps.forEach((lx, i) => {
    ctx.strokeStyle = "#252a28";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(lx, GROUND + 8);
    ctx.lineTo(lx, LAMP_Y + 14);
    ctx.stroke();
    ctx.strokeStyle = "rgba(190,170,120,0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lx + 2, GROUND);
    ctx.lineTo(lx + 2, LAMP_Y + 24);
    ctx.stroke();
    ctx.fillStyle = "#30363340";
    ctx.fillStyle = "#2c3230";
    ctx.beginPath();
    ctx.roundRect(lx - 22, LAMP_Y - 14, 44, 16, 8);
    ctx.fill();
    if (i < lamps.length - 1) {
      ctx.fillStyle = "#2a231b";
      ctx.fillRect(lx + 122, 556, 10, 152);
      ctx.fillRect(lx + 78 + cardWidth - 30, 556, 10, 152);
    }
  });

  // The bench at the end of the walk.
  const bx = end + 150;
  ctx.fillStyle = "#1c1814";
  ctx.fillRect(bx + 14, 650, 8, 62);
  ctx.fillRect(bx + 248, 650, 8, 62);
  for (const [y, h, tone] of [
    [612, 12, "#8a744f"],
    [630, 12, "#7a6644"],
    [662, 14, "#94804f"],
  ] as const) {
    ctx.fillStyle = tone;
    ctx.beginPath();
    ctx.roundRect(bx, y, 270, h, 3);
    ctx.fill();
  }
}

/* ── Foreground trunks, close to the camera ──────────────────────────── */

export function paintNearTree(canvas: HTMLCanvasElement, seed: number) {
  const ctx = begin(canvas, 520, H, 0.75);
  ctx.strokeStyle = "#060a0b";
  const r = rng(seed);
  branch(ctx, rng(seed), 260, H + 20, -Math.PI / 2 + (r() - 0.5) * 0.2, 330, 64 + r() * 26, 6, 1);
  for (let i = 0; i < 90; i++) leaf(ctx, r() * 520, r() * 150, 16 + r() * 14, 6 + r() * 5, (r() - 0.5) * 2, "#070c0d");
  reset(ctx);
}
