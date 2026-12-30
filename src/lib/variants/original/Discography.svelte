<script lang="ts">
	import { base as appBase } from '$app/paths';
	import { onMount } from 'svelte';
	import { fade } from 'svelte/transition';

	let { active = false } = $props();

	type RecordItem = {
		slug: string;
		title: string;
		duration: string;
		image: string;
	};

	const baseCatalog: RecordItem[] = [
		{ slug: 'dil-ki-aag', title: 'Dil Ki Aag', duration: '3:45', image: `${appBase}/original/images/albumart-temp.png` },
		{ slug: 'sukoon', title: 'Sukoon', duration: '3:01', image: `${appBase}/original/images/cover-wishthebest.webp` },
		{ slug: 'raja-beta', title: 'RAJA BETA', duration: '2:32', image: `${appBase}/original/images/albumart-temp.png` },
		{ slug: 'remember', title: 'Remember', duration: '2:28', image: `${appBase}/original/images/cover-wishthebest.webp` },
		{ slug: 'wish-the-best', title: 'Wish The Best', duration: '3:03', image: `${appBase}/original/images/cover-wishthebest.webp` }
	];

	// 30-record archive shelf cycling the released artworks across the catalog.
	const records: RecordItem[] = Array.from({ length: 30 }, (_, i) => {
		const base = baseCatalog[i % baseCatalog.length];
		const altImage =
			i % 2 === 0 ? `${appBase}/original/images/albumart-temp.png` : `${appBase}/original/images/cover-wishthebest.webp`;
		return {
			...base,
			image: i === 14 ? `${appBase}/original/images/cover-wishthebest.webp` : altImage
		};
	});

	const INITIAL_INDEX = 14;
	const MAX_INDEX = records.length - 1;
	const DESKTOP_MIN_SPINE_HEIGHT = 400;

	// Continuous float position (0 .. 29) drives the real-time 3D book-binder fold.
	let scrollPos = $state(INITIAL_INDEX);
	let targetPos = INITIAL_INDEX;
	let stageWidth = $state(1440);
	let usableHeight = $state(720);
	let contentEl = $state<HTMLElement | null>(null);
	let stageEl = $state<HTMLElement | null>(null);
	let trackEl = $state<HTMLElement | null>(null);

	// Pointer drag state for stage coverflow & bottom scrollbar.
	let isStageDragging = $state(false);
	let isThumbDragging = $state(false);
	let dragStartX = 0;
	let dragStartY = 0;
	let dragStartPos = 0;
	let dragAxisLocked: 'x' | 'y' | null = null;
	let didDrag = false;

	let hoveredIndex = $state<number | null>(null);

	// Audio preview (gracefully checks /audio/<slug>.mp3).
	let audioEl: HTMLAudioElement | null = null;
	let playingKey = $state<string | null>(null);
	let audioProgress = $state(0);
	let audioNotice = $state<string | null>(null);
	let noticeTimer: ReturnType<typeof setTimeout> | null = null;

	const focusedIndex = $derived(Math.max(0, Math.min(MAX_INDEX, Math.round(scrollPos))));
	const currentRecord = $derived(records[focusedIndex]);
	const progressRatio = $derived(MAX_INDEX > 0 ? scrollPos / MAX_INDEX : 0);

	const isMobile = $derived(stageWidth < 640);
	const isTablet = $derived(stageWidth >= 640 && stageWidth < 1024);

	// Responsive physical dimensions computed strictly inside the post-navbar usable height:
	// - Mobile (<640): bold ~75vw hero LP (~292px on 390px iPhone — >2x area) with slim spines flanking both sides.
	// - Tablet (640..1023): generous centered LP + slim tapering spines.
	// - Desktop (>=1024): huge hero LP + 2x slim spines tapering to >=400px with 5x center / 3x stack gaps.
	const coverSize = $derived.by(() => {
		if (isMobile) return Math.round(Math.min(stageWidth * 0.75, usableHeight * 0.5, 320));
		if (isTablet) return Math.round(Math.min(stageWidth * 0.56, usableHeight * 0.58, 500));
		return Math.round(Math.min(stageWidth * 0.54, usableHeight * 0.67, 720));
	});

	const spineWidth = $derived.by(() => {
		if (isMobile) return 12;
		if (isTablet) return 21;
		return Math.round(Math.max(20, Math.min(24, stageWidth * 0.0165)));
	});

	const centerGap = $derived.by(() => {
		if (isMobile) return 7;
		if (isTablet) return 64;
		return Math.round(Math.max(96, Math.min(165, stageWidth * 0.098)));
	});

	const stackGap = $derived(isMobile ? 3 : isTablet ? 10 : 12);

	function clampPos(v: number): number {
		return Math.max(0, Math.min(MAX_INDEX, v));
	}

	function focusIndex(idx: number) {
		const clamped = Math.max(0, Math.min(MAX_INDEX, idx));
		targetPos = clamped;
		if (playingKey && playingKey !== `${clamped}-${records[clamped].slug}`) {
			stopAudio();
		}
	}

	function stopAudio() {
		if (audioEl) {
			audioEl.pause();
			audioEl.currentTime = 0;
		}
		playingKey = null;
		audioProgress = 0;
	}

	function showNotice(msg: string) {
		audioNotice = msg;
		if (noticeTimer) clearTimeout(noticeTimer);
		noticeTimer = setTimeout(() => {
			audioNotice = null;
		}, 2400);
	}

	async function togglePreview(index: number, item: RecordItem) {
		if (!audioEl) return;
		const key = `${index}-${item.slug}`;
		if (playingKey === key) {
			stopAudio();
			return;
		}
		stopAudio();
		audioNotice = null;
		const src = `${appBase}/original/audio/${item.slug}.mp3`;
		try {
			const head = await fetch(src, { method: 'HEAD' });
			if (!head.ok) {
				showNotice('sample preview coming soon');
				return;
			}
			audioEl.src = src;
			await audioEl.play();
			playingKey = key;
		} catch {
			showNotice('sample preview coming soon');
		}
	}

	onMount(() => {
		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

		audioEl = new Audio();
		audioEl.preload = 'none';
		const onTime = () => {
			if (audioEl && audioEl.duration) audioProgress = audioEl.currentTime / audioEl.duration;
		};
		const onEnded = () => {
			playingKey = null;
			audioProgress = 0;
		};
		audioEl.addEventListener('timeupdate', onTime);
		audioEl.addEventListener('ended', onEnded);

		const ro = new ResizeObserver((entries) => {
			const rect = entries[0]?.contentRect;
			if (rect) {
				stageWidth = rect.width || window.innerWidth;
				usableHeight = rect.height || Math.max(480, window.innerHeight - 150);
			}
		});
		if (contentEl) ro.observe(contentEl);

		let wheelSnapTimer: ReturnType<typeof setTimeout> | null = null;
		const onStageWheel = (e: WheelEvent) => {
			if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
			e.preventDefault();
			targetPos = clampPos(targetPos + e.deltaX * 0.005);
			if (wheelSnapTimer) clearTimeout(wheelSnapTimer);
			wheelSnapTimer = setTimeout(() => {
				targetPos = Math.round(targetPos);
			}, 140);
		};
		stageEl?.addEventListener('wheel', onStageWheel, { passive: false });

		let raf = 0;
		const tick = () => {
			raf = requestAnimationFrame(tick);
			if (document.hidden) return;
			const diff = targetPos - scrollPos;
			if (Math.abs(diff) > 0.0008) {
				const factor = isStageDragging || isThumbDragging ? 0.34 : reducedMotion ? 0.5 : 0.14;
				scrollPos += diff * factor;
			} else if (scrollPos !== targetPos) {
				scrollPos = targetPos;
			}
		};
		raf = requestAnimationFrame(tick);

		return () => {
			cancelAnimationFrame(raf);
			if (wheelSnapTimer) clearTimeout(wheelSnapTimer);
			if (noticeTimer) clearTimeout(noticeTimer);
			ro.disconnect();
			stageEl?.removeEventListener('wheel', onStageWheel);
			if (audioEl) {
				audioEl.pause();
				audioEl.removeEventListener('timeupdate', onTime);
				audioEl.removeEventListener('ended', onEnded);
				audioEl = null;
			}
		};
	});

	function spineHeight(index: number): number {
		const abs = Math.abs(index - scrollPos);
		const floor =
			!isMobile && !isTablet
				? Math.min(DESKTOP_MIN_SPINE_HEIGHT, coverSize)
				: Math.round(coverSize * 0.72);
		if (abs <= 0.01) return coverSize;
		const span = Math.max(0, coverSize - floor);
		const decay = Math.exp(-abs * 0.175);
		return Math.round(floor + span * decay);
	}

	function recordX(index: number): number {
		const d = index - scrollPos;
		const abs = Math.abs(d);
		const side = d < 0 ? -1 : d > 0 ? 1 : 0;
		const t = Math.min(1, abs);
		const eased = 1 - Math.pow(1 - t, 2.4);
		const firstStackX = coverSize / 2 + centerGap + spineWidth / 2;
		const stackPitch = spineWidth + stackGap;
		if (abs <= 1) return side * eased * firstStackX;
		return side * (firstStackX + (abs - 1) * stackPitch);
	}

	function recordTransform(index: number): string {
		const d = index - scrollPos;
		const abs = Math.abs(d);
		const side = d < 0 ? -1 : d > 0 ? 1 : 0;
		const t = Math.min(1, abs);
		const eased = 1 - Math.pow(1 - t, 2.4);
		const x = recordX(index);

		const rotY = side * -90 * eased;
		const z = (1 - eased) * 24 - eased * (coverSize * 0.56) - Math.max(0, abs - 1) * 4;
		const liftY = !isMobile && abs > 0.65 && hoveredIndex === index ? -14 : 0;
		const zIndex = 80 - Math.round(abs * 2) + (hoveredIndex === index ? 25 : 0);

		return `transform: translate3d(${(x / 16).toFixed(4)}rem, ${(liftY / 16).toFixed(4)}rem, ${(z / 16).toFixed(4)}rem) rotateY(${rotY}deg); z-index: ${zIndex};`;
	}

	function frontOpacity(index: number): number {
		const abs = Math.abs(index - scrollPos);
		if (abs >= 0.94) return 0;
		return Math.max(0, 1 - Math.pow(abs / 0.94, 2.6));
	}

	function spineOpacity(index: number): number {
		const abs = Math.abs(index - scrollPos);
		if (abs <= 0.08) return 0;
		const base = Math.min(1, (abs - 0.08) / 0.32);
		const insetEdge = isMobile ? 12 : 38;
		const halfLimit = stageWidth * 0.5 - insetEdge;
		const edgeDist = halfLimit - Math.abs(recordX(index));
		if (edgeDist <= -5) return 0;
		const edgeFade = Math.max(0, Math.min(1, (edgeDist + 5) / (isMobile ? 14 : 52)));
		const depthFade = Math.max(0.48, 1 - Math.max(0, abs - 1) * 0.032);
		return Number((base * edgeFade * depthFade).toFixed(3));
	}

	function onStagePointerDown(e: PointerEvent) {
		isStageDragging = true;
		didDrag = false;
		dragAxisLocked = null;
		dragStartX = e.clientX;
		dragStartY = e.clientY;
		dragStartPos = targetPos;
	}

	function onWindowPointerMove(e: PointerEvent) {
		if (isStageDragging) {
			const dx = e.clientX - dragStartX;
			const dy = e.clientY - dragStartY;
			if (!dragAxisLocked && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
				dragAxisLocked = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
			}
			if (dragAxisLocked === 'y') {
				isStageDragging = false;
				return;
			}
			if (Math.abs(dx) > 6) didDrag = true;
			const sensitivity = isMobile ? 75 : Math.max(95, coverSize * 0.22);
			targetPos = clampPos(dragStartPos - dx / sensitivity);
		} else if (isThumbDragging && trackEl) {
			updateFromTrackClientX(e.clientX);
		}
	}

	function onWindowPointerUp() {
		if (isStageDragging) {
			isStageDragging = false;
			dragAxisLocked = null;
			targetPos = Math.round(targetPos);
		}
		if (isThumbDragging) {
			isThumbDragging = false;
			targetPos = Math.round(targetPos);
		}
	}

	function updateFromTrackClientX(clientX: number) {
		if (!trackEl) return;
		const rect = trackEl.getBoundingClientRect();
		const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
		targetPos = ratio * MAX_INDEX;
	}

	function onTrackPointerDown(e: PointerEvent) {
		e.stopPropagation();
		isThumbDragging = true;
		updateFromTrackClientX(e.clientX);
	}

	function onRecordClick(index: number) {
		if (didDrag) {
			didDrag = false;
			return;
		}
		if (index === focusedIndex && Math.abs(scrollPos - index) < 0.15) {
			togglePreview(index, records[index]);
		} else {
			focusIndex(index);
		}
	}

	function onKeydown(event: KeyboardEvent) {
		if (!active) return;
		const tag = (event.target as HTMLElement)?.tagName;
		if (tag === 'INPUT' || tag === 'TEXTAREA') return;
		if (event.key === 'ArrowLeft') {
			event.preventDefault();
			focusIndex(focusedIndex - 1);
		} else if (event.key === 'ArrowRight') {
			event.preventDefault();
			focusIndex(focusedIndex + 1);
		}
	}
