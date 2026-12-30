/**
 * Visual Half-Item Puzzle Generator for Vsmart World Quiz Chests.
 * Draws an incomplete weapon/tool/gear on a Canvas and 4 visual piece options.
 */
(function (global) {
  const PUZZLES = [
    {
      id: "axe",
      title: "Complete the Battle Axe",
      rewardLabel: "+60 Coins & +25 Shield",
      rewardType: "SHIELD",
      drawBase(ctx, w, h, completed) {
        // Wooden handle
        ctx.fillStyle = "#8f5a30";
        ctx.fillRect(w * 0.46, h * 0.22, 16, h * 0.68);
        ctx.fillStyle = "#6b401e";
        ctx.fillRect(w * 0.46, h * 0.72, 16, 18);
        // Left collar
        ctx.fillStyle = "#94a3b8";
        ctx.fillRect(w * 0.42, h * 0.24, 24, 22);
        // Dashed missing slot on right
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
          // Correct Axe Blade
          ctx.fillStyle = "#cbd5e1";
          ctx.beginPath();
          ctx.moveTo(4, 10);
          ctx.lineTo(w - 6, 2);
          ctx.lineTo(w - 2, h - 2);
          ctx.lineTo(4, h - 10);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#38bdf8";
          ctx.fillRect(w - 9, 4, 5, h - 8);
        } else if (optIdx === 1) {
          // Round Wheel (wrong)
          ctx.fillStyle = "#f59e0b";
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, Math.min(w, h) * 0.38, 0, Math.PI * 2);
          ctx.fill();
        } else if (optIdx === 2) {
          // Boot Sole (wrong)
          ctx.fillStyle = "#ef4444";
          ctx.fillRect(6, h * 0.45, w - 12, 16);
          ctx.fillRect(6, h * 0.22, 16, 18);
        } else {
          // Key teeth (wrong)
          ctx.fillStyle = "#eab308";
          ctx.fillRect(6, 14, w - 14, 8);
          ctx.fillRect(w - 20, 22, 6, 12);
          ctx.fillRect(w - 11, 22, 6, 10);
        }
        ctx.restore();
      },
    },
    {
      id: "blaster",
      title: "Fix the Sci-Fi Blaster",
      rewardLabel: "+65 Coins & Rapid Charge",
      rewardType: "COINS",
      drawBase(ctx, w, h, completed) {
        // Grip & body
        ctx.fillStyle = "#334155";
        ctx.fillRect(w * 0.22, h * 0.44, 22, 46);
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(w * 0.20, h * 0.34, 62, 28);
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(w * 0.28, h * 0.40, 28, 8);
        if (!completed) {
          ctx.strokeStyle = "#fbbf24";
          ctx.lineWidth = 2.5;
          ctx.setLineDash([5, 4]);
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
          // Blaster Barrel (correct)
          ctx.fillStyle = "#475569";
          ctx.fillRect(2, 6, w - 12, h - 12);
          ctx.fillStyle = "#22d3ee";
          ctx.fillRect(w - 12, 4, 10, h - 8);
        } else if (optIdx === 1) {
          // Leaf (wrong)
          ctx.fillStyle = "#22c55e";
          ctx.beginPath();
          ctx.ellipse(w / 2, h / 2, w * 0.35, h * 0.28, 0.3, 0, Math.PI * 2);
          ctx.fill();
        } else if (optIdx === 2) {
          // Hammer Head (wrong)
          ctx.fillStyle = "#94a3b8";
          ctx.fillRect(10, 4, w - 20, h - 8);
        } else {
          // Star Gem (wrong)
          ctx.fillStyle = "#facc15";
          ctx.beginPath();
          ctx.moveTo(w / 2, 2);
          ctx.lineTo(w - 8, h / 2);
          ctx.lineTo(w / 2, h - 2);
          ctx.lineTo(8, h / 2);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      },
    },
    {
      id: "sword",
      title: "Forge the Hero Sword",
      rewardLabel: "+60 Coins & +25 Shield",
      rewardType: "SHIELD",
      drawBase(ctx, w, h, completed) {
        // Hilt & Crossguard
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
          // Sword Blade (correct)
          ctx.fillStyle = "#e2e8f0";
          ctx.beginPath();
          ctx.moveTo(w / 2, 2);
          ctx.lineTo(w - 4, 18);
          ctx.lineTo(w - 4, h - 2);
          ctx.lineTo(4, h - 2);
          ctx.lineTo(4, 18);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#38bdf8";
          ctx.fillRect(w / 2 - 2, 16, 4, h - 20);
        } else if (optIdx === 1) {
          // Brick (wrong)
          ctx.fillStyle = "#dc2626";
          ctx.fillRect(4, h * 0.3, w - 8, h * 0.4);
        } else if (optIdx === 2) {
          // Bow/Arc (wrong)
          ctx.strokeStyle = "#a16207";
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, Math.min(w, h) * 0.35, -1.2, 1.2);
          ctx.stroke();
        } else {
          // Shield Half (wrong)
          ctx.fillStyle = "#3b82f6";
          ctx.fillRect(4, 8, w - 8, h * 0.55);
        }
        ctx.restore();
      },
    },
    {
      id: "pickaxe",
      title: "Repair the Crystal Pickaxe",
      rewardLabel: "+70 Coins!",
      rewardType: "COINS",
      drawBase(ctx, w, h, completed) {
        ctx.fillStyle = "#8f5a30";
        ctx.fillRect(w * 0.46, h * 0.25, 16, h * 0.65);
        // Left half of pickaxe head
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.moveTo(w * 0.50, h * 0.24);
        ctx.lineTo(w * 0.20, h * 0.36);
        ctx.lineTo(w * 0.26, h * 0.44);
        ctx.lineTo(w * 0.50, h * 0.35);
        ctx.closePath();
        ctx.fill();
        if (!completed) {
          ctx.strokeStyle = "#fbbf24";
          ctx.lineWidth = 2.5;
          ctx.setLineDash([5, 4]);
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
          // Right Pickaxe Tip (correct)
          ctx.fillStyle = "#38bdf8";
          ctx.beginPath();
          ctx.moveTo(2, 4);
          ctx.lineTo(w - 4, h - 10);
          ctx.lineTo(w - 14, h - 2);
          ctx.lineTo(2, 18);
          ctx.closePath();
          ctx.fill();
        } else if (optIdx === 1) {
          // Square Block (wrong)
          ctx.fillStyle = "#22c55e";
          ctx.fillRect(10, 6, w - 20, h - 12);
        } else if (optIdx === 2) {
          // Ring (wrong)
          ctx.strokeStyle = "#facc15";
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, 13, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          // Triangle Hat (wrong)
          ctx.fillStyle = "#f43f5e";
          ctx.beginPath();
          ctx.moveTo(w / 2, 4);
          ctx.lineTo(w - 8, h - 6);
          ctx.lineTo(8, h - 6);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      },
    },
    {
      id: "shield",
      title: "Restore the Aegis Shield",
      rewardLabel: "+50 Coins & Full Shield",
      rewardType: "SHIELD",
      drawBase(ctx, w, h, completed) {
        // Left half of shield
        ctx.fillStyle = "#2563eb";
        ctx.beginPath();
        ctx.moveTo(w * 0.50, h * 0.16);
        ctx.lineTo(w * 0.24, h * 0.24);
        ctx.lineTo(w * 0.28, h * 0.62);
        ctx.lineTo(w * 0.50, h * 0.84);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#fbbf24";
        ctx.fillRect(w * 0.45, h * 0.28, 10, 36);
        if (!completed) {
          ctx.strokeStyle = "#fbbf24";
          ctx.lineWidth = 2.5;
          ctx.setLineDash([5, 4]);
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
          // Right Shield Half (correct)
          ctx.fillStyle = "#2563eb";
          ctx.beginPath();
          ctx.moveTo(2, 2);
          ctx.lineTo(w - 4, h * 0.12);
          ctx.lineTo(w - 10, h * 0.68);
          ctx.lineTo(2, h - 2);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#fbbf24";
          ctx.fillRect(2, h * 0.20, 8, h * 0.44);
        } else if (optIdx === 1) {
          // Sword Handle (wrong)
          ctx.fillStyle = "#78350f";
          ctx.fillRect(w * 0.4, h * 0.2, 12, h * 0.6);
        } else if (optIdx === 2) {
          // Circle Gem (wrong)
          ctx.fillStyle = "#a855f7";
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, 16, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Cross (wrong)
          ctx.fillStyle = "#cbd5e1";
          ctx.fillRect(w * 0.42, 12, 10, h - 24);
          ctx.fillRect(8, h * 0.42, w - 16, 10);
        }
        ctx.restore();
      },
    },
    {
      id: "key",
      title: "Unlock with the Golden Key",
      rewardLabel: "+80 Coins!",
      rewardType: "COINS",
      drawBase(ctx, w, h, completed) {
        // Key ring & shaft
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(w * 0.28, h * 0.50, 22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#facc15";
        ctx.fillRect(w * 0.38, h * 0.46, 52, 12);
        if (!completed) {
          ctx.strokeStyle = "#38bdf8";
          ctx.lineWidth = 2.5;
          ctx.setLineDash([5, 4]);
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
          // Key Teeth (correct)
          ctx.fillStyle = "#facc15";
          ctx.fillRect(2, 6, w - 6, 10);
          ctx.fillRect(10, 16, 8, 16);
          ctx.fillRect(26, 16, 8, 20);
        } else if (optIdx === 1) {
          // Axe Blade (wrong)
          ctx.fillStyle = "#cbd5e1";
          ctx.beginPath();
          ctx.moveTo(6, 4);
          ctx.lineTo(w - 6, 18);
          ctx.lineTo(6, h - 4);
          ctx.closePath();
          ctx.fill();
        } else if (optIdx === 2) {
          // Apple/Orb (wrong)
          ctx.fillStyle = "#ef4444";
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, 14, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Wing (wrong)
          ctx.fillStyle = "#38bdf8";
          ctx.fillRect(6, 10, 12, 22);
          ctx.fillRect(18, 6, 18, 14);
        }
        ctx.restore();
      },
    },
  ];

  let lastIdx = -1;

  function nextPuzzle() {
    let idx = Math.floor(Math.random() * PUZZLES.length);
    if (PUZZLES.length > 1 && idx === lastIdx) {
      idx = (idx + 1) % PUZZLES.length;
    }
    lastIdx = idx;
    const base = PUZZLES[idx];
    // Shuffle option indices [0, 1, 2, 3] where 0 is always the correct piece
    const order = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
    return {
      puzzle: base,
      order,
      correctButtonIndex: order.indexOf(0),
    };
  }

  function renderMain(canvas, puzzle, completed) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Subtle glow backdrop
    const grad = ctx.createRadialGradient(
      canvas.width / 2, canvas.height / 2, 10,
      canvas.width / 2, canvas.height / 2, canvas.width * 0.55
    );
    grad.addColorStop(0, completed ? "rgba(34,197,94,0.28)" : "rgba(56,189,248,0.22)");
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
