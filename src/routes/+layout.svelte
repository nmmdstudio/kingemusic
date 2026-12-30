<script lang="ts">
	import '../app.css';
	import { base } from '$app/paths';
	import { catalog, links, siteUrl } from '$lib/data/site';

	let { children } = $props();

	const title = 'King E — Rapper from Bengaluru';
	const description = `King E is a rapper from Bengaluru, India, on E Clan Records. Hear all ${catalog.length} singles, watch the videos and get in touch.`;

	// Structured data for search engines. Built only from this file's own
	// constants, with `<` escaped so it can never close the script tag.
	const jsonLd = JSON.stringify({
		'@context': 'https://schema.org',
		'@type': 'MusicGroup',
		name: 'King E',
		genre: 'Hip-Hop/Rap',
		description,
		foundingLocation: { '@type': 'Place', name: 'Bengaluru, India' },
		sameAs: [links.spotify, links.appleMusic, links.youtube, links.instagram, links.facebook]
	}).replace(/</g, '\\u003c');
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<meta property="og:type" content="website" />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:image" content="{siteUrl || base}/images/og.jpg" />
	{#if siteUrl}<meta property="og:url" content={siteUrl} /><link rel="canonical" href={siteUrl} />{/if}
	<meta name="twitter:card" content="summary_large_image" />
	<!-- eslint-disable-next-line svelte/no-at-html-tags -->
	{@html `<script type="application/ld+json">${jsonLd}</` + `script>`}
</svelte:head>

{@render children()}
