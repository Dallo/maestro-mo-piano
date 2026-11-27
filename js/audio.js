// Small built-in piano-ish synth (works offline, no sound files needed).
let ctx = null, master = null;

function ensure() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ctx.createDynamicsCompressor();
    master = ctx.createGain();
    master.gain.value = 0.7;
    master.connect(comp);
    comp.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

const freq = (m) => 440 * Math.pow(2, (m - 69) / 12);

function play(midi, dur = 0.7, when = 0, vel = 0.8) {
  const c = ensure();
  const t = c.currentTime + when;
  const f = freq(midi);
  const len = Math.max(dur, 0.25);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.32 * vel + 0.05, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.12 * vel + 0.02, t + 0.3);
  g.gain.setValueAtTime(0.12 * vel + 0.02, t + len);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.5);
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(Math.min(f * 8, 9000), t);
  lp.frequency.exponentialRampToValueAtTime(Math.min(f * 3, 5000), t + 0.4);
  for (const [h, type, a] of [[1, 'triangle', 1], [2, 'sine', 0.35], [3, 'sine', 0.12]]) {
    const o = c.createOscillator();
    o.type = type;
    o.frequency.value = f * h;
    const og = c.createGain();
    og.gain.value = a;
    o.connect(og).connect(lp);
    o.start(t);
    o.stop(t + len + 0.6);
  }
  lp.connect(g).connect(master);
  busyUntil = Math.max(busyUntil, t + len + 0.45);
}

// The microphone ignores sounds while the tablet itself is playing.
let busyUntil = 0;
const isBusy = () => !!ctx && ctx.currentTime < busyUntil;
const getContext = () => ctx;

function sfx(kind) {
  if (kind === 'yay') [72, 76, 79, 84].forEach((n, i) => play(n, 0.25, i * 0.09, 0.6));
  else if (kind === 'ding') play(84, 0.2, 0, 0.4);
}

export const Sound = { ensure, play, sfx, isBusy, getContext };
