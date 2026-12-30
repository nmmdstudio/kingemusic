#!/usr/bin/env node
// Builds the piece of Bengaluru that variant B drives through: a real loop in
// Koramangala (Mahayogi Vemana Road, Sarjapura Road, Hosur Road, 80 Feet
// Road) with the streets, building footprints, parks and lakes around it.
//
// Map data © OpenStreetMap contributors, available under the Open Database
// Licence (https://www.openstreetmap.org/copyright). The page credits it.
//
// Run:  bun run sync:city            (asks the Overpass API)
//       bun run sync:city -- --raw file.json   (reuses a saved response)
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outFile = join(root, 'static/variant-b/koramangala.json');

// South, west, north, east.
const BBOX = [12.924, 77.606, 12.946, 77.636];
const ORIGIN = { lat: 12.9325, lon: 77.6195 };

// The lap, clockwise, as junctions the route has to pass through.
const WAYPOINTS = [
	[12.937197, 77.626942], // Sony World Signal: 80 Feet Road meets Mahayogi Vemana Road
	[12.9275058, 77.6208789], // Mahayogi Vemana Road meets Sarjapura Road
	[12.9295715, 77.6151658], // Sarjapura Road meets Hosur Road
	[12.9344551, 77.6123658] // Hosur Road meets 80 Feet Road, by the Forum
];

const KEEP_OUTSIDE = 240; // metres of city kept beyond the lap

const query = `[out:json][timeout:90][bbox:${BBOX.join(',')}];
(
  way["highway"~"^(motorway|trunk|primary|secondary|tertiary|residential|unclassified|living_street|motorway_link|trunk_link|primary_link|secondary_link|tertiary_link)$"];
  way["building"];
  way["leisure"~"^(park|playground|pitch|garden)$"];
  way["natural"~"^(water|wood)$"];
  way["landuse"~"^(grass|recreation_ground|forest)$"];
  node["natural"="tree"];
);
out body geom qt;`;

const rawAt = process.argv.indexOf('--raw');
let raw;
if (rawAt > 0) {
	raw = JSON.parse(await readFile(process.argv[rawAt + 1], 'utf8'));
} else {
	const res = await fetch('https://overpass-api.de/api/interpreter', {
		method: 'POST',
		headers: {
			'Content-Type': 'application/x-www-form-urlencoded',
			Accept: 'application/json',
			'User-Agent': 'kingemusic-site-build/1.0'
		},
		body: 'data=' + encodeURIComponent(query)
	});
	if (!res.ok) throw new Error(`Overpass answered ${res.status}`);
	raw = await res.json();
}

// ---- metres east and south of the origin (the page's x and z)
const kx = 111320 * Math.cos((ORIGIN.lat * Math.PI) / 180);
const project = (lat, lon) => [(lon - ORIGIN.lon) * kx, -(lat - ORIGIN.lat) * 110574];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

const ways = raw.elements.filter((e) => e.type === 'way' && e.geometry?.length > 1);
for (const w of ways) w.pts = w.geometry.map((g) => project(g.lat, g.lon));
const roads = ways.filter((w) => w.tags?.highway);

// ---- the lap: shortest way round through the junctions, obeying one-ways
const MAJOR = /^(trunk|primary|secondary)(_link)?$/;
const position = new Map();
const edges = new Map();
const majorNodes = new Set();
const addEdge = (a, b, cost, name) => {
	if (!edges.has(a)) edges.set(a, []);
	edges.get(a).push({ to: b, cost, name });
};
for (const w of roads) {
	const cls = w.tags.highway;
	const factor = MAJOR.test(cls) ? 1 : /^tertiary/.test(cls) ? 1.6 : 5;
	const oneway = w.tags.oneway === 'yes' || w.tags.junction === 'roundabout';
	const reverse = w.tags.oneway === '-1';
	for (let i = 0; i < w.nodes.length; i++) {
		position.set(w.nodes[i], w.pts[i]);
		if (MAJOR.test(cls)) majorNodes.add(w.nodes[i]);
		if (i === 0) continue;
		const a = w.nodes[i - 1];
		const b = w.nodes[i];
		const cost = dist(w.pts[i - 1], w.pts[i]) * factor;
		const name = w.tags.name ?? '';
		if (!reverse) addEdge(a, b, cost, name);
		if (reverse || !oneway) addEdge(b, a, cost, name);
	}
}

