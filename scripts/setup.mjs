// "npm run setup": installs everything. Safe to run again: it never replaces your .env files.
import { copyFileSync, existsSync } from "node:fs";
import path from "node:path";
import {
  backend, fail, findPython, mobile, nodeIsSupported, npm, root, run, venvPython, web,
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

if (!existsSync(venvPython)) {
  run("Creating the backend's own Python", python.command, [...python.args, "-m", "venv", ".venv"], backend);
}
run(
  "Installing the backend",
  venvPython,
  ["-m", "pip", "install", "--disable-pip-version-check", "-r", "requirements-dev.txt"],
  backend,
);
npm("Installing the website", ["install", "--no-fund", "--no-audit"], web);
npm("Installing the Android app", ["install", "--no-fund", "--no-audit"], mobile);

console.log('\n✓ KothaBolo is installed. Start it with "npm run dev".\n');
