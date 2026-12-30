import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTexture, type Random } from './look';

// The things that stand in the city: the car you drive, the trees, the autos
// parked at the kerb, the lamps and the clouds. All of it is built here, in
// code, so nothing has to be downloaded.

type Keep = <T extends { dispose(): void }>(x: T) => T;

const shape = (draw: (s: THREE.Shape) => void) => {
	const s = new THREE.Shape();
	draw(s);
	return s;
};

/**
 * A side view (x along the thing, y up) pulled out to a width, with rounded
 * edges, then turned so its length runs along z. `lean` narrows it towards
 * the top, the way a car's cabin leans in.
 */
function slab(
	side: THREE.Shape,
	width: number,
	bevel: number,
	lean?: { from: number; to: number; by: number }
) {
	const depth = width - bevel * 2;
	let g: THREE.BufferGeometry = new THREE.ExtrudeGeometry(side, {
		depth,
		bevelEnabled: bevel > 0,
		bevelThickness: bevel,
		bevelSize: bevel,
		bevelOffset: -bevel,
		bevelSegments: 5,
		curveSegments: 14
	});
	g.translate(0, 0, -depth / 2);
	if (lean) {
		const p = g.attributes.position;
		for (let i = 0; i < p.count; i++) {
			const t = THREE.MathUtils.clamp((p.getY(i) - lean.from) / (lean.to - lean.from), 0, 1);
			p.setZ(i, p.getZ(i) * (1 - lean.by * t));
		}
	}
	g.rotateY(-Math.PI / 2);
	const smooth = toCreasedNormals(g, Math.PI / 4.5);
	g.dispose();
	g = smooth;
	return g;
}

/** Four corners, in order round the edge. */
function quad(a: number[], b: number[], c: number[], d: number[]) {
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...d], 3));
	g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
	g.setIndex([0, 1, 2, 0, 2, 3]);
	g.computeVertexNormals();
	return g;
}

function paintAll(g: THREE.BufferGeometry, colour: number, scale = 1) {
	const c = new THREE.Color(colour).multiplyScalar(scale);
	const n = g.attributes.position.count;
	const data = new Float32Array(n * 3);
	for (let i = 0; i < n; i++) data.set([c.r, c.g, c.b], i * 3);
	g.setAttribute('color', new THREE.BufferAttribute(data, 3));
	return g;
}

/** Merge parts that each carry one flat colour into a single mesh's worth. */
function assemble(parts: [THREE.BufferGeometry, number][]) {
	const ready = parts.map(([g, colour]) => {
		const flat = g.index ? g.toNonIndexed() : g;
		if (flat !== g) g.dispose();
		flat.deleteAttribute('uv');
		if (!flat.attributes.normal) flat.computeVertexNormals();
		return paintAll(flat, colour);
	});
	const merged = mergeGeometries(ready)!;
	ready.forEach((g) => g.dispose());
	return merged;
}

// ---- the car

export type Car = {
	/** Moves and turns with the car. */
	group: THREE.Group;
	/** Everything on the springs: it rolls in corners and dips under braking. */
	body: THREE.Group;
	/** Spin about x. */
	wheels: THREE.Object3D[];
	/** The front pair also turn about y. */
	steering: THREE.Object3D[];
	wheelRadius: number;
	brake: THREE.MeshBasicMaterial;
	headlamps: THREE.MeshBasicMaterial;
	paint: THREE.MeshPhysicalMaterial;
	glass: THREE.MeshPhysicalMaterial;
};

function alloyTexture() {
	return canvasTexture(256, 256, (ctx) => {
		ctx.fillStyle = '#0c0c0e';
		ctx.fillRect(0, 0, 256, 256);
		ctx.translate(128, 128);
		ctx.fillStyle = '#17181b';
		ctx.beginPath();
		ctx.arc(0, 0, 122, 0, 7);
		ctx.fill();
		// brake disc behind the spokes
		ctx.fillStyle = '#5d6168';
		ctx.beginPath();
		ctx.arc(0, 0, 84, 0, 7);
		ctx.fill();
		ctx.fillStyle = '#c8281c';
		ctx.fillRect(40, -34, 34, 68);
		// five split spokes
		const metal = ctx.createLinearGradient(-120, -120, 120, 120);
		metal.addColorStop(0, '#f2f3f5');
		metal.addColorStop(0.5, '#a9adb5');
		metal.addColorStop(1, '#e6e8eb');
		ctx.fillStyle = metal;
		for (let i = 0; i < 5; i++) {
			ctx.save();
			ctx.rotate((i / 5) * Math.PI * 2);
			ctx.beginPath();
			ctx.moveTo(-15, -20);
			ctx.lineTo(-25, -116);
			ctx.lineTo(-7, -118);
			ctx.lineTo(0, -44);
			ctx.lineTo(7, -118);
			ctx.lineTo(25, -116);
			ctx.lineTo(15, -20);
			ctx.fill();
			ctx.restore();
		}
		ctx.lineWidth = 11;
		ctx.strokeStyle = metal;
		ctx.beginPath();
		ctx.arc(0, 0, 116, 0, 7);
		ctx.stroke();
		ctx.beginPath();
		ctx.arc(0, 0, 30, 0, 7);
		ctx.fill();
		ctx.fillStyle = '#1b1c20';
		ctx.beginPath();
		ctx.arc(0, 0, 13, 0, 7);
		ctx.fill();
	});
}

