<script lang="ts">
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import {
		catalog,
		copy,
		formatDate,
		links,
		mission,
		socials,
		videos,
		youtubeEmbed,
		youtubeWatch,
		type Track
	} from '$lib/data/site';
	import { player } from '$lib/player.svelte';
	import { pageTheme } from '$lib/page-theme';
	import VariantSwitch from '$lib/VariantSwitch.svelte';
	import { createRoad, type Road } from '$lib/variants/b/scene';

	// Oldest first: the road starts in August 2022 and ends at the newest single.
	const tracks: Track[] = [...catalog].reverse();
	const years = [...new Set(tracks.map((t) => t.year))].map((year) => ({
		year,
		first: tracks.findIndex((t) => t.year === year),
		tracks: tracks.filter((t) => t.year === year)
	}));

	let driveEl: HTMLElement;
	let canvas: HTMLCanvasElement;
	let listEl: HTMLDialogElement;
	let road: Road | null = null;

	let ready = $state(false);
	let flat = $state(false); // no WebGL: the road becomes a plain list
	let distance = $state(0);
	let total = $state(1);
	let marks = $state<number[]>([]);
	let active = $state(0);
	let cruise = $state(false);
	let hovering = $state(false);
	let screen = $state(0);
	let screenOn = $state(false);

	const started = $derived(distance > 2.5);
	const track = $derived(tracks[active]);
	const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	const span = () => Math.max(1, driveEl.offsetHeight - window.innerHeight);
	const topFor = (i: number) =>
		driveEl.offsetTop + ((road?.distanceFor(i) ?? 0) / (road?.total ?? 1)) * span();

	function sync() {
		if (!road) return;
		const p = Math.max(0, Math.min(1, (window.scrollY - driveEl.offsetTop) / span()));
		distance = p * road.total;
		road.drive(distance);
	}

	function go(index: number, play = false) {
		const i = Math.max(0, Math.min(tracks.length - 1, index));
		if (road) {
			window.scrollTo({ top: topFor(i), behavior: calm() ? 'auto' : 'smooth' });
		}
		if (play) {
			player.listen();
			void player.play(tracks[i]);
		}
	}

	const next = () => go(started ? active + 1 : 0);
	const prev = () => go(active - 1);

	function togglePlay(t: Track) {
		player.listen();
		if (player.isPlaying(t)) cruise = false;
		void player.toggle(t);
	}

	function toggleCruise() {
		cruise = !cruise;
		if (!cruise) return;
		go(started ? active : 0, true);
	}

	// Cruise control: when a preview ends, drive to the next billboard and play it.
	let heard = player.finished;
	$effect(() => {
		const count = player.finished;
		if (count === heard) return;
		heard = count;
		if (!cruise) return;
		if (active + 1 < tracks.length) go(active + 1, true);
		else cruise = false;
	});

	function pickFromList(i: number) {
		listEl.close();
		go(i, true);
	}

	function onCanvasClick(e: MouseEvent) {
		const i = road?.pick(e.clientX, e.clientY) ?? -1;
		if (i >= 0) go(i, true);
	}

	function onCanvasMove(e: PointerEvent) {
		hovering = (road?.pick(e.clientX, e.clientY) ?? -1) >= 0;
	}

	onMount(() => {
		const restoreTheme = pageTheme('#07080c');
		let raf = 0;

		try {
			road = createRoad(
				canvas,
				tracks.map((t) => ({ title: t.title, year: t.year, cover: base + t.cover })),
				{ onActive: (i) => (active = i), reducedMotion: calm() }
			);
			total = road.total;
			marks = years.map((y) => road!.distanceFor(y.first) / road!.total);
			ready = true;
		} catch {
			flat = true;
		}

		const tick = () => {
			raf = requestAnimationFrame(tick);
			road?.pulse(player.level('low'));
		};
		const onResize = () => {
			road?.resize();
			sync();
		};
		const onKey = (e: KeyboardEvent) => {
			if (!road || listEl.open || e.metaKey || e.ctrlKey || e.altKey) return;
			if (window.scrollY > driveEl.offsetTop + span() + 40) return;
			if (e.target instanceof Element && e.target.closest('input, textarea, select')) return;
			if (e.key === 'ArrowRight') {
				e.preventDefault();
				next();
			} else if (e.key === 'ArrowLeft') {
				e.preventDefault();
				prev();
			}
		};
		// In-page links glide to their section.
		const onClick = (e: MouseEvent) => {
			const link = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
			const id = link?.getAttribute('href')?.slice(1);
			const target = id ? document.getElementById(id) : null;
			if (!target) return;
			e.preventDefault();
			target.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
		};

		const io = new IntersectionObserver(([entry]) => road?.setRunning(entry.isIntersecting));
		io.observe(driveEl);

		if (road) {
			raf = requestAnimationFrame(tick);
			window.addEventListener('scroll', sync, { passive: true });
			window.addEventListener('resize', onResize);
			window.addEventListener('keydown', onKey);
			sync();
		}
		document.addEventListener('click', onClick);

		return () => {
			restoreTheme();
			cancelAnimationFrame(raf);
			io.disconnect();
			window.removeEventListener('scroll', sync);
			window.removeEventListener('resize', onResize);
			window.removeEventListener('keydown', onKey);
			document.removeEventListener('click', onClick);
			player.close();
			road?.dispose();
			road = null;
		};
	});
