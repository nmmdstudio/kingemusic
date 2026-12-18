<script lang="ts">
	type Tile = {
		src: string;
		alt: string;
		kind: 'live' | 'video' | 'reel';
		left: string;
		top: number;
		width: number;
		rot: number;
		z: number;
	};

	// Media mosaic: all 18 items hand-placed in a jumbled collage.
	// Tune any tile's left/top/width/rot/z below — positions are in the
	// 1920x1024 section frame.
	const tiles: Tile[] = [
		// — top band —
		{ src: '/images/gallery-yt-2.webp', alt: 'South Indian Snoop video', kind: 'video', left: '9.4%', top: 200, width: 235, rot: -1.2, z: 3 },
		{ src: '/images/gallery-reel-4.webp', alt: 'King E in yellow sunglasses reel', kind: 'reel', left: '24.5%', top: 195, width: 175, rot: 1.5, z: 2 },
		{ src: '/images/gallery-yt-4.webp', alt: 'Light beams over a silhouette video', kind: 'video', left: '36.5%', top: 215, width: 220, rot: -1, z: 3 },
		{ src: '/images/gallery-reel-1.webp', alt: 'For the very first time reel', kind: 'reel', left: '51%', top: 190, width: 160, rot: -2, z: 2 },
		{ src: '/images/gallery-yt-3.webp', alt: 'Oh mama video', kind: 'video', left: '63%', top: 205, width: 250, rot: 1.2, z: 4 },
		{ src: '/images/gallery-reel-6.webp', alt: 'Boxing ring performance reel', kind: 'reel', left: '79.2%', top: 195, width: 170, rot: -1, z: 3 },
		// — middle band —
		{ src: '/images/events-card-1.webp', alt: 'King E performing with a crowd around him', kind: 'live', left: '3.1%', top: 440, width: 165, rot: 2, z: 3 },
		{ src: '/images/gallery-yt-1.webp', alt: 'Alarm clocks video', kind: 'video', left: '15.1%', top: 470, width: 255, rot: 1, z: 4 },
		{ src: '/images/gallery-reel-2.webp', alt: '30 day weight loss reel', kind: 'reel', left: '33.3%', top: 430, width: 155, rot: -1.5, z: 2 },
		{ src: '/images/gallery-yt-7.webp', alt: 'Wish the best video', kind: 'video', left: '44.3%', top: 440, width: 330, rot: 0, z: 6 },
		{ src: '/images/events-card-4.webp', alt: 'Portrait of King E on red with a yellow halo', kind: 'live', left: '65.6%', top: 420, width: 215, rot: -2, z: 5 },
		{ src: '/images/gallery-yt-8.webp', alt: 'Main bhi hu mast video', kind: 'video', left: '81%', top: 560, width: 230, rot: 1.5, z: 4 },
		// — bottom band —
		{ src: '/images/events-card-2.webp', alt: 'King E on stage in front of a projection screen', kind: 'live', left: '6.2%', top: 740, width: 150, rot: -2, z: 2 },
		{ src: '/images/gallery-yt-5.webp', alt: 'Live stage wide shot video', kind: 'video', left: '17.7%', top: 745, width: 260, rot: 1, z: 3 },
		{ src: '/images/gallery-yt-6.webp', alt: 'TU HI NA video', kind: 'video', left: '34.4%', top: 760, width: 205, rot: -1.2, z: 2 },
		{ src: '/images/gallery-reel-3.webp', alt: 'Live performance reel', kind: 'reel', left: '49%', top: 710, width: 160, rot: 2, z: 3 },
		{ src: '/images/gallery-reel-5.webp', alt: 'Poolside reel', kind: 'reel', left: '61.5%', top: 760, width: 130, rot: -1, z: 2 },
		{ src: '/images/events-card-3.webp', alt: 'King E performing inside a boxing ring', kind: 'live', left: '75.5%', top: 740, width: 140, rot: 1.5, z: 3 }
	];

	const aspect: Record<Tile['kind'], string> = {
		live: '1183 / 2000',
		video: '1184 / 668',
		reel: '771 / 1380'
	};
