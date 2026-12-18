<script lang="ts">
	import { onMount } from 'svelte';
	import Lenis from 'lenis';
	import Snap from 'lenis/snap';
	import NavBar from '$lib/components/NavBar.svelte';
	import Hero from '$lib/components/Hero.svelte';
	import Discography from '$lib/components/Discography.svelte';
	import MediaMosaic from '$lib/components/MediaMosaic.svelte';
	import AboutMe from '$lib/components/AboutMe.svelte';
	import Footer from '$lib/components/Footer.svelte';

	// Nav pages, in scroll order.
	const sectionIds = ['home', 'discography', 'media-mosaic', 'aboutme', 'footer'] as const;

	let activeSection = $state<string>('home');
	let scrollProgress = $state(0);
	let lenis: Lenis | null = null;

	onMount(() => {
		// Smooth, heavy scroll with mandatory snap to each viewport page.
		lenis = new Lenis({ lerp: 0.07, smoothWheel: true });
		const snap = new Snap(lenis, { type: 'mandatory', lerp: 0.12 });
		const elements = sectionIds
			.map((id) => document.getElementById(id))
			.filter((el): el is HTMLElement => Boolean(el));
		snap.addElements(elements);

		lenis.on('scroll', (e: { progress?: number }) => {
			if (typeof e.progress === 'number' && !Number.isNaN(e.progress)) {
				scrollProgress = Math.max(0, Math.min(1, e.progress));
			}
		});

		let raf = requestAnimationFrame(function tick(time: number) {
			lenis?.raf(time);
			raf = requestAnimationFrame(tick);
		});

		// Every in-page anchor (nav links, hero CTA, footer back-to-top) glides via lenis.
		const onClick = (e: MouseEvent) => {
			const anchor = (e.target as HTMLElement).closest('a[href^="#"]');
			if (!anchor) return;
			const targetId = anchor.getAttribute('href')!.slice(1);
			if (!targetId) return;
			const el = document.getElementById(targetId);
			if (!el || !lenis) return;
			e.preventDefault();
			lenis.scrollTo(el, { duration: 1.35 });
		};
		document.addEventListener('click', onClick);

		// Deep-link / debug helper: /?section=discography jumps straight to a page.
		const requested = new URLSearchParams(location.search).get('section');
		if (requested) {
			const el = document.getElementById(requested);
			if (el) lenis.scrollTo(el, { immediate: true });
		}

		// Scrollspy: highlight the nav pill of the page filling the viewport,
		// and toggle each page's entrance motion (.in-view).
		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					const el = entry.target;
					if (entry.isIntersecting) {
						el.classList.add('in-view');
						activeSection = el.id.startsWith('media-') ? 'media' : el.id;
					} else {
						el.classList.remove('in-view');
					}
				}
			},
			{ threshold: 0.5 }
		);
		for (const el of elements) observer.observe(el);

		return () => {
			cancelAnimationFrame(raf);
			document.removeEventListener('click', onClick);
			observer.disconnect();
			snap.destroy();
			lenis?.destroy();
			lenis = null;
		};
	});
</script>

<div class="page-wrapper w-full overflow-x-clip bg-[#0f0f10]">
	<!-- Hairline top scroll progress rail -->
	<div
		class="pointer-events-none fixed inset-x-0 top-0 z-[130] h-[2px] bg-white/[0.06]"
		aria-hidden="true"
	>
		<div
			class="h-full origin-left bg-white/80 will-change-transform"
			style="transform: scaleX({scrollProgress});"
		></div>
	</div>

	<!-- Full-page film grain overlay (tile extracted from the design itself) -->
	<div
		class="page-grain pointer-events-none fixed inset-0 z-[120] opacity-[0.75]"
		style="background-image: url('/images/grain-tile.png'); background-size: 128px"
		aria-hidden="true"
	></div>

	<NavBar {activeSection} />

	<main class="page-sections w-full">
		<section id="home" class="navItem in-view"><Hero /></section>
		<section id="discography" class="navItem"><Discography active={activeSection === 'discography'} /></section>
		<section id="media-mosaic" class="navItem"><MediaMosaic /></section>
		<section id="aboutme" class="navItem"><AboutMe /></section>
		<section id="footer" class="navItem"><Footer /></section>
	</main>
</div>
