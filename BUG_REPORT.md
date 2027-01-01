# VSMART WORLD — Bug Report & Known Issues

**Last Audited:** 2027-01-01

## Open Issues / Limitations

| ID | Severity | Area | Description | Mitigation / Planned Fix |
|---|---|---|---|---|
| BUG-001 | Info | Multiplayer | No hosted cloud WebSocket server URL is bundled in the static client; connecting to `ws://localhost:8787` fails unless `server/index.mjs` is running locally. | Run `cd server && npm install && npm start`, or deploy `server/index.mjs` behind WSS and share the URL. |
| BUG-002 | Low | World Gen | Trees stay within chunk padding (`2..13`) so canopies never clip at chunk borders, which slightly reduces tree density along chunk edges. | Acceptable visual trade-off for deterministic single-pass chunk generation; cross-chunk decorator queue planned for v1.1. |
| BUG-003 | Low | Rendering | Dynamic point lights for torches/lamps are approximated via emissive vertex tinting rather than per-block WebGL PointLights to maintain mobile FPS. | Planned lightweight baked voxel lightmap pass for v1.1. |
| BUG-004 | Info | CrazyGames | CrazyGames SDK ads only execute inside CrazyGames or its QA preview (`crazygames.com/preview`), gracefully returning unavailable offline/standalone. | Verified fallback path keeps gameplay unblocked in standalone browsers. |

## Resolved During Development
- **Initial Build:** Caught and verified any TypeScript/Vite compilation issues via `npm run typecheck && npm run build`.
- **Save Integrity:** Added checksum verification + safe migration defaults for legacy/corrupted saves.
- **Inventory Safety:** Enforced atomic recipe consumption and anti-negative/anti-duplication clamping in `Inventory.ts` and `CraftingSystem.ts`.
