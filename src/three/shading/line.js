import { BufferAttribute, BufferGeometry, Group, Mesh, MeshBasicNodeMaterial, DoubleSide } from "three/webgpu";
import { abs, color, exp, max, mix, oneMinus, smoothstep, step, uv } from "three/tsl";
import { LINE, surfaceAt } from "@/data/site";
import { U } from "./uniforms";

/** Rounds the corners of a polyline, then samples it evenly. */
function trace(points, radius = 0.45, spacing = 0.1) {
  const path = [];
  const push = (x, z) => path.push([x, z]);
  push(...points[0]);
  for (let i = 1; i < points.length - 1; i++) {
    const [a, b, c] = [points[i - 1], points[i], points[i + 1]];
    const toA = [a[0] - b[0], a[1] - b[1]], toC = [c[0] - b[0], c[1] - b[1]];
    const la = Math.hypot(...toA), lc = Math.hypot(...toC), r = Math.min(radius, la / 2.2, lc / 2.2);
    const s = [b[0] + (toA[0] / la) * r, b[1] + (toA[1] / la) * r], e = [b[0] + (toC[0] / lc) * r, b[1] + (toC[1] / lc) * r];
    for (let k = 0; k <= 10; k++) {
      const t = k / 10, u = 1 - t;
      push(u * u * s[0] + 2 * u * t * b[0] + t * t * e[0], u * u * s[1] + 2 * u * t * b[1] + t * t * e[1]);
    }
  }
  push(...points[points.length - 1]);

  const out = [];
  for (let i = 0; i < path.length - 1; i++) {
    const [a, b] = [path[i], path[i + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const steps = Math.max(1, Math.ceil(d / spacing));
    for (let k = 0; k < steps; k++) out.push([a[0] + ((b[0] - a[0]) * k) / steps, a[1] + ((b[1] - a[1]) * k) / steps]);
  }
  out.push(path[path.length - 1]);
  return out;
}

function ribbon(points, width, heightAt) {
  const pts = trace(points);
  const position = [], normal = [], uvs = [], index = [];
  let total = 0;
  const along = pts.map((p, i) => (i ? (total += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1])) : 0));
  pts.forEach(([x, z], i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
    const y = heightAt(x, z);
    position.push(x + (nx * width) / 2, y, z + (nz * width) / 2, x - (nx * width) / 2, y, z - (nz * width) / 2);
    normal.push(0, 1, 0, 0, 1, 0);
    uvs.push(along[i] / total, 0, along[i] / total, 1);
    if (i) { const k = i * 2; index.push(k - 2, k - 1, k, k - 1, k + 1, k); }
  });
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uvs), 2));
  g.setIndex(index);
  g.userData.length = total;
  return g;
}

/** A filament with a hot core, a soft halo and a bright head where it is being drawn. */
function filament(progress, { core = 0.1, soft = 3.4, tint = "#f0a93c", strength = 1 } = {}) {
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide, fog: false });
  const across = abs(uv().y.sub(0.5)).mul(2);
  const body = smoothstep(core, core * 0.45, across);
  const halo = exp(across.mul(-soft)).mul(oneMinus(across)).mul(0.3);
  const drawn = oneMinus(step(progress, uv().x)).mul(step(0.0005, progress));
  const head = smoothstep(0.06, 0, progress.sub(uv().x)).mul(drawn).mul(smoothstep(1, 0.97, progress));
  const hot = mix(color("#ffc566").mul(2.6), color(tint).mul(mix(1.12, 2.3, max(U.night, U.world.mul(0.5)))), body).add(color("#ffe2a8").mul(head.mul(3)));
  m.colorNode = hot.mul(strength);
  m.opacityNode = body.add(halo).min(1).mul(drawn).mul(U.lineGlow);
  return m;
}

export function createLine() {
  const group = new Group();
  group.name = "line";
  const add = (points, width, height, progress, options) => {
    const mesh = new Mesh(ribbon(points, width, height), filament(progress, options));
    mesh.renderOrder = 3;
    group.add(mesh);
  };
  // Looking a step ahead both ways keeps the ribbon outside every riser
  const above = (gap) => (x, z) => Math.max(surfaceAt(x, z - 0.1), surfaceAt(x, z + 0.1)) + gap;
  add(LINE.approach, 0.9, above(0.035), U.lineApproach, { core: 0.22, soft: 4.5 });
  add(LINE.interior, 0.26, above(0.016), U.lineInterior, { core: 0.12, soft: 4 });
  add(LINE.horizon, 0.26, above(0.03), U.lineHorizon, { core: 0.12, soft: 4 });

  // The wide band that marks circulation on the exploded plan
  const plan = new Group();
  for (const route of LINE.circulation) {
    const mesh = new Mesh(ribbon(route, 0.42, () => 0.04), filament(U.linePlan, { core: 0.7, soft: 5 }));
    mesh.renderOrder = 3;
    plan.add(mesh);
  }
  group.add(plan);
  return { group, plan };
}

