"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type MicrophoneState = "off" | "asking" | "on" | "blocked" | "missing" | "failed";

/** Quiet rooms stay below this. Normal speech goes well above it. */
const HEARD_LEVEL = 0.25;

/**
 * Listens to the microphone and reports how loud it is, from 0 to 1.
 * The sound stays in the browser: it is never recorded or sent.
 */
export function useMicrophone(onLevel: (level: number) => void) {
  const [state, setState] = useState<MicrophoneState>("off");
  const [heard, setHeard] = useState(false);
  const release = useRef<(() => void) | null>(null);
  const attempt = useRef(0);

  const stop = useCallback(() => {
    attempt.current += 1;
    release.current?.();
    release.current = null;
    setState("off");
  }, []);

  const start = useCallback(async () => {
    const thisAttempt = ++attempt.current;
    release.current?.();
    release.current = null;
    setHeard(false);
    // Browsers only offer the microphone on https:// pages and on localhost.
    if (!navigator.mediaDevices) return setState("failed");
    setState("asking");

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (error) {
      if (thisAttempt !== attempt.current) return;
      const name = error instanceof DOMException ? error.name : "";
      return setState(name === "NotAllowedError" ? "blocked" : name === "NotFoundError" ? "missing" : "failed");
    }
    const stopTracks = () => stream.getTracks().forEach((track) => track.stop());
    // The student may have left or pressed Stop while the browser was asking.
    if (thisAttempt !== attempt.current) return stopTracks();

    const audio = new AudioContext();
    const analyser = audio.createAnalyser();
    audio.createMediaStreamSource(stream).connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    let frame = 0;
    let smooth = 0;

    const measure = () => {
      analyser.getFloatTimeDomainData(samples);
      const loudness = Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
      smooth = Math.max(Math.min(1, loudness * 6), smooth * 0.9);
      onLevel(smooth);
      if (smooth > HEARD_LEVEL) setHeard(true);
      frame = requestAnimationFrame(measure);
    };

    release.current = () => {
      cancelAnimationFrame(frame);
      stopTracks();
      void audio.close();
      onLevel(0);
    };
    // For example, the headset was unplugged.
    stream.getAudioTracks()[0].addEventListener("ended", () => {
      if (thisAttempt === attempt.current) {
        stop();
        setState("missing");
      }
    });
    setState("on");
    measure();
  }, [onLevel, stop]);

  // Turns the microphone off when the student leaves the page.
  useEffect(() => stop, [stop]);

  return { state, heard, start, stop };
}
