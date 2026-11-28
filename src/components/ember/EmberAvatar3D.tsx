"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import gsap from "gsap";

/** One block: grid column, grid row, colour (0xRRGGBB) and depth (0 far → 1 near). Built from the founder photo. */
type Cell = [number, number, number, number];
interface AvatarData {
  cols: number;
  rows: number;
  cells: Cell[];
}

const BLOOD = new THREE.Color("#8a2b1d");
const RELIEF = 7; // how far, in blocks, the nearest block stands in front of the furthest

/**
 * The founder as a sculpture of blocks, the same rounded blocks as the Nexora mark in the hero. Each block takes
 * its colour from the photograph (pulled toward the palette) and its depth from a depth map of it, so the face has
 * real relief. The blocks fly in and assemble when the frame comes into view; the head turns toward the pointer;
 * blocks under the pointer push forward and flush oxblood; dragging spins it. Still under reduced motion.
 */
export function EmberAvatar3D({ src = "/ember/avatar.json", label }: { src?: string; label: string }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let disposed = false;
    let cleanup = () => {};

    fetch(src)
      .then((r) => r.json() as Promise<AvatarData>)
      .then((data) => {
        if (disposed) return;
        cleanup = mount(el, data, reduced);
      })
      .catch(() => (el.dataset.fallback = "true"));

    return () => {
      disposed = true;
      cleanup();
    };
  }, [src]);

  return <div ref={host} className="em-avatar" role="img" aria-label={label} />;
}

