import * as THREE from 'three';
import type { Pulse } from './beat';
import { assemble, createPoser, loadFigure, PAINT, type Figure, type Look } from '../figures';

// The people on the stage: King E out front with the microphone, and a DJ
// behind the decks.

type Keep = <T extends { dispose(): void }>(x: T) => T;

export type Performer = {
	group: THREE.Group;
	/** Where his head is, in the world, for lights and cameras to follow. */
	head(target: THREE.Vector3): THREE.Vector3;
	update(time: number, dt: number, pulse: Pulse, cheer: number): void;
};

// Both are Quaternius's modular characters (CC0; see static/models/README.md),
// the full versions of the ones in the crowd, dressed for the part and moved
// bone by bone to the beat that is playing.

export type Stars = { king: Figure; kingLegs: Figure; dj: Figure };

/** The two characters on stage. Each gets a skeleton of its own. */
export async function loadStars(base: string): Promise<Stars> {
	const file = (name: string) => loadFigure(`${base}/models/people/${name}.glb`);
	const [king, kingLegs, dj] = await Promise.all([file('hoodie'), file('casual'), file('casual')]);
	return { king, kingLegs, dj };
}

const ease = THREE.MathUtils.lerp;
type Turn = [number, number, number];
const blend = (a: Turn, b: Turn, t: number): Turn => [
	ease(a[0], b[0], t),
	ease(a[1], b[1], t),
	ease(a[2], b[2], t)
];

