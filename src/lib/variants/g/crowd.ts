import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// The crowd: thousands of people drawn as one mesh. Each is the same small
// figure, and the graphics card poses every one of them every frame: they hop
// on the beat a split second apart, sway, nod, and put their hands up as the
// room warms up. A few hold a phone in the air; everyone wears a wristband
// that blinks in the colour of the song.

export type CrowdUniforms = {
	uTime: { value: number };
	/** When the last beat landed, on the same clock as uTime. */
	uBeatAt: { value: number };
	/** How worked up the room is, 0 to 1. */
	uEnergy: { value: number };
	/** 1 while the crowd has been asked to make some noise. */
	uCheer: { value: number };
	/** 1 while a song is playing. */
	uLive: { value: number };
	uBand: { value: THREE.Color };
};

// which joint a vertex hangs from
const BODY = 0;
const ARM_A = 1; // the arm at +x
const ARM_B = 2; // the arm at -x; this one holds the phone
const HEAD = 3;
// what a vertex is made of
const CLOTH = 0;
const SKIN = 1;
const HAIR = 2;
const LEGS = 3;
const PHONE = 4;
const SHOES = 5;
const BAND = 6;

const SHOULDER_X = 0.245;
const SHOULDER_Y = 1.38;

function piece(g: THREE.BufferGeometry, joint: number, kind: number) {
	const flat = g.index ? g.toNonIndexed() : g;
	if (flat !== g) g.dispose();
	flat.deleteAttribute('uv');
	const n = flat.attributes.position.count;
	flat.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(n).fill(joint), 1));
	flat.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(n).fill(kind), 1));
	return flat;
}

/**
 * One person, 1.72 m tall, standing at the origin and facing +z. `fine` is the
 * version for people near a camera: the same figure with rounder limbs.
 */
function person(fine: boolean) {
	const parts: THREE.BufferGeometry[] = [];
	const round = (few: number, many: number) => (fine ? many : few);
	for (const side of [1, -1]) {
		const x = side * 0.095;
		parts.push(
			piece(
				new THREE.CylinderGeometry(0.09, 0.068, 0.86, round(6, 14), 1, true).translate(x, 0.45, 0),
				BODY,
				LEGS
			),
			piece(
				fine
					? new THREE.CapsuleGeometry(0.056, 0.14, 4, 12)
							.rotateX(Math.PI / 2)
							.scale(1, 0.72, 1)
							.translate(x, 0.042, 0.05)
					: new THREE.BoxGeometry(0.11, 0.075, 0.25).translate(x, 0.037, 0.045),
				BODY,
				SHOES
			)
		);
		const sx = side * SHOULDER_X;
		const joint = side > 0 ? ARM_A : ARM_B;
		parts.push(
			piece(
				fine
					? new THREE.CapsuleGeometry(0.052, 0.24, 4, 12).translate(sx, SHOULDER_Y - 0.14, 0)
					: new THREE.CylinderGeometry(0.052, 0.045, 0.3, 5, 1, true).translate(
							sx,
							SHOULDER_Y - 0.14,
							0
						),
				joint,
				CLOTH
			),
			piece(
				new THREE.CylinderGeometry(0.043, 0.036, 0.28, round(5, 12), 1, true).translate(
					sx,
					SHOULDER_Y - 0.43,
					0
				),
				joint,
				SKIN
			),
			piece(
				new THREE.SphereGeometry(0.05, round(5, 12), round(4, 8))
					.scale(0.8, 1.1, 1)
					.translate(sx, SHOULDER_Y - 0.6, 0),
				joint,
				SKIN
			)
		);
		if (side > 0) {
			parts.push(
				piece(
					new THREE.CylinderGeometry(0.046, 0.046, 0.04, round(5, 12), 1, true).translate(
						sx,
						SHOULDER_Y - 0.52,
						0
					),
					joint,
					BAND
				)
			);
		} else {
			parts.push(
				piece(
					new THREE.BoxGeometry(0.08, 0.15, 0.014).translate(sx, SHOULDER_Y - 0.69, 0.03),
					joint,
					PHONE
				)
			);
		}
	}
	parts.push(
		piece(
			new THREE.CylinderGeometry(0.205, 0.165, 0.56, round(8, 20), 1)
				.scale(1, 1, 0.6)
				.translate(0, 1.14, 0),
			BODY,
			CLOTH
		),
		piece(
			new THREE.SphereGeometry(0.205, round(8, 20), round(3, 6), 0, Math.PI * 2, 0, Math.PI / 2)
				.scale(1, 0.34, 0.6)
				.translate(0, 1.42, 0),
			BODY,
			CLOTH
		),
		piece(
			new THREE.CylinderGeometry(0.05, 0.056, 0.12, round(6, 12), 1, true).translate(0, 1.5, 0),
			BODY,
			SKIN
		),
		piece(
			new THREE.SphereGeometry(0.115, round(8, 20), round(6, 14))
				.scale(0.94, 1.1, 1)
				.translate(0, 1.625, 0),
			HEAD,
			SKIN
		),
		piece(
			new THREE.SphereGeometry(0.124, round(8, 20), round(4, 8), 0, Math.PI * 2, 0, Math.PI * 0.56)
				.scale(0.96, 1.08, 1.02)
				.translate(0, 1.64, -0.014),
			HEAD,
			HAIR
		)
	);
	if (fine) {
		// seen from this close, a pair of hips keeps the legs from looking like stilts
		parts.push(
			piece(
				new THREE.SphereGeometry(0.17, 16, 8).scale(1, 0.62, 0.62).translate(0, 0.9, 0),
				BODY,
				LEGS
			)
		);
	}
	const merged = mergeGeometries(parts)!;
	parts.forEach((g) => g.dispose());
	return merged;
}

