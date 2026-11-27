// Friendly voice using the tablet's built-in text-to-speech.
let voice = null;
let enabled = true;
const ok = () => 'speechSynthesis' in window;

function pick() {
  const vs = speechSynthesis.getVoices();
  voice =
    vs.find((v) => /^en[-_]US/i.test(v.lang) && /female|google us english/i.test(v.name)) ||
    vs.find((v) => /^en[-_]US/i.test(v.lang)) ||
    vs.find((v) => /^en/i.test(v.lang)) ||
    null;
}

const clean = (t) => t.replace(/\p{Extended_Pictographic}|️/gu, '').replace(/\s+/g, ' ').trim();

export const Speech = {
  init() {
    if (!ok()) return;
    pick();
    speechSynthesis.onvoiceschanged = pick;
  },
  setEnabled(b) { enabled = b; if (!b) this.stop(); },
  say(text) {
    return new Promise((res) => {
      if (!enabled || !ok() || !text) return res();
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(clean(text));
      if (voice) u.voice = voice;
      u.lang = voice?.lang || 'en-US';
      u.rate = 0.92;
      u.pitch = 1.15;
      let done = false;
      const fin = () => { if (!done) { done = true; res(); } };
      u.onend = fin;
      u.onerror = fin;
      setTimeout(fin, 2000 + text.length * 90);
      speechSynthesis.speak(u);
    });
  },
  stop() { if (ok()) speechSynthesis.cancel(); },
};
