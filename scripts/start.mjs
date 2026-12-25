// "npm run phone" does the same, and lets the Android app on your phone reach this PC.
// "npm start", or a double-click on START-KOTHABOLO.bat: gets everything ready, starts KothaBolo
// and opens the browser. The first time takes a few minutes. After that it takes seconds.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { collectKeys, readKeys } from "./keys.mjs";
import { homeAddresses } from "./home-address.mjs";
import {
  backend, fail, findPython, isWindows, nodeIsSupported, npm, openInBrowser, root, venvPython, versionOf, web,
} from "./lib.mjs";
import { startKothaBolo } from "./servers.mjs";

const forPhone = process.argv.includes("--phone");
const setupSql = path.join(root, "database", "setup.sql");
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Copies the database file. Reading it as UTF-8 keeps the Bangla words intact. */
function copySetupSql() {
  if (!isWindows) return false;
  const command = "Set-Clipboard -Value (Get-Content -Raw -Encoding UTF8 -LiteralPath $env:KOTHABOLO_SQL)";
  const { status } = spawnSync("powershell", ["-NoProfile", "-Command", command], {
    env: { ...process.env, KOTHABOLO_SQL: setupSql },
  });
  return status === 0;
}

/** Changes whenever the list of building blocks changes, so a new version installs them again. */
function fingerprint() {
  const hash = createHash("sha256").update(root);
  for (const file of [path.join(web, "package-lock.json"), path.join(backend, "requirements.txt")]) {
    hash.update(readFileSync(file));
  }
  return hash.digest("hex");
}

function installIfNeeded() {
  const stamp = path.join(backend, ".venv", "kothabolo-installed.txt");
  const installed = existsSync(stamp) && readFileSync(stamp, "utf8") === fingerprint();
  if (installed && versionOf(venvPython) && existsSync(path.join(web, "node_modules"))) return;
  console.log("\nInstalling KothaBolo. This needs the internet and takes a few minutes, only this once.");
  npm("Setup", ["run", "setup", "--", "--without-android"], root);
  writeFileSync(stamp, fingerprint());
}

async function readStatus() {
  try {
    const response = await fetch("http://127.0.0.1:8000/api/v1/setup", { signal: AbortSignal.timeout(30_000) });
    return Object.fromEntries((await response.json()).items.map((item) => [item.id, item]));
  } catch {
    return null; // Still starting.
  }
}

async function websiteIsReady() {
  try {
    return (await fetch("http://localhost:3000", { signal: AbortSignal.timeout(60_000) })).ok;
  } catch {
    return false;
  }
}

function explainPhone(addresses) {
  if (!addresses.length) {
    return console.log("✗ This PC is not connected to Wi-Fi or a router, so your phone cannot reach it.\n");
  }
  console.log(`────────────────────────────────────────────────────────
YOUR PHONE: connect it to the same Wi-Fi as this PC. Type this address in the KothaBolo app:

    ${addresses[0]}
${addresses.length > 1 ? `\nIf that does not work, try ${addresses.slice(1).join(" or ")}\n` : ""}
If Windows asks about Python and the firewall, allow PRIVATE networks.
Do this at home, not on public Wi-Fi.
────────────────────────────────────────────────────────
`);
}

function explainTables() {
  const url = readKeys(readFileSync(path.join(backend, ".env"), "utf8")).SUPABASE_URL ?? "";
  const project = url.match(/^https:\/\/([a-z0-9]+)\.supabase\.co/)?.[1];
  const editor = `https://supabase.com/dashboard/project/${project ?? "_"}/sql/new`;
  const copied = copySetupSql();
  console.log(`
────────────────────────────────────────────────────────
ONE LAST STEP, only this once: create the database tables.

  1. Your browser opens the Supabase SQL editor. Log in if it asks.
     ${editor}
  2. ${copied ? "Click in the big empty box and press Ctrl+V. I already copied the text for you." : `Open the file ${setupSql}
     Press Ctrl+A and Ctrl+C there. Then click in the big empty box and press Ctrl+V.`}
  3. Press the green Run button. If Supabase asks "are you sure", confirm it.
  4. "Success. No rows returned" means that it worked. Come back here.

I am watching, and I open KothaBolo by myself when the tables are there.
────────────────────────────────────────────────────────
`);
  openInBrowser(editor);
}

console.log("\nKothaBolo. Speak English. Build Confidence.\n");

if (!nodeIsSupported(process.versions.node)) {
  fail(`Node.js ${process.versions.node} is not supported. Install the LTS version from https://nodejs.org, then start again.`);
}
if (!findPython().version) {
  fail('Python 3.11 or newer was not found. Install it from https://www.python.org/downloads/ and tick "Add python.exe to PATH". Then start again.');
}

console.log("Looking for your keys");
const missing = await collectKeys();
console.log(missing.length ? `  Still missing: ${missing.join(", ")}` : "  ✓ All four keys are in backend/.env");

installIfNeeded();
const { running } = await startKothaBolo("web", { forPhone });

let status = null;
while (running() && !(status = await readStatus())) await wait(1000);
while (running() && !(await websiteIsReady())) await wait(1000);

if (running() && status.supabase.status === "tables_missing") {
  explainTables();
  for (let checks = 1; running() && status.supabase.status === "tables_missing"; checks++) {
    await wait(5000);
    status = (await readStatus()) ?? status;
    // The messages of the website push the instructions out of sight, so repeat them.
    if (checks % 12 === 0 && status.supabase.status === "tables_missing") {
      console.log("\n>>> STILL WAITING: the database tables are missing. In the Supabase page, press Ctrl+V, then Run.");
      console.log(`    Nothing to paste? Copy everything from ${setupSql}\n`);
    }
  }
}
if (running()) {
  const problems = Object.values(status).filter((item) => item.status !== "working");
  for (const { name, message, missing: names } of problems) {
    console.log(`\n✗ ${name}: ${message || `missing ${names.join(", ")}`}`);
  }
  const address = `http://localhost:3000${problems.length ? "/setup" : ""}`;
  console.log(`\n${problems.length ? "KothaBolo runs, but something above needs attention." : "✓ KothaBolo is ready."} ${address}`);
  console.log("Keep this window open while you use it. Close it to stop KothaBolo.\n");
  openInBrowser(address);
  if (forPhone) explainPhone(await homeAddresses());
}
