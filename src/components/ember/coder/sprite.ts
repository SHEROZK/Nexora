/**
 * The pixel coder, drawn in code. Every figure is a pose: a few joint positions on a low-resolution grid, joined with
 * two-pixel limbs and drawn onto a small canvas that CSS scales up with crisp pixels. Coordinates are in sprite pixels
 * relative to the feet: x grows towards where he faces, y is negative above the ground (y = -1 is the last row).
 * His look follows the portrait on the About page: black hoodie with white drawstrings, glasses, dark curly hair.
 */

export type Pt = readonly [number, number];
export interface Limb {
  /** Knee or elbow. */
  k: Pt;
  /** Foot or hand. */
  f: Pt;
}
export interface Pose {
  hip: Pt;
  neck: Pt;
  legB: Limb;
  legF: Limb;
  armB: Limb;
  armF: Limb;
  /** Two raised fingers on the back hand. */
  peace?: boolean;
}

const C = {
  hoodie: "#262420",
  hoodieShade: "#151411",
  hoodieBack: "#1b1a17",
  /** The near sleeve, a step lighter so the arm reads against the body. */
  sleeve: "#3a3731",
  string: "#efe9df",
  logo: "#8a2b1d",
  skin: "#e9c4a0",
  skinShade: "#c99a74",
  hair: "#151411",
  glass: "#4a4640",
  glint: "#ffffff",
  jeans: "#34446e",
  jeansShade: "#232f4e",
  shoe: "#efe9df",
  sole: "#8f887c",
  // props
  chair: "#6b655c",
  chairDark: "#3a3731",
  deskTop: "#3a3731",
  deskEdge: "#1a1916",
  key: "#8f887c",
  keyLight: "#d8d1c4",
  frame: "#1a1916",
  screen: "#1f2a47",
  code: ["#d6c48d", "#efe9df", "#c0533f", "#8fb3d9"],
  mug: "#8a2b1d",
  // pencil
  eraser: "#c0533f",
  ferrule: "#a8a29a",
  wood: "#e9c4a0",
  body: "#d6c48d",
  bodyEdge: "#a8954f",
  lead: "#1a1916",
  sweat: "#8fb3d9",
  // money
  note: "#9cbf86",
  noteDark: "#5f8a4f",
  coin: "#d6c48d",
  coinLight: "#f4ead0",
  coinEdge: "#a8954f",
  ink: "#1a1916",
};

export class Pen {
  constructor(
    readonly ctx: CanvasRenderingContext2D,
    readonly ox: number,
    readonly oy: number,
  ) {}
  px(x: number, y: number, c: string) {
    this.ctx.fillStyle = c;
    this.ctx.fillRect(this.ox + Math.round(x), this.oy + Math.round(y), 1, 1);
  }
  rect(x: number, y: number, w: number, h: number, c: string) {
    this.ctx.fillStyle = c;
    this.ctx.fillRect(this.ox + Math.round(x), this.oy + Math.round(y), w, h);
  }
  /** A Bresenham line drawn with t-by-t squares. */
  line(a: Pt, b: Pt, c: string, t = 2) {
    let [x0, y0] = [Math.round(a[0]), Math.round(a[1])];
    const [x1, y1] = [Math.round(b[0]), Math.round(b[1])];
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.rect(x0, y0, t, t, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y0 += sy;
      }
    }
  }
}

const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];

function leg(p: Pen, hip: Pt, l: Limb, c: string) {
  p.line(hip, l.k, c);
  p.line(l.k, l.f, c);
  // Sneaker, toe forward.
  p.rect(l.f[0] - 1, l.f[1], 4, 1, C.shoe);
  p.rect(l.f[0] - 1, l.f[1] + 1, 4, 1, C.sole);
}

function arm(p: Pen, shoulder: Pt, l: Limb, c: string, peace = false, skin = C.skin) {
  p.line(shoulder, l.k, c);
  p.line(l.k, l.f, c);
  p.rect(l.f[0], l.f[1], 2, 2, skin);
  if (peace) {
    p.px(l.f[0], l.f[1] - 1, C.skin);
    p.px(l.f[0], l.f[1] - 2, C.skin);
    p.px(l.f[0] + 1, l.f[1] - 1, C.skin);
    p.px(l.f[0] + 2, l.f[1] - 2, C.skin);
  }
}

