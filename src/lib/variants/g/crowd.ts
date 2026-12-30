import * as THREE from 'three';
import { assemble, createPoser, loadFigure, type Figure, type Rig } from '../figures';
import type { Pulse } from './beat';
import { CALM, DANCES, HYPED, LEAP } from './dances';

// The crowd: thousands of people, each a real jointed character (Quaternius's
// modular men and women, CC0; see static/models/README.md) wearing one of a
// dozen and a half outfits put together from their parts.
//
// Nobody is animated one by one. Every dance is worked out once, when the
// page loads, and written into a picture: one row per moment of the dance,
// three dots per bone. The graphics card then reads each person's bones out
// of that picture every frame, at the point in the bar the music has reached.
// So the whole field moves to the same beat, a hair apart, for the price of
// drawing them.

export type CrowdUniforms = {
	uTime: { value: number };
	/** Beats since the show began, counted smoothly: 12.5 is half-way to the thirteenth. */
	uBeats: { value: number };
	/** How worked up the room is, 0 to 1. Moves in steps; see `update`. */
	uEnergy: { value: number };
	/** 1 while the crowd has been asked to make some noise. */
	uCheer: { value: number };
	/** 1 while a song is playing. */
	uLive: { value: number };
	uBand: { value: THREE.Color };
	// The crowd is lit by hand rather than by the scene's lamps: thousands of
	// people under a dozen moving beams is too much to work out pixel by pixel.
	/** Where each beam that plays over the crowd comes from, where it points, and its colour. */
	uBeamAt: { value: THREE.Vector3[] };
	uBeamDir: { value: THREE.Vector3[] };
	uBeamCol: { value: THREE.Color[] };
	/** The night sky, and the moon and where it stands. */
	uSky: { value: THREE.Color };
	uMoon: { value: THREE.Color };
	uMoonFrom: { value: THREE.Vector3 };
	/** The glow of the stage on the faces turned towards it. */
	uStage: { value: THREE.Color };
};

// The bones that matter at this distance. Fingers move with the wrist and
// toes with the foot.
const BONES = [
	'Root',
	'Body',
	'Hips',
	'Abdomen',
	'Torso',
	'Chest',
	'Neck',
	'Head',
	'ShoulderL',
	'UpperArmL',
	'LowerArmL',
	'WristL',
	'ShoulderR',
	'UpperArmR',
	'LowerArmR',
	'WristR',
	'UpperLegL',
	'LowerLegL',
	'UpperLegR',
	'LowerLegR',
	'FootL',
	'FootR'
];
const FRAMES = 32; // moments in a dance; the card blends between them
const WIDTH = BONES.length * 3;
const ROWS = DANCES.length * (FRAMES + 1);
const FILM = 1; // the dance with a phone in it

// extra kinds of surface, after the ones in figures.ts
const BAND = 6;
const SCREEN = 7;
const CASE = 8;

type Sex = 0 | 1;
type Outfit = {
	sex: Sex;
	near: THREE.BufferGeometry;
	far: THREE.BufferGeometry;
	height: number;
	/** A mohawk: one or two in a crowd is a detail, a hundred is a costume party. */
	rare: boolean;
};
export type Cast = {
	outfits: Outfit[];
	poses: [THREE.DataTexture, THREE.DataTexture];
	dispose(): void;
};

/** Which of the kept bones each bone of the skeleton moves with. */
function kept(rig: Rig) {
	const { bones, names } = rig;
	return names.map((name, i) => {
		if (name.startsWith('PT')) return BONES.indexOf(`Foot${name.slice(-1)}`);
		let at = i;
		while (at >= 0) {
			const found = BONES.indexOf(names[at]);
			if (found >= 0) return found;
			at = bones.indexOf(bones[at].parent as THREE.Bone);
		}
		return 0;
	});
}

