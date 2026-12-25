// Finds the keys in an earlier KothaBolo folder, or asks for them. Never prints a secret.
import { copyFileSync, existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { Writable } from "node:stream";
import { checkGeminiKey, tidyKey } from "./gemini-key.mjs";
import { backend, isWindows, openInBrowser, root } from "./lib.mjs";

/** What each key must look like. The first two are public. The last two are secret. */
export const keys = {
  SUPABASE_URL: { looksRight: /^https?:\/\/\S+$/, where: "Supabase > your project > Connect" },
  SUPABASE_PUBLISHABLE_KEY: { looksRight: /^(sb_publishable_|eyJ)\S+$/, where: "Supabase > Settings > API Keys" },
  SUPABASE_SECRET_KEY: {
    looksRight: /^(sb_secret_|eyJ)\S+$/,
    where: "Supabase > Settings > API Keys. It starts with sb_secret_",
    secret: true,
  },
  GEMINI_API_KEY: {
    looksRight: /^(AIza|AQ\.)\S{20,}$/,
    where: "https://aistudio.google.com/apikey",
    help: `This is the free key for the AI tutor. It needs no bank card. Your browser opens the page now.
  Log in with your Google account, click "Create API key", and copy the key.`,
    page: "https://aistudio.google.com/apikey",
    secret: true,
    check: checkGeminiKey,
  },
};

const line = (name) => new RegExp(`^[ \\t]*${name}[ \\t]*=[ \\t]*(.*)$`, "m");

/** Reads the keys that are filled in. */
export function readKeys(text) {
  const found = {};
  for (const [name, { looksRight }] of Object.entries(keys)) {
    const value = text.match(line(name))?.[1].trim().replace(/^(["'])(.*)\1$/, "$2");
    if (value && looksRight.test(value)) found[name] = value;
  }
  return found;
}

/** Fills in keys and leaves every other line as it is. */
export function writeKeys(text, values) {
  for (const [name, value] of Object.entries(values)) {
    text = line(name).test(text)
      ? text.replace(line(name), () => `${name}=${value}`)
      : `${text.trimEnd()}\n${name}=${value}\n`;
  }
  return text;
}

function foldersIn(folder) {
  try {
    return readdirSync(folder, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => path.join(folder, entry.name));
  } catch {
    return []; // It does not exist, or Windows does not let us look.
  }
}

/** Settings files of other KothaBolo folders on this computer, newest first. */
export function earlierSettings(places) {
  const files = new Set();
  for (const place of places) {
    for (const folder of foldersIn(place)) {
      if (!path.basename(folder).toLowerCase().includes("kothabolo")) continue;
      for (const project of [folder, ...foldersIn(folder)]) {
        const file = path.join(project, "backend", ".env");
        if (project !== root && existsSync(file)) files.add(file);
      }
    }
  }
  return [...files].sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
}

function usualPlaces() {
  const home = os.homedir();
  return [
    path.dirname(root),
    path.dirname(path.dirname(root)),
    home,
    ...["Downloads", "Desktop", "Documents"].flatMap((name) => [
      path.join(home, name),
      path.join(home, "OneDrive", name),
    ]),
    ...(isWindows ? ["C:\\"] : []),
  ];
}

/** Asks a question. The answer is not shown when it is secret, so it cannot end up in a screenshot. */
function ask(question, secret) {
  let hidden = false;
  const output = new Writable({
    write(text, encoding, done) {
      if (!hidden) process.stdout.write(text, encoding);
      done();
    },
  });
  const reader = readline.createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY });
  return new Promise((resolve) => {
    reader.question(question, (answer) => {
      reader.close();
      if (secret) console.log("");
      resolve(tidyKey(answer));
    });
    hidden = secret;
  });
}

/**
 * Which keys to take from an earlier folder. The Supabase keys belong to one project, so they
 * are taken together. The address that every new folder starts with then makes way for them.
 */
export function whatToCopy(have, found) {
  const supabase = ["SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY", "SUPABASE_SECRET_KEY"];
  const names = [];
  if (!have.SUPABASE_SECRET_KEY && supabase.every((name) => name in found)) names.push(...supabase);
  if (!have.GEMINI_API_KEY && found.GEMINI_API_KEY) names.push("GEMINI_API_KEY");
  return names;
}

/** Makes sure that backend/.env has as many keys as possible. Your own secret keys are never replaced. */
export async function collectKeys(places = usualPlaces()) {
  const file = path.join(backend, ".env");
  if (!existsSync(file)) copyFileSync(path.join(backend, ".env.example"), file);
  let text = readFileSync(file, "utf8");
  const missing = () => Object.keys(keys).filter((name) => !(name in readKeys(text)));

  for (const earlier of missing().length ? earlierSettings(places) : []) {
    const found = readKeys(readFileSync(earlier, "utf8"));
    const useful = whatToCopy(readKeys(text), found);
    if (!useful.length) continue;
    text = writeKeys(text, Object.fromEntries(useful.map((name) => [name, found[name]])));
    writeFileSync(file, text);
    console.log(`  ✓ Copied ${useful.join(", ")} from ${earlier}`);
  }

  // A key can also be there and still not work, for example because it was deleted.
  const refused = [];
  for (const [name, { check }] of Object.entries(keys)) {
    const value = readKeys(text)[name];
    const problem = value && check ? await check(value) : null;
    if (!problem) continue;
    console.log(`\n  ✗ Google refuses the ${name} in backend/.env.\n${problem}`);
    refused.push(name);
  }

  for (const name of [...missing(), ...refused]) {
    const { looksRight, where, help, page, check, secret = false } = keys[name];
    console.log(`\n  ${name} ${refused.includes(name) ? "needs a new value" : "is missing"}.\n  You find it here: ${where}`);
    if (help) console.log(`  ${help}`);
    if (page && process.stdin.isTTY) openInBrowser(page);
    if (secret) console.log("  Copy it, right-click in this window to paste, and press Enter. You will not see it.");
    for (;;) {
      const answer = await ask("  Paste it here (or press Enter to skip): ", secret);
      if (!answer) break;
      if (looksRight.test(answer)) {
        const problem = check ? await check(answer) : null;
        if (problem) {
          console.log(`  ✗ Google refuses this key.\n${problem}\n`);
          continue;
        }
        text = writeKeys(text, { [name]: answer });
        writeFileSync(file, text);
        console.log("  ✓ Saved in backend/.env");
        break;
      }
      console.log("  That does not look like the right key. Please try again.");
    }
  }
  return missing();
}
