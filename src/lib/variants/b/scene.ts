import * as THREE from "three";

// The night road. Every single is a lit billboard, oldest first, sixteen
// metres apart. The page's scroll position is the distance driven.

export type RoadTrack = { title: string; year: number; cover: string };

export type Road = {
  total: number;
  distanceFor(index: number): number;
  drive(distance: number): void;
  pulse(level: number): void;
  pick(clientX: number, clientY: number): number;
  resize(): void;
  setRunning(on: boolean): void;
  dispose(): void;
};

const SPACING = 16;
const FIRST = 10;
const LEAD = 7;
const TAIL = 20;

const NIGHT = 0x07080c;

function canvasTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function glowTexture() {
  return canvasTexture(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.25, "rgba(255,255,255,0.45)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
}

function roadTexture() {
  const t = canvasTexture(512, 1024, (ctx) => {
    ctx.fillStyle = "#15161a";
    ctx.fillRect(0, 0, 512, 1024);
    // asphalt grit
    for (let i = 0; i < 9000; i++) {
      const v = 18 + Math.random() * 30;
      ctx.fillStyle = `rgba(${v + 8},${v + 8},${v + 12},${0.25 + Math.random() * 0.4})`;
      ctx.fillRect(Math.random() * 512, Math.random() * 1024, 1.4, 1.4);
    }
    // edge lines
    ctx.fillStyle = "#d9dbd6";
    ctx.fillRect(26, 0, 9, 1024);
    ctx.fillRect(477, 0, 9, 1024);
    // centre dashes
    ctx.fillStyle = "#e8e9e4";
    ctx.fillRect(251, 90, 10, 360);
    ctx.fillRect(251, 602, 10, 360);
  });
  t.wrapS = THREE.ClampToEdgeWrapping;
  t.wrapT = THREE.RepeatWrapping;
  return t;
}

// A green overhead sign, the kind that spans an Indian highway.
function signTexture(big: string, small: string) {
  return canvasTexture(1024, 384, (ctx) => {
    ctx.fillStyle = "#0a6a3b";
    ctx.fillRect(0, 0, 1024, 384);
    ctx.strokeStyle = "#f2f4f1";
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.roundRect(20, 20, 984, 344, 34);
    ctx.stroke();
    ctx.fillStyle = "#f2f4f1";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '800 190px Overpass, "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(big, 512, small ? 160 : 200);
    if (small) {
      ctx.font = '600 58px Overpass, "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(small, 512, 300);
    }
  });
}

function skylineTexture() {
  return canvasTexture(2048, 256, (ctx) => {
    ctx.clearRect(0, 0, 2048, 256);
    let x = 0;
    while (x < 2048) {
      const w = 26 + Math.random() * 70;
      const h = 40 + Math.random() * 170;
      ctx.fillStyle = "#0b0d14";
      ctx.fillRect(x, 256 - h, w, h);
      for (let wy = 256 - h + 8; wy < 250; wy += 11) {
        for (let wx = x + 5; wx < x + w - 6; wx += 9) {
          if (Math.random() < 0.2) {
            ctx.fillStyle =
              Math.random() < 0.8
                ? "rgba(255,206,128,0.75)"
                : "rgba(150,200,255,0.7)";
            ctx.fillRect(wx, wy, 4, 5);
          }
        }
      }
      x += w + Math.random() * 10;
    }
  });
}

function averageColour(image: CanvasImageSource): THREE.Color {
  const c = document.createElement("canvas");
  c.width = c.height = 8;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0, 8, 8);
  const d = ctx.getImageData(0, 0, 8, 8).data;
  // favour the most saturated pixels so the glow carries the cover's colour
  let r = 0;
  let g = 0;
  let b = 0;
  let w = 0;
  for (let i = 0; i < d.length; i += 4) {
    const max = Math.max(d[i], d[i + 1], d[i + 2]);
    const min = Math.min(d[i], d[i + 1], d[i + 2]);
    const weight = 0.15 + (max - min) / 255;
    r += d[i] * weight;
    g += d[i + 1] * weight;
    b += d[i + 2] * weight;
    w += weight;
  }
  const colour = new THREE.Color(r / w / 255, g / w / 255, b / w / 255);
  const hsl = { h: 0, s: 0, l: 0 };
  colour.getHSL(hsl);
  colour.setHSL(
    hsl.h,
    Math.min(1, hsl.s * 1.5 + 0.1),
    Math.max(0.45, Math.min(0.62, hsl.l + 0.2)),
  );
  return colour;
}

