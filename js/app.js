import { Sound } from './audio.js';
import { Speech } from './speech.js';
import { Input } from './input.js';
import { Mic } from './mic.js';
import { APP_VERSION, autoUpdate, hardRefresh, latestVersion } from './update.js';
import { Keyboard } from './keyboard.js';
import { handSVG } from './hand.js';
import { LESSONS, SONGS_UNLOCK_AFTER } from './lessons.js';
import { SONGS, LEVELS } from './songs.js';
import { parseMelody, fitRange, letter, noteColor, pc, defaultFinger } from './music.js';

/* ---------------- storage ---------------- */
const KEY = 'maestro-mo.v1';
const defaults = () => ({
  name: '', voice: true, appSound: false, names: true, anyOctave: true, offset: 0, mic: true, micSens: 5,
  lessons: {}, songs: {}, stickers: [], unlockAll: false, custom: [],
});
const store = (() => {
  try { return { ...defaults(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return defaults(); }
})();
const save = () => localStorage.setItem(KEY, JSON.stringify(store));

const STICKERS = ['🦁', '🐯', '🐘', '🦒', '🐵', '🦓', '🐬', '🦄', '🐲', '🚀', '🌈', '🍦', '🎈', '🏆', '🦖', '🐙', '🦋', '🐢', '🎸', '🥁', '🐧', '🦊', '🐼', '🍩', '🌟', '🎺', '🦕', '🐳', '🍉', '🏎️'];

/* ---------------- tiny DOM helper ---------------- */
function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'html') e.innerHTML = v;
    else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c));
  return e;
}
const $ = (s) => document.querySelector(s);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const kidName = () => store.name.trim();
const PRAISE = ['Great job!', 'You did it!', 'Super!', 'Awesome!', 'Way to go!', 'Fantastic!', 'Yes!'];

/* ---------------- cancellable "runs" ---------------- */
const CANCEL = Symbol('cancel');
class Run {
  constructor() { this.cancelled = false; this.pending = new Set(); }
  wait(setup) {
    return new Promise((resolve, reject) => {
      if (this.cancelled) return reject(CANCEL);
      let cleanup = () => {};
      const entry = { cancel: () => { cleanup(); reject(CANCEL); } };
      this.pending.add(entry);
      const done = (v) => { cleanup(); this.pending.delete(entry); resolve(v); };
      cleanup = setup(done) || (() => {});
    });
  }
  sleep(ms) { return this.wait((done) => { const t = setTimeout(done, ms); return () => clearTimeout(t); }); }
  // A sub-run (e.g. a demo tune) that stops when its parent stops.
  child() {
    const c = new Run();
    if (this.cancelled) c.cancel();
    else this.wait(() => () => {}).catch(() => c.cancel());
    return c;
  }
  cancel() { this.cancelled = true; this.pending.forEach((e) => e.cancel()); this.pending.clear(); }
}
let run = null;
function newRun() { run?.cancel(); Speech.stop(); run = new Run(); return run; }
const swallow = (e) => { if (e !== CANCEL) console.error(e); };

/* ---------------- shell ---------------- */
const stage = $('#stage');
const kb = new Keyboard($('#kb'));
kb.setShowNames(store.names);
Input.offset = store.offset;
Speech.setEnabled(store.voice);

// Touch and computer keys make sound on the tablet. The real keyboard makes its own sound
// (heard by the mic or sent over USB), so it is only echoed if a grown-up turns that on.
Input.onNote((n, src, vel) => {
  if (src === 'touch' || src === 'pc') Sound.play(n, 0.8, 0, 0.8);
  else if (src === 'midi' && store.appSound) Sound.play(n, 0.8, 0, vel);
});

function totalStars() {
  return Object.values(store.lessons).reduce((a, b) => a + b, 0) + Object.values(store.songs).reduce((a, b) => a + b, 0);
}
function updateBar() {
  $('#starcount').textContent = totalStars();
  const chip = $('#midi');
  if (Input.midiConnected) { chip.textContent = '🎹 Keyboard ready'; chip.className = 'chip ok'; }
  else if (Mic.active) { chip.textContent = '🎤 Listening'; chip.className = 'chip ok'; }
  else if (store.mic && Mic.error) { chip.textContent = '⚠️ Microphone off: tap'; chip.className = 'chip warn'; }
  else if (Input.midiError === 'BLOCKED') { chip.textContent = '⚠️ Keyboard blocked: tap'; chip.className = 'chip warn'; }
  else if (Input.midiError && Input.midiError !== 'NO_DEVICES') { chip.textContent = '⚠️ Use Chrome'; chip.className = 'chip warn'; }
  else { chip.textContent = '🔌 Plug in keyboard'; chip.className = 'chip'; }
}
Input.onStatus(updateBar);
Mic.onChange(updateBar);
$('#midi').addEventListener('click', () => {
  if (Input.midiConnected) return;
  if (store.mic && !Mic.active) Mic.start();
  else Input.initMidi(true);
});
// Keep looking for the keyboard while it isn't found (only once access has been allowed, so Chrome never nags).
setInterval(() => {
  if (!document.getElementById('startscreen') && !Input.midiConnected && Input.permission === 'granted' && document.visibilityState === 'visible') Input.initMidi(true);
}, 4000);

