/**
 * Original procedural Web Audio API Music & SFX Manager for PAIR AFFAIR 2.0.
 * Features:
 * - Real rhythmic district-adaptive soundtrack (lo-fi / festival / Christmas bells / hackathon pulse / mystery groove)
 * - Independent Music Volume & SFX Volume persisted in localStorage
 * - Crossfading between districts/moods & full autoplay-safe unlocking
 * - Zero copyrighted assets, zero broken external MP3s
 */

const PREF_KEY = 'pair_affair_audio_prefs_v2';

export type MusicMood = 'urban' | 'christmas' | 'hackathon' | 'festival' | 'mystery' | 'winter' | 'festive' | 'tech';

interface AudioPrefs {
  muted: boolean;
  musicVolume: number;
  sfxVolume: number;
}

function loadPrefs(): AudioPrefs {
  try {
    const raw = localStorage.getItem(PREF_KEY);
    if (raw) return JSON.parse(raw) as AudioPrefs;
  } catch {
    // ignore
  }
  return { muted: false, musicVolume: 0.42, sfxVolume: 0.65 };
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private prefs: AudioPrefs = loadPrefs();
  private seqTimer: number | null = null;
  private activeMood: MusicMood | null = null;
  private stepIdx = 0;

  private savePrefs() {
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify(this.prefs));
    } catch {
      // ignore
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.gain.value = this.prefs.muted ? 0 : this.prefs.musicVolume;
      this.sfxGain.gain.value = this.prefs.muted ? 0 : this.prefs.sfxVolume;
      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  public isMuted() { return this.prefs.muted; }
  public getMusicVolume() { return this.prefs.musicVolume; }
  public getSfxVolume() { return this.prefs.sfxVolume; }
  public getVolume() { return this.prefs.sfxVolume; }

  public setMuted(next: boolean) {
    this.prefs.muted = next;
    this.savePrefs();
    const ctx = this.ctx;
    if (ctx && this.musicGain && this.sfxGain) {
      this.musicGain.gain.setTargetAtTime(next ? 0 : this.prefs.musicVolume, ctx.currentTime, 0.06);
      this.sfxGain.gain.setTargetAtTime(next ? 0 : this.prefs.sfxVolume, ctx.currentTime, 0.04);
    }
  }

  public setMusicVolume(v: number) {
    this.prefs.musicVolume = Math.max(0, Math.min(1, v));
    this.savePrefs();
    if (this.ctx && this.musicGain && !this.prefs.muted) {
      this.musicGain.gain.setTargetAtTime(this.prefs.musicVolume, this.ctx.currentTime, 0.06);
    }
  }

  public setSfxVolume(v: number) {
    this.prefs.sfxVolume = Math.max(0, Math.min(1, v));
    this.savePrefs();
    if (this.ctx && this.sfxGain && !this.prefs.muted) {
      this.sfxGain.gain.setTargetAtTime(this.prefs.sfxVolume, this.ctx.currentTime, 0.04);
    }
  }

  public setVolume(v: number) {
    this.setSfxVolume(v);
    this.setMusicVolume(v * 0.72);
  }

  private playNote(
    target: 'music' | 'sfx',
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    level = 0.18,
    delay = 0,
    slideTo?: number
  ) {
    const ctx = this.ensureContext();
    const bus = target === 'music' ? this.musicGain : this.sfxGain;
    if (!ctx || !bus || this.prefs.muted) return;

    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = target === 'music' ? 1400 : 3200;

    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + duration);

    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(level, start + Math.min(0.025, duration * 0.18));
    g.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(filter);
    filter.connect(g);
    g.connect(bus);
    osc.start(start);
    osc.stop(start + duration + 0.03);
  }

  /**
   * Starts a live procedural background soundtrack loop tailored to the current city district.
   * Smoothly switches grooves on district transition!
   */
  public startAmbient(mood: MusicMood = 'urban') {
    const normalized: MusicMood =
      mood === 'winter' ? 'christmas' : mood === 'festive' ? 'festival' : mood === 'tech' ? 'hackathon' : mood;
    if (this.activeMood === normalized && this.seqTimer !== null) return;
    this.stopAmbient();
    this.activeMood = normalized;
    this.stepIdx = 0;

    const patterns: Record<
      string,
      { bpm: number; bass: number[]; keys: number[]; wave: OscillatorType; bell?: boolean }
    > = {
      urban: {
        bpm: 94,
        bass: [110, 0, 110, 130.81, 98, 0, 98, 123.47],
        keys: [329.63, 392, 440, 392, 293.66, 392, 493.88, 392],
        wave: 'triangle',
      },
      christmas: {
        bpm: 102,
        bass: [130.81, 0, 98, 0, 110, 0, 87.31, 0],
        keys: [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 783.99, 880],
        wave: 'sine',
        bell: true,
      },
      hackathon: {
        bpm: 112,
        bass: [82.41, 82.41, 98, 82.41, 73.42, 73.42, 98, 110],
        keys: [246.94, 329.63, 392, 329.63, 220, 293.66, 392, 329.63],
        wave: 'triangle',
      },
      festival: {
        bpm: 118,
        bass: [130.81, 0, 130.81, 146.83, 164.81, 0, 146.83, 123.47],
        keys: [392, 523.25, 659.25, 523.25, 440, 587.33, 659.25, 783.99],
        wave: 'triangle',
      },
      mystery: {
        bpm: 84,
        bass: [92.5, 0, 0, 92.5, 82.41, 0, 87.31, 0],
        keys: [277.18, 0, 329.63, 0, 246.94, 0, 261.63, 0],
        wave: 'sine',
      },
    };

    const p = patterns[normalized] || patterns.urban;
    const stepMs = Math.round((60_000 / p.bpm) / 2); // eighth-note pulse

    this.seqTimer = window.setInterval(() => {
      if (this.prefs.muted) return;
      const i = this.stepIdx % p.bass.length;
      const b = p.bass[i];
      const k = p.keys[i];
      if (b > 0) this.playNote('music', b, 0.24, 'triangle', 0.14);
      if (k > 0) this.playNote('music', k, p.bell ? 0.36 : 0.18, p.wave, p.bell ? 0.08 : 0.065);
      // Soft kick pulse on beats 0 and 4
      if (i % 4 === 0) this.playNote('music', 110, 0.09, 'sine', 0.13, 0, 42);
      // Soft hi-hat tick on off-beats
      if (i % 2 === 1 && normalized !== 'mystery') {
        this.playNote('music', 5200, 0.02, 'square', 0.012);
      }
      this.stepIdx++;
    }, stepMs);
  }

  public stopAmbient() {
    if (this.seqTimer !== null) {
      window.clearInterval(this.seqTimer);
      this.seqTimer = null;
    }
    this.activeMood = null;
  }

  public playIntroSequence() {
    this.playNote('sfx', 82.41, 1.8, 'sawtooth', 0.07, 0, 73.42);
    this.playNote('sfx', 60, 0.22, 'sine', 0.24, 0.18, 36);
    this.playNote('sfx', 56, 0.2, 'sine', 0.22, 0.44, 32);
    this.playNote('sfx', 60, 0.24, 'sine', 0.26, 1.4, 34);
    this.playNote('sfx', 293.66, 1.6, 'triangle', 0.14, 2.3);
    this.playNote('sfx', 369.99, 1.6, 'sine', 0.11, 2.36);
    this.playNote('sfx', 440, 1.8, 'sine', 0.12, 2.42);
  }

  public playScan() {
    this.playNote('sfx', 880, 0.07, 'sine', 0.16, 0, 1320);
    this.playNote('sfx', 1320, 0.1, 'triangle', 0.14, 0.07, 1760);
  }

  public playMatch() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.playNote('sfx', f, 0.26, 'triangle', 0.14, i * 0.09));
  }

  public playClueReveal() {
    [392, 587.33, 880].forEach((f, i) => this.playNote('sfx', f, 0.26, 'sine', 0.14, i * 0.1));
  }

  public playHandshakeBurst() {
    this.playNote('sfx', 196, 0.42, 'sawtooth', 0.09, 0, 587.33);
    [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      this.playNote('sfx', f, 0.42, 'triangle', 0.16, 0.08 + i * 0.075)
    );
  }

  public playImpostorReveal() {
    this.playNote('sfx', 110, 1.2, 'sawtooth', 0.13, 0, 77.78);
    this.playNote('sfx', 116.54, 1.1, 'sawtooth', 0.1, 0.05, 82.41);
  }

  public playAgentReveal() {
    [261.63, 329.63, 392, 523.25].forEach((f, i) => this.playNote('sfx', f, 0.55, 'triangle', 0.14, i * 0.1));
  }

  public playSignalJam() {
    for (let i = 0; i < 4; i++) this.playNote('sfx', 230 + i * 70, 0.09, 'sawtooth', 0.14, i * 0.075, 95);
  }

  public playBlackout() {
    this.playNote('sfx', 260, 0.75, 'sawtooth', 0.12, 0, 48);
    this.playNote('sfx', 92, 1.1, 'triangle', 0.18, 0.2, 55);
  }

  public playBroadcast() {
    this.playNote('sfx', 740, 0.14, 'sine', 0.15, 0);
    this.playNote('sfx', 987.77, 0.16, 'sine', 0.15, 0.12);
    this.playNote('sfx', 659.25, 0.28, 'triangle', 0.14, 0.26);
  }

  public playAutoHeal() {
    [440, 554.37, 659.25].forEach((f, i) => this.playNote('sfx', f, 0.24, 'triangle', 0.15, i * 0.08));
  }

  public playTick() {
    this.playNote('sfx', 920, 0.045, 'square', 0.07, 0, 620);
  }

  public playCelebration() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) =>
      this.playNote('sfx', n, 0.65, 'triangle', 0.14, i * 0.085)
    );
  }

  public playTap() {
    this.playNote('sfx', 540, 0.04, 'sine', 0.075, 0, 390);
  }

  public playFootstep() {
    this.playNote('sfx', 155 + Math.random() * 40, 0.035, 'triangle', 0.045, 0, 95);
  }

  public playJump() {
    this.playNote('sfx', 240, 0.13, 'sine', 0.11, 0, 510);
  }

  public playCollect() {
    [587.33, 880, 1174.66].forEach((f, i) => this.playNote('sfx', f, 0.18, 'triangle', 0.16, i * 0.075));
  }

  public playWave() {
    this.playNote('sfx', 460, 0.09, 'sine', 0.1, 0, 600);
    this.playNote('sfx', 600, 0.1, 'sine', 0.08, 0.08, 760);
  }

  public playDance() {
    [392, 493.88, 587.33, 493.88, 659.25].forEach((f, i) =>
      this.playNote('sfx', f, 0.12, 'triangle', 0.11, i * 0.1)
    );
  }
}

export const soundEngine = new SoundEngine();