/** Every dance, every moment, every bone: the picture the card reads poses from. */
function bake(rig: Rig) {
	const poser = createPoser(rig);
	const from = BONES.map((name) => poser.index(name));
	const data = new Uint16Array(WIDTH * ROWS * 4);
	const m = new THREE.Matrix4();
	const half = THREE.DataUtils.toHalfFloat;
	DANCES.forEach((dance, clip) => {
		// one row more than there are moments: the last is the first again, so
		// the end of the bar blends into its beginning
		for (let f = 0; f <= FRAMES; f++) {
			const pose = poser.begin();
			dance(pose, (f % FRAMES) / FRAMES);
			poser.apply();
			const row = clip * (FRAMES + 1) + f;
			BONES.forEach((_, b) => {
				if (from[b] < 0) m.identity();
				else poser.matrix(from[b], m);
				const e = m.elements;
				for (let k = 0; k < 3; k++) {
					const o = (row * WIDTH + b * 3 + k) * 4;
					data[o] = half(e[k]);
					data[o + 1] = half(e[k + 4]);
					data[o + 2] = half(e[k + 8]);
					data[o + 3] = half(e[k + 12]);
				}
			});
		}
	});
	const texture = new THREE.DataTexture(data, WIDTH, ROWS, THREE.RGBAFormat, THREE.HalfFloatType);
	texture.minFilter = texture.magFilter = THREE.LinearFilter;
	texture.generateMipmaps = false;
	texture.needsUpdate = true;
	return texture;
}

type Extra = {
	position: number[];
	normal: number[];
	paint: number[];
	bone: number;
	index: number[];
};

/**
 * A phone for the right hand and a light-up band for the left wrist, each
 * given where it would sit on the figure as its mesh was bound, so that it
 * moves with the bone like the rest of the arm.
 */
function extras(rig: Rig, fine: boolean): Extra[] {
	const poser = createPoser(rig);
	const out: Extra[] = [];
	const v = new THREE.Vector3();
	const n = new THREE.Vector3();
	const m = new THREE.Matrix4();
	const back = new THREE.Matrix4();
	const turn = new THREE.Matrix3();

	// the phone: stood upright in the hand of somebody filming, then carried
	// back to where that hand was bound
	{
		const pose = poser.begin();
		DANCES[FILM](pose, 0);
		poser.apply();
		const wrist = poser.where('WristR', new THREE.Vector3());
		const elbow = poser.where('LowerArmR', new THREE.Vector3());
		const along = wrist.clone().sub(elbow).normalize();
		const hand = wrist.clone().addScaledVector(along, 0.1);
		hand.z += 0.035;
		hand.y += 0.03;
		back.copy(poser.matrix(poser.index('WristR'), m)).invert();
		turn.setFromMatrix4(back);
		const box = new THREE.BoxGeometry(0.078, 0.158, 0.012);
		const at = box.getAttribute('position');
		const facing = box.getAttribute('normal');
		const extra: Extra = {
			position: [],
			normal: [],
			paint: [],
			bone: BONES.indexOf('WristR'),
			index: []
		};
		const order = box.getIndex()!;
		// from far away only the lit side is worth drawing
		for (let i = 0; i < order.count; i += 3) {
			const a = order.getX(i);
			const screen = facing.getZ(a) < -0.5;
			if (!fine && !screen) continue;
			for (let k = 0; k < 3; k++) {
				const j = order.getX(i + k);
				v.fromBufferAttribute(at, j).add(hand).applyMatrix4(back);
				n.fromBufferAttribute(facing, j).applyMatrix3(turn).normalize();
				extra.index.push(extra.position.length / 3);
				extra.position.push(v.x, v.y, v.z);
				extra.normal.push(n.x, n.y, n.z);
				extra.paint.push(screen ? SCREEN : CASE);
			}
		}
		box.dispose();
		out.push(extra);
	}

	// the wristband: a ring round the left forearm, just above the hand
	{
		const pose = poser.begin();
		void pose;
		poser.apply();
		const i = poser.index('WristL');
		back.copy(poser.matrix(i, m)).invert();
		turn.setFromMatrix4(back);
		const wrist = poser.where('WristL', new THREE.Vector3());
		const elbow = poser.where('LowerArmL', new THREE.Vector3());
		const along = wrist.clone().sub(elbow).normalize();
		const ring = new THREE.CylinderGeometry(0.047, 0.047, 0.034, fine ? 10 : 4, 1, true);
		ring.applyQuaternion(
			new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), along)
		);
		const middle = wrist.clone().addScaledVector(along, -0.035);
		const at = ring.getAttribute('position');
		const facing = ring.getAttribute('normal');
		const extra: Extra = {
			position: [],
			normal: [],
			paint: [],
			bone: BONES.indexOf('WristL'),
			index: []
		};
		for (let j = 0; j < at.count; j++) {
			v.fromBufferAttribute(at, j).add(middle).applyMatrix4(back);
			n.fromBufferAttribute(facing, j).applyMatrix3(turn).normalize();
			extra.position.push(v.x, v.y, v.z);
			extra.normal.push(n.x, n.y, n.z);
			extra.paint.push(BAND);
		}
		const order = ring.getIndex()!;
		for (let j = 0; j < order.count; j++) extra.index.push(order.getX(j));
		ring.dispose();
		out.push(extra);
	}
	return out;
}

