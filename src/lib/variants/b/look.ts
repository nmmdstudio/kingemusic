import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { FullScreenQuad, Pass } from 'three/examples/jsm/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

// How the city is finished: the surfaces it is painted with, the wind in its
// trees, its sky, and the lens it is seen through.

export type Random = () => number;

export function canvasTexture(
	w: number,
	h: number,
	draw: (ctx: CanvasRenderingContext2D) => void,
	colour = true
) {
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	draw(c.getContext('2d')!);
	const t = new THREE.CanvasTexture(c);
	if (colour) t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 16;
	return t;
}

const tile = (t: THREE.Texture) => {
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	return t;
};

/** Speckle that wraps at the edges, so a tiled surface shows no seam. */
function speckle(
	ctx: CanvasRenderingContext2D,
	size: number,
	random: Random,
	count: number,
	paint: (r: number) => string,
	min: number,
	max: number
) {
	for (let i = 0; i < count; i++) {
		const r = min + random() * (max - min);
		const x = random() * size;
		const y = random() * size;
		ctx.fillStyle = paint(random());
		for (const ox of [0, -size, size]) {
			for (const oy of [0, -size, size]) {
				if (x + ox < -r || x + ox > size + r || y + oy < -r || y + oy > size + r) continue;
				ctx.beginPath();
				ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
				ctx.fill();
			}
		}
	}
}

const TAR = '#4c4e59';

/** Tarmac: aggregate, a few sealed cracks and the odd patch. Tiles every 12 m. */
export function asphaltTexture(random: Random) {
	const s = 1024;
	return tile(
		canvasTexture(s, s, (ctx) => {
			ctx.fillStyle = TAR;
			ctx.fillRect(0, 0, s, s);
			speckle(
				ctx,
				s,
				random,
				90,
				(r) => `rgba(${r < 0.5 ? '24,25,32' : '112,116,130'},0.05)`,
				30,
				110
			);
			// fine aggregate: enough to read as tar, not enough to shimmer
			speckle(
				ctx,
				s,
				random,
				11000,
				(r) => `rgba(${140 + r * 70},${142 + r * 70},${156 + r * 70},${0.06 + r * 0.12})`,
				0.5,
				1.3
			);
			speckle(ctx, s, random, 8000, (r) => `rgba(10,11,16,${0.1 + r * 0.16})`, 0.5, 1.5);
			// patches where the road was dug up and relaid
			for (let i = 0; i < 3; i++) {
				ctx.fillStyle = 'rgba(18,19,24,0.3)';
				const w = 60 + random() * 150;
				ctx.fillRect(random() * (s - w), random() * (s - 90), w, 40 + random() * 50);
			}
			ctx.strokeStyle = 'rgba(10,10,14,0.5)';
			ctx.lineWidth = 1.6;
			ctx.lineJoin = 'round';
			for (let i = 0; i < 7; i++) {
				let x = 80 + random() * (s - 160);
				let y = 80 + random() * (s - 160);
				ctx.beginPath();
				ctx.moveTo(x, y);
				for (let k = 0; k < 9; k++) {
					x += (random() - 0.5) * 60;
					y += (random() - 0.2) * 44;
					ctx.lineTo(x, y);
				}
				ctx.stroke();
			}
		})
	);
}

/** The lap's own surface: tarmac, darker where the tyres run. One tile is 18 m long. */
export function lapTexture(random: Random) {
	const w = 1024;
	const h = 2048;
	return tile(
		canvasTexture(w, h, (ctx) => {
			ctx.fillStyle = TAR;
			ctx.fillRect(0, 0, w, h);
			const wide = (n: number) => random() * n;
			for (let i = 0; i < 120; i++) {
				ctx.fillStyle = `rgba(${random() < 0.5 ? '24,25,32' : '112,116,130'},0.045)`;
				ctx.beginPath();
				ctx.ellipse(wide(w), wide(h), 30 + wide(90), 60 + wide(220), 0, 0, Math.PI * 2);
				ctx.fill();
			}
			for (let i = 0; i < 30000; i++) {
				const v = random();
				ctx.fillStyle =
					v < 0.55
						? `rgba(${140 + v * 110},${142 + v * 110},${158 + v * 100},${0.05 + random() * 0.11})`
						: `rgba(10,11,16,${0.08 + random() * 0.16})`;
				ctx.fillRect(wide(w), wide(h), 1 + wide(1.4), 1 + wide(1.4));
			}
			// where tyres run, the tar is polished darker
			for (const x of [150, 372, 652, 874]) {
				const g = ctx.createLinearGradient(x - 80, 0, x + 80, 0);
				g.addColorStop(0, 'rgba(8,9,13,0)');
				g.addColorStop(0.5, 'rgba(8,9,13,0.2)');
				g.addColorStop(1, 'rgba(8,9,13,0)');
				ctx.fillStyle = g;
				ctx.fillRect(x - 80, 0, 160, h);
			}
			// sealed cracks, and a trench that was dug and relaid
			ctx.strokeStyle = 'rgba(8,9,13,0.5)';
			ctx.lineWidth = 2;
			ctx.lineJoin = 'round';
			for (let i = 0; i < 6; i++) {
				let x = 120 + wide(w - 240);
				let y = wide(h);
				ctx.beginPath();
				ctx.moveTo(x, y);
				for (let k = 0; k < 10; k++) {
					x += (random() - 0.5) * 70;
					y += 20 + wide(50);
					ctx.lineTo(x, y);
				}
				ctx.stroke();
			}
			ctx.fillStyle = 'rgba(14,15,20,0.26)';
			ctx.fillRect(540, 1180, 300, 74);
		})
	);
}

