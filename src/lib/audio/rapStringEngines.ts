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
	| 'jazz-rap'
	| 'kuthu-trap'
	| 'yeezus-industrial'
	| 'vocal-choir'
	| 'dj-scratch'
	| 'samurai-drill'
	| 'dub-siren'
	| 'neptunes-bounce'
	| 'chiptune-trap'
	| 'gothic-organ'
	| 'amapiano-afro';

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
		indexLabel: '01 / 20',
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
		indexLabel: '02 / 20',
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
		indexLabel: '03 / 20',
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
		indexLabel: '04 / 20',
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
		indexLabel: '05 / 20',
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
		indexLabel: '06 / 20',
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
		indexLabel: '07 / 20',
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
		indexLabel: '08 / 20',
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
		indexLabel: '09 / 20',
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
		indexLabel: '10 / 20',
		title: 'jazz-rap rhodes',
		vibeTag: 'F# Maj9 · Neo-Soul Keys & Upright',
		hoverHint: 'Rhodes Tines / Upright',
		tapHint: 'Neo-Soul Chord + Rim',
		glowPrimary: 'rgba(52, 211, 153, 0.16)',
		glowSecondary: 'rgba(250, 239, 130, 0.13)',
		accentRgb: '167, 243, 208',
		chordRgb: '254, 240, 138'
	},
	'kuthu-trap': {
		id: 'kuthu-trap',
		indexLabel: '11 / 20',
		title: 'kuthu chenda trap',
		vibeTag: 'South Indian Street Percussion & Nadhaswaram',
		hoverHint: 'Nadhaswaram / Chenda Drum',
		tapHint: '6/8 Kuthu Roll + Sub',
		glowPrimary: 'rgba(255, 190, 11, 0.2)',
		glowSecondary: 'rgba(239, 68, 68, 0.14)',
		accentRgb: '255, 214, 102',
		chordRgb: '255, 134, 108'
	},
	'yeezus-industrial': {
		id: 'yeezus-industrial',
		indexLabel: '12 / 20',
		title: 'yeezus industrial',
		vibeTag: 'Acid 303 Squelch & Ring-Mod Metal',
		hoverHint: 'Acid 303 / Ring-Mod',
		tapHint: 'Anvil Clang + Brutal Stomp',
		glowPrimary: 'rgba(220, 38, 38, 0.2)',
		glowSecondary: 'rgba(248, 250, 252, 0.1)',
		accentRgb: '255, 120, 120',
		chordRgb: '245, 245, 245'
	},
	'vocal-choir': {
		id: 'vocal-choir',
		indexLabel: '13 / 20',
		title: 'talkbox & choir',
		vibeTag: 'Formant Vowel Synth (OO · AH · EE)',
		hoverHint: 'Talkbox Vowel Morph',
		tapHint: 'Auto-Tune Choir + Sub',
		glowPrimary: 'rgba(192, 132, 252, 0.2)',
		glowSecondary: 'rgba(244, 114, 182, 0.14)',
		accentRgb: '224, 186, 255',
		chordRgb: '249, 168, 212'
	},
	'dj-scratch': {
		id: 'dj-scratch',
		indexLabel: '14 / 20',
		title: 'turntable scratch',
		vibeTag: 'Vinyl Chirp Cuts & Crossfader Rewind',
		hoverHint: 'Baby Scratch / Chirp',
		tapHint: 'Vinyl Spinback + Horn',
		glowPrimary: 'rgba(250, 204, 21, 0.17)',
		glowSecondary: 'rgba(148, 163, 184, 0.14)',
		accentRgb: '253, 224, 120',
		chordRgb: '226, 232, 240'
	},
	'samurai-drill': {
		id: 'samurai-drill',
		indexLabel: '15 / 20',
		title: 'samurai shamisen',
		vibeTag: 'C Hirajoshi · Koto Snap & Taiko War-Drum',
		hoverHint: 'Shamisen Pluck / Taiko',
		tapHint: 'Sword Gliss + Taiko Slam',
		glowPrimary: 'rgba(248, 113, 113, 0.17)',
		glowSecondary: 'rgba(254, 243, 199, 0.13)',
		accentRgb: '254, 202, 202',
		chordRgb: '254, 240, 184'
	},
	'dub-siren': {
		id: 'dub-siren',
		indexLabel: '16 / 20',
		title: 'dub siren echo',
		vibeTag: 'Sound-System LFO Siren & Sub Skank',
		hoverHint: 'Dub Siren / Sub Skank',
		tapHint: 'Siren Dive + Reverb Skank',
		glowPrimary: 'rgba(34, 197, 94, 0.18)',
		glowSecondary: 'rgba(250, 204, 21, 0.13)',
		accentRgb: '134, 239, 172',
		chordRgb: '253, 224, 71'
	},
	'neptunes-bounce': {
		id: 'neptunes-bounce',
		indexLabel: '17 / 20',
		title: 'neptunes bounce',
		vibeTag: 'Pitched Woodblocks, Marimba & Locker Clacks',
		hoverHint: 'Woodblock / Kalimba Pop',
		tapHint: '4-Count Bounce + Locker Slam',
		glowPrimary: 'rgba(56, 189, 248, 0.18)',
		glowSecondary: 'rgba(251, 191, 36, 0.14)',
		accentRgb: '152, 226, 255',
		chordRgb: '253, 216, 124'
	},
	'chiptune-trap': {
		id: 'chiptune-trap',
		indexLabel: '18 / 20',
		title: '8-bit chip-trap',
		vibeTag: 'Game Boy Pulse Arps & 4-Bit Sub',
		hoverHint: '1/64 Pulse Arp / NES Bass',
		tapHint: 'Arcade Power-Up + 808',
		glowPrimary: 'rgba(45, 212, 191, 0.19)',
		glowSecondary: 'rgba(168, 85, 247, 0.14)',
		accentRgb: '124, 246, 230',
		chordRgb: '216, 180, 254'
	},
	'gothic-organ': {
		id: 'gothic-organ',
		indexLabel: '19 / 20',
		title: 'gothic vamp organ',
		vibeTag: 'C Harmonic Minor · Cathedral Drawbars',
		hoverHint: 'Pipe Organ Drawbars',
		tapHint: 'Cathedral Chord + Thunder',
		glowPrimary: 'rgba(153, 27, 27, 0.24)',
		glowSecondary: 'rgba(124, 58, 237, 0.16)',
		accentRgb: '248, 152, 152',
		chordRgb: '196, 181, 253'
	},
	'amapiano-afro': {
		id: 'amapiano-afro',
		indexLabel: '20 / 20',
		title: 'amapiano log-drum',
		vibeTag: 'Wooden FM Log-Bass & Afro Kalimba',
		hoverHint: 'Kalimba / Wooden Log-Drum',
		tapHint: 'Syncopated Log-Drum Bounce',
		glowPrimary: 'rgba(245, 158, 11, 0.19)',
		glowSecondary: 'rgba(16, 185, 129, 0.14)',
		accentRgb: '252, 211, 118',
		chordRgb: '110, 231, 183'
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
	'jazz-rap',
	'kuthu-trap',
	'yeezus-industrial',
	'vocal-choir',
	'dj-scratch',
	'samurai-drill',
	'dub-siren',
	'neptunes-bounce',
	'chiptune-trap',
	'gothic-organ',
	'amapiano-afro'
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

		// Reusable white noise buffer for hi-hats, snares, rimshots, vinyl dust, scratches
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

// Reusable hip-hop drum, 808, formant, log-drum, and experimental primitives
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

function playFmBell(
	bus: MasterBus,
	freq: number,
	pan = 0,
	gainPeak = 0.055,
	dur = 0.72,
	delayOffset = 0,
	ratio = 2.756
) {
	const t = bus.ctx.currentTime + delayOffset;
	const carrier = bus.ctx.createOscillator();
	const mod = bus.ctx.createOscillator();
	const modGain = bus.ctx.createGain();
	const env = bus.ctx.createGain();

	carrier.type = 'sine';
	carrier.frequency.setValueAtTime(freq, t);
	mod.type = 'sine';
	mod.frequency.setValueAtTime(freq * ratio, t);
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
	o2.frequency.setValueAtTime(freq * 1.481, t);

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

// 3-bandpass vocal formant talkbox / choir engine (OO / AH / EE)
const VOWEL_FORMANTS: Record<'OO' | 'AH' | 'EE', [number, number, number]> = {
	OO: [320, 820, 2240],
	AH: [730, 1090, 2440],
	EE: [280, 2280, 3010]
};

function playVocalFormant(
	bus: MasterBus,
	freq: number,
	vowel: 'OO' | 'AH' | 'EE',
	pan = 0,
	dur = 0.65,
	gainPeak = 0.055,
	delayOffset = 0
) {
	const t = bus.ctx.currentTime + delayOffset;
	const osc = bus.ctx.createOscillator();
	const env = bus.ctx.createGain();
	osc.type = 'sawtooth';
	// Subtle auto-tune pitch snap from a half-step below
	osc.frequency.setValueAtTime(freq * 0.96, t);
	osc.frequency.exponentialRampToValueAtTime(freq, t + 0.035);

	env.gain.setValueAtTime(0.0001, t);
	env.gain.exponentialRampToValueAtTime(gainPeak, t + 0.03);
	env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

	const formants = VOWEL_FORMANTS[vowel];
	const gains = [1.0, 0.72, 0.35];
	formants.forEach((ff, idx) => {
		const bp = bus.ctx.createBiquadFilter();
		bp.type = 'bandpass';
		bp.frequency.value = ff;
		bp.Q.value = idx === 0 ? 5.5 : 7.5;
		const fg = bus.ctx.createGain();
		fg.gain.value = gains[idx];
		osc.connect(bp);
		bp.connect(fg);
		fg.connect(env);
	});

	connectPanned(bus, env, pan, 0.52);
	osc.start(t);
	osc.stop(t + dur + 0.05);
}

// South African Amapiano hollow wooden FM log-drum
function playLogDrum(bus: MasterBus, freq: number, pan = 0, delayOffset = 0, gainPeak = 0.24) {
	const t = bus.ctx.currentTime + delayOffset;
	const carrier = bus.ctx.createOscillator();
	const mod = bus.ctx.createOscillator();
	const modGain = bus.ctx.createGain();
	const env = bus.ctx.createGain();

	carrier.type = 'sine';
	carrier.frequency.setValueAtTime(freq * 2.1, t);
	carrier.frequency.exponentialRampToValueAtTime(Math.max(38, freq), t + 0.055);

	mod.type = 'sine';
	mod.frequency.setValueAtTime(freq * 3.0, t);
	modGain.gain.setValueAtTime(freq * 4.5, t);
	modGain.gain.exponentialRampToValueAtTime(1, t + 0.045);

	env.gain.setValueAtTime(0.0001, t);
	env.gain.exponentialRampToValueAtTime(gainPeak, t + 0.006);
	env.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);

	mod.connect(modGain);
	modGain.connect(carrier.frequency);
	carrier.connect(env);
	connectPanned(bus, env, pan * 0.4, 0.14);

	carrier.start(t);
	mod.start(t);
	carrier.stop(t + 0.46);
	mod.stop(t + 0.46);
}

// Jamaican sound-system Dub Siren with LFO modulation
function playDubSiren(
	bus: MasterBus,
	baseFreq: number,
	pan = 0,
	dur = 0.58,
	lfoRate = 9,
	dive = false,
	delayOffset = 0
) {
	const t = bus.ctx.currentTime + delayOffset;
	const osc = bus.ctx.createOscillator();
	const lfo = bus.ctx.createOscillator();
	const lfoGain = bus.ctx.createGain();
	const bp = bus.ctx.createBiquadFilter();
	const env = bus.ctx.createGain();

	osc.type = 'square';
	osc.frequency.setValueAtTime(baseFreq, t);
	if (dive) {
		osc.frequency.exponentialRampToValueAtTime(Math.max(120, baseFreq * 0.35), t + dur);
	}

	lfo.type = 'sine';
	lfo.frequency.value = lfoRate;
	lfoGain.gain.value = baseFreq * 0.18;

	bp.type = 'bandpass';
	bp.frequency.value = Math.min(3400, baseFreq * 1.4);
	bp.Q.value = 2.4;

	env.gain.setValueAtTime(0.0001, t);
	env.gain.exponentialRampToValueAtTime(0.05, t + 0.015);
	env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

	lfo.connect(lfoGain);
	lfoGain.connect(osc.frequency);
	osc.connect(bp);
	bp.connect(env);
	connectPanned(bus, env, pan, 0.72);

	osc.start(t);
	lfo.start(t);
	osc.stop(t + dur + 0.04);
	lfo.stop(t + dur + 0.04);
}

// DJ Vinyl Chirp / Baby Scratch fader cut
function playVinylScratch(bus: MasterBus, freq: number, pan = 0, spinback = false, delayOffset = 0) {
	const t = bus.ctx.currentTime + delayOffset;
	const osc = bus.ctx.createOscillator();
	const src = bus.ctx.createBufferSource();
	src.buffer = bus.noiseBuffer;

	const bp = bus.ctx.createBiquadFilter();
	bp.type = 'bandpass';
	bp.Q.value = 5.5;

	const env = bus.ctx.createGain();
	osc.type = 'sawtooth';

	if (spinback) {
		osc.frequency.setValueAtTime(freq * 2.4, t);
		osc.frequency.exponentialRampToValueAtTime(freq * 0.28, t + 0.34);
		bp.frequency.setValueAtTime(3200, t);
		bp.frequency.exponentialRampToValueAtTime(420, t + 0.34);
		env.gain.setValueAtTime(0.0001, t);
		env.gain.exponentialRampToValueAtTime(0.085, t + 0.02);
		env.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
	} else {
		// Fast UP-DOWN baby-scratch chirp
		osc.frequency.setValueAtTime(freq * 0.72, t);
		osc.frequency.exponentialRampToValueAtTime(freq * 1.95, t + 0.065);
		osc.frequency.exponentialRampToValueAtTime(freq * 0.65, t + 0.14);
		bp.frequency.setValueAtTime(900, t);
		bp.frequency.exponentialRampToValueAtTime(2900, t + 0.065);
		bp.frequency.exponentialRampToValueAtTime(850, t + 0.14);
		env.gain.setValueAtTime(0.0001, t);
		env.gain.exponentialRampToValueAtTime(0.075, t + 0.012);
		env.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
	}

	const noiseGain = bus.ctx.createGain();
	noiseGain.gain.value = 0.25;

	osc.connect(bp);
	src.connect(noiseGain);
	noiseGain.connect(bp);
	bp.connect(env);
	connectPanned(bus, env, pan, 0.24);

	osc.start(t);
	src.start(t);
	const stopAt = t + (spinback ? 0.38 : 0.18);
	osc.stop(stopAt);
	src.stop(stopAt);
}

// Chenda / South Indian street percussion crack
function playChendaHit(bus: MasterBus, pitch: number, pan = 0, delayOffset = 0, gainPeak = 0.16) {
	const t = bus.ctx.currentTime + delayOffset;
	const osc = bus.ctx.createOscillator();
	const env = bus.ctx.createGain();
	osc.type = 'triangle';
	osc.frequency.setValueAtTime(pitch * 2.4, t);
	osc.frequency.exponentialRampToValueAtTime(pitch, t + 0.032);
	env.gain.setValueAtTime(0.0001, t);
	env.gain.exponentialRampToValueAtTime(gainPeak, t + 0.004);
	env.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
	osc.connect(env);
	connectPanned(bus, env, pan, 0.14);
	osc.start(t);
	osc.stop(t + 0.15);

	// Stick slap transient
	playHat(bus, delayOffset, gainPeak * 0.45, 0.025, 2200);
}

function pickFromScale(scale: number[], yNorm: number, xZoneOffset = 0): number {
	const idx = Math.round((1 - Math.max(0, Math.min(1, yNorm))) * (scale.length - 1));
	const shifted = Math.max(0, Math.min(scale.length - 1, idx + xZoneOffset));
	return scale[shifted];
}

const tapStepCounters: Record<string, number> = {};
function nextTapStep(id: string): number {
	const cur = tapStepCounters[id] ?? 0;
	tapStepCounters[id] = cur + 1;
	return cur;
}

/**
 * Triggers a multi-note hover/strum sound for any of the 20 rap presets.
 * Vertical string position (yNorm) and horizontal zone (xNorm) map to distinct notes & timbres.
 */
export function triggerRapHover(preset: RapSoundPresetId, yNorm: number, xNorm: number): string {
	const bus = getMasterBus();
	const pan = (xNorm - 0.5) * 1.3;
	const xZone = xNorm < 0.33 ? 0 : xNorm < 0.67 ? 1 : 2;

	switch (preset) {
		case 'dark-trap': {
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
			const scale = [30, 32, 33, 37, 42, 44, 45, 49, 54, 56, 57, 59, 61, 62, 65, 66, 68, 69, 73];
			const midi = pickFromScale(scale, yNorm, xZone - 1);
			const f = midiToFreq(midi);
			if (bus) {
				if (yNorm > 0.66) {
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
			const scale = [43, 45, 46, 50, 55, 57, 58, 60, 62, 64, 65, 67, 70, 72, 74, 77, 79, 82, 86];
			const midi = pickFromScale(scale, yNorm, xZone);
			const f = midiToFreq(midi);
			if (bus) {
				if (yNorm < 0.42) {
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
			const chopBanks = [
				[51, 54, 58, 61, 65, 68, 70, 73, 77],
				[53, 56, 60, 63, 66, 70, 73, 75, 78],
				[46, 51, 56, 61, 63, 66, 70, 73, 77]
			];
			const bank = chopBanks[xZone];
			const midi = pickFromScale(bank, yNorm, 0);
			const f = midiToFreq(midi);
			if (bus) {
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
			const scale = [38, 39, 42, 45, 50, 51, 54, 55, 57, 58, 61, 62, 63, 66, 67, 69, 70, 73, 74];
			const midi = pickFromScale(scale, yNorm, xZone === 2 ? 1 : 0);
			const f = midiToFreq(midi);
			if (bus) {
				if (yNorm > 0.72) {
					play808Sub(bus, f * 1.18, f, 0.52, 0.15, 0.08, 0, true);
				} else {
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
			const scale = [42, 46, 49, 53, 54, 56, 58, 61, 63, 65, 66, 68, 70, 73, 75, 77, 78, 80, 82];
			const midi = pickFromScale(scale, yNorm, xZone);
			const f = midiToFreq(midi);
			if (bus) {
				if (yNorm > 0.72) {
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

		// ==================== 11–20: OUT-OF-THE-BOX CONCEPTS ====================

		case 'kuthu-trap': {
			// Carnatic Charukesi / Kuthu street percussion + nasal Nadhaswaram horn
			const scale = [50, 52, 54, 55, 57, 58, 60, 62, 64, 66, 67, 69, 70, 72, 74];
			const midi = pickFromScale(scale, yNorm, xZone);
			const f = midiToFreq(midi);
			if (bus) {
				if (yNorm > 0.56) {
					// Pitched Chenda / Thavil street drum cracks
					playChendaHit(bus, Math.max(95, f * 0.75), pan, 0, 0.17);
				} else {
					// Nasal Nadhaswaram double-reed horn with grace-note slide
					playFilteredVoice(bus, f * 0.92, {
						type: 'sawtooth',
						dur: 0.32,
						gain: 0.048,
						cutoffStart: 2600,
						cutoffEnd: 1250,
						q: 6.2,
						slideToFreq: f,
						slideDur: 0.045,
						pan,
						wet: 0.32
					});
				}
			}
			return `${midiToName(midi)} · ${yNorm > 0.56 ? 'CHENDA' : 'REED'}`;
		}

		case 'yeezus-industrial': {
			// Acid TB-303 squelch + harsh ring-modulated metallic screech
			const scale = [33, 34, 37, 40, 45, 46, 49, 52, 57, 58, 61, 64, 69, 70, 73];
			const midi = pickFromScale(scale, yNorm, xZone);
			const f = midiToFreq(midi);
			if (bus) {
				if (xZone === 2 || yNorm < 0.34) {
					// Metallic ring-mod FM clang
					playFmBell(bus, f, pan, 0.06, 0.32, 0, 1.414);
				} else {
					// High-resonance Acid 303 bass squelch
					playFilteredVoice(bus, f, {
						type: 'sawtooth',
						dur: 0.26,
						gain: 0.072,
						attack: 0.003,
						cutoffStart: 4200 * (0.5 + xNorm),
						cutoffEnd: 190,
						q: 11.5,
						pan,
						wet: 0.18
					});
				}
			}
			return `${midiToName(midi)} · ${xZone === 2 || yNorm < 0.34 ? 'METAL' : '303 ACID'}`;
		}

		case 'vocal-choir': {
			// Parallel 3-bandpass vocal formant talkbox: X morphs OO -> AH -> EE!
			const scale = [48, 50, 51, 55, 58, 60, 62, 63, 65, 67, 70, 72, 74, 75, 79];
			const midi = pickFromScale(scale, yNorm, 0);
			const vowel: 'OO' | 'AH' | 'EE' = xZone === 0 ? 'OO' : xZone === 1 ? 'AH' : 'EE';
			if (bus) {
				playVocalFormant(bus, midiToFreq(midi), vowel, pan, 0.62, 0.058);
			}
			return `${midiToName(midi)} · "${vowel}"`;
		}

		case 'dj-scratch': {
			// Real-time turntable baby-scratch & chirp fader cuts across pitch zones
			const scale = [45, 48, 52, 55, 57, 60, 64, 67, 69, 72, 76, 79];
			const midi = pickFromScale(scale, yNorm, xZone);
			if (bus) {
				playVinylScratch(bus, midiToFreq(midi), pan, false);
				if (xZone === 2) playHat(bus, 0.05, 0.03, 0.025, 6000);
			}
			return `${midiToName(midi)} · SCRATCH`;
		}

		case 'samurai-drill': {
			// Japanese C Hirajoshi pentatonic: C D Eb G Ab
			const scale = [36, 38, 39, 43, 44, 48, 50, 51, 55, 56, 60, 62, 63, 67, 68, 72, 74, 75, 79];
			const midi = pickFromScale(scale, yNorm, xZone === 2 ? 1 : 0);
			const f = midiToFreq(midi);
			if (bus) {
				if (yNorm > 0.74) {
					// Deep Taiko war-drum hit
					play808Sub(bus, 128, Math.max(46, f), 0.55, 0.24, 0.07, 0, true);
					playChendaHit(bus, 120, pan * 0.4, 0, 0.1);
				} else {
					// High-tension plucked Shamisen / Koto woody snap
					playFilteredVoice(bus, f * (xZone === 2 ? 1.06 : 1), {
						type: 'sawtooth',
						dur: 0.36,
						gain: 0.058,
						attack: 0.002,
						cutoffStart: 5200,
						cutoffEnd: 560,
						q: 3.0,
						slideToFreq: f,
						slideDur: 0.03,
						pan,
						wet: 0.38
					});
					playHat(bus, 0, 0.022, 0.014, 3200);
				}
			}
			return `${midiToName(midi)} · ${yNorm > 0.74 ? 'TAIKO' : 'SHAMISEN'}`;
		}

		case 'dub-siren': {
			// Sound-system Dub Siren LFO wails (upper) + deep reggae sub skank (lower)
			const scale = [36, 39, 41, 43, 46, 48, 51, 53, 55, 58, 60, 63, 65, 67, 70, 72, 75, 79];
			const midi = pickFromScale(scale, yNorm, xZone);
			const f = midiToFreq(midi);
			if (bus) {
				if (yNorm > 0.58) {
					play808Sub(bus, f * 1.1, f, 0.48, 0.2, 0.04, 0, false);
				} else {
					playDubSiren(bus, f, pan, 0.44, 7 + xZone * 4, false);
				}
			}
			return `${midiToName(midi)} · ${yNorm > 0.58 ? 'DUB SUB' : 'SIREN'}`;
		}

		case 'neptunes-bounce': {
			// Pharrell / Timbaland pitched woodblocks, hollow marimba knocks & kalimba pops
			const scale = [48, 51, 53, 55, 58, 60, 63, 65, 67, 70, 72, 75, 77, 79, 82, 84];
			const midi = pickFromScale(scale, yNorm, xZone);
			const f = midiToFreq(midi);
			if (bus) {
				if (xZone === 0) {
					// Hollow pitched woodblock knock
					playFilteredVoice(bus, f * 1.35, {
						type: 'sine',
						dur: 0.085,
						gain: 0.11,
						attack: 0.002,
						slideToFreq: f,
						slideDur: 0.02,
						pan,
						wet: 0.22
					});
				} else if (xZone === 1) {
					// Pitched Neptunes marimba / clave ping
					playFmBell(bus, f, pan, 0.075, 0.22, 0, 4.0);
				} else {
					// Crisp beatbox rim pop + sub tick
					playRimOrSnare(bus, 0, true, 0.11);
				}
			}
			return `${midiToName(midi)} · ${xZone === 0 ? 'WOOD' : xZone === 1 ? 'MARIMBA' : 'POP'}`;
		}

		case 'chiptune-trap': {
			// 8-bit Game Boy rapid 1/64th pulse arpeggios + NES triangle bass
			const scale = [40, 43, 45, 47, 50, 52, 55, 57, 59, 62, 64, 67, 69, 71, 74, 76, 79, 81];
			const midi = pickFromScale(scale, yNorm, xZone);
			if (bus) {
				if (yNorm > 0.68) {
					playFilteredVoice(bus, midiToFreq(midi), {
						type: 'triangle',
						dur: 0.24,
						gain: 0.13,
						attack: 0.002,
						cutoffStart: 2200,
						cutoffEnd: 1200,
						pan: pan * 0.4,
						wet: 0.08
					});
				} else {
					// Fast 3-note retro Game Boy arpeggio blip!
					[0, 3, 7].forEach((semi, idx) => {
						playFilteredVoice(bus, midiToFreq(midi + semi), {
							type: 'square',
							dur: 0.075,
							gain: 0.036,
							attack: 0.002,
							cutoffStart: 4200,
							cutoffEnd: 2400,
							delayOffset: idx * 0.038,
							pan,
							wet: 0.18
						});
					});
				}
			}
			return `${midiToName(midi)} · ${yNorm > 0.68 ? 'NES SUB' : '8-BIT ARP'}`;
		}

		case 'gothic-organ': {
			// Playboi Carti / Donda cathedral pipe organ drawbars (16' + 8' + 4' + 2 2/3')
			const scale = [36, 38, 39, 43, 44, 47, 48, 50, 51, 53, 55, 56, 59, 60, 62, 63, 67, 68, 71];
			const midi = pickFromScale(scale, yNorm, xZone - 1);
			const f = midiToFreq(midi);
			if (bus) {
				const drawbars = [0.5, 1, 2, 3];
				const weights = [0.022, 0.034, 0.02, 0.012];
				drawbars.forEach((mult, idx) => {
					playFilteredVoice(bus, f * mult, {
						type: idx === 0 ? 'triangle' : 'sawtooth',
						dur: 0.72,
						gain: weights[idx],
						attack: 0.03,
						cutoffStart: 1600 + xNorm * 1400,
						cutoffEnd: 540,
						pan,
						wet: 0.62
					});
				});
			}
			return `${midiToName(midi)} · ORGAN`;
		}

		case 'amapiano-afro': {
			// South African Amapiano wooden FM Log-Drum (lower) + Afro Kalimba (upper)
			const scale = [41, 45, 48, 50, 53, 55, 57, 60, 62, 65, 67, 69, 72, 74, 77, 79, 81];
			const midi = pickFromScale(scale, yNorm, xZone);
			const f = midiToFreq(midi);
			if (bus) {
				if (yNorm > 0.52) {
					playLogDrum(bus, f * 0.5, pan, 0, 0.22);
				} else {
					// Sparkling wooden Kalimba thumb-piano pluck
					playFmBell(bus, f, pan, 0.055, 0.38, 0, 2.95);
				}
			}
			return `${midiToName(midi)} · ${yNorm > 0.52 ? 'LOG-DRUM' : 'KALIMBA'}`;
		}
	}
}

/**
 * Triggers a signature multi-note rap/hip-hop TAP / CLICK drop, percussion roll, or chord hit.
 */
export function triggerRapTap(preset: RapSoundPresetId, yNorm: number, xNorm: number): string {
	const bus = getMasterBus();
	const step = nextTapStep(preset) % 4;
	const pan = (xNorm - 0.5) * 0.9;
	void yNorm;

	switch (preset) {
		case 'dark-trap': {
			const roots = [37, 38, 33, 35];
			const root = roots[step];
			const chord = [root + 24, root + 27, root + 31, root + 36];
			if (bus) {
				play808Sub(bus, 145, midiToFreq(root), 0.78, 0.32, 0.08, 0, true);
				chord.forEach((m, i) => playFmBell(bus, midiToFreq(m), pan * (i % 2 ? 1 : -1), 0.042, 0.95, i * 0.025));
				playHat(bus, 0.0, 0.055, 0.04);
				playHat(bus, 0.075, 0.045, 0.035);
				playHat(bus, 0.15, 0.06, 0.05);
			}
			return `${midiToName(root)} 808 DROP`;
		}

		case 'uk-drill': {
			const roots = [30, 33, 32, 29];
			const root = roots[step];
			if (bus) {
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
				[55, 58, 62, 65],
				[60, 64, 67, 70],
				[53, 57, 60, 63],
				[58, 62, 65, 69]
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
				[51, 54, 58, 61, 65],
				[56, 60, 63, 66, 70],
				[54, 58, 61, 65, 68],
				[53, 56, 59, 63, 66]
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
				[50, 54, 57, 61],
				[51, 55, 58, 62],
				[50, 57, 62, 66],
				[46, 50, 57, 61]
			];
			const notes = chords[step];
			if (bus) {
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
				[64, 67, 64],
				[70, 69, 67],
				[64, 71, 70],
				[67, 64, 62]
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
				[57, 60, 64, 69],
				[53, 57, 60, 65],
				[55, 59, 62, 67],
				[52, 55, 59, 64]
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
				[50, 53, 57, 62],
				[46, 50, 53, 58],
				[45, 49, 52, 57],
				[43, 46, 50, 55]
			];
			const notes = chords[step];
			if (bus) {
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
				[48, 55, 60, 63, 67],
				[44, 51, 56, 60, 63],
				[46, 53, 58, 62, 65],
				[43, 50, 55, 58, 62]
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
				[54, 58, 61, 65, 68],
				[56, 59, 63, 66, 70],
				[51, 54, 58, 61, 65],
				[49, 53, 56, 61, 63]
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

		// ==================== 11–20: OUT-OF-THE-BOX TAP DROPS ====================

		case 'kuthu-trap': {
			// Authentic 6/8 Dappankuthu Chenda roll + booming sub drop!
			const pitches = [150, 175, 225, 195];
			const base = pitches[step];
			if (bus) {
				playChendaHit(bus, base, -0.35, 0.0, 0.18);
				playChendaHit(bus, base * 1.18, 0.35, 0.075, 0.16);
				playChendaHit(bus, base * 1.45, 0, 0.15, 0.21);
				play808Sub(bus, 140, 44, 0.62, 0.3, 0.08, 0.15, true);
				playFilteredVoice(bus, midiToFreq(62 + step * 2), {
					type: 'sawtooth',
					dur: 0.38,
					gain: 0.045,
					cutoffStart: 2900,
					cutoffEnd: 1200,
					q: 5.5,
					delayOffset: 0.15,
					pan,
					wet: 0.3
				});
			}
			return '6/8 KUTHU ROLL';
		}

		case 'yeezus-industrial': {
			// Brutal industrial anvil clang + distorted stomp + acid laser sweep
			const roots = [33, 34, 37, 31];
			const root = roots[step];
			if (bus) {
				play808Sub(bus, 185, midiToFreq(root), 0.72, 0.36, 0.055, 0, true);
				playFmBell(bus, 440 + step * 55, pan, 0.085, 0.48, 0, 1.414);
				playFilteredVoice(bus, 160, {
					type: 'sawtooth',
					dur: 0.45,
					gain: 0.075,
					cutoffStart: 5600,
					cutoffEnd: 140,
					q: 12,
					slideToFreq: 52,
					slideDur: 0.22,
					wet: 0.22
				});
			}
			return `${midiToName(root)} ANVIL STOMP`;
		}

		case 'vocal-choir': {
			// Lush 4-voice auto-tune formant choir chord swell + heartbeat sub
			const progressions: Array<{ notes: number[]; vowel: 'OO' | 'AH' | 'EE' }> = [
				{ notes: [48, 55, 60, 63], vowel: 'OO' },
				{ notes: [44, 51, 56, 60], vowel: 'AH' },
				{ notes: [46, 53, 58, 62], vowel: 'OO' },
				{ notes: [43, 50, 55, 59], vowel: 'EE' }
			];
			const prog = progressions[step];
			if (bus) {
				play808Sub(bus, 110, midiToFreq(prog.notes[0] - 12), 0.75, 0.24, 0.08, 0, false);
				prog.notes.forEach((m, i) =>
					playVocalFormant(bus, midiToFreq(m), prog.vowel, (i - 1.5) * 0.35, 0.95, 0.044, i * 0.025)
				);
			}
			return `CHOIR "${prog.vowel}"`;
		}

		case 'dj-scratch': {
			// Vinyl spinback rewind + boom kick + dancehall airhorn stinger
			if (bus) {
				playVinylScratch(bus, 360 + step * 40, pan, true, 0);
				play808Sub(bus, 150, 48, 0.42, 0.3, 0.05, 0.24, true);
				playRimOrSnare(bus, 0.36, true, 0.14);
				[0, 0.09].forEach((off) =>
					playFilteredVoice(bus, 520, {
						type: 'sawtooth',
						detune: 18,
						dur: 0.18,
						gain: 0.032,
						cutoffStart: 2800,
						cutoffEnd: 1200,
						delayOffset: 0.24 + off,
						pan,
						wet: 0.48
					})
				);
			}
			return 'VINYL SPINBACK';
		}

		case 'samurai-drill': {
			// Taiko war-drum double strike + cascading Hirajoshi Koto sword glissando
			const gliss = [60, 62, 63, 67, 68, 72, 74, 75];
			if (bus) {
				play808Sub(bus, 130, 46, 0.65, 0.32, 0.08, 0, true);
				play808Sub(bus, 118, 42, 0.55, 0.26, 0.07, 0.14, true);
				gliss.forEach((m, i) =>
					playFilteredVoice(bus, midiToFreq(m + (step % 2 ? 0 : -5)), {
						type: 'sawtooth',
						dur: 0.36,
						gain: 0.036,
						attack: 0.002,
						cutoffStart: 4800,
						cutoffEnd: 620,
						q: 2.8,
						delayOffset: i * 0.026,
						pan: -0.6 + (i / gliss.length) * 1.2,
						wet: 0.44
					})
				);
			}
			return 'KOTO SWORD GLISS';
		}

		case 'dub-siren': {
			// Descending sound-system Dub Siren + off-beat reverb skank chord + deep sub
			const chords = [
				[55, 58, 62],
				[53, 56, 60],
				[51, 55, 58],
				[50, 53, 57]
			];
			const notes = chords[step];
			if (bus) {
				playDubSiren(bus, 920 - step * 80, pan, 0.68, 12, true, 0);
				play808Sub(bus, 96, midiToFreq(notes[0] - 24), 0.72, 0.28, 0.06, 0.05, false);
				notes.forEach((m) =>
					playFilteredVoice(bus, midiToFreq(m), {
						type: 'triangle',
						dur: 0.16,
						gain: 0.048,
						cutoffStart: 2200,
						cutoffEnd: 780,
						delayOffset: 0.14,
						pan: -pan * 0.5,
						wet: 0.7
					})
				);
			}
			return 'DUB SIREN DIVE';
		}

		case 'neptunes-bounce': {
			// Iconic Pharrell 4-hit percussive bounce + hollow locker-door slam + marimba stab
			const stabs = [
				[60, 63, 67, 70],
				[58, 62, 65, 69],
				[56, 60, 63, 67],
				[55, 58, 62, 65]
			];
			const notes = stabs[step];
			if (bus) {
				[0, 0.085, 0.17, 0.255].forEach((off, i) => {
					playRimOrSnare(bus, off, i % 2 === 0, 0.12);
				});
				play808Sub(bus, 130, 52, 0.45, 0.28, 0.05, 0.255, false);
				notes.forEach((m, i) => playFmBell(bus, midiToFreq(m), (i - 1.5) * 0.3, 0.048, 0.3, 0.255, 4.0));
			}
			return '4-COUNT BOUNCE';
		}

		case 'chiptune-trap': {
			// Arcade coin / power-up chord arpeggio + crunchy noise snare + 808 sub
			const arps = [
				[64, 67, 71, 76, 79],
				[62, 65, 69, 74, 77],
				[60, 64, 67, 72, 76],
				[59, 62, 66, 71, 74]
			];
			const notes = arps[step];
			if (bus) {
				play808Sub(bus, 145, midiToFreq(notes[0] - 24), 0.56, 0.28, 0.06, 0, true);
				playHat(bus, 0.06, 0.075, 0.09, 3600);
				notes.forEach((m, i) =>
					playFilteredVoice(bus, midiToFreq(m), {
						type: 'square',
						dur: 0.11,
						gain: 0.04,
						attack: 0.002,
						cutoffStart: 4800,
						cutoffEnd: 2600,
						delayOffset: i * 0.042,
						pan: -0.4 + i * 0.2,
						wet: 0.25
					})
				);
			}
			return '8-BIT POWER-UP';
		}

		case 'gothic-organ': {
			// Massive cathedral pipe organ diminished power-chord slam + subterranean thunder
			const chords = [
				[36, 48, 51, 55, 60], // Cm
				[35, 47, 50, 53, 59], // Bdim7
				[32, 44, 48, 51, 56], // Ab
				[31, 43, 47, 50, 55] // G7
			];
			const notes = chords[step];
			if (bus) {
				play808Sub(bus, 92, midiToFreq(notes[0]), 1.05, 0.34, 0.12, 0, true);
				notes.forEach((m, i) =>
					playFilteredVoice(bus, midiToFreq(m), {
						type: 'sawtooth',
						detune: i % 2 ? 7 : -7,
						dur: 1.15,
						gain: 0.032,
						attack: 0.04,
						cutoffStart: 2200,
						cutoffEnd: 460,
						pan: (i - 2) * 0.26,
						wet: 0.68
					})
				);
			}
			return `${midiToName(notes[0])} CATHEDRAL`;
		}

		case 'amapiano-afro': {
			// Syncopated 3-hit Amapiano wooden Log-Drum groove + kalimba chord
			const roots = [41, 45, 43, 38]; // F2, A2, G2, D2
			const root = roots[step];
			if (bus) {
				playLogDrum(bus, midiToFreq(root), -0.15, 0.0, 0.28);
				playLogDrum(bus, midiToFreq(root + 7), 0.15, 0.145, 0.22);
				playLogDrum(bus, midiToFreq(root + 12), 0.0, 0.24, 0.26);
				[root + 24, root + 28, root + 31].forEach((m, i) =>
					playFmBell(bus, midiToFreq(m), (i - 1) * 0.35, 0.042, 0.42, i * 0.025, 2.95)
				);
			}
			return `${midiToName(root)} LOG-BOUNCE`;
		}
	}
}
