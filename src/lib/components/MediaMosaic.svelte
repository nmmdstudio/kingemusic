<script lang="ts">
	import { onMount } from 'svelte';
	import { fade, scale } from 'svelte/transition';

	type Kind = 'live' | 'video' | 'reel';
	type Filter = 'all' | Kind;

	type Tile = {
		src: string;
		alt: string;
		kind: Kind;
		left: number; // % of viewport width
		top: number; // % of viewport height
		widthVw: number; // vw at 1920 baseline
		minPx: number;
		maxPx: number;
		rot: number;
		z: number;
	};

	// Media mosaic: all 18 items hand-placed in a responsive jumbled darkroom collage.
	// Coordinates are percentage-based so every band stays inside 100vh across 1280..1920+.
	const baseTiles: Tile[] = [
		// — top band —
		{ src: '/images/gallery-yt-2.webp', alt: 'South Indian Snoop video', kind: 'video', left: 8.8, top: 20.5, widthVw: 12.2, minPx: 155, maxPx: 245, rot: -1.6, z: 3 },
		{ src: '/images/gallery-reel-4.webp', alt: 'King E in yellow sunglasses reel', kind: 'reel', left: 23.8, top: 19.5, widthVw: 8.4, minPx: 110, maxPx: 170, rot: 1.8, z: 2 },
		{ src: '/images/gallery-yt-4.webp', alt: 'Light beams over a silhouette video', kind: 'video', left: 35.8, top: 21.2, widthVw: 11.4, minPx: 145, maxPx: 225, rot: -1.1, z: 3 },
		{ src: '/images/gallery-reel-1.webp', alt: 'For the very first time reel', kind: 'reel', left: 50.4, top: 19.8, widthVw: 7.8, minPx: 102, maxPx: 158, rot: -2.2, z: 2 },
		{ src: '/images/gallery-yt-3.webp', alt: 'Oh mama video', kind: 'video', left: 62.0, top: 20.6, widthVw: 12.8, minPx: 162, maxPx: 255, rot: 1.4, z: 4 },
		{ src: '/images/gallery-reel-6.webp', alt: 'Boxing ring performance reel', kind: 'reel', left: 78.6, top: 19.8, widthVw: 8.2, minPx: 108, maxPx: 166, rot: -1.2, z: 3 },
		// — middle band —
		{ src: '/images/events-card-1.webp', alt: 'King E performing with a crowd around him', kind: 'live', left: 3.0, top: 38.5, widthVw: 8.2, minPx: 108, maxPx: 166, rot: 2.2, z: 3 },
		{ src: '/images/gallery-yt-1.webp', alt: 'Alarm clocks video', kind: 'video', left: 14.4, top: 43.0, widthVw: 13.0, minPx: 165, maxPx: 260, rot: 1.1, z: 4 },
		{ src: '/images/gallery-reel-2.webp', alt: '30 day weight loss reel', kind: 'reel', left: 32.5, top: 39.0, widthVw: 7.8, minPx: 102, maxPx: 156, rot: -1.7, z: 2 },
		{ src: '/images/gallery-yt-7.webp', alt: 'Wish the best video', kind: 'video', left: 43.2, top: 40.5, widthVw: 16.8, minPx: 215, maxPx: 335, rot: 0, z: 6 },
		{ src: '/images/events-card-4.webp', alt: 'Portrait of King E on red with a yellow halo', kind: 'live', left: 64.8, top: 38.0, widthVw: 10.6, minPx: 138, maxPx: 212, rot: -2.1, z: 5 },
		{ src: '/images/gallery-yt-8.webp', alt: 'Main bhi hu mast video', kind: 'video', left: 80.2, top: 49.5, widthVw: 12.0, minPx: 152, maxPx: 238, rot: 1.6, z: 4 },
		// — bottom band —
		{ src: '/images/events-card-2.webp', alt: 'King E on stage in front of a projection screen', kind: 'live', left: 6.2, top: 64.0, widthVw: 7.5, minPx: 98, maxPx: 148, rot: -2.0, z: 2 },
		{ src: '/images/gallery-yt-5.webp', alt: 'Live stage wide shot video', kind: 'video', left: 17.5, top: 68.0, widthVw: 13.2, minPx: 168, maxPx: 262, rot: 1.0, z: 3 },
		{ src: '/images/gallery-yt-6.webp', alt: 'TU HI NA video', kind: 'video', left: 34.0, top: 69.5, widthVw: 10.6, minPx: 138, maxPx: 208, rot: -1.3, z: 2 },
		{ src: '/images/gallery-reel-3.webp', alt: 'Live performance reel', kind: 'reel', left: 48.6, top: 63.0, widthVw: 7.8, minPx: 102, maxPx: 156, rot: 2.1, z: 3 },
		{ src: '/images/gallery-reel-5.webp', alt: 'Poolside reel', kind: 'reel', left: 60.8, top: 67.5, widthVw: 6.6, minPx: 88, maxPx: 132, rot: -1.1, z: 2 },
		{ src: '/images/events-card-3.webp', alt: 'King E performing inside a boxing ring', kind: 'live', left: 74.8, top: 64.5, widthVw: 7.2, minPx: 94, maxPx: 142, rot: 1.7, z: 3 }
	];

	const aspect: Record<Kind, string> = {
		live: '1183 / 2000',
		video: '1184 / 668',
		reel: '771 / 1380'
	};

	const filters: { id: Filter; label: string; count: number }[] = [
		{ id: 'all', label: 'all', count: baseTiles.length },
		{ id: 'live', label: 'live', count: baseTiles.filter((t) => t.kind === 'live').length },
		{ id: 'video', label: 'video', count: baseTiles.filter((t) => t.kind === 'video').length },
		{ id: 'reel', label: 'reel', count: baseTiles.filter((t) => t.kind === 'reel').length }
	];

	let activeFilter = $state<Filter>('all');
	let scatterSeed = $state(0);
	let hoveredIndex = $state<number | null>(null);
	let lightboxIndex = $state<number | null>(null);

	// Filter bar sliding pill geometry.
	let filterEls = $state<Record<string, HTMLButtonElement | null>>({});
	const filterPillStyle = $derived.by(() => {
		const el = filterEls[activeFilter];
		if (!el) return 'opacity: 0;';
		return `transform: translateX(${el.offsetLeft}px); width: ${el.offsetWidth}px; opacity: 1;`;
	});

	// Subtle depth-layered pointer parallax.
	let sectionEl = $state<HTMLElement | null>(null);
	let targetPx = 0;
	let targetPy = 0;
	let px = $state(0);
	let py = $state(0);
	let reducedMotion = false;

	// Deterministic subtle angle + micro-offset perturbation when user clicks Shuffle.
	const tiles = $derived(
		baseTiles.map((tile, i) => {
			if (scatterSeed === 0) return { ...tile, dx: 0, dy: 0 };
			const hash = Math.sin((i + 1) * 12.9898 + scatterSeed * 78.233) * 43758.5453;
			const f = hash - Math.floor(hash);
			const hash2 = Math.sin((i + 1) * 39.346 + scatterSeed * 11.135) * 24634.6345;
			const f2 = hash2 - Math.floor(hash2);
			return {
				...tile,
				rot: Number((((f - 0.5) * 9.5) + tile.rot * 0.4).toFixed(2)),
				dx: Math.round((f - 0.5) * 30),
				dy: Math.round((f2 - 0.5) * 22)
			};
		})
	);

	const visibleIndices = $derived(
		tiles
			.map((t, i) => (activeFilter === 'all' || t.kind === activeFilter ? i : -1))
			.filter((i) => i >= 0)
	);

	const activeTile = $derived(lightboxIndex !== null ? tiles[lightboxIndex] : null);
	const activeVisiblePos = $derived(
		lightboxIndex !== null ? visibleIndices.indexOf(lightboxIndex) : -1
	);

	onMount(() => {
		reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (reducedMotion || !sectionEl) return;

		let inView = false;
		const io = new IntersectionObserver(
			(entries) => {
				inView = entries[0]?.isIntersecting ?? false;
			},
			{ threshold: 0.05 }
		);
		io.observe(sectionEl);

		let raf = 0;
		const tick = () => {
			if (inView && !document.hidden && lightboxIndex === null) {
				px += (targetPx - px) * 0.075;
				py += (targetPy - py) * 0.075;
			}
			raf = requestAnimationFrame(tick);
		};
		raf = requestAnimationFrame(tick);

		const handleMove = (e: PointerEvent) => onPointerMove(e);
		const handleLeave = () => onPointerLeave();
		sectionEl.addEventListener('pointermove', handleMove);
		sectionEl.addEventListener('pointerleave', handleLeave);

		return () => {
			cancelAnimationFrame(raf);
			io.disconnect();
			sectionEl?.removeEventListener('pointermove', handleMove);
			sectionEl?.removeEventListener('pointerleave', handleLeave);
		};
	});

	function onPointerMove(e: PointerEvent) {
		if (reducedMotion || !sectionEl || lightboxIndex !== null) return;
		const rect = sectionEl.getBoundingClientRect();
		targetPx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
		targetPy = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
	}

	function onPointerLeave() {
		targetPx = 0;
		targetPy = 0;
		hoveredIndex = null;
	}

	function openLightbox(index: number) {
		lightboxIndex = index;
	}

	function closeLightbox() {
		lightboxIndex = null;
	}

	function stepLightbox(dir: -1 | 1) {
		if (lightboxIndex === null || visibleIndices.length === 0) return;
		const pos = visibleIndices.indexOf(lightboxIndex);
		const nextPos = (pos + dir + visibleIndices.length) % visibleIndices.length;
		lightboxIndex = visibleIndices[nextPos];
	}

	function onWindowKeydown(e: KeyboardEvent) {
		if (lightboxIndex === null) return;
		if (e.key === 'Escape') {
			e.preventDefault();
			closeLightbox();
		} else if (e.key === 'ArrowLeft') {
			e.preventDefault();
			stepLightbox(-1);
		} else if (e.key === 'ArrowRight') {
			e.preventDefault();
			stepLightbox(1);
		}
	}