/**
 * Four parts made into one person the crowd's shader can draw: each corner
 * knows the two bones it hangs from (one, far away) and what it is made of.
 */
function dress(figures: Figure[], add: Extra[], two: boolean) {
	const [head, body, legs, feet] = figures;
	const base = assemble([head.parts.head, body.parts.body, legs.parts.legs, feet.parts.feet]);
	const map = kept(head.rig);
	const at = base.getAttribute('position');
	const facing = base.getAttribute('normal');
	const colour = base.getAttribute('color');
	const what = base.getAttribute('paint');
	const joints = base.getAttribute('skinIndex');
	const weights = base.getAttribute('skinWeight');
	const more = add.reduce((sum, e) => sum + e.position.length / 3, 0);
	const count = at.count + more;
	const position = new Float32Array(count * 3);
	const normal = new Float32Array(count * 3);
	const tone = new Float32Array(count * 3);
	const paint = new Float32Array(count);
	const rig = new Float32Array(count * 3);
	position.set(at.array as Float32Array);
	normal.set(facing.array as Float32Array);
	tone.set(colour.array as Float32Array);
	paint.set(what.array as Float32Array);
	const share = new Float32Array(BONES.length);
	for (let i = 0; i < at.count; i++) {
		share.fill(0);
		for (let k = 0; k < 4; k++) share[map[joints.getComponent(i, k)]] += weights.getComponent(i, k);
		let first = 0;
		let second = -1;
		for (let b = 1; b < share.length; b++) if (share[b] > share[first]) first = b;
		for (let b = 0; b < share.length; b++)
			if (b !== first && share[b] > 0 && (second < 0 || share[b] > share[second])) second = b;
		if (!two || second < 0) rig.set([first, first, 1], i * 3);
		else rig.set([first, second, share[first] / (share[first] + share[second])], i * 3);
	}
	const index = Array.from(base.getIndex()!.array);
	let next = at.count;
	for (const e of add) {
		position.set(e.position, next * 3);
		normal.set(e.normal, next * 3);
		paint.set(e.paint, next);
		for (let i = 0; i < e.paint.length; i++) rig.set([e.bone, e.bone, 1], (next + i) * 3);
		for (const i of e.index) index.push(next + i);
		next += e.paint.length;
	}
	base.dispose();
	const geometry = new THREE.BufferGeometry();
	geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
	geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
	geometry.setAttribute('aTone', new THREE.BufferAttribute(tone, 3));
	geometry.setAttribute('aPaint', new THREE.BufferAttribute(paint, 1));
	geometry.setAttribute('aRig', new THREE.BufferAttribute(rig, 3));
	geometry.setIndex(index);
	return geometry;
}