</script>

<svelte:window
	onkeydown={onKeydown}
	onpointermove={onWindowPointerMove}
	onpointerup={onWindowPointerUp}
/>

<!-- Discography: post-navbar flex stage. The coverflow artwork + title dock center
     as one group in the band below the navbar (equal flex spacers above and below);
     the scrub slider stays pinned to the section bottom. -->
<section
	data-component="Discography"
	aria-label="Discography coverflow"
	class="section-discography relative flex h-[100svh] w-full flex-col overflow-hidden border-t border-[#b8b8b8] pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[var(--nav-h)] md:pb-[1.625rem]"
>
	<!-- Subtle background paper grain (strictly behind LP artwork and UI) -->
	<div class="discography-grain-overlay surface-grain absolute inset-0 z-0 opacity-[0.16]" aria-hidden="true"></div>

	<!-- Usable post-navbar stage -->
	<div bind:this={contentEl} class="discography-content relative z-10 flex min-h-0 flex-1 flex-col items-center">
		<!-- Top spacer (2 flex units): holds the artwork at its centered height
		     while the title dock floats centered in the gap below (1:1 spacers) -->
		<div class="discography-spacer-top min-h-[0.75rem] w-full flex-[2]" aria-hidden="true"></div>

		<!-- Row 1: 3D Coverflow Stage (full coverSize height) -->
		<div
			bind:this={stageEl}
			data-horizontal-scroll
			role="region"
			aria-label="Record shelf"
			onpointerdown={onStagePointerDown}
			class="discography-stage reveal relative w-full shrink-0 touch-pan-y select-none {isStageDragging
				? 'cursor-grabbing'
				: 'cursor-grab'}"
			style="height: {(coverSize / 16).toFixed(4)}rem; perspective: 150rem; --cover-s: {(coverSize / 16).toFixed(4)}rem; --spine-w: {(spineWidth / 16).toFixed(4)}rem; --rd: 60ms;"
		>
			<!-- Subtle center gallery aura behind the focused record -->
			<div
				class="discography-stage-aura pointer-events-none absolute left-1/2 top-1/2 h-[21.25rem] w-[21.25rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/[0.045] blur-[7.5rem] md:h-[36.25rem] md:w-[36.25rem] md:blur-[9.375rem]"
				aria-hidden="true"
			></div>

			{#each records as item, index (index)}
				{@const d = index - scrollPos}
				{@const isLeft = d < 0}
				{@const isRight = d > 0}
				{@const isFocused = index === focusedIndex && Math.abs(d) < 0.25}
				{@const hSpine = spineHeight(index)}
				{@const sOp = spineOpacity(index)}
				{@const fOp = frontOpacity(index)}
				{#if sOp > 0.01 || fOp > 0.01}
					<button
						type="button"
						class="record-unit cursor-pointer border-0 bg-transparent p-0 focus-visible:outline-none"
						style={recordTransform(index)}
						onmouseenter={() => (hoveredIndex = index)}
						onmouseleave={() => {
							if (hoveredIndex === index) hoveredIndex = null;
						}}
						onclick={() => onRecordClick(index)}
						aria-label={isFocused ? `Preview ${item.title}` : `Pull out ${item.title}`}
					>
						<!-- Front square album cover face -->
						<div
							class="record-front absolute inset-0 overflow-hidden rounded-[0.625rem] border {isFocused
								? 'border-white/85 shadow-[0_2.5rem_6rem_-1.625rem_rgba(0,0,0,0.95)]'
								: 'border-[#c8c8c8]/75'}"
							style="transform: translateZ({(spineWidth / 32).toFixed(4)}rem); opacity: {fOp}; pointer-events: {fOp > 0.1
								? 'auto'
								: 'none'};"
						>
							<img
								class="record-cover-image h-full w-full object-cover"
								src={item.image}
								alt="{item.title} album artwork"
								draggable="false"
							/>
						</div>

						<!-- Left slim book-binder spine -->
						<div
							class="record-spine record-spine-left absolute left-0 top-1/2 flex flex-col items-center justify-between overflow-hidden rounded-[0.1875rem] border bg-[#141416] py-3 {hoveredIndex === index && isLeft
								? 'border-white bg-[#1e1e23]'
								: 'border-[#c8c8c8]/50'}"
							style="width: {(spineWidth / 16).toFixed(4)}rem; height: {(hSpine / 16).toFixed(4)}rem; transform: translate(-50%, -50%) rotateY(-90deg); opacity: {isLeft
								? sOp
								: 0}; pointer-events: {isLeft && sOp > 0.1 ? 'auto' : 'none'};"
							aria-hidden={!isLeft}
						>
							<span class="record-spine-grain surface-grain absolute inset-0 opacity-[0.22]" aria-hidden="true"></span>
							<span class="record-spine-index relative z-10 font-darker-grotesque text-[0.46875rem] font-medium tabular-nums tracking-[0.04em] text-white/40 sm:text-[0.53125rem]">
								{String(index + 1).padStart(2, '0')}
							</span>
							<span class="spine-title relative z-10 font-darker-grotesque text-[0.59375rem] font-semibold uppercase tracking-[0.18em] text-white/90 sm:text-[0.75rem]">
								{item.title}
							</span>
							<span class="record-spine-tick relative z-10 h-2 w-px rounded-full bg-white/25"></span>
						</div>

						<!-- Right slim book-binder spine -->
						<div
							class="record-spine record-spine-right absolute right-0 top-1/2 flex flex-col items-center justify-between overflow-hidden rounded-[0.1875rem] border bg-[#141416] py-3 {hoveredIndex === index && isRight
								? 'border-white bg-[#1e1e23]'
								: 'border-[#c8c8c8]/50'}"
							style="width: {(spineWidth / 16).toFixed(4)}rem; height: {(hSpine / 16).toFixed(4)}rem; transform: translate(50%, -50%) rotateY(90deg); opacity: {isRight
								? sOp
								: 0}; pointer-events: {isRight && sOp > 0.1 ? 'auto' : 'none'};"
							aria-hidden={!isRight}
						>
							<span class="record-spine-grain surface-grain absolute inset-0 opacity-[0.22]" aria-hidden="true"></span>
							<span class="record-spine-index relative z-10 font-darker-grotesque text-[0.46875rem] font-medium tabular-nums tracking-[0.04em] text-white/40 sm:text-[0.53125rem]">
								{String(index + 1).padStart(2, '0')}
							</span>
							<span class="spine-title relative z-10 font-darker-grotesque text-[0.59375rem] font-semibold uppercase tracking-[0.18em] text-white/90 sm:text-[0.75rem]">
								{item.title}
							</span>
							<span class="record-spine-tick relative z-10 h-2 w-px rounded-full bg-white/25"></span>
						</div>
					</button>
				{/if}
			{/each}
		</div>

		<!-- Mid spacer: lifts the title dock off the artwork so it centers in
		     the gap between the artwork and the scrub slider -->
		<div class="discography-spacer-mid min-h-[0.5rem] w-full flex-1" aria-hidden="true"></div>

		<!-- Row 2: Title + Sculpted Listening Dock, centered between the
		     artwork and the bottom slider. -->
		<div
			class="discography-hud reveal-fade relative z-20 flex w-[calc(100%-2.25rem)] max-w-[37.5rem] shrink-0 flex-col items-center justify-center text-center"
			style="--rd: 140ms;"
		>
			{#key `${focusedIndex}-${currentRecord.title}`}
				<div
					class="discography-track-header flex items-baseline justify-center gap-3 sm:gap-4"
					in:fade={{ duration: 180 }}
				>
					<span
						class="discography-track-number font-darker-grotesque text-[0.9375rem] font-medium tabular-nums tracking-[0.04em] text-white/40 sm:text-[1.125rem]"
					>
						№ {String(focusedIndex + 1).padStart(2, '0')}
					</span>
					<h2
						class="discography-track-title font-darker-grotesque text-[clamp(1.75rem,5.8vw,2.875rem)] font-semibold uppercase leading-[0.95] tracking-[0.03em] text-white"
					>
						{currentRecord.title}
					</h2>
					<span
						class="discography-track-duration font-darker-grotesque text-[0.9375rem] font-medium tabular-nums tracking-[0.04em] text-white/50 sm:text-[1.1875rem]"
					>
						{currentRecord.duration}
					</span>
				</div>
			{/key}

			<!-- Unified sculpted listening dock -->
			<div
				class="discography-listening-dock mt-3.5 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-[#121215]/90 p-1.5 shadow-[0_1.5rem_3.5rem_-1.125rem_rgba(0,0,0,0.95)] backdrop-blur-md"
			>
				<button
					type="button"
					onclick={() => togglePreview(focusedIndex, currentRecord)}
					class="discography-preview-button group inline-flex h-[2.75rem] items-center gap-2.5 rounded-full px-5 font-darker-grotesque text-[1.125rem] font-semibold lowercase tracking-[0.08em] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.96] sm:h-[3rem] sm:px-6 sm:text-[1.25rem] {playingKey === `${focusedIndex}-${currentRecord.slug}`
						? 'bg-white text-[#0f0f10]'
						: 'bg-white/[0.08] text-white hover:bg-white hover:text-[#0f0f10]'}"
				>
					{#if playingKey === `${focusedIndex}-${currentRecord.slug}`}
						<svg class="h-3.5 w-3.5" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
							<rect x="2" y="1.5" width="3" height="9" rx="0.6" />
							<rect x="7" y="1.5" width="3" height="9" rx="0.6" />
						</svg>
						<span class="block leading-none">pause</span>
					{:else}
						<svg
							class="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-[0.0625rem]"
							viewBox="0 0 12 12"
							fill="currentColor"
							aria-hidden="true"
						>
							<path d="M3 1.8v8.4L10.2 6 3 1.8Z" />
						</svg>
						<span class="block leading-none">preview</span>
					{/if}
				</button>

				<span class="discography-dock-divider mx-1 h-5 w-px bg-white/15" aria-hidden="true"></span>

				<a
					href="https://open.spotify.com/artist/79zDjjRFZL3KY2hc6FdbH3"
					target="_blank"
					rel="noopener noreferrer"
					aria-label="Listen on Spotify"
					title="Spotify"
					class="discography-spotify-link inline-flex h-[2.75rem] w-[2.75rem] items-center justify-center rounded-full border border-transparent bg-white/[0.04] transition-all duration-250 hover:scale-[1.06] hover:border-[#4ade80]/55 hover:bg-[#4ade80]/15 active:scale-[0.95] sm:h-[3rem] sm:w-[3rem]"
				>
					<img class="h-[1.4375rem] w-[1.4375rem] sm:h-[1.5625rem] sm:w-[1.5625rem]" src="{appBase}/original/images/spotify-logo.svg" alt="" />
				</a>

				<a
					href="https://music.apple.com/us/artist/king-e/1643956015"
					target="_blank"
					rel="noopener noreferrer"
					aria-label="Listen on Apple Music"
					title="Apple Music"
					class="discography-apple-link inline-flex h-[2.75rem] w-[2.75rem] items-center justify-center rounded-full border border-transparent bg-white/[0.04] transition-all duration-250 hover:scale-[1.06] hover:border-[#fb7185]/55 hover:bg-[#fb7185]/15 active:scale-[0.95] sm:h-[3rem] sm:w-[3rem]"
				>
					<img class="h-[1.4375rem] w-[1.4375rem] sm:h-[1.5625rem] sm:w-[1.5625rem]" src="{appBase}/original/images/apple-music-logo.svg" alt="" />
				</a>
			</div>

			<!-- Fixed-height status slot: progress / notice appear without
			     reflowing anything above or below -->
			<div class="discography-status-slot mt-2 flex h-[1.375rem] w-full items-center justify-center">
				{#if playingKey === `${focusedIndex}-${currentRecord.slug}`}
					<div class="discography-audio-progress-track h-[0.125rem] w-[12.5rem] overflow-hidden rounded-full bg-white/15 sm:w-[15rem]">
						<div
							class="discography-audio-progress-fill h-full bg-white transition-[width] duration-150"
							style="width: {audioProgress * 100}%;"
						></div>
					</div>
				{:else if audioNotice}
					<p
						class="discography-audio-notice font-darker-grotesque text-[0.9375rem] font-medium leading-none tracking-[0.06em] text-white/60"
						in:fade={{ duration: 160 }}
						out:fade={{ duration: 160 }}
					>
						{audioNotice}
					</p>
				{/if}
			</div>
		</div>

		<!-- Bottom spacer: pairs with the mid spacer to keep the title dock
		     centered above the slider -->
		<div class="discography-spacer-bottom min-h-[0.5rem] w-full flex-1" aria-hidden="true"></div>

		<!-- Row 3: Draggable horizontal scrollbar anchored cleanly at the bottom -->
		<div
			class="discography-slider reveal-fade relative z-20 flex w-[calc(100%-2.75rem)] max-w-[28.75rem] shrink-0 items-center gap-3.5 md:gap-4"
			style="--rd: 180ms;"
		>
			<span class="discography-slider-current font-darker-grotesque text-[0.6875rem] font-medium tabular-nums tracking-[0.12em] text-white/50">
				{String(focusedIndex + 1).padStart(2, '0')}
			</span>

			<div
				bind:this={trackEl}
				role="slider"
				tabindex="0"
				aria-label="Scrub discography"
				aria-valuemin={1}
				aria-valuemax={records.length}
				aria-valuenow={focusedIndex + 1}
				onpointerdown={onTrackPointerDown}
				onkeydown={onKeydown}
				class="discography-scrubber-track group relative flex h-[2rem] flex-1 cursor-grab touch-none items-center active:cursor-grabbing sm:h-[1.625rem]"
			>
				<div class="discography-scrubber-rail relative h-[0.125rem] w-full rounded-full bg-white/20">
					<div
						class="discography-scrubber-fill absolute inset-y-0 left-0 rounded-full bg-white/80"
						style="width: {progressRatio * 100}%;"
					></div>

					{#each records as rec, idx (idx)}
						{#if idx % 5 === 0 || idx === MAX_INDEX}
							<span
								data-track={rec.slug}
								class="discography-scrubber-tick pointer-events-none absolute top-1/2 h-[0.375rem] w-px -translate-x-1/2 -translate-y-1/2 bg-white/30"
								style="left: {(idx / MAX_INDEX) * 100}%;"
							></span>
						{/if}
					{/each}
				</div>

				<div
					class="discography-scrubber-thumb pointer-events-none absolute top-1/2 h-[0.625rem] w-[3rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_1.25rem_rgba(255,255,255,0.35)] transition-[height,width] duration-200 group-hover:h-[0.75rem] sm:w-[3.375rem] {isThumbDragging
						? 'h-[0.75rem] w-[3.75rem]'
						: ''}"
					style="left: {progressRatio * 100}%;"
				></div>
			</div>

			<span class="discography-slider-total font-darker-grotesque text-[0.6875rem] font-medium tabular-nums tracking-[0.12em] text-white/50">
				{String(records.length).padStart(2, '0')}
			</span>
		</div>
	</div>
</section>

<style>
	.record-unit {
		position: absolute;
		left: 50%;
		top: 50%;
		width: var(--cover-s);
		height: var(--cover-s);
		margin-left: calc(var(--cover-s) * -0.5);
		margin-top: calc(var(--cover-s) * -0.5);
		transform-style: preserve-3d;
		will-change: transform;
	}

	.record-front {
		backface-visibility: hidden;
		-webkit-box-reflect: below 0.5rem linear-gradient(transparent 78%, rgba(0, 0, 0, 0.2));
	}

	.record-spine {
		backface-visibility: hidden;
		box-shadow:
			inset 0.0625rem 0 0 rgba(255, 255, 255, 0.14),
			inset -0.0625rem 0 0 rgba(0, 0, 0, 0.65),
			0 1.375rem 2.75rem -1.125rem rgba(0, 0, 0, 0.9);
		transition:
			border-color 0.22s ease,
			background-color 0.22s ease;
	}

	.spine-title {
		writing-mode: vertical-rl;
		transform: rotate(180deg);
		white-space: nowrap;
		text-overflow: ellipsis;
		overflow: hidden;
		max-height: 76%;
	}
</style>
