import { ApiError, messageOf, type Client, type SpokenLine } from "./client";
import { microphoneProblems, problemOf, watchLevel } from "./use-microphone";

export type CallState =
  | { step: "ready" }
  | { step: "connecting" | "reconnecting" }
  | { step: "live"; tutorSpeaking: boolean; muted: boolean }
  | { step: "paused" }
  | { step: "time_up" }
  | { step: "problem"; code: string; message: string };

type Events = {
  onState: (state: CallState) => void;
  onLine: (line: { id: string; role: "student" | "tutor"; text: string; position: number }) => void;
  onTutorLevel: (level: number) => void;
  onStudentLevel: (level: number) => void;
  onSecondsLeft: (seconds: number) => void;
};

type SaidLine = { role: "student" | "tutor"; text: string; position: number; saved: boolean };

const MOST_RECONNECTS = 3;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * One live voice conversation. The sound travels directly between this browser and OpenAI
 * (WebRTC). Our backend starts the call, so the OpenAI key never reaches the browser.
 * Event names: https://developers.openai.com/api/docs/guides/realtime-webrtc
 */
export class LiveCall {
  private state: CallState = { step: "ready" };
  private peer: RTCPeerConnection | null = null;
  private channel: RTCDataChannel | null = null;
  private microphone: MediaStream | null = null;
  private speaker = new Audio();
  private cleanups: (() => void)[] = [];
  private attempt = 0;
  private reconnects = 0;
  private muted = false;
  private tutorSpeaking = false;
  private position = 0;
  private lines = new Map<string, SaidLine>();
  private unsaved: SpokenLine[] = [];
  private saving: Promise<void> = Promise.resolve();

  constructor(
    private api: Client,
    private id: string,
    private events: Events,
  ) {}

  private show(state: CallState) {
    this.state = state;
    this.events.onState(state);
  }

  private showLive() {
    this.show({ step: "live", tutorSpeaking: this.tutorSpeaking, muted: this.muted });
  }

  /** Starts, or continues after a pause. Must come from a button press, so sound may play. */
  start() {
    this.reconnects = 0;
    return this.connect("connecting");
  }

  private async connect(step: "connecting" | "reconnecting") {
    const attempt = ++this.attempt;
    const stillWanted = () => attempt === this.attempt;
    this.show({ step });
    try {
      if (!navigator.mediaDevices) throw new DOMException("", "NotSupportedError");
      const microphone = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      if (!stillWanted()) return microphone.getTracks().forEach((track) => track.stop());
      this.microphone = microphone;
    } catch (error) {
      if (!stillWanted()) return;
      const problem = problemOf(error);
      return this.show({ step: "problem", code: `microphone_${problem}`, message: microphoneProblems[problem]! });
    }

    try {
      const peer = new RTCPeerConnection();
      this.peer = peer;
      const [track] = this.microphone.getAudioTracks();
      track.enabled = !this.muted;
      peer.addTrack(track, this.microphone);
      this.cleanups.push(watchLevel(this.microphone, this.events.onStudentLevel));
      track.addEventListener("ended", () => {
        if (stillWanted()) void this.fail("microphone_missing", microphoneProblems.missing!);
      });
      peer.addEventListener("track", ({ streams, track: tutor }) => {
        const stream = streams[0] ?? new MediaStream([tutor]);
        this.speaker.srcObject = stream;
        void this.speaker.play().catch(() => {});
        this.cleanups.push(watchLevel(stream, this.events.onTutorLevel));
      });
      peer.addEventListener("connectionstatechange", () => {
        if (stillWanted()) void this.watchConnection(peer);
      });

      const channel = peer.createDataChannel("oai-events");
      this.channel = channel;
      channel.addEventListener("message", ({ data }) => {
        if (stillWanted()) this.receive(JSON.parse(data));
      });
      const opened = new Promise<void>((resolve, reject) => {
        channel.addEventListener("open", () => resolve());
        setTimeout(() => reject(new ApiError("no_connection", "")), 20_000);
      });
      opened.catch(() => {}); // It is awaited below. This avoids a warning if we stop earlier.

      await peer.setLocalDescription(await peer.createOffer());
      const answer = await this.api.startCall(this.id, peer.localDescription!.sdp);
      if (!stillWanted()) {
        await this.api.leaveCall(this.id);
        return;
      }
      await peer.setRemoteDescription({ type: "answer", sdp: answer.sdp });
      this.position = Math.max(this.position, answer.next_position);
      this.countDown(answer.seconds);
      await opened;
      if (!stillWanted()) return;
      this.tutorSpeaking = false;
      this.showLive();
      // The tutor speaks first.
      channel.send(JSON.stringify({ type: "response.create" }));
    } catch (error) {
      if (!stillWanted()) return;
      const lost = error instanceof ApiError && ["offline", "too_slow", "no_connection"].includes(error.code);
      if (step === "reconnecting" && lost) return this.reconnect();
      if (error instanceof ApiError && error.code !== "no_connection") {
        if (error.code === "time_is_up") {
          await this.hangUp();
          return this.show({ step: "time_up" });
        }
        return this.fail(error.code, messageOf(error));
      }
      return this.fail(
        "no_connection",
        "The voice connection could not start. Some networks block it. You can use push to talk instead.",
      );
    }
  }