/** Road paint: a little worn, so the tar shows through. Tiles along its length. */
export function paintTexture(random: Random) {
	const s = 256;
	return tile(
		canvasTexture(s, s, (ctx) => {
			ctx.fillStyle = '#f3f1e8';
			ctx.fillRect(0, 0, s, s);
			for (let i = 0; i < 900; i++) {
				ctx.fillStyle = `rgba(76,78,89,${0.2 + random() * 0.5})`;
				ctx.fillRect(random() * s, random() * s, 1 + random() * 3, 1 + random() * 7);
			}
		})
	);
}

/** Interlocking pavers, the kind every Bengaluru footpath is laid with. */
export function paverTexture(random: Random) {
	const s = 512;
	return tile(
		canvasTexture(s, s, (ctx) => {
			ctx.fillStyle = '#6f685f';
			ctx.fillRect(0, 0, s, s);
			const bw = 64;
			const bh = 32;
			const tones = ['#b9ada0', '#c4b7a6', '#ad9f92', '#bfa794', '#a99d94', '#c8bcae', '#b3978a'];
			for (let row = 0; row < s / bh; row++) {
				for (let col = -1; col < s / bw; col++) {
					const x = col * bw + (row % 2 ? bw / 2 : 0);
					const y = row * bh;
					ctx.fillStyle = tones[Math.floor(random() * tones.length)];
					for (const ox of [0, s]) {
						ctx.beginPath();
						ctx.roundRect(x + ox + 1.5, y + 1.5, bw - 3, bh - 3, 4);
						ctx.fill();
					}
				}
			}
			speckle(
				ctx,
				s,
				random,
				5000,
				(r) => `rgba(${r < 0.5 ? '40,34,30' : '240,232,220'},0.12)`,
				0.5,
				1.4
			);
			speckle(ctx, s, random, 26, () => 'rgba(48,40,34,0.1)', 20, 60);
		})
	);
}

/** Open ground between the plots: rough grass gone dry, with red earth showing through. */
export function earthTexture(random: Random) {
	const s = 1024;
	return tile(
		canvasTexture(s, s, (ctx) => {
			ctx.fillStyle = '#9c9a6a';
			ctx.fillRect(0, 0, s, s);
			speckle(
				ctx,
				s,
				random,
				120,
				(r) => `rgba(${r < 0.55 ? '92,132,62' : '196,152,112'},0.2)`,
				40,
				150
			);
			speckle(ctx, s, random, 60, () => 'rgba(190,140,100,0.22)', 20, 70);
			speckle(
				ctx,
				s,
				random,
				12000,
				(r) => `rgba(${r < 0.5 ? '64,96,44' : '214,200,150'},${0.1 + r * 0.16})`,
				0.6,
				2.6
			);
			for (let i = 0; i < 7000; i++) {
				const x = random() * s;
				const y = random() * s;
				ctx.strokeStyle = random() < 0.5 ? 'rgba(70,108,48,0.35)' : 'rgba(176,186,110,0.35)';
				ctx.lineWidth = 1.2;
				ctx.beginPath();
				ctx.moveTo(x, y);
				ctx.lineTo(x + (random() - 0.5) * 5, y - 3 - random() * 6);
				ctx.stroke();
			}
		})
	);
}

/** Mown grass. */
export function grassTexture(random: Random) {
	const s = 512;
	return tile(
		canvasTexture(s, s, (ctx) => {
			ctx.fillStyle = '#5f9442';
			ctx.fillRect(0, 0, s, s);
			speckle(
				ctx,
				s,
				random,
				80,
				(r) => `rgba(${r < 0.5 ? '48,104,50' : '150,186,72'},0.2)`,
				20,
				70
			);
			for (let i = 0; i < 9000; i++) {
				const x = random() * s;
				const y = random() * s;
				ctx.strokeStyle = random() < 0.5 ? 'rgba(38,92,40,0.4)' : 'rgba(168,206,92,0.4)';
				ctx.lineWidth = 1;
				ctx.beginPath();
				ctx.moveTo(x, y);
				ctx.lineTo(x + (random() - 0.5) * 4, y - 3 - random() * 5);
				ctx.stroke();
			}
		})
	);
}

