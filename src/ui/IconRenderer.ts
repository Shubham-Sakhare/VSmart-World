import { getBlock } from '../world/BlockRegistry';
import { ATLAS_COLS, TILE_SIZE } from '../world/TextureAtlas';
import { getItem } from '../gameplay/ItemRegistry';

/**
 * Generates crisp cached data-URL icons for blocks (directly from the voxel atlas)
 * and original pixel-style icons for tools, weapons, food, armor, and gems.
 */
export class IconRenderer {
  private cache = new Map<string, string>();
  private atlas: HTMLCanvasElement;

  constructor(atlasCanvas: HTMLCanvasElement) {
    this.atlas = atlasCanvas;
  }

  getIcon(itemId: string): string {
    const cached = this.cache.get(itemId);
    if (cached) return cached;

    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 32;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;

    const item = getItem(itemId);
    if (item?.blockId !== undefined) {
      const def = getBlock(item.blockId);
      // Draw mini isometric-hinted tile using side & top tiles
      const sideTile = def.tiles[1];
      const topTile = def.tiles[0];
      const sx = (sideTile % ATLAS_COLS) * TILE_SIZE;
      const sy = Math.floor(sideTile / ATLAS_COLS) * TILE_SIZE;
      const tx = (topTile % ATLAS_COLS) * TILE_SIZE;
      const ty = Math.floor(topTile / ATLAS_COLS) * TILE_SIZE;

      ctx.drawImage(this.atlas, sx, sy, TILE_SIZE, TILE_SIZE, 3, 7, 26, 22);
      ctx.drawImage(this.atlas, tx, ty, TILE_SIZE, TILE_SIZE, 3, 2, 26, 10);
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(3.5, 2.5, 25, 26);
    } else if (item) {
      this.drawGlyph(ctx, item.iconGlyph ?? 'ore', item.color);
    }

    const url = c.toDataURL();
    this.cache.set(itemId, url);
    return url;
  }

  private drawGlyph(ctx: CanvasRenderingContext2D, glyph: string, color: string): void {
    ctx.save();
    if (glyph === 'pickaxe') {
      ctx.strokeStyle = '#9c6e42';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(8, 25); ctx.lineTo(22, 11); ctx.stroke();
      ctx.fillStyle = color;
      ctx.fillRect(10, 4, 16, 6);
      ctx.fillRect(21, 7, 6, 12);
    } else if (glyph === 'axe') {
      ctx.strokeStyle = '#9c6e42';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(9, 26); ctx.lineTo(21, 9); ctx.stroke();
      ctx.fillStyle = color;
      ctx.fillRect(14, 5, 11, 11);
    } else if (glyph === 'shovel') {
      ctx.strokeStyle = '#9c6e42';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(9, 25); ctx.lineTo(20, 12); ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(21, 9, 6, 0, Math.PI * 2); ctx.fill();
    } else if (glyph === 'sword') {
      ctx.strokeStyle = color;
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(10, 22); ctx.lineTo(25, 6); ctx.stroke();
      ctx.strokeStyle = '#734b28';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(6, 26); ctx.lineTo(12, 20); ctx.stroke();
      ctx.strokeStyle = '#d9b452';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(8, 15); ctx.lineTo(18, 25); ctx.stroke();
    } else if (glyph === 'hammer') {
      ctx.strokeStyle = '#9c6e42';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(9, 26); ctx.lineTo(21, 12); ctx.stroke();
      ctx.fillStyle = color;
      ctx.fillRect(11, 4, 15, 10);
    } else if (glyph === 'bow') {
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(13, 16, 11, -1.1, 1.1); ctx.stroke();
      ctx.strokeStyle = '#eef2f5';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(18, 6); ctx.lineTo(18, 26); ctx.stroke();
    } else if (glyph === 'armor') {
      ctx.fillStyle = color;
      ctx.fillRect(7, 6, 18, 20);
      ctx.fillRect(4, 6, 24, 9);
      ctx.clearRect(12, 6, 8, 5);
    } else if (glyph === 'gem') {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(16, 3); ctx.lineTo(27, 14); ctx.lineTo(16, 29); ctx.lineTo(5, 14);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.moveTo(16, 6); ctx.lineTo(21, 13); ctx.lineTo(16, 16); ctx.lineTo(11, 13);
      ctx.closePath(); ctx.fill();
    } else if (glyph === 'ingot') {
      ctx.fillStyle = color;
      ctx.fillRect(5, 11, 22, 12);
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.fillRect(7, 13, 16, 3);
    } else if (glyph === 'apple' || glyph === 'berry') {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(16, 18, glyph === 'apple' ? 9 : 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4cb35b';
      ctx.fillRect(15, 6, 4, 5);
    } else if (glyph === 'bread') {
      ctx.fillStyle = color;
      ctx.fillRect(4, 12, 24, 12);
      ctx.fillStyle = '#f2ca7e';
      ctx.fillRect(6, 10, 20, 6);
    } else if (glyph === 'meat' || glyph === 'fish') {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.ellipse(16, 16, 11, 7, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f0ebe4';
      ctx.beginPath(); ctx.arc(19, 14, 3, 0, Math.PI * 2); ctx.fill();
    } else if (glyph === 'stick') {
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(7, 25); ctx.lineTo(25, 7); ctx.stroke();
    } else if (glyph === 'arrow') {
      ctx.strokeStyle = '#9c6e42';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(6, 26); ctx.lineTo(24, 8); ctx.stroke();
      ctx.fillStyle = color;
      ctx.fillRect(20, 4, 8, 8);
    } else if (glyph === 'coin') {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(16, 16, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#b57b1b';
      ctx.lineWidth = 2; ctx.stroke();
    } else {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(16, 16, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath(); ctx.arc(13, 13, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}
