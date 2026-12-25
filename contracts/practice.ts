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
