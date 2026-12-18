export type RapSoundPresetId =
	| 'dark-trap'
	| 'uk-drill'
	| 'g-funk'
	| 'boom-bap'
	| 'desi-trap'
	| 'memphis-phonk'
	| 'rage-synth'
	| 'orchestral-trap'
	| 'mike-dean'
	| 'jazz-rap';

export interface RapPresetMeta {
	id: RapSoundPresetId;
	indexLabel: string;
	title: string;
	vibeTag: string;
	hoverHint: string;
	tapHint: string;
	glowPrimary: string;
	glowSecondary: string;
	accentRgb: string;
	chordRgb: string;
}

export const RAP_PRESETS: Record<RapSoundPresetId, RapPresetMeta> = {
	'dark-trap': {
		id: 'dark-trap',
		indexLabel: '01 / 10',
		title: 'dark trap 808',
		vibeTag: 'C# Phrygian · Bells & Sub',
		hoverHint: 'Dark Bells / Sub',
		tapHint: '808 Drop + Hat Roll',
		glowPrimary: 'rgba(186, 85, 211, 0.17)',
		glowSecondary: 'rgba(108, 148, 252, 0.13)',
		accentRgb: '218, 178, 255',
		chordRgb: '252, 165, 224'
	},
	'uk-drill': {
		id: 'uk-drill',
		indexLabel: '02 / 10',
		title: 'uk drill slides',
		vibeTag: 'F# Harmonic Minor · Piano & 808 Glides',
		hoverHint: 'Drill Piano / 808 Slide',
		tapHint: 'Octave Glide + Rim',
		glowPrimary: 'rgba(96, 165, 250, 0.18)',
		glowSecondary: 'rgba(226, 232, 240, 0.11)',
		accentRgb: '176, 214, 255',
		chordRgb: '224, 240, 255'
	},
	'g-funk': {
		id: 'g-funk',
		indexLabel: '03 / 10',
		title: 'west coast g-funk',
		vibeTag: 'G Dorian · Moog Whistle & Clav',
		hoverHint: 'G-Funk Lead / Slap Bass',
		tapHint: '90s Brass + Dre Sub',
		glowPrimary: 'rgba(255, 168, 0, 0.19)',
		glowSecondary: 'rgba(250, 239, 130, 0.13)',
		accentRgb: '255, 216, 132',
		chordRgb: '255, 184, 92'
	},
	'boom-bap': {
		id: 'boom-bap',
		indexLabel: '04 / 10',
		title: 'boom-bap mpc chop',
		vibeTag: 'Eb Min9 · Dusty Vinyl Chops',
		hoverHint: '4-Zone MPC Chops',
		tapHint: 'Soul Chord + Boom Kick',
		glowPrimary: 'rgba(217, 160, 102, 0.18)',
		glowSecondary: 'rgba(148, 108, 76, 0.14)',
		accentRgb: '245, 212, 174',
		chordRgb: '255, 232, 198'
	},
	'desi-trap': {
		id: 'desi-trap',
		indexLabel: '05 / 10',
		title: 'desi sitar trap',
		vibeTag: 'D Bhairav · Sitar Meend & Tabla 808',
		hoverHint: 'Sitar Jawari / Tanpura',
		tapHint: 'Tabla 808 + Bhairav Chord',
		glowPrimary: 'rgba(251, 146, 60, 0.19)',
		glowSecondary: 'rgba(250, 204, 21, 0.13)',
		accentRgb: '255, 204, 136',
		chordRgb: '255, 166, 98'
	},
	'memphis-phonk': {
		id: 'memphis-phonk',
		indexLabel: '06 / 10',
		title: 'memphis phonk',
		vibeTag: 'E Blues · 808 Cowbell & Tape Sub',
		hoverHint: '808 Cowbell / Grit Sub',
		tapHint: 'Phonk Slam + Cowbell Riff',
		glowPrimary: 'rgba(244, 63, 94, 0.18)',
		glowSecondary: 'rgba(168, 85, 247, 0.14)',
		accentRgb: '255, 148, 172',
		chordRgb: '232, 121, 249'
	},
	'rage-synth': {
		id: 'rage-synth',
		indexLabel: '07 / 10',
		title: 'rage supersaw',
		vibeTag: 'A Minor · Hyper-Trap Lead & Clipped Sub',
		hoverHint: 'Supersaw Lead / Growl',
		tapHint: 'Stadium Saw Drop + 808',
		glowPrimary: 'rgba(239, 68, 68, 0.19)',
		glowSecondary: 'rgba(251, 113, 133, 0.12)',
		accentRgb: '255, 152, 146',
		chordRgb: '255, 196, 138'
	},
	'orchestral-trap': {
		id: 'orchestral-trap',
		indexLabel: '08 / 10',
		title: 'orchestral brass',
		vibeTag: 'D Harmonic Minor · Dark Strings & Horns',
		hoverHint: 'Trap Violin / Cello',
		tapHint: 'Horn Bwaam + Timpani',
		glowPrimary: 'rgba(250, 239, 130, 0.16)',
		glowSecondary: 'rgba(220, 38, 38, 0.13)',
		accentRgb: '250, 234, 178',
		chordRgb: '252, 165, 165'
	},
	'mike-dean': {
		id: 'mike-dean',
		indexLabel: '09 / 10',
		title: 'psychedelic moog',
		vibeTag: 'C Minor · Analog Synth & Tape Delay',
		hoverHint: 'Moog Arp / Filter Sweep',
		tapHint: 'Distorted Moog Bend',
		glowPrimary: 'rgba(129, 140, 248, 0.2)',
		glowSecondary: 'rgba(232, 121, 249, 0.13)',
		accentRgb: '188, 196, 255',
		chordRgb: '240, 171, 252'
	},
	'jazz-rap': {
		id: 'jazz-rap',
		indexLabel: '10 / 10',
		title: 'jazz-rap rhodes',
		vibeTag: 'F# Maj9 · Neo-Soul Keys & Upright',
		hoverHint: 'Rhodes Tines / Upright',
		tapHint: 'Neo-Soul Chord + Rim',
		glowPrimary: 'rgba(52, 211, 153, 0.16)',
		glowSecondary: 'rgba(250, 239, 130, 0.13)',
		accentRgb: '167, 243, 208',
		chordRgb: '254, 240, 138'
	}
};

