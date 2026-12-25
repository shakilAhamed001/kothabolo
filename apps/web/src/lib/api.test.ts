import { afterEach, expect, test, vi } from "vitest";
import { getHealth } from "./api";

afterEach(() => vi.unstubAllGlobals());

const answerWith = (response: () => Promise<Response>) => vi.stubGlobal("fetch", vi.fn(response));

test("returns the backend's answer", async () => {
  const health = { status: "ok", service: "KothaBolo API", version: "0.1.0" };
  answerWith(async () => Response.json(health));
  expect(await getHealth()).toEqual(health);
});

test("explains when the backend is not running", async () => {
  answerWith(async () => {
    throw new TypeError("fetch failed");
  });
  await expect(getHealth()).rejects.toMatchObject({ code: "offline" });
});

test("passes on the backend's own error message", async () => {
  const error = { code: "too_many_requests", message: "Please wait a moment.", fields: [] };
  answerWith(async () => Response.json({ error }, { status: 429 }));
  await expect(getHealth()).rejects.toMatchObject({
    code: "too_many_requests",
    message: "Please wait a moment.",
  });
});

test("survives an error page that is not JSON", async () => {
  answerWith(async () => new Response("<html>Bad gateway</html>", { status: 502 }));
  await expect(getHealth()).rejects.toMatchObject({ code: "request_failed" });
});
