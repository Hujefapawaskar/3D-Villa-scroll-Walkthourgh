/**
 * Draws the blueprint by cutting the villa itself.
 *
 * Each plan is a true horizontal section through Villa-Forma.glb, about a
 * metre above the floor; the elevation is the street front in projection. If
 * the model changes, run this again and the paper follows.
 *
 *   npm run blueprint
 */
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import sharp from "sharp";
import { FLOORS } from "../src/data/residence.js";
import { SHEET } from "../src/data/site.js";

const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(process.argv[2] ?? "../Villa3DAssets/Villa-Forma.glb");

const SIZE = 4096;
const k = SIZE / SHEET.size;
const X = (x) => ((x - SHEET.x + SHEET.size / 2) * k).toFixed(1);
const Y = (z) => ((z - SHEET.z + SHEET.size / 2) * k).toFixed(1);
const svg = [];

/* World-space triangles of every component */
const parts = [];
for (const node of doc.getRoot().listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  const m = node.getWorldMatrix(), triangles = [];
  for (const primitive of mesh.listPrimitives()) {
    const p = primitive.getAttribute("POSITION"), index = primitive.getIndices();
    const count = index ? index.getCount() : p.getCount(), v = [];
    const read = (i) => { p.getElement(i, v); return [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]]; };
    for (let i = 0; i < count; i += 3) triangles.push([0, 1, 2].map((j) => read(index ? index.getScalar(i + j) : i + j)));
  }
  parts.push({ name: node.getName(), triangles });
}

const isWall = (name) => /_(Exterior|Slab)_|Partition|BathWall|BathHeader/.test(name) && !/Sheers|Linen|Canopy|LightLine|Accent|Wash|Glazing_|Pane/.test(name);
const isGlass = (name) => /Pane\d|Glass|Glazing/.test(name);

/** Outline of a component where the plane y = h passes through it. */
function section(triangles, h) {
  const segments = [];
  for (const t of triangles) {
    const hits = [];
    for (let i = 0; i < 3; i++) {
      const a = t[i], b = t[(i + 1) % 3];
      if ((a[1] > h) === (b[1] > h)) continue;
      const s = (h - a[1]) / (b[1] - a[1]);
      hits.push([a[0] + (b[0] - a[0]) * s, a[2] + (b[2] - a[2]) * s]);
    }
    if (hits.length === 2) segments.push(hits);
  }
  // Join the segments into loops
  const key = (p) => `${Math.round(p[0] * 2000)},${Math.round(p[1] * 2000)}`;
  const at = new Map();
  segments.forEach((s, i) => s.forEach((p) => at.set(key(p), [...(at.get(key(p)) ?? []), i])));
  const used = new Set(), loops = [];
  segments.forEach((s, i) => {
    if (used.has(i)) return;
    used.add(i);
    const loop = [s[0], s[1]];
    for (;;) {
      const next = (at.get(key(loop[loop.length - 1])) ?? []).find((j) => !used.has(j));
      if (next === undefined) break;
      used.add(next);
      const [a, b] = segments[next];
      loop.push(key(a) === key(loop[loop.length - 1]) ? b : a);
    }
    loops.push(loop);
  });
  return loops;
}

const line = (x1, z1, x2, z2, w = 2, o = 1, extra = "") => svg.push(`<line x1="${X(x1)}" y1="${Y(z1)}" x2="${X(x2)}" y2="${Y(z2)}" stroke-width="${w}" stroke-opacity="${o}" ${extra}/>`);
const text = (x, z, s, size = 26, o = 0.85, anchor = "middle") => svg.push(`<text x="${X(x)}" y="${Y(z)}" font-size="${size}" text-anchor="${anchor}" fill-opacity="${o}" letter-spacing="${(size * 0.14).toFixed(1)}" fill="#fff" stroke="none">${s.toUpperCase().replace(/&/g, "&amp;")}</text>`);
const circle = (x, z, r, w = 2, o = 1) => svg.push(`<circle cx="${X(x)}" cy="${Y(z)}" r="${(r * k).toFixed(1)}" stroke-width="${w}" stroke-opacity="${o}"/>`);
const rect = (x1, z1, x2, z2, w = 2, o = 1) => svg.push(`<rect x="${X(x1)}" y="${Y(z1)}" width="${((x2 - x1) * k).toFixed(1)}" height="${((z2 - z1) * k).toFixed(1)}" stroke-width="${w}" stroke-opacity="${o}"/>`);
const path = (points, ox, oz, attributes) => svg.push(`<path d="M${points.map((p) => `${X(p[0] + ox)} ${Y(p[1] + oz)}`).join("L")}" ${attributes}/>`);

