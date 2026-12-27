import type { BiomeId } from './types';

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

interface SongPattern {
  bpm: number;
  melody: Array<number | null>;
  bass: Array<number | null>;
  arp: Array<number | null>;
  wave: OscillatorType;
}

// Gentle, warm, cozy retro melodies per biome (C major / F major / A minor pentatonic / Warm G major)
const BIOME_SONGS: Record<'park' | 'town' | 'snow' | 'home', SongPattern> = {
  park: {
    bpm: 126,
    wave: 'triangle',
    // Happy strolling sunny melody
    melody: [
      72, null, 76, 79, 76, null, 74, null,
      72, null, 67, 69, 72, null, null, null,
      74, null, 77, 81, 79, null, 76, null,
      74, 72, 71, 69, 67, null, null, null,
    ],
    bass: [
      48, null, null, null, 48, null, 55, null,
      45, null, null, null, 45, null, 52, null,
      41, null, null, null, 41, null, 48, null,
      43, null, null, null, 43, null, 50, null,
    ],
    arp: [
      60, 64, 67, 64, 60, 64, 67, 64,
      57, 60, 64, 60, 57, 60, 64, 60,
      53, 57, 60, 57, 53, 57, 60, 57,
      55, 59, 62, 59, 55, 59, 62, 59,
    ],
  },
  town: {
    bpm: 132,
    wave: 'triangle',
    // Cozy dusk neighborhood groove
    melody: [
      74, null, 77, 79, 81, null, 79, 77,
      76, null, 72, null, 69, null, null, null,
      72, null, 74, 76, 79, null, 76, 74,
      72, 71, 69, null, 72, null, null, null,
    ],
    bass: [
      50, null, null, 50, 57, null, null, null,
      48, null, null, 48, 55, null, null, null,
      45, null, null, 45, 52, null, null, null,
      43, null, 47, null, 48, null, null, null,
    ],
    arp: [
      62, 65, 69, 65, 62, 65, 69, 65,
      60, 64, 67, 64, 60, 64, 67, 64,
      57, 60, 64, 60, 57, 60, 64, 60,
      55, 59, 62, 59, 60, 64, 67, 64,
    ],
  },
  snow: {
    bpm: 118,
    wave: 'sine',
    // Twinkly winter music-box feel
    melody: [
      76, null, 79, null, 83, null, 81, 79,
      76, null, 74, null, 72, null, null, null,
      71, null, 74, null, 79, null, 76, 74,
      72, null, 74, 76, 72, null, null, null,
    ],
    bass: [
      45, null, null, null, 52, null, null, null,
      41, null, null, null, 48, null, null, null,
      43, null, null, null, 50, null, null, null,
      48, null, null, null, 43, null, null, null,
    ],
    arp: [
      64, 69, 72, 69, 64, 69, 72, 69,
      60, 65, 69, 65, 60, 65, 69, 65,
      62, 67, 71, 67, 62, 67, 71, 67,
      60, 64, 67, 64, 60, 64, 67, 64,
    ],
  },
  home: {
    bpm: 138,
    wave: 'triangle',
    // Warm, uplifting home-stretch march
    melody: [
      79, null, 79, 81, 83, null, 79, null,
      81, null, 79, 76, 74, null, null, null,
      76, null, 79, 81, 84, null, 83, 81,
      79, null, 76, 74, 79, null, null, null,
    ],
    bass: [
      43, null, 50, null, 43, null, 50, null,
      45, null, 52, null, 43, null, 50, null,
      48, null, 55, null, 45, null, 52, null,
      50, null, 57, null, 43, null, null, null,
    ],
    arp: [
      55, 59, 62, 67, 55, 59, 62, 67,
      57, 60, 64, 69, 55, 59, 62, 67,
      60, 64, 67, 72, 57, 60, 64, 69,
      62, 66, 69, 74, 55, 59, 62, 67,
    ],
  },
};

