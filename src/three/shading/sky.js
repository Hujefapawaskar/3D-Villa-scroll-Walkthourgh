import { BackSide, ClampToEdgeWrapping, HalfFloatType, LinearFilter, Mesh, MeshBasicNodeMaterial, NodeMaterial, QuadMesh, RenderTarget, RepeatWrapping, SphereGeometry } from "three/webgpu";
import { Fn, clamp, color, cos, dot, equirectUV, float, floor, fract, fwidth, max, mix, mx_fractal_noise_float, normalize, pmremTexture, positionWorld, cameraPosition, pow, sin, smoothstep, texture, uv, vec3, vec4 } from "three/tsl";
import { U } from "./uniforms";

const directionFromUv = Fn(() => {
  const phi = uv().x.sub(0.5).mul(Math.PI * 2);
  const theta = uv().y.sub(0.5).mul(Math.PI);
  return vec3(cos(phi).mul(cos(theta)), sin(theta), sin(phi).mul(cos(theta)));
});

const cloudField = (dir, scale, stretch) => {
  const plane = dir.xz.div(max(dir.y, 0).add(0.16));
  return mx_fractal_noise_float(vec3(plane.x.mul(scale), plane.y.mul(scale * stretch), 3.7), 6, 2.1, 0.52);
};

/** Low sun over water: amber at the horizon, rose above it, slate overhead. */
const sunsetSky = Fn(() => {
  const dir = directionFromUv().toVar();
  const h = dir.y;
  const toSun = dot(dir, U.sun).max(0);
  const around = dot(normalize(dir.xz.add(1e-4)), normalize(U.sun.xz)).mul(0.5).add(0.5);

  const low = mix(color("#c78d8c"), color("#ffb566"), pow(around, 2));
  const mid = mix(color("#8a7f9d"), color("#dd9a86"), around);
  const high = mix(color("#46567c"), color("#5f7299"), around);
  const sky = mix(mix(low, mid, smoothstep(0, 0.2, h)), high, smoothstep(0.12, 0.7, h)).toVar();

  const n = cloudField(dir, 0.55, 1.9);
  const veil = smoothstep(0.02, 0.5, n).mul(smoothstep(0.015, 0.12, h)).mul(float(1).sub(smoothstep(0.55, 0.95, h)));
  const lit = mix(color("#8d6c86"), color("#ffc7a0"), clamp(around.mul(1.1).sub(n.mul(0.35)), 0, 1));
  sky.assign(mix(sky, lit, veil.mul(0.72)));

  sky.addAssign(color("#ffb35c").mul(pow(toSun, 7).mul(0.42)));
  sky.addAssign(color("#ffd59a").mul(pow(toSun, 90).mul(1.3)));
  sky.addAssign(color("#fff0d0").mul(smoothstep(0.99955, 0.99985, toSun).mul(26)));

  const ground = mix(color("#8a7565"), color("#c79a74"), around);
  return vec4(mix(ground, sky, smoothstep(-0.02, 0.004, h)), 1);
});

/** Midnight: burgundy at the edge of the sea, a moon where the sun went down. */
const nightSky = Fn(() => {
  const dir = directionFromUv().toVar();
  const h = dir.y;
  const around = dot(normalize(dir.xz.add(1e-4)), normalize(U.sun.xz)).mul(0.5).add(0.5);
  const sky = mix(mix(color("#3b1f35"), color("#1c1a33"), smoothstep(0, 0.22, h)), color("#080a18"), smoothstep(0.1, 0.8, h)).toVar();
  sky.mulAssign(mix(0.7, 1.25, around));

  const n = cloudField(dir, 0.5, 1.8);
  const veil = smoothstep(0.05, 0.55, n).mul(smoothstep(0.015, 0.14, h));
  sky.assign(mix(sky, color("#3a2a44"), veil.mul(0.4)));

  const moon = normalize(vec3(-0.34, 0.34, -0.88));
  const m = dot(dir, moon).max(0);
  sky.addAssign(color("#e9e4ff").mul(smoothstep(0.99972, 0.99982, m).mul(4)));
  sky.addAssign(color("#8f8bc4").mul(pow(m, 60).mul(0.26)));
  return vec4(mix(color("#120c14"), sky, smoothstep(-0.02, 0.004, h)), 1);
});

