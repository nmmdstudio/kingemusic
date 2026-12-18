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
	let lenis: Lenis | null = null;

	onMount(() => {
		// Smooth, heavy scroll with mandatory snap to each viewport page.
		lenis = new Lenis({ lerp: 0.07, smoothWheel: true });
		const snap = new Snap(lenis, { type: 'mandatory', lerp: 0.12 });
		const elements = sectionIds
			.map((id) => document.getElementById(id))
			.filter((el): el is HTMLElement => Boolean(el));
		snap.addElements(elements);

		let raf = requestAnimationFrame(function tick(time: number) {
			lenis?.raf(time);
			raf = requestAnimationFrame(tick);
		});

		// Every in-page anchor (nav links, hero CTA) glides via lenis.
		const onClick = (e: MouseEvent) => {
			const anchor = (e.target as HTMLElement).closest('a[href^="#"]');
			if (!anchor) return;
			const el = document.getElementById(anchor.getAttribute('href')!.slice(1));
			if (!el || !lenis) return;
			e.preventDefault();
			lenis.scrollTo(el, { duration: 1.4 });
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
	<!-- Full-page film grain overlay (tile extracted from the design itself) -->
	<div
		class="page-grain pointer-events-none fixed inset-0 z-[120] opacity-[0.75]"
		style="background-image: url('/images/grain-tile.png'); background-size: 128px"
		aria-hidden="true"
	></div>

	<NavBar {activeSection} />

	<main class="page-sections w-full">
		<section id="home" class="navItem"><Hero /></section>
		<section id="discography" class="navItem"><Discography /></section>
		<section id="media-mosaic" class="navItem"><MediaMosaic /></section>
		<section id="aboutme" class="navItem"><AboutMe /></section>
		<section id="footer" class="navItem"><Footer /></section>
	</main>
</div>
