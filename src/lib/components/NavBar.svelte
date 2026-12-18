<script lang="ts">
	// Nav pages: home / discography / media / about me.
	// Anchor clicks are intercepted by the delegated handler in +page.svelte
	// and glide via lenis.
	let { activeSection = 'home' } = $props();

	const links = [
		{ id: 'home', label: 'home', href: '#home' },
		{ id: 'discography', label: 'discography', href: '#discography' },
		{ id: 'media', label: 'media', href: '#media-mosaic' },
		{ id: 'aboutme', label: 'about me', href: '#aboutme' }
	];

	let navEl = $state<HTMLElement | null>(null);
	let linkEls = $state<Record<string, HTMLAnchorElement | null>>({});
	let hoveredId = $state<string | null>(null);

	const activeIndex = $derived(links.findIndex((l) => l.id === activeSection));

	// Measure active pill geometry so the white indicator slides seamlessly between rooms.
	const pillStyle = $derived.by(() => {
		const el = linkEls[activeSection];
		if (el && navEl) {
			return `transform: translateX(${el.offsetLeft}px); width: ${el.offsetWidth}px; opacity: 1;`;
		}
		if (activeIndex < 0) return 'opacity: 0;';
		// Fallback before first bind measurement (exact 540px grid: 4x120px + 3x20px gap).
		return `transform: translateX(${activeIndex * 140}px); width: 120px; opacity: 1;`;
	});

	// Subtle hover ghost pill for tactile feedback before clicking.
	const hoverStyle = $derived.by(() => {
		if (!hoveredId || hoveredId === activeSection) return 'opacity: 0;';
		const el = linkEls[hoveredId];
		if (!el) return 'opacity: 0;';
		return `transform: translateX(${el.offsetLeft}px); width: ${el.offsetWidth}px; opacity: 1;`;
	});
</script>

<!-- Fixed navbar: KE logo on top, 4-link pill row below with sliding active pill.
     The whole bar fades up cleanly over the footer section. -->
<header
	class="navbar pointer-events-none fixed inset-x-0 top-0 z-[100] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]
		{activeSection === 'footer' ? '-translate-y-8 opacity-0' : 'translate-y-0 opacity-100'}"
>
	<div class="navbar-logo-wrapper flex justify-center pt-[32px]">
		<a
			href="#home"
			aria-label="KING E — Back to home"
			class="pointer-events-auto inline-flex items-center justify-center rounded-full p-1 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-110 active:scale-95"
		>
			<img
				class="navbar-logo h-[38px] w-[38px] object-contain"
				src="/images/logo.png"
				alt="KING E logo"
			/>
		</a>
	</div>

	<nav
		bind:this={navEl}
		aria-label="Primary"
		onmouseleave={() => (hoveredId = null)}
		class="navbar-links pointer-events-auto relative mx-auto mt-[22px] flex w-[min(540px,92vw)] items-center justify-between"
	>
		<!-- Hover ghost pill -->
		<span
			aria-hidden="true"
			class="nav-pill-hover pointer-events-none absolute left-0 top-0 h-[48px] rounded-[7px] border border-white/15 bg-white/[0.06] transition-[transform,width,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
			style={hoverStyle}
		></span>

		<!-- Sliding white active pill -->
		<span
			aria-hidden="true"
			class="nav-pill-active pointer-events-none absolute left-0 top-0 h-[48px] rounded-[7px] bg-white shadow-[0_8px_24px_-10px_rgba(255,255,255,0.4)] transition-[transform,width,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
			style={pillStyle}
		></span>

		{#each links as link (link.id)}
			<a
				bind:this={linkEls[link.id]}
				href={link.href}
				aria-current={activeSection === link.id ? 'page' : undefined}
				onmouseenter={() => (hoveredId = link.id)}
				onfocus={() => (hoveredId = link.id)}
				onblur={() => (hoveredId = null)}
				class="nav-link nav-link-{link.id} relative z-10 flex h-[48px] w-[120px] items-center justify-center
					rounded-[7px] font-darker-grotesque text-[16px] font-medium lowercase tracking-[0.04em] transition-[color,transform] duration-300 active:scale-[0.97]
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
	@media (prefers-reduced-motion: reduce) {
		.nav-pill-active,
		.nav-pill-hover {
			transition-duration: 0.01ms;
		}
	}
</style>
