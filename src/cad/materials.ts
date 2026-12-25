import * as THREE from 'three';

export type FinishId =
  | 'charcoal-pla'
  | 'graphite-cf'
  | 'slate-industrial'
  | 'white-pla'
  | 'yellow-black';

export interface FinishPreset {
  id: FinishId;
  label: string;
  shortLabel: string;
  color: number;
  lidColor?: number;
  roughness: number;
  metalness: number;
  bumpScale: number;
}

export const FINISH_PRESETS: FinishPreset[] = [
  {
    id: 'charcoal-pla',
    label: 'Matte Charcoal PLA',
    shortLabel: 'Charcoal',
    color: 0x1a1c20,
    roughness: 0.86,
    metalness: 0.04,
    bumpScale: 0.18,
  },
  {
    id: 'slate-industrial',
    label: 'Industrial CAD Grey',
    shortLabel: 'CAD',
    color: 0x5c636e,
    roughness: 0.58,
    metalness: 0.14,
    bumpScale: 0.1,
  },
  {
    id: 'graphite-cf',
    label: 'Carbon-Filled PA12',
    shortLabel: 'PA12',
    color: 0x111316,
    roughness: 0.92,
    metalness: 0.06,
    bumpScale: 0.24,
  },
  {
    id: 'white-pla',
    label: 'Matte White PLA',
    shortLabel: 'White',
    color: 0xe6e8ed,
    roughness: 0.84,
    metalness: 0.02,
    bumpScale: 0.16,
  },
  {
    id: 'yellow-black',
    label: 'Yellow & Black Industrial',
    shortLabel: 'Yellow/Blk',
    color: 0x17191d,
    lidColor: 0xf09c00,
    roughness: 0.56,
    metalness: 0.06,
    bumpScale: 0.14,
  },
];

/**
 * Generates a procedural tileable micro-grain + FDM layer-line bump texture
 * so matte charcoal PLA surfaces show authentic 3D-printed tactile micro-relief.
 */
export function createPlaMicroTexture(maxAnisotropy: number): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 256;

  // Bump map (linear grayscale data)
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Deterministic pseudo-random PRNG for reproducible texture
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const bImg = bCtx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    // Subtle horizontal FDM print layer banding
    const layerWave = Math.sin((y / size) * Math.PI * 64) * 10;
    for (let x = 0; x < size; x++) {
      const grain = (rand() - 0.5) * 26;
      const val = Math.max(0, Math.min(255, Math.round(128 + layerWave + grain)));
      const idx = (y * size + x) * 4;
      bImg.data[idx] = val;
      bImg.data[idx + 1] = val;
      bImg.data[idx + 2] = val;
      bImg.data[idx + 3] = 255;
    }
  }
  bCtx.putImageData(bImg, 0, 0);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(4, 4);
  bumpMap.anisotropy = maxAnisotropy;
  bumpMap.needsUpdate = true;

  // Roughness map (subtle micro-variation around 0.85)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const val = Math.max(185, Math.min(245, Math.round(215 + (rand() - 0.5) * 35)));
    const idx = i * 4;
    rImg.data[idx] = val;
    rImg.data[idx + 1] = val;
    rImg.data[idx + 2] = val;
    rImg.data[idx + 3] = 255;
  }
  rCtx.putImageData(rImg, 0, 0);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(4, 4);
  roughnessMap.anisotropy = maxAnisotropy;
  roughnessMap.needsUpdate = true;

  return { bumpMap, roughnessMap };
}

/**
 * Generates a crisp 1.3-inch 128x64 OLED display texture for the internal hardware preview.
 */
export function createOledScreenTexture(maxAnisotropy: number): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#05080f';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle pixel grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 0; x < 512; x += 8) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }

  // Crisp cyan-white monochrome OLED graphics
  ctx.fillStyle = '#7dd3fc';
  ctx.font = 'bold 24px monospace';
  ctx.fillText('NODE-PM04  VIBRATION', 24, 44);

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.strokeRect(22, 62, 468, 1);

  ctx.fillStyle = '#e0f2fe';
  ctx.font = 'bold 42px monospace';
  ctx.fillText('1.42 mm/s', 24, 122);

  ctx.fillStyle = '#7dd3fc';
  ctx.font = '22px monospace';
  ctx.fillText('TEMP  41.3 C    3.84V', 24, 174);

  // Mini FFT bar graph on right
  const bars = [18, 34, 58, 42, 76, 48, 28, 20, 14];
  ctx.fillStyle = '#38bdf8';
  bars.forEach((h, idx) => {
    ctx.fillRect(320 + idx * 18, 145 - h, 12, h);
  });

  // Footer battery / link bar
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(24, 206, 220, 18);
  ctx.strokeStyle = '#7dd3fc';
  ctx.strokeRect(24, 206, 260, 18);
  ctx.font = '20px monospace';
  ctx.fillText('86%  WiFi-OK', 302, 222);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a 400-pin solderless breadboard top perforation pattern texture (30 cols + power rails).
 */
