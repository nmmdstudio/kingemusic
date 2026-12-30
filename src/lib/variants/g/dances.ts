import type { Pose } from '../figures';

// What the crowd does. Each dance is two beats long and loops: `t` runs from
// 0 to 1, with a beat landing at 0 and another at 0.5. Knees give on the beat
// and straighten between, the way a room bounces.
//
// Turns are about the figure's own axes (see figures.ts): x to its left, y up,
// z forwards. About x, a negative turn swings a hanging limb forwards; about
// z, a positive turn lifts the left arm out sideways and a negative one the
// right.

export type Dance = (pose: Pose, t: number) => void;

const TAU = Math.PI * 2;
/** 1 on each beat, 0 half-way to the next. */
const dip = (t: number, sharp = 1.6) => Math.pow(0.5 + 0.5 * Math.cos(TAU * 2 * t), sharp);
/** One slow swing, left then right, over the two beats. */
const swing = (t: number) => Math.sin(TAU * t);

/** Bend both knees by `bend` radians, feet flat. */
function knees(pose: Pose, bend: number, apart = 0.05) {
	for (const [side, out] of [
		['L', apart],
		['R', -apart]
	] as const) {
		pose.turn(`UpperLeg${side}`, -bend * 0.5, 0, out);
		pose.turn(`LowerLeg${side}`, bend, 0, 0);
		pose.turn(`Foot${side}`, -bend * 0.5, 0, -out);
	}
}

/** An arm hanging loose, elbow a little bent, swinging with the bounce. */
function loose(pose: Pose, side: 'L' | 'R', give: number) {
	const out = side === 'L' ? 1 : -1;
	pose.turn(`UpperArm${side}`, -0.08 - give * 0.16, 0, out * 0.07);
	pose.turn(`LowerArm${side}`, -0.3 - give * 0.3, 0, 0);
}

/** Nodding along, hands down: what a room does before it warms up. */
export const groove: Dance = (pose, t) => {
	const d = dip(t);
	const s = swing(t);
	knees(pose, 0.1 + 0.2 * d);
	pose.turn('Hips', 0, 0.05 * s, 0.03 * s);
	pose.turn('Abdomen', 0.03 + 0.04 * d, 0, -0.03 * s);
	pose.turn('Chest', 0.02, -0.05 * s, 0);
	pose.turn('Head', 0.04 + 0.13 * dip(t - 0.02), 0, 0.02 * s);
	loose(pose, 'L', d);
	loose(pose, 'R', d);
};

/** The same, deeper, elbows up: the whole body in it. */
export const bounce: Dance = (pose, t) => {
	const d = dip(t);
	const s = swing(t);
	knees(pose, 0.22 + 0.5 * d, 0.08);
	pose.turn('Hips', 0.04, 0.1 * s, 0.05 * s);
	pose.turn('Abdomen', 0.1 + 0.1 * d, 0, -0.04 * s);
	pose.turn('Chest', 0.06, -0.12 * s, 0);
	pose.turn('Head', 0.05 + 0.22 * d, 0, 0);
	for (const [side, out] of [
		['L', 1],
		['R', -1]
	] as const) {
		pose.turn(`UpperArm${side}`, -0.45 - 0.2 * d, 0, out * 0.3);
		pose.turn(`LowerArm${side}`, -1.35 + 0.35 * d, 0, 0);
	}
};

/** One hand in the air, chopping the beat: the hip hop wave. */
export const wave: Dance = (pose, t) => {
	const d = dip(t);
	const s = swing(t);
	knees(pose, 0.16 + 0.36 * d, 0.07);
	pose.turn('Hips', 0, 0.12, 0.04 * s);
	pose.turn('Abdomen', 0.06 + 0.06 * d, 0.06, 0);
	pose.turn('Chest', 0.03, 0.1, -0.05);
	pose.turn('Head', 0.02 + 0.14 * d, -0.1, 0);
	pose.turn('ShoulderR', 0, 0, -0.25);
	pose.turn('UpperArmR', -0.5 + 0.1 * s, 0, -2.25);
	pose.turn('LowerArmR', -0.35 - 0.75 * d, 0, 0);
	pose.turn('WristR', -0.5 * d, 0, 0);
	loose(pose, 'L', d);
};

/** Both arms up, swaying together from side to side. */
export const sway: Dance = (pose, t) => {
	const d = dip(t);
	const s = swing(t);
	knees(pose, 0.12 + 0.26 * d, 0.07);
	pose.turn('Hips', 0, 0, 0.07 * s);
	pose.turn('Abdomen', 0.02, 0, -0.08 * s);
	pose.turn('Chest', -0.04, 0, -0.1 * s);
	pose.turn('Head', -0.08 + 0.08 * d, 0, -0.05 * s);
	pose.turn('ShoulderL', 0, 0, 0.3);
	pose.turn('ShoulderR', 0, 0, -0.3);
	pose.turn('UpperArmL', -0.25, 0, 2.3 - 0.32 * s);
	pose.turn('UpperArmR', -0.25, 0, -2.3 - 0.32 * s);
	pose.turn('LowerArmL', -0.3, 0, 0.2 * s);
	pose.turn('LowerArmR', -0.3, 0, 0.2 * s);
};

