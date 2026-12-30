<script lang="ts">
	import { base } from '$app/paths';
	import { links } from '$lib/data/site';

	const rows = [
		{ label: 'Instagram', value: '@thekingeoff', href: links.instagram },
		{ label: 'YouTube', value: 'King E', href: links.youtube },
		{ label: 'Facebook', value: 'King E', href: links.facebook },
		...(links.email ? [{ label: 'Email', value: links.email, href: `mailto:${links.email}` }] : [])
	];
</script>

<!-- Contact: one solid card on a photograph of him at work. -->
<section id="contact" class="contact" aria-labelledby="contact-heading">
	<img
		class="backdrop"
		src="{base}/images/events-card-3.webp"
		alt="King E performing inside a boxing ring, seen through the red ropes"
		width="1175"
		height="1992"
		loading="lazy"
		draggable="false"
	/>

	<div class="card" data-rise>
		<h2 id="contact-heading">Book King E</h2>
		<p class="where">Bengaluru, India<br />E Clan Records</p>

		<dl>
			{#each rows as row (row.label)}
				<div class="line">
					<dt>{row.label}</dt>
					<dd>
						<a
							class="text-link"
							href={row.href}
							target={row.href.startsWith('mailto:') ? undefined : '_blank'}
							rel="noopener noreferrer">{row.value}</a
						>
					</dd>
				</div>
			{/each}
		</dl>

		<p class="note">For shows, features and press, a message on Instagram is the quickest way to reach him.</p>

		<a class="btn send" href={links.instagram} target="_blank" rel="noopener noreferrer">
			Message on Instagram
		</a>
	</div>
</section>

<style>
	.contact {
		position: relative;
		min-height: max(100svh, 44rem);
		overflow: hidden;
		background-color: #0a0606;
	}

	.backdrop {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 50% 62%;
		transform: scale(1.08);
	}

	@media (prefers-reduced-motion: no-preference) {
		.backdrop {
			animation: drift 26s ease-in-out infinite alternate;
		}
	}

	@keyframes drift {
		from {
			transform: scale(1.08) translate3d(-1.5%, 0, 0);
		}
		to {
			transform: scale(1.18) translate3d(1.5%, -1.5%, 0);
		}
	}

	.card {
		position: relative;
		z-index: 1;
		width: min(24rem, calc(100% - 2 * var(--margin)));
		margin: calc(var(--header-h) + 2.5rem) var(--margin) 0 auto;
		padding: 2rem 2rem 0;
		background-color: var(--paper);
		color: var(--paper-ink);
	}

	h2 {
		font-size: var(--step-head);
		line-height: 0.96;
	}

	.where {
		margin-top: 1.25rem;
		font-size: var(--step-body);
	}

	dl {
		margin: 1.5rem 0 0;
	}

	.line {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 1rem;
		padding-block: 0.375rem;
	}

	dt {
		color: var(--paper-muted);
	}

	dd {
		margin: 0;
		font-weight: 500;
		text-align: right;
	}

	.note {
		margin-top: 1.25rem;
		color: var(--paper-muted);
		font-size: var(--step-small);
	}

	.send {
		display: flex;
		width: calc(100% + 4rem);
		min-height: 3.5rem;
		margin: 1.75rem -2rem 0;
	}

	.send:hover {
		transform: none;
		background-color: #a80f0b;
	}

	@media (max-width: 51.99rem) {
		.contact {
			min-height: 0;
			padding-bottom: 6.5rem;
			background-color: var(--bg);
		}

		.backdrop {
			position: relative;
			display: block;
			height: 70svh;
		}

		.card {
			width: auto;
			margin: -5rem var(--margin) 0;
			padding: 1.5rem 1.5rem 0;
		}

		h2 {
			font-size: 2.75rem;
		}

		.send {
			width: calc(100% + 3rem);
			margin-inline: -1.5rem;
		}
	}
</style>