function screen({ title = '', back = null, keyboard = false, range = [48, 72] }) {
  newRun();
  stage.innerHTML = '';
  $('#title').textContent = title;
  const b = $('#back');
  b.hidden = !back;
  b.onclick = back;
  document.body.classList.toggle('with-kb', keyboard);
  kb.clearHighlights();
  if (keyboard) kb.setRange(range[0], range[1]);
  updateBar();
  return run;
}

/* ---------------- home ---------------- */
function home() {
  screen({ title: "Maestro Mo's Piano" });
  const name = kidName();
  const songsOpen = songsUnlocked();
  stage.append(
    h('div', { class: 'home' },
      h('div', { class: 'hello' }, h('span', { class: 'mo' }, '🦉'), h('h1', {}, name ? `Hi, ${name}!` : 'Hi, piano star!')),
      h('div', { class: 'tiles' },
        h('button', { class: 'tile t-lessons', onclick: lessonsMenu }, h('span', { class: 'big' }, '🎓'), 'Lessons'),
        h('button', { class: 'tile t-songs' + (songsOpen ? '' : ' locked'), onclick: songsMenu }, h('span', { class: 'big' }, songsOpen ? '🎵' : '🔒'), 'Songs'),
        h('button', { class: 'tile t-stickers', onclick: stickersScreen }, h('span', { class: 'big' }, '🏆'), 'Stickers'),
      ),
      h('button', { class: 'grownups', onclick: parentGate }, '⚙️ Grown-ups'),
    ),
  );
  Speech.say(name ? `Hi ${name}! What do you want to play?` : 'Hi! What do you want to play?');
}

/* ---------------- lessons ---------------- */
const lessonUnlocked = (i) => store.unlockAll || i === 0 || (store.lessons[LESSONS[i - 1].id] || 0) > 0;
const songsUnlocked = () => store.unlockAll || (store.lessons[SONGS_UNLOCK_AFTER] || 0) > 0;
const starsRow = (n, max = 3) => h('div', { class: 'stars' }, ...Array.from({ length: max }, (_, i) => h('span', { class: i < n ? 'on' : '' }, '★')));

function lessonsMenu() {
  screen({ title: 'Lessons', back: home });
  const grid = h('div', { class: 'cards' });
  LESSONS.forEach((L, i) => {
    const open = lessonUnlocked(i);
    const done = store.lessons[L.id] || 0;
    const next = open && !done && (i === 0 || store.lessons[LESSONS[i - 1].id]);
    grid.append(h('button', {
      class: 'card' + (open ? '' : ' locked') + (next ? ' next' : ''),
      onclick: () => (open ? playLesson(i) : Speech.say('Finish the lesson before this one to open it!')),
    }, h('span', { class: 'num' }, i + 1), h('span', { class: 'big' }, open ? L.emoji : '🔒'), h('span', { class: 'lbl' }, L.title), starsRow(done)));
  });
  stage.append(grid);
}

async function playLesson(i) {
  const L = LESSONS[i];
  const r = screen({ title: L.title, back: lessonsMenu, keyboard: true, range: L.range });
  const dots = h('div', { class: 'dots' }, ...L.steps.map(() => h('span')));
  const card = h('div', { class: 'step' });
  stage.append(dots, card);
  try {
    for (let s = 0; s < L.steps.length; s++) {
      [...dots.children].forEach((d, j) => (d.className = j < s ? 'done' : j === s ? 'cur' : ''));
      await runStep(r, L.steps[s], card);
    }
    const first = !store.lessons[L.id];
    store.lessons[L.id] = 3;
    const sticker = first ? giveSticker() : null;
    save();
    const choice = await celebrate(r, { stars: 3, text: `You finished “${L.title}”!`, sticker,
      buttons: [i + 1 < LESSONS.length ? ['Next lesson ➡️', 'next'] : ['Play songs 🎵', 'songs'], ['Home 🏠', 'home']] });
    if (choice === 'next') playLesson(i + 1);
    else if (choice === 'songs') songsMenu();
    else home();
  } catch (e) { swallow(e); }
}

// Turn "C4/1 D4:2" into note objects for a lesson step.
function stepNotes(step) {
  const hand = step.hand || 'R';
  const notes = parseMelody(step.seq, { hand, fingers: step.fingers !== false });
  if (step.mixed) notes.forEach((x, i) => (x.hand = step.mixed[i]));
  return notes;
}

function showKeys(step) {
  if (!step.show) return;
  const items = [];
  if (typeof step.show === 'function') {
    for (let n = kb.low; n <= kb.high; n++) if (step.show(n)) items.push({ n });
  } else for (const [n, f] of step.show) items.push({ n, f, hand: step.hand || 'R' });
  kb.highlight(items);
}

function stepCard(card, { pic, picHtml, text, buttons = [] }) {
  card.innerHTML = '';
  card.append(
    h('div', { class: 'pic', html: picHtml || '' }, picHtml ? null : pic || '🦉'),
    h('div', { class: 'words' },
      h('p', { class: 'say' }, text),
      h('div', { class: 'btns' },
        h('button', { class: 'btn ghost', onclick: () => Speech.say(text) }, '🔊'),
        ...buttons)),
  );
}

function nextButton(done, label = 'Next ▶') {
  return h('button', { class: 'btn go', onclick: () => { Sound.sfx('ding'); done(); } }, label);
}

