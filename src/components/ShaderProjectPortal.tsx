import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { ProjectItem } from '../data/portfolio';

interface ShaderProjectPortalProps {
  project: ProjectItem;
  theme: 'light' | 'dark';
  onInspect: () => void;
}

const PORTAL_VERT = /* glsl */ `
  uniform float uHover;
  uniform float uVelocity;
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float wave = sin(uv.y * 5.5 + uTime * 2.4) * cos(uv.x * 4.5 + uTime * 1.8);
    pos.z += wave * (0.045 * uHover + 0.08 * uVelocity);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const PORTAL_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uTextureA;
  uniform sampler2D uTextureB;
  uniform float uMix;
  uniform float uHover;
  uniform float uVelocity;
  uniform float uTime;
  uniform vec2 uMouse;

  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  vec4 sampleWithSplit(sampler2D tex, vec2 uv, float shift) {
    float r = texture2D(tex, clamp(uv + vec2(shift, 0.0), 0.002, 0.998)).r;
    float g = texture2D(tex, clamp(uv, 0.002, 0.998)).g;
    float b = texture2D(tex, clamp(uv - vec2(shift, 0.0), 0.002, 0.998)).b;
    return vec4(r, g, b, 1.0);
  }

  void main() {
    vec2 center = vUv - 0.5;
    float dist = length(center);

    // Subtle liquid lens ripple toward cursor
    vec2 dir = normalize(vUv - uMouse + 0.0001);
    float mouseProx = exp(-length(vUv - uMouse) * 4.5);
    vec2 distortedUv = vUv + dir * mouseProx * (0.025 * uHover + 0.04 * uVelocity);

    float rgbShift = 0.003 + 0.012 * uVelocity + 0.005 * uHover;
    vec4 colA = sampleWithSplit(uTextureA, distortedUv, rgbShift);
    vec4 colB = sampleWithSplit(uTextureB, distortedUv, rgbShift);
    vec4 texColor = mix(colA, colB, uMix);

    // Subtle analog film grain + circular iris framing
    float grain = (hash(vUv * 512.0 + fract(uTime * 12.0) * 90.0) - 0.5) * 0.055;
    texColor.rgb += grain;

    float vignette = smoothstep(0.78, 0.34, dist);
    texColor.rgb *= mix(0.78, 1.04, vignette);

    gl_FragColor = texColor;
  }
`;