/** Hands over the head, clapping on every beat. */
export const clap: Dance = (pose, t) => {
	const d = dip(t, 2.4);
	knees(pose, 0.12 + 0.28 * d, 0.07);
	pose.turn('Abdomen', 0.02 + 0.04 * d, 0, 0);
	pose.turn('Chest', -0.05, 0, 0);
	pose.turn('Head', -0.1 + 0.1 * d, 0, 0);
	const open = 0.62 * (1 - d);
	pose.turn('ShoulderL', 0, 0, 0.3);
	pose.turn('ShoulderR', 0, 0, -0.3);
	pose.turn('UpperArmL', -0.3, 0, 2.5 - open);
	pose.turn('UpperArmR', -0.3, 0, -2.5 + open);
	pose.turn('LowerArmL', -0.2, 0, 0.75 - open * 0.6);
	pose.turn('LowerArmR', -0.2, 0, -0.75 + open * 0.6);
};

/** A fist thrown at the roof on the beat, leaning into it. */
export const pump: Dance = (pose, t) => {
	const d = dip(t, 2.2);
	const s = swing(t);
	knees(pose, 0.2 + 0.42 * d, 0.09);
	pose.turn('Hips', 0, -0.16, 0.03 * s);
	pose.turn('Abdomen', 0.1 + 0.08 * d, -0.06, 0);
	pose.turn('Chest', 0.05, -0.12, 0.05);
	pose.turn('Head', 0.04 + 0.18 * d, 0.14, 0);
	pose.turn('ShoulderL', 0, 0, 0.2 * (1 - d));
	pose.turn('UpperArmL', -1.2 - 1.25 * (1 - d), 0, 0.3);
	pose.turn('LowerArmL', -1.9 * d - 0.15, 0, 0);
	pose.turn('UpperArmR', -0.35, 0, -0.2);
	pose.turn('LowerArmR', -1.1 + 0.2 * d, 0, 0);
};

/** Filming the whole thing: one arm up and steady, the rest barely moving. */
export const film: Dance = (pose, t) => {
	const d = dip(t);
	const s = swing(t);
	knees(pose, 0.06 + 0.1 * d);
	pose.turn('Hips', 0, 0, 0.02 * s);
	pose.turn('Chest', -0.04, 0.05, 0);
	pose.turn('Head', -0.14, 0.04, 0);
	pose.turn('ShoulderR', 0, 0, -0.2);
	pose.turn('UpperArmR', -2.15, 0, -0.32 + 0.02 * s);
	pose.turn('LowerArmR', -0.75, 0, 0);
	pose.turn('WristR', 0.5, 0, 0);
	loose(pose, 'L', d * 0.5);
};

/** Asked to make some noise: off the ground on every beat, arms at the sky. */
export const leap: Dance = (pose, t) => {
	const beat = (t * 2) % 1;
	const d = dip(t, 2);
	// crouch on the beat, in the air half-way to the next
	const air = Math.pow(Math.max(0, Math.sin(Math.PI * beat)), 1.5);
	knees(pose, 0.1 + 0.6 * d, 0.08);
	pose.lift = 0.3 * air;
	pose.turn('Abdomen', 0.05 * d - 0.06 * air, 0, 0);
	pose.turn('Chest', -0.1 * air, 0, 0);
	pose.turn('Head', -0.22 * air + 0.08 * d, 0, 0);
	const shake = Math.sin(TAU * t * 4) * 0.12;
	pose.turn('ShoulderL', 0, 0, 0.3);
	pose.turn('ShoulderR', 0, 0, -0.3);
	pose.turn('UpperArmL', -0.3 - 0.2 * d, 0, 2.2 + 0.35 * air + shake);
	pose.turn('UpperArmR', -0.3 - 0.2 * d, 0, -2.2 - 0.35 * air + shake);
	pose.turn('LowerArmL', -0.25 - 0.5 * d, 0, 0);
	pose.turn('LowerArmR', -0.25 - 0.5 * d, 0, 0);
};

/** Calm ones first, then the ones a warmed-up room does, then the leap. */
export const DANCES: Dance[] = [groove, film, bounce, wave, sway, clap, pump, leap];
export const CALM = [0, 1];
export const HYPED = [2, 3, 4, 5, 6];
export const LEAP = 7;
