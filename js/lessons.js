// The step-by-step course. Each lesson is a short list of steps:
//  say    – a picture + sentence (read aloud), optional demo notes / highlighted keys
//  hand   – the hand picture with finger numbers
//  find   – press keys that match a rule (any key, low keys, any C...) `count` times
//  play   – play a sequence, note by note; the next key glows with its finger number
//  listen – Mo plays a little tune with lights, then you try
import { pc } from './music.js';

const say = (text, pic, x = {}) => ({ t: 'say', text, pic, ...x });
const hand = (text, side, active = 0, x = {}) => ({ t: 'hand', text, side, active, hand: side, ...x });
const find = (text, test, count, x = {}) => ({ t: 'find', text, test, count, ...x });
const play = (text, seq, x = {}) => ({ t: 'play', text, seq, ...x });
const listen = (text, seq, x = {}) => ({ t: 'listen', text, seq, ...x });

const inPcs = (...pcs) => (n) => pcs.includes(pc(n));

export const LESSONS = [
  {
    id: 'ready', title: 'Ready, Set, Piano!', emoji: '🪑', range: [48, 72],
    steps: [
      say("Hi! I'm Maestro Mo the owl. Let's learn to play the piano together!", '🦉'),
      say('Sit tall, like a king on a throne.', '👑'),
      say('Sit near the front of your seat, with your feet flat.', '🦶'),
      say('Make a bubble hand: pretend you are holding a ball. Keep your fingers round!', '🫧'),
      hand('Your fingers have numbers! Your thumb is number 1.', 'R', 1),
      hand('Pointer is 2. Middle is 3. Ring is 4. Pinky is 5.', 'R', 0),
      hand('Your left hand has the same numbers. Thumb is 1, pinky is 5!', 'L', 0),
      hand('Wiggle finger number 2!', 'R', 2),
      hand('Now wiggle finger number 5!', 'R', 5),
      hand('Left hand: wiggle finger number 3!', 'L', 3),
      find('Press any key, gently. Press 3 keys!', () => true, 3, { pic: '🎹' }),
    ],
  },
  {
    id: 'lowhigh', title: 'Low and High', emoji: '🐻', range: [36, 96],
    steps: [
      say('Keys on the LEFT sound LOW, like a big bear. Grrr!', '🐻', { demo: 'C2 E2 G2 C3', show: (n) => n <= 47 }),
      find('Play 3 low bear sounds on the LEFT side!', (n) => n <= 55, 3, { pic: '🐻', hint: (n) => n <= 47 }),
      say('Keys on the RIGHT sound HIGH, like a little bird. Tweet!', '🐦', { demo: 'C6 E6 G6 C7', show: (n) => n >= 84 }),
      find('Play 3 high bird sounds on the RIGHT side!', (n) => n >= 72, 3, { pic: '🐦', hint: (n) => n >= 84 }),
      say('Going right, the sounds go UP, up, up! Going left, they go down.', '🎢', { demo: 'C3 E3 G3 C4 E4 G4 C5 E5 G5 C6' }),
    ],
  },
  {
    id: 'black', title: 'Black Key Families', emoji: '👯', range: [48, 84],
    steps: [
      say('Look at the black keys. They live in little groups of 2 and 3.', '👀', { show: inPcs(1, 3, 6, 8, 10) }),
      say('Here are the twins: groups of 2 black keys!', '👯', { show: inPcs(1, 3) }),
      find('Touch a black key from a group of 2. Do it 4 times!', inPcs(1, 3), 4, { pic: '👯', hint: inPcs(1, 3) }),
      say('And here are the triplets: groups of 3 black keys!', '🐥🐥🐥', { show: inPcs(6, 8, 10) }),
      find('Touch a black key from a group of 3. Do it 4 times!', inPcs(6, 8, 10), 4, { pic: '🐥', hint: inPcs(6, 8, 10) }),
    ],
  },
  {
    id: 'findc', title: 'Find C, D and E', emoji: '🏠', range: [48, 84],
    steps: [
      say('C lives just to the LEFT of the 2 black keys. Every C is the same color!', '🏠', { show: inPcs(0) }),
      find('Find a C. Any C! Do it 4 times.', inPcs(0), 4, { pic: '🔴', hint: inPcs(0) }),
      say('This C is in the middle of the piano. It is called MIDDLE C. Look for the star!', '⭐', { show: (n) => n === 60, demo: 'C4' }),
      play('Play MIDDLE C three times!', 'C4 C4 C4', { fingers: false }),
      say('D is in the middle of the 2 black keys, like a dog in its doghouse!', '🐶', { show: inPcs(2) }),
      find('Find a D, inside the doghouse. 3 times!', inPcs(2), 3, { pic: '🐶', hint: inPcs(2) }),
      say('E is just to the RIGHT of the 2 black keys.', '🥚', { show: inPcs(4) }),
      find('Find an E. 3 times!', inPcs(4), 3, { pic: '🥚', hint: inPcs(4) }),
      play('Now play C, D, E. Find the glowing keys!', 'C4 D4 E4', { fingers: false }),
    ],
  },
  {
    id: 'righthome', title: 'Right Hand Home', emoji: '🫱', range: [48, 72],
    steps: [
      hand('Put your RIGHT thumb, number 1, on middle C. Look for the star!', 'R', 1, { show: [[60, 1]] }),
      say('Each finger gets its own key: C, D, E, F, G. That is your right hand home!', '🏡',
        { show: [[60, 1], [62, 2], [64, 3], [65, 4], [67, 5]], hand: 'R' }),
      play('Walk up the stairs! Fingers 1, 2, 3, 4, 5.', 'C4 D4 E4 F4 G4'),
      play('Now walk down the stairs!', 'G4 F4 E4 D4 C4'),
      play('Frog jumps! Fingers 1, 3, 5.', 'C4 E4 G4 E4 C4'),
      play('Hop and come back!', 'C4 D4 C4 E4 C4 F4 C4 G4'),
      listen('Listen to a tiny song: E, D, C!', 'E4 D4 C4:2'),
      play('Your turn! Play E, D, C.', 'E4 D4 C4:2 E4 D4 C4:2'),
    ],
  },
  {
    id: 'lefthome', title: 'Left Hand Home', emoji: '🫲', range: [43, 72],
    steps: [
      hand('Now the LEFT hand. Put your left pinky, number 5, on the C below middle C.', 'L', 5, { show: [[48, 5]] }),
      say('Left hand home: pinky on C, and your thumb lands on G.', '🏡',
        { show: [[48, 5], [50, 4], [52, 3], [53, 2], [55, 1]], hand: 'L' }),
      play('Walk up with your left hand: 5, 4, 3, 2, 1.', 'C3 D3 E3 F3 G3', { hand: 'L' }),
      play('And walk back down!', 'G3 F3 E3 D3 C3', { hand: 'L' }),
      play('Frog jumps with the left hand!', 'C3 E3 G3 E3 C3', { hand: 'L' }),
      play('Both hands take turns: left pinky C, then right thumb C!', 'C3/5 C4/1 C3/5 C4/1', { mixed: ['L', 'R', 'L', 'R'] }),
    ],
  },
  {
    id: 'rhythm', title: 'Long and Short', emoji: '🐢', range: [48, 72],
    steps: [
      say('Some notes are SHORT, like a bunny hop. Some notes are LONG, like a slow turtle.', '🐇🐢'),
      listen('Short sounds: hop, hop, hop, hop!', 'C4 C4 C4 C4', { bpm: 110 }),
      listen('Long sounds: tur-tle, tur-tle!', 'C4:2 C4:2', { bpm: 110 }),
      listen('Listen: short, short, LONG.', 'E4 E4 E4:2', { bpm: 100 }),
      play('Your turn! Hold the last one long, like a turtle.', 'E4 E4 E4:2'),
      listen('Listen to Mo: short short LONG, short short LONG.', 'G4 G4 G4:2 F4 F4 F4:2', { bpm: 100 }),
      play('Now you! Fingers 5 and 4.', 'G4 G4 G4:2 F4 F4 F4:2'),
      say('Wonderful! You are ready to play real songs! Go to the songs page!', '🎵'),
    ],
  },
];

// Songs open after the right-hand lesson.
export const SONGS_UNLOCK_AFTER = 'righthome';
