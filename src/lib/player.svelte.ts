import type { Track } from "./data/site";

// One song at a time: a single audio element shared by the whole page.
// Previews are the 30-second clips Apple publishes for each release.
class Player {
  current = $state<Track | null>(null);
  playing = $state(false);
  progress = $state(0);
  elapsed = $state(0);
  failed = $state(false);
  volume = $state(1);
  // Counts previews that played to the end, so a page can queue the next one.
  finished = $state(0);

  #audio: HTMLAudioElement | null = null;
  #context: AudioContext | null = null;
  #analyser: AnalyserNode | null = null;
  #bins: Uint8Array<ArrayBuffer> | null = null;

  #ensure(): HTMLAudioElement {
    if (this.#audio) return this.#audio;
    const audio = new Audio();
    audio.preload = "none";
    // Apple serves the previews with open CORS headers, which lets the
    // visual variants read the signal (see `level()`).
    audio.crossOrigin = "anonymous";
    audio.volume = this.volume;
    audio.addEventListener("timeupdate", () => {
      this.elapsed = audio.currentTime;
      this.progress = audio.duration ? audio.currentTime / audio.duration : 0;
    });
    audio.addEventListener("play", () => (this.playing = true));
    audio.addEventListener("pause", () => (this.playing = false));
    audio.addEventListener("ended", () => {
      this.playing = false;
      this.progress = 0;
      this.finished++;
    });
    audio.addEventListener("error", () => {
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

  // Starts `track` from the top (or resumes it), never pauses.
  async play(track: Track) {
    if (!this.isPlaying(track)) await this.toggle(track);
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
    } catch (error) {
      // A newer play or pause interrupting this one is not a failure.
      if (error instanceof DOMException && error.name === "AbortError") return;
      this.playing = false;
      this.failed = true;
    }
  }

  pause() {
    this.#audio?.pause();
  }

  setVolume(value: number) {
    this.volume = Math.max(0, Math.min(1, value));
    if (this.#audio) this.#audio.volume = this.volume;
  }

  // Turns on signal analysis. Call from a click or key handler, since
  // browsers only start an AudioContext after a gesture.
  listen() {
    if (this.#analyser) {
      void this.#context?.resume();
      return;
    }
    try {
      const audio = this.#ensure();
      const context = new AudioContext();
      const analyser = context.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.82;
      context.createMediaElementSource(audio).connect(analyser);
      analyser.connect(context.destination);
      this.#context = context;
      this.#analyser = analyser;
      this.#bins = new Uint8Array(analyser.frequencyBinCount);
    } catch {
      // No Web Audio: playback still works, visuals fall back to idle.
    }
  }

  // Loudness of what is playing right now, 0 to 1. `band` picks the low,
  // middle or high third of the spectrum.
  level(band: "all" | "low" | "mid" | "high" = "all"): number {
    if (!this.#analyser || !this.#bins || !this.playing) return 0;
    this.#analyser.getByteFrequencyData(this.#bins);
    const n = this.#bins.length;
    const [from, to] =
      band === "low"
        ? [0, n * 0.12]
        : band === "mid"
          ? [n * 0.12, n * 0.45]
          : band === "high"
            ? [n * 0.45, n]
            : [0, n * 0.6];
    let sum = 0;
    let count = 0;
    for (let i = Math.floor(from); i < to; i++) {
      sum += this.#bins[i];
      count++;
    }
    return count ? sum / count / 255 : 0;
  }

  // The current spectrum as `size` bars, 0 to 1 each.
  spectrum(size: number): number[] {
    const out = new Array<number>(size).fill(0);
    if (!this.#analyser || !this.#bins || !this.playing) return out;
    this.#analyser.getByteFrequencyData(this.#bins);
    const usable = Math.floor(this.#bins.length * 0.7);
    for (let i = 0; i < size; i++) {
      const a = Math.floor((i / size) * usable);
      const b = Math.max(a + 1, Math.floor(((i + 1) / size) * usable));
      let sum = 0;
      for (let j = a; j < b; j++) sum += this.#bins[j];
      out[i] = sum / (b - a) / 255;
    }
    return out;
  }

  close() {
    this.#audio?.pause();
    this.current = null;
    this.progress = 0;
    this.elapsed = 0;
    this.failed = false;
  }
}

export const player = new Player();
