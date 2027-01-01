import * as THREE from 'three';
import { CHUNK_HEIGHT, CHUNK_SIZE } from '../core/types';
import { getBlock, isLiquidBlock, isOpaqueBlock } from './BlockRegistry';
import { Chunk } from './Chunk';
import { getTileUVs } from './TextureAtlas';

export interface MeshedChunk {
  opaque: THREE.BufferGeometry | null;
  water: THREE.BufferGeometry | null;
  cutout: THREE.BufferGeometry | null;
}

interface FaceDef {
  dir: [number, number, number];
  corners: Array<[number, number, number]>;
  uvOrder: Array<[number, number]>; // [0|1, 0|1]
  shade: number;
  tileSlot: 0 | 1 | 2; // 0=top, 1=side, 2=bottom
}

const FACES: FaceDef[] = [
  // +Y (top)
  {
    dir: [0, 1, 0],
    corners: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]],
    uvOrder: [[0, 0], [1, 0], [1, 1], [0, 1]],
    shade: 1.0,
    tileSlot: 0,
  },
  // -Y (bottom)
  {
    dir: [0, -1, 0],
    corners: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]],
    uvOrder: [[0, 0], [1, 0], [1, 1], [0, 1]],
    shade: 0.56,
    tileSlot: 2,
  },
  // +X (east)
  {
    dir: [1, 0, 0],
    corners: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]],
    uvOrder: [[0, 0], [1, 0], [1, 1], [0, 1]],
    shade: 0.84,
    tileSlot: 1,
  },
  // -X (west)
  {
    dir: [-1, 0, 0],
    corners: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]],
    uvOrder: [[0, 0], [1, 0], [1, 1], [0, 1]],
    shade: 0.78,
    tileSlot: 1,
  },
  // +Z (south)
  {
    dir: [0, 0, 1],
    corners: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]],
    uvOrder: [[0, 0], [1, 0], [1, 1], [0, 1]],
    shade: 0.9,
    tileSlot: 1,
  },
  // -Z (north)
  {
    dir: [0, 0, -1],
    corners: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]],
    uvOrder: [[0, 0], [1, 0], [1, 1], [0, 1]],
    shade: 0.74,
    tileSlot: 1,
  },
];

interface MeshBuffers {
  pos: number[];
  norm: number[];
  uv: number[];
  col: number[];
  idx: number[];
}

function makeBuffers(): MeshBuffers {
  return { pos: [], norm: [], uv: [], col: [], idx: [] };
}

