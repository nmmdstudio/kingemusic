import * as THREE from 'three';

// King E's city at night. A ring road winds through it, every single is a
// lit billboard beside the road, and you drive. Pass a billboard and the page
// puts that single on the radio.

export type WorldTrack = { title: string; year: number; cover: string };
export type WorldPlace = { id: string; name: string; line: string; image?: string };

export type World = {
	/** Live controls: the page writes to this, the world reads it each frame. */
	input: { throttle: number; steer: number; brake: boolean };
	setAutopilot(on: boolean): void;
	/** Put the car on the road just before a billboard (or a place). */
	teleport(stop: number): void;
	pulse(level: number): void;
	speed(): number;
	drawMap(ctx: CanvasRenderingContext2D, size: number, active: number): void;
	resize(): void;
	setRunning(on: boolean): void;
	dispose(): void;
};

type Options = {
	onNear(index: number): void;
	onPlace(id: string | null): void;
	reducedMotion: boolean;
};

const NIGHT = 0x07080c;
const HALF_ROAD = 4.6;
const STOP_GAP = 62; // metres of road between one stop and the next
const SAMPLE = 2; // metres between road samples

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

function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	draw(c.getContext('2d')!);
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	return t;
}

function glowTexture() {
	return canvasTexture(128, 128, (ctx) => {
		const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
		g.addColorStop(0, 'rgba(255,255,255,1)');
		g.addColorStop(0.25, 'rgba(255,255,255,0.45)');
		g.addColorStop(1, 'rgba(255,255,255,0)');
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, 128, 128);
	});
}

