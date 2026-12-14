/* =========================================================
   梨梨一十六 貓咪咖啡館 — 輕柔 Web Audio 音效 (sound.js)
   ========================================================= */

window.SoundFX = (function () {
  let ctx = null;

  function ensureCtx() {
    if (!window.GameState.get().soundEnabled) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, duration, type = 'sine', volume = 0.08, delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    tap() {
      tone(520, 0.07, 'sine', 0.06);
    },
    coin() {
      tone(880, 0.09, 'triangle', 0.08, 0);
      tone(1174.66, 0.14, 'triangle', 0.08, 0.06);
    },
    serve() {
      tone(659.25, 0.09, 'sine', 0.07, 0);
      tone(783.99, 0.10, 'sine', 0.07, 0.06);
      tone(1046.5, 0.16, 'sine', 0.07, 0.12);
    },
    meow() {
      const c = ensureCtx();
      if (!c) return;
      const now = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(560, now);
      osc.frequency.exponentialRampToValueAtTime(780, now + 0.09);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.22);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.07, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.26);
    },
    unlock() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => tone(n, 0.16, 'triangle', 0.08, i * 0.07));
    },
    place() {
      tone(440, 0.07, 'triangle', 0.06, 0);
      tone(587.33, 0.09, 'triangle', 0.06, 0.04);
    }
  };
})();
