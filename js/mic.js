// Microphone listening: works out which piano key was played from the sound
// (for keyboards without USB-MIDI). Single notes only, which suits beginners.
// Pitch detection uses the YIN method on 2x-downsampled audio, about 30 times a second.
import { Sound } from './audio.js';
import { Input } from './input.js';

const FRAME = 2048;           // analyser window (≈43 ms at 48 kHz)
const LOW_HZ = 60, HIGH_HZ = 2200;
const YIN_THRESHOLD = 0.15;

export const Mic = {
  active: false,
  error: '',
  level: 0,            // 0..1 for the meter
  lastNote: null,      // last detected note (for the grown-ups display)
  sensitivity: 5,      // 1 (needs loud) .. 10 (hears quiet)
  _listeners: new Set(),
  onChange(f) { this._listeners.add(f); return () => this._listeners.delete(f); },
  _changed() { [...this._listeners].forEach((f) => f(this)); },

  async start() {
    if (this.active) return true;
    if (!navigator.mediaDevices?.getUserMedia) {
      this.error = 'This browser cannot use the microphone. Please use Chrome.';
      this._changed();
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      this._stream = stream;
      this._attach(Sound.ensure().createMediaStreamSource(stream));
      return true;
    } catch (e) {
      this.error = e?.name === 'NotAllowedError'
        ? 'Microphone access was blocked. Tap the icon left of the web address → Permissions → Microphone → Allow.'
        : 'Could not start the microphone: ' + (e?.message || e);
      this.active = false;
      this._changed();
      return false;
    }
  },

  // Also used by tests: listen to any audio node instead of the microphone.
  _attach(node) {
    const ctx = Sound.ensure();
    this._analyser = ctx.createAnalyser();
    this._analyser.fftSize = FRAME;
    this._analyser.smoothingTimeConstant = 0;
    node.connect(this._analyser); // not connected to the speakers: no feedback
    this._buf = new Float32Array(FRAME);
    this._half = new Float32Array(FRAME / 2);
    this._sr = ctx.sampleRate / 2;
    this._reset();
    this.active = true;
    this.error = '';
    clearInterval(this._timer);
    this._timer = setInterval(() => this._tick(), 20);
    this._changed();
  },

  stop() {
    clearInterval(this._timer);
    this._stream?.getTracks().forEach((t) => t.stop());
    this._stream = null;
    this.active = false;
    this._release();
    this._changed();
  },

  _reset() {
    this._floor = 0.003;   // background noise level (adapts)
    this._prevRms = 0;
    this._cand = null; this._candCount = 0;
    this._current = null;  // note currently sounding (already reported)
    this._armed = true;    // a new attack happened, so the next stable pitch counts as a new note
    this._peak = 0;
    this._hist = [];
  },

  _release() {
    if (this._current != null) Input.emitOff(this._current, 'mic');
    this._current = null;
  },

  _tick() {
    const a = this._analyser;
    if (!a) return;
    a.getFloatTimeDomainData(this._buf);
    const b = this._buf, d = this._half;
    let sum = 0;
    for (let i = 0; i < d.length; i++) { const v = (b[2 * i] + b[2 * i + 1]) * 0.5; d[i] = v; sum += v * v; }
    const rms = Math.sqrt(sum / d.length);
    this.level = Math.min(1, rms * 12);

    // Ignore the tablet's own sounds and voice, and forget the note in progress.
    if (Sound.isBusy() || (window.speechSynthesis && speechSynthesis.speaking)) {
      this._release();
      this._cand = null; this._candCount = 0; this._armed = true;
      this._prevRms = rms;
      return;
    }

    // Background noise tracks slowly upward and quickly downward.
    if (rms < this._floor) this._floor = this._floor * 0.8 + rms * 0.2;
    else if (this._current == null) this._floor = this._floor * 0.995 + rms * 0.005;

    const gate = Math.max(this._floor * 3, 0.004 * Math.pow(1.45, 6 - this.sensitivity));
    if (rms < gate) {
      if (this._current != null && rms < this._peak * 0.25) this._release();
      this._armed = true;
      this._cand = null; this._candCount = 0;
      this._prevRms = rms;
      return;
    }

    // A sudden jump in loudness is a new key press, even on the same note.
    // Compare the newest ~10 ms with the quietest moment of the last few checks.
    const q = d.length - 256;
    let e = 0;
    for (let i = q; i < d.length; i++) e += d[i] * d[i];
    const recent = Math.sqrt(e / 256);
    const hist = this._hist || (this._hist = []);
    const valley = hist.length ? Math.min(...hist) : recent;
    if (recent > valley * 1.7 && recent > gate * 1.2) { this._armed = true; this._cand = null; this._candCount = 0; hist.length = 0; }
    hist.push(recent);
    if (hist.length > 4) hist.shift();
    this._prevRms = rms;

    const note = this._pitch(d);
    if (note == null) return;
    if (note === this._cand) this._candCount++;
    else { this._cand = note; this._candCount = 1; }

    if (this._candCount >= 2 && (this._armed || note !== this._current)) {
      if (this._current != null) Input.emitOff(this._current, 'mic');
      this._current = note;
      this._armed = false;
      this._peak = rms;
      this.lastNote = note;
      Input.emit(note, 'mic', Math.min(1, rms * 8));
      this._changed();
    }
    if (note === this._current) this._peak = Math.max(this._peak, rms);
  },

  // YIN pitch detection → MIDI note number (or null when unsure).
  _pitch(d) {
    const sr = this._sr;
    const W = d.length / 2;
    const tMin = Math.floor(sr / HIGH_HZ), tMax = Math.min(W - 1, Math.ceil(sr / LOW_HZ));
    const diff = this._diff || (this._diff = new Float32Array(W));
    for (let t = tMin; t <= tMax; t++) {
      let s = 0;
      for (let j = 0; j < W; j++) { const x = d[j] - d[j + t]; s += x * x; }
      diff[t] = s;
    }
    // Cumulative mean normalised difference.
    let run = 0, best = -1;
    for (let t = 1; t <= tMax; t++) {
      if (t < tMin) { run += diff[t] = this._raw(d, t, W); continue; }
      run += diff[t];
      diff[t] = run > 0 ? (diff[t] * t) / run : 1;
    }
    for (let t = tMin + 1; t < tMax; t++) {
      if (diff[t] < YIN_THRESHOLD) {
        while (t + 1 < tMax && diff[t + 1] < diff[t]) t++;
        best = t;
        break;
      }
    }
    if (best < 0) return null;
    // Parabolic interpolation for a finer estimate.
    const x0 = diff[best - 1], x1 = diff[best], x2 = diff[best + 1];
    const den = x0 + x2 - 2 * x1;
    const tau = best + (den ? (x0 - x2) / (2 * den) : 0);
    const f = sr / tau;
    const m = 69 + 12 * Math.log2(f / 440);
    const n = Math.round(m);
    if (Math.abs(m - n) > 0.4) return null;
    return n;
  },

  _raw(d, t, W) {
    let s = 0;
    for (let j = 0; j < W; j++) { const x = d[j] - d[j + t]; s += x * x; }
    return s;
  },
};
