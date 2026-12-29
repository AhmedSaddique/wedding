"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { wedding, type IntroPhoto } from "@/config/wedding";

const VERT = /* glsl */ `
  attribute vec3 aStart;
  attribute vec3 aA;      // x, y (image space, height = 1), z = brightness
  attribute vec3 aB;
  attribute vec3 aColA;
  attribute vec3 aColB;
  attribute vec4 aRand;

  uniform float uTime;
  uniform float uIntro;
  uniform float uMorph;
  uniform float uOut;
  uniform float uFitA;
  uniform float uFitB;
  uniform float uCellA;
  uniform float uCellB;
  uniform float uCamZ;
  uniform vec2 uView;
  uniform vec2 uMouse;
  uniform float uMouseOn;

  varying vec3 vColor;
  varying float vAlpha;

  const float PI = 3.14159265;

  void main() {
    // Each particle arrives at its own moment.
    float p = clamp((uIntro - aRand.x * 0.55) / 0.45, 0.0, 1.0);
    float ease = 1.0 - pow(1.0 - p, 3.0);

    float m = clamp((uMorph - aRand.y * 0.5) / 0.5, 0.0, 1.0);
    m = m * m * (3.0 - 2.0 * m);

    vec3 tA = vec3(aA.xy * uFitA, 0.0);
    vec3 tB = vec3(aB.xy * uFitB, 0.0);
    vec3 target = mix(tA, tB, m);
    float lum = mix(aA.z, aB.z, m);
    float cell = mix(uCellA, uCellB, m);

    // Between two photos the picture breaks apart, then settles again.
    float burst = sin(m * PI);
    vec3 dir = normalize(aRand.xyz - 0.5);
    target += dir * burst * (0.5 + aRand.w) * 0.7;

    // Stream in from beyond the left, right, top and bottom edges.
    vec3 start = vec3(aStart.xy * uView * 0.5, aStart.z);
    vec3 pos = mix(start, target, ease);

    // A gentle drift on the way in, so the streams feel alive.
    float mid = sin(ease * PI);
    pos.x += sin(aRand.z * 6.283 + uTime * 0.9) * 0.22 * mid;
    pos.y += cos(aRand.w * 6.283 + uTime * 0.9) * 0.22 * mid;

    // Living shimmer.
    pos.x += sin(uTime * 1.3 + aRand.z * 40.0) * 0.004;
    pos.y += cos(uTime * 1.1 + aRand.w * 40.0) * 0.004;
    pos.z += sin(uTime * 0.8 + aRand.x * 30.0) * 0.03 * ease;

    // Particles move away from the pointer.
    vec2 dm = pos.xy - uMouse;
    float f = smoothstep(0.45, 0.0, length(dm)) * uMouseOn * ease;
    pos.xy += normalize(dm + 0.0001) * f * 0.16;
    pos.z += f * 0.35 * (aRand.y - 0.3);

    // Fly out when the invitation opens.
    pos += normalize(start) * uOut * uOut * (2.0 + aRand.y * 4.0);

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;

    float settle = ease * (1.0 - burst * 0.7);
    float size = mix(1.6, cell * (0.45 + 0.85 * lum), settle);
    gl_PointSize = max(size * (uCamZ / -mv.z), 0.0);

    float twinkle = 0.78 + 0.22 * sin(uTime * 2.6 + aRand.z * 90.0);
    float flying = 0.25 + 0.5 * aRand.w;
    vAlpha = mix(flying, lum * 0.85, settle) * twinkle * (1.0 - uOut);

    vec3 flyingColor = vec3(1.0, 0.86, 0.68);
    vColor = mix(flyingColor, mix(aColA, aColB, m), settle);
  }
`;

const FRAG = /* glsl */ `
  precision mediump float;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.18, d) * vAlpha;
    if (a < 0.004) discard;
    gl_FragColor = vec4(vColor * a, a);
  }
`;

