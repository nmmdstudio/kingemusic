import * as THREE from 'three';
import type { Pulse } from './beat';

// The people on the stage: King E out front with the microphone, and a DJ
// behind the decks. Each is a jointed figure moved by hand-written motion,
// driven by the beat that is playing.

type Keep = <T extends { dispose(): void }>(x: T) => T;

export type Performer = {
	group: THREE.Group;
	/** Where his head is, in the world, for lights and cameras to follow. */
	head(target: THREE.Vector3): THREE.Vector3;
	update(time: number, dt: number, pulse: Pulse, cheer: number): void;
};

type Outfit = {
	skin: number;
	/** The jacket, or `null` for somebody in just a tee. */
	jacket: number | null;
	tee: number;
	legs: number;
	shoes: number;
	hair: number;
	cap: boolean;
	beard: boolean;
	chains: boolean;
};

const KING: Outfit = {
	skin: 0x8f5c3c,
	jacket: 0x2b303d,
	tee: 0x0b0b0d,
	legs: 0x1c1e26,
	shoes: 0xf4f2ec,
	hair: 0x0b0908,
	cap: false,
	beard: true,
	chains: true
};
const DJ: Outfit = {
	skin: 0x744a30,
	jacket: null,
	tee: 0xefece4,
	legs: 0x1a1b20,
	shoes: 0x15161a,
	hair: 0x0a0908,
	cap: true,
	beard: false,
	chains: false
};

const lerp = THREE.MathUtils.lerp;

/**
 * A limb: a rounded, tapering tube that hangs down from its joint. It is
 * turned on a lathe so it stays smooth however close the camera gets.
 */
function taper(top: number, bottom: number, length: number, bulge = 0) {
	const profile: THREE.Vector2[] = [];
	for (let i = 0; i <= 5; i++) {
		const a = ((i / 5) * Math.PI) / 2;
		profile.push(
			new THREE.Vector2(
				Math.max(0.0004, Math.sin(a) * bottom),
				-length - Math.cos(a) * bottom * 0.8
			)
		);
	}
	for (let i = 1; i < 9; i++) {
		const t = i / 9;
		profile.push(
			new THREE.Vector2(lerp(bottom, top, t) + Math.sin(t * Math.PI) * bulge, -length * (1 - t))
		);
	}
	for (let i = 0; i <= 5; i++) {
		const a = ((i / 5) * Math.PI) / 2;
		profile.push(new THREE.Vector2(Math.max(0.0004, Math.cos(a) * top), Math.sin(a) * top * 0.8));
	}
	return new THREE.LatheGeometry(profile, 24);
}

const profile = (points: number[][], grow = 0) =>
	points.map(([r, y]) => new THREE.Vector2(r + grow, y));

// the body from the hips to the collar, as radius against height
const TORSO = [
	[0.0004, -0.1],
	[0.1, -0.095],
	[0.142, -0.06],
	[0.152, 0.02],
	[0.16, 0.14],
	[0.178, 0.27],
	[0.19, 0.37],
	[0.186, 0.44],
	[0.158, 0.495],
	[0.105, 0.535],
	[0.066, 0.56],
	[0.056, 0.6]
];
// a bomber: gathered at the waist, full through the chest
const JACKET = [
	[0.158, -0.085],
	[0.168, -0.08],
	[0.17, -0.02],
	[0.186, 0.01],
	[0.198, 0.1],
	[0.208, 0.27],
	[0.216, 0.38],
	[0.208, 0.455],
	[0.176, 0.51],
	[0.118, 0.548],
	[0.09, 0.562]
];
const FLAT = 0.68; // a chest is wider than it is deep

