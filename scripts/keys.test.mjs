import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, utimesSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { earlierSettings, readKeys, whatToCopy, writeKeys } from "./keys.mjs";

test("reads only keys that are filled in and look right", () => {
  const text = "SUPABASE_URL = https://a.supabase.co\r\nSUPABASE_SECRET_KEY=\r\nGEMINI_API_KEY=\"AIza-only-for-this-test-0000\"\r\n";
  assert.deepEqual(readKeys(text), { SUPABASE_URL: "https://a.supabase.co", GEMINI_API_KEY: "AIza-only-for-this-test-0000" });
  assert.deepEqual(readKeys("GEMINI_API_KEY=paste-here\n# GEMINI_API_KEY=AIza-only-for-this-test-0001"), {});
});

test("fills in a key and keeps every other line", () => {
  const text = "ENVIRONMENT=development\nGEMINI_API_KEY=\n# end\n";
  assert.equal(writeKeys(text, { GEMINI_API_KEY: "AIza$&1" }), "ENVIRONMENT=development\nGEMINI_API_KEY=AIza$&1\n# end\n");
  assert.equal(writeKeys("A=1", { GEMINI_API_KEY: "AIza1" }), "A=1\nGEMINI_API_KEY=AIza1\n");
});

test("finds earlier folders, newest first, one or two folders deep", () => {
  const downloads = mkdtempSync(path.join(os.tmpdir(), "downloads-"));
  const add = (folder, year) => {
    mkdirSync(path.join(downloads, folder, "backend"), { recursive: true });
    const file = path.join(downloads, folder, "backend", ".env");
    writeFileSync(file, "");
    utimesSync(file, new Date(`${year}-01-01`), new Date(`${year}-01-01`));
    return file;
  };
  const phase1 = add("kothabolo-phase1/kothabolo", 2024);
  const phase2 = add("KothaBolo-phase2/kothabolo", 2025);
  const plain = add("kothabolo", 2023);
  add("another-project", 2026);
  assert.deepEqual(earlierSettings([downloads, path.join(downloads, "missing")]), [phase2, phase1, plain]);
});

test("takes the three Supabase keys together and never replaces a secret", () => {
  const start = { SUPABASE_URL: "new", SUPABASE_PUBLISHABLE_KEY: "new" };
  const earlier = { SUPABASE_URL: "a", SUPABASE_PUBLISHABLE_KEY: "b", SUPABASE_SECRET_KEY: "c", GEMINI_API_KEY: "d" };
  assert.deepEqual(whatToCopy(start, earlier), Object.keys(earlier));
  assert.deepEqual(whatToCopy({ ...start, SUPABASE_SECRET_KEY: "mine" }, earlier), ["GEMINI_API_KEY"]);
  assert.deepEqual(whatToCopy(start, { SUPABASE_SECRET_KEY: "c" }), []);
  assert.deepEqual(whatToCopy(earlier, earlier), []);
});
