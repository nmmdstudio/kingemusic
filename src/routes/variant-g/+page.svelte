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
	import Grain from '$lib/Grain.svelte';
	import VariantSwitch from '$lib/VariantSwitch.svelte';
	import { createBeat } from '$lib/variants/g/beat';
	import { CAMERAS, createShow, type Show } from '$lib/variants/g/show';
	import { loadCast, type Cast } from '$lib/variants/g/crowd';
	import { loadStars, type Stars } from '$lib/variants/g/artist';

	// The set runs newest first: he opens with the latest single and works
	// back to the one that started it.
	const tracks: Track[] = catalog;
	const years = [...new Set(tracks.map((t) => t.year))].map((year) => ({
		year,
		tracks: tracks.filter((t) => t.year === year)
	}));

	let stageEl: HTMLElement;
	let canvas: HTMLCanvasElement;
	let show: Show | null = null;

	let ready = $state(false);
	let flat = $state(false); // no WebGL: the stage becomes a photograph
	let started = $state(false);
	let active = $state(0);
	let camera = $state(0);
	let auto = $state(false);
	let noise = $state(false);
	let screen = $state(0);
	let screenOn = $state(false);

	const track = $derived(tracks[active]);
	const live = $derived(player.isPlaying(track));
	const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	function perform(index: number) {
		active = (index + tracks.length) % tracks.length;
		show?.setSong(active);
		player.listen();
		void player.play(tracks[active]);
	}

	function start(withSound: boolean) {
		started = true;
		show?.setCamera(camera);
		setAuto(!calm());
		show?.setSong(active);
		if (withSound) perform(active);
		canvas.focus({ preventScroll: true });
	}

	function togglePlay() {
		player.listen();
		show?.setSong(active);
		void player.toggle(track);
	}

	function setAuto(on: boolean) {
		auto = on;
		show?.setAuto(on);
	}

	function cut(index: number) {
		setAuto(false);
		camera = index;
		show?.setCamera(index);
	}

	let noiseTimer = 0;
	function makeNoise() {
		show?.cheer();
		noise = true;
		clearTimeout(noiseTimer);
		noiseTimer = window.setTimeout(() => (noise = false), 3400);
	}

	// Picked from the setlist further down the page: back up to the stage.
	function pick(index: number) {
		if (index === active && player.isCurrent(track)) return togglePlay();
		if (!started) {
			started = true;
			show?.setCamera(camera);
			setAuto(!calm());
		}
		perform(index);
		stageEl.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
	}

	// When a preview ends the crowd gets its say, then he goes into the next one.
	let heard = player.finished;
	$effect(() => {
		const count = player.finished;
		if (count === heard) return;
		heard = count;
		if (!started) return;
		makeNoise();
		perform(active + 1);
	});

	onMount(() => {
		const restoreTheme = pageTheme('#06050b');
		let inView = true;
		let gone = false;

		const beat = createBeat({
			playing: () => player.playing,
			kick: () => player.kick(),
			level: () => player.level()
		});

		const light = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 700;
		let cast: Cast | undefined;
		const build = (loaded?: Cast, stars?: Stars) => {
			cast = loaded;
			if (gone || !cast || !stars) {
				cast?.dispose();
				if (!gone) flat = true;
				return;
			}
			try {
				show = createShow(canvas, cast, stars, {
					songs: tracks.map((t) => ({ title: t.title, cover: `${base}${t.cover}-900.webp` })),
					photos: [1, 4, 2, 3].map((n) => `${base}/images/events-card-${n}.webp`),
					pulse: beat.pulse,
					tick: beat.update,
					spectrum: (size) => player.spectrum(size),
					onCut: (index) => (camera = index),
					light,
					reducedMotion: calm()
				});
				ready = true;
			} catch {
				flat = true;
			}
		};
		// the wall is lettered in the page's own typeface, so wait for it (briefly)
		// and the people in the field are loaded and taught their dances first
		void Promise.all([
			loadCast(base, light),
			loadStars(base),
			Promise.race([
				document.fonts.load('900 100px Unbounded'),
				new Promise((done) => setTimeout(done, 1500))
			]).catch(() => null)
		]).then(
			([loaded, stars]) => build(loaded, stars),
			() => build()
		);

		const onKey = (e: KeyboardEvent) => {
			if (!started || !inView || e.metaKey || e.ctrlKey || e.altKey) return;
			const onControl = e.target instanceof Element && e.target.closest('input, textarea, select, button, a, iframe');
			if (onControl && (e.key === ' ' || e.key === 'Enter')) return;
			const n = Number(e.key);
			if (n >= 1 && n <= CAMERAS.length) cut(n - 1);
			else if (e.key === 'a' || e.key === 'A' || e.key === '0') setAuto(!auto);
			else if (e.key === ' ') togglePlay();
			else if (e.key === 'ArrowRight') perform(active + 1);
			else if (e.key === 'ArrowLeft') perform(active - 1);
			else if (e.key === 'n' || e.key === 'N') makeNoise();
			else return;
			e.preventDefault();
		};
		const onMove = (e: PointerEvent) => {
			if (e.pointerType !== 'mouse') return;
			const box = stageEl.getBoundingClientRect();
			show?.glance(((e.clientX - box.left) / box.width) * 2 - 1, ((e.clientY - box.top) / box.height) * 2 - 1);
		};
		const onClick = (e: MouseEvent) => {
			const link = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
			const id = link?.getAttribute('href')?.slice(1);
			const target = id ? document.getElementById(id) : null;
			if (!target) return;
			e.preventDefault();
			target.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
		};
		// The show only runs while it is on screen.
		const io = new IntersectionObserver(
			([entry]) => {
				inView = entry.intersectionRatio > 0.5;
				show?.setRunning(entry.isIntersecting);
			},
			{ threshold: [0, 0.5, 1] }
		);
		io.observe(stageEl);

		const onResize = () => show?.resize();
		window.addEventListener('resize', onResize);
		window.addEventListener('keydown', onKey);
		stageEl.addEventListener('pointermove', onMove);
		document.addEventListener('click', onClick);

		return () => {
			gone = true;
			restoreTheme();
			clearTimeout(noiseTimer);
			io.disconnect();
			window.removeEventListener('resize', onResize);
			window.removeEventListener('keydown', onKey);
			stageEl.removeEventListener('pointermove', onMove);
			document.removeEventListener('click', onClick);
			player.close();
			show?.dispose();
			cast?.dispose();
			show = null;
		};
	});