export function createBreadboardTexture(maxAnisotropy: number): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#edeff3';
  ctx.fillRect(0, 0, 768, 512);

  // Red (+) and Blue (-) power rail lines
  const drawRail = (yBase: number) => {
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(28, yBase - 12);
    ctx.lineTo(740, yBase - 12);
    ctx.stroke();

    ctx.strokeStyle = '#2563eb';
    ctx.beginPath();
    ctx.moveTo(28, yBase + 40);
    ctx.lineTo(740, yBase + 40);
    ctx.stroke();

    ctx.fillStyle = '#1f2329';
    for (let g = 0; g < 5; g++) {
      for (let p = 0; p < 5; p++) {
        const x = 58 + g * 138 + p * 21;
        ctx.fillRect(x - 4, yBase + 2, 8, 8);
        ctx.fillRect(x - 4, yBase + 20, 8, 8);
      }
    }
  };

  drawRail(36);
  drawRail(436);

  // Center DIP channel
  ctx.fillStyle = '#d4d9e2';
  ctx.fillRect(0, 240, 768, 32);

  // 30 columns x 10 main rows (A-E top, F-J bottom)
  ctx.fillStyle = '#1f2329';
  for (let col = 0; col < 30; col++) {
    const cx = 36 + col * 24;
    for (let row = 0; row < 5; row++) {
      const cyTop = 104 + row * 26;
      const cyBot = 296 + row * 26;
      ctx.fillRect(cx - 4, cyTop - 4, 8, 8);
      ctx.fillRect(cx - 4, cyBot - 4, 8, 8);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a radial soft contact shadow texture for grounding the enclosure.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.14,
    size / 2,
    size / 2,
    size * 0.5
  );
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.65, 'rgba(0, 0, 0, 0.25)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a crisp GY-291 ADXL345 3-axis digital accelerometer PCB silkscreen texture.
 */
export function createAdxl345SilkscreenTexture(maxAnisotropy: number): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Royal blue GY-291 solder mask
  ctx.fillStyle = '#154488';
  ctx.fillRect(0, 0, 512, 384);

  // White silkscreen border
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.88)';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, 488, 360);

  // Module header text
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px monospace';
  ctx.fillText('ADXL345', 34, 62);
  ctx.font = 'bold 20px monospace';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText('GY-291 3-AXIS', 34, 92);

  // X / Y / Z Axis orientation triad on right
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(355, 118);
  ctx.lineTo(435, 118); // +X
  ctx.moveTo(355, 118);
  ctx.lineTo(355, 42); // +Y
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('X', 446, 125);
  ctx.fillText('Y', 348, 34);
  ctx.beginPath();
  ctx.arc(355, 118, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillText('Z', 324, 138);

  // Copper/gold IC land pads in center
  ctx.fillStyle = '#eab308';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(204 + i * 22, 140, 12, 16);
    ctx.fillRect(204 + i * 22, 232, 12, 16);
  }

  // 8-pin bottom header silkscreen & gold pads
  const pins = ['GND', 'VCC', 'CS', 'INT1', 'INT2', 'SDO', 'SDA', 'SCL'];
  ctx.font = 'bold 16px monospace';
  pins.forEach((label, idx) => {
    const px = 42 + idx * 56;
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(px + 12, 340, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(px + 12, 340, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.fillText(label, px - 2, 314);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a crisp YHDC SCT-013-000 (100A / 50mA) split-core current transformer label texture.
 */
export function createSct013LabelTexture(maxAnisotropy: number): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 492, 236);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 54px monospace';
  ctx.fillText('SCT-013-000', 28, 92);

  ctx.fillStyle = '#7dd3fc';
  ctx.font = 'bold 34px monospace';
  ctx.fillText('100A / 50mA  CT', 28, 152);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '24px monospace';
  ctx.fillText('YHDC SPLIT-CORE', 28, 206);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