/* Setting-out grid */
const half = SHEET.size / 2;
for (let i = -Math.floor(half); i <= half; i++) {
  const major = i % 5 === 0;
  line(SHEET.x + i, SHEET.z - half, SHEET.x + i, SHEET.z + half, major ? 2 : 1, major ? 0.26 : 0.1);
  line(SHEET.x - half, SHEET.z + i, SHEET.x + half, SHEET.z + i, major ? 2 : 1, major ? 0.26 : 0.1);
}

function plan(floor, ox, oz) {
  const level = { ground: "Ground", upper: "Upper", terrace: "Terrace" }[floor.id];
  for (const part of parts) {
    const own = part.name.startsWith(level) || (floor.id === "ground" && /^Site_(PoolCourt|Arrival)/.test(part.name));
    if (!own) continue;
    const site = part.name.startsWith("Site");
    const h = site ? -0.62 : isWall(part.name) || isGlass(part.name) ? floor.cut : floor.height + 0.44; // furniture is cut lower
    for (const loop of section(part.triangles, h)) {
      if (isWall(part.name) && !site) path(loop, ox, oz, 'fill="#fff" fill-opacity="0.5" stroke-width="3"');
      else if (isGlass(part.name)) path(loop, ox, oz, 'stroke-width="2" stroke-opacity="0.9"');
      else path(loop, ox, oz, `stroke-width="1.6" stroke-opacity="${site ? 0.4 : 0.62}"`);
    }
  }
  for (const room of floor.rooms) {
    const [x1, z1, x2, z2] = room.rect;
    text((x1 + x2) / 2 + ox, (z1 + z2) / 2 + oz, room.name, x2 - x1 < 3.6 ? 15 : 20, 0.95);
    text((x1 + x2) / 2 + ox, (z1 + z2) / 2 + oz + 0.42, room.area, 14, 0.7);
  }
}

function dimension(points, at, vertical, side = -1) {
  points.forEach((p, i) => {
    if (vertical) { line(at - 0.45, p, at + 0.15, p, 1.5, 0.6); line(at - 0.12, p + 0.12, at + 0.12, p - 0.12, 3, 0.95); }
    else { line(p, at - 0.45, p, at + 0.15, 1.5, 0.6); line(p - 0.12, at + 0.12, p + 0.12, at - 0.12, 3, 0.95); }
    if (!i) return;
    const q = points[i - 1];
    if (vertical) line(at, q, at, p, 1.5, 0.65);
    else { line(q, at, p, at, 1.5, 0.65); text((p + q) / 2, at + side * 0.2, String(Math.round((p - q) * 1000)), 15, 0.8); }
  });
}

const [ground, upper, terrace] = ["ground", "upper", "terrace"].map((id) => FLOORS.find((f) => f.id === id));

// Under the model, then the other two floors on the open paper around it
plan(ground, 0, 0);
const first = SHEET.first, sky = SHEET.sky;
plan(upper, ...first);
plan(terrace, ...sky);
dimension([-6.55, -1.65, 0, 6.5].map((v) => v + first[0]), first[1] + 6.2, false);
dimension([-5.45, -1.5, 3.4].map((v) => v + first[1]), first[0] - 8, true);
["A", "B", "C", "D"].forEach((s, i) => {
  const x = [-6.55, -1.65, 0, 6.5][i] + first[0], z = first[1] + 7.5;
  line(x, z - 1.2, x, z - 0.42, 1.5, 0.55, 'stroke-dasharray="12 7"');
  circle(x, z, 0.38, 2, 0.85);
  text(x, z + 0.12, s, 22, 1);
});
text(first[0], first[1] + 8.8, `${upper.name}, 1:50`, 26, 0.95);
dimension([-6.55, -1.65, 0, 6.5].map((v) => v + sky[0]), sky[1] + 6, false);
text(sky[0], sky[1] + 7.3, `${terrace.name}, 1:50`, 26, 0.95);