async function runStep(r, step, card) {
  kb.clearHighlights();
  if (step.t === 'say' || step.t === 'hand') {
    const demo = step.demo ? parseMelody(step.demo, { fingers: false }) : null;
    let sub = null;
    const replay = () => {
      if (!demo) return;
      sub?.cancel();
      sub = r.child();
      listenSeq(sub, demo, { bpm: 150 }).then(() => showKeys(step)).catch(swallow);
    };
    let over = false;
    await r.wait((done) => {
      const finish = done;
      done = () => { over = true; sub?.cancel(); finish(); };
      stepCard(card, {
        pic: step.pic,
        picHtml: step.t === 'hand' ? handSVG(step.side, step.active) : null,
        text: step.text,
        buttons: [demo && h('button', { class: 'btn', onclick: replay }, '🎶 Listen'), nextButton(done)],
      });
      showKeys(step);
      Speech.say(step.text).then(() => !over && !r.cancelled && demo && replay());
    });
    kb.clearHighlights();
  } else if (step.t === 'find') {
    let got = 0;
    const counter = h('div', { class: 'count' });
    const paint = () => { counter.innerHTML = ''; for (let i = 0; i < step.count; i++) counter.append(h('span', { class: i < got ? 'on' : '' }, '●')); };
    stepCard(card, { pic: step.pic, text: step.text });
    card.querySelector('.words').append(counter);
    paint();
    Speech.say(step.text);
    await r.wait((done) => {
      let hintT = null;
      const hint = () => {
        if (!step.hint) return;
        const items = [];
        for (let n = kb.low; n <= kb.high; n++) if (step.hint(n)) items.push({ n });
        kb.highlight(items);
      };
      const arm = () => { clearTimeout(hintT); hintT = setTimeout(hint, 7000); };
      arm();
      const off = Input.onNote((n) => {
        if (step.test(n)) {
          got++;
          kb.flash(n, 'good');
          paint();
          if (got >= step.count) { clearTimeout(hintT); setTimeout(done, 350); }
        } else {
          kb.flash(n, 'bad');
          hint();
        }
        arm();
      });
      return () => { off(); clearTimeout(hintT); };
    });
    await praise(r);
  } else if (step.t === 'play') {
    const notes = stepNotes(step);
    stepCard(card, { pic: step.pic || '🎹', text: step.text });
    const laneBox = h('div', { class: 'lane-box small' });
    card.querySelector('.words').append(laneBox);
    const lane = makeLane(laneBox, notes);
    Speech.say(step.text);
    await followSeq(r, notes, { lane, mode: 'follow', exact: true });
    await praise(r);
  } else if (step.t === 'listen') {
    const notes = stepNotes(step);
    const laneBox = h('div', { class: 'lane-box small' });
    let sub = null, over = false;
    await r.wait((done) => {
      const lane = makeLane(laneBox, notes);
      const go = () => { sub?.cancel(); sub = r.child(); listenSeq(sub, notes, { lane, bpm: step.bpm || 100 }).catch(swallow); };
      const next = () => { over = true; sub?.cancel(); done(); };
      stepCard(card, { pic: '👂', text: step.text, buttons: [h('button', { class: 'btn', onclick: go }, '🔁 Again'), nextButton(next)] });
      card.querySelector('.words').append(laneBox);
      Speech.say(step.text).then(() => !over && !r.cancelled && !sub && go());
    });
    kb.clearHighlights();
  }
}

async function praise(r) {
  kb.clearHighlights();
  Sound.sfx('yay');
  const p = pick(PRAISE);
  const pop = h('div', { class: 'praise' }, p);
  stage.append(pop);
  Speech.say(p);
  await r.sleep(1200);
  pop.remove();
}

/* ---------------- note lane ---------------- */
function makeLane(container, notes) {
  const lane = h('div', { class: 'lane' });
  const cols = notes.map((x) => {
    const bub = h('div', { class: 'bub' + (x.rest ? ' rest' : '') + (x.hand === 'L' ? ' lh' : '') });
    bub.style.setProperty('--c', x.rest ? '#d9d9e3' : noteColor(x.n));
    bub.style.width = 50 + (Math.max(x.beats, 1) - 1) * 26 + 'px';
    if (x.rest) bub.textContent = '·';
    else {
      bub.append(h('span', { class: 'nm' }, letter(x.n)));
      if (x.f) bub.append(h('span', { class: 'fg' }, x.f));
    }
    const col = h('div', { class: 'col' }, bub, h('div', { class: 'ly' }, x.lyric || ''));
    lane.append(col);
    return col;
  });
  container.append(lane);
  return {
    setCurrent(i) {
      cols.forEach((c, j) => c.classList.toggle('cur', j === i));
      const c = cols[i];
      if (c) lane.scrollTo({ left: c.offsetLeft - lane.clientWidth / 2 + c.clientWidth / 2, behavior: 'smooth' });
    },
    markDone(i) { cols[i]?.classList.add('done'); },
    reset() { cols.forEach((c) => c.classList.remove('done', 'cur')); lane.scrollTo({ left: 0 }); },
  };
}

const matches = (played, target, exact) => played === target || (!exact && store.anyOctave && pc(played) === pc(target));

