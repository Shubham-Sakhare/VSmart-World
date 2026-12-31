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
      if (this.muted || this.adMuted || this.hiddenMuted) return;
      this.ensureCtx();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
      gain.gain.setValueAtTime(gainVal, now);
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

    ambientTimer: null,
    ambientStep: 0,
    startAmbient() {
      if (this.ambientTimer) return;
      const notes = [261.6, 329.6, 392.0, 523.3, 392.0, 329.6];
      this.ambientTimer = setInterval(() => {
        if (this.muted || this.adMuted || this.hiddenMuted) return;
        const f = notes[this.ambientStep % notes.length];
        this.ambientStep++;
        this.tone(f, f * 1.005, 0.45, "sine", 0.025);
      }, 650);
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
