"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { prefersReducedMotion } from "@/lib/reducedMotion";
import {
  DESK,
  HALF_SIT,
  POSE,
  PROUD,
  RUN,
  STAND,
  TIRED,
  TYPE,
  WALK,
  WRITE,
  LOOKS,
  PAY,
  TAKE,
  Pen,
  drawClient,
  drawCoin,
  drawNote,
  drawCoder,
  drawDesk,
  drawMarks,
  drawPencil,
  drawSparkle,
  drawSweat,
  type Pose,
  type Pt,
} from "./sprite";
import { onCoderLeave, setDrumBoost } from "./bus";
import "./coder.css";

/**
 * A pixel-art coder who lives in the hero of every page. Each page marks a stage (`data-coder-stage`, naming the
 * scene) and, inside it, the element the scene is placed against (`data-coder-anchor`):
 *
 * - `desk`  a desk on that spot; he walks in, sits down and types. `data-coder-at` is `top` (on the element),
 *           `beside` (on its baseline, just right of it) or `floor` (on the stage's bottom edge, towards the right).
 * - `drum`  he runs on the lab drum until he is out of breath.
 * - `pose`  he walks up beside the portrait and poses.
 * - `write` he writes on the letter rising from the envelope with a pencil taller than he is, then stands proud.
 *
 * When a link is followed the shutter asks him to leave first: he gets up and walks off to the right across the
 * closing shutter. Decorative only: hidden from assistive technology and never in the way of a click.
 */

const ACTOR = { w: 80, h: 88, ox: 20 };
const WALK_FPS = 10;

const scaleFor = () => (window.innerWidth >= 1280 ? 3 : 2);

class Sprite {
  readonly el: HTMLCanvasElement;
  readonly pen: Pen;
  x = 0;
  y = 0;
  flip = false;

  constructor(
    parent: HTMLElement,
    readonly w: number,
    readonly h: number,
    readonly ox: number,
    readonly s: number,
    className: string,
  ) {
    this.el = document.createElement("canvas");
    this.el.width = w;
    this.el.height = h;
    this.el.className = className;
    this.el.style.width = `${w * s}px`;
    this.el.style.height = `${h * s}px`;
    this.el.style.transformOrigin = `${(ox + 0.5) * s}px 100%`;
    parent.appendChild(this.el);
    this.pen = new Pen(this.el.getContext("2d")!, ox, h);
  }

  /** Feet at (x, y) in the parent's coordinates. */
  place(x = this.x, y = this.y) {
    this.x = x;
    this.y = y;
    this.el.style.transform = `translate3d(${Math.round(x - this.ox * this.s)}px, ${Math.round(y - this.h * this.s)}px, 0)${this.flip ? " scaleX(-1)" : ""}`;
  }

  clear() {
    this.pen.ctx.clearRect(0, 0, this.w, this.h);
  }

  remove() {
    this.el.remove();
  }
}

/** Timers and loops for one scene, all stopped together. Promises of a killed scene simply never resolve. */
function makeRun() {
  const anims = new Set<gsap.core.Animation>();
  const loops = new Set<() => void>();
  let dead = false;
  return {
    get dead() {
      return dead;
    },
    wait(sec: number) {
      return new Promise<void>((resolve) => {
        if (sec <= 0) return resolve();
        anims.add(gsap.delayedCall(sec, resolve));
      });
    },
    tween(target: object, vars: gsap.TweenVars) {
      return new Promise<void>((resolve) => {
        anims.add(gsap.to(target, { ...vars, onComplete: resolve }));
      });
    },
    /** Calls `fn` `fps` times a second until stopped. */
    loop(fps: number | (() => number), fn: (i: number) => void) {
      let acc = 0;
      let i = 0;
      fn(i++);
      const tick = (_t: number, dt: number) => {
        acc += dt;
        const step = 1000 / (typeof fps === "number" ? fps : fps());
        while (acc >= step) {
          acc -= step;
          fn(i++);
        }
      };
      gsap.ticker.add(tick);
      const stop = () => {
        gsap.ticker.remove(tick);
        loops.delete(stop);
      };
      loops.add(stop);
      return stop;
    },
    kill() {
      dead = true;
      anims.forEach((a) => a.kill());
      anims.clear();
      [...loops].forEach((stop) => stop());
    },
  };
}
type Run = ReturnType<typeof makeRun>;

