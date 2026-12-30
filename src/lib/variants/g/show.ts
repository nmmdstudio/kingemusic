import * as THREE from 'three';
import {
	canvasTexture,
	createFinish,
	earthTexture,
	foliage,
	frondTexture,
	glowTexture,
	planar,
	skyDome
} from '../b/look';
import { palm } from '../b/models';
import { createDj, createKing, type Stars } from './artist';
import type { Pulse } from './beat';
import { createCrowd, type Cast, type Crowd, type CrowdUniforms } from './crowd';

// King E, live: an open-air stage at night, a few thousand people in front of
// it, and a lighting rig that plays along. Everything that moves takes its
// time from the beat of the song (see beat.ts) and its colour from the cover.

export type ShowSong = { title: string; cover: string };

export const CAMERAS = ['In the crowd', 'Front row', 'On stage', 'Crane', 'Wide'] as const;

export type Show = {
	/** Put a song on: its cover goes up on the wall and the rig takes its colour. */
	setSong(index: number): void;
	setCamera(index: number): void;
	/** Let the show cut between cameras by itself, every eight beats. */
	setAuto(on: boolean): void;
	/** Hands up, confetti. */
	cheer(): void;
	/** Where the pointer is, -1 to 1 each way: the camera glances that way. */
	glance(x: number, y: number): void;
	resize(): void;
	setRunning(on: boolean): void;
	dispose(): void;
};

type Options = {
	songs: ShowSong[];
	/** Photographs of him, for the screens beside the stage. */
	photos: string[];
	pulse: Pulse;
	/** Called once a frame, before anything reads the pulse. */
	tick(now: number, dt: number): void;
	spectrum(size: number): number[];
	onCut(camera: number): void;
	/** Phones: a smaller crowd, fewer lights. */
	light: boolean;
	reducedMotion: boolean;
};

const STAGE_W = 30;
const DECK = 1.8; // how high the stage stands
const DEPTH = 12;
const WALL = { w: 22, h: 9, y: 7.1, z: -DEPTH + 1.05 };
const FOH = { x: 0, z: 40 }; // the mixing tower in the middle of the field

