import { afterEach, expect, test, vi } from "vitest";
import { createClient } from "./client";

afterEach(() => vi.unstubAllGlobals());

const answerWith = (response: () => Promise<Response>) => {
  const fetch = vi.fn(response);
  vi.stubGlobal("fetch", fetch);
  return fetch;
};
const onLoggedOut = vi.fn();
const client = (token: string | null = null) =>
  createClient({ url: () => "http://backend", token: async () => token, onLoggedOut });
const refuse = (status: number, code: string, message: string) => () =>
  Promise.resolve(Response.json({ error: { code, message, fields: [] } }, { status }));

test("returns the backend's answer", async () => {
  const health = { status: "ok", service: "KothaBolo API", version: "1.0.0" };
  answerWith(async () => Response.json(health));
  expect(await client().health()).toEqual(health);
});

test("sends the login only when there is one", async () => {
  const fetch = answerWith(async () => Response.json({}));
  await client().me();
  await client("abc").me();
  const headers = fetch.mock.calls.map((call) => (call as unknown as [string, RequestInit])[1].headers);
  expect(headers).toEqual([{}, { Authorization: "Bearer abc" }]);
});

test("explains when the backend is not running", async () => {
  answerWith(async () => {
    throw new TypeError("fetch failed");
  });
  await expect(client().health()).rejects.toMatchObject({ code: "offline" });
});

test("passes on the backend's own error message", async () => {
  answerWith(refuse(429, "too_many_requests", "Please wait a moment."));
  await expect(client().health()).rejects.toMatchObject({
    code: "too_many_requests",
    message: "Please wait a moment.",
  });
});

test("reports a login that is no longer accepted", async () => {
  answerWith(refuse(401, "not_logged_in", "Please log in again."));
  await expect(client("old").me()).rejects.toMatchObject({ code: "not_logged_in" });
  expect(onLoggedOut).toHaveBeenCalledOnce();
});

test("survives an error page that is not JSON", async () => {
  answerWith(async () => new Response("<html>Bad gateway</html>", { status: 502 }));
  await expect(client().health()).rejects.toMatchObject({ code: "request_failed" });
});
