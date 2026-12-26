"use client";

import { Mic, MicOff, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { LiveAudio } from "@/lib/live-audio";
import { LiveCall, type CallState } from "@/lib/live-call";
import { clock } from "@/lib/practice";
import { api } from "@/lib/session";
import type { useConversation } from "@/lib/use-conversation";
import { TutorAvatar } from "./tutor-avatar";
import { Button } from "./ui/button";
import { Problem } from "./ui/state";
import { Waveform } from "./waveform";

type Props = {
  id: string;
  put: ReturnType<typeof useConversation>["put"];
  /** The parent hangs up through this before it ends the conversation. */
  callRef: React.RefObject<LiveCall | null>;
  onTimeUp: () => void;
  onUseText: () => void;
};

function describe(state: CallState): string {
  switch (state.step) {
    case "connecting":
      return "Connecting you to your tutor…";
    case "reconnecting":
      return "The connection dropped. Connecting again…";
    case "paused":
      return "Paused. Your microphone is off.";
    case "time_up":
      return "Your time is up. Writing your report…";
    case "live":
      return state.tutorSpeaking ? "The tutor is speaking" : state.muted ? "You are muted" : "I’m listening";
    default:
      return "Ready when you are";
  }
}

/** A live conversation by voice. The student can interrupt the tutor at any time. */
export function LiveTalk({ id, put, callRef, onTimeUp, onUseText }: Props) {
  const [state, setState] = useState<CallState>({ step: "ready" });
  const [left, setLeft] = useState<number | null>(null);
  const avatar = useRef<SVGSVGElement>(null);
  const wave = useRef<HTMLDivElement>(null);
  const timeUp = useRef(onTimeUp);
  useEffect(() => {
    timeUp.current = onTimeUp;
  });

  useEffect(() => {
    const show = (element: Element | null, level: number) =>
      (element as HTMLElement | null)?.style.setProperty("--level", level.toFixed(3));
    const call = new LiveCall(api, id, {
      onState: (next) => {
        setState(next);
        if (next.step === "time_up") timeUp.current();
      },
      onLine: put,
      onTutorLevel: (level) => show(avatar.current, level),
      onStudentLevel: (level) => show(wave.current, level),
      onSecondsLeft: setLeft,
    }, (events) => new LiveAudio(events));
    callRef.current = call;
    const leave = () => void call.hangUp();
    window.addEventListener("pagehide", leave);
    return () => {
      window.removeEventListener("pagehide", leave);
      callRef.current = null;
      leave();
      setState((current) => (current.step === "ready" ? current : { step: "paused" }));
    };
  }, [id, put, callRef]);

  const { step } = state;
  const live = step === "live";
  const busy = step === "connecting" || step === "reconnecting" || step === "time_up";
  const waiting = step === "ready" || step === "paused" || step === "problem";

  return (
    <div className="flex flex-col items-center text-center">
      <TutorAvatar ref={avatar} className="w-40 sm:w-52" />
      <p role="status" className="mt-6 text-xl font-semibold">
        {describe(state)}
      </p>
      <div className="mt-3 flex h-8 items-center gap-4">
        {live && !state.muted && <Waveform ref={wave} />}
        {left !== null && !waiting && (
          <span className="text-muted tabular-nums" aria-label="Time left">
            {clock(left)}
          </span>
        )}
      </div>
      {step === "problem" && (
        <div className="mt-3 max-w-md text-left">
          <Problem>{state.message}</Problem>
        </div>
      )}
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {waiting && (
          <Button onClick={() => void callRef.current?.start()}>
            {step === "ready" ? <Mic aria-hidden className="size-5" /> : <Play aria-hidden className="size-5" />}
            {step === "ready" ? "Start talking" : step === "paused" ? "Continue" : "Try again"}
          </Button>
        )}
        {live && (
          <>
            <Button look="soft" aria-pressed={state.muted} onClick={() => callRef.current?.setMuted(!state.muted)}>
              {state.muted ? <MicOff aria-hidden className="size-5" /> : <Mic aria-hidden className="size-5" />}
              {state.muted ? "Unmute" : "Mute"}
            </Button>
            <Button look="soft" onClick={() => void callRef.current?.pause()}>
              <Pause aria-hidden className="size-5" /> Pause
            </Button>
          </>
        )}
        {!busy && (
          <Button look="plain" onClick={onUseText}>
            Type or push to talk
          </Button>
        )}
      </div>
      <p className="mt-5 max-w-sm text-base text-ink/75">
        The tutor is an AI and its voice is made by a computer. Your voice goes to Google Gemini while you talk.
        Google may use it to improve its products, so keep private details out. KothaBolo keeps the text, not the sound.
      </p>
    </div>
  );
}
