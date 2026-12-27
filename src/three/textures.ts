import * as THREE from 'three';
import type { MachineKind } from './contract';

function canvas2d(width: number, height: number): { canvas: HTMLCanvasElement; g: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('2D canvas is not available');
  return { canvas, g };
}

function finalize(canvas: HTMLCanvasElement, anisotropy = 4): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  return texture;
}

/** Deterministic PRNG so the oak grain looks the same on every load. */
function makeRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function makeWoodTexture(): THREE.CanvasTexture {
  const { canvas, g } = canvas2d(512, 512);
  const rnd = makeRng(1943);

  const base = g.createLinearGradient(0, 0, 512, 0);
  base.addColorStop(0, '#8a5a2c');
  base.addColorStop(0.5, '#a06b38');
  base.addColorStop(1, '#845326');
  g.fillStyle = base;
  g.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 230; i += 1) {
    const x = rnd() * 512;
    const amp = 2 + rnd() * 10;
    const freq = 0.008 + rnd() * 0.02;
    const phase = rnd() * Math.PI * 2;
    g.beginPath();
    for (let y = -8; y <= 520; y += 8) {
      const xx = x + Math.sin(y * freq + phase) * amp + Math.sin(y * 0.004 + i) * 5;
      if (y === -8) g.moveTo(xx, y);
      else g.lineTo(xx, y);
    }
    g.strokeStyle =
      rnd() > 0.45
        ? `rgba(64, 36, 14, ${(0.07 + rnd() * 0.15).toFixed(3)})`
        : `rgba(222, 176, 112, ${(0.04 + rnd() * 0.1).toFixed(3)})`;
    g.lineWidth = 0.6 + rnd() * 1.8;
    g.stroke();
  }

  for (let k = 0; k < 3; k += 1) {
    const kx = 70 + rnd() * 370;
    const ky = 70 + rnd() * 370;
    g.strokeStyle = 'rgba(58, 32, 11, 0.2)';
    g.lineWidth = 1.1;
    for (let r = 4; r < 26; r += 5) {
      g.beginPath();
      g.ellipse(kx, ky, r * 0.55, r * 2, 0.08, 0, Math.PI * 2);
      g.stroke();
    }
  }

  const texture = finalize(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

const ATLAS_CELL = 64;
const ATLAS_COLS = 13;

/** White A-Z atlas on transparent background, 13 columns x 2 rows. */
export function makeLetterAtlas(): THREE.CanvasTexture {
  const { canvas, g } = canvas2d(ATLAS_COLS * ATLAS_CELL, 2 * ATLAS_CELL);
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = '#ffffff';
  g.font = '700 46px Georgia, "Times New Roman", serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let i = 0; i < 26; i += 1) {
    const col = i % ATLAS_COLS;
    const row = Math.floor(i / ATLAS_COLS);
    g.fillText(String.fromCharCode(65 + i), col * ATLAS_CELL + ATLAS_CELL / 2, row * ATLAS_CELL + ATLAS_CELL / 2 + 3);
  }
  const texture = finalize(canvas);
  return texture;
}

/** Plane with UVs cropped to one letter of the atlas. */
export function letterPlaneGeometry(letter: string): THREE.PlaneGeometry {
  const index = letter.charCodeAt(0) - 65;
  const geometry = new THREE.PlaneGeometry(1, 1);
  const col = index % ATLAS_COLS;
  const row = Math.floor(index / ATLAS_COLS);
  const u0 = col / ATLAS_COLS;
  const u1 = (col + 1) / ATLAS_COLS;
  const vTop = 1 - row * 0.5;
  const vBottom = 1 - (row + 1) * 0.5;
  const uv = geometry.attributes.uv as THREE.BufferAttribute;
  uv.setXY(0, u0, vTop);
  uv.setXY(1, u1, vTop);
  uv.setXY(2, u0, vBottom);
  uv.setXY(3, u1, vBottom);
  uv.needsUpdate = true;
  return geometry;
}

export const ROTOR_STRIP_ROWS = 26;

/**
 * Vertical strip with the 26 letters stacked top to bottom. Each rotor window
 * owns a clone of this texture and shows one slice via offset.y.
 */
export function makeRotorStripTexture(): THREE.CanvasTexture {
  const cell = 128;
  const { canvas, g } = canvas2d(cell, cell * ROTOR_STRIP_ROWS);
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = '#ffffff';
  g.font = '600 84px Georgia, "Times New Roman", serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let i = 0; i < ROTOR_STRIP_ROWS; i += 1) {
    g.fillText(String.fromCharCode(65 + i), cell / 2, i * cell + cell / 2 + 5);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 1 / ROTOR_STRIP_ROWS);
  texture.offset.set(0, 0);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.anisotropy = 4;
  return texture;
}