function plateTexture() {
	return canvasTexture(512, 128, (ctx) => {
		ctx.fillStyle = '#f6f5ef';
		ctx.fillRect(0, 0, 512, 128);
		ctx.strokeStyle = '#111';
		ctx.lineWidth = 8;
		ctx.strokeRect(6, 6, 500, 116);
		ctx.fillStyle = '#1d3f9c';
		ctx.fillRect(10, 10, 46, 108);
		ctx.fillStyle = '#fff';
		ctx.font = '700 22px Arial, sans-serif';
		ctx.textAlign = 'center';
		ctx.fillText('IND', 33, 106);
		ctx.fillStyle = '#111';
		ctx.font = '800 76px "Overpass", "Arial Narrow", Arial, sans-serif';
		ctx.textBaseline = 'middle';
		ctx.fillText('KA 01 KE 27', 284, 70, 430);
	});
}

function roundelTexture() {
	return canvasTexture(256, 256, (ctx) => {
		ctx.clearRect(0, 0, 256, 256);
		ctx.fillStyle = '#f6f5ef';
		ctx.beginPath();
		ctx.arc(128, 128, 122, 0, 7);
		ctx.fill();
		ctx.fillStyle = '#111';
		ctx.font = '800 150px "Overpass", "Arial Narrow", Arial, sans-serif';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText('27', 128, 140);
	});
}

function contactShadow() {
	return canvasTexture(128, 256, (ctx) => {
		ctx.clearRect(0, 0, 128, 256);
		ctx.filter = 'blur(14px)';
		ctx.fillStyle = 'rgba(0,0,0,0.9)';
		ctx.beginPath();
		ctx.roundRect(30, 34, 68, 188, 26);
		ctx.fill();
	});
}