function createBlueprintCanvasTexture(project: ProjectItem, theme: 'light' | 'dark'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 600;
  const ctx = canvas.getContext('2d')!;

  const dark = theme === 'dark';
  ctx.fillStyle = dark ? '#0b111b' : '#eef3f9';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle architectural grid
  ctx.strokeStyle = dark ? 'rgba(34,211,238,0.09)' : 'rgba(2,132,199,0.10)';
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  // Framing header
  ctx.fillStyle = dark ? '#22d3ee' : '#0284c7';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText(`SYS // ${project.num} · ${project.eyebrow}`, 54, 72);

  ctx.fillStyle = dark ? '#eef3f8' : '#0f172a';
  ctx.font = '700 42px "Syne", sans-serif';
  ctx.fillText(project.title.slice(0, 28), 54, 138);

  // Pipeline steps
  const steps = project.gallery[0]?.steps || project.tags;
  steps.slice(0, 4).forEach((step, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const bx = 54 + col * 435;
    const by = 196 + row * 164;

    ctx.fillStyle = dark ? '#131d2d' : '#ffffff';
    ctx.strokeStyle = idx === 1 ? (dark ? '#22d3ee' : '#0284c7') : (dark ? '#2a3b55' : '#cbd5e1');
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, 405, 134, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = dark ? '#f59e0b' : '#c25e00';
    ctx.font = '600 16px "JetBrains Mono", monospace';
    ctx.fillText(`NODE 0${idx + 1}`, bx + 26, by + 44);

    ctx.fillStyle = dark ? '#eef3f8' : '#0f172a';
    ctx.font = '700 24px "DM Sans", sans-serif';
    ctx.fillText(step.slice(0, 24), bx + 26, by + 88);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Kenta-inspired WebGL shader distortion viewport for the currently active/hovered project.
 * Renders RGB-split chromatic aberration, liquid hover ripple, and analog film grain at 60fps.
 */
export function ShaderProjectPortal({ project, theme, onInspect }: ShaderProjectPortalProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const textureCacheRef = useRef<Map<string, THREE.Texture>>(new Map());
  const uniformsRef = useRef<{
    uTextureA: { value: THREE.Texture | null };
    uTextureB: { value: THREE.Texture | null };
    uMix: { value: number };
    uHover: { value: number };
    uVelocity: { value: number };
    uTime: { value: number };
    uMouse: { value: THREE.Vector2 };
  } | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const width = host.clientWidth || 440;
    const height = Math.round(width * 0.68);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 20);
    camera.position.z = 2.6;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const fallbackTex = createBlueprintCanvasTexture(project, theme);
    const uniforms = {
      uTextureA: { value: fallbackTex },
      uTextureB: { value: fallbackTex },
      uMix: { value: 1.0 },
      uHover: { value: 0.0 },
      uVelocity: { value: 0.0 },
      uTime: { value: 0.0 },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) }
    };
    uniformsRef.current = uniforms;

    const geo = new THREE.PlaneGeometry(2.7, 1.82, 24, 24);
    const mat = new THREE.ShaderMaterial({
      vertexShader: PORTAL_VERT,
      fragmentShader: PORTAL_FRAG,
      uniforms
    });
    const plane = new THREE.Mesh(geo, mat);
    scene.add(plane);

    let hoverTarget = 0;
    let mouseTargetX = 0.5;
    let mouseTargetY = 0.5;
    let prevX = 0.5;
    let prevY = 0.5;

    const onEnter = () => { hoverTarget = 1; };
    const onLeave = () => { hoverTarget = 0; };
    const onMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      mouseTargetX = (e.clientX - rect.left) / Math.max(rect.width, 1);
      mouseTargetY = 1.0 - (e.clientY - rect.top) / Math.max(rect.height, 1);
    };

    host.addEventListener('pointerenter', onEnter);
    host.addEventListener('pointerleave', onLeave);
    host.addEventListener('pointermove', onMove, { passive: true });

    const onResize = () => {
      const w = host.clientWidth || 440;
      const h = Math.round(w * 0.68);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let rafId = 0;
    const renderLoop = () => {
      if (!document.hidden) {
        const dt = Math.min(clock.getDelta(), 0.05);
        uniforms.uTime.value += dt;
        uniforms.uMix.value = Math.min(1.0, uniforms.uMix.value + dt * 3.8);
        uniforms.uHover.value += (hoverTarget - uniforms.uHover.value) * 0.1;
        uniforms.uMouse.value.x += (mouseTargetX - uniforms.uMouse.value.x) * 0.12;
        uniforms.uMouse.value.y += (mouseTargetY - uniforms.uMouse.value.y) * 0.12;

        const speed = Math.min(
          Math.hypot(uniforms.uMouse.value.x - prevX, uniforms.uMouse.value.y - prevY) * 26.0,
          1.0
        );
        uniforms.uVelocity.value += (speed - uniforms.uVelocity.value) * 0.15;
        prevX = uniforms.uMouse.value.x;
        prevY = uniforms.uMouse.value.y;

        plane.rotation.y = (uniforms.uMouse.value.x - 0.5) * 0.12 * uniforms.uHover.value;
        plane.rotation.x = (0.5 - uniforms.uMouse.value.y) * 0.09 * uniforms.uHover.value;

        renderer.render(scene, camera);
      }
      rafId = window.requestAnimationFrame(renderLoop);
    };
    renderLoop();

    return () => {
      window.cancelAnimationFrame(rafId);
      host.removeEventListener('pointerenter', onEnter);
      host.removeEventListener('pointerleave', onLeave);
      host.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', onResize);
      geo.dispose();
      mat.dispose();
      fallbackTex.dispose();
      textureCacheRef.current.forEach((tex) => tex.dispose());
      textureCacheRef.current.clear();
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Swap WebGL texture with smooth shader cross-fade whenever active project or theme changes
  useEffect(() => {
    const uniforms = uniformsRef.current;
    if (!uniforms) return;

    const imageSlide = project.gallery.find((s) => Boolean(s.image));
    const cacheKey = `${project.id}:${theme}:${imageSlide?.image || 'svg'}`;

    const applyTexture = (nextTex: THREE.Texture) => {
      uniforms.uTextureA.value = uniforms.uTextureB.value || nextTex;
      uniforms.uTextureB.value = nextTex;
      uniforms.uMix.value = 0.0;
    };

    const cached = textureCacheRef.current.get(cacheKey);
    if (cached) {
      applyTexture(cached);
      return;
    }

    if (imageSlide?.image) {
      const loader = new THREE.TextureLoader();
      loader.load(imageSlide.image, (loaded) => {
        loaded.colorSpace = THREE.SRGBColorSpace;
        textureCacheRef.current.set(cacheKey, loaded);
        applyTexture(loaded);
      });
    } else {
      const bp = createBlueprintCanvasTexture(project, theme);
      textureCacheRef.current.set(cacheKey, bp);
      applyTexture(bp);
    }
  }, [project, theme]);

  const hasFutureConcept = project.gallery.some((s) => s.tone === 'future');

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-300/80 bg-white/75 p-4 backdrop-blur-md dark:border-slate-800 dark:bg-[#0c111b]/80">
      <div className="mb-3 flex items-center justify-between font-mono text-[11px]">
        <span className="text-sky-700 dark:text-cyan-400">GLSL // SHADER VIEWPORT</span>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
            hasFutureConcept
              ? 'border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
              : 'border border-sky-500/40 bg-sky-500/10 text-sky-700 dark:border-cyan-400/40 dark:bg-cyan-400/10 dark:text-cyan-300'
          }`}
        >
          {hasFutureConcept ? 'INCL. FUTURE V2' : 'VERIFIED BUILD'}
        </span>
      </div>

      <button
        type="button"
        onClick={onInspect}
        data-cursor="OPEN"
        className="block w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800"
        aria-label={`Inspect gallery for ${project.title}`}
      >
        <div ref={hostRef} className="w-full" />
      </button>

      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate font-display text-sm font-bold">{project.title}</div>
          <div className="truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
            Hover for RGB-split refraction · Click to inspect
          </div>
        </div>
        <button
          type="button"
          onClick={onInspect}
          data-cursor="OPEN"
          className="shrink-0 rounded-full border border-slate-900 px-3.5 py-1.5 font-mono text-[11px] font-semibold transition hover:bg-slate-900 hover:text-white dark:border-cyan-400 dark:text-cyan-300 dark:hover:bg-cyan-400 dark:hover:text-slate-950"
        >
          GALLERY ({project.gallery.length}) ↗
        </button>
      </div>
    </div>
  );
}
