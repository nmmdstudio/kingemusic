import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';

// The people in the 3D variants are Quaternius's "Ultimate Modular" men and
// women (CC0, see static/models/README.md). Each file is one skeleton and four
// skinned parts: a head, a body, legs and feet. Because every man shares one
// skeleton, and every woman another, parts can be swapped between files.
//
// A Figure is one of them made ready to use: the parts merged into a single
// geometry, coloured per corner, and the bones to move it with.

export type PartName = 'head' | 'body' | 'legs' | 'feet';

/** What a patch of the mesh is, so that it can be given a new colour. */
export const PAINT = { fixed: 0, skin: 1, hair: 2, top: 3, bottom: 4, shoes: 5 } as const;
export type Paint = (typeof PAINT)[keyof typeof PAINT];

export type Part = {
	/** In metres, feet on the ground, facing +z, arms out as the mesh was bound. */
	position: Float32Array;
	normal: Float32Array | null;
	colour: Float32Array;
	paint: Float32Array;
	skinIndex: Uint16Array;
	skinWeight: Float32Array;
	index: Uint32Array;
};

export type Rig = {
	/** The top of the skeleton; add it to a scene to animate it. */
	root: THREE.Object3D;
	bones: THREE.Bone[];
	names: string[];
	/** From a corner of the mesh, as bound, into each bone's own space. */
	inverses: THREE.Matrix4[];
	clips: THREE.AnimationClip[];
};

export type Figure = { parts: Record<PartName, Part>; rig: Rig; height: number };

const loader = new GLTFLoader();
const files = new Map<string, Promise<GLTF>>();
/** Loads a .glb once, however many callers ask for it. */
export function loadModel(url: string): Promise<GLTF> {
	let file = files.get(url);
	if (!file) {
		file = loader.loadAsync(url);
		files.set(url, file);
	}
	return file;
}

const SKIN = /skin/i;
const HAIR = /hair|eyebrow|moustache|beard/i;

function partOf(name: string): PartName | null {
	const n = name.toLowerCase();
	if (n.includes('head')) return 'head';
	if (n.includes('body')) return 'body';
	if (n.includes('legs')) return 'legs';
	if (n.includes('feet')) return 'feet';
	return null;
}

