<script lang="ts">
	import { onMount } from 'svelte';
	import * as THREE from 'three';
	import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

	const bio = [
		'Every artist has a story. King E has a mission.',
		'Hailing from Bengaluru, India, King E isn\u2019t just another rapper, he\u2019s a dreamer who uses music to heal and spread joy. He turned his struggles, stories and strength into lyrics that inspire, empower, and uplift.',
		'His music has become more than just an artform. He turned the same music into the voice of motivation. With every verse, he delivers motivation, resilience, and the belief that no dream is too big to chase.',
		'Join the journey towards the mission. Inspire and be inspired. Let\u2019s make the world a better place, one song at a time.'
	];

	let sectionEl = $state<HTMLElement | null>(null);
	let canvasEl: HTMLCanvasElement;

	let hoveredPara = $state<number | null>(null);
	let isDragging = $state(false);

	onMount(() => {
		if (!canvasEl || !sectionEl) return;

		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		const isFinePointer = window.matchMedia('(pointer: fine)').matches;

		const scene = new THREE.Scene();
		const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
		camera.position.set(0, 2.22, 7.25);
		camera.lookAt(0, 1.92, 0);

		const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, alpha: true });
		renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

		// Fixed classic museum lighting: warm key, cool rim, low ambient.
		const key = new THREE.DirectionalLight(0xffe9d2, 2.45);
		key.position.set(2.6, 3.6, 3.2);
		scene.add(key);

		const rim = new THREE.DirectionalLight(0x9db8e8, 1.1);
		rim.position.set(-3.2, 2.4, -2.6);
		scene.add(rim);

		scene.add(new THREE.AmbientLight(0x2a2a2e, 1.4));

		const group = new THREE.Group();
		scene.add(group);

		// Sculptural obsidian pedestal + metallic rim collar.
		const pedestal = new THREE.Mesh(
			new THREE.CylinderGeometry(1.0, 1.12, 0.9, 64),
			new THREE.MeshStandardMaterial({ color: 0x151519, roughness: 0.48, metalness: 0.28 })
		);
		pedestal.position.y = 0.45;
		group.add(pedestal);

		const collar = new THREE.Mesh(
			new THREE.TorusGeometry(1.005, 0.014, 16, 80),
			new THREE.MeshStandardMaterial({ color: 0x9b9ba4, roughness: 0.3, metalness: 0.75 })
		);
		collar.rotation.x = Math.PI / 2;
		collar.position.y = 0.898;
		group.add(collar);

		const sculptMaterial = new THREE.MeshStandardMaterial({
			color: 0xd8d2c4,
			roughness: 0.52,
			metalness: 0.05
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
				// No model available, leave pedestal only.
			});

		let rotationY = 0;
		let velocityY = 0;
		let pitchX = 0;
		let dragging = false;
		let lastX = 0;
		let lastY = 0;
		let resetting = false;

		const onDown = (e: PointerEvent) => {
			dragging = true;
			isDragging = true;
			resetting = false;
			lastX = e.clientX;
			lastY = e.clientY;
			velocityY = 0;
		};

		const onMove = (e: PointerEvent) => {
			if (!dragging) return;
			const dx = e.clientX - lastX;
			const dy = e.clientY - lastY;
			lastX = e.clientX;
			lastY = e.clientY;
			velocityY = dx * 0.0072;
			rotationY += velocityY;
			if (isFinePointer) {
				pitchX = Math.max(-0.22, Math.min(0.22, pitchX + dy * 0.0032));
			}
		};

		const onUp = () => {
			dragging = false;
			isDragging = false;
		};

		const onDblClick = () => {
			resetting = true;
			velocityY = 0;
		};

		canvasEl.addEventListener('pointerdown', onDown);
		canvasEl.addEventListener('dblclick', onDblClick);
		window.addEventListener('pointermove', onMove);
		window.addEventListener('pointerup', onUp);

		const resize = () => {
			const w = canvasEl.clientWidth || 1;
			const h = canvasEl.clientHeight || 1;
			renderer.setSize(w, h, false);
			camera.aspect = w / h;
			// Slightly pull camera back on wide-short mobile canvas so head + pedestal frame cleanly.
			camera.position.z = w / h > 1.05 && w < 700 ? 7.7 : 7.25;
			camera.updateProjectionMatrix();
		};
		resize();
		const observer = new ResizeObserver(resize);
		observer.observe(canvasEl);

		let inView = false;
		const io = new IntersectionObserver(
			(entries) => {
				inView = entries[0]?.isIntersecting ?? false;
			},
			{ threshold: 0.05 }
		);
		io.observe(sectionEl);

		let raf = 0;
		const autoSpeed = reducedMotion ? 0 : 0.0016;

		const tick = () => {
			raf = requestAnimationFrame(tick);
			if (!inView || document.hidden) return;

			if (!dragging) {
				if (resetting) {
					const wrapped = Math.atan2(Math.sin(rotationY), Math.cos(rotationY));
					rotationY -= wrapped * 0.12;
					if (Math.abs(wrapped) < 0.004) {
						rotationY = 0;
						resetting = false;
					}
				} else {
					velocityY *= 0.935;
					if (Math.abs(velocityY) < 0.0001) velocityY = 0;
					rotationY += velocityY + autoSpeed;
				}
				pitchX += (0 - pitchX) * 0.08;
			}

			group.rotation.y = rotationY;
			group.rotation.x = pitchX;

			renderer.render(scene, camera);
		};
		raf = requestAnimationFrame(tick);

		return () => {
			cancelAnimationFrame(raf);
			io.disconnect();
			observer.disconnect();
			canvasEl.removeEventListener('pointerdown', onDown);
			canvasEl.removeEventListener('dblclick', onDblClick);
			window.removeEventListener('pointermove', onMove);
			window.removeEventListener('pointerup', onUp);
			renderer.dispose();
		};
	});
