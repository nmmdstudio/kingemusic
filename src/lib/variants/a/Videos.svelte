<script lang="ts">
	import { base } from '$app/paths';
	import { links, videos, type Video } from '$lib/data/site';
	import { player } from '$lib/player.svelte';

	// One draggable row of mixed modules: a wide frame, then a stacked pair,
	// repeating. Nothing is requested from YouTube until a tile is opened.
	type Module = { kind: 'wide' | 'pair'; items: Video[] };
	const modules: Module[] = [];
	for (let i = 0; i < videos.length; ) {
		modules.push({ kind: 'wide', items: videos.slice(i, i + 1) });
		i += 1;
		if (i < videos.length) {
			modules.push({ kind: 'pair', items: videos.slice(i, i + 2) });
			i += 2;
		}
	}

	let rowEl: HTMLElement;
	let dialogEl: HTMLDialogElement;
	let playing = $state<Video | null>(null);

	// Mouse drag for the row (touch and trackpads scroll it natively).
	let dragging = $state(false);
	let moved = false;
	let startX = 0;
	let startLeft = 0;

	function onPointerDown(e: PointerEvent) {
		if (e.pointerType !== 'mouse' || e.button !== 0) return;
		dragging = true;
		moved = false;
		startX = e.clientX;
		startLeft = rowEl.scrollLeft;
	}

	function onPointerMove(e: PointerEvent) {
		if (!dragging) return;
		const dx = e.clientX - startX;
		if (Math.abs(dx) > 6) moved = true;
		rowEl.scrollLeft = startLeft - dx;
	}

	function onPointerUp() {
		dragging = false;
	}

	function open(video: Video) {
		if (moved) {
			moved = false;
			return;
		}
		player.pause();
		playing = video;
		dialogEl.showModal();
	}

	function close() {
		dialogEl.close();
	}
</script>

<svelte:window onpointermove={onPointerMove} onpointerup={onPointerUp} />