/** A flat roof: weathered screed with a stain or two. */
export function roofTexture(random: Random) {
	const s = 512;
	return tile(
		canvasTexture(s, s, (ctx) => {
			ctx.fillStyle = '#ffffff';
			ctx.fillRect(0, 0, s, s);
			speckle(
				ctx,
				s,
				random,
				60,
				(r) => `rgba(${r < 0.6 ? '70,60,56' : '255,255,255'},0.1)`,
				24,
				90
			);
			speckle(ctx, s, random, 5000, () => 'rgba(60,54,50,0.12)', 0.5, 1.6);
			ctx.strokeStyle = 'rgba(70,62,58,0.2)';
			ctx.lineWidth = 2;
			for (let i = 0; i <= s; i += 128) {
				ctx.beginPath();
				ctx.moveTo(i, 0);
				ctx.lineTo(i, s);
				ctx.moveTo(0, i);
				ctx.lineTo(s, i);
				ctx.stroke();
			}
		})
	);
}

/** Yellow and black, the way the city paints every kerb. */
export function kerbTexture() {
	return tile(
		canvasTexture(256, 64, (ctx) => {
			ctx.fillStyle = '#f3c012';
			ctx.fillRect(0, 0, 256, 64);
			ctx.fillStyle = '#1b1b1d';
			ctx.fillRect(128, 0, 128, 64);
			ctx.fillStyle = 'rgba(255,255,255,0.16)';
			ctx.fillRect(0, 0, 256, 9);
			ctx.fillStyle = 'rgba(0,0,0,0.25)';
			ctx.fillRect(0, 52, 256, 12);
		})
	);
}

/** A soft round glow, for anything that shines. */
export function glowTexture() {
	return canvasTexture(256, 256, (ctx) => {
		const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
		g.addColorStop(0, 'rgba(255,255,255,1)');
		g.addColorStop(0.22, 'rgba(255,255,255,0.5)');
		g.addColorStop(0.55, 'rgba(255,255,255,0.12)');
		g.addColorStop(1, 'rgba(255,255,255,0)');
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, 256, 256);
	});
}

/** A spray of leaves on clear film. Trees are built out of hundreds of these. */
export function leafTexture(random: Random) {
	const s = 256;
	const t = canvasTexture(s, s, (ctx) => {
		ctx.clearRect(0, 0, s, s);
		const leaf = (x: number, y: number, len: number, turn: number, shade: number) => {
			ctx.save();
			ctx.translate(x, y);
			ctx.rotate(turn);
			ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
			ctx.beginPath();
			ctx.moveTo(0, 0);
			ctx.quadraticCurveTo(len * 0.5, -len * 0.34, len, 0);
			ctx.quadraticCurveTo(len * 0.5, len * 0.34, 0, 0);
			ctx.fill();
			ctx.restore();
		};
		// a round clump, darker at the heart, with ragged tips
		for (let i = 0; i < 150; i++) {
			const a = random() * Math.PI * 2;
			const r = Math.sqrt(random()) * 92;
			const x = 128 + Math.cos(a) * r;
			const y = 128 + Math.sin(a) * r;
			const shade = 150 + (r / 92) * 70 + random() * 35;
			leaf(x, y, 20 + random() * 20, a + (random() - 0.5) * 1.6, Math.min(255, shade));
		}
	});
	t.generateMipmaps = true;
	return t;
}

/** One coconut frond: a rib with leaflets, on clear film. */
export function frondTexture() {
	const t = canvasTexture(128, 512, (ctx) => {
		ctx.clearRect(0, 0, 128, 512);
		ctx.strokeStyle = '#d9e2c8';
		ctx.lineCap = 'round';
		for (let y = 12; y < 500; y += 7) {
			const reach = 58 * Math.sin((y / 512) * Math.PI) ** 0.6 + 4;
			ctx.lineWidth = 4.4;
			ctx.strokeStyle = y % 14 ? '#f4f7ea' : '#cfdcc0';
			ctx.beginPath();
			ctx.moveTo(64, y);
			ctx.lineTo(64 - reach, y + 20);
			ctx.moveTo(64, y);
			ctx.lineTo(64 + reach, y + 20);
			ctx.stroke();
		}
		ctx.lineWidth = 5;
		ctx.strokeStyle = '#b9c7a4';
		ctx.beginPath();
		ctx.moveTo(64, 0);
		ctx.lineTo(64, 512);
		ctx.stroke();
	});
	return t;
}

// ---- facades

const SHOPS = [
	['DARSHINI', 'Idli, vada, coffee', '#c62f2b', '#fff3d6'],
	['KE RECORDS', 'Vinyl and tapes', '#16181d', '#ffcc33'],
	['BAKERY', 'Puffs, buns, cakes', '#f5c84b', '#3a2413'],
	['FILTER KAAPI', 'By the tumbler', '#1f6b4a', '#fdf4dc'],
	['MEDICALS', 'Open all night', '#1c63b7', '#ffffff'],
	['JUICE CENTRE', 'Fresh lime soda', '#ef7d1a', '#fff8e8']
];

export type Facades = {
	wall: THREE.Texture;
	wallLights: THREE.Texture;
	street: THREE.Texture;
	streetLights: THREE.Texture;
};

/**
 * Two sheets. `wall` is eight by eight bays of an upper floor (windows,
 * balconies, grilles), white so each building can be tinted. `street` is the
 * ground floor: six shopfronts and two front doors. Each has a twin that
 * holds only what is lit after dark.
 */
