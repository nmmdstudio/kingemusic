<script lang="ts">
	import { onMount } from 'svelte';
	import {
		RAP_PRESETS,
		triggerRapHover,
		triggerRapTap,
		type RapSoundPresetId
	} from '$lib/audio/rapStringEngines';

	let {
		preset = 'dark-trap',
		soundEnabled = $bindable(false),
		userMuted = $bindable(false)
	}: {
		preset?: RapSoundPresetId;
		soundEnabled?: boolean;
		userMuted?: boolean;
	} = $props();

	const meta = $derived(RAP_PRESETS[preset]);

	interface AcousticString {
		baseY: number;
		disp: number;
		vel: number;
		pluckX: number;
		energy: number;
		chordGlow: number;
		harmonicMode: number;
	}

	let sectionEl = $state<HTMLElement | null>(null);
	let stageEl = $state<HTMLDivElement | null>(null);
	let canvasEl = $state<HTMLCanvasElement | null>(null);

	let portraitHovered = $state(false);
	let ctaHovered = $state(false);
	let ctaOffsetX = $state(0);
	let ctaOffsetY = $state(0);
	let parallaxX = $state(0);
	let parallaxY = $state(0);
	let glowBoost = $state(0);
	let activeNoteReadout = $state('');

	let reducedMotion = $state(false);
	let isFinePointer = $state(false);
	let noteResetTimer: ReturnType<typeof setTimeout> | null = null;

	function flashNote(label: string) {
		activeNoteReadout = label;
		if (noteResetTimer) clearTimeout(noteResetTimer);
		noteResetTimer = setTimeout(() => {
			activeNoteReadout = '';
		}, 1200);
	}

	function toggleSound() {
		soundEnabled = !soundEnabled;
		userMuted = !soundEnabled;
		if (soundEnabled) {
			const label = triggerRapTap(preset, 0.5, 0.5);
			flashNote(label);
		}
	}

	onMount(() => {
		reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		isFinePointer = window.matchMedia('(pointer: fine)').matches;

		const canvas = canvasEl;
		const stage = stageEl;
		const section = sectionEl;
		if (!canvas || !stage || !section) return;
		const ctx = canvas.getContext('2d');
		if (!ctx) return;

		let width = 0;
		let height = 0;
		let dpr = 1;
		let inView = false;
		let strings: AcousticString[] = [];

		let prevPointerX = -9999;
		let prevPointerY = -9999;
		let pointerX = -9999;
		let pointerY = -9999;
		let pointerActive = false;
		let targetPx = 0;
		let targetPy = 0;
		let time = 0;
		let lastTime = performance.now();
		let lastAudioTick = 0;
		let lastXZone = -1;

		const initStrings = () => {
			const count = width < 640 ? 68 : 92;
			const padY = 6;
			const spanY = Math.max(1, height - padY * 2);
			strings = Array.from({ length: count }, (_, i) => ({
				baseY: padY + (i / (count - 1)) * spanY,
				disp: 0,
				vel: 0,
				pluckX: width * 0.5,
				energy: 0,
				chordGlow: 0,
				harmonicMode: 1
			}));
		};

		const resize = () => {
			const rect = stage.getBoundingClientRect();
			width = Math.max(1, rect.width);
			height = Math.max(1, rect.height);
			dpr = Math.min(window.devicePixelRatio || 1, 2);
			canvas.width = Math.round(width * dpr);
			canvas.height = Math.round(height * dpr);
			initStrings();
			drawFrame(0);
		};

		const strumStrings = (x: number, y: number, prevY: number, prevX: number) => {
			if (reducedMotion || strings.length === 0) return;
			const minY = Math.min(y, prevY);
			const maxY = Math.max(y, prevY);
			const dir = y >= prevY ? 1 : -1;
			const speed = Math.min(28, Math.max(8, Math.abs(y - prevY) * 1.35));
			const xNorm = Math.max(0, Math.min(1, x / Math.max(1, width)));
			const xZone = xNorm < 0.33 ? 0 : xNorm < 0.67 ? 1 : 2;
			const movedHorizontallyAcrossZone = xZone !== lastXZone && Math.abs(x - prevX) > 6;
			const now = performance.now();

			let triggered = false;
			for (let i = 0; i < strings.length; i++) {
				const st = strings[i];
				if (st.baseY >= minY - 4 && st.baseY <= maxY + 4) {
					st.vel += dir * speed * 15;
					st.pluckX = x;
					st.energy = 1;
					st.harmonicMode = 1;

					// Sympathetic musical 5th companion string
					const fifthUp = i - 14;
					if (fifthUp >= 0) {
						strings[fifthUp].vel -= dir * speed * 4.2;
						strings[fifthUp].pluckX = x;
						strings[fifthUp].energy = Math.max(strings[fifthUp].energy, 0.42);
						strings[fifthUp].chordGlow = Math.max(strings[fifthUp].chordGlow, 0.55);
						strings[fifthUp].harmonicMode = 2;
					}

					if (!triggered && now - lastAudioTick > 68) {
						triggered = true;
						lastAudioTick = now;
						const yNorm = i / Math.max(1, strings.length - 1);
						if (soundEnabled) {
							const label = triggerRapHover(preset, yNorm, xNorm);
							flashNote(label);
						}
					}
				}
			}

			// Also trigger an alternate zone note when sweeping horizontally along the same string!
			if (!triggered && movedHorizontallyAcrossZone && now - lastAudioTick > 95) {
				lastAudioTick = now;
				const nearestIdx = Math.max(
					0,
					Math.min(
						strings.length - 1,
						Math.round(((y - 6) / Math.max(1, height - 12)) * (strings.length - 1))
					)
				);
				strings[nearestIdx].vel += (x >= prevX ? 1 : -1) * 140;
				strings[nearestIdx].pluckX = x;
				strings[nearestIdx].energy = 0.9;
				if (soundEnabled) {
					const label = triggerRapHover(preset, nearestIdx / Math.max(1, strings.length - 1), xNorm);
					flashNote(label);
				}
			}
			lastXZone = xZone;
		};

		const strikeChord = (centerIdx: number, strikeX: number) => {
			if (reducedMotion || strings.length === 0) return;
			const intervals = [0, 8, 14, 22, -8, -14, 28, -22];
			for (const offset of intervals) {
				const idx = centerIdx + offset;
				if (idx >= 0 && idx < strings.length) {
					const falloff = Math.max(0.48, 1 - Math.abs(offset) * 0.02);
					const dir = offset >= 0 ? -1 : 1;
					strings[idx].vel += dir * 295 * falloff;
					strings[idx].pluckX = strikeX;
					strings[idx].energy = Math.min(1, 0.98 * falloff);
					strings[idx].chordGlow = Math.min(1, falloff);
					strings[idx].harmonicMode = Math.abs(offset) === 14 || Math.abs(offset) === 28 ? 2 : 1;
				}
			}
			// Tapping directly on the strings is an explicit user gesture:
			// automatically enable sound unless the user manually muted it.
			if (!soundEnabled && !userMuted) {
				soundEnabled = true;
			}
			if (soundEnabled) {
				const yNorm = centerIdx / Math.max(1, strings.length - 1);
				const xNorm = Math.max(0, Math.min(1, strikeX / Math.max(1, width)));
				const label = triggerRapTap(preset, yNorm, xNorm);
				flashNote(label);
			}
		};

		const [ar, ag, ab] = meta.accentRgb.split(',').map((n) => Number(n.trim()));
		const [cr, cg, cb] = meta.chordRgb.split(',').map((n) => Number(n.trim()));

		const drawFrame = (dt: number) => {
			if (!ctx || width <= 0 || height <= 0) return;

			if (!reducedMotion && dt > 0) {
				time += dt;
				parallaxX += (targetPx - parallaxX) * Math.min(1, dt * 6);
				parallaxY += (targetPy - parallaxY) * Math.min(1, dt * 6);
			}

			ctx.save();
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			ctx.clearRect(0, 0, width, height);

			const cx = width * 0.5 + parallaxX * 8;
			const cy = height * 0.5 + parallaxY * 6;
			const portraitR = width < 640 ? Math.min(width * 0.31, 128) : Math.min(height * 0.31, 178);
			const apertureR = portraitR + (portraitHovered ? 44 : 32);

			const padX = width < 640 ? 16 : 36;
			const samples = width < 640 ? 56 : 80;
			const usableW = Math.max(1, width - padX * 2);
			const stepX = usableW / samples;

			let totalEnergy = 0;

			for (let sIdx = 0; sIdx < strings.length; sIdx++) {
				const st = strings[sIdx];

				if (!reducedMotion && dt > 0) {
					const k = st.chordGlow > 0.15 ? 155 : 192;
					const damping = st.chordGlow > 0.15 ? 2.85 : 4.8;
					const acc = -k * st.disp - damping * st.vel;
					st.vel += acc * dt;
					st.disp += st.vel * dt;
					st.energy = Math.max(0, st.energy - dt * (st.chordGlow > 0.15 ? 0.62 : 1.25));
					st.chordGlow = Math.max(0, st.chordGlow - dt * 0.52);
				}

				const dyCenter = st.baseY - cy;
				const absDy = Math.abs(dyCenter);
				const signY = dyCenter >= 0 ? 1 : -1;

				totalEnergy += st.energy;

				const nearAperture = Math.exp(-Math.pow((absDy - apertureR * 0.72) / (apertureR * 0.65), 2));
				const baseAlpha = 0.07 + nearAperture * 0.16 + st.energy * 0.52;
				const clampedAlpha = Math.min(0.9, baseAlpha);

				ctx.beginPath();
				for (let j = 0; j <= samples; j++) {
					const x = padX + j * stepX;
					const normX = j / samples;
					const dxC = x - cx;

					const horizEnv = Math.exp(-Math.pow(dxC / (apertureR * 1.12), 2));
					const targetGap = Math.max(0, apertureR - absDy);
					let partOffset = signY * targetGap * horizEnv * 1.12;
					if (absDy < 4) {
						partOffset = (sIdx % 2 === 0 ? -1 : 1) * apertureR * horizEnv * 1.04;
					}

					const pinEnv = Math.pow(Math.sin(normX * Math.PI), 0.38);
					const pluckEnv = Math.exp(
						-Math.pow((x - st.pluckX) / (width * (st.chordGlow > 0.15 ? 0.34 : 0.22)), 2)
					);
					const overtone =
						st.chordGlow > 0.08
							? Math.sin(normX * Math.PI * st.harmonicMode * 2 + time * 5.0 + sIdx * 0.22) *
								st.chordGlow *
								0.38
							: 0;
					const bowPull =
						pointerActive && !reducedMotion
							? Math.exp(-Math.pow((st.baseY - pointerY) / 48, 2)) *
								Math.exp(-Math.pow((x - pointerX) / 145, 2)) *
								Math.sin(time * 8.5 + sIdx * 0.3) *
								3.2
							: 0;
					const breath = reducedMotion
						? 0
						: Math.sin(time * 0.92 + sIdx * 0.16) * 1.35 * Math.sin(normX * Math.PI * 2);

					const musicOffset = st.disp * (pluckEnv + overtone) + bowPull + breath;
					const y = st.baseY + (partOffset + musicOffset) * pinEnv;

					if (j === 0) ctx.moveTo(x, y);
					else ctx.lineTo(x, y);
				}

				if (st.energy > 0.08) {
					const mix = st.chordGlow;
					const sr = Math.round(ar + (cr - ar) * mix);
					const sg = Math.round(ag + (cg - ag) * mix);
					const sb = Math.round(ab + (cb - ab) * mix);
					ctx.strokeStyle = `rgba(${sr}, ${sg}, ${sb}, ${clampedAlpha.toFixed(3)})`;
					ctx.lineWidth = 0.65 + st.energy * 0.8;
				} else {
					ctx.strokeStyle = `rgba(255, 255, 255, ${clampedAlpha.toFixed(3)})`;
					ctx.lineWidth = nearAperture > 0.45 ? 0.72 : 0.5;
				}
				ctx.stroke();

				// Luminous overtone beads riding chord-struck strings
				if (st.chordGlow > 0.26 && st.energy > 0.24) {
					const beadNorm = 0.5 + Math.sin(time * 2.5 + sIdx * 0.55) * 0.36;
					const bx = padX + beadNorm * usableW;
					const bdx = bx - cx;
					const bEnv = Math.exp(-Math.pow(bdx / (apertureR * 1.12), 2));
					const bGap = Math.max(0, apertureR - absDy);
					const by = st.baseY + signY * bGap * bEnv * 1.12;
					ctx.fillStyle = `rgba(${meta.chordRgb}, ${(st.chordGlow * 0.88).toFixed(2)})`;
					ctx.beginPath();
					ctx.arc(bx, by, 2.1, 0, Math.PI * 2);
					ctx.fill();
				}

				ctx.fillStyle =
					st.energy > 0.12
						? `rgba(${meta.accentRgb}, ${(0.28 + st.energy * 0.52).toFixed(2)})`
						: 'rgba(255, 255, 255, 0.17)';
				ctx.fillRect(padX - 1.5, st.baseY - 0.5, 3, 1);
				ctx.fillRect(width - padX - 1.5, st.baseY - 0.5, 3, 1);
			}

			glowBoost = Math.min(1, totalEnergy / Math.max(1, strings.length * 0.28));
			ctx.restore();
		};

		const ro = new ResizeObserver(resize);
		ro.observe(stage);
		resize();

		const io = new IntersectionObserver(
			(entries) => {
				inView = entries[0]?.isIntersecting ?? false;
			},
			{ threshold: 0.04 }
		);
		io.observe(section);

		const onPointerMove = (e: PointerEvent) => {
			const rect = stage.getBoundingClientRect();
			const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
			const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
			targetPx = nx;
			targetPy = ny;

			const lx = e.clientX - rect.left;
			const ly = e.clientY - rect.top;
			if (pointerActive && ly >= 0 && ly <= rect.height) {
				strumStrings(lx, ly, prevPointerY, prevPointerX);
			}
			prevPointerX = lx;
			prevPointerY = ly;
			pointerX = lx;
			pointerY = ly;
			pointerActive = true;
		};

		const onPointerDown = (e: PointerEvent) => {
			const rect = stage.getBoundingClientRect();
			const lx = e.clientX - rect.left;
			const ly = e.clientY - rect.top;
			if (ly < 0 || ly > rect.height) return;
			const idx = Math.max(
				0,
				Math.min(
					strings.length - 1,
					Math.round(((ly - 6) / Math.max(1, height - 12)) * (strings.length - 1))
				)
			);
			strikeChord(idx, lx);
		};

		const onPointerLeave = () => {
			pointerActive = false;
			lastXZone = -1;
			targetPx = 0;
			targetPy = 0;
		};

		section.addEventListener('pointermove', onPointerMove);
		stage.addEventListener('pointerdown', onPointerDown);
		section.addEventListener('pointerleave', onPointerLeave);

		let raf = 0;
		const tick = (now: number) => {
			const dt = Math.min(0.04, Math.max(0.001, (now - lastTime) / 1000));
			lastTime = now;
			if (inView && !document.hidden) {
				drawFrame(dt);
			}
			raf = requestAnimationFrame(tick);
		};
		raf = requestAnimationFrame(tick);

		return () => {
			cancelAnimationFrame(raf);
			if (noteResetTimer) clearTimeout(noteResetTimer);
			ro.disconnect();
			io.disconnect();
			section.removeEventListener('pointermove', onPointerMove);
			stage.removeEventListener('pointerdown', onPointerDown);
			section.removeEventListener('pointerleave', onPointerLeave);
		};
	});

	function onCtaMove(e: PointerEvent) {
		if (reducedMotion || !isFinePointer) return;
		const el = e.currentTarget as HTMLElement;
		const rect = el.getBoundingClientRect();
		const dx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
		const dy = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
		ctaOffsetX = dx * 0.4375;
		ctaOffsetY = dy * 0.25;
	}

	function onCtaLeave() {
		ctaHovered = false;
		ctaOffsetX = 0;
		ctaOffsetY = 0;
	}
