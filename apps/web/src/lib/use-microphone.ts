"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Recording } from "./client";

export type MicrophoneState = "off" | "asking" | "on" | "blocked" | "missing" | "failed";

/** What to tell the student when the microphone cannot start. */
export const microphoneProblems: Partial<Record<MicrophoneState, string>> = {
  blocked:
    "The microphone is blocked. Select the icon beside the web address, allow the microphone, then try again.",
  missing: "No microphone was found. Connect one, then try again.",
  failed: "The microphone could not start. Close other apps that use it, then try again.",
};

/** Quiet rooms stay below this. Normal speech goes well above it. */
const HEARD_LEVEL = 0.25;
export const LONGEST_RECORDING = 120;

export function problemOf(error: unknown): MicrophoneState {
  const name = error instanceof DOMException ? error.name : "";
  return name === "NotAllowedError" ? "blocked" : name === "NotFoundError" ? "missing" : "failed";
}

/** Measures how loud a sound is, from 0 to 1, until the returned function is called. */
export function watchLevel(source: AudioNode, onLevel: (level: number) => void) {
  const analyser = source.context.createAnalyser();
  source.connect(analyser);
  const samples = new Float32Array(analyser.fftSize);
  let frame = 0;
  let smooth = 0;
  const measure = () => {
    analyser.getFloatTimeDomainData(samples);
    const loudness = Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
    smooth = Math.max(Math.min(1, loudness * 6), smooth * 0.9);
    onLevel(smooth);
    frame = requestAnimationFrame(measure);
  };
  measure();
  return () => {
    cancelAnimationFrame(frame);
    source.disconnect(analyser);
    onLevel(0);
  };
}

/** Browsers record in different formats. The backend accepts all of these. */
const formats = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"];

/**
 * Uses the microphone and reports how loud it is, from 0 to 1.
 * With "record", finish() returns what was said. Without it, the sound stays in the browser.
 */
export function useMicrophone(onLevel: (level: number) => void, record = false) {
  const [state, setState] = useState<MicrophoneState>("off");
  const [heard, setHeard] = useState(false);
  const release = useRef<(() => void) | null>(null);
  const recorder = useRef<{ media: MediaRecorder; parts: Blob[]; started: number } | null>(null);
  const attempt = useRef(0);

  const stop = useCallback(() => {
    attempt.current += 1;
    release.current?.();
    release.current = null;
    recorder.current = null;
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
      if (thisAttempt === attempt.current) setState(problemOf(error));
      return;
    }
    const stopTracks = () => stream.getTracks().forEach((track) => track.stop());
    // The student may have left or pressed Stop while the browser was asking.
    if (thisAttempt !== attempt.current) return stopTracks();

    const audio = new AudioContext();
    const stopWatching = watchLevel(audio.createMediaStreamSource(stream), (level) => {
      onLevel(level);
      if (level > HEARD_LEVEL) setHeard(true);
    });
    release.current = () => {
      stopWatching();
      void audio.close();
      stopTracks();
    };
    // For example, the headset was unplugged.
    stream.getAudioTracks()[0].addEventListener("ended", () => {
      if (thisAttempt === attempt.current) {
        stop();
        setState("missing");
      }
    });
    if (record) {
      const mimeType = formats.find((format) => MediaRecorder.isTypeSupported(format));
      const media = new MediaRecorder(stream, { mimeType });
      const parts: Blob[] = [];
      media.addEventListener("dataavailable", ({ data }) => parts.push(data));
      media.start();
      recorder.current = { media, parts, started: performance.now() };
    }
    setState("on");
  }, [onLevel, record, stop]);

  /** Stops the microphone and returns the recording, or null if there is none. */
  const finish = useCallback(async (): Promise<Recording | null> => {
    const current = recorder.current;
    if (!current) return null;
    const { media, parts, started } = current;
    const seconds = (performance.now() - started) / 1000;
    recorder.current = null;
    if (media.state !== "inactive") {
      const stopped = new Promise((resolve) => media.addEventListener("stop", resolve, { once: true }));
      media.stop();
      await stopped;
    }
    stop();
    return { audio: new Blob(parts, { type: media.mimeType }), seconds };
  }, [stop]);

  // Turns the microphone off when the student leaves the page.
  useEffect(() => stop, [stop]);

  return { state, heard, start, stop, finish };
}