// Wait for the child to play each note. mode: 'follow' (key glows) or 'alone' (hint after a pause).
// exact: the precise key is required (lessons that teach hand position), even in easy mode.
async function followSeq(r, notes, { lane, mode = 'follow', exact = false }) {
  let mistakes = 0;
  let lastNag = 0;
  for (let i = 0; i < notes.length; i++) {
    const x = notes[i];
    if (x.rest) { lane?.markDone(i); continue; }
    lane?.setCurrent(i);
    const showHint = () => kb.highlight([{ n: x.n, f: x.f, hand: x.hand }]);
    if (mode === 'follow') showHint(); else kb.clearHighlights();
    await r.wait((done) => {
      let hintT = mode === 'alone' ? setTimeout(showHint, 4000) : null;
      const off = Input.onNote((n, src) => {
        // The microphone can mistake the octave, so any octave counts for it.
        if (matches(n, x.n, exact && src !== 'mic')) { kb.flash(n, 'good'); done(); return; }
        mistakes++;
        kb.flash(n, 'bad');
        if (exact && pc(n) === pc(x.n) && Date.now() - lastNag > 4000) {
          lastNag = Date.now();
          Speech.say(`Right letter! Now find the ${letter(x.n)} ${x.n >= 60 && x.n < 72 ? 'next to the star' : 'that glows'}.`);
          return;
        }
        if (mode === 'alone') { clearTimeout(hintT); hintT = setTimeout(showHint, 1500); }
        const now = Date.now();
        if (now - lastNag > 8000) {
          lastNag = now;
          Speech.say(pick(mode === 'follow' ? ['Find the glowing key!', 'Look for the shiny key!', 'Almost! Find the light.'] : ['Oops, try again!', 'Almost!', 'Keep going!']));
        }
      });
      return () => { off(); clearTimeout(hintT); };
    });
    lane?.markDone(i);
  }
  kb.clearHighlights();
  return mistakes;
}

// Mo plays the notes with lights.
async function listenSeq(r, notes, { lane, bpm = 100 } = {}) {
  const beat = 60 / bpm;
  lane?.reset();
  for (let i = 0; i < notes.length; i++) {
    const x = notes[i];
    const dur = x.beats * beat;
    lane?.setCurrent(i);
    if (x.rest) kb.clearHighlights();
    else { kb.highlight([{ n: x.n, f: x.f, hand: x.hand }]); Sound.play(x.n, dur * 0.9); }
    await r.sleep(dur * 1000);
    lane?.markDone(i);
  }
  kb.clearHighlights();
}

/* ---------------- songs ---------------- */
function allSongs() {
  return [...SONGS, ...store.custom.map((c) => ({ ...c, custom: true }))];
}
function songNotes(s) {
  return parseMelody(s.notes, { hand: s.hand || 'R', fingers: s.fingers !== false, lyrics: s.lyrics || '' });
}

function songsMenu() {
  if (!songsUnlocked()) {
    Speech.say('Finish the lesson Right Hand Home to open the songs!');
    const t = document.querySelector('.t-songs');
    t?.classList.add('shake');
    setTimeout(() => t?.classList.remove('shake'), 600);
    return;
  }
  screen({ title: 'Songs', back: home });
  const wrap = h('div', { class: 'songlist' });
  const groups = [[1, 2, 3].map((lv) => [LEVELS[lv], allSongs().filter((s) => !s.custom && s.level === lv)]), [['🎼 Our songs', allSongs().filter((s) => s.custom)]]].flat();
  for (const [label, list] of groups) {
    if (!list.length) continue;
    wrap.append(h('h2', {}, label));
    const grid = h('div', { class: 'cards' });
    for (const s of list) {
      grid.append(h('button', { class: 'card', onclick: () => songScreen(s) },
        h('span', { class: 'big' }, s.emoji || '🎼'), h('span', { class: 'lbl' }, s.title), starsRow(store.songs[s.id] || 0)));
    }
    wrap.append(grid);
  }
  stage.append(wrap);
}

function songScreen(s, mode = null) {
  let notes;
  try { notes = songNotes(s); } catch (e) { alert('This song has a mistake in its notes: ' + e.message); return songsMenu(); }
  const r = screen({ title: s.title, back: songsMenu, keyboard: true, range: fitRange(notes) });
  const laneBox = h('div', { class: 'lane-box' });
  const lane = makeLane(laneBox, notes);
  const modes = h('div', { class: 'modes' },
    h('button', { class: 'mode m-listen', onclick: () => songScreen(s, 'listen') }, h('span', { class: 'big' }, '👂'), 'Listen'),
    h('button', { class: 'mode m-follow', onclick: () => songScreen(s, 'follow') }, h('span', { class: 'big' }, '🐢'), 'Follow the lights'),
    h('button', { class: 'mode m-alone', onclick: () => songScreen(s, 'alone') }, h('span', { class: 'big' }, '🚀'), 'Play by myself'),
  );
  stage.append(laneBox);
  if (!mode) {
    stage.append(modes);
    Speech.say(`${s.title}! First listen, then follow the lights, then play it by yourself!`);
    return;
  }
  [...modes.children].forEach((b) => b.classList.toggle('sel', b.classList.contains('m-' + mode)));
  modes.classList.add('compact');
  stage.append(modes);
  (async () => {
    try {
      if (mode === 'listen') {
        Speech.say('Listen and watch the lights!');
        await r.sleep(1800);
        await listenSeq(r, notes, { lane, bpm: s.bpm || 100 });
        await r.sleep(500);
        Speech.say('Now you try! Press follow the lights.');
        modes.querySelector('.m-follow').classList.add('pulse');
        return;
      }
      Speech.say(mode === 'follow' ? 'Play the glowing keys!' : 'Play it by yourself. You can do it!');
      const mistakes = await followSeq(r, notes, { lane, mode });
      const stars = mode === 'follow' ? 2 : mistakes <= 2 ? 3 : mistakes <= 8 ? 2 : 1;
      const prev = store.songs[s.id] || 0;
      const better = stars > prev;
      if (better) store.songs[s.id] = stars;
      const sticker = better ? giveSticker() : null;
      save();
      const msg = mode === 'follow' ? 'You played the whole song! Now try it by yourself for 3 stars!' : `You played “${s.title}” by yourself!`;
      const c = await celebrate(r, { stars, text: msg, sticker,
        buttons: mode === 'follow' ? [['Play by myself 🚀', 'alone'], ['Again 🔁', 'again'], ['More songs 🎵', 'list']] : [['Again 🔁', 'again'], ['More songs 🎵', 'list']] });
      if (c === 'alone') songScreen(s, 'alone');
      else if (c === 'again') songScreen(s, mode);
      else songsMenu();
    } catch (e) { swallow(e); }
  })();
}