/** A red hot hatch, about four metres long, nose towards +z. */
export function createCar(keep: Keep, env: THREE.Texture | null): Car {
	const group = new THREE.Group();
	const body = new THREE.Group();
	group.add(body);

	const paint = keep(
		new THREE.MeshPhysicalMaterial({
			color: 0xc20d0a,
			roughness: 0.42,
			metalness: 0.1,
			clearcoat: 1,
			clearcoatRoughness: 0.08,
			envMap: env,
			envMapIntensity: 0.55
		})
	);
	const glass = keep(
		new THREE.MeshPhysicalMaterial({
			color: 0x070a10,
			roughness: 0.05,
			metalness: 0.9,
			envMap: env,
			envMapIntensity: 1.4,
			side: THREE.DoubleSide
		})
	);
	const trim = keep(new THREE.MeshStandardMaterial({ color: 0x121316, roughness: 0.62 }));
	const rubber = keep(new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.92 }));
	const chrome = keep(
		new THREE.MeshStandardMaterial({
			color: 0xdfe2e6,
			roughness: 0.18,
			metalness: 1,
			envMap: env,
			envMapIntensity: 1.2
		})
	);
	const headlamps = keep(new THREE.MeshBasicMaterial({ color: 0xffffff }));
	const brake = keep(new THREE.MeshBasicMaterial({ color: 0xff2014 }));

	const add = (
		geometry: THREE.BufferGeometry,
		material: THREE.Material,
		to: THREE.Object3D = body
	) => {
		const mesh = new THREE.Mesh(keep(geometry), material);
		mesh.castShadow = true;
		to.add(mesh);
		return mesh;
	};
	const AXLE = 1.22;
	const R = 0.4;
	const ARCH = 0.52;

	// the shell, with the wheel arches cut out of it
	add(
		slab(
			shape((s) => {
				s.moveTo(-2.0, 0.52);
				s.lineTo(-1.92, 0.35);
				s.lineTo(-AXLE - ARCH, 0.35);
				s.absarc(-AXLE, 0.36, ARCH, Math.PI, 0, true);
				s.lineTo(AXLE - ARCH, 0.35);
				s.absarc(AXLE, 0.36, ARCH, Math.PI, 0, true);
				s.lineTo(1.9, 0.35);
				s.quadraticCurveTo(2.04, 0.37, 2.05, 0.54);
				s.lineTo(2.03, 0.8);
				s.quadraticCurveTo(2.0, 0.93, 1.8, 0.97);
				s.lineTo(0.74, 1.07);
				s.lineTo(-1.7, 1.09);
				s.quadraticCurveTo(-2.0, 1.09, -2.03, 0.88);
				s.closePath();
			}),
			1.86,
			0.13
		),
		paint
	);
	// the cabin leans in towards the roof
	const lean = { from: 1.05, to: 1.62, by: 0.11 };
	add(
		slab(
			shape((s) => {
				s.moveTo(-1.76, 1.06);
				s.lineTo(0.8, 1.04);
				s.lineTo(0.2, 1.52);
				s.quadraticCurveTo(0.1, 1.62, -0.12, 1.62);
				s.lineTo(-1.28, 1.62);
				s.quadraticCurveTo(-1.56, 1.62, -1.63, 1.48);
				s.closePath();
			}),
			1.66,
			0.1,
			lean
		),
		paint
	);
	// what you can see under it
	const floor = add(new THREE.BoxGeometry(1.5, 0.42, 3.7), trim);
	floor.position.y = 0.56;
	const sills = add(new THREE.BoxGeometry(1.9, 0.1, 1.84), trim);
	sills.position.set(0, 0.38, 0);

	// glass: screen, back window and two windows a side
	const half = (y: number) =>
		0.83 * (1 - lean.by * ((y - lean.from) / (lean.to - lean.from))) + 0.004;
	const pane = (
		corners: [number, number][],
		out: [number, number],
		reach: (y: number) => number
	) => {
		const [a, b, c, d] = corners.map(([x, y]) => [x + out[0], y + out[1]]);
		return quad(
			[reach(a[1]), a[1], a[0]],
			[-reach(b[1]), b[1], b[0]],
			[-reach(c[1]), c[1], c[0]],
			[reach(d[1]), d[1], d[0]]
		);
	};
	const across = (inset: number) => (y: number) => half(y) - inset;
	add(
		pane(
			[
				[0.72, 1.1],
				[0.72, 1.1],
				[0.27, 1.47],
				[0.27, 1.47]
			],
			[0.008, 0.01],
			across(0.11)
		),
		glass
	);
	add(
		pane(
			[
				[-1.73, 1.14],
				[-1.73, 1.14],
				[-1.63, 1.45],
				[-1.63, 1.45]
			],
			[-0.012, 0.004],
			across(0.12)
		),
		glass
	);
	for (const side of [1, -1]) {
		const window = (corners: [number, number][]) =>
			quad(
				...(corners.map(([x, y]) => [side * half(y), y, x]) as [
					number[],
					number[],
					number[],
					number[]
				])
			);
		add(
			window([
				[0.55, 1.12],
				[0.14, 1.47],
				[-0.42, 1.5],
				[-0.42, 1.12]
			]),
			glass
		);
		add(
			window([
				[-0.52, 1.12],
				[-0.52, 1.5],
				[-1.36, 1.5],
				[-1.56, 1.14]
			]),
			glass
		);
		const mirror = add(new THREE.BoxGeometry(0.2, 0.11, 0.1), paint);
		mirror.position.set(side * 0.98, 1.14, 0.58);
		const handle = add(new THREE.BoxGeometry(0.02, 0.03, 0.16), chrome);
		handle.position.set(side * 0.925, 0.95, -0.2);
	}

	// a black gloss roof, and the number on the doors: one for every single
	const roof = add(
		slab(
			shape((s) => {
				s.moveTo(0.17, 1.545);
				s.quadraticCurveTo(0.09, 1.632, -0.12, 1.632);
				s.lineTo(-1.28, 1.632);
				s.quadraticCurveTo(-1.5, 1.632, -1.59, 1.545);
				s.closePath();
			}),
			1.5,
			0.03
		),
		keep(
			new THREE.MeshStandardMaterial({
				color: 0x0c0d10,
				roughness: 0.28,
				metalness: 0.5,
				envMap: env,
				envMapIntensity: 0.35
			})
		)
	);
	roof.position.y = 0.004;
	const roundel = keep(
		new THREE.MeshBasicMaterial({ map: keep(roundelTexture()), transparent: true, alphaTest: 0.5 })
	);
	for (const side of [1, -1]) {
		const badge = add(new THREE.PlaneGeometry(0.46, 0.46), roundel);
		badge.castShadow = false;
		badge.position.set(side * 0.934, 0.76, 0.02);
		badge.rotation.y = (side * Math.PI) / 2;
		// door shuts and the flares over the wheels
		for (const z of [0.62, -0.5]) {
			const seam = add(new THREE.BoxGeometry(0.01, 0.6, 0.014), trim);
			seam.castShadow = false;
			seam.position.set(side * 0.931, 0.76, z);
		}
		for (const z of [AXLE, -AXLE]) {
			const flare = add(new THREE.TorusGeometry(ARCH + 0.01, 0.05, 8, 28, Math.PI), trim);
			flare.rotation.y = Math.PI / 2;
			flare.position.set(side * 0.9, 0.36, z);
		}
	}

	// nose: lamps in dark housings, grille, a splitter
	for (const x of [-0.6, 0.6]) {
		const housing = add(new THREE.BoxGeometry(0.5, 0.17, 0.05), trim);
		housing.position.set(x, 0.79, 2.0);
		housing.rotation.x = -0.12;
		const lamp = add(new THREE.BoxGeometry(0.4, 0.07, 0.05), headlamps);
		lamp.castShadow = false;
		lamp.position.set(x, 0.81, 2.02);
		lamp.rotation.x = -0.12;
		const ring = add(
			new THREE.CylinderGeometry(0.045, 0.045, 0.05, 16).rotateX(Math.PI / 2),
			headlamps
		);
		ring.castShadow = false;
		ring.position.set(x + Math.sign(x) * 0.13, 0.745, 2.02);
	}
	const badge = add(new THREE.BoxGeometry(0.16, 0.05, 0.03), chrome);
	badge.position.set(0, 0.8, 2.04);
	const grille = add(new THREE.BoxGeometry(1.34, 0.2, 0.06), trim);
	grille.position.set(0, 0.55, 2.03);
	const splitter = add(new THREE.BoxGeometry(1.7, 0.05, 0.3), trim);
	splitter.position.set(0, 0.36, 1.94);
	// tail: one light bar from side to side, a diffuser and two pipes
	const panel = add(new THREE.BoxGeometry(1.62, 0.2, 0.05), trim);
	panel.position.set(0, 0.92, -2.005);
	const bar = add(new THREE.BoxGeometry(1.5, 0.045, 0.05), brake);
	bar.castShadow = false;
	bar.position.set(0, 0.95, -2.03);
	for (const x of [-0.64, 0.64]) {
		const block = add(new THREE.BoxGeometry(0.24, 0.13, 0.05), brake);
		block.castShadow = false;
		block.position.set(x, 0.92, -2.03);
	}
	const bumper = add(new THREE.BoxGeometry(1.74, 0.16, 0.1), trim);
	bumper.position.set(0, 0.62, -1.99);
	const diffuser = add(new THREE.BoxGeometry(1.5, 0.2, 0.08), trim);
	diffuser.position.set(0, 0.47, -1.99);
	for (const x of [-0.42, 0.42]) {
		const pipe = add(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 12).rotateX(Math.PI / 2), chrome);
		pipe.position.set(x, 0.45, -2.03);
	}
	const spoiler = add(new THREE.BoxGeometry(1.36, 0.035, 0.26), trim);
	spoiler.position.set(0, 1.6, -1.56);
	spoiler.rotation.x = 0.16;
	const fin = add(new THREE.ConeGeometry(0.035, 0.14, 8), trim);
	fin.position.set(0, 1.68, -1.05);
	fin.rotation.x = -0.5;

	const plateMat = keep(new THREE.MeshBasicMaterial({ map: keep(plateTexture()) }));
	const rear = add(new THREE.PlaneGeometry(0.5, 0.125), plateMat);
	rear.castShadow = false;
	rear.position.set(0, 0.7, -2.045);
	rear.rotation.y = Math.PI;
	const front = add(new THREE.PlaneGeometry(0.5, 0.125), plateMat);
	front.castShadow = false;
	front.position.set(0, 0.56, 2.065);

	// wheels
	const tyreGeo = keep(
		new THREE.LatheGeometry(
			[
				[0.25, -0.145],
				[0.355, -0.145],
				[R, -0.1],
				[R, 0.1],
				[0.355, 0.145],
				[0.25, 0.145]
			].map(([x, y]) => new THREE.Vector2(x, y)),
			32
		).rotateZ(Math.PI / 2)
	);
	const rimGeo = keep(new THREE.CircleGeometry(0.27, 32).rotateY(Math.PI / 2));
	const rimMat = keep(
		new THREE.MeshStandardMaterial({
			map: keep(alloyTexture()),
			roughness: 0.3,
			metalness: 0.7,
			envMap: env,
			envMapIntensity: 0.9
		})
	);
	const wheels: THREE.Object3D[] = [];
	const steering: THREE.Object3D[] = [];
	for (const [x, z] of [
		[-0.82, AXLE],
		[0.82, AXLE],
		[-0.82, -AXLE],
		[0.82, -AXLE]
	]) {
		const pivot = new THREE.Group();
		pivot.position.set(x, R, z);
		const wheel = new THREE.Group();
		const tyre = new THREE.Mesh(tyreGeo, rubber);
		tyre.castShadow = true;
		const rim = new THREE.Mesh(rimGeo, rimMat);
		rim.position.x = Math.sign(x) * 0.13;
		if (x < 0) rim.rotation.y = Math.PI;
		wheel.add(tyre, rim);
		pivot.add(wheel);
		group.add(pivot);
		wheels.push(wheel);
		if (z > 0) steering.push(pivot);
	}

	// the dark it leaves on the road under itself
	const under = new THREE.Mesh(
		keep(new THREE.PlaneGeometry(2.9, 5.6).rotateX(-Math.PI / 2)),
		keep(
			new THREE.MeshBasicMaterial({
				map: keep(contactShadow()),
				transparent: true,
				opacity: 0.6,
				depthWrite: false,
				polygonOffset: true,
				polygonOffsetFactor: -10,
				polygonOffsetUnits: -10
			})
		)
	);
	under.position.y = 0.05;
	under.renderOrder = 1;
	group.add(under);

	return { group, body, wheels, steering, wheelRadius: R, brake, headlamps, paint, glass };
}

