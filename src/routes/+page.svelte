<script lang="ts">
	import { onMount } from 'svelte';
	import Lenis from 'lenis';
	import NavBar from '$lib/components/NavBar.svelte';
	import Hero from '$lib/components/Hero.svelte';
	import Discography from '$lib/components/Discography.svelte';
	import MediaMosaic from '$lib/components/MediaMosaic.svelte';
	import AboutMe from '$lib/components/AboutMe.svelte';
	import Footer from '$lib/components/Footer.svelte';

	// Nav pages, in scroll order.
	const sectionIds = ['home', 'discography', 'media-mosaic', 'aboutme', 'footer'] as const;
	type SectionId = (typeof sectionIds)[number];

	let activeIndex = $state(0);
	let scrollProgress = $state(0);
	let lenis: Lenis | null = null;

	const activeSection = $derived.by(() => {
		const id = sectionIds[activeIndex] ?? 'home';
		return id.startsWith('media-') ? 'media' : id;
	});

	onMount(() => {
		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		const desktopHijackMq = window.matchMedia('(min-width: 1024px) and (pointer: fine)');
		const elements = sectionIds
			.map((id) => document.getElementById(id))
			.filter((el): el is HTMLElement => Boolean(el));

		// Desktop (>=1024px fine pointer): deterministic hijacked room-by-room glide.
		// Mobile & tablet (<1024px or touch): natural smooth native scroll so taller
		// responsive sections never clip or trap the user.
		lenis = new Lenis({
			smoothWheel: false,
			syncTouch: false
		});

		let isTransitioning = false;
		let transitionSeq = 0;
		let unlockTimer: ReturnType<typeof setTimeout> | null = null;
		let wheelAccum = 0;
		let wheelResetTimer: ReturnType<typeof setTimeout> | null = null;
		let lastWheelTime = 0;

		const glideEasing = (t: number) => 1 - Math.pow(1 - t, 4);

		function markInView(idx: number) {
			elements.forEach((el, i) => {
				if (i === idx) el.classList.add('in-view');
				else if (desktopHijackMq.matches) el.classList.remove('in-view');
			});
		}

		// On mobile/tablet (where sections can be taller than 100svh), mark every
		// section entering the viewport as .in-view so content reveals smoothly.
		const mobileObserver = new IntersectionObserver(
			(entries) => {
				if (desktopHijackMq.matches) return;
				for (const entry of entries) {
					if (entry.isIntersecting) {
						entry.target.classList.add('in-view');
					}
				}
			},
			{ threshold: 0.12 }
		);
		for (const el of elements) mobileObserver.observe(el);

		// Determine which section covers the active viewport focal line (38% from top),
		// falling back to nearest center. Works cleanly for both fixed 100vh desktop
		// rooms and variable-height mobile sections.
		function detectVisibleIndex(): number {
			const focalY = window.innerHeight * 0.38;
			for (let i = 0; i < elements.length; i++) {
				const rect = elements[i].getBoundingClientRect();
				if (rect.top <= focalY && rect.bottom >= focalY) return i;
			}
			let bestIdx = 0;
			let bestDist = Infinity;
			for (let i = 0; i < elements.length; i++) {
				const rect = elements[i].getBoundingClientRect();
				const center = rect.top + rect.height * 0.5;
				const dist = Math.abs(center - focalY);
				if (dist < bestDist) {
					bestDist = dist;
					bestIdx = i;
				}
			}
			return bestIdx;
		}

		function syncFromViewport() {
			const idx = detectVisibleIndex();
			if (idx !== activeIndex) {
				activeIndex = idx;
				markInView(idx);
			}
			const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
			scrollProgress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
		}

		function goToIndex(targetIdx: number, immediate = false) {
			const clamped = Math.max(0, Math.min(elements.length - 1, targetIdx));
			const targetEl = elements[clamped];
			if (!targetEl || !lenis) return;

			const seq = ++transitionSeq;
			activeIndex = clamped;
			markInView(clamped);

			if (immediate || reducedMotion) {
				isTransitioning = true;
				if (unlockTimer) clearTimeout(unlockTimer);
				window.scrollTo({ top: targetEl.offsetTop, behavior: 'instant' });
				lenis.scrollTo(targetEl, { immediate: true, force: true });
				const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
				scrollProgress = Math.max(0, Math.min(1, targetEl.offsetTop / maxScroll));
				requestAnimationFrame(() => {
					requestAnimationFrame(() => {
						if (seq === transitionSeq) isTransitioning = false;
					});
				});
				return;
			}

			isTransitioning = true;
			wheelAccum = 0;
			if (unlockTimer) clearTimeout(unlockTimer);

			lenis.scrollTo(targetEl, {
				duration: desktopHijackMq.matches ? 1.1 : 0.85,
				easing: glideEasing,
				lock: desktopHijackMq.matches,
				force: true,
				onComplete: () => {
					if (seq !== transitionSeq) return;
					isTransitioning = false;
					wheelAccum = 0;
					syncFromViewport();
				}
			});

			unlockTimer = setTimeout(
				() => {
					if (seq !== transitionSeq) return;
					isTransitioning = false;
					wheelAccum = 0;
					syncFromViewport();
				},
				desktopHijackMq.matches ? 1180 : 920
			);
		}

		lenis.on('scroll', (e: { progress?: number }) => {
			if (typeof e.progress === 'number' && !Number.isNaN(e.progress)) {
				scrollProgress = Math.max(0, Math.min(1, e.progress));
			}
			if (!isTransitioning) {
				syncFromViewport();
			}
		});

		const onNativeScroll = () => {
			if (!isTransitioning) {
				syncFromViewport();
			}
		};
		window.addEventListener('scroll', onNativeScroll, { passive: true });

		let raf = requestAnimationFrame(function tick(time: number) {
			lenis?.raf(time);
			raf = requestAnimationFrame(tick);
		});

		// Hijack vertical wheel events on desktop only for silky one-room choreography.
		const onWheel = (e: WheelEvent) => {
			if (!desktopHijackMq.matches) return;
			if ((e.target as HTMLElement)?.closest('[data-lenis-prevent]')) return;
			if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;

			e.preventDefault();
			const now = performance.now();

			if (isTransitioning) return;

			if (now - lastWheelTime > 160) wheelAccum = 0;
			lastWheelTime = now;
			wheelAccum += e.deltaY;

			if (wheelResetTimer) clearTimeout(wheelResetTimer);
			wheelResetTimer = setTimeout(() => {
				wheelAccum = 0;
			}, 180);

			if (Math.abs(wheelAccum) >= 34) {
				const dir = wheelAccum > 0 ? 1 : -1;
				wheelAccum = 0;
				const current = detectVisibleIndex();
				const next = current + dir;
				if (next >= 0 && next < elements.length) {
					goToIndex(next);
				}
			}
		};
		window.addEventListener('wheel', onWheel, { passive: false });

		// Keyboard vertical navigation on desktop.
		const onKeydown = (e: KeyboardEvent) => {
			if (!desktopHijackMq.matches) return;
			if (document.querySelector('[data-modal-open="true"]')) return;
			const tag = (e.target as HTMLElement)?.tagName;
			if (tag === 'INPUT' || tag === 'TEXTAREA') return;
			if (e.key === 'ArrowDown' || e.key === 'PageDown') {
				e.preventDefault();
				if (!isTransitioning) goToIndex(detectVisibleIndex() + 1);
			} else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
				e.preventDefault();
				if (!isTransitioning) goToIndex(detectVisibleIndex() - 1);
			} else if (e.key === 'Home') {
				e.preventDefault();
				goToIndex(0);
			} else if (e.key === 'End') {
				e.preventDefault();
				goToIndex(elements.length - 1);
			}
		};
		window.addEventListener('keydown', onKeydown);

		const onResize = () => {
			if (!desktopHijackMq.matches) {
				syncFromViewport();
				return;
			}
			const el = elements[activeIndex];
			if (el && lenis) lenis.scrollTo(el, { immediate: true, force: true });
		};
		window.addEventListener('resize', onResize);

		// Every in-page anchor (nav links, hero CTA, footer back-to-top) glides via goToIndex.
		const onClick = (e: MouseEvent) => {
			const anchor = (e.target as HTMLElement).closest('a[href^="#"]');
			if (!anchor) return;
			const targetId = anchor.getAttribute('href')!.slice(1) as SectionId;
			const idx = sectionIds.indexOf(targetId);
			if (idx < 0) return;
			e.preventDefault();
			goToIndex(idx);
		};
		document.addEventListener('click', onClick);

		// Deep-link / hash / scroll-restoration initialization.
		const requested = new URLSearchParams(location.search).get('section') as SectionId | null;
		const hashTarget = location.hash ? (location.hash.slice(1) as SectionId) : null;
		const reqIdx = requested
			? sectionIds.indexOf(requested)
			: hashTarget
				? sectionIds.indexOf(hashTarget)
				: -1;

		if (reqIdx >= 0) {
			goToIndex(reqIdx, true);
		} else {
			const initialIdx = detectVisibleIndex();
			activeIndex = initialIdx;
			markInView(initialIdx);
		}

		return () => {
			cancelAnimationFrame(raf);
			mobileObserver.disconnect();
			if (unlockTimer) clearTimeout(unlockTimer);
			if (wheelResetTimer) clearTimeout(wheelResetTimer);
			window.removeEventListener('scroll', onNativeScroll);
			window.removeEventListener('wheel', onWheel);
			window.removeEventListener('keydown', onKeydown);
			window.removeEventListener('resize', onResize);
			document.removeEventListener('click', onClick);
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

	<NavBar {activeSection} />

	<main class="page-sections w-full">
		<section id="home" class="navItem section-frame in-view"><Hero /></section>
		<section id="discography" class="navItem section-frame">
			<Discography active={activeSection === 'discography'} />
		</section>
		<section id="media-mosaic" class="navItem section-frame"><MediaMosaic /></section>
		<section id="aboutme" class="navItem section-frame"><AboutMe /></section>
		<section id="footer" class="navItem section-frame"><Footer /></section>
	</main>
</div>