/** A character made ready for the stage: one skinned mesh, its bones, and somewhere to hang things. */
function cast(
	keep: Keep,
	figure: Figure,
	parts: Parameters<typeof assemble>[0],
	look: Look,
	options: { beard?: number } = {}
) {
	const { rig } = figure;
	const geometry = keep(assemble(parts, look));
	// where a bone sat when the mesh was bound to it
	const bound = (bone: string) => {
		const i = rig.names.indexOf(bone);
		return new THREE.Vector3().applyMatrix4(rig.inverses[i].clone().invert());
	};
	// the face: every corner of bare skin on the head
	const face = new THREE.Box3();
	{
		const at = geometry.getAttribute('position');
		const paint = geometry.getAttribute('paint');
		const size = parts[0].position.length / 3;
		const v = new THREE.Vector3();
		for (let i = 0; i < size; i++)
			if (paint.getX(i) === PAINT.skin) face.expandByPoint(v.fromBufferAttribute(at, i));
		if (options.beard !== undefined) {
			// a beard, painted on: the jaw, the chin and the lip
			const colour = geometry.getAttribute('color');
			const tint = new THREE.Color(options.beard);
			// the chin is level with the bone the head turns on
			const chin = bound('Head').y;
			const tall = face.max.y - chin;
			const deep = face.max.z - face.min.z;
			for (let i = 0; i < size; i++) {
				if (paint.getX(i) !== PAINT.skin) continue;
				v.fromBufferAttribute(at, i);
				const up = (v.y - chin) / tall;
				const forward = (v.z - face.min.z) / deep;
				// the line of a beard climbs from the chin to the ear
				if (up > -0.06 && up < 0.2 + (1 - forward) * 0.55 && forward > 0.45) {
					colour.setXYZ(i, tint.r, tint.g, tint.b);
				}
			}
		}
	}
	const material = keep(
		new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 })
	);
	const group = new THREE.Group();
	const body = new THREE.Group();
	group.add(body);
	body.add(rig.root);
	const mesh = new THREE.SkinnedMesh(geometry, material);
	mesh.castShadow = true;
	mesh.frustumCulled = false;
	body.add(mesh);
	body.updateMatrixWorld(true);
	mesh.bind(new THREE.Skeleton(rig.bones, rig.inverses), new THREE.Matrix4());
	const poser = createPoser(rig);
	/** A place to put things given where they sit on the mesh as bound: they then move with the bone. */
	const hold = (bone: string) => {
		const i = rig.names.indexOf(bone);
		const holder = new THREE.Group();
		holder.matrixAutoUpdate = false;
		holder.matrix.copy(rig.inverses[i]);
		rig.bones[i].add(holder);
		return holder;
	};
	const thing = (geometry: THREE.BufferGeometry, material: THREE.Material, on: THREE.Object3D) => {
		const m = new THREE.Mesh(keep(geometry), material);
		m.castShadow = true;
		on.add(m);
		return m;
	};
	/** How far forward the mesh comes at this height, near the middle: where a chain would lie. */
	const front = (x: number, y: number) => {
		const at = geometry.getAttribute('position');
		let most = -Infinity;
		for (let i = 0; i < at.count; i++) {
			if (Math.abs(at.getY(i) - y) < 0.03 && Math.abs(at.getX(i) - x) < 0.04)
				most = Math.max(most, at.getZ(i));
		}
		return most;
	};
	const fist = (pose: ReturnType<typeof poser.begin>, side: 'L' | 'R', curl: number) => {
		for (const finger of ['Index', 'Middle', 'Ring', 'Pinky'])
			for (let k = 1; k <= 3; k++)
				pose.turn(`${finger}${k}${side}`, 0, 0, side === 'R' ? curl : -curl);
	};
	// where the joints of each arm are when he stands at rest
	poser.begin();
	poser.apply();
	const joints = (side: 'L' | 'R') =>
		[`UpperArm${side}`, `LowerArm${side}`, `Wrist${side}`].map((bone) =>
			poser.where(bone, new THREE.Vector3())
		);
	const arms = { L: joints('L'), R: joints('R') };
	/**
	 * The turns that put a hand somewhere. `at` is where the wrist should be,
	 * in his own space as he stands at rest; `pole` is the way the elbow
	 * should point; `aim` is the way something held in the fist should point.
	 */
	const reach = (side: 'L' | 'R', at: THREE.Vector3, pole: THREE.Vector3, aim: THREE.Vector3) => {
		const [shoulder, elbow, wrist] = arms[side];
		const upperRest = elbow.clone().sub(shoulder);
		const lowerRest = wrist.clone().sub(elbow);
		const a = upperRest.length();
		const b = lowerRest.length();
		upperRest.normalize();
		lowerRest.normalize();
		const to = at.clone().sub(shoulder);
		const far = THREE.MathUtils.clamp(to.length(), Math.abs(a - b) + 0.01, a + b - 0.005);
		to.normalize();
		const cos = (a * a + far * far - b * b) / (2 * a * far);
		const out = pole.clone().addScaledVector(to, -pole.dot(to)).normalize();
		const bend = shoulder
			.clone()
			.addScaledVector(to, a * cos)
			.addScaledVector(out, a * Math.sqrt(Math.max(0, 1 - cos * cos)));
		const hand = shoulder.clone().addScaledVector(to, far);
		const upper = new THREE.Quaternion().setFromUnitVectors(
			upperRest,
			bend.clone().sub(shoulder).normalize()
		);
		// each turn is made on top of the one above it
		const fore = new THREE.Quaternion()
			.setFromUnitVectors(
				lowerRest.clone().applyQuaternion(upper),
				hand.clone().sub(bend).normalize()
			)
			.multiply(upper);
		const lower = upper.clone().invert().multiply(fore);
		const held = new THREE.Vector3(0, 0, 1).applyQuaternion(fore);
		const grip = new THREE.Quaternion()
			.setFromUnitVectors(held, aim.clone().normalize())
			.multiply(fore);
		return { upper, lower, wrist: fore.clone().invert().multiply(grip) };
	};
	const headAt = new THREE.Vector3();
	return {
		group,
		body,
		poser,
		bound,
		face,
		hold,
		thing,
		front,
		fist,
		reach,
		height: figure.height,
		head(target: THREE.Vector3) {
			poser.where('Head', headAt);
			headAt.y += 0.1;
			return target.copy(body.localToWorld(headAt));
		}
	};
}

const metal = (keep: Keep, colour: number, roughness = 0.3) =>
	keep(new THREE.MeshStandardMaterial({ color: colour, roughness, metalness: 0.4 }));

