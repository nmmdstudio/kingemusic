<script lang="ts">
	import { base } from '$app/paths';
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
		// Bust: static/models/kinge-bust.glb is the live slot — overwrite that
		// file with the artist's real scan when available (it currently ships
		// as a copy of placeholder-bust.glb; the fallback stays as a safety net).
		const loader = new GLTFLoader();
		loader
			.loadAsync(`${base}/original/models/kinge-bust.glb`)
			.catch(() => loader.loadAsync(`${base}/original/models/placeholder-bust.glb`))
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
			// Bring camera closer on mobile/tablet so the 3D bust renders ~1.5x larger & heroic.
			if (window.innerWidth < 640) {
				camera.position.set(0, 2.08, 5.1);
				camera.lookAt(0, 1.9, 0);
			} else if (window.innerWidth < 1024) {
				camera.position.set(0, 2.15, 5.9);
				camera.lookAt(0, 1.9, 0);
			} else {
				camera.position.set(0, 2.22, 7.25);
				camera.lookAt(0, 1.92, 0);
			}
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

<!-- About me: strictly centered within the post-navbar viewport (pt-[var(--nav-h)]).
     Side-by-side split chamber on desktop; stacked bust-over-bio on mobile & tablet. -->
<section
	bind:this={sectionEl}
	data-component="AboutMe"
	class="section-aboutme relative flex h-[100svh] w-full flex-col overflow-hidden border-t border-[#b8b8b8] pb-[max(0.875rem,env(safe-area-inset-bottom))] pt-[var(--nav-h)] lg:pb-[1.375rem]"
>
	<!-- Post-navbar dual-chamber architectural frame -->
	<div
		class="aboutme-frame relative mx-[0.8125rem] flex min-h-0 flex-1 flex-col border-t border-[#c8c8c8]/24 lg:mx-[1.375rem] lg:grid lg:grid-cols-[47%_53%]"
	>
		<!-- 3D bust chamber (top on mobile/tablet, right on desktop) -->
		<div
			data-horizontal-scroll
			class="aboutme-canvas-wrap relative order-1 z-10 h-[44%] shrink-0 border-b border-[#c8c8c8]/24 sm:h-[46%] lg:order-2 lg:h-full lg:border-b-0"
		>
			<canvas
				class="aboutme-canvas relative z-10 block h-full w-full touch-pan-y {isDragging
					? 'cursor-grabbing'
					: 'cursor-grab'}"
				bind:this={canvasEl}
			></canvas>
		</div>

		<!-- Bio chamber (bottom on mobile/tablet, left on desktop) -->
		<div
			class="aboutme-bio relative order-2 z-10 flex min-h-0 flex-1 flex-col justify-center px-5 py-3 sm:px-10 sm:py-5 lg:order-1 lg:h-full lg:border-r lg:border-[#c8c8c8]/28 lg:px-[10%] lg:py-0"
		>
			<!-- Subtle gallery wall grain on desktop bio chamber backdrop -->
			<div
				class="aboutme-grain-overlay surface-grain absolute inset-0 z-0 hidden opacity-[0.18] lg:block"
				aria-hidden="true"
			></div>

			<div class="aboutme-bio-content relative z-10">
				<span class="aboutme-eyebrow reveal block font-darker-grotesque text-[0.75rem] font-medium uppercase tracking-[0.34em] text-[#8d8d8d] sm:text-[0.875rem] lg:text-[0.9375rem]">
					about me
				</span>

				<div
					class="aboutme-bio-text mt-2 flex flex-col gap-2 sm:mt-3 sm:gap-3 lg:mt-6 lg:gap-[1.125rem]"
					onmouseleave={() => (hoveredPara = null)}
					role="group"
					aria-label="King E biography"
				>
					{#each bio as paragraph, i (i)}
						<p
							onmouseenter={() => (hoveredPara = i)}
							class="aboutme-bio-paragraph reveal cursor-default text-pretty transition-[color,transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] {i === 0
								? 'font-serif-display text-[1.25rem] font-semibold leading-[1.15] tracking-[-0.01em] text-white sm:text-[1.625rem] lg:text-[clamp(1.75rem,2.3vw,2.25rem)] lg:leading-[1.18]'
								: 'font-inter text-[0.71875rem] leading-[1.5] sm:text-[0.84375rem] sm:leading-[1.6] lg:text-[clamp(0.90625rem,1.05vw,1.03125rem)] lg:leading-[1.72]'} {hoveredPara === null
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
					class="aboutme-meta-grid reveal mt-3 grid max-w-[21.25rem] grid-cols-2 overflow-hidden rounded-[0.4375rem] border border-[#c8c8c8]/35 bg-white/[0.015] sm:mt-5 sm:max-w-[23.75rem] lg:mt-8"
					style="--rd: 420ms"
				>
					<div class="aboutme-meta-origin border-r border-[#c8c8c8]/30 px-3 py-2 sm:px-4 sm:py-3">
						<p class="font-inter text-[0.53125rem] font-semibold uppercase tracking-[0.22em] text-white/45 sm:text-[0.59375rem]">
							origin
						</p>
						<p class="mt-0.5 font-darker-grotesque text-[0.875rem] font-medium lowercase tracking-[0.04em] text-white/95 sm:mt-1 sm:text-[1.125rem]">
							bengaluru, india
						</p>
					</div>
					<div class="aboutme-meta-label px-3 py-2 sm:px-4 sm:py-3">
						<p class="font-inter text-[0.53125rem] font-semibold uppercase tracking-[0.22em] text-white/45 sm:text-[0.59375rem]">
							label
						</p>
						<p class="mt-0.5 font-darker-grotesque text-[0.875rem] font-medium lowercase tracking-[0.04em] text-white/95 sm:mt-1 sm:text-[1.125rem]">
							e clan records
						</p>
					</div>
				</div>
			</div>
		</div>
	</div>
</section>
