// "npm run setup": installs everything. Safe to run again: it never replaces your .env files.
// The start file adds "--without-android", which makes the first start quicker.
import { copyFileSync, existsSync } from "node:fs";
import path from "node:path";
import {
  backend, fail, findPython, mobile, nodeIsSupported, npm, root, run, venvPython, versionOf, web,
} from "./lib.mjs";

const python = findPython();
if (!nodeIsSupported(process.versions.node) || !python.version) {
  fail('Something is missing on this computer. Run "npm run doctor" to see what.');
}

console.log("▶ Creating your private settings files");
for (const [folder, name] of [[backend, ".env"], [web, ".env.local"], [mobile, ".env"]]) {
  const target = path.join(folder, name);
  const label = path.relative(root, target);
  if (existsSync(target)) {
    console.log(`  ${label} already exists, so I left it alone`);
  } else {
    copyFileSync(path.join(folder, ".env.example"), target);
    console.log(`  Created ${label}`);
  }
}

// It is also created again when the Python that it was made from is gone.
if (!versionOf(venvPython)) {
  run("Creating the backend's own Python", python.command, [...python.args, "-m", "venv", "--clear", ".venv"], backend);
}
run(
  "Installing the backend",
  venvPython,
  ["-m", "pip", "install", "--disable-pip-version-check", "--quiet", "-r", "requirements-dev.txt"],
  backend,
);
npm("Installing the website", ["install", "--no-fund", "--no-audit", "--loglevel=error"], web);
if (process.argv.includes("--without-android")) {
  console.log('\nI skipped the Android app. Run "npm run setup" when you want to open it on your phone.');
  process.exit();
}
npm("Installing the Android app", ["install", "--no-fund", "--no-audit", "--loglevel=error"], mobile);

console.log('\n✓ KothaBolo is installed. Start it with "npm run dev".\n');