// head, body, legs, feet: which character each part is borrowed from
const MEN = [
	['hoodie', 'hoodie', 'casual', 'hoodie'],
	['hoodie', 'hoodie', 'hoodie', 'hoodie'],
	['casual', 'casual', 'casual', 'casual'],
	['casual', 'casual', 'hoodie', 'casual'],
	['punk', 'punk', 'punk', 'punk'],
	['beach', 'beach', 'beach', 'hoodie'],
	['suit', 'hoodie', 'punk', 'punk'],
	['casual', 'casual', 'worker', 'worker'],
	['beach', 'hoodie', 'worker', 'punk'],
	['suit', 'casual', 'suit', 'casual']
];
const WOMEN = [
	['rocker', 'rocker', 'rocker', 'rocker'],
	['jacket', 'jacket', 'jacket', 'jacket'],
	['dress', 'dress', 'dress', 'dress'],
	['rocker', 'jacket', 'rocker', 'rocker'],
	['jacket', 'rocker', 'jacket', 'jacket'],
	['dress', 'jacket', 'jacket', 'rocker']
];

/** Loads the characters and works out every dance. `light` is for phones: fewer outfits. */
export async function loadCast(base: string, light: boolean): Promise<Cast> {
	const men = light ? MEN.slice(0, 5) : MEN;
	const women = light ? WOMEN.slice(0, 3) : WOMEN;
	const names = [...new Set([...men, ...women].flat())];
	const load = async (tier: string) =>
		new Map(
			await Promise.all(
				names.map(
					async (name) =>
						[name, await loadFigure(`${base}/models/people/${name}-${tier}.glb`)] as const
				)
			)
		);
	const [lite, far] = await Promise.all([load('lite'), load('far')]);
	const rigs = [lite.get(men[0][0])!.rig, lite.get(women[0][0])!.rig];
	const poses: [THREE.DataTexture, THREE.DataTexture] = [bake(rigs[0]), bake(rigs[1])];
	const outfits: Outfit[] = [];
	([men, women] as const).forEach((list, sex) => {
		const fine = extras(rigs[sex], true);
		const rough = extras(rigs[sex], false);
		for (const recipe of list) {
			const near = recipe.map((name) => lite.get(name)!);
			outfits.push({
				sex: sex as Sex,
				near: dress(near, fine, true),
				far: dress(
					recipe.map((name) => far.get(name)!),
					rough,
					false
				),
				height: near[0].height,
				rare: recipe[0] === 'punk' || recipe[0] === 'rocker'
			});
		}
	});
	return {
		outfits,
		poses,
		dispose() {
			poses.forEach((p) => p.dispose());
			outfits.forEach((o) => {
				o.near.dispose();
				o.far.dispose();
			});
		}
	};
}

const TOPS = [
	0x101114, 0x15161b, 0x1b1c22, 0x0d0d10, 0x23242b, 0xf0eee8, 0xe7e2d6, 0xc7352b, 0xf2c531,
	0x2f6fb5, 0x1f7a3d, 0xe85d9a, 0x7a4fd1, 0xef7d1a, 0x2bb3a3, 0x8a8f99
];
const BOTTOMS = [0x1a2233, 0x0e0f13, 0x24324d, 0x2b2d33, 0x15171c, 0x3b4a66, 0x6b5a3e, 0x4a4d55];
const SKINS = [0x8d5a3a, 0xa9744f, 0x6f4429, 0xc08a62, 0x7a4b2e, 0x9c6a45, 0x5e3a24];