// ---- trees

export type TreeKind = {
	trunk: THREE.BufferGeometry;
	canopy: THREE.BufferGeometry;
	/** How wide the canopy spreads, for keeping things out from under it. */
	reach: number;
};

const UP = new THREE.Vector3(0, 1, 0);

/**
 * A canopy made the way a painter would: a dark heart, and over it a few
 * dozen sprays of leaves facing outwards. Every vertex carries the normal of
 * the round shape it belongs to, so the whole crown shades as one soft form.
 */
function canopy(
	random: Random,
	blobs: number[][],
	cards: number,
	cardSize: number,
	squash: number,
	heart = true
) {
	const position: number[] = [];
	const normal: number[] = [];
	const uv: number[] = [];
	const colour: number[] = [];
	const index: number[] = [];
	let top = -Infinity;
	let bottom = Infinity;
	const centre = new THREE.Vector3();
	let weight = 0;
	for (const [x, y, z, r] of blobs) {
		top = Math.max(top, y + r * squash);
		bottom = Math.min(bottom, y - r * squash);
		centre.add(new THREE.Vector3(x, y, z).multiplyScalar(r * r));
		weight += r * r;
	}
	centre.divideScalar(weight);
	centre.y -= (top - bottom) * 0.12;
	const shadeAt = (y: number) => 0.5 + 0.66 * ((y - bottom) / (top - bottom)) ** 1.25;
	const v = new THREE.Vector3();
	const n = new THREE.Vector3();

	// the heart: it only has to stop the sky showing through
	for (const [x, y, z, r] of heart ? blobs : []) {
		const g = new THREE.IcosahedronGeometry(r * 0.8, 1);
		const p = g.attributes.position;
		const base = position.length / 3;
		for (let i = 0; i < p.count; i++) {
			v.set(p.getX(i), p.getY(i) * squash, p.getZ(i)).add(n.set(x, y, z));
			position.push(v.x, v.y, v.z);
			n.copy(v).sub(centre).normalize();
			normal.push(n.x, n.y, n.z);
			uv.push(0.5, 0.5);
			const s = shadeAt(v.y) * 0.72;
			colour.push(s, s, s);
			index.push(base + i);
		}
		g.dispose();
	}

	const dir = new THREE.Vector3();
	const a = new THREE.Vector3();
	const b = new THREE.Vector3();
	const q = new THREE.Quaternion();
	for (let k = 0; k < cards; k++) {
		let pick = random() * weight;
		let blob = blobs[0];
		for (const candidate of blobs) {
			pick -= candidate[3] * candidate[3];
			if (pick <= 0) {
				blob = candidate;
				break;
			}
		}
		const [x, y, z, r] = blob;
		const turn = random() * Math.PI * 2;
		const rise = -0.3 + random() * 1.3;
		const flat = Math.sqrt(Math.max(0, 1 - Math.min(1, rise) ** 2));
		dir.set(Math.cos(turn) * flat, Math.min(1, rise), Math.sin(turn) * flat).normalize();
		const out = r * (0.84 + random() * 0.24);
		v.set(x + dir.x * out, y + dir.y * out * squash, z + dir.z * out);
		// a spray faces outwards, loosely
		n.copy(dir)
			.add(a.set(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(0.7))
			.normalize();
		a.crossVectors(n, Math.abs(n.y) > 0.9 ? b.set(1, 0, 0) : UP).normalize();
		b.crossVectors(a, n);
		q.setFromAxisAngle(n, random() * Math.PI * 2);
		a.applyQuaternion(q);
		b.applyQuaternion(q);
		const size = cardSize * (0.75 + random() * 0.6) * 0.5;
		// the light it takes is the crown's, lifted a little towards the sky
		n.copy(v)
			.sub(centre)
			.normalize()
			.lerp(dir, 0.35)
			.add(UP.clone().multiplyScalar(0.22))
			.normalize();
		const shade = shadeAt(v.y) * (0.88 + random() * 0.26);
		const base = position.length / 3;
		for (const [sa, sb, u, w] of [
			[-1, -1, 0, 0],
			[1, -1, 1, 0],
			[1, 1, 1, 1],
			[-1, 1, 0, 1]
		]) {
			position.push(
				v.x + (a.x * sa + b.x * sb) * size,
				v.y + (a.y * sa + b.y * sb) * size,
				v.z + (a.z * sa + b.z * sb) * size
			);
			normal.push(n.x, n.y, n.z);
			uv.push(u, w);
			colour.push(shade, shade, shade);
		}
		index.push(base, base + 1, base + 2, base, base + 2, base + 3);
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
	g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	g.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
	g.setIndex(index);
	return g;
}

/** A trunk with a flared foot and a few boughs reaching into the crown. */
function trunk(height: number, girth: number, boughs: number[][]) {
	const parts: THREE.BufferGeometry[] = [];
	const stem = new THREE.CylinderGeometry(girth * 0.62, girth, height, 9, 4);
	stem.translate(0, height / 2, 0);
	const p = stem.attributes.position;
	for (let i = 0; i < p.count; i++) {
		// the foot spreads where it meets the ground, and the stem leans a little
		const y = p.getY(i);
		const flare = 1 + 0.9 * Math.max(0, 1 - y / (height * 0.16)) ** 2;
		p.setX(i, p.getX(i) * flare + Math.sin(y * 0.7) * 0.07);
		p.setZ(i, p.getZ(i) * flare);
	}
	parts.push(stem);
	for (const [x, y, z, from] of boughs) {
		const start = new THREE.Vector3(0, from, 0);
		const end = new THREE.Vector3(x, y, z);
		const length = start.distanceTo(end);
		const bough = new THREE.CylinderGeometry(girth * 0.26, girth * 0.5, length, 6);
		bough.translate(0, length / 2, 0);
		bough.applyQuaternion(
			new THREE.Quaternion().setFromUnitVectors(UP, end.clone().sub(start).normalize())
		);
		bough.translate(0, from, 0);
		parts.push(bough);
	}
	const merged = mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)))!;
	parts.forEach((g) => g.dispose());
	merged.computeVertexNormals();
	const smooth = toCreasedNormals(merged, Math.PI / 2.2);
	merged.dispose();
	return smooth;
}

