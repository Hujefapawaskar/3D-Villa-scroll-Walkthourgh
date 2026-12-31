"use client";

import { useEffect, useRef } from "react";
import { gsap, prefersStill } from "@/lib/gsap";
import { setVeil } from "@/lib/veil";

const VERTEX = /* glsl */ `#version 300 es
in vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }`;

// The sheet fills the screen from here on, and lets go of its lower edge only from there:
// what the eye cannot see of the movement is not waited for
const CLOSED = 0.93, LIFTING = 0.08;

/**
 * A sheet of burgundy paper drawn up over the page and off again. Its edge is
 * torn by noise, a gold line runs just inside it, and the blueprint grid shows
 * through while it covers.
 */
const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 size;
uniform float cover;   // 0 to 1, sheet rises from the bottom
uniform float leave;   // 0 to 1, sheet leaves through the top
uniform float time;
out vec4 pixel;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float sum = 0.0, gain = 0.5;
  for (int i = 0; i < 4; i++) { sum += gain * noise(p); p = p * 2.03 + 17.0; gain *= 0.5; }
  return sum;
}
float grid(vec2 p, float cell) {
  vec2 d = abs(fract(p / cell - 0.5) - 0.5) * cell;
  return 1.0 - smoothstep(0.0, 1.0, min(d.x, d.y));
}

void main() {
  vec2 px = gl_FragCoord.xy;
  vec2 uv = px / size;
  float aspect = size.x / size.y;
  // The sheet lifts in the middle first, like paper drawn up by hand
  float swell = 0.16 * sin(uv.x * 3.14159);
  float grain = (fbm(vec2(uv.x * aspect * 3.0, time * 0.35)) - 0.5) * 0.16;
  float top = cover * 1.36 - 0.18 + (swell + grain) * sin(cover * 3.14159);
  float bottom = leave * 1.36 - 0.18 + (swell - grain) * sin(leave * 3.14159);
  float front = top - uv.y;
  float back = uv.y - bottom;
  float aa = 1.5 / size.y;
  float body = smoothstep(0.0, aa, front) * smoothstep(0.0, aa, back);

  vec3 colour = mix(vec3(0.169, 0.0, 0.047), vec3(0.271, 0.067, 0.122), fbm(uv * vec2(aspect, 1.0) * 2.2 + time * 0.05));
  float fine = grid(px, size.y / 24.0) * 0.05 + grid(px, size.y / 6.0) * 0.09;
  colour += vec3(0.95, 0.85, 0.72) * fine;

  // Gold, hot at the edge and falling away into the sheet
  float edge = min(front, back);
  float rim = exp(-max(edge - 0.006, 0.0) * 46.0);
  float wire = smoothstep(0.0016, 0.0, abs(edge - 0.012));
  colour += vec3(0.94, 0.62, 0.2) * (rim * 0.5 + wire * 1.1);
  pixel = vec4(colour * body, body);
}`;

function build(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, "position");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  return Object.fromEntries(["size", "cover", "leave", "time"].map((name) => [name, gl.getUniformLocation(program, name)]));
}

/** Raw WebGL 2, so it costs nothing until a page is changing. */
export default function Veil() {
  const canvas = useRef(null);

  useEffect(() => {
    const element = canvas.current;
    const gl = element.getContext("webgl2", { premultipliedAlpha: true, antialias: false });
    const state = { cover: 0, leave: 0 };
    let uniforms = null;
    try {
      uniforms = gl && build(gl);
    } catch (error) {
      console.warn("The page veil fell back to a plain fade", error);
    }

    const draw = () => {
      if (!uniforms) return void (element.style.opacity = Math.min(1, state.cover / CLOSED) - Math.max(0, (state.leave - LIFTING) / (1 - LIFTING)));
      gl.uniform2f(uniforms.size, element.width, element.height);
      gl.uniform1f(uniforms.cover, state.cover);
      gl.uniform1f(uniforms.leave, state.leave);
      gl.uniform1f(uniforms.time, performance.now() / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    if (!uniforms) element.style.background = "#2b000c";

    const play = (values) =>
      new Promise((done) => {
        const onUpdate = () => {
          draw();
          if (state.cover >= CLOSED && !state.leave) done();
        };
        gsap.to(state, { ...values, duration: prefersStill() ? 0.01 : 0.95, ease: "vida", overwrite: true, onUpdate, onComplete: done });
      });

    const bring = (cover) => {
      const ratio = Math.min(window.devicePixelRatio, 1.5);
      element.width = innerWidth * ratio;
      element.height = innerHeight * ratio;
      gl?.viewport(0, 0, element.width, element.height);
      gsap.killTweensOf(state);
      Object.assign(state, { cover, leave: 0 });
      draw();
      element.style.visibility = "visible";
    };

    setVeil({
      cover() {
        bring(0);
        return play({ cover: 1 });
      },
      shut: () => bring(1),
      async reveal() {
        if (element.style.visibility !== "visible") return;
        state.leave = LIFTING;
        await play({ leave: 1 });
        element.style.visibility = "hidden";
      },
    });
    return () => setVeil(null);
  }, []);

  return <canvas ref={canvas} aria-hidden="true" className="fixed inset-0 z-70 size-full" style={{ visibility: "hidden" }} />;
}
