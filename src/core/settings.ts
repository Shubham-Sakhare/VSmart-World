import type { GameSettings } from './types';

const STORAGE_KEY = 'vsmart_world_settings_v1';

export function detectIsMobile(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const narrow = window.innerWidth <= 900;
  return coarse || ('ontouchstart' in window && narrow);
}

export function getDefaultSettings(): GameSettings {
  const mobile = detectIsMobile();
  return {
    renderDistance: mobile ? 3 : 5,
    quality: 'auto',
    fov: mobile ? 74 : 70,
    mouseSensitivity: 1.0,
    touchSensitivity: 1.2,
    invertY: false,
    masterVolume: 0.75,
    sfxVolume: 0.85,
    musicVolume: 0.35,
    muted: false,
    showFps: false,
    showCoordinates: true,
    shadowsEnabled: !mobile,
    particlesEnabled: true,
    aoEnabled: true,
    autoJump: mobile,
    controlScheme: 'auto',
    cameraMode: 'first',
    playerName: `Explorer${Math.floor(100 + Math.random() * 900)}`,
    skinId: 'ranger',
  };
}

export function loadSettings(): GameSettings {
  const defaults = getDefaultSettings();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      ...defaults,
      ...parsed,
      renderDistance: clamp(Number(parsed.renderDistance ?? defaults.renderDistance), 2, 7),
      fov: clamp(Number(parsed.fov ?? defaults.fov), 55, 95),
      mouseSensitivity: clamp(Number(parsed.mouseSensitivity ?? defaults.mouseSensitivity), 0.2, 3.0),
      touchSensitivity: clamp(Number(parsed.touchSensitivity ?? defaults.touchSensitivity), 0.2, 3.0),
      masterVolume: clamp(Number(parsed.masterVolume ?? defaults.masterVolume), 0, 1),
      sfxVolume: clamp(Number(parsed.sfxVolume ?? defaults.sfxVolume), 0, 1),
      musicVolume: clamp(Number(parsed.musicVolume ?? defaults.musicVolume), 0, 1),
    };
  } catch {
    return defaults;
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch (err) {
    console.warn('[Settings] Failed to persist settings:', err);
  }
}

export function resolveEffectiveQuality(
  settings: GameSettings,
  avgFps: number
): { renderDistance: number; shadows: boolean; particles: boolean; pixelRatio: number } {
  const mobile = detectIsMobile();
  const q = settings.quality;
  if (q === 'low') {
    return { renderDistance: Math.min(settings.renderDistance, 3), shadows: false, particles: false, pixelRatio: 1 };
  }
  if (q === 'medium') {
    return {
      renderDistance: Math.min(settings.renderDistance, 4),
      shadows: settings.shadowsEnabled && !mobile,
      particles: settings.particlesEnabled,
      pixelRatio: Math.min(window.devicePixelRatio || 1, 1.5),
    };
  }
  if (q === 'high') {
    return {
      renderDistance: settings.renderDistance,
      shadows: settings.shadowsEnabled,
      particles: settings.particlesEnabled,
      pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
    };
  }
  // Auto adaptive quality
  if (avgFps > 0 && avgFps < 28) {
    return { renderDistance: 2, shadows: false, particles: false, pixelRatio: 1 };
  }
  if (avgFps > 0 && avgFps < 42) {
    return {
      renderDistance: Math.max(2, settings.renderDistance - 1),
      shadows: false,
      particles: settings.particlesEnabled,
      pixelRatio: Math.min(window.devicePixelRatio || 1, 1.25),
    };
  }
  return {
    renderDistance: settings.renderDistance,
    shadows: settings.shadowsEnabled && !mobile,
    particles: settings.particlesEnabled,
    pixelRatio: Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2),
  };
}

function clamp(v: number, min: number, max: number): number {
  return Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : min;
}