/** Reads one of the character files into parts and a rig. */
export async function loadFigure(url: string): Promise<Figure> {
	const gltf = await loadModel(url);
	// every caller gets its own skeleton to pose
	const scene = cloneSkinned(gltf.scene);
	scene.updateMatrixWorld(true);
	const meshes: THREE.SkinnedMesh[] = [];
	scene.traverse((o) => {
		if ((o as THREE.SkinnedMesh).isSkinnedMesh) meshes.push(o as THREE.SkinnedMesh);
	});
	if (!meshes.length) throw new Error(`no figure in ${url}`);
	const skeleton = meshes[0].skeleton;
	const bones = skeleton.bones;
	// The mesh is stored with its arms out (the pose it was bound in), which
	// is not the pose the skeleton rests in. Corners are kept in that bound
	// pose, in metres; these take one from there into a bone's own space.
	const bound = skeleton.boneInverses;
	const unbind = new THREE.Matrix4().multiplyMatrices(bones[0].matrixWorld, bound[0]).invert();
	const inverses = bound.map((m) => m.clone().multiply(unbind));

	const lists: Record<PartName, THREE.SkinnedMesh[]> = { head: [], body: [], legs: [], feet: [] };
	for (const mesh of meshes) {
		const part = partOf(mesh.name) ?? partOf(mesh.parent?.name ?? '');
		if (part) lists[part].push(mesh);
	}

	const v = new THREE.Vector3();
	const n = new THREE.Vector3();
	const colour = new THREE.Color();
	const toRest = new THREE.Matrix4();
	const turn = new THREE.Matrix3();
	let top = 0;

	const build = (name: PartName): Part => {
		const position: number[] = [];
		const normal: number[] = [];
		const colours: number[] = [];
		const paint: number[] = [];
		const skinIndex: number[] = [];
		const skinWeight: number[] = [];
		const index: number[] = [];
		let smooth = true;
		// the biggest patch of cloth on a part is the one that takes a new colour
		let biggest = '';
		let most = 0;
		// (soles and laces are white or grey: on a shoe, it is the other colour)
		const trim = /^(white|grey|gray)$/i;
		for (const plain of [false, true]) {
			for (const mesh of lists[name]) {
				const material = mesh.material as THREE.MeshStandardMaterial;
				const size = mesh.geometry.getAttribute('position').count;
				if (SKIN.test(material.name) || HAIR.test(material.name)) continue;
				if (name === 'feet' && !plain && trim.test(material.name)) continue;
				if (size > most) {
					most = size;
					biggest = material.name;
				}
			}
			if (biggest) break;
		}
		for (const mesh of lists[name]) {
			const geometry = mesh.geometry;
			const material = mesh.material as THREE.MeshStandardMaterial;
			const at = geometry.getAttribute('position');
			const facing = geometry.getAttribute('normal');
			const joints = geometry.getAttribute('skinIndex');
			const weights = geometry.getAttribute('skinWeight');
			if (!facing) smooth = false;
			// Where this mesh's own numbers sit in the world at rest. The file
			// packs positions tightly, and each mesh unpacks them its own way.
			toRest.multiplyMatrices(bones[0].matrixWorld, mesh.skeleton.boneInverses[0]);
			turn.setFromMatrix4(toRest);
			const what: Paint = SKIN.test(material.name)
				? PAINT.skin
				: HAIR.test(material.name)
					? PAINT.hair
					: material.name !== biggest
						? PAINT.fixed
						: name === 'body'
							? PAINT.top
							: name === 'legs'
								? PAINT.bottom
								: name === 'feet'
									? PAINT.shoes
									: PAINT.fixed;
			colour.copy(material.color);
			const first = position.length / 3;
			for (let i = 0; i < at.count; i++) {
				v.fromBufferAttribute(at, i).applyMatrix4(toRest);
				position.push(v.x, v.y, v.z);
				top = Math.max(top, v.y);
				if (facing) {
					n.fromBufferAttribute(facing, i).applyMatrix3(turn).normalize();
					normal.push(n.x, n.y, n.z);
				}
				colours.push(colour.r, colour.g, colour.b);
				paint.push(what);
				// normalised so that the four weights add up to one
				let sum = 0;
				for (let k = 0; k < 4; k++) sum += weights.getComponent(i, k);
				for (let k = 0; k < 4; k++) {
					skinIndex.push(joints.getComponent(i, k));
					skinWeight.push(weights.getComponent(i, k) / (sum || 1));
				}
			}
			const order = geometry.getIndex();
			if (order) for (let i = 0; i < order.count; i++) index.push(first + order.getX(i));
			else for (let i = 0; i < at.count; i++) index.push(first + i);
		}
		return {
			position: new Float32Array(position),
			normal: smooth ? new Float32Array(normal) : null,
			colour: new Float32Array(colours),
			paint: new Float32Array(paint),
			skinIndex: new Uint16Array(skinIndex),
			skinWeight: new Float32Array(skinWeight),
			index: new Uint32Array(index)
		};
	};

	const parts = {
		head: build('head'),
		body: build('body'),
		legs: build('legs'),
		feet: build('feet')
	};
	// what is kept from here on is the skeleton; the meshes it came with are done with
	for (const mesh of meshes) mesh.removeFromParent();
	let root: THREE.Object3D = bones[0];
	while (root.parent && root.parent !== scene) root = root.parent;
	return {
		parts,
		rig: {
			root,
			bones,
			names: bones.map((b) => b.name.replace(/[._]/g, '')),
			inverses,
			clips: gltf.animations
		},
		height: top
	};
}

export type Look = { skin?: number; hair?: number; top?: number; bottom?: number; shoes?: number };

/**
 * One geometry from four parts, which may come from different figures with the
 * same skeleton. With a `look`, the patches that can be recoloured are; without
 * one they keep an attribute, `paint`, saying what they are.
 */
export function assemble(parts: Part[], look?: Look): THREE.BufferGeometry {
	const count = parts.reduce((sum, p) => sum + p.position.length / 3, 0);
	const position = new Float32Array(count * 3);
	const colour = new Float32Array(count * 3);
	const paint = new Float32Array(count);
	const skinIndex = new Uint16Array(count * 4);
	const skinWeight = new Float32Array(count * 4);
	const smooth = parts.every((p) => p.normal);
	const normal = smooth ? new Float32Array(count * 3) : null;
	const index: number[] = [];
	const tint = new THREE.Color();
	const slots: (number | undefined)[] = look
		? [undefined, look.skin, look.hair, look.top, look.bottom, look.shoes]
		: [];
	let at = 0;
	for (const p of parts) {
		const size = p.position.length / 3;
		position.set(p.position, at * 3);
		if (normal && p.normal) normal.set(p.normal, at * 3);
		paint.set(p.paint, at);
		skinIndex.set(p.skinIndex, at * 4);
		skinWeight.set(p.skinWeight, at * 4);
		for (let i = 0; i < size; i++) {
			const hex = slots[p.paint[i]];
			if (hex === undefined) {
				colour[(at + i) * 3] = p.colour[i * 3];
				colour[(at + i) * 3 + 1] = p.colour[i * 3 + 1];
				colour[(at + i) * 3 + 2] = p.colour[i * 3 + 2];
			} else {
				tint.setHex(hex);
				colour[(at + i) * 3] = tint.r;
				colour[(at + i) * 3 + 1] = tint.g;
				colour[(at + i) * 3 + 2] = tint.b;
			}
		}
		for (let i = 0; i < p.index.length; i++) index.push(at + p.index[i]);
		at += size;
	}
	const geometry = new THREE.BufferGeometry();
	geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
	geometry.setAttribute('color', new THREE.BufferAttribute(colour, 3));
	geometry.setAttribute('paint', new THREE.BufferAttribute(paint, 1));
	geometry.setAttribute('skinIndex', new THREE.BufferAttribute(skinIndex, 4));
	geometry.setAttribute('skinWeight', new THREE.BufferAttribute(skinWeight, 4));
	geometry.setIndex(index);
	if (normal) geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
	else geometry.computeVertexNormals();
	return geometry;
}

