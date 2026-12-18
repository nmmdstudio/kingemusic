<script lang="ts">
	// Events cards (images extracted from the design export).
	const cards = [
		{
			src: '/images/events-card-1.webp',
			alt: 'King E performing with a crowd around him',
			label: 'Live crowd mic shot'
		},
		{
			src: '/images/events-card-2.webp',
			alt: 'King E on stage in front of a projection screen reading Got one life',
			label: 'Stage screen performance'
		},
		{
			src: '/images/events-card-3.webp',
			alt: 'King E performing inside a boxing ring under stage lights',
			label: 'Boxing ring performance'
		},
		{
			src: '/images/events-card-4.webp',
			alt: 'Portrait of King E on a red background with a yellow halo',
			label: 'Red poster portrait'
		}
	];
</script>

<!-- Events: centered row of 4 tall portrait cards. -->
<section
	class="section-events relative h-screen w-full overflow-hidden border-t border-[#b8b8b8]"
>
	<div class="events-card-row absolute inset-x-0 top-[31.6%] flex justify-center gap-[1.13vw]">
		{#each cards as card, i (i)}
			<div
				class="event-card event-card-{i + 1} aspect-[1183/2000] w-[15.4vw] overflow-hidden rounded-[8px] border border-[#c8c8c8]"
			>
				<img class="h-full w-full object-cover" src={card.src} alt={card.alt} />
			</div>
		{/each}
	</div>

	<!-- Faint warm vignette along the right edge -->
	<div
		class="events-glow-right-edge pointer-events-none absolute top-1/2 h-[900px] w-[500px] -translate-y-1/2 rounded-full bg-[#3a1810]/12 blur-[180px]"
		style="right: -150px;"
		aria-hidden="true"
	></div>
</section>
