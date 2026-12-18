<script lang="ts">
	import Marquee from './Marquee.svelte';
	import SmoothStadium from './SmoothStadium.svelte';

	type SocialKey = 'facebook' | 'instagram' | 'email' | 'youtube' | 'spotify' | 'apple';

	const socialAccent: Record<SocialKey, string> = {
		facebook: 'rgba(96, 165, 250, 0.14)',
		instagram: 'rgba(232, 121, 249, 0.14)',
		email: 'rgba(251, 191, 36, 0.14)',
		youtube: 'rgba(248, 113, 113, 0.14)',
		spotify: 'rgba(74, 222, 128, 0.14)',
		apple: 'rgba(251, 113, 133, 0.14)'
	};

	let hoveredSocial = $state<SocialKey | null>(null);
</script>

<!-- Footer / outro: stadium pill bookend centered cleanly between the back-to-top
     pill and the optically centered E Clan Records × NMMD Studio credit bar. -->
<section
	class="section-footer relative flex h-[100svh] w-full flex-col overflow-hidden border-t border-[#b8b8b8] pb-[max(22px,env(safe-area-inset-bottom))] pt-[max(24px,env(safe-area-inset-top))] md:pb-[28px] md:pt-[34px]"
>
	<!-- Top: Back-to-top capsule -->
	<div class="reveal-fade relative z-20 flex shrink-0 justify-center" style="--rd: 120ms;">
		<a
			href="#home"
			aria-label="Back to top"
			class="group inline-flex h-[40px] items-center gap-2 rounded-full border border-white/25 bg-[#0f0f10]/80 px-5 font-darker-grotesque text-[14px] font-medium lowercase tracking-[0.14em] text-white/75 backdrop-blur-sm transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-white hover:bg-white hover:text-[#111111] active:scale-[0.96] sm:h-[42px] sm:text-[15px]"
		>
			<svg
				class="h-3.5 w-3.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-[2px]"
				viewBox="0 0 16 16"
				fill="none"
				stroke="currentColor"
				stroke-width="1.6"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"
			>
				<path d="M8 13V3M4 6.5 8 2.5 12 6.5" />
			</svg>
			<span>back to top</span>
		</a>
	</div>

	<!-- Middle: 100% corner-smoothed stadium centered between back-to-top and bottom credits -->
	<div class="relative flex min-h-0 flex-1 items-center justify-center px-[24px] py-5 sm:px-[4%] md:px-[2.7%] md:py-7">
		<SmoothStadium
			class="footer-stadium reveal-fade h-full max-h-[620px] w-full"
			strokeColor={hoveredSocial ? 'rgba(255, 255, 255, 1)' : 'rgba(255, 255, 255, 0.9)'}
		>
			<!-- Tasteful stadium film texture (clipped inside the capsule, behind contact links) -->
			<div class="surface-grain absolute inset-0 z-[1] opacity-[0.24]" aria-hidden="true"></div>

			<!-- Soft ambient brand-tinted glow when hovering any social link -->
			<div
				class="pointer-events-none absolute left-1/2 top-1/2 h-[320px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[110px] transition-all duration-500 md:h-[420px] md:w-[620px] md:blur-[120px]"
				style="opacity: {hoveredSocial ? 1 : 0}; background-color: {hoveredSocial
					? socialAccent[hoveredSocial]
					: 'transparent'};"
				aria-hidden="true"
			></div>

			<Marquee
				class="footer-marquee font-bricolage text-[36vw] font-extrabold uppercase leading-none transition-opacity duration-500 sm:text-[30vw] md:text-[26vw] {hoveredSocial
					? 'text-white/[0.08]'
					: 'text-white/[0.16]'}"
			/>

			<!-- Optically centered conversational contact paragraph inside the stadium -->
			<div class="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-6 sm:px-10">
				<div
					class="footer-contact reveal pointer-events-auto w-full max-w-[780px] text-center font-inter text-[clamp(15px,3.85vw,30px)] leading-[1.92] text-[#f5f5f5] sm:w-[90%] sm:leading-[1.82]"
					class:has-social-hover={hoveredSocial !== null}
					style="--rd: 140ms;"
				>
					<p class="footer-contact-line-1 footer-copy-text">
						Well that&rsquo;s all folks, you can reach out
					</p>
					<p class="footer-contact-line-2">
						<span class="footer-copy-text">to me on</span>
						<a
							class="footer-social-link footer-social-facebook"
							class:is-active={hoveredSocial === 'facebook'}
							href="https://www.facebook.com/profile.php?id=100087492925941"
							target="_blank"
							rel="noopener noreferrer"
							onmouseenter={() => (hoveredSocial = 'facebook')}
							onmouseleave={() => (hoveredSocial = null)}
							onfocus={() => (hoveredSocial = 'facebook')}
							onblur={() => (hoveredSocial = null)}
						>
							<img class="footer-icon footer-icon-facebook" src="/images/fb-logo.svg" alt="Facebook" />
							<span class="footer-social-label">facebook</span><span class="footer-copy-text">,</span>
						</a>
						<a
							class="footer-social-link footer-social-instagram"
							class:is-active={hoveredSocial === 'instagram'}
							href="https://www.instagram.com/thekingeoff"
							target="_blank"
							rel="noopener noreferrer"
							onmouseenter={() => (hoveredSocial = 'instagram')}
							onmouseleave={() => (hoveredSocial = null)}
							onfocus={() => (hoveredSocial = 'instagram')}
							onblur={() => (hoveredSocial = null)}
						>
							<img class="footer-icon footer-icon-instagram" src="/images/ig-logo.svg" alt="Instagram" />
							<span class="footer-social-label">instagram</span><span class="footer-copy-text">,</span>
						</a>
					</p>
					<p class="footer-contact-line-3">
						<a
							class="footer-social-link footer-social-email"
							class:is-active={hoveredSocial === 'email'}
							href="mailto:"
							onmouseenter={() => (hoveredSocial = 'email')}
							onmouseleave={() => (hoveredSocial = null)}
							onfocus={() => (hoveredSocial = 'email')}
							onblur={() => (hoveredSocial = null)}
						>
							<img class="footer-icon footer-icon-email" src="/images/gmail-light-logo.svg" alt="Email" />
							<span class="footer-social-label">email</span><span class="footer-copy-text">.</span>
						</a>
						<span class="footer-copy-text"> Follow me on</span>
						<a
							class="footer-social-link footer-social-youtube"
							class:is-active={hoveredSocial === 'youtube'}
							href="https://www.youtube.com/channel/UCaJ-70TD7SHYJK-5WDf5-rQ"
							target="_blank"
							rel="noopener noreferrer"
							onmouseenter={() => (hoveredSocial = 'youtube')}
							onmouseleave={() => (hoveredSocial = null)}
							onfocus={() => (hoveredSocial = 'youtube')}
							onblur={() => (hoveredSocial = null)}
						>
							<img class="footer-icon footer-icon-youtube" src="/images/yt-logo.svg" alt="YouTube" />
							<span class="footer-social-label">youtube</span><span class="footer-copy-text">,</span>
						</a>
					</p>
					<p class="footer-contact-line-4">
						<a
							class="footer-social-link footer-social-spotify"
							class:is-active={hoveredSocial === 'spotify'}
							href="https://open.spotify.com/artist/79zDjjRFZL3KY2hc6FdbH3"
							target="_blank"
							rel="noopener noreferrer"
							onmouseenter={() => (hoveredSocial = 'spotify')}
							onmouseleave={() => (hoveredSocial = null)}
							onfocus={() => (hoveredSocial = 'spotify')}
							onblur={() => (hoveredSocial = null)}
						>
							<img class="footer-icon footer-icon-spotify" src="/images/spotify-logo.svg" alt="Spotify" />
							<span class="footer-social-label">spotify</span><span class="footer-copy-text">,</span>
						</a>
						<a
							class="footer-social-link footer-social-apple-music"
							class:is-active={hoveredSocial === 'apple'}
							href="https://music.apple.com/us/artist/king-e/1643956015"
							target="_blank"
							rel="noopener noreferrer"
							onmouseenter={() => (hoveredSocial = 'apple')}
							onmouseleave={() => (hoveredSocial = null)}
							onfocus={() => (hoveredSocial = 'apple')}
							onblur={() => (hoveredSocial = null)}
						>
							<img class="footer-icon footer-icon-apple-music" src="/images/apple-music-logo.svg" alt="Apple Music" />
							<span class="footer-social-label">apple music</span>
						</a>
					</p>
				</div>
			</div>
		</SmoothStadium>
	</div>

	<!-- Bottom: Collaboration credit bar optically centered as a unified lockup -->
	<div class="reveal-fade relative z-10 flex shrink-0 items-center justify-center px-5" style="--rd: 220ms;">
		<div class="inline-flex items-center justify-center gap-4 sm:gap-6">
			<img
				class="footer-eclan h-[26px] w-auto object-contain opacity-95 transition-opacity duration-300 hover:opacity-100 sm:h-[34px]"
				src="/images/footer-assets/E%20Clan%20-%20White%201.png"
				alt="E Clan Records"
				draggable="false"
			/>

			<span
				class="flex items-center justify-center text-white/90"
				aria-label="in collaboration with"
			>
				<svg
					class="h-[14px] w-[14px] sm:h-[18px] sm:w-[18px]"
					viewBox="0 0 18 18"
					fill="none"
					stroke="currentColor"
					stroke-width="3.2"
					stroke-linecap="square"
					aria-hidden="true"
				>
					<path d="M3 3 15 15M15 3 3 15" />
				</svg>
			</span>

			<img
				class="footer-nmmd-logo h-[36px] w-auto object-contain opacity-95 transition-opacity duration-300 hover:opacity-100 sm:h-[46px]"
				src="/images/footer-assets/image%207.png"
				alt="NMMD Studio"
				draggable="false"
			/>
		</div>
	</div>
