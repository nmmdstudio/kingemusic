<script lang="ts">
	import { onMount } from 'svelte';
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

	let sectionEl = $state<HTMLElement | null>(null);
	let portraitHovered = $state(false);
	let ctaHovered = $state(false);

	// Pointer-driven damped parallax for portrait & multicolor aura (fine pointers).
	let targetX = 0;
	let targetY = 0;
	let currentX = $state(0);
	let currentY = $state(0);

	// Tight magnetic pull on the CTA pill.
	let ctaOffsetX = $state(0);
	let ctaOffsetY = $state(0);

	let reducedMotion = false;
	let isFinePointer = false;

	onMount(() => {
		reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		isFinePointer = window.matchMedia('(pointer: fine)').matches;
		if (reducedMotion || !isFinePointer || !sectionEl) return;

		let inView = true;
		const io = new IntersectionObserver(
			(entries) => {
				inView = entries[0]?.isIntersecting ?? false;
			},
			{ threshold: 0.05 }
		);
		io.observe(sectionEl);

		let raf = 0;
		const tick = () => {
			if (inView && !document.hidden) {
				currentX += (targetX - currentX) * 0.08;
				currentY += (targetY - currentY) * 0.08;
			}
			raf = requestAnimationFrame(tick);
		};
		raf = requestAnimationFrame(tick);

		const handleMove = (e: PointerEvent) => onSectionMove(e);
		const handleLeave = () => onSectionLeave();
		sectionEl.addEventListener('pointermove', handleMove);
		sectionEl.addEventListener('pointerleave', handleLeave);

		return () => {
			cancelAnimationFrame(raf);
			io.disconnect();
			sectionEl?.removeEventListener('pointermove', handleMove);
			sectionEl?.removeEventListener('pointerleave', handleLeave);
		};
	});

	function onSectionMove(e: PointerEvent) {
		if (reducedMotion || !isFinePointer || !sectionEl) return;
		const rect = sectionEl.getBoundingClientRect();
		targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
		targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
	}

	function onSectionLeave() {
		targetX = 0;
		targetY = 0;
	}

	function onCtaMove(e: PointerEvent) {
		if (reducedMotion || !isFinePointer) return;
		const el = e.currentTarget as HTMLElement;
		const rect = el.getBoundingClientRect();
		const dx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
		const dy = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
		ctaOffsetX = dx * 7;
		ctaOffsetY = dy * 4;
	}

	function onCtaLeave() {
		ctaHovered = false;
		ctaOffsetX = 0;
		ctaOffsetY = 0;
	}
</script>

<!-- Hero ("home"): responsive stadium capsule with scrolling KING E marquee,
     scoped capsule film grain, spinning multicolor aura, circular portrait,
     and tactile magnetic CTA pill. -->
<section
	bind:this={sectionEl}
	aria-label="Hero"
	class="section-hero relative h-[100svh] min-h-[600px] w-full overflow-hidden"
>
	<!-- 1px stadium capsule: adapts radius gracefully on mobile portrait & desktop -->
	<div
		class="hero-stadium reveal-fade absolute inset-x-[18px] top-[19%] flex h-[59%] items-center overflow-hidden rounded-[56px] border border-white transition-colors duration-500 sm:rounded-[110px] md:inset-x-auto md:left-[2.7%] md:top-[18.26%] md:h-[63.5%] md:w-[94.6%] md:rounded-full"
	>
		<div class="surface-grain absolute inset-0 z-[1] opacity-[0.28]" aria-hidden="true"></div>
		<Marquee
			class="hero-marquee relative z-0 font-bricolage text-[36vw] font-extrabold uppercase leading-none text-white/[0.17] sm:text-[30vw] md:text-[26vw]"
		/>
	</div>

	<!-- Multicolor glow wheel behind the portrait -->
	<div
		class="hero-glow-multicolor pointer-events-none absolute left-1/2 top-[48.5%] z-[5] h-[min(92vw,700px)] w-[min(92vw,700px)] -translate-x-1/2 -translate-y-1/2 transition-opacity duration-700 md:top-1/2"
		style="opacity: {portraitHovered ? 0.34 : 0.21}; margin-left: {-currentX * 22}px; margin-top: {-currentY * 18}px;"
		aria-hidden="true"
	>
		<div
			class="hero-glow-wheel reveal-fade grid h-full w-full animate-slow-spin grid-cols-3 blur-[60px] md:blur-[70px]"
			style="--rd: 150ms"
		>
			{#each glowColors as color (color)}
				<div class="rounded-full" style="background-color: {color};"></div>
			{/each}
		</div>
	</div>

	<!-- Circular artist portrait -->
	<div
		role="presentation"
		onmouseenter={() => {
			if (isFinePointer) portraitHovered = true;
		}}
		onmouseleave={() => (portraitHovered = false)}
		class="hero-portrait-wrap reveal-fade absolute left-1/2 top-[48.5%] z-10 h-[min(60vw,260px)] w-[min(60vw,260px)] -translate-x-1/2 -translate-y-1/2 rounded-full sm:h-[300px] sm:w-[300px] md:top-1/2 md:h-[clamp(260px,26.03vw,500px)] md:w-[clamp(260px,26.03vw,500px)]"
		style="--rd: 260ms; margin-left: {currentX * 10}px; margin-top: {currentY * 8}px;"
	>
		<div
			class="hero-portrait-ring pointer-events-none absolute -inset-[8px] rounded-full border transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] {portraitHovered
				? 'scale-100 border-white/35 opacity-100'
				: 'scale-[0.96] border-white/0 opacity-0'}"
			aria-hidden="true"
		></div>
		<img
			class="hero-portrait h-full w-full rounded-full object-cover shadow-[0_36px_80px_-28px_rgba(0,0,0,0.85)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] {portraitHovered
				? 'scale-[1.025]'
				: 'scale-100'}"
			src="/images/heroimagekinge.png"
			alt="King E portrait"
			draggable="false"
		/>
	</div>

	<!-- Tactile magnetic CTA pill -->
	<div
		class="reveal-fade absolute bottom-[max(30px,env(safe-area-inset-bottom))] left-1/2 z-10 -translate-x-1/2 md:bottom-auto md:top-[86.6%]"
		style="--rd: 380ms"
	>
		<a
			href="#discography"
			onmouseenter={() => {
				if (isFinePointer) ctaHovered = true;
			}}
			onpointermove={onCtaMove}
			onpointerleave={onCtaLeave}
			class="hero-cta-button group flex h-[56px] w-[min(270px,76vw)] items-center justify-center gap-3 rounded-full bg-[#e8e8e8] font-darker-grotesque text-[20px] font-medium lowercase tracking-[0.02em] text-[#141414] shadow-[0_0_0_4px_#ececec,0_20px_48px_-16px_rgba(0,0,0,0.75)] transition-[transform,background-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white hover:shadow-[0_0_0_5px_#ffffff,0_24px_56px_-14px_rgba(255,255,255,0.2)] active:scale-[0.97] md:h-[66px] md:w-[300px] md:text-[23px]"
			style="transform: translate3d({ctaOffsetX}px, {ctaOffsetY}px, 0) scale({ctaHovered ? 1.03 : 1});"
		>
			<span>discover my work</span>
			<svg
				class="h-4 w-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-[3px]"
				viewBox="0 0 16 16"
				fill="none"
				stroke="currentColor"
				stroke-width="1.6"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"
			>
				<path d="M8 3v10M4 9.5 8 13.5 12 9.5" />
			</svg>
		</a>
	</div>
</section>
