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
		youtubeEmbed
	} from '$lib/data/site';
	import { player } from '$lib/player.svelte';
	import { pageTheme } from '$lib/page-theme';
	import VariantSwitch from '$lib/VariantSwitch.svelte';
	import { createSignal, createStatic, palette, type Signal } from '$lib/variants/f/signal';

	// King E FM. The dial is a calendar: every single sits at the day it came
	// out, so tuning left to right plays his career in order.
	type Band = 'fm' | 'tv' | 'talk' | 'call';
	const bands: { id: Band; label: string; what: string }[] = [
		{ id: 'fm', label: 'FM', what: 'Singles' },
		{ id: 'tv', label: 'TV', what: 'Videos' },
		{ id: 'talk', label: 'Talk', what: 'His story' },
		{ id: 'call', label: 'Call in', what: 'Book him' }
	];

	const DAY = 86400000;
	const PX_PER_DAY = 3.2;
	const GAP = 150;
	const LOCK = 9;
	const tracks = [...catalog].reverse();
	const stamp = (iso: string) => {
		const [y, m, d] = iso.split('-').map(Number);
		return Date.UTC(y, m - 1, d);
	};
	const origin = stamp(tracks[0].released);
	const spots: Record<Band, number[]> = {
		fm: tracks.map((t) => ((stamp(t.released) - origin) / DAY) * PX_PER_DAY),
		tv: videos.map((_, i) => i * GAP),
		talk: mission.map((_, i) => i * GAP),
		call: socials.map((_, i) => i * GAP)
	};
	const names: Record<Band, string[]> = {
		fm: tracks.map((t) => t.title),
		tv: videos.map((v) => v.title),
		talk: mission.map((m) => m.lead),
		call: socials.map((s) => s.name)
	};

	// Month and year marks under the FM stations.
	const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
	const ticks: { x: number; label: string; year: boolean }[] = [];
	{
		const opened = new Date(origin);
		const end = stamp(tracks[tracks.length - 1].released);
		let y = opened.getUTCFullYear();
		let m = opened.getUTCMonth();
		for (;;) {
			const at = Date.UTC(y, m, 1);
			if (at > end + 31 * DAY) break;
			if (at >= origin - 15 * DAY) {
				ticks.push({ x: ((at - origin) / DAY) * PX_PER_DAY, label: m === 0 ? String(y) : months[m], year: m === 0 });
			}
			if (++m > 11) {
				m = 0;
				y++;
			}
		}
	}

	const palettes: Record<Exclude<Band, 'fm'>, [number, number, number][]> = {
		tv: [
			[0.16, 0.3, 1],
			[0.1, 0.08, 0.3],
			[0.75, 0.3, 0.95]
		],
		talk: [
			[0.85, 0.1, 0.06],
			[0.3, 0.05, 0.04],
			[1, 0.75, 0.1]
		],
		call: [
			[0.05, 0.6, 0.4],
			[0.04, 0.16, 0.14],
			[0.95, 0.85, 0.3]
		]
	};

	let band = $state<Band>('fm');
	const start = spots.fm[spots.fm.length - 1]; // the newest single
	let pos = $state(start);
	let locked = $state(tracks.length - 1); // station under the needle, or -1 for dead air
	let power = $state(false);
	let dragging = $state(false);
	let watching = $state(false);
	let sky: HTMLCanvasElement;

	const remembered: Record<Band, number> = { fm: start, tv: 0, talk: 0, call: 0 };
	let target = start;
	const noise = createStatic();
	let signal: Signal | null = null;

	const nearest = (at: number, list = spots[band]) =>
		list.reduce((best, x, i) => (Math.abs(x - at) < Math.abs(list[best] - at) ? i : best), 0);
	const tuned = $derived(nearest(pos));
	const track = $derived(tracks[Math.min(tuned, tracks.length - 1)]);
	const needleDate = $derived(
		formatDate(new Date(origin + Math.round(pos / PX_PER_DAY) * DAY).toISOString().slice(0, 10))
	);

	function tune(index: number) {
		const list = spots[band];
		target = list[Math.max(0, Math.min(list.length - 1, index))];
	}

	function setBand(next: Band) {
		if (next === band) return;
		remembered[band] = target;
		band = next;
		watching = false;
		pos = target = remembered[next];
		if (next !== 'fm') player.pause();
	}

	function togglePower() {
		power = !power;
		if (power) {
			player.listen();
			noise.start();
			if (band !== 'fm') setBand('fm');
			if (locked >= 0) void player.play(tracks[locked]);
		} else {
			player.pause();
			noise.set(0);
		}
	}

	// Dragging the dial.
	let from: { x: number; pos: number; moved: number } | null = null;
	function down(e: PointerEvent) {
		from = { x: e.clientX, pos, moved: 0 };
		dragging = true;
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
	}
	function drag(e: PointerEvent) {
		if (!from) return;
		const list = spots[band];
		from.moved = Math.max(from.moved, Math.abs(e.clientX - from.x));
		pos = target = Math.max(-40, Math.min(list[list.length - 1] + 40, from.pos - (e.clientX - from.x)));
	}
	function up(e: PointerEvent) {
		if (!from) return;
		const tapped = from.moved < 5;
		from = null;
		dragging = false;
		if (tapped) {
			// A tap on the scale tunes to wherever was tapped.
			const centre = (e.currentTarget as HTMLElement).getBoundingClientRect();
			tune(nearest(pos + e.clientX - (centre.left + centre.width / 2)));
		} else tune(nearest(pos));
	}
	let wheelTimer = 0;
	function wheel(e: WheelEvent) {
		e.preventDefault();
		const list = spots[band];
		const by = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
		pos = target = Math.max(-40, Math.min(list[list.length - 1] + 40, pos + by * 0.6));
		clearTimeout(wheelTimer);
		wheelTimer = window.setTimeout(() => tune(nearest(pos)), 220);
	}
	function dialKey(e: KeyboardEvent) {
		const by = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
		if (e.key === 'Home') tune(0);
		else if (e.key === 'End') tune(spots[band].length - 1);
		else if (by) tune(nearest(target) + by);
		else return;
		e.preventDefault();
		e.stopPropagation();
	}

	// When a preview ends the dial drifts on to the next release.
	let heard = player.finished;
	$effect(() => {
		const count = player.finished;
		if (count === heard) return;
		heard = count;
		if (power && band === 'fm') tune(locked >= 0 && locked < tracks.length - 1 ? locked + 1 : 0);
	});

	// The colours follow whatever is tuned in.
	$effect(() => {
		if (band !== 'fm') {
			signal?.tint(palettes[band]);
			return;
		}
		const src = `${base}${track.cover}-320.webp`;
		let stale = false;
		palette(src).then(
			(colours) => !stale && signal?.tint(colours),
			() => {}
		);
		return () => (stale = true);
	});

	onMount(() => {
		const restoreTheme = pageTheme('#08080a');
		const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		signal = createSignal(sky, calm);
		signal?.tint(palettes.talk);
		let raf = 0;
		let settled = 0;

		const loop = () => {
			raf = requestAnimationFrame(loop);
			if (!from && Math.abs(target - pos) > 0.05) {
				pos = calm ? target : pos + (target - pos) * 0.16;
			} else if (!from) pos = target;

			const list = spots[band];
			const i = nearest(pos, list);
			const off = Math.abs(list[i] - pos);
			const now = off < LOCK ? i : -1;
			if (now !== locked) {
				locked = now;
				settled = performance.now();
				if (now < 0) player.pause();
			}
			// Only start a station once the needle has rested on it for a moment,
			// so sweeping the dial does not fire every single on the way past.
			if (band === 'fm' && power && locked >= 0 && settled && performance.now() - settled > 180) {
				settled = 0;
				void player.play(tracks[locked]);
			}
			const snow = band === 'fm' ? Math.min(1, off / (LOCK * 2.5)) : 0;
			noise.set(power && band === 'fm' ? snow : 0);
			signal?.set(player.level('low'), snow);
		};
		raf = requestAnimationFrame(loop);

		const onKey = (e: KeyboardEvent) => {
			if (e.metaKey || e.ctrlKey || e.altKey) return;
			if (e.target instanceof Element && e.target.closest('input, button, a, [role="slider"]')) return;
			if (e.key === 'ArrowRight') tune(nearest(target) + 1);
			else if (e.key === 'ArrowLeft') tune(nearest(target) - 1);
			else if (e.key === ' ') {
				e.preventDefault();
				togglePower();
			}
		};
		window.addEventListener('keydown', onKey);

		return () => {
			restoreTheme();
			cancelAnimationFrame(raf);
			window.removeEventListener('keydown', onKey);
			signal?.dispose();
			noise.stop();
			player.close();
		};
	});
