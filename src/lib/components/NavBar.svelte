<script lang="ts">
	// Nav pages: home / discography / media / about me.
	// "media" points at the media mosaic page — the two alternate media
	// variants (bento gallery, rows) were pruned in favor of the mosaic.
	// Anchor clicks are intercepted by the delegated handler in +page.svelte
	// and glide via lenis.
	let { activeSection = 'home' } = $props();

	const links = [
		{ id: 'home', label: 'home', href: '#home' },
		{ id: 'discography', label: 'discography', href: '#discography' },
		{ id: 'media', label: 'media', href: '#media-mosaic' },
		{ id: 'aboutme', label: 'about me', href: '#aboutme' }
	];
</script>

<!-- Fixed navbar: KE logo on top, 4-link pill row below. Active pill follows the section
     in view; the whole bar fades out over the footer section. -->
<header
	class="navbar fixed inset-x-0 top-0 z-[100] transition-all duration-500
		{activeSection === 'footer' ? 'pointer-events-none -translate-y-8 opacity-0' : ''}"
>
	<div class="navbar-logo-wrapper flex justify-center pt-[36px]">
		<img
			class="navbar-logo h-[38px] w-[38px] object-contain"
			src="/images/logo.png"
			alt="KING E logo"
		/>
	</div>

	<nav class="navbar-links mx-auto mt-[26px] flex w-[540px] items-center justify-between">
		{#each links as link (link.id)}
			<a
				href={link.href}
				class="nav-link nav-link-{link.id} flex h-[50px] w-[120px] items-center justify-center
					rounded-[7px] font-darker-grotesque text-[16px] lowercase transition-colors duration-300
					{activeSection === link.id
					? 'nav-link-active bg-white text-[#111111]'
					: 'text-[#d0d0d0] hover:text-white'}"
			>
				{link.label}
			</a>
		{/each}
	</nav>
</header>