</script>

<svelte:head>
	<link
		href="https://fonts.googleapis.com/css2?family=Unbounded:wght@400;600;800;900&family=Hanken+Grotesk:wght@400;500;700&display=swap"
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

{#snippet skipIcon(back: boolean)}
	<svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true" style:transform={back ? 'scaleX(-1)' : undefined}>
		<path d="M2 2l8 6-8 6z" /><rect x="11" y="2" width="2.5" height="12" />
	</svg>
{/snippet}

<div class="g">
	<main>
		<section
			id="stage"
			class="stage"
			class:flat
			class:ready
			class:started
			bind:this={stageEl}
			aria-label="King E on stage in front of a crowd that moves to the song that is playing"
		>
			<canvas bind:this={canvas} tabindex="-1" aria-hidden="true"></canvas>
			{#if flat}
				<img class="still" src="{base}/images/events-card-1.webp" alt={mission[1].alt} width="1175" height="1992" />
			{/if}
			<div class="scrim" aria-hidden="true"></div>

			<header class="top">
				<p class="mark">King E</p>
				<p class="feed" aria-live="off">
					<span class="lamp" class:on={player.playing}></span>
					<span>{player.playing ? 'Live' : 'Standing by'}</span>
					{#if !flat && started}
						<span class="cam">Cam {camera + 1}<i>{CAMERAS[camera]}</i></span>
					{/if}
				</p>
				<nav aria-label="On this page">
					<a href="#setlist">Setlist</a>
					<a href="#videos">Videos</a>
					<a href="#story">Story</a>
					<a href="#book">Book him</a>
				</nav>
			</header>

			{#if !started}
				<div class="intro">
					<p class="kicker">{copy.label} presents</p>
					<h1>King E <span>live in Bengaluru</span></h1>
					<p class="lede">
						One stage, a few thousand people, and all {tracks.length} of his singles. The crowd jumps
						to the beat of whatever is playing, and the lights take their colour from its cover.
					</p>
					<div class="go">
						<button type="button" class="primary" onclick={() => start(true)}>
							{@render playIcon(false)} Start the show
						</button>
						<button type="button" onclick={() => start(false)}>
							{flat ? 'Stay quiet for now' : 'Just look around'}
						</button>
					</div>
					<p class="small">Sound on. Each song is a 30-second preview.</p>
				</div>
			{:else}
				<div class="desk">
					<div class="now">
						<img src="{base}{track.cover}-320.webp" alt="" width="64" height="64" />
						<div class="what">
							<p class="state">{live ? 'Now performing' : !player.isCurrent(track) ? 'Up next' : player.failed ? 'No preview for this one' : 'Paused'}</p>
							<p class="title">{track.title}</p>
							<p class="meta">
								{#if track.feat}with {track.feat} · {/if}<span class="when">{formatDate(track.released)} · </span>
								<a href={track.appleMusic} target="_blank" rel="noopener noreferrer">Full song</a>
							</p>
						</div>
						<div class="transport">
							<button type="button" onclick={() => perform(active - 1)} aria-label="Previous song">
								{@render skipIcon(true)}
							</button>
							<button type="button" class="play" onclick={togglePlay} aria-label={live ? 'Pause' : 'Play'}>
								{@render playIcon(live)}
							</button>
							<button type="button" onclick={() => perform(active + 1)} aria-label="Next song">
								{@render skipIcon(false)}
							</button>
						</div>
						<div class="bar" aria-hidden="true">
							<span style:transform="scaleX({player.isCurrent(track) ? player.progress : 0})"></span>
						</div>
						<p class="count">{String(active + 1).padStart(2, '0')} / {tracks.length}</p>
					</div>

					{#if !flat}
					<div class="mixer">
						<button type="button" class="noise" class:on={noise} onclick={makeNoise} aria-label="Make some noise">
							<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
								<path d="M5 17V8M10 17V3M15 17V8M2 12v5M18 12v5" />
							</svg>
							<span class="long">{noise ? 'Hands up' : 'Make some noise'}</span>
							<span class="short">{noise ? 'Hands up' : 'Noise'}</span>
						</button>
							<div class="cams" role="group" aria-label="Camera">
								{#each CAMERAS as name, i (name)}
									<button
										type="button"
										aria-pressed={camera === i}
										aria-label="Camera {i + 1}: {name}"
										title={name}
										onclick={() => cut(i)}
									>
										{i + 1}<span>{name}</span>
									</button>
								{/each}
								<button type="button" class="auto" aria-pressed={auto} onclick={() => setAuto(!auto)} title="Cut between the cameras on the beat">
									Auto
								</button>
							</div>
					</div>
					{/if}
				</div>
			{/if}
		</section>

		<!-- Everything he has released, in the order he plays it tonight. -->
		<section id="setlist" class="setlist" aria-labelledby="g-setlist">
			<div class="head">
				<p class="kicker">Tonight</p>
				<h2 id="g-setlist">The setlist</h2>
				<p>
					Everything he has put out, newest first: {copy.count.toLowerCase()}. Pick one and the stage
					takes it from there. {copy.previews}
				</p>
			</div>
			{#each years as y (y.year)}
				<div class="year">
					<h3>{y.year}</h3>
					<ol>
						{#each y.tracks as t (t.slug)}
							{@const i = tracks.indexOf(t)}
							<li>
								<button type="button" onclick={() => pick(i)} aria-current={i === active && started ? 'true' : undefined}>
									<span class="n">{String(i + 1).padStart(2, '0')}</span>
									<img src="{base}{t.cover}-320.webp" alt="" width="48" height="48" loading="lazy" />
									<span class="t">{t.title}{#if t.feat}<small>with {t.feat}</small>{/if}</span>
									<span class="d">{formatDate(t.released)}</span>
									<span class="p">{@render playIcon(player.isPlaying(t))}</span>
								</button>
							</li>
						{/each}
					</ol>
				</div>
			{/each}
		</section>

		<!-- The big screen: his videos. -->
		<section id="videos" class="videos" aria-labelledby="g-videos">
			<div class="head">
				<p class="kicker">On the big screen</p>
				<h2 id="g-videos">The real footage</h2>
				<p>
					{videos.length} videos from his channel: music videos, lyric videos and sets filmed in rooms
					with real people in them.
				</p>
			</div>
			<div class="wall">
				<div class="tube">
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
							onclick={() => {
								player.pause();
								screenOn = true;
							}}
						>
							<img src="{base}/images/videos/{videos[screen].id}.webp" alt="" width="1280" height="720" loading="lazy" />
							<span>{@render playIcon(false)} Play {videos[screen].title}</span>
						</button>
					{/if}
				</div>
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
								<img src="{base}/images/videos/{v.id}.webp" alt="" width="1280" height="720" loading="lazy" />
								<span class="t">{v.title}</span>
								<span class="k">{v.note}</span>
							</button>
						</li>
					{/each}
				</ol>
			</div>
			<p class="more">
				<a href={youtubeWatch(videos[screen].id)} target="_blank" rel="noopener noreferrer">Open this one on YouTube</a>
				<a href={links.youtube} target="_blank" rel="noopener noreferrer">The whole channel</a>
			</p>
		</section>

		<!-- Backstage: who he is. -->
		<section id="story" class="story" aria-labelledby="g-story">
			<div class="head">
				<p class="kicker">Backstage</p>
				<h2 id="g-story">{mission[0].lead} <em>{mission[0].text}</em></h2>
			</div>
			<ol>
				{#each mission as stop, i (stop.image)}
					<li>
						<img src="{base}{stop.image}" alt={stop.alt} width="1175" height="1992" loading="lazy" />
						<div>
							<h3>{i > 0 ? stop.lead : 'Who is on stage'}</h3>
							<p>{i > 0 ? stop.text : copy.pitch}</p>
						</div>
					</li>
				{/each}
			</ol>
		</section>

		<!-- The real thing. -->
		<section id="book" class="book" aria-labelledby="g-book">
			<div class="head">
				<p class="kicker">After the show</p>
				<h2 id="g-book">This crowd is drawn. Book him and get a real one.</h2>
				<p>{copy.booking}</p>
			</div>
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
		</section>
	</main>

	<footer>
		<img src="{base}/images/EClan-White.png" alt={copy.label} width="109" height="30" loading="lazy" />
		<p>
			© {new Date().getFullYear()} King E. Released on {copy.label}. The stage is built for this
			page and the figure on it is a character, not a likeness; the photographs on the screens are
			from his own shows. Characters by
			<a href="https://quaternius.com" target="_blank" rel="noopener noreferrer">Quaternius</a>
			(CC0).
		</p>
		<p class="by">
			Site by {copy.studio}
			<img src="{base}/images/nmmd-studio.png" alt="" width="24" height="22" loading="lazy" />
		</p>
	</footer>
</div>

<Grain strength={0.32} />
<VariantSwitch current="g" />

<style>
	.g {
		--ink: #f4f0e8;
		--dim: rgb(244 240 232 / 0.64);
		--line: rgb(244 240 232 / 0.14);
		--night: #06050b;
		--amber: #ffb327;
		--glass: rgb(10 9 18 / 0.58);
		--display: 'Unbounded', 'Arial Black', sans-serif;
		--text: 'Hanken Grotesk', system-ui, sans-serif;
		--edge: clamp(14px, 3.2vw, 44px);
		min-height: 100vh;
		background-color: var(--night);
		color: var(--ink);
		font-family: var(--text);
		font-size: 16px;
		line-height: 1.5;
		-webkit-font-smoothing: antialiased;
	}

	.g :global(*) {
		box-sizing: border-box;
	}

	.g :where(p, h1, h2, h3, ol, ul) {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.g button {
		font: inherit;
		color: inherit;
		background: none;
		border: 0;
		padding: 0;
		cursor: pointer;
	}

	.g a {
		color: inherit;
	}

	.g :is(a, button):focus-visible {
		outline: 2px solid var(--amber);
		outline-offset: 3px;
	}

	.g img {
		display: block;
		max-width: 100%;
	}

	/* ---- the stage ---- */
	.stage {
		position: relative;
		height: 100vh;
		height: 100svh;
		min-height: 380px;
		overflow: hidden;
		background:
			radial-gradient(120% 70% at 50% 62%, #241a4a 0%, transparent 62%),
			var(--night);
		isolation: isolate;
	}

	.stage canvas,
	.stage .still {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		outline: none;
	}

	.stage canvas {
		opacity: 0;
		transition: opacity 1.2s ease;
	}

	.stage.ready canvas {
		opacity: 1;
	}

	.stage.flat canvas {
		display: none;
	}

	.stage .still {
		object-fit: cover;
		object-position: 50% 22%;
		filter: saturate(0.8) contrast(1.05);
	}

	/* keeps the words readable over whatever the lights are doing */
	.scrim {
		position: absolute;
		inset: 0;
		background:
			linear-gradient(to bottom, rgb(6 5 11 / 0.7), transparent 22%),
			linear-gradient(to right, rgb(6 5 11 / 0.55), transparent 55%),
			linear-gradient(to top, rgb(6 5 11 / 0.92), rgb(6 5 11 / 0.5) 26%, transparent 58%);
		pointer-events: none;
		transition: opacity 0.8s ease;
	}

	.stage.started .scrim {
		opacity: 0.62;
	}

	.top {
		position: absolute;
		inset: 0 0 auto;
		display: flex;
		align-items: center;
		gap: 14px 22px;
		padding: 16px calc(var(--edge) + 34px) 0 var(--edge);
	}

	.mark {
		font-family: var(--display);
		font-weight: 900;
		font-size: 17px;
		letter-spacing: -0.02em;
		text-transform: uppercase;
	}

	.feed {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 5px 10px 5px 8px;
		border: 1px solid var(--line);
		border-radius: 999px;
		background-color: var(--glass);
		backdrop-filter: blur(14px) saturate(1.4);
		-webkit-backdrop-filter: blur(14px) saturate(1.4);
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		white-space: nowrap;
	}

	.lamp {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background-color: rgb(244 240 232 / 0.3);
	}

	.lamp.on {
		background-color: #ff3b3b;
		box-shadow: 0 0 10px #ff3b3b;
		animation: g-blink 1.3s steps(2, jump-none) infinite;
	}

	@keyframes g-blink {
		50% {
			opacity: 0.35;
		}
	}

	.cam {
		padding-left: 9px;
		border-left: 1px solid var(--line);
		color: var(--dim);
	}

	.cam i {
		margin-left: 7px;
		font-style: normal;
		color: var(--ink);
	}

	.top nav {
		display: flex;
		gap: 4px;
		margin-left: auto;
	}

	.top nav a {
		padding: 7px 11px;
		border-radius: 999px;
		font-size: 14px;
		font-weight: 500;
		text-decoration: none;
		transition: background-color 0.2s ease;
	}

	.top nav a:hover {
		background-color: rgb(244 240 232 / 0.12);
	}

	/* ---- before the show ---- */
	.intro {
		position: absolute;
		inset: auto 0 0;
		padding: 0 calc(var(--edge) + 34px) clamp(20px, 5vh, 52px) var(--edge);
		max-width: 1080px;
		animation: g-up 0.9s cubic-bezier(0.2, 0.7, 0.2, 1) both;
	}

	@keyframes g-up {
		from {
			opacity: 0;
			transform: translateY(18px);
		}
	}

	.kicker {
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--amber);
	}

	.intro h1 {
		margin-top: 10px;
		font-family: var(--display);
		font-weight: 900;
		font-size: clamp(44px, 10.5vw, 148px);
		line-height: 0.9;
		letter-spacing: -0.045em;
		text-transform: uppercase;
	}

	.intro h1 span {
		display: block;
		margin-top: 0.42em;
		font-weight: 400;
		font-size: 0.23em;
		line-height: 1.1;
		letter-spacing: 0.02em;
	}

	.lede {
		max-width: 54ch;
		margin-top: 22px;
		font-size: clamp(15px, 1.25vw, 18px);
		color: var(--dim);
		text-wrap: pretty;
	}

	.go {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		margin-top: 22px;
	}

	.g .go button {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		min-height: 48px;
		padding: 0 22px;
		border: 1px solid rgb(244 240 232 / 0.3);
		border-radius: 999px;
		background-color: var(--glass);
		backdrop-filter: blur(14px);
		-webkit-backdrop-filter: blur(14px);
		font-weight: 700;
		font-size: 15px;
		transition:
			transform 0.2s ease,
			background-color 0.2s ease;
	}

	.g .go button:hover {
		background-color: rgb(244 240 232 / 0.16);
	}

	.g .go button:active {
		transform: scale(0.97);
	}

	.g .go .primary {
		border-color: var(--amber);
		background-color: var(--amber);
		color: #140c00;
	}

	.g .go .primary:hover {
		background-color: #ffc552;
	}

	.small {
		margin-top: 12px;
		font-size: 13px;
		color: var(--dim);
	}

	/* ---- during it: the vision mixer's desk ---- */
	.desk {
		position: absolute;
		inset: auto 0 0;
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 12px;
		padding: 0 calc(var(--edge) + 34px) clamp(12px, 3vh, 28px) var(--edge);
		pointer-events: none;
		animation: g-up 0.7s cubic-bezier(0.2, 0.7, 0.2, 1) both;
	}

	.desk > * {
		pointer-events: auto;
	}

	.now,
	.cams,
	.g .noise {
		border: 1px solid var(--line);
		background-color: var(--glass);
		backdrop-filter: blur(18px) saturate(1.5);
		-webkit-backdrop-filter: blur(18px) saturate(1.5);
	}

	.now {
		position: relative;
		display: grid;
		grid-template-columns: 64px minmax(0, 1fr) auto;
		align-items: center;
		gap: 0 14px;
		width: min(470px, 100%);
		padding: 10px 14px 14px 10px;
		border-radius: 14px;
		overflow: hidden;
	}

	.now > img {
		width: 64px;
		height: 64px;
		border-radius: 8px;
		object-fit: cover;
	}

	.state {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--amber);
	}

	.title {
		overflow: hidden;
		font-family: var(--display);
		font-weight: 800;
		font-size: 17px;
		line-height: 1.25;
		letter-spacing: -0.02em;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.meta {
		overflow: hidden;
		font-size: 13px;
		color: var(--dim);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.meta a {
		color: var(--ink);
		text-underline-offset: 3px;
	}

	.transport {
		display: flex;
		align-items: center;
		gap: 2px;
	}

	.g .transport button {
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border-radius: 50%;
		transition: background-color 0.2s ease;
	}

	.g .transport button:hover {
		background-color: rgb(244 240 232 / 0.14);
	}

	.g .transport .play {
		width: 46px;
		height: 46px;
		background-color: var(--ink);
		color: var(--night);
	}

	.g .transport .play:hover {
		background-color: #fff;
	}

	.bar {
		position: absolute;
		inset: auto 0 0;
		height: 3px;
		background-color: rgb(244 240 232 / 0.12);
	}

	.bar span {
		display: block;
		height: 100%;
		background-color: var(--amber);
		transform-origin: 0 50%;
	}

	.count {
		position: absolute;
		top: 8px;
		right: 14px;
		font-size: 11px;
		font-variant-numeric: tabular-nums;
		letter-spacing: 0.08em;
		color: var(--dim);
	}

	.mixer {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 8px;
		min-width: 0;
	}

	.g .noise {
		display: inline-flex;
		align-items: center;
		gap: 9px;
		min-height: 44px;
		padding: 0 18px;
		border-radius: 999px;
		font-weight: 700;
		font-size: 14px;
		white-space: nowrap;
		transition:
			transform 0.2s ease,
			background-color 0.2s ease,
			color 0.2s ease;
	}

	.noise .short {
		display: none;
	}

	.g .noise:hover {
		background-color: rgb(244 240 232 / 0.16);
	}

	.g .noise:active {
		transform: scale(0.96);
	}

	.g .noise.on {
		border-color: var(--amber);
		background-color: var(--amber);
		color: #140c00;
	}

	.cams {
		display: flex;
		gap: 2px;
		padding: 4px;
		border-radius: 12px;
	}

	.g .cams button {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-width: 46px;
		height: 46px;
		padding: 0 9px;
		border-radius: 8px;
		font-family: var(--display);
		font-weight: 800;
		font-size: 14px;
		line-height: 1;
		transition:
			background-color 0.2s ease,
			color 0.2s ease;
	}

	.g .cams button span {
		margin-top: 5px;
		font-family: var(--text);
		font-weight: 500;
		font-size: 10px;
		letter-spacing: 0.02em;
		color: var(--dim);
		white-space: nowrap;
	}

	.g .cams button:hover {
		background-color: rgb(244 240 232 / 0.12);
	}

	.g .cams button[aria-pressed='true'] {
		background-color: var(--ink);
		color: var(--night);
	}

	.g .cams button[aria-pressed='true'] span {
		color: rgb(6 5 11 / 0.7);
	}

	.g .cams .auto {
		font-family: var(--text);
		font-weight: 700;
		font-size: 12px;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	.g .cams .auto[aria-pressed='true'] {
		background-color: var(--amber);
		color: #140c00;
	}

	/* ---- the rest of the page ---- */
	section:not(.stage) {
		padding: clamp(64px, 10vw, 140px) calc(var(--edge) + 34px) 0 var(--edge);
		max-width: 1440px;
		margin: 0 auto;
		scroll-margin-top: 0;
	}

	.head {
		max-width: 820px;
		margin-bottom: clamp(28px, 4vw, 56px);
	}

	.head h2 {
		margin-top: 12px;
		font-family: var(--display);
		font-weight: 800;
		font-size: clamp(28px, 4.6vw, 64px);
		line-height: 1.02;
		letter-spacing: -0.04em;
		text-wrap: balance;
	}

	.head h2 em {
		font-style: normal;
		color: var(--amber);
	}

	.head p:not(.kicker) {
		max-width: 60ch;
		margin-top: 16px;
		font-size: clamp(15px, 1.2vw, 18px);
		color: var(--dim);
		text-wrap: pretty;
	}

	.year {
		display: grid;
		grid-template-columns: minmax(70px, 180px) minmax(0, 1fr);
		gap: 0 24px;
		padding: 18px 0 26px;
		border-top: 1px solid var(--line);
	}

	.year h3 {
		position: sticky;
		top: 18px;
		align-self: start;
		font-family: var(--display);
		font-weight: 400;
		font-size: clamp(22px, 3vw, 40px);
		line-height: 1.2;
		letter-spacing: -0.03em;
		color: var(--dim);
	}

	.year ol {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(340px, 100%), 1fr));
		gap: 2px 20px;
	}

	.g .year button {
		display: grid;
		grid-template-columns: 26px 48px minmax(0, 1fr) auto 30px;
		align-items: center;
		gap: 12px;
		width: 100%;
		padding: 7px 8px 7px 4px;
		border-radius: 10px;
		text-align: left;
		transition: background-color 0.2s ease;
	}

	.g .year button:hover {
		background-color: rgb(244 240 232 / 0.07);
	}

	.g .year button[aria-current='true'] {
		background-color: rgb(255 179 39 / 0.14);
	}

	.year .n {
		font-size: 12px;
		font-variant-numeric: tabular-nums;
		color: var(--dim);
		text-align: right;
	}

	.year img {
		width: 48px;
		height: 48px;
		border-radius: 6px;
		object-fit: cover;
	}

	.year .t {
		overflow: hidden;
		font-weight: 700;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.year .t small {
		display: block;
		overflow: hidden;
		font-weight: 400;
		font-size: 13px;
		color: var(--dim);
		text-overflow: ellipsis;
	}

	.year .d {
		font-size: 13px;
		font-variant-numeric: tabular-nums;
		color: var(--dim);
		white-space: nowrap;
	}

	.year .p {
		display: grid;
		place-items: center;
		width: 30px;
		height: 30px;
		border: 1px solid var(--line);
		border-radius: 50%;
	}

	.g .year button[aria-current='true'] .p {
		border-color: var(--amber);
		background-color: var(--amber);
		color: #140c00;
	}

	.wall {
		display: grid;
		grid-template-columns: minmax(0, 1.7fr) minmax(260px, 1fr);
		gap: 18px;
		align-items: start;
	}

	.tube {
		position: relative;
		aspect-ratio: 16 / 9;
		border: 1px solid var(--line);
		border-radius: 14px;
		overflow: hidden;
		background-color: #000;
	}

	.tube iframe,
	.g .tube button,
	.tube button img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		border: 0;
	}

	.tube button img {
		object-fit: cover;
		transition: transform 0.6s ease;
	}

	.tube button:hover img {
		transform: scale(1.03);
	}

	.tube button span {
		position: absolute;
		left: 14px;
		bottom: 14px;
		display: inline-flex;
		align-items: center;
		gap: 10px;
		max-width: calc(100% - 28px);
		padding: 11px 18px;
		border-radius: 999px;
		background-color: var(--amber);
		color: #140c00;
		font-weight: 700;
		font-size: 14px;
	}

	.wall ol {
		display: grid;
		gap: 2px;
		max-height: min(62vw, 560px);
		overflow-y: auto;
		padding-right: 4px;
		scrollbar-width: thin;
		scrollbar-color: rgb(244 240 232 / 0.3) transparent;
	}

	.g .wall ol button {
		display: grid;
		grid-template-columns: 96px minmax(0, 1fr);
		grid-template-rows: auto auto;
		align-content: center;
		gap: 0 12px;
		width: 100%;
		padding: 6px;
		border-radius: 10px;
		text-align: left;
		transition: background-color 0.2s ease;
	}

	.g .wall ol button:hover {
		background-color: rgb(244 240 232 / 0.07);
	}

	.g .wall ol button[aria-current='true'] {
		background-color: rgb(255 179 39 / 0.14);
	}

	.wall ol img {
		grid-row: 1 / 3;
		width: 96px;
		height: 54px;
		border-radius: 6px;
		object-fit: cover;
	}

	.wall ol .t {
		align-self: end;
		overflow: hidden;
		font-weight: 700;
		font-size: 15px;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.wall ol .k {
		font-size: 13px;
		color: var(--dim);
	}

	.more {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 22px;
		margin-top: 16px;
		font-size: 14px;
	}

	.more a {
		text-underline-offset: 4px;
	}

	.story ol {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 14px;
	}

	.story li {
		position: relative;
		border-radius: 14px;
		overflow: hidden;
		background-color: #111;
	}

	.story li img {
		width: 100%;
		height: 100%;
		aspect-ratio: 3 / 5;
		object-fit: cover;
	}

	.story li div {
		position: absolute;
		inset: auto 0 0;
		padding: 60px 16px 16px;
		background: linear-gradient(to top, rgb(6 5 11 / 0.94) 35%, transparent);
	}

	.story h3 {
		font-family: var(--display);
		font-weight: 800;
		font-size: 15px;
		letter-spacing: -0.02em;
	}

	.story li p {
		margin-top: 6px;
		font-size: 14px;
		line-height: 1.45;
		color: rgb(244 240 232 / 0.78);
		text-wrap: pretty;
	}

	.book ul {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr));
		gap: 10px;
	}

	.book a {
		display: flex;
		flex-direction: column;
		gap: 26px;
		padding: 16px 18px;
		border: 1px solid var(--line);
		border-radius: 14px;
		text-decoration: none;
		font-family: var(--display);
		font-weight: 800;
		font-size: 18px;
		letter-spacing: -0.02em;
		transition:
			background-color 0.25s ease,
			color 0.25s ease,
			border-color 0.25s ease;
	}

	.book a .h {
		font-family: var(--text);
		font-weight: 500;
		font-size: 14px;
		letter-spacing: 0;
		color: var(--dim);
		transition: color 0.25s ease;
	}

	.book a:hover {
		border-color: var(--amber);
		background-color: var(--amber);
		color: #140c00;
	}

	.book a:hover .h {
		color: rgb(20 12 0 / 0.7);
	}

	footer {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 14px 28px;
		max-width: 1440px;
		margin: clamp(64px, 10vw, 140px) auto 0;
		padding: 26px calc(var(--edge) + 34px) 34px var(--edge);
		border-top: 1px solid var(--line);
		font-size: 13px;
		color: var(--dim);
	}

	footer p:first-of-type {
		flex: 1 1 320px;
		max-width: 70ch;
	}

	footer a {
		color: inherit;
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	footer a:hover {
		color: var(--ink, #fff);
	}

	footer .by {
		display: flex;
		align-items: center;
		gap: 8px;
		white-space: nowrap;
	}

	/* ---- narrower screens ---- */
	@media (max-width: 1100px) {
		.g .cams button span {
			display: none;
		}

		.story ol {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (max-width: 860px) {
		.top nav {
			display: none;
		}

		.feed {
			margin-left: auto;
		}

		.wall {
			grid-template-columns: minmax(0, 1fr);
		}

		.wall ol {
			max-height: 320px;
		}
	}

	@media (max-width: 699px) {
		.intro h1 {
			font-size: clamp(50px, 17vw, 96px);
		}

		.intro h1 span {
			font-size: 0.27em;
		}

		.top,
		.intro,
		.desk,
		section:not(.stage),
		footer {
			padding-right: var(--edge);
		}

		.top {
			padding-top: 12px;
			padding-right: calc(var(--edge) + 34px);
		}

		.desk {
			flex-direction: column-reverse;
			align-items: stretch;
			gap: 8px;
		}

		.mixer {
			flex-direction: row;
			align-items: stretch;
			gap: 6px;
		}

		.cams {
			flex: 1 1 auto;
			min-width: 0;
		}

		.g .cams button {
			flex: 1 1 0;
			min-width: 0;
			height: 42px;
			padding: 0 2px;
		}

		.g .noise {
			order: 2;
			padding: 0 13px;
			border-radius: 12px;
			font-size: 13px;
			white-space: normal;
			line-height: 1.1;
			text-align: left;
		}

		.now {
			width: 100%;
			grid-template-columns: 52px minmax(0, 1fr) auto;
			gap: 0 10px;
		}

		.now > img {
			width: 52px;
			height: 52px;
		}

		.count {
			display: none;
		}

		.year {
			grid-template-columns: minmax(0, 1fr);
		}

		.year h3 {
			position: static;
			margin-bottom: 8px;
		}

		.g .year button {
			grid-template-columns: 22px 44px minmax(0, 1fr) 30px;
			gap: 10px;
		}

		.year img {
			width: 44px;
			height: 44px;
		}

		.year .d {
			display: none;
		}
	}

	@media (max-width: 420px) {
		.cam i {
			display: none;
		}

		.g .transport button {
			width: 36px;
			height: 36px;
		}

		.g .transport .play {
			width: 42px;
			height: 42px;
		}

		.g .noise svg {
			display: none;
		}

		.g .transport button:first-child {
			display: none;
		}

		.state {
			font-size: 10px;
			letter-spacing: 0.08em;
		}

		.title {
			font-size: 15px;
		}

		.now {
			grid-template-columns: 44px minmax(0, 1fr) auto;
			padding-right: 10px;
		}

		.now > img {
			width: 44px;
			height: 44px;
		}

		.g .cams .auto {
			font-size: 10px;
			letter-spacing: 0.03em;
		}

		.when {
			display: none;
		}
	}

	@media (max-width: 360px) {
		.noise .long {
			display: none;
		}

		.noise .short {
			display: inline;
		}

		.story ol {
			grid-template-columns: minmax(0, 1fr);
		}

		.story li img {
			aspect-ratio: 4 / 5;
		}
	}

	/* a phone on its side: everything has to fit in very little height */
	@media (max-height: 480px) {
		.intro h1 {
			font-size: clamp(34px, 13vh, 64px);
		}

		.intro h1 span {
			display: inline;
			margin: 0 0 0 0.5em;
			font-size: 0.32em;
			vertical-align: middle;
		}

		.lede {
			margin-top: 8px;
			font-size: 14px;
			max-width: 70ch;
		}

		.go {
			margin-top: 12px;
		}

		.g .go button {
			min-height: 42px;
		}

		.small {
			display: none;
		}

		.now {
			width: min(390px, 100%);
			padding-bottom: 12px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.intro,
		.desk,
		.lamp.on {
			animation: none;
		}

		.stage canvas {
			transition: none;
		}
	}
</style>