</script>

<svelte:head>
	<link
		href="https://fonts.googleapis.com/css2?family=Overpass:wght@400;600;800;900&family=Overpass+Mono:wght@400;600&display=swap"
		rel="stylesheet"
	/>
</svelte:head>

{#snippet playIcon(on: boolean)}
	<svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true">
		{#if on}
			<rect x="3" y="2" width="3.5" height="12" /><rect x="9.5" y="2" width="3.5" height="12" />
		{:else}
			<path d="M4 2l10 6-10 6z" />
		{/if}
	</svg>
{/snippet}

<div class="vb">
	<a class="skip" href="#drive-in">Skip the drive</a>

	<main>
		<!-- The drive: the page's scroll position is the distance travelled. -->
		<section
			class="drive"
			class:flat
			bind:this={driveEl}
			style:height={flat ? 'auto' : `calc(100svh + ${tracks.length * 42}svh)`}
			aria-label="Every single, as a night drive"
		>
			<div class="stage">
				<canvas
					bind:this={canvas}
					class:ready
					class:hovering
					onclick={onCanvasClick}
					onpointermove={onCanvasMove}
					aria-hidden="true"
				></canvas>

				<header class="top">
					<a class="mark" href="{base}/variant-b/" aria-label="King E, start of the road">
						<img src="{base}/images/logo.png" alt="" width="34" height="34" />
					</a>
					<nav aria-label="Sections">
						<a href="#drive-in">Videos</a>
						<a href="#story">Story</a>
						<a href="#contact">Book</a>
						<button type="button" class="list-open" onclick={() => listEl.showModal()}>
							All {tracks.length} singles
						</button>
					</nav>
				</header>

				<div class="scrim" class:gone={started || flat} aria-hidden="true"></div>
				<div class="intro" class:gone={started && !flat}>
					<p class="kicker">{copy.what}</p>
					<h1>King E</h1>
					<p class="lede">
						Every single he has released is a billboard on this road. Drive it from the first one in
						{tracks[0].year} to the newest.
					</p>
					{#if !flat}
						<p class="hint">
							<button type="button" class="start" onclick={() => go(0)}>Start driving</button>
							<span>or scroll</span>
						</p>
					{/if}
				</div>

				{#if !flat}
					<div class="dash" class:on={started} inert={!started}>
						<article class="sign" aria-live="polite">
							<p class="exit">
								<span>Exit {active + 1}</span> of {tracks.length}
							</p>
							<h2>{track.title}</h2>
							<p class="meta">
								{#if track.feat}<span>with {track.feat}</span>{/if}
								<span>{formatDate(track.released)}</span>
								<span>{track.duration}</span>
							</p>
							<div class="actions">
								<button type="button" class="play" onclick={() => togglePlay(track)}>
									{@render playIcon(player.isPlaying(track))}
									{player.isPlaying(track) ? 'Pause' : 'Play preview'}
								</button>
								<a href={track.appleMusic} target="_blank" rel="noopener noreferrer">Full song</a>
							</div>
							<div class="bar" aria-hidden="true">
								<i style:transform="scaleX({player.isCurrent(track) ? player.progress : 0})"></i>
							</div>
							{#if player.isCurrent(track) && player.failed}
								<p class="fail">The preview would not load. The full song link still works.</p>
							{/if}
						</article>

						<div class="wheel">
							<button type="button" onclick={prev} disabled={active === 0} aria-label="Previous single">
								<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"
									><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="2" /></svg
								>
							</button>
							<button
								type="button"
								class="cruise"
								aria-pressed={cruise}
								onclick={toggleCruise}
								title="Plays every single in order and drives you between them"
							>
								<span class="lamp" aria-hidden="true"></span>
								Cruise
							</button>
							<button
								type="button"
								onclick={next}
								disabled={active === tracks.length - 1}
								aria-label="Next single"
							>
								<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"
									><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" /></svg
								>
							</button>
						</div>
					</div>

					<div class="route" aria-hidden="true">
						<i style:transform="scaleX({distance / total})"></i>
						{#each years as y, i (y.year)}
							<span style:left="{(marks[i] ?? 0) * 100}%">{y.year}</span>
						{/each}
					</div>
				{/if}
			</div>

			{#if flat}
				<!-- Without WebGL the road is a list; everything still plays. -->
				<div class="plain">
					{#each years as y (y.year)}
						<h2>{y.year}</h2>
						<ul>
							{#each y.tracks as t (t.slug)}
								<li>
									<button type="button" onclick={() => togglePlay(t)} aria-pressed={player.isPlaying(t)}>
										<img src="{base}{t.cover}-320.webp" alt="" width="56" height="56" loading="lazy" />
										<span class="t">{t.title}</span>
										<span class="d">{formatDate(t.released)}</span>
									</button>
								</li>
							{/each}
						</ul>
					{/each}
				</div>
			{/if}
		</section>

		<!-- The drive-in: his videos on one screen. -->
		<section id="drive-in" class="drive-in" aria-labelledby="b-videos">
			<div class="head">
				<h2 id="b-videos">The drive-in</h2>
				<p>
					{videos.length} videos from his channel: music videos, lyric videos and live sets. Pick one
					and it plays on the screen.
				</p>
			</div>
			<div class="lot">
				<div class="screen">
					{#if screenOn}
						<iframe
							src={youtubeEmbed(videos[screen].id)}
							title={videos[screen].title}
							allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
							allowfullscreen
						></iframe>
					{:else}
						<button
							type="button"
							class="poster"
							onclick={() => {
								player.pause();
								screenOn = true;
							}}
						>
							<img
								src="{base}/images/videos/{videos[screen].id}.webp"
								alt=""
								width="1280"
								height="720"
								loading="lazy"
							/>
							<span class="go">{@render playIcon(false)} Play {videos[screen].title}</span>
						</button>
					{/if}
				</div>
				<div class="board">
					<h3>Now showing</h3>
					<ol>
						{#each videos as v, i (v.id)}
							<li>
								<button
									type="button"
									aria-current={i === screen ? 'true' : undefined}
									onclick={() => {
										screen = i;
										screenOn = true;
										player.pause();
									}}
								>
									<span class="n">{String(i + 1).padStart(2, '0')}</span>
									<span class="t">{v.title}</span>
									<span class="k">{v.note}</span>
								</button>
							</li>
						{/each}
					</ol>
					<p class="more">
						<a href={youtubeWatch(videos[screen].id)} target="_blank" rel="noopener noreferrer"
							>Open this one on YouTube</a
						>
						<a href={links.youtube} target="_blank" rel="noopener noreferrer">The whole channel</a>
					</p>
				</div>
			</div>
		</section>

		<!-- Rest stop: who is driving. -->
		<section id="story" class="story" aria-labelledby="b-story">
			<div class="head">
				<h2 id="b-story">{mission[0].lead}<br /><em>{mission[0].text}</em></h2>
			</div>
			<ol class="stops">
				{#each mission as stop, i (stop.image)}
					<li>
						<img src="{base}{stop.image}" alt={stop.alt} width="1175" height="1992" loading="lazy" />
						{#if i > 0}
							<div>
								<h3>{stop.lead}</h3>
								<p>{stop.text}</p>
							</div>
						{:else}
							<div>
								<h3>{copy.what}</h3>
								<p>{copy.pitch}</p>
							</div>
						{/if}
					</li>
				{/each}
			</ol>
		</section>

		<!-- The last sign on the road. -->
		<section id="contact" class="contact" aria-labelledby="b-contact">
			<div class="stone" aria-hidden="true">
				<span class="cap">King E</span>
				<span class="place">Bengaluru</span>
				<span class="km">0 <small>km</small></span>
			</div>
			<div class="reach">
				<h2 id="b-contact">You have arrived. Book King E.</h2>
				<p>{copy.booking}</p>
				<ul>
					{#each socials as s (s.key)}
						<li>
							<a href={links[s.key]} target="_blank" rel="noopener noreferrer">
								<span>{s.name}</span>
								<span class="h">{s.does}</span>
							</a>
						</li>
					{/each}
					{#if links.email}
						<li>
							<a href="mailto:{links.email}"><span>Email</span><span class="h">{links.email}</span></a>
						</li>
					{/if}
				</ul>
			</div>
		</section>
	</main>

	<footer>
		<img src="{base}/images/EClan-White.png" alt={copy.label} width="109" height="30" loading="lazy" />
		<p>© {new Date().getFullYear()} King E. Released on {copy.label}.</p>
		<p class="by">
			Site by {copy.studio}
			<img src="{base}/images/nmmd-studio.png" alt="" width="24" height="22" loading="lazy" />
		</p>
	</footer>

	<dialog bind:this={listEl} class="list" aria-labelledby="b-list">
		<header>
			<h2 id="b-list">All {tracks.length} singles</h2>
			<button type="button" onclick={() => listEl.close()}>Close</button>
		</header>
		<p class="note">{copy.previews}</p>
		{#each years as y (y.year)}
			<h3>{y.year}</h3>
			<ol>
				{#each y.tracks as t (t.slug)}
					{@const i = tracks.indexOf(t)}
					<li>
						<button type="button" onclick={() => pickFromList(i)} aria-current={i === active && started ? 'true' : undefined}>
							<img src="{base}{t.cover}-320.webp" alt="" width="44" height="44" loading="lazy" />
							<span class="t">{t.title}{#if t.feat}<small> with {t.feat}</small>{/if}</span>
							<span class="d">{formatDate(t.released)}</span>
						</button>
					</li>
				{/each}
			</ol>
		{/each}
	</dialog>
</div>

<VariantSwitch current="b" />

<style>
	.vb {
		--night: #07080c;
		--asphalt: #0f1116;
		--line: #262a33;
		--white: #f2f4f1;
		--dim: #9aa1ad;
		--green: #0a6a3b;
		--yellow: #ffd21f;
		--red: #ff3b2f;
		background-color: var(--night);
		color: var(--white);
		color-scheme: dark;
		font-family: Overpass, 'Helvetica Neue', Arial, sans-serif;
		font-size: 1.0625rem;
		line-height: 1.5;
	}

	.vb :global(::selection) {
		background-color: var(--yellow);
		color: #111;
	}

	.vb :focus-visible {
		outline: 0.125rem solid var(--yellow);
		outline-offset: 0.1875rem;
	}

	h1,
	h2,
	h3,
	p,
	ol,
	ul {
		margin: 0;
	}

	ol,
	ul {
		padding: 0;
		list-style: none;
	}

	button {
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}

	a {
		color: inherit;
	}

	.skip {
		position: fixed;
		top: 0.5rem;
		left: 0.5rem;
		z-index: 100;
		padding: 0.75rem 1rem;
		background-color: var(--yellow);
		color: #111;
		font-weight: 800;
		transform: translateY(-200%);
	}

	.skip:focus-visible {
		transform: none;
	}

	/* ---- the drive */
	.drive {
		position: relative;
	}

	.stage {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
	}

	.flat .stage {
		position: relative;
		height: auto;
		min-height: 70svh;
	}

	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		opacity: 0;
		transition: opacity 1.2s ease;
	}

	canvas.ready {
		opacity: 1;
	}

	canvas.hovering {
		cursor: pointer;
	}

	.flat canvas {
		display: none;
	}

	.top {
		position: absolute;
		inset: 0 0 auto;
		z-index: 3;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 1rem clamp(1rem, 3vw, 2.5rem);
		padding-right: clamp(2.75rem, 4vw, 3.5rem);
	}

	.mark img {
		display: block;
	}

	.top nav {
		display: flex;
		align-items: center;
		gap: clamp(0.75rem, 2vw, 1.75rem);
		font-weight: 600;
	}

	.top nav a {
		text-decoration: none;
	}

	.top nav a:hover {
		text-decoration: underline;
		text-underline-offset: 0.25em;
	}

	.list-open {
		padding: 0.5rem 0.875rem 0.375rem;
		border: 0.125rem solid var(--white);
		border-radius: 0.375rem;
		background-color: var(--green);
		font-weight: 800;
	}

	.list-open:hover {
		background-color: #0c7d46;
	}

	.scrim {
		position: absolute;
		inset: 0;
		z-index: 1;
		background-image: linear-gradient(90deg, rgb(7 8 12 / 0.82), rgb(7 8 12 / 0.5) 34%, transparent 62%);
		pointer-events: none;
		transition: opacity 0.6s ease;
	}

	.scrim.gone {
		opacity: 0;
	}

	.intro {
		position: absolute;
		z-index: 2;
		left: clamp(1rem, 5vw, 5rem);
		right: clamp(1rem, 5vw, 5rem);
		top: 50%;
		max-width: 34rem;
		transform: translateY(-58%);
		transition:
			opacity 0.5s ease,
			transform 0.7s cubic-bezier(0.22, 1, 0.36, 1),
			visibility 0.5s;
	}

	.intro.gone {
		opacity: 0;
		visibility: hidden;
		transform: translateY(-70%);
	}

	.flat .intro {
		position: relative;
		top: auto;
		left: auto;
		right: auto;
		padding: 8rem clamp(1rem, 5vw, 5rem) 3rem;
		transform: none;
	}

	.kicker {
		font-family: 'Overpass Mono', ui-monospace, monospace;
		font-size: 0.875rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--yellow);
	}

	h1 {
		margin-top: 0.25rem;
		font-size: clamp(4.5rem, 15vw, 11rem);
		font-weight: 900;
		letter-spacing: -0.045em;
		line-height: 0.86;
		text-shadow: 0 0 3rem rgb(7 8 12 / 0.8);
	}

	.lede {
		margin-top: 1.5rem;
		max-width: 27rem;
		font-size: 1.1875rem;
		text-wrap: pretty;
		text-shadow: 0 0 1.5rem var(--night);
	}

	.hint {
		display: flex;
		align-items: center;
		gap: 0.875rem;
		margin-top: 1.75rem;
		color: var(--dim);
	}

	.start {
		padding: 0.875rem 1.25rem 0.6875rem;
		border-radius: 0.375rem;
		background-color: var(--yellow);
		color: #111;
		font-weight: 800;
	}

	.start:hover {
		background-color: #ffe062;
	}

	.dash {
		position: absolute;
		z-index: 2;
		left: clamp(1rem, 3vw, 2.5rem);
		right: clamp(1rem, 3vw, 2.5rem);
		bottom: 2.75rem;
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 1rem;
		opacity: 0;
		transform: translateY(1.5rem);
		pointer-events: none;
		transition:
			opacity 0.45s ease,
			transform 0.6s cubic-bezier(0.22, 1, 0.36, 1);
	}

	.dash.on {
		opacity: 1;
		transform: none;
	}

	.dash.on > * {
		pointer-events: auto;
	}

	/* A highway sign: green field, white keyline, yellow exit tab. */
	.sign {
		position: relative;
		width: min(100%, 25rem);
		padding: 1.125rem 1.25rem 1.25rem;
		border-radius: 0.625rem;
		background-color: var(--green);
		box-shadow:
			inset 0 0 0 0.1875rem var(--green),
			inset 0 0 0 0.3125rem var(--white),
			0 1.25rem 3rem rgb(0 0 0 / 0.55);
	}

	.exit {
		font-family: 'Overpass Mono', ui-monospace, monospace;
		font-size: 0.8125rem;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}

	.exit span {
		display: inline-block;
		margin-right: 0.25rem;
		padding: 0.1875rem 0.5rem 0.0625rem;
		border-radius: 0.1875rem;
		background-color: var(--yellow);
		color: #111;
		font-weight: 600;
	}

	.sign h2 {
		margin-top: 0.625rem;
		font-size: clamp(1.75rem, 3.4vw, 2.375rem);
		font-weight: 800;
		letter-spacing: -0.02em;
		line-height: 1.02;
		text-wrap: balance;
	}

	.meta {
		display: flex;
		flex-wrap: wrap;
		gap: 0 1.125rem;
		margin-top: 0.375rem;
		font-size: 0.9375rem;
		color: #d5eadd;
	}

	.meta span + span {
		position: relative;
	}

	.meta span + span::before {
		content: '';
		position: absolute;
		left: -0.6875rem;
		top: 0.5em;
		width: 0.25rem;
		height: 0.25rem;
		border-radius: 50%;
		background-color: currentColor;
	}

	.actions {
		display: flex;
		align-items: center;
		gap: 1.125rem;
		margin-top: 1rem;
		font-weight: 600;
	}

	.play {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-width: 9.75rem;
		padding: 0.6875rem 1rem 0.5rem;
		border-radius: 0.3125rem;
		background-color: var(--white);
		color: #06331d;
		font-weight: 800;
	}

	.play svg {
		margin-top: -0.1875rem;
	}

	.play:hover {
		background-color: #fff;
	}

	.play:active,
	.start:active,
	.wheel button:active {
		transform: translateY(1px);
	}

	.bar {
		height: 0.1875rem;
		margin-top: 1rem;
		background-color: rgb(255 255 255 / 0.22);
	}

	.bar i,
	.route i {
		display: block;
		height: 100%;
		background-color: var(--yellow);
		transform-origin: left;
	}

	.fail {
		margin-top: 0.625rem;
		font-size: 0.9375rem;
	}

	.wheel {
		display: flex;
		flex: none;
		border: 0.0625rem solid var(--line);
		border-radius: 0.5rem;
		background-color: rgb(15 17 22 / 0.86);
		backdrop-filter: blur(0.5rem);
	}

	.wheel button {
		display: grid;
		place-items: center;
		min-width: 3rem;
		height: 3rem;
	}

	.wheel button:hover:not(:disabled) {
		background-color: rgb(255 255 255 / 0.08);
	}

	.wheel button:disabled {
		opacity: 0.35;
		cursor: default;
	}

	.wheel .cruise {
		display: inline-flex;
		gap: 0.5rem;
		padding: 0.1875rem 1rem 0;
		border-inline: 0.0625rem solid var(--line);
		font-weight: 800;
	}

	.lamp {
		width: 0.5rem;
		height: 0.5rem;
		margin-top: -0.1875rem;
		border-radius: 50%;
		background-color: #4a505c;
	}

	.cruise[aria-pressed='true'] .lamp {
		background-color: var(--red);
		box-shadow: 0 0 0.75rem var(--red);
	}

	.route {
		position: absolute;
		inset: auto 0 0;
		z-index: 2;
		height: 0.25rem;
		background-color: rgb(255 255 255 / 0.12);
	}

	.route span {
		position: absolute;
		bottom: 0.5rem;
		padding-left: 0.375rem;
		border-left: 0.0625rem solid rgb(255 255 255 / 0.4);
		font-family: 'Overpass Mono', ui-monospace, monospace;
		font-size: 0.75rem;
		line-height: 1.1;
		color: var(--dim);
	}

	.plain {
		padding: 0 clamp(1rem, 5vw, 5rem) 4rem;
	}

	.plain h2 {
		margin: 2rem 0 0.5rem;
		font-family: 'Overpass Mono', ui-monospace, monospace;
		font-size: 0.875rem;
		color: var(--yellow);
	}

	.plain ul {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 20rem), 1fr));
		gap: 0 2rem;
	}

	.plain button,
	.list li button {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: 0.875rem;
		width: 100%;
		padding: 0.5rem 0;
		border-bottom: 0.0625rem solid var(--line);
		text-align: left;
	}

	.plain .t,
	.list .t {
		font-weight: 600;
	}

	.plain .d,
	.list .d {
		font-family: 'Overpass Mono', ui-monospace, monospace;
		font-size: 0.8125rem;
		color: var(--dim);
	}

	/* ---- sections after the road */
	.drive-in,
	.story {
		padding: clamp(4rem, 10vw, 8rem) clamp(1rem, 5vw, 5rem);
		border-top: 0.0625rem solid var(--line);
	}

	.head {
		max-width: 44rem;
	}

	.head h2 {
		font-size: clamp(2.5rem, 7vw, 5rem);
		font-weight: 900;
		letter-spacing: -0.035em;
		line-height: 0.95;
		text-wrap: balance;
	}

	.head h2 em {
		font-style: normal;
		color: var(--yellow);
	}

	.head p {
		margin-top: 1rem;
		max-width: 32rem;
		color: var(--dim);
		text-wrap: pretty;
	}

	.lot {
		display: grid;
		grid-template-columns: minmax(0, 1.7fr) minmax(17rem, 1fr);
		gap: clamp(1.5rem, 3vw, 3rem);
		margin-top: clamp(2rem, 4vw, 3.5rem);
	}

	.screen {
		position: sticky;
		top: 1.5rem;
		align-self: start;
		aspect-ratio: 16 / 9;
		background-color: #000;
		box-shadow: 0 0 6rem rgb(120 150 255 / 0.12);
	}

	.screen iframe,
	.poster,
	.poster img {
		display: block;
		width: 100%;
		height: 100%;
		border: 0;
	}

	.poster {
		position: relative;
		padding: 0;
	}

	.poster img {
		object-fit: cover;
	}

	.go {
		position: absolute;
		left: 1rem;
		bottom: 1rem;
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.6875rem 1rem 0.5rem;
		border-radius: 0.3125rem;
		background-color: var(--yellow);
		color: #111;
		font-weight: 800;
	}

	.go :global(svg) {
		margin-top: -0.1875rem;
	}

	.board h3 {
		font-family: 'Overpass Mono', ui-monospace, monospace;
		font-size: 0.8125rem;
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--yellow);
	}

	.board ol {
		margin-top: 0.5rem;
		border-top: 0.0625rem solid var(--line);
	}

	.board li button {
		display: grid;
		grid-template-columns: 2rem minmax(0, 1fr);
		column-gap: 0.5rem;
		width: 100%;
		padding: 0.6875rem 0.5rem 0.5rem;
		border-bottom: 0.0625rem solid var(--line);
		text-align: left;
	}

	.board li button:hover {
		background-color: var(--asphalt);
	}

	.board li button[aria-current] {
		background-color: var(--white);
		color: #111;
	}

	.board .n {
		grid-row: span 2;
		padding-top: 0.125rem;
		font-family: 'Overpass Mono', ui-monospace, monospace;
		font-size: 0.8125rem;
		opacity: 0.6;
	}

	.board .t {
		font-weight: 800;
		line-height: 1.25;
	}

	.board .k {
		font-size: 0.9375rem;
		opacity: 0.68;
	}

	.more {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1.5rem;
		margin-top: 1rem;
		font-weight: 600;
	}

	.stops {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: clamp(1rem, 2vw, 2rem);
		margin-top: clamp(2rem, 5vw, 4rem);
	}

	.stops img {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 4 / 5;
		object-fit: cover;
		object-position: top;
	}

	.stops h3 {
		margin-top: 1rem;
		font-size: 1.25rem;
		font-weight: 800;
		line-height: 1.2;
	}

	.stops p {
		margin-top: 0.375rem;
		color: #c3c8d1;
		text-wrap: pretty;
	}

	.contact {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: center;
		gap: clamp(2rem, 6vw, 6rem);
		padding: clamp(4rem, 10vw, 8rem) clamp(1rem, 5vw, 5rem);
		background-color: var(--yellow);
		color: #111;
	}

	.contact :focus-visible {
		outline-color: #111;
	}

	/* A roadside milestone: yellow cap, white body. */
	.stone {
		display: grid;
		justify-items: center;
		width: clamp(11rem, 20vw, 16rem);
		border: 0.25rem solid #111;
		border-radius: 50% 50% 0.5rem 0.5rem / 28% 28% 0.5rem 0.5rem;
		background-color: var(--white);
		overflow: hidden;
		text-align: center;
		text-transform: uppercase;
		font-weight: 900;
		line-height: 1;
	}

	.cap {
		width: 100%;
		padding: 2.75rem 0.5rem 1rem;
		border-bottom: 0.25rem solid #111;
		background-color: #f5b400;
		font-size: 1.5rem;
	}

	.place {
		padding-top: 1.25rem;
		font-size: 1.25rem;
		letter-spacing: 0.04em;
	}

	.km {
		padding: 0.5rem 0 1.5rem;
		font-size: clamp(4rem, 8vw, 6rem);
	}

	.km small {
		font-size: 1.25rem;
	}

	.reach h2 {
		max-width: 36rem;
		font-size: clamp(2.25rem, 5.5vw, 4.25rem);
		font-weight: 900;
		letter-spacing: -0.035em;
		line-height: 0.98;
		text-wrap: balance;
	}

	.reach p {
		margin-top: 1rem;
		max-width: 30rem;
		font-size: 1.1875rem;
		text-wrap: pretty;
	}

	.reach ul {
		margin-top: 2rem;
		max-width: 34rem;
		border-top: 0.125rem solid #111;
	}

	.reach li a {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.875rem 0 0.625rem;
		border-bottom: 0.125rem solid #111;
		font-size: 1.25rem;
		font-weight: 800;
		text-decoration: none;
	}

	.reach li a:hover {
		padding-inline: 0.75rem;
		background-color: #111;
		color: var(--yellow);
	}

	.reach .h {
		font-variant-ligatures: none;
		font-family: 'Overpass Mono', ui-monospace, monospace;
		font-size: 0.9375rem;
		font-weight: 400;
		align-self: center;
	}

	footer {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 1rem 2rem;
		padding: 2rem clamp(1rem, 5vw, 5rem) 2.5rem;
		font-size: 0.9375rem;
		color: var(--dim);
	}

	footer img {
		display: block;
	}

	.by {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	/* ---- the full list */
	.list {
		width: min(100%, 30rem);
		max-width: none;
		height: 100dvh;
		max-height: none;
		margin: 0 0 0 auto;
		padding: 1.25rem 1.5rem 3rem;
		border: 0;
		border-left: 0.0625rem solid var(--line);
		background-color: var(--asphalt);
		color: var(--white);
		overscroll-behavior: contain;
	}

	.list::backdrop {
		background-color: rgb(4 5 8 / 0.7);
	}

	.list header {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
	}

	.list h2 {
		font-size: 1.75rem;
		font-weight: 900;
		letter-spacing: -0.02em;
	}

	.list header button {
		font-weight: 600;
		text-decoration: underline;
		text-underline-offset: 0.25em;
	}

	.note {
		margin-top: 0.5rem;
		font-size: 0.9375rem;
		color: var(--dim);
	}

	.list h3 {
		margin: 1.75rem 0 0.25rem;
		font-family: 'Overpass Mono', ui-monospace, monospace;
		font-size: 0.8125rem;
		font-weight: 600;
		letter-spacing: 0.08em;
		color: var(--yellow);
	}

	.list li button:hover .t,
	.plain button:hover .t {
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	.list li button[aria-current] .t {
		color: var(--yellow);
	}

	.list small {
		margin-left: 0.375rem;
		font-size: 0.875rem;
		font-weight: 400;
		color: var(--dim);
	}

	@media (max-width: 62rem) {
		.lot {
			grid-template-columns: minmax(0, 1fr);
		}

		.screen {
			position: static;
		}

		.stops {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (max-width: 40rem) {
		.top nav a {
			display: none;
		}

		.intro {
			top: 46%;
		}

		.scrim {
			background-image: linear-gradient(
				180deg,
				transparent 12%,
				rgb(7 8 12 / 0.8) 30%,
				rgb(7 8 12 / 0.8) 60%,
				transparent 84%
			);
		}

		.route span:last-of-type {
			display: none;
		}

		.dash {
			flex-direction: column-reverse;
			align-items: stretch;
			bottom: 2.25rem;
			gap: 0.625rem;
		}

		.sign {
			width: auto;
		}

		.wheel {
			align-self: flex-end;
		}

		.stops {
			grid-template-columns: minmax(0, 1fr);
		}

		.stops li {
			display: grid;
			grid-template-columns: 38% minmax(0, 1fr);
			gap: 1rem;
			align-items: start;
		}

		.stops h3 {
			margin-top: 0;
		}

		.contact {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.intro,
		.dash,
		canvas {
			transition: none;
		}
	}
</style>
