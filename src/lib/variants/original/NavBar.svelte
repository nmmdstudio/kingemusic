<script lang="ts">
	import { base } from '$app/paths';
	import { onMount } from 'svelte';

	// Nav pages: home / discography / media / about me.
	let { activeSection = 'home' } = $props();

	const links = [
		{ id: 'home', label: 'home', href: '#home' },
		{ id: 'discography', label: 'discography', href: '#discography' },
		{ id: 'media', label: 'media', href: '#media-mosaic' },
		{ id: 'aboutme', label: 'about me', href: '#aboutme' }
	];

	let headerEl = $state<HTMLElement | null>(null);
	let navEl = $state<HTMLElement | null>(null);
	let linkEls = $state<Record<string, HTMLAnchorElement | null>>({});
	let hoveredId = $state<string | null>(null);

	let rootFontPx = $state(16);
	let pillLeftRem = $state(0);
	let pillTopRem = $state(0);
	let pillWidthRem = $state(7.5);
	let pillHeightRem = $state(3);
	let pillReady = $state(false);
	let layoutTick = $state(0);

	function toRem(px: number): number {
		return Number((px / Math.max(1, rootFontPx)).toFixed(4));
	}

	function measureActivePill(sectionId: string) {
		const el = linkEls[sectionId];
		if (!el || !navEl) return;
		pillLeftRem = toRem(el.offsetLeft);
		pillTopRem = toRem(el.offsetTop);
		pillWidthRem = toRem(el.offsetWidth);
		pillHeightRem = toRem(el.offsetHeight);
		pillReady = true;
	}

	$effect(() => {
		const sec = activeSection;
		void layoutTick;
		hoveredId = null;
		if (sec !== 'footer') {
			measureActivePill(sec);
		}
	});

	onMount(() => {
		const syncNavHeight = () => {
			rootFontPx = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
			if (!headerEl) return;
			const h = Math.ceil(headerEl.offsetHeight);
			if (h > 0) {
				document.documentElement.style.setProperty('--nav-h', `${toRem(h)}rem`);
			}
		};

		syncNavHeight();
		measureActivePill(activeSection);

		const ro = new ResizeObserver(() => {
			syncNavHeight();
			layoutTick += 1;
		});
		if (headerEl) ro.observe(headerEl);
		if (navEl) ro.observe(navEl);

		document.fonts?.ready.then(() => {
			syncNavHeight();
			layoutTick += 1;
		});

		return () => ro.disconnect();
	});

	const pillStyle = $derived(
		pillReady
			? `transform: translate3d(${pillLeftRem}rem, ${pillTopRem}rem, 0); width: ${pillWidthRem}rem; height: ${pillHeightRem}rem; opacity: 1;`
			: 'opacity: 0;'
	);

	const hoverStyle = $derived.by(() => {
		void layoutTick;
		if (!hoveredId || hoveredId === activeSection || activeSection === 'footer') return 'opacity: 0;';
		const el = linkEls[hoveredId];
		if (!el) return 'opacity: 0;';
		return `transform: translate3d(${toRem(el.offsetLeft)}rem, ${toRem(el.offsetTop)}rem, 0); width: ${toRem(el.offsetWidth)}rem; height: ${toRem(el.offsetHeight)}rem; opacity: 1;`;
	});
</script>

<!-- Fixed navbar: KE logo on top, responsive 4-link pill bar below with sliding
     active indicator. Frosted capsule on mobile; open architectural row on desktop. -->
<header
	bind:this={headerEl}
	data-component="NavBar"
	class="navbar pointer-events-none fixed inset-x-0 top-0 z-[100] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]
		{activeSection === 'footer' ? '-translate-y-8 opacity-0' : 'translate-y-0 opacity-100'}"
>
	<div class="navbar-logo-wrapper flex justify-center pt-[max(0.875rem,env(safe-area-inset-top))] md:pt-[2rem]">
		<a
			href="#home"
			aria-label="KING E, back to home"
			tabindex={activeSection === 'footer' ? -1 : 0}
			class="navbar-logo-link {activeSection === 'footer'
				? 'pointer-events-none'
				: 'pointer-events-auto'} inline-flex items-center justify-center rounded-full p-1 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-110 active:scale-95"
		>
			<img
				class="navbar-logo h-[1.875rem] w-[1.875rem] object-contain md:h-[2.375rem] md:w-[2.375rem]"
				src="{base}/original/images/logo.png"
				alt="KING E logo"
			/>
		</a>
	</div>

	<nav
		bind:this={navEl}
		aria-label="Primary"
		onmouseleave={() => (hoveredId = null)}
		class="navbar-links {activeSection === 'footer'
			? 'pointer-events-none'
			: 'pointer-events-auto'} relative mx-auto mt-2.5 flex w-[min(33.75rem,calc(100vw-1.75rem))] items-center justify-between rounded-[0.625rem] border border-white/15 bg-[#0f0f10]/85 p-1 backdrop-blur-md md:mt-[1.375rem] md:rounded-none md:border-transparent md:bg-transparent md:p-0 md:backdrop-blur-none"
	>
		<!-- Hover ghost pill (fine pointer / hover devices only) -->
		<span
			aria-hidden="true"
			class="nav-pill-hover pointer-events-none absolute left-0 top-0 rounded-[0.4375rem] border border-white/15 bg-white/[0.06] transition-[transform,width,height,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
			style={hoverStyle}
		></span>

		<!-- Sliding white active pill -->
		<span
			aria-hidden="true"
			class="nav-pill-active pointer-events-none absolute left-0 top-0 rounded-[0.4375rem] bg-white shadow-[0_0.5rem_1.5rem_-0.625rem_rgba(255,255,255,0.4)] transition-[transform,width,height,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
			style={pillStyle}
		></span>

		{#each links as link (link.id)}
			<a
				bind:this={linkEls[link.id]}
				href={link.href}
				aria-current={activeSection === link.id ? 'page' : undefined}
				tabindex={activeSection === 'footer' ? -1 : 0}
				onmouseenter={() => (hoveredId = link.id)}
				onfocus={() => (hoveredId = link.id)}
				onblur={() => (hoveredId = null)}
				class="nav-link nav-link-{link.id} relative z-10 flex h-[2.5rem] flex-1 items-center justify-center
					whitespace-nowrap rounded-[0.4375rem] px-1.5 font-darker-grotesque text-[0.875rem] font-medium lowercase tracking-[0.03em] transition-[color,transform] duration-300 active:scale-[0.97] sm:text-[0.9375rem] md:h-[3rem] md:w-[7.5rem] md:flex-none md:text-[1rem] md:tracking-[0.04em]
					{activeSection === link.id
					? 'nav-link-active text-[#111111]'
					: 'text-[#d0d0d0] hover:text-white'}"
			>
				{link.label}
			</a>
		{/each}
	</nav>
</header>

<style>
	@media (hover: none) {
		.nav-pill-hover {
			display: none;
		}
	}
</style>
