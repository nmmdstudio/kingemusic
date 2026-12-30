// Packs the free (CC0) models the 3D variants use into static/models.
//
// The source packs are not kept in the repository. Download and unzip them
// into one folder, then run, from a folder where @gltf-transform/core,
// @gltf-transform/extensions, @gltf-transform/functions and sharp are installed:
//
//   node scripts/pack-models.mjs <folder with the unzipped packs> static/models
//
//   kcar/    Kenney, Car Kit            https://kenney.nl/assets/car-kit
//   snm/     Quaternius, Stylized Nature MegaKit
//                                       https://quaternius.com/packs/stylizednaturemegakit.html
//   pp/      Quaternius, Ultimate Modular Men and Women, one .glb per character,
//            as hosted by Poly Pizza    https://poly.pizza/u/Quaternius
//
// Every one of them is public domain (CC0 1.0).
import fs from 'node:fs';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, quantize, resample, simplify, textureCompress, weld } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

const [from, to] = process.argv.slice(2);
if (!from || !to) throw new Error('usage: pack-models.mjs <packs> <static/models>');
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const find = (dir, name) => {
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const full = path.join(dir, entry.name);
		if (entry.isDirectory()) {
			const hit = find(full, name);
			if (hit) return hit;
		} else if (entry.name === name) return full;
	}
	return null;
};

async function pack(source, out, { keep = null, size = 1024, drop = [], thin = 0, slack = 0.01 } = {}) {
	const document = await io.read(source);
	const root = document.getRoot();
	if (keep) {
		for (const animation of root.listAnimations()) {
			const name = animation.getName().split('|').pop();
			if (keep.includes(name)) animation.setName(name);
			else {
				for (const channel of animation.listChannels()) channel.dispose();
				for (const sampler of animation.listSamplers()) sampler.dispose();
				animation.dispose();
			}
		}
	}
	// normal and roughness maps are not worth their weight at this size
	for (const material of root.listMaterials()) {
		if (drop.includes('normal')) material.setNormalTexture(null);
		if (drop.includes('orm')) {
			material.setMetallicRoughnessTexture(null);
			material.setOcclusionTexture(null);
		}
	}
	// These figures are faceted, so every corner is stored once per face. Without
	// normals the corners weld, and then the mesh can be thinned; the page shades
	// the facets itself.
	if (thin) {
		for (const mesh of root.listMeshes()) {
			for (const primitive of mesh.listPrimitives()) primitive.setAttribute('NORMAL', null);
		}
	}
	await document.transform(
		dedup(),
		weld(),
		...(thin ? [simplify({ simplifier: MeshoptSimplifier, ratio: thin, error: slack })] : []),
		resample(),
		prune(),
		// smaller numbers, read natively by three.js (KHR_mesh_quantization)
		quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12, quantizeWeight: 8 }),
		textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [size, size], quality: 86 })
	);
	fs.mkdirSync(path.dirname(out), { recursive: true });
	await io.write(out, document);
	console.log(path.relative(to, out).padEnd(34), (fs.statSync(out).size / 1024).toFixed(0) + ' KB');
}

const cars = ['sedan-sports', 'sedan', 'hatchback-sports', 'suv', 'suv-luxury', 'taxi', 'van', 'delivery', 'truck', 'police'];
for (const name of cars) {
	await pack(find(path.join(from, 'kcar'), `${name}.glb`), path.join(to, 'cars', `${name}.glb`), { size: 512 });
}
for (const name of ['CommonTree_1', 'CommonTree_2', 'CommonTree_3', 'CommonTree_4', 'CommonTree_5', 'Bush_Common', 'Bush_Common_Flowers']) {
	const source = find(path.join(from, 'snm', 'x', 'glTF'), `${name}.gltf`);
	const out = path.join(to, 'nature', name.toLowerCase().replace(/_/g, '-'));
	await pack(source, `${out}.glb`, { size: 512, drop: ['normal', 'orm'] });
}
const people = {
	hoodie: 'Hoodie_Character-gKLBoRsyKe',
	casual: 'Casual_Character-kZ3DmIoGip',
	punk: 'Punk-BTALZymknF',
	rocker: 'Punk-djXoqejw6w',
	beach: 'Beach_Character-DojKLcO34E',
	jacket: 'Animated_Woman-qJ2gsTUBHL',
	dress: 'Animated_Woman-nIItLV9nxS',
	suit: 'Business_Man-JFrLIKqvCH',
	worker: 'Worker-Yg2bQZO6Hj'
};
for (const [name, file] of Object.entries(people)) {
	// the two on stage in the concert are the only ones seen close up
	if (name === 'hoodie' || name === 'casual')
		await pack(path.join(from, 'pp', `${file}.glb`), path.join(to, 'people', `${name}.glb`), { keep: [] });
	// a lighter copy, with no clips, for a crowd of hundreds
	await pack(path.join(from, 'pp', `${file}.glb`), path.join(to, 'people', `${name}-lite.glb`), { keep: [], thin: 0.4 });
	// and a rough one for the back of the field
	await pack(path.join(from, 'pp', `${file}.glb`), path.join(to, 'people', `${name}-far.glb`), { keep: [], thin: 0.08, slack: 0.06 });
}
