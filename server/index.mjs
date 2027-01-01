/**
 * VSMART WORLD — Authoritative WebSocket Multiplayer Server
 * Features:
 * - Room creation & joining by room code
 * - Player ownership & basic permissions
 * - Authoritative block validation (bounds, valid blockId, rate limiting)
 * - Movement sanity clamping (prevents teleport cheats)
 * - Chat sanitization & emotes
 */
import { WebSocketServer } from 'ws';

const PORT = Number(process.env.PORT || 8787);
const MAX_PLAYERS_PER_ROOM = 16;
const MAX_BLOCK_ID = 60;
const CHUNK_HEIGHT = 64;

/** @type {Map<string, { ownerId: string, players: Map<string, any>, edits: Map<string, any>, createdAt: number }>} */
const rooms = new Map();
let seq = 1;

function getRoom(code) {
  const clean = String(code || 'PUBLIC').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12) || 'PUBLIC';
  let r = rooms.get(clean);
  if (!r) {
    r = { ownerId: '', players: new Map(), edits: new Map(), createdAt: Date.now() };
    rooms.set(clean, r);
  }
  return { code: clean, room: r };
}

function broadcast(room, payload, excludeId = null) {
  const data = JSON.stringify(payload);
  for (const [id, p] of room.players.entries()) {
    if (id !== excludeId && p.ws.readyState === 1) {
      p.ws.send(data);
    }
  }
}

const wss = new WebSocketServer({ port: PORT });
console.log(`[VSMART WORLD Server] Listening on ws://localhost:${PORT}`);

wss.on('connection', (ws) => {
  const id = `p_${seq++}`;
  let currentRoomCode = '';
  let currentRoom = null;
  let lastEditAt = 0;
  let lastChatAt = 0;
  let lastMoveAt = 0;

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(String(raw));
    } catch {
      return;
    }
    const type = String(msg?.type || '');

    if (type === 'join') {
      const { code, room } = getRoom(msg.room);
      if (room.players.size >= MAX_PLAYERS_PER_ROOM) {
        ws.send(JSON.stringify({ type: 'error', message: 'Room is full.' }));
        return;
      }
      currentRoomCode = code;
      currentRoom = room;
      if (!room.ownerId) room.ownerId = id;

      const player = {
        id,
        name: String(msg.name || 'Explorer').trim().slice(0, 20) || 'Explorer',
        skinId: String(msg.skinId || 'ranger').slice(0, 16),
        pos: { x: 0.5, y: 26, z: 4.5 },
        yaw: 0,
        ws,
      };
      room.players.set(id, player);

      ws.send(JSON.stringify({
        type: 'joined',
        id,
        room: code,
        owner: room.ownerId === id,
        players: Array.from(room.players.values()).map((p) => ({
          id: p.id, name: p.name, skinId: p.skinId, pos: p.pos, yaw: p.yaw,
        })),
        edits: Array.from(room.edits.values()).slice(-500),
      }));

      broadcast(room, {
        type: 'player_join',
        id, name: player.name, skinId: player.skinId, pos: player.pos, yaw: player.yaw,
      }, id);
      return;
    }

    if (!currentRoom) return;
    const player = currentRoom.players.get(id);
    if (!player) return;

    if (type === 'move') {
      const now = Date.now();
      if (now - lastMoveAt < 40) return;
      lastMoveAt = now;
      const p = msg.pos;
      if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.z)) return;
      // Reject extreme single-tick teleports (> 24 blocks)
      const jump = Math.hypot(p.x - player.pos.x, p.y - player.pos.y, p.z - player.pos.z);
      if (jump > 24 && Math.hypot(player.pos.x, player.pos.z) > 1) return;
      player.pos = { x: p.x, y: Math.max(0, Math.min(CHUNK_HEIGHT + 24, p.y)), z: p.z };
      player.yaw = Number.isFinite(msg.yaw) ? msg.yaw : player.yaw;
      broadcast(currentRoom, { type: 'player_move', id, pos: player.pos, yaw: player.yaw }, id);
    } else if (type === 'block_set') {
      const now = Date.now();
      if (now - lastEditAt < 45) return; // rate limit edits
      lastEditAt = now;
      const x = Math.floor(Number(msg.x));
      const y = Math.floor(Number(msg.y));
      const z = Math.floor(Number(msg.z));
      const blockId = Math.floor(Number(msg.blockId));
      if (![x, y, z, blockId].every(Number.isFinite)) return;
      if (y < 1 || y >= CHUNK_HEIGHT - 1 || blockId < 0 || blockId > MAX_BLOCK_ID) {
        ws.send(JSON.stringify({ type: 'error', message: 'Invalid block edit rejected by server.' }));
        return;
      }
      // Basic reach check (16 blocks)
      if (Math.hypot(x - player.pos.x, y - player.pos.y, z - player.pos.z) > 16) {
        ws.send(JSON.stringify({ type: 'error', message: 'Block edit out of range.' }));
        return;
      }
      currentRoom.edits.set(`${x},${y},${z}`, { x, y, z, blockId });
      broadcast(currentRoom, { type: 'block_set', x, y, z, blockId }, id);
    } else if (type === 'chat') {
      const now = Date.now();
      if (now - lastChatAt < 500) return;
      lastChatAt = now;
      const text = String(msg.text || '').replace(/[\r\n\t]/g, ' ').trim().slice(0, 160);
      if (!text) return;
      broadcast(currentRoom, { type: 'chat', sender: player.name, text });
    } else if (type === 'emote') {
      const emote = ['wave', 'cheer', 'build'].includes(String(msg.emote)) ? String(msg.emote) : 'wave';
      broadcast(currentRoom, { type: 'emote', sender: player.name, emote });
    }
  });

  ws.on('close', () => {
    if (!currentRoom) return;
    currentRoom.players.delete(id);
    if (currentRoom.ownerId === id) {
      const nextOwner = currentRoom.players.keys().next().value;
      currentRoom.ownerId = nextOwner || '';
    }
    broadcast(currentRoom, { type: 'player_leave', id });
    if (currentRoom.players.size === 0 && currentRoomCode !== 'PUBLIC') {
      rooms.delete(currentRoomCode);
    }
  });
});
