import * as THREE from 'three';
import type { Difficulty, Vec3 } from '../core/types';
import { SEA_LEVEL } from '../core/types';
import type { WorldManager } from '../world/WorldManager';

export type EntityCategory = 'animal' | 'npc' | 'enemy' | 'boss';

export interface TradeOffer {
  id: string;
  costItem: string;
  costCount: number;
  giveItem: string;
  giveCount: number;
  label: string;
}

export interface WorldEntity {
  id: string;
  category: EntityCategory;
  kind: string;
  name: string;
  group: THREE.Group;
  position: Vec3;
  velocity: Vec3;
  yaw: number;
  health: number;
  maxHealth: number;
  speed: number;
  damage: number;
  radius: number;
  height: number;
  wanderTimer: number;
  attackCooldown: number;
  hitFlash: number;
  phase: number;
  homePos: Vec3;
  drops: Array<{ id: string; count: number }>;
  dialogue?: string[];
  trades?: TradeOffer[];
  hpBar?: THREE.Mesh;
  hpBg?: THREE.Mesh;
  legs: THREE.Mesh[];
  state: 'wander' | 'flee' | 'chase' | 'sleep' | 'follow' | 'swim';
  stateTimer: number;
}

interface DroppedPickup {
  id: string;
  itemId: string;
  count: number;
  mesh: THREE.Mesh;
  position: Vec3;
  age: number;
}

interface ArrowProj {
  mesh: THREE.Mesh;
  position: Vec3;
  velocity: Vec3;
  damage: number;
  life: number;
}

export class EntityManager {
  readonly scene: THREE.Scene;
  readonly root = new THREE.Group();
  readonly entities: WorldEntity[] = [];
  readonly pickups: DroppedPickup[] = [];
  readonly arrows: ArrowProj[] = [];

  private nextId = 1;
  private spawnTimer = 2.0;
  private villagerSpawned = false;