/** Layout position of `el` inside `host`, ignoring transforms (so letters still rising in are measured at rest). */
function rel(el: HTMLElement, host: HTMLElement) {
  let x = 0;
  let y = 0;
  let n: HTMLElement | null = el;
  while (n && n !== host) {
    x += n.offsetLeft;
    y += n.offsetTop;
    n = n.offsetParent as HTMLElement | null;
  }
  if (n === host) return { x, y, w: el.offsetWidth, h: el.offsetHeight };
  const a = el.getBoundingClientRect();
  const b = host.getBoundingClientRect();
  return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
}

const num = (v: string | undefined, fallback: number) => (v != null && v !== "" && !Number.isNaN(+v) ? +v : fallback);

interface Scene {
  /** Stand him up before he walks off. */
  standUp?: () => Promise<void>;
}

interface Ctx {
  run: Run;
  stage: HTMLElement;
  anchor: HTMLElement;
  layer: HTMLElement;
  actor: Sprite;
  s: number;
  /** Skip the entrance (after a resize): go straight to the resting loop. */
  instant: boolean;
  scene: Scene;
}

function draw(a: Sprite, pose: Pose, extra?: (p: Pen) => void) {
  a.clear();
  drawCoder(a.pen, pose);
  extra?.(a.pen);
}

/** Walks the actor to `x` along its ground line, facing the way he goes. */
const walkTo = (c: Ctx, x: number, speed = 160) => walk(c, c.actor, x, (pose) => draw(c.actor, pose), speed);

/** Walks any figure to `x`, drawing each step with `frame`. */
async function walk(c: Ctx, a: Sprite, x: number, frame: (pose: Pose) => void, speed = 160) {
  if (c.instant) {
    a.place(x);
    return;
  }
  a.flip = x < a.x;
  const dist = Math.abs(x - a.x);
  const stop = c.run.loop(WALK_FPS, (i) => frame(WALK[i % WALK.length]));
  await c.run.tween(a, {
    x,
    duration: Math.max(0.4, dist / Math.max(speed, dist / 4.5)),
    ease: "none",
    onUpdate: () => a.place(),
  });
  stop();
  a.flip = false;
  a.place();
}

/** He fades in over a few hard steps as he starts walking, since he often starts mid-page. */
const appear = (a: Sprite) => gsap.fromTo(a.el, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "steps(3)" });

/** Where he comes in from: just off the stage's left edge, no further than `max` pixels from where he is going. */
const entryX = (c: Ctx, target: number, max = 680) => Math.max(-ACTOR.w * c.s * 0.5, target - max);