</script>

<!-- Media: one jumbled collage of every live card, video thumbnail and reel.
     Tiles stagger up into place on scroll; hover one and it straightens, lifts
     and grows while every other tile blurs, dims and settles out of focus. -->
<section
	class="section-media section-media-mosaic relative h-screen w-full overflow-hidden border-t border-[#b8b8b8]"
>
	<!-- Ambient depth: faint silver core glow + warm edge glow behind the tiles -->
	<div
		class="media-glow-core reveal-fade pointer-events-none absolute left-1/2 top-1/2 h-[620px] w-[940px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/[0.05] blur-[160px]"
		aria-hidden="true"
	></div>
	<div
		class="media-glow-edge reveal-fade pointer-events-none absolute top-1/2 h-[900px] w-[500px] -translate-y-1/2 rounded-full bg-[#3a1810]/12 blur-[180px]"
		style="right: -150px; --rd: 120ms;"
		aria-hidden="true"
	></div>

	<div class="media-mosaic-stage absolute inset-0">
		{#each tiles as tile, i (i)}
			<figure
				class="media-tile media-tile-{i + 1} absolute overflow-hidden rounded-[8px] border border-[#c8c8c8]"
				style="left: {tile.left}; top: {tile.top}px; width: {tile.width}px;
					aspect-ratio: {aspect[tile.kind]}; --rot: {tile.rot}deg; --z: {tile.z}; --rd: {i * 45}ms;"
			>
				<img
					class="pointer-events-none h-full w-full object-cover"
					src={tile.src}
					alt={tile.alt}
					draggable="false"
				/>
				<figcaption
					class="media-caption pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-3 pb-[10px] pt-10 opacity-0 transition-opacity duration-300"
				>
					<p class="font-poppins text-[11px] font-bold uppercase tracking-[0.12em] text-white">
						{tile.alt}
					</p>
					<p class="mt-[2px] font-poppins text-[9px] font-bold uppercase tracking-[0.26em] text-white/50">
						{tile.kind}
					</p>
				</figcaption>
			</figure>
		{/each}
	</div>
</section>

<style>
	/* Entrance mirrors app.css .reveal (translate property, so it composes
	   with the transform-based hover choreography), with a per-tile stagger.
	   Hover props transition with no delay. */
	.media-tile {
		opacity: 0;
		translate: 0 26px;
		transform: rotate(var(--rot));
		z-index: var(--z);
		box-shadow:
			0 26px 50px -26px rgba(0, 0, 0, 0.85),
			0 4px 14px -8px rgba(0, 0, 0, 0.55);
		transition:
			opacity 0.6s ease var(--rd, 0ms),
			translate 0.6s cubic-bezier(0.22, 1, 0.36, 1) var(--rd, 0ms),
			transform 0.55s cubic-bezier(0.22, 1, 0.36, 1),
			filter 0.45s ease,
			box-shadow 0.45s ease;
	}

	:global(.in-view) .media-tile {
		opacity: 1;
		translate: 0 0;
	}

	/* Only while a tile is hovered do the others fall out of focus; with
	   nothing hovered, every tile stays in focus. */
	.media-mosaic-stage:has(.media-tile:hover) .media-tile {
		opacity: 0.24;
		filter: blur(3px) saturate(0.45) brightness(0.55);
		transform: rotate(calc(var(--rot) * 0.5)) scale(0.985);
	}

	/* …except the hovered tile, which straightens, lifts and grows. */
	.media-mosaic-stage:has(.media-tile:hover) .media-tile:hover {
		opacity: 1;
		filter: brightness(1.05) saturate(1.05);
		transform: rotate(0deg) scale(1.14);
		z-index: 60;
		box-shadow:
			0 70px 130px -32px rgba(0, 0, 0, 0.95),
			0 0 0 1px rgba(255, 255, 255, 0.14);
	}

	.media-tile:hover .media-caption {
		opacity: 1;
	}

	@media (prefers-reduced-motion: reduce) {
		.media-tile {
			opacity: 1;
			translate: 0 0;
			transition: none;
		}
	}
</style>