/** King E: out front with the microphone. */
export function createKing(
	keep: Keep,
	stars: Stars,
	stage: { y: number; z: number; reach: number }
): Performer {
	const { king, kingLegs } = stars;
	const c = cast(
		keep,
		king,
		[king.parts.head, king.parts.body, kingLegs.parts.legs, king.parts.feet],
		{ skin: 0x8f5c3c, hair: 0x0b0908, top: 0xe9e3d4, bottom: 0x14161c, shoes: 0xf4f2ec },
		{ beard: 0x0d0a09 }
	);
	const black = keep(new THREE.MeshStandardMaterial({ color: 0x0b0b0d, roughness: 0.5 }));
	const silver = metal(keep, 0xdfe4ea, 0.28);
	const gold = keep(
		new THREE.MeshStandardMaterial({
			color: 0xf2bd3c,
			roughness: 0.25,
			metalness: 0.5,
			emissive: 0x6b4208
		})
	);

	// two chains over the hoodie, the longer with a pendant
	{
		const chest = c.hold('Chest');
		const collar = c.bound('Neck').y - 0.015;
		for (const [wide, drop, thick] of [
			[0.085, 0.11, 0.0075],
			[0.105, 0.2, 0.0095]
		]) {
			const points: THREE.Vector3[] = [];
			for (let i = 0; i <= 16; i++) {
				const a = (i / 16 - 0.5) * Math.PI;
				const x = Math.sin(a) * wide;
				const y = collar - Math.cos(a) * drop;
				points.push(new THREE.Vector3(x, y, c.front(x, y) + thick));
			}
			c.thing(
				new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 40, thick, 8),
				gold,
				chest
			);
			if (drop > 0.15) {
				const y = collar - drop - 0.03;
				const pendant = c.thing(new THREE.OctahedronGeometry(0.03), gold, chest);
				pendant.scale.set(0.85, 1.2, 0.35);
				pendant.position.set(0, y, c.front(0, y) + 0.012);
			}
		}
	}

	// a wireless handheld in the right fist: tapered body, wire-mesh head
	{
		const hand = c.hold('WristR');
		const mic = new THREE.Group();
		c.thing(new THREE.CylinderGeometry(0.019, 0.015, 0.2, 20).translate(0, -0.04, 0), black, mic);
		c.thing(
			new THREE.CylinderGeometry(0.0155, 0.0155, 0.014, 20).translate(0, -0.135, 0),
			gold,
			mic
		);
		const grille = c.thing(new THREE.SphereGeometry(0.034, 24, 16), silver, mic);
		grille.position.y = 0.082;
		grille.scale.y = 1.1;
		c.thing(new THREE.CylinderGeometry(0.0345, 0.022, 0.03, 24).translate(0, 0.06, 0), silver, mic);
		// as the mesh is bound the arm is out sideways, palm down: the fist
		// closes round something that points forwards
		const wrist = c.bound('WristR');
		const knuckle = c.bound('Middle1R');
		mic.position.copy(wrist).lerp(knuckle, 0.9);
		mic.position.y -= 0.03;
		mic.rotation.x = Math.PI / 2;
		hand.add(mic);
	}

	c.body.scale.setScalar(1.86 / c.height);
	c.group.position.set(0, stage.y, stage.z);

	// three places for the microphone: at his chest between songs, at his
	// mouth, and held out over the front row
	const lips = new THREE.Vector3(0, c.bound('Head').y + 0.05, c.face.max.z - 0.045);
	const elbowOut = new THREE.Vector3(-0.75, -1, 0.15);
	const low = c.reach(
		'R',
		new THREE.Vector3(-0.17, lips.y - 0.42, 0.25),
		elbowOut,
		new THREE.Vector3(0.25, 1, 0.2)
	);
	const mouth = (() => {
		const hand = lips.clone().add(new THREE.Vector3(-0.075, -0.085, 0.125));
		return c.reach('R', hand, elbowOut, lips.clone().sub(hand));
	})();
	const out = c.reach(
		'R',
		new THREE.Vector3(-0.12, lips.y - 0.1, 0.7),
		elbowOut,
		new THREE.Vector3(0, 0.35, 1)
	);
	const turn = new THREE.Quaternion();

	// what the free arm does, a phrase at a time: shoulder, elbow, and how hard it hits the beat
	const moves: { upper: Turn; lower: Turn; pump: number }[] = [
		{ upper: [-0.75, 0.25, 0.25], lower: [-1.45, 0, 0], pump: 0.75 }, // chopping the bar out
		{ upper: [-0.3, 0, 2.5], lower: [-0.3, 0, 0], pump: 0.3 }, // hand in the air
		{ upper: [-1.45, 0.1, 0.1], lower: [-0.2, 0, 0], pump: 0.2 }, // pointing at the crowd
		{ upper: [-0.5, 0, 1.15], lower: [-0.4, 0, 0.5], pump: 0.5 } // arm wide, waving them in
	];
	const rest: Turn = [-0.12, 0, 0.1];
	let upper: Turn = [...rest];
	let lower: Turn = [-0.3, 0, 0];
	let pump = 0;
	let mic = 0; // 1 with the microphone at his mouth
	let offer = 0; // 1 holding it out to the crowd
	let stride = 0;
	let walked = 0;
	let before = 0;

	return {
		group: c.group,
		head: c.head,
		update(time, dt, pulse, cheer) {
			const rate = Math.min(1, dt * 5);
			const live = pulse.live ? 1 : 0;
			const beat = pulse.beat * live;
			const fire = Math.min(1, pulse.energy + cheer * 0.5);
			const move = cheer > 0.5 ? moves[1] : moves[Math.floor(pulse.count / 8) % moves.length];
			upper = blend(upper, live ? move.upper : rest, rate);
			lower = blend(lower, live ? move.lower : [-0.3, 0, 0], rate);
			pump = ease(pump, live ? move.pump : 0, rate);
			mic = ease(mic, live, rate);
			offer = ease(offer, cheer > 0.5 ? 1 : 0, Math.min(1, dt * 7));
			stride = ease(stride, live, Math.min(1, dt * 1.2));

			// he walks the front of the stage, and turns towards wherever he is going
			const x = Math.sin(time * 0.19) * stage.reach * stride;
			const heading = Math.cos(time * 0.19) * 0.8 * stride;
			c.group.position.set(x, stage.y, stage.z + Math.sin(time * 0.13) * 0.9 * stride);
			c.group.rotation.y = heading;
			// a step for every 0.75 m covered
			walked += Math.abs(x - before);
			before = x;
			const going = Math.min(1, Math.abs(Math.cos(time * 0.19)) * 1.4) * stride;
			const step = Math.sin((walked / 0.75) * Math.PI);

			const pose = c.poser.begin();
			// knees give on every beat
			const dip = 0.12 + beat * (0.2 + 0.16 * fire);
			for (const [side, way] of [
				['L', 1],
				['R', -1]
			] as const) {
				const swing = step * way * 0.34 * going;
				const lifted = Math.max(0, -swing) * 1.5;
				pose.turn(`UpperLeg${side}`, -dip * 0.5 + swing - lifted * 0.4, 0, way * 0.07);
				pose.turn(`LowerLeg${side}`, dip + lifted, 0, 0);
				pose.turn(`Foot${side}`, -dip * 0.5 - swing - lifted * 0.6, 0, -way * 0.07);
			}
			const look = Math.sin(time * 0.6);
			pose.turn('Hips', 0, -heading * 0.35, 0);
			pose.turn(
				'Abdomen',
				0.08 + beat * 0.12,
				look * 0.12 * live - heading * 0.25,
				Math.sin(time * 1.1) * 0.04
			);
			pose.turn('Chest', 0.04, look * 0.1 * live - heading * 0.2, 0);
			pose.turn('Neck', beat * 0.08, 0, 0);
			pose.turn('Head', -0.06 + beat * 0.16, Math.sin(time * 0.6 + 0.6) * 0.22 - heading * 0.2, 0);

			// right arm: the mic comes up to the mouth and stays there, and is
			// held out to the crowd when they are asked for noise
			for (const [bone, part] of [
				['UpperArmR', 'upper'],
				['LowerArmR', 'lower'],
				['WristR', 'wrist']
			] as const) {
				turn.copy(low[part]).slerp(mouth[part], mic).slerp(out[part], offer);
				pose.spin(bone, turn);
			}
			c.fist(pose, 'R', 1.15);
			pose.turn('Thumb1R', 0, 0.5, 0.3);

			// left arm: the phrase's gesture, punched on the beat
			const hit = beat * pump;
			pose.turn('ShoulderL', 0, 0, upper[2] > 1 ? 0.25 : 0);
			pose.turn(
				'UpperArmL',
				upper[0] - hit * 0.5,
				upper[1],
				upper[2] + (upper[2] > 1 ? -hit * 0.3 : 0)
			);
			pose.turn('LowerArmL', lower[0] + hit * 0.7, lower[1], lower[2]);
			c.fist(pose, 'L', 0.3);
			c.poser.apply();
		}
	};
}

