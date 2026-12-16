<script lang="ts">
	import NavBar from '$lib/components/NavBar.svelte';
	import HomePage from '$lib/components/HomePage.svelte';
	import AboutMe from '$lib/components/AboutMe.svelte';
	import Discography from '$lib/components/Discography.svelte';
	import Events from '$lib/components/Events.svelte';
	import Gallery from '$lib/components/Gallery.svelte';
	import Footer from '$lib/components/Footer.svelte';
</script>

<div
	class="mainLayout w-full text-white flex flex-col justify-self-center items-center bg-cover bg-center"
	style="background-image: url('/images/gradient-bg.svg')"
>
	<div
		class="w-full text-white flex flex-col justify-self-center items-center bg-cover bg-center"
		style="background-image: url('/images/noise-bg.svg')"
	>
		<NavBar />
		<div class="navItem" id="home"><HomePage /></div>
		<div class="navItem" id="aboutme"><AboutMe /></div>
		<div class="navItem" id="discography"><Discography /></div>
		<div class="navItem" id="events"><Events /></div>
		<div class="navItem" id="gallery"><Gallery /></div>
		<Footer />
	</div>
</div>