</section>

<style>
	.footer-copy-text {
		transition: opacity 0.3s ease;
	}

	.footer-social-link {
		display: inline-flex;
		align-items: baseline;
		color: inherit;
		text-decoration: none;
		transition: opacity 0.3s ease, color 0.25s ease;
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
		bottom: 4px;
		height: 1.5px;
		background: currentColor;
		transform: scaleX(0);
		transform-origin: left center;
		transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
	}

	.footer-social-link img {
		display: inline-block;
		height: 24px;
		width: 24px;
		margin: 0 6px;
		vertical-align: middle;
		align-self: center;
		transition: transform 0.4s cubic-bezier(0.22, 1, 0.36, 1), filter 0.3s ease;
	}

	.footer-social-link img.footer-icon-youtube {
		height: 25px;
		width: 36px;
	}

	@media (min-width: 640px) {
		.footer-social-link img {
			height: 32px;
			width: 32px;
			margin: 0 8px;
		}
		.footer-social-link img.footer-icon-youtube {
			height: 34px;
			width: 48px;
		}
	}

	@media (min-width: 768px) {
		.footer-social-link img {
			height: 36px;
			width: 36px;
			margin: 0 9px;
		}
		.footer-social-link img.footer-icon-youtube {
			height: 38px;
			width: 54px;
		}
	}

	.footer-social-facebook img {
		transform: rotate(6deg);
	}
	.footer-social-instagram img {
		transform: rotate(-5deg);
	}
	.footer-social-email img {
		transform: rotate(10deg);
	}
	.footer-social-youtube img {
		transform: rotate(-5deg);
	}
	.footer-social-spotify img {
		transform: rotate(-8deg);
	}
	.footer-social-apple-music img {
		transform: rotate(-4deg);
	}

	@media (hover: hover) {
		.footer-contact.has-social-hover .footer-copy-text {
			opacity: 0.34;
		}

		.footer-contact.has-social-hover .footer-social-link:not(.is-active) {
			opacity: 0.34;
		}

		.footer-social-link:hover .footer-social-label::after,
		.footer-social-link:focus-visible .footer-social-label::after {
			transform: scaleX(1);
		}

		.footer-social-facebook:hover,
		.footer-social-facebook:focus-visible {
			color: #93c5fd;
		}
		.footer-social-instagram:hover,
		.footer-social-instagram:focus-visible {
			color: #f0abfc;
		}
		.footer-social-email:hover,
		.footer-social-email:focus-visible {
			color: #fde047;
		}
		.footer-social-youtube:hover,
		.footer-social-youtube:focus-visible {
			color: #fca5a5;
		}
		.footer-social-spotify:hover,
		.footer-social-spotify:focus-visible {
			color: #86efac;
		}
		.footer-social-apple-music:hover,
		.footer-social-apple-music:focus-visible {
			color: #fda4af;
		}

		.footer-social-link:hover img,
		.footer-social-link:focus-visible img {
			transform: rotate(0deg) translateY(-2px) scale(1.16);
			filter: drop-shadow(0 8px 18px rgba(0, 0, 0, 0.55));
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.footer-social-link img,
		.footer-social-label::after,
		.footer-copy-text {
			transition: none;
		}
	}
</style>