function nearestMajor(lat, lon) {
	const p = project(lat, lon);
	let best = null;
	let bestD = Infinity;
	for (const id of majorNodes) {
		const d = dist(position.get(id), p);
		if (d < bestD) {
			bestD = d;
			best = id;
		}
	}
	return best;
}

function shortest(from, to) {
	const cost = new Map([[from, 0]]);
	const prev = new Map();
	const open = [[0, from]];
	const done = new Set();
	while (open.length) {
		let at = 0;
		for (let i = 1; i < open.length; i++) if (open[i][0] < open[at][0]) at = i;
		const [c, node] = open.splice(at, 1)[0];
		if (done.has(node)) continue;
		done.add(node);
		if (node === to) break;
		for (const e of edges.get(node) ?? []) {
			const next = c + e.cost;
			if (next < (cost.get(e.to) ?? Infinity)) {
				cost.set(e.to, next);
				prev.set(e.to, { node, name: e.name });
				open.push([next, e.to]);
			}
		}
	}
	if (!prev.has(to)) throw new Error('No way round: the lap is broken between two junctions.');
	const path = [];
	for (let n = to; n !== from; n = prev.get(n).node) path.push({ node: n, name: prev.get(n).name });
	return path.reverse();
}

const stops = WAYPOINTS.map(([lat, lon]) => nearestMajor(lat, lon));
const lap = [];
for (let i = 0; i < stops.length; i++) {
	lap.push(...shortest(stops[i], stops[(i + 1) % stops.length]));
}
const route = lap.map((s) => position.get(s.node));
const routeLength = route.reduce((sum, p, i) => sum + dist(p, route[(i + 1) % route.length]), 0);

// which road the lap is on, as [first vertex, name] runs
const names = [];
lap.forEach((s, i) => {
	const name = s.name.replace('Sarjapura', 'Sarjapur');
	if (name && names.at(-1)?.[1] !== name) names.push([i, name]);
});

// ---- what to keep: everything inside the lap, and a belt outside it
function insideLap(p) {
	let inside = false;
	for (let i = 0, j = route.length - 1; i < route.length; j = i++) {
		const a = route[i];
		const b = route[j];
		if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0])
			inside = !inside;
	}
	return inside;
}
function toSegment(p, a, b) {
	const dx = b[0] - a[0];
	const dz = b[1] - a[1];
	const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)));
	return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t);
}
function toLap(p) {
	let best = Infinity;
	for (let i = 0; i < route.length; i++) {
		best = Math.min(best, toSegment(p, route[i], route[(i + 1) % route.length]));
	}
	return best;
}
const kept = (p, belt = KEEP_OUTSIDE) => toLap(p) < belt || insideLap(p);

// Ramer–Douglas–Peucker: drops points that add less than `tolerance` metres.
function simplify(pts, tolerance) {
	if (pts.length < 3) return pts;
	const keep = new Uint8Array(pts.length);
	keep[0] = keep[pts.length - 1] = 1;
	const stack = [[0, pts.length - 1]];
	while (stack.length) {
		const [a, b] = stack.pop();
		let far = -1;
		let farD = tolerance;
		for (let i = a + 1; i < b; i++) {
			const d = toSegment(pts[i], pts[a], pts[b]);
			if (d > farD) {
				farD = d;
				far = i;
			}
		}
		if (far > 0) {
			keep[far] = 1;
			stack.push([a, far], [far, b]);
		}
	}
	return pts.filter((_, i) => keep[i]);
}
const area = (pts) => {
	let a = 0;
	for (let i = 0; i < pts.length; i++) {
		const p = pts[i];
		const q = pts[(i + 1) % pts.length];
		a += p[0] * q[1] - q[0] * p[1];
	}
	return a / 2;
};
const centre = (pts) => [
	pts.reduce((s, p) => s + p[0], 0) / pts.length,
	pts.reduce((s, p) => s + p[1], 0) / pts.length
];
const flat = (pts) => pts.flatMap((p) => [Math.round(p[0] * 10), Math.round(p[1] * 10)]);
// closed OSM ways repeat their first point; simplify, then open the ring
function ring(pts, tolerance) {
	const open = simplify(pts, tolerance).slice(0, -1);
	return open.length >= 3 ? open : null;
}
const isClosed = (w) => w.nodes[0] === w.nodes[w.nodes.length - 1] && w.nodes.length > 3;

