import { DoubleSide, MeshBasicNodeMaterial, MeshStandardNodeMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader } from "three/webgpu";
import { attribute, color, dot, fract, luminance, materialColor, materialReference, mix, normalView, oneMinus, positionLocal, positionViewDirection, pow, sin, smoothstep, uv, vec3, vertexColor } from "three/tsl";
import { reach } from "./ground";
import { lampLight } from "./lamps";
import { U } from "./uniforms";

const FILES = ["stone", "concrete", "plaster", "lawn", "water-normal", "caustics", "blueprint"];
const LINEAR = new Set(["water-normal", "caustics", "blueprint"]);

export async function loadTextures(anisotropy, onProgress) {
  const loader = new TextureLoader();
  let done = 0;
  const entries = await Promise.all(
    FILES.map(async (name) => {
      const map = await loader.loadAsync(`/textures/${name}.webp`);
      map.wrapS = map.wrapT = RepeatWrapping;
      map.anisotropy = name === "blueprint" ? anisotropy : Math.min(anisotropy, 8);
      if (!LINEAR.has(name)) map.colorSpace = SRGBColorSpace;
      onProgress?.(++done / FILES.length);
      return [name, map];
    }),
  );
  return Object.fromEntries(entries);
}

/**
 * The house exists twice: as a card model in a studio and as a finished
 * building. Every surface blends between the two through U.world.
 */
const card = (finished, keep) => {
  const pale = vec3(0.8, 0.765, 0.71).mul(luminance(finished).mul(0.45).add(0.66));
  return mix(mix(pale, finished, keep), finished, U.world);
};
/** One graph for every finish, so they share a handful of shaders instead of one each. */
const FINISH = card(materialColor.rgb, materialReference("keep", "float"));
const LIT = FINISH.mul(lampLight);

/** How much of its own colour a finish keeps on the card model. */
const KEEP = { Graphite: 0.94, Steel: 0.9, Charcoal: 0.85, SmokedOak: 0.88, Thermowood: 0.86, SilverTravertine: 0.7, Leaf: 0.5, Bark: 0.6, Zoysia: 0.42, Asphalt: 0.5, Sienna: 0.85, Sage: 0.7 };

const LAMPS = { WarmLED: ["#ffbe78", 4.6, 0.2], Opal: ["#ffd3a0", 2.3, 0.42] };

function lamp(hex, power, atRest) {
  const material = new MeshBasicNodeMaterial();
  material.colorNode = color(hex).mul(mix(atRest, 1, U.lamps).mul(power));
  material.userData.casts = false;
  return material;
}

/** Architectural glass: clear face-on, mirror-like at a glancing angle. */
function glass(tint, clear) {
  const material = new MeshStandardNodeMaterial({ transparent: true, depthWrite: false, roughness: 0.05, metalness: 0, side: DoubleSide });
  const facing = oneMinus(dot(normalView, positionViewDirection).abs());
  material.colorNode = color(tint);
  material.opacityNode = mix(clear, 0.74, pow(facing, 3.2));
  material.envMapIntensity = 1.5;
  material.userData = { casts: false, receives: false, order: 5 };
  return material;
}

/**
 * Takes over the materials that came with the model. Maps, normals and
 * roughness are kept as authored; only the colour is routed through the blend.
 */
export function createAdopter() {
  const known = new Map();
  const keepOf = (name) => KEEP[name] ?? 0.62;

  // Finishes without a texture share this one; see join() in model/villa.js
  const plain = new MeshStandardNodeMaterial();
  const finish = attribute("finish", "vec3");
  plain.name = "Plain";
  plain.colorNode = card(attribute("color", "vec3"), finish.z);
  plain.emissiveNode = plain.colorNode.mul(lampLight);
  plain.roughnessNode = finish.x;
  plain.metalnessNode = finish.y;
  plain.userData = { plain: true, keepOf };

  const make = (source) => {
    if (LAMPS[source.name]) return lamp(...LAMPS[source.name]);
    if (source.name === "BronzeGlass") return glass("#2c3836", 0.12);
    if (source.name === "Crystal") return glass("#5f7f80", 0.16);

    if (!source.map && !source.vertexColors) return plain;

    const material = new MeshStandardNodeMaterial();
    for (const key of ["name", "map", "normalMap", "roughnessMap", "metalnessMap", "roughness", "metalness", "side", "vertexColors"]) material[key] = source[key];
    material.color.copy(source.color);
    material.normalScale.copy(source.normalScale);
    material.keep = keepOf(source.name);
    material.colorNode = FINISH;
    // three.js tints the finish by vertex colour, but not the light added to it
    material.emissiveNode = source.vertexColors ? LIT.mul(vertexColor().rgb) : LIT;
    if (material.map) material.map.anisotropy = 8;
    return material;
  };
  return (source) => {
    if (!known.has(source.name)) known.set(source.name, make(source));
    return known.get(source.name);
  };
}

/** Leaves: two-sided and tinted per leaf through uv.x. They sway very slightly. */
export function createFoliage() {
  const each = uv().x;
  const sway = sin(U.time.mul(0.9).add(positionLocal.x.mul(0.8)).add(each.mul(6.28))).mul(0.02);
  const risen = smoothstep(1, 9, reach(positionLocal.xz));
  const grow = vec3(1, risen, 1);
  const sunk = oneMinus(risen).mul(0.6);
  const make = (tint) => {
    const material = new MeshStandardNodeMaterial({ side: DoubleSide, roughness: 0.85 });
    material.positionNode = positionLocal.add(vec3(sway, 0, sway.mul(0.6))).mul(grow).sub(vec3(0, sunk, 0));
    material.colorNode = tint;
    return material;
  };
  const petals = mix(color("#7c1f3a"), color("#b03a58"), fract(each.mul(7)));
  const bark = new MeshStandardNodeMaterial({ roughness: 0.95 });
  bark.colorNode = color("#6d5a49");
  bark.positionNode = positionLocal.mul(grow).sub(vec3(0, sunk, 0));
  return {
    olive: make(mix(mix(color("#5c6b45"), color("#8f9a72"), each), color("#a07b5a"), smoothstep(0.93, 1, each))),
    cypress: make(mix(color("#26331f"), color("#46552f"), each)),
    bougainvillea: make(mix(mix(color("#3f4d2c"), color("#5d6b3e"), each), petals, smoothstep(0.55, 0.62, each))),
    bark,
  };
}