const TINTS = [
	0x101114, 0x15161b, 0x1b1c22, 0x0d0d10, 0x23242b, 0xf0eee8, 0xe7e2d6, 0xc7352b, 0xf2c531,
	0x2f6fb5, 0x1f7a3d, 0xe85d9a, 0x7a4fd1, 0xef7d1a, 0x2bb3a3, 0x8a8f99
];
const SKINS = [0x8d5a3a, 0xa9744f, 0x6f4429, 0xc08a62, 0x7a4b2e, 0x9c6a45, 0x5e3a24];

/**
 * `spots` is x, z, x, z... for where each person stands. Everyone turns to
 * face `towards`.
 */
export function createCrowd(
	spots: Float32Array,
	towards: THREE.Vector3,
	random: () => number,
	uniforms: CrowdUniforms,
	fine = false
) {
	const count = spots.length / 2;
	const geometry = person(fine);
	const seed = new Float32Array(count * 4);
	const tint = new Float32Array(count * 3);
	const skin = new Float32Array(count * 3);
	const colour = new THREE.Color();
	for (let i = 0; i < count; i++) {
		seed.set([random(), random(), random(), random()], i * 4);
		// most of a rap crowd wears black
		const pick = random() < 0.46 ? Math.floor(random() * 5) : Math.floor(random() * TINTS.length);
		colour.setHex(TINTS[pick]).offsetHSL(0, 0, (random() - 0.5) * 0.04);
		tint.set([colour.r, colour.g, colour.b], i * 3);
		colour.setHex(SKINS[Math.floor(random() * SKINS.length)]);
		skin.set([colour.r, colour.g, colour.b], i * 3);
	}
	geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4));
	geometry.setAttribute('aTint', new THREE.InstancedBufferAttribute(tint, 3));
	geometry.setAttribute('aSkin', new THREE.InstancedBufferAttribute(skin, 3));

	const material = new THREE.MeshLambertMaterial();
	material.onBeforeCompile = (shader) => {
		Object.assign(shader.uniforms, uniforms);
		shader.vertexShader = shader.vertexShader
			.replace(
				'#include <common>',
				/* glsl */ `#include <common>
				attribute float aPart;
				attribute float aKind;
				attribute vec4 aSeed;
				attribute vec3 aTint;
				attribute vec3 aSkin;
				uniform float uTime;
				uniform float uBeatAt;
				uniform float uEnergy;
				uniform float uCheer;
				uniform float uLive;
				uniform vec3 uBand;
				varying vec3 vTone;
				varying vec3 vGlow;
				mat3 turnX( float a ) {
					float c = cos( a );
					float s = sin( a );
					return mat3( 1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c );
				}
				mat3 turnZ( float a ) {
					float c = cos( a );
					float s = sin( a );
					return mat3( c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0 );
				}`
			)
			.replace(
				'#include <beginnormal_vertex>',
				/* glsl */ `#include <beginnormal_vertex>
				// the hop: everyone leaves the ground on the beat, a moment apart
				float since = uTime - uBeatAt - aSeed.x * 0.1;
				float hop = ( since > 0.0 && since < 0.38 ) ? sin( since / 0.38 * 3.14159 ) * uLive : 0.0;
				float keen = 0.3 + 0.7 * aSeed.y;
				float roused = clamp( uEnergy * 1.15 + uCheer, 0.0, 1.0 );
				float style = aSeed.z;
				// how far up each arm is: 0 hangs, 1 reaches for the roof
				float upA = uCheer;
				float upB = uCheer;
				if ( style < 0.12 ) {
					upB += uLive * 0.9; // filming the whole thing
				} else if ( style < 0.5 ) {
					float both = smoothstep( aSeed.y * 0.5 + 0.22, aSeed.y * 0.5 + 0.46, roused );
					upA += both;
					upB += both;
				} else if ( style < 0.8 ) {
					upA += smoothstep( aSeed.y * 0.45 + 0.12, aSeed.y * 0.45 + 0.32, roused ) * ( 0.7 + 0.3 * hop );
				}
				bool isArm = aPart > 0.5 && aPart < 2.5;
				bool armA = aPart < 1.5;
				float up = clamp( armA ? upA : upB, 0.0, 1.0 );
				float wave = sin( uTime * ( 2.2 + aSeed.x * 2.0 ) + aSeed.x * 31.0 );
				float raise = -up * ( 2.5 + 0.3 * hop ) - ( 1.0 - up ) * ( 0.1 + 0.16 * hop );
				float spread = ( armA ? -1.0 : 1.0 ) * ( 0.08 + up * ( 0.2 + 0.2 * wave ) );
				mat3 arm = turnZ( spread ) * turnX( raise );
				mat3 nod = turnX( 0.05 + hop * 0.2 * ( 1.2 - keen ) );
				if ( isArm ) objectNormal = arm * objectNormal;
				if ( aPart > 2.5 ) objectNormal = nod * objectNormal;`
			)
			.replace(
				'#include <begin_vertex>',
				/* glsl */ `#include <begin_vertex>
				bool filming = style < 0.12;
				if ( isArm ) {
					vec3 pivot = vec3( armA ? ${SHOULDER_X} : -${SHOULDER_X}, ${SHOULDER_Y}, 0.0 );
					// a phone only exists in the hand of someone holding one up
					if ( aKind > 3.5 && aKind < 4.5 && !filming ) transformed = pivot;
					transformed = arm * ( transformed - pivot ) + pivot;
				}
				if ( aPart > 2.5 ) {
					vec3 neck = vec3( 0.0, 1.5, 0.0 );
					transformed = nod * ( transformed - neck ) + neck;
				}
				float tall = position.y;
				transformed.x += sin( uTime * ( 1.3 + aSeed.x * 0.9 ) + aSeed.x * 50.0 ) * ( 0.012 + 0.045 * roused ) * tall;
				transformed.z += sin( uTime * 0.7 + aSeed.w * 40.0 ) * 0.02 * tall;
				transformed.y += hop * keen * ( 0.04 + 0.34 * roused );

				vTone = aTint;
				vGlow = vec3( 0.0 );
				if ( aKind > 0.5 && aKind < 1.5 ) vTone = aSkin;
				else if ( aKind < 2.5 && aKind > 1.5 ) vTone = mix( vec3( 0.03, 0.025, 0.02 ), aSkin * 0.35, step( 0.86, aSeed.w ) );
				else if ( aKind < 3.5 && aKind > 2.5 ) vTone = mix( vec3( 0.045, 0.055, 0.09 ), aTint * 0.35, step( 0.7, aSeed.w ) );
				else if ( aKind < 4.5 && aKind > 3.5 ) {
					vTone = vec3( 0.02 );
					vGlow = vec3( 0.75, 0.86, 1.0 ) * 2.6 * max( uLive, uCheer );
				} else if ( aKind < 5.5 && aKind > 4.5 ) vTone = mix( vec3( 0.85 ), vec3( 0.06 ), step( 0.5, aSeed.w ) );
				else if ( aKind > 5.5 ) {
					// the wristband: half the room blinks on the beat, half between
					float turn = fract( ( uTime - uBeatAt ) * 1.6 + step( 0.5, aSeed.w ) * 0.5 );
					vTone = vec3( 0.1 );
					vGlow = uBand * ( 0.25 + 3.2 * smoothstep( 0.5, 0.0, turn ) ) * uLive;
				}`
			);
		shader.fragmentShader = shader.fragmentShader
			.replace('#include <common>', '#include <common>\nvarying vec3 vTone;\nvarying vec3 vGlow;')
			.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vTone;')
			.replace(
				'#include <emissivemap_fragment>',
				'#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGlow;'
			);
	};
	material.customProgramCacheKey = () => 'crowd';

	const mesh = new THREE.InstancedMesh(geometry, material, count);
	const matrix = new THREE.Matrix4();
	const at = new THREE.Vector3();
	const turn = new THREE.Quaternion();
	const size = new THREE.Vector3();
	const up = new THREE.Vector3(0, 1, 0);
	for (let i = 0; i < count; i++) {
		const x = spots[i * 2];
		const z = spots[i * 2 + 1];
		at.set(x, 0, z);
		turn.setFromAxisAngle(up, Math.atan2(towards.x - x, towards.z - z) + (random() - 0.5) * 0.5);
		const height = 0.9 + random() * 0.2;
		size.set(height * (0.94 + random() * 0.16), height, height);
		mesh.setMatrixAt(i, matrix.compose(at, turn, size));
	}
	mesh.instanceMatrix.needsUpdate = true;
	// the crowd is everywhere; never cull it as one box
	mesh.frustumCulled = false;
	return mesh;
}
