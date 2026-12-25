import { expect, test } from "vitest";
import { another, clock, count, inMinutes, topics } from "./practice";

test("another topic is never the current one", () => {
  const titles = topics.map(({ title }) => title);
  for (const title of titles) {
    for (const random of [0, 0.5, 0.999]) {
      expect(another(titles, title, () => random)).not.toBe(title);
    }
  }
});

test("times are easy to read", () => {
  expect(clock(95)).toBe("1:35");
  expect([0, 5, 95, 600].map(inMinutes)).toEqual(["0 min", "1 min", "2 min", "10 min"]);
});

test("one thing is not plural", () => {
  expect([count(1, "day"), count(2, "day")]).toEqual(["1 day", "2 days"]);
});
