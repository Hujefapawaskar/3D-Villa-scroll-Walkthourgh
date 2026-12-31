import { Mesh, MeshBasicNodeMaterial, PlaneGeometry } from "three/webgpu";
import { cameraPosition, clamp, color, dot, float, max, mix, normalize, oneMinus, positionWorld, pow, reflect, reflector, refract, smoothstep, texture, vec2, vec3 } from "three/tsl";
import { CLIFF_Z, POOL, SEA_LEVEL } from "@/data/site";
import { U } from "./uniforms";

const ripple = (map, p, scale, speed, strength) => {
  const a = texture(map, p.mul(scale).add(U.time.mul(vec2(speed, speed * 0.6)))).xy.mul(2).sub(1);
  const b = texture(map, p.yx.mul(scale * 1.7).sub(U.time.mul(vec2(speed * 0.7, speed)))).xy.mul(2).sub(1);
  const slope = a.add(b).mul(strength);
  return normalize(vec3(slope.x, 1, slope.y));
};

const fresnel = (n, v) => pow(oneMinus(clamp(dot(n, v), 0, 1)), 5).mul(0.96).add(0.03);

/**
 * The pool. The floor is ray-traced analytically through the surface, so it
 * refracts and carries caustics without a transparent pass.
 */
export function createPool(maps, sky, { mirror = false } = {}) {
  const p = positionWorld.xz;
  const v = normalize(cameraPosition.sub(positionWorld));
  const n = ripple(maps["water-normal"], p, 0.16, 0.016, 0.16);

  const into = refract(v.negate(), n, 1 / 1.33);
  const hit = p.add(into.xz.mul(float(POOL.depth).div(max(into.y.negate(), 0.18))));
  const caustic = texture(maps.caustics, hit.mul(0.34).add(U.time.mul(0.022))).r.mul(texture(maps.caustics, hit.mul(0.27).sub(U.time.mul(0.017)).add(0.37)).r).mul(3.4);
  const tile = texture(maps.stone, hit.div(2.4)).rgb;
  const day = tile.mul(color("#4fb3b8")).mul(caustic.mul(0.85).add(0.62));
  const lit = tile.mul(color("#1c8f9c")).mul(caustic.mul(1.1).add(0.5)).mul(1.15); // lit from below at night
  const model = tile.mul(color("#5fb0b6")).mul(0.95);
  const floor = mix(mix(model, lit.mul(0.8), U.night), mix(day, lit, U.night), U.world);

  const r = reflect(v.negate(), n);
  const above = normalize(vec3(r.x, r.y.abs().max(0.015), r.z));
  let reflected = mix(vec3(0.82, 0.8, 0.76), sky.sample(above), U.sky);
  let target = null;
  if (mirror) {
    const bounce = reflector({ resolutionScale: 0.5, bounces: false });
    bounce.uvNode = bounce.uvNode.add(n.xz.mul(vec2(0.18, 0.12)));
    target = bounce.target;
    target.rotateX(-Math.PI / 2);
    reflected = bounce.rgb;
  }
  const glint = pow(max(dot(above, U.sun), 0), 700).mul(9).mul(oneMinus(U.night)).mul(U.sky);

  const material = new MeshBasicNodeMaterial({ fog: false });
  material.colorNode = mix(floor, reflected, fresnel(n, v)).add(color("#ffd9a0").mul(glint));

  const mesh = new Mesh(new PlaneGeometry(POOL.x2 - POOL.x1, POOL.z2 - POOL.z1).rotateX(-Math.PI / 2), material);
  mesh.position.set((POOL.x1 + POOL.x2) / 2, POOL.water, (POOL.z1 + POOL.z2) / 2);
  mesh.name = mirror ? "pool-mirror" : "pool";
  if (target) {
    target.position.copy(mesh.position);
    target.updateMatrixWorld();
  }
  return { mesh, target };
}

export function createSea(maps, sky) {
  const p = positionWorld.xz;
  const toEye = cameraPosition.sub(positionWorld);
  const distance = toEye.length();
  const v = toEye.div(distance);
  const calm = smoothstep(900, 20, distance);
  const swell = ripple(maps["water-normal"], p, 0.011, 0.0032, 0.34);
  const chop = ripple(maps["water-normal"], p, 0.052, 0.011, 0.3);
  const n = normalize(mix(vec3(0, 1, 0), normalize(swell.add(chop)), calm.mul(0.85).add(0.12)));

  const r = reflect(v.negate(), n);
  const above = normalize(vec3(r.x, r.y.abs().max(0.01), r.z));
  const deep = mix(mix(color("#2b5561"), color("#5d6a72"), smoothstep(0, 500, distance)), color("#0a0b16"), U.night);
  const water = mix(deep, sky.sample(above).mul(0.94), fresnel(n, v).mul(0.9));
  const glitter = pow(max(dot(above, U.sun), 0), 240).mul(mix(2.4, 5, calm)).mul(oneMinus(U.night));

  const level = normalize(vec3(v.x.negate(), 0.012, v.z.negate()));
  const haze = smoothstep(260, 1050, distance).mul(0.86);

  const material = new MeshBasicNodeMaterial({ fog: false });
  // While the studio is still up, the sea is part of its backdrop
  material.colorNode = mix(sky.backdrop(level), mix(water.add(color("#ffc98a").mul(glitter)), sky.sample(level), haze), U.sky);

  const mesh = new Mesh(new PlaneGeometry(3200, 1700).rotateX(-Math.PI / 2), material);
  mesh.position.set(0, SEA_LEVEL, CLIFF_Z - 840);
  mesh.name = "sea";
  return mesh;
}
