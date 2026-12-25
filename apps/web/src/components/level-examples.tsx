"use client";

import { useState } from "react";
import { levels, type Preferences } from "@/lib/practice";
import { TutorAvatar } from "./tutor-avatar";
import { Choice } from "./ui/choice";

const questions: Record<Preferences["level"], string> = {
  beginner: "What did you eat today? Was it spicy?",
  intermediate: "Tell me about a meal you will always remember. Who cooked it?",
  advanced: "Some people say delivery apps are killing home cooking. Is that fair, or is it just nostalgia?",
};

export function LevelExamples() {
  const [level, setLevel] = useState<Preferences["level"]>("beginner");
  return (
    <div className="grid gap-8 md:grid-cols-[18rem_1fr] md:items-center">
      <Choice
        legend="Topic: Food"
        name="example-level"
        options={levels.map(({ id, name, cefr }) => ({ value: id, label: name, about: cefr }))}
        value={level}
        onChange={setLevel}
      />
      <div className="flex items-start gap-4">
        <TutorAvatar className="w-14 shrink-0 sm:w-20" />
        <p aria-live="polite" className="text-2xl leading-snug font-semibold text-balance sm:text-4xl">
          {questions[level]}
        </p>
      </div>
    </div>
  );
}
