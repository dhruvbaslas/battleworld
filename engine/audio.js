// Web Audio API synthesizer for subtle UI, radar ping/lock & gameplay SFX.
// Respects mute toggle and pauses cleanly when document.hidden is true.

export function createAudioEngine() {
  const SFX = {
    ctx: null,
    enabled: false,
    lastSonar: 0,
    ensure() {
      if (!this.ctx && typeof window !== 'undefined') {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx?.state === 'suspended' && !document.hidden) {
        this.ctx.resume().catch(() => {});
      }
    },
    tone(freq, delay = 0, dur = 0.08, type = 'sine', gain = 0.03) {
      if (!this.enabled || (typeof document !== 'undefined' && document.hidden)) return;
      this.ensure();
      if (!this.ctx) return;
      const now = this.ctx.currentTime + delay;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(gain, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.connect(g);
      g.connect(this.ctx.destination);
      o.start(now);
      o.stop(now + dur + 0.02);
    },
    playHover() { this.tone(720, 0, 0.035, 'triangle', 0.012); },
    playSelect() { this.tone(540, 0, 0.06, 'sine', 0.028); this.tone(810, 0.045, 0.09, 'sine', 0.022); },
    playWhoosh() { this.tone(175, 0, 0.28, 'sine', 0.022); this.tone(320, 0.05, 0.22, 'triangle', 0.015); },
    playAlert() { this.tone(240, 0, 0.14, 'sawtooth', 0.02); this.tone(185, 0.11, 0.18, 'sawtooth', 0.016); },
    playChord() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, i * 0.06, 0.22, 'triangle', 0.02)); },
    playLock() { this.tone(660, 0, 0.09, 'triangle', 0.028); this.tone(990, 0.08, 0.18, 'sine', 0.03); },
    playSonar(deg) {
      const now = performance.now();
      const iv = Math.max(300, Math.min(1800, deg * 14));
      if (now - this.lastSonar < iv) return;
      this.lastSonar = now;
      this.tone(Math.max(420, 1220 - deg * 5.2), 0, 0.09, 'sine', 0.02);
    }
  };
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && SFX.ctx?.state === 'running') SFX.ctx.suspend().catch(() => {});
    });
  }
  return SFX;
}
