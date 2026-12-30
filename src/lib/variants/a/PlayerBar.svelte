<script lang="ts">
	import { base } from '$app/paths';
	import { player } from '$lib/player.svelte';

	const track = $derived(player.current);

	$effect(() => {
		document.documentElement.classList.toggle('has-player', Boolean(track));
	});
</script>

{#if track}
	<aside class="player" aria-label="Now playing">
		<img
			class="art"
			src="{base}{track.cover}-320.webp"
			alt=""
			width="56"
			height="56"
			draggable="false"
		/>

		<div class="meta">
			<p class="name">{track.title}{track.feat ? `, with ${track.feat}` : ''}</p>
			<p class="note">
				{#if player.failed}
					Preview unavailable.
				{:else}
					30-second preview.
				{/if}
				<a class="text-link" href={track.appleMusic} target="_blank" rel="noopener noreferrer"
					>Full song on Apple Music</a
				>
			</p>
		</div>

		<button
			class="toggle"
			type="button"
			onclick={() => player.toggle(track)}
			aria-label={player.playing ? `Pause ${track.title}` : `Play ${track.title}`}
		>
			<svg viewBox="0 0 12 12" width="16" height="16" fill="currentColor" aria-hidden="true">
				{#if player.playing}
					<rect x="2" y="1.5" width="3" height="9" /><rect x="7" y="1.5" width="3" height="9" />
				{:else}
					<path d="M3 1.5v9L10.5 6 3 1.5Z" />
				{/if}
			</svg>
		</button>

		<button class="close" type="button" onclick={() => player.close()} aria-label="Close player">
			<svg viewBox="0 0 12 12" width="14" height="14" aria-hidden="true">
				<path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" stroke-width="1.6" fill="none" />
			</svg>
		</button>

		<div class="progress" aria-hidden="true">
			<div class="fill" style="transform: scaleX({player.progress});"></div>
		</div>
	</aside>
{/if}

<style>
	.player {
		position: fixed;
		inset: auto 0 0 0;
		z-index: 70;
		display: flex;
		align-items: center;
		gap: 0.875rem;
		height: 5rem;
		padding-inline: var(--margin);
		padding-bottom: env(safe-area-inset-bottom, 0);
		background-color: color-mix(in srgb, var(--paper) 82%, transparent);
		background-image: var(--grain-ink);
		background-size: 15rem;
		backdrop-filter: blur(1.25rem) saturate(1.6);
		-webkit-backdrop-filter: blur(1.25rem) saturate(1.6);
		color: var(--paper-ink);
		animation: slide-up 0.45s var(--ease-out);
	}

	@keyframes slide-up {
		from {
			transform: translateY(100%);
		}
	}

	.art {
		width: 3.5rem;
		height: 3.5rem;
		object-fit: cover;
		flex: none;
	}

	.meta {
		min-width: 0;
		flex: 1;
	}

	.name {
		overflow: hidden;
		font-size: var(--step-body);
		font-weight: 500;
		line-height: 1.25;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.note {
		overflow: hidden;
		color: var(--paper-muted);
		font-size: var(--step-small);
		line-height: 1.4;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.note a {
		color: var(--paper-ink);
	}

	.toggle,
	.close {
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		width: 3rem;
		height: 3rem;
		border: 0;
		border-radius: 0;
		cursor: pointer;
		transition: transform 0.2s var(--ease-out);
	}

	.toggle {
		background-color: var(--paper-ink);
		color: var(--paper);
	}

	.close {
		background: none;
		color: var(--paper-ink);
	}

	.toggle:hover,
	.close:hover {
		transform: scale(1.06);
	}

	.toggle:active,
	.close:active {
		transform: scale(0.96);
	}

	.progress {
		position: absolute;
		inset: 0 0 auto 0;
		height: 0.25rem;
		background-color: color-mix(in srgb, var(--paper-ink) 14%, var(--paper));
	}

	.fill {
		height: 100%;
		background-color: var(--accent);
		transform-origin: left center;
		transition: transform 0.25s linear;
	}

	@media (max-width: 30rem) {
		.note {
			white-space: normal;
			display: -webkit-box;
			-webkit-line-clamp: 2;
			line-clamp: 2;
			-webkit-box-orient: vertical;
		}
	}
</style>