/* Street elevation: every sharp edge of the front that faces the viewer */
{
  const [ox, oz] = SHEET.elevation, drawn = new Set();
  const front = /_Exterior_Front|Roof_Crown_Graphite|Roof_EastRoof|_Slab_(Eaves|Balcony)|Site_Arrival_Steps/;
  for (const part of parts) {
    if (!front.test(part.name) || /Linen|LightLine|Plant|Leaf|Accent|Wash/.test(part.name)) continue;
    const edges = new Map();
    for (const t of part.triangles) {
      const u = t[1].map((c, i) => c - t[0][i]), w = t[2].map((c, i) => c - t[0][i]);
      const nz = u[0] * w[1] - u[1] * w[0], length = Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], nz) || 1;
      if (nz / length < 0.85) continue;
      for (let i = 0; i < 3; i++) {
        const e = [t[i], t[(i + 1) % 3]].map((p) => `${p[0].toFixed(3)},${p[1].toFixed(3)}`).sort().join("|");
        edges.set(e, (edges.get(e) ?? 0) + 1);
      }
    }
    for (const [edge, count] of edges) {
      if (count !== 1 || drawn.has(edge)) continue;
      drawn.add(edge);
      const [a, b] = edge.split("|").map((p) => p.split(",").map(Number));
      line(a[0] + ox, oz - a[1], b[0] + ox, oz - b[1], 1.8, 0.8);
    }
  }
  line(ox - 9, oz + 0.62, ox + 9, oz + 0.62, 4, 1);
  text(ox, oz + 1.7, "Street elevation, 1:50", 26, 0.95);
}

/* North point and title block */
{
  const [nx, nz] = SHEET.north, [tx, tz] = SHEET.title;
  circle(nx, nz, 1.3, 2, 0.85); circle(nx, nz, 1.02, 1, 0.5);
  svg.push(`<path d="M${X(nx)} ${Y(nz - 1.55)} L${X(nx + 0.46)} ${Y(nz + 0.95)} L${X(nx)} ${Y(nz + 0.5)} L${X(nx - 0.46)} ${Y(nz + 0.95)}Z" fill="#fff" fill-opacity="0.7" stroke-width="2"/>`);
  text(nx, nz - 1.9, "N", 30, 1);
  rect(tx, tz, tx + 10, tz + 6, 3, 0.85); line(tx, tz + 2.4, tx + 10, tz + 2.4, 1.5, 0.6); line(tx, tz + 4.2, tx + 10, tz + 4.2, 1.5, 0.6);
  text(tx + 0.5, tz + 1.5, "BR Residences", 44, 1, "start");
  text(tx + 0.5, tz + 3.5, "Villa 07, general arrangement", 21, 0.9, "start");
  text(tx + 0.5, tz + 5.3, "Sheet A-101, scale 1:50", 21, 0.9, "start");
}
rect(SHEET.x - half + 0.7, SHEET.z - half + 0.7, SHEET.x + half - 0.7, SHEET.z + half - 0.7, 4, 0.6);

const image = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}"><rect width="100%" height="100%" fill="#000"/><g fill="none" stroke="#fff" stroke-linejoin="round" font-family="Segoe UI, Arial, sans-serif">${svg.join("")}</g></svg>`;
await sharp(Buffer.from(image), { limitInputPixels: false }).greyscale().webp({ quality: 74 }).toFile("public/textures/blueprint.webp");
console.log(`${parts.length} components, ${svg.length} marks`);
