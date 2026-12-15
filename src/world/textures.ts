import * as THREE from 'three';

/**
 * Generates ultra-sharp 1024x1024 procedural textures with anisotropic filtering
 * so distant ground grids, district guide lanes, and 3D signage stay crisp at 4K/HiDPI.
 */
export function createGroundGridTexture(dark: boolean, maxAnisotropy = 8): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = dark ? '#060a12' : '#dce6f2';
  ctx.fillRect(0, 0, size, size);

  // Fine technical sub-grid
  ctx.strokeStyle = dark ? 'rgba(34, 211, 238, 0.065)' : 'rgba(2, 132, 199, 0.08)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= size; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Crisp major cell border
  ctx.strokeStyle = dark ? 'rgba(34, 211, 238, 0.22)' : 'rgba(2, 132, 199, 0.22)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, size - 3, size - 3);

  // Corner registration ticks
  ctx.fillStyle = dark ? 'rgba(245, 158, 11, 0.55)' : 'rgba(194, 94, 0, 0.55)';
  ctx.fillRect(0, 0, 18, 4);
  ctx.fillRect(0, 0, 4, 18);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(34, 34);
  tex.anisotropy = Math.min(16, maxAnisotropy);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSignTexture(
  code: string,
  title: string,
  subtitle: string,
  accentHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 1024, 384);
  grad.addColorStop(0, '#09101d');
  grad.addColorStop(1, '#0d1829');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 384);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, 1000, 360);

  ctx.fillStyle = accentHex;
  ctx.font = '700 34px "JetBrains Mono", monospace';
  ctx.fillText(code, 54, 88);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 72px "Syne", sans-serif';
  ctx.fillText(title, 54, 192);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 34px "DM Sans", sans-serif';
  ctx.fillText(subtitle, 54, 282);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
