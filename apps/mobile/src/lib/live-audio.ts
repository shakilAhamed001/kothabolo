import { NativeModule, requireOptionalNativeModule } from 'expo';
import { requestRecordingPermissionsAsync } from 'expo-audio';

import { ApiError } from './client';
import type { CallSound, SoundEvents } from './live-call';

type CallAudioEvents = {
  onSound: (event: { sound: string }) => void;
  onStudentLevel: (event: { level: number }) => void;
  onTutorLevel: (event: { level: number }) => void;
  onSpeaking: (event: { speaking: boolean }) => void;
  onLost: () => void;
};

declare class CallAudio extends NativeModule<CallAudioEvents> {
  start(): Promise<void>;
  setMuted(muted: boolean): void;
  play(sound: string): void;
  silence(): void;
  stop(): void;
}

/** Our own Android code, in modules/call-audio. Expo Go does not have it. */
const phone = requireOptionalNativeModule<CallAudio>('CallAudio');
export const canTalkLive = phone !== null;

/** The microphone and the loudspeaker of the phone during a live call. */
export class LiveAudio implements CallSound {
  private listening = false;
  private opened = false;
  private subscriptions: { remove: () => void }[] = [];

  constructor(private events: SoundEvents) {}

  async open() {
    if (!phone) throw new ApiError('no_live_voice', 'Live voice needs the installed KothaBolo app.');
    const { granted } = await requestRecordingPermissionsAsync();
    if (!granted) {
      throw new ApiError(
        'microphone_blocked',
        'The microphone is not allowed. Open the settings, choose Permissions, then allow Microphone.'
      );
    }
    this.subscriptions = [
      phone.addListener('onSound', ({ sound }) => {
        if (this.listening) this.events.onSound(sound);
      }),
      phone.addListener('onStudentLevel', ({ level }) => this.events.onStudentLevel(level)),
      phone.addListener('onTutorLevel', ({ level }) => this.events.onTutorLevel(level)),
      phone.addListener('onSpeaking', ({ speaking }) => this.events.onSpeaking(speaking)),
      phone.addListener('onLost', () =>
        this.events.onLost('The microphone stopped, for example because of a phone call. Try again when you are ready.')
      ),
    ];
    this.opened = true;
    try {
      await phone.start();
    } catch {
      this.close();
      throw new ApiError('microphone_failed', 'The microphone could not start. Close other apps that use it, then try again.');
    }
  }

  async listen() {
    this.listening = true;
  }

  setMuted(muted: boolean) {
    phone?.setMuted(muted);
  }

  play(sound: string) {
    phone?.play(sound);
  }

  silence() {
    phone?.silence();
  }

  close() {
    if (!this.opened) return;
    this.opened = false;
    this.subscriptions.forEach((subscription) => subscription.remove());
    phone?.stop();
  }
}
