"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import gsap from "gsap";

/* ---------------------------------------------------------------------------------------------------------------
 * A character head built from scratch out of the same rounded blocks as the Nexora mark. Nothing comes from a
 * photograph: every block is placed by the rules below.
 * ------------------------------------------------------------------------------------------------------------- */

const C = {
  skin: "#e7d3bd",
  skinShade: "#dcc4aa",
  hair: "#1a1916",
  hairHi: "#2c2924",
  white: "#f4efe6",
  ink: "#1a1916",
  jacket: "#25231f",
  shirt: "#efe9df",
  blood: "#8a2b1d",
  paper2: "#e6dfd2",
};

type Role = "head" | "hair" | "body" | "pupilL" | "pupilR" | "eyeL" | "eyeR" | "browL" | "browR" | "cheek" | "mouth" | "pin";

interface Block {
  role: Role;
  /** Resting position in the head's or the body's own space. */
  p: THREE.Vector3;
  /** Grin position (mouth blocks only). */
  q?: THREE.Vector3;
  s: number;
  /** Grin scale (mouth blocks only). */
  sq?: number;
  color: THREE.Color;
  /** Grin colour (mouth blocks only). */
  cq?: THREE.Color;
}

const HEAD_Y = 4.5; // the head's pivot, above the neck

function buildCharacter(): Block[] {
  const blocks: Block[] = [];
  const add = (role: Role, x: number, y: number, z: number, color: string, s = 1) =>
    blocks.push({ role, p: new THREE.Vector3(x, y, z), s, color: new THREE.Color(color) });

  // Head: a rounded box (a superellipsoid), kept as a shell so only visible blocks are drawn.
  const ax = 5.4, ay = 6.2, az = 5.0, pw = 3;
  const inside = (x: number, y: number, z: number) => Math.abs(x / ax) ** pw + Math.abs(y / ay) ** pw + Math.abs(z / az) ** pw <= 1;
  const front = new Map<string, number>();
  for (let x = -5; x <= 5; x++)
    for (let y = -6; y <= 6; y++)
      for (let z = -5; z <= 5; z++) {
        if (!inside(x, y, z)) continue;
        const shell = !inside(x + 1, y, z) || !inside(x - 1, y, z) || !inside(x, y + 1, z) || !inside(x, y - 1, z) || !inside(x, y, z + 1) || !inside(x, y, z - 1);
        if (!shell) continue;
        const key = `${x},${y}`;
        front.set(key, Math.max(front.get(key) ?? -99, z));
        // Hair: the crown, the back and the sides above the ears.
        const isHair = y >= 3 || (z <= -2 && y >= -2) || (Math.abs(x) >= 5 && y >= 1) || (y >= 2 && z <= 3 && Math.abs(x) >= 3);
        add(isHair ? "hair" : "head", x, y, z, isHair ? ((x + y + z) % 3 === 0 ? C.hairHi : C.hair) : z < 2 ? C.skinShade : C.skin);
      }
  const fz = (x: number, y: number) => front.get(`${x},${y}`) ?? 4;

  // The quiff: a swoop of hair that lifts off the forehead and curls to the right.
  for (let x = -4; x <= 4; x++) {
    const rise = Math.round(1.6 + Math.cos((x + 1.2) * 0.42) * 1.6);
    for (let k = 0; k < rise; k++) add("hair", x, 6 + k, 1 + Math.round(x * 0.25) + (k === rise - 1 ? 1 : 0), (x + k) % 2 ? C.hair : C.hairHi);
  }
  for (let x = -4; x <= 3; x++) add("hair", x + 0.5, 5, fz(x, 4) + 0.6, C.hair, 0.95);

  // Ears.
  for (const sx of [-1, 1]) for (let y = -1; y <= 1; y++) add("head", sx * 6, y, 0, C.skin, 0.95);

  // Eyes: whites set into the face, pupils floating in front so they can look around.
  for (const [role, x0] of [["eyeL", -2.5], ["eyeR", 2.5]] as const) {
    add(role, x0 - 0.5, 0.6, fz(Math.round(x0), 1) + 0.2, C.white, 0.98);
    add(role, x0 + 0.5, 0.6, fz(Math.round(x0), 1) + 0.2, C.white, 0.98);
  }
  add("pupilL", -2.5, 0.6, fz(-2, 1) + 0.75, C.ink, 0.62);
  add("pupilR", 2.5, 0.6, fz(2, 1) + 0.75, C.ink, 0.62);

  // Brows.
  for (const [role, x0] of [["browL", -2.5], ["browR", 2.5]] as const)
    for (const dx of [-0.75, 0, 0.75]) add(role, x0 + dx, 2.2, fz(Math.round(x0), 2) + 0.55, C.ink, 0.55);

  // Nose.
  add("head", 0, -0.6, fz(0, -1) + 0.8, C.skin, 0.9);

  // Cheeks, a little blush.
  for (const sx of [-1, 1]) add("cheek", sx * 3.6, -1.6, fz(sx * 3, -2) + 0.45, C.blood, 0.55);

  // Mouth: every block knows where it sits in the resting smile and in the grin.
  const mz = fz(0, -3) + 0.45;
  const mouth = (p: [number, number], q: [number, number], s: number, sq: number, c: string, cq: string) =>
    blocks.push({ role: "mouth", p: new THREE.Vector3(p[0], p[1], mz), q: new THREE.Vector3(q[0], q[1], mz + 0.05), s, sq, color: new THREE.Color(c), cq: new THREE.Color(cq) });
  for (let i = 0; i <= 10; i++) {
    const x = -2.5 + i * 0.5;
    // Lips: a smile, then the lower edge of the open grin.
    mouth([x, -3.1 + 0.13 * x * x], [x, -3.75 + 0.16 * x * x], 0.5, 0.5, C.ink, C.ink);
  }
  for (let i = 0; i <= 8; i++) {
    const x = -2 + i * 0.5;
    // Teeth: hidden in the smile, a row across the top of the grin.
    mouth([x, -3.1 + 0.13 * x * x], [x, -2.55 + 0.05 * x * x], 0, 0.48, C.white, C.white);
    // Inside of the mouth.
    mouth([x, -3.1 + 0.13 * x * x], [x, -3.1 + 0.1 * x * x], 0, 0.5, C.blood, C.blood);
  }

  // Neck, then the jacket, the shirt collar and a pin on the lapel, in the body's space (the head sits at HEAD_Y).
  for (let y = -4; y <= -1; y++)
    for (let a = 0; a < 10; a++) {
      const t = (a / 10) * Math.PI * 2;
      add("body", Math.round(Math.cos(t) * 1.7), y, Math.round(Math.sin(t) * 1.6), C.skinShade);
    }
  for (let x = -9; x <= 9; x++)
    for (let y = -11; y <= -4; y++) {
      const top = -4 - (Math.abs(x) / 9) ** 2 * 2.4;
      if (y > top) continue;
      for (let z = -3; z <= 3; z++) {
        const edge = z === 3 || z === -3 || Math.abs(x) === 9 || y >= top - 1;
        if (!edge) continue;
        const depth = -4 - y;
        const collar = z === 3 && Math.abs(x) <= 0.9 + depth * 0.22;
        // An oxblood tie down the middle of the shirt: the one accent, like the steps of the mark.
        const tie = z === 3 && x === 0 && depth >= 1;
        add("body", x, y, z, tie ? C.blood : collar ? C.shirt : C.jacket);
      }
    }
  add("body", 0, -4, 3.6, C.blood, 0.85); // the knot
  add("pin", -5, -7, 3.75, C.paper2, 0.5);
  return blocks;
}

