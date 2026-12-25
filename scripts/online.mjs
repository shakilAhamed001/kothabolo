// "npm run online" puts the backend on Vercel's free plan, so the Android app works without your PC.
// Only the backend's own files and the four keys are sent. backend/.env itself stays on this PC.
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { collectKeys, keys, readKeys } from "./keys.mjs";
import { backend, fail } from "./lib.mjs";

const PROJECT = "kothabolo-backend";
/** Tried with this version. Newer ones can behave differently. */
const TOOL = "vercel@69.10.0";

/** Runs the Vercel tool. "input" is sent without showing it, which keeps keys off the screen. */
function vercel(args, { cwd, input, quiet = false } = {}) {
  const cli = process.env.npm_execpath;
  if (!cli) fail('Start this with "npm run online", not with "node".');
  const stdio = [input === undefined ? "inherit" : "pipe", "pipe", quiet ? "pipe" : "inherit"];
  const result = spawnSync(process.execPath, [cli, "exec", "--yes", `--package=${TOOL}`, "--", "vercel", ...args], {
    cwd, input, stdio, encoding: "utf8", env: { ...process.env, VERCEL_TELEMETRY_DISABLED: "1" },
  });
  return { ok: result.status === 0, text: result.stdout ?? "", problem: result.stderr ?? "" };
}

/** The public address is the shortest one. The longer ones of each upload ask for a login. */
export function addressesIn(text) {
  const found = text.match(/[a-z0-9][a-z0-9-]*\.vercel\.app/g) ?? [];
  return [...new Set(found)].sort((a, b) => a.length - b.length);
}

async function findBackend(addresses) {
  for (const address of addresses) {
    try {
      const response = await fetch(`https://${address}/api/v1/health`, { signal: AbortSignal.timeout(60_000) });
      if (response.ok && (await response.json()).service === "KothaBolo API") return address;
    } catch {
      // Not this one.
    }
  }
  return null;
}

async function main() {
  console.log("\nPutting the KothaBolo backend online, on Vercel's free plan.\n\nLooking for your keys");
  const missing = await collectKeys();
  if (missing.length) fail(`Still missing: ${missing.join(", ")}`);
  const values = readKeys(readFileSync(path.join(backend, ".env"), "utf8"));

  if (!vercel(["whoami"], { quiet: true }).ok) {
    console.log("\nLog in to Vercel, or make a free account. Follow the steps in your browser, then come back here.\n");
    if (!vercel(["login"]).ok) fail('The login did not finish. Type "npm run online" to try again.');
  }

  console.log("\n▶ Creating the project");
  const created = vercel(["project", "add", PROJECT], { quiet: true });
  if (!created.ok && !/already exists/i.test(created.problem + created.text)) {
    fail(`Vercel could not create the project.\n${created.problem}`);
  }

  console.log("▶ Saving the keys in your Vercel project");
  for (const [name, value] of Object.entries({
    ENVIRONMENT: "production",
    ...Object.fromEntries(Object.keys(keys).map((key) => [key, values[key]])),
  })) {
    const args = ["env", "add", name, "--project", PROJECT, "--environment", "production", "--sensitive", "--force", "--yes"];
    const saved = vercel(args, { input: value, quiet: true });
    if (!saved.ok) fail(`Vercel did not save ${name}.\n${saved.problem.replaceAll(value, "…")}`);
    console.log(`  ✓ ${name}`);
  }

  console.log("▶ Sending the backend. This takes a few minutes.");
  // A copy with only what the server needs, so that backend/.env can never be sent by accident.
  const copy = mkdtempSync(path.join(tmpdir(), "kothabolo-"));
  let sent;
  try {
    for (const name of ["app", "requirements.txt", "vercel.json", ".python-version"]) {
      cpSync(path.join(backend, name), path.join(copy, name), {
        recursive: true,
        filter: (file) => !file.includes("__pycache__"),
      });
    }
    sent = vercel(["deploy", "--prod", "--yes", "--project", PROJECT], { cwd: copy });
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
  if (!sent.ok) fail("Vercel could not start the backend. Read the messages above.");

  const [upload] = addressesIn(sent.text);
  const details = upload ? vercel(["inspect", upload], { quiet: true }) : { text: "", problem: "" };
  const address = await findBackend(addressesIn(sent.text + details.text + details.problem));
  if (!address) {
    fail(`The backend was sent, but it did not answer. Open https://vercel.com/dashboard, choose ${PROJECT}, and look at its address and logs.`);
  }
  console.log(`
────────────────────────────────────────────────────────
✓ THE BACKEND IS ONLINE. Type this address in the KothaBolo app:

    ${address}

Your PC can be off now. After you change a key or the backend, run "npm run online" again.
────────────────────────────────────────────────────────
`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();
