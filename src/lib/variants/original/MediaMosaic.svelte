<script lang="ts">
	import { base } from '$app/paths';
	import { onMount } from 'svelte';
	import { fade, scale } from 'svelte/transition';

	type Kind = 'live' | 'video' | 'reel';
	type Filter = 'all' | Kind;

	type BaseTile = {
		src: string;
		alt: string;
		kind: Kind;
		left: number; // % of viewport width (desktop scattered)
		top: number; // % of viewport height (desktop scattered)
		widthVw: number;
		minPx: number;
		maxPx: number;
		rot: number;
		z: number;
	};

	// Top percentages are relative to the post-navbar desktop stage (strictly below --nav-h and above bottom controls).
	const baseTiles: BaseTile[] = [
		// top band
		{ src: `${base}/original/images/gallery-yt-2.webp`, alt: 'South Indian Snoop video', kind: 'video', left: 5.5, top: 4.5, widthVw: 17.5, minPx: 210, maxPx: 330, rot: -2.2, z: 3 },
		{ src: `${base}/original/images/gallery-reel-4.webp`, alt: 'King E in yellow sunglasses reel', kind: 'reel', left: 21.8, top: 3.5, widthVw: 11.4, minPx: 140, maxPx: 220, rot: 2.0, z: 2 },
		{ src: `${base}/original/images/gallery-yt-4.webp`, alt: 'Light beams over a silhouette video', kind: 'video', left: 33.0, top: 5.5, widthVw: 16.5, minPx: 198, maxPx: 315, rot: -1.4, z: 3 },
		{ src: `${base}/original/images/gallery-reel-1.webp`, alt: 'For the very first time reel', kind: 'reel', left: 49.4, top: 4.0, widthVw: 10.6, minPx: 132, maxPx: 205, rot: -2.4, z: 2 },
		{ src: `${base}/original/images/gallery-yt-3.webp`, alt: 'Oh mama video', kind: 'video', left: 59.5, top: 4.8, widthVw: 18.0, minPx: 215, maxPx: 340, rot: 1.7, z: 4 },
		{ src: `${base}/original/images/gallery-reel-6.webp`, alt: 'Boxing ring performance reel', kind: 'reel', left: 78.0, top: 4.0, widthVw: 11.2, minPx: 138, maxPx: 215, rot: -1.6, z: 3 },
		// middle band
		{ src: `${base}/original/images/events-card-1.webp`, alt: 'King E performing with a crowd around him', kind: 'live', left: 3.4, top: 28.0, widthVw: 11.6, minPx: 142, maxPx: 225, rot: 2.4, z: 4 },
		{ src: `${base}/original/images/gallery-yt-1.webp`, alt: 'Alarm clocks video', kind: 'video', left: 13.8, top: 34.0, widthVw: 18.5, minPx: 220, maxPx: 350, rot: 1.3, z: 5 },
		{ src: `${base}/original/images/gallery-reel-2.webp`, alt: '30 day weight loss reel', kind: 'reel', left: 31.4, top: 29.0, widthVw: 10.8, minPx: 134, maxPx: 210, rot: -2.0, z: 3 },
		{ src: `${base}/original/images/gallery-yt-7.webp`, alt: 'Wish the best video', kind: 'video', left: 40.5, top: 30.5, widthVw: 23.0, minPx: 270, maxPx: 430, rot: 0.4, z: 7 },
		{ src: `${base}/original/images/events-card-4.webp`, alt: 'Portrait of King E on red with a yellow halo', kind: 'live', left: 63.2, top: 26.5, widthVw: 14.2, minPx: 175, maxPx: 275, rot: -2.5, z: 6 },
		{ src: `${base}/original/images/gallery-yt-8.webp`, alt: 'Main bhi hu mast video', kind: 'video', left: 76.8, top: 42.5, widthVw: 17.8, minPx: 212, maxPx: 335, rot: 1.9, z: 5 },
		// bottom band
		{ src: `${base}/original/images/events-card-2.webp`, alt: 'King E on stage in front of a projection screen', kind: 'live', left: 5.5, top: 55.5, widthVw: 10.6, minPx: 132, maxPx: 205, rot: -2.3, z: 3 },
		{ src: `${base}/original/images/gallery-yt-5.webp`, alt: 'Live stage wide shot video', kind: 'video', left: 16.5, top: 64.5, widthVw: 18.8, minPx: 225, maxPx: 355, rot: 1.2, z: 4 },
		{ src: `${base}/original/images/gallery-yt-6.webp`, alt: 'TU HI NA video', kind: 'video', left: 34.5, top: 66.5, widthVw: 15.8, minPx: 192, maxPx: 300, rot: -1.6, z: 3 },
		{ src: `${base}/original/images/gallery-reel-3.webp`, alt: 'Live performance reel', kind: 'reel', left: 49.0, top: 54.5, widthVw: 10.6, minPx: 132, maxPx: 205, rot: 2.3, z: 4 },
		{ src: `${base}/original/images/gallery-reel-5.webp`, alt: 'Poolside reel', kind: 'reel', left: 60.5, top: 58.5, widthVw: 9.6, minPx: 120, maxPx: 186, rot: -1.4, z: 3 },
		{ src: `${base}/original/images/events-card-3.webp`, alt: 'King E performing inside a boxing ring', kind: 'live', left: 73.2, top: 55.5, widthVw: 10.4, minPx: 130, maxPx: 200, rot: 2.0, z: 4 }
	];

	const aspect: Record<Kind, string> = {
		live: '1183 / 2000',
		video: '1184 / 668',
		reel: '771 / 1380'
	};

	const categories: { kind: Kind; label: string; count: string }[] = [
		{ kind: 'live', label: 'LIVE', count: '04' },
		{ kind: 'video', label: 'VIDEO', count: '08' },
		{ kind: 'reel', label: 'REEL', count: '06' }
	];

	const filters: { id: Filter; label: string; count: number }[] = [
		{ id: 'all', label: 'all', count: baseTiles.length },
		{ id: 'live', label: 'live', count: baseTiles.filter((t) => t.kind === 'live').length },
		{ id: 'video', label: 'video', count: baseTiles.filter((t) => t.kind === 'video').length },
		{ id: 'reel', label: 'reel', count: baseTiles.filter((t) => t.kind === 'reel').length }
	];

	type LayoutSlot = { left: number; top: number; widthVw: number; minPx: number; maxPx: number };

	const arrangedSlots: LayoutSlot[] = (() => {
		const counters: Record<Kind, number> = { live: 0, video: 0, reel: 0 };
		return baseTiles.map((tile) => {
			const idx = counters[tile.kind]++;
			if (tile.kind === 'live') {
				const col = idx % 2;
				const row = Math.floor(idx / 2);
				return {
					left: 4.6 + col * 10.7,
					top: 10.0 + row * 41.0,
					widthVw: 9.7,
					minPx: 112,
					maxPx: 175
				};
			}
			if (tile.kind === 'video') {
				const col = idx % 2;
				const row = Math.floor(idx / 2);
				return {
					left: 29.8 + col * 16.9,
					top: 10.0 + row * 21.0,
					widthVw: 15.6,
					minPx: 184,
					maxPx: 280
				};
			}
			const col = idx % 3;
			const row = Math.floor(idx / 3);
			return {
				left: 66.4 + col * 10.0,
				top: 10.0 + row * 41.0,
				widthVw: 9.0,
				minPx: 104,
				maxPx: 162
			};
		});
	})();

	let activeFilter = $state<Filter>('all');
	let isArranged = $state(false);
	let scatterSeed = $state(0);
	let hoveredIndex = $state<number | null>(null);
	let lightboxIndex = $state<number | null>(null);

	// Desktop filter sliding pill geometry (converted to rem).
	let filterEls = $state<Record<string, HTMLButtonElement | null>>({});
	let filterTick = $state(0);
	const filterPillStyle = $derived.by(() => {
		void filterTick;
		const el = filterEls[activeFilter];
		if (!el) return 'opacity: 0;';
		const rootPx =
			typeof document !== 'undefined'
				? parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
				: 16;
		const leftRem = Number((el.offsetLeft / rootPx).toFixed(4));
		const widthRem = Number((el.offsetWidth / rootPx).toFixed(4));
		return `transform: translateX(${leftRem}rem); width: ${widthRem}rem; opacity: 1;`;
	});

	let sectionEl = $state<HTMLElement | null>(null);
	let targetPx = 0;
	let targetPy = 0;
	let px = $state(0);
	let py = $state(0);
	let reducedMotion = false;
	let isFinePointer = false;

	let mobileScrollEl = $state<HTMLElement | null>(null);
	let mobileScrollProgress = $state(0);

	// Lightbox touch swipe.
	let lbTouchStartX = 0;

	function onMobileCanvasScroll() {
		if (!mobileScrollEl) return;
		const max = Math.max(1, mobileScrollEl.scrollWidth - mobileScrollEl.clientWidth);
		mobileScrollProgress = Math.max(0, Math.min(1, mobileScrollEl.scrollLeft / max));
	}

	const tiles = $derived(
		baseTiles.map((tile, i) => {
			if (isArranged) {
				const slot = arrangedSlots[i];
				return {
					...tile,
					index: i,
					left: slot.left,
					top: slot.top,
					widthVw: slot.widthVw,
					minPx: slot.minPx,
					maxPx: slot.maxPx,
					rot: 0,
					mobileRot: 0,
					dx: 0,
					dy: 0,
					z: 4
				};
			}
			if (scatterSeed === 0) {
				return { ...tile, index: i, mobileRot: tile.rot * 0.7, dx: 0, dy: 0 };
			}
			const h1 = Math.sin((i + 1) * 12.9898 + scatterSeed * 78.233) * 43758.5453;
			const f1 = h1 - Math.floor(h1);
			const h2 = Math.sin((i + 1) * 39.346 + scatterSeed * 11.135) * 24634.6345;
			const f2 = h2 - Math.floor(h2);
			const h3 = Math.sin((i + 1) * 71.123 + scatterSeed * 29.417) * 19283.7465;
			const f3 = h3 - Math.floor(h3);
			const rot = Number(((f1 - 0.5) * 12.5 + tile.rot * 0.35).toFixed(2));
			return {
				...tile,
				index: i,
				rot,
				mobileRot: Number(((f1 - 0.5) * 5.2).toFixed(2)),
				dx: Math.round((f2 - 0.5) * 44),
				dy: Math.round((f3 - 0.5) * 34)
			};
		})
	);

	const visibleIndices = $derived(
		tiles
			.map((t, i) => (activeFilter === 'all' || t.kind === activeFilter ? i : -1))
			.filter((i) => i >= 0)
	);

	const mobileFilteredTiles = $derived(
		tiles.filter((t) => activeFilter === 'all' || t.kind === activeFilter)
	);

	// Pair mobile tiles into 2-row panoramic columns for the right-scrollable darkroom canvas.
	const mobileScatterColumns = $derived.by(() => {
		const cols: (typeof mobileFilteredTiles)[] = [];
		for (let i = 0; i < mobileFilteredTiles.length; i += 2) {
			cols.push(mobileFilteredTiles.slice(i, i + 2));
		}
		return cols;
	});

	const activeTile = $derived(lightboxIndex !== null ? tiles[lightboxIndex] : null);
	const activeVisiblePos = $derived(
		lightboxIndex !== null ? visibleIndices.indexOf(lightboxIndex) : -1
	);

	function toggleArrangeScatter() {
		hoveredIndex = null;
		if (isArranged) {
			isArranged = false;
			scatterSeed += 1;
		} else {
			isArranged = true;
		}
	}

	onMount(() => {
		reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		isFinePointer = window.matchMedia('(pointer: fine)').matches;

		const ro = new ResizeObserver(() => {
			filterTick += 1;
		});
		if (sectionEl) ro.observe(sectionEl);

		if (reducedMotion || !isFinePointer || !sectionEl) {
			return () => ro.disconnect();
		}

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
				const tx = isArranged ? 0 : targetPx;
				const ty = isArranged ? 0 : targetPy;
				px += (tx - px) * 0.075;
				py += (ty - py) * 0.075;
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
			ro.disconnect();
			sectionEl?.removeEventListener('pointermove', handleMove);
			sectionEl?.removeEventListener('pointerleave', handleLeave);
		};
	});

	function onPointerMove(e: PointerEvent) {
		if (reducedMotion || !isFinePointer || !sectionEl || lightboxIndex !== null) return;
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

<!-- Media: desktop darkroom collage + 3-column Arrange/Scatter choreography;
     mobile & tablet responsive masonry/grouped gallery with the same filter,
     Arrange/Scatter toggle, and full-bleed touch-swipe lightbox. -->
<section
	bind:this={sectionEl}
	data-component="MediaMosaic"
	aria-label="Media archive mosaic"
	class="section-media section-media-mosaic relative flex h-[100svh] w-full flex-col overflow-hidden border-t border-[#b8b8b8] pb-[max(1.125rem,env(safe-area-inset-bottom))] pt-[var(--nav-h)] lg:pb-[1.625rem]"
>
	<!-- Tasteful darkroom backdrop texture (strictly behind photography) -->
	<div class="media-grain-overlay surface-grain absolute inset-0 z-0 opacity-[0.14]" aria-hidden="true"></div>

	<!-- ==================== DESKTOP (>=1024px) COLLAGE STAGE (STRICTLY POST-NAVBAR) ==================== -->
	<div class="media-desktop-view relative z-10 hidden min-h-0 flex-1 flex-col lg:flex">
		<!-- Post-navbar collage area centered strictly above bottom controls -->
		<div class="media-desktop-canvas-wrap relative min-h-0 flex-1">
			<div
				class="media-glow-core reveal-fade pointer-events-none absolute left-1/2 top-1/2 h-[35rem] w-[53.75rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/[0.045] blur-[10rem]"
				style="margin-left: {(-px * 1.75).toFixed(4)}rem; margin-top: {(-py * 1.25).toFixed(4)}rem;"
				aria-hidden="true"
			></div>

			{#if isArranged}
				<div
					class="media-category-headers pointer-events-none absolute inset-x-0 top-[2.5%] z-20"
					in:fade={{ duration: 320, delay: 140 }}
					out:fade={{ duration: 160 }}
					aria-hidden="true"
				>
					<div class="media-category-header-live absolute left-[4.6%] flex w-[20.4%] items-baseline justify-between border-b border-white/25 pb-1.5">
						<span class="font-serif-display text-[1.1875rem] font-semibold uppercase tracking-[0.08em] text-white">LIVE</span>
						<span class="font-inter text-[0.625rem] tabular-nums tracking-[0.16em] text-white/45">04</span>
					</div>
					<div class="media-category-header-video absolute left-[29.8%] flex w-[32.5%] items-baseline justify-between border-b border-white/25 pb-1.5">
						<span class="font-serif-display text-[1.1875rem] font-semibold uppercase tracking-[0.08em] text-white">VIDEO</span>
						<span class="font-inter text-[0.625rem] tabular-nums tracking-[0.16em] text-white/45">08</span>
					</div>
					<div class="media-category-header-reel absolute left-[66.4%] flex w-[29.0%] items-baseline justify-between border-b border-white/25 pb-1.5">
						<span class="font-serif-display text-[1.1875rem] font-semibold uppercase tracking-[0.08em] text-white">REEL</span>
						<span class="font-inter text-[0.625rem] tabular-nums tracking-[0.16em] text-white/45">06</span>
					</div>
				</div>
			{/if}

			<div
				class="media-mosaic-stage absolute inset-0"
				class:has-hover={hoveredIndex !== null}
				class:is-arranged={isArranged}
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
					style="left: {tile.left}%; top: {tile.top}%; width: clamp({(tile.minPx / 16).toFixed(4)}rem, {tile.widthVw}vw, {(tile.maxPx / 16).toFixed(4)}rem);
						aspect-ratio: {aspect[tile.kind]}; --rot: {tile.rot}deg; --dx: {(tile.dx / 16).toFixed(4)}rem; --dy: {(tile.dy / 16).toFixed(4)}rem; --z: {tile.z}; --rd: {i * 34}ms; --move-d: {i * 16}ms;"
				>
					<figure
						class="media-tile-card relative h-full w-full overflow-hidden rounded-[0.5rem] border border-[#c8c8c8] bg-[#141416]"
					>
						<img
							class="media-tile-image pointer-events-none h-full w-full object-cover"
							src={tile.src}
							alt={tile.alt}
							draggable="false"
						/>
						<span
							class="media-kind-badge pointer-events-none absolute right-2 top-2 inline-flex items-center gap-1 rounded-[0.3125rem] border border-white/25 bg-[#0f0f10]/80 px-2 py-[0.1875rem] font-inter text-[0.5625rem] font-semibold uppercase tracking-[0.2em] text-white/90 opacity-0 backdrop-blur-sm transition-opacity duration-250"
						>
							{#if tile.kind === 'video' || tile.kind === 'reel'}
								<svg class="h-2 w-2" viewBox="0 0 10 10" fill="currentColor" aria-hidden="true">
									<path d="M2.2 1.4v7.2L8.6 5 2.2 1.4Z" />
								</svg>
							{/if}
							{tile.kind}
						</span>
						<figcaption
							class="media-caption pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent px-3 pb-[0.625rem] pt-10 opacity-0 transition-opacity duration-300"
						>
							<p class="font-darker-grotesque text-[1.0625rem] font-semibold lowercase leading-[1.15] tracking-[0.02em] text-white">
								{tile.alt}
							</p>
							<div class="media-caption-meta mt-1 flex items-center justify-between">
								<span class="font-inter text-[0.5625rem] font-semibold uppercase tracking-[0.22em] text-white/55">
									{tile.kind}
								</span>
								<span class="font-inter text-[0.5625rem] font-medium uppercase tracking-[0.18em] text-white/75">
									expand ↗
								</span>
							</div>
						</figcaption>
					</figure>
				</button>
			{/each}
			</div>
		</div>

		<!-- Desktop bottom controls: Filter pill group + standalone Arrange / Scatter toggle -->
		<div
			class="media-desktop-controls reveal-fade relative z-[75] flex shrink-0 items-center justify-center gap-3.5 pt-2"
			style="--rd: 220ms;"
		>
			<div
				class="media-filter-dock flex items-center rounded-[0.625rem] border border-[#c8c8c8]/50 bg-[#0f0f10]/88 p-1.5 shadow-[0_1.5rem_3.75rem_-1.125rem_rgba(0,0,0,0.9)] backdrop-blur-md"
			>
				<div class="media-filter-tablist relative flex items-center" role="tablist" aria-label="Filter media collage">
					<span
						aria-hidden="true"
						class="media-filter-pill pointer-events-none absolute left-0 top-0 h-[2.375rem] rounded-[0.375rem] bg-white transition-[transform,width,opacity] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)]"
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
							class="media-filter-tab relative z-10 flex h-[2.375rem] items-center gap-1.5 rounded-[0.375rem] px-4 font-darker-grotesque text-[1rem] font-medium lowercase tracking-[0.05em] transition-colors duration-250 active:scale-[0.97] {activeFilter === f.id
								? 'text-[#111111]'
								: 'text-white/70 hover:text-white'}"
						>
							<span>{f.label}</span>
							<span
								class="font-inter text-[0.625rem] tabular-nums {activeFilter === f.id
									? 'text-[#111111]/60'
									: 'text-white/35'}"
							>
								{f.count}
							</span>
						</button>
					{/each}
				</div>
			</div>

			<button
				type="button"
				onclick={toggleArrangeScatter}
				aria-pressed={isArranged}
				class="media-arrange-toggle group flex h-[3.125rem] items-center gap-2.5 rounded-[0.625rem] border px-5 font-darker-grotesque text-[1rem] font-medium lowercase tracking-[0.06em] shadow-[0_1.5rem_3.75rem_-1.125rem_rgba(0,0,0,0.9)] backdrop-blur-md transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.95] {isArranged
					? 'border-white bg-white text-[#111111] hover:bg-white/90'
					: 'border-[#c8c8c8]/55 bg-[#0f0f10]/88 text-white hover:border-white hover:bg-white/[0.08]'}"
			>
				{#if isArranged}
					<svg
						class="h-4 w-4 transition-transform duration-500 ease-[cubic-bezier(0.34,1.4,0.64,1)] group-hover:rotate-180"
						viewBox="0 0 16 16"
						fill="none"
						stroke="currentColor"
						stroke-width="1.5"
						stroke-linecap="round"
						stroke-linejoin="round"
						aria-hidden="true"
					>
						<path d="M2.5 5.5 6 3l3.5 3.5L13.5 4M2.5 11.5 6 9l3.5 3.5L13.5 10" />
					</svg>
					<span>scatter</span>
				{:else}
					<svg
						class="h-4 w-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110"
						viewBox="0 0 16 16"
						fill="none"
						stroke="currentColor"
						stroke-width="1.5"
						stroke-linecap="round"
						stroke-linejoin="round"
						aria-hidden="true"
					>
						<rect x="2.2" y="2.2" width="4.5" height="4.5" rx="1" />
						<rect x="9.3" y="2.2" width="4.5" height="4.5" rx="1" />
						<rect x="2.2" y="9.3" width="4.5" height="4.5" rx="1" />
						<rect x="9.3" y="9.3" width="4.5" height="4.5" rx="1" />
					</svg>
					<span>arrange</span>
				{/if}
			</button>
		</div>
	</div>

	<!-- ==================== MOBILE & TABLET (<1024px) RIGHT-SCROLLABLE 100svh CANVAS ==================== -->
	<div class="media-mobile-view relative z-10 flex min-h-0 w-full flex-1 flex-col lg:hidden">
		<!-- Right-scrollable panoramic canvas (strictly 100svh so pages snap cleanly) -->
		<div class="media-mobile-stage relative min-h-0 flex-1">
			<div
				bind:this={mobileScrollEl}
				data-horizontal-scroll
				onscroll={onMobileCanvasScroll}
				class="media-h-canvas flex h-full w-full items-center overflow-x-auto overflow-y-hidden px-5 py-3 sm:px-8"
			>
				{#if isArranged}
					<!-- Ordered category galleries laid out horizontally -->
					<div class="media-mobile-arranged-track flex h-full w-max items-stretch gap-7 pr-6">
						{#each categories as cat (cat.kind)}
							{@const items = tiles.filter(
								(t) => t.kind === cat.kind && (activeFilter === 'all' || activeFilter === cat.kind)
							)}
							{#if items.length > 0}
								<div class="media-mobile-category-group flex h-full flex-col justify-center">
									<div class="media-mobile-category-heading mb-2.5 flex items-baseline justify-between border-b border-white/25 pb-1">
										<h3 class="font-serif-display text-[1.1875rem] font-semibold uppercase tracking-[0.08em] text-white">
											{cat.label}
										</h3>
										<span class="font-inter text-[0.625rem] tabular-nums tracking-[0.16em] text-white/45">
											{cat.count}
										</span>
									</div>
									<div class="media-mobile-category-grid grid auto-cols-max grid-flow-col grid-rows-2 items-center gap-3">
										{#each items as tile (tile.src)}
											<button
												type="button"
												onclick={() => openLightbox(tile.index)}
												aria-label="Inspect {tile.alt}"
												class="media-mobile-card overflow-hidden rounded-[0.5rem] border border-[#c8c8c8]/80 bg-[#141416] p-0 text-left transition-transform duration-200 active:scale-[0.97]"
												style="width: {tile.kind === 'video' ? '13.125rem' : '7.125rem'}; aspect-ratio: {aspect[tile.kind]};"
											>
												<img class="h-full w-full object-cover" src={tile.src} alt={tile.alt} />
											</button>
										{/each}
									</div>
								</div>
							{/if}
						{/each}
					</div>
				{:else}
					<!-- Panoramic 2-row jumbled darkroom collage canvas -->
					<div class="media-mobile-scatter-track flex h-full w-max items-center gap-4 pr-6">
						{#each mobileScatterColumns as col, colIdx (colIdx)}
							<div
								class="media-mobile-scatter-col flex h-[88%] flex-col justify-center gap-4 {colIdx % 2 === 1 ? 'translate-y-2' : '-translate-y-2'}"
							>
								{#each col as tile (tile.src)}
									<button
										type="button"
										onclick={() => openLightbox(tile.index)}
										aria-label="Inspect {tile.alt}"
										class="media-mobile-scatter-card overflow-hidden rounded-[0.5rem] border border-[#c8c8c8]/85 bg-[#141416] p-0 text-left shadow-[0_1.125rem_2.25rem_-1.125rem_rgba(0,0,0,0.9)] transition-transform duration-500 ease-[cubic-bezier(0.34,1.28,0.64,1)] active:scale-[0.97]"
										style="width: {tile.kind === 'video' ? '13.75rem' : '8.875rem'}; aspect-ratio: {aspect[tile.kind]}; transform: rotate({tile.mobileRot}deg);"
									>
										<img class="h-full w-full object-cover" src={tile.src} alt={tile.alt} />
									</button>
								{/each}
							</div>
						{/each}
					</div>
				{/if}
			</div>

			<!-- Subtle right-edge scroll fade indicator -->
			<div
				class="media-mobile-scroll-fade pointer-events-none absolute inset-y-0 right-[0.8125rem] w-10 bg-gradient-to-l from-[#0f0f10]/85 to-transparent"
				aria-hidden="true"
			></div>
		</div>

		<!-- Horizontal canvas progress hairline -->
		<div class="media-mobile-progress-rail mx-auto mt-1 mb-3 h-[0.125rem] w-[7.5rem] overflow-hidden rounded-full bg-white/15">
			<div
				class="media-mobile-progress-fill h-full rounded-full bg-white/75 transition-[width] duration-100"
				style="width: {Math.max(18, mobileScrollProgress * 100)}%;"
			></div>
		</div>

		<!-- Bottom filter pills + standalone Arrange / Scatter toggle -->
		<div class="media-mobile-controls flex flex-wrap items-center justify-center gap-2 px-4">
			<div
				class="media-mobile-filter-group flex items-center gap-0.5 rounded-[0.625rem] border border-[#c8c8c8]/40 bg-[#0f0f10]/88 p-1 backdrop-blur-md"
				role="tablist"
				aria-label="Filter media"
			>
				{#each filters as f (f.id)}
					<button
						type="button"
						role="tab"
						aria-selected={activeFilter === f.id}
						onclick={() => {
							activeFilter = f.id;
							if (mobileScrollEl) mobileScrollEl.scrollTo({ left: 0, behavior: 'smooth' });
						}}
						class="media-mobile-filter-tab flex h-[2.125rem] items-center gap-1 rounded-[0.375rem] px-2.5 font-darker-grotesque text-[0.875rem] font-medium lowercase tracking-[0.04em] transition-colors active:scale-95 {activeFilter === f.id
							? 'bg-white text-[#111111]'
							: 'text-white/70'}"
					>
						<span>{f.label}</span>
						<span class="font-inter text-[0.59375rem] tabular-nums opacity-60">{f.count}</span>
					</button>
				{/each}
			</div>

			<button
				type="button"
				onclick={() => {
					toggleArrangeScatter();
					if (mobileScrollEl) mobileScrollEl.scrollTo({ left: 0, behavior: 'smooth' });
				}}
				aria-pressed={isArranged}
				class="media-mobile-arrange-toggle flex h-[2.625rem] items-center gap-2 rounded-[0.625rem] border px-3.5 font-darker-grotesque text-[0.875rem] font-medium lowercase tracking-[0.06em] transition-all active:scale-95 {isArranged
					? 'border-white bg-white text-[#111111]'
					: 'border-[#c8c8c8]/50 bg-[#0f0f10]/88 text-white'}"
			>
				{#if isArranged}
					<svg class="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d="M2.5 5.5 6 3l3.5 3.5L13.5 4M2.5 11.5 6 9l3.5 3.5L13.5 10" />
					</svg>
					<span>scatter</span>
				{:else}
					<svg class="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<rect x="2.2" y="2.2" width="4.5" height="4.5" rx="1" />
						<rect x="9.3" y="2.2" width="4.5" height="4.5" rx="1" />
						<rect x="2.2" y="9.3" width="4.5" height="4.5" rx="1" />
						<rect x="9.3" y="9.3" width="4.5" height="4.5" rx="1" />
					</svg>
					<span>arrange</span>
				{/if}
			</button>
		</div>
	</div>

	<!-- ==================== FULL-BLEED MUSEUM LIGHTBOX ==================== -->
	{#if activeTile && lightboxIndex !== null}
		<div
			data-lenis-prevent
			data-modal-open="true"
			role="dialog"
			tabindex="-1"
			aria-modal="true"
			aria-label={activeTile.alt}
			ontouchstart={(e) => (lbTouchStartX = e.touches[0]?.clientX ?? 0)}
			ontouchend={(e) => {
				const dx = (e.changedTouches[0]?.clientX ?? lbTouchStartX) - lbTouchStartX;
				if (Math.abs(dx) > 45) stepLightbox(dx < 0 ? 1 : -1);
			}}
			class="media-lightbox-backdrop fixed inset-0 z-[200] flex items-center justify-center bg-[#0f0f10]/94 p-4 backdrop-blur-xl sm:p-8"
			transition:fade={{ duration: 200 }}
		>
			<button
				type="button"
				aria-label="Close lightbox"
				onclick={closeLightbox}
				class="media-lightbox-dismiss absolute inset-0 cursor-default border-0 bg-transparent p-0"
			></button>

			<button
				type="button"
				onclick={closeLightbox}
				aria-label="Close preview"
				class="media-lightbox-close absolute right-4 top-[max(1rem,env(safe-area-inset-top))] z-20 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-[#0f0f10]/85 text-white/85 transition-all duration-200 hover:border-white hover:bg-white hover:text-[#111111] active:scale-95 sm:right-7 sm:top-7"
			>
				<svg class="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
					<path d="M3.5 3.5 12.5 12.5M12.5 3.5 3.5 12.5" />
				</svg>
			</button>

			<!-- Desktop side prev/next buttons -->
			<button
				type="button"
				onclick={() => stepLightbox(-1)}
				aria-label="Previous item"
				class="media-lightbox-prev absolute left-6 top-1/2 z-20 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#0f0f10]/70 font-serif-display text-[2.25rem] leading-none text-white/75 transition-all duration-200 hover:border-white hover:bg-white/[0.08] hover:text-white active:scale-95 md:flex"
			>
				<span class="-mt-1">‹</span>
			</button>
			<button
				type="button"
				onclick={() => stepLightbox(1)}
				aria-label="Next item"
				class="media-lightbox-next absolute right-6 top-1/2 z-20 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#0f0f10]/70 font-serif-display text-[2.25rem] leading-none text-white/75 transition-all duration-200 hover:border-white hover:bg-white/[0.08] hover:text-white active:scale-95 md:flex"
			>
				<span class="-mt-1">›</span>
			</button>

			{#key lightboxIndex}
				<div
					class="media-lightbox-dialog relative z-10 flex w-full max-w-[92vw] flex-col items-center md:max-w-[82vw]"
					in:scale={{ start: 0.96, duration: 240 }}
				>
					<div class="media-lightbox-frame overflow-hidden rounded-[0.625rem] border border-[#c8c8c8]/70 bg-[#141416] shadow-[0_3.125rem_7.5rem_-1.5rem_rgba(0,0,0,0.95)]">
						<img
							src={activeTile.src}
							alt={activeTile.alt}
							class="media-lightbox-image block max-h-[66dvh] max-w-[90vw] object-contain md:max-h-[72vh] md:max-w-[78vw]"
						/>
					</div>

					<div class="media-lightbox-meta mt-4 flex w-full items-center justify-between gap-4 px-1 sm:mt-5">
						<div class="media-lightbox-title-group min-w-0">
							<p class="truncate font-serif-display text-[1.25rem] font-semibold uppercase tracking-[0.03em] text-white sm:text-[1.5rem]">
								{activeTile.alt}
							</p>
							<p class="mt-0.5 font-darker-grotesque text-[0.875rem] lowercase tracking-[0.18em] text-white/55">
								{activeTile.kind}
							</p>
						</div>
						<div class="media-lightbox-nav flex shrink-0 items-center gap-2">
							<button
								type="button"
								onclick={() => stepLightbox(-1)}
								aria-label="Previous item"
								class="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-[#0f0f10]/80 font-serif-display text-[1.625rem] leading-none text-white/85 active:scale-95 md:hidden"
							>
								<span class="-mt-1">‹</span>
							</button>
							<span class="font-inter text-[0.75rem] font-medium tabular-nums tracking-[0.16em] text-white/55">
								{String(activeVisiblePos + 1).padStart(2, '0')} / {String(visibleIndices.length).padStart(2, '0')}
							</span>
							<button
								type="button"
								onclick={() => stepLightbox(1)}
								aria-label="Next item"
								class="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-[#0f0f10]/80 font-serif-display text-[1.625rem] leading-none text-white/85 active:scale-95 md:hidden"
							>
								<span class="-mt-1">›</span>
							</button>
						</div>
					</div>
				</div>
			{/key}
		</div>
	{/if}
</section>

<style>
	.media-h-canvas {
		scrollbar-width: none;
		-webkit-overflow-scrolling: touch;
	}
	.media-h-canvas::-webkit-scrollbar {
		display: none;
	}

	.media-tile {
		opacity: 0;
		translate: 0 1.625rem;
		z-index: var(--z);
		transform: translate3d(
			calc(var(--dx, 0rem) + var(--px, 0) * var(--z) * 0.1375rem),
			calc(var(--dy, 0rem) + var(--py, 0) * var(--z) * 0.1rem),
			0
		);
		transition:
			opacity 0.55s ease var(--rd, 0ms),
			translate 0.6s cubic-bezier(0.22, 1, 0.36, 1) var(--rd, 0ms),
			left 0.78s cubic-bezier(0.34, 1.24, 0.64, 1) var(--move-d, 0ms),
			top 0.78s cubic-bezier(0.34, 1.24, 0.64, 1) var(--move-d, 0ms),
			width 0.72s cubic-bezier(0.34, 1.2, 0.64, 1) var(--move-d, 0ms),
			transform 0.7s cubic-bezier(0.34, 1.26, 0.64, 1),
			filter 0.4s ease;
	}

	:global(.in-view) .media-tile {
		opacity: 1;
		translate: 0 0;
	}

	.media-tile-card {
		transform: rotate(var(--rot));
		box-shadow:
			0 1.625rem 3.125rem -1.625rem rgba(0, 0, 0, 0.85),
			0 0.25rem 0.875rem -0.5rem rgba(0, 0, 0, 0.55);
		transition:
			transform 0.65s cubic-bezier(0.34, 1.28, 0.64, 1),
			border-color 0.3s ease,
			box-shadow 0.4s ease;
	}

	:global(.in-view) .media-tile.is-dimmed {
		opacity: 0.11;
		filter: blur(0.15625rem) saturate(0.2) brightness(0.5);
		pointer-events: none;
		transition-delay: 0ms;
	}

	.media-tile.is-filtered-match .media-tile-card {
		border-color: rgba(255, 255, 255, 0.76);
		transform: rotate(calc(var(--rot) * 0.4)) scale(1.03);
	}

	@media (hover: hover) {
		:global(.in-view) .media-mosaic-stage.has-hover .media-tile:not(.is-hovered):not(.is-dimmed) {
			opacity: 0.26;
			filter: blur(0.15625rem) saturate(0.45) brightness(0.55);
			transition-delay: 0ms;
		}

		.media-mosaic-stage.has-hover .media-tile:not(.is-hovered) .media-tile-card {
			transform: rotate(calc(var(--rot) * 0.5)) scale(0.98);
		}

		:global(.in-view) .media-tile.is-hovered {
			opacity: 1;
			filter: brightness(1.05) saturate(1.06);
			z-index: 65;
			transition-delay: 0ms;
		}

		.media-tile.is-hovered .media-tile-card {
			transform: rotate(0deg) scale(1.12);
			border-color: rgba(255, 255, 255, 0.9);
			box-shadow:
				0 4rem 7.5rem -1.75rem rgba(0, 0, 0, 0.96),
				0 0 0 0.0625rem rgba(255, 255, 255, 0.18);
		}

		.media-tile.is-hovered .media-caption,
		.media-tile.is-hovered .media-kind-badge {
			opacity: 1;
		}
	}

	.media-tile:focus-visible .media-caption,
	.media-tile:focus-visible .media-kind-badge {
		opacity: 1;
	}

	.media-tile:focus-visible .media-tile-card {
		outline: 0.125rem solid rgba(255, 255, 255, 0.85);
		outline-offset: 0.1875rem;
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