function figure(keep: Keep, outfit: Outfit) {
	const mat = (colour: number, roughness = 0.8, metalness = 0) =>
		keep(new THREE.MeshStandardMaterial({ color: colour, roughness, metalness }));
	const skin = mat(outfit.skin, 0.58);
	const tee = mat(outfit.tee, 0.92);
	const legsMat = mat(outfit.legs, 0.82);
	const shoes = mat(outfit.shoes, 0.55);
	const hair = mat(outfit.hair, 0.95);
	// bright metal: there is no room for it to mirror, so it carries its own colour
	const silver = mat(0xdfe4ea, 0.28, 0.35);
	const black = mat(0x0b0b0d, 0.5);
	const rib = mat(0x0d0e12, 0.95);
	const jacket = outfit.jacket === null ? tee : mat(outfit.jacket, 0.46, 0.08);
	const sleeve = jacket;
	if (jacket !== tee) jacket.side = THREE.DoubleSide;

	const mesh = (
		geometry: THREE.BufferGeometry,
		material: THREE.Material,
		parent: THREE.Object3D
	) => {
		const m = new THREE.Mesh(keep(geometry), material);
		m.castShadow = true;
		parent.add(m);
		return m;
	};
	const joint = (parent: THREE.Object3D, x: number, y: number, z: number) => {
		const j = new THREE.Group();
		j.position.set(x, y, z);
		parent.add(j);
		return j;
	};

	const root = new THREE.Group();
	const hips = joint(root, 0, 0.95, 0);
	const seat = mesh(new THREE.SphereGeometry(0.16, 24, 16), legsMat, hips);
	seat.position.y = -0.03;
	seat.scale.set(1, 0.72, FLAT + 0.08);

	const legs = [1, -1].map((side) => {
		const thigh = joint(hips, side * 0.094, -0.03, 0);
		mesh(taper(0.1, 0.082, 0.45, 0.004), legsMat, thigh);
		const shin = joint(thigh, 0, -0.45, 0);
		mesh(taper(0.08, 0.071, 0.385, 0.006), legsMat, shin);
		// a chunky trainer: a thick sole, a rounded upper, a padded collar
		const sole = mesh(
			new THREE.CapsuleGeometry(0.057, 0.125, 8, 24).rotateX(Math.PI / 2),
			shoes,
			shin
		);
		sole.position.set(0, -0.474, 0.05);
		sole.scale.set(1, 0.44, 1);
		const upper = mesh(
			new THREE.CapsuleGeometry(0.053, 0.1, 8, 24).rotateX(Math.PI / 2),
			shoes,
			shin
		);
		upper.position.set(0, -0.44, 0.04);
		upper.rotation.x = 0.3;
		upper.scale.set(1, 1.02, 1);
		const heel = mesh(new THREE.SphereGeometry(0.058, 20, 16), shoes, shin);
		heel.position.set(0, -0.418, -0.004);
		heel.scale.set(0.98, 0.95, 1.08);
		const tread = mesh(
			new THREE.CapsuleGeometry(0.0585, 0.125, 4, 24).rotateX(Math.PI / 2),
			black,
			shin
		);
		tread.position.set(0, -0.494, 0.05);
		tread.scale.set(1, 0.14, 1);
		const collar = mesh(
			new THREE.TorusGeometry(0.056, 0.015, 10, 24).rotateX(Math.PI / 2),
			rib,
			shin
		);
		collar.position.set(0, -0.385, -0.002);
		return { thigh, shin };
	});

	const spine = joint(hips, 0, 0.05, 0);
	const body = mesh(new THREE.LatheGeometry(profile(TORSO), 36), tee, spine);
	body.scale.z = FLAT;
	if (outfit.jacket !== null) {
		// the jacket hangs open: the lathe stops short of the front
		const gap = 0.92;
		const shell = mesh(
			new THREE.LatheGeometry(profile(JACKET), 40, gap / 2, Math.PI * 2 - gap),
			jacket,
			spine
		);
		shell.scale.z = FLAT + 0.04;
		// ribbed waistband and collar, with a pale stripe through each
		const band = mesh(
			new THREE.LatheGeometry(
				profile([
					[0.172, -0.086],
					[0.176, -0.07],
					[0.176, -0.025],
					[0.172, -0.012]
				]),
				40,
				gap / 2,
				Math.PI * 2 - gap
			),
			rib,
			spine
		);
		band.scale.z = FLAT + 0.04;
		const stripe = mesh(
			new THREE.LatheGeometry(
				profile([
					[0.1775, -0.056],
					[0.1775, -0.042]
				]),
				40,
				gap / 2,
				Math.PI * 2 - gap
			),
			shoes,
			spine
		);
		stripe.scale.z = FLAT + 0.04;
		const collar = mesh(
			new THREE.TorusGeometry(0.088, 0.023, 12, 40, Math.PI * 2 - 1.5),
			rib,
			spine
		);
		collar.rotation.set(Math.PI / 2 + 0.16, 0, Math.PI / 2 + 0.75);
		collar.position.set(0, 0.558, -0.008);
		collar.scale.set(1, 0.9, 1);
		// the zip edges, catching the light
		for (const side of [1, -1]) {
			const zip = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.52, 8), silver, spine);
			zip.position.set(side * 0.092, 0.2, 0.132);
			zip.rotation.set(-0.05, 0, side * -0.05);
		}
	}
	if (outfit.chains) {
		for (const [radius, drop, lean] of [
			[0.068, 0.455, -0.42],
			[0.094, 0.418, -0.46]
		]) {
			const chain = mesh(new THREE.TorusGeometry(radius, 0.0065, 10, 56), silver, spine);
			chain.position.set(0, drop, 0.084);
			chain.rotation.x = lean;
			chain.scale.set(1, 1.5, 1);
		}
		const pendant = mesh(new THREE.OctahedronGeometry(0.02, 0), silver, spine);
		pendant.position.set(0, 0.272, 0.146);
		pendant.scale.set(0.8, 1.2, 0.45);
	}

	const neck = joint(spine, 0, 0.585, 0);
	mesh(new THREE.CylinderGeometry(0.05, 0.058, 0.11, 20).translate(0, 0.02, 0), skin, neck);
	const head = joint(neck, 0, 0.06, 0);
	const skull = mesh(new THREE.SphereGeometry(0.106, 36, 28), skin, head);
	skull.position.y = 0.118;
	skull.scale.set(0.93, 1.1, 1.02);
	const jaw = mesh(new THREE.SphereGeometry(0.086, 32, 24), skin, head);
	jaw.position.set(0, 0.066, 0.016);
	jaw.scale.set(0.98, 0.98, 1.02);
	for (const side of [1, -1]) {
		const ear = mesh(new THREE.SphereGeometry(0.026, 16, 12), skin, head);
		ear.position.set(side * 0.098, 0.108, -0.006);
		ear.scale.set(0.42, 1, 0.72);
		const white = mesh(new THREE.SphereGeometry(0.0115, 14, 10), mat(0xd8d2c8, 0.5), head);
		white.position.set(side * 0.04, 0.127, 0.095);
		white.scale.set(1.3, 0.7, 0.6);
		const iris = mesh(new THREE.SphereGeometry(0.0082, 12, 10), black, head);
		iris.position.set(side * 0.04, 0.1275, 0.1);
		iris.scale.set(1, 1, 0.5);
		const brow = mesh(
			new THREE.CapsuleGeometry(0.0062, 0.034, 4, 10).rotateZ(Math.PI / 2),
			hair,
			head
		);
		brow.position.set(side * 0.041, 0.146, 0.099);
		brow.rotation.set(0, side * 0.3, side * 0.16);
	}
	const nose = mesh(new THREE.SphereGeometry(0.019, 16, 12), skin, head);
	nose.position.set(0, 0.106, 0.104);
	nose.scale.set(0.62, 1.5, 0.9);
	const tip = mesh(new THREE.SphereGeometry(0.0185, 16, 12), skin, head);
	tip.position.set(0, 0.088, 0.108);
	tip.scale.set(1.02, 0.66, 0.82);

	if (outfit.beard) {
		// a full beard: it wraps the jaw, climbs to the ears, and meets a moustache
		const beard = mesh(
			new THREE.SphereGeometry(0.092, 36, 20, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
			hair,
			head
		);
		beard.position.set(0, 0.072, 0.014);
		beard.scale.set(1, 1.12, 1.04);
		const chin = mesh(new THREE.SphereGeometry(0.05, 24, 16), hair, head);
		chin.position.set(0, 0.008, 0.052);
		chin.scale.set(1.15, 0.8, 0.9);
		for (const side of [1, -1]) {
			const burn = mesh(new THREE.CapsuleGeometry(0.017, 0.06, 6, 12), hair, head);
			burn.position.set(side * 0.09, 0.094, 0.022);
			burn.scale.set(0.42, 0.95, 1.9);
			const tash = mesh(
				new THREE.CapsuleGeometry(0.0085, 0.03, 6, 12).rotateZ(Math.PI / 2),
				hair,
				head
			);
			tash.position.set(side * 0.02, 0.066, 0.103);
			tash.rotation.set(0, side * 0.35, side * -0.3);
		}
		const lip = mesh(
			new THREE.CapsuleGeometry(0.0058, 0.026, 4, 10).rotateZ(Math.PI / 2),
			mat(0x5c3024, 0.6),
			head
		);
		lip.position.set(0, 0.053, 0.101);
	}
	const top = mesh(
		new THREE.SphereGeometry(0.112, 36, 18, 0, Math.PI * 2, 0, Math.PI * 0.47),
		hair,
		head
	);
	top.position.set(0, 0.124, -0.014);
	top.scale.set(0.95, 1.08, 1.04);
	top.rotation.x = -0.36;
	// cropped close at the back and sides
	const fade = mesh(
		new THREE.SphereGeometry(
			0.108,
			32,
			16,
			Math.PI + 0.2,
			Math.PI - 0.4,
			Math.PI * 0.26,
			Math.PI * 0.5
		),
		mat(0x1a1310, 0.95),
		head
	);
	fade.position.set(0, 0.112, -0.004);
	fade.scale.set(0.935, 1.1, 1.02);
	if (outfit.cap) {
		top.material = black;
		top.scale.set(0.99, 1.12, 1.08);
		top.rotation.x = -0.12;
		const brim = mesh(
			new THREE.CylinderGeometry(0.098, 0.098, 0.01, 28, 1, false, -1.05, 2.1),
			black,
			head
		);
		brim.position.set(0, 0.156, 0.062);
		brim.rotation.x = 0.16;
		brim.scale.set(1, 1, 1.15);
	} else {
		// kept short at the sides, with some height on top
		const curls = [
			[0, 0.228, 0.03, 0.05],
			[0.04, 0.222, 0.036, 0.042],
			[-0.04, 0.222, 0.036, 0.042],
			[0.022, 0.236, -0.012, 0.047],
			[-0.022, 0.236, -0.012, 0.047],
			[0, 0.232, -0.05, 0.046],
			[0.052, 0.214, -0.02, 0.04],
			[-0.052, 0.214, -0.02, 0.04],
			[0.022, 0.214, 0.068, 0.034],
			[-0.022, 0.214, 0.068, 0.034],
			[0, 0.206, 0.082, 0.028]
		];
		for (const [x, y, z, r] of curls) {
			const curl = mesh(new THREE.SphereGeometry(r, 16, 12), hair, head);
			curl.position.set(x, y, z);
			curl.scale.y = 0.72;
		}
	}

	// arms: [0] is on his left (+x), [1] on his right (-x) and holds the mic
	const arms = [1, -1].map((side, index) => {
		const shoulder = joint(spine, side * 0.232, 0.455, 0);
		mesh(taper(0.074, 0.062, 0.29, 0.007), sleeve, shoulder);
		const elbow = joint(shoulder, 0, -0.29, 0);
		mesh(
			taper(0.061, outfit.jacket === null ? 0.04 : 0.052, 0.25, 0.006),
			outfit.jacket === null ? skin : sleeve,
			elbow
		);
		if (outfit.jacket !== null) {
			const cuff = mesh(new THREE.CylinderGeometry(0.048, 0.045, 0.05, 20), rib, elbow);
			cuff.position.y = -0.262;
			const stripe = mesh(new THREE.CylinderGeometry(0.0492, 0.0488, 0.012, 20), shoes, elbow);
			stripe.position.y = -0.262;
		}
		const hand = joint(elbow, 0, -0.295, 0);
		const palm = mesh(new THREE.SphereGeometry(0.043, 20, 16), skin, hand);
		palm.position.y = -0.028;
		// the mic hand is a fist; the other is open, fingers together
		const fist = index === 1;
		palm.scale.set(fist ? 0.9 : 0.5, fist ? 1 : 1.2, fist ? 1 : 0.95);
		for (let k = 0; k < 4; k++) {
			const finger = mesh(
				new THREE.CapsuleGeometry(0.0098, fist ? 0.03 : 0.058, 4, 10),
				skin,
				hand
			);
			if (fist) {
				finger.position.set(side * -0.03, -0.004 - k * 0.019, 0.03);
				finger.rotation.set(0, 0, Math.PI / 2);
			} else {
				finger.position.set(
					side * -0.004,
					-0.098 + (k === 0 || k === 3 ? 0.008 : 0),
					(k - 1.5) * 0.02
				);
				finger.rotation.x = (k - 1.5) * 0.05;
			}
		}
		const thumb = mesh(new THREE.CapsuleGeometry(0.011, 0.036, 4, 10), skin, hand);
		if (fist) {
			thumb.position.set(side * -0.018, -0.008, 0.045);
			thumb.rotation.set(0.5, 0, 0.9);
		} else {
			thumb.position.set(side * -0.006, -0.045, 0.046);
			thumb.rotation.x = -0.6;
		}
		return { shoulder, elbow, hand };
	});

	return { root, hips, legs, spine, neck, head, arms, black, silver, mesh };
}