// ---- posing
//
// A pose is a turn for each bone that needs one, given about the figure's own
// axes as it stands at rest: x to its left, y up, z the way it faces. A turn is
// carried along by whatever the bones above it are doing, so "bend the elbow"
// means the same thing whether the arm is hanging or raised.

export type Pose = {
	turn(bone: string, x: number, y?: number, z?: number): void;
	/** The same, for a turn already worked out. */
	spin(bone: string, turn: THREE.Quaternion): void;
	/** Lift (or drop) the whole figure, in metres, after its feet are planted. */
	lift: number;
	/** Keep the lower foot on the ground. */
	planted: boolean;
};

export type Poser = {
	/** Clear every turn. */
	begin(): Pose;
	/** Apply the turns to the bones. */
	apply(): void;
	/** After `apply`: what takes a corner of the mesh at rest to where it is now. */
	matrix(bone: number, target: THREE.Matrix4): THREE.Matrix4;
	index(bone: string): number;
	/** Where a bone is now, in the figure's own space. */
	where(bone: string, target: THREE.Vector3): THREE.Vector3;
};

export function createPoser(rig: Rig): Poser {
	const { bones, names, inverses, root } = rig;
	const lookup = new Map(names.map((n, i) => [n, i]));
	const count = bones.length;
	root.updateMatrixWorld(true);
	const origin = root.parent ? root.parent.matrixWorld.clone().invert() : new THREE.Matrix4();
	const restWorld = bones.map((b) => b.getWorldQuaternion(new THREE.Quaternion()));
	const restMatrix = bones.map((b) => b.matrixWorld.clone());
	const restPlace = bones.map((b) => b.position.clone());
	const parent = bones.map((b) => bones.indexOf(b.parent as THREE.Bone));
	const aboveRoot = new THREE.Quaternion();
	if (bones[0].parent) bones[0].parent.getWorldQuaternion(aboveRoot);
	const turns = bones.map(() => new THREE.Quaternion());
	const turned = new Uint8Array(count);
	const carry = bones.map(() => new THREE.Quaternion());
	const world = bones.map(() => new THREE.Quaternion());
	const euler = new THREE.Euler();
	const q = new THREE.Quaternion();
	const v = new THREE.Vector3();
	const m = new THREE.Matrix4();
	// the bone the whole figure hangs from: the legs and the spine both start here
	const hips = lookup.get('Body') ?? lookup.get('Hips') ?? 0;
	// In this skeleton the feet are not joined to the shins: they sit on the
	// ground by themselves, so that a walk cycle can plant them. Here they are
	// made to follow the shin, as an ankle does.
	const feet = (['L', 'R'] as const)
		.map((side) => ({
			foot: lookup.get(`Foot${side}`) ?? -1,
			shin: lookup.get(`LowerLeg${side}`) ?? -1
		}))
		.filter((f) => f.foot >= 0 && f.shin >= 0)
		.map((f) => ({
			...f,
			// where the foot is at rest, seen from the shin
			held: new THREE.Vector3()
				.setFromMatrixPosition(restMatrix[f.foot])
				.applyMatrix4(restMatrix[f.shin].clone().invert()),
			ground: new THREE.Vector3().setFromMatrixPosition(restMatrix[f.foot]).applyMatrix4(origin).y,
			at: new THREE.Vector3()
		}));
	const follows = new Int16Array(count).fill(-1);
	for (const f of feet) follows[f.foot] = f.shin;
	// how far a metre is, measured where the hips are moved
	const scale = bones[hips].parent
		? bones[hips].parent!.getWorldScale(new THREE.Vector3()).y || 1
		: 1;
	const hipsUp = new THREE.Vector3(0, 1, 0);
	if (bones[hips].parent) {
		bones[hips].parent!.getWorldQuaternion(q);
		hipsUp.applyQuaternion(q.invert());
	}
	const worldUp = new THREE.Vector3();

	const pose: Pose = {
		turn(bone, x, y = 0, z = 0) {
			const i = lookup.get(bone);
			if (i === undefined) return;
			turns[i].setFromEuler(euler.set(x, y, z, 'YXZ'));
			turned[i] = 1;
		},
		spin(bone, turn) {
			const i = lookup.get(bone);
			if (i === undefined) return;
			turns[i].copy(turn);
			turned[i] = 1;
		},
		lift: 0,
		planted: true
	};

	return {
		begin() {
			turned.fill(0);
			pose.lift = 0;
			pose.planted = true;
			return pose;
		},
		apply() {
			// the figure may have been moved since the last pose
			if (root.parent) origin.copy(root.parent.matrixWorld).invert();
			for (let i = 0; i < count; i++) {
				const p = parent[i];
				const above = p < 0 ? aboveRoot : world[p];
				// what carries this bone: the one it hangs from, or the one it follows
				const from = follows[i] >= 0 ? follows[i] : p;
				if (from < 0) carry[i].identity();
				else carry[i].copy(carry[from]);
				if (turned[i]) carry[i].multiply(turns[i]);
				// carry is everything above, then this bone's own turn; it acts on
				// the bone as it sat at rest
				world[i].copy(carry[i]).multiply(restWorld[i]);
				bones[i].quaternion.copy(q.copy(above).invert()).multiply(world[i]);
				bones[i].position.copy(restPlace[i]);
			}
			root.updateMatrixWorld(true);
			// where the shins have put the feet
			let low = Infinity;
			for (const f of feet) {
				f.at.copy(f.held).applyMatrix4(bones[f.shin].matrixWorld);
				low = Math.min(low, v.copy(f.at).applyMatrix4(origin).y - f.ground);
			}
			const rise = pose.lift - (pose.planted && feet.length ? low : 0);
			if (Math.abs(rise) > 1e-5) bones[hips].position.addScaledVector(hipsUp, rise / scale);
			worldUp.set(0, 1, 0).transformDirection(m.copy(origin).invert());
			for (const f of feet) {
				const above = bones[f.foot].parent!;
				f.at.addScaledVector(worldUp, rise);
				bones[f.foot].position.copy(f.at).applyMatrix4(m.copy(above.matrixWorld).invert());
			}
			root.updateMatrixWorld(true);
		},
		matrix(bone, target) {
			return target.multiplyMatrices(bones[bone].matrixWorld, inverses[bone]).premultiply(origin);
		},
		index: (bone) => lookup.get(bone) ?? -1,
		where(bone, target) {
			const i = lookup.get(bone);
			if (i === undefined) return target.set(0, 0, 0);
			return target.setFromMatrixPosition(bones[i].matrixWorld).applyMatrix4(origin);
		}
	};
}