async function sceneDesk(c: Ctx) {
  const { stage, anchor, s, run } = c;
  const A = rel(anchor, stage);
  let at = anchor.dataset.coderAt ?? "top";
  // On phones the title's lines sit close, so a desk on top of a letter would cover the line above. Beside the
  // letter, on its baseline, if there is room.
  if (at === "top" && window.innerWidth < 768 && A.x + A.w + (DESK.w + 8) * s < stage.offsetWidth) at = "beside";
  let ground: number;
  let chair: number;
  if (at === "beside") {
    ground = A.y + A.h * num(anchor.dataset.coderY, 0.9);
    chair = A.x + A.w + 7 * s;
  } else if (at === "floor") {
    ground = stage.offsetHeight * num(anchor.dataset.coderY, 1);
    chair = stage.offsetWidth * num(anchor.dataset.coderX, 0.72);
  } else {
    ground = A.y + A.h * num(anchor.dataset.coderY, 0.135);
    chair = A.x + A.w / 2 - 13.5 * s;
  }
  // Keep the whole desk on screen.
  chair = Math.min(chair, stage.offsetWidth - (DESK.w - DESK.ox) * s - 4);

  const desk = new Sprite(c.layer, DESK.w, DESK.h, DESK.ox, s, "px-coder px-coder--prop");
  let lines = 0;
  drawDesk(desk.pen, 0, false);
  desk.place(chair, ground);

  const a = c.actor;
  a.place(c.instant ? chair : entryX(c, chair), ground);
  draw(a, STAND);
  let seated = false;

  /** Set while he is turned round taking a client's money, so the typing loop leaves him be. */
  const turned = { on: false };
  let client: Sprite | null = null;

  c.scene.standUp = async () => {
    client?.remove();
    if (a.flip) {
      a.flip = false;
      a.place();
    }
    if (!seated) return;
    seated = false;
    draw(a, HALF_SIT);
    await new Promise((r) => setTimeout(r, 120));
    draw(a, STAND);
  };

  if (!c.instant) {
    desk.el.style.opacity = "0";
    gsap.set(a.el, { opacity: 0 });
    await run.wait(0.7);
    appear(a);
    // The desk drops into place in a few hard steps, as a sprite would.
    gsap.to(desk.el, { opacity: 1, duration: 0.3, ease: "steps(3)" });
    gsap.fromTo(
      desk,
      { y: ground - 6 * s },
      { y: ground, duration: 0.35, ease: "steps(4)", onUpdate: () => desk.place() },
    );
  }
  await walkTo(c, chair - s);
  if (run.dead) return;
  if (!c.instant) {
    draw(a, HALF_SIT);
    await run.wait(0.14);
  }
  a.place(chair);
  seated = true;
  if (stage.dataset.coderClients != null)
    void serveClients(c, chair, ground, turned, (sprite) => {
      client = sprite;
    });
  run.loop(6, (i) => {
    if (!turned.on) draw(a, TYPE[i % TYPE.length]);
    lines += 1 / 70;
    if (lines > 1.15) lines = 0;
    desk.clear();
    drawDesk(desk.pen, Math.min(1, lines), i % 4 < 2);
  });
}

/**
 * Clients come in from the left one at a time, hand over a note, a coin spins up over the monitor, and they walk
 * back out the way they came.
 */
async function serveClients(
  c: Ctx,
  chair: number,
  ground: number,
  turned: { on: boolean },
  track: (sprite: Sprite | null) => void,
) {
  const { run, s, layer } = c;
  const a = c.actor;
  const spot = chair - 13 * s;
  const door = entryX(c, spot, 520);
  await run.wait(c.instant ? 1.5 : 2.5);
  for (let n = 0; !run.dead; n++) {
    const look = LOOKS[n % LOOKS.length];
    const cl = new Sprite(layer, ACTOR.w, ACTOR.h, ACTOR.ox, s, "px-coder px-coder--actor");
    track(cl);
    const show = (pose: Pose, holding?: "note") => {
      cl.clear();
      drawClient(cl.pen, pose, look, holding);
    };
    cl.place(door, ground);
    show(STAND);
    appear(cl);
    await walk({ ...c, instant: false }, cl, spot, (pose) => show(pose));
    if (run.dead) return;
    show(STAND);
    await run.wait(0.3);
    if (run.dead) return;

    // He swivels round on the chair to take the money.
    turned.on = true;
    a.flip = true;
    a.place();
    draw(a, TAKE);
    show(PAY, "note");
    await run.wait(0.6);
    if (run.dead) return;
    show(STAND);
    draw(a, TAKE, (p) => drawNote(p, [TAKE.armF.f[0] + 1, TAKE.armF.f[1] - 2]));
    await run.wait(0.4);
    if (run.dead) return;
    void coinPop(c, chair + 17 * s, ground - 25 * s);
    a.flip = false;
    a.place();
    turned.on = false;
    await run.wait(0.4);
    if (run.dead) return;

    await walk({ ...c, instant: false }, cl, door, (pose) => show(pose));
    if (run.dead) return;
    await run.tween(cl.el, { opacity: 0, duration: 0.3, ease: "steps(3)" });
    cl.remove();
    track(null);
    await run.wait(1.8 + Math.random() * 2);
  }
}

