<script lang="ts">
	import { base } from '$app/paths';
	import { onMount } from 'svelte';

	type SocialKey = 'facebook' | 'instagram' | 'email' | 'youtube' | 'spotify' | 'apple';

	interface SocialPalette {
		rgb: [number, number, number];
		glowPrimary: string;
		glowSecondary: string;
		accentHex: string;
	}

	const socialPalette: Record<SocialKey, SocialPalette> = {
		facebook: {
			rgb: [72, 148, 252],
			glowPrimary: 'rgba(59, 130, 246, 0.24)',
			glowSecondary: 'rgba(96, 165, 250, 0.12)',
			accentHex: '#60a5fa'
		},
		instagram: {
			rgb: [236, 114, 212],
			glowPrimary: 'rgba(232, 121, 249, 0.24)',
			glowSecondary: 'rgba(251, 146, 60, 0.16)',
			accentHex: '#e879f9'
		},
		email: {
			rgb: [248, 166, 68],
			glowPrimary: 'rgba(245, 158, 11, 0.22)',
			glowSecondary: 'rgba(239, 68, 68, 0.15)',
			accentHex: '#fbbf24'
		},
		youtube: {
			rgb: [248, 92, 92],
			glowPrimary: 'rgba(239, 68, 68, 0.25)',
			glowSecondary: 'rgba(248, 113, 113, 0.12)',
			accentHex: '#f87171'
		},
		spotify: {
			rgb: [56, 216, 114],
			glowPrimary: 'rgba(34, 197, 94, 0.24)',
			glowSecondary: 'rgba(74, 222, 128, 0.12)',
			accentHex: '#4ade80'
		},
		apple: {
			rgb: [251, 102, 128],
			glowPrimary: 'rgba(244, 63, 94, 0.24)',
			glowSecondary: 'rgba(251, 113, 133, 0.14)',
			accentHex: '#fb7185'
		}
	};

	let sectionEl = $state<HTMLElement | null>(null);
	let canvasEl = $state<HTMLCanvasElement | null>(null);
	let hoveredSocial = $state<SocialKey | null>(null);

	const activePalette = $derived(hoveredSocial ? socialPalette[hoveredSocial] : null);

	onMount(() => {
		const canvas = canvasEl;
		const section = sectionEl;
		if (!canvas || !section) return;
		const ctx = canvas.getContext('2d');
		if (!ctx) return;

		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		let w = 0;
		let h = 0;
		let dpr = 1;
		let inView = false;
		let t = 0;
		let lastTime = performance.now();

		// Smoothly interpolated global string tint so every string transitions fluidly into the hovered logo hue
		let curR = 255;
		let curG = 255;
		let curB = 255;
		let curMix = 0;

		const resize = () => {
			const rect = section.getBoundingClientRect();
			w = Math.max(1, rect.width);
			h = Math.max(1, rect.height);
			dpr = Math.min(window.devicePixelRatio || 1, 2);
			canvas.width = Math.round(w * dpr);
			canvas.height = Math.round(h * dpr);
			draw();
		};

		const draw = () => {
			if (!ctx || w <= 0 || h <= 0) return;
			ctx.save();
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			ctx.clearRect(0, 0, w, h);

			const padX = w < 640 ? 18 : 42;
			const topY = h * 0.14;
			const botY = h * 0.86;
			const count = w < 640 ? 56 : 80;
			const cx = w * 0.5;
			const cy = h * 0.5;
			const clearRx = Math.min(w * 0.42, 430);
			const clearRy = Math.min(h * 0.21, 155);

			const rInt = Math.round(curR);
			const gInt = Math.round(curG);
			const bInt = Math.round(curB);

			for (let i = 0; i < count; i++) {
				const baseY = topY + (i / (count - 1)) * (botY - topY);
				const dy = baseY - cy;
				const signY = dy >= 0 ? 1 : -1;
				const absDy = Math.abs(dy);
				const samples = w < 640 ? 52 : 68;
				const stepX = (w - padX * 2) / samples;

				const nearEdge = Math.exp(-Math.pow((absDy - clearRy) / 68, 2));
				const verticalPresence = Math.exp(-Math.pow(absDy / (h * 0.42), 2));

				ctx.beginPath();
				for (let j = 0; j <= samples; j++) {
					const x = padX + j * stepX;
					const normX = j / samples;
					const dx = x - cx;
					const env = Math.exp(-Math.pow(dx / (clearRx * 0.94), 2));
					const push = Math.max(0, clearRy - absDy) * env * 1.12;
					const pinEnv = Math.pow(Math.sin(normX * Math.PI), 0.35);
					const amp = 0.8 + curMix * (1.1 + nearEdge * 2.0);
					const ripple = reducedMotion
						? 0
						: Math.sin(t * (1.2 + curMix * 2.2) + i * 0.2 + normX * Math.PI * 3.5) * amp * pinEnv;
					const y = baseY + signY * push + ripple;
					if (j === 0) ctx.moveTo(x, y);
					else ctx.lineTo(x, y);
				}

				// Every string shifts into the hovered logo's hue, brightest around the aperture
				// and gently glowing across the entire 2x-density acoustic louver.
				const mixWeight = curMix * (0.58 + verticalPresence * 0.42);
				const sr = Math.round(255 + (rInt - 255) * mixWeight);
				const sg = Math.round(255 + (gInt - 255) * mixWeight);
				const sb = Math.round(255 + (bInt - 255) * mixWeight);

				const alpha =
					0.058 +
					nearEdge * 0.12 +
					curMix * (0.11 + verticalPresence * 0.13 + nearEdge * 0.24);

				ctx.strokeStyle = `rgba(${sr}, ${sg}, ${sb}, ${Math.min(0.8, alpha).toFixed(3)})`;
				ctx.lineWidth = 0.52 + nearEdge * 0.2 + curMix * (0.2 + nearEdge * 0.35);
				ctx.stroke();

				// Bridge pins tint subtly along with the strings
				const pinAlpha = Math.min(0.75, 0.18 + curMix * 0.34);
				ctx.fillStyle = `rgba(${sr}, ${sg}, ${sb}, ${pinAlpha.toFixed(2)})`;
				ctx.fillRect(padX - 1.5, baseY - 0.5, 3, 1);
				ctx.fillRect(w - padX - 1.5, baseY - 0.5, 3, 1);
			}

			ctx.restore();
		};

		const ro = new ResizeObserver(resize);
		ro.observe(section);
		resize();

		const io = new IntersectionObserver(
			(entries) => {
				inView = entries[0]?.isIntersecting ?? false;
			},
			{ threshold: 0.04 }
		);
		io.observe(section);

		let raf = 0;
		const tick = (now: number) => {
			const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
			lastTime = now;

			if (inView && !document.hidden) {
				if (!reducedMotion) t += dt * 1.4;
				const pal = hoveredSocial ? socialPalette[hoveredSocial] : null;
				const targetMix = pal ? 1 : 0;
				const [tr, tg, tb] = pal ? pal.rgb : [255, 255, 255];
				const lerp = Math.min(1, dt * 7);
				curMix += (targetMix - curMix) * lerp;
				curR += (tr - curR) * lerp;
				curG += (tg - curG) * lerp;
				curB += (tb - curB) * lerp;
				draw();
			}
			raf = requestAnimationFrame(tick);
		};
		raf = requestAnimationFrame(tick);

		return () => {
			cancelAnimationFrame(raf);
			ro.disconnect();
			io.disconnect();
		};
	});
