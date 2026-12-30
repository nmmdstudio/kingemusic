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
	jacket: number;
	tee: number;
	legs: number;
	shoes: number;
	hair: number;
	cap: boolean;
	beard: boolean;
	chains: boolean;
};

const KING: Outfit = {
	skin: 0x8a583a,
	jacket: 0x14151a,
	tee: 0x0b0b0d,
	legs: 0x101116,
	shoes: 0xf2f1ec,
	hair: 0x0a0908,
	cap: false,
	beard: true,
	chains: true
};
const DJ: Outfit = {
	skin: 0x744a30,
	jacket: 0xf1efe8,
	tee: 0xf1efe8,
	legs: 0x1a1b20,
	shoes: 0x15161a,
	hair: 0x0a0908,
	cap: true,
	beard: false,
	chains: false
};

function figure(keep: Keep, outfit: Outfit) {
	const mat = (colour: number, roughness = 0.8, metalness = 0) =>
		keep(new THREE.MeshStandardMaterial({ color: colour, roughness, metalness }));
	const skin = mat(outfit.skin, 0.62);
	const jacket = mat(outfit.jacket, 0.55);
	const tee = mat(outfit.tee, 0.9);
	const legsMat = mat(outfit.legs, 0.85);
	const shoes = mat(outfit.shoes, 0.6);
	const hair = mat(outfit.hair, 0.9);
	const silver = mat(0xdfe3e8, 0.25, 1);
	const black = mat(0x0b0b0d, 0.5);

	const mesh = (geometry: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D) => {
		const m = new THREE.Mesh(keep(geometry), material);
		parent.add(m);
		return m;
	};
	const joint = (parent: THREE.Object3D, x: number, y: number, z: number) => {
		const j = new THREE.Group();
		j.position.set(x, y, z);
		parent.add(j);
		return j;
	};
	/** A limb segment hanging down from its joint. */
	const limb = (parent: THREE.Object3D, radius: number, length: number, material: THREE.Material) =>
		mesh(new THREE.CapsuleGeometry(radius, length - radius * 2, 6, 14).translate(0, -length / 2, 0), material, parent);

	const root = new THREE.Group();
	const hips = joint(root, 0, 0.94, 0);
	mesh(new THREE.CapsuleGeometry(0.115, 0.14, 6, 14).rotateZ(Math.PI / 2), legsMat, hips);

	const legs = [1, -1].map((side) => {
		const thigh = joint(hips, side * 0.105, -0.02, 0);
		limb(thigh, 0.092, 0.46, legsMat);
		const shin = joint(thigh, 0, -0.44, 0);
		limb(shin, 0.074, 0.46, legsMat);
		const foot = mesh(new THREE.CapsuleGeometry(0.058, 0.17, 6, 12).rotateX(Math.PI / 2), shoes, shin);
		foot.position.set(0, -0.455, 0.06);
		foot.scale.set(1, 0.8, 1);
		const sole = mesh(new THREE.BoxGeometry(0.115, 0.03, 0.29), black, shin);
		sole.position.set(0, -0.495, 0.06);
		return { thigh, shin };
	});

	const spine = joint(hips, 0, 0.04, 0);
	const chest = mesh(new THREE.CapsuleGeometry(0.2, 0.3, 8, 18), jacket, spine);
	chest.position.y = 0.31;
	chest.scale.set(1.04, 1, 0.68);
	// the jacket hangs open over the tee
	const front = mesh(new THREE.CapsuleGeometry(0.105, 0.34, 6, 12), tee, spine);
	front.position.set(0, 0.3, 0.075);
	front.scale.set(1, 1, 0.62);
	const hem = mesh(new THREE.CylinderGeometry(0.215, 0.225, 0.16, 18, 1, true), jacket, spine);
	hem.position.y = 0.06;
	hem.scale.set(1, 1, 0.7);
	if (outfit.chains) {
		for (const [radius, drop] of [
			[0.085, 0.47],
			[0.115, 0.43]
		]) {
			const chain = mesh(new THREE.TorusGeometry(radius, 0.0075, 8, 40), silver, spine);
			chain.position.set(0, drop, 0.105);
			chain.rotation.x = 1.2;
			chain.scale.set(1, 1.5, 1);
		}
	}

	const neck = joint(spine, 0, 0.6, 0);
	mesh(new THREE.CylinderGeometry(0.052, 0.062, 0.1, 14).translate(0, 0.03, 0), skin, neck);
	const head = joint(neck, 0, 0.07, 0);
	const skull = mesh(new THREE.SphereGeometry(0.118, 24, 18), skin, head);
	skull.position.y = 0.105;
	skull.scale.set(0.93, 1.1, 1);
	const top = mesh(
		new THREE.SphereGeometry(0.125, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
		hair,
		head
	);
	top.position.set(0, 0.118, -0.012);
	top.scale.set(0.95, 1.12, 1.03);
	if (outfit.cap) {
		const brim = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.012, 20, 1, false, -1.1, 2.2), black, head);
		brim.position.set(0, 0.16, 0.1);
		top.material = black;
	} else {
		// short at the sides, swept up on top
		const quiff = mesh(new THREE.SphereGeometry(0.085, 18, 12), hair, head);
		quiff.position.set(0, 0.215, 0.025);
		quiff.scale.set(1.05, 0.6, 1.25);
	}
	if (outfit.beard) {
		const beard = mesh(
			new THREE.SphereGeometry(0.121, 24, 12, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.44),
			hair,
			head
		);
		beard.position.set(0, 0.1, 0.012);
		beard.scale.set(0.96, 1.16, 1.04);
	}
	for (const side of [1, -1]) {
		const eye = mesh(new THREE.SphereGeometry(0.013, 10, 8), black, head);
		eye.position.set(side * 0.042, 0.125, 0.108);
		const brow = mesh(new THREE.BoxGeometry(0.045, 0.009, 0.01), hair, head);
		brow.position.set(side * 0.043, 0.152, 0.11);
		brow.rotation.z = side * -0.12;
		const ear = mesh(new THREE.SphereGeometry(0.024, 10, 8), skin, head);
		ear.position.set(side * 0.108, 0.105, 0);
		ear.scale.set(0.5, 1, 0.8);
	}
	const nose = mesh(new THREE.ConeGeometry(0.017, 0.045, 8), skin, head);
	nose.position.set(0, 0.095, 0.122);
	nose.rotation.x = -0.25;

	// arms: [0] is on his left (+x), [1] on his right (-x) and holds the mic
	const arms = [1, -1].map((side) => {
		const shoulder = joint(spine, side * 0.245, 0.5, 0);
		mesh(new THREE.SphereGeometry(0.078, 14, 10), jacket, shoulder);
		limb(shoulder, 0.062, 0.31, jacket);
		const elbow = joint(shoulder, 0, -0.29, 0);
		limb(elbow, 0.052, 0.28, jacket);
		const hand = mesh(new THREE.SphereGeometry(0.047, 14, 10), skin, elbow);
		hand.position.y = -0.3;
		hand.scale.set(0.85, 1.15, 1);
		return { shoulder, elbow };
	});

	return { root, hips, legs, spine, neck, head, arms, black, silver, mesh };
}