export function createRoad(
  canvas: HTMLCanvasElement,
  tracks: RoadTrack[],
  options: { onActive: (index: number) => void; reducedMotion: boolean },
): Road {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(NIGHT);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(NIGHT, 0.021);
  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 400);

  const count = tracks.length;
  const total = LEAD + (count - 1) * SPACING + TAIL;
  const roadLength = total + 80;
  const zOf = (i: number) => -(FIRST + i * SPACING);

  scene.add(new THREE.AmbientLight(0x6f7fa8, 0.9));
  const moonLight = new THREE.DirectionalLight(0xbcd0ff, 0.8);
  moonLight.position.set(-6, 12, -10);
  scene.add(moonLight);

  const disposables: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => {
    disposables.push(x);
    return x;
  };

  // ---- road and ground
  const roadMap = keep(roadTexture());
  roadMap.repeat.set(1, roadLength / 12);
  const road = new THREE.Mesh(
    keep(new THREE.PlaneGeometry(9, roadLength)),
    keep(
      new THREE.MeshStandardMaterial({
        map: roadMap,
        roughness: 0.82,
        metalness: 0.05,
      }),
    ),
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, 20 - roadLength / 2);
  scene.add(road);

  const ground = new THREE.Mesh(
    keep(new THREE.PlaneGeometry(400, roadLength + 200)),
    keep(new THREE.MeshStandardMaterial({ color: 0x0a0c10, roughness: 1 })),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.02, 20 - roadLength / 2);
  scene.add(ground);

  // ---- street lamps: poles as one instanced mesh, heads as one point cloud
  const glow = keep(glowTexture());
  // Lamps stand in pairs halfway between billboards, so a post never crosses a cover.
  const lampCount = Math.floor(roadLength / SPACING) * 2;
  const poleGeo = keep(new THREE.CylinderGeometry(0.05, 0.07, 5.2, 6));
  const poleMat = keep(
    new THREE.MeshStandardMaterial({ color: 0x2a2d35, roughness: 0.6 }),
  );
  const poles = new THREE.InstancedMesh(poleGeo, poleMat, lampCount);
  const lampPositions = new Float32Array(lampCount * 3);
  const m = new THREE.Matrix4();
  for (let i = 0; i < lampCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = 14 - Math.floor(i / 2) * SPACING;
    m.makeTranslation(side * 5.1, 2.6, z);
    poles.setMatrixAt(i, m);
    lampPositions.set([side * 4.7, 5.25, z], i * 3);
  }
  scene.add(poles);
  const lampGeo = keep(new THREE.BufferGeometry());
  lampGeo.setAttribute("position", new THREE.BufferAttribute(lampPositions, 3));
  const lampMat = keep(
    new THREE.PointsMaterial({
      map: glow,
      color: 0xffc27a,
      size: 3.4,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  scene.add(new THREE.Points(lampGeo, lampMat));

  // ---- billboards
  const loader = new THREE.TextureLoader();
  const size = 4.6;
  const legHeight = 1.5;
  const frameGeo = keep(new THREE.BoxGeometry(size + 0.36, size + 0.36, 0.22));
  const frameMat = keep(
    new THREE.MeshStandardMaterial({
      color: 0x14161b,
      roughness: 0.5,
      metalness: 0.4,
    }),
  );
  const legGeo = keep(
    new THREE.CylinderGeometry(0.09, 0.09, legHeight + 0.4, 8),
  );
  const faceGeo = keep(new THREE.PlaneGeometry(size, size));
  const poolGeo = keep(new THREE.PlaneGeometry(size * 2.6, size * 2.2));
  const stoneGeo = keep(new THREE.BoxGeometry(0.5, 0.62, 0.22));
  const capGeo = keep(new THREE.BoxGeometry(0.5, 0.24, 0.22));
  const stoneMat = keep(
    new THREE.MeshStandardMaterial({ color: 0xe9e9e2, roughness: 0.8 }),
  );
  const capMat = keep(
    new THREE.MeshStandardMaterial({ color: 0xf5c518, roughness: 0.7 }),
  );

  type Board = {
    group: THREE.Group;
    face: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
    pool: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
    side: number;
    sharp: boolean;
  };

  const boards: Board[] = tracks.map((track, i) => {
    const side = i % 2 === 0 ? 1 : -1;
    const group = new THREE.Group();

    const frame = new THREE.Mesh(frameGeo, frameMat);
    frame.position.set(0, legHeight + size / 2, -0.13);
    group.add(frame);

    for (const x of [-size * 0.3, size * 0.3]) {
      const leg = new THREE.Mesh(legGeo, frameMat);
      leg.position.set(x, (legHeight + 0.4) / 2 - 0.2, -0.16);
      group.add(leg);
    }

    const faceMat = keep(
      new THREE.MeshBasicMaterial({ color: 0x1b1d23, toneMapped: false }),
    );
    const face = new THREE.Mesh(faceGeo, faceMat);
    face.position.set(0, legHeight + size / 2, 0);
    face.userData.index = i;
    group.add(face);

    const poolMat = keep(
      new THREE.MeshBasicMaterial({
        map: glow,
        color: 0x334466,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
    );
    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.03, 2.4);
    group.add(pool);

    // the kilometre stone at the foot of each board
    const stone = new THREE.Mesh(stoneGeo, stoneMat);
    stone.position.set(-side * (size / 2 + 0.2), 0.31, 0.5);
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.set(-side * (size / 2 + 0.2), 0.74, 0.5);
    group.add(stone, cap);

    loader.load(`${track.cover}-320.webp`, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 8;
      keep(texture);
      faceMat.map = texture;
      faceMat.color.set(0xffffff);
      faceMat.needsUpdate = true;
      poolMat.color.copy(averageColour(texture.image as CanvasImageSource));
    });

    scene.add(group);
    return { group, face, pool, side, sharp: false };
  });

  // ---- a green gantry at the first single of each year, and one at the end
  const gantries: THREE.Group[] = [];
  const beamMat = keep(
    new THREE.MeshStandardMaterial({
      color: 0x3a3e47,
      roughness: 0.5,
      metalness: 0.5,
    }),
  );
  const postGeo = keep(new THREE.BoxGeometry(0.22, 7.4, 0.22));
  const beamGeo = keep(new THREE.BoxGeometry(11.6, 0.22, 0.22));
  const signGeo = keep(new THREE.PlaneGeometry(5.6, 2.1));

  function gantry(z: number, big: string, small: string) {
    const g = new THREE.Group();
    for (const x of [-5.7, 5.7]) {
      const post = new THREE.Mesh(postGeo, beamMat);
      post.position.set(x, 3.7, 0);
      g.add(post);
    }
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(0, 7.3, 0);
    g.add(beam);
    const map = keep(signTexture(big, small));
    const sign = new THREE.Mesh(
      signGeo,
      keep(new THREE.MeshBasicMaterial({ map, toneMapped: false })),
    );
    sign.position.set(0, 6.6, 0.14);
    g.add(sign);
    g.position.set(0, 0, z);
    scene.add(g);
    gantries.push(g);
  }

  const years = [...new Set(tracks.map((t) => t.year))];
  const buildSigns = () => {
    for (const year of years) {
      const first = tracks.findIndex((t) => t.year === year);
      const n = tracks.filter((t) => t.year === year).length;
      gantry(
        zOf(first) + 4.5,
        String(year),
        `${n} single${n === 1 ? "" : "s"}`,
      );
    }
    gantry(zOf(count - 1) - 13, "To be continued", "Next exit: the drive-in");
  };
  // Sign lettering uses the page's typeface, so wait for it when we can.
  if (document.fonts?.load) {
    document.fonts.load("800 190px Overpass").then(buildSigns, buildSigns);
  } else {
    buildSigns();
  }

  // ---- sky: moon, stars and the skyline ride along with the camera
  const sky = new THREE.Group();
  scene.add(sky);

  const starPositions = new Float32Array(900 * 3);
  for (let i = 0; i < 900; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 150 + Math.random() * 60;
    starPositions.set(
      [
        Math.cos(a) * r,
        12 + Math.random() * 120,
        -Math.abs(Math.sin(a) * r) - 20,
      ],
      i * 3,
    );
  }
  const starGeo = keep(new THREE.BufferGeometry());
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
  sky.add(
    new THREE.Points(
      starGeo,
      keep(
        new THREE.PointsMaterial({
          color: 0xcfd8ff,
          size: 0.7,
          sizeAttenuation: true,
          fog: false,
          transparent: true,
          opacity: 0.85,
        }),
      ),
    ),
  );

  // The moon is on six of his covers, so it hangs at the end of the road.
  const moon = new THREE.Mesh(
    keep(new THREE.CircleGeometry(13, 48)),
    keep(
      new THREE.MeshBasicMaterial({
        color: 0xf1eee4,
        fog: false,
        toneMapped: false,
      }),
    ),
  );
  moon.position.set(0, 34, -230);
  sky.add(moon);
  const halo = new THREE.Mesh(
    keep(new THREE.PlaneGeometry(90, 90)),
    keep(
      new THREE.MeshBasicMaterial({
        map: glow,
        color: 0x8fa6ff,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
    ),
  );
  halo.position.set(0, 34, -231);
  sky.add(halo);

  const skylineMap = keep(skylineTexture());
  skylineMap.wrapS = THREE.RepeatWrapping;
  skylineMap.repeat.set(2, 1);
  const skyline = new THREE.Mesh(
    keep(new THREE.PlaneGeometry(520, 34)),
    keep(
      new THREE.MeshBasicMaterial({
        map: skylineMap,
        transparent: true,
        fog: false,
        toneMapped: false,
      }),
    ),
  );
  skyline.position.set(0, 15, -200);
  sky.add(skyline);

  // ---- driving
  let target = 0;
  let current = 0;
  let active = -1;
  let level = 0;
  let lean = 0;
  let portrait = false;
  let running = true;
  let raf = 0;
  let last = performance.now();
  let clock = 0;

  function layout() {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    portrait = w / h < 0.9;
    camera.fov = portrait ? 74 : 52;
    camera.updateProjectionMatrix();
    const offset = portrait ? 2.9 : 5.6;
    const scale = portrait ? 0.74 : 1;
    boards.forEach((b, i) => {
      b.group.position.set(b.side * offset, 0, zOf(i));
      b.group.rotation.y = -b.side * (portrait ? 0.5 : 0.36);
      b.group.scale.setScalar(scale);
    });
  }

  function sharpen(index: number) {
    for (const i of [index - 1, index, index + 1]) {
      const b = boards[i];
      if (!b || b.sharp) continue;
      b.sharp = true;
      loader.load(`${tracks[i].cover}-900.webp`, (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 8;
        keep(texture);
        b.face.material.map = texture;
        b.face.material.color.set(0xffffff);
        b.face.material.needsUpdate = true;
      });
    }
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!running) return;
    clock += dt;

    const ease = options.reducedMotion ? 1 : Math.min(1, dt * 5.5);
    current += (target - current) * ease;

    const index = Math.max(
      0,
      Math.min(count - 1, Math.round((current - LEAD) / SPACING)),
    );
    if (index !== active) {
      active = index;
      sharpen(index);
      options.onActive(index);
    }

    const z = 6 - current;
    const board = boards[active];
    const ahead = board.group.position.z - z; // negative while the board is in front
    const facing = THREE.MathUtils.clamp((-ahead - 1) / 8, 0, 1);
    const wantLean = board.side * (portrait ? 2.5 : 1.7) * facing;
    lean +=
      (wantLean - lean) * (options.reducedMotion ? 1 : Math.min(1, dt * 3));
    const bob = options.reducedMotion ? 0 : Math.sin(clock * 1.7) * 0.012;

    camera.position.set(lean * 0.12, 1.62 + bob, z);
    camera.lookAt(lean, portrait ? 3.0 : 2.7, z - 11);

    sky.position.set(0, 0, z);

    boards.forEach((b, i) => {
      const on = i === active;
      const glowing = on ? 0.5 + level * 0.9 : 0.3;
      b.pool.material.opacity += (glowing - b.pool.material.opacity) * 0.15;
      const s = on ? 1 + level * 0.035 : 1;
      b.face.scale.setScalar(s);
    });

    renderer.render(scene, camera);
  }

  layout();
  raf = requestAnimationFrame(frame);

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  return {
    total,
    distanceFor: (index) => LEAD + index * SPACING,
    drive(distance) {
      target = Math.max(0, Math.min(total, distance));
    },
    pulse(value) {
      level += (value - level) * 0.35;
    },
    pick(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      pointer.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(
        boards.map((b) => b.face),
        false,
      )[0];
      return hit && hit.distance < 60
        ? (hit.object.userData.index as number)
        : -1;
    },
    resize: layout,
    setRunning(on) {
      running = on;
      last = performance.now();
    },
    dispose() {
      cancelAnimationFrame(raf);
      disposables.forEach((d) => d.dispose());
      poles.dispose();
      renderer.dispose();
    },
  };
}
