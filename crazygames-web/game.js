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
    hudMission: document.getElementById("hud-mission"),
    hudFps: document.getElementById("hud-fps"),
    hurtFlash: document.getElementById("hurt-flash"),
    crosshair: document.getElementById("crosshair"),
    minimap: document.getElementById("minimap"),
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
  };

  // Block palette matching Vsmart World
  const BLOCKS = [
    { id: 1, name: "Grass", color: [0.30, 0.75, 0.34] },
    { id: 2, name: "Wood", color: [0.76, 0.56, 0.34] },
    { id: 3, name: "Cream", color: [0.95, 0.91, 0.80] },
    { id: 4, name: "Roof", color: [0.22, 0.55, 0.92] },
    { id: 5, name: "Brick", color: [0.82, 0.33, 0.28] },
    { id: 6, name: "Glass", color: [0.62, 0.90, 0.98] },
    { id: 7, name: "Water", color: [0.16, 0.62, 0.95] },
    { id: 8, name: "Gold", color: [1.00, 0.82, 0.20] },
    { id: 9, name: "Stone", color: [0.56, 0.60, 0.65] },
    { id: 10, name: "Trunk", color: [0.48, 0.32, 0.18] },
    { id: 11, name: "Leaves", color: [0.22, 0.62, 0.28] },
  ];

  const SHOP_ITEMS = [
    { id: "blaster_mk2", name: "Turbo Blaster", desc: "2x bolt speed & damage", cost: 120 },
    { id: "boots_speed", name: "Rocket Boots", desc: "+35% movement speed", cost: 100 },
    { id: "shield_max", name: "Crystal Shield", desc: "+50 Max Shield", cost: 150 },
    { id: "pet_dragon", name: "Sparky Pet", desc: "Golden companion glow", cost: 180 },
  ];

  const QUIZ_BANK = [
    { cat: "Math Quest", q: "What is 14 + 19?", opts: ["31", "33", "35", "29"], ans: 1 },
    { cat: "Science", q: "Which planet is known as the Red Planet?", opts: ["Venus", "Mars", "Jupiter", "Saturn"], ans: 1 },
    { cat: "Brain Logic", q: "Next in pattern: 2, 6, 12, 20, ?", opts: ["28", "30", "32", "24"], ans: 1 },
    { cat: "World Quiz", q: "How many continents are on Earth?", opts: ["5", "6", "7", "8"], ans: 2 },
    { cat: "Math Quest", q: "What is 8 × 7?", opts: ["54", "56", "63", "49"], ans: 1 },
    { cat: "Science", q: "What gas do plants breathe in?", opts: ["Oxygen", "Nitrogen", "Carbon Dioxide", "Helium"], ans: 2 },
    { cat: "Game Skill", q: "Which key toggles Build & Play mode?", opts: ["B", "M", "Q", "T"], ans: 0 },
  ];

  const WORLD_SIZE = 48;
  const WORLD_HEIGHT = 24;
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
    hp: 100,
    maxHp: 100,
    shield: 50,
    maxShield: 50,
    hurtCooldown: 0,
    owned: {},
    mission: { type: "BOTS", progress: 0, goal: 3, reward: 60 },
    wave: 1,
    bestWave: 1,
    lastDailyDay: 0,
    timeOfDay: "DAY",
    fps: 60,
    isTouchDevice: false,
  };

  const player = {
    x: 24, y: 12, z: 24,
    vx: 0, vy: 0, vz: 0,
    yaw: 0, pitch: 0.25,
    onGround: false,
    walkPhase: 0,
    isMoving: false,
    petX: 22, petY: 12, petZ: 22,
  };

  const entities = {
    stars: [],
    chests: [],
    bots: [],
    bolts: [],
    particles: [],
  };

  const keys = {};
  const touchInput = { moveX: 0, moveZ: 0 };
  let activeQuizChest = null;
  let toastTimer = null;

  // --- Persistence ---
  function loadSave() {
    const saved = window.VsmartCG.loadData("save_v1", null);
    if (saved) {
      state.coins = saved.coins ?? 250;
      state.starsTotal = saved.starsTotal ?? 0;
      state.quizLevel = saved.quizLevel ?? 1;
      state.bestWave = saved.bestWave ?? 1;
      state.lastDailyDay = saved.lastDailyDay ?? 0;
      state.owned = saved.owned ?? {};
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
      bestWave: state.bestWave,
      lastDailyDay: state.lastDailyDay,
      owned: state.owned,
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
    }
    voxels[i] = id;
    worldDirty = true;
    return true;
  }

  function generateWorld(universe) {
    voxels.fill(0);
    undoStack.length = 0;
    entities.stars = [];
    entities.chests = [];
    entities.bots = [];
    entities.bolts = [];
    entities.particles = [];

    const isQuiz = universe === "QUIZ";
    const cx = WORLD_SIZE / 2;
    const cz = WORLD_SIZE / 2;

    for (let x = 0; x < WORLD_SIZE; x++) {
      for (let z = 0; z < WORLD_SIZE; z++) {
        const dx = x - cx;
        const dz = z - cz;
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist > 22) continue;

        const hill = Math.floor(
          6 + Math.sin(x * 0.22) * 1.6 + Math.cos(z * 0.22) * 1.6 +
          (isQuiz ? Math.sin((x + z) * 0.15) * 1.2 : 0)
        );
        const topId = isQuiz ? ((x + z) % 4 === 0 ? 4 : 3) : 1;
        for (let y = 0; y <= hill; y++) {
          setBlock(x, y, z, y === hill ? topId : (y < hill - 2 ? 9 : 10));
        }

        // Pond
        if (!isQuiz && dx > 5 && dx < 12 && dz > -4 && dz < 4) {
          setBlock(x, hill, z, 7);
        }
      }
    }

    // Center Spawn Tower / Plaza
    for (let x = 21; x <= 27; x++) {
      for (let z = 21; z <= 27; z++) {
        setBlock(x, 7, z, 3);
      }
    }
    // Trees
    const treeSpots = [[14, 15], [33, 16], [15, 32], [34, 31], [24, 12]];
    for (const [tx, tz] of treeSpots) {
      let ty = WORLD_HEIGHT - 1;
      while (ty > 1 && getBlock(tx, ty, tz) === 0) ty--;
      if (ty > 2) {
        for (let h = 1; h <= 3; h++) setBlock(tx, ty + h, tz, 10);
        for (let lx = -1; lx <= 1; lx++) {
          for (let lz = -1; lz <= 1; lz++) {
            setBlock(tx + lx, ty + 4, tz + lz, 11);
            if (Math.abs(lx) + Math.abs(lz) <= 1) setBlock(tx + lx, ty + 5, tz + lz, 11);
          }
        }
      }
    }

    // Stars
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const sx = cx + Math.cos(ang) * 12;
      const sz = cz + Math.sin(ang) * 12;
      entities.stars.push({ x: sx, y: 10.5, z: sz, collected: false });
    }

    // Quiz Chests
    const chestCount = isQuiz ? 5 : 2;
    for (let i = 0; i < chestCount; i++) {
      const ang = (i / chestCount) * Math.PI * 2 + 0.5;
      const qx = cx + Math.cos(ang) * 9;
      const qz = cz + Math.sin(ang) * 9;
      entities.chests.push({ x: qx, y: 8.5, z: qz, opened: false });
    }

    spawnBotWave(3);
    player.x = cx + 0.5;
    player.y = 11;
    player.z = cz + 0.5;
    player.vx = 0; player.vy = 0; player.vz = 0;
    player.petX = player.x - 1.5;
    player.petY = player.y;
    player.petZ = player.z - 1.5;
    worldDirty = true;
  }

  function spawnBotWave(count) {
    entities.bots = entities.bots.filter((b) => !b.popped);
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const r = 10 + Math.random() * 7;
      entities.bots.push({
        x: WORLD_SIZE / 2 + Math.cos(ang) * r,
        y: 10,
        z: WORLD_SIZE / 2 + Math.sin(ang) * r,
        hp: 2,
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

  // Zero-GC reusable scratch matrices
  const scratchModel = new Float32Array(16);
  const scratchMvp = new Float32Array(16);
  const scratchVp = new Float32Array(16);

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
        gl_FragColor = vec4(mix(uSkyHorizon, uSkyTop, t), 1.0);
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

    // Main 3D world & character shader with hemisphere fill, specular, rim light, bevel, grain & water wave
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
      void main() {
        vec3 N = normalize(vNorm);
        vec3 L = normalize(uSunDir);
        vec3 V = normalize(uCamPos - vWorldPos);
        vec3 H = normalize(L + V);
        float diff = max(dot(N, L), 0.0);
        float hemi = 0.44 + 0.56 * diff;
        float specPow = mix(28.0, 48.0, uWaterPass);
        float specAmt = mix(0.22, 0.45, uWaterPass);
        float spec = pow(max(dot(N, H), 0.001), specPow) * specAmt;
        float rim = pow(max(1.0 - max(dot(N, V), 0.0), 0.001), 3.0) * 0.20;
        vec3 f = fract(vWorldPos);
        vec3 edgeDist = min(f, 1.0 - f);
        float minEdge = min(edgeDist.x, min(edgeDist.y, edgeDist.z));
        float bevel = mix(mix(0.86, 1.04, smoothstep(0.0, 0.08, minEdge)), 1.0, uWaterPass);
        float landGrain = 0.96 + 0.08 * fract(sin(dot(floor(vWorldPos * 4.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        float waterGrain = 0.94 + 0.10 * sin(vWorldPos.x * 3.0 + uTime * 2.5);
        float grain = mix(landGrain, waterGrain, uWaterPass);
        vec3 lit = vCol * hemi * bevel * grain + vec3(spec) + uSkyColor * rim;
        float fog = clamp((vDepth - 24.0) / 50.0, 0.0, 1.0);
        gl_FragColor = vec4(mix(lit, uSkyColor, fog), uAlpha);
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
    buildUnitBox();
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

  function rebuildWorldMesh() {
    const opaque = [];
    const water = [];
    const dirs = [
      [0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]
    ];
    for (let y = 0; y < WORLD_HEIGHT; y++) {
      for (let z = 0; z < WORLD_SIZE; z++) {
        for (let x = 0; x < WORLD_SIZE; x++) {
          const id = getBlock(x, y, z);
          if (id === 0) continue;
          const col = BLOCKS[id - 1]?.color || [0.8, 0.8, 0.8];
          const isWater = id === 7;
          for (let f = 0; f < 6; f++) {
            const [dx, dy, dz] = dirs[f];
            const nid = getBlock(x + dx, y + dy, z + dz);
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
  function matPerspective(fovRad, aspect, near, far) {
    const f = 1.0 / Math.tan(fovRad / 2);
    const nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, (2 * far * near) * nf, 0,
    ]);
  }

  function matLookAt(eye, center, up) {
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
    return new Float32Array([
      xx, yx, zx, 0,
      xy, yy, zy, 0,
      xz, yz, zz, 0,
      -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
      -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
      -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
      1,
    ]);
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

  function drawBox(vp, x, y, z, sx, sy, sz, col) {
    scratchModel[0] = sx; scratchModel[1] = 0;  scratchModel[2] = 0;  scratchModel[3] = 0;
    scratchModel[4] = 0;  scratchModel[5] = sy; scratchModel[6] = 0;  scratchModel[7] = 0;
    scratchModel[8] = 0;  scratchModel[9] = 0;  scratchModel[10] = sz; scratchModel[11] = 0;
    scratchModel[12] = x; scratchModel[13] = y; scratchModel[14] = z; scratchModel[15] = 1;
    matMul(vp, scratchModel, scratchMvp);
    gl.uniformMatrix4fv(uMvp, false, scratchMvp);
    gl.bindBuffer(gl.ARRAY_BUFFER, boxVbo);
    gl.disableVertexAttribArray(aCol);
    gl.vertexAttrib3f(aCol, col[0], col[1], col[2]);
    gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 36, 0);
    gl.vertexAttribPointer(aNorm, 3, gl.FLOAT, false, 36, 24);
    gl.drawArrays(gl.TRIANGLES, 0, boxVertCount);
    gl.enableVertexAttribArray(aCol);
  }

  function drawPart(vp, px, py, pz, yaw, ox, oy, oz, sx, sy, sz, col, pitch = 0) {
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
    gl.bindBuffer(gl.ARRAY_BUFFER, boxVbo);
    gl.disableVertexAttribArray(aCol);
    gl.vertexAttrib3f(aCol, col[0], col[1], col[2]);
    gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 36, 0);
    gl.vertexAttribPointer(aNorm, 3, gl.FLOAT, false, 36, 24);
    gl.drawArrays(gl.TRIANGLES, 0, boxVertCount);
    gl.enableVertexAttribArray(aCol);
  }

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
      x: player.x, y: player.y + 1.3, z: player.z,
      vx: fx * speed, vy: fy * speed, vz: fz * speed,
      life: 1.4,
    });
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
      const hit = raycastBlock();
      if (hit && hit.hy > 0) {
        const oldId = getBlock(hit.hx, hit.hy, hit.hz);
        if (setBlock(hit.hx, hit.hy, hit.hz, 0, true)) {
          const col = BLOCKS[oldId - 1]?.color || [0.8, 0.8, 0.8];
          spawnParticles(hit.hx + 0.5, hit.hy + 0.5, hit.hz + 0.5, col, 10);
          window.VsmartAudio.playBreak();
          advanceMission("BUILD", 1);
        }
      }
    } else {
      fireBlaster();
    }
  }

  function handleSecondaryAction() {
    if (state.screen !== "PLAY" || state.paused || state.adPaused) return;
    // Check nearby Quiz Chest first
    const nearChest = findNearbyChest();
    if (nearChest) {
      openQuizModal(nearChest);
      return;
    }
    if (state.buildMode) {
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
      const nextTypes = ["BOTS", "BUILD", "STARS"];
      const nextType = nextTypes[(nextTypes.indexOf(type) + 1) % nextTypes.length];
      state.mission = {
        type: nextType,
        progress: 0,
        goal: nextType === "BOTS" ? 3 : nextType === "BUILD" ? 5 : 2,
        reward: 65,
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

  const prevPadBtns = {};
  let padJumpHeld = false;

  function pollGamepad(dt) {
    if (!navigator.getGamepads) return { mx: 0, mz: 0 };
    const pads = navigator.getGamepads();
    const gp = pads && (pads[0] || pads[1] || pads[2] || pads[3]);
    if (!gp) { padJumpHeld = false; return { mx: 0, mz: 0 }; }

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
    if (edge(9)) { document.getElementById("btn-pause").click(); } // Start -> Pause

    return { mx, mz };
  }

  function update(dt) {
    if (state.screen !== "PLAY" || state.paused || state.adPaused) return;

    const pad = pollGamepad(dt);
    const baseSpeed = state.owned.boots_speed ? 9.5 : 7.0;
    const speed = keys["ShiftLeft"] ? baseSpeed * 1.4 : baseSpeed;
    let mx = touchInput.moveX + pad.mx;
    let mz = touchInput.moveZ + pad.mz;
    if (keys["KeyW"] || keys["ArrowUp"]) mz -= 1;
    if (keys["KeyS"] || keys["ArrowDown"]) mz += 1;
    if (keys["KeyA"] || keys["ArrowLeft"]) mx -= 1;
    if (keys["KeyD"] || keys["ArrowRight"]) mx += 1;

    const len = Math.hypot(mx, mz);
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

    const hSpeed = Math.hypot(player.vx, player.vz);
    if (hSpeed > 0.4) {
      const prevPhase = player.walkPhase;
      player.walkPhase += dt * (hSpeed * 1.45);
      if (player.onGround && Math.floor(player.walkPhase / Math.PI) !== Math.floor(prevPhase / Math.PI)) {
        window.VsmartAudio.playFootstep();
      }
      const nx = player.x + player.vx * dt;
      const nz = player.z + player.vz * dt;
      if (!isSolidAt(nx, player.y + 0.4, player.z) && !isSolidAt(nx, player.y + 1.4, player.z)) {
        player.x = nx;
      } else {
        player.vx = 0;
      }
      if (!isSolidAt(player.x, player.y + 0.4, nz) && !isSolidAt(player.x, player.y + 1.4, nz)) {
        player.z = nz;
      } else {
        player.vz = 0;
      }
    }

    if (state.flyMode) {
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
    } else {
      player.vy -= 22 * dt;
      const ny = player.y + player.vy * dt;
      if (player.vy > 0 && isSolidAt(player.x, ny + 1.75, player.z)) {
        player.vy = 0;
      } else if (player.vy < 0 && isSolidAt(player.x, ny, player.z)) {
        if (player.vy < -7) {
          spawnParticles(player.x, Math.floor(ny) + 1.05, player.z, [0.82, 0.80, 0.72], 5);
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

    // Pet follow
    player.petX += (player.x - 1.3 - player.petX) * Math.min(1, dt * 4);
    player.petZ += (player.z - 1.3 - player.petZ) * Math.min(1, dt * 4);
    player.petY += (player.y + 0.4 - player.petY) * Math.min(1, dt * 6);

    // Particles
    for (let i = entities.particles.length - 1; i >= 0; i--) {
      const p = entities.particles[i];
      p.vy -= 14 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.life -= dt;
      if (p.life <= 0) entities.particles.splice(i, 1);
    }

    // Stars
    for (const s of entities.stars) {
      if (s.collected) continue;
      if (Math.hypot(s.x - player.x, s.y - (player.y + 1), s.z - player.z) < 1.8) {
        s.collected = true;
        state.coins += 25;
        state.starsTotal += 1;
        spawnParticles(s.x, s.y, s.z, [1.0, 0.85, 0.15], 12);
        window.VsmartAudio.playStar();
        showToast("Star Collected! +25 Coins");
        advanceMission("STARS", 1);
        persistSave();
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
        if (Math.hypot(bot.x - b.x, bot.y + 0.5 - b.y, bot.z - b.z) < 1.1) {
          bot.hp -= state.owned.blaster_mk2 ? 2 : 1;
          entities.bolts.splice(i, 1);
          ui.crosshair.classList.add("hit");
          setTimeout(() => ui.crosshair.classList.remove("hit"), 110);
          if (bot.hp <= 0) {
            bot.popped = true;
            state.coins += 15;
            spawnParticles(bot.x, bot.y + 0.4, bot.z, [0.2, 0.9, 0.4], 14);
            window.VsmartAudio.playPop();
            advanceMission("BOTS", 1);
            persistSave();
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
      const dx = player.x - bot.x;
      const dz = player.z - bot.z;
      const d = Math.hypot(dx, dz) || 1;
      if (d < 14 && d > 1.0) {
        bot.x += (dx / d) * 2.2 * dt;
        bot.z += (dz / d) * 2.2 * dt;
      }
      if (d < 1.25 && Math.abs(player.y - bot.y) < 1.6 && state.hurtCooldown <= 0) {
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

    ui.interactPrompt.classList.toggle("hidden", !findNearbyChest());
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
    const dpr = state.isTouchDevice ? 1.0 : Math.min(window.devicePixelRatio || 1, 1.75);
    const targetW = Math.max(1, Math.floor(window.innerWidth * dpr));
    const targetH = Math.max(1, Math.floor(window.innerHeight * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
      gl.viewport(0, 0, canvas.width, canvas.height);
    }

    if (worldDirty) rebuildWorldMesh();

    const skyPalettes = {
      DAY:    { top: [0.16, 0.50, 0.92], sky: [0.58, 0.84, 1.00], sun: [0.5, 0.85, 0.35] },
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

    const proj = matPerspective(Math.PI / 3, canvas.width / Math.max(1, canvas.height), 0.1, 120);
    let eye, center;
    if (state.screen === "PLAY") {
      const fx = Math.sin(player.yaw) * Math.cos(player.pitch);
      const fy = -Math.sin(player.pitch);
      const fz = -Math.cos(player.yaw) * Math.cos(player.pitch);
      if (state.firstPerson) {
        const fpBob = player.isMoving ? Math.sin(player.walkPhase) * 0.04 : 0;
        eye = [player.x, player.y + 1.45 + fpBob, player.z];
        center = [eye[0] + fx, eye[1] + fy, eye[2] + fz];
      } else {
        center = [player.x, player.y + 1.2, player.z];
        // 3rd-Person Camera Collision: pull camera forward if terrain blocks line-of-sight
        let camDist = 5.2;
        for (let d = 0.6; d <= 5.2; d += 0.35) {
          const tx = center[0] - fx * d;
          const ty = center[1] - fy * d + (0.8 * (d / 5.2));
          const tz = center[2] - fz * d;
          if (isSolidAt(tx, ty, tz)) {
            camDist = Math.max(0.9, d - 0.35);
            break;
          }
        }
        eye = [center[0] - fx * camDist, center[1] - fy * camDist + (0.8 * (camDist / 5.2)), center[2] - fz * camDist];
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

    // Sky Sun/Moon Orb, Night Starfield & Drifting Voxel Clouds
    const orbCol = state.timeOfDay === "NIGHT" ? [0.88, 0.92, 1.0] : (state.timeOfDay === "SUNSET" ? [1.0, 0.55, 0.25] : [1.0, 0.94, 0.55]);
    drawBox(vp, WORLD_SIZE * 0.5 + pal.sun[0] * 35, 32, WORLD_SIZE * 0.5 + pal.sun[2] * 35, 4.0, 4.0, 4.0, orbCol);
    if (state.timeOfDay === "NIGHT") {
      for (let st = 0; st < 18; st++) {
        const sx = ((st * 19) % 56) - 4;
        const sz = ((st * 23) % 56) - 4;
        const tw = 0.22 + 0.12 * Math.sin(now * 0.004 + st);
        drawBox(vp, sx, 30 + (st % 5), sz, tw, tw, tw, [0.95, 0.97, 1.0]);
      }
    }
    const cloudCol = state.timeOfDay === "NIGHT" ? [0.22, 0.28, 0.42] : [0.96, 0.98, 1.0];
    for (let c = 0; c < 5; c++) {
      const cx = ((c * 14 + now * 0.0012) % 60) - 6;
      const cz = 8 + c * 9;
      drawBox(vp, cx, 23 + (c % 2), cz, 5.5, 1.0, 3.2, cloudCol);
    }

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

    // Build Mode Target Block Highlight
    if (state.screen === "PLAY" && state.buildMode) {
      const hit = raycastBlock();
      if (hit) {
        drawBox(vp, hit.hx + 0.5, hit.hy + 0.5, hit.hz + 0.5, 1.04, 1.04, 1.04, [1.0, 0.92, 0.3]);
      }
    }

    // High-Detail Hero Avatar (Spiky Blue Hair, High-Collar Orange Jacket, Purple Tunic, Heavy Metallic Gauntlets, Olive Pants, Armored Boots)
    if (state.screen === "PLAY" && !state.firstPerson) {
      const limbSwing = player.isMoving ? Math.sin(player.walkPhase) * 0.55 : Math.sin(now * 0.002) * 0.04;
      const idleBob = player.isMoving ? Math.abs(Math.sin(player.walkPhase)) * 0.05 : Math.sin(now * 0.003) * 0.02;
      const px = player.x, py = player.y + idleBob, pz = player.z, yw = player.yaw;

      const olivePants = [0.25, 0.42, 0.27];
      const bootLeather = [0.36, 0.25, 0.19];
      const steel = [0.50, 0.48, 0.52];
      const darkSteel = [0.34, 0.33, 0.36];
      const orangeJacket = [0.92, 0.49, 0.14];
      const purpleTunic = [0.44, 0.27, 0.56];
      const skin = [0.95, 0.76, 0.61];
      const hairBlue = [0.24, 0.41, 0.64];
      const hairLight = [0.35, 0.55, 0.80];

      // Olive Cargo Pants + Armored Shin-Guard Explorer Boots
      drawPart(vp, px, py, pz, yw, -0.14, 0.40, 0, 0.22, 0.36, 0.24, olivePants, limbSwing);
      drawPart(vp, px, py, pz, yw,  0.14, 0.40, 0, 0.22, 0.36, 0.24, olivePants, -limbSwing);
      drawPart(vp, px, py, pz, yw, -0.14, 0.18, 0, 0.24, 0.22, 0.26, steel, limbSwing);
      drawPart(vp, px, py, pz, yw,  0.14, 0.18, 0, 0.24, 0.22, 0.26, steel, -limbSwing);
      drawPart(vp, px, py, pz, yw, -0.14, 0.07, -0.03, 0.25, 0.13, 0.30, bootLeather, limbSwing);
      drawPart(vp, px, py, pz, yw,  0.14, 0.07, -0.03, 0.25, 0.13, 0.30, bootLeather, -limbSwing);
      drawPart(vp, px, py, pz, yw, -0.14, 0.12, -0.05, 0.26, 0.05, 0.26, state.owned.boots_speed ? [0.15, 0.90, 1.0] : orangeJacket, limbSwing);
      drawPart(vp, px, py, pz, yw,  0.14, 0.12, -0.05, 0.26, 0.05, 0.26, state.owned.boots_speed ? [0.15, 0.90, 1.0] : orangeJacket, -limbSwing);

      // Purple Inner Tunic (lower hem + chest) & High-Collar Orange Cropped Jacket
      drawPart(vp, px, py, pz, yw, 0, 0.72, 0, 0.46, 0.48, 0.28, purpleTunic);
      drawPart(vp, px, py, pz, yw, 0, 0.94, 0.04, 0.54, 0.40, 0.26, orangeJacket); // Back & shoulders
      drawPart(vp, px, py, pz, yw, -0.19, 0.94, -0.07, 0.18, 0.40, 0.20, orangeJacket); // Left lapel
      drawPart(vp, px, py, pz, yw,  0.19, 0.94, -0.07, 0.18, 0.40, 0.20, orangeJacket); // Right lapel
      // Tall High Collar around neck
      drawPart(vp, px, py, pz, yw, 0, 1.15, 0.08, 0.44, 0.14, 0.16, orangeJacket);
      drawPart(vp, px, py, pz, yw, -0.19, 1.15, -0.02, 0.10, 0.14, 0.24, orangeJacket);
      drawPart(vp, px, py, pz, yw,  0.19, 1.15, -0.02, 0.10, 0.14, 0.24, orangeJacket);

      // Arms + Heavy Metallic Gauntlets + Knuckles
      drawPart(vp, px, py, pz, yw, -0.36, 0.98, 0, 0.18, 0.24, 0.20, orangeJacket, -limbSwing);
      drawPart(vp, px, py, pz, yw, -0.38, 0.74, 0, 0.24, 0.26, 0.24, steel, -limbSwing);
      drawPart(vp, px, py, pz, yw, -0.38, 0.80, 0, 0.26, 0.06, 0.26, darkSteel, -limbSwing);
      drawPart(vp, px, py, pz, yw, -0.38, 0.58, 0, 0.22, 0.14, 0.22, [0.48, 0.32, 0.22], -limbSwing);

      const rightArmPitch = state.buildMode ? -0.45 : -0.75 + limbSwing * 0.35;
      drawPart(vp, px, py, pz, yw,  0.36, 0.98, -0.02, 0.18, 0.24, 0.20, orangeJacket, rightArmPitch);
      drawPart(vp, px, py, pz, yw,  0.38, 0.78, -0.10, 0.24, 0.26, 0.24, steel, rightArmPitch);
      drawPart(vp, px, py, pz, yw,  0.38, 0.83, -0.10, 0.26, 0.06, 0.26, darkSteel, rightArmPitch);

      // Held Sci-Fi Blaster (Play) or Selected Block (Build)
      if (state.buildMode) {
        const bCol = BLOCKS[state.selectedSlot]?.color || [0.8, 0.8, 0.8];
        drawPart(vp, px, py, pz, yw, 0.38, 0.70, -0.36, 0.20, 0.20, 0.20, bCol);
      } else {
        const blCol = state.owned.blaster_mk2 ? [1.0, 0.72, 0.15] : [0.22, 0.88, 1.0];
        drawPart(vp, px, py, pz, yw, 0.38, 0.74, -0.34, 0.11, 0.13, 0.36, [0.20, 0.24, 0.32]);
        drawPart(vp, px, py, pz, yw, 0.38, 0.76, -0.48, 0.09, 0.09, 0.16, blCol);
      }

      // Expressive Head, Eyebrows, Eyes & Layered Spiky Blue Hair
      drawPart(vp, px, py, pz, yw, 0, 1.38, 0, 0.44, 0.44, 0.42, skin);
      drawPart(vp, px, py, pz, yw, -0.10, 1.39, -0.21, 0.09, 0.09, 0.04, [1.0, 1.0, 1.0]);
      drawPart(vp, px, py, pz, yw,  0.10, 1.39, -0.21, 0.09, 0.09, 0.04, [1.0, 1.0, 1.0]);
      drawPart(vp, px, py, pz, yw, -0.10, 1.39, -0.22, 0.05, 0.06, 0.04, [0.10, 0.12, 0.18]);
      drawPart(vp, px, py, pz, yw,  0.10, 1.39, -0.22, 0.05, 0.06, 0.04, [0.10, 0.12, 0.18]);
      drawPart(vp, px, py, pz, yw, -0.10, 1.46, -0.22, 0.11, 0.03, 0.03, [0.14, 0.16, 0.22]); // Left brow
      drawPart(vp, px, py, pz, yw,  0.10, 1.46, -0.22, 0.11, 0.03, 0.03, [0.14, 0.16, 0.22]); // Right brow
      drawPart(vp, px, py, pz, yw,  0, 1.26, -0.21, 0.12, 0.03, 0.03, [0.76, 0.38, 0.34]);     // Mouth

      // Spiky Blue Hair Crown & Bangs
      drawPart(vp, px, py, pz, yw, 0, 1.56, 0.04, 0.48, 0.20, 0.46, hairBlue);
      drawPart(vp, px, py, pz, yw, 0, 1.45, 0.18, 0.46, 0.28, 0.14, hairBlue);
      drawPart(vp, px, py, pz, yw, -0.12, 1.68, -0.02, 0.18, 0.22, 0.18, hairLight, -0.35);
      drawPart(vp, px, py, pz, yw,  0.10, 1.70,  0.02, 0.20, 0.26, 0.20, hairBlue, -0.45);
      drawPart(vp, px, py, pz, yw,  0.00, 1.66,  0.16, 0.22, 0.22, 0.20, hairLight, -0.65);
      drawPart(vp, px, py, pz, yw, -0.22, 1.55, -0.04, 0.12, 0.18, 0.16, hairBlue, -0.25);
      drawPart(vp, px, py, pz, yw,  0.22, 1.55, -0.04, 0.12, 0.18, 0.16, hairBlue, -0.25);
      drawPart(vp, px, py, pz, yw, -0.08, 1.53, -0.20, 0.14, 0.10, 0.12, hairLight, 0.35);
    }

    // Multi-Part 3D Pet Companion (Body, Head, Floppy Ears, Wagging Tail, Eyes)
    {
      const petCol = state.owned.pet_dragon ? [1.0, 0.78, 0.20] : [0.95, 0.70, 0.38];
      const petAccent = state.owned.pet_dragon ? [1.0, 0.42, 0.18] : [0.42, 0.26, 0.16];
      const pBob = Math.sin(now * 0.007) * 0.06;
      const tailWag = Math.sin(now * 0.015) * 0.35;
      const ptx = player.petX, pty = player.petY + pBob, ptz = player.petZ, pyaw = player.yaw;
      drawPart(vp, ptx, pty, ptz, pyaw, 0, 0.16, 0, 0.34, 0.26, 0.46, petCol);
      drawPart(vp, ptx, pty, ptz, pyaw, 0, 0.36, -0.22, 0.30, 0.26, 0.28, petCol);
      drawPart(vp, ptx, pty, ptz, pyaw, -0.15, 0.38, -0.18, 0.08, 0.18, 0.10, petAccent);
      drawPart(vp, ptx, pty, ptz, pyaw,  0.15, 0.38, -0.18, 0.08, 0.18, 0.10, petAccent);
      drawPart(vp, ptx, pty, ptz, pyaw, -0.07, 0.38, -0.36, 0.06, 0.06, 0.04, [0.1, 0.1, 0.15]);
      drawPart(vp, ptx, pty, ptz, pyaw,  0.07, 0.38, -0.36, 0.06, 0.06, 0.04, [0.1, 0.1, 0.15]);
      drawPart(vp, ptx, pty, ptz, pyaw, 0, 0.24, 0.28, 0.08, 0.18, 0.08, petAccent, 0.5 + tailWag);
    }

    // Ground Contact Shadows & Glowing Mystery Box Sky Beacons
    if (state.screen === "PLAY" && !state.firstPerson) {
      drawBox(vp, player.x, player.y + 0.03, player.z, 0.56, 0.04, 0.56, [0.08, 0.12, 0.18]);
    }
    drawBox(vp, player.petX, player.petY - 0.02, player.petZ, 0.36, 0.04, 0.36, [0.08, 0.12, 0.18]);

    // Stars, Mystery Boxes + Sky Beacons, Animated SlimeBots, Bolts, Particles
    const bob = Math.sin(now * 0.004) * 0.25;
    for (const s of entities.stars) {
      if (!s.collected) drawBox(vp, s.x, s.y + bob, s.z, 0.55, 0.55, 0.55, [1.0, 0.85, 0.15]);
    }
    for (const c of entities.chests) {
      if (!c.opened) {
        drawBox(vp, c.x, c.y + bob * 0.25, c.z, 0.88, 0.78, 0.88, [0.58, 0.36, 0.98]);
        drawBox(vp, c.x, c.y + bob * 0.25 + 0.42, c.z, 0.92, 0.12, 0.92, [1.0, 0.82, 0.20]);
        // Tall glowing sky beacon so Mystery Boxes are easy to spot on the map
        drawBox(vp, c.x, c.y + 8.0, c.z, 0.16, 15.0, 0.16, [0.68, 0.45, 1.0]);
      }
    }
    for (let idxBot = 0; idxBot < entities.bots.length; idxBot++) {
      const bot = entities.bots[idxBot];
      if (!bot.popped) {
        const hop = Math.abs(Math.sin(now * 0.005 + idxBot)) * 0.35;
        drawBox(vp, bot.x, bot.y - 0.35, bot.z, 0.72, 0.04, 0.72, [0.08, 0.12, 0.18]);
        drawBox(vp, bot.x, bot.y + hop, bot.z, 0.82, 0.74, 0.82, [0.2, 0.88, 0.38]);
        drawBox(vp, bot.x, bot.y + hop + 0.45, bot.z, 0.50, 0.22, 0.50, [0.12, 0.68, 0.28]);
      }
    }
    for (const b of entities.bolts) {
      drawBox(vp, b.x, b.y, b.z, 0.25, 0.25, 0.25, [0.2, 0.95, 1.0]);
    }
    for (const p of entities.particles) {
      drawBox(vp, p.x, p.y, p.z, 0.20, 0.20, 0.20, p.col);
    }

    if (state.screen === "PLAY" && now - lastMinimapMs >= 80) {
      lastMinimapMs = now;
      drawMinimap();
    }
  }

  function drawMinimap() {
    const ctx = ui.minimap.getContext("2d");
    const w = ui.minimap.width, h = ui.minimap.height;
    ctx.clearRect(0, 0, w, h);
    const scale = w / WORLD_SIZE;
    // Island circle
    ctx.fillStyle = "rgba(34, 197, 94, 0.25)";
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 22 * scale, 0, Math.PI * 2);
    ctx.fill();
    // Stars (gold)
    ctx.fillStyle = "#facc15";
    for (const s of entities.stars) {
      if (!s.collected) {
        ctx.fillRect(s.x * scale - 2, s.z * scale - 2, 4, 4);
      }
    }
    // Mystery Quiz Boxes (bright purple)
    ctx.fillStyle = "#c084fc";
    for (const c of entities.chests) {
      if (!c.opened) {
        ctx.beginPath();
        ctx.arc(c.x * scale, c.z * scale, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // SlimeBots (green)
    ctx.fillStyle = "#4ade80";
    for (const bot of entities.bots) {
      if (!bot.popped) ctx.fillRect(bot.x * scale - 2, bot.z * scale - 2, 4, 4);
    }
    // Player arrow
    ctx.save();
    ctx.translate(player.x * scale, player.z * scale);
    ctx.rotate(player.yaw);
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4, 4);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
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
    ui.shopCoins.textContent = state.coins;
    const m = state.mission;
    const mName = m.type === "BOTS" ? "Pop SlimeBots" : m.type === "BUILD" ? "Place/Break Blocks" : "Collect Stars";
    ui.hudMission.textContent = `${mName} (${m.progress}/${m.goal})`;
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

  function spawnNewQuizChest() {
    entities.chests = entities.chests.filter((c) => !c.opened);
    const cx = WORLD_SIZE / 2;
    const cz = WORLD_SIZE / 2;
    for (let tries = 0; tries < 20; tries++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 7 + Math.random() * 11;
      const nx = Math.floor(cx + Math.cos(ang) * dist) + 0.5;
      const nz = Math.floor(cz + Math.sin(ang) * dist) + 0.5;
      if (Math.hypot(nx - player.x, nz - player.z) < 7) continue;
      let ny = WORLD_HEIGHT - 1;
      while (ny > 1 && getBlock(Math.floor(nx), ny, Math.floor(nz)) === 0) ny--;
      entities.chests.push({ x: nx, y: ny + 1.5, z: nz, opened: false });
      return;
    }
  }

  function openQuizModal(chest) {
    activeQuizChest = chest;
    if (document.pointerLockElement) document.exitPointerLock();
    window.VsmartCG.gameplayStop();

    const item = window.VsmartPuzzles.nextPuzzle();
    const puz = item.puzzle;
    ui.quizCategory.textContent = "Mystery Box Puzzle";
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
          const bonus = state.universe === "QUIZ" ? 80 : 60;
          state.coins += bonus;
          if (puz.rewardType === "SHIELD") {
            state.shield = Math.min(state.maxShield, state.shield + 25);
          }
          state.quizLevel += 1;
          ui.quizFeedback.textContent = `Completed! Won ${puz.rewardLabel} (+${bonus} Coins)!`;
          ui.quizFeedback.style.color = "#86efac";
          window.VsmartCG.happytime();
          window.VsmartAudio.playStar();
          spawnNewQuizChest();
          persistSave();
          syncHud();
        } else {
          state.coins = Math.max(0, state.coins - 10);
          ui.quizFeedback.textContent = "Wrong piece! -10 Coins — Mystery Box moved on the map!";
          ui.quizFeedback.style.color = "#fca5a5";
          window.VsmartAudio.playError();
          spawnNewQuizChest();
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
      ui.lobby.classList.add("hidden");
      ui.hud.classList.remove("hidden");
      if (state.isTouchDevice) ui.touchControls.classList.remove("hidden");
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
    document.getElementById("btn-play-quiz").onclick = () => startUniverse("QUIZ");
    document.getElementById("btn-open-shop").onclick = openShop;
    document.getElementById("btn-hud-shop").onclick = openShop;
    document.getElementById("btn-shop-close").onclick = () => {
      ui.shop.classList.add("hidden");
      if (state.screen === "PLAY" && !state.paused) window.VsmartCG.gameplayStart();
    };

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
      if (state.screen === "PLAY" && !state.paused) window.VsmartCG.gameplayStart();
    };

    document.getElementById("btn-revive-ad").onclick = () => {
      window.VsmartCG.requestRewardedAd(() => {
        state.hp = state.maxHp;
        state.shield = state.maxShield;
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
      state.wave = 1;
      state.paused = false;
      ui.gameover.classList.add("hidden");
      startUniverse(state.universe);
    };
    document.getElementById("btn-go-lobby").onclick = () => {
      state.hp = state.maxHp;
      state.shield = state.maxShield;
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
        player.yaw += e.movementX * 0.0025;
        player.pitch = Math.max(-1.2, Math.min(1.2, player.pitch + e.movementY * 0.0025));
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
      if (e.code === "KeyT") { ui.btnTime.click(); }
      if (e.code === "KeyM") { toggleMute(); }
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
    document.getElementById("touch-primary").ontouchstart = (e) => { e.preventDefault(); handlePrimaryAction(); };
    document.getElementById("touch-secondary").ontouchstart = (e) => { e.preventDefault(); handleSecondaryAction(); };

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
    state.isTouchDevice = devType === "mobile" || devType === "tablet";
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