function material(uniforms: CrowdUniforms, poses: THREE.DataTexture, two: boolean) {
	const beams = uniforms.uBeamAt.value.length;
	const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
	m.onBeforeCompile = (shader) => {
		Object.assign(shader.uniforms, uniforms, { uPoses: { value: poses } });
		shader.vertexShader = shader.vertexShader
			.replace(
				'#include <common>',
				/* glsl */ `#include <common>
				attribute vec3 aTone;
				attribute float aPaint;
				attribute vec3 aRig;
				attribute vec4 aPlace;
				attribute vec4 aDance;
				attribute vec4 aSeed;
				attribute vec3 aTop;
				attribute vec3 aBottom;
				attribute vec3 aSkin;
				uniform sampler2D uPoses;
				uniform float uTime;
				uniform float uBeats;
				uniform float uEnergy;
				uniform float uCheer;
				uniform float uLive;
				uniform vec3 uBand;
				uniform vec3 uBeamAt[ ${beams} ];
				uniform vec3 uBeamDir[ ${beams} ];
				uniform vec3 uBeamCol[ ${beams} ];
				uniform vec3 uSky;
				uniform vec3 uMoon;
				uniform vec3 uMoonFrom;
				uniform vec3 uStage;
				varying vec3 vLight;
				varying vec3 vTone;
				varying vec3 vGlow;
				// which rows of the pose picture this person is reading, and how
				// much of each: the calm dance, the worked-up one, the leap
				vec3 danceRow;
				vec3 danceShare;
				void bone( float which, float share, inout vec4 r0, inout vec4 r1, inout vec4 r2 ) {
					float u = ( which * 3.0 + 0.5 ) / ${WIDTH}.0;
					for ( int k = 0; k < 3; k ++ ) {
						float w = danceShare[ k ] * share;
						if ( w < 0.002 ) continue;
						r0 += texture2D( uPoses, vec2( u, danceRow[ k ] ) ) * w;
						r1 += texture2D( uPoses, vec2( u + 1.0 / ${WIDTH}.0, danceRow[ k ] ) ) * w;
						r2 += texture2D( uPoses, vec2( u + 2.0 / ${WIDTH}.0, danceRow[ k ] ) ) * w;
					}
				}`
			)
			.replace(
				'#include <begin_vertex>',
				/* glsl */ `#include <begin_vertex>
				// where in the two-beat bar this person is: a touch behind the
				// beat, each by their own amount, and all over the place when
				// nothing is playing
				float lag = aDance.z + ( 1.0 - uLive ) * aSeed.x * 2.0;
				float bar = fract( ( uBeats - lag ) * 0.5 );
				float roused = smoothstep( aDance.w - 0.03, aDance.w + 0.03, uEnergy );
				float leap = smoothstep( aSeed.y * 0.7, aSeed.y * 0.7 + 0.25, uCheer );
				danceRow = ( vec3( aDance.x, aDance.y, ${LEAP}.0 ) * ${FRAMES + 1}.0 + bar * ${FRAMES}.0 + 0.5 ) / ${ROWS}.0;
				danceShare = vec3( ( 1.0 - roused ) * ( 1.0 - leap ), roused * ( 1.0 - leap ), leap );
				danceShare /= danceShare.x + danceShare.y + danceShare.z;
				vec4 r0 = vec4( 0.0 );
				vec4 r1 = vec4( 0.0 );
				vec4 r2 = vec4( 0.0 );
				bone( aRig.x, aRig.z, r0, r1, r2 );
				${two ? 'if ( aRig.z < 0.998 ) bone( aRig.y, 1.0 - aRig.z, r0, r1, r2 );' : ''}
				vec4 bound = vec4( position, 1.0 );
				vec3 posed = vec3( dot( r0, bound ), dot( r1, bound ), dot( r2, bound ) );
				vec3 turned = normalize( vec3( dot( r0.xyz, normal ), dot( r1.xyz, normal ), dot( r2.xyz, normal ) ) );
				// a phone only exists in the hand of someone filming
				bool phone = aPaint > 6.5;
				if ( phone && abs( aDance.x - ${FILM}.0 ) > 0.5 ) posed = vec3( 0.0, -40.0, 0.0 );
				// half the room is the mirror image of the other half
				float way = sign( aPlace.w );
				posed.x *= way;
				turned.x *= way;
				float c = cos( aPlace.z );
				float s = sin( aPlace.z );
				transformed = vec3( posed.x * c + posed.z * s, posed.y, posed.z * c - posed.x * s ) * abs( aPlace.w );
				transformed.xz += aPlace.xy;
				vec3 facing = vec3( turned.x * c + turned.z * s, turned.y, turned.z * c - turned.x * s );

				vTone = aTone;
				vGlow = vec3( 0.0 );
				if ( aPaint > 0.5 && aPaint < 1.5 ) vTone = aSkin;
				else if ( aPaint < 2.5 && aPaint > 1.5 ) {
					// hair: black, nearly black, and now and then out of a bottle
					vTone = mix( vec3( 0.012, 0.01, 0.009 ), aSkin * 0.22, step( 0.72, aSeed.w ) );
					if ( aSeed.z > 0.94 ) vTone = mix( vec3( 0.55, 0.09, 0.3 ), vec3( 0.7, 0.55, 0.2 ), step( 0.97, aSeed.z ) );
				}
				else if ( aPaint < 3.5 && aPaint > 2.5 ) vTone = aTop;
				else if ( aPaint < 4.5 && aPaint > 3.5 ) vTone = aBottom;
				else if ( aPaint < 5.5 && aPaint > 4.5 ) vTone = mix( vec3( 0.8 ), vec3( 0.03 ), step( 0.45, aSeed.w ) );
				else if ( aPaint < 6.5 && aPaint > 5.5 ) {
					// the wristband: half the room blinks on the beat, half between
					float blink = fract( uBeats + step( 0.5, aSeed.w ) * 0.5 );
					vTone = vec3( 0.1 );
					vGlow = uBand * ( 0.25 + 3.4 * smoothstep( 0.5, 0.0, blink ) ) * uLive;
				}
				else if ( aPaint < 7.5 && aPaint > 6.5 ) {
					vTone = vec3( 0.02 );
					vGlow = vec3( 0.75, 0.86, 1.0 ) * 2.6 * max( uLive, uCheer );
				}
				else if ( aPaint > 7.5 ) vTone = vec3( 0.02 );

				// light: the sky, the moon, every beam that lands here, and the stage
				vec3 at = transformed;
				vec3 lit = uSky * ( 0.55 + 0.45 * facing.y ) + uMoon * max( dot( facing, uMoonFrom ), 0.0 );
				for ( int i = 0; i < ${beams}; i ++ ) {
					vec3 ray = normalize( at - uBeamAt[ i ] );
					float pool = smoothstep( 0.984, 0.9975, dot( ray, uBeamDir[ i ] ) );
					lit += uBeamCol[ i ] * pool * max( dot( facing, -ray ) * 0.65 + 0.35, 0.0 );
				}
				vec3 stage = vec3( 0.0, 7.0, -4.0 ) - at;
				float reach = length( stage );
				lit += uStage * max( dot( facing, stage / reach ) * 0.8 + 0.2, 0.0 ) * ( 22.0 / ( 22.0 + reach ) );
				vLight = lit;`
			);
		shader.fragmentShader = shader.fragmentShader
			.replace(
				'#include <common>',
				'#include <common>\nvarying vec3 vTone;\nvarying vec3 vGlow;\nvarying vec3 vLight;'
			)
			.replace(
				'#include <color_fragment>',
				'#include <color_fragment>\ndiffuseColor.rgb = vTone * vLight + vGlow;'
			);
	};
	m.customProgramCacheKey = () => `crowd${beams}${two ? 'two' : 'one'}`;
	return m;
}