</script>

<!-- Rap Audio Concept Hero ({meta.indexLabel}: {meta.title}) -->
<section
	bind:this={sectionEl}
	data-component="HeroRapStrings"
	data-preset={preset}
	aria-label="Rap Sound Concept {meta.indexLabel}: {meta.title}"
	class="section-hero section-hero-rap relative flex h-[100svh] w-full flex-col overflow-hidden border-t border-white/10 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-[var(--nav-h)] md:pb-[0.875rem]"
>
	<!-- Scoped darkroom grain -->
	<div class="hero-rap-grain-overlay surface-grain absolute inset-0 z-0 opacity-[0.16]" aria-hidden="true"></div>

	<!-- Sub-genre atmospheric background glow -->
	<div
		class="hero-rap-ambient-glow-layer pointer-events-none absolute inset-x-0 bottom-0 top-[var(--nav-h)] z-0 overflow-hidden"
		aria-hidden="true"
	>
		<div
			class="hero-rap-ambient-glow-orb absolute left-1/2 top-[46%] h-[min(92vw,47.5rem)] w-[min(96vw,58.75rem)] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[5.9375rem] transition-opacity duration-500 md:blur-[7.8125rem]"
			style="background: radial-gradient(ellipse at 44% 46%, {meta.glowPrimary} 0%, {meta.glowSecondary} 48%, rgba(15, 15, 16, 0) 76%); opacity: {(0.76 + glowBoost * 0.24).toFixed(2)}; margin-left: {(-parallaxX * 1.5).toFixed(4)}rem; margin-top: {(-parallaxY * 1.125).toFixed(4)}rem;"
		></div>
	</div>

	<!-- Top-right shared sound toggle + rap sound concept tag -->
	<div
		class="hero-rap-controls absolute right-[1.125rem] top-[calc(var(--nav-h)+0.375rem)] z-[110] flex items-center gap-2 md:right-[2rem] md:top-[calc(var(--nav-h)-2.125rem)]"
	>
		<button
			type="button"
			onclick={toggleSound}
			aria-pressed={soundEnabled}
			class="hero-rap-sound-toggle inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-inter text-[0.59375rem] font-medium uppercase tracking-[0.2em] backdrop-blur-sm transition-all duration-250 active:scale-95 {soundEnabled
				? 'border-white/60 bg-white text-[#111111]'
				: 'border-white/15 bg-[#0f0f10]/80 text-white/65 hover:border-white/35 hover:text-white'}"
		>
			<svg
				class="h-2.5 w-2.5"
				viewBox="0 0 12 12"
				fill="none"
				stroke="currentColor"
				stroke-width="1.3"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"
			>
				<path d="M2 4.5h2l2.5-2v7L4 7.5H2v-3Z" />
				{#if soundEnabled}
					<path d="M8.5 3.8a3.2 3.2 0 0 1 0 4.4M10 2.4a5.2 5.2 0 0 1 0 7.2" />
				{:else}
					<path d="M8.5 4.2 11 7.8M11 4.2 8.5 7.8" />
				{/if}
			</svg>
			<span>{soundEnabled ? 'sound on' : 'sound'}</span>
		</button>

		<div
			class="hero-rap-concept-badge pointer-events-none flex items-center gap-2 rounded-full border border-white/15 bg-[#0f0f10]/85 px-3 py-1 backdrop-blur-sm"
		>
			<span class="h-1.5 w-1.5 rounded-full" style="background-color: rgb({meta.accentRgb});"></span>
			<span class="font-inter text-[0.59375rem] font-medium uppercase tracking-[0.2em] text-white/80">
				{meta.indexLabel} · {meta.title}
			</span>
		</div>
	</div>

	<!-- Spacer 1: navbar bottom → string stage -->
	<div class="hero-rap-spacer-top min-h-[0.5rem] flex-1" aria-hidden="true"></div>

	<!-- 92-String Interactive Rap Synth Stage -->
	<div
		bind:this={stageEl}
		class="hero-rap-string-stage relative flex h-[min(70svh,37.5rem)] w-full min-w-0 shrink-0 cursor-crosshair items-center justify-center overflow-hidden select-none md:h-[clamp(31.25rem,74svh,46.875rem)] md:max-h-[calc(100svh-var(--nav-h)-5.75rem)]"
	>
		<!-- Focused studio portrait halo -->
		<div
			class="hero-rap-portrait-halo pointer-events-none absolute left-1/2 top-1/2 z-0 h-[min(78vw,30rem)] w-[min(78vw,30rem)] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[2.75rem]"
			style="background: radial-gradient(circle, {meta.glowPrimary} 0%, {meta.glowSecondary} 50%, rgba(0, 0, 0, 0) 74%); margin-left: {(-parallaxX * 1.125).toFixed(4)}rem; margin-top: {(-parallaxY * 0.875).toFixed(4)}rem;"
			aria-hidden="true"
		></div>

		<!-- Split monumental typography + live musical voice readout -->
		<div
			class="hero-rap-editorial-wordmark pointer-events-none absolute inset-x-[1.5rem] inset-y-[0.75rem] z-[1] flex flex-col justify-between sm:inset-x-[2.75rem] md:inset-x-[4rem]"
			aria-hidden="true"
		>
			<div class="hero-rap-editorial-top-row flex items-start justify-between">
				<span
					class="hero-rap-wordmark-king font-bricolage text-[clamp(3.5rem,13.5vw,12.25rem)] font-extrabold uppercase leading-[0.82] tracking-[-0.03em] text-white/[0.11]"
					style="transform: translate3d({(-parallaxX * 0.75).toFixed(4)}rem, {(-parallaxY * 0.5).toFixed(4)}rem, 0);"
				>
					KING
				</span>
				<div class="hero-rap-note-panel mt-3 hidden flex-col items-end gap-1 text-right md:flex">
					<span
						class="font-inter text-[0.625rem] font-medium tabular-nums uppercase tracking-[0.24em] transition-colors duration-200"
						style="color: {activeNoteReadout ? `rgb(${meta.accentRgb})` : 'rgba(255, 255, 255, 0.45)'};"
					>
						{activeNoteReadout || meta.vibeTag}
					</span>
					<span class="font-inter text-[0.5625rem] uppercase tracking-[0.2em] text-white/30">
						HOVER: {meta.hoverHint} · TAP: {meta.tapHint}
					</span>
				</div>
			</div>
			<div class="hero-rap-editorial-bottom-row flex items-end justify-between">
				<span class="hero-rap-label-credit mb-3 hidden font-serif-display text-[0.9375rem] italic tracking-[0.14em] text-white/45 md:inline-block">
					E Clan Records
				</span>
				<span
					class="hero-rap-wordmark-e ml-auto font-bricolage text-[clamp(3.5rem,13.5vw,12.25rem)] font-extrabold uppercase leading-[0.82] tracking-[-0.03em] text-white/[0.11]"
					style="transform: translate3d({(parallaxX * 0.75).toFixed(4)}rem, {(parallaxY * 0.5).toFixed(4)}rem, 0);"
				>
					E
				</span>
			</div>
		</div>

		<!-- Live 60fps acoustic strings -->
		<canvas
			bind:this={canvasEl}
			class="hero-rap-strings-canvas pointer-events-none relative z-[3] h-full w-full"
			aria-hidden="true"
		></canvas>

		<!-- Floating Circular Portrait inside precision aperture reticle -->
		<div
			role="presentation"
			onmouseenter={() => {
				if (isFinePointer) portraitHovered = true;
			}}
			onmouseleave={() => (portraitHovered = false)}
			class="hero-rap-portrait-wrap reveal-fade absolute left-1/2 top-1/2 z-10 h-[min(56vw,14.75rem)] w-[min(56vw,14.75rem)] -translate-x-1/2 -translate-y-1/2 rounded-full sm:h-[16.75rem] sm:w-[16.75rem] md:h-[min(48svh,21.25rem)] md:w-[min(48svh,21.25rem)]"
			style="--rd: 180ms; margin-left: {(parallaxX * 0.5).toFixed(4)}rem; margin-top: {(parallaxY * 0.375).toFixed(4)}rem;"
		>
			<svg
				class="hero-rap-aperture-reticle pointer-events-none absolute -inset-[1.125rem] h-[calc(100%+2.25rem)] w-[calc(100%+2.25rem)] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] {portraitHovered
					? 'scale-[1.03] rotate-[12deg]'
					: 'scale-100 rotate-0'}"
				viewBox="0 0 360 360"
				fill="none"
				aria-hidden="true"
			>
				<circle cx="180" cy="180" r="168" stroke="rgba({meta.accentRgb}, 0.28)" stroke-width="1" stroke-dasharray="3 6" />
				<line x1="180" y1="2" x2="180" y2="18" stroke="rgba({meta.accentRgb}, 0.72)" stroke-width="1.2" />
				<line x1="180" y1="342" x2="180" y2="358" stroke="rgba({meta.accentRgb}, 0.72)" stroke-width="1.2" />
				<line x1="2" y1="180" x2="18" y2="180" stroke="rgba({meta.accentRgb}, 0.72)" stroke-width="1.2" />
				<line x1="342" y1="180" x2="358" y2="180" stroke="rgba({meta.accentRgb}, 0.72)" stroke-width="1.2" />
			</svg>

			<img
				class="hero-rap-portrait h-full w-full rounded-full object-cover shadow-[0_2.25rem_5rem_-1.5rem_rgba(0,0,0,0.92)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] {portraitHovered
					? 'scale-[1.028]'
					: 'scale-100'}"
				src="/images/heroimagekinge.png"
				alt="King E portrait"
				draggable="false"
			/>
		</div>
	</div>

	<!-- Spacer 2: string stage → CTA -->
	<div class="hero-rap-spacer-middle min-h-[0.5rem] flex-1" aria-hidden="true"></div>

	<!-- Equidistant magnetic CTA pill -->
	<div class="hero-rap-cta-wrap reveal-fade relative z-10 flex shrink-0 justify-center" style="--rd: 280ms">
		<a
			href="#discography"
			onmouseenter={() => {
				if (isFinePointer) ctaHovered = true;
			}}
			onpointermove={onCtaMove}
			onpointerleave={onCtaLeave}
			class="hero-rap-cta-button group flex h-[3.375rem] w-[min(16.625rem,76vw)] items-center justify-center gap-3 rounded-full bg-[#e8e8e8] font-darker-grotesque text-[1.25rem] font-medium lowercase tracking-[0.02em] text-[#141414] shadow-[0_0_0_0.25rem_#ececec,0_1.25rem_3rem_-1rem_rgba(0,0,0,0.75)] transition-[transform,background-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white hover:shadow-[0_0_0_0.3125rem_#ffffff,0_1.5rem_3.5rem_-0.875rem_rgba(255,255,255,0.2)] active:scale-[0.97] md:h-[3.75rem] md:w-[18.125rem] md:text-[1.375rem]"
			style="transform: translate3d({ctaOffsetX.toFixed(4)}rem, {ctaOffsetY.toFixed(4)}rem, 0) scale({ctaHovered ? 1.03 : 1});"
		>
			<span>discover my work</span>
			<svg
				class="hero-rap-cta-arrow h-4 w-4 transition-transform duration-300 group-hover:translate-y-[0.1875rem]"
				viewBox="0 0 16 16"
				fill="none"
				stroke="currentColor"
				stroke-width="1.6"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"
			>
				<path d="M8 3v10M4 9.5 8 13.5 12 9.5" />
			</svg>
		</a>
	</div>

	<!-- Spacer 3: CTA → bottom frame -->
	<div class="hero-rap-spacer-bottom min-h-[0.5rem] flex-1" aria-hidden="true"></div>
</section>
