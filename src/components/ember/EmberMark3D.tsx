"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MARK } from "@/config/brand";
import { prefersReducedMotion } from "@/lib/reducedMotion";

gsap.registerPlugin(ScrollTrigger);

const PAPER = "#efe9df";
const PAPER_2 = "#e6dfd2";
const INK = "#1a1916";
const BLOOD = "#8a2b1d";
const MUTED = "#6b655c";

/** The mark's rectangles in viewBox units, as blocks: two ink stems and three steps in the palette. */
const BLOCKS = [
  ...MARK.stems.map((r) => ({ ...r, color: INK })),
  { ...MARK.steps[0], color: BLOOD },
  { ...MARK.steps[1], color: PAPER_2 },
  { ...MARK.steps[2], color: MUTED },
];

const UNIT = 1 / 100;
const DEPTH = 1.14;

/**
 * The Nexora mark built from blocks in WebGL. The blocks drop in and settle, the mark turns toward the pointer and
 * can be spun by dragging, small data blocks drift round it, and as the hero scrolls away the mark comes apart in
 * depth. One static frame under reduced motion; nothing at all if WebGL is unavailable (the page shows the SVG).
 */
export function EmberMark3D({ trigger }: { trigger: React.RefObject<HTMLElement | null> }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const reduced = prefersReducedMotion();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      el.dataset.fallback = "true";
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.32;

    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);

    // Light: a warm key from the upper left that casts the shadow, a cool fill, a rim from behind.
    const key = new THREE.DirectionalLight("#fff4e6", 2.1);
    key.position.set(-5, 9, 7);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -6;
    key.shadow.camera.right = 6;
    key.shadow.camera.top = 6;
    key.shadow.camera.bottom = -6;
    key.shadow.radius = 6;
    key.shadow.bias = -0.0004;
    scene.add(key);
    scene.add(new THREE.HemisphereLight("#fbf6ee", "#b8ab98", 0.55));
    const rim = new THREE.DirectionalLight("#ffe7d1", 1.1);
    rim.position.set(4, 3, -6);
    scene.add(rim);

    // The floor: a soft shadow and a fine grid that fades out from the middle.
    const floorY = -2.37 - 0.02;
    const shadowFloor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.16, color: new THREE.Color("#3b2a20") }));
    shadowFloor.rotation.x = -Math.PI / 2;
    shadowFloor.position.y = floorY;
    shadowFloor.receiveShadow = true;
    scene.add(shadowFloor);
    const grid = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uColor: { value: new THREE.Color(INK) } },
        vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform vec3 uColor; varying vec2 vP;
          void main(){
            vec2 g = abs(fract(vP * 1.0 - 0.5) - 0.5) / fwidth(vP * 1.0);
            float line = 1.0 - min(min(g.x, g.y), 1.0);
            float fade = 1.0 - smoothstep(2.0, 11.0, length(vP));
            gl_FragColor = vec4(uColor, line * fade * 0.11);
          }`,
      }),
    );
    grid.rotation.x = -Math.PI / 2;
    grid.position.y = floorY + 0.001;
    scene.add(grid);

    // The mark.
    const mark = new THREE.Group();
    scene.add(mark);
    const pieces = BLOCKS.map((b, i) => {
      const w = b.width * UNIT;
      const h = b.height * UNIT;
      const geo = new RoundedBoxGeometry(w, h, DEPTH, 5, 0.07);
      const mat = new THREE.MeshPhysicalMaterial({
        color: b.color,
        roughness: b.color === INK ? 0.42 : 0.55,
        metalness: 0,
        clearcoat: b.color === INK ? 0.7 : 0.35,
        clearcoatRoughness: 0.35,
        sheen: 0.4,
        sheenColor: new THREE.Color("#fff3e2"),
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const home = new THREE.Vector3((b.x + b.width / 2 - 237) * UNIT, -(b.y + b.height / 2 - 237) * UNIT, 0);
      mesh.position.copy(home);
      mark.add(mesh);
      // Where each block flies to when the mark comes apart on scroll.
      const apart = new THREE.Vector3((i - 2) * 0.55, (i % 2 ? 1 : -1) * 0.35, (i - 2) * 1.15);
      return { mesh, home, apart, spin: (i % 2 ? 1 : -1) * (0.25 + i * 0.06) };
    });

    // Small data blocks drifting in a loose shell round the mark.
    const drift = new THREE.InstancedMesh(
      new RoundedBoxGeometry(0.16, 0.16, 0.16, 2, 0.03),
      new THREE.MeshStandardMaterial({ roughness: 0.6 }),
      42,
    );
    drift.castShadow = true;
    const dummy = new THREE.Object3D();
    const palette = [INK, BLOOD, PAPER_2, MUTED, PAPER];
    // Deterministic placements, so the scene is the same on every load.
    const seeds = Array.from({ length: drift.count }, (_, i) => {
      const a = i * 2.399963; // golden angle
      const r = 3.1 + ((i * 37) % 11) / 10;
      return { a, r, y: -1.8 + ((i * 53) % 37) / 9, s: 0.6 + ((i * 29) % 7) / 10, speed: 0.08 + ((i * 17) % 5) / 60 };
    });
    seeds.forEach((_, i) => drift.setColorAt(i, new THREE.Color(palette[i % palette.length])));
    scene.add(drift);

    // Layout: the mark to the right on wide screens, above the title on tall ones.
    let wide = true;
    const resize = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      wide = w / h > 1.05;
      camera.position.set(wide ? -0.6 : 0, wide ? 2.4 : 3.6, wide ? 21 : 40);
      camera.lookAt(wide ? -4.6 : 0, wide ? -0.1 : -4.6, 0);
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    // Motion state.
    const state = { enter: reduced ? 1 : 0, apart: 0, yaw: -0.5, pitch: 0, targetYaw: -0.5, targetPitch: 0, spinV: 0 };
    const pointer = { x: 0, y: 0 };
    const born = performance.now();

    // Entrance: each block drops from above, turning, and lands in place.
    const intro = gsap.timeline({ paused: reduced });
    pieces.forEach((p, i) => {
      p.mesh.position.y = reduced ? p.home.y : p.home.y + 7 + i * 0.6;
      p.mesh.rotation.set(reduced ? 0 : 0.9 * (i % 2 ? 1 : -1), reduced ? 0 : 1.2, 0);
      intro.to(p.mesh.position, { y: p.home.y, duration: 1.5, ease: "back.out(1.25)" }, 0.15 + i * 0.12);
      intro.to(p.mesh.rotation, { x: 0, y: 0, duration: 1.6, ease: "expo.out" }, 0.15 + i * 0.12);
    });
    intro.fromTo(state, { yaw: -1.4 }, { yaw: -0.5, duration: 2.4, ease: "expo.out" }, 0);

    // Leaving the hero: the blocks come apart in depth.
    const st = trigger.current
      ? ScrollTrigger.create({
          trigger: trigger.current,
          start: "top top",
          end: "bottom top",
          scrub: true,
          onUpdate: (self) => (state.apart = self.progress),
        })
      : null;

    // Pointer: look toward it; drag to spin with momentum.
    let dragging = false;
    let lastX = 0;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      pointer.y = ((e.clientY - r.top) / r.height) * 2 - 1;
      if (dragging) {
        state.spinV = (e.clientX - lastX) * 0.006;
        state.targetYaw += state.spinV;
        lastX = e.clientX;
      }
    };
    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      el.setPointerCapture(e.pointerId);
    };
    const onUp = () => (dragging = false);
    // Touch screens have no pointer to look toward, so the mark turns slowly on its own.
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    window.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);

    const render = () => {
      const t = (performance.now() - born) / 1000;
      if (!dragging) {
        state.targetYaw += state.spinV;
        state.spinV *= 0.94;
      }
      if (!finePointer && !reduced && !dragging) {
        pointer.x = Math.sin(t * 0.45) * 0.9;
        pointer.y = Math.sin(t * 0.3) * 0.45;
      }
      const lookYaw = state.targetYaw + (reduced ? 0 : pointer.x * 0.35 + Math.sin(t * 0.25) * 0.08);
      const lookPitch = reduced ? 0.08 : 0.08 + pointer.y * 0.12;
      state.yaw += (lookYaw - state.yaw) * 0.06;
      state.pitch += (lookPitch - state.pitch) * 0.06;
      mark.rotation.y = state.yaw;
      mark.rotation.x = state.pitch;
      mark.position.y = reduced ? 0 : Math.sin(t * 0.6) * 0.06;

      const a = gsap.parseEase("power2.inOut")(state.apart);
      pieces.forEach((p) => {
        if (intro.isActive()) return;
        p.mesh.position.set(p.home.x + p.apart.x * a, p.home.y + p.apart.y * a, p.home.z + p.apart.z * a);
        p.mesh.rotation.set(p.spin * a * 0.8, p.spin * a, 0);
      });
      mark.scale.setScalar(1 - a * 0.12);

      seeds.forEach((s, i) => {
        const ang = s.a + (reduced ? 0 : t * s.speed);
        dummy.position.set(Math.cos(ang) * (s.r + a * 2), s.y + (reduced ? 0 : Math.sin(t * 0.7 + i) * 0.12), Math.sin(ang) * (s.r + a * 2));
        dummy.rotation.set(t * 0.3 + i, t * 0.2 + i * 0.5, 0);
        dummy.scale.setScalar(s.s * (1 - a * 0.4));
        dummy.updateMatrix();
        drift.setMatrixAt(i, dummy.matrix);
      });
      drift.instanceMatrix.needsUpdate = true;
      drift.position.copy(mark.position);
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
    if (reduced) {
      render();
    } else {
      intro.play();
      const io = new IntersectionObserver(([e]) => run(e.isIntersecting && !document.hidden));
      io.observe(el);
      const onVis = () => run(!document.hidden && el.getBoundingClientRect().bottom > 0);
      document.addEventListener("visibilitychange", onVis);
      run(true);
      (el as HTMLDivElement & { _cleanup?: () => void })._cleanup = () => {
        io.disconnect();
        document.removeEventListener("visibilitychange", onVis);
      };
    }
    el.dataset.ready = "true";

    return () => {
      run(false);
      (el as HTMLDivElement & { _cleanup?: () => void })._cleanup?.();
      intro.kill();
      st?.kill();
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
        }
      });
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [trigger]);

  return <div ref={host} className="em-mark3d" aria-hidden="true" />;
}
