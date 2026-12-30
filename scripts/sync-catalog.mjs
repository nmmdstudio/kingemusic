#!/usr/bin/env node
// Pulls King E's released catalog from the public iTunes lookup API and
// refreshes src/lib/data/catalog.json + static/images/covers/*.webp.
// Run after every new release:  bun run sync:catalog
import { mkdir, writeFile, access } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ARTIST_ID = 1643956015;
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const coverDir = join(root, 'static/images/covers');
const dataFile = join(root, 'src/lib/data/catalog.json');

const slugify = (s) =>
	s
		.toLowerCase()
		.replace(/\(.*?\)/g, (m) => (/(remaster)/i.test(m) ? ' remastered' : ''))
		.replace(/&/g, ' and ')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');

const res = await fetch(
	`https://itunes.apple.com/lookup?id=${ARTIST_ID}&entity=song&limit=200&country=in`
);
if (!res.ok) throw new Error(`iTunes lookup failed: ${res.status}`);
const { results } = await res.json();

const tracks = results
	.filter((r) => r.wrapperType === 'track' && r.artistId === ARTIST_ID)
	.sort((a, b) => (a.releaseDate < b.releaseDate ? 1 : -1));

await mkdir(coverDir, { recursive: true });
await mkdir(dirname(dataFile), { recursive: true });

const exists = (p) => access(p).then(() => true, () => false);
const out = [];
const seen = new Set();

for (const t of tracks) {
	const feat = t.trackName.match(/\(feat\.\s*(.+?)\)/i)?.[1] ?? null;
	const title = t.trackName.replace(/\s*\(feat\..*?\)/i, '').trim();
	let slug = slugify(t.trackName);
	while (seen.has(slug)) slug += '-2';
	seen.add(slug);

	for (const size of [320, 900]) {
		const file = join(coverDir, `${slug}-${size}.webp`);
		if (await exists(file)) continue;
		const url = t.artworkUrl100.replace(/\/\d+x\d+bb\.\w+$/, `/${size}x${size}bb.webp`);
		const img = await fetch(url);
		if (!img.ok) throw new Error(`cover failed for ${slug}: ${img.status}`);
		await writeFile(file, Buffer.from(await img.arrayBuffer()));
	}

	const secs = Math.round(t.trackTimeMillis / 1000);
	out.push({
		slug,
		title,
		feat,
		released: t.releaseDate.slice(0, 10),
		year: Number(t.releaseDate.slice(0, 4)),
		seconds: secs,
		duration: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`,
		explicit: t.trackExplicitness === 'explicit',
		cover: `/images/covers/${slug}`,
		preview: t.previewUrl ?? null,
		appleMusic: t.trackViewUrl.replace(/[?&]uo=\d+/, '')
	});
}

await writeFile(dataFile, JSON.stringify(out, null, '\t') + '\n');
console.log(`catalog: ${out.length} tracks → ${dataFile}`);