function roadTexture() {
	const t = canvasTexture(512, 1024, (ctx) => {
		ctx.fillStyle = '#17181d';
		ctx.fillRect(0, 0, 512, 1024);
		for (let i = 0; i < 9000; i++) {
			const v = 18 + Math.random() * 30;
			ctx.fillStyle = `rgba(${v + 8},${v + 8},${v + 12},${0.25 + Math.random() * 0.4})`;
			ctx.fillRect(Math.random() * 512, Math.random() * 1024, 1.4, 1.4);
		}
		ctx.fillStyle = '#d9dbd6';
		ctx.fillRect(22, 0, 9, 1024);
		ctx.fillRect(481, 0, 9, 1024);
		ctx.fillStyle = '#f5c518';
		ctx.fillRect(251, 90, 10, 360);
		ctx.fillRect(251, 602, 10, 360);
	});
	t.wrapS = THREE.ClampToEdgeWrapping;
	t.wrapT = THREE.RepeatWrapping;
	return t;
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

function milestoneTexture() {
	return canvasTexture(512, 640, (ctx) => {
		ctx.fillStyle = '#f2f4f1';
		ctx.fillRect(0, 0, 512, 640);
		ctx.fillStyle = '#f5b400';
		ctx.fillRect(0, 0, 512, 220);
		ctx.fillStyle = '#111';
		ctx.fillRect(0, 214, 512, 12);
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.font = '900 96px Overpass, "Helvetica Neue", Arial, sans-serif';
		ctx.fillText('KING E', 256, 118);
		ctx.font = '800 64px Overpass, "Helvetica Neue", Arial, sans-serif';
		ctx.fillText('BENGALURU', 256, 310);
		ctx.font = '900 230px Overpass, "Helvetica Neue", Arial, sans-serif';
		ctx.fillText('0', 200, 480);
		ctx.font = '800 70px Overpass, "Helvetica Neue", Arial, sans-serif';
		ctx.fillText('KM', 370, 520);
	});
}

function windowsTexture(random: () => number) {
	const t = canvasTexture(256, 512, (ctx) => {
		ctx.fillStyle = '#000';
		ctx.fillRect(0, 0, 256, 512);
		for (let y = 14; y < 500; y += 22) {
			for (let x = 12; x < 240; x += 20) {
				if (random() < 0.3) {
					ctx.fillStyle = random() < 0.78 ? 'rgba(255,196,110,0.9)' : 'rgba(150,200,255,0.85)';
					ctx.fillRect(x, y, 10, 12);
				}
			}
		}
	});
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	return t;
}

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

export function createWorld(
	canvas: HTMLCanvasElement,
	tracks: WorldTrack[],
	places: WorldPlace[],
	options: Options
): World {
	const renderer = new THREE.WebGLRenderer({
		canvas,
		antialias: true,
		powerPreference: 'high-performance'
	});
	renderer.setClearColor(NIGHT);
	renderer.outputColorSpace = THREE.SRGBColorSpace;

	const scene = new THREE.Scene();
	scene.fog = new THREE.FogExp2(NIGHT, 0.0105);
	const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 700);

	scene.add(new THREE.AmbientLight(0x7686b0, 1.05));
	const moonLight = new THREE.DirectionalLight(0xbcd0ff, 0.9);
	moonLight.position.set(-60, 120, -80);
	scene.add(moonLight);

	const disposables: { dispose(): void }[] = [];
	const keep = <T extends { dispose(): void }>(x: T) => {
		disposables.push(x);
		return x;
	};
	const random = seeded(27);
	const loader = new THREE.TextureLoader();
	const glow = keep(glowTexture());

	// ---- the ring road: a closed curve, sampled every two metres
	// two empty stops close the ring, so the lap has a quiet stretch before it starts again
	const stops = tracks.length + places.length + 2;
	const wanted = stops * STOP_GAP;
	const radius = wanted / (Math.PI * 2 * 1.1);
	const control: THREE.Vector3[] = [];
	for (let i = 0; i < 18; i++) {
		const a = (i / 18) * Math.PI * 2;
		const r = radius * (1 + 0.2 * Math.sin(3 * a + 0.6) + 0.1 * Math.sin(5 * a + 2));
		control.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
	}
	const curve = new THREE.CatmullRomCurve3(control, true, 'catmullrom', 0.5);
	const length = curve.getLength();
	const count = Math.round(length / SAMPLE);
	const points = curve.getSpacedPoints(count).slice(0, count);
	const tangents = points.map((p, i) =>
		points[(i + 1) % count]
			.clone()
			.sub(points[(i - 1 + count) % count])
			.normalize()
	);
	// the left-hand side of the road, looking along it
	const normals = tangents.map((t) => new THREE.Vector3(t.z, 0, -t.x));
	const sampleOf = (stop: number) => Math.round(((stop + 0.7) / stops) * count) % count;

	{
		const position = new Float32Array((count + 1) * 2 * 3);
		const uv = new Float32Array((count + 1) * 2 * 2);
		const index: number[] = [];
		for (let i = 0; i <= count; i++) {
			const p = points[i % count];
			const n = normals[i % count];
			position.set([p.x + n.x * HALF_ROAD, 0.02, p.z + n.z * HALF_ROAD], i * 6);
			position.set([p.x - n.x * HALF_ROAD, 0.02, p.z - n.z * HALF_ROAD], i * 6 + 3);
			uv.set([0, (i * SAMPLE) / 14, 1, (i * SAMPLE) / 14], i * 4);
			if (i < count) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
		}
		const geometry = keep(new THREE.BufferGeometry());
		geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
		geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
		geometry.setIndex(index);
		geometry.computeVertexNormals();
		const road = new THREE.Mesh(
			geometry,
			keep(
				new THREE.MeshStandardMaterial({
					map: keep(roadTexture()),
					roughness: 0.82,
					metalness: 0.05,
					side: THREE.DoubleSide
				})
			)
		);
		scene.add(road);
	}

	const ground = new THREE.Mesh(
		keep(new THREE.PlaneGeometry(radius * 6, radius * 6)),
		keep(new THREE.MeshStandardMaterial({ color: 0x0b0d12, roughness: 1 }))
	);
	ground.rotation.x = -Math.PI / 2;
	scene.add(ground);

	// ---- street lamps in pairs along the road
	const lampEvery = Math.round(31 / SAMPLE);
	const lampCount = Math.floor(count / lampEvery) * 2;
	const poles = new THREE.InstancedMesh(
		keep(new THREE.CylinderGeometry(0.06, 0.09, 6, 6)),
		keep(new THREE.MeshStandardMaterial({ color: 0x2a2d35, roughness: 0.6 })),
		lampCount
	);
	const lampPositions = new Float32Array(lampCount * 3);
	const matrix = new THREE.Matrix4();
	const stopSamples = Array.from({ length: stops }, (_, i) => sampleOf(i));
	for (let i = 0; i < lampCount; i++) {
		let at = (Math.floor(i / 2) * lampEvery + Math.round(lampEvery / 2)) % count;
		// a lamp never stands in front of a billboard: it moves up the road instead
		for (const stop of stopSamples) {
			const gap = Math.abs(at - stop);
			if (Math.min(gap, count - gap) < 7) at = (stop + 8) % count;
		}
		const side = i % 2 === 0 ? 1 : -1;
		const p = points[at];
		const n = normals[at];
		matrix.makeTranslation(
			p.x + n.x * side * (HALF_ROAD + 1),
			3,
			p.z + n.z * side * (HALF_ROAD + 1)
		);
		poles.setMatrixAt(i, matrix);
		lampPositions.set(
			[p.x + n.x * side * (HALF_ROAD + 0.5), 6.1, p.z + n.z * side * (HALF_ROAD + 0.5)],
			i * 3
		);
	}
	scene.add(poles);
	const lampGeo = keep(new THREE.BufferGeometry());
	lampGeo.setAttribute('position', new THREE.BufferAttribute(lampPositions, 3));
	scene.add(
		new THREE.Points(
			lampGeo,
			keep(
				new THREE.PointsMaterial({
					map: glow,
					color: 0xffc27a,
					size: 4.2,
					transparent: true,
					depthWrite: false,
					blending: THREE.AdditiveBlending
				})
			)
		)
	);

	// ---- the city: blocks of lit buildings on both sides of the road
	const blocks: { x: number; z: number; r: number }[] = [];
	{
		const wantedBlocks = 300;
		const box = keep(new THREE.BoxGeometry(1, 1, 1));
		box.translate(0, 0.5, 0);
		const city = new THREE.InstancedMesh(
			box,
			keep(
				new THREE.MeshStandardMaterial({
					color: 0x161a24,
					roughness: 0.85,
					emissive: 0xffffff,
					emissiveMap: keep(windowsTexture(random)),
					emissiveIntensity: 0.85
				})
			),
			wantedBlocks
		);
		const tint = new THREE.Color();
		const quaternion = new THREE.Quaternion();
		const up = new THREE.Vector3(0, 1, 0);
		let placed = 0;
		for (let tries = 0; tries < 4000 && placed < wantedBlocks; tries++) {
			const at = Math.floor(random() * count);
			const side = random() < 0.5 ? 1 : -1;
			const away = HALF_ROAD + 13 + random() * 62;
			const w = 9 + random() * 13;
			const d = 9 + random() * 13;
			const h = 7 + random() ** 2 * 44;
			const x = points[at].x + normals[at].x * side * away;
			const z = points[at].z + normals[at].z * side * away;
			const r = Math.max(w, d) * 0.62;
			let clear = true;
			for (let j = 0; j < count && clear; j += 3) {
				const dx = points[j].x - x;
				const dz = points[j].z - z;
				if (dx * dx + dz * dz < (HALF_ROAD + 7 + r) ** 2) clear = false;
			}
			for (let j = 0; j < blocks.length && clear; j++) {
				const dx = blocks[j].x - x;
				const dz = blocks[j].z - z;
				if (dx * dx + dz * dz < (blocks[j].r + r + 2) ** 2) clear = false;
			}
			if (!clear) continue;
			quaternion.setFromAxisAngle(up, Math.atan2(tangents[at].x, tangents[at].z));
			matrix.compose(new THREE.Vector3(x, 0, z), quaternion, new THREE.Vector3(w, h, d));
			city.setMatrixAt(placed, matrix);
			city.setColorAt(placed, tint.setHSL(0.6 + random() * 0.08, 0.25, 0.3 + random() * 0.35));
			blocks.push({ x, z, r });
			placed++;
		}
		city.count = placed;
		city.instanceMatrix.needsUpdate = true;
		if (city.instanceColor) city.instanceColor.needsUpdate = true;
		scene.add(city);
		disposables.push(city);
	}

	// ---- billboards
	const size = 7.4;
	const legHeight = 2.2;
	const frameGeo = keep(new THREE.BoxGeometry(size + 0.4, size + 0.4, 0.26));
	const frameMat = keep(
		new THREE.MeshStandardMaterial({ color: 0x14161b, roughness: 0.5, metalness: 0.4 })
	);
	const legGeo = keep(new THREE.CylinderGeometry(0.11, 0.11, legHeight + 0.4, 8));
	const faceGeo = keep(new THREE.PlaneGeometry(size, size));
	const poolGeo = keep(new THREE.PlaneGeometry(size * 2.6, size * 2.2));

	type Board = {
		group: THREE.Group;
		face: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
		pool: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
		x: number;
		z: number;
		sharp: boolean;
	};

	// Where a roadside thing stands, and which way it turns to face traffic.
	function roadside(sample: number, side: number, away: number) {
		const p = points[sample];
		const n = normals[sample];
		const t = tangents[sample];
		const x = p.x + n.x * side * away;
		const z = p.z + n.z * side * away;
		const facing = Math.atan2(-t.x - n.x * side * 0.45, -t.z - n.z * side * 0.45);
		return { x, z, facing };
	}

	const boards: Board[] = tracks.map((track, i) => {
		const side = i % 2 === 0 ? -1 : 1;
		const spot = roadside(sampleOf(i), side, HALF_ROAD + 5.2);
		const group = new THREE.Group();

		const frame = new THREE.Mesh(frameGeo, frameMat);
		frame.position.set(0, legHeight + size / 2, -0.15);
		group.add(frame);
		for (const x of [-size * 0.3, size * 0.3]) {
			const leg = new THREE.Mesh(legGeo, frameMat);
			leg.position.set(x, (legHeight + 0.4) / 2 - 0.2, -0.18);
			group.add(leg);
		}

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

		loader.load(`${track.cover}-320.webp`, (texture) => {
			texture.colorSpace = THREE.SRGBColorSpace;
			keep(texture);
			face.material.map = texture;
			face.material.color.set(0xffffff);
			face.material.needsUpdate = true;
			pool.material.color.copy(averageColour(texture.image as CanvasImageSource));
		});

		group.position.set(spot.x, 0, spot.z);
		group.rotation.y = spot.facing;
		scene.add(group);
		return { group, face, pool, x: spot.x, z: spot.z, sharp: false };
	});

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
				b.face.material.needsUpdate = true;
			});
		}
	}

	// ---- signs: a gantry where each year begins, and one for each place
	const beamMat = keep(
		new THREE.MeshStandardMaterial({ color: 0x3a3e47, roughness: 0.5, metalness: 0.5 })
	);
	const postGeo = keep(new THREE.BoxGeometry(0.24, 7.6, 0.24));
	const beamGeo = keep(new THREE.BoxGeometry(HALF_ROAD * 2 + 2.6, 0.24, 0.24));
	const signGeo = keep(new THREE.PlaneGeometry(6.4, 2.4));

	function gantry(sample: number, big: string, small: string) {
		const g = new THREE.Group();
		for (const x of [-HALF_ROAD - 1.2, HALF_ROAD + 1.2]) {
			const post = new THREE.Mesh(postGeo, beamMat);
			post.position.set(x, 3.8, 0);
			g.add(post);
		}
		const beam = new THREE.Mesh(beamGeo, beamMat);
		beam.position.set(0, 7.5, 0);
		g.add(beam);
		const sign = new THREE.Mesh(
			signGeo,
			keep(new THREE.MeshBasicMaterial({ map: keep(signTexture(big, small)), toneMapped: false }))
		);
		sign.position.set(0, 6.7, 0.16);
		g.add(sign);
		const p = points[sample];
		const t = tangents[sample];
		g.position.set(p.x, 0, p.z);
		g.rotation.y = Math.atan2(-t.x, -t.z);
		scene.add(g);
	}

	type Spot = { id: string; x: number; z: number };
	const spots: Spot[] = [];

	const buildSigns = () => {
		const back = Math.round(26 / SAMPLE);
		for (const year of [...new Set(tracks.map((t) => t.year))]) {
			const first = tracks.findIndex((t) => t.year === year);
			const n = tracks.filter((t) => t.year === year).length;
			gantry(
				(sampleOf(first) - back + count) % count,
				String(year),
				`${n} single${n === 1 ? '' : 's'}`
			);
		}
		places.forEach((place, i) => {
			const sample = sampleOf(tracks.length + i);
			gantry((sample - back + count) % count, place.name, place.line);
		});
	};
	if (document.fonts?.load) {
		document.fonts.load('800 190px Overpass').then(buildSigns, buildSigns);
	} else {
		buildSigns();
	}

	// ---- the places
	places.forEach((place, i) => {
		const sample = sampleOf(tracks.length + i);
		const side = i % 2 === 0 ? 1 : -1;
		const spot = roadside(sample, side, HALF_ROAD + 9);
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
			group.add(stone);
			const front = new THREE.Mesh(
				keep(new THREE.PlaneGeometry(6.4, 8)),
				keep(new THREE.MeshBasicMaterial({ map: keep(milestoneTexture()), toneMapped: false }))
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
			if (place.image) {
				loader.load(place.image, (texture) => {
					texture.colorSpace = THREE.SRGBColorSpace;
					texture.anisotropy = 8;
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

	// ---- sky: moon, stars and a far skyline that travel with the camera
	const sky = new THREE.Group();
	scene.add(sky);
	{
		const stars = new Float32Array(1100 * 3);
		for (let i = 0; i < 1100; i++) {
			const a = random() * Math.PI * 2;
			const r = 420 + random() * 120;
			stars.set([Math.cos(a) * r, 30 + random() * 380, Math.sin(a) * r], i * 3);
		}
		const geometry = keep(new THREE.BufferGeometry());
		geometry.setAttribute('position', new THREE.BufferAttribute(stars, 3));
		sky.add(
			new THREE.Points(
				geometry,
				keep(
					new THREE.PointsMaterial({
						color: 0xdfe7ff,
						size: 1.5,
						sizeAttenuation: false,
						fog: false
					})
				)
			)
		);
		const moon = new THREE.Mesh(
			keep(new THREE.CircleGeometry(30, 48)),
			keep(new THREE.MeshBasicMaterial({ color: 0xf1eee4, fog: false, toneMapped: false }))
		);
		moon.position.set(-260, 190, -430);
		moon.lookAt(0, 0, 0);
		sky.add(moon);
		const haze = new THREE.Mesh(
			keep(new THREE.PlaneGeometry(240, 240)),
			keep(
				new THREE.MeshBasicMaterial({
					map: glow,
					color: 0x6f86c9,
					transparent: true,
					opacity: 0.4,
					depthWrite: false,
					blending: THREE.AdditiveBlending,
					fog: false
				})
			)
		);
		haze.position.set(-258, 189, -428);
		haze.lookAt(0, 0, 0);
		sky.add(haze);
		const skyline = keep(skylineTexture());
		skyline.repeat.set(3, 1);
		const far = new THREE.Mesh(
			keep(new THREE.CylinderGeometry(560, 560, 70, 64, 1, true)),
			keep(
				new THREE.MeshBasicMaterial({
					map: skyline,
					transparent: true,
					side: THREE.BackSide,
					fog: false,
					toneMapped: false,
					opacity: 0.9
				})
			)
		);
		far.position.y = 30;
		sky.add(far);
	}

	// ---- the car
	const car = new THREE.Group();
	const tail: THREE.MeshBasicMaterial[] = [];
	{
		const paint = keep(
			new THREE.MeshStandardMaterial({ color: 0xd0190f, roughness: 0.32, metalness: 0.55 })
		);
		const glass = keep(
			new THREE.MeshStandardMaterial({ color: 0x0b0e14, roughness: 0.15, metalness: 0.8 })
		);
		const rubber = keep(new THREE.MeshStandardMaterial({ color: 0x0c0c0d, roughness: 0.9 }));
		const body = new THREE.Mesh(keep(new THREE.BoxGeometry(1.9, 0.56, 4.4)), paint);
		body.position.y = 0.66;
		car.add(body);
		const nose = new THREE.Mesh(keep(new THREE.BoxGeometry(1.8, 0.3, 1.3)), paint);
		nose.position.set(0, 0.5, 1.75);
		car.add(nose);
		const cabin = new THREE.Mesh(keep(new THREE.BoxGeometry(1.62, 0.52, 2.1)), glass);
		cabin.position.set(0, 1.18, -0.3);
		car.add(cabin);
		const roof = new THREE.Mesh(keep(new THREE.BoxGeometry(1.5, 0.08, 1.7)), paint);
		roof.position.set(0, 1.47, -0.3);
		car.add(roof);
		const wheel = keep(new THREE.CylinderGeometry(0.38, 0.38, 0.32, 16));
		wheel.rotateZ(Math.PI / 2);
		for (const [x, z] of [
			[-0.95, 1.4],
			[0.95, 1.4],
			[-0.95, -1.4],
			[0.95, -1.4]
		]) {
			const w = new THREE.Mesh(wheel, rubber);
			w.position.set(x, 0.38, z);
			car.add(w);
		}
		const lampGeometry = keep(new THREE.BoxGeometry(0.42, 0.14, 0.06));
		const white = keep(new THREE.MeshBasicMaterial({ color: 0xfff4d6, toneMapped: false }));
		for (const x of [-0.62, 0.62]) {
			const head = new THREE.Mesh(lampGeometry, white);
			head.position.set(x, 0.62, 2.41);
			car.add(head);
			const red = keep(new THREE.MeshBasicMaterial({ color: 0xff2a1f, toneMapped: false }));
			tail.push(red);
			const rear = new THREE.Mesh(lampGeometry, red);
			rear.position.set(x, 0.72, -2.21);
			car.add(rear);
		}
		// the pool of light the headlamps throw on the road
		const beam = new THREE.Mesh(
			keep(new THREE.PlaneGeometry(11, 30)),
			keep(
				new THREE.MeshBasicMaterial({
					map: glow,
					color: 0xffe7b0,
					transparent: true,
					opacity: 0.62,
					depthWrite: false,
					blending: THREE.AdditiveBlending
				})
			)
		);
		beam.rotation.x = -Math.PI / 2;
		beam.position.set(0, 0.06, 15);
		car.add(beam);
		const rearGlow = new THREE.Mesh(
			keep(new THREE.PlaneGeometry(3.6, 2.6)),
			keep(
				new THREE.MeshBasicMaterial({
					map: glow,
					color: 0xff2a1f,
					transparent: true,
					opacity: 0.22,
					depthWrite: false,
					blending: THREE.AdditiveBlending
				})
			)
		);
		rearGlow.rotation.x = -Math.PI / 2;
		rearGlow.position.set(0, 0.05, -2.9);
		car.add(rearGlow);
		scene.add(car);
	}

	// ---- driving
	const input = { throttle: 0, steer: 0, brake: false };
	const state = { x: 0, z: 0, heading: 0, speed: 0, sample: 0 };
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
	let settled = false;

	function placeCar(sample: number) {
		const s = ((sample % count) + count) % count;
		// India drives on the left
		state.x = points[s].x + normals[s].x * 2.2;
		state.z = points[s].z + normals[s].z * 2.2;
		state.heading = Math.atan2(tangents[s].x, tangents[s].z);
		state.speed = 0;
		state.sample = s;
		settled = false;
	}
	placeCar(sampleOf(0) - Math.round(74 / SAMPLE));

	function layout() {
		const w = canvas.clientWidth || 1;
		const h = canvas.clientHeight || 1;
		renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
		renderer.setSize(w, h, false);
		camera.aspect = w / h;
		portrait = w / h < 0.9;
		camera.fov = portrait ? 74 : 58;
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
		return Math.sqrt(bestD);
	}

	function drive(dt: number) {
		const offRoad = nearestSample() > HALF_ROAD + 0.6;
		let throttle = input.throttle;
		let steer = input.steer;
		let brake = input.brake;

		if (autopilot) {
			// Aim at a point a little way up the road, in the left lane.
			const ahead = (state.sample + Math.round(16 / SAMPLE)) % count;
			const tx = points[ahead].x + normals[ahead].x * 2.2;
			const tz = points[ahead].z + normals[ahead].z * 2.2;
			const want = Math.atan2(tx - state.x, tz - state.z);
			steer = THREE.MathUtils.clamp(wrapAngle(want - state.heading) * 2.4, -1, 1);
			throttle = state.speed < 9.5 ? 0.7 : 0;
			brake = false;
		}

		if (brake) {
			state.speed -= Math.sign(state.speed) * Math.min(Math.abs(state.speed), 34 * dt);
		} else if (throttle > 0) {
			state.speed += (state.speed < 0 ? 30 : 15) * throttle * dt;
		} else if (throttle < 0) {
			state.speed += (state.speed > 0.5 ? 28 : 8) * throttle * dt;
		} else {
			state.speed -= Math.sign(state.speed) * Math.min(Math.abs(state.speed), 2.6 * dt);
		}
		state.speed -= state.speed * 0.5 * dt;
		const top = offRoad ? 11 : 25;
		if (state.speed > top) state.speed = Math.max(top, state.speed - 22 * dt);
		if (state.speed < -7) state.speed = -7;

		const grip = THREE.MathUtils.clamp(Math.abs(state.speed) / 6, 0, 1);
		const ease = 1 - 0.4 * THREE.MathUtils.clamp(Math.abs(state.speed) / 25, 0, 1);
		state.heading += steer * 1.75 * grip * ease * Math.sign(state.speed || 1) * dt;
		state.x += Math.sin(state.heading) * state.speed * dt;
		state.z += Math.cos(state.heading) * state.speed * dt;

		// buildings are solid
		for (const b of blocks) {
			const dx = state.x - b.x;
			const dz = state.z - b.z;
			const d = Math.hypot(dx, dz);
			const min = b.r + 1.6;
			if (d < min && d > 0.001) {
				state.x = b.x + (dx / d) * min;
				state.z = b.z + (dz / d) * min;
				state.speed *= 0.4;
			}
		}
		// and the map has an edge
		const out = Math.hypot(state.x, state.z);
		const edge = radius * 1.75;
		if (out > edge) {
			state.x *= edge / out;
			state.z *= edge / out;
			state.speed *= 0.5;
		}

		car.position.set(state.x, 0, state.z);
		car.rotation.set(0, state.heading, -steer * grip * 0.035);
		const braking = brake || (throttle < 0 && state.speed > 0.5);
		for (const lamp of tail) lamp.color.setHex(braking ? 0xff5a4a : 0xa3140d);
	}

	function frame(now: number) {
		raf = requestAnimationFrame(frame);
		const dt = Math.min(0.05, (now - last) / 1000);
		last = now;
		if (!running) return;

		drive(dt);

		// which billboard, and which place, is the car beside?
		let best = -1;
		let bestD = 30 * 30;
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
			if ((s.x - state.x) ** 2 + (s.z - state.z) ** 2 < 30 * 30) here = s.id;
		}
		if (here !== place) {
			place = here;
			options.onPlace(here);
		}

		// chase camera
		const fx = Math.sin(state.heading);
		const fz = Math.cos(state.heading);
		const back = portrait ? 11.5 : 9;
		const height = portrait ? 5.4 : 3.7;
		const wantEye = new THREE.Vector3(state.x - fx * back, height, state.z - fz * back);
		const wantLook = new THREE.Vector3(state.x + fx * 7, 2.1, state.z + fz * 7);
		const follow = !settled || options.reducedMotion ? 1 : 1 - Math.exp(-dt * 4.2);
		eye.lerp(wantEye, follow);
		look.lerp(wantLook, !settled || options.reducedMotion ? 1 : 1 - Math.exp(-dt * 7));
		settled = true;
		camera.position.copy(eye);
		camera.lookAt(look);
		sky.position.set(eye.x, 0, eye.z);

		boards.forEach((b, i) => {
			const on = i === near;
			const want = on ? 0.55 + level * 0.9 : 0.28;
			b.pool.material.opacity += (want - b.pool.material.opacity) * 0.15;
			b.face.scale.setScalar(on ? 1 + level * 0.03 : 1);
		});

		renderer.render(scene, camera);
	}

	layout();
	raf = requestAnimationFrame(frame);

	// ---- the map in the corner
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
	const extent = Math.max(maxX - minX, maxZ - minZ);

	return {
		input,
		setAutopilot(on) {
			autopilot = on;
		},
		teleport(stop) {
			placeCar(sampleOf(stop) - Math.round(22 / SAMPLE));
			if (stop < boards.length) {
				near = stop;
				sharpen(stop);
			}
		},
		pulse(value) {
			level += (value - level) * 0.35;
		},
		speed: () => Math.abs(state.speed) * 3.6,
		drawMap(ctx, mapSize, active) {
			const pad = mapSize * 0.1;
			const scale = (mapSize - pad * 2) / extent;
			const mx = (x: number) => pad + (x - (minX + maxX) / 2) * scale + (mapSize - pad * 2) / 2;
			const my = (z: number) => pad + (z - (minZ + maxZ) / 2) * scale + (mapSize - pad * 2) / 2;
			ctx.clearRect(0, 0, mapSize, mapSize);
			ctx.lineJoin = 'round';
			ctx.strokeStyle = 'rgba(242, 244, 241, 0.55)';
			ctx.lineWidth = Math.max(2, mapSize / 60);
			ctx.beginPath();
			for (let i = 0; i <= count; i += 4) {
				const p = points[i % count];
				if (i === 0) ctx.moveTo(mx(p.x), my(p.z));
				else ctx.lineTo(mx(p.x), my(p.z));
			}
			ctx.closePath();
			ctx.stroke();
			boards.forEach((b, i) => {
				ctx.fillStyle = i === active ? '#ffd21f' : 'rgba(242, 244, 241, 0.9)';
				ctx.beginPath();
				ctx.arc(mx(b.x), my(b.z), i === active ? mapSize / 34 : mapSize / 70, 0, Math.PI * 2);
				ctx.fill();
			});
			ctx.fillStyle = '#19c26b';
			for (const s of spots) {
				const r = mapSize / 36;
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
			renderer.dispose();
		}
	};
}
