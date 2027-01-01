import * as THREE from 'three';

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  gravity: number;
}

/**
 * Pooled lightweight voxel particle system for mining bursts, placements, splashes, sparks, and hits.
 */
export class ParticleSystem {
  private pool: Particle[] = [];
  private active: Particle[] = [];
  private geom: THREE.BoxGeometry;
  private group = new THREE.Group();
  enabled = true;

  constructor(scene: THREE.Scene, maxParticles = 140) {
    this.geom = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    for (let i = 0; i < maxParticles; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(this.geom, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.pool.push({ mesh, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.6, gravity: 14 });
    }
    scene.add(this.group);
  }

  burst(x: number, y: number, z: number, colorHex: string, count = 10, speed = 3.2, gravity = 15): void {
    if (!this.enabled) return;
    for (let i = 0; i < count; i++) {
      const p = this.pool.pop();
      if (!p) break;
      p.mesh.position.set(
        x + (Math.random() - 0.5) * 0.6,
        y + (Math.random() - 0.5) * 0.6,
        z + (Math.random() - 0.5) * 0.6
      );
      const s = 0.6 + Math.random() * 0.9;
      p.mesh.scale.setScalar(s);
      const mat = p.mesh.material as THREE.MeshBasicMaterial;
      mat.color.set(colorHex);
      mat.opacity = 1;
      p.mesh.visible = true;
      p.vx = (Math.random() - 0.5) * speed * 1.4;
      p.vy = (0.35 + Math.random() * 0.9) * speed;
      p.vz = (Math.random() - 0.5) * speed * 1.4;
      p.maxLife = 0.35 + Math.random() * 0.4;
      p.life = p.maxLife;
      p.gravity = gravity;
      this.active.push(p);
    }
  }

  update(dt: number): void {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const p = this.active[i];
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        this.active.splice(i, 1);
        this.pool.push(p);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 4;
      p.mesh.rotation.y += dt * 3;
      const mat = p.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, p.life / p.maxLife);
    }
  }

  clear(): void {
    while (this.active.length > 0) {
      const p = this.active.pop()!;
      p.mesh.visible = false;
      this.pool.push(p);
    }
  }

  dispose(): void {
    this.clear();
    this.geom.dispose();
    for (const p of this.pool) (p.mesh.material as THREE.Material).dispose();
  }
}
