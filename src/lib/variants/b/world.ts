import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
	asphaltTexture,
	canvasTexture,
	createFinish,
	earthTexture,
	facadeTextures,
	foliage,
	frondTexture,
	glowTexture,
	grassTexture,
	kerbTexture,
	lapTexture,
	leafTexture,
	paverTexture,
	planar,
	roofTexture,
	skyDome,
	wind
} from './look';
import { autoRickshaw, bush, cloud, createCar, lampPost, palm, treeKinds } from './models';

// King E's city is a real one: a lap of Koramangala, Bengaluru, built from
// OpenStreetMap (see scripts/sync-city.mjs). Every single is a hoarding beside
// the road, and you drive. Pass one and the page puts that single on the radio.

/** static/variant-b/koramangala.json. Coordinates are tenths of a metre. */
export type CityData = {
	credit: string;
	place: string;
	route: number[];
	names: [number, string][];
	roads: number[][];
	buildings: number[][];
	green: number[][];
	water: number[][];
	trees: number[];
};

export type WorldTrack = { title: string; year: number; cover: string };
export type WorldPlace = { id: string; name: string; line: string; image?: string };

export type World = {
	/** Live controls: the page writes to this, the world reads it each frame. */
	input: { throttle: number; steer: number; brake: boolean };
	/** The speed, in km/h, that puts the stops seven seconds apart. */
	cruise: number;
	setAutopilot(on: boolean): void;
	/** Put the car on the road just before a billboard (or a place). */
	teleport(stop: number): void;
	pulse(level: number): void;
	speed(): number;
	/** The name of the road the car is on, or '' away from the lap. */
	road(): string;
	setDay(on: boolean): void;
	/** How far the visitor is from Bengaluru; the milestone repaints itself. */
	setDistance(km: number | null): void;
	drawMap(ctx: CanvasRenderingContext2D, size: number, active: number): void;
	resize(): void;
	setRunning(on: boolean): void;
	dispose(): void;
};

type Options = {
	onNear(index: number): void;
	onPlace(id: string | null): void;
	reducedMotion: boolean;
	day: boolean;
	/** Phones: no shadows, fewer trees. */
	light: boolean;
};

const HALF_ROAD = 4.6;
const LANE = 2.1; // India drives on the left
const SAMPLE = 2; // metres between samples of the lap
const SECONDS_APART = 7;

// Two moods for the same city. Everything in between is a blend of the two.
// By day it is late afternoon: a low warm sun and cool shadows. By night the
// city is indigo, and everything that shines is allowed to glow.
const MOOD = {
	night: {
		fog: 0x2c1d44,
		fogDensity: 0.0052,
		hemiSky: 0x6676c6,
		hemiGround: 0x3a2a4c,
		hemi: 1.75,
		sun: 0xaebcf2,
		sunPower: 1.15,
		bloom: 0.55,
		bloomFrom: 0.9,
		shade: 0x22306e
	},
	day: {
		fog: 0xf2cfae,
		fogDensity: 0.0017,
		hemiSky: 0xd2dcfb,
		hemiGround: 0xdcbfa8,
		hemi: 2.9,
		sun: 0xffd9ae,
		sunPower: 3.1,
		bloom: 0.22,
		bloomFrom: 1.45,
		shade: 0x3a3f8a
	}
};