/** Three habits: the wide rain tree, a round street tree, and a tall narrow one. */
export function treeKinds(random: Random, detail: number): TreeKind[] {
	const wide = [
		[0, 7.5, 0, 3.4],
		[3.0, 6.7, 0.8, 2.6],
		[-2.8, 6.9, -0.9, 2.7],
		[0.5, 6.6, -2.9, 2.4],
		[-0.6, 6.7, 2.8, 2.4]
	];
	const round = [
		[0, 6.3, 0, 3.0],
		[1.9, 5.5, 0.6, 2.1],
		[-1.6, 5.7, -0.9, 2.2],
		[0.3, 5.4, -1.9, 1.9]
	];
	const tall = [
		[0, 4.6, 0, 1.9],
		[0.15, 6.4, 0, 1.85],
		[-0.1, 8.2, 0.1, 1.6],
		[0, 9.8, 0, 1.25],
		[0, 11.1, 0, 0.85]
	];
	return [
		{
			trunk: trunk(6.2, 0.4, [
				[2.6, 6.8, 0.7, 3.6],
				[-2.4, 7, -0.8, 3.9],
				[0.4, 6.7, -2.5, 4.3],
				[-0.5, 6.8, 2.4, 4.1]
			]),
			canopy: canopy(random, wide, Math.round(96 * detail), 2.9, 0.62),
			reach: 6
		},
		{
			trunk: trunk(4.9, 0.3, [
				[1.6, 5.6, 0.5, 2.9],
				[-1.4, 5.8, -0.8, 3.2],
				[0.2, 5.5, -1.6, 3.4]
			]),
			canopy: canopy(random, round, Math.round(74 * detail), 2.6, 0.8),
			reach: 4
		},
		{
			trunk: trunk(5.6, 0.22, []),
			canopy: canopy(random, tall, Math.round(84 * detail), 2.1, 1.1),
			reach: 2
		}
	];
}