/** A coin spins up out of the monitor and fades. */
async function coinPop(c: Ctx, x: number, y: number) {
  const coin = new Sprite(c.layer, 8, 8, 4, c.s, "px-coder px-coder--prop");
  coin.place(x, y);
  const stop = c.run.loop(10, (i) => {
    coin.clear();
    drawCoin(coin.pen, [0, -4], i);
  });
  await c.run.tween(coin, { y: y - 10 * c.s, duration: 0.8, ease: "steps(8)", onUpdate: () => coin.place() });
  await c.run.tween(coin.el, { opacity: 0, duration: 0.3, ease: "steps(3)" });
  stop();
  coin.remove();
}

async function sceneDrum(c: Ctx) {
  const { stage, anchor, s, run } = c;
  const A = rel(anchor, stage);
  const ground = A.y + A.h * num(anchor.dataset.coderY, 0.06);
  const x = A.x + A.w * num(anchor.dataset.coderX, 0.5);
  const a = c.actor;
  a.place(c.instant ? x : stage.offsetWidth + ACTOR.w * s * 0.3, ground);
  draw(a, STAND);
  c.scene.standUp = async () => setDrumBoost(0);

  const sweat: [number, number, number][] = [];
  const tired = () =>
    run.loop(3, (i) => {
      if (i % 3 === 0) sweat.push([-4 - (i % 2), -25, 0]);
      for (const d of sweat) {
        d[0] -= 1;
        d[1] += 2;
        d[2]++;
      }
      while (sweat.length && sweat[0][2] > 4) sweat.shift();
      draw(a, TIRED[i % TIRED.length], (p) =>
        drawSweat(
          p,
          sweat.map(([sx, sy]) => [sx, sy] as Pt),
        ),
      );
    });

  if (c.instant) {
    tired();
    return;
  }
  gsap.set(a.el, { opacity: 0 });
  await run.wait(0.9);
  appear(a);
  await walkTo(c, x, 200);
  if (run.dead) return;
  draw(a, STAND);
  await run.wait(0.35);
  if (run.dead) return;
  // Off he goes: the drum spins up under him, then both run down together.
  const speed = { fps: 15, boost: 260 };
  setDrumBoost(speed.boost);
  const stop = run.loop(
    () => speed.fps,
    (i) => draw(a, RUN[i % RUN.length]),
  );
  await run.wait(4.2);
  await run.tween(speed, {
    fps: 4,
    boost: 0,
    duration: 1.4,
    ease: "power2.in",
    onUpdate: () => setDrumBoost(speed.boost),
  });
  stop();
  if (run.dead) return;
  setDrumBoost(0);
  tired();
}

async function scenePose(c: Ctx) {
  const { stage, anchor, s, run } = c;
  const A = rel(anchor, stage);
  const ground = A.y + A.h * num(anchor.dataset.coderY, 0.97);
  const x = Math.max(14 * s, A.x + A.w * num(anchor.dataset.coderX, 0) - 24 * s);
  const a = c.actor;
  a.place(c.instant ? x : entryX(c, x, 200), ground);
  draw(a, STAND);
  if (!c.instant) {
    gsap.set(a.el, { opacity: 0 });
    await run.wait(0.9);
    appear(a);
    await walkTo(c, x);
    if (run.dead) return;
    draw(a, STAND);
    await run.wait(0.3);
  }
  run.loop(2, (i) => draw(a, POSE[i % 2], (p) => drawSparkle(p, [10, -27 + (i % 2)], i % 2 === 1)));
}

