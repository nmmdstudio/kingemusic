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
		type Track
	} from '$lib/data/site';
	import { player } from '$lib/player.svelte';
	import { pageTheme } from '$lib/page-theme';
	import VariantSwitch from '$lib/VariantSwitch.svelte';
	import Grain from '$lib/Grain.svelte';

	// KE-27: the whole site is one instrument. Twenty-eight pads, four banks.
	type Mode = 'singles' | 'videos' | 'story' | 'book';
	const modes: { id: Mode; label: string }[] = [
		{ id: 'singles', label: 'Singles' },
		{ id: 'videos', label: 'Videos' },
		{ id: 'story', label: 'Story' },
		{ id: 'book', label: 'Book' }
	];
	const KEYS = '1234567qwertyuasdfghjzxcvbnm';
	const PADS = 28;

	let mode = $state<Mode>('singles');
	let peek = $state<Track | null>(null);
	let video = $state(-1);
	let chapter = $state(0);
	let chain = $state(false);
	let pressed = $state(-1);
	let scope: HTMLCanvasElement;
	let field: HTMLCanvasElement;
	let device: HTMLElement;
	// Rings that spread across the background from whichever pad was hit.
	const ripples: { x: number; y: number; born: number }[] = [];
	// (bound once; both stay mounted for the life of the page)

	const shown = $derived(peek ?? player.current);
	// The player hands back a reactive copy of the track, so match on slug.
	const at = (t: Track | null) => (t ? catalog.findIndex((c) => c.slug === t.slug) : -1);
	const shownIndex = $derived(at(shown));
	const peeking = $derived(!!peek && peek.slug !== player.current?.slug);
	const clock = (s: number) => `0:${String(Math.floor(s)).padStart(2, '0')}`;

	function playTrack(i: number) {
		player.listen();
		void player.toggle(catalog[i]);
	}

	function hit(i: number) {
		pressed = i;
		const pad = device.querySelectorAll('.pad')[i]?.getBoundingClientRect();
		if (pad) ripples.push({ x: pad.left + pad.width / 2, y: pad.top + pad.height / 2, born: performance.now() });
		setTimeout(() => pressed === i && (pressed = -1), 140);
		if (mode === 'singles') {
			if (i < catalog.length) playTrack(i);
			else if (i === PADS - 1) {
				// The last pad rolls the dice.
				let pick = Math.floor(Math.random() * catalog.length);
				if (pick === at(player.current)) pick = (pick + 1) % catalog.length;
				player.listen();
				void player.play(catalog[pick]);
			}
		} else if (mode === 'videos' && i < videos.length) {
			player.pause();
			video = i;
		} else if (mode === 'story' && i < mission.length) {
			chapter = i;
		} else if (mode === 'book' && i < socials.length) {
			window.open(links[socials[i].key], '_blank', 'noopener');
		}
	}

	function setMode(next: Mode) {
		mode = next;
		peek = null;
		if (next !== 'videos') video = -1;
		if (next === 'videos') player.pause();
	}

	function step(by: number) {
		if (mode === 'singles') {
			const from = player.current ? at(player.current) : by > 0 ? -1 : 0;
			const i = (from + by + catalog.length) % catalog.length;
			player.listen();
			void player.play(catalog[i]);
		} else if (mode === 'videos') {
			player.pause();
			video = (Math.max(video, by > 0 ? -1 : 0) + by + videos.length) % videos.length;
		} else if (mode === 'story') {
			chapter = (chapter + by + mission.length) % mission.length;
		}
	}

	function playPause() {
		if (mode !== 'singles') setMode('singles');
		player.listen();
		void player.toggle(player.current ?? catalog[0]);
	}

	// Chain: when a preview ends, the next pad fires.
	let heard = player.finished;
	$effect(() => {
		const count = player.finished;
		if (count === heard) return;
		heard = count;
		if (chain && player.current) {
			void player.play(catalog[(at(player.current) + 1) % catalog.length]);
		}
	});

	// The volume knob: drag up and down, or use the arrow keys.
	let dragFrom: { y: number; v: number } | null = null;
	function knobDown(e: PointerEvent) {
		dragFrom = { y: e.clientY, v: player.volume };
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
	}
	function knobMove(e: PointerEvent) {
		if (dragFrom) player.setVolume(dragFrom.v + (dragFrom.y - e.clientY) / 140);
	}
	function knobKey(e: KeyboardEvent) {
		const by = e.key === 'ArrowUp' || e.key === 'ArrowRight' ? 0.05 : e.key === 'ArrowDown' || e.key === 'ArrowLeft' ? -0.05 : 0;
		if (!by) return;
		e.preventDefault();
		e.stopPropagation();
		player.setVolume(player.volume + by);
	}

	onMount(() => {
		const restoreTheme = pageTheme('#0e0e0d');
		const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		const paint = field.getContext('2d')!;
		let pointer: { x: number; y: number } | null = null;
		const ctx = scope.getContext('2d')!;
		let raf = 0;

		// The room around the instrument: a field of dots that swells outwards
		// with the music, leans towards the cursor and ripples when a pad is hit.
		const room = (now: number) => {
			const w = window.innerWidth;
			const h = window.innerHeight;
			const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
			if (field.width !== Math.round(w * dpr) || field.height !== Math.round(h * dpr)) {
				field.width = Math.round(w * dpr);
				field.height = Math.round(h * dpr);
			}
			paint.setTransform(dpr, 0, 0, dpr, 0, 0);
			paint.clearRect(0, 0, w, h);
			const box = device.getBoundingClientRect();
			const cx = box.left + box.width / 2;
			const cy = box.top + box.height / 2;
			const reach = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy));
			const bands = player.spectrum(20);
			const t = now / 1000;
			while (ripples.length && now - ripples[0].born > 1600) ripples.shift();
			const gap = w < 640 ? 22 : 26;
			for (let y = gap / 2; y < h; y += gap) {
				for (let x = gap / 2; x < w; x += gap) {
					// nothing to draw behind the instrument itself
					if (x > box.left + 8 && x < box.right - 8 && y > box.top + 8 && y < box.bottom - 8) continue;
					const d = Math.hypot(x - cx, y - cy);
					let e = bands[Math.min(19, Math.floor((d / reach) * 20))] * 1.15;
					if (!calm) e += (0.5 + 0.5 * Math.sin(d * 0.02 - t * 1.5)) * 0.12;
					if (pointer) e += Math.exp(-((x - pointer.x) ** 2 + (y - pointer.y) ** 2) / 20000) * 0.85;
					for (const r of ripples) {
						const age = (now - r.born) / 1600;
						const ring = Math.hypot(x - r.x, y - r.y) - age * 900;
						e += Math.exp(-(ring * ring) / 1800) * (1 - age) * 0.9;
					}
					e = Math.min(1, e);
					paint.fillStyle = e > 0.2 ? `rgba(255, 90, 31, ${0.3 + e * 0.7})` : `rgba(233, 232, 227, ${0.12 + e * 0.5})`;
					paint.beginPath();
					paint.arc(x, y, 1.1 + e * 5.2, 0, Math.PI * 2);
					paint.fill();
				}
			}
		};
		const onPoint = (e: PointerEvent) => (pointer = { x: e.clientX, y: e.clientY });
		const onLeave = () => (pointer = null);
		const onTap = (e: PointerEvent) => {
			if (!(e.target instanceof Element) || !e.target.closest('.device')) {
				ripples.push({ x: e.clientX, y: e.clientY, born: performance.now() });
			}
		};
		window.addEventListener('pointermove', onPoint);
		window.addEventListener('pointerdown', onTap);
		document.documentElement.addEventListener('pointerleave', onLeave);

		const draw = (now: number) => {
			raf = requestAnimationFrame(draw);
			room(now);
			const w = scope.clientWidth;
			const h = scope.clientHeight;
			device.style.setProperty('--lvl', player.level('low').toFixed(3));
			if (!w) return;
			const dpr = Math.min(window.devicePixelRatio || 1, 2);
			if (scope.width !== Math.round(w * dpr)) {
				scope.width = Math.round(w * dpr);
				scope.height = Math.round(h * dpr);
			}
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			ctx.clearRect(0, 0, w, h);
			const bars = 40;
			const gap = 3;
			const bw = (w - gap * (bars - 1)) / bars;
			const data = player.spectrum(bars);
			for (let i = 0; i < bars; i++) {
				const v = Math.max(0.04, data[i]);
				ctx.fillStyle = data[i] > 0.02 ? '#ff5a1f' : '#3a3b37';
				ctx.fillRect(i * (bw + gap), h - v * h, bw, v * h);
			}
		};
		raf = requestAnimationFrame(draw);

		const onKey = (e: KeyboardEvent) => {
			if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
			if (e.target instanceof Element && e.target.closest('input, textarea, select')) return;
			const key = e.key.toLowerCase();
			const pad = KEYS.indexOf(key);
			if (key.length === 1 && pad >= 0) {
				e.preventDefault();
				hit(pad);
			} else if (e.key === ' ' && !(e.target instanceof Element && e.target.closest('button, a'))) {
				e.preventDefault();
				playPause();
			} else if (e.key === 'ArrowRight') step(1);
			else if (e.key === 'ArrowLeft') step(-1);
		};
		window.addEventListener('keydown', onKey);

		return () => {
			restoreTheme();
			cancelAnimationFrame(raf);
			window.removeEventListener('keydown', onKey);
			window.removeEventListener('pointermove', onPoint);
			window.removeEventListener('pointerdown', onTap);
			document.documentElement.removeEventListener('pointerleave', onLeave);
			player.close();
		};
	});
