import * as THREE from 'three';

let cachedStone: THREE.CanvasTexture | null = null;
let cachedBark: THREE.CanvasTexture | null = null;
let cachedGround: THREE.CanvasTexture | null = null;

function createCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable for procedural textures.');
  }
  return [canvas, ctx];
}

export function getStoneTexture(): THREE.CanvasTexture {
  if (cachedStone) return cachedStone;
  const size = 256;
  const [canvas, ctx] = createCanvas(size);

  ctx.fillStyle = '#dcdcdc';
  ctx.fillRect(0, 0, size, size);

  // Subtle mineral speckle
  for (let i = 0; i < 1800; i++) {
    const x = (i * 73) % size;
    const y = (i * 137) % size;
    const v = 195 + ((i * 29) % 45);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Ashlar masonry courses
  ctx.strokeStyle = 'rgba(70, 75, 85, 0.35)';
  ctx.lineWidth = 1.5;
  const rows = 8;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();

    const offset = (r % 2) * 32;
    for (let x = offset; x < size; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + rowH);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData.shared = true;
  cachedStone = tex;
  return tex;
}

export function getBarkTexture(): THREE.CanvasTexture {
  if (cachedBark) return cachedBark;
  const size = 256;
  const [canvas, ctx] = createCanvas(size);

  ctx.fillStyle = '#d4d4d4';
  ctx.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x += 4) {
    const shade = 170 + ((x * 37) % 60);
    ctx.fillStyle = `rgba(${shade},${shade},${shade},0.45)`;
    ctx.fillRect(x, 0, 2, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData.shared = true;
  cachedBark = tex;
  return tex;
}

export function getGroundTexture(): THREE.CanvasTexture {
  if (cachedGround) return cachedGround;
  const size = 256;
  const [canvas, ctx] = createCanvas(size);

  ctx.fillStyle = '#d8dcd6';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 2200; i++) {
    const x = (i * 97) % size;
    const y = (i * 53) % size;
    const v = 185 + ((i * 19) % 50);
    ctx.fillStyle = `rgba(${v},${v + 4},${v - 4},0.45)`;
    ctx.fillRect(x, y, 3, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData.shared = true;
  cachedGround = tex;
  return tex;
}