</script>

<svelte:window onkeydown={onWindowKeydown} />

<!-- Media: interactive darkroom contact-sheet collage of every live card, video
     thumbnail and reel. Pointer-reactive depth parallax, category spotlight filter,
     tactile shuffle, and full-bleed click-to-expand museum lightbox. -->
<section
	bind:this={sectionEl}
	aria-label="Media archive mosaic"
	class="section-media section-media-mosaic relative h-screen w-full overflow-hidden border-t border-[#b8b8b8]"
>
	<!-- Ambient depth: faint silver core glow + warm edge glow behind the tiles -->
	<div
		class="media-glow-core reveal-fade pointer-events-none absolute left-1/2 top-1/2 h-[620px] w-[940px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/[0.05] blur-[160px]"
		style="margin-left: {-px * 28}px; margin-top: {-py * 20}px;"
		aria-hidden="true"
	></div>
	<div
		class="media-glow-edge reveal-fade pointer-events-none absolute top-1/2 h-[900px] w-[500px] -translate-y-1/2 rounded-full bg-[#3a1810]/14 blur-[180px]"
		style="right: -150px; --rd: 120ms;"
		aria-hidden="true"
	></div>

	<div
		class="media-mosaic-stage absolute inset-0"
		class:has-hover={hoveredIndex !== null}
		style="--px: {px}; --py: {py};"
	>
		{#each tiles as tile, i (tile.src)}
			{@const matchesFilter = activeFilter === 'all' || tile.kind === activeFilter}
			{@const isHovered = hoveredIndex === i}
			<button
				type="button"
				disabled={!matchesFilter}
				onmouseenter={() => {
					if (matchesFilter) hoveredIndex = i;
				}}
				onmouseleave={() => {
					if (hoveredIndex === i) hoveredIndex = null;
				}}
				onfocus={() => {
					if (matchesFilter) hoveredIndex = i;
				}}
				onblur={() => {
					if (hoveredIndex === i) hoveredIndex = null;
				}}
				onclick={() => openLightbox(i)}
				aria-label="Inspect {tile.alt} ({tile.kind})"
				class="media-tile media-tile-{i + 1} absolute cursor-pointer border-0 bg-transparent p-0 text-left focus-visible:outline-none"
				class:is-dimmed={!matchesFilter}
				class:is-filtered-match={activeFilter !== 'all' && matchesFilter}
				class:is-hovered={isHovered}
				style="left: {tile.left}%; top: {tile.top}%; width: clamp({tile.minPx}px, {tile.widthVw}vw, {tile.maxPx}px);
					aspect-ratio: {aspect[tile.kind]}; --rot: {tile.rot}deg; --dx: {tile.dx}px; --dy: {tile.dy}px; --z: {tile.z}; --rd: {i * 38}ms;"
			>
				<!-- Inner surface carries scale/straighten motion so outer hit-target never flickers -->
				<figure
					class="media-tile-card relative h-full w-full overflow-hidden rounded-[8px] border border-[#c8c8c8] bg-[#141416]"
				>
					<img
						class="pointer-events-none h-full w-full object-cover"
						src={tile.src}
						alt={tile.alt}
						draggable="false"
					/>

					<!-- Top-right minimal media type pill -->
					<span
						class="media-kind-badge pointer-events-none absolute right-2 top-2 inline-flex items-center gap-1 rounded-[5px] border border-white/25 bg-[#0f0f10]/80 px-2 py-[3px] font-inter text-[9px] font-semibold uppercase tracking-[0.2em] text-white/90 opacity-0 backdrop-blur-sm transition-opacity duration-250"
					>
						{#if tile.kind === 'video' || tile.kind === 'reel'}
							<svg class="h-2 w-2" viewBox="0 0 10 10" fill="currentColor" aria-hidden="true">
								<path d="M2.2 1.4v7.2L8.6 5 2.2 1.4Z" />
							</svg>
						{/if}
						{tile.kind}
					</span>

					<!-- Bottom darkroom caption -->
					<figcaption
						class="media-caption pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent px-3 pb-[10px] pt-10 opacity-0 transition-opacity duration-300"
					>
						<p class="font-darker-grotesque text-[16px] font-semibold lowercase leading-[1.15] tracking-[0.02em] text-white">
							{tile.alt}
						</p>
						<div class="mt-1 flex items-center justify-between">
							<span class="font-inter text-[9px] font-semibold uppercase tracking-[0.22em] text-white/55">
								{tile.kind}
							</span>
							<span class="font-inter text-[9px] font-medium uppercase tracking-[0.18em] text-white/75">
								expand ↗
							</span>
						</div>
					</figcaption>
				</figure>
			</button>
		{/each}
	</div>

	<!-- Floating category spotlight filter + shuffle capsule -->
	<div
		class="reveal-fade absolute bottom-[28px] left-1/2 z-[75] flex -translate-x-1/2 items-center gap-1.5 rounded-[10px] border border-[#c8c8c8]/45 bg-[#0f0f10]/85 p-1.5 shadow-[0_24px_60px_-18px_rgba(0,0,0,0.9)] backdrop-blur-md"
		style="--rd: 260ms;"
	>
		<div class="relative flex items-center" role="tablist" aria-label="Filter media collage">
			<span
				aria-hidden="true"
				class="pointer-events-none absolute left-0 top-0 h-[36px] rounded-[6px] bg-white transition-[transform,width,opacity] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)]"
				style={filterPillStyle}
			></span>
			{#each filters as f (f.id)}
				<button
					bind:this={filterEls[f.id]}
					type="button"
					role="tab"
					aria-selected={activeFilter === f.id}
					onclick={() => {
						activeFilter = f.id;
						hoveredIndex = null;
					}}
					class="relative z-10 flex h-[36px] items-center gap-1.5 rounded-[6px] px-3.5 font-darker-grotesque text-[15px] font-medium lowercase tracking-[0.05em] transition-colors duration-250 active:scale-[0.97] {activeFilter === f.id
						? 'text-[#111111]'
						: 'text-white/70 hover:text-white'}"
				>
					<span>{f.label}</span>
					<span
						class="font-inter text-[10px] tabular-nums {activeFilter === f.id
							? 'text-[#111111]/60'
							: 'text-white/35'}"
					>
						{f.count}
					</span>
				</button>
			{/each}
		</div>

		<span class="mx-0.5 h-5 w-px bg-white/15" aria-hidden="true"></span>

		<!-- Tactile scatter / reset button -->
		<button
			type="button"
			onclick={() => (scatterSeed += 1)}
			title="Reshuffle collage angles"
			aria-label="Reshuffle collage angles"
			class="group flex h-[36px] items-center gap-1.5 rounded-[6px] px-3 font-darker-grotesque text-[14px] font-medium lowercase tracking-[0.05em] text-white/70 transition-all duration-250 hover:bg-white/[0.08] hover:text-white active:scale-[0.96]"
		>
			<svg
				class="h-3.5 w-3.5 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:rotate-180"
				viewBox="0 0 16 16"
				fill="none"
				stroke="currentColor"
				stroke-width="1.5"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"
			>
				<path d="M13 4.5A5.5 5.5 0 0 0 3.4 6M3 11.5A5.5 5.5 0 0 0 12.6 10" />
				<path d="M10.5 4.5H13V2M5.5 11.5H3V14" />
			</svg>
			<span>scatter</span>
		</button>
	</div>

	<!-- Full-bleed museum lightbox -->
	{#if activeTile && lightboxIndex !== null}
		<div
			data-lenis-prevent
			role="dialog"
			aria-modal="true"
			aria-label={activeTile.alt}
			class="fixed inset-0 z-[200] flex items-center justify-center bg-[#0f0f10]/92 p-8 backdrop-blur-xl"
			transition:fade={{ duration: 200 }}
		>
			<!-- Backdrop click catcher -->
			<button
				type="button"
				aria-label="Close lightbox"
				onclick={closeLightbox}
				class="absolute inset-0 cursor-default border-0 bg-transparent p-0"
			></button>

			<!-- Close button -->
			<button
				type="button"
				onclick={closeLightbox}
				aria-label="Close preview"
				class="absolute right-7 top-7 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-[#0f0f10]/80 text-white/80 transition-all duration-200 hover:border-white hover:bg-white hover:text-[#111111] active:scale-95"
			>
				<svg class="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
					<path d="M3.5 3.5 12.5 12.5M12.5 3.5 3.5 12.5" />
				</svg>
			</button>

			<!-- Prev / Next buttons -->
			<button
				type="button"
				onclick={() => stepLightbox(-1)}
				aria-label="Previous item"
				class="absolute left-6 top-1/2 z-20 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#0f0f10]/70 font-serif-display text-[36px] leading-none text-white/75 transition-all duration-200 hover:border-white hover:bg-white/[0.08] hover:text-white active:scale-95"
			>
				<span class="-mt-1">‹</span>
			</button>
			<button
				type="button"
				onclick={() => stepLightbox(1)}
				aria-label="Next item"
				class="absolute right-6 top-1/2 z-20 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#0f0f10]/70 font-serif-display text-[36px] leading-none text-white/75 transition-all duration-200 hover:border-white hover:bg-white/[0.08] hover:text-white active:scale-95"
			>
				<span class="-mt-1">›</span>
			</button>

			<!-- Framed artwork + metadata -->
			{#key lightboxIndex}
				<div
					class="relative z-10 flex max-w-[82vw] flex-col items-center"
					in:scale={{ start: 0.96, duration: 240 }}
				>
					<div class="overflow-hidden rounded-[10px] border border-[#c8c8c8]/70 bg-[#141416] shadow-[0_50px_120px_-24px_rgba(0,0,0,0.95)]">
						<img
							src={activeTile.src}
							alt={activeTile.alt}
							class="block max-h-[72vh] max-w-[78vw] object-contain"
						/>
					</div>

					<div class="mt-5 flex w-full items-center justify-between gap-8 px-1">
						<div>
							<p class="font-serif-display text-[22px] font-bold uppercase tracking-[0.03em] text-white">
								{activeTile.alt}
							</p>
							<p class="mt-1 font-darker-grotesque text-[14px] lowercase tracking-[0.18em] text-white/55">
								{activeTile.kind} · esc to close · ← → to step
							</p>
						</div>
						<span class="shrink-0 font-inter text-[12px] font-medium tabular-nums tracking-[0.18em] text-white/55">
							{String(activeVisiblePos + 1).padStart(2, '0')} / {String(visibleIndices.length).padStart(2, '0')}
						</span>
					</div>
				</div>
			{/key}
		</div>
	{/if}
</section>

<style>
	.media-tile {
		opacity: 0;
		translate: 0 26px;
		z-index: var(--z);
		transform: translate3d(
			calc(var(--dx, 0px) + var(--px, 0) * var(--z) * 2.4px),
			calc(var(--dy, 0px) + var(--py, 0) * var(--z) * 1.8px),
			0
		);
		transition:
			opacity 0.55s ease var(--rd, 0ms),
			translate 0.6s cubic-bezier(0.22, 1, 0.36, 1) var(--rd, 0ms),
			transform 0.5s cubic-bezier(0.22, 1, 0.36, 1),
			filter 0.4s ease;
	}

	:global(.in-view) .media-tile {
		opacity: 1;
		translate: 0 0;
	}

	.media-tile-card {
		transform: rotate(var(--rot));
		box-shadow:
			0 26px 50px -26px rgba(0, 0, 0, 0.85),
			0 4px 14px -8px rgba(0, 0, 0, 0.55);
		transition:
			transform 0.5s cubic-bezier(0.22, 1, 0.36, 1),
			border-color 0.3s ease,
			box-shadow 0.4s ease;
	}

	/* Category filter spotlighting */
	:global(.in-view) .media-tile.is-dimmed {
		opacity: 0.11;
		filter: blur(2.5px) saturate(0.2) brightness(0.5);
		pointer-events: none;
		transition-delay: 0ms;
	}

	.media-tile.is-filtered-match .media-tile-card {
		border-color: rgba(255, 255, 255, 0.72);
		transform: rotate(calc(var(--rot) * 0.5)) scale(1.04);
	}

	/* Darkroom depth-of-field: hovering any active tile dims/blurs the rest */
	:global(.in-view) .media-mosaic-stage.has-hover .media-tile:not(.is-hovered):not(.is-dimmed) {
		opacity: 0.24;
		filter: blur(3px) saturate(0.45) brightness(0.55);
		transition-delay: 0ms;
	}

	.media-mosaic-stage.has-hover .media-tile:not(.is-hovered) .media-tile-card {
		transform: rotate(calc(var(--rot) * 0.5)) scale(0.98);
	}

	/* Hovered tile straightens, lifts and blooms on its inner surface */
	:global(.in-view) .media-tile.is-hovered {
		opacity: 1;
		filter: brightness(1.05) saturate(1.06);
		z-index: 65;
		transition-delay: 0ms;
	}

	.media-tile.is-hovered .media-tile-card {
		transform: rotate(0deg) scale(1.13);
		border-color: rgba(255, 255, 255, 0.88);
		box-shadow:
			0 64px 120px -28px rgba(0, 0, 0, 0.96),
			0 0 0 1px rgba(255, 255, 255, 0.18);
	}

	.media-tile.is-hovered .media-caption,
	.media-tile.is-hovered .media-kind-badge,
	.media-tile:focus-visible .media-caption,
	.media-tile:focus-visible .media-kind-badge {
		opacity: 1;
	}

	.media-tile:focus-visible .media-tile-card {
		outline: 2px solid rgba(255, 255, 255, 0.85);
		outline-offset: 3px;
	}

	@media (prefers-reduced-motion: reduce) {
		.media-tile,
		.media-tile-card {
			opacity: 1;
			translate: 0 0;
			transition: opacity 0.2s ease;
		}
	}
</style>
