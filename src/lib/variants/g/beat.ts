// Finds the beat in whatever is playing, so the show can move to it.
//
// The kick drum shows up as a sudden rise in the lowest part of the spectrum.
// Each rise that stands clear of the recent average counts as a beat. If the
// song goes quiet, or the signal cannot be read, the last tempo carries on by
// itself so the crowd never stops dead in the middle of a verse.

export type Pulse = {
	/** Something is playing. */
	live: boolean;
	/** 1 on the beat, falling away after it. */
	beat: number;
	/** When the last beat landed, in seconds on the show's clock. */
	at: number;
	/** Seconds between beats, as far as can be told. */
	every: number;
	/** Beats counted since the song began. */
	count: number;
	/** Bass right now, 0 to 1. */
	bass: number;
	/** Loudness, smoothed over a second or so: how worked up the room is. */
	energy: number;
};

type Ear = {
	playing(): boolean;
	/** Bass, 0 to 1, or -1 when it cannot be heard. */
	kick(): number;
	/** Overall loudness, 0 to 1. */
	level(): number;
};

const DEFAULT_EVERY = 0.64; // about 94 beats a minute, where most of his songs sit

export function createBeat(ear: Ear) {
	const pulse: Pulse = {
		live: false,
		beat: 0,
		at: -10,
		every: DEFAULT_EVERY,
		count: 0,
		bass: 0,
		energy: 0
	};
	const recent = new Float32Array(48);
	let cursor = 0;
	let before = 0;
	const gaps: number[] = [];

	const land = (now: number, heard: boolean) => {
		const gap = now - pulse.at;
		if (heard && gap > 0.3 && gap < 1.1) {
			gaps.push(gap);
			if (gaps.length > 9) gaps.shift();
			const sorted = [...gaps].sort((a, b) => a - b);
			pulse.every = sorted[Math.floor(sorted.length / 2)];
		}
		pulse.at = now;
		pulse.beat = 1;
		pulse.count++;
	};

	return {
		pulse,
		/** Call once a frame. `now` and `dt` are in seconds. */
		update(now: number, dt: number) {
			const live = ear.playing();
			if (live && !pulse.live) {
				// a new song: forget the last one's tempo
				gaps.length = 0;
				pulse.every = DEFAULT_EVERY;
				pulse.count = 0;
				pulse.at = now - pulse.every;
				recent.fill(0);
			}
			pulse.live = live;
			pulse.beat *= Math.exp(-dt * 7);
			if (!live) {
				pulse.bass *= Math.exp(-dt * 4);
				pulse.energy *= Math.exp(-dt * 0.8);
				return;
			}
			const kick = ear.kick();
			const level = ear.level();
			const heard = kick >= 0;
			const bass = heard ? kick : 0;
			pulse.bass += (bass - pulse.bass) * Math.min(1, dt * 18);
			// with nothing to measure, assume a song in full flow
			const loud = heard ? Math.min(1, level * 1.9) : 0.7;
			pulse.energy += (loud - pulse.energy) * Math.min(1, dt * (loud > pulse.energy ? 1.6 : 0.7));

			let mean = 0;
			for (const v of recent) mean += v;
			mean /= recent.length;
			const since = now - pulse.at;
			const rising = bass - before > 0.035;
			if (heard && rising && bass > mean * 1.22 + 0.05 && since > 0.27) {
				land(now, true);
			} else if (since > pulse.every * (heard ? 1.9 : 1)) {
				// keep time through a breakdown
				land(now, false);
			}
			before = bass;
			recent[cursor] = bass;
			cursor = (cursor + 1) % recent.length;
		}
	};
}