/** A low bush: the same sprays of leaves, close to the ground. */
export function bush(random: Random) {
	return canopy(
		random,
		[
			[0, 0.55, 0, 0.8],
			[0.65, 0.42, 0.2, 0.55],
			[-0.5, 0.4, -0.35, 0.5]
		],
		15,
		1.25,
		0.8,
		false
	);
}

/** A coconut palm: a leaning stem, and a crown of fronds that arch and droop. */
export function palm(random: Random) {
	const height = 9.5;
	const stem = new THREE.CylinderGeometry(0.13, 0.2, height, 8, 10);
	stem.translate(0, height / 2, 0);
	const bend = (y: number) => (y / height) ** 2 * 1.3;
	const p = stem.attributes.position;
	for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + bend(p.getY(i)));
	stem.computeVertexNormals();

	const position: number[] = [];
	const uv: number[] = [];
	const normal: number[] = [];
	const index: number[] = [];
	const fronds = 11;
	const segments = 6;
	for (let f = 0; f < fronds; f++) {
		const turn = (f / fronds) * Math.PI * 2 + random() * 0.4;
		const length = 3.6 + random() * 1.2;
		const droop = 0.5 + random() * 0.5 + (f % 3 === 0 ? 0.5 : 0);
		const cos = Math.cos(turn);
		const sin = Math.sin(turn);
		const base = position.length / 3;
		for (let s = 0; s <= segments; s++) {
			const t = s / segments;
			const out = t * length * (1 - 0.18 * t * droop);
			const y = height + 0.2 + t * 1.5 - droop * t * t * length * 0.62;
			const half = 0.62 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)) + 0.05;
			for (const side of [-1, 1]) {
				position.push(
					bend(height) + cos * out - sin * half * side,
					y - Math.abs(side) * 0.16 * (1 - t),
					sin * out + cos * half * side
				);
				uv.push(side < 0 ? 0 : 1, t);
				normal.push(cos * 0.3, 1, sin * 0.3);
			}
			if (s < segments) {
				const i = base + s * 2;
				index.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
			}
		}
	}
	const crown = new THREE.BufferGeometry();
	crown.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
	crown.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
	crown.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	crown.setIndex(index);
	return { stem, crown };
}