<section id="videos" class="videos" aria-labelledby="videos-heading">
	<div class="head">
		<h2 id="videos-heading" data-rise>On screen, on stage</h2>
		<p class="count" data-rise style="--i: 1">
			{videos.length} videos ·
			<a class="text-link" href={links.youtube} target="_blank" rel="noopener noreferrer"
				>All of them on YouTube</a
			>
		</p>
	</div>

	<div
		bind:this={rowEl}
		class="row"
		class:is-dragging={dragging}
		role="group"
		aria-label="Videos"
		onpointerdown={onPointerDown}
		data-rise
		style="--i: 2"
	>
		{#each modules as module, m (m)}
			<div class="module {module.kind}">
				{#each module.items as video (video.id)}
					<button type="button" class="tile" onclick={() => open(video)}>
						<span class="shot">
							<img
								src="{base}/images/videos/{video.id}.webp"
								alt=""
								width="1280"
								height="720"
								loading="lazy"
								draggable="false"
							/>
							<span class="go" aria-hidden="true">
								<svg viewBox="0 0 12 12" width="14" height="14" fill="currentColor">
									<path d="M3 1.5v9L10.5 6 3 1.5Z" />
								</svg>
							</span>
						</span>
						<span class="label">
							<span class="label-title">{video.title}</span>
							<span class="label-note">{video.note}</span>
						</span>
						<span class="visually-hidden">Play video</span>
					</button>
				{/each}
			</div>
		{/each}
	</div>
</section>

<dialog
	bind:this={dialogEl}
	class="theatre"
	aria-label={playing ? playing.title : 'Video'}
	onclose={() => (playing = null)}
	onclick={(e) => e.target === dialogEl && close()}
>
	<div class="theatre-inner">
		<div class="theatre-bar">
			<p>{playing?.title ?? ''}</p>
			<button type="button" class="btn theatre-close" onclick={close}>Close</button>
		</div>
		<div class="theatre-frame">
			{#if playing}
				<iframe
					src="https://www.youtube-nocookie.com/embed/{playing.id}?autoplay=1&rel=0&playsinline=1"
					title={playing.title}
					allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
					allowfullscreen
				></iframe>
			{/if}
		</div>
		{#if playing}
			<p class="theatre-note">
				Not loading?
				<a
					class="text-link"
					href="https://www.youtube.com/watch?v={playing.id}"
					target="_blank"
					rel="noopener noreferrer">Watch it on YouTube</a
				>
			</p>
		{/if}
	</div>
</dialog>

<style>
	.videos {
		padding-block: var(--section-gap);
		background-color: var(--surface);
		overflow: hidden;
	}

	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 1rem var(--gutter);
		padding-inline: var(--margin);
	}

	h2 {
		font-size: var(--step-head);
	}

	.count {
		font-size: var(--step-body);
	}

	.row {
		--row-h: clamp(22rem, 62svh, 36rem);
		--label-h: 4rem;
		display: flex;
		gap: 0.75rem;
		margin-top: 3rem;
		padding-inline: var(--margin);
		overflow-x: auto;
		overscroll-behavior-x: contain;
		scroll-snap-type: x proximity;
		scroll-padding-inline: var(--margin);
		scrollbar-width: none;
		cursor: grab;
	}

	.row::-webkit-scrollbar {
		display: none;
	}

	.row.is-dragging {
		cursor: grabbing;
		scroll-snap-type: none;
		user-select: none;
	}

	.module {
		display: flex;
		flex: none;
		flex-direction: column;
		gap: 0.75rem;
		height: var(--row-h);
		scroll-snap-align: start;
	}

	.module.wide {
		width: calc((var(--row-h) - var(--label-h)) * 16 / 9);
		max-width: 86vw;
	}

	.module.pair {
		width: calc(((var(--row-h) - 0.75rem) / 2 - var(--label-h)) * 16 / 9);
		max-width: 70vw;
	}

	.tile {
		position: relative;
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
		padding: 0;
		border: 0;
		border-radius: 0;
		background-color: var(--bg);
		color: var(--ink);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}

	.row.is-dragging .tile {
		cursor: grabbing;
	}

	.shot {
		position: relative;
		display: block;
		flex: 1;
		min-height: 0;
		overflow: hidden;
	}

	.shot img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		transition: transform 0.6s var(--ease-out);
		user-select: none;
	}

	.tile:hover .shot img,
	.tile:focus-visible .shot img {
		transform: scale(1.04);
	}

	.go {
		position: absolute;
		left: 0;
		bottom: 0;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 3rem;
		height: 3rem;
		background-color: var(--accent);
		color: var(--accent-ink);
		transition: transform 0.3s var(--ease-out);
		transform-origin: left bottom;
	}

	.tile:hover .go,
	.tile:focus-visible .go {
		transform: scale(1.15);
	}

	.label {
		display: flex;
		flex: none;
		flex-direction: column;
		justify-content: center;
		height: var(--label-h);
		padding-inline: 0.875rem;
	}

	.label-title {
		overflow: hidden;
		font-size: var(--step-body);
		font-weight: 500;
		line-height: 1.25;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.label-note {
		color: var(--muted);
		font-size: var(--step-small);
		line-height: 1.4;
	}

	.theatre {
		width: min(100vw, 72rem);
		max-width: none;
		max-height: none;
		margin: auto;
		padding: 0;
		border: 0;
		background-color: var(--bg);
		color: var(--ink);
	}

	.theatre::backdrop {
		background-color: rgb(0 0 0 / 0.86);
	}

	.theatre-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding-left: 1rem;
		font-weight: 500;
	}

	.theatre-close {
		min-height: 3rem;
		--btn-bg: var(--paper);
		--btn-ink: var(--paper-ink);
	}

	.theatre-frame {
		aspect-ratio: 16 / 9;
		background-color: #000;
	}

	.theatre-frame iframe {
		display: block;
		width: 100%;
		height: 100%;
		border: 0;
	}

	.theatre-note {
		padding: 0.75rem 1rem;
		color: var(--muted);
		font-size: var(--step-small);
	}

	.theatre-note a {
		color: var(--ink);
	}

	@media (max-width: 51.99rem) {
		.row {
			--row-h: clamp(24rem, 62svh, 32rem);
			gap: 0.5rem;
		}

		.module {
			gap: 0.5rem;
		}

		.module.wide {
			width: 86vw;
			height: auto;
			align-self: center;
			aspect-ratio: auto;
		}

		.module.wide .shot {
			flex: none;
			aspect-ratio: 16 / 9;
		}

		.module.pair {
			width: min(70vw, ((var(--row-h) - 0.5rem) / 2 - var(--label-h)) * 16 / 9);
		}
	}
</style>
