import * as THREE from 'three';

export interface AvatarSkin {
  id: string;
  name: string;
  cost: number;
  shirt: string;
  pants: string;
  hair: string;
  skin: string;
  accent: string;
}

export const AVATAR_SKINS: AvatarSkin[] = [
  { id: 'ranger', name: 'Sky Ranger', cost: 0, shirt: '#2b8a88', pants: '#324252', hair: '#4a3222', skin: '#e8bc96', accent: '#f0b13b' },
  { id: 'nomad', name: 'Amber Nomad', cost: 0, shirt: '#d48836', pants: '#4f3a2c', hair: '#2a221d', skin: '#c98e62', accent: '#28a6a4' },
  { id: 'frost', name: 'Frost Scout', cost: 150, shirt: '#4c7ea8', pants: '#273445', hair: '#dce7f2', skin: '#efd0b8', accent: '#62e6e0' },
  { id: 'solar', name: 'Solar Builder', cost: 300, shirt: '#e6b43c', pants: '#2e3540', hair: '#5a301f', skin: '#b57b52', accent: '#ff6d4a' },
  { id: 'starlight', name: 'Star Weaver', cost: 500, shirt: '#1f9e83', pants: '#1f2933', hair: '#f4d36e', skin: '#e8c4a4', accent: '#6af5d4' },
];

export function getSkin(id: string): AvatarSkin {
  return AVATAR_SKINS.find((s) => s.id === id) ?? AVATAR_SKINS[0];
}

/**
 * Original stylized blocky 3D character used for 3rd-person view and remote multiplayer avatars.
 */
export class PlayerAvatar {
  readonly group = new THREE.Group();
  private head: THREE.Mesh;
  private body: THREE.Mesh;
  private leftArm: THREE.Mesh;
  private rightArm: THREE.Mesh;
  private leftLeg: THREE.Mesh;
  private rightLeg: THREE.Mesh;
  private hair: THREE.Mesh;
  private badge: THREE.Mesh;
  private walkPhase = 0;
  private swingTimer = 0;

  constructor(skinId = 'ranger') {
    const skin = getSkin(skinId);
    const mat = (c: string) => new THREE.MeshLambertMaterial({ color: c });

    this.body = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.72, 0.3), mat(skin.shirt));
    this.body.position.set(0, 1.06, 0);
    this.body.castShadow = true;

    this.badge = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.32), mat(skin.accent));
    this.badge.position.set(0.12, 0.18, 0);
    this.body.add(this.badge);

    this.head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), mat(skin.skin));
    this.head.position.set(0, 1.65, 0);
    this.head.castShadow = true;

    this.hair = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.17, 0.49), mat(skin.hair));
    this.hair.position.set(0, 0.19, 0);
    this.head.add(this.hair);

    // Eyes
    const eyeMat = new THREE.MeshBasicMaterial({ color: '#1b222c' });
    const leftEye = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.04), eyeMat);
    leftEye.position.set(-0.1, 0.02, -0.23);
    const rightEye = leftEye.clone();
    rightEye.position.x = 0.1;
    this.head.add(leftEye, rightEye);

    this.leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.66, 0.22), mat(skin.shirt));
    this.leftArm.position.set(-0.37, 1.08, 0);
    this.leftArm.castShadow = true;

    this.rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.66, 0.22), mat(skin.shirt));
    this.rightArm.position.set(0.37, 1.08, 0);
    this.rightArm.castShadow = true;

    this.leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.68, 0.24), mat(skin.pants));
    this.leftLeg.position.set(-0.14, 0.34, 0);
    this.leftLeg.castShadow = true;

    this.rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.68, 0.24), mat(skin.pants));
    this.rightLeg.position.set(0.14, 0.34, 0);
    this.rightLeg.castShadow = true;

    this.group.add(this.body, this.head, this.leftArm, this.rightArm, this.leftLeg, this.rightLeg);
  }

  setSkin(skinId: string): void {
    const skin = getSkin(skinId);
    (this.body.material as THREE.MeshLambertMaterial).color.set(skin.shirt);
    (this.leftArm.material as THREE.MeshLambertMaterial).color.set(skin.shirt);
    (this.rightArm.material as THREE.MeshLambertMaterial).color.set(skin.shirt);
    (this.leftLeg.material as THREE.MeshLambertMaterial).color.set(skin.pants);
    (this.rightLeg.material as THREE.MeshLambertMaterial).color.set(skin.pants);
    (this.head.material as THREE.MeshLambertMaterial).color.set(skin.skin);
    (this.hair.material as THREE.MeshLambertMaterial).color.set(skin.hair);
    (this.badge.material as THREE.MeshLambertMaterial).color.set(skin.accent);
  }

  triggerSwing(): void {
    this.swingTimer = 0.22;
  }

  animate(dt: number, speed: number, crouching: boolean, swimming: boolean): void {
    if (speed > 0.2) {
      this.walkPhase += dt * Math.min(14, speed * 2.1);
    } else {
      this.walkPhase *= 0.85;
    }
    const amp = Math.min(0.85, speed * 0.14);
    const swing = Math.sin(this.walkPhase) * amp;

    this.leftLeg.rotation.x = swing;
    this.rightLeg.rotation.x = -swing;
    this.leftArm.rotation.x = -swing * 0.85;
    this.rightArm.rotation.x = swing * 0.85;

    if (this.swingTimer > 0) {
      this.swingTimer = Math.max(0, this.swingTimer - dt);
      const t = this.swingTimer / 0.22;
      this.rightArm.rotation.x = -1.4 * Math.sin(t * Math.PI);
    }

    const crouchOffset = crouching ? -0.25 : 0;
    this.body.position.y = 1.06 + crouchOffset;
    this.head.position.y = 1.65 + crouchOffset;
    this.leftArm.position.y = 1.08 + crouchOffset;
    this.rightArm.position.y = 1.08 + crouchOffset;

    this.group.rotation.x = swimming ? -0.65 : 0;
  }
}
