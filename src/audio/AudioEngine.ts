import type { SoundMaterial } from '../world/BlockRegistry';

/**
 * Original procedural Web Audio API sound engine.
 * Synthesizes footsteps, mining, building, splashes, UI chimes, combat hits, ambient wind, and music.
 * Zero external copyrighted audio files.
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private noteStep = 0;
  private rainSource: AudioBufferSourceNode | null = null;
  private rainGain: GainNode | null = null;
  private rainActive = false;

  masterVolume = 0.75;
  sfxVolume = 0.85;
  musicVolume = 0.35;
  muted = false;
  private sdkMuted = false;

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyVolumes();
      this.startAmbientMusic();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
  }

  setSdkMuted(muted: boolean): void {
    this.sdkMuted = muted;
    this.applyVolumes();
  }

  applyVolumes(): void {
    if (!this.masterGain || !this.sfxGain || !this.musicGain || !this.ctx) return;
    const effective = this.muted || this.sdkMuted ? 0 : this.masterVolume;
    this.masterGain.gain.setTargetAtTime(effective, this.ctx.currentTime, 0.03);
    this.sfxGain.gain.setTargetAtTime(this.sfxVolume, this.ctx.currentTime, 0.03);
    this.musicGain.gain.setTargetAtTime(this.musicVolume * 0.22, this.ctx.currentTime, 0.08);
    if (this.rainGain) {
      this.rainGain.gain.setTargetAtTime(this.rainActive && !this.muted && !this.sdkMuted ? 0.085 : 0, this.ctx.currentTime, 0.15);
    }
  }

  private playTone(freq: number, endFreq: number, duration: number, type: OscillatorType, gain = 0.14): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.sdkMuted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t + duration);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + duration + 0.01);
  }

  private playNoise(duration: number, filterFreq: number, gain = 0.1): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.sdkMuted) return;
    const sampleCount = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) data[i] = Math.random() * 2 - 1;

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.2;

    const g = this.ctx.createGain();
    const t = this.ctx.currentTime;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(t);
  }

  playStep(mat: SoundMaterial, inWater = false): void {
    if (inWater) {
      this.playNoise(0.11, 680, 0.09);
      return;
    }
    const freqMap: Record<SoundMaterial, number> = {
      grass: 520, dirt: 420, stone: 1100, wood: 640, sand: 1400, snow: 1650, glass: 2100, metal: 1450, water: 620, leaves: 980, crystal: 1850,
    };
    this.playNoise(0.06, freqMap[mat] ?? 650, 0.065);
  }

  playBreak(mat: SoundMaterial): void {
    if (mat === 'crystal' || mat === 'glass') {
      this.playTone(980, 1480, 0.14, 'triangle', 0.14);
      this.playNoise(0.14, 2400, 0.12);
    } else if (mat === 'wood') {
      this.playTone(210, 110, 0.11, 'square', 0.08);
      this.playNoise(0.1, 700, 0.12);
    } else {
      this.playTone(170, 72, 0.12, 'triangle', 0.12);
      this.playNoise(0.12, 950, 0.12);
    }
  }

  playMineHit(mat: SoundMaterial): void {
    this.playNoise(0.045, mat === 'stone' || mat === 'metal' ? 1400 : 700, 0.06);
  }

  playPlace(mat: SoundMaterial): void {
    const f = mat === 'stone' ? 320 : mat === 'wood' ? 240 : mat === 'crystal' ? 760 : 280;
    this.playTone(f, f * 1.25, 0.08, 'triangle', 0.11);
  }

  playSplash(): void {
    this.playNoise(0.26, 620, 0.18);
    this.playTone(300, 140, 0.18, 'sine', 0.08);
  }

  playCraft(): void {
    this.playTone(440, 660, 0.11, 'triangle', 0.12);
    setTimeout(() => this.playTone(660, 880, 0.16, 'sine', 0.11), 85);
  }

  playEat(): void {
    this.playNoise(0.08, 950, 0.1);
    setTimeout(() => this.playNoise(0.08, 1080, 0.09), 110);
  }

  playHit(): void {
    this.playTone(220, 95, 0.12, 'sawtooth', 0.11);
  }

  playPlayerHurt(): void {
    this.playTone(160, 65, 0.22, 'sawtooth', 0.14);
  }

  playClick(): void {
    this.playTone(580, 720, 0.05, 'sine', 0.08);
  }

  playLevelUp(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => setTimeout(() => this.playTone(n, n * 1.02, 0.22, 'triangle', 0.12), i * 95));
  }

  playQuestDone(): void {
    this.playTone(587.33, 587.33, 0.14, 'triangle', 0.12);
    setTimeout(() => this.playTone(880, 880, 0.28, 'sine', 0.13), 120);
  }

  setRainAmbience(active: boolean): void {
    this.rainActive = active;
    if (!this.ctx || !this.sfxGain) return;
    if (active && !this.rainSource) {
      const len = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * 0.45;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1250;
      const gain = this.ctx.createGain();
      gain.gain.value = 0;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      src.start();
      this.rainSource = src;
      this.rainGain = gain;
    }
    if (this.rainGain) {
      const target = active && !this.muted && !this.sdkMuted ? 0.085 : 0;
      this.rainGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.4);
    }
  }

  playAnimalCall(kind: string): void {
    if (kind === 'cow' || kind === 'horse') {
      this.playTone(135, 108, 0.36, 'sawtooth', 0.055);
    } else if (kind === 'chicken') {
      this.playTone(620, 780, 0.09, 'triangle', 0.05);
    } else {
      this.playTone(320, 260, 0.16, 'triangle', 0.05);
    }
  }

  playEnemyGrowl(): void {
    this.playTone(120, 62, 0.28, 'sawtooth', 0.075);
  }

  private startAmbientMusic(): void {
    if (this.musicTimer !== null) return;
    // Gentle pentatonic ambient chimes (original cozy sandbox vibe)
    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
    const pattern = [0, 2, 4, 3, 5, 4, 2, 1, 0, 3, 4, 7, 5, 3, 2, 0];
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.ctx.state !== 'running' || this.muted || this.sdkMuted || this.musicVolume <= 0.01) return;
      if (Math.random() < 0.25) return; // natural breathing space
      const freq = scale[pattern[this.noteStep % pattern.length]];
      this.noteStep++;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.28, t + 0.18);
      g.gain.exponentialRampToValueAtTime(0.0005, t + 2.6);
      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(t);
      osc.stop(t + 2.7);
    }, 1850);
  }

  dispose(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    try { this.rainSource?.stop(); } catch { /* ignore */ }
    this.rainSource = null;
    this.rainGain = null;
    void this.ctx?.close().catch(() => undefined);
    this.ctx = null;
  }
}