/* ---------------- rewards ---------------- */
function giveSticker() {
  const next = STICKERS.find((x) => !store.stickers.includes(x));
  if (!next) return null;
  store.stickers.push(next);
  return next;
}

function celebrate(r, { stars, text, sticker, buttons }) {
  return r.wait((done) => {
    const name = kidName();
    const ov = h('div', { class: 'celebrate' },
      h('div', { class: 'confetti' }, ...Array.from({ length: 40 }, (_, i) => {
        const c = h('i');
        c.style.left = Math.random() * 100 + '%';
        c.style.background = pick(['#ff4d6d', '#ffd60a', '#3a86ff', '#2ec4b6', '#8338ec', '#ff9f1c']);
        c.style.animationDelay = Math.random() * 0.8 + 's';
        c.style.animationDuration = 1.8 + Math.random() * 1.5 + 's';
        return c;
      })),
      h('div', { class: 'cbox' },
        h('div', { class: 'bigstars' }, ...[0, 1, 2].map((i) => h('span', { class: i < stars ? 'on' : '', style: `animation-delay:${0.2 + i * 0.25}s` }, '★'))),
        h('h2', {}, (name ? `${pick(PRAISE)} ${name}!` : pick(PRAISE))),
        h('p', {}, text),
        sticker && h('div', { class: 'newsticker' }, h('span', {}, sticker), 'New sticker!'),
        h('div', { class: 'btns' }, ...buttons.map(([label, val], i) => h('button', { class: 'btn' + (i === 0 ? ' go' : ''), onclick: () => done(val) }, label))),
      ));
    document.body.append(ov);
    kb.clearHighlights();
    Sound.sfx('yay');
    Speech.say(`${name ? pick(PRAISE) + ' ' + name + '! ' : ''}${text}${sticker ? ' You got a new sticker!' : ''}`);
    return () => ov.remove();
  });
}

function stickersScreen() {
  screen({ title: 'My Stickers', back: home });
  const got = store.stickers.length;
  stage.append(
    h('div', { class: 'stickerpage' },
      h('p', { class: 'sub' }, `${got} stickers and ${totalStars()} stars!`),
      h('div', { class: 'stickers' }, ...STICKERS.map((s) => h('div', { class: 'stk' + (store.stickers.includes(s) ? '' : ' empty') }, store.stickers.includes(s) ? s : '?')))));
  Speech.say(got ? `You have ${got} stickers! Keep playing to get more!` : 'Finish lessons and songs to win stickers!');
}

/* ---------------- grown-ups ---------------- */
function parentGate() {
  const a = 3 + Math.floor(Math.random() * 7), b = 3 + Math.floor(Math.random() * 7);
  const v = prompt(`Grown-ups only: what is ${a} × ${b}?`);
  if (v != null && +v === a * b) parentScreen();
}