function torso(p: Pen, hip: Pt, neck: Pt) {
  const rows = hip[1] + 2 - neck[1];
  for (let i = 0; i <= rows; i++) {
    const y = neck[1] + i;
    const t = rows ? i / rows : 0;
    const cx = Math.round(neck[0] + (hip[0] - neck[0]) * t);
    p.rect(cx - 4, y, 8, 1, i === rows ? C.hoodieShade : C.hoodie);
    p.px(cx - 4, y, C.hoodieShade);
  }
  // Hood bunched behind the neck, drawstrings and the small mark on the chest.
  p.rect(neck[0] - 5, neck[1] - 2, 3, 4, C.hoodieBack);
  const fx = neck[0] + 1;
  for (let i = 1; i <= 4; i++) {
    p.px(fx, neck[1] + i, C.string);
    if (i < 4) p.px(fx + 2, neck[1] + i, C.string);
  }
  p.px(neck[0] - 1, neck[1] + 4, C.logo);
  p.px(neck[0] - 2, neck[1] + 4, C.string);
}

function head(p: Pen, neck: Pt) {
  const [nx, ny] = neck;
  // Face.
  p.rect(nx - 3, ny - 7, 8, 7, C.skin);
  p.px(nx + 5, ny - 3, C.skin); // nose
  p.px(nx - 2, ny - 3, C.skinShade); // ear
  p.px(nx + 4, ny - 1, C.skinShade); // mouth
  // Curly hair: a full cap with an uneven top and a fall at the back.
  p.rect(nx - 4, ny - 9, 9, 3, C.hair);
  p.rect(nx - 4, ny - 6, 2, 3, C.hair);
  for (const x of [-3, -2, 0, 1, 3]) p.px(nx + x, ny - 10, C.hair);
  p.px(nx - 5, ny - 8, C.hair);
  p.px(nx - 5, ny - 6, C.hair);
  p.px(nx + 5, ny - 8, C.hair);
  // Glasses: one small round lens at the eye, its arm running back to the ear.
  p.rect(nx + 2, ny - 5, 2, 1, C.glass);
  p.rect(nx + 2, ny - 3, 2, 1, C.glass);
  p.px(nx + 1, ny - 4, C.glass);
  p.px(nx + 4, ny - 4, C.glass);
  p.px(nx + 2, ny - 4, C.glint);
  p.px(nx + 3, ny - 4, C.hair); // eye
  p.px(nx, ny - 4, C.glass);
  p.px(nx - 1, ny - 4, C.glass);
}

export function drawCoder(p: Pen, pose: Pose) {
  const shoulder = add(pose.neck, [0, 2]);
  arm(p, add(shoulder, [-1, 0]), pose.armB, C.hoodieBack);
  leg(p, pose.hip, pose.legB, C.jeansShade);
  torso(p, pose.hip, pose.neck);
  leg(p, pose.hip, pose.legF, C.jeans);
  head(p, pose.neck);
  arm(p, shoulder, pose.armF, C.sleeve, pose.peace);
}

/* ---------------------------------------------------------------- clients */

/** How one client looks: plain clothes, no glasses, one of a few haircuts. */
export interface Look {
  shirt: string;
  shirtShade: string;
  pants: string;
  pantsShade: string;
  skin: string;
  hair: string;
  style: "short" | "long" | "cap" | "bun";
}

export const LOOKS: Look[] = [
  { shirt: "#c0533f", shirtShade: "#8a2b1d", pants: "#3a3731", pantsShade: "#262420", skin: "#c99a74", hair: "#151411", style: "short" },
  { shirt: "#efe9df", shirtShade: "#cfc6b6", pants: "#34446e", pantsShade: "#232f4e", skin: "#e9c4a0", hair: "#6b4a2e", style: "long" },
  { shirt: "#5f8a4f", shirtShade: "#41633a", pants: "#6b655c", pantsShade: "#4a4640", skin: "#8d5e3c", hair: "#151411", style: "cap" },
  { shirt: "#d6c48d", shirtShade: "#a8954f", pants: "#262420", pantsShade: "#151411", skin: "#f0d2b4", hair: "#a8954f", style: "bun" },
];