</script>

<!-- Footer: Acoustic Louver with full-field logo-hue glow & resonant string color shift -->
<section
	bind:this={sectionEl}
	data-component="Footer"
	aria-label="Footer and contact links"
	class="section-footer relative flex h-[100svh] w-full flex-col overflow-hidden border-t border-white/15 pb-[max(1.375rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))] md:pb-[1.75rem] md:pt-[2.125rem]"
	style={activePalette ? `--active-hue: ${activePalette.accentHex};` : '--active-hue: #ffffff;'}
>
	<!-- Tasteful scoped darkroom grain -->
	<div class="footer-grain-overlay surface-grain absolute inset-0 z-0 opacity-[0.15]" aria-hidden="true"></div>

	<!-- Neutral baseline subtle room glow -->
	<div
		class="footer-ambient-glow-idle pointer-events-none absolute left-1/2 top-1/2 z-0 h-[min(78vw,32.5rem)] w-[min(92vw,47.5rem)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.05)_0%,rgba(15,15,16,0)_72%)] blur-[4.375rem] transition-opacity duration-500 {activePalette
			? 'opacity-0'
			: 'opacity-100'}"
		aria-hidden="true"
	></div>

	<!-- Rich logo-hue ambient atmospheric glow blooming behind the parted strings on hover -->
	<div
		class="footer-ambient-glow-hue pointer-events-none absolute left-1/2 top-1/2 z-0 h-[min(86vw,35rem)] w-[min(96vw,55rem)] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[5.9375rem] transition-opacity duration-500 ease-out md:blur-[7.5rem] {activePalette
			? 'opacity-100'
			: 'opacity-0'}"
		style={activePalette
			? `background: radial-gradient(ellipse at 48% 50%, ${activePalette.glowPrimary} 0%, ${activePalette.glowSecondary} 46%, rgba(15, 15, 16, 0) 74%);`
			: 'background: transparent;'}
		aria-hidden="true"
	></div>

	<!-- Live 60fps acoustic strings shifting color smoothly across the whole louver -->
	<canvas bind:this={canvasEl} class="footer-strings-canvas pointer-events-none absolute inset-0 z-[1] h-full w-full" aria-hidden="true"></canvas>

	<!-- Top: Back-to-top capsule -->
	<div class="footer-top-bar reveal-fade relative z-20 flex shrink-0 justify-center" style="--rd: 120ms;">
		<a
			href="#home"
			aria-label="Back to top"
			class="footer-back-to-top group inline-flex h-[2.5rem] items-center gap-2 rounded-full border border-white/25 bg-[#0f0f10]/80 px-5 font-darker-grotesque text-[0.875rem] font-medium lowercase tracking-[0.14em] text-white/75 backdrop-blur-sm transition-all duration-300 hover:border-white hover:bg-white hover:text-[#111111] active:scale-[0.96] sm:h-[2.625rem] sm:text-[0.9375rem]"
		>
			<svg class="footer-back-arrow h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-[0.125rem]" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
				<path d="M8 13V3M4 6.5 8 2.5 12 6.5" />
			</svg>
			<span>back to top</span>
		</a>
	</div>

	<!-- Middle: Conversational contact typography floating inside the parted string aperture -->
	<div class="footer-contact-stage relative z-10 flex min-h-0 flex-1 items-center justify-center px-6 sm:px-10">
		<div
			class="footer-contact reveal w-full max-w-[48.75rem] text-center font-inter text-[clamp(0.9375rem,3.85vw,1.875rem)] leading-[1.92] text-[#f5f5f5] sm:w-[90%] sm:leading-[1.82]"
			class:has-social-hover={hoveredSocial !== null}
			style="--rd: 140ms;"
		>
			<p class="footer-copy-text">Well that&rsquo;s all folks, you can reach out</p>
			<p>
				<span class="footer-copy-text">to me on</span>
				<a class="footer-social-link" class:is-active={hoveredSocial === 'facebook'} href="https://www.facebook.com/profile.php?id=100087492925941" target="_blank" rel="noopener noreferrer" onmouseenter={() => (hoveredSocial = 'facebook')} onmouseleave={() => (hoveredSocial = null)} onfocus={() => (hoveredSocial = 'facebook')} onblur={() => (hoveredSocial = null)}>
					<img class="footer-icon" src="{base}/original/images/fb-logo.svg" alt="Facebook" /><span class="footer-social-label">facebook</span><span class="footer-copy-text">,</span>
				</a>
				<a class="footer-social-link" class:is-active={hoveredSocial === 'instagram'} href="https://www.instagram.com/thekingeoff" target="_blank" rel="noopener noreferrer" onmouseenter={() => (hoveredSocial = 'instagram')} onmouseleave={() => (hoveredSocial = null)} onfocus={() => (hoveredSocial = 'instagram')} onblur={() => (hoveredSocial = null)}>
					<img class="footer-icon" src="{base}/original/images/ig-logo.svg" alt="Instagram" /><span class="footer-social-label">instagram</span><span class="footer-copy-text">,</span>
				</a>
			</p>
			<p>
				<a class="footer-social-link" class:is-active={hoveredSocial === 'email'} href="mailto:" onmouseenter={() => (hoveredSocial = 'email')} onmouseleave={() => (hoveredSocial = null)} onfocus={() => (hoveredSocial = 'email')} onblur={() => (hoveredSocial = null)}>
					<img class="footer-icon" src="{base}/original/images/gmail-light-logo.svg" alt="Email" /><span class="footer-social-label">email</span><span class="footer-copy-text">.</span>
				</a>
				<span class="footer-copy-text"> Follow me on</span>
				<a class="footer-social-link" class:is-active={hoveredSocial === 'youtube'} href="https://www.youtube.com/channel/UCaJ-70TD7SHYJK-5WDf5-rQ" target="_blank" rel="noopener noreferrer" onmouseenter={() => (hoveredSocial = 'youtube')} onmouseleave={() => (hoveredSocial = null)} onfocus={() => (hoveredSocial = 'youtube')} onblur={() => (hoveredSocial = null)}>
					<img class="footer-icon" src="{base}/original/images/yt-logo.svg" alt="YouTube" /><span class="footer-social-label">youtube</span><span class="footer-copy-text">,</span>
				</a>
			</p>
			<p>
				<a class="footer-social-link" class:is-active={hoveredSocial === 'spotify'} href="https://open.spotify.com/artist/79zDjjRFZL3KY2hc6FdbH3" target="_blank" rel="noopener noreferrer" onmouseenter={() => (hoveredSocial = 'spotify')} onmouseleave={() => (hoveredSocial = null)} onfocus={() => (hoveredSocial = 'spotify')} onblur={() => (hoveredSocial = null)}>
					<img class="footer-icon" src="{base}/original/images/spotify-logo.svg" alt="Spotify" /><span class="footer-social-label">spotify</span><span class="footer-copy-text">,</span>
				</a>
				<a class="footer-social-link" class:is-active={hoveredSocial === 'apple'} href="https://music.apple.com/us/artist/king-e/1643956015" target="_blank" rel="noopener noreferrer" onmouseenter={() => (hoveredSocial = 'apple')} onmouseleave={() => (hoveredSocial = null)} onfocus={() => (hoveredSocial = 'apple')} onblur={() => (hoveredSocial = null)}>
					<img class="footer-icon" src="{base}/original/images/apple-music-logo.svg" alt="Apple Music" /><span class="footer-social-label">apple music</span>
				</a>
			</p>
		</div>
	</div>

	<!-- Bottom: Collaboration credit bar optically centered as a unified lockup -->
	<div class="footer-credits-bar reveal-fade relative z-10 flex shrink-0 items-center justify-center px-5" style="--rd: 220ms;">
		<div class="footer-credits-lockup inline-flex items-center justify-center gap-4 sm:gap-6">
			<img class="footer-logo-eclan h-[1.625rem] w-auto object-contain opacity-95 transition-opacity duration-300 hover:opacity-100 sm:h-[2.125rem]" src="{base}/original/images/footer-assets/E%20Clan%20-%20White%201.png" alt="E Clan Records" draggable="false" />
			<span class="footer-collab-mark flex items-center justify-center text-white/90" aria-label="in collaboration with">
				<svg class="h-[0.875rem] w-[0.875rem] sm:h-[1.125rem] sm:w-[1.125rem]" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" aria-hidden="true">
					<path d="M3.5 3.5 14.5 14.5M14.5 3.5 3.5 14.5" />
				</svg>
			</span>
			<img class="footer-logo-nmmd h-[2rem] w-auto object-contain opacity-95 transition-opacity duration-300 hover:opacity-100 sm:h-[2.625rem]" src="{base}/original/images/footer-assets/image%207.png" alt="Nammade Studio" draggable="false" />
		</div>
	</div>
