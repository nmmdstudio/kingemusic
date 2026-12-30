<script lang="ts">
	// A sheet of film grain over the whole page. It never takes a click, and
	// it sits under the variant switch. `ink` uses dark specks, for light pages.
	let {
		strength = 0.5,
		ink = false,
		size = 240
	}: { strength?: number; ink?: boolean; size?: number } = $props();
</script>

<div class="grain" class:ink style:opacity={strength} style:background-size="{size}px" aria-hidden="true"></div>

<style>
	.grain {
		position: fixed;
		inset: 0;
		z-index: 900;
		background-image: var(--grain);
		pointer-events: none;
	}

	.grain.ink {
		background-image: var(--grain-ink);
	}

	@media print {
		.grain {
			display: none;
		}
	}
</style>
