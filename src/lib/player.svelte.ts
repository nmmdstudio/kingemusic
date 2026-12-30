import type { Track } from './data/site';

// One song at a time: a single audio element shared by the whole page.
// Previews are the 30-second clips Apple publishes for each release.
class Player {
	current = $state<Track | null>(null);
	playing = $state(false);
	progress = $state(0);
	failed = $state(false);

	#audio: HTMLAudioElement | null = null;

	#ensure(): HTMLAudioElement {
		if (this.#audio) return this.#audio;
		const audio = new Audio();
		audio.preload = 'none';
		audio.addEventListener('timeupdate', () => {
			this.progress = audio.duration ? audio.currentTime / audio.duration : 0;
		});
		audio.addEventListener('play', () => (this.playing = true));
		audio.addEventListener('pause', () => (this.playing = false));
		audio.addEventListener('ended', () => {
			this.playing = false;
			this.progress = 0;
		});
		audio.addEventListener('error', () => {
			this.playing = false;
			this.failed = true;
		});
		this.#audio = audio;
		return audio;
	}

	isCurrent(track: Track): boolean {
		return this.current?.slug === track.slug;
	}

	isPlaying(track: Track): boolean {
		return this.playing && this.isCurrent(track);
	}

	async toggle(track: Track) {
		const audio = this.#ensure();
		if (this.isCurrent(track)) {
			if (audio.paused) await this.#play(audio);
			else audio.pause();
			return;
		}
		this.current = track;
		this.progress = 0;
		this.failed = !track.preview;
		if (!track.preview) {
			audio.pause();
			return;
		}
		audio.src = track.preview;
		await this.#play(audio);
	}

	async #play(audio: HTMLAudioElement) {
		try {
			await audio.play();
			this.failed = false;
		} catch {
			this.playing = false;
			this.failed = true;
		}
	}

	pause() {
		this.#audio?.pause();
	}

	close() {
		this.#audio?.pause();
		this.current = null;
		this.progress = 0;
		this.failed = false;
	}
}

export const player = new Player();