function finalizeBuffers(b: MeshBuffers): THREE.BufferGeometry | null {
  if (b.idx.length === 0) return null;
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(b.norm, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
  geom.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
  geom.setIndex(b.idx);
  geom.computeBoundingSphere();
  return geom;
}

function pushQuad(
  buf: MeshBuffers,
  p0: [number, number, number],
  p1: [number, number, number],
  p2: [number, number, number],
  p3: [number, number, number],
  normal: [number, number, number],
  tile: number,
  ao: [number, number, number, number],
  shade: number,
  tint = 1.0
): void {
  const base = buf.pos.length / 3;
  const [u0, v0, u1, v1] = getTileUVs(tile);
  buf.pos.push(...p0, ...p1, ...p2, ...p3);
  for (let i = 0; i < 4; i++) {
    buf.norm.push(normal[0], normal[1], normal[2]);
    const c = Math.min(1, ao[i] * shade * tint);
    buf.col.push(c, c, c);
  }
  buf.uv.push(u0, v0, u1, v0, u1, v1, u0, v1);

  // Flip quad diagonal to eliminate AO interpolation artifacts
  if (ao[0] + ao[2] > ao[1] + ao[3]) {
    buf.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  } else {
    buf.idx.push(base + 1, base + 2, base + 3, base + 1, base + 3, base);
  }
}

function pushBox(
  buf: MeshBuffers,
  x: number,
  y: number,
  z: number,
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  tiles: [number, number, number],
  tint = 1.0
): void {
  for (const f of FACES) {
    const c = f.corners.map(([cx, cy, cz]): [number, number, number] => [
      x + (cx === 0 ? x0 : x1),
      y + (cy === 0 ? y0 : y1),
      z + (cz === 0 ? z0 : z1),
    ]);
    pushQuad(buf, c[0], c[1], c[2], c[3], f.dir, tiles[f.tileSlot], [1, 1, 1, 1], f.shade, tint);
  }
}

export function buildChunkMesh(
  chunk: Chunk,
  getWorldBlock: (wx: number, y: number, wz: number) => number,
  aoEnabled = true
): MeshedChunk {
  const opaqueBuf = makeBuffers();
  const waterBuf = makeBuffers();
  const cutoutBuf = makeBuffers();

  const wxBase = chunk.cx * CHUNK_SIZE;
  const wzBase = chunk.cz * CHUNK_SIZE;

  const sampleAO = (wx: number, y: number, wz: number, dir: [number, number, number], corner: [number, number, number]): number => {
    if (!aoEnabled) return 1.0;
    const dx = dir[0];
    const dy = dir[1];
    const dz = dir[2];
    const sx = corner[0] === 0 ? -1 : 1;
    const sy = corner[1] === 0 ? -1 : 1;
    const sz = corner[2] === 0 ? -1 : 1;

    let s1 = 0;
    let s2 = 0;
    let c = 0;
    if (dy !== 0) {
      s1 = isOpaqueBlock(getWorldBlock(wx + sx, y + dy, wz)) ? 1 : 0;
      s2 = isOpaqueBlock(getWorldBlock(wx, y + dy, wz + sz)) ? 1 : 0;
      c = isOpaqueBlock(getWorldBlock(wx + sx, y + dy, wz + sz)) ? 1 : 0;
    } else if (dx !== 0) {
      s1 = isOpaqueBlock(getWorldBlock(wx + dx, y + sy, wz)) ? 1 : 0;
      s2 = isOpaqueBlock(getWorldBlock(wx + dx, y, wz + sz)) ? 1 : 0;
      c = isOpaqueBlock(getWorldBlock(wx + dx, y + sy, wz + sz)) ? 1 : 0;
    } else {
      s1 = isOpaqueBlock(getWorldBlock(wx + sx, y, wz + dz)) ? 1 : 0;
      s2 = isOpaqueBlock(getWorldBlock(wx, y + sy, wz + dz)) ? 1 : 0;
      c = isOpaqueBlock(getWorldBlock(wx + sx, y + sy, wz + dz)) ? 1 : 0;
    }
    const occ = s1 && s2 ? 3 : s1 + s2 + c;
    return [1.0, 0.82, 0.67, 0.52][occ];
  };

  for (let y = 0; y < CHUNK_HEIGHT; y++) {
    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const id = chunk.getBlock(lx, y, lz);
        if (id === 0) continue;

        const def = getBlock(id);
        const wx = wxBase + lx;
        const wz = wzBase + lz;
        const emissiveBoost = def.emissive ? 1.18 : 1.0;

        // Special compact shapes
        if (def.shape === 'torch') {
          pushBox(opaqueBuf, lx, y, lz, 0.42, 0, 0.42, 0.58, 0.62, 0.58, def.tiles, 1.15);
          continue;
        }
        if (def.shape === 'fence') {
          pushBox(opaqueBuf, lx, y, lz, 0.38, 0, 0.38, 0.62, 1.0, 0.62, def.tiles);
          pushBox(opaqueBuf, lx, y, lz, 0.05, 0.68, 0.44, 0.95, 0.84, 0.56, def.tiles);
          pushBox(opaqueBuf, lx, y, lz, 0.05, 0.32, 0.44, 0.95, 0.48, 0.56, def.tiles);
          continue;
        }
        if (def.shape === 'door') {
          pushBox(cutoutBuf, lx, y, lz, 0.0, 0, 0.42, 1.0, 1.0, 0.58, def.tiles);
          continue;
        }
        if (def.shape === 'ladder') {
          pushBox(cutoutBuf, lx, y, lz, 0.08, 0, 0.04, 0.92, 1.0, 0.14, def.tiles);
          continue;
        }
        if (def.shape === 'stairs') {
          pushBox(opaqueBuf, lx, y, lz, 0, 0, 0, 1, 0.5, 1, def.tiles);
          pushBox(opaqueBuf, lx, y, lz, 0, 0.5, 0, 1, 1.0, 0.5, def.tiles);
          continue;
        }
        if (def.shape === 'flower') {
          const [u0, v0, u1, v1] = getTileUVs(def.tiles[0]);
          const pushPlane = (a: [number, number, number], b: [number, number, number], c: [number, number, number], d: [number, number, number]) => {
            const base = cutoutBuf.pos.length / 3;
            cutoutBuf.pos.push(...a, ...b, ...c, ...d);
            for (let i = 0; i < 4; i++) {
              cutoutBuf.norm.push(0, 1, 0);
              cutoutBuf.col.push(0.95, 0.95, 0.95);
            }
            cutoutBuf.uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
            cutoutBuf.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
            cutoutBuf.idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
          };
          pushPlane([lx + 0.15, y, lz + 0.15], [lx + 0.85, y, lz + 0.85], [lx + 0.85, y + 0.85, lz + 0.85], [lx + 0.15, y + 0.85, lz + 0.15]);
          pushPlane([lx + 0.85, y, lz + 0.15], [lx + 0.15, y, lz + 0.85], [lx + 0.15, y + 0.85, lz + 0.85], [lx + 0.85, y + 0.85, lz + 0.15]);
          continue;
        }

        // Liquid water mesh
        if (def.liquid) {
          const topNeighbor = getWorldBlock(wx, y + 1, wz);
          const waterTop = isLiquidBlock(topNeighbor) ? 1.0 : 0.86;
          for (const f of FACES) {
            const nb = getWorldBlock(wx + f.dir[0], y + f.dir[1], wz + f.dir[2]);
            if (nb === id || isOpaqueBlock(nb)) continue;
            const c = f.corners.map(([cx, cy, cz]): [number, number, number] => [
              lx + cx,
              y + (cy === 1 ? waterTop : 0),
              lz + cz,
            ]);
            pushQuad(waterBuf, c[0], c[1], c[2], c[3], f.dir, def.tiles[f.tileSlot], [1, 1, 1, 1], f.shade, 1.0);
          }
          continue;
        }

        // Regular cube (opaque or cutout/transparent)
        const target = def.transparent ? cutoutBuf : opaqueBuf;
        for (const f of FACES) {
          const nb = getWorldBlock(wx + f.dir[0], y + f.dir[1], wz + f.dir[2]);
          if (def.opaque) {
            if (isOpaqueBlock(nb)) continue;
          } else {
            if (nb === id || isOpaqueBlock(nb)) continue;
          }
          const c = f.corners.map(([cx, cy, cz]): [number, number, number] => [lx + cx, y + cy, lz + cz]);
          const ao: [number, number, number, number] = def.emissive
            ? [1, 1, 1, 1]
            : [
                sampleAO(wx, y, wz, f.dir, f.corners[0]),
                sampleAO(wx, y, wz, f.dir, f.corners[1]),
                sampleAO(wx, y, wz, f.dir, f.corners[2]),
                sampleAO(wx, y, wz, f.dir, f.corners[3]),
              ];
          pushQuad(target, c[0], c[1], c[2], c[3], f.dir, def.tiles[f.tileSlot], ao, f.shade, emissiveBoost);
        }
      }
    }
  }

  return {
    opaque: finalizeBuffers(opaqueBuf),
    water: finalizeBuffers(waterBuf),
    cutout: finalizeBuffers(cutoutBuf),
  };
}
