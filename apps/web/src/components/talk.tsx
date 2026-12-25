"use client";

import { SendHorizontal, Volume2, VolumeX } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ConversationDetail } from "@/lib/client";
import type { LiveCall } from "@/lib/live-call";
import { inMinutes, levels, nameOf, personalities } from "@/lib/practice";
import { api, useMe } from "@/lib/session";
import { useSpeech } from "@/lib/speech";
import { useConversation } from "@/lib/use-conversation";
import { useAction, useLoad } from "@/lib/use-load";
import { LiveTalk } from "./live-talk";
import { RecordButton } from "./record-button";
import { Transcript } from "./transcript";
import { TutorAvatar } from "./tutor-avatar";
import { Button, ButtonLink } from "./ui/button";
import { inputStyle } from "./ui/field";
import { Card } from "./ui/section";
import { Loaded, Loading, Problem } from "./ui/state";

/** Opens the conversation from the web address. */
export function TalkPage() {
  const { id } = useParams<{ id: string }>();
  const result = useLoad(useCallback(() => api.conversation(id), [id]));
  return (
    <Loaded result={result}>
      {(detail) =>
        detail.status === "ended" ? (
          <Card className="max-w-lg">
            <h1 className="text-3xl">{detail.topic}</h1>
            <p className="mt-2 mb-5 text-muted">This conversation is finished.</p>
            <ButtonLink href={`/history/${detail.id}`}>Read the report</ButtonLink>
          </Card>
        ) : (
          <Talk key={detail.id} detail={detail} />
        )
      }
    </Loaded>
  );
}

function Talk({ detail }: { detail: ConversationDetail }) {
  const router = useRouter();
  const [{ preferences }] = useMe();
  const [typing, setTyping] = useState(detail.mode === "text");
  const [aloud, setAloud] = useState(detail.mode === "voice");
  const call = useRef<LiveCall | null>(null);
  const speech = useSpeech(preferences);
  const ending = useAction();

  const talk = useConversation(api, detail, (reply) => {
    if (aloud) speech.say(reply);
  });

  const end = useCallback(
    () =>
      ending.run(async () => {
        speech.stop();
        await call.current?.hangUp();
        await api.endConversation(detail.id);
        router.replace(`/history/${detail.id}`);
      }),
    [detail.id, ending, router, speech],
  );

  if (ending.busy) return <Loading>Ending the conversation and writing your report…</Loading>;

  return (
    <>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl break-words sm:text-4xl">{detail.topic}</h1>
          <p className="text-muted">
            {nameOf(levels, detail.level)}, {inMinutes(detail.minutes * 60)},{" "}
            {nameOf(personalities, detail.personality).toLowerCase()}
          </p>
        </div>
        <Button look="danger" onClick={end}>
          End and see my report
        </Button>
      </header>
      {ending.error && (
        <div className="mb-5">
          <Problem retry={end}>{ending.error}</Problem>
        </div>
      )}
      <div className="grid gap-5 lg:grid-cols-2">
        <section aria-label="Tutor" className="flex flex-col justify-center rounded-[2rem] bg-primary-soft p-6 sm:p-8">
          {typing ? (
            <Messages
              talk={talk}
              aloud={aloud}
              speaking={speech.speaking}
              onAloud={() => {
                speech.stop();
                setAloud(!aloud);
              }}
              onLive={() => {
                speech.stop();
                setTyping(false);
              }}
            />
          ) : (
            <LiveTalk
              id={detail.id}
              put={talk.put}
              callRef={call}
              onTimeUp={end}
              onUseText={() => {
                void call.current?.hangUp();
                setTyping(true);
              }}
            />
          )}
        </section>
        <Card aria-label="Transcript">
          {talk.lines.length === 0 && talk.step !== "thinking" && (
            <p className="text-muted">Everything you both say will appear here.</p>
          )}
          <Transcript lines={talk.lines} waiting={talk.waiting} thinking={talk.step === "thinking"} />
        </Card>
      </div>
    </>
  );
}

type MessagesProps = {
  talk: ReturnType<typeof useConversation>;
  aloud: boolean;
  speaking: boolean;
  onAloud: () => void;
  onLive: () => void;
};

/** Talking by text or by push to talk. */
function Messages({ talk, aloud, speaking, onAloud, onLive }: MessagesProps) {
  const [text, setText] = useState("");
  const thinking = talk.step === "thinking";
  const empty = talk.lines.length === 0;
  const { open } = talk;

  // The tutor starts the conversation.
  const asked = useRef(false);
  useEffect(() => {
    if (!empty || asked.current) return;
    asked.current = true;
    void Promise.resolve().then(open);
  }, [empty, open]);

  function send() {
    const words = text.trim();
    if (!words || thinking) return;
    setText("");
    void talk.say(words);
  }

  return (
    <div className="space-y-4">
      <TutorAvatar className={`mx-auto w-28 sm:w-36 ${speaking ? "tutor-talking" : ""}`} />
      {talk.step === "failed" && (
        <div className="space-y-2">
          <Problem retry={talk.retry}>{talk.error}</Problem>
          {!empty && (
            <Button
              look="plain"
              onClick={() => {
                if (talk.waiting) setText(talk.waiting);
                talk.giveUp();
              }}
            >
              Say something else
            </Button>
          )}
        </div>
      )}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <label htmlFor="message" className="mb-1.5 block font-semibold">
          Your message
        </label>
        <textarea
          id="message"
          rows={3}
          maxLength={1000}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            // Enter sends. Shift + Enter starts a new line. Bangla keyboards use Enter to finish a word.
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              send();
            }
          }}
          placeholder="Type in English. Stuck on a word? Use Bangla."
          className={`${inputStyle} py-3`}
        />
        <Button type="submit" className="mt-2 w-full" disabled={thinking || !text.trim()}>
          <SendHorizontal aria-hidden className="size-5" /> Send
        </Button>
      </form>
      <RecordButton label="Speak instead" disabled={thinking} onRecording={talk.sayAloud} />
      <div className="flex flex-wrap gap-2">
        <Button look="plain" aria-pressed={aloud} onClick={onAloud}>
          {aloud ? <Volume2 aria-hidden className="size-5" /> : <VolumeX aria-hidden className="size-5" />}
          {aloud ? "Replies are read aloud" : "Replies are silent"}
        </Button>
        <Button look="plain" onClick={onLive}>
          Talk live
        </Button>
      </div>
      <p className="text-base text-ink/75">
        The tutor is an AI and can make mistakes. Google may use what you say to improve its products, so
        keep private details out.
      </p>
    </div>
  );
}
