// Procedural Web Audio API sound effects engine (zero external assets, offline-safe)

class VelvetPawSoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private lastPurrAt = 0;
  private lastSwipeAt = 0;

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Soft pink-ish smoothing
      data[i] = (lastOut + 0.08 * white) / 1.08;
      lastOut = data[i];
    }
    return buffer;
  }

  /** Cute gentle meow + tactile paw boop when clicking the Paw Splash Gate */
  playPawClickSound() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1) Soft squishy paw pad thump
    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(175, now);
    thump.frequency.exponentialRampToValueAtTime(72, now + 0.09);
    thumpGain.gain.setValueAtTime(0.14, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    thump.connect(thumpGain).connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.12);

    // 2) Warm "mrr-ow!" formant glide
    const meowOsc = ctx.createOscillator();
    const meowFilter = ctx.createBiquadFilter();
    const meowGain = ctx.createGain();

    meowOsc.type = 'triangle';
    meowOsc.frequency.setValueAtTime(460, now + 0.03);
    meowOsc.frequency.exponentialRampToValueAtTime(760, now + 0.16);
    meowOsc.frequency.exponentialRampToValueAtTime(490, now + 0.36);

    meowFilter.type = 'bandpass';
    meowFilter.frequency.setValueAtTime(1150, now + 0.03);
    meowFilter.frequency.exponentialRampToValueAtTime(1650, now + 0.16);
    meowFilter.frequency.exponentialRampToValueAtTime(920, now + 0.36);
    meowFilter.Q.value = 2.6;

    meowGain.gain.setValueAtTime(0.001, now + 0.02);
    meowGain.gain.linearRampToValueAtTime(0.16, now + 0.08);
    meowGain.gain.exponentialRampToValueAtTime(0.001, now + 0.39);

    meowOsc.connect(meowFilter).connect(meowGain).connect(ctx.destination);
    meowOsc.start(now + 0.02);
    meowOsc.stop(now + 0.41);
  }

  /** Warm 26Hz-modulated purr rumble (throttled so hover never stacks) */
  playPurrSound() {
    const ctx = this.getContext();
    if (!ctx) return;
    const nowMs = Date.now();
    if (nowMs - this.lastPurrAt < 1100) return;
    this.lastPurrAt = nowMs;

    const now = ctx.currentTime;
    const duration = 0.85;

    const carrier = ctx.createOscillator();
    carrier.type = 'sawtooth';
    carrier.frequency.setValueAtTime(78, now);
    carrier.frequency.linearRampToValueAtTime(68, now + duration);

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(26, now);

    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(0.045, now);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(240, now);
    filter.Q.value = 1.8;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.065, now + 0.16);
    env.gain.setValueAtTime(0.06, now + duration - 0.25);
    env.gain.exponentialRampToValueAtTime(0.001, now + duration);

    lfo.connect(lfoGain).connect(env.gain);
    carrier.connect(filter).connect(env).connect(ctx.destination);

    lfo.start(now);
    carrier.start(now);
    lfo.stop(now + duration + 0.02);
    carrier.stop(now + duration + 0.02);
  }

  /** Playful species-matched animal chirp when selecting or petting a companion */
  playAnimalSound(species?: string) {
    const ctx = this.getContext();
    if (!ctx) return;
    const s = (species || '').toLowerCase();
    const now = ctx.currentTime;

    if (s.includes('dog') || s.includes('pup') || s.includes('canine')) {
      // Soft friendly double "arf!"
      [0, 0.14].forEach((offset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(290, now + offset);
        osc.frequency.exponentialRampToValueAtTime(165, now + offset + 0.09);
        gain.gain.setValueAtTime(0.001, now + offset);
        gain.gain.linearRampToValueAtTime(0.13, now + offset + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.11);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.12);
      });
      return;
    }

    if (s.includes('bird') || s.includes('parrot') || s.includes('parakeet')) {
      // Cheerful double tweet
      [0, 0.11].forEach((offset, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1550 + i * 220, now + offset);
        osc.frequency.exponentialRampToValueAtTime(2250 + i * 200, now + offset + 0.07);
        gain.gain.setValueAtTime(0.001, now + offset);
        gain.gain.linearRampToValueAtTime(0.09, now + offset + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.085);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.09);
      });
      return;
    }

    if (s.includes('cat') || s.includes('kitten') || s.includes('feline')) {
      this.playPawClickSound();
      return;
    }

    // Gentle friendly squeak/chirp for rabbits, hamsters, reptiles & other pets
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(1060, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.16);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.1, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  /** Crisp tactile card-swiping whoosh when transitioning between deck cards */
  playCardSwipeSound() {
    const ctx = this.getContext();
    if (!ctx) return;
    const nowMs = Date.now();
    if (nowMs - this.lastSwipeAt < 140) return;
    this.lastSwipeAt = nowMs;

    const now = ctx.currentTime;
    const duration = 0.2;
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, duration);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(1750, now + 0.08);
    filter.frequency.exponentialRampToValueAtTime(560, now + duration);
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.13, now + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter).connect(gain).connect(ctx.destination);
    noise.start(now);
    noise.stop(now + duration + 0.02);

    // Subtle soft card settle thwip
    const settle = ctx.createOscillator();
    const settleGain = ctx.createGain();
    settle.type = 'sine';
    settle.frequency.setValueAtTime(210, now + 0.07);
    settle.frequency.exponentialRampToValueAtTime(115, now + 0.15);
    settleGain.gain.setValueAtTime(0.04, now + 0.07);
    settleGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    settle.connect(settleGain).connect(ctx.destination);
    settle.start(now + 0.07);
    settle.stop(now + 0.17);
  }

  /** Gentle descending portal whoosh when returning to the Paw Gate */
  playGateReturnSound() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.22);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);

    this.playCardSwipeSound();
  }

  /** Subtle tactile pop for tabs, modals & toggles */
  playTapPopSound() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(540, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.055);
    gain.gain.setValueAtTime(0.065, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  /** Warm rising chime for saving logs, doses, or rolling care forward */
  playSuccessChimeSound() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5 -> E5 -> G5
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.085, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.23);
    });
  }
}

export const soundEngine = new VelvetPawSoundEngine();
