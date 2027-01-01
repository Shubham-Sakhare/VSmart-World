import * as THREE from 'three';
import { getSkin } from '../entities/PlayerAvatar';
import { getItem } from '../gameplay/ItemRegistry';
import { getBlock } from '../world/BlockRegistry';
import { ATLAS_COLS, TILE_SIZE } from '../world/TextureAtlas';

/**
 * First-person camera-attached 3D viewmodel displaying the player's arm,
 * held textured voxel block, or stylized 3D tool/weapon/food.
 * Supports walk bobbing, mining/attack swing, and placement bounce.
 */
export class FirstPersonHand {
  readonly group = new THREE.Group();
  private pivot = new THREE.Group();
  private heldContainer = new THREE.Group();
  private armMesh: THREE.Mesh;
  private atlasCanvas: HTMLCanvasElement;
  private currentKey = '';
  private swingTime = 0;
  private swingDuration = 0.24;
  private swingActive = false;
  private bobPhase = 0;
  private bounceTime = 0;

  constructor(camera: THREE.PerspectiveCamera, atlasCanvas: HTMLCanvasElement, skinId = 'ranger') {
    this.atlasCanvas = atlasCanvas;
    const skin = getSkin(skinId);

    this.group.position.set(0.42, -0.25, -0.62);
    this.group.add(this.pivot);

    this.armMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.38, 0.15),
      new THREE.MeshLambertMaterial({ color: skin.shirt })
    );
    this.armMesh.position.set(0.08, -0.14, 0.1);
    this.armMesh.rotation.set(0.48, -0.25, -0.2);
    this.pivot.add(this.armMesh);

    this.heldContainer.position.set(-0.04, 0.08, -0.04);
    this.pivot.add(this.heldContainer);

    camera.add(this.group);
  }

  setSkin(skinId: string): void {
    const skin = getSkin(skinId);
    (this.armMesh.material as THREE.MeshLambertMaterial).color.set(skin.shirt);
  }

  setHeldItem(itemId: string | null | undefined): void {
    const key = itemId ?? '__hand__';
    if (key === this.currentKey) return;
    this.currentKey = key;

    // Dispose previous meshes
    while (this.heldContainer.children.length > 0) {
      const child = this.heldContainer.children.pop()!;
      child.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (obj.material instanceof THREE.Material) {
            const mat = obj.material as THREE.MeshLambertMaterial;
            mat.map?.dispose();
            mat.dispose();
          }
        }
      });
    }

    if (!itemId) {
      this.armMesh.visible = true;
      return;
    }

    const def = getItem(itemId);
    if (!def) {
      this.armMesh.visible = true;
      return;
    }

    if (def.blockId !== undefined) {
      this.armMesh.visible = false;
      const b = getBlock(def.blockId);
      const makeFaceTex = (tileIdx: number) => {
        const c = document.createElement('canvas');
        c.width = TILE_SIZE;
        c.height = TILE_SIZE;
        const ctx = c.getContext('2d')!;
        const sx = (tileIdx % ATLAS_COLS) * TILE_SIZE;
        const sy = Math.floor(tileIdx / ATLAS_COLS) * TILE_SIZE;
        ctx.drawImage(this.atlasCanvas, sx, sy, TILE_SIZE, TILE_SIZE, 0, 0, TILE_SIZE, TILE_SIZE);
        const tex = new THREE.CanvasTexture(c);
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.colorSpace = THREE.SRGBColorSpace;
        return new THREE.MeshLambertMaterial({ map: tex, transparent: Boolean(b.transparent || b.liquid) });
      };

      const topMat = makeFaceTex(b.tiles[0]);
      const sideMat = makeFaceTex(b.tiles[1]);
      const botMat = makeFaceTex(b.tiles[2]);
      const cube = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.28, 0.28),
        [sideMat, sideMat, topMat, botMat, sideMat, sideMat]
      );
      cube.rotation.set(0.28, 0.65, -0.08);
      cube.position.set(0.02, 0.02, 0);
      this.heldContainer.add(cube);
      return;
    }

    // Stylized 3D tool / weapon / food / gem
    this.armMesh.visible = true;
    const handleMat = new THREE.MeshLambertMaterial({ color: '#8f6239' });
    const headMat = new THREE.MeshLambertMaterial({ color: def.color });

    if (def.toolKind === 'pickaxe' || def.toolKind === 'axe' || def.toolKind === 'shovel') {
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.42, 0.055), handleMat);
      handle.rotation.set(0.2, 0, 0.45);
      handle.position.set(-0.02, 0.06, -0.05);
      this.heldContainer.add(handle);

      const headGeo =
        def.toolKind === 'pickaxe'
          ? new THREE.BoxGeometry(0.28, 0.075, 0.075)
          : def.toolKind === 'axe'
            ? new THREE.BoxGeometry(0.16, 0.16, 0.06)
            : new THREE.BoxGeometry(0.13, 0.15, 0.05);
      const head = new THREE.Mesh(headGeo, headMat);
      head.position.set(0, 0.2, 0);
      handle.add(head);
    } else if (def.toolKind === 'sword') {
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.15, 0.05), handleMat);
      grip.rotation.set(0.2, 0, 0.35);
      grip.position.set(-0.02, -0.04, -0.04);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.04, 0.07), new THREE.MeshLambertMaterial({ color: '#d9b452' }));
      guard.position.set(0, 0.08, 0);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.36, 0.03), headMat);
      blade.position.set(0, 0.27, 0);
      grip.add(guard, blade);
      this.heldContainer.add(grip);
    } else if (def.id === 'scout_bow') {
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.024, 6, 12, Math.PI * 1.1), headMat);
      bow.rotation.set(0, Math.PI / 2, -Math.PI * 0.55);
      bow.position.set(-0.02, 0.08, -0.08);
      this.heldContainer.add(bow);
    } else {
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), headMat);
      gem.position.set(-0.02, 0.06, -0.05);
      this.heldContainer.add(gem);
    }
  }

  triggerSwing(duration = 0.22): void {
    this.swingActive = true;
    this.swingDuration = duration;
    this.swingTime = 0;
  }

  triggerBounce(): void {
    this.bounceTime = 0.16;
  }

  update(dt: number, speed: number, mining: boolean, visible: boolean): void {
    this.group.visible = visible;
    if (!visible) return;

    if (speed > 0.25) {
      this.bobPhase += dt * Math.min(13, speed * 1.8);
    } else {
      this.bobPhase += dt * 1.4;
    }
    const bobAmp = speed > 0.25 ? Math.min(0.032, speed * 0.005) : 0.006;
    const bobX = Math.cos(this.bobPhase) * bobAmp;
    const bobY = Math.abs(Math.sin(this.bobPhase)) * bobAmp * 1.25;

    let swingRotX = 0;
    let swingRotZ = 0;
    let swingPushZ = 0;

    if (mining && !this.swingActive) {
      this.triggerSwing(0.2);
    }

    if (this.swingActive) {
      this.swingTime += dt;
      const t = Math.min(1, this.swingTime / this.swingDuration);
      const s = Math.sin(t * Math.PI);
      swingRotX = -s * 0.95;
      swingRotZ = s * 0.38;
      swingPushZ = -s * 0.14;
      if (t >= 1) this.swingActive = false;
    }

    let bounceY = 0;
    if (this.bounceTime > 0) {
      this.bounceTime = Math.max(0, this.bounceTime - dt);
      bounceY = -Math.sin((this.bounceTime / 0.16) * Math.PI) * 0.09;
    }

    this.pivot.position.set(bobX, bobY + bounceY, swingPushZ);
    this.pivot.rotation.set(swingRotX, 0, swingRotZ);
  }

  dispose(): void {
    this.setHeldItem(null);
    this.armMesh.geometry.dispose();
    (this.armMesh.material as THREE.Material).dispose();
    this.group.parent?.remove(this.group);
  }
}
