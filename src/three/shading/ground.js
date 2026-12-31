import { Mesh, MeshStandardNodeMaterial, PlaneGeometry } from "three/webgpu";
import { cameraPosition, color, float, length, max, mix, mx_noise_float, normalize, positionWorld, pow, smoothstep, texture, vec2, vec3 } from "three/tsl";
import { CLIFF_Z, GRADE, SHEET } from "@/data/site";
import { U } from "./uniforms";

/** How far inside the finished garden a point is, in metres, as it spreads from the door. */
export const reach = (p) => U.world.mul(U.world).mul(260).sub(length(p.sub(vec2(0, 4))));

/**
 * The sheet of paper the model stands on. As the camera reaches the door the
 * garden grows outwards from it and the drawing becomes the site.
 */
export function createGround(maps, sky) {
  const p = positionWorld.xz;
  const ragged = mx_noise_float(p.mul(0.35)).mul(3.2).add(mx_noise_float(p.mul(1.4)));
  const grown = reach(p).add(ragged).smoothstep(-0.6, 0.6).mul(smoothstep(0, 0.05, U.world));

  const away = positionWorld.sub(cameraPosition);
  const distance = away.length();
  const horizon = normalize(vec3(away.x, 0.03, away.z));
  const backdrop = sky.backdrop(horizon);

  // Paper and ink
  const local = p.sub(vec2(SHEET.x, SHEET.z));
  const sheet = vec2(local.x, local.y.negate()).div(SHEET.size).add(0.5);
  const half = SHEET.size / 2;
  const inside = smoothstep(half, half - 0.3, max(local.x.abs(), local.y.abs()));
  const drawn = smoothstep(-1.5, 1.5, U.ink.mul(56).sub(length(p)).add(ragged));
  // Fine lines fade in the distance, so they are given back some weight
  const ink = pow(texture(maps.blueprint, sheet).r, mix(0.62, 0.85, U.night)).mul(inside).mul(drawn);
  const fibre = texture(maps.plaster, p.div(9)).r;
  const paper = mix(color("#e4d9c9"), color("#3a1522"), U.night).mul(fibre.mul(0.24).add(0.8));
  const line = mix(color("#571524"), color("#e8cfae"), U.night);
  const drawing = mix(paper, line, ink.mul(0.94));

  // Garden, with the street carried on past the plot
  const lawn = texture(maps.lawn, p.div(4)).rgb.mul(1.1);
  const gravel = texture(maps.concrete, p.div(5)).rgb.mul(color("#cdb892"));
  const beds = smoothstep(0.02, 0.2, mx_noise_float(p.mul(0.11)).add(0.02)).mul(smoothstep(34, 18, length(p)));
  const road = smoothstep(9.7, 9.85, p.y).mul(smoothstep(14.6, 14.45, p.y));
  // Far from the model the sheet melts into the studio backdrop
  const far = smoothstep(34, 74, length(local)).mul(float(1).sub(grown));

  const garden = mix(mix(lawn, gravel, beds), texture(maps.concrete, p.div(3)).rgb.mul(0.2), road);

  const material = new MeshStandardNodeMaterial({ metalness: 0 });
  const haze = smoothstep(50, 175, distance).mul(0.8).mul(grown);
  material.colorNode = mix(drawing, garden, grown).mul(float(1).sub(max(far, haze)));
  material.roughnessNode = mix(float(0.92), float(1), grown);
  // At midnight the drawing glows faintly, like a light table.
  material.emissiveNode = line.mul(ink).mul(U.night).mul(0.16).mul(float(1).sub(grown)).add(backdrop.mul(max(far, haze)));

  const land = new Mesh(new PlaneGeometry(320, 170).rotateX(-Math.PI / 2), material);
  land.position.set(0, GRADE, CLIFF_Z + 85);
  land.receiveShadow = true;
  land.name = "land";

  // The part of the sheet that hangs over the sea disappears with the drawing.
  const overhang = new MeshStandardNodeMaterial({ metalness: 0, roughness: 0.92 });
  overhang.colorNode = drawing.mul(float(1).sub(far));
  overhang.emissiveNode = line.mul(ink).mul(U.night).mul(0.16).add(backdrop.mul(far));
  overhang.maskNode = grown.lessThan(0.5);
  const flap = new Mesh(new PlaneGeometry(320, 150).rotateX(-Math.PI / 2), overhang);
  flap.position.set(0, GRADE, CLIFF_Z - 75);
  flap.receiveShadow = true;
  flap.name = "overhang";

  return { land, flap };
}