function clientHead(p: Pen, neck: Pt, look: Look) {
  const [nx, ny] = neck;
  p.rect(nx - 3, ny - 7, 8, 7, look.skin);
  p.px(nx + 5, ny - 3, look.skin); // nose
  p.px(nx + 3, ny - 4, C.ink); // eye
  p.px(nx + 4, ny - 1, C.ink); // mouth
  const h = look.hair;
  if (look.style === "cap") {
    p.rect(nx - 4, ny - 9, 9, 3, look.shirtShade);
    p.rect(nx + 4, ny - 7, 3, 1, look.shirtShade); // peak
    p.rect(nx - 4, ny - 6, 2, 2, h);
  } else {
    p.rect(nx - 4, ny - 9, 9, 2, h);
    p.rect(nx - 4, ny - 7, 3, 2, h);
    if (look.style === "long") p.rect(nx - 4, ny - 5, 3, 6, h);
    if (look.style === "bun") p.rect(nx - 5, ny - 11, 3, 3, h);
  }
}

/** A client: the same skeleton as the coder in a plain shirt. */
export function drawClient(p: Pen, pose: Pose, look: Look, holding?: "note") {
  const shoulder = add(pose.neck, [0, 2]);
  arm(p, add(shoulder, [-1, 0]), pose.armB, look.shirtShade, false, look.skin);
  leg(p, pose.hip, pose.legB, look.pantsShade);
  const rows = pose.hip[1] + 2 - pose.neck[1];
  for (let i = 0; i <= rows; i++) {
    const t = rows ? i / rows : 0;
    const cx = Math.round(pose.neck[0] + (pose.hip[0] - pose.neck[0]) * t);
    p.rect(cx - 3, pose.neck[1] + i, 7, 1, look.shirt);
    p.px(cx - 3, pose.neck[1] + i, look.shirtShade);
  }
  leg(p, pose.hip, pose.legF, look.pants);
  clientHead(p, pose.neck, look);
  arm(p, shoulder, pose.armF, look.shirtShade, false, look.skin);
  if (holding) drawNote(p, add(pose.armF.f, [1, -2]));
}

export function drawNote(p: Pen, at: Pt) {
  p.rect(at[0], at[1], 5, 3, C.note);
  p.px(at[0] + 2, at[1] + 1, C.noteDark);
  p.px(at[0], at[1], C.noteDark);
  p.px(at[0] + 4, at[1] + 2, C.noteDark);
}

/** A coin seen edge-on as it spins: `turn` 0-3. */
export function drawCoin(p: Pen, at: Pt, turn: number) {
  const w = [4, 3, 1, 3][turn % 4];
  const x = at[0] - Math.floor(w / 2);
  p.rect(x, at[1] - 2, w, 4, C.coin);
  p.rect(x, at[1] - 2, w, 1, C.coinLight);
  p.rect(x, at[1] + 1, w, 1, C.coinEdge);
  if (w > 2) p.px(x + 1, at[1] - 1, C.coinLight);
}

/* ------------------------------------------------------------------ poses */

const L = (k: Pt, f: Pt): Limb => ({ k, f });
/** The same pose with legs and arms traded, for the second half of a cycle. */
const swap = (p: Pose): Pose => ({ ...p, legB: p.legF, legF: p.legB, armB: p.armF, armF: p.armB });

export const STAND: Pose = {
  hip: [0, -11],
  neck: [0, -19],
  legB: L([-1, -6], [-2, -2]),
  legF: L([1, -6], [1, -2]),
  armB: L([-1, -13], [-1, -10]),
  armF: L([1, -13], [1, -10]),
};