function micSection() {
  const status = h('p', { class: 'status' });
  const bar = h('div', { class: 'meter-fill' });
  const heard = h('div', { class: 'heard' }, '–');
  const paint = () => {
    status.textContent = !store.mic ? 'Microphone listening is off.'
      : Mic.active ? '✅ Listening. Play one key at a time and watch the note below.'
      : Mic.error ? '❌ ' + Mic.error : '⏳ Starting the microphone…';
  };
  paint();
  const offChange = Mic.onChange(paint);
  const offNote = Input.onNote((n, src) => {
    if (src !== 'mic') return;
    heard.textContent = `${letter(n)}${Math.floor(n / 12) - 1}`;
    heard.style.color = noteColor(n);
    heard.classList.remove('pop'); void heard.offsetWidth; heard.classList.add('pop');
  });
  const meter = setInterval(() => (bar.style.width = Math.round(Mic.level * 100) + '%'), 80);
  run.wait(() => () => { offChange(); offNote(); clearInterval(meter); }).catch(() => {});

  const sens = h('input', { type: 'range', min: 1, max: 10, value: store.micSens,
    oninput: (e) => { store.micSens = Mic.sensitivity = +e.target.value; save(); } });

  return h('section', {},
    h('h2', {}, '🎤 Listen with the microphone'),
    h('label', { class: 'row' },
      h('input', { type: 'checkbox', checked: store.mic, onchange: (e) => {
        store.mic = e.target.checked; save();
        if (store.mic) Mic.start(); else Mic.stop();
        paint(); updateBar();
      } }),
      'The tablet listens to the piano to hear which key was played'),
    status,
    h('div', { class: 'miclive' }, h('div', { class: 'meter' }, bar), h('span', { class: 'muted' }, 'Heard:'), heard),
    h('label', { class: 'row' }, 'Sensitivity: 🔇', sens, '🔊'),
    h('div', { class: 'btns' }, h('button', { class: 'btn', onclick: () => { Mic.stop(); Mic.start(); } }, '🔄 Restart microphone')),
    h('details', { class: 'help' },
      h('summary', {}, '💡 Tips for good listening'),
      h('ol', { html:
        '<li>Put the tablet <b>close to the keyboard’s speakers</b>, with the tablet’s microphone side facing the keyboard.</li>' +
        '<li>Set the keyboard volume to <b>medium</b>, with the <b>Piano</b> sound, and turn off rhythms, demos and the accompaniment.</li>' +
        '<li>A <b>quiet room</b> works best (no TV).</li>' +
        '<li>Play <b>one key at a time</b>, and let go before the next one.</li>' +
        '<li>If it misses notes, move the slider toward 🔊. If it hears notes nobody played, move it toward 🔇.</li>' +
        '<li>If the note shown is the right letter but a different number (e.g. C5 instead of C4), that is fine: the app accepts it.</li>' })));
}

