import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { assemble, createPoser, freeze, loadFigure, loadModel, type Look } from '../figures';
import type { Car } from './models';

// The things in the city that were modelled by hand, by other people, and
// given away (all CC0, see static/models/README.md): Kenney's cars,
// Quaternius's trees and people.

export type Kit = {
	/** The car you drive: about four metres long, nose towards +z. */
	hero(keep: Keep, env: THREE.Texture | null): Car & { length: number; width: number };
	/** Other people's cars, each one geometry, nose towards +z. */
	traffic: { geometry: THREE.BufferGeometry; length: number; width: number }[];
	paint: THREE.Texture;
	trees: Tree[];
	bushes: { geometry: THREE.BufferGeometry; map: THREE.Texture }[];
	/** People standing about, each frozen in a pose and coloured per corner. */
	people: THREE.BufferGeometry[];
	dispose(): void;
};

export type Tree = {
	bark: THREE.BufferGeometry;
	leaves: THREE.BufferGeometry;
	barkMap: THREE.Texture | null;
	leafMap: THREE.Texture | null;
	/** How far the canopy spreads from the trunk, and how tall it stands. */
	reach: number;
	height: number;
};

type Keep = <T extends { dispose(): void }>(x: T) => T;

const CAR_SCALE = 1.52;

/** Every mesh under `root`, in the space of `root`, split by material. */
function flatten(root: THREE.Object3D, matrix = new THREE.Matrix4()) {
	const out: {
		geometry: THREE.BufferGeometry;
		material: THREE.MeshStandardMaterial;
		name: string;
	}[] = [];
	root.updateMatrixWorld(true);
	const origin = root.matrixWorld.clone().invert();
	root.traverse((o) => {
		const mesh = o as THREE.Mesh;
		if (!mesh.isMesh) return;
		const geometry = mesh.geometry.clone();
		// packed attributes become plain numbers, so that meshes can be merged
		for (const name of Object.keys(geometry.attributes)) {
			const a = geometry.getAttribute(name);
			if (a.array instanceof Float32Array && !(a as THREE.BufferAttribute).normalized) continue;
			const plain = new Float32Array(a.count * a.itemSize);
			for (let i = 0; i < a.count; i++) {
				for (let k = 0; k < a.itemSize; k++) plain[i * a.itemSize + k] = a.getComponent(i, k);
			}
			geometry.setAttribute(name, new THREE.BufferAttribute(plain, a.itemSize));
		}
		geometry.applyMatrix4(
			new THREE.Matrix4().multiplyMatrices(origin, mesh.matrixWorld).premultiply(matrix)
		);
		out.push({ geometry, material: mesh.material as THREE.MeshStandardMaterial, name: mesh.name });
	});
	return out;
}

const only = (geometry: THREE.BufferGeometry, names: string[]) => {
	for (const name of Object.keys(geometry.attributes)) {
		if (!names.includes(name)) geometry.deleteAttribute(name);
	}
	return geometry;
};

const CARS = ['sedan', 'hatchback-sports', 'suv', 'suv-luxury', 'taxi', 'van', 'delivery', 'truck'];
const TREES = ['commontree-1', 'commontree-2', 'commontree-3', 'commontree-4', 'commontree-5'];
const BUSHES = ['bush-common', 'bush-common-flowers'];
const PEOPLE: { file: string; look: Look }[] = [
	{ file: 'casual', look: { skin: 0x9a6a48, hair: 0x15110f, top: 0xf2efe6, bottom: 0x2c3e66 } },
	{ file: 'hoodie', look: { skin: 0x7d5236, hair: 0x15110f, top: 0xd6402f, bottom: 0x23252b } },
	{ file: 'jacket', look: { skin: 0xa87650, hair: 0x1a1412, top: 0xf2c14e, bottom: 0x2a4f8f } },
	{ file: 'dress', look: { skin: 0x8c5c3e, hair: 0x15110f, top: 0xc2336b, bottom: 0xc2336b } },
	{ file: 'suit', look: { skin: 0x8a5a3a, hair: 0x1b1614, top: 0x2f3a55, bottom: 0x2f3a55 } },
	{ file: 'worker', look: { skin: 0x74492e, hair: 0x15110f } },
	{ file: 'beach', look: { skin: 0x9a6a48, hair: 0x15110f, top: 0x2f8f6b, bottom: 0x8a7a5c } },
	{ file: 'rocker', look: { skin: 0xa87650, hair: 0x2a1a14, top: 0x6a3fa0, bottom: 0x1c1d22 } }
];

