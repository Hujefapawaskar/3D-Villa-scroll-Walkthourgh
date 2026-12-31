/**
 * The film, as data. `t` runs from 0 to 100 over the length of the scroll.
 *
 * Every track is a monotone cubic, so two equal keys hold perfectly still and
 * nothing ever overshoots, which matters when the camera is passing a door.
 */

const SHOTS = [
  // t, camera position, look-at point, lens (vertical degrees)
  [0, [27, 21, 38.4], [-0.4, 3.5, 3.4], 25],
  [9, [20, 14, 34], [-0.2, 3.3, 2.8], 26],
  [17, [7.4, 5, 21], [0.4, 2.7, 2.4], 34],
  [23, [1.5, 1.9, 11.4], [0.7, 1.9, 2.4], 44],
  [28, [0.66, 1.55, 6.2], [0.66, 1.5, -2], 50],
  [34, [1.3, 1.6, 2.1], [2.3, 1.4, -5], 58],
  [39, [1.0, 1.62, 0.5], [4.6, 1.15, -2.4], 60],
  [45, [1.1, 1.62, -1.1], [2.5, 1.35, -8], 58],
  [51, [1.31, 1.58, -3.7], [1.31, 1.4, -12], 54],
  [56, [1.31, 1.58, -5.9], [0.4, 1.2, -14], 54],
  [61, [0.5, 1.6, -6.4], [-5.4, 0.5, -10.6], 54],
  [67, [1.9, 1.25, -6.9], [4.4, 0.1, -16], 50],
  [73, [3.6, 0.62, -8.3], [6.2, 0.62, -30], 46],
  [79, [7.4, 1.7, -14], [9, 1.2, -34], 48],
  [84, [11.8, 3.6, -20], [-1, 2.4, -9], 46],
  [88, [11.5, 4.4, -20.5], [0.2, 3.3, -3], 40],
  [92, [18, 11, -26], [0, 4, -2], 33],
  [97, [40.4, 35, -50], [0, 7, -1], 25],
  [100, [41, 36, -50.8], [0, 7.2, -1], 25],
];

const TRACKS = {
  /** On narrow screens, how far to widen the lens (rooms)... */
  widen: [[0, 0], [17, 0.1], [27, 0.42], [80, 0.42], [87, 0.2], [91, 0], [100, 0]],
  /** ...or to step back instead (whole-house views). */
  dolly: [[0, 1], [15, 1], [24, 0], [80, 0], [87, 0.7], [91, 0.95], [97, 0.86], [100, 0.86]],
  /**
   * Where room is short, how far the house keeps to the part of the screen that
   * the page has left free (stage.free): beside the first words, then the last.
   */
  first: [[0, 1], [17, 0.6], [26, 0], [100, 0]],
  last: [[0, 0], [80, 0], [86, 1.7], [92, 1.4], [97, 1], [100, 1]],
  plan: [[0, 0], [100, 0]],
  /** Slides the picture sideways to leave room for the headline (desktop). */
  shift: [[0, 0.26], [9, 0.24], [18, 0.1], [26, 0], [80, 0], [88, 0.04], [97, 0.01], [100, 0.01]],

  world: [[0, 0], [14, 0], [24, 1], [90, 1], [94.5, 0], [100, 0]],
  sky: [[0, 0], [14, 0], [21, 1], [90.5, 1], [94, 0], [100, 0]],
  lamps: [[0, 0.32], [14, 0.4], [26, 1], [60, 0.95], [82, 1], [91, 1], [95, 0.4], [100, 0.4]],
  lineApproach: [[0, 0.1], [2, 0.12], [15, 1], [100, 1]],
  lineInterior: [[0, 0], [24, 0], [38, 1], [100, 1]],
  lineHorizon: [[0, 0], [48, 0], [70, 1], [100, 1]],
  linePlan: [[0, 0], [95, 0], [99.5, 1], [100, 1]],
  door: [[0, 0], [21, 0], [28, 1], [84, 1], [88, 0], [100, 0]],
  slider: [[0, 0], [41, 0], [49, 1], [100, 1]],

  // Metres each part has been lifted, then how far the elevations have slid
  roof: [[0, 0], [90.5, 0], [97, 9.8], [100, 9.8]],
  terrace: [[0, 0], [91, 0], [97.5, 6.7], [100, 6.7]],
  upper: [[0, 0], [91.5, 0], [98, 3.4], [100, 3.4]],
  openTerrace: [[0, 0], [93, 0], [99, 0.6], [100, 0.6]],
  openUpper: [[0, 0], [93, 0], [99, 0.6], [100, 0.6]],
  openGround: [[0, 0], [93, 0], [99, 0.6], [100, 0.6]],

  sunX: [[0, -0.55], [14, -0.45], [25, 0.42], [90, 0.42], [95, 0.86], [100, 0.86]],
  sunY: [[0, 0.72], [14, 0.7], [25, 0.27], [80, 0.24], [90, 0.3], [95, 0.98], [100, 0.98]],
  sunZ: [[0, 0.62], [14, 0.5], [25, -0.9], [90, -0.9], [95, -0.3], [100, -0.3]],
  sunPower: [[0, 1.9], [14, 2], [25, 3.6], [90, 3.4], [95, 2.1], [100, 2.1]],
  exposure: [[0, 0.7], [15, 0.76], [22, 1.24], [28, 1.2], [34, 1.08], [48, 1.04], [57, 0.88], [80, 0.84], [90, 0.92], [96, 0.72], [100, 0.72]],
};