function parentScreen() {
  screen({ title: 'Grown-ups', back: home });
  const toggle = (key, label, after) => h('label', { class: 'row' },
    h('input', { type: 'checkbox', checked: store[key], onchange: (e) => { store[key] = e.target.checked; save(); after?.(); } }), label);

  const status = h('p', { class: 'status' });
  const log = h('div', { class: 'notelog' });
  const diag = h('div', { class: 'diag' });
  const paintStatus = () => {
    const e = Input.midiError;
    status.textContent = Input.midiConnected ? `✅ Connected: ${Input.devices.join(', ')}`
      : e === 'BLOCKED' ? '❌ Chrome is blocking keyboard access for this app. See step 2 below.'
      : e === 'NO_DEVICES' ? '❌ Chrome allowed access, but sees no keyboard on the USB cable.'
      : e ? '❌ ' + e
      : '⏳ Checking… tap “Connect keyboard”.';
    const ua = navigator.userAgent;
    const browser = /SamsungBrowser/.test(ua) ? 'Samsung Internet ❌ (use Chrome)' : /EdgA|Edg\//.test(ua) ? 'Edge' : /Firefox/.test(ua) ? 'Firefox ❌ (use Chrome)' : /Chrome\/(\d+)/.test(ua) ? `Chrome ${RegExp.$1} ✅` : 'Unknown';
    const rows = [
      ['Browser', browser],
      ['Keyboard support in browser', navigator.requestMIDIAccess ? 'yes ✅' : 'no ❌'],
      ['Permission', { granted: 'allowed ✅', denied: 'blocked ❌', prompt: 'not asked yet' }[Input.permission] || Input.permission],
      ['Keyboards found', Input.devices.length ? Input.devices.join(', ') : 'none'],
      ['Other USB music ports', Input.outputs.length ? Input.outputs.join(', ') : 'none'],
      ['Installed app', matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches ? 'yes' : 'no (browser tab)'],
    ];
    if (Input.lastError) rows.push(['Error', Input.lastError]);
    diag.innerHTML = '';
    diag.append(h('table', {}, ...rows.map(([k, v]) => h('tr', {}, h('td', {}, k), h('td', {}, v)))));
  };
  paintStatus();
  const offStatus = Input.onStatus(paintStatus);
  const offNote = Input.onNote((n, src) => {
    log.prepend(h('span', {}, `${letter(n)}${Math.floor(n / 12) - 1} (${src})`));
    while (log.children.length > 12) log.lastChild.remove();
  });
  run.wait(() => () => { offStatus(); offNote(); }).catch(() => {});

  const calibrate = h('button', { class: 'btn', onclick: async () => {
    calibrate.textContent = '👉 Press MIDDLE C on the keyboard now…';
    const raw = await run.wait((done) => Input.onRaw(done)).catch(() => null);
    if (raw == null) return;
    store.offset = 60 - raw;
    Input.offset = store.offset;
    save();
    calibrate.textContent = `✅ Saved (offset ${store.offset >= 0 ? '+' : ''}${store.offset}). Tap to redo.`;
  } }, '🎯 Calibrate middle C');

  // custom songs
  const f = { title: h('input', { placeholder: 'Song title', maxlength: 40 }), emoji: h('input', { placeholder: '🦁', maxlength: 4, class: 'emoji-in' }),
    notes: h('textarea', { rows: 3, placeholder: 'E4 D4 C4:2 | E4 D4 C4:2' }), lyrics: h('textarea', { rows: 2, placeholder: 'Hot cross buns! Hot cross buns! (optional, use - to split syllables)' }),
    hand: h('select', {}, h('option', { value: 'R' }, 'Right hand'), h('option', { value: 'L' }, 'Left hand')),
    bpm: h('input', { type: 'number', value: 100, min: 40, max: 200 }) };
  const err = h('p', { class: 'err' });
  const readForm = () => ({ title: f.title.value.trim() || 'My song', emoji: f.emoji.value.trim() || '🎼', notes: f.notes.value, lyrics: f.lyrics.value.trim(), hand: f.hand.value, bpm: +f.bpm.value || 100, level: 2 });
  const check = (s) => {
    const notes = parseMelody(s.notes, { hand: s.hand, lyrics: s.lyrics });
    const n = notes.filter((x) => !x.rest).length;
    const syl = s.lyrics ? notes.filter((x) => x.lyric).length : 0;
    err.textContent = s.lyrics && syl < n ? `⚠️ ${n} notes but only ${syl} lyric syllables. It still works, but lyrics will be missing at the end.` : `✅ ${n} notes look good.`;
    return notes;
  };
  const customList = h('div', { class: 'customlist' });
  const paintCustom = () => {
    customList.innerHTML = '';
    store.custom.forEach((s, i) => customList.append(h('div', { class: 'row' }, `${s.emoji} ${s.title}`,
      h('button', { class: 'btn small', onclick: () => { if (confirm(`Delete “${s.title}”?`)) { store.custom.splice(i, 1); save(); paintCustom(); } } }, 'Delete'))));
    if (!store.custom.length) customList.append(h('p', { class: 'muted' }, 'No songs added yet.'));
  };
  paintCustom();

  stage.append(h('div', { class: 'parent' },
    h('section', {},
      h('h2', {}, '👦 Child'),
      h('label', { class: 'row' }, 'Name (stays on this tablet only): ',
        h('input', { value: store.name, maxlength: 20, oninput: (e) => { store.name = e.target.value; save(); } }))),
    micSection(),
    h('section', {},
      h('h2', {}, '🎹 USB keyboard connection'),
      h('p', { class: 'muted' }, 'Only for keyboards with USB-MIDI. Keyboards like the MyLek MY61KB use the microphone above instead.'),
      status,
      h('p', { class: 'muted' }, 'Play keys on the piano: they should appear here.'),
      log,
      h('div', { class: 'btns' },
        h('button', { class: 'btn', onclick: () => { status.textContent = 'Connecting…'; Input.initMidi(true); } }, '🔄 Connect keyboard'),
        calibrate),
      h('details', { class: 'help' },
        h('summary', {}, '🔧 Not connecting? Details and fixes'),
        diag,
        h('ol', { html:
          '<li><b>Use Chrome.</b> The app must be opened in Google Chrome or installed from Chrome.</li>' +
          '<li><b>Allow access:</b> tap the icon left of the web address (or Chrome ⋮ → Settings → Site settings → <i>MIDI devices</i>) and set this site to <b>Allow</b>.</li>' +
          '<li><b>Fully close the app</b> (swipe it away from recent apps) with the keyboard already plugged in and switched on, then open it again.</li>' +
          '<li>When you plug in, Android may show a <b>“USB” pop-up or notification</b>. Choose <b>MIDI</b> if offered, and do not choose charging-only.</li>' +
          '<li>Some tablets need <b>OTG</b> switched on: Android Settings → search “OTG”.</li>' +
          '<li>Check the <b>keyboard’s USB port</b>: it must be the square “USB to Host” port, not a USB-A “USB to Device” port for memory sticks. Some keyboards also need a <b>MIDI / USB setting</b> turned on.</li>' +
          '<li>If “Other USB music ports” shows something but “Keyboards found” shows none, the keyboard is connected but not sending notes: check its MIDI settings.</li>' })),
      h('p', { class: 'muted' }, 'Calibrate only if the screen shows a different note than the key pressed. Tip: put a small sticker on the real middle C!')),
    h('section', {},
      h('h2', {}, '⚙️ Settings'),
      toggle('voice', 'Voice reads instructions out loud', () => Speech.setEnabled(store.voice)),
      toggle('anyOctave', 'Easy mode: the right note in any octave counts'),
      toggle('names', 'Show letter names on the on-screen keys', () => kb.setShowNames(store.names)),
      toggle('appSound', 'Tablet also makes sound when the keyboard is played (usually off)'),
      toggle('unlockAll', 'Unlock all lessons and songs')),
    h('section', {},
      h('h2', {}, '🎼 Add a song'),
      h('p', { class: 'muted', html: 'Type notes from any beginner songbook, separated by spaces. Middle C is <b>C4</b>; the C above it is <b>C5</b>. ' +
        'Sharps: <b>F#4</b>, flats: <b>Bb4</b>. Length: add <b>:2</b> for a long note, <b>:0.5</b> for a quick one. Rest: <b>R</b>. ' +
        'Example (Hot Cross Buns): <code>E4 D4 C4:2 E4 D4 C4:2</code>. Songs in the C D E F G area are easiest for beginners.' }),
      h('div', { class: 'formgrid' }, f.emoji, f.title, f.hand, h('label', {}, 'Speed ', f.bpm)),
      f.notes, f.lyrics, err,
      h('div', { class: 'btns' },
        h('button', { class: 'btn', onclick: () => { try { const n = check(readForm()); listenSeq(run, n, { bpm: +f.bpm.value || 100 }).catch(swallow); } catch (e) { err.textContent = '❌ ' + e.message; } } }, '▶ Test it'),
        h('button', { class: 'btn go', onclick: () => {
          try { const s = readForm(); check(s); store.custom.push({ ...s, id: 'c' + Date.now() }); save(); paintCustom(); f.title.value = f.notes.value = f.lyrics.value = f.emoji.value = ''; err.textContent = '✅ Saved! It is in Songs → Our songs.'; }
          catch (e) { err.textContent = '❌ ' + e.message; }
        } }, '💾 Save song')),
      h('h3', {}, 'Added songs'), customList),
    h('section', {},
      h('h2', {}, '🧹 Progress'),
      (() => {
        const info = h('p', { class: 'muted' }, `App version ${APP_VERSION}. Checking for updates…`);
        latestVersion().then((v) => {
          info.textContent = v == null ? `App version ${APP_VERSION} (offline, can't check for updates).`
            : v > APP_VERSION ? `App version ${APP_VERSION}: version ${v} is available. Tap Update app now.`
            : `App version ${APP_VERSION}: up to date ✅`;
        });
        return h('div', {}, info, h('button', { class: 'btn', onclick: (e) => { e.target.textContent = 'Updating…'; hardRefresh(); } }, '⬇️ Update app now'));
      })(),
      h('p', { class: 'muted' }, `Stars: ${totalStars()} · Stickers: ${store.stickers.length}`),
      h('button', { class: 'btn danger', onclick: () => {
        if (confirm('Erase all stars and stickers? (Added songs and settings are kept.)')) { store.lessons = {}; store.songs = {}; store.stickers = []; save(); parentScreen(); }
      } }, 'Reset progress')),
  ));
}

