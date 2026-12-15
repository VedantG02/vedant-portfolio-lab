import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  Activity,
  BookOpen,
  Camera,
  Compass,
  Layers,
  Moon,
  Music,
  RotateCcw,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  Zap
} from 'lucide-react';
import type { ProjectItem } from '../data/portfolio';
import { buildMetaverseDistricts, buildRover } from '../world/builders';
import { bgMusic } from '../world/music';
import {
  createInitialEnergyCores,
  createInitialProps,
  getRampHeightAt,
  WORLD_BOUND,
  WORLD_COLLIDERS,
  WORLD_DISTRICTS
} from '../world/physics';
import { worldSynth } from '../world/sound';
import { createGroundGridTexture } from '../world/textures';
import type { DynamicPropState, EnergyCoreState, WorldDistrict } from '../world/types';

interface MetaverseWorldProps {
  theme: 'light' | 'dark';
  projects: ProjectItem[];
  onToggleTheme: () => void;
  onOpenProject: (project: ProjectItem) => void;
  onOpenSimulator: () => void;
  onOpenAboutLedger: () => void;
}

type CamMode = 'chase' | 'aerial';

interface ExhaustSpark {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
}

export function MetaverseWorld({
  theme,
  projects,
  onToggleTheme,
  onOpenProject,
  onOpenSimulator,
  onOpenAboutLedger
}: MetaverseWorldProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);

  const [camMode, setCamMode] = useState<CamMode>('chase');
  const [sfxOn, setSfxOn] = useState(true);
  const [musicOn, setMusicOn] = useState(false);
  const [musicVolume, setMusicVolume] = useState(0.35);
  const [speedKmh, setSpeedKmh] = useState(0);
  const [coresCount, setCoresCount] = useState(0);
  const [activeDistrict, setActiveDistrict] = useState<WorldDistrict | null>(WORLD_DISTRICTS[0]);
  const [discovered, setDiscovered] = useState<string[]>(['spawn']);
  const [showWelcomeHint, setShowWelcomeHint] = useState(true);

  const themeRef = useRef(theme);
  const camModeRef = useRef(camMode);
  const keysRef = useRef<Set<string>>(new Set());
  const touchInputRef = useRef({ throttle: 0, steer: 0, boost: false });
  const autopilotRef = useRef<{ x: number; z: number } | null>(null);
  const activeDistrictRef = useRef<WorldDistrict | null>(WORLD_DISTRICTS[0]);
  const discoveredRef = useRef<Set<string>>(new Set(['spawn']));

  themeRef.current = theme;
  camModeRef.current = camMode;
  worldSynth.enabled = sfxOn;

  const roverStateRef = useRef({
    x: 0,
    y: 0,
    z: 6,
    vx: 0,
    vy: 0,
    vz: 0,
    angle: Math.PI,
    wheelSpin: 0,
    steerVis: 0,
    suspOffset: 0,
    suspVel: 0,
    jumpRequested: false
  });
  const propsStateRef = useRef<DynamicPropState[]>(createInitialProps());
  const coresStateRef = useRef<EnergyCoreState[]>(createInitialEnergyCores());

  useEffect(() => {
    return () => {
      bgMusic.stop();
    };
  }, []);

  const toggleMusic = useCallback(async () => {
    if (bgMusic.isPlaying()) {
      bgMusic.stop();
      setMusicOn(false);
    } else {
      bgMusic.setVolume(musicVolume);
      await bgMusic.start();
      setMusicOn(true);
    }
  }, [musicVolume]);

  const resetWorld = useCallback(() => {
    roverStateRef.current = {
      x: 0,
      y: 0,
      z: 6,
      vx: 0,
      vy: 0,
      vz: 0,
      angle: Math.PI,
      wheelSpin: 0,
      steerVis: 0,
      suspOffset: 0,
      suspVel: 0,
      jumpRequested: false
    };
    propsStateRef.current = createInitialProps();
    coresStateRef.current = createInitialEnergyCores();
    setCoresCount(0);
    autopilotRef.current = null;
  }, []);

  const teleportOrDriveTo = useCallback((d: WorldDistrict) => {
    setShowWelcomeHint(false);
    const targetX = d.x;
    const targetZ = d.z + (d.id === 'spawn' ? 3.5 : 1.5);
    const dist = Math.hypot(roverStateRef.current.x - targetX, roverStateRef.current.z - targetZ);
    if (dist > 34) {
      roverStateRef.current.x = targetX;
      roverStateRef.current.z = targetZ + 4;
      roverStateRef.current.vx = 0;
      roverStateRef.current.vz = 0;
    }
    autopilotRef.current = { x: targetX, z: targetZ };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift', ' '].includes(k)) {
        e.preventDefault();
        setShowWelcomeHint(false);
        autopilotRef.current = null;
        keysRef.current.add(k);
        if (k === ' ') roverStateRef.current.jumpRequested = true;
      } else if (k === 'c') {
        setCamMode((m) => (m === 'chase' ? 'aerial' : 'chase'));
      } else if (k === 'r') {
        resetWorld();
      } else if (k === 'm') {
        toggleMusic();
      } else if (k === 'e') {
        const d = activeDistrictRef.current;
        if (d) {
          if (d.actionType === 'simulator') onOpenSimulator();
          else if (d.actionType === 'resumes') onOpenAboutLedger();
          else if (d.projectIds?.length) {
            const p = projects.find((pr) => pr.id === d.projectIds![0]);
            if (p) onOpenProject(p);
          }
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [projects, onOpenProject, onOpenSimulator, onOpenAboutLedger, resetWorld, toggleMusic]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(themeRef.current === 'dark' ? 0x060a12 : 0xdde6f1, 0.0105);

    const camera = new THREE.PerspectiveCamera(
      52,
      window.innerWidth / Math.max(window.innerHeight, 1),
      0.2,
      200
    );
    camera.position.set(0, 10, 18);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance'
    });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    // Post-processing pipeline (Selective HDR Bloom + ACES Output)
    const composer = new EffectComposer(renderer);
    composer.setPixelRatio(dpr);
    composer.setSize(window.innerWidth, window.innerHeight);
    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      themeRef.current === 'dark' ? 0.55 : 0.18,
      0.45,
      0.78
    );
    const outputPass = new OutputPass();
    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);

    // High-resolution lighting & 2048px shadows
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x0f172a, 0.9);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.4);
    dirLight.position.set(28, 46, 24);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(2048, 2048);
    dirLight.shadow.camera.near = 5;
    dirLight.shadow.camera.far = 130;
    dirLight.shadow.camera.left = -52;
    dirLight.shadow.camera.right = 52;
    dirLight.shadow.camera.top = 52;
    dirLight.shadow.camera.bottom = -52;
    dirLight.shadow.bias = -0.0005;
    scene.add(dirLight);

    // High-DPI anisotropic ground texture
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const groundTexDark = createGroundGridTexture(true, maxAniso);
    const groundTexLight = createGroundGridTexture(false, maxAniso);
    const groundGeo = new THREE.PlaneGeometry(144, 144);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({
      map: themeRef.current === 'dark' ? groundTexDark : groundTexLight,
      roughness: 0.78,
      metalness: 0.14
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.receiveShadow = true;
    scene.add(ground);

    const rover = buildRover();
    scene.add(rover.root);
    const worldRefs = buildMetaverseDistricts(
      scene,
      propsStateRef.current.length,
      coresStateRef.current.length
    );

    // 3D Exhaust & Drift Spark Particle Pool
    const maxSparks = 90;
    const sparks: ExhaustSpark[] = [];
    const sparkPos = new Float32Array(maxSparks * 3);
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
    const sparkMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.34,
      transparent: true,
      opacity: 0.85
    });
    const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
    scene.add(sparkPoints);

    const spawnSpark = (x: number, y: number, z: number, vx: number, vy: number, vz: number) => {
      if (sparks.length >= maxSparks) sparks.shift();
      sparks.push({ x, y, z, vx, vy, vz, life: 1.0 });
    };

    // Waypoint ring for click-to-steer
    const wpGeo = new THREE.RingGeometry(0.65, 0.95, 28);
    wpGeo.rotateX(-Math.PI / 2);
    const wpMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide });
    const waypointMesh = new THREE.Mesh(wpGeo, wpMat);
    waypointMesh.position.y = 0.05;
    waypointMesh.visible = false;
    scene.add(waypointMesh);

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    const onCanvasClick = (e: PointerEvent) => {
      if (e.target !== renderer.domElement) return;
      setShowWelcomeHint(false);
      pointerNdc.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerNdc.y = -(e.clientY / window.innerHeight) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObject(ground);
      if (hits.length > 0) {
        const pt = hits[0].point;
        autopilotRef.current = {
          x: Math.max(-WORLD_BOUND, Math.min(WORLD_BOUND, pt.x)),
          z: Math.max(-WORLD_BOUND, Math.min(WORLD_BOUND, pt.z))
        };
      }
    };
    renderer.domElement.addEventListener('pointerdown', onCanvasClick);

    const onResize = () => {
      const w = window.innerWidth;
      const h = Math.max(window.innerHeight, 1);
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(nextDpr);
      renderer.setSize(w, h);
      composer.setPixelRatio(nextDpr);
      composer.setSize(w, h);
      bloomPass.resolution.set(w, h);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    const camPos = new THREE.Vector3(0, 12, 18);
    const camLook = new THREE.Vector3(0, 1, 0);
    let rafId = 0;
    let lastAppliedTheme = themeRef.current;
    let hudFrame = 0;

    const tick = () => {
      if (!document.hidden) {
        const dt = Math.min(clock.getDelta(), 0.05);
        const t = clock.elapsedTime;
        const rv = roverStateRef.current;

        // Sync Day / Night Lighting & Bloom
        if (themeRef.current !== lastAppliedTheme) {
          lastAppliedTheme = themeRef.current;
          const isDark = lastAppliedTheme === 'dark';
          const fogCol = isDark ? 0x060a12 : 0xdde6f1;
          (scene.fog as THREE.FogExp2).color.setHex(fogCol);
          worldRefs.skyUniforms.uTopColor.value.setHex(isDark ? 0x040710 : 0x93c5fd);
          worldRefs.skyUniforms.uHorizonColor.value.setHex(isDark ? 0x0c192c : 0xe2e8f0);
          groundMat.map = isDark ? groundTexDark : groundTexLight;
          groundMat.needsUpdate = true;
          dirLight.intensity = isDark ? 1.0 : 1.55;
          hemiLight.intensity = isDark ? 0.7 : 1.1;
          bloomPass.strength = isDark ? 0.55 : 0.16;
          renderer.toneMappingExposure = isDark ? 1.18 : 1.04;
        }
        rover.headlight.intensity = themeRef.current === 'dark' ? 52 : 0;

        // --- Input & Autopilot ---
        const keys = keysRef.current;
        const touch = touchInputRef.current;
        let throttle = touch.throttle;
        let steer = touch.steer;
        const boosting = keys.has('shift') || touch.boost;

        if (keys.has('w') || keys.has('arrowup')) throttle += 1;
        if (keys.has('s') || keys.has('arrowdown')) throttle -= 1;
        if (keys.has('a') || keys.has('arrowleft')) steer += 1;
        if (keys.has('d') || keys.has('arrowright')) steer -= 1;

        if (autopilotRef.current) {
          const dx = autopilotRef.current.x - rv.x;
          const dz = autopilotRef.current.z - rv.z;
          const dist = Math.hypot(dx, dz);
          waypointMesh.visible = true;
          waypointMesh.position.x = autopilotRef.current.x;
          waypointMesh.position.z = autopilotRef.current.z;
          waypointMesh.rotation.z = t * 2.5;

          if (dist < 1.8) {
            autopilotRef.current = null;
            waypointMesh.visible = false;
          } else {
            const desiredAngle = Math.atan2(dx, dz);
            let diff = desiredAngle - rv.angle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            steer = Math.max(-1, Math.min(1, diff * 2.1));
            throttle = dist > 5 ? 1 : 0.55;
          }
        } else {
          waypointMesh.visible = false;
        }

        // --- True Drift + Lateral Grip Vehicle Physics ---
        const forwardX = Math.sin(rv.angle);
        const forwardZ = Math.cos(rv.angle);
        const rightX = forwardZ;
        const rightZ = -forwardX;

        const maxAccel = boosting ? 48 : 29;
        let vForward = rv.vx * forwardX + rv.vz * forwardZ;
        let vLateral = rv.vx * rightX + rv.vz * rightZ;

        vForward += throttle * maxAccel * dt;

        // Steering scales smoothly with forward velocity
        const horizSpeed = Math.hypot(rv.vx, rv.vz);
        if (horizSpeed > 0.3) {
          const dirSign = vForward >= -0.2 ? 1 : -1;
          rv.angle += steer * 2.75 * dirSign * Math.min(horizSpeed / 5.5, 1) * dt;
        }

        // Lateral traction damping (high grip when straight, controlled drift on hard turns)
        const gripRate = Math.abs(steer) > 0.2 && horizSpeed > 10 ? 3.8 : 7.5;
        vLateral *= Math.exp(-gripRate * dt);
        vForward *= Math.exp((throttle === 0 ? -2.4 : -0.95) * dt);

        rv.vx = forwardX * vForward + rightX * vLateral;
        rv.vz = forwardZ * vForward + rightZ * vLateral;

        // Drift & Boost sparks
        if ((Math.abs(vLateral) > 3.2 || boosting) && horizSpeed > 5 && rv.y < 0.3) {
          spawnSpark(
            rv.x - forwardX * 1.2 + (Math.random() - 0.5) * 1.1,
            rv.y + 0.25,
            rv.z - forwardZ * 1.2 + (Math.random() - 0.5) * 1.1,
            -rv.vx * 0.2 + (Math.random() - 0.5) * 2.2,
            1.4 + Math.random() * 1.8,
            -rv.vz * 0.2 + (Math.random() - 0.5) * 2.2
          );
        }

        const prevRampY = getRampHeightAt(rv.x, rv.z);
        rv.x += rv.vx * dt;
        rv.z += rv.vz * dt;

        if (rv.x < -WORLD_BOUND) { rv.x = -WORLD_BOUND; rv.vx *= -0.45; }
        if (rv.x > WORLD_BOUND) { rv.x = WORLD_BOUND; rv.vx *= -0.45; }
        if (rv.z < -WORLD_BOUND) { rv.z = -WORLD_BOUND; rv.vz *= -0.45; }
        if (rv.z > WORLD_BOUND) { rv.z = WORLD_BOUND; rv.vz *= -0.45; }

        // Static landmark AABB collision
        const rRad = 1.38;
        for (const box of WORLD_COLLIDERS) {
          const cx = Math.max(box.minX, Math.min(rv.x, box.maxX));
          const cz = Math.max(box.minZ, Math.min(rv.z, box.maxZ));
          const dx = rv.x - cx;
          const dz = rv.z - cz;
          const d = Math.hypot(dx, dz);
          if (d < rRad && d > 0.0001) {
            const push = rRad - d;
            rv.x += (dx / d) * push;
            rv.z += (dz / d) * push;
            rv.vx *= -0.4;
            rv.vz *= -0.4;
            worldSynth.playBump();
          }
        }

        // Ramp elevation, jump & suspension spring landing
        const groundY = getRampHeightAt(rv.x, rv.z);
        if (rv.jumpRequested && rv.y <= groundY + 0.08) {
          rv.vy = 8.8;
          rv.suspVel = 3.5;
          worldSynth.playJump();
        }
        rv.jumpRequested = false;

        if (prevRampY > 1.3 && groundY < 0.1 && rv.vy <= 0.1 && horizSpeed > 5) {
          rv.vy = Math.min(horizSpeed * 0.45, 9.2);
        }

        const wasAirborne = rv.y > groundY + 0.15;
        rv.vy -= 22.5 * dt;
        rv.y += rv.vy * dt;
        if (rv.y <= groundY) {
          if (wasAirborne && rv.vy < -3.5) {
            rv.suspVel = Math.max(-5.5, rv.vy * 0.45);
            for (let s = 0; s < 10; s++) {
              spawnSpark(
                rv.x + (Math.random() - 0.5) * 1.4,
                groundY + 0.2,
                rv.z + (Math.random() - 0.5) * 1.4,
                (Math.random() - 0.5) * 5,
                2.5 + Math.random() * 2,
                (Math.random() - 0.5) * 5
              );
            }
            worldSynth.playBump();
          }
          rv.y = groundY;
          rv.vy = 0;
        }

        // Spring-damper suspension
        rv.suspVel += (-rv.suspOffset * 48 - rv.suspVel * 8.5) * dt;
        rv.suspOffset += rv.suspVel * dt;

        // --- Dynamic Crates + Crate-to-Crate + Crate-to-Building Physics ---
        const props = propsStateRef.current;
        for (let i = 0; i < props.length; i++) {
          const p = props[i];
          // Rover -> Crate
          const dx = p.x - rv.x;
          const dz = p.z - rv.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 1.68 && Math.abs(p.y - rv.y) < 1.6 && dist > 0.001) {
            const nx = dx / dist;
            const nz = dz / dist;
            const impact = Math.max(5.0, horizSpeed * 1.22);
            p.vx += nx * impact;
            p.vz += nz * impact;
            p.vy = Math.min(4.8, impact * 0.28);
            p.vrx = (Math.random() - 0.5) * 9;
            p.vry = (Math.random() - 0.5) * 9;
            p.vrz = (Math.random() - 0.5) * 9;
            worldSynth.playBump();
          }

          // Crate -> Crate chain reaction
          for (let j = i + 1; j < props.length; j++) {
            const q = props[j];
            const cdx = q.x - p.x;
            const cdz = q.z - p.z;
            const cdist = Math.hypot(cdx, cdz);
            const minD = p.halfSize * 2.05;
            if (cdist < minD && Math.abs(q.y - p.y) < minD && cdist > 0.001) {
              const cnx = cdx / cdist;
              const cnz = cdz / cdist;
              const overlap = (minD - cdist) * 0.5;
              p.x -= cnx * overlap;
              p.z -= cnz * overlap;
              q.x += cnx * overlap;
              q.z += cnz * overlap;

              const relVx = p.vx - q.vx;
              const relVz = p.vz - q.vz;
              const vn = relVx * cnx + relVz * cnz;
              if (vn > 0) {
                const jImp = vn * 0.78;
                p.vx -= cnx * jImp;
                p.vz -= cnz * jImp;
                q.vx += cnx * jImp;
                q.vz += cnz * jImp;
              }
            }
          }

          p.vy -= 18 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
          if (p.y < p.halfSize) {
            p.y = p.halfSize;
            p.vy *= -0.38;
          }
          if (p.x < -WORLD_BOUND + 1 || p.x > WORLD_BOUND - 1) p.vx *= -0.6;
          if (p.z < -WORLD_BOUND + 1 || p.z > WORLD_BOUND - 1) p.vz *= -0.6;

          const pDrag = Math.pow(0.18, dt);
          p.vx *= pDrag;
          p.vz *= pDrag;
          p.rx += p.vrx * dt;
          p.ry += p.vry * dt;
          p.rz += p.vrz * dt;
          p.vrx *= pDrag;
          p.vry *= pDrag;
          p.vrz *= pDrag;

          const mesh = worldRefs.propMeshes[i];
          if (mesh) {
            mesh.position.set(p.x, p.y, p.z);
            mesh.rotation.set(p.rx, p.ry, p.rz);
          }
        }

        // --- Collectible Energy Cores ---
        let newCollected = false;
        coresStateRef.current.forEach((c, idx) => {
          const cm = worldRefs.coreMeshes[idx];
          if (!cm) return;
          if (c.collected) {
            cm.visible = false;
            return;
          }
          cm.visible = true;
          cm.position.set(c.x, c.y + Math.sin(t * 3 + idx) * 0.25, c.z);
          cm.rotation.y = t * 2.2 + idx;

          if (Math.hypot(rv.x - c.x, rv.z - c.z) < 2.2 && Math.abs(rv.y - c.y) < 2.4) {
            c.collected = true;
            newCollected = true;
            for (let s = 0; s < 16; s++) {
              spawnSpark(
                c.x,
                c.y,
                c.z,
                (Math.random() - 0.5) * 6,
                2 + Math.random() * 4,
                (Math.random() - 0.5) * 6
              );
            }
            worldSynth.playDiscover();
          }
        });
        if (newCollected) {
          setCoresCount(coresStateRef.current.filter((c) => c.collected).length);
        }

        // --- Update Spark Particles ---
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i];
          sp.vy -= 9.8 * dt;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.z += sp.vz * dt;
          sp.life -= dt * 1.9;
          if (sp.life <= 0 || sp.y < 0) sparks.splice(i, 1);
        }
        const posArr = sparkGeo.attributes.position.array as Float32Array;
        for (let i = 0; i < maxSparks; i++) {
          const sp = sparks[i];
          if (sp) {
            posArr[i * 3] = sp.x;
            posArr[i * 3 + 1] = sp.y;
            posArr[i * 3 + 2] = sp.z;
          } else {
            posArr[i * 3] = 0;
            posArr[i * 3 + 1] = -999;
            posArr[i * 3 + 2] = 0;
          }
        }
        sparkGeo.attributes.position.needsUpdate = true;

        // --- Rover Visual Transform & Front Steering Knuckles ---
        rover.root.position.set(rv.x, rv.y, rv.z);
        rover.root.rotation.y = rv.angle;
        rover.body.position.y = rv.suspOffset;
        rover.body.rotation.x = THREE.MathUtils.lerp(
          rover.body.rotation.x,
          -throttle * 0.055 - rv.vy * 0.025,
          0.16
        );
        rover.body.rotation.z = THREE.MathUtils.lerp(rover.body.rotation.z, steer * 0.07, 0.16);
        rover.lidar.rotation.y += dt * 8.0;

        rv.steerVis = THREE.MathUtils.lerp(rv.steerVis, steer * 0.42, 0.22);
        rover.frontWheelPivots.forEach((pv) => {
          pv.rotation.y = rv.steerVis;
        });

        rv.wheelSpin += (vForward >= 0 ? 1 : -1) * horizSpeed * dt * 1.5;
        rover.wheels.forEach((w) => {
          w.rotation.x = rv.wheelSpin;
        });
        rover.boostFlames.forEach((fl) => {
          fl.visible = boosting && horizSpeed > 2.5;
          if (fl.visible) fl.scale.z = 0.8 + Math.sin(t * 45) * 0.28;
        });

        // --- Landmarks & ANPR Barrier ---
        worldRefs.sagitecCubes.forEach((c, i) => {
          c.rotation.x = t * 0.7 + i;
          c.rotation.y = t * 0.9 + i * 0.5;
          c.position.y = 12.8 + Math.sin(t * 2 + i) * 0.45;
        });
        worldRefs.powerCore.rotation.y = t * 0.9;
        worldRefs.powerCore.rotation.x = t * 0.4;
        worldRefs.powerRings[0].rotation.y = t * 1.1;
        worldRefs.powerRings[1].rotation.z = -t * 0.8;
        worldRefs.roboconRing.rotation.y = -t * 0.7;
        worldRefs.resumesOrb.rotation.y = t * 0.8;
        worldRefs.starField.rotation.y = t * 0.015;
        worldRefs.beaconRings.forEach((ring, idx) => {
          const s = 1 + Math.sin(t * 2.5 + idx) * 0.025;
          ring.scale.set(s, s, 1);
        });

        const distAnpr = Math.hypot(rv.x - -20, rv.z - 18);
        const gateOpen = distAnpr < 11.5;
        worldRefs.anprArmPivot.rotation.z = THREE.MathUtils.lerp(
          worldRefs.anprArmPivot.rotation.z,
          gateOpen ? Math.PI / 2.2 : 0,
          0.1
        );
        worldRefs.anprStatusLed.color.setHex(gateOpen ? 0x10b981 : 0xef4444);
        worldRefs.anprLaserMat.color.setHex(gateOpen ? 0x10b981 : 0xef4444);
        worldRefs.anprLaserMat.opacity = gateOpen ? 0.08 : 0.24;

        // --- Smooth Camera ---
        const isAerial = camModeRef.current === 'aerial';
        const camOffset = isAerial
          ? new THREE.Vector3(0, 24, 22)
          : new THREE.Vector3(-Math.sin(rv.angle) * 11.8, 6.4 + rv.y * 0.45, -Math.cos(rv.angle) * 11.8);
        const targetPos = new THREE.Vector3(rv.x + camOffset.x, camOffset.y, rv.z + camOffset.z);
        camPos.lerp(targetPos, isAerial ? 0.07 : 0.11);
        camera.position.copy(camPos);

        const targetLook = new THREE.Vector3(
          rv.x + Math.sin(rv.angle) * (isAerial ? 0 : 3.4),
          rv.y + 1.15,
          rv.z + Math.cos(rv.angle) * (isAerial ? 0 : 3.4)
        );
        camLook.lerp(targetLook, 0.14);
        camera.lookAt(camLook);

        const desiredFov = boosting && horizSpeed > 8 ? 59 : 52;
        if (Math.abs(camera.fov - desiredFov) > 0.05) {
          camera.fov += (desiredFov - camera.fov) * 0.1;
          camera.updateProjectionMatrix();
        }

        // --- District Trigger & Radar ---
        let found: WorldDistrict | null = null;
        for (const d of WORLD_DISTRICTS) {
          if (Math.hypot(rv.x - d.x, rv.z - d.z) <= d.radius) {
            found = d;
            break;
          }
        }
        if (found?.id !== activeDistrictRef.current?.id) {
          activeDistrictRef.current = found;
          setActiveDistrict(found);
          if (found && !discoveredRef.current.has(found.id)) {
            discoveredRef.current.add(found.id);
            setDiscovered(Array.from(discoveredRef.current));
            worldSynth.playDiscover();
          }
        }

        hudFrame++;
        if (hudFrame % 3 === 0) {
          setSpeedKmh(Math.round(horizSpeed * 4.5));
          const mm = minimapRef.current;
          if (mm) {
            const mctx = mm.getContext('2d');
            if (mctx) {
              const sz = mm.width;
              const isDark = themeRef.current === 'dark';
              mctx.clearRect(0, 0, sz, sz);
              mctx.fillStyle = isDark ? 'rgba(8,12,20,0.9)' : 'rgba(248,250,252,0.92)';
              mctx.fillRect(0, 0, sz, sz);

              const toMap = (val: number) => ((val + WORLD_BOUND) / (WORLD_BOUND * 2)) * (sz - 16) + 8;

              // Draw uncollected cores on minimap
              coresStateRef.current.forEach((c) => {
                if (c.collected) return;
                mctx.fillStyle = '#facc15';
                mctx.fillRect(toMap(c.x) - 1.5, toMap(c.z) - 1.5, 3, 3);
              });

              WORLD_DISTRICTS.forEach((d) => {
                mctx.beginPath();
                mctx.arc(toMap(d.x), toMap(d.z), 4.5, 0, Math.PI * 2);
                mctx.fillStyle = discoveredRef.current.has(d.id)
                  ? `#${d.colorHex.toString(16).padStart(6, '0')}`
                  : isDark
                    ? '#475569'
                    : '#94a3b8';
                mctx.fill();
              });

              mctx.save();
              mctx.translate(toMap(rv.x), toMap(rv.z));
              mctx.rotate(-rv.angle);
              mctx.fillStyle = isDark ? '#22d3ee' : '#0284c7';
              mctx.beginPath();
              mctx.moveTo(0, 6);
              mctx.lineTo(-4, -4);
              mctx.lineTo(4, -4);
              mctx.closePath();
              mctx.fill();
              mctx.restore();
            }
          }
        }

        composer.render();
      }
      rafId = window.requestAnimationFrame(tick);
    };
    tick();

    return () => {
      window.cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('pointerdown', onCanvasClick);
      window.removeEventListener('resize', onResize);
      groundGeo.dispose();
      groundMat.dispose();
      groundTexDark.dispose();
      groundTexLight.dispose();
      sparkGeo.dispose();
      sparkMat.dispose();
      wpGeo.dispose();
      wpMat.dispose();
      worldRefs.disposables.forEach((d) => d.dispose());
      composer.dispose();
      renderer.dispose();
    };
  }, []);

  const activeProjects = activeDistrict?.projectIds
    ? projects.filter((p) => activeDistrict.projectIds!.includes(p.id))
    : [];

  return (
    <div className="relative h-screen w-screen overflow-hidden select-none">
      <div ref={hostRef} className="absolute inset-0 cursor-crosshair" />

      {/* Top HUD Bar */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-wrap items-center justify-between gap-3 p-4 sm:px-6">
        <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-slate-300/80 bg-white/85 px-4 py-2 shadow-lg backdrop-blur-md dark:border-slate-700/80 dark:bg-[#0b111c]/85">
          <span className="font-display text-sm font-extrabold tracking-tight text-slate-950 dark:text-white">
            VG // METAVERSE
          </span>
          <span className="hidden font-mono text-[11px] text-amber-600 dark:text-amber-400 sm:inline">
            ZONES {discovered.length}/{WORLD_DISTRICTS.length}
          </span>
          <span className="hidden items-center gap-1 font-mono text-[11px] text-yellow-600 dark:text-yellow-400 md:inline-flex">
            <Sparkles className="h-3 w-3" /> {coresCount}/10
          </span>
          <span className="hidden font-mono text-[11px] text-sky-700 dark:text-cyan-400 lg:inline">
            {speedKmh} KM/H
          </span>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleMusic}
            title="Play/Pause NCS-style Background Music (M)"
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 font-mono text-[11px] font-semibold shadow-lg backdrop-blur-md transition ${
              musicOn
                ? 'border-cyan-400 bg-cyan-400/20 text-sky-800 dark:text-cyan-300'
                : 'border-slate-300/80 bg-white/85 text-slate-700 dark:border-slate-700/80 dark:bg-[#0b111c]/85 dark:text-slate-300'
            }`}
          >
            <Music className="h-3.5 w-3.5" />
            <span>{musicOn ? 'NCS MUSIC: ON' : 'NCS MUSIC: OFF'}</span>
          </button>

          {musicOn && (
            <div className="hidden items-center rounded-full border border-slate-300/80 bg-white/85 px-2.5 py-1.5 shadow-lg backdrop-blur-md dark:border-slate-700/80 dark:bg-[#0b111c]/85 sm:flex">
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={musicVolume}
                aria-label="Music volume"
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setMusicVolume(v);
                  bgMusic.setVolume(v);
                }}
                className="w-16 accent-cyan-400"
              />
            </div>
          )}

          <button
            type="button"
            onClick={onOpenAboutLedger}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-300/80 bg-white/85 px-3.5 py-2 font-mono text-[11px] font-semibold shadow-lg backdrop-blur-md hover:border-sky-600 dark:border-slate-700/80 dark:bg-[#0b111c]/85 dark:hover:border-cyan-400"
          >
            <BookOpen className="h-3.5 w-3.5 text-sky-600 dark:text-cyan-400" />
            <span className="hidden sm:inline">CLASSIC LEDGER</span>
          </button>

          <button
            type="button"
            onClick={onOpenSimulator}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-300/80 bg-white/85 px-3.5 py-2 font-mono text-[11px] font-semibold shadow-lg backdrop-blur-md hover:border-amber-500 dark:border-slate-700/80 dark:bg-[#0b111c]/85"
          >
            <Activity className="h-3.5 w-3.5 text-amber-500" />
            <span className="hidden md:inline">SIMULATOR</span>
          </button>

          <button
            type="button"
            onClick={() => setCamMode((m) => (m === 'chase' ? 'aerial' : 'chase'))}
            title="Switch Camera View (C)"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-300/80 bg-white/85 px-3 py-2 font-mono text-[11px] font-semibold shadow-lg backdrop-blur-md dark:border-slate-700/80 dark:bg-[#0b111c]/85"
          >
            <Camera className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setSfxOn((s) => !s)}
            aria-label="Toggle Sound Effects"
            title="Toggle SFX"
            className="rounded-full border border-slate-300/80 bg-white/85 p-2 shadow-lg backdrop-blur-md dark:border-slate-700/80 dark:bg-[#0b111c]/85"
          >
            {sfxOn ? <Volume2 className="h-3.5 w-3.5 text-cyan-400" /> : <VolumeX className="h-3.5 w-3.5 text-slate-400" />}
          </button>

          <button
            type="button"
            onClick={resetWorld}
            title="Reset Rover & Crates (R)"
            className="rounded-full border border-slate-300/80 bg-white/85 p-2 shadow-lg backdrop-blur-md dark:border-slate-700/80 dark:bg-[#0b111c]/85"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle Day or Night World"
            className="inline-flex items-center gap-1 rounded-full border border-slate-300/80 bg-white/85 px-3 py-2 font-mono text-[11px] font-semibold shadow-lg backdrop-blur-md dark:border-slate-700/80 dark:bg-[#0b111c]/85"
          >
            {theme === 'dark' ? <Moon className="h-3.5 w-3.5 text-cyan-400" /> : <Sun className="h-3.5 w-3.5 text-amber-600" />}
          </button>
        </div>
      </header>

      {/* Top-Left Minimap Radar */}
      <div className="pointer-events-none absolute left-4 top-20 z-20 hidden sm:block">
        <div className="overflow-hidden rounded-xl border border-slate-300/80 shadow-xl backdrop-blur-md dark:border-slate-700/80">
          <div className="flex items-center justify-between bg-white/85 px-2.5 py-1 font-mono text-[9.5px] font-bold text-slate-500 dark:bg-[#0b111c]/90 dark:text-slate-400">
            <span className="flex items-center gap-1"><Compass className="h-3 w-3 text-cyan-400" /> RADAR</span>
            <span>48M</span>
          </div>
          <canvas ref={minimapRef} width={124} height={124} className="block" />
        </div>
      </div>

      {/* Onboarding Controls Pill */}
      {showWelcomeHint && (
        <div className="pointer-events-none absolute left-1/2 top-20 z-20 -translate-x-1/2 rounded-full border border-sky-500/40 bg-white/90 px-4 py-2 text-center font-mono text-[11px] font-semibold shadow-xl backdrop-blur-md dark:border-cyan-400/40 dark:bg-[#0b111c]/90">
          DRIVE: <span className="text-sky-700 dark:text-cyan-400">WASD / ARROWS</span> or{' '}
          <span className="text-amber-600 dark:text-amber-400">CLICK GROUND</span> · BOOST:{' '}
          <span className="text-sky-700 dark:text-cyan-400">SHIFT</span> · HOP:{' '}
          <span className="text-sky-700 dark:text-cyan-400">SPACE</span> · MUSIC:{' '}
          <span className="text-sky-700 dark:text-cyan-400">M</span>
        </div>
      )}

      {/* Active District Telemetry Card */}
      {activeDistrict && (
        <aside className="pointer-events-auto absolute bottom-20 left-4 z-20 w-[min(360px,calc(100vw-32px))] rounded-2xl border border-slate-300/90 bg-white/90 p-5 shadow-2xl backdrop-blur-md dark:border-slate-700/90 dark:bg-[#0b111c]/90">
          <div className="flex items-center justify-between font-mono text-[10.5px]">
            <span className="font-bold text-sky-700 dark:text-cyan-400">{activeDistrict.code}</span>
            <span className="text-slate-400">PRESS [E] TO OPEN</span>
          </div>
          <h2 className="mt-1.5 font-display text-xl font-extrabold">{activeDistrict.label}</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {activeDistrict.subtitle}
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            {activeProjects.map((proj) => (
              <button
                key={proj.id}
                type="button"
                onClick={() => onOpenProject(proj)}
                className="inline-flex items-center gap-1.5 rounded-full bg-slate-950 px-3.5 py-1.5 font-mono text-[11px] font-semibold text-white hover:bg-sky-700 dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300"
              >
                <Layers className="h-3.5 w-3.5" /> {proj.title.split(':')[0].slice(0, 22)} ↗
              </button>
            ))}

            {activeDistrict.actionType === 'simulator' && (
              <button
                type="button"
                onClick={onOpenSimulator}
                className="inline-flex items-center gap-1.5 rounded-full bg-amber-500 px-3.5 py-1.5 font-mono text-[11px] font-bold text-slate-950 hover:bg-amber-400"
              >
                <Zap className="h-3.5 w-3.5" /> LAUNCH SIMULATOR
              </button>
            )}

            {(activeDistrict.actionType === 'resumes' || activeDistrict.actionType === 'welcome') && (
              <button
                type="button"
                onClick={onOpenAboutLedger}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 px-3.5 py-1.5 font-mono text-[11px] font-semibold dark:border-slate-700"
              >
                VIEW RESUMES &amp; BIO ↗
              </button>
            )}
          </div>
        </aside>
      )}

      {/* Mobile Touch Steering Pad */}
      <div className="pointer-events-auto absolute bottom-20 right-4 z-20 flex flex-col items-end gap-1.5 sm:hidden">
        <div className="flex gap-1.5">
          <button
            type="button"
            onPointerDown={() => { touchInputRef.current.throttle = 1; }}
            onPointerUp={() => { touchInputRef.current.throttle = 0; }}
            onPointerLeave={() => { touchInputRef.current.throttle = 0; }}
            className="h-11 w-11 rounded-xl border border-slate-400/50 bg-white/85 font-mono text-sm font-bold dark:bg-[#0b111c]/85"
          >
            ▲
          </button>
          <button
            type="button"
            onPointerDown={() => { touchInputRef.current.boost = true; touchInputRef.current.throttle = 1; }}
            onPointerUp={() => { touchInputRef.current.boost = false; touchInputRef.current.throttle = 0; }}
            className="h-11 rounded-xl bg-amber-500 px-3 font-mono text-[10px] font-bold text-slate-950"
          >
            BOOST
          </button>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onPointerDown={() => { touchInputRef.current.steer = 1; }}
            onPointerUp={() => { touchInputRef.current.steer = 0; }}
            className="h-11 w-11 rounded-xl border border-slate-400/50 bg-white/85 font-mono text-sm font-bold dark:bg-[#0b111c]/85"
          >
            ◀
          </button>
          <button
            type="button"
            onPointerDown={() => { touchInputRef.current.throttle = -1; }}
            onPointerUp={() => { touchInputRef.current.throttle = 0; }}
            className="h-11 w-11 rounded-xl border border-slate-400/50 bg-white/85 font-mono text-sm font-bold dark:bg-[#0b111c]/85"
          >
            ▼
          </button>
          <button
            type="button"
            onPointerDown={() => { touchInputRef.current.steer = -1; }}
            onPointerUp={() => { touchInputRef.current.steer = 0; }}
            className="h-11 w-11 rounded-xl border border-slate-400/50 bg-white/85 font-mono text-sm font-bold dark:bg-[#0b111c]/85"
          >
            ▶
          </button>
        </div>
      </div>

      {/* Bottom Quick-Travel Autopilot Dock */}
      <nav
        aria-label="Metaverse District Autopilot"
        className="pointer-events-auto absolute bottom-3 left-1/2 z-20 flex max-w-[95vw] -translate-x-1/2 items-center gap-1.5 overflow-x-auto rounded-full border border-slate-300/80 bg-white/85 p-1.5 shadow-xl backdrop-blur-md dark:border-slate-700/80 dark:bg-[#0b111c]/85"
      >
        {WORLD_DISTRICTS.map((d) => {
          const isCurrent = activeDistrict?.id === d.id;
          const isFound = discovered.includes(d.id);
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => teleportOrDriveTo(d)}
              className={`shrink-0 rounded-full px-3 py-1.5 font-mono text-[10.5px] font-semibold transition ${
                isCurrent
                  ? 'bg-slate-950 text-white dark:bg-cyan-400 dark:text-slate-950'
                  : isFound
                    ? 'bg-slate-200/75 text-slate-900 hover:bg-slate-300 dark:bg-slate-800 dark:text-cyan-300'
                    : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {d.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