</script>

<!-- About me: architectural split-chamber on desktop; stacked vertical dual-chamber
     (3D marble bust over editorial bio) on mobile & tablet. -->
<section
	bind:this={sectionEl}
	class="section-aboutme relative flex min-h-[100svh] w-full flex-col overflow-hidden border-t border-[#b8b8b8] pb-10 pt-[108px] lg:block lg:h-[100svh] lg:p-0"
>
	<!-- Subtle gallery wall grain on desktop bio chamber backdrop -->
	<div
		class="surface-grain absolute bottom-[22px] left-[22px] top-[152px] z-0 hidden w-[calc(47%-22px)] opacity-[0.18] lg:block"
		aria-hidden="true"
	></div>

	<!-- Desktop architectural chamber divider lines -->
	<div
		class="pointer-events-none absolute left-[22px] right-[22px] top-[152px] z-20 hidden h-px bg-[#c8c8c8]/24 lg:block"
		aria-hidden="true"
	></div>
	<div
		class="pointer-events-none absolute bottom-[22px] left-[47%] top-[152px] z-20 hidden w-px bg-[#c8c8c8]/28 lg:block"
		aria-hidden="true"
	></div>

	<!-- 3D bust chamber (top on mobile/tablet, right split chamber on desktop) -->
	<div
		class="aboutme-canvas-wrap relative z-10 mx-[13px] h-[310px] border-b border-[#c8c8c8]/24 sm:h-[400px] lg:absolute lg:right-[14px] lg:top-0 lg:mx-0 lg:h-full lg:w-[52%] lg:border-b-0 lg:pt-[56px]"
	>
		<canvas
			class="aboutme-canvas relative z-10 block h-full w-full touch-pan-y {isDragging
				? 'cursor-grabbing'
				: 'cursor-grab'}"
			bind:this={canvasEl}
		></canvas>
	</div>

	<!-- Bio chamber (bottom on mobile/tablet, left split chamber on desktop) -->
	<div
		class="aboutme-bio relative z-10 px-6 pt-7 sm:px-12 sm:pt-9 lg:absolute lg:left-[5.5%] lg:top-[55%] lg:w-[37.5%] lg:-translate-y-1/2 lg:p-0"
	>
		<span class="reveal block font-darker-grotesque text-[14px] font-medium uppercase tracking-[0.35em] text-[#8d8d8d] sm:text-[15px]">
			about me
		</span>

		<div
			class="aboutme-bio-text mt-4 flex flex-col gap-4 sm:mt-6 sm:gap-[18px]"
			onmouseleave={() => (hoveredPara = null)}
			role="group"
			aria-label="King E biography"
		>
			{#each bio as paragraph, i (i)}
				<p
					onmouseenter={() => (hoveredPara = i)}
					class="reveal cursor-default text-pretty transition-[color,transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] {i === 0
						? 'font-serif-display text-[clamp(26px,4.5vw,38px)] font-semibold leading-[1.18] tracking-[-0.01em] text-white'
						: 'font-inter text-[clamp(14.5px,1.05vw,16.5px)] leading-[1.72]'} {hoveredPara === null
						? i === 0
							? 'text-white'
							: 'text-white/75'
						: hoveredPara === i
							? 'lg:translate-x-1 text-white'
							: i === 0
								? 'text-white/60'
								: 'text-white/42'}"
					style="--rd: {100 + i * 80}ms"
				>
					{paragraph}
				</p>
			{/each}
		</div>

		<!-- Framed architectural origin & label cells -->
		<div
			class="reveal mt-7 grid max-w-[380px] grid-cols-2 overflow-hidden rounded-[7px] border border-[#c8c8c8]/35 bg-white/[0.015] sm:mt-8"
			style="--rd: 420ms"
		>
			<div class="border-r border-[#c8c8c8]/30 px-4 py-3">
				<p class="font-inter text-[9.5px] font-semibold uppercase tracking-[0.24em] text-white/45">
					origin
				</p>
				<p class="mt-1 font-darker-grotesque text-[17px] font-medium lowercase tracking-[0.04em] text-white/95 sm:text-[18px]">
					bengaluru, india
				</p>
			</div>
			<div class="px-4 py-3">
				<p class="font-inter text-[9.5px] font-semibold uppercase tracking-[0.24em] text-white/45">
					label
				</p>
				<p class="mt-1 font-darker-grotesque text-[17px] font-medium lowercase tracking-[0.04em] text-white/95 sm:text-[18px]">
					e clan records
				</p>
			</div>
		</div>
	</div>
</section>
