import type { ProjectItem } from '../data/portfolio';

export type DistrictId =
  | 'spawn'
  | 'sagitec'
  | 'power-pulse'
  | 'robocon'
  | 'anpr-gate'
  | 'resumes';

export interface WorldDistrict {
  id: DistrictId;
  code: string;
  label: string;
  subtitle: string;
  x: number;
  z: number;
  radius: number;
  colorHex: number;
  projectIds?: string[];
  actionType: 'welcome' | 'project' | 'simulator' | 'resumes';
}

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface RampVolume {
  x: number;
  z: number;
  width: number;
  length: number;
  height: number;
  dirZ: 1 | -1;
}

export interface DynamicPropState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  halfSize: number;
}

export interface EnergyCoreState {
  id: number;
  x: number;
  y: number;
  z: number;
  collected: boolean;
}

export interface DistrictHUDProps {
  district: WorldDistrict;
  projects: ProjectItem[];
}
