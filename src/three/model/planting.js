import { GRADE } from "@/data/site";
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Group, Mesh, TubeGeometry, Vector3 } from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** Small deterministic generator, so the garden is identical on every visit. */
const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

class Leaves {
  p = []; n = []; uv = []; i = [];

  /** One leaf: a folded diamond. uv.x carries its random tint, uv.y its sway. */
  leaf(c, out, size, rand, slim = 0.34) {
    const dir = new Vector3(rand() - 0.5, rand() - 0.35, rand() - 0.5).normalize().lerp(out, 0.35).normalize();
    const side = new Vector3().crossVectors(dir, new Vector3(rand() - 0.5, 1, rand() - 0.5)).normalize().multiplyScalar(size * slim);
    const tip = c.clone().addScaledVector(dir, size), mid = c.clone().addScaledVector(dir, size * 0.5);
    const base = this.p.length / 3, tint = rand();
    // Normals follow the canopy rather than the leaf, so trees shade as volumes
    const nn = out.clone().lerp(new Vector3(0, 1, 0), 0.35).normalize();
    for (const q of [c, mid.clone().add(side), tip, mid.clone().sub(side)]) {
      this.p.push(q.x, q.y, q.z); this.n.push(nn.x, nn.y, nn.z); this.uv.push(tint, 1);
    }
    this.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  blob(center, radius, count, size, rand, squash = 0.8, slim) {
    for (let k = 0; k < count; k++) {
      const out = new Vector3(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1).normalize();
      const r = radius * Math.cbrt(0.3 + rand() * 0.7);
      this.leaf(new Vector3(center.x + out.x * r, center.y + out.y * r * squash, center.z + out.z * r), out, size * (0.7 + rand() * 0.6), rand, slim);
    }
  }

  mesh(material) {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute("normal", new BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute("uv", new BufferAttribute(new Float32Array(this.uv), 2));
    g.setIndex(this.i);
    const mesh = new Mesh(g, material);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}

function olive(parent, leaves, bark, x, z, scale, seed) {
  const rand = seeded(seed), base = new Vector3(x, 0, z);
  const at = (dx, y, dz) => new Vector3(dx, y, dz).multiplyScalar(scale).add(base);
  const trunk = [at(0, -0.1, 0), at(0.12, 0.55, 0.05), at(-0.06, 1.05, 0.1), at(0.06, 1.6, 0)];
  parent.add(new Mesh(new TubeGeometry(new CatmullRomCurve3(trunk), 10, 0.15 * scale, 7), bark));
  for (let b = 0; b < 6; b++) {
    const a = (b / 6) * 6.283 + rand(), r = 0.65 + rand() * 0.6, h = 2.1 + rand() * 0.8;
    const end = at(Math.cos(a) * r, h, Math.sin(a) * r);
    parent.add(new Mesh(new TubeGeometry(new CatmullRomCurve3([trunk[2], at(Math.cos(a) * r * 0.35, 1.7, Math.sin(a) * r * 0.35), end]), 6, 0.055 * scale, 5), bark));
    leaves.blob(end, 0.72 * scale, 330, 0.17 * scale, rand, 0.72);
  }
  leaves.blob(at(0, 2.7, 0), 0.8 * scale, 380, 0.17 * scale, rand, 0.7);
}

/** Trees and hedges beyond the plot. The garden inside it belongs to the model. */
export function buildPlanting({ olive: silver, cypress, bougainvillea, bark }, density = 1) {
  const garden = new Group();
  garden.name = "planting";
  garden.position.y = GRADE;
  const light = new Leaves(), dark = new Leaves(), bloom = new Leaves();
  const n = (count) => Math.round(count * density);
  const rand = seeded(42);

  for (const [x, z, s, seed] of [[12.6, 5.8, 1.15, 1], [13.4, -6.2, 1.3, 6], [-12.8, -7.6, 1.35, 4], [-12.4, 3.2, 1.2, 5], [15.6, 17.6, 1.3, 7], [-11.2, 17.2, 1.25, 8]])
    olive(garden, light, bark, x, z, s, seed);

  // Cypress
  for (const [x, z, h] of [[-11.6, 7.2, 6.8], [-12.9, 8, 7.6], [-14.4, -0.6, 7.2], [11.9, 1.2, 6.9], [13.2, 0.4, 7.8], [14.8, 8, 7.4], [-15.2, -3.2, 8], [16, -3.4, 7.6]])
    for (let y = 0.3; y < h; y += 0.42) {
      const r = 0.66 * Math.sin(Math.min(1, (y + 0.7) / 1.9) * 1.57) * Math.pow(1 - y / h, 0.55) + 0.08;
      dark.blob(new Vector3(x, y, z), r, n(62), 0.22, rand, 0.7, 0.28);
    }

  // Umbrella pines, which frame the sea and close the street
  for (const [x, z, h, r] of [[-17.5, -10.4, 6.4, 3.1], [-20.5, -7, 7.6, 3.5], [17.8, -10, 6.8, 3], [21.5, -6.5, 7.8, 3.6], [-19, 8, 8.2, 3.8], [20, 7, 8.4, 3.8], [-15, 21, 8, 3.6], [15.5, 22, 8.2, 3.6], [-2, 24, 7.8, 3.6], [7.5, 25, 8.4, 3.8], [-25, 20, 8.6, 4], [26, 19, 8.6, 4]]) {
    garden.add(new Mesh(new TubeGeometry(new CatmullRomCurve3([new Vector3(x, -0.2, z), new Vector3(x + 0.3, h * 0.45, z), new Vector3(x - 0.1, h, z)]), 8, 0.18, 7), bark));
    for (let k = 0; k < 7; k++) {
      const a = rand() * 6.283, d = rand() * r * 0.62;
      dark.blob(new Vector3(x + Math.cos(a) * d, h + rand() * 0.9, z + Math.sin(a) * d), r * 0.52, n(300), 0.32, rand, 0.42, 0.26);
    }
  }

  // Clipped hedges along the two sides, bougainvillea spilling over them
  for (const side of [-1, 1]) {
    const x1 = side * 10.6 - 0.35, x2 = side * 10.6 + 0.35;
    for (let k = 0; k < n(5600); k++) {
      const c = new Vector3(x1 + rand() * (x2 - x1), rand() * 1.5, -11.6 + rand() * 20.6);
      dark.leaf(c, new Vector3(c.x < side * 10.6 ? -0.6 : 0.6, 0.7, rand() - 0.5).normalize(), 0.16, rand, 0.42);
    }
    for (let z = -11; z < 9; z += 2.3) bloom.blob(new Vector3(side * 10.6, 1.35 + rand() * 0.3, z + rand()), 0.62, n(240), 0.14, rand, 0.7);
  }
  for (let k = 0; k < 14; k++) (k % 3 ? bloom : light).blob(new Vector3((k % 2 ? 11 : -6) + (k % 2 ? 1 : -1) * k * 0.7 + rand(), 0.35, 16 + rand() * 1.4), 0.42 + rand() * 0.25, n(230), 0.13, rand, 0.8);

  // Low scrub where the lawn meets the cliff
  for (let x = -44; x < 44; x += 1.15) (rand() > 0.35 ? light : dark).blob(new Vector3(x + rand(), 0.02 + rand() * 0.12, -12.1 - rand() * 0.5), 0.3 + rand() * (Math.abs(x) > 10 ? 0.5 : 0.12), n(90), 0.13, rand, 0.7);

  // Every trunk and branch becomes one mesh
  const wood = [];
  garden.updateMatrixWorld(true);
  garden.traverse((mesh) => mesh.isMesh && wood.push(mesh.geometry.applyMatrix4(mesh.matrixWorld.premultiply(garden.matrixWorld.clone().invert()))));
  garden.clear();
  const trunks = new Mesh(mergeGeometries(wood), bark);
  trunks.castShadow = trunks.receiveShadow = true;

  garden.add(trunks, light.mesh(silver), dark.mesh(cypress), bloom.mesh(bougainvillea));
  return garden;
}
