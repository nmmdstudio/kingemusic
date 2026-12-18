<script lang="ts">
	import { onMount } from 'svelte';
	import * as THREE from 'three';
	import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

	const bio = [
		'Every artist has a story. King E has a mission.',
		'Hailing from Bengaluru, India, King E isn\u2019t just another rapper \u2014 he\u2019s a dreamer who uses music to heal and spread joy. He turned his struggles, stories and strength into lyrics that inspire, empower, and uplift.',
		'His music has become more than just an artform. He turned the same music into the voice of motivation. With every verse, he delivers motivation, resilience, and the belief that no dream is too big to chase.',
		'Join the journey towards the mission. Inspire and be inspired. Let\u2019s make the world a better place, one song at a time.'
	];

	// The renderer draws into this bound canvas — no manual DOM insertion.
	let canvasEl: HTMLCanvasElement;

	onMount(() => {
		if (!canvasEl) return;

		const scene = new THREE.Scene();
		const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
		camera.position.set(0, 2.05, 6.6);
		camera.lookAt(0, 1.8, 0);

		const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, alpha: true });
		renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

		// Museum lighting: warm key, cool rim, low ambient.
		const key = new THREE.DirectionalLight(0xffe9d2, 2.4);
		key.position.set(2.6, 3.6, 3.2);
		scene.add(key);
		const rim = new THREE.DirectionalLight(0x9db8e8, 1.0);
		rim.position.set(-3.2, 2.4, -2.6);
		scene.add(rim);
		scene.add(new THREE.AmbientLight(0x2a2a2e, 1.4));

		const group = new THREE.Group();
		scene.add(group);

		// Pedestal.
		const pedestal = new THREE.Mesh(
			new THREE.CylinderGeometry(1.0, 1.1, 0.9, 64),
			new THREE.MeshStandardMaterial({ color: 0x16161a, roughness: 0.5, metalness: 0.25 })
		);
		pedestal.position.y = 0.45;
		group.add(pedestal);

		// Bust: prefer the artist's real scan (static/models/kinge-bust.glb),
		// fall back to the placeholder head shipped with the site.
		const sculptMaterial = new THREE.MeshStandardMaterial({
			color: 0xd8d2c4,
			roughness: 0.55,
			metalness: 0.04
		});
		const loader = new GLTFLoader();
		loader
			.loadAsync('/models/kinge-bust.glb')
			.catch(() => loader.loadAsync('/models/placeholder-bust.glb'))
			.then((gltf) => {
				gltf.scene.traverse((obj) => {
					if ((obj as THREE.Mesh).isMesh) (obj as THREE.Mesh).material = sculptMaterial;
				});
				const box = new THREE.Box3().setFromObject(gltf.scene);
				const size = box.getSize(new THREE.Vector3());
				gltf.scene.scale.setScalar(2.35 / Math.max(size.y, 0.001));
				const centered = new THREE.Box3().setFromObject(gltf.scene);
				const center = centered.getCenter(new THREE.Vector3());
				gltf.scene.position.x -= center.x;
				gltf.scene.position.z -= center.z;
				gltf.scene.position.y += 0.9 - centered.min.y;
				group.add(gltf.scene);
			})
			.catch(() => {
				// No model available — leave just the pedestal.
			});

		// Rotation: slow auto-spin, drag to steer.
		let rotation = 0;
		let dragging = false;
		let lastX = 0;
		const onDown = (e: PointerEvent) => {
			dragging = true;
			lastX = e.clientX;
		};
		const onMove = (e: PointerEvent) => {
			if (!dragging) return;
			rotation += (e.clientX - lastX) * 0.007;
			lastX = e.clientX;
		};
		const onUp = () => {
			dragging = false;
		};
		canvasEl.addEventListener('pointerdown', onDown);
		window.addEventListener('pointermove', onMove);
		window.addEventListener('pointerup', onUp);

		const resize = () => {
			const w = canvasEl.clientWidth || 1;
			const h = canvasEl.clientHeight || 1;
			renderer.setSize(w, h, false);
			camera.aspect = w / h;
			camera.updateProjectionMatrix();
		};
		resize();
		const observer = new ResizeObserver(resize);
		observer.observe(canvasEl);

		let raf = 0;
		const tick = () => {
			if (!dragging) rotation += 0.0016;
			group.rotation.y = rotation;
			renderer.render(scene, camera);
			raf = requestAnimationFrame(tick);
		};
		tick();

		return () => {
			cancelAnimationFrame(raf);
			observer.disconnect();
			canvasEl.removeEventListener('pointerdown', onDown);
			window.removeEventListener('pointermove', onMove);
			window.removeEventListener('pointerup', onUp);
			renderer.dispose();
		};
	});
</script>

<!-- About me: museum-style 3D bust of King E (drag to rotate) beside the story. -->
<section
	class="section-aboutme relative h-screen w-full overflow-hidden border-t border-[#b8b8b8]"
>
	<!-- Bio column -->
	<div class="aboutme-bio absolute left-[7%] top-1/2 w-[34%] -translate-y-1/2">
		<div class="aboutme-bio-label reveal flex items-center gap-[14px]">
			<span class="font-darker-grotesque text-[15px] uppercase tracking-[0.35em] text-[#808080]">
				about me
			</span>
			<span class="h-px w-[70px] bg-white/40"></span>
		</div>
		<div class="aboutme-bio-text mt-[26px] flex flex-col gap-[18px]">
			{#each bio as paragraph, i (i)}
				<p
					class="reveal font-inter text-[17px] leading-[1.65] text-[#eaeaea] {i === 0 ? 'text-[24px] font-medium text-white' : ''}"
					style="--rd: {120 + i * 90}ms"
				>
					{paragraph}
				</p>
			{/each}
		</div>
	</div>

	<!-- 3D bust stage -->
	<div class="aboutme-canvas-wrap absolute right-0 top-0 h-full w-[54%]">
		<canvas
			class="aboutme-canvas block h-full w-full cursor-grab touch-pan-y active:cursor-grabbing"
			bind:this={canvasEl}
		></canvas>
		<p class="aboutme-canvas-hint absolute bottom-[42px] left-1/2 -translate-x-1/2 font-darker-grotesque text-[12px] lowercase tracking-[0.3em] text-[#5f5f5f]">
			drag to rotate
		</p>
	</div>
</section>