async function sceneWrite(c: Ctx) {
  const { stage, anchor, s, run } = c;
  const A = rel(anchor, stage);
  const ground = A.y + A.h * num(anchor.dataset.coderY, 0.92);
  const x = Math.max(10 * s, A.x + A.w * num(anchor.dataset.coderX, 0) + 4 * s);
  const a = c.actor;
  const started = performance.now();
  a.place(c.instant ? x : entryX(c, x, 200), ground);
  draw(a, STAND);
  const pencilUp = (p: Pen) => drawPencil(p, [9, -42], [9, -2]);
  const proud = () => draw(a, PROUD, pencilUp);

  if (c.instant) {
    proud();
    return;
  }
  gsap.set(a.el, { opacity: 0 });
  await run.wait(0.9);
  appear(a);
  await walkTo(c, x);
  if (run.dead) return;
  draw(a, STAND);
  // Wait for the letter to be out of the envelope.
  await run.wait(Math.max(0.2, 3.9 - (performance.now() - started) / 1000));
  if (run.dead) return;

  // Aim the pencil at the blank lines low on the letter, within his reach. On phones the letter rises higher and
  // its text fills what shows, so he signs the front of the envelope instead, in paper-coloured ink.
  const phone = window.innerWidth < 640;
  const letter = (!phone && anchor.querySelector<HTMLElement>("[data-coder-target]")) || anchor;
  const L = letter.getBoundingClientRect();
  const H = stage.getBoundingClientRect();
  const [fx, fy] = phone ? [0.2, 0.72] : [0.25, 0.55];
  const tx = Math.min(48, Math.max(12, (L.left - H.left + L.width * fx - a.x) / s));
  const ty = Math.min(-24, Math.max(-78, (L.top - H.top + L.height * fy - a.y) / s));
  const inkColour = phone ? "#efe9df" : undefined;
  // The writing goes on its own canvas, without the paper rim the figure wears.
  const ink = new Sprite(c.layer, ACTOR.w, ACTOR.h, ACTOR.ox, s, "px-coder");
  ink.place(a.x, a.y);
  const grip: Pt = [5, -16];
  const marks: Pt[] = [];
  let last: Pt | null = null;
  // Three lines of joined-up scrawl: a small wave along each line, the pen lifted between words.
  const WAVE = [0, -1, -2, -1, 0, 1, 0, -1, -2, -2, -1, 0, 1, 0];
  const COLS = WAVE.length;
  const FRAMES = COLS * 3;
  await new Promise<void>((resolve) => {
    const stop = run.loop(10, (i) => {
      if (i >= FRAMES) {
        stop();
        resolve();
        return;
      }
      const row = Math.floor(i / COLS);
      const col = i % COLS;
      const tip: Pt = [Math.round(tx + col - 4 + (row % 2)), Math.round(ty + row * 5 + WAVE[col])];
      const from: Pt | null = col % 5 === 0 ? null : last;
      if (from) {
        // Join the stroke so it reads as handwriting rather than dots.
        const steps = Math.max(Math.abs(tip[0] - from[0]), Math.abs(tip[1] - from[1]), 1);
        for (let k = 1; k <= steps; k++)
          marks.push([
            Math.round(from[0] + ((tip[0] - from[0]) * k) / steps),
            Math.round(from[1] + ((tip[1] - from[1]) * k) / steps),
          ]);
      } else marks.push(tip);
      last = tip;
      const nudge = Math.round((col - 6) / 4);
      const g: Pt = [grip[0] + nudge, grip[1] + row];
      const dx = tip[0] - g[0];
      const dy = tip[1] - g[1];
      const len = Math.hypot(dx, dy) || 1;
      const end: Pt = [g[0] - (dx / len) * 9, g[1] - (dy / len) * 9];
      const pose: Pose = {
        ...WRITE,
        armF: { k: WRITE.armF.k, f: [g[0], g[1] - 1] },
        armB: { k: WRITE.armB.k, f: [g[0] - 1, g[1] + 1] },
      };
      ink.clear();
      drawMarks(ink.pen, marks, inkColour);
      draw(a, pose, (p) => drawPencil(p, end, tip));
    });
  });
  if (run.dead) return;
  await run.wait(0.25);
  draw(a, { ...STAND, armF: PROUD.armF }, pencilUp);
  await run.wait(0.3);
  proud();
}

