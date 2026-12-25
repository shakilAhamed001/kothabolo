// Edit this file in contracts/, then run "npm run sync" to copy it into both apps.
import data from "./practice.json";

export const { levels, minutes, modes, categories, topics } = data;

export const MAX_TOPIC_LENGTH = 100;

export type Choices = { topic: string; level: string; minutes: number; mode: string };
type Params = Record<string, string | string[] | undefined>;

export const defaultChoices: Choices = {
  topic: "",
  level: "beginner",
  minutes: 10,
  mode: "voice",
};

const one = (value: Params[string]) => (Array.isArray(value) ? value[0] : value) ?? "";

/** Reads the choices from a web address. Anything missing or unknown becomes the default. */
export function readChoices(params: Params): Choices {
  const level = one(params.level);
  const mode = one(params.mode);
  const length = Number(one(params.minutes));
  return {
    topic: one(params.topic).trim().slice(0, MAX_TOPIC_LENGTH),
    level: levels.some(({ id }) => id === level) ? level : defaultChoices.level,
    minutes: minutes.includes(length) ? length : defaultChoices.minutes,
    mode: modes.some(({ id }) => id === mode) ? mode : defaultChoices.mode,
  };
}

export function choicesUrl(path: string, choices: Choices): string {
  const query = new URLSearchParams({ ...choices, minutes: String(choices.minutes) });
  return `${path}?${query}`;
}

/** Picks a random topic that is different from the current one. */
export function randomTopic(current: string, random = Math.random): string {
  const others = topics.filter(({ title }) => title !== current);
  return others[Math.floor(random() * others.length)].title;
}
