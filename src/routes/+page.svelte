<script lang="ts">
	import { onMount } from 'svelte';
	import Lenis from 'lenis';
	import NavBar from '$lib/components/NavBar.svelte';
	import Hero from '$lib/components/Hero.svelte';
	import HeroRapStrings from '$lib/components/HeroRapStrings.svelte';
	import { RAP_PRESET_ORDER } from '$lib/audio/rapStringEngines';
	import Discography from '$lib/components/Discography.svelte';
	import MediaMosaic from '$lib/components/MediaMosaic.svelte';
	import AboutMe from '$lib/components/AboutMe.svelte';
	import Footer from '$lib/components/Footer.svelte';

	// Nav pages, in scroll order: current Home + 10 rap-inspired audio string pages,
	// followed by Discography, Media, About Me, and Footer.
	const rapSectionIds = RAP_PRESET_ORDER.map((id) => `home-rap-${id}` as const);
	const sectionIds = [
		'home',
		...rapSectionIds,
		'discography',
		'media-mosaic',
		'aboutme',
		'footer'
	] as const;
	type SectionId = (typeof sectionIds)[number];

	let activeIndex = $state(0);
	let scrollProgress = $state(0);
	let heroSoundEnabled = $state(false);
	let heroUserMuted = $state(false);
	let lenis: Lenis | null = null;

	const activeSection = $derived.by(() => {
		const id = sectionIds[activeIndex] ?? 'home';
		if (id.startsWith('home')) return 'home';
		if (id.startsWith('media-')) return 'media';
		if (id.startsWith('footer')) return 'footer';
		return id;
	});

	onMount(() => {
		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		const elements = sectionIds
			.map((id) => document.getElementById(id))
			.filter((el): el is HTMLElement => Boolean(el));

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
				else el.classList.remove('in-view');
			});
		}

		function detectVisibleIndex(): number {
			const viewportMid = window.innerHeight * 0.5;
			let bestIdx = 0;
			let bestDist = Infinity;
			for (let i = 0; i < elements.length; i++) {
				const rect = elements[i].getBoundingClientRect();
				const center = rect.top + rect.height * 0.5;
				const dist = Math.abs(center - viewportMid);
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
				scrollProgress = clamped / Math.max(1, elements.length - 1);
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

			const isTouchViewport = window.innerWidth < 768;
			const duration = isTouchViewport ? 0.88 : 1.1;

			lenis.scrollTo(targetEl, {
				duration,
				easing: glideEasing,
				lock: true,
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
				Math.round(duration * 1000) + 90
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

		// Snap-settle on native scrollbar drag release too.
		let scrollSettleTimer: ReturnType<typeof setTimeout> | null = null;
		const onNativeScroll = () => {
			if (isTransitioning) return;
			syncFromViewport();
			if (scrollSettleTimer) clearTimeout(scrollSettleTimer);
			scrollSettleTimer = setTimeout(() => {
				if (isTransitioning) return;
				const idx = detectVisibleIndex();
				const target = elements[idx];
				if (target && Math.abs(target.getBoundingClientRect().top) > 4) {
					goToIndex(idx);
				}
			}, 180);
		};
		window.addEventListener('scroll', onNativeScroll, { passive: true });

		let raf = requestAnimationFrame(function tick(time: number) {
			lenis?.raf(time);
			raf = requestAnimationFrame(tick);
		});

		// Hijack vertical wheel events across all viewports for silky one-room glides.
		const onWheel = (e: WheelEvent) => {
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

		// Hijack vertical touch swipes on mobile & tablet while preserving horizontal
		// swipes inside Discography coverflow / Media horizontal canvas / 3D bust.
		let touchStartX = 0;
		let touchStartY = 0;
		let touchAxis: 'x' | 'y' | null = null;
		let touchBlocked = false;
		let touchSwiped = false;

		const onTouchStart = (e: TouchEvent) => {
			const target = e.target as HTMLElement | null;
			touchBlocked = Boolean(target?.closest('[data-lenis-prevent], [role="slider"]'));
			touchAxis = null;
			touchSwiped = false;
			touchStartX = e.touches[0]?.clientX ?? 0;
			touchStartY = e.touches[0]?.clientY ?? 0;
		};

		const onTouchMove = (e: TouchEvent) => {
			if (touchBlocked) return;
			const cx = e.touches[0]?.clientX ?? touchStartX;
			const cy = e.touches[0]?.clientY ?? touchStartY;
			const dx = cx - touchStartX;
			const dy = cy - touchStartY;

			if (!touchAxis && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) {
				const inHorizontalZone = Boolean(
					(e.target as HTMLElement | null)?.closest('[data-horizontal-scroll]')
				);
				// Require clear vertical intent inside horizontal scrollers.
				const verticalRatio = inHorizontalZone ? 1.35 : 1.05;
				touchAxis = Math.abs(dy) > Math.abs(dx) * verticalRatio ? 'y' : 'x';
			}

			if (touchAxis === 'y') {
				e.preventDefault();
				if (!isTransitioning && !touchSwiped && Math.abs(dy) >= 44) {
					touchSwiped = true;
					const next = detectVisibleIndex() + (dy < 0 ? 1 : -1);
					if (next >= 0 && next < elements.length) {
						goToIndex(next);
					}
				}
			}
		};

		const onTouchEnd = (e: TouchEvent) => {
			if (touchBlocked || touchSwiped || isTransitioning) return;
			if (touchAxis === 'x') return;
			const cy = e.changedTouches[0]?.clientY ?? touchStartY;
			const cx = e.changedTouches[0]?.clientX ?? touchStartX;
			const dy = cy - touchStartY;
			const dx = cx - touchStartX;
			if (Math.abs(dy) >= 36 && Math.abs(dy) > Math.abs(dx) * 1.15) {
				const next = detectVisibleIndex() + (dy < 0 ? 1 : -1);
				if (next >= 0 && next < elements.length) {
					goToIndex(next);
				}
			}
		};

		window.addEventListener('touchstart', onTouchStart, { passive: true });
		window.addEventListener('touchmove', onTouchMove, { passive: false });
		window.addEventListener('touchend', onTouchEnd, { passive: true });

		// Keyboard vertical navigation.
		const onKeydown = (e: KeyboardEvent) => {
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
			const el = elements[activeIndex];
			if (el && lenis) {
				window.scrollTo({ top: el.offsetTop, behavior: 'instant' });
				lenis.scrollTo(el, { immediate: true, force: true });
			}
		};
		window.addEventListener('resize', onResize);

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
			if (unlockTimer) clearTimeout(unlockTimer);
			if (wheelResetTimer) clearTimeout(wheelResetTimer);
			if (scrollSettleTimer) clearTimeout(scrollSettleTimer);
			window.removeEventListener('scroll', onNativeScroll);
			window.removeEventListener('wheel', onWheel);
			window.removeEventListener('touchstart', onTouchStart);
			window.removeEventListener('touchmove', onTouchMove);
			window.removeEventListener('touchend', onTouchEnd);
			window.removeEventListener('keydown', onKeydown);
			window.removeEventListener('resize', onResize);
			document.removeEventListener('click', onClick);
			lenis?.destroy();
			lenis = null;
		};
	});
</script>

<div data-component="PageShell" class="page-wrapper w-full overflow-x-clip bg-[#0f0f10]">
	<!-- Hairline top scroll progress rail -->
	<div
		class="scroll-progress-rail pointer-events-none fixed inset-x-0 top-0 z-[130] h-[0.125rem] bg-white/[0.06]"
		aria-hidden="true"
	>
		<div
			class="scroll-progress-bar h-full origin-left bg-white/80 will-change-transform"
			style="transform: scaleX({scrollProgress});"
		></div>
	</div>

	<NavBar {activeSection} />

	<main class="page-sections w-full">
		<section id="home" class="page-section-home navItem section-frame in-view">
			<Hero bind:soundEnabled={heroSoundEnabled} bind:userMuted={heroUserMuted} />
		</section>
		{#each RAP_PRESET_ORDER as preset (preset)}
			<section id="home-rap-{preset}" class="page-section-home-rap navItem section-frame">
				<HeroRapStrings {preset} bind:soundEnabled={heroSoundEnabled} bind:userMuted={heroUserMuted} />
			</section>
		{/each}
		<section id="discography" class="page-section-discography navItem section-frame">
			<Discography active={activeSection === 'discography'} />
		</section>
		<section id="media-mosaic" class="page-section-media navItem section-frame"><MediaMosaic /></section>
		<section id="aboutme" class="page-section-aboutme navItem section-frame"><AboutMe /></section>
		<section id="footer" class="page-section-footer navItem section-frame"><Footer /></section>
	</main>
</div>
