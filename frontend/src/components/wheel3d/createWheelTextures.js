import * as THREE from 'three';
import { WHEEL_ORDER, getPocketColor } from '../../utils/americanRoulette';

export function loadOptionalTexture(url, fallbackCanvasFn, repeatX = 1, repeatY = 1) {
  const fallbackCanvas = fallbackCanvasFn();
  const texture = new THREE.CanvasTexture(fallbackCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    texture.image = img;
    texture.needsUpdate = true;
  };
  img.src = url;
  return texture;
}

export function createBurlWoodFallbackCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#5a1e08');
  grad.addColorStop(0.5, '#7a2b0d');
  grad.addColorStop(1, '#3f1204');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 180; i++) {
    const x = (Math.sin(i * 12.9898) * 0.5 + 0.5) * 512;
    const y = (Math.cos(i * 78.233) * 0.5 + 0.5) * 512;
    const r = 12 + (i % 26);
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(28, 7, 2, 0.30)' : 'rgba(165, 72, 28, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.55, (i % 6) * 0.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  return canvas;
}

export function createBurlWoodTexture(maxAnisotropy = 4) {
  const texture = new THREE.CanvasTexture(createBurlWoodFallbackCanvas());
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(6, 2);
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

/**
 * High-resolution 1024x1024 horizontal-grain walnut/mahogany casino tabletop veneer
 * with fine wood pores and subtle recessed pit ambient-occlusion shading.
 */
export function createTableDeckTexture(maxAnisotropy = 8) {
  const size = 1024;
  const cx = size / 2;
  const cy = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Rich dark walnut-mahogany base gradient
  const baseGrad = ctx.createRadialGradient(cx, cy, size * 0.22, cx, cy, size * 0.52);
  baseGrad.addColorStop(0, '#1e0b05');
  baseGrad.addColorStop(0.56, '#431d0e');
  baseGrad.addColorStop(0.84, '#36160a');
  baseGrad.addColorStop(1, '#1a0904');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // Horizontal bookmatched walnut veneer grain bands
  for (let y = 0; y < size; y += 2) {
    const wave = Math.sin(y * 0.034) * 0.5 + Math.cos(y * 0.086) * 0.5;
    const tone = wave > 0 ? 'rgba(130, 60, 26, 0.14)' : 'rgba(18, 6, 2, 0.22)';
    ctx.strokeStyle = tone;
    ctx.lineWidth = 1.1 + (y % 2) * 0.4;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(
      size * 0.3,
      y + Math.sin(y * 0.04) * 8,
      size * 0.7,
      y - Math.cos(y * 0.036) * 8,
      size,
      y + wave * 4
    );
    ctx.stroke();
  }

  // Fine natural wood pores & subtle satin sheen highlights
  for (let i = 0; i < 280; i++) {
    const px = ((Math.sin(i * 19.37) * 0.5 + 0.5) * size) | 0;
    const py = ((Math.cos(i * 47.13) * 0.5 + 0.5) * size) | 0;
    const len = 18 + (i % 48);
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(175, 92, 42, 0.08)' : 'rgba(10, 3, 1, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + len, py + ((i % 3) - 1));
    ctx.stroke();
  }

  // Soft overhead table spotlight + deep pit AO gradient
  const aoGrad = ctx.createRadialGradient(cx, cy, size * 0.28, cx, cy, size * 0.49);
  aoGrad.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
  aoGrad.addColorStop(0.18, 'rgba(0, 0, 0, 0.22)');
  aoGrad.addColorStop(0.55, 'rgba(255, 196, 130, 0.05)');
  aoGrad.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
  ctx.fillStyle = aoGrad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Rich lacquered cherry-mahogany 8-sector cone with golden-maple pinstripe inlays
 * (matching the deep glossy center cone in the close-up casino photo).
 */
export function createMahoganyConeTexture(maxAnisotropy = 8) {
  const size = 512;
  const cx = size / 2;
  const cy = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(cx, cy, 20, cx, cy, size * 0.5);
  grad.addColorStop(0, '#1e1614');
  grad.addColorStop(0.55, '#120f11');
  grad.addColorStop(0.9, '#0a0a0d');
  grad.addColorStop(1, '#050507');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle dark radial sheen rings
  for (let i = 0; i < 42; i++) {
    ctx.beginPath();
    ctx.arc(cx, cy, 30 + i * 5.2, 0, Math.PI * 2);
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(0, 0, 0, 0.22)' : 'rgba(255, 255, 255, 0.03)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // Subtle champagne hairline spokes matching luxury European/VIP cones
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * (size * 0.5), cy + Math.sin(a) * (size * 0.5));
    ctx.strokeStyle = 'rgba(212, 175, 95, 0.28)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Crisp 2048x2048 texture for the 38-pocket American Roulette rotor ring
 * with saturated crimson, jet black, and emerald pockets + bold high-contrast numerals.
 */
export function createPocketRingTexture(maxAnisotropy = 8) {
  const size = 2048;
  const cx = size / 2;
  const cy = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#07080b';
  ctx.fillRect(0, 0, size, size);

  const count = WHEEL_ORDER.length; // 38
  const segAngle = (Math.PI * 2) / count;

  const rInner = size * 0.24;
  const rMid = size * 0.355;
  const rOuter = size * 0.488;

  WHEEL_ORDER.forEach((pocket, idx) => {
    const centerA = -Math.PI / 2 + idx * segAngle;
    const startA = centerA - segAngle / 2;
    const endA = centerA + segAngle / 2;
    const color = getPocketColor(pocket);

    const outerColor =
      color === 'GREEN' ? '#17943e' : color === 'RED' ? '#c2231e' : '#111216';
    const wellColor =
      color === 'GREEN' ? '#12702f' : color === 'RED' ? '#961915' : '#08090c';

    ctx.beginPath();
    ctx.arc(cx, cy, rOuter, startA, endA);
    ctx.arc(cx, cy, rMid, endA, startA, true);
    ctx.closePath();
    ctx.fillStyle = outerColor;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, rMid, startA, endA);
    ctx.arc(cx, cy, rInner, endA, startA, true);
    ctx.closePath();
    ctx.fillStyle = wellColor;
    ctx.fill();

    ctx.strokeStyle = '#e5be66';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(startA) * rInner, cy + Math.sin(startA) * rInner);
    ctx.lineTo(cx + Math.cos(startA) * rOuter, cy + Math.sin(startA) * rOuter);
    ctx.stroke();

    ctx.save();
    const rText = size * 0.422;
    ctx.translate(cx + Math.cos(centerA) * rText, cy + Math.sin(centerA) * rText);
    ctx.rotate(centerA + Math.PI / 2);
    ctx.font = '800 76px "Inter", "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.strokeText(pocket, 0, 0);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(pocket, 0, 0);
    ctx.restore();
  });

  [rInner, rMid, rOuter].forEach((r, i) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = i === 1 ? '#d4a94e' : '#ebd083';
    ctx.lineWidth = i === 2 ? 14 : 9;
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}
