// The picture behind King E FM: a slow field of colour taken from the cover
// of whatever is tuned in. It swells with the music and breaks into snow
// between stations.

export type Signal = {
  tint(colours: [number, number, number][]): void;
  set(level: number, snow: number): void;
  dispose(): void;
};

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `
precision highp float;
uniform vec2 u_res;
uniform float u_time, u_level, u_snow;
uniform vec3 u_a, u_b, u_c;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
	vec2 i = floor(p), f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
	           mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p){
	float v = 0.0, a = 0.5;
	for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + vec2(3.1, 1.7); a *= 0.5; }
	return v;
}

void main(){
	vec2 uv = gl_FragCoord.xy / u_res;
	vec2 p = (gl_FragCoord.xy - 0.5 * u_res) / u_res.y;
	float t = u_time * 0.05;
	vec2 q = vec2(fbm(p * 1.3 + t), fbm(p * 1.3 - t + 4.2));
	vec2 r = vec2(fbm(p * 1.7 + q * 1.6 + vec2(1.7, 9.2) + t * 1.3),
	              fbm(p * 1.7 + q * 1.6 + vec2(8.3, 2.8) - t));
	float f = fbm(p * 1.5 + r * (1.5 + u_level * 1.4));

	vec3 col = mix(u_a, u_b, smoothstep(0.25, 0.75, f));
	col = mix(col, u_c, smoothstep(0.4, 1.0, length(r)) * 0.75);
	col *= 0.3 + 0.5 * f + u_level * 0.22;

	// the carrier wave: faint scan bands that brighten with the music
	col += u_level * 0.02 * (sin(uv.y * u_res.y * 0.6 + u_time * 9.0) * 0.5 + 0.5);

	// keep the field dark enough for white type to sit on it
	float luma = dot(col, vec3(0.299, 0.587, 0.114));
	col *= min(1.0, 0.42 / max(luma, 0.001));

	col *= mix(0.5, 1.0, smoothstep(1.3, 0.2, length(p)));

	float g = hash(gl_FragCoord.xy + fract(u_time) * 97.0);
	col = mix(col, vec3(g) * 0.5, u_snow * 0.6);
	col += (g - 0.5) * 0.03;
	gl_FragColor = vec4(col, 1.0);
}`;

export function createSignal(
  canvas: HTMLCanvasElement,
  calm: boolean,
): Signal | null {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false });
  if (!gl) return null;

  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  };
  const program = gl.createProgram()!;
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const at = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);

  const u = (name: string) => gl.getUniformLocation(program, name);
  const uRes = u("u_res");
  const uTime = u("u_time");
  const uLevel = u("u_level");
  const uSnow = u("u_snow");
  const uCol = [u("u_a"), u("u_b"), u("u_c")];

  const now: [number, number, number][] = [
    [0.5, 0.1, 0.08],
    [0.08, 0.08, 0.1],
    [0.9, 0.6, 0.2],
  ];
  let want = now.map((c) => [...c]) as [number, number, number][];
  let level = 0;
  let snow = 0;
  let wantLevel = 0;
  let wantSnow = 0;
  let raf = 0;
  let clock = 0;
  let last = performance.now();

  function frame(time: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (time - last) / 1000);
    last = time;
    clock += dt * (calm ? 0.25 : 1);

    // Half resolution is plenty for a soft field, and keeps phones cool.
    const scale = Math.min(window.devicePixelRatio || 1, 1.5) * 0.6;
    const w = Math.max(1, Math.round(canvas.clientWidth * scale));
    const h = Math.max(1, Math.round(canvas.clientHeight * scale));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl!.viewport(0, 0, w, h);
    }

    level += ((calm ? 0 : wantLevel) - level) * 0.2;
    snow += (wantSnow - snow) * 0.2;
    for (let i = 0; i < 3; i++) {
      for (let k = 0; k < 3; k++) now[i][k] += (want[i][k] - now[i][k]) * 0.04;
      gl!.uniform3f(uCol[i], now[i][0], now[i][1], now[i][2]);
    }
    gl!.uniform2f(uRes, w, h);
    gl!.uniform1f(uTime, clock);
    gl!.uniform1f(uLevel, level);
    gl!.uniform1f(uSnow, snow);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
  }
  raf = requestAnimationFrame(frame);

  return {
    tint(colours) {
      want = colours;
    },
    set(l, s) {
      wantLevel = l;
      wantSnow = s;
    },
    dispose() {
      cancelAnimationFrame(raf);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

// Three colours from an image: its most vivid tone, its average and its
// brightest tone, each lifted enough to read as light.
export function palette(src: string): Promise<[number, number, number][]> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const size = 16;
      const c = document.createElement("canvas");
      c.width = c.height = size;
      const ctx = c.getContext("2d", { willReadFrequently: true })!;
      ctx.drawImage(img, 0, 0, size, size);
      const data = ctx.getImageData(0, 0, size, size).data;
      const pixels: {
        rgb: [number, number, number];
        vivid: number;
        bright: number;
      }[] = [];
      for (let i = 0; i < data.length; i += 4) {
        const rgb: [number, number, number] = [
          data[i] / 255,
          data[i + 1] / 255,
          data[i + 2] / 255,
        ];
        const max = Math.max(...rgb);
        const min = Math.min(...rgb);
        pixels.push({
          rgb,
          vivid: (max - min) * (0.4 + max),
          bright: max + min,
        });
      }
      const mean = (list: typeof pixels) => {
        const sum = [0, 0, 0];
        for (const px of list) for (let k = 0; k < 3; k++) sum[k] += px.rgb[k];
        const out = sum.map((v) => v / list.length) as [number, number, number];
        const peak = Math.max(...out, 0.001);
        const fit = peak < 0.45 ? 0.45 / peak : peak > 0.85 ? 0.85 / peak : 1;
        return out.map((v) => Math.min(1, v * fit)) as [number, number, number];
      };
      const n = Math.round(pixels.length * 0.15);
      const vivid = [...pixels].sort((a, b) => b.vivid - a.vivid).slice(0, n);
      const bright = [...pixels]
        .sort((a, b) => b.bright - a.bright)
        .slice(0, n);
      resolve([mean(vivid), mean(pixels), mean(bright)]);
    };
    img.onerror = reject;
    img.src = src;
  });
}

// Radio static, for the gaps between stations.
export function createStatic() {
  let context: AudioContext | null = null;
  let gain: GainNode | null = null;
  return {
    start() {
      if (context) {
        void context.resume();
        return;
      }
      try {
        context = new AudioContext();
        const buffer = context.createBuffer(
          1,
          context.sampleRate * 2,
          context.sampleRate,
        );
        const data = buffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        const filter = context.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.value = 2200;
        filter.Q.value = 0.5;
        gain = context.createGain();
        gain.gain.value = 0;
        source.connect(filter).connect(gain).connect(context.destination);
        source.start();
      } catch {
        context = null;
      }
    },
    set(amount: number) {
      if (context && gain)
        gain.gain.setTargetAtTime(amount * 0.06, context.currentTime, 0.04);
    },
    stop() {
      void context?.close();
      context = null;
      gain = null;
    },
  };
}
