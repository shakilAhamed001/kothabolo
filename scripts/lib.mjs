// Helpers shared by the scripts in this folder. They use only what Node.js already includes.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Files in contracts/ that "npm run sync" copies into both apps. */
export const sharedFiles = ["practice.json", "practice.ts", "client.ts", "use-conversation.ts", "live-call.ts"];

export const isWindows = process.platform === "win32";
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const backend = path.join(root, "backend");
export const web = path.join(root, "apps", "web");
export const mobile = path.join(root, "apps", "mobile");

// The backend's own private copy of Python (a "virtual environment").
export const venvPython = isWindows
  ? path.join(backend, ".venv", "Scripts", "python.exe")
  : path.join(backend, ".venv", "bin", "python");

export function fail(message) {
  console.error(`\n✗ ${message}\n`);
  process.exit(1);
}

/** Runs a command, shows its output, and stops everything if the command fails. */
export function run(title, command, args, cwd, env = {}) {
  console.log(`\n▶ ${title}`);
  const result = spawnSync(command, args, {
    cwd,
    stdio: "inherit",
    env: { ...process.env, ...env },
  });
  if (result.status !== 0) {
    fail(`This step failed: ${title}. Read the error above, then try again.`);
  }
}

/** Runs npm through Node itself, which behaves the same on Windows, macOS and Linux. */
export function npm(title, args, cwd) {
  const cli = process.env.npm_execpath;
  if (!cli) fail('Start this script with "npm run", not with "node".');
  run(title, process.execPath, [cli, ...args], cwd);
}

/** The command-line program inside an installed package, for example Next.js. */
export function packageFile(app, ...parts) {
  const file = path.join(app, "node_modules", ...parts);
  if (!existsSync(file)) fail('Something is not installed yet. Run "npm run setup" first.');
  return file;
}

export function requireVenv() {
  if (!existsSync(venvPython)) fail('The backend is not installed yet. Run "npm run setup" first.');
}

/** Returns "3.13.1" style text, or null when the program is missing. */
export function versionOf(command, args = ["--version"]) {
  const result = spawnSync(command, args, { encoding: "utf8" });
  if (result.status !== 0) return null;
  return `${result.stdout}${result.stderr}`.match(/\d+\.\d+(\.\d+)?/)?.[0] ?? null;
}

/** Finds Python 3.11 or newer. Windows usually calls it "py", other systems "python3". */
export function findPython() {
  const candidates = isWindows
    ? [["py", "-3"], ["python"], ["python3"]]
    : [["python3"], ["python"]];
  let tooOld = null;
  for (const [command, ...args] of candidates) {
    const version = versionOf(command, [...args, "--version"]);
    if (!version) continue;
    const [major, minor] = version.split(".").map(Number);
    if (major === 3 && minor >= 11) return { command, args, version };
    tooOld ??= version;
  }
  return { version: null, tooOld };
}

/** The same rule as "engines" in package.json, which comes from Expo SDK 58. */
export function nodeIsSupported(version) {
  const [major, minor] = version.split(".").map(Number);
  return (major === 22 && minor >= 13) || (major === 24 && minor >= 3) || major >= 26;
}

export const setupSqlFile = path.join(root, "database", "setup.sql");

/** All migrations in one text, to paste into Supabase. If one line fails, nothing is changed. */
export function setupSql() {
  const folder = path.join(root, "database", "migrations");
  const parts = readdirSync(folder)
    .filter((name) => name.endsWith(".sql"))
    .sort()
    .map((name) => `-- ${name}\n${readFileSync(path.join(folder, name), "utf8").trim()}\n`);
  return [
    "-- Creates all KothaBolo tables, privacy rules and content in a new Supabase project.\n" +
      '-- Made by "npm run sync" from the files in database/migrations. Do not edit it here.\nbegin;\n',
    ...parts,
    "commit;\n",
  ].join("\n");
}

export function openInBrowser(address) {
  const [command, ...args] = isWindows
    ? ["cmd", "/c", "start", "", address]
    : [process.platform === "darwin" ? "open" : "xdg-open", address];
  spawn(command, args, { stdio: "ignore", detached: true })
    .on("error", () => console.log(`  Open this address in your browser: ${address}`))
    .unref();
}
