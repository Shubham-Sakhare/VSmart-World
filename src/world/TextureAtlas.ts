import * as THREE from 'three';

export const ATLAS_COLS = 8;
export const ATLAS_ROWS = 8;
export const TILE_SIZE = 16;
export const ATLAS_WIDTH = ATLAS_COLS * TILE_SIZE;
export const ATLAS_HEIGHT = ATLAS_ROWS * TILE_SIZE;

function seededNoise(i: number, x: number, y: number): number {
  let n = Math.imul(i, 374761393) + Math.imul(x, 668265263) + Math.imul(y, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function clamp(v: number, min = 0, max = 255): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

function rgb(r: number, g: number, b: number, a = 1): string {
  return a >= 1 ? `rgb(${clamp(r)},${clamp(g)},${clamp(b)})` : `rgba(${clamp(r)},${clamp(g)},${clamp(b)},${a})`;
}

export interface AtlasBundle {
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
}

/**
 * Generates an original 8x8 tile (16x16px each) procedural pixel-art voxel texture atlas.
 * Zero external image assets or copyrighted textures.
 */
export function buildTextureAtlas(): AtlasBundle {
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_WIDTH;
  canvas.height = ATLAS_HEIGHT;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, ATLAS_WIDTH, ATLAS_HEIGHT);

  const px = (tile: number, x: number, y: number, color: string) => {
    const ox = (tile % ATLAS_COLS) * TILE_SIZE;
    const oy = Math.floor(tile / ATLAS_COLS) * TILE_SIZE;
    ctx.fillStyle = color;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  };

  const fillNoise = (tile: number, r: number, g: number, b: number, variance: number, a = 1) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const d = (seededNoise(tile, x, y) - 0.5) * 2 * variance;
        px(tile, x, y, rgb(r + d, g + d, b + d, a));
      }
    }
  };

  const fillSpeckle = (tile: number, r: number, g: number, b: number, threshold: number, sr: number, sg: number, sb: number, variance = 16) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const n = seededNoise(tile, x, y);
        const d = (seededNoise(tile + 99, x, y) - 0.5) * 2 * variance;
        if (n > threshold) {
          px(tile, x, y, rgb(sr + d * 0.5, sg + d * 0.5, sb + d * 0.5));
        } else {
          px(tile, x, y, rgb(r + d, g + d, b + d));
        }
      }
    }
  };

  const drawBorder = (tile: number, r: number, g: number, b: number, thickness = 1) => {
    for (let i = 0; i < 16; i++) {
      for (let t = 0; t < thickness; t++) {
        px(tile, i, t, rgb(r, g, b));
        px(tile, i, 15 - t, rgb(r, g, b));
        px(tile, t, i, rgb(r, g, b));
        px(tile, 15 - t, i, rgb(r, g, b));
      }
    }
  };

  const drawOreCluster = (tile: number, baseR: number, baseG: number, baseB: number, oreR: number, oreG: number, oreB: number, glintR?: number, glintG?: number, glintB?: number) => {
    fillNoise(tile, baseR, baseG, baseB, 14);
    const spots = [
      [3, 3], [4, 3], [3, 4], [4, 4],
      [10, 4], [11, 4], [11, 5],
      [6, 9], [7, 9], [6, 10], [7, 10], [8, 10],
      [11, 11], [12, 11], [12, 12],
      [2, 11], [3, 12],
    ];
    spots.forEach(([x, y], idx) => {
      const bright = idx % 3 === 0 ? 18 : 0;
      if (glintR !== undefined && idx % 5 === 0) {
        px(tile, x, y, rgb(glintR, glintG!, glintB!));
      } else {
        px(tile, x, y, rgb(oreR + bright, oreG + bright, oreB + bright));
      }
    });
  };

  // 1: Bedrock
  fillSpeckle(1, 38, 42, 50, 0.55, 62, 68, 78, 16);
  // 2: Grass Top
  fillSpeckle(2, 74, 162, 82, 0.72, 98, 188, 92, 16);
  // 3: Grass Side
  fillNoise(3, 124, 86, 55, 13);
  for (let x = 0; x < 16; x++) {
    const drip = 3 + Math.floor(seededNoise(303, x, 0) * 3.5);
    for (let y = 0; y < drip; y++) {
      const d = (seededNoise(304, x, y) - 0.5) * 24;
      px(3, x, y, rgb(74 + d, 164 + d, 84 + d));
    }
    px(3, x, drip, rgb(56, 122, 64));
  }
  // 4: Dirt
  fillSpeckle(4, 124, 86, 55, 0.82, 98, 67, 42, 15);
  // 5: Stone
  fillSpeckle(5, 126, 134, 145, 0.78, 108, 115, 126, 14);
  // 6: Cobblestone
  fillNoise(6, 104, 112, 122, 18);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (y % 4 === 0 || (x + Math.floor(y / 4) * 3) % 5 === 0) {
        px(6, x, y, rgb(72, 78, 86));
      } else if (y % 4 === 1) {
        const d = (seededNoise(6, x, y) - 0.5) * 14;
        px(6, x, y, rgb(132 + d, 140 + d, 150 + d));
      }
    }
  }
  // 7: Sand
  fillSpeckle(7, 224, 199, 134, 0.78, 240, 220, 158, 12);
  // 8: Gravel
  fillSpeckle(8, 138, 134, 130, 0.62, 112, 108, 104, 22);
  // 9: Snow
  fillSpeckle(9, 236, 244, 250, 0.75, 214, 228, 240, 8);
  // 10: Clay
  fillNoise(10, 152, 166, 184, 11);
  // 11: Water
  fillSpeckle(11, 42, 158, 196, 0.72, 82, 196, 224, 14);
  for (let x = 0; x < 16; x++) {
    px(11, x, 3 + Math.floor(Math.sin(x * 0.8) * 1.2), rgb(135, 224, 242, 0.85));
    px(11, x, 11 + Math.floor(Math.cos(x * 0.7) * 1.2), rgb(120, 212, 236, 0.75));
  }
  // 12: Cedar Log Top
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const dist = Math.hypot(x - 7.5, y - 7.5);
      if (dist > 6.6) px(12, x, y, rgb(102, 70, 44));
      else if (Math.floor(dist) % 2 === 0) px(12, x, y, rgb(188, 146, 98));
      else px(12, x, y, rgb(156, 114, 72));
    }
  }
  // 13: Cedar Log Side
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const stripe = (x % 3 === 0 ? -14 : 6) + (seededNoise(13, x, y) - 0.5) * 16;
      px(13, x, y, rgb(112 + stripe, 78 + stripe * 0.8, 50 + stripe * 0.6));
    }
  }
  // 14: Leaves (perforated organic alpha)
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const n = seededNoise(14, x, y);
      if (n < 0.16) continue;
      const shade = n > 0.72 ? 22 : n < 0.36 ? -18 : 0;
      px(14, x, y, rgb(58 + shade, 144 + shade, 72 + shade));
    }
  }
  // 15: Pine Log Top
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const dist = Math.hypot(x - 7.5, y - 7.5);
      if (dist > 6.6) px(15, x, y, rgb(70, 48, 32));
      else if (Math.floor(dist) % 2 === 0) px(15, x, y, rgb(146, 108, 72));
      else px(15, x, y, rgb(116, 84, 54));
    }
  }
  // 16: Pine Log Side
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const stripe = (x % 4 === 0 ? -12 : 4) + (seededNoise(16, x, y) - 0.5) * 14;
      px(16, x, y, rgb(78 + stripe, 52 + stripe * 0.8, 36 + stripe * 0.6));
    }
  }
  // 17: Pine Leaves
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const n = seededNoise(17, x, y);
      if (n < 0.14) continue;
      const shade = n > 0.72 ? 18 : n < 0.36 ? -14 : 0;
      px(17, x, y, rgb(42 + shade, 96 + shade, 78 + shade));
    }
  }
  // 18: Cactus Top
  fillNoise(18, 74, 138, 66, 12);
  drawBorder(18, 52, 104, 48, 1);
  // 19: Cactus Side
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const rib = x % 4 === 0 ? -18 : 6;
      const d = (seededNoise(19, x, y) - 0.5) * 10;
      px(19, x, y, rgb(78 + rib + d, 144 + rib + d, 70 + rib + d));
      if (x % 4 === 2 && y % 5 === 2) px(19, x, y, rgb(214, 224, 180));
    }
  }
  // 20: Ice
  fillSpeckle(20, 142, 214, 236, 0.78, 212, 242, 252, 10);
  for (let i = 0; i < 12; i++) px(20, i + 2, 14 - i, rgb(235, 250, 255, 0.9));
  // 21: Planks
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const seam = y % 4 === 0 || (x === 8 && Math.floor(y / 4) % 2 === 0) || (x === 2 && Math.floor(y / 4) % 2 === 1);
      const grain = (seededNoise(21, x, y) - 0.5) * 14 + (y % 4 === 1 ? 10 : 0);
      if (seam) px(21, x, y, rgb(124, 88, 52));
      else px(21, x, y, rgb(184 + grain, 134 + grain * 0.8, 82 + grain * 0.6));
    }
  }
  // 22: Bricks
  for (let y = 0; y < 16; y++) {
    const row = Math.floor(y / 4);
    for (let x = 0; x < 16; x++) {
      const off = (row % 2) * 4;
      const mortar = y % 4 === 0 || (x + off) % 8 === 0;
      const d = (seededNoise(22, x, y) - 0.5) * 18;
      if (mortar) px(22, x, y, rgb(206, 198, 186));
      else px(22, x, y, rgb(176 + d, 88 + d * 0.6, 66 + d * 0.5));
    }
  }
  // 23: Glass
  fillNoise(23, 196, 234, 244, 6, 0.28);
  drawBorder(23, 214, 242, 248, 1);
  for (let i = 2; i < 6; i++) {
    px(23, i, 7 - i, rgb(245, 255, 255, 0.85));
    px(23, i + 7, 15 - i, rgb(245, 255, 255, 0.6));
  }
  // 24-28: Concrete variants (White, Slate, Teal, Amber, Coral)
  const concretes: Array<[number, number, number, number]> = [
    [24, 234, 236, 232],
    [25, 62, 74, 88],
    [26, 40, 148, 144],
    [27, 218, 156, 56],
    [28, 214, 100, 80],
  ];
  for (const [id, r, g, b] of concretes) {
    fillNoise(id, r, g, b, 6);
    drawBorder(id, r - 18, g - 18, b - 18, 1);
  }
  // 29: Studio Tiles
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const check = ((Math.floor(x / 8) + Math.floor(y / 8)) % 2) === 0;
      const border = x % 8 === 0 || y % 8 === 0;
      const d = (seededNoise(29, x, y) - 0.5) * 8;
      if (border) px(29, x, y, rgb(146, 156, 166));
      else if (check) px(29, x, y, rgb(224 + d, 232 + d, 236 + d));
      else px(29, x, y, rgb(186 + d, 198 + d, 206 + d));
    }
  }
  // 30: Sandstone Top
  fillNoise(30, 216, 186, 126, 11);
  // 31: Sandstone Side
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const band = y < 4 ? 14 : y === 4 ? -18 : (y > 11 ? -10 : 0);
      const d = (seededNoise(31, x, y) - 0.5) * 10;
      px(31, x, y, rgb(212 + band + d, 180 + band + d, 120 + band + d));
    }
  }
  // 32: Moss Stone (Ancient Ruin)
  fillSpeckle(32, 102, 112, 108, 0.68, 72, 122, 82, 16);
  for (let y = 0; y < 16; y += 8) for (let x = 0; x < 16; x++) px(32, x, y, rgb(64, 72, 68));
  // 33: Decor Carved Sunburst
  fillNoise(33, 214, 184, 122, 8);
  drawBorder(33, 152, 120, 68, 2);
  for (let y = 5; y <= 10; y++) {
    for (let x = 5; x <= 10; x++) {
      const dist = Math.hypot(x - 7.5, y - 7.5);
      px(33, x, y, dist < 2.2 ? rgb(246, 214, 112) : rgb(56, 178, 176));
    }
  }
  // 34-39: Ores
  drawOreCluster(34, 124, 132, 142, 32, 34, 40);
  drawOreCluster(35, 124, 132, 142, 198, 160, 132, 232, 200, 176);
  drawOreCluster(36, 124, 132, 142, 212, 124, 78, 102, 192, 166);
  drawOreCluster(37, 124, 132, 142, 234, 188, 56, 255, 238, 138);
  drawOreCluster(38, 112, 122, 136, 52, 206, 232, 198, 252, 255);
  drawOreCluster(39, 98, 106, 126, 60, 240, 192, 216, 255, 242);
  // 40: Star Crystal Block
  fillSpeckle(40, 56, 224, 194, 0.72, 168, 255, 236, 18);
  drawBorder(40, 210, 255, 244, 1);
  // 41: Torch icon texture
  for (let y = 5; y < 16; y++) {
    px(41, 7, y, rgb(120, 82, 46));
    px(41, 8, y, rgb(148, 102, 58));
  }
  for (let y = 2; y <= 6; y++) {
    for (let x = 6; x <= 9; x++) {
      if (y === 2 && (x === 6 || x === 9)) continue;
      px(41, x, y, y <= 3 ? rgb(255, 244, 152) : rgb(255, 162, 46));
    }
  }
  // 42: Chest Top
  fillNoise(42, 156, 106, 56, 10);
  drawBorder(42, 92, 60, 32, 2);
  // 43: Chest Front
  fillNoise(43, 156, 106, 56, 10);
  drawBorder(43, 86, 56, 30, 1);
  for (let x = 1; x < 15; x++) px(43, x, 6, rgb(70, 46, 24));
  for (let y = 5; y <= 8; y++) for (let x = 6; x <= 9; x++) px(43, x, y, rgb(232, 192, 76));
  // 44: Crafting Table Top
  fillNoise(44, 174, 120, 66, 10);
  drawBorder(44, 108, 72, 38, 1);
  for (let i = 1; i < 15; i++) {
    px(44, i, 5, rgb(92, 62, 34));
    px(44, i, 10, rgb(92, 62, 34));
    px(44, 5, i, rgb(92, 62, 34));
    px(44, 10, i, rgb(92, 62, 34));
  }
  // 45: Crafting Table Side
  fillNoise(45, 166, 114, 62, 12);
  for (let x = 0; x < 16; x++) {
    px(45, x, 0, rgb(104, 68, 36));
    px(45, x, 1, rgb(104, 68, 36));
    px(45, x, 15, rgb(104, 68, 36));
  }
  for (let y = 4; y < 12; y++) {
    px(45, 4, y, rgb(196, 206, 214));
    px(45, 11, y, rgb(196, 206, 214));
  }
  px(45, 5, 4, rgb(196, 206, 214));
  px(45, 10, 4, rgb(196, 206, 214));
  // 46: Furnace Top/Side
  fillSpeckle(46, 112, 118, 124, 0.72, 88, 92, 100, 12);
  drawBorder(46, 76, 80, 88, 1);
  // 47: Furnace Front
  fillNoise(47, 112, 118, 124, 12);
  drawBorder(47, 72, 76, 84, 1);
  for (let y = 7; y <= 13; y++) {
    for (let x = 4; x <= 11; x++) {
      if (y === 7 && (x === 4 || x === 11)) continue;
      px(47, x, y, y >= 11 ? rgb(255, 152, 52) : rgb(34, 32, 36));
    }
  }
  // 48: Door
  fillNoise(48, 144, 94, 52, 10);
  drawBorder(48, 86, 56, 30, 1);
  for (let y = 2; y <= 6; y++) for (let x = 4; x <= 11; x++) px(48, x, y, rgb(186, 224, 236, 0.7));
  px(48, 12, 9, rgb(232, 198, 94));
  px(48, 12, 10, rgb(232, 198, 94));
  // 49: Window
  fillNoise(49, 178, 222, 234, 6, 0.4);
  drawBorder(49, 134, 94, 58, 2);
  for (let i = 2; i < 14; i++) {
    px(49, 7, i, rgb(134, 94, 58));
    px(49, i, 7, rgb(134, 94, 58));
  }
  // 50: Ladder
  for (let y = 0; y < 16; y++) {
    px(50, 2, y, rgb(156, 112, 66));
    px(50, 3, y, rgb(130, 92, 52));
    px(50, 12, y, rgb(156, 112, 66));
    px(50, 13, y, rgb(130, 92, 52));
    if (y % 4 === 2) {
      for (let x = 3; x <= 12; x++) px(50, x, y, rgb(182, 134, 82));
    }
  }
  // 51: Switch OFF
  fillNoise(51, 90, 100, 112, 8);
  drawBorder(51, 56, 62, 72, 1);
  for (let y = 4; y <= 11; y++) for (let x = 5; x <= 10; x++) px(51, x, y, y < 8 ? rgb(192, 86, 76) : rgb(52, 58, 66));
  // 52: Switch ON
  fillNoise(52, 90, 100, 112, 8);
  drawBorder(52, 46, 198, 152, 1);
  for (let y = 4; y <= 11; y++) for (let x = 5; x <= 10; x++) px(52, x, y, y >= 8 ? rgb(56, 232, 174) : rgb(52, 58, 66));
  // 53: Lamp OFF
  fillNoise(53, 128, 120, 106, 8);
  drawBorder(53, 66, 60, 52, 2);
  // 54: Lamp ON
  fillNoise(54, 255, 228, 154, 12);
  for (let y = 4; y <= 11; y++) for (let x = 4; x <= 11; x++) px(54, x, y, rgb(255, 248, 212));
  drawBorder(54, 218, 156, 56, 1);
  // 55: Gold Flower
  for (let y = 8; y < 16; y++) px(55, 7, y, rgb(66, 146, 62));
  px(55, 8, 12, rgb(76, 162, 70));
  for (let y = 4; y <= 8; y++) for (let x = 5; x <= 9; x++) {
    const d = Math.hypot(x - 7, y - 6);
    if (d < 1.2) px(55, x, y, rgb(255, 244, 176));
    else if (d < 2.3) px(55, x, y, rgb(246, 192, 46));
  }
  // 56: Teal Flower
  for (let y = 8; y < 16; y++) px(56, 7, y, rgb(56, 142, 78));
  for (let y = 4; y <= 8; y++) for (let x = 5; x <= 9; x++) {
    const d = Math.hypot(x - 7, y - 6);
    if (d < 1.2) px(56, x, y, rgb(224, 255, 255));
    else if (d < 2.3) px(56, x, y, rgb(56, 202, 214));
  }
  // 57: Tall Grass
  for (let b = 0; b < 5; b++) {
    const bx = 2 + b * 3;
    const h = 5 + Math.floor(seededNoise(57, bx, 0) * 6);
    for (let y = 15; y > 15 - h; y--) {
      const sway = y < 10 ? 1 : 0;
      px(57, bx + sway, y, rgb(72 + b * 6, 166 + (15 - y) * 3, 72));
    }
  }
  // 58: Berry Shrub
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const n = seededNoise(58, x, y);
      if (n < 0.14) continue;
      if (n > 0.88) px(58, x, y, rgb(226, 62, 86));
      else px(58, x, y, rgb(54, 134 + (n * 30), 68));
    }
  }
  // 59: Bed Top
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (y < 5) px(59, x, y, rgb(238, 240, 242));
      else if (y === 5) px(59, x, y, rgb(226, 198, 128));
      else px(59, x, y, rgb(206 + (x % 4 === 0 ? -12 : 6), 86, 68));
    }
  }
  // 60: Bed Side
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (y < 6) px(60, x, y, rgb(202, 82, 66));
      else if (y < 12) px(60, x, y, rgb(162, 114, 66));
      else if (x < 3 || x > 12) px(60, x, y, rgb(120, 82, 46));
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;

  return { canvas, texture };
}

export function getTileUVs(tileIndex: number): [number, number, number, number] {
  const col = tileIndex % ATLAS_COLS;
  const row = Math.floor(tileIndex / ATLAS_COLS);
  const pad = 0.0018; // prevent bleeding across atlas borders
  const u0 = col / ATLAS_COLS + pad;
  const u1 = (col + 1) / ATLAS_COLS - pad;
  const v1 = 1 - row / ATLAS_ROWS - pad;
  const v0 = 1 - (row + 1) / ATLAS_ROWS + pad;
  return [u0, v0, u1, v1];
}
