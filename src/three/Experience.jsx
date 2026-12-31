"use client";

import { Component, useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { ACESFilmicToneMapping, WebGPURenderer } from "three/webgpu";
import { gsap } from "@/lib/gsap";
import { getStore, useStore } from "@/lib/store";
import Effects from "./Effects";
import Rig from "./Rig";
import World from "./World";
import { pickQuality } from "./quality";
import { updatePose } from "./stage";

/** Whether this browser can draw the scene at all, by WebGPU or by WebGL 2. */
async function canDraw() {
  const adapter = await navigator.gpu?.requestAdapter().catch(() => null);
  if (adapter) return true;
  const context = document.createElement("canvas").getContext("webgl2");
  context?.getExtension("WEBGL_lose_context")?.loseContext();
  return Boolean(context);
}

const giveUp = () => getStore().set({ failed: true, loaded: 1, ready: true });

/** If the scene breaks, the page goes on without it. */
class Guard extends Component {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  componentDidCatch(error) {
    console.warn("The 3D scene could not be shown, so stills stand in for it", error);
    giveUp();
  }
  render() {
    return this.state.broken ? null : this.props.children;
  }
}

/** Without a scene there is no render loop, but the words still follow the film. */
function Clock() {
  useEffect(() => {
    const tick = (time, delta) => updatePose(Math.min(delta / 1000, 0.1));
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, []);
  return null;
}

/**
 * One canvas for the whole site. It stays mounted between pages, which is what
 * lets a floor open without the building ever leaving the screen.
 */
export default function Experience() {
  const [quality] = useState(pickQuality);
  const [able, setAble] = useState(false);
  const failed = useStore((s) => s.failed);

  useEffect(() => {
    canDraw().then((yes) => (yes ? setAble(true) : giveUp()));
  }, []);

  const createRenderer = async (defaults) => {
    const forceWebGL = new URLSearchParams(window.location.search).has("webgl");
    const renderer = new WebGPURenderer({ ...defaults, alpha: false, antialias: true, samples: quality.samples, forceWebGL });
    renderer.toneMapping = ACESFilmicToneMapping;
    await renderer.init();
    return renderer;
  };

  if (failed) return <Clock />;
  if (!able) return null;
  return (
    <Guard>
      <Canvas
        gl={createRenderer}
        dpr={[0.75, quality.dpr]}
        shadows="percentage"
        camera={{ fov: 30, near: 0.12, far: 2200 }}
        onCreated={({ gl }) => {
          gl.toneMapping = ACESFilmicToneMapping;
        }}
      >
        <Rig />
        <World quality={quality} />
        <Effects quality={quality} />
      </Canvas>
    </Guard>
  );
}
