// Emberfall Duel sound: tiny WebAudio synth, no audio files, created on first gesture.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, seconds, { type = 'sine', gain = 0.12, slideTo = null, delay = 0 } = {}) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + seconds);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.02);
}

function thump(seconds = 0.16, gain = 0.2) {
  tone(120, seconds, { type: 'sine', gain, slideTo: 42 });
}

export const sfx = {
  click() { tone(660, 0.06, { type: 'triangle', gain: 0.06 }); },
  select() { tone(880, 0.07, { type: 'triangle', gain: 0.07 }); },
  error() { tone(170, 0.16, { type: 'square', gain: 0.05, slideTo: 120 }); },
  draw() { tone(520, 0.09, { type: 'triangle', gain: 0.06, slideTo: 780 }); },
  play() {
    tone(392, 0.12, { type: 'triangle', gain: 0.1 });
    tone(587, 0.16, { type: 'triangle', gain: 0.1, delay: 0.07 });
    thump(0.12, 0.1);
  },
  spell() {
    tone(1180, 0.28, { type: 'sawtooth', gain: 0.045, slideTo: 320 });
    tone(1560, 0.2, { type: 'sine', gain: 0.07, slideTo: 520, delay: 0.04 });
  },
  hit(big = false) {
    thump(big ? 0.3 : 0.18, big ? 0.3 : 0.2);
    tone(big ? 220 : 300, 0.12, { type: 'square', gain: 0.06, slideTo: 90 });
  },
  heal() {
    tone(523, 0.18, { type: 'sine', gain: 0.09 });
    tone(784, 0.24, { type: 'sine', gain: 0.09, delay: 0.1 });
  },
  death() { tone(340, 0.32, { type: 'triangle', gain: 0.12, slideTo: 70 }); },
  turn() { tone(440, 0.1, { type: 'triangle', gain: 0.07 }); tone(660, 0.12, { type: 'triangle', gain: 0.07, delay: 0.08 }); },
  win() {
    [523, 659, 784, 1047, 1319].forEach((f, i) =>
      tone(f, 0.42, { type: 'triangle', gain: 0.13, delay: i * 0.13 }));
    thump(0.4, 0.14);
  },
  lose() {
    [392, 330, 262, 196].forEach((f, i) =>
      tone(f, 0.5, { type: 'triangle', gain: 0.12, delay: i * 0.18 }));
  },
};
