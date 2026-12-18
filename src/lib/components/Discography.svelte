<script lang="ts">
	import { onMount } from 'svelte';
	import { fade } from 'svelte/transition';

	let { active = false } = $props();

	type Track = {
		slug: string;
		title: string;
		duration: string;
		image: string;
		tag: string;
	};

	const catalog: Track[] = [
		{ slug: 'dil-ki-aag', title: 'Dil Ki Aag', duration: '3:45', image: '/images/albumart-temp.png', tag: 'Single' },
		{ slug: 'sukoon', title: 'Sukoon', duration: '3:01', image: '/images/cover-wishthebest.webp', tag: 'Single' },
		{ slug: 'raja-beta', title: 'RAJA BETA', duration: '2:32', image: '/images/albumart-temp.png', tag: 'Single' },
		{ slug: 'wish-the-best', title: 'Wish The Best', duration: '3:03', image: '/images/cover-wishthebest.webp', tag: 'New Release' },
		{ slug: 'remember', title: 'Remember', duration: '2:28', image: '/images/albumart-temp.png', tag: 'Single' }
	];

	type Cover = Track & { slot: number };

	// Cover flow: ten slots cycling the catalog with alternating artwork.
	const covers: Cover[] = [
		{ ...catalog[0], image: '/images/albumart-temp.png', slot: 0 },
		{ ...catalog[1], image: '/images/cover-wishthebest.webp', slot: 1 },
		{ ...catalog[2], image: '/images/albumart-temp.png', slot: 2 },
		{ ...catalog[3], image: '/images/cover-wishthebest.webp', slot: 3 },
		{ ...catalog[4], image: '/images/albumart-temp.png', slot: 4 },
		{ ...catalog[0], image: '/images/cover-wishthebest.webp', slot: 5 },
		{ ...catalog[1], image: '/images/albumart-temp.png', slot: 6 },
		{ ...catalog[2], image: '/images/cover-wishthebest.webp', slot: 7 },
		{ ...catalog[3], image: '/images/albumart-temp.png', slot: 8 },
		{ ...catalog[4], image: '/images/cover-wishthebest.webp', slot: 9 }
	];

	const SIDE_SCALE = 0.56;
	const SCALE_STEP = 0.065;
	const TILT = 40;

	let focused = $state(0);
	let stageWidth = $state(900);
	let stageEl = $state<HTMLElement | null>(null);

	// 3D pointer micro-tilt & specular sheen on the active cover.
	let tiltX = $state(0);
	let tiltY = $state(0);
	let sheenX = $state(50);
	let sheenY = $state(50);
	let focusedHovered = $state(false);

	// Horizontal drag-to-scrub on the coverflow stage.
	let isDragging = $state(false);
	let dragDelta = $state(0);
	let dragStartX = 0;
	let didDrag = false;

	// Audio sample preview (gracefully checks /audio/<slug>.mp3 per static/audio/README.txt).
	let audioEl: HTMLAudioElement | null = null;
	let playingSlug = $state<string | null>(null);
	let audioProgress = $state(0);
	let audioNotice = $state<string | null>(null);
	let noticeTimer: ReturnType<typeof setTimeout> | null = null;

	let reducedMotion = false;

	const currentCover = $derived(covers[focused]);
	const sideOffset = $derived(Math.max(150, Math.min(255, stageWidth * 0.27)));
	const sideStep = $derived(Math.max(60, Math.min(96, stageWidth * 0.1)));

	onMount(() => {
		reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		audioEl = new Audio();
		audioEl.preload = 'none';

		const onTimeUpdate = () => {
			if (!audioEl || !audioEl.duration) return;
			audioProgress = audioEl.currentTime / audioEl.duration;
		};
		const onEnded = () => {
			playingSlug = null;
			audioProgress = 0;
		};
		audioEl.addEventListener('timeupdate', onTimeUpdate);
		audioEl.addEventListener('ended', onEnded);

		const ro = new ResizeObserver((entries) => {
			const w = entries[0]?.contentRect.width;
			if (w) stageWidth = w;
		});
		if (stageEl) ro.observe(stageEl);

		return () => {
			ro.disconnect();
			if (noticeTimer) clearTimeout(noticeTimer);
			if (audioEl) {
				audioEl.pause();
				audioEl.removeEventListener('timeupdate', onTimeUpdate);
				audioEl.removeEventListener('ended', onEnded);
				audioEl = null;
			}
		};
	});

	function showNotice(msg: string) {
		audioNotice = msg;
		if (noticeTimer) clearTimeout(noticeTimer);
		noticeTimer = setTimeout(() => {
			audioNotice = null;
		}, 2800);
	}

	function stopAudio() {
		if (audioEl) {
			audioEl.pause();
			audioEl.currentTime = 0;
		}
		playingSlug = null;
		audioProgress = 0;
	}

	async function togglePreview(track: Track) {
		if (!audioEl) return;
		if (playingSlug === track.slug) {
			stopAudio();
			return;
		}
		stopAudio();
		audioNotice = null;
		const src = `/audio/${track.slug}.mp3`;
		try {
			const head = await fetch(src, { method: 'HEAD' });
			if (!head.ok) {
				showNotice('sample preview coming soon');
				return;
			}
			audioEl.src = src;
			await audioEl.play();
			playingSlug = track.slug;
		} catch {
			showNotice('sample preview coming soon');
		}
	}

	function focus(index: number): void {
		const next = Math.max(0, Math.min(covers.length - 1, index));
		if (next !== focused) {
			focused = next;
			tiltX = 0;
			tiltY = 0;
			if (playingSlug && playingSlug !== covers[next].slug) {
				stopAudio();
			}
		}
	}

	function focusTrackBySlug(slug: string): void {
		// Jump to the nearest cover slot matching this track.
		let bestIdx = covers.findIndex((c) => c.slug === slug);
		let bestDist = Infinity;
		covers.forEach((c, i) => {
			if (c.slug === slug) {
				const dist = Math.abs(i - focused);
				if (dist < bestDist) {
					bestDist = dist;
					bestIdx = i;
				}
			}
		});
		if (bestIdx >= 0) focus(bestIdx);
	}

	function coverStyle(d: number): string {
		const dragShift = isDragging ? dragDelta * 0.42 : 0;
		const abs = Math.abs(d);
		const side = Math.sign(d);
		const scale = d === 0 ? 1 : Math.max(0.32, SIDE_SCALE - (abs - 1) * SCALE_STEP);
		const baseX = d === 0 ? 0 : side * (sideOffset + (abs - 1) * sideStep);
		const x = baseX + dragShift;
		const rotY = d === 0 ? tiltY : side * TILT;
		const rotX = d === 0 ? tiltX : 0;
		const translateZ = d === 0 ? (focusedHovered ? 24 : 0) : -abs * 45;
		const opacity = Math.max(0, 1 - abs * 0.24);
		const brightness = d === 0 ? 1 : Math.max(0.36, 0.74 - (abs - 1) * 0.13);
		const zIndex = 50 - abs;
		const pointerEvents = abs > 2 ? 'none' : 'auto';
		return `transform: translate3d(${x}px, 0, ${translateZ}px) rotateX(${rotX}deg) rotateY(${rotY}deg) scale(${scale}); opacity: ${opacity}; filter: brightness(${brightness}); z-index: ${zIndex}; pointer-events: ${pointerEvents};`;
	}

	function onActivePointerMove(e: PointerEvent, isFocused: boolean) {
		if (!isFocused || isDragging || reducedMotion) return;
		const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
		const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
		const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
		tiltY = nx * 6.5;
		tiltX = -ny * 5.5;
		sheenX = ((e.clientX - rect.left) / rect.width) * 100;
		sheenY = ((e.clientY - rect.top) / rect.height) * 100;
	}

	function onActivePointerLeave(isFocused: boolean) {
		if (!isFocused) return;
		focusedHovered = false;
		tiltX = 0;
		tiltY = 0;
	}

	function onStagePointerDown(e: PointerEvent) {
		if ((e.target as HTMLElement).closest('a, .discography-controls')) return;
		isDragging = true;
		didDrag = false;
		dragStartX = e.clientX;
		dragDelta = 0;
	}

	function onStagePointerMove(e: PointerEvent) {
		if (!isDragging) return;
		const raw = e.clientX - dragStartX;
		if (Math.abs(raw) > 8) didDrag = true;
		// Rubber-band resistance at stack boundaries.
		const atStart = focused === 0 && raw > 0;
		const atEnd = focused === covers.length - 1 && raw < 0;
		dragDelta = atStart || atEnd ? raw * 0.28 : raw;
	}

	function onStagePointerUp() {
		if (!isDragging) return;
		if (dragDelta < -52) focus(focused + 1);
		else if (dragDelta > 52) focus(focused - 1);
		isDragging = false;
		dragDelta = 0;
	}

	function onCoverClick(index: number) {
		if (didDrag) {
			didDrag = false;
			return;
		}
		if (index === focused) {
			togglePreview(covers[index]);
		} else {
			focus(index);
		}
	}

	function onKeydown(event: KeyboardEvent): void {
		if (!active) return;
		const tag = (event.target as HTMLElement)?.tagName;
		if (tag === 'INPUT' || tag === 'TEXTAREA') return;
		if (event.key === 'ArrowLeft') {
			event.preventDefault();
			focus(focused - 1);
		} else if (event.key === 'ArrowRight') {
			event.preventDefault();
			focus(focused + 1);
		}
	}
