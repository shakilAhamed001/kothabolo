import { ApiError, messageOf, type Client, type SpokenLine } from "./client";
import { LiveAudio } from "./live-audio";
import { microphoneProblems, problemOf } from "./use-microphone";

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

type SaidLine = { id: string; role: "student" | "tutor"; text: string; position: number };
/** What the student said, and the tutor's answer to it. */
type Turn = { student: SaidLine; tutor: SaidLine };

/** The parts of Gemini's messages that KothaBolo uses. https://ai.google.dev/api/live */
type ServerMessage = {
  setupComplete?: object;
  serverContent?: {
    modelTurn?: { parts?: { inlineData?: { data: string } }[] };
    inputTranscription?: { text?: string };
    outputTranscription?: { text?: string };
    interrupted?: boolean;
    turnComplete?: boolean;
  };
};

const MOST_RECONNECTS = 3;
/** About five seconds of sound that could not be sent. The connection is as good as gone then. */
const MOST_WAITING_BYTES = 220_000;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * One live voice conversation. The sound travels directly between this browser and Google's
 * Gemini Live. Our backend makes a pass that works for one call, so the key never gets here.
 */
export class LiveCall {
  private state: CallState = { step: "ready" };
  private socket: WebSocket | null = null;
  private audio: LiveAudio | null = null;
  private microphone: MediaStream | null = null;
  /** Did we ask the backend for a call that it still counts? */
  private counting = false;
  private cleanups: (() => void)[] = [];
  private attempt = 0;
  private reconnects = 0;
  private muted = false;
  private tutorSpeaking = false;
  private position = 0;
  private turn: Turn | null = null;
  private interrupted = false;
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
      const [track] = this.microphone.getAudioTracks();
      track.enabled = !this.muted;
      track.addEventListener("ended", () => {
        if (stillWanted()) void this.fail("microphone_missing", microphoneProblems.missing!);
      });
      this.counting = true;
      const call = await this.api.startCall(this.id);
      if (!stillWanted()) {
        await this.api.leaveCall(this.id);
        return;
      }
      this.position = Math.max(this.position, call.next_position);
      this.countDown(call.seconds);

      this.tutorSpeaking = false;
      const audio = new LiveAudio({
        onSound: (data) => {
          if (stillWanted()) this.sendSound(data);
        },
        onSpeaking: (speaking) => {
          this.tutorSpeaking = speaking;
          if (stillWanted() && this.state.step === "live") this.showLive();
        },
        onStudentLevel: this.events.onStudentLevel,
        onTutorLevel: this.events.onTutorLevel,
      });
      this.audio = audio;
      await this.open(call.address, call.model, stillWanted);
      if (!stillWanted()) return;
      this.showLive();
      await audio.listen(this.microphone);
      // The tutor speaks first.
      this.send({ realtimeInput: { text: "(The student is ready.)" } });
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

  /** Opens the connection to Gemini, and is done when Gemini is ready to listen. */
  private open(address: string, model: string, stillWanted: () => boolean) {
    return new Promise<void>((resolve, reject) => {
      const socket = new WebSocket(address);
      socket.binaryType = "arraybuffer";
      this.socket = socket;
      let ready = false;
      const tooLong = setTimeout(() => reject(new ApiError("no_connection", "")), 20_000);
      this.cleanups.push(() => clearTimeout(tooLong));

      // The rules of the call are inside the pass. Gemini only wants to see a first message.
      socket.addEventListener("open", () => this.send({ setup: { model } }));
      socket.addEventListener("message", ({ data }) => {
        if (!stillWanted()) return;
        const message: ServerMessage = JSON.parse(typeof data === "string" ? data : new TextDecoder().decode(data));
        if (message.setupComplete) {
          ready = true;
          clearTimeout(tooLong);
          resolve();
        }
        if (message.serverContent) this.receive(message.serverContent);
      });
      socket.addEventListener("close", ({ code, reason }) => {
        if (!stillWanted()) return;
        console.warn("The live tutor hung up:", code, reason);
        if (/quota|exhausted/i.test(reason)) {
          const message = "The free live voice is used up for now. You can type or use push to talk instead.";
          if (ready) void this.fail("voice_used_up", message);
          else reject(new ApiError("voice_used_up", message));
        } else if (ready) {
          void this.reconnect();
        } else {
          reject(new ApiError("no_connection", ""));
        }
      });
    });
  }

  private send(message: object) {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(message));
  }

  private sendSound(data: string) {
    if (this.socket && this.socket.bufferedAmount > MOST_WAITING_BYTES) return void this.reconnect();
    this.send({ realtimeInput: { audio: { mimeType: "audio/pcm;rate=16000", data } } });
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

  private newTurn(): Turn {
    const line = (role: SaidLine["role"]) => ({ id: crypto.randomUUID(), role, text: "", position: this.position++ });
    // The student's place comes first, because Gemini can send the two texts in any order.
    return { student: line("student"), tutor: line("tutor") };
  }

  private write(role: SaidLine["role"], words: string | undefined) {
    if (!words) return;
    this.turn ??= this.newTurn();
    const line = this.turn[role];
    line.text += words;
    if (line.text.trim()) this.events.onLine({ ...line });
  }

  private finishTurn() {
    if (!this.turn) return;
    for (const { id, role, text, position } of [this.turn.student, this.turn.tutor]) {
      const content = text.trim().slice(0, 8000);
      if (content) this.unsaved.push({ client_id: id, role, content, position });
    }
    this.turn = null;
    void this.save();
  }

  private receive(content: NonNullable<ServerMessage["serverContent"]>) {
    const sounds = content.modelTurn?.parts?.flatMap((part) => part.inlineData?.data ?? []) ?? [];
    // After "interrupted" comes a "turnComplete" for the same, already finished turn.
    if (sounds.length || content.outputTranscription?.text) {
      this.interrupted = false;
      this.reconnects = 0; // The tutor really answers, so the connection works.
    }
    // The student talks again while the end of the last answer is still playing.
    if (!this.turn && content.inputTranscription?.text) this.audio?.silence();

    this.write("student", content.inputTranscription?.text);
    this.write("tutor", content.outputTranscription?.text);
    sounds.forEach((sound) => this.audio?.play(sound));
    if (content.interrupted) {
      this.audio?.silence();
      this.finishTurn();
      this.interrupted = true;
    }
    if (content.turnComplete) {
      if (!this.interrupted) this.finishTurn();
      this.interrupted = false;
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
    const counting = this.counting;
    this.counting = false;
    this.cleanups.forEach((clean) => clean());
    this.cleanups = [];
    this.socket?.close();
    this.audio?.close();
    this.microphone?.getTracks().forEach((track) => track.stop());
    this.socket = this.audio = this.microphone = null;
    this.interrupted = false;
    this.finishTurn(); // Someone may have been in the middle of a sentence.
    if (!counting) return;
    await this.save();
    await this.api.leaveCall(this.id).catch(() => {});
  }
}
