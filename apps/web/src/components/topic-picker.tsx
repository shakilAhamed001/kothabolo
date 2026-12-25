"use client";

import { ArrowRight, Dices } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  categories, choicesUrl, levels, MAX_TOPIC_LENGTH, minutes, modes, randomTopic, topics, type Choices,
} from "@/lib/practice";
import { Button } from "./ui/button";
import { Choice } from "./ui/choice";
import { inputStyle } from "./ui/field";

export function TopicPicker({ initial }: { initial: Choices }) {
  const router = useRouter();
  const [choices, setChoices] = useState(initial);
  const [category, setCategory] = useState("all");
  const input = useRef<HTMLInputElement>(null);

  const update = (changes: Partial<Choices>) => setChoices((current) => ({ ...current, ...changes }));

  function pick(topic: string) {
    update({ topic });
    // On a phone the topic box can be off screen, so show what was picked.
    input.current?.scrollIntoView({ block: "center" });
  }

  function start(event: React.FormEvent) {
    event.preventDefault();
    const topic = choices.topic.trim();
    if (topic) router.push(choicesUrl("/tutor", { ...choices, topic }));
  }

  const shown = topics.filter((topic) => category === "all" || topic.category === category);

  return (
    <div className="grid gap-10 lg:grid-cols-[23rem_1fr] lg:items-start lg:gap-12">
      <form onSubmit={start} className="space-y-6 rounded-[2rem] bg-card p-6 shadow-soft">
        <div>
          <label htmlFor="picker-topic" className="mb-2 block font-semibold">
            Your topic
          </label>
          <input
            ref={input}
            id="picker-topic"
            required
            pattern=".*\S.*"
            title="Type a topic"
            maxLength={MAX_TOPIC_LENGTH}
            autoComplete="off"
            placeholder="Type anything"
            value={choices.topic}
            onChange={(event) => update({ topic: event.target.value })}
            className={inputStyle}
          />
          <Button look="soft" className="mt-2 w-full" onClick={() => pick(randomTopic(choices.topic))}>
            <Dices aria-hidden className="size-5" /> Surprise me
          </Button>
        </div>
        <Choice
          legend="Your level"
          name="level"
          options={levels.map(({ id, name, about }) => ({ value: id, label: name, about }))}
          value={choices.level}
          onChange={(level) => update({ level })}
        />
        <Choice
          legend="Minutes"
          name="minutes"
          className="grid-cols-4 text-center"
          options={minutes.map((value) => ({ value, label: String(value) }))}
          value={choices.minutes}
          onChange={(value) => update({ minutes: value })}
        />
        <Choice
          legend="How do you want to talk?"
          name="mode"
          className="grid-cols-2"
          options={modes.map(({ id, name, about }) => ({ value: id, label: name, about }))}
          value={choices.mode}
          onChange={(mode) => update({ mode })}
        />
        <Button type="submit" className="w-full">
          Start conversation <ArrowRight aria-hidden className="size-5" />
        </Button>
      </form>

      <section aria-label="Topic ideas">
        <div className="flex flex-wrap gap-2">
          {[{ id: "all", name: "All" }, ...categories].map(({ id, name }) => (
            <button
              key={id}
              type="button"
              aria-pressed={category === id}
              onClick={() => setCategory(id)}
              className="min-h-11 rounded-full border border-line bg-card px-4 font-semibold transition-colors hover:border-primary aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
            >
              {name}
            </button>
          ))}
        </div>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {shown.map(({ title, question }) => (
            <li key={title}>
              <button
                type="button"
                aria-pressed={choices.topic === title}
                onClick={() => pick(title)}
                className="flex h-full w-full flex-col rounded-3xl border border-line bg-card p-5 text-left transition-colors hover:border-primary aria-pressed:border-primary aria-pressed:bg-primary-soft"
              >
                <span className="block text-lg leading-snug font-bold">{title}</span>
                <span className="text-ink/75">{question}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
