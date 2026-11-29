export interface AudioClockSource {
  seek: () => number;
  playing: () => boolean;
  rate: () => number;
}

const DRIFT_CORRECTION_TIME_CONSTANT_MS = 1000;
const STALL_THRESHOLD_MS = 120;

/**
 * Smoothly interpolates song playback time using performance.now() while staying
 * synchronized to the underlying audio clock to avoid Web Audio buffer quantum
 * jitter and integer-millisecond quantization.
 */
export class SongClock {
  private source: AudioClockSource;
  private now: () => number;

  public timeElapsed = 0;
  private lastPerfTime: number | null = null;
  private wasPlaying = false;
  private lastAudioTime = 0;
  private lastAudioChangePerfTime: number | null = null;

  constructor(
    source: AudioClockSource,
    now: () => number = () => performance.now(),
  ) {
    this.source = source;
    this.now = now;
  }

  public reset(timeElapsed?: number): number {
    const perfNow = this.now();
    const audioTime = this.source.seek() * 1000;

    this.timeElapsed = Math.max(0, timeElapsed ?? audioTime);
    this.lastPerfTime = perfNow;
    this.wasPlaying = this.source.playing();
    this.lastAudioTime = audioTime;
    this.lastAudioChangePerfTime = perfNow;

    return this.timeElapsed;
  }

  public pause(): void {
    this.wasPlaying = false;
    this.lastPerfTime = null;
    this.lastAudioChangePerfTime = null;
  }

  public update(): number {
    const perfNow = this.now();
    const audioTime = this.source.seek() * 1000;

    if (!this.source.playing()) {
      this.timeElapsed = Math.max(0, audioTime);
      this.lastPerfTime = perfNow;
      this.wasPlaying = false;
      this.lastAudioTime = audioTime;
      this.lastAudioChangePerfTime = perfNow;
      return this.timeElapsed;
    }

    if (
      !this.wasPlaying ||
      this.lastPerfTime === null ||
      this.lastAudioChangePerfTime === null
    ) {
      this.timeElapsed = Math.max(0, audioTime);
      this.lastPerfTime = perfNow;
      this.wasPlaying = true;
      this.lastAudioTime = audioTime;
      this.lastAudioChangePerfTime = perfNow;
      return this.timeElapsed;
    }

    if (audioTime !== this.lastAudioTime) {
      this.lastAudioTime = audioTime;
      this.lastAudioChangePerfTime = perfNow;
    }

    const dt = Math.max(0, perfNow - this.lastPerfTime);
    this.lastPerfTime = perfNow;

    // Hold at the audio position if the audio clock stalls (e.g. suspended context)
    if (perfNow - this.lastAudioChangePerfTime > STALL_THRESHOLD_MS) {
      this.timeElapsed = Math.max(0, audioTime);
      return this.timeElapsed;
    }

    const rawRate = this.source.rate();
    const rate = Number.isFinite(rawRate) && rawRate > 0 ? rawRate : 1;

    let time = this.timeElapsed + dt * rate;
    const diff = audioTime - time;
    const maxDrift = Math.max(20, STALL_THRESHOLD_MS * rate);

    if (Math.abs(diff) > maxDrift) {
      time = audioTime;
    } else {
      const alpha = 1 - Math.exp(-dt / DRIFT_CORRECTION_TIME_CONSTANT_MS);
      time = Math.max(this.timeElapsed, time + diff * alpha);
    }

    this.timeElapsed = Math.max(0, time);
    return this.timeElapsed;
  }
}
