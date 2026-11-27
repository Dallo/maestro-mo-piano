// Built-in songs (all traditional / public domain).
// Notes: NAME+OCTAVE, ":beats" for length (default 1). "/finger" overrides a finger number.
// Lyrics: one syllable per note, split with "-".
export const SONGS = [
  {
    id: 'hotcross', title: 'Hot Cross Buns', emoji: '🥯', level: 1, bpm: 96, hand: 'R',
    notes: 'E4 D4 C4:2 | E4 D4 C4:2 | C4:0.5 C4:0.5 C4:0.5 C4:0.5 D4:0.5 D4:0.5 D4:0.5 D4:0.5 | E4 D4 C4:2',
    lyrics: 'Hot cross buns! Hot cross buns! One a pen-ny, two a pen-ny, hot cross buns!',
  },
  {
    id: 'hotcross-left', title: 'Hot Cross Buns (Left Hand)', emoji: '🫲', level: 1, bpm: 96, hand: 'L',
    notes: 'E3 D3 C3:2 | E3 D3 C3:2 | C3:0.5 C3:0.5 C3:0.5 C3:0.5 D3:0.5 D3:0.5 D3:0.5 D3:0.5 | E3 D3 C3:2',
    lyrics: 'Hot cross buns! Hot cross buns! One a pen-ny, two a pen-ny, hot cross buns!',
  },
  {
    id: 'mary', title: 'Mary Had a Little Lamb', emoji: '🐑', level: 1, bpm: 100, hand: 'R',
    notes: 'E4 D4 C4 D4 E4 E4 E4:2 | D4 D4 D4:2 | E4 G4 G4:2 | E4 D4 C4 D4 E4 E4 E4 E4 | D4 D4 E4 D4 C4:4',
    lyrics: 'Ma-ry had a lit-tle lamb, lit-tle lamb, lit-tle lamb, Ma-ry had a lit-tle lamb, its fleece was white as snow.',
  },
  {
    id: 'twinkle', title: 'Twinkle Twinkle Little Star', emoji: '⭐', level: 2, bpm: 96, hand: 'R',
    notes: 'C4 C4 G4 G4 A4 A4 G4:2 | F4 F4 E4 E4 D4 D4 C4:2 | G4 G4 F4 F4 E4 E4 D4:2 | G4 G4 F4 F4 E4 E4 D4:2 | C4 C4 G4 G4 A4 A4 G4:2 | F4 F4 E4 E4 D4 D4 C4:2',
    lyrics: 'Twin-kle, twin-kle, lit-tle star, how I won-der what you are! Up a-bove the world so high, like a dia-mond in the sky. Twin-kle, twin-kle, lit-tle star, how I won-der what you are!',
  },
  {
    id: 'ode', title: 'Ode to Joy', emoji: '🎻', level: 2, bpm: 100, hand: 'R',
    notes: 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4:1.5 D4:0.5 D4:2 | E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4:1.5 C4:0.5 C4:2',
  },
  {
    id: 'jingle', title: 'Jingle Bells', emoji: '🔔', level: 2, bpm: 120, hand: 'R',
    notes: 'E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4:1.5 D4:0.5 E4:4 | F4 F4 F4:1.5 F4:0.5 F4 E4 E4 E4:0.5 E4:0.5 E4 D4 D4 E4 D4:2 G4:2 | ' +
      'E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4:1.5 D4:0.5 E4:4 | F4 F4 F4:1.5 F4:0.5 F4 E4 E4 E4:0.5 E4:0.5 G4 G4 F4 D4 C4:4',
    lyrics: 'Jin-gle bells, jin-gle bells, jin-gle all the way! Oh what fun it is to ride in a one-horse o-pen sleigh, hey! ' +
      'Jin-gle bells, jin-gle bells, jin-gle all the way! Oh what fun it is to ride in a one-horse o-pen sleigh!',
  },
  {
    id: 'macdonald', title: 'Old MacDonald', emoji: '🐮', level: 2, bpm: 110, hand: 'R',
    notes: 'F4 F4 F4 C4 D4 D4 C4:2 | A4 A4 G4 G4 F4:3 | C4 F4 F4 F4 C4 D4 D4 C4:2 | A4 A4 G4 G4 F4:3',
    lyrics: 'Old Mac-Don-ald had a farm, E-I-E-I-O! And on that farm he had a cow, E-I-E-I-O!',
  },
  {
    id: 'london', title: 'London Bridge', emoji: '🌉', level: 2, bpm: 104, hand: 'R',
    notes: 'G4:1.5 A4:0.5 G4 F4 E4 F4 G4:2 | D4 E4 F4:2 E4 F4 G4:2 | G4:1.5 A4:0.5 G4 F4 E4 F4 G4:2 | D4:2 G4:2 E4 C4:3',
    lyrics: 'Lon-don Bridge is fall-ing down, fall-ing down, fall-ing down. Lon-don Bridge is fall-ing down, my fair la-dy.',
  },
  {
    id: 'frere', title: 'Are You Sleeping?', emoji: '😴', level: 2, bpm: 104, hand: 'R',
    notes: 'C4 D4 E4 C4 C4 D4 E4 C4 | E4 F4 G4:2 E4 F4 G4:2 | G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4 C4 G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4 C4 | C4 G3 C4:2 C4 G3 C4:2',
    lyrics: 'Are you sleep-ing, are you sleep-ing, Broth-er John, Broth-er John? Morn-ing bells are ring-ing, morn-ing bells are ring-ing, ding, dang, dong! Ding, dang, dong!',
  },
  {
    id: 'rowboat', title: 'Row, Row, Row Your Boat', emoji: '🚣', level: 3, bpm: 100, hand: 'R',
    notes: 'C4:1.5 C4:1.5 C4 D4:0.5 E4:1.5 | E4 D4:0.5 E4 F4:0.5 G4:3 | C5:0.5 C5:0.5 C5:0.5 G4:0.5 G4:0.5 G4:0.5 E4:0.5 E4:0.5 E4:0.5 C4:0.5 C4:0.5 C4:0.5 | G4 F4:0.5 E4 D4:0.5 C4:3',
    lyrics: 'Row, row, row your boat, gent-ly down the stream. Mer-ri-ly, mer-ri-ly, mer-ri-ly, mer-ri-ly, life is but a dream.',
  },
  {
    id: 'birthday', title: 'Happy Birthday', emoji: '🎂', level: 3, bpm: 96, hand: 'R', fingers: false,
    notes: 'G3:0.75 G3:0.25 A3 G3 C4 B3:2 | G3:0.75 G3:0.25 A3 G3 D4 C4:2 | G3:0.75 G3:0.25 G4 E4 C4 B3 A3:2 | F4:0.75 F4:0.25 E4 C4 D4 C4:2',
    lyrics: 'Hap-py birth-day to you, hap-py birth-day to you, hap-py birth-day dear my friend, hap-py birth-day to you!',
  },
  {
    id: 'elise', title: 'Für Elise (beginning)', emoji: '🎹', level: 3, bpm: 80, hand: 'R', fingers: false,
    notes: 'E5:0.5 D#5:0.5 E5:0.5 D#5:0.5 E5:0.5 B4:0.5 D5:0.5 C5:0.5 A4:1.5 | C4:0.5 E4:0.5 A4:0.5 B4:1.5 | E4:0.5 G#4:0.5 B4:0.5 C5:1.5',
  },
];

export const LEVELS = { 1: '🌱 Easy', 2: '🌿 Medium', 3: '🌳 Challenge' };
