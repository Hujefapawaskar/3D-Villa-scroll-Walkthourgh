/**
 * Paints the textures used around the villa (paper, stone, lawn, water), so the
 * project ships no third-party imagery. They tile and are fully repeatable.
 *
 *   npm run textures              all of them
 *   npm run textures oak stone    just these
 */
import sharp from "sharp";
import { mkdirSync } from "node:fs";

const OUT = new URL("../public/textures/", import.meta.url);
mkdirSync(OUT, { recursive: true });
const file = (name) => decodeURIComponent(new URL(name, OUT).pathname).replace(/^\/([A-Za-z]:)/, "$1");

/* ------------------------------------------------------------- noise ---- */

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function hash(x, y, seed) {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/** Value noise that repeats every (px, py) cells, so textures tile. */
function noise(x, y, px, py, seed) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10);
  const v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
  const wrap = (n, p) => ((n % p) + p) % p;
  const x0 = wrap(xi, px), x1 = wrap(xi + 1, px), y0 = wrap(yi, py), y1 = wrap(yi + 1, py);
  return mix(mix(hash(x0, y0, seed), hash(x1, y0, seed), u), mix(hash(x0, y1, seed), hash(x1, y1, seed), u), v);
}

function fbm(u, v, fx, fy, octaves, seed) {
  let sum = 0, amp = 0.5, total = 0;
  for (let o = 0; o < octaves; o++) {
    sum += amp * noise(u * fx, v * fy, fx, fy, seed + o * 17);
    total += amp;
    amp *= 0.5; fx *= 2; fy *= 2;
  }
  return sum / total;
}

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const blend = (a, b, t) => a.map((c, i) => mix(c, b[i], t));

async function paint(name, size, quality, shade) {
  const data = Buffer.alloc(size * size * 3);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const rgb = shade((x + 0.5) / size, (y + 0.5) / size, x, y);
      const i = (y * size + x) * 3;
      for (let c = 0; c < 3; c++) data[i + c] = clamp(Math.round(rgb[c]), 0, 255);
    }
  }
  await sharp(data, { raw: { width: size, height: size, channels: 3 } }).webp({ quality }).toFile(file(name));
}

/** Distance to the nearest line of a grid with `n` divisions, in tile units. */
const joint = (t, n) => Math.abs(((t * n + 0.5) % 1) - 0.5) / n;

/* ---------------------------------------------------------- surfaces ---- */

