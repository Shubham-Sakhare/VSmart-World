/**
 * Lightweight Web Audio API Synthesizer for Vsmart World
 * Zero external audio files = instant CrazyGames load & automatic ad muting.
 */
(function (global) {
  const AudioSys = {
    ctx: null,
    muted: false,
    adMuted: false,
    hiddenMuted: false,
    volume: 1.0,

    setVolume(v) {
      this.volume = Math.max(0, Math.min(1, Number(v) || 0));
    },

    ensureCtx() {
      if (!this.ctx) {
        const AC = global.AudioContext || global.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && (this.ctx.state === "suspended" || this.ctx.state === "interrupted")) {
        this.ctx.resume().catch(() => {});
      }
    },

    setAdMuted(flag) {
      this.adMuted = !!flag;
    },

    setHiddenMuted(flag) {
      this.hiddenMuted = !!flag;
    },

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    },

    tone(freq, endFreq, dur, type = "sine", gainVal = 0.14) {
      if (this.muted || this.adMuted || this.hiddenMuted || this.volume <= 0.01) return;
      this.ensureCtx();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
      gain.gain.setValueAtTime(gainVal * this.volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur);
    },

    playJump() { this.tone(240, 480, 0.12, "sine", 0.12); },
    playFootstep() { this.tone(110, 70, 0.045, "triangle", 0.04); },
    playPlace() { this.tone(320, 420, 0.08, "triangle", 0.12); },
    playBreak() { this.tone(180, 85, 0.11, "sawtooth", 0.10); },
    playBlaster() { this.tone(760, 220, 0.11, "square", 0.08); },
    playPop() { this.tone(360, 720, 0.14, "triangle", 0.14); },
    playStar() {
      this.tone(523, 659, 0.10, "sine", 0.14);
      setTimeout(() => this.tone(659, 880, 0.14, "sine", 0.14), 70);
    },
    playError() { this.tone(200, 120, 0.18, "sawtooth", 0.11); },
    playDash() { this.tone(320, 680, 0.14, "sine", 0.11); },
    playEat() {
      this.tone(420, 560, 0.07, "triangle", 0.12);
      setTimeout(() => this.tone(580, 880, 0.11, "sine", 0.14), 60);
    },
    playRainDrop() { this.tone(900 + Math.random() * 500, 450, 0.035, "sine", 0.015); },
    playEnginePulse() { this.tone(65, 58, 0.09, "sawtooth", 0.025); },

    ambientTimer: null,
    ambientStep: 0,
    startAmbient() {
      if (this.ambientTimer) return;
      // Richer 16-step Tropical Jungle Marimba + Harmony + Bassline
      const melody = [
        523.25, 659.25, 783.99, 659.25, 880.00, 783.99, 659.25, 587.33,
        523.25, 587.33, 659.25, 783.99, 880.00, 987.77, 783.99, 659.25
      ];
      const harmony = [
        0, 392.00, 0, 523.25, 0, 440.00, 0, 392.00,
        0, 392.00, 0, 523.25, 0, 493.88, 0, 392.00
      ];
      const bass = [
        130.81, 0, 196.00, 0, 146.83, 0, 196.00, 0,
        164.81, 0, 196.00, 0, 146.83, 0, 130.81, 0
      ];
      this.ambientTimer = setInterval(() => {
        if (this.muted || this.adMuted || this.hiddenMuted) return;
        const idx = this.ambientStep % melody.length;
        this.ambientStep++;
        const m = melody[idx];
        const h = harmony[idx];
        const b = bass[idx];
        this.tone(m, m * 1.003, 0.22, "triangle", 0.030);
        if (h > 0) this.tone(h, h * 0.998, 0.26, "sine", 0.018);
        if (b > 0) this.tone(b, b * 0.99, 0.32, "sine", 0.042);
      }, 310);
    },
    stopAmbient() {
      if (this.ambientTimer) {
        clearInterval(this.ambientTimer);
        this.ambientTimer = null;
      }
    },
  };

  // iOS WebKit requires AudioContext.resume() inside a direct user gesture
  const resumeOnGesture = () => {
    if (AudioSys.ctx && (AudioSys.ctx.state === "suspended" || AudioSys.ctx.state === "interrupted")) {
      AudioSys.ctx.resume().catch(() => {});
    }
  };
  global.addEventListener("touchend", resumeOnGesture, { passive: true });
  global.addEventListener("click", resumeOnGesture, { passive: true });

  global.VsmartAudio = AudioSys;
})(window);