const SCENES: Record<string, (c: Ctx) => Promise<void>> = {
  desk: sceneDesk,
  drum: sceneDrum,
  pose: scenePose,
  write: sceneWrite,
};

export function PixelCoder() {
  const pathname = usePathname();
  const fixed = useRef<HTMLDivElement>(null);
  /** The one walking off across the shutter, if any. */
  const leaving = useRef<{ sprite: Sprite; run: Run } | null>(null);

  useEffect(() => {
    const stage = document.querySelector<HTMLElement>("main [data-coder-stage]");
    const play = stage ? SCENES[stage.dataset.coderStage ?? ""] : undefined;
    if (!stage || !play) {
      onCoderLeave(null);
      return;
    }
    const anchor = stage.querySelector<HTMLElement>("[data-coder-anchor]") ?? stage;
    // The layer lives outside React's markup (so hydration never trips over it) and follows the stage every frame,
    // drift and fade included, as though it were inside it.
    const layer = document.createElement("div");
    layer.className = "px-coder-layer";
    layer.setAttribute("aria-hidden", "true");
    document.body.appendChild(layer);
    const follow = () => {
      const r = stage.getBoundingClientRect();
      layer.style.transform = `translate3d(${r.left + window.scrollX}px, ${r.top + window.scrollY}px, 0)`;
      layer.style.width = `${r.width}px`;
      layer.style.height = `${r.height}px`;
      layer.style.opacity = getComputedStyle(stage).opacity;
    };
    follow();
    gsap.ticker.add(follow);

    let run = makeRun();
    let ctx: Ctx | null = null;
    let gone = false;

    const start = (instant: boolean) => {
      run.kill();
      layer.replaceChildren();
      run = makeRun();
      const s = scaleFor();
      const actor = new Sprite(layer, ACTOR.w, ACTOR.h, ACTOR.ox, s, "px-coder px-coder--actor");
      ctx = { run, stage, anchor, layer, actor, s, instant, scene: {} };
      void play(ctx);
    };
    start(prefersReducedMotion());

    let resizeTimer = 0;
    let width = window.innerWidth;
    const onResize = () => {
      // Phones resize when their toolbars slide; only a real width change re-lays the scene.
      if (window.innerWidth === width || gone) return;
      width = window.innerWidth;
      clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => start(true), 200);
    };
    window.addEventListener("resize", onResize);

    onCoderLeave(async () => {
      const c = ctx;
      if (!c || gone || prefersReducedMotion()) return;
      gone = true;
      await c.scene.standUp?.();
      c.run.kill();
      const box = c.actor.el.getBoundingClientRect();
      if (box.right < 0 || box.left > window.innerWidth || box.bottom < 0 || box.top > window.innerHeight) {
        c.actor.el.style.visibility = "hidden";
        return;
      }
      // Hand him over to the fixed layer above the shutter and walk him off to the right.
      const host = fixed.current!;
      leaving.current?.run.kill();
      leaving.current?.sprite.remove();
      const sprite = new Sprite(host, ACTOR.w, ACTOR.h, ACTOR.ox, c.s, "px-coder px-coder--actor");
      sprite.place(box.left + ACTOR.ox * c.s, box.bottom);
      c.actor.el.style.visibility = "hidden";
      const walk = makeRun();
      leaving.current = { sprite, run: walk };
      walk.loop(WALK_FPS, (i) => {
        sprite.clear();
        drawCoder(sprite.pen, WALK[i % WALK.length]);
      });
      void walk
        .tween(sprite, {
          x: window.innerWidth + ACTOR.w * c.s,
          duration: 1.8,
          ease: "none",
          onUpdate: () => sprite.place(),
        })
        .then(() => {
          walk.kill();
          sprite.remove();
          if (leaving.current?.sprite === sprite) leaving.current = null;
        });
    });

    return () => {
      run.kill();
      clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
      onCoderLeave(null);
      setDrumBoost(0);
      gsap.ticker.remove(follow);
      layer.remove();
    };
  }, [pathname]);

  return <div ref={fixed} className="px-coder-fixed" aria-hidden="true" />;
}
