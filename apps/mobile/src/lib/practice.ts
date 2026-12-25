// Edit this file in contracts/, then run "npm run sync" to copy it into both apps.
import type { components } from "./api-types";
import data from "./practice.json";

type Schemas = components["schemas"];
export type Preferences = Schemas["Preferences"];
export type Kind = Schemas["Conversation"]["kind"];
export type Category = Schemas["Correction"]["category"];

/** The choices in practice.json, with the exact ids that the backend accepts. */
type Named<Id> = { id: Id; name: string; about: string };

export const levels = data.levels as (Named<Preferences["level"]> & { cefr: string })[];
export const modes = data.modes as Named<Preferences["mode"]>[];
export const personalities = data.personalities as Named<Preferences["personality"]>[];
export const corrections = data.corrections as Named<Preferences["correction"]>[];
export const languages = data.languages as Omit<Named<Preferences["explanation_language"]>, "about">[];
export const voices = data.voices as Omit<Named<Preferences["voice"]>, "about">[];
export const accents = data.accents as Omit<Named<Preferences["accent"]>, "about">[];
export const minutes = data.minutes as Preferences["minutes"][];
export const mistakes = data.mistakes as Record<Category, string>;
export const sentences = data.sentences as Record<Preferences["level"], string[]>;
export const kinds = data.kinds as (Named<Exclude<Kind, "topic">> & {
  ask: string;
  personality: Preferences["personality"];
  ideas: string[];
})[];
/** The same daily limits as the backend. A backend test compares them. */
export const { categories, topics, plans } = data;

export const MAX_TOPIC_LENGTH = 100;

/** Speech from the phone or browser, for the accent the student chose. */
export const speechLanguage: Record<Preferences["accent"], string> = {
  american: "en-US",
  british: "en-GB",
  indian: "en-IN",
};

export const nameOf = <Id extends string>(list: { id: Id; name: string }[], id: Id) =>
  list.find((item) => item.id === id)?.name ?? id;

/** Picks a random item that is different from the current one. */
export function another<T>(list: T[], current: T, random = Math.random): T {
  const others = list.filter((item) => item !== current);
  return others[Math.floor(random() * others.length)];
}

/** 95 becomes "1:35". */
export const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/** 95 becomes "2 min". Anything above zero counts as at least one minute. */
export const inMinutes = (seconds: number) => `${seconds > 0 ? Math.max(1, Math.round(seconds / 60)) : 0} min`;

/** "One day", "2 days". */
export const count = (number: number, one: string, many = `${one}s`) => `${number} ${number === 1 ? one : many}`;

/** "2026-12-25T10:00:00Z" becomes "25 December 2026". */
export const longDate = (moment: string) =>
  new Date(moment).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

// Charts ----------------------------------------------------------------------------------

type Day = Schemas["Day"];
export type Bar = { label: string; value: number; detail: string };

// Days arrive as "2026-12-25". Noon avoids a different date in other time zones.
const shortDay = (day: string) =>
  new Date(`${day}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

export const minutesByDay = (days: Day[]): Bar[] =>
  days.slice(-14).map(({ day, voice_seconds }) => ({
    label: shortDay(day),
    value: voice_seconds / 60,
    detail: `${inMinutes(voice_seconds)} spoken`,
  }));

/** Mistakes in every ten things the student said. Weeks without practice are left out. */
export function mistakesByWeek(days: Day[]): Bar[] {
  const weeks: Bar[] = [];
  for (let start = 0; start < days.length; start += 7) {
    const week = days.slice(start, start + 7);
    const turns = week.reduce((sum, day) => sum + day.turns, 0);
    const wrong = week.reduce((sum, day) => sum + day.mistakes, 0);
    if (!turns) continue;
    weeks.push({
      label: shortDay(week[0].day),
      value: Math.round((wrong / turns) * 100) / 10,
      detail: `${count(wrong, "mistake")} in ${count(turns, "answer")}`,
    });
  }
  return weeks;
}

/** Rounds up to a tidy number, so a chart ends at 5, 10 or 20 and not at 17.3. */
export function tidy(value: number) {
  const size = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 5, 10].map((step) => step * size).find((step) => step >= value)!;
}

export const hasPractised = ({ days, longest_streak }: Schemas["Progress"]) =>
  longest_streak > 0 ||
  days.some((day) => Object.entries(day).some(([name, value]) => name !== "day" && Number(value) > 0));

/** The words to review now: those that are due, or all of them when none is. */
export function toReview(words: Schemas["SavedWord"][]) {
  const today = new Date().toLocaleDateString("en-CA"); // 2026-12-25
  const due = words.filter(({ due_on }) => due_on <= today);
  return (due.length ? due : words).slice(0, 20);
}

export const usageNames: Record<string, string> = {
  messages: "Messages to the tutor",
  voice_seconds: "Live voice",
  checks: "Grammar, pronunciation and challenge checks",
};
export const usageAmount = (kind: string, value: number) =>
  kind === "voice_seconds" ? inMinutes(value) : String(value);