  onPlayerHit?: (damage: number, attackerName: string) => void;
  onPickup?: (itemId: string, count: number) => void;
  onEntityDefeated?: (entity: WorldEntity) => void;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.root.name = 'entities';
    scene.add(this.root);
  }

  private buildVoxelMob(opts: {
    bodyColor: string;
    accentColor: string;
    eyeColor?: string;
    bodySize: [number, number, number];
    headSize: [number, number, number];
    legSize: [number, number, number];
    legHeight: number;
    hasWings?: boolean;
    floating?: boolean;
    crown?: boolean;
    scale?: number;
  }): { group: THREE.Group; legs: THREE.Mesh[] } {
    const g = new THREE.Group();
    const s = opts.scale ?? 1;
    const bodyMat = new THREE.MeshLambertMaterial({ color: opts.bodyColor });
    const accMat = new THREE.MeshLambertMaterial({ color: opts.accentColor });
    const eyeMat = new THREE.MeshBasicMaterial({ color: opts.eyeColor ?? '#1b222c' });

    const [bw, bh, bd] = opts.bodySize;
    const [hw, hh, hd] = opts.headSize;
    const [lw, lh, ld] = opts.legSize;

    const bodyY = (opts.floating ? 0.9 : opts.legHeight) + bh / 2;
    const body = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), bodyMat);
    body.position.set(0, bodyY, 0);
    body.castShadow = true;
    g.add(body);

    const head = new THREE.Mesh(new THREE.BoxGeometry(hw, hh, hd), accMat);
    head.position.set(0, bodyY + bh * 0.28, -bd / 2 - hd * 0.35);
    head.castShadow = true;
    g.add(head);

    const le = new THREE.Mesh(new THREE.BoxGeometry(hw * 0.16, hh * 0.16, 0.04), eyeMat);
    le.position.set(-hw * 0.22, hh * 0.08, -hd / 2 - 0.01);
    const re = le.clone();
    re.position.x = hw * 0.22;
    head.add(le, re);

    if (opts.crown) {
      const crest = new THREE.Mesh(new THREE.BoxGeometry(hw * 0.5, hh * 0.45, hd * 0.35), new THREE.MeshBasicMaterial({ color: '#45f5c6' }));
      crest.position.set(0, hh * 0.65, 0);
      head.add(crest);
    }

    const legs: THREE.Mesh[] = [];
    if (!opts.floating && lh > 0) {
      const lx = bw * 0.32;
      const lz = bd * 0.32;
      const legCoords = [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]];
      for (const [x, z] of legCoords) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(lw, lh, ld), accMat);
        leg.position.set(x, lh / 2, z);
        leg.castShadow = true;
        g.add(leg);
        legs.push(leg);
      }
    }

    if (opts.hasWings) {
      const w1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, bh * 0.7, bd * 0.65), accMat);
      w1.position.set(-bw / 2 - 0.06, bodyY, 0);
      const w2 = w1.clone();
      w2.position.x = bw / 2 + 0.06;
      g.add(w1, w2);
      legs.push(w1, w2);
    }

    g.scale.setScalar(s);
    return { group: g, legs };
  }

  private attachHealthBar(e: WorldEntity): void {
    const bg = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.13),
      new THREE.MeshBasicMaterial({ color: '#141920', side: THREE.DoubleSide })
    );
    bg.position.set(0, e.height + 0.45, 0);
    bg.visible = e.category === 'boss';
    const fg = new THREE.Mesh(
      new THREE.PlaneGeometry(0.89, 0.085),
      new THREE.MeshBasicMaterial({ color: e.category === 'boss' ? '#45f5c6' : e.category === 'enemy' ? '#ef5f54' : '#58d47b', side: THREE.DoubleSide })
    );
    fg.position.set(0, 0, 0.01);
    bg.add(fg);
    e.group.add(bg);
    e.hpBg = bg;
    e.hpBar = fg;
  }

  spawnStarterNPCs(world: WorldManager, outpostPos: Vec3): void {
    if (this.villagerSpawned) return;
    this.villagerSpawned = true;

    const specs = [
      {
        kind: 'elder',
        name: 'Elder Rowan',
        dx: -2,
        dz: 6,
        body: '#2c6e78',
        acc: '#e2c29d',
        dialogue: [
          'Welcome to VSMART WORLD, Explorer! Ancient ruins lie beyond the hills.',
          'Use the Artisan Bench inside the cottage to craft stronger tools & armor.',
          'When night falls, Shadow Stalkers emerge. Keep torches handy!',
        ],
        trades: [
          { id: 't_bread', costItem: 'wood_log', costCount: 4, giveItem: 'bread', giveCount: 2, label: '4 Cedar Logs → 2 Hearth Loaves' },
          { id: 't_elixir', costItem: 'gold_ingot', costCount: 2, giveItem: 'health_elixir', giveCount: 1, label: '2 Gold Ingots → 1 Vital Elixir' },
        ],
      },
      {
        kind: 'merchant',
        name: 'Trader Mira',
        dx: 4,
        dz: 7,
        body: '#b87234',
        acc: '#d9a47e',
        dialogue: [
          'Fine tools, rare crystals, and warm supplies — let us make a fair deal!',
        ],
        trades: [
          { id: 't_iron', costItem: 'cobblestone', costCount: 12, giveItem: 'iron_ingot', giveCount: 2, label: '12 Cobble → 2 Iron Ingots' },
          { id: 't_crystal', costItem: 'gold_ingot', costCount: 4, giveItem: 'star_crystal', giveCount: 1, label: '4 Gold → 1 Star Crystal' },
          { id: 't_torch', costItem: 'coal', costCount: 2, giveItem: 'torch', giveCount: 8, label: '2 Coal → 8 Amber Torches' },
          { id: 't_diamond', costItem: 'star_crystal', costCount: 2, giveItem: 'aether_diamond', giveCount: 1, label: '2 Star Crystals → 1 Aether Diamond' },
        ],
      },
      {
        kind: 'builder',
        name: 'Mason Kai',
        dx: -4,
        dz: 2,
        body: '#3e5266',
        acc: '#e8c4a0',
        dialogue: [
          'Tip: Press B or switch to Creative Mode to stamp Cottage, Tower, and Bridge blueprints!',
          'Power Switches toggle all Glow Lamps within 2 blocks.',
        ],
        trades: [
          { id: 't_glass', costItem: 'sand', costCount: 6, giveItem: 'glass', giveCount: 6, label: '6 Sand → 6 Clear Glass' },
          { id: 't_bricks', costItem: 'clay', costCount: 6, giveItem: 'bricks', giveCount: 8, label: '6 Clay → 8 Bricks' },
        ],
      },
      {
        kind: 'guard',
        name: 'Sentinel Jax',
        dx: 2,
        dz: 9,
        body: '#4f5d6b',
        acc: '#e0bc96',
        dialogue: [
          'I watch over this outpost. Craft a Stone or Iron Blade before hunting at night!',
          'Feeling brave? Summon the Crystal Golem from the Quests tab!',
        ],
        trades: [
          { id: 't_arrows', costItem: 'stick', costCount: 6, giveItem: 'arrow', giveCount: 12, label: '6 Sticks → 12 Arrows' },
        ],
      },
    ];

    for (const sp of specs) {
      const x = outpostPos.x + sp.dx;
      const z = outpostPos.z + sp.dz;
      const y = world.getSurfaceY(x, z) + 1.05;
      const { group, legs } = this.buildVoxelMob({
        bodyColor: sp.body,
        accentColor: sp.acc,
        bodySize: [0.58, 0.85, 0.34],
        headSize: [0.46, 0.46, 0.46],
        legSize: [0.22, 0.62, 0.24],
        legHeight: 0.62,
      });
      group.position.set(x, y, z);
      const e: WorldEntity = {
        id: `npc_${sp.kind}`,
        category: 'npc',
        kind: sp.kind,
        name: sp.name,
        group,
        position: { x, y, z },
        velocity: { x: 0, y: 0, z: 0 },
        yaw: 0,
        health: 100,
        maxHealth: 100,
        speed: 1.5,
        damage: 0,
        radius: 0.38,
        height: 1.9,
        wanderTimer: 2 + Math.random() * 4,
        attackCooldown: 0,
        hitFlash: 0,
        phase: Math.random() * 6,
        homePos: { x, y, z },
        drops: [],
        dialogue: sp.dialogue,
        trades: sp.trades,
        legs,
        state: 'wander',
        stateTimer: 3,
      };
      this.attachHealthBar(e);
      this.entities.push(e);
      this.root.add(group);
    }
  }

  spawnAnimal(kind: 'cow' | 'sheep' | 'pig' | 'chicken' | 'horse' | 'rabbit' | 'fish', x: number, y: number, z: number): WorldEntity {
    const configs = {
      cow: { name: 'Meadow Cow', body: '#6b4934', acc: '#f0ece6', bs: [0.85, 0.72, 1.28], hs: [0.55, 0.52, 0.52], ls: [0.22, 0.5, 0.22], lh: 0.5, hp: 18, spd: 2.1, drops: [{ id: 'raw_meat', count: 2 }, { id: 'leather', count: 2 }] },
      sheep: { name: 'Woolly Sheep', body: '#edf0f2', acc: '#5c524a', bs: [0.76, 0.68, 1.08], hs: [0.46, 0.44, 0.48], ls: [0.18, 0.46, 0.18], lh: 0.46, hp: 12, spd: 2.2, drops: [{ id: 'wool', count: 2 }, { id: 'raw_meat', count: 1 }] },
      pig: { name: 'Snout Pig', body: '#e8a2a2', acc: '#d48282', bs: [0.72, 0.58, 0.98], hs: [0.48, 0.44, 0.46], ls: [0.18, 0.36, 0.18], lh: 0.36, hp: 12, spd: 2.4, drops: [{ id: 'raw_meat', count: 2 }] },
      chicken: { name: 'Cluck Bird', body: '#f7f4eb', acc: '#d99638', bs: [0.42, 0.38, 0.52], hs: [0.28, 0.28, 0.28], ls: [0.08, 0.24, 0.08], lh: 0.24, hp: 6, spd: 2.7, drops: [{ id: 'raw_meat', count: 1 }, { id: 'string', count: 1 }], wings: true },
      horse: { name: 'Swift Horse', body: '#8f5d38', acc: '#4f321e', bs: [0.78, 0.78, 1.48], hs: [0.46, 0.56, 0.68], ls: [0.2, 0.76, 0.2], lh: 0.76, hp: 28, spd: 3.6, drops: [{ id: 'leather', count: 3 }] },
      rabbit: { name: 'Hopper Rabbit', body: '#d9cbb8', acc: '#baa690', bs: [0.36, 0.3, 0.46], hs: [0.28, 0.3, 0.28], ls: [0.12, 0.16, 0.16], lh: 0.16, hp: 6, spd: 3.5, drops: [{ id: 'leather', count: 1 }] },
      fish: { name: 'Reef Fish', body: '#3eb8c9', acc: '#f2b844', bs: [0.24, 0.3, 0.55], hs: [0.22, 0.22, 0.22], ls: [0, 0, 0], lh: 0, hp: 5, spd: 2.6, drops: [{ id: 'fish', count: 1 }], floating: true },
    }[kind];

    const { group, legs } = this.buildVoxelMob({
      bodyColor: configs.body,
      accentColor: configs.acc,
      bodySize: configs.bs as [number, number, number],
      headSize: configs.hs as [number, number, number],
      legSize: configs.ls as [number, number, number],
      legHeight: configs.lh,
      hasWings: 'wings' in configs && Boolean(configs.wings),
      floating: 'floating' in configs && Boolean(configs.floating),
    });
    group.position.set(x, y, z);
    const e: WorldEntity = {
      id: `mob_${this.nextId++}`,
      category: 'animal',
      kind,
      name: configs.name,
      group,
      position: { x, y, z },
      velocity: { x: 0, y: 0, z: 0 },
      yaw: Math.random() * Math.PI * 2,
      health: configs.hp,
      maxHealth: configs.hp,
      speed: configs.spd,
      damage: 0,
      radius: 0.48,
      height: configs.bs[1] + configs.lh + 0.35,
      wanderTimer: 1 + Math.random() * 4,
      attackCooldown: 0,
      hitFlash: 0,
      phase: Math.random() * 6,
      homePos: { x, y, z },
      drops: configs.drops,
      legs,
      state: kind === 'fish' ? 'swim' : 'wander',
      stateTimer: 4,
    };
    this.attachHealthBar(e);
    this.entities.push(e);
    this.root.add(group);
    return e;
  }

  spawnEnemy(kind: 'stalker' | 'brute' | 'sprite' | 'crystal_golem', x: number, y: number, z: number): WorldEntity {
    const configs = {
      stalker: { name: 'Shadow Stalker', category: 'enemy' as const, body: '#1e2c36', acc: '#2b404e', eye: '#ffb238', bs: [0.56, 0.92, 0.4], hs: [0.46, 0.44, 0.44], ls: [0.18, 0.65, 0.2], lh: 0.65, hp: 28, dmg: 11, spd: 3.4, scale: 1, drops: [{ id: 'string', count: 2 }, { id: 'ember_shard', count: 1 }] },
      brute: { name: 'Ember Brute', category: 'enemy' as const, body: '#4a3029', acc: '#e87236', eye: '#ffe073', bs: [0.95, 1.05, 0.68], hs: [0.62, 0.56, 0.58], ls: [0.3, 0.65, 0.3], lh: 0.65, hp: 48, dmg: 16, spd: 2.3, scale: 1.15, drops: [{ id: 'ember_shard', count: 2 }, { id: 'raw_iron', count: 2 }] },
      sprite: { name: 'Frost Sprite', category: 'enemy' as const, body: '#6bcbe6', acc: '#d4f6ff', eye: '#143447', bs: [0.48, 0.62, 0.48], hs: [0.42, 0.42, 0.42], ls: [0, 0, 0], lh: 0, hp: 22, dmg: 9, spd: 3.1, scale: 1, floating: true, drops: [{ id: 'frost_essence', count: 2 }] },
      crystal_golem: { name: 'Crystal Golem', category: 'boss' as const, body: '#274d54', acc: '#3be8c3', eye: '#ffcb47', bs: [1.3, 1.45, 0.9], hs: [0.78, 0.72, 0.74], ls: [0.4, 0.95, 0.4], lh: 0.95, hp: 220, dmg: 22, spd: 2.7, scale: 1.45, crown: true, drops: [{ id: 'star_crystal', count: 5 }, { id: 'aether_diamond', count: 4 }, { id: 'coin_pouch', count: 5 }] },
    }[kind];

    const { group, legs } = this.buildVoxelMob({
      bodyColor: configs.body,
      accentColor: configs.acc,
      eyeColor: configs.eye,
      bodySize: configs.bs as [number, number, number],
      headSize: configs.hs as [number, number, number],
      legSize: configs.ls as [number, number, number],
      legHeight: configs.lh,
      floating: 'floating' in configs && Boolean(configs.floating),
      crown: 'crown' in configs && Boolean(configs.crown),
      scale: configs.scale,
    });
    group.position.set(x, y, z);
    const e: WorldEntity = {
      id: `en_${this.nextId++}`,
      category: configs.category,
      kind,
      name: configs.name,
      group,
      position: { x, y, z },
      velocity: { x: 0, y: 0, z: 0 },
      yaw: 0,
      health: configs.hp,
      maxHealth: configs.hp,
      speed: configs.spd,
      damage: configs.dmg,
      radius: 0.55 * configs.scale,
      height: (configs.bs[1] + configs.lh + 0.4) * configs.scale,
      wanderTimer: 2,
      attackCooldown: 0,
      hitFlash: 0,
      phase: Math.random() * 6,
      homePos: { x, y, z },
      drops: configs.drops,
      legs,
      state: 'wander',
      stateTimer: 3,
    };
    this.attachHealthBar(e);
    this.entities.push(e);
    this.root.add(group);
    return e;
  }

  spawnPickup(itemId: string, count: number, x: number, y: number, z: number, colorHex: string): void {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.28, 0.28),
      new THREE.MeshLambertMaterial({ color: colorHex })
    );
    mesh.position.set(x, y + 0.35, z);
    this.root.add(mesh);
    this.pickups.push({
      id: `pk_${this.nextId++}`,
      itemId,
      count,
      mesh,
      position: { x, y: y + 0.35, z },
      age: 0,
    });
  }

  spawnArrow(origin: Vec3, dir: Vec3, damage: number): void {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.08, 0.55),
      new THREE.MeshBasicMaterial({ color: '#f0e2c2' })
    );
    mesh.position.set(origin.x, origin.y, origin.z);
    mesh.lookAt(origin.x + dir.x, origin.y + dir.y, origin.z + dir.z);
    this.root.add(mesh);
    this.arrows.push({
      mesh,
      position: { ...origin },
      velocity: { x: dir.x * 26, y: dir.y * 26 + 1.5, z: dir.z * 26 },
      damage,
      life: 3.5,
    });
  }

  findHitEntity(origin: Vec3, dir: Vec3, maxDist = 4.5): WorldEntity | null {
    let best: WorldEntity | null = null;
    let bestDist = maxDist;
    for (const e of this.entities) {
      const cx = e.position.x;
      const cy = e.position.y + e.height * 0.5;
      const cz = e.position.z;
      const vx = cx - origin.x;
      const vy = cy - origin.y;
      const vz = cz - origin.z;
      const proj = vx * dir.x + vy * dir.y + vz * dir.z;
      if (proj < 0 || proj > bestDist) continue;
      const px = origin.x + dir.x * proj - cx;
      const py = origin.y + dir.y * proj - cy;
      const pz = origin.z + dir.z * proj - cz;
      const rad = Math.max(0.65, e.radius + 0.25);
      if (px * px + pz * pz <= rad * rad && Math.abs(py) <= e.height * 0.65) {
        best = e;
        bestDist = proj;
      }
    }
    return best;
  }

  damageEntity(entity: WorldEntity, amount: number, fromPos: Vec3): boolean {
    if (entity.category === 'npc') return false;
    entity.health -= amount;
    entity.hitFlash = 0.25;
    // Knockback
    const dx = entity.position.x - fromPos.x;
    const dz = entity.position.z - fromPos.z;
    const len = Math.max(0.01, Math.hypot(dx, dz));
    entity.velocity.x = (dx / len) * 5.2;
    entity.velocity.z = (dz / len) * 5.2;
    entity.velocity.y = 3.2;

    if (entity.category === 'animal') {
      entity.state = 'flee';
      entity.stateTimer = 4.5;
    } else if (entity.category === 'enemy' || entity.category === 'boss') {
      entity.state = 'chase';
    }

    if (entity.hpBg && entity.hpBar) {
      entity.hpBg.visible = true;
      const ratio = Math.max(0, entity.health / entity.maxHealth);
      entity.hpBar.scale.x = Math.max(0.01, ratio);
      entity.hpBar.position.x = -(1 - ratio) * 0.445;
    }

    if (entity.health <= 0) {
      for (const drop of entity.drops) {
        this.spawnPickup(drop.id, drop.count, entity.position.x, entity.position.y + 0.5, entity.position.z, '#f0c451');
      }
      this.onEntityDefeated?.(entity);
      this.removeEntity(entity);
      return true;
    }
    return false;
  }

  private removeEntity(entity: WorldEntity): void {
    const idx = this.entities.indexOf(entity);
    if (idx !== -1) this.entities.splice(idx, 1);
    this.root.remove(entity.group);
  }

  update(
    dt: number,
    playerPos: Vec3,
    cameraPos: Vec3,
    world: WorldManager,
    opts: { isNight: boolean; difficulty: Difficulty; creative: boolean; paused: boolean }
  ): void {
    if (opts.paused) return;

    // Periodic ambient spawning near player
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = 6.5;
      const animals = this.entities.filter((e) => e.category === 'animal').length;
      const enemies = this.entities.filter((e) => e.category === 'enemy').length;

      if (animals < 14) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 14 + Math.random() * 20;
        const sx = playerPos.x + Math.cos(ang) * dist;
        const sz = playerPos.z + Math.sin(ang) * dist;
        const sy = world.getSurfaceY(sx, sz);
        const biome = world.getBiomeAt(sx, sz);
        if (biome === 'ocean' || sy < SEA_LEVEL - 1) {
          this.spawnAnimal('fish', sx, SEA_LEVEL - 1.2, sz);
        } else if (sy > SEA_LEVEL) {
          const kinds: Array<'cow' | 'sheep' | 'pig' | 'chicken' | 'horse' | 'rabbit'> = ['cow', 'sheep', 'pig', 'chicken', 'horse', 'rabbit'];
          this.spawnAnimal(kinds[Math.floor(Math.random() * kinds.length)], sx, sy + 1.05, sz);
        }
      }

      if (opts.isNight && opts.difficulty !== 'peaceful' && !opts.creative && enemies < 6) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 16 + Math.random() * 18;
        const sx = playerPos.x + Math.cos(ang) * dist;
        const sz = playerPos.z + Math.sin(ang) * dist;
        const sy = world.getSurfaceY(sx, sz);
        if (sy > SEA_LEVEL) {
          const biome = world.getBiomeAt(sx, sz);
          const kind = biome === 'snow' || biome === 'mountains' ? 'sprite' : Math.random() < 0.25 ? 'brute' : 'stalker';
          this.spawnEnemy(kind, sx, sy + 1.1, sz);
        }
      }
    }

    // Update entities AI & physics
    for (let i = this.entities.length - 1; i >= 0; i--) {
      const e = this.entities[i];
      const distPlayer = Math.hypot(e.position.x - playerPos.x, e.position.z - playerPos.z);

      // Despawn far non-NPC entities to keep memory flat
      if (e.category !== 'npc' && e.category !== 'boss' && distPlayer > 58) {
        this.removeEntity(e);
        continue;
      }

      e.attackCooldown = Math.max(0, e.attackCooldown - dt);
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.phase += dt * 4;

      if (e.category === 'npc') {
        // Gentle local stroll around home post
        e.wanderTimer -= dt;
        if (e.wanderTimer <= 0) {
          e.wanderTimer = 3 + Math.random() * 4;
          const dx = e.homePos.x - e.position.x;
          const dz = e.homePos.z - e.position.z;
          e.yaw = Math.hypot(dx, dz) > 4 ? Math.atan2(-dx, -dz) : Math.random() * Math.PI * 2;
          e.state = Math.random() < 0.55 ? 'wander' : 'sleep';
        }
        const move = e.state === 'wander' ? e.speed * 0.45 : 0;
        e.velocity.x = -Math.sin(e.yaw) * move;
        e.velocity.z = -Math.cos(e.yaw) * move;
        if (distPlayer < 5) {
          e.yaw = Math.atan2(-(playerPos.x - e.position.x), -(playerPos.z - e.position.z));
          e.velocity.x = 0;
          e.velocity.z = 0;
        }
      } else if (e.category === 'animal') {
        if (e.state === 'flee') {
          e.stateTimer -= dt;
          const dx = e.position.x - playerPos.x;
          const dz = e.position.z - playerPos.z;
          e.yaw = Math.atan2(-dx, -dz);
          e.velocity.x += (-Math.sin(e.yaw) * e.speed * 1.45 - e.velocity.x) * Math.min(1, dt * 6);
          e.velocity.z += (-Math.cos(e.yaw) * e.speed * 1.45 - e.velocity.z) * Math.min(1, dt * 6);
          if (e.stateTimer <= 0) e.state = 'wander';
        } else {
          e.wanderTimer -= dt;
          if (e.wanderTimer <= 0) {
            e.wanderTimer = 2 + Math.random() * 4;
            e.yaw += (Math.random() - 0.5) * 2.4;
          }
          const mult = e.kind === 'fish' ? 0.65 : 0.45;
          e.velocity.x += (-Math.sin(e.yaw) * e.speed * mult - e.velocity.x) * Math.min(1, dt * 4);
          e.velocity.z += (-Math.cos(e.yaw) * e.speed * mult - e.velocity.z) * Math.min(1, dt * 4);
        }
      } else {
        // Enemy / Boss AI
        const aggroRange = e.category === 'boss' ? 30 : 18;
        if (!opts.creative && opts.difficulty !== 'peaceful' && distPlayer < aggroRange) {
          const dx = playerPos.x - e.position.x;
          const dz = playerPos.z - e.position.z;
          e.yaw = Math.atan2(-dx, -dz);
          const chaseSpd = distPlayer > 1.8 ? e.speed : 0;
          e.velocity.x += (-Math.sin(e.yaw) * chaseSpd - e.velocity.x) * Math.min(1, dt * 6);
          e.velocity.z += (-Math.cos(e.yaw) * chaseSpd - e.velocity.z) * Math.min(1, dt * 6);

          if (distPlayer < (e.category === 'boss' ? 2.8 : 2.1) && Math.abs(playerPos.y - e.position.y) < 2.6 && e.attackCooldown <= 0) {
            e.attackCooldown = e.category === 'boss' ? 1.1 : 1.25;
            this.onPlayerHit?.(e.damage, e.name);
          }
        } else {
          e.wanderTimer -= dt;
          if (e.wanderTimer <= 0) {
            e.wanderTimer = 2 + Math.random() * 3;
            e.yaw += (Math.random() - 0.5) * 2.2;
          }
          e.velocity.x += (-Math.sin(e.yaw) * e.speed * 0.35 - e.velocity.x) * Math.min(1, dt * 4);
          e.velocity.z += (-Math.cos(e.yaw) * e.speed * 0.35 - e.velocity.z) * Math.min(1, dt * 4);
        }
      }

      // Move & keep grounded on terrain
      const nx = e.position.x + e.velocity.x * dt;
      const nz = e.position.z + e.velocity.z * dt;
      const groundY = world.getSurfaceY(nx, nz) + 1.02;

      if (e.kind === 'fish') {
        if (world.isWaterAt(nx, e.position.y, nz)) {
          e.position.x = nx;
          e.position.z = nz;
        } else {
          e.yaw += Math.PI * 0.6;
        }
        e.position.y = Math.min(SEA_LEVEL - 0.4, Math.max(groundY, SEA_LEVEL - 1.4 + Math.sin(e.phase * 0.4) * 0.25));
      } else if (e.kind === 'sprite') {
        e.position.x = nx;
        e.position.z = nz;
        e.position.y = groundY + 1.4 + Math.sin(e.phase * 0.9) * 0.35;
      } else {
        const currentGround = world.getSurfaceY(e.position.x, e.position.z) + 1.02;
        if (groundY - currentGround <= 1.35) {
          e.position.x = nx;
          e.position.z = nz;
          e.velocity.y -= 20 * dt;
          e.position.y += e.velocity.y * dt;
          if (e.position.y <= groundY) {
            e.position.y = groundY;
            e.velocity.y = 0;
          }
        } else {
          e.yaw += Math.PI * 0.5;
          e.velocity.x *= -0.4;
          e.velocity.z *= -0.4;
        }
      }

      e.group.position.set(e.position.x, e.position.y, e.position.z);
      e.group.rotation.y = e.yaw;

      const hSpd = Math.hypot(e.velocity.x, e.velocity.z);
      for (let li = 0; li < e.legs.length; li++) {
        e.legs[li].rotation.x = Math.sin(e.phase * 2 + (li % 2) * Math.PI) * Math.min(0.65, hSpd * 0.24);
      }

      if (e.hpBg && e.hpBg.visible) {
        e.hpBg.lookAt(cameraPos.x, cameraPos.y, cameraPos.z);
      }
    }

    // Update dropped pickups
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.age += dt;
      p.mesh.rotation.y += dt * 2.2;
      p.mesh.position.y = p.position.y + Math.sin(p.age * 3.5) * 0.14;
      const d = Math.hypot(p.position.x - playerPos.x, p.position.y - (playerPos.y + 0.8), p.position.z - playerPos.z);
      if (d < 2.2) {
        this.onPickup?.(p.itemId, p.count);
        this.root.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.pickups.splice(i, 1);
      } else if (p.age > 90) {
        this.root.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.pickups.splice(i, 1);
      }
    }

    // Update arrow projectiles
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const a = this.arrows[i];
      a.life -= dt;
      a.velocity.y -= 14 * dt;
      a.position.x += a.velocity.x * dt;
      a.position.y += a.velocity.y * dt;
      a.position.z += a.velocity.z * dt;
      a.mesh.position.set(a.position.x, a.position.y, a.position.z);

      let hit = false;
      for (const e of this.entities) {
        if (e.category === 'npc') continue;
        if (Math.hypot(e.position.x - a.position.x, e.position.y + e.height * 0.5 - a.position.y, e.position.z - a.position.z) < e.radius + 0.55) {
          this.damageEntity(e, a.damage, a.position);
          hit = true;
          break;
        }
      }
      if (hit || a.life <= 0 || world.isSolidAt(a.position.x, a.position.y, a.position.z)) {
        this.root.remove(a.mesh);
        (a.mesh.material as THREE.Material).dispose();
        this.arrows.splice(i, 1);
      }
    }
  }

  clear(): void {
    for (const e of this.entities) this.root.remove(e.group);
    this.entities.length = 0;
    for (const p of this.pickups) {
      this.root.remove(p.mesh);
      (p.mesh.material as THREE.Material).dispose();
    }
    this.pickups.length = 0;
    for (const a of this.arrows) {
      this.root.remove(a.mesh);
      (a.mesh.material as THREE.Material).dispose();
    }
    this.arrows.length = 0;
    this.villagerSpawned = false;
  }

  dispose(): void {
    this.clear();
    this.scene.remove(this.root);
  }
}