</script>

<svelte:head>
	<link
		href="https://fonts.googleapis.com/css2?family=Doto:wght@900&family=Geist:wght@500;700;900&family=Geist+Mono:wght@400;600&display=swap"
		rel="stylesheet"
	/>
</svelte:head>

<div class="vc">
	<canvas class="field" bind:this={field} aria-hidden="true"></canvas>
	<main class="device" bind:this={device} class:live={player.playing}>
		<header class="plate">
			<h1>King E</h1>
			<p class="model">KE-27</p>
			<p class="what">Artist from Bengaluru</p>
			<span class="led" aria-hidden="true"></span>
		</header>

		<!-- The screen -->
		<section class="lcd" aria-live="polite" aria-label="Screen">
			<p class="status">
				<span>{mode}</span>
				{#if mode === 'singles' && shown}
					<span>{String(shownIndex + 1).padStart(2, '0')}/{catalog.length}</span>
					<span class="flag">{peeking ? 'Peek' : player.playing ? 'Playing' : 'Paused'}</span>
				{:else if mode === 'videos' && video >= 0}
					<span>{String(video + 1).padStart(2, '0')}/{videos.length}</span>
				{:else if mode === 'story'}
					<span>{chapter + 1}/{mission.length}</span>
				{/if}
				<span class="vol">Vol {Math.round(player.volume * 100)}</span>
			</p>

			{#if mode === 'singles'}
				{#if shown}
					<div class="single">
						<img src="{base}{shown.cover}-900.webp" alt="Cover of {shown.title}" width="900" height="900" />
						<div>
							<h2>{shown.title}</h2>
							<p class="who">{shown.feat ? `King E with ${shown.feat}` : 'King E'}</p>
							<p class="when">{formatDate(shown.released)} / {shown.duration}</p>
							{#if player.failed && !peeking}
								<p class="when">Preview unavailable. The full song still plays.</p>
							{/if}
							<a href={shown.appleMusic} target="_blank" rel="noopener noreferrer">Full song on Apple Music</a>
						</div>
					</div>
				{:else}
					<div class="idle">
						<h2>{catalog.length} singles. {videos.length} videos. One mission.</h2>
						<p>Press any pad to hear it.</p>
					</div>
				{/if}
			{:else if mode === 'videos'}
				{#if video >= 0}
					{#key video}
						<iframe
							src={youtubeEmbed(videos[video].id)}
							title={videos[video].title}
							allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
							allowfullscreen
						></iframe>
					{/key}
				{:else}
					<div class="idle">
						<h2>{videos.length} videos, straight from his channel.</h2>
						<p>The first {videos.length} pads are loaded. Press one and it plays here.</p>
					</div>
				{/if}
			{:else if mode === 'story'}
				<div class="tale">
					<img src="{base}{mission[chapter].image}" alt={mission[chapter].alt} width="1175" height="1992" />
					<div>
						<h2>{mission[chapter].lead}</h2>
						<p>{mission[chapter].text}</p>
						{#if chapter === 0}<p class="when">{copy.pitch}</p>{/if}
					</div>
				</div>
			{:else}
				<div class="idle book">
					<h2>Book King E.</h2>
					<p>{copy.booking}</p>
					<p class="when">Bengaluru, India / {copy.label}</p>
					{#if links.email}<a href="mailto:{links.email}">{links.email}</a>{/if}
				</div>
			{/if}
			<div class="meter" hidden={mode !== 'singles'}>
				<canvas bind:this={scope} aria-hidden="true"></canvas>
				<span>{clock(player.elapsed)} / 0:30</span>
			</div>
			<i class="progress" style:transform="scaleX({player.progress})" aria-hidden="true"></i>
		</section>

		<!-- The pads -->
		<section class="pads" aria-label="{mode} pads">
			{#each { length: PADS }, i (i)}
				{@const key = KEYS[i]}
				{#if mode === 'singles' && i < catalog.length}
					{@const t = catalog[i]}
					<button
						type="button"
						class="pad"
						class:on={player.isCurrent(t)}
						class:down={pressed === i}
						aria-pressed={player.isPlaying(t)}
						aria-label="{t.title}{t.feat ? ` with ${t.feat}` : ''}, {t.year}"
						onclick={() => hit(i)}
						onpointerenter={() => (peek = t)}
						onpointerleave={() => (peek = null)}
						onfocus={() => (peek = t)}
						onblur={() => (peek = null)}
					>
						<img src="{base}{t.cover}-320.webp" alt="" width="320" height="320" loading="lazy" />
						<kbd>{key}</kbd>
					</button>
				{:else if mode === 'singles' && i === PADS - 1}
					<button type="button" class="pad word" class:down={pressed === i} onclick={() => hit(i)}>
						<span>Any</span>
						<kbd>{key}</kbd>
					</button>
				{:else if mode === 'videos' && i < videos.length}
					<button
						type="button"
						class="pad"
						class:on={video === i}
						class:down={pressed === i}
						aria-label="Play video: {videos[i].title}, {videos[i].note}"
						title={videos[i].title}
						onclick={() => hit(i)}
					>
						<img src="{base}/images/videos/{videos[i].id}.webp" alt="" width="1280" height="720" loading="lazy" />
						<kbd>{key}</kbd>
					</button>
				{:else if mode === 'story' && i < mission.length}
					<button
						type="button"
						class="pad"
						class:on={chapter === i}
						class:down={pressed === i}
						aria-label="Chapter {i + 1}: {mission[i].lead}"
						onclick={() => hit(i)}
					>
						<img src="{base}{mission[i].image}" alt="" width="1175" height="1992" loading="lazy" />
						<kbd>{key}</kbd>
					</button>
				{:else if mode === 'book' && i < socials.length}
					<a
						class="pad word"
						class:down={pressed === i}
						href={links[socials[i].key]}
						target="_blank"
						rel="noopener noreferrer"
					>
						<span>{socials[i].name}</span>
						<kbd>{key}</kbd>
					</a>
				{:else}
					<span class="pad blank" aria-hidden="true"></span>
				{/if}
			{/each}
		</section>

		<!-- The controls -->
		<section class="controls" aria-label="Controls">
			<div class="bank" role="group" aria-label="Bank">
				{#each modes as m (m.id)}
					<button type="button" aria-pressed={mode === m.id} onclick={() => setMode(m.id)}>
						<span class="dot" aria-hidden="true"></span>{m.label}
					</button>
				{/each}
			</div>

			<div class="transport" role="group" aria-label="Transport">
				<button type="button" onclick={() => step(-1)} aria-label="Previous" disabled={mode === 'book'}>
					<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"
						><path d="M3 2h2v12H3zM14 2v12L6 8z" /></svg
					>
				</button>
				<button type="button" class="main" onclick={playPause} aria-label={player.playing ? 'Pause' : 'Play'}>
					<svg viewBox="0 0 16 16" width="18" height="18" fill="currentColor" aria-hidden="true">
						{#if player.playing}
							<path d="M3 2h4v12H3zM9 2h4v12H9z" />
						{:else}
							<path d="M4 2l10 6-10 6z" />
						{/if}
					</svg>
				</button>
				<button type="button" onclick={() => step(1)} aria-label="Next" disabled={mode === 'book'}>
					<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"
						><path d="M11 2h2v12h-2zM2 2v12l8-6z" /></svg
					>
				</button>
				<button
					type="button"
					class="chain"
					aria-pressed={chain}
					onclick={() => (chain = !chain)}
					title="When a preview ends, play the next single"
				>
					<span class="dot" aria-hidden="true"></span>Chain
				</button>
			</div>

			<div class="volume">
				<div
					class="knob"
					role="slider"
					tabindex="0"
					aria-label="Volume"
					aria-valuemin="0"
					aria-valuemax="100"
					aria-valuenow={Math.round(player.volume * 100)}
					style:--turn="{-135 + player.volume * 270}deg"
					onpointerdown={knobDown}
					onpointermove={knobMove}
					onpointerup={() => (dragFrom = null)}
					onpointercancel={() => (dragFrom = null)}
					onkeydown={knobKey}
				>
					<i></i>
				</div>
				<span>Volume</span>
			</div>

			<p class="manual">
				Your keyboard is wired in: <kbd>1</kbd> to <kbd>7</kbd>, <kbd>Q</kbd> to <kbd>U</kbd>,
				<kbd>A</kbd> to <kbd>J</kbd> and <kbd>Z</kbd> to <kbd>M</kbd> hit the pads. <kbd>Space</kbd> plays
				and pauses.
			</p>
		</section>
	</main>

	<footer>
		<img src="{base}/images/EClan-White.png" alt={copy.label} width="87" height="24" loading="lazy" />
		<p>{copy.previews}</p>
		<p>© {new Date().getFullYear()} King E. Site by {copy.studio}.</p>
	</footer>
</div>

<VariantSwitch current="c" />
<Grain strength={0.4} />

<style>
	.vc {
		/* A piece of studio hardware: graphite body, low keys, one orange LED
		   colour. Nothing bounces and nothing is candy-coloured. */
		--page: #0b0b0b;
		--body: #1a1b1d;
		--edge: #0c0c0d;
		--seam: #303135;
		--ink: #eceae4;
		--soft: #96958e;
		--key: #26272a;
		--orange: #ff5a1f;
		--glass: #0d0e0c;
		--glow: #f2f1ea;
		display: grid;
		grid-template-rows: 1fr auto;
		justify-items: center;
		min-height: 100svh;
		padding: clamp(0.75rem, 2.5vw, 2rem) clamp(0.5rem, 2.5vw, 2rem) 1.25rem;
		background-color: var(--page);
		color: var(--ink);
		color-scheme: dark;
		--sans: Geist, 'Helvetica Neue', Arial, sans-serif;
		--mono: 'Geist Mono', ui-monospace, monospace;
		--dots: Doto, 'Geist Mono', ui-monospace, monospace;
		position: relative;
		font-family: var(--sans);
		font-size: 1rem;
		line-height: 1.45;
	}

	.vc :focus-visible {
		outline: 0.1875rem solid var(--orange);
		outline-offset: 0.1875rem;
	}

	h1,
	h2,
	p {
		margin: 0;
	}

	button {
		border: 0;
		padding: 0;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}

	kbd {
		font-family: var(--mono);
	}

	.field {
		position: fixed;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	.device,
	footer {
		position: relative;
	}

	.device {
		--lvl: 0;
		align-self: center;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: clamp(0.875rem, 1.8vw, 1.5rem);
		width: min(100%, max(150svh, 60rem), 108rem);
		padding: clamp(0.875rem, 2.2vw, 2rem);
		border: 0.0625rem solid var(--seam);
		border-radius: 0.5rem;
		/* the body is smoked: the field behind it shows through, out of focus */
		background-color: rgb(26 27 29 / 0.86);
		background-image: var(--grain);
		background-size: 15rem;
		backdrop-filter: blur(1.5rem) saturate(1.3);
		-webkit-backdrop-filter: blur(1.5rem) saturate(1.3);
		box-shadow:
			inset 0 0.0625rem 0 rgb(255 255 255 / 0.09),
			0 2.5rem 6rem -1.5rem #000,
			0 0 calc(var(--lvl) * 5rem) rgb(255 90 31 / calc(var(--lvl) * 0.26));
	}

	.plate {
		grid-column: 1 / -1;
		display: flex;
		align-items: baseline;
		gap: 0.875rem;
	}

	/* the maker's name, printed on the panel the way it is on real gear */
	h1 {
		font-size: 1.0625rem;
		font-weight: 600;
		letter-spacing: 0.16em;
		line-height: 1;
		text-transform: uppercase;
	}

	.model {
		font-family: var(--mono);
		font-size: 0.75rem;
		font-weight: 500;
		letter-spacing: 0.06em;
		color: var(--soft);
	}

	.what {
		margin-left: auto;
		font-family: var(--mono);
		font-size: 0.75rem;
		color: var(--soft);
	}

	.led {
		align-self: center;
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 50%;
		background-color: #3a3b3e;
	}

	.live .led {
		background-color: var(--orange);
		box-shadow: 0 0 calc(0.25rem + var(--lvl) * 1rem) var(--orange);
	}

	/* ---- screen */
	.lcd {
		position: relative;
		display: flex;
		flex-direction: column;
		aspect-ratio: 16 / 9;
		min-width: 0;
		overflow: hidden;
		border-radius: 0.25rem;
		background-color: var(--glass);
		color: var(--glow);
		box-shadow:
			inset 0 0 0 0.0625rem #000,
			inset 0 0 2.5rem rgb(0 0 0 / 0.8),
			0 0.0625rem 0 rgb(255 255 255 / 0.07);
		font-family: var(--mono);
	}

	.status {
		display: flex;
		gap: 1rem;
		padding: 0.875rem 1.125rem 0;
		font-family: var(--dots);
		font-size: 0.875rem;
		font-weight: 900;
		text-transform: uppercase;
		color: #8f8f86;
	}

	.status span:first-child,
	.flag {
		color: var(--orange);
	}

	.vol {
		margin-left: auto;
	}

	.single,
	.tale {
		flex: 1;
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: center;
		gap: clamp(0.875rem, 2vw, 1.5rem);
		min-height: 0;
		padding: 0.75rem 1.125rem;
	}

	.single img,
	.tale img {
		display: block;
		width: auto;
		height: 100%;
		max-height: 100%;
		min-height: 0;
		aspect-ratio: 1;
		object-fit: cover;
		border-radius: 0.1875rem;
	}

	.single,
	.tale {
		grid-template-rows: minmax(0, 1fr);
	}

	.tale img {
		aspect-ratio: 3 / 4;
		object-position: top;
	}

	.lcd h2 {
		font-family: var(--dots);
		font-size: clamp(1.625rem, 3vw, 2.75rem);
		font-weight: 900;
		line-height: 0.98;
		text-shadow: 0 0 0.6em rgb(242 241 234 / 0.4);
		text-wrap: balance;
	}

	.who {
		margin-top: 0.5rem;
		font-family: var(--sans);
		font-size: 1rem;
		font-weight: 500;
	}

	.when {
		margin-top: 0.375rem;
		font-size: 0.75rem;
		color: #a3a39a;
	}

	.lcd a {
		display: inline-block;
		margin-top: 0.75rem;
		color: var(--orange);
		font-size: 0.75rem;
		text-underline-offset: 0.25em;
	}

	.tale p:not(.when),
	.idle p:not(.when) {
		margin-top: 0.625rem;
		font-family: var(--sans);
		font-weight: 500;
		font-size: clamp(0.875rem, 1.25vw, 1.0625rem);
		line-height: 1.4;
		color: #d8d7cf;
		text-wrap: pretty;
	}

	.idle {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: center;
		max-width: 30rem;
		padding: 0.75rem 1.125rem;
	}

	.meter {
		display: flex;
		align-items: flex-end;
		gap: 1rem;
		padding: 0 1.125rem 1rem;
		font-size: 0.6875rem;
		color: #8f8f86;
	}

	.meter canvas {
		flex: 1;
		min-width: 0;
		height: clamp(1.25rem, 3vw, 2.25rem);
	}

	.meter[hidden] {
		display: none;
	}

	.progress {
		position: absolute;
		inset: auto 0 0;
		height: 0.25rem;
		background-color: var(--orange);
		transform-origin: left;
	}

	.lcd iframe {
		flex: 1;
		width: 100%;
		border: 0;
	}

	/* ---- pads */
	.pads {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		grid-template-rows: repeat(4, minmax(0, 1fr));
		gap: clamp(0.3125rem, 0.8vw, 0.625rem);
		aspect-ratio: 16 / 9;
		min-width: 0;
	}

	.pad {
		position: relative;
		display: block;
		min-width: 0;
		min-height: 0;
		overflow: hidden;
		border-radius: 0.1875rem;
		background-color: var(--key);
		box-shadow:
			inset 0 0.0625rem 0 rgb(255 255 255 / 0.1),
			0 0.0625rem 0 var(--edge);
		color: var(--ink);
		text-decoration: none;
		transition:
			transform 0.07s ease,
			filter 0.2s ease;
	}

	/* Unlit pads are dimmed, like silicone with the backlight off. */
	.pad img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		filter: saturate(0.7) brightness(0.62);
		transition: filter 0.2s ease;
	}

	.pad:hover img,
	.pad:focus-visible img,
	.pad.on img {
		filter: none;
	}

	.pad:active,
	.pad.down {
		transform: scale(0.965);
	}

	/* the light at the corner of every pad */
	.pad:not(.blank)::after {
		content: '';
		position: absolute;
		top: 0.3125rem;
		right: 0.3125rem;
		width: 0.25rem;
		height: 0.25rem;
		border-radius: 50%;
		background-color: rgb(255 255 255 / 0.28);
	}

	.pad.on {
		outline: 0.0625rem solid var(--orange);
		outline-offset: 0.0625rem;
	}

	.pad.on::after {
		background-color: var(--orange);
		box-shadow: 0 0 calc(0.25rem + var(--lvl) * 0.75rem) var(--orange);
	}

	.pad.blank {
		background-color: #141516;
		box-shadow: inset 0 0.0625rem 0.1875rem #000;
	}

	.pad.word {
		display: grid;
		place-items: center;
		padding: 0.25rem;
		font-size: clamp(0.6875rem, 0.95vw, 0.8125rem);
		font-weight: 500;
		letter-spacing: 0.04em;
		line-height: 1.1;
		text-align: center;
		text-transform: uppercase;
	}

	.pad kbd {
		position: absolute;
		left: 0.25rem;
		bottom: 0.25rem;
		min-width: 1rem;
		padding: 0.125rem 0.1875rem;
		border-radius: 0.0625rem;
		background-color: rgb(10 10 11 / 0.72);
		color: rgb(255 255 255 / 0.82);
		font-size: 0.625rem;
		line-height: 1;
		text-align: center;
		text-transform: uppercase;
	}

	/* ---- controls */
	.controls {
		grid-column: 1 / -1;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 1rem clamp(1rem, 2.5vw, 2.5rem);
	}

	.bank,
	.transport {
		display: flex;
		gap: 0.5rem;
	}

	.bank button,
	.transport button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		min-width: 2.75rem;
		height: 2.75rem;
		padding: 0 0.9375rem;
		border-radius: 0.1875rem;
		background-color: var(--key);
		box-shadow:
			inset 0 0.0625rem 0 rgb(255 255 255 / 0.1),
			0 0.0625rem 0 var(--edge);
		color: #cfcdc6;
		font-size: 0.8125rem;
		font-weight: 500;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		transition:
			transform 0.07s ease,
			background-color 0.15s ease,
			color 0.15s ease;
	}

	.bank button:hover,
	.transport button:hover:not(:disabled) {
		background-color: #2f3034;
		color: var(--ink);
	}

	.bank button:active,
	.transport button:active {
		transform: scale(0.965);
	}

	.bank button[aria-pressed='true'] {
		background-color: #34353a;
		color: #fff;
	}

	/* the one light key on the panel */
	.transport .main,
	.transport .main:hover:not(:disabled) {
		min-width: 4.25rem;
		background-color: var(--ink);
		color: #111;
	}

	.transport button:disabled {
		opacity: 0.4;
		cursor: default;
	}

	.dot {
		width: 0.4375rem;
		height: 0.4375rem;
		border-radius: 50%;
		background-color: #4a4b4f;
	}

	[aria-pressed='true'] .dot {
		background-color: var(--orange);
		box-shadow: 0 0 0.5rem var(--orange);
	}

	.volume {
		display: flex;
		align-items: center;
		gap: 0.625rem;
		font-family: var(--mono);
		font-size: 0.75rem;
		color: var(--soft);
	}

	.knob {
		position: relative;
		width: 2.75rem;
		height: 2.75rem;
		border-radius: 50%;
		background-color: #0f0f10;
		box-shadow:
			inset 0 0.0625rem 0 rgb(255 255 255 / 0.16),
			inset 0 0 0 0.25rem #1d1e20,
			0 0 0 0.0625rem #000,
			0 0.25rem 0.625rem rgb(0 0 0 / 0.6);
		cursor: ns-resize;
		touch-action: none;
		transform: rotate(var(--turn));
	}

	.knob i {
		position: absolute;
		left: 50%;
		top: 0.3125rem;
		width: 0.125rem;
		height: 0.6875rem;
		margin-left: -0.0625rem;
		background-color: var(--ink);
	}

	.manual {
		flex: 1 1 18rem;
		max-width: 26rem;
		margin-left: auto;
		font-size: 0.875rem;
		line-height: 1.6;
		color: var(--soft);
		text-wrap: pretty;
	}

	.manual kbd {
		padding: 0.0625rem 0.3125rem;
		border-radius: 0.125rem;
		background-color: #2c2d31;
		font-size: 0.6875rem;
		color: var(--ink);
	}

	footer {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem 2rem;
		width: min(100%, max(150svh, 60rem), 108rem);
		padding: 1.25rem clamp(0.5rem, 2.2vw, 2rem) 0;
		font-size: 0.875rem;
		color: #a9a8a1;
	}

	footer img {
		display: block;
		opacity: 0.85;
	}

	@media (max-width: 64rem) {
		.manual {
			display: none;
		}
	}

	/* One column on phones and on tablets held upright. */
	@media (max-width: 40rem), (max-width: 56rem) and (orientation: portrait) {
		.device {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	@media (max-width: 40rem) {
		.vc {
			padding-right: 2.25rem;
		}

		.what {
			display: none;
		}

		.led {
			margin-left: auto;
		}

		.lcd {
			aspect-ratio: 4 / 3;
		}

		.single img {
			width: 100%;
			height: auto;
		}

		.single {
			grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
		}

		.lcd h2 {
			font-size: 1.375rem;
		}

		.who {
			margin-top: 0.375rem;
			font-size: 0.875rem;
			line-height: 1.3;
		}

		.when,
		.lcd a {
			font-size: 0.6875rem;
		}

		.lcd a {
			margin-top: 0.5rem;
		}

		.pads {
			grid-template-columns: repeat(4, minmax(0, 1fr));
			grid-template-rows: none;
			grid-auto-rows: auto;
			aspect-ratio: auto;
		}

		.pad {
			aspect-ratio: 1;
		}

		.bank {
			width: 100%;
		}

		.bank button {
			flex: 1;
			padding: 0 0.25rem;
			font-size: 0.875rem;
		}

		.bank .dot {
			display: none;
		}
	}

	/* A narrow phone gets a square screen, so a long title still fits. */
	@media (max-width: 30rem) {
		.lcd {
			aspect-ratio: 1;
		}
	}

	@media (hover: none) {
		.pad kbd {
			display: none;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.pad,
		.bank button,
		.transport button {
			transition: none;
		}
	}
</style>
