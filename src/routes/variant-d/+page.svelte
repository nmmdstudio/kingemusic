<script lang="ts">
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import {
		catalog,
		copy,
		first,
		formatDate,
		latest,
		links,
		mission,
		socials,
		trackBySlug,
		videos,
		youtubeEmbed,
		youtubeWatch,
		type Track
	} from '$lib/data/site';
	import { player } from '$lib/player.svelte';
	import { pageTheme } from '$lib/page-theme';
	import VariantSwitch from '$lib/VariantSwitch.svelte';

	// The King E Record: the catalogue set as a broadsheet. Everything printed
	// here is worked out from the release data, so it stays true as it grows.
	const previous = catalog[1];
	const briefs = catalog.slice(1, 4);
	const years = [...new Set(catalog.map((t) => t.year))].map((year) => ({
		year,
		tracks: catalog.filter((t) => t.year === year)
	}));
	const numberOf = (t: Track) => catalog.length - catalog.indexOf(t);
	const withArtist = (name: string) => catalog.filter((t) => t.feat?.includes(name)).length;
	const minutes = Math.round(catalog.reduce((sum, t) => sum + t.seconds, 0) / 60);
	const busiest = years.reduce((a, b) => (b.tracks.length > a.tracks.length ? b : a));
	const shortDate = (iso: string) => formatDate(iso).replace(/ \d{4}$/, '');
	const ordinal = (n: number) => {
		const tail = n % 100;
		const end = tail > 10 && tail < 14 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
		return `${n}${end}`;
	};

	// August 2023: a single every Friday for four weeks.
	const fridays = ['better-me', 'vaade', 'coco-puff', 'raja-beta']
		.map((slug) => trackBySlug(slug))
		.filter((t): t is Track => !!t);

	const stats = [
		{ figure: catalog.length, label: `singles since ${first.year}` },
		{ figure: busiest.tracks.length, label: `of them in ${busiest.year} alone` },
		{ figure: withArtist('NHB'), label: 'made with NHB' },
		{ figure: withArtist('Alex Koshy'), label: 'made with Alex Koshy' },
		{ figure: minutes, label: 'minutes of music in all' },
		{ figure: videos.length, label: 'videos on his channel' }
	];

	let screen = $state(0);
	let screenOn = $state(false);

	function play(t: Track) {
		player.listen();
		void player.toggle(t);
	}

	function show(i: number) {
		player.pause();
		screen = i;
		screenOn = true;
	}

	onMount(() => {
		const restoreTheme = pageTheme('#e9e2cf');
		const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		const onClick = (e: MouseEvent) => {
			const link = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
			const id = link?.getAttribute('href')?.slice(1);
			const target = id ? document.getElementById(id) : null;
			if (!target) return;
			e.preventDefault();
			target.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
		};
		document.addEventListener('click', onClick);
		return () => {
			restoreTheme();
			document.removeEventListener('click', onClick);
			player.close();
		};
	});
</script>

<svelte:head>
	<link
		href="https://fonts.googleapis.com/css2?family=Libre+Franklin:wght@500;700&family=Playfair+Display:ital,wght@0,700;0,900;1,700&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;1,8..60,400&family=UnifrakturCook:wght@700&display=swap"
		rel="stylesheet"
	/>
</svelte:head>

