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

	type LightMood = 'gallery' | 'stage' | 'studio';

	const moods: {
		id: LightMood;
		label: string;
		keyHex: number;
		keyInt: number;
		rimHex: number;
		rimInt: number;
		ambHex: number;
		ambInt: number;
		backdrop: string;
	}[] = [
		{
			id: 'gallery',
			label: 'gallery',
			keyHex: 0xffe9d2,
			keyInt: 2.5,
			rimHex: 0x9db8e8,
			rimInt: 1.15,
			ambHex: 0x2a2a2e,
			ambInt: 1.4,
			backdrop: 'rgba(255, 232, 206, 0.08)'
		},
		{
			id: 'stage',
			label: 'stage',
			keyHex: 0xffb366,
			keyInt: 2.75,
			rimHex: 0xd14b5f,
			rimInt: 1.65,
			ambHex: 0x1e161a,
			ambInt: 1.05,
			backdrop: 'rgba(215, 86, 86, 0.11)'
		},
		{
			id: 'studio',
			label: 'studio',
			keyHex: 0xf4f7ff,
			keyInt: 2.85,
			rimHex: 0xb9cbe8,
			rimInt: 1.4,
			ambHex: 0x25262c,
			ambInt: 1.25,
			backdrop: 'rgba(220, 230, 255, 0.085)'
		}
	];

	let sectionEl = $state<HTMLElement | null>(null);
	let canvasEl: HTMLCanvasElement;

	let activeMood = $state<LightMood>('gallery');
	let hoveredPara = $state<number | null>(null);
	let azimuthDeg = $state(0);
	let isDragging = $state(false);
	let hasInteracted = $state(false);
	let resetSignal = 0;

	const currentBackdrop = $derived(
		moods.find((m) => m.id === activeMood)?.backdrop ?? moods[0].backdrop
	);

	function triggerReset() {
		resetSignal += 1;
	}

	onMount(() => {
		if (!canvasEl || !sectionEl) return;

		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

		const scene = new THREE.Scene();
		const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
		camera.position.set(0, 2.22, 7.25);
		camera.lookAt(0, 1.92, 0);

		const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, alpha: true });
		renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

		// Museum lighting: key, rim, fill/ambient — smoothly lerped across lighting moods.
		const key = new THREE.DirectionalLight(moods[0].keyHex, moods[0].keyInt);
		key.position.set(2.6, 3.6, 3.2);
		scene.add(key);

		const rim = new THREE.DirectionalLight(moods[0].rimHex, moods[0].rimInt);
		rim.position.set(-3.2, 2.4, -2.6);
		scene.add(rim);

		const ambient = new THREE.AmbientLight(moods[0].ambHex, moods[0].ambInt);
		scene.add(ambient);

		const targetKeyColor = new THREE.Color(moods[0].keyHex);
		const targetRimColor = new THREE.Color(moods[0].rimHex);
		const targetAmbColor = new THREE.Color(moods[0].ambHex);

		const group = new THREE.Group();
		scene.add(group);

		// Sculptural obsidian pedestal + crisp metallic rim collar.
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

		// Bust: prefer the artist's real scan (static/models/kinge-bust.glb),
		// fall back to the placeholder head shipped with the site.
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
				// No model available — leave just the pedestal.
			});

		// Physics: inertia-driven yaw spin + gentle vertical pitch tilt + pointer spotlight steering.
		let rotationY = 0;
		let velocityY = 0;
		let pitchX = 0;
		let dragging = false;
		let lastX = 0;
		let lastY = 0;
		let pointerLightX = 2.6;
		let pointerLightY = 3.6;
		let lastResetSeen = resetSignal;
		let resetting = false;

		const onDown = (e: PointerEvent) => {
			dragging = true;
			isDragging = true;
			hasInteracted = true;
			resetting = false;
			lastX = e.clientX;
			lastY = e.clientY;
			velocityY = 0;
		};

		const onMove = (e: PointerEvent) => {
			const rect = canvasEl.getBoundingClientRect();
			if (rect.width > 0 && rect.height > 0) {
				const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2));
				const ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2));
				pointerLightX = 2.6 + nx * 1.9;
				pointerLightY = 3.6 - ny * 1.1;
			}
			if (!dragging) return;
			const dx = e.clientX - lastX;
			const dy = e.clientY - lastY;
			lastX = e.clientX;
			lastY = e.clientY;
			velocityY = dx * 0.0072;
			rotationY += velocityY;
			pitchX = Math.max(-0.22, Math.min(0.22, pitchX + dy * 0.0032));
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

			if (resetSignal !== lastResetSeen) {
				lastResetSeen = resetSignal;
				resetting = true;
				velocityY = 0;
			}

			// Smoothly interpolate lighting to the active mood.
			const mood = moods.find((m) => m.id === activeMood) ?? moods[0];
			targetKeyColor.setHex(mood.keyHex);
			targetRimColor.setHex(mood.rimHex);
			targetAmbColor.setHex(mood.ambHex);
			key.color.lerp(targetKeyColor, 0.08);
			key.intensity += (mood.keyInt - key.intensity) * 0.08;
			rim.color.lerp(targetRimColor, 0.08);
			rim.intensity += (mood.rimInt - rim.intensity) * 0.08;
			ambient.color.lerp(targetAmbColor, 0.08);
			ambient.intensity += (mood.ambInt - ambient.intensity) * 0.08;

			// Subtle gallery spotlight tracking.
			key.position.x += (pointerLightX - key.position.x) * 0.06;
			key.position.y += (pointerLightY - key.position.y) * 0.06;

			if (!dragging) {
				if (resetting) {
					// Shortest angular distance back to front-facing 0 rad.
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

			const deg = (((Math.round((rotationY * 180) / Math.PI) % 360) + 360) % 360);
			if (deg !== azimuthDeg) azimuthDeg = deg;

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

<!-- About me: museum-style 3D bust of King E (inertia spin, spotlight follow,
     lighting mood switcher) paired with the artist's editorial story. -->
<section
	bind:this={sectionEl}
	class="section-aboutme relative h-screen w-full overflow-hidden border-t border-[#b8b8b8]"
>
	<!-- Bio column -->
	<div class="aboutme-bio absolute left-[6.5%] top-[52%] z-10 w-[clamp(340px,36vw,540px)] -translate-y-1/2">
		<div class="aboutme-bio-label reveal flex items-center gap-[14px]">
			<span class="font-darker-grotesque text-[15px] font-medium uppercase tracking-[0.35em] text-[#8d8d8d]">
				about me
			</span>
			<span class="aboutme-rule h-px w-[78px] origin-left bg-white/40"></span>
		</div>

		<div
			class="aboutme-bio-text mt-[26px] flex flex-col gap-[18px]"
			onmouseleave={() => (hoveredPara = null)}
			role="group"
			aria-label="King E biography"
		>
			{#each bio as paragraph, i (i)}
				<p
					onmouseenter={() => (hoveredPara = i)}
					class="reveal cursor-default transition-[color,transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] {i === 0
						? 'font-serif-display text-[clamp(24px,2vw,31px)] font-bold leading-[1.28] tracking-[-0.01em] text-white'
						: 'font-inter text-[clamp(14.5px,1.05vw,16.5px)] leading-[1.72]'} {hoveredPara === null
						? i === 0
							? 'text-white'
							: 'text-white/75'
						: hoveredPara === i
							? 'translate-x-1 text-white'
							: i === 0
								? 'text-white/55'
								: 'text-white/38'}"
					style="--rd: {100 + i * 85}ms"
				>
					{paragraph}
				</p>
			{/each}
		</div>

		<!-- Museum placard metadata strip -->
		<div
			class="reveal mt-8 flex items-center gap-8 border-t border-white/15 pt-5"
			style="--rd: 440ms"
		>
			<div>
				<p class="font-inter text-[9.5px] font-semibold uppercase tracking-[0.24em] text-white/40">
					origin
				</p>
				<p class="mt-1 font-darker-grotesque text-[18px] font-medium lowercase tracking-[0.04em] text-white/90">
					bengaluru, india
				</p>
			</div>
			<span class="h-7 w-px bg-white/15" aria-hidden="true"></span>
			<div>
				<p class="font-inter text-[9.5px] font-semibold uppercase tracking-[0.24em] text-white/40">
					label
				</p>
				<p class="mt-1 font-darker-grotesque text-[18px] font-medium lowercase tracking-[0.04em] text-white/90">
					e clan records
				</p>
			</div>
		</div>
	</div>

	<!-- 3D bust stage -->
	<div class="aboutme-canvas-wrap absolute right-0 top-0 h-full w-[54%] pt-[56px]">
		<!-- Mood-reactive gallery alcove halo behind the sculpture -->
		<div
			class="pointer-events-none absolute left-1/2 top-[52%] h-[460px] w-[460px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[130px] transition-colors duration-700"
			style="background-color: {currentBackdrop};"
			aria-hidden="true"
		></div>

		<canvas
			class="aboutme-canvas relative z-10 block h-full w-full touch-pan-y {isDragging
				? 'cursor-grabbing'
				: 'cursor-grab'}"
			bind:this={canvasEl}
		></canvas>

		<!-- Bottom tactile studio bar: lighting mood switcher + azimuth readout + hint -->
		<div
			class="reveal-fade absolute bottom-[30px] left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 rounded-[9px] border border-white/15 bg-[#0f0f10]/80 px-3.5 py-2 backdrop-blur-md"
			style="--rd: 320ms;"
		>
			<div class="flex items-center gap-1" role="radiogroup" aria-label="Sculpture lighting mood">
				{#each moods as m (m.id)}
					<button
						type="button"
						role="radio"
						aria-checked={activeMood === m.id}
						onclick={() => (activeMood = m.id)}
						class="rounded-[5px] px-2.5 py-1 font-darker-grotesque text-[13px] font-medium lowercase tracking-[0.08em] transition-all duration-250 active:scale-[0.96] {activeMood === m.id
							? 'bg-white text-[#111111]'
							: 'text-white/55 hover:bg-white/[0.06] hover:text-white'}"
					>
						{m.label}
					</button>
				{/each}
			</div>

			<span class="h-4 w-px bg-white/15" aria-hidden="true"></span>

			<span class="font-inter text-[10px] font-medium tabular-nums tracking-[0.18em] text-white/45">
				{String(azimuthDeg).padStart(3, '0')}°
			</span>

			{#if hasInteracted}
				<button
					type="button"
					onclick={triggerReset}
					class="rounded-[5px] border border-white/20 px-2 py-0.5 font-darker-grotesque text-[12px] lowercase tracking-[0.08em] text-white/70 transition-colors hover:border-white/60 hover:text-white active:scale-95"
				>
					center
				</button>
			{:else}
				<span class="font-darker-grotesque text-[12px] lowercase tracking-[0.22em] text-[#707070]">
					drag to spin
				</span>
			{/if}
		</div>
	</div>
</section>

<style>
	.aboutme-rule {
		transform: scaleX(0);
		transition: transform 0.75s cubic-bezier(0.22, 1, 0.36, 1) 140ms;
	}

	:global(.in-view) .aboutme-rule {
		transform: scaleX(1);
	}

	@media (prefers-reduced-motion: reduce) {
		.aboutme-rule {
			transform: scaleX(1);
			transition: none;
		}
	}
</style>
