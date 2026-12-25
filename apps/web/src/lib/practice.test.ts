import { expect, test } from "vitest";
import { choicesUrl, defaultChoices, randomTopic, readChoices, topics } from "./practice";

test("choices survive a trip through the web address", () => {
  const choices = { topic: "Tea & cricket in সিলেট?", level: "advanced", minutes: 15, mode: "text" };
  const url = new URL(choicesUrl("/tutor", choices), "http://localhost");
  expect(readChoices(Object.fromEntries(url.searchParams))).toEqual(choices);
});

test("unknown values become the defaults", () => {
  expect(readChoices({ level: "expert", minutes: "9999", mode: "video" })).toEqual(defaultChoices);
});

test("long topics are shortened and repeated ones use the first", () => {
  expect(readChoices({ topic: "a".repeat(500) }).topic).toHaveLength(100);
  expect(readChoices({ topic: ["Food", "Music"] }).topic).toBe("Food");
});

test("a random topic is never the current one", () => {
  for (const { title } of topics) {
    for (const random of [0, 0.5, 0.999]) {
      expect(randomTopic(title, () => random)).not.toBe(title);
    }
  }
});