{#snippet playMark(on: boolean)}
	<svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor" aria-hidden="true">
		{#if on}
			<path d="M3 2h4v12H3zM9 2h4v12H9z" />
		{:else}
			<path d="M4 2l10 6-10 6z" />
		{/if}
	</svg>
{/snippet}

<div class="vd" class:has-ticker={!!player.current}>
	<a class="skip" href="#listings">Skip to the listings</a>
	<div class="sheet">

	<header class="masthead">
		<div class="ears">
			<p>Free.<br />Play it loud.</p>
			<p class="right">
				{catalog.length} singles<br />{videos.length} videos, 1 mission
			</p>
		</div>
		<h1>The King E Record</h1>
		<p class="motto">All the music that’s fit to play</p>
		<div class="dateline">
			<span>Vol. {latest.year - first.year + 1}, No. {catalog.length}</span>
			<span>Bengaluru, India</span>
			<span>Latest single: {formatDate(latest.released)}</span>
		</div>
		<nav aria-label="Sections">
			<a href="#front">Front page</a>
			<a href="#listings">Listings</a>
			<a href="#showing">Now showing</a>
			<a href="#editorial">Editorial</a>
			<a href="#classifieds">Classifieds</a>
		</nav>
	</header>

	<main>
		<!-- Front page -->
		<section id="front" class="front" aria-label="Front page">
			<article class="lead">
				<p class="kicker">Latest single</p>
				<h2>‘{latest.title}’ makes it {catalog.length}</h2>
				<p class="deck">
					The Bengaluru rapper’s newest release is out now. Hear thirty seconds of it on this page, then
					the rest wherever you stream.
				</p>
				<div class="lead-body">
					<figure>
						<button
							type="button"
							class="plate"
							onclick={() => play(latest)}
							aria-label="{player.isPlaying(latest) ? 'Pause' : 'Play'} {latest.title}"
						>
							<img
								src="{base}{latest.cover}-900.webp"
								alt="Cover of {latest.title}"
								width="900"
								height="900"
								fetchpriority="high"
							/>
							<span class="stamp">
								{@render playMark(player.isPlaying(latest))}
								{player.isPlaying(latest) ? 'Pause' : 'Play the preview'}
							</span>
						</button>
						<figcaption>
							The cover of {latest.title}, released {formatDate(latest.released)} on {copy.label}.
						</figcaption>
					</figure>
					<div class="text">
						<p>
							<span class="place">Bengaluru</span>
							{latest.title} is the newest single from King E and the {ordinal(catalog.length)} he has
							released since {first.title} opened the account in August {first.year}.
						</p>
						<p>
							It runs {latest.duration} and follows {previous.title}{previous.feat
								? `, made with ${previous.feat}`
								: ''}, which arrived on {formatDate(previous.released)}.
						</p>
						<p>
							He calls the work a mission: music made to heal, to spread joy and to push whoever is
							listening a little further. The editorial on this page has the long version.
						</p>
						<p class="jump">
							<a href={latest.appleMusic} target="_blank" rel="noopener noreferrer"
								>Full song on Apple Music</a
							>
							<a href={links.spotify} target="_blank" rel="noopener noreferrer">King E on Spotify</a>
							<a href="#listings">All {catalog.length}, in the listings</a>
						</p>
					</div>
				</div>
			</article>

			<aside class="rail">
				<section aria-labelledby="d-brief">
					<h2 id="d-brief" class="label">Before that</h2>
					<ul class="briefs">
						{#each briefs as t (t.slug)}
							<li>
								<button type="button" onclick={() => play(t)} aria-pressed={player.isPlaying(t)}>
									<img src="{base}{t.cover}-320.webp" alt="" width="320" height="320" loading="lazy" />
									<span class="h">{t.title}</span>
									<span class="m">
										{formatDate(t.released)}{t.feat ? `, with ${t.feat}` : ''}. {t.duration}.
									</span>
									<span class="p">{@render playMark(player.isPlaying(t))} {player.isPlaying(t) ? 'Pause' : 'Play'}</span>
								</button>
							</li>
						{/each}
					</ul>
				</section>

				<section class="numbers" aria-labelledby="d-numbers">
					<h2 id="d-numbers" class="label">By the numbers</h2>
					<dl>
						{#each stats as s (s.label)}
							<div>
								<dt>{s.figure}</dt>
								<dd>{s.label}</dd>
							</div>
						{/each}
					</dl>
				</section>
			</aside>

			<article class="second">
				<p class="kicker">From the archive</p>
				<h2>Four Fridays, four singles</h2>
				<p>
					August 2023 is the busiest stretch on record: a new single every Friday for four weeks running.
					Play the run in order.
				</p>
				<ol>
					{#each fridays as t (t.slug)}
						<li>
							<button type="button" onclick={() => play(t)} aria-pressed={player.isPlaying(t)}>
								<span class="d">{shortDate(t.released)}</span>
								<span class="h">{t.title}</span>
								<span class="p">{@render playMark(player.isPlaying(t))}</span>
							</button>
						</li>
					{/each}
				</ol>
			</article>
		</section>

		<!-- Listings -->
		<section id="listings" class="listings" aria-labelledby="d-listings">
			<header class="section-head">
				<h2 id="d-listings">The Listings</h2>
				<p>Every single, newest first. Each line plays a thirty-second preview.</p>
				<span class="folio">Page 2</span>
			</header>
			<ol class="table">
				{#each catalog as t, i (t.slug)}
					<li class:turn={i > 0 && catalog[i - 1].year !== t.year}>
						<button
							type="button"
							onclick={() => play(t)}
							aria-pressed={player.isPlaying(t)}
							class:on={player.isCurrent(t)}
						>
							<span class="n">{numberOf(t)}</span>
							<span class="t">{t.title}{#if t.feat}<small> with {t.feat}</small>{/if}</span>
							<span class="d">{formatDate(t.released)}</span>
							<span class="l">{t.duration}</span>
							<span class="p">{@render playMark(player.isPlaying(t))}</span>
						</button>
					</li>
				{/each}
			</ol>
		</section>

		<!-- Now showing -->
		<section id="showing" class="showing" aria-labelledby="d-showing">
			<header class="section-head">
				<h2 id="d-showing">Now Showing</h2>
				<p>Music videos, lyric videos and live sets from his channel. Pick one; it plays in the frame.</p>
				<span class="folio">Page 3</span>
			</header>
			<div class="cinema">
				<div class="frame">
					{#if screenOn}
						{#key screen}
							<iframe
								src={youtubeEmbed(videos[screen].id)}
								title={videos[screen].title}
								allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
								allowfullscreen
							></iframe>
						{/key}
					{:else}
						<button type="button" class="plate" onclick={() => show(screen)}>
							<img
								src="{base}/images/videos/{videos[screen].id}.webp"
								alt=""
								width="1280"
								height="720"
								loading="lazy"
							/>
							<span class="stamp">{@render playMark(false)} Play {videos[screen].title}</span>
						</button>
					{/if}
				</div>
				<ol>
					{#each videos as v, i (v.id)}
						<li>
							<button type="button" onclick={() => show(i)} aria-current={i === screen ? 'true' : undefined}>
								<span class="h">{v.title}</span>
								<span class="m">{v.note}</span>
							</button>
						</li>
					{/each}
				</ol>
			</div>
			<p class="jump">
				<a href={youtubeWatch(videos[screen].id)} target="_blank" rel="noopener noreferrer"
					>Open this one on YouTube</a
				>
				<a href={links.youtube} target="_blank" rel="noopener noreferrer">The whole channel</a>
			</p>
		</section>

		<!-- Editorial -->
		<section id="editorial" class="editorial" aria-labelledby="d-editorial">
			<p class="kicker">Editorial <span class="folio">Page 4</span></p>
			<h2 id="d-editorial">{mission[0].lead} {mission[0].text}</h2>
			<div class="essay">
				{#each mission.slice(1) as part (part.image)}
					<p>{part.text}</p>
				{/each}
				<p class="pull">No dream is too big to chase.</p>
			</div>
			<ul class="photos">
				{#each mission as part (part.image)}
					<li>
						<figure>
							<img src="{base}{part.image}" alt="" width="1175" height="1992" loading="lazy" />
							<figcaption>{part.alt}.</figcaption>
						</figure>
					</li>
				{/each}
			</ul>
		</section>

		<!-- Classifieds -->
		<section id="classifieds" class="classifieds" aria-labelledby="d-classifieds">
			<header class="section-head">
				<h2 id="d-classifieds">Classifieds</h2>
				<p>Bookings, where to listen and the small print.</p>
				<span class="folio">Page 5</span>
			</header>
			<ul>
				<li class="big">
					<h3>Rapper for hire</h3>
					<p>{copy.booking}</p>
					<a href={links.instagram} target="_blank" rel="noopener noreferrer">Message @thekingeoff</a>
					{#if links.email}<a href="mailto:{links.email}">{links.email}</a>{/if}
				</li>
				{#each socials.slice(1) as s (s.key)}
					<li>
						<h3>{s.does}</h3>
						<p>King E on {s.name}.</p>
						<a href={links[s.key]} target="_blank" rel="noopener noreferrer">Open {s.name}</a>
					</li>
				{/each}
				<li>
					<h3>Notice</h3>
					<p>{copy.previews}</p>
				</li>
				<li>
					<h3>Published by</h3>
					<p>{copy.label}, Bengaluru.</p>
					<img class="logo" src="{base}/images/EClan-White.png" alt="" width="87" height="24" loading="lazy" />
				</li>
			</ul>
		</section>
	</main>

	<footer>
		<p>© {new Date().getFullYear()} King E. The King E Record is his website, not a real newspaper.</p>
		<p>Set and printed by {copy.studio}.</p>
	</footer>
	</div>

	<!-- The stop press: what is playing -->
	{#if player.current}
		{@const t = player.current}
		<aside class="ticker" aria-label="Now playing">
			<button type="button" class="toggle" onclick={() => play(t)} aria-label={player.playing ? 'Pause' : 'Play'}>
				{@render playMark(player.playing)}
			</button>
			<p>
				<span class="k">{player.failed ? 'No preview for' : player.playing ? 'Now playing' : 'Paused'}</span>
				<strong>{t.title}</strong>
			</p>
			<a href={t.appleMusic} target="_blank" rel="noopener noreferrer">Full song</a>
			<button type="button" class="shut" onclick={() => player.close()}>Close</button>
			<i style:transform="scaleX({player.progress})" aria-hidden="true"></i>
		</aside>
	{/if}
</div>

<VariantSwitch current="d" />

<style>
	.vd {
		--paper: #ece5d3;
		--ink: #1a1712;
		--soft: #5a5347;
		--hair: #b9b09d;
		--red: #b8231a;
		--body: 'Source Serif 4', Georgia, 'Times New Roman', serif;
		--head: 'Playfair Display', Georgia, serif;
		--label: 'Libre Franklin', 'Helvetica Neue', Arial, sans-serif;
		/* The whole page is newsprint: off-white stock that is not quite even,
		   with grain and long fibres in it. No desk, no folds. */
		position: relative;
		background-color: var(--paper);
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='900' height='900'%3E%3Cfilter id='m' x='0' y='0' width='100%25' height='100%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.006' numOctaves='3' seed='4' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.45  0 0 0 0 0.33  0 0 0 0 0.14  0 0 0 0.42 -0.14'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23m)'/%3E%3C/svg%3E");
		background-size: 56rem;
		color: var(--ink);
		color-scheme: light;
		font-family: var(--body);
		font-size: 1.0625rem;
		line-height: 1.5;
	}

	.vd.has-ticker {
		padding-bottom: 4rem;
	}

	.vd::before,
	.vd::after {
		content: '';
		position: absolute;
		inset: 0;
		z-index: 2;
		pointer-events: none;
	}

	/* grain */
	.vd::before {
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='320'%3E%3Cfilter id='n' x='0' y='0' width='100%25' height='100%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.24  0 0 0 0 0.18  0 0 0 0 0.1  0 0 0 0.9 -0.28'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
		opacity: 0.46;
	}

	/* fibres, lying along the grain of the sheet */
	.vd::after {
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='400'%3E%3Cfilter id='f' x='0' y='0' width='100%25' height='100%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.008 0.55' numOctaves='2' seed='7' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.3  0 0 0 0 0.22  0 0 0 0 0.1  0 0 0 0.7 -0.3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23f)'/%3E%3C/svg%3E");
		opacity: 0.26;
	}

	.vd :global(::selection) {
		background-color: var(--ink);
		color: var(--paper);
	}

	.vd :focus-visible {
		outline: 0.125rem solid var(--red);
		outline-offset: 0.1875rem;
	}

	h1,
	h2,
	h3,
	p,
	ul,
	ol,
	dl,
	dd,
	figure {
		margin: 0;
	}

	ul,
	ol {
		padding: 0;
		list-style: none;
	}

	button {
		border: 0;
		padding: 0;
		background: none;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}

	a {
		color: inherit;
		text-decoration-thickness: 0.0625rem;
		text-underline-offset: 0.2em;
	}

	a:hover {
		color: var(--red);
	}

	.skip {
		position: fixed;
		top: 0.5rem;
		left: 0.5rem;
		z-index: 100;
		padding: 0.75rem 1rem;
		background-color: var(--ink);
		color: var(--paper);
		font-family: var(--label);
		font-weight: 700;
		transform: translateY(-200%);
	}

	.skip:focus-visible {
		transform: none;
	}

	/* The printed area: a broadsheet's width, centred on the stock. The ink
	   has bled a hair into the paper. */
	.sheet {
		position: relative;
		max-width: 92rem;
		margin-inline: auto;
		padding: clamp(0.5rem, 1.6vw, 1.5rem) clamp(1rem, 3.2vw, 3rem) 0;
		text-shadow: 0 0 0.03125rem rgb(26 23 18 / 0.45);
	}

	.folio {
		margin-left: auto;
		font-family: var(--label);
		font-size: 0.8125rem;
		font-weight: 500;
		font-style: normal;
		letter-spacing: 0;
		text-transform: none;
		color: var(--soft);
	}

	.kicker .folio {
		float: right;
	}

	/* ---- masthead */
	.masthead {
		position: relative;
		padding-top: clamp(1.25rem, 3vw, 2.5rem);
		text-align: center;
	}

	.ears {
		position: absolute;
		inset: clamp(1.5rem, 4vw, 3.5rem) 0 auto;
		display: flex;
		justify-content: space-between;
		font-family: var(--label);
		font-size: 0.8125rem;
		font-weight: 500;
		line-height: 1.35;
		text-align: left;
	}

	.ears p {
		padding: 0.5rem 0.75rem;
		border: 0.0625rem solid var(--ink);
	}

	.ears .right {
		text-align: right;
	}

	h1 {
		font-family: UnifrakturCook, 'Old English Text MT', serif;
		font-size: clamp(2.5rem, 9.6vw, 8.25rem);
		font-weight: 700;
		line-height: 1;
		text-wrap: balance;
	}

	.motto {
		margin-top: 0.375rem;
		font-style: italic;
		font-size: 1.0625rem;
	}

	.dateline {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		margin-top: 1rem;
		padding: 0.4375rem 0 0.375rem;
		border-top: 0.25rem double var(--ink);
		border-bottom: 0.0625rem solid var(--ink);
		font-family: var(--label);
		font-size: 0.8125rem;
		font-weight: 500;
	}

	.masthead nav {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.25rem clamp(1rem, 3vw, 2.5rem);
		padding: 0.625rem 0;
		border-bottom: 0.0625rem solid var(--ink);
		font-family: var(--label);
		font-size: 0.875rem;
		font-weight: 700;
	}

	.masthead nav a {
		text-decoration: none;
	}

	.masthead nav a:hover {
		text-decoration: underline;
	}

	/* ---- shared bits */
	.kicker,
	.label {
		font-family: var(--label);
		font-size: 0.8125rem;
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--red);
	}

	.label {
		padding-bottom: 0.375rem;
		border-bottom: 0.125rem solid var(--ink);
		color: var(--ink);
	}

	.jump {
		display: flex;
		flex-wrap: wrap;
		gap: 0.375rem 1.5rem;
		font-family: var(--label);
		font-size: 0.9375rem;
		font-weight: 700;
	}

	/* Photographs print in black, and turn to colour under the cursor. */
	.plate {
		position: relative;
		display: block;
		width: 100%;
	}

	/* Ink on paper: the stock shows through the light parts of every picture. */
	.plate img,
	.photos img,
	.briefs img {
		mix-blend-mode: multiply;
	}

	.plate img,
	.photos img,
	.briefs img {
		display: block;
		width: 100%;
		height: auto;
		filter: grayscale(1) contrast(1.25) brightness(1.06);
		transition: filter 0.4s ease;
	}

	.plate:hover img,
	.plate:focus-visible img,
	.photos li:hover img,
	.briefs button:hover img,
	.briefs button[aria-pressed='true'] img,
	.lead .plate img {
		filter: none;
	}

	.plate::after {
		content: '';
		position: absolute;
		inset: 0;
		background-image: radial-gradient(circle at center, rgb(236 229 211 / 0.5) 0.05rem, transparent 0.06rem);
		background-size: 0.1875rem 0.1875rem;
		pointer-events: none;
	}

	.stamp {
		position: absolute;
		left: 0.75rem;
		bottom: 0.75rem;
		z-index: 1;
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.625rem 0.875rem;
		background-color: var(--red);
		color: #fff;
		font-family: var(--label);
		font-size: 0.9375rem;
		font-weight: 700;
	}

	.plate:hover .stamp {
		background-color: var(--ink);
	}

	figcaption {
		margin-top: 0.5rem;
		font-family: var(--label);
		font-size: 0.8125rem;
		font-weight: 500;
		line-height: 1.4;
		color: var(--soft);
	}

	/* ---- front page */
	.front {
		display: grid;
		grid-template-columns: minmax(0, 2.6fr) minmax(0, 1fr);
		gap: 0 clamp(1.5rem, 2.5vw, 2.5rem);
		padding: clamp(1.5rem, 3vw, 2.5rem) 0;
	}

	.lead {
		padding-right: clamp(1.5rem, 2.5vw, 2.5rem);
		border-right: 0.0625rem solid var(--hair);
	}

	.lead h2 {
		margin-top: 0.5rem;
		font-family: var(--head);
		font-size: clamp(2.5rem, 6.4vw, 5.75rem);
		font-weight: 900;
		letter-spacing: -0.02em;
		line-height: 0.98;
		text-wrap: balance;
	}

	.deck {
		margin-top: 1rem;
		max-width: 44rem;
		font-size: clamp(1.1875rem, 1.7vw, 1.4375rem);
		font-style: italic;
		line-height: 1.35;
		text-wrap: pretty;
	}

	.lead-body {
		display: grid;
		grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
		gap: clamp(1.25rem, 2.5vw, 2.5rem);
		margin-top: 1.75rem;
		padding-top: 1.25rem;
		border-top: 0.0625rem solid var(--ink);
	}

	.text p + p {
		margin-top: 0.875rem;
	}

	.text p {
		hyphens: auto;
		text-align: justify;
	}

	.place {
		font-family: var(--label);
		font-size: 0.8125rem;
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}

	.place::after {
		content: ' \2014';
	}

	.text .jump {
		flex-direction: column;
		margin-top: 1.5rem;
		padding-top: 1rem;
		border-top: 0.0625rem solid var(--hair);
	}

	.rail {
		display: grid;
		align-content: start;
		gap: 2rem;
	}

	.briefs li {
		border-bottom: 0.0625rem solid var(--hair);
	}

	.briefs button {
		display: grid;
		grid-template-columns: 4.5rem minmax(0, 1fr);
		column-gap: 0.875rem;
		width: 100%;
		padding: 0.875rem 0;
	}

	.briefs img {
		grid-row: span 3;
	}

	.briefs .h {
		font-family: var(--head);
		font-size: 1.3125rem;
		font-weight: 700;
		line-height: 1.15;
	}

	.briefs button:hover .h {
		text-decoration: underline;
		text-decoration-thickness: 0.0625rem;
		text-underline-offset: 0.15em;
	}

	.briefs .m {
		margin-top: 0.125rem;
		font-size: 0.9375rem;
		line-height: 1.35;
		color: var(--soft);
	}

	.briefs .p {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		margin-top: 0.25rem;
		font-family: var(--label);
		font-size: 0.8125rem;
		font-weight: 700;
		color: var(--red);
	}

	.numbers dl {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0 1rem;
	}

	.numbers dl div {
		padding: 0.75rem 0;
		border-bottom: 0.0625rem solid var(--hair);
	}

	.numbers dt {
		font-family: var(--head);
		font-size: 2.25rem;
		font-weight: 900;
		line-height: 1;
	}

	.numbers dd {
		margin-top: 0.25rem;
		font-size: 0.9375rem;
		line-height: 1.3;
		color: var(--soft);
	}

	.second {
		grid-column: 1 / -1;
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
		gap: 0.5rem clamp(1.5rem, 4vw, 4rem);
		margin-top: clamp(1.5rem, 3vw, 2.5rem);
		padding-top: 1.25rem;
		border-top: 0.25rem double var(--ink);
	}

	.second .kicker,
	.second h2,
	.second > p:not(.kicker) {
		grid-column: 1;
	}

	.second h2 {
		font-family: var(--head);
		font-size: clamp(1.75rem, 3.2vw, 2.75rem);
		font-weight: 700;
		font-style: italic;
		line-height: 1.05;
	}

	.second > p:not(.kicker) {
		max-width: 30rem;
		text-wrap: pretty;
	}

	.second ol {
		grid-column: 2;
		grid-row: 1 / span 3;
		align-self: center;
		border-top: 0.0625rem solid var(--ink);
	}

	.second li button {
		display: grid;
		grid-template-columns: 4.5rem minmax(0, 1fr) auto;
		align-items: baseline;
		gap: 1rem;
		width: 100%;
		padding: 0.625rem 0.25rem;
		border-bottom: 0.0625rem solid var(--hair);
	}

	.second .d,
	.table .d,
	.table .l,
	.table .n {
		font-family: var(--label);
		font-size: 0.8125rem;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
		color: var(--soft);
	}

	.second .h {
		font-family: var(--head);
		font-size: 1.375rem;
		font-weight: 700;
	}

	.second li button:hover,
	.second li button[aria-pressed='true'],
	.table button:hover,
	.table button.on {
		background-color: var(--ink);
		color: var(--paper);
	}

	.second li button:hover span,
	.second li button[aria-pressed='true'] span,
	.table button:hover span,
	.table button.on span,
	.table button:hover small,
	.table button.on small {
		color: inherit;
	}

	/* ---- section heads */
	.section-head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.25rem 1.5rem;
		padding: 0.75rem 0 0.625rem;
		border-top: 0.25rem solid var(--ink);
		border-bottom: 0.0625rem solid var(--ink);
	}

	.section-head h2 {
		font-family: var(--head);
		font-size: clamp(1.75rem, 3.4vw, 2.75rem);
		font-weight: 900;
		line-height: 1;
	}

	.section-head p {
		font-style: italic;
		color: var(--soft);
	}

	.listings,
	.showing,
	.editorial,
	.classifieds {
		padding-bottom: clamp(2.5rem, 5vw, 4.5rem);
	}

	/* ---- listings, set like the share prices */
	.table {
		display: grid;
		grid-auto-flow: column;
		grid-template-rows: repeat(9, auto);
		grid-template-columns: repeat(3, minmax(0, 1fr));
		column-gap: clamp(1.5rem, 2.5vw, 2.5rem);
		padding-top: 0.5rem;
	}

	.table button {
		display: grid;
		grid-template-columns: 1.5rem minmax(0, 1fr) auto 2.25rem 0.875rem;
		align-items: baseline;
		gap: 0.625rem;
		width: 100%;
		height: 100%;
		padding: 0.5625rem 0.25rem 0.5rem;
		border-bottom: 0.0625rem solid var(--hair);
		line-height: 1.25;
	}

	/* A heavier rule where the year turns. */
	.table .turn button {
		border-top: 0.125rem solid var(--ink);
	}

	.table .t {
		font-weight: 600;
	}

	.table small {
		margin-left: 0.375rem;
		font-size: 0.875rem;
		font-weight: 400;
		font-style: italic;
		color: var(--soft);
	}

	.table .d,
	.table .l {
		text-align: right;
	}

	.table .p,
	.second .p {
		opacity: 0.35;
	}

	.table button:hover .p,
	.table button.on .p,
	.second li button:hover .p,
	.second li button[aria-pressed='true'] .p {
		opacity: 1;
	}

	/* ---- now showing */
	.cinema {
		display: grid;
		grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
		gap: clamp(1.5rem, 2.5vw, 2.5rem);
		padding-top: 1.5rem;
	}

	.frame {
		align-self: start;
		aspect-ratio: 16 / 9;
		outline: 0.0625rem solid var(--ink);
	}

	.frame:has(iframe) {
		background-color: #000;
	}

	.frame iframe,
	.frame .plate,
	.frame img {
		display: block;
		width: 100%;
		height: 100%;
		border: 0;
		object-fit: cover;
	}

	.cinema ol {
		columns: 2;
		column-gap: 1.5rem;
		column-rule: 0.0625rem solid var(--hair);
	}

	.cinema li {
		break-inside: avoid;
	}

	.cinema li button {
		display: block;
		width: 100%;
		padding: 0.5rem 0.375rem;
		border-bottom: 0.0625rem solid var(--hair);
	}

	.cinema .h {
		display: block;
		font-family: var(--head);
		font-size: 1.125rem;
		font-weight: 700;
		line-height: 1.2;
	}

	.cinema .m {
		display: block;
		font-size: 0.9375rem;
		font-style: italic;
		color: var(--soft);
	}

	.cinema li button:hover,
	.cinema li button[aria-current] {
		background-color: var(--ink);
		color: var(--paper);
	}

	.cinema li button:hover .m,
	.cinema li button[aria-current] .m {
		color: inherit;
	}

	.showing .jump {
		margin-top: 1rem;
	}

	/* ---- editorial */
	.editorial {
		padding-top: 1rem;
		border-top: 0.25rem solid var(--ink);
	}

	.editorial h2 {
		max-width: 60rem;
		margin-top: 0.5rem;
		font-family: var(--head);
		font-size: clamp(2.25rem, 5.4vw, 4.75rem);
		font-weight: 700;
		font-style: italic;
		letter-spacing: -0.01em;
		line-height: 1.02;
		text-wrap: balance;
	}

	.essay {
		columns: 3;
		column-gap: clamp(1.5rem, 2.5vw, 2.5rem);
		column-rule: 0.0625rem solid var(--hair);
		margin-top: 1.75rem;
		padding-top: 1.25rem;
		border-top: 0.0625rem solid var(--ink);
		font-size: 1.125rem;
	}

	.essay p {
		break-inside: avoid;
		hyphens: auto;
		text-align: justify;
	}

	.essay p + p {
		margin-top: 0.875rem;
	}

	.essay p:first-child::first-letter {
		float: left;
		margin: 0.25rem 0.5rem 0 0;
		font-family: var(--head);
		font-size: 4.25rem;
		font-weight: 900;
		line-height: 0.78;
	}

	.essay .pull {
		padding: 0.875rem 0;
		border-top: 0.125rem solid var(--ink);
		border-bottom: 0.125rem solid var(--ink);
		font-family: var(--head);
		font-size: 1.75rem;
		font-weight: 700;
		font-style: italic;
		line-height: 1.12;
		color: var(--red);
		hyphens: none;
		text-align: left;
	}

	.photos {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: clamp(1rem, 2vw, 2rem);
		margin-top: 2rem;
	}

	.photos img {
		aspect-ratio: 4 / 5;
		object-fit: cover;
		object-position: top;
	}

	/* ---- classifieds */
	.classifieds ul {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		margin-top: 1.5rem;
		border-top: 0.0625rem solid var(--ink);
		border-left: 0.0625rem solid var(--ink);
	}

	.classifieds li {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.375rem;
		padding: 1rem;
		border-right: 0.0625rem solid var(--ink);
		border-bottom: 0.0625rem solid var(--ink);
		font-size: 0.9375rem;
		line-height: 1.4;
	}

	.classifieds .big {
		grid-column: span 2;
		grid-row: span 2;
		justify-content: center;
		gap: 0.75rem;
		padding: clamp(1.25rem, 3vw, 2.5rem);
		font-size: 1.1875rem;
	}

	.classifieds h3 {
		font-family: var(--label);
		font-size: 0.8125rem;
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}

	.classifieds .big h3 {
		font-family: var(--head);
		font-size: clamp(2rem, 4vw, 3.25rem);
		font-weight: 900;
		letter-spacing: -0.01em;
		line-height: 1;
		text-transform: none;
	}

	.classifieds a {
		font-family: var(--label);
		font-weight: 700;
	}

	.classifieds .big a {
		padding: 0.75rem 1rem;
		background-color: var(--red);
		color: #fff;
		font-size: 1rem;
		text-decoration: none;
	}

	.classifieds .big a:hover {
		background-color: var(--ink);
	}

	.logo {
		margin-top: 0.25rem;
		filter: invert(1);
	}

	footer {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0.25rem 2rem;
		padding: 1rem 0 2rem;
		border-top: 0.25rem double var(--ink);
		font-family: var(--label);
		font-size: 0.8125rem;
		font-weight: 500;
		color: var(--soft);
	}

	/* ---- stop press */
	.ticker {
		position: fixed;
		inset: auto 0 0;
		z-index: 50;
		display: flex;
		align-items: center;
		gap: 1rem;
		padding: 0.625rem clamp(1rem, 4vw, 3.5rem);
		padding-right: clamp(2.75rem, 4vw, 3.5rem);
		background-color: color-mix(in srgb, var(--ink) 84%, transparent);
		background-image: var(--grain);
		background-size: 15rem;
		backdrop-filter: blur(0.875rem) saturate(1.4);
		-webkit-backdrop-filter: blur(0.875rem) saturate(1.4);
		color: var(--paper);
		font-family: var(--label);
		font-size: 0.9375rem;
	}

	.ticker p {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.ticker .k {
		margin-right: 0.5rem;
		font-size: 0.8125rem;
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: #f0a39d;
	}

	.ticker strong {
		font-family: var(--head);
		font-size: 1.125rem;
	}

	.toggle {
		display: grid;
		place-items: center;
		flex: none;
		width: 2.75rem;
		height: 2.75rem;
		background-color: var(--red);
		color: #fff;
	}

	.ticker a,
	.shut {
		font-weight: 700;
		text-decoration: underline;
		text-decoration-thickness: 0.0625rem;
		text-underline-offset: 0.2em;
	}

	.ticker a:hover {
		color: #fff;
	}

	.ticker i {
		position: absolute;
		inset: 0 0 auto;
		height: 0.1875rem;
		background-color: var(--red);
		transform-origin: left;
	}

	@media (max-width: 68rem) {
		.ears {
			display: none;
		}

		.front {
			grid-template-columns: minmax(0, 1fr);
		}

		.lead {
			padding-right: 0;
			border-right: 0;
		}

		.rail {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 1.5rem;
			margin-top: 2rem;
			padding-top: 1.25rem;
			border-top: 0.25rem double var(--ink);
		}

		.table {
			grid-template-rows: repeat(14, auto);
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.essay {
			columns: 2;
		}

		.cinema {
			grid-template-columns: minmax(0, 1fr);
		}

		.classifieds ul {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (max-width: 44rem) {
		.dateline span:nth-child(2) {
			display: none;
		}

		.lead-body,
		.rail,
		.second {
			grid-template-columns: minmax(0, 1fr);
		}

		.second ol {
			grid-column: 1;
			grid-row: auto;
			margin-top: 0.75rem;
		}

		.table {
			grid-auto-flow: row;
			grid-template-rows: none;
			grid-template-columns: minmax(0, 1fr);
		}

		.essay {
			columns: 1;
		}

		.photos {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.ticker a {
			display: none;
		}
	}

	@media (max-width: 30rem) {
		.cinema ol {
			columns: 1;
		}

		.classifieds ul {
			grid-template-columns: minmax(0, 1fr);
		}

		.classifieds .big {
			grid-column: auto;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.plate img,
		.photos img,
		.briefs img {
			transition: none;
		}
	}

	@media print {
		.ticker {
			display: none;
		}

		.vd {
			padding: 0;
			background: none;
		}
	}
</style>
