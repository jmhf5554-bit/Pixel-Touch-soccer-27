class SoundFX {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensure(): AudioContext | null {
    if (this.muted) return null;
    try {
      if (!this.ctx) {
        const Ctx = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
        if (Ctx) this.ctx = new Ctx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private tone(freq: number, dur: number, type: OscillatorType = 'square', vol = 0.08, slideTo?: number, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
      }
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {
      // Ignore audio errors
    }
  }

  kick() {
    this.tone(170, 0.09, 'triangle', 0.14, 55);
  }

  pass() {
    this.tone(240, 0.06, 'sine', 0.09, 110);
  }

  whistle() {
    this.tone(2400, 0.14, 'sine', 0.04, 2550);
    this.tone(2550, 0.16, 'sine', 0.04, 2380, 0.15);
  }

  goal() {
    this.tone(523.25, 0.12, 'square', 0.07, undefined, 0);
    this.tone(659.25, 0.12, 'square', 0.07, undefined, 0.1);
    this.tone(783.99, 0.14, 'square', 0.07, undefined, 0.2);
    this.tone(1046.5, 0.35, 'square', 0.08, undefined, 0.32);
  }

  post() {
    this.tone(880, 0.18, 'triangle', 0.11, 440);
  }

  save() {
    this.tone(140, 0.14, 'sawtooth', 0.08, 60);
  }
}

export const sfx = new SoundFX();