/**
 * The character in WebGL. The head follows the pointer anywhere on the page and its pupils track it; hovering
 * makes it grin and blush, a click makes it wink and hop; it blinks, glances around when left alone, and assembles
 * from flying blocks the first time it is seen. Still under reduced motion.
 */
export function EmberAvatar3D({ label }: { label: string }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    return mount(el, window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  return <div ref={host} className="em-avatar" role="img" aria-label={label} />;
}

function mount(el: HTMLDivElement, reduced: boolean) {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch {
    el.dataset.fallback = "true";
    return () => {};
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  el.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  scene.environmentIntensity = 0.4;
  const key = new THREE.DirectionalLight("#fff4e6", 2.0);
  key.position.set(-20, 30, 40);
  scene.add(key);
  scene.add(new THREE.HemisphereLight("#fbf6ee", "#b8ab98", 0.75));
  const rim = new THREE.DirectionalLight("#ffd9c2", 1.0);
  rim.position.set(30, 12, -25);
  scene.add(rim);

  const camera = new THREE.PerspectiveCamera(28, 1, 1, 400);
  const blocks = buildCharacter();
  const n = blocks.length;
  const geo = new RoundedBoxGeometry(0.92, 0.92, 0.92, 2, 0.16);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0 });
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(mesh);

  const hash = (i: number) => {
    const s = Math.sin(i * 91.7 + 13.1) * 43758.5453;
    return s - Math.floor(s);
  };
  const start = blocks.map((_, i) => new THREE.Vector3((hash(i) - 0.5) * 70, 30 + hash(i + 3) * 40, (hash(i + 7) - 0.5) * 60));
  // Body first, then the face, the hair last: it builds itself from the shoulders up.
  const delay = blocks.map((b, i) => (b.role === "body" || b.role === "pin" ? 0 : b.role === "hair" ? 0.9 : 0.45) + hash(i + 11) * 0.6);
  blocks.forEach((b, i) => mesh.setColorAt(i, b.color));

  const resize = () => {
    const w = el.clientWidth;
    const h = el.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const fitH = 26 / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const fitW = 24 / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / camera.aspect;
    camera.position.set(0, 3, Math.max(fitH, fitW) + 4);
    camera.lookAt(0, 1.6, 0);
    camera.updateProjectionMatrix();
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(el);

  // State.
  const s = {
    yaw: 0, pitch: 0, roll: 0, yawV: 0,
    gazeX: 0, gazeY: 0,
    grin: 0, wantGrin: 0,
    blinkL: 1, blinkR: 1,
    hop: 0, pop: 0,
    spin: 0, spinV: 0,
  };
  const pointer = { x: 0, y: 0, last: performance.now(), seen: false };
  let dragging = false;
  let dragX = 0;

  const onMove = (e: PointerEvent) => {
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height * 0.4;
    pointer.x = THREE.MathUtils.clamp((e.clientX - cx) / (window.innerWidth * 0.5), -1, 1);
    pointer.y = THREE.MathUtils.clamp((e.clientY - cy) / (window.innerHeight * 0.5), -1, 1);
    pointer.last = performance.now();
    pointer.seen = true;
    if (dragging) {
      s.spinV = (e.clientX - dragX) * 0.01;
      s.spin += s.spinV;
      dragX = e.clientX;
    }
  };
  const onEnter = () => (s.wantGrin = 1);
  const onLeave = () => {
    dragging = false;
    s.wantGrin = 0;
  };
  const onDown = (e: PointerEvent) => {
    dragging = true;
    dragX = e.clientX;
  };
  const onUp = () => (dragging = false);
  const onClick = () => {
    if (reduced) return;
    // A wink, a hop, and the hair pops.
    gsap.timeline()
      .to(s, { blinkL: 0.08, duration: 0.09, ease: "power2.in" })
      .to(s, { blinkL: 1, duration: 0.25, ease: "power2.out" }, 0.35);
    gsap.fromTo(s, { hop: 0 }, { hop: 1, duration: 0.7, ease: "power1.inOut", onComplete: () => void (s.hop = 0) });
    gsap.fromTo(s, { pop: 1 }, { pop: 0, duration: 1.1, ease: "elastic.out(1, 0.4)" });
    gsap.fromTo(s, { roll: 0.18 }, { roll: 0, duration: 0.9, ease: "elastic.out(1, 0.5)" });
  };
  window.addEventListener("pointermove", onMove, { passive: true });
  el.addEventListener("pointerenter", onEnter);
  el.addEventListener("pointerleave", onLeave);
  el.addEventListener("pointerdown", onDown);
  window.addEventListener("pointerup", onUp);
  el.addEventListener("click", onClick);

  // Blinking, every few seconds, both eyes.
  let blinkTimer = 0;
  const scheduleBlink = () => {
    blinkTimer = window.setTimeout(() => {
      gsap.timeline()
        .to(s, { blinkL: 0.08, blinkR: 0.08, duration: 0.07, ease: "power2.in" })
        .to(s, { blinkL: 1, blinkR: 1, duration: 0.14, ease: "power2.out" });
      scheduleBlink();
    }, 2400 + Math.random() * 3200);
  };
  if (!reduced) scheduleBlink();

  const head = new THREE.Matrix4();
  const body = new THREE.Matrix4();
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const headQ = new THREE.Quaternion();
  const bodyQ = new THREE.Quaternion();
  const e3 = new THREE.Euler();
  const v = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const col = new THREE.Color();
  const easeOut = gsap.parseEase("expo.out");
  let born = -1;
  const t0 = performance.now();

  const render = () => {
    const now = performance.now();
    const t = (now - t0) / 1000;
    const since = born < 0 ? 0 : t - born;

    // Where to look: the pointer, or, left alone for a while, a slow look around.
    const idle = !pointer.seen || now - pointer.last > 3500;
    const lookX = idle ? Math.sin(t * 0.5) * 0.55 + Math.sin(t * 1.3) * 0.12 : pointer.x;
    const lookY = idle ? Math.sin(t * 0.37) * 0.25 : pointer.y;
    if (!dragging) {
      s.spin += s.spinV;
      s.spinV *= 0.92;
      s.spin *= 0.95;
    }
    const wantYaw = lookX * 0.6 + s.spin;
    const prevYaw = s.yaw;
    s.yaw += (wantYaw - s.yaw) * 0.08;
    s.yawV = s.yaw - prevYaw;
    s.pitch += (lookY * 0.32 - s.pitch) * 0.08;
    s.gazeX += (lookX - s.gazeX) * 0.2;
    s.gazeY += (lookY - s.gazeY) * 0.2;
    s.grin += (s.wantGrin - s.grin) * 0.12;

    const hopY = Math.sin(s.hop * Math.PI) * 1.6;
    const bob = reduced ? 0 : Math.sin(t * 1.6) * 0.18;
    e3.set(s.pitch, s.yaw, s.roll - s.yaw * 0.08);
    q.setFromEuler(e3);
    head.compose(v.set(0, HEAD_Y + bob + hopY, 0), q, sc.set(1, 1, 1));
    e3.set(s.pitch * 0.15, s.yaw * 0.3, 0);
    q.setFromEuler(e3);
    body.compose(v.set(0, bob * 0.4 + hopY * 0.6, 0), q, sc.set(1, 1, 1));

    headQ.setFromRotationMatrix(head);
    bodyQ.setFromRotationMatrix(body);
    for (let i = 0; i < n; i++) {
      const b = blocks[i];
      let x = b.p.x, y = b.p.y, z = b.p.z, size = b.s;
      const sx = 1;
      let sy = 1;
      col.copy(b.color);
      switch (b.role) {
        case "pupilL":
        case "pupilR":
          x += s.gazeX * 0.45;
          y -= s.gazeY * 0.35;
          sy = b.role === "pupilL" ? s.blinkL : s.blinkR;
          break;
        case "eyeL":
          sy = s.blinkL;
          break;
        case "eyeR":
          sy = s.blinkR;
          break;
        case "browL":
        case "browR": {
          const side = b.role === "browL" ? -1 : 1;
          y += s.grin * 0.45 + (1 - s.blinkL) * -0.2;
          y += (x - side * 2.5) * side * 0.08 * (1 - s.grin); // a slight slant at rest, level when grinning
          sy = 0.55;
          break;
        }
        case "cheek":
          size = b.s * (0.75 + s.grin * 0.55);
          break;
        case "mouth":
          x = b.p.x + (b.q!.x - b.p.x) * s.grin;
          y = b.p.y + (b.q!.y - b.p.y) * s.grin;
          z = b.p.z + (b.q!.z - b.p.z) * s.grin;
          size = b.s + (b.sq! - b.s) * s.grin;
          col.copy(b.color).lerp(b.cq!, s.grin);
          break;
        case "hair": {
          // Hair lags behind the turn of the head and pops on a click.
          const lift = Math.max(0, y - 2);
          x -= s.yawV * 6 * lift;
          const pop = s.pop * (0.4 + hash(i) * 0.9);
          x += (x / 6) * pop;
          y += pop * 0.8;
          z += (z / 6) * pop;
          break;
        }
      }

      // Assembly: from a scattered start to the place above.
      const p = reduced ? 1 : Math.min(1, Math.max(0, (since - delay[i]) / 1.3));
      const k = easeOut(p);
      v.set(x, y, z);
      v.applyMatrix4(b.role === "body" || b.role === "pin" ? body : head);
      v.lerp(start[i], 1 - k);
      const turn = (1 - k) * (hash(i + 5) * 8 - 4);
      e3.set(turn, turn * 0.6, 0);
      q.setFromEuler(e3);
      q.premultiply(b.role === "body" || b.role === "pin" ? bodyQ : headQ);
      const grow = 0.2 + k * 0.8;
      m.compose(v, q, sc.set(size * sx * grow, size * sy * grow, size * grow));
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, col);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    renderer.render(scene, camera);
  };

  let running = false;
  const loop = () => render();
  const run = (on: boolean) => {
    if (on === running) return;
    running = on;
    if (on) gsap.ticker.add(loop);
    else gsap.ticker.remove(loop);
  };
  const io = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting && born < 0) born = (performance.now() - t0) / 1000;
      if (reduced) render();
      else run(entry.isIntersecting);
    },
    { threshold: 0.15 },
  );
  io.observe(el);
  if (reduced) render();

  return () => {
    run(false);
    window.clearTimeout(blinkTimer);
    io.disconnect();
    ro.disconnect();
    window.removeEventListener("pointermove", onMove);
    el.removeEventListener("pointerenter", onEnter);
    el.removeEventListener("pointerleave", onLeave);
    el.removeEventListener("pointerdown", onDown);
    window.removeEventListener("pointerup", onUp);
    el.removeEventListener("click", onClick);
    gsap.killTweensOf(s);
    geo.dispose();
    mat.dispose();
    mesh.dispose();
    env.dispose();
    pmrem.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
