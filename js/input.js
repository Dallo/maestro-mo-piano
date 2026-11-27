// One place where every note arrives: the USB keyboard (Web MIDI), on-screen
// touch keys, or a computer keyboard (for testing on a PC).
const noteL = new Set(), offL = new Set(), statusL = new Set(), rawL = new Set();
const sub = (set, f) => (set.add(f), () => set.delete(f));

export const Input = {
  offset: 0, // added to MIDI notes (set by "press middle C" calibration)
  midiConnected: false,
  devices: [],
  midiError: '',

  onNote: (f) => sub(noteL, f),
  onNoteOff: (f) => sub(offL, f),
  onStatus: (f) => sub(statusL, f),
  onRaw: (f) => sub(rawL, f), // raw MIDI note numbers, before offset

  emit(n, src, vel = 0.8) { [...noteL].forEach((f) => f(n, src, vel)); },
  emitOff(n, src) { [...offL].forEach((f) => f(n, src)); },
  _status() { [...statusL].forEach((f) => f(this)); },

  outputs: [],
  permission: 'unknown',
  lastError: '',

  // force: drop the old connection and scan for devices again (the "Connect keyboard" button).
  async initMidi(force = false) {
    if (!navigator.requestMIDIAccess) {
      this.midiError = 'This browser cannot use a USB keyboard. Please open the app in Google Chrome.';
      this._status();
      return;
    }
    try {
      const st = await navigator.permissions?.query({ name: 'midi' });
      this.permission = st?.state || 'unknown';
    } catch { this.permission = 'unknown'; }
    try {
      if (force && this._access) {
        this._access.onstatechange = null;
        this._access.inputs.forEach((inp) => (inp.onmidimessage = null));
        this._access = null;
      }
      // One MIDI access at a time, so key presses never arrive twice.
      const fresh = !this._access;
      if (fresh) this._access = await navigator.requestMIDIAccess({ sysex: false });
      const access = this._access;
      const bind = () => {
        if (access !== this._access) return;
        this.devices = [];
        access.inputs.forEach((inp) => {
          inp.onmidimessage = (m) => this._msg(m);
          inp.open?.().catch(() => {});
          this.devices.push(inp.name || 'USB keyboard');
        });
        this.outputs = [];
        access.outputs.forEach((o) => this.outputs.push(o.name || 'output'));
        this.midiConnected = this.devices.length > 0;
        this.midiError = this.midiConnected ? '' : 'NO_DEVICES';
        this.permission = 'granted';
        this._status();
      };
      if (fresh) access.onstatechange = bind;
      bind();
    } catch (e) {
      this.lastError = `${e?.name || ''} ${e?.message || e}`.trim();
      this.midiError = 'BLOCKED';
      this._status();
    }
  },

  _msg(m) {
    const [s, d1, d2] = m.data;
    const cmd = s & 0xf0;
    if (cmd === 0x90 && d2 > 0) {
      [...rawL].forEach((f) => f(d1));
      this.emit(d1 + this.offset, 'midi', d2 / 127);
    } else if (cmd === 0x80 || (cmd === 0x90 && d2 === 0)) {
      this.emitOff(d1 + this.offset, 'midi');
    }
  },
};

// Computer-keyboard piano for testing: A W S E D F T G Y H U J K = C4..C5, Z..M = C3..B3
const PC_KEYS = { a: 60, w: 61, s: 62, e: 63, d: 64, f: 65, t: 66, g: 67, y: 68, h: 69, u: 70, j: 71, k: 72, o: 73, l: 74, p: 75, ';': 76,
  z: 48, x: 50, c: 52, v: 53, b: 55, n: 57, m: 59 };
window.addEventListener('keydown', (e) => {
  if (e.repeat || e.target.closest?.('input, textarea, select')) return;
  const n = PC_KEYS[e.key.toLowerCase()];
  if (n != null) Input.emit(n, 'pc');
});
window.addEventListener('keyup', (e) => {
  const n = PC_KEYS[e.key?.toLowerCase()];
  if (n != null) Input.emitOff(n, 'pc');
});