  private async watchConnection(peer: RTCPeerConnection) {
    if (peer.connectionState === "connected") this.reconnects = 0;
    if (peer.connectionState === "disconnected") await wait(4000); // Often comes back by itself.
    if (peer !== this.peer || !["disconnected", "failed"].includes(peer.connectionState)) return;
    await this.reconnect();
  }

  private async reconnect() {
    if (this.reconnects >= MOST_RECONNECTS) {
      return this.fail("no_connection", "The connection was lost. Check your internet, then continue.");
    }
    this.reconnects += 1;
    this.show({ step: "reconnecting" });
    const attempt = this.attempt + 1;
    await this.hangUp();
    await wait(1000 * this.reconnects);
    if (this.attempt === attempt) await this.connect("reconnecting");
  }

  private countDown(seconds: number) {
    const end = Date.now() + seconds * 1000;
    const tick = () => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      this.events.onSecondsLeft(left);
      if (left === 0) void this.hangUp().then(() => this.show({ step: "time_up" }));
    };
    const timer = setInterval(tick, 500);
    this.cleanups.push(() => clearInterval(timer));
    tick();
  }

  // What was said -------------------------------------------------------------------------

  /** OpenAI announces each line in the right order. Its words arrive later, in any order. */
  private line(id: string, role: "student" | "tutor") {
    let line = this.lines.get(id);
    if (!line) {
      line = { role, text: "", position: this.position++, saved: false };
      this.lines.set(id, line);
    }
    return line;
  }

  private keep(id: string, line: SaidLine) {
    if (line.saved) return;
    line.saved = true;
    const content = line.text.trim().slice(0, 8000);
    this.unsaved.push({ client_id: id, role: line.role, content, position: line.position });
  }

  private write(id: string, role: "student" | "tutor", text: string, finished: boolean) {
    const line = this.line(id, role);
    line.text = text;
    if (!text.trim()) return;
    this.events.onLine({ id, role, text, position: line.position });
    if (finished) {
      this.keep(id, line);
      void this.save();
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the shape depends on the event
  private receive(event: any) {
    switch (event.type) {
      case "conversation.item.added":
        if (event.item?.type === "message" && event.item.role !== "system") {
          this.line(event.item.id, event.item.role === "user" ? "student" : "tutor");
        }
        break;
      case "conversation.item.input_audio_transcription.delta": {
        const line = this.line(event.item_id, "student");
        this.write(event.item_id, "student", line.text + (event.delta ?? ""), false);
        break;
      }
      case "conversation.item.input_audio_transcription.completed":
        this.write(event.item_id, "student", event.transcript, true);
        break;
      case "response.output_audio_transcript.delta": {
        const line = this.line(event.item_id, "tutor");
        this.write(event.item_id, "tutor", line.text + event.delta, false);
        break;
      }
      case "response.output_audio_transcript.done":
        this.write(event.item_id, "tutor", event.transcript, true);
        break;
      case "output_audio_buffer.started":
        this.tutorSpeaking = true;
        this.showLive();
        break;
      case "output_audio_buffer.stopped":
      case "output_audio_buffer.cleared":
        this.tutorSpeaking = false;
        this.showLive();
        break;
      case "error":
        console.warn("The live tutor reported a problem:", event.error?.code ?? event.error?.type);
        break;
    }
  }

  /** Saves finished lines one batch at a time. Lines that fail are sent again next time. */
  private save() {
    this.saving = this.saving.then(async () => {
      const batch = this.unsaved.slice(0, 50);
      if (!batch.length) return;
      try {
        await this.api.saveLines(this.id, batch);
        this.unsaved = this.unsaved.filter((line) => !batch.includes(line));
      } catch {
        // Kept in "unsaved". The next line, or the end of the call, tries again.
      }
    });
    return this.saving;
  }

  // Buttons ---------------------------------------------------------------------------------

  setMuted(muted: boolean) {
    this.muted = muted;
    this.microphone?.getAudioTracks().forEach((track) => (track.enabled = !muted));
    if (this.state.step === "live") this.showLive();
  }

  async pause() {
    await this.hangUp();
    this.show({ step: "paused" });
  }

  private async fail(code: string, message: string) {
    await this.hangUp();
    this.show({ step: "problem", code, message });
  }

  /** Ends the call, turns off the microphone, and keeps everything that was said. */
  async hangUp() {
    this.attempt += 1;
    const connected = this.peer !== null;
    this.cleanups.forEach((clean) => clean());
    this.cleanups = [];
    this.channel?.close();
    this.peer?.close();
    this.microphone?.getTracks().forEach((track) => track.stop());
    this.speaker.srcObject = null;
    this.peer = this.channel = this.microphone = null;
    // An interrupted line has words but never got its "done" event.
    for (const [id, line] of this.lines) {
      if (line.role === "tutor" && line.text.trim()) this.keep(id, line);
    }
    this.lines.clear();
    if (!connected) return;
    await this.save();
    await this.api.leaveCall(this.id).catch(() => {});
  }
}
