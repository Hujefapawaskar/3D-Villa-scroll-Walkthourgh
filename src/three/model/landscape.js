import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, PlaneGeometry } from "three/webgpu";
import { cameraPosition, color, mix, mx_noise_float, normalize, positionWorld, smoothstep, texture, uv, vec2, vec3 } from "three/tsl";
import { CLIFF_Z, GRADE, SEA_LEVEL } from "@/data/site";
import { reach } from "../shading/ground";
import { U } from "../shading/uniforms";

const TOP = GRADE - 0.01;
const FOOT = SEA_LEVEL - 1.5;

/** Layered sines stand in for noise; the shape only has to look unplanned. */
const bulge = (x, y) =>
  Math.sin(x * 0.21 + y * 0.35) * 1.1 + Math.sin(x * 0.53 - y * 0.6 + 1.7) * 0.7 + Math.sin(x * 1.31 + y * 1.1 + 4.1) * 0.35 + Math.sin(x * 2.9 - y * 2.3) * 0.16;

/** Repeatable jitter in -1..1 for a grid point. */
const jitter = (a, b) => {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return (n - Math.floor(n)) * 2 - 1;
};

/** The rock face under the garden: broken ledges, faceted like the paper model's own cuts. */
export function createCliff(maps) {
  const geometry = new PlaneGeometry(300, 1, 300, 12);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const column = i % 301, row = Math.floor(i / 301);
    const down = row / 12; // 0 at the lawn, 1 under the sea
    const loose = row > 0 && row < 12 ? 1 : 0;
    const x = position.getX(i) + jitter(column, row) * 0.42 * loose;
    const y = TOP + (FOOT - TOP) * down + jitter(row, column) * 0.4 * loose;
    const ledge = Math.floor(down * 4 + Math.sin(x * 0.4) * 0.5) * 0.5;
    const out = row === 0 ? 0 : 0.2 + down * 1.7 + ledge + bulge(x, y) * Math.min(1, down * 2.4) + jitter(column + 9, row + 5) * 0.34;
    position.setXYZ(i, x, y, CLIFF_Z - Math.max(0, out));
  }
  const p = positionWorld;
  const grain = texture(maps.concrete, vec2(p.x.add(p.z), p.y).div(4)).r;
  const strata = mx_noise_float(vec3(p.x.mul(0.12), p.y.mul(1.3), p.z.mul(0.3))).mul(0.5).add(0.5);
  const wet = smoothstep(SEA_LEVEL + 2.6, SEA_LEVEL + 0.4, p.y);
  const scrub = smoothstep(TOP - 2.6, TOP, p.y.add(mx_noise_float(p.mul(0.5)).mul(1.8)));
  const rock = mix(color("#2f2d2c"), color("#6b6660"), strata).mul(grain.mul(0.7).add(0.5));

  const material = new MeshStandardNodeMaterial({ side: DoubleSide, flatShading: true });
  material.colorNode = mix(mix(rock, color("#3c4629"), scrub.mul(0.85)), rock.mul(0.4), wet);
  material.roughnessNode = mix(1, 0.45, wet);
  material.maskNode = reach(p.xz).greaterThan(0);

  const cliff = new Mesh(geometry, material);
  cliff.name = "cliff";
  return cliff;
}

/** Two ridges inland, so the garden ends in a coastline and not in a straight edge. */
export function createHills(sky) {
  const position = [], uvs = [], index = [];
  const steps = 160;
  [[128, 15, 0.35], [152, 27, 1]].forEach(([radius, height, tone], ridge) => {
    const start = position.length / 3;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, a = t * Math.PI, taper = Math.pow(Math.sin(a), 0.55);
      const top = height * taper * (0.55 + 0.25 * Math.sin(t * 9 + ridge * 2.1) + 0.14 * Math.sin(t * 23 + ridge) + 0.05 * Math.sin(t * 61));
      const x = Math.cos(a) * radius, z = CLIFF_Z + Math.sin(a) * radius;
      position.push(x, GRADE - 1, z, x, GRADE + top, z);
      uvs.push(tone, 0, tone, 1);
      if (i) { const k = start + i * 2; index.push(k - 2, k, k - 1, k - 1, k, k + 1); }
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uvs), 2));
  geometry.setIndex(index);

  const away = positionWorld.sub(cameraPosition);
  const air = sky.backdrop(normalize(vec3(away.x, away.y.max(2), away.z)));
  const slope = mix(color("#59475a"), color("#0f0c18"), U.night);
  const material = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false });
  material.colorNode = mix(air, slope, U.sky.mul(mix(0.62, 0.34, uv().x)).mul(mix(0.55, 1, uv().y)));
  const hills = new Mesh(geometry, material);
  hills.name = "hills";
  return hills;
}
