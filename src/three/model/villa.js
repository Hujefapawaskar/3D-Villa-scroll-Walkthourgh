import { Box3, BufferAttribute, BufferGeometry, Group, Matrix3, Mesh, Vector3 } from "three/webgpu";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

/** The way each elevation slides when a floor is pulled apart. */
const OUTWARD = { Front: [0, 1], Back: [0, -1], Left: [-1, 0], Right: [1, 0] };

const v = new Vector3();
const normalMatrix = new Matrix3();

/**
 * Joins meshes that share a finish into one, in the space of `root`. Plain
 * finishes have no textures, so they all become a single mesh that carries its
 * colour, roughness and metalness per vertex.
 */
function join(root, adopt) {
  root.updateWorldMatrix(true, true);
  const toRoot = root.matrixWorld.clone().invert();
  const batches = new Map();
  root.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const material = adopt(mesh.material);
    if (!batches.has(material)) batches.set(material, []);
    batches.get(material).push(mesh);
  });

  const group = new Group();
  group.name = root.name;
  for (const [material, meshes] of batches) {
    const plain = Boolean(material.userData.plain);
    const first = meshes[0].geometry.attributes;
    const sizes = { position: 3, normal: 3 };
    if (plain) Object.assign(sizes, { color: 3, finish: 3 });
    else for (const [name, size] of [["uv", 2], ["tangent", 4], ["color", 3]]) if (first[name]) sizes[name] = size;

    const count = meshes.reduce((sum, { geometry }) => sum + geometry.attributes.position.count, 0);
    const arrays = Object.fromEntries(Object.entries(sizes).map(([name, size]) => [name, new Float32Array(count * size)]));
    const index = [];
    let start = 0;
    for (const { geometry, matrixWorld, material: source } of meshes) {
      const matrix = matrixWorld.clone().premultiply(toRoot);
      normalMatrix.getNormalMatrix(matrix);
      const { position, normal, uv, tangent, color } = geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        const at = start + i;
        v.fromBufferAttribute(position, i).applyMatrix4(matrix).toArray(arrays.position, at * 3);
        v.fromBufferAttribute(normal, i).applyNormalMatrix(normalMatrix).toArray(arrays.normal, at * 3);
        if (arrays.uv) arrays.uv.set([uv.getX(i), uv.getY(i)], at * 2);
        if (arrays.tangent) {
          v.fromBufferAttribute(tangent, i).transformDirection(matrix).toArray(arrays.tangent, at * 4);
          arrays.tangent[at * 4 + 3] = tangent.getW(i);
        }
        if (plain) {
          source.color.toArray(arrays.color, at * 3);
          arrays.finish.set([source.roughness, source.metalness, material.userData.keepOf(source.name)], at * 3);
        } else if (arrays.color) arrays.color.set([color.getX(i), color.getY(i), color.getZ(i)], at * 3);
      }
      const order = geometry.index;
      for (let i = 0; i < order.count; i++) index.push(order.getX(i) + start);
      start += position.count;
    }

    const geometry = new BufferGeometry();
    for (const [name, size] of Object.entries(sizes)) geometry.setAttribute(name, new BufferAttribute(arrays[name], size));
    geometry.setIndex(index);
    const mesh = new Mesh(geometry, material);
    const { casts = true, receives = true, order = 0 } = material.userData;
    mesh.castShadow = casts;
    mesh.receiveShadow = receives;
    mesh.renderOrder = order;
    mesh.matrixAutoUpdate = false;
    group.add(mesh);
  }
  return group;
}

/**
 * Loads Villa 07 twice over: once joined into a standing house that is cheap to
 * draw, and once as things that move: three floors, the roof, and four
 * elevations per floor. `scripts/build-model.mjs` produces the parts this expects.
 */
export async function loadVilla(adopt, onProgress) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene } = await loader.loadAsync("/models/villa.glb", ({ loaded, total }) => total && onProgress?.(loaded / total));
  const take = (name) => {
    const part = scene.getObjectByName(name);
    if (!part) throw new Error(`villa.glb has no part named "${name}"`);
    part.removeFromParent();
    return part;
  };
  // Quantised nodes carry their own transform; a wrapper leaves the part free to move
  const wrap = (name) => {
    const group = new Group();
    group.name = name;
    group.add(take(name));
    return join(group, adopt);
  };

  // Things that open while the house stands
  const slider = wrap("Slider"), curtain = wrap("Curtain"), leaf = wrap("Door");
  const bounds = new Box3().setFromObject(leaf);
  const door = new Group(); // its hinge sits a little in from the left jamb
  door.position.set(bounds.min.x + 0.3, 0, (bounds.min.z + bounds.max.z) / 2);
  leaf.position.sub(door.position);
  door.add(leaf);
  const front = new Group(), back = new Group();
  front.add(door);
  back.add(slider, curtain);

  // Everything left, as one standing house
  const standing = join(scene, adopt);
  standing.name = "Standing";

  // The same again, in parts
  const levels = {};
  const facades = [
    { facade: front, level: "ground", x: 0, z: 1 },
    { facade: back, level: "ground", x: 0, z: -1 },
  ];
  for (const level of ["Ground", "Upper", "Terrace"]) {
    const group = new Group();
    group.name = level;
    group.add(wrap(`${level}_Core`));
    for (const [side, [x, z]] of Object.entries(OUTWARD)) {
      const facade = wrap(`${level}_${side}`);
      facades.push({ facade, level: level.toLowerCase(), x, z });
      group.add(facade);
    }
    levels[level.toLowerCase()] = group;
  }
  levels.roof = wrap("Roof");
  const plot = new Group();
  plot.add(wrap("Site"), wrap("Garden"));

  return { standing, levels, facades, plot, front, back, door, slider, curtain };
}
