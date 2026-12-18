<script lang="ts">
	import Marquee from './Marquee.svelte';

	// Multicolor glow wheel colors (spins slowly behind the portrait).
	const glowColors = [
		'#6C94FC',
		'#FFA800',
		'#FAEF82',
		'#511E1E',
		'#4E7248',
		'#FAFBC1',
		'#F99987',
		'#9DDE32',
		'#6ea6ff'
	];
</script>

<!-- Hero ("home"): stadium capsule with a scrolling KING E marquee clipped inside it,
     the portrait over a spinning multicolor glow, and the CTA pill. -->
<section class="section-hero relative h-screen w-full overflow-hidden">
	<!-- 1px stadium capsule: clips the marquee to the pill shape -->
	<div
		class="hero-stadium reveal-fade absolute left-[2.7%] top-[18.26%] flex h-[63.5%] w-[94.6%] items-center overflow-hidden rounded-full border border-white"
	>
		<Marquee
			class="hero-marquee font-bricolage text-[26vw] font-extrabold uppercase leading-none text-white/[0.17]"
		/>
	</div>

	<!-- Multicolor glow wheel behind the portrait (outer div carries the intensity) -->
	<div
		class="hero-glow-multicolor pointer-events-none absolute left-1/2 top-1/2 z-[5] h-[700px] w-[700px] -translate-x-1/2 -translate-y-1/2 opacity-20"
		aria-hidden="true"
	>
		<div
			class="hero-glow-wheel reveal-fade grid h-full w-full animate-slow-spin grid-cols-3 blur-[70px]"
			style="--rd: 150ms"
		>
			{#each glowColors as color (color)}
				<div class="rounded-full" style="background-color: {color};"></div>
			{/each}
		</div>
	</div>

	<!-- Circular artist portrait -->
	<img
		class="hero-portrait reveal-fade absolute left-1/2 top-1/2 z-10 h-[26.03vw] w-[26.03vw] -translate-x-1/2 -translate-y-1/2 rounded-full object-cover"
		style="--rd: 260ms"
		src="/images/heroimagekinge.png"
		alt="King E portrait"
	/>

	<!-- CTA button -->
	<a
		href="#discography"
		class="hero-cta-button reveal-fade absolute left-1/2 top-[87.1%] z-10 flex h-[70px] w-[300px] -translate-x-1/2 items-center justify-center rounded-full bg-[#e8e8e8] font-darker-grotesque text-[24px] lowercase text-[#141414] shadow-[0_0_0_4px_#ececec] transition-transform duration-300 hover:scale-[1.03]"
		style="--rd: 380ms"
	>
		discover my work
	</a>
</section>
