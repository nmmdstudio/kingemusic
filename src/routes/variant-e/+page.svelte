<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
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

	// King E OS: the site is a desktop and each part of it is an app.
	type AppId = 'music' | 'videos' | 'mission' | 'photos' | 'contact' | 'trash';
	type Win = { open: boolean; x: number; y: number; z: number };

	const apps: { id: AppId; name: string; menu: string; tint: string; at: [number, number] }[] = [
		{ id: 'music', name: 'Music.app', menu: 'Music', tint: 'red', at: [0.2, 0.07] },
		{ id: 'videos', name: 'Videos.app', menu: 'Videos', tint: 'blue', at: [0.3, 0.03] },
		{ id: 'mission', name: 'Mission.txt', menu: 'Mission', tint: 'green', at: [0.66, 0.3] },
		{ id: 'photos', name: 'Photos', menu: 'Photos', tint: 'pink', at: [0.5, 0.1] },
		{ id: 'contact', name: 'Book.card', menu: 'Book', tint: 'orange', at: [0.4, 0.22] },
		{ id: 'trash', name: 'Trash', menu: 'Trash', tint: 'grey', at: [0.56, 0.5] }
	];

	let wins = $state<Record<AppId, Win>>({
		music: { open: true, x: 0, y: 0, z: 2 },
		videos: { open: false, x: 0, y: 0, z: 0 },
		mission: { open: true, x: 0, y: 0, z: 1 },
		photos: { open: false, x: 0, y: 0, z: 0 },
		contact: { open: false, x: 0, y: 0, z: 0 },
		trash: { open: false, x: 0, y: 0, z: 0 }
	});
	let top = $state(2);
	let placed = $state(false);
	let time = $state('');
	let desk: HTMLElement;

	let video = $state(0);
	let videoOn = $state(false);
	let photo = $state(0);

	const picked = $derived(player.current ?? catalog[0]);
	const at = (t: Track) => catalog.findIndex((c) => c.slug === t.slug);

	function focus(id: AppId) {
		wins[id].z = ++top;
	}

	function open(id: AppId) {
		wins[id].open = true;
		focus(id);
		// On a phone the windows are stacked sheets, so go to it instead.
		if (window.matchMedia('(max-width: 56rem)').matches) {
			document.getElementById(`win-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
		}
	}

	function close(id: AppId) {
		wins[id].open = false;
		if (id === 'videos') videoOn = false;
	}

	let drag: { id: AppId; dx: number; dy: number } | null = null;
	function grab(e: PointerEvent, id: AppId) {
		if ((e.target as HTMLElement).closest('button')) return;
		focus(id);
		drag = { id, dx: e.clientX - wins[id].x, dy: e.clientY - wins[id].y };
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
	}
	function move(e: PointerEvent) {
		if (!drag) return;
		const box = desk.getBoundingClientRect();
		wins[drag.id].x = Math.max(-200, Math.min(box.width - 80, e.clientX - drag.dx));
		wins[drag.id].y = Math.max(0, Math.min(box.height - 48, e.clientY - drag.dy));
	}
	// Arrow keys move a window when its title bar has focus.
	function nudge(e: KeyboardEvent, id: AppId) {
		const step = e.shiftKey ? 48 : 16;
		const by: Record<string, [number, number]> = {
			ArrowLeft: [-step, 0],
			ArrowRight: [step, 0],
			ArrowUp: [0, -step],
			ArrowDown: [0, step]
		};
		const d = by[e.key];
		if (!d) return;
		e.preventDefault();
		wins[id].x += d[0];
		wins[id].y = Math.max(0, wins[id].y + d[1]);
	}

	function play(t: Track) {
		player.listen();
		void player.toggle(t);
	}
	function step(by: number) {
		player.listen();
		void player.play(catalog[(at(picked) + by + catalog.length) % catalog.length]);
	}
	function showVideo(i: number) {
		player.pause();
		video = i;
		videoOn = true;
	}

	// One song runs into the next, like any music app.
	let heard = player.finished;
	$effect(() => {
		const count = player.finished;
		if (count === heard) return;
		heard = count;
		if (player.current) void player.play(catalog[(at(player.current) + 1) % catalog.length]);
	});

	onMount(() => {
		const restoreTheme = pageTheme('#ffd60a');
		const box = desk.getBoundingClientRect();
		for (const app of apps) {
			wins[app.id].x = Math.round(box.width * app.at[0]);
			wins[app.id].y = Math.round(box.height * app.at[1]);
		}
		placed = true;
		const tick = () =>
			(time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
		tick();
		const timer = setInterval(tick, 20000);
		return () => {
			restoreTheme();
			clearInterval(timer);
			player.close();
		};
	});
</script>

<svelte:head>
	<link
		href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,800&family=JetBrains+Mono:wght@500;700&display=swap"
		rel="stylesheet"
	/>
</svelte:head>

{#snippet glyph(id: AppId)}
	<svg viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true">
		{#if id === 'music'}
			<path d="M12 23V7l14-3v16" /><circle cx="8.5" cy="23" r="3.5" fill="currentColor" /><circle
				cx="22.5"
				cy="20"
				r="3.5"
				fill="currentColor"
			/>
		{:else if id === 'videos'}
			<rect x="3" y="6" width="26" height="20" /><path d="M13 11l8 5-8 5z" fill="currentColor" />
		{:else if id === 'mission'}
			<path d="M7 3h13l6 6v20H7z" /><path d="M11 14h10M11 19h10M11 24h6" />
		{:else if id === 'photos'}
			<rect x="3" y="5" width="26" height="22" /><path d="M3 23l8-8 6 6 4-4 8 8" /><circle
				cx="21"
				cy="11"
				r="2"
				fill="currentColor"
			/>
		{:else if id === 'contact'}
			<rect x="3" y="7" width="26" height="18" /><path d="M3 9l13 9 13-9" />
		{:else}
			<path d="M6 9h20M12 9V5h8v4M9 9l1.5 19h11L23 9" />
		{/if}
	</svg>
{/snippet}

{#snippet frame(id: AppId, body: Snippet)}
	{@const app = apps.find((a) => a.id === id)!}
	{@const w = wins[id]}
	<section
		id="win-{id}"
		class="win {id} tint-{app.tint}"
		class:closed={!w.open}
		class:front={w.z === top}
		style:left="{w.x}px"
		style:top="{w.y}px"
		style:z-index={w.z}
		aria-label={app.name}
		onpointerdown={() => focus(id)}
	>
		<div
			class="titlebar"
			role="toolbar"
			tabindex="0"
			aria-label="{app.name} title bar. Arrow keys move the window."
			onpointerdown={(e) => grab(e, id)}
			onpointermove={move}
			onpointerup={() => (drag = null)}
			onpointercancel={() => (drag = null)}
			onkeydown={(e) => nudge(e, id)}
		>
			<h2>{app.name}</h2>
			<button type="button" class="x" onclick={() => close(id)} aria-label="Close {app.name}">
				<svg viewBox="0 0 12 12" width="12" height="12" stroke="currentColor" stroke-width="2.5" aria-hidden="true"
					><path d="M2 2l8 8M10 2l-8 8" /></svg
				>
			</button>
		</div>
		<div class="body">{@render body()}</div>
	</section>
{/snippet}

{#snippet music()}
	<div class="now">
		<img src="{base}{picked.cover}-900.webp" alt="Cover of {picked.title}" width="900" height="900" />
		<div>
			<h3>{picked.title}</h3>
			<p>{picked.feat ? `with ${picked.feat}` : 'King E'}</p>
			<p class="mono">{formatDate(picked.released)} / {picked.duration}</p>
			<div class="transport">
				<button type="button" onclick={() => step(-1)} aria-label="Previous single">
					<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"
						><path d="M3 2h2v12H3zM14 2v12L6 8z" /></svg
					>
				</button>
				<button type="button" class="go" onclick={() => play(picked)}>
					{player.isPlaying(picked) ? 'Pause' : 'Play'}
				</button>
				<button type="button" onclick={() => step(1)} aria-label="Next single">
					<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"
						><path d="M11 2h2v12h-2zM2 2v12l8-6z" /></svg
					>
				</button>
			</div>
			<div class="bar" aria-hidden="true">
				<i style:transform="scaleX({player.isCurrent(picked) ? player.progress : 0})"></i>
			</div>
			<p class="small">
				{#if player.failed && player.isCurrent(picked)}The preview would not load.{:else}30-second preview.{/if}
				<a href={picked.appleMusic} target="_blank" rel="noopener noreferrer">Full song</a>
			</p>
		</div>
	</div>
	<ol class="tracks" aria-label="All {catalog.length} singles">
		{#each catalog as t, i (t.slug)}
			<li>
				<button type="button" onclick={() => play(t)} class:on={player.isCurrent(t)} aria-pressed={player.isPlaying(t)}>
					<span class="mono">{String(catalog.length - i).padStart(2, '0')}</span>
					<span class="t">{t.title}{#if t.feat}<small> with {t.feat}</small>{/if}</span>
					<span class="mono">{t.year}</span>
					<span class="mono">{t.duration}</span>
				</button>
			</li>
		{/each}
	</ol>
{/snippet}

{#snippet videosApp()}
	<div class="screen">
		{#if videoOn}
			{#key video}
				<iframe
					src={youtubeEmbed(videos[video].id)}
					title={videos[video].title}
					allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
					allowfullscreen
				></iframe>
			{/key}
		{:else}
			<button type="button" onclick={() => showVideo(video)}>
				<img src="{base}/images/videos/{videos[video].id}.webp" alt="" width="1280" height="720" loading="lazy" />
				<span>Play {videos[video].title}</span>
			</button>
		{/if}
	</div>
	<ol class="reel">
		{#each videos as v, i (v.id)}
			<li>
				<button type="button" onclick={() => showVideo(i)} aria-current={i === video ? 'true' : undefined}>
					<img src="{base}/images/videos/{v.id}.webp" alt="" width="1280" height="720" loading="lazy" />
					<span class="t">{v.title}</span>
					<span class="k">{v.note}</span>
				</button>
			</li>
		{/each}
	</ol>
	<p class="small">
		<a href={youtubeWatch(videos[video].id)} target="_blank" rel="noopener noreferrer">Open on YouTube</a>
		<a href={links.youtube} target="_blank" rel="noopener noreferrer">The whole channel</a>
	</p>
{/snippet}

{#snippet missionApp()}
	<p class="big">{mission[0].lead}<br /><mark>{mission[0].text}</mark></p>
	{#each mission.slice(1) as part (part.image)}
		<p>{part.text}</p>
	{/each}
	<p class="small mono">Saved in Bengaluru. Last edited every time he writes a verse.</p>
{/snippet}

{#snippet photosApp()}
	<figure>
		<img src="{base}{mission[photo].image}" alt={mission[photo].alt} width="1175" height="1992" loading="lazy" />
		<figcaption>{mission[photo].alt}.</figcaption>
	</figure>
	<ul>
		{#each mission as m, i (m.image)}
			<li>
				<button type="button" onclick={() => (photo = i)} aria-current={i === photo ? 'true' : undefined} aria-label="Photo {i + 1}">
					<img src="{base}{m.image}" alt="" width="1175" height="1992" loading="lazy" />
				</button>
			</li>
		{/each}
	</ul>
{/snippet}

{#snippet contactApp()}
	<p class="big">Book King E.</p>
	<p>{copy.booking}</p>
	<ul>
		{#each socials as s (s.key)}
			<li>
				<a href={links[s.key]} target="_blank" rel="noopener noreferrer">
					<span>{s.name}</span><span class="mono">{s.does}</span>
				</a>
			</li>
		{/each}
		{#if links.email}
			<li>
				<a href="mailto:{links.email}"><span>Email</span><span class="mono">{links.email}</span></a>
			</li>
		{/if}
	</ul>
	<p class="small mono">Bengaluru, India / {copy.label}</p>
{/snippet}

{#snippet trashApp()}
	<p class="big">Empty.</p>
	<p>The doubts went out with the first single in {catalog[catalog.length - 1].year}.</p>
{/snippet}

<div class="ve" class:placed>
	<header class="menubar">
		<img src="{base}/images/logo.png" alt="" width="22" height="22" />
		<strong>King E OS</strong>
		<nav aria-label="Apps">
			{#each apps.slice(0, 5) as app (app.id)}
				<button type="button" onclick={() => open(app.id)}>{app.menu}</button>
			{/each}
		</nav>
		{#if player.current}
			<button type="button" class="mini" onclick={() => play(player.current!)}>
				<span class="eq" class:live={player.playing} aria-hidden="true"><i></i><i></i><i></i></span>
				<span class="t">{player.current.title}</span>
				<span class="visually-hidden">{player.playing ? 'Pause' : 'Play'}</span>
			</button>
		{/if}
		<time>{time}</time>
	</header>

	<main class="desk" bind:this={desk}>
		<div class="wall">
			<p>{copy.what}. {copy.count}.</p>
			<p class="hint">Everything he has made is on this desktop. Open something.</p>
			<h1>King E</h1>
		</div>

		<ul class="icons" aria-label="Desktop">
			{#each apps as app (app.id)}
				<li>
					<button type="button" onclick={() => open(app.id)}>
						<span class="tile tint-{app.tint}">{@render glyph(app.id)}</span>
						<span class="name">{app.name}</span>
					</button>
				</li>
			{/each}
		</ul>

		{@render frame('music', music)}
		{@render frame('videos', videosApp)}
		{@render frame('mission', missionApp)}
		{@render frame('photos', photosApp)}
		{@render frame('contact', contactApp)}
		{@render frame('trash', trashApp)}
	</main>

	<footer>
		<img src="{base}/images/EClan-White.png" alt={copy.label} width="87" height="24" loading="lazy" />
		<p>© {new Date().getFullYear()} King E. {copy.previews}</p>
		<p>Built by {copy.studio}.</p>
	</footer>
</div>

<VariantSwitch current="e" />

<style>
	.ve {
		--yellow: #ffd60a;
		--ink: #0b0b0b;
		--cream: #fffdf3;
		--red: #ff4a2b;
		--blue: #3d6bff;
		--green: #1fcf7a;
		--pink: #ff8fd6;
		--orange: #ff9a1f;
		--grey: #d8d5c8;
		--line: 0.1875rem solid var(--ink);
		--drop: 0.4375rem 0.4375rem 0 var(--ink);
		display: flex;
		flex-direction: column;
		min-height: 100svh;
		background-color: var(--yellow);
		color: var(--ink);
		color-scheme: light;
		font-family: 'Bricolage Grotesque', 'Helvetica Neue', Arial, sans-serif;
		font-size: 1.0625rem;
		font-weight: 500;
		line-height: 1.4;
	}

	.ve :focus-visible {
		outline: 0.1875rem solid var(--blue);
		outline-offset: 0.125rem;
	}

	h1,
	h2,
	h3,
	p,
	ul,
	ol,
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
	}

	.mono {
		font-family: 'JetBrains Mono', ui-monospace, monospace;
		font-size: 0.8125rem;
	}

	.small {
		font-size: 0.9375rem;
	}

	.tint-red {
		--tint: var(--red);
	}
	.tint-blue {
		--tint: var(--blue);
	}
	.tint-green {
		--tint: var(--green);
	}
	.tint-pink {
		--tint: var(--pink);
	}
	.tint-orange {
		--tint: var(--orange);
	}
	.tint-grey {
		--tint: var(--grey);
	}

	/* ---- menubar */
	.menubar {
		position: sticky;
		top: 0;
		z-index: 900;
		display: flex;
		align-items: center;
		gap: 0.75rem;
		height: 2.75rem;
		padding: 0 2.75rem 0 0.875rem;
		border-bottom: var(--line);
		background-color: var(--cream);
	}

	.menubar img {
		filter: invert(1);
	}

	.menubar strong {
		font-weight: 800;
		white-space: nowrap;
	}

	.menubar nav {
		display: flex;
		margin-left: 0.5rem;
	}

	.menubar nav button {
		height: 2.5625rem;
		padding: 0 0.75rem;
	}

	.menubar nav button:hover {
		background-color: var(--ink);
		color: var(--cream);
	}

	.mini {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		min-width: 0;
		margin-left: auto;
		padding: 0.25rem 0.625rem;
		border: 0.125rem solid var(--ink);
		position: relative;
		background-color: var(--yellow);
	}

	.mini .t {
		overflow: hidden;
		max-width: 14rem;
		white-space: nowrap;
		text-overflow: ellipsis;
		font-weight: 800;
	}

	.eq {
		display: flex;
		align-items: flex-end;
		gap: 0.125rem;
		height: 0.875rem;
	}

	.eq i {
		width: 0.1875rem;
		height: 35%;
		background-color: var(--ink);
	}

	.eq.live i {
		animation: eq 0.7s ease-in-out infinite alternate;
	}

	.eq.live i:nth-child(2) {
		animation-delay: -0.3s;
	}

	.eq.live i:nth-child(3) {
		animation-delay: -0.5s;
	}

	@keyframes eq {
		to {
			height: 100%;
		}
	}

	time {
		margin-left: auto;
		font-family: 'JetBrains Mono', ui-monospace, monospace;
		font-size: 0.8125rem;
		font-weight: 700;
	}

	.mini + time {
		margin-left: 0;
	}

	/* ---- desktop */
	.desk {
		position: relative;
		flex: 1;
		min-height: 46rem;
		overflow: hidden;
	}

	.wall {
		position: absolute;
		left: clamp(1rem, 2.5vw, 2.5rem);
		right: 1rem;
		bottom: clamp(0.5rem, 2vw, 1.5rem);
	}

	.wall p {
		max-width: 15rem;
		font-size: 1.1875rem;
		font-weight: 800;
	}

	.wall .hint {
		margin-bottom: 0.75rem;
		font-weight: 500;
	}

	h1 {
		margin-left: -0.04em;
		font-size: clamp(6rem, 25vw, 23rem);
		font-weight: 800;
		letter-spacing: -0.06em;
		line-height: 0.82;
		white-space: nowrap;
	}

	.icons {
		position: absolute;
		top: 1.25rem;
		left: clamp(1rem, 2.5vw, 2.5rem);
		display: grid;
		grid-template-columns: repeat(2, auto);
		gap: 1rem 0.25rem;
	}

	.icons button {
		display: grid;
		justify-items: center;
		gap: 0.375rem;
		width: 6.5rem;
	}

	.tile {
		display: grid;
		place-items: center;
		width: 4rem;
		height: 4rem;
		border: var(--line);
		background-color: var(--tint);
		box-shadow: 0.25rem 0.25rem 0 var(--ink);
		transition:
			transform 0.1s ease,
			box-shadow 0.1s ease;
	}

	.icons button:hover .tile {
		transform: translate(-0.125rem, -0.125rem);
		box-shadow: 0.375rem 0.375rem 0 var(--ink);
	}

	.icons button:active .tile {
		transform: translate(0.25rem, 0.25rem);
		box-shadow: 0 0 0 var(--ink);
	}

	.name {
		padding: 0 0.3125rem;
		background-color: var(--cream);
		font-family: 'JetBrains Mono', ui-monospace, monospace;
		font-size: 0.8125rem;
		font-weight: 700;
	}

	/* ---- windows */
	.win {
		position: absolute;
		display: flex;
		flex-direction: column;
		width: min(26rem, calc(100vw - 2rem));
		max-height: calc(100svh - 8rem);
		border: var(--line);
		background-color: var(--cream);
		box-shadow: var(--drop);
		opacity: 0;
	}

	.placed .win {
		opacity: 1;
	}

	.win.closed {
		display: none;
	}

	.win.music {
		width: min(50rem, calc(100vw - 2rem));
	}

	.win.videos {
		width: min(46rem, calc(100vw - 2rem));
	}

	.win.photos {
		width: min(30rem, calc(100vw - 2rem));
	}

	.win.trash {
		width: 19rem;
	}

	.win > .titlebar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex: none;
		height: 2.5rem;
		padding-left: 0.75rem;
		border-bottom: var(--line);
		background-color: var(--tint);
		cursor: grab;
		touch-action: none;
		user-select: none;
	}

	.win > .titlebar:active {
		cursor: grabbing;
	}

	.win h2 {
		font-family: 'JetBrains Mono', ui-monospace, monospace;
		font-size: 0.875rem;
		font-weight: 700;
	}

	.x {
		display: grid;
		place-items: center;
		width: 2.5rem;
		height: 2.3125rem;
		border-left: var(--line);
		background-color: var(--cream);
	}

	.x:hover {
		background-color: var(--ink);
		color: var(--cream);
	}

	.body {
		min-height: 0;
		overflow: auto;
		padding: 1rem;
		overscroll-behavior: contain;
	}

	.big {
		font-size: clamp(1.75rem, 3vw, 2.25rem);
		font-weight: 800;
		letter-spacing: -0.03em;
		line-height: 1.02;
	}

	.body > p + p {
		margin-top: 0.75rem;
	}

	mark {
		padding: 0 0.125em;
		background-color: var(--yellow);
		color: inherit;
		box-decoration-break: clone;
	}

	/* Music.app */
	.music .body {
		display: grid;
		grid-template-columns: 17rem minmax(0, 1fr);
		gap: 1rem;
		padding: 0;
		overflow: hidden;
	}

	.now {
		padding: 1rem 0 1rem 1rem;
	}

	.now img {
		display: block;
		width: 100%;
		height: auto;
		border: var(--line);
	}

	.now h3 {
		margin-top: 0.75rem;
		font-size: 1.625rem;
		font-weight: 800;
		letter-spacing: -0.03em;
		line-height: 1.05;
	}

	.transport {
		display: flex;
		gap: 0.5rem;
		margin-top: 0.75rem;
	}

	.transport button {
		display: grid;
		place-items: center;
		min-width: 2.75rem;
		height: 2.75rem;
		border: var(--line);
		background-color: var(--cream);
		box-shadow: 0.1875rem 0.1875rem 0 var(--ink);
		font-weight: 800;
	}

	.transport .go {
		flex: 1;
		background-color: var(--red);
	}

	.transport button:active {
		transform: translate(0.1875rem, 0.1875rem);
		box-shadow: 0 0 0 var(--ink);
	}

	.bar {
		height: 0.5rem;
		margin: 0.875rem 0 0.5rem;
		border: 0.125rem solid var(--ink);
	}

	.bar i {
		display: block;
		height: 100%;
		background-color: var(--ink);
		transform-origin: left;
	}

	.tracks {
		overflow: auto;
		max-height: min(34rem, calc(100svh - 10.75rem));
		border-left: var(--line);
		overscroll-behavior: contain;
	}

	.tracks button {
		display: grid;
		grid-template-columns: 1.75rem minmax(0, 1fr) auto 2.5rem;
		align-items: baseline;
		gap: 0.625rem;
		width: 100%;
		padding: 0.5rem 0.75rem;
		border-bottom: 0.125rem solid var(--ink);
	}

	.tracks .t {
		font-weight: 800;
	}

	.tracks small {
		margin-left: 0.375rem;
		font-size: 0.875rem;
		font-weight: 500;
	}

	.tracks button:hover {
		background-color: var(--yellow);
	}

	.tracks button.on {
		background-color: var(--ink);
		color: var(--cream);
	}

	/* Videos.app */
	.screen {
		aspect-ratio: 16 / 9;
		border: var(--line);
		background-color: var(--ink);
	}

	.screen iframe,
	.screen button,
	.screen img {
		display: block;
		width: 100%;
		height: 100%;
		border: 0;
		object-fit: cover;
	}

	.screen button {
		position: relative;
	}

	.screen button span {
		position: absolute;
		left: 0.75rem;
		bottom: 0.75rem;
		padding: 0.5rem 0.875rem;
		border: var(--line);
		background-color: var(--yellow);
		box-shadow: 0.1875rem 0.1875rem 0 var(--ink);
		font-weight: 800;
	}

	.reel {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 0.75rem;
		margin-top: 1rem;
	}

	.reel button {
		display: block;
		width: 100%;
	}

	.reel img {
		display: block;
		width: 100%;
		height: auto;
		border: 0.125rem solid var(--ink);
	}

	.reel [aria-current] img {
		outline: 0.25rem solid var(--blue);
	}

	.reel .t {
		display: block;
		margin-top: 0.375rem;
		font-size: 0.9375rem;
		font-weight: 800;
		line-height: 1.15;
	}

	.reel .k {
		display: block;
		font-size: 0.875rem;
	}

	.videos .small {
		display: flex;
		gap: 1.25rem;
		margin-top: 1rem;
		font-weight: 800;
	}

	/* Photos */
	.photos figure img {
		display: block;
		width: 100%;
		height: auto;
		max-height: 24rem;
		aspect-ratio: 4 / 5;
		object-fit: cover;
		object-position: top;
		border: var(--line);
	}

	.photos figcaption {
		margin-top: 0.5rem;
		font-size: 0.9375rem;
	}

	.photos ul {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 0.5rem;
		margin-top: 0.75rem;
	}

	.photos ul button,
	.photos ul img {
		display: block;
		width: 100%;
	}

	.photos ul img {
		height: auto;
		aspect-ratio: 1;
		object-fit: cover;
		object-position: top;
		border: 0.125rem solid var(--ink);
	}

	.photos [aria-current] img {
		outline: 0.25rem solid var(--pink);
	}

	/* Contact */
	.contact ul {
		display: grid;
		gap: 0.5rem;
		margin: 1rem 0;
	}

	.contact li a {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0.625rem 0.75rem;
		border: var(--line);
		background-color: var(--cream);
		box-shadow: 0.1875rem 0.1875rem 0 var(--ink);
		font-weight: 800;
		text-decoration: none;
	}

	.contact li:first-child a {
		background-color: var(--orange);
	}

	.contact li a:hover {
		background-color: var(--yellow);
	}

	.contact li a:active {
		transform: translate(0.1875rem, 0.1875rem);
		box-shadow: 0 0 0 var(--ink);
	}

	footer {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem 2rem;
		padding: 0.75rem 2.75rem 0.75rem 1rem;
		border-top: var(--line);
		background-color: var(--ink);
		color: var(--cream);
		font-size: 0.875rem;
	}

	footer img {
		display: block;
	}

	/* ---- phones: the windows become a stack of sheets */
	@media (max-width: 56rem) {
		.menubar nav {
			overflow-x: auto;
			scrollbar-width: none;
		}

		.mini .t {
			max-width: 6rem;
		}

		.desk {
			display: grid;
			gap: 1.5rem;
			min-height: 0;
			padding: 1.25rem 2.5rem 2.5rem 1rem;
			overflow: visible;
		}

		.wall {
			position: static;
			order: -1;
		}

		.wall p {
			max-width: 26rem;
		}

		h1 {
			font-size: clamp(5rem, 27vw, 12rem);
			margin-top: 0.5rem;
		}

		.icons {
			display: none;
		}

		.win,
		.win.closed {
			position: static;
			display: flex;
			width: auto !important;
			max-height: none;
			opacity: 1;
			scroll-margin-top: 3.5rem;
		}

		.win.trash {
			display: none;
		}

		.win > .titlebar {
			cursor: default;
			touch-action: auto;
		}

		.x {
			display: none;
		}

		.music .body {
			grid-template-columns: minmax(0, 1fr);
			overflow: visible;
		}

		.now {
			display: grid;
			grid-template-columns: 7.5rem minmax(0, 1fr);
			gap: 1rem;
			padding: 1rem 1rem 0;
		}

		.now h3 {
			margin-top: 0;
		}

		.tracks {
			max-height: none;
			border-left: 0;
			border-top: var(--line);
		}

		.reel {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.eq.live i {
			animation: none;
			height: 70%;
		}

		.tile {
			transition: none;
		}
	}
</style>
