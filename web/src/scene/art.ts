import * as THREE from 'three';

/** Draws on a canvas and returns it as a texture. */
export function painted(w: number, h: number, paint: (c: CanvasRenderingContext2D, w: number, h: number) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const PAINTS = ['#d7263d', '#f4b400', '#0f8a5f', '#1c5fb8', '#ee6c1a', '#d6458b'];

function rosette(c: CanvasRenderingContext2D, x: number, y: number, r: number, turn = 0) {
  for (let ring = 0; ring < 3; ring++) {
    const size = r * (1 - ring * 0.3);
    c.fillStyle = PAINTS[(ring * 2 + turn) % PAINTS.length];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + ring * 0.26;
      c.beginPath();
      c.ellipse(x + Math.cos(a) * size * 0.62, y + Math.sin(a) * size * 0.62, size * 0.38, size * 0.17, a, 0, 7);
      c.fill();
    }
  }
  c.fillStyle = '#fff6d8';
  c.beginPath();
  c.arc(x, y, r * 0.2, 0, 7);
  c.fill();
}

function border(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, step: number) {
  c.fillStyle = '#f4b400';
  c.fillRect(x, y, w, h);
  for (let i = 0; i < w / step; i++) {
    c.fillStyle = i % 2 ? '#d7263d' : '#1c5fb8';
    c.beginPath();
    c.moveTo(x + i * step, y + h);
    c.lineTo(x + (i + 0.5) * step, y);
    c.lineTo(x + (i + 1) * step, y + h);
    c.fill();
  }
}

/** The painted side of a truck: framed panels with flowers. */
export const truckSide = () =>
  painted(1024, 384, (c, w, h) => {
    c.fillStyle = '#7a1420';
    c.fillRect(0, 0, w, h);
    const n = 5;
    for (let i = 0; i < n; i++) {
      const x = (i * w) / n + 10;
      const pw = w / n - 20;
      c.fillStyle = ['#0f8a5f', '#1c5fb8', '#f4b400', '#1c5fb8', '#0f8a5f'][i];
      c.fillRect(x, 56, pw, h - 112);
      c.strokeStyle = '#fff6d8';
      c.lineWidth = 5;
      c.strokeRect(x + 9, 65, pw - 18, h - 130);
      rosette(c, x + pw / 2, h / 2, pw * 0.36, i);
    }
    border(c, 0, 0, w, 44, 32);
    border(c, 0, h - 44, w, 44, 32);
  });

/** The tail of a truck, with the words drivers paint most: "a mother's prayer". */
export const truckBack = () =>
  painted(512, 512, (c, w, h) => {
    c.fillStyle = '#0f6b4c';
    c.fillRect(0, 0, w, h);
    border(c, 0, 0, w, 40, 32);
    border(c, 0, h - 40, w, 40, 32);
    c.fillStyle = '#fff6d8';
    c.fillRect(56, 56, w - 112, 104);
    c.fillStyle = '#a3142a';
    c.font = '64px "Noto Nastaliq Urdu", "Noto Naskh Arabic", serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.direction = 'rtl';
    c.fillText('ماں کی دعا', w / 2, 102);
    rosette(c, w / 2, 316, 130, 1);
    for (const x of [66, w - 66]) for (const y of [220, 410]) rosette(c, x, y, 44, 3);
  });

export const busSide = () =>
  painted(1024, 256, (c, w, h) => {
    c.fillStyle = '#f3f5f4';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#1d5fa8';
    c.beginPath();
    c.moveTo(0, h);
    c.lineTo(0, 190);
    c.bezierCurveTo(300, 120, 640, 250, w, 150);
    c.lineTo(w, h);
    c.fill();
    c.strokeStyle = '#e8a200';
    c.lineWidth = 10;
    c.beginPath();
    c.moveTo(0, 180);
    c.bezierCurveTo(300, 110, 640, 240, w, 140);
    c.stroke();
    c.fillStyle = '#1b2529';
    c.fillRect(24, 28, w - 48, 84);
    c.fillStyle = '#f3f5f4';
    for (let i = 1; i < 8; i++) c.fillRect((i * w) / 8 - 4, 28, 8, 84);
  });

/** Soft round light, for lamps at night. */
export const glow = () =>
  painted(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