// ---- streets
const WIDTH = {
	trunk: 13,
	primary: 13,
	secondary: 11.5,
	tertiary: 8.5,
	residential: 6,
	unclassified: 6,
	living_street: 4.5
};
const outRoads = [];
for (const w of roads) {
	if (!w.pts.some((p) => kept(p, KEEP_OUTSIDE + 80))) continue;
	const cls = w.tags.highway.replace('_link', '');
	const oneway = w.tags.oneway === 'yes' || w.tags.oneway === '-1';
	let width = WIDTH[cls] ?? 6;
	if (oneway && width > 7) width = Math.max(7.5, width * 0.68);
	if (w.tags.highway.endsWith('_link')) width = 6.5;
	const rank = MAJOR.test(w.tags.highway) ? 0 : /^tertiary/.test(w.tags.highway) ? 1 : 2;
	outRoads.push([Math.round(width * 10), rank, ...flat(simplify(w.pts, 0.5))]);
}

// ---- buildings: footprint and a height. Koramangala is low and dense, so
// height follows the tags where someone mapped them and the plot size where not.
function seeded(seed) {
	let s = seed >>> 0;
	return () => {
		s = (s + 0x6d2b79f5) | 0;
		let t = Math.imul(s ^ (s >>> 15), 1 | s);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}
const outBuildings = [];
for (const w of ways) {
	if (!w.tags?.building || !isClosed(w)) continue;
	const c = centre(w.pts);
	if (!kept(c)) continue;
	let pts = ring(w.pts, 0.7);
	if (!pts) continue;
	let a = area(pts);
	if (Math.abs(a) < 14) continue;
	// counter-clockwise seen from above in x/z, so wall normals face out
	if (a < 0) {
		pts = pts.reverse();
		a = -a;
	}
	const random = seeded(w.id);
	const levels = Number.parseFloat(w.tags['building:levels']);
	const tagged = Number.parseFloat(w.tags.height);
	let height;
	if (Number.isFinite(tagged)) height = tagged;
	else if (Number.isFinite(levels)) height = levels * 3.2 + 1;
	else if (a < 70) height = 4 + random() * 4;
	else if (a < 220) height = 6.5 + random() * 6.5;
	else if (a < 700) height = 9 + random() * 10;
	else height = 12 + random() ** 2 * 26;
	// the main roads are where the offices and malls stand
	if (toLap(c) < 45 && a > 180 && !Number.isFinite(tagged)) height += 4 + random() * 10;
	outBuildings.push([Math.round(Math.min(60, Math.max(3.5, height)) * 10), ...flat(pts)]);
}

// ---- green and water
const outGreen = [];
const outWater = [];
for (const w of ways) {
	const t = w.tags ?? {};
	const green = t.leisure || t.landuse || t.natural === 'wood';
	const water = t.natural === 'water';
	if ((!green && !water) || t.building || !isClosed(w)) continue;
	if (!kept(centre(w.pts), KEEP_OUTSIDE + 60)) continue;
	const pts = ring(w.pts, 1);
	if (!pts || Math.abs(area(pts)) < 60) continue;
	if (area(pts) < 0) pts.reverse();
	if (water) outWater.push(flat(pts));
	else outGreen.push([t.leisure === 'pitch' ? 1 : t.natural === 'wood' ? 2 : 0, ...flat(pts)]);
}
const outTrees = raw.elements
	.filter((e) => e.type === 'node' && e.tags?.natural === 'tree')
	.map((e) => project(e.lat, e.lon))
	.filter((p) => kept(p))
	.flatMap((p) => [Math.round(p[0] * 10), Math.round(p[1] * 10)]);

const out = {
	credit: 'Map data © OpenStreetMap contributors, ODbL',
	place: 'Koramangala, Bengaluru',
	origin: ORIGIN,
	// every coordinate below is in tenths of a metre: x east, z south of the origin
	route: flat(simplify([...route, route[0]], 0.3).slice(0, -1)),
	names: names.map(([i, name]) => [Math.round((i / route.length) * 1000) / 1000, name]),
	roads: outRoads,
	buildings: outBuildings,
	green: outGreen,
	water: outWater,
	trees: outTrees
};
await mkdir(dirname(outFile), { recursive: true });
const text = JSON.stringify(out);
await writeFile(outFile, text);
console.log(
	`city: lap ${Math.round(routeLength)} m over ${names.map((n) => n[1]).join(' → ')}; ` +
		`${outRoads.length} streets, ${outBuildings.length} buildings, ${outGreen.length} green, ` +
		`${outWater.length} water, ${outTrees.length / 2} mapped trees; ${(text.length / 1024).toFixed(0)} KB`
);
