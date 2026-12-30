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
	import { createWorld, type CityData, type World } from '$lib/variants/b/world';
	import { loadKit, type Kit } from '$lib/variants/b/kit';
	import { distanceToBengaluru, type Away } from '$lib/variants/b/distance';

	// Oldest first: the lap of Koramangala starts in August 2022 and runs to
	// the newest single, then past three places: the drive-in, the rest stop
	// and the milestone where you can book him.
	const tracks: Track[] = [...catalog].reverse();
	const years = [...new Set(tracks.map((t) => t.year))].map((year) => ({
		year,
		tracks: tracks.filter((t) => t.year === year)
	}));
	const places = [
		{
			id: 'drive-in',
			name: 'The drive-in',
			line: `${videos.length} videos, one screen`,
			go: 'Park and watch',
			image: `${base}/images/videos/${videos[0].id}.webp`
		},
		{
			id: 'story',
			name: 'Rest stop',
			line: 'His story',
			go: 'Pull over and read',
			image: `${base}${mission[0].image}`
		},
		{ id: 'contact', name: 'Bengaluru', line: 'Book King E', go: 'Stop and book him' }
	];

	let stageEl: HTMLElement;
	let canvas: HTMLCanvasElement;
	let mapEl: HTMLCanvasElement | undefined = $state();
	let listEl: HTMLDialogElement;
	let world: World | null = null;

	let ready = $state(false);
	let flat = $state(false); // no WebGL: the city becomes a plain list
	let started = $state(false);
	let active = $state(0);
	let autopilot = $state(false);
	let radio = $state(false);
	let kmh = $state(0);
	let at = $state<string | null>(null);
	let screen = $state(0);
	let screenOn = $state(false);
	let day = $state(false);
	let road = $state('');
	let credit = $state('');
	// How far the visitor is from Bengaluru: the milestone counts it.
	let away = $state<Away | null>(null);
	const km = $derived(away ? away.km.toLocaleString('en-IN') : '0');

	const track = $derived(tracks[active]);
	const here = $derived(places.find((p) => p.id === at));
	const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	// What the driver is doing: keys and the on-screen pedals both write here.
	const held = { left: false, right: false, gas: false, back: false, brake: false };
	function steerNow() {
		if (!world) return;
		world.input.steer = (held.left ? 1 : 0) - (held.right ? 1 : 0);
		world.input.throttle = (held.gas ? 1 : 0) - (held.back ? 1 : 0);
		world.input.brake = held.brake;
	}
	function press(control: keyof typeof held, down: boolean) {
		if (down && autopilot) setAutopilot(false);
		held[control] = down;
		steerNow();
	}

	function setAutopilot(on: boolean) {
		autopilot = on;
		world?.setAutopilot(on);
	}

	function setDay(on: boolean) {
		day = on;
		world?.setDay(on);
	}

	function start(ride: boolean) {
		started = true;
		radio = true;
		player.listen();
		setAutopilot(ride);
		void player.play(tracks[active]);
		canvas.focus({ preventScroll: true });
	}

	function toggleRadio() {
		player.listen();
		radio = !player.isPlaying(track);
		void player.toggle(track);
	}

	// Fast travel from the full list.
	function jump(index: number) {
		listEl.close();
		if (!world) {
			player.listen();
			void player.toggle(tracks[index]);
			return;
		}
		started = true;
		radio = true;
		world.teleport(index);
		active = index;
		player.listen();
		void player.play(tracks[index]);
		stageEl.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
	}

	function park() {
		if (!here) return;
		press('brake', true);
		setTimeout(() => press('brake', false), 600);
		document.getElementById(here.id)?.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
	}

	function togglePlay(t: Track) {
		player.listen();
		void player.toggle(t);
	}

	// When a preview ends, play it again from the top if we are still beside
	// the same billboard: a station does not go quiet until you drive on.
	let heard = player.finished;
	$effect(() => {
		const count = player.finished;
		if (count === heard) return;
		heard = count;
		if (radio && started) void player.play(tracks[active]);
	});

	onMount(() => {
		const restoreTheme = pageTheme('#07080c');
		let raf = 0;
		let inView = true;
		let onStage = true;

		let gone = false;
		let kit: Kit | null = null;
		const map = fetch(`${base}/variant-b/koramangala.json`).then((res) => {
			if (!res.ok) throw new Error('no map');
			return res.json() as Promise<CityData>;
		});
		// the map and the models (cars, trees, people) arrive together
		Promise.all([map, loadKit(base)])
			.then(([city, models]) => {
				kit = models;
				if (gone) return models.dispose();
				world = createWorld(
					canvas,
					city,
					tracks.map((t) => ({ title: t.title, year: t.year, cover: base + t.cover })),
					places,
					models,
					{
						onNear: (i) => {
							active = i;
							if (radio && started) void player.play(tracks[i]);
						},
						onPlace: (id) => (at = id),
						reducedMotion: calm(),
						day,
						light: window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 700
					}
				);
				world.setDistance(away?.km ?? null);
				world.setRunning(onStage);
				credit = city.credit;
				ready = true;
			})
			.catch(() => {
				// no map or no WebGL: the city becomes a plain list
				flat = true;
			});

		void distanceToBengaluru().then((found) => {
			if (gone || !found) return;
			away = found;
			world?.setDistance(found.km);
		});

		const tick = () => {
			raf = requestAnimationFrame(tick);
			if (!world || !inView) return;
			world.pulse(player.level('low'));
			kmh = Math.round(world.speed());
			road = world.road();
			if (mapEl) {
				const size = mapEl.clientWidth;
				const dpr = Math.min(window.devicePixelRatio || 1, 3);
				if (mapEl.width !== Math.round(size * dpr)) mapEl.width = mapEl.height = Math.round(size * dpr);
				const ctx = mapEl.getContext('2d')!;
				ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
				world.drawMap(ctx, size, active);
			}
		};

		const keys: Record<string, keyof typeof held> = {
			ArrowLeft: 'left',
			a: 'left',
			ArrowRight: 'right',
			d: 'right',
			ArrowUp: 'gas',
			w: 'gas',
			ArrowDown: 'back',
			s: 'back',
			' ': 'brake'
		};
		const onKey = (e: KeyboardEvent) => {
			const control = keys[e.key.length === 1 ? e.key.toLowerCase() : e.key];
			if (e.type === 'keyup') {
				if (control) press(control, false);
				return;
			}
			if (!world || !started || !inView || listEl.open || e.metaKey || e.ctrlKey || e.altKey) return;
			if (e.target instanceof Element && e.target.closest('input, textarea, select, button, a')) {
				// let buttons and links keep Space and Enter
				if (e.key === ' ' || e.key === 'Enter') return;
			}
			if (control) {
				e.preventDefault();
				press(control, true);
			} else if (e.key === 'Enter' && at) {
				e.preventDefault();
				park();
			}
		};
		const release = () => {
			for (const k of Object.keys(held) as (keyof typeof held)[]) held[k] = false;
			steerNow();
		};
		const onClick = (e: MouseEvent) => {
			const link = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
			const id = link?.getAttribute('href')?.slice(1);
			const target = id ? document.getElementById(id) : null;
			if (!target) return;
			e.preventDefault();
			target.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
		};

		// Driving only happens while the city is on screen.
		const io = new IntersectionObserver(
			([entry]) => {
				inView = entry.intersectionRatio > 0.5;
				onStage = entry.isIntersecting;
				world?.setRunning(onStage);
				if (!inView) release();
			},
			{ threshold: [0, 0.5, 1] }
		);
		io.observe(stageEl);

		const onResize = () => world?.resize();
		raf = requestAnimationFrame(tick);
		window.addEventListener('resize', onResize);
		window.addEventListener('keydown', onKey);
		window.addEventListener('keyup', onKey);
		window.addEventListener('blur', release);
		document.addEventListener('click', onClick);

		return () => {
			gone = true;
			restoreTheme();
			cancelAnimationFrame(raf);
			io.disconnect();
			window.removeEventListener('resize', onResize);
			window.removeEventListener('keydown', onKey);
			window.removeEventListener('keyup', onKey);
			window.removeEventListener('blur', release);
			document.removeEventListener('click', onClick);
			player.close();
			world?.dispose();
			kit?.dispose();
			world = null;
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

{#snippet pedal(control: 'left' | 'right' | 'gas' | 'back', label: string, d: string)}
	<button
		type="button"
		class="pedal {control}"
		aria-label={label}
		onpointerdown={(e) => {
			e.currentTarget.setPointerCapture(e.pointerId);
			press(control, true);
		}}
		onpointerup={() => press(control, false)}
		onpointercancel={() => press(control, false)}
		onlostpointercapture={() => press(control, false)}
		oncontextmenu={(e) => e.preventDefault()}
	>
		<svg viewBox="0 0 16 16" width="20" height="20" aria-hidden="true"
			><path {d} fill="none" stroke="currentColor" stroke-width="2.25" /></svg
		>
	</button>
{/snippet}

<div class="vb">
	<a class="skip" href="#drive-in">Skip the drive</a>

	<main>
		<!-- The city: drive it, and the billboards you pass come on the radio. -->
		<section class="drive" class:flat class:started class:day bind:this={stageEl} aria-label="Koramangala, Bengaluru: every King E single is a hoarding beside the road">
			<canvas
				bind:this={canvas}
				class:ready
				tabindex="-1"
				aria-label="A drive through Koramangala, Bengaluru, where every King E single is a hoarding beside the road"
			></canvas>

			<header class="top">
				<a class="mark" href="{base}/variant-b/" aria-label="King E, back to the start">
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

			{#if !started || flat}
				<div class="scrim" aria-hidden="true"></div>
				<div class="intro">
					<p class="kicker">{copy.what}</p>
					<h1>King E</h1>
					<p class="lede">
						This is Koramangala, Bengaluru, built from the real map. Every single he has released is
						a hoarding by the road. Drive past one and it comes on the radio.
					</p>
					{#if !flat}
						<p class="begin">
							<button type="button" class="start" onclick={() => start(false)}>Start driving</button>
							<button type="button" class="ride" onclick={() => start(true)}>Ride along instead</button>
						</p>
						<p class="keys">
							<span class="desk"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or the arrow keys steer. <kbd>Space</kbd> brakes.</span>
							<span class="touch">Steer with the arrows on the left, drive with the pedals on the right.</span>
						</p>
					{/if}
				</div>
			{/if}

			{#if !flat && started}
				<div class="hud">
					<article class="sign" aria-live="polite">
						<p class="exit">
							<span>On the radio</span> {active + 1} of {tracks.length}
						</p>
						<h2>{track.title}</h2>
						<p class="meta">
							{#if track.feat}<span>with {track.feat}</span>{/if}
							<span>{formatDate(track.released)}</span>
							<span>{track.duration}</span>
						</p>
						<div class="actions">
							<button type="button" class="play" onclick={toggleRadio}>
								{@render playIcon(player.isPlaying(track))}
								{player.isPlaying(track) ? 'Pause' : 'Play'}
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

					<div class="gauges">
						<canvas class="map" bind:this={mapEl} aria-hidden="true"></canvas>
						<p class="speed"><strong>{kmh}</strong> km/h</p>
						<p class="road" aria-live="polite">{road || 'Off the lap'}</p>
						<div class="switches">
							<button
								type="button"
								class="auto"
								aria-pressed={autopilot}
								onclick={() => setAutopilot(!autopilot)}
								title="The car drives the lap for you"
							>
								<span class="lamp" aria-hidden="true"></span>
								Autopilot
							</button>
							<button
								type="button"
								class="auto sun"
								aria-pressed={day}
								onclick={() => setDay(!day)}
								title="See the city by day"
							>
								<span class="lamp" aria-hidden="true"></span>
								Daytime
							</button>
						</div>
						<a class="osm" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer"
							>© OpenStreetMap</a
						>
					</div>

					{#if here}
						<div class="arrived">
							<p>
								<strong>{here.id === 'contact' ? `Bengaluru, ${km} km` : here.name}</strong>
								{here.line}
							</p>
							<button type="button" onclick={park}>{here.go}</button>
						</div>
					{/if}

					<div class="pedals left">
						{@render pedal('left', 'Steer left', 'M10 3L5 8l5 5')}
						{@render pedal('right', 'Steer right', 'M6 3l5 5-5 5')}
					</div>
					<div class="pedals right">
						{@render pedal('back', 'Brake and reverse', 'M3 6l5 5 5-5')}
						{@render pedal('gas', 'Accelerate', 'M3 10l5-5 5 5')}
					</div>
				</div>
			{/if}

			{#if credit && !flat}
				<p class="credit" class:riding={started}>
					Koramangala, Bengaluru. Map data ©
					<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer"
						>OpenStreetMap</a
					> contributors.
				</p>
			{/if}

			{#if flat}
				<!-- Without WebGL the city is a list; everything still plays. -->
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
				<span class="km" class:long={km.length > 3}>{km} <small>km</small></span>
			</div>
			<div class="reach">
				<h2 id="b-contact">You have arrived. Book King E.</h2>
				<p>{copy.booking}</p>
				{#if away}
					<p class="far">
						{#if away.km < 60}
							You are in Bengaluru already, or close enough to count.
						{:else}
							Bengaluru is about {km} km from where you are{away.from ? `, in ${away.from}` : ''}.
						{/if}
					</p>
				{/if}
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
		<p>
			© {new Date().getFullYear()} King E. Released on {copy.label}. The city is Koramangala, drawn
			from
			<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer"
				>OpenStreetMap</a
			>
			data. Cars by
			<a href="https://kenney.nl/assets/car-kit" target="_blank" rel="noopener noreferrer">Kenney</a
			>, trees and people by
			<a href="https://quaternius.com" target="_blank" rel="noopener noreferrer">Quaternius</a>
			(CC0).
		</p>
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
						<button type="button" onclick={() => jump(i)} aria-current={i === active && started ? 'true' : undefined}>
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
		height: 100svh;
		min-height: 20rem;
		overflow: hidden;
	}

	.drive.flat {
		height: auto;
	}

	/* by day the sky is bright: the shade at the top thins out */
	.drive.day::before {
		opacity: 0.45;
	}

	.drive::before {
		transition: opacity 0.9s ease;
	}

	/* a little night at the top edge, so the menu reads over anything that passes behind it */
	.drive::before {
		content: '';
		position: absolute;
		inset: 0 0 auto;
		z-index: 1;
		height: 7rem;
		background-image: linear-gradient(180deg, rgb(7 8 12 / 0.78), transparent);
		pointer-events: none;
	}

	canvas:not(.map) {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		opacity: 0;
		outline: none;
		transition: opacity 1.2s ease;
		touch-action: pan-y;
	}

	canvas.ready {
		opacity: 1;
	}

	.flat canvas {
		display: none;
	}

	.top {
		position: absolute;
		inset: 0 0 auto;
		z-index: 4;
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
		text-shadow: 0 0 1rem var(--night);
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
		white-space: nowrap;
	}

	.list-open:hover {
		background-color: #0c7d46;
	}

	.scrim {
		position: absolute;
		inset: 0;
		z-index: 1;
		background-image: linear-gradient(90deg, rgb(7 8 12 / 0.9), rgb(7 8 12 / 0.62) 38%, transparent 70%);
		pointer-events: none;
	}

	.flat .scrim {
		display: none;
	}

	.intro {
		position: absolute;
		z-index: 2;
		left: clamp(1rem, 5vw, 5rem);
		right: clamp(2.75rem, 5vw, 5rem);
		top: 50%;
		max-width: 34rem;
		transform: translateY(-52%);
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
		font-size: clamp(4.5rem, min(15vw, 26svh), 11rem);
		font-weight: 900;
		letter-spacing: -0.045em;
		line-height: 0.86;
	}

	.lede {
		margin-top: 1.25rem;
		max-width: 28rem;
		font-size: 1.1875rem;
		text-wrap: pretty;
	}

	.begin {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 1.25rem;
		margin-top: 1.5rem;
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

	.ride {
		font-weight: 600;
		text-decoration: underline;
		text-decoration-thickness: 0.0625rem;
		text-underline-offset: 0.25em;
	}

	.keys {
		margin-top: 1.25rem;
		font-size: 0.9375rem;
		color: var(--dim);
	}

	.keys .touch {
		display: none;
	}

	kbd {
		display: inline-block;
		min-width: 1.5rem;
		margin-right: 0.1875rem;
		padding: 0.125rem 0.375rem 0;
		border: 0.0625rem solid #4a505c;
		border-radius: 0.25rem;
		font-family: 'Overpass Mono', ui-monospace, monospace;
		font-size: 0.8125rem;
		text-align: center;
		color: var(--white);
	}

	/* ---- the dashboard */
	.hud {
		position: absolute;
		inset: 0;
		z-index: 2;
		pointer-events: none;
	}

	.hud > * {
		pointer-events: auto;
	}

	/* A highway sign: green field, white keyline, yellow tab. */
	.sign {
		position: absolute;
		left: clamp(1rem, 3vw, 2.5rem);
		bottom: clamp(1rem, 3vw, 2rem);
		width: min(23rem, calc(100% - 2rem));
		padding: 1rem 1.125rem 1.125rem;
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
		margin-top: 0.5rem;
		font-size: clamp(1.5rem, 3vw, 2.125rem);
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
		margin-top: 0.875rem;
		font-weight: 600;
	}

	.play {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-width: 6.5rem;
		padding: 0.625rem 1rem 0.4375rem;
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
	.start:active {
		transform: translateY(1px);
	}

	.bar {
		height: 0.1875rem;
		margin-top: 0.875rem;
		background-color: rgb(255 255 255 / 0.22);
	}

	.bar i {
		display: block;
		height: 100%;
		background-color: var(--yellow);
		transform-origin: left;
	}

	.fail {
		margin-top: 0.625rem;
		font-size: 0.9375rem;
	}

	/* The dashboard: one pane of smoked glass over the city. */
	.gauges {
		position: absolute;
		top: 4.75rem;
		right: clamp(2.75rem, 4vw, 3.5rem);
		display: grid;
		justify-items: end;
		gap: 0.375rem;
		padding: 0.5rem;
		border: 0.0625rem solid rgb(242 244 241 / 0.14);
		border-radius: 0.875rem;
		background-color: rgb(10 12 17 / 0.5);
		background-image: var(--grain);
		background-size: 12rem;
		backdrop-filter: blur(1rem) saturate(1.3);
		-webkit-backdrop-filter: blur(1rem) saturate(1.3);
	}

	.map {
		width: clamp(7.5rem, 15vw, 12.5rem);
		aspect-ratio: 1;
		border-radius: 0.5rem;
		background-color: rgb(7 8 12 / 0.55);
	}

	.speed {
		padding-right: 0.25rem;
		font-family: 'Overpass Mono', ui-monospace, monospace;
		font-size: 0.8125rem;
		line-height: 1.1;
		color: #c3c8d1;
	}

	.road {
		max-width: clamp(7.5rem, 15vw, 12.5rem);
		padding-right: 0.25rem;
		overflow: hidden;
		color: #c3c8d1;
		font-size: 0.875rem;
		font-weight: 600;
		line-height: 1.2;
		text-align: right;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.switches {
		display: grid;
		gap: 0.25rem;
		width: 100%;
		margin-top: 0.25rem;
	}

	.credit {
		position: absolute;
		right: clamp(2.75rem, 4vw, 3.5rem);
		bottom: 0.625rem;
		z-index: 2;
		max-width: 60%;
		color: rgb(242 244 241 / 0.72);
		font-size: 0.75rem;
		line-height: 1.3;
		text-align: right;
		text-shadow: 0 0 0.5rem var(--night), 0 0 0.125rem var(--night);
	}

	.credit a {
		text-underline-offset: 0.15em;
	}

	/* On a phone the credit lives in the corner of the map, like any map. */
	.osm {
		display: none;
		justify-self: center;
		color: rgb(242 244 241 / 0.72);
		font-size: 0.6875rem;
		line-height: 1.2;
		text-underline-offset: 0.15em;
	}

	.speed strong {
		font-family: Overpass, sans-serif;
		font-size: 1.75rem;
		font-weight: 800;
		font-variant-numeric: tabular-nums;
		color: var(--white);
	}

	.auto {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.5625rem 0.75rem 0.375rem;
		border-radius: 0.5rem;
		background-color: rgb(242 244 241 / 0.1);
		font-weight: 800;
		white-space: nowrap;
	}

	.auto:hover {
		background-color: rgb(242 244 241 / 0.2);
	}

	.auto.sun[aria-pressed='true'] .lamp {
		background-color: var(--yellow);
		box-shadow: 0 0 0.75rem var(--yellow);
	}

	.lamp {
		width: 0.5rem;
		height: 0.5rem;
		margin-top: -0.1875rem;
		border-radius: 50%;
		background-color: #4a505c;
	}

	.auto[aria-pressed='true'] .lamp {
		background-color: var(--red);
		box-shadow: 0 0 0.75rem var(--red);
	}

	.arrived {
		position: absolute;
		left: 50%;
		bottom: clamp(1rem, 3vw, 2rem);
		display: flex;
		align-items: center;
		gap: 1rem;
		max-width: calc(100% - 2rem);
		padding: 0.625rem 0.625rem 0.625rem 1rem;
		border-radius: 0.5rem;
		background-color: var(--yellow);
		color: #111;
		box-shadow: 0 1rem 2.5rem rgb(0 0 0 / 0.5);
		transform: translateX(-50%);
	}

	.arrived strong {
		margin-right: 0.375rem;
		font-weight: 900;
	}

	.arrived button {
		padding: 0.5625rem 0.875rem 0.375rem;
		border-radius: 0.3125rem;
		background-color: #111;
		color: var(--yellow);
		font-weight: 800;
		white-space: nowrap;
	}

	/* On-screen controls, for hands that have no keyboard. */
	.pedals {
		position: absolute;
		bottom: clamp(1rem, 4vw, 2rem);
		display: none;
		gap: 0.625rem;
	}

	.pedals.left {
		left: 1rem;
	}

	.pedals.right {
		right: 2.75rem;
	}

	.pedal {
		display: grid;
		place-items: center;
		width: 4rem;
		height: 4rem;
		border: 0.0625rem solid rgb(242 244 241 / 0.4);
		border-radius: 50%;
		background-color: rgb(15 17 22 / 0.72);
		backdrop-filter: blur(0.5rem);
		touch-action: none;
		user-select: none;
		-webkit-touch-callout: none;
	}

	.pedal:active {
		background-color: var(--white);
		color: #111;
	}

	.pedal.gas {
		border-color: var(--yellow);
		color: var(--yellow);
	}

	@media (hover: none), (pointer: coarse) {
		.pedals {
			display: flex;
		}

		.keys .desk {
			display: none;
		}

		.keys .touch {
			display: inline;
		}

		/* the sign moves up out of the way of the thumbs */
		.sign {
			top: 4.5rem;
			bottom: auto;
			width: min(19rem, calc(100% - 11.25rem));
			padding: 0.75rem 0.875rem 0.875rem;
		}

		.sign h2 {
			font-size: 1.375rem;
		}

		.sign .bar {
			margin-top: 0.625rem;
		}

		.sign .play {
			min-width: 0;
		}

		.exit {
			font-size: 0.75rem;
			letter-spacing: 0.03em;
			white-space: nowrap;
		}

		.sign .actions {
			gap: 0.75rem;
			white-space: nowrap;
		}

		.arrived {
			bottom: 6.5rem;
		}

		/* between the thumbs, where nothing else is */
		.credit {
			left: 50%;
			right: auto;
			width: max-content;
			max-width: calc(100% - 19rem);
			text-align: center;
			transform: translateX(-50%);
		}
	}

	/* The narrowest phones: the sign keeps only what matters. */
	@media (max-width: 23rem) {
		.sign {
			left: 0.625rem;
			width: calc(100% - 9.5rem);
		}

		.exit {
			font-size: 0;
		}

		.exit span {
			font-size: 0.75rem;
		}

		.meta span:first-child:not(:last-child),
		.meta span:last-child,
		.sign .actions a {
			display: none;
		}

		.map {
			width: 5.5rem;
		}

		.gauges {
			right: 2.5rem;
		}

		.pedals.right {
			right: 2.25rem;
		}

		.pedals {
			gap: 0.375rem;
		}

		.pedal {
			width: 3.5rem;
			height: 3.5rem;
		}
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

	/* thousands of kilometres need smaller figures to fit the stone */
	.km.long {
		padding-top: 0.75rem;
		font-size: clamp(2.25rem, 4.4vw, 3.5rem);
	}

	.km.long small {
		display: block;
		margin-top: 0.375rem;
		font-size: 1rem;
	}

	.far {
		font-weight: 800;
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

		.scrim {
			background-image: linear-gradient(180deg, rgb(7 8 12 / 0.55), rgb(7 8 12 / 0.82) 45%, rgb(7 8 12 / 0.7));
		}

		.gauges {
			right: 2.75rem;
			width: 7.25rem;
			padding: 0.4375rem;
			border-radius: 0.75rem;
		}

		.map {
			width: 100%;
		}

		.road {
			max-width: 100%;
			font-size: 0.8125rem;
		}

		.gauges .speed {
			font-size: 0.75rem;
		}

		.gauges .auto {
			gap: 0.375rem;
			padding: 0.5rem 0.5rem 0.3125rem;
			font-size: 0.75rem;
		}

		.osm {
			display: block;
		}

		/* before the drive there are no pedals, so the credit has the full width */
		.credit {
			left: 1rem;
			right: 2.75rem;
			width: auto;
			max-width: none;
			text-align: center;
			transform: none;
		}

		.credit.riding {
			display: none;
		}

		.arrived {
			flex-direction: column;
			align-items: stretch;
			gap: 0.5rem;
			padding: 0.75rem;
			text-align: center;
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

	@media (max-width: 40rem) and (hover: none), (max-width: 40rem) and (pointer: coarse) {
		.sign {
			width: calc(100% - 11.5rem);
		}
	}

	@media (max-width: 23rem) {
		.gauges {
			width: 6.25rem;
		}

		.sign {
			width: calc(100% - 10rem);
		}

		.gauges .auto {
			padding-inline: 0.3125rem;
			font-size: 0.6875rem;
		}
	}

	/* A phone on its side: little height, so everything tightens. */
	@media (max-height: 30rem) {
		.lede {
			margin-top: 0.75rem;
			font-size: 1rem;
		}

		.begin,
		.keys {
			margin-top: 0.75rem;
		}

		/* the dashboard lies down: map on the left, readouts beside it */
		.gauges {
			top: 4rem;
			grid-template-columns: auto auto;
			align-items: end;
			width: auto;
		}

		.map {
			grid-row: 1 / span 2;
			width: 5rem;
		}

		.road {
			align-self: start;
			max-width: 6.5rem;
		}

		.switches {
			grid-column: 1 / -1;
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.gauges .auto {
			padding: 0.5rem 0.5rem 0.3125rem;
			font-size: 0.8125rem;
		}

		.osm {
			grid-column: 1 / -1;
		}

		.sign {
			width: min(19rem, calc(100% - 18rem));
		}

		.sign .actions,
		.sign .bar {
			margin-top: 0.5rem;
		}

		.pedal {
			width: 3.5rem;
			height: 3.5rem;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		canvas:not(.map) {
			transition: none;
		}
	}
</style>
