<script lang="ts">
	import { onMount } from 'svelte';
	import SiteNav from '$lib/components/SiteNav.svelte';
	import HeroRun from '$lib/components/HeroRun.svelte';
	import Singles from '$lib/components/Singles.svelte';
	import Videos from '$lib/components/Videos.svelte';
	import Mission from '$lib/components/Mission.svelte';
	import Contact from '$lib/components/Contact.svelte';
	import SiteFooter from '$lib/components/SiteFooter.svelte';
	import PlayerBar from '$lib/components/PlayerBar.svelte';
	import { heroRun } from '$lib/data/site';

	let heroIndex = $state(0);
	let heroPinned = $state(true);

	const heroColours = $derived(heroRun[Math.min(heroIndex, heroRun.length - 1)]);

	onMount(() => {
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

		// In-page links glide to their section (instant under reduced motion).
		const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		const onClick = (e: MouseEvent) => {
			const link = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
			const id = link?.getAttribute('href')?.slice(1);
			const target = id ? document.getElementById(id) : null;
			if (!target) return;
			e.preventDefault();
			target.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
			try {
				history.replaceState(null, '', `#${id}`);
			} catch {
				// Sandboxed previews cannot touch history; the scroll still happens.
			}
		};
		document.addEventListener('click', onClick);

		return () => {
			io.disconnect();
			document.removeEventListener('click', onClick);
		};
	});
</script>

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
