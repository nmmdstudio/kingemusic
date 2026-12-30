<script lang="ts">
	import { base } from '$app/paths';
	import { links } from '$lib/data/site';

	const listen = [
		{ label: 'Spotify', href: links.spotify },
		{ label: 'Apple Music', href: links.appleMusic },
		{ label: 'YouTube', href: links.youtube },
		{ label: 'Instagram', href: links.instagram },
		{ label: 'Facebook', href: links.facebook }
	];

	const sections = [
		{ label: 'Music', href: '#music' },
		{ label: 'Videos', href: '#videos' },
		{ label: 'The mission', href: '#mission' },
		{ label: 'Contact', href: '#contact' }
	];

	const year = new Date().getFullYear();
</script>

<!-- Footer: the name first on his poster red, the places to hear him under it. -->
<footer class="footer">
	<p class="name" aria-hidden="true" data-rise>King E</p>

	<div class="body">
		<nav class="listen" aria-label="Listen and follow">
			<h2>Listen and follow</h2>
			<ul>
				{#each listen as item, i (item.label)}
					<li data-rise style="--i: {i}">
						<a href={item.href} target="_blank" rel="noopener noreferrer">{item.label}</a>
					</li>
				{/each}
			</ul>
		</nav>

		<nav class="sections" aria-label="Sections">
			<ul>
				{#each sections as item (item.href)}
					<li><a class="text-link" href={item.href}>{item.label}</a></li>
				{/each}
			</ul>
		</nav>

		<div class="credits" data-rise>
			<p>Released by E Clan Records. Site by Nammade Studio.</p>
			<div class="lockup">
				<img
					src="{base}/images/EClan-White.png"
					alt="E Clan Records"
					width="724"
					height="200"
					loading="lazy"
				/>
				<img
					src="{base}/images/nmmd-studio.png"
					alt="Nammade Studio"
					width="72"
					height="66"
					loading="lazy"
				/>
			</div>
		</div>
	</div>

	<div class="legal">
		<p>© {year} King E. All rights reserved.</p>
		<a class="text-link" href="#top">Back to top</a>
	</div>
</footer>

<style>
	.footer {
		padding: clamp(4rem, 6vw, 6rem) var(--margin) calc(1.5rem + var(--player-h));
		background-color: var(--field-red);
		color: var(--field-red-ink);
		overflow: hidden;
	}

	.name {
		font-family: var(--display);
		font-size: min(22vw, 18rem);
		font-weight: 400;
		line-height: 0.9;
		text-transform: uppercase;
		white-space: nowrap;
	}

	.body {
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		column-gap: var(--gutter);
		row-gap: 3rem;
		margin-top: clamp(3rem, 5vw, 4.5rem);
	}

	.listen {
		grid-column: 1 / span 5;
	}

	h2 {
		font-family: var(--font);
		font-size: var(--step-body);
		font-weight: 500;
		letter-spacing: 0;
		line-height: 1.5;
		text-transform: none;
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.listen ul {
		margin-top: 0.75rem;
	}

	.listen a {
		display: inline-block;
		color: var(--field-yellow);
		font-family: var(--display);
		font-size: clamp(1.75rem, 1.1rem + 2.2vw, 3.25rem);
		font-weight: 400;
		line-height: 1.16;
		text-transform: uppercase;
		text-decoration: none;
		transition: transform 0.3s var(--ease-out);
	}

	.listen a:hover,
	.listen a:focus-visible {
		transform: translateX(0.75rem);
	}

	.sections {
		grid-column: 7 / span 2;
	}

	.sections li + li {
		margin-top: 0.5rem;
	}

	.credits {
		grid-column: 9 / span 4;
	}

	.lockup {
		display: flex;
		align-items: center;
		gap: 1.5rem;
		margin-top: 1.5rem;
	}

	.lockup img {
		width: auto;
		height: 2.25rem;
		object-fit: contain;
	}

	.lockup img + img {
		height: 2.75rem;
	}

	.legal {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0.5rem 2rem;
		margin-top: clamp(3.5rem, 6vw, 6rem);
		font-size: var(--step-small);
	}

	@media (max-width: 51.99rem) {
		.listen,
		.sections,
		.credits {
			grid-column: 1 / -1;
		}

		.sections ul {
			display: flex;
			flex-wrap: wrap;
			gap: 0.5rem 1.5rem;
		}

		.sections li + li {
			margin-top: 0;
		}
	}
</style>