const ease = (current: number, target: number, rate: number) => current + (target - current) * rate;

/** King E. He works the stage from side to side with the microphone at his mouth. */
export function createKing(keep: Keep, stage: { y: number; z: number; reach: number }): Performer {
	const f = figure(keep, KING);
	// a wireless handheld: tapered body, wire-mesh head, a band of colour at the foot
	const mic = new THREE.Group();
	f.mesh(new THREE.CylinderGeometry(0.019, 0.015, 0.2, 20).translate(0, -0.04, 0), f.black, mic);
	f.mesh(
		new THREE.CylinderGeometry(0.0155, 0.0155, 0.014, 20).translate(0, -0.135, 0),
		f.silver,
		mic
	);
	const grille = f.mesh(new THREE.SphereGeometry(0.034, 24, 16), f.silver, mic);
	grille.position.y = 0.082;
	grille.scale.y = 1.1;
	f.mesh(new THREE.CylinderGeometry(0.0345, 0.022, 0.03, 24).translate(0, 0.06, 0), f.silver, mic);
	// held in the right fist, head towards the mouth
	mic.position.set(0, -0.022, 0.012);
	mic.rotation.x = 2.53;
	f.arms[1].hand.add(mic);

	const group = new THREE.Group();
	group.add(f.root);
	f.root.scale.setScalar(1.12);
	group.position.set(0, stage.y, stage.z);

	// what the free arm does, a phrase at a time
	const moves = [
		{ shoulderX: -0.75, elbowX: -1.45, pump: 0.75 }, // chopping the bar out
		{ shoulderX: -2.55, elbowX: -0.25, pump: 0.3 }, // hand in the air
		{ shoulderX: -1.45, elbowX: -0.2, pump: 0.18 } // pointing at the crowd
	];
	const pose = { shoulderX: -0.2, elbowX: -0.35, pump: 0, mic: 0, stride: 0 };

	return {
		group,
		head: (target) => f.head.getWorldPosition(target),
		update(time, dt, pulse, cheer) {
			const rate = Math.min(1, dt * 5);
			const live = pulse.live ? 1 : 0;
			const beat = pulse.beat * live;
			const fire = Math.min(1, pulse.energy + cheer * 0.5);
			const move = cheer > 0.5 ? moves[1] : moves[Math.floor(pulse.count / 8) % moves.length];
			pose.shoulderX = ease(pose.shoulderX, live ? move.shoulderX : -0.12, rate);
			pose.elbowX = ease(pose.elbowX, live ? move.elbowX : -0.3, rate);
			pose.pump = ease(pose.pump, live ? move.pump : 0, rate);
			pose.mic = ease(pose.mic, live, rate);
			pose.stride = ease(pose.stride, live, Math.min(1, dt * 1.2));

			// he walks the front of the stage, and turns to whoever he is walking towards
			const x = Math.sin(time * 0.19) * stage.reach * pose.stride;
			const heading = Math.cos(time * 0.19) * 0.45 * pose.stride;
			group.position.set(x, stage.y, stage.z + Math.sin(time * 0.13) * 0.9 * pose.stride);
			group.rotation.y = heading;

			// knees give on every beat
			const dip = 0.1 + beat * (0.16 + 0.14 * fire);
			for (const [i, leg] of f.legs.entries()) {
				const step = Math.sin(time * 2.2 + i * Math.PI) * 0.16 * pose.stride;
				leg.thigh.rotation.x = -dip + step;
				leg.shin.rotation.x = dip * 2 + Math.max(0, -step) * 0.8;
			}
			f.hips.position.y = 0.95 - (1 - Math.cos(dip)) * 0.9;
			f.spine.rotation.set(
				0.06 + beat * 0.14,
				Math.sin(time * 0.6) * 0.22 * live,
				Math.sin(time * 1.1) * 0.05
			);
			f.neck.rotation.set(-0.04 + beat * 0.2, Math.sin(time * 0.6 + 0.6) * 0.2, 0);

			// right arm: the mic comes up to the mouth and stays there
			const [left, right] = f.arms;
			right.shoulder.rotation.set(
				ease(-0.12, -1.2, pose.mic) - beat * 0.04,
				ease(0, 0.72, pose.mic),
				ease(0.1, 0, pose.mic)
			);
			right.elbow.rotation.set(ease(-0.3, -1.98, pose.mic), 0, 0);
			// left arm: the phrase's gesture, punched on the beat
			left.shoulder.rotation.set(
				pose.shoulderX - beat * pose.pump * 0.6,
				0,
				-0.16 - pose.pump * 0.1
			);
			left.elbow.rotation.set(pose.elbowX + beat * pose.pump * 0.7, 0, 0);
		}
	};
}

