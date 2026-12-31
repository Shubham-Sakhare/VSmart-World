# Vsmart World — CrazyGames Upload & QA Guide

## Upload File
Upload **`vsmart-world-crazygames.zip`** directly in the CrazyGames Developer Portal (**Builds -> Upload Build**).
- `index.html` is at the root of the zip.
- Total size is ~94 KB (6 files, well below the 20 MB mobile homepage & 50 MB initial / 250 MB max / 1500 file limits).
- Only relative paths (`./`) are used.

## Rebuild Zip After Any Edit
```bash
cd crazygames-web
./package-crazygames.sh
```

## CrazyGames QA Checklist (Verified Against Official Docs)
- **SDK v3 Initialization:** `CrazyGames.SDK.init()` checks `SDK.environment` (`"crazygames"` or `"local"`) and calls `loadingStart()` / `loadingStop()`.
- **Gameplay Lifecycle:** `gameplayStart()` on entering world/resume, `gameplayStop()` on pause, lobby, shop, puzzle, and game over.
- **No Prohibited Fullscreen Button:** Fullscreen is handled by CrazyGames' own frame (custom in-game fullscreen button removed).
- **Device Detection:** Uses `SDK.user.systemInfo.device.type` (never `ontouchstart` / `maxTouchPoints`) so touchscreen laptops do not see mobile controls.
- **Legibility & Mobile Safe Areas:** All text is `>= 11px` at `800x450`, `user-select: none` is applied, and `viewport-fit=cover` + `env(safe-area-inset-*)` are configured.
- **iOS Audio & Tab Visibility:** `AudioContext.resume()` is bound to `touchend` / `click`, and `visibilitychange` auto-mutes & pauses.
- **Rewarded Ads:**
  - Lobby / Shop: *Watch Ad: +100 Coins*
  - Pause Menu: *Watch Ad: Full Shield + 75 Coins*
  - Game Over: *Watch Ad: Revive Full HP & Shield*
- **Midgame Ads:** World switch & every 2nd wave clear (with 90s cooldown).
- **Save Data:** `CrazyGames.SDK.data` with `localStorage` fallback.
