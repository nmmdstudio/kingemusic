<script lang="ts">
	import { base } from '$app/paths';
	import { mission } from '$lib/data/site';
</script>

<!-- The mission: the heading holds while his photographs, each with a part of
     his story, pass beneath it. Sticky positioning only. -->
<section id="mission" class="mission" aria-labelledby="mission-heading">
	<div class="pin">
		<h2 id="mission-heading">The mission</h2>
	</div>

	<div class="flow">
		{#each mission as item, i (item.image)}
			<figure class="portrait" class:right={i % 2 === 1}>
				<div class="photo" data-rise>
					<img
						src="{base}{item.image}"
						alt={item.alt}
						width="1175"
						height="1992"
						loading="lazy"
						draggable="false"
					/>
				</div>
				<figcaption data-rise style="--i: 1">
					<p class="lead">{item.lead}</p>
					<p class="text">{item.text}</p>
				</figcaption>
			</figure>
		{/each}
	</div>
</section>

<style>
	.mission {
		position: relative;
		background-color: var(--bg);
	}

	.pin {
		position: sticky;
		top: 0;
		z-index: 2;
		display: grid;
		place-items: center;
		height: 100svh;
		pointer-events: none;
	}

	h2 {
		font-size: clamp(5.5rem, 12vw, 11.25rem);
		line-height: 0.85;
		text-align: center;
		white-space: nowrap;
	}

	.flow {
		position: relative;
		z-index: 1;
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		column-gap: var(--gutter);
		margin-top: -100svh;
		padding: 16svh var(--margin) 34svh;
	}

	.portrait {
		grid-column: 2 / span 4;
		margin: 0;
	}

	.portrait.right {
		grid-column: 8 / span 4;
	}

	.portrait + .portrait {
		margin-top: -14svh;
	}

	.photo {
		aspect-ratio: 4 / 5;
		max-height: 74svh;
		overflow: hidden;
		background-color: var(--surface);
	}

	.photo img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 50% 30%;
		transform: scale(1.07);
	}

	figcaption {
		max-width: 22rem;
		margin-top: 1rem;
	}

	.lead {
		font-size: var(--step-body);
		font-weight: 500;
		line-height: 1.35;
	}

	.text {
		margin-top: 0.125rem;
		color: var(--muted);
		font-size: var(--step-body);
	}

	/* Phone: the heading pins under the bar on its own ground, and the
	   portraits alternate between the margins beneath it. */
	@media (max-width: 51.99rem) {
		.pin {
			top: var(--header-h);
			display: block;
			height: auto;
			padding: 0.5rem var(--margin) 0.75rem;
			background-color: var(--bg);
		}

		h2 {
			font-size: 15.5vw;
			text-align: left;
		}

		.flow {
			display: block;
			margin-top: 0;
			padding: 2rem var(--margin) calc(var(--section-gap) * 0.75);
		}

		.portrait {
			width: 78%;
		}

		.portrait.right {
			margin-left: auto;
		}

		.portrait + .portrait {
			margin-top: 3rem;
		}

		.photo {
			max-height: none;
		}

		figcaption {
			max-width: none;
		}
	}
</style>
