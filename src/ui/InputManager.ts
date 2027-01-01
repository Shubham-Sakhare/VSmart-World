import { detectIsMobile } from '../core/settings';
import type { MoveInput } from '../entities/PlayerController';

/**
 * Unified desktop (WASD + PointerLock + click/drag fallback) and mobile (joystick + swipe look + buttons) input handler.
 */
export class InputManager {
  private keys = new Set<string>();
  private canvas: HTMLCanvasElement;
  private isPlaying = () => false;

  mouseDownLeft = false;
  mouseDownRight = false;
  pointerLocked = false;
  touchMove = { x: 0, y: 0 };
  touchJump = false;
  touchMine = false;
  touchPlace = false;
  touchSprint = false;
  touchCrouch = false;

  private lookTouchId: number | null = null;
  private lastLookX = 0;
  private lastLookY = 0;
  private mouseDragging = false;
  private lastMouseX = 0;
  private lastMouseY = 0;

  mouseSensitivity = 1.0;
  touchSensitivity = 1.2;
  invertY = false;

  onLook?: (dx: number, dy: number) => void;
  onActionLeft?: () => void;
  onActionRight?: () => void;
  onInteract?: () => void;
  onHotbarKey?: (idx: number) => void;
  onWheel?: (dir: number) => void;
  onToggleInventory?: () => void;
  onToggleCrafting?: () => void;
  onTogglePause?: () => void;
  onToggleCamera?: () => void;
  onToggleFly?: () => void;
  onToggleBlueprints?: () => void;
  onToggleQuests?: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
  onPointerLockChange?: (locked: boolean) => void;

  constructor(canvas: HTMLCanvasElement, isPlaying: () => boolean) {
    this.canvas = canvas;
    this.isPlaying = isPlaying;
    this.bindEvents();
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.resetKeys);
    document.addEventListener('pointerlockchange', this.onLockChange);

    this.canvas.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('mousemove', this.onMouseMove);
    this.canvas.addEventListener('contextmenu', this.onContext);
    this.canvas.addEventListener('wheel', this.onWheelEvent, { passive: true });

