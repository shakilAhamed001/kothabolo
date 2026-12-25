"use client";

import { useCallback, useEffect, useState } from "react";
import { speechLanguage, type Preferences } from "./practice";

/** Reads English aloud with the voice that the browser or computer already has. */
export function speak(text: string, { accent, speed }: Pick<Preferences, "accent" | "speed">, onEnd?: () => void) {
  if (!("speechSynthesis" in window)) return onEnd?.();
  window.speechSynthesis.cancel();
  const language = speechLanguage[accent];
  const speech = new SpeechSynthesisUtterance(text);
  speech.lang = language;
  speech.rate = speed;
  const voices = window.speechSynthesis.getVoices();
  const sameLanguage = (code: string) => code.replace("_", "-") === language;
  speech.voice =
    voices.find(({ lang }) => sameLanguage(lang)) ?? voices.find(({ lang }) => lang.startsWith("en")) ?? null;
  speech.onend = speech.onerror = () => onEnd?.();
  window.speechSynthesis.speak(speech);
}

export const stopSpeaking = () => {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
};

export function useSpeech(settings: Pick<Preferences, "accent" | "speed">) {
  const { accent, speed } = settings;
  const [speaking, setSpeaking] = useState(false);
  const say = useCallback(
    (text: string) => {
      setSpeaking(true);
      speak(text, { accent, speed }, () => setSpeaking(false));
    },
    [accent, speed],
  );
  const stop = useCallback(() => {
    stopSpeaking();
    setSpeaking(false);
  }, []);
  useEffect(() => stopSpeaking, []);
  return { speaking, say, stop };
}
