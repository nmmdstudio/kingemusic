<script lang="ts">
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import { catalog, formatDate, links, type Track } from '$lib/data/site';
	import { player } from '$lib/player.svelte';

	// Every single, newest first. The cover on the left (a band at the top on a
	// phone) is the frame again: it holds while the row in play changes it.
	const years = [...new Set(catalog.map((t) => t.year))];
	const byYear = years.map((year) => ({ year, tracks: catalog.filter((t) => t.year === year) }));
	const guests = [...new Set(catalog.flatMap((t) => (t.feat ? t.feat.split(/\s*&\s*|,\s*/) : [])))];
	const firstYear = catalog[catalog.length - 1].year;
	const lastYear = catalog[0].year;

	let active = $state<Track>(catalog[0]);
	let hovering = false;
	let listEl: HTMLElement;

	// The song in play always owns the frame.
	$effect(() => {
		if (player.current) active = player.current;
	});

	const guestLine =
		guests.length > 1
			? `${guests.slice(0, -1).join(', ')} and ${guests[guests.length - 1]}`
			: (guests[0] ?? '');

	onMount(() => {
		let raf = 0;
		const pick = () => {
			raf = 0;
			if (hovering || player.playing) return;
			const rect = listEl.getBoundingClientRect();
			if (rect.bottom < 0 || rect.top > window.innerHeight) return;
			const mid = window.innerHeight * 0.55;
			let best: Track | null = null;
			let bestDist = Infinity;
			for (const row of listEl.querySelectorAll<HTMLElement>('[data-slug]')) {
				const r = row.getBoundingClientRect();
				const dist = Math.abs(r.top + r.height / 2 - mid);
				if (dist < bestDist) {
					bestDist = dist;
					best = catalog.find((t) => t.slug === row.dataset.slug) ?? null;
				}
			}
			if (best) active = best;
		};
		const onScroll = () => {
			if (!raf) raf = requestAnimationFrame(pick);
		};
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => {
			cancelAnimationFrame(raf);
			window.removeEventListener('scroll', onScroll);
		};
	});
</script>

