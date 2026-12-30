<script lang="ts">
	import { base } from '$app/paths';
	import { variants, type VariantId } from '$lib/variants';

	// A small tab on the right edge for flipping between the directions while
	// they are being compared. Remove it once one is chosen.
	let { current }: { current: VariantId } = $props();
</script>

<nav class="switch" aria-label="Design variants">
	<a href="{base}/" data-sveltekit-reload title="All variants" aria-label="All variants">
		<svg viewBox="0 0 12 12" width="12" height="12" fill="currentColor" aria-hidden="true">
			<rect x="1" y="1" width="4" height="4" /><rect x="7" y="1" width="4" height="4" />
			<rect x="1" y="7" width="4" height="4" /><rect x="7" y="7" width="4" height="4" />
		</svg>
	</a>
	{#each variants as v (v.id)}
		<a
			href="{base}/{v.path}/"
			data-sveltekit-reload
			title="{v.letter}: {v.name}"
			aria-label="{v.letter}: {v.name}"
			aria-current={v.id === current ? 'page' : undefined}
		>
			{v.letter}
		</a>
	{/each}
</nav>

<style>
	.switch {
		position: fixed;
		top: 50%;
		right: 0;
		z-index: 1000;
		display: flex;
		flex-direction: column;
		background-color: rgb(11 11 11 / 0.78);
		backdrop-filter: blur(10px);
		-webkit-backdrop-filter: blur(10px);
		font: 600 13px/1 system-ui, sans-serif;
		transform: translateY(-50%);
		opacity: 0.7;
		transition: opacity 0.2s ease;
	}

	.switch:hover,
	.switch:focus-within {
		opacity: 1;
	}

	a {
		display: grid;
		place-items: center;
		width: 28px;
		height: 28px;
		color: #d9d9d9;
		text-decoration: none;
	}

	a:hover {
		background-color: #2a2a2a;
		color: #fff;
	}

	a[aria-current='page'] {
		background-color: #f4f4f2;
		color: #0b0b0b;
	}

	@media print {
		.switch {
			display: none;
		}
	}
</style>
