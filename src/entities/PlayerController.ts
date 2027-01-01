import * as THREE from 'three';
import type { CameraMode, Vec3 } from '../core/types';
import { CHUNK_HEIGHT } from '../core/types';
import { isClimbableBlock } from '../world/BlockRegistry';
import type { WorldManager } from '../world/WorldManager';
import { PlayerAvatar } from './PlayerAvatar';

export interface MoveInput {
  forward: number; // -1..1
  strafe: number;  // -1..1
  jump: boolean;
  sprint: boolean;
  crouch: boolean;
  flyDown: boolean;
}

export class PlayerController {
  position: Vec3 = { x: 0.5, y: 26, z: 4.5 };
  velocity: Vec3 = { x: 0, y: 0, z: 0 };
  yaw = 0;
  pitch = 0;

  readonly radius = 0.32;
  readonly standingHeight = 1.78;
  readonly crouchHeight = 1.38;

  grounded = false;
  inWater = false;
  headInWater = false;
  climbing = false;
  crouching = false;
  sprinting = false;
  isFlying = false;
  cameraMode: CameraMode = 'first';
  autoJump = false;

  readonly avatar: PlayerAvatar;
  private lastFallY: number | null = null;
  private stepDistAccum = 0;

  onFallDamage?: (damage: number) => void;
  onFootstep?: (x: number, y: number, z: number, inWater: boolean) => void;
  onSplash?: (x: number, y: number, z: number) => void;
  onDistanceMoved?: (delta: number) => void;

  constructor(scene: THREE.Scene, skinId = 'ranger') {
    this.avatar = new PlayerAvatar(skinId);
    this.avatar.group.visible = false;
    scene.add(this.avatar.group);
  }

  getEyeHeight(): number {
    return this.crouching ? 1.24 : 1.62;
  }

  getEyePosition(): Vec3 {
    return {
      x: this.position.x,
      y: this.position.y + this.getEyeHeight(),
      z: this.position.z,
    };
  }

  getLookDirection(): Vec3 {
    const cp = Math.cos(this.pitch);
    return {
      x: -Math.sin(this.yaw) * cp,
      y: Math.sin(this.pitch),
      z: -Math.cos(this.yaw) * cp,
    };
  }

  setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
    this.avatar.group.visible = mode === 'third';
  }

  rotate(deltaYaw: number, deltaPitch: number, invertY = false): void {
    this.yaw -= deltaYaw;
    const sign = invertY ? -1 : 1;
    this.pitch = Math.max(-1.48, Math.min(1.48, this.pitch - deltaPitch * sign));
  }

  private overlapsSolid(world: WorldManager, x: number, y: number, z: number, height: number): boolean {
    const r = this.radius;
    const minX = Math.floor(x - r);
    const maxX = Math.floor(x + r);
    const minY = Math.floor(y);
    const maxY = Math.floor(y + height - 0.02);
    const minZ = Math.floor(z - r);
    const maxZ = Math.floor(z + r);

    for (let by = minY; by <= maxY; by++) {
      for (let bz = minZ; bz <= maxZ; bz++) {
        for (let bx = minX; bx <= maxX; bx++) {
          if (world.isSolidAt(bx, by, bz)) return true;
        }
      }
    }
    return false;
  }

  update(dt: number, input: MoveInput, world: WorldManager, staminaRatio: number, creativeMode: boolean): void {
    const clampedDt = Math.min(0.05, Math.max(0.001, dt));
    const wasInWater = this.inWater;
    this.inWater = world.isWaterAt(this.position.x, this.position.y + 0.5, this.position.z);
    this.headInWater = world.isWaterAt(this.position.x, this.position.y + this.getEyeHeight(), this.position.z);
    this.climbing = isClimbableBlock(world.getBlock(this.position.x, this.position.y + 0.5, this.position.z));

    if (!wasInWater && this.inWater && this.velocity.y < -3) {
      this.onSplash?.(this.position.x, this.position.y + 0.6, this.position.z);
    }

    this.crouching = input.crouch && !this.isFlying && !this.inWater;
    const canSprint = input.sprint && !this.crouching && (creativeMode || staminaRatio > 0.05);
    this.sprinting = canSprint && (Math.abs(input.forward) > 0.1 || Math.abs(input.strafe) > 0.1);

    const height = this.crouching ? this.crouchHeight : this.standingHeight;

    // Movement vector relative to yaw
    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
    let moveX = (-sinY * input.forward + cosY * input.strafe);
    let moveZ = (-cosY * input.forward - sinY * input.strafe);
    const len = Math.hypot(moveX, moveZ);
    if (len > 1) {
      moveX /= len;
      moveZ /= len;
    }

    let speed = 5.4;
    if (this.isFlying) speed = this.sprinting ? 14.5 : 9.2;
    else if (this.inWater) speed = this.sprinting ? 4.4 : 3.2;
    else if (this.crouching) speed = 2.6;
    else if (this.sprinting) speed = 8.4;

    const accel = this.grounded || this.isFlying ? 14 : 6.5;
    this.velocity.x += (moveX * speed - this.velocity.x) * Math.min(1, accel * clampedDt);
    this.velocity.z += (moveZ * speed - this.velocity.z) * Math.min(1, accel * clampedDt);

    // Vertical physics
    if (this.isFlying) {
      let vy = 0;
      if (input.jump) vy = this.sprinting ? 10 : 7;
      if (input.flyDown || input.crouch) vy = this.sprinting ? -10 : -7;
      this.velocity.y += (vy - this.velocity.y) * Math.min(1, 10 * clampedDt);
      this.lastFallY = null;
    } else if (this.climbing) {
      this.velocity.y = input.jump ? 4.2 : input.forward > 0.1 ? 3.5 : input.crouch ? -3.0 : 0;
      this.lastFallY = null;
    } else if (this.inWater) {
      this.velocity.y -= 6.8 * clampedDt;
      if (input.jump) {
        this.velocity.y = Math.min(4.6, this.velocity.y + 18 * clampedDt);
      } else if (input.crouch) {
        this.velocity.y = -3.4;
      }
      this.velocity.y = Math.max(-5, Math.min(4.8, this.velocity.y));
      this.lastFallY = null;
    } else {
      // Standard gravity
      this.velocity.y -= 24.5 * clampedDt;
      if (this.velocity.y < -36) this.velocity.y = -36;
      if (input.jump && this.grounded) {
        this.velocity.y = 8.65;
        this.grounded = false;
      }
    }

    const oldX = this.position.x;
    const oldZ = this.position.z;

    // Axis-separated collision with step-up support
    const nextX = this.position.x + this.velocity.x * clampedDt;
    if (!this.overlapsSolid(world, nextX, this.position.y, this.position.z, height)) {
      this.position.x = nextX;
    } else if (this.grounded && this.autoJump && !this.overlapsSolid(world, nextX, this.position.y + 1.05, this.position.z, height)) {
      this.velocity.y = 7.9;
      this.grounded = false;
    } else {
      this.velocity.x = 0;
    }

    const nextZ = this.position.z + this.velocity.z * clampedDt;
    if (!this.overlapsSolid(world, this.position.x, this.position.y, nextZ, height)) {
      this.position.z = nextZ;
    } else if (this.grounded && this.autoJump && !this.overlapsSolid(world, this.position.x, this.position.y + 1.05, nextZ, height)) {
      this.velocity.y = 7.9;
      this.grounded = false;
    } else {
      this.velocity.z = 0;
    }

    const wasGrounded = this.grounded;
    const nextY = this.position.y + this.velocity.y * clampedDt;
    if (!this.overlapsSolid(world, this.position.x, nextY, this.position.z, height)) {
      this.position.y = nextY;
      this.grounded = false;
      if (!this.isFlying && !this.inWater && this.velocity.y < -1.5 && this.lastFallY === null) {
        this.lastFallY = this.position.y;
      }
    } else {
      if (this.velocity.y < 0) {
        this.grounded = true;
        // Snap cleanly above supporting block top
        const snapY = Math.floor(this.position.y) + 0.001;
        if (!this.overlapsSolid(world, this.position.x, snapY, this.position.z, height)) {
          this.position.y = snapY;
        }
        if (!wasGrounded && this.lastFallY !== null && !creativeMode && !this.isFlying && !this.inWater) {
          const drop = this.lastFallY - this.position.y;
          if (drop > 4.2) {
            const dmg = Math.round((drop - 3.6) * 1.8);
            if (dmg > 0) this.onFallDamage?.(dmg);
          }
        }
        this.lastFallY = null;
      }
      this.velocity.y = 0;
    }

    // Clamp world height ceiling and safety floor
    if (this.position.y < 1.1) {
      this.position.y = 1.1;
      this.velocity.y = 0;
      this.grounded = true;
    }
    if (this.position.y > CHUNK_HEIGHT + 18) {
      this.position.y = CHUNK_HEIGHT + 18;
      this.velocity.y = 0;
    }

    // Track footsteps and distance traveled
    const movedHoriz = Math.hypot(this.position.x - oldX, this.position.z - oldZ);
    if (movedHoriz > 0.001) {
      this.onDistanceMoved?.(movedHoriz);
      if (this.grounded || this.inWater) {
        this.stepDistAccum += movedHoriz;
        if (this.stepDistAccum > (this.sprinting ? 2.1 : 1.75)) {
          this.stepDistAccum = 0;
          this.onFootstep?.(this.position.x, this.position.y - 0.1, this.position.z, this.inWater);
        }
      }
    }

    // Update avatar visuals
    const speedHoriz = Math.hypot(this.velocity.x, this.velocity.z);
    this.avatar.group.position.set(this.position.x, this.position.y, this.position.z);
    this.avatar.group.rotation.y = this.yaw;
    this.avatar.animate(clampedDt, speedHoriz, this.crouching, this.inWater);
  }

  syncCamera(camera: THREE.PerspectiveCamera, world: WorldManager): void {
    const eye = this.getEyePosition();
    if (this.cameraMode === 'first') {
      camera.position.set(eye.x, eye.y, eye.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = this.yaw;
      camera.rotation.x = this.pitch;
      camera.rotation.z = 0;
    } else {
      const look = this.getLookDirection();
      const targetDist = 4.6;
      const hit = world.raycast(eye, { x: -look.x, y: -look.y, z: -look.z }, targetDist);
      const dist = hit ? Math.max(1.2, hit.distance - 0.35) : targetDist;
      camera.position.set(
        eye.x - look.x * dist,
        eye.y - look.y * dist + 0.35,
        eye.z - look.z * dist
      );
      camera.lookAt(eye.x + look.x * 2, eye.y + look.y * 2, eye.z + look.z * 2);
    }
  }

  checkBlockOverlap(bx: number, by: number, bz: number): boolean {
    const h = this.crouching ? this.crouchHeight : this.standingHeight;
    return (
      bx + 1 > this.position.x - this.radius &&
      bx < this.position.x + this.radius &&
      by + 1 > this.position.y &&
      by < this.position.y + h &&
      bz + 1 > this.position.z - this.radius &&
      bz < this.position.z + this.radius
    );
  }
}
