<script lang="ts">
	import { onMount } from 'svelte';
	import type { Snippet } from 'svelte';
	import { buildSmoothStadiumPath } from '$lib/utils/smoothStadium';

	let {
		class: className = '',
		strokeColor = 'rgba(255, 255, 255, 1)',
		children
	}: {
		class?: string;
		strokeColor?: string;
		children: Snippet;
	} = $props();

	let containerEl = $state<HTMLDivElement | null>(null);
	let boxWidth = $state(0);
	let boxHeight = $state(0);

	const hasMeasured = $derived(boxWidth > 2 && boxHeight > 2);
	const clipPathD = $derived(hasMeasured ? buildSmoothStadiumPath(boxWidth, boxHeight, 0) : '');
	const strokePathD = $derived(hasMeasured ? buildSmoothStadiumPath(boxWidth, boxHeight, 0.5) : '');

	onMount(() => {
		if (!containerEl) return;

		const measure = () => {
			if (!containerEl) return;
			const rect = containerEl.getBoundingClientRect();
			boxWidth = rect.width;
			boxHeight = rect.height;
		};

		measure();
		const ro = new ResizeObserver(measure);
		ro.observe(containerEl);

		return () => ro.disconnect();
	});
</script>

<div bind:this={containerEl} class="relative min-w-0 {className}">
	<!-- Inner clipped canvas using exact 100% corner-smoothed stadium silhouette -->
	<div
		class="relative flex h-full w-full items-center justify-center overflow-hidden {!hasMeasured
			? 'rounded-full border border-white'
			: ''}"
		style={hasMeasured ? `clip-path: path('${clipPathD}');` : undefined}
	>
		{@render children()}
	</div>

	<!-- Crisp 1px continuous-curvature vector perimeter -->
	{#if hasMeasured}
		<svg
			class="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
			viewBox="0 0 {boxWidth} {boxHeight}"
			fill="none"
			aria-hidden="true"
		>
			<path
				d={strokePathD}
				stroke={strokeColor}
				stroke-width="1"
				class="transition-[stroke] duration-500"
			/>
		</svg>
	{/if}
</div>