function seeded(seed: number) {
	return () => {
		seed |= 0;
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** The colour a cover mostly is, pushed bright enough to light a stage with. */
function stageColour(image: CanvasImageSource, into: THREE.Color) {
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
		const weight = 0.05 + ((max - min) / 255) ** 1.5;
		r += d[i] * weight;
		g += d[i + 1] * weight;
		b += d[i + 2] * weight;
		w += weight;
	}
	into.setRGB(r / w / 255, g / w / 255, b / w / 255, THREE.SRGBColorSpace);
	const hsl = { h: 0, s: 0, l: 0 };
	into.getHSL(hsl);
	// a grey cover gets a warm white rig; anything else is turned right up
	if (hsl.s < 0.12) into.setHSL(0.09, 0.5, 0.6);
	else into.setHSL(hsl.h, Math.min(1, hsl.s * 1.5 + 0.25), 0.56);
	return into;
}

function latticeTexture() {
	const t = canvasTexture(256, 256, (ctx) => {
		ctx.clearRect(0, 0, 256, 256);
		ctx.strokeStyle = '#fff';
		ctx.lineCap = 'round';
		ctx.lineWidth = 26;
		ctx.beginPath();
		ctx.moveTo(0, 13);
		ctx.lineTo(256, 13);
		ctx.moveTo(0, 243);
		ctx.lineTo(256, 243);
		ctx.stroke();
		ctx.lineWidth = 15;
		ctx.beginPath();
		ctx.moveTo(0, 18);
		ctx.lineTo(128, 238);
		ctx.lineTo(256, 18);
		ctx.stroke();
	});
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	return t;
}

function grilleTexture() {
	const t = canvasTexture(128, 128, (ctx) => {
		ctx.fillStyle = '#2a2b30';
		ctx.fillRect(0, 0, 128, 128);
		ctx.fillStyle = '#0b0b0d';
		for (let y = 0; y < 128; y += 8) {
			for (let x = (y / 8) % 2 ? 4 : 0; x < 128; x += 8) {
				ctx.beginPath();
				ctx.arc(x + 2, y + 2, 2.4, 0, 7);
				ctx.fill();
			}
		}
		ctx.strokeStyle = '#3a3b42';
		ctx.lineWidth = 5;
		ctx.strokeRect(2, 2, 124, 124);
	});
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	return t;
}

function skylineTexture(random: () => number) {
	const t = canvasTexture(2048, 256, (ctx) => {
		ctx.clearRect(0, 0, 2048, 256);
		let x = 0;
		while (x < 2048) {
			const w = 26 + random() * 70;
			const h = 30 + random() * 150;
			ctx.fillStyle = '#07070d';
			ctx.fillRect(x, 256 - h, w, h);
			for (let wy = 256 - h + 8; wy < 250; wy += 11) {
				for (let wx = x + 5; wx < x + w - 6; wx += 9) {
					if (random() < 0.22) {
						ctx.fillStyle = random() < 0.8 ? 'rgba(255,206,128,0.8)' : 'rgba(150,200,255,0.75)';
						ctx.fillRect(wx, wy, 4, 5);
					}
				}
			}
			x += w + random() * 10;
		}
	});
	t.wrapS = THREE.RepeatWrapping;
	return t;
}

/** What the wall shows before a song is chosen. */
function bannerTexture() {
	return canvasTexture(1024, 1024, (ctx) => {
		ctx.fillStyle = '#050506';
		ctx.fillRect(0, 0, 1024, 1024);
		ctx.fillStyle = '#f4f1ea';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.font = '900 250px Unbounded, "Arial Black", Impact, sans-serif';
		ctx.fillText('KING', 512, 350, 900);
		ctx.fillText('E', 512, 620, 900);
		ctx.font = '600 50px Unbounded, "Arial Black", Arial, sans-serif';
		ctx.fillText('LIVE IN BENGALURU', 512, 850, 900);
	});
}

const ScreenVertex = /* glsl */ `
	varying vec2 vUv;
	void main() {
		vUv = uv;
		gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
	}`;

// The wall of LEDs behind him: the cover in the middle, the spectrum of the
// song either side, the title running along the foot.
const WallFragment = /* glsl */ `
	uniform sampler2D tCover;
	uniform sampler2D tTitle;
	uniform sampler2D tSpectrum;
	uniform float uTime;
	uniform float uBeat;
	uniform float uLive;
	uniform vec3 uHot;
	uniform vec3 uCool;
	varying vec2 vUv;
	void main() {
		float aspect = ${(WALL.w / WALL.h).toFixed(4)};
		vec2 p = ( vUv - 0.5 ) * vec2( aspect, 1.0 );
		float r = length( p );
		float rings = smoothstep( 0.62, 0.95, 0.5 + 0.5 * sin( r * 13.0 - uTime * 2.0 - uBeat * 2.6 ) );
		vec3 col = mix( uHot * 0.012, uHot * 0.6, rings * smoothstep( 1.5, 0.15, r ) * ( 0.3 + 0.7 * uLive ) );
		float side = abs( p.x );
		if ( side > 0.5 ) {
			float k = ( side - 0.5 ) / ( aspect * 0.5 - 0.5 );
			float band = floor( k * 22.0 );
			float amp = texture2D( tSpectrum, vec2( ( band + 0.5 ) / 32.0, 0.5 ) ).r;
			float lit = step( abs( p.y + 0.03 ), amp * 0.4 + 0.012 ) * step( 0.16, fract( k * 22.0 ) );
			col += mix( uCool, vec3( 1.0 ), 0.12 ) * lit * 0.85;
		}
		vec2 c = ( p + vec2( 0.0, -0.045 ) ) / 0.8 + 0.5;
		if ( c.x > 0.0 && c.x < 1.0 && c.y > 0.0 && c.y < 1.0 ) col = texture2D( tCover, c ).rgb * 1.05;
		if ( vUv.y < 0.1 ) {
			float ink = texture2D( tTitle, vec2( vUv.x * 1.0 + uTime * 0.025, vUv.y / 0.1 ) ).r;
			col = mix( uHot * 0.06, vec3( 1.0, 0.98, 0.94 ) * 1.25, ink );
		}
		col *= 0.72 + 0.34 * uBeat;
		// up close you can see the diodes; from the field they melt together
		vec2 grid = vUv * vec2( 528.0, 216.0 );
		float diode = smoothstep( 0.5, 0.25, length( fract( grid ) - 0.5 ) );
		float far = smoothstep( 0.15, 0.6, max( fwidth( grid.x ), fwidth( grid.y ) ) );
		col *= mix( diode * 1.5, 0.82, far );
		gl_FragColor = vec4( col, 1.0 );
		#include <tonemapping_fragment>
		#include <colorspace_fragment>
	}`;

// The screens either side of the stage: a photograph of him, washed in the
// colour of the song.
const ImagFragment = /* glsl */ `
	uniform sampler2D tPhoto;
	uniform float uRatio; // the photo's width over its height, over the screen's
	uniform float uBeat;
	uniform float uLive;
	uniform float uTime;
	uniform vec3 uHot;
	varying vec2 vUv;
	void main() {
		vec2 uv = vUv - 0.5;
		uv /= 1.0 + uBeat * 0.035;
		if ( uRatio > 1.0 ) uv.x /= uRatio;
		else uv.y *= uRatio;
		vec3 photo = texture2D( tPhoto, uv + 0.5 ).rgb;
		float lum = dot( photo, vec3( 0.2126, 0.7152, 0.0722 ) );
		vec3 col = mix( photo, uHot * lum * 2.2, 0.3 * uLive );
		col *= 0.9 + 0.1 * sin( vUv.y * 620.0 + uTime * 6.0 );
		col *= ( 0.7 + 0.4 * uLive ) * ( 1.0 + 0.3 * uBeat );
		vec2 grid = vUv * vec2( 200.0, 340.0 );
		float diode = smoothstep( 0.5, 0.25, length( fract( grid ) - 0.5 ) );
		float far = smoothstep( 0.15, 0.6, max( fwidth( grid.x ), fwidth( grid.y ) ) );
		col *= mix( diode * 1.5, 0.82, far );
		gl_FragColor = vec4( col * 1.25, 1.0 );
		#include <tonemapping_fragment>
		#include <colorspace_fragment>
	}`;

// A shaft of light through the haze. It is a cone that is brightest where you
// look along its skin and fades towards its far end.
const BeamVertex = /* glsl */ `
	varying vec3 vColor;
	varying float vAlong;
	varying float vNear;
	varying vec3 vNormal;
	varying vec3 vView;
	void main() {
		vAlong = position.z;
		vec4 mv = modelViewMatrix * instanceMatrix * vec4( position, 1.0 );
		// the cone is stretched a long way, so its normals need the stretch undone
		mat3 im = mat3( instanceMatrix );
		vec3 stretch = vec3( dot( im[0], im[0] ), dot( im[1], im[1] ), dot( im[2], im[2] ) );
		vNormal = normalize( normalMatrix * ( im * ( normal / stretch ) ) );
		// a beam that passes through the lens would white the picture out
		vNear = smoothstep( 2.0, 24.0, length( mv.xyz ) );
		vView = normalize( -mv.xyz );
		vColor = instanceColor;
		gl_Position = projectionMatrix * mv;
	}`;
const BeamFragment = /* glsl */ `
	uniform float uTime;
	varying vec3 vColor;
	varying float vAlong;
	varying float vNear;
	varying vec3 vNormal;
	varying vec3 vView;
	void main() {
		// brightest through the middle of the shaft, nothing at its edge
		float skin = pow( max( abs( dot( normalize( vNormal ), normalize( vView ) ) ), 1e-4 ), 1.7 );
		float away = clamp( 1.0 - vAlong, 0.0, 1.0 );
		float reach = pow( away, 1.25 ) * mix( 0.32, 1.0, away * away ) * smoothstep( 0.0, 0.012, vAlong );
		float haze = 0.82 + 0.18 * sin( vAlong * 38.0 - uTime * 1.1 );
		gl_FragColor = vec4( vColor * skin * reach * haze * vNear, 1.0 );
		#include <tonemapping_fragment>
		#include <colorspace_fragment>
	}`;

export function createShow(
	canvas: HTMLCanvasElement,
	cast: Cast,
	stars: Stars,
	options: Options
): Show {
	const { pulse, light } = options;
	const random = seeded(27);
	const renderer = new THREE.WebGLRenderer({
		canvas,
		antialias: false,
		powerPreference: 'high-performance'
	});
	renderer.outputColorSpace = THREE.SRGBColorSpace;
	renderer.toneMapping = THREE.NeutralToneMapping;
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = THREE.PCFShadowMap;
	const sharpest = renderer.capabilities.getMaxAnisotropy();

	const scene = new THREE.Scene();
	scene.fog = new THREE.FogExp2(0x0b0818, 0.0075);
	renderer.setClearColor(0x0b0818);
	const camera = new THREE.PerspectiveCamera(60, 1, 0.12, 2600);
	const finish = createFinish(renderer, scene, camera, light, 0.3);
	finish.bloom.strength = 0.5;
	finish.bloom.radius = 0.62;
	finish.bloom.threshold = 0.92;
	finish.shade.set(0x1c1648);

	const disposables: { dispose(): void }[] = [];
	const keep = <T extends { dispose(): void }>(x: T) => {
		disposables.push(x);
		return x;
	};
	const loader = new THREE.TextureLoader();
	const glow = keep(glowTexture());

	// the two colours the whole rig is lit in: the cover's, and its opposite
	const hot = new THREE.Color(0xff3d6e);
	const cool = new THREE.Color(0x3dd6ff);
	const wantHot = hot.clone();
	const white = new THREE.Color(1, 0.94, 0.86);
	const scratch = new THREE.Color();

	// ---- night light: a moon behind the crowd and the glow of the city
	scene.add(new THREE.HemisphereLight(0x464c92, 0x1c1424, 0.75));
	const moonFrom = new THREE.Vector3(-0.34, 0.62, 0.7).normalize();
	const moonlight = new THREE.DirectionalLight(0x93a4ec, 0.7);
	moonlight.position.copy(moonFrom).multiplyScalar(100);
	scene.add(moonlight);

	// ---- sky
	{
		const dome = skyDome();
		keep(dome.material);
		dome.uniforms.uSun.value.copy(moonFrom);
		const shell = new THREE.Mesh(keep(new THREE.SphereGeometry(2300, 32, 20)), dome.material);
		shell.renderOrder = -3;
		scene.add(shell);
		const stars = new Float32Array(1500 * 3);
		for (let i = 0; i < 1500; i++) {
			const a = random() * Math.PI * 2;
			const r = 700 + random() * 200;
			stars.set([Math.cos(a) * r, 80 + random() * 760, Math.sin(a) * r], i * 3);
		}
		const starGeo = keep(new THREE.BufferGeometry());
		starGeo.setAttribute('position', new THREE.BufferAttribute(stars, 3));
		const starMat = keep(
			new THREE.PointsMaterial({
				size: 1.6,
				sizeAttenuation: false,
				fog: false,
				transparent: true,
				depthWrite: false,
				blending: THREE.AdditiveBlending
			})
		);
		starMat.color.setRGB(1.6, 1.75, 2.2);
		const points = new THREE.Points(starGeo, starMat);
		points.renderOrder = -2;
		scene.add(points);
		const moonMat = keep(new THREE.MeshBasicMaterial({ fog: false }));
		moonMat.color.setRGB(1.9, 1.85, 1.65);
		const moon = new THREE.Mesh(keep(new THREE.CircleGeometry(30, 48)), moonMat);
		moon.position.copy(moonFrom).multiplyScalar(1500);
		moon.lookAt(0, 0, 0);
		moon.renderOrder = -2;
		scene.add(moon);
		const skyline = keep(skylineTexture(random));
		skyline.repeat.set(3, 1);
		const far = new THREE.Mesh(
			keep(new THREE.CylinderGeometry(900, 900, 110, 64, 1, true)),
			keep(
				new THREE.MeshBasicMaterial({
					map: skyline,
					transparent: true,
					side: THREE.BackSide,
					fog: false
				})
			)
		);
		far.position.y = 48;
		scene.add(far);
	}

	// ---- the field
	{
		const earth = keep(earthTexture(random));
		earth.anisotropy = sharpest;
		const ground = new THREE.Mesh(
			keep(new THREE.PlaneGeometry(1400, 1400)),
			keep(
				planar(
					new THREE.MeshStandardMaterial({ map: earth, color: 0x7d7f8c, roughness: 1 }),
					1 / 26,
					0.4
				)
			)
		);
		ground.rotation.x = -Math.PI / 2;
		scene.add(ground);

		// palms round the edge of it
		const tree = palm(random);
		const spots: number[][] = [];
		const wanted = light ? 22 : 54;
		for (let k = 0; k < 400 && spots.length < wanted; k++) {
			const a = random() * Math.PI * 2;
			const r = 62 + random() * 60;
			const x = Math.sin(a) * r * 1.05;
			const z = 28 + Math.cos(a) * r;
			// not in front of the stage, and not in the crowd
			if (Math.abs(x) < 50 && z > -16 && z < 90) continue;
			spots.push([x, z, 0.9 + random() * 0.7, random() * Math.PI * 2]);
		}
		const stems = new THREE.InstancedMesh(
			keep(tree.stem),
			keep(new THREE.MeshLambertMaterial({ color: 0x8a7866 })),
			spots.length
		);
		const frond = keep(frondTexture());
		const fronds = new THREE.InstancedMesh(
			keep(tree.crown),
			keep(
				foliage(
					new THREE.MeshLambertMaterial({
						map: frond,
						color: 0x79b858,
						alphaTest: 0.4,
						alphaToCoverage: true,
						side: THREE.DoubleSide
					}),
					1.6
				)
			),
			spots.length
		);
		const m = new THREE.Matrix4();
		const q = new THREE.Quaternion();
		const up = new THREE.Vector3(0, 1, 0);
		spots.forEach(([x, z, size, turn], i) => {
			q.setFromAxisAngle(up, turn);
			m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(size, size, size));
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

	// ---- the stage
	const stage = new THREE.Group();
	scene.add(stage);
	const steel = keep(
		new THREE.MeshStandardMaterial({ color: 0x1b1c21, roughness: 0.55, metalness: 0.6 })
	);
	// the deck is black and a little glossy, so the rig shows in it
	const deckMat = keep(
		new THREE.MeshStandardMaterial({ color: 0x0c0c0f, roughness: 0.34, metalness: 0.25 })
	);
	const cloth = keep(new THREE.MeshStandardMaterial({ color: 0x08080a, roughness: 1 }));
	const cabinet = keep(
		new THREE.MeshStandardMaterial({
			map: keep(grilleTexture()),
			color: 0x9a9ca6,
			roughness: 0.7,
			metalness: 0.2
		})
	);
	const rail = keep(
		new THREE.MeshStandardMaterial({ color: 0x9da1a8, roughness: 0.35, metalness: 0.9 })
	);
	const lattice = keep(latticeTexture());
	lattice.anisotropy = sharpest;
	const trussMat = keep(
		new THREE.MeshStandardMaterial({
			map: lattice,
			color: 0xc4c8d0,
			alphaTest: 0.5,
			alphaToCoverage: true,
			side: THREE.DoubleSide,
			roughness: 0.3,
			metalness: 0.85
		})
	);
	// the strip of light along the front edge of the stage
	const edgeMat = keep(new THREE.MeshBasicMaterial({ color: 0xffffff }));
	const boothMat = keep(new THREE.MeshBasicMaterial({ color: 0x000000 }));

	const box = (
		material: THREE.Material,
		w: number,
		h: number,
		d: number,
		x: number,
		y: number,
		z: number
	) => {
		const mesh = new THREE.Mesh(keep(new THREE.BoxGeometry(w, h, d)), material);
		mesh.position.set(x, y, z);
		stage.add(mesh);
		return mesh;
	};
	const zAxis = new THREE.Vector3(0, 0, 1);
	/** A length of lighting truss from a to b. */
	const truss = (a: number[], b: number[], size = 0.52) => {
		const from = new THREE.Vector3(...a);
		const to = new THREE.Vector3(...b);
		const length = from.distanceTo(to);
		const g = keep(new THREE.BoxGeometry(size, size, length));
		const uv = g.attributes.uv;
		const tiles = length / size;
		// run the lattice along the length of all four long sides
		for (let i = 0; i < 8; i++) uv.setX(i, uv.getX(i) * tiles);
		for (let i = 8; i < 16; i++) {
			const u = uv.getX(i);
			uv.setXY(i, uv.getY(i) * tiles, u);
		}
		const mesh = new THREE.Mesh(g, trussMat);
		mesh.position.copy(from).add(to).multiplyScalar(0.5);
		mesh.quaternion.setFromUnitVectors(zAxis, to.sub(from).normalize());
		stage.add(mesh);
	};

	const half = STAGE_W / 2;
	box(deckMat, STAGE_W, DECK, DEPTH, 0, DECK / 2, -DEPTH / 2).receiveShadow = true;
	box(cloth, STAGE_W + 0.2, DECK - 0.16, 0.1, 0, (DECK - 0.16) / 2, 0.06);
	box(edgeMat, STAGE_W, 0.045, 0.06, 0, DECK - 0.03, 0.09);
	// the frame: a tower at each corner, a roof, and three bars of lights
	const ROOF = 14.6;
	for (const x of [-half - 0.7, half + 0.7]) {
		truss([x, 0, 0.7], [x, ROOF, 0.7], 0.7);
		truss([x, 0, -DEPTH + 0.5], [x, ROOF, -DEPTH + 0.5], 0.7);
		truss([x, ROOF - 0.5, 0.7], [x, ROOF - 0.5, -DEPTH + 0.5]);
	}
	truss([-half - 0.7, ROOF - 0.5, 0.7], [half + 0.7, ROOF - 0.5, 0.7]);
	truss([-half - 0.7, ROOF - 0.5, -DEPTH + 0.5], [half + 0.7, ROOF - 0.5, -DEPTH + 0.5]);
	const BARS = {
		front: { y: 12.3, z: -0.7 },
		mid: { y: 12.9, z: -5.2 },
		back: { y: 11.7, z: -DEPTH + 1.9 }
	};
	for (const bar of Object.values(BARS))
		truss([-half + 0.6, bar.y, bar.z], [half - 0.6, bar.y, bar.z]);
	const roof = box(cloth, STAGE_W + 3.4, 0.4, DEPTH + 2.6, 0, ROOF + 0.25, -DEPTH / 2 + 0.2);
	roof.rotation.x = 0.035;
	box(cloth, STAGE_W + 1, ROOF - DECK, 0.2, 0, (ROOF + DECK) / 2, -DEPTH + 0.3);
	for (const x of [-half - 0.35, half + 0.35])
		box(cloth, 0.12, ROOF - DECK, DEPTH - 2.4, x, (ROOF + DECK) / 2, -DEPTH / 2 - 1.2);

	// the PA: two hangs of ten boxes, curving down towards the field
	for (const side of [-1, 1]) {
		const x = side * (half + 2.6);
		truss([x, ROOF - 0.5, 0.7], [x - side * 1.9, ROOF - 0.5, 0.7], 0.4);
		for (let i = 0; i < 10; i++) {
			const hang = box(cabinet, 1.35, 0.42, 0.85, x, 13.1 - i * 0.445, 0.9 - i * i * 0.012);
			hang.rotation.x = i * 0.036;
		}
	}
	// subs along the foot of the stage, wedges along its lip
	for (let i = 0; i < 10; i++) box(cabinet, 1.3, 1.02, 1.2, (i - 4.5) * 2.7, 0.51, 0.95);
	for (const x of [-7, -2.4, 2.4, 7]) {
		const wedge = box(cabinet, 0.78, 0.36, 0.52, x, DECK + 0.2, -0.75);
		wedge.rotation.x = 0.5;
	}
	// the DJ's riser and booth
	const BOOTH = { y: DECK + 0.7, z: -8.3 };
	box(deckMat, 6.4, 0.7, 3.2, 0, DECK + 0.35, BOOTH.z);
	box(steel, 3.6, 1.02, 0.95, 0, BOOTH.y + 0.51, BOOTH.z + 0.9);
	box(boothMat, 3.3, 0.5, 0.03, 0, BOOTH.y + 0.52, BOOTH.z + 1.39);
	for (const x of [-1.05, 1.05]) {
		const platter = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 32)), rail);
		platter.position.set(x, BOOTH.y + 1.06, BOOTH.z + 0.9);
		stage.add(platter);
	}
	box(steel, 0.6, 0.08, 0.7, 0, BOOTH.y + 1.06, BOOTH.z + 0.9);
	// the barrier that keeps the front row off the stage
	for (const z of [3.6]) {
		box(rail, STAGE_W + 12, 0.06, 0.06, 0, 1.12, z);
		box(rail, STAGE_W + 12, 0.05, 0.05, 0, 0.62, z);
		box(steel, STAGE_W + 12, 0.5, 0.04, 0, 0.3, z);
		for (let x = -half - 6; x <= half + 6; x += 2.1) box(rail, 0.06, 1.12, 0.06, x, 0.56, z);
	}
	// front of house: the mixing desk on its platform, under a roof
	{
		box(steel, 6.6, 0.9, 5.2, FOH.x, 0.45, FOH.z);
		box(cloth, 7.4, 0.14, 6, FOH.x, 3.9, FOH.z);
		for (const [x, z] of [
			[-3.1, -2.4],
			[3.1, -2.4],
			[-3.1, 2.4],
			[3.1, 2.4]
		]) {
			truss([FOH.x + x, 0.9, FOH.z + z], [FOH.x + x, 3.85, FOH.z + z], 0.3);
		}
		box(steel, 4.2, 0.28, 1.3, FOH.x, 1.9, FOH.z - 1.5).rotation.x = 0.25;
		const screens = keep(new THREE.MeshBasicMaterial());
		screens.color.setRGB(0.5, 0.9, 1.5);
		for (const x of [-1.2, 0, 1.2]) box(screens, 0.9, 0.5, 0.03, FOH.x + x, 2.5, FOH.z - 2.05);
	}

	// ---- the wall, and the screens beside the stage
	const spectrum = new Uint8Array(32);
	const spectrumTex = keep(new THREE.DataTexture(spectrum, 32, 1, THREE.RedFormat));
	spectrumTex.magFilter = THREE.NearestFilter;
	const titleCanvas = document.createElement('canvas');
	titleCanvas.width = 4096;
	titleCanvas.height = 128;
	const titleTex = keep(new THREE.CanvasTexture(titleCanvas));
	titleTex.wrapS = THREE.RepeatWrapping;
	titleTex.anisotropy = sharpest;
	const writeTitle = (title: string) => {
		const ctx = titleCanvas.getContext('2d')!;
		ctx.fillStyle = '#000';
		ctx.fillRect(0, 0, 4096, 128);
		ctx.fillStyle = '#fff';
		ctx.textBaseline = 'middle';
		ctx.font = '800 76px Unbounded, "Arial Black", Impact, sans-serif';
		const line = `KING E  /  ${title.toUpperCase()}  /  LIVE IN BENGALURU  /  `;
		const width = ctx.measureText(line).width;
		// stretch a whole number of repeats to the canvas, so the ticker has no seam
		const repeats = Math.max(1, Math.round(4096 / width));
		ctx.save();
		ctx.scale(4096 / (repeats * width), 1);
		for (let i = 0; i < repeats; i++) ctx.fillText(line, i * width, 68);
		ctx.restore();
		titleTex.needsUpdate = true;
	};
	writeTitle('27 singles');
	const banner = keep(bannerTexture());
	const wallUniforms = {
		tCover: { value: banner as THREE.Texture },
		tTitle: { value: titleTex },
		tSpectrum: { value: spectrumTex },
		uTime: { value: 0 },
		uBeat: { value: 0 },
		uLive: { value: 0 },
		uHot: { value: hot },
		uCool: { value: cool }
	};
	{
		const wall = new THREE.Mesh(
			keep(new THREE.PlaneGeometry(WALL.w, WALL.h)),
			keep(
				new THREE.ShaderMaterial({
					uniforms: wallUniforms,
					vertexShader: ScreenVertex,
					fragmentShader: WallFragment
				})
			)
		);
		wall.position.set(0, WALL.y, WALL.z);
		stage.add(wall);
		box(steel, WALL.w + 0.5, WALL.h + 0.5, 0.3, 0, WALL.y, WALL.z - 0.2);
	}
	const IMAG = { w: 6.6, h: 11.2 };
	const imagUniforms = [0, 1].map(() => ({
		tPhoto: { value: banner as THREE.Texture },
		uRatio: { value: 1 / (IMAG.w / IMAG.h) },
		uBeat: wallUniforms.uBeat,
		uLive: wallUniforms.uLive,
		uTime: wallUniforms.uTime,
		uHot: { value: hot }
	}));
	const photos: (THREE.Texture | null)[] = options.photos.map(() => null);
	const showPhoto = (screen: number, index: number) => {
		const use = (texture: THREE.Texture) => {
			const image = texture.image as { width: number; height: number };
			imagUniforms[screen].tPhoto.value = texture;
			imagUniforms[screen].uRatio.value = image.width / image.height / (IMAG.w / IMAG.h);
		};
		const ready = photos[index];
		if (ready) return use(ready);
		loader.load(options.photos[index], (texture) => {
			texture.colorSpace = THREE.SRGBColorSpace;
			texture.anisotropy = sharpest;
			photos[index] = keep(texture);
			use(texture);
		});
	};
	if (options.photos.length) {
		showPhoto(0, 0);
		showPhoto(1, 1 % options.photos.length);
	}
	for (const [i, side] of [-1, 1].entries()) {
		const x = side * (half + 7.6);
		const screen = new THREE.Mesh(
			keep(new THREE.PlaneGeometry(IMAG.w, IMAG.h)),
			keep(
				new THREE.ShaderMaterial({
					uniforms: imagUniforms[i],
					vertexShader: ScreenVertex,
					fragmentShader: ImagFragment
				})
			)
		);
		screen.position.set(x, 7.6, 1.2);
		screen.rotation.y = -side * 0.3;
		stage.add(screen);
		const frame = box(steel, IMAG.w + 0.4, IMAG.h + 0.4, 0.3, x, 7.6, 1.2);
		frame.rotation.y = -side * 0.3;
		frame.translateZ(-0.2);
		for (const dx of [-2.6, 2.6])
			truss([x + dx, 0, 0.6 - side * dx * 0.3], [x + dx, 2.2, 0.6 - side * dx * 0.3], 0.4);
	}

	// ---- the people on stage
	const king = createKing(keep, stars, { y: DECK, z: -2.7, reach: 6.2 });
	const dj = createDj(keep, stars, new THREE.Vector3(0, BOOTH.y, BOOTH.z + 0.1));
	stage.add(king.group, dj.group);
	const kingAt = new THREE.Vector3(0, DECK + 1.9, -2.7);
	// the dark he stands in
	const blob = new THREE.Mesh(
		keep(new THREE.PlaneGeometry(2.2, 2.2).rotateX(-Math.PI / 2)),
		keep(
			new THREE.MeshBasicMaterial({
				map: glow,
				color: 0x000000,
				transparent: true,
				opacity: 0.4,
				depthWrite: false
			})
		)
	);
	blob.position.y = DECK + 0.012;
	stage.add(blob);

	// ---- the crowd
	const FRONT = light ? 8 : 12; // how many moving heads hang on the front bar
	const crowdUniforms: CrowdUniforms = {
		uTime: wallUniforms.uTime,
		uBeats: { value: 0 },
		uEnergy: { value: 0 },
		uCheer: { value: 0 },
		uLive: wallUniforms.uLive,
		uBand: { value: hot },
		uBeamAt: { value: Array.from({ length: FRONT }, () => new THREE.Vector3()) },
		uBeamDir: { value: Array.from({ length: FRONT }, () => new THREE.Vector3(0, -1, 0)) },
		uBeamCol: { value: Array.from({ length: FRONT }, () => new THREE.Color(0, 0, 0)) },
		uSky: { value: new THREE.Color(0x464c92).multiplyScalar(0.34) },
		uMoon: { value: new THREE.Color(0x93a4ec).multiplyScalar(0.24) },
		uMoonFrom: { value: moonFrom },
		uStage: { value: new THREE.Color(0, 0, 0) }
	};
	// where each camera stands; nobody may stand in a lens
	const lenses = [[2.2, 21]];
	let crowd: Crowd;
	{
		const spots: number[] = [];
		const deep = light ? 50 : 76;
		for (let z = 4.7; z < deep;) {
			const gap = 0.7 + (z / 76) * 0.5;
			const reach = Math.min(46, 19 + z * 0.4);
			for (let x = -reach + random() * gap; x < reach; x += gap * (0.82 + random() * 0.36)) {
				const px = x + (random() - 0.5) * 0.2;
				const pz = z + (random() - 0.5) * 0.36;
				// the back of the field thins out, and so do its edges
				if (random() < THREE.MathUtils.smoothstep(z, deep * 0.62, deep) * 0.8) continue;
				if (random() < THREE.MathUtils.smoothstep(Math.abs(px), reach * 0.8, reach) * 0.7) continue;
				if (Math.abs(px - FOH.x) < 4.5 && Math.abs(pz - FOH.z) < 3.9) continue;
				// (and a little more room in front of it than behind)
				if (
					lenses.some(([lx, lz]) => Math.hypot(px - lx, (pz - lz) * (pz < lz ? 0.55 : 1.2)) < 1.25)
				)
					continue;
				// and a gap to see him through
				if (
					lenses.some(([lx, lz]) => pz < lz && pz > lz - 6 && Math.abs(px - lx * (pz / lz)) < 0.42)
				)
					continue;
				spots.push(px, pz);
			}
			z += gap * 0.92;
		}
		// if that is more people than the machine should draw, thin them evenly
		const most = light ? 1400 : 4000;
		let kept = spots;
		if (spots.length / 2 > most) {
			kept = [];
			const chance = most / (spots.length / 2);
			for (let i = 0; i < spots.length; i += 2)
				if (random() < chance) kept.push(spots[i], spots[i + 1]);
		}
		// the people a camera can get close to are drawn in more detail
		const near: number[] = [];
		const far: number[] = [];
		for (let i = 0; i < kept.length; i += 2) {
			const [x, z] = [kept[i], kept[i + 1]];
			const close =
				z < (light ? 7.5 : 9.5) ||
				Math.hypot(x - lenses[0][0], z - lenses[0][1]) < (light ? 4.5 : 6.5);
			(close ? near : far).push(x, z);
		}
		crowd = createCrowd(cast, near, far, new THREE.Vector3(0, 0, -4), random, crowdUniforms);
		scene.add(crowd.group);
		disposables.push(crowd);
	}

	// ---- the rig: moving heads on the bars and on the floor, two follow spots
	type Fixture = {
		at: THREE.Vector3;
		bar: 'front' | 'back' | 'floor' | 'follow';
		i: number;
		n: number;
		aim: THREE.Vector3;
	};
	const fixtures: Fixture[] = [];
	const hang = (bar: Fixture['bar'], n: number, at: (t: number) => number[]) => {
		for (let i = 0; i < n; i++) {
			const [x, y, z] = at(n === 1 ? 0.5 : i / (n - 1));
			fixtures.push({
				at: new THREE.Vector3(x, y, z),
				bar,
				i,
				n,
				aim: new THREE.Vector3(x, 0, z + 20)
			});
		}
	};
	hang('front', FRONT, (t) => [(t - 0.5) * 26.4, BARS.front.y - 0.5, BARS.front.z + 0.1]);
	hang('back', light ? 6 : 10, (t) => [(t - 0.5) * 21, BARS.back.y - 0.5, BARS.back.z + 0.3]);
	hang('floor', light ? 4 : 6, (t) => [(t - 0.5) * 25, DECK + 0.35, -DEPTH + 2.6]);
	hang('follow', 2, (t) => [FOH.x + (t - 0.5) * 4.6, 4.5, FOH.z - 0.6]);

	const beamUniforms = { uTime: wallUniforms.uTime };
	const beams = new THREE.InstancedMesh(
		// a cone with its point at the origin, opening along +z
		keep(new THREE.ConeGeometry(1, 1, 28, 1, true).translate(0, -0.5, 0).rotateX(-Math.PI / 2)),
		keep(
			new THREE.ShaderMaterial({
				uniforms: beamUniforms,
				vertexShader: BeamVertex,
				fragmentShader: BeamFragment,
				transparent: true,
				depthWrite: false,
				blending: THREE.AdditiveBlending,
				side: THREE.DoubleSide,
				fog: false
			})
		),
		fixtures.length
	);
	beams.frustumCulled = false;
	beams.renderOrder = 5;
	const lenses3 = new THREE.InstancedMesh(
		keep(new THREE.SphereGeometry(0.17, 12, 8)),
		keep(new THREE.MeshBasicMaterial()),
		fixtures.length
	);
	lenses3.frustumCulled = false;
	const heads = new THREE.InstancedMesh(
		keep(new THREE.BoxGeometry(0.42, 0.5, 0.42)),
		steel,
		fixtures.length
	);
	heads.frustumCulled = false;
	{
		const m = new THREE.Matrix4();
		fixtures.forEach((f, i) => {
			lenses3.setMatrixAt(i, m.makeTranslation(f.at.x, f.at.y, f.at.z));
			heads.setMatrixAt(
				i,
				m.makeTranslation(f.at.x, f.at.y + (f.bar === 'floor' ? -0.2 : 0.22), f.at.z)
			);
			beams.setColorAt(i, scratch.setRGB(0, 0, 0));
			lenses3.setColorAt(i, scratch);
		});
		heads.instanceMatrix.needsUpdate = true;
		lenses3.instanceMatrix.needsUpdate = true;
	}
	scene.add(heads, lenses3, beams);
	disposables.push(beams, lenses3, heads);

	// the front beams light the crowd too: the crowd's shader is told where they point
	for (const f of fixtures) if (f.bar === 'front') crowdUniforms.uBeamAt.value[f.i].copy(f.at);
	// the follow spot, a rim light behind him and two washes over the deck
	const follow = new THREE.SpotLight(0xfff2e0, 0, 70, 0.075, 0.5, 1.2);
	follow.position.set(FOH.x, 4.6, FOH.z - 0.6);
	const rim = new THREE.SpotLight(0xffffff, 0, 30, 0.34, 0.8, 1.4);
	rim.position.set(0, 11, -DEPTH + 2);
	// the key: a spot on the front bar, straight above the lip of the stage. It
	// and the rim are the two lamps that throw his shadow across the deck.
	const key = new THREE.SpotLight(0xfff0dc, 0, 40, 0.16, 0.6, 1.2);
	key.position.set(0, BARS.front.y - 0.4, BARS.front.z + 1.6);
	for (const lamp of [key, rim]) {
		lamp.castShadow = true;
		lamp.shadow.mapSize.set(light ? 1024 : 2048, light ? 1024 : 2048);
		lamp.shadow.camera.near = 3;
		lamp.shadow.camera.far = 30;
		lamp.shadow.bias = -0.0004;
		lamp.shadow.normalBias = 0.02;
	}
	scene.add(follow, follow.target, rim, rim.target, key, key.target);
	const washes = [-1, 1].map((side) => {
		const lamp = new THREE.PointLight(0xffffff, 0, 34, 1.5);
		lamp.position.set(side * 8.5, 9.5, -3.2);
		scene.add(lamp);
		return lamp;
	});

	// blinders: the banks of lamps that turn on the audience on a big hit
	const blinderMat = keep(new THREE.MeshBasicMaterial());
	const blinders = new THREE.InstancedMesh(
		keep(new THREE.CircleGeometry(0.2, 20)),
		blinderMat,
		4 * 8
	);
	{
		const m = new THREE.Matrix4();
		let k = 0;
		for (const x of [-10.5, -3.5, 3.5, 10.5]) {
			for (let i = 0; i < 8; i++) {
				m.makeRotationX(0.12).setPosition(
					x + ((i % 4) - 1.5) * 0.46,
					BARS.front.y + 0.55 + Math.floor(i / 4) * 0.46,
					BARS.front.z + 0.3
				);
				blinders.setMatrixAt(k++, m);
			}
			box(steel, 2, 1.06, 0.2, x, BARS.front.y + 0.78, BARS.front.z + 0.18);
		}
		blinders.instanceMatrix.needsUpdate = true;
		stage.add(blinders);
		disposables.push(blinders);
	}

	// haze hanging over the stage, catching whatever colour is up
	const hazeMat = keep(
		new THREE.SpriteMaterial({
			map: glow,
			transparent: true,
			depthWrite: false,
			blending: THREE.AdditiveBlending,
			fog: false,
			opacity: 0.2
		})
	);
	for (const [x, y, z, size] of [
		[-9, 7, -4, 24],
		[9, 7.5, -4, 24],
		[0, 9, -7, 30]
	]) {
		const puff = new THREE.Sprite(hazeMat);
		puff.position.set(x, y, z);
		puff.scale.setScalar(size);
		scene.add(puff);
	}

	// ---- confetti
	const PIECES = light ? 360 : 900;
	const confetti = new THREE.InstancedMesh(
		keep(new THREE.PlaneGeometry(0.11, 0.06)),
		keep(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })),
		PIECES
	);
	confetti.frustumCulled = false;
	confetti.visible = false;
	const flakes = Array.from({ length: PIECES }, () => ({
		p: new THREE.Vector3(),
		v: new THREE.Vector3(),
		spin: new THREE.Vector3(),
		turn: 0
	}));
	let burstAt = -100;
	scene.add(confetti);
	disposables.push(confetti);
	const fire = (now: number) => {
		burstAt = now;
		confetti.visible = true;
		flakes.forEach((f, i) => {
			const side = i % 2 ? 1 : -1;
			f.p.set(side * (half - 1), DECK + 0.6, 0.4);
			f.v.set(-side * (1 + random() * 9), 12 + random() * 10, 4 + random() * 15);
			f.spin.set(random() - 0.5, random() - 0.5, random() - 0.5).normalize();
			f.turn = random() * 6;
			const pick = random();
			scratch.copy(pick < 0.4 ? hot : pick < 0.7 ? cool : white).multiplyScalar(1.5);
			confetti.setColorAt(i, scratch);
		});
		if (confetti.instanceColor) confetti.instanceColor.needsUpdate = true;
	};

	// ---- cameras
	let cameraIndex = 5; // the opening shot; the five cameras take over once it starts
	let auto = false;
	let lastCut = 0;
	let lastCutAt = 0;
	const glance = { x: 0, y: 0, nowX: 0, nowY: 0 };
	const eye = new THREE.Vector3();
	const look = new THREE.Vector3();
	let portrait = false;
	const order = [0, 1, 3, 2, 0, 4, 1, 3];
	let orderAt = 0;
	const frameCamera = (time: number, hop: number) => {
		const k = kingAt;
		switch (cameraIndex) {
			case 1:
				// from the pit, on a long lens, looking up at him
				eye.set(k.x * 0.62 - 1.5, 1.62, 3.2);
				look.set(k.x, k.y - 0.42, k.z);
				camera.fov = portrait ? 40 : 25;
				break;
			case 2:
				eye.set(k.x * 0.7 - 2.3, DECK + 2.5, k.z - 3.4);
				look.set(k.x * 0.4 + 2.5, 1.2, 30);
				camera.fov = portrait ? 78 : 64;
				break;
			case 3:
				eye.set(
					Math.sin(time * 0.07) * 25,
					10.5 + Math.sin(time * 0.05) * 3,
					27 + Math.cos(time * 0.07) * 6
				);
				look.set(k.x * 0.3, 5.2, -4);
				camera.fov = portrait ? 62 : 44;
				break;
			case 5:
				// before the show: the whole place, with room beside it for the words
				if (portrait) {
					eye.set(Math.sin(time * 0.05) * 4, 7.5, 46);
					look.set(0, -0.5, -4);
					camera.fov = 66;
				} else {
					eye.set(-19 + Math.sin(time * 0.05) * 3, 8.2 + Math.sin(time * 0.04), 35);
					look.set(-12.5, 6.4, -4);
					camera.fov = 48;
				}
				break;
			case 4:
				eye.set(-46 + Math.sin(time * 0.03) * 5, 21, 74);
				look.set(0, 4.5, 6);
				camera.fov = portrait ? 56 : 36;
				break;
			default:
				// in the crowd, at eye level, and you are jumping too
				eye.set(2.2 + Math.sin(time * 0.31) * 0.12, 1.76 + hop * 0.16, 21);
				look.set(k.x * 0.35, 5.4, -5);
				camera.fov = portrait ? 76 : 60;
		}
		camera.position.copy(eye);
		camera.lookAt(look);
		if (!options.reducedMotion) {
			glance.nowX += (glance.x - glance.nowX) * 0.06;
			glance.nowY += (glance.y - glance.nowY) * 0.06;
			camera.rotateY(-glance.nowX * 0.16);
			camera.rotateX(-glance.nowY * 0.09);
		}
		camera.updateProjectionMatrix();
	};

	// ---- one frame of the show
	let running = true;
	let last = performance.now();
	let cheerAt = -100;
	let song = -1;
	let phrase = -1;
	const aim = new THREE.Vector3();
	const dir = new THREE.Vector3();
	const m = new THREE.Matrix4();
	const q = new THREE.Quaternion();
	const size = new THREE.Vector3();

	let quality = 1;
	const tempo = { frames: 0, time: 0 };

	function layout() {
		const w = canvas.clientWidth || 1;
		const h = canvas.clientHeight || 1;
		// as sharp as the screen, up to a budget; softer if the machine falls behind
		const ratio =
			Math.min(window.devicePixelRatio || 1, 2, Math.sqrt((light ? 2.2e6 : 4e6) / (w * h))) *
			quality;
		renderer.setPixelRatio(ratio);
		renderer.setSize(w, h, false);
		finish.setSize(w, h, ratio);
		camera.aspect = w / h;
		portrait = w / h < 0.9;
	}

	function frame(now: number) {
		const dt = Math.min(0.05, (now - last) / 1000);
		last = now;
		if (!running) return;
		const time = now / 1000;
		options.tick(time, dt);

		tempo.frames++;
		tempo.time += dt;
		if (tempo.frames >= 80) {
			if (tempo.time / tempo.frames > 1 / 41 && quality > 0.56) {
				quality *= 0.82;
				layout();
			}
			tempo.frames = 0;
			tempo.time = 0;
		}

		const live = pulse.live ? 1 : 0;
		const beat = pulse.beat * live;
		const cheer =
			THREE.MathUtils.clamp(1 - (time - cheerAt - 2.2) / 1.2, 0, 1) * (time - cheerAt < 4 ? 1 : 0);
		const since = time - pulse.at;
		const hop =
			live && since > 0 && since < 0.38
				? Math.sin((since / 0.38) * Math.PI) * (0.25 + 0.75 * pulse.energy)
				: 0;
		hot.lerp(wantHot, Math.min(1, dt * 3));
		cool.copy(hot).offsetHSL(0.44, 0, 0.04);

		wallUniforms.uTime.value = time;
		wallUniforms.uBeat.value = beat;
		wallUniforms.uLive.value += (live - wallUniforms.uLive.value) * Math.min(1, dt * 3);
		crowd.update(time, dt, pulse);
		crowdUniforms.uCheer.value = cheer;
		const bars = options.spectrum(22);
		for (let i = 0; i < 22; i++) spectrum[i] = Math.round(bars[i] * 255);
		spectrumTex.needsUpdate = true;

		king.update(time, dt, pulse, cheer);
		dj.update(time, dt, pulse, cheer);
		king.head(kingAt);
		blob.position.x = king.group.position.x;
		blob.position.z = king.group.position.z;

		// a new look for the rig every sixteen beats, a new photo with it
		const nowPhrase = live ? Math.floor(pulse.count / 16) % 4 : -1;
		if (nowPhrase !== phrase) {
			phrase = nowPhrase;
			if (live && options.photos.length > 1) {
				const turn = Math.floor(pulse.count / 16) + Math.max(0, song);
				showPhoto(0, turn % options.photos.length);
				showPhoto(1, (turn + 1) % options.photos.length);
			}
		}
		const swap = Math.floor(pulse.count / 8) % 2 === 1;
		const drive = live ? 0.42 + 0.95 * beat + 0.3 * pulse.energy : 0.3;
		fixtures.forEach((f, i) => {
			let length = 62;
			let spread = 0.05;
			let power = drive;
			const t = f.n === 1 ? 0.5 : f.i / (f.n - 1);
			scratch.copy(swap ? cool : hot);
			if (f.bar === 'front') {
				if (phrase === 0)
					aim.set(
						f.at.x * 1.5 + Math.sin(time * 0.9 + f.i * 0.55) * 12,
						0.6,
						21 + Math.cos(time * 0.7 + f.i * 0.4) * 12
					);
				else if (phrase === 1)
					aim.set(
						-f.at.x * 1.3 + Math.sin(time * 0.5 + f.i) * 4,
						0.6,
						34 + Math.sin(time * 0.8 + f.i * 0.8) * 10
					);
				else if (phrase === 2) aim.set(f.at.x * 2.4 + Math.sin(time * 1.1 + f.i * 0.6) * 9, 34, 30);
				else if (phrase === 3)
					aim.set(Math.sin(time * 1.5 + f.i * 0.52) * 28, 0.6, 15 + (f.i % 3) * 11);
				else {
					// before the show: the rig idles, sweeping slowly over the field
					aim.set(
						f.at.x * 1.7 + Math.sin(time * 0.22 + f.i * 0.5) * 9,
						0.6 + (f.i % 2) * 22,
						20 + Math.cos(time * 0.17 + f.i * 0.7) * 9
					);
					scratch.copy(f.i % 2 ? cool : hot);
					power = 0.4;
				}
				if (f.i % 3 === 2 && live) scratch.copy(white);
			} else if (f.bar === 'back') {
				const a = (t - 0.5) * 1.8 + Math.sin(time * 0.6 + phrase) * 0.32;
				const e = 0.3 + 0.17 * Math.sin(time * 0.9 + f.i * 0.7) + beat * 0.04;
				aim.set(
					f.at.x + Math.sin(a) * Math.cos(e) * 60,
					f.at.y + Math.sin(e) * 60,
					f.at.z + Math.cos(a) * Math.cos(e) * 60
				);
				scratch.copy(swap ? hot : cool);
				length = 70;
			} else if (f.bar === 'floor') {
				aim.set(
					f.at.x + (Math.sin(time * 0.7 + f.i * 1.3) * 0.34 + (t - 0.5) * 0.7) * 40,
					f.at.y + 38,
					f.at.z + (0.22 + 0.2 * Math.sin(time * 0.5 + f.i)) * 40
				);
				scratch.copy(white);
				power *= 0.7;
				length = 34;
				spread = 0.035;
			} else {
				aim.copy(kingAt);
				aim.y -= 0.5;
				scratch.copy(white);
				power = 0.28 + 0.5 * live;
				spread = 0.014;
				length = f.at.distanceTo(aim) + 0.5;
			}
			// a moving head has weight: it swings to its mark, it does not jump there
			f.aim.lerp(aim, Math.min(1, dt * (f.bar === 'follow' ? 8 : 4.5)));
			dir.copy(f.aim).sub(f.at).normalize();
			q.setFromUnitVectors(zAxis, dir);
			size.set(length * spread, length * spread, length);
			beams.setMatrixAt(i, m.compose(f.at, q, size));
			if (f.bar === 'front') {
				crowdUniforms.uBeamDir.value[f.i].copy(dir);
				crowdUniforms.uBeamCol.value[f.i].copy(scratch).multiplyScalar(power * 2.4);
			}
			beams.setColorAt(i, scratch.multiplyScalar(power * 0.52));
			lenses3.setColorAt(i, scratch.multiplyScalar(power > 0.02 ? 8.5 : 0));
		});
		beams.instanceMatrix.needsUpdate = true;
		if (beams.instanceColor) beams.instanceColor.needsUpdate = true;
		if (lenses3.instanceColor) lenses3.instanceColor.needsUpdate = true;

		follow.target.position.copy(kingAt);
		follow.intensity = 90 + 110 * wallUniforms.uLive.value;
		key.target.position.copy(kingAt);
		key.intensity = 26 + 34 * wallUniforms.uLive.value;
		rim.target.position.copy(kingAt);
		rim.color.copy(cool);
		rim.intensity = 30 + 150 * wallUniforms.uLive.value * (0.6 + 0.6 * beat);
		washes[0].color.copy(hot);
		washes[1].color.copy(cool);
		for (const lamp of washes) lamp.intensity = live ? 26 + 110 * beat + 40 * pulse.energy : 12;
		edgeMat.color.copy(hot).multiplyScalar(0.5 + 2.6 * beat + 0.4 * live);
		boothMat.color.copy(cool).multiplyScalar(0.05 + 0.5 * beat * live);
		hazeMat.color.copy(hot).lerp(cool, 0.35);
		hazeMat.opacity = 0.015 + 0.035 * wallUniforms.uLive.value + 0.03 * beat;
		const flash = live ? (pulse.energy > 0.62 ? beat * beat * 5.5 : beat * 0.7) + 0.16 : 0.1;
		blinderMat.color.setRGB(flash, flash * 0.74, flash * 0.42);
		crowdUniforms.uStage.value
			.copy(hot)
			.lerp(white, 0.45)
			.multiplyScalar(live ? 0.3 + 0.7 * beat + flash * 0.22 : 0.26);

		if (confetti.visible) {
			const age = time - burstAt;
			if (age > 11) confetti.visible = false;
			else {
				flakes.forEach((f, i) => {
					// thrown up, then it flutters down as slowly as paper does
					f.v.y -= 9.8 * dt;
					const drag = f.v.y < 0 ? 3.4 : 0.9;
					f.v.multiplyScalar(Math.max(0, 1 - drag * dt));
					f.v.y = Math.max(f.v.y, -1.5);
					f.p.addScaledVector(f.v, dt);
					f.p.x += Math.sin(time * 3 + i) * 0.5 * dt;
					f.turn += dt * 7;
					q.setFromAxisAngle(f.spin, f.turn);
					size.setScalar(f.p.y < 0.03 ? 0 : 1.5);
					confetti.setMatrixAt(i, m.compose(f.p, q, size));
				});
				confetti.instanceMatrix.needsUpdate = true;
			}
		}

		// the vision mixer cuts on the beat, every eight of them
		// (with nothing playing it just takes a slow look round the field)
		const due = live ? pulse.count >= lastCut + 8 && pulse.beat > 0.9 : time - lastCutAt > 9;
		if (auto && due) {
			lastCut = pulse.count;
			lastCutAt = time;
			orderAt = (orderAt + 1) % order.length;
			cameraIndex = order[orderAt];
			options.onCut(cameraIndex);
		}
		if (!live) lastCut = 0;
		frameCamera(options.reducedMotion ? 40 : time, options.reducedMotion ? 0 : hop);
		finish.render(time);
	}

	layout();
	frameCamera(0, 0);
	renderer.setAnimationLoop(frame);

	return {
		setSong(index) {
			const next = options.songs[index];
			if (!next || index === song) return;
			song = index;
			writeTitle(next.title);
			loader.load(next.cover, (texture) => {
				if (song !== index) return texture.dispose();
				texture.colorSpace = THREE.SRGBColorSpace;
				texture.anisotropy = sharpest;
				const old = wallUniforms.tCover.value;
				wallUniforms.tCover.value = keep(texture);
				if (old !== banner) old.dispose();
				stageColour(texture.image as CanvasImageSource, wantHot);
			});
		},
		setCamera(index) {
			cameraIndex = THREE.MathUtils.clamp(index, 0, CAMERAS.length - 1);
			orderAt = Math.max(0, order.indexOf(cameraIndex));
			lastCut = pulse.count;
			lastCutAt = performance.now() / 1000;
		},
		setAuto(on) {
			auto = on;
			lastCut = pulse.count;
			lastCutAt = performance.now() / 1000;
		},
		cheer() {
			cheerAt = performance.now() / 1000;
			fire(cheerAt);
		},
		glance(x, y) {
			glance.x = x;
			glance.y = y;
		},
		resize: layout,
		setRunning(on) {
			running = on;
			last = performance.now();
		},
		dispose() {
			renderer.setAnimationLoop(null);
			disposables.forEach((d) => d.dispose());
			finish.dispose();
			renderer.dispose();
		}
	};
}
