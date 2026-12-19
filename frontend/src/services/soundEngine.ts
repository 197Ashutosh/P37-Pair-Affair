/**
 * Original procedural Web Audio API sound engine for PAIR AFFAIR.
 * Zero copyrighted assets, zero network fetches, autoplay-safe unlock on first gesture.
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientNodes: Array<{ stop: () => void }> = [];
  private muted = false;
  private volume = 0.55;
  private activeMood: string | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public getVolume(): number {
    return this.volume;
  }

  public setMuted(next: boolean) {
    this.muted = next;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(next ? 0 : this.volume, this.ctx.currentTime, 0.04);
    }
  }

  public setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainLevel = 0.2,
    delay = 0,
    slideTo?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    }
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(gainLevel, start + Math.min(0.03, duration * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  /** Subtle warm atmospheric drone loop (no jarring loops). */
  public startAmbient(mood: 'winter' | 'festive' | 'tech' | 'mystery' = 'winter') {
    if (this.activeMood === mood && this.ambientNodes.length > 0) return;
    this.stopAmbient();
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.activeMood = mood;

    const chords: Record<string, number[]> = {
      winter: [110, 164.81, 220],     // A minor open warm fifth
      festive: [130.81, 196, 261.63], // C open warm
      tech: [98, 146.83, 196],        // G suspended
      mystery: [92.5, 138.59, 185],   // F# moody thriller
    };
    const freqs = chords[mood] || chords.winter;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    padGain.gain.linearRampToValueAtTime(0.06, ctx.currentTime + 1.8);
    filter.connect(padGain);
    padGain.connect(this.masterGain);

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.value = f;
      osc.detune.value = (idx - 1) * 4;
      osc.connect(filter);
      osc.start();
      this.ambientNodes.push({
        stop: () => {
          try {
            osc.stop();
            osc.disconnect();
          } catch {
            // ignore
          }
        },
      });
    });

    this.ambientNodes.push({
      stop: () => {
        try {
          padGain.disconnect();
          filter.disconnect();
        } catch {
          // ignore
        }
      },
    });
  }

  public stopAmbient() {
    this.ambientNodes.forEach((n) => n.stop());
    this.ambientNodes = [];
    this.activeMood = null;
  }

  /** Bollywood mystery-thriller opening sting */
  public playIntroSequence() {
    this.tone(73.42, 2.2, 'sawtooth', 0.08, 0, 69.3);
    this.tone(146.83, 1.8, 'triangle', 0.1, 0.35, 138.59);
    // Dramatic heartbeat hits
    this.tone(60, 0.25, 'sine', 0.28, 0.15, 38);
    this.tone(55, 0.22, 'sine', 0.24, 0.45, 34);
    this.tone(60, 0.28, 'sine', 0.3, 1.5, 36);
    this.tone(55, 0.24, 'sine', 0.24, 1.82, 32);
    // Swell into iconic title reveal chord (D minor add9 cinematic)
    this.tone(293.66, 1.9, 'triangle', 0.14, 2.6);
    this.tone(349.23, 1.9, 'sine', 0.12, 2.65);
    this.tone(440, 2.1, 'sine', 0.14, 2.7);
    this.tone(659.25, 2.0, 'sine', 0.09, 2.8);
  }

  public playScan() {
    this.tone(880, 0.08, 'sine', 0.16, 0, 1320);
    this.tone(1320, 0.11, 'triangle', 0.14, 0.08, 1760);
  }

  public playMatch() {
    this.tone(523.25, 0.18, 'triangle', 0.15, 0);
    this.tone(659.25, 0.2, 'triangle', 0.15, 0.1);
    this.tone(783.99, 0.28, 'sine', 0.18, 0.2);
    this.tone(1046.5, 0.42, 'sine', 0.16, 0.3);
  }

  public playClueReveal() {
    this.tone(392, 0.14, 'triangle', 0.14, 0);
    this.tone(587.33, 0.24, 'sine', 0.16, 0.11);
    this.tone(880, 0.36, 'sine', 0.12, 0.22);
  }

  public playHandshakeBurst() {
    this.tone(196, 0.45, 'sawtooth', 0.1, 0, 587.33);
    this.tone(392, 0.35, 'triangle', 0.18, 0.12);
    this.tone(587.33, 0.42, 'sine', 0.18, 0.22);
    this.tone(783.99, 0.55, 'sine', 0.2, 0.32);
    this.tone(1174.66, 0.65, 'sine', 0.14, 0.4);
  }

  public playImpostorReveal() {
    this.tone(110, 1.3, 'sawtooth', 0.14, 0, 77.78);
    this.tone(116.54, 1.2, 'sawtooth', 0.11, 0.05, 82.41); // eerie minor-second dissonance
    this.tone(65, 0.5, 'sine', 0.3, 0.02, 34);
  }

  public playAgentReveal() {
    this.tone(261.63, 0.45, 'triangle', 0.14, 0);
    this.tone(329.63, 0.5, 'triangle', 0.14, 0.12);
    this.tone(392, 0.6, 'sine', 0.16, 0.24);
    this.tone(523.25, 0.9, 'sine', 0.18, 0.36);
  }

  public playSignalJam() {
    for (let i = 0; i < 4; i++) {
      this.tone(220 + i * 75, 0.09, 'sawtooth', 0.14, i * 0.08, 95);
    }
  }

  public playAutoHeal() {
    this.tone(440, 0.16, 'triangle', 0.16, 0);
    this.tone(554.37, 0.18, 'triangle', 0.16, 0.09);
    this.tone(659.25, 0.35, 'sine', 0.18, 0.18);
  }

  public playTick() {
    this.tone(920, 0.05, 'square', 0.06, 0, 620);
  }

  public playCelebration() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => {
      this.tone(n, 0.7, 'triangle', 0.14, i * 0.09);
    });
    this.tone(1046.5, 1.3, 'sine', 0.16, 0.45);
  }

  public playTap() {
    this.tone(520, 0.045, 'sine', 0.07, 0, 380);
  }

  public playFootstep() {
    this.tone(175 + Math.random() * 45, 0.04, 'triangle', 0.045, 0, 110);
  }

  public playJump() {
    this.tone(240, 0.14, 'sine', 0.11, 0, 520);
  }

  public playCollect() {
    this.tone(587.33, 0.12, 'triangle', 0.16, 0);
    this.tone(880, 0.16, 'sine', 0.18, 0.08);
    this.tone(1174.66, 0.25, 'sine', 0.14, 0.16);
  }

  public playWave() {
    this.tone(440, 0.09, 'sine', 0.1, 0, 580);
    this.tone(580, 0.11, 'sine', 0.09, 0.09, 720);
  }

  public playDance() {
    const notes = [392, 493.88, 587.33, 493.88, 659.25];
    notes.forEach((f, idx) => this.tone(f, 0.13, 'triangle', 0.11, idx * 0.11));
  }
}

export const soundEngine = new SoundEngine();
