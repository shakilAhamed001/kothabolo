import * as Speech from 'expo-speech';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { speechLanguage } from './practice';
import { useMe } from './session';

/** Reads English aloud with the phone's own voice, in the student's accent and speed. */
export function useSpeech() {
  const [{ preferences }] = useMe();
  const { accent, speed } = preferences;
  const [speaking, setSpeaking] = useState(false);

  const stop = useCallback(() => {
    void Speech.stop();
    setSpeaking(false);
  }, []);

  const say = useCallback(
    (text: string) => {
      void Speech.stop();
      setSpeaking(true);
      const done = () => setSpeaking(false);
      Speech.speak(text, {
        language: speechLanguage[accent],
        rate: speed,
        onDone: done,
        onStopped: done,
        onError: done,
      });
    },
    [accent, speed]
  );

  // Leaving the screen stops the voice.
  useFocusEffect(useCallback(() => stop, [stop]));
  return { speaking, say, stop };
}