type Sampled = {
  pos: Float32Array; // x, y, brightness
  col: Float32Array;
  aspect: number;
  rows: number;
};

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load ${src}`));
    img.src = src;
  });
}

type Source = { el: CanvasImageSource; w: number; h: number };

/**
 * Load a photo, or build a "composed" scene: cut-outs of real photos, each with a
 * soft oval edge, turned and placed on a black canvas.
 */
async function loadSource(photo: IntroPhoto): Promise<Source> {
  if (!photo.compose) {
    const img = await loadImage(photo.src);
    return { el: img, w: img.naturalWidth, h: img.naturalHeight };
  }
  const W = 1200;
  const H = Math.round(W / photo.compose.aspect);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = "lighten";

  for (const part of photo.compose.parts) {
    const img = await loadImage(part.src);
    const [l, t, r, b] = part.crop;
    const sw = img.naturalWidth * (r - l);
    const sh = img.naturalHeight * (b - t);
    const dh = H * part.height;
    const dw = dh * (sw / sh);

    // The cut-out with a soft oval edge, on its own canvas.
    const cut = document.createElement("canvas");
    cut.width = Math.round(dw);
    cut.height = Math.round(dh);
    const c = cut.getContext("2d")!;
    c.drawImage(img, img.naturalWidth * l, img.naturalHeight * t, sw, sh, 0, 0, cut.width, cut.height);
    c.globalCompositeOperation = "destination-in";
    c.translate(cut.width / 2, cut.height / 2);
    c.scale(cut.width / 2, cut.height / 2);
    const fade = c.createRadialGradient(0, 0, 0.55, 0, 0, 1);
    fade.addColorStop(0, "rgba(0,0,0,1)");
    fade.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = fade;
    c.fillRect(-1, -1, 2, 2);

    ctx.save();
    ctx.translate(W * part.at[0], H * part.at[1]);
    ctx.rotate((part.rotate * Math.PI) / 180);
    ctx.drawImage(cut, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
  }
  return { el: canvas, w: W, h: H };
}

/** Turn a photo into `count` dots: where each sits, how bright it is, its colour. */
function samplePhoto(img: Source, photo: IntroPhoto, count: number, viewAspect: number): Sampled {
  // Trim the allowed area toward the screen's shape so the picture fills the screen,
  // but never keep less than `minKeep` of it, so nobody gets cut out.
  const [l0, t0, r0, b0] = photo.crop;
  const keep = photo.minKeep ?? 0.72;
  const focus = photo.focus ?? [(l0 + r0) / 2, (t0 + b0) / 2];
  const areaAspect = (img.w * (r0 - l0)) / (img.h * (b0 - t0));
  let l = l0;
  let t = t0;
  let r = r0;
  let b = b0;
  if (areaAspect > viewAspect) {
    const w = (r0 - l0) * Math.max(keep, viewAspect / areaAspect);
    l = Math.min(Math.max(focus[0] - w / 2, l0), r0 - w);
    r = l + w;
  } else {
    const h = (b0 - t0) * Math.max(keep, areaAspect / viewAspect);
    t = Math.min(Math.max(focus[1] - h / 2, t0), b0 - h);
    b = t + h;
  }
  const sx = img.w * l;
  const sy = img.h * t;
  const sw = img.w * (r - l);
  const sh = img.h * (b - t);
  const aspect = sw / sh;

  const cols = Math.max(1, Math.round(Math.sqrt(count * aspect)));
  const rows = Math.max(1, Math.floor(count / cols));

  const canvas = document.createElement("canvas");
  canvas.width = cols;
  canvas.height = rows;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img.el, sx, sy, sw, sh, 0, 0, cols, rows);
  const data = ctx.getImageData(0, 0, cols, rows).data;

  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const warm = [1.0, 0.87, 0.72];

  for (let i = 0; i < cols * rows; i++) {
    const cx = i % cols;
    const cy = Math.floor(i / cols);
    const u = (cx + 0.5) / cols;
    const v = (cy + 0.5) / rows;
    let red = data[i * 4] / 255;
    let green = data[i * 4 + 1] / 255;
    let blue = data[i * 4 + 2] / 255;

    // Optional: lighten skin tones inside one side of the photo.
    if (photo.gain) {
      red = Math.min(1, red * photo.gain);
      green = Math.min(1, green * photo.gain);
      blue = Math.min(1, blue * photo.gain);
    }

    const warmth = red - blue;
    if (photo.lightenSkin && red > green && green > blue && warmth > 0.08 && warmth < 0.55) {
      const ox = l + u * (r - l); // position in the full photo
      const oy = t + v * (b - t);
      let k = 0;
      for (const spot of photo.lightenSkin) {
        const dx = (ox - spot.x) / spot.rx;
        const dy = (oy - spot.y) / spot.ry;
        const d = Math.sqrt(dx * dx + dy * dy);
        // Full strength in the middle of the spot, fading out to its edge.
        k = Math.max(k, spot.amount * Math.min(1, Math.max(0, (1 - d) / 0.35)));
      }
      red = Math.min(1, red * (1 + k) + k * 0.12);
      green = Math.min(1, green * (1 + k) + k * 0.12);
      blue = Math.min(1, blue * (1 + k) + k * 0.14);
    }

    let lum = 0.299 * red + 0.587 * green + 0.114 * blue;
    lum = Math.min(1, Math.max(0, (lum - 0.06) / 0.88));
    lum = Math.pow(lum, 1.2);
    if (!photo.drawing) lum = 0.1 + 0.9 * lum; // keep dark areas (hair, beard) faintly visible

    // Fade the edges so the couple floats on the dark background.
    const ex = (u - 0.5) * 2;
    const ey = (v - 0.5) * 2;
    const edge = Math.pow(Math.pow(Math.abs(ex), 3.2) + Math.pow(Math.abs(ey), 3.2), 1 / 3.2);
    const vignette = 1 - Math.min(1, Math.max(0, (edge - 0.82) / 0.18));
    lum *= vignette * vignette;

    const jx = (Math.random() - 0.5) * 0.7;
    const jy = (Math.random() - 0.5) * 0.7;
    pos[i * 3] = ((cx + 0.5 + jx) / cols - 0.5) * aspect;
    pos[i * 3 + 1] = 0.5 - (cy + 0.5 + jy) / rows;
    pos[i * 3 + 2] = lum;

    // Mostly the photo's own colour, pulled toward a warm candle-light tone.
    const mix = 0.45;
    const boost = 1.25;
    col[i * 3] = Math.min(1, (red * (1 - mix) + warm[0] * lum * mix) * boost);
    col[i * 3 + 1] = Math.min(1, (green * (1 - mix) + warm[1] * lum * mix) * boost);
    col[i * 3 + 2] = Math.min(1, (blue * (1 - mix) + warm[2] * lum * mix) * boost);
  }
  // Any dots left over stay invisible (brightness 0) at the centre.
  return { pos, col, aspect, rows };
}

const INTRO_DELAY = 0.35;
const INTRO_TIME = 4.6;
const RING_RADIUS = 26;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;
const HOLD_TIME = 3;
const MORPH_TIME = 2.2;
const OUT_TIME = 1.6;

export default function ParticleIntro({ onOpen }: { onOpen?: () => void }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<SVGCircleElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const openRef = useRef(false);
  const onOpenRef = useRef(onOpen);
  const [ready, setReady] = useState(false);
  const [opening, setOpening] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    onOpenRef.current = onOpen;
  }, [onOpen]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let disposed = false;
    let raf = 0;
    let cleanup = () => {};

    (async () => {
      const images = await Promise.all(wedding.introPhotos.map(loadSource));
      if (disposed) return;

      const small = Math.min(window.innerWidth, window.innerHeight) < 700;
      const count = small ? 90000 : 200000;
      const build = (viewAspect: number) =>
        images.map((img, i) => samplePhoto(img, wedding.introPhotos[i], count, viewAspect));
      let builtAspect = window.innerWidth / window.innerHeight;
      let photos = build(builtAspect);

      const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(dpr);
      renderer.setClearColor(0x000000, 0);
      mount.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const CAM_Z = 5;
      const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
      camera.position.z = CAM_Z;

      const start = new Float32Array(count * 3);
      const rand = new Float32Array(count * 4);
      for (let i = 0; i < count; i++) {
        // Start just outside one of the four screen edges (1 = the edge itself).
        const along = Math.random() * 2.4 - 1.2;
        const beyond = 1.08 + Math.random() * 0.9;
        const side = i % 4;
        start[i * 3] = side === 0 ? -beyond : side === 1 ? beyond : along;
        start[i * 3 + 1] = side === 2 ? beyond : side === 3 ? -beyond : along;
        start[i * 3 + 2] = (Math.random() - 0.5) * 1.5;
        rand[i * 4] = Math.random();
        rand[i * 4 + 1] = Math.random();
        rand[i * 4 + 2] = Math.random();
        rand[i * 4 + 3] = Math.random();
      }

      let aIndex = 0;
      let bIndex = photos.length > 1 ? 1 : 0;

      const geometry = new THREE.BufferGeometry();
      const attrA = new THREE.BufferAttribute(new Float32Array(photos[aIndex].pos), 3);
      const attrB = new THREE.BufferAttribute(new Float32Array(photos[bIndex].pos), 3);
      const attrColA = new THREE.BufferAttribute(new Float32Array(photos[aIndex].col), 3);
      const attrColB = new THREE.BufferAttribute(new Float32Array(photos[bIndex].col), 3);
      geometry.setAttribute("position", new THREE.BufferAttribute(start, 3));
      geometry.setAttribute("aStart", new THREE.BufferAttribute(start, 3));
      geometry.setAttribute("aA", attrA);
      geometry.setAttribute("aB", attrB);
      geometry.setAttribute("aColA", attrColA);
      geometry.setAttribute("aColB", attrColB);
      geometry.setAttribute("aRand", new THREE.BufferAttribute(rand, 4));
      geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 50);

      const uniforms = {
        uTime: { value: 0 },
        uIntro: { value: 0 },
        uMorph: { value: 0 },
        uOut: { value: 0 },
        uFitA: { value: 1 },
        uFitB: { value: 1 },
        uCellA: { value: 2 },
        uCellB: { value: 2 },
        uCamZ: { value: CAM_Z },
        uView: { value: new THREE.Vector2(1, 1) },
        uMouse: { value: new THREE.Vector2(99, 99) },
        uMouseOn: { value: 0 },
      };

      const material = new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        uniforms,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendEquation: THREE.AddEquation,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneFactor,
      });

      const points = new THREE.Points(geometry, material);
      points.frustumCulled = false;
      scene.add(points);

      let viewW = 1;
      let viewH = 1;
      let pxPerUnit = 1;

      // Fill the screen edge to edge.
      const fitFor = (aspect: number) => Math.min(viewH, viewW / aspect);
      const applyFit = () => {
        const a = photos[aIndex];
        const b = photos[bIndex];
        uniforms.uFitA.value = fitFor(a.aspect);
        uniforms.uFitB.value = fitFor(b.aspect);
        uniforms.uCellA.value = (uniforms.uFitA.value / a.rows) * pxPerUnit * dpr * 1.3;
        uniforms.uCellB.value = (uniforms.uFitB.value / b.rows) * pxPerUnit * dpr * 1.3;
      };

      const resize = () => {
        const w = mount.clientWidth || window.innerWidth;
        const h = mount.clientHeight || window.innerHeight;
        renderer.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        viewH = 2 * CAM_Z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        viewW = viewH * camera.aspect;
        pxPerUnit = h / viewH;
        points.position.y = viewH * 0.03;

        // The screen changed shape (e.g. phone rotated): re-cut the photos to fit it.
        if (Math.abs(camera.aspect - builtAspect) / builtAspect > 0.08) {
          builtAspect = camera.aspect;
          photos = build(builtAspect);
          attrA.array.set(photos[aIndex].pos);
          attrColA.array.set(photos[aIndex].col);
          attrB.array.set(photos[bIndex].pos);
          attrColB.array.set(photos[bIndex].col);
          attrA.needsUpdate = attrColA.needsUpdate = true;
          attrB.needsUpdate = attrColB.needsUpdate = true;
        }
        uniforms.uView.value.set(viewW, viewH);
        applyFit();
      };
      resize();
      window.addEventListener("resize", resize);

      const mouseTarget = new THREE.Vector2(99, 99);
      let mouseOn = 0;
      const tilt = new THREE.Vector2();
      const onMove = (e: PointerEvent) => {
        const rect = mount.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
        mouseTarget.set((nx * viewW) / 2, (ny * viewH) / 2 - points.position.y);
        tilt.set(nx, ny);
        mouseOn = 1;
      };
      const onLeave = () => {
        mouseOn = 0;
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerdown", onMove);
      const onUp = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") onLeave();
      };
      window.addEventListener("pointerup", onUp);
      document.addEventListener("pointerleave", onLeave);

      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const clock = new THREE.Clock();
      let phase: "intro" | "hold" | "morph" | "out" = "intro";
      let phaseStart = 0;
      let outStart = -1;
      let zoom = 1;
      let announced = false;

      const frame = () => {
        raf = requestAnimationFrame(frame);
        const t = clock.getElapsedTime();
        uniforms.uTime.value = t;

        if (openRef.current && outStart < 0) outStart = t;

        if (phase === "intro") {
          const k = reduced ? 1 : Math.min(1, Math.max(0, (t - INTRO_DELAY) / INTRO_TIME));
          uniforms.uIntro.value = k;
          if (k > 0.8 && !announced) {
            announced = true;
            setReady(true);
          }
          if (k >= 1) {
            phase = "hold";
            phaseStart = t;
          }
        } else if (phase === "hold") {
          if (photos.length > 1 && outStart < 0 && t - phaseStart > HOLD_TIME) {
            phase = "morph";
            phaseStart = t;
          }
        } else if (phase === "morph") {
          const k = Math.min(1, (t - phaseStart) / MORPH_TIME);
          uniforms.uMorph.value = k;
          if (k >= 1) {
            // B becomes the picture on screen; line up the next one behind it.
            aIndex = bIndex;
            bIndex = (bIndex + 1) % photos.length;
            attrA.array.set(photos[aIndex].pos);
            attrColA.array.set(photos[aIndex].col);
            attrB.array.set(photos[bIndex].pos);
            attrColB.array.set(photos[bIndex].col);
            attrA.needsUpdate = attrColA.needsUpdate = true;
            attrB.needsUpdate = attrColB.needsUpdate = true;
            uniforms.uMorph.value = 0;
            applyFit();
            phase = "hold";
            phaseStart = t;
            zoom = 1;
          }
        }

        if (outStart >= 0) {
          const k = Math.min(1, (t - outStart) / OUT_TIME);
          uniforms.uOut.value = k;
          if (k >= 1) {
            cancelAnimationFrame(raf);
            onOpenRef.current?.();
            return;
          }
        }

        // Slow push-in while a photo is on screen, like the reference.
        if (phase === "hold") zoom = Math.min(1.09, zoom + 0.00022);
        else if (phase === "morph") zoom += (1 - zoom) * 0.03;
        points.scale.setScalar(zoom);

        uniforms.uMouse.value.lerp(mouseTarget, 0.12);
        uniforms.uMouseOn.value += (mouseOn - uniforms.uMouseOn.value) * 0.08;
        points.rotation.y += (tilt.x * 0.12 - points.rotation.y) * 0.04;
        points.rotation.x += (-tilt.y * 0.08 - points.rotation.x) * 0.04;

        // Circular timer: the ring empties over the 3 seconds a photo is shown.
        const timer = timerRef.current;
        if (timer) {
          const counting = phase === "hold" && photos.length > 1 && outStart < 0;
          const used = counting ? Math.min(1, (t - phaseStart) / HOLD_TIME) : 0;
          timer.style.opacity = counting ? "1" : "0";
          if (ringRef.current) ringRef.current.style.strokeDashoffset = String(RING_LENGTH * used);
          const secondsLeft = String(Math.max(1, Math.ceil(HOLD_TIME * (1 - used))));
          if (countRef.current && countRef.current.textContent !== secondsLeft) {
            countRef.current.textContent = secondsLeft;
          }
        }

        renderer.render(scene, camera);
      };
      frame();

      cleanup = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("resize", resize);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerdown", onMove);
        window.removeEventListener("pointerup", onUp);
        document.removeEventListener("pointerleave", onLeave);
        geometry.dispose();
        material.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
      if (disposed) cleanup();
    })().catch((err) => {
      console.error(err);
      if (!disposed) {
        setFailed(true);
        setReady(true);
      }
    });

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  const open = () => {
    if (openRef.current) return;
    openRef.current = true;
    setOpening(true);
    if (failed) onOpenRef.current?.();
  };

  return (
    <section className="intro">
      <div ref={mountRef} className="intro-canvas" aria-hidden="true" />
      <div className="intro-glow" aria-hidden="true" />

      <div className="intro-timer" ref={timerRef} aria-hidden="true">
        <svg viewBox="0 0 60 60">
          <circle className="intro-timer-track" cx="30" cy="30" r={RING_RADIUS} />
          <circle
            className="intro-timer-ring"
            ref={ringRef}
            cx="30"
            cy="30"
            r={RING_RADIUS}
            strokeDasharray={RING_LENGTH}
            strokeDashoffset={0}
          />
        </svg>
        <span ref={countRef}>3</span>
      </div>

      <div className={`intro-ui ${ready && !opening ? "is-visible" : ""}`}>
        <p className="intro-tagline">{wedding.tagline}</p>
        <h1 className="intro-names">
          {wedding.groom} <span>&amp;</span> {wedding.bride}
        </h1>
        <button type="button" className="intro-button" onClick={open}>
          Open Invitation
        </button>
      </div>
    </section>
  );
}
