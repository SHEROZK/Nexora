"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import gsap from "gsap";
import { prefersReducedMotion } from "@/lib/reducedMotion";

/** How many tiles each ring holds, inner to outer. */
export const RING_COUNTS = [8, 11, 14] as const;

export interface RingTile {
  src: string;
  slug: string;
}

export interface OrbitControl {
  /** 0 → 1: the rings spin open from a single stack. */
  open: number;
  /** The project whose tiles come forward. */
  active: string;
}

/** Inner to outer: tiles per ring, radius, tile width (world units), turn speed (rad/s) and direction. */
const RINGS = [
  { count: 8, radius: 3.4, width: 1.35, speed: 0.34, dir: 1 },
  { count: 11, radius: 5.0, width: 1.6, speed: 0.26, dir: -1 },
  { count: 14, radius: 6.7, width: 1.85, speed: 0.2, dir: 1 },
] as const;

const PAPER = new THREE.Color("#efe9df");
const BLOOD = new THREE.Color("#8a2b1d");

/** Same-origin, resized copies of every picture, so WebGL can read them and nothing large is downloaded. */
const texUrl = (src: string) => `/_next/image?url=${encodeURIComponent(src)}&w=640&q=75`;

const vertex = /* glsl */ `
  varying vec2 vUv;
  varying float vDepth;
  void main() {
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const fragment = /* glsl */ `
  uniform sampler2D map;
  uniform float uHot;
  uniform float uFocus;
  uniform float uOpacity;
  uniform float uLoaded;
  uniform vec3 uPaper;
  uniform vec3 uBlood;
  varying vec2 vUv;
  varying float vDepth;

  float sdRound(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  void main() {
    vec2 p = (vUv - 0.5) * vec2(1.6, 1.0);
    float d = sdRound(p, vec2(0.8, 0.5), 0.06);
    float aa = fwidth(d);
    float mask = 1.0 - smoothstep(-aa, aa, d);
    if (mask < 0.01) discard;

    // Depth of field: the further behind the focal plane, the softer the picture.
    float blur = clamp((vDepth - uFocus) * 0.55, 0.0, 5.0);
    vec3 col = texture2D(map, vUv, blur).rgb;
    col = mix(uPaper * 0.94, col, uLoaded);

    float g = dot(col, vec3(0.299, 0.587, 0.114));
    vec3 quiet = mix(vec3(g), col, 0.5);
    quiet = mix(quiet, uPaper, 0.1);
    col = mix(quiet, col, uHot);

    // Distance fades toward the paper, and the backs of cards read as paper.
    float fog = smoothstep(uFocus - 1.0, uFocus + 8.0, vDepth) * 0.6;
    col = mix(col, uPaper, fog);
    float back = gl_FrontFacing ? 0.0 : 1.0;
    col = mix(col, uPaper, back * 0.35);

    float edge = (1.0 - smoothstep(-0.028 - aa, -0.028, d)) ;
    col = mix(col, uBlood, (1.0 - edge) * uHot * (1.0 - back));

    gl_FragColor = vec4(col, mask * uOpacity);
    #include <colorspace_fragment>
  }
`;

/**
 * The work rings in WebGL: three concentric rings of pictures on a tilted, diagonal orbit, each turning the opposite
 * way to its neighbour. Far cards lose focus and fade into the paper; the tiles of the project on show come forward
 * in full colour with an oxblood edge. Hover eases the turn, dragging throws it, fast scrolling quickens it.
 */
export function OrbitRings3D({ tiles, control }: { tiles: RingTile[][]; control: React.RefObject<OrbitControl> }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const reduced = prefersReducedMotion();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      el.dataset.fallback = "true";
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 0, 17);

    // The orbit: seen from a little above, and run on a diagonal.
    const tilt = new THREE.Group();
    tilt.rotation.set(0.44, 0, -0.24);
    scene.add(tilt);

    const loader = new THREE.TextureLoader();
    const textures = new Map<string, THREE.Texture>();
    const getTexture = (src: string, onLoad: () => void) => {
      const known = textures.get(src);
      if (known) {
        if (known.image) onLoad();
        else known.userData.waiting.push(onLoad);
        return known;
      }
      const t = loader.load(texUrl(src), () => {
        (t.userData.waiting as (() => void)[]).forEach((f) => f());
      });
      t.userData.waiting = [onLoad];
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      t.minFilter = THREE.LinearMipmapLinearFilter;
      textures.set(src, t);
      return t;
    };

    const rings = RINGS.map((cfg, r) => {
      const group = new THREE.Group();
      tilt.add(group);
      const geo = new THREE.PlaneGeometry(cfg.width, cfg.width / 1.6);
      const cards = tiles[r].map((tile, i) => {
        const uniforms = {
          map: { value: null as THREE.Texture | null },
          uHot: { value: 0 },
          uFocus: { value: 15 },
          uOpacity: { value: 1 },
          uLoaded: { value: 0 },
          uPaper: { value: PAPER },
          uBlood: { value: BLOOD },
        };
        const mat = new THREE.ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: fragment, transparent: true, side: THREE.DoubleSide });
        uniforms.map.value = getTexture(tile.src, () => {
          if (reduced) uniforms.uLoaded.value = 1;
          else gsap.to(uniforms.uLoaded, { value: 1, duration: 0.8 });
        });
        const mesh = new THREE.Mesh(geo, mat);
        group.add(mesh);
        return { mesh, uniforms, slug: tile.slug, base: (i / tiles[r].length) * Math.PI * 2, hot: 0 };
      });
      return { cfg, group, cards, angle: r * 0.8 };
    });

    const resize = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Pull back on narrow screens so the outer ring still reads as a ring.
      camera.position.z = w / h < 0.8 ? 27 : w / h < 1.2 ? 21 : 17;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    // Pointer: dragging throws the rings; they never stop on their own.
    let dragging = false;
    let lastX = 0;
    let throwV = 0;
    let parX = 0;
    let parY = 0;
    const onLeave = () => (dragging = false);
    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
    };
    const onUp = () => (dragging = false);
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      parX = (e.clientX - r.left) / r.width - 0.5;
      parY = (e.clientY - r.top) / r.height - 0.5;
      if (dragging) {
        throwV = (e.clientX - lastX) * 0.004;
        lastX = e.clientX;
      }
    };
    const stage = el.parentElement!;
    stage.addEventListener("pointerleave", onLeave);
    stage.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    stage.addEventListener("pointermove", onMove);

    let boost = 0;
    let last = performance.now();
    const ease = gsap.parseEase("expo.out");

    const render = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const c = control.current;
      const open = reduced ? 1 : ease(c.open);

      boost += (Math.min(Math.abs(window.__lenis?.velocity ?? 0) * 0.25, 5) - boost) * 0.08;
      if (!dragging) throwV *= 0.95;

      tilt.rotation.x += (0.44 + parY * 0.12 - tilt.rotation.x) * 0.05;
      tilt.rotation.y += (parX * 0.2 - tilt.rotation.y) * 0.05;

      rings.forEach((ring) => {
        if (!reduced) ring.angle += ring.cfg.dir * (ring.cfg.speed * (1 + boost) * dt) + throwV * ring.cfg.dir;
        // Opening: from one stack in the middle, the rings fan out and spin into place.
        const R = ring.cfg.radius * (0.04 + open * 0.96);
        const spinIn = (1 - open) * Math.PI * 1.5 * ring.cfg.dir;
        ring.cards.forEach((card) => {
          const a = card.base + ring.angle + spinIn;
          card.mesh.position.set(Math.cos(a) * R, (1 - open) * (card.base - Math.PI) * 0.05, Math.sin(a) * R);
          card.mesh.rotation.y = Math.PI / 2 - a;
          const want = c.active && card.slug === c.active ? 1 : 0;
          card.hot += (want - card.hot) * 0.08;
          card.uniforms.uHot.value = card.hot;
          card.mesh.scale.setScalar(1 + card.hot * 0.18);
          card.uniforms.uOpacity.value = 0.25 + open * 0.75;
          card.uniforms.uFocus.value = camera.position.z - 2;
        });
      });
      renderer.render(scene, camera);
    };

    let running = false;
    const loop = () => render();
    const run = (on: boolean) => {
      if (on === running) return;
      running = on;
      if (on) {
        last = performance.now();
        gsap.ticker.add(loop);
      } else gsap.ticker.remove(loop);
    };
    const io = new IntersectionObserver(([e]) => run(e.isIntersecting));
    io.observe(el);
    if (reduced) {
      // One still frame once the pictures are in.
      const still = () => render();
      textures.forEach((t) => (t.userData.waiting as (() => void)[]).push(still));
      render();
    }

    return () => {
      run(false);
      io.disconnect();
      ro.disconnect();
      stage.removeEventListener("pointerleave", onLeave);
      stage.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      stage.removeEventListener("pointermove", onMove);
      rings.forEach((ring) => {
        ring.cards.forEach((c) => (c.mesh.material as THREE.Material).dispose());
        (ring.cards[0]?.mesh.geometry as THREE.BufferGeometry | undefined)?.dispose();
      });
      textures.forEach((t) => t.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [tiles, control]);

  return <div ref={host} className="em-orbit__gl" aria-hidden="true" />;
}
