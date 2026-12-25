"use client";

import { Mic, MicOff } from "lucide-react";
import { useCallback, useRef } from "react";
import { microphoneProblems, useMicrophone, type MicrophoneState } from "@/lib/use-microphone";
import { TutorAvatar } from "./tutor-avatar";
import { Button } from "./ui/button";

const messages: Partial<Record<MicrophoneState, string>> = {
  ...microphoneProblems,
  off: "Test your microphone before you talk.",
  asking: "Your browser is asking for permission. Choose Allow.",
  on: "Say something in English.",
};

export function MicrophoneCheck() {
  const avatar = useRef<SVGSVGElement>(null);
  const showLevel = useCallback((level: number) => {
    avatar.current?.style.setProperty("--level", level.toFixed(3));
  }, []);
  const { state, heard, start, stop } = useMicrophone(showLevel);
  const on = state === "on";

  return (
    <div className="flex flex-col items-center text-center">
      <TutorAvatar ref={avatar} className="w-44 sm:w-56" />
      <p role="status" className="mt-6 max-w-sm text-xl font-semibold text-balance">
        {on && heard ? "I can hear you. Your microphone works." : messages[state]}
      </p>
      {on ? (
        <Button look="soft" className="mt-5" onClick={stop}>
          <MicOff aria-hidden className="size-5" /> Stop
        </Button>
      ) : (
        <Button className="mt-5" onClick={start} disabled={state === "asking"}>
          <Mic aria-hidden className="size-5" /> Test microphone
        </Button>
      )}
      <p className="mt-3 text-base text-ink/75">The sound stays on your device. Nothing is recorded.</p>
    </div>
  );
}
