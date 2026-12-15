import type {
  ColliderBox,
  DynamicPropState,
  EnergyCoreState,
  RampVolume,
  WorldDistrict
} from './types';

export const WORLD_BOUND = 48;

export const WORLD_DISTRICTS: WorldDistrict[] = [
  {
    id: 'spawn',
    code: '00 // PLAZA',
    label: 'VEDANT CORE',
    subtitle: 'Software R&D & Robotics Space · Drive or Teleport',
    x: 0,
    z: 0,
    radius: 5.5,
    colorHex: 0x22d3ee,
    actionType: 'welcome'
  },
  {
    id: 'sagitec',
    code: '01 // ENTERPRISE R&D',
    label: 'SAGITEC TOWER',
    subtitle: 'DocEditor · OpenXML · Multi-Format Reporting & Logging',
    x: -22,
    z: -16,
    radius: 6.2,
    colorHex: 0x38bdf8,
    projectIds: ['doceditor-openxml', 'reporting-logging'],
    actionType: 'project'
  },
  {
    id: 'power-pulse',
    code: '02 // IOT & ESP32',
    label: 'POWER PULSE CORE',
    subtitle: 'Live Threshold Simulator & ESP32 Telemetry Platform',
    x: 22,
    z: -16,
    radius: 6.2,
    colorHex: 0xf59e0b,
    projectIds: ['power-pulse'],
    actionType: 'simulator'
  },
  {
    id: 'robocon',
    code: '03 // ROBOTICS',
    label: 'ROBOCON FOUNDRY',
    subtitle: 'ROBOCON 2023 · Embedded C · Jump Ramp & Controls',
    x: 24,
    z: 18,
    radius: 6.2,
    colorHex: 0x22d3ee,
    projectIds: ['robocon-embedded'],
    actionType: 'project'
  },
  {
    id: 'anpr-gate',
    code: '04 // COMPUTER VISION',
    label: 'SPRINGER ANPR GATE',
    subtitle: 'SmartCom 2024 Research · Approach Barrier to Scan',
    x: -20,
    z: 18,
    radius: 6.2,
    colorHex: 0x10b981,
    projectIds: ['anpr-springer'],
    actionType: 'project'
  },
  {
    id: 'resumes',
    code: '05 // ARCHIVE & PDF',
    label: 'CREDENTIALS MONOLITH',
    subtitle: 'Resumes, Learning Lab, ATM Ledger & Contact',
    x: 0,
    z: -31,
    radius: 6.0,
    colorHex: 0xa855f7,
    projectIds: ['atm-simulator'],
    actionType: 'resumes'
  }
];

export const WORLD_RAMPS: RampVolume[] = [
  { x: 11, z: 10, width: 5.4, length: 9.0, height: 2.3, dirZ: 1 },
  { x: -11, z: -2, width: 5.0, length: 8.4, height: 2.0, dirZ: -1 }
];

export const WORLD_COLLIDERS: ColliderBox[] = [
  { minX: -27.2, maxX: -21.8, minZ: -23.2, maxZ: -18.8 },
  { minX: 23.2, maxX: 27.6, minZ: -23.0, maxZ: -18.5 },
  { minX: 26.8, maxX: 30.2, minZ: 19.5, maxZ: 23.0 },
  { minX: -2.4, maxX: 2.4, minZ: -38.8, maxZ: -35.2 }
];

export function createInitialProps(): DynamicPropState[] {
  const props: DynamicPropState[] = [];
  const placements = [
    [-5, 6], [-4, 6.9], [-3.1, 6], [-4.5, 7.9],
    [5.5, 5], [6.5, 5.8], [5.8, 6.7],
    [-8, -10], [-7, -10.8], [-9, -11],
    [8, -9], [9.1, -9.8], [8.4, -11],
    [11, 2], [12.1, 2], [9.9, 2],
    [-10, 10], [-11, 10.9], [-9.2, 11.2],
    [2, -17], [-2, -17], [0, -18.2],
    [16, 13], [17.2, 14]
  ];
  placements.forEach(([px, pz], idx) => {
    props.push({
      x: px,
      y: 0.55,
      z: pz,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: idx * 0.4,
      rz: 0,
      vrx: 0,
      vry: 0,
      vrz: 0,
      halfSize: 0.55
    });
  });
  return props;
}

export function createInitialEnergyCores(): EnergyCoreState[] {
  const coords: [number, number, number][] = [
    [11, 3.2, 15.6],   // Airborne right off Ramp 1!
    [-11, 3.0, -7.2],  // Airborne right off Ramp 2!
    [-11, 1.3, -8],
    [11, 1.3, -8],
    [-22, 1.3, -10],
    [22, 1.3, -10],
    [24, 1.3, 11],
    [-20, 1.3, 11],
    [0, 1.3, -22],
    [0, 1.3, 16]
  ];
  return coords.map(([x, y, z], id) => ({ id, x, y, z, collected: false }));
}

export function getRampHeightAt(x: number, z: number): number {
  for (const r of WORLD_RAMPS) {
    const hw = r.width / 2;
    const hl = r.length / 2;
    if (x >= r.x - hw && x <= r.x + hw && z >= r.z - hl && z <= r.z + hl) {
      const progress =
        r.dirZ === 1
          ? (z - (r.z - hl)) / r.length
          : (r.z + hl - z) / r.length;
      return Math.max(0, Math.min(r.height, progress * r.height));
    }
  }
  return 0;
}
