// On-screen piano: mirrors the real keyboard, shows glowing target keys with
// finger numbers, and can be played by touch.
import { Input } from './input.js';
import { isBlack, letter, noteColor } from './music.js';

export class Keyboard {
  constructor(el) {
    this.el = el;
    this.keys = new Map();
    this.low = 48;
    this.high = 72;
    this.showNames = true;
    this.touchNote = new Map(); // pointerId -> note
    el.addEventListener('pointerdown', (e) => this._down(e));
    el.addEventListener('pointermove', (e) => this._move(e));
    for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, (e) => this._up(e));
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    Input.onNote((n) => this.press(n, true));
    Input.onNoteOff((n) => this.press(n, false));
    new ResizeObserver(() => this.layout()).observe(el);
    this.build();
  }

  setRange(low, high) {
    if (isBlack(low)) low--;
    if (isBlack(high)) high++;
    if (low === this.low && high === this.high && this.keys.size) return;
    this.low = low;
    this.high = high;
    this.build();
  }

  setShowNames(b) { this.showNames = b; this.build(); }

  build() {
    this.el.innerHTML = '';
    this.keys.clear();
    const whites = [], blacks = [];
    for (let n = this.low; n <= this.high; n++) {
      const k = document.createElement('div');
      const black = isBlack(n);
      k.className = 'key ' + (black ? 'black' : 'white') + (n === 60 ? ' middle-c' : '');
      k.dataset.n = n;
      k.style.setProperty('--c', noteColor(n));
      k.innerHTML = `<span class="badge"></span>${!black && this.showNames ? `<span class="nm">${letter(n)}</span>` : ''}${n === 60 ? '<span class="star">★</span>' : ''}`;
      this.keys.set(n, k);
      (black ? blacks : whites).push(k);
    }
    this.el.append(...whites, ...blacks);
    this.layout();
  }

  layout() {
    const whites = [...this.keys.entries()].filter(([n]) => !isBlack(n));
    if (!whites.length) return;
    const w = this.el.clientWidth / whites.length;
    let i = 0;
    for (let n = this.low; n <= this.high; n++) {
      const k = this.keys.get(n);
      if (!isBlack(n)) { k.style.left = i * w + 'px'; k.style.width = w + 'px'; i++; }
      else { k.style.left = i * w - w * 0.31 + 'px'; k.style.width = w * 0.62 + 'px'; }
    }
    this.el.style.setProperty('--kw', w + 'px');
  }

  // items: [{ n, f (finger), hand: 'R'|'L', soft: bool }]
  highlight(items) {
    this.clearHighlights();
    for (const it of items) {
      const k = this.keys.get(it.n);
      if (!k) continue;
      k.classList.add(it.soft ? 'soft' : 'hl');
      const b = k.querySelector('.badge');
      if (it.f) { b.textContent = it.f; b.className = 'badge on ' + (it.hand === 'L' ? 'left' : 'right'); }
    }
  }

  clearHighlights() {
    for (const k of this.keys.values()) {
      k.classList.remove('hl', 'soft');
      const b = k.querySelector('.badge');
      b.textContent = '';
      b.className = 'badge';
    }
  }

  press(n, down) { this.keys.get(n)?.classList.toggle('down', down); }

  flash(n, cls) {
    const k = this.keys.get(n);
    if (!k) return;
    k.classList.remove(cls);
    void k.offsetWidth;
    k.classList.add(cls);
    setTimeout(() => k.classList.remove(cls), 500);
  }

  _keyAt(x, y) {
    const t = document.elementFromPoint(x, y)?.closest('.key');
    return t && this.el.contains(t) ? +t.dataset.n : null;
  }
  _down(e) {
    e.preventDefault();
    this.el.setPointerCapture?.(e.pointerId);
    const n = this._keyAt(e.clientX, e.clientY);
    if (n == null) return;
    this.touchNote.set(e.pointerId, n);
    Input.emit(n, 'touch');
  }
  _move(e) {
    if (!this.touchNote.has(e.pointerId)) return;
    const n = this._keyAt(e.clientX, e.clientY);
    const old = this.touchNote.get(e.pointerId);
    if (n == null || n === old) return;
    Input.emitOff(old, 'touch');
    this.touchNote.set(e.pointerId, n);
    Input.emit(n, 'touch');
  }
  _up(e) {
    const n = this.touchNote.get(e.pointerId);
    if (n == null) return;
    this.touchNote.delete(e.pointerId);
    Input.emitOff(n, 'touch');
  }
}
