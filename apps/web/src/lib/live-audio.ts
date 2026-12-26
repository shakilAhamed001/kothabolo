import { ApiError } from "./client";
import type { CallSound, SoundEvents } from "./live-call";
import { microphoneProblems, problemOf, watchLevel } from "./use-microphone";

/** Gemini sends 24,000 samples a second. */
const TUTOR_RATE = 24_000;

function toBase64(sound: ArrayBuffer) {
  return btoa(String.fromCharCode(...new Uint8Array(sound)));
}

function fromBase64(text: string) {
  const bytes = Uint8Array.from(atob(text), (letter) => letter.charCodeAt(0));
  return new Int16Array(bytes.buffer, 0, bytes.length >> 1);
}

/** The sound of a live call: sends the microphone and plays the tutor's voice. */
export class LiveAudio implements CallSound {
  private context = new AudioContext();
  private microphone: MediaStream | null = null;
  private closed = false;
  private tutor = this.context.createGain();
  private playing = new Set<AudioBufferSourceNode>();
  /** When the sound that is already waiting will be finished. */
  private end = 0;
  private quiet: ReturnType<typeof setTimeout> | undefined;
  private stopWatching: (() => void)[] = [];

  constructor(private events: SoundEvents) {
    this.tutor.connect(this.context.destination);
    this.stopWatching.push(watchLevel(this.tutor, events.onTutorLevel));
  }

  async open() {
    void this.context.resume();
    try {
      if (!navigator.mediaDevices) throw new DOMException("", "NotSupportedError");
      const microphone = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      this.microphone = microphone;
      if (this.closed) return this.stopMicrophone();
      microphone.getAudioTracks()[0].addEventListener("ended", () => this.events.onLost(microphoneProblems.missing!));
    } catch (error) {
      const problem = problemOf(error);
      throw new ApiError(`microphone_${problem}`, microphoneProblems[problem]!);
    }
  }

  async listen() {
    if (!this.microphone) return;
    await this.context.audioWorklet.addModule("/microphone-worklet.js");
    const source = this.context.createMediaStreamSource(this.microphone);
    const worklet = new AudioWorkletNode(this.context, "microphone", { numberOfOutputs: 0 });
    worklet.port.onmessage = ({ data }) => this.events.onSound(toBase64(data));
    source.connect(worklet);
    this.stopWatching.push(watchLevel(source, this.events.onStudentLevel));
  }

  setMuted(muted: boolean) {
    this.microphone?.getAudioTracks().forEach((track) => (track.enabled = !muted));
  }

  private stopMicrophone() {
    this.microphone?.getTracks().forEach((track) => track.stop());
  }

  play(sound: string) {
    const samples = fromBase64(sound);
    if (!samples.length) return;
    const buffer = this.context.createBuffer(1, samples.length, TUTOR_RATE);
    buffer.getChannelData(0).set(Float32Array.from(samples, (sample) => sample / 32768));
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.connect(this.tutor);
    // Each piece starts exactly where the last one ends. A short wait hides network hiccups.
    this.end = Math.max(this.end, this.context.currentTime + 0.08);
    source.start(this.end);
    this.end += buffer.duration;

    clearTimeout(this.quiet);
    if (!this.playing.size) this.events.onSpeaking(true);
    this.playing.add(source);
    source.onended = () => {
      if (!this.playing.delete(source) || this.playing.size) return;
      // The next piece may be a moment late. That is not the end of the sentence.
      this.quiet = setTimeout(() => this.events.onSpeaking(false), 250);
    };
  }

  /** The student interrupted, so the tutor stops at once. */
  silence() {
    clearTimeout(this.quiet);
    const wasPlaying = this.playing.size > 0;
    const sources = [...this.playing];
    this.playing.clear();
    sources.forEach((source) => source.stop());
    this.end = 0;
    if (wasPlaying) this.events.onSpeaking(false);
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    this.stopMicrophone();
    clearTimeout(this.quiet);
    this.playing.clear();
    this.stopWatching.forEach((stop) => stop());
    void this.context.close();
  }
}
