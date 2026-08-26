// Áudio 100% sintetizado via Web Audio API — sem arquivos externos.
// Efeitos curtos (osciladores) + uma "cama" ambiente contínua que muda de
// timbre conforme o bioma, pra nunca ter silêncio absoluto (pedido do pitch).
class SoundManager {
  constructor(scene) {
    this.scene = scene;
    this.ctx = null;
    this._unlocked = false;
    this._ambientOscs = null;

    const unlock = () => {
      if (this._unlocked) return;
      this._unlocked = true;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this._startAmbient();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
  }

  _tone(freq, duration, type = 'sine', gainValue = 0.12, delay = 0) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(gainValue, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  jump() { this._tone(520, 0.1, 'square', 0.07); }
  doubleJump() { this._tone(700, 0.12, 'square', 0.07); }
  landing() { this._tone(150, 0.06, 'sine', 0.05); }
  collect() { this._tone(900, 0.08, 'sine', 0.1); this._tone(1300, 0.1, 'sine', 0.07, 0.05); }
  hurt() { this._tone(140, 0.25, 'sawtooth', 0.1); }
  stomp() { this._tone(300, 0.09, 'square', 0.09); }
  dash() { this._tone(180, 0.1, 'sawtooth', 0.08); }
  unlockAbility() {
    this._tone(600, 0.12, 'sine', 0.1, 0);
    this._tone(900, 0.12, 'sine', 0.1, 0.09);
    this._tone(1200, 0.18, 'sine', 0.1, 0.18);
  }

  _startAmbient() {
    const master = this.ctx.createGain();
    master.gain.value = 0.045;
    master.connect(this.ctx.destination);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 800;
    filter.connect(master);

    const oscA = this.ctx.createOscillator();
    const oscB = this.ctx.createOscillator();
    oscA.type = 'sine';
    oscB.type = 'sine';
    oscA.frequency.value = 220;
    oscB.frequency.value = 220 * 1.5; // quinta acima, dá um "pad" simples
    oscA.connect(filter);
    oscB.connect(filter);
    oscA.start();
    oscB.start();

    this._ambientOscs = { oscA, oscB, filter };
  }

  // chamado a cada frame com a frequência-base interpolada do bioma atual —
  // a transição de timbre acompanha a mesma suavidade das cores
  updateAmbient(baseFreq) {
    if (!this._ambientOscs || !this.ctx) return;
    const t = this.ctx.currentTime;
    this._ambientOscs.oscA.frequency.linearRampToValueAtTime(baseFreq, t + 0.5);
    this._ambientOscs.oscB.frequency.linearRampToValueAtTime(baseFreq * 1.5, t + 0.5);
  }
}
