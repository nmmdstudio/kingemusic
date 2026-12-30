<script lang="ts">
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import { catalog, heroRun, trackBySlug, type Track } from '$lib/data/site';
	import { player } from '$lib/player.svelte';

	// The pinned poster: the name holds its place while the covers of the
	// singles pass through one frame beneath it. Plain sticky positioning;
	// each cover is drawn over the last one exactly as far as you have
	// scrolled, then rests before the next one starts.
	let {
		index = $bindable(0),
		pinned = $bindable(true)
	}: { index?: number; pinned?: boolean } = $props();

	const run = heroRun
		.map((item) => ({ ...item, track: trackBySlug(item.slug) }))
		.filter((item): item is typeof item & { track: Track } => Boolean(item.track));

	const first = catalog[catalog.length - 1];
	const current = $derived(run[Math.min(index, run.length - 1)]);
	const isPlaying = $derived(player.isPlaying(current.track));

	let wrapEl: HTMLElement;
	const coverEls: HTMLImageElement[] = $state([]);

	onMount(() => {
		let raf = 0;
		const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		const clamp = (v: number) => Math.max(0, Math.min(1, v));
		const measure = () => {
			raf = 0;
			const rect = wrapEl.getBoundingClientRect();
			const travel = Math.max(1, rect.height - window.innerHeight);
			// one unit of `at` per cover: it wipes in over the middle half, then holds
			const at = clamp(-rect.top / travel) * (run.length - 1);
			index = Math.min(run.length - 1, Math.floor(at + 0.45));
			coverEls.forEach((el, i) => {
				const shown = i === 0 ? 1 : calm ? Number(i <= index) : clamp((at - (i - 1) - 0.3) / 0.5);
				el.style.setProperty('--shown', shown.toFixed(4));
			});
			pinned = rect.bottom > 72;
		};
		const onScroll = () => {
			if (!raf) raf = requestAnimationFrame(measure);
		};
		measure();
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onScroll);
		return () => {
			cancelAnimationFrame(raf);
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onScroll);
		};
	});
</script>

<section
	bind:this={wrapEl}
	id="top"
	class="hero"
	style="--n: {run.length}; --ground: {current.ground}; --ink: {current.ink};"
>
	<div class="stage">
		<h1 class="title">King E</h1>

		<div class="frame">
			{#each run as item, i (item.slug)}
				<img
					bind:this={coverEls[i]}
					class="cover"
					style="--shown: {i === 0 ? 1 : 0}"
					src="{base}{item.track.cover}-900.webp"
					alt={i === index ? `Cover of ${item.track.title}` : ''}
					width="900"
					height="900"
					loading={i < 2 ? 'eager' : 'lazy'}
					fetchpriority={i === 0 ? 'high' : 'auto'}
					draggable="false"
				/>
			{/each}
		</div>

		<p class="caption" aria-live="polite">
			{current.track.title}{current.track.feat ? `, with ${current.track.feat}` : ''} · {current.track
				.year}
		</p>

		<p class="lede">
			Rapper from Bengaluru. {catalog.length} singles since {first.year}, each released one at a time.
		</p>

		<button class="btn play" type="button" onclick={() => player.toggle(current.track)}>
			<svg viewBox="0 0 12 12" width="12" height="12" fill="currentColor" aria-hidden="true">
				{#if isPlaying}
					<rect x="2" y="1.5" width="3" height="9" /><rect x="7" y="1.5" width="3" height="9" />
				{:else}
					<path d="M3 1.5v9L10.5 6 3 1.5Z" />
				{/if}
			</svg>
			<span>{isPlaying ? 'Pause' : 'Play'} {current.track.title}</span>
		</button>
	</div>
</section>

<style>
	.hero {
		position: relative;
		height: calc(100svh + (var(--n) - 1) * 32svh);
		background-color: var(--ground);
		color: var(--ink);
		transition:
			background-color 0.45s ease,
			color 0.45s ease;
	}

	.stage {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
	}

	.title {
		position: absolute;
		inset: calc(var(--header-h) + 1svh) 0 auto 0;
		z-index: 2;
		font-size: var(--step-display);
		line-height: 1;
		text-align: center;
		white-space: nowrap;
		pointer-events: none;
	}

	.frame {
		position: absolute;
		left: 50%;
		bottom: calc(4.5rem + var(--player-h));
		z-index: 1;
		width: min(37vw, 56svh);
		aspect-ratio: 1;
		background-color: color-mix(in srgb, var(--ink) 12%, var(--ground));
		transform: translateX(-50%);
		transition: bottom 0.4s var(--ease-out);
	}

	.cover {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		/* --shown runs from 0 to 1 with the scroll: the cover rises into the frame */
		clip-path: inset(calc((1 - var(--shown, 0)) * 100%) 0 0 0);
		user-select: none;
	}

	.caption {
		position: absolute;
		left: 50%;
		bottom: calc(1.75rem + var(--player-h));
		z-index: 2;
		width: min(37vw, 56svh);
		font-size: var(--step-small);
		font-weight: 500;
		transform: translateX(-50%);
		transition: bottom 0.4s var(--ease-out);
	}

	.lede {
		position: absolute;
		left: var(--margin);
		bottom: calc(1.75rem + var(--player-h));
		z-index: 2;
		max-width: 26ch;
		font-size: var(--step-body);
		font-weight: 500;
		line-height: 1.35;
		transition: bottom 0.4s var(--ease-out);
	}

	.play {
		position: absolute;
		right: var(--margin);
		bottom: calc(1.75rem + var(--player-h));
		z-index: 3;
		--btn-bg: var(--ink);
		--btn-ink: var(--ground);
		transition:
			bottom 0.4s var(--ease-out),
			transform 0.25s var(--ease-out),
			background-color 0.45s ease,
			color 0.45s ease;
	}

	.play span {
		max-width: 14rem;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	/* Phone: its own composition. Title pinned at the top, cover full width,
	   sentence under the cover, the action in the bottom-right corner. */
	@media (max-width: 51.99rem) {
		.stage {
			--title-size: min(36vw, 24svh);
			--cover-top: calc(var(--header-h) + var(--title-size) * 0.68);
			/* whatever height is left once the name, the words and the button have theirs */
			--cover-size: min(
				100vw - 2 * var(--margin),
				100svh - var(--cover-top) - 12.25rem - var(--player-h)
			);
			--cover-left: calc(50% - var(--cover-size) / 2);
		}

		.title {
			top: var(--header-h);
			font-size: var(--title-size);
		}

		.frame {
			top: var(--cover-top);
			bottom: auto;
			width: var(--cover-size);
		}

		.caption {
			top: calc(var(--cover-top) + var(--cover-size) + 0.625rem);
			bottom: auto;
			left: var(--cover-left);
			width: auto;
			transform: none;
		}

		.lede {
			top: calc(var(--cover-top) + var(--cover-size) + 2.75rem);
			bottom: auto;
			left: var(--cover-left);
			right: var(--margin);
			max-width: 24ch;
			font-size: var(--step-lead);
			line-height: 1.25;
		}

		.play {
			right: var(--margin);
			bottom: calc(1rem + var(--player-h));
		}
	}

</style>
