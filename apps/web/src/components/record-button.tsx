"use client";

import { Mic, Square, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Recording } from "@/lib/client";
import { clock } from "@/lib/practice";
import { stopSpeaking } from "@/lib/speech";
import { LONGEST_RECORDING, microphoneProblems, useMicrophone } from "@/lib/use-microphone";
import { Button } from "./ui/button";
import { Problem } from "./ui/state";
import { Waveform } from "./waveform";

type Props = { label?: string; disabled?: boolean; onRecording: (recording: Recording) => void };

/** Press to speak, press again to send. */
export function RecordButton({ label = "Speak", disabled, onRecording }: Props) {
  const wave = useRef<HTMLDivElement>(null);
  const showLevel = useCallback((level: number) => {
    wave.current?.style.setProperty("--level", level.toFixed(3));
  }, []);
  const { state, start, stop, finish } = useMicrophone(showLevel, true);
  const [seconds, setSeconds] = useState(0);
  const recording = state === "on";

  const send = useCallback(async () => {
    const result = await finish();
    if (result) onRecording(result);
  }, [finish, onRecording]);

  useEffect(() => {
    if (!recording) return;
    const started = performance.now();
    const timer = setInterval(() => setSeconds((performance.now() - started) / 1000), 250);
    return () => {
      clearInterval(timer);
      setSeconds(0);
    };
  }, [recording]);

  const tooLong = recording && seconds >= LONGEST_RECORDING;
  useEffect(() => {
    if (tooLong) void Promise.resolve().then(send);
  }, [tooLong, send]);

  if (recording) {
    return (
      <div className="flex w-full flex-wrap items-center gap-2">
        <Button onClick={send} className="flex-1">
          <Square aria-hidden className="size-4 fill-current" /> Done
        </Button>
        <div className="flex items-center gap-3 px-2">
          <Waveform ref={wave} />
          <span className="tabular-nums">{clock(seconds)}</span>
        </div>
        <Button look="plain" aria-label="Cancel recording" onClick={stop} className="px-3">
          <X aria-hidden className="size-5" />
        </Button>
      </div>
    );
  }
  const problem = microphoneProblems[state];
  return (
    <div className="w-full space-y-3">
      {problem && <Problem>{problem}</Problem>}
      <Button
        className="w-full"
        disabled={disabled || state === "asking"}
        onClick={() => {
          stopSpeaking(); // Otherwise the microphone would hear the tutor.
          void start();
        }}
      >
        <Mic aria-hidden className="size-5" /> {state === "asking" ? "Allow the microphone…" : label}
      </Button>
    </div>
  );
}
