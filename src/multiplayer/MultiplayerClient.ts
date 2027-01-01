import * as THREE from 'three';
import type { Vec3 } from '../core/types';
import { PlayerAvatar } from '../entities/PlayerAvatar';

export interface ChatMessage {
  sender: string;
  text: string;
  ts: number;
  system?: boolean;
}

export interface RemotePlayer {
  id: string;
  name: string;
  skinId: string;
  avatar: PlayerAvatar;
  targetPos: Vec3;
  targetYaw: number;
  label?: THREE.Sprite;
}

export type ConnectionState = 'disconnected' | 'connecting' | 'connected' | 'error';

/**
 * Real WebSocket multiplayer client (zero fake bots).
 * Connects to server/index.mjs when configured or user enters a server URL.
 */
export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private scene: THREE.Scene;
  private root = new THREE.Group();
  private remotes = new Map<string, RemotePlayer>();
  private reconnectTimer: number | null = null;
  private lastUrl = '';
  private lastRoom = '';
  private lastName = '';
  private lastSkin = 'ranger';
  private manualDisconnect = false;
  private moveAccum = 0;

  state: ConnectionState = 'disconnected';
  roomCode = '';
  selfId = '';
  isOwner = false;
  lastError = '';
  chatLog: ChatMessage[] = [];

  onStateChange?: (state: ConnectionState, info?: string) => void;
  onBlockUpdate?: (x: number, y: number, z: number, blockId: number) => void;
  onChat?: (msg: ChatMessage) => void;
  onEmote?: (playerName: string, emote: string) => void;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.root.name = 'remote_players';
    this.scene.add(this.root);
  }

  connect(serverUrl: string, roomCode: string, playerName: string, skinId: string): void {
    this.disconnect();
    this.manualDisconnect = false;
    this.lastUrl = serverUrl.trim();
    this.lastRoom = roomCode.trim().toUpperCase() || this.generateRoomCode();
    this.lastName = playerName.trim().slice(0, 20) || 'Explorer';
    this.lastSkin = skinId;
    this.roomCode = this.lastRoom;

    if (!/^wss?:\/\//i.test(this.lastUrl)) {
      this.state = 'error';
      this.lastError = 'Server URL must start with ws:// or wss://';
      this.onStateChange?.('error', this.lastError);
      return;
    }

    this.state = 'connecting';
    this.lastError = '';
    this.onStateChange?.('connecting', `Connecting to ${this.lastUrl}…`);

    try {
      const ws = new WebSocket(this.lastUrl);
      this.ws = ws;

      ws.onopen = () => {
        ws.send(JSON.stringify({
          type: 'join',
          room: this.lastRoom,
          name: this.lastName,
          skinId: this.lastSkin,
        }));
      };

      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
          this.handleMessage(msg);
        } catch {
          // ignore malformed frames
        }
      };

      ws.onerror = () => {
        this.lastError = 'WebSocket connection failed. Ensure multiplayer server is running.';
        this.state = 'error';
        this.onStateChange?.('error', this.lastError);
      };

      ws.onclose = () => {
        this.clearRemotes();
        if (!this.manualDisconnect) {
          this.state = 'disconnected';
          this.onStateChange?.('disconnected', 'Disconnected — retrying in 5s…');
          this.reconnectTimer = window.setTimeout(() => {
            if (!this.manualDisconnect && this.lastUrl) {
              this.connect(this.lastUrl, this.lastRoom, this.lastName, this.lastSkin);
            }
          }, 5000);
        } else {
          this.state = 'disconnected';
          this.onStateChange?.('disconnected');
        }
      };
    } catch (err) {
      this.state = 'error';
      this.lastError = err instanceof Error ? err.message : 'Unable to open WebSocket';
      this.onStateChange?.('error', this.lastError);
    }
  }

  disconnect(): void {
    this.manualDisconnect = true;
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.clearRemotes();
    this.state = 'disconnected';
    this.onStateChange?.('disconnected');
  }

  private handleMessage(msg: Record<string, unknown>): void {
    const type = String(msg.type || '');
    if (type === 'joined') {
      this.selfId = String(msg.id ?? '');
      this.roomCode = String(msg.room ?? this.roomCode);
      this.isOwner = Boolean(msg.owner);
      this.state = 'connected';
      this.onStateChange?.('connected', `Room ${this.roomCode}`);
      const sys: ChatMessage = { sender: 'System', text: `Joined room ${this.roomCode}${this.isOwner ? ' (Host)' : ''}.`, ts: Date.now(), system: true };
      this.chatLog.push(sys);
      this.onChat?.(sys);
      if (Array.isArray(msg.players)) {
        for (const p of msg.players as Array<{ id: string; name: string; skinId: string; pos: Vec3; yaw: number }>) {
          if (p.id !== this.selfId) this.upsertRemote(p.id, p.name, p.skinId, p.pos, p.yaw);
        }
      }
      if (Array.isArray(msg.edits)) {
        for (const e of msg.edits as Array<{ x: number; y: number; z: number; blockId: number }>) {
          this.onBlockUpdate?.(e.x, e.y, e.z, e.blockId);
        }
      }
    } else if (type === 'player_join') {
      const id = String(msg.id);
      const name = String(msg.name ?? 'Player');
      this.upsertRemote(id, name, String(msg.skinId ?? 'ranger'), (msg.pos as Vec3) ?? { x: 0, y: 26, z: 0 }, Number(msg.yaw ?? 0));
      const sys: ChatMessage = { sender: 'System', text: `${name} joined the world.`, ts: Date.now(), system: true };
      this.chatLog.push(sys);
      this.onChat?.(sys);
    } else if (type === 'player_move') {
      const r = this.remotes.get(String(msg.id));
      if (r && msg.pos) {
        r.targetPos = msg.pos as Vec3;
        r.targetYaw = Number(msg.yaw ?? 0);
      }
    } else if (type === 'player_leave') {
      const id = String(msg.id);
      const r = this.remotes.get(id);
      if (r) {
        this.root.remove(r.avatar.group);
        this.remotes.delete(id);
      }
    } else if (type === 'block_set') {
      this.onBlockUpdate?.(Number(msg.x), Number(msg.y), Number(msg.z), Number(msg.blockId));
    } else if (type === 'chat') {
      const c: ChatMessage = { sender: String(msg.sender ?? 'Player'), text: String(msg.text ?? ''), ts: Date.now() };
      this.chatLog.push(c);
      if (this.chatLog.length > 60) this.chatLog.shift();
      this.onChat?.(c);
    } else if (type === 'emote') {
      this.onEmote?.(String(msg.sender ?? 'Player'), String(msg.emote ?? 'wave'));
    } else if (type === 'error') {
      this.lastError = String(msg.message ?? 'Server rejected action');
      this.onChat?.({ sender: 'Server', text: this.lastError, ts: Date.now(), system: true });
    }
  }

  private upsertRemote(id: string, name: string, skinId: string, pos: Vec3, yaw: number): void {
    let r = this.remotes.get(id);
    if (!r) {
      const avatar = new PlayerAvatar(skinId);
      avatar.group.position.set(pos.x, pos.y, pos.z);
      const label = this.makeNameSprite(name);
      label.position.set(0, 2.35, 0);
      avatar.group.add(label);
      this.root.add(avatar.group);
      r = { id, name, skinId, avatar, targetPos: { ...pos }, targetYaw: yaw, label };
      this.remotes.set(id, r);
    } else {
      r.targetPos = { ...pos };
      r.targetYaw = yaw;
    }
  }

  private makeNameSprite(text: string): THREE.Sprite {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 48;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = 'rgba(15, 23, 32, 0.72)';
    ctx.fillRect(16, 8, 224, 32);
    ctx.font = 'bold 20px sans-serif';
    ctx.fillStyle = '#f2f7fa';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text.slice(0, 16), 128, 25);
    const tex = new THREE.CanvasTexture(c);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
    sprite.scale.set(2.2, 0.42, 1);
    return sprite;
  }

  sendMove(dt: number, pos: Vec3, yaw: number): void {
    if (this.state !== 'connected' || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.moveAccum += dt;
    if (this.moveAccum < 0.08) return;
    this.moveAccum = 0;
    this.ws.send(JSON.stringify({
      type: 'move',
      pos: { x: +pos.x.toFixed(2), y: +pos.y.toFixed(2), z: +pos.z.toFixed(2) },
      yaw: +yaw.toFixed(2),
    }));
  }

  sendBlockSet(x: number, y: number, z: number, blockId: number): void {
    if (this.state !== 'connected' || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'block_set', x: Math.floor(x), y: Math.floor(y), z: Math.floor(z), blockId }));
  }

  sendChat(text: string): void {
    const clean = text.trim().slice(0, 160);
    if (!clean || this.state !== 'connected' || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'chat', text: clean }));
  }

  sendEmote(emote: 'wave' | 'cheer' | 'build'): void {
    if (this.state !== 'connected' || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'emote', emote }));
  }

  update(dt: number): void {
    for (const r of this.remotes.values()) {
      const g = r.avatar.group;
      const dx = r.targetPos.x - g.position.x;
      const dy = r.targetPos.y - g.position.y;
      const dz = r.targetPos.z - g.position.z;
      const speed = Math.hypot(dx, dz) * 8;
      const alpha = Math.min(1, dt * 10);
      g.position.x += dx * alpha;
      g.position.y += dy * alpha;
      g.position.z += dz * alpha;
      g.rotation.y += (r.targetYaw - g.rotation.y) * alpha;
      r.avatar.animate(dt, speed, false, false);
    }
  }

  getPlayerCount(): number {
    return this.state === 'connected' ? this.remotes.size + 1 : 1;
  }

  generateRoomCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  private clearRemotes(): void {
    for (const r of this.remotes.values()) this.root.remove(r.avatar.group);
    this.remotes.clear();
  }

  dispose(): void {
    this.disconnect();
    this.scene.remove(this.root);
  }
}
