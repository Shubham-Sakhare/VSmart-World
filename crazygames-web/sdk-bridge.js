/**
 * CrazyGames SDK v3 Bridge
 * - Handles safe initialization (falls back cleanly when run outside CrazyGames)
 * - Strictly pairs gameplayStart() / gameplayStop()
 * - Handles midgame & rewarded ads with automatic pause + audio mute
 * - Persists player save data via SDK.data with localStorage fallback
 */
(function (global) {
  const CG = {
    initialized: false,
    sdkAvailable: false,
    gameplayActive: false,
    lastMidgameAt: 0,
    onPauseForAd: null,
    onResumeAfterAd: null,

    async init() {
      if (this.initialized) return;
      this.initialized = true;
      try {
        if (global.CrazyGames && global.CrazyGames.SDK) {
          await global.CrazyGames.SDK.init();
          const env = global.CrazyGames.SDK.environment;
          this.sdkAvailable = env === "crazygames" || env === "local";
          if (this.sdkAvailable) {
            global.CrazyGames.SDK.game.loadingStart();
          }
        }
      } catch (_) {
        this.sdkAvailable = false;
      }
    },

    getDeviceType() {
      try {
        if (this.sdkAvailable && global.CrazyGames.SDK.user?.systemInfo?.device?.type) {
          return global.CrazyGames.SDK.user.systemInfo.device.type; // "desktop" | "mobile" | "tablet"
        }
      } catch (_) {}
      return "desktop";
    },

    async getUsername() {
      try {
        if (this.sdkAvailable && global.CrazyGames.SDK.user?.isUserAccountAvailable) {
          const user = await global.CrazyGames.SDK.user.getUser();
          if (user && user.username) return user.username;
        }
      } catch (_) {}
      return null;
    },

    listenSettings(onMuteChanged) {
      try {
        if (this.sdkAvailable && global.CrazyGames.SDK.game?.addSettingsChangeListener) {
          global.CrazyGames.SDK.game.addSettingsChangeListener((settings) => {
            if (typeof settings?.muteAudio === "boolean" && typeof onMuteChanged === "function") {
              onMuteChanged(settings.muteAudio);
            }
          });
        }
      } catch (_) {}
    },

    loadingStop() {
      try {
        if (this.sdkAvailable) {
          global.CrazyGames.SDK.game.loadingStop();
        }
      } catch (_) {}
    },

    gameplayStart() {
      if (this.gameplayActive) return;
      this.gameplayActive = true;
      try {
        if (this.sdkAvailable) {
          global.CrazyGames.SDK.game.gameplayStart();
        }
      } catch (_) {}
    },

    gameplayStop() {
      if (!this.gameplayActive) return;
      this.gameplayActive = false;
      try {
        if (this.sdkAvailable) {
          global.CrazyGames.SDK.game.gameplayStop();
        }
      } catch (_) {}
    },

    happytime() {
      try {
        if (this.sdkAvailable) {
          global.CrazyGames.SDK.game.happytime();
        }
      } catch (_) {}
    },

    requestRewardedAd(onReward, onFailed) {
      if (!this.sdkAvailable) {
        // Local test mode fallback
        if (typeof onReward === "function") onReward();
        return;
      }
      const wasGameplay = this.gameplayActive;
      this.gameplayStop();
      if (typeof this.onPauseForAd === "function") this.onPauseForAd();

      try {
        global.CrazyGames.SDK.ad.requestAd("rewarded", {
          adStarted: () => {
            if (typeof this.onPauseForAd === "function") this.onPauseForAd();
          },
          adFinished: () => {
            if (typeof this.onResumeAfterAd === "function") this.onResumeAfterAd();
            if (wasGameplay) this.gameplayStart();
            if (typeof onReward === "function") onReward();
          },
          adError: () => {
            if (typeof this.onResumeAfterAd === "function") this.onResumeAfterAd();
            if (wasGameplay) this.gameplayStart();
            if (typeof onFailed === "function") onFailed();
          },
        });
      } catch (_) {
        if (typeof this.onResumeAfterAd === "function") this.onResumeAfterAd();
        if (wasGameplay) this.gameplayStart();
        if (typeof onFailed === "function") onFailed();
      }
    },

    requestMidgameAd(onComplete) {
      const now = Date.now();
      // Respect CrazyGames QA: avoid back-to-back midgame ads (90s cooldown)
      if (!this.sdkAvailable || now - this.lastMidgameAt < 90000) {
        if (typeof onComplete === "function") onComplete();
        return;
      }
      this.lastMidgameAt = now;
      const wasGameplay = this.gameplayActive;
      this.gameplayStop();
      if (typeof this.onPauseForAd === "function") this.onPauseForAd();

      try {
        global.CrazyGames.SDK.ad.requestAd("midgame", {
          adStarted: () => {
            if (typeof this.onPauseForAd === "function") this.onPauseForAd();
          },
          adFinished: () => {
            if (typeof this.onResumeAfterAd === "function") this.onResumeAfterAd();
            if (wasGameplay) this.gameplayStart();
            if (typeof onComplete === "function") onComplete();
          },
          adError: () => {
            if (typeof this.onResumeAfterAd === "function") this.onResumeAfterAd();
            if (wasGameplay) this.gameplayStart();
            if (typeof onComplete === "function") onComplete();
          },
        });
      } catch (_) {
        if (typeof this.onResumeAfterAd === "function") this.onResumeAfterAd();
        if (wasGameplay) this.gameplayStart();
        if (typeof onComplete === "function") onComplete();
      }
    },

    requestBanner(containerId) {
      try {
        if (this.sdkAvailable && global.CrazyGames.SDK.banner) {
          global.CrazyGames.SDK.banner.requestResponsiveBanner(containerId);
        }
      } catch (_) {}
    },

    clearBanners() {
      try {
        if (this.sdkAvailable && global.CrazyGames.SDK.banner) {
          global.CrazyGames.SDK.banner.clearAllBanners();
        }
      } catch (_) {}
    },

    saveData(key, value) {
      const str = JSON.stringify(value);
      try {
        localStorage.setItem("vsmart_" + key, str);
      } catch (_) {}
      try {
        if (this.sdkAvailable && global.CrazyGames.SDK.data) {
          global.CrazyGames.SDK.data.setItem(key, str);
        }
      } catch (_) {}
    },

    loadData(key, fallback) {
      try {
        if (this.sdkAvailable && global.CrazyGames.SDK.data) {
          const raw = global.CrazyGames.SDK.data.getItem(key);
          if (raw) return JSON.parse(raw);
        }
      } catch (_) {}
      try {
        const local = localStorage.getItem("vsmart_" + key);
        if (local) return JSON.parse(local);
      } catch (_) {}
      return fallback;
    },
  };

  global.VsmartCG = CG;
})(window);
