# VSMART WORLD — CrazyGames Submission Kit

## Store Metadata
- **Title (≤ 35 chars):** `VSMART WORLD`
- **Genre:** Sandbox / Adventure / Survival / Building
- **Engine:** HTML5 (`dist/` unzipped folder uploaded directly)
- **Mobile Support:** Yes (auto-detected virtual joystick, swipe camera, touch action buttons)
- **SDK:** CrazyGames HTML5 SDK v3 (`src/sdk/CrazyGamesSDK.ts`)

## Game Description
Explore an infinite procedural 3D voxel world in **VSMART WORLD**! Gather resources, mine rare Aether Diamonds and Star Crystals, craft 46+ recipes including tools, weapons, armor, and functional machinery, build dream structures using Creative Mode blueprints, trade with village NPCs, and defend yourself against night creatures and the mighty Crystal Golem boss.

Switch seamlessly between **Survival** and **Creative** modes, customize difficulty, enjoy dynamic day/night cycles and weather, save multiple worlds in your browser with IndexedDB, and connect with friends via the WebSocket multiplayer server.

## Controls
**Desktop:**
- `WASD` / Arrow Keys — Move
- `Mouse` — Look (Pointer Lock or drag fallback)
- `Space` — Jump / Swim up / Fly up
- `Shift` — Sprint / Fly down
- `Ctrl` / `X` — Crouch
- `Left Click` — Mine / Attack / Shoot bow
- `Right Click` — Place block / Eat food / Interact
- `F` — Interact (Chest, Furnace, Bench, Door, Switch, Lamp, Cot, NPC Trade)
- `1–9` / Scroll — Select hotbar slot
- `E` — Inventory & Equipment
- `C` — Quick Crafting
- `B` — Building Blueprints & Undo/Redo
- `Q` — Quests, Daily Challenges, Achievements & Boss
- `V` — Toggle First / Third-Person Camera
- `G` — Toggle Flight (Creative Mode)
- `Esc` — Pause

**Mobile:**
- Left Virtual Joystick — Move
- Right Screen Swipe — Camera Look
- `MINE`, `PLACE`, `USE`, `JUMP` touch buttons

## Store Media Assets (`crazygames-assets/`)
- `vsmart_cover_16x9.jpg` — Landscape cover (resize/export to `1920×1080` if required by portal)
- `vsmart_cover_1x1.jpg` — Square icon cover (`800×800`)
- `vsmart_cover_2x3.jpg` — Portrait cover (`800×1200`)

## Pre-Submission Checklist
1. Run `npm run build` and verify `dist/` has `index.html` at its root with relative `./assets/` paths.
2. Confirm total `dist/` size is well under CrazyGames' limits (target < 2 MB initial download; mobile cap is 20 MB).
3. Test `dist/` on https://www.crazygames.com/preview for SDK events, audio mute sync, and iframe resizing.
4. For **Basic Launch**: remember CrazyGames disallows ads during Basic Launch — keep ad buttons disabled automatically or only trigger after graduating to Full Launch.
5. Upload the **unzipped `dist/` folder contents** (not a `.zip` archive).
6. Select **Game engine = HTML5** first before toggling save-progress / mobile / mute checkboxes.
