import * as THREE from 'three';
import { WORLD_BOUND, WORLD_DISTRICTS, WORLD_RAMPS } from './physics';
import { createSignTexture } from './textures';

export interface RoverRig {
  root: THREE.Group;
  body: THREE.Group;
  wheels: THREE.Mesh[];
  frontWheelPivots: THREE.Group[];
  lidar: THREE.Mesh;
  boostFlames: THREE.Mesh[];
  headlight: THREE.SpotLight;
}

export interface WorldAnimatedRefs {
  skyUniforms: {
    uTopColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
  };
  sagitecCubes: THREE.Mesh[];
  powerRings: THREE.Mesh[];
  powerCore: THREE.Mesh;
  roboconRing: THREE.Mesh;
  anprArmPivot: THREE.Group;
  anprStatusLed: THREE.MeshBasicMaterial;
  anprLaserMat: THREE.MeshBasicMaterial;
  resumesOrb: THREE.Mesh;
  beaconRings: THREE.Mesh[];
  propMeshes: THREE.Mesh[];
  coreMeshes: THREE.Mesh[];
  starField: THREE.Points;
  disposables: { dispose: () => void }[];
}

export function buildRover(): RoverRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x162235,
    metalness: 0.72,
    roughness: 0.25
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x22d3ee,
    emissiveIntensity: 1.45,
    metalness: 0.3,
    roughness: 0.2
  });
  const amberMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.4
  });

  const baseMesh = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.42, 2.4), chassisMat);
  baseMesh.position.y = 0.56;
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  body.add(baseMesh);

  // Aero spoiler lip
  const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.1, 0.34), chassisMat);
  spoiler.position.set(0, 1.08, -1.04);
  spoiler.castShadow = true;
  body.add(spoiler);

  const cabinMesh = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.36, 1.35), chassisMat);
  cabinMesh.position.set(0, 0.92, -0.15);
  cabinMesh.castShadow = true;
  body.add(cabinMesh);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.16, 0.12), trimMat);
  visor.position.set(0, 0.92, 0.55);
  body.add(visor);

  [-0.89, 0.89].forEach((sx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 2.16), trimMat);
    rail.position.set(sx, 0.58, 0);
    body.add(rail);
  });

  const lidar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.2, 16), amberMat);
  lidar.position.set(0, 1.2, -0.2);
  body.add(lidar);

  const flameGeo = new THREE.ConeGeometry(0.18, 0.85, 12);
  flameGeo.rotateX(-Math.PI / 2);
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.92
  });
  const boostFlames: THREE.Mesh[] = [-0.42, 0.42].map((fx) => {
    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.set(fx, 0.52, -1.55);
    flame.visible = false;
    body.add(flame);
    return flame;
  });

  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.32, 24);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({
    color: 0x0b1220,
    roughness: 0.72,
    metalness: 0.3
  });
  const rimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.34, 12);
  rimGeo.rotateZ(Math.PI / 2);

  const frontWheelPivots: THREE.Group[] = [];
  const wheels: THREE.Mesh[] = [];

  const wheelCoords: [number, number, number, boolean][] = [
    [-1.0, 0.42, 0.82, true],
    [1.0, 0.42, 0.82, true],
    [-1.0, 0.42, -0.82, false],
    [1.0, 0.42, -0.82, false]
  ];

  wheelCoords.forEach(([wx, wy, wz, isFront]) => {
    const pivot = new THREE.Group();
    pivot.position.set(wx, wy, wz);
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, trimMat);
    w.add(rim);
    pivot.add(w);
    root.add(pivot);
    wheels.push(w);
    if (isFront) frontWheelPivots.push(pivot);
  });

  const headlight = new THREE.SpotLight(0x38bdf8, 0, 32, Math.PI / 4, 0.45, 1.1);
  headlight.position.set(0, 1.15, 0.95);
  headlight.target.position.set(0, 0, 10.5);
  body.add(headlight);
  body.add(headlight.target);

  return { root, body, wheels, frontWheelPivots, lidar, boostFlames, headlight };
}