    // Swipe-to-look touch camera on canvas
    this.canvas.addEventListener('touchstart', this.onTouchStart, { passive: false });
    this.canvas.addEventListener('touchmove', this.onTouchMove, { passive: false });
    this.canvas.addEventListener('touchend', this.onTouchEnd);
    this.canvas.addEventListener('touchcancel', this.onTouchEnd);
  }

  private resetKeys = (): void => {
    this.keys.clear();
    this.mouseDownLeft = false;
    this.mouseDownRight = false;
    this.mouseDragging = false;
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    // Allow typing cleanly inside inputs
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    const code = e.code;
    if (code === 'Escape') {
      this.onTogglePause?.();
      return;
    }
    if (code === 'KeyE') {
      e.preventDefault();
      this.onToggleInventory?.();
      return;
    }
    if (code === 'KeyC' && !e.ctrlKey) {
      this.onToggleCrafting?.();
      return;
    }
    if (code === 'KeyV') {
      this.onToggleCamera?.();
      return;
    }
    if (code === 'KeyB') {
      this.onToggleBlueprints?.();
      return;
    }
    if (code === 'KeyQ') {
      this.onToggleQuests?.();
      return;
    }
    if (code === 'KeyZ' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      this.onUndo?.();
      return;
    }
    if (code === 'KeyY' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      this.onRedo?.();
      return;
    }

    if (!this.isPlaying()) return;

    if (code === 'Space') e.preventDefault();
    if (code === 'KeyF') this.onInteract?.();
    if (code === 'KeyG') this.onToggleFly?.();

    if (code.startsWith('Digit')) {
      const n = Number(code.replace('Digit', ''));
      if (n >= 1 && n <= 9) this.onHotbarKey?.(n - 1);
    }

    this.keys.add(code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onLockChange = (): void => {
    this.pointerLocked = document.pointerLockElement === this.canvas;
    this.onPointerLockChange?.(this.pointerLocked);
  };

  private onMouseDown = (e: MouseEvent): void => {
    if (!this.isPlaying()) return;
    if (!this.pointerLocked && !detectIsMobile()) {
      // Request PointerLock gracefully; fallback dragging also works if iframe blocks it
      try {
        void this.canvas.requestPointerLock?.();
      } catch {
        // fallback drag look
      }
      this.mouseDragging = true;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
    }
    if (e.button === 0) {
      this.mouseDownLeft = true;
      this.onActionLeft?.();
    } else if (e.button === 2) {
      this.mouseDownRight = true;
      this.onActionRight?.();
    }
  };

  private onMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) this.mouseDownLeft = false;
    if (e.button === 2) this.mouseDownRight = false;
    this.mouseDragging = false;
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (!this.isPlaying()) return;
    const scale = 0.0022 * this.mouseSensitivity;
    if (this.pointerLocked) {
      this.onLook?.(e.movementX * scale, e.movementY * scale);
    } else if (this.mouseDragging) {
      const dx = e.clientX - this.lastMouseX;
      const dy = e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      this.onLook?.(dx * scale * 1.4, dy * scale * 1.4);
    }
  };

  private onContext = (e: MouseEvent): void => {
    if (this.isPlaying()) e.preventDefault();
  };

  private onWheelEvent = (e: WheelEvent): void => {
    if (!this.isPlaying()) return;
    this.onWheel?.(e.deltaY > 0 ? 1 : -1);
  };

  private onTouchStart = (e: TouchEvent): void => {
    if (!this.isPlaying()) return;
    for (const t of Array.from(e.changedTouches)) {
      if (this.lookTouchId === null && t.clientX > window.innerWidth * 0.25) {
        this.lookTouchId = t.identifier;
        this.lastLookX = t.clientX;
        this.lastLookY = t.clientY;
      }
    }
  };

  private onTouchMove = (e: TouchEvent): void => {
    if (!this.isPlaying() || this.lookTouchId === null) return;
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier === this.lookTouchId) {
        e.preventDefault();
        const scale = 0.0052 * this.touchSensitivity;
        const dx = t.clientX - this.lastLookX;
        const dy = t.clientY - this.lastLookY;
        this.lastLookX = t.clientX;
        this.lastLookY = t.clientY;
        this.onLook?.(dx * scale, dy * scale);
      }
    }
  };

  private onTouchEnd = (e: TouchEvent): void => {
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier === this.lookTouchId) this.lookTouchId = null;
    }
  };

  sampleMoveInput(): MoveInput {
    let forward = this.touchMove.y;
    let strafe = this.touchMove.x;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) forward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) strafe += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) strafe -= 1;

    return {
      forward: Math.max(-1, Math.min(1, forward)),
      strafe: Math.max(-1, Math.min(1, strafe)),
      jump: this.keys.has('Space') || this.touchJump,
      sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchSprint,
      crouch: this.keys.has('ControlLeft') || this.keys.has('KeyX') || this.touchCrouch,
      flyDown: this.keys.has('ShiftLeft') || this.keys.has('ControlLeft') || this.touchCrouch,
    };
  }

  releasePointerLock(): void {
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    this.resetKeys();
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.resetKeys);
    document.removeEventListener('pointerlockchange', this.onLockChange);
    this.canvas.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    this.canvas.removeEventListener('contextmenu', this.onContext);
    this.canvas.removeEventListener('wheel', this.onWheelEvent);
    this.canvas.removeEventListener('touchstart', this.onTouchStart);
    this.canvas.removeEventListener('touchmove', this.onTouchMove);
    this.canvas.removeEventListener('touchend', this.onTouchEnd);
    this.canvas.removeEventListener('touchcancel', this.onTouchEnd);
  }
}
