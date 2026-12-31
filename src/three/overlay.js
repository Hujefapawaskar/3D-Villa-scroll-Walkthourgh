import polygonClipping from "polygon-clipping";
import { Vector3 } from "three/webgpu";
import { FLOORS, getFloor } from "@/data/residence";
import { overlay } from "./stage";

const v = new Vector3();

/** Andrew's monotone chain. */
function hull(points) {
  points.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => {
    const out = [];
    for (const p of list) {
      while (out.length > 1 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      out.push(p);
    }
    out.pop();
    return out;
  };
  return [...half(points), ...half([...points].reverse())];
}

const toPath = (rings) => rings.map((ring) => `M${ring.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`).join("");

/**
 * Projects each floor of the model to a single SVG silhouette. The volumes
 * come from the plan, so the hit area is the building itself, at any angle.
 */
export function projectOverlay(camera, width, height, lifts, roomsOf) {
  const project = (x, y, z) => {
    v.set(x, y, z).project(camera);
    return v.z > 1 ? null : [(v.x * 0.5 + 0.5) * width, (0.5 - v.y * 0.5) * height];
  };

  for (const floor of FLOORS) {
    const entry = overlay.floors.get(floor.id);
    if (!entry?.shapes) continue;
    const lift = lifts[floor.id];
    const parts = [];
    for (const [x1, z1, x2, z2, y1, y2] of floor.volumes) {
      const corners = [];
      for (const x of [x1, x2]) for (const y of [y1, y2]) for (const z of [z1, z2]) corners.push(project(x, y + lift, z));
      if (corners.some((c) => c === null)) continue;
      parts.push([hull(corners)]);
    }
    const shape = parts.length ? polygonClipping.union(...parts) : [];
    const d = shape.map((polygon) => toPath(polygon.map((ring) => ring.slice(0, -1)))).join("");
    for (const path of entry.shapes) path?.setAttribute("d", d);
    // Each pin sits in the middle of its floor
    const centre = project(0.6, floor.height + 0.6 + lift, -1.2);
    if (entry.anchor && centre) entry.anchor.style.transform = `translate3d(${centre[0].toFixed(1)}px, ${centre[1].toFixed(1)}px, 0)`;
  }

  if (!roomsOf) return;
  for (const entry of overlay.rooms.values()) {
    if (entry.floor !== roomsOf) continue;
    const [x1, z1, x2, z2] = entry.rect;
    const y = getFloor(entry.floor).height + 0.03 + lifts[entry.floor];
    const inset = 0.12;
    const ring = [project(x1 + inset, y, z1 + inset), project(x2 - inset, y, z1 + inset), project(x2 - inset, y, z2 - inset), project(x1 + inset, y, z2 - inset)];
    if (ring.some((c) => c === null)) continue;
    const d = toPath([ring]);
    for (const path of entry.shapes) path?.setAttribute("d", d);
    const centre = project((x1 + x2) / 2, y, (z1 + z2) / 2);
    if (entry.anchor && centre) entry.anchor.style.transform = `translate3d(${centre[0].toFixed(1)}px, ${centre[1].toFixed(1)}px, 0)`;
  }
}
