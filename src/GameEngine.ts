import { Analytics } from './core/analytics';
import { hashSeedString } from './core/rng';
import { loadSettings, resolveEffectiveQuality, saveSettings } from './core/settings';
import type {
  AppScreen,
  BlueprintData,
  ChestData,
  Difficulty,
  FurnaceData,
  GameMode,
  GameSettings,
  ProfileData,
  WorldMeta,
  WorldSaveData,
  WorldSettings,
} from './core/types';
import { SAVE_VERSION } from './core/types';
import { AudioEngine } from './audio/AudioEngine';
import { EntityManager } from './entities/EntityManager';
import { AVATAR_SKINS } from './entities/PlayerAvatar';
import { PlayerController } from './entities/PlayerController';
import { craftRecipe } from './gameplay/CraftingSystem';
import type { RecipeDef } from './gameplay/CraftingSystem';
import { CreativeTools } from './gameplay/CreativeTools';
import { InteractionSystem } from './gameplay/InteractionSystem';
import { Inventory } from './gameplay/Inventory';
import type { InventorySlotRef } from './gameplay/Inventory';
import { getItem } from './gameplay/ItemRegistry';
import { createDailyChallenges, createEmptyStats, createInitialQuests, ProgressionSystem } from './gameplay/ProgressionSystem';
import { SurvivalSystem } from './gameplay/SurvivalSystem';
import { MultiplayerClient } from './multiplayer/MultiplayerClient';
import { FirstPersonHand } from './rendering/FirstPersonHand';
import { ParticleSystem } from './rendering/ParticleSystem';
import { RenderEngine } from './rendering/RenderEngine';
import { SaveSystem } from './save/SaveSystem';
import { CrazyGamesBridge } from './sdk/CrazyGamesSDK';
import { IconRenderer } from './ui/IconRenderer';
import { InputManager } from './ui/InputManager';
import { UIManager } from './ui/UIManager';
import { BIOMES } from './world/Biomes';
import { BlockId, getBlock } from './world/BlockRegistry';
import { buildTextureAtlas } from './world/TextureAtlas';
import type { AtlasBundle } from './world/TextureAtlas';
import { WorldManager } from './world/WorldManager';
import type { RaycastHit } from './world/WorldManager';

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private renderEngine: RenderEngine;
  private atlas: AtlasBundle;
  private particles: ParticleSystem;
  private hand: FirstPersonHand;
  private audio = new AudioEngine();
  private sdk = new CrazyGamesBridge();
  private saveSystem = new SaveSystem();
  private analytics = new Analytics();
  private input: InputManager;
  private ui: UIManager;
  private mp: MultiplayerClient;

  private settings: GameSettings;
  private profile: ProfileData;
  private worldList: WorldMeta[] = [];

  private world: WorldManager | null = null;
  private player: PlayerController;
  private entities: EntityManager;
  private inv = new Inventory();
  private survival = new SurvivalSystem();
  private prog = new ProgressionSystem();
  private interactions = new InteractionSystem();
  private creativeTools = new CreativeTools();

  private activeMeta: WorldMeta | null = null;
  private activeWorldSettings: WorldSettings = {
    mode: 'survival',
    difficulty: 'normal',
    seed: 12345,
    seedText: '12345',
    dayCycleEnabled: true,
    weatherEnabled: true,
    keepInventory: false,
    pvpEnabled: false,
  };

  private screen: AppScreen = 'loading';
  private previousNonModal: AppScreen = 'menu';
  private pausedByAd = false;
  private rafId = 0;
  private lastFrameTime = 0;
  private fpsSamples: number[] = [];
  private avgFps = 60;
  private qualityCheckAccum = 0;
  private autosaveAccum = 0;
  private menuOrbitAngle = 0;

  private currentHit: RaycastHit | null = null;
  private miningKey = '';
  private miningProgress = 0;
  private placeCooldown = 0;
  private attackCooldown = 0;

  constructor(canvas: HTMLCanvasElement, uiRoot: HTMLElement) {
    this.canvas = canvas;
    this.settings = loadSettings();
    this.profile = this.saveSystem.loadProfile(this.settings.playerName);
    this.settings.playerName = this.profile.playerName;
    this.settings.skinId = this.profile.skinId;

    this.renderEngine = new RenderEngine(canvas);
    this.renderEngine.setFov(this.settings.fov);
    this.atlas = buildTextureAtlas();
    this.particles = new ParticleSystem(this.renderEngine.scene);
    this.particles.enabled = this.settings.particlesEnabled;
    this.hand = new FirstPersonHand(this.renderEngine.camera, this.atlas.canvas, this.profile.skinId);
    this.player = new PlayerController(this.renderEngine.scene, this.profile.skinId);
    this.player.autoJump = this.settings.autoJump;
    this.player.setCameraMode(this.settings.cameraMode);
    this.entities = new EntityManager(this.renderEngine.scene);
    this.mp = new MultiplayerClient(this.renderEngine.scene);

    const icons = new IconRenderer(this.atlas.canvas);
    this.ui = new UIManager(uiRoot, icons, {
      getWorlds: () => this.worldList,
      quickPlay: (mode) => void this.createAndEnterWorld({
        name: mode === 'creative' ? 'Creative Sandbox' : 'Survival Adventure',
        seedText: String(Math.floor(10000 + Math.random() * 89999)),
        mode,
        difficulty: mode === 'creative' ? 'peaceful' : 'normal',
        dayCycleEnabled: true,
        weatherEnabled: true,
        keepInventory: false,
      }),
      createWorld: (opts) => void this.createAndEnterWorld(opts),
      loadWorld: (id) => void this.loadAndEnterWorld(id),
      renameWorld: (id, name) => void this.renameWorld(id, name),
      deleteWorld: (id) => void this.deleteWorld(id),
      exportWorld: (id) => void this.exportWorld(id),
      importWorldJSON: (json) => void this.importWorldJSON(json),
      setScreen: (sc) => this.setScreen(sc),
      resumeGame: () => this.resumeFromModal(),
      saveNow: () => void this.saveActiveWorld(true),
      exitToMenu: () => void this.exitToMenu(),
      respawn: (keep) => this.respawnPlayer(keep),
      watchRewardedHeal: () => this.watchRewardedAd(),
      selectHotbar: (idx) => { this.inv.selectSlot(idx); this.ui.refreshHotbar(this.inv); },
      swapSlots: (a, b) => { this.inv.swapOrMerge(a, b); this.renderCurrentScreen(); },
      splitSlot: (ref) => { if (this.inv.splitHalf(ref)) this.renderCurrentScreen(); },
      sortInventory: () => { this.inv.sortMain(); this.renderCurrentScreen(); },
      giveCreativeItem: (id) => {
        const def = getItem(id);
        if (!def) return;
        this.inv.addItem(id, def.maxStack);
        this.ui.refreshHotbar(this.inv);
      },
      craft: (recipe) => this.handleCraft(recipe),
      transferChestSlot: (chest, idx, fromPlayer) => this.handleChestTransfer(chest, idx, fromPlayer),
      interactFurnace: (furnace, field) => this.handleFurnaceClick(furnace, field),
      tradeNPC: (offerId) => this.handleNpcTrade(offerId),
      placeBlueprint: (bp) => this.handlePlaceBlueprint(bp),
      rotateBlueprint: () => this.creativeTools.rotate90(),
      setSelectionPos: (which) => this.handleSetSelection(which),
      copySelection: (name) => this.handleCopySelection(name),
      undo: () => this.handleUndo(),
      redo: () => this.handleRedo(),
      toggleSymmetry: (axis) => {
        if (axis === 'x') this.creativeTools.symmetryX = !this.creativeTools.symmetryX;
        else this.creativeTools.symmetryZ = !this.creativeTools.symmetryZ;
        this.ui.toast(`Mirror ${axis.toUpperCase()} ${(axis === 'x' ? this.creativeTools.symmetryX : this.creativeTools.symmetryZ) ? 'enabled' : 'disabled'}`);
      },
      claimQuest: (qid) => this.handleClaimQuest(qid),
      summonBoss: () => this.handleSummonBoss(),
      toggleCamera: () => this.toggleCameraMode(),
      toggleFly: () => this.toggleFlyMode(),
      updateSettings: (patch) => this.applySettings(patch),
      selectOrBuySkin: (skinId) => this.handleSkinAction(skinId),
      renamePlayer: (name) => this.handleRenamePlayer(name),
      connectMP: (url, room) => {
        this.audio.unlock();
        this.mp.connect(url, room, this.profile.playerName, this.profile.skinId);
      },
      disconnectMP: () => this.mp.disconnect(),
      sendChat: (txt) => this.mp.sendChat(txt),
      sendEmote: (em) => this.mp.sendEmote(em),
      onMobileMove: (x, y) => { this.input.touchMove.x = x; this.input.touchMove.y = y; },
      onMobileBtn: (btn, down) => {
        this.audio.unlock();
        if (btn === 'jump') this.input.touchJump = down;
        else if (btn === 'mine') { this.input.touchMine = down; if (down) this.handleLeftTap(); }
        else if (btn === 'place') { this.input.touchPlace = down; if (down) this.handleRightTap(); }
        else if (btn === 'crouch') this.input.touchCrouch = down;
        else if (btn === 'sprint') this.input.touchSprint = down;
      },
      onMobileInteract: () => this.handleInteract(),
      clickSfx: () => { this.audio.unlock(); this.audio.playClick(); },
    });

    this.input = new InputManager(canvas, () => this.screen === 'playing' && !this.pausedByAd);
    this.wireCallbacks();
  }

  private wireCallbacks(): void {
    this.audio.masterVolume = this.settings.masterVolume;
    this.audio.sfxVolume = this.settings.sfxVolume;
    this.audio.musicVolume = this.settings.musicVolume;
    this.audio.muted = this.settings.muted;

    this.input.mouseSensitivity = this.settings.mouseSensitivity;
    this.input.touchSensitivity = this.settings.touchSensitivity;
    this.input.invertY = this.settings.invertY;

    this.input.onLook = (dx, dy) => this.player.rotate(dx, dy, this.settings.invertY);
    this.input.onActionLeft = () => { this.audio.unlock(); this.handleLeftTap(); };
    this.input.onActionRight = () => { this.audio.unlock(); this.handleRightTap(); };
    this.input.onInteract = () => { this.audio.unlock(); this.handleInteract(); };
    this.input.onHotbarKey = (idx) => { this.inv.selectSlot(idx); this.ui.refreshHotbar(this.inv); };
    this.input.onWheel = (dir) => {
      const next = (this.inv.selectedSlot + dir + 9) % 9;
      this.inv.selectSlot(next);
      this.ui.refreshHotbar(this.inv);
    };
    this.input.onToggleInventory = () => this.toggleModal('inventory');
    this.input.onToggleCrafting = () => { this.ui.setHasBench(this.isNearCraftingBench()); this.toggleModal('crafting'); };
    this.input.onToggleBlueprints = () => this.toggleModal('blueprints');
    this.input.onToggleQuests = () => this.toggleModal('quests');
    this.input.onToggleCamera = () => this.toggleCameraMode();
    this.input.onToggleFly = () => this.toggleFlyMode();
    this.input.onUndo = () => this.handleUndo();
    this.input.onRedo = () => this.handleRedo();
    this.input.onTogglePause = () => {
      if (this.screen === 'playing') this.setScreen('paused');
      else if (this.screen !== 'menu' && this.screen !== 'loading' && this.screen !== 'death') this.resumeFromModal();
    };

    this.player.onFallDamage = (dmg) => {
      this.survival.takeDamage(dmg, 'fall', this.inv.getTotalDefense(), this.isCreative());
    };
    this.player.onFootstep = (x, y, z, inWater) => {
      const b = this.world?.getBlock(x, y, z) ?? BlockId.GRASS;
      this.audio.playStep(getBlock(b).sound, inWater);
    };
    this.player.onSplash = (x, y, z) => {
      this.audio.playSplash();
      this.particles.burst(x, y, z, '#9be0f2', 12, 3.6, 12);
    };
    this.player.onDistanceMoved = (d) => {
      this.prog.stats.distanceTraveled += d;
    };

    this.survival.onDamage = () => {
      this.audio.playPlayerHurt();
    };
    this.survival.onDeath = () => {
      this.prog.stats.deaths++;
      this.analytics.track('player_death');
      this.setScreen('death');
    };
    this.survival.onLevelUp = (lvl) => {
      this.audio.playLevelUp();
      this.profile.totalCoins += 25;
      this.saveSystem.saveProfile(this.profile);
      this.sdk.happytime();
      this.ui.toast(`Level Up! You reached Level ${lvl} (+25 Coins)`);
    };
    this.survival.onWeatherChange = (w) => {
      this.renderEngine.setWeather(w);
      this.audio.setRainAmbience(w === 'rain');
      if (this.screen === 'playing') {
        this.ui.toast(w === 'clear' ? 'The skies have cleared.' : w === 'rain' ? 'Rain is falling…' : 'Snowflakes are drifting down…');
      }
    };

    this.entities.onPlayerHit = (dmg, name) => {
      this.audio.playEnemyGrowl();
      if (this.survival.takeDamage(dmg, name, this.inv.getTotalDefense(), this.isCreative())) {
        this.ui.toast(`Defeated by ${name}!`);
      }
    };
    this.entities.onPickup = (itemId, count) => {
      this.inv.addItem(itemId, count);
      this.ui.refreshHotbar(this.inv);
      this.audio.playClick();
      this.ui.toast(`+${count} ${getItem(itemId)?.name ?? itemId}`);
    };
    this.entities.onEntityDefeated = (e) => {
      if (e.category === 'enemy' || e.category === 'boss') {
        this.prog.stats.enemiesDefeated++;
        this.survival.addXp(e.category === 'boss' ? 220 : 35);
        this.survival.coins += e.category === 'boss' ? 120 : 12;
        this.profile.totalCoins += e.category === 'boss' ? 120 : 12;
        this.saveSystem.saveProfile(this.profile);
        if (e.category === 'boss') {
          this.prog.stats.bossDefeated++;
          this.sdk.happytime();
          this.ui.toast('Victory! Crystal Golem defeated! (+120 Coins)');
        }
        this.prog.refresh();
      }
    };

    this.prog.onQuestComplete = (q) => {
      this.audio.playQuestDone();
      this.ui.toast(`Quest Complete: ${q.title}! Press Q to claim.`);
    };
    this.prog.onAchievementUnlock = (a) => {
      this.audio.playLevelUp();
      if (!this.profile.totalAchievements.includes(a.id)) {
        this.profile.totalAchievements.push(a.id);
        this.saveSystem.saveProfile(this.profile);
      }
      this.sdk.happytime();
      this.ui.toast(`Achievement Unlocked: ${a.title}!`);
    };

    this.mp.onStateChange = (st, info) => {
      this.ui.setMpStatus(st, info, this.mp.chatLog);
      if (this.screen === 'multiplayer') this.renderCurrentScreen();
    };
    this.mp.onBlockUpdate = (x, y, z, blockId) => {
      this.world?.setBlock(x, y, z, blockId, true);
    };
    this.mp.onChat = () => {
      this.ui.setMpStatus(this.mp.state, undefined, this.mp.chatLog);
    };
    this.mp.onEmote = (name, em) => {
      this.ui.toast(`${name} used emote: ${em}`);
    };

    this.sdk.onMuteChange = (muted) => this.audio.setSdkMuted(muted);
    this.sdk.onPauseForAd = (paused) => { this.pausedByAd = paused; };
  }

  async bootstrap(onProgress: (pct: number, text: string) => void): Promise<void> {
    this.sdk.loadingStart();
    onProgress(18, 'Connecting CrazyGames SDK…');
    await this.sdk.init();

    const cgName = await this.sdk.getUsername();
    if (cgName) {
      this.profile.playerName = cgName.slice(0, 20);
      this.settings.playerName = this.profile.playerName;
    }

    onProgress(45, 'Loading saved worlds…');
    this.worldList = await this.saveSystem.listWorlds();

    onProgress(75, 'Generating showcase world preview…');
    this.loadWorldInstance(202701);
    if (this.world) {
      this.world.preloadAround(0, 0, 2);
      const sp = this.world.getSpawnPoint();
      this.entities.spawnStarterNPCs(this.world, { x: 6, y: sp.y, z: 6 });
    }

    onProgress(100, 'Ready!');
    this.sdk.loadingStop();
    this.setScreen('menu');

    const inviteRoom = this.sdk.getInviteRoomCode();
    if (inviteRoom) {
      this.ui.toast(`Invite room detected: ${inviteRoom}`);
    }

    this.lastFrameTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private loadWorldInstance(seed: number, edits?: Record<string, Array<[number, number]>>): void {
    this.world?.dispose();
    this.entities.clear();
    this.particles.clear();
    this.creativeTools.clearHistory();

    this.world = new WorldManager(this.renderEngine.scene, seed, this.atlas.texture);
    this.world.setAO(this.settings.aoEnabled);
    this.world.setShadows(this.settings.shadowsEnabled);
    this.world.onStructureGenerated = (marker) => {
      for (const cp of marker.chests) {
        this.interactions.populateTreasureChest(cp.x, cp.y, cp.z, marker.kind);
      }
      if (marker.kind !== 'village' && this.screen === 'playing') {
        this.prog.stats.structuresFound++;
        this.prog.refresh();
      }
    };
    if (edits) this.world.loadSavedEdits(edits);
  }

  private async createAndEnterWorld(opts: {
    name: string;
    seedText: string;
    mode: GameMode;
    difficulty: Difficulty;
    dayCycleEnabled: boolean;
    weatherEnabled: boolean;
    keepInventory: boolean;
  }): Promise<void> {
    this.audio.unlock();
    const seedText = opts.seedText || String(Math.floor(10000 + Math.random() * 89999));
    const seed = hashSeedString(seedText);
    const id = `w_${Date.now()}_${Math.floor(Math.random() * 999)}`;

    const meta: WorldMeta = {
      id,
      name: opts.name.slice(0, 28) || 'New World',
      seed,
      seedText,
      mode: opts.mode,
      difficulty: opts.difficulty,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      playTimeSeconds: 0,
      version: SAVE_VERSION,
      dayCount: 1,
      thumbnailColor: opts.mode === 'creative' ? '#f0b13b' : '#2ec4a6',
    };

    this.activeMeta = meta;
    this.activeWorldSettings = {
      mode: opts.mode,
      difficulty: opts.difficulty,
      seed,
      seedText,
      dayCycleEnabled: opts.dayCycleEnabled,
      weatherEnabled: opts.weatherEnabled,
      keepInventory: opts.keepInventory,
      pvpEnabled: false,
    };

    this.loadWorldInstance(seed);
    this.world!.preloadAround(0, 4, 2);
    const spawn = this.world!.getSpawnPoint();
    this.player.position = { ...spawn };
    this.player.velocity = { x: 0, y: 0, z: 0 };
    this.player.yaw = Math.PI; // face the cozy Explorer Cottage immediately!
    this.player.pitch = -0.05;
    this.player.isFlying = opts.mode === 'creative';

    this.survival.revive();
    this.survival.timeOfDay = 0.23;
    this.survival.dayCount = 1;
    this.survival.weather = 'clear';
    this.survival.coins = this.profile.totalCoins;
    this.renderEngine.setWeather('clear');

    this.inv.loadStarterKit(opts.mode === 'creative');
    this.prog.stats = createEmptyStats();
    this.prog.quests = createInitialQuests();
    this.prog.achievements = [...this.profile.totalAchievements];
    this.prog.dailyChallenge = createDailyChallenges();
    this.interactions.loadData([], []);

    this.entities.spawnStarterNPCs(this.world!, { x: 6, y: spawn.y, z: 6 });

    await this.saveActiveWorld(false);
    this.analytics.track('world_created', { mode: opts.mode, difficulty: opts.difficulty });
    this.setScreen('playing');
    this.ui.toast(`Welcome to ${meta.name}! Explore the cottage ahead.`);
  }

  private async loadAndEnterWorld(id: string): Promise<void> {
    this.audio.unlock();
    const { data, warning } = await this.saveSystem.loadWorld(id);
    if (!data) {
      this.ui.toast('Failed to load world.');
      return;
    }
    if (warning) this.ui.toast(warning);

    this.activeMeta = data.meta;
    this.activeWorldSettings = data.settings;
    this.loadWorldInstance(data.settings.seed, data.chunkEdits);
    this.world!.preloadAround(data.player.position.x, data.player.position.z, 2);

    this.player.position = { ...data.player.position };
    this.player.velocity = { x: 0, y: 0, z: 0 };
    this.player.yaw = data.player.yaw;
    this.player.pitch = data.player.pitch;
    this.player.isFlying = data.player.isFlying;

    this.inv.deserialize(data.player);
    this.survival.health = data.player.health;
    this.survival.hunger = data.player.hunger;
    this.survival.stamina = data.player.stamina;
    this.survival.oxygen = data.player.oxygen;
    this.survival.xp = data.player.xp;
    this.survival.level = data.player.level;
    this.survival.coins = data.player.coins;
    this.survival.timeOfDay = data.timeOfDay;
    this.survival.dayCount = data.dayCount;
    this.survival.weather = data.weather;
    this.renderEngine.setWeather(data.weather);

    this.interactions.loadData(data.chests, data.furnaces);
    this.prog.stats = data.stats ?? createEmptyStats();
    this.prog.quests = data.quests?.length ? data.quests : createInitialQuests();
    this.prog.achievements = data.achievements ?? [];
    this.prog.dailyChallenge = data.dailyChallenge ?? createDailyChallenges();

    const sp = this.world!.getSpawnPoint();
    this.entities.spawnStarterNPCs(this.world!, { x: 6, y: sp.y, z: 6 });

    this.analytics.track('world_loaded');
    this.setScreen('playing');
    this.ui.toast(`Loaded ${data.meta.name}`);
  }

  private async saveActiveWorld(notify: boolean): Promise<void> {
    if (!this.world || !this.activeMeta) return;
    const { chests, furnaces } = this.interactions.exportData();
    this.activeMeta.dayCount = this.survival.dayCount;
    const save: WorldSaveData = {
      version: SAVE_VERSION,
      checksum: '',
      meta: { ...this.activeMeta },
      settings: { ...this.activeWorldSettings },
      player: {
        position: { ...this.player.position },
        yaw: this.player.yaw,
        pitch: this.player.pitch,
        health: this.survival.health,
        maxHealth: this.survival.maxHealth,
        hunger: this.survival.hunger,
        maxHunger: this.survival.maxHunger,
        stamina: this.survival.stamina,
        maxStamina: this.survival.maxStamina,
        oxygen: this.survival.oxygen,
        xp: this.survival.xp,
        level: this.survival.level,
        coins: this.survival.coins,
        spawnPoint: this.world.getSpawnPoint(),
        isFlying: this.player.isFlying,
        ...this.inv.serialize(),
        skinId: this.profile.skinId,
      },
      timeOfDay: this.survival.timeOfDay,
      dayCount: this.survival.dayCount,
      weather: this.survival.weather,
      chunkEdits: this.world.exportAllEdits(),
      chests,
      furnaces,
      npcStates: {},
      stats: { ...this.prog.stats },
      quests: this.prog.quests,
      achievements: this.prog.achievements,
      dailyChallenge: this.prog.dailyChallenge,
    };

    const res = await this.saveSystem.saveWorld(save);
    if (res.ok) {
      this.worldList = await this.saveSystem.listWorlds();
      if (notify) this.ui.toast('World saved safely.');
    } else if (notify) {
      this.ui.toast(`Save error: ${res.error ?? 'Unknown'}`);
    }
  }

  private async renameWorld(id: string, name: string): Promise<void> {
    if (await this.saveSystem.renameWorld(id, name)) {
      this.worldList = await this.saveSystem.listWorlds();
      this.ui.toast('World renamed.');
      this.renderCurrentScreen();
    }
  }

  private async deleteWorld(id: string): Promise<void> {
    if (await this.saveSystem.deleteWorld(id)) {
      this.worldList = await this.saveSystem.listWorlds();
      this.ui.toast('World deleted.');
      this.renderCurrentScreen();
    }
  }

  private async exportWorld(id: string): Promise<void> {
    const { data } = await this.saveSystem.loadWorld(id);
    if (!data) return;
    const blob = new Blob([this.saveSystem.exportWorldJSON(data)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${data.meta.name.replace(/[^a-z0-9_-]/gi, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    this.ui.toast('World exported as JSON backup.');
  }

  private async importWorldJSON(json: string): Promise<void> {
    const parsed = this.saveSystem.validateImportedJSON(json);
    if (!parsed) {
      this.ui.toast('Invalid world backup file.');
      return;
    }
    await this.saveSystem.saveWorld(parsed);
    this.worldList = await this.saveSystem.listWorlds();
    this.ui.toast(`Imported "${parsed.meta.name}"!`);
    this.renderCurrentScreen();
  }

  private async exitToMenu(): Promise<void> {
    if (this.activeMeta) await this.saveActiveWorld(false);
    this.mp.disconnect();
    this.input.releasePointerLock();
    this.activeMeta = null;
    this.worldList = await this.saveSystem.listWorlds();
    this.sdk.gameplayStop();
    this.setScreen('menu');
  }

  private respawnPlayer(keepGear = false): void {
    if (!this.world) return;
    const sp = this.world.getSpawnPoint();
    this.player.position = { ...sp };
    this.player.velocity = { x: 0, y: 0, z: 0 };
    if (!keepGear && !this.activeWorldSettings.keepInventory && !this.isCreative()) {
      this.inv.loadStarterKit(false);
    }
    this.survival.revive();
    this.setScreen('playing');
    this.ui.toast('Respawned at home outpost.');
  }

  private watchRewardedAd(): void {
    this.sdk.requestAd('rewarded', (rewarded) => {
      if (rewarded) {
        this.survival.revive();
        this.survival.coins += 50;
        this.profile.totalCoins += 50;
        this.saveSystem.saveProfile(this.profile);
        this.ui.toast('Reward claimed: Full Health + 50 Coins!');
        this.setScreen('playing');
      } else {
        this.ui.toast('Ad unavailable right now.');
      }
    });
  }

  private isCreative(): boolean {
    return this.activeWorldSettings.mode === 'creative';
  }

  private setScreen(sc: AppScreen): void {
    if (sc === 'menu' || sc === 'playing') this.previousNonModal = sc;
    this.screen = sc;
    if (sc === 'playing') {
      this.sdk.gameplayStart();
    } else {
      this.input.releasePointerLock();
      this.sdk.gameplayStop();
    }
    this.renderCurrentScreen();
  }

  private toggleModal(sc: AppScreen): void {
    if (!this.activeMeta) return;
    if (this.screen === sc) this.resumeFromModal();
    else if (this.screen === 'playing') this.setScreen(sc);
  }

  private resumeFromModal(): void {
    if (this.activeMeta && this.previousNonModal === 'playing') {
      this.setScreen('playing');
    } else {
      this.setScreen('menu');
    }
  }

  private pushHudSnapshot(): void {
    if (!this.world || !this.activeMeta) return;
    const curBiome = this.world.getBiomeAt(this.player.position.x, this.player.position.z);
    const hour = Math.floor(((this.survival.timeOfDay + 0.25) % 1) * 24);
    const min = Math.floor((((this.survival.timeOfDay + 0.25) % 1) * 24 - hour) * 60);
    this.ui.updateHUD(
      {
        x: this.player.position.x,
        y: this.player.position.y,
        z: this.player.position.z,
        yaw: this.player.yaw,
        biome: BIOMES[curBiome].name,
        dayCount: this.survival.dayCount,
        timeLabel: `${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`,
        weather: this.survival.weather,
        fps: this.avgFps,
        chunks: this.world.getLoadedChunkCount(),
        mode: this.activeWorldSettings.mode,
        flying: this.player.isFlying,
        cameraMode: this.player.cameraMode,
        pointerLocked: this.input.pointerLocked,
        interactLabel: this.screen === 'playing' ? this.getInteractLabel() : '',
        damageFlash: this.survival.getDamageFlash(),
        oxygen: this.survival.oxygen,
        headInWater: this.player.headInWater,
        mpState: this.mp.state,
        mpRoom: this.mp.roomCode,
        mpCount: this.mp.getPlayerCount(),
        sdkEnv: this.sdk.environment,
        selectedName: getItem(this.inv.getSelected()?.id)?.name ?? '',
        coins: this.survival.coins,
        level: this.survival.level,
      },
      this.survival,
      (ctx, w, h) => this.drawMinimap(ctx, w, h)
    );
  }

  private renderCurrentScreen(): void {
    this.ui.render(this.screen, {
      settings: this.settings,
      profile: this.profile,
      inv: this.inv,
      survival: this.survival,
      prog: this.prog,
      mode: this.activeWorldSettings.mode,
      sdkEnv: this.sdk.environment,
      adsEnabled: this.sdk.adsEnabled,
      mpState: this.mp.state,
      mpRoom: this.mp.roomCode,
      rotationDeg: this.creativeTools.rotationSteps * 90,
      hasSelA: Boolean(this.creativeTools.posA),
      hasSelB: Boolean(this.creativeTools.posB),
      symX: this.creativeTools.symmetryX,
      symZ: this.creativeTools.symmetryZ,
      canUndo: this.creativeTools.canUndo(),
      canRedo: this.creativeTools.canRedo(),
      worldName: this.activeMeta?.name,
    });
    if (this.screen !== 'menu' && this.screen !== 'loading') {
      this.pushHudSnapshot();
    }
  }

  private isNearCraftingBench(): boolean {
    if (!this.world || this.isCreative()) return true;
    const p = this.player.position;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dz = -4; dz <= 4; dz++) {
        for (let dx = -4; dx <= 4; dx++) {
          if (this.world.getBlock(p.x + dx, p.y + dy, p.z + dz) === BlockId.CRAFTING_TABLE) return true;
        }
      }
    }
    return false;
  }

  private handleLeftTap(): void {
    if (!this.world || this.screen !== 'playing') return;
    this.player.avatar.triggerSwing();
    this.hand.triggerSwing(0.22);

    const eye = this.player.getEyePosition();
    const dir = this.player.getLookDirection();
    const held = getItem(this.inv.getSelected()?.id);

    // Bow shoots arrow
    if (held?.id === 'scout_bow' && (this.isCreative() || this.inv.consumeItem('arrow', 1))) {
      this.entities.spawnArrow(eye, dir, held.damage ?? 9);
      this.audio.playHit();
      this.ui.refreshHotbar(this.inv);
      return;
    }

    // Melee entity hit check
    if (this.attackCooldown <= 0) {
      const targetEntity = this.entities.findHitEntity(eye, dir, 4.4);
      if (targetEntity && targetEntity.category !== 'npc') {
        const dmg = held?.damage ?? 3;
        this.entities.damageEntity(targetEntity, dmg, this.player.position);
        this.particles.burst(targetEntity.position.x, targetEntity.position.y + 0.8, targetEntity.position.z, '#ff9878', 8, 3.2);
        this.audio.playHit();
        if (!this.isCreative()) this.inv.damageSelectedTool(1);
        this.ui.refreshHotbar(this.inv);
        this.attackCooldown = 0.28;
        return;
      }
    }

    // Instant break in Creative Mode
    if (this.isCreative() && this.currentHit) {
      this.breakTargetedBlock(this.currentHit);
    }
  }

  private getSymmetryCoords(x: number, y: number, z: number): Array<{ x: number; y: number; z: number }> {
    const out = [{ x, y, z }];
    const ax = 6;
    const az = 6;
    const mx = ax * 2 - x;
    const mz = az * 2 - z;
    if (this.creativeTools.symmetryX && mx !== x) out.push({ x: mx, y, z });
    if (this.creativeTools.symmetryZ && mz !== z) out.push({ x, y, z: mz });
    if (this.creativeTools.symmetryX && this.creativeTools.symmetryZ && mx !== x && mz !== z) out.push({ x: mx, y, z: mz });
    return out;
  }

  private handleRightTap(): void {
    if (!this.world || this.screen !== 'playing' || this.placeCooldown > 0) return;

    // Eat food if holding edible item
    const sel = this.inv.getSelected();
    const def = getItem(sel?.id);
    if (def?.category === 'food' && this.survival.eatItem(def.id)) {
      if (!this.isCreative()) this.inv.consumeSelected(1);
      this.audio.playEat();
      this.hand.triggerBounce();
      this.prog.stats.foodEaten++;
      this.ui.refreshHotbar(this.inv);
      this.placeCooldown = 0.25;
      return;
    }

    // Interact with hit functional block
    if (this.currentHit) {
      const b = getBlock(this.currentHit.blockId);
      if (b.interactable) {
        this.handleInteract();
        this.placeCooldown = 0.25;
        return;
      }

      // Place selected block (with optional Creative Mirror X/Z symmetry)
      if (def?.blockId !== undefined) {
        const pp = this.currentHit.placePos;
        if (!this.player.checkBlockOverlap(pp.x, pp.y, pp.z) || !getBlock(def.blockId).solid) {
          const targets = this.isCreative() ? this.getSymmetryCoords(pp.x, pp.y, pp.z) : [pp];
          const changes: Array<{ x: number; y: number; z: number; prev: number; next: number }> = [];
          for (const t of targets) {
            const prev = this.world.getBlock(t.x, t.y, t.z);
            if (this.world.setBlock(t.x, t.y, t.z, def.blockId)) {
              changes.push({ x: t.x, y: t.y, z: t.z, prev, next: def.blockId });
              this.mp.sendBlockSet(t.x, t.y, t.z, def.blockId);
            }
          }
          if (changes.length > 0) {
            this.creativeTools.pushUndo({ changes });
            this.hand.triggerBounce();
            if (!this.isCreative()) this.inv.consumeSelected(1);
            this.audio.playPlace(getBlock(def.blockId).sound);
            this.particles.burst(pp.x + 0.5, pp.y + 0.5, pp.z + 0.5, getBlock(def.blockId).color, 6, 2.2);
            this.prog.stats.blocksPlaced += changes.length;
            const bonus = this.prog.recordDaily('daily_build', 1);
            if (bonus) { this.profile.totalCoins += bonus; this.ui.toast(`Daily Complete! +${bonus} Coins`); }
            this.prog.refresh();
            this.ui.refreshHotbar(this.inv);
            this.placeCooldown = 0.16;
          }
        }
      }
    }
  }

  private handleInteract(): void {
    if (!this.world) return;
    const eye = this.player.getEyePosition();
    const dir = this.player.getLookDirection();

    // Check nearby NPC first
    const hitNpc = this.entities.findHitEntity(eye, dir, 4.5);
    if (hitNpc && hitNpc.category === 'npc') {
      this.ui.openNpc(hitNpc);
      this.setScreen('npc');
      return;
    }

    if (!this.currentHit) return;
    const p = this.currentHit.blockPos;
    const b = getBlock(this.currentHit.blockId);
    if (b.interactable === 'crafting_table') {
      this.ui.setHasBench(true);
      this.setScreen('crafting');
    } else if (b.interactable === 'chest') {
      this.ui.openChest(this.interactions.getOrCreateChest(p.x, p.y, p.z));
      this.setScreen('chest');
    } else if (b.interactable === 'furnace') {
      this.ui.openFurnace(this.interactions.getOrCreateFurnace(p.x, p.y, p.z));
      this.setScreen('furnace');
    } else if (b.interactable === 'door') {
      const next = b.id === BlockId.DOOR ? BlockId.DOOR_OPEN : BlockId.DOOR;
      this.world.setBlock(p.x, p.y, p.z, next);
      this.audio.playPlace('wood');
    } else if (b.interactable === 'switch') {
      const on = this.interactions.toggleSwitch(this.world, p);
      this.audio.playClick();
      this.ui.toast(on ? 'Power Switch ON — Lamps lit.' : 'Power Switch OFF.');
    } else if (b.interactable === 'lamp') {
      this.world.setBlock(p.x, p.y, p.z, b.id === BlockId.LAMP_OFF ? BlockId.LAMP_ON : BlockId.LAMP_OFF);
      this.audio.playClick();
    } else if (b.interactable === 'bed') {
      this.survival.timeOfDay = 0.22;
      this.survival.health = this.survival.maxHealth;
      this.ui.toast('Rested peacefully until morning! Health restored.');
    }
  }

  private breakTargetedBlock(hit: RaycastHit): void {
    if (!this.world) return;
    const b = getBlock(hit.blockId);
    if (b.hardness < 0) return;

    const prev = hit.blockId;
    if (!this.world.setBlock(hit.blockPos.x, hit.blockPos.y, hit.blockPos.z, BlockId.AIR)) return;
    this.creativeTools.pushUndo({ changes: [{ x: hit.blockPos.x, y: hit.blockPos.y, z: hit.blockPos.z, prev, next: BlockId.AIR }] });
    this.mp.sendBlockSet(hit.blockPos.x, hit.blockPos.y, hit.blockPos.z, BlockId.AIR);

    this.audio.playBreak(b.sound);
    this.particles.burst(hit.blockPos.x + 0.5, hit.blockPos.y + 0.5, hit.blockPos.z + 0.5, b.color, 12, 3.8);

    if (!this.isCreative()) {
      if (b.dropItem) {
        this.inv.addItem(b.dropItem, b.dropCount ?? 1);
      }
      this.inv.damageSelectedTool(1);
      this.survival.addXp(b.category === 'resource' ? 12 : 3);
      this.ui.refreshHotbar(this.inv);
    }
    this.prog.stats.blocksMined++;
    const bonus = this.prog.recordDaily('daily_mine', 1);
    if (bonus) { this.profile.totalCoins += bonus; this.ui.toast(`Daily Complete! +${bonus} Coins`); }
    this.prog.refresh();
  }

  private handleCraft(recipe: RecipeDef): void {
    const ok = craftRecipe(recipe, this.inv, this.isNearCraftingBench());
    if (!ok) {
      this.ui.toast('Missing ingredients or Artisan Bench required.');
      return;
    }
    this.audio.playCraft();
    this.prog.stats.itemsCrafted++;
    this.survival.addXp(10);
    const bonus = this.prog.recordDaily('daily_craft', 1);
    if (bonus) { this.profile.totalCoins += bonus; this.ui.toast(`Daily Complete! +${bonus} Coins`); }
    this.prog.refresh();
    this.ui.toast(`Crafted ${recipe.output.count}× ${getItem(recipe.output.id)?.name ?? recipe.output.id}`);
    this.renderCurrentScreen();
  }

  private handleChestTransfer(chest: ChestData, idx: number, fromPlayer: boolean): void {
    if (fromPlayer) {
      const s = this.inv.hotbar[idx];
      if (!s) return;
      const empty = chest.slots.findIndex((x) => !x);
      if (empty === -1) return;
      chest.slots[empty] = { ...s };
      this.inv.hotbar[idx] = null;
    } else {
      const s = chest.slots[idx];
      if (!s) return;
      const left = this.inv.addItem(s.id, s.count);
      if (left <= 0) chest.slots[idx] = null;
      else s.count = left;
    }
    this.audio.playClick();
    this.renderCurrentScreen();
  }

  private handleFurnaceClick(f: FurnaceData, field: 'input' | 'fuel' | 'output'): void {
    if (field === 'output' && f.output) {
      const left = this.inv.addItem(f.output.id, f.output.count);
      f.output = left > 0 ? { id: f.output.id, count: left } : null;
      this.audio.playCraft();
    } else if (field === 'input' || field === 'fuel') {
      const sel = this.inv.getSelected();
      if (sel) {
        if (!f[field]) {
          f[field] = { ...sel };
          this.inv.hotbar[this.inv.selectedSlot] = null;
        } else if (f[field]!.id === sel.id) {
          const max = getItem(sel.id)?.maxStack ?? 64;
          const move = Math.min(sel.count, max - f[field]!.count);
          f[field]!.count += move;
          sel.count -= move;
          if (sel.count <= 0) this.inv.hotbar[this.inv.selectedSlot] = null;
        }
        this.audio.playClick();
      }
    }
    this.renderCurrentScreen();
  }

  private handleNpcTrade(offerId: string): void {
    const npc = this.entities.entities.find((e) => e.trades?.some((t) => t.id === offerId));
    const offer = npc?.trades?.find((t) => t.id === offerId);
    if (!offer) return;
    if (!this.inv.consumeItem(offer.costItem, offer.costCount)) {
      this.ui.toast('Not enough items for this trade.');
      return;
    }
    this.inv.addItem(offer.giveItem, offer.giveCount);
    this.audio.playCraft();
    this.ui.toast(`Traded for ${offer.giveCount}× ${getItem(offer.giveItem)?.name ?? offer.giveItem}!`);
    this.renderCurrentScreen();
  }

  private handlePlaceBlueprint(bp: BlueprintData): void {
    if (!this.world) return;
    const look = this.player.getLookDirection();
    const ox = Math.floor(this.player.position.x + look.x * 5);
    const oz = Math.floor(this.player.position.z + look.z * 5);
    const oy = this.world.getSurfaceY(ox, oz) + 1;
    const count = this.creativeTools.placeBlueprint(this.world, bp, { x: ox, y: oy, z: oz });
    this.audio.playPlace('stone');
    this.particles.burst(ox + 2, oy + 2, oz + 2, '#45f5c6', 18, 5);
    this.ui.toast(`Placed ${bp.name} (${count} blocks)!`);
    this.resumeFromModal();
  }

  private handleSetSelection(which: 'A' | 'B'): void {
    const p = this.currentHit?.blockPos ?? {
      x: Math.floor(this.player.position.x),
      y: Math.floor(this.player.position.y),
      z: Math.floor(this.player.position.z),
    };
    if (which === 'A') this.creativeTools.posA = { ...p };
    else this.creativeTools.posB = { ...p };
    this.ui.toast(`Corner ${which} set to ${p.x}, ${p.y}, ${p.z}`);
  }

  private handleCopySelection(name: string): void {
    if (!this.world) return;
    const bp = this.creativeTools.copySelection(this.world, name, this.profile.playerName);
    if (!bp) {
      this.ui.toast('Set both Corner A & B first (max 4,096 blocks).');
      return;
    }
    this.saveSystem.addCustomBlueprint(this.profile, bp);
    this.ui.toast(`Saved blueprint "${bp.name}" (${bp.blocks.length} blocks)!`);
    this.renderCurrentScreen();
  }

  private handleUndo(): void {
    if (!this.world) return;
    const n = this.creativeTools.undo(this.world);
    if (n > 0) this.ui.toast(`Undid ${n} block change(s).`);
  }

  private handleRedo(): void {
    if (!this.world) return;
    const n = this.creativeTools.redo(this.world);
    if (n > 0) this.ui.toast(`Redid ${n} block change(s).`);
  }

  private handleClaimQuest(questId: string): void {
    const def = this.prog.claimQuest(questId);
    if (!def) return;
    this.survival.coins += def.rewardCoins;
    this.profile.totalCoins += def.rewardCoins;
    this.survival.addXp(def.rewardXp);
    if (def.rewardItem) this.inv.addItem(def.rewardItem.id, def.rewardItem.count);
    this.saveSystem.saveProfile(this.profile);
    this.audio.playLevelUp();
    this.ui.toast(`Claimed ${def.rewardCoins} Coins & ${def.rewardXp} XP!`);
    this.renderCurrentScreen();
  }

  private handleSummonBoss(): void {
    if (!this.world) return;
    const x = this.player.position.x + Math.cos(this.player.yaw) * 14;
    const z = this.player.position.z + Math.sin(this.player.yaw) * 14;
    const y = this.world.getSurfaceY(x, z) + 1.2;
    this.entities.spawnEnemy('crystal_golem', x, y, z);
    this.ui.toast('WARNING: The Crystal Golem has awakened!');
    this.audio.playHit();
    this.resumeFromModal();
  }

  private toggleCameraMode(): void {
    const next = this.player.cameraMode === 'first' ? 'third' : 'first';
    this.player.setCameraMode(next);
    this.settings.cameraMode = next;
    saveSettings(this.settings);
    this.ui.toast(next === 'third' ? 'Third-person camera' : 'First-person camera');
  }

  private toggleFlyMode(): void {
    if (!this.isCreative()) {
      this.ui.toast('Flying is enabled in Creative Mode.');
      return;
    }
    this.player.isFlying = !this.player.isFlying;
    this.ui.toast(this.player.isFlying ? 'Flight ON (Space up, Shift down)' : 'Flight OFF');
  }

  private applySettings(patch: Partial<GameSettings>): void {
    this.settings = { ...this.settings, ...patch };
    saveSettings(this.settings);
    this.renderEngine.setFov(this.settings.fov);
    this.world?.setAO(this.settings.aoEnabled);
    this.world?.setShadows(this.settings.shadowsEnabled);
    this.particles.enabled = this.settings.particlesEnabled;
    this.player.autoJump = this.settings.autoJump;
    this.input.mouseSensitivity = this.settings.mouseSensitivity;
    this.input.touchSensitivity = this.settings.touchSensitivity;
    this.input.invertY = this.settings.invertY;
    this.audio.masterVolume = this.settings.masterVolume;
    this.audio.sfxVolume = this.settings.sfxVolume;
    this.audio.musicVolume = this.settings.musicVolume;
    this.audio.muted = this.settings.muted;
    this.audio.applyVolumes();
  }

  private handleSkinAction(skinId: string): void {
    const sk = AVATAR_SKINS.find((s) => s.id === skinId);
    if (!sk) return;
    if (!this.profile.unlockedSkins.includes(skinId)) {
      if (this.profile.totalCoins < sk.cost) {
        this.ui.toast(`Need ${sk.cost} Coins to unlock ${sk.name}.`);
        return;
      }
      this.profile.totalCoins -= sk.cost;
      this.profile.unlockedSkins.push(skinId);
      this.ui.toast(`Unlocked ${sk.name}!`);
    }
    this.profile.skinId = skinId;
    this.player.avatar.setSkin(skinId);
    this.hand.setSkin(skinId);
    this.saveSystem.saveProfile(this.profile);
    this.renderCurrentScreen();
  }

  private handleRenamePlayer(name: string): void {
    this.profile.playerName = name.slice(0, 20);
    this.settings.playerName = this.profile.playerName;
    this.saveSystem.saveProfile(this.profile);
    saveSettings(this.settings);
    this.ui.toast('Display name updated.');
    this.renderCurrentScreen();
  }

  private drawMinimap(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    if (!this.world) return;
    ctx.fillStyle = '#0e161f';
    ctx.fillRect(0, 0, w, h);
    const scale = 2; // 1 cell = 2px
    const half = Math.floor(w / (2 * scale));
    const px = Math.floor(this.player.position.x);
    const pz = Math.floor(this.player.position.z);

    for (let dz = -half; dz < half; dz += 2) {
      for (let dx = -half; dx < half; dx += 2) {
        const b = this.world.getBiomeAt(px + dx, pz + dz);
        ctx.fillStyle = b === 'ocean' ? '#247aa3' : b === 'desert' ? '#d4b472' : b === 'snow' ? '#dce8f2' : b === 'mountains' ? '#7b848e' : b === 'forest' ? '#2e7d47' : '#4fa358';
        ctx.fillRect((dx + half) * scale, (dz + half) * scale, scale * 2, scale * 2);
      }
    }

    // Entities
    for (const e of this.entities.entities) {
      const mx = (e.position.x - px + half) * scale;
      const mz = (e.position.z - pz + half) * scale;
      if (mx < 0 || mz < 0 || mx > w || mz > h) continue;
      ctx.fillStyle = e.category === 'npc' ? '#ffd354' : e.category === 'boss' ? '#45f5c6' : e.category === 'enemy' ? '#ef5f54' : '#ffffff';
      ctx.fillRect(mx - 2, mz - 2, 4, 4);
    }

    // Player marker
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  private getInteractLabel(): string {
    if (!this.world) return '';
    const eye = this.player.getEyePosition();
    const dir = this.player.getLookDirection();
    const npc = this.entities.findHitEntity(eye, dir, 4.5);
    if (npc && npc.category === 'npc') return `[F] Talk / Trade with ${npc.name}`;
    if (this.currentHit) {
      const b = getBlock(this.currentHit.blockId);
      if (b.interactable === 'crafting_table') return '[F] Open Artisan Bench';
      if (b.interactable === 'chest') return '[F] Open Storage Chest';
      if (b.interactable === 'furnace') return '[F] Open Stone Furnace';
      if (b.interactable === 'door') return '[F] Toggle Door';
      if (b.interactable === 'switch') return '[F] Toggle Power Switch';
      if (b.interactable === 'lamp') return '[F] Toggle Lamp';
      if (b.interactable === 'bed') return '[F] Sleep Until Morning';
    }
    return '';
  }

  private loop = (now: number): void => {
    this.rafId = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;

    // FPS tracking & adaptive quality
    this.fpsSamples.push(1 / dt);
    if (this.fpsSamples.length > 40) this.fpsSamples.shift();
    this.avgFps = this.fpsSamples.reduce((a, b) => a + b, 0) / this.fpsSamples.length;

    const quality = resolveEffectiveQuality(this.settings, this.avgFps);
    this.qualityCheckAccum += dt;
    if (this.qualityCheckAccum > 1.2) {
      this.qualityCheckAccum = 0;
      this.renderEngine.applyQuality(quality.pixelRatio, quality.shadows, quality.renderDistance);
      this.world?.setShadows(quality.shadows);
      this.particles.enabled = quality.particles;
    }

    // Menu live 3D showcase orbit (elevated golden-morning framing over the Explorer Cottage)
    if (this.screen === 'menu' || this.screen === 'loading') {
      this.hand.update(dt, 0, false, false);
      this.menuOrbitAngle += dt * 0.14;
      const r = 16.5;
      const cx = 6.5 + Math.cos(this.menuOrbitAngle) * r;
      const cz = 6.5 + Math.sin(this.menuOrbitAngle) * r;
      this.renderEngine.camera.position.set(cx, 37 + Math.sin(this.menuOrbitAngle * 2) * 1.2, cz);
      this.renderEngine.camera.lookAt(6.5, 26.5, 6.5);
      this.renderEngine.updateEnvironment(dt, 0.25, 6.5, 27, 6.5, '#cfe9f7');
      this.renderEngine.updateHeldLight({ x: 6.5, y: 28, z: 6.5 }, null, 0);
      this.particles.update(dt);
      this.entities.update(dt, { x: 6, y: 26, z: 6 }, this.renderEngine.camera.position, this.world!, { isNight: false, difficulty: 'peaceful', creative: true, paused: false });
      this.renderEngine.render();
      return;
    }

    if (!this.world) return;

    this.placeCooldown = Math.max(0, this.placeCooldown - dt);
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);

    const activePlay = this.screen === 'playing' && !this.pausedByAd;
    let isMiningNow = false;
    if (activePlay) {
      const moveInput = this.input.sampleMoveInput();
      this.player.update(dt, moveInput, this.world, this.survival.stamina / this.survival.maxStamina, this.isCreative());
      this.player.syncCamera(this.renderEngine.camera, this.world);

      // Update chunk streaming dynamically
      this.world.updateStreaming(this.player.position.x, this.player.position.z, quality.renderDistance, 2);

      // Biome discovery
      const biome = this.world.getBiomeAt(this.player.position.x, this.player.position.z);
      this.prog.discoverBiome(biome);

      // Raycast targeted block
      this.currentHit = this.world.raycast(this.player.getEyePosition(), this.player.getLookDirection(), 6.5);

      // Continuous mining hold
      isMiningNow = (this.input.mouseDownLeft || this.input.touchMine) && !this.isCreative();
      if (isMiningNow && this.currentHit) {
        const key = `${this.currentHit.blockPos.x},${this.currentHit.blockPos.y},${this.currentHit.blockPos.z}`;
        if (key !== this.miningKey) {
          this.miningKey = key;
          this.miningProgress = 0;
        }
        const b = getBlock(this.currentHit.blockId);
        if (b.hardness >= 0) {
          const held = getItem(this.inv.getSelected()?.id);
          const speedMult = held && held.toolKind === b.preferredTool ? (held.miningSpeed ?? 1.5) : 1.0;
          const dur = Math.max(0.12, b.hardness / speedMult);
          this.miningProgress += dt / dur;
          if (Math.random() < dt * 7) this.audio.playMineHit(b.sound);
          if (this.miningProgress >= 1) {
            this.breakTargetedBlock(this.currentHit);
            this.miningProgress = 0;
            this.miningKey = '';
          }
        }
      } else {
        this.miningProgress = 0;
        this.miningKey = '';
      }

      if (this.input.touchPlace && this.placeCooldown <= 0) {
        this.handleRightTap();
      }

      this.renderEngine.setTargetHighlight(this.currentHit?.blockPos ?? null, this.miningProgress);

      // Update first-person held item viewmodel & dynamic torch/crystal light
      const selId = this.inv.getSelected()?.id ?? null;
      this.hand.setHeldItem(selId);
      const speedHoriz = Math.hypot(this.player.velocity.x, this.player.velocity.z);
      this.hand.update(dt, speedHoriz, isMiningNow, this.player.cameraMode === 'first');

      if (selId === 'torch' || selId === 'lamp_off' || selId === 'lamp_on') {
        this.renderEngine.updateHeldLight(this.player.getEyePosition(), '#ffba52', 1.85);
      } else if (selId === 'crystal_block' || selId === 'star_crystal') {
        this.renderEngine.updateHeldLight(this.player.getEyePosition(), '#45f5c6', 1.6);
      } else {
        this.renderEngine.updateHeldLight(this.player.position, null, 0);
      }

      // Survival, Furnaces, Multiplayer, Autosave
      this.survival.update(dt, {
        creative: this.isCreative(),
        difficulty: this.activeWorldSettings.difficulty,
        dayCycleEnabled: this.activeWorldSettings.dayCycleEnabled,
        weatherEnabled: this.activeWorldSettings.weatherEnabled,
        sprinting: this.player.sprinting,
        headInWater: this.player.headInWater,
        biomeWeatherKind: BIOMES[biome].weatherKind,
      });
      this.interactions.updateFurnaces(dt);
      this.mp.sendMove(dt, this.player.position, this.player.yaw);

      if (this.activeMeta) this.activeMeta.playTimeSeconds += dt;
      this.profile.totalPlayTimeSeconds += dt;
      this.autosaveAccum += dt;
      if (this.autosaveAccum >= 30) {
        this.autosaveAccum = 0;
        void this.saveActiveWorld(false);
        this.saveSystem.saveProfile(this.profile);
      }
    } else {
      this.hand.update(dt, 0, false, false);
    }

    const curBiome = this.world.getBiomeAt(this.player.position.x, this.player.position.z);
    this.renderEngine.updateEnvironment(
      dt,
      this.survival.timeOfDay,
      this.player.position.x,
      this.player.position.y,
      this.player.position.z,
      BIOMES[curBiome].fogTint
    );
    this.entities.update(dt, this.player.position, this.renderEngine.camera.position, this.world, {
      isNight: this.survival.isNight(),
      difficulty: this.activeWorldSettings.difficulty,
      creative: this.isCreative(),
      paused: !activePlay,
    });
    this.mp.update(dt);
    this.particles.update(dt);
    this.renderEngine.render();

    if (activePlay) {
      this.pushHudSnapshot();
    }
  };

  dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.input.dispose();
    this.hand.dispose();
    this.world?.dispose();
    this.entities.dispose();
    this.mp.dispose();
    this.particles.dispose();
    this.audio.dispose();
    this.renderEngine.dispose();
  }
}
