<script lang="ts">
	import '../app.css';

	let { children } = $props();
</script>

<svelte:head>
	<title>KING E</title>
	<meta name="description" content="Rapper's portfolio" />
</svelte:head>

{@render children()}