const W0: Pose = {
  hip: [0, -11],
  neck: [1, -19],
  legB: L([-2, -6], [-4, -2]),
  legF: L([2, -6], [3, -2]),
  armB: L([2, -14], [3, -11]),
  armF: L([-1, -14], [-2, -11]),
};
const W1: Pose = {
  hip: [0, -12],
  neck: [1, -20],
  legB: L([0, -7], [0, -2]),
  legF: L([2, -8], [1, -4]),
  armB: L([1, -15], [1, -12]),
  armF: L([0, -15], [0, -12]),
};
export const WALK: Pose[] = [W0, W1, swap(W0), swap(W1)];

const R0: Pose = {
  hip: [0, -11],
  neck: [2, -19],
  legB: L([-2, -7], [-5, -5]),
  legF: L([3, -7], [4, -2]),
  armB: L([4, -15], [5, -17]),
  armF: L([-1, -15], [-2, -12]),
};
const R1: Pose = {
  hip: [0, -13],
  neck: [2, -21],
  legB: L([0, -8], [-2, -4]),
  legF: L([3, -10], [2, -6]),
  armB: L([2, -17], [3, -15]),
  armF: L([1, -17], [0, -14]),
};
export const RUN: Pose[] = [R0, R1, swap(R0), swap(R1)];

/** Seated at the desk, hands on the keyboard. */
const T0: Pose = {
  hip: [0, -9],
  neck: [0, -17],
  legB: L([3, -9], [3, -2]),
  legF: L([5, -9], [5, -2]),
  armB: L([1, -12], [5, -13]),
  armF: L([2, -12], [6, -12]),
};
export const TYPE: Pose[] = [
  T0,
  { ...T0, armB: L([1, -12], [5, -12]), armF: L([2, -12], [6, -13]) },
  { ...T0, neck: [1, -17], armF: L([2, -12], [6, -13]) },
  T0,
];
/** The client holding money out at arm's length. */
export const PAY: Pose = {
  hip: [0, -11],
  neck: [0, -19],
  legB: L([-1, -6], [-2, -2]),
  legF: L([1, -6], [1, -2]),
  armB: L([-1, -13], [-1, -10]),
  armF: L([3, -15], [6, -15]),
};
/** Turned round on the chair, reaching back for it. */
export const TAKE: Pose = { ...T0, neck: [0, -17], armB: L([1, -13], [2, -11]), armF: L([3, -14], [7, -15]) };

export const HALF_SIT: Pose = {
  hip: [0, -10],
  neck: [1, -18],
  legB: L([2, -7], [1, -2]),
  legF: L([3, -7], [3, -2]),
  armB: L([1, -13], [3, -11]),
  armF: L([2, -13], [4, -11]),
};

/** Hands on knees, catching his breath. */
const TIRED0: Pose = {
  hip: [1, -9],
  neck: [4, -15],
  legB: L([0, -6], [-1, -2]),
  legF: L([3, -5], [3, -2]),
  armB: L([3, -10], [1, -7]),
  armF: L([5, -10], [3, -7]),
};
export const TIRED: Pose[] = [
  TIRED0,
  { ...TIRED0, neck: [4, -14], armB: L([3, -9], [1, -7]), armF: L([5, -9], [3, -7]) },
];

/** Beside the portrait: hand on the hip, two fingers up. */
const POSE0: Pose = {
  hip: [0, -11],
  neck: [0, -19],
  legB: L([-1, -6], [-3, -2]),
  legF: L([1, -6], [2, -2]),
  armB: L([-4, -14], [-2, -11]),
  armF: L([4, -19], [5, -24]),
  peace: true,
};
export const POSE: Pose[] = [POSE0, { ...POSE0, armF: L([4, -19], [6, -24]) }];

/** Both hands up on the pencil. */
export const WRITE: Pose = {
  hip: [0, -11],
  neck: [0, -19],
  legB: L([-1, -6], [-3, -2]),
  legF: L([1, -6], [2, -2]),
  armB: L([2, -15], [4, -15]),
  armF: L([3, -15], [5, -17]),
};

/** Done: the pencil stood upright like a staff, legs crossed, a hand on the hip. */
export const PROUD: Pose = {
  hip: [0, -11],
  neck: [1, -19],
  legB: L([1, -6], [3, -2]),
  legF: L([1, -6], [-3, -2]),
  armB: L([-4, -14], [-2, -11]),
  armF: L([5, -15], [8, -17]),
};

