"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RenderPipeline } from "three/webgpu";
import { mix, pass, screenUV, smoothstep, vec3, vec4 } from "three/tsl";
import { ao } from "three/addons/tsl/display/GTAONode.js";
import { bloom } from "three/addons/tsl/display/BloomNode.js";
import { boxBlur } from "three/addons/tsl/display/boxBlur.js";
import { getStore, useStore } from "@/lib/store";
import { TIERS } from "./quality";
import { stage } from "./stage";
import { U } from "./shading/uniforms";

// Milliseconds from handing over a frame of the first view to its completion. A steady
// 60 per second needs about this; some four of them are waiting, not drawing.
const BUDGET = 18;

/** Scene, contact shadows, bloom and a light grade, as one TSL graph. */
export default function Effects({ quality }) {
  const { gl, scene, camera } = useThree();
  const built = useStore((s) => s.built);
  const asked = useRef(null); // whoever waits for a frame while the scene is being prepared
  const watch = useRef({ tier: 0, time: -6, frames: 0, slow: 0 });
  const { queue } = gl.backend.device ?? {}; // only WebGPU can say when a frame is finished

  const { pipeline, scenePass, settle } = useMemo(() => {
    const scenePass = pass(scene, camera);
    const colour = scenePass.getTextureNode("output");
    const glow = quality.bloom ? bloom(colour, 0.3, 0.55, 1.3).rgb : vec3(0);

    const grade = (picture) => {
      const edge = screenUV.sub(0.5).length();
      const framed = picture.add(glow).mul(mix(1, smoothstep(1.05, 0.3, edge), 0.28));
      return vec4(mix(framed, framed.mul(vec3(1.02, 0.97, 1.03)), U.night), 1);
    };

    const plain = grade(colour.rgb);
    let rich = plain;
    if (quality.occlusion) {
      // Normals are rebuilt from depth, so glass and light never leave a mark in the shading
      const contact = ao(scenePass.getTextureNode("depth"), null, camera);
      contact.resolutionScale = 0.5;
      contact.radius.value = 0.9;
      contact.thickness.value = 1.4;
      contact.samples.value = quality.occlusion;
      contact.scale.value = 1.35;
      const soft = boxBlur(contact.getTextureNode(), { size: 1, separation: 1 }).r;
      // Shadows in the corners stay warm, as bounced light would be
      rich = grade(colour.rgb.mul(mix(vec3(0.3, 0.2, 0.16), vec3(1), soft)));
    }
    const pipeline = new RenderPipeline(gl);
    pipeline.outputNode = rich;
    const settle = (tier) => {
      scenePass.setResolutionScale(TIERS[tier].scale);
      const output = TIERS[tier].plain ? plain : rich;
      if (pipeline.outputNode === output) return;
      pipeline.outputNode = output;
      pipeline.needsUpdate = true;
    };
    return { pipeline, scenePass, settle };
  }, [gl, scene, camera, quality]);

  useEffect(() => () => pipeline.dispose(), [pipeline]);

  useEffect(() => {
    const next = () => new Promise(requestAnimationFrame);
    stage.drawn = () => next().then(next).then(() => queue?.onSubmittedWorkDone?.());
  }, [queue]);

  /**
   * Behind the opening screen: compiles the shaders, draws everything there is,
   * in view or not, and settles on the detail this device can hold. After that
   * nothing has to be compiled, sent or changed while the film is running.
   */
  useEffect(() => {
    if (!built || getStore().ready) return;
    let live = true;
    const { set } = getStore();
    const frame = () => new Promise((done) => (asked.current = done)); // resolves to what the frame cost
    const culled = [];
    scene.traverse((object) => object.isMesh && object.frustumCulled && culled.push(object));
    const cull = (on) => culled.forEach((object) => (object.frustumCulled = on));
    cull(false);

    const prepare = async () => {
      await stage.drawn(); // everything has its place now
      await scenePass.compileAsync(gl).catch(() => {}); // if it cannot, the first frame does it the slow way
      set({ loaded: 0.9 });
      for (let i = 0; i < 3; i++) await frame(); // shadows, water and the grade compile as they are first drawn
      cull(true);
      stage.warmed = true;
      set({ loaded: 0.95 });

      const timed = queue?.onSubmittedWorkDone && !quality.held;
      while (timed && live) {
        const costs = [await frame(), await frame(), await frame(), await frame()].sort((a, b) => a - b);
        if (costs[1] < BUDGET || watch.current.tier === TIERS.length - 1) break;
        settle(++watch.current.tier);
      }
      if (live) set({ loaded: 1, ready: true });
    };
    prepare();
    return () => {
      live = false;
      cull(true);
    };
  }, [built, gl, scene, scenePass, settle, queue, quality]);

  useFrame((_, delta) => {
    if (!getStore().ready) {
      const done = asked.current;
      if (!done) return;
      asked.current = null;
      pipeline.render();
      const start = performance.now();
      Promise.resolve(queue?.onSubmittedWorkDone?.()).then(() => done(performance.now() - start));
      return;
    }
    if (stage.covered) return;
    pipeline.render();

    // A device can still tire later on. The opening itself is left alone
    const w = watch.current;
    if (quality.held || w.tier === TIERS.length - 1 || !getStore().entered) return;
    w.time += delta;
    if (w.time < 0) return;
    w.frames += 1;
    if (w.time < 1) return;
    // Two slow readings in a row, so one hiccup changes nothing
    w.slow = w.frames / w.time < 44 ? w.slow + 1 : 0;
    w.time = w.frames = 0;
    if (w.slow < 2) return;
    w.slow = 0;
    settle(++w.tier);
  }, 1);

  return null;
}
