import assert from "node:assert/strict";
import { createServer } from "node:http";
import { after, test } from "node:test";

let answer = [200, {}];
const server = createServer((_, response) => {
  response.writeHead(answer[0], { "content-type": "application/json" });
  response.end(JSON.stringify(answer[1]));
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
process.env.GEMINI_BASE_URL = `http://127.0.0.1:${server.address().port}`;
const { checkGeminiKey, tidyKey } = await import("./gemini-key.mjs");
after(() => server.close());

const refuse = (status, message, reason) => [status, { error: { message, details: [{ reason }] } }];
const key = "AQ.only-for-this-test-000000";

test("repairs a key that was pasted twice, in quotes, or with its name", () => {
  for (const pasted of [key, ` ${key}\r`, key + key, `"${key}"`, `GEMINI_API_KEY=${key}`]) {
    assert.equal(tidyKey(pasted), key);
  }
  assert.equal(tidyKey(""), "");
});

test("explains why Google refuses a key, without showing the key", async () => {
  answer = refuse(400, `API key ${key} not valid.`, "API_KEY_INVALID");
  const problem = await checkGeminiKey(key);
  assert.match(problem, /API_KEY_INVALID/);
  assert.match(problem, /28 characters/);
  assert.ok(!problem.includes(key));
  answer = refuse(403, "Verify first.", "FREE_TIER_VERIFICATION_REQUIRED");
  assert.match(await checkGeminiKey(key), /phone number/);
});

test("does not blame the key for other problems", async () => {
  for (const other of [[200, {}], refuse(429, "Quota", "RATE_LIMIT_EXCEEDED"), [503, {}]]) {
    answer = other;
    assert.equal(await checkGeminiKey(key), null);
  }
});
