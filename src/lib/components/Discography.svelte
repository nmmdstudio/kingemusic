<script lang="ts">
	import { fade } from 'svelte/transition';

	type Track = {
		title: string;
		duration: string;
		image: string;
	};

	// Tracklist rows for the side panel.
	const tracks: Track[] = [
		{ title: 'Dil Ki Aag', duration: '3:45', image: '/images/albumart-temp.png' },
		{ title: 'Dil Ki Aag', duration: '3:45', image: '/images/albumart-temp.png' },
		{ title: 'Sukoon', duration: '3:01', image: '/images/albumart-temp.png' },
		{ title: 'Sukoon', duration: '3:01', image: '/images/albumart-temp.png' },
		{ title: 'RAJA BETA', duration: '2:32', image: '/images/albumart-temp.png' },
		{ title: 'RAJA BETA', duration: '2:32', image: '/images/albumart-temp.png' },
		{ title: 'Wish The Best', duration: '3:03', image: '/images/albumart-temp.png' },
		{ title: 'Wish The Best', duration: '3:03', image: '/images/albumart-temp.png' },
		{ title: 'Remember', duration: '2:28', image: '/images/albumart-temp.png' }
	];

	type Cover = {
		title: string;
		image: string;
	};

	// Cover flow: ten slots cycling the two released artworks.
	const covers: Cover[] = [
		{ title: 'Dil Ki Aag', image: '/images/albumart-temp.png' },
		{ title: 'Sukoon', image: '/images/cover-wishthebest.webp' },
		{ title: 'RAJA BETA', image: '/images/albumart-temp.png' },
		{ title: 'Wish The Best', image: '/images/cover-wishthebest.webp' },
		{ title: 'Remember', image: '/images/albumart-temp.png' },
		{ title: 'Dil Ki Aag', image: '/images/cover-wishthebest.webp' },
		{ title: 'Sukoon', image: '/images/albumart-temp.png' },
		{ title: 'RAJA BETA', image: '/images/cover-wishthebest.webp' },
		{ title: 'Wish The Best', image: '/images/albumart-temp.png' },
		{ title: 'Remember', image: '/images/cover-wishthebest.webp' }
	];

	// Flow geometry, in px around the focused 600px cover.
	const SIDE_OFFSET = 240;
	const SIDE_STEP = 95;
	const SIDE_SCALE = 0.55;
	const SCALE_STEP = 0.06;
	const TILT = 38;

	let focused = $state(0);

	function focus(index: number): void {
		focused = Math.max(0, Math.min(covers.length - 1, index));
	}

	// Per-cover style: distance from focus drives x offset, tilt, scale, dim
	// and stacking — so gliding between covers is one smooth transition.
	function coverStyle(d: number): string {
		const abs = Math.abs(d);
		const side = Math.sign(d);
		const scale = d === 0 ? 1 : Math.max(0.3, SIDE_SCALE - (abs - 1) * SCALE_STEP);
		const x = side * (SIDE_OFFSET + (abs - 1) * SIDE_STEP);
		const tilt = side * TILT;
		const opacity = Math.max(0, 1 - abs * 0.22);
		const brightness = d === 0 ? 1 : Math.max(0.4, 0.78 - (abs - 1) * 0.12);
		const zIndex = 50 - abs;
		const pointerEvents = abs > 2 ? 'none' : 'auto';
		return `transform: translateX(${x}px) rotateY(${tilt}deg) scale(${scale}); opacity: ${opacity}; filter: brightness(${brightness}); z-index: ${zIndex}; pointer-events: ${pointerEvents};`;
	}

	function onKeydown(event: KeyboardEvent): void {
		if (event.key === 'ArrowLeft') focus(focused - 1);
		if (event.key === 'ArrowRight') focus(focused + 1);
	}
</script>

<svelte:window onkeydown={onKeydown} />

<!-- Discography: 3D cover flow. The focused album fronts the stage at 600px
     while the rest angle away to the sides — shrinking, dimming and stacking
     with distance, per the design. Click artwork, the chevrons or use
     ← / → to glide between covers. -->
<section
	class="section-discography relative h-screen w-full overflow-hidden border-t border-[#b8b8b8]"