/* ---------------- start ---------------- */
let wakeLock = null;
async function keepAwake() {
  try { if ('wakeLock' in navigator && document.visibilityState === 'visible') wakeLock = await navigator.wakeLock.request('screen'); } catch {}
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') keepAwake(); });

$('#start').addEventListener('click', async () => {
  Sound.ensure();
  Speech.init();
  $('#startscreen').remove();
  home();
  Input.initMidi();
  Mic.sensitivity = store.micSens;
  if (store.mic) Mic.start();
  keepAwake();
  // Best effort only: never wait on these (some browsers leave the promise pending).
  try {
    const fs = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches ? null : document.documentElement.requestFullscreen?.();
    Promise.resolve(fs).then(() => window.screen.orientation?.lock?.('landscape')).catch(() => {});
  } catch {}
});

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});

// Show the version and update automatically when a newer one is online.
$('#version').textContent = `Version ${APP_VERSION}`;
autoUpdate((v) => { $('#version').textContent = `Updating to version ${v}…`; });

/* ---------------- add-songs links ----------------
   A link like  …/#import=<base64url JSON {songs:[{title, emoji, notes, hand, bpm, lyrics}]}>
   adds songs to "Our songs" on this tablet only (the songs live in the link, not on the website). */
function readImportLink() {
  const m = /#import=([A-Za-z0-9_-]+)/.exec(location.hash);
  if (!m) return null;
  try {
    const b64 = m[1].replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const data = JSON.parse(new TextDecoder().decode(bytes));
    const songs = (data.songs || []).slice(0, 50).map((s) => ({
      title: String(s.title || 'My song').slice(0, 40),
      emoji: String(s.emoji || '🎼').slice(0, 4),
      notes: String(s.notes || '').slice(0, 3000),
      lyrics: String(s.lyrics || '').slice(0, 3000),
      hand: s.hand === 'L' ? 'L' : 'R',
      bpm: Math.min(200, Math.max(40, +s.bpm || 100)),
      level: 2,
    }));
    songs.forEach((s) => parseMelody(s.notes, { hand: s.hand, lyrics: s.lyrics })); // throws if broken
    return songs.length ? songs : null;
  } catch (e) {
    return { error: e.message || 'This song link is damaged.' };
  }
}

function offerImport() {
  const found = readImportLink();
  if (!found) return;
  const clearLink = () => history.replaceState(null, '', location.pathname + location.search);
  const box = h('div', { class: 'importbox' });
  if (found.error) {
    box.append(h('p', {}, '❌ This song link has a problem: ' + found.error), h('button', { class: 'btn', onclick: () => { clearLink(); box.remove(); } }, 'OK'));
  } else {
    const have = new Set(store.custom.map((s) => s.title));
    const fresh = found.filter((s) => !have.has(s.title));
    box.append(
      h('h2', {}, `🎼 Add ${found.length} song${found.length > 1 ? 's' : ''}?`),
      h('ul', {}, ...found.map((s) => h('li', {}, `${s.emoji} ${s.title}${have.has(s.title) ? ' (already added)' : ''}`))),
      h('div', { class: 'btns' },
        h('button', { class: 'btn go', onclick: () => {
          fresh.forEach((s, i) => store.custom.push({ ...s, id: 'c' + Date.now() + '-' + i }));
          save();
          clearLink();
          box.innerHTML = '';
          box.append(h('p', {}, fresh.length ? `✅ Added ${fresh.length} song${fresh.length > 1 ? 's' : ''}! They are in Songs → 🎼 Our songs.` : '✅ These songs were already added.'));
          setTimeout(() => box.remove(), 4000);
        } }, fresh.length ? '➕ Add songs' : 'OK'),
        h('button', { class: 'btn', onclick: () => { clearLink(); box.remove(); } }, 'No thanks')));
  }
  $('#startscreen')?.append(box);
}
offerImport();
window.addEventListener('hashchange', offerImport);
updateBar();
