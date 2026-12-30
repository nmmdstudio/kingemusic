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
	import Grain from '$lib/Grain.svelte';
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
	// Where the needle is, in pixels along the scale. It moves every frame, so
	// it is a plain number and the loop below writes it straight to the dial;
	// only the things people read (which station, what date) are reactive.
	let pos = start;
	let tuned = $state(tracks.length - 1);
	let needleDate = $state('');
	let onAir = $state(tracks.length - 1); // the last station the needle came to rest on
	let scaleEl: HTMLElement;
	const markEls: HTMLElement[] = $state([]);
	let locked = $state(tracks.length - 1); // station under the needle, or -1 for dead air
	let power = $state(false);
	let dragging = $state(false);
	let watching = $state(false);
	let sky: HTMLCanvasElement;
	let ring: HTMLCanvasElement | undefined = $state();

	const remembered: Record<Band, number> = { fm: start, tv: 0, talk: 0, call: 0 };
	let target = start;
	const noise = createStatic();
	let signal: Signal | null = null;

	const nearest = (at: number, list = spots[band]) =>
		list.reduce((best, x, i) => (Math.abs(x - at) < Math.abs(list[best] - at) ? i : best), 0);
	const track = $derived(tracks[Math.min(tuned, tracks.length - 1)]);
	const dateAt = (at: number) =>
		formatDate(new Date(origin + Math.round(at / PX_PER_DAY) * DAY).toISOString().slice(0, 10));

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
		tuned = nearest(pos, spots[next]);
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

	// Dragging the dial. Let go while it is moving and it coasts on a little
	// before it settles on the nearest station.
	let from: { x: number; pos: number; moved: number; at: number; speed: number } | null = null;
	const within = (at: number) => {
		const list = spots[band];
		return Math.max(-40, Math.min(list[list.length - 1] + 40, at));
	};
	function down(e: PointerEvent) {
		from = { x: e.clientX, pos, moved: 0, at: e.timeStamp, speed: 0 };
		dragging = true;
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
	}
	function drag(e: PointerEvent) {
		if (!from) return;
		from.moved = Math.max(from.moved, Math.abs(e.clientX - from.x));
		const next = within(from.pos - (e.clientX - from.x));
		const dt = Math.max(1, e.timeStamp - from.at);
		// pixels a millisecond, smoothed so one late event does not decide the throw
		from.speed += ((next - pos) / dt - from.speed) * 0.4;
		from.at = e.timeStamp;
		pos = target = next;
	}
	function up(e: PointerEvent) {
		if (!from) return;
		const tapped = from.moved < 5;
		const throwBy = e.timeStamp - from.at < 80 ? from.speed * 180 : 0;
		from = null;
		dragging = false;
		if (tapped) {
			// A tap on the scale tunes to wherever was tapped.
			const centre = (e.currentTarget as HTMLElement).getBoundingClientRect();
			tune(nearest(pos + e.clientX - (centre.left + centre.width / 2)));
		} else tune(nearest(within(pos + throwBy)));
	}
	let wheelTimer = 0;
	function wheel(e: WheelEvent) {
		e.preventDefault();
		// a mouse wheel reports lines, a trackpad pixels
		const unit = e.deltaMode === 1 ? 16 : 1;
		const by = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * unit;
		// the needle glides after the wheel instead of jumping with it
		target = within(target + by * 0.6);
		clearTimeout(wheelTimer);
		wheelTimer = window.setTimeout(() => tune(nearest(target)), 200);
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
		// only once the needle has come to rest: reading a cover's colours for
		// every station it sweeps past would make the dial stutter
		const src = `${base}${tracks[onAir].cover}-320.webp`;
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

		let last = performance.now();
		const near: number[] = [];
		let bandWas = band;
		const loop = (now: number) => {
			raf = requestAnimationFrame(loop);
			const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
			last = now;
			if (!from) {
				// ease towards the target at the same pace whatever the screen's refresh rate
				const gap = target - pos;
				pos = calm || Math.abs(gap) < 0.05 ? target : pos + gap * (1 - Math.exp(-dt * 11));
			}
			scaleEl.style.transform = `translate3d(${(-pos).toFixed(2)}px, 0, 0)`;

			const list = spots[band];
			const i = nearest(pos, list);
			if (i !== tuned) tuned = i;
			if (band !== bandWas) {
				// a new band is a new set of marks, none of them styled yet
				bandWas = band;
				near.length = 0;
			}
			// marks rise as they come under the needle, like a lens over the scale
			for (let k = 0; k < list.length; k++) {
				const el = markEls[k];
				if (!el) continue;
				const rise = Math.max(0, 1 - Math.abs(list[k] - pos) / 150);
				if (Math.abs(rise - (near[k] ?? -1)) < 0.004) continue;
				near[k] = rise;
				el.style.transform = `scaleY(${(1 + rise * 1.17).toFixed(3)})`;
				el.style.opacity = (0.45 + rise * 0.55).toFixed(3);
			}
			near.length = list.length;
			const off = Math.abs(list[i] - pos);
			const here = off < LOCK ? i : -1;
			if (here !== locked) {
				locked = here;
				settled = now;
				if (here < 0) player.pause();
			}
			if (locked < 0 && band === 'fm') {
				const date = dateAt(pos);
				if (date !== needleDate) needleDate = date;
			}
			// Only start a station once the needle has rested on it for a moment,
			// so sweeping the dial does not fire every single on the way past.
			if (band === 'fm' && locked >= 0 && settled && now - settled > 180) {
				settled = 0;
				onAir = locked;
				if (power) void player.play(tracks[locked]);
			}
			const snow = band === 'fm' ? Math.min(1, off / (LOCK * 2.5)) : 0;
			noise.set(power && band === 'fm' ? snow : 0);
			signal?.set(player.level('low'), snow);
			halo();
		};

		// The meter under the cover: the spectrum of what is playing, in the
		// stacked segments of a hi-fi level display.
		const halo = () => {
			if (!ring) return;
			const w = ring.clientWidth;
			const h = ring.clientHeight;
			if (!w || !h) return;
			const dpr = Math.min(window.devicePixelRatio || 1, 2);
			if (ring.width !== Math.round(w * dpr) || ring.height !== Math.round(h * dpr)) {
				ring.width = Math.round(w * dpr);
				ring.height = Math.round(h * dpr);
			}
			const ctx = ring.getContext('2d')!;
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			ctx.clearRect(0, 0, w, h);
			const bars = Math.max(16, Math.min(40, Math.floor(w / 10)));
			const rows = 7;
			const data = player.spectrum(bars);
			const gap = 2;
			const bw = (w - gap * (bars - 1)) / bars;
			const bh = (h - gap * (rows - 1)) / rows;
			for (let i = 0; i < bars; i++) {
				const lit = Math.round(data[i] * rows);
				for (let r = 0; r < rows; r++) {
					ctx.fillStyle =
						r < lit ? (r >= rows - 2 ? '#ff4a3a' : '#f5f3ee') : 'rgba(245, 243, 238, 0.13)';
					ctx.fillRect(i * (bw + gap), h - (r + 1) * bh - r * gap, bw, bh);
				}
			}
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
		href="https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@800;900&family=DM+Mono:wght@400;500&family=DM+Sans:opsz,wght@9..40,400;9..40,600&display=swap"
		rel="stylesheet"
	/>
</svelte:head>

{#snippet chevron(d: string)}
	<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"
		><path {d} fill="none" stroke="currentColor" stroke-width="2" /></svg
	>
{/snippet}

<div class="vf" class:on={power} class:air={power && player.playing}>
	<canvas class="sky" bind:this={sky} aria-hidden="true"></canvas>

	<header class="top">
		<div class="brand">
			<img src="{base}/images/logo.png" alt="" width="28" height="28" />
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
			<div class="stage">
				<div class="disc" class:dim={locked < 0}>
					<canvas bind:this={ring} aria-hidden="true"></canvas>
					<img src="{base}{track.cover}-900.webp" alt="Cover of {track.title}" width="900" height="900" />
				</div>
				<div class="words">
					<p class="readout">
						<span class="lamp" aria-hidden="true"></span>
						{#if locked < 0}
							<span>Between stations</span><span>{needleDate}</span>
						{:else}
							<span>{power ? (player.failed ? 'No signal' : player.playing ? 'On air' : 'Tuned') : 'Tuned'}</span>
							<span>{formatDate(track.released)}</span>
							<span>{locked + 1} of {tracks.length}</span>
						{/if}
					</p>
					<h2 class:ghost={locked < 0}>{locked < 0 ? 'Static' : track.title}</h2>
					<p class="detail">
						{#if locked < 0}
							Keep turning. The next single is close.
						{:else}
							{track.feat ? `King E with ${track.feat}` : 'King E'}, {track.duration}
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
							<a href={track.appleMusic} target="_blank" rel="noopener noreferrer">Hear the full song</a>
						{/if}
					</div>
				</div>
			</div>
		{:else if band === 'tv'}
			<div class="stage wide">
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
					<p class="readout"><span>Channel {tuned + 1} of {videos.length}</span><span>{videos[tuned].note}</span></p>
					<h2 class="mid">{videos[tuned].title}</h2>
				</div>
			</div>
		{:else if band === 'talk'}
			<div class="stage">
				<img class="portrait" src="{base}{mission[tuned].image}" alt={mission[tuned].alt} width="1175" height="1992" />
				<div class="words">
					<p class="readout"><span>Talk</span><span>Part {tuned + 1} of {mission.length}</span></p>
					<h2 class="mid">{mission[tuned].lead}</h2>
					<p class="say">{mission[tuned].text}</p>
					{#if tuned === 0}<p class="say">{copy.pitch}</p>{/if}
				</div>
			</div>
		{:else}
			<div class="stage solo">
				<div class="words">
					<p class="readout"><span>Call in</span><span>Bengaluru, India</span></p>
					<h2 class="mid">Book King E.</h2>
					<p class="say">{copy.booking}</p>
					<div class="actions">
						<a class="power" href={links[socials[tuned].key]} target="_blank" rel="noopener noreferrer">
							{socials[tuned].name}: {socials[tuned].does}
						</a>
						{#if links.email}<a href="mailto:{links.email}">{links.email}</a>{/if}
					</div>
				</div>
			</div>
		{/if}
	</main>

	<!-- The dial -->
	<div class="tuner">
		<button type="button" class="step" onclick={() => tune(nearest(target) - 1)} aria-label="Previous station" disabled={tuned === 0}>
			{@render chevron('M10 3L5 8l5 5')}
			<span>{tuned > 0 ? names[band][tuned - 1] : 'Start of the dial'}</span>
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
			<div class="scale" bind:this={scaleEl}>
				{#if band === 'fm'}
					{#each ticks as t (t.x)}
						<span class="tick" class:year={t.year} style:left="{t.x}px">{t.label}</span>
					{/each}
				{/if}
				{#each spots[band] as x, i (i)}
					<span class="mark" class:here={locked === i} style:left="{x}px">
						<i bind:this={markEls[i]}></i>
						{#if band !== 'fm'}<em>{names[band][i]}</em>{/if}
					</span>
				{/each}
			</div>
			<i class="needle" aria-hidden="true"></i>
		</div>
		<button
			type="button"
			class="step next"
			onclick={() => tune(nearest(target) + 1)}
			aria-label="Next station"
			disabled={tuned === spots[band].length - 1}
		>
			<span>{tuned < spots[band].length - 1 ? names[band][tuned + 1] : 'End of the dial'}</span>
			{@render chevron('M6 3l5 5-5 5')}
		</button>
	</div>

	<footer>
		<p>
			{#if band === 'fm'}The dial is a calendar, {tracks[0].year} to {tracks[tracks.length - 1].year}. Every mark is a
				single on the day it came out. Drag it, scroll it or use the arrow keys.{:else}Drag the dial or use the arrow
				keys.{/if}
		</p>
		<p>{copy.label} / © {new Date().getFullYear()} King E / Site by {copy.studio}</p>
	</footer>
</div>

<VariantSwitch current="f" />
<Grain strength={0.6} />

<style>
	.vf {
		--ink: #f5f3ee;
		--soft: rgb(245 243 238 / 0.74);
		--line: rgb(245 243 238 / 0.28);
		--red: #ff4a3a;
		--amber: #ffb454;
		--mono: 'DM Mono', ui-monospace, monospace;
		--display: 'Big Shoulders Display', 'Arial Narrow', Impact, sans-serif;
		position: relative;
		display: grid;
		grid-template-rows: auto minmax(0, 1fr) auto auto;
		height: 100svh;
		min-height: 40rem;
		overflow: hidden;
		background-color: #060607;
		color: var(--ink);
		color-scheme: dark;
		font-family: 'DM Sans', 'Helvetica Neue', Arial, sans-serif;
		font-size: 1.0625rem;
		line-height: 1.5;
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
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		gap: 0.75rem 1.5rem;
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
		font-family: var(--display);
		font-size: 1.75rem;
		font-weight: 900;
		line-height: 1;
		text-transform: uppercase;
		white-space: nowrap;
	}

	h1 span {
		color: var(--red);
	}

	/* The band selector: a row of square push-buttons on smoked glass. */
	.bands {
		display: flex;
		border: 0.0625rem solid var(--line);
		background-color: rgb(8 8 10 / 0.55);
		background-image: var(--grain);
		background-size: 15rem;
		backdrop-filter: blur(1rem);
		-webkit-backdrop-filter: blur(1rem);
	}

	.bands button + button {
		border-left: 0.0625rem solid var(--line);
	}

	.bands button {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		padding: 0.5625rem 1.125rem;
		font-family: var(--display);
		font-size: 1.25rem;
		font-weight: 800;
		line-height: 1.1;
		text-transform: uppercase;
		white-space: nowrap;
	}

	.bands small {
		font-family: var(--mono);
		font-size: 0.6875rem;
		font-weight: 400;
		text-transform: none;
		opacity: 0.8;
	}

	.bands button:hover {
		background-color: rgb(245 243 238 / 0.12);
	}

	.bands button[aria-pressed='true'] {
		background-color: var(--ink);
		color: #0b0b0c;
	}

	.vol {
		justify-self: end;
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-family: var(--mono);
		font-size: 0.75rem;
		text-transform: uppercase;
	}

	.vol input {
		width: 6rem;
		accent-color: var(--ink);
	}

	/* ---- display */
	.display {
		display: grid;
		align-items: center;
		min-height: 0;
		padding: 1rem clamp(2.75rem, 6vw, 6rem) 1rem clamp(1rem, 6vw, 6rem);
	}

	.stage {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: center;
		gap: clamp(1.5rem, 5vw, 5rem);
		min-height: 0;
	}

	.stage.wide {
		grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
	}

	.stage.solo {
		grid-template-columns: minmax(0, 1fr);
	}

	/* What is on air: the cover, square, with the level meter under it. */
	.disc {
		display: grid;
		gap: 0.625rem;
		width: min(34vw, 50svh, 27rem);
		transition:
			opacity 0.3s ease,
			filter 0.3s ease;
	}

	.disc img {
		order: -1;
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 1;
		object-fit: cover;
		outline: 0.0625rem solid rgb(245 243 238 / 0.4);
		outline-offset: -0.0625rem;
		box-shadow: 0 1.5rem 4rem rgb(0 0 0 / 0.6);
	}

	.disc canvas {
		display: block;
		width: 100%;
		height: clamp(2rem, 5svh, 3rem);
	}

	.disc.dim {
		opacity: 0.4;
		filter: grayscale(1) blur(0.125rem);
	}

	.portrait {
		display: block;
		width: auto;
		height: min(54svh, 30rem);
		aspect-ratio: 3 / 4;
		object-fit: cover;
		object-position: top;
		outline: 0.0625rem solid rgb(245 243 238 / 0.4);
		outline-offset: -0.0625rem;
		box-shadow: 0 2rem 5rem rgb(0 0 0 / 0.5);
	}

	.readout {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem 0.75rem;
		font-family: var(--mono);
		font-size: 0.8125rem;
		font-weight: 500;
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}

	.readout span + span::before {
		content: '/';
		margin-right: 0.75rem;
		opacity: 0.5;
	}

	.lamp {
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 50%;
		background-color: rgb(245 243 238 / 0.35);
	}

	.readout .lamp + span::before {
		content: none;
	}

	.on .lamp {
		background-color: var(--red);
		box-shadow: 0 0 0.75rem var(--red);
	}

	h2 {
		margin-top: 0.5rem;
		font-family: var(--display);
		font-size: clamp(3.5rem, 11.5vw, 11.5rem);
		font-weight: 900;
		line-height: 0.84;
		text-transform: uppercase;
		text-wrap: balance;
		overflow-wrap: anywhere;
		text-shadow: 0 0.25rem 2.5rem rgb(0 0 0 / 0.35);
	}

	h2.mid {
		font-size: clamp(2.75rem, 7vw, 6.5rem);
		line-height: 0.9;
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
		font-weight: 600;
	}

	.power {
		display: inline-flex;
		align-items: center;
		gap: 0.625rem;
		padding: 0.875rem 1.375rem;
		background-color: var(--ink);
		color: #0b0b0c;
		font-weight: 600;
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

	.tube {
		aspect-ratio: 16 / 9;
		max-height: 58svh;
		width: 100%;
		overflow: hidden;
		outline: 0.0625rem solid rgb(245 243 238 / 0.4);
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
		padding: 0.75rem 1.25rem;
		background-color: var(--ink);
		color: #0b0b0c;
		font-weight: 600;
	}

	/* ---- the dial: a window of smoked glass, square-cut, lit from behind */
	.tuner {
		display: grid;
		grid-template-columns: minmax(0, 13rem) minmax(0, 1fr) minmax(0, 13rem);
		margin: 0 clamp(2.75rem, 4vw, 3.5rem) 0 clamp(1rem, 3vw, 2.5rem);
		overflow: hidden;
		border: 0.0625rem solid var(--line);
		background-color: rgb(8 8 10 / 0.6);
		background-image:
			var(--grain), radial-gradient(60% 140% at 50% 120%, rgb(255 180 84 / 0.2), transparent 70%);
		background-size:
			15rem,
			100% 100%;
		backdrop-filter: blur(1.25rem);
		-webkit-backdrop-filter: blur(1.25rem);
		box-shadow: inset 0 0.0625rem 0 rgb(255 255 255 / 0.12);
	}

	.step {
		display: flex;
		align-items: center;
		gap: 0.625rem;
		min-width: 0;
		padding: 0 1rem;
		font-family: var(--mono);
		font-size: 0.75rem;
		text-align: left;
		text-transform: uppercase;
		color: var(--soft);
	}

	.step.next {
		justify-content: flex-end;
		text-align: right;
	}

	.step span {
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.step svg {
		flex: none;
		color: var(--ink);
	}

	.step:hover:not(:disabled) {
		background-color: rgb(245 243 238 / 0.1);
		color: var(--ink);
	}

	.step:disabled {
		opacity: 0.4;
		cursor: default;
	}

	.dial {
		position: relative;
		height: 7.5rem;
		overflow: hidden;
		border-inline: 0.0625rem solid var(--line);
		cursor: grab;
		touch-action: none;
		user-select: none;
	}

	/* the scale fades out towards each end of the window */
	.dial::before,
	.dial::after {
		content: '';
		position: absolute;
		top: 0;
		bottom: 0;
		z-index: 1;
		width: 12%;
		background: linear-gradient(90deg, rgb(8 8 10 / 0.92), transparent);
		pointer-events: none;
	}

	.dial::after {
		right: 0;
		transform: scaleX(-1);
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
		bottom: 0.625rem;
		padding-left: 0.3125rem;
		border-left: 0.0625rem solid rgb(245 243 238 / 0.35);
		font-family: var(--mono);
		font-size: 0.6875rem;
		line-height: 1.6;
		text-transform: uppercase;
		color: var(--soft);
		white-space: nowrap;
	}

	.tick.year {
		padding-top: 1.125rem;
		border-left-color: var(--amber);
		color: var(--amber);
		font-weight: 500;
	}

	/* Marks rise as they near the needle, like a lens over the scale. The page
	   sets their scale and opacity as the dial moves. */
	.mark {
		position: absolute;
		top: 1.125rem;
	}

	.mark i {
		display: block;
		width: 0.1875rem;
		height: 1.5rem;
		margin-left: -0.09375rem;
		background-color: var(--ink);
		opacity: 0.45;
		transform-origin: 50% 0;
	}

	.mark.here i {
		background-color: var(--red);
		box-shadow: 0 0 1rem var(--red);
	}

	.mark em {
		position: absolute;
		top: 3.75rem;
		left: 50%;
		max-width: 8.5rem;
		overflow: hidden;
		font-family: var(--mono);
		font-size: 0.75rem;
		font-style: normal;
		white-space: nowrap;
		text-overflow: ellipsis;
		color: var(--ink);
		transform: translateX(-50%);
	}

	.needle {
		position: absolute;
		left: 50%;
		top: 0;
		bottom: 0;
		width: 0.125rem;
		margin-left: -0.0625rem;
		background-color: var(--red);
		box-shadow: 0 0 0.75rem rgb(255 74 58 / 0.7);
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

	/* Short, wide screens (a phone on its side, a small laptop). */
	@media (max-height: 44rem) and (min-width: 52.01rem) {
		h2 {
			font-size: clamp(3rem, 15svh, 7rem);
		}

		h2.mid {
			font-size: clamp(2.25rem, 10svh, 4.5rem);
		}

		.dial {
			height: 5.5rem;
		}

		.detail,
		.say {
			font-size: 1.0625rem;
		}
	}

	@media (max-width: 64rem) {
		.top {
			grid-template-columns: 1fr auto;
		}

		.vol {
			display: none;
		}

		.tuner {
			grid-template-columns: auto minmax(0, 1fr) auto;
		}

		.step span {
			display: none;
		}
	}

	@media (max-width: 52rem) {
		.vf {
			height: auto;
			min-height: 100svh;
		}

		.top {
			grid-template-columns: minmax(0, 1fr);
		}

		.bands {
			justify-self: stretch;
		}

		.bands button {
			flex: 1;
			flex-direction: column;
			align-items: center;
			gap: 0;
			padding: 0.375rem 0.25rem;
		}

		.stage,
		.stage.wide {
			grid-template-columns: minmax(0, 1fr);
		}

		.disc {
			width: min(72vw, 20rem);
		}

		.portrait {
			height: 16rem;
		}

		.display {
			padding-block: 1.5rem;
		}

		h2 {
			font-size: clamp(3.25rem, 17vw, 7rem);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.disc {
			transition: none;
		}
	}
</style>