/**
 * Kenney paints his cars in pastels, which wash out under a low sun. This
 * deepens the paint without touching the texture.
 */
export function richer<T extends THREE.Material>(material: T): T {
	material.onBeforeCompile = (shader) => {
		shader.fragmentShader = shader.fragmentShader.replace(
			'#include <map_fragment>',
			`#include <map_fragment>
			{
				float grey = dot( diffuseColor.rgb, vec3( 0.3, 0.59, 0.11 ) );
				diffuseColor.rgb = clamp( mix( vec3( grey ), diffuseColor.rgb, 1.7 ), 0.0, 1.0 );
				diffuseColor.rgb *= mix( 0.62, 0.9, smoothstep( 0.5, 0.95, grey ) );
			}`
		);
	};
	material.customProgramCacheKey = () => 'richer';
	return material;
}

export async function loadKit(base: string): Promise<Kit> {
	const url = (path: string) => `${base}/models/${path}.glb`;
	const [heroFile, cars, trees, bushes, figures] = await Promise.all([
		loadModel(url('cars/sedan-sports')),
		Promise.all(CARS.map((n) => loadModel(url(`cars/${n}`)))),
		Promise.all(TREES.map((n) => loadModel(url(`nature/${n}`)))),
		Promise.all(BUSHES.map((n) => loadModel(url(`nature/${n}`)))),
		Promise.all(PEOPLE.map((p) => loadFigure(url(`people/${p.file}-lite`))))
	]);
	const owned: { dispose(): void }[] = [];

	// Kenney's cars are toys: a little short and tall. Scaled up they are the
	// size of a hatchback. Their noses already point to +z.
	const grow = new THREE.Matrix4().makeScale(CAR_SCALE, CAR_SCALE, CAR_SCALE);
	const paint = (heroFile.scene.getObjectByProperty('isMesh', true) as THREE.Mesh)
		.material as THREE.MeshStandardMaterial;
	const paintMap = paint.map!;
	paintMap.anisotropy = 8;
	owned.push(paintMap);

	const traffic = cars.map((file) => {
		const parts = flatten(file.scene, grow).map((p) =>
			only(p.geometry, ['position', 'normal', 'uv'])
		);
		const geometry = mergeGeometries(parts)!;
		parts.forEach((p) => p.dispose());
		geometry.computeBoundingBox();
		const box = geometry.boundingBox!;
		owned.push(geometry);
		return { geometry, length: box.max.z - box.min.z, width: box.max.x - box.min.x };
	});

	const treeKit: Tree[] = trees.map((file) => {
		const parts = flatten(file.scene);
		const leaf = parts.find((p) => /lea/i.test(p.material.name)) ?? parts[parts.length - 1];
		const wood = parts.find((p) => p !== leaf) ?? parts[0];
		const bark = only(wood.geometry, ['position', 'normal', 'uv']);
		const leaves = only(leaf.geometry, ['position', 'normal', 'uv']);
		leaves.computeBoundingBox();
		const box = leaves.boundingBox!;
		owned.push(bark, leaves);
		for (const map of [wood.material.map, leaf.material.map]) {
			if (!map) continue;
			map.anisotropy = 4;
			owned.push(map);
		}
		return {
			bark,
			leaves,
			barkMap: wood.material.map,
			leafMap: leaf.material.map,
			reach: Math.max(box.max.x, -box.min.x, box.max.z, -box.min.z),
			height: box.max.y
		};
	});

	const bushKit = bushes.map((file) => {
		const parts = flatten(file.scene);
		const geometry = mergeGeometries(
			parts.map((p) => only(p.geometry, ['position', 'normal', 'uv']))
		)!;
		// they are modelled with their roots under the ground
		geometry.computeBoundingBox();
		geometry.translate(0, -geometry.boundingBox!.min.y * 0.5, 0);
		owned.push(geometry);
		const map = parts[0].material.map!;
		owned.push(map);
		return { geometry, map };
	});

	// people: a handful of stances, so that no two neighbours stand alike
	const people: THREE.BufferGeometry[] = [];
	figures.forEach((figure, i) => {
		const { parts, rig } = figure;
		const body = assemble([parts.head, parts.body, parts.legs, parts.feet], PEOPLE[i].look);
		const poser = createPoser(rig);
		for (const stance of [0, 1]) {
			const pose = poser.begin();
			const lean = stance ? -1 : 1;
			// weight on one leg, a hand on a hip or in a pocket, looking down the road
			pose.turn('Hips', 0, 0, 0.05 * lean);
			pose.turn('Abdomen', 0.03, 0, -0.04 * lean);
			pose.turn('Chest', 0, 0.12 * lean, -0.03 * lean);
			pose.turn('Head', 0.06, 0.32 * lean, 0);
			pose.turn('UpperArmL', stance ? -0.5 : 0.08, 0, stance ? 0.18 : 0.06);
			pose.turn('LowerArmL', stance ? -1.5 : -0.2, 0, 0);
			pose.turn('UpperArmR', 0.1, 0, stance ? -0.07 : -0.3);
			pose.turn('LowerArmR', stance ? -0.25 : -0.9, stance ? 0 : 0.6, 0);
			pose.turn('UpperLegL', stance ? 0 : -0.12, 0, 0.03);
			pose.turn('LowerLegL', stance ? 0 : 0.2, 0, 0);
			pose.turn('UpperLegR', stance ? -0.1 : 0, 0, -0.03);
			pose.turn('LowerLegR', stance ? 0.18 : 0, 0, 0);
			poser.apply();
			const frozen = freeze(body, poser, rig.bones.length);
			owned.push(frozen);
			people.push(frozen);
		}
		body.dispose();
	});

	return {
		traffic,
		paint: paintMap,
		trees: treeKit,
		bushes: bushKit,
		people,
		hero(keep, env) {
			const group = new THREE.Group();
			const body = new THREE.Group();
			group.add(body);
			const shell = keep(
				richer(
					new THREE.MeshPhysicalMaterial({
						map: paintMap,
						roughness: 0.46,
						metalness: 0.06,
						clearcoat: 0.35,
						clearcoatRoughness: 0.3,
						envMap: env,
						envMapIntensity: 0.3
					})
				)
			);
			const rubber = keep(
				richer(new THREE.MeshStandardMaterial({ map: paintMap, roughness: 0.7 }))
			);
			const wheels: THREE.Object3D[] = [];
			const steering: THREE.Object3D[] = [];
			let radius = 0.4;
			const box = new THREE.Box3();
			for (const part of flatten(heroFile.scene, grow)) {
				const geometry = keep(only(part.geometry, ['position', 'normal', 'uv']));
				if (part.name.startsWith('wheel')) {
					// a wheel turns about its own middle
					geometry.computeBoundingBox();
					const middle = geometry.boundingBox!.getCenter(new THREE.Vector3());
					radius = (geometry.boundingBox!.max.y - geometry.boundingBox!.min.y) / 2;
					geometry.translate(-middle.x, -middle.y, -middle.z);
					const wheel = new THREE.Mesh(geometry, rubber);
					wheel.castShadow = true;
					const pivot = new THREE.Group();
					pivot.position.copy(middle);
					pivot.add(wheel);
					group.add(pivot);
					wheels.push(wheel);
					if (part.name.includes('front')) steering.push(pivot);
				} else {
					const mesh = new THREE.Mesh(geometry, shell);
					mesh.castShadow = true;
					body.add(mesh);
					geometry.computeBoundingBox();
					box.union(geometry.boundingBox!);
				}
			}
			// lamps: small panes over the painted ones, so that they can be switched on
			const headlamps = keep(new THREE.MeshBasicMaterial({ color: 0xffffff }));
			const brake = keep(new THREE.MeshBasicMaterial({ color: 0xe01a12 }));
			const wide = box.max.x - box.min.x;
			const tall = box.max.y - box.min.y;
			const pane = keep(new THREE.PlaneGeometry(wide * 0.2, tall * 0.1));
			for (const side of [-1, 1]) {
				const front = new THREE.Mesh(pane, headlamps);
				front.position.set(side * wide * 0.31, box.min.y + tall * 0.47, box.max.z + 0.012);
				body.add(front);
				const rear = new THREE.Mesh(pane, brake);
				rear.rotation.y = Math.PI;
				rear.position.set(side * wide * 0.31, box.min.y + tall * 0.5, box.min.z - 0.012);
				body.add(rear);
			}
			return {
				group,
				body,
				wheels,
				steering,
				wheelRadius: radius,
				brake,
				headlamps,
				paint: shell,
				glass: shell,
				length: box.max.z - box.min.z,
				width: wide
			};
		},
		dispose() {
			owned.forEach((o) => o.dispose());
		}
	};
}
