/**
 * Defensive CrazyGames HTML5 SDK v3 bridge.
 * Works seamlessly on CrazyGames, localhost QA preview, and standalone/offline browsers.
 */
interface CGSDK {
  environment?: 'crazygames' | 'local' | 'disabled';
  init: () => Promise<void>;
  game?: {
    loadingStart?: () => void;
    loadingStop?: () => void;
    gameplayStart?: () => void;
    gameplayStop?: () => void;
    happytime?: () => void;
    settings?: {
      muteAudio?: boolean;
      disableChat?: boolean;
    };
    addSettingsChangeListener?: (cb: (settings: { muteAudio?: boolean }) => void) => void;
    getInviteParam?: (key: string) => string | null;
  };
  ad?: {
    requestAd?: (
      type: 'midgame' | 'rewarded',
      callbacks: {
        adStarted?: () => void;
        adFinished?: () => void;
        adError?: (error: unknown) => void;
      }
    ) => void;
  };
  data?: {
    getItem?: (key: string) => string | null;
    setItem?: (key: string, value: string) => void;
  };
  user?: {
    isUserAccountAvailable?: boolean;
    getUser?: () => Promise<{ username?: string } | null>;
  };
}

declare global {
  interface Window {
    CrazyGames?: { SDK?: CGSDK };
  }
}

export class CrazyGamesBridge {
  private initialized = false;
  private gameplayActive = false;
  private adPlaying = false;
  environment: 'crazygames' | 'local' | 'disabled' | 'standalone' = 'standalone';

  onMuteChange?: (muted: boolean) => void;
  onPauseForAd?: (paused: boolean) => void;

  async init(): Promise<void> {
    try {
      const sdk = window.CrazyGames?.SDK;
      if (!sdk || typeof sdk.init !== 'function') {
        this.environment = 'standalone';
        return;
      }
      await sdk.init();
      this.initialized = true;
      this.environment = sdk.environment ?? 'local';
      if (sdk.game?.settings?.muteAudio) {
        this.onMuteChange?.(true);
      }
      sdk.game?.addSettingsChangeListener?.((s) => {
        if (typeof s.muteAudio === 'boolean') this.onMuteChange?.(s.muteAudio);
      });
    } catch (err) {
      console.warn('[CrazyGamesSDK] Fallback to standalone mode:', err);
      this.environment = 'standalone';
    }
  }

  loadingStart(): void {
    try { window.CrazyGames?.SDK?.game?.loadingStart?.(); } catch { /* ignore */ }
  }

  loadingStop(): void {
    try { window.CrazyGames?.SDK?.game?.loadingStop?.(); } catch { /* ignore */ }
  }

  gameplayStart(): void {
    if (!this.initialized || this.gameplayActive) return;
    this.gameplayActive = true;
    try { window.CrazyGames?.SDK?.game?.gameplayStart?.(); } catch { /* ignore */ }
  }

  gameplayStop(): void {
    if (!this.initialized || !this.gameplayActive) return;
    this.gameplayActive = false;
    try { window.CrazyGames?.SDK?.game?.gameplayStop?.(); } catch { /* ignore */ }
  }

  happytime(): void {
    if (!this.initialized) return;
    try { window.CrazyGames?.SDK?.game?.happytime?.(); } catch { /* ignore */ }
  }

  getInviteRoomCode(): string | null {
    try {
      const fromUrl = new URLSearchParams(window.location.search).get('room');
      if (fromUrl) return fromUrl.toUpperCase();
      return window.CrazyGames?.SDK?.game?.getInviteParam?.('room') ?? null;
    } catch {
      return null;
    }
  }

  async getUsername(): Promise<string | null> {
    if (!this.initialized) return null;
    try {
      const user = await window.CrazyGames?.SDK?.user?.getUser?.();
      return user?.username ?? null;
    } catch {
      return null;
    }
  }

  readonly adsEnabled: boolean = String(import.meta.env?.VITE_CG_ADS_ENABLED ?? 'true').toLowerCase() !== 'false';

  requestAd(type: 'midgame' | 'rewarded', onDone: (rewarded: boolean) => void): void {
    const sdk = window.CrazyGames?.SDK;
    if (!this.adsEnabled || !this.initialized || this.environment === 'disabled' || !sdk?.ad?.requestAd || this.adPlaying) {
      onDone(type === 'rewarded' ? false : true);
      return;
    }
    this.adPlaying = true;
    this.gameplayStop();
    this.onPauseForAd?.(true);
    this.onMuteChange?.(true);

    try {
      sdk.ad.requestAd(type, {
        adStarted: () => {
          this.onPauseForAd?.(true);
          this.onMuteChange?.(true);
        },
        adFinished: () => {
          this.adPlaying = false;
          this.onPauseForAd?.(false);
          this.onMuteChange?.(Boolean(sdk.game?.settings?.muteAudio));
          onDone(true);
        },
        adError: (err) => {
          console.info('[CrazyGamesSDK] Ad error/unavailable:', err);
          this.adPlaying = false;
          this.onPauseForAd?.(false);
          this.onMuteChange?.(Boolean(sdk.game?.settings?.muteAudio));
          onDone(false);
        },
      });
    } catch {
      this.adPlaying = false;
      this.onPauseForAd?.(false);
      this.onMuteChange?.(false);
      onDone(false);
    }
  }

  isInitialized(): boolean {
    return this.initialized;
  }
}