function mount(el: HTMLDivElement, data: AvatarData, reduced: boolean) {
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
  renderer.toneMappingExposure = 1;
  el.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  scene.environmentIntensity = 0.45;
  const key = new THREE.DirectionalLight("#fff4e6", 1.9);
  key.position.set(-30, 40, 60);
  scene.add(key);
  scene.add(new THREE.HemisphereLight("#fbf6ee", "#b8ab98", 0.7));
  const rim = new THREE.DirectionalLight("#ffe2cc", 0.9);
  rim.position.set(40, 10, -30);
  scene.add(rim);

  const camera = new THREE.PerspectiveCamera(30, 1, 1, 1000);
  const { cols, rows, cells } = data;
  const count = cells.length;

  const geo = new RoundedBoxGeometry(0.9, 0.9, 0.9, 2, 0.14);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0 });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const group = new THREE.Group();
  group.add(mesh);
  scene.add(group);

  // Targets, colours and a scattered start for each block. Deterministic, so every load assembles the same way.
  const home = new Float32Array(count * 3);
  const from = new Float32Array(count * 3);
  const delay = new Float32Array(count);
  const base: THREE.Color[] = [];
  const push = new Float32Array(count);
  const hash = (n: number) => {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  cells.forEach(([x, y, c, z], i) => {
    home[i * 3] = x - cols / 2 + 0.5;
    home[i * 3 + 1] = rows / 2 - y - 0.5;
    home[i * 3 + 2] = z * RELIEF;
    const a = hash(i) * Math.PI * 2;
    const r = 30 + hash(i + 7) * 40;
    from[i * 3] = Math.cos(a) * r;
    from[i * 3 + 1] = Math.sin(a) * r * 0.7 + 20;
    from[i * 3 + 2] = -40 + hash(i + 13) * 80;
    // Top rows land first, with a little noise so the edge of the wave is soft.
    delay[i] = (y / rows) * 1.1 + hash(i + 29) * 0.35;
    const col = new THREE.Color(c);
    base.push(col);
    mesh.setColorAt(i, col);
  });

  const resize = () => {
    const w = el.clientWidth;
    const h = el.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Fit the whole bust in frame with a little air.
    const fitH = (rows * 1.08) / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const fitW = (cols * 1.08) / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / camera.aspect;
    camera.position.set(0, 0, Math.max(fitH, fitW) + RELIEF);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(el);

  // Pointer: where it is on the sculpture's plane, and the turn of the head.
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2(9, 9);
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -RELIEF * 0.6);
  const hit = new THREE.Vector3();
  const local = new THREE.Vector3(999, 999, 0);
  let over = false;
  let yaw = 0;
  let pitch = 0;
  let spin = 0;
  let spinV = 0;
  let dragging = false;
  let lastX = 0;
  const onMove = (e: PointerEvent) => {
    const r = el.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    over = Math.abs(ndc.x) <= 1.1 && Math.abs(ndc.y) <= 1.1;
    if (dragging) {
      spinV = (e.clientX - lastX) * 0.008;
      spin += spinV;
      lastX = e.clientX;
    }
  };
  const onDown = (e: PointerEvent) => {
    dragging = true;
    lastX = e.clientX;
  };
  const onUp = () => (dragging = false);
  const onLeave = () => (over = false);
  window.addEventListener("pointermove", onMove, { passive: true });
  el.addEventListener("pointerdown", onDown);
  el.addEventListener("pointerleave", onLeave);
  window.addEventListener("pointerup", onUp);

  const dummy = new THREE.Object3D();
  const tmp = new THREE.Color();
  const easeOut = gsap.parseEase("expo.out");
  let started = reduced ? -100 : -1;
  let clock0 = performance.now();

  const render = () => {
    const now = performance.now();
    const t = (now - clock0) / 1000;
    const since = started < 0 ? 0 : t - started;

    // Head turn: toward the pointer, plus whatever the drag added, settling back.
    if (!dragging) {
      spin += spinV;
      spinV *= 0.93;
      spin *= 0.97;
    }
    const wantYaw = (over ? ndc.x * 0.38 : Math.sin(t * 0.35) * 0.12) + spin;
    const wantPitch = over ? -ndc.y * 0.18 : 0.02;
    yaw += (wantYaw - yaw) * 0.06;
    pitch += (wantPitch - pitch) * 0.06;
    group.rotation.set(pitch, yaw, 0);
    group.updateMatrixWorld();

    // The pointer on the sculpture, in its own coordinates.
    if (over) {
      raycaster.setFromCamera(ndc, camera);
      const worldPlane = plane.clone().applyMatrix4(group.matrixWorld);
      if (raycaster.ray.intersectPlane(worldPlane, hit)) local.copy(group.worldToLocal(hit.clone()));
    }

    for (let i = 0; i < count; i++) {
      const hx = home[i * 3];
      const hy = home[i * 3 + 1];
      const hz = home[i * 3 + 2];
      // Assembly.
      const p = reduced ? 1 : Math.min(1, Math.max(0, (since - delay[i]) / 1.4));
      const e = easeOut(p);
      // Breathing: a slow wave across the face.
      const wave = reduced ? 0 : Math.sin(t * 1.3 - (hx + hy) * 0.18) * 0.18;
      // The pointer pushes nearby blocks forward.
      const dx = hx - local.x;
      const dy = hy - local.y;
      const near = over && !reduced ? Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / 7) : 0;
      push[i] += (near - push[i]) * 0.12;

      dummy.position.set(
        from[i * 3] + (hx - from[i * 3]) * e,
        from[i * 3 + 1] + (hy - from[i * 3 + 1]) * e,
        from[i * 3 + 2] + (hz + wave + push[i] * 3.2 - from[i * 3 + 2]) * e,
      );
      const turn = (1 - e) * (hash(i) * 6 - 3);
      dummy.rotation.set(turn, turn * 0.7, push[i] * 0.6);
      dummy.scale.setScalar((0.25 + e * 0.75) * (1 + push[i] * 0.12));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      tmp.copy(base[i]).lerp(BLOOD, Math.min(1, push[i] * 1.1));
      mesh.setColorAt(i, tmp);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    renderer.render(scene, camera);
  };

  // Run only while visible; assemble the first time it is seen.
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
      if (entry.isIntersecting && started < 0 && !reduced) {
        clock0 = performance.now();
        started = 0;
      }
      run(entry.isIntersecting && !reduced);
      if (reduced) render();
    },
    { threshold: 0.15 },
  );
  io.observe(el);
  if (reduced) render();
  el.dataset.ready = "true";

  return () => {
    run(false);
    io.disconnect();
    ro.disconnect();
    window.removeEventListener("pointermove", onMove);
    el.removeEventListener("pointerdown", onDown);
    el.removeEventListener("pointerleave", onLeave);
    window.removeEventListener("pointerup", onUp);
    geo.dispose();
    mat.dispose();
    mesh.dispose();
    env.dispose();
    pmrem.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
