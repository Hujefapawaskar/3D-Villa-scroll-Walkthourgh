/**
 * Measurements of Villa 07, taken from the model. Metres; +z is the street,
 * -z the sea, and the finished ground floor is y = 0.
 */

/** The model stands on a plinth, this far below the ground floor. */
export const GRADE = -0.84;
export const PLOT = { x1: -9.5, x2: 9.65, z1: -11.5, z2: 11.35 };

export const POOL = { x1: -3.24, z1: -10.97, x2: 5.68, z2: -7.2, water: -0.13, depth: 1.45 };

/** Behind the pool the land stops at a cliff, and the sea begins below it. */
export const CLIFF_Z = -12.4;
export const SEA_LEVEL = -13;

/** The sheet of paper: its size, its centre, and where each drawing sits. */
export const SHEET = {
  size: 60,
  x: 0,
  z: 6,
  first: [2.5, 20.5],
  sky: [-19.5, 9],
  elevation: [-18, 28],
  north: [18.5, 18.5],
  title: [18.6, 27.6],
};

/** Treads along the entrance axis, measured from the model: from this z towards the sea, stand this high. */
const TREADS = [[11.28, -0.73], [9.86, -0.603], [9.64, -0.575], [6.5, -0.457], [6.1, -0.342], [5.7, -0.228], [5.3, -0.114], [4.9, 0], [-5.52, -0.033], [-7.2, POOL.water]];

/** Height of the walkable surface along the entrance axis. */
export function surfaceAt(x, z) {
  let height = GRADE;
  for (const [from, y] of TREADS) if (z <= from) height = y;
  return x > -0.45 && x < 2.8 ? height : z <= 11.28 && z > 9.86 ? -0.73 : GRADE;
}

/**
 * The gold line. It starts at the front door, runs out across the drawing, and
 * is then followed back through the house, over the pool, to the horizon.
 */
export const LINE = {
  approach: [[0.6, 3.3], [0.6, 5.2], [0.95, 6.6], [0.95, 12.6], [-5.4, 15.4], [3.2, 19.6], [-8.6, 25.4], [-7, 34]],
  interior: [[0.6, 3.4], [0.75, 3], [1.4, 2.1], [1.32, 0.2], [1.31, -5.4]],
  horizon: [[1.31, -5.4], [1.31, -6.6], [2.6, -8.2], [2.6, -10.95]],
  circulation: [
    [[0.6, 3.2], [1.35, 2.2], [1.35, -6.4], [4.6, -6.4]],
    [[1.35, -1.75], [5.4, -1.75]],
    [[1.35, -4.3], [-1.75, -4.3], [-1.75, -3.8], [-5.4, -3.8]],
    [[1.35, -6.4], [-5, -6.4]],
  ],
};
