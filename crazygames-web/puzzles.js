/**
 * Tiered Visual Half-Item & Damaged Tool Forge Puzzles for Vsmart World.
 * - Tier 1 (Lv 1-2): Simple starter tools (Wood Axe, Stone Pick, Camp Torch, Wood Shield)
 * - Tier 2 (Lv 3-4): Upgraded gear (Iron Sword, Steel Hammer, Aegis Shield, Golden Key)
 * - Tier 3 (Lv 5+): Advanced gear (Crystal Pickaxe, Sci-Fi Blaster, Power Gauntlet, Rocket Boots)
 * - Every 5 solved quizzes -> Special Damaged Tool Forge Box!
 */
(function (global) {
  const PUZZLES = [
    // --- TIER 1: SIMPLE STARTER TOOLS ---
    {
      id: "wood_axe",
      tier: 1,
      title: "Fix the Simple Wood Axe",
      rewardLabel: "+45 Coins",
      rewardType: "COINS",
      drawBase(ctx, w, h, completed) {
        ctx.fillStyle = "#8f5a30";
        ctx.fillRect(w * 0.46, h * 0.22, 16, h * 0.68);
        ctx.fillStyle = "#6b401e";
        ctx.fillRect(w * 0.46, h * 0.72, 16, 18);
        if (!completed) {
          ctx.strokeStyle = "#fbbf24";
          ctx.lineWidth = 2.5;
          ctx.setLineDash([5, 4]);
          ctx.strokeRect(w * 0.56, h * 0.18, 48, 44);
          ctx.setLineDash([]);
        } else {
          this.drawOption(ctx, w * 0.56, h * 0.18, 48, 44, 0);
        }
      },
      drawOption(ctx, x, y, w, h, optIdx) {
        ctx.save();
        ctx.translate(x, y);
        if (optIdx === 0) {
          ctx.fillStyle = "#94a3b8";
          ctx.beginPath();
          ctx.moveTo(4, 10); ctx.lineTo(w - 6, 2); ctx.lineTo(w - 2, h - 2); ctx.lineTo(4, h - 10);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#cbd5e1"; ctx.fillRect(w - 9, 4, 5, h - 8);
        } else if (optIdx === 1) {
          ctx.fillStyle = "#f59e0b";
          ctx.beginPath(); ctx.arc(w / 2, h / 2, 16, 0, Math.PI * 2); ctx.fill();
        } else if (optIdx === 2) {
          ctx.fillStyle = "#22c55e"; ctx.fillRect(10, 10, w - 20, h - 20);
        } else {
          ctx.fillStyle = "#ef4444";
          ctx.beginPath(); ctx.moveTo(w / 2, 4); ctx.lineTo(w - 6, h - 6); ctx.lineTo(6, h - 6); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      },
    },
    {
      id: "torch",
      tier: 1,
      title: "Light the Jungle Torch",
      rewardLabel: "+45 Coins",
      rewardType: "COINS",
      drawBase(ctx, w, h, completed) {
        ctx.fillStyle = "#78350f";
        ctx.fillRect(w * 0.45, h * 0.42, 20, h * 0.48);
        ctx.fillStyle = "#475569";
        ctx.fillRect(w * 0.42, h * 0.36, 26, 14);
        if (!completed) {
          ctx.strokeStyle = "#fbbf24";
          ctx.lineWidth = 2.5;
          ctx.setLineDash([5, 4]);
          ctx.strokeRect(w * 0.40, h * 0.12, 38, 40);
          ctx.setLineDash([]);
        } else {
          this.drawOption(ctx, w * 0.40, h * 0.12, 38, 40, 0);
        }
      },
      drawOption(ctx, x, y, w, h, optIdx) {
        ctx.save();
        ctx.translate(x, y);
        if (optIdx === 0) {
          // Flame
          ctx.fillStyle = "#f97316";
          ctx.beginPath(); ctx.moveTo(w / 2, 2); ctx.lineTo(w - 6, h - 4); ctx.lineTo(6, h - 4); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#fde047";
          ctx.beginPath(); ctx.moveTo(w / 2, 12); ctx.lineTo(w - 12, h - 4); ctx.lineTo(12, h - 4); ctx.closePath(); ctx.fill();
        } else if (optIdx === 1) {
          ctx.fillStyle = "#38bdf8"; ctx.fillRect(6, 14, w - 12, 14);
        } else if (optIdx === 2) {
          ctx.fillStyle = "#94a3b8"; ctx.beginPath(); ctx.arc(w / 2, h / 2, 13, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = "#a855f7"; ctx.fillRect(10, 6, 16, h - 12);
        }
        ctx.restore();
      },
    },
    {
      id: "wood_shield",
      tier: 1,
      title: "Build the Oak Shield",
      rewardLabel: "+40 Coins & +20 Shield",
      rewardType: "SHIELD",
      drawBase(ctx, w, h, completed) {
        ctx.fillStyle = "#92400e";
        ctx.fillRect(w * 0.28, h * 0.20, 44, h * 0.60);
        ctx.fillStyle = "#d97706";
        ctx.fillRect(w * 0.28, h * 0.45, 44, 12);
        if (!completed) {
          ctx.strokeStyle = "#fbbf24";
          ctx.lineWidth = 2.5;
          ctx.setLineDash([5, 4]);
          ctx.strokeRect(w * 0.50, h * 0.20, 46, h * 0.60);
          ctx.setLineDash([]);
        } else {
          this.drawOption(ctx, w * 0.50, h * 0.20, 46, h * 0.60, 0);
        }
      },
      drawOption(ctx, x, y, w, h, optIdx) {
        ctx.save();
        ctx.translate(x, y);
        if (optIdx === 0) {
          ctx.fillStyle = "#92400e"; ctx.fillRect(2, 2, w - 4, h - 4);
          ctx.fillStyle = "#d97706"; ctx.fillRect(2, h * 0.42, w - 4, 12);
        } else if (optIdx === 1) {
          ctx.fillStyle = "#ef4444"; ctx.beginPath(); ctx.arc(w / 2, h / 2, 16, 0, Math.PI * 2); ctx.fill();
        } else if (optIdx === 2) {
          ctx.fillStyle = "#38bdf8"; ctx.fillRect(8, h * 0.4, w - 16, 10);
        } else {
          ctx.fillStyle = "#22c55e"; ctx.beginPath(); ctx.moveTo(w / 2, 8); ctx.lineTo(w - 8, h - 8); ctx.lineTo(8, h - 8); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      },
    },

    // --- TIER 2: UPGRADED IRON / STEEL TOOLS ---
    {
      id: "sword",
      tier: 2,
      title: "Forge the Iron Sword",
      rewardLabel: "+65 Coins & +25 Shield",
      rewardType: "SHIELD",
      drawBase(ctx, w, h, completed) {
        ctx.fillStyle = "#78350f";
        ctx.fillRect(w * 0.46, h * 0.62, 16, 36);
        ctx.fillStyle = "#f59e0b";
        ctx.fillRect(w * 0.32, h * 0.56, 76, 14);
        ctx.fillRect(w * 0.43, h * 0.84, 22, 10);
        if (!completed) {
          ctx.strokeStyle = "#fbbf24";
          ctx.lineWidth = 2.5;
          ctx.setLineDash([5, 4]);
          ctx.strokeRect(w * 0.43, h * 0.10, 28, 72);
          ctx.setLineDash([]);
        } else {
          this.drawOption(ctx, w * 0.43, h * 0.10, 28, 72, 0);
        }
      },
      drawOption(ctx, x, y, w, h, optIdx) {
        ctx.save();
        ctx.translate(x, y);
        if (optIdx === 0) {
          ctx.fillStyle = "#e2e8f0";
          ctx.beginPath(); ctx.moveTo(w / 2, 2); ctx.lineTo(w - 4, 18); ctx.lineTo(w - 4, h - 2); ctx.lineTo(4, h - 2); ctx.lineTo(4, 18); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#38bdf8"; ctx.fillRect(w / 2 - 2, 16, 4, h - 20);
        } else if (optIdx === 1) {
          ctx.fillStyle = "#dc2626"; ctx.fillRect(4, h * 0.3, w - 8, h * 0.4);
        } else if (optIdx === 2) {
          ctx.strokeStyle = "#a16207"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(w / 2, h / 2, 14, -1.2, 1.2); ctx.stroke();
        } else {
          ctx.fillStyle = "#3b82f6"; ctx.fillRect(4, 8, w - 8, h * 0.55);
        }
        ctx.restore();
      },
    },
    {
      id: "shield",
      tier: 2,
      title: "Restore the Aegis Shield",
      rewardLabel: "+60 Coins & +35 Shield",
      rewardType: "SHIELD",
      drawBase(ctx, w, h, completed) {
        ctx.fillStyle = "#2563eb";
        ctx.beginPath();
        ctx.moveTo(w * 0.50, h * 0.16); ctx.lineTo(w * 0.24, h * 0.24); ctx.lineTo(w * 0.28, h * 0.62); ctx.lineTo(w * 0.50, h * 0.84);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#fbbf24";
        ctx.fillRect(w * 0.45, h * 0.28, 10, 36);
        if (!completed) {
          ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 2.5; ctx.setLineDash([5, 4]);
          ctx.strokeRect(w * 0.52, h * 0.16, 52, 114);
          ctx.setLineDash([]);
        } else {
          this.drawOption(ctx, w * 0.52, h * 0.16, 52, 114, 0);
        }
      },
      drawOption(ctx, x, y, w, h, optIdx) {
        ctx.save();
        ctx.translate(x, y);
        if (optIdx === 0) {
          ctx.fillStyle = "#2563eb";
          ctx.beginPath(); ctx.moveTo(2, 2); ctx.lineTo(w - 4, h * 0.12); ctx.lineTo(w - 10, h * 0.68); ctx.lineTo(2, h - 2); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#fbbf24"; ctx.fillRect(2, h * 0.20, 8, h * 0.44);
        } else if (optIdx === 1) {
          ctx.fillStyle = "#78350f"; ctx.fillRect(w * 0.4, h * 0.2, 12, h * 0.6);
        } else if (optIdx === 2) {
          ctx.fillStyle = "#a855f7"; ctx.beginPath(); ctx.arc(w / 2, h / 2, 16, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = "#cbd5e1"; ctx.fillRect(w * 0.42, 12, 10, h - 24); ctx.fillRect(8, h * 0.42, w - 16, 10);
        }
        ctx.restore();
      },
    },
    {
      id: "key",
      tier: 2,
      title: "Craft the Golden Key",
      rewardLabel: "+75 Coins!",
      rewardType: "COINS",
      drawBase(ctx, w, h, completed) {
        ctx.strokeStyle = "#facc15"; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.arc(w * 0.28, h * 0.50, 22, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = "#facc15"; ctx.fillRect(w * 0.38, h * 0.46, 52, 12);
        if (!completed) {
          ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2.5; ctx.setLineDash([5, 4]);
          ctx.strokeRect(w * 0.62, h * 0.42, 46, 42);
          ctx.setLineDash([]);
        } else {
          this.drawOption(ctx, w * 0.62, h * 0.42, 46, 42, 0);
        }
      },
      drawOption(ctx, x, y, w, h, optIdx) {
        ctx.save();
        ctx.translate(x, y);
        if (optIdx === 0) {
          ctx.fillStyle = "#facc15";
          ctx.fillRect(2, 6, w - 6, 10); ctx.fillRect(10, 16, 8, 16); ctx.fillRect(26, 16, 8, 20);
        } else if (optIdx === 1) {
          ctx.fillStyle = "#cbd5e1"; ctx.beginPath(); ctx.moveTo(6, 4); ctx.lineTo(w - 6, 18); ctx.lineTo(6, h - 4); ctx.closePath(); ctx.fill();
        } else if (optIdx === 2) {
          ctx.fillStyle = "#ef4444"; ctx.beginPath(); ctx.arc(w / 2, h / 2, 14, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = "#38bdf8"; ctx.fillRect(6, 10, 12, 22); ctx.fillRect(18, 6, 18, 14);
        }
        ctx.restore();
      },
    },

    // --- TIER 3: ADVANCED / SCI-FI GEAR ---
    {
      id: "pickaxe",
      tier: 3,
      title: "Build the Crystal Pickaxe",
      rewardLabel: "+90 Coins!",
      rewardType: "COINS",
      drawBase(ctx, w, h, completed) {
        ctx.fillStyle = "#8f5a30"; ctx.fillRect(w * 0.46, h * 0.25, 16, h * 0.65);
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath(); ctx.moveTo(w * 0.50, h * 0.24); ctx.lineTo(w * 0.20, h * 0.36); ctx.lineTo(w * 0.26, h * 0.44); ctx.lineTo(w * 0.50, h * 0.35); ctx.closePath(); ctx.fill();
        if (!completed) {
          ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 2.5; ctx.setLineDash([5, 4]);
          ctx.strokeRect(w * 0.54, h * 0.22, 56, 38);
          ctx.setLineDash([]);
        } else {
          this.drawOption(ctx, w * 0.54, h * 0.22, 56, 38, 0);
        }
      },
      drawOption(ctx, x, y, w, h, optIdx) {
        ctx.save();
        ctx.translate(x, y);
        if (optIdx === 0) {
          ctx.fillStyle = "#38bdf8";
          ctx.beginPath(); ctx.moveTo(2, 4); ctx.lineTo(w - 4, h - 10); ctx.lineTo(w - 14, h - 2); ctx.lineTo(2, 18); ctx.closePath(); ctx.fill();
        } else if (optIdx === 1) {
          ctx.fillStyle = "#22c55e"; ctx.fillRect(10, 6, w - 20, h - 12);
        } else if (optIdx === 2) {
          ctx.strokeStyle = "#facc15"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(w / 2, h / 2, 13, 0, Math.PI * 2); ctx.stroke();
        } else {
          ctx.fillStyle = "#f43f5e"; ctx.beginPath(); ctx.moveTo(w / 2, 4); ctx.lineTo(w - 8, h - 6); ctx.lineTo(8, h - 6); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      },
    },
    {
      id: "blaster",
      tier: 3,
      title: "Assemble the Plasma Blaster",
      rewardLabel: "+100 Coins & +30 Shield",
      rewardType: "SHIELD",
      drawBase(ctx, w, h, completed) {
        ctx.fillStyle = "#334155"; ctx.fillRect(w * 0.22, h * 0.44, 22, 46);
        ctx.fillStyle = "#1e293b"; ctx.fillRect(w * 0.20, h * 0.34, 62, 28);
        ctx.fillStyle = "#38bdf8"; ctx.fillRect(w * 0.28, h * 0.40, 28, 8);
        if (!completed) {
          ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 2.5; ctx.setLineDash([5, 4]);
          ctx.strokeRect(w * 0.56, h * 0.32, 54, 30);
          ctx.setLineDash([]);
        } else {
          this.drawOption(ctx, w * 0.56, h * 0.32, 54, 30, 0);
        }
      },
      drawOption(ctx, x, y, w, h, optIdx) {
        ctx.save();
        ctx.translate(x, y);
        if (optIdx === 0) {
          ctx.fillStyle = "#475569"; ctx.fillRect(2, 6, w - 12, h - 12);
          ctx.fillStyle = "#22d3ee"; ctx.fillRect(w - 12, 4, 10, h - 8);
        } else if (optIdx === 1) {
          ctx.fillStyle = "#22c55e"; ctx.beginPath(); ctx.ellipse(w / 2, h / 2, w * 0.35, h * 0.28, 0.3, 0, Math.PI * 2); ctx.fill();
        } else if (optIdx === 2) {
          ctx.fillStyle = "#94a3b8"; ctx.fillRect(10, 4, w - 20, h - 8);
        } else {
          ctx.fillStyle = "#facc15"; ctx.beginPath(); ctx.moveTo(w / 2, 2); ctx.lineTo(w - 8, h / 2); ctx.lineTo(w / 2, h - 2); ctx.lineTo(8, h / 2); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      },
    },
  ];

  // Special Damaged Tool Forge Box (Spawns every 5 solved quizzes!)
  const TOOL_FORGE_PUZZLES = [
    {
      id: "forge_blaster",
      title: "DAMAGED TOOL! Repair Turbo Blaster",
      rewardLabel: "Turbo Blaster Upgrade + 120 Coins!",
      upgradeId: "blaster_mk2",
      drawBase(ctx, w, h, completed) {
        // Broken / cracked blaster frame
        ctx.fillStyle = "#334155"; ctx.fillRect(w * 0.20, h * 0.45, 22, 44);
        ctx.fillStyle = "#475569"; ctx.fillRect(w * 0.18, h * 0.34, 62, 28);
        // Crack lines on damaged tool
        if (!completed) {
          ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.moveTo(w * 0.30, h * 0.36); ctx.lineTo(w * 0.40, h * 0.46); ctx.lineTo(w * 0.35, h * 0.56); ctx.stroke();
          ctx.strokeStyle = "#facc15"; ctx.setLineDash([5, 4]);
          ctx.strokeRect(w * 0.54, h * 0.30, 62, 34);
          ctx.setLineDash([]);
        } else {
          this.drawOption(ctx, w * 0.54, h * 0.30, 62, 34, 0);
          ctx.fillStyle = "#22d3ee"; ctx.fillRect(w * 0.24, h * 0.40, 32, 8);
        }
      },
      drawOption(ctx, x, y, w, h, optIdx) {
        ctx.save(); ctx.translate(x, y);
        if (optIdx === 0) {
          // Turbo Plasma Core + Barrel
          ctx.fillStyle = "#f59e0b"; ctx.fillRect(2, 6, w - 16, h - 12);
          ctx.fillStyle = "#22d3ee"; ctx.fillRect(w - 14, 3, 12, h - 6);
        } else if (optIdx === 1) {
          ctx.fillStyle = "#92400e"; ctx.fillRect(8, 12, w - 16, 10);
        } else if (optIdx === 2) {
          ctx.fillStyle = "#22c55e"; ctx.beginPath(); ctx.arc(w / 2, h / 2, 13, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = "#64748b"; ctx.fillRect(14, 4, 14, h - 8);
        }
        ctx.restore();
      },
    },
    {
      id: "forge_boots",
      title: "DAMAGED TOOL! Repair Rocket Boots",
      rewardLabel: "Rocket Boots Upgrade + 120 Coins!",
      upgradeId: "boots_speed",
      drawBase(ctx, w, h, completed) {
        ctx.fillStyle = "#64748b"; ctx.fillRect(w * 0.34, h * 0.24, 34, 52);
        ctx.fillStyle = "#78350f"; ctx.fillRect(w * 0.32, h * 0.56, 54, 24);
        if (!completed) {
          ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.moveTo(w * 0.42, h * 0.30); ctx.lineTo(w * 0.50, h * 0.44); ctx.stroke();
          ctx.strokeStyle = "#facc15"; ctx.setLineDash([5, 4]);
          ctx.strokeRect(w * 0.62, h * 0.48, 44, 36);
          ctx.setLineDash([]);
        } else {
          this.drawOption(ctx, w * 0.62, h * 0.48, 44, 36, 0);
        }
      },
      drawOption(ctx, x, y, w, h, optIdx) {
        ctx.save(); ctx.translate(x, y);
        if (optIdx === 0) {
          ctx.fillStyle = "#38bdf8"; ctx.fillRect(4, 6, 22, h - 12);
          ctx.fillStyle = "#f97316"; ctx.beginPath(); ctx.moveTo(26, 8); ctx.lineTo(w - 2, h / 2); ctx.lineTo(26, h - 8); ctx.closePath(); ctx.fill();
        } else if (optIdx === 1) {
          ctx.fillStyle = "#ef4444"; ctx.fillRect(10, 10, w - 20, h - 20);
        } else if (optIdx === 2) {
          ctx.fillStyle = "#facc15"; ctx.beginPath(); ctx.arc(w / 2, h / 2, 13, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = "#22c55e"; ctx.fillRect(4, h * 0.4, w - 8, 8);
        }
        ctx.restore();
      },
    },
  ];

  let lastId = "";

  function nextPuzzle(level = 1, isToolForge = false) {
    if (isToolForge) {
      const base = TOOL_FORGE_PUZZLES[Math.floor(Math.random() * TOOL_FORGE_PUZZLES.length)];
      const order = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
      return { puzzle: base, order, correctButtonIndex: order.indexOf(0), isToolForge: true };
    }
    const maxTier = level >= 5 ? 3 : level >= 3 ? 2 : 1;
    const pool = PUZZLES.filter((p) => p.tier <= maxTier && p.id !== lastId);
    const pickPool = pool.length > 0 ? pool : PUZZLES;
    const base = pickPool[Math.floor(Math.random() * pickPool.length)];
    lastId = base.id;
    const order = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
    return { puzzle: base, order, correctButtonIndex: order.indexOf(0), isToolForge: false };
  }

  function renderMain(canvas, puzzle, completed) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const grad = ctx.createRadialGradient(
      canvas.width / 2, canvas.height / 2, 10,
      canvas.width / 2, canvas.height / 2, canvas.width * 0.55
    );
    grad.addColorStop(0, completed ? "rgba(34,197,94,0.32)" : "rgba(250,204,21,0.20)");
    grad.addColorStop(1, "rgba(15,23,42,0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    puzzle.drawBase(ctx, canvas.width, canvas.height, completed);
  }

  function renderOption(canvas, puzzle, optIdx) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    puzzle.drawOption(ctx, 6, 6, canvas.width - 12, canvas.height - 12, optIdx);
  }

  global.VsmartPuzzles = { nextPuzzle, renderMain, renderOption };
})(window);
