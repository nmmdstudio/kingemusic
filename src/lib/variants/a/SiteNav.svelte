<script lang="ts">
	import { base } from '$app/paths';
	import { links } from '$lib/data/site';

	// While the pinned hero is under the bar, the bar is transparent and takes
	// the ink of the cover on screen. Past the hero it is a plain solid bar.
	let { overHero = true, ink = '#ecebe6', ground = '#0e0d0c' } = $props();

	let open = $state(false);

	const items = [
		{ href: '#music', label: 'Music' },
		{ href: '#videos', label: 'Videos' },
		{ href: '#mission', label: 'Mission' },
		{ href: '#contact', label: 'Contact' }
	];
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && (open = false)} />

<header
	class="bar"
	class:is-solid={!overHero || open}
	class:glass={!overHero && !open}
	style="--bar-ink: {overHero && !open ? ink : 'var(--ink)'}; --bar-ground: {overHero && !open
		? ground
		: 'var(--bg)'};"
>
	<a class="mark" href="#top" aria-label="King E, back to the top" onclick={() => (open = false)}>
		<span
			class="mark-glyph"
			style="-webkit-mask-image: url('{base}/images/logo.png'); mask-image: url('{base}/images/logo.png')"
		></span>
	</a>

	<nav class="links" aria-label="Primary">
		{#each items as item (item.href)}
			<a href={item.href}>{item.label}</a>
		{/each}
	</nav>

	<a class="btn listen" href={links.spotify} target="_blank" rel="noopener noreferrer">
		Listen on Spotify
	</a>

	<button
		class="menu-toggle"
		type="button"
		aria-expanded={open}
		aria-controls="menu-panel"
		onclick={() => (open = !open)}
	>
		{open ? 'Close' : 'Menu'}
	</button>
</header>

<div id="menu-panel" class="panel" class:is-open={open} inert={!open}>
	<nav aria-label="Menu">
		{#each items as item (item.href)}
			<a href={item.href} onclick={() => (open = false)}>{item.label}</a>
		{/each}
	</nav>
	<a class="btn" href={links.spotify} target="_blank" rel="noopener noreferrer">Listen on Spotify</a>
</div>

<style>
	.bar {
		position: fixed;
		inset: 0 0 auto 0;
		z-index: 60;
		display: flex;
		align-items: center;
		gap: var(--gutter);
		height: var(--header-h);
		padding-inline: var(--margin);
		color: var(--bar-ink);
		background-color: transparent;
		transition:
			color 0.3s ease,
			background-color 0.3s ease;
	}

	.bar.is-solid {
		background-color: var(--bg);
	}

	/* past the hero the bar is glass: the page blurs as it passes under */
	.bar.is-solid:global(.glass) {
		background-color: color-mix(in srgb, var(--bg) 70%, transparent);
	}

	.mark {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 2.75rem;
		height: 2.75rem;
		margin-left: -0.375rem;
		transition: transform 0.3s var(--ease-out);
	}

	.mark:hover {
		transform: scale(1.08);
	}

	.mark-glyph {
		width: 2rem;
		height: 2rem;
		background-color: currentColor;
		/* the image is set inline so its address resolves against the page */
		-webkit-mask: center / contain no-repeat;
		mask: center / contain no-repeat;
	}

	.links {
		display: none;
		margin-left: auto;
		gap: clamp(1rem, 2.4vw, 2.25rem);
	}

	.links a {
		position: relative;
		padding-block: 0.5rem;
		font-size: var(--step-body);
		font-weight: 500;
		text-decoration: none;
	}

	.links a::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0.25rem;
		height: 0.125rem;
		background-color: currentColor;
		transform: scaleX(0);
		transform-origin: left center;
		transition: transform 0.3s var(--ease-out);
	}

	.links a:hover::after,
	.links a:focus-visible::after {
		transform: scaleX(1);
	}

	.listen {
		display: none;
		min-height: 2.5rem;
		padding-inline: 1.125rem;
		--btn-bg: var(--bar-ink);
		--btn-ink: var(--bar-ground);
	}

	.menu-toggle {
		margin-left: auto;
		min-height: 2.75rem;
		padding: 0 0.25rem;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		font-weight: 500;
		cursor: pointer;
	}

	.panel {
		position: fixed;
		inset: var(--header-h) 0 auto 0;
		z-index: 59;
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
		padding: 1rem var(--margin) 1.5rem;
		background-color: var(--bg);
		color: var(--ink);
		transform: translateY(-110%);
		visibility: hidden;
		transition:
			transform 0.4s var(--ease-out),
			visibility 0s linear 0.4s;
	}

	.panel.is-open {
		transform: none;
		visibility: visible;
		transition:
			transform 0.4s var(--ease-out),
			visibility 0s;
	}

	.panel nav {
		display: flex;
		flex-direction: column;
	}

	.panel nav a {
		padding-block: 0.375rem;
		font-family: var(--display);
		font-size: var(--step-head);
		font-weight: 400;
		line-height: 1.08;
		text-transform: uppercase;
		text-decoration: none;
	}

	@media (min-width: 52rem) {
		.links,
		.listen {
			display: inline-flex;
		}

		.menu-toggle,
		.panel {
			display: none;
		}
	}
</style>
