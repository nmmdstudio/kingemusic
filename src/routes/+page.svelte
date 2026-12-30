<script lang="ts">
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import { variants } from '$lib/variants';
	import { catalog, copy, videos } from '$lib/data/site';
	import { pageTheme } from '$lib/page-theme';
	import Grain from '$lib/Grain.svelte';

	const fresh = variants.filter((v) => v.id !== 'original');
	const original = variants[0];

	onMount(() => pageTheme('#0a0a0b'));
</script>

<svelte:head>
	<link
		href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..800&display=swap"
		rel="stylesheet"
	/>
</svelte:head>

{#snippet card(v: (typeof variants)[number], eager: boolean)}
	<a class="card" href="{base}/{v.path}/" data-sveltekit-reload>
		<span class="shot">
			<!-- the same picture, out of focus, as the light it throws on the wall -->
			<img class="halo" src="{base}/images/variants/{v.id}.jpg" alt="" loading="lazy" aria-hidden="true" />
			<img
				src="{base}/images/variants/{v.id}.jpg"
				alt="Screenshot of {v.name}"
				width="1200"
				height="750"
				loading={eager ? 'eager' : 'lazy'}
			/>
		</span>
		<span class="meta">
			<span class="letter">{v.id === 'original' ? 'main' : v.letter}</span>
			<span class="text">
				<span class="name">
					{v.name}
					<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"
						><path d="M4 12 12 4M5.5 4H12v6.5" fill="none" stroke="currentColor" stroke-width="1.75" /></svg
					>
				</span>
				<span class="line">{v.line}</span>
				<span class="try"><b>Try</b> {v.tryIt}</span>
			</span>
		</span>
	</a>
{/snippet}

<!-- The index: every direction for the site side by side, the original from
     main included. Each one is a complete site with the same real content. -->
<div class="index">
	<header class="bar">
		<a class="who" href="{base}/">
			<img src="{base}/images/logo.png" alt="" width="28" height="28" />
			King E
		</a>
		<p>{variants.length} directions, one to choose</p>
	</header>

	<main>
		<div class="intro">
			<h1>King E, eight ways.</h1>
			<p class="how">
				Every site here carries the same things: all {catalog.length} singles, {videos.length} videos,
				his story and how to book him. What changes is the idea. Open one, use the tab on the right
				edge to move between them, and tell us which letter sounds like him.
			</p>
		</div>

		<ul class="grid">
			{#each fresh as v, i (v.id)}
				<li>{@render card(v, i < 3)}</li>
			{/each}
		</ul>

		<section class="baseline" aria-labelledby="baseline-heading">
			<h2 id="baseline-heading">And where it started</h2>
			{@render card(original, false)}
		</section>
	</main>

	<footer>
		<p>Designed and built by {copy.studio} for King E and {copy.label}.</p>
		<p>The singles play as 30-second previews in every direction.</p>
	</footer>
</div>

<Grain />

<style>
	.index {
		--ground: #0a0a0b;
		--ink: #f1efea;
		--soft: #a9a59d;
		--accent: #ffd21f;
		--pad: clamp(1rem, 4vw, 3.5rem);
		min-height: 100svh;
		background-color: var(--ground);
		color: var(--ink);
		color-scheme: dark;
		font-family: 'Bricolage Grotesque', ui-sans-serif, system-ui, 'Helvetica Neue', Arial, sans-serif;
		font-size: 1.0625rem;
		line-height: 1.5;
	}

	.index :global(::selection) {
		background-color: var(--accent);
		color: #111;
	}

	p,
	h1,
	h2,
	ul {
		margin: 0;
	}

	a {
		color: inherit;
		text-decoration: none;
	}

	/* The bar stays put, and what scrolls under it goes out of focus. */
	.bar {
		position: sticky;
		top: 0;
		z-index: 5;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.875rem var(--pad);
		padding-right: max(var(--pad), 2.75rem);
		background-color: rgb(10 10 11 / 0.62);
		backdrop-filter: blur(1.25rem) saturate(1.4);
		-webkit-backdrop-filter: blur(1.25rem) saturate(1.4);
		color: var(--soft);
	}

	.who {
		display: flex;
		align-items: center;
		gap: 0.625rem;
		color: var(--ink);
		font-size: 1.125rem;
		font-weight: 700;
		letter-spacing: -0.01em;
	}

	.who img {
		display: block;
	}

	main {
		padding: 0 var(--pad);
	}

	.intro {
		padding: clamp(3rem, 8vw, 7rem) 0 clamp(2.5rem, 6vw, 5rem);
	}

	h1 {
		font-size: clamp(3.25rem, 9.6vw, 10.5rem);
		font-weight: 800;
		font-stretch: 85%;
		letter-spacing: -0.045em;
		line-height: 0.88;
		text-wrap: balance;
	}

	.how {
		max-width: 40rem;
		margin-top: clamp(1.25rem, 2.5vw, 2rem);
		color: var(--soft);
		font-size: 1.125rem;
		text-wrap: pretty;
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: clamp(2.5rem, 4vw, 4rem) clamp(1rem, 2.2vw, 2rem);
		padding: 0;
		list-style: none;
	}

	.card {
		display: block;
	}

	.shot {
		position: relative;
		display: block;
		aspect-ratio: 16 / 10;
		background-color: #18181a;
	}

	.shot img {
		position: relative;
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: top;
	}

	.shot .halo {
		position: absolute;
		inset: 0;
		filter: blur(2.5rem) saturate(1.6);
		opacity: 0;
		transform: scale(1.04);
		transition: opacity 0.5s ease;
	}

	.card:hover .halo,
	.card:focus-visible .halo {
		opacity: 0.55;
	}

	.meta {
		display: grid;
		grid-template-columns: 3rem minmax(0, 1fr);
		gap: 1rem;
		margin-top: 1.125rem;
	}

	.letter {
		display: grid;
		place-items: center;
		height: 3rem;
		background-color: var(--ink);
		color: var(--ground);
		font-size: 1.5rem;
		font-weight: 800;
		letter-spacing: -0.02em;
		transition:
			background-color 0.2s ease,
			transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);
	}

	.card:hover .letter,
	.card:focus-visible .letter {
		background-color: var(--accent);
		transform: translateY(-0.1875rem);
	}

	.name {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 1.5rem;
		font-weight: 700;
		letter-spacing: -0.025em;
		line-height: 1.15;
	}

	.name svg {
		flex: none;
		opacity: 0;
		transform: translate(-0.375rem, 0.375rem);
		transition:
			opacity 0.2s ease,
			transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);
	}

	.card:hover .name svg,
	.card:focus-visible .name svg {
		opacity: 1;
		transform: none;
	}

	.line,
	.try {
		display: block;
		margin-top: 0.375rem;
		color: var(--soft);
		text-wrap: pretty;
	}

	.try {
		margin-top: 0.625rem;
		color: var(--ink);
	}

	.try b {
		margin-right: 0.25rem;
		color: var(--accent);
		font-weight: 700;
	}

	/* The original gets a row of its own: picture left, words right. */
	.baseline {
		margin-top: clamp(4rem, 9vw, 8rem);
		padding-top: clamp(2rem, 4vw, 3rem);
		background-image: linear-gradient(#232326, #232326);
		background-size: 100% 0.125rem;
		background-repeat: no-repeat;
	}

	h2 {
		font-size: clamp(1.75rem, 3.6vw, 3rem);
		font-weight: 800;
		font-stretch: 85%;
		letter-spacing: -0.035em;
		line-height: 1;
	}

	/* a card left alone on the last row takes the whole row */
	.grid li:last-child:nth-child(3n + 1) {
		grid-column: 1 / -1;
	}

	.grid li:last-child:nth-child(3n + 1) .card {
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		align-items: center;
		gap: clamp(1.25rem, 4vw, 4rem);
	}

	.grid li:last-child:nth-child(3n + 1) .meta {
		max-width: 32rem;
		margin-top: 0;
	}

	.baseline .card {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		align-items: center;
		gap: clamp(1.25rem, 4vw, 4rem);
		margin-top: clamp(1.5rem, 3vw, 2.5rem);
	}

	.baseline .meta {
		max-width: 36rem;
		margin-top: 0;
	}

	.baseline .letter {
		background-color: #2a2a2d;
		color: var(--ink);
		font-size: 0.875rem;
		letter-spacing: 0;
	}

	.baseline .card:hover .letter {
		color: #111;
	}

	footer {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0.5rem 2rem;
		margin-top: clamp(4rem, 9vw, 8rem);
		padding: 1.5rem var(--pad) 2.5rem;
		padding-right: max(var(--pad), 2.75rem);
		background-color: #121214;
		color: var(--soft);
	}

	@media (max-width: 70rem) {
		.grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.grid li:last-child:nth-child(3n + 1) {
			grid-column: auto;
		}

		.grid li:last-child:nth-child(3n + 1) .card {
			display: block;
		}

		.grid li:last-child:nth-child(3n + 1) .meta {
			max-width: none;
			margin-top: 1.125rem;
		}

		.grid li:last-child:nth-child(odd) {
			grid-column: 1 / -1;
		}
	}

	@media (max-width: 48rem) {
		.baseline .card {
			grid-template-columns: minmax(0, 1fr);
		}

		.baseline .meta {
			margin-top: 0;
		}
	}

	@media (max-width: 40rem) {
		.grid {
			grid-template-columns: minmax(0, 1fr);
		}

		.grid li:last-child:nth-child(odd) {
			grid-column: auto;
		}

		.bar p {
			font-size: 0.9375rem;
			text-align: right;
		}

		.name svg {
			opacity: 1;
			transform: none;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.halo,
		.letter,
		.name svg {
			transition: none;
		}
	}
</style>