>
	<!-- Rotated serif section label -->
	<div
		class="discography-label reveal-fade absolute left-[2.7%] top-1/2 z-30 flex h-[300px] w-[86px] -translate-y-1/2 items-center justify-center rounded-[7px] border border-[#c8c8c8]"
		style="--rd: 40ms;"
	>
		<div
			class="-rotate-90 whitespace-nowrap font-serif-display text-[30px] font-bold uppercase tracking-[0.03em] text-white"
		>
			DISCOGRAPHY
		</div>
	</div>

	<!-- Cover flow stage -->
	<div
		class="discography-stage reveal absolute inset-y-0 left-[8%] w-[58%]"
		style="perspective: 1600px; --rd: 60ms;"
	>
		{#each covers as cover, index (index)}
			<button
				type="button"
				class="discography-cover discography-cover-{index + 1} cursor-pointer border-0 bg-transparent p-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/50"
				style={coverStyle(index - focused)}
				onclick={() => focus(index)}
				aria-label="Focus {cover.title}"
			>
				<img
					class="discography-art h-full w-full rounded-[10px] border border-[#c8c8c8] object-cover"
					src={cover.image}
					alt="{cover.title} album artwork"
					draggable="false"
				/>
			</button>
		{/each}

		<!-- Focused title + hint -->
		{#key covers[focused].title}
			<div
				class="absolute bottom-[5%] left-1/2 z-[60] w-full -translate-x-1/2 text-center"
				in:fade={{ duration: 240 }}
			>
				<p class="font-serif-display text-[30px] font-bold uppercase tracking-[0.04em] text-white">
					{covers[focused].title}
				</p>
				<p class="mt-[6px] font-poppins text-[10px] font-bold uppercase tracking-[0.28em] text-[#808080]">
					click artwork · ← → to browse
				</p>
			</div>
		{/key}
	</div>

	<!-- Prev / next chevrons -->
	<button
		type="button"
		class="discography-arrow discography-arrow-prev reveal-fade absolute left-[7.4%] top-1/2 z-[60] -translate-y-1/2 font-serif-display text-[56px] leading-none text-white/30 transition-colors duration-300 hover:text-white {focused === 0
			? 'pointer-events-none opacity-0'
			: ''}"
		style="--rd: 160ms;"
		onclick={() => focus(focused - 1)}
		aria-label="Previous album"
	>
		‹
	</button>
	<button
		type="button"
		class="discography-arrow discography-arrow-next reveal-fade absolute right-[24%] top-1/2 z-[60] -translate-y-1/2 font-serif-display text-[56px] leading-none text-white/30 transition-colors duration-300 hover:text-white {focused === covers.length - 1
			? 'pointer-events-none opacity-0'
			: ''}"
		style="--rd: 200ms;"
		onclick={() => focus(focused + 1)}
		aria-label="Next album"
	>
		›
	</button>

	<!-- Tracklist panel -->
	<div
		class="discography-tracklist reveal-fade absolute right-[3.6%] top-1/2 w-[300px] -translate-y-1/2 rounded-[7px] border border-[#c8c8c8] bg-white/[0.02] p-5"
		style="--rd: 260ms;"
	>
		<p class="font-poppins text-[10px] font-bold uppercase tracking-[0.26em] text-[#808080]">
			New release
		</p>
		<h2 class="mt-[6px] font-serif-display text-[21px] font-bold uppercase tracking-[0.03em] text-white">
			Tracklist
		</h2>
		<ul class="mt-[14px]">
			{#each tracks as track, index (index)}
				<li
					class="flex items-center gap-[12px] border-t border-[#c8c8c8]/15 py-[9px] transition-colors duration-300 hover:bg-white/[0.04]"
				>
					<img
						class="h-9 w-9 shrink-0 rounded-[4px] border border-[#c8c8c8]/40 object-cover"
						src={track.image}
						alt={track.title}
					/>
					<span class="truncate font-darker-grotesque text-[19px] lowercase leading-[1.1] text-white/90">
						{track.title}
					</span>
					<span class="ml-auto font-poppins text-[11px] font-medium tabular-nums text-[#808080]">
						{track.duration}
					</span>
				</li>
			{/each}
		</ul>
	</div>
</section>

<style>
	.discography-cover {
		position: absolute;
		left: 50%;
		top: 50%;
		width: 600px;
		height: 600px;
		margin: -300px 0 0 -300px;
		transition:
			transform 0.8s cubic-bezier(0.22, 1, 0.36, 1),
			opacity 0.6s ease,
			filter 0.6s ease;
	}

	/* Glossy floor reflection under every cover (Chromium/Safari; other
	   browsers simply skip it). */
	.discography-art {
		-webkit-box-reflect: below 10px linear-gradient(transparent 68%, rgba(0, 0, 0, 0.22));
	}

	@media (prefers-reduced-motion: reduce) {
		.discography-cover {
			transition-duration: 0.15s;
		}
	}
</style>
