# Vsmart World — CrazyGames Submission Metadata & Checklist

## Store / Portal Metadata (Copy-Paste Ready)
- **Game Title:** Vsmart World
- **Tagline:** Imagine. Build. Blast SlimeBots. Solve Mystery Boxes!
- **Category:** Adventure / Sandbox (Action, Puzzle)
- **Tags:** `3D`, `Voxel`, `Sandbox`, `Adventure`, `Building`, `Puzzle`, `Shooter`, `Open World`
- **Age Rating:** PEGI 12+ / Family-Friendly
- **Supported Devices:** Desktop (Chrome, Edge, Safari) & Mobile/Tablet (Touch)

## Description
**Vsmart World** is a vibrant 3D voxel open-world sandbox adventure where you explore floating islands, build custom structures, battle bouncy SlimeBots with your sci-fi blaster, and unlock glowing Mystery Boxes!

- **Two Worlds to Explore:** Jump into **Normal Universe** for open-world building & SlimeBot waves, or **Quiz Universe** packed with Mystery Box visual puzzles for bonus coins.
- **Visual Half-Item Mystery Boxes:** Spot glowing purple Sky Beacons on the map and Minimap, walk up to a Mystery Box, and pick the missing piece to complete the weapon or tool! Earn coins & shield boosts on correct answers, or race to find the relocated box if you miss.
- **Build & Play Anytime:** Switch seamlessly between **Play Mode** (blaster combat, star collecting, missions) and **Build Mode** (8-block hotbar, Undo, Fly mode, 1st/3rd person camera).
- **Upgrades & Companion:** Unlock the Turbo Blaster, Rocket Boots, Crystal Shield, and Sparky Pet in the Vsmart Shop!

## Controls
- **Desktop:**
  - `Click Canvas`: Lock mouse for 3D camera look
  - `W A S D` / `Arrow Keys`: Move (`Shift` to Sprint)
  - `Space`: Jump (or Fly Up in Fly Mode; `C` to Fly Down)
  - `Left Click`: Fire Blaster (Play) / Break Block (Build)
  - `Right Click` or `E`: Place Block (Build) / Open Mystery Box
  - `B`: Toggle Play / Build Mode
  - `F`: Toggle Fly Mode
  - `1 - 8`: Select Block
  - `Z`: Undo Last Block Edit
  - `Esc` / `P`: Pause Menu
- **Mobile / Tablet:**
  - Left Virtual Joystick: Move
  - Drag Right Screen: Camera Look
  - On-Screen Buttons: `JUMP`, `FIRE / BREAK`, `PLACE / USE`

## Cover Assets (in `crazygames-web/marketing/`)
- Landscape Cover (16:9): `marketing/cover_landscape_16x9.jpg`
- Square Cover / Icon (1:1): `marketing/cover_square_1x1.jpg`

## CrazyGames Readiness Checklist
- [x] Game HTML5 build successfully exported (`vsmart-world-crazygames.zip`)
- [x] Initial download (~95 KB) & file count (6 files) well within CrazyGames limits
- [x] Desktop & Mobile controls implemented via `SDK.user.systemInfo.device.type`
- [x] English language UI & instructions verified
- [x] 100% original code & procedural/custom assets
- [x] Zero third-party ads or prohibited external links/promotions
- [x] Mute/audio + iOS `AudioContext.resume()` + tab visibility mute working
- [x] CrazyGames SDK v3 integrated (`init`, `loadingStart/Stop`, `gameplayStart/Stop`, `happytime`, `ad`, `banner`, `data`)
- [x] Game cover images generated (`marketing/cover_landscape_16x9.jpg` & `marketing/cover_square_1x1.jpg`)
- [ ] Gameplay video: Record a 20–30s clip in CrazyGames QA Preview (`crazygames.com/preview`) during upload
- [x] Description, category, tags & controls ready (above)
- [x] All critical bugs fixed & verified in browser with zero console errors