/** Monotone cubic interpolation (Fritsch and Carlson). */
export function track(keys) {
  const n = keys.length;
  const x = keys.map((k) => k[0]), y = keys.map((k) => k[1]);
  const slope = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) slope.push((y[i + 1] - y[i]) / (x[i + 1] - x[i]));
  for (let i = 1; i < n - 1; i++) {
    if (slope[i - 1] * slope[i] <= 0) continue;
    const h0 = x[i] - x[i - 1], h1 = x[i + 1] - x[i], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0;
    m[i] = (w1 + w2) / (w1 / slope[i - 1] + w2 / slope[i]);
  }
  return (t) => {
    if (t <= x[0]) return y[0];
    if (t >= x[n - 1]) return y[n - 1];
    let i = 0;
    while (t > x[i + 1]) i++;
    const h = x[i + 1] - x[i], s = (t - x[i]) / h, s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * y[i] + (s3 - 2 * s2 + s) * h * m[i] + (-2 * s3 + 3 * s2) * y[i + 1] + (s3 - s2) * h * m[i + 1];
  };
}

/** Heading and pitch of the line from `from` to `to`. Heading 0 looks out to sea. */
export function aim(from, to) {
  const [dx, dy, dz] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  return { heading: Math.atan2(dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)), reach: Math.hypot(dx, dy, dz) };
}

const nearestTurn = (angle, previous) => angle + Math.round((previous - angle) / (Math.PI * 2)) * Math.PI * 2;

const camera = (() => {
  const rows = [];
  for (const [t, from, to, lens] of SHOTS) {
    const { heading, pitch, reach } = aim(from, to);
    const last = rows[rows.length - 1];
    rows.push([t, ...from, last ? nearestTurn(heading, last[4]) : heading, pitch, lens, reach]);
  }
  const column = (i) => track(rows.map((r) => [r[0], r[i]]));
  return { x: column(1), y: column(2), z: column(3), heading: column(4), pitch: column(5), lens: column(6), reach: column(7) };
})();

const values = Object.fromEntries(Object.entries(TRACKS).map(([name, keys]) => [name, track(keys)]));
const channels = { ...camera, ...values };
export const CHANNELS = Object.keys(channels);

/** Everything the scene needs at scroll progress `p` (0 to 1), written into `out`. */
export function sampleStory(p, out = {}) {
  const t = p * 100;
  for (const name of CHANNELS) out[name] = channels[name](t);
  return out;
}

/** The same channels, held still, for each floor of the explorer. */
const AWAY = 26; // metres; far enough to leave the frame
const held = {
  widen: 0, dolly: 1, first: 0, last: 0, plan: 1, shift: 0.27, world: 0, sky: 0, lamps: 0.42, lineApproach: 1, lineInterior: 1, lineHorizon: 1, linePlan: 0, door: 0, slider: 0,
  roof: AWAY, terrace: 0, upper: 0, openTerrace: 0, openUpper: 0, openGround: 0,
  sunX: 0.86, sunY: 0.98, sunZ: -0.3, sunPower: 2.1, exposure: 0.72,
};
const view = (from, to, lens) => ({ x: from[0], y: from[1], z: from[2], lens, ...aim(from, to) });

export const FLOOR_POSES = {
  ground: { ...held, ...view([17.4, 31.4, -28.6], [0, 0, -2.4], 25), terrace: AWAY, upper: AWAY, openGround: 1, linePlan: 1 },
  upper: { ...held, ...view([17, 34, -27], [0, 3.6, -1], 24), terrace: AWAY, openUpper: 1 },
  terrace: { ...held, ...view([17.4, 34, -27.4], [0, 6.4, -1], 24), openTerrace: 0.7 },
};

/** Metres an elevation slides at full opening. */
export const SLIDE = 2.85;
/** A lifted part is hidden once it is this high. */
export const OUT_OF_SIGHT = AWAY - 1.5;
