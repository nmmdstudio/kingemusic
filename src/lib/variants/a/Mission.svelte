<script lang="ts">
	import { base } from '$app/paths';
	import { mission } from '$lib/data/site';

	const [opening, ...chapters] = mission;
</script>

<!-- The mission: the heading and his poster hold the left of the screen while
     the story scrolls past on the right, a photograph and a paragraph at a
     time. Sticky positioning only; nothing ever sits on top of the words. -->
<section id="mission" class="mission" aria-labelledby="mission-heading">
	<div class="pin">
		<h2 id="mission-heading" data-rise>The mission</h2>
		<p class="statement" data-rise style="--i: 1">{opening.lead} {opening.text}</p>
		<div class="poster" data-rise style="--i: 2">
			<img src="{base}{opening.image}" alt={opening.alt} width="1175" height="1992" loading="lazy" draggable="false" />
		</div>
	</div>

	<ol class="flow">
		{#each chapters as item (item.image)}
			<li>
				<div class="photo" data-rise>
					<img src="{base}{item.image}" alt={item.alt} width="1175" height="1992" loading="lazy" draggable="false" />
				</div>
				<div class="words" data-rise style="--i: 1">
					<h3>{item.lead}</h3>
					<p>{item.text}</p>
				</div>
			</li>
		{/each}
	</ol>
</section>

<style>
	.mission {
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		column-gap: var(--gutter);
		padding: var(--section-gap) var(--margin);
		background-color: var(--bg);
	}

	.pin {
		grid-column: 1 / span 5;
		position: sticky;
		top: calc(var(--header-h) + 3svh);
		align-self: start;
	}

	h2 {
		font-size: clamp(4rem, 10.5vw, 11rem);
		line-height: 0.9;
	}

	.statement {
		max-width: 20ch;
		margin-top: 1.25rem;
		font-size: var(--step-lead);
		font-weight: 500;
		line-height: 1.25;
	}

	.poster {
		width: min(52%, 34svh);
		margin-top: clamp(1.5rem, 4svh, 3rem);
		aspect-ratio: 4 / 5;
		overflow: hidden;
		background-color: var(--surface);
	}

	.poster img,
	.photo img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 50% 30%;
	}

	.flow {
		grid-column: 7 / span 6;
		display: grid;
		gap: clamp(4rem, 9vw, 9rem);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.flow li {
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		align-items: end;
		gap: var(--gutter);
	}

	/* the middle chapter turns round, so the column zigzags as it passes */
	.flow li:nth-child(even) {
		grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
	}

	.flow li:nth-child(even) .photo {
		order: 2;
	}

	.photo {
		aspect-ratio: 4 / 5;
		max-height: 78svh;
		overflow: hidden;
		background-color: var(--surface);
	}

	h3 {
		font-size: clamp(1.75rem, 2.6vw, 2.75rem);
		line-height: 1;
	}

	.words p {
		margin-top: 0.75rem;
		color: var(--muted);
		font-size: var(--step-body);
	}

	/* Phone and tablet: the heading leads, the poster sits beside the opening
	   line, and the chapters stack, picture then words. */
	@media (max-width: 61.99rem) {
		.mission {
			display: block;
		}

		.pin {
			position: static;
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(6rem, 34%);
			align-items: end;
			gap: 1rem var(--gutter);
		}

		h2 {
			grid-column: 1 / -1;
			font-size: clamp(3.75rem, 19vw, 9rem);
		}

		.statement {
			margin-top: 0;
			align-self: start;
		}

		.poster {
			width: 100%;
			margin-top: 0;
		}

		.flow {
			margin-top: clamp(3rem, 10vw, 5rem);
			gap: clamp(3rem, 10vw, 5rem);
		}

		.flow li,
		.flow li:nth-child(even) {
			grid-template-columns: minmax(0, 1fr);
			gap: 1rem;
		}

		.flow li:nth-child(even) .photo {
			order: 0;
		}

		.photo {
			width: 82%;
			max-height: none;
		}

		.flow li:nth-child(even) .photo {
			margin-left: auto;
		}
	}
</style>
