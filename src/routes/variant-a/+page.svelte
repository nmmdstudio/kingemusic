<script lang="ts">
	import { onMount } from 'svelte';
	import Lenis from 'lenis';
	import SiteNav from '$lib/variants/a/SiteNav.svelte';
	import HeroRun from '$lib/variants/a/HeroRun.svelte';
	import Singles from '$lib/variants/a/Singles.svelte';
	import Videos from '$lib/variants/a/Videos.svelte';
	import Mission from '$lib/variants/a/Mission.svelte';
	import Contact from '$lib/variants/a/Contact.svelte';
	import SiteFooter from '$lib/variants/a/SiteFooter.svelte';
	import PlayerBar from '$lib/variants/a/PlayerBar.svelte';
	import { heroRun } from '$lib/data/site';
	import { pageTheme } from '$lib/page-theme';
	import VariantSwitch from '$lib/VariantSwitch.svelte';
	import Grain from '$lib/Grain.svelte';
	import '$lib/variants/a/a.css';

	let heroIndex = $state(0);
	let heroPinned = $state(true);

	const heroColours = $derived(heroRun[Math.min(heroIndex, heroRun.length - 1)]);

	onMount(() => {
		const restoreTheme = pageTheme('#0e0d0c');

		// Entrances: each part rises once as it enters the viewport.
		const io = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (!entry.isIntersecting) continue;
					entry.target.classList.add('is-in');
					io.unobserve(entry.target);
				}
			},
			{ rootMargin: '0px 0px -8% 0px', threshold: 0.05 }
		);
		document.querySelectorAll('[data-rise]').forEach((el) => io.observe(el));

		// The wheel is smoothed, so the pinned frames move like film instead of
		// in steps. Touch keeps the phone's own scrolling, and reduced motion
		// keeps the browser's.
		const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		const lenis = calm ? null : new Lenis({ smoothWheel: true, lerp: 0.11, syncTouch: false });
		let raf = 0;
		if (lenis) {
			const tick = (time: number) => {
				lenis.raf(time);
				raf = requestAnimationFrame(tick);
			};
			raf = requestAnimationFrame(tick);
		}

		// In-page links glide to their section (instant under reduced motion).
		const onClick = (e: MouseEvent) => {
			const link = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
			const id = link?.getAttribute('href')?.slice(1);
			const target = id ? document.getElementById(id) : null;
			if (!target) return;
			e.preventDefault();
			if (lenis) {
				const far = Math.abs(target.getBoundingClientRect().top);
				lenis.scrollTo(target, {
					offset: id === 'top' ? 0 : -64,
					duration: Math.min(1.6, 0.6 + far / 5000),
					easing: (t) => 1 - Math.pow(1 - t, 4)
				});
			} else {
				target.scrollIntoView({ behavior: 'auto', block: 'start' });
			}
			try {
				history.replaceState(null, '', `#${id}`);
			} catch {
				// Sandboxed previews cannot touch history; the scroll still happens.
			}
		};
		document.addEventListener('click', onClick);

		return () => {
			cancelAnimationFrame(raf);
			lenis?.destroy();
			restoreTheme();
			io.disconnect();
			document.removeEventListener('click', onClick);
		};
	});
</script>

<svelte:head>
	<link
		href="https://fonts.googleapis.com/css2?family=Anton&family=Instrument+Sans:wght@400;500;600&display=swap"
		rel="stylesheet"
	/>
</svelte:head>

<div class="va">
<a class="skip" href="#music">Skip to the music</a>

<SiteNav overHero={heroPinned} ink={heroColours.ink} ground={heroColours.ground} />

<main>
	<HeroRun bind:index={heroIndex} bind:pinned={heroPinned} />
	<Singles />
	<Videos />
	<Mission />
	<Contact />
</main>

<SiteFooter />
<PlayerBar />
</div>

<VariantSwitch current="a" />
<Grain />

<style>
	.skip {
		position: fixed;
		top: 0.5rem;
		left: 0.5rem;
		z-index: 100;
		padding: 0.75rem 1rem;
		background-color: var(--paper);
		color: var(--paper-ink);
		font-weight: 500;
		transform: translateY(-200%);
	}

	.skip:focus-visible {
		transform: none;
	}
</style>
