// Note helpers shared by lessons, songs and the grown-ups song editor.
export const NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const WHITE_PC = [0, 2, 4, 5, 7, 9, 11];
export const COLORS = { 0: '#ff4d6d', 2: '#ff9f1c', 4: '#ffd60a', 5: '#2ec4b6', 7: '#3a86ff', 9: '#8338ec', 11: '#ff5dc8' };

export const pc = (n) => ((n % 12) + 12) % 12;
export const isBlack = (n) => !WHITE_PC.includes(pc(n));
export const letter = (n) => NAMES[pc(n)];
export const noteColor = (n) => (isBlack(n) ? '#4a4e69' : COLORS[pc(n)]);

// "C4" -> 60, "F#3" -> 54, "Bb4" -> 70. Octave defaults to 4.
export function parseNote(tok, defOct = 4) {
  const m = /^([A-Ga-g])([#b♯♭]?)(-?\d)?$/.exec(tok.trim());
  if (!m) return null;
  const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1].toUpperCase()];
  const acc = m[2] === '#' || m[2] === '♯' ? 1 : m[2] === 'b' || m[2] === '♭' ? -1 : 0;
  const oct = m[3] !== undefined ? +m[3] : defOct;
  return 12 * (oct + 1) + base + acc;
}

// Default finger numbers for the two "home" positions.
const RIGHT_HOME = { 60: 1, 62: 2, 64: 3, 65: 4, 67: 5 };
const LEFT_HOME = { 48: 5, 50: 4, 52: 3, 53: 2, 55: 1 };
export const defaultFinger = (n, hand) => (hand === 'L' ? LEFT_HOME[n] : RIGHT_HOME[n]);

// Split lyrics into one syllable per note: words by spaces, syllables by "-".
export function syllables(text) {
  if (!text) return [];
  const out = [];
  for (const word of text.trim().split(/\s+/)) {
    const parts = word.split('-').filter(Boolean);
    parts.forEach((p, i) => out.push(i < parts.length - 1 ? p + '-' : p));
  }
  return out;
}

// Melody text: tokens like  C4  E  G4:2  F#4:0.5  R:1  with optional /finger, e.g. C4/1:2
// "|" and commas are ignored so people can write bars.
export function parseMelody(str, { hand = 'R', fingers = true, lyrics = '' } = {}) {
  const syl = syllables(lyrics);
  const notes = [];
  let li = 0;
  for (const tok of str.split(/[\s,|]+/).filter(Boolean)) {
    const m = /^([^/:]+)(?:\/(\d))?(?::([\d.]+))?$/.exec(tok);
    if (!m) throw new Error(`I don't understand "${tok}"`);
    const beats = m[3] ? parseFloat(m[3]) : 1;
    if (!(beats > 0)) throw new Error(`Bad length in "${tok}"`);
    if (/^(R|r|-|rest)$/.test(m[1])) { notes.push({ rest: true, beats }); continue; }
    const n = parseNote(m[1]);
    if (n == null) throw new Error(`"${m[1]}" isn't a note name (use C D E F G A B, like C4 or F#4)`);
    const f = m[2] ? +m[2] : fingers ? defaultFinger(n, hand) : undefined;
    notes.push({ n, beats, f, hand, lyric: syl[li++] || '' });
  }
  if (!notes.some((x) => !x.rest)) throw new Error('Add at least one note.');
  return notes;
}

// Keyboard range that fits the notes but always shows at least C3..C5.
export function fitRange(notes) {
  const ns = notes.filter((x) => !x.rest).map((x) => x.n);
  const lo = Math.min(...ns), hi = Math.max(...ns);
  const low = Math.min(48, lo - pc(lo));
  const high = Math.max(72, pc(hi) === 0 ? hi : hi + (12 - pc(hi)));
  return [low, high];
}
