"use client";

import { ArrowRight, Dices } from "lucide-react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import {
  another, categories, kinds, levels, MAX_TOPIC_LENGTH, minutes, modes, personalities, topics,
} from "@/lib/practice";
import { api, useMe } from "@/lib/session";
import { useAction } from "@/lib/use-load";
import { Button } from "./ui/button";
import { Choice } from "./ui/choice";
import { inputStyle } from "./ui/field";
import { Title } from "./ui/section";
import { Problem } from "./ui/state";

type Idea = { title: string; question?: string; category?: string };

/** "Talk about anything": any topic, plus ideas. */
export function TopicPage() {
  // A link such as /topics?topic=Food fills in the topic. The key resets the form for a new link.
  const topic = (useSearchParams().get("topic") ?? "").slice(0, MAX_TOPIC_LENGTH);
  return (
    <>
      <Title>Talk about anything</Title>
      <Picker key={topic} topic={topic} ask="Your topic" placeholder="Type anything" ideas={topics} />
    </>
  );
}

/** Daily conversation, interview practice and business English. */
export function KindPage() {
  const { kind: id } = useParams<{ kind: string }>();
  const kind = kinds.find((one) => one.id === id)!;
  return (
    <>
      <Title about={kind.about}>{kind.name}</Title>
      <Picker
        kind={kind.id}
        topic=""
        ask={kind.ask}
        placeholder="Type your own, or pick one"
        personality={kind.personality}
        ideas={kind.ideas.map((title) => ({ title }))}
      />
    </>
  );
}

type Props = {
  kind?: "topic" | (typeof kinds)[number]["id"];
  topic: string;
  ask: string;
  placeholder: string;
  personality?: (typeof personalities)[number]["id"];
  ideas: Idea[];
};

function Picker({ kind = "topic", ask, placeholder, ideas, ...start }: Props) {
  const router = useRouter();
  const [{ preferences }] = useMe();
  const [choices, setChoices] = useState({
    topic: start.topic,
    level: preferences.level,
    minutes: preferences.minutes,
    mode: preferences.mode,
    personality: start.personality ?? preferences.personality,
  });
  const [category, setCategory] = useState("all");
  const { busy, error, run } = useAction();
  const input = useRef<HTMLInputElement>(null);

  const update = (changes: Partial<typeof choices>) => setChoices((current) => ({ ...current, ...changes }));

  function pick(topic: string) {
    update({ topic });
    // On a phone the topic box can be off screen, so show what was picked.
    input.current?.scrollIntoView({ block: "center" });
  }

  function begin(event: React.FormEvent) {
    event.preventDefault();
    void run(async () => {
      const { id } = await api.startConversation({ ...choices, topic: choices.topic.trim(), kind });
      router.push(`/tutor/${id}`);
    });
  }

  const shown = ideas.filter((idea) => category === "all" || idea.category === category);

  return (
    <div className="grid gap-10 lg:grid-cols-[23rem_1fr] lg:items-start lg:gap-12">
      <form onSubmit={begin} className="space-y-6 rounded-[2rem] bg-card p-6 shadow-soft">
        <div>
          <label htmlFor={`${kind}-topic`} className="mb-2 block font-semibold">
            {ask}
          </label>
          <input
            ref={input}
            id={`${kind}-topic`}
            required
            pattern=".*\S.*"
            title="Type a topic"
            maxLength={MAX_TOPIC_LENGTH}
            autoComplete="off"
            placeholder={placeholder}
            value={choices.topic}
            onChange={(event) => update({ topic: event.target.value })}
            className={inputStyle}
          />
          <Button
            look="soft"
            className="mt-2 w-full"
            onClick={() =>
              pick(another(ideas.map(({ title }) => title), choices.topic))
            }
          >
            <Dices aria-hidden className="size-5" /> Surprise me
          </Button>
        </div>
        <Choice
          legend="Your level"
          name={`${kind}-level`}
          options={levels.map(({ id, name, about }) => ({ value: id, label: name, about }))}
          value={choices.level}
          onChange={(level) => update({ level })}
        />
        <Choice
          legend="Minutes"
          name={`${kind}-minutes`}
          className="grid-cols-4 text-center"
          options={minutes.map((value) => ({ value, label: String(value) }))}
          value={choices.minutes}
          onChange={(value) => update({ minutes: value })}
        />
        <Choice
          legend="How do you want to talk?"
          name={`${kind}-mode`}
          className="grid-cols-2"
          options={modes.map(({ id, name, about }) => ({ value: id, label: name, about }))}
          value={choices.mode}
          onChange={(mode) => update({ mode })}
        />
        <Choice
          legend="Your tutor"
          name={`${kind}-tutor`}
          options={personalities.map(({ id, name, about }) => ({ value: id, label: name, about }))}
          value={choices.personality}
          onChange={(personality) => update({ personality })}
        />
        {error && <Problem>{error}</Problem>}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? "Getting ready…" : "Start conversation"} <ArrowRight aria-hidden className="size-5" />
        </Button>
      </form>

      <section aria-label="Ideas">
        {kind === "topic" && (
          <div className="mb-5 flex flex-wrap gap-2">
            {[{ id: "all", name: "All" }, ...categories].map(({ id, name }) => (
              <button
                key={id}
                type="button"
                aria-pressed={category === id}
                onClick={() => setCategory(id)}
                className="min-h-11 rounded-full border border-line bg-card px-4 font-semibold transition-colors hover:border-primary aria-pressed:border-panel aria-pressed:bg-panel aria-pressed:text-white"
              >
                {name}
              </button>
            ))}
          </div>
        )}
        <ul className="grid gap-3 sm:grid-cols-2">
          {shown.map(({ title, question }) => (
            <li key={title}>
              <button
                type="button"
                aria-pressed={choices.topic === title}
                onClick={() => pick(title)}
                className="flex h-full w-full flex-col rounded-3xl border border-line bg-card p-5 text-left transition-colors hover:border-primary aria-pressed:border-primary aria-pressed:bg-primary-soft"
              >
                <span className="block text-lg leading-snug font-bold">{title}</span>
                {question && <span className="text-ink/75">{question}</span>}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