<section id="music" class="singles" aria-labelledby="music-heading">
	<div class="frame-col">
		<div class="frame">
			{#key active.slug}
				<img
					class="cover"
					src="{base}{active.cover}-900.webp"
					alt="Cover of {active.title}"
					width="900"
					height="900"
					style="background-image: url('{base}{active.cover}-320.webp');"
					draggable="false"
				/>
			{/key}
		</div>
		<div class="now">
			<p class="now-title">{active.title}{active.feat ? `, with ${active.feat}` : ''}</p>
			<p class="now-meta">
				Released {formatDate(active.released)} ·
				<a class="text-link" href={active.appleMusic} target="_blank" rel="noopener noreferrer"
					>Apple Music</a
				>
			</p>
		</div>
	</div>

	<div class="list-col">
		<h2 id="music-heading" data-rise>Every single, so far</h2>
		<p class="intro" data-rise style="--i: 1">
			{catalog.length} songs between {firstYear} and {lastYear}, with {guestLine} along the way. Pick
			one to hear 30 seconds of it.
		</p>

		<div
			bind:this={listEl}
			class="groups"
			role="group"
			aria-label="Singles"
			onpointerenter={() => (hovering = true)}
			onpointerleave={() => (hovering = false)}
		>
			{#each byYear as group (group.year)}
				<div class="group" data-rise>
					<h3>{group.year}</h3>
					<ul>
						{#each group.tracks as track (track.slug)}
							{@const playing = player.isPlaying(track)}
							<li>
								<button
									type="button"
									class="row"
									class:is-active={active.slug === track.slug}
									class:is-playing={playing}
									data-slug={track.slug}
									aria-pressed={playing}
									onclick={() => player.toggle(track)}
									onpointerenter={(e) => e.pointerType === 'mouse' && (active = track)}
									onfocus={() => (active = track)}
								>
									<img
										class="thumb"
										src="{base}{track.cover}-320.webp"
										alt=""
										width="48"
										height="48"
										loading="lazy"
										draggable="false"
									/>
									<span class="name">
										{track.title}
										{#if track.feat}<span class="feat">with {track.feat}</span>{/if}
									</span>
									<span class="state" aria-hidden="true">
										{#if playing}
											<span class="bars"><i></i><i></i><i></i></span>
										{:else}
											<svg viewBox="0 0 12 12" width="12" height="12" fill="currentColor">
												<path d="M3 1.5v9L10.5 6 3 1.5Z" />
											</svg>
										{/if}
									</span>
									<span class="time">{track.duration}</span>
									<span class="visually-hidden">{playing ? ', playing. Pause' : ', play preview'}</span>
								</button>
							</li>
						{/each}
					</ul>
				</div>
			{/each}
		</div>

		<p class="outro" data-rise>
			Full songs are on
			<a class="text-link" href={links.spotify} target="_blank" rel="noopener noreferrer">Spotify</a>
			and
			<a class="text-link" href={links.appleMusic} target="_blank" rel="noopener noreferrer"
				>Apple Music</a
			>.
		</p>
	</div>
</section>

<style>
	.singles {
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		column-gap: var(--gutter);
		padding: var(--section-gap) var(--margin);
	}

	.frame-col {
		grid-column: 1 / span 5;
		position: sticky;
		top: calc(var(--header-h) + 4svh);
		align-self: start;
	}

	.frame {
		position: relative;
		width: min(100%, 72svh - var(--header-h));
		aspect-ratio: 1;
		background-color: var(--surface);
		overflow: hidden;
	}

	.cover {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		background-size: cover;
		animation: cover-in 0.45s var(--ease-out);
	}

	@keyframes cover-in {
		from {
			opacity: 0;
			transform: scale(1.04);
		}
	}

	.now {
		margin-top: 1rem;
	}

	.now-title {
		font-size: var(--step-lead);
		font-weight: 500;
		line-height: 1.2;
	}

	.now-meta {
		margin-top: 0.25rem;
		color: var(--muted);
		font-size: var(--step-small);
	}

	.now-meta a {
		color: var(--ink);
	}

	.list-col {
		grid-column: 7 / span 6;
		min-width: 0;
	}

	h2 {
		font-size: var(--step-head);
	}

	.intro {
		max-width: 44ch;
		margin-top: 1.5rem;
		font-size: var(--step-lead);
		line-height: 1.35;
	}

	.groups {
		margin-top: 3.5rem;
	}

	.group + .group {
		margin-top: 2.75rem;
	}

	h3 {
		margin-bottom: 0.5rem;
		color: var(--muted);
		font-size: var(--step-lead);
		font-weight: 500;
		letter-spacing: -0.01em;
		line-height: 1.2;
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.row {
		position: relative;
		display: grid;
		grid-template-columns: 3rem minmax(0, 1fr) 1.5rem 3.25rem;
		align-items: center;
		column-gap: 1rem;
		width: 100%;
		min-height: 3.75rem;
		padding: 0.375rem 0.75rem 0.375rem 0.375rem;
		border: 0;
		border-radius: 0;
		background-color: transparent;
		color: var(--muted);
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition:
			background-color 0.2s ease,
			color 0.2s ease;
	}

	.row.is-active {
		background-color: var(--surface);
		color: var(--ink);
	}

	.row.is-playing {
		background-color: var(--paper);
		color: var(--paper-ink);
	}

	.thumb {
		width: 3rem;
		height: 3rem;
		object-fit: cover;
		background-color: var(--surface);
	}

	.name {
		min-width: 0;
		font-size: var(--step-lead);
		font-weight: 500;
		line-height: 1.2;
	}

	.feat {
		display: block;
		font-size: var(--step-small);
		font-weight: 400;
		line-height: 1.4;
	}

	.state {
		display: inline-flex;
		justify-content: center;
		opacity: 0;
		transition: opacity 0.2s ease;
	}

	.row.is-active .state,
	.row.is-playing .state,
	.row:focus-visible .state {
		opacity: 1;
	}

	.time {
		font-size: var(--step-body);
		font-variant-numeric: tabular-nums;
		text-align: right;
	}

	.bars {
		display: inline-flex;
		align-items: flex-end;
		gap: 0.125rem;
		height: 0.875rem;
	}

	.bars i {
		width: 0.1875rem;
		height: 100%;
		background-color: currentColor;
		transform-origin: bottom;
		animation: bar 0.9s ease-in-out infinite alternate;
	}

	.bars i:nth-child(2) {
		animation-delay: -0.35s;
	}

	.bars i:nth-child(3) {
		animation-delay: -0.6s;
	}

	@keyframes bar {
		from {
			transform: scaleY(0.25);
		}
		to {
			transform: scaleY(1);
		}
	}

	.outro {
		margin-top: 3rem;
		font-size: var(--step-lead);
	}

	/* Phone and tablet: the cover is a band held under the bar while the
	   list scrolls beneath it. */
	@media (max-width: 51.99rem) {
		.singles {
			display: flex;
			flex-direction: column;
			padding-top: calc(var(--section-gap) * 0.75);
		}

		.groups,
		.outro {
			order: 3;
		}

		.list-col {
			display: contents;
		}

		.frame-col {
			order: 2;
			position: sticky;
			top: var(--header-h);
			z-index: 5;
			display: grid;
			grid-template-columns: 6.5rem minmax(0, 1fr);
			align-items: center;
			gap: 1rem;
			margin: 2rem calc(var(--margin) * -1) 0;
			padding: 0.75rem var(--margin);
			background-color: var(--bg);
		}

		.frame {
			width: 6.5rem;
		}

		.now {
			margin-top: 0;
		}

		.groups {
			margin-top: 1.5rem;
		}

		.row {
			grid-template-columns: 3rem minmax(0, 1fr) 1.25rem 2.75rem;
			column-gap: 0.75rem;
			margin-inline: -0.375rem;
			width: calc(100% + 0.75rem);
		}
	}
</style>
