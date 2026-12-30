// Lightweight GBA-inspired Web Audio synthesizer for crisp sound feedback

class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(freq: number, endFreq: number, duration: number, type: OscillatorType = 'square', volume = 0.04, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  click() {
    this.tone(520, 680, 0.055, 'triangle', 0.035);
  }

  spawn() {
    this.tone(360, 580, 0.09, 'square', 0.025);
    this.tone(540, 720, 0.08, 'triangle', 0.03, 0.04);
  }

  blessing() {
    this.tone(523, 523, 0.14, 'triangle', 0.04, 0);
    this.tone(659, 659, 0.14, 'triangle', 0.04, 0.07);
    this.tone(784, 784, 0.2, 'triangle', 0.04, 0.14);
    this.tone(1046, 1046, 0.3, 'sine', 0.04, 0.21);
  }

  eraUp() {
    this.tone(392, 392, 0.11, 'square', 0.025, 0);
    this.tone(523, 523, 0.11, 'square', 0.025, 0.09);
    this.tone(659, 659, 0.11, 'square', 0.025, 0.18);
    this.tone(784, 784, 0.36, 'triangle', 0.045, 0.27);
  }

  warHorn() {
    this.tone(165, 140, 0.22, 'sawtooth', 0.038, 0);
    this.tone(140, 128, 0.35, 'sawtooth', 0.04, 0.18);
  }

  peaceChime() {
    this.tone(440, 440, 0.16, 'sine', 0.035, 0);
    this.tone(554, 554, 0.16, 'sine', 0.035, 0.1);
    this.tone(659, 659, 0.26, 'sine', 0.035, 0.2);
  }

  boom() {
    this.tone(120, 32, 0.42, 'sawtooth', 0.06, 0);
    this.tone(85, 24, 0.5, 'triangle', 0.07, 0.03);
  }

  thunder() {
    this.tone(240, 42, 0.28, 'sawtooth', 0.04, 0);
  }

  hero() {
    this.tone(587, 587, 0.09, 'triangle', 0.04, 0);
    this.tone(740, 740, 0.09, 'triangle', 0.04, 0.08);
    this.tone(880, 880, 0.24, 'triangle', 0.04, 0.16);
  }

  failure() {
    this.tone(260, 220, 0.12, 'sawtooth', 0.028, 0);
    this.tone(210, 155, 0.22, 'sawtooth', 0.03, 0.1);
  }

  plague() {
    this.tone(210, 180, 0.18, 'triangle', 0.03, 0);
    this.tone(180, 130, 0.25, 'sine', 0.03, 0.1);
  }
}

export const sound = new SoundEngine();
