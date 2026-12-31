/**
 * Turns the Marzipano export in 360imgdataInteriorTour/ into what the site
 * serves: WebP tiles and a still of every room in public/panoramas/, and the
 * scenes with their links in src/data/tour-scenes.json. The export is only read.
 *
 *   npm run tour
 */
import { mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import sharp from "sharp";

const EXPORT = "360imgdataInteriorTour";
const OUT = "public/panoramas";
const QUALITY = 88;
const STILL = { width: 640, height: 400 };

/** Marzipano scene id -> address and name, in the order one would walk them. */
const HOMES = [
  {
    id: "four-bedroom",
    name: "Four bedrooms",
    folder: "4BHK",
    scenes: {
      "8-living_cam_1": ["living-room", "Living Room"],
      "9-living_cam_2": ["dining-room", "Dining Room"],
      "4-living_balcony": ["balcony", "Balcony"],
      "5-living_cam_3": ["family-lounge", "Family Lounge"],
      "3-puja_room": ["puja-room", "Puja Room"],
      "7-kitchen": ["kitchen", "Kitchen"],
      "10-masterbedoom_1": ["primary-suite", "Primary Suite"],
      "6-masterbedoom_1_balcony": ["suite-balcony", "Suite Balcony"],
      "1-master-bedroom_02": ["second-suite", "Second Suite"],
      "2-master-bedroom_bathroom_02": ["suite-bath", "Suite Bath"],
      "0-kids-room": ["childrens-room", "Children’s Room"],
      "11-servant_room": ["staff-room", "Staff Room"],
    },
  },
  {
    id: "three-bedroom",
    name: "Three bedrooms",
    folder: "3BHK",
    scenes: {
      "5-foyar": ["foyer", "Foyer"],
      "8-living-room": ["living-room", "Living Room"],
      "1-balcony": ["balcony", "Balcony"],
      "2-kitchen": ["kitchen", "Kitchen"],
      "9-uility": ["utility", "Utility"],
      "4-powder-bathroom": ["powder-room", "Powder Room"],
      "3-master-bedroom": ["primary-suite", "Primary Suite"],
      "0-master-bathroom": ["primary-bath", "Primary Bath"],
      "6-guest-room": ["guest-room", "Guest Room"],
      "7-kids_bedroom": ["childrens-room", "Children’s Room"],
    },
  },
];

/** The bath's door leads back to the bath in the export; it should open on its suite. */
const MENDED = { "2-master-bedroom_bathroom_02>2-master-bedroom_bathroom_02": "1-master-bedroom_02" };

const round = (n) => Math.round(n * 1e4) / 1e4;

async function files(folder) {
  const entries = await readdir(folder, { withFileTypes: true });
  return (await Promise.all(entries.map((e) => (e.isDirectory() ? files(join(folder, e.name)) : join(folder, e.name))))).flat();
}

async function inBatches(list, size, work) {
  for (let i = 0; i < list.length; i += size) await Promise.all(list.slice(i, i + size).map(work));
}

/** A flat photograph of the room from its opening view, taken from the cube. */
async function still(tiles, { yaw, pitch }, to) {
  const size = 1024;
  const faces = {};
  for (const face of "flrbud") {
    const parts = [];
    for (const y of [0, 1]) for (const x of [0, 1]) parts.push({ input: join(tiles, "2", face, `${y}`, `${x}.jpg`), left: x * 512, top: y * 512 });
    faces[face] = await sharp({ create: { width: size, height: size, channels: 3, background: "#000" } }).composite(parts).removeAlpha().raw().toBuffer();
  }
  const { width, height } = STILL;
  const pixels = Buffer.alloc(width * height * 3);
  const reach = Math.tan(1.25 / 2); // half the picture's height, one unit away
  const [sy, cy, sp, cp] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      const right = ((i + 0.5) / width - 0.5) * 2 * reach * (width / height), up = (0.5 - (j + 0.5) / height) * 2 * reach;
      // Pitch, then yaw. Marzipano looks down -z, with yaw to the right and pitch downwards
      const y = up * cp - sp, ahead = up * sp + cp;
      const x = right * cy + ahead * sy, z = right * sy - ahead * cy;
      const [ax, ay, az] = [Math.abs(x), Math.abs(y), Math.abs(z)];
      let face, u, v;
      if (az >= ax && az >= ay) [face, u, v] = z < 0 ? ["f", x / az, -y / az] : ["b", -x / az, -y / az];
      else if (ax >= ay) [face, u, v] = x > 0 ? ["r", z / ax, -y / ax] : ["l", -z / ax, -y / ax];
      else [face, u, v] = y > 0 ? ["u", x / ay, -z / ay] : ["d", x / ay, z / ay];
      const fx = Math.min(size - 1.001, Math.max(0, (u * 0.5 + 0.5) * size - 0.5)), fy = Math.min(size - 1.001, Math.max(0, (v * 0.5 + 0.5) * size - 0.5));
      const [x0, y0] = [Math.floor(fx), Math.floor(fy)], [tx, ty] = [fx - x0, fy - y0];
      const at = (y0 * size + x0) * 3, to = (j * width + i) * 3, image = faces[face];
      for (let c = 0; c < 3; c++) {
        const top = image[at + c] * (1 - tx) + image[at + 3 + c] * tx, low = image[at + size * 3 + c] * (1 - tx) + image[at + size * 3 + 3 + c] * tx;
        pixels[to + c] = top * (1 - ty) + low * ty;
      }
    }
  }
  await sharp(pixels, { raw: { width, height, channels: 3 } }).webp({ quality: 78 }).toFile(to);
}

await rm(OUT, { recursive: true, force: true });
const homes = [];
let shared = null;
for (const { id, name, folder, scenes: names } of HOMES) {
  const text = await readFile(join(EXPORT, `${folder}_data.js`), "utf8");
  const data = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
  const byId = Object.fromEntries(data.scenes.map((scene) => [scene.id, scene]));
  const scenes = [];
  for (const [source, [slug, title]] of Object.entries(names)) {
    const { initialViewParameters: view, linkHotspots, levels, faceSize } = byId[source];
    shared ??= { levels, faceSize };
    const tiles = join(EXPORT, "panos", folder, "tiles", source), out = join(OUT, id, slug);
    const images = (await files(tiles)).filter((file) => file.endsWith(".jpg"));
    await inBatches(images, 24, async (file) => {
      const to = join(out, relative(tiles, file)).replace(/\.jpg$/, ".webp");
      await mkdir(dirname(to), { recursive: true });
      await sharp(file).webp({ quality: QUALITY }).toFile(to);
    });
    await still(tiles, view, join(out, "still.webp"));
    scenes.push({
      id: slug,
      name: title,
      view: { yaw: round(view.yaw), pitch: round(view.pitch), fov: round(view.fov) },
      links: linkHotspots.map(({ target, yaw, pitch }) => ({ to: names[MENDED[`${source}>${target}`] ?? target][0], yaw: round(yaw), pitch: round(pitch) })),
    });
    console.log(`${id}/${slug}: ${images.length} images`);
  }
  homes.push({ id, name, scenes });
}
await writeFile("src/data/tour-scenes.json", `${JSON.stringify({ ...shared, homes }, null, 2)}\n`);

const sizes = await Promise.all((await files(OUT)).map(async (file) => (await stat(file)).size));
console.log(`${sizes.length} files, ${(sizes.reduce((a, b) => a + b, 0) / 1e6).toFixed(1)} MB`);
