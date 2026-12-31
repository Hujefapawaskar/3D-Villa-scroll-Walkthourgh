import { Vector3 } from "three/webgpu";
import { color, max, normalWorld, oneMinus, positionWorld, pow, saturate, uniform } from "three/tsl";

/** Fill for the light fittings that are modelled in the house. */
const FITTINGS = [
  { floor: "ground", at: [3.9, 2, -0.4], power: 7, reach: 6.5 },
  { floor: "ground", at: [2.6, 1.95, -3.6], power: 6, reach: 6 },
  { floor: "ground", at: [-3.9, 2.1, -3.3], power: 8, reach: 5.5 },
  { floor: "upper", at: [3.9, 5.3, -1.5], power: 11, reach: 7 },
  { floor: "upper", at: [-3.9, 5.3, -1.5], power: 11, reach: 7 },
  { floor: "terrace", at: [1.2, 8.3, -1.2], power: 13, reach: 8 },
];

export const lamps = FITTINGS.map(({ floor, at, power, reach }) => ({ floor, y: at[1], power, reach, position: uniform(new Vector3(...at)), intensity: uniform(0) }));

/**
 * Soft light from the fittings: diffuse only, with the falloff of a real point
 * light. It costs a fraction of six full lights on integrated graphics.
 */
export const lampLight = lamps
  .reduce((sum, { position, intensity, reach }) => {
    const ray = position.sub(positionWorld);
    const distance = max(ray.length(), 0.25);
    const window = saturate(oneMinus(pow(distance.div(reach), 4)));
    const facing = max(ray.dot(normalWorld).div(distance), 0);
    const light = intensity.mul(facing).mul(window.mul(window)).div(pow(distance, 1.7));
    return sum ? sum.add(light) : light;
  }, null)
  .mul(color("#ffbd80"))
  .div(Math.PI);
