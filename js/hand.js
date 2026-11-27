// Cartoon hand (seen from above, palm down) with numbered fingers.
// Right hand: thumb on the left. Left hand: thumb on the right.
const FINGERS = [
  // finger, x, y, w, h  (drawn for the RIGHT hand; mirrored for left)
  [1, 34, 110, 40, 100],
  [2, 52, 42, 36, 118],
  [3, 92, 26, 36, 132],
  [4, 132, 42, 36, 118],
  [5, 172, 72, 32, 92],
];

export function handSVG(side = 'R', active = 0) {
  const W = 220;
  const mx = (x, w) => (side === 'L' ? W - x - w : x);
  const fingers = FINGERS.map(([f, x, y, w, h]) => {
    const X = mx(x, w);
    const on = active === f;
    const rot = f === 1 ? (side === 'L' ? 28 : -28) : 0;
    const cx = X + w / 2, cy = y + 22;
    return `<g transform="rotate(${rot} ${X + w / 2} ${y + h})">
      <rect x="${X}" y="${y}" width="${w}" height="${h}" rx="${w / 2}" class="finger${on ? ' on' : ''}"/>
      <circle cx="${cx}" cy="${cy}" r="14" class="fnum${on ? ' on' : ''}"/>
      <text x="${cx}" y="${cy + 6}" text-anchor="middle" class="ftxt">${f}</text></g>`;
  }).join('');
  return `<svg class="hand" viewBox="0 0 ${W} 250" role="img" aria-label="${side === 'L' ? 'Left' : 'Right'} hand with finger numbers">
    <rect x="${mx(46, 156)}" y="128" width="156" height="112" rx="48" class="palm"/>
    ${fingers}
    <rect x="${mx(50, 148)}" y="150" width="148" height="86" rx="40" class="palm" style="stroke:none"/>
    <text x="${mx(46, 156) + 78}" y="206" text-anchor="middle" class="hlabel">${side === 'L' ? 'LEFT' : 'RIGHT'}</text>
  </svg>`;
}