/** The DJ, behind the decks at the back of the stage. */
export function createDj(keep: Keep, stars: Stars, at: THREE.Vector3): Performer {
	const { dj } = stars;
	const c = cast(keep, dj, [dj.parts.head, dj.parts.body, dj.parts.legs, dj.parts.feet], {
		skin: 0x744a30,
		hair: 0x0a0908,
		top: 0xefece4,
		bottom: 0x1a1b20,
		shoes: 0x15161a
	});
	const black = keep(new THREE.MeshStandardMaterial({ color: 0x0b0b0d, roughness: 0.5 }));
	// headphones, sized to his head
	{
		const head = c.hold('Head');
		const mid = c.face.getCenter(new THREE.Vector3());
		const half = (c.face.max.x - c.face.min.x) / 2;
		const top = c.height - mid.y;
		const band = c.thing(new THREE.TorusGeometry(1, 0.085, 10, 32, Math.PI), black, head);
		band.scale.set(half + 0.012, top + 0.02, half + 0.012);
		band.position.set(0, mid.y + 0.01, mid.z - 0.03);
		for (const side of [1, -1]) {
			const cup = c.thing(
				new THREE.CylinderGeometry(0.05, 0.05, 0.04, 24).rotateZ(Math.PI / 2),
				black,
				head
			);
			cup.position.set(side * (half + 0.012), mid.y + 0.01, mid.z - 0.03);
		}
	}
	c.body.scale.setScalar(1.78 / c.height);
	c.group.position.copy(at);
	let raised = 0;
	return {
		group: c.group,
		head: c.head,
		update(time, dt, pulse, cheer) {
			const live = pulse.live ? 1 : 0;
			const beat = pulse.beat * live;
			const want = live && (Math.floor(pulse.count / 16) % 2 === 1 || cheer > 0.5) ? 1 : 0;
			raised = ease(raised, want, Math.min(1, dt * 4));
			const pose = c.poser.begin();
			const dip = 0.08 + beat * 0.18;
			for (const side of ['L', 'R']) {
				pose.turn(`UpperLeg${side}`, -dip * 0.5, 0, 0);
				pose.turn(`LowerLeg${side}`, dip, 0, 0);
				pose.turn(`Foot${side}`, -dip * 0.5, 0, 0);
			}
			pose.turn('Abdomen', 0.14 + beat * 0.08, Math.sin(time * 0.5) * 0.1, 0);
			pose.turn('Chest', 0.08, 0, 0);
			pose.turn('Head', 0.1 + beat * 0.26, 0, 0);
			// one hand stays on the mixer, the other goes up with the room
			pose.turn('UpperArmR', -0.7, 0.1, -0.12);
			pose.turn('LowerArmR', -0.85 + Math.sin(time * 3) * 0.06, 0, 0);
			const up: Turn = blend([-0.7, -0.1, 0.12], [-0.3, 0, 2.55 + beat * 0.2], raised);
			pose.turn('ShoulderL', 0, 0, 0.25 * raised);
			pose.turn('UpperArmL', ...up);
			pose.turn('LowerArmL', ease(-0.85, -0.2, raised), 0, 0);
			c.poser.apply();
		}
	};
}
