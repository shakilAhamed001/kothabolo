import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from 'expo-audio';
import { File } from 'expo-file-system';
import { useFocusEffect } from 'expo-router';
import * as Speech from 'expo-speech';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import type { Recording } from './client';

export type RecorderState = 'off' | 'asking' | 'on' | 'blocked' | 'failed';

export const LONGEST_RECORDING = 120;

// Clear speech in a small file: one channel, 64 kbit per second, in an m4a file on the phone.
const options = { ...RecordingPresets.HIGH_QUALITY, numberOfChannels: 1, bitRate: 64_000 };

async function readRecording(uri: string): Promise<Recording['audio']> {
  if (Platform.OS === 'web') return (await fetch(uri)).blob();
  const file = new File(uri);
  const bytes = await file.bytes();
  file.delete(); // The phone keeps no recordings either.
  return { name: 'speech.m4a', type: 'audio/mp4', bytes: async () => bytes };
}

/** Records what the student says. The microphone turns off when the screen closes. */
export function useRecorder() {
  const recorder = useAudioRecorder(options);
  const [state, setState] = useState<RecorderState>('off');
  const [seconds, setSeconds] = useState(0);
  const started = useRef<number | null>(null);

  const stopMicrophone = useCallback(async () => {
    if (started.current === null) return null;
    const length = (Date.now() - started.current) / 1000;
    started.current = null;
    setState('off');
    await recorder.stop();
    // Lets the tutor's voice come out of the loudspeaker again.
    await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
    return length;
  }, [recorder]);

  const start = useCallback(async () => {
    void Speech.stop(); // Otherwise the microphone would hear the tutor.
    setState('asking');
    try {
      const { granted } = await requestRecordingPermissionsAsync();
      if (!granted) return setState('blocked');
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      started.current = Date.now();
      setSeconds(0);
      setState('on');
    } catch {
      setState('failed');
    }
  }, [recorder]);

  /** Stops and returns what was said. */
  const finish = useCallback(async (): Promise<Recording | null> => {
    try {
      const length = await stopMicrophone();
      if (length === null || !recorder.uri) return null;
      return { audio: await readRecording(recorder.uri), seconds: length };
    } catch {
      setState('failed');
      return null;
    }
  }, [recorder, stopMicrophone]);

  const cancel = useCallback(() => {
    stopMicrophone().catch(() => {});
  }, [stopMicrophone]);

  useEffect(() => {
    if (state !== 'on') return;
    const timer = setInterval(() => {
      if (started.current !== null) setSeconds((Date.now() - started.current) / 1000);
    }, 250);
    return () => clearInterval(timer);
  }, [state]);

  useFocusEffect(useCallback(() => cancel, [cancel]));

  return { state, seconds, start, finish, cancel };
}