export const RAP_PRESET_ORDER: RapSoundPresetId[] = [
	'dark-trap',
	'uk-drill',
	'g-funk',
	'boom-bap',
	'desi-trap',
	'memphis-phonk',
	'rage-synth',
	'orchestral-trap',
	'mike-dean',
	'jazz-rap'
];

// Musical helper: MIDI note number → Hz + human-readable note name
const NOTE_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
function midiToFreq(midi: number): number {
	return 440 * Math.pow(2, (midi - 69) / 12);
}
function midiToName(midi: number): string {
	const name = NOTE_NAMES[((midi % 12) + 12) % 12];
	const oct = Math.floor(midi / 12) - 1;
	return `${name}${oct}`;
}

interface MasterBus {
	ctx: AudioContext;
	dry: GainNode;
	wet: GainNode;
	noiseBuffer: AudioBuffer;
}

let sharedBus: MasterBus | null = null;

function makeSaturationCurve(amount = 24): Float32Array<ArrayBuffer> {
	const samples = 512;
	const curve = new Float32Array(new ArrayBuffer(samples * 4));
	const deg = Math.PI / 180;
	for (let i = 0; i < samples; i++) {
		const x = (i * 2) / samples - 1;
		curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
	}
	return curve;
}

function getMasterBus(): MasterBus | null {
	if (typeof window === 'undefined') return null;
	if (!sharedBus) {
		const Ctor =
			window.AudioContext ||
			(window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
		if (!Ctor) return null;
		const ctx = new Ctor();

		const compressor = ctx.createDynamicsCompressor();
		compressor.threshold.value = -14;
		compressor.knee.value = 18;
		compressor.ratio.value = 5;
		compressor.attack.value = 0.004;
		compressor.release.value = 0.16;

		const saturator = ctx.createWaveShaper();
		saturator.curve = makeSaturationCurve(16);
		saturator.oversample = '2x';

		const masterGain = ctx.createGain();
		masterGain.gain.value = 0.72;

		const dry = ctx.createGain();
		dry.gain.value = 1;

		// Dark atmospheric stereo-feel delay bus for hip-hop depth
		const wet = ctx.createGain();
		wet.gain.value = 0.34;
		const delay = ctx.createDelay(1.0);
		delay.delayTime.value = 0.245;
		const delayFilter = ctx.createBiquadFilter();
		delayFilter.type = 'lowpass';
		delayFilter.frequency.value = 2100;
		const feedback = ctx.createGain();
		feedback.gain.value = 0.32;

		wet.connect(delay);
		delay.connect(delayFilter);
		delayFilter.connect(feedback);
		feedback.connect(delay);
		delayFilter.connect(saturator);

		dry.connect(saturator);
		saturator.connect(compressor);
		compressor.connect(masterGain);
		masterGain.connect(ctx.destination);

		// Reusable white noise buffer for hi-hats, snares, rimshots, vinyl dust
		const noiseLen = Math.floor(ctx.sampleRate * 0.5);
		const noiseBuffer = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
		const data = noiseBuffer.getChannelData(0);
		for (let i = 0; i < noiseLen; i++) {
			data[i] = Math.random() * 2 - 1;
		}

		sharedBus = { ctx, dry, wet, noiseBuffer };
	}

	if (sharedBus.ctx.state === 'suspended') {
		void sharedBus.ctx.resume();
	}
	return sharedBus;
}

function connectPanned(bus: MasterBus, node: AudioNode, panVal: number, wetSend = 0.25) {
	const p = Math.max(-0.75, Math.min(0.75, panVal));
	if (typeof bus.ctx.createStereoPanner === 'function') {
		const panner = bus.ctx.createStereoPanner();
		panner.pan.value = p;
		node.connect(panner);
		panner.connect(bus.dry);
		if (wetSend > 0) {
			const send = bus.ctx.createGain();
			send.gain.value = wetSend;
			panner.connect(send);
			send.connect(bus.wet);
		}
	} else {
		node.connect(bus.dry);
	}
}

// Reusable hip-hop drum & 808 primitives
function play808Sub(
	bus: MasterBus,
	startFreq: number,
	endFreq: number,
	dur: number,
	gainPeak = 0.28,
	glideTime = 0.09,
	delayOffset = 0,
	distort = false
) {
	const t = bus.ctx.currentTime + delayOffset;
	const osc = bus.ctx.createOscillator();
	const subGain = bus.ctx.createGain();
	osc.type = distort ? 'triangle' : 'sine';
	osc.frequency.setValueAtTime(startFreq, t);
	osc.frequency.exponentialRampToValueAtTime(Math.max(28, endFreq), t + glideTime);

	subGain.gain.setValueAtTime(0.0001, t);
	subGain.gain.exponentialRampToValueAtTime(gainPeak, t + 0.012);
	subGain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

	if (distort) {
		const lp = bus.ctx.createBiquadFilter();
		lp.type = 'lowpass';
		lp.frequency.setValueAtTime(420, t);
		lp.frequency.exponentialRampToValueAtTime(140, t + dur);
		osc.connect(lp);
		lp.connect(subGain);
	} else {
		osc.connect(subGain);
	}
	subGain.connect(bus.dry);
	osc.start(t);
	osc.stop(t + dur + 0.04);
}

function playHat(bus: MasterBus, delayOffset = 0, gainPeak = 0.06, decay = 0.045, hpFreq = 7500) {
	const t = bus.ctx.currentTime + delayOffset;
	const src = bus.ctx.createBufferSource();
	src.buffer = bus.noiseBuffer;
	const hp = bus.ctx.createBiquadFilter();
	hp.type = 'highpass';
	hp.frequency.value = hpFreq;
	const g = bus.ctx.createGain();
	g.gain.setValueAtTime(gainPeak, t);
	g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
	src.connect(hp);
	hp.connect(g);
	g.connect(bus.dry);
	src.start(t);
	src.stop(t + decay + 0.02);
}

function playRimOrSnare(bus: MasterBus, delayOffset = 0, sharp = true, gainPeak = 0.14) {
	const t = bus.ctx.currentTime + delayOffset;
	// Noise crack
	const src = bus.ctx.createBufferSource();
	src.buffer = bus.noiseBuffer;
	const bp = bus.ctx.createBiquadFilter();
	bp.type = 'bandpass';
	bp.frequency.value = sharp ? 2400 : 1450;
	bp.Q.value = sharp ? 1.8 : 0.9;
	const ng = bus.ctx.createGain();
	ng.gain.setValueAtTime(gainPeak, t);
	ng.gain.exponentialRampToValueAtTime(0.0001, t + (sharp ? 0.07 : 0.15));
	src.connect(bp);
	bp.connect(ng);
	ng.connect(bus.dry);
	src.start(t);
	src.stop(t + 0.18);

	// Body woody click
	const body = bus.ctx.createOscillator();
	const bg = bus.ctx.createGain();
	body.type = 'triangle';
	body.frequency.setValueAtTime(sharp ? 420 : 210, t);
	body.frequency.exponentialRampToValueAtTime(110, t + 0.045);
	bg.gain.setValueAtTime(gainPeak * 0.75, t);
	bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
	body.connect(bg);
	bg.connect(bus.dry);
	body.start(t);
	body.stop(t + 0.08);
}

function playFilteredVoice(
	bus: MasterBus,
	freq: number,
	opts: {
		type?: 'sine' | 'triangle' | 'sawtooth' | 'square';
		detune?: number;
		dur?: number;
		gain?: number;
		attack?: number;
		cutoffStart?: number;
		cutoffEnd?: number;
		q?: number;
		pan?: number;
		wet?: number;
		delayOffset?: number;
		slideToFreq?: number;
		slideDur?: number;
	} = {}
) {
	const {
		type = 'sawtooth',
		detune = 0,
		dur = 0.45,
		gain = 0.06,
		attack = 0.008,
		cutoffStart = 2800,
		cutoffEnd = 420,
		q = 1.4,
		pan = 0,
		wet = 0.3,
		delayOffset = 0,
		slideToFreq,
		slideDur = 0.12
	} = opts;

	const t = bus.ctx.currentTime + delayOffset;
	const osc = bus.ctx.createOscillator();
	const filter = bus.ctx.createBiquadFilter();
	const env = bus.ctx.createGain();

	osc.type = type;
	osc.frequency.setValueAtTime(freq, t);
	if (detune) osc.detune.value = detune;
	if (slideToFreq) {
		osc.frequency.exponentialRampToValueAtTime(Math.max(25, slideToFreq), t + slideDur);
	}

	filter.type = 'lowpass';
	filter.frequency.setValueAtTime(cutoffStart, t);
	filter.frequency.exponentialRampToValueAtTime(Math.max(80, cutoffEnd), t + dur);
	filter.Q.value = q;

	env.gain.setValueAtTime(0.0001, t);
	env.gain.exponentialRampToValueAtTime(gain, t + attack);
	env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

	osc.connect(filter);
	filter.connect(env);
	connectPanned(bus, env, pan, wet);

	osc.start(t);
	osc.stop(t + dur + 0.04);
}

function playFmBell(bus: MasterBus, freq: number, pan = 0, gainPeak = 0.055, dur = 0.72, delayOffset = 0) {
	const t = bus.ctx.currentTime + delayOffset;
	const carrier = bus.ctx.createOscillator();
	const mod = bus.ctx.createOscillator();
	const modGain = bus.ctx.createGain();
	const env = bus.ctx.createGain();

	carrier.type = 'sine';
	carrier.frequency.setValueAtTime(freq, t);
	mod.type = 'sine';
	mod.frequency.setValueAtTime(freq * 2.756, t);
	modGain.gain.setValueAtTime(freq * 1.45, t);
	modGain.gain.exponentialRampToValueAtTime(1, t + dur * 0.65);

	env.gain.setValueAtTime(0.0001, t);
	env.gain.exponentialRampToValueAtTime(gainPeak, t + 0.005);
	env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

	mod.connect(modGain);
	modGain.connect(carrier.frequency);
	carrier.connect(env);
	connectPanned(bus, env, pan, 0.45);

	carrier.start(t);
	mod.start(t);
	carrier.stop(t + dur + 0.04);
	mod.stop(t + dur + 0.04);
}

function playCowbell808(bus: MasterBus, freq: number, pan = 0, gainPeak = 0.07, dur = 0.24, delayOffset = 0) {
	const t = bus.ctx.currentTime + delayOffset;
	const o1 = bus.ctx.createOscillator();
	const o2 = bus.ctx.createOscillator();
	const bp = bus.ctx.createBiquadFilter();
	const env = bus.ctx.createGain();

	o1.type = 'square';
	o2.type = 'square';
	o1.frequency.setValueAtTime(freq, t);
	o2.frequency.setValueAtTime(freq * 1.481, t); // Exact Roland TR-808 cowbell ratio (800/540)

	bp.type = 'bandpass';
	bp.frequency.setValueAtTime(Math.min(4800, freq * 2.1), t);
	bp.Q.value = 2.8;

	env.gain.setValueAtTime(0.0001, t);
	env.gain.exponentialRampToValueAtTime(gainPeak, t + 0.003);
	env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

	o1.connect(bp);
	o2.connect(bp);
	bp.connect(env);
	connectPanned(bus, env, pan, 0.22);

	o1.start(t);
	o2.start(t);
	o1.stop(t + dur + 0.03);
	o2.stop(t + dur + 0.03);
}

function pickFromScale(scale: number[], yNorm: number, xZoneOffset = 0): number {
	// yNorm = 0 at top (high notes), 1 at bottom (low notes)
	const idx = Math.round((1 - Math.max(0, Math.min(1, yNorm))) * (scale.length - 1));
	const shifted = Math.max(0, Math.min(scale.length - 1, idx + xZoneOffset));
	return scale[shifted];
}

// Per-preset chord step counters so repeated taps progress like a real 4-bar rap loop!
const tapStepCounters: Record<string, number> = {};
function nextTapStep(id: string): number {
	const cur = tapStepCounters[id] ?? 0;
	tapStepCounters[id] = cur + 1;
	return cur;
}

/**
 * Triggers a multi-note hover/strum sound for the given rap preset.
 * Both vertical string index (yNorm: 0 top -> 1 bottom) and horizontal cursor position (xNorm: 0 left -> 1 right)
 * vary pitch, harmonic zone, and stereo placement so every string plays multiple notes across its length.
 */
export function triggerRapHover(
	preset: RapSoundPresetId,
	yNorm: number,
	xNorm: number
): string {
	const bus = getMasterBus();
	const pan = (xNorm - 0.5) * 1.3;
	// Divide string horizontally into 3 musical phrasing zones so hovering left/center/right plays different notes
	const xZone = xNorm < 0.33 ? 0 : xNorm < 0.67 ? 1 : 2;

	switch (preset) {
		case 'dark-trap': {
			// C# Phrygian: C# D E F# G# A B
			const scale = [37, 38, 40, 44, 49, 50, 52, 56, 61, 62, 64, 66, 68, 69, 73, 74, 76, 80];
			const midi = pickFromScale(scale, yNorm, xZone === 2 ? 1 : 0);
			const f = midiToFreq(midi);
			if (bus) {
				if (yNorm > 0.72) {
					play808Sub(bus, f * 1.4, f, 0.42, 0.16, 0.05, 0, true);
				} else if (yNorm < 0.42) {
					playFmBell(bus, f, pan, 0.048, 0.68);
					if (xZone === 2) playFmBell(bus, midiToFreq(midi + 1), pan * 0.6, 0.02, 0.45, 0.04);
				} else {
					playFilteredVoice(bus, f, {
						type: 'sawtooth',
						dur: 0.48,
						gain: 0.036,
						cutoffStart: 1200 + xNorm * 1400,
						cutoffEnd: 260,
						pan,
						wet: 0.45
					});
				}
			}
			return `${midiToName(midi)} · ${yNorm > 0.72 ? '808' : yNorm < 0.42 ? 'BELL' : 'PAD'}`;
		}

		case 'uk-drill': {
			// F# Harmonic Minor
			const scale = [30, 32, 33, 37, 42, 44, 45, 49, 54, 56, 57, 59, 61, 62, 65, 66, 68, 69, 73];
			const midi = pickFromScale(scale, yNorm, xZone - 1);
			const f = midiToFreq(midi);
			if (bus) {
				if (yNorm > 0.66) {
					// Sliding UK Drill 808 bass glide!
					const targetGlide = midiToFreq(midi + (xZone === 2 ? 12 : 7));
					playFilteredVoice(bus, f, {
						type: 'triangle',
						dur: 0.48,
						gain: 0.16,
						cutoffStart: 580,
						cutoffEnd: 160,
						slideToFreq: targetGlide,
						slideDur: 0.16,
						pan: pan * 0.35,
						wet: 0.1
					});
				} else {
					// Icy staccato drill piano
					playFilteredVoice(bus, f, {
						type: 'triangle',
						dur: 0.36,
						gain: 0.055,
						attack: 0.004,
						cutoffStart: 3200 + xNorm * 1500,
						cutoffEnd: 480,
						pan,
						wet: 0.5
					});
					playFilteredVoice(bus, f * 2, {
						type: 'sine',
						dur: 0.18,
						gain: 0.022,
						attack: 0.003,
						pan,
						wet: 0.4
					});
				}
			}
			return `${midiToName(midi)} · ${yNorm > 0.66 ? 'SLIDE' : 'KEYS'}`;
		}

		case 'g-funk': {
			// G Dorian / West Coast funk
			const scale = [43, 45, 46, 50, 55, 57, 58, 60, 62, 64, 65, 67, 70, 72, 74, 77, 79, 82, 86];
			const midi = pickFromScale(scale, yNorm, xZone);
			const f = midiToFreq(midi);
			if (bus) {
				if (yNorm < 0.42) {
					// High G-Funk Moog worm lead with portamento slide
					playFilteredVoice(bus, f * 0.94, {
						type: 'sine',
						dur: 0.42,
						gain: 0.06,
						attack: 0.015,
						cutoffStart: 4200,
						cutoffEnd: 2600,
						slideToFreq: f,
						slideDur: 0.075,
						pan,
						wet: 0.36
					});
					playFilteredVoice(bus, f * 0.94, {
						type: 'sawtooth',
						detune: 5,
						dur: 0.35,
						gain: 0.018,
						cutoffStart: 2200,
						cutoffEnd: 1100,
						slideToFreq: f,
						slideDur: 0.075,
						pan,
						wet: 0.3
					});
				} else {
					// Funk clav / rubber synth bass
					playFilteredVoice(bus, f, {
						type: 'sawtooth',
						dur: 0.28,
						gain: 0.065,
						cutoffStart: 2400 + xNorm * 1600,
						cutoffEnd: 240,
						q: 3.4,
						pan,
						wet: 0.18
					});
				}
			}
			return `${midiToName(midi)} · ${yNorm < 0.42 ? 'WORM' : 'CLAV'}`;
		}

		case 'boom-bap': {
			// Eb Minor 9 dusty jazz chops — X zones swap sample slices!
			const chopBanks = [
				[51, 54, 58, 61, 65, 68, 70, 73, 77],
				[53, 56, 60, 63, 66, 70, 73, 75, 78],
				[46, 51, 56, 61, 63, 66, 70, 73, 77]
			];
			const bank = chopBanks[xZone];
			const midi = pickFromScale(bank, yNorm, 0);
			const f = midiToFreq(midi);
			if (bus) {
				// Dusty vinyl bandpass Rhodes/vibe chop + tiny crackle pop
				playFilteredVoice(bus, f, {
					type: 'triangle',
					detune: (Math.random() - 0.5) * 9,
					dur: 0.44,
					gain: 0.058,
					cutoffStart: 1950,
					cutoffEnd: 620,
					q: 1.8,
					pan,
					wet: 0.32
				});
				playFilteredVoice(bus, midiToFreq(midi + 7), {
					type: 'sine',
					dur: 0.32,
					gain: 0.024,
					pan: -pan * 0.5,
					wet: 0.28
				});
				if (Math.random() > 0.6) playHat(bus, 0, 0.012, 0.015, 5200);
			}
			return `${midiToName(midi)} · CHOP ${xZone + 1}`;
		}

		case 'desi-trap': {
			// D Bhairav (Double Harmonic): D Eb F# G A Bb C#
			const scale = [38, 39, 42, 45, 50, 51, 54, 55, 57, 58, 61, 62, 63, 66, 67, 69, 70, 73, 74];
			const midi = pickFromScale(scale, yNorm, xZone === 2 ? 1 : 0);
			const f = midiToFreq(midi);
			if (bus) {
				if (yNorm > 0.72) {
					// Resonant tanpura / pitched tabla sub drone
					play808Sub(bus, f * 1.18, f, 0.52, 0.15, 0.08, 0, true);
				} else {
					// Sitar jawari buzz with microtonal meend pitch-bend!
					const bendFrom = midiToFreq(midi - (xZone === 0 ? 1 : 0));
					playFilteredVoice(bus, bendFrom, {
						type: 'sawtooth',
						dur: 0.54,
						gain: 0.048,
						cutoffStart: 3600,
						cutoffEnd: 780,
						q: 4.2,
						slideToFreq: f,
						slideDur: 0.065,
						pan,
						wet: 0.42
					});
					playFilteredVoice(bus, f * 2, {
						type: 'triangle',
						detune: 6,
						dur: 0.36,
						gain: 0.022,
						cutoffStart: 2800,
						cutoffEnd: 900,
						pan: pan * 0.7,
						wet: 0.35
					});
				}
			}
			return `${midiToName(midi)} · ${yNorm > 0.72 ? 'DRONE' : 'SITAR'}`;
		}

		case 'memphis-phonk': {
			// E Minor Blues: E G A Bb B D
			const scale = [40, 43, 45, 46, 47, 50, 52, 55, 57, 58, 59, 62, 64, 67, 69, 70, 71, 74, 76];
			const midi = pickFromScale(scale, yNorm, xZone === 2 ? 1 : 0);
			const f = midiToFreq(midi);
			if (bus) {
				if (yNorm > 0.68) {
					play808Sub(bus, f * 1.2, f, 0.36, 0.18, 0.04, 0, true);
				} else {
					playCowbell808(bus, f, pan, 0.062, 0.24);
				}
			}
			return `${midiToName(midi)} · ${yNorm > 0.68 ? 'SUB' : '808 BELL'}`;
		}

		case 'rage-synth': {
			// A Minor hyper-trap supersaw
			const scale = [33, 36, 40, 45, 48, 52, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 76, 79];
			const midi = pickFromScale(scale, yNorm, xZone);
			const f = midiToFreq(midi);
			if (bus) {
				const cutoff = 1800 + xNorm * 3600;
				[-12, 0, 12].forEach((det) => {
					playFilteredVoice(bus, f, {
						type: 'sawtooth',
						detune: det,
						dur: 0.32,
						gain: 0.024,
						attack: 0.004,
						cutoffStart: cutoff,
						cutoffEnd: 460,
						q: 2.6,
						pan,
						wet: 0.28
					});
				});
			}
			return `${midiToName(midi)} · SUPERSAW`;
		}

		case 'orchestral-trap': {
			// D Harmonic Minor strings & brass
			const scale = [38, 40, 41, 45, 50, 52, 53, 55, 57, 58, 61, 62, 64, 65, 69, 70, 73, 74];
			const midi = pickFromScale(scale, yNorm, xZone - 1);
			const f = midiToFreq(midi);
			if (bus) {
				const isLow = yNorm > 0.6;
				[-7, 7].forEach((det) => {
					playFilteredVoice(bus, f, {
						type: 'sawtooth',
						detune: det,
						dur: isLow ? 0.62 : 0.34,
						gain: isLow ? 0.036 : 0.03,
						attack: isLow ? 0.04 : 0.012,
						cutoffStart: isLow ? 1100 : 2800,
						cutoffEnd: isLow ? 280 : 680,
						pan,
						wet: 0.48
					});
				});
			}
			return `${midiToName(midi)} · ${yNorm > 0.6 ? 'CELLO' : 'VIOLIN'}`;
		}

		case 'mike-dean': {
			// C Minor / Dorian psychedelic analog Moog
			const scale = [36, 39, 43, 46, 48, 50, 51, 53, 55, 58, 60, 62, 63, 65, 67, 70, 72, 75, 79];
			const midi = pickFromScale(scale, yNorm, xZone);
			const f = midiToFreq(midi);
			if (bus) {
				const cut = 900 + xNorm * 3200;
				playFilteredVoice(bus, f, {
					type: 'sawtooth',
					detune: -6,
					dur: 0.58,
					gain: 0.04,
					attack: 0.02,
					cutoffStart: cut,
					cutoffEnd: 240,
					q: 3.6,
					pan,
					wet: 0.55
				});
				playFilteredVoice(bus, f * 1.5, {
					type: 'triangle',
					detune: 6,
					dur: 0.44,
					gain: 0.02,
					cutoffStart: cut * 0.8,
					cutoffEnd: 320,
					pan: -pan * 0.6,
					wet: 0.55
				});
			}
			return `${midiToName(midi)} · MOOG`;
		}

		case 'jazz-rap': {
			// F# Major 9 / Neo-Soul
			const scale = [42, 46, 49, 53, 54, 56, 58, 61, 63, 65, 66, 68, 70, 73, 75, 77, 78, 80, 82];
			const midi = pickFromScale(scale, yNorm, xZone);
			const f = midiToFreq(midi);
			if (bus) {
				if (yNorm > 0.72) {
					// Warm upright acoustic bass pluck
					playFilteredVoice(bus, f, {
						type: 'triangle',
						dur: 0.48,
						gain: 0.11,
						attack: 0.008,
						cutoffStart: 620,
						cutoffEnd: 180,
						pan: pan * 0.4,
						wet: 0.14
					});
				} else {
					// Fender Rhodes tine ping + warm sine body
					playFilteredVoice(bus, f, {
						type: 'sine',
						dur: 0.75,
						gain: 0.055,
						attack: 0.006,
						cutoffStart: 3000,
						cutoffEnd: 1200,
						pan,
						wet: 0.42
					});
					playFilteredVoice(bus, f * 3, {
						type: 'sine',
						dur: 0.14,
						gain: 0.018,
						attack: 0.002,
						pan,
						wet: 0.35
					});
				}
			}
			return `${midiToName(midi)} · ${yNorm > 0.72 ? 'UPRIGHT' : 'RHODES'}`;
		}
	}
}

/**
 * Triggers a signature multi-note rap/hip-hop TAP / CLICK chord, 808 drop, or percussion hit.
 * Distinct from hover strums — cycles through authentic 4-bar rap harmonic progressions!
 */
export function triggerRapTap(
	preset: RapSoundPresetId,
	yNorm: number,
	xNorm: number
): string {
	const bus = getMasterBus();
	const step = nextTapStep(preset) % 4;
	const pan = (xNorm - 0.5) * 0.9;
	void yNorm;

	switch (preset) {
		case 'dark-trap': {
			const roots = [37, 38, 33, 35]; // C#1, D1, A0, B0
			const root = roots[step];
			const chord = [root + 24, root + 27, root + 31, root + 36];
			if (bus) {
				play808Sub(bus, 145, midiToFreq(root), 0.78, 0.32, 0.08, 0, true);
				chord.forEach((m, i) => playFmBell(bus, midiToFreq(m), pan * (i % 2 ? 1 : -1), 0.042, 0.95, i * 0.025));
				// Signature trap triplet hi-hat roll
				playHat(bus, 0.0, 0.055, 0.04);
				playHat(bus, 0.075, 0.045, 0.035);
				playHat(bus, 0.15, 0.06, 0.05);
			}
			return `${midiToName(root)} 808 DROP`;
		}

		case 'uk-drill': {
			const roots = [30, 33, 32, 29]; // F#1, A1, G#1, F1
			const root = roots[step];
			if (bus) {
				// Iconic UK Drill octave glide 808 + sharp rim crack + minor-2nd piano stab
				play808Sub(bus, midiToFreq(root) * 2.2, midiToFreq(root), 0.36, 0.28, 0.06, 0, true);
				playFilteredVoice(bus, midiToFreq(root), {
					type: 'triangle',
					dur: 0.42,
					gain: 0.22,
					cutoffStart: 520,
					cutoffEnd: 150,
					slideToFreq: midiToFreq(root + 12),
					slideDur: 0.14,
					delayOffset: 0.16,
					wet: 0.1
				});
				playRimOrSnare(bus, 0.02, true, 0.16);
				[root + 24, root + 27, root + 31, root + 32].forEach((m) =>
					playFilteredVoice(bus, midiToFreq(m), {
						type: 'triangle',
						dur: 0.48,
						gain: 0.04,
						cutoffStart: 2800,
						cutoffEnd: 420,
						pan,
						wet: 0.45
					})
				);
			}
			return `${midiToName(root)} DRILL GLIDE`;
		}

		case 'g-funk': {
			const chords = [
				[55, 58, 62, 65], // Gm7
				[60, 64, 67, 70], // C7
				[53, 57, 60, 63], // F7
				[58, 62, 65, 69] // Bbmaj7
			];
			const notes = chords[step];
			if (bus) {
				play808Sub(bus, 120, midiToFreq(notes[0] - 12), 0.55, 0.28, 0.06, 0, false);
				playRimOrSnare(bus, 0.01, false, 0.12);
				notes.forEach((m, i) =>
					playFilteredVoice(bus, midiToFreq(m), {
						type: 'sawtooth',
						detune: i % 2 ? 6 : -6,
						dur: 0.65,
						gain: 0.036,
						cutoffStart: 2600,
						cutoffEnd: 520,
						q: 2.2,
						pan: pan * 0.6,
						wet: 0.35
					})
				);
				// High West Coast whistle glide on top
				playFilteredVoice(bus, midiToFreq(notes[3] + 10), {
					type: 'sine',
					dur: 0.6,
					gain: 0.052,
					slideToFreq: midiToFreq(notes[3] + 12),
					slideDur: 0.14,
					pan: -pan,
					wet: 0.4
				});
			}
			return `${midiToName(notes[0])} G-FUNK STAB`;
		}

		case 'boom-bap': {
			const chords = [
				[51, 54, 58, 61, 65], // Ebm9
				[56, 60, 63, 66, 70], // Ab9
				[54, 58, 61, 65, 68], // Gbmaj9
				[53, 56, 59, 63, 66] // Fm7b5
			];
			const notes = chords[step];
			if (bus) {
				play808Sub(bus, 138, 48, 0.26, 0.3, 0.05, 0, true);
				playRimOrSnare(bus, 0.14, false, 0.14);
				notes.forEach((m, i) =>
					playFilteredVoice(bus, midiToFreq(m), {
						type: 'triangle',
						detune: (i - 2) * 3,
						dur: 0.85,
						gain: 0.036,
						cutoffStart: 1850,
						cutoffEnd: 460,
						delayOffset: i * 0.018,
						pan: pan * 0.5,
						wet: 0.35
					})
				);
			}
			return `${midiToName(notes[0])} MPC CHORD`;
		}

		case 'desi-trap': {
			const chords = [
				[50, 54, 57, 61], // D Bhairav maj7
				[51, 55, 58, 62], // Eb maj7 (Phrygian bII tension!)
				[50, 57, 62, 66], // D royal fifth/oct
				[46, 50, 57, 61] // Bb aug/maj
			];
			const notes = chords[step];
			if (bus) {
				// Pitched tabla *ge* bounce + 808 sub
				play808Sub(bus, 145, midiToFreq(notes[0] - 12), 0.68, 0.3, 0.09, 0, true);
				play808Sub(bus, 190, 96, 0.18, 0.16, 0.07, 0.13, false);
				notes.forEach((m, i) =>
					playFilteredVoice(bus, midiToFreq(m - 1), {
						type: 'sawtooth',
						dur: 0.72,
						gain: 0.036,
						cutoffStart: 3600,
						cutoffEnd: 640,
						q: 3.8,
						slideToFreq: midiToFreq(m),
						slideDur: 0.08,
						delayOffset: i * 0.03,
						pan: (i - 1.5) * 0.3,
						wet: 0.44
					})
				);
			}
			return `${midiToName(notes[0])} BHAIRAV DROP`;
		}

		case 'memphis-phonk': {
			const riffs = [
				[64, 67, 64], // E-G-E
				[70, 69, 67], // Bb-A-G
				[64, 71, 70], // E-B-Bb
				[67, 64, 62] // G-E-D
			];
			const riff = riffs[step];
			if (bus) {
				play808Sub(bus, 150, 41.2, 0.65, 0.34, 0.06, 0, true);
				riff.forEach((m, i) => playCowbell808(bus, midiToFreq(m), pan * 0.6, 0.072, 0.22, i * 0.095));
				playHat(bus, 0.04, 0.055, 0.04, 6500);
			}
			return `${midiToName(riff[0])} PHONK RIFF`;
		}

		case 'rage-synth': {
			const chords = [
				[57, 60, 64, 69], // Am
				[53, 57, 60, 65], // F
				[55, 59, 62, 67], // G
				[52, 55, 59, 64] // Em
			];
			const notes = chords[step];
			if (bus) {
				play808Sub(bus, 160, midiToFreq(notes[0] - 24), 0.72, 0.34, 0.065, 0, true);
				notes.forEach((m) => {
					[-14, 0, 14].forEach((det) =>
						playFilteredVoice(bus, midiToFreq(m), {
							type: 'sawtooth',
							detune: det,
							dur: 0.68,
							gain: 0.022,
							cutoffStart: 4800,
							cutoffEnd: 520,
							q: 2.2,
							pan: det * 0.04,
							wet: 0.36
						})
					);
				});
			}
			return `${midiToName(notes[0])} RAGE DROP`;
		}

		case 'orchestral-trap': {
			const chords = [
				[50, 53, 57, 62], // Dm
				[46, 50, 53, 58], // Bb
				[45, 49, 52, 57], // A7
				[43, 46, 50, 55] // Gm
			];
			const notes = chords[step];
			if (bus) {
				// Timpani boom + cinematic horn BWAAM
				play808Sub(bus, 118, midiToFreq(notes[0] - 12), 0.85, 0.32, 0.1, 0, true);
				notes.forEach((m, i) => {
					playFilteredVoice(bus, midiToFreq(m - 12), {
						type: 'sawtooth',
						detune: i * 4 - 6,
						dur: 0.95,
						gain: 0.036,
						attack: 0.045,
						cutoffStart: 1900,
						cutoffEnd: 340,
						q: 1.6,
						pan: (i - 1.5) * 0.35,
						wet: 0.5
					});
				});
			}
			return `${midiToName(notes[0])} HORN HIT`;
		}

		case 'mike-dean': {
			const chords = [
				[48, 55, 60, 63, 67], // Cm
				[44, 51, 56, 60, 63], // Ab
				[46, 53, 58, 62, 65], // Bb
				[43, 50, 55, 58, 62] // Gm
			];
			const notes = chords[step];
			if (bus) {
				play808Sub(bus, midiToFreq(notes[0] - 12) * 1.15, midiToFreq(notes[0] - 12), 0.95, 0.3, 0.14, 0, true);
				notes.forEach((m, i) =>
					playFilteredVoice(bus, midiToFreq(m), {
						type: 'sawtooth',
						detune: i % 2 ? 9 : -9,
						dur: 1.1,
						gain: 0.028,
						attack: 0.06,
						cutoffStart: 3200,
						cutoffEnd: 320,
						q: 3.0,
						pan: (i - 2) * 0.28,
						wet: 0.62
					})
				);
			}
			return `${midiToName(notes[0])} MOOG SWELL`;
		}

		case 'jazz-rap': {
			const chords = [
				[54, 58, 61, 65, 68], // F#maj9
				[56, 59, 63, 66, 70], // G#m9
				[51, 54, 58, 61, 65], // D#m9
				[49, 53, 56, 61, 63] // C#9sus
			];
			const notes = chords[step];
			if (bus) {
				play808Sub(bus, 115, midiToFreq(notes[0] - 12), 0.42, 0.24, 0.06, 0, false);
				playRimOrSnare(bus, 0.02, true, 0.08);
				notes.forEach((m, i) => {
					playFilteredVoice(bus, midiToFreq(m), {
						type: 'sine',
						dur: 1.05,
						gain: 0.042,
						attack: 0.008,
						cutoffStart: 2800,
						cutoffEnd: 900,
						delayOffset: i * 0.026,
						pan: (i - 2) * 0.22,
						wet: 0.45
					});
					playFilteredVoice(bus, midiToFreq(m) * 3, {
						type: 'sine',
						dur: 0.16,
						gain: 0.012,
						delayOffset: i * 0.026,
						pan: (i - 2) * 0.22,
						wet: 0.3
					});
				});
			}
			return `${midiToName(notes[0])} NEO-SOUL`;
		}
	}
}
