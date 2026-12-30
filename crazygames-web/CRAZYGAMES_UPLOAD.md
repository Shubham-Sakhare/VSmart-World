# Vsmart World — CrazyGames Upload & QA Guide

## Upload File
Upload **`vsmart-world-crazygames.zip`** directly in the CrazyGames Developer Portal (**Builds -> Upload Build**).
- `index.html` is at the root of the zip.
- Total size is ~68 KB with zero external asset/CDN dependencies (except `crazygames-sdk-v3.js`).

## Rebuild Zip After Any Edit
```bash
cd crazygames-web
./package-crazygames.sh
```

## CrazyGames QA Checklist (Already Implemented)
- **SDK v3 Initialization:** `CrazyGames.SDK.init()` with `loadingStart()` / `loadingStop()`.
- **Gameplay Lifecycle:** `gameplayStart()` on entering world/resume, `gameplayStop()` on pause, lobby, shop, quiz, and game over.
- **Rewarded Ads:**
  - Lobby / Shop: *Watch Ad: +100 Coins*
  - Pause Menu: *Watch Ad: Full Shield + 75 Coins*
  - Game Over: *Watch Ad: Revive Full HP & Shield*
- **Midgame Ads:** World switch & every 2nd wave clear (with 90s cooldown).
- **Audio & Pause on Ads:** Game loop pauses and Web Audio mutes automatically during ads.
- **Desktop & Mobile Controls:** Pointer Lock + WASD + Space + B/F/E/Z/1-8 on Desktop; Virtual Joystick + Touch buttons on Mobile.
- **Save Data:** `CrazyGames.SDK.data` with `localStorage` fallback.