// ---- an auto-rickshaw, parked

/** Green below and yellow above, as Bengaluru licenses them. Nose towards +z. */
export function autoRickshaw() {
	const GREEN = 0x1f7a3d;
	const YELLOW = 0xf5c518;
	const BLACK = 0x15161a;
	const tub = slab(
		shape((s) => {
			s.moveTo(-1.28, 0.34);
			s.lineTo(0.86, 0.34);
			s.quadraticCurveTo(1.28, 0.4, 1.32, 0.78);
			s.lineTo(1.3, 0.98);
			s.lineTo(0.92, 1.02);
			s.lineTo(0.72, 0.78);
			s.lineTo(-0.22, 0.78);
			s.lineTo(-0.26, 1.02);
			s.lineTo(-1.28, 1.02);
			s.closePath();
		}),
		1.28,
		0.08
	);
	const hood = slab(
		shape((s) => {
			s.moveTo(-1.34, 1.66);
			s.lineTo(-1.34, 1.74);
			s.quadraticCurveTo(-0.3, 1.86, 0.5, 1.8);
			s.quadraticCurveTo(0.96, 1.72, 1.08, 1.5);
			s.lineTo(1.0, 1.46);
			s.quadraticCurveTo(0.86, 1.64, 0.5, 1.7);
			s.closePath();
		}),
		1.34,
		0.04
	);
	const back = new THREE.BoxGeometry(1.24, 0.72, 0.06).translate(0, 1.36, -1.28);
	const screen = new THREE.BoxGeometry(1.04, 0.56, 0.03).rotateX(-0.5).translate(0, 1.25, 1.17);
	const cowl = new THREE.BoxGeometry(1.1, 0.07, 0.07).rotateX(-0.5).translate(0, 1.0, 1.3);
	const bench = new THREE.BoxGeometry(1.1, 0.5, 0.2).translate(0, 1.05, -0.9);
	const parts: [THREE.BufferGeometry, number][] = [
		[tub, GREEN],
		[hood, YELLOW],
		[back, YELLOW],
		[screen, 0x30424f],
		[cowl, BLACK],
		[bench, 0x3a2b22],
		[new THREE.BoxGeometry(0.04, 0.68, 0.86).translate(0.63, 1.36, -0.86), YELLOW],
		[new THREE.BoxGeometry(0.04, 0.68, 0.86).translate(-0.63, 1.36, -0.86), YELLOW],
		[new THREE.BoxGeometry(1.34, 0.1, 0.08).translate(0, 0.4, -1.3), BLACK],
		[new THREE.BoxGeometry(0.4, 0.12, 0.02).translate(0, 0.62, -1.3), 0xf5c518],
		[new THREE.BoxGeometry(0.5, 0.05, 0.3).translate(0, 0.98, 0.72), BLACK]
	];
	for (const [x, z] of [
		[0.56, 1.3],
		[-0.56, 1.3],
		[0.6, -1.26],
		[-0.6, -1.26]
	]) {
		const post = new THREE.CylinderGeometry(0.025, 0.025, z > 0 ? 0.52 : 0.7, 6);
		post.translate(x * (z > 0 ? 0.86 : 1), z > 0 ? 1.26 : 1.36, z > 0 ? 1.17 : z);
		if (z > 0) post.rotateX(0);
		parts.push([post, BLACK]);
	}
	for (const [x, z, r] of [
		[0, 0.98, 0.24],
		[0.56, -0.86, 0.25],
		[-0.56, -0.86, 0.25]
	]) {
		parts.push([
			new THREE.CylinderGeometry(r, r, 0.16, 16).rotateZ(Math.PI / 2).translate(x, r, z),
			BLACK
		]);
	}
	const lamp = new THREE.SphereGeometry(0.09, 10, 8).translate(0, 0.86, 1.33);
	parts.push([lamp, 0xfff3d0]);
	return assemble(parts);
}

