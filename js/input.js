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

  async initMidi() {
    if (!navigator.requestMIDIAccess) {
      this.midiError = 'This browser cannot use a USB keyboard. Please use Google Chrome.';
      this._status();
      return;
    }
    try {
      // Reuse one MIDI access so key presses never arrive twice.
      const first = !this._access;
      this._access ||= await navigator.requestMIDIAccess({ sysex: false });
      const access = this._access;
      const bind = () => {
        this.devices = [];
        access.inputs.forEach((inp) => {
          inp.onmidimessage = (m) => this._msg(m);
          this.devices.push(inp.name || 'USB keyboard');
        });
        this.midiConnected = this.devices.length > 0;
        this.midiError = '';
        this._status();
      };
      if (first) access.onstatechange = bind;
      bind(); // onmidimessage is a single handler per port, so rebinding never duplicates
    } catch (e) {
      this.midiError = 'Keyboard access was blocked. Allow "MIDI devices" for this site in Chrome settings.';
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
