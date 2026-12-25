"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  accents, corrections, languages, levels, minutes, modes, personalities, voices, type Preferences,
} from "@/lib/practice";
import { api, useMe } from "@/lib/session";
import { useSpeech } from "@/lib/speech";
import { useAction } from "@/lib/use-load";
import { Button } from "./ui/button";
import { Choice } from "./ui/choice";
import { Title } from "./ui/section";
import { Problem } from "./ui/state";

type Named<T> = { id: T; name: string; about?: string };
const options = <T,>(list: Named<T>[]) => list.map(({ id, name, about }) => ({ value: id, label: name, about }));

const speeds = [
  { value: 0.8, label: "Slow" },
  { value: 1, label: "Normal" },
  { value: 1.2, label: "Fast" },
];
const goals = [5, 10, 20, 30].map((value) => ({ value, label: `${value} min` }));
const themes: { value: Preferences["theme"]; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

/** Every change is saved at once. */
function usePreferences() {
  const [{ preferences }, setMe] = useMe();
  const { error, run } = useAction();
  const change = (changes: Partial<Preferences>) =>
    run(async () => setMe(await api.changePreferences(changes)));
  return { preferences, change, error };
}

export function SettingsPage() {
  const { preferences: now, change, error } = usePreferences();
  const { say } = useSpeech(now);
  return (
    <div className="max-w-3xl space-y-8">
      <Title about="Changes are saved at once. They count from your next message or conversation.">Settings</Title>
      {error && <Problem>{error}</Problem>}
      <Choice
        legend="Your level"
        name="level"
        className="sm:grid-cols-3"
        options={options(levels)}
        value={now.level}
        onChange={(level) => change({ level })}
      />
      <Choice
        legend="Your tutor"
        name="personality"
        className="sm:grid-cols-2"
        options={options(personalities)}
        value={now.personality}
        onChange={(personality) => change({ personality })}
      />
      <Choice
        legend="Corrections"
        name="correction"
        className="sm:grid-cols-3"
        options={options(corrections)}
        value={now.correction}
        onChange={(correction) => change({ correction })}
      />
      <Choice
        legend="Explain my mistakes in"
        name="explanation_language"
        className="grid-cols-2"
        options={options(languages)}
        value={now.explanation_language}
        onChange={(explanation_language) => change({ explanation_language })}
      />
      <Choice
        legend="Tutor’s voice in live talk"
        name="voice"
        className="grid-cols-2 sm:grid-cols-3"
        options={options(voices)}
        value={now.voice}
        onChange={(voice) => change({ voice })}
      />
      <Choice
        legend="Accent"
        name="accent"
        className="grid-cols-3"
        options={options(accents)}
        value={now.accent}
        onChange={(accent) => change({ accent })}
      />
      <div>
        <Choice
          legend="Speaking speed"
          name="speed"
          className="grid-cols-3"
          options={speeds}
          value={now.speed}
          onChange={(speed) => change({ speed })}
        />
        <Button look="soft" className="mt-2" onClick={() => say("Hello! This is how fast I will speak.")}>
          Listen to this speed and accent
        </Button>
        <p className="mt-1 text-muted">This example uses your computer’s own voice.</p>
      </div>
      <Choice
        legend="Usual way to talk"
        name="mode"
        className="grid-cols-2"
        options={options(modes)}
        value={now.mode}
        onChange={(mode) => change({ mode })}
      />
      <Choice
        legend="Usual length in minutes"
        name="minutes"
        className="grid-cols-4"
        options={minutes.map((value) => ({ value, label: String(value) }))}
        value={now.minutes}
        onChange={(value) => change({ minutes: value })}
      />
      <Choice
        legend="Speaking goal for each day"
        name="goal"
        className="grid-cols-2 sm:grid-cols-4"
        options={goals}
        value={now.daily_goal_minutes}
        onChange={(daily_goal_minutes) => change({ daily_goal_minutes })}
      />
      <Choice
        legend="Colours"
        name="theme"
        className="grid-cols-2"
        options={themes}
        value={now.theme}
        onChange={(theme) => change({ theme })}
      />
    </div>
  );
}

/** Four quick questions for a new student. */
export function WelcomePage() {
  const [{ display_name, preferences }, setMe] = useMe();
  const router = useRouter();
  const { busy, error, run } = useAction();
  const [answers, setAnswers] = useState({
    level: preferences.level,
    explanation_language: preferences.explanation_language,
    correction: preferences.correction,
    daily_goal_minutes: preferences.daily_goal_minutes,
  });
  const update = (changes: Partial<typeof answers>) => setAnswers((current) => ({ ...current, ...changes }));

  return (
    <form
      className="max-w-3xl space-y-8"
      onSubmit={(event) => {
        event.preventDefault();
        void run(async () => {
          const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
          setMe(await api.changePreferences({ ...answers, timezone: timeZone }));
          router.replace("/dashboard");
        });
      }}
    >
      <Title about="Four quick choices. You can change them later in Settings.">
        {display_name ? `Welcome, ${display_name}` : "Welcome"}
      </Title>
      <Choice
        legend="How is your English now?"
        name="welcome-level"
        className="sm:grid-cols-3"
        options={options(levels)}
        value={answers.level}
        onChange={(level) => update({ level })}
      />
      <Choice
        legend="How should the tutor correct you?"
        name="welcome-correction"
        className="sm:grid-cols-3"
        options={options(corrections)}
        value={answers.correction}
        onChange={(correction) => update({ correction })}
      />
      <Choice
        legend="Explain my mistakes in"
        name="welcome-language"
        className="grid-cols-2"
        options={options(languages)}
        value={answers.explanation_language}
        onChange={(explanation_language) => update({ explanation_language })}
      />
      <Choice
        legend="How long do you want to speak each day?"
        name="welcome-goal"
        className="grid-cols-2 sm:grid-cols-4"
        options={goals}
        value={answers.daily_goal_minutes}
        onChange={(daily_goal_minutes) => update({ daily_goal_minutes })}
      />
      {error && <Problem>{error}</Problem>}
      <Button type="submit" disabled={busy}>
        {busy ? "Saving…" : "Start"}
      </Button>
    </form>
  );
}