export class RetroAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private filterNode: BiquadFilterNode | null = null;

  private musicEnabled = true;
  private sfxEnabled = true;
  private isPlayingMusic = false;
  private currentBiome: 'park' | 'town' | 'snow' | 'home' = 'park';
  private stepIndex = 0;
  private seqTimer: number | null = null;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.72;

      // Gentle low-pass filter keeps the chiptune warm & pleasant
      this.filterNode = this.ctx.createBiquadFilter();
      this.filterNode.type = 'lowpass';
      this.filterNode.frequency.value = 2600;
      this.filterNode.Q.value = 0.6;

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicEnabled ? 0.22 : 0;

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxEnabled ? 0.42 : 0;

      this.musicGain.connect(this.filterNode);
      this.sfxGain.connect(this.masterGain);
      this.filterNode.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(enabled ? 0.22 : 0, this.ctx.currentTime, 0.04);
    }
    if (enabled && this.isPlayingMusic && this.seqTimer === null) {
      this.scheduleNextStep();
    }
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(enabled ? 0.42 : 0, this.ctx.currentTime, 0.02);
    }
  }

  public setBiome(biome: BiomeId): void {
    if (biome === 'suburbs' || biome === 'desert') {
      this.currentBiome = 'park';
    } else if (biome === 'city') {
      this.currentBiome = 'town';
    } else if (biome === 'arctic') {
      this.currentBiome = 'snow';
    } else {
      this.currentBiome = biome;
    }
  }

  public startMusic(): void {
    this.unlock();
    if (this.isPlayingMusic) return;
    this.isPlayingMusic = true;
    this.stepIndex = 0;
    this.scheduleNextStep();
  }

  public stopMusic(): void {
    this.isPlayingMusic = false;
    if (this.seqTimer !== null) {
      window.clearTimeout(this.seqTimer);
      this.seqTimer = null;
    }
  }

  private scheduleNextStep(): void {
    if (!this.isPlayingMusic) return;
    const song = BIOME_SONGS[this.currentBiome];
    const stepMs = (60 / song.bpm / 2) * 1000;

    if (this.ctx && this.musicGain && this.musicEnabled && this.ctx.state === 'running') {
      const now = this.ctx.currentTime;
      const idx = this.stepIndex % song.melody.length;

      const mel = song.melody[idx];
      if (mel !== null) {
        this.playMusicTone(midiToFreq(mel), song.wave, now, (stepMs / 1000) * 1.45, 0.28);
      }

      const bass = song.bass[idx];
      if (bass !== null) {
        this.playMusicTone(midiToFreq(bass), 'triangle', now, (stepMs / 1000) * 1.6, 0.24);
      }

      const arp = song.arp[idx];
      if (arp !== null) {
        this.playMusicTone(midiToFreq(arp), 'sine', now, (stepMs / 1000) * 0.72, 0.085);
      }
    }

    this.stepIndex += 1;
    this.seqTimer = window.setTimeout(() => this.scheduleNextStep(), stepMs);
  }

  private playMusicTone(
    freq: number,
    type: OscillatorType,
    startTime: number,
    duration: number,
    volume: number
  ): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(volume, startTime + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(env);
    env.connect(this.musicGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private playSfxTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0
  ): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  public playJump(): void {
    this.unlock();
    this.playSfxTone(290, 560, 0.13, 'triangle', 0.34);
    this.playSfxTone(440, 720, 0.09, 'sine', 0.18, 0.02);
  }

  public playDoubleJump(): void {
    this.unlock();
    this.playSfxTone(420, 860, 0.14, 'triangle', 0.3);
    this.playSfxTone(660, 1080, 0.11, 'sine', 0.16, 0.03);
  }

  public playBark(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled || this.ctx.state !== 'running') return;
    // Cute cozy puppy "woof!" made of two short filtered pitch sweeps
    const now = this.ctx.currentTime;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(720, now);
    filter.frequency.exponentialRampToValueAtTime(360, now + 0.16);
    filter.Q.value = 1.6;
    filter.connect(this.sfxGain);

    const osc1 = this.ctx.createOscillator();
    const env1 = this.ctx.createGain();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(240, now);
    osc1.frequency.exponentialRampToValueAtTime(420, now + 0.035);
    osc1.frequency.exponentialRampToValueAtTime(175, now + 0.15);

    env1.gain.setValueAtTime(0.0001, now);
    env1.gain.linearRampToValueAtTime(0.32, now + 0.015);
    env1.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    osc1.connect(env1);
    env1.connect(filter);
    osc1.start(now);
    osc1.stop(now + 0.18);

    // Subtle soft harmonic bounce
    this.playSfxTone(320, 520, 0.08, 'triangle', 0.16, 0.01);
  }

  public playBite(): void {
    this.unlock();
    // Playful cartoon snap/chomp!
    this.playSfxTone(480, 140, 0.06, 'triangle', 0.34);
    this.playSfxTone(620, 210, 0.055, 'sawtooth', 0.18, 0.01);
    this.playSfxTone(340, 520, 0.07, 'sine', 0.16, 0.045);
  }

  public playCritterFlip(kind: 'cat' | 'bird' | 'hedgehog'): void {
    this.unlock();
    if (kind === 'cat') {
      // Cute startled meow-yelp going upward
      this.playSfxTone(580, 960, 0.09, 'triangle', 0.24);
      this.playSfxTone(960, 740, 0.12, 'sine', 0.2, 0.08);
    } else if (kind === 'bird') {
      // Comedic flapping squawk
      this.playSfxTone(720, 1180, 0.07, 'triangle', 0.22);
      this.playSfxTone(880, 1320, 0.08, 'sine', 0.18, 0.055);
    } else {
      // Springy boing
      this.playSfxTone(320, 680, 0.1, 'triangle', 0.22);
      this.playSfxTone(540, 860, 0.09, 'sine', 0.16, 0.05);
    }
  }

  public playLaneSwitch(): void {
    this.unlock();
    this.playSfxTone(260, 390, 0.055, 'sine', 0.13);
  }

  public playBone(combo: number): void {
    this.unlock();
    const boost = Math.min(combo, 8) * 38;
    this.playSfxTone(660 + boost, 660 + boost, 0.09, 'sine', 0.24);
    this.playSfxTone(880 + boost, 920 + boost, 0.14, 'triangle', 0.24, 0.055);
  }

  public playFish(): void {
    this.unlock();
    const notes = [587, 740, 880, 1174];
    notes.forEach((n, i) => {
      this.playSfxTone(n, n, 0.16, 'triangle', 0.22, i * 0.045);
    });
  }

  public playHeart(): void {
    this.unlock();
    this.playSfxTone(523, 523, 0.18, 'sine', 0.24);
    this.playSfxTone(659, 659, 0.22, 'triangle', 0.24, 0.06);
    this.playSfxTone(784, 784, 0.28, 'sine', 0.22, 0.12);
  }

  public playScarf(): void {
    this.unlock();
    const notes = [523, 659, 784, 1046, 1318];
    notes.forEach((n, i) => {
      this.playSfxTone(n, n * 1.02, 0.2, 'triangle', 0.22, i * 0.05);
    });
  }

  public playScare(): void {
    this.unlock();
    this.playSfxTone(520, 840, 0.1, 'sine', 0.18);
    this.playSfxTone(780, 1020, 0.12, 'triangle', 0.16, 0.06);
  }

  public playSplash(): void {
    this.unlock();
    this.playSfxTone(220, 120, 0.11, 'sine', 0.18);
    this.playSfxTone(380, 190, 0.08, 'triangle', 0.12, 0.03);
  }

  public playHurt(): void {
    this.unlock();
    this.playSfxTone(240, 96, 0.24, 'triangle', 0.36);
    this.playSfxTone(180, 82, 0.22, 'sine', 0.26, 0.04);
  }

  public playStageClear(): void {
    this.unlock();
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => {
      this.playSfxTone(n, n, 0.22, 'triangle', 0.24, i * 0.09);
    });
  }

  public playVictory(): void {
    this.unlock();
    const melody = [
      { f: 523, t: 0, d: 0.18 },
      { f: 659, t: 0.12, d: 0.18 },
      { f: 784, t: 0.24, d: 0.2 },
      { f: 1046, t: 0.38, d: 0.42 },
      { f: 880, t: 0.62, d: 0.2 },
      { f: 1046, t: 0.78, d: 0.6 },
    ];
    melody.forEach((m) => {
      this.playSfxTone(m.f, m.f, m.d, 'triangle', 0.26, m.t);
      this.playSfxTone(m.f / 2, m.f / 2, m.d, 'sine', 0.14, m.t);
    });
  }

  public playGameOver(): void {
    this.unlock();
    const notes = [440, 392, 349, 294];
    notes.forEach((n, i) => {
      this.playSfxTone(n, n * 0.96, 0.28, 'triangle', 0.22, i * 0.14);
    });
  }

  public playUiClick(): void {
    this.unlock();
    this.playSfxTone(580, 680, 0.06, 'sine', 0.16);
  }

  public playBuy(): void {
    this.unlock();
    this.playSfxTone(587, 587, 0.09, 'triangle', 0.24);
    this.playSfxTone(880, 920, 0.18, 'triangle', 0.24, 0.07);
  }

  public playGachaReveal(isRare: boolean): void {
    this.unlock();
    const notes = isRare ? [523, 659, 784, 1046, 1318] : [494, 587, 740, 880];
    notes.forEach((n, i) => {
      this.playSfxTone(n, n, 0.18, 'triangle', 0.24, i * 0.07);
    });
  }

  public dispose(): void {
    this.stopMusic();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