export function facadeTextures(random: Random): Facades {
	const cell = 256;
	const size = cell * 8;
	type Bay = { kind: number; lit: number; tone: string };
	const bays: Bay[] = [];
	for (let i = 0; i < 64; i++) {
		const r = random();
		bays.push({
			kind: r < 0.5 ? 0 : r < 0.78 ? 1 : r < 0.9 ? 2 : 3,
			lit: random() < 0.34 ? (random() < 0.8 ? 1 : 2) : 0,
			tone: random() < 0.25 ? '#4a6272' : '#2b3945'
		});
	}
	const glass = (
		ctx: CanvasRenderingContext2D,
		x: number,
		y: number,
		w: number,
		h: number,
		bay: Bay
	) => {
		const g = ctx.createLinearGradient(x, y, x + w, y + h);
		g.addColorStop(0, bay.tone);
		g.addColorStop(0.5, '#1c2630');
		g.addColorStop(1, bay.tone);
		ctx.fillStyle = g;
		ctx.fillRect(x, y, w, h);
		ctx.fillStyle = 'rgba(255,255,255,0.16)';
		ctx.beginPath();
		ctx.moveTo(x, y);
		ctx.lineTo(x + w * 0.55, y);
		ctx.lineTo(x + w * 0.2, y + h);
		ctx.lineTo(x, y + h);
		ctx.fill();
	};
	const wall = canvasTexture(size, size, (ctx) => {
		ctx.fillStyle = '#ffffff';
		ctx.fillRect(0, 0, size, size);
		// plaster: faint blotches and rain streaks
		for (let i = 0; i < 500; i++) {
			ctx.fillStyle = `rgba(${random() < 0.5 ? '90,80,70' : '255,255,255'},0.035)`;
			ctx.beginPath();
			ctx.ellipse(
				random() * size,
				random() * size,
				20 + random() * 80,
				30 + random() * 130,
				0,
				0,
				7
			);
			ctx.fill();
		}
		bays.forEach((bay, i) => {
			const ox = (i % 8) * cell;
			const oy = Math.floor(i / 8) * cell;
			// the slab edge between two floors, with the shadow under it
			ctx.fillStyle = 'rgba(0,0,0,0.2)';
			ctx.fillRect(ox, oy, cell, 5);
			ctx.fillStyle = 'rgba(255,255,255,0.5)';
			ctx.fillRect(ox, oy + 5, cell, 9);
			ctx.fillStyle = 'rgba(0,0,0,0.12)';
			ctx.fillRect(ox, oy + 14, cell, 12);
			const frame = '#e9e6de';
			if (bay.kind === 0 || bay.kind === 2) {
				// a window with a sill, a chajja above and a grille
				const x = ox + 52;
				const y = oy + 62;
				const w = 152;
				const h = 124;
				ctx.fillStyle = 'rgba(0,0,0,0.22)';
				ctx.fillRect(x - 12, y - 6, w + 24, 18);
				ctx.fillStyle = frame;
				ctx.fillRect(x - 16, y - 20, w + 32, 14);
				ctx.fillRect(x - 8, y - 4, w + 16, h + 10);
				glass(ctx, x, y + 4, w, h - 6, bay);
				ctx.fillStyle = frame;
				ctx.fillRect(x + w / 2 - 4, y + 4, 8, h - 6);
				ctx.fillRect(x, y + 40, w, 5);
				ctx.fillStyle = 'rgba(0,0,0,0.3)';
				ctx.fillRect(x - 12, y + h + 6, w + 24, 8);
				ctx.fillStyle = frame;
				ctx.fillRect(x - 14, y + h, w + 28, 8);
				if (bay.kind === 2) {
					// an air conditioner hung under the sill
					ctx.fillStyle = 'rgba(0,0,0,0.25)';
					ctx.fillRect(x + 96, y + h + 14, 62, 42);
					ctx.fillStyle = '#d6d8d8';
					ctx.fillRect(x + 92, y + h + 10, 62, 38);
					ctx.fillStyle = '#8f9496';
					ctx.beginPath();
					ctx.arc(x + 123, y + h + 29, 13, 0, 7);
					ctx.fill();
				} else {
					ctx.strokeStyle = 'rgba(20,24,28,0.55)';
					ctx.lineWidth = 2;
					for (let gx = x + 12; gx < x + w; gx += 19) {
						ctx.beginPath();
						ctx.moveTo(gx, y + 46);
						ctx.lineTo(gx, y + h);
						ctx.stroke();
					}
				}
			} else if (bay.kind === 1) {
				// a balcony: a door behind a railing, on a slab
				const x = ox + 40;
				const y = oy + 44;
				ctx.fillStyle = 'rgba(0,0,0,0.3)';
				ctx.fillRect(x, y, 176, 190);
				glass(ctx, x + 14, y + 12, 74, 170, bay);
				ctx.fillStyle = '#6b4a34';
				ctx.fillRect(x + 96, y + 12, 66, 170);
				ctx.fillStyle = 'rgba(255,255,255,0.14)';
				ctx.fillRect(x + 104, y + 22, 50, 66);
				ctx.fillRect(x + 104, y + 98, 50, 74);
				// washing on the line
				if (random() < 0.5) {
					const cloth = ['#d94f3d', '#f2c531', '#3b7dd8', '#f4f1e8', '#2f9e6a'];
					for (let k = 0; k < 3; k++) {
						ctx.fillStyle = cloth[Math.floor(random() * cloth.length)];
						ctx.fillRect(x + 22 + k * 44, y + 78, 30, 44 + random() * 22);
					}
				}
				ctx.fillStyle = frame;
				ctx.fillRect(x - 22, y + 190, 220, 16);
				ctx.fillStyle = 'rgba(0,0,0,0.28)';
				ctx.fillRect(x - 22, y + 206, 220, 6);
				ctx.strokeStyle = '#2a2d31';
				ctx.lineWidth = 5;
				ctx.strokeRect(x - 18, y + 118, 212, 72);
				ctx.lineWidth = 2.5;
				for (let gx = x - 4; gx < x + 190; gx += 15) {
					ctx.beginPath();
					ctx.moveTo(gx, y + 118);
					ctx.lineTo(gx, y + 190);
					ctx.stroke();
				}
			} else {
				// a blank bay with a drainpipe
				ctx.fillStyle = 'rgba(0,0,0,0.18)';
				ctx.fillRect(ox + 130, oy, 12, cell);
				ctx.fillStyle = '#c9c4ba';
				ctx.fillRect(ox + 124, oy, 12, cell);
			}
		});
	});
	const wallLights = canvasTexture(size, size, (ctx) => {
		ctx.fillStyle = '#000';
		ctx.fillRect(0, 0, size, size);
		bays.forEach((bay, i) => {
			if (!bay.lit || bay.kind === 3) return;
			const ox = (i % 8) * cell;
			const oy = Math.floor(i / 8) * cell;
			const colour = bay.lit === 1 ? '255,196,110' : '164,210,255';
			const [x, y, w, h] =
				bay.kind === 1 ? [ox + 54, oy + 56, 74, 170] : [ox + 52, oy + 66, 152, 118];
			const g = ctx.createLinearGradient(x, y, x, y + h);
			g.addColorStop(0, `rgba(${colour},1)`);
			g.addColorStop(1, `rgba(${colour},0.55)`);
			ctx.fillStyle = g;
			ctx.fillRect(x, y, w, h);
			ctx.fillStyle = 'rgba(0,0,0,0.6)';
			if (bay.kind !== 1) {
				ctx.fillRect(x + w / 2 - 4, y, 8, h);
				ctx.fillRect(x, y + 36, w, 5);
			}
			// a curtain half drawn, or someone at the window
			if (random() < 0.5) ctx.fillRect(x, y, w * (0.2 + random() * 0.3), h);
		});
	});

	const sw = cell * 8;
	const sh = cell;
	const street = canvasTexture(sw, sh, (ctx) => {
		ctx.fillStyle = '#ffffff';
		ctx.fillRect(0, 0, sw, sh);
		for (let i = 0; i < 8; i++) {
			const ox = i * cell;
			// the plinth every building stands on
			ctx.fillStyle = 'rgba(40,34,30,0.42)';
			ctx.fillRect(ox, sh - 22, cell, 22);
			if (i < SHOPS.length) {
				const [name, line, back, ink] = SHOPS[i];
				// signboard
				ctx.fillStyle = 'rgba(0,0,0,0.3)';
				ctx.fillRect(ox + 8, 70, cell - 16, 10);
				ctx.fillStyle = back;
				ctx.fillRect(ox + 6, 10, cell - 12, 62);
				ctx.fillStyle = ink;
				ctx.textAlign = 'center';
				ctx.textBaseline = 'middle';
				ctx.font = '800 27px "Overpass", "Arial Narrow", Arial, sans-serif';
				ctx.fillText(name, ox + cell / 2, 34, cell - 28);
				ctx.font = '600 14px "Overpass", Arial, sans-serif';
				ctx.globalAlpha = 0.85;
				ctx.fillText(line.toUpperCase(), ox + cell / 2, 57, cell - 28);
				ctx.globalAlpha = 1;
				// the shop itself: glass, a door, goods in the window
				ctx.fillStyle = '#1b2026';
				ctx.fillRect(ox + 14, 84, cell - 28, sh - 106);
				const g = ctx.createLinearGradient(ox, 84, ox + cell, sh);
				g.addColorStop(0, 'rgba(120,150,170,0.5)');
				g.addColorStop(0.6, 'rgba(30,40,50,0.3)');
				ctx.fillStyle = g;
				ctx.fillRect(ox + 20, 90, 124, sh - 118);
				ctx.fillRect(ox + 152, 90, 84, sh - 112);
				const goods = ['#e2573c', '#f2c531', '#f4f1e8', '#49a36c', '#3b7dd8'];
				for (let k = 0; k < 5; k++) {
					ctx.fillStyle = goods[(k + i) % goods.length];
					ctx.fillRect(ox + 28 + k * 23, sh - 78, 17, 40);
				}
				ctx.fillStyle = 'rgba(255,255,255,0.75)';
				ctx.fillRect(ox + 224, 150, 5, 30);
				// awning
				for (let k = 0; k < 8; k++) {
					ctx.fillStyle = k % 2 ? '#f6f1e4' : back;
					ctx.beginPath();
					ctx.moveTo(ox + 10 + k * 29.5, 80);
					ctx.lineTo(ox + 39.5 + k * 29.5, 80);
					ctx.lineTo(ox + 37 + k * 29.5, 106);
					ctx.lineTo(ox + 12 + k * 29.5, 106);
					ctx.fill();
				}
				ctx.fillStyle = 'rgba(0,0,0,0.3)';
				ctx.fillRect(ox + 12, 106, cell - 24, 8);
			} else {
				// a house: a teak door with a porch light, or just a window
				ctx.fillStyle = 'rgba(0,0,0,0.2)';
				ctx.fillRect(ox, 0, cell, 5);
				// a painted dado along the foot of the wall
				ctx.fillStyle = 'rgba(120,70,50,0.28)';
				ctx.fillRect(ox, sh - 74, cell, 52);
				const wx = i === 6 ? ox + 132 : ox + 62;
				const ww = i === 6 ? 104 : 132;
				if (i === 6) {
					ctx.fillStyle = '#e9e6de';
					ctx.fillRect(ox + 20, 58, 90, sh - 80);
					ctx.fillStyle = '#5b3d2a';
					ctx.fillRect(ox + 26, 64, 78, sh - 86);
					ctx.fillStyle = 'rgba(255,255,255,0.12)';
					ctx.fillRect(ox + 36, 76, 58, 62);
					ctx.fillRect(ox + 36, 148, 58, 74);
					ctx.fillStyle = '#d8b25a';
					ctx.fillRect(ox + 92, 150, 6, 16);
				}
				ctx.fillStyle = 'rgba(0,0,0,0.2)';
				ctx.fillRect(wx - 10, 62, ww + 20, 14);
				ctx.fillStyle = '#e9e6de';
				ctx.fillRect(wx - 12, 52, ww + 24, 12);
				ctx.fillRect(wx - 6, 70, ww + 12, 104);
				ctx.fillStyle = '#2b3945';
				ctx.fillRect(wx, 76, ww, 92);
				ctx.fillStyle = 'rgba(255,255,255,0.14)';
				ctx.fillRect(wx, 76, ww * 0.45, 92);
				ctx.strokeStyle = 'rgba(15,18,22,0.7)';
				ctx.lineWidth = 2;
				for (let gx = wx + 12; gx < wx + ww; gx += 13) {
					ctx.beginPath();
					ctx.moveTo(gx, 76);
					ctx.lineTo(gx, 168);
					ctx.stroke();
				}
			}
		}
	});
	const streetLights = canvasTexture(sw, sh, (ctx) => {
		ctx.fillStyle = '#000';
		ctx.fillRect(0, 0, sw, sh);
		for (let i = 0; i < 8; i++) {
			const ox = i * cell;
			if (i < SHOPS.length) {
				const [name, line, back, ink] = SHOPS[i];
				// the sign is a lightbox, and the shop is lit from inside
				ctx.fillStyle = back;
				ctx.fillRect(ox + 6, 10, cell - 12, 62);
				ctx.fillStyle = ink;
				ctx.textAlign = 'center';
				ctx.textBaseline = 'middle';
				ctx.font = '800 27px "Overpass", "Arial Narrow", Arial, sans-serif';
				ctx.fillText(name, ox + cell / 2, 34, cell - 28);
				ctx.font = '600 14px "Overpass", Arial, sans-serif';
				ctx.fillText(line.toUpperCase(), ox + cell / 2, 57, cell - 28);
				const g = ctx.createLinearGradient(0, 100, 0, sh);
				g.addColorStop(0, 'rgba(255,228,170,0.9)');
				g.addColorStop(1, 'rgba(255,196,120,0.5)');
				ctx.fillStyle = g;
				ctx.fillRect(ox + 20, 110, 124, sh - 138);
				ctx.fillRect(ox + 152, 110, 84, sh - 132);
				ctx.fillStyle = 'rgba(0,0,0,0.5)';
				for (let k = 0; k < 5; k++) ctx.fillRect(ox + 28 + k * 23, sh - 78, 17, 40);
			} else {
				if (i === 6) {
					// the porch light over the door
					const g = ctx.createRadialGradient(ox + 65, 44, 0, ox + 65, 44, 64);
					g.addColorStop(0, 'rgba(255,214,150,1)');
					g.addColorStop(1, 'rgba(255,214,150,0)');
					ctx.fillStyle = g;
					ctx.fillRect(ox, 0, 132, 112);
				} else {
					ctx.fillStyle = 'rgba(255,200,120,0.8)';
					ctx.fillRect(ox + 62, 76, 132, 92);
				}
			}
		}
	});
	for (const t of [wall, wallLights, street, streetLights]) tile(t);
	return { wall, wallLights, street, streetLights };
}

