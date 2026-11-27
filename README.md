# Maestro Mo's Piano 🦉🎹

A piano teacher app for young beginners. It runs on an Android tablet and listens to a real
keyboard over USB. Maestro Mo the owl teaches posture, finger numbers and finding the keys,
then teaches songs with glowing keys, finger numbers and lyrics.

## Setting it up on the tablet (one time)

1. **Connect the keyboard:** plug the keyboard's USB cable into the tablet and turn the keyboard on.
2. **Open the app in Chrome:** go to the app's web address (see the bottom of this page).
3. Tap **▶ Let's play!** If Chrome asks to **allow access to MIDI devices**, tap **Allow**.
   The top bar should then say **🎹 Keyboard ready**.
4. **Install it:** in Chrome's ⋮ menu, choose **Add to Home screen → Install**.
   A "Piano" icon appears, and from then on the app opens full-screen and works without internet.
5. Open **⚙️ Grown-ups** (bottom of the home screen; answer the math question) and:
   - type your child's name (it stays only on this tablet),
   - play a few keys and check they appear under **Keyboard connection**,
   - if the screen shows a different note than the key pressed, tap **Calibrate middle C**.
6. **Tip:** put a small sticker on the real middle C. Lessons talk about it a lot.

## Keyboards without USB-MIDI (e.g. MyLek MY61KB): microphone mode

Many beginner keyboards can't send notes over USB. The app can **listen through the tablet's
microphone** instead (on by default). Allow the microphone when Chrome asks. The top bar then shows **🎤 Listening**.
For best results:
- put the tablet near the keyboard's speakers
- set the keyboard volume to medium, with the Piano sound
- turn off rhythms, demos and the accompaniment
- play one key at a time in a quiet room

Grown-ups → **Listen with the microphone** has a live meter, the note it heard, and a sensitivity slider.

## If a USB-MIDI keyboard isn't detected

- Use **Google Chrome** (not Samsung Internet or Firefox).
- Make sure the keyboard is on, then unplug and replug the cable. Tap **🔄 Connect keyboard** in Grown-ups.
- Some tablets need **USB OTG** switched on (Settings → search "OTG").
- If Chrome blocked MIDI earlier: tap the icon left of the address → Permissions → MIDI devices → Allow.
- Everything still works without the cable: he can tap the on-screen keys instead.

## How the course works

| # | Lesson | What he learns |
|---|--------|----------------|
| 1 | Ready, Set, Piano! | sitting, bubble hand, finger numbers 1–5 |
| 2 | Low and High | left = low, right = high |
| 3 | Black Key Families | groups of 2 and 3 black keys |
| 4 | Find C, D and E | finding C, middle C, D and E |
| 5 | Right Hand Home | right thumb on middle C, C-D-E-F-G |
| 6 | Left Hand Home | left pinky on the C below |
| 7 | Long and Short | simple rhythm |

Songs open after lesson 5. Each song has three modes:
**👂 Listen** → **🐢 Follow the lights** (2 stars; waits for him) → **🚀 Play by myself** (up to 3 stars).
He earns a sticker each time he finishes a lesson or improves his stars on a song.

## Adding songs (like Lion King songs)

Grown-ups → **Add a song**. Type the notes from a beginner songbook you own, separated by spaces:

- Middle C is `C4`, the next C up is `C5`; sharps `F#4`, flats `Bb4`
- Length: `C4:2` is long (2 beats), `C4:0.5` is quick; `R` is a rest
- Lyrics are optional, one syllable per note: `Twin-kle twin-kle lit-tle star`

Tap **▶ Test it** to hear it, then **💾 Save song**. It appears under **Songs → 🎼 Our songs**.

## Settings (Grown-ups)

- **Easy mode** (on by default): the right note in any octave counts.
- **Tablet also makes sound**: off by default, because the keyboard already makes sound.
- **Unlock all**: skip ahead.
- **Reset progress**: clear stars and stickers.

## For developers

A plain static web app with no build step: `index.html`, `css/`, `js/`, a service worker (`sw.js`)
for offline use, and a web manifest. Lessons are in `js/lessons.js` and songs in `js/songs.js`.
To test locally, run `python -m http.server` and open `http://localhost:8000`. The computer keys
`A W S E D F T G Y H U J K` play C4–C5.
