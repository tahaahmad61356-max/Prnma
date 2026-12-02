import { GameSettings } from './types';

export class HorrorAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private ambientStarted = false;
  private noiseBuffer: AudioBuffer | null = null;
  private chaseOsc: OscillatorNode | null = null;
  private chaseGain: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private lastHeartbeat = 0;
  private lastFootstep = 0;
  private settings: GameSettings;

  constructor(settings: GameSettings) {
    this.settings = settings;
  }

  public updateSettings(settings: GameSettings): void {
    this.settings = settings;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(settings.masterVolume, this.ctx.currentTime, 0.05);
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(settings.sfxVolume, this.ctx.currentTime, 0.05);
    }
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(settings.musicVolume, this.ctx.currentTime, 0.05);
    }
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();

      this.masterGain.gain.value = this.settings.masterVolume;
      this.sfxGain.gain.value = this.settings.sfxVolume;
      this.musicGain.gain.value = this.settings.musicVolume;

      this.sfxGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this.createNoiseBuffer(2.0);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.ambientStarted) {
      this.startAmbientLoop();
    }
  }

  private createNoiseBuffer(seconds: number): AudioBuffer {
    const ctx = this.ctx!;
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private startAmbientLoop(): void {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    this.ambientStarted = true;

    // Sub-bass dread drone
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    this.droneGain = this.ctx.createGain();

    osc1.type = 'sawtooth';
    osc1.frequency.value = 46;
    osc2.type = 'triangle';
    osc2.frequency.value = 69.3; // dissonant fifth/minor feel

    filter.type = 'lowpass';
    filter.frequency.value = 140;
    this.droneGain.gain.value = 0.14;

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(this.droneGain);
    this.droneGain.connect(this.musicGain);

    osc1.start();
    osc2.start();

    // Wind / Rain hiss loop
    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = this.noiseBuffer;
    windSrc.loop = true;
    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 480;
    windFilter.Q.value = 1.6;
    const windGain = this.ctx.createGain();
    windGain.gain.value = 0.07;

    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(this.musicGain);
    windSrc.start();

    // Adaptive Chase tension layer
    this.chaseOsc = this.ctx.createOscillator();
    this.chaseGain = this.ctx.createGain();
    const chaseFilter = this.ctx.createBiquadFilter();
    this.chaseOsc.type = 'sawtooth';
    this.chaseOsc.frequency.value = 92;
    chaseFilter.type = 'bandpass';
    chaseFilter.frequency.value = 320;
    this.chaseGain.gain.value = 0;

    this.chaseOsc.connect(chaseFilter);
    chaseFilter.connect(this.chaseGain);
    this.chaseGain.connect(this.musicGain);
    this.chaseOsc.start();
  }

  public updateHorrorTension(danger01: number, nowSec: number): void {
    if (!this.ctx || !this.chaseGain) return;
    const clamped = Math.max(0, Math.min(1, danger01));
    this.chaseGain.gain.setTargetAtTime(clamped * 0.18, this.ctx.currentTime, 0.2);

    if (clamped > 0.25) {
      const interval = 0.95 - clamped * 0.52;
      if (nowSec - this.lastHeartbeat >= interval) {
        this.lastHeartbeat = nowSec;
        this.playHeartbeat(0.18 + clamped * 0.35);
      }
    }
  }

  private playHeartbeat(volume: number): void {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    [0, 0.16].forEach((offset, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 64 : 52, t + offset);
      osc.frequency.exponentialRampToValueAtTime(28, t + offset + 0.12);
      g.gain.setValueAtTime(volume * (idx === 0 ? 1 : 0.72), t + offset);
      g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.15);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t + offset);
      osc.stop(t + offset + 0.16);
    });
  }

  public playFootstep(nowSec: number, running: boolean, surface: 'wood' | 'stone' | 'mud' = 'stone'): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const interval = running ? 0.32 : 0.5;
    if (nowSec - this.lastFootstep < interval) return;
    this.lastFootstep = nowSec;

    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = surface === 'wood' ? 280 : surface === 'mud' ? 420 : 620;
    filter.Q.value = 1.8;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(running ? 0.18 : 0.1, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(t, Math.random() * 1.2, 0.12);
  }

  public playGunshot(isShotgun: boolean): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;

    // Punchy low thump
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isShotgun ? 150 : 210, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + (isShotgun ? 0.25 : 0.16));
    oscGain.gain.setValueAtTime(isShotgun ? 0.85 : 0.65, t);
    oscGain.gain.exponentialRampToValueAtTime(0.001, t + (isShotgun ? 0.28 : 0.18));
    osc.connect(oscGain);
    oscGain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.3);

    // Crack & echo tail
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isShotgun ? 2400 : 3200, t);
    filter.frequency.exponentialRampToValueAtTime(220, t + (isShotgun ? 0.45 : 0.26));
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(isShotgun ? 0.72 : 0.52, t);
    nGain.gain.exponentialRampToValueAtTime(0.001, t + (isShotgun ? 0.48 : 0.28));

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.sfxGain);
    noise.start(t, 0, 0.5);
  }

  public playEmptyClick(): void {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1400, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.03);
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.04);
  }

  public playReload(): void {
    if (!this.ctx || !this.sfxGain) return;
    [0, 0.24, 0.48].forEach((offset, i) => {
      const t = this.ctx!.currentTime + offset;
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(600 + i * 240, t);
      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.07);
    });
  }

  public playFlashlightToggle(): void {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1900, t);
    osc.frequency.exponentialRampToValueAtTime(750, t + 0.025);
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.035);
  }

  public playDoorCreak(locked = false): void {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    if (locked) {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(180, t);
      osc.frequency.setValueAtTime(130, t + 0.06);
      g.gain.setValueAtTime(0.24, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.15);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, t);
      osc.frequency.linearRampToValueAtTime(295, t + 0.35);
      osc.frequency.linearRampToValueAtTime(195, t + 0.65);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 380;
      filter.Q.value = 4;
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.72);
    }
  }

  public playPickup(): void {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    [520, 780].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + i * 0.07);
      g.gain.setValueAtTime(0.14, t + i * 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 0.18);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t + i * 0.07);
      osc.stop(t + i * 0.07 + 0.2);
    });
  }

  public playThunder(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(280, t);
    filter.frequency.exponentialRampToValueAtTime(45, t + 1.8);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.45, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.9);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(t, 0, 1.95);
  }

  public playCreatureScreech(distance = 5, isBoss = false): void {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const atten = Math.max(0.08, Math.min(1, 14 / (distance + 4)));
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    const base = isBoss ? 85 : 190;
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.linearRampToValueAtTime(base * 1.65, t + 0.18);
    osc.frequency.exponentialRampToValueAtTime(base * 0.6, t + 0.65);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = isBoss ? 320 : 750;
    g.gain.setValueAtTime(0.28 * atten, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.72);
  }

  public playWhisper(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1250, t);
    filter.frequency.linearRampToValueAtTime(720, t + 0.9);
    filter.Q.value = 8;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.14, t + 0.25);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.0);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(t, Math.random() * 0.5, 1.05);
  }

  public playPlayerHurt(): void {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.22);
    g.gain.setValueAtTime(0.38, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.26);
  }

  public dispose(): void {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