const STEP = 0.08; // the room warms up a notch at a time

export type Crowd = {
	group: THREE.Group;
	/** Keeps the dance on the beat. Call once a frame. */
	update(time: number, dt: number, pulse: Pulse): void;
	dispose(): void;
};

/**
 * `near` and `far` are x, z, x, z... for where each person stands: the ones a
 * camera can get close to, and everyone else. They all turn to face `towards`.
 */
export function createCrowd(
	cast: Cast,
	near: ArrayLike<number>,
	far: ArrayLike<number>,
	towards: THREE.Vector3,
	random: () => number,
	uniforms: CrowdUniforms
): Crowd {
	const group = new THREE.Group();
	const made: { dispose(): void }[] = [];
	const colour = new THREE.Color();
	const pick = <T>(list: T[]) => list[Math.floor(random() * list.length)];

	for (const [spots, fine] of [
		[near, true],
		[far, false]
	] as const) {
		const materials = cast.poses.map((p) => material(uniforms, p, fine));
		made.push(...materials);
		// who wears what
		const wearing: number[][] = cast.outfits.map(() => []);
		for (let i = 0; i < spots.length / 2; i++) {
			let o = Math.floor(random() * cast.outfits.length);
			while (cast.outfits[o].rare && random() < 0.75)
				o = Math.floor(random() * cast.outfits.length);
			wearing[o].push(i);
		}
		cast.outfits.forEach((outfit, o) => {
			const who = wearing[o];
			if (!who.length) return;
			const count = who.length;
			const place = new Float32Array(count * 4);
			const dance = new Float32Array(count * 4);
			const seed = new Float32Array(count * 4);
			const top = new Float32Array(count * 3);
			const bottom = new Float32Array(count * 3);
			const skin = new Float32Array(count * 3);
			who.forEach((spot, i) => {
				const x = spots[spot * 2];
				const z = spots[spot * 2 + 1];
				const size = ((0.94 + random() * 0.13) * (outfit.sex ? 1.63 : 1.75)) / outfit.height;
				place.set(
					[
						x,
						z,
						Math.atan2(towards.x - x, towards.z - z) + (random() - 0.5) * 0.5,
						random() < 0.5 ? -size : size
					],
					i * 4
				);
				// one in eleven films the whole thing, and most of those never stop
				const films = random() < 0.09;
				dance.set(
					[
						films ? FILM : CALM[0],
						films && random() < 0.7 ? FILM : pick(HYPED),
						random() * 0.11,
						STEP * (0.5 + Math.floor(random() * random() * 9))
					],
					i * 4
				);
				seed.set([random(), random(), random(), random()], i * 4);
				// most of a rap crowd wears black
				colour
					.setHex(random() < 0.46 ? TOPS[Math.floor(random() * 5)] : pick(TOPS))
					.offsetHSL(0, 0, (random() - 0.5) * 0.04);
				top.set([colour.r, colour.g, colour.b], i * 3);
				colour.setHex(pick(BOTTOMS)).offsetHSL(0, 0, (random() - 0.5) * 0.03);
				bottom.set([colour.r, colour.g, colour.b], i * 3);
				colour.setHex(pick(SKINS));
				skin.set([colour.r, colour.g, colour.b], i * 3);
			});
			const shape = fine ? outfit.near : outfit.far;
			const geometry = new THREE.InstancedBufferGeometry();
			geometry.setIndex(shape.getIndex());
			for (const name of ['position', 'normal', 'aTone', 'aPaint', 'aRig'])
				geometry.setAttribute(name, shape.getAttribute(name));
			geometry.setAttribute('aPlace', new THREE.InstancedBufferAttribute(place, 4));
			geometry.setAttribute('aDance', new THREE.InstancedBufferAttribute(dance, 4));
			geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4));
			geometry.setAttribute('aTop', new THREE.InstancedBufferAttribute(top, 3));
			geometry.setAttribute('aBottom', new THREE.InstancedBufferAttribute(bottom, 3));
			geometry.setAttribute('aSkin', new THREE.InstancedBufferAttribute(skin, 3));
			geometry.instanceCount = count;
			const mesh = new THREE.Mesh(geometry, materials[outfit.sex]);
			// the crowd is everywhere; never cull it as one box
			mesh.frustumCulled = false;
			group.add(mesh);
			made.push(geometry);
		});
	}

	let beats = 0;
	let level = 0;
	return {
		group,
		update(time, dt, pulse) {
			// Count beats smoothly, and lean towards the last one heard so the
			// knees give when the kick lands.
			const every = pulse.every > 0.2 ? pulse.every : 0.64;
			beats += (dt / every) * (pulse.live ? 1 : 0.45);
			if (pulse.live) {
				const off = (time - pulse.at) / every - beats;
				beats += (off - Math.round(off)) * Math.min(1, dt * 6);
			}
			uniforms.uBeats.value = beats;
			// The room warms up a notch at a time, and each notch is taken
			// quickly. Everyone has a notch at which they join in; between
			// notches nobody is caught half-way into a new dance.
			const want = pulse.live ? Math.min(1, pulse.energy * 1.2) : 0;
			if (Math.abs(want - level) > STEP * 0.8) level = Math.round(want / STEP) * STEP;
			const shown = uniforms.uEnergy.value;
			const most = (STEP / 0.3) * dt;
			uniforms.uEnergy.value = shown + THREE.MathUtils.clamp(level - shown, -most, most);
		},
		dispose() {
			made.forEach((x) => x.dispose());
		}
	};
}
