/**
 * Three presets: `full` is for desktop GPUs, `balanced` for integrated graphics
 * and tablets, `light` for phones. Add ?quality=full to an address to hold one.
 */
const PRESETS = {
  full: { name: "full", dpr: 1.5, occlusion: 12, bloom: true, mirrors: true, shadow: 2048, samples: 4, planting: 1, sky: 2048 },
  balanced: { name: "balanced", dpr: 1.25, occlusion: 9, bloom: true, mirrors: false, shadow: 2048, samples: 4, planting: 0.75, sky: 2048 },
  light: { name: "light", dpr: 1.5, occlusion: 0, bloom: true, mirrors: false, shadow: 1024, samples: 4, planting: 0.45, sky: 1024 },
};

/**
 * What a device that cannot keep up gives away, in order: a little sharpness,
 * then the contact shadows, then more sharpness. Effects.jsx picks the step.
 */
export const TIERS = [{ scale: 1 }, { scale: 0.88 }, { scale: 0.88, plain: true }, { scale: 0.76, plain: true }, { scale: 0.65, plain: true }];

export function pickQuality() {
  const forced = new URLSearchParams(window.location.search).get("quality");
  if (PRESETS[forced]) return { ...PRESETS[forced], held: true };
  const touch = window.matchMedia("(pointer: coarse)").matches;
  const small = Math.min(window.screen.width, window.screen.height) < 700;
  if (touch && small) return PRESETS.light;
  const cores = navigator.hardwareConcurrency ?? 4;
  const memory = navigator.deviceMemory ?? 8;
  return touch || cores <= 8 || memory < 8 ? PRESETS.balanced : PRESETS.full;
}