// A small seeded generator, so the city is the same on every visit.
function seeded(seed: number) {
	return () => {
		seed |= 0;
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

// A green road sign, the kind that spans an Indian highway.
function signTexture(big: string, small: string) {
	return canvasTexture(1024, 384, (ctx) => {
		ctx.fillStyle = '#0a6a3b';
		ctx.fillRect(0, 0, 1024, 384);
		ctx.strokeStyle = '#f2f4f1';
		ctx.lineWidth = 12;
		ctx.beginPath();
		ctx.roundRect(20, 20, 984, 344, 34);
		ctx.stroke();
		ctx.fillStyle = '#f2f4f1';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		let size = 190;
		ctx.font = `800 ${size}px Overpass, "Helvetica Neue", Arial, sans-serif`;
		while (ctx.measureText(big).width > 900 && size > 60) {
			size -= 8;
			ctx.font = `800 ${size}px Overpass, "Helvetica Neue", Arial, sans-serif`;
		}
		ctx.fillText(big, 512, small ? 158 : 200);
		if (small) {
			ctx.font = '600 56px Overpass, "Helvetica Neue", Arial, sans-serif';
			ctx.fillText(small, 512, 300);
		}
	});
}

// An Indian milestone: yellow cap, the town, and how far it is from you.
function paintMilestone(ctx: CanvasRenderingContext2D, km: number | null) {
	ctx.fillStyle = '#f2f4f1';
	ctx.fillRect(0, 0, 512, 640);
	ctx.fillStyle = '#f5b400';
	ctx.fillRect(0, 0, 512, 200);
	ctx.fillStyle = '#111';
	ctx.fillRect(0, 196, 512, 10);
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.font = '900 96px Overpass, "Helvetica Neue", Arial, sans-serif';
	ctx.fillText('KING E', 256, 108);
	ctx.font = '800 62px Overpass, "Helvetica Neue", Arial, sans-serif';
	ctx.fillText('BENGALURU', 256, 276);
	const figure = km === null ? '0' : Math.round(km).toLocaleString('en-IN');
	let size = 230;
	ctx.font = `900 ${size}px Overpass, "Helvetica Neue", Arial, sans-serif`;
	while (ctx.measureText(figure).width > 440 && size > 80) {
		size -= 10;
		ctx.font = `900 ${size}px Overpass, "Helvetica Neue", Arial, sans-serif`;
	}
	ctx.fillText(figure, 256, 432);
	ctx.font = '800 52px Overpass, "Helvetica Neue", Arial, sans-serif';
	ctx.fillText(km === null ? 'KM' : 'KM FROM YOU', 256, 572);
}

// One tile of eight by eight windows, used twice: as the painted wall with its
// glass (day) and as the lights left on (night). Cell corners are bare wall.
function skylineTexture() {
	const t = canvasTexture(2048, 256, (ctx) => {
		ctx.clearRect(0, 0, 2048, 256);
		let x = 0;
		while (x < 2048) {
			const w = 26 + Math.random() * 70;
			const h = 40 + Math.random() * 170;
			ctx.fillStyle = '#0b0d14';
			ctx.fillRect(x, 256 - h, w, h);
			for (let wy = 256 - h + 8; wy < 250; wy += 11) {
				for (let wx = x + 5; wx < x + w - 6; wx += 9) {
					if (Math.random() < 0.2) {
						ctx.fillStyle =
							Math.random() < 0.8 ? 'rgba(255,206,128,0.75)' : 'rgba(150,200,255,0.7)';
						ctx.fillRect(wx, wy, 4, 5);
					}
				}
			}
			x += w + Math.random() * 10;
		}
	});
	t.wrapS = THREE.RepeatWrapping;
	return t;
}

function averageColour(image: CanvasImageSource): THREE.Color {
	const c = document.createElement('canvas');
	c.width = c.height = 8;
	const ctx = c.getContext('2d', { willReadFrequently: true })!;
	ctx.drawImage(image, 0, 0, 8, 8);
	const d = ctx.getImageData(0, 0, 8, 8).data;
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
	colour.setHSL(hsl.h, Math.min(1, hsl.s * 1.3 + 0.1), Math.max(0.45, hsl.l));
	return colour;
}

const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

// ---- the lap: the mapped route with its corners eased, sampled every 2 m
function buildLap(raw: number[]) {
	let pts: [number, number][] = [];
	for (let i = 0; i < raw.length; i += 2) pts.push([raw[i] / 10, raw[i + 1] / 10]);

	const resample = (line: [number, number][], step: number) => {
		const total = line.reduce((sum, p, i) => {
			const q = line[(i + 1) % line.length];
			return sum + Math.hypot(q[0] - p[0], q[1] - p[1]);
		}, 0);
		const n = Math.round(total / step);
		const each = total / n;
		const out: [number, number][] = [];
		let seg = 0;
		let from = 0;
		for (let k = 0; k < n; k++) {
			const want = k * each;
			for (;;) {
				const p = line[seg % line.length];
				const q = line[(seg + 1) % line.length];
				const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
				if (from + len >= want || seg >= line.length) {
					const t = len ? Math.min(1, (want - from) / len) : 0;
					out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
					break;
				}
				from += len;
				seg++;
			}
		}
		return out;
	};

	pts = resample(pts, SAMPLE);
	// Junction turns become bends a car can take without lifting much.
	const reach = Math.round(20 / SAMPLE);
	for (let pass = 0; pass < 2; pass++) {
		const n = pts.length;
		pts = pts.map((_, i) => {
			let x = 0;
			let z = 0;
			for (let k = -reach; k <= reach; k++) {
				const p = pts[(i + k + n) % n];
				x += p[0];
				z += p[1];
			}
			return [x / (reach * 2 + 1), z / (reach * 2 + 1)] as [number, number];
		});
	}
	return resample(pts, SAMPLE);
}

// A flat ribbon along a line, mitred at the bends, with round ends so that
// streets meeting at a junction close up.
function ribbon(
	line: Float32Array,
	half: number,
	y: number,
	position: number[],
	index: number[],
	caps = true
) {
	const n = line.length / 2;
	if (n < 2) return;
	const base = position.length / 3;
	for (let i = 0; i < n; i++) {
		const ax = line[Math.max(0, i - 1) * 2];
		const az = line[Math.max(0, i - 1) * 2 + 1];
		const bx = line[Math.min(n - 1, i + 1) * 2];
		const bz = line[Math.min(n - 1, i + 1) * 2 + 1];
		const px = line[i * 2];
		const pz = line[i * 2 + 1];
		// direction in, direction out, and the mitre between them
		let ix = px - ax;
		let iz = pz - az;
		let ox = bx - px;
		let oz = bz - pz;
		const il = Math.hypot(ix, iz) || 1;
		const ol = Math.hypot(ox, oz) || 1;
		ix /= il;
		iz /= il;
		ox /= ol;
		oz /= ol;
		if (i === 0) {
			ix = ox;
			iz = oz;
		}
		if (i === n - 1) {
			ox = ix;
			oz = iz;
		}
		let tx = ix + ox;
		let tz = iz + oz;
		const tl = Math.hypot(tx, tz);
		if (tl < 0.001) {
			tx = ix;
			tz = iz;
		} else {
			tx /= tl;
			tz /= tl;
		}
		const nx = tz;
		const nz = -tx;
		const cos = Math.max(0.5, nx * iz - nz * ix);
		const w = half / cos;
		position.push(px + nx * w, y, pz + nz * w, px - nx * w, y, pz - nz * w);
		if (i < n - 1) {
			const a = base + i * 2;
			index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
		}
	}
	if (!caps) return;
	for (const end of [0, n - 1]) {
		const cx = line[end * 2];
		const cz = line[end * 2 + 1];
		const c = position.length / 3;
		position.push(cx, y, cz);
		const steps = 10;
		for (let k = 0; k <= steps; k++) {
			const a = (k / steps) * Math.PI * 2;
			position.push(cx + Math.cos(a) * half, y, cz + Math.sin(a) * half);
			if (k > 0) index.push(c, c + k + 1, c + k);
		}
	}
}

function flatMesh(position: number[], index: number[], material: THREE.Material) {
	const geometry = new THREE.BufferGeometry();
	geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
	const normal = new Float32Array(position.length);
	for (let i = 1; i < normal.length; i += 3) normal[i] = 1;
	geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
	geometry.setIndex(index);
	const mesh = new THREE.Mesh(geometry, material);
	mesh.receiveShadow = true;
	return mesh;
}

// Fills flat outlines (parks, lakes) at a given height.
function fillShapes(outlines: Float32Array[], y: number, material: THREE.Material) {
	const position: number[] = [];
	const index: number[] = [];
	for (const ring of outlines) {
		const contour: THREE.Vector2[] = [];
		for (let i = 0; i < ring.length; i += 2) contour.push(new THREE.Vector2(ring[i], ring[i + 1]));
		const base = position.length / 3;
		for (const p of contour) position.push(p.x, y, p.y);
		for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(contour, [])) {
			// face up, whichever way the outline was drawn
			const up =
				(contour[b].y - contour[a].y) * (contour[c].x - contour[a].x) -
				(contour[b].x - contour[a].x) * (contour[c].y - contour[a].y);
			if (up > 0) index.push(base + a, base + b, base + c);
			else index.push(base + a, base + c, base + b);
		}
	}
	return flatMesh(position, index, material);
}

/** A grid of buckets for "what is near this point" questions. */
function bucketGrid<T>(cell: number) {
	const buckets = new Map<number, T[]>();
	const key = (cx: number, cz: number) => (cx + 4096) * 8192 + (cz + 4096);
	return {
		add(item: T, minX: number, minZ: number, maxX: number, maxZ: number) {
			for (let cx = Math.floor(minX / cell); cx <= Math.floor(maxX / cell); cx++) {
				for (let cz = Math.floor(minZ / cell); cz <= Math.floor(maxZ / cell); cz++) {
					const k = key(cx, cz);
					const list = buckets.get(k);
					if (list) list.push(item);
					else buckets.set(k, [item]);
				}
			}
		},
		at(x: number, z: number): T[] {
			return buckets.get(key(Math.floor(x / cell), Math.floor(z / cell))) ?? [];
		}
	};
}

type Footprint = {
	ring: Float32Array;
	height: number;
	/** Removed because it stood on the lap. */
	gone: boolean;
	minX: number;
	maxX: number;
	minZ: number;
	maxZ: number;
};

// Bengaluru paints its houses: cream, peach, mint, sky, lemon, lilac.
const WALLS = [
	0xf6eee0, 0xf8dcbd, 0xf5c7b2, 0xdcefcb, 0xcbe3f3, 0xf7e49a, 0xe6c8e2, 0xffffff, 0xeab58c,
	0xd9dfe4, 0xf4cfd0, 0xc6e2d8, 0xf0dba6, 0xf3ede2, 0xbfd8ee
];
const CANOPY = [0x4f9a3a, 0x5aa83e, 0x3f8a3c, 0x6db546, 0x4a9448, 0x7abf4a, 0x3a7f3f];
// Bengaluru flowers in turn: pink tabebuia, yellow copper pod, red gulmohar, purple jacaranda.
const BLOSSOM = [0xf391c2, 0xf6c832, 0xea5230, 0xa98be0];

export function createWorld(
	canvas: HTMLCanvasElement,
	city: CityData,
	tracks: WorldTrack[],
	places: WorldPlace[],
	options: Options
): World {
	// the picture is antialiased where it is drawn, in the finish (see look.ts)
	const renderer = new THREE.WebGLRenderer({
		canvas,
		antialias: false,
		powerPreference: 'high-performance'
	});
	renderer.outputColorSpace = THREE.SRGBColorSpace;
	renderer.toneMapping = THREE.NeutralToneMapping;
	const shadows = !options.light;
	renderer.shadowMap.enabled = shadows;
	renderer.shadowMap.type = THREE.PCFSoftShadowMap;
	const sharpest = renderer.capabilities.getMaxAnisotropy();

	const scene = new THREE.Scene();
	const fog = new THREE.FogExp2(MOOD.night.fog, MOOD.night.fogDensity);
	scene.fog = fog;
	const camera = new THREE.PerspectiveCamera(52, 1, 0.5, 2600);
	const finish = createFinish(renderer, scene, camera, options.light);

	// what paint, glass and water reflect: a soft studio, baked once
	const pmrem = new THREE.PMREMGenerator(renderer);
	const room = new RoomEnvironment();
	const env = pmrem.fromScene(room, 0.04).texture;
	room.dispose();
	pmrem.dispose();
	/** Reflective things, and how strongly each mirrors the sky by day and by night. */
	const shiny: { material: THREE.MeshStandardMaterial; day: number; night: number }[] = [];

	const hemi = new THREE.HemisphereLight(MOOD.night.hemiSky, MOOD.night.hemiGround, 1);
	scene.add(hemi);
	const sun = new THREE.DirectionalLight(MOOD.night.sun, 1);
	sun.castShadow = shadows;
	const shadowReach = 96;
	const shadowSize = 4096;
	if (shadows) {
		sun.shadow.mapSize.set(shadowSize, shadowSize);
		const s = sun.shadow.camera;
		s.left = s.bottom = -shadowReach;
		s.right = s.top = shadowReach;
		s.near = 10;
		s.far = 560;
		sun.shadow.bias = -0.0003;
		sun.shadow.normalBias = 0.32;
	}
	scene.add(sun, sun.target);
	// a low sun: long shadows across the road
	const sunFrom = new THREE.Vector3(-0.56, 0.52, -0.4).normalize();

	const disposables: { dispose(): void }[] = [];
	const keep = <T extends { dispose(): void }>(x: T) => {
		disposables.push(x);
		return x;
	};
	const random = seeded(27);
	const loader = new THREE.TextureLoader();
	const glow = keep(glowTexture());
	disposables.push(env);
	// light that lies on the road has to win against the road's own depth offset
	const onTheRoad = { polygonOffset: true, polygonOffsetFactor: -12, polygonOffsetUnits: -12 };
	// lights that only burn after dark, and how bright each is at night
	const nightGlows: { material: THREE.MeshBasicMaterial; full: number }[] = [];

	// ---- the lap
	const lap = buildLap(city.route);
	const count = lap.length;
	const points = lap.map(([x, z]) => new THREE.Vector3(x, 0, z));
	const length = points.reduce((sum, p, i) => sum + p.distanceTo(points[(i + 1) % count]), 0);
	const step = length / count;
	const metres = (m: number) => Math.round(m / step);
	const tangents = points.map((_, i) =>
		points[(i + 1) % count]
			.clone()
			.sub(points[(i - 1 + count) % count])
			.normalize()
	);
	// the left-hand side of the road, looking along it
	const normals = tangents.map((t) => new THREE.Vector3(t.z, 0, -t.x));

	let minX = Infinity;
	let maxX = -Infinity;
	let minZ = Infinity;
	let maxZ = -Infinity;
	for (const p of points) {
		minX = Math.min(minX, p.x);
		maxX = Math.max(maxX, p.x);
		minZ = Math.min(minZ, p.z);
		maxZ = Math.max(maxZ, p.z);
	}
	// two empty stops close the lap, so there is a quiet stretch before it starts again
	const stops = tracks.length + places.length + 2;
	const gap = length / stops;
	const cruise = gap / SECONDS_APART;

	// How fast each part of the lap can be taken: full speed on the straights,
	// less where the road bends.
	const limit = new Float32Array(count);
	{
		const k = metres(10);
		for (let i = 0; i < count; i++) {
			const a = tangents[(i - k + count) % count];
			const b = tangents[(i + k) % count];
			const turn = Math.abs(wrapAngle(Math.atan2(b.x, b.z) - Math.atan2(a.x, a.z)));
			const bend = turn / (2 * k * step);
			limit[i] = Math.min(cruise, bend > 0.0001 ? Math.sqrt(8.5 / bend) : cruise);
		}
	}

	// which road each part of the lap is on
	const roadNames = city.names.map(([at, name]) => ({ from: Math.round(at * count), name }));
	const nameAt = (sample: number) => {
		let name = roadNames[roadNames.length - 1]?.name ?? '';
		for (const r of roadNames) if (r.from <= sample) name = r.name;
		return name;
	};

	const lapGrid = bucketGrid<number>(24);
	points.forEach((p, i) => lapGrid.add(i, p.x - 16, p.z - 16, p.x + 16, p.z + 16));
	/** Distance from a point to the centre of the lap, if it is within sixteen metres. */
	const toLap = (x: number, z: number) => {
		let best = Infinity;
		for (const i of lapGrid.at(x, z)) {
			best = Math.min(best, (points[i].x - x) ** 2 + (points[i].z - z) ** 2);
		}
		return Math.sqrt(best);
	};

	// ---- every mapped street, for drawing and for knowing where the road is
	type Street = { line: Float32Array; half: number; rank: number };
	const streets: Street[] = city.roads.map((r) => {
		const line = new Float32Array(r.length - 2);
		for (let i = 2; i < r.length; i++) line[i - 2] = r[i] / 10;
		return { line, half: r[0] / 20, rank: r[1] };
	});
	type Stretch = { ax: number; az: number; bx: number; bz: number; half: number };
	const streetGrid = bucketGrid<Stretch>(40);
	const addStretch = (ax: number, az: number, bx: number, bz: number, half: number) => {
		streetGrid.add(
			{ ax, az, bx, bz, half },
			Math.min(ax, bx) - half - 4,
			Math.min(az, bz) - half - 4,
			Math.max(ax, bx) + half + 4,
			Math.max(az, bz) + half + 4
		);
	};
	for (const s of streets) {
		for (let i = 2; i < s.line.length; i += 2) {
			addStretch(s.line[i - 2], s.line[i - 1], s.line[i], s.line[i + 1], s.half);
		}
	}
	for (let i = 0; i < count; i += 2) {
		const p = points[i];
		const q = points[(i + 2) % count];
		addStretch(p.x, p.z, q.x, q.z, HALF_ROAD);
	}
	/** Metres to the edge of the nearest street: below zero is on the road. */
	const offRoad = (x: number, z: number) => {
		let best = 6;
		for (const s of streetGrid.at(x, z)) {
			const dx = s.bx - s.ax;
			const dz = s.bz - s.az;
			const t = Math.max(
				0,
				Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1))
			);
			best = Math.min(best, Math.hypot(x - s.ax - dx * t, z - s.az - dz * t) - s.half);
		}
		return best;
	};

	// Where a roadside thing stands, and which way it turns to face traffic.
	function roadside(sample: number, away: number) {
		const s = ((sample % count) + count) % count;
		const p = points[s];
		const n = normals[s];
		const t = tangents[s];
		const x = p.x + n.x * away;
		const z = p.z + n.z * away;
		const facing = Math.atan2(-t.x - n.x * 0.42, -t.z - n.z * 0.42);
		return { x, z, facing, sample: s };
	}
	// Stops are evenly spaced; each may shuffle a few metres along the kerb so
	// that it does not stand in the mouth of a side street.
	function stopSpot(stop: number, away: number, room: number) {
		const centre = Math.round(((stop + 0.7) / stops) * count) % count;
		for (const shift of [0, 3, -3, 6, -6]) {
			const spot = roadside(centre + shift, away);
			if (offRoad(spot.x, spot.z) > room) return spot;
		}
		return roadside(centre, away);
	}
	const boardSpots = tracks.map((_, i) => stopSpot(i, HALF_ROAD + 5.6, 2.5));
	const placeSpots = places.map((_, i) => stopSpot(tracks.length + i, HALF_ROAD + 10, 4));
	const cleared = [
		...boardSpots.map((s) => ({ x: s.x, z: s.z, r: 8 })),
		...placeSpots.map((s) => ({ x: s.x, z: s.z, r: 15 }))
	];
	// trees keep further back still, so nothing stands between the road and a sign
	const open = [
		...boardSpots.map((s) => ({ x: s.x, z: s.z, r: 9 })),
		...placeSpots.map((s) => ({ x: s.x, z: s.z, r: 24 }))
	];

	// ---- ground, parks, water
	const sharp = <T extends THREE.Texture>(t: T) => {
		t.anisotropy = sharpest;
		return keep(t);
	};
	const groundMat = keep(
		planar(
			new THREE.MeshStandardMaterial({ map: sharp(earthTexture(random)), roughness: 1 }),
			1 / 34,
			0.3
		)
	);
	const ground = new THREE.Mesh(keep(new THREE.PlaneGeometry(5200, 5200)), groundMat);
	ground.rotation.x = -Math.PI / 2;
	ground.receiveShadow = true;
	scene.add(ground);

	const rings = (list: number[][], skip: number) =>
		list.map((g) => {
			const ring = new Float32Array(g.length - skip);
			for (let i = skip; i < g.length; i++) ring[i - skip] = g[i] / 10;
			return ring;
		});
	const lawns = rings(city.green, 1);
	const lawn = fillShapes(
		lawns,
		0.03,
		keep(
			planar(
				new THREE.MeshStandardMaterial({
					map: sharp(grassTexture(random)),
					roughness: 1,
					polygonOffset: true,
					polygonOffsetFactor: -1,
					polygonOffsetUnits: -1
				}),
				1 / 6
			)
		)
	);
	scene.add(lawn);
	disposables.push(lawn.geometry);
	if (city.water.length) {
		const lake = keep(
			new THREE.MeshStandardMaterial({
				color: 0x2a8296,
				roughness: 0.05,
				metalness: 0.35,
				envMap: env,
				polygonOffset: true,
				polygonOffsetFactor: -2,
				polygonOffsetUnits: -2
			})
		);
		shiny.push({ material: lake, day: 1.3, night: 0.4 });
		const water = fillShapes(rings(city.water, 0), 0.05, lake);
		scene.add(water);
		disposables.push(water.geometry);
	}

	// ---- streets: a footpath under each one, then the asphalt
	const pavers = sharp(paverTexture(random));
	{
		const pavement: number[] = [];
		const pavementIndex: number[] = [];
		const tar: number[] = [];
		const tarIndex: number[] = [];
		for (const s of streets) {
			ribbon(s.line, s.half + (s.rank < 2 ? 2 : 1.1), 0.06, pavement, pavementIndex);
			ribbon(s.line, s.half, 0.09, tar, tarIndex);
		}
		const footpath = flatMesh(
			pavement,
			pavementIndex,
			keep(
				planar(
					new THREE.MeshStandardMaterial({
						map: pavers,
						roughness: 0.95,
						polygonOffset: true,
						polygonOffsetFactor: -3,
						polygonOffsetUnits: -3
					}),
					1 / 3.2
				)
			)
		);
		const asphalt = flatMesh(
			tar,
			tarIndex,
			keep(
				planar(
					new THREE.MeshStandardMaterial({
						map: sharp(asphaltTexture(random)),
						roughness: 0.86,
						polygonOffset: true,
						polygonOffsetFactor: -4,
						polygonOffsetUnits: -4
					}),
					1 / 12
				)
			)
		);
		scene.add(footpath, asphalt);
		disposables.push(footpath.geometry, asphalt.geometry);
	}

	// ---- the lap's own surface, with its markings
	{
		const position = new Float32Array((count + 1) * 2 * 3);
		const uv = new Float32Array((count + 1) * 2 * 2);
		const index: number[] = [];
		for (let i = 0; i <= count; i++) {
			const p = points[i % count];
			const n = normals[i % count];
			position.set([p.x + n.x * HALF_ROAD, 0.12, p.z + n.z * HALF_ROAD], i * 6);
			position.set([p.x - n.x * HALF_ROAD, 0.12, p.z - n.z * HALF_ROAD], i * 6 + 3);
			uv.set([0, (i * step) / 18, 1, (i * step) / 18], i * 4);
			if (i < count) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
		}
		const geometry = keep(new THREE.BufferGeometry());
		geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
		geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
		geometry.setIndex(index);
		geometry.computeVertexNormals();
		const surface = sharp(lapTexture(random));
		surface.wrapS = THREE.ClampToEdgeWrapping;
		const road = new THREE.Mesh(
			geometry,
			keep(
				new THREE.MeshStandardMaterial({
					map: surface,
					roughness: 0.78,
					metalness: 0.03,
					side: THREE.DoubleSide,
					polygonOffset: true,
					polygonOffsetFactor: -6,
					polygonOffsetUnits: -6
				})
			)
		);
		road.receiveShadow = true;
		scene.add(road);
	}

	// ---- the lap's kerbs and footpaths: raised, painted yellow and black, and
	// broken wherever a side street joins. [0] is the left of the road, [1] the right.
	const mouth = [new Uint8Array(count), new Uint8Array(count)];
	const WALK = 0.3; // how high the footpath stands
	{
		for (let side = 0; side < 2; side++) {
			const sign = side ? -1 : 1;
			const spread = metres(3);
			for (let i = 0; i < count; i++) {
				const p = points[i];
				const n = normals[i];
				let open = false;
				for (const away of [HALF_ROAD + 4.5, HALF_ROAD + 8]) {
					if (offRoad(p.x + n.x * sign * away, p.z + n.z * sign * away) < -0.3) open = true;
				}
				if (!open) continue;
				for (let k = -spread; k <= spread; k++) mouth[side][(i + k + count) % count] = 1;
			}
		}
		const kerb = { position: [] as number[], uv: [] as number[], index: [] as number[] };
		const walk = { position: [] as number[], index: [] as number[] };
		const EDGE = HALF_ROAD - 0.02;
		const LIP = 0.3;
		const WIDE = 3;
		for (let side = 0; side < 2; side++) {
			const sign = side ? -1 : 1;
			const at = (k: number, away: number, y: number) => {
				const p = points[k];
				const n = normals[k];
				return [p.x + n.x * sign * away, y, p.z + n.z * sign * away];
			};
			// four corners, wound so the face looks up (or out) on either side
			const face = (
				into: { position: number[]; index: number[] },
				a: number[],
				b: number[],
				c: number[],
				d: number[]
			) => {
				const v = into.position.length / 3;
				into.position.push(...a, ...b, ...c, ...d);
				if (side) into.index.push(v, v + 2, v + 1, v, v + 3, v + 2);
				else into.index.push(v, v + 1, v + 2, v, v + 2, v + 3);
			};
			for (let i = 0; i < count; i++) {
				const j = (i + 1) % count;
				if (mouth[side][i] || mouth[side][j]) continue;
				const u0 = (i * step) / 1.3;
				const u1 = ((i + 1) * step) / 1.3;
				face(kerb, at(i, EDGE, 0.06), at(j, EDGE, 0.06), at(j, EDGE, WALK), at(i, EDGE, WALK));
				kerb.uv.push(u0, 0, u1, 0, u1, 0.5, u0, 0.5);
				face(
					kerb,
					at(i, EDGE, WALK),
					at(j, EDGE, WALK),
					at(j, EDGE + LIP, WALK),
					at(i, EDGE + LIP, WALK)
				);
				kerb.uv.push(u0, 0.5, u1, 0.5, u1, 1, u0, 1);
				face(
					walk,
					at(i, EDGE + LIP, WALK),
					at(j, EDGE + LIP, WALK),
					at(j, EDGE + WIDE, WALK),
					at(i, EDGE + WIDE, WALK)
				);
				face(
					walk,
					at(i, EDGE + WIDE, WALK),
					at(j, EDGE + WIDE, WALK),
					at(j, EDGE + WIDE, 0),
					at(i, EDGE + WIDE, 0)
				);
			}
		}
		const kerbGeo = keep(new THREE.BufferGeometry());
		kerbGeo.setAttribute('position', new THREE.Float32BufferAttribute(kerb.position, 3));
		kerbGeo.setAttribute('uv', new THREE.Float32BufferAttribute(kerb.uv, 2));
		kerbGeo.setIndex(kerb.index);
		kerbGeo.computeVertexNormals();
		const kerbs = new THREE.Mesh(
			kerbGeo,
			keep(new THREE.MeshStandardMaterial({ map: sharp(kerbTexture()), roughness: 0.8 }))
		);
		const walkGeo = keep(new THREE.BufferGeometry());
		walkGeo.setAttribute('position', new THREE.Float32BufferAttribute(walk.position, 3));
		walkGeo.setIndex(walk.index);
		walkGeo.computeVertexNormals();
		const walks = new THREE.Mesh(
			walkGeo,
			keep(planar(new THREE.MeshStandardMaterial({ map: pavers, roughness: 0.95 }), 1 / 3.2))
		);
		kerbs.receiveShadow = walks.receiveShadow = true;
		kerbs.castShadow = true;
		scene.add(kerbs, walks);

		// a zebra crossing before each place
		const zebra = sharp(
			canvasTexture(512, 256, (ctx) => {
				ctx.clearRect(0, 0, 512, 256);
				ctx.fillStyle = '#f1efe6';
				for (let k = 0; k < 10; k++) ctx.fillRect(16 + k * 49, 14, 28, 228);
			})
		);
		const zebraMat = keep(
			new THREE.MeshStandardMaterial({
				map: zebra,
				transparent: true,
				roughness: 0.8,
				...onTheRoad
			})
		);
		const zebraGeo = keep(new THREE.PlaneGeometry(HALF_ROAD * 2 - 1.4, 3.8).rotateX(-Math.PI / 2));
		for (const spot of placeSpots) {
			const at = (spot.sample - metres(20) + count) % count;
			const crossing = new THREE.Mesh(zebraGeo, zebraMat);
			crossing.position.set(points[at].x, 0.13, points[at].z);
			crossing.rotation.y = Math.atan2(tangents[at].x, tangents[at].z);
			crossing.receiveShadow = true;
			crossing.renderOrder = 1;
			scene.add(crossing);
		}
	}

	// ---- buildings: the mapped footprints, raised
	const footprints: Footprint[] = [];
	const buildingGrid = bucketGrid<Footprint>(24);
	const insideRing = (ring: Float32Array, x: number, z: number) => {
		let inside = false;
		for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
			if (
				ring[i + 1] > z !== ring[j + 1] > z &&
				x < ((ring[j] - ring[i]) * (z - ring[i + 1])) / (ring[j + 1] - ring[i + 1]) + ring[i]
			)
				inside = !inside;
		}
		return inside;
	};
	const insideBuilding = (x: number, z: number) => {
		for (const f of buildingGrid.at(x, z)) {
			if (f.gone || x < f.minX || x > f.maxX || z < f.minZ || z > f.maxZ) continue;
			if (insideRing(f.ring, x, z)) return true;
		}
		return false;
	};
	const windowLights: { material: THREE.MeshStandardMaterial; full: number }[] = [];
	{
		for (const b of city.buildings) {
			const ring = new Float32Array(b.length - 1);
			let minX = Infinity;
			let maxX = -Infinity;
			let minZ = Infinity;
			let maxZ = -Infinity;
			let blocked = false;
			for (let i = 1; i < b.length; i += 2) {
				const x = b[i] / 10;
				const z = b[i + 1] / 10;
				ring[i - 1] = x;
				ring[i] = z;
				minX = Math.min(minX, x);
				maxX = Math.max(maxX, x);
				minZ = Math.min(minZ, z);
				maxZ = Math.max(maxZ, z);
				// nothing stands on the lap itself
				if (toLap(x, z) < HALF_ROAD + 2.2) blocked = true;
			}
			if (blocked) continue;
			// and every hoarding gets a clear plot
			const cx = (minX + maxX) / 2;
			const cz = (minZ + maxZ) / 2;
			const reach = Math.hypot(maxX - minX, maxZ - minZ) / 2;
			if (cleared.some((c) => Math.hypot(c.x - cx, c.z - cz) < c.r + reach * 0.8)) continue;
			if (toLap(cx, cz) < HALF_ROAD + 1) continue;
			const f = { ring, height: b[0] / 10, minX, maxX, minZ, maxZ, gone: false };
			footprints.push(f);
			buildingGrid.add(f, minX - 3, minZ - 3, maxX + 3, maxZ + 3);
		}
		// a long wall can cross the lap without a corner near it: sweep the road
		for (let i = 0; i < count; i++) {
			for (const side of [-HALF_ROAD, 0, HALF_ROAD]) {
				const x = points[i].x + normals[i].x * side;
				const z = points[i].z + normals[i].z * side;
				for (const f of buildingGrid.at(x, z)) {
					if (!f.gone && insideRing(f.ring, x, z)) f.gone = true;
				}
			}
		}

		const faces = facadeTextures(random);
		for (const t of Object.values(faces)) sharp(t);
		const lit = { emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true };
		const wallMat = keep(
			new THREE.MeshStandardMaterial({
				...lit,
				map: faces.wall,
				emissiveMap: faces.wallLights,
				roughness: 0.9
			})
		);
		const streetMat = keep(
			new THREE.MeshStandardMaterial({
				...lit,
				map: faces.street,
				emissiveMap: faces.streetLights,
				roughness: 0.82
			})
		);
		windowLights.push({ material: wallMat, full: 2.1 }, { material: streetMat, full: 1.7 });
		// roofs, parapets and blank walls: plain paint over weathered screed
		const trimMat = keep(
			planar(
				new THREE.MeshStandardMaterial({
					vertexColors: true,
					map: sharp(roofTexture(random)),
					roughness: 0.95,
					side: THREE.DoubleSide
				}),
				1 / 9
			)
		);

		type Chunk = {
			position: number[];
			normal: number[];
			uv: number[];
			colour: number[];
			walls: number[];
			street: number[];
			trim: number[];
		};
		const chunks = new Map<string, Chunk>();
		const tint = new THREE.Color();
		const pale = new THREE.Color();
		const roofTint = new THREE.Color();
		const white = new THREE.Color(0xffffff);
		const GROUND = 3.5;
		const FLOOR = 3.2;
		for (const f of footprints) {
			if (f.gone) continue;
			const key = `${Math.floor((f.minX + f.maxX) / 400)}:${Math.floor((f.minZ + f.maxZ) / 400)}`;
			let c = chunks.get(key);
			if (!c) {
				c = { position: [], normal: [], uv: [], colour: [], walls: [], street: [], trim: [] };
				chunks.set(key, c);
			}
			const chunk = c;
			const n = f.ring.length / 2;
			const floors = Math.max(1, Math.round(f.height / FLOOR));
			const h = GROUND + (floors - 1) * FLOOR;
			f.height = h;
			const tower = h > 26;
			const lip = tower ? 1.5 : 0.95;
			// towers are glass and concrete; everything else is painted
			if (tower) tint.setHex(random() < 0.5 ? 0xa9c0d2 : 0xd5d5d0);
			else tint.setHex(WALLS[Math.floor(random() * WALLS.length)]);
			tint.offsetHSL(0, 0, (random() - 0.5) * 0.05);
			pale.copy(tint).lerp(white, 0.55);
			roofTint.setHex(
				tower ? 0x80878e : random() < 0.28 ? 0xb96a4e : random() < 0.5 ? 0xa59e95 : 0x8f9197
			);
			const cx = (f.minX + f.maxX) / 2;
			const cz = (f.minZ + f.maxZ) / 2;
			// shops face the main road; houses fill the lanes behind
			const shop =
				!tower && random() < (toLap(cx, cz) < 60 ? 0.78 : offRoad(cx, cz) < 5.5 ? 0.22 : 0.04);
			const shift = Math.floor(random() * 8);

			const panel = (
				into: number[],
				ax: number,
				az: number,
				bx: number,
				bz: number,
				y0: number,
				y1: number,
				u0: number,
				v0: number,
				u1: number,
				v1: number,
				nx: number,
				nz: number,
				colour: THREE.Color,
				foot = 1
			) => {
				const v = chunk.position.length / 3;
				chunk.position.push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y1, az);
				chunk.normal.push(nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz);
				chunk.uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
				// a wall is a little darker where it meets the ground
				for (const k of [foot, foot, 1, 1])
					chunk.colour.push(colour.r * k, colour.g * k, colour.b * k);
				into.push(v, v + 2, v + 1, v, v + 3, v + 2);
			};

			let along = Math.floor(random() * 8);
			for (let i = 0; i < n; i++) {
				const ax = f.ring[i * 2];
				const az = f.ring[i * 2 + 1];
				const bx = f.ring[((i + 1) % n) * 2];
				const bz = f.ring[((i + 1) % n) * 2 + 1];
				const len = Math.hypot(bx - ax, bz - az);
				if (len < 0.05) continue;
				const nx = (bz - az) / len;
				const nz = -(bx - ax) / len;
				// the parapet round the roof
				panel(chunk.trim, ax, az, bx, bz, h, h + lip, 0, 0, 0, 0, nx, nz, tint);
				if (len < 1.7) {
					panel(chunk.trim, ax, az, bx, bz, 0, h, 0, 0, 0, 0, nx, nz, tint, 0.8);
					continue;
				}
				const columns = Math.max(1, Math.round(len / 3.3));
				// the ground floor, a bay at a time: a shopfront, a door or a window
				for (let k = 0; k < columns; k++) {
					const t0 = k / columns;
					const t1 = (k + 1) / columns;
					const bay = shop ? Math.floor(random() * 6) : random() < 0.2 ? 6 : 7;
					panel(
						chunk.street,
						ax + (bx - ax) * t0,
						az + (bz - az) * t0,
						ax + (bx - ax) * t1,
						az + (bz - az) * t1,
						0,
						GROUND,
						bay / 8,
						0,
						(bay + 1) / 8,
						1,
						nx,
						nz,
						shop ? pale : tint,
						0.8
					);
				}
				if (floors > 1) {
					panel(
						chunk.walls,
						ax,
						az,
						bx,
						bz,
						GROUND,
						h,
						along / 8,
						shift / 8,
						(along + columns) / 8,
						(shift + floors - 1) / 8,
						nx,
						nz,
						tint
					);
				}
				along += columns;
			}

			const contour: THREE.Vector2[] = [];
			for (let i = 0; i < n; i++) contour.push(new THREE.Vector2(f.ring[i * 2], f.ring[i * 2 + 1]));
			const top = c.position.length / 3;
			for (const p of contour) {
				c.position.push(p.x, h, p.y);
				c.normal.push(0, 1, 0);
				c.uv.push(0, 0);
				c.colour.push(roofTint.r, roofTint.g, roofTint.b);
			}
			for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(contour, [])) {
				const up =
					(contour[b].y - contour[a].y) * (contour[d].x - contour[a].x) -
					(contour[b].x - contour[a].x) * (contour[d].y - contour[a].y);
				if (up > 0) c.trim.push(top + a, top + b, top + d);
				else c.trim.push(top + a, top + d, top + b);
			}
		}
		for (const c of chunks.values()) {
			const geometry = keep(new THREE.BufferGeometry());
			geometry.setAttribute('position', new THREE.Float32BufferAttribute(c.position, 3));
			geometry.setAttribute('normal', new THREE.Float32BufferAttribute(c.normal, 3));
			geometry.setAttribute('uv', new THREE.Float32BufferAttribute(c.uv, 2));
			geometry.setAttribute('color', new THREE.Float32BufferAttribute(c.colour, 3));
			geometry.setIndex([...c.walls, ...c.street, ...c.trim]);
			geometry.addGroup(0, c.walls.length, 0);
			geometry.addGroup(c.walls.length, c.street.length, 1);
			geometry.addGroup(c.walls.length + c.street.length, c.trim.length, 2);
			const mesh = new THREE.Mesh(geometry, [wallMat, streetMat, trimMat]);
			mesh.castShadow = true;
			mesh.receiveShadow = true;
			scene.add(mesh);
		}
	}

	// ---- rooftops: a stair head on the bigger roofs, and the water tanks
	// that sit on every house in the city
	{
		const heads: number[][] = [];
		const tanks: number[][] = [];
		for (const f of footprints) {
			if (f.gone) continue;
			const w = f.maxX - f.minX;
			const d = f.maxZ - f.minZ;
			if (w < 7 || d < 7 || f.height > 40) continue;
			const cx = f.minX + w * (0.35 + random() * 0.3);
			const cz = f.minZ + d * (0.35 + random() * 0.3);
			if (!insideRing(f.ring, cx, cz)) continue;
			if (random() < 0.55) heads.push([cx, f.height, cz, 2.6 + random() * 1.4, random() * Math.PI]);
			const tx = cx + (random() - 0.5) * 3.2;
			const tz = cz + (random() - 0.5) * 3.2;
			if (random() < 0.7 && insideRing(f.ring, tx, tz)) {
				tanks.push([tx, f.height + (random() < 0.4 ? 2.4 : 0), tz, random()]);
			}
		}
		const headMesh = new THREE.InstancedMesh(
			keep(new THREE.BoxGeometry(1, 2.4, 1).translate(0, 1.2, 0)),
			keep(new THREE.MeshStandardMaterial({ color: 0xd8d3c8, roughness: 0.95 })),
			heads.length
		);
		const tankMesh = new THREE.InstancedMesh(
			keep(new THREE.CylinderGeometry(0.62, 0.7, 1.5, 10).translate(0, 0.75, 0)),
			keep(new THREE.MeshStandardMaterial({ roughness: 0.6 })),
			tanks.length
		);
		const m = new THREE.Matrix4();
		const q = new THREE.Quaternion();
		const up = new THREE.Vector3(0, 1, 0);
		const tint = new THREE.Color();
		heads.forEach(([x, y, z, w, turn], i) => {
			q.setFromAxisAngle(up, turn);
			headMesh.setMatrixAt(i, m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(w, 1, w)));
		});
		tanks.forEach(([x, y, z, pick], i) => {
			tankMesh.setMatrixAt(i, m.makeTranslation(x, y, z));
			// black, mostly; now and then a yellow or a blue one
			tankMesh.setColorAt(
				i,
				tint.setHex(pick < 0.72 ? 0x1b1c1f : pick < 0.86 ? 0xe2b21c : 0x2f6fb5)
			);
		});
		for (const mesh of [headMesh, tankMesh]) {
			mesh.instanceMatrix.needsUpdate = true;
			if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
			mesh.castShadow = true;
			mesh.frustumCulled = false;
			scene.add(mesh);
			disposables.push(mesh);
		}
	}

	// ---- autos, parked half on the far footpath the way they wait for a fare
	{
		const parked: { x: number; z: number; turn: number }[] = [];
		for (let i = metres(60); i < count - metres(20); i += metres(44 + random() * 60)) {
			const stand = random() < 0.3 ? 3 : 1;
			for (let k = 0; k < stand; k++) {
				const at = (i + k * metres(3.6)) % count;
				if (mouth[1][at] || mouth[1][(at + 2) % count] || mouth[1][(at - 2 + count) % count])
					continue;
				const p = points[at];
				const n = normals[at];
				const t = tangents[at];
				const x = p.x - n.x * (HALF_ROAD + 1.2);
				const z = p.z - n.z * (HALF_ROAD + 1.2);
				if (insideBuilding(x, z)) continue;
				parked.push({ x, z, turn: Math.atan2(-t.x, -t.z) + (random() - 0.5) * 0.14 });
				open.push({ x, z, r: 2.6 });
			}
		}
		const autos = new THREE.InstancedMesh(
			keep(autoRickshaw()),
			keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.1 })),
			parked.length
		);
		const m = new THREE.Matrix4();
		const q = new THREE.Quaternion();
		const up = new THREE.Vector3(0, 1, 0);
		const one = new THREE.Vector3(1, 1, 1);
		parked.forEach((a, i) => {
			q.setFromAxisAngle(up, a.turn);
			autos.setMatrixAt(i, m.compose(new THREE.Vector3(a.x, WALK - 0.06, a.z), q, one));
		});
		autos.instanceMatrix.needsUpdate = true;
		autos.castShadow = autos.receiveShadow = true;
		autos.frustumCulled = false;
		scene.add(autos);
		disposables.push(autos);
	}

	// ---- trees: Koramangala's roads run under a canopy
	{
		type Tree = { x: number; z: number; size: number; colour: number; kind: number; near: boolean };
		const trees: Tree[] = [];
		const wanted = options.light ? 1300 : 2600;
		const boardSamples = [...boardSpots, ...placeSpots].map((s) => s.sample);
		// 0 is a wide rain tree, 1 a round street tree, 2 a tall narrow one
		const plant = (x: number, z: number, size: number, clear = 0.9, kind = -1) => {
			if (trees.length >= wanted) return;
			if (offRoad(x, z) < clear || insideBuilding(x, z)) return;
			if (open.some((c) => Math.hypot(c.x - x, c.z - z) < c.r)) return;
			const colour =
				random() < 0.09
					? BLOSSOM[Math.floor(random() * BLOSSOM.length)]
					: CANOPY[Math.floor(random() * CANOPY.length)];
			if (kind < 0) {
				const pick = random();
				kind = pick < 0.36 ? 0 : pick < 0.74 ? 1 : 2;
			}
			// only the trees beside the lap are close enough for their shadows to be seen
			trees.push({ x, z, size, colour, kind, near: toLap(x, z) < 60 });
		};
		// along the lap first: both kerbs, but never between the driver and a hoarding
		for (let i = 0; i < count; i += metres(15)) {
			const at = (i + Math.floor(random() * 3)) % count;
			const p = points[at];
			const n = normals[at];
			const hidden = boardSamples.some((b) => {
				const ahead = (b - at + count) % count;
				return ahead < metres(64) || ahead > count - metres(12);
			});
			if (!hidden) {
				plant(
					p.x + n.x * (HALF_ROAD + 2.6),
					p.z + n.z * (HALF_ROAD + 2.6),
					1 + random() * 0.35,
					0.4,
					1
				);
			}
			plant(
				p.x - n.x * (HALF_ROAD + 1.3),
				p.z - n.z * (HALF_ROAD + 1.3),
				0.8 + random() * 0.4,
				0.3,
				random() < 0.7 ? 1 : 2
			);
		}
		// parks are full of them
		for (const ring of lawns) {
			let minX = Infinity;
			let maxX = -Infinity;
			let minZ = Infinity;
			let maxZ = -Infinity;
			for (let i = 0; i < ring.length; i += 2) {
				minX = Math.min(minX, ring[i]);
				maxX = Math.max(maxX, ring[i]);
				minZ = Math.min(minZ, ring[i + 1]);
				maxZ = Math.max(maxZ, ring[i + 1]);
			}
			const tries = Math.min(90, Math.round(((maxX - minX) * (maxZ - minZ)) / 260));
			for (let k = 0; k < tries; k++) {
				const x = minX + random() * (maxX - minX);
				const z = minZ + random() * (maxZ - minZ);
				if (insideRing(ring, x, z)) plant(x, z, 0.8 + random() * 0.8, 2);
			}
		}
		for (let i = 0; i < city.trees.length; i += 2) {
			plant(city.trees[i] / 10, city.trees[i + 1] / 10, 1 + random() * 0.5);
		}
		// then every other street
		for (const s of streets) {
			let carried = random() * 14;
			for (let i = 2; i < s.line.length; i += 2) {
				const ax = s.line[i - 2];
				const az = s.line[i - 1];
				const dx = s.line[i] - ax;
				const dz = s.line[i + 1] - az;
				const len = Math.hypot(dx, dz);
				if (len < 0.5) continue;
				const every = s.rank === 2 ? 21 : 16;
				for (; carried < len; carried += every * (0.75 + random() * 0.5)) {
					const side = random() < 0.5 ? 1 : -1;
					const away = s.half + 1.4 + random() * 1.2;
					const x = ax + (dx / len) * carried + (dz / len) * side * away;
					const z = az + (dz / len) * carried - (dx / len) * side * away;
					// keep the lap's hoardings in view
					if (toLap(x, z) < HALF_ROAD + 9) continue;
					plant(x, z, 0.75 + random() * 0.6, 0.9, random() < 0.62 ? 1 : 2);
				}
				carried -= len;
			}
		}

		// and the gaps the map leaves (compounds, campuses, empty plots) grow over
		for (let k = 0; k < 5200 && trees.length < wanted; k++) {
			const x = minX - 160 + random() * (maxX - minX + 320);
			const z = minZ - 160 + random() * (maxZ - minZ + 320);
			if (toLap(x, z) < HALF_ROAD + 9) continue;
			plant(x, z, 0.8 + random() * 0.9, 2.2);
		}

		// leaves are sprays on clear film; multisampling keeps their edges soft
		const leafMat = keep(
			foliage(
				new THREE.MeshLambertMaterial({
					map: sharp(leafTexture(random)),
					alphaTest: 0.4,
					alphaToCoverage: true,
					side: THREE.DoubleSide,
					vertexColors: true
				})
			)
		);
		const barkMat = keep(new THREE.MeshLambertMaterial({ color: 0x6a5140 }));
		const m = new THREE.Matrix4();
		const q = new THREE.Quaternion();
		const up = new THREE.Vector3(0, 1, 0);
		const tint = new THREE.Color();
		const kinds = treeKinds(random, options.light ? 0.62 : 1);
		for (const [k, near] of [0, 1, 2].flatMap((k) => [[k, true] as const, [k, false] as const])) {
			const kind = kinds[k];
			const mine = trees.filter((t) => t.kind === k && t.near === near);
			if (!mine.length) continue;
			const trunks = new THREE.InstancedMesh(keep(kind.trunk), barkMat, mine.length);
			const crowns = new THREE.InstancedMesh(keep(kind.canopy), leafMat, mine.length);
			mine.forEach((t, i) => {
				q.setFromAxisAngle(up, random() * Math.PI * 2);
				m.compose(
					new THREE.Vector3(t.x, 0, t.z),
					q,
					new THREE.Vector3(t.size, t.size * (0.9 + random() * 0.3), t.size)
				);
				trunks.setMatrixAt(i, m);
				crowns.setMatrixAt(i, m);
				crowns.setColorAt(
					i,
					tint.setHex(t.colour).offsetHSL((random() - 0.5) * 0.03, 0, (random() - 0.5) * 0.08)
				);
			});
			trunks.instanceMatrix.needsUpdate = true;
			crowns.instanceMatrix.needsUpdate = true;
			if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
			crowns.castShadow = trunks.castShadow = near;
			crowns.receiveShadow = true;
			// instances are spread over the whole city; never cull them as one box
			crowns.frustumCulled = trunks.frustumCulled = false;
			scene.add(trunks, crowns);
			disposables.push(trunks, crowns);
		}

		// scrub on the open ground beside the road, bougainvillea among it
		{
			const scrub: { x: number; z: number; size: number; colour: number }[] = [];
			for (let i = 0; i < count; i += metres(options.light ? 5 : 2.6)) {
				const p = points[i];
				const n = normals[i];
				for (const side of [1, -1]) {
					const away = HALF_ROAD + 3.8 + random() ** 1.6 * 34;
					const x = p.x + n.x * side * away + (random() - 0.5) * 3;
					const z = p.z + n.z * side * away + (random() - 0.5) * 3;
					if (offRoad(x, z) < 1 || insideBuilding(x, z)) continue;
					if (open.some((c) => Math.hypot(c.x - x, c.z - z) < c.r - 4)) continue;
					const pick = random();
					scrub.push({
						x,
						z,
						size: 0.7 + random() * 1.1,
						colour:
							pick < 0.1
								? 0xe0389a
								: pick < 0.16
									? 0xf6c832
									: CANOPY[Math.floor(random() * CANOPY.length)]
					});
				}
			}
			const bushes = new THREE.InstancedMesh(keep(bush(random)), leafMat, scrub.length);
			scrub.forEach((b, i) => {
				q.setFromAxisAngle(up, random() * Math.PI * 2);
				bushes.setMatrixAt(
					i,
					m.compose(
						new THREE.Vector3(b.x, 0, b.z),
						q,
						new THREE.Vector3(b.size, b.size * (0.8 + random() * 0.5), b.size)
					)
				);
				bushes.setColorAt(i, tint.setHex(b.colour).offsetHSL(0, 0, (random() - 0.5) * 0.1));
			});
			bushes.instanceMatrix.needsUpdate = true;
			if (bushes.instanceColor) bushes.instanceColor.needsUpdate = true;
			bushes.receiveShadow = true;
			bushes.frustumCulled = false;
			scene.add(bushes);
			disposables.push(bushes);
		}

		// coconut palms, taller than everything round them
		const palms: { x: number; z: number; size: number }[] = [];
		const stand = (x: number, z: number) => {
			if (offRoad(x, z) < 1.2 || insideBuilding(x, z)) return;
			if (open.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + 2)) return;
			if (trees.some((t) => Math.abs(t.x - x) < 3 && Math.abs(t.z - z) < 3)) return;
			palms.push({ x, z, size: 0.8 + random() * 0.45 });
		};
		for (let i = 0; i < count; i += metres(38 + random() * 30)) {
			const p = points[i];
			const n = normals[i];
			const away = (random() < 0.5 ? 1 : -1) * (HALF_ROAD + 5 + random() * 7);
			stand(p.x + n.x * away, p.z + n.z * away);
		}
		for (let k = 0; k < 900 && palms.length < (options.light ? 110 : 220); k++) {
			const x = minX - 120 + random() * (maxX - minX + 240);
			const z = minZ - 120 + random() * (maxZ - minZ + 240);
			if (toLap(x, z) < HALF_ROAD + 4) continue;
			stand(x, z);
		}
		const tree = palm(random);
		const stems = new THREE.InstancedMesh(
			keep(tree.stem),
			keep(new THREE.MeshLambertMaterial({ color: 0x9a8670 })),
			palms.length
		);
		const fronds = new THREE.InstancedMesh(
			keep(tree.crown),
			keep(
				foliage(
					new THREE.MeshLambertMaterial({
						map: sharp(frondTexture()),
						color: 0x6fae48,
						alphaTest: 0.4,
						alphaToCoverage: true,
						side: THREE.DoubleSide
					}),
					1.6
				)
			),
			palms.length
		);
		palms.forEach((t, i) => {
			q.setFromAxisAngle(up, random() * Math.PI * 2);
			m.compose(new THREE.Vector3(t.x, 0, t.z), q, new THREE.Vector3(t.size, t.size, t.size));
			stems.setMatrixAt(i, m);
			fronds.setMatrixAt(i, m);
		});
		for (const mesh of [stems, fronds]) {
			mesh.instanceMatrix.needsUpdate = true;
			mesh.frustumCulled = false;
			scene.add(mesh);
			disposables.push(mesh);
		}
	}

	// ---- street lamps down the kerb of the lap
	const lampPool = keep(
		new THREE.MeshBasicMaterial({
			map: glow,
			color: 0xffb060,
			transparent: true,
			opacity: 0.4,
			depthWrite: false,
			blending: THREE.AdditiveBlending,
			...onTheRoad
		})
	);
	nightGlows.push({ material: lampPool, full: 0.4 });
	// the lens itself: grey by day, far brighter than white by night, so it blooms
	const lampLens = keep(new THREE.MeshBasicMaterial({ color: 0xffffff }));
	const lampEvery = metres(34);
	const lampCount = Math.floor(count / lampEvery);
	const lamp = lampPost();
	const poles = new THREE.InstancedMesh(
		keep(lamp.post),
		keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.45 })),
		lampCount
	);
	{
		const lenses = new THREE.InstancedMesh(keep(lamp.lens), lampLens, lampCount);
		// the pool of sodium light each lamp drops on the road
		const pools = new THREE.InstancedMesh(
			keep(new THREE.PlaneGeometry(20, 20).rotateX(-Math.PI / 2)),
			lampPool,
			lampCount
		);
		const matrix = new THREE.Matrix4();
		const q = new THREE.Quaternion();
		const up = new THREE.Vector3(0, 1, 0);
		const one = new THREE.Vector3(1, 1, 1);
		const stand = HALF_ROAD + 0.9;
		for (let i = 0; i < lampCount; i++) {
			let at = (i * lampEvery + Math.round(lampEvery / 2)) % count;
			// a lamp never stands in front of a hoarding: it moves up the road instead
			for (const spot of boardSpots) {
				const off = Math.abs(at - spot.sample);
				if (Math.min(off, count - off) < metres(14)) at = (spot.sample + metres(16)) % count;
			}
			const p = points[at];
			const n = normals[at];
			// the arm reaches out over the road
			q.setFromAxisAngle(up, Math.atan2(n.z, -n.x));
			matrix.compose(new THREE.Vector3(p.x + n.x * stand, 0.1, p.z + n.z * stand), q, one);
			poles.setMatrixAt(i, matrix);
			lenses.setMatrixAt(i, matrix);
			const under = stand - lamp.at.x;
			matrix.makeTranslation(p.x + n.x * under, 0.16, p.z + n.z * under);
			pools.setMatrixAt(i, matrix);
		}
		poles.castShadow = true;
		pools.renderOrder = 1;
		for (const mesh of [poles, lenses, pools]) {
			mesh.instanceMatrix.needsUpdate = true;
			mesh.frustumCulled = false;
			scene.add(mesh);
		}
		disposables.push(lenses, pools);
	}

	// ---- hoardings: each cover on a unipole, the way they stand over Bengaluru
	const size = 7.4;
	const legHeight = 3.6;
	const frameGeo = keep(new THREE.BoxGeometry(size + 0.4, size + 0.4, 0.26));
	const frameMat = keep(
		new THREE.MeshStandardMaterial({ color: 0x1b1d23, roughness: 0.5, metalness: 0.4 })
	);
	const legGeo = keep(new THREE.CylinderGeometry(0.2, 0.26, legHeight + 0.4, 10));
	const faceGeo = keep(new THREE.PlaneGeometry(size, size));
	const poolGeo = keep(new THREE.PlaneGeometry(size * 2.6, size * 2.2));

	type Board = {
		group: THREE.Group;
		face: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
		pool: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
		x: number;
		z: number;
		sharp: boolean;
		/** Its cover has loaded. */
		ready: boolean;
	};

	const boards: Board[] = tracks.map((track, i) => {
		const spot = boardSpots[i];
		const group = new THREE.Group();

		const frame = new THREE.Mesh(frameGeo, frameMat);
		frame.position.set(0, legHeight + size / 2, -0.15);
		frame.castShadow = true;
		group.add(frame);
		const leg = new THREE.Mesh(legGeo, frameMat);
		leg.position.set(0, (legHeight + 0.4) / 2 - 0.2, -0.3);
		leg.castShadow = true;
		group.add(leg);

		const face = new THREE.Mesh(
			faceGeo,
			keep(new THREE.MeshBasicMaterial({ color: 0x1b1d23, toneMapped: false }))
		);
		face.position.set(0, legHeight + size / 2, 0);
		group.add(face);

		const pool = new THREE.Mesh(
			poolGeo,
			keep(
				new THREE.MeshBasicMaterial({
					map: glow,
					color: 0x334466,
					transparent: true,
					opacity: 0.3,
					depthWrite: false,
					blending: THREE.AdditiveBlending,
					fog: false
				})
			)
		);
		pool.position.set(0, legHeight + size / 2, -0.4);
		group.add(pool);

		group.position.set(spot.x, 0, spot.z);
		group.rotation.y = spot.facing;
		scene.add(group);
		const board: Board = { group, face, pool, x: spot.x, z: spot.z, sharp: false, ready: false };
		loader.load(`${track.cover}-320.webp`, (texture) => {
			texture.colorSpace = THREE.SRGBColorSpace;
			keep(texture);
			face.material.map = texture;
			face.material.color.set(0xffffff);
			face.material.needsUpdate = true;
			pool.material.color.copy(averageColour(texture.image as CanvasImageSource));
			board.ready = true;
		});
		return board;
	});

	function sharpen(index: number) {
		for (const i of [index - 1, index, index + 1]) {
			const b = boards[i];
			if (!b || b.sharp) continue;
			b.sharp = true;
			loader.load(`${tracks[i].cover}-900.webp`, (texture) => {
				texture.colorSpace = THREE.SRGBColorSpace;
				texture.anisotropy = sharpest;
				keep(texture);
				b.face.material.map = texture;
				b.face.material.needsUpdate = true;
			});
		}
	}

	// ---- signs: a gantry where each year begins, and one for each place
	const beamMat = keep(
		new THREE.MeshStandardMaterial({ color: 0x5a5e68, roughness: 0.5, metalness: 0.5 })
	);
	const postGeo = keep(new THREE.BoxGeometry(0.26, 7.8, 0.26));
	const beamGeo = keep(new THREE.BoxGeometry(HALF_ROAD * 2 + 2.6, 0.26, 0.26));
	const signGeo = keep(new THREE.PlaneGeometry(6.4, 2.4));

	function gantry(sample: number, big: string, small: string) {
		const g = new THREE.Group();
		for (const x of [-HALF_ROAD - 1.2, HALF_ROAD + 1.2]) {
			const post = new THREE.Mesh(postGeo, beamMat);
			post.position.set(x, 3.9, 0);
			g.add(post);
		}
		const beam = new THREE.Mesh(beamGeo, beamMat);
		beam.position.set(0, 7.7, 0);
		g.add(beam);
		const texture = keep(signTexture(big, small));
		texture.anisotropy = sharpest;
		const sign = new THREE.Mesh(
			signGeo,
			keep(new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }))
		);
		sign.position.set(0, 6.9, 0.16);
		g.add(sign);
		const p = points[sample];
		const t = tangents[sample];
		g.position.set(p.x, 0, p.z);
		g.rotation.y = Math.atan2(-t.x, -t.z);
		scene.add(g);
	}

	const buildSigns = () => {
		const back = metres(30);
		for (const year of [...new Set(tracks.map((t) => t.year))]) {
			const first = tracks.findIndex((t) => t.year === year);
			const n = tracks.filter((t) => t.year === year).length;
			gantry(
				(boardSpots[first].sample - back + count) % count,
				String(year),
				`${n} single${n === 1 ? '' : 's'}`
			);
		}
		places.forEach((place, i) => {
			gantry((placeSpots[i].sample - back + count) % count, place.name, place.line);
		});
	};

	// ---- the places
	type Spot = { id: string; x: number; z: number };
	const spots: Spot[] = [];
	let distance: number | null = null;
	let stoneCanvas: HTMLCanvasElement | null = null;
	let stoneTexture: THREE.CanvasTexture | null = null;
	const paintStone = () => {
		if (!stoneCanvas || !stoneTexture) return;
		paintMilestone(stoneCanvas.getContext('2d')!, distance);
		stoneTexture.needsUpdate = true;
	};

	places.forEach((place, i) => {
		const spot = placeSpots[i];
		const group = new THREE.Group();
		group.position.set(spot.x, 0, spot.z);
		group.rotation.y = spot.facing;
		spots.push({ id: place.id, x: spot.x, z: spot.z });

		if (place.id === 'contact') {
			// A milestone the size of a house.
			const stone = new THREE.Mesh(
				keep(new THREE.BoxGeometry(6.4, 8, 1.6)),
				keep(new THREE.MeshStandardMaterial({ color: 0xe9e9e2, roughness: 0.8 }))
			);
			stone.position.y = 4;
			stone.castShadow = true;
			group.add(stone);
			stoneCanvas = document.createElement('canvas');
			stoneCanvas.width = 512;
			stoneCanvas.height = 640;
			stoneTexture = keep(new THREE.CanvasTexture(stoneCanvas));
			stoneTexture.colorSpace = THREE.SRGBColorSpace;
			stoneTexture.anisotropy = sharpest;
			const front = new THREE.Mesh(
				keep(new THREE.PlaneGeometry(6.4, 8)),
				keep(new THREE.MeshBasicMaterial({ map: stoneTexture, toneMapped: false }))
			);
			front.position.set(0, 4, 0.82);
			group.add(front);
		} else {
			// A screen on legs: wide for the drive-in, tall for the portrait.
			const wide = place.id === 'drive-in';
			const w = wide ? 17 : 8;
			const h = wide ? 9.6 : 10.6;
			const lift = wide ? 3 : 1.6;
			const back = new THREE.Mesh(keep(new THREE.BoxGeometry(w + 0.6, h + 0.6, 0.4)), frameMat);
			back.position.set(0, lift + h / 2, -0.24);
			back.castShadow = true;
			group.add(back);
			for (const x of [-w * 0.36, w * 0.36]) {
				const leg = new THREE.Mesh(keep(new THREE.BoxGeometry(0.4, lift + 0.4, 0.4)), frameMat);
				leg.position.set(x, lift / 2, -0.24);
				group.add(leg);
			}
			const screen = new THREE.Mesh(
				keep(new THREE.PlaneGeometry(w, h)),
				keep(new THREE.MeshBasicMaterial({ color: 0x20232b, toneMapped: false }))
			);
			screen.position.set(0, lift + h / 2, 0);
			group.add(screen);
			const halo = new THREE.Mesh(
				keep(new THREE.PlaneGeometry(w * 2.4, h * 2.2)),
				keep(
					new THREE.MeshBasicMaterial({
						map: glow,
						color: wide ? 0x6f8cff : 0xff5a3a,
						transparent: true,
						opacity: 0.4,
						depthWrite: false,
						blending: THREE.AdditiveBlending,
						fog: false
					})
				)
			);
			halo.position.set(0, lift + h / 2, -0.6);
			group.add(halo);
			nightGlows.push({ material: halo.material, full: 0.4 });
			if (place.image) {
				loader.load(place.image, (texture) => {
					texture.colorSpace = THREE.SRGBColorSpace;
					texture.anisotropy = sharpest;
					keep(texture);
					// crop the picture to the screen instead of stretching it
					const image = texture.image as { width: number; height: number };
					const ratio = image.width / image.height / (w / h);
					if (ratio > 1) {
						texture.repeat.set(1 / ratio, 1);
						texture.offset.set((1 - 1 / ratio) / 2, 0);
					} else {
						texture.repeat.set(1, ratio);
						texture.offset.set(0, 1 - ratio);
					}
					screen.material.map = texture;
					screen.material.color.set(0xffffff);
					screen.material.needsUpdate = true;
				});
			}
		}
		scene.add(group);
	});

	const paintSigns = () => {
		buildSigns();
		paintStone();
	};
	if (document.fonts?.load) {
		document.fonts.load('800 190px Overpass').then(paintSigns, paintSigns);
	} else {
		paintSigns();
	}

	// ---- sky: a dome that turns from evening to night, with stars, a moon,
	// a far skyline and clouds. All of it travels with the camera.
	const sky = new THREE.Group();
	scene.add(sky);
	const dome = skyDome();
	keep(dome.material);
	dome.uniforms.uSun.value.copy(sunFrom);
	const starsMat = keep(
		new THREE.PointsMaterial({
			size: 1.7,
			sizeAttenuation: false,
			fog: false,
			transparent: true,
			depthWrite: false,
			blending: THREE.AdditiveBlending
		})
	);
	starsMat.color.setRGB(1.7, 1.85, 2.3);
	const moonMat = keep(new THREE.MeshBasicMaterial({ fog: false, transparent: true }));
	moonMat.color.setRGB(1.9, 1.85, 1.65);
	const skylineMat = keep(
		new THREE.MeshBasicMaterial({
			map: keep(skylineTexture()),
			transparent: true,
			side: THREE.BackSide,
			fog: false,
			opacity: 0.9
		})
	);
	const cloudMat = keep(new THREE.MeshLambertMaterial({ fog: false, transparent: true }));
	{
		const shell = new THREE.Mesh(keep(new THREE.SphereGeometry(2300, 32, 20)), dome.material);
		shell.renderOrder = -3;
		shell.frustumCulled = false;
		sky.add(shell);

		const stars = new Float32Array(1600 * 3);
		for (let i = 0; i < 1600; i++) {
			const a = random() * Math.PI * 2;
			const r = 620 + random() * 160;
			stars.set([Math.cos(a) * r, 60 + random() * 640, Math.sin(a) * r], i * 3);
		}
		const geometry = keep(new THREE.BufferGeometry());
		geometry.setAttribute('position', new THREE.BufferAttribute(stars, 3));
		const points = new THREE.Points(geometry, starsMat);
		points.renderOrder = -2;
		sky.add(points);

		// the moon hangs where the light comes from, so the shadows agree with it
		const moon = new THREE.Mesh(keep(new THREE.CircleGeometry(34, 48)), moonMat);
		moon.position.copy(sunFrom).multiplyScalar(1500);
		moon.lookAt(0, 0, 0);
		moon.renderOrder = -2;
		sky.add(moon);
		const haze = new THREE.Mesh(
			keep(new THREE.PlaneGeometry(420, 420)),
			keep(
				new THREE.MeshBasicMaterial({
					map: glow,
					color: 0x6f86c9,
					transparent: true,
					opacity: 0.5,
					depthWrite: false,
					blending: THREE.AdditiveBlending,
					fog: false
				})
			)
		);
		haze.position.copy(sunFrom).multiplyScalar(1490);
		haze.lookAt(0, 0, 0);
		haze.renderOrder = -2;
		sky.add(haze);
		nightGlows.push({ material: haze.material, full: 0.5 });

		(skylineMat.map as THREE.Texture).repeat.set(3, 1);
		const far = new THREE.Mesh(
			keep(new THREE.CylinderGeometry(820, 820, 100, 64, 1, true)),
			skylineMat
		);
		far.position.y = 44;
		sky.add(far);

		const puffs = [0, 1, 2, 3].map(() => keep(cloud(random)));
		for (let i = 0; i < 16; i++) {
			const puff = new THREE.Mesh(puffs[i % puffs.length], cloudMat);
			const a = random() * Math.PI * 2;
			const r = 950 + random() * 800;
			puff.position.set(Math.cos(a) * r, 330 + random() * 300, Math.sin(a) * r);
			const size = 46 + random() * 64;
			puff.scale.set(size, size * 0.72, size);
			puff.rotation.y = a + Math.PI / 2 + (random() - 0.5) * 0.6;
			sky.add(puff);
		}
	}

	// ---- the car (see models.ts)
	const ride = createCar(keep, env);
	const car = ride.group;
	shiny.push(
		{ material: ride.paint, day: 1, night: 0.5 },
		{ material: ride.glass, day: 1.4, night: 0.7 }
	);
	const headBeam = keep(
		new THREE.MeshBasicMaterial({
			map: glow,
			color: 0xffe7b0,
			transparent: true,
			opacity: 0.62,
			depthWrite: false,
			blending: THREE.AdditiveBlending,
			...onTheRoad
		})
	);
	const rearBeam = keep(
		new THREE.MeshBasicMaterial({
			map: glow,
			color: 0xff2a1f,
			transparent: true,
			opacity: 0.22,
			depthWrite: false,
			blending: THREE.AdditiveBlending,
			...onTheRoad
		})
	);
	{
		// the pool of light the headlamps throw on the road
		const beam = new THREE.Mesh(keep(new THREE.PlaneGeometry(11, 30)), headBeam);
		beam.rotation.x = -Math.PI / 2;
		beam.position.set(0, 0.07, 15);
		beam.renderOrder = 2;
		car.add(beam);
		const rearGlow = new THREE.Mesh(keep(new THREE.PlaneGeometry(3.6, 2.6)), rearBeam);
		rearGlow.rotation.x = -Math.PI / 2;
		rearGlow.position.set(0, 0.06, -2.9);
		rearGlow.renderOrder = 2;
		car.add(rearGlow);
		scene.add(car);
	}

	// ---- day and night
	let dayness = options.day ? 1 : 0;
	let wantDay = dayness;
	const blend = new THREE.Color();
	const other = new THREE.Color();
	const mix = (a: number, b: number) => blend.setHex(a).lerp(other.setHex(b), dayness);
	function applyMood() {
		const n = MOOD.night;
		const d = MOOD.day;
		const t = dayness;
		const dark = 1 - t;
		const between = (a: number, b: number) => a + (b - a) * t;
		fog.color.copy(mix(n.fog, d.fog));
		renderer.setClearColor(fog.color);
		fog.density = between(n.fogDensity, d.fogDensity);
		hemi.color.copy(mix(n.hemiSky, d.hemiSky));
		hemi.groundColor.copy(mix(n.hemiGround, d.hemiGround));
		hemi.intensity = between(n.hemi, d.hemi);
		sun.color.copy(mix(n.sun, d.sun));
		sun.intensity = between(n.sunPower, d.sunPower);
		finish.bloom.strength = between(n.bloom, d.bloom);
		finish.bloom.threshold = between(n.bloomFrom, d.bloomFrom);
		finish.shade.copy(mix(n.shade, d.shade));
		dome.uniforms.uDay.value = t;
		for (const w of windowLights) w.material.emissiveIntensity = w.full * dark;
		for (const s of shiny) s.material.envMapIntensity = between(s.night, s.day);
		// anything brighter than white blooms: lamps and headlamps do, after dark
		lampLens.color.setRGB(0.72 + 4.2 * dark, 0.72 + 2.5 * dark, 0.7 + 0.8 * dark);
		ride.headlamps.color.setRGB(1 + 3 * dark, 1 + 2.8 * dark, 0.95 + 2.2 * dark);
		headBeam.opacity = 0.62 * dark;
		rearBeam.opacity = 0.22 * dark;
		starsMat.opacity = dark;
		moonMat.opacity = dark;
		skylineMat.opacity = 0.9 * dark;
		cloudMat.opacity = 0.35 + 0.65 * t;
		for (const g of nightGlows) g.material.opacity = g.full * dark;
	}
	applyMood();

	// ---- driving
	const input = { throttle: 0, steer: 0, brake: false };
	const state = { x: 0, z: 0, heading: 0, speed: 0, sample: 0, away: 0 };
	let autopilot = false;
	let level = 0;
	let near = -1;
	let place: string | null = null;
	let portrait = false;
	let running = true;
	let raf = 0;
	let last = performance.now();
	const eye = new THREE.Vector3();
	const look = new THREE.Vector3();
	const aim = new THREE.Vector3();
	const lightRight = new THREE.Vector3(0, 1, 0).cross(sunFrom).normalize();
	const lightUp = new THREE.Vector3().crossVectors(sunFrom, lightRight);
	let settled = false;

	const edge = 230; // how far past the lap the city lets you go

	function placeCar(sample: number) {
		const s = ((sample % count) + count) % count;
		state.x = points[s].x + normals[s].x * LANE;
		state.z = points[s].z + normals[s].z * LANE;
		state.heading = Math.atan2(tangents[s].x, tangents[s].z);
		state.speed = 0;
		state.sample = s;
		settled = false;
	}
	placeCar(boardSpots[0].sample - metres(96));

	// If the machine cannot keep up, the picture gets a little softer instead
	// of the drive getting slower.
	let quality = 1;
	const tempo = { frames: 0, time: 0 };
	function watchPace(dt: number) {
		tempo.frames++;
		tempo.time += dt;
		if (tempo.frames < 80) return;
		const slow = tempo.time / tempo.frames > 1 / 41;
		tempo.frames = 0;
		tempo.time = 0;
		if (slow && quality > 0.56) {
			quality *= 0.82;
			layout();
		}
	}

	function layout() {
		const w = canvas.clientWidth || 1;
		const h = canvas.clientHeight || 1;
		// as sharp as the screen, up to a budget of about four million pixels
		const ratio =
			Math.min(
				window.devicePixelRatio || 1,
				2,
				Math.sqrt((options.light ? 2.4e6 : 4e6) / (w * h))
			) * quality;
		renderer.setPixelRatio(ratio);
		renderer.setSize(w, h, false);
		finish.setSize(w, h, ratio);
		camera.aspect = w / h;
		portrait = w / h < 0.9;
		camera.fov = portrait ? 72 : 50;
		camera.updateProjectionMatrix();
	}

	function nearestSample() {
		let best = state.sample;
		let bestD = Infinity;
		for (let i = 0; i < count; i++) {
			const dx = points[i].x - state.x;
			const dz = points[i].z - state.z;
			const d = dx * dx + dz * dz;
			if (d < bestD) {
				bestD = d;
				best = i;
			}
		}
		state.sample = best;
		state.away = Math.sqrt(bestD);
	}

	// Buildings are solid: a car that touches a wall is put back outside it.
	function collide() {
		const reach = 1.5;
		for (const f of buildingGrid.at(state.x, state.z)) {
			if (
				f.gone ||
				state.x < f.minX - reach ||
				state.x > f.maxX + reach ||
				state.z < f.minZ - reach ||
				state.z > f.maxZ + reach
			)
				continue;
			let bestD = Infinity;
			let bx = 0;
			let bz = 0;
			const ring = f.ring;
			for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
				const dx = ring[i] - ring[j];
				const dz = ring[i + 1] - ring[j + 1];
				const t = Math.max(
					0,
					Math.min(
						1,
						((state.x - ring[j]) * dx + (state.z - ring[j + 1]) * dz) / (dx * dx + dz * dz || 1)
					)
				);
				const px = ring[j] + dx * t;
				const pz = ring[j + 1] + dz * t;
				const d = Math.hypot(state.x - px, state.z - pz);
				if (d < bestD) {
					bestD = d;
					bx = px;
					bz = pz;
				}
			}
			const inside = insideRing(ring, state.x, state.z);
			if (!inside && bestD >= reach) continue;
			let ox = state.x - bx;
			let oz = state.z - bz;
			const len = Math.hypot(ox, oz) || 1;
			ox /= len;
			oz /= len;
			if (inside) {
				ox = -ox;
				oz = -oz;
			}
			state.x = bx + ox * reach;
			state.z = bz + oz * reach;
			state.speed *= inside ? 0.3 : 0.9;
		}
	}

	const lean = { roll: 0, pitch: 0 };
	function drive(dt: number) {
		const before = state.speed;
		nearestSample();
		const rough = offRoad(state.x, state.z) > 0.7;
		let throttle = input.throttle;
		let steer = input.steer;
		let brake = input.brake;

		if (autopilot) {
			// Aim at a point up the road, in the left lane, and ease off for bends.
			const reach = metres(Math.max(13, Math.abs(state.speed) * 0.85));
			const ahead = (state.sample + reach) % count;
			const tx = points[ahead].x + normals[ahead].x * LANE;
			const tz = points[ahead].z + normals[ahead].z * LANE;
			const want = Math.atan2(tx - state.x, tz - state.z);
			steer = THREE.MathUtils.clamp(wrapAngle(want - state.heading) * 2.6, -1, 1);
			let allowed = cruise;
			for (let k = 0; k < metres(46); k += 2) {
				allowed = Math.min(allowed, limit[(state.sample + k) % count]);
			}
			// the chauffeur is smooth: no pedals, just the speed the road allows
			state.speed += THREE.MathUtils.clamp(allowed - state.speed, -10 * dt, 7 * dt);
			throttle = 0;
			brake = false;
		} else if (brake) {
			state.speed -= Math.sign(state.speed) * Math.min(Math.abs(state.speed), 30 * dt);
		} else if (throttle > 0) {
			state.speed += (state.speed < 0 ? 30 : 17) * throttle * dt;
		} else if (throttle < 0) {
			state.speed += (state.speed > 0.5 ? 28 : 8) * throttle * dt;
		} else {
			state.speed -= Math.sign(state.speed) * Math.min(Math.abs(state.speed), 2.6 * dt);
		}
		if (!autopilot) state.speed -= state.speed * 0.42 * dt;
		// the limiter: flat out, the stops are seven seconds apart
		const top = rough ? Math.min(11, cruise) : cruise;
		if (state.speed > top) state.speed = Math.max(top, state.speed - 24 * dt);
		if (state.speed < -7) state.speed = -7;

		const grip = THREE.MathUtils.clamp(Math.abs(state.speed) / 6, 0, 1);
		const ease = 1 - 0.42 * THREE.MathUtils.clamp(Math.abs(state.speed) / 25, 0, 1);
		state.heading += steer * 1.75 * grip * ease * Math.sign(state.speed || 1) * dt;
		state.x += Math.sin(state.heading) * state.speed * dt;
		state.z += Math.cos(state.heading) * state.speed * dt;

		collide();
		// and the map has an edge
		if (
			state.x < minX - edge ||
			state.x > maxX + edge ||
			state.z < minZ - edge ||
			state.z > maxZ + edge
		) {
			state.x = THREE.MathUtils.clamp(state.x, minX - edge, maxX + edge);
			state.z = THREE.MathUtils.clamp(state.z, minZ - edge, maxZ + edge);
			state.speed *= 0.5;
		}

		car.position.set(state.x, 0.1, state.z);
		car.rotation.set(0, state.heading, 0);
		// the body rides on springs: it leans out of a corner, dips when it
		// slows and sits back when it pulls away
		const surge = (state.speed - before) / Math.max(dt, 0.001);
		const settle = Math.min(1, dt * 6);
		lean.roll +=
			(-steer * grip * Math.min(1, Math.abs(state.speed) / 14) * 0.06 - lean.roll) * settle;
		lean.pitch += (THREE.MathUtils.clamp(-surge * 0.0045, -0.03, 0.045) - lean.pitch) * settle;
		ride.body.rotation.set(lean.pitch, 0, lean.roll);
		for (const w of ride.wheels) w.rotation.x += (state.speed * dt) / ride.wheelRadius;
		for (const pivot of ride.steering) {
			pivot.rotation.y += (steer * 0.44 - pivot.rotation.y) * Math.min(1, dt * 10);
		}
		const braking = brake || (throttle < 0 && state.speed > 0.5) || surge < -4;
		const dark = 1 - dayness;
		if (braking) ride.brake.color.setRGB(5.5, 0.5, 0.3);
		else ride.brake.color.setRGB(0.9 + 1.5 * dark, 0.06 + 0.05 * dark, 0.04);
	}

	function frame(now: number) {
		raf = requestAnimationFrame(frame);
		const dt = Math.min(0.05, (now - last) / 1000);
		last = now;
		if (!running) return;

		if (dayness !== wantDay) {
			const move = options.reducedMotion ? 1 : dt / 0.9;
			dayness =
				wantDay > dayness ? Math.min(wantDay, dayness + move) : Math.max(wantDay, dayness - move);
			applyMood();
		}

		drive(dt);
		watchPace(dt);

		// which billboard, and which place, is the car beside?
		let best = -1;
		let bestD = 34 * 34;
		boards.forEach((b, i) => {
			const d = (b.x - state.x) ** 2 + (b.z - state.z) ** 2;
			if (d < bestD) {
				bestD = d;
				best = i;
			}
		});
		if (best >= 0 && best !== near) {
			near = best;
			sharpen(best);
			options.onNear(best);
		}
		let here: string | null = null;
		for (const s of spots) {
			if ((s.x - state.x) ** 2 + (s.z - state.z) ** 2 < 36 * 36) here = s.id;
		}
		if (here !== place) {
			place = here;
			options.onPlace(here);
		}

		// chase camera: high enough to see the street, and it widens with speed
		const fx = Math.sin(state.heading);
		const fz = Math.cos(state.heading);
		const pace = Math.min(1, Math.abs(state.speed) / cruise);
		const back = portrait ? 12 : 8.8;
		const height = portrait ? 6 : 3.9;
		const wantEye = new THREE.Vector3(state.x - fx * back, height, state.z - fz * back);
		const wantLook = new THREE.Vector3(state.x + fx * 8, 1.7, state.z + fz * 8);
		const follow = !settled || options.reducedMotion ? 1 : 1 - Math.exp(-dt * 4.2);
		eye.lerp(wantEye, follow);
		look.lerp(wantLook, !settled || options.reducedMotion ? 1 : 1 - Math.exp(-dt * 7));
		settled = true;
		camera.position.copy(eye);
		camera.lookAt(look);
		const fov = (portrait ? 72 : 50) + (options.reducedMotion ? 0 : pace * 5);
		if (Math.abs(fov - camera.fov) > 0.02) {
			camera.fov += (fov - camera.fov) * Math.min(1, dt * 2.5);
			camera.updateProjectionMatrix();
		}
		sky.position.set(eye.x, 0, eye.z);

		// The light follows the car, a little ahead of it. It moves a whole
		// texel of the shadow map at a time, so shadows do not crawl.
		const texel = (shadowReach * 2) / shadowSize;
		aim.set(state.x + fx * 40, 0, state.z + fz * 40);
		const across = Math.round(aim.dot(lightRight) / texel) * texel;
		const upward = Math.round(aim.dot(lightUp) / texel) * texel;
		const deep = aim.dot(sunFrom);
		aim
			.copy(lightRight)
			.multiplyScalar(across)
			.addScaledVector(lightUp, upward)
			.addScaledVector(sunFrom, deep);
		sun.target.position.copy(aim);
		sun.position.copy(aim).addScaledVector(sunFrom, 300);

		boards.forEach((b, i) => {
			const on = i === near;
			const want = (on ? 0.34 + level * 0.5 : 0.18) * (1 - dayness * 0.8);
			b.pool.material.opacity += (want - b.pool.material.opacity) * 0.15;
			b.face.scale.setScalar(on ? 1 + level * 0.03 : 1);
			// a hoarding is lit from inside once the sun is down
			if (b.ready) b.face.material.color.setScalar(1 + 0.12 * (1 - dayness));
		});

		wind.value = now / 1000;
		finish.render(now / 1000);
	}

	layout();
	raf = requestAnimationFrame(frame);

	// ---- the map in the corner: the real streets, drawn once, then the car
	const extent = Math.max(maxX - minX, maxZ - minZ);
	let mapLayer: HTMLCanvasElement | null = null;
	let mapLayerSize = 0;
	const mapScale = (mapSize: number) => {
		const pad = mapSize * 0.09;
		const scale = (mapSize - pad * 2) / extent;
		return {
			mx: (x: number) => mapSize / 2 + (x - (minX + maxX) / 2) * scale,
			my: (z: number) => mapSize / 2 + (z - (minZ + maxZ) / 2) * scale
		};
	};
	function drawStreets(mapSize: number, ratio: number) {
		const layer = document.createElement('canvas');
		layer.width = layer.height = Math.round(mapSize * ratio);
		const ctx = layer.getContext('2d')!;
		ctx.scale(ratio, ratio);
		const { mx, my } = mapScale(mapSize);
		ctx.lineJoin = ctx.lineCap = 'round';
		for (const pass of [2, 1, 0]) {
			ctx.strokeStyle = `rgba(242, 244, 241, ${[0.3, 0.2, 0.11][pass]})`;
			ctx.lineWidth = [1.4, 1, 0.6][pass];
			ctx.beginPath();
			for (const s of streets) {
				if (s.rank !== pass) continue;
				for (let i = 0; i < s.line.length; i += 2) {
					if (i === 0) ctx.moveTo(mx(s.line[i]), my(s.line[i + 1]));
					else ctx.lineTo(mx(s.line[i]), my(s.line[i + 1]));
				}
			}
			ctx.stroke();
		}
		ctx.strokeStyle = 'rgba(242, 244, 241, 0.92)';
		ctx.lineWidth = Math.max(2, mapSize / 64);
		ctx.beginPath();
		for (let i = 0; i <= count; i += 3) {
			const p = points[i % count];
			if (i === 0) ctx.moveTo(mx(p.x), my(p.z));
			else ctx.lineTo(mx(p.x), my(p.z));
		}
		ctx.closePath();
		ctx.stroke();
		return layer;
	}

	return {
		input,
		cruise: cruise * 3.6,
		setAutopilot(on) {
			autopilot = on;
		},
		teleport(stop) {
			const spot =
				stop < boardSpots.length ? boardSpots[stop] : placeSpots[stop - boardSpots.length];
			placeCar((spot?.sample ?? 0) - metres(30));
			if (stop < boards.length) {
				near = stop;
				sharpen(stop);
			}
		},
		pulse(value) {
			level += (value - level) * 0.35;
		},
		speed: () => Math.abs(state.speed) * 3.6,
		road: () => (state.away < 26 ? nameAt(state.sample) : ''),
		setDay(on) {
			wantDay = on ? 1 : 0;
		},
		setDistance(km) {
			distance = km;
			paintStone();
		},
		drawMap(ctx, mapSize, active) {
			const ratio = ctx.getTransform().a || 1;
			if (!mapLayer || mapLayerSize !== mapSize * ratio) {
				mapLayer = drawStreets(mapSize, ratio);
				mapLayerSize = mapSize * ratio;
			}
			const { mx, my } = mapScale(mapSize);
			ctx.clearRect(0, 0, mapSize, mapSize);
			ctx.drawImage(mapLayer, 0, 0, mapSize, mapSize);
			boards.forEach((b, i) => {
				ctx.fillStyle = i === active ? '#ffd21f' : 'rgba(242, 244, 241, 0.95)';
				ctx.beginPath();
				ctx.arc(mx(b.x), my(b.z), i === active ? mapSize / 34 : mapSize / 76, 0, Math.PI * 2);
				ctx.fill();
			});
			ctx.fillStyle = '#19c26b';
			for (const s of spots) {
				const r = mapSize / 40;
				ctx.fillRect(mx(s.x) - r, my(s.z) - r, r * 2, r * 2);
			}
			// the car: an arrow pointing where it is heading
			ctx.save();
			ctx.translate(mx(state.x), my(state.z));
			ctx.rotate(Math.atan2(Math.cos(state.heading), Math.sin(state.heading)));
			const a = mapSize / 20;
			ctx.fillStyle = '#ff3b2f';
			ctx.strokeStyle = '#07080c';
			ctx.lineWidth = 1.5;
			ctx.beginPath();
			ctx.moveTo(a * 1.3, 0);
			ctx.lineTo(-a, a * 0.85);
			ctx.lineTo(-a * 0.5, 0);
			ctx.lineTo(-a, -a * 0.85);
			ctx.closePath();
			ctx.fill();
			ctx.stroke();
			ctx.restore();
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
			finish.dispose();
			renderer.dispose();
		}
	};
}