</script>

<svelte:head>
	<link
		href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Syne:wght@500;800&display=swap"
		rel="stylesheet"
	/>
</svelte:head>

<div class="vf" class:on={power}>
	<canvas class="sky" bind:this={sky} aria-hidden="true"></canvas>

	<header class="top">
		<div class="brand">
			<img src="{base}/images/logo.png" alt="" width="30" height="30" />
			<h1>King E <span>FM</span></h1>
		</div>
		<div class="bands" role="group" aria-label="Band">
			{#each bands as b (b.id)}
				<button type="button" aria-pressed={band === b.id} onclick={() => setBand(b.id)}>
					<span>{b.label}</span><small>{b.what}</small>
				</button>
			{/each}
		</div>
		<label class="vol">
			<span>Vol</span>
			<input
				type="range"
				min="0"
				max="1"
				step="0.05"
				value={player.volume}
				oninput={(e) => player.setVolume(Number(e.currentTarget.value))}
				aria-label="Volume"
			/>
		</label>
	</header>

	<main class="display" aria-live="polite">
		{#if band === 'fm'}
			<div class="station">
				<img
					class="cover"
					class:dim={locked < 0}
					src="{base}{track.cover}-900.webp"
					alt="Cover of {track.title}"
					width="900"
					height="900"
				/>
				<div class="words">
					<p class="readout">
						<span class="lamp" aria-hidden="true"></span>
						{#if locked < 0}
							Between stations / {needleDate}
						{:else}
							{power ? (player.failed ? 'No signal' : player.playing ? 'On air' : 'Tuned') : 'Tuned'} / {formatDate(track.released)}
						{/if}
					</p>
					<h2 class:ghost={locked < 0}>{locked < 0 ? 'Static' : track.title}</h2>
					<p class="detail">
						{#if locked < 0}
							Keep turning. The next single is close.
						{:else}
							{track.feat ? `King E with ${track.feat}` : 'King E'} / {track.duration}
						{/if}
					</p>
					<div class="actions">
						<button type="button" class="power" onclick={togglePower} aria-pressed={power}>
							<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"
								><path d="M8 1v6M4.2 3.6a5.5 5.5 0 1 0 7.6 0" /></svg
							>
							{power ? 'Switch off' : 'Switch on'}
						</button>
						{#if locked >= 0}
							<a href={track.appleMusic} target="_blank" rel="noopener noreferrer">Full song</a>
						{/if}
					</div>
				</div>
			</div>
		{:else if band === 'tv'}
			<div class="tv">
				<div class="tube">
					{#if watching}
						{#key tuned}
							<iframe
								src={youtubeEmbed(videos[tuned].id)}
								title={videos[tuned].title}
								allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
								allowfullscreen
							></iframe>
						{/key}
					{:else}
						<button type="button" onclick={() => (watching = true)}>
							<img src="{base}/images/videos/{videos[tuned].id}.webp" alt="" width="1280" height="720" />
							<span>Watch</span>
						</button>
					{/if}
				</div>
				<div class="words">
					<p class="readout">Channel {tuned + 1} of {videos.length} / {videos[tuned].note}</p>
					<h2 class="mid">{videos[tuned].title}</h2>
				</div>
			</div>
		{:else if band === 'talk'}
			<div class="station">
				<img class="cover tall" src="{base}{mission[tuned].image}" alt={mission[tuned].alt} width="1175" height="1992" />
				<div class="words">
					<p class="readout">Talk / Part {tuned + 1} of {mission.length}</p>
					<h2 class="mid">{mission[tuned].lead}</h2>
					<p class="say">{mission[tuned].text}</p>
					{#if tuned === 0}<p class="say">{copy.pitch}</p>{/if}
				</div>
			</div>
		{:else}
			<div class="words call">
				<p class="readout">Call in / Bengaluru, India</p>
				<h2 class="mid">Book King E.</h2>
				<p class="say">{copy.booking}</p>
				<div class="actions">
					<a class="power" href={links[socials[tuned].key]} target="_blank" rel="noopener noreferrer">
						{socials[tuned].name}: {socials[tuned].does}
					</a>
					{#if links.email}<a href="mailto:{links.email}">{links.email}</a>{/if}
				</div>
			</div>
		{/if}
	</main>

	<!-- The dial -->
	<div class="tuner">
		<button type="button" class="step" onclick={() => tune(nearest(target) - 1)} aria-label="Previous station">
			<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"
				><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="2" /></svg
			>
		</button>
		<div
			class="dial"
			class:dragging
			role="slider"
			tabindex="0"
			aria-label="Tuning dial"
			aria-valuemin="1"
			aria-valuemax={spots[band].length}
			aria-valuenow={tuned + 1}
			aria-valuetext={names[band][tuned]}
			onpointerdown={down}
			onpointermove={drag}
			onpointerup={up}
			onpointercancel={up}
			onwheel={wheel}
			onkeydown={dialKey}
		>
			<div class="scale" style:transform="translate3d({-pos}px, 0, 0)">
				{#if band === 'fm'}
					{#each ticks as t (t.x)}
						<span class="tick" class:year={t.year} style:left="{t.x}px">{t.label}</span>
					{/each}
				{/if}
				{#each spots[band] as x, i (i)}
					<span class="mark" class:here={locked === i} style:left="{x}px">
						{#if band !== 'fm'}<em>{names[band][i]}</em>{/if}
					</span>
				{/each}
			</div>
			<i class="needle" aria-hidden="true"></i>
		</div>
		<button type="button" class="step" onclick={() => tune(nearest(target) + 1)} aria-label="Next station">
			<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"
				><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" /></svg
			>
		</button>
	</div>

	<footer>
		<p>
			{#if band === 'fm'}Drag the dial through {tracks[0].year} to {tracks[tracks.length - 1].year}. Every mark is a
				single, on the day it came out.{:else}Drag the dial or use the arrow keys.{/if}
		</p>
		<p>{copy.label} / © {new Date().getFullYear()} King E / Site by {copy.studio}</p>
	</footer>
</div>

<VariantSwitch current="f" />

<style>
	.vf {
		--ink: #f5f3ee;
		--soft: rgb(245 243 238 / 0.72);
		--red: #ff4a3a;
		--mono: 'DM Mono', ui-monospace, monospace;
		position: relative;
		display: grid;
		grid-template-rows: auto minmax(0, 1fr) auto auto;
		height: 100svh;
		min-height: 36rem;
		overflow: hidden;
		background:
			radial-gradient(circle at 30% 30%, #5a1410, transparent 60%),
			#08080a;
		color: var(--ink);
		color-scheme: dark;
		font-family: Syne, 'Helvetica Neue', Arial, sans-serif;
		font-size: 1.0625rem;
		font-weight: 500;
		line-height: 1.45;
	}

	.vf :focus-visible {
		outline: 0.125rem solid var(--ink);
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

	a {
		color: inherit;
		text-underline-offset: 0.25em;
	}

	.sky {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	.top,
	.display,
	.tuner,
	footer {
		position: relative;
		z-index: 1;
	}

	/* ---- top */
	.top {
		display: flex;
		align-items: center;
		gap: 1rem clamp(1rem, 3vw, 2.5rem);
		padding: 1rem clamp(2.75rem, 4vw, 3.5rem) 0 clamp(1rem, 3vw, 2.5rem);
	}

	.brand {
		display: flex;
		align-items: center;
		gap: 0.625rem;
	}

	.brand img {
		display: block;
	}

	h1 {
		font-size: 1.375rem;
		font-weight: 800;
		letter-spacing: -0.02em;
		white-space: nowrap;
	}

	h1 span {
		color: var(--red);
	}

	.bands {
		display: flex;
		margin-left: auto;
		border: 0.0625rem solid rgb(245 243 238 / 0.4);
		border-radius: 0.5rem;
		background-color: rgb(8 8 10 / 0.45);
		backdrop-filter: blur(0.75rem);
	}

	.bands button {
		display: grid;
		justify-items: start;
		padding: 0.4375rem 0.875rem;
		border-radius: 0.4375rem;
		font-weight: 800;
		line-height: 1.15;
	}

	.bands small {
		font-family: var(--mono);
		font-size: 0.6875rem;
		font-weight: 400;
		opacity: 0.75;
	}

	.bands button:hover {
		background-color: rgb(245 243 238 / 0.12);
	}

	.bands button[aria-pressed='true'] {
		background-color: var(--ink);
		color: #0b0b0c;
	}

	.vol {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-family: var(--mono);
		font-size: 0.75rem;
	}

	.vol input {
		width: 5.5rem;
		accent-color: var(--ink);
	}

	/* ---- display */
	.display {
		display: grid;
		align-items: center;
		min-height: 0;
		padding: 1rem clamp(2.75rem, 5vw, 5rem) 1rem clamp(1rem, 5vw, 5rem);
	}

	.station {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: center;
		gap: clamp(1.25rem, 4vw, 4rem);
		min-height: 0;
	}

	.cover {
		display: block;
		width: clamp(9rem, 26vw, 22rem);
		height: auto;
		max-height: 52svh;
		aspect-ratio: 1;
		object-fit: cover;
		box-shadow: 0 2rem 5rem rgb(0 0 0 / 0.5);
		transition:
			opacity 0.3s ease,
			filter 0.3s ease;
	}

	.cover.tall {
		width: auto;
		height: min(52svh, 30rem);
		aspect-ratio: 3 / 4;
		object-position: top;
	}

	.cover.dim {
		opacity: 0.35;
		filter: grayscale(1) blur(0.125rem);
	}

	.readout {
		display: flex;
		align-items: center;
		gap: 0.625rem;
		font-family: var(--mono);
		font-size: 0.8125rem;
		font-weight: 500;
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}

	.lamp {
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 50%;
		background-color: rgb(245 243 238 / 0.35);
	}

	.on .lamp {
		background-color: var(--red);
		box-shadow: 0 0 0.75rem var(--red);
	}

	h2 {
		margin-top: 0.75rem;
		font-size: clamp(2.75rem, 9vw, 8.5rem);
		font-weight: 800;
		letter-spacing: -0.045em;
		line-height: 0.9;
		text-wrap: balance;
		overflow-wrap: anywhere;
		text-shadow: 0 0.25rem 2.5rem rgb(0 0 0 / 0.35);
	}

	h2.mid {
		font-size: clamp(2.25rem, 5.6vw, 5rem);
		line-height: 0.96;
	}

	h2.ghost {
		opacity: 0.45;
	}

	.detail,
	.say {
		margin-top: 1rem;
		max-width: 34rem;
		font-size: 1.1875rem;
		text-wrap: pretty;
	}

	.say + .say {
		margin-top: 0.625rem;
		color: var(--soft);
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 1.5rem;
		margin-top: 1.5rem;
		font-weight: 800;
	}

	.power {
		display: inline-flex;
		align-items: center;
		gap: 0.625rem;
		padding: 0.875rem 1.25rem;
		border-radius: 0.5rem;
		background-color: var(--ink);
		color: #0b0b0c;
		font-weight: 800;
		text-decoration: none;
	}

	.power:hover {
		background-color: #fff;
	}

	.power:active {
		transform: translateY(1px);
	}

	.power[aria-pressed='true'] {
		background-color: var(--red);
		color: #fff;
	}

	.tv {
		display: grid;
		grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
		align-items: center;
		gap: clamp(1.25rem, 4vw, 4rem);
		min-height: 0;
	}

	.tube {
		aspect-ratio: 16 / 9;
		max-height: 58svh;
		justify-self: start;
		width: 100%;
		background-color: #000;
		box-shadow: 0 2rem 5rem rgb(0 0 0 / 0.5);
	}

	.tube iframe,
	.tube button,
	.tube img {
		display: block;
		width: 100%;
		height: 100%;
		border: 0;
		object-fit: cover;
	}

	.tube button {
		position: relative;
	}

	.tube button span {
		position: absolute;
		left: 1rem;
		bottom: 1rem;
		padding: 0.75rem 1.125rem;
		border-radius: 0.5rem;
		background-color: var(--ink);
		color: #0b0b0c;
		font-weight: 800;
	}

	/* ---- dial */
	.tuner {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		border-block: 0.0625rem solid rgb(245 243 238 / 0.35);
		background-color: rgb(8 8 10 / 0.5);
		backdrop-filter: blur(0.75rem);
	}

	.step {
		display: grid;
		place-items: center;
		width: 3.25rem;
	}

	.step:hover {
		background-color: rgb(245 243 238 / 0.12);
	}

	.step:last-child {
		margin-right: 1.75rem;
	}

	.dial {
		position: relative;
		height: 6.5rem;
		overflow: hidden;
		border-inline: 0.0625rem solid rgb(245 243 238 / 0.35);
		cursor: grab;
		touch-action: none;
		user-select: none;
	}

	.dial.dragging {
		cursor: grabbing;
	}

	.dial:focus-visible {
		outline-offset: -0.25rem;
	}

	.scale {
		position: absolute;
		left: 50%;
		top: 0;
		height: 100%;
		will-change: transform;
	}

	.tick {
		position: absolute;
		bottom: 0.5rem;
		padding-left: 0.3125rem;
		border-left: 0.0625rem solid rgb(245 243 238 / 0.4);
		font-family: var(--mono);
		font-size: 0.6875rem;
		line-height: 1.6;
		text-transform: uppercase;
		color: var(--soft);
		white-space: nowrap;
	}

	.tick.year {
		padding-top: 1rem;
		border-left-color: var(--ink);
		color: var(--ink);
		font-weight: 500;
	}

	.mark {
		position: absolute;
		top: 1rem;
		width: 0.1875rem;
		height: 2.25rem;
		margin-left: -0.09375rem;
		background-color: var(--ink);
	}

	.mark.here {
		background-color: var(--red);
		box-shadow: 0 0 0.75rem var(--red);
	}

	.mark em {
		position: absolute;
		top: 2.75rem;
		left: 50%;
		font-family: var(--mono);
		font-size: 0.75rem;
		font-style: normal;
		white-space: nowrap;
		color: var(--soft);
		transform: translateX(-50%);
		max-width: 8.5rem;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.mark.here em {
		color: var(--ink);
	}

	.needle {
		position: absolute;
		left: 50%;
		top: 0;
		bottom: 0;
		width: 0.125rem;
		margin-left: -0.0625rem;
		background-color: var(--red);
		pointer-events: none;
	}

	.needle::before {
		content: '';
		position: absolute;
		top: 0;
		left: 50%;
		border: 0.4375rem solid transparent;
		border-top-color: var(--red);
		transform: translateX(-50%);
	}

	footer {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0.25rem 2rem;
		padding: 0.75rem clamp(2.75rem, 4vw, 3.5rem) 0.875rem clamp(1rem, 3vw, 2.5rem);
		font-family: var(--mono);
		font-size: 0.75rem;
		color: var(--soft);
	}

	@media (max-width: 52rem) {
		.vf {
			height: auto;
			min-height: 100svh;
		}

		.top {
			flex-wrap: wrap;
		}

		.vol {
			display: none;
		}

		.bands {
			order: 3;
			width: 100%;
			margin-left: 0;
		}

		.bands button {
			flex: 1;
			padding-inline: 0.5rem;
		}

		.station,
		.tv {
			grid-template-columns: minmax(0, 1fr);
		}

		.cover {
			width: min(58vw, 15rem);
		}

		.cover.tall {
			height: 15rem;
		}

		.display {
			padding-block: 1.5rem;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.cover {
			transition: none;
		}
	}
</style>