const ease = (current: number, target: number, rate: number) => current + (target - current) * rate;

/** King E. He works the stage from side to side with the microphone at his mouth. */
export function createKing(keep: Keep, stage: { y: number; z: number; reach: number }): Performer {
	const f = figure(keep, KING);
	const mic = new THREE.Group();
	f.mesh(new THREE.CylinderGeometry(0.017, 0.014, 0.17, 12).translate(0, -0.02, 0), f.black, mic);
	const grille = f.mesh(new THREE.SphereGeometry(0.036, 14, 10), f.silver, mic);
	grille.position.y = 0.085;
	// held in the right fist, head towards the mouth
	mic.position.set(0, -0.3, 0.02);
	mic.rotation.x = Math.PI * 0.52;
	f.arms[1].elbow.add(mic);

	const group = new THREE.Group();
	group.add(f.root);
	f.root.scale.setScalar(1.12);
	group.position.set(0, stage.y, stage.z);
	const where = new THREE.Vector3();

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
			f.hips.position.y = 0.94 - (1 - Math.cos(dip)) * 0.9;
			f.spine.rotation.set(
				0.06 + beat * 0.14,
				Math.sin(time * 0.6) * 0.22 * live,
				Math.sin(time * 1.1) * 0.05
			);
			f.neck.rotation.set(-0.04 + beat * 0.2, Math.sin(time * 0.6 + 0.6) * 0.2, 0);

			// right arm: the mic comes up to the mouth and stays there
			const [left, right] = f.arms;
			right.shoulder.rotation.set(
				ease(-0.12, -0.95, pose.mic) - beat * 0.05,
				0,
				ease(0.1, 0.52, pose.mic)
			);
			right.elbow.rotation.set(ease(-0.3, -2.05, pose.mic), 0, 0);
			// left arm: the phrase's gesture, punched on the beat
			left.shoulder.rotation.set(pose.shoulderX - beat * pose.pump * 0.6, 0, -0.16 - pose.pump * 0.1);
			left.elbow.rotation.set(pose.elbowX + beat * pose.pump * 0.7, 0, 0);
		}
	};
}

/** The DJ, behind the decks at the back of the stage. */
export function createDj(keep: Keep, at: THREE.Vector3): Performer {
	const f = figure(keep, DJ);
	// headphones
	const band = f.mesh(new THREE.TorusGeometry(0.125, 0.012, 8, 24, Math.PI), f.black, f.head);
	band.position.y = 0.12;
	for (const side of [1, -1]) {
		const cup = f.mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 14).rotateZ(Math.PI / 2), f.black, f.head);
		cup.position.set(side * 0.118, 0.105, 0);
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
			f.hips.position.y = 0.94 - (1 - Math.cos(dip)) * 0.9;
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
