<script lang="ts">
	import { onMount } from 'svelte';
	import Marquee from './Marquee.svelte';

	// Drop-in assets: add static/images/footer-eclan-logo.png and/or
	// static/images/footer-nmmd-logo.png and they replace the fallback
	// wordmarks automatically.
	let hasEclanAsset = $state(false);
	let hasNmmdAsset = $state(false);

	onMount(async () => {
		const check = async (path: string) => {
			try {
				const res = await fetch(path, { method: 'HEAD' });
				return res.ok;
			} catch {
				return false;
			}
		};
		hasEclanAsset = await check('/images/footer-eclan-logo.png');
		hasNmmdAsset = await check('/images/footer-nmmd-logo.png');
	});
</script>

<!-- Footer / outro: stadium capsule bookend with the scrolling KING E marquee,
     the conversational contact paragraph with tilted social icons, and label
     credits at the bottom. -->
<section
	id="footer"
	class="section-footer relative h-screen w-full overflow-hidden border-t border-[#b8b8b8]"
>
	<!-- Stadium capsule: same treatment as the homepage, clips the marquee -->
	<div
		class="footer-stadium absolute left-[2.7%] top-[18.26%] flex h-[63.5%] w-[94.6%] items-center overflow-hidden rounded-full border border-white"
	>
		<Marquee
			class="footer-marquee font-bricolage text-[26vw] font-extrabold uppercase leading-none text-white/[0.17]"
		/>
	</div>

	<!-- Contact paragraph with tilted inline social icons -->
	<div
		class="footer-contact absolute left-1/2 top-[44.6%] w-[39%] -translate-x-1/2 text-center font-inter text-[29.5px] leading-[1.78] text-[#f5f5f5]"
	>
		<p class="footer-contact-line-1">Well that&rsquo;s all folks, you can reach out</p>
		<p class="footer-contact-line-2">
			to me on
			<a
				class="footer-social-link footer-social-facebook group" href="https://www.facebook.com/profile.php?id=100087492925941"
				target="_blank" rel="noopener noreferrer"
			>
				<img class="footer-icon footer-icon-facebook" src="/images/fb-logo.svg" alt="Facebook" />
				facebook,
			</a>
			<a
				class="footer-social-link footer-social-instagram group" href="https://www.instagram.com/thekingeoff"
				target="_blank" rel="noopener noreferrer"
			>
				<img class="footer-icon footer-icon-instagram" src="/images/ig-logo.svg" alt="Instagram" />
				instagram,
			</a>
		</p>
		<p class="footer-contact-line-3">
			<a class="footer-social-link footer-social-email group" href="mailto:">
				<img class="footer-icon footer-icon-email" src="/images/gmail-light-logo.svg" alt="Email" />
				email.
			</a>
			Follow me on
			<a
				class="footer-social-link footer-social-youtube group" href="https://www.youtube.com/channel/UCaJ-70TD7SHYJK-5WDf5-rQ"
				target="_blank" rel="noopener noreferrer"
			>
				<img class="footer-icon footer-icon-youtube" src="/images/yt-logo.svg" alt="YouTube" />
				youtube,
			</a>
		</p>
		<p class="footer-contact-line-4">
			<a
				class="footer-social-link footer-social-spotify group" href="https://open.spotify.com/artist/79zDjjRFZL3KY2hc6FdbH3"
				target="_blank" rel="noopener noreferrer"
			>
				<img class="footer-icon footer-icon-spotify" src="/images/spotify-logo.svg" alt="Spotify" />
				spotify,
			</a>
			<a
				class="footer-social-link footer-social-apple-music group" href="https://music.apple.com/us/artist/king-e/1643956015"
				target="_blank" rel="noopener noreferrer"
			>
				<img class="footer-icon footer-icon-apple-music" src="/images/apple-music-logo.svg" alt="Apple Music" />
				apple music
			</a>
		</p>
	</div>

	<!-- Record label + studio credits (drop-in asset paths with fallbacks) -->
	{#if hasEclanAsset}
		<img
			class="footer-eclan absolute left-1/2 top-[87.2%] h-[46px] w-[166px] -translate-x-1/2 object-contain"
			src="/images/footer-eclan-logo.png"
			alt="E Clan Records"
		/>
	{:else}
		<img
			class="footer-eclan absolute left-1/2 top-[87.2%] h-[46px] w-[166px] -translate-x-1/2 object-contain"
			src="/images/EClan-White.png"
			alt="E Clan Records"
		/>
	{/if}

	<div class="footer-nmmd-studio absolute bottom-[6px] left-1/2 flex -translate-x-1/2 flex-col items-center gap-[2px]">
		{#if hasNmmdAsset}
			<img class="footer-nmmd-logo h-[54px] object-contain" src="/images/footer-nmmd-logo.png" alt="NMMD Studio" />
		{:else}
			<p class="footer-nmmd font-six-caps text-[40px] leading-[0.9] text-[#e5e5e5]">NMMD</p>
			<p class="footer-studio font-inter text-[15px] font-bold tracking-[0.08em] text-white">STUDIO</p>
		{/if}
	</div>
</section>

<style>
	/* Inline social icons inside the contact paragraph */
	.footer-social-link {
		color: inherit;
		text-decoration: none;
	}
	.footer-social-link img {
		display: inline-block;
		height: 38px;
		width: 38px;
		margin: 0 10px;
		vertical-align: middle;
		transition: transform 0.3s ease;
	}
	.footer-social-link img.footer-icon-youtube {
		height: 41px;
		width: 58px;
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
	.footer-social-link:hover img {
		transform: rotate(0deg) scale(1.08);
	}
</style>