/** A figure frozen in a pose: plain geometry, for standing about in a street. */
export function freeze(
	geometry: THREE.BufferGeometry,
	poser: Poser,
	bones: number
): THREE.BufferGeometry {
	const matrices = Array.from({ length: bones }, (_, i) => poser.matrix(i, new THREE.Matrix4()));
	const at = geometry.getAttribute('position');
	const joints = geometry.getAttribute('skinIndex');
	const weights = geometry.getAttribute('skinWeight');
	const out = new Float32Array(at.count * 3);
	const v = new THREE.Vector3();
	const sum = new THREE.Vector3();
	const moved = new THREE.Vector3();
	for (let i = 0; i < at.count; i++) {
		v.fromBufferAttribute(at, i);
		sum.set(0, 0, 0);
		for (let k = 0; k < 4; k++) {
			const w = weights.getComponent(i, k);
			if (!w) continue;
			sum.addScaledVector(moved.copy(v).applyMatrix4(matrices[joints.getComponent(i, k)]), w);
		}
		out.set([sum.x, sum.y, sum.z], i * 3);
	}
	const frozen = new THREE.BufferGeometry();
	frozen.setAttribute('position', new THREE.BufferAttribute(out, 3));
	frozen.setAttribute('color', geometry.getAttribute('color').clone());
	frozen.setIndex(geometry.getIndex()!.clone());
	// faceted, like the models they came from
	const flat = frozen.toNonIndexed();
	flat.computeVertexNormals();
	frozen.dispose();
	return flat;
}
