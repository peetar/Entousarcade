/**
 * Procedural chill lo-fi background music synthesizer using Web Audio API.
 * Zero external audio files needed — works offline on school Chromebooks!
 */

class ChillMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timer: number | null = null;
  private isPlaying = false;
  private step = 0;
  private volume = 0.25;

  // Warm jazzy lo-fi chord progression (Fmaj7 -> Em7 -> Dm7 -> Cmaj7)
  private chords: number[][] = [
    [174.61, 220.0, 261.63, 329.63], // Fmaj7
    [164.81, 196.0, 246.94, 293.66], // Em7
    [146.83, 174.61, 220.0, 261.63], // Dm7
    [130.81, 164.81, 196.0, 246.94], // Cmaj7
  ];

  // Gentle pentatonic sparkle notes
  private melody: number[] = [523.25, 587.33, 659.25, 783.99, 659.25, 523.25, 440.0, 392.0];

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume * 0.35;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playPadChord(freqs: number[], durationSec: number) {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master) return;

    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(950, now);
    filter.connect(master);

    freqs.forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.14, now + 0.45);
      gain.gain.exponentialRampToValueAtTime(0.08, now + durationSec - 0.5);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      osc.connect(gain);
      gain.connect(filter);
      osc.start(now);
      osc.stop(now + durationSec + 0.05);
    });
  }

  private playBellNote(freq: number) {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.1, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);

    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + 1.15);
  }

  start(volume?: number) {
    if (typeof volume === "number") this.setVolume(volume);
    if (this.isPlaying) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.isPlaying = true;
    const tick = () => {
      if (!this.isPlaying) return;
      if (this.step % 2 === 0) {
        const chordIdx = Math.floor(this.step / 2) % this.chords.length;
        this.playPadChord(this.chords[chordIdx], 3.2);
      }
      if (this.step % 2 === 1 || Math.random() > 0.45) {
        const note = this.melody[this.step % this.melody.length];
        this.playBellNote(note);
      }
      this.step += 1;
    };

    tick();
    this.timer = window.setInterval(tick, 1600);
  }

  stop() {
    this.isPlaying = false;
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.volume * 0.35,
        this.ctx.currentTime,
        0.08
      );
    }
  }
}

export const chillMusic = new ChillMusicEngine();
