"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MathUtils, Vector3 } from "three/webgpu";
import { projectOverlay } from "./overlay";
import { overlay, stage, updatePose } from "./stage";

const forward = new Vector3();
const direction = (heading, pitch) => forward.set(Math.sin(heading) * Math.cos(pitch), Math.sin(pitch), -Math.cos(heading) * Math.cos(pitch));

/** How wide and how tall the house stands at each of these moments, in half-screens. */
const EXTENT = { first: [2.6, 1.66], last: [2.6, 1.95], plan: [2.6, 2.1] };

/** Drives the camera from the pose, then pins the SVG overlay to the result. */
export default function Rig() {
  const { camera } = useThree();
  const last = useRef("");

  useFrame(({ size }, delta) => {
    const pose = updatePose(Math.min(delta, 0.1));
    const aspect = size.width / size.height;
    // Whole-house views were composed for 1.45:1 and wider, rooms for 1.6:1
    const beside = aspect >= 1.1; // the same split as the layout, see globals.css
    const least = Math.max(1, 1.3 / aspect);
    let back = least, x = beside ? pose.shift : 0, y = 0;
    // Where the page says what it has left free, the whole house is fitted into that
    for (const [name, [wide, tall]] of Object.entries(EXTENT)) {
      const free = stage.free[name], share = pose[name];
      if (!share || !free || free.bottom <= free.top) continue;
      const needed = (size.height / 2) * Math.max(wide / (free.right - free.left), tall / (free.bottom - free.top));
      const some = Math.min(1, share);
      back += (Math.max(least, needed) - least) * some;
      x += ((free.left + free.right) / size.width - 1 - x) * some;
      y += (1 - (free.top + free.bottom) / size.height) * share;
    }
    const widen = 1 + (Math.max(1, 1.6 / aspect) - 1) * pose.widen;
    const { orbit } = stage;

    const ahead = direction(pose.heading, pose.pitch);
    camera.position.set(pose.x, pose.y, pose.z);
    if (pose.dolly > 0) {
      // Orbit around what the shot is looking at, stepping back on narrow screens
      const target = camera.position.clone().addScaledVector(ahead, pose.reach);
      const behind = direction(pose.heading + orbit.heading, pose.pitch + orbit.pitch);
      target.addScaledVector(behind, -pose.reach * back);
      camera.position.lerp(target, pose.dolly);
    }
    camera.rotation.set(pose.pitch + orbit.pitch, -(pose.heading + orbit.heading), 0, "YXZ");

    camera.fov = 2 * MathUtils.radToDeg(Math.atan(Math.tan(MathUtils.degToRad(pose.lens / 2)) * widen));
    camera.aspect = aspect;
    camera.near = 0.12;
    camera.far = 2200;
    camera.updateProjectionMatrix();
    // Off-centre projection leaves room for the headline without tilting verticals
    camera.projectionMatrix.elements[8] = -(x + stage.nudge.x);
    camera.projectionMatrix.elements[9] = -(y + stage.nudge.y);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();

    if (stage.overlay || stage.rooms) {
      const lifts = stage.lift;
      const key = [...camera.matrixWorld.elements, camera.fov, x, y, size.width, size.height, lifts.upper, lifts.terrace, stage.rooms, overlay.version].join();
      if (key !== last.current) {
        last.current = key;
        projectOverlay(camera, size.width, size.height, lifts, stage.rooms);
      }
    }
  }, 0);

  return null;
}