/** The DJ, behind the decks at the back of the stage. */
export function createDj(keep: Keep, at: THREE.Vector3): Performer {
	const f = figure(keep, DJ);
	// headphones
	const band = f.mesh(new THREE.TorusGeometry(0.118, 0.011, 10, 32, Math.PI), f.black, f.head);
	band.position.y = 0.125;
	for (const side of [1, -1]) {
		const cup = f.mesh(
			new THREE.CylinderGeometry(0.044, 0.044, 0.034, 24).rotateZ(Math.PI / 2),
			f.black,
			f.head
		);
		cup.position.set(side * 0.108, 0.108, -0.004);
	}
	const group = new THREE.Group();
	group.add(f.root);
	group.position.copy(at);
	let raised = 0;
	return {
		group,
		head: (target) => f.head.getWorldPosition(target),
		update(time, dt, pulse, cheer) {
			const live = pulse.live ? 1 : 0;
			const beat = pulse.beat * live;
			const want = live && (Math.floor(pulse.count / 16) % 2 === 1 || cheer > 0.5) ? 1 : 0;
			raised = ease(raised, want, Math.min(1, dt * 4));
			const dip = 0.06 + beat * 0.14;
			for (const leg of f.legs) {
				leg.thigh.rotation.x = -dip;
				leg.shin.rotation.x = dip * 2;
			}
			f.hips.position.y = 0.95 - (1 - Math.cos(dip)) * 0.9;
			f.spine.rotation.set(0.2 + beat * 0.1, Math.sin(time * 0.5) * 0.12, 0);
			f.neck.rotation.set(0.12 + beat * 0.26, 0, 0);
			const [left, right] = f.arms;
			// one hand stays on the mixer, the other goes up with the room
			right.shoulder.rotation.set(-0.85, 0, 0.12);
			right.elbow.rotation.set(-0.75 + Math.sin(time * 3) * 0.06, 0, 0);
			left.shoulder.rotation.set(ease(-0.85, -2.7 - beat * 0.2, raised), 0, -0.14);
			left.elbow.rotation.set(ease(-0.75, -0.15, raised), 0, 0);
		}
	};
}
