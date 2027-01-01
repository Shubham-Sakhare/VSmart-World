# VSMART WORLD

An original, polished, modular **3D Open-World Voxel Sandbox** game built for desktop and mobile browsers with **Three.js + TypeScript + Vite**, prepared for **CrazyGames HTML5/WebGL**.

## Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Typecheck & production build (outputs to dist/)
npm run build

# Run automated unit tests (Vitest)
npm test
```

## Optional Multiplayer Server

VSMART WORLD ships with a real authoritative Node.js WebSocket server (`server/index.mjs`) — no fake bots.

```bash
cd server
npm install
npm start
# Listening on ws://localhost:8787
```

Open the **Multiplayer** menu inside VSMART WORLD, enter your server URL (`ws://localhost:8787` or a deployed `wss://` endpoint) and a room code to play with friends.

## Project Structure

- `src/core/` — Types, deterministic PRNG/noise, event bus, settings & adaptive quality, local analytics
- `src/world/` — Block registry (54 blocks), procedural 8×8 texture atlas, biomes, terrain & structure generator, chunk storage, AO mesher, streaming & raycast
- `src/rendering/` — Three.js renderer, day/night sky, sun/moon/stars, clouds, weather particles, pooled FX particles
- `src/entities/` — Player controller & physics, 3D avatar skins, Animals, NPCs, Enemies, Crystal Golem boss, pickups & arrows
- `src/gameplay/` — Item registry (5 tiers + armor + food), Inventory, Crafting & smelting, Survival, Creative tools & Blueprints, Chests/Furnaces/Switches, Quests/Achievements/Daily Challenges
- `src/save/` — IndexedDB multi-slot save/load with fallback, checksum verification, migration, import/export
- `src/multiplayer/` — Real WebSocket client + `server/index.mjs` authoritative server
- `src/audio/` — Procedural Web Audio API SFX & ambient music
- `src/sdk/` — Defensive CrazyGames HTML5 SDK v3 bridge
- `src/ui/` — Responsive menu, HUD, minimap, modals, procedural icon renderer, desktop/mobile input manager
- `tests/` — Vitest unit test suite
- `crazygames-assets/` — Original cover art assets (kept outside `dist/`)

## Documentation
- [DEVELOPMENT_STATUS.md](./DEVELOPMENT_STATUS.md)
- [FEATURE_CHECKLIST.md](./FEATURE_CHECKLIST.md)
- [BUG_REPORT.md](./BUG_REPORT.md)
- [CRAZYGAMES_SUBMISSION.md](./CRAZYGAMES_SUBMISSION.md)