// ---- street lamp

/** A post with an arm that reaches out over the road (towards +x). */
export function lampPost() {
	const pole = new THREE.CylinderGeometry(0.07, 0.12, 7.4, 10).translate(0, 3.7, 0);
	const foot = new THREE.CylinderGeometry(0.2, 0.24, 0.5, 10).translate(0, 0.25, 0);
	const arm = new THREE.CylinderGeometry(0.045, 0.06, 2.3, 8)
		.rotateZ(-Math.PI / 2 + 0.2)
		.translate(1.05, 7.56, 0);
	const head = new THREE.BoxGeometry(0.9, 0.12, 0.34).rotateZ(0.1).translate(2.35, 7.78, 0);
	const post = assemble([
		[pole, 0x3d4047],
		[foot, 0x2c2e33],
		[arm, 0x3d4047],
		[head, 0x2c2e33]
	]);
	const lens = new THREE.BoxGeometry(0.7, 0.05, 0.24).rotateZ(0.1).translate(2.36, 7.7, 0);
	return { post, lens, at: new THREE.Vector3(2.36, 7.7, 0) };
}

// ---- clouds

/** A cumulus: a row of round puffs sitting on a flat base. */
export function cloud(random: Random) {
	const puffs: THREE.BufferGeometry[] = [];
	const count = 5 + Math.floor(random() * 4);
	for (let i = 0; i < count; i++) {
		const t = count === 1 ? 0.5 : i / (count - 1);
		const r = (0.55 + Math.sin(t * Math.PI) * 0.7) * (0.8 + random() * 0.4);
		const g = new THREE.IcosahedronGeometry(r, 3);
		const p = g.attributes.position;
		for (let k = 0; k < p.count; k++) if (p.getY(k) < -r * 0.35) p.setY(k, -r * 0.35);
		g.scale(1.25, 0.8, 1);
		g.translate((t - 0.5) * 4.2, r * 0.28, (random() - 0.5) * 0.9);
		puffs.push(g);
	}
	// each puff keeps the round normals it was made with, so the cloud shades softly
	const merged = mergeGeometries(puffs)!;
	puffs.forEach((g) => g.dispose());
	return merged;
}
