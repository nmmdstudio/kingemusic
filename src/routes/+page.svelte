<script lang="ts">
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import { variants } from '$lib/variants';
	import { catalog } from '$lib/data/site';
	import { pageTheme } from '$lib/page-theme';

	onMount(() => pageTheme('#0b0b0b'));
</script>

<!-- The index: every direction for the site side by side, the original from
     main included. Each one is a complete site with the same real content. -->
<main class="index">
	<header>
		<p class="who">King E</p>
		<h1>Seven ways to meet King E</h1>
		<p class="how">
			The original site from main, then six new directions built on the same real content: all
			{catalog.length} singles, his videos, his story and how to book him. Open one, then flip between
			them with the tab on the right edge of the page.
		</p>
	</header>

	<ul>
		{#each variants as v (v.id)}
			<li>
				<a href="{base}/{v.path}/" data-sveltekit-reload>
					<span class="shot">
						<img
							src="{base}/images/variants/{v.id}.jpg"
							alt="Screenshot of {v.name}"
							width="1200"
							height="750"
							loading={v.id === 'original' || v.id === 'a' ? 'eager' : 'lazy'}
						/>
					</span>
					<span class="meta">
						<span class="letter">{v.id === 'original' ? 'main' : v.letter}</span>
						<span class="text">
							<span class="name">{v.name}</span>
							<span class="line">{v.line}</span>
						</span>
					</span>
				</a>
			</li>
		{/each}
	</ul>
</main>

<style>
	.index {
		min-height: 100svh;
		padding: clamp(2rem, 6vw, 5rem) clamp(1rem, 4vw, 3.5rem) 5rem;
		background-color: #0b0b0b;
		color: #ededeb;
		color-scheme: dark;
		font-family:
			ui-sans-serif,
			system-ui,
			-apple-system,
			'Helvetica Neue',
			Arial,
			sans-serif;
		font-size: 1.0625rem;
		line-height: 1.5;
	}

	header {
		max-width: 46rem;
	}

	.who {
		margin: 0;
		font-weight: 600;
	}

	h1 {
		margin: 0.5rem 0 0;
		font-size: clamp(2.25rem, 6vw, 4.5rem);
		font-weight: 700;
		letter-spacing: -0.035em;
		line-height: 1;
		text-wrap: balance;
	}

	.how {
		margin: 1.25rem 0 0;
		max-width: 38rem;
		color: #a3a3a0;
		text-wrap: pretty;
	}

	ul {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 25rem), 1fr));
		gap: clamp(2rem, 3.5vw, 3rem) clamp(1rem, 2.5vw, 2rem);
		margin: clamp(2.5rem, 6vw, 4.5rem) 0 0;
		padding: 0;
		list-style: none;
	}

	a {
		display: block;
		color: inherit;
		text-decoration: none;
	}

	.shot {
		display: block;
		aspect-ratio: 16 / 10;
		overflow: hidden;
		background-color: #1a1a1a;
	}

	.shot img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: top;
		transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1);
	}

	a:hover .shot img,
	a:focus-visible .shot img {
		transform: scale(1.035);
	}

	.meta {
		display: grid;
		grid-template-columns: 3.25rem minmax(0, 1fr);
		gap: 0.875rem;
		margin-top: 1rem;
	}

	.letter {
		display: grid;
		place-items: center;
		height: 3.25rem;
		background-color: #ededeb;
		color: #0b0b0b;
		font-size: 1.375rem;
		font-weight: 700;
		letter-spacing: -0.02em;
	}

	li:first-child .letter {
		background-color: #2a2a2a;
		color: #ededeb;
		font-size: 0.8125rem;
		letter-spacing: 0;
	}

	.name {
		display: block;
		font-size: 1.375rem;
		font-weight: 700;
		letter-spacing: -0.02em;
		line-height: 1.2;
	}

	a:hover .name,
	a:focus-visible .name {
		text-decoration: underline;
		text-decoration-thickness: 0.09375rem;
		text-underline-offset: 0.2em;
	}

	.line {
		display: block;
		margin-top: 0.25rem;
		color: #a3a3a0;
		text-wrap: pretty;
	}
</style>
