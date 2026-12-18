<script lang="ts">
	// Seamless right-to-left marquee: two identical copies of the content on a
	// w-max track, animated by translateX(-50%) for a perfect loop.
	let { text = 'KING E', repeats = 6, class: klass = '' } = $props();

	const content = $derived(Array(repeats).fill(`${text}\u00A0\u00A0\u00A0`).join(''));
</script>

<div class="marquee w-full overflow-hidden {klass}" aria-hidden="true">
	<div class="marquee-track flex w-max animate-marquee">
		{#each [0, 1] as copy (copy)}
			<div class="marquee-content whitespace-nowrap">{content}</div>
		{/each}
	</div>
</div>
