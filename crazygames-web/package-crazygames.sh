#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OUT_ZIP="${SCRIPT_DIR}/vsmart-world-crazygames.zip"

rm -f "${OUT_ZIP}"
cd "${SCRIPT_DIR}"
zip -r "${OUT_ZIP}" index.html style.css sdk-bridge.js audio.js puzzles.js game.js

echo "Created CrazyGames upload package: ${OUT_ZIP}"
unzip -l "${OUT_ZIP}"
