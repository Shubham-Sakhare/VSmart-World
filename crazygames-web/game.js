/**
 * Vsmart World — WebGL2 3D Voxel Sandbox & Adventure (CrazyGames Edition)
 */
(function () {
  const canvas = document.getElementById("game-canvas");
  const gl = canvas.getContext("webgl2", { antialias: true, powerPreference: "high-performance" }) ||
             canvas.getContext("webgl", { antialias: true });

  const ui = {
    loading: document.getElementById("loading-screen"),
    loadingFill: document.getElementById("loading-fill"),
    lobby: document.getElementById("lobby-screen"),
    hud: document.getElementById("hud"),
    pause: document.getElementById("pause-screen"),
    quiz: document.getElementById("quiz-modal"),
    shop: document.getElementById("shop-modal"),
    gameover: document.getElementById("gameover-modal"),
    goWave: document.getElementById("go-wave"),
    lobbyPlayer: document.getElementById("lobby-player"),
    lobbyUsername: document.getElementById("lobby-username"),
    lobbyCoins: document.getElementById("lobby-coins"),
    lobbyStars: document.getElementById("lobby-stars"),
    lobbyLevel: document.getElementById("lobby-level"),
    lobbyWave: document.getElementById("lobby-wave"),
    hudCoins: document.getElementById("hud-coins"),
    hudHp: document.getElementById("hud-hp"),
    hudShield: document.getElementById("hud-shield"),
    hudWave: document.getElementById("hud-wave"),
    hudForge: document.getElementById("hud-forge"),
    hudBoostPill: document.getElementById("hud-boost-pill"),
    hudBoost: document.getElementById("hud-boost"),
    hudMission: document.getElementById("hud-mission"),
    hudFps: document.getElementById("hud-fps"),
    hurtFlash: document.getElementById("hurt-flash"),
    fxCanvas: document.getElementById("fx-canvas"),
    crosshair: document.getElementById("crosshair"),
    minimap: document.getElementById("minimap"),
    fullmap: document.getElementById("fullmap-modal"),
    fullmapCanvas: document.getElementById("fullmap-canvas"),
    btnCloseFullmap: document.getElementById("btn-close-fullmap"),
    hotbar: document.getElementById("hotbar"),
    toast: document.getElementById("toast"),
    interactPrompt: document.getElementById("interact-prompt"),
    touchControls: document.getElementById("touch-controls"),
    btnMode: document.getElementById("btn-mode-toggle"),
    btnFly: document.getElementById("btn-fly-toggle"),
    btnTime: document.getElementById("btn-time-toggle"),
    btnCam: document.getElementById("btn-cam-toggle"),
    btnDailyBonus: document.getElementById("btn-daily-bonus"),
    btnHudMute: document.getElementById("btn-hud-mute"),
    btnLobbyMute: document.getElementById("btn-lobby-mute"),
    shopCoins: document.getElementById("shop-coins"),
    shopList: document.getElementById("shop-list"),
    quizCategory: document.getElementById("quiz-category-badge"),
    quizRewardBadge: document.getElementById("quiz-reward-badge"),
    quizQuestion: document.getElementById("quiz-question"),
    puzzlePreview: document.getElementById("puzzle-preview"),
    quizOptions: document.getElementById("quiz-options"),
    quizFeedback: document.getElementById("quiz-feedback"),
    btnQuizClose: document.getElementById("btn-quiz-close"),
    barHunger: document.getElementById("bar-hunger"),
    barThirst: document.getElementById("bar-thirst"),
    barStamina: document.getElementById("bar-stamina"),
    settingsModal: document.getElementById("settings-modal"),
    setQuality: document.getElementById("set-quality"),
    setSens: document.getElementById("set-sens"),
    setZoom: document.getElementById("set-zoom"),
    setVol: document.getElementById("set-vol"),
    inventoryModal: document.getElementById("inventory-modal"),
    invResources: document.getElementById("inv-resources"),
    craftList: document.getElementById("craft-list"),
  };

  // Block palette matching Vsmart World (Tropical Jungle Edition)
  const BLOCKS = [
    { id: 1, name: "Grass", color: [0.55, 0.78, 0.24] },
    { id: 2, name: "Sand", color: [0.84, 0.68, 0.38] },
    { id: 3, name: "Cream", color: [0.94, 0.91, 0.78] },
    { id: 4, name: "Roof", color: [0.20, 0.62, 0.86] },
    { id: 5, name: "Brick", color: [0.82, 0.35, 0.28] },
    { id: 6, name: "Glass", color: [0.62, 0.92, 0.96] },
    { id: 7, name: "Water", color: [0.14, 0.68, 0.88] },
    { id: 8, name: "Gold", color: [1.00, 0.84, 0.22] },
    { id: 9, name: "Stone", color: [0.46, 0.54, 0.50] },
    { id: 10, name: "Trunk", color: [0.66, 0.44, 0.24] },
    { id: 11, name: "Leaves", color: [0.22, 0.72, 0.20] },
  ];

  const SHOP_ITEMS = [
    { id: "blaster_mk2", name: "Turbo Blaster", desc: "2x bolt speed & damage", cost: 120 },
    { id: "boots_speed", name: "Rocket Boots", desc: "+35% movement speed", cost: 100 },
    { id: "shield_max", name: "Crystal Shield", desc: "+50 Max Shield", cost: 150 },
    { id: "pet_dragon", name: "Sparky Pet", desc: "Golden companion glow", cost: 180 },
  ];

  const WORLD_SIZE = 56;
  const WORLD_HEIGHT = 26;
  const voxels = new Uint8Array(WORLD_SIZE * WORLD_HEIGHT * WORLD_SIZE);
  const undoStack = [];

  const state = {
    screen: "LOADING",
    universe: "NORMAL",
    paused: false,
    adPaused: false,
    buildMode: false,
    flyMode: false,
    firstPerson: false,
    selectedSlot: 0,
    coins: 250,
    starsTotal: 0,
    quizLevel: 1,
    quizzesSolved: 0,
    hp: 100,
    maxHp: 100,
    shield: 50,
    maxShield: 50,
    hurtCooldown: 0,
    owned: {},
    mission: { type: "BOTS", progress: 0, goal: 3, reward: 60 },
    wave: 1,
    bestWave: 1,
    combo: 0,
    comboTimer: 0,
    boostTimer: 0,
    lastDailyDay: 0,
    timeOfDay: "DAY",
    weather: "CLEAR",
    weatherTimer: 65,
    hunger: 100,
    thirst: 100,
    stamina: 100,
    quality: "MEDIUM",
    camSens: 1.0,
    camZoom: 5.2,
    volume: 1.0,
    storyStep: 0,
    discovered: {},
    currentZone: "Central Clearing",
    inventory: { wood: 2, stone: 2, berry: 1, iron: 0 },
    fps: 60,
    isTouchDevice: false,
  };

  const player = {
    x: 28, y: 12, z: 28,
    vx: 0, vy: 0, vz: 0,
    yaw: 0, visualYaw: 0, pitch: 0.25,
    onGround: false,
    crouching: false,
    swimming: false,
    walkPhase: 0,
    isMoving: false,
    squashY: 1.0,
    dashTimer: 0,
    dashCooldown: 0,
    actionTimer: 0,
    actionType: "NONE",
    petX: 26, petY: 12, petZ: 26,
    camX: 28, camY: 14, camZ: 34,
    vehicle: null,
  };

  const entities = {
    stars: [],
    chests: [],
    bots: [],
    bolts: [],
    particles: [],
    plants: [],
    motes: [],
    palms: [],
    rocks: [],
    trees: [],
    lilies: [],
    animals: [],
    popups: [],
    fruits: [],
    npc: null,
    vehicles: [],
    house: null,
    torches: [],
  };

  const keys = {};
  const touchInput = { moveX: 0, moveZ: 0 };
  let activeQuizChest = null;
  let toastTimer = null;

  // --- Persistence (CrazyGames Cloud + localStorage + IndexedDB World Edits) ---
  const worldEdits = new Map();
  let idbSaveTimer = null;

  function openWorldDB() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error("No IndexedDB"));
      const req = indexedDB.open("VsmartWorldDB", 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains("world")) {
          req.result.createObjectStore("world");
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function scheduleWorldSaveIDB() {
    clearTimeout(idbSaveTimer);
    idbSaveTimer = setTimeout(async () => {
      try {
        const db = await openWorldDB();
        const tx = db.transaction("world", "readwrite");
        tx.objectStore("world").put(Array.from(worldEdits.entries()), "edits_v1");
      } catch (_) {}
    }, 350);
  }

  async function applySavedWorldEditsIDB() {
    try {
      const db = await openWorldDB();
      const tx = db.transaction("world", "readonly");
      const req = tx.objectStore("world").get("edits_v1");
      req.onsuccess = () => {
        if (Array.isArray(req.result)) {
          for (const [key, val] of req.result) {
            const [x, y, z] = key.split(",").map(Number);
            if (inBounds(x, y, z)) {
              voxels[idx(x, y, z)] = val;
              worldEdits.set(key, val);
            }
          }
          if (req.result.length > 0) worldDirty = true;
        }
      };
    } catch (_) {}
  }

  function loadSave() {
    const saved = window.VsmartCG.loadData("save_v1", null);
    if (saved) {
      state.coins = saved.coins ?? 250;
      state.starsTotal = saved.starsTotal ?? 0;
      state.quizLevel = saved.quizLevel ?? 1;
      state.quizzesSolved = saved.quizzesSolved ?? 0;
      state.bestWave = saved.bestWave ?? 1;
      state.lastDailyDay = saved.lastDailyDay ?? 0;
      state.owned = saved.owned ?? {};
      if (saved.inventory) state.inventory = { wood: 2, stone: 2, berry: 1, iron: 0, ...saved.inventory };
      if (saved.quality) state.quality = saved.quality;
      if (saved.camSens) state.camSens = saved.camSens;
      if (saved.camZoom) state.camZoom = saved.camZoom;
      if (typeof saved.volume === "number") {
        state.volume = saved.volume;
        window.VsmartAudio.setVolume(state.volume);
      }
      if (typeof saved.storyStep === "number") state.storyStep = saved.storyStep;
      if (saved.discovered) state.discovered = saved.discovered;
      if (state.owned.shield_max) {
        state.maxShield = 100;
        state.shield = 100;
      }
    }
  }

  function persistSave() {
    window.VsmartCG.saveData("save_v1", {
      coins: state.coins,
      starsTotal: state.starsTotal,
      quizLevel: state.quizLevel,
      quizzesSolved: state.quizzesSolved,
      bestWave: state.bestWave,
      lastDailyDay: state.lastDailyDay,
      owned: state.owned,
      inventory: state.inventory,
      quality: state.quality,
      camSens: state.camSens,
      camZoom: state.camZoom,
      volume: state.volume,
      storyStep: state.storyStep,
      discovered: state.discovered,
    });
  }

  function showToast(msg) {
    ui.toast.textContent = msg;
    ui.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => ui.toast.classList.add("hidden"), 2200);
  }

  // --- Voxel World Helpers ---
  function idx(x, y, z) {
    return (y * WORLD_SIZE + z) * WORLD_SIZE + x;
  }

  function inBounds(x, y, z) {
    return x >= 0 && x < WORLD_SIZE && y >= 0 && y < WORLD_HEIGHT && z >= 0 && z < WORLD_SIZE;
  }

  function getBlock(x, y, z) {
    if (!inBounds(x, y, z)) return 0;
    return voxels[idx(x, y, z)];
  }

  function setBlock(x, y, z, id, recordUndo = false) {
    if (!inBounds(x, y, z)) return false;
    const i = idx(x, y, z);
    const prev = voxels[i];
    if (prev === id) return false;
    if (recordUndo) {
      undoStack.push({ x, y, z, prev });
      if (undoStack.length > 60) undoStack.shift();
      worldEdits.set(`${x},${y},${z}`, id);
      scheduleWorldSaveIDB();
    }
    voxels[i] = id;
    worldDirty = true;
    return true;
  }

  function getGroundY(x, z) {
    const gx = Math.max(0, Math.min(WORLD_SIZE - 1, Math.floor(x)));
    const gz = Math.max(0, Math.min(WORLD_SIZE - 1, Math.floor(z)));
    for (let y = WORLD_HEIGHT - 2; y >= 1; y--) {
      const b = getBlock(gx, y, gz);
      if (b !== 0 && b !== 11) {
        return y + 1;
      }
    }
    return 7;
  }

  function generateWorld(universe) {
    voxels.fill(0);
    undoStack.length = 0;
    entities.stars = [];
    entities.chests = [];
    entities.bots = [];
    entities.bolts = [];
    entities.particles = [];
    entities.plants = [];
    entities.motes = [];
    entities.palms = [];
    entities.rocks = [];
    entities.trees = [];
    entities.lilies = [];
    entities.animals = [];
    entities.popups = [];
    entities.fruits = [];
    entities.npc = null;
    entities.vehicles = [];
    entities.house = null;
    entities.torches = [];
    player.vehicle = null;

    const isQuiz = universe === "QUIZ";
    const cx = WORLD_SIZE / 2;
    const cz = WORLD_SIZE / 2;
    const lakeCx = cx + 9;
    const lakeCz = cz - 1;

    for (let x = 0; x < WORLD_SIZE; x++) {
      for (let z = 0; z < WORLD_SIZE; z++) {
        const dx = x - cx;
        const dz = z - cz;
        const dist = Math.sqrt(dx * dx + dz * dz);
        const ldx = x - lakeCx;
        const ldz = z - lakeCz;
        const lakeDist = Math.sqrt(ldx * ldx + ldz * ldz);

        // Sunken jungle lake with sandy beach (no water holes on hills)
        if (!isQuiz && lakeDist < 4.3) {
          for (let y = 0; y <= 3; y++) setBlock(x, y, z, y < 2 ? 9 : 2);
          setBlock(x, 4, z, 7);
          setBlock(x, 5, z, 7);
          continue;
        }
        if (!isQuiz && lakeDist < 5.7) {
          for (let y = 0; y <= 5; y++) setBlock(x, y, z, y === 5 ? 2 : (y < 3 ? 9 : 10));
          continue;
        }

        // Smoothly blended rolling jungle hills (open horizon to show distant mountains!)
        const blend = Math.min(1, Math.max(0, (dist - 4.5) / 6.0));
        const edgeFade = Math.min(1, Math.min(x, WORLD_SIZE - 1 - x, z, WORLD_SIZE - 1 - z) / 5.0);
        const rawHill =
          Math.sin(x * 0.13) * 1.3 +
          Math.cos(z * 0.13) * 1.3 +
          (isQuiz ? Math.sin((x + z) * 0.12) * 0.8 : Math.sin((x - z) * 0.08) * 0.5);
        const hill = Math.max(5, Math.min(10, Math.round(6 + rawHill * blend * edgeFade)));

        const onTrail = !isQuiz && ((dist < 4.3) || (dx < 0 && dx > -20 && Math.abs(dz - Math.sin(dx * 0.24) * 3.0) < 1.6));
        const topId = isQuiz ? ((x + z) % 4 === 0 ? 4 : 3) : (onTrail ? 2 : 1);

        for (let y = 0; y <= hill; y++) {
          setBlock(x, y, z, y === hill ? topId : (y < hill - 2 ? 9 : 10));
        }
      }
    }

    // Center Compass Marker
    setBlock(cx, getGroundY(cx, cz) - 1, cz, 8);

    // Wooden Jungle Explorer House / Cabin (smooth 3D mesh on continuous leveled terrain)
    if (!isQuiz) {
      const hx = cx - 9;
      const hz = cz - 8;
      const hy = getGroundY(hx, hz) - 1;
      for (let x = hx - 3; x <= hx + 3; x++) {
        for (let z = hz - 3; z <= hz + 5; z++) {
          for (let y = 0; y <= hy; y++) setBlock(x, y, z, y === hy ? 1 : (y < hy - 1 ? 9 : 10));
          for (let y = hy + 1; y <= hy + 7; y++) setBlock(x, y, z, 0);
        }
      }
      entities.house = { x: hx + 0.5, y: hy + 1.0, z: hz + 0.5 };

      // Lakeside Wooden Pier / Dock + Lantern Post
      for (let dx = 4; dx <= 7; dx++) {
        setBlock(cx + dx, 5, cz - 1, 2);
        setBlock(cx + dx, 5, cz, 2);
        if (dx === 7) {
          setBlock(cx + dx, 6, cz - 1, 10);
          setBlock(cx + dx, 7, cz - 1, 8);
        }
      }

      // Floating Lake Lily Pads
      const lilyOffsets = [[-2, 2], [1, 2.5], [2.5, -1.5], [-1.5, -2.5], [0.5, 0.5], [2, 1.5]];
      for (let i = 0; i < lilyOffsets.length; i++) {
        entities.lilies.push({
          x: lakeCx + lilyOffsets[i][0],
          y: 5.95,
          z: lakeCz + lilyOffsets[i][1],
          hasFlower: i % 2 === 0,
          phase: i * 1.3,
        });
      }

      // Stepped Rocky Waterfall Cliff at back edge of lake
      for (let wz = lakeCz - 1; wz <= lakeCz + 1; wz++) {
        for (let wy = 5; wy <= 9; wy++) setBlock(lakeCx + 4, wy, wz, 9);
        for (let wy = 5; wy <= 10; wy++) setBlock(lakeCx + 5, wy, wz, 9);
      }
      setBlock(lakeCx + 4, 9, lakeCz, 7);
      setBlock(lakeCx + 5, 10, lakeCz, 7);

      // Wild Jungle Animals: 3 Roaming Deer, 4 Tropical Parrots, 6 Butterflies
      const deerSpots = [[cx - 14, cz + 4], [cx + 5, cz + 14], [cx - 5, cz - 14]];
      for (let i = 0; i < deerSpots.length; i++) {
        const [dx0, dz0] = deerSpots[i];
        entities.animals.push({
          kind: "DEER",
          x: dx0, y: getGroundY(dx0, dz0), z: dz0,
          homeX: dx0, homeZ: dz0,
          yaw: i * 2.1, phase: i * 1.7,
        });
      }
      for (let i = 0; i < 4; i++) {
        entities.animals.push({
          kind: "PARROT",
          x: cx + Math.cos(i * 1.57) * 12,
          y: 13.5 + (i % 2) * 1.5,
          z: cz + Math.sin(i * 1.57) * 12,
          homeX: cx, homeZ: cz,
          yaw: i * 1.57, phase: i * 1.2,
        });
      }
      for (let i = 0; i < 6; i++) {
        const bx = cx + Math.cos(i * 1.05) * 9;
        const bz = cz + Math.sin(i * 1.05) * 9;
        entities.animals.push({
          kind: "BUTTERFLY",
          x: bx, y: getGroundY(bx, bz) + 1.1, z: bz,
          homeX: bx, homeZ: bz,
          yaw: i * 1.05, phase: i * 2.3,
        });
      }
      const rabbitSpots = [[cx - 6, cz + 7], [cx + 4, cz - 9], [cx - 11, cz - 2], [cx + 11, cz + 7]];
      for (let i = 0; i < rabbitSpots.length; i++) {
        const [rx0, rz0] = rabbitSpots[i];
        entities.animals.push({
          kind: "RABBIT",
          x: rx0, y: getGroundY(rx0, rz0), z: rz0,
          homeX: rx0, homeZ: rz0,
          yaw: i * 1.5, phase: i * 1.1,
        });
      }
      // Survivor NPC: Ranger Kai near Explorer Campfire
      const npcX = cx - 7.0, npcZ = cz - 2.5;
      entities.npc = {
        name: "Ranger Kai",
        x: npcX, y: getGroundY(npcX, npcZ), z: npcZ,
        yaw: 0.6,
        talkCooldown: 0,
      };
      // Drivable Vehicles: Jungle Jeep & Lake Boat
      const jx = cx - 3.5, jz = cz + 4.5;
      entities.vehicles.push({
        kind: "JEEP",
        name: "Jungle Jeep",
        x: jx, y: getGroundY(jx, jz), z: jz,
        yaw: 0.4, speed: 0,
      });
      entities.vehicles.push({
        kind: "BOAT",
        name: "Lake Boat",
        x: lakeCx - 1.5, y: 5.85, z: lakeCz + 1.5,
        yaw: -0.5, speed: 0,
      });
    }

    // Ancient Jungle Stone Ruins (pillars)
    const ruinSpots = [
      [cx + 12, cz + 10],
      [cx - 12, cz + 11],
    ];
    for (const [rx, rz] of ruinSpots) {
      const gy = getGroundY(rx, rz);
      setBlock(rx, gy, rz, 9);
      setBlock(rx, gy + 1, rz, 9);
      setBlock(rx, gy + 2, rz, isQuiz ? 4 : 8);
    }

    // Organic 3D Tropical Jungle Trees (trunk collision + sculpted multi-cluster canopies)
    const treeSpots = [
      [12, 12], [18, 10], [36, 11], [44, 14],
      [10, 24], [14, 38], [22, 44], [34, 42],
      [44, 36], [46, 22], [24, 14], [38, 18],
      [16, 46], [42, 45], [8, 16], [48, 30],
    ];
    for (let i = 0; i < treeSpots.length; i++) {
      const [tx, tz] = treeSpots[i];
      const ty = getGroundY(tx, tz) - 1;
      if (getBlock(tx, ty, tz) === 7 || ty < 4) continue;
      // Solid trunk base for realistic collision
      setBlock(tx, ty + 1, tz, 10);
      setBlock(tx, ty + 2, tz, 10);
      setBlock(tx, ty + 3, tz, 10);
      entities.trees.push({
        x: tx + 0.5,
        y: ty + 1,
        z: tz + 0.5,
        height: 4.6 + (i % 3) * 0.9,
        yaw: i * 1.05,
        seed: i,
      });
    }

    // Tall Arched 3D Tropical Palm Trees
    if (!isQuiz) {
      const palmSpots = [
        [cx - 8, cz - 12], [cx + 10, cz - 10], [cx + 15, cz + 4],
        [cx - 14, cz + 7], [cx - 4, cz - 16], [cx + 4, cz + 16],
        [cx - 17, cz - 4], [cx + 17, cz - 6], [cx - 9, cz + 15], [cx + 12, cz + 14],
      ];
      for (let i = 0; i < palmSpots.length; i++) {
        const [px, pz] = palmSpots[i];
        const py = getGroundY(px, pz);
        if (getBlock(Math.floor(px), Math.floor(py - 1), Math.floor(pz)) === 7) continue;
        entities.palms.push({
          x: px + 0.5,
          y: py,
          z: pz + 0.5,
          yaw: i * 0.9,
          height: 5.5 + (i % 3) * 1.1,
          lean: 0.14 + (i % 2) * 0.08,
        });
      }

      // Natural 3D Rocks & Pebbles along trail and shore
      for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * Math.PI * 2 + 0.4;
        const r = 4.6 + (i % 4) * 3.8;
        const rx = Math.max(4, Math.min(WORLD_SIZE - 5, cx + Math.cos(ang) * r));
        const rz = Math.max(4, Math.min(WORLD_SIZE - 5, cz + Math.sin(ang) * r));
        const gy = getGroundY(rx, rz);
        if (getBlock(Math.floor(rx), Math.floor(gy - 1), Math.floor(rz)) === 7) continue;
        entities.rocks.push({
          x: rx, y: gy, z: rz,
          sx: 0.45 + (i % 3) * 0.22,
          sy: 0.25 + (i % 2) * 0.16,
          sz: 0.40 + ((i + 1) % 3) * 0.20,
        });
      }
    }

    // Tropical Ground Palm, Fern & Flowering Bush Clusters
    if (!isQuiz) {
      for (let i = 0; i < 36; i++) {
        const ang = (i / 36) * Math.PI * 2 + (i % 5) * 0.13;
        const r = 6.2 + (i % 5) * 3.6;
        const px = Math.max(4, Math.min(WORLD_SIZE - 5, cx + Math.cos(ang) * r));
        const pz = Math.max(4, Math.min(WORLD_SIZE - 5, cz + Math.sin(ang) * r));
        const gy = getGroundY(px, pz);
        if (getBlock(Math.floor(px), Math.floor(gy - 1), Math.floor(pz)) === 7) continue;
        entities.plants.push({
          x: px,
          y: gy,
          z: pz,
          rot: i * 1.1,
          scale: 0.80 + (i % 3) * 0.25,
          kind: i % 3,
        });
      }
    }

    // Ambient Drifting Jungle Fireflies / Sunlit Motes
    for (let i = 0; i < 28; i++) {
      const mx = 6 + ((i * 17) % (WORLD_SIZE - 12));
      const mz = 6 + ((i * 23) % (WORLD_SIZE - 12));
      const my = getGroundY(mx, mz) + 1.2 + (i % 4) * 0.9;
      entities.motes.push({ x: mx, y: my, z: mz, phase: i * 0.9 });
    }

    // Ground-snapped Stars
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + 0.2;
      const r = 11 + (i % 2) * 5;
      const sx = Math.max(4, Math.min(WORLD_SIZE - 5, cx + Math.cos(ang) * r));
      const sz = Math.max(4, Math.min(WORLD_SIZE - 5, cz + Math.sin(ang) * r));
      const sy = getGroundY(sx, sz) + 1.1;
      entities.stars.push({ x: sx, y: sy, z: sz, collected: false });
    }

    // Ground-snapped Edible Jungle Fruits (Mango, Jungle Apple, Berry Cluster -> Heal + Power Boost)
    const fruitKinds = ["MANGO", "APPLE", "BERRY"];
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 + 0.35;
      const r = 7.5 + (i % 3) * 4.2;
      const fx = Math.max(4, Math.min(WORLD_SIZE - 5, cx + Math.cos(ang) * r));
      const fz = Math.max(4, Math.min(WORLD_SIZE - 5, cz + Math.sin(ang) * r));
      const gy = getGroundY(fx, fz);
      if (getBlock(Math.floor(fx), Math.floor(gy - 1), Math.floor(fz)) === 7) continue;
      entities.fruits.push({
        kind: fruitKinds[i % fruitKinds.length],
        x: fx, y: gy + 0.45, z: fz,
        collected: false,
        respawn: 0,
        phase: i * 0.9,
      });
    }

    // Cozy Explorer Campfire & Sandy Trail Torches
    if (!isQuiz) {
      const campX = cx - 9, campZ = cz - 2;
      const campY = getGroundY(campX, campZ);
      setBlock(campX, campY, campZ, 8);
      setBlock(campX - 1, campY, campZ, 9);
      setBlock(campX + 1, campY, campZ, 9);
      setBlock(campX, campY, campZ - 1, 9);
      setBlock(campX, campY, campZ + 1, 9);
      const torchSpots = [[cx - 5, cz - 1], [cx + 4, cz + 2], [cx - 3, cz + 6]];
      for (const [tx, tz] of torchSpots) {
        const ty = getGroundY(tx, tz);
        if (getBlock(tx, ty - 1, tz) !== 7) {
          entities.torches.push({ x: tx + 0.5, y: ty, z: tz + 0.5 });
        }
      }
    }

    // Ground-snapped Quiz Chests (plus Golden Tool Forge Box every 5 solved quizzes)
    const chestCount = 4;
    for (let i = 0; i < chestCount; i++) {
      const ang = (i / chestCount) * Math.PI * 2 + 0.5;
      const r = 9.5 + (i % 2) * 4.5;
      const qx = Math.max(4, Math.min(WORLD_SIZE - 5, cx + Math.cos(ang) * r));
      const qz = Math.max(4, Math.min(WORLD_SIZE - 5, cz + Math.sin(ang) * r));
      const gy = getGroundY(qx, qz);
      if (getBlock(Math.floor(qx), Math.floor(gy - 1), Math.floor(qz)) === 7) continue;
      entities.chests.push({ x: qx, y: gy + 0.5, z: qz, opened: false, isToolBox: false });
    }

    spawnBotWave(3);
    player.x = cx + 0.5;
    player.y = getGroundY(cx + 0.5, cz + 0.5) + 0.2;
    player.z = cz + 0.5;
    player.vx = 0; player.vy = 0; player.vz = 0;
    player.camX = player.x;
    player.camY = player.y + 3.0;
    player.camZ = player.z + 5.2;
    player.petX = player.x - 1.5;
    player.petY = player.y;
    player.petZ = player.z - 1.5;
    worldDirty = true;
  }

  function spawnPopup(x, y, z, text, color = "#fde047") {
    entities.popups.push({ x, y, z, text, color, life: 1.1, maxLife: 1.1 });
  }

  function triggerDash() {
    if (state.screen !== "PLAY" || state.paused || state.adPaused || player.dashCooldown > 0) return;
    const fx = Math.sin(player.yaw);
    const fz = -Math.cos(player.yaw);
    player.vx = fx * 22;
    player.vz = fz * 22;
    player.dashTimer = 0.20;
    player.dashCooldown = 1.15;
    player.squashY = 1.18;
    spawnParticles(player.x, player.y + 0.7, player.z, [0.35, 0.92, 1.0], 10);
    spawnPopup(player.x, player.y + 2.0, player.z, "DASH!", "#67e8f9");
    window.VsmartAudio.playDash();
  }

  function spawnBotWave(count) {
    entities.bots = entities.bots.filter((b) => !b.popped);
    const spawnBoss = state.wave % 3 === 0;
    if (spawnBoss) showToast(`Wave ${state.wave}: Crowned Boss SlimeBot!`);
    for (let i = 0; i < count; i++) {
      let bx = WORLD_SIZE / 2;
      let bz = WORLD_SIZE / 2;
      for (let tries = 0; tries < 8; tries++) {
        const ang = Math.random() * Math.PI * 2;
        const r = 10 + Math.random() * 11;
        bx = Math.max(4, Math.min(WORLD_SIZE - 5, WORLD_SIZE / 2 + Math.cos(ang) * r));
        bz = Math.max(4, Math.min(WORLD_SIZE - 5, WORLD_SIZE / 2 + Math.sin(ang) * r));
        const gy = getGroundY(bx, bz);
        if (getBlock(Math.floor(bx), Math.floor(gy - 1), Math.floor(bz)) !== 7) break;
      }
      const isBoss = spawnBoss && i === 0;
      entities.bots.push({
        x: bx,
        y: getGroundY(bx, bz) + (isBoss ? 0.80 : 0.45),
        z: bz,
        hp: isBoss ? 8 : 2,
        maxHp: isBoss ? 8 : 2,
        isBoss,
        hitTimer: 0,
        popped: false,
      });
    }
  }

  // --- WebGL Mesh & Shaders ---
  let program, uMvp, uSunDir, uSkyColor, uCamPos, uAlpha, uWaterPass, uTime, aPos, aCol, aNorm;
  let skyProgram, uSkyTop, uSkyHorizon, aSkyPos, skyQuadVbo;
  let worldVbo = null;
  let worldVertCount = 0;
  let waterVbo = null;
  let waterVertCount = 0;
  let worldDirty = true;

  let boxVbo = null;
  let boxVertCount = 0;
  let sphereVbo = null;
  let sphereVertCount = 0;
  let cylVbo = null;
  let cylVertCount = 0;
  let coneVbo = null;
  let coneVertCount = 0;
  let activeMeshVbo = null;
  let activeMeshCount = 0;

  // Zero-GC reusable scratch matrices
  const scratchModel = new Float32Array(16);
  const scratchMvp = new Float32Array(16);
  const scratchVp = new Float32Array(16);
  const scratchProj = new Float32Array(16);
  const scratchView = new Float32Array(16);
  let boxBatchActive = false;

  function compileShader(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.error("Shader error:", gl.getShaderInfoLog(s));
    }
    return s;
  }

  function initGL() {
    if (!gl) return false;
    // Sky gradient shader
    const skyVs = `
      attribute vec2 aSkyPos;
      varying float vY;
      void main() {
        vY = aSkyPos.y * 0.5 + 0.5;
        gl_Position = vec4(aSkyPos, 0.999, 1.0);
      }
    `;
    const skyFs = `
      precision mediump float;
      uniform vec3 uSkyTop;
      uniform vec3 uSkyHorizon;
      varying float vY;
      void main() {
        float t = smoothstep(0.05, 0.92, vY);
        vec3 baseSky = mix(uSkyHorizon, uSkyTop, t);
        float horizonGlow = smoothstep(0.28, 0.02, vY) * 0.14;
        gl_FragColor = vec4(baseSky + vec3(0.18, 0.20, 0.12) * horizonGlow, 1.0);
      }
    `;
    skyProgram = gl.createProgram();
    gl.attachShader(skyProgram, compileShader(gl.VERTEX_SHADER, skyVs));
    gl.attachShader(skyProgram, compileShader(gl.FRAGMENT_SHADER, skyFs));
    gl.linkProgram(skyProgram);
    uSkyTop = gl.getUniformLocation(skyProgram, "uSkyTop");
    uSkyHorizon = gl.getUniformLocation(skyProgram, "uSkyHorizon");
    aSkyPos = gl.getAttribLocation(skyProgram, "aSkyPos");
    skyQuadVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, skyQuadVbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, -1,1, 1,-1, 1,1]), gl.STATIC_DRAW);

    // Main 3D world & character shader with hemisphere fill, specular, rim light, caustics & sun mist
    const vs = `
      precision mediump float;
      attribute vec3 aPos;
      attribute vec3 aCol;
      attribute vec3 aNorm;
      uniform mat4 uMvp;
      uniform float uWaterPass;
      uniform float uTime;
      varying vec3 vCol;
      varying vec3 vNorm;
      varying vec3 vWorldPos;
      varying float vDepth;
      void main() {
        vec3 p = aPos;
        if (uWaterPass > 0.5) {
          p.y += sin(p.x * 1.4 + uTime * 2.2) * 0.05 + cos(p.z * 1.4 + uTime * 1.8) * 0.05 - 0.10;
        }
        gl_Position = uMvp * vec4(p, 1.0);
        vCol = aCol;
        vNorm = aNorm;
        vWorldPos = p;
        vDepth = gl_Position.w;
      }
    `;
    const fs = `
      precision mediump float;
      uniform vec3 uSunDir;
      uniform vec3 uSkyColor;
      uniform vec3 uCamPos;
      uniform float uAlpha;
      uniform float uWaterPass;
      uniform float uTime;
      varying vec3 vCol;
      varying vec3 vNorm;
      varying vec3 vWorldPos;
      varying float vDepth;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      void main() {
        vec3 N = normalize(vNorm);
        vec3 L = normalize(uSunDir);
        vec3 V = normalize(uCamPos - vWorldPos);
        vec3 H = normalize(L + V);

        float diff = max(dot(N, L), 0.0);
        float skyBounce = 0.5 + 0.5 * N.y;
        vec3 ambient = mix(vec3(0.22, 0.30, 0.24), uSkyColor * 0.52, skyBounce);
        vec3 sunLight = vec3(1.08, 1.02, 0.86) * diff * 0.74;
        vec3 lightMix = ambient + sunLight;

        float specPow = mix(24.0, 72.0, uWaterPass);
        float specAmt = mix(0.16, 0.78, uWaterPass);
        float spec = pow(max(dot(N, H), 0.001), specPow) * specAmt;
        float fresnel = pow(max(1.0 - max(dot(N, V), 0.0), 0.001), 3.0);
        float rim = fresnel * mix(0.18, 0.65, uWaterPass);

        vec3 f = fract(vWorldPos);
        vec3 edgeDist = min(f, 1.0 - f);
        float minEdge = min(edgeDist.x, min(edgeDist.y, edgeDist.z));
        float bevel = mix(mix(0.985, 1.01, smoothstep(0.0, 0.14, minEdge)), 1.0, uWaterPass);

        float n1 = hash21(floor(vWorldPos.xz * 2.5) + floor(vWorldPos.y * 2.5) * 1.7);
        float n2 = hash21(floor(vWorldPos.xz * 6.0) + floor(vWorldPos.y * 6.0) * 3.1);
        float landGrain = 0.90 + 0.10 * n1 + 0.06 * n2;
        float ripple = sin(vWorldPos.x * 3.4 + uTime * 2.6) * cos(vWorldPos.z * 3.0 - uTime * 2.1);
        float caustic = smoothstep(0.30, 0.95, abs(sin(vWorldPos.x * 2.2 + uTime * 1.6) * cos(vWorldPos.z * 2.2 - uTime * 1.4))) * 0.24 * uWaterPass;
        float waterGrain = 0.92 + 0.14 * ripple;
        float grain = mix(landGrain, waterGrain, uWaterPass);

        float heightTint = clamp(0.88 + (vWorldPos.y - 5.0) * 0.025, 0.86, 1.12);
        vec3 baseCol = vCol * grain * bevel * heightTint;
        vec3 lit = baseCol * lightMix + vec3(1.0, 0.96, 0.84) * (spec + caustic) + uSkyColor * rim;

        float fog = clamp((vDepth - 22.0) / 48.0, 0.0, 0.85);
        float sunGlow = pow(max(dot(-V, L), 0.0), 4.0) * 0.25;
        vec3 fogCol = uSkyColor + vec3(0.22, 0.18, 0.08) * sunGlow;
        gl_FragColor = vec4(mix(lit, fogCol, fog), uAlpha);
      }
    `;
    program = gl.createProgram();
    gl.attachShader(program, compileShader(gl.VERTEX_SHADER, vs));
    gl.attachShader(program, compileShader(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error("Program link error:", gl.getProgramInfoLog(program));
    }
    gl.useProgram(program);

    uMvp = gl.getUniformLocation(program, "uMvp");
    uSunDir = gl.getUniformLocation(program, "uSunDir");
    uSkyColor = gl.getUniformLocation(program, "uSkyColor");
    uCamPos = gl.getUniformLocation(program, "uCamPos");
    uAlpha = gl.getUniformLocation(program, "uAlpha");
    uWaterPass = gl.getUniformLocation(program, "uWaterPass");
    uTime = gl.getUniformLocation(program, "uTime");
    aPos = gl.getAttribLocation(program, "aPos");
    aCol = gl.getAttribLocation(program, "aCol");
    aNorm = gl.getAttribLocation(program, "aNorm");

    gl.enableVertexAttribArray(aPos);
    gl.enableVertexAttribArray(aCol);
    gl.enableVertexAttribArray(aNorm);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    worldVbo = gl.createBuffer();
    waterVbo = gl.createBuffer();
    boxVbo = gl.createBuffer();
    sphereVbo = gl.createBuffer();
    cylVbo = gl.createBuffer();
    coneVbo = gl.createBuffer();
    buildUnitBox();
    buildUnitSphere();
    buildUnitCylinder();
    buildUnitCone();
    return true;
  }

  function pushFace(arr, x, y, z, face, col) {
    const [r, g, b] = col;
    const faces = [
      // +Y top
      { n: [0, 1, 0], v: [[0,1,1],[1,1,1],[1,1,0],[0,1,0]], shade: 1.0 },
      // -Y bottom
      { n: [0,-1, 0], v: [[0,0,0],[1,0,0],[1,0,1],[0,0,1]], shade: 0.65 },
      // +X right
      { n: [1, 0, 0], v: [[1,0,1],[1,0,0],[1,1,0],[1,1,1]], shade: 0.85 },
      // -X left
      { n: [-1,0, 0], v: [[0,0,0],[0,0,1],[0,1,1],[0,1,0]], shade: 0.85 },
      // +Z front
      { n: [0, 0, 1], v: [[0,0,1],[1,0,1],[1,1,1],[0,1,1]], shade: 0.92 },
      // -Z back
      { n: [0, 0,-1], v: [[1,0,0],[0,0,0],[0,1,0],[1,1,0]], shade: 0.78 },
    ];
    const f = faces[face];
    const s = f.shade;
    const order = [0, 1, 2, 0, 2, 3];
    for (const k of order) {
      const p = f.v[k];
      arr.push(x + p[0], y + p[1], z + p[2], r * s, g * s, b * s, f.n[0], f.n[1], f.n[2]);
    }
  }

  function buildUnitBox() {
    const arr = [];
    for (let f = 0; f < 6; f++) pushFace(arr, -0.5, -0.5, -0.5, f, [1, 1, 1]);
    gl.bindBuffer(gl.ARRAY_BUFFER, boxVbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
    boxVertCount = arr.length / 9;
  }

  function buildUnitSphere(lat = 10, lon = 14) {
    const arr = [];
    const pushV = (th, ph) => {
      const st = Math.sin(th), ct = Math.cos(th), sp = Math.sin(ph), cp = Math.cos(ph);
      const nx = st * cp, ny = ct, nz = st * sp;
      arr.push(nx * 0.5, ny * 0.5, nz * 0.5, 1, 1, 1, nx, ny, nz);
    };
    for (let i = 0; i < lat; i++) {
      const th0 = (i / lat) * Math.PI;
      const th1 = ((i + 1) / lat) * Math.PI;
      for (let j = 0; j < lon; j++) {
        const ph0 = (j / lon) * Math.PI * 2;
        const ph1 = ((j + 1) / lon) * Math.PI * 2;
        if (i > 0) {
          pushV(th0, ph0); pushV(th0, ph1); pushV(th1, ph1);
        }
        if (i < lat - 1) {
          pushV(th0, ph0); pushV(th1, ph1); pushV(th1, ph0);
        }
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, sphereVbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
    sphereVertCount = arr.length / 9;
  }

  function buildUnitCylinder(segs = 12) {
    const arr = [];
    for (let i = 0; i < segs; i++) {
      const ph0 = (i / segs) * Math.PI * 2;
      const ph1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(ph0), s0 = Math.sin(ph0);
      const c1 = Math.cos(ph1), s1 = Math.sin(ph1);
      // Side quad
      arr.push(c0 * 0.5, 0.5, s0 * 0.5, 1, 1, 1, c0, 0, s0);
      arr.push(c1 * 0.5, 0.5, s1 * 0.5, 1, 1, 1, c1, 0, s1);
      arr.push(c1 * 0.5, -0.5, s1 * 0.5, 1, 1, 1, c1, 0, s1);
      arr.push(c0 * 0.5, 0.5, s0 * 0.5, 1, 1, 1, c0, 0, s0);
      arr.push(c1 * 0.5, -0.5, s1 * 0.5, 1, 1, 1, c1, 0, s1);
      arr.push(c0 * 0.5, -0.5, s0 * 0.5, 1, 1, 1, c0, 0, s0);
      // Top cap
      arr.push(0, 0.5, 0, 1, 1, 1, 0, 1, 0);
      arr.push(c1 * 0.5, 0.5, s1 * 0.5, 1, 1, 1, 0, 1, 0);
      arr.push(c0 * 0.5, 0.5, s0 * 0.5, 1, 1, 1, 0, 1, 0);
      // Bottom cap
      arr.push(0, -0.5, 0, 1, 1, 1, 0, -1, 0);
      arr.push(c0 * 0.5, -0.5, s0 * 0.5, 1, 1, 1, 0, -1, 0);
      arr.push(c1 * 0.5, -0.5, s1 * 0.5, 1, 1, 1, 0, -1, 0);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, cylVbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
    cylVertCount = arr.length / 9;
  }

  function buildUnitCone(segs = 14) {
    const arr = [];
    const slopeY = 0.4472, slopeR = 0.8944;
    for (let i = 0; i < segs; i++) {
      const ph0 = (i / segs) * Math.PI * 2;
      const ph1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(ph0), s0 = Math.sin(ph0);
      const c1 = Math.cos(ph1), s1 = Math.sin(ph1);
      const cm = Math.cos((ph0 + ph1) * 0.5), sm = Math.sin((ph0 + ph1) * 0.5);
      arr.push(0, 0.5, 0, 1, 1, 1, cm * slopeR, slopeY, sm * slopeR);
      arr.push(c1 * 0.5, -0.5, s1 * 0.5, 1, 1, 1, c1 * slopeR, slopeY, s1 * slopeR);
      arr.push(c0 * 0.5, -0.5, s0 * 0.5, 1, 1, 1, c0 * slopeR, slopeY, s0 * slopeR);
      // Bottom cap
      arr.push(0, -0.5, 0, 1, 1, 1, 0, -1, 0);
      arr.push(c0 * 0.5, -0.5, s0 * 0.5, 1, 1, 1, 0, -1, 0);
      arr.push(c1 * 0.5, -0.5, s1 * 0.5, 1, 1, 1, 0, -1, 0);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, coneVbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
    coneVertCount = arr.length / 9;
  }

  function rebuildWorldMesh() {
    const opaque = [];
    const water = [];
    const dirs = [
      [0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]
    ];

    // Identify natural ground cells for smooth curved terrain (grass & sandy trail)
    const cxW = WORLD_SIZE / 2;
    const czW = WORLD_SIZE / 2;
    const smoothCell = new Uint8Array(WORLD_SIZE * WORLD_SIZE);
    const cellH = new Float32Array(WORLD_SIZE * WORLD_SIZE);
    const cellR = new Float32Array(WORLD_SIZE * WORLD_SIZE);
    const cellG = new Float32Array(WORLD_SIZE * WORLD_SIZE);
    const cellB = new Float32Array(WORLD_SIZE * WORLD_SIZE);

    if (state.universe !== "QUIZ") {
      for (let z = 0; z < WORLD_SIZE; z++) {
        for (let x = 0; x < WORLD_SIZE; x++) {
          const isDock = x >= cxW + 4 && x <= cxW + 7 && (z === czW - 1 || z === czW);
          if (isDock) continue;
          let topY = -1;
          for (let y = 11; y >= 3; y--) {
            const b = getBlock(x, y, z);
            if (b !== 0) { topY = y; break; }
          }
          if (topY >= 4 && topY <= 10) {
            const b = getBlock(x, topY, z);
            if (b === 1 || b === 2) {
              const i = z * WORLD_SIZE + x;
              smoothCell[i] = 1;
              cellH[i] = topY + 1.0;
              const col = BLOCKS[b - 1].color;
              cellR[i] = col[0]; cellG[i] = col[1]; cellB[i] = col[2];
            }
          }
        }
      }

      const W1 = WORLD_SIZE + 1;
      const vH = new Float32Array(W1 * W1);
      const vR = new Float32Array(W1 * W1);
      const vG = new Float32Array(W1 * W1);
      const vB = new Float32Array(W1 * W1);

      for (let z = 0; z < W1; z++) {
        for (let x = 0; x < W1; x++) {
          let sumH = 0, sr = 0, sg = 0, sb = 0, cnt = 0;
          for (let oz = -1; oz <= 0; oz++) {
            for (let ox = -1; ox <= 0; ox++) {
              const sx = Math.max(0, Math.min(WORLD_SIZE - 1, x + ox));
              const sz = Math.max(0, Math.min(WORLD_SIZE - 1, z + oz));
              const si = sz * WORLD_SIZE + sx;
              if (smoothCell[si]) {
                sumH += cellH[si];
                sr += cellR[si]; sg += cellG[si]; sb += cellB[si];
                cnt++;
              }
            }
          }
          const vi = z * W1 + x;
          if (cnt > 0) {
            vH[vi] = sumH / cnt;
            vR[vi] = sr / cnt; vG[vi] = sg / cnt; vB[vi] = sb / cnt;
          } else {
            vH[vi] = 6.0;
            vR[vi] = 0.55; vG[vi] = 0.78; vB[vi] = 0.24;
          }
        }
      }

      const getVNorm = (vx, vz) => {
        const hL = vH[vz * W1 + Math.max(0, vx - 1)];
        const hR = vH[vz * W1 + Math.min(WORLD_SIZE, vx + 1)];
        const hD = vH[Math.max(0, vz - 1) * W1 + vx];
        const hU = vH[Math.min(WORLD_SIZE, vz + 1) * W1 + vx];
        const nx = hL - hR, ny = 2.0, nz = hD - hU;
        const len = Math.hypot(nx, ny, nz) || 1;
        return [nx / len, ny / len, nz / len];
      };

      const pushVert = (vx, vz) => {
        const vi = vz * W1 + vx;
        const n = getVNorm(vx, vz);
        opaque.push(vx, vH[vi], vz, vR[vi], vG[vi], vB[vi], n[0], n[1], n[2]);
      };

      for (let z = 0; z < WORLD_SIZE; z++) {
        for (let x = 0; x < WORLD_SIZE; x++) {
          if (!smoothCell[z * WORLD_SIZE + x]) continue;
          pushVert(x, z);     pushVert(x, z + 1); pushVert(x + 1, z + 1);
          pushVert(x, z);     pushVert(x + 1, z + 1); pushVert(x + 1, z);
        }
      }
    }

    for (let y = 0; y < WORLD_HEIGHT; y++) {
      for (let z = 0; z < WORLD_SIZE; z++) {
        for (let x = 0; x < WORLD_SIZE; x++) {
          const id = getBlock(x, y, z);
          if (id === 0) continue;
          const isSmoothTop = smoothCell[z * WORLD_SIZE + x] && (id === 1 || id === 2) && getBlock(x, y + 1, z) === 0;
          const col = BLOCKS[id - 1]?.color || [0.8, 0.8, 0.8];
          const isWater = id === 7;
          for (let f = 0; f < 6; f++) {
            if (isSmoothTop && f === 0) continue;
            const [dx, dy, dz] = dirs[f];
            const nx = x + dx, ny = y + dy, nz = z + dz;
            if (isSmoothTop && f >= 2 && nx >= 0 && nx < WORLD_SIZE && nz >= 0 && nz < WORLD_SIZE && smoothCell[nz * WORLD_SIZE + nx]) {
              continue;
            }
            const nid = getBlock(nx, ny, nz);
            if (isWater ? (nid === 0) : (nid === 0 || nid === 7)) {
              pushFace(isWater ? water : opaque, x, y, z, f, col);
            }
          }
        }
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, worldVbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(opaque), gl.STATIC_DRAW);
    worldVertCount = opaque.length / 9;

    gl.bindBuffer(gl.ARRAY_BUFFER, waterVbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(water), gl.STATIC_DRAW);
    waterVertCount = water.length / 9;
    worldDirty = false;
  }

  // Minimal 4x4 Matrix Math (zero-GC scratch buffer support)
  function matPerspective(fovRad, aspect, near, far, out = scratchProj) {
    const f = 1.0 / Math.tan(fovRad / 2);
    const nf = 1 / (near - far);
    out[0] = f / aspect; out[1] = 0; out[2] = 0;  out[3] = 0;
    out[4] = 0;          out[5] = f; out[6] = 0;  out[7] = 0;
    out[8] = 0;          out[9] = 0; out[10] = (far + near) * nf; out[11] = -1;
    out[12] = 0;         out[13] = 0; out[14] = (2 * far * near) * nf; out[15] = 0;
    return out;
  }

  function matLookAt(eye, center, up, out = scratchView) {
    let zx = eye[0] - center[0], zy = eye[1] - center[1], zz = eye[2] - center[2];
    let len = Math.hypot(zx, zy, zz) || 1;
    zx /= len; zy /= len; zz /= len;
    let xx = up[1] * zz - up[2] * zy;
    let xy = up[2] * zx - up[0] * zz;
    let xz = up[0] * zy - up[1] * zx;
    len = Math.hypot(xx, xy, xz) || 1;
    xx /= len; xy /= len; xz /= len;
    const yx = zy * xz - zz * xy;
    const yy = zz * xx - zx * xz;
    const yz = zx * xy - zy * xx;
    out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
    out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
    out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
    out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
    out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
    out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
    out[15] = 1;
    return out;
  }

  function matMul(a, b, out = new Float32Array(16)) {
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        out[j * 4 + i] =
          a[i] * b[j * 4] +
          a[i + 4] * b[j * 4 + 1] +
          a[i + 8] * b[j * 4 + 2] +
          a[i + 12] * b[j * 4 + 3];
      }
    }
    return out;
  }

  function useMesh(vbo, count) {
    if (activeMeshVbo === vbo) return;
    activeMeshVbo = vbo;
    activeMeshCount = count;
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 36, 0);
    gl.vertexAttribPointer(aNorm, 3, gl.FLOAT, false, 36, 24);
  }

  function beginBoxBatch() {
    if (boxBatchActive) return;
    boxBatchActive = true;
    gl.disableVertexAttribArray(aCol);
    activeMeshVbo = null;
    useMesh(boxVbo, boxVertCount);
  }

  function endBoxBatch() {
    if (!boxBatchActive) return;
    boxBatchActive = false;
    activeMeshVbo = null;
    gl.enableVertexAttribArray(aCol);
  }

  function drawMeshBox(vbo, count, vp, x, y, z, sx, sy, sz, col) {
    const autoBatch = !boxBatchActive;
    if (autoBatch) beginBoxBatch();
    useMesh(vbo, count);
    scratchModel[0] = sx; scratchModel[1] = 0;  scratchModel[2] = 0;  scratchModel[3] = 0;
    scratchModel[4] = 0;  scratchModel[5] = sy; scratchModel[6] = 0;  scratchModel[7] = 0;
    scratchModel[8] = 0;  scratchModel[9] = 0;  scratchModel[10] = sz; scratchModel[11] = 0;
    scratchModel[12] = x; scratchModel[13] = y; scratchModel[14] = z; scratchModel[15] = 1;
    matMul(vp, scratchModel, scratchMvp);
    gl.uniformMatrix4fv(uMvp, false, scratchMvp);
    gl.vertexAttrib3f(aCol, col[0], col[1], col[2]);
    gl.drawArrays(gl.TRIANGLES, 0, count);
    if (autoBatch) endBoxBatch();
  }

  function drawMeshPart(vbo, count, vp, px, py, pz, yaw, ox, oy, oz, sx, sy, sz, col, pitch = 0) {
    const autoBatch = !boxBatchActive;
    if (autoBatch) beginBoxBatch();
    useMesh(vbo, count);
    const cy = Math.cos(-yaw), syY = Math.sin(-yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const wx = px + ox * cy + oz * syY;
    const wy = py + oy;
    const wz = pz - ox * syY + oz * cy;
    scratchModel[0] = cy * sx;  scratchModel[1] = 0;        scratchModel[2] = -syY * sx;      scratchModel[3] = 0;
    scratchModel[4] = syY * sp * sy; scratchModel[5] = cp * sy; scratchModel[6] = cy * sp * sy; scratchModel[7] = 0;
    scratchModel[8] = syY * cp * sz; scratchModel[9] = -sp * sz; scratchModel[10] = cy * cp * sz; scratchModel[11] = 0;
    scratchModel[12] = wx;      scratchModel[13] = wy;      scratchModel[14] = wz;            scratchModel[15] = 1;
    matMul(vp, scratchModel, scratchMvp);
    gl.uniformMatrix4fv(uMvp, false, scratchMvp);
    gl.vertexAttrib3f(aCol, col[0], col[1], col[2]);
    gl.drawArrays(gl.TRIANGLES, 0, count);
    if (autoBatch) endBoxBatch();
  }

  function drawBox(vp, x, y, z, sx, sy, sz, col) { drawMeshBox(boxVbo, boxVertCount, vp, x, y, z, sx, sy, sz, col); }
  function drawPart(vp, px, py, pz, yaw, ox, oy, oz, sx, sy, sz, col, pitch = 0) { drawMeshPart(boxVbo, boxVertCount, vp, px, py, pz, yaw, ox, oy, oz, sx, sy, sz, col, pitch); }
  function drawSphere(vp, x, y, z, sx, sy, sz, col) { drawMeshBox(sphereVbo, sphereVertCount, vp, x, y, z, sx, sy, sz, col); }
  function drawSpherePart(vp, px, py, pz, yaw, ox, oy, oz, sx, sy, sz, col, pitch = 0) { drawMeshPart(sphereVbo, sphereVertCount, vp, px, py, pz, yaw, ox, oy, oz, sx, sy, sz, col, pitch); }
  function drawCyl(vp, x, y, z, sx, sy, sz, col) { drawMeshBox(cylVbo, cylVertCount, vp, x, y, z, sx, sy, sz, col); }
  function drawCylPart(vp, px, py, pz, yaw, ox, oy, oz, sx, sy, sz, col, pitch = 0) { drawMeshPart(cylVbo, cylVertCount, vp, px, py, pz, yaw, ox, oy, oz, sx, sy, sz, col, pitch); }
  function drawCone(vp, x, y, z, sx, sy, sz, col) { drawMeshBox(coneVbo, coneVertCount, vp, x, y, z, sx, sy, sz, col); }
  function drawConePart(vp, px, py, pz, yaw, ox, oy, oz, sx, sy, sz, col, pitch = 0) { drawMeshPart(coneVbo, coneVertCount, vp, px, py, pz, yaw, ox, oy, oz, sx, sy, sz, col, pitch); }

  // --- Raycast for Build / Break ---
  function raycastBlock(maxDist = 7.0) {
    const fx = Math.sin(player.yaw) * Math.cos(player.pitch);
    const fy = -Math.sin(player.pitch);
    const fz = -Math.cos(player.yaw) * Math.cos(player.pitch);
    const eyeY = player.y + 1.45;
    let prevX = Math.floor(player.x), prevY = Math.floor(eyeY), prevZ = Math.floor(player.z);

    for (let t = 0.2; t <= maxDist; t += 0.12) {
      const rx = Math.floor(player.x + fx * t);
      const ry = Math.floor(eyeY + fy * t);
      const rz = Math.floor(player.z + fz * t);
      if (getBlock(rx, ry, rz) !== 0) {
        return { hx: rx, hy: ry, hz: rz, px: prevX, py: prevY, pz: prevZ };
      }
      prevX = rx; prevY = ry; prevZ = rz;
    }
    return null;
  }

  // --- Actions ---
  function fireBlaster() {
    const fx = Math.sin(player.yaw) * Math.cos(player.pitch);
    const fy = -Math.sin(player.pitch);
    const fz = -Math.cos(player.yaw) * Math.cos(player.pitch);
    const speed = state.owned.blaster_mk2 ? 32 : 20;
    entities.bolts.push({
      x: player.x + fx * 0.5, y: player.y + 1.3 + fy * 0.3, z: player.z + fz * 0.5,
      vx: fx * speed, vy: fy * speed, vz: fz * speed,
      life: 1.4,
    });
    player.actionType = "SHOOT";
    player.actionTimer = 0.24;
    spawnParticles(player.x + fx * 0.7, player.y + 1.25, player.z + fz * 0.7, state.owned.blaster_mk2 ? [1.0, 0.78, 0.2] : [0.25, 0.95, 1.0], 3);
    window.VsmartAudio.playBlaster();
  }

  function spawnParticles(x, y, z, col, count = 8) {
    for (let i = 0; i < count; i++) {
      entities.particles.push({
        x, y, z,
        vx: (Math.random() - 0.5) * 6,
        vy: 2 + Math.random() * 4.5,
        vz: (Math.random() - 0.5) * 6,
        col,
        life: 0.45 + Math.random() * 0.25,
      });
    }
  }

  function handlePrimaryAction() {
    if (state.screen !== "PLAY" || state.paused || state.adPaused) return;
    if (state.buildMode) {
      player.actionType = "SWING";
      player.actionTimer = 0.24;
      const hit = raycastBlock();
      if (hit && hit.hy > 0) {
        const oldId = getBlock(hit.hx, hit.hy, hit.hz);
        if (setBlock(hit.hx, hit.hy, hit.hz, 0, true)) {
          const col = BLOCKS[oldId - 1]?.color || [0.8, 0.8, 0.8];
          spawnParticles(hit.hx + 0.5, hit.hy + 0.5, hit.hz + 0.5, col, 10);
          window.VsmartAudio.playBreak();
          if (oldId === 10 || oldId === 11) {
            state.inventory.wood = (state.inventory.wood || 0) + 1;
            spawnPopup(hit.hx + 0.5, hit.hy + 1.1, hit.hz + 0.5, "+1 Wood", "#fbbf24");
          } else if (oldId === 9 || oldId === 5 || oldId === 2) {
            state.inventory.stone = (state.inventory.stone || 0) + 1;
            if (oldId === 9 && Math.random() < 0.28) {
              state.inventory.iron = (state.inventory.iron || 0) + 1;
              spawnPopup(hit.hx + 0.5, hit.hy + 1.1, hit.hz + 0.5, "+1 Stone +1 Iron", "#e2e8f0");
            } else {
              spawnPopup(hit.hx + 0.5, hit.hy + 1.1, hit.hz + 0.5, "+1 Stone", "#cbd5e1");
            }
          }
          persistSave();
          advanceMission("BUILD", 1);
        }
      }
    } else {
      fireBlaster();
    }
  }

  function findNearbyVehicle() {
    for (const v of entities.vehicles) {
      if (Math.hypot(v.x - player.x, v.z - player.z) < 3.1) return v;
    }
    return null;
  }

  function findNearbyNpc() {
    const npc = entities.npc;
    if (!npc) return null;
    return Math.hypot(npc.x - player.x, npc.z - player.z) < 3.1 ? npc : null;
  }

  function handleSecondaryAction() {
    if (state.screen !== "PLAY" || state.paused || state.adPaused) return;
    if (player.vehicle) {
      player.x = player.vehicle.x + 1.4;
      player.z = player.vehicle.z + 1.4;
      player.y = getGroundY(player.x, player.z) + 0.2;
      player.vehicle.speed = 0;
      showToast(`Exited ${player.vehicle.name}`);
      player.vehicle = null;
      return;
    }
    // Check nearby Quiz Chest first
    const nearChest = findNearbyChest();
    if (nearChest) {
      openQuizModal(nearChest);
      return;
    }
    const nearVeh = findNearbyVehicle();
    if (nearVeh) {
      player.vehicle = nearVeh;
      showToast(`Driving ${nearVeh.name}! WASD to steer, [E] to exit`);
      window.VsmartAudio.playDash();
      return;
    }
    const nearNpc = findNearbyNpc();
    if (nearNpc) {
      if ((state.inventory.wood || 0) >= 2) {
        state.inventory.wood -= 2;
        state.coins += 25;
        spawnPopup(nearNpc.x, nearNpc.y + 2.1, nearNpc.z, "+25 Coins", "#fde047");
        showToast("Ranger Kai: Thanks for 2 Wood! +25 Coins");
        window.VsmartAudio.playStar();
        persistSave();
        syncHud();
      } else if (state.hunger < 75 || state.thirst < 75) {
        state.hunger = Math.min(100, state.hunger + 25);
        state.thirst = Math.min(100, state.thirst + 25);
        showToast("Ranger Kai: Here's food & water! Stay safe out there.");
        window.VsmartAudio.playEat();
      } else {
        showToast("Ranger Kai: Bring me 2 Wood to trade for +25 Coins!");
      }
      advanceStory(0);
      return;
    }
    if (state.buildMode) {
      player.actionType = "SWING";
      player.actionTimer = 0.24;
      const hit = raycastBlock();
      if (hit) {
        const blockId = BLOCKS[state.selectedSlot].id;
        if (setBlock(hit.px, hit.py, hit.pz, blockId, true)) {
          window.VsmartAudio.playPlace();
          advanceMission("BUILD", 1);
        }
      }
    }
  }

  const ZONES = [
    { id: "camp", name: "Explorer Camp", x: WORLD_SIZE / 2 - 8, z: WORLD_SIZE / 2 - 5, r: 7.5 },
    { id: "lake", name: "Crystal Lake", x: WORLD_SIZE / 2 + 9, z: WORLD_SIZE / 2 - 1, r: 7.0 },
    { id: "ruins", name: "Ancient Ruins", x: WORLD_SIZE / 2 + 12, z: WORLD_SIZE / 2 + 10, r: 6.5 },
    { id: "highlands", name: "Palm Highlands", x: WORLD_SIZE / 2 - 12, z: WORLD_SIZE / 2 + 11, r: 7.0 },
  ];

  const STORY_STEPS = [
    { title: "Talk to Ranger Kai [E]", reward: 40 },
    { title: "Craft Item in Backpack [I]", reward: 50 },
    { title: "Drive Jeep to Ancient Ruins", reward: 60 },
    { title: "Sail Lake Boat on Crystal Lake", reward: 60 },
  ];

  function advanceStory(step) {
    if (state.storyStep !== step || step >= STORY_STEPS.length) return;
    const reward = STORY_STEPS[step].reward;
    state.storyStep += 1;
    state.coins += reward;
    window.VsmartCG.happytime();
    window.VsmartAudio.playStar();
    showToast(`Story Complete! +${reward} Coins`);
    persistSave();
    syncHud();
  }

  function findNearbyChest() {
    for (const c of entities.chests) {
      if (c.opened) continue;
      if (Math.hypot(c.x - player.x, c.z - player.z) < 3.2) return c;
    }
    return null;
  }

  function advanceMission(type, amt) {
    if (state.mission.type !== type) return;
    state.mission.progress += amt;
    if (state.mission.progress >= state.mission.goal) {
      state.coins += state.mission.reward;
      window.VsmartCG.happytime();
      window.VsmartAudio.playStar();
      showToast(`Mission Complete! +${state.mission.reward} Coins`);
      const nextTypes = ["BOTS", "FRUIT", "QUIZ", "BUILD", "STARS"];
      const nextType = nextTypes[(nextTypes.indexOf(type) + 1) % nextTypes.length];
      state.mission = {
        type: nextType,
        progress: 0,
        goal: nextType === "BOTS" ? 3 : nextType === "FRUIT" ? 2 : nextType === "QUIZ" ? 1 : nextType === "BUILD" ? 5 : 2,
        reward: nextType === "QUIZ" ? 80 : 65,
      };
      persistSave();
    }
    syncHud();
  }

  // --- Physics & Update ---
  function isSolidAt(x, y, z) {
    const id = getBlock(Math.floor(x), Math.floor(y), Math.floor(z));
    return id !== 0 && id !== 7;
  }

  function collidesPlayer(x, y, z) {
    const r = 0.30;
    const heights = [y + 0.35, y + 1.05, y + 1.55];
    for (const hy of heights) {
      if (
        isSolidAt(x - r, hy, z - r) ||
        isSolidAt(x + r, hy, z - r) ||
        isSolidAt(x - r, hy, z + r) ||
        isSolidAt(x + r, hy, z + r)
      ) {
        return true;
      }
    }
    // Prevent clipping into trees, palms, boulders, and unopened chests
    for (const pm of entities.palms) {
      if (y < pm.y + pm.height && Math.hypot(x - pm.x, z - pm.z) < 0.55) return true;
    }
    for (const tr of entities.trees) {
      if (y < tr.y + tr.height && Math.hypot(x - tr.x, z - tr.z) < 0.62) return true;
    }
    for (const rk of entities.rocks) {
      if (y < rk.y + rk.sy + 0.2 && Math.hypot(x - rk.x, z - rk.z) < rk.sx * 0.55 + 0.25) return true;
    }
    for (const c of entities.chests) {
      if (!c.opened && Math.abs(y - c.y) < 1.4 && Math.hypot(x - c.x, z - c.z) < 0.68) return true;
    }
    if (entities.house) {
      const h = entities.house;
      if (y < h.y + 4.0 && Math.abs(x - h.x) < 2.35 && Math.abs(z - h.z) < 2.35) return true;
    }
    return false;
  }

  const prevPadBtns = {};
  let padJumpHeld = false;
  let padSprintHeld = false;

  function pollGamepad(dt) {
    if (!navigator.getGamepads) return { mx: 0, mz: 0 };
    const pads = navigator.getGamepads();
    const gp = pads && (pads[0] || pads[1] || pads[2] || pads[3]);
    if (!gp) { padJumpHeld = false; padSprintHeld = false; return { mx: 0, mz: 0 }; }

    const dz = (v) => (Math.abs(v) < 0.18 ? 0 : v);
    let mx = dz(gp.axes[0] || 0);
    let mz = dz(gp.axes[1] || 0);
    if (gp.buttons[12]?.pressed) mz -= 1; // D-Pad Up
    if (gp.buttons[13]?.pressed) mz += 1; // D-Pad Down
    if (gp.buttons[14]?.pressed) mx -= 1; // D-Pad Left
    if (gp.buttons[15]?.pressed) mx += 1; // D-Pad Right

    const rx = dz(gp.axes[2] || 0);
    const ry = dz(gp.axes[3] || 0);
    if (rx !== 0 || ry !== 0) {
      player.yaw += rx * 2.4 * dt;
      player.pitch = Math.max(-1.2, Math.min(1.2, player.pitch + ry * 1.8 * dt));
    }

    padJumpHeld = !!gp.buttons[0]?.pressed; // A / Cross
    padSprintHeld = !!gp.buttons[10]?.pressed; // L3 Sprint

    const edge = (idx) => {
      const nowPressed = !!gp.buttons[idx]?.pressed;
      const was = !!prevPadBtns[idx];
      prevPadBtns[idx] = nowPressed;
      return nowPressed && !was;
    };

    if (edge(2) || edge(7)) handlePrimaryAction();   // X / RT -> Shoot or Break
    if (edge(3) || edge(6)) handleSecondaryAction(); // Y / LT -> Place or Open Box
    if (edge(1)) { state.buildMode = !state.buildMode; syncHud(); } // B -> Toggle Mode
    if (edge(4)) { state.selectedSlot = (state.selectedSlot + 7) % 8; renderHotbar(); } // LB
    if (edge(5)) { state.selectedSlot = (state.selectedSlot + 1) % 8; renderHotbar(); } // RB
    if (edge(8)) { // Select -> Toggle Full Map
      if (ui.fullmap && !ui.fullmap.classList.contains("hidden")) ui.btnCloseFullmap?.click();
      else ui.minimap?.click();
    }
    if (edge(9)) { document.getElementById("btn-pause").click(); } // Start -> Pause

    return { mx, mz };
  }

  function update(dt) {
    if (state.screen !== "PLAY" || state.paused || state.adPaused) return;

    const pad = pollGamepad(dt);
    const inWater = getBlock(Math.floor(player.x), Math.floor(player.y + 0.35), Math.floor(player.z)) === 7;
    player.swimming = inWater && !state.flyMode;
    player.crouching = !player.swimming && !!keys["KeyC"];
    const wantsSprint = keys["ShiftLeft"] || keys["ShiftRight"] || padSprintHeld;
    const isSprinting = wantsSprint && state.stamina > 2 && !player.crouching;
    const baseSpeed = (state.owned.boots_speed ? 9.5 : 7.0) * (state.boostTimer > 0 ? 1.35 : 1.0);
    const speed = player.swimming ? baseSpeed * 0.72 : player.crouching ? baseSpeed * 0.58 : (isSprinting ? baseSpeed * 1.4 : baseSpeed);

    // Survival Meters: Stamina, Hunger, Thirst
    if (isSprinting && player.isMoving) {
      state.stamina = Math.max(0, state.stamina - dt * 18);
    } else {
      state.stamina = Math.min(100, state.stamina + dt * (player.isMoving ? 10 : 18));
    }
    state.hunger = Math.max(0, state.hunger - dt * 0.32);
    state.thirst = player.swimming
      ? Math.min(100, state.thirst + dt * 26)
      : Math.max(0, state.thirst - dt * 0.42);
    if (state.hunger <= 0 || state.thirst <= 0) {
      state.hp = Math.max(1, state.hp - dt * 1.2);
    }
    if (ui.barHunger) ui.barHunger.style.width = `${Math.round(state.hunger)}%`;
    if (ui.barThirst) ui.barThirst.style.width = `${Math.round(state.thirst)}%`;
    if (ui.barStamina) ui.barStamina.style.width = `${Math.round(state.stamina)}%`;
    let mx = touchInput.moveX + pad.mx;
    let mz = touchInput.moveZ + pad.mz;
    if (keys["KeyW"] || keys["ArrowUp"]) mz -= 1;
    if (keys["KeyS"] || keys["ArrowDown"]) mz += 1;
    if (keys["KeyA"] || keys["ArrowLeft"]) mx -= 1;
    if (keys["KeyD"] || keys["ArrowRight"]) mx += 1;

    const len = Math.hypot(mx, mz);
    if (player.vehicle) {
      const v = player.vehicle;
      const throttle = -mz;
      const steer = -mx;
      const maxSpd = v.kind === "JEEP" ? 13.5 : 9.5;
      v.speed += (throttle * maxSpd - v.speed) * Math.min(1, dt * 4.5);
      if (Math.abs(v.speed) > 0.3) {
        v.yaw += steer * 2.1 * dt * (v.speed >= 0 ? 1 : -1);
      }
      const vx = Math.sin(v.yaw) * v.speed;
      const vz = -Math.cos(v.yaw) * v.speed;
      const nx = Math.max(4, Math.min(WORLD_SIZE - 4, v.x + vx * dt));
      const nz = Math.max(4, Math.min(WORLD_SIZE - 4, v.z + vz * dt));
      const gy = getGroundY(nx, nz);
      const inLake = getBlock(Math.floor(nx), Math.floor(gy - 1), Math.floor(nz)) === 7 || getBlock(Math.floor(nx), 5, Math.floor(nz)) === 7;
      let hitObs = false;
      if (v.kind === "JEEP") {
        if (entities.house && Math.abs(nx - entities.house.x) < 3.1 && Math.abs(nz - entities.house.z) < 3.1) hitObs = true;
        for (const tr of entities.trees) { if (Math.hypot(nx - tr.x, nz - tr.z) < 1.2) { hitObs = true; break; } }
        for (const rk of entities.rocks) { if (Math.hypot(nx - rk.x, nz - rk.z) < rk.sx * 0.6 + 0.8) { hitObs = true; break; } }
      }
      if (!hitObs && ((v.kind === "BOAT" && inLake) || (v.kind === "JEEP" && !inLake))) {
        v.x = nx;
        v.z = nz;
        v.y = v.kind === "BOAT" ? 5.85 : gy;
      } else {
        v.speed *= -0.25;
      }
      player.x = v.x;
      player.y = v.y + 0.55;
      player.z = v.z;
      player.visualYaw = v.yaw;
      player.isMoving = Math.abs(v.speed) > 0.5;
    } else {
      player.isMoving = len > 0.01;
      let targetVx = 0, targetVz = 0;
      if (player.isMoving) {
        mx /= len; mz /= len;
        const sinY = Math.sin(player.yaw);
        const cosY = Math.cos(player.yaw);
        targetVx = (mx * cosY - mz * sinY) * speed;
        targetVz = (mx * sinY + mz * cosY) * speed;
      }
      const accel = player.onGround ? 14 : 6;
      player.vx += (targetVx - player.vx) * Math.min(1, dt * accel);
      player.vz += (targetVz - player.vz) * Math.min(1, dt * accel);
    }

    const hSpeed = Math.hypot(player.vx, player.vz);
    if (hSpeed > 0.4) {
      const prevPhase = player.walkPhase;
      player.walkPhase += dt * (hSpeed * 1.45);
      if (player.onGround && Math.floor(player.walkPhase / Math.PI) !== Math.floor(prevPhase / Math.PI)) {
        window.VsmartAudio.playFootstep();
      }
      const nx = player.x + player.vx * dt;
      const nz = player.z + player.vz * dt;
      if (!collidesPlayer(nx, player.y, player.z)) {
        player.x = nx;
      } else if ((player.onGround || player.swimming) && !collidesPlayer(nx, player.y + 1.05, player.z)) {
        player.x = nx;
        player.y += 0.55;
      } else {
        player.vx = 0;
      }
      if (!collidesPlayer(player.x, player.y, nz)) {
        player.z = nz;
      } else if ((player.onGround || player.swimming) && !collidesPlayer(player.x, player.y + 1.05, nz)) {
        player.z = nz;
        player.y += 0.55;
      } else {
        player.vz = 0;
      }
    }

    if (player.vehicle) {
      player.vy = 0;
    } else if (state.flyMode) {
      player.vy = 0;
      if (keys["Space"] || padJumpHeld) player.vy = 6.5;
      if (keys["KeyC"]) player.vy = -6.5;
      const ny = player.y + player.vy * dt;
      if (player.vy > 0 && isSolidAt(player.x, ny + 1.75, player.z)) {
        player.vy = 0;
      } else if (player.vy < 0 && isSolidAt(player.x, ny, player.z)) {
        player.vy = 0;
      } else {
        player.y = Math.min(WORLD_HEIGHT + 6, ny);
      }
    } else if (player.swimming) {
      player.vy += ((5.05 - player.y) * 6.0 - player.vy) * Math.min(1, dt * 6);
      if (keys["Space"] || padJumpHeld) player.vy = 7.2;
      const ny = player.y + player.vy * dt;
      if (player.vy < 0 && isSolidAt(player.x, ny, player.z)) {
        player.y = Math.floor(ny) + 1;
        player.vy = 0;
        player.onGround = true;
      } else {
        player.y = ny;
        player.onGround = false;
      }
    } else {
      player.vy -= 22 * dt;
      const ny = player.y + player.vy * dt;
      if (player.vy > 0 && isSolidAt(player.x, ny + 1.75, player.z)) {
        player.vy = 0;
      } else if (player.vy < 0 && isSolidAt(player.x, ny, player.z)) {
        if (player.vy < -7) {
          spawnParticles(player.x, Math.floor(ny) + 1.05, player.z, [0.82, 0.80, 0.72], 5);
          player.squashY = 0.80;
        }
        player.y = Math.floor(ny) + 1;
        player.vy = 0;
        player.onGround = true;
      } else {
        player.y = ny;
        player.onGround = false;
      }
      if ((keys["Space"] || padJumpHeld) && player.onGround) {
        player.vy = 8.4;
        player.onGround = false;
        player.squashY = 1.20;
        window.VsmartAudio.playJump();
      }
    }

    player.x = Math.max(2, Math.min(WORLD_SIZE - 2, player.x));
    player.z = Math.max(2, Math.min(WORLD_SIZE - 2, player.z));

    if (player.y < 1) {
      player.x = WORLD_SIZE / 2 + 0.5;
      player.y = 12;
      player.z = WORLD_SIZE / 2 + 0.5;
      player.vy = 0;
    }

    // Smooth yaw follow, squash/stretch recovery, dash & combo timers
    const yawDiff = ((player.yaw - player.visualYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    player.visualYaw += yawDiff * Math.min(1, dt * 16);
    player.squashY += (1.0 - player.squashY) * Math.min(1, dt * 12);
    if (player.dashTimer > 0) player.dashTimer = Math.max(0, player.dashTimer - dt);
    if (player.dashCooldown > 0) player.dashCooldown = Math.max(0, player.dashCooldown - dt);
    if (state.boostTimer > 0) {
      const prevSec = Math.ceil(state.boostTimer);
      state.boostTimer = Math.max(0, state.boostTimer - dt);
      if (Math.ceil(state.boostTimer) !== prevSec) syncHud();
    }
    state.weatherTimer -= dt;
    if (state.weatherTimer <= 0) {
      const order = ["CLEAR", "RAIN", "FOGGY"];
      state.weather = order[(order.indexOf(state.weather) + 1) % order.length];
      state.weatherTimer = state.weather === "CLEAR" ? 65 : 35;
      showToast(state.weather === "RAIN" ? "Tropical Rain Started!" : state.weather === "FOGGY" ? "Jungle Mist Rolling In..." : "Skies Cleared!");
    }
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }

    // Action timer decay
    if (player.actionTimer > 0) {
      player.actionTimer = Math.max(0, player.actionTimer - dt);
      if (player.actionTimer === 0) player.actionType = "NONE";
    }

    // Pet follow (ground-snapped)
    player.petX += (player.x - 1.3 - player.petX) * Math.min(1, dt * 4);
    player.petZ += (player.z - 1.3 - player.petZ) * Math.min(1, dt * 4);
    const petTargetY = Math.max(player.y + 0.3, getGroundY(player.petX, player.petZ) + 0.15);
    player.petY += (petTargetY - player.petY) * Math.min(1, dt * 6);

    // Wild Jungle Animals update
    for (const an of entities.animals) {
      an.phase += dt;
      if (an.kind === "DEER") {
        const pdx = an.x - player.x;
        const pdz = an.z - player.z;
        const pdist = Math.hypot(pdx, pdz);
        if (pdist < 5.5 && pdist > 0.1) {
          const nx = Math.max(4, Math.min(WORLD_SIZE - 4, an.x + (pdx / pdist) * 4.5 * dt));
          const nz = Math.max(4, Math.min(WORLD_SIZE - 4, an.z + (pdz / pdist) * 4.5 * dt));
          an.yaw = Math.atan2(nx - an.x, nz - an.z) + Math.PI;
          an.x = nx; an.z = nz;
          an.phase += dt * 1.4;
        } else {
          const ang = an.phase * 0.45;
          const nx = an.homeX + Math.cos(ang) * 3.2;
          const nz = an.homeZ + Math.sin(ang) * 3.2;
          an.yaw = Math.atan2(nx - an.x, nz - an.z) + Math.PI;
          an.x = nx; an.z = nz;
        }
        an.y = getGroundY(an.x, an.z);
      } else if (an.kind === "RABBIT") {
        const ang = an.phase * 0.9;
        const nx = an.homeX + Math.cos(ang) * 2.2;
        const nz = an.homeZ + Math.sin(ang) * 2.2;
        an.yaw = Math.atan2(nx - an.x, nz - an.z) + Math.PI;
        an.x = nx; an.z = nz;
        an.y = getGroundY(an.x, an.z) + Math.abs(Math.sin(an.phase * 5.0)) * 0.25;
      } else if (an.kind === "PARROT") {
        const ang = an.phase * 0.65;
        const nx = an.homeX + Math.cos(ang) * 11.5;
        const nz = an.homeZ + Math.sin(ang) * 11.5;
        an.yaw = Math.atan2(nx - an.x, nz - an.z) + Math.PI;
        an.x = nx; an.z = nz;
        an.y = 13.5 + Math.sin(an.phase * 2.2) * 0.7;
      } else if (an.kind === "BUTTERFLY") {
        const ang = an.phase * 1.4;
        an.x = an.homeX + Math.cos(ang) * 1.4;
        an.z = an.homeZ + Math.sin(ang * 1.3) * 1.4;
        an.yaw = ang;
        an.y = getGroundY(an.x, an.z) + 1.0 + Math.sin(an.phase * 4.5) * 0.3;
      }
    }

    // Particles & Floating Popups
    for (let i = entities.particles.length - 1; i >= 0; i--) {
      const p = entities.particles[i];
      p.vy -= 14 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.life -= dt;
      if (p.life <= 0) entities.particles.splice(i, 1);
    }
    for (let i = entities.popups.length - 1; i >= 0; i--) {
      const pop = entities.popups[i];
      pop.y += 1.25 * dt;
      pop.life -= dt;
      if (pop.life <= 0) entities.popups.splice(i, 1);
    }

    // Stars
    for (const s of entities.stars) {
      if (s.collected) continue;
      if (Math.hypot(s.x - player.x, s.y - (player.y + 1), s.z - player.z) < 1.8) {
        s.collected = true;
        state.coins += 25;
        state.starsTotal += 1;
        spawnParticles(s.x, s.y, s.z, [1.0, 0.85, 0.15], 12);
        spawnPopup(s.x, s.y + 0.6, s.z, "+25", "#fde047");
        window.VsmartAudio.playStar();
        showToast("Star Collected! +25 Coins");
        advanceMission("STARS", 1);
        persistSave();
      }
    }

    // Edible Jungle Fruits (Heal +20 HP, +15 Shield, 10s Power Boost)
    for (const f of entities.fruits) {
      if (f.collected) {
        f.respawn -= dt;
        if (f.respawn <= 0) f.collected = false;
        continue;
      }
      if (Math.hypot(f.x - player.x, f.y - (player.y + 0.8), f.z - player.z) < 1.7) {
        f.collected = true;
        f.respawn = 18.0;
        state.hp = Math.min(state.maxHp, state.hp + 20);
        state.shield = Math.min(state.maxShield, state.shield + 15);
        state.hunger = Math.min(100, state.hunger + 30);
        state.thirst = Math.min(100, state.thirst + 15);
        state.inventory.berry = (state.inventory.berry || 0) + 1;
        state.boostTimer = 10.0;
        player.squashY = 1.16;
        const pCol = f.kind === "MANGO" ? [1.0, 0.72, 0.12] : f.kind === "APPLE" ? [0.95, 0.25, 0.22] : [0.65, 0.25, 0.92];
        spawnParticles(f.x, f.y, f.z, pCol, 12);
        spawnPopup(f.x, f.y + 0.7, f.z, "+20 HP BOOST!", "#34d399");
        window.VsmartAudio.playEat();
        showToast(`${f.kind === "MANGO" ? "Jungle Mango" : f.kind === "APPLE" ? "Wild Apple" : "Energy Berries"}! +20 HP & 10s Boost`);
        advanceMission("FRUIT", 1);
        syncHud();
      }
    }

    // Bolts
    for (let i = entities.bolts.length - 1; i >= 0; i--) {
      const b = entities.bolts[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      b.life -= dt;
      if (b.life <= 0 || isSolidAt(b.x, b.y, b.z)) {
        entities.bolts.splice(i, 1);
        continue;
      }
      for (const bot of entities.bots) {
        if (bot.popped) continue;
        const hitRad = bot.isBoss ? 1.55 : 1.1;
        if (Math.hypot(bot.x - b.x, bot.y + 0.5 - b.y, bot.z - b.z) < hitRad) {
          const dmg = (state.owned.blaster_mk2 ? 2 : 1) + (state.boostTimer > 0 ? 1 : 0);
          bot.hp -= dmg;
          bot.hitTimer = 0.18;
          entities.bolts.splice(i, 1);
          ui.crosshair.classList.add("hit");
          setTimeout(() => ui.crosshair.classList.remove("hit"), 110);
          if (bot.hp <= 0) {
            bot.popped = true;
            state.combo += 1;
            state.comboTimer = 3.5;
            const mult = Math.min(4, state.combo);
            const reward = (bot.isBoss ? 100 : 15) * mult;
            state.coins += reward;
            if (bot.isBoss) {
              state.shield = Math.min(state.maxShield, state.shield + 20);
              spawnPopup(bot.x, bot.y + 1.5, bot.z, `BOSS! +${reward}`, "#facc15");
            } else {
              spawnPopup(bot.x, bot.y + 1.1, bot.z, mult > 1 ? `+${reward} (${mult}x!)` : `+${reward}`, mult > 1 ? "#38bdf8" : "#86efac");
            }
            spawnParticles(bot.x, bot.y + 0.4, bot.z, bot.isBoss ? [1.0, 0.85, 0.2] : [0.2, 0.9, 0.4], bot.isBoss ? 22 : 14);
            window.VsmartAudio.playPop();
            advanceMission("BOTS", 1);
            persistSave();
          } else {
            spawnPopup(bot.x, bot.y + 1.1, bot.z, `-${dmg}`, "#fca5a5");
          }
          break;
        }
      }
    }

    // SlimeBots & Combat Damage
    if (state.hurtCooldown > 0) state.hurtCooldown -= dt;
    if (state.hurtCooldown <= 0 && state.shield < state.maxShield) {
      state.shield = Math.min(state.maxShield, state.shield + 3 * dt);
    }

    let alive = 0;
    for (const bot of entities.bots) {
      if (bot.popped) continue;
      alive++;
      if (bot.hitTimer > 0) bot.hitTimer = Math.max(0, bot.hitTimer - dt);
      const dx = player.x - bot.x;
      const dz = player.z - bot.z;
      const d = Math.hypot(dx, dz) || 1;
      const botSpeed = bot.isBoss ? 1.85 : 2.2;
      if (d < 14 && d > 1.0) {
        bot.x += (dx / d) * botSpeed * dt;
        bot.z += (dz / d) * botSpeed * dt;
      }
      bot.y = getGroundY(bot.x, bot.z) + (bot.isBoss ? 0.80 : 0.45);
      if (d < (bot.isBoss ? 1.65 : 1.25) && Math.abs(player.y - bot.y) < 1.6 && state.hurtCooldown <= 0 && player.dashTimer <= 0) {
        state.hurtCooldown = 0.9;
        let dmg = 14;
        if (state.shield > 0) {
          const absorbed = Math.min(state.shield, dmg);
          state.shield -= absorbed;
          dmg -= absorbed;
        }
        if (dmg > 0) state.hp = Math.max(0, state.hp - dmg);
        ui.hurtFlash.classList.remove("hidden");
        setTimeout(() => ui.hurtFlash.classList.add("hidden"), 180);
        window.VsmartAudio.playError();
        syncHud();
        if (state.hp <= 0) {
          triggerGameOver();
          return;
        }
      }
    }
    if (alive === 0) {
      state.wave++;
      if (state.wave > state.bestWave) {
        state.bestWave = state.wave;
        persistSave();
      }
      showToast(`Wave ${state.wave} Incoming!`);
      window.VsmartCG.happytime();
      if (state.wave % 2 === 0) {
        window.VsmartCG.requestMidgameAd(() => spawnBotWave(3 + state.wave));
      } else {
        spawnBotWave(3 + state.wave);
      }
    }

    const nearChest = findNearbyChest();
    const nearVeh = !player.vehicle && findNearbyVehicle();
    const nearNpc = !player.vehicle && findNearbyNpc();
    if (player.vehicle) {
      ui.interactPrompt.textContent = `Driving ${player.vehicle.name} — Press [E] to Exit`;
      ui.interactPrompt.classList.remove("hidden");
    } else if (nearChest) {
      ui.interactPrompt.textContent = nearChest.isToolBox ? "Press [E] or Tap to Open Tool Forge Box!" : "Press [E] or Tap to Open Mystery Box!";
      ui.interactPrompt.classList.remove("hidden");
    } else if (nearVeh) {
      ui.interactPrompt.textContent = `Press [E] or Tap to ${nearVeh.kind === "BOAT" ? "Sail" : "Drive"} ${nearVeh.name}!`;
      ui.interactPrompt.classList.remove("hidden");
    } else if (nearNpc) {
      ui.interactPrompt.textContent = "Press [E] or Tap to Talk to Ranger Kai!";
      ui.interactPrompt.classList.remove("hidden");
    } else {
      ui.interactPrompt.classList.add("hidden");
    }

    // Named Location Discovery & Zone Tracking
    let activeZone = "Central Clearing";
    for (const z of ZONES) {
      if (Math.hypot(player.x - z.x, player.z - z.z) <= z.r) {
        activeZone = z.name;
        if (!state.discovered[z.id]) {
          state.discovered[z.id] = true;
          state.coins += 30;
          window.VsmartAudio.playStar();
          showToast(`Discovered: ${z.name}! +30 Coins`);
          persistSave();
          syncHud();
        }
        if (z.id === "ruins" && player.vehicle?.kind === "JEEP") advanceStory(2);
        break;
      }
    }
    state.currentZone = activeZone;
    if (player.vehicle?.kind === "BOAT" && Math.abs(player.vehicle.speed) > 1.0) advanceStory(3);

    // Ambient Rain & Jeep Engine Audio
    if (state.weather === "RAIN" && Math.random() < dt * 7) window.VsmartAudio.playRainDrop();
    if (player.vehicle?.kind === "JEEP" && Math.abs(player.vehicle.speed) > 1.0 && Math.random() < dt * 10) {
      window.VsmartAudio.playEnginePulse();
    }
  }

  // --- Render ---
  let lastTime = performance.now();
  let fpsCount = 0;
  let fpsAccum = 0;
  let lastMinimapMs = 0;

  function render(now) {
    requestAnimationFrame(render);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    fpsCount++;
    fpsAccum += dt;
    if (fpsAccum >= 0.5) {
      state.fps = Math.round(fpsCount / fpsAccum);
      ui.hudFps.textContent = `${state.fps} FPS`;
      fpsCount = 0;
      fpsAccum = 0;
    }

    update(dt);

    if (!gl || gl.isContextLost()) return;
    const maxDpr = state.quality === "HIGH" ? 2.0 : state.quality === "LOW" ? 0.85 : 1.25;
    const dpr = state.isTouchDevice && state.quality !== "HIGH" ? Math.min(1.0, maxDpr) : Math.min(window.devicePixelRatio || 1, maxDpr);
    const cw = canvas.clientWidth || window.innerWidth;
    const ch = canvas.clientHeight || window.innerHeight;
    const targetW = Math.max(1, Math.floor(cw * dpr));
    const targetH = Math.max(1, Math.floor(ch * dpr));
    if (Math.abs(canvas.width - targetW) > 2 || Math.abs(canvas.height - targetH) > 2) {
      canvas.width = targetW;
      canvas.height = targetH;
      gl.viewport(0, 0, canvas.width, canvas.height);
    }

    if (worldDirty) rebuildWorldMesh();

    const skyPalettes = {
      DAY:    { top: [0.16, 0.58, 0.96], sky: [0.68, 0.91, 0.99], sun: [0.55, 0.88, 0.35] },
      SUNSET: { top: [0.24, 0.16, 0.44], sky: [0.94, 0.52, 0.36], sun: [0.8, 0.35, 0.25] },
      NIGHT:  { top: [0.02, 0.04, 0.12], sky: [0.08, 0.14, 0.28], sun: [0.2, 0.45, 0.65] },
    };
    const pal = skyPalettes[state.timeOfDay] || skyPalettes.DAY;
    gl.clearColor(pal.sky[0], pal.sky[1], pal.sky[2], 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // Draw full-screen multi-stop Sky Gradient
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(skyProgram);
    gl.uniform3f(uSkyTop, pal.top[0], pal.top[1], pal.top[2]);
    gl.uniform3f(uSkyHorizon, pal.sky[0], pal.sky[1], pal.sky[2]);
    gl.bindBuffer(gl.ARRAY_BUFFER, skyQuadVbo);
    gl.enableVertexAttribArray(aSkyPos);
    gl.vertexAttribPointer(aSkyPos, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.disableVertexAttribArray(aSkyPos);
    gl.enable(gl.DEPTH_TEST);

    const proj = matPerspective(Math.PI / 3, canvas.width / Math.max(1, canvas.height), 0.1, 180);
    let eye, center;
    if (state.screen === "PLAY") {
      const fx = Math.sin(player.yaw) * Math.cos(player.pitch);
      const fy = -Math.sin(player.pitch);
      const fz = -Math.cos(player.yaw) * Math.cos(player.pitch);
      const crouchOff = player.crouching ? 0.35 : 0;
      if (state.firstPerson) {
        const fpBob = player.isMoving ? Math.sin(player.walkPhase) * 0.04 : 0;
        eye = [player.x, player.y + 1.45 - crouchOff + fpBob, player.z];
        center = [eye[0] + fx, eye[1] + fy, eye[2] + fz];
      } else {
        center = [player.x, player.y + 1.2 - crouchOff, player.z];
        // 3rd-Person Camera Collision: pull camera forward if terrain blocks line-of-sight
        const zoomTarget = state.camZoom || 5.2;
        let camDist = zoomTarget;
        for (let d = 0.6; d <= zoomTarget; d += 0.35) {
          const tx = center[0] - fx * d;
          const ty = center[1] - fy * d + (0.8 * (d / zoomTarget));
          const tz = center[2] - fz * d;
          if (isSolidAt(tx, ty, tz)) {
            camDist = Math.max(0.9, d - 0.35);
            break;
          }
        }
        const targetEyeX = center[0] - fx * camDist;
        const targetEyeY = center[1] - fy * camDist + (0.8 * (camDist / zoomTarget));
        const targetEyeZ = center[2] - fz * camDist;
        player.camX += (targetEyeX - player.camX) * 0.24;
        player.camY += (targetEyeY - player.camY) * 0.24;
        player.camZ += (targetEyeZ - player.camZ) * 0.24;
        eye = [player.camX, player.camY, player.camZ];
      }
    } else {
      const ang = now * 0.0003;
      center = [WORLD_SIZE / 2, 8, WORLD_SIZE / 2];
      eye = [center[0] + Math.cos(ang) * 22, 18, center[2] + Math.sin(ang) * 22];
    }

    const view = matLookAt(eye, center, [0, 1, 0]);
    const vp = matMul(proj, view, scratchVp);

    gl.useProgram(program);
    gl.enableVertexAttribArray(aPos);
    gl.enableVertexAttribArray(aCol);
    gl.enableVertexAttribArray(aNorm);
    gl.uniform3f(uSunDir, pal.sun[0], pal.sun[1], pal.sun[2]);
    gl.uniform3f(uSkyColor, pal.sky[0], pal.sky[1], pal.sky[2]);
    gl.uniform3f(uCamPos, eye[0], eye[1], eye[2]);
    gl.uniform1f(uAlpha, 1.0);
    gl.uniform1f(uWaterPass, 0.0);
    gl.uniform1f(uTime, now * 0.001);
    gl.uniformMatrix4fv(uMvp, false, vp);

    // Sky Sun/Moon Orb, Distant Mountains, Fluffy Clouds & Flying Jungle Birds (batched)
    beginBoxBatch();
    const orbCol = state.timeOfDay === "NIGHT" ? [0.88, 0.92, 1.0] : (state.timeOfDay === "SUNSET" ? [1.0, 0.55, 0.25] : [1.0, 0.95, 0.60]);
    drawSphere(vp, WORLD_SIZE * 0.5 + pal.sun[0] * 45, 36, WORLD_SIZE * 0.5 + pal.sun[2] * 45, 5.0, 5.0, 5.0, orbCol);
    if (state.timeOfDay === "NIGHT") {
      for (let st = 0; st < 8; st++) {
        const sx = ((st * 19) % 52) - 2;
        const sz = ((st * 23) % 52) - 2;
        const tw = 0.25 + 0.12 * Math.sin(now * 0.004 + st);
        drawSphere(vp, sx, 30 + (st % 4), sz, tw, tw, tw, [0.95, 0.97, 1.0]);
      }
    }
    // Distant Smooth Conical Blue-Teal Mountain Peaks around the valley horizon
    const mtnCol = state.timeOfDay === "NIGHT" ? [0.08, 0.14, 0.22] : [0.30, 0.62, 0.68];
    const mtnFarCol = state.timeOfDay === "NIGHT" ? [0.06, 0.10, 0.18] : [0.48, 0.78, 0.84];
    for (let m = 0; m < 16; m++) {
      const ang = (m / 16) * Math.PI * 2;
      const dist = 58 + (m % 2) * 8;
      const mx = WORLD_SIZE / 2 + Math.cos(ang) * dist;
      const mz = WORLD_SIZE / 2 + Math.sin(ang) * dist;
      const mh = 20 + (m % 3) * 7;
      drawCone(vp, mx, mh * 0.45, mz, 28, mh, 28, m % 2 === 0 ? mtnCol : mtnFarCol);
      drawCone(vp, mx, mh * 0.85, mz, 10, mh * 0.35, 10, [0.76, 0.94, 0.96]);
    }
    // Fluffy Smooth Spherical Clouds
    const cloudCol = state.timeOfDay === "NIGHT" ? [0.22, 0.28, 0.42] : [0.98, 0.99, 1.0];
    for (let c = 0; c < 6; c++) {
      const clX = ((c * 16 + now * 0.0011) % 88) - 16;
      const clZ = -8 + c * 13;
      const clY = 26 + (c % 2) * 3;
      drawSphere(vp, clX, clY, clZ, 8.2, 3.0, 5.2, cloudCol);
      drawSphere(vp, clX - 2.6, clY + 1.1, clZ, 5.4, 2.8, 4.0, cloudCol);
      drawSphere(vp, clX + 2.4, clY + 0.8, clZ + 0.4, 5.0, 2.4, 3.8, cloudCol);
    }
    // Flying Jungle Birds
    for (let b = 0; b < 2; b++) {
      const bang = now * 0.00035 + b * Math.PI;
      const bx = WORLD_SIZE / 2 + Math.cos(bang) * (20 + b * 6);
      const bz = WORLD_SIZE / 2 + Math.sin(bang) * (20 + b * 6);
      const by = 22 + b * 3 + Math.sin(now * 0.003 + b) * 0.6;
      const flap = Math.sin(now * 0.012 + b * 2.0) * 0.45;
      drawPart(vp, bx, by, bz, -bang, 0, 0, 0, 0.25, 0.12, 0.55, [0.12, 0.16, 0.22]);
      drawPart(vp, bx, by, bz, -bang, -0.45, flap * 0.2, 0, 0.65, 0.06, 0.22, [0.12, 0.16, 0.22], flap);
      drawPart(vp, bx, by, bz, -bang,  0.45, flap * 0.2, 0, 0.65, 0.06, 0.22, [0.12, 0.16, 0.22], -flap);
    }
    endBoxBatch();

    // Opaque World
    gl.uniformMatrix4fv(uMvp, false, vp);
    gl.bindBuffer(gl.ARRAY_BUFFER, worldVbo);
    gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 36, 0);
    gl.vertexAttribPointer(aCol, 3, gl.FLOAT, false, 36, 12);
    gl.vertexAttribPointer(aNorm, 3, gl.FLOAT, false, 36, 24);
    gl.drawArrays(gl.TRIANGLES, 0, worldVertCount);

    // Translucent Waving Water Pass
    if (waterVertCount > 0) {
      gl.enable(gl.BLEND);
      gl.depthMask(false);
      gl.uniform1f(uAlpha, 0.72);
      gl.uniform1f(uWaterPass, 1.0);
      gl.uniformMatrix4fv(uMvp, false, vp);
      gl.bindBuffer(gl.ARRAY_BUFFER, waterVbo);
      gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 36, 0);
      gl.vertexAttribPointer(aCol, 3, gl.FLOAT, false, 36, 12);
      gl.vertexAttribPointer(aNorm, 3, gl.FLOAT, false, 36, 24);
      gl.drawArrays(gl.TRIANGLES, 0, waterVertCount);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.uniform1f(uAlpha, 1.0);
      gl.uniform1f(uWaterPass, 0.0);
    }
    beginBoxBatch();

    // Build Mode Target Block Highlight
    if (state.screen === "PLAY" && state.buildMode) {
      const hit = raycastBlock();
      if (hit) {
        drawBox(vp, hit.hx + 0.5, hit.hy + 0.5, hit.hz + 0.5, 1.04, 1.04, 1.04, [1.0, 0.92, 0.3]);
      }
    }

    // High-Detail Hero Avatar (Explorer Backpack, Neck, Ears, Nose, Spiky Blue Hair, High-Collar Orange Jacket, Gauntlets, Armored Boots)
    if (state.screen === "PLAY" && !state.firstPerson) {
      const limbSwing = player.isMoving ? Math.sin(player.walkPhase) * 0.62 : Math.sin(now * 0.002) * 0.04;
      const sq = (player.squashY || 1.0) * (player.crouching ? 0.72 : 1.0);
      const swimDip = player.swimming ? -0.38 + Math.sin(now * 0.008) * 0.06 : 0;
      const idleBob = (player.isMoving ? Math.abs(Math.sin(player.walkPhase)) * 0.06 : Math.sin(now * 0.003) * 0.02) + (sq - 1.0) * 0.25 + swimDip;
      const runLean = player.swimming ? 0.45 : (player.isMoving ? 0.12 : 0);
      const actionKick = player.actionTimer > 0 ? Math.sin((player.actionTimer / 0.24) * Math.PI) : 0;
      const px = player.x, py = player.y + idleBob, pz = player.z, yw = player.visualYaw;

      const olivePants = [0.25, 0.42, 0.27];
      const bootLeather = [0.36, 0.25, 0.19];
      const steel = [0.50, 0.48, 0.52];
      const darkSteel = [0.34, 0.33, 0.36];
      const orangeJacket = state.boostTimer > 0 ? [1.0, 0.64, 0.18] : [0.92, 0.49, 0.14];
      const purpleTunic = [0.44, 0.27, 0.56];
      const skin = [0.95, 0.76, 0.61];
      const hairBlue = [0.24, 0.41, 0.64];
      const hairLight = [0.35, 0.55, 0.80];

      // Olive Cargo Pants + Armored Shin-Guard Explorer Boots (Cylindrical Limbs)
      drawCylPart(vp, px, py, pz, yw, -0.14, 0.40 * sq, 0, 0.21, 0.38 * sq, 0.21, olivePants, limbSwing);
      drawCylPart(vp, px, py, pz, yw,  0.14, 0.40 * sq, 0, 0.21, 0.38 * sq, 0.21, olivePants, -limbSwing);
      drawCylPart(vp, px, py, pz, yw, -0.14, 0.18 * sq, 0, 0.23, 0.24 * sq, 0.23, steel, limbSwing);
      drawCylPart(vp, px, py, pz, yw,  0.14, 0.18 * sq, 0, 0.23, 0.24 * sq, 0.23, steel, -limbSwing);
      drawSpherePart(vp, px, py, pz, yw, -0.14, 0.07, -0.04, 0.24, 0.14, 0.32, bootLeather, limbSwing);
      drawSpherePart(vp, px, py, pz, yw,  0.14, 0.07, -0.04, 0.24, 0.14, 0.32, bootLeather, -limbSwing);
      drawCylPart(vp, px, py, pz, yw, -0.14, 0.12, -0.04, 0.25, 0.06, 0.25, state.owned.boots_speed ? [0.15, 0.90, 1.0] : orangeJacket, limbSwing);
      drawCylPart(vp, px, py, pz, yw,  0.14, 0.12, -0.04, 0.25, 0.06, 0.25, state.owned.boots_speed ? [0.15, 0.90, 1.0] : orangeJacket, -limbSwing);
      if (state.owned.boots_speed && (player.isMoving || !player.onGround)) {
        const fl = 0.12 + Math.sin(now * 0.03) * 0.04;
        drawSpherePart(vp, px, py, pz, yw, -0.14, 0.04, 0.14, fl, fl, fl * 1.4, [0.25, 0.95, 1.0]);
        drawSpherePart(vp, px, py, pz, yw,  0.14, 0.04, 0.14, fl, fl, fl * 1.4, [0.25, 0.95, 1.0]);
      }

      // Belt + Purple Inner Tunic + High-Collar Orange Cropped Jacket + Explorer Backpack
      drawCylPart(vp, px, py, pz, yw, 0, 0.57 * sq, 0, 0.48, 0.08 * sq, 0.32, bootLeather, runLean);
      drawCylPart(vp, px, py, pz, yw, 0, 0.72 * sq, 0, 0.44, 0.46 * sq, 0.28, purpleTunic, runLean);
      drawSpherePart(vp, px, py, pz, yw, 0, 0.94 * sq, 0.02, 0.56, 0.42 * sq, 0.32, orangeJacket, runLean);
      drawSpherePart(vp, px, py, pz, yw, 0, 0.92 * sq, 0.22, 0.36, 0.40 * sq, 0.20, [0.42, 0.30, 0.20], runLean);
      drawSpherePart(vp, px, py, pz, yw, 0, 1.13 * sq, 0.22, 0.36, 0.12 * sq, 0.20, [0.22, 0.54, 0.32], runLean);
      if (state.boostTimer > 0) {
        const aura = 0.72 + Math.sin(now * 0.015) * 0.08;
        drawCyl(vp, px, py + 0.05, pz, aura, 0.05, aura, [0.20, 0.95, 0.65]);
      }
      // Neck & Tall High Collar
      drawCylPart(vp, px, py, pz, yw, 0, 1.17 * sq, 0, 0.18, 0.14 * sq, 0.18, skin, runLean);
      drawCylPart(vp, px, py, pz, yw, 0, 1.15 * sq, 0.04, 0.44, 0.14 * sq, 0.30, orangeJacket, runLean);

      // Cylindrical Arms + Heavy Metallic Gauntlets + Rounded Hands
      drawCylPart(vp, px, py, pz, yw, -0.36, 0.98 * sq, 0, 0.18, 0.26 * sq, 0.18, orangeJacket, -limbSwing);
      drawCylPart(vp, px, py, pz, yw, -0.38, 0.74 * sq, 0, 0.24, 0.26 * sq, 0.24, steel, -limbSwing);
      drawCylPart(vp, px, py, pz, yw, -0.38, 0.80 * sq, 0, 0.26, 0.06, 0.26, darkSteel, -limbSwing);
      drawSpherePart(vp, px, py, pz, yw, -0.38, 0.58 * sq, 0, 0.22, 0.16, 0.22, [0.48, 0.32, 0.22], -limbSwing);

      const actionOffset = player.actionType === "SHOOT" ? actionKick * 0.45 : (player.actionType === "SWING" ? -actionKick * 0.95 : 0);
      const rightArmPitch = (state.buildMode ? -0.45 : -0.75 + limbSwing * 0.35) + actionOffset;
      drawCylPart(vp, px, py, pz, yw,  0.36, 0.98 * sq, -0.02, 0.18, 0.26 * sq, 0.18, orangeJacket, rightArmPitch);
      drawCylPart(vp, px, py, pz, yw,  0.38, 0.78 * sq, -0.10, 0.24, 0.26 * sq, 0.24, steel, rightArmPitch);
      drawCylPart(vp, px, py, pz, yw,  0.38, 0.83 * sq, -0.10, 0.26, 0.06, 0.26, darkSteel, rightArmPitch);

      // Held Sci-Fi Blaster (Play) or Selected Block (Build)
      if (state.buildMode) {
        const bCol = BLOCKS[state.selectedSlot]?.color || [0.8, 0.8, 0.8];
        drawPart(vp, px, py, pz, yw, 0.38, 0.70 * sq + actionKick * 0.12, -0.36, 0.20, 0.20, 0.20, bCol, actionOffset);
      } else {
        const blCol = state.owned.blaster_mk2 ? [1.0, 0.72, 0.15] : [0.22, 0.88, 1.0];
        const recoilZ = player.actionType === "SHOOT" ? actionKick * 0.08 : 0;
        if (state.owned.blaster_mk2) {
          drawCylPart(vp, px, py, pz, yw, 0.34, 0.76 * sq, -0.36 + recoilZ, 0.08, 0.40, 0.08, [0.20, 0.24, 0.32], Math.PI * 0.5 + actionOffset * 0.5);
          drawCylPart(vp, px, py, pz, yw, 0.42, 0.76 * sq, -0.36 + recoilZ, 0.08, 0.40, 0.08, [0.20, 0.24, 0.32], Math.PI * 0.5 + actionOffset * 0.5);
          drawSpherePart(vp, px, py, pz, yw, 0.38, 0.76 * sq, -0.54 + recoilZ, 0.15, 0.12, 0.16, blCol, actionOffset * 0.5);
        } else {
          drawCylPart(vp, px, py, pz, yw, 0.38, 0.74 * sq, -0.34 + recoilZ, 0.11, 0.36, 0.11, [0.20, 0.24, 0.32], Math.PI * 0.5 + actionOffset * 0.5);
          drawSpherePart(vp, px, py, pz, yw, 0.38, 0.76 * sq, -0.50 + recoilZ, 0.11, 0.11, 0.16, blCol, actionOffset * 0.5);
        }
        if (player.actionType === "SHOOT" && actionKick > 0.35) {
          drawSpherePart(vp, px, py, pz, yw, 0.38, 0.76 * sq, -0.66, 0.18, 0.18, 0.18, [1.0, 0.94, 0.45]);
        }
      }

      // Expressive Rounded Head, Ears, Nose, Eyes & Layered Spiky Blue Hair
      drawSpherePart(vp, px, py, pz, yw, 0, 1.38 * sq, 0, 0.44, 0.46, 0.42, skin);
      drawSpherePart(vp, px, py, pz, yw, -0.22, 1.38 * sq, 0, 0.08, 0.13, 0.08, skin);
      drawSpherePart(vp, px, py, pz, yw,  0.22, 1.38 * sq, 0, 0.08, 0.13, 0.08, skin);
      drawSpherePart(vp, px, py, pz, yw,  0, 1.33 * sq, -0.21, 0.08, 0.06, 0.08, [0.88, 0.66, 0.52]);
      drawSpherePart(vp, px, py, pz, yw, -0.10, 1.39 * sq, -0.19, 0.09, 0.09, 0.04, [1.0, 1.0, 1.0]);
      drawSpherePart(vp, px, py, pz, yw,  0.10, 1.39 * sq, -0.19, 0.09, 0.09, 0.04, [1.0, 1.0, 1.0]);
      drawSpherePart(vp, px, py, pz, yw, -0.10, 1.39 * sq, -0.20, 0.05, 0.06, 0.04, [0.10, 0.12, 0.18]);
      drawSpherePart(vp, px, py, pz, yw,  0.10, 1.39 * sq, -0.20, 0.05, 0.06, 0.04, [0.10, 0.12, 0.18]);
      drawPart(vp, px, py, pz, yw, -0.10, 1.46 * sq, -0.20, 0.11, 0.03, 0.03, [0.14, 0.16, 0.22]);
      drawPart(vp, px, py, pz, yw,  0.10, 1.46 * sq, -0.20, 0.11, 0.03, 0.03, [0.14, 0.16, 0.22]);
      drawSpherePart(vp, px, py, pz, yw,  0, 1.26 * sq, -0.19, 0.10, 0.04, 0.04, [0.76, 0.38, 0.34]);

      // Spiky Blue Hair Crown & Conical Hair Locks
      drawSpherePart(vp, px, py, pz, yw, 0, 1.54 * sq, 0.04, 0.48, 0.26, 0.46, hairBlue);
      drawSpherePart(vp, px, py, pz, yw, 0, 1.44 * sq, 0.16, 0.44, 0.28, 0.18, hairBlue);
      drawConePart(vp, px, py, pz, yw, -0.12, 1.68 * sq, -0.02, 0.18, 0.26, 0.18, hairLight, -0.35);
      drawConePart(vp, px, py, pz, yw,  0.10, 1.72 * sq,  0.02, 0.20, 0.30, 0.20, hairBlue, -0.45);
      drawConePart(vp, px, py, pz, yw,  0.00, 1.66 * sq,  0.16, 0.22, 0.26, 0.22, hairLight, -0.65);
      drawConePart(vp, px, py, pz, yw, -0.22, 1.56 * sq, -0.04, 0.14, 0.20, 0.14, hairBlue, -0.25);
      drawConePart(vp, px, py, pz, yw,  0.22, 1.56 * sq, -0.04, 0.14, 0.20, 0.14, hairBlue, -0.25);
      drawConePart(vp, px, py, pz, yw, -0.08, 1.53 * sq, -0.20, 0.14, 0.14, 0.14, hairLight, 0.45);
    }

    // Realistic 4-Legged Animated Companion Dog/Fox (Cylindrical Legs, Rounded Body, Snout, Nose, Ears, Collar Tag, Tail)
    {
      const petCol = state.owned.pet_dragon ? [1.0, 0.78, 0.20] : [0.88, 0.62, 0.32];
      const petAccent = state.owned.pet_dragon ? [1.0, 0.42, 0.18] : [0.42, 0.26, 0.16];
      const pBob = player.isMoving ? Math.abs(Math.sin(player.walkPhase * 1.3)) * 0.05 : Math.sin(now * 0.007) * 0.03;
      const pLeg = player.isMoving ? Math.sin(player.walkPhase * 1.3) * 0.45 : 0;
      const tailWag = Math.sin(now * 0.015) * 0.38;
      const ptx = player.petX, pty = player.petY + pBob, ptz = player.petZ, pyaw = player.yaw;
      drawCylPart(vp, ptx, pty, ptz, pyaw, -0.11, 0.10, -0.16, 0.09, 0.22, 0.09, petCol, pLeg);
      drawCylPart(vp, ptx, pty, ptz, pyaw,  0.11, 0.10, -0.16, 0.09, 0.22, 0.09, petCol, -pLeg);
      drawCylPart(vp, ptx, pty, ptz, pyaw, -0.11, 0.10,  0.16, 0.09, 0.22, 0.09, petCol, -pLeg);
      drawCylPart(vp, ptx, pty, ptz, pyaw,  0.11, 0.10,  0.16, 0.09, 0.22, 0.09, petCol, pLeg);
      drawSpherePart(vp, ptx, pty, ptz, pyaw, 0, 0.24, 0, 0.34, 0.26, 0.50, petCol);
      drawCylPart(vp, ptx, pty, ptz, pyaw, 0, 0.33, -0.20, 0.26, 0.07, 0.18, [0.92, 0.22, 0.28]);
      drawSpherePart(vp, ptx, pty, ptz, pyaw, 0, 0.27, -0.28, 0.07, 0.07, 0.04, [1.0, 0.86, 0.22]);
      drawSpherePart(vp, ptx, pty, ptz, pyaw, 0, 0.44, -0.25, 0.30, 0.26, 0.28, petCol);
      drawSpherePart(vp, ptx, pty, ptz, pyaw, 0, 0.39, -0.42, 0.16, 0.12, 0.16, [0.96, 0.84, 0.68]);
      drawSpherePart(vp, ptx, pty, ptz, pyaw, 0, 0.42, -0.50, 0.07, 0.06, 0.05, [0.10, 0.10, 0.14]);
      drawSpherePart(vp, ptx, pty, ptz, pyaw, -0.14, 0.46, -0.22, 0.08, 0.18, 0.10, petAccent);
      drawSpherePart(vp, ptx, pty, ptz, pyaw,  0.14, 0.46, -0.22, 0.08, 0.18, 0.10, petAccent);
      drawSpherePart(vp, ptx, pty, ptz, pyaw, -0.07, 0.47, -0.38, 0.05, 0.05, 0.04, [0.10, 0.10, 0.14]);
      drawSpherePart(vp, ptx, pty, ptz, pyaw,  0.07, 0.47, -0.38, 0.05, 0.05, 0.04, [0.10, 0.10, 0.14]);
      drawCylPart(vp, ptx, pty, ptz, pyaw, 0, 0.30, 0.30, 0.07, 0.24, 0.07, petAccent, 0.55 + tailWag);
    }

    // Round Ground Contact Shadows & Glowing Mystery Box Sky Beacons
    if (state.screen === "PLAY" && !state.firstPerson) {
      drawCyl(vp, player.x, player.y + 0.03, player.z, 0.58, 0.04, 0.58, [0.10, 0.16, 0.14]);
    }
    drawCyl(vp, player.petX, player.petY - 0.02, player.petZ, 0.38, 0.04, 0.38, [0.10, 0.16, 0.14]);

    // Glowing Star Orbs, Mystery Boxes + Sky Beacons, Round Glossy SlimeBots, Bolts, Particles
    const bob = Math.sin(now * 0.004) * 0.25;
    for (const s of entities.stars) {
      if (!s.collected) drawSphere(vp, s.x, s.y + bob, s.z, 0.60, 0.60, 0.60, [1.0, 0.85, 0.15]);
    }
    for (const c of entities.chests) {
      if (!c.opened) {
        const bodyCol = c.isToolBox ? [0.96, 0.72, 0.14] : [0.54, 0.34, 0.94];
        const trimCol = c.isToolBox ? [0.22, 0.92, 1.00] : [1.00, 0.82, 0.22];
        const beamCol = c.isToolBox ? [1.00, 0.85, 0.20] : [0.68, 0.45, 1.00];
        const cy = c.y + bob * 0.25;
        drawBox(vp, c.x, cy, c.z, 0.90, 0.74, 0.90, bodyCol);
        drawBox(vp, c.x, cy + 0.40, c.z, 0.96, 0.16, 0.96, trimCol);
        drawBox(vp, c.x, cy + 0.10, c.z, 0.96, 0.10, 0.96, trimCol);
        drawBox(vp, c.x, cy + 0.24, c.z + 0.47, 0.22, 0.24, 0.08, [1.0, 0.92, 0.35]);
        drawCyl(vp, c.x, c.y + 8.0, c.z, c.isToolBox ? 0.22 : 0.16, 15.0, c.isToolBox ? 0.22 : 0.16, beamCol);
      }
    }
    for (const f of entities.fruits) {
      if (f.collected) continue;
      const fBob = Math.sin(now * 0.004 + f.phase) * 0.10;
      const fy = f.y + fBob;
      drawCyl(vp, f.x, f.y - 0.42, f.z, 0.42, 0.03, 0.42, [0.10, 0.18, 0.12]);
      if (f.kind === "MANGO") {
        drawSphere(vp, f.x, fy, f.z, 0.34, 0.42, 0.30, [1.0, 0.72, 0.10]);
        drawSphere(vp, f.x + 0.06, fy + 0.12, f.z, 0.22, 0.22, 0.20, [0.98, 0.38, 0.12]);
      } else if (f.kind === "APPLE") {
        drawSphere(vp, f.x, fy, f.z, 0.36, 0.34, 0.36, [0.94, 0.18, 0.18]);
        drawSphere(vp, f.x - 0.07, fy + 0.08, f.z + 0.07, 0.12, 0.12, 0.12, [1.0, 0.55, 0.45]);
      } else {
        drawSphere(vp, f.x - 0.10, fy, f.z, 0.22, 0.22, 0.22, [0.58, 0.20, 0.92]);
        drawSphere(vp, f.x + 0.10, fy, f.z + 0.06, 0.22, 0.22, 0.22, [0.46, 0.18, 0.85]);
        drawSphere(vp, f.x, fy + 0.14, f.z - 0.04, 0.20, 0.20, 0.20, [0.76, 0.32, 0.98]);
      }
      drawCyl(vp, f.x, fy + 0.24, f.z, 0.05, 0.14, 0.05, [0.42, 0.26, 0.12]);
      drawSpherePart(vp, f.x, fy + 0.28, f.z, f.phase, 0.10, 0, 0, 0.18, 0.05, 0.10, [0.22, 0.82, 0.24], 0.35);
    }
    for (let idxBot = 0; idxBot < entities.bots.length; idxBot++) {
      const bot = entities.bots[idxBot];
      if (!bot.popped) {
        const sc = bot.isBoss ? 1.75 : 1.0;
        const squish = bot.hitTimer > 0 ? 0.72 : 1.0;
        const stretch = bot.hitTimer > 0 ? 1.18 : 1.0;
        const hop = Math.abs(Math.sin(now * 0.005 + idxBot)) * 0.35 * sc;
        const botYaw = Math.atan2(player.x - bot.x, player.z - bot.z);
        const bodyCol = bot.hitTimer > 0 ? [1.0, 0.95, 0.55] : (bot.isBoss ? [0.72, 0.20, 0.92] : [0.18, 0.84, 0.36]);
        const domeCol = bot.hitTimer > 0 ? [1.0, 1.0, 0.85] : (bot.isBoss ? [0.88, 0.38, 1.0] : [0.34, 0.96, 0.52]);
        drawCyl(vp, bot.x, bot.y - 0.35 * sc, bot.z, 0.80 * sc, 0.04, 0.80 * sc, [0.10, 0.16, 0.14]);
        drawSpherePart(vp, bot.x, bot.y + hop, bot.z, botYaw, 0, 0, 0, 0.92 * sc * stretch, 0.78 * sc * squish, 0.92 * sc * stretch, bodyCol);
        drawSpherePart(vp, bot.x, bot.y + hop, bot.z, botYaw, 0, 0.36 * sc * squish, 0, 0.54 * sc, 0.24 * sc, 0.54 * sc, domeCol);
        drawSpherePart(vp, bot.x, bot.y + hop, bot.z, botYaw, -0.18 * sc, 0.12 * sc, 0.43 * sc, 0.14 * sc, 0.16 * sc, 0.06 * sc, [0.08, 0.10, 0.14]);
        drawSpherePart(vp, bot.x, bot.y + hop, bot.z, botYaw,  0.18 * sc, 0.12 * sc, 0.43 * sc, 0.14 * sc, 0.16 * sc, 0.06 * sc, [0.08, 0.10, 0.14]);
        drawSpherePart(vp, bot.x, bot.y + hop, bot.z, botYaw, -0.16 * sc, 0.16 * sc, 0.46 * sc, 0.05 * sc, 0.05 * sc, 0.04 * sc, [1.0, 1.0, 1.0]);
        drawSpherePart(vp, bot.x, bot.y + hop, bot.z, botYaw,  0.20 * sc, 0.16 * sc, 0.46 * sc, 0.05 * sc, 0.05 * sc, 0.04 * sc, [1.0, 1.0, 1.0]);
        if (bot.isBoss) {
          drawCylPart(vp, bot.x, bot.y + hop, bot.z, botYaw, 0, 0.54 * sc * squish, 0, 0.42 * sc, 0.18 * sc, 0.42 * sc, [1.0, 0.84, 0.18]);
          drawConePart(vp, bot.x, bot.y + hop, bot.z, botYaw, -0.12 * sc, 0.68 * sc * squish, 0, 0.12 * sc, 0.18 * sc, 0.12 * sc, [1.0, 0.90, 0.25]);
          drawConePart(vp, bot.x, bot.y + hop, bot.z, botYaw,  0.12 * sc, 0.68 * sc * squish, 0, 0.12 * sc, 0.18 * sc, 0.12 * sc, [1.0, 0.90, 0.25]);
        } else {
          drawCylPart(vp, bot.x, bot.y + hop, bot.z, botYaw, 0, 0.54, 0, 0.07, 0.20, 0.07, [0.34, 0.88, 0.24]);
        }
      }
    }
    for (const b of entities.bolts) {
      drawSphere(vp, b.x, b.y, b.z, 0.28, 0.28, 0.28, [0.2, 0.95, 1.0]);
    }
    for (const p of entities.particles) {
      drawBox(vp, p.x, p.y, p.z, 0.20, 0.20, 0.20, p.col);
    }
    // Lush 6-Frond Tropical Palm, Fern & Flowering Bush Clusters
    for (const pl of entities.plants) {
      const sway = Math.sin(now * 0.0022 + pl.rot) * 0.07;
      const frondCol = pl.kind === 0 ? [0.24, 0.78, 0.18] : (pl.kind === 1 ? [0.14, 0.56, 0.28] : [0.20, 0.68, 0.22]);
      const tipCol = pl.kind === 0 ? [0.48, 0.90, 0.24] : (pl.kind === 1 ? [0.26, 0.72, 0.36] : [0.36, 0.82, 0.28]);
      const s = pl.scale;
      drawBox(vp, pl.x, pl.y + 0.12 * s, pl.z, 0.18 * s, 0.26 * s, 0.18 * s, [0.48, 0.34, 0.18]);
      for (let f = 0; f < 6; f++) {
        const fyaw = pl.rot + f * (Math.PI / 3);
        drawPart(vp, pl.x, pl.y, pl.z, fyaw, 0, 0.26 * s, -0.36 * s, 0.24 * s, 0.07 * s, 0.76 * s, frondCol, -0.42 + sway);
        drawPart(vp, pl.x, pl.y, pl.z, fyaw, 0, 0.40 * s, -0.66 * s, 0.18 * s, 0.05 * s, 0.38 * s, tipCol, -0.14 + sway);
      }
      if (pl.kind === 2) {
        drawSphere(vp, pl.x, pl.y + 0.36 * s, pl.z, 0.24 * s, 0.20 * s, 0.24 * s, [1.0, 0.42, 0.56]);
      }
    }
    // Ambient Drifting Jungle Fireflies / Sunlit Motes
    for (const m of entities.motes) {
      const mx = m.x + Math.sin(now * 0.0014 + m.phase) * 0.8;
      const my = m.y + Math.sin(now * 0.0021 + m.phase * 1.3) * 0.45;
      const mz = m.z + Math.cos(now * 0.0012 + m.phase) * 0.8;
      const pulse = 0.10 + 0.04 * Math.sin(now * 0.006 + m.phase);
      drawSphere(vp, mx, my, mz, pulse, pulse, pulse, [0.98, 0.96, 0.42]);
    }
    // Tall Arched 3D Tropical Palm Trees (Cylindrical Curved Trunks + Spherical Coconuts)
    for (const pm of entities.palms) {
      const segs = 5;
      const segH = pm.height / segs;
      let cxp = pm.x, cyp = pm.y, czp = pm.z;
      const dxL = Math.sin(pm.yaw) * pm.lean;
      const dzL = Math.cos(pm.yaw) * pm.lean;
      for (let s = 0; s < segs; s++) {
        const w = 0.52 - s * 0.05;
        drawCylPart(vp, cxp, cyp + segH * 0.5, czp, pm.yaw, 0, 0, 0, w, segH + 0.12, w, s % 2 === 0 ? [0.58, 0.40, 0.22] : [0.50, 0.34, 0.18], pm.lean * 0.6);
        cxp += dxL * (s * 0.45);
        czp += dzL * (s * 0.45);
        cyp += segH;
      }
      // Coconuts
      drawSphere(vp, cxp - 0.2, cyp - 0.15, czp + 0.2, 0.28, 0.26, 0.28, [0.42, 0.26, 0.14]);
      drawSphere(vp, cxp + 0.2, cyp - 0.18, czp - 0.15, 0.28, 0.26, 0.28, [0.42, 0.26, 0.14]);
      // 8 Drooping Arched Palm Fronds
      const pSway = Math.sin(now * 0.0018 + pm.yaw) * 0.06;
      for (let f = 0; f < 8; f++) {
        const fyaw = pm.yaw + f * (Math.PI / 4);
        drawSpherePart(vp, cxp, cyp, czp, fyaw, 0, 0.18, -0.95, 0.52, 0.12, 1.9, [0.18, 0.66, 0.20], -0.22 + pSway);
        drawSpherePart(vp, cxp, cyp, czp, fyaw, 0, -0.22, -2.2, 0.40, 0.10, 1.4, [0.36, 0.84, 0.22], 0.32 + pSway);
      }
    }
    // Natural Smooth 3D Boulders & Pebbles with soft ground shadows
    for (const rk of entities.rocks) {
      drawCyl(vp, rk.x, rk.y + 0.02, rk.z, rk.sx * 1.15, 0.03, rk.sz * 1.15, [0.16, 0.24, 0.14]);
      drawSphere(vp, rk.x, rk.y + rk.sy * 0.42, rk.z, rk.sx * 1.1, rk.sy * 1.05, rk.sz * 1.1, [0.44, 0.48, 0.46]);
    }
    // Organic Multi-Cluster 3D Jungle Trees (cylindrical trunk, root flares, angled branches & lush spherical canopies)
    for (const tr of entities.trees) {
      const th = tr.height;
      const tSway = Math.sin(now * 0.0016 + tr.seed) * 0.06;
      drawCyl(vp, tr.x, tr.y + 0.02, tr.z, 2.6, 0.03, 2.6, [0.14, 0.24, 0.12]);
      drawCylPart(vp, tr.x, tr.y + th * 0.52, tr.z, tr.yaw, 0, 0, 0, 0.78, th * 1.04, 0.78, [0.58, 0.38, 0.20]);
      for (let r = 0; r < 4; r++) {
        drawCylPart(vp, tr.x, tr.y + 0.45, tr.z, tr.yaw + r * (Math.PI * 0.5), 0, 0, -0.45, 0.36, 0.85, 0.36, [0.52, 0.34, 0.18], 0.52);
      }
      const topY = tr.y + th;
      drawSpherePart(vp, tr.x, topY + 0.85, tr.z, tr.yaw, 0, 0, 0, 2.8, 1.8, 2.8, [0.14, 0.58, 0.16]);
      drawSpherePart(vp, tr.x, topY + 1.65, tr.z, tr.yaw + 0.65, 0, 0, 0, 2.0, 1.4, 2.0, [0.28, 0.78, 0.22]);
      drawSpherePart(vp, tr.x, topY + 2.15, tr.z, tr.yaw + 1.1, 0.35, 0, -0.25, 1.35, 0.95, 1.35, [0.42, 0.88, 0.28]);
      for (let b = 0; b < 4; b++) {
        const byaw = tr.yaw + b * (Math.PI * 0.5) + 0.35;
        drawCylPart(vp, tr.x, topY - 0.3, tr.z, byaw, 0, 0, -0.85, 0.28, 1.5, 0.28, [0.54, 0.36, 0.19], -0.95);
        drawSpherePart(vp, tr.x, topY + 0.35, tr.z, byaw, 0, 0, -1.65, 2.1, 1.45, 2.1, b % 2 === 0 ? [0.20, 0.68, 0.18] : [0.32, 0.80, 0.22]);
        drawSpherePart(vp, tr.x, topY + 0.85, tr.z, byaw + 0.3, 0, 0, -1.25, 1.55, 1.15, 1.55, [0.38, 0.86, 0.26]);
        if ((b + tr.seed) % 2 === 0) {
          drawCylPart(vp, tr.x, topY - 0.9, tr.z, byaw, 0, 0, -2.0, 0.10, 1.7, 0.10, [0.20, 0.66, 0.20], tSway);
        }
      }
    }
    // Floating Round Lake Lily Pads & Lotus Flowers
    for (const li of entities.lilies) {
      const lbob = Math.sin(now * 0.0028 + li.phase) * 0.04;
      drawCyl(vp, li.x, li.y + lbob, li.z, 0.84, 0.06, 0.84, [0.22, 0.72, 0.24]);
      if (li.hasFlower) {
        drawSphere(vp, li.x, li.y + lbob + 0.12, li.z, 0.26, 0.20, 0.26, [1.0, 0.56, 0.72]);
      }
    }
    // Pulsing Warm Lantern Glow Halos, Campfire Flames, Lake Sparkles & Animated Waterfall
    if (state.universe !== "QUIZ") {
      const gPulse = 0.36 + 0.08 * Math.sin(now * 0.007);
      const cx = WORLD_SIZE / 2, cz = WORLD_SIZE / 2;
      drawSphere(vp, cx + 7.5, 7.6, cz - 0.5, gPulse, gPulse, gPulse, [1.0, 0.86, 0.32]);
      drawSphere(vp, cx - 6.5, 10.6, cz - 4.5, gPulse, gPulse, gPulse, [1.0, 0.86, 0.32]);

      // Cozy Explorer Campfire Flame & Embers
      const campY = getGroundY(cx - 9, cz - 2);
      const fPulse = 0.26 + 0.08 * Math.sin(now * 0.018);
      drawCone(vp, cx - 9 + 0.5, campY + 0.35, cz - 2 + 0.5, fPulse * 1.4, 0.65 + fPulse, fPulse * 1.4, [1.0, 0.48, 0.10]);
      drawCone(vp, cx - 9 + 0.5, campY + 0.30, cz - 2 + 0.5, fPulse * 0.8, 0.42 + fPulse, fPulse * 0.8, [1.0, 0.88, 0.28]);

      // Sunlit Lake Surface Sparkles
      for (let sp = 0; sp < 5; sp++) {
        const spA = now * 0.0012 + sp * 1.25;
        const sx = (cx + 9) + Math.cos(spA) * (1.2 + (sp % 3) * 0.9);
        const sz = (cz - 1) + Math.sin(spA * 1.3) * (1.2 + (sp % 2) * 1.1);
        const sw = 0.10 + 0.08 * Math.sin(now * 0.008 + sp);
        drawSphere(vp, sx, 6.02, sz, sw, 0.04, sw, [0.88, 0.98, 1.0]);
      }

      // Animated Cascading Waterfall into the Lake
      const wfX = cx + 12.6, wfZ = cz - 0.5;
      for (let w = 0; w < 5; w++) {
        const drop = ((now * 0.0035 + w * 0.2) % 1.0);
        const wy = 9.8 - drop * 3.8;
        const wCol = w % 2 === 0 ? [0.76, 0.96, 1.0] : [0.22, 0.78, 0.98];
        drawSphere(vp, wfX - drop * 0.4, wy, wfZ + (w % 2 - 0.5) * 0.35, 0.30, 0.95, 0.85, wCol);
      }
      const foam = 0.75 + 0.25 * Math.sin(now * 0.01);
      drawCyl(vp, wfX - 0.45, 6.02, wfZ, foam, 0.14, foam * 1.4, [0.92, 0.98, 1.0]);
    }
    // Wild Jungle Animals (Smooth 3D Deer with Antlers & Hooves, Tropical Parrots & Butterflies)
    for (const an of entities.animals) {
      if (an.kind === "DEER") {
        const leg = Math.sin(an.phase * 4.5) * 0.40;
        const x = an.x, y = an.y, z = an.z, yw = an.yaw;
        const dCol = [0.78, 0.52, 0.28], dBelly = [0.94, 0.86, 0.72], dHoof = [0.20, 0.14, 0.10], dAntler = [0.86, 0.78, 0.62];
        drawCyl(vp, x, y + 0.02, z, 0.78, 0.03, 0.78, [0.14, 0.22, 0.12]);
        drawCylPart(vp, x, y, z, yw, -0.14, 0.28, -0.26, 0.08, 0.56, 0.08, dCol, leg);
        drawCylPart(vp, x, y, z, yw,  0.14, 0.28, -0.26, 0.08, 0.56, 0.08, dCol, -leg);
        drawCylPart(vp, x, y, z, yw, -0.14, 0.28,  0.26, 0.08, 0.56, 0.08, dCol, -leg);
        drawCylPart(vp, x, y, z, yw,  0.14, 0.28,  0.26, 0.08, 0.56, 0.08, dCol, leg);
        drawCylPart(vp, x, y, z, yw, -0.14, 0.05, -0.26, 0.09, 0.10, 0.09, dHoof, leg);
        drawCylPart(vp, x, y, z, yw,  0.14, 0.05, -0.26, 0.09, 0.10, 0.09, dHoof, -leg);
        drawCylPart(vp, x, y, z, yw, -0.14, 0.05,  0.26, 0.09, 0.10, 0.09, dHoof, -leg);
        drawCylPart(vp, x, y, z, yw,  0.14, 0.05,  0.26, 0.09, 0.10, 0.09, dHoof, leg);
        drawSpherePart(vp, x, y, z, yw, 0, 0.62, 0, 0.38, 0.34, 0.78, dCol);
        drawSpherePart(vp, x, y, z, yw, 0, 0.52, 0, 0.32, 0.14, 0.68, dBelly);
        drawCylPart(vp, x, y, z, yw, 0, 0.92, -0.34, 0.15, 0.42, 0.15, dCol, 0.25);
        drawSpherePart(vp, x, y, z, yw, 0, 1.12, -0.44, 0.22, 0.20, 0.34, dCol);
        drawSpherePart(vp, x, y, z, yw, -0.12, 1.24, -0.38, 0.07, 0.15, 0.06, dCol, -0.3);
        drawSpherePart(vp, x, y, z, yw,  0.12, 1.24, -0.38, 0.07, 0.15, 0.06, dCol, -0.3);
        drawCylPart(vp, x, y, z, yw, -0.09, 1.36, -0.42, 0.04, 0.28, 0.04, dAntler, -0.25);
        drawCylPart(vp, x, y, z, yw,  0.09, 1.36, -0.42, 0.04, 0.28, 0.04, dAntler, -0.25);
        drawCylPart(vp, x, y, z, yw, -0.14, 1.42, -0.45, 0.03, 0.16, 0.03, dAntler, 0.45);
        drawCylPart(vp, x, y, z, yw,  0.14, 1.42, -0.45, 0.03, 0.16, 0.03, dAntler, 0.45);
        drawCylPart(vp, x, y, z, yw, 0, 0.72, 0.40, 0.09, 0.16, 0.09, dBelly, 0.4);
      } else if (an.kind === "PARROT") {
        const flap = Math.sin(now * 0.016 + an.phase) * 0.65;
        drawSpherePart(vp, an.x, an.y, an.z, an.yaw, 0, 0, 0, 0.20, 0.18, 0.44, [0.95, 0.22, 0.20]);
        drawConePart(vp, an.x, an.y, an.z, an.yaw, 0, 0.04, -0.26, 0.10, 0.14, 0.10, [1.0, 0.84, 0.15], -Math.PI * 0.5);
        drawSpherePart(vp, an.x, an.y, an.z, an.yaw, -0.28, flap * 0.1, 0, 0.44, 0.05, 0.22, [0.18, 0.56, 0.96], flap);
        drawSpherePart(vp, an.x, an.y, an.z, an.yaw,  0.28, flap * 0.1, 0, 0.44, 0.05, 0.22, [0.18, 0.56, 0.96], -flap);
      } else if (an.kind === "BUTTERFLY") {
        const flap = Math.sin(now * 0.022 + an.phase) * 0.75;
        const bCol = an.phase % 2 > 1 ? [1.0, 0.56, 0.16] : [0.35, 0.90, 1.0];
        drawSpherePart(vp, an.x, an.y, an.z, an.yaw, -0.10, 0, 0, 0.18, 0.03, 0.20, bCol, flap);
        drawSpherePart(vp, an.x, an.y, an.z, an.yaw,  0.10, 0, 0, 0.18, 0.03, 0.20, bCol, -flap);
      } else if (an.kind === "RABBIT") {
        const rCol = [0.94, 0.90, 0.84];
        drawCyl(vp, an.x, an.y + 0.02, an.z, 0.42, 0.03, 0.42, [0.14, 0.22, 0.12]);
        drawSpherePart(vp, an.x, an.y, an.z, an.yaw, 0, 0.18, 0, 0.26, 0.22, 0.36, rCol);
        drawSpherePart(vp, an.x, an.y, an.z, an.yaw, 0, 0.30, -0.18, 0.20, 0.18, 0.20, rCol);
        drawCylPart(vp, an.x, an.y, an.z, an.yaw, -0.06, 0.44, -0.16, 0.05, 0.20, 0.05, [0.96, 0.72, 0.76], -0.2);
        drawCylPart(vp, an.x, an.y, an.z, an.yaw,  0.06, 0.44, -0.16, 0.05, 0.20, 0.05, [0.96, 0.72, 0.76], -0.2);
        drawSpherePart(vp, an.x, an.y, an.z, an.yaw, 0, 0.18, 0.20, 0.12, 0.12, 0.12, [1.0, 1.0, 1.0]);
      }
    }
    // Survivor NPC: Ranger Kai
    if (entities.npc) {
      const npc = entities.npc;
      const waveArm = Math.sin(now * 0.005) * 0.35 - 0.6;
      const nx = npc.x, ny = npc.y, nz = npc.z, nyw = npc.yaw;
      drawCyl(vp, nx, ny + 0.02, nz, 0.58, 0.03, 0.58, [0.12, 0.18, 0.14]);
      drawCylPart(vp, nx, ny, nz, nyw, -0.12, 0.32, 0, 0.19, 0.64, 0.19, [0.28, 0.38, 0.24]);
      drawCylPart(vp, nx, ny, nz, nyw,  0.12, 0.32, 0, 0.19, 0.64, 0.19, [0.28, 0.38, 0.24]);
      drawSpherePart(vp, nx, ny, nz, nyw, 0, 0.88, 0, 0.48, 0.52, 0.30, [0.22, 0.56, 0.32]);
      drawCylPart(vp, nx, ny, nz, nyw, -0.34, 0.86, 0, 0.16, 0.42, 0.16, [0.84, 0.66, 0.38]);
      drawCylPart(vp, nx, ny, nz, nyw,  0.34, 0.96, -0.05, 0.16, 0.42, 0.16, [0.84, 0.66, 0.38], waveArm);
      drawSpherePart(vp, nx, ny, nz, nyw, 0, 1.34, 0, 0.38, 0.40, 0.36, [0.92, 0.74, 0.58]);
      drawCylPart(vp, nx, ny, nz, nyw, 0, 1.54, 0, 0.58, 0.07, 0.58, [0.58, 0.42, 0.22]);
      drawCylPart(vp, nx, ny, nz, nyw, 0, 1.62, 0, 0.36, 0.16, 0.36, [0.58, 0.42, 0.22]);
    }
    // Drivable Vehicles: Jungle Jeep & Lake Boat
    for (const v of entities.vehicles) {
      if (v.kind === "JEEP") {
        const vx = v.x, vy = v.y, vz = v.z, vyw = v.yaw;
        drawCyl(vp, vx, vy + 0.03, vz, 1.7, 0.04, 2.5, [0.10, 0.15, 0.12]);
        drawPart(vp, vx, vy, vz, vyw, 0, 0.52, 0, 1.35, 0.48, 2.35, [0.22, 0.48, 0.26]);
        drawPart(vp, vx, vy, vz, vyw, 0, 0.92, 0.18, 1.25, 0.36, 1.20, [0.28, 0.56, 0.32]);
        drawPart(vp, vx, vy, vz, vyw, 0, 0.94, -0.44, 1.20, 0.34, 0.08, [0.58, 0.88, 0.98]);
        drawSpherePart(vp, vx, vy, vz, vyw, -0.44, 0.56, -1.18, 0.18, 0.18, 0.10, [1.0, 0.94, 0.55]);
        drawSpherePart(vp, vx, vy, vz, vyw,  0.44, 0.56, -1.18, 0.18, 0.18, 0.10, [1.0, 0.94, 0.55]);
        const wCol = [0.14, 0.16, 0.18];
        drawCylPart(vp, vx, vy, vz, vyw, -0.72, 0.28, -0.78, 0.24, 0.54, 0.54, wCol);
        drawCylPart(vp, vx, vy, vz, vyw,  0.72, 0.28, -0.78, 0.24, 0.54, 0.54, wCol);
        drawCylPart(vp, vx, vy, vz, vyw, -0.72, 0.28,  0.78, 0.24, 0.54, 0.54, wCol);
        drawCylPart(vp, vx, vy, vz, vyw,  0.72, 0.28,  0.78, 0.24, 0.54, 0.54, wCol);
      } else if (v.kind === "BOAT") {
        const vx = v.x, vy = v.y + Math.sin(now * 0.004) * 0.05, vz = v.z, vyw = v.yaw;
        drawPart(vp, vx, vy, vz, vyw, 0, 0.16, 0, 1.15, 0.28, 2.25, [0.56, 0.36, 0.18]);
        drawPart(vp, vx, vy, vz, vyw, 0, 0.30, 0.10, 0.98, 0.10, 1.60, [0.76, 0.52, 0.28]);
        drawConePart(vp, vx, vy, vz, vyw, 0, 0.22, -1.32, 0.85, 0.65, 0.45, [0.56, 0.36, 0.18], -Math.PI * 0.5);
      }
    }
    // Smooth 3D Explorer House Cabin (zero voxel seams)
    if (entities.house) {
      const h = entities.house;
      const timber = [0.58, 0.38, 0.22], cream = [0.92, 0.88, 0.74], stone = [0.46, 0.52, 0.50], glass = [0.62, 0.92, 0.98], roof = [0.18, 0.64, 0.24];
      drawBox(vp, h.x, h.y - 0.15, h.z + 0.4, 5.2, 0.5, 6.2, stone);
      drawBox(vp, h.x, h.y + 0.12, h.z + 0.45, 4.9, 0.18, 5.9, [0.78, 0.58, 0.34]);
      drawBox(vp, h.x, h.y + 0.04, h.z + 3.65, 2.6, 0.16, 0.75, [0.78, 0.58, 0.34]);
      drawBox(vp, h.x, h.y + 1.45, h.z, 4.4, 2.6, 4.4, timber);
      for (const cxp of [-2.15, 2.15]) {
        for (const czp of [-2.15, 2.15]) {
          drawCyl(vp, h.x + cxp, h.y + 1.45, h.z + czp, 0.38, 2.7, 0.38, cream);
        }
      }
      drawBox(vp, h.x, h.y + 1.15, h.z + 2.22, 1.05, 1.9, 0.10, [0.24, 0.15, 0.10]);
      drawBox(vp, h.x + 2.22, h.y + 1.55, h.z, 0.10, 0.95, 1.15, glass);
      drawBox(vp, h.x - 2.22, h.y + 1.55, h.z, 0.10, 0.95, 1.15, glass);
      drawBox(vp, h.x, h.y + 1.55, h.z - 2.22, 1.15, 0.95, 0.10, glass);
      drawCyl(vp, h.x - 1.9, h.y + 1.45, h.z + 3.1, 0.24, 2.7, 0.24, timber);
      drawCyl(vp, h.x + 1.9, h.y + 1.45, h.z + 3.1, 0.24, 2.7, 0.24, timber);
      drawSphere(vp, h.x + 1.9, h.y + 2.45, h.z + 3.1, 0.34, 0.38, 0.34, [1.0, 0.88, 0.32]);
      drawCone(vp, h.x, h.y + 3.55, h.z + 0.3, 6.8, 1.9, 6.8, roof);
      drawBox(vp, h.x, h.y + 4.45, h.z + 0.3, 2.4, 0.25, 0.45, [0.96, 0.82, 0.24]);
    }
    // Smooth 3D Trail Torches
    for (const tc of entities.torches) {
      const fSc = 0.22 + 0.06 * Math.sin(now * 0.016 + tc.x);
      drawCyl(vp, tc.x, tc.y + 0.65, tc.z, 0.22, 1.3, 0.22, [0.54, 0.35, 0.18]);
      drawCyl(vp, tc.x, tc.y + 1.32, tc.z, 0.30, 0.14, 0.30, [0.30, 0.32, 0.34]);
      drawCone(vp, tc.x, tc.y + 1.56, tc.z, fSc * 1.3, 0.48, fSc * 1.3, [1.0, 0.56, 0.12]);
      drawCone(vp, tc.x, tc.y + 1.52, tc.z, fSc * 0.7, 0.30, fSc * 0.7, [1.0, 0.92, 0.35]);
    }
    endBoxBatch();

    if (state.screen === "PLAY") {
      drawFxOverlay(vp);
    }

    if (state.screen === "PLAY" && now - lastMinimapMs >= 80) {
      lastMinimapMs = now;
      drawMinimap();
      if (ui.fullmap && !ui.fullmap.classList.contains("hidden")) {
        renderMapCanvas(ui.fullmapCanvas);
      }
    }
  }

  function drawFxOverlay(vp) {
    if (!ui.fxCanvas) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (ui.fxCanvas.width !== w || ui.fxCanvas.height !== h) {
      ui.fxCanvas.width = w;
      ui.fxCanvas.height = h;
    }
    const ctx = ui.fxCanvas.getContext("2d");
    ctx.clearRect(0, 0, w, h);

    if (state.weather === "RAIN") {
      ctx.save();
      ctx.strokeStyle = "rgba(186, 230, 253, 0.36)";
      ctx.lineWidth = 1.4;
      const t = performance.now() * 0.001;
      ctx.beginPath();
      for (let i = 0; i < 64; i++) {
        const rx = ((i * 97 + t * 240) % (w + 60)) - 30;
        const ry = ((i * 151 + t * 680) % (h + 60)) - 30;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 7, ry + 20);
      }
      ctx.stroke();
      ctx.restore();
    } else if (state.weather === "FOGGY") {
      ctx.save();
      ctx.fillStyle = "rgba(226, 232, 240, 0.12)";
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // Top-Center Compass & Current Zone Pill
    {
      const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
      const normYaw = ((player.yaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const dirIdx = Math.round(normYaw / (Math.PI / 4)) % 8;
      const compassText = `${dirs[dirIdx]}  •  ${state.currentZone || "Central Clearing"}`;
      const cyPos = w <= 720 ? 132 : 52;
      ctx.save();
      ctx.font = "700 12px system-ui, sans-serif";
      const tw = Math.max(150, ctx.measureText(compassText).width + 26);
      ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
      ctx.beginPath();
      ctx.roundRect(w / 2 - tw / 2, cyPos, tw, 24, 12);
      ctx.fill();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = "#e0f2fe";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(compassText, w / 2, cyPos + 12);
      ctx.restore();
    }

    if (state.combo > 1 && state.comboTimer > 0) {
      ctx.save();
      ctx.font = "800 18px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
      ctx.fillText(`COMBO x${Math.min(4, state.combo)}!`, w / 2 + 2, 74);
      ctx.fillStyle = "#38bdf8";
      ctx.fillText(`COMBO x${Math.min(4, state.combo)}!`, w / 2, 72);
      ctx.restore();
    }

    // 3D-Projected Health Bars above damaged/Boss SlimeBots & Hero
    const drawHpBar = (wx, wy, wz, ratio, bw, col, label) => {
      const cx = vp[0] * wx + vp[4] * wy + vp[8] * wz + vp[12];
      const cy = vp[1] * wx + vp[5] * wy + vp[9] * wz + vp[13];
      const cw = vp[3] * wx + vp[7] * wy + vp[11] * wz + vp[15];
      if (cw <= 0.2 || cw > 42) return;
      const sx = (cx / cw * 0.5 + 0.5) * w;
      const sy = (-cy / cw * 0.5 + 0.5) * h;
      const bh = 6;
      const clamped = Math.max(0, Math.min(1, ratio));
      ctx.save();
      ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
      ctx.fillRect(sx - bw / 2 - 1, sy - 1, bw + 2, bh + 2);
      ctx.fillStyle = col;
      ctx.fillRect(sx - bw / 2, sy, bw * clamped, bh);
      if (label) {
        ctx.font = "700 11px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#f8fafc";
        ctx.fillText(label, sx, sy - 4);
      }
      ctx.restore();
    };

    for (const bot of entities.bots) {
      if (bot.popped) continue;
      const maxBotHp = bot.maxHp || (bot.isBoss ? 8 : 2);
      if (bot.isBoss || bot.hp < maxBotHp) {
        drawHpBar(bot.x, bot.y + (bot.isBoss ? 2.3 : 1.35), bot.z, bot.hp / maxBotHp, bot.isBoss ? 68 : 42, bot.isBoss ? "#c084fc" : "#f43f5e", bot.isBoss ? "BOSS" : "");
      }
    }
    if (!state.firstPerson && (state.hp < state.maxHp || state.boostTimer > 0)) {
      drawHpBar(player.x, player.y + 2.15, player.z, state.hp / state.maxHp, 50, state.boostTimer > 0 ? "#34d399" : "#22c55e", state.boostTimer > 0 ? `BOOST ${Math.ceil(state.boostTimer)}s` : "");
    }

    if (entities.popups.length === 0) return;
    ctx.save();
    ctx.font = "800 16px system-ui, sans-serif";
    ctx.textAlign = "center";
    for (const pop of entities.popups) {
      const cx = vp[0] * pop.x + vp[4] * pop.y + vp[8] * pop.z + vp[12];
      const cy = vp[1] * pop.x + vp[5] * pop.y + vp[9] * pop.z + vp[13];
      const cw = vp[3] * pop.x + vp[7] * pop.y + vp[11] * pop.z + vp[15];
      if (cw <= 0.1) continue;
      const sx = (cx / cw * 0.5 + 0.5) * w;
      const sy = (-cy / cw * 0.5 + 0.5) * h;
      ctx.globalAlpha = Math.max(0, Math.min(1, pop.life / pop.maxLife));
      ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
      ctx.fillText(pop.text, sx + 1.5, sy + 1.5);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, sx, sy);
    }
    ctx.restore();
  }

  function renderMapCanvas(targetCanvas) {
    if (!targetCanvas) return;
    const ctx = targetCanvas.getContext("2d");
    const w = targetCanvas.width, h = targetCanvas.height;
    ctx.clearRect(0, 0, w, h);
    const scale = w / WORLD_SIZE;
    const cx = WORLD_SIZE / 2;
    const cz = WORLD_SIZE / 2;

    // Jungle valley background
    ctx.fillStyle = state.universe === "QUIZ" ? "#1e293b" : "#166534";
    ctx.fillRect(0, 0, w, h);

    // Center plaza
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect((cx - 3.5) * scale, (cz - 3.5) * scale, 7 * scale, 7 * scale);

    // Sunken jungle lake
    if (state.universe !== "QUIZ") {
      ctx.fillStyle = "#d97706";
      ctx.beginPath();
      ctx.arc((cx + 9) * scale, (cz - 1) * scale, 5.7 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0284c7";
      ctx.beginPath();
      ctx.arc((cx + 9) * scale, (cz - 1) * scale, 4.3 * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    // Stars (gold squares)
    ctx.fillStyle = "#facc15";
    const starSz = Math.max(4, Math.round(scale * 0.8));
    for (const s of entities.stars) {
      if (!s.collected) {
        ctx.fillRect(s.x * scale - starSz / 2, s.z * scale - starSz / 2, starSz, starSz);
      }
    }

    // Mystery Quiz Boxes (purple) & Golden Tool Forge Boxes (gold + white ring)
    const boxR = Math.max(4, Math.round(scale * 0.9));
    for (const c of entities.chests) {
      if (!c.opened) {
        ctx.fillStyle = c.isToolBox ? "#facc15" : "#c084fc";
        ctx.beginPath();
        ctx.arc(c.x * scale, c.z * scale, c.isToolBox ? boxR * 1.3 : boxR, 0, Math.PI * 2);
        ctx.fill();
        if (c.isToolBox) {
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
    }

    // SlimeBots (green)
    ctx.fillStyle = "#4ade80";
    for (const bot of entities.bots) {
      if (!bot.popped) {
        ctx.fillRect(bot.x * scale - starSz / 2, bot.z * scale - starSz / 2, starSz, starSz);
      }
    }

    // Explorer House (warm brown)
    if (entities.house) {
      ctx.fillStyle = "#b45309";
      const hSz = Math.max(6, Math.round(scale * 4.2));
      ctx.fillRect(entities.house.x * scale - hSz / 2, entities.house.z * scale - hSz / 2, hSz, hSz);
    }

    // Ranger Kai NPC (orange dot)
    if (entities.npc) {
      ctx.fillStyle = "#fb923c";
      ctx.beginPath();
      ctx.arc(entities.npc.x * scale, entities.npc.z * scale, Math.max(3.5, scale * 0.8), 0, Math.PI * 2);
      ctx.fill();
    }

    // Vehicles (cyan squares)
    ctx.fillStyle = "#22d3ee";
    for (const v of entities.vehicles) {
      ctx.fillRect(v.x * scale - starSz / 2, v.z * scale - starSz / 2, starSz + 1, starSz + 1);
    }

    // Player arrow
    ctx.save();
    ctx.translate(player.x * scale, player.z * scale);
    ctx.rotate(player.yaw);
    ctx.fillStyle = "#38bdf8";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.5;
    const arrowSz = Math.max(6, Math.round(scale * 1.2));
    ctx.beginPath();
    ctx.moveTo(0, -arrowSz);
    ctx.lineTo(arrowSz * 0.7, arrowSz * 0.7);
    ctx.lineTo(-arrowSz * 0.7, arrowSz * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawMinimap() {
    renderMapCanvas(ui.minimap);
  }

  function triggerGameOver() {
    state.paused = true;
    if (document.pointerLockElement) document.exitPointerLock();
    window.VsmartCG.gameplayStop();
    ui.goWave.textContent = state.wave;
    ui.gameover.classList.remove("hidden");
  }

  // --- UI & Modals ---
  function syncHud() {
    ui.lobbyCoins.textContent = state.coins;
    ui.lobbyStars.textContent = state.starsTotal;
    ui.lobbyLevel.textContent = state.quizLevel;
    ui.lobbyWave.textContent = state.bestWave;
    const today = Math.floor(Date.now() / 86400000);
    const dailyReady = state.lastDailyDay < today;
    ui.btnDailyBonus.disabled = !dailyReady;
    ui.btnDailyBonus.textContent = dailyReady ? "Daily Bonus: +50 Coins" : "Daily Claimed";
    ui.hudCoins.textContent = state.coins;
    ui.hudHp.textContent = Math.ceil(state.hp);
    ui.hudShield.textContent = Math.ceil(state.shield);
    ui.hudWave.textContent = state.wave;
    if (ui.hudForge) ui.hudForge.textContent = `${state.quizzesSolved % 5}/5`;
    if (ui.hudBoostPill && ui.hudBoost) {
      if (state.boostTimer > 0) {
        ui.hudBoostPill.classList.remove("hidden");
        ui.hudBoost.textContent = `${Math.ceil(state.boostTimer)}s`;
      } else {
        ui.hudBoostPill.classList.add("hidden");
      }
    }
    ui.shopCoins.textContent = state.coins;
    const m = state.mission;
    const mName = m.type === "BOTS" ? "Pop SlimeBots" : m.type === "FRUIT" ? "Eat Jungle Fruits" : m.type === "QUIZ" ? "Solve Quiz Box" : m.type === "BUILD" ? "Place/Break Blocks" : "Collect Stars";
    if (state.storyStep < STORY_STEPS.length) {
      ui.hudMission.textContent = `${state.storyStep + 1}/4: ${STORY_STEPS[state.storyStep].title.replace("Ranger ", "").replace(" on Crystal Lake", "")}`;
    } else {
      ui.hudMission.textContent = `${mName} (${m.progress}/${m.goal})`;
    }
    ui.btnMode.textContent = `Mode: ${state.buildMode ? "BUILD" : "PLAY"}`;
    ui.btnFly.textContent = `Fly: ${state.flyMode ? "ON" : "OFF"}`;
    ui.btnTime.textContent = `Time: ${state.timeOfDay}`;
    ui.btnCam.textContent = state.firstPerson ? "1st Person" : "3rd Person";
  }

  function renderHotbar() {
    ui.hotbar.innerHTML = "";
    BLOCKS.slice(0, 8).forEach((b, i) => {
      const div = document.createElement("div");
      div.className = "slot" + (i === state.selectedSlot ? " active" : "");
      const [r, g, bl] = b.color.map((v) => Math.round(v * 255));
      div.style.background = `rgb(${r},${g},${bl})`;
      div.textContent = `${i + 1}`;
      div.title = b.name;
      div.onclick = () => {
        state.selectedSlot = i;
        renderHotbar();
      };
      ui.hotbar.appendChild(div);
    });
  }

  function openShop() {
    if (state.screen === "PLAY") state.paused = true;
    if (document.pointerLockElement) document.exitPointerLock();
    window.VsmartCG.gameplayStop();
    ui.shopList.innerHTML = "";
    for (const item of SHOP_ITEMS) {
      const owned = !!state.owned[item.id];
      const row = document.createElement("div");
      row.className = "shop-item";
      row.innerHTML = `<div><strong>${item.name}</strong><div style="font-size:12px;color:#cbd5e1">${item.desc}</div></div>`;
      const btn = document.createElement("button");
      btn.className = "action-btn " + (owned ? "" : "primary");
      btn.textContent = owned ? "Owned" : `${item.cost} Coins`;
      btn.disabled = owned;
      btn.onclick = () => {
        if (state.coins < item.cost) {
          window.VsmartAudio.playError();
          showToast("Not enough coins! Watch an Ad for +100 Coins.");
          return;
        }
        state.coins -= item.cost;
        state.owned[item.id] = true;
        if (item.id === "shield_max") {
          state.maxShield = 100;
          state.shield = 100;
        }
        window.VsmartAudio.playStar();
        persistSave();
        syncHud();
        openShop();
      };
      row.appendChild(btn);
      ui.shopList.appendChild(row);
    }
    ui.shop.classList.remove("hidden");
  }

  const CRAFT_RECIPES = [
    { id: "medkit", name: "Jungle Medkit", desc: "+45 HP & +40 Food", req: { berry: 2, wood: 1 }, apply: () => { state.hp = Math.min(state.maxHp, state.hp + 45); state.hunger = Math.min(100, state.hunger + 40); } },
    { id: "canteen", name: "Fresh Canteen", desc: "+55 Water & +25 Stamina", req: { wood: 1, stone: 1 }, apply: () => { state.thirst = Math.min(100, state.thirst + 55); state.stamina = Math.min(100, state.stamina + 25); } },
    { id: "armor", name: "Iron Shield Plate", desc: "+35 Shield", req: { stone: 2, iron: 1 }, apply: () => { state.shield = Math.min(state.maxShield, state.shield + 35); } },
    { id: "bundle", name: "Campfire Supply Pack", desc: "+25 Coins & +10s Boost", req: { wood: 2 }, apply: () => { state.coins += 25; state.boostTimer = 10; } },
  ];

  function openInventory() {
    if (!ui.inventoryModal) return;
    if (state.screen === "PLAY") state.paused = true;
    if (document.pointerLockElement) document.exitPointerLock();
    window.VsmartCG.gameplayStop();
    const inv = state.inventory;
    ui.invResources.innerHTML =
      `<span class="pill gold">Wood: <strong>${inv.wood || 0}</strong></span>` +
      `<span class="pill dark">Stone: <strong>${inv.stone || 0}</strong></span>` +
      `<span class="pill purple">Berries: <strong>${inv.berry || 0}</strong></span>` +
      `<span class="pill cyan">Iron: <strong>${inv.iron || 0}</strong></span>`;
    ui.craftList.innerHTML = "";
    for (const r of CRAFT_RECIPES) {
      const canCraft = Object.entries(r.req).every(([k, amt]) => (inv[k] || 0) >= amt);
      const reqStr = Object.entries(r.req).map(([k, amt]) => `${amt} ${k}`).join(" + ");
      const row = document.createElement("div");
      row.className = "shop-item";
      row.innerHTML = `<div><strong>${r.name}</strong><div style="font-size:12px;color:#cbd5e1">${r.desc} (${reqStr})</div></div>`;
      const btn = document.createElement("button");
      btn.className = "action-btn " + (canCraft ? "primary" : "");
      btn.textContent = canCraft ? "Craft" : "Need Mat";
      btn.disabled = !canCraft;
      btn.onclick = () => {
        for (const [k, amt] of Object.entries(r.req)) inv[k] -= amt;
        r.apply();
        window.VsmartAudio.playStar();
        showToast(`Crafted ${r.name}!`);
        advanceStory(1);
        persistSave();
        syncHud();
        openInventory();
      };
      row.appendChild(btn);
      ui.craftList.appendChild(row);
    }
    ui.inventoryModal.classList.remove("hidden");
  }

  function openSettings() {
    if (!ui.settingsModal) return;
    if (ui.setQuality) ui.setQuality.value = state.quality;
    if (ui.setSens) ui.setSens.value = String(state.camSens);
    if (ui.setZoom) ui.setZoom.value = String(state.camZoom);
    if (ui.setVol) ui.setVol.value = String(state.volume);
    ui.settingsModal.classList.remove("hidden");
  }

  function spawnNewQuizChest(forceToolBox = false) {
    entities.chests = entities.chests.filter((c) => !c.opened);
    const cx = WORLD_SIZE / 2;
    const cz = WORLD_SIZE / 2;
    for (let tries = 0; tries < 24; tries++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 8 + Math.random() * 14;
      const nx = Math.max(4, Math.min(WORLD_SIZE - 5, Math.floor(cx + Math.cos(ang) * dist) + 0.5));
      const nz = Math.max(4, Math.min(WORLD_SIZE - 5, Math.floor(cz + Math.sin(ang) * dist) + 0.5));
      if (Math.hypot(nx - player.x, nz - player.z) < 7) continue;
      const gy = getGroundY(nx, nz);
      if (getBlock(Math.floor(nx), Math.floor(gy - 1), Math.floor(nz)) === 7) continue;
      entities.chests.push({ x: nx, y: gy + 0.5, z: nz, opened: false, isToolBox: forceToolBox });
      return;
    }
  }

  function openQuizModal(chest) {
    activeQuizChest = chest;
    if (state.screen === "PLAY") state.paused = true;
    if (document.pointerLockElement) document.exitPointerLock();
    window.VsmartCG.gameplayStop();

    const item = window.VsmartPuzzles.nextPuzzle(state.quizLevel, !!chest.isToolBox);
    const puz = item.puzzle;
    ui.quizCategory.textContent = item.isToolForge ? "Tool Forge Box (Repair!)" : `Mystery Box (Lv.${state.quizLevel})`;
    ui.quizRewardBadge.textContent = puz.rewardLabel;
    ui.quizQuestion.textContent = puz.title;
    ui.quizFeedback.classList.add("hidden");
    ui.btnQuizClose.classList.add("hidden");
    ui.quizOptions.innerHTML = "";

    window.VsmartPuzzles.renderMain(ui.puzzlePreview, puz, false);

    let answered = false;
    item.order.forEach((optIdx, btnIdx) => {
      const btn = document.createElement("button");
      btn.className = "puzzle-opt-btn";
      const optCanvas = document.createElement("canvas");
      optCanvas.width = 76;
      optCanvas.height = 64;
      window.VsmartPuzzles.renderOption(optCanvas, puz, optIdx);
      btn.appendChild(optCanvas);

      btn.onclick = () => {
        if (answered) return;
        answered = true;
        const ok = btnIdx === item.correctButtonIndex;
        chest.opened = true;
        ui.quizFeedback.classList.remove("hidden");
        ui.btnQuizClose.classList.remove("hidden");

        if (ok) {
          window.VsmartPuzzles.renderMain(ui.puzzlePreview, puz, true);
          const bonus = item.isToolForge ? 100 : (state.universe === "QUIZ" ? 80 : 60);
          state.coins += bonus;
          if (puz.rewardType === "SHIELD") {
            state.shield = Math.min(state.maxShield, state.shield + 25);
          }
          if (item.isToolForge && puz.upgradeId) {
            state.owned[puz.upgradeId] = true;
            ui.quizFeedback.textContent = `Forged & Equipped ${puz.rewardLabel}! (+${bonus} Coins)`;
          } else {
            ui.quizFeedback.textContent = `Completed! Won ${puz.rewardLabel} (+${bonus} Coins)!`;
          }
          state.quizLevel += 1;
          state.quizzesSolved += 1;
          const spawnForgeNext = state.quizzesSolved % 5 === 0;
          ui.quizFeedback.style.color = "#86efac";
          window.VsmartCG.happytime();
          window.VsmartAudio.playStar();
          spawnNewQuizChest(spawnForgeNext);
          if (spawnForgeNext) {
            showToast("5 Quizzes Solved! Golden Tool Forge Box spawned on map!");
          }
          advanceMission("QUIZ", 1);
          persistSave();
          syncHud();
        } else {
          state.coins = Math.max(0, state.coins - 10);
          ui.quizFeedback.textContent = "Wrong piece! -10 Coins — Box moved on the map!";
          ui.quizFeedback.style.color = "#fca5a5";
          window.VsmartAudio.playError();
          spawnNewQuizChest(!!chest.isToolBox);
          persistSave();
          syncHud();
        }
      };
      ui.quizOptions.appendChild(btn);
    });
    ui.quiz.classList.remove("hidden");
  }

  function startUniverse(universe) {
    const enter = () => {
      state.universe = universe;
      state.screen = "PLAY";
      state.paused = false;
      generateWorld(universe);
      applySavedWorldEditsIDB();
      ui.lobby.classList.add("hidden");
      ui.hud.classList.remove("hidden");
      if (state.isTouchDevice || window.innerWidth <= 900) ui.touchControls.classList.remove("hidden");
      else ui.touchControls.classList.add("hidden");
      window.VsmartCG.clearBanners();
      window.VsmartAudio.startAmbient();
      syncHud();
      renderHotbar();
      window.VsmartCG.gameplayStart();
    };
    if (state.screen === "PLAY") {
      window.VsmartCG.requestMidgameAd(enter);
    } else {
      enter();
    }
  }

  // --- Controls Binding ---
  function bindEvents() {
    document.getElementById("btn-play-normal").onclick = () => startUniverse("NORMAL");
    document.getElementById("btn-open-shop").onclick = openShop;
    document.getElementById("btn-hud-shop").onclick = openShop;
    document.getElementById("btn-shop-close").onclick = () => {
      ui.shop.classList.add("hidden");
      if (state.screen === "PLAY") {
        state.paused = false;
        window.VsmartCG.gameplayStart();
      }
    };
    document.getElementById("btn-hud-inv")?.addEventListener("click", openInventory);
    document.getElementById("btn-inv-close")?.addEventListener("click", () => {
      ui.inventoryModal?.classList.add("hidden");
      if (state.screen === "PLAY") {
        state.paused = false;
        window.VsmartCG.gameplayStart();
      }
    });
    document.getElementById("btn-lobby-settings")?.addEventListener("click", openSettings);
    document.getElementById("btn-pause-settings")?.addEventListener("click", openSettings);
    document.getElementById("btn-settings-close")?.addEventListener("click", () => {
      ui.settingsModal?.classList.add("hidden");
      persistSave();
    });
    ui.setQuality?.addEventListener("change", (e) => { state.quality = e.target.value; persistSave(); });
    ui.setSens?.addEventListener("input", (e) => { state.camSens = parseFloat(e.target.value) || 1.0; });
    ui.setZoom?.addEventListener("input", (e) => { state.camZoom = parseFloat(e.target.value) || 5.2; });
    ui.setVol?.addEventListener("input", (e) => {
      state.volume = parseFloat(e.target.value);
      if (Number.isNaN(state.volume)) state.volume = 1.0;
      window.VsmartAudio.setVolume(state.volume);
    });

    ui.btnDailyBonus.onclick = () => {
      const today = Math.floor(Date.now() / 86400000);
      if (state.lastDailyDay >= today) return;
      state.lastDailyDay = today;
      state.coins += 50;
      window.VsmartAudio.playStar();
      window.VsmartCG.happytime();
      persistSave();
      syncHud();
      showToast("Daily Bonus Claimed! +50 Coins");
    };

    const grantAdCoins = () => {
      window.VsmartCG.requestRewardedAd(() => {
        state.coins += 100;
        persistSave();
        syncHud();
        showToast("+100 Coins Rewarded!");
      });
    };
    document.getElementById("btn-reward-coins").onclick = grantAdCoins;
    document.getElementById("btn-shop-ad").onclick = grantAdCoins;

    document.getElementById("btn-pause-reward").onclick = () => {
      window.VsmartCG.requestRewardedAd(() => {
        state.shield = state.maxShield;
        state.coins += 75;
        persistSave();
        syncHud();
        showToast("Full Shield + 75 Coins!");
      });
    };

    const toggleMute = () => {
      const m = window.VsmartAudio.toggleMute();
      const label = `Sound: ${m ? "OFF" : "ON"}`;
      ui.btnHudMute.textContent = label;
      ui.btnLobbyMute.textContent = label;
    };
    ui.btnHudMute.onclick = toggleMute;
    ui.btnLobbyMute.onclick = toggleMute;

    ui.btnMode.onclick = () => { state.buildMode = !state.buildMode; syncHud(); };
    ui.btnFly.onclick = () => { state.flyMode = !state.flyMode; syncHud(); };
    ui.btnTime.onclick = () => {
      const order = ["DAY", "SUNSET", "NIGHT"];
      state.timeOfDay = order[(order.indexOf(state.timeOfDay) + 1) % order.length];
      syncHud();
    };
    ui.btnCam.onclick = () => { state.firstPerson = !state.firstPerson; syncHud(); };

    document.addEventListener("visibilitychange", () => {
      const hidden = document.hidden;
      window.VsmartAudio.setHiddenMuted(hidden);
      if (hidden && state.screen === "PLAY" && !state.paused) {
        document.getElementById("btn-pause").click();
      }
    });

    document.getElementById("btn-pause").onclick = () => {
      state.paused = true;
      ui.pause.classList.remove("hidden");
      if (document.pointerLockElement) document.exitPointerLock();
      window.VsmartCG.gameplayStop();
    };
    document.getElementById("btn-resume").onclick = () => {
      state.paused = false;
      ui.pause.classList.add("hidden");
      window.VsmartCG.gameplayStart();
    };
    document.getElementById("btn-spawn-wave").onclick = () => {
      spawnBotWave(4);
      state.paused = false;
      ui.pause.classList.add("hidden");
      window.VsmartCG.gameplayStart();
    };
    document.getElementById("btn-undo").onclick = () => {
      const u = undoStack.pop();
      if (u) setBlock(u.x, u.y, u.z, u.prev, false);
    };
    document.getElementById("btn-back-lobby").onclick = () => {
      state.screen = "LOBBY";
      state.paused = false;
      ui.pause.classList.add("hidden");
      ui.hud.classList.add("hidden");
      ui.lobby.classList.remove("hidden");
      window.VsmartCG.gameplayStop();
      window.VsmartCG.requestBanner("cg-banner-container");
      syncHud();
    };
    ui.btnQuizClose.onclick = () => {
      ui.quiz.classList.add("hidden");
      if (state.screen === "PLAY") {
        state.paused = false;
        window.VsmartCG.gameplayStart();
      }
    };
    if (ui.minimap && ui.fullmap) {
      ui.minimap.onclick = (e) => {
        e.stopPropagation();
        if (state.screen !== "PLAY") return;
        state.paused = true;
        if (document.pointerLockElement) document.exitPointerLock();
        window.VsmartCG.gameplayStop();
        renderMapCanvas(ui.fullmapCanvas);
        ui.fullmap.classList.remove("hidden");
      };
    }
    if (ui.btnCloseFullmap && ui.fullmap) {
      ui.btnCloseFullmap.onclick = () => {
        ui.fullmap.classList.add("hidden");
        state.paused = false;
        if (state.screen === "PLAY") window.VsmartCG.gameplayStart();
      };
    }

    document.getElementById("btn-revive-ad").onclick = () => {
      window.VsmartCG.requestRewardedAd(() => {
        state.hp = state.maxHp;
        state.shield = state.maxShield;
        state.hunger = 100;
        state.thirst = 100;
        state.stamina = 100;
        state.boostTimer = 0;
        state.hurtCooldown = 2.0;
        state.paused = false;
        ui.gameover.classList.add("hidden");
        // Push nearby bots back for safe revive
        for (const bot of entities.bots) {
          if (!bot.popped && Math.hypot(bot.x - player.x, bot.z - player.z) < 6) {
            bot.x += 5;
          }
        }
        syncHud();
        window.VsmartCG.gameplayStart();
        showToast("Revived with Full HP & Shield!");
      });
    };
    document.getElementById("btn-restart-world").onclick = () => {
      state.hp = state.maxHp;
      state.shield = state.maxShield;
      state.hunger = 100;
      state.thirst = 100;
      state.stamina = 100;
      state.boostTimer = 0;
      state.wave = 1;
      state.paused = false;
      ui.gameover.classList.add("hidden");
      startUniverse(state.universe);
    };
    document.getElementById("btn-go-lobby").onclick = () => {
      state.hp = state.maxHp;
      state.shield = state.maxShield;
      state.hunger = 100;
      state.thirst = 100;
      state.stamina = 100;
      state.boostTimer = 0;
      state.wave = 1;
      state.screen = "LOBBY";
      state.paused = false;
      ui.gameover.classList.add("hidden");
      ui.hud.classList.add("hidden");
      ui.lobby.classList.remove("hidden");
      window.VsmartCG.gameplayStop();
      window.VsmartCG.requestBanner("cg-banner-container");
      syncHud();
    };

    // WebGL Context Loss Recovery
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    canvas.addEventListener("webglcontextrestored", () => {
      initGL();
      worldDirty = true;
    });
    document.addEventListener("pointerlockerror", () => {});

    // Desktop Mouse, Pointer Lock, Drag-Look Fallback & Scroll Wheel
    let mouseDragLook = false;
    canvas.addEventListener("mousedown", (e) => {
      if (state.screen !== "PLAY" || state.paused || state.adPaused) return;
      if (e.button === 0) mouseDragLook = true;
      if (!state.isTouchDevice && document.pointerLockElement !== canvas) {
        try {
          const pl = canvas.requestPointerLock?.();
          if (pl && typeof pl.catch === "function") pl.catch(() => {});
        } catch (_) {}
      }
      if (e.button === 0) handlePrimaryAction();
      if (e.button === 2) handleSecondaryAction();
    });
    window.addEventListener("mouseup", () => { mouseDragLook = false; });
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    window.addEventListener("mousemove", (e) => {
      if (state.screen === "PLAY" && !state.paused && (document.pointerLockElement === canvas || mouseDragLook)) {
        const s = 0.0025 * (state.camSens || 1.0);
        player.yaw += e.movementX * s;
        player.pitch = Math.max(-1.2, Math.min(1.2, player.pitch + e.movementY * s));
      }
    });
    canvas.addEventListener("wheel", (e) => {
      if (state.screen !== "PLAY" || state.paused) return;
      e.preventDefault();
      state.selectedSlot = (state.selectedSlot + (e.deltaY > 0 ? 1 : 7)) % 8;
      renderHotbar();
    }, { passive: false });

    // Keyboard
    window.addEventListener("keydown", (e) => {
      keys[e.code] = true;
      if (state.screen !== "PLAY") return;
      if (e.code === "KeyB") { state.buildMode = !state.buildMode; syncHud(); }
      if (e.code === "KeyF") { state.flyMode = !state.flyMode; syncHud(); }
      if (e.code === "KeyV") { state.firstPerson = !state.firstPerson; syncHud(); }
      if (e.code === "KeyI") {
        if (ui.inventoryModal && !ui.inventoryModal.classList.contains("hidden")) {
          ui.inventoryModal.classList.add("hidden");
          state.paused = false;
          window.VsmartCG.gameplayStart();
        } else {
          openInventory();
        }
      }
      if (e.code === "KeyT") { ui.btnTime.click(); }
      if (e.code === "KeyM") { toggleMute(); }
      if (e.code === "KeyQ") { triggerDash(); }
      if (e.code === "KeyE") handleSecondaryAction();
      if (e.code === "KeyZ") {
        const u = undoStack.pop();
        if (u) setBlock(u.x, u.y, u.z, u.prev, false);
      }
      if (e.code === "Escape" || e.code === "KeyP") {
        if (!state.paused) document.getElementById("btn-pause").click();
      }
      if (e.code.startsWith("Digit")) {
        const n = parseInt(e.code.replace("Digit", ""), 10) - 1;
        if (n >= 0 && n < 8) { state.selectedSlot = n; renderHotbar(); }
      }
    });
    window.addEventListener("keyup", (e) => { keys[e.code] = false; });
    window.addEventListener("gamepadconnected", () => { showToast("Controller / Remote Connected!"); });

    // Mobile Touch Joystick & Look
    const jZone = document.getElementById("joystick-zone");
    const jKnob = document.getElementById("joystick-knob");
    jZone.addEventListener("touchmove", (e) => {
      e.preventDefault();
      const t = e.touches[0];
      const rect = jZone.getBoundingClientRect();
      const dx = Math.max(-35, Math.min(35, t.clientX - (rect.left + rect.width / 2)));
      const dy = Math.max(-35, Math.min(35, t.clientY - (rect.top + rect.height / 2)));
      jKnob.style.transform = `translate(${dx}px, ${dy}px)`;
      touchInput.moveX = dx / 35;
      touchInput.moveZ = dy / 35;
    });
    jZone.addEventListener("touchend", () => {
      jKnob.style.transform = "translate(0, 0)";
      touchInput.moveX = 0;
      touchInput.moveZ = 0;
    });

    let lastTouch = null;
    canvas.addEventListener("touchstart", (e) => { lastTouch = e.touches[0]; });
    canvas.addEventListener("touchmove", (e) => {
      if (!lastTouch || state.screen !== "PLAY") return;
      const t = e.touches[0];
      player.yaw += (t.clientX - lastTouch.clientX) * 0.006;
      player.pitch = Math.max(-1.2, Math.min(1.2, player.pitch + (t.clientY - lastTouch.clientY) * 0.006));
      lastTouch = t;
    });

    document.getElementById("touch-jump").ontouchstart = (e) => { e.preventDefault(); keys["Space"] = true; };
    document.getElementById("touch-jump").ontouchend = () => { keys["Space"] = false; };
    const touchDash = document.getElementById("touch-dash");
    if (touchDash) {
      touchDash.ontouchstart = (e) => { e.preventDefault(); triggerDash(); };
      touchDash.onclick = () => triggerDash();
    }
    document.getElementById("touch-primary").ontouchstart = (e) => { e.preventDefault(); handlePrimaryAction(); };
    document.getElementById("touch-primary").onclick = () => handlePrimaryAction();
    document.getElementById("touch-secondary").ontouchstart = (e) => { e.preventDefault(); handleSecondaryAction(); };
    document.getElementById("touch-secondary").onclick = () => handleSecondaryAction();

    window.addEventListener("resize", () => {
      if (state.screen === "PLAY") {
        if (state.isTouchDevice || window.innerWidth <= 900) ui.touchControls.classList.remove("hidden");
        else ui.touchControls.classList.add("hidden");
      }
    });

    // CrazyGames Ad Pause/Resume Hooks
    window.VsmartCG.onPauseForAd = () => {
      state.adPaused = true;
      window.VsmartAudio.setAdMuted(true);
    };
    window.VsmartCG.onResumeAfterAd = () => {
      state.adPaused = false;
      window.VsmartAudio.setAdMuted(false);
    };
  }

  async function boot() {
    await window.VsmartCG.init();
    const devType = window.VsmartCG.getDeviceType();
    state.isTouchDevice = devType === "mobile" || devType === "tablet" || ("ontouchstart" in window) || (navigator.maxTouchPoints > 0) || window.matchMedia("(pointer: coarse)").matches;
    window.VsmartCG.listenSettings((muteAudio) => {
      window.VsmartAudio.muted = muteAudio;
      const label = `Sound: ${muteAudio ? "OFF" : "ON"}`;
      ui.btnHudMute.textContent = label;
      ui.btnLobbyMute.textContent = label;
    });
    window.VsmartCG.getUsername().then((name) => {
      if (name) {
        ui.lobbyUsername.textContent = name;
        ui.lobbyPlayer.classList.remove("hidden");
      }
    });
    ui.loadingFill.style.width = "65%";
    loadSave();
    initGL();
    generateWorld("NORMAL");
    bindEvents();
    ui.loadingFill.style.width = "100%";
    setTimeout(() => {
      ui.loading.classList.add("hidden");
      ui.lobby.classList.remove("hidden");
      state.screen = "LOBBY";
      syncHud();
      window.VsmartCG.loadingStop();
      window.VsmartCG.requestBanner("cg-banner-container");
    }, 350);
    requestAnimationFrame(render);
  }

  boot();
})();
