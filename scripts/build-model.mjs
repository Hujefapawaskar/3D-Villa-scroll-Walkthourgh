/**
 * Prepares Villa-Forma.glb for the web.
 *
 * The source has 837 meshes, one per component. Here they are merged by
 * material into the parts that actually move (levels, facades, front door,
 * sliding pane), textures become WebP and geometry is meshopt-compressed.
 *
 *   npm run model
 */
import { Logger, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, joinPrimitives, meshopt, prune, textureCompress, transformMesh } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import sharp from "sharp";
import { statSync } from "node:fs";

const [source = "../Villa3DAssets/Villa-Forma.glb", target = "public/models/villa.glb"] = process.argv.slice(2);

await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
const doc = await io.read(source);
doc.setLogger(new Logger(Logger.Verbosity.ERROR));
const root = doc.getRoot();

/** Which moving part a component belongs to. `null` leaves it out. */
function partOf(name, material) {
  if (name.startsWith("Site_PoolCourt_Water")) return null; // replaced by the water shader
  if (/^Ground_Exterior_Front_Porch_(Pivot|DoorReveal)/.test(name)) return "Door";
  if (name.startsWith("Ground_Exterior_Back_Panorama_Pane1")) return "Slider";
  if (name.startsWith("Ground_Exterior_Back_Sheers_West")) return "Curtain";
  if (name.startsWith("Site_Garden") && ["Leaf", "Bark"].includes(material)) return "Garden";
  if (name.startsWith("Site")) return "Site";
  if (name.startsWith("Roof")) return "Roof";
  const side = name.match(/^(Ground|Upper|Terrace)_Exterior_(Front|Back|Left|Right)/);
  if (side) return `${side[1]}_${side[2]}`;
  return `${name.match(/^(Ground|Upper|Terrace)/)[1]}_Core`;
}

const bins = new Map();
for (const node of root.listNodes()) {
  if (!node.getMesh()) continue;
  const world = node.getWorldMatrix();
  const mesh = node.getMesh().clone();
  for (const primitive of mesh.listPrimitives()) {
    const copy = primitive.clone();
    for (const semantic of copy.listSemantics()) copy.setAttribute(semantic, copy.getAttribute(semantic).clone());
    mesh.removePrimitive(primitive).addPrimitive(copy);
  }
  transformMesh(mesh, world);
  for (const primitive of mesh.listPrimitives()) {
    const material = primitive.getMaterial()?.getName() ?? "none";
    const part = partOf(node.getName(), material);
    if (!part) continue;
    const key = `${part}|${material}|${primitive.listSemantics().sort().join()}`;
    if (!bins.has(key)) bins.set(key, { part, primitives: [] });
    bins.get(key).primitives.push(primitive);
  }
}

const scene = root.listScenes()[0];
for (const child of scene.listChildren()) scene.removeChild(child);
for (const animation of root.listAnimations()) animation.dispose();
const parts = new Map();
for (const { part, primitives } of bins.values()) {
  if (!parts.has(part)) {
    const mesh = doc.createMesh(part);
    scene.addChild(doc.createNode(part).setMesh(mesh));
    parts.set(part, mesh);
  }
  parts.get(part).addPrimitive(primitives.length > 1 ? joinPrimitives(primitives) : primitives[0]);
}

await doc.transform(
  prune(),
  dedup(),
  textureCompress({ encoder: sharp, targetFormat: "webp", resize: [1024, 1024], quality: 80 }),
  meshopt({ encoder: MeshoptEncoder, level: "high" }),
);
await io.write(target, doc);

const draws = [...parts.values()].reduce((n, mesh) => n + mesh.listPrimitives().length, 0);
console.log(`${[...parts.keys()].join(", ")}\n${draws} draw calls, ${(statSync(target).size / 1e6).toFixed(2)} MB (from ${(statSync(source).size / 1e6).toFixed(1)} MB)`);