export function buildMetaverseDistricts(
  scene: THREE.Scene,
  propCount: number,
  coreCount: number
): WorldAnimatedRefs {
  const disposables: { dispose: () => void }[] = [];
  const beaconRings: THREE.Mesh[] = [];
  const sagitecCubes: THREE.Mesh[] = [];
  const powerRings: THREE.Mesh[] = [];

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Atmospheric Sky Dome Shader
  const skyUniforms = {
    uTopColor: { value: new THREE.Color(0x040710) },
    uHorizonColor: { value: new THREE.Color(0x0c192c) }
  };
  const skyGeo = track(new THREE.SphereGeometry(125, 32, 24));
  const skyMat = track(
    new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          float t = pow(max(h, 0.0), 0.55);
          gl_FragColor = vec4(mix(uHorizonColor, uTopColor, t), 1.0);
        }
      `
    })
  );
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  // Connecting Guide Lanes from Spawn Plaza to each District
  WORLD_DISTRICTS.forEach((d) => {
    if (d.id !== 'spawn') {
      const len = Math.hypot(d.x, d.z);
      const ang = Math.atan2(d.x, d.z);
      const laneGeo = track(new THREE.PlaneGeometry(0.45, len));
      laneGeo.rotateX(-Math.PI / 2);
      const laneMat = track(
        new THREE.MeshBasicMaterial({
          color: d.colorHex,
          transparent: true,
          opacity: 0.25
        })
      );
      const lane = new THREE.Mesh(laneGeo, laneMat);
      lane.position.set(d.x / 2, 0.025, d.z / 2);
      lane.rotation.y = ang;
      scene.add(lane);
    }

    // Beacon Ring
    const ringGeo = track(new THREE.RingGeometry(d.radius - 0.35, d.radius, 56));
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = track(
      new THREE.MeshBasicMaterial({
        color: d.colorHex,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide
      })
    );
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(d.x, 0.04, d.z);
    scene.add(ring);
    beaconRings.push(ring);

    if (d.id !== 'spawn') {
      const signTex = track(
        createSignTexture(d.code, d.label, d.subtitle, `#${d.colorHex.toString(16).padStart(6, '0')}`)
      );
      const signGeo = track(new THREE.PlaneGeometry(6.8, 2.55));
      const signMat = track(new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide }));
      const sign = new THREE.Mesh(signGeo, signMat);
      sign.position.set(d.x, 4.7, d.z - 5.2);
      scene.add(sign);

      const postGeo = track(new THREE.CylinderGeometry(0.12, 0.12, 3.6, 10));
      const postMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65 }));
      [-2.8, 2.8].forEach((ox) => {
        const post = new THREE.Mesh(postGeo, postMat);
        post.position.set(d.x + ox, 1.8, d.z - 5.2);
        post.castShadow = true;
        scene.add(post);
      });
    }
  });

  // Perimeter Boundary Energy Pylons
  const pylonGeo = track(new THREE.BoxGeometry(0.6, 1.8, 0.6));
  const pylonMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6 }));
  const pylonCapGeo = track(new THREE.BoxGeometry(0.64, 0.18, 0.64));
  const pylonCapMat = track(
    new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x22d3ee, emissiveIntensity: 1.3 })
  );
  for (let i = -WORLD_BOUND; i <= WORLD_BOUND; i += 16) {
    const spots: [number, number][] = [
      [i, -WORLD_BOUND],
      [i, WORLD_BOUND],
      [-WORLD_BOUND, i],
      [WORLD_BOUND, i]
    ];
    spots.forEach(([bx, bz]) => {
      const p = new THREE.Mesh(pylonGeo, pylonMat);
      p.position.set(bx, 0.9, bz);
      p.castShadow = true;
      const cap = new THREE.Mesh(pylonCapGeo, pylonCapMat);
      cap.position.y = 0.95;
      p.add(cap);
      scene.add(p);
    });
  }

  // 00 // Spawn Plaza Landmark Arch
  const plazaMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.24 })
  );
  const spawnTex = track(
    createSignTexture('VG // METAVERSE', 'VEDANT GAVHANE', 'DRIVE OR TELEPORT TO EXPLORE', '#22d3ee')
  );
  const spawnBanner = new THREE.Mesh(
    track(new THREE.PlaneGeometry(8.8, 3.3)),
    track(new THREE.MeshBasicMaterial({ map: spawnTex, side: THREE.DoubleSide }))
  );
  spawnBanner.position.set(0, 5.4, -9);
  scene.add(spawnBanner);
  [-4.0, 4.0].forEach((px) => {
    const col = new THREE.Mesh(track(new THREE.BoxGeometry(0.48, 6.6, 0.48)), plazaMat);
    col.position.set(px, 3.3, -9);
    col.castShadow = true;
    scene.add(col);
  });

  // 01 // Sagitec Software Tower
  const towerMat = track(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.2 })
  );
  const towerCore = new THREE.Mesh(track(new THREE.BoxGeometry(4.8, 11.2, 4.0)), towerMat);
  towerCore.position.set(-24.5, 5.6, -21);
  towerCore.castShadow = true;
  scene.add(towerCore);

  const glowBandMat = track(
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.3 })
  );
  [2.5, 5.5, 8.5].forEach((by) => {
    const band = new THREE.Mesh(track(new THREE.BoxGeometry(5.0, 0.18, 4.2)), glowBandMat);
    band.position.set(-24.5, by, -21);
    scene.add(band);
  });

  const cubeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.2,
      wireframe: true
    })
  );
  for (let i = 0; i < 4; i++) {
    const c = new THREE.Mesh(track(new THREE.BoxGeometry(1.15, 1.15, 1.15)), cubeMat);
    c.position.set(-24.5 + (i - 1.5) * 1.8, 12.8, -21);
    scene.add(c);
    sagitecCubes.push(c);
  }

  // 02 // Power Pulse Energy Reactor
  const plinth = new THREE.Mesh(track(new THREE.CylinderGeometry(2.3, 2.9, 1.3, 20)), plazaMat);
  plinth.position.set(25.4, 0.65, -20.8);
  plinth.castShadow = true;
  scene.add(plinth);

  const powerCoreMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.6,
      wireframe: true
    })
  );
  const powerCore = new THREE.Mesh(track(new THREE.IcosahedronGeometry(1.65, 1)), powerCoreMat);
  powerCore.position.set(25.4, 3.9, -20.8);
  scene.add(powerCore);

  const ringCoilMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x22d3ee,
      emissiveIntensity: 1.4
    })
  );
  [2.5, 3.25].forEach((rad, i) => {
    const r = new THREE.Mesh(track(new THREE.TorusGeometry(rad, 0.08, 14, 56)), ringCoilMat);
    r.position.set(25.4, 3.9, -20.8);
    r.rotation.x = i === 0 ? Math.PI / 3 : -Math.PI / 4;
    scene.add(r);
    powerRings.push(r);
  });

  // 03 // ROBOCON Foundry Gantry
  const gantry = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 6.8, 3.2)), plazaMat);
  gantry.position.set(28.5, 3.4, 21.2);
  gantry.castShadow = true;
  scene.add(gantry);

  const roboconRing = new THREE.Mesh(
    track(new THREE.TorusKnotGeometry(1.45, 0.25, 96, 14)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x22d3ee,
        emissiveIntensity: 1.2,
        wireframe: true
      })
    )
  );
  roboconRing.position.set(28.5, 8.8, 21.2);
  scene.add(roboconRing);

  // 04 // Springer ANPR Vision Gate with animated lifting arm & scanning laser plane
  const gatePillar = new THREE.Mesh(track(new THREE.BoxGeometry(1.0, 3.4, 1.0)), plazaMat);
  gatePillar.position.set(-24.2, 1.7, 18);
  gatePillar.castShadow = true;
  scene.add(gatePillar);

  const anprArmPivot = new THREE.Group();
  anprArmPivot.position.set(-24.2, 2.35, 18);
  const armMesh = new THREE.Mesh(
    track(new THREE.BoxGeometry(7.8, 0.24, 0.28)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.75
      })
    )
  );
  armMesh.position.set(3.9, 0, 0);
  armMesh.castShadow = true;
  anprArmPivot.add(armMesh);
  scene.add(anprArmPivot);

  const anprStatusLed = track(new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  const ledMesh = new THREE.Mesh(track(new THREE.SphereGeometry(0.3, 14, 14)), anprStatusLed);
  ledMesh.position.set(-24.2, 3.6, 18);
  scene.add(ledMesh);

  const anprLaserMat = track(
    new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
  );
  const laserPlane = new THREE.Mesh(track(new THREE.PlaneGeometry(7.2, 2.4)), anprLaserMat);
  laserPlane.position.set(-20.3, 1.2, 18);
  scene.add(laserPlane);

  // 05 // Credentials Monolith
  const monolith = new THREE.Mesh(
    track(new THREE.BoxGeometry(4.4, 8.4, 3.2)),
    track(new THREE.MeshStandardMaterial({ color: 0x1e1b4b, metalness: 0.72, roughness: 0.22 }))
  );
  monolith.position.set(0, 4.2, -37);
  monolith.castShadow = true;
  scene.add(monolith);

  const resumesOrb = new THREE.Mesh(
    track(new THREE.OctahedronGeometry(1.6, 0)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0xa855f7,
        emissive: 0xa855f7,
        emissiveIntensity: 1.5,
        wireframe: true
      })
    )
  );
  resumesOrb.position.set(0, 10.4, -37);
  scene.add(resumesOrb);

  // 3D Jump Ramps
  const rampMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.4,
      roughness: 0.4,
      emissive: 0x78350f,
      emissiveIntensity: 0.35
    })
  );
  WORLD_RAMPS.forEach((r) => {
    const wedgeShape = new THREE.Shape();
    wedgeShape.moveTo(0, 0);
    wedgeShape.lineTo(r.length, 0);
    wedgeShape.lineTo(r.length, r.height);
    wedgeShape.closePath();

    const extrudeGeo = track(
      new THREE.ExtrudeGeometry(wedgeShape, { depth: r.width, bevelEnabled: false })
    );
    extrudeGeo.rotateY(r.dirZ === 1 ? -Math.PI / 2 : Math.PI / 2);
    const rampMesh = new THREE.Mesh(extrudeGeo, rampMat);
    rampMesh.position.set(
      r.dirZ === 1 ? r.x + r.width / 2 : r.x - r.width / 2,
      0,
      r.dirZ === 1 ? r.z - r.length / 2 : r.z + r.length / 2
    );
    rampMesh.castShadow = true;
    rampMesh.receiveShadow = true;
    scene.add(rampMesh);
  });

  // Knockable Dynamic Physics Crates
  const crateGeo = track(new THREE.BoxGeometry(1.1, 1.1, 1.1));
  const crateMatCyan = track(
    new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      metalness: 0.4,
      roughness: 0.35,
      emissive: 0x0284c7,
      emissiveIntensity: 0.3
    })
  );
  const crateMatAmber = track(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.4,
      roughness: 0.35,
      emissive: 0xb45309,
      emissiveIntensity: 0.3
    })
  );
  const propMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < propCount; i++) {
    const m = new THREE.Mesh(crateGeo, i % 2 === 0 ? crateMatCyan : crateMatAmber);
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
    propMeshes.push(m);
  }

  // Collectible Floating Energy Cores
  const coreGeo = track(new THREE.OctahedronGeometry(0.55, 0));
  const coreMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.7,
      metalness: 0.6,
      roughness: 0.2
    })
  );
  const coreMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < coreCount; i++) {
    const cm = new THREE.Mesh(coreGeo, coreMat);
    scene.add(cm);
    coreMeshes.push(cm);
  }

  // Atmospheric Telemetry Particles / Stars
  const starCount = 420;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starPos[i * 3] = (Math.random() - 0.5) * 120;
    starPos[i * 3 + 1] = 2 + Math.random() * 28;
    starPos[i * 3 + 2] = (Math.random() - 0.5) * 120;
  }
  const starGeo = track(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = track(
    new THREE.PointsMaterial({ color: 0x38bdf8, size: 0.28, transparent: true, opacity: 0.6 })
  );
  const starField = new THREE.Points(starGeo, starMat);
  scene.add(starField);

  return {
    skyUniforms,
    sagitecCubes,
    powerRings,
    powerCore,
    roboconRing,
    anprArmPivot,
    anprStatusLed,
    anprLaserMat,
    resumesOrb,
    beaconRings,
    propMeshes,
    coreMeshes,
    starField,
    disposables
  };
}