// ---- shader patches

/** Paint a flat surface by where it lies in the world, so it needs no unwrap. */
export function planar<T extends THREE.Material>(material: T, perMetre: number, turn = 0): T {
	const c = (Math.cos(turn) * perMetre).toFixed(5);
	const s = (Math.sin(turn) * perMetre).toFixed(5);
	material.onBeforeCompile = (shader) => {
		shader.vertexShader = shader.vertexShader.replace(
			'#include <uv_vertex>',
			`#include <uv_vertex>
			#ifdef USE_MAP
				vec2 planarAt = ( modelMatrix * vec4( position, 1.0 ) ).xz;
				vMapUv = vec2( planarAt.x * ${c} - planarAt.y * ${s}, planarAt.x * ${s} + planarAt.y * ${c} );
			#endif`
		);
	};
	material.customProgramCacheKey = () => `planar:${c}:${s}`;
	return material;
}

export const wind = { value: 0 };

/**
 * Foliage: the leaves sway, and every leaf is shaded as if it were part of
 * one round canopy, so a tree reads as a soft whole and not as flat cards.
 */
export function foliage<T extends THREE.Material>(material: T, sway = 1): T {
	material.onBeforeCompile = (shader) => {
		shader.uniforms.uWind = wind;
		shader.vertexShader = shader.vertexShader
			.replace('#include <common>', '#include <common>\nuniform float uWind;')
			.replace(
				'#include <begin_vertex>',
				`#include <begin_vertex>
				#ifdef USE_INSTANCING
					vec3 rooted = ( instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ) ).xyz;
				#else
					vec3 rooted = vec3( 0.0 );
				#endif
				float lift = max( 0.0, position.y - 2.0 );
				float gust = sin( uWind * 1.1 + rooted.x * 0.07 + rooted.z * 0.05 );
				float flutter = sin( uWind * 3.7 + position.x * 2.3 + position.z * 1.9 + rooted.x );
				transformed.x += ( gust * 0.05 + flutter * 0.016 ) * lift * ${sway.toFixed(2)};
				transformed.z += ( gust * 0.03 - flutter * 0.016 ) * lift * ${sway.toFixed(2)};`
			);
		// both sides of a leaf take the same light
		shader.fragmentShader = shader.fragmentShader.replace(
			'#include <normal_fragment_begin>',
			'#include <normal_fragment_begin>\nnormal = normalize( vNormal );'
		);
	};
	material.customProgramCacheKey = () => `foliage:${sway}`;
	return material;
}