const CAT_HEAD = new Path2D(
  'M12.5 22.5 10.5 10l10 5.4a15 15 0 0 1 7 0L37.5 10l-2 12.5a13.5 13.5 0 1 1-23 0Z',
);
const CAT_NOSE = new Path2D('M24 29.5 22.3 31.6h3.4L24 29.5Z');
const CAT_WHISKERS = new Path2D('M6.5 27.5 12 28.6M6.8 32.5 12 31M41.5 27.5 36 28.6M41.2 32.5 36 31');

/** Brass plaque with the cat mark and model name. */
export function makePlaqueTexture(kind: MachineKind): THREE.CanvasTexture {
  const { canvas, g } = canvas2d(1024, 320);

  const brass = g.createLinearGradient(0, 0, 0, 320);
  brass.addColorStop(0, '#d9b165');
  brass.addColorStop(0.42, '#b3873f');
  brass.addColorStop(0.62, '#c79b52');
  brass.addColorStop(1, '#8f6729');
  g.fillStyle = brass;
  g.fillRect(0, 0, 1024, 320);

  const sheen = g.createLinearGradient(0, 0, 1024, 320);
  sheen.addColorStop(0, 'rgba(255,255,255,0.32)');
  sheen.addColorStop(0.4, 'rgba(255,255,255,0.02)');
  sheen.addColorStop(0.7, 'rgba(255,255,255,0.16)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.12)');
  g.fillStyle = sheen;
  g.fillRect(0, 0, 1024, 320);

  g.strokeStyle = '#3a2409';
  g.lineWidth = 7;
  g.strokeRect(16, 16, 992, 288);
  g.lineWidth = 2;
  g.strokeRect(28, 28, 968, 264);

  // Corner screws.
  for (const [sx, sy] of [
    [48, 48],
    [976, 48],
    [48, 272],
    [976, 272],
  ] as const) {
    g.beginPath();
    g.arc(sx, sy, 10, 0, Math.PI * 2);
    g.fillStyle = '#6f4c1d';
    g.fill();
    g.strokeStyle = '#e2bd77';
    g.lineWidth = 2;
    g.stroke();
    g.beginPath();
    g.moveTo(sx - 6, sy);
    g.lineTo(sx + 6, sy);
    g.stroke();
  }

  // Cat mark.
  g.save();
  g.translate(84, 58);
  g.scale(4.15, 4.15);
  g.fillStyle = '#2b1a08';
  g.fill(CAT_HEAD);
  g.fill(CAT_NOSE);
  for (const [ex, ey] of [
    [18.6, 26],
    [29.4, 26],
  ] as const) {
    g.beginPath();
    g.arc(ex, ey, 2.3, 0, Math.PI * 2);
    g.fillStyle = '#f0cf8d';
    g.fill();
  }
  g.strokeStyle = '#2b1a08';
  g.lineWidth = 1.8;
  g.stroke(CAT_WHISKERS);
  g.restore();

  g.fillStyle = '#2b1a08';
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  g.font = '700 82px Georgia, "Times New Roman", serif';
  g.fillText('ENIGMA MEOW', 318, 158);

  g.font = '700 30px Georgia, "Times New Roman", serif';
  const subtitle = kind === 'M4' ? 'KRIEGSMARINE · M4' : 'ENIGMA I · M3';
  const spaced = [...subtitle].join('\u2009');
  g.fillStyle = '#3b260c';
  g.fillText(spaced, 322, 232);

  g.font = 'italic 22px Georgia, "Times New Roman", serif';
  g.fillStyle = 'rgba(59, 38, 12, 0.72)';
  g.fillText('Chiffriermaschine', 324, 274);

  return finalize(canvas);
}

export function makeGlowTexture(): THREE.CanvasTexture {
  const { canvas, g } = canvas2d(128, 128);
  const grad = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255, 228, 170, 1)');
  grad.addColorStop(0.28, 'rgba(255, 196, 104, 0.6)');
  grad.addColorStop(1, 'rgba(255, 170, 60, 0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return finalize(canvas, 1);
}

export function makeShadowTexture(): THREE.CanvasTexture {
  const { canvas, g } = canvas2d(256, 256);
  const grad = g.createRadialGradient(128, 128, 12, 128, 128, 126);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.32)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  return finalize(canvas, 1);
}