/**
 * Stars are too fine for the baked map, so they are drawn live: one to a cell of
 * a grid around the camera, about a pixel across on any screen.
 */
const starlight = Fn(([dir]) => {
  const cells = 120;
  const cell = floor(dir.mul(cells)).toVar();
  const seed = fract(sin(vec3(dot(cell, vec3(127.1, 311.7, 74.7)), dot(cell, vec3(269.5, 183.3, 246.1)), dot(cell, vec3(113.5, 271.9, 124.6)))).mul(43758.5453)).toVar();
  const place = normalize(cell.add(0.5).add(seed.sub(0.5).mul(0.5)));
  const pixel = fwidth(dir).length();
  const size = pixel.mul(mix(0.7, 1.7, pow(seed.x, 6)));
  const glow = smoothstep(size, size.mul(0.15), dir.sub(place).length());
  const twinkle = sin(U.time.mul(mix(0.6, 2.2, seed.y)).add(seed.z.mul(40))).mul(0.28).add(0.72);
  return glow.mul(smoothstep(0.93, 1, seed.y)).mul(twinkle).mul(mix(0.5, 2.2, seed.x)).mul(smoothstep(0.03, 0.3, dir.y));
});

/** The photographic studio the paper model stands in. */
const studioSky = Fn(() => {
  const dir = directionFromUv().toVar();
  const key = pow(dot(dir, normalize(vec3(-0.5, 0.62, 0.6))).max(0), 5);
  const rim = pow(dot(dir, normalize(vec3(0.8, 0.35, -0.5))).max(0), 7);
  const base = mix(color("#cfc6ba"), color("#f3eee6"), smoothstep(-0.3, 0.8, dir.y));
  return vec4(base.mul(0.82).add(color("#fff3df").mul(key.mul(2.6))).add(color("#dfe6f2").mul(rim.mul(1.1))), 1);
});

function bake(renderer, node, width) {
  const target = new RenderTarget(width, width / 2, { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: ClampToEdgeWrapping });
  const material = new NodeMaterial();
  material.fragmentNode = node();
  const quad = new QuadMesh(material);
  const previous = renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  quad.render(renderer);
  renderer.setRenderTarget(previous);
  material.dispose();
  return target.texture;
}

/**
 * Skies are procedural but painted once into half-float maps, then reused for
 * the backdrop, the water reflections and image-based lighting.
 */
export function createSky(renderer, { size = 2048 } = {}) {
  const studio = bake(renderer, studioSky, 256);
  const sunset = bake(renderer, sunsetSky, size);
  const night = bake(renderer, nightSky, size);

  const pmrem = renderer.getPMREMGenerator();
  const light = [studio, sunset, night].map((map) => pmremTexture(pmrem.fromEquirectangular(map).texture));
  const environmentNode = mix(mix(light[0].mul(0.92), light[1].mul(1.05), U.world), light[2].mul(mix(6.5, 1.5, U.world)), U.night);

  /** Colour of the sky in a world direction; used by both bodies of water. */
  const sample = (dir) => {
    const at = equirectUV(dir);
    return mix(texture(sunset, at).level(0).rgb, texture(night, at).level(0).rgb, U.night);
  };

  const material = new MeshBasicNodeMaterial({ side: BackSide, depthWrite: false, fog: false });
  const dir = normalize(positionWorld.sub(cameraPosition));
  const paper = mix(color("#dccfbe"), color("#260c16"), U.night);
  /** What the camera sees behind everything: the studio, or the real sky. */
  const backdrop = (d) => mix(paper.mul(mix(1, 1.12, smoothstep(0.02, 0.55, d.y))), sample(d), U.sky);
  material.colorNode = backdrop(dir).add(color("#f1ecff").mul(starlight(dir)).mul(U.night).mul(U.sky));
  const dome = new Mesh(new SphereGeometry(900, 48, 32), material);
  dome.name = "sky";
  dome.frustumCulled = false;
  dome.renderOrder = -10;

  return { dome, sample, environmentNode, backdrop };
}