</script>

<svelte:window onkeydown={onKeydown} onpointermove={onStagePointerMove} onpointerup={onStagePointerUp} />

<!-- Discography: tactile 3D cover flow synchronized with the tracklist panel.
     Drag or click sleeves, use ← / →, tilt the active LP jacket, peek the vinyl,
     and preview samples or jump straight to streaming. -->
<section
	class="section-discography relative h-screen w-full overflow-hidden border-t border-[#b8b8b8]"
>
	<!-- Soft ambient gallery spotlight behind the active sleeve -->
	<div
		class="pointer-events-none absolute left-[42%] top-[48%] h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/[0.045] blur-[140px] transition-opacity duration-700"
		style="opacity: {focusedHovered || playingSlug ? 0.9 : 0.55};"
		aria-hidden="true"
	></div>

	<!-- Rotated serif section label -->
	<div
		class="discography-label reveal-fade absolute left-[2.4%] top-1/2 z-30 flex h-[284px] w-[78px] -translate-y-1/2 items-center justify-center rounded-[7px] border border-[#c8c8c8] bg-[#0f0f10]/60 backdrop-blur-sm"
		style="--rd: 40ms;"
	>
		<div
			class="-rotate-90 whitespace-nowrap font-serif-display text-[28px] font-bold uppercase tracking-[0.04em] text-white"
		>
			DISCOGRAPHY
		</div>
	</div>

	<!-- Cover flow stage (positioned cleanly between label and tracklist with zero overlap) -->
	<div
		bind:this={stageEl}
		role="region"
		aria-label="Album coverflow"
		onpointerdown={onStagePointerDown}
		class="discography-stage reveal absolute inset-y-0 left-[clamp(112px,9vw,160px)] right-[clamp(336px,23.5vw,390px)] select-none {isDragging
			? 'cursor-grabbing'
			: 'cursor-grab'}"
		style="perspective: 1600px; --rd: 60ms;"
	>
		{#each covers as cover, index (index)}
			{@const dist = index - focused}
			{@const isFocused = dist === 0}
			{@const isPlaying = isFocused && playingSlug === cover.slug}
			<button
				type="button"
				class="discography-cover discography-cover-{index + 1} cursor-pointer border-0 bg-transparent p-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/70 {isDragging
					? 'is-dragging'
					: ''}"
				style={coverStyle(dist)}
				onmouseenter={() => {
					if (isFocused) focusedHovered = true;
				}}
				onpointermove={(e) => onActivePointerMove(e, isFocused)}
				onpointerleave={() => onActivePointerLeave(isFocused)}
				onclick={() => onCoverClick(index)}
				aria-label={isFocused ? `Preview ${cover.title}` : `Focus ${cover.title}`}
			>
				<!-- Monochrome grooved vinyl disc peeking from behind the focused sleeve -->
				{#if isFocused}
					<div
						class="vinyl-disc pointer-events-none absolute inset-[6%] -z-10 rounded-full border border-white/15 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
						style="transform: translateX({focusedHovered || isPlaying ? '24%' : '9%'}) scale({focusedHovered || isPlaying ? 0.98 : 0.94});"
						aria-hidden="true"
					>
						<div class="vinyl-grooves h-full w-full rounded-full {isPlaying ? 'animate-slow-spin' : ''}">
							<div
								class="vinyl-label absolute left-1/2 top-1/2 h-[30%] w-[30%] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full border border-white/25"
							>
								<img class="h-full w-full object-cover opacity-80" src={cover.image} alt="" />
								<div
									class="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/40 bg-[#0f0f10]"
								></div>
							</div>
						</div>
					</div>
				{/if}

				<!-- Sleeve surface + specular spotlight sheen -->
				<div class="discography-art relative h-full w-full overflow-hidden rounded-[10px] border {isFocused
						? 'border-white/75 shadow-[0_40px_90px_-28px_rgba(0,0,0,0.92)]'
						: 'border-[#c8c8c8]/80 shadow-[0_24px_50px_-24px_rgba(0,0,0,0.85)]'} transition-[border-color,box-shadow] duration-500">
					<img
						class="h-full w-full object-cover"
						src={cover.image}
						alt="{cover.title} album artwork"
						draggable="false"
					/>
					{#if isFocused}
						<div
							class="pointer-events-none absolute inset-0 transition-opacity duration-300"
							style="opacity: {focusedHovered ? 1 : 0}; background: radial-gradient(circle at {sheenX}% {sheenY}%, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.04) 36%, transparent 66%);"
							aria-hidden="true"
						></div>
					{/if}
				</div>
			</button>
		{/each}

		<!-- Prev / next chevrons anchored safely inside the stage -->
		<button
			type="button"
			disabled={focused === 0}
			class="discography-arrow discography-arrow-prev group absolute left-2 top-1/2 z-[60] flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-transparent font-serif-display text-[42px] leading-none text-white/35 transition-all duration-300 hover:border-white/30 hover:bg-white/[0.06] hover:text-white active:scale-95 disabled:pointer-events-none disabled:opacity-0"
			onclick={() => focus(focused - 1)}
			aria-label="Previous album"
		>
			<span class="-mt-1 transition-transform duration-200 group-hover:-translate-x-0.5">‹</span>
		</button>
		<button
			type="button"
			disabled={focused === covers.length - 1}
			class="discography-arrow discography-arrow-next group absolute right-2 top-1/2 z-[60] flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-transparent font-serif-display text-[42px] leading-none text-white/35 transition-all duration-300 hover:border-white/30 hover:bg-white/[0.06] hover:text-white active:scale-95 disabled:pointer-events-none disabled:opacity-0"
			onclick={() => focus(focused + 1)}
			aria-label="Next album"
		>
			<span class="-mt-1 transition-transform duration-200 group-hover:translate-x-0.5">›</span>
		</button>

		<!-- Focused release HUD: title, audio preview + streaming pills, and scrub indicator -->
		<div
			class="discography-controls absolute bottom-[4.5%] left-1/2 z-[60] flex w-full max-w-[540px] -translate-x-1/2 flex-col items-center text-center"
		>
			{#key `${focused}-${currentCover.title}`}
				<div class="flex flex-col items-center" in:fade={{ duration: 220 }}>
					<div class="flex items-baseline gap-3">
						<p class="font-serif-display text-[clamp(24px,2.1vw,32px)] font-bold uppercase tracking-[0.04em] text-white">
							{currentCover.title}
						</p>
						<span class="font-inter text-[11px] font-medium tabular-nums tracking-[0.14em] text-white/45">
							{currentCover.duration}
						</span>
					</div>
				</div>
			{/key}

			<!-- Interactive action strip -->
			<div class="mt-3 flex items-center gap-2">
				<button
					type="button"
					onclick={() => togglePreview(currentCover)}
					class="inline-flex h-[34px] items-center gap-2 rounded-full border px-4 font-darker-grotesque text-[14px] font-medium lowercase tracking-[0.06em] transition-all duration-250 active:scale-[0.97] {playingSlug === currentCover.slug
						? 'border-white bg-white text-[#111111]'
						: 'border-white/30 bg-white/[0.04] text-white/90 hover:border-white/75 hover:bg-white/[0.1]'}"
				>
					{#if playingSlug === currentCover.slug}
						<svg class="h-3 w-3" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
							<rect x="2" y="1.5" width="3" height="9" rx="0.6" />
							<rect x="7" y="1.5" width="3" height="9" rx="0.6" />
						</svg>
						<span>pause sample</span>
					{:else}
						<svg class="h-3 w-3" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
							<path d="M3 1.8v8.4L10.2 6 3 1.8Z" />
						</svg>
						<span>preview</span>
					{/if}
				</button>

				<a
					href="https://open.spotify.com/artist/79zDjjRFZL3KY2hc6FdbH3"
					target="_blank"
					rel="noopener noreferrer"
					aria-label="Listen on Spotify"
					class="inline-flex h-[34px] items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.03] px-3.5 font-darker-grotesque text-[14px] lowercase tracking-[0.04em] text-white/75 transition-all duration-250 hover:border-[#4ade80]/60 hover:bg-[#4ade80]/10 hover:text-white active:scale-[0.97]"
				>
					<img class="h-3.5 w-3.5" src="/images/spotify-logo.svg" alt="" />
					<span>spotify</span>
				</a>

				<a
					href="https://music.apple.com/us/artist/king-e/1643956015"
					target="_blank"
					rel="noopener noreferrer"
					aria-label="Listen on Apple Music"
					class="inline-flex h-[34px] items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.03] px-3.5 font-darker-grotesque text-[14px] lowercase tracking-[0.04em] text-white/75 transition-all duration-250 hover:border-[#fb7185]/60 hover:bg-[#fb7185]/10 hover:text-white active:scale-[0.97]"
				>
					<img class="h-3.5 w-3.5" src="/images/apple-music-logo.svg" alt="" />
					<span>apple</span>
				</a>
			</div>

			<!-- Audio progress hairline or honest sample status -->
			<div class="mt-2.5 flex h-[16px] items-center justify-center">
				{#if playingSlug === currentCover.slug}
					<div class="h-[2px] w-[200px] overflow-hidden rounded-full bg-white/15">
						<div
							class="h-full bg-white transition-[width] duration-150"
							style="width: {audioProgress * 100}%;"
						></div>
					</div>
				{:else if audioNotice}
					<p
						class="font-inter text-[10px] font-medium uppercase tracking-[0.22em] text-white/60"
						in:fade={{ duration: 180 }}
						out:fade={{ duration: 180 }}
					>
						{audioNotice}
					</p>
				{:else}
					<p class="font-inter text-[10px] font-medium uppercase tracking-[0.26em] text-[#787878]">
						drag · click artwork · ← → to browse
					</p>
				{/if}
			</div>

			<!-- Hairline pagination scrub ticks -->
			<div class="mt-2.5 flex items-center gap-1.5" role="tablist" aria-label="Select release slot">
				{#each covers as cover, index (index)}
					<button
						type="button"
						role="tab"
						aria-selected={index === focused}
						aria-label="Go to slot {index + 1}: {cover.title}"
						onclick={() => focus(index)}
						class="group flex h-4 items-center px-0.5"
					>
						<span
							class="block h-[2px] rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] {index === focused
								? 'w-7 bg-white'
								: 'w-2.5 bg-white/25 group-hover:bg-white/60'}"
						></span>
					</button>
				{/each}
				<span class="ml-2 font-inter text-[10px] font-medium tabular-nums tracking-[0.14em] text-white/45">
					{String(focused + 1).padStart(2, '0')} / {String(covers.length).padStart(2, '0')}
				</span>
			</div>
		</div>
	</div>

	<!-- Synchronized Tracklist panel -->
	<aside
		data-lenis-prevent
		class="discography-tracklist reveal-fade absolute right-[2.8%] top-1/2 z-30 w-[clamp(276px,20.5vw,324px)] -translate-y-1/2 rounded-[8px] border border-[#c8c8c8] bg-[#0f0f10]/80 p-5 backdrop-blur-md"
		style="--rd: 220ms;"
	>
		<div class="flex items-end justify-between border-b border-white/12 pb-3.5">
			<div>
				<h2 class="font-serif-display text-[22px] font-bold uppercase tracking-[0.03em] text-white">
					Tracklist
				</h2>
				<p class="mt-0.5 font-darker-grotesque text-[13px] lowercase tracking-[0.12em] text-white/45">
					select to focus cover
				</p>
			</div>
			<span class="font-inter text-[11px] font-medium tabular-nums tracking-[0.12em] text-white/45">
				{catalog.length} tracks
			</span>
		</div>

		<ul class="mt-2 max-h-[46vh] overflow-y-auto overscroll-contain">
			{#each catalog as track, index (track.slug)}
				{@const isSelected = currentCover.slug === track.slug}
				{@const isTrackPlaying = playingSlug === track.slug}
				<li class="border-b border-white/[0.08] last:border-b-0">
					<button
						type="button"
						onclick={() => focusTrackBySlug(track.slug)}
						class="group flex w-full items-center gap-3 rounded-[6px] px-2 py-[11px] text-left transition-all duration-250 active:scale-[0.99] {isSelected
							? 'bg-white/[0.08]'
							: 'hover:bg-white/[0.04]'}"
					>
						<!-- Track index or active animated eq bars -->
						<div class="flex w-4 shrink-0 items-center justify-center">
							{#if isTrackPlaying}
								<span class="eq-bars flex h-3 items-end gap-[2px]" aria-hidden="true">
									<span class="eq-bar w-[2px] bg-white"></span>
									<span class="eq-bar w-[2px] bg-white"></span>
									<span class="eq-bar w-[2px] bg-white"></span>
								</span>
							{:else if isSelected}
								<span class="h-1.5 w-1.5 rounded-full bg-white" aria-hidden="true"></span>
							{:else}
								<span class="font-inter text-[10px] tabular-nums text-white/35 transition-colors group-hover:text-white/70">
									{String(index + 1).padStart(2, '0')}
								</span>
							{/if}
						</div>

						<img
							class="h-10 w-10 shrink-0 rounded-[4px] border object-cover transition-all duration-300 {isSelected
								? 'border-white/70 scale-[1.03]'
								: 'border-[#c8c8c8]/35 opacity-80 group-hover:opacity-100'}"
							src={track.image}
							alt={track.title}
						/>

						<div class="min-w-0 flex-1 transition-transform duration-250 group-hover:translate-x-0.5">
							<p
								class="truncate font-darker-grotesque text-[19px] font-medium lowercase leading-[1.08] transition-colors {isSelected
									? 'text-white'
									: 'text-white/75 group-hover:text-white'}"
							>
								{track.title}
							</p>
							<p class="mt-0.5 font-inter text-[9px] uppercase tracking-[0.2em] text-white/40">
								{track.tag}
							</p>
						</div>

						<span
							class="ml-auto font-inter text-[11px] font-medium tabular-nums transition-colors {isSelected
								? 'text-white/85'
								: 'text-[#808080]'}"
						>
							{track.duration}
						</span>
					</button>
				</li>
			{/each}
		</ul>

		<!-- Subtle footer link inside tracklist -->
		<div class="mt-3.5 flex items-center justify-between border-t border-white/12 pt-3">
			<span class="font-darker-grotesque text-[13px] lowercase tracking-[0.14em] text-white/45">
				full catalog
			</span>
			<a
				href="https://open.spotify.com/artist/79zDjjRFZL3KY2hc6FdbH3"
				target="_blank"
				rel="noopener noreferrer"
				class="group inline-flex items-center gap-1 font-darker-grotesque text-[14px] font-medium lowercase tracking-[0.08em] text-white/80 transition-colors hover:text-white"
			>
				<span>open spotify</span>
				<span class="transition-transform duration-200 group-hover:translate-x-0.5">↗</span>
			</a>
		</div>
	</aside>
</section>

<style>
	.discography-cover {
		--cover-size: min(31vw, 50vh, 490px);
		position: absolute;
		left: 50%;
		top: 48%;
		width: var(--cover-size);
		height: var(--cover-size);
		margin-left: calc(var(--cover-size) * -0.5);
		margin-top: calc(var(--cover-size) * -0.5);
		transform-style: preserve-3d;
		transition:
			transform 0.75s cubic-bezier(0.22, 1, 0.36, 1),
			opacity 0.55s ease,
			filter 0.55s ease;
	}

	.discography-cover.is-dragging {
		transition:
			transform 0.08s linear,
			opacity 0.3s ease,
			filter 0.3s ease;
	}

	/* Glossy gallery floor reflection under every cover (Chromium/Safari). */
	.discography-art {
		-webkit-box-reflect: below 10px linear-gradient(transparent 70%, rgba(0, 0, 0, 0.24));
	}

	/* Realistic dark matte grooved LP vinyl */
	.vinyl-grooves {
		background:
			radial-gradient(circle at center, #141416 0%, #141416 24%, transparent 25%),
			repeating-radial-gradient(
				circle at center,
				rgba(255, 255, 255, 0.06) 0px,
				rgba(255, 255, 255, 0.06) 1px,
				rgba(12, 12, 14, 0.96) 2px,
				rgba(12, 12, 14, 0.96) 4.5px
			),
			conic-gradient(
				from 25deg,
				rgba(255, 255, 255, 0.1) 0deg,
				transparent 45deg,
				transparent 160deg,
				rgba(255, 255, 255, 0.09) 205deg,
				transparent 250deg,
				rgba(255, 255, 255, 0.08) 360deg
			),
			#0b0b0d;
		box-shadow: 0 22px 48px -18px rgba(0, 0, 0, 0.9);
	}

	.eq-bar:nth-child(1) {
		animation: eqPulse 0.7s ease-in-out infinite alternate;
	}
	.eq-bar:nth-child(2) {
		animation: eqPulse 0.55s ease-in-out 0.15s infinite alternate;
	}
	.eq-bar:nth-child(3) {
		animation: eqPulse 0.65s ease-in-out 0.3s infinite alternate;
	}

	@keyframes eqPulse {
		from {
			height: 3px;
		}
		to {
			height: 12px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.discography-cover {
			transition-duration: 0.15s;
		}
		.eq-bar {
			animation: none;
			height: 8px;
		}
	}
</style>