/* ------------------------------------------------------------------ props */

export const DESK = { w: 30, h: 24, ox: 5 };

/** Chair, desk, keyboard, mug and a monitor whose code grows with `lines` (0-1). */
export function drawDesk(p: Pen, lines: number, blink: boolean) {
  // Chair.
  p.rect(-4, -7, 8, 1, C.chair);
  p.rect(-4, -15, 1, 8, C.chairDark);
  p.rect(-5, -16, 2, 1, C.chairDark);
  p.rect(0, -6, 1, 4, C.chairDark);
  p.rect(-3, -2, 7, 1, C.chairDark);
  p.px(-3, -1, C.chairDark);
  p.px(3, -1, C.chairDark);
  // Desk.
  p.rect(4, -11, 20, 1, C.deskTop);
  p.rect(4, -10, 20, 1, C.deskEdge);
  p.rect(5, -9, 1, 9, C.deskEdge);
  p.rect(22, -9, 1, 9, C.deskEdge);
  p.rect(6, -6, 16, 1, C.deskTop);
  // Keyboard.
  p.rect(6, -12, 6, 1, C.key);
  for (let x = 6; x < 12; x += 2) p.px(x, -12, C.keyLight);
  // Mug.
  p.rect(20, -14, 2, 3, C.mug);
  p.px(22, -13, C.mug);
  // Monitor.
  p.rect(16, -13, 2, 2, C.frame);
  p.rect(14, -12, 6, 1, C.frame);
  p.rect(10, -23, 14, 10, C.frame);
  p.rect(11, -22, 12, 8, C.screen);
  const rows = 4;
  const total = rows * 10;
  let left = Math.round(lines * total);
  for (let r = 0; r < rows && left > 0; r++) {
    const indent = r % 2 ? 2 : 0;
    const len = Math.min(left, 10 - indent - (r % 3));
    for (let i = 0; i < len; i++) p.px(12 + indent + i, -21 + r * 2, C.code[(r + (i > 3 ? 1 : 0)) % C.code.length]);
    left -= 10;
  }
  if (blink) {
    const r = Math.min(rows - 1, Math.floor(lines * rows));
    p.px(12 + Math.min(9, Math.round(((lines * rows) % 1) * 9)), -21 + r * 2, C.string);
  }
}

/** A pencil much taller than he is, from its end (eraser) to its tip. */
export function drawPencil(p: Pen, end: Pt, tip: Pt) {
  const dx = tip[0] - end[0];
  const dy = tip[1] - end[1];
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const at = (d: number): Pt => [end[0] + ux * d, end[1] + uy * d];
  const seg = (a: number, b: number, c: string, t: number) => p.line(at(a), at(b), c, t);
  seg(0, 3, C.eraser, 3);
  seg(3, 5, C.ferrule, 3);
  seg(5, len - 5, C.body, 3);
  // A darker edge along one side of the body.
  const nx = -uy;
  const ny = ux;
  p.line([at(5)[0] + nx * 2, at(5)[1] + ny * 2], [at(len - 5)[0] + nx * 2, at(len - 5)[1] + ny * 2], C.bodyEdge, 1);
  seg(len - 5, len - 2, C.wood, 2);
  seg(len - 2, len, C.lead, 1);
}

export function drawSweat(p: Pen, drops: Pt[]) {
  for (const d of drops) {
    p.px(d[0], d[1], C.sweat);
    p.px(d[0], d[1] + 1, C.sweat);
  }
}

export function drawSparkle(p: Pen, at: Pt, big: boolean) {
  p.px(at[0], at[1], C.logo);
  if (!big) return;
  p.px(at[0] - 1, at[1], C.logo);
  p.px(at[0] + 1, at[1], C.logo);
  p.px(at[0], at[1] - 1, C.logo);
  p.px(at[0], at[1] + 1, C.logo);
}

export function drawMarks(p: Pen, marks: Pt[], colour = C.ink) {
  for (const m of marks) p.px(m[0], m[1], colour);
}