</section>

<style>
	.footer-copy-text {
		transition: opacity 0.35s ease;
	}
	.footer-contact.has-social-hover .footer-copy-text {
		opacity: 0.32;
	}
	.footer-social-link {
		display: inline-flex;
		align-items: center;
		gap: 0.3em;
		margin-left: 0.25em;
		color: #f5f5f5;
		text-decoration: none;
		transition: opacity 0.35s ease, transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
	}
	.footer-contact.has-social-hover .footer-social-link:not(.is-active) {
		opacity: 0.28;
	}
	.footer-social-link.is-active {
		opacity: 1;
		transform: translateY(-0.125rem);
	}
	.footer-social-label {
		position: relative;
		display: inline-block;
	}
	.footer-social-label::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0.14em;
		height: 0.09375rem;
		background-color: var(--active-hue, #ffffff);
		transform: scaleX(0);
		transform-origin: left center;
		transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.35s ease;
	}
	.footer-social-link.is-active .footer-social-label::after {
		transform: scaleX(1);
	}
	.footer-icon {
		display: inline-block;
		height: 1.05em;
		width: auto;
		object-fit: contain;
		vertical-align: middle;
		transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), filter 0.35s ease;
	}
	.footer-social-link.is-active .footer-icon {
		transform: scale(1.18) rotate(-5deg);
		filter: drop-shadow(0 0 0.75rem var(--active-hue, rgba(255, 255, 255, 0.5)));
	}
</style>
