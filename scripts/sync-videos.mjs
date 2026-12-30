#!/usr/bin/env node
// Stores a local thumbnail for every video listed in src/lib/data/site.ts,
// so the page makes no request to YouTube until a visitor opens a video.
// Run after editing the list:  bun run sync:videos
import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'static/images/videos');
const source = await readFile(join(root, 'src/lib/data/site.ts'), 'utf8');
const block = source.slice(source.indexOf('export const videos'), source.indexOf('export const mission'));
const ids = [...block.matchAll(/id:\s*'([\w-]{11})'/g)].map((m) => m[1]);

await mkdir(outDir, { recursive: true });
const exists = (p) => access(p).then(() => true, () => false);

for (const id of ids) {
	const file = join(outDir, `${id}.webp`);
	if (await exists(file)) continue;
	let saved = false;
	for (const name of ['maxresdefault', 'sddefault', 'hqdefault']) {
		const res = await fetch(`https://i.ytimg.com/vi_webp/${id}/${name}.webp`);
		if (!res.ok) continue;
		await writeFile(file, Buffer.from(await res.arrayBuffer()));
		console.log(`${id}: ${name}`);
		saved = true;
		break;
	}
	if (!saved) console.warn(`${id}: no thumbnail found`);
}
console.log(`videos: ${ids.length} thumbnails in ${outDir}`);