// ---- sky

/** A dome that blends a night sky into an evening one. */
export function skyDome() {
	const uniforms = {
		uDay: { value: 0 },
		uSun: { value: new THREE.Vector3(0, 1, 0) }
	};
	const material = new THREE.ShaderMaterial({
		uniforms,
		side: THREE.BackSide,
		depthWrite: false,
		fog: false,
		vertexShader: /* glsl */ `
			varying vec3 vDir;
			void main() {
				vDir = normalize( position );
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,
		fragmentShader: /* glsl */ `
			uniform float uDay;
			uniform vec3 uSun;
			varying vec3 vDir;
			// colours here are written the way a painter would pick them
			vec3 paint( float r, float g, float b ) {
				return pow( vec3( r, g, b ) / 255.0, vec3( 2.2 ) );
			}
			void main() {
				vec3 d = normalize( vDir );
				float up = clamp( d.y, 0.0, 1.0 );
				// by day: warm haze on the horizon climbing to a deep blue
				vec3 day = mix( paint( 255.0, 214.0, 172.0 ), paint( 150.0, 196.0, 244.0 ), smoothstep( 0.0, 0.22, up ) );
				day = mix( day, paint( 46.0, 104.0, 206.0 ), smoothstep( 0.14, 0.85, up ) );
				float toSun = max( 0.0, dot( d, normalize( uSun ) ) );
				day += paint( 255.0, 170.0, 96.0 ) * pow( toSun, 5.0 ) * 0.55;
				day += paint( 255.0, 236.0, 200.0 ) * pow( toSun, 900.0 ) * 6.0;
				// by night: the city's glow under an indigo dark
				vec3 night = mix( paint( 112.0, 62.0, 122.0 ), paint( 30.0, 32.0, 84.0 ), smoothstep( 0.0, 0.2, up ) );
				night = mix( night, paint( 6.0, 8.0, 26.0 ), smoothstep( 0.1, 0.7, up ) );
				gl_FragColor = vec4( mix( night, day, uDay ), 1.0 );
			}`
	});
	return { material, uniforms };
}

// ---- the lens

const FinishShader = {
	uniforms: {
		tDiffuse: { value: null as THREE.Texture | null },
		uTexel: { value: new THREE.Vector2(1, 1) },
		uBlur: { value: 1 },
		uTime: { value: 0 },
		uShade: { value: new THREE.Color(0x22335e) }
	},
	vertexShader: /* glsl */ `
		varying vec2 vUv;
		void main() {
			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
		}`,
	fragmentShader: /* glsl */ `
		uniform sampler2D tDiffuse;
		uniform vec2 uTexel;
		uniform float uBlur;
		uniform float uTime;
		uniform vec3 uShade;
		varying vec2 vUv;
		float hash( vec2 p ) {
			return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
		}
		void main() {
			// a shallow focus: the road right under the lens falls soft
			float soft = smoothstep( 0.24, 0.0, vUv.y ) * uBlur;
			vec3 col = texture2D( tDiffuse, vUv ).rgb;
			if ( soft > 0.01 ) {
				vec2 r = uTexel * soft * 5.0;
				col += texture2D( tDiffuse, vUv + r * vec2( 1.0, 0.0 ) ).rgb;
				col += texture2D( tDiffuse, vUv + r * vec2( -1.0, 0.0 ) ).rgb;
				col += texture2D( tDiffuse, vUv + r * vec2( 0.0, 1.0 ) ).rgb;
				col += texture2D( tDiffuse, vUv + r * vec2( 0.0, -1.0 ) ).rgb;
				col += texture2D( tDiffuse, vUv + r * vec2( 0.7, 0.7 ) ).rgb;
				col += texture2D( tDiffuse, vUv + r * vec2( -0.7, 0.7 ) ).rgb;
				col += texture2D( tDiffuse, vUv + r * vec2( 0.7, -0.7 ) ).rgb;
				col += texture2D( tDiffuse, vUv + r * vec2( -0.7, -0.7 ) ).rgb;
				col /= 9.0;
			}
			// richer colour, with the shadows leaning cool
			float lum = dot( col, vec3( 0.2126, 0.7152, 0.0722 ) );
			col = mix( vec3( lum ), col, 1.14 );
			col = mix( col, col * ( 0.7 + uShade * 1.4 ), 0.14 * ( 1.0 - smoothstep( 0.0, 0.4, lum ) ) );
			// the corners close in
			vec2 q = vUv - 0.5;
			col *= 1.0 - dot( q, q ) * 0.62;
			// film grain, finer in the highlights
			float g = hash( vUv * vec2( 1920.0, 1080.0 ) + fract( uTime ) * 61.0 ) - 0.5;
			col += g * ( 0.012 + 0.03 * min( lum, 1.0 ) );
			gl_FragColor = vec4( max( col, 0.0 ), 1.0 );
		}`
};

/**
 * Draws the scene into its own multisampled buffer and hands on a plain one,
 * so only this step pays for antialiasing and the passes after it do not.
 */
class ScenePass extends Pass {
	private target: THREE.WebGLRenderTarget;
	private copy: FullScreenQuad;
	constructor(
		private scene: THREE.Scene,
		private camera: THREE.Camera,
		samples: number
	) {
		super();
		this.target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples });
		this.copy = new FullScreenQuad(
			new THREE.ShaderMaterial({
				uniforms: { tDiffuse: { value: this.target.texture } },
				vertexShader: FinishShader.vertexShader,
				fragmentShader: /* glsl */ `
					uniform sampler2D tDiffuse;
					varying vec2 vUv;
					void main() {
						gl_FragColor = texture2D( tDiffuse, vUv );
					}`,
				depthTest: false,
				depthWrite: false
			})
		);
	}
	setSize(width: number, height: number) {
		this.target.setSize(width, height);
	}
	render(renderer: THREE.WebGLRenderer, writeBuffer: THREE.WebGLRenderTarget) {
		renderer.setRenderTarget(this.target);
		renderer.clear();
		renderer.render(this.scene, this.camera);
		renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
		this.copy.render(renderer);
	}
	dispose() {
		this.target.dispose();
		this.copy.material.dispose();
		this.copy.dispose();
	}
}

export type Finish = {
	bloom: UnrealBloomPass;
	/** The colour the shadows lean towards. */
	shade: THREE.Color;
	render(time: number): void;
	setSize(w: number, h: number, ratio: number): void;
	dispose(): void;
};

/** Everything between the scene and the screen: glow, focus, grade, grain. */
export function createFinish(
	renderer: THREE.WebGLRenderer,
	scene: THREE.Scene,
	camera: THREE.Camera,
	light: boolean,
	/** How soft the foot of the picture goes, 0 to 1. */
	blur = light ? 0.6 : 1
): Finish {
	const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
	const composer = new EffectComposer(renderer, target);
	const draw = new ScenePass(scene, camera, light ? 2 : 4);
	composer.addPass(draw);
	const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.5, 0.5, 1);
	composer.addPass(bloom);
	const lens = new ShaderPass(FinishShader);
	lens.uniforms.uBlur.value = blur;
	composer.addPass(lens);
	composer.addPass(new OutputPass());
	return {
		bloom,
		shade: lens.uniforms.uShade.value,
		render(time) {
			lens.uniforms.uTime.value = time;
			composer.render();
		},
		setSize(w, h, ratio) {
			composer.setPixelRatio(ratio);
			composer.setSize(w, h);
			lens.uniforms.uTexel.value.set(1 / (w * ratio), 1 / (h * ratio));
		},
		dispose() {
			draw.dispose();
			composer.dispose();
			target.dispose();
		}
	};
}
