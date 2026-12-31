"use client";

import { useEffect, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Color } from "three/webgpu";
import { getStore } from "@/lib/store";
import { createGround } from "./shading/ground";
import { createCliff, createHills } from "./model/landscape";
import { lamps } from "./shading/lamps";
import { createLine } from "./shading/line";
import { createPool, createSea } from "./shading/water";
import { createSky } from "./shading/sky";
import { createAdopter, createFoliage, loadTextures } from "./shading/surfaces";
import { U } from "./shading/uniforms";
import { buildPlanting } from "./model/planting";
import { loadVilla } from "./model/villa";
import { OUT_OF_SIGHT, SLIDE } from "./timeline";
import { stage } from "./stage";

const STUDIO = new Color("#fff3e2");
const SUNSET = new Color("#ffb074");
const MOON = new Color("#93a4ff");

/** Hidden objects also stop updating their transforms. */
const show = (object, on) => {
  object.visible = object.matrixWorldAutoUpdate = on;
};

/** Loads the materials, builds the house and keeps the light in step with the pose. */
export default function World({ quality }) {
  const { gl, scene } = useThree();
  const [parts, setParts] = useState(null);
  const sun = useRef();
  const lastShadow = useRef("");

  useEffect(() => {
    let live = true;
    (async () => {
      const share = { maps: 0, villa: 0 };
      const report = (key, n) => {
        share[key] = n;
        getStore().set({ loaded: share.maps * 0.25 + share.villa * 0.55 });
      };
      const [maps, villa] = await Promise.all([
        loadTextures(gl.getMaxAnisotropy?.() ?? 8, (n) => report("maps", n)),
        loadVilla(createAdopter(), (n) => report("villa", n)),
      ]);
      const sky = createSky(gl, { size: quality.sky });
      if (!live) return;
      scene.environmentNode = sky.environmentNode;
      setParts({
        villa,
        planting: buildPlanting(createFoliage(), quality.planting),
        sky: sky.dome,
        ground: createGround(maps, sky),
        cliff: createCliff(maps),
        hills: createHills(sky),
        sea: createSea(maps, sky),
        pool: createPool(maps, sky, { mirror: quality.mirrors }),
        line: createLine(),
      });
    })().catch((error) => {
      console.error("The scene could not be built", error);
      getStore().set({ failed: true, loaded: 1, ready: true });
    });
    return () => {
      live = false;
    };
  }, [gl, scene, quality]);

  useEffect(() => {
    if (parts) getStore().set({ built: true });
  }, [parts]);

  useFrame(({ camera }, delta) => {
    if (!parts) return;
    const { pose, night, hover } = stage;
    const warm = !stage.warmed;
    const { villa, planting, cliff, hills, sky, ground, sea, line } = parts;

    U.time.value += Math.min(delta, 0.05);
    U.world.value = pose.world;
    U.sky.value = pose.sky;
    U.night.value = night;
    U.ink.value = stage.ink;
    U.lamps.value = Math.min(1, pose.lamps + night * 0.35);
    U.lineApproach.value = pose.lineApproach * Math.min(1, stage.ink * 1.4);
    U.lineInterior.value = pose.lineInterior;
    U.lineHorizon.value = pose.lineHorizon;
    U.linePlan.value = pose.linePlan;

    // Floors: the explode channels, plus a small lift under the pointer
    const { lift } = stage;
    const apart = 1 - stage.assembled; // the opening starts pulled apart
    lift.upper = pose.upper + hover.upper * 0.35 + apart * 4;
    lift.terrace = pose.terrace + (hover.upper + hover.terrace) * 0.35 + apart * 8.5;
    lift.roof = pose.roof + (hover.upper + hover.terrace) * 0.35 + hover.terrace * 0.5 + apart * 13.5;
    const open = { ground: pose.openGround * SLIDE, upper: pose.openUpper * SLIDE, terrace: pose.openTerrace * SLIDE };
    // Whole, the house is drawn as one; it only becomes parts when something has moved
    const whole = lift.upper + lift.terrace + lift.roof + open.ground + open.upper + open.terrace < 1e-4;
    show(villa.standing, warm || whole);
    show(villa.plot, warm || !whole);
    for (const [id, group] of Object.entries(villa.levels)) {
      group.position.y = lift[id];
      show(group, warm || (!whole && lift[id] < OUT_OF_SIGHT));
    }
    for (const { facade, level, x, z } of villa.facades) facade.position.set(x * open[level], 0, z * open[level]);
    villa.door.rotation.y = pose.door * 1.5;
    villa.slider.position.x = pose.slider * 1.19;
    villa.curtain.position.x = pose.slider * -0.7;

    // The finished site only exists once the paper starts to give way
    const built = warm || pose.world > 0.002;
    planting.visible = built;
    sea.visible = cliff.visible = hills.visible = built;
    ground.flap.visible = warm || pose.world < 0.985;
    line.plan.visible = warm || pose.linePlan > 0.001;
    sky.position.copy(camera.position);

    // Light
    const light = sun.current;
    const length = Math.hypot(pose.sunX, pose.sunY, pose.sunZ);
    light.position.set(pose.sunX, pose.sunY, pose.sunZ).multiplyScalar(60 / length);
    light.color.copy(STUDIO).lerp(SUNSET, pose.world).lerp(MOON, night);
    light.intensity = pose.sunPower * (1 - night * (0.55 + pose.world * 0.25));
    const evening = pose.lamps * (pose.world * 0.75 + 0.25 + night * (1 - pose.world));
    for (const { position, intensity, power, floor, y } of lamps) {
      position.value.y = y + lift[floor];
      intensity.value = power * evening * (1 + night * 0.35 + hover[floor] * 2.2);
    }
    gl.toneMappingExposure = pose.exposure * (1 + night * (0.55 - pose.world * 0.25));

    // Shadows are only redrawn when something that casts or lights them moved
    const key = [pose.sunX, pose.sunY, pose.sunZ, ...Object.values(lift), ...Object.values(open), pose.door, pose.slider, pose.world].map((n) => n.toFixed(3)).join();
    if (key !== lastShadow.current) {
      lastShadow.current = key;
      light.shadow.needsUpdate = true;
    }
  }, -1);

  if (!parts) return null;
  const { villa, planting, cliff, hills, sky, ground, sea, pool, line } = parts;

  return (
    <>
      <primitive object={sky} />
      <primitive object={ground.land} />
      <primitive object={ground.flap} />
      <primitive object={sea} />
      <primitive object={cliff} />
      <primitive object={hills} />
      <primitive object={pool.mesh} />
      {pool.target && <primitive object={pool.target} />}
      <primitive object={villa.standing} />
      <primitive object={villa.plot} />
      <primitive object={villa.front} />
      <primitive object={villa.back} />
      {Object.values(villa.levels).map((level) => (
        <primitive key={level.name} object={level} />
      ))}
      <primitive object={planting} />
      <primitive object={line.group} />

      <directionalLight
        ref={sun}
        castShadow
        shadow-autoUpdate={false}
        shadow-mapSize={[quality.shadow, quality.shadow]}
        shadow-bias={-0.0006}
        shadow-normalBias={0.035}
        shadow-radius={3}
        shadow-camera-left={-21}
        shadow-camera-right={21}
        shadow-camera-top={21}
        shadow-camera-bottom={-21}
        shadow-camera-near={10}
        shadow-camera-far={120}
      />
    </>
  );
}