const surfaces = {
  stone: () => {
    const a = hex("#ddd2c1"), b = hex("#c9bba6");
    return paint("stone.webp", 1024, 80, (u, v) => {
      const sx = Math.floor(u * 2), sy = Math.floor(v * 2);
      const tone = hash(sx, sy, 3);
      const cloud = fbm(u + tone, v, 4, 4, 5, 60 + sx + sy * 2);
      const vein = 1 - Math.abs(fbm(u, v, 3, 5, 5, 77) * 2 - 1);
      let c = blend(a, b, cloud * 0.8 + tone * 0.18);
      c = blend(c, hex("#a8967d"), smooth(0.965, 0.998, vein) * 0.14);
      const grit = hash(Math.floor(u * 1024), Math.floor(v * 1024), 9) - 0.5;
      c = c.map((k) => k + grit * 7);
      const j = Math.min(joint(u, 2), joint(v, 2));
      return blend(c, hex("#8d7c66"), (1 - smooth(0.0007, 0.002, j)) * 0.65);
    });
  },

  concrete: () => {
    const a = hex("#dcd6cd"), b = hex("#beb7ac");
    return paint("concrete.webp", 1024, 78, (u, v) => {
      const cloud = fbm(u, v, 3, 3, 6, 101);
      const streak = fbm(u, v, 24, 2, 3, 131);
      let c = blend(a, b, smooth(0.25, 0.8, cloud) * 0.85);
      c = blend(c, hex("#a59d91"), smooth(0.62, 0.9, streak) * 0.25);
      const grit = hash(Math.floor(u * 1024), Math.floor(v * 1024), 19) - 0.5;
      c = c.map((k) => k + grit * 6);
      // shutter-tie holes, one per 0.6 m
      const du = ((u * 4) % 1) - 0.5, dv = ((v * 4) % 1) - 0.5;
      const d = Math.hypot(du, dv);
      c = blend(c, hex("#7c746a"), (1 - smooth(0.018, 0.03, d)) * 0.75);
      const j = Math.min(joint(u, 1), joint(v, 2));
      return blend(c, hex("#8b8378"), (1 - smooth(0.0008, 0.002, j)) * 0.6);
    });
  },

  plaster: () => {
    const a = hex("#f1ece4"), b = hex("#e4dcd0");
    return paint("plaster.webp", 512, 78, (u, v) => {
      const cloud = fbm(u, v, 3, 3, 5, 201);
      const trowel = fbm(u + cloud * 0.1, v, 12, 20, 3, 221);
      const c = blend(a, b, cloud * 0.7 + trowel * 0.35);
      const grit = hash(Math.floor(u * 512), Math.floor(v * 512), 29) - 0.5;
      return c.map((k) => k + grit * 5);
    });
  },

  lawn: () => {
    const a = hex("#5e6b3c"), b = hex("#3a4728"), dry = hex("#8d8552");
    return paint("lawn.webp", 1024, 72, (u, v) => {
      const patch = fbm(u, v, 4, 4, 4, 501);
      const blade = fbm(u, v, 120, 120, 2, 521);
      const c = blend(a, b, clamp(blade * 0.9 + patch * 0.25));
      return blend(c, dry, smooth(0.55, 0.85, patch) * 0.35);
    });
  },

  /** Tangent-space normals from a sum of tiling waves. */
  water: () => {
    const N = 512, waves = [];
    for (let i = 0; i < 46; i++) {
      const kx = Math.round((hash(i, 1, 601) - 0.5) * 26), ky = Math.round((hash(i, 2, 601) - 0.5) * 26);
      const k = Math.hypot(kx, ky);
      if (k < 1.5) continue;
      waves.push([kx * 2 * Math.PI, ky * 2 * Math.PI, hash(i, 3, 601) * 6.283, 1 / Math.pow(k, 1.25)]);
    }
    return paint("water-normal.webp", N, 88, (u, v) => {
      let dx = 0, dy = 0;
      for (const [kx, ky, ph, a] of waves) {
        const c = Math.cos(kx * u + ky * v + ph) * a;
        dx += c * kx; dy += c * ky;
      }
      const s = 0.012, n = [-dx * s, -dy * s, 1], l = Math.hypot(...n);
      return n.map((k) => ((k / l) * 0.5 + 0.5) * 255);
    });
  },

  /** Bright webbing between Voronoi cells: the light on a pool floor. */
  caustics: () => {
    const N = 512, cells = 7;
    const web = (u, v, seed) => {
      const wu = u + Math.sin(v * 12.566 + seed) * 0.02, wv = v + Math.sin(u * 12.566 + seed) * 0.02;
      const x = wu * cells, y = wv * cells, xi = Math.floor(x), yi = Math.floor(y);
      let f1 = 9, f2 = 9;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const cx = ((xi + i) % cells + cells) % cells, cy = ((yi + j) % cells + cells) % cells;
        const d = Math.hypot(xi + i + hash(cx, cy, seed) - x, yi + j + hash(cx, cy, seed + 7) - y);
        if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
      }
      return Math.pow(1 - clamp(f2 - f1), 7);
    };
    return paint("caustics.webp", N, 80, (u, v) => {
      const k = web(u, v, 701) * 0.75 + web(u, v, 731) * 0.35;
      return [k * 255, k * 255, k * 255];
    });
  },
};

const wanted = process.argv.slice(2);
for (const [name, make] of Object.entries(surfaces)) {
  if (wanted.length && !wanted.includes(name)) continue;
  const t = performance.now();
  await make();
  console.log(name.padEnd(12), `${Math.round(performance.now() - t)} ms`);
}
